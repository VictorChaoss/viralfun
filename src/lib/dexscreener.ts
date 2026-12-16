import type { ViralToken } from "@/lib/types";

interface DexScreenerPair {
  chainId?: string;
  dexId?: string;
  url?: string;
  pairAddress?: string;
  baseToken?: {
    address?: string;
    name?: string;
    symbol?: string;
  };
  priceNative?: string;
  priceUsd?: string;
  volume?: {
    h24?: number;
  };
  priceChange?: {
    h24?: number;
  };
  fdv?: number;
  marketCap?: number;
}

export interface LiveMarketSnapshot {
  marketCapUsd: number;
  priceSol: number;
  priceUsd: number;
  volume24hUsd: number;
  volume24hSol: number;
  change24hPct: number;
  pairAddress?: string;
  dexUrl?: string;
}

/**
 * Fetches live Solana market data from DexScreener's public API for up to 30 mints at once.
 * Never throws — returns an empty map on network error or timeout so pages stay fast.
 */
export async function fetchDexScreenerMarketMap(
  mintAddresses: string[]
): Promise<Map<string, LiveMarketSnapshot>> {
  const result = new Map<string, LiveMarketSnapshot>();
  const uniqueMints = Array.from(
    new Set(mintAddresses.map((m) => m.trim()).filter(Boolean))
  ).slice(0, 30);

  if (uniqueMints.length === 0) return result;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://api.dexscreener.com/latest/dex/tokens/${uniqueMints.join(",")}`,
      {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        cache: "no-store",
      }
    );
    clearTimeout(timer);

    if (!res.ok) return result;
    const data = (await res.json()) as { pairs?: DexScreenerPair[] | null };
    const pairs = Array.isArray(data?.pairs) ? data.pairs : [];

    // Group pairs by baseToken.address and pick the best Solana pair
    const byMint = new Map<string, DexScreenerPair[]>();
    for (const pair of pairs) {
      if (pair.chainId !== "solana") continue;
      const mint = pair.baseToken?.address;
      if (!mint) continue;
      const list = byMint.get(mint) ?? [];
      list.push(pair);
      byMint.set(mint, list);
    }

    for (const [mint, mintPairs] of byMint.entries()) {
      // Prefer Meteora DBC / DAMM pair or highest 24h volume
      const best = [...mintPairs].sort((a, b) => {
        const aMeta = a.dexId?.includes("meteora") ? 1 : 0;
        const bMeta = b.dexId?.includes("meteora") ? 1 : 0;
        if (aMeta !== bMeta) return bMeta - aMeta;
        return (b.volume?.h24 ?? 0) - (a.volume?.h24 ?? 0);
      })[0];

      if (!best) continue;

      const marketCapUsd = Number(best.marketCap ?? best.fdv ?? 0);
      const priceSol = Number(best.priceNative ?? 0);
      const priceUsd = Number(best.priceUsd ?? 0);
      const volume24hUsd = Number(best.volume?.h24 ?? 0);
      const impliedSolUsd =
        priceSol > 0 && priceUsd > 0 ? priceUsd / priceSol : 0;
      const volume24hSol =
        impliedSolUsd > 0 ? volume24hUsd / impliedSolUsd : 0;
      const change24hPct = Number(best.priceChange?.h24 ?? 0);

      if (marketCapUsd > 0) {
        result.set(mint, {
          marketCapUsd,
          priceSol,
          priceUsd,
          volume24hUsd,
          volume24hSol,
          change24hPct,
          pairAddress: best.pairAddress,
          dexUrl: best.url,
        });
      }
    }
  } catch {
    // Graceful fallback to stored bonding curve values
  }

  return result;
}

/**
 * Overlays live DexScreener MCap, price, 24h volume, and 24h % change onto Mainnet tokens.
 */
export async function enrichTokensWithLiveMarketData(
  tokens: ViralToken[]
): Promise<ViralToken[]> {
  const mainnetMints = tokens
    .filter((t) => t.onChain && t.cluster === "mainnet-beta" && t.mintAddress)
    .map((t) => t.mintAddress);

  if (mainnetMints.length === 0) return tokens;

  const marketMap = await fetchDexScreenerMarketMap(mainnetMints);
  if (marketMap.size === 0) return tokens;

  return tokens.map((token) => {
    const live = marketMap.get(token.mintAddress);
    if (!live) return token;

    return {
      ...token,
      marketCapUsd: live.marketCapUsd,
      priceSol: live.priceSol > 0 ? live.priceSol : token.priceSol,
      change24hPct: Number.isFinite(live.change24hPct)
        ? live.change24hPct
        : token.change24hPct,
      volume24hSol:
        live.volume24hSol > 0
          ? Number(live.volume24hSol.toFixed(2))
          : token.volume24hSol,
    };
  });
}
