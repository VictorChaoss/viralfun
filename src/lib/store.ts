import {
  GRADUATION_SOL,
  INITIAL_VIRTUAL_SOL,
  INITIAL_VIRTUAL_TOKENS,
  SOL_PRICE_USD,
  getMarketCapUsd,
  getSpotPriceSol,
  quoteBuy,
  quoteSell,
} from "./bonding-curve";
import { solanaAdapter } from "./solana/adapter";
import type {
  CreatorClaimRecord,
  Platform,
  PricePoint,
  TradeRecord,
  ViralToken,
} from "./types";

function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const readKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const writeKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return { url, readKey, writeKey };
}

function sbHeaders(key: string, prefer?: string): Record<string, string> {
  const h: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
  if (prefer) h.Prefer = prefer;
  return h;
}

interface DbTokenRow {
  id: string;
  name: string;
  ticker: string;
  platform: Platform;
  canonical_url: string;
  url_hash: string;
  mint_address: string;
  image_url: string | null;
  pool_address: string | null;
  on_chain: boolean;
  cluster: "devnet" | "mainnet-beta" | "simulated";
  launch_tx_signature: string | null;
  creator_handle: string;
  creator_display: string;
  creator_verified: boolean;
  title: string;
  description: string;
  metrics_label: string;
  stats: ViralToken["stats"];
  virtual_sol_reserves: number;
  virtual_token_reserves: number;
  real_sol_reserves: number;
  graduation_sol: number;
  graduated: boolean;
  price_sol: number;
  market_cap_usd: number;
  volume_24h_sol: number;
  change_24h_pct: number;
  holders: number;
  total_creator_fees_sol: number;
  claimed_creator_fees_sol: number;
  unclaimed_creator_fees_sol: number;
  launched_by: string;
  launched_at: number;
  price_history: PricePoint[];
}

interface DbTradeRow {
  id: string;
  token_id: string;
  side: "buy" | "sell";
  trader: string;
  sol_amount: number;
  token_amount: number;
  price_sol: number;
  creator_fee_sol: number;
  tx_signature: string;
  timestamp: number;
}

interface DbClaimRow {
  id: string;
  platform: Platform;
  creator_handle: string;
  wallet_address: string;
  amount_sol: number;
  amount_usd: number;
  token_ids: string[];
  tx_signature: string;
  claimed_at: number;
}

function mapTokenRow(row: DbTokenRow): ViralToken {
  return {
    id: row.id,
    name: row.name,
    ticker: row.ticker,
    platform: row.platform,
    canonicalUrl: row.canonical_url,
    urlHash: row.url_hash,
    mintAddress: row.mint_address,
    imageUrl: row.image_url ?? undefined,
    poolAddress: row.pool_address ?? undefined,
    onChain: Boolean(row.on_chain),
    cluster: row.cluster || "devnet",
    launchTxSignature: row.launch_tx_signature ?? undefined,
    creatorHandle: row.creator_handle,
    creatorDisplay: row.creator_display,
    creatorVerified: Boolean(row.creator_verified),
    title: row.title,
    description: row.description || "",
    metricsLabel: row.metrics_label || "",
    stats: row.stats || { viralVelocity: 50 },
    virtualSolReserves: Number(row.virtual_sol_reserves),
    virtualTokenReserves: Number(row.virtual_token_reserves),
    realSolReserves: Number(row.real_sol_reserves),
    graduationSol: Number(row.graduation_sol),
    graduated: Boolean(row.graduated),
    priceSol: Number(row.price_sol),
    marketCapUsd: Number(row.market_cap_usd),
    volume24hSol: Number(row.volume_24h_sol),
    change24hPct: Number(row.change_24h_pct),
    holders: Number(row.holders),
    totalCreatorFeesSol: Number(row.total_creator_fees_sol),
    claimedCreatorFeesSol: Number(row.claimed_creator_fees_sol),
    unclaimedCreatorFeesSol: Number(row.unclaimed_creator_fees_sol),
    launchedBy: row.launched_by,
    launchedAt: Number(row.launched_at),
    priceHistory: Array.isArray(row.price_history) ? row.price_history : [],
  };
}

