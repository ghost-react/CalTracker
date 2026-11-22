-- CalTracker Initial Schema Migration
-- Enables pg_trgm and pgvector extensions, creates tables, and sets up RLS policies

create extension if not exists "pg_trgm";
create extension if not exists "vector";

-- 1. Foods Table
create table if not exists foods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source text not null check (source in ('usda', 'off', 'ifct', 'curated', 'user')),
  owner_id uuid references auth.users(id) on delete cascade,
  kcal_100g numeric not null default 0,
  protein_100g numeric not null default 0,
  carbs_100g numeric not null default 0,
  fat_100g numeric not null default 0,
  default_serving_g numeric default 100,
  serving_label text default '100g',
  embedding vector(384),
  created_at timestamptz not null default now()
);

-- Trigram Index on foods.name for fast fuzzy search
create index if not exists idx_foods_name_trgm on foods using gin (name gin_trgm_ops);
create index if not exists idx_foods_owner on foods (owner_id);

-- 2. Profiles Table
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  units text not null default 'metric' check (units in ('metric', 'imperial')),
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  calorie_target numeric default 2000,
  protein_target numeric default 140,
  carbs_target numeric default 200,
  fat_target numeric default 65,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Meal Entries Table
create table if not exists meal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')),
  logged_at timestamptz not null default now(),
  photo_path text,
  sticker_path text,
  source text not null check (source in ('ai', 'manual')),
  created_at timestamptz not null default now()
);

create index if not exists idx_meal_entries_user_logged on meal_entries (user_id, logged_at desc);

-- 4. Meal Items Table
create table if not exists meal_items (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references meal_entries(id) on delete cascade,
  food_id uuid references foods(id) on delete set null,
  grams numeric not null check (grams > 0),
  kcal numeric not null default 0,
  protein numeric not null default 0,
  carbs numeric not null default 0,
  fat numeric not null default 0,
  ai_confidence numeric,
  user_edited boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_meal_items_entry on meal_items (entry_id);

-- 5. Scan Usage Table (Rate limiting / Quotas)
create table if not exists scan_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  scan_date date not null default current_date,
  scan_count integer not null default 1,
  created_at timestamptz not null default now(),
  constraint unique_user_scan_date unique (user_id, scan_date)
);

create index if not exists idx_scan_usage_user_date on scan_usage (user_id, scan_date);

-- ==============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- Ensures user data isolation: User A cannot read or write User B's data
-- ==============================================================================

alter table foods enable row level security;
alter table profiles enable row level security;
alter table meal_entries enable row level security;
alter table meal_items enable row level security;
alter table scan_usage enable row level security;

-- Foods Policies
-- Public/system foods (owner_id IS NULL) are readable by any authenticated or anon user.
-- Custom user foods (owner_id IS NOT NULL) are readable only by their owner.
create policy "Foods readable by all or owner"
  on foods for select
  using (owner_id is null or owner_id = auth.uid());

create policy "Users can insert own custom foods"
  on foods for insert
  with check (auth.uid() is not null and owner_id = auth.uid());

create policy "Users can update own custom foods"
  on foods for update
  using (auth.uid() is not null and owner_id = auth.uid())
  with check (auth.uid() is not null and owner_id = auth.uid());

create policy "Users can delete own custom foods"
  on foods for delete
  using (auth.uid() is not null and owner_id = auth.uid());

-- Profiles Policies
create policy "Users can read own profile"
  on profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Meal Entries Policies
create policy "Users can read own meal entries"
  on meal_entries for select
  using (auth.uid() = user_id);

create policy "Users can insert own meal entries"
  on meal_entries for insert
  with check (auth.uid() = user_id);

create policy "Users can update own meal entries"
  on meal_entries for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own meal entries"
  on meal_entries for delete
  using (auth.uid() = user_id);

-- Meal Items Policies
create policy "Users can read own meal items"
  on meal_items for select
  using (
    exists (
      select 1 from meal_entries
      where meal_entries.id = meal_items.entry_id
        and meal_entries.user_id = auth.uid()
    )
  );

create policy "Users can insert own meal items"
  on meal_items for insert
  with check (
    exists (
      select 1 from meal_entries
      where meal_entries.id = meal_items.entry_id
        and meal_entries.user_id = auth.uid()
    )
  );

create policy "Users can update own meal items"
  on meal_items for update
  using (
    exists (
      select 1 from meal_entries
      where meal_entries.id = meal_items.entry_id
        and meal_entries.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from meal_entries
      where meal_entries.id = meal_items.entry_id
        and meal_entries.user_id = auth.uid()
    )
  );

create policy "Users can delete own meal items"
  on meal_items for delete
  using (
    exists (
      select 1 from meal_entries
      where meal_entries.id = meal_items.entry_id
        and meal_entries.user_id = auth.uid()
    )
  );

-- Scan Usage Policies
create policy "Users can read own scan usage"
  on scan_usage for select
  using (auth.uid() = user_id);

create policy "Users can insert own scan usage"
  on scan_usage for insert
  with check (auth.uid() = user_id);

create policy "Users can update own scan usage"
  on scan_usage for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Trigger to create profile automatically on auth.users creation
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
