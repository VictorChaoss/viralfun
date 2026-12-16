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
      description?: string;
      imageUrl?: string;
      payerPubkey?: string;
      initialBuySol?: number;
    };

    if (!body.payerPubkey) {
      return NextResponse.json(
        { error: "Connect a Solana wallet (Phantom / Solflare) to sign launches." },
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

    const finalName = body.name?.trim() || parsed.suggestedName;
    const finalSymbol = (body.ticker?.trim() || parsed.suggestedTicker)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 10);
    const finalDescription =
      body.description?.trim() ||
      `${finalName} — 1-of-1 canonical viral token for ${parsed.creatorDisplay} on viralpay.fun`;
    const finalImageUrl = body.imageUrl?.trim() || undefined;

    const origin = new URL(req.url).origin;
    let metadataUri = `${origin}/api/metadata/${parsed.urlHash}`;

    // Upload immutable Metaplex JSON to Supabase Storage BEFORE the Solana tx is signed
    // so Helius, Axiom, Photon, BullX, and Rick bot immediately index the real name, ticker, and image.
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (supabaseUrl && serviceKey) {
      const imageType = finalImageUrl?.endsWith(".webp")
        ? "image/webp"
        : finalImageUrl?.endsWith(".gif")
        ? "image/gif"
        : finalImageUrl?.endsWith(".jpg") || finalImageUrl?.endsWith(".jpeg")
        ? "image/jpeg"
        : "image/png";

      const metadataPayload: Record<string, unknown> = {
        name: finalName,
        symbol: finalSymbol,
        description: finalDescription,
        ...(finalImageUrl ? { image: finalImageUrl } : {}),
        showName: true,
        createdOn: "https://viralpay.fun",
        external_url: parsed.canonicalUrl,
        website: parsed.canonicalUrl,
        ...(parsed.platform === "x" ? { twitter: parsed.canonicalUrl } : {}),
        ...(finalImageUrl
          ? {
              properties: {
                files: [{ uri: finalImageUrl, type: imageType }],
                category: "image",
              },
            }
          : {}),
        attributes: [
          { trait_type: "Launchpad", value: "viralpay" },
          { trait_type: "Canonical URL", value: parsed.canonicalUrl },
          { trait_type: "Platform", value: parsed.platform },
          { trait_type: "Original Creator", value: parsed.creatorDisplay },
          { trait_type: "URL Lock Hash", value: parsed.urlHash },
        ],
      };

      const nonce = Math.random().toString(36).slice(2, 8);
      const objectPath = `metadata/${parsed.urlHash}-${nonce}.json`;
      const uploadRes = await fetch(
        `${supabaseUrl}/storage/v1/object/token-images/${objectPath}`,
        {
          method: "POST",
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            "Content-Type": "application/json",
            "x-upsert": "true",
          },
          body: JSON.stringify(metadataPayload),
        }
      );

      if (uploadRes.ok) {
        metadataUri = `${supabaseUrl}/storage/v1/object/public/token-images/${objectPath}`;
      }
    }

    const built = await buildDevnetLaunchTransaction({
      payerPubkey: body.payerPubkey,
      name: finalName,
      symbol: finalSymbol,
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
