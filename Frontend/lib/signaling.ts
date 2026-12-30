import { stripRoomCode } from "@/lib/format";
import type { PeerInfo, SignalingEnvelope, SignalingMode } from "@/types/share";

export interface SignalingCallbacks {
  onOpen?: () => void;
  onPeerJoined: (peer: PeerInfo, isInitiator: boolean) => void;
  onPeerLeft: (peerId: string) => void;
  onRoomFull: (message: string) => void;
  onOffer: (from: string, sdp: RTCSessionDescriptionInit) => void;
  onAnswer: (from: string, sdp: RTCSessionDescriptionInit) => void;
  onIceCandidate: (from: string, candidate: RTCIceCandidateInit | null) => void;
  onError: (message: string) => void;
  onLog: (level: "info" | "signal" | "success" | "warn" | "error", message: string) => void;
}

export interface SignalingClient {
  readonly mode: SignalingMode;
  connect(): Promise<void>;
  sendOffer(to: string, sdp: RTCSessionDescriptionInit): void;
  sendAnswer(to: string, sdp: RTCSessionDescriptionInit): void;
  sendIceCandidate(to: string, candidate: RTCIceCandidateInit | null): void;
  close(): void;
}

function decideInitiator(self: PeerInfo, remote: PeerInfo): boolean {
  if (self.joinedAt !== remote.joinedAt) {
    return self.joinedAt < remote.joinedAt;
  }
  return self.id < remote.id;
}

/**
 * Zero-backend signaling bridge using the browser BroadcastChannel API.
 * Lets you test REAL WebRTC P2P file & text transfer between two browser tabs
 * on the same origin before your FastAPI WebSocket server is ready.
 */
export class BroadcastChannelSignaling implements SignalingClient {
  readonly mode: SignalingMode = "broadcast";
  private channel: BroadcastChannel | null = null;
  private remotePeer: PeerInfo | null = null;
  private closed = false;
  private probeTimer: ReturnType<typeof setTimeout> | null = null;
  private joined = false;
  private unloadHandler: (() => void) | null = null;

  constructor(
    private readonly roomId: string,
    private readonly self: PeerInfo,
    private readonly callbacks: SignalingCallbacks
  ) {}

  async connect(): Promise<void> {
    if (typeof BroadcastChannel === "undefined") {
      this.callbacks.onError("BroadcastChannel is not supported in this browser. Switch to WebSocket signaling.");
      return;
    }

    const channelName = `instashare-room-${stripRoomCode(this.roomId)}`;
    this.channel = new BroadcastChannel(channelName);
    this.channel.onmessage = (event: MessageEvent<SignalingEnvelope>) => {
      this.handleMessage(event.data);
    };

    this.unloadHandler = () => {
      this.emit({ type: "peer-left", roomId: this.roomId, from: this.self.id });
    };
    window.addEventListener("beforeunload", this.unloadHandler);

    this.callbacks.onLog("info", `Joined local tab bridge channel (${stripRoomCode(this.roomId)})`);
    this.callbacks.onOpen?.();

    // Probe existing tabs first so a 3rd tab gets rejected cleanly
    let rejected = false;
    const originalOnRoomFull = this.callbacks.onRoomFull;
    this.callbacks.onRoomFull = (msg) => {
      rejected = true;
      originalOnRoomFull(msg);
    };

    this.emit({
      type: "probe",
      roomId: this.roomId,
      from: this.self.id,
      name: this.self.name,
      joinedAt: this.self.joinedAt,
    });

    await new Promise<void>((resolve) => {
      this.probeTimer = setTimeout(() => {
        this.callbacks.onRoomFull = originalOnRoomFull;
        if (!this.closed && !rejected) {
          this.joined = true;
          this.emit({
            type: "join",
            roomId: this.roomId,
            from: this.self.id,
            name: this.self.name,
            joinedAt: this.self.joinedAt,
          });
          this.callbacks.onLog("signal", "Waiting for second peer in room (1/2)");
        }
        resolve();
      }, 280);
    });
  }

  private emit(msg: SignalingEnvelope): void {
    if (this.closed || !this.channel) return;
    try {
      this.channel.postMessage(msg);
    } catch {
      // Ignore post errors if channel closed concurrently
    }
  }