function toDbTokenRow(token: ViralToken): DbTokenRow {
  return {
    id: token.id,
    name: token.name,
    ticker: token.ticker,
    platform: token.platform,
    canonical_url: token.canonicalUrl,
    url_hash: token.urlHash,
    mint_address: token.mintAddress,
    image_url: token.imageUrl ?? null,
    pool_address: token.poolAddress ?? null,
    on_chain: Boolean(token.onChain),
    cluster: token.cluster ?? "devnet",
    launch_tx_signature: token.launchTxSignature ?? null,
    creator_handle: token.creatorHandle,
    creator_display: token.creatorDisplay,
    creator_verified: token.creatorVerified,
    title: token.title,
    description: token.description,
    metrics_label: token.metricsLabel,
    stats: token.stats,
    virtual_sol_reserves: token.virtualSolReserves,
    virtual_token_reserves: token.virtualTokenReserves,
    real_sol_reserves: token.realSolReserves,
    graduation_sol: token.graduationSol,
    graduated: token.graduated,
    price_sol: token.priceSol,
    market_cap_usd: token.marketCapUsd,
    volume_24h_sol: token.volume24hSol,
    change_24h_pct: token.change24hPct,
    holders: token.holders,
    total_creator_fees_sol: token.totalCreatorFeesSol,
    claimed_creator_fees_sol: token.claimedCreatorFeesSol,
    unclaimed_creator_fees_sol: token.unclaimedCreatorFeesSol,
    launched_by: token.launchedBy,
    launched_at: token.launchedAt,
    price_history: token.priceHistory,
  };
}

function mapTradeRow(row: DbTradeRow): TradeRecord {
  return {
    id: row.id,
    tokenId: row.token_id,
    side: row.side,
    trader: row.trader,
    solAmount: Number(row.sol_amount),
    tokenAmount: Number(row.token_amount),
    priceSol: Number(row.price_sol),
    creatorFeeSol: Number(row.creator_fee_sol),
    txSignature: row.tx_signature,
    timestamp: Number(row.timestamp),
  };
}

function mapClaimRow(row: DbClaimRow): CreatorClaimRecord {
  return {
    id: row.id,
    platform: row.platform,
    creatorHandle: row.creator_handle,
    walletAddress: row.wallet_address,
    amountSol: Number(row.amount_sol),
    amountUsd: Number(row.amount_usd),
    tokenIds: row.token_ids || [],
    txSignature: row.tx_signature,
    claimedAt: Number(row.claimed_at),
  };
}

function assertWriteConfig() {
  const { url, writeKey } = getSupabaseConfig();
  if (!url || !writeKey) {
    throw new Error(
      "Database write key not configured: add SUPABASE_SERVICE_ROLE_KEY to .env.local / Netlify."
    );
  }
  return { url, writeKey };
}

export async function listTokens(opts?: {
  platform?: Platform | "all";
  sort?: "velocity" | "fees" | "mcap" | "newest";
  query?: string;
}): Promise<{
  tokens: ViralToken[];
  stats: {
    totalTokens: number;
    totalCreatorFeesSol: number;
    totalVolumeSol: number;
    vampsBlocked: number;
  };
}> {
  const { url, readKey } = getSupabaseConfig();
  if (!url || !readKey) {
    return {
      tokens: [],
      stats: {
        totalTokens: 0,
        totalCreatorFeesSol: 0,
        totalVolumeSol: 0,
        vampsBlocked: 0,
      },
    };
  }

  const res = await fetch(
    `${url}/rest/v1/viral_tokens?select=*&order=launched_at.desc`,
    {
      headers: sbHeaders(readKey),
      cache: "no-store",
    }
  );
  if (!res.ok) {
    return {
      tokens: [],
      stats: {
        totalTokens: 0,
        totalCreatorFeesSol: 0,
        totalVolumeSol: 0,
        vampsBlocked: 0,
      },
    };
  }

  const rows = (await res.json()) as DbTokenRow[];
  const allTokens = rows.map(mapTokenRow);

  const totalCreatorFeesSol = allTokens.reduce(
    (sum, t) => sum + t.totalCreatorFeesSol,
    0
  );
  const totalVolumeSol = allTokens.reduce((sum, t) => sum + t.volume24hSol, 0);

  let filtered = [...allTokens];
  if (opts?.platform && opts.platform !== "all") {
    filtered = filtered.filter((t) => t.platform === opts.platform);
  }
  if (opts?.query) {
    const q = opts.query.toLowerCase();
    filtered = filtered.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.ticker.toLowerCase().includes(q) ||
        t.creatorHandle.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.canonicalUrl.toLowerCase().includes(q)
    );
  }

  switch (opts?.sort) {
    case "fees":
      filtered.sort((a, b) => b.totalCreatorFeesSol - a.totalCreatorFeesSol);
      break;
    case "mcap":
      filtered.sort((a, b) => b.marketCapUsd - a.marketCapUsd);
      break;
    case "velocity":
      filtered.sort(
        (a, b) => (b.stats?.viralVelocity ?? 0) - (a.stats?.viralVelocity ?? 0)
      );
      break;
    case "newest":
    default:
      filtered.sort((a, b) => b.launchedAt - a.launchedAt);
      break;
  }

  return {
    tokens: filtered,
    stats: {
      totalTokens: allTokens.length,
      totalCreatorFeesSol: Number(totalCreatorFeesSol.toFixed(4)),
      totalVolumeSol: Number(totalVolumeSol.toFixed(3)),
      vampsBlocked: allTokens.length,
    },
  };
}

