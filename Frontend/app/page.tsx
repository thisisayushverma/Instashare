import { Suspense } from "react";
import { InstaShareApp } from "@/components/InstaShareApp";
import { HomeContent } from "@/components/HomeContent";

function AppFallback() {
  return (
    <div className="flex min-h-[72vh] flex-col items-center justify-center bg-[#090b10] text-slate-400">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-sky-400" />
      <p className="mt-3 text-xs tracking-wide">Loading InstaShare…</p>
    </div>
  );
}

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<AppFallback />}>
        <InstaShareApp />
      </Suspense>
      <HomeContent />
    </div>
  );
}
