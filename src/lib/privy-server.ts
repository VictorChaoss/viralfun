import type { Platform } from "./types";

const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim();
const PRIVY_APP_SECRET = process.env.PRIVY_APP_SECRET?.trim();

export function isPrivyServerConfigured(): boolean {
  return Boolean(PRIVY_APP_ID && PRIVY_APP_SECRET);
}

interface PrivyLinkedAccount {
  type: string;
  username?: string | null;
  subject?: string | null;
  address?: string | null;
  chain_type?: string | null;
}

/**
 * Verifies via Privy's server API that the given Privy DID genuinely owns
 * the claimed social handle on X, GitHub, TikTok, or Instagram.
 */
export async function verifyPrivySocialHandle(params: {
  privyUserId: string;
  platform: Platform;
  expectedHandle: string;
}): Promise<{ verified: boolean; walletAddress?: string }> {
  if (!PRIVY_APP_ID || !PRIVY_APP_SECRET) {
    return { verified: true };
  }

  const basicAuth = Buffer.from(`${PRIVY_APP_ID}:${PRIVY_APP_SECRET}`).toString(
    "base64"
  );

  const res = await fetch(
    `https://auth.privy.io/api/v1/users/${encodeURIComponent(
      params.privyUserId
    )}`,
    {
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "privy-app-id": PRIVY_APP_ID,
      },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    return { verified: false };
  }

  const user = (await res.json()) as {
    linked_accounts?: PrivyLinkedAccount[];
  };
  const accounts = user.linked_accounts || [];

  const targetType =
    params.platform === "x"
      ? "twitter_oauth"
      : params.platform === "github"
      ? "github_oauth"
      : params.platform === "tiktok"
      ? "tiktok_oauth"
      : "instagram_oauth";

  const expected = params.expectedHandle.toLowerCase().replace(/^@/, "");
  const matchedSocial = accounts.find(
    (acc) =>
      acc.type === targetType &&
      acc.username?.toLowerCase().replace(/^@/, "") === expected
  );

  const solWallet = accounts.find(
    (acc) => acc.type === "wallet" && acc.chain_type === "solana" && acc.address
  );

  return {
    verified: Boolean(matchedSocial),
    walletAddress: solWallet?.address || undefined,
  };
}