export async function findTokenByUrlHash(
  urlHash: string
): Promise<ViralToken | undefined> {
  const { url, readKey } = getSupabaseConfig();
  if (!url || !readKey) return undefined;

  const res = await fetch(
    `${url}/rest/v1/viral_tokens?url_hash=eq.${encodeURIComponent(
      urlHash
    )}&select=*&limit=1`,
    {
      headers: sbHeaders(readKey),
      cache: "no-store",
    }
  );
  if (!res.ok) return undefined;
  const rows = (await res.json()) as DbTokenRow[];
  return rows[0] ? mapTokenRow(rows[0]) : undefined;
}

export async function getTokenWithTrades(id: string): Promise<{
  token: ViralToken | null;
  trades: TradeRecord[];
}> {
  const { url, readKey } = getSupabaseConfig();
  if (!url || !readKey) return { token: null, trades: [] };

  const tokenRes = await fetch(
    `${url}/rest/v1/viral_tokens?or=(id.eq.${encodeURIComponent(
      id
    )},mint_address.eq.${encodeURIComponent(id)})&select=*&limit=1`,
    {
      headers: sbHeaders(readKey),
      cache: "no-store",
    }
  );
  if (!tokenRes.ok) return { token: null, trades: [] };
  const tokenRows = (await tokenRes.json()) as DbTokenRow[];
  if (!tokenRows[0]) return { token: null, trades: [] };
  const token = mapTokenRow(tokenRows[0]);

  const tradesRes = await fetch(
    `${url}/rest/v1/viral_trades?token_id=eq.${encodeURIComponent(
      token.id
    )}&select=*&order=timestamp.desc&limit=30`,
    {
      headers: sbHeaders(readKey),
      cache: "no-store",
    }
  );
  const tradeRows = tradesRes.ok
    ? ((await tradesRes.json()) as DbTradeRow[])
    : [];

  return { token, trades: tradeRows.map(mapTradeRow) };
}

