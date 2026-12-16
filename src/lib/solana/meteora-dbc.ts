import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  Transaction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";
import { NATIVE_MINT } from "@solana/spl-token";
import BN from "bn.js";
import {
  ActivationType,
  BaseFeeMode,
  CollectFeeMode,
  DYNAMIC_BONDING_CURVE_PROGRAM_ID,
  DynamicBondingCurveClient,
  MigrationFeeOption,
  MigrationOption,
  SwapMode,
  TokenAuthorityOption,
  TokenDecimal,
  TokenType,
  U64_MAX,
  buildCurveWithMarketCap,
  deriveDbcPoolAddress,
  type ConfigParameters,
} from "@meteora-ag/dynamic-bonding-curve-sdk";

export function getSolanaRpcUrl(): string {
  return (
    process.env.SOLANA_RPC_URL?.trim() ||
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL?.trim() ||
    "https://devnet.rpcpool.com"
  );
}

export const SOLANA_RPC_URL = getSolanaRpcUrl();

export const SOLANA_CLUSTER = (process.env.NEXT_PUBLIC_SOLANA_CLUSTER ||
  "devnet") as "devnet" | "mainnet-beta";

export const METEORA_DBC_PROGRAM_ID = DYNAMIC_BONDING_CURVE_PROGRAM_ID.toBase58();

export function getSolanaConnection(): Connection {
  return new Connection(getSolanaRpcUrl(), "confirmed");
}

export function getDbcClient(connection?: Connection): DynamicBondingCurveClient {
  return new DynamicBondingCurveClient(
    connection ?? getSolanaConnection(),
    "confirmed"
  );
}

export function getMeteoraConfigPubkey(): PublicKey | null {
  const raw = process.env.METEORA_DBC_CONFIG_PUBKEY?.trim();
  if (!raw) return null;
  try {
    return new PublicKey(raw);
  } catch {
    return null;
  }
}

export function getCreatorAuthorityKeypair(): Keypair | null {
  const raw = process.env.VIRAL_CREATOR_AUTHORITY_SECRET?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as number[];
    return Keypair.fromSecretKey(Uint8Array.from(parsed));
  } catch {
    return null;
  }
}

export function isMeteoraDbcEnabled(): boolean {
  return (
    process.env.NEXT_PUBLIC_LAUNCHPAD_ADAPTER === "meteora-dbc" &&
    getMeteoraConfigPubkey() !== null
  );
}

/**
 * Standard viral.fun bonding curve parameters for Meteora DBC:
 * - 1,000,000,000 SPL tokens (9 decimals, immutable authority)
 * - Starts at 30 SOL market cap, graduates at 400 SOL market cap to Meteora DAMM v2
 * - 1.00% (100 bps) trading fee collected in native SOL
 * - 80% of net trading fees -> Verified Original Creator vault
 * - 20% of net trading fees -> viral.fun partner treasury
 */
export function buildViralFunCurveConfig(): ConfigParameters {
  return buildCurveWithMarketCap({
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
          startingFeeBps: 100, // 1.00%
          endingFeeBps: 100,
          numberOfPeriod: 0,
          totalDuration: 0,
        },
      },
      dynamicFeeEnabled: false,
      collectFeeMode: CollectFeeMode.QuoteToken, // Collect all creator fees in SOL
      creatorTradingFeePercentage: 80, // 80% to original creator, 20% to viral.fun partner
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
}

export async function buildDevnetLaunchTransaction(params: {
  payerPubkey: string;
  name: string;
  symbol: string;
  metadataUri: string;
  initialBuySol?: number;
}): Promise<{
  transactionBase64: string;
  baseMint: string;
  poolAddress: string;
  configAddress: string;
  blockhash: string;
  lastValidBlockHeight: number;
}> {
  const configPubkey = getMeteoraConfigPubkey();
  if (!configPubkey) {
    throw new Error(
      "METEORA_DBC_CONFIG_PUBKEY is not configured. Run `npm run setup:devnet` first."
    );
  }

  const connection = getSolanaConnection();
  const client = getDbcClient(connection);
  const payer = new PublicKey(params.payerPubkey);
  const baseMintKeypair = Keypair.generate();
  const authority = getCreatorAuthorityKeypair();
  const poolCreator = authority ? authority.publicKey : payer;

  const poolAddress = deriveDbcPoolAddress(
    NATIVE_MINT,
    baseMintKeypair.publicKey,
    configPubkey
  );

  let tx: Transaction;
  const firstBuySol = Number(params.initialBuySol ?? 0);

  if (firstBuySol > 0) {
    const buyLamports = new BN(Math.round(firstBuySol * LAMPORTS_PER_SOL));
    const txBundle = await client.creator.createPoolWithFirstBuy({
      createPoolParam: {
        name: params.name.slice(0, 32),
        symbol: params.symbol.slice(0, 10).toUpperCase(),
        uri: params.metadataUri,
        payer,
        poolCreator,
        config: configPubkey,
        baseMint: baseMintKeypair.publicKey,
      },
      firstBuyParam: {
        buyer: payer,
        buyAmount: buyLamports,
        minimumAmountOut: new BN(1),
        referralTokenAccount: null,
      },
    });
    tx = txBundle;
  } else {
    tx = await client.creator.createPool({
      name: params.name.slice(0, 32),
      symbol: params.symbol.slice(0, 10).toUpperCase(),
      uri: params.metadataUri,
      payer,
      poolCreator,
      config: configPubkey,
      baseMint: baseMintKeypair.publicKey,
    });
  }

  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash;
  tx.feePayer = payer;

  // Partially sign with the freshly generated SPL mint keypair
  tx.partialSign(baseMintKeypair);
  // If viral.fun manages the creator fee authority, partially sign so it can route fees on claim
  if (authority && !authority.publicKey.equals(payer)) {
    tx.partialSign(authority);
  }

  return {
    transactionBase64: tx
      .serialize({ requireAllSignatures: false })
      .toString("base64"),
    baseMint: baseMintKeypair.publicKey.toBase58(),
    poolAddress: poolAddress.toBase58(),
    configAddress: configPubkey.toBase58(),
    blockhash,
    lastValidBlockHeight,
  };
}

