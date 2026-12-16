import { NextResponse } from "next/server";
import { createCanonicalToken } from "@/lib/store";

const OFFICIAL_DEV_WALLET = "BvvZCiaKHXw3aDPTbK5KLVWd2M7oxezpMDwxDRu5d7Aj";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      payerPubkey?: string;
      name?: string;
      ticker?: string;
      description?: string;
      imageUrl?: string;
      initialBuySol?: number;
      mintAddress?: string;
      poolAddress?: string;
      launchTxSignature?: string;
      cluster?: "devnet" | "mainnet-beta" | "simulated";
    };

    if (body.payerPubkey?.trim() !== OFFICIAL_DEV_WALLET) {
      return NextResponse.json(
        { error: "Restricted to official viralpay Dev Wallet." },
        { status: 403 }
      );
    }

    const { token, txSignature } = await createCanonicalToken({
      name: body.name?.trim() || "viralpay",
      ticker: body.ticker?.trim() || "VIRALPAY",
      platform: "x",
      canonicalUrl: "https://x.com/ViralPaySol",
      urlHash: `viralpay-official-${Date.now().toString(36)}`,
      creatorHandle: "viralpaysol",
      creatorDisplay: "@ViralPaySol",
      title: "Official $VIRALPAY Platform Token",
      description:
        body.description?.trim() ||
        "Official platform coin of viralpay.fun — the 1-of-1 canonical viral link launchpad on Solana.",
      metricsLabel: "OFFICIAL PLATFORM COIN",
      stats: {
        likes: "Official Launch",
        views: "100% Dev Treasury",
        viralVelocity: 99,
      },
      initialBuySol: body.initialBuySol ?? 0,
      launchedBy: "@ViralPaySol",
      imageUrl: body.imageUrl?.trim() || undefined,
      mintAddress: body.mintAddress,
      poolAddress: body.poolAddress,
      onChain: true,
      cluster: body.cluster || "mainnet-beta",
      launchTxSignature: body.launchTxSignature,
    });

    return NextResponse.json({ token, txSignature }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to record official token";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
