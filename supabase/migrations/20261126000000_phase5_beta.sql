-- ==============================================================================
-- CalTracker Phase 5: Beta Launch Schema Migration
-- Tables: beta_invites, feedback
-- ==============================================================================

-- 1. Beta Invites Table (Invite-Only Access)
create table if not exists beta_invites (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,        -- SHA-256 hash of uppercase trimmed invite code
  is_used boolean not null default false,
  used_by uuid references auth.users(id) on delete set null,
  used_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_beta_invites_hash on beta_invites(code_hash);
create index if not exists idx_beta_invites_status on beta_invites(is_used, expires_at);

-- 2. Feedback Table (In-App User Feedback)
create table if not exists feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  activity text not null,                -- e.g. "scanning meal", "manual search", "portion editing"
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null,
  screenshot_path text,                  -- storage path to sanitized screenshot (no PII)
  created_at timestamptz not null default now()
);

create index if not exists idx_feedback_created_at on feedback(created_at desc);

-- ==============================================================================
-- Row-Level Security (RLS) Policies
-- ==============================================================================

alter table beta_invites enable row level security;
alter table feedback enable row level security;

-- beta_invites policies:
-- Only service_role can create, update, or delete invite codes.
-- Clients can query via service_role API or verified RPC.
create policy "Beta invites can only be modified by service role"
  on beta_invites for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- feedback policies:
-- Authenticated and anonymous beta users can submit feedback.
create policy "Users can insert feedback"
  on feedback for insert
  with check (true);

-- Only admin/service_role can view submitted feedback.
create policy "Only service role can read feedback"
  on feedback for select
  using (auth.role() = 'service_role');
