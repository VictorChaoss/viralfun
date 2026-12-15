import fs from "fs";
import path from "path";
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
import { hashToUrlLock } from "./canonicalize";
import { solanaAdapter } from "./solana/adapter";
import {
  syncClaimToSupabase,
  syncTokenToSupabase,
  syncTradeToSupabase,
} from "./supabase-rest";
import type {
  CreatorClaimRecord,
  Platform,
  PricePoint,
  TradeRecord,
  ViralToken,
} from "./types";

interface DbSchema {
  tokens: ViralToken[];
  trades: TradeRecord[];
  claims: CreatorClaimRecord[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

function buildPriceHistory(
  startPrice: number,
  endPrice: number,
  points = 28
): PricePoint[] {
  const now = Date.now();
  const history: PricePoint[] = [];
  for (let i = 0; i < points; i++) {
    const t = i / (points - 1);
    const wave = Math.sin(i * 0.7) * 0.08 + Math.cos(i * 1.3) * 0.04;
    const curved = Math.pow(t, 1.35);
    const priceSol = Math.max(
      startPrice * 0.85,
      startPrice + (endPrice - startPrice) * curved * (1 + wave)
    );
    history.push({
      time: now - (points - 1 - i) * 1000 * 60 * 18,
      priceSol,
      marketCapUsd: priceSol * 1_000_000_000 * SOL_PRICE_USD,
      volumeSol: Number((1.2 + Math.abs(Math.sin(i)) * 9.5).toFixed(2)),
    });
  }
  history[history.length - 1].priceSol = endPrice;
  history[history.length - 1].marketCapUsd =
    endPrice * 1_000_000_000 * SOL_PRICE_USD;
  return history;
}

function createSeedToken(params: {
  id: string;
  name: string;
  ticker: string;
  platform: Platform;
  canonicalUrl: string;
  creatorHandle: string;
  creatorDisplay: string;
  creatorVerified: boolean;
  title: string;
  description: string;
  metricsLabel: string;
  stats: ViralToken["stats"];
  realSolReserves: number;
  volume24hSol: number;
  change24hPct: number;
  holders: number;
  totalCreatorFeesSol: number;
  claimedCreatorFeesSol: number;
  hoursAgo: number;
}): ViralToken {
  const urlHash = hashToUrlLock(params.canonicalUrl);
  const mintAddress = solanaAdapter.deriveCanonicalMint(urlHash);
  const k = INITIAL_VIRTUAL_SOL * INITIAL_VIRTUAL_TOKENS;
  const virtualSolReserves = INITIAL_VIRTUAL_SOL + params.realSolReserves;
  const virtualTokenReserves = k / virtualSolReserves;
  const priceSol = getSpotPriceSol({ virtualSolReserves, virtualTokenReserves });
  const startPrice = getSpotPriceSol({
    virtualSolReserves: INITIAL_VIRTUAL_SOL,
    virtualTokenReserves: INITIAL_VIRTUAL_TOKENS,
  });

  return {
    id: params.id,
    name: params.name,
    ticker: params.ticker,
    platform: params.platform,
    canonicalUrl: params.canonicalUrl,
    urlHash,
    mintAddress,
    creatorHandle: params.creatorHandle,
    creatorDisplay: params.creatorDisplay,
    creatorVerified: params.creatorVerified,
    title: params.title,
    description: params.description,
    metricsLabel: params.metricsLabel,
    stats: params.stats,
    virtualSolReserves,
    virtualTokenReserves,
    realSolReserves: params.realSolReserves,
    graduationSol: GRADUATION_SOL,
    graduated: params.realSolReserves >= GRADUATION_SOL,
    priceSol,
    marketCapUsd: getMarketCapUsd({ virtualSolReserves, virtualTokenReserves }),
    volume24hSol: params.volume24hSol,
    change24hPct: params.change24hPct,
    holders: params.holders,
    totalCreatorFeesSol: params.totalCreatorFeesSol,
    claimedCreatorFeesSol: params.claimedCreatorFeesSol,
    unclaimedCreatorFeesSol: Number(
      Math.max(0, params.totalCreatorFeesSol - params.claimedCreatorFeesSol).toFixed(4)
    ),
    launchedBy: "7xKp...9vFn",
    launchedAt: Date.now() - params.hoursAgo * 3600 * 1000,
    priceHistory: buildPriceHistory(startPrice, priceSol),
  };
}

function buildSeedDb(): DbSchema {
  const tokens: ViralToken[] = [
    createSeedToken({
      id: "internet-history-tweet",
      name: "The Viral Tweet",
      ticker: "HIST",
      platform: "x",
      canonicalUrl: "https://x.com/internethistory/status/1842910482910482",
      creatorHandle: "internethistory",
      creatorDisplay: "@internethistory",
      creatorVerified: true,
      title: "The tweet that broke the internet.",
      description:
        "The internet's biggest moments, tokenized 1-of-1 on Solana with automated creator fee streaming.",
      metricsLabel: "X / TWITTER",
      stats: { views: "48.2M views", likes: "2.4M likes", viralVelocity: 99 },
      realSolReserves: 74.2,
      volume24hSol: 12450,
      change24hPct: 418.4,
      holders: 4820,
      totalCreatorFeesSol: 124.5,
      claimedCreatorFeesSol: 82.0,
      hoursAgo: 5,
    }),
    createSeedToken({
      id: "trending-ai-agent",
      name: "Trending AI Agent",
      ticker: "AGENT",
      platform: "github",
      canonicalUrl: "https://github.com/dev-builder/trending-ai-agent",
      creatorHandle: "dev-builder",
      creatorDisplay: "dev-builder",
      creatorVerified: true,
      title: "dev-builder / trending-ai-agent",
      description:
        "Next-gen autonomous AI agent framework for Web3. Open source gets paid — fees stream straight to the builder.",
      metricsLabel: "GITHUB REPO",
      stats: { stars: "18.4k stars", forks: "2.1k forks", viralVelocity: 97 },
      realSolReserves: 58.6,
      volume24hSol: 3850,
      change24hPct: 264.2,
      holders: 2190,
      totalCreatorFeesSol: 38.5,
      claimedCreatorFeesSol: 10.1,
      hoursAgo: 3,
    }),
    createSeedToken({
      id: "autonomous-agent-framework",
      name: "Agent Framework",
      ticker: "AIFW",
      platform: "github",
      canonicalUrl: "https://github.com/autonomous-ai/agent-framework",
      creatorHandle: "autonomous-ai",
      creatorDisplay: "autonomous-ai",
      creatorVerified: true,
      title: "autonomous-ai / agent-framework",
      description:
        "Legendary open-source multi-agent runtime. Locked 1-of-1 canonical repo token on Solana.",
      metricsLabel: "GITHUB REPO",
      stats: { stars: "28.4k stars", forks: "3.2k forks", viralVelocity: 96 },
      realSolReserves: 69.8,
      volume24hSol: 9620,
      change24hPct: 312.7,
      holders: 3410,
      totalCreatorFeesSol: 96.2,
      claimedCreatorFeesSol: 50.0,
      hoursAgo: 8,
    }),
    createSeedToken({
      id: "viral-trend-of-the-year",
      name: "Viral Trend 2026",
      ticker: "TREND",
      platform: "tiktok",
      canonicalUrl: "https://tiktok.com/@culturewave/video/7419283746192837",
      creatorHandle: "culturewave",
      creatorDisplay: "@culturewave",
      creatorVerified: false,
      title: "The viral trend of the year.",
      description:
        "Global cultural breakthrough with 42M views. Unclaimed creator fees waiting for @culturewave.",
      metricsLabel: "TIKTOK / VIDEO",
      stats: { views: "42M views", likes: "3.8M likes", viralVelocity: 98 },
      realSolReserves: 79.4,
      volume24hSol: 14210,
      change24hPct: 522.9,
      holders: 6120,
      totalCreatorFeesSol: 142.1,
      claimedCreatorFeesSol: 0,
      hoursAgo: 4,
    }),
    createSeedToken({
      id: "viral-post-1024",
      name: "Viral Post #1024",
      ticker: "V1024",
      platform: "x",
      canonicalUrl: "https://x.com/creator/status/1840001024001024",
      creatorHandle: "creator",
      creatorDisplay: "@creator",
      creatorVerified: false,
      title: "Viral Post #1024 — Your post went viral!",
      description:
        "Automated creator fees on Solana. No middleman. Zero vamps. 64.2 SOL ready to claim by @creator.",
      metricsLabel: "X / TWITTER",
      stats: { views: "11.6M views", likes: "640K likes", viralVelocity: 95 },
      realSolReserves: 51.2,
      volume24hSol: 6420,
      change24hPct: 189.5,
      holders: 1940,
      totalCreatorFeesSol: 64.2,
      claimedCreatorFeesSol: 0,
      hoursAgo: 2,
    }),
    createSeedToken({
      id: "trending-creator-reel",
      name: "First Mover Alpha",
      ticker: "ALPHA",
      platform: "instagram",
      canonicalUrl: "https://instagram.com/p/C9xViralAlpha",
      creatorHandle: "trendingcreator",
      creatorDisplay: "@trendingcreator",
      creatorVerified: false,
      title: "10K -> 100K -> 1.2M Views in 3 Hours",
      description:
        "Spotted early before CT noticed. 28.4 SOL ($5,112.00) in unclaimed creator fees ready for one-click payout.",
      metricsLabel: "INSTAGRAM REEL",
      stats: { views: "1.2M views", likes: "184K likes", viralVelocity: 98 },
      realSolReserves: 34.8,
      volume24hSol: 2840,
      change24hPct: 142.6,
      holders: 1280,
      totalCreatorFeesSol: 28.4,
      claimedCreatorFeesSol: 0,
      hoursAgo: 1,
    }),
  ];

  const trades: TradeRecord[] = tokens.flatMap((token) => [
    {
      id: `seed-${token.id}-1`,
      tokenId: token.id,
      side: "buy",
      trader: "9mVz...4kQp",
      solAmount: 2.5,
      tokenAmount: Math.round(2.5 / token.priceSol),
      priceSol: token.priceSol,
      creatorFeeSol: 0.025,
      txSignature: solanaAdapter.generateTxSignature(`t1-${token.id}`),
      timestamp: Date.now() - 1000 * 60 * 6,
    },
    {
      id: `seed-${token.id}-2`,
      tokenId: token.id,
      side: "buy",
      trader: "4xRn...8wLt",
      solAmount: 1.2,
      tokenAmount: Math.round(1.2 / token.priceSol),
      priceSol: token.priceSol * 0.985,
      creatorFeeSol: 0.012,
      txSignature: solanaAdapter.generateTxSignature(`t2-${token.id}`),
      timestamp: Date.now() - 1000 * 60 * 14,
    },
    {
      id: `seed-${token.id}-3`,
      tokenId: token.id,
      side: "sell",
      trader: "2pKj...7bNs",
      solAmount: 0.65,
      tokenAmount: Math.round(0.65 / token.priceSol),
      priceSol: token.priceSol * 0.972,
      creatorFeeSol: 0.0065,
      txSignature: solanaAdapter.generateTxSignature(`t3-${token.id}`),
      timestamp: Date.now() - 1000 * 60 * 27,
    },
  ]);

  return { tokens, trades, claims: [] };
}

function ensureDb(): DbSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_PATH)) {
      const seed = buildSeedDb();
      fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), "utf8");
      return seed;
    }
    const raw = fs.readFileSync(DB_PATH, "utf8");
    return JSON.parse(raw) as DbSchema;
  } catch {
    return buildSeedDb();
  }
}

