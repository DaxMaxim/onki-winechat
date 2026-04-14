import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wine Explorer — Voice-Enabled Wine Discovery",
  description:
    "Ask about wines using your voice or text. Get grounded recommendations from a curated dataset with full transparency into the reasoning.",
  keywords: ["wine", "explorer", "voice", "recommendations", "sommelier"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
