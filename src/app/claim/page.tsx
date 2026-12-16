"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  NowLiveBadge,
  PlatformIcon,
  SolanaLiveBadge,
  ViralLogo,
} from "@/components/Brand";
import { useViralAuth } from "@/components/AuthProvider";
import { connectBrowserSolanaWallet } from "@/lib/solana/wallet-client";
import type { CreatorClaimRecord, Platform, ViralToken } from "@/lib/types";

interface FeeSummary {
  handle: string;
  unclaimedSol: number;
  unclaimedUsd: number;
  claimedSol: number;
  totalSol: number;
  tokens: ViralToken[];
  recentClaims: CreatorClaimRecord[];
}

interface BioVerifiedSession {
  verificationId: string;
  platform: Platform;
  handle: string;
  walletAddress: string;
}

function ClaimPortalInner() {
  const searchParams = useSearchParams();
  const { user, openAuthModal } = useViralAuth();

  const [verifyMode, setVerifyMode] = useState<"oauth" | "bio">("oauth");
  const [summary, setSummary] = useState<FeeSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [lastClaim, setLastClaim] = useState<CreatorClaimRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Zero-card Bio Verification state (works for TikTok, Instagram, X, GitHub)
  const [bioPlatform, setBioPlatform] = useState<Platform>("tiktok");
  const [bioHandle, setBioHandle] = useState("");
  const [bioWallet, setBioWallet] = useState("");
  const [bioChallenge, setBioChallenge] = useState<{
    verificationId: string;
    code: string;
  } | null>(null);
  const [bioLoading, setBioLoading] = useState(false);
  const [bioCopied, setBioCopied] = useState(false);
  const [bioVerified, setBioVerified] = useState<BioVerifiedSession | null>(
    null
  );

  const queryHandle = searchParams.get("handle");
  const queryPlatform = (searchParams.get("platform") as Platform) || undefined;

  useEffect(() => {
    if (queryPlatform) setBioPlatform(queryPlatform);
    if (queryHandle) setBioHandle(queryHandle);
  }, [queryPlatform, queryHandle]);

  const activeHandle =
    bioVerified?.handle || user?.handle || queryHandle || "";
  const activePlatform =
    bioVerified?.platform || user?.platform || queryPlatform || "x";
  const activeWallet = bioVerified?.walletAddress || user?.walletAddress || "";
  const isVerified = Boolean(bioVerified || user);

  const fetchFees = useCallback(async (handle: string) => {
    if (!handle) {
      setSummary(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/claim?handle=${encodeURIComponent(handle)}`
      );
      if (res.ok) {
        const data = (await res.json()) as FeeSummary;
        setSummary(data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchFees(activeHandle);
  }, [activeHandle, fetchFees]);

  const startBioVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = bioHandle.trim().replace(/^@/, "");
    if (!cleaned) {
      setError("Enter your handle first.");
      return;
    }
    setBioLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/verify-bio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "start",
          platform: bioPlatform,
          handle: cleaned,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not generate verification code.");
        return;
      }
      setBioChallenge({
        verificationId: data.verificationId,
        code: data.code,
      });
      void fetchFees(cleaned);
    } catch {
      setError("Network error generating bio code.");
    } finally {
      setBioLoading(false);
    }
  };

  const checkBioVerification = async () => {
    if (!bioChallenge) return;
    if (!bioWallet.trim()) {
      setError("Connect or paste your Solana wallet address for payout.");
      return;
    }
    setBioLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/verify-bio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "check",
          platform: bioPlatform,
          handle: bioHandle.trim().replace(/^@/, ""),
          verificationId: bioChallenge.verificationId,
          walletAddress: bioWallet.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification code not found in bio yet.");
        return;
      }
      setBioVerified({
        verificationId: data.verificationId,
        platform: data.platform,
        handle: data.handle,
        walletAddress: data.walletAddress,
      });
    } catch {
      setError("Network error verifying bio.");
    } finally {
      setBioLoading(false);
    }
  };

  const handleConnectSolanaWallet = async () => {
    setError(null);
    try {
      const pubkey = await connectBrowserSolanaWallet();
      setBioWallet(pubkey);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect Solana browser wallet."
      );
    }
  };

  const handleOneClickPayout = async () => {
    if (!isVerified) {
      openAuthModal(queryPlatform || "x");
      return;
    }
    setClaiming(true);
    setError(null);
    try {
      const res = await fetch("/api/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle: activeHandle,
          platform: activePlatform,
          walletAddress: activeWallet,
          privyUserId: !bioVerified && user?.isPrivy ? user.id : undefined,
          bioVerificationId: bioVerified?.verificationId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to claim fees.");
        return;
      }
      setLastClaim(data.claim as CreatorClaimRecord);
      setSummary(data.summary as FeeSummary);
    } catch {
      setError("Network error executing payout.");
    } finally {
      setClaiming(false);
    }
  };

  const socialButtons: {
    platform: Platform;
    label: string;
  }[] = [
    { platform: "x", label: "Sign in with X" },
    { platform: "github", label: "Sign in with GitHub" },
    { platform: "tiktok", label: "Sign in with TikTok" },
    { platform: "instagram", label: "Sign in with Instagram" },
  ];

  return (
    <section className="relative overflow-hidden py-12 sm:py-16">
      {/* Concentric radar rings */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
        <div className="w-[500px] h-[500px] rounded-full border border-[#1CF59F]/[0.09]" />
        <div className="absolute w-[840px] h-[840px] rounded-full border border-[#1CF59F]/[0.05]" />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6">
        {/* Top Brand Header */}
        <div className="flex flex-col items-center text-center mb-10">
          <ViralLogo size="md" />
          <div className="mt-3">
            <NowLiveBadge solid={false} />
          </div>
          <h1 className="mt-5 font-display text-3xl sm:text-5xl font-bold text-white uppercase tracking-tight">
            ZERO CRYPTO EXPERIENCE{" "}
            <span className="text-[#1CF59F] mint-text-glow">NEEDED.</span>
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-slate-300">
            Verify with your social account or 1-click bio code. Claim your
            viral fees in SOL.
          </p>
        </div>

        {/* Two-Panel Claim Flow */}
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-6 items-center">
          {/* Step 01: Verify Handle */}
          <div className="lg:col-span-5 viral-card rounded-2xl p-6 sm:p-7">
            <div className="flex flex-col items-center text-center mb-5">
              <span className="px-3 py-1 rounded-full bg-[#1CF59F]/12 border border-[#1CF59F]/35 font-mono text-[11px] font-bold text-[#1CF59F]">
                01 • VERIFY HANDLE
              </span>
              <h2 className="mt-3 font-display text-xl font-bold text-white">
                Prove ownership of your handle
              </h2>
            </div>

            {/* Method Toggle: Social OAuth vs Zero-Card Bio Code */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#070D11] border border-white/10 mb-5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setVerifyMode("oauth");
                  setError(null);
                }}
                className={`py-2 rounded-lg transition cursor-pointer ${
                  verifyMode === "oauth"
                    ? "bg-[#1CF59F]/15 text-[#1CF59F] border border-[#1CF59F]/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Social Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setVerifyMode("bio");
                  setError(null);
                }}
                className={`py-2 rounded-lg transition cursor-pointer ${
                  verifyMode === "bio"
                    ? "bg-[#1CF59F]/15 text-[#1CF59F] border border-[#1CF59F]/40"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Bio Code (Free)
              </button>
            </div>

            {verifyMode === "oauth" ? (
              <div className="space-y-3">
                {socialButtons.map((btn) => {
                  const isActive = user?.platform === btn.platform;
                  return (
                    <button
                      key={btn.platform}
                      type="button"
                      onClick={() => openAuthModal(btn.platform)}
                      className={`w-full py-3.5 px-4 rounded-xl border text-sm font-semibold flex items-center justify-center gap-3 transition cursor-pointer ${
                        isActive
                          ? "border-[#1CF59F] bg-[#1CF59F]/15 text-[#1CF59F]"
                          : "border-white/15 bg-[#0A1216]/90 hover:border-[#1CF59F]/50 hover:bg-[#1CF59F]/[0.07] text-white"
                      }`}
                    >
                      <PlatformIcon
                        platform={btn.platform}
                        className="w-4 h-4"
                      />
                      <span>{btn.label}</span>
                      {isActive && <CheckCircle2 className="w-4 h-4 ml-auto" />}
                    </button>
                  );
                })}
                <div className="pt-3 border-t border-white/[0.08] text-[11px] text-slate-400 text-center">
                  Prefer not to use OAuth? Switch to{" "}
                  <button
                    type="button"
                    onClick={() => setVerifyMode("bio")}
                    className="text-[#1CF59F] hover:underline font-semibold cursor-pointer"
                  >
                    Bio Code verification
                  </button>{" "}
                  for any TikTok, Instagram, X, or GitHub account.
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Platform Picker */}
                <div className="grid grid-cols-4 gap-2">
                  {(["tiktok", "instagram", "x", "github"] as Platform[]).map(
                    (p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setBioPlatform(p);
                          setBioChallenge(null);
                          setBioVerified(null);
                        }}
                        className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl border text-[11px] font-semibold transition cursor-pointer ${
                          bioPlatform === p
                            ? "border-[#1CF59F] bg-[#1CF59F]/15 text-[#1CF59F]"
                            : "border-white/10 bg-[#0A1216] text-slate-300 hover:border-white/25"
                        }`}
                      >
                        <PlatformIcon platform={p} className="w-4 h-4" />
                        <span className="capitalize">
                          {p === "x" ? "X" : p}
                        </span>
                      </button>
                    )
                  )}
                </div>

                <form onSubmit={startBioVerification} className="space-y-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-slate-400 mb-1">
                      Your {bioPlatform.toUpperCase()} Handle
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={bioHandle}
                        onChange={(e) => setBioHandle(e.target.value)}
                        placeholder={
                          bioPlatform === "github"
                            ? "dev-builder"
                            : "@yourhandle"
                        }
                        className="flex-1 rounded-xl bg-[#070D11] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#1CF59F]"
                      />
                      <button
                        type="submit"
                        disabled={bioLoading}
                        className="px-4 py-2.5 rounded-xl bg-[#1CF59F]/15 hover:bg-[#1CF59F]/25 border border-[#1CF59F]/45 text-xs font-bold text-[#1CF59F] transition cursor-pointer shrink-0"
                      >
                        {bioLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          "Get Code"
                        )}
                      </button>
                    </div>
                  </div>
                </form>

                {bioChallenge && (
                  <div className="rounded-xl bg-[#071112] border border-[#1CF59F]/35 p-3.5 space-y-3">
                    <div className="text-xs text-slate-300">
                      1. Temporarily paste this code into your{" "}
                      <strong className="text-white uppercase">
                        {bioPlatform}
                      </strong>{" "}
                      bio:
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#04080A] border border-white/10 px-3 py-2">
                      <code className="font-mono font-bold text-sm text-[#1CF59F]">
                        {bioChallenge.code}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(
                            bioChallenge.code
                          );
                          setBioCopied(true);
                          setTimeout(() => setBioCopied(false), 1500);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-300 hover:text-[#1CF59F] cursor-pointer"
                      >
                        {bioCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1CF59F]" />{" "}
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Copy
                          </>
                        )}
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>2. Your Solana Payout Wallet</span>
                        <button
                          type="button"
                          onClick={() => void handleConnectSolanaWallet()}
                          className="text-[#1CF59F] hover:underline font-semibold cursor-pointer"
                        >
                          Connect Phantom
                        </button>
                      </div>
                      <input
                        type="text"
                        value={bioWallet}
                        onChange={(e) => setBioWallet(e.target.value)}
                        placeholder="Paste Solana address or connect Phantom..."
                        className="w-full rounded-lg bg-[#04080A] border border-white/10 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#1CF59F]"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={bioLoading}
                      onClick={() => void checkBioVerification()}
                      className="w-full py-2.5 rounded-xl bg-[#1CF59F] hover:bg-[#34FFAE] text-[#05120C] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      {bioLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Checking Public Bio...
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          Verify Bio &amp; Unlock Payout
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Center Glowing Arrow */}
          <div className="lg:col-span-1 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-[#1CF59F]/15 border border-[#1CF59F]/40 flex items-center justify-center text-[#1CF59F] shadow-[0_0_28px_rgba(28,245,159,0.3)] rotate-90 lg:rotate-0">
              <ArrowRight className="w-6 h-6" />
            </div>
          </div>

          {/* Step 02: Claim Your Fees */}
          <div className="lg:col-span-5 viral-card-mint rounded-2xl p-6 sm:p-7">
            <div className="flex flex-col items-center text-center mb-5">
              <span className="px-3 py-1 rounded-full bg-[#1CF59F]/15 border border-[#1CF59F]/45 font-mono text-[11px] font-bold text-[#1CF59F]">
                02 • CLAIM YOUR FEES
              </span>
              <h2 className="mt-3 font-display text-xl font-bold text-white">
                Unclaimed Creator Fees Ready
              </h2>
            </div>

            <div className="rounded-2xl bg-[#071112]/90 border border-[#1CF59F]/40 p-6 text-center shadow-[inset_0_0_32px_rgba(28,245,159,0.08)]">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1CF59F]/12 border border-[#1CF59F]/35 text-xs font-semibold text-[#1CF59F]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {bioVerified
                  ? `Bio Verified • @${bioVerified.handle}`
                  : user
                  ? `Verified Author • ${user.displayName}`
                  : activeHandle
                  ? `Checking @${activeHandle}`
                  : "Verify handle to view unclaimed fees"}
              </div>

              {loading ? (
                <div className="py-8 flex justify-center">
                  <Loader2 className="w-6 h-6 text-[#1CF59F] animate-spin" />
                </div>
              ) : (
                <>
                  <div className="mt-4 font-display text-4xl sm:text-5xl font-bold text-[#1CF59F] mint-text-glow">
                    + {(summary?.unclaimedSol ?? 0).toFixed(2)} SOL
                  </div>
                  <div className="mt-1 font-mono text-sm text-slate-400">
                    ($
                    {(summary?.unclaimedUsd ?? 0).toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                    )
                  </div>
                </>
              )}

              <button
                type="button"
                disabled={
                  claiming ||
                  (isVerified && (summary?.unclaimedSol ?? 0) <= 0)
                }
                onClick={() => void handleOneClickPayout()}
                className="mt-6 w-full py-3.5 rounded-xl bg-[#1CF59F] hover:bg-[#34FFAE] disabled:opacity-50 text-[#05120C] font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 mint-glow transition cursor-pointer"
              >
                {claiming ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending SOL Payout...
                  </>
                ) : !isVerified ? (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Verify Handle to Claim
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    ONE-CLICK PAYOUT
                  </>
                )}
              </button>

              {error && (
                <p className="mt-3 text-xs text-red-300 leading-relaxed">
                  {error}
                </p>
              )}

              {lastClaim && (
                <div className="mt-4 p-3 rounded-xl bg-[#1CF59F]/15 border border-[#1CF59F]/40 text-left text-xs text-[#1CF59F]">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Sent +{lastClaim.amountSol.toFixed(2)} SOL ($
                    {lastClaim.amountUsd.toLocaleString()})!
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-slate-300 truncate">
                    Tx: {lastClaim.txSignature}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-[#1CF59F]" />
                {activeWallet
                  ? `Wallet: ${activeWallet.slice(
                      0,
                      6
                    )}...${activeWallet.slice(-6)}`
                  : "Funds sent instantly to your connected wallet."}
              </span>
              {summary && summary.claimedSol > 0 && (
                <span className="font-mono text-[#1CF59F]">
                  Claimed: {summary.claimedSol.toFixed(2)} SOL
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Creator's Tokenized Viral Content Breakdown */}
        {summary && summary.tokens.length > 0 && (
          <div className="mt-10 viral-card rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="font-display text-lg font-bold text-white">
                Canonical 1-of-1 Coins Generating Fees for @{summary.handle}
              </h3>
              <SolanaLiveBadge />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {summary.tokens.map((t) => (
                <Link
                  key={t.id}
                  href={`/token/${t.id}`}
                  className="rounded-xl bg-[#070D11] border border-white/10 hover:border-[#1CF59F]/45 p-4 flex items-center justify-between gap-4 transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <PlatformIcon
                        platform={t.platform}
                        className="w-3.5 h-3.5 text-[#1CF59F]"
                      />
                      <span className="font-display font-bold text-white truncate">
                        {t.name}
                      </span>
                      <span className="font-mono text-xs text-[#1CF59F]">
                        ${t.ticker}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400 truncate">
                      {t.canonicalUrl}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono font-bold text-sm text-[#1CF59F]">
                      +{t.unclaimedCreatorFeesSol.toFixed(2)} SOL
                    </div>
                    <div className="text-[10px] text-slate-500 inline-flex items-center gap-1">
                      Unclaimed <ExternalLink className="w-2.5 h-2.5" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default function ClaimPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 flex justify-center">
          <Loader2 className="w-6 h-6 text-[#1CF59F] animate-spin" />
        </div>
      }
    >
      <ClaimPortalInner />
    </Suspense>
  );
}
