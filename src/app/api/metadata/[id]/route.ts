import { NextResponse } from "next/server";
import { findTokenByUrlHash, getTokenWithTrades } from "@/lib/store";

/**
 * Metaplex-compatible SPL Token JSON metadata endpoint for Meteora DBC tokens.
 * Supports lookup by token ID or urlHash.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { token: byId } = await getTokenWithTrades(id);
  const token = byId ?? (await findTokenByUrlHash(id));

  if (!token) {
    return NextResponse.json(
      {
        name: "viralpay 1-of-1 Token",
        symbol: "VPAY",
        description: "Canonical 1-of-1 viral link token launched on viralpay via Meteora DBC.",
        external_url: "https://viralpay.fun",
      },
      { status: 200 }
    );
  }

  return NextResponse.json({
    name: token.name,
    symbol: token.ticker,
    description: token.description,
    image: token.imageUrl || undefined,
    showName: true,
    createdOn: "https://viralpay.fun",
    external_url: token.canonicalUrl,
    website: token.canonicalUrl,
    ...(token.platform === "x" ? { twitter: token.canonicalUrl } : {}),
    ...(token.imageUrl
      ? {
          properties: {
            files: [{ uri: token.imageUrl, type: "image/png" }],
            category: "image",
          },
        }
      : {}),
    attributes: [
      { trait_type: "Launchpad", value: "viralpay" },
      { trait_type: "Canonical URL", value: token.canonicalUrl },
      { trait_type: "Platform", value: token.platform },
      { trait_type: "Original Creator", value: token.creatorDisplay },
      { trait_type: "URL Lock Hash", value: token.urlHash },
    ],
  });
}
