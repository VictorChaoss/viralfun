import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { Navbar } from "@/components/Navbar";
import { SolanaLiveBadge, ViralLogo } from "@/components/Brand";
import Link from "next/link";

export const metadata: Metadata = {
  title: "viralpay — Own the Moment. Pay the Creator. Zero Vamps.",
  description:
    "The 1-of-1 canonical viral-link token launchpad on Solana. Paste any X, GitHub, TikTok, or Instagram link. 1 Post = 1 Coin. Zero vamps. Creator fees stream straight to the source.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="viral-grid-bg antialiased selection:bg-[#1CF59F]/30 selection:text-white">
        <AuthProvider>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-white/[0.06] bg-[#06090C]/90 mt-24">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <ViralLogo size="sm" />
                  <span className="text-xs text-slate-400">
                    Own the moment. Pay the creator. Zero vamps.
                  </span>
                </div>
                <div className="flex items-center gap-5 text-xs text-slate-400">
                  <Link href="/" className="hover:text-[#1CF59F] transition">
                    Discover
                  </Link>
                  <Link href="/claim" className="hover:text-[#1CF59F] transition">
                    Claim Fees
                  </Link>
                  <SolanaLiveBadge />
                </div>
              </div>
            </footer>
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
