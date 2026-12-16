#!/usr/bin/env node
/**
 * One-command Meteora Dynamic Bonding Curve (DBC) MAINNET bootstrap for viralpay.fun.
 *
 * Usage:
 *   SOLANA_MAINNET_RPC_URL="https://mainnet.helius-rpc.com/?api-key=..." \
 *   PARTNER_FEE_CLAIMER="<YOUR_DEV_WALLET_PUBKEY>" \
 *   node scripts/setup-meteora-mainnet.mjs
 */

import fs from "fs";
import path from "path";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { NATIVE_MINT } from "@solana/spl-token";
import {
  ActivationType,
  BaseFeeMode,
  CollectFeeMode,
  DYNAMIC_BONDING_CURVE_PROGRAM_ID,
  DynamicBondingCurveClient,
  MigrationFeeOption,
  MigrationOption,
  TokenAuthorityOption,
  TokenDecimal,
  TokenType,
  buildCurveWithMarketCap,
} from "@meteora-ag/dynamic-bonding-curve-sdk";

const RPC_URL = process.env.SOLANA_MAINNET_RPC_URL?.trim();
const PARTNER_WALLET = process.env.PARTNER_FEE_CLAIMER?.trim();
const DATA_DIR = path.join(process.cwd(), "data");
const KEYPAIR_PATH = path.join(DATA_DIR, "mainnet-authority.json");

function loadOrCreateAuthority() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(KEYPAIR_PATH)) {
    const secret = JSON.parse(fs.readFileSync(KEYPAIR_PATH, "utf8"));
    return Keypair.fromSecretKey(Uint8Array.from(secret));
  }
  const kp = Keypair.generate();
  fs.writeFileSync(KEYPAIR_PATH, JSON.stringify(Array.from(kp.secretKey)), "utf8");
  return kp;
}

async function main() {
  if (!RPC_URL) {
    console.error("❌ Set SOLANA_MAINNET_RPC_URL first.");
    process.exit(1);
  }
  if (!PARTNER_WALLET) {
    console.error("❌ Set PARTNER_FEE_CLAIMER=<YOUR_DEV_WALLET_SOLANA_ADDRESS> first.");
    process.exit(1);
  }

  const feeClaimerPubkey = new PublicKey(PARTNER_WALLET);
  const authority = loadOrCreateAuthority();
  const connection = new Connection(RPC_URL, "confirmed");

  console.log("\n🚀 viralpay.fun — Meteora DBC MAINNET Config Setup");
  console.log("   Program ID:", DYNAMIC_BONDING_CURVE_PROGRAM_ID.toBase58());
  console.log("   Partner Treasury (Your 20% Fees):", feeClaimerPubkey.toBase58());
  console.log("   Creator Authority (Gas/Claim Signer):", authority.publicKey.toBase58());

  const balance = await connection.getBalance(authority.publicKey);
  console.log(`💰 Authority Mainnet Balance: ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL`);

  if (balance < 0.03 * LAMPORTS_PER_SOL) {
    console.error("\n⚠️  Send ~0.05 real SOL to the Creator Authority address above, then re-run this script:");
    console.error("   Address:", authority.publicKey.toBase58());
    process.exit(1);
  }

  const client = new DynamicBondingCurveClient(connection, "confirmed");
  const configKeypair = Keypair.generate();

  const curveConfig = buildCurveWithMarketCap({
    token: {
      tokenType: TokenType.SPLToken,
      tokenBaseDecimal: TokenDecimal.NINE,
      tokenQuoteDecimal: TokenDecimal.NINE,
      tokenAuthorityOption: TokenAuthorityOption.Immutable,
      totalTokenSupply: 1_000_000_000,
      leftover: 0,
    },
    fee: {
      baseFeeParams: {
        baseFeeMode: BaseFeeMode.FeeSchedulerLinear,
        feeSchedulerParam: {
          startingFeeBps: 100, // 1.00% trading fee
          endingFeeBps: 100,
          numberOfPeriod: 0,
          totalDuration: 0,
        },
      },
      dynamicFeeEnabled: false,
      collectFeeMode: CollectFeeMode.QuoteToken, // Collect fees in SOL
      creatorTradingFeePercentage: 80, // 80% Original Creator / 20% viralpay Dev Wallet
      poolCreationFee: 0,
      enableFirstSwapWithMinFee: false,
    },
    migration: {
      migrationOption: MigrationOption.MET_DAMM_V2,
      migrationFeeOption: MigrationFeeOption.FixedBps100,
      migrationFee: {
        feePercentage: 0,
        creatorFeePercentage: 0,
      },
    },
    liquidityDistribution: {
      partnerPermanentLockedLiquidityPercentage: 50,
      partnerLiquidityPercentage: 0,
      creatorPermanentLockedLiquidityPercentage: 50,
      creatorLiquidityPercentage: 0,
    },
    lockedVesting: {
      totalLockedVestingAmount: 0,
      numberOfVestingPeriod: 0,
      cliffUnlockAmount: 0,
      totalVestingDuration: 0,
      cliffDurationFromMigrationTime: 0,
    },
    activationType: ActivationType.Timestamp,
    initialMarketCap: 30,
    migrationMarketCap: 400,
  });

  console.log("\n📦 Deploying Meteora DBC Partner Config on SOLANA MAINNET...");
  const tx = await client.partner.createConfig({
    ...curveConfig,
    config: configKeypair.publicKey,
    feeClaimer: feeClaimerPubkey,
    leftoverReceiver: feeClaimerPubkey,
    quoteMint: NATIVE_MINT,
    payer: authority.publicKey,
  });

  const sig = await sendAndConfirmTransaction(
    connection,
    tx,
    [authority, configKeypair],
    { commitment: "confirmed" }
  );

  console.log("\n✅ Meteora DBC Partner Config LIVE ON SOLANA MAINNET!");
  console.log("   Config Pubkey:", configKeypair.publicKey.toBase58());
  console.log("   Explorer:", `https://explorer.solana.com/tx/${sig}`);
  console.log("\n📋 Mainnet Env Vars:");
  console.log(`SOLANA_RPC_URL=${RPC_URL}`);
  console.log(`NEXT_PUBLIC_SOLANA_RPC_URL=${RPC_URL}`);
  console.log(`NEXT_PUBLIC_SOLANA_CLUSTER=mainnet-beta`);
  console.log(`NEXT_PUBLIC_LAUNCHPAD_ADAPTER=meteora-dbc`);
  console.log(`METEORA_DBC_CONFIG_PUBKEY=${configKeypair.publicKey.toBase58()}`);
  console.log(`VIRAL_CREATOR_AUTHORITY_SECRET=${JSON.stringify(Array.from(authority.secretKey))}\n`);
}

main().catch((err) => {
  console.error("Mainnet setup failed:", err);
  process.exit(1);
});
