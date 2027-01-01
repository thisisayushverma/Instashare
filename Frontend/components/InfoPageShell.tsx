import type { ReactNode } from "react";
import Link from "next/link";
import { WifiShareIcon } from "@/components/Icons";

interface InfoPageShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function InfoPageShell({ title, subtitle, children }: InfoPageShellProps) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#090b10]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3 transition hover:opacity-90">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-400/25">
              <WifiShareIcon className="h-[18px] w-[18px]" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-slate-100">
              InstaShare
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              href="/blog"
              className="rounded-full px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-white/[0.05] hover:text-slate-100"
            >
              Blog
            </Link>
            <Link
              href="/"
              className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-white/20 hover:bg-white/[0.08]"
            >
              Back to App
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <div className="mb-8 border-b border-white/[0.08] pb-6">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-50">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">{subtitle}</p>
        </div>
        <article className="space-y-6 text-sm leading-relaxed text-slate-300">
          {children}
        </article>
      </main>
    </div>
  );
}
