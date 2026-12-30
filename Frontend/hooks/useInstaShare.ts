"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createId, normalizeRoomCode, suggestDeviceName } from "@/lib/format";
import { createSignalingClient, type SignalingClient } from "@/lib/signaling";
import { WebRTCPeerManager } from "@/lib/webrtc";
import type {
  AppSettings,
  ConnectionLogEntry,
  FileTransferItem,
  PeerInfo,
  RoomStage,
  TextSnippet,
} from "@/types/share";

const SETTINGS_STORAGE_KEY = "instashare.settings.v1";
const NAME_STORAGE_KEY = "instashare.deviceName.v1";
const STORE_CHANGE_EVENT = "instashare:store-change";

const CONFIGURED_SIGNALING_URL = process.env.NEXT_PUBLIC_SIGNALING_URL?.trim() ?? "";
const HAS_CONFIGURED_SIGNALING = CONFIGURED_SIGNALING_URL.length > 0;

function getDefaultSignalingUrl(): string {
  if (HAS_CONFIGURED_SIGNALING) {
    return CONFIGURED_SIGNALING_URL;
  }
  if (typeof window !== "undefined") {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${protocol}//${window.location.hostname}:8000/ws`;
  }
  return "ws://localhost:8000/ws";
}

function normalizeSignalingUrlForHost(url: string): string {
  if (typeof window === "undefined") return url;
  const host = window.location.hostname;
  const isLocalPage = host === "localhost" || host === "127.0.0.1";
  if (!isLocalPage) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        parsed.hostname = host;
        return parsed.toString();
      }
    } catch {
      return url;
    }
  }
  return url;
}

const DEFAULT_SETTINGS: AppSettings = {
  signalingMode: HAS_CONFIGURED_SIGNALING ? "websocket" : "broadcast",
  signalingUrl: HAS_CONFIGURED_SIGNALING ? CONFIGURED_SIGNALING_URL : "ws://localhost:8000/ws",
  lanOnly: !HAS_CONFIGURED_SIGNALING,
  autoDownload: false,
};

let cachedSettingsRaw: string | null | undefined;
let cachedSettingsObj: AppSettings = DEFAULT_SETTINGS;

function subscribeClientStore(callback: () => void): () => void {
  const onChange = () => callback();
  window.addEventListener("storage", onChange);
  window.addEventListener(STORE_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(STORE_CHANGE_EVENT, onChange);
  };
}

function getClientDeviceName(): string {
  try {
    const saved = window.localStorage.getItem(NAME_STORAGE_KEY);
    return saved && saved.trim() ? saved.trim() : suggestDeviceName();
  } catch {
    return suggestDeviceName();
  }
}

function getClientSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw === cachedSettingsRaw) return cachedSettingsObj;
    cachedSettingsRaw = raw;
    const defaultUrl = getDefaultSignalingUrl();
    if (!raw) {
      cachedSettingsObj = { ...DEFAULT_SETTINGS, signalingUrl: defaultUrl };
      return cachedSettingsObj;
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const rawUrl =
      typeof parsed.signalingUrl === "string" && parsed.signalingUrl.trim()
        ? parsed.signalingUrl.trim()
        : defaultUrl;
    cachedSettingsObj = {
      signalingMode: parsed.signalingMode === "websocket" || parsed.signalingMode === "broadcast"
        ? parsed.signalingMode
        : DEFAULT_SETTINGS.signalingMode,
      signalingUrl: normalizeSignalingUrlForHost(rawUrl),
      lanOnly: typeof parsed.lanOnly === "boolean" ? parsed.lanOnly : DEFAULT_SETTINGS.lanOnly,
      autoDownload: typeof parsed.autoDownload === "boolean" ? parsed.autoDownload : false,
    };
    return cachedSettingsObj;
  } catch {
    return { ...DEFAULT_SETTINGS, signalingUrl: getDefaultSignalingUrl() };
  }
}