  private handleMessage(msg: SignalingEnvelope): void {
    if (!msg || this.closed || msg.roomId !== this.roomId || msg.from === this.self.id) return;
    if (msg.to && msg.to !== this.self.id) return;

    switch (msg.type) {
      case "probe": {
        if (!this.joined) return;
        if (this.remotePeer && this.remotePeer.id !== msg.from) {
          this.emit({
            type: "room-full",
            roomId: this.roomId,
            from: this.self.id,
            to: msg.from,
            message: `Room ${this.roomId} already has 2/2 connected peers.`,
          });
        }
        break;
      }

      case "room-full": {
        this.callbacks.onLog("warn", msg.message ?? "Room is already full (2/2)");
        this.callbacks.onRoomFull(msg.message ?? "This room is already full (2/2 users).");
        this.close();
        break;
      }

      case "join": {
        if (!this.joined) return;
        if (this.remotePeer && this.remotePeer.id !== msg.from) {
          this.emit({
            type: "room-full",
            roomId: this.roomId,
            from: this.self.id,
            to: msg.from,
            message: `Room ${this.roomId} already has 2/2 connected peers.`,
          });
          return;
        }
        const peer: PeerInfo = {
          id: msg.from,
          name: msg.name ?? "Peer",
          joinedAt: msg.joinedAt ?? Date.now(),
        };
        this.remotePeer = peer;
        this.emit({
          type: "peer-ack",
          roomId: this.roomId,
          from: this.self.id,
          to: peer.id,
          name: this.self.name,
          joinedAt: this.self.joinedAt,
        });
        const isInitiator = decideInitiator(this.self, peer);
        this.callbacks.onLog("success", `${peer.name} entered room (2/2)`);
        this.callbacks.onPeerJoined(peer, isInitiator);
        break;
      }

      case "peer-ack": {
        if (!this.joined) return;
        if (this.remotePeer && this.remotePeer.id === msg.from) return;
        const peer: PeerInfo = {
          id: msg.from,
          name: msg.name ?? "Peer",
          joinedAt: msg.joinedAt ?? 0,
        };
        this.remotePeer = peer;
        const isInitiator = decideInitiator(this.self, peer);
        this.callbacks.onLog("success", `Matched with ${peer.name} (2/2)`);
        this.callbacks.onPeerJoined(peer, isInitiator);
        break;
      }

      case "peer-left": {
        if (this.remotePeer?.id === msg.from) {
          const leftName = this.remotePeer.name;
          this.remotePeer = null;
          this.callbacks.onLog("warn", `${leftName} left the room (1/2)`);
          this.callbacks.onPeerLeft(msg.from);
        }
        break;
      }

      case "offer": {
        if (msg.sdp) {
          this.callbacks.onLog("signal", "Received WebRTC SDP offer");
          this.callbacks.onOffer(msg.from, msg.sdp);
        }
        break;
      }

      case "answer": {
        if (msg.sdp) {
          this.callbacks.onLog("signal", "Received WebRTC SDP answer");
          this.callbacks.onAnswer(msg.from, msg.sdp);
        }
        break;
      }

      case "ice-candidate": {
        this.callbacks.onLog(
          "signal",
          msg.candidate ? "Received remote ICE candidate" : "Received end-of-ICE marker"
        );
        this.callbacks.onIceCandidate(msg.from, msg.candidate ?? null);
        break;
      }

      case "pong":
      case "ping": {
        break;
      }

      case "error": {
        this.callbacks.onLog("error", msg.message ?? "Signaling server error");
        this.callbacks.onError(msg.message ?? "Signaling error");
        break;
      }
    }
  }

  sendOffer(to: string, sdp: RTCSessionDescriptionInit): void {
    this.callbacks.onLog("signal", "Sent WebRTC SDP offer");
    this.emit({ type: "offer", roomId: this.roomId, from: this.self.id, to, sdp });
  }

  sendAnswer(to: string, sdp: RTCSessionDescriptionInit): void {
    this.callbacks.onLog("signal", "Sent WebRTC SDP answer");
    this.emit({ type: "answer", roomId: this.roomId, from: this.self.id, to, sdp });
  }

  sendIceCandidate(to: string, candidate: RTCIceCandidateInit | null): void {
    this.emit({ type: "ice-candidate", roomId: this.roomId, from: this.self.id, to, candidate });
  }

