-- Food Images Table for Reference Images / Typed Entries (Add-on Tasks A.1 to A.7)
-- Caches AI-generated sticker-style illustrations across users.

create table if not exists food_images (
  id uuid primary key default gen_random_uuid(),
  food_key text not null,
  food_id uuid references foods(id) on delete set null,
  prompt_version text not null default 'v1',
  model text not null,
  image_path text,
  status text not null check (status in ('pending', 'ready', 'failed', 'blocked')),
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  constraint unique_food_key_prompt_version unique (food_key, prompt_version)
);

create index if not exists idx_food_images_key_version on food_images (food_key, prompt_version);
create index if not exists idx_food_images_status on food_images (status);

-- ==============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- Signed-in users can read rows where status = 'ready'; only the service role
-- can insert, update, or delete. Non-ready rows (pending, failed, blocked) are
-- completely inaccessible to regular users.
-- ==============================================================================

alter table food_images enable row level security;

-- Read policy: only ready images are visible to clients
create policy "Users can read ready food images"
  on food_images for select
  to authenticated, anon
  using (status = 'ready');

-- Write policies: No client user (authenticated or anon) can insert, update, or delete
-- (By default in Supabase, when RLS is enabled and no insert/update/delete policies exist,
-- non-service-role clients cannot mutate rows).