function saveDb(db: DbSchema): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // Ignore write failures in read-only runtimes
  }
}

export function listTokens(opts?: {
  platform?: Platform | "all";
  sort?: "velocity" | "fees" | "mcap" | "newest";
  query?: string;
}): {
  tokens: ViralToken[];
  stats: {
    totalTokens: number;
    totalCreatorFeesSol: number;
    totalVolumeSol: number;
    vampsBlocked: number;
  };
} {
  const db = ensureDb();
  const totalCreatorFeesSol = db.tokens.reduce(
    (sum, t) => sum + t.totalCreatorFeesSol,
    0
  );
  const totalVolumeSol = db.tokens.reduce((sum, t) => sum + t.volume24hSol, 0);

  let filtered = [...db.tokens];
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
    case "newest":
      filtered.sort((a, b) => b.launchedAt - a.launchedAt);
      break;
    case "velocity":
    default:
      filtered.sort((a, b) => b.stats.viralVelocity - a.stats.viralVelocity);
      break;
  }

  return {
    tokens: filtered,
    stats: {
      totalTokens: db.tokens.length,
      totalCreatorFeesSol: Number(totalCreatorFeesSol.toFixed(2)),
      totalVolumeSol: Number(totalVolumeSol.toFixed(1)),
      vampsBlocked: 1428 + db.tokens.length * 17,
    },
  };
}

