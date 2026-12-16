# viralpay — Own the Moment. Pay the Creator. Zero Vamps.

**Own the moment. Pay the creator. Zero vamps.**  
Paste any viral **X (Twitter), GitHub repo, TikTok, or Instagram** link to mint the single canonical 1-of-1 token on Solana. 1 Post = 1 Coin. Zero vamps. Automated creator fees stream straight to the verified original author.

## Features

- **1-of-1 Canonical URL Lock (Zero Vamps):** Strict URL canonicalizer (`src/lib/canonicalize.ts`) strips tracking params, normalizes domains, and computes a deterministic URL lock hash enforced both in the app and by a `UNIQUE(url_hash)` Postgres constraint in Supabase.
- **Live Embedded Media on Every Coin Page:** Clicking any coin opens its trading terminal (`/token/[id]`) with the actual **TikTok video player**, **Instagram Reel/Post embed**, **X/Twitter dark embed**, or **live GitHub repository stats** right on screen alongside the bonding curve chart & swap terminal.
- **Meteora Dynamic Bonding Curve (DBC) Devnet Ready:** Full `@meteora-ag/dynamic-bonding-curve-sdk` integration (`src/lib/solana/meteora-dbc.ts`) with `createPool`, `createPoolWithFirstBuy`, `swap2`, `claimCreatorTradingFeeToReceiver`, Metaplex JSON metadata (`/api/metadata/[id]`), and Phantom/Solflare wallet signing.
- **Zero-Crypto Creator Claim Portal (`/claim`):** Powered by **Privy** OAuth (X, GitHub, TikTok, Instagram) + embedded Solana wallets, with an instant local demo mode when `NEXT_PUBLIC_PRIVY_APP_ID` is not set.
- **Supabase Postgres Schema:** Production SQL migration in `supabase/migrations/001_init_viral_fun.sql` with RLS policies and indexes.

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Activate Real Solana Devnet Launches (Meteora DBC)

1. Run the one-command Devnet config bootstrap:
   ```bash
   npm run setup:devnet
   ```
2. Copy the printed `METEORA_DBC_CONFIG_PUBKEY`, `VIRAL_CREATOR_AUTHORITY_SECRET`, and `NEXT_PUBLIC_LAUNCHPAD_ADAPTER=meteora-dbc` into `.env.local`.
3. Restart `npm run dev`, switch Phantom/Solflare to **Solana Devnet**, and launch real SPL tokens on Meteora DBC!

## Activate Live Privy OAuth + Embedded Solana Wallets

1. Create an app at [dashboard.privy.io](https://dashboard.privy.io) and enable **X, GitHub, TikTok, Instagram** login + **Embedded Solana Wallets**.
2. Set `NEXT_PUBLIC_PRIVY_APP_ID=...` in `.env.local`.
