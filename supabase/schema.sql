-- HBPlus Auth: database setup
-- Run this once in the Supabase SQL Editor.

-- 1) Profiles table (one row per signed-in user)
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('admin','user')),
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

-- 2) Helper: is the current user an admin?
create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

-- 3) Row Level Security policies
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "admin reads all" on public.profiles;
create policy "admin reads all" on public.profiles
  for select using (public.is_admin());

-- 4) Domain restriction (server-side enforcement)
-- Rejects any signup whose email is not from the allowed domain.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) not like '%@hbplus.fit' then
    raise exception 'DOMAIN_NOT_ALLOWED';
  end if;

  insert into public.profiles (id, email, full_name, avatar_url)
  values (new.id, new.email,
          new.raw_user_meta_data->>'full_name',
          new.raw_user_meta_data->>'avatar_url');
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- 5) Make a user admin (run manually):
-- update public.profiles set role = 'admin' where email = 'you@hbplus.fit';