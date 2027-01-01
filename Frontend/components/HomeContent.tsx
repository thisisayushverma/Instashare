import Link from "next/link";
import { BLOG_POSTS, formatBlogDate } from "@/data/blog";

const FEATURES = [
  {
    title: "Works on any platform",
    body: "Open InstaShare in any modern browser on Windows, macOS, Linux, Android, or iOS. No app store download, driver, or desktop software required.",
  },
  {
    title: "Direct local Wi-Fi transfers",
    body: "When two devices share the same Wi-Fi network, WebRTC automatically selects the direct local route (host ↔ host) so large files stay inside your router instead of consuming internet bandwidth.",
  },
  {
    title: "Zero cloud storage & no compression",
    body: "Photos, videos, PDFs, code folders, and ZIP archives are sent byte-for-byte directly between browsers. Files are never uploaded, resized, re-encoded, or stored on a server.",
  },
  {
    title: "Private 2-person rooms",
    body: "Every session uses a temporary 6-character room code strictly limited to two peers. A third device trying to enter is rejected automatically, and rooms disappear the moment participants leave.",
  },
  {
    title: "Encrypted in transit",
    body: "Data travels over WebRTC DataChannels secured with DTLS encryption end-to-end between the sender and receiver browsers.",
  },
  {
    title: "Built-in diagnostics",
    body: "Open the Connection tab inside a room to inspect live ICE state, PeerConnection health, the active network route, and the real-time signaling handshake log.",
  },
];

const COMPARISON_ROWS = [
  {
    method: "InstaShare",
    crossPlatform: "Yes (all browsers)",
    originalQuality: "Yes (byte-for-byte)",
    cloudUpload: "No (direct P2P)",
    accountNeeded: "No",
    highlight: true,
  },
  {
    method: "AirDrop",
    crossPlatform: "Apple devices only",
    originalQuality: "Yes",
    cloudUpload: "No",
    accountNeeded: "Apple ID settings",
    highlight: false,
  },
  {
    method: "Messaging apps",
    crossPlatform: "Yes",
    originalQuality: "Often compressed",
    cloudUpload: "Yes (cloud servers)",
    accountNeeded: "Yes",
    highlight: false,
  },
  {
    method: "Email / Cloud drive",
    crossPlatform: "Yes",
    originalQuality: "Yes (with size caps)",
    cloudUpload: "Yes (upload + download)",
    accountNeeded: "Yes",
    highlight: false,
  },
  {
    method: "USB cable / drive",
    crossPlatform: "Needs adapters",
    originalQuality: "Yes",
    cloudUpload: "No",
    accountNeeded: "No",
    highlight: false,
  },
];

const FAQS = [
  {
    q: "Are my files uploaded to InstaShare's servers?",
    a: "No. Our lightweight WebSocket server only relays tiny setup messages (room join, WebRTC SDP offer/answer, and ICE candidates) so two browsers can find each other. The actual file bytes never touch our server.",
  },
  {
    q: "Does sharing on the same Wi-Fi use my internet data?",
    a: "Once the WebRTC DataChannel opens between two devices on the same Wi-Fi network, WebRTC prioritizes a direct local path (host ↔ host) over your router. Even multi-gigabyte transfers move across your LAN without using internet upload/download bandwidth.",
  },
  {
    q: "Can I share files between a Windows laptop and an iPhone or Android phone?",
    a: "Yes. InstaShare runs completely inside standard web browsers, so you can share files freely across Windows, macOS, Linux, Android, and iOS with no cables or companion apps.",
  },
  {
    q: "Is there a file size limit?",
    a: "InstaShare does not enforce an artificial server file-size limit because files do not pass through a server. Transfers are sent in chunked binary frames with backpressure control. Practical limits depend mainly on your device's available browser memory, since received chunks are assembled into a downloadable Blob.",
  },
  {
    q: "What if the two devices are on different networks?",
    a: "When STUN discovery is enabled (LAN-only mode unchecked in Settings), InstaShare can connect two devices on different networks directly peer-to-peer whenever both routers permit UDP hole-punching. Very restrictive office or carrier NATs may block direct connections without a TURN relay.",
  },
  {
    q: "Why does each room only allow two people?",
    a: "Keeping rooms strictly capped at 2 peers makes transfers faster, simpler, and more private. Anyone attempting to enter an already occupied room receives a room-full message.",
  },
  {
    q: "What should I do if a connection stays stuck on Negotiating?",
    a: "Make sure LAN-only mode is unchecked in Settings if you are using the online site, keep both browser tabs active, check that Windows Wi-Fi is set to Private rather than Public, and verify Brave's WebRTC IP handling policy is set to Default.",
  },
];

