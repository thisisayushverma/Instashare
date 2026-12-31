"use client";

import { useRef, useState } from "react";
import { AdBanner } from "@/components/AdBanner";
import {
  ActivityIcon,
  AlertIcon,
  ArchiveIcon,
  AudioIcon,
  CheckIcon,
  CodeIcon,
  CopyIcon,
  DownloadIcon,
  FileIcon,
  ImageIcon,
  LaptopIcon,
  MessageIcon,
  SendIcon,
  ShieldIcon,
  UploadCloudIcon,
  VideoIcon,
  XIcon,
} from "@/components/Icons";
import {
  formatBytes,
  formatShortTime,
  formatSpeed,
  formatTime,
  getFileCategory,
  isImageMime,
} from "@/lib/format";
import type {
  AppSettings,
  ConnectionLogEntry,
  FileTransferItem,
  PeerInfo,
  TextSnippet,
} from "@/types/share";

interface ConnectedViewProps {
  roomCode: string;
  selfPeer: PeerInfo | null;
  remotePeer: PeerInfo | null;
  isDataReady: boolean;
  pcState: RTCPeerConnectionState;
  iceState: RTCIceConnectionState;
  dcState: RTCDataChannelState;
  settings: AppSettings;
  transfers: FileTransferItem[];
  snippets: TextSnippet[];
  logs: ConnectionLogEntry[];
  error: string | null;
  onClearError: () => void;
  onSendFiles: (files: FileList | File[]) => void;
  onSendSnippet: (text: string) => boolean;
  onCancelTransfer: (id: string) => void;
  onClearCompleted: () => void;
  onToggleAutoDownload: () => void;
}

function FileCategoryIcon({ mimeType, name }: { mimeType: string; name: string }) {
  const category = getFileCategory(mimeType, name);
  const iconClass = "h-5 w-5";
  switch (category) {
    case "image":
      return <ImageIcon className={`${iconClass} text-sky-400`} />;
    case "video":
      return <VideoIcon className={`${iconClass} text-violet-400`} />;
    case "audio":
      return <AudioIcon className={`${iconClass} text-pink-400`} />;
    case "archive":
      return <ArchiveIcon className={`${iconClass} text-amber-400`} />;
    case "code":
      return <CodeIcon className={`${iconClass} text-emerald-400`} />;
    default:
      return <FileIcon className={`${iconClass} text-slate-300`} />;
  }
}

const PROTOCOL_SNIPPET = `// WebSocket Signaling JSON Protocol
// Client -> Server
{ "type": "join" | "offer" | "answer" | "ice-candidate",
  "roomId": "ABC123", "from": "peer-...", "to": "peer-...",
  "name": "Laptop", "sdp": {...}, "candidate": {...} }

// Server -> Client (max 2 peers per room)
{ "type": "peer-joined" | "peer-left" | "room-full" |
          "offer" | "answer" | "ice-candidate", ... }`;

