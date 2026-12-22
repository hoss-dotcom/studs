-- =====================================================================
-- Studs schema. Paste this whole file into Supabase > SQL Editor > Run.
-- Safe to run more than once.
-- =====================================================================

-- ---------- Who is allowed in ----------
-- Anyone can make an account, but they see NOTHING until they enter
-- the team's invite code. Members are stored here.
create table if not exists public.members (
  user_id uuid primary key references auth.users on delete cascade,
  joined_at timestamptz default now()
);

create table if not exists public.invite_codes (
  code text primary key
);

-- 👇 CHANGE THIS to your own secret code, and share it with your team
insert into public.invite_codes (code) values ('BRICK2026')
on conflict do nothing;

-- Helper: is the logged-in user a member?
create or replace function public.is_member()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.members where user_id = auth.uid());
$$;

-- Called by the app right after sign-up. Joins you if the code is right.
create or replace function public.redeem_invite(invite text)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then return false; end if;
  if not exists (select 1 from public.invite_codes
                 where upper(regexp_replace(code, '[^A-Za-z0-9]', '', 'g'))
                     = upper(regexp_replace(invite, '[^A-Za-z0-9]', '', 'g'))) then
    return false;
  end if;
  insert into public.members (user_id) values (auth.uid()) on conflict do nothing;
  return true;
end;
$$;

-- Lets the sign-up screen check the code before making the account
create or replace function public.invite_valid(invite text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.invite_codes
                 where upper(regexp_replace(code, '[^A-Za-z0-9]', '', 'g'))
                     = upper(regexp_replace(invite, '[^A-Za-z0-9]', '', 'g')));
$$;

-- Lets the sign-up screen say "that username is taken" before trying
-- (plpgsql, because the profiles table is created further down this file)
create or replace function public.username_taken(name text)
returns boolean
language plpgsql stable security definer set search_path = public
as $$
begin
  return exists (select 1 from public.profiles where lower(username) = lower(name));
end;
$$;

-- ---------- Profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null unique,
  avatar_url text,
  name_color text default '#ffffff',
  status text default '',
  theme jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

-- Auto-create a profile when someone signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)))
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Channels ----------
create table if not exists public.channels (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  emoji text default '💬',
  position int default 0,
  created_at timestamptz default now()
);

insert into public.channels (name, emoji, position) values
  ('general', '💬', 0),
  ('scripting', '📜', 1),
  ('building', '🧱', 2),
  ('bugs', '🐛', 3),
  ('memes', '😂', 4)
on conflict (name) do nothing;

-- ---------- Messages ----------
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels on delete cascade,
  user_id uuid not null references public.profiles on delete cascade default auth.uid(),
  content text default '',
  attachment_url text,
  attachment_type text check (attachment_type in ('image', 'gif', 'sticker', 'file')),
  created_at timestamptz default now()
);
create index if not exists messages_channel_time on public.messages (channel_id, created_at);

-- ---------- Stickers ----------
create table if not exists public.stickers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null,
  created_by uuid references public.profiles default auth.uid(),
  created_at timestamptz default now()
);

-- =====================================================================
-- Row Level Security: only members can see/do anything
-- =====================================================================
alter table public.members         enable row level security;
alter table public.invite_codes    enable row level security;
alter table public.profiles        enable row level security;
alter table public.channels        enable row level security;
alter table public.messages        enable row level security;
alter table public.stickers        enable row level security;

-- (members and invite_codes have no policies, so the app can't read or edit them directly)

drop policy if exists "members read profiles" on public.profiles;
create policy "members read profiles" on public.profiles
  for select using (public.is_member());
drop policy if exists "edit own profile" on public.profiles;
create policy "edit own profile" on public.profiles
  for update using (public.is_member() and id = auth.uid());

drop policy if exists "members read channels" on public.channels;
create policy "members read channels" on public.channels
  for select using (public.is_member());
drop policy if exists "members create channels" on public.channels;
create policy "members create channels" on public.channels
  for insert with check (public.is_member());

drop policy if exists "members read messages" on public.messages;
create policy "members read messages" on public.messages
  for select using (public.is_member());
drop policy if exists "members send messages" on public.messages;
create policy "members send messages" on public.messages
  for insert with check (public.is_member() and user_id = auth.uid());
drop policy if exists "delete own messages" on public.messages;
create policy "delete own messages" on public.messages
  for delete using (public.is_member() and user_id = auth.uid());

drop policy if exists "members read stickers" on public.stickers;
create policy "members read stickers" on public.stickers
  for select using (public.is_member());
drop policy if exists "members add stickers" on public.stickers;
create policy "members add stickers" on public.stickers
  for insert with check (public.is_member() and created_by = auth.uid());
drop policy if exists "delete own stickers" on public.stickers;
create policy "delete own stickers" on public.stickers
  for delete using (public.is_member() and created_by = auth.uid());

-- =====================================================================
-- Realtime: push new messages/profile changes to everyone live
-- =====================================================================
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.profiles;
exception when duplicate_object then null;
end $$;

-- =====================================================================
-- Storage bucket for screenshots, gifs, stickers, avatars
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit)
values ('uploads', 'uploads', true, 10485760) -- 10 MB per file
on conflict (id) do nothing;

drop policy if exists "members upload" on storage.objects;
create policy "members upload" on storage.objects
  for insert with check (bucket_id = 'uploads' and public.is_member());
drop policy if exists "members delete own uploads" on storage.objects;
create policy "members delete own uploads" on storage.objects
  for delete using (bucket_id = 'uploads' and owner = auth.uid());
