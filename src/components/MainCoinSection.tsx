"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Flame,
  Lock,
  Repeat,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SolanaLiveBadge, ViralCoinOrb } from "./Brand";

const MAIN_COIN_CA =
  process.env.NEXT_PUBLIC_MAIN_COIN_CA?.trim() || "";
const MAIN_COIN_TICKER =
  process.env.NEXT_PUBLIC_MAIN_COIN_TICKER?.trim() || "VIRAL";

export function MainCoinCaPill() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!MAIN_COIN_CA) return;
    void navigator.clipboard?.writeText(MAIN_COIN_CA);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-full bg-[#091417]/90 border border-[#1CF59F]/35 shadow-[0_0_24px_rgba(28,245,159,0.14)]">
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#1CF59F]">
        <Sparkles className="w-3.5 h-3.5" />${MAIN_COIN_TICKER} CA:
      </span>

      {MAIN_COIN_CA ? (
        <>
          <code className="font-mono text-xs text-white/90">
            {MAIN_COIN_CA.slice(0, 8)}...{MAIN_COIN_CA.slice(-8)}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1CF59F]/15 hover:bg-[#1CF59F]/25 border border-[#1CF59F]/40 text-[10px] font-bold text-[#1CF59F] transition cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3 h-3" /> COPIED
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" /> COPY CA
              </>
            )}
          </button>
          <a
            href={`https://dexscreener.com/solana/${MAIN_COIN_CA}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-300 hover:text-[#1CF59F] transition"
          >
            Chart <ExternalLink className="w-3 h-3" />
          </a>
        </>
      ) : (
        <a
          href="#viral-token"
          className="font-mono text-xs text-slate-300 hover:text-[#1CF59F] transition"
        >
          TBA — Official Launchpad Token →
        </a>
      )}
    </div>
  );
}

export function MainCoinSection() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!MAIN_COIN_CA) return;
    void navigator.clipboard?.writeText(MAIN_COIN_CA);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      id="viral-token"
      className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 scroll-mt-24"
    >
      <div className="viral-card-mint rounded-3xl p-6 sm:p-10 relative overflow-hidden">
        {/* Subtle ambient radial glow */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#1CF59F]/12 blur-3xl" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Coin Story & Official CA Box */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1CF59F]/15 border border-[#1CF59F]/45 font-mono text-[11px] font-bold text-[#1CF59F] uppercase">
                <Flame className="w-3.5 h-3.5" />
                OFFICIAL PLATFORM COIN
              </span>
              <SolanaLiveBadge />
            </div>

            <h2 className="font-display text-3xl sm:text-5xl font-bold text-white uppercase leading-[1.06]">
              OWN THE ENGINE.{" "}
              <span className="text-[#1CF59F] mint-text-glow">
                ${MAIN_COIN_TICKER}
              </span>
            </h2>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              <strong className="text-white">${MAIN_COIN_TICKER}</strong> is the
              native ecosystem token behind <strong className="text-white">viral.fun</strong>.
              Every time a viral X post, GitHub repo, TikTok, or Instagram reel
              is tokenized 1-of-1 on our launchpad, trading fees stream
              automatically to the original creator while the protocol fee share
              powers the <strong className="text-[#1CF59F]">${MAIN_COIN_TICKER}</strong>{" "}
              flywheel.
            </p>

            {/* Official Contract Address Copy Box */}
            <div className="rounded-2xl bg-[#070E11]/95 border border-[#1CF59F]/40 p-4 shadow-[inset_0_0_28px_rgba(28,245,159,0.06)]">
              <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
                <span>Official Solana Contract Address (CA)</span>
                <span className="text-[#1CF59F]">
                  {MAIN_COIN_CA ? "VERIFIED CA" : "LAUNCHING SOON"}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="flex-1 rounded-xl bg-[#04080A] border border-white/10 px-3.5 py-2.5 font-mono text-xs sm:text-sm text-white break-all select-all">
                  {MAIN_COIN_CA ||
                    "Contract address will be posted here at launch — beware of fake CAs."}
                </div>

                {MAIN_COIN_CA ? (
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="px-5 py-2.5 rounded-xl bg-[#1CF59F] hover:bg-[#34FFAE] text-[#05120C] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 mint-glow transition cursor-pointer shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" /> Copy CA
                      </>
                    )}
                  </button>
                ) : (
                  <span className="px-5 py-2.5 rounded-xl bg-white/[0.05] border border-white/15 text-slate-300 font-mono text-xs font-semibold flex items-center justify-center gap-2 shrink-0">
                    <Lock className="w-3.5 h-3.5 text-[#1CF59F]" />
                    CA Pending
                  </span>
                )}
              </div>

              {MAIN_COIN_CA && (
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  <a
                    href={`https://dexscreener.com/solana/${MAIN_COIN_CA}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#1CF59F] hover:underline font-semibold"
                  >
                    DexScreener <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={`https://jup.ag/swap/SOL-${MAIN_COIN_CA}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#1CF59F] font-semibold"
                  >
                    Buy on Jupiter <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={`https://solscan.io/token/${MAIN_COIN_CA}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#1CF59F] font-semibold"
                  >
                    Solscan <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Right: 3D Orb + 3 Flywheel Pillars */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-center py-2">
              <div className="relative animate-float-slow">
                <ViralCoinOrb size="lg" />
              </div>
            </div>

            <div className="space-y-3">
              <div className="rounded-2xl bg-[#070E11]/90 border border-white/10 p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#1CF59F]/15 border border-[#1CF59F]/35 flex items-center justify-center text-[#1CF59F] shrink-0">
                  <Repeat className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    Launchpad Fee Flywheel
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    80% of trading fees stream straight to the original viral
                    creator; 20% fuels the viral.fun treasury &amp; ${MAIN_COIN_TICKER}{" "}
                    ecosystem.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#070E11]/90 border border-white/10 p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#1CF59F]/15 border border-[#1CF59F]/35 flex items-center justify-center text-[#1CF59F] shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    Fair Launch • Zero Vamps
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Immutable SPL token on Solana with transparent on-chain
                    reserves and permanent Meteora DAMM v2 liquidity.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#070E11]/90 border border-white/10 p-4 flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-xl bg-[#1CF59F]/15 border border-[#1CF59F]/35 flex items-center justify-center text-[#1CF59F] shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-white">
                    Aligned With Internet Culture
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    As more tweets, open-source GitHub repos, and viral videos
                    launch 1-of-1 on viral.fun, ${MAIN_COIN_TICKER} captures the
                    momentum of the entire platform.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
