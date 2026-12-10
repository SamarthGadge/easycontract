-- EasyContract — PostgreSQL schema with Row Level Security (Supabase)

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null unique,
  phone text,
  aadhaar_last4 char(4),
  pan_masked text,
  upi_id text,
  trust_score int not null default 50 check (trust_score between 0 and 100),
  created_at timestamptz not null default now()
);

create table if not exists public.contracts (
  id text primary key check (id ~ '^EC-\d{4}-\d{4,}$'),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  template text not null check (template in ('freelance', 'rental', 'loan', 'event', 'custom')),
  party_a_name text not null,
  party_a_email text not null,
  party_b_name text not null,
  party_b_email text not null,
  value_inr numeric(14, 2) not null check (value_inr >= 0),
  advance_percent int not null default 0 check (advance_percent between 0 and 100),
  deliverables text not null,
  deadline date,
  clauses jsonb not null default '[]'::jsonb,
  cool_off boolean not null default false,
  vault_mode boolean not null default false,
  language text not null default 'en' check (language in ('en', 'hi', 'mr')),
  source_chat text,
  fairness_score int,
  content_hash char(64) not null,
  pdf_sha256 char(64)[] not null default '{}',
  version int not null default 1,
  status text not null default 'awaiting_signatures'
    check (status in ('awaiting_signatures', 'partially_signed', 'executed', 'disputed', 'closed')),
  created_at timestamptz not null default now(),
  executed_at timestamptz,
  closed_at timestamptz,
  constraint vault_discards_chat check (not vault_mode or source_chat is null)
);

create table if not exists public.contract_signatures (
  id uuid primary key default gen_random_uuid(),
  contract_id text not null references public.contracts (id) on delete cascade,
  party char(1) not null check (party in ('A', 'B')),
  signer_id uuid references public.profiles (id),
  signer_name text not null,
  signed_hash char(64) not null,
  webauthn_credential_id text not null,
  webauthn_mode text not null check (webauthn_mode in ('platform', 'simulated')),
  ecdsa_public_key text not null,
  ecdsa_signature text not null,
  gps_lat double precision,
  gps_lng double precision,
  gps_accuracy double precision,
  ip_address inet,
  device_fingerprint jsonb not null,
  liveness_clip_sha256 char(64),
  liveness_otp char(4),
  signed_at timestamptz not null default now(),
  unique (contract_id, party, signed_hash)
);

create table if not exists public.hash_chained_audit_logs (
  id bigint generated always as identity primary key,
  contract_id text not null references public.contracts (id) on delete cascade,
  seq int not null,
  event_type text not null,
  label text not null,
  actor text not null,
  event_data jsonb not null,
  prev_hash char(64) not null,
  event_hash char(64) not null unique,
  created_at timestamptz not null default now(),
  unique (contract_id, seq)
);

create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  contract_id text not null references public.contracts (id) on delete cascade,
  title text not null,
  amount_inr numeric(14, 2) not null check (amount_inr >= 0),
  due_date date,
  status text not null default 'pending' check (status in ('pending', 'paid')),
  txn_ref text,
  paid_at timestamptz
);

create index if not exists contracts_party_a_idx on public.contracts (party_a_email);
create index if not exists contracts_party_b_idx on public.contracts (party_b_email);
create index if not exists audit_contract_idx on public.hash_chained_audit_logs (contract_id, seq);

-- Audit logs are append-only: block updates and deletes for everyone.
create or replace function public.forbid_audit_mutation() returns trigger language plpgsql as $$
begin
  raise exception 'hash_chained_audit_logs is append-only';
end;
$$;

drop trigger if exists audit_no_update on public.hash_chained_audit_logs;
create trigger audit_no_update before update or delete on public.hash_chained_audit_logs
  for each row execute function public.forbid_audit_mutation();

-- Helper: is the current user a party to this contract?
create or replace function public.is_contract_party(cid text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.contracts c
    where c.id = cid
      and (c.owner_id = auth.uid()
        or c.party_a_email = (auth.jwt() ->> 'email')
        or c.party_b_email = (auth.jwt() ->> 'email'))
  );
$$;

alter table public.profiles enable row level security;
alter table public.contracts enable row level security;
alter table public.contract_signatures enable row level security;
alter table public.hash_chained_audit_logs enable row level security;
alter table public.milestones enable row level security;

-- profiles
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles for insert with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- contracts: parties may read; only the owner creates; parties may update lifecycle state
create policy "contracts_select_party" on public.contracts for select using (public.is_contract_party(id));
create policy "contracts_insert_owner" on public.contracts for insert with check (owner_id = auth.uid());
create policy "contracts_update_party" on public.contracts for update using (public.is_contract_party(id)) with check (public.is_contract_party(id));

-- signatures: parties read; a signer may only insert their own signature
create policy "signatures_select_party" on public.contract_signatures for select using (public.is_contract_party(contract_id));
create policy "signatures_insert_self" on public.contract_signatures for insert
  with check (signer_id = auth.uid() and public.is_contract_party(contract_id));

-- audit logs: parties read and append (no update/delete — enforced by trigger)
create policy "audit_select_party" on public.hash_chained_audit_logs for select using (public.is_contract_party(contract_id));
create policy "audit_insert_party" on public.hash_chained_audit_logs for insert with check (public.is_contract_party(contract_id));

-- milestones
create policy "milestones_select_party" on public.milestones for select using (public.is_contract_party(contract_id));
create policy "milestones_write_party" on public.milestones for all
  using (public.is_contract_party(contract_id)) with check (public.is_contract_party(contract_id));

-- Public verification: expose only non-sensitive integrity fields through a view.
create or replace view public.public_contract_verification
with (security_invoker = false) as
  select c.id, c.title, c.status, c.version, c.content_hash, c.pdf_sha256, c.executed_at
  from public.contracts c;

grant select on public.public_contract_verification to anon, authenticated;