  close(): void {
    if (this.closed) return;
    if (this.joined) {
      this.emit({ type: "peer-left", roomId: this.roomId, from: this.self.id });
    }
    this.closed = true;
    if (this.probeTimer) {
      clearTimeout(this.probeTimer);
      this.probeTimer = null;
    }
    if (this.unloadHandler) {
      window.removeEventListener("beforeunload", this.unloadHandler);
      this.unloadHandler = null;
    }
    this.channel?.close();
    this.channel = null;
    this.remotePeer = null;
  }
}

/**
 * WebSocket signaling client ready for a FastAPI / Node.js local network server.
 *
 * Expected JSON messages:
 * Client -> Server: { type: "join" | "offer" | "answer" | "ice-candidate", roomId, from, to?, name?, sdp?, candidate? }
 * Server -> Client: { type: "peer-joined" | "peer-left" | "room-full" | "offer" | "answer" | "ice-candidate" | "error", ... }
 */
export class WebSocketSignaling implements SignalingClient {
  readonly mode: SignalingMode = "websocket";
  private ws: WebSocket | null = null;
  private closed = false;
  private remotePeer: PeerInfo | null = null;
  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private unloadHandler: (() => void) | null = null;
  private visibilityHandler: (() => void) | null = null;

  constructor(
    private readonly url: string,
    private readonly roomId: string,
    private readonly self: PeerInfo,
    private readonly callbacks: SignalingCallbacks
  ) {}

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      let settled = false;
      const roomCode = stripRoomCode(this.roomId);
      const separator = this.url.includes("?") ? "&" : "?";
      const endpoint = `${this.url}${separator}room=${encodeURIComponent(roomCode)}&peerId=${encodeURIComponent(this.self.id)}`;

      let socket: WebSocket;
      try {
        socket = new WebSocket(endpoint);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Invalid WebSocket URL";
        this.callbacks.onError(msg);
        reject(new Error(msg));
        return;
      }

      this.ws = socket;
      this.callbacks.onLog("info", `Connecting to signaling server: ${this.url}`);

