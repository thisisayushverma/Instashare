"use client";

import { useState } from "react";
import { AdBanner } from "@/components/AdBanner";
import {
  CheckIcon,
  CopyIcon,
  LaptopIcon,
  LinkIcon,
  LockIcon,
  UsersIcon,
} from "@/components/Icons";
import type { AppSettings, ConnectionLogEntry } from "@/types/share";
import { formatTime } from "@/lib/format";

interface WaitingViewProps {
  roomCode: string;
  deviceName: string;
  settings: AppSettings;
  logs: ConnectionLogEntry[];
  onLeaveRoom: () => void;
}

export function WaitingView({
  roomCode,
  deviceName,
  settings,
  logs,
  onLeaveRoom,
}: WaitingViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  const handleCopyLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("room", roomCode);
      await navigator.clipboard.writeText(url.toString());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="dot-grid flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
      <div className="animate-fade-up w-full max-w-xl space-y-5">
        <div className="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#10141c]/95 p-6 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-8">
          {/* Status badge */}
          <div className="flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-500/10 px-3.5 py-1 text-xs font-medium text-amber-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
              <span>Waiting for 2nd user to join (1 / 2)</span>
            </div>
          </div>

          {/* Radar visual */}
          <div className="my-8 flex items-center justify-center gap-6 sm:gap-10">
            {/* You */}
            <div className="flex flex-col items-center gap-2">
              <div className="relative flex h-16 w-16 items-center justify-center">
                <span className="animate-radar absolute inset-0 rounded-full border border-sky-400/50 bg-sky-500/10" />
                <span className="animate-radar-delayed absolute inset-0 rounded-full border border-sky-400/35" />
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40">
                  <LaptopIcon className="h-6 w-6" />
                </div>
              </div>
              <div className="text-center">
                <p className="max-w-[110px] truncate text-xs font-medium text-slate-100">
                  {deviceName}
                </p>
                <p className="text-[11px] text-emerald-400">Ready in room</p>
              </div>
            </div>

            {/* Dashed bridge */}
            <div className="flex w-20 flex-col items-center gap-1.5 sm:w-28">
              <div className="h-px w-full border-t border-dashed border-slate-600/80" />
              <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">
                P2P link
              </span>
            </div>

            {/* Peer slot */}
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-16 w-16 items-center justify-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-dashed border-slate-600 bg-white/[0.02] text-slate-500">
                  <UsersIcon className="h-6 w-6" />
                </div>
              </div>
              <div className="text-center">
                <p className="text-xs font-medium text-slate-400">Waiting…</p>
                <p className="text-[11px] text-slate-500">Slot 2 of 2</p>
              </div>
            </div>
          </div>

          {/* Room code */}
          <div className="rounded-xl border border-white/[0.09] bg-[#090b10] p-4 text-center">
            <p className="text-[11px] font-medium uppercase tracking-widest text-slate-500">
              Room Code
            </p>
            <div className="mt-1.5 font-mono text-3xl font-semibold tracking-[0.26em] text-white sm:text-4xl">
              {roomCode}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/[0.08] px-4 py-2 text-xs font-medium text-slate-100 ring-1 ring-white/10 transition hover:bg-white/[0.13] cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <CheckIcon className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Code copied</span>
                  </>
                ) : (
                  <>
                    <CopyIcon className="h-3.5 w-3.5" />
                    <span>Copy code</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500/15 px-4 py-2 text-xs font-medium text-sky-300 ring-1 ring-sky-400/25 transition hover:bg-sky-500/25 cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <CheckIcon className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Invite link copied</span>
                  </>
                ) : (
                  <>
                    <LinkIcon className="h-3.5 w-3.5" />
                    <span>Copy invite link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Locked sharing banner */}
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3 text-xs">
            <div className="flex items-center gap-2.5 text-slate-400">
              <LockIcon className="h-4 w-4 shrink-0 text-slate-500" />
              <span>File &amp; text sharing unlocks automatically once the 2nd user joins.</span>
            </div>
          </div>

          {/* Tip */}
          <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
            {settings.signalingMode === "broadcast" ? (
              <>
                Testing locally? Open a{" "}
                <strong className="font-medium text-slate-300">second browser tab</strong>{" "}
                with the invite link (or code{" "}
                <code className="font-mono text-sky-300">{roomCode}</code>) to establish a real WebRTC connection.
              </>
            ) : (
              <>
                Open InstaShare on the second device on the same Wi-Fi network and join room{" "}
                <code className="font-mono text-sky-300">{roomCode}</code>.
              </>
            )}
          </p>
        </div>

        {/* Mini signaling log */}
        {logs.length > 0 && (
          <div className="rounded-xl border border-white/[0.07] bg-[#10141c]/70 px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-slate-500">
                Signaling Activity
              </span>
              <button
                type="button"
                onClick={onLeaveRoom}
                className="text-[11px] text-slate-500 transition hover:text-slate-300 cursor-pointer"
              >
                Cancel room
              </button>
            </div>
            <div className="mt-2 space-y-1 font-mono text-[11px]">
              {logs.slice(-3).map((entry) => (
                <div key={entry.id} className="flex items-center gap-2 text-slate-400">
                  <span className="text-slate-600">{formatTime(entry.timestamp)}</span>
                  <span className="truncate">{entry.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <AdBanner slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_WAITING} />
      </div>
    </div>
  );
}
