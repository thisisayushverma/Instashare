"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Header } from "@/components/Header";
import { LobbyView } from "@/components/LobbyView";
import { WaitingView } from "@/components/WaitingView";
import { ConnectedView } from "@/components/ConnectedView";
import { SettingsModal } from "@/components/SettingsModal";
import { useInstaShare } from "@/hooks/useInstaShare";
import { normalizeRoomCode } from "@/lib/format";

export function InstaShareApp() {
  const searchParams = useSearchParams();
  const initialRoomParam = normalizeRoomCode(searchParams.get("room") ?? "");
  const [settingsOpen, setSettingsOpen] = useState(false);

  const share = useInstaShare();

  return (
    <div className="flex min-h-[calc(100vh-1rem)] flex-col">
      <Header
        stage={share.stage}
        roomCode={share.roomCode}
        peerCount={share.peerCount}
        settings={share.settings}
        onOpenSettings={() => setSettingsOpen(true)}
        onLeaveRoom={share.leaveRoom}
      />

      <main className="flex flex-1 flex-col">
        {share.stage === "lobby" && (
          <LobbyView
            deviceName={share.deviceName}
            onDeviceNameChange={share.setDeviceName}
            initialRoomCode={initialRoomParam}
            settings={share.settings}
            isJoining={share.isJoining}
            error={share.error}
            onClearError={share.clearError}
            onEnterRoom={(code, name) => {
              void share.joinRoom(code, name);
            }}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {share.stage === "waiting" && (
          <WaitingView
            roomCode={share.roomCode}
            deviceName={share.selfPeer?.name ?? share.deviceName}
            settings={share.settings}
            logs={share.logs}
            onLeaveRoom={share.leaveRoom}
          />
        )}

        {share.stage === "connected" && (
          <ConnectedView
            roomCode={share.roomCode}
            selfPeer={share.selfPeer}
            remotePeer={share.remotePeer}
            isDataReady={share.isDataReady}
            pcState={share.pcState}
            iceState={share.iceState}
            dcState={share.dcState}
            settings={share.settings}
            transfers={share.transfers}
            snippets={share.snippets}
            logs={share.logs}
            error={share.error}
            onClearError={share.clearError}
            onSendFiles={share.sendFiles}
            onSendSnippet={share.sendSnippet}
            onCancelTransfer={share.cancelTransfer}
            onClearCompleted={share.clearCompletedTransfers}
            onToggleAutoDownload={() =>
              share.updateSettings({ autoDownload: !share.settings.autoDownload })
            }
          />
        )}
      </main>

      <SettingsModal
        key={`${settingsOpen}-${share.settings.signalingMode}-${share.settings.signalingUrl}-${share.settings.lanOnly}-${share.settings.autoDownload}`}
        open={settingsOpen}
        settings={share.settings}
        inRoom={share.stage !== "lobby"}
        onClose={() => setSettingsOpen(false)}
        onSave={share.updateSettings}
      />
    </div>
  );
}
