-- 002_mathflow.sql — Mathflow schema extensions and RLS policies
-- Run in the Supabase SQL editor after initial setup

-- Extend conversations
alter table if exists conversations
  add column if not exists summary_text text,
  add column if not exists session_profile jsonb default '{}'::jsonb;

-- Extend messages
alter table if exists messages
  add column if not exists tool_calls jsonb default '[]'::jsonb,
  add column if not exists career_link jsonb default '{}'::jsonb;

-- New tables
create table if not exists user_stats (
  user_id uuid primary key references auth.users on delete cascade,
  total_xp integer default 0,
  current_streak integer default 0,
  longest_streak integer default 0,
  last_active_date date,
  daily_challenge_streak integer default 0,
  last_challenge_date date,
  problems_solved integer default 0
);

create extension if not exists pgcrypto;

create table if not exists exam_problems (
  id uuid primary key default gen_random_uuid(),
  topic text not null,
  difficulty integer check (difficulty between 1 and 5),
  question_latex text not null,
  answer_latex text not null,
  exam_tags text[] default '{}'
);

create table if not exists exam_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users,
  exam_mode text,
  score integer,
  total integer,
  time_taken_seconds integer,
  topic_breakdown jsonb,
  gap_analysis text,
  created_at timestamptz default now()
);

create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  exam_track text,
  member_count integer default 0,
  created_at timestamptz default now()
);

create table if not exists room_members (
  room_id uuid references rooms(id) on delete cascade,
  user_id uuid references auth.users,
  joined_at timestamptz default now(),
  primary key (room_id, user_id)
);

create table if not exists room_posts (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  user_id uuid references auth.users,
  problem_latex text,
  solution_latex text,
  explanation text,
  upvotes integer default 0,
  moderation_status text default 'pending' check (moderation_status in ('pending','approved','rejected')),
  created_at timestamptz default now()
);

create table if not exists daily_challenges (
  id uuid primary key default gen_random_uuid(),
  date date unique not null,
  problem_id uuid references exam_problems(id),
  completions integer default 0
);

create table if not exists challenge_completions (
  user_id uuid references auth.users,
  challenge_id uuid references daily_challenges(id),
  completed_at timestamptz default now(),
  time_taken_seconds integer,
  primary key (user_id, challenge_id)
);

-- RLS: ensure users can only access their own conversations/messages/stats
-- Conversations: owner_id column must exist on conversations table (create if missing)
alter table if exists conversations add column if not exists owner_id uuid references auth.users;

-- Add RLS policy for conversations
alter table conversations enable row level security;
create policy if not exists "conversations_is_owner" on conversations
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Messages: ensure sender_id exists
alter table if exists messages add column if not exists sender_id uuid references auth.users;
alter table messages enable row level security;
create policy if not exists "messages_sender_is_owner" on messages
  for all using (sender_id = auth.uid()) with check (sender_id = auth.uid());

-- user_stats: only owner can read/write
alter table user_stats enable row level security;
create policy if not exists "user_stats_is_owner" on user_stats
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- room_posts: public read, writes require authenticated user
alter table room_posts enable row level security;
create policy if not exists "room_posts_public_read" on room_posts
  for select using (true);
create policy if not exists "room_posts_authenticated_insert" on room_posts
  for insert with check (user_id = auth.uid());

-- Basic indexes
create index if not exists idx_room_posts_room_id on room_posts(room_id);
create index if not exists idx_exam_problems_topic on exam_problems(topic);

-- End of migration