export async function buildDevnetSwapTransaction(params: {
  ownerPubkey: string;
  poolAddress: string;
  side: "buy" | "sell";
  amount: number; // SOL for buy, whole tokens for sell
  slippageBps?: number;
}): Promise<{
  transactionBase64: string;
  estimatedOut: string;
  minimumAmountOut: string;
  blockhash: string;
  lastValidBlockHeight: number;
}> {
  const connection = getSolanaConnection();
  const client = getDbcClient(connection);
  const owner = new PublicKey(params.ownerPubkey);
  const pool = new PublicKey(params.poolAddress);

  const virtualPool = await client.state.getPool(pool);
  if (!virtualPool) {
    throw new Error("On-chain Meteora DBC pool not found on Devnet.");
  }
  const poolConfig = await client.state.getPoolConfig(
    virtualPool.poolState.config
  );
  if (!poolConfig) {
    throw new Error("Pool config account not found on Devnet.");
  }

  const swapBaseForQuote = params.side === "sell";
  const amountIn = new BN(Math.round(params.amount * LAMPORTS_PER_SOL));
  const currentPoint = new BN(Math.floor(Date.now() / 1000));
  const slippageBps = params.slippageBps ?? 200; // 2% default slippage on volatile curves

  const quote = client.pool.swapQuote2({
    virtualPool,
    config: poolConfig,
    swapBaseForQuote,
    hasReferral: false,
    eligibleForFirstSwapWithMinFee: false,
    currentPoint,
    swapMode: SwapMode.ExactIn,
    amountIn,
    slippageBps,
  });

  const tx = await client.pool.swap2({
    owner,
    payer: owner,
    pool,
    swapBaseForQuote,
    swapMode: SwapMode.ExactIn,
    amountIn,
    minimumAmountOut: quote.minimumAmountOut,
    referralTokenAccount: null,
  });

  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash;
  tx.feePayer = owner;

  return {
    transactionBase64: tx
      .serialize({ requireAllSignatures: false })
      .toString("base64"),
    estimatedOut:
      ("outputAmount" in quote && quote.outputAmount
        ? quote.outputAmount.toString()
        : quote.minimumAmountOut.toString()),
    minimumAmountOut: quote.minimumAmountOut.toString(),
    blockhash,
    lastValidBlockHeight,
  };
}

export async function buildDevnetClaimFeesTransaction(params: {
  poolAddress: string;
  receiverPubkey: string;
  payerPubkey?: string;
}): Promise<{
  transactionBase64: string;
  blockhash: string;
  lastValidBlockHeight: number;
}> {
  const connection = getSolanaConnection();
  const client = getDbcClient(connection);
  const pool = new PublicKey(params.poolAddress);
  const receiver = new PublicKey(params.receiverPubkey);
  const authority = getCreatorAuthorityKeypair();
  const creator = authority ? authority.publicKey : receiver;
  const payer = params.payerPubkey
    ? new PublicKey(params.payerPubkey)
    : creator;

  const tx = await client.creator.claimCreatorTradingFeeToReceiver({
    creator,
    payer,
    pool,
    receiver,
    maxBaseAmount: new BN(0),
    maxQuoteAmount: U64_MAX,
  });

  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash("confirmed");
  tx.recentBlockhash = blockhash;
  tx.feePayer = payer;

  if (authority) {
    tx.partialSign(authority);
  }

  return {
    transactionBase64: tx
      .serialize({ requireAllSignatures: false })
      .toString("base64"),
    blockhash,
    lastValidBlockHeight,
  };
}

/**
 * Executes a real on-chain Meteora DBC creator fee payout directly to the verified
 * creator's Solana wallet, signed & gas-sponsored by viralpay's creator authority.
 */
export async function executeOnChainCreatorFeePayout(params: {
  poolAddress: string;
  receiverPubkey: string;
}): Promise<{ txSignature: string }> {
  const authority = getCreatorAuthorityKeypair();
  if (!authority) {
    throw new Error(
      "VIRAL_CREATOR_AUTHORITY_SECRET is not configured on the server."
    );
  }
  const connection = getSolanaConnection();
  const client = getDbcClient(connection);
  const pool = new PublicKey(params.poolAddress);
  const receiver = new PublicKey(params.receiverPubkey);

  const tx = await client.creator.claimCreatorTradingFeeToReceiver({
    creator: authority.publicKey,
    payer: authority.publicKey,
    pool,
    receiver,
    maxBaseAmount: new BN(0),
    maxQuoteAmount: U64_MAX,
  });

  const txSignature = await sendAndConfirmTransaction(
    connection,
    tx,
    [authority],
    { commitment: "confirmed" }
  );

  return { txSignature };
}

export function getExplorerUrl(
  kind: "tx" | "address",
  value: string
): string {
  const suffix = SOLANA_CLUSTER === "devnet" ? "?cluster=devnet" : "";
  return `https://explorer.solana.com/${kind}/${value}${suffix}`;
}
