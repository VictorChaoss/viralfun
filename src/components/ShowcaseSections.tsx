"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Copy,
  GitFork,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Star,
  Wallet,
  XCircle,
} from "lucide-react";
import {
  PlatformIcon,
  SolanaLiveBadge,
  ViralCoinOrb,
  ViralLogo,
} from "./Brand";

export function ShowcaseSections() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-24 mt-20">
      {/* SECTION 1: 3-Step Flow (Recreates Image 4) */}
      <section id="how-it-works" className="scroll-mt-24">
        <div className="text-center max-w-3xl mx-auto mb-10">
          <h2 className="font-display text-3xl sm:text-5xl font-bold text-white uppercase">
            FROM VIRAL LINK TO LIVE COIN IN{" "}
            <span className="text-[#1CF59F] mint-text-glow">10 SECONDS.</span>
          </h2>
          <p className="mt-3 text-slate-400 text-sm sm:text-base">
            Copy URL. Mint once. Creator fees go straight to the source.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Step 01 */}
          <div className="viral-card rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <span className="inline-block px-3 py-1 rounded-full border border-[#1CF59F]/35 bg-[#1CF59F]/10 font-mono text-[11px] font-bold text-[#1CF59F]">
                01 • COPY LINK
              </span>
              <h3 className="mt-4 font-display text-2xl font-bold text-white">
                Grab any viral URL
              </h3>
              <div className="mt-5 rounded-xl bg-[#070D11] border border-white/10 p-3 flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-slate-300 truncate">
                  https://x.com/creator/status/184...
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#1CF59F]/15 text-[#1CF59F] text-[10px] font-bold shrink-0">
                  <Copy className="w-3 h-3" /> COPY
                </span>
              </div>
              <div className="mt-4 grid grid-cols-4 gap-2">
                {(["x", "instagram", "tiktok", "github"] as const).map((p) => (
                  <div
                    key={p}
                    className="h-11 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-white"
                  >
                    <PlatformIcon platform={p} className="w-4 h-4" />
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-5 text-xs text-slate-400">
              X, TikTok, Instagram, or GitHub repo.
            </p>
          </div>

          {/* Step 02 */}
          <div className="viral-card-mint rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <span className="inline-block px-3 py-1 rounded-full border border-[#1CF59F]/45 bg-[#1CF59F]/15 font-mono text-[11px] font-bold text-[#1CF59F]">
                02 • PASTE &amp; LAUNCH
              </span>
              <h3 className="mt-4 font-display text-2xl font-bold text-white">
                Mint the 1-of-1 token
              </h3>
              <div className="mt-5 rounded-xl bg-[#070D11] border border-white/10 p-2.5 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 pl-2">
                  Paste link here...
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-[#1CF59F] text-[#05120C] text-[10px] font-extrabold uppercase">
                  LAUNCH 1-OF-1 COIN
                </span>
              </div>
              <div className="mt-5 flex items-center justify-center gap-3">
                <ViralCoinOrb size="md" />
                <span className="px-2.5 py-1 rounded-lg bg-[#1CF59F]/12 border border-[#1CF59F]/35 font-mono text-[10px] font-bold text-[#1CF59F]">
                  1 OF 1 • ZERO VAMPS
                </span>
              </div>
            </div>
            <p className="mt-5 text-xs text-slate-300">
              Instant fair launch on Solana. Impossible to clone.
            </p>
          </div>

          {/* Step 03 */}
          <div className="viral-card rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <span className="inline-block px-3 py-1 rounded-full border border-[#1CF59F]/35 bg-[#1CF59F]/10 font-mono text-[11px] font-bold text-[#1CF59F]">
                03 • CREATOR GETS PAID
              </span>
              <h3 className="mt-4 font-display text-2xl font-bold text-white">
                Fees stream to source
              </h3>
              <div className="mt-5 rounded-xl bg-[#070D11] border border-white/10 p-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#1CF59F]/20 border border-[#1CF59F]/40 flex items-center justify-center text-xs font-bold text-[#1CF59F]">
                  VC
                </div>
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1">
                    Verified Creator
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1CF59F]" />
                  </div>
                  <div className="text-[11px] text-slate-400">
                    OAuth Verified Handle
                  </div>
                </div>
              </div>
              <div className="mt-3 rounded-xl bg-[#1CF59F]/10 border border-[#1CF59F]/35 p-3 flex items-center justify-between">
                <div>
                  <div className="font-display font-bold text-lg text-[#1CF59F]">
                    ↑ + 42.5 SOL
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Creator Fee Claimed
                  </div>
                </div>
                <Wallet className="w-6 h-6 text-[#1CF59F]" />
              </div>
            </div>
            <p className="mt-5 text-xs text-slate-400">
              Automated payouts directly to the original creator.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 2: Old Launchpads vs viral.fun (Recreates Image 5) */}
      <section>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Old Launchpads */}
          <div className="viral-card-danger rounded-2xl p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-center gap-2 pb-5 border-b border-red-500/20">
                <AlertTriangle className="w-5 h-5 text-red-400" />
                <span className="font-display text-xl font-bold text-slate-300 uppercase tracking-wide">
                  OLD LAUNCHPADS
                </span>
              </div>

              <div className="mt-6 space-y-5">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-red-500/12 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-display text-lg font-bold text-white">
                      50+ Fake Tickers
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Infinite clones dilute the momentum and confuse traders.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-red-500/12 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-display text-lg font-bold text-white">
                      Vamp Attacks &amp; Clones
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Bots steal the attention and fragment liquidity across
                      copycats.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-red-500/12 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
                    <Ban className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-display text-lg font-bold text-white">
                      Zero Creator Payouts
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      The original creator gets nothing while bad actors profit.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-center">
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-red-500/15 border border-red-500/40 text-red-300 text-xs font-bold uppercase tracking-wider">
                <XCircle className="w-3.5 h-3.5" />
                BROKEN SYSTEM
              </span>
            </div>
          </div>

          {/* viral.fun */}
          <div className="viral-card-mint rounded-2xl p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-center pb-5 border-b border-[#1CF59F]/20">
                <ViralLogo size="md" />
              </div>

              <div className="mt-6 space-y-5">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#1CF59F]/15 border border-[#1CF59F]/40 flex items-center justify-center text-[#1CF59F] font-mono text-xs font-bold shrink-0">
                    1/1
                  </div>
                  <div>
                    <h4 className="font-display text-lg font-bold text-white">
                      1 Canonical Coin Per Post
                    </h4>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Only one official token ever exists for any viral link.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#1CF59F]/15 border border-[#1CF59F]/40 flex items-center justify-center text-[#1CF59F] shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-display text-lg font-bold text-white">
                      Zero Vamps (URL Locked)
                    </h4>
                    <p className="text-xs text-slate-300 mt-0.5">
                      URL canonical lock stops duplicate tickers and clones
                      instantly.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#1CF59F]/15 border border-[#1CF59F]/40 flex items-center justify-center text-[#1CF59F] shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-display text-lg font-bold text-white">
                      Direct Creator Fee Payouts
                    </h4>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Automated Solana rewards sent straight to the verified
                      source.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-center">
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#1CF59F]/15 border border-[#1CF59F]/50 text-[#1CF59F] text-xs font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-3.5 h-3.5" />
                THE NEW META
              </span>
            </div>
          </div>
        </div>

        <div className="text-center mt-8">
          <h3 className="font-display text-2xl sm:text-4xl font-bold text-white uppercase">
            STOP VAMPS.{" "}
            <span className="text-[#1CF59F] mint-text-glow">
              BACK THE ORIGINAL.
            </span>
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            One post. One coin. Creators get paid.
          </p>
        </div>
      </section>

      {/* SECTION 3: Open Source Gets Paid + Creator Payout Spotlight (Recreates Images 6 & 3) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Open Source Gets Paid */}
        <div className="viral-card rounded-2xl p-7 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1CF59F]/12 border border-[#1CF59F]/35 text-[11px] font-mono font-bold text-[#1CF59F]">
              <PlatformIcon platform="github" className="w-3.5 h-3.5" />
              OPEN SOURCE GETS PAID
            </span>
            <h3 className="mt-4 font-display text-2xl sm:text-3xl font-bold text-white uppercase">
              Turn any viral GitHub repo into its{" "}
              <span className="text-[#1CF59F]">1-of-1 token.</span>
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-400">
              Fees go straight to the builder. Verify with GitHub OAuth and
              claim SOL in one click.
            </p>

            {/* Repo Preview Card */}
            <div className="mt-6 rounded-xl bg-[#070D11] border border-white/10 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-slate-200">
                  <PlatformIcon platform="github" className="w-3.5 h-3.5" />
                  github.com/dev-builder/trending-ai-agent
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#1CF59F]/15 text-[#1CF59F]">
                  Main • v2.4.0
                </span>
              </div>
              <div className="font-display text-base font-bold text-white">
                trending-ai-agent
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Next-gen autonomous AI agent framework for Web3
              </p>
              <div className="mt-3 flex items-center justify-between pt-3 border-t border-white/[0.07]">
                <div className="flex items-center gap-4 text-xs font-mono text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-[#1CF59F]" /> 18.4k stars
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <GitFork className="w-3.5 h-3.5 text-slate-400" /> 2.1k
                    forks
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-[#1CF59F]">
                  +38.5 SOL Streamed
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <Link
              href="/#launch"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#1CF59F] hover:underline"
            >
              Launch a GitHub repo coin <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <SolanaLiveBadge />
          </div>
        </div>

        {/* Post Goes Viral. Creator Gets Paid. */}
        <div className="viral-card-mint rounded-2xl p-7 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1CF59F]/15 border border-[#1CF59F]/40 text-[11px] font-mono font-bold text-[#1CF59F]">
              ZERO CRYPTO EXPERIENCE NEEDED
            </span>
            <h3 className="mt-4 font-display text-2xl sm:text-3xl font-bold text-white uppercase">
              Post goes viral.{" "}
              <span className="text-[#1CF59F]">Creator gets paid.</span>
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-300">
              Sign in with your social handle via Privy. An embedded Solana
              wallet is created automatically so you can claim fees in one
              click.
            </p>

            {/* Notification Card matching Image 3 */}
            <div className="mt-6 rounded-2xl bg-[#070E11]/95 border border-[#1CF59F]/35 p-5 shadow-[0_0_32px_rgba(28,245,159,0.14)]">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                <span className="font-semibold text-white">
                  viral.fun • Payout Ready
                </span>
                <span className="text-[10px] font-mono text-[#1CF59F]">
                  INSTANT SOL
                </span>
              </div>
              <div className="text-sm font-bold text-white">
                Your post went viral!
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                @creator • &ldquo;Viral Post #1024&rdquo;
              </div>
              <div className="mt-4 text-center py-3 rounded-xl bg-[#1CF59F]/[0.06] border border-[#1CF59F]/20">
                <div className="text-[10px] uppercase tracking-widest text-slate-400">
                  YOU EARNED
                </div>
                <div className="font-display text-3xl font-bold text-[#1CF59F] mint-text-glow">
                  64.2 SOL
                </div>
                <div className="text-xs font-mono text-slate-400">
                  ($11,556.00)
                </div>
              </div>
              <Link
                href="/claim"
                className="mt-4 w-full py-3 rounded-xl bg-[#1CF59F] hover:bg-[#34FFAE] text-[#05120C] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition mint-glow"
              >
                Claim Fees Now
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
