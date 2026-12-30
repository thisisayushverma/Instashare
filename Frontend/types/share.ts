export type SignalingMode = "broadcast" | "websocket";

export type RoomStage = "lobby" | "waiting" | "connected";

export type TransferDirection = "sent" | "received";

export type TransferStatus =
  | "queued"
  | "transferring"
  | "completed"
  | "cancelled"
  | "failed";

export interface PeerInfo {
  id: string;
  name: string;
  joinedAt: number;
}

export interface FileTransferItem {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  direction: TransferDirection;
  status: TransferStatus;
  progress: number; // 0..100
  bytesTransferred: number;
  speedBps: number;
  createdAt: number;
  completedAt?: number;
  blobUrl?: string;
  error?: string;
}

export interface TextSnippet {
  id: string;
  text: string;
  direction: TransferDirection;
  senderName: string;
  timestamp: number;
}

export interface ConnectionLogEntry {
  id: string;
  timestamp: number;
  level: "info" | "signal" | "success" | "warn" | "error";
  message: string;
}

export interface AppSettings {
  signalingMode: SignalingMode;
  signalingUrl: string;
  lanOnly: boolean;
  autoDownload: boolean;
}

export interface SignalingEnvelope {
  type:
    | "probe"
    | "join"
    | "peer-ack"
    | "peer-joined"
    | "peer-left"
    | "room-full"
    | "offer"
    | "answer"
    | "ice-candidate"
    | "ping"
    | "pong"
    | "error";
  roomId: string;
  from: string;
  to?: string;
  name?: string;
  joinedAt?: number;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit | null;
  message?: string;
}

export type DataChannelPayload =
  | {
      kind: "file-meta";
      id: string;
      name: string;
      size: number;
      mimeType: string;
      totalChunks: number;
    }
  | {
      kind: "file-complete";
      id: string;
    }
  | {
      kind: "file-cancel";
      id: string;
    }
  | {
      kind: "text";
      id: string;
      text: string;
      senderName: string;
      timestamp: number;
    }
  | {
      kind: "peer-info";
      name: string;
    };
