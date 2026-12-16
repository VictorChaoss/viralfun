import { NextResponse } from "next/server";
import { enrichTokensWithLiveMarketData } from "@/lib/dexscreener";
import { getTokenWithTrades } from "@/lib/store";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const result = await getTokenWithTrades(id);
  if (!result.token) {
    return NextResponse.json({ error: "Token not found" }, { status: 404 });
  }
  const [enriched] = await enrichTokensWithLiveMarketData([result.token]);
  return NextResponse.json({ ...result, token: enriched });
}
