"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Flame,
  Lock,
  Search,
  ShieldCheck,
} from "lucide-react";
import { PlatformIcon, ViralCoinOrb } from "./Brand";
import { getBondingProgressPct } from "@/lib/bonding-curve";
import type { Platform, ViralToken } from "@/lib/types";

interface GlobalStats {
  totalTokens: number;
  totalCreatorFeesSol: number;
  totalVolumeSol: number;
  vampsBlocked: number;
}

function formatUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

export function DiscoveryFeed({ refreshKey = 0 }: { refreshKey?: number }) {
  const [tokens, setTokens] = useState<ViralToken[]>([]);
  const [stats, setStats] = useState<GlobalStats>({
    totalTokens: 0,
    totalCreatorFeesSol: 0,
    totalVolumeSol: 0,
    vampsBlocked: 0,
  });
  const [platform, setPlatform] = useState<Platform | "all">("all");
  const [sort, setSort] = useState<"velocity" | "fees" | "mcap" | "newest">(
    "velocity"
  );
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchTokens = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        platform,
        sort,
      });
      if (search.trim()) params.set("q", search.trim());
      const res = await fetch(`/api/tokens?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTokens(data.tokens || []);
        if (data.stats) setStats(data.stats);
      }
    } finally {
      setLoading(false);
    }
  }, [platform, sort, search]);

  useEffect(() => {
    void fetchTokens();
  }, [fetchTokens, refreshKey]);

  const filterTabs: { id: Platform | "all"; label: string }[] = [
    { id: "all", label: "All Moments" },
    { id: "x", label: "X / Twitter" },
    { id: "github", label: "GitHub Repos" },
    { id: "tiktok", label: "TikTok" },
    { id: "instagram", label: "Instagram" },
  ];

  return (
    <section id="discover" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 scroll-mt-20">
      {/* Global Protocol Telemetry Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
        {[
          {
            label: "Canonical 1-of-1 Coins",
            value: stats.totalTokens.toLocaleString(),
            accent: "text-white",
          },
          {
            label: "Creator Fees Streamed",
            value: `+${stats.totalCreatorFeesSol.toLocaleString()} SOL`,
            accent: "text-[#1CF59F]",
          },
          {
            label: "24h Bonding Volume",
            value: `${stats.totalVolumeSol.toLocaleString()} SOL`,
            accent: "text-white",
          },
          {
            label: "Vamp Clones Blocked",
            value: stats.vampsBlocked.toLocaleString(),
            accent: "text-[#1CF59F]",
          },
        ].map((item) => (
          <div key={item.label} className="viral-card rounded-2xl p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              {item.label}
            </div>
            <div
              className={`mt-1 font-display text-2xl font-bold ${item.accent}`}
            >
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* Section Header & Filters */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[#1CF59F]">
            <Flame className="w-3.5 h-3.5" />
            Live Canonical Markets
          </span>
          <h2 className="mt-1 font-display text-2xl sm:text-4xl font-bold text-white uppercase">
            Imagine if every viral moment had a{" "}
            <span className="text-[#1CF59F]">1-of-1 token.</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search handle, repo, ticker..."
              className="pl-8 pr-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#1CF59F]/60 w-52"
            />
          </div>
          <select
            value={sort}
            onChange={(e) =>
              setSort(
                e.target.value as "velocity" | "fees" | "mcap" | "newest"
              )
            }
            className="px-3 py-2 rounded-xl bg-[#0D151A] border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-[#1CF59F]/60"
          >
            <option value="velocity">Sort: Viral Velocity</option>
            <option value="fees">Sort: Top Creator Fees</option>
            <option value="mcap">Sort: Market Cap</option>
            <option value="newest">Sort: Newest Launches</option>
          </select>
        </div>
      </div>

      {/* Platform Tabs */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {filterTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setPlatform(tab.id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              platform === tab.id
                ? "bg-[#1CF59F]/15 border-[#1CF59F]/50 text-[#1CF59F]"
                : "bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25 hover:text-white"
            }`}
          >
            {tab.id !== "all" && (
              <PlatformIcon platform={tab.id} className="w-3.5 h-3.5" />
            )}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Token Grid — Modeled on Image 7 */}
      {loading && tokens.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="viral-card rounded-2xl p-5 h-72 animate-pulse"
            />
          ))}
        </div>
      ) : tokens.length === 0 ? (
        <div className="viral-card-mint rounded-2xl p-12 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1CF59F]/12 border border-[#1CF59F]/35 font-mono text-[11px] font-bold text-[#1CF59F] mb-3">
            LIVE ON SOLANA • METEORA DBC
          </div>
          <h3 className="font-display text-2xl font-bold text-white">
            No canonical coins launched yet
          </h3>
          <p className="mt-2 text-slate-400 text-sm max-w-md mx-auto">
            Be the first mover. Paste any viral X post, GitHub repo, TikTok
            video, or Instagram reel in the launch bar above to mint its 1-of-1
            coin on Solana.
          </p>
          <a
            href="#launch"
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1CF59F] hover:bg-[#34FFAE] text-[#05120C] font-bold text-xs uppercase tracking-wider transition mint-glow"
          >
            Launch the First 1-of-1 Coin
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tokens.map((token) => {
            const progress = getBondingProgressPct({
              realSolReserves: token.realSolReserves,
              graduationSol: token.graduationSol,
            });
            return (
              <Link
                key={token.id}
                href={`/token/${token.id}`}
                className="group viral-card hover:border-[#1CF59F]/45 rounded-2xl p-5 flex flex-col justify-between transition duration-200 hover:-translate-y-1"
              >
                <div>
                  {/* Card Top Bar */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                      <PlatformIcon
                        platform={token.platform}
                        className="w-3.5 h-3.5 text-white"
                      />
                      {token.metricsLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1CF59F]/10 border border-[#1CF59F]/40 text-[10px] font-mono font-bold text-[#1CF59F]">
                      TOKENIZED • 1 OF 1
                    </span>
                  </div>

                  {/* Token Title & Ticker */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="font-display text-lg font-bold text-white group-hover:text-[#1CF59F] transition truncate">
                      {token.name}
                    </h3>
                    <span className="font-mono text-xs font-bold text-[#1CF59F] bg-[#1CF59F]/10 px-2 py-0.5 rounded-md shrink-0">
                      ${token.ticker}
                    </span>
                  </div>

                  {/* Embedded Source Preview Box */}
                  <div className="relative rounded-xl bg-[#070D11]/90 border border-white/[0.08] p-3.5 mb-4">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-semibold text-white flex items-center gap-1.5 truncate">
                        {token.creatorDisplay}
                        {token.creatorVerified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1CF59F] shrink-0" />
                        )}
                      </span>
                      <span className="text-[10px] font-mono text-[#1CF59F]">
                        VEL {token.stats.viralVelocity}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                      {token.title}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span>
                        {token.stats.views ||
                          token.stats.stars ||
                          "Trending now"}
                        {token.stats.likes
                          ? ` • ${token.stats.likes}`
                          : token.stats.forks
                          ? ` • ${token.stats.forks}`
                          : ""}
                      </span>
                      <div className="-mt-4 -mr-1">
                        {token.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={token.imageUrl}
                            alt={token.name}
                            className="w-11 h-11 rounded-full object-cover border border-[#1CF59F]/50 shadow-[0_0_16px_rgba(28,245,159,0.3)]"
                          />
                        ) : (
                          <ViralCoinOrb size="sm" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Metrics & Creator Fees */}
                <div>
                  {/* Bonding Curve Progress */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-slate-400">
                        MCap{" "}
                        <strong className="text-white font-mono">
                          {formatUsd(token.marketCapUsd)}
                        </strong>
                      </span>
                      <span className="font-mono text-[#1CF59F]">
                        +{token.change24hPct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#12B876] to-[#1CF59F]"
                        style={{ width: `${Math.max(4, progress)}%` }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] font-mono text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5 text-[#1CF59F]" />
                        Bonding {progress.toFixed(0)}%
                      </span>
                      <span>
                        {token.realSolReserves.toFixed(1)} /{" "}
                        {token.graduationSol} SOL
                      </span>
                    </div>
                  </div>

                  {/* Creator Fees Footer */}
                  <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between">
                    <div>
                      <div className="font-display font-bold text-base text-[#1CF59F]">
                        + {token.totalCreatorFeesSol.toFixed(1)} SOL{" "}
                        <span className="text-xs font-normal text-slate-400">
                          Creator Fees
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 text-[#1CF59F]" />
                        {token.creatorVerified
                          ? "Verified Creator Payouts"
                          : `${token.unclaimedCreatorFeesSol.toFixed(
                              1
                            )} SOL Unclaimed`}
                      </div>
                    </div>
                    <span className="w-8 h-8 rounded-lg bg-white/[0.05] group-hover:bg-[#1CF59F] group-hover:text-[#05120C] text-slate-300 flex items-center justify-center transition">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
