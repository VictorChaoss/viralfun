"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  PlatformIcon,
  SolanaLiveBadge,
  ViralCoinOrb,
} from "@/components/Brand";
import { BondingChart } from "@/components/BondingChart";
import { ViralContentEmbed } from "@/components/ViralContentEmbed";
import { useViralAuth } from "@/components/AuthProvider";
import {
  connectBrowserSolanaWallet,
  signAndSendBase64Transaction,
} from "@/lib/solana/wallet-client";
import {
  SOL_PRICE_USD,
  getBondingProgressPct,
  quoteBuy,
  quoteSell,
} from "@/lib/bonding-curve";
import type { TradeRecord, ViralToken } from "@/lib/types";

function formatUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

export default function TokenDetailPage() {
  const params = useParams<{ id: string }>();
  const tokenId = params.id;
  const { user } = useViralAuth();

  const [token, setToken] = useState<ViralToken | null>(null);
  const [trades, setTrades] = useState<TradeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Swap state
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amountInput, setAmountInput] = useState("1");
  const [submitting, setSubmitting] = useState(false);
  const [tradeFeedback, setTradeFeedback] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const loadToken = useCallback(async () => {
    try {
      const res = await fetch(`/api/tokens/${tokenId}`);
      if (!res.ok) {
        setError("Canonical token not found.");
        return;
      }
      const data = await res.json();
      setToken(data.token as ViralToken);
      setTrades((data.trades || []) as TradeRecord[]);
    } catch {
      setError("Failed to load token data.");
    } finally {
      setLoading(false);
    }
  }, [tokenId]);

  useEffect(() => {
    void loadToken();
    const interval = setInterval(() => {
      void loadToken();
    }, 15_000);
    return () => clearInterval(interval);
  }, [loadToken]);

  const copyText = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1600);
  };

  let previewQuote: {
    outputLabel: string;
    creatorFeeSol: number;
    priceImpactPct: number;
  } | null = null;

  if (token) {
    const numeric = parseFloat(amountInput);
    if (Number.isFinite(numeric) && numeric > 0) {
      try {
        const q =
          side === "buy"
            ? quoteBuy(
                {
                  virtualSolReserves: token.virtualSolReserves,
                  virtualTokenReserves: token.virtualTokenReserves,
                  realSolReserves: token.realSolReserves,
                  graduationSol: token.graduationSol,
                },
                numeric
              )
            : quoteSell(
                {
                  virtualSolReserves: token.virtualSolReserves,
                  virtualTokenReserves: token.virtualTokenReserves,
                  realSolReserves: token.realSolReserves,
                  graduationSol: token.graduationSol,
                },
                numeric
              );
        previewQuote = {
          outputLabel:
            side === "buy"
              ? `${Math.round(q.tokenAmount).toLocaleString()} $${token.ticker}`
              : `${q.solAmount.toFixed(4)} SOL`,
          creatorFeeSol: q.creatorFeeSol,
          priceImpactPct: q.priceImpactPct,
        };
      } catch {
        previewQuote = null;
      }
    }
  }

  const submitTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const numeric = parseFloat(amountInput);
    if (!Number.isFinite(numeric) || numeric <= 0) return;

    setSubmitting(true);
    setTradeFeedback(null);
    setError(null);

    try {
      let onChainSig: string | null = null;
      let traderLabel = user?.displayName || "SolTrader...8xVn";

      // If this token has a live Meteora DBC pool on Solana Devnet/Mainnet, build & sign swap2
      if (token.onChain && token.poolAddress) {
        const ownerPubkey = await connectBrowserSolanaWallet();
        traderLabel = `${ownerPubkey.slice(0, 4)}...${ownerPubkey.slice(-4)}`;
        const buildRes = await fetch("/api/solana/build-swap", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tokenId: token.id,
            ownerPubkey,
            side,
            amount: numeric,
          }),
        });
        const built = await buildRes.json();
        if (!buildRes.ok) {
          setError(built.error || "Failed to build Meteora DBC swap.");
          return;
        }
        onChainSig = await signAndSendBase64Transaction({
          transactionBase64: built.transactionBase64,
        });
      }

      const res = await fetch(`/api/tokens/${token.id}/trade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          side,
          amount: numeric,
          trader: traderLabel,
          txSignature: onChainSig || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Trade failed");
        return;
      }
      setToken(data.token as ViralToken);
      setTrades((prev) => [data.trade as TradeRecord, ...prev].slice(0, 30));
      setTradeFeedback(
        onChainSig
          ? `Confirmed on Solana (${onChainSig.slice(0, 8)}...) — ${
              side === "buy" ? "Bought" : "Sold"
            } ${data.trade.tokenAmount.toLocaleString()} $${token.ticker}`
          : side === "buy"
          ? `Bought ${data.trade.tokenAmount.toLocaleString()} $${token.ticker} (+${data.trade.creatorFeeSol.toFixed(4)} SOL streamed to ${token.creatorDisplay})`
          : `Sold ${data.trade.tokenAmount.toLocaleString()} $${token.ticker} for ${data.trade.solAmount.toFixed(4)} SOL`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error executing swap."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-20 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-[#1CF59F] animate-spin" />
      </div>
    );
  }

  if (!token) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-white">
          {error || "Token not found"}
        </h1>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-2 text-sm text-[#1CF59F] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to viralpay
        </Link>
      </div>
    );
  }

  const progress = getBondingProgressPct({
    realSolReserves: token.realSolReserves,
    graduationSol: token.graduationSol,
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Live Canonical Markets
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1CF59F]/12 border border-[#1CF59F]/40 font-mono text-[11px] font-bold text-[#1CF59F]">
            <Lock className="w-3 h-3" />1 OF 1 • ZERO VAMPS
          </span>
          <SolanaLiveBadge />
        </div>
      </div>

      {/* Main Header Card */}
      <div className="viral-card rounded-2xl p-6 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            {token.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={token.imageUrl}
                alt={token.name}
                className="w-20 h-20 rounded-2xl object-cover border border-[#1CF59F]/45 shadow-[0_0_24px_rgba(28,245,159,0.28)] shrink-0"
              />
            ) : (
              <ViralCoinOrb size="md" />
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {token.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-lg bg-[#1CF59F]/15 border border-[#1CF59F]/40 font-mono text-sm font-bold text-[#1CF59F]">
                  ${token.ticker}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white/[0.05] border border-white/10 text-xs text-slate-300">
                  <PlatformIcon platform={token.platform} className="w-3.5 h-3.5" />
                  {token.creatorDisplay}
                  {token.creatorVerified && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1CF59F]" />
                  )}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
                {token.description}
              </p>

              {/* Canonical URL & Mint Metadata */}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-mono">
                <a
                  href={token.canonicalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070D11] border border-white/10 text-[#1CF59F] hover:border-[#1CF59F]/50 transition"
                >
                  {token.canonicalUrl}
                  <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  onClick={() => copyText("mint", token.mintAddress)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070D11] border border-white/10 text-slate-300 hover:text-white transition cursor-pointer"
                >
                  Mint: {token.mintAddress.slice(0, 6)}...
                  {token.mintAddress.slice(-6)}
                  {copiedField === "mint" ? (
                    <Check className="w-3 h-3 text-[#1CF59F]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
                <button
                  onClick={() => copyText("lock", token.urlHash)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#070D11] border border-white/10 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  Lock PDA: {token.urlHash.slice(0, 10)}...
                  {copiedField === "lock" ? (
                    <Check className="w-3 h-3 text-[#1CF59F]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                </button>
                {token.onChain && token.poolAddress && (
                  <a
                    href={`https://explorer.solana.com/address/${token.poolAddress}${
                      token.cluster === "devnet" ? "?cluster=devnet" : ""
                    }`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1CF59F]/15 border border-[#1CF59F]/40 text-[#1CF59F] hover:bg-[#1CF59F]/25 transition"
                  >
                    Meteora DBC Pool ({token.cluster || "devnet"})
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Right KPI Strip */}
          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl bg-[#070D11] border border-white/[0.08] px-4 py-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                Market Cap
              </div>
              <div className="mt-0.5 font-display text-xl font-bold text-white">
                {formatUsd(token.marketCapUsd)}
              </div>
              <div
                className={`text-[11px] font-mono ${
                  token.change24hPct >= 0 ? "text-[#1CF59F]" : "text-rose-400"
                }`}
              >
                {token.change24hPct >= 0 ? "+" : ""}
                {token.change24hPct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl bg-[#070D11] border border-white/[0.08] px-4 py-3">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">
                24h Volume
              </div>
              <div className="mt-0.5 font-display text-xl font-bold text-white">
                {token.volume24hSol.toLocaleString()} SOL
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                {token.holders.toLocaleString()} holders
              </div>
            </div>
            <div className="rounded-xl bg-[#071410] border border-[#1CF59F]/30 px-4 py-3">
              <div className="text-[10px] uppercase tracking-wider text-[#1CF59F]">
                Creator Fees
              </div>
              <div className="mt-0.5 font-display text-xl font-bold text-[#1CF59F]">
                +{token.totalCreatorFeesSol.toFixed(2)} SOL
              </div>
              <div className="text-[11px] font-mono text-slate-300">
                {formatUsd(token.totalCreatorFeesSol * SOL_PRICE_USD)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Trading Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Live Embedded Viral Content + Chart + Bonding Curve + Live Trades */}
        <div className="lg:col-span-8 space-y-6">
          <ViralContentEmbed token={token} />

          <div className="viral-card rounded-2xl p-5">
            <BondingChart
              history={token.priceHistory}
              mintAddress={token.mintAddress}
              poolAddress={token.poolAddress}
              onChain={token.onChain}
              cluster={token.cluster}
              liveMarketCapUsd={token.marketCapUsd}
              livePriceSol={token.priceSol}
            />

            {/* Bonding Curve Progress */}
            <div className="mt-5 pt-4 border-t border-white/[0.08]">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-white">
                  Bonding Curve Graduation Progress
                </span>
                <span className="font-mono font-bold text-[#1CF59F]">
                  {progress.toFixed(1)}% ({token.realSolReserves.toFixed(2)} /{" "}
                  {token.graduationSol} SOL)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-white/[0.07] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#12B876] via-[#1CF59F] to-[#6DFFC6] transition-all duration-300"
                  style={{ width: `${Math.max(3, progress)}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                When {token.graduationSol} SOL is reached, liquidity
                auto-migrates to Meteora DAMM while 1% creator fees continue
                streaming to {token.creatorDisplay}.
              </p>
            </div>
          </div>

          {/* Live Trades Tape */}
          <div className="viral-card rounded-2xl p-5">
            <h2 className="font-display text-base font-bold text-white mb-4">
              Recent Bonding Curve Trades
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.08] text-slate-400 font-mono text-[11px]">
                    <th className="pb-2.5">Type</th>
                    <th className="pb-2.5">Trader</th>
                    <th className="pb-2.5 text-right">SOL</th>
                    <th className="pb-2.5 text-right">${token.ticker}</th>
                    <th className="pb-2.5 text-right">Creator Fee</th>
                    <th className="pb-2.5 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] font-mono">
                  {trades.map((tr) => (
                    <tr key={tr.id} className="hover:bg-white/[0.02]">
                      <td className="py-2.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            tr.side === "buy"
                              ? "bg-[#1CF59F]/15 text-[#1CF59F]"
                              : "bg-red-500/15 text-red-400"
                          }`}
                        >
                          {tr.side}
                        </span>
                      </td>
                      <td className="py-2.5 text-slate-300">{tr.trader}</td>
                      <td className="py-2.5 text-right text-white">
                        {tr.solAmount.toFixed(3)}
                      </td>
                      <td className="py-2.5 text-right text-slate-300">
                        {tr.tokenAmount.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right text-[#1CF59F]">
                        +{tr.creatorFeeSol.toFixed(4)} SOL
                      </td>
                      <td className="py-2.5 text-right text-slate-500">
                        {new Date(tr.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Swap Terminal + Creator Vault */}
        <div className="lg:col-span-4 space-y-6">
          {/* Swap Card */}
          <div className="viral-card-mint rounded-2xl p-5">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#070D11] border border-white/10 mb-5">
              <button
                type="button"
                onClick={() => {
                  setSide("buy");
                  setAmountInput("1");
                }}
                className={`py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                  side === "buy"
                    ? "bg-[#1CF59F] text-[#05120C]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Buy
              </button>
              <button
                type="button"
                onClick={() => {
                  setSide("sell");
                  setAmountInput("500000");
                }}
                className={`py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                  side === "sell"
                    ? "bg-red-500 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Sell
              </button>
            </div>

            <form onSubmit={submitTrade} className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
                  <span>
                    {side === "buy"
                      ? "Amount (SOL)"
                      : `Amount ($${token.ticker})`}
                  </span>
                  <span className="font-mono text-slate-300">
                    1% Creator Fee
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full rounded-xl bg-[#070D11] border border-white/15 px-4 py-3 text-lg font-mono font-bold text-white focus:outline-none focus:border-[#1CF59F]"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-[#1CF59F]">
                    {side === "buy" ? "SOL" : `$${token.ticker}`}
                  </span>
                </div>
              </div>

              {/* Quick Preset Chips */}
              <div className="grid grid-cols-4 gap-2">
                {(side === "buy"
                  ? ["0.1", "0.5", "1", "5"]
                  : ["100000", "500000", "1000000", "5000000"]
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountInput(preset)}
                    className="py-1.5 rounded-lg bg-white/[0.04] hover:bg-[#1CF59F]/15 border border-white/10 hover:border-[#1CF59F]/40 font-mono text-[11px] text-slate-200 transition cursor-pointer"
                  >
                    {side === "buy"
                      ? `${preset} SOL`
                      : `${Number(preset) / 1000}K`}
                  </button>
                ))}
              </div>

              {/* Quote Breakdown */}
              {previewQuote && (
                <div className="rounded-xl bg-[#070D11]/90 border border-white/[0.08] p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">You receive (est.)</span>
                    <span className="font-mono font-bold text-white">
                      {previewQuote.outputLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">
                      Creator fee ({token.creatorDisplay})
                    </span>
                    <span className="font-mono text-[#1CF59F]">
                      +{previewQuote.creatorFeeSol.toFixed(4)} SOL
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Price impact</span>
                    <span className="font-mono text-slate-300">
                      {previewQuote.priceImpactPct.toFixed(2)}%
                    </span>
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3 rounded-xl bg-red-500/12 border border-red-500/35 text-xs text-red-300">
                  {error}
                </div>
              )}

              {tradeFeedback && (
                <div className="p-3 rounded-xl bg-[#1CF59F]/12 border border-[#1CF59F]/40 text-xs text-[#1CF59F] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{tradeFeedback}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`w-full py-3.5 rounded-xl font-bold text-sm uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer ${
                  side === "buy"
                    ? "bg-[#1CF59F] hover:bg-[#34FFAE] text-[#05120C] mint-glow"
                    : "bg-red-500 hover:bg-red-400 text-white"
                }`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Confirming on Solana...
                  </>
                ) : side === "buy" ? (
                  `Buy $${token.ticker}`
                ) : (
                  `Sell $${token.ticker}`
                )}
              </button>
            </form>
          </div>

          {/* Creator Fee Vault Card */}
          <div className="viral-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white">
                <ShieldCheck className="w-4 h-4 text-[#1CF59F]" />
                Creator Fee Vault
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#1CF59F]/15 text-[#1CF59F]">
                {token.creatorVerified ? "VERIFIED" : "UNCLAIMED"}
              </span>
            </div>

            <div className="rounded-xl bg-[#070D11] border border-white/[0.08] p-4 mb-4">
              <div className="text-[11px] text-slate-400">
                Original Content Owner
              </div>
              <div className="mt-1 flex items-center gap-2 text-sm font-bold text-white">
                <PlatformIcon
                  platform={token.platform}
                  className="w-4 h-4 text-[#1CF59F]"
                />
                {token.creatorDisplay}
              </div>
              <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-end justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">
                    Unclaimed Ready
                  </div>
                  <div className="font-display text-2xl font-bold text-[#1CF59F]">
                    +{token.unclaimedCreatorFeesSol.toFixed(3)} SOL
                  </div>
                </div>
                <div className="text-right text-xs font-mono text-slate-400">
                  {formatUsd(token.unclaimedCreatorFeesSol * SOL_PRICE_USD)}
                </div>
              </div>
            </div>

            <Link
              href={`/claim?handle=${encodeURIComponent(
                token.creatorHandle
              )}&platform=${token.platform}`}
              className="w-full py-2.5 rounded-xl bg-white/[0.05] hover:bg-[#1CF59F]/15 border border-white/10 hover:border-[#1CF59F]/40 text-xs font-semibold text-white flex items-center justify-center gap-2 transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1CF59F]" />
              Are you {token.creatorDisplay}? Claim fees
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>

            <p className="mt-3 text-[11px] text-slate-500 flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 shrink-0" />
              Zero crypto experience needed — verify via Privy OAuth.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
