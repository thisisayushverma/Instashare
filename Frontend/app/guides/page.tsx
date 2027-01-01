import type { Metadata } from "next";
import Link from "next/link";
import { InfoPageShell } from "@/components/InfoPageShell";

export const metadata: Metadata = {
  title: "Guides — InstaShare",
  description:
    "Step-by-step guides for cross-platform local Wi-Fi file sharing, WebRTC privacy, and troubleshooting peer-to-peer connections.",
};

export default function GuidesPage() {
  return (
    <InfoPageShell
      title="Transfer Guides"
      subtitle="Practical tips for fast, reliable, cross-platform file sharing with InstaShare."
    >
      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#10141c]/70 p-6">
        <p className="font-mono text-[11px] uppercase tracking-widest text-sky-400">Guide 01</p>
        <h2 className="text-lg font-semibold text-slate-100">
          How to share files between Windows and iPhone or Android without cables
        </h2>
        <p>
          Moving full-resolution photos, screen recordings, or PDFs between a phone and a Windows
          laptop used to mean emailing yourself, plugging in a USB cable, or sending compressed
          copies through a chat app. With InstaShare, both devices only need a browser on the same
          Wi-Fi network:
        </p>
        <ol className="list-decimal space-y-1.5 pl-5 text-slate-300">
          <li>Open InstaShare on your laptop and click <strong>Enter Room &amp; Wait for Peer</strong>.</li>
          <li>Copy the 6-character room code or invite link shown on the waiting screen.</li>
          <li>Open InstaShare on your phone, tap <strong>Join Room</strong>, and enter the same code.</li>
          <li>
            Once the status turns green (<strong>P2P Channel Open</strong>), drop files from your
            laptop or pick photos/videos from your phone gallery to send them at original quality.
          </li>
        </ol>
      </section>

      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#10141c]/70 p-6">
        <p className="font-mono text-[11px] uppercase tracking-widest text-emerald-400">Guide 02</p>
        <h2 className="text-lg font-semibold text-slate-100">
          How WebRTC keeps same-Wi-Fi transfers off your internet plan
        </h2>
        <p>
          When InstaShare runs on the web, your browser uses a lightweight signaling server solely
          to introduce the two devices in a room. During the handshake, both browsers exchange
          network candidate addresses using ICE (Interactive Connectivity Establishment):
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-slate-300">
          <li>
            <strong className="text-slate-100">host ↔ host:</strong> Direct local network route
            across your Wi-Fi router. Files never leave your home or office LAN and do not consume
            internet bandwidth.
          </li>
          <li>
            <strong className="text-slate-100">srflx ↔ srflx:</strong> Direct peer-to-peer route
            over the internet used when the two devices are on different networks. Files still flow
            directly between the two browsers rather than uploading to cloud storage.
          </li>
        </ul>
        <p>
          You can verify the exact active route anytime inside the room&apos;s{" "}
          <strong>Connection</strong> tab under the Live Handshake Log.
        </p>
      </section>

      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#10141c]/70 p-6">
        <p className="font-mono text-[11px] uppercase tracking-widest text-amber-400">Guide 03</p>
        <h2 className="text-lg font-semibold text-slate-100">
          Troubleshooting slow or stuck WebRTC connections
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-slate-300">
          <li>
            <strong className="text-slate-100">Stuck on &ldquo;Negotiating WebRTC&rdquo;:</strong>{" "}
            Open Settings (top-right button) and make sure <strong>LAN-only mode</strong> is
            unchecked when using the online site, because modern browsers mask local IPs behind{" "}
            <code className="font-mono text-sky-300">.local</code> mDNS hostnames that some Windows
            networks do not resolve.
          </li>
          <li>
            <strong className="text-slate-100">Using Brave browser:</strong> Visit{" "}
            <code className="font-mono text-sky-300">brave://settings/privacy</code> and ensure{" "}
            <em>WebRTC IP handling policy</em> is set to <strong>Default</strong> so direct UDP
            connections are permitted.
          </li>
          <li>
            <strong className="text-slate-100">Connecting two Windows laptops:</strong> Ensure the
            Wi-Fi network profile on both laptops is set to <strong>Private</strong> so Windows
            Firewall allows local peer-to-peer traffic.
          </li>
          <li>
            <strong className="text-slate-100">Slow mobile uploads:</strong> Move both devices onto
            5 GHz Wi-Fi, disable battery saver while transferring, and keep the phone screen awake
            until the progress bar reaches 100%.
          </li>
        </ul>
        <p className="pt-2 text-xs text-slate-400">
          Still running into an issue? Visit the{" "}
          <Link href="/contact" className="text-sky-400 underline underline-offset-2 hover:text-sky-300">
            Contact page
          </Link>{" "}
          to reach out with your browser and connection log.
        </p>
      </section>
    </InfoPageShell>
  );
}
