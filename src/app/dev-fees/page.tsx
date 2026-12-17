"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Wallet } from "lucide-react";
import {
  connectBrowserSolanaWallet,
  signAndSendBase64Transaction,
} from "@/lib/solana/wallet-client";

interface PoolFeeRow {
  label: string;
  pool: string;
  partnerSol: number;
  creatorSol: number;
}

export default function DevFeesPage() {
  const [pools, setPools] = useState<PoolFeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [claimingPool, setClaimingPool] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadFees = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/solana/dev-partner-fees", { cache: "no-store" });
      const data = await res.json();
      setPools(data.pools || []);
    } catch {
      setError("Failed to load on-chain fees.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFees();
  }, []);

  const claimPartner = async (poolAddress: string) => {
    setClaimingPool(poolAddress);
    setError(null);
    setMessage(null);
    try {
      const payerPubkey = await connectBrowserSolanaWallet();
      const res = await fetch("/api/solana/dev-partner-fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payerPubkey, poolAddress }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to build claim transaction.");
        return;
      }
      const sig = await signAndSendBase64Transaction({
        transactionBase64: data.transactionBase64,
        rpcUrl: data.rpcUrl,
      });
      setMessage(`Claimed ${data.amountSol.toFixed(6)} SOL! Tx: ${sig}`);
      await loadFees();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Claim failed.");
    } finally {
      setClaimingPool(null);
    }
  };

  return (
    <main className="max-w-2xl mx-auto px-4 py-12">
      <div className="viral-card rounded-3xl p-6 sm:p-8 border border-[#1CF59F]/25 space-y-5">
        <h1 className="font-display text-2xl font-bold text-white">
          Dev Partner Fee Claim (<span className="text-[#1CF59F]">BvvZ...d7Aj</span>)
        </h1>
        <p className="text-xs text-slate-400">
          Connect your Dev Wallet in Phantom and click Claim to withdraw the remaining 20% Meteora DBC partner fees directly to your wallet.
        </p>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading live on-chain fees...
          </div>
        ) : (
          <div className="space-y-3">
            {pools.map((p) => (
              <div
                key={p.pool}
                className="flex items-center justify-between gap-4 rounded-2xl bg-[#070D11] border border-white/10 p-4"
              >
                <div>
                  <div className="font-bold text-white text-sm">{p.label}</div>
                  <div className="text-[11px] font-mono text-slate-400">
                    {p.pool.slice(0, 8)}...{p.pool.slice(-8)}
                  </div>
                  <div className="text-xs font-mono text-[#1CF59F] mt-1">
                    Partner Fee Ready: {p.partnerSol.toFixed(6)} SOL
                  </div>
                </div>
                <button
                  type="button"
                  disabled={claimingPool === p.pool || p.partnerSol <= 0}
                  onClick={() => claimPartner(p.pool)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1CF59F] hover:bg-[#34FFAE] disabled:opacity-40 text-[#05120C] text-xs font-bold cursor-pointer"
                >
                  {claimingPool === p.pool ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wallet className="w-3.5 h-3.5" />
                  )}
                  Claim {p.partnerSol.toFixed(4)} SOL
                </button>
              </div>
            ))}
          </div>
        )}

        {message && (
          <div className="flex items-center gap-2 rounded-xl bg-[#071410] border border-[#1CF59F]/40 p-3 text-xs text-[#1CF59F] break-all">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}
      </div>
    </main>
  );
}
