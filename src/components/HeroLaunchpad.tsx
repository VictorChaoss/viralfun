"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Link2,
  Loader2,
  Lock,
  Rocket,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  NowLiveBadge,
  PlatformIcon,
  SolanaLiveBadge,
  ViralCoinOrb,
} from "./Brand";
import { MainCoinCaPill } from "./MainCoinSection";
import { useViralAuth } from "./AuthProvider";
import {
  connectBrowserSolanaWallet,
  signAndSendBase64Transaction,
} from "@/lib/solana/wallet-client";
import type { CanonicalUrlInfo, ViralToken } from "@/lib/types";

const SAMPLE_URLS = [
  {
    label: "GitHub Repo",
    url: "https://github.com/solana-labs/solana",
  },
  {
    label: "X Post",
    url: "https://x.com/solana/status/1847683295915049000",
  },
  {
    label: "TikTok Video",
    url: "https://www.tiktok.com/@tiktok/video/7106594312292453675",
  },
  {
    label: "Instagram Reel",
    url: "https://www.instagram.com/p/C8X8J8xP0A-/",
  },
];

export function HeroLaunchpad({
  onTokenCreated,
}: {
  onTokenCreated?: () => void;
}) {
  const router = useRouter();
  const { user } = useViralAuth();

  const [urlInput, setUrlInput] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedInfo, setParsedInfo] = useState<CanonicalUrlInfo | null>(null);
  const [existingToken, setExistingToken] = useState<ViralToken | null>(null);

  // Launch form fields
  const [tokenName, setTokenName] = useState("");
  const [tokenTicker, setTokenTicker] = useState("");
  const [tokenImageUrl, setTokenImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [initialBuySol, setInitialBuySol] = useState("0.5");
  const [launching, setLaunching] = useState(false);
  const [meteoraStatus, setMeteoraStatus] = useState<{
    meteoraEnabled: boolean;
    cluster: "devnet" | "mainnet-beta";
    rpcUrl: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/solana/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setMeteoraStatus(data);
      })
      .catch(() => {});
  }, []);

  const inspectUrl = async (targetUrl?: string) => {
    const value = (targetUrl ?? urlInput).trim();
    if (!value) {
      setParseError("Paste an X, GitHub, TikTok, or Instagram link first.");
      return;
    }
    setUrlInput(value);
    setParsing(true);
    setParseError(null);
    setParsedInfo(null);
    setExistingToken(null);

    try {
      const res = await fetch("/api/parse-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: value }),
      });
      const data = await res.json();
      if (!res.ok) {
        setParseError(data.error || "Could not parse URL.");
        return;
      }
      setParsedInfo(data.info as CanonicalUrlInfo);
      if (data.alreadyMinted && data.existingToken) {
        setExistingToken(data.existingToken as ViralToken);
      } else {
        setTokenName(data.info.suggestedName);
        setTokenTicker(data.info.suggestedTicker);
        setTokenImageUrl(data.info.imageUrl || "");
      }
    } catch {
      setParseError("Network error while checking canonical URL lock.");
    } finally {
      setParsing(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setParseError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload-image", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setParseError(data.error || "Image upload failed.");
        return;
      }
      setTokenImageUrl(data.imageUrl);
    } catch {
      setParseError("Network error uploading custom coin image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedInfo || existingToken) return;
    setLaunching(true);
    setParseError(null);

    try {
      let mintAddress: string | undefined;
      let poolAddress: string | undefined;
      let launchTxSignature: string | undefined;
      let onChain = false;
      let cluster: "devnet" | "mainnet-beta" | "simulated" = "simulated";

      // If Meteora DBC Devnet/Mainnet is active, build and sign a real SPL bonding curve launch tx
      if (meteoraStatus?.meteoraEnabled) {
        const payerPubkey = await connectBrowserSolanaWallet();
        const buildRes = await fetch("/api/solana/build-launch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: parsedInfo.canonicalUrl,
            name: tokenName,
            ticker: tokenTicker,
            description: parsedInfo.description,
            imageUrl: tokenImageUrl || undefined,
            payerPubkey,
            initialBuySol: parseFloat(initialBuySol) || 0,
          }),
        });
        const built = await buildRes.json();
        if (!buildRes.ok) {
          setParseError(built.error || "Failed to build Meteora DBC transaction.");
          return;
        }
        launchTxSignature = await signAndSendBase64Transaction({
          transactionBase64: built.transactionBase64,
          rpcUrl: meteoraStatus.rpcUrl,
        });
        mintAddress = built.baseMint;
        poolAddress = built.poolAddress;
        onChain = true;
        cluster = meteoraStatus.cluster;
      }

      const res = await fetch("/api/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: parsedInfo.canonicalUrl,
          name: tokenName,
          ticker: tokenTicker,
          description: parsedInfo.description,
          initialBuySol: parseFloat(initialBuySol) || 0,
          launchedBy: user?.displayName || "FirstMover...1of1",
          imageUrl: tokenImageUrl || undefined,
          mintAddress,
          poolAddress,
          onChain,
          cluster,
          launchTxSignature,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setParseError(data.error || "Launch failed");
        return;
      }
      onTokenCreated?.();
      router.push(`/token/${data.token.id}`);
    } catch (err) {
      setParseError(
        err instanceof Error
          ? err.message
          : "Failed to broadcast launch transaction."
      );
    } finally {
      setLaunching(false);
    }
  };

  return (
    <section className="relative overflow-hidden pt-10 pb-16 sm:pt-14 sm:pb-24">
      {/* Concentric radar orbital rings matching viral.fun graphics */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <div className="w-[460px] h-[460px] rounded-full border border-[#1CF59F]/[0.09] animate-pulse-ring" />
        <div className="absolute w-[760px] h-[760px] rounded-full border border-[#1CF59F]/[0.06]" />
        <div className="absolute w-[1080px] h-[1080px] rounded-full border border-[#1CF59F]/[0.04]" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
        {/* Top Hero Copy */}
        <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
          <div className="flex flex-wrap items-center justify-center gap-2.5 mb-4">
            <NowLiveBadge solid />
            <span className="text-xs sm:text-sm font-medium text-slate-300">
              Spot it early <span className="text-[#1CF59F]">→</span> Mint the
              1-of-1
            </span>
          </div>

          <div className="mb-5">
            <MainCoinCaPill />
          </div>

          <h1 className="font-display text-4xl sm:text-6xl lg:text-[68px] font-bold tracking-tight leading-[1.03] text-white uppercase">
            SPOT IT EARLY.{" "}
            <span className="text-[#1CF59F] mint-text-glow">
              OWN THE MOMENT.
            </span>
          </h1>

          <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-2xl">
            Paste a viral link before CT notices. Launch the one and only
            canonical coin on Solana — zero vamps, automated creator fees.
          </p>

          {/* Instant 1-of-1 URL Launch Bar */}
          <div id="launch" className="w-full max-w-2xl mt-8 scroll-mt-24">
            <div className="viral-card-mint rounded-2xl p-2 sm:p-2.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void inspectUrl();
                }}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <div className="relative flex-1 flex items-center">
                  <Link2 className="absolute left-3.5 w-4 h-4 text-[#1CF59F]" />
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="Paste X, GitHub repo, TikTok, or Instagram link..."
                    className="w-full bg-[#070D11]/90 border border-white/10 rounded-xl pl-10 pr-4 py-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#1CF59F]/60"
                  />
                </div>
                <button
                  type="submit"
                  disabled={parsing}
                  className="px-6 py-3.5 rounded-xl bg-[#1CF59F] hover:bg-[#34FFAE] disabled:opacity-60 text-[#05120C] font-bold text-sm tracking-wide uppercase transition flex items-center justify-center gap-2 mint-glow cursor-pointer shrink-0"
                >
                  {parsing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying Lock...
                    </>
                  ) : (
                    <>
                      <Rocket className="w-4 h-4" />
                      Launch 1-of-1 Coin
                    </>
                  )}
                </button>
              </form>

              {/* Quick sample URLs */}
              <div className="flex flex-wrap items-center justify-center sm:justify-between gap-2 px-2 pt-2.5 pb-1 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-[#1CF59F]" />
                  Try a link:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {SAMPLE_URLS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      onClick={() => void inspectUrl(sample.url)}
                      className="px-2.5 py-1 rounded-lg border border-white/10 bg-white/[0.04] text-[11px] font-medium text-slate-300 hover:border-[#1CF59F]/40 hover:text-[#1CF59F] transition cursor-pointer"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {parseError && (
              <div className="mt-3 px-4 py-3 rounded-xl bg-red-500/12 border border-red-500/35 text-red-300 text-xs flex items-center gap-2 text-left">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{parseError}</span>
              </div>
            )}

            {/* Vamp Blocked State (Already Minted) */}
            {existingToken && parsedInfo && (
              <div className="mt-4 viral-card-danger rounded-2xl p-5 text-left">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/15 border border-red-500/40 text-red-300 text-[11px] font-bold uppercase tracking-wider">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Vamp Blocked — URL Already Locked
                    </span>
                    <h3 className="mt-2 font-display text-lg font-bold text-white">
                      {existingToken.name} (${existingToken.ticker}) is the 1-of-1
                      canonical coin
                    </h3>
                    <p className="mt-1 text-xs text-slate-400">
                      Lock Hash:{" "}
                      <span className="font-mono text-slate-300">
                        {existingToken.urlHash}
                      </span>{" "}
                      • Creator fees (+{existingToken.totalCreatorFeesSol} SOL)
                      stream to {existingToken.creatorDisplay}
                    </p>
                  </div>
                  <Link
                    href={`/token/${existingToken.id}`}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1CF59F] hover:bg-[#34FFAE] text-[#05120C] font-bold text-xs uppercase tracking-wider shrink-0 transition"
                  >
                    Trade Canonical Coin
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            )}

            {/* Available to Mint — 10-Second Launch Panel */}
            {parsedInfo && !existingToken && (
              <form
                onSubmit={handleLaunch}
                className="mt-4 viral-card-mint rounded-2xl p-5 text-left space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-[#1CF59F]/15 border border-[#1CF59F]/40 flex items-center justify-center text-[#1CF59F]">
                      <PlatformIcon
                        platform={parsedInfo.platform}
                        className="w-4 h-4"
                      />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">
                          {parsedInfo.title}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-[#1CF59F]/15 text-[#1CF59F] text-[10px] font-bold uppercase">
                          URL AVAILABLE • 1 OF 1
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-400 truncate max-w-md">
                        {parsedInfo.canonicalUrl}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-[#1CF59F] bg-[#071410] border border-[#1CF59F]/30 px-2.5 py-1 rounded-lg">
                    Fees → {parsedInfo.creatorDisplay}
                  </span>
                </div>

                {/* Coin Photo Preview & Custom Upload */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 rounded-xl bg-[#070D11]/90 border border-white/10">
                  <div className="w-14 h-14 rounded-xl overflow-hidden border border-[#1CF59F]/35 bg-[#0A1418] flex items-center justify-center shrink-0">
                    {tokenImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={tokenImageUrl}
                        alt={tokenName || "Coin preview"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ViralCoinOrb size="sm" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5 w-full">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] uppercase tracking-wider text-slate-400">
                        Coin Photo (Auto-fetched or Custom Upload)
                      </span>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1CF59F]/15 hover:bg-[#1CF59F]/25 border border-[#1CF59F]/40 text-[11px] font-semibold text-[#1CF59F] transition cursor-pointer">
                        {uploadingImage ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <ImagePlus className="w-3.5 h-3.5" />
                            Upload Image
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={(e) => void handleImageUpload(e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <input
                      type="url"
                      value={tokenImageUrl}
                      onChange={(e) => setTokenImageUrl(e.target.value)}
                      placeholder="Auto-filled from link, or upload / paste custom image URL..."
                      className="w-full rounded-lg bg-[#04080A] border border-white/10 px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#1CF59F]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                      Token Name
                    </label>
                    <input
                      type="text"
                      required
                      value={tokenName}
                      onChange={(e) => setTokenName(e.target.value)}
                      className="w-full rounded-xl bg-[#070D11] border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#1CF59F]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                      Ticker
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={tokenTicker}
                      onChange={(e) =>
                        setTokenTicker(e.target.value.toUpperCase())
                      }
                      className="w-full rounded-xl bg-[#070D11] border border-white/15 px-3 py-2 text-sm font-mono uppercase text-[#1CF59F] focus:outline-none focus:border-[#1CF59F]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                      First-Mover Buy (SOL)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="50"
                      value={initialBuySol}
                      onChange={(e) => setInitialBuySol(e.target.value)}
                      className="w-full rounded-xl bg-[#070D11] border border-white/15 px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-[#1CF59F]"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <CheckCircle2 className="w-4 h-4 text-[#1CF59F] shrink-0" />
                    <span>
                      Lock PDA:{" "}
                      <code className="font-mono text-slate-200">
                        {parsedInfo.urlHash.slice(0, 14)}...
                      </code>{" "}
                      • 1% trading fees reserved for {parsedInfo.creatorDisplay}
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={launching}
                    className="px-6 py-2.5 rounded-xl bg-[#1CF59F] hover:bg-[#34FFAE] text-[#05120C] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 mint-glow cursor-pointer"
                  >
                    {launching ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Minting on Solana...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Mint Canonical 1-of-1
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Visual Showcase Stage — Recreates Image 1 */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Viral Velocity Card */}
          <div className="lg:col-span-5 viral-card rounded-2xl p-5 sm:p-6 relative">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1CF59F]/30 to-emerald-900 border border-[#1CF59F]/40 flex items-center justify-center font-display font-bold text-sm text-[#1CF59F]">
                TC
              </div>
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-1.5">
                  Trending
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1CF59F]" />
                </div>
                <div className="text-xs text-slate-400">@trendingcreator</div>
              </div>
              <span className="ml-auto px-2.5 py-1 rounded-full bg-[#1CF59F]/12 border border-[#1CF59F]/35 text-[10px] font-mono font-bold text-[#1CF59F]">
                LIVE SIGNAL
              </span>
            </div>

            <div className="space-y-2.5 font-display">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <CheckCircle2 className="w-4 h-4 text-slate-500" />
                <span>10K VIEWS</span>
              </div>
              <div className="flex items-center gap-2 text-lg font-semibold text-slate-200">
                <ArrowRight className="w-4 h-4 text-slate-400" />
                <span>100K VIEWS</span>
                <TrendingUp className="w-4 h-4 text-slate-300" />
              </div>
              <div className="flex items-center gap-2 text-2xl sm:text-3xl font-bold text-[#1CF59F] mint-text-glow">
                <ArrowRight className="w-5 h-5" />
                <span>1.2M VIEWS</span>
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-white/[0.08]">
              <span className="px-3 py-1 rounded-lg bg-[#1CF59F]/12 border border-[#1CF59F]/35 font-mono text-[11px] font-semibold text-[#1CF59F]">
                VIRAL VELOCITY: 98%
              </span>
              <div className="flex items-center gap-1.5">
                {(["x", "instagram", "tiktok", "github"] as const).map((p) => (
                  <span
                    key={p}
                    className="w-7 h-7 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-slate-300"
                    title={p}
                  >
                    <PlatformIcon platform={p} className="w-3.5 h-3.5" />
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Center-Right: Live Bonding Curve Flow & Floating 1-of-1 Coin */}
          <div className="lg:col-span-7 viral-card rounded-2xl p-6 relative overflow-hidden min-h-[250px] flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-3 z-10">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#081316]/90 border border-[#1CF59F]/35 text-[11px] font-mono font-semibold text-[#1CF59F]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                1 OF 1 • FIRST MOVER ALPHA
              </span>
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#081316]/90 border border-white/15 text-[11px] font-mono text-slate-300">
                <Lock className="w-3.5 h-3.5 text-[#1CF59F]" />
                CONTRACT LOCKED • ZERO VAMPS
              </span>
            </div>

            {/* Bonding curve SVG graphic */}
            <div className="relative my-3 h-36 flex items-center justify-between">
              <svg
                viewBox="0 0 520 150"
                className="w-full h-full overflow-visible"
                fill="none"
              >
                <defs>
                  <linearGradient id="heroCurveFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1CF59F" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#1CF59F" stopOpacity="0" />
                  </linearGradient>
                  <filter id="mintGlowFilter">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <path
                  d="M 10 132 C 80 128, 120 112, 165 118 C 215 124, 240 84, 290 88 C 345 92, 385 52, 465 18 L 465 144 L 10 144 Z"
                  fill="url(#heroCurveFill)"
                />
                <path
                  d="M 10 132 C 80 128, 120 112, 165 118 C 215 124, 240 84, 290 88 C 345 92, 385 52, 465 18"
                  stroke="#1CF59F"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  filter="url(#mintGlowFilter)"
                />
                <circle cx="165" cy="118" r="5" fill="#1CF59F" />
                <circle cx="290" cy="88" r="5.5" fill="#1CF59F" />
                <circle cx="465" cy="18" r="7" fill="#34FFAE" />
              </svg>

              <div className="hidden sm:block absolute right-2 top-1/2 -translate-y-1/2 animate-float-slow">
                <ViralCoinOrb size="lg" />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 z-10">
              <span>Fair-launch Solana bonding curve • 1% creator fee stream</span>
              <SolanaLiveBadge />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
