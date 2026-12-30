import type { DataChannelPayload } from "@/types/share";

const DEFAULT_CHUNK_SIZE = 64 * 1024; // 64 KB safe baseline
const MAX_CHUNK_SIZE = 256 * 1024; // 256 KB fast path on Chromium
const HEADER_RESERVE_BYTES = 256; // Room for [idLen][transferId] prefix
const READ_BATCH_SIZE = 4 * 1024 * 1024; // Read 4 MB from disk per slice
const BUFFER_HIGH_WATER_MARK = 8 * 1024 * 1024; // 8 MB SCTP send buffer ceiling
const BUFFER_LOW_THRESHOLD = 2 * 1024 * 1024; // 2 MB refill threshold

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export interface IncomingFileMeta {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  totalChunks: number;
}

export interface WebRTCCallbacks {
  onIceCandidate: (candidate: RTCIceCandidateInit | null) => void;
  onConnectionStateChange: (state: RTCPeerConnectionState) => void;
  onIceStateChange: (state: RTCIceConnectionState) => void;
  onDataChannelStateChange: (state: RTCDataChannelState) => void;
  onPeerInfo: (name: string) => void;
  onTextMessage: (msg: { id: string; text: string; senderName: string; timestamp: number }) => void;
  onIncomingFileStart: (meta: IncomingFileMeta) => void;
  onIncomingFileProgress: (id: string, bytesReceived: number, totalBytes: number, speedBps: number) => void;
  onIncomingFileComplete: (id: string, blob: Blob, meta: IncomingFileMeta) => void;
  onIncomingFileCancel: (id: string) => void;
  onOutgoingFileProgress: (id: string, bytesSent: number, totalBytes: number, speedBps: number) => void;
  onOutgoingFileComplete: (id: string) => void;
  onOutgoingFileError: (id: string, error: string) => void;
  onLog: (level: "info" | "signal" | "success" | "warn" | "error", message: string) => void;
}

interface ReceiveBuffer {
  meta: IncomingFileMeta;
  chunks: Uint8Array<ArrayBuffer>[];
  receivedBytes: number;
  startedAt: number;
  lastReportAt: number;
  lastReportBytes: number;
  speedBps: number;
}

interface QueuedSend {
  id: string;
  file: File;
}

function encodeChunkWithHeader(header: Uint8Array, payload: Uint8Array): ArrayBuffer {
  const frame = new Uint8Array(header.byteLength + payload.byteLength);
  frame.set(header, 0);
  frame.set(payload, header.byteLength);
  return frame.buffer;
}

function buildChunkHeader(transferId: string): Uint8Array {
  const idBytes = textEncoder.encode(transferId);
  const header = new Uint8Array(1 + idBytes.byteLength);
  header[0] = idBytes.byteLength;
  header.set(idBytes, 1);
  return header;
}

function decodeChunkFrame(buffer: ArrayBuffer): { transferId: string; chunk: Uint8Array<ArrayBuffer> } {
  const view = new Uint8Array(buffer);
  const idLen = view[0];
  const transferId = textDecoder.decode(view.subarray(1, 1 + idLen));
  const chunkSlice = view.slice(1 + idLen);
  return { transferId, chunk: chunkSlice };
}

export class WebRTCPeerManager {
  private pc: RTCPeerConnection;
  private dc: RTCDataChannel | null = null;
  private pendingCandidates: (RTCIceCandidateInit | null)[] = [];
  private receivingFiles = new Map<string, ReceiveBuffer>();
  private sendQueue: QueuedSend[] = [];
  private cancelledSendIds = new Set<string>();
  private isSending = false;
  private closed = false;

