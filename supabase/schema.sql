-- Esquema SQL para Geografía (Supabase)
-- Ejecuta este archivo en el SQL Editor de tu proyecto Supabase cuando quieras activar la sincronización en la nube.

create extension if not exists "pgcrypto";

-- 1. Perfil básico de usuario (vinculado a auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Historial de partidas / puntuaciones (Países, Capitales y Ciudades por región)
create table if not exists public.quiz_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  region_id text not null,
  quiz_mode text not null check (quiz_mode in ('countries', 'capitals', 'cities')),
  score_percent numeric(5, 2) not null check (score_percent >= 0 and score_percent <= 100),
  duration_ms integer not null check (duration_ms >= 0),
  total_items integer not null check (total_items > 0),
  first_try_count integer not null default 0,
  mistakes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_quiz_scores_user_region
  on public.quiz_scores (user_id, region_id, quiz_mode, score_percent desc, duration_ms asc);

-- 3. Quizzes personalizados guardados por el usuario
create table if not exists public.custom_quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  quiz_mode text not null check (quiz_mode in ('countries', 'capitals', 'cities')),
  item_ids text[] not null,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.quiz_scores enable row level security;
alter table public.custom_quizzes enable row level security;

-- Políticas de profiles
create policy "Los usuarios pueden ver su propio perfil"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Los usuarios pueden crear/editar su propio perfil"
  on public.profiles for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Políticas de quiz_scores
create policy "Los usuarios ven sus propias puntuaciones"
  on public.quiz_scores for select
  using (auth.uid() = user_id);

create policy "Los usuarios insertan sus propias puntuaciones"
  on public.quiz_scores for insert
  with check (auth.uid() = user_id);

-- Políticas de custom_quizzes
create policy "Ver quizzes propios o públicos"
  on public.custom_quizzes for select
  using (auth.uid() = user_id or is_public = true);

create policy "Gestionar quizzes propios"
  on public.custom_quizzes for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
