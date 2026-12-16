#!/usr/bin/env node
/**
 * Claims accrued Meteora DBC 80% creator trading fees for a given pool
 * directly into your viralpay Dev Wallet (BvvZCiaKHXw3aDPTbK5KLVWd2M7oxezpMDwxDRu5d7Aj).
 *
 * Use for:
 *   1. Claiming 80% creator fees on your official $VIRALPAY coin (paired with your 20% partner fees = 100%).
 *   2. Sweeping unclaimed creator fees from obsolete / abandoned coins.
 *
 * Usage:
 *   node scripts/claim-creator-fees-to-dev.mjs <POOL_ADDRESS> [RECEIVER_PUBKEY]
 */

import fs from "fs";
import path from "path";
import BN from "bn.js";
import {
  Connection,
  Keypair,
  PublicKey,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { DynamicBondingCurveClient } from "@meteora-ag/dynamic-bonding-curve-sdk";

const DEFAULT_DEV_WALLET = "BvvZCiaKHXw3aDPTbK5KLVWd2M7oxezpMDwxDRu5d7Aj";
const DEFAULT_RPC =
  process.env.SOLANA_RPC_URL?.trim() ||
  "https://mainnet.helius-rpc.com/?api-key=fabe7b5d-8883-4d96-a8d2-0da4056d3f64";

async function main() {
  const poolAddress = process.argv[2]?.trim();
  const receiverAddress = (process.argv[3] || DEFAULT_DEV_WALLET).trim();

  if (!poolAddress) {
    console.error("Usage: node scripts/claim-creator-fees-to-dev.mjs <POOL_ADDRESS> [RECEIVER_PUBKEY]");
    process.exit(1);
  }

  const keypairPath = path.join(process.cwd(), "data", "mainnet-authority.json");
  if (!fs.existsSync(keypairPath)) {
    console.error("Missing data/mainnet-authority.json");
    process.exit(1);
  }

  const secret = JSON.parse(fs.readFileSync(keypairPath, "utf8"));
  const authority = Keypair.fromSecretKey(Uint8Array.from(secret));
  const connection = new Connection(DEFAULT_RPC, "confirmed");
  const client = new DynamicBondingCurveClient(connection, "confirmed");

  const poolPubkey = new PublicKey(poolAddress);
  const receiverPubkey = new PublicKey(receiverAddress);

  const metrics = await client.state.getPoolFeeMetrics(poolPubkey);
  const quoteFeeLamports = metrics.current.creatorQuoteFee;
  const quoteFeeSol = Number(quoteFeeLamports.toString()) / 1e9;

  console.log(`\nPool:     ${poolPubkey.toBase58()}`);
  console.log(`Receiver: ${receiverPubkey.toBase58()}`);
  console.log(`Accrued 80% Creator Fee: ${quoteFeeSol.toFixed(6)} SOL`);

  if (quoteFeeLamports.isZero()) {
    console.log("No accrued creator fees to claim yet.");
    return;
  }

  const tx = await client.creator.claimCreatorTradingFee({
    creator: authority.publicKey,
    payer: authority.publicKey,
    pool: poolPubkey,
    maxBaseAmount: new BN(0),
    maxQuoteAmount: quoteFeeLamports,
    receiver: receiverPubkey,
  });

  const sig = await sendAndConfirmTransaction(connection, tx, [authority], {
    commitment: "confirmed",
  });

  console.log(`\n✅ Claimed ${quoteFeeSol.toFixed(6)} SOL straight to ${receiverPubkey.toBase58()}`);
  console.log(`   Explorer: https://explorer.solana.com/tx/${sig}\n`);
}

main().catch((err) => {
  console.error("Claim failed:", err);
  process.exit(1);
});
