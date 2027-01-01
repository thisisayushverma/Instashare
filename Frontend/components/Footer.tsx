import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/[0.07] bg-[#090b10]/80">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6">
        <p>InstaShare · Cross-platform peer-to-peer file &amp; text sharing</p>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center justify-center gap-5">
          <Link href="/" className="transition hover:text-slate-200">
            Home
          </Link>
          <Link href="/blog" className="transition hover:text-slate-200">
            Blog
          </Link>
          <Link href="/guides" className="transition hover:text-slate-200">
            Guides
          </Link>
          <Link href="/about" className="transition hover:text-slate-200">
            About
          </Link>
          <Link href="/contact" className="transition hover:text-slate-200">
            Contact
          </Link>
          <Link href="/privacy" className="transition hover:text-slate-200">
            Privacy
          </Link>
          <Link href="/terms" className="transition hover:text-slate-200">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}