export async function createCanonicalToken(input: {
  name: string;
  ticker: string;
  platform: Platform;
  canonicalUrl: string;
  urlHash: string;
  creatorHandle: string;
  creatorDisplay: string;
  title: string;
  description: string;
  metricsLabel: string;
  stats: ViralToken["stats"];
  initialBuySol?: number;
  launchedBy?: string;
  imageUrl?: string;
  mintAddress?: string;
  poolAddress?: string;
  onChain?: boolean;
  cluster?: "devnet" | "mainnet-beta" | "simulated";
  launchTxSignature?: string;
}): Promise<{ token: ViralToken; txSignature: string }> {
  const { url, writeKey } = assertWriteConfig();

  const existing = await findTokenByUrlHash(input.urlHash);
  if (existing) {
    throw new Error(
      `VAMP BLOCKED: A canonical 1-of-1 token ($${existing.ticker}) already exists for this URL.`
    );
  }

  let virtualSolReserves = INITIAL_VIRTUAL_SOL;
  let virtualTokenReserves = INITIAL_VIRTUAL_TOKENS;
  let realSolReserves = 0;
  let totalCreatorFeesSol = 0;
  let volume24hSol = 0;
  const holders = 1;

  const initialBuy = Math.max(0, Number(input.initialBuySol ?? 0));
  const slugBase =
    input.ticker.toLowerCase().replace(/[^a-z0-9]/g, "") || "viral";
  const id = `${slugBase}-${Date.now().toString(36).slice(-5)}`;
  const mintAddress =
    input.mintAddress || solanaAdapter.deriveCanonicalMint(input.urlHash);
  const txSignature =
    input.launchTxSignature || solanaAdapter.generateTxSignature(`launch-${id}`);

  let firstTrade: DbTradeRow | null = null;
  if (initialBuy > 0) {
    const quote = quoteBuy(
      {
        virtualSolReserves,
        virtualTokenReserves,
        realSolReserves,
        graduationSol: GRADUATION_SOL,
      },
      initialBuy
    );
    virtualSolReserves = quote.newVirtualSolReserves;
    virtualTokenReserves = quote.newVirtualTokenReserves;
    realSolReserves = quote.newRealSolReserves;
    totalCreatorFeesSol = Number(quote.creatorFeeSol.toFixed(6));
    volume24hSol = initialBuy;

    firstTrade = {
      id: `tr-${Date.now().toString(36)}`,
      token_id: id,
      side: "buy",
      trader: input.launchedBy || "FirstMover",
      sol_amount: initialBuy,
      token_amount: Math.round(quote.tokenAmount),
      price_sol: quote.newPriceSol,
      creator_fee_sol: quote.creatorFeeSol,
      tx_signature: txSignature,
      timestamp: Date.now(),
    };
  }

  const priceSol = getSpotPriceSol({ virtualSolReserves, virtualTokenReserves });
  const marketCapUsd = getMarketCapUsd({
    virtualSolReserves,
    virtualTokenReserves,
  });

  const token: ViralToken = {
    id,
    name: input.name.trim(),
    ticker: input.ticker
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 10),
    platform: input.platform,
    canonicalUrl: input.canonicalUrl,
    urlHash: input.urlHash,
    mintAddress,
    imageUrl: input.imageUrl,
    poolAddress: input.poolAddress,
    onChain: Boolean(input.onChain),
    cluster: input.cluster || "devnet",
    launchTxSignature: txSignature,
    creatorHandle: input.creatorHandle.toLowerCase().replace(/^@/, ""),
    creatorDisplay: input.creatorDisplay,
    creatorVerified: false,
    title: input.title,
    description: input.description,
    metricsLabel: input.metricsLabel,
    stats: input.stats,
    virtualSolReserves,
    virtualTokenReserves,
    realSolReserves,
    graduationSol: GRADUATION_SOL,
    graduated: realSolReserves >= GRADUATION_SOL,
    priceSol,
    marketCapUsd,
    volume24hSol,
    change24hPct:
      initialBuy > 0 ? Number(((initialBuy / 30) * 100).toFixed(1)) : 0,
    holders,
    totalCreatorFeesSol,
    claimedCreatorFeesSol: 0,
    unclaimedCreatorFeesSol: totalCreatorFeesSol,
    launchedBy: input.launchedBy || "FirstMover",
    launchedAt: Date.now(),
    priceHistory: [
      {
        time: Date.now() - 60_000,
        priceSol: getSpotPriceSol({
          virtualSolReserves: INITIAL_VIRTUAL_SOL,
          virtualTokenReserves: INITIAL_VIRTUAL_TOKENS,
        }),
        marketCapUsd: getMarketCapUsd({
          virtualSolReserves: INITIAL_VIRTUAL_SOL,
          virtualTokenReserves: INITIAL_VIRTUAL_TOKENS,
        }),
        volumeSol: 0,
      },
      {
        time: Date.now(),
        priceSol,
        marketCapUsd,
        volumeSol: initialBuy,
      },
    ],
  };

  const insertRes = await fetch(`${url}/rest/v1/viral_tokens`, {
    method: "POST",
    headers: sbHeaders(writeKey, "return=minimal"),
    body: JSON.stringify(toDbTokenRow(token)),
  });

  if (!insertRes.ok) {
    const errText = await insertRes.text();
    if (errText.includes("duplicate key") || insertRes.status === 409) {
      throw new Error(
        "VAMP BLOCKED: A canonical 1-of-1 token already exists for this URL."
      );
    }
    throw new Error(`Failed to persist token to database: ${errText}`);
  }

  if (firstTrade) {
    await fetch(`${url}/rest/v1/viral_trades`, {
      method: "POST",
      headers: sbHeaders(writeKey, "return=minimal"),
      body: JSON.stringify(firstTrade),
    });
  }

  return { token, txSignature };
}

