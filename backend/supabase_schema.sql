-- CineForge AI v1 — 5+ User Zero-Cost Schema (Supabase Free Tier)
-- Run in Supabase SQL Editor during Week 4 deployment

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled Story',
  workflow text not null check (workflow in ('story', 'script', 'video_vfx')),
  scene_graph jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default current_date,
  prompt_count int not null default 0,
  primary key (user_id, usage_date)
);

alter table public.projects enable row level security;
alter table public.ai_usage enable row level security;

create policy "Users manage only their own projects"
  on public.projects for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users view only their own AI quota"
  on public.ai_usage for select
  using (auth.uid() = user_id);
