-- Add coin image_url, creator bio verification table, and public token-images storage bucket
alter table public.viral_tokens
  add column if not exists image_url text;

create table if not exists public.creator_verifications (
  id text primary key,
  platform text not null check (platform in ('x', 'github', 'tiktok', 'instagram')),
  creator_handle text not null,
  code text not null,
  wallet_address text,
  verified boolean not null default false,
  expires_at bigint not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_creator_verifications_lookup
  on public.creator_verifications (platform, creator_handle, created_at desc);

alter table public.creator_verifications enable row level security;

insert into storage.buckets (id, name, public)
values ('token-images', 'token-images', true)
on conflict (id) do nothing;

create policy "Public read token images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'token-images');
