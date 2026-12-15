import { NextResponse } from "next/server";
import { claimCreatorFees, getCreatorFeeSummary } from "@/lib/store";
import { verifyPrivySocialHandle } from "@/lib/privy-server";
import type { Platform } from "@/lib/types";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const handle = searchParams.get("handle") || "";
  const platform = (searchParams.get("platform") as Platform) || undefined;
  if (!handle) {
    return NextResponse.json(
      { error: "Creator handle is required" },
      { status: 400 }
    );
  }
  const summary = await getCreatorFeeSummary(handle, platform);
  return NextResponse.json(summary);
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      handle?: string;
      platform?: Platform;
      walletAddress?: string;
      privyUserId?: string;
    };
    if (!body.handle || !body.walletAddress) {
      return NextResponse.json(
        { error: "Handle and wallet address are required" },
        { status: 400 }
      );
    }

    // If the user signed in via Privy, verify social handle ownership server-side
    if (body.privyUserId && body.privyUserId.startsWith("did:privy:")) {
      const check = await verifyPrivySocialHandle({
        privyUserId: body.privyUserId,
        platform: body.platform || "x",
        expectedHandle: body.handle,
      });
      if (!check.verified) {
        return NextResponse.json(
          {
            error: `Privy verification failed: your account does not own @${body.handle} on ${body.platform || "x"}.`,
          },
          { status: 403 }
        );
      }
    }

    const result = await claimCreatorFees({
      handle: body.handle,
      platform: body.platform || "x",
      walletAddress: body.walletAddress,
    });
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Claim failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
