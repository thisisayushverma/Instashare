import type { Metadata } from "next";
import { InfoPageShell } from "@/components/InfoPageShell";

export const metadata: Metadata = {
  title: "Terms of Use — InstaShare",
  description: "Terms and conditions for using the InstaShare peer-to-peer file sharing tool.",
};

export default function TermsPage() {
  return (
    <InfoPageShell
      title="Terms of Use"
      subtitle="Last updated: December 31, 2026"
    >
      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">1. Acceptance of Terms</h2>
        <p>
          By accessing or using InstaShare, you agree to these terms. If you do not agree, please
          do not use the service.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">2. Acceptable Use</h2>
        <p>
          You are solely responsible for the files and messages you share using InstaShare. You
          agree not to use the service to distribute malware, unlawful content, or copyrighted
          material without permission, and not to attempt to abuse or disrupt the signaling server.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">3. No Warranty</h2>
        <p>
          InstaShare is provided &ldquo;as is&rdquo; without warranties of any kind. Connection
          availability, transfer speed, and peer discovery depend on device capabilities, browser
          settings, firewalls, and local network conditions.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">4. Limitation of Liability</h2>
        <p>
          InstaShare does not store copies of your files and is not liable for lost, corrupted, or
          interrupted transfers, or for content shared between users. Always keep backups of
          important files.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-lg font-semibold text-slate-100">5. Changes</h2>
        <p>
          These terms may be updated from time to time as new features are introduced. Continued
          use of InstaShare constitutes acceptance of the updated terms.
        </p>
      </section>
    </InfoPageShell>
  );
}
