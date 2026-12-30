"use client";

import { LogOutIcon, SettingsIcon, WifiShareIcon } from "@/components/Icons";
import type { AppSettings, RoomStage } from "@/types/share";

interface HeaderProps {
  stage: RoomStage;
  roomCode: string;
  peerCount: number;
  settings: AppSettings;
  onOpenSettings: () => void;
  onLeaveRoom: () => void;
}

export function Header({
  stage,
  roomCode,
  peerCount,
  settings,
  onOpenSettings,
  onLeaveRoom,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#090b10]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/25">
            <WifiShareIcon className="h-[18px] w-[18px]" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-slate-100">
                InstaShare
              </span>
              <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-slate-400 sm:inline-block">
                LAN P2P
              </span>
            </div>
            <p className="hidden text-xs text-slate-500 sm:block">
              Direct WebRTC file sharing
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {stage !== "lobby" && (
            <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs md:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  stage === "connected"
                    ? "bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.75)]"
                    : "animate-pulse bg-amber-400"
                }`}
              />
              <span className="font-mono font-medium tracking-wider text-slate-200">
                {roomCode}
              </span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-400">{peerCount}/2 peers</span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white cursor-pointer"
            title="Configure signaling & transfer settings"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                settings.signalingMode === "websocket" ? "bg-sky-400" : "bg-violet-400"
              }`}
            />
            <span className="hidden sm:inline">
              {settings.signalingMode === "websocket" ? "Socket Server" : "Tab Bridge"}
            </span>
            <SettingsIcon className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {stage !== "lobby" && (
            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/20 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:border-rose-500/35 hover:bg-rose-500/15 hover:text-rose-200 cursor-pointer"
            >
              <LogOutIcon className="h-3.5 w-3.5" />
              <span>Leave</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
