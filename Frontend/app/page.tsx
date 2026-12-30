import { Suspense } from "react";
import { InstaShareApp } from "@/components/InstaShareApp";

function AppFallback() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#090b10] text-slate-400">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-sky-400" />
      <p className="mt-3 text-xs tracking-wide">Loading InstaShare…</p>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<AppFallback />}>
      <InstaShareApp />
    </Suspense>
  );
}
