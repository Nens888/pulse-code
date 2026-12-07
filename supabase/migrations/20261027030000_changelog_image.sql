-- Pulse · обложка записи devblog
-- Примените файл через Supabase CLI (`supabase db push`) или в SQL Editor.
-- Выполняется после 20261027000000_admin_and_changelog.sql.

alter table public.changelog_entries
  add column if not exists image_url text;

alter table public.changelog_entries
  drop constraint if exists changelog_image_url_length;

alter table public.changelog_entries
  add constraint changelog_image_url_length check (
    image_url is null or char_length(image_url) <= 500
  );

comment on column public.changelog_entries.image_url is
  'Публичная ссылка на картинку-обложку записи (Storage bucket media).';
