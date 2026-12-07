-- Pulse · закрепления, ответы и жалобы
-- Примените файл через Supabase CLI (`supabase db push`) или в SQL Editor
-- после миграции 20261029000000_maintenance_mode.sql.
--
-- Здесь появляются:
--   • ответы на сообщения и комментарии (reply_to_id);
--   • закреплённые диалоги (conversation_pins);
--   • закреплённые сообщения внутри чата (message_pins);
--   • жалобы на посты (post_reports) и право админа удалять любой пост.

-- ─────────────────────────────────────────────
-- Ответы на сообщения
-- ─────────────────────────────────────────────

alter table public.messages
  add column if not exists reply_to_id uuid;

alter table public.messages drop constraint if exists messages_reply_to_id_fkey;
alter table public.messages
  add constraint messages_reply_to_id_fkey
  foreign key (reply_to_id) references public.messages (id) on delete set null;

create index if not exists messages_reply_to_id_idx
  on public.messages (reply_to_id);

-- ─────────────────────────────────────────────
-- Ответы на комментарии
-- ─────────────────────────────────────────────

alter table public.comments
  add column if not exists reply_to_id uuid;

alter table public.comments drop constraint if exists comments_reply_to_id_fkey;
alter table public.comments
  add constraint comments_reply_to_id_fkey
  foreign key (reply_to_id) references public.comments (id) on delete set null;

create index if not exists comments_reply_to_id_idx
  on public.comments (reply_to_id);

-- ─────────────────────────────────────────────
-- Закреплённые диалоги (у каждого пользователя свои)
-- ─────────────────────────────────────────────

create table if not exists public.conversation_pins (
  user_id uuid not null references public.profiles (id) on delete cascade,
  partner_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, partner_id),
  constraint conversation_pins_no_self check (user_id <> partner_id)
);

create index if not exists conversation_pins_user_idx
  on public.conversation_pins (user_id, created_at desc);

alter table public.conversation_pins enable row level security;

drop policy if exists "Users can read their pinned conversations" on public.conversation_pins;
create policy "Users can read their pinned conversations"
  on public.conversation_pins for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can pin their conversations" on public.conversation_pins;
create policy "Users can pin their conversations"
  on public.conversation_pins for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can unpin their conversations" on public.conversation_pins;
create policy "Users can unpin their conversations"
  on public.conversation_pins for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, delete on public.conversation_pins to authenticated;

-- ─────────────────────────────────────────────
-- Закреплённые сообщения (общие для собеседников)
-- ─────────────────────────────────────────────

create table if not exists public.message_pins (
  message_id uuid primary key references public.messages (id) on delete cascade,
  pinned_by uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.message_pins enable row level security;

drop policy if exists "Chat participants can read pins" on public.message_pins;
create policy "Chat participants can read pins"
  on public.message_pins for select to authenticated
  using (
    exists (
      select 1
      from public.messages m
      where m.id = message_id
        and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
    )
  );

drop policy if exists "Chat participants can pin messages" on public.message_pins;
create policy "Chat participants can pin messages"
  on public.message_pins for insert to authenticated
  with check (
    pinned_by = auth.uid()
    and exists (
      select 1
      from public.messages m
      where m.id = message_id
        and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
    )
  );

drop policy if exists "Chat participants can unpin messages" on public.message_pins;
create policy "Chat participants can unpin messages"
  on public.message_pins for delete to authenticated
  using (
    exists (
      select 1
      from public.messages m
      where m.id = message_id
        and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
    )
  );

grant select, insert, delete on public.message_pins to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.message_pins;
exception
  when duplicate_object then null;
  when undefined_object then null;
end
$$;

-- ─────────────────────────────────────────────
-- Жалобы на посты
-- ─────────────────────────────────────────────

create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (
    reason in ('spam', 'scam', 'abuse', 'nudity', 'violence', 'drugs', 'other')
  ),
  details text,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  constraint post_reports_details_length check (
    details is null or char_length(details) <= 1000
  ),
  unique (post_id, reporter_id)
);

create index if not exists post_reports_created_at_idx
  on public.post_reports (created_at desc);
create index if not exists post_reports_post_id_idx
  on public.post_reports (post_id);

alter table public.post_reports enable row level security;

drop policy if exists "Users can read their reports or admins all" on public.post_reports;
create policy "Users can read their reports or admins all"
  on public.post_reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

drop policy if exists "Users can report posts" on public.post_reports;
create policy "Users can report posts"
  on public.post_reports for insert to authenticated
  with check (
    reporter_id = auth.uid()
    and not exists (
      select 1
      from public.posts p
      where p.id = post_id
        and p.author_id = auth.uid()
    )
  );

drop policy if exists "Users can update their reports or admins all" on public.post_reports;
create policy "Users can update their reports or admins all"
  on public.post_reports for update to authenticated
  using (reporter_id = auth.uid() or public.is_admin())
  with check (reporter_id = auth.uid() or public.is_admin());

drop policy if exists "Users can delete their reports or admins all" on public.post_reports;
create policy "Users can delete their reports or admins all"
  on public.post_reports for delete to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

grant select, insert, update, delete on public.post_reports to authenticated;

-- ─────────────────────────────────────────────
-- Админ может удалить любой пост из панели жалоб
-- ─────────────────────────────────────────────

drop policy if exists "Admins can delete any post" on public.posts;
create policy "Admins can delete any post"
  on public.posts for delete to authenticated
  using (public.is_admin());
