"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdBannerProps {
  slot?: string;
  className?: string;
}

const ADSENSE_CLIENT_ID =
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || "ca-pub-9696046987137153";

export function AdBanner({ slot, className = "" }: AdBannerProps) {
  const pushedRef = useRef(false);
  const slotId = slot?.trim() ?? "";

  useEffect(() => {
    if (!ADSENSE_CLIENT_ID || !slotId || pushedRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Fail silently if offline or blocked by an ad blocker
    }
  }, [slotId]);

  if (!ADSENSE_CLIENT_ID || !slotId) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`mx-auto w-full overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-center ${className}`}
    >
      <span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-slate-600">
        Advertisement
      </span>
      <ins
        className="adsbygoogle block min-h-[90px] w-full"
        data-ad-client={ADSENSE_CLIENT_ID}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
