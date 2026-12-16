"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Loader2,
  Lock,
  Rocket,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import {
  connectBrowserSolanaWallet,
  signAndSendBase64Transaction,
} from "@/lib/solana/wallet-client";

const OFFICIAL_DEV_WALLET = "BvvZCiaKHXw3aDPTbK5KLVWd2M7oxezpMDwxDRu5d7Aj";

export default function LaunchOfficialPage() {
  const [wallet, setWallet] = useState<string | null>(null);
  const [name, setName] = useState("viralpay");
  const [ticker, setTicker] = useState("VIRALPAY");
  const [description, setDescription] = useState(
    "Official platform coin of viralpay.fun — the 1-of-1 canonical viral link launchpad on Solana."
  );
  const [initialBuySol, setInitialBuySol] = useState("0.5");
  const [imageUrl, setImageUrl] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    mintAddress: string;
    poolAddress: string;
    txSignature: string;
    tokenId: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleConnect = async () => {
    setError(null);
    try {
      const pubkey = await connectBrowserSolanaWallet();
      setWallet(pubkey);
      if (pubkey !== OFFICIAL_DEV_WALLET) {
        setError(
          `Wrong wallet connected (${pubkey.slice(0, 6)}...${pubkey.slice(
            -4
          )}). Switch Phantom to your Dev Wallet (${OFFICIAL_DEV_WALLET.slice(
            0,
            6
          )}...${OFFICIAL_DEV_WALLET.slice(-4)}).`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to connect wallet.");
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload-image", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Image upload failed.");
        return;
      }
      setImageUrl(data.imageUrl);
    } catch {
      setError("Network error uploading image.");
    } finally {
      setUploading(false);
    }
  };

  const handleDeploy = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLaunching(true);

    try {
      const payerPubkey = await connectBrowserSolanaWallet();
      setWallet(payerPubkey);

      if (payerPubkey !== OFFICIAL_DEV_WALLET) {
        setError(
          `Only your Dev Wallet (${OFFICIAL_DEV_WALLET}) can deploy the official $VIRALPAY coin.`
        );
        return;
      }

      if (!imageUrl) {
        setError("Please upload your $VIRALPAY coin picture first so Axiom & DexScreener show it.");
        return;
      }

      const buyAmt = parseFloat(initialBuySol) || 0;

      const buildRes = await fetch("/api/solana/build-official-launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payerPubkey,
          name,
          ticker,
          description,
          imageUrl,
          initialBuySol: buyAmt,
        }),
      });
      const built = await buildRes.json();
      if (!buildRes.ok) {
        setError(built.error || "Failed to build launch transaction.");
        return;
      }

      const txSignature = await signAndSendBase64Transaction({
        transactionBase64: built.transactionBase64,
        rpcUrl: built.rpcUrl,
      });

      const recRes = await fetch("/api/solana/record-official-launch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payerPubkey,
          name,
          ticker,
          description,
          imageUrl,
          initialBuySol: buyAmt,
          mintAddress: built.baseMint,
          poolAddress: built.poolAddress,
          launchTxSignature: txSignature,
          cluster: built.cluster,
        }),
      });
      const recorded = await recRes.json();
      if (!recRes.ok) {
        setError(recorded.error || "Launched on-chain, but failed to save to feed.");
      }

      setResult({
        mintAddress: built.baseMint,
        poolAddress: built.poolAddress,
        txSignature,
        tokenId: recorded?.token?.id || "",
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to deploy $VIRALPAY."
      );
    } finally {
      setLaunching(false);
    }
  };

  return (
    <main className="max-w-2xl mx-auto px-4 py-12">
      <div className="viral-card rounded-3xl p-6 sm:p-8 border border-[#1CF59F]/25">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#1CF59F] mb-2">
          <Lock className="w-3.5 h-3.5" />
          Dev-Wallet-Only Official Launch
        </div>
        <h1 className="font-display text-3xl font-bold text-white">
          Deploy Official <span className="text-[#1CF59F]">$VIRALPAY</span>
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Launches on Solana Mainnet Meteora DBC directly from your Dev Wallet (
          <span className="font-mono text-slate-200">
            {OFFICIAL_DEV_WALLET.slice(0, 6)}...{OFFICIAL_DEV_WALLET.slice(-4)}
          </span>
          ) with <strong className="text-white">100% of fees</strong> locked to
          Dev and <span className="text-[#1CF59F]">@ViralPaySol</span> +{" "}
          <span className="text-[#1CF59F]">viralpay.fun</span> embedded in
          on-chain metadata.
        </p>

        {result ? (
          <div className="mt-6 space-y-4 rounded-2xl bg-[#071410] border border-[#1CF59F]/40 p-5">
            <div className="flex items-center gap-2 text-[#1CF59F] font-bold text-lg">
              <CheckCircle2 className="w-5 h-5" />
              $VIRALPAY IS LIVE ON SOLANA MAINNET!
            </div>

            <div>
              <div className="text-xs text-slate-400 mb-1">
                Contract Address (CA) — copy and send this to wire into the site:
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3 py-2.5 rounded-xl bg-[#060B0F] border border-white/10 text-xs sm:text-sm font-mono text-[#1CF59F] break-all">
                  {result.mintAddress}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(result.mintAddress);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-[#1CF59F] text-[#05120C] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Copied" : "Copy CA"}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2 text-xs">
              {result.tokenId && (
                <Link
                  href={`/token/${result.tokenId}`}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold"
                >
                  View Coin Page →
                </Link>
              )}
              <a
                href={`https://explorer.solana.com/tx/${result.txSignature}`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-xl border border-white/15 text-slate-300 hover:text-white"
              >
                Solana Explorer ↗
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handleDeploy} className="mt-6 space-y-5">
            {/* Wallet Check */}
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#070D11] border border-white/10 p-4">
              <div>
                <div className="text-xs text-slate-400">Connected Wallet</div>
                <div className="text-sm font-mono text-white mt-0.5">
                  {wallet
                    ? `${wallet.slice(0, 8)}...${wallet.slice(-8)}`
                    : "Not connected"}
                </div>
              </div>
              <button
                type="button"
                onClick={handleConnect}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5 text-[#1CF59F]" />
                {wallet === OFFICIAL_DEV_WALLET
                  ? "Dev Wallet Ready ✓"
                  : "Connect Dev Wallet"}
              </button>
            </div>

            {/* Coin Image Upload */}
            <div className="rounded-2xl bg-[#070D11] border border-white/10 p-4">
              <div className="text-xs font-semibold text-slate-300 mb-2">
                $VIRALPAY Coin Picture (required for Axiom / DexScreener / Rick)
              </div>
              <div className="flex items-center gap-4">
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt="VIRALPAY"
                    className="w-16 h-16 rounded-2xl object-cover border border-[#1CF59F]/40"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-dashed border-white/20 flex items-center justify-center text-slate-500">
                    <ImagePlus className="w-6 h-6" />
                  </div>
                )}
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1CF59F]/15 hover:bg-[#1CF59F]/25 border border-[#1CF59F]/35 text-[#1CF59F] text-xs font-bold cursor-pointer">
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <ImagePlus className="w-4 h-4" />
                      {imageUrl ? "Change Picture" : "Upload Logo PNG/JPG"}
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Name & Ticker */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Token Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070D11] border border-white/10 text-sm text-white focus:outline-none focus:border-[#1CF59F]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Ticker
                </label>
                <input
                  type="text"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#070D11] border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#1CF59F]"
                  required
                />
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070D11] border border-white/10 text-sm text-white focus:outline-none focus:border-[#1CF59F]"
              />
            </div>

            {/* Initial Dev Buy */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Initial Dev Buy (SOL)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  value={initialBuySol}
                  onChange={(e) => setInitialBuySol(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#070D11] border border-white/10 text-sm font-mono text-white focus:outline-none focus:border-[#1CF59F]"
                />
                {["0.1", "0.5", "1"].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setInitialBuySol(amt)}
                    className="px-3 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-mono text-slate-200 cursor-pointer"
                  >
                    {amt} SOL
                  </button>
                ))}
              </div>
            </div>

            {/* Fee Lock Guarantee */}
            <div className="flex items-center gap-2.5 rounded-xl bg-[#071410] border border-[#1CF59F]/25 px-4 py-3 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-[#1CF59F] shrink-0" />
              <span>
                <strong className="text-white">100% Fees to Dev:</strong> 20%
                partner + 80% creator fees locked exclusively to{" "}
                <span className="font-mono text-[#1CF59F]">
                  {OFFICIAL_DEV_WALLET.slice(0, 6)}...
                  {OFFICIAL_DEV_WALLET.slice(-4)}
                </span>
                .
              </span>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={launching || uploading}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#1CF59F] hover:bg-[#34FFAE] disabled:opacity-50 text-[#05120C] font-bold text-sm transition shadow-[0_0_28px_rgba(28,245,159,0.35)] cursor-pointer"
            >
              {launching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Signing & Deploying on Solana Mainnet...
                </>
              ) : (
                <>
                  <Rocket className="w-4 h-4" />
                  Launch $VIRALPAY from Dev Wallet
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
