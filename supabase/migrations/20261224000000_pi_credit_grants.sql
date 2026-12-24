-- SECURITY FIX (2026-12-24 audit, high): Pi credit grants must be
-- recorded once per payment, atomically, so the same Pi payment can
-- never credit an account twice — not even with two requests racing
-- at the same moment. Approved by Saif 2026-12-24: one new table and
-- one new function only; no existing table or data is changed.
--
-- Apply in the Supabase dashboard SQL editor (project saifmas) or via
-- `supabase db push`. Safe to re-run: everything is IF NOT EXISTS /
-- CREATE OR REPLACE, and grants already recorded are never touched.

create table if not exists public.pi_credit_grants (
  payment_id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  pi_uid text not null,
  plan_id text not null check (plan_id in ('student', 'creators')),
  credits integer not null default 0 check (credits >= 0),
  created_at timestamptz not null default now()
);

-- Locked down in the same change that creates it: RLS on, no policy
-- for anon/authenticated, service_role (the server) only. The table
-- holds internal identifiers and balances, so visitors must never
-- read it.
alter table public.pi_credit_grants enable row level security;
revoke all on public.pi_credit_grants from anon, authenticated;
grant all on public.pi_credit_grants to service_role;

-- Atomic grant: insert the grant record and apply the credit/plan in
-- ONE transaction. If the payment was already granted, the primary
-- key conflict makes the whole thing a no-op and returns false, so a
-- duplicate or racing request can never credit twice.
-- Returns true only when this call performed the grant.
create or replace function public.grant_pi_credits(
  p_payment_id text,
  p_user_id uuid,
  p_pi_uid text,
  p_plan_id text,
  p_credits integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.pi_credit_grants (payment_id, user_id, pi_uid, plan_id, credits)
  values (p_payment_id, p_user_id, p_pi_uid, p_plan_id, p_credits)
  on conflict (payment_id) do nothing;

  if not found then
    -- Already granted earlier: never credit a second time.
    return false;
  end if;

  if p_plan_id = 'creators' then
    insert into public.user_profiles (user_id, credits, plan_type)
    values (p_user_id, 10, 'pro')
    on conflict (user_id) do update
      set plan_type = 'pro', updated_at = now();
  else
    insert into public.user_profiles (user_id, credits, plan_type)
    values (p_user_id, 10 + p_credits, 'free')
    on conflict (user_id) do update
      set credits = public.user_profiles.credits + p_credits,
          updated_at = now();
  end if;

  return true;
end;
$$;

-- Server only: the browser (anon/authenticated) must never call this.
revoke all on function public.grant_pi_credits(text, uuid, text, text, integer)
  from public, anon, authenticated;
grant execute on function public.grant_pi_credits(text, uuid, text, text, integer)
  to service_role;
