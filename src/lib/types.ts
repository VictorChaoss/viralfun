export type Platform = "x" | "github" | "tiktok" | "instagram";

export interface CanonicalUrlInfo {
  platform: Platform;
  originalUrl: string;
  canonicalUrl: string;
  urlHash: string;
  creatorHandle: string; // normalized lowercase without @
  creatorDisplay: string; // e.g. @trendingcreator or dev-builder
  contentId: string;
  suggestedName: string;
  suggestedTicker: string;
  title: string;
  description: string;
  metricsLabel: string;
  stats: {
    views?: string;
    likes?: string;
    stars?: string;
    forks?: string;
    viralVelocity: number; // 0-100
  };
  avatarInitials: string;
  imageUrl?: string;
}

export interface PricePoint {
  time: number; // unix ms
  priceSol: number;
  marketCapUsd: number;
  volumeSol: number;
}

export interface TradeRecord {
  id: string;
  tokenId: string;
  side: "buy" | "sell";
  trader: string;
  solAmount: number;
  tokenAmount: number;
  priceSol: number;
  creatorFeeSol: number;
  txSignature: string;
  timestamp: number;
}

export interface ViralToken {
  id: string;
  name: string;
  ticker: string;
  platform: Platform;
  canonicalUrl: string;
  urlHash: string;
  mintAddress: string;
  imageUrl?: string;
  poolAddress?: string;
  onChain?: boolean;
  cluster?: "devnet" | "mainnet-beta" | "simulated";
  launchTxSignature?: string;
  creatorHandle: string; // normalized lowercase
  creatorDisplay: string;
  creatorVerified: boolean;
  title: string;
  description: string;
  metricsLabel: string;
  stats: {
    views?: string;
    likes?: string;
    stars?: string;
    forks?: string;
    viralVelocity: number;
  };
  // Bonding curve state
  virtualSolReserves: number;
  virtualTokenReserves: number;
  realSolReserves: number;
  graduationSol: number;
  graduated: boolean;
  priceSol: number;
  marketCapUsd: number;
  volume24hSol: number;
  change24hPct: number;
  holders: number;
  // Creator fee vault
  totalCreatorFeesSol: number;
  claimedCreatorFeesSol: number;
  unclaimedCreatorFeesSol: number;
  // Metadata
  launchedBy: string;
  launchedAt: number;
  priceHistory: PricePoint[];
}

export interface CreatorClaimRecord {
  id: string;
  platform: Platform;
  creatorHandle: string;
  walletAddress: string;
  amountSol: number;
  amountUsd: number;
  tokenIds: string[];
  txSignature: string;
  claimedAt: number;
}

export interface AuthSessionUser {
  id: string;
  platform: Platform;
  handle: string;
  displayName: string;
  walletAddress: string;
  isPrivy: boolean;
}
