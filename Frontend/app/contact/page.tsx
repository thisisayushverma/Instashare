import type { Metadata } from "next";
import Link from "next/link";
import { InfoPageShell } from "@/components/InfoPageShell";

export const metadata: Metadata = {
  title: "Contact — InstaShare",
  description: "Get in touch for feedback, bug reports, or privacy questions about InstaShare.",
};

export default function ContactPage() {
  return (
    <InfoPageShell
      title="Contact & Support"
      subtitle="Questions, bug reports, feature ideas, or privacy inquiries."
    >
      <section className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#10141c]/70 p-6">
        <h2 className="text-lg font-semibold text-slate-100">Reach Out</h2>
        <p>
          We welcome feedback from anyone using InstaShare across desktop and mobile browsers.
          For support, bug reports, or privacy questions, email us at:
        </p>
        <p className="font-mono text-sm text-sky-300">
          <a
            href="mailto:support@instashare.online"
            className="underline underline-offset-4 hover:text-sky-200"
          >
            support@instashare.online
          </a>
        </p>
        <p className="text-xs text-slate-400">
          When reporting a connection issue, please include your operating system, browser name,
          and (if comfortable) the text copied from the room&apos;s <strong>Connection</strong>{" "}
          tab log. Never send private files or personal room contents.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">Quick Help</h2>
        <p>
          Looking for setup instructions or fixes for common WebRTC issues? Check out our{" "}
          <Link href="/guides" className="text-sky-400 underline underline-offset-2 hover:text-sky-300">
            Transfer Guides
          </Link>{" "}
          or review how data is handled in our{" "}
          <Link href="/privacy" className="text-sky-400 underline underline-offset-2 hover:text-sky-300">
            Privacy Policy
          </Link>
          .
        </p>
      </section>
    </InfoPageShell>
  );
}
