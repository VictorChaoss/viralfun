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
      bioVerificationId?: string;
    };
    if (!body.handle || !body.walletAddress) {
      return NextResponse.json(
        { error: "Handle and wallet address are required" },
        { status: 400 }
      );
    }

    // 1. Verify via Bio Verification Code (zero-card flow for TikTok/Instagram/X/GitHub)
    if (body.bioVerificationId) {
      const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
      const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
      if (sbUrl && sbKey) {
        const res = await fetch(
          `${sbUrl}/rest/v1/creator_verifications?id=eq.${encodeURIComponent(
            body.bioVerificationId
          )}&select=*&limit=1`,
          {
            headers: {
              apikey: sbKey,
              Authorization: `Bearer ${sbKey}`,
            },
            cache: "no-store",
          }
        );
        const rows = res.ok
          ? ((await res.json()) as {
              verified: boolean;
              creator_handle: string;
            }[])
          : [];
        const match = rows[0];
        if (
          !match ||
          !match.verified ||
          match.creator_handle.toLowerCase() !==
            body.handle.toLowerCase().replace(/^@/, "")
        ) {
          return NextResponse.json(
            { error: "Bio verification not completed for this handle." },
            { status: 403 }
          );
        }
      }
    } else if (body.privyUserId && body.privyUserId.startsWith("did:privy:")) {
      // 2. Verify via Privy OAuth server-side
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
