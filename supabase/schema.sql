-- Run this script in the Supabase SQL Editor.
-- 1) Create an administrator account in Supabase Authentication (email + password).
-- 2) Copy that user's UUID from Authentication > Users.
-- 3) Replace YOUR_AUTH_USER_UUID below and run the INSERT statement separately.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.site_content (
  id text primary key,
  content jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.site_content enable row level security;

-- An authenticated user can only see their own admin membership.
create policy "Admins can verify their own membership"
on public.admin_users for select to authenticated
using (auth.uid() = user_id);

-- Public visitors can read published portfolio content.
create policy "Anyone can read portfolio content"
on public.site_content for select to anon, authenticated
using (id = 'portfolio');

-- Only authenticated users listed in admin_users can create or update portfolio content.
create policy "Admins can insert portfolio content"
on public.site_content for insert to authenticated
with check (
  id = 'portfolio' and exists (
    select 1 from public.admin_users where user_id = auth.uid()
  )
);

create policy "Admins can update portfolio content"
on public.site_content for update to authenticated
using (
  id = 'portfolio' and exists (
    select 1 from public.admin_users where user_id = auth.uid()
  )
)
with check (
  id = 'portfolio' and exists (
    select 1 from public.admin_users where user_id = auth.uid()
  )
);

insert into public.site_content (id, content)
values ('portfolio', '{
  "heroIntro": "I build thoughtful digital experiences through clean interfaces, practical problem-solving and a passion for technology.",
  "aboutText": "I am an IT professional with a Bachelor of Computer Applications background and hands-on experience in frontend development and IT support."
}'::jsonb)
on conflict (id) do nothing;

-- After creating the Auth user, run this with the real UUID:
-- insert into public.admin_users (user_id) values ('YOUR_AUTH_USER_UUID');

-- Public profile-photo bucket. Uploads and changes are restricted to admins.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-assets', 'portfolio-assets', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

create policy "Public can view portfolio photos"
on storage.objects for select to public
using (bucket_id = 'portfolio-assets');

create policy "Portfolio admins can upload photos"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'portfolio-assets' and exists (
    select 1 from public.admin_users where user_id = auth.uid()
  )
);

create policy "Portfolio admins can update photos"
on storage.objects for update to authenticated
using (
  bucket_id = 'portfolio-assets' and exists (
    select 1 from public.admin_users where user_id = auth.uid()
  )
)
with check (
  bucket_id = 'portfolio-assets' and exists (
    select 1 from public.admin_users where user_id = auth.uid()
  )
);

create policy "Portfolio admins can delete photos"
on storage.objects for delete to authenticated
using (
  bucket_id = 'portfolio-assets' and exists (
    select 1 from public.admin_users where user_id = auth.uid()
  )
);
