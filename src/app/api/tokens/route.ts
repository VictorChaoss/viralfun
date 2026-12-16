import { NextResponse } from "next/server";
import { canonicalizeViralUrl } from "@/lib/canonicalize";
import { enrichTokensWithLiveMarketData } from "@/lib/dexscreener";
import { createCanonicalToken, listTokens } from "@/lib/store";
import type { Platform } from "@/lib/types";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const platform = (searchParams.get("platform") as Platform | "all") || "all";
  const sort =
    (searchParams.get("sort") as "velocity" | "fees" | "mcap" | "newest") ||
    "velocity";
  const query = searchParams.get("q") || undefined;

  const data = await listTokens({ platform, sort, query });
  const enrichedTokens = await enrichTokensWithLiveMarketData(data.tokens);
  if (sort === "mcap") {
    enrichedTokens.sort((a, b) => b.marketCapUsd - a.marketCapUsd);
  }
  return NextResponse.json({ ...data, tokens: enrichedTokens });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      url?: string;
      name?: string;
      ticker?: string;
      description?: string;
      initialBuySol?: number;
      launchedBy?: string;
      imageUrl?: string;
      mintAddress?: string;
      poolAddress?: string;
      onChain?: boolean;
      cluster?: "devnet" | "mainnet-beta" | "simulated";
      launchTxSignature?: string;
    };

    const parsed = canonicalizeViralUrl(body.url ?? "");
    const { token, txSignature } = await createCanonicalToken({
      name: body.name?.trim() || parsed.suggestedName,
      ticker: body.ticker?.trim() || parsed.suggestedTicker,
      platform: parsed.platform,
      canonicalUrl: parsed.canonicalUrl,
      urlHash: parsed.urlHash,
      creatorHandle: parsed.creatorHandle,
      creatorDisplay: parsed.creatorDisplay,
      title: parsed.title,
      description: body.description?.trim() || parsed.description,
      metricsLabel: parsed.metricsLabel,
      stats: parsed.stats,
      initialBuySol: body.initialBuySol ?? 0,
      launchedBy: body.launchedBy,
      imageUrl: body.imageUrl?.trim() || undefined,
      mintAddress: body.mintAddress,
      poolAddress: body.poolAddress,
      onChain: body.onChain,
      cluster: body.cluster,
      launchTxSignature: body.launchTxSignature,
    });

    return NextResponse.json({ token, txSignature }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to launch token";
    const status = message.startsWith("VAMP BLOCKED") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
