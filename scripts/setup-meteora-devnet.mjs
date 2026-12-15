#!/usr/bin/env node
/**
 * One-command Meteora Dynamic Bonding Curve (DBC) Devnet bootstrap for viral.fun.
 *
 * What it does:
 * 1. Creates (or loads) a Devnet partner/creator authority keypair in data/devnet-authority.json
 * 2. Checks Devnet SOL balance (and attempts an airdrop if < 0.05 SOL)
 * 3. Deploys viral.fun's Partner Config on Meteora DBC Devnet (dbcij3LWUppWqq96dh6gJWwBifmcGfLSB5D4DuSMaqN)
 * 4. Writes the ready-to-use .env.local snippet so real Devnet launches work immediately!
 */

import fs from "fs";
import path from "path";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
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

const RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.devnet.solana.com";
const DATA_DIR = path.join(process.cwd(), "data");
const KEYPAIR_PATH = path.join(DATA_DIR, "devnet-authority.json");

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
  console.log("\n🚀 viral.fun — Meteora DBC Devnet Config Setup");
  console.log("   RPC:", RPC_URL);
  console.log("   Program ID:", DYNAMIC_BONDING_CURVE_PROGRAM_ID.toBase58());

  const connection = new Connection(RPC_URL, "confirmed");
  const authority = loadOrCreateAuthority();
  console.log("\n🔑 Authority Pubkey:", authority.publicKey.toBase58());

  let balance = await connection.getBalance(authority.publicKey);
  console.log(`💰 Current Devnet Balance: ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL`);

  if (balance < 0.05 * LAMPORTS_PER_SOL) {
    console.log("💧 Requesting 1 SOL Devnet airdrop...");
    try {
      const sig = await connection.requestAirdrop(
        authority.publicKey,
        1 * LAMPORTS_PER_SOL
      );
      await connection.confirmTransaction(sig, "confirmed");
      balance = await connection.getBalance(authority.publicKey);
      console.log(`✅ Airdrop confirmed! Balance: ${(balance / LAMPORTS_PER_SOL).toFixed(4)} SOL`);
    } catch (err) {
      console.error(
        "\n⚠️  Devnet faucet rate-limited this IP. Fund this address with ~0.1 Devnet SOL at https://faucet.solana.com and re-run `npm run setup:devnet`:"
      );
      console.error("   Address:", authority.publicKey.toBase58());
      process.exit(1);
    }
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
          startingFeeBps: 100,
          endingFeeBps: 100,
          numberOfPeriod: 0,
          totalDuration: 0,
        },
      },
      dynamicFeeEnabled: false,
      collectFeeMode: CollectFeeMode.QuoteToken,
      creatorTradingFeePercentage: 80,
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

  console.log("\n📦 Deploying Meteora DBC Partner Config on Solana Devnet...");
  const tx = await client.partner.createConfig({
    ...curveConfig,
    config: configKeypair.publicKey,
    feeClaimer: authority.publicKey,
    leftoverReceiver: authority.publicKey,
    quoteMint: NATIVE_MINT,
    payer: authority.publicKey,
  });

  const sig = await sendAndConfirmTransaction(
    connection,
    tx,
    [authority, configKeypair],
    { commitment: "confirmed" }
  );

  console.log("\n✅ Meteora DBC Partner Config LIVE on Solana Devnet!");
  console.log("   Config Pubkey:", configKeypair.publicKey.toBase58());
  console.log(
    "   Explorer:",
    `https://explorer.solana.com/tx/${sig}?cluster=devnet`
  );

  console.log("\n📋 Add these lines to your .env.local:\n");
  console.log(`NEXT_PUBLIC_SOLANA_RPC_URL=${RPC_URL}`);
  console.log(`NEXT_PUBLIC_SOLANA_CLUSTER=devnet`);
  console.log(`NEXT_PUBLIC_LAUNCHPAD_ADAPTER=meteora-dbc`);
  console.log(`METEORA_DBC_CONFIG_PUBKEY=${configKeypair.publicKey.toBase58()}`);
  console.log(
    `VIRAL_CREATOR_AUTHORITY_SECRET=${JSON.stringify(
      Array.from(authority.secretKey)
    )}\n`
  );
}

main().catch((err) => {
  console.error("Setup failed:", err);
  process.exit(1);
});
