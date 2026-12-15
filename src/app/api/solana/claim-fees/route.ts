import { NextResponse } from "next/server";
import { getTokenWithTrades } from "@/lib/store";
import {
  SOLANA_CLUSTER,
  buildDevnetClaimFeesTransaction,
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
      receiverPubkey?: string;
      payerPubkey?: string;
    };

    if (!body.tokenId || !body.receiverPubkey) {
      return NextResponse.json(
        { error: "tokenId and receiverPubkey are required." },
        { status: 400 }
      );
    }

    const { token } = await getTokenWithTrades(body.tokenId);
    if (!token || !token.poolAddress) {
      return NextResponse.json(
        { error: "No on-chain Meteora DBC pool found for this token." },
        { status: 404 }
      );
    }

    const built = await buildDevnetClaimFeesTransaction({
      poolAddress: token.poolAddress,
      receiverPubkey: body.receiverPubkey,
      payerPubkey: body.payerPubkey,
    });

    return NextResponse.json({
      ...built,
      cluster: SOLANA_CLUSTER,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to build creator fee claim transaction";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