export function findTokenByUrlHash(urlHash: string): ViralToken | undefined {
  const db = ensureDb();
  return db.tokens.find((t) => t.urlHash === urlHash);
}

export function getTokenWithTrades(id: string): {
  token: ViralToken | null;
  trades: TradeRecord[];
} {
  const db = ensureDb();
  const token =
    db.tokens.find((t) => t.id === id || t.mintAddress === id) ?? null;
  if (!token) return { token: null, trades: [] };
  const trades = db.trades
    .filter((tr) => tr.tokenId === token.id)
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 30);
  return { token, trades };
}

export function createCanonicalToken(input: {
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
  mintAddress?: string;
  poolAddress?: string;
  onChain?: boolean;
  cluster?: "devnet" | "mainnet-beta" | "simulated";
  launchTxSignature?: string;
}): { token: ViralToken; txSignature: string } {
  const db = ensureDb();
  const existing = db.tokens.find((t) => t.urlHash === input.urlHash);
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
  let holders = 1;

  const initialBuy = Math.max(0, Number(input.initialBuySol ?? 0));
  const slugBase = input.ticker.toLowerCase().replace(/[^a-z0-9]/g, "") || "viral";
  const id = `${slugBase}-${Date.now().toString(36).slice(-5)}`;
  const mintAddress =
    input.mintAddress || solanaAdapter.deriveCanonicalMint(input.urlHash);
  const txSignature =
    input.launchTxSignature || solanaAdapter.generateTxSignature(`launch-${id}`);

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

    db.trades.unshift({
      id: `tr-${Date.now().toString(36)}`,
      tokenId: id,
      side: "buy",
      trader: input.launchedBy || "FirstMover...1of1",
      solAmount: initialBuy,
      tokenAmount: Math.round(quote.tokenAmount),
      priceSol: quote.newPriceSol,
      creatorFeeSol: quote.creatorFeeSol,
      txSignature,
      timestamp: Date.now(),
    });
  }

  const priceSol = getSpotPriceSol({ virtualSolReserves, virtualTokenReserves });
  const marketCapUsd = getMarketCapUsd({
    virtualSolReserves,
    virtualTokenReserves,
  });

  const token: ViralToken = {
    id,
    name: input.name.trim(),
    ticker: input.ticker.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10),
    platform: input.platform,
    canonicalUrl: input.canonicalUrl,
    urlHash: input.urlHash,
    mintAddress,
    poolAddress: input.poolAddress,
    onChain: Boolean(input.onChain),
    cluster: input.cluster || "simulated",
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
    change24hPct: initialBuy > 0 ? Number(((initialBuy / 30) * 100).toFixed(1)) : 0,
    holders,
    totalCreatorFeesSol,
    claimedCreatorFeesSol: 0,
    unclaimedCreatorFeesSol: totalCreatorFeesSol,
    launchedBy: input.launchedBy || "FirstMover...1of1",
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

  db.tokens.unshift(token);
  saveDb(db);
  void syncTokenToSupabase(token);
  return { token, txSignature };
}

