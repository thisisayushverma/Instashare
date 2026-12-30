import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "InstaShare — Local P2P File Sharing",
  description:
    "Share files and text directly between two devices on the same network using WebRTC DataChannels and room-based signaling.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full dark antialiased">
      <body className="min-h-full flex flex-col bg-[#090b10] text-slate-100 selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