function triggerBlobDownload(blobUrl: string, fileName: string): void {
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = fileName;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function useInstaShare() {
  const deviceName = useSyncExternalStore(
    subscribeClientStore,
    getClientDeviceName,
    () => "Peer Device"
  );
  const settings = useSyncExternalStore(
    subscribeClientStore,
    getClientSettings,
    () => DEFAULT_SETTINGS
  );
  const [stage, setStage] = useState<RoomStage>("lobby");
  const [roomCode, setRoomCode] = useState<string>("");
  const [selfPeer, setSelfPeer] = useState<PeerInfo | null>(null);
  const [remotePeer, setRemotePeer] = useState<PeerInfo | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pcState, setPcState] = useState<RTCPeerConnectionState>("new");
  const [iceState, setIceState] = useState<RTCIceConnectionState>("new");
  const [dcState, setDcState] = useState<RTCDataChannelState>("closed");

  const [transfers, setTransfers] = useState<FileTransferItem[]>([]);
  const [snippets, setSnippets] = useState<TextSnippet[]>([]);
  const [logs, setLogs] = useState<ConnectionLogEntry[]>([]);

  const signalingRef = useRef<SignalingClient | null>(null);
  const rtcRef = useRef<WebRTCPeerManager | null>(null);
  const settingsRef = useRef<AppSettings>(DEFAULT_SETTINGS);
  const blobUrlsRef = useRef<string[]>([]);
  const remotePeerRef = useRef<PeerInfo | null>(null);
  const selfPeerRef = useRef<PeerInfo | null>(null);
  const dcWasOpenRef = useRef(false);
  const dcStateRef = useRef<RTCDataChannelState>("closed");

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const addLog = useCallback((level: ConnectionLogEntry["level"], message: string) => {
    setLogs((prev) => [
      ...prev.slice(-79),
      { id: createId("log"), timestamp: Date.now(), level, message },
    ]);
  }, []);

  const setDeviceName = useCallback((name: string) => {
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, name);
      window.dispatchEvent(new Event(STORE_CHANGE_EVENT));
    } catch {
      // Ignore storage error
    }
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, serialized);
      cachedSettingsRaw = serialized;
      cachedSettingsObj = next;
      window.dispatchEvent(new Event(STORE_CHANGE_EVENT));
    } catch {
      // Ignore storage error
    }
  }, []);

  const tearDownRtc = useCallback(() => {
    rtcRef.current?.close();
    rtcRef.current = null;
    dcWasOpenRef.current = false;
    dcStateRef.current = "closed";
    setPcState("new");
    setIceState("new");
    setDcState("closed");
  }, []);

  const leaveRoom = useCallback(() => {
    signalingRef.current?.close();
    signalingRef.current = null;
    tearDownRtc();

    remotePeerRef.current = null;
    selfPeerRef.current = null;
    setRemotePeer(null);
    setSelfPeer(null);
    setRoomCode("");
    setStage("lobby");
    setIsJoining(false);

    // Clear URL ?room= query param gently without reload
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.has("room")) {
        url.searchParams.delete("room");
        window.history.replaceState({}, "", url.toString());
      }
    }
  }, [tearDownRtc]);

  useEffect(() => {
    const urls = blobUrlsRef;
    return () => {
      signalingRef.current?.close();
      rtcRef.current?.close();
      for (const url of urls.current) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  const createPeerManager = useCallback(
    (peer: PeerInfo, self: PeerInfo) => {
      tearDownRtc();
      const manager = new WebRTCPeerManager(self.name, settingsRef.current.lanOnly, {
        onIceCandidate: (candidate) => {
          signalingRef.current?.sendIceCandidate(peer.id, candidate);
        },
        onConnectionStateChange: (state) => setPcState(state),
        onIceStateChange: (state) => setIceState(state),
        onDataChannelStateChange: (state) => {
          dcStateRef.current = state;
          setDcState(state);
          if (state === "open") {
            dcWasOpenRef.current = true;
          } else if (state === "closed" && dcWasOpenRef.current) {
            dcWasOpenRef.current = false;
            tearDownRtc();
            remotePeerRef.current = null;
            setRemotePeer(null);
            setStage("waiting");
            addLog("warn", "Peer disconnected — returned to waiting room (1/2).");
          }
        },
        onPeerInfo: (name) => {
          setRemotePeer((prev) => (prev ? { ...prev, name } : prev));
        },
        onTextMessage: (msg) => {
          setSnippets((prev) => [
            ...prev,
            {
              id: msg.id,
              text: msg.text,
              direction: "received",
              senderName: msg.senderName,
              timestamp: msg.timestamp,
            },
          ]);
        },
        onIncomingFileStart: (meta) => {
          setTransfers((prev) => [
            {
              id: meta.id,
              name: meta.name,
              size: meta.size,
              mimeType: meta.mimeType,
              direction: "received",
              status: "transferring",
              progress: 0,
              bytesTransferred: 0,
              speedBps: 0,
              createdAt: Date.now(),
            },
            ...prev,
          ]);
        },
        onIncomingFileProgress: (id, bytesReceived, totalBytes, speedBps) => {
          const progress = totalBytes > 0 ? Math.min(100, (bytesReceived / totalBytes) * 100) : 100;
          setTransfers((prev) =>
            prev.map((item) =>
              item.id === id
                ? {
                    ...item,
                    bytesTransferred: bytesReceived,
                    progress,
                    speedBps,
                    status: "transferring",
                  }
                : item
            )
          );
        },
        onIncomingFileComplete: (id, blob, meta) => {
          const blobUrl = URL.createObjectURL(blob);
          blobUrlsRef.current.push(blobUrl);
          setTransfers((prev) =>
            prev.map((item) =>
              item.id === id
                ? {
                    ...item,
                    bytesTransferred: meta.size,
                    progress: 100,
                    speedBps: 0,
                    status: "completed",
                    completedAt: Date.now(),
                    blobUrl,
                  }
                : item
            )
          );
          if (settingsRef.current.autoDownload) {
            triggerBlobDownload(blobUrl, meta.name);
          }
        },
        onIncomingFileCancel: (id) => {
          setTransfers((prev) =>
            prev.map((item) =>
              item.id === id && item.status !== "completed"
                ? { ...item, status: "cancelled", speedBps: 0 }
                : item
            )
          );
        },
        onOutgoingFileProgress: (id, bytesSent, totalBytes, speedBps) => {
          const progress = totalBytes > 0 ? Math.min(100, (bytesSent / totalBytes) * 100) : 100;
          setTransfers((prev) =>
            prev.map((item) =>
              item.id === id
                ? {
                    ...item,
                    bytesTransferred: bytesSent,
                    progress,
                    speedBps,
                    status: "transferring",
                  }
                : item
            )
          );
        },
        onOutgoingFileComplete: (id) => {
          setTransfers((prev) =>
            prev.map((item) =>
              item.id === id
                ? {
                    ...item,
                    bytesTransferred: item.size,
                    progress: 100,
                    speedBps: 0,
                    status: "completed",
                    completedAt: Date.now(),
                  }
                : item
            )
          );
        },
        onOutgoingFileError: (id, errMsg) => {
          setTransfers((prev) =>
            prev.map((item) =>
              item.id === id
                ? { ...item, status: "failed", speedBps: 0, error: errMsg }
                : item
            )
          );
        },
        onLog: addLog,
      });

      rtcRef.current = manager;
      return manager;
    },
    [addLog, tearDownRtc]
  );

  const joinRoom = useCallback(
    async (rawCode: string, customName?: string) => {
      const normalized = normalizeRoomCode(rawCode);
      if (normalized.replace("-", "").length < 4) {
        setError("Enter a valid room code (at least 4 characters).");
        return;
      }

      const finalName = (customName ?? deviceName).trim() || suggestDeviceName();
      setDeviceName(finalName);
      setError(null);
      setIsJoining(true);
      setLogs([]);
      setTransfers([]);
      setSnippets([]);

      // Clean up any existing session first
      signalingRef.current?.close();
      tearDownRtc();

      const self: PeerInfo = {
        id: createId("peer"),
        name: finalName,
        joinedAt: Date.now(),
      };
      selfPeerRef.current = self;
      setSelfPeer(self);
      setRoomCode(normalized);

      const client = createSignalingClient(
        settingsRef.current.signalingMode,
        settingsRef.current.signalingUrl,
        normalized,
        self,
        {
          onPeerJoined: (peer, isInitiator) => {
            remotePeerRef.current = peer;
            setRemotePeer(peer);
            setStage("connected");
            const manager = createPeerManager(peer, self);
            if (isInitiator) {
              void manager
                .createOffer()
                .then((offer) => {
                  signalingRef.current?.sendOffer(peer.id, offer);
                })
                .catch((err) => {
                  addLog("error", err instanceof Error ? err.message : "Failed to create offer");
                });
            }
          },
          onPeerLeft: () => {
            // If direct WebRTC DataChannel is actively open, keep it alive
            // (a signaling timeout or Render restart shouldn't kill an active P2P transfer)
            if (dcStateRef.current === "open") {
              addLog("warn", "Signaling peer left — keeping active P2P channel open.");
              return;
            }
            tearDownRtc();
            remotePeerRef.current = null;
            setRemotePeer(null);
            setStage("waiting");
            addLog("info", "Returned to waiting room (1/2). Ready for another peer.");
          },
          onRoomFull: (message) => {
            setError(message);
            signalingRef.current = null;
            tearDownRtc();
            setRemotePeer(null);
            setSelfPeer(null);
            setRoomCode("");
            setStage("lobby");
            setIsJoining(false);
          },
          onOffer: (from, sdp) => {
            const currentPeer = remotePeerRef.current ?? {
              id: from,
              name: "Peer",
              joinedAt: Date.now(),
            };
            if (!rtcRef.current) {
              createPeerManager(currentPeer, self);
            }
            void rtcRef.current
              ?.handleOffer(sdp)
              .then((answer) => {
                signalingRef.current?.sendAnswer(from, answer);
              })
              .catch((err) => {
                addLog("error", err instanceof Error ? err.message : "Failed to handle offer");
              });
          },
          onAnswer: (_from, sdp) => {
            void rtcRef.current?.handleAnswer(sdp).catch((err) => {
              addLog("error", err instanceof Error ? err.message : "Failed to handle answer");
            });
          },
          onIceCandidate: (_from, candidate) => {
            void rtcRef.current?.addIceCandidate(candidate);
          },
          onError: (message) => {
            setError(message);
            setIsJoining(false);
          },
          onLog: addLog,
        }
      );

      signalingRef.current = client;

      try {
        await client.connect();
        setIsJoining(false);
        setStage((prev) => (prev === "connected" ? "connected" : "waiting"));
        if (typeof window !== "undefined") {
          const url = new URL(window.location.href);
          url.searchParams.set("room", normalized);
          window.history.replaceState({}, "", url.toString());
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to join room.";
        setError(message);
        client.close();
        signalingRef.current = null;
        setIsJoining(false);
        setStage("lobby");
      }
    },
    [addLog, createPeerManager, deviceName, setDeviceName, tearDownRtc]
  );

  const sendFiles = useCallback(
    (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;
      if (!rtcRef.current?.isChannelOpen()) {
        setError("Wait for the peer DataChannel to open before sending files.");
        return;
      }
      setError(null);

      const newItems: FileTransferItem[] = list.map((file) => {
        const id = createId("file");
        const blobUrl = URL.createObjectURL(file);
        blobUrlsRef.current.push(blobUrl);
        rtcRef.current?.enqueueFile(id, file);
        return {
          id,
          name: file.name,
          size: file.size,
          mimeType: file.type || "application/octet-stream",
          direction: "sent",
          status: "queued",
          progress: 0,
          bytesTransferred: 0,
          speedBps: 0,
          createdAt: Date.now(),
          blobUrl,
        };
      });

      setTransfers((prev) => [...newItems.reverse(), ...prev]);
      addLog("info", `Queued ${list.length} file${list.length > 1 ? "s" : ""} for P2P transfer`);
    },
    [addLog]
  );

  const sendSnippet = useCallback(
    (text: string): boolean => {
      const trimmed = text.trim();
      if (!trimmed || !rtcRef.current?.isChannelOpen()) return false;
      const id = createId("txt");
      const timestamp = Date.now();
      const ok = rtcRef.current.sendText(id, trimmed, timestamp);
      if (ok) {
        setSnippets((prev) => [
          ...prev,
          {
            id,
            text: trimmed,
            direction: "sent",
            senderName: selfPeerRef.current?.name ?? deviceName,
            timestamp,
          },
        ]);
      }
      return ok;
    },
    [deviceName]
  );

  const cancelTransfer = useCallback((id: string) => {
    rtcRef.current?.cancelTransfer(id);
    setTransfers((prev) =>
      prev.map((item) =>
        item.id === id && item.status !== "completed"
          ? { ...item, status: "cancelled", speedBps: 0 }
          : item
      )
    );
  }, []);

  const clearCompletedTransfers = useCallback(() => {
    setTransfers((prev) => prev.filter((item) => item.status === "queued" || item.status === "transferring"));
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const isDataReady = stage === "connected" && dcState === "open";
  const peerCount = stage === "lobby" ? 0 : stage === "waiting" ? 1 : 2;

  return {
    deviceName,
    setDeviceName,
    settings,
    updateSettings,
    stage,
    roomCode,
    selfPeer,
    remotePeer,
    peerCount,
    isJoining,
    isDataReady,
    error,
    clearError,
    pcState,
    iceState,
    dcState,
    transfers,
    snippets,
    logs,
    joinRoom,
    leaveRoom,
    sendFiles,
    sendSnippet,
    cancelTransfer,
    clearCompletedTransfers,
  };
}