export function executeTrade(input: {
  tokenId: string;
  side: "buy" | "sell";
  amount: number; // SOL for buy, tokens for sell
  trader?: string;
}): { token: ViralToken; trade: TradeRecord } {
  const db = ensureDb();
  const idx = db.tokens.findIndex((t) => t.id === input.tokenId);
  if (idx === -1) {
    throw new Error("Token not found");
  }
  const token = db.tokens[idx];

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
    trader: input.trader || "SolTrader...8xVn",
    solAmount: Number(quote.solAmount.toFixed(4)),
    tokenAmount: Math.round(quote.tokenAmount),
    priceSol: quote.newPriceSol,
    creatorFeeSol: Number(quote.creatorFeeSol.toFixed(6)),
    txSignature: solanaAdapter.generateTxSignature(`${token.id}-${Date.now()}`),
    timestamp: Date.now(),
  };

  db.trades.unshift(trade);
  db.tokens[idx] = token;
  saveDb(db);
  void syncTokenToSupabase(token);
  void syncTradeToSupabase(trade);

  return { token, trade };
}

export function getCreatorFeeSummary(handle: string, platform?: Platform) {
  const db = ensureDb();
  const normalized = handle.toLowerCase().replace(/^@/, "");
  const matchingTokens = db.tokens.filter(
    (t) =>
      t.creatorHandle.toLowerCase() === normalized &&
      (!platform || t.platform === platform)
  );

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
  const totalSol = Number((unclaimedSol + claimedSol).toFixed(4));
  const recentClaims = db.claims
    .filter((c) => c.creatorHandle.toLowerCase() === normalized)
    .slice(0, 10);

  return {
    handle: normalized,
    unclaimedSol,
    unclaimedUsd: Number((unclaimedSol * SOL_PRICE_USD).toFixed(2)),
    claimedSol,
    totalSol,
    tokens: matchingTokens,
    recentClaims,
  };
}

