-- Welcome to Joe's: bell sounds the manager records or uploads (a voice,
-- music, a tone) to play when food is up and when it has waited too long.
-- Files live in a private storage bucket; the app serves them to paired
-- screens. Nothing here is readable from a browser directly.

create table if not exists public.jd_sounds (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  mime text not null check (mime ~ '^audio/[a-z0-9.+-]+'),
  size_bytes integer not null check (size_bytes between 1 and 2097152),
  path text not null unique,
  created_at timestamptz not null default now()
);
alter table public.jd_sounds enable row level security;

alter table public.jd_settings
  add column if not exists ready_sound_id uuid references public.jd_sounds (id) on delete set null,
  add column if not exists late_sound_id uuid references public.jd_sounds (id) on delete set null;

-- Private bucket, 2 MB per file, audio only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('joes-sounds', 'joes-sounds', false, 2097152,
        array['audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/x-m4a', 'audio/wav', 'audio/x-wav', 'audio/wave'])
on conflict (id) do nothing;