  constructor(
    private readonly selfName: string,
    private readonly lanOnly: boolean,
    private readonly callbacks: WebRTCCallbacks
  ) {
    const config: RTCConfiguration = lanOnly
      ? { iceServers: [], iceCandidatePoolSize: 2 }
      : {
          iceServers: [
            { urls: "stun:stun.l.google.com:19302" },
            { urls: "stun:stun1.l.google.com:19302" },
          ],
          iceCandidatePoolSize: 2,
        };

    this.pc = new RTCPeerConnection(config);
    this.callbacks.onLog(
      "info",
      lanOnly
        ? "WebRTC peer initialized (LAN-only, iceServers: [])"
        : "WebRTC peer initialized (with STUN fallback)"
    );

    this.pc.onicecandidate = (event) => {
      if (this.closed) return;
      if (event.candidate) {
        const candidateType = event.candidate.type ?? "unknown";
        const protocol = event.candidate.protocol ?? "";
        const address = event.candidate.address ?? "";
        const isMdns = address.endsWith(".local");
        this.callbacks.onLog(
          "signal",
          `Gathered ICE (${candidateType}${protocol ? " " + protocol : ""}${address ? " " + address : ""})`
        );
        if (isMdns && this.lanOnly) {
          this.callbacks.onLog(
            "warn",
            "Browser masked local IP with .local (mDNS). If ICE stays 'new', disable LAN-only mode in Settings or allow mDNS in browser flags."
          );
        }
      } else {
        this.callbacks.onLog("info", "ICE gathering complete");
      }
      this.callbacks.onIceCandidate(event.candidate ? event.candidate.toJSON() : null);
    };

    this.pc.onicecandidateerror = (event) => {
      if (this.closed) return;
      const errEvent = event as RTCPeerConnectionIceErrorEvent;
      if (errEvent.errorText) {
        this.callbacks.onLog("warn", `ICE error ${errEvent.errorCode}: ${errEvent.errorText}`);
      }
    };

    this.pc.onconnectionstatechange = () => {
      if (this.closed) return;
      const state = this.pc.connectionState;
      this.callbacks.onConnectionStateChange(state);
      if (state === "connected") {
        this.callbacks.onLog("success", "Direct P2P connection established");
      } else if (state === "failed") {
        this.callbacks.onLog("error", "WebRTC peer connection failed");
      } else {
        this.callbacks.onLog("info", `PeerConnection state: ${state}`);
      }
    };

    this.pc.oniceconnectionstatechange = () => {
      if (this.closed) return;
      const state = this.pc.iceConnectionState;
      this.callbacks.onIceStateChange(state);
      this.callbacks.onLog("info", `ICE state: ${state}`);
    };

    this.pc.onsignalingstatechange = () => {
      if (this.closed) return;
      this.callbacks.onLog("info", `Signaling state: ${this.pc.signalingState}`);
    };

    this.pc.ondatachannel = (event) => {
      this.callbacks.onLog("signal", `DataChannel received (${event.channel.label})`);
      this.attachDataChannel(event.channel);
    };
  }

  private attachDataChannel(channel: RTCDataChannel): void {
    this.dc = channel;
    channel.binaryType = "arraybuffer";
    channel.bufferedAmountLowThreshold = BUFFER_LOW_THRESHOLD;

    channel.onopen = () => {
      if (this.closed) return;
      this.callbacks.onLog("success", "DataChannel open — ready to share");
      this.callbacks.onDataChannelStateChange(channel.readyState);
      this.sendJson({ kind: "peer-info", name: this.selfName });
      void this.logSelectedRoute();
      void this.processSendQueue();
    };

    channel.onclose = () => {
      if (this.closed) return;
      this.callbacks.onLog("warn", "DataChannel closed");
      this.callbacks.onDataChannelStateChange(channel.readyState);
    };

    channel.onerror = () => {
      if (this.closed) return;
      this.callbacks.onLog("error", "DataChannel transport error");
    };

    channel.onmessage = (event) => {
      if (this.closed) return;
      if (typeof event.data === "string") {
        this.handleControlMessage(event.data);
      } else if (event.data instanceof ArrayBuffer) {
        this.handleBinaryChunk(event.data);
      }
    };

    this.callbacks.onDataChannelStateChange(channel.readyState);
  }

