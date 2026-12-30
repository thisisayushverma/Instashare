"use client";

import { useState } from "react";
import { ShieldIcon, XIcon } from "@/components/Icons";
import type { AppSettings, SignalingMode } from "@/types/share";

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  inRoom: boolean;
  onClose: () => void;
  onSave: (patch: Partial<AppSettings>) => void;
}

export function SettingsModal({
  open,
  settings,
  inRoom,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [mode, setMode] = useState<SignalingMode>(settings.signalingMode);
  const [url, setUrl] = useState(settings.signalingUrl);
  const [lanOnly, setLanOnly] = useState(settings.lanOnly);
  const [autoDownload, setAutoDownload] = useState(settings.autoDownload);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackUrl =
      typeof window !== "undefined"
        ? `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.hostname}:8000/ws`
        : "ws://localhost:8000/ws";
    onSave({
      signalingMode: mode,
      signalingUrl: url.trim() || fallbackUrl,
      lanOnly,
      autoDownload,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="animate-fade-up w-full max-w-lg rounded-2xl border border-white/12 bg-[#10141c] shadow-2xl shadow-black/60"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div>
            <h2 id="settings-title" className="text-base font-semibold text-slate-100">
              Signaling & Network Settings
            </h2>
            <p className="text-xs text-slate-400">
              Choose how two peers discover each other before WebRTC connects
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/[0.06] hover:text-slate-100 cursor-pointer"
            aria-label="Close settings"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="space-y-2.5">
            <label className="block text-xs font-medium uppercase tracking-wider text-slate-400">
              Signaling Transport
            </label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode("broadcast")}
                className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  mode === "broadcast"
                    ? "border-violet-400/50 bg-violet-500/10 text-slate-100"
                    : "border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-100">Tab Bridge</span>
                  <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-medium text-violet-300">
                    No backend
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  Real WebRTC across two browser tabs on this device using BroadcastChannel.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode("websocket")}
                className={`rounded-xl border p-3.5 text-left transition cursor-pointer ${
                  mode === "websocket"
                    ? "border-sky-400/50 bg-sky-500/10 text-slate-100"
                    : "border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-100">Socket Server</span>
                  <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] font-medium text-sky-300">
                    LAN ready
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                  Connect to your WebSocket signaling server for two separate devices on Wi-Fi.
                </p>
              </button>
            </div>
          </div>

          {mode === "websocket" && (
            <div className="space-y-1.5">
              <label
                htmlFor="signaling-url"
                className="block text-xs font-medium text-slate-300"
              >
                WebSocket Signaling URL
              </label>
              <input
                id="signaling-url"
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="ws://192.168.1.10:8000/ws"
                className="w-full rounded-xl border border-white/12 bg-[#090b10] px-3.5 py-2.5 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
              />
              <p className="text-[11px] text-slate-500">
                App appends <code className="text-slate-400">?room=CODE&amp;peerId=ID</code> automatically.
              </p>
            </div>
          )}

          <div className="space-y-3 border-t border-white/[0.08] pt-4">
            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-medium text-slate-200">
                  <ShieldIcon className="h-3.5 w-3.5 text-emerald-400" />
                  <span>LAN-only mode (no internet / STUN)</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  Uses empty <code className="font-mono text-[11px] text-slate-300">iceServers: []</code> so peers connect strictly via local host candidates.
                </p>
              </div>
              <input
                type="checkbox"
                checked={lanOnly}
                onChange={(e) => setLanOnly(e.target.checked)}
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <span className="text-sm font-medium text-slate-200">
                  Auto-download received files
                </span>
                <p className="mt-0.5 text-xs text-slate-400">
                  Save incoming files automatically when transfer reaches 100%.
                </p>
              </div>
              <input
                type="checkbox"
                checked={autoDownload}
                onChange={(e) => setAutoDownload(e.target.checked)}
                className="mt-1 h-4 w-4 accent-sky-500 cursor-pointer"
              />
            </label>
          </div>

          {inRoom && (
            <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              Changes to signaling mode or LAN-only mode apply when you leave and rejoin a room.
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/[0.05] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
