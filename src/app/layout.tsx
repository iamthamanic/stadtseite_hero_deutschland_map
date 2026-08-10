import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import "./globals.css";

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "City Hero Map — halteverbot123",
  description: "Deterministischer Stadtseiten-Hero mit Deutschlandkarte",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" data-theme="light">
      <body className={`${sourceSans.variable} antialiased`}>{children}</body>
    </html>
  );
}