  async createOffer(): Promise<RTCSessionDescriptionInit> {
    const channel = this.pc.createDataChannel("instashare-data", { ordered: true });
    this.attachDataChannel(channel);
    const offer = await this.pc.createOffer();
    await this.pc.setLocalDescription(offer);
    return offer;
  }

  async handleOffer(offer: RTCSessionDescriptionInit): Promise<RTCSessionDescriptionInit> {
    await this.pc.setRemoteDescription(new RTCSessionDescription(offer));
    await this.flushPendingCandidates();
    const answer = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answer);
    return answer;
  }

  async handleAnswer(answer: RTCSessionDescriptionInit): Promise<void> {
    if (this.pc.signalingState !== "have-local-offer") return;
    await this.pc.setRemoteDescription(new RTCSessionDescription(answer));
    await this.flushPendingCandidates();
  }

  async addIceCandidate(candidate: RTCIceCandidateInit | null): Promise<void> {
    if (this.closed) return;
    if (!this.pc.remoteDescription) {
      this.pendingCandidates.push(candidate);
      this.callbacks.onLog("info", `Queued ICE candidate (${this.pendingCandidates.length} pending)`);
      return;
    }
    try {
      await this.pc.addIceCandidate(candidate ? new RTCIceCandidate(candidate) : null);
      if (candidate) {
        this.callbacks.onLog("signal", "Added remote ICE candidate");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.callbacks.onLog("warn", `Skipped ICE candidate: ${msg}`);
    }
  }

  private async flushPendingCandidates(): Promise<void> {
    while (this.pendingCandidates.length > 0) {
      const next = this.pendingCandidates.shift();
      try {
        await this.pc.addIceCandidate(next ? new RTCIceCandidate(next) : null);
        if (next) {
          this.callbacks.onLog("signal", "Added queued ICE candidate");
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.callbacks.onLog("warn", `Skipped queued ICE candidate: ${msg}`);
      }
    }
  }

  private sendJson(payload: DataChannelPayload): boolean {
    if (!this.dc || this.dc.readyState !== "open") return false;
    this.dc.send(JSON.stringify(payload));
    return true;
  }

  sendText(id: string, text: string, timestamp: number): boolean {
    return this.sendJson({
      kind: "text",
      id,
      text,
      senderName: this.selfName,
      timestamp,
    });
  }

  enqueueFile(id: string, file: File): void {
    this.sendQueue.push({ id, file });
    void this.processSendQueue();
  }

  cancelTransfer(id: string): void {
    this.cancelledSendIds.add(id);
    this.sendQueue = this.sendQueue.filter((item) => item.id !== id);
    if (this.receivingFiles.has(id)) {
      this.receivingFiles.delete(id);
      this.sendJson({ kind: "file-cancel", id });
      this.callbacks.onIncomingFileCancel(id);
    }
  }

  private waitForBufferDrain(channel: RTCDataChannel): Promise<void> {
    if (channel.bufferedAmount <= BUFFER_HIGH_WATER_MARK || channel.readyState !== "open") {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const onLow = () => {
        channel.removeEventListener("bufferedamountlow", onLow);
        channel.removeEventListener("close", onClose);
        resolve();
      };
      const onClose = () => {
        channel.removeEventListener("bufferedamountlow", onLow);
        channel.removeEventListener("close", onClose);
        resolve();
      };
      channel.addEventListener("bufferedamountlow", onLow);
      channel.addEventListener("close", onClose);
    });
  }

  private async processSendQueue(): Promise<void> {
    if (this.isSending || this.closed || !this.dc || this.dc.readyState !== "open") return;
    this.isSending = true;

    try {
      while (this.sendQueue.length > 0 && !this.closed && this.dc?.readyState === "open") {
        const next = this.sendQueue.shift();
        if (!next) break;
        if (this.cancelledSendIds.has(next.id)) {
          this.cancelledSendIds.delete(next.id);
          continue;
        }
        await this.sendSingleFile(next.id, next.file);
      }
    } finally {
      this.isSending = false;
    }
  }

  private async logSelectedRoute(): Promise<void> {
    try {
      const stats = await this.pc.getStats();
      stats.forEach((report) => {
        if (report.type === "candidate-pair" && report.state === "succeeded" && report.nominated) {
          const local = stats.get(report.localCandidateId);
          const remote = stats.get(report.remoteCandidateId);
          const localType = local?.candidateType ?? "?";
          const remoteType = remote?.candidateType ?? "?";
          const proto = local?.protocol ?? "";
          this.callbacks.onLog("info", `Active route: ${localType} ↔ ${remoteType} (${proto})`);
        }
      });
    } catch {
      // Ignore stats lookup failure
    }
  }

  private getOptimalChunkSize(): number {
    const sctpMax = this.pc.sctp?.maxMessageSize ?? DEFAULT_CHUNK_SIZE;
    const rawLimit = sctpMax > 0 ? Math.min(MAX_CHUNK_SIZE, sctpMax) : DEFAULT_CHUNK_SIZE;
    return Math.max(16 * 1024, rawLimit - HEADER_RESERVE_BYTES);
  }

  private async sendSingleFile(id: string, file: File): Promise<void> {
    const channel = this.dc;
    if (!channel || channel.readyState !== "open") {
      this.callbacks.onOutgoingFileError(id, "DataChannel is not open.");
      return;
    }

    const chunkSize = this.getOptimalChunkSize();
    const header = buildChunkHeader(id);
    const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize));
    const mimeType = file.type || "application/octet-stream";

    this.sendJson({
      kind: "file-meta",
      id,
      name: file.name,
      size: file.size,
      mimeType,
      totalChunks,
    });

    const startedAt = performance.now();
    let lastReportAt = startedAt;
    let lastReportBytes = 0;
    let speedBps = 0;
    let offset = 0;

    try {
      if (file.size === 0) {
        this.sendJson({ kind: "file-complete", id });
        this.callbacks.onOutgoingFileComplete(id);
        return;
      }

      while (offset < file.size) {
        if (this.closed || channel.readyState !== "open") {
          this.callbacks.onOutgoingFileError(id, "Connection closed during transfer.");
          return;
        }
        if (this.cancelledSendIds.has(id)) {
          this.cancelledSendIds.delete(id);
          this.sendJson({ kind: "file-cancel", id });
          return;
        }

        // Read a larger batch (4 MB) from disk to minimize async slice overhead
        const batchEnd = Math.min(offset + READ_BATCH_SIZE, file.size);
        const batchBytes = new Uint8Array(await file.slice(offset, batchEnd).arrayBuffer());
        let batchOffset = 0;

        while (batchOffset < batchBytes.byteLength) {
          if (this.closed || channel.readyState !== "open") {
            this.callbacks.onOutgoingFileError(id, "Connection closed during transfer.");
            return;
          }
          if (this.cancelledSendIds.has(id)) {
            this.cancelledSendIds.delete(id);
            this.sendJson({ kind: "file-cancel", id });
            return;
          }

          if (channel.bufferedAmount > BUFFER_HIGH_WATER_MARK) {
            await this.waitForBufferDrain(channel);
          }

          if (channel.readyState !== "open" || this.closed) {
            this.callbacks.onOutgoingFileError(id, "Connection closed during transfer.");
            return;
          }

          const sliceEnd = Math.min(batchOffset + chunkSize, batchBytes.byteLength);
          const chunk = batchBytes.subarray(batchOffset, sliceEnd);
          channel.send(encodeChunkWithHeader(header, chunk));

          batchOffset = sliceEnd;
          offset += chunk.byteLength;

          const now = performance.now();
          if (now - lastReportAt >= 120 || offset === file.size) {
            const dt = Math.max((now - lastReportAt) / 1000, 0.001);
            const instantSpeed = (offset - lastReportBytes) / dt;
            speedBps = speedBps === 0 ? instantSpeed : speedBps * 0.65 + instantSpeed * 0.35;
            lastReportAt = now;
            lastReportBytes = offset;
            this.callbacks.onOutgoingFileProgress(id, offset, file.size, speedBps);
          }
        }
      }

      this.sendJson({ kind: "file-complete", id });
      this.callbacks.onOutgoingFileComplete(id);
      this.callbacks.onLog("success", `Sent ${file.name}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to send file";
      this.callbacks.onOutgoingFileError(id, message);
      this.callbacks.onLog("error", `Failed sending ${file.name}: ${message}`);
    }
  }

  private handleControlMessage(raw: string): void {
    let payload: DataChannelPayload;
    try {
      payload = JSON.parse(raw) as DataChannelPayload;
    } catch {
      return;
    }

    switch (payload.kind) {
      case "peer-info": {
        this.callbacks.onPeerInfo(payload.name);
        break;
      }

      case "text": {
        this.callbacks.onTextMessage({
          id: payload.id,
          text: payload.text,
          senderName: payload.senderName,
          timestamp: payload.timestamp,
        });
        break;
      }

      case "file-meta": {
        const now = performance.now();
        this.receivingFiles.set(payload.id, {
          meta: {
            id: payload.id,
            name: payload.name,
            size: payload.size,
            mimeType: payload.mimeType,
            totalChunks: payload.totalChunks,
          },
          chunks: [],
          receivedBytes: 0,
          startedAt: now,
          lastReportAt: now,
          lastReportBytes: 0,
          speedBps: 0,
        });
        this.callbacks.onIncomingFileStart({
          id: payload.id,
          name: payload.name,
          size: payload.size,
          mimeType: payload.mimeType,
          totalChunks: payload.totalChunks,
        });
        this.callbacks.onLog("info", `Receiving ${payload.name}`);
        break;
      }

      case "file-complete": {
        const entry = this.receivingFiles.get(payload.id);
        if (!entry) return;
        this.receivingFiles.delete(payload.id);
        const blob = new Blob(entry.chunks, { type: entry.meta.mimeType });
        this.callbacks.onIncomingFileComplete(payload.id, blob, entry.meta);
        this.callbacks.onLog("success", `Received ${entry.meta.name}`);
        break;
      }

      case "file-cancel": {
        if (this.receivingFiles.has(payload.id)) {
          this.receivingFiles.delete(payload.id);
          this.callbacks.onIncomingFileCancel(payload.id);
        }
        this.cancelledSendIds.add(payload.id);
        this.sendQueue = this.sendQueue.filter((item) => item.id !== payload.id);
        this.callbacks.onIncomingFileCancel(payload.id);
        break;
      }
    }
  }

  private handleBinaryChunk(buffer: ArrayBuffer): void {
    const { transferId, chunk } = decodeChunkFrame(buffer);
    const entry = this.receivingFiles.get(transferId);
    if (!entry) return;

    entry.chunks.push(chunk);
    entry.receivedBytes += chunk.byteLength;

    const now = performance.now();
    if (now - entry.lastReportAt >= 80 || entry.receivedBytes >= entry.meta.size) {
      const dt = Math.max((now - entry.lastReportAt) / 1000, 0.001);
      const instantSpeed = (entry.receivedBytes - entry.lastReportBytes) / dt;
      entry.speedBps = entry.speedBps === 0 ? instantSpeed : entry.speedBps * 0.65 + instantSpeed * 0.35;
      entry.lastReportAt = now;
      entry.lastReportBytes = entry.receivedBytes;
      this.callbacks.onIncomingFileProgress(
        transferId,
        entry.receivedBytes,
        entry.meta.size,
        entry.speedBps
      );
    }
  }

  isChannelOpen(): boolean {
    return this.dc?.readyState === "open";
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.sendQueue = [];
    this.receivingFiles.clear();
    try {
      this.dc?.close();
    } catch {
      // Ignore
    }
    try {
      this.pc.close();
    } catch {
      // Ignore
    }
    this.dc = null;
  }
}