export async function executeTrade(input: {
  tokenId: string;
  side: "buy" | "sell";
  amount: number;
  trader?: string;
  txSignature?: string;
}): Promise<{ token: ViralToken; trade: TradeRecord }> {
  const { url, writeKey } = assertWriteConfig();
  const { token } = await getTokenWithTrades(input.tokenId);
  if (!token) {
    throw new Error("Token not found");
  }

  const state = {
    virtualSolReserves: token.virtualSolReserves,
    virtualTokenReserves: token.virtualTokenReserves,
    realSolReserves: token.realSolReserves,
    graduationSol: token.graduationSol,
  };

  const quote =
    input.side === "buy"
      ? quoteBuy(state, input.amount)
      : quoteSell(state, input.amount);

  token.virtualSolReserves = quote.newVirtualSolReserves;
  token.virtualTokenReserves = quote.newVirtualTokenReserves;
  token.realSolReserves = quote.newRealSolReserves;
  token.graduated = quote.graduated;
  token.priceSol = quote.newPriceSol;
  token.marketCapUsd = quote.newMarketCapUsd;
  token.volume24hSol = Number((token.volume24hSol + quote.solAmount).toFixed(4));
  token.change24hPct = Number(
    (
      token.change24hPct +
      (input.side === "buy" ? quote.priceImpactPct : -quote.priceImpactPct)
    ).toFixed(2)
  );
  if (input.side === "buy") {
    token.holders += 1;
  }

  token.totalCreatorFeesSol = Number(
    (token.totalCreatorFeesSol + quote.creatorFeeSol).toFixed(6)
  );
  token.unclaimedCreatorFeesSol = Number(
    (token.unclaimedCreatorFeesSol + quote.creatorFeeSol).toFixed(6)
  );

  token.priceHistory.push({
    time: Date.now(),
    priceSol: quote.newPriceSol,
    marketCapUsd: quote.newMarketCapUsd,
    volumeSol: Number(quote.solAmount.toFixed(4)),
  });
  if (token.priceHistory.length > 60) {
    token.priceHistory = token.priceHistory.slice(-60);
  }

  const trade: TradeRecord = {
    id: `tr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    tokenId: token.id,
    side: input.side,
    trader: input.trader || "SolTrader",
    solAmount: Number(quote.solAmount.toFixed(4)),
    tokenAmount: Math.round(quote.tokenAmount),
    priceSol: quote.newPriceSol,
    creatorFeeSol: Number(quote.creatorFeeSol.toFixed(6)),
    txSignature:
      input.txSignature ||
      solanaAdapter.generateTxSignature(`${token.id}-${Date.now()}`),
    timestamp: Date.now(),
  };

  await fetch(
    `${url}/rest/v1/viral_tokens?id=eq.${encodeURIComponent(token.id)}`,
    {
      method: "PATCH",
      headers: sbHeaders(writeKey, "return=minimal"),
      body: JSON.stringify(toDbTokenRow(token)),
    }
  );

  await fetch(`${url}/rest/v1/viral_trades`, {
    method: "POST",
    headers: sbHeaders(writeKey, "return=minimal"),
    body: JSON.stringify({
      id: trade.id,
      token_id: trade.tokenId,
      side: trade.side,
      trader: trade.trader,
      sol_amount: trade.solAmount,
      token_amount: trade.tokenAmount,
      price_sol: trade.priceSol,
      creator_fee_sol: trade.creatorFeeSol,
      tx_signature: trade.txSignature,
      timestamp: trade.timestamp,
    }),
  });

  return { token, trade };
}

export async function getCreatorFeeSummary(
  handle: string,
  platform?: Platform
) {
  const { url, readKey } = getSupabaseConfig();
  const normalized = handle.toLowerCase().replace(/^@/, "");
  if (!url || !readKey || !normalized) {
    return {
      handle: normalized,
      unclaimedSol: 0,
      unclaimedUsd: 0,
      claimedSol: 0,
      totalSol: 0,
      tokens: [] as ViralToken[],
      recentClaims: [] as CreatorClaimRecord[],
    };
  }

  const platformFilter = platform
    ? `&platform=eq.${encodeURIComponent(platform)}`
    : "";
  const tokensRes = await fetch(
    `${url}/rest/v1/viral_tokens?creator_handle=eq.${encodeURIComponent(
      normalized
    )}${platformFilter}&select=*`,
    { headers: sbHeaders(readKey), cache: "no-store" }
  );
  const matchingTokens = tokensRes.ok
    ? ((await tokensRes.json()) as DbTokenRow[]).map(mapTokenRow)
    : [];

  const claimsRes = await fetch(
    `${url}/rest/v1/creator_claims?creator_handle=eq.${encodeURIComponent(
      normalized
    )}&select=*&order=claimed_at.desc&limit=10`,
    { headers: sbHeaders(readKey), cache: "no-store" }
  );
  const recentClaims = claimsRes.ok
    ? ((await claimsRes.json()) as DbClaimRow[]).map(mapClaimRow)
    : [];

  const unclaimedSol = Number(
    matchingTokens
      .reduce((sum, t) => sum + t.unclaimedCreatorFeesSol, 0)
      .toFixed(4)
  );
  const claimedSol = Number(
    matchingTokens
      .reduce((sum, t) => sum + t.claimedCreatorFeesSol, 0)
      .toFixed(4)
  );

  return {
    handle: normalized,
    unclaimedSol,
    unclaimedUsd: Number((unclaimedSol * SOL_PRICE_USD).toFixed(2)),
    claimedSol,
    totalSol: Number((unclaimedSol + claimedSol).toFixed(4)),
    tokens: matchingTokens,
    recentClaims,
  };
}

export async function claimCreatorFees(input: {
  handle: string;
  platform: Platform;
  walletAddress: string;
  txSignature?: string;
}): Promise<{
  claim: CreatorClaimRecord;
  summary: Awaited<ReturnType<typeof getCreatorFeeSummary>>;
}> {
  const { url, writeKey } = assertWriteConfig();
  const summaryBefore = await getCreatorFeeSummary(input.handle);
  if (summaryBefore.unclaimedSol <= 0) {
    throw new Error("No unclaimed creator fees available for this handle yet.");
  }

  const tokenIds: string[] = [];
  for (const token of summaryBefore.tokens) {
    if (token.unclaimedCreatorFeesSol > 0) {
      const updated: ViralToken = {
        ...token,
        claimedCreatorFeesSol: Number(
          (token.claimedCreatorFeesSol + token.unclaimedCreatorFeesSol).toFixed(4)
        ),
        unclaimedCreatorFeesSol: 0,
        creatorVerified: true,
      };
      tokenIds.push(token.id);
      await fetch(
        `${url}/rest/v1/viral_tokens?id=eq.${encodeURIComponent(token.id)}`,
        {
          method: "PATCH",
          headers: sbHeaders(writeKey, "return=minimal"),
          body: JSON.stringify(toDbTokenRow(updated)),
        }
      );
    }
  }

  const claim: CreatorClaimRecord = {
    id: `clm-${Date.now().toString(36)}`,
    platform: input.platform,
    creatorHandle: summaryBefore.handle,
    walletAddress: input.walletAddress,
    amountSol: summaryBefore.unclaimedSol,
    amountUsd: Number((summaryBefore.unclaimedSol * SOL_PRICE_USD).toFixed(2)),
    tokenIds,
    txSignature:
      input.txSignature ||
      solanaAdapter.generateTxSignature(`claim-${summaryBefore.handle}`),
    claimedAt: Date.now(),
  };

  await fetch(`${url}/rest/v1/creator_claims`, {
    method: "POST",
    headers: sbHeaders(writeKey, "return=minimal"),
    body: JSON.stringify({
      id: claim.id,
      platform: claim.platform,
      creator_handle: claim.creatorHandle,
      wallet_address: claim.walletAddress,
      amount_sol: claim.amountSol,
      amount_usd: claim.amountUsd,
      token_ids: claim.tokenIds,
      tx_signature: claim.txSignature,
      claimed_at: claim.claimedAt,
    }),
  });

  const summaryAfter = await getCreatorFeeSummary(summaryBefore.handle);
  return { claim, summary: summaryAfter };
}