export function claimCreatorFees(input: {
  handle: string;
  platform: Platform;
  walletAddress: string;
}): {
  claim: CreatorClaimRecord;
  summary: ReturnType<typeof getCreatorFeeSummary>;
} {
  const db = ensureDb();
  const normalized = input.handle.toLowerCase().replace(/^@/, "");
  const matching = db.tokens.filter(
    (t) => t.creatorHandle.toLowerCase() === normalized
  );

  const unclaimedSol = Number(
    matching.reduce((sum, t) => sum + t.unclaimedCreatorFeesSol, 0).toFixed(4)
  );

  if (unclaimedSol <= 0) {
    throw new Error("No unclaimed creator fees available for this handle yet.");
  }

  const tokenIds: string[] = [];
  for (const token of matching) {
    if (token.unclaimedCreatorFeesSol > 0) {
      token.claimedCreatorFeesSol = Number(
        (token.claimedCreatorFeesSol + token.unclaimedCreatorFeesSol).toFixed(4)
      );
      token.unclaimedCreatorFeesSol = 0;
      token.creatorVerified = true;
      tokenIds.push(token.id);
    }
  }

  const claim: CreatorClaimRecord = {
    id: `clm-${Date.now().toString(36)}`,
    platform: input.platform,
    creatorHandle: normalized,
    walletAddress: input.walletAddress,
    amountSol: unclaimedSol,
    amountUsd: Number((unclaimedSol * SOL_PRICE_USD).toFixed(2)),
    tokenIds,
    txSignature: solanaAdapter.generateTxSignature(`claim-${normalized}`),
    claimedAt: Date.now(),
  };

  db.claims.unshift(claim);
  saveDb(db);
  void syncClaimToSupabase(claim);
  for (const token of matching) {
    void syncTokenToSupabase(token);
  }

  return {
    claim,
    summary: getCreatorFeeSummary(normalized),
  };
}
