import { NextResponse } from "next/server";
import { executeTrade } from "@/lib/store";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      side?: "buy" | "sell";
      amount?: number;
      trader?: string;
      txSignature?: string;
    };

    if (body.side !== "buy" && body.side !== "sell") {
      return NextResponse.json({ error: "Invalid trade side" }, { status: 400 });
    }
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Amount must be a positive number" },
        { status: 400 }
      );
    }

    const result = await executeTrade({
      tokenId: id,
      side: body.side,
      amount,
      trader: body.trader,
      txSignature: body.txSignature,
    });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Trade failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
