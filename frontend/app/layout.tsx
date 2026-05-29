import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VLESS Sub Combiner",
  description: "Combine VLESS keys into one subscription",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-zinc-950 text-zinc-100 font-mono">{children}</body>
    </html>
  );
}
