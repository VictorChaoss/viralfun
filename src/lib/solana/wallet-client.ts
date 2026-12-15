"use client";

import { Connection, Transaction } from "@solana/web3.js";

interface BrowserSolanaProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  publicKey?: { toBase58(): string };
  connect: () => Promise<{ publicKey: { toBase58(): string } }>;
  signTransaction: (tx: Transaction) => Promise<Transaction>;
  signAndSendTransaction?: (
    tx: Transaction
  ) => Promise<{ signature: string } | string>;
}

declare global {
  interface Window {
    solana?: BrowserSolanaProvider;
    phantom?: { solana?: BrowserSolanaProvider };
    solflare?: BrowserSolanaProvider;
  }
}

export function getBrowserSolanaWallet(): BrowserSolanaProvider | null {
  if (typeof window === "undefined") return null;
  return (
    window.phantom?.solana ||
    window.solana ||
    window.solflare ||
    null
  );
}

export async function connectBrowserSolanaWallet(): Promise<string> {
  const provider = getBrowserSolanaWallet();
  if (!provider) {
    throw new Error(
      "No Solana browser wallet detected. Install Phantom or Solflare (set to Devnet) to sign real on-chain Meteora DBC transactions."
    );
  }
  const resp = await provider.connect();
  return resp.publicKey.toBase58();
}

export async function signAndSendBase64Transaction(params: {
  transactionBase64: string;
  rpcUrl?: string;
}): Promise<string> {
  const provider = getBrowserSolanaWallet();
  if (!provider) {
    throw new Error("Solana wallet not connected.");
  }

  const rpc =
    params.rpcUrl ||
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL ||
    "https://api.devnet.solana.com";
  const connection = new Connection(rpc, "confirmed");

  const rawBytes = Uint8Array.from(atob(params.transactionBase64), (c) =>
    c.charCodeAt(0)
  );
  const tx = Transaction.from(rawBytes);

  if (provider.signAndSendTransaction) {
    const res = await provider.signAndSendTransaction(tx);
    const signature = typeof res === "string" ? res : res.signature;
    await connection.confirmTransaction(signature, "confirmed");
    return signature;
  }

  const signed = await provider.signTransaction(tx);
  const signature = await connection.sendRawTransaction(signed.serialize(), {
    skipPreflight: false,
    preflightCommitment: "confirmed",
  });
  await connection.confirmTransaction(signature, "confirmed");
  return signature;
}