      // Notify server immediately on tab close / refresh so the room slot frees up right away
      this.unloadHandler = () => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          try {
            this.ws.send(
              JSON.stringify({
                type: "peer-left",
                roomId: roomCode,
                from: this.self.id,
              })
            );
            this.ws.close(1000, "Page closed");
          } catch {
            // Ignore unload send errors
          }
        }
      };
      window.addEventListener("pagehide", this.unloadHandler);
      window.addEventListener("beforeunload", this.unloadHandler);

      socket.onopen = () => {
        if (this.closed) {
          socket.close();
          return;
        }
        this.callbacks.onLog("success", "WebSocket signaling connected");
        this.callbacks.onOpen?.();
        this.send({
          type: "join",
          roomId: roomCode,
          from: this.self.id,
          name: this.self.name,
          joinedAt: this.self.joinedAt,
        });
        // Keep signaling socket alive during long WebRTC transfers (avoids proxy/idle timeouts)
        this.heartbeatTimer = setInterval(() => {
          this.send({
            type: "ping",
            roomId: roomCode,
            from: this.self.id,
          });
        }, 25000);
        this.visibilityHandler = () => {
          if (document.visibilityState === "visible") {
            this.send({
              type: "ping",
              roomId: roomCode,
              from: this.self.id,
            });
          }
        };
        document.addEventListener("visibilitychange", this.visibilityHandler);
        settled = true;
        resolve();
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as SignalingEnvelope;
          this.handleMessage(msg);
        } catch {
          this.callbacks.onLog("warn", "Ignored malformed signaling message");
        }
      };

      socket.onerror = () => {
        const message = `Could not connect to WebSocket server at ${this.url}. Check that your signaling backend is running, or switch to Local Tab Demo mode in Settings.`;
        this.callbacks.onLog("error", "WebSocket connection failed");
        if (!settled) {
          settled = true;
          this.callbacks.onError(message);
          reject(new Error(message));
        } else {
          this.callbacks.onError(message);
        }
      };

      socket.onclose = (event) => {
        if (this.heartbeatTimer) {
          clearInterval(this.heartbeatTimer);
          this.heartbeatTimer = null;
        }
        if (this.visibilityHandler) {
          document.removeEventListener("visibilitychange", this.visibilityHandler);
          this.visibilityHandler = null;
        }
        if (!this.closed && event.code !== 1000 && settled) {
          this.callbacks.onLog(
            "warn",
            `Signaling socket closed (code ${event.code}). Active P2P transfer stays open.`
          );
        }
      };
    });
  }

  private send(msg: SignalingEnvelope): void {
    if (this.closed || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(msg));
  }

  private handleMessage(msg: SignalingEnvelope): void {
    if (!msg || this.closed || msg.from === this.self.id) return;

    switch (msg.type) {
      case "peer-joined":
      case "peer-ack":
      case "join": {
        const peer: PeerInfo = {
          id: msg.from,
          name: msg.name ?? "Peer",
          joinedAt: msg.joinedAt ?? Date.now(),
        };
        this.remotePeer = peer;
        const isInitiator = decideInitiator(this.self, peer);
        this.callbacks.onLog("success", `${peer.name} joined room (2/2)`);
        this.callbacks.onPeerJoined(peer, isInitiator);
        break;
      }

      case "peer-left": {
        if (this.remotePeer?.id === msg.from || !msg.from) {
          const leftId = msg.from || this.remotePeer?.id || "";
          const leftName = this.remotePeer?.name ?? "Peer";
          this.remotePeer = null;
          this.callbacks.onLog("warn", `${leftName} disconnected (1/2)`);
          this.callbacks.onPeerLeft(leftId);
        }
        break;
      }

      case "room-full": {
        this.callbacks.onLog("warn", msg.message ?? "Room is full (2/2)");
        this.callbacks.onRoomFull(msg.message ?? "This room is already full (2/2 users).");
        this.close();
        break;
      }

      case "offer": {
        if (msg.sdp) {
          this.callbacks.onLog("signal", "Received WebRTC SDP offer");
          this.callbacks.onOffer(msg.from, msg.sdp);
        }
        break;
      }

      case "answer": {
        if (msg.sdp) {
          this.callbacks.onLog("signal", "Received WebRTC SDP answer");
          this.callbacks.onAnswer(msg.from, msg.sdp);
        }
        break;
      }

      case "ice-candidate": {
        this.callbacks.onLog(
          "signal",
          msg.candidate ? "Received remote ICE candidate" : "Received end-of-ICE marker"
        );
        this.callbacks.onIceCandidate(msg.from, msg.candidate ?? null);
        break;
      }

      case "pong":
      case "ping": {
        break;
      }

      case "error": {
        this.callbacks.onLog("error", msg.message ?? "Signaling server error");
        this.callbacks.onError(msg.message ?? "Signaling error");
        break;
      }
    }
  }

  sendOffer(to: string, sdp: RTCSessionDescriptionInit): void {
    this.callbacks.onLog("signal", "Sent WebRTC SDP offer");
    this.send({ type: "offer", roomId: stripRoomCode(this.roomId), from: this.self.id, to, sdp });
  }

  sendAnswer(to: string, sdp: RTCSessionDescriptionInit): void {
    this.callbacks.onLog("signal", "Sent WebRTC SDP answer");
    this.send({ type: "answer", roomId: stripRoomCode(this.roomId), from: this.self.id, to, sdp });
  }

  sendIceCandidate(to: string, candidate: RTCIceCandidateInit | null): void {
    this.send({
      type: "ice-candidate",
      roomId: stripRoomCode(this.roomId),
      from: this.self.id,
      to,
      candidate,
    });
  }

  close(): void {
    if (this.closed) return;
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.unloadHandler) {
      window.removeEventListener("pagehide", this.unloadHandler);
      window.removeEventListener("beforeunload", this.unloadHandler);
      this.unloadHandler = null;
    }
    if (this.visibilityHandler) {
      document.removeEventListener("visibilitychange", this.visibilityHandler);
      this.visibilityHandler = null;
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.send({
        type: "peer-left",
        roomId: stripRoomCode(this.roomId),
        from: this.self.id,
      });
    }
    this.closed = true;
    this.ws?.close(1000, "User left room");
    this.ws = null;
    this.remotePeer = null;
  }
}

export function createSignalingClient(
  mode: SignalingMode,
  signalingUrl: string,
  roomId: string,
  self: PeerInfo,
  callbacks: SignalingCallbacks
): SignalingClient {
  if (mode === "websocket") {
    return new WebSocketSignaling(signalingUrl.trim(), roomId, self, callbacks);
  }
  return new BroadcastChannelSignaling(roomId, self, callbacks);
}
