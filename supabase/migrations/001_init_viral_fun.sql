-- viral.fun Supabase Postgres Schema (applied to project zuqgcisltyclttgmpwic)
create table if not exists public.viral_tokens (
  id text primary key,
  name text not null,
  ticker text not null,
  platform text not null check (platform in ('x', 'github', 'tiktok', 'instagram')),
  canonical_url text not null unique,
  url_hash text not null unique,
  mint_address text not null unique,
  pool_address text,
  on_chain boolean not null default false,
  cluster text not null default 'simulated',
  launch_tx_signature text,
  creator_handle text not null,
  creator_display text not null,
  creator_verified boolean not null default false,
  title text not null,
  description text not null default '',
  metrics_label text not null default '',
  stats jsonb not null default '{}'::jsonb,
  virtual_sol_reserves double precision not null default 30,
  virtual_token_reserves double precision not null default 1073000000,
  real_sol_reserves double precision not null default 0,
  graduation_sol double precision not null default 85,
  graduated boolean not null default false,
  price_sol double precision not null default 0,
  market_cap_usd double precision not null default 0,
  volume_24h_sol double precision not null default 0,
  change_24h_pct double precision not null default 0,
  holders integer not null default 1,
  total_creator_fees_sol double precision not null default 0,
  claimed_creator_fees_sol double precision not null default 0,
  unclaimed_creator_fees_sol double precision not null default 0,
  launched_by text not null default 'FirstMover...1of1',
  launched_at bigint not null,
  price_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_viral_tokens_platform on public.viral_tokens (platform);
create index if not exists idx_viral_tokens_creator_handle on public.viral_tokens (creator_handle);
create index if not exists idx_viral_tokens_launched_at on public.viral_tokens (launched_at desc);

create table if not exists public.viral_trades (
  id text primary key,
  token_id text not null references public.viral_tokens(id) on delete cascade,
  side text not null check (side in ('buy', 'sell')),
  trader text not null,
  sol_amount double precision not null,
  token_amount bigint not null,
  price_sol double precision not null,
  creator_fee_sol double precision not null default 0,
  tx_signature text not null,
  timestamp bigint not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_viral_trades_token_ts on public.viral_trades (token_id, timestamp desc);

create table if not exists public.creator_claims (
  id text primary key,
  platform text not null check (platform in ('x', 'github', 'tiktok', 'instagram')),
  creator_handle text not null,
  wallet_address text not null,
  amount_sol double precision not null,
  amount_usd double precision not null,
  token_ids text[] not null default '{}',
  tx_signature text not null,
  claimed_at bigint not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_creator_claims_handle on public.creator_claims (creator_handle, claimed_at desc);

alter table public.viral_tokens enable row level security;
alter table public.viral_trades enable row level security;
alter table public.creator_claims enable row level security;

create policy "Public read viral tokens"
  on public.viral_tokens for select
  to anon, authenticated
  using (true);

create policy "Public read viral trades"
  on public.viral_trades for select
  to anon, authenticated
  using (true);

create policy "Public read creator claims"
  on public.creator_claims for select
  to anon, authenticated
  using (true);
