import { NextResponse } from "next/server";
import { canonicalizeViralUrl } from "@/lib/canonicalize";
import { findTokenByUrlHash } from "@/lib/store";
import {
  SOLANA_CLUSTER,
  buildDevnetLaunchTransaction,
  isMeteoraDbcEnabled,
} from "@/lib/solana/meteora-dbc";

export async function POST(req: Request) {
  try {
    if (!isMeteoraDbcEnabled()) {
      return NextResponse.json(
        {
          error:
            "Meteora DBC is not enabled yet. Run `npm run setup:devnet` and set METEORA_DBC_CONFIG_PUBKEY + NEXT_PUBLIC_LAUNCHPAD_ADAPTER=meteora-dbc in .env.local.",
        },
        { status: 400 }
      );
    }

    const body = (await req.json()) as {
      url?: string;
      name?: string;
      ticker?: string;
      payerPubkey?: string;
      initialBuySol?: number;
    };

    if (!body.payerPubkey) {
      return NextResponse.json(
        { error: "Connect a Solana wallet (Phantom / Solflare) to sign Devnet launches." },
        { status: 400 }
      );
    }

    const parsed = canonicalizeViralUrl(body.url ?? "");
    const existing = await findTokenByUrlHash(parsed.urlHash);
    if (existing) {
      return NextResponse.json(
        {
          error: `VAMP BLOCKED: Canonical 1-of-1 token ($${existing.ticker}) already exists for this URL.`,
          existingToken: existing,
        },
        { status: 409 }
      );
    }

    const origin = new URL(req.url).origin;
    const metadataUri = `${origin}/api/metadata/${parsed.urlHash}`;

    const built = await buildDevnetLaunchTransaction({
      payerPubkey: body.payerPubkey,
      name: body.name?.trim() || parsed.suggestedName,
      symbol: body.ticker?.trim() || parsed.suggestedTicker,
      metadataUri,
      initialBuySol: body.initialBuySol ?? 0,
    });

    return NextResponse.json({
      ...built,
      cluster: SOLANA_CLUSTER,
      parsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to build Meteora DBC launch transaction";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
