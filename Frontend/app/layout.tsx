import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Footer } from "@/components/Footer";
import "./globals.css";

const adsenseClientId =
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID?.trim() || "ca-pub-9696046987137153";

export const metadata: Metadata = {
  metadataBase: new URL("https://instashare.online"),
  title: "InstaShare — Cross-Platform Local P2P File Sharing",
  description:
    "Share files and text directly between Windows, Mac, Linux, Android, and iOS using WebRTC DataChannels — no app install and no cloud uploads.",
  openGraph: {
    title: "InstaShare — Cross-Platform Local P2P File Sharing",
    description:
      "Share files and text directly between two devices on any platform using WebRTC DataChannels.",
    url: "https://instashare.online",
    siteName: "InstaShare",
    images: ["/logo.jpg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full dark antialiased" suppressHydrationWarning>
      <head>
        {adsenseClientId && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClientId}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className="min-h-full flex flex-col bg-[#090b10] text-slate-100 selection:bg-sky-500/30 selection:text-sky-100">
        <div className="flex flex-1 flex-col">{children}</div>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