export function ConnectedView({
  roomCode,
  selfPeer,
  remotePeer,
  isDataReady,
  pcState,
  iceState,
  dcState,
  settings,
  transfers,
  snippets,
  logs,
  error,
  onClearError,
  onSendFiles,
  onSendSnippet,
  onCancelTransfer,
  onClearCompleted,
  onToggleAutoDownload,
}: ConnectedViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [transferFilter, setTransferFilter] = useState<"all" | "sent" | "received">("all");
  const [sideTab, setSideTab] = useState<"text" | "connection">("text");
  const [draftText, setDraftText] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<FileTransferItem | null>(null);

  const filteredTransfers = transfers.filter((t) =>
    transferFilter === "all" ? true : t.direction === transferFilter
  );
  const hasCompleted = transfers.some(
    (t) => t.status === "completed" || t.status === "cancelled" || t.status === "failed"
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDataReady) return;
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (!isDataReady || !e.dataTransfer.files.length) return;
    onSendFiles(e.dataTransfer.files);
  };

  const handleSnippetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSendSnippet(draftText)) {
      setDraftText("");
    }
  };

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
      {/* Peer connection strip */}
      <div className="animate-fade-up flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#10141c]/90 px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-1.5 ring-1 ring-white/[0.08]">
            <LaptopIcon className="h-4 w-4 text-sky-400" />
            <span className="text-xs font-medium text-slate-100">
              {selfPeer?.name ?? "You"}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                isDataReady
                  ? "bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.75)]"
                  : "animate-pulse bg-amber-400"
              }`}
            />
            <span className="h-px w-5 bg-white/15" />
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-1.5 ring-1 ring-emerald-400/25">
            <LaptopIcon className="h-4 w-4 text-emerald-400" />
            <span className="text-xs font-medium text-emerald-100">
              {remotePeer?.name ?? "Peer"}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span
            className={`rounded-full px-2.5 py-1 font-medium ${
              isDataReady
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/25"
                : "bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/25"
            }`}
          >
            {isDataReady ? "P2P Channel Open (2/2)" : `Negotiating WebRTC (${dcState})…`}
          </span>
          {settings.lanOnly && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] px-2.5 py-1 text-slate-300 ring-1 ring-white/10">
              <ShieldIcon className="h-3 w-3 text-emerald-400" />
              <span>LAN-only</span>
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          <div className="flex items-center gap-2">
            <AlertIcon className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={onClearError}
            className="text-rose-300 hover:text-white cursor-pointer"
            aria-label="Dismiss error"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main 2-column workspace */}
      <div className="grid flex-1 gap-5 lg:grid-cols-[1fr_360px]">
        {/* Left: Dropzone + Transfers */}
        <section className="flex flex-col gap-5">
          {/* Dropzone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => {
              if (isDataReady) fileInputRef.current?.click();
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (isDataReady && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
              !isDataReady
                ? "cursor-wait border-white/10 bg-white/[0.015] opacity-70"
                : isDragging
                  ? "cursor-copy border-sky-400 bg-sky-500/10 shadow-[0_0_40px_rgba(56,189,248,0.14)]"
                  : "cursor-pointer border-white/12 bg-[#10141c]/70 hover:border-sky-400/45 hover:bg-sky-500/[0.04]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) {
                  onSendFiles(e.target.files);
                  e.target.value = "";
                }
              }}
            />
            <div
              className={`mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl transition ${
                isDragging
                  ? "scale-110 bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40"
                  : "bg-white/[0.05] text-sky-400 ring-1 ring-white/10 group-hover:bg-sky-500/15"
              }`}
            >
              <UploadCloudIcon className="h-6 w-6" />
            </div>
            <h2 className="text-base font-medium text-slate-100">
              {!isDataReady
                ? "Establishing direct peer channel…"
                : isDragging
                  ? "Release to send directly to peer"
                  : "Drop files here or click to browse"}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Sent directly over WebRTC DataChannel · Images, videos, PDFs, archives, any file
            </p>
          </div>

          {/* Transfers panel */}
          <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#10141c]/85">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3 sm:px-5">
              <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-0.5">
                {(["all", "sent", "received"] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setTransferFilter(filter)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition cursor-pointer ${
                      transferFilter === filter
                        ? "bg-white/[0.1] text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.autoDownload}
                    onChange={onToggleAutoDownload}
                    className="h-3.5 w-3.5 accent-sky-500 cursor-pointer"
                  />
                  <span>Auto-save</span>
                </label>
                {hasCompleted && (
                  <button
                    type="button"
                    onClick={onClearCompleted}
                    className="text-[11px] text-slate-500 transition hover:text-slate-300 cursor-pointer"
                  >
                    Clear done
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4 sm:p-5">
              {filteredTransfers.length === 0 ? (
                <div className="flex h-44 flex-col items-center justify-center text-center">
                  <div className="mb-2.5 rounded-xl bg-white/[0.04] p-3 text-slate-600">
                    <FileIcon className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-medium text-slate-300">No transfers yet</p>
                  <p className="mt-1 max-w-xs text-xs text-slate-500">
                    Files you send or receive in room {roomCode} will appear here with live progress.
                  </p>
                </div>
              ) : (
                filteredTransfers.map((item) => {
                  const isActive = item.status === "queued" || item.status === "transferring";
                  const canPreview =
                    item.blobUrl && isImageMime(item.mimeType) && item.status === "completed";
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5 transition hover:border-white/[0.12]"
                    >
                      <div className="flex items-start gap-3">
                        {/* Icon or thumbnail */}
                        {canPreview ? (
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            className="h-11 w-11 shrink-0 overflow-hidden rounded-lg ring-1 ring-white/10 transition hover:opacity-90 cursor-pointer"
                            title="Preview image"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.blobUrl}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
                          </button>
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] ring-1 ring-white/[0.08]">
                            <FileCategoryIcon mimeType={item.mimeType} name={item.name} />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-medium text-slate-100">
                              {item.name}
                            </p>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                                item.direction === "sent"
                                  ? "bg-sky-500/15 text-sky-300"
                                  : "bg-emerald-500/15 text-emerald-300"
                              }`}
                            >
                              {item.direction === "sent" ? "Sent" : "Received"}
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-slate-400">
                            <span>
                              {isActive
                                ? `${formatBytes(item.bytesTransferred)} / ${formatBytes(item.size)}`
                                : formatBytes(item.size)}
                            </span>
                            {item.status === "transferring" && item.speedBps > 0 && (
                              <span className="text-sky-300">{formatSpeed(item.speedBps)}</span>
                            )}
                            {item.status === "completed" && (
                              <span className="inline-flex items-center gap-1 text-emerald-400">
                                <CheckIcon className="h-3 w-3" />
                                Done
                              </span>
                            )}
                            {item.status === "queued" && (
                              <span className="text-slate-500">Queued</span>
                            )}
                            {item.status === "cancelled" && (
                              <span className="text-amber-400">Cancelled</span>
                            )}
                            {item.status === "failed" && (
                              <span className="text-rose-400">{item.error ?? "Failed"}</span>
                            )}
                          </div>

                          {/* Progress bar */}
                          {isActive && (
                            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-150"
                                style={{ width: `${Math.max(2, item.progress)}%` }}
                              />
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex shrink-0 items-center gap-1.5">
                          {isActive && (
                            <button
                              type="button"
                              onClick={() => onCancelTransfer(item.id)}
                              className="rounded-lg border border-white/10 p-1.5 text-slate-400 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
                              title="Cancel transfer"
                            >
                              <XIcon className="h-4 w-4" />
                            </button>
                          )}
                          {item.status === "completed" &&
                            item.direction === "received" &&
                            item.blobUrl && (
                              <a
                                href={item.blobUrl}
                                download={item.name}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-400/25 transition hover:bg-emerald-500/25"
                              >
                                <DownloadIcon className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Save</span>
                              </a>
                            )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Right sidebar: Quick Text & Connection diagnostics */}
        <aside className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#10141c]/85">
          <div className="grid grid-cols-2 border-b border-white/[0.07] bg-white/[0.015] p-1">
            <button
              type="button"
              onClick={() => setSideTab("text")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition cursor-pointer ${
                sideTab === "text"
                  ? "bg-white/[0.09] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <MessageIcon className="h-3.5 w-3.5" />
              <span>Text &amp; Links</span>
              {snippets.length > 0 && (
                <span className="rounded-full bg-sky-500/20 px-1.5 text-[10px] text-sky-300">
                  {snippets.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSideTab("connection")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium transition cursor-pointer ${
                sideTab === "connection"
                  ? "bg-white/[0.09] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <ActivityIcon className="h-3.5 w-3.5" />
              <span>Connection</span>
            </button>
          </div>

          {sideTab === "text" ? (
            <div className="flex flex-1 flex-col">
              <div className="flex-1 space-y-2.5 overflow-y-auto p-4" style={{ maxHeight: 420 }}>
                {snippets.length === 0 ? (
                  <div className="flex h-48 flex-col items-center justify-center text-center">
                    <div className="mb-2.5 rounded-xl bg-white/[0.04] p-3 text-slate-600">
                      <MessageIcon className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-medium text-slate-300">Quick clipboard sharing</p>
                    <p className="mt-1 max-w-[220px] text-[11px] leading-relaxed text-slate-500">
                      Send links, code snippets, or notes straight to {remotePeer?.name ?? "your peer"}.
                    </p>
                  </div>
                ) : (
                  snippets.map((msg) => {
                    const isSelf = msg.direction === "sent";
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`group relative max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                            isSelf
                              ? "rounded-br-sm bg-sky-500/20 text-sky-50 ring-1 ring-sky-400/25"
                              : "rounded-bl-sm bg-white/[0.06] text-slate-100 ring-1 ring-white/[0.08]"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                          <div className="mt-1.5 flex items-center justify-between gap-3 text-[10px] text-slate-400">
                            <span>{formatShortTime(msg.timestamp)}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(msg.id, msg.text)}
                              className="inline-flex items-center gap-1 text-slate-300 transition hover:text-white cursor-pointer"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <CheckIcon className="h-3 w-3 text-emerald-400" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <CopyIcon className="h-3 w-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSnippetSubmit}
                className="border-t border-white/[0.07] p-3"
              >
                <div className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    value={draftText}
                    disabled={!isDataReady}
                    onChange={(e) => setDraftText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        if (onSendSnippet(draftText)) setDraftText("");
                      }
                    }}
                    placeholder={
                      isDataReady
                        ? "Send a link, note, or snippet…"
                        : "Waiting for DataChannel…"
                    }
                    className="flex-1 resize-none rounded-xl border border-white/10 bg-[#090b10] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-400/50 focus:outline-none disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!isDataReady || !draftText.trim()}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    aria-label="Send text snippet"
                  >
                    <SendIcon className="h-4 w-4" />
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 text-xs">
              {/* Stats grid */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    label: "Signaling",
                    value: settings.signalingMode === "websocket" ? "WebSocket" : "Tab Bridge",
                    tone: "text-slate-100",
                  },
                  {
                    label: "PeerConn",
                    value: pcState,
                    tone: pcState === "connected" ? "text-emerald-400" : "text-amber-300",
                  },
                  {
                    label: "ICE State",
                    value: iceState,
                    tone:
                      iceState === "connected" || iceState === "completed"
                        ? "text-emerald-400"
                        : "text-slate-300",
                  },
                  {
                    label: "DataChannel",
                    value: dcState,
                    tone: dcState === "open" ? "text-emerald-400" : "text-amber-300",
                  },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-white/[0.06] bg-[#090b10] p-2.5"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">
                      {stat.label}
                    </div>
                    <div className={`mt-1 font-mono text-xs font-medium ${stat.tone}`}>
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Event log */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-500">
                    Live Handshake Log
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        "logs",
                        logs
                          .map((entry) => `${formatTime(entry.timestamp)} [${entry.level}] ${entry.message}`)
                          .join("\n")
                      )
                    }
                    className="inline-flex items-center gap-1 text-[10px] text-sky-400 hover:text-sky-300 cursor-pointer"
                  >
                    {copiedId === "logs" ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl border border-white/[0.06] bg-[#090b10] p-2.5 font-mono text-[10.5px]">
                  {logs.map((entry) => {
                    const color =
                      entry.level === "success"
                        ? "text-emerald-400"
                        : entry.level === "warn"
                          ? "text-amber-300"
                          : entry.level === "error"
                            ? "text-rose-400"
                            : entry.level === "signal"
                              ? "text-sky-300"
                              : "text-slate-400";
                    return (
                      <div key={entry.id} className="flex gap-2 leading-relaxed">
                        <span className="shrink-0 text-slate-600">
                          {formatTime(entry.timestamp)}
                        </span>
                        <span className={color}>{entry.message}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Backend Socket Contract */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-500">
                    Socket Backend Contract
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyText("protocol", PROTOCOL_SNIPPET)}
                    className="inline-flex items-center gap-1 text-[10px] text-sky-400 hover:text-sky-300 cursor-pointer"
                  >
                    {copiedId === "protocol" ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-xl border border-white/[0.06] bg-[#090b10] p-2.5 font-mono text-[10px] leading-relaxed text-slate-400">
                  {PROTOCOL_SNIPPET}
                </pre>
              </div>
            </div>
          )}
        </aside>
      </div>

      <AdBanner slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_CONNECTED} />

      {/* Image preview lightbox */}
      {previewItem && previewItem.blobUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="animate-fade-up relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#10141c] p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between gap-4 px-1">
              <span className="truncate text-xs font-medium text-slate-200">
                {previewItem.name} · {formatBytes(previewItem.size)}
              </span>
              <div className="flex items-center gap-2">
                {previewItem.direction === "received" && (
                  <a
                    href={previewItem.blobUrl}
                    download={previewItem.name}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/30"
                  >
                    <DownloadIcon className="h-3.5 w-3.5" />
                    Save
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </div>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewItem.blobUrl}
              alt={previewItem.name}
              className="max-h-[78vh] rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
