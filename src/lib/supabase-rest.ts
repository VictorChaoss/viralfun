import type { CreatorClaimRecord, TradeRecord, ViralToken } from "./types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

export function hasSupabaseWriteAccess(): boolean {
  return Boolean(
    SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

function headers(prefer?: string): Record<string, string> {
  const key = SUPABASE_KEY || "";
  const h: Record<string, string> = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  };
  if (prefer) h.Prefer = prefer;
  return h;
}

export async function syncTokenToSupabase(token: ViralToken): Promise<void> {
  if (!hasSupabaseWriteAccess() || !SUPABASE_URL) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/viral_tokens`, {
      method: "POST",
      headers: headers("resolution=merge-duplicates,return=minimal"),
      body: JSON.stringify({
        id: token.id,
        name: token.name,
        ticker: token.ticker,
        platform: token.platform,
        canonical_url: token.canonicalUrl,
        url_hash: token.urlHash,
        mint_address: token.mintAddress,
        pool_address: token.poolAddress ?? null,
        on_chain: Boolean(token.onChain),
        cluster: token.cluster ?? "simulated",
        launch_tx_signature: token.launchTxSignature ?? null,
        creator_handle: token.creatorHandle,
        creator_display: token.creatorDisplay,
        creator_verified: token.creatorVerified,
        title: token.title,
        description: token.description,
        metrics_label: token.metricsLabel,
        stats: token.stats,
        virtual_sol_reserves: token.virtualSolReserves,
        virtual_token_reserves: token.virtualTokenReserves,
        real_sol_reserves: token.realSolReserves,
        graduation_sol: token.graduationSol,
        graduated: token.graduated,
        price_sol: token.priceSol,
        market_cap_usd: token.marketCapUsd,
        volume_24h_sol: token.volume24hSol,
        change_24h_pct: token.change24hPct,
        holders: token.holders,
        total_creator_fees_sol: token.totalCreatorFeesSol,
        claimed_creator_fees_sol: token.claimedCreatorFeesSol,
        unclaimed_creator_fees_sol: token.unclaimedCreatorFeesSol,
        launched_by: token.launchedBy,
        launched_at: token.launchedAt,
        price_history: token.priceHistory,
      }),
    });
  } catch {
    // Non-blocking sync
  }
}

export async function syncTradeToSupabase(trade: TradeRecord): Promise<void> {
  if (!hasSupabaseWriteAccess() || !SUPABASE_URL) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/viral_trades`, {
      method: "POST",
      headers: headers("resolution=merge-duplicates,return=minimal"),
      body: JSON.stringify({
        id: trade.id,
        token_id: trade.tokenId,
        side: trade.side,
        trader: trade.trader,
        sol_amount: trade.solAmount,
        token_amount: trade.tokenAmount,
        price_sol: trade.priceSol,
        creator_fee_sol: trade.creatorFeeSol,
        tx_signature: trade.txSignature,
        timestamp: trade.timestamp,
      }),
    });
  } catch {
    // Non-blocking sync
  }
}

export async function syncClaimToSupabase(
  claim: CreatorClaimRecord
): Promise<void> {
  if (!hasSupabaseWriteAccess() || !SUPABASE_URL) return;
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/creator_claims`, {
      method: "POST",
      headers: headers("resolution=merge-duplicates,return=minimal"),
      body: JSON.stringify({
        id: claim.id,
        platform: claim.platform,
        creator_handle: claim.creatorHandle,
        wallet_address: claim.walletAddress,
        amount_sol: claim.amountSol,
        amount_usd: claim.amountUsd,
        token_ids: claim.tokenIds,
        tx_signature: claim.txSignature,
        claimed_at: claim.claimedAt,
      }),
    });
  } catch {
    // Non-blocking sync
  }
}
