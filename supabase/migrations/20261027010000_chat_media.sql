-- Pulse · фото и видео в сообщениях
-- Примените файл через Supabase CLI (`supabase db push`) или в SQL Editor.

-- ─────────────────────────────────────────────
-- Вложения в сообщениях
-- ─────────────────────────────────────────────

alter table public.messages
  add column if not exists attachment_url text,
  add column if not exists attachment_type text;

alter table public.messages drop constraint if exists messages_attachment_type_check;
alter table public.messages
  add constraint messages_attachment_type_check check (
    (attachment_url is null and attachment_type is null)
    or (attachment_url is not null and attachment_type in ('image', 'video'))
  );

-- Сообщение может быть без текста, если в нём есть фото или видео.
alter table public.messages drop constraint if exists messages_content_length;
alter table public.messages
  add constraint messages_content_length check (char_length(content) <= 4000);

alter table public.messages drop constraint if exists messages_has_body;
alter table public.messages
  add constraint messages_has_body check (
    char_length(btrim(content)) > 0 or attachment_url is not null
  );

-- ─────────────────────────────────────────────
-- Storage: вложения чатов
-- ─────────────────────────────────────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-media',
  'chat-media',
  true,
  26214400,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Chat media is publicly readable" on storage.objects;
create policy "Chat media is publicly readable"
  on storage.objects for select
  using (bucket_id = 'chat-media');

drop policy if exists "Users can upload their own chat media" on storage.objects;
create policy "Users can upload their own chat media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own chat media" on storage.objects;
create policy "Users can delete their own chat media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'chat-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
