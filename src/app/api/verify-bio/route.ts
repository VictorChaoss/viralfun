import { NextResponse } from "next/server";
import type { Platform } from "@/lib/types";

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    throw new Error("Supabase server credentials are not configured.");
  }
  return { url, key };
}

function sbHeaders(key: string, prefer?: string): Record<string, string> {
  const h: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
  if (prefer) h.Prefer = prefer;
  return h;
}

async function checkPublicBioForCode(
  platform: Platform,
  handle: string,
  code: string
): Promise<boolean> {
  const clean = handle.toLowerCase().replace(/^@/, "");
  const needle = code.toLowerCase();

  try {
    if (platform === "github") {
      const res = await fetch(`https://api.github.com/users/${clean}`, {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "viral-fun-verifier",
        },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return false;
      const profile = (await res.json()) as {
        bio?: string | null;
        blog?: string | null;
        company?: string | null;
      };
      const haystack = `${profile.bio || ""} ${profile.blog || ""} ${
        profile.company || ""
      }`.toLowerCase();
      return haystack.includes(needle);
    }

    const profileUrl =
      platform === "tiktok"
        ? `https://www.tiktok.com/@${clean}`
        : platform === "instagram"
        ? `https://www.instagram.com/${clean}/`
        : `https://x.com/${clean}`;

    const res = await fetch(profileUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const html = (await res.text()).toLowerCase();
    return html.includes(needle);
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action?: "start" | "check";
      platform?: Platform;
      handle?: string;
      verificationId?: string;
      walletAddress?: string;
    };

    const platform = body.platform;
    const handle = (body.handle || "").trim().toLowerCase().replace(/^@/, "");
    if (
      !platform ||
      !["x", "github", "tiktok", "instagram"].includes(platform) ||
      !handle
    ) {
      return NextResponse.json(
        { error: "Valid platform and handle are required." },
        { status: 400 }
      );
    }

    const { url, key } = getSupabaseAdmin();

    if (body.action === "start") {
      const code = `vpay-${Math.floor(100000 + Math.random() * 900000)}`;
      const id = `ver-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      const expiresAt = Date.now() + 30 * 60 * 1000;

      const insertRes = await fetch(`${url}/rest/v1/creator_verifications`, {
        method: "POST",
        headers: sbHeaders(key, "return=minimal"),
        body: JSON.stringify({
          id,
          platform,
          creator_handle: handle,
          code,
          verified: false,
          expires_at: expiresAt,
        }),
      });

      if (!insertRes.ok) {
        return NextResponse.json(
          { error: "Failed to create verification challenge." },
          { status: 500 }
        );
      }

      return NextResponse.json({
        verificationId: id,
        code,
        platform,
        handle,
        expiresAt,
      });
    }

    if (body.action === "check") {
      if (!body.verificationId || !body.walletAddress?.trim()) {
        return NextResponse.json(
          { error: "Verification ID and Solana wallet address are required." },
          { status: 400 }
        );
      }

      const lookupRes = await fetch(
        `${url}/rest/v1/creator_verifications?id=eq.${encodeURIComponent(
          body.verificationId
        )}&select=*&limit=1`,
        { headers: sbHeaders(key), cache: "no-store" }
      );
      const rows = lookupRes.ok
        ? ((await lookupRes.json()) as {
            id: string;
            platform: Platform;
            creator_handle: string;
            code: string;
            expires_at: number;
          }[])
        : [];
      const row = rows[0];
      if (!row || row.creator_handle !== handle || row.platform !== platform) {
        return NextResponse.json(
          { error: "Verification code not found. Generate a new code." },
          { status: 404 }
        );
      }
      if (Date.now() > Number(row.expires_at)) {
        return NextResponse.json(
          { error: "Verification code expired. Generate a fresh code." },
          { status: 400 }
        );
      }

      const found = await checkPublicBioForCode(platform, handle, row.code);
      if (!found) {
        return NextResponse.json(
          {
            error: `Code "${row.code}" not detected yet in @${handle}'s public ${platform.toUpperCase()} bio. Make sure your profile is public, save the bio, wait 10 seconds, and try again.`,
          },
          { status: 400 }
        );
      }

      await fetch(
        `${url}/rest/v1/creator_verifications?id=eq.${encodeURIComponent(
          row.id
        )}`,
        {
          method: "PATCH",
          headers: sbHeaders(key, "return=minimal"),
          body: JSON.stringify({
            verified: true,
            wallet_address: body.walletAddress.trim(),
          }),
        }
      );

      return NextResponse.json({
        verified: true,
        verificationId: row.id,
        platform,
        handle,
        walletAddress: body.walletAddress.trim(),
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Bio verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
