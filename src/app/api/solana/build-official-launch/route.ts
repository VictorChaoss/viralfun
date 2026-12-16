import { NextResponse } from "next/server";
import {
  SOLANA_CLUSTER,
  SOLANA_RPC_URL,
  buildDevnetLaunchTransaction,
  isMeteoraDbcEnabled,
} from "@/lib/solana/meteora-dbc";

const OFFICIAL_DEV_WALLET = "BvvZCiaKHXw3aDPTbK5KLVWd2M7oxezpMDwxDRu5d7Aj";
const OFFICIAL_X_URL = "https://x.com/ViralPaySol";
const OFFICIAL_SITE_URL = "https://viralpay.fun";

export async function POST(req: Request) {
  try {
    if (!isMeteoraDbcEnabled()) {
      return NextResponse.json(
        { error: "Meteora DBC is not enabled." },
        { status: 400 }
      );
    }

    const body = (await req.json()) as {
      payerPubkey?: string;
      name?: string;
      ticker?: string;
      description?: string;
      imageUrl?: string;
      initialBuySol?: number;
    };

    if (body.payerPubkey?.trim() !== OFFICIAL_DEV_WALLET) {
      return NextResponse.json(
        {
          error: `Restricted: Connect your official Dev Wallet (${OFFICIAL_DEV_WALLET.slice(
            0,
            6
          )}...${OFFICIAL_DEV_WALLET.slice(-6)}) to deploy $VIRALPAY.`,
        },
        { status: 403 }
      );
    }

    const finalName = body.name?.trim() || "viralpay";
    const finalSymbol = (body.ticker?.trim() || "VIRALPAY")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 10);
    const finalDescription =
      body.description?.trim() ||
      "Official platform coin of viralpay.fun — the 1-of-1 canonical viral link launchpad on Solana.";
    const finalImageUrl = body.imageUrl?.trim() || undefined;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { error: "Supabase Storage not configured on server." },
        { status: 500 }
      );
    }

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
      createdOn: OFFICIAL_SITE_URL,
      external_url: OFFICIAL_SITE_URL,
      website: OFFICIAL_SITE_URL,
      twitter: OFFICIAL_X_URL,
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
        { trait_type: "Type", value: "Official Platform Token" },
        { trait_type: "Website", value: OFFICIAL_SITE_URL },
        { trait_type: "Twitter", value: OFFICIAL_X_URL },
      ],
    };

    const nonce = Math.random().toString(36).slice(2, 8);
    const objectPath = `metadata/viralpay-official-${nonce}.json`;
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

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      return NextResponse.json(
        { error: `Failed to upload Metaplex metadata: ${errText}` },
        { status: 500 }
      );
    }

    const metadataUri = `${supabaseUrl}/storage/v1/object/public/token-images/${objectPath}`;

    const built = await buildDevnetLaunchTransaction({
      payerPubkey: OFFICIAL_DEV_WALLET,
      name: finalName,
      symbol: finalSymbol,
      metadataUri,
      initialBuySol: body.initialBuySol ?? 0,
    });

    return NextResponse.json({
      ...built,
      metadataUri,
      rpcUrl: SOLANA_RPC_URL,
      cluster: SOLANA_CLUSTER,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to build official launch tx";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
