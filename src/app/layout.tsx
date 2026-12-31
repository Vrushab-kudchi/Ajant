import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ajaia Docs — Lightweight Collaborative Document Editor",
  description:
    "Create, format, import, and share team documents with clear ownership and permissions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased min-h-screen bg-[#F6F8FC] text-slate-900">
        {children}
      </body>
    </html>
  );
}
