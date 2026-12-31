import type { Metadata } from "next";
import { InfoPageShell } from "@/components/InfoPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy — InstaShare",
  description:
    "How InstaShare handles peer-to-peer file transfers, signaling metadata, local storage, and third-party advertising.",
};

export default function PrivacyPage() {
  return (
    <InfoPageShell
      title="Privacy Policy"
      subtitle="Last updated: December 31, 2026"
    >
      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">1. Peer-to-Peer File Transfers</h2>
        <p>
          Files and text snippets you share in InstaShare are sent directly between the two
          connected browsers using encrypted WebRTC DataChannels (DTLS/SCTP). InstaShare does not
          upload, store, log, inspect, or sell your transferred files or text messages.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">2. Signaling Metadata</h2>
        <p>
          To pair two browsers into the same room, our signaling server temporarily holds in-memory
          connection details (room code, chosen display name, ephemeral peer ID, WebRTC SDP
          offer/answer, and ICE candidates). Rooms are cleared automatically as soon as participants
          disconnect.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">3. Local Browser Storage</h2>
        <p>
          InstaShare stores your display name and transfer preferences (signaling mode, signaling
          URL, LAN-only toggle, and auto-download preference) solely in your browser&apos;s{" "}
          <code className="font-mono text-sky-300">localStorage</code> so they persist across
          visits.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">4. Advertising &amp; Cookies</h2>
        <p>
          When advertising is enabled, InstaShare uses Google AdSense to display non-intrusive
          ads. Third-party vendors, including Google, may use cookies or similar technologies to
          serve ads based on your prior visits to this website or other websites.
        </p>
        <p>
          You can opt out of personalized advertising by visiting{" "}
          <a
            href="https://myadcenter.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-400 underline underline-offset-2 hover:text-sky-300"
          >
            Google Ads Settings
          </a>
          . Advertisers never have access to your room codes, file contents, or shared text.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">5. STUN Servers</h2>
        <p>
          When LAN-only mode is disabled, browsers contact public STUN servers (such as{" "}
          <code className="font-mono text-sky-300">stun.l.google.com</code>) solely to discover
          network candidates needed to establish a peer-to-peer connection. STUN servers do not
          receive your files.
        </p>
      </section>
    </InfoPageShell>
  );
}
