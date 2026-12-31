import type { Metadata } from "next";
import { InfoPageShell } from "@/components/InfoPageShell";

export const metadata: Metadata = {
  title: "About — InstaShare",
  description:
    "Learn how InstaShare transfers files and text directly peer-to-peer between two devices using WebRTC DataChannels.",
};

export default function AboutPage() {
  return (
    <InfoPageShell
      title="About InstaShare"
      subtitle="Fast, private peer-to-peer file and text sharing straight from your browser."
    >
      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">How It Works</h2>
        <p>
          InstaShare lets two people exchange files, photos, videos, archives, and text snippets
          directly between their browsers without uploading anything to cloud storage.
        </p>
        <ol className="list-decimal space-y-1.5 pl-5 text-slate-300">
          <li>The first user enters a room and receives a temporary 6-character code.</li>
          <li>The second user enters the same room code (or opens the invite link).</li>
          <li>
            A lightweight WebSocket signaling server exchanges tiny WebRTC setup messages (SDP
            offer/answer and ICE candidates) so the two browsers can find each other.
          </li>
          <li>
            Once connected, a direct WebRTC DataChannel opens between the two devices and transfers
            files peer-to-peer.
          </li>
        </ol>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">
          Local Wi-Fi vs. Different Networks
        </h2>
        <p>
          When both devices are connected to the same Wi-Fi network, WebRTC automatically prefers a
          direct local route (<code className="font-mono text-sky-300">host ↔ host</code>), keeping
          transfers at local network speeds without sending file data over your internet connection.
          When devices are on different networks, STUN discovery allows direct peer-to-peer
          connections over the internet whenever supported by both routers.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">Security &amp; Room Limits</h2>
        <p>
          Each room strictly accepts a maximum of <strong>two peers</strong>. WebRTC DataChannels
          are encrypted in transit using DTLS, and no transferred files are stored on the InstaShare
          signaling server.
        </p>
      </section>
    </InfoPageShell>
  );
}
