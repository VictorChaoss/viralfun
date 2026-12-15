import { NextResponse } from "next/server";
import { getTokenWithTrades } from "@/lib/store";
import {
  SOLANA_CLUSTER,
  buildDevnetSwapTransaction,
  isMeteoraDbcEnabled,
} from "@/lib/solana/meteora-dbc";

export async function POST(req: Request) {
  try {
    if (!isMeteoraDbcEnabled()) {
      return NextResponse.json(
        { error: "Meteora DBC on-chain mode is not enabled." },
        { status: 400 }
      );
    }

    const body = (await req.json()) as {
      tokenId?: string;
      ownerPubkey?: string;
      side?: "buy" | "sell";
      amount?: number;
      slippageBps?: number;
    };

    if (!body.tokenId || !body.ownerPubkey) {
      return NextResponse.json(
        { error: "tokenId and ownerPubkey are required." },
        { status: 400 }
      );
    }

    const { token } = await getTokenWithTrades(body.tokenId);
    if (!token || !token.poolAddress) {
      return NextResponse.json(
        { error: "This token does not have an on-chain Meteora DBC pool address." },
        { status: 404 }
      );
    }

    const built = await buildDevnetSwapTransaction({
      ownerPubkey: body.ownerPubkey,
      poolAddress: token.poolAddress,
      side: body.side === "sell" ? "sell" : "buy",
      amount: Number(body.amount || 0),
      slippageBps: body.slippageBps ?? 200,
    });

    return NextResponse.json({
      ...built,
      cluster: SOLANA_CLUSTER,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to build Meteora DBC swap transaction";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
