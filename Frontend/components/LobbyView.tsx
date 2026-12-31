"use client";

import { useState, useSyncExternalStore } from "react";
import { AdBanner } from "@/components/AdBanner";
import {
  AlertIcon,
  ArrowRightIcon,
  LaptopIcon,
  PlusIcon,
  RefreshIcon,
  ShieldIcon,
  UsersIcon,
} from "@/components/Icons";
import { generateRoomCode, normalizeRoomCode } from "@/lib/format";
import type { AppSettings } from "@/types/share";

let clientRoomCode = "";
const roomCodeListeners = new Set<() => void>();

function subscribeRoomCode(callback: () => void): () => void {
  roomCodeListeners.add(callback);
  return () => {
    roomCodeListeners.delete(callback);
  };
}

function getClientRoomCode(): string {
  if (!clientRoomCode) {
    clientRoomCode = generateRoomCode();
  }
  return clientRoomCode;
}

function regenerateClientRoomCode(): void {
  clientRoomCode = generateRoomCode();
  for (const listener of roomCodeListeners) {
    listener();
  }
}

interface LobbyViewProps {
  deviceName: string;
  onDeviceNameChange: (name: string) => void;
  initialRoomCode: string;
  settings: AppSettings;
  isJoining: boolean;
  error: string | null;
  onClearError: () => void;
  onEnterRoom: (roomCode: string, name: string) => void;
  onOpenSettings: () => void;
}

export function LobbyView({
  deviceName,
  onDeviceNameChange,
  initialRoomCode,
  settings,
  isJoining,
  error,
  onClearError,
  onEnterRoom,
  onOpenSettings,
}: LobbyViewProps) {
  const [tab, setTab] = useState<"create" | "join">(initialRoomCode ? "join" : "create");
  const newRoomCode = useSyncExternalStore(
    subscribeRoomCode,
    getClientRoomCode,
    () => ""
  );
  const [joinCode, setJoinCode] = useState<string>(initialRoomCode);

  const activeCode = tab === "create" ? newRoomCode : joinCode;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onEnterRoom(activeCode, deviceName);
  };

  return (
    <div className="dot-grid relative flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
      <div className="animate-fade-up w-full max-w-lg">
        {/* Heading */}
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-sky-400/20 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
            <ShieldIcon className="h-3.5 w-3.5" />
            <span>Peer-to-peer · Zero cloud upload</span>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
            Share files across your local network
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-400">
            Enter a room first, share the code with a second peer, and exchange files or snippets directly via WebRTC.
          </p>
        </div>

        {/* Main Card */}
        <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#10141c]/95 shadow-2xl shadow-black/50 backdrop-blur-xl">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 border-b border-white/[0.08] bg-white/[0.02] p-1.5">
            <button
              type="button"
              onClick={() => {
                setTab("create");
                onClearError();
              }}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition cursor-pointer ${
                tab === "create"
                  ? "bg-white/[0.09] text-white shadow-sm ring-1 ring-white/10"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <PlusIcon className="h-4 w-4" />
              <span>Create Room</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("join");
                onClearError();
              }}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition cursor-pointer ${
                tab === "join"
                  ? "bg-white/[0.09] text-white shadow-sm ring-1 ring-white/10"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <UsersIcon className="h-4 w-4" />
              <span>Join Room</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-6">
            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-xs leading-relaxed text-rose-200">
                <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            {/* Device Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="device-name"
                className="flex items-center gap-1.5 text-xs font-medium text-slate-300"
              >
                <LaptopIcon className="h-3.5 w-3.5 text-slate-400" />
                <span>Your device name</span>
              </label>
              <input
                id="device-name"
                type="text"
                maxLength={28}
                value={deviceName}
                onChange={(e) => onDeviceNameChange(e.target.value)}
                placeholder="e.g. Ayush Laptop"
                className="w-full rounded-xl border border-white/10 bg-[#090b10] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-600 transition focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            {/* Room Code */}
            {tab === "create" ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">
                    New room code (max 2 peers)
                  </span>
                  <button
                    type="button"
                    onClick={regenerateClientRoomCode}
                    className="inline-flex items-center gap-1 text-xs text-sky-400 transition hover:text-sky-300 cursor-pointer"
                  >
                    <RefreshIcon className="h-3 w-3" />
                    <span>Regenerate</span>
                  </button>
                </div>
                <div className="flex items-center justify-center rounded-xl border border-dashed border-sky-400/35 bg-sky-500/[0.06] py-3.5">
                  <span className="font-mono text-2xl font-semibold tracking-[0.22em] text-sky-200">
                    {newRoomCode || "•••-•••"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label
                  htmlFor="join-room-code"
                  className="block text-xs font-medium text-slate-300"
                >
                  Enter room code
                </label>
                <input
                  id="join-room-code"
                  type="text"
                  autoFocus
                  value={joinCode}
                  onChange={(e) => {
                    onClearError();
                    setJoinCode(normalizeRoomCode(e.target.value));
                  }}
                  placeholder="ABC-123"
                  className="w-full rounded-xl border border-white/10 bg-[#090b10] px-4 py-3 text-center font-mono text-xl font-semibold uppercase tracking-[0.24em] text-slate-100 placeholder:text-slate-600 transition focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isJoining || activeCode.replace("-", "").length < 4}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/20 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {isJoining ? (
                <span>Connecting to room…</span>
              ) : (
                <>
                  <span>{tab === "create" ? "Enter Room & Wait for Peer" : "Join Room"}</span>
                  <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>

            <div className="flex items-center justify-between border-t border-white/[0.07] pt-3.5 text-[11px] text-slate-500">
              <span>
                Transport:{" "}
                <strong className="font-medium text-slate-300">
                  {settings.signalingMode === "websocket" ? "WebSocket Signaling" : "Local Tab Bridge"}
                </strong>
              </span>
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-sky-400/90 transition hover:text-sky-300 cursor-pointer"
              >
                Configure
              </button>
            </div>
          </form>
        </div>

        {/* 3-Step Flow */}
        <div className="mt-7 grid grid-cols-3 gap-3 text-center">
          {[
            { num: "01", title: "Enter Room", desc: "First peer creates code" },
            { num: "02", title: "Peer Joins", desc: "Room locks at 2/2 users" },
            { num: "03", title: "Share Direct", desc: "WebRTC LAN data channel" },
          ].map((step) => (
            <div
              key={step.num}
              className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-3"
            >
              <div className="font-mono text-[10px] font-semibold tracking-widest text-sky-400/80">
                {step.num}
              </div>
              <div className="mt-1 text-xs font-medium text-slate-200">{step.title}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">{step.desc}</div>
            </div>
          ))}
        </div>

        {/* Ad slot (collapses cleanly when AdSense env vars are unset) */}
        <AdBanner slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_LOBBY} className="mt-6" />

        {/* Compact FAQ for clarity & AdSense review */}
        <section className="mt-8 grid gap-3 sm:grid-cols-2">
          {[
            {
              q: "Are my files uploaded to a server?",
              a: "No. Once both peers join the room, files travel directly between browsers over encrypted WebRTC DataChannels.",
            },
            {
              q: "Does it use internet data on same Wi-Fi?",
              a: "WebRTC prefers a direct local route (host ↔ host) on the same Wi-Fi, so large file transfers stay on your router.",
            },
          ].map((item) => (
            <div
              key={item.q}
              className="rounded-xl border border-white/[0.06] bg-[#10141c]/55 p-4"
            >
              <h2 className="text-xs font-medium text-slate-200">{item.q}</h2>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{item.a}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