export function HomeContent() {
  return (
    <div className="border-t border-white/[0.07] bg-[#090b10]">
      <div className="mx-auto max-w-5xl space-y-16 px-4 py-16 sm:px-6">
        {/* Intro */}
        <section className="mx-auto max-w-3xl text-center">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-sky-400">
            Cross-Platform Local File Sharing
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
            Send files directly between any two devices — no cables, no cloud
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Sharing a photo, PDF, or video between a Windows laptop and a phone shouldn&apos;t
            require hunting for a USB cable, signing into a cloud drive, or letting a messaging app
            compress your media. InstaShare uses encrypted WebRTC DataChannels directly inside your
            browser so any two devices on Windows, macOS, Linux, Android, or iOS can exchange files
            and text snippets in seconds.
          </p>
        </section>

        {/* Feature Grid */}
        <section aria-labelledby="features-heading" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="features-heading" className="text-xl font-semibold text-slate-100">
              Built for simple, private transfers
            </h2>
            <Link
              href="/guides"
              className="text-xs font-medium text-sky-400 transition hover:text-sky-300"
            >
              Read transfer guides →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-white/[0.07] bg-[#10141c]/75 p-5"
              >
                <h3 className="text-sm font-semibold text-slate-100">{feature.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works detailed */}
        <section
          aria-labelledby="how-it-works-heading"
          className="rounded-2xl border border-white/[0.08] bg-[#10141c]/65 p-6 sm:p-8"
        >
          <h2 id="how-it-works-heading" className="text-xl font-semibold text-slate-100">
            How InstaShare works under the hood
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-400">
            Web browsers cannot discover another device&apos;s IP address on their own. InstaShare
            splits every session into two separate steps so setup stays effortless while your actual
            files stay private:
          </p>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-white/[0.06] bg-[#090b10]/80 p-5">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sky-400">
                Step 1 · Room Signaling
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                When both users enter the same 6-character room code, a lightweight WebSocket server
                introduces them and forwards small JSON handshake messages (WebRTC SDP offer, SDP
                answer, and ICE candidates). No file content is ever sent through this connection,
                and rooms are deleted automatically once peers disconnect.
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-[#090b10]/80 p-5">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-emerald-400">
                Step 2 · Direct WebRTC DataChannel
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                After the handshake finishes, the two browsers establish an encrypted peer-to-peer
                DataChannel (DTLS/SCTP). Files are read in 4 MB batches and transmitted in chunked
                binary frames with flow-control backpressure, keeping transfers responsive and
                reliable across desktop and mobile browsers.
              </p>
            </div>
          </div>
        </section>

        {/* Comparison Table */}
        <section aria-labelledby="compare-heading" className="space-y-5">
          <h2 id="compare-heading" className="text-xl font-semibold text-slate-100">
            InstaShare vs. everyday file sharing methods
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#10141c]/65">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-3.5 font-medium">Method</th>
                  <th className="px-5 py-3.5 font-medium">Cross-platform</th>
                  <th className="px-5 py-3.5 font-medium">Original quality</th>
                  <th className="px-5 py-3.5 font-medium">Cloud upload</th>
                  <th className="px-5 py-3.5 font-medium">Account required</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {COMPARISON_ROWS.map((row) => (
                  <tr
                    key={row.method}
                    className={row.highlight ? "bg-sky-500/[0.07]" : "hover:bg-white/[0.02]"}
                  >
                    <td
                      className={`px-5 py-3.5 font-medium ${
                        row.highlight ? "text-sky-300" : "text-slate-200"
                      }`}
                    >
                      {row.method}
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">{row.crossPlatform}</td>
                    <td className="px-5 py-3.5 text-slate-300">{row.originalQuality}</td>
                    <td className="px-5 py-3.5 text-slate-300">{row.cloudUpload}</td>
                    <td className="px-5 py-3.5 text-slate-300">{row.accountNeeded}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Cross-platform quick tips */}
        <section aria-labelledby="tips-heading" className="space-y-5">
          <h2 id="tips-heading" className="text-xl font-semibold text-slate-100">
            Tips for the fastest transfers
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.07] bg-[#10141c]/65 p-5">
              <h3 className="text-sm font-semibold text-slate-100">Use 5 GHz Wi-Fi</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Connecting both your laptop and phone to the same 5 GHz Wi-Fi band significantly
                improves transfer speeds compared to 2.4 GHz, especially when uploading from mobile.
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-[#10141c]/65 p-5">
              <h3 className="text-sm font-semibold text-slate-100">Keep mobile tabs awake</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Mobile browsers slow down networking when a screen locks or switches apps. Keep the
                InstaShare tab open in the foreground until the transfer reaches 100%.
              </p>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-[#10141c]/65 p-5">
              <h3 className="text-sm font-semibold text-slate-100">Check firewall profiles</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                On Windows laptops, set your trusted home or office Wi-Fi profile to{" "}
                <strong className="font-medium text-slate-200">Private</strong> so the firewall does
                not block direct peer-to-peer UDP connections.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq-heading" className="space-y-5">
          <h2 id="faq-heading" className="text-xl font-semibold text-slate-100">
            Frequently asked questions
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-white/[0.07] bg-[#10141c]/65 p-5"
              >
                <h3 className="text-sm font-medium text-slate-100">{item.q}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Latest from the blog */}
        <section aria-labelledby="blog-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 id="blog-heading" className="text-xl font-semibold text-slate-100">
              Latest from the blog
            </h2>
            <Link
              href="/blog"
              className="text-xs font-medium text-sky-400 transition hover:text-sky-300"
            >
              View all posts →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {BLOG_POSTS.slice(0, 3).map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="flex flex-col rounded-2xl border border-white/[0.07] bg-[#10141c]/65 p-5 transition hover:border-sky-400/35"
              >
                <div className="text-[11px] text-slate-500">
                  {formatBlogDate(post.date)} · {post.readTime}
                </div>
                <h3 className="mt-2 text-sm font-semibold leading-snug text-slate-100">
                  {post.title}
                </h3>
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-400">
                  {post.excerpt}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
