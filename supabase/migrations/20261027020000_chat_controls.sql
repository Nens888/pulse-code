-- Pulse · удаление сообщений и диалогов, реакции на сообщения
-- Примените файл через Supabase CLI (`supabase db push`) или в SQL Editor.

-- ─────────────────────────────────────────────
-- Скрытые «у себя» сообщения
-- ─────────────────────────────────────────────

create table if not exists public.message_hidden (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

create index if not exists message_hidden_user_idx
  on public.message_hidden (user_id);

alter table public.message_hidden enable row level security;

drop policy if exists "Users can read their hidden messages" on public.message_hidden;
create policy "Users can read their hidden messages"
  on public.message_hidden for select
  using (auth.uid() = user_id);

drop policy if exists "Users can hide their own messages" on public.message_hidden;
create policy "Users can hide their own messages"
  on public.message_hidden for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.messages m
      where m.id = message_id
        and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
    )
  );

drop policy if exists "Users can unhide their messages" on public.message_hidden;
create policy "Users can unhide their messages"
  on public.message_hidden for delete to authenticated
  using (auth.uid() = user_id);

-- ─────────────────────────────────────────────
-- Своё сообщение можно удалить у всех
-- ─────────────────────────────────────────────

drop policy if exists "Senders can delete their messages" on public.messages;
create policy "Senders can delete their messages"
  on public.messages for delete to authenticated
  using (auth.uid() = sender_id);

-- ─────────────────────────────────────────────
-- Реакции на сообщения
-- ─────────────────────────────────────────────

create table if not exists public.message_reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji),
  constraint message_reactions_emoji_length check (
    char_length(emoji) between 1 and 16
  )
);

create index if not exists message_reactions_message_idx
  on public.message_reactions (message_id);

alter table public.message_reactions enable row level security;

drop policy if exists "Chat participants can read reactions" on public.message_reactions;
create policy "Chat participants can read reactions"
  on public.message_reactions for select
  using (
    exists (
      select 1
      from public.messages m
      where m.id = message_id
        and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
    )
  );

drop policy if exists "Chat participants can add reactions" on public.message_reactions;
create policy "Chat participants can add reactions"
  on public.message_reactions for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.messages m
      where m.id = message_id
        and (m.sender_id = auth.uid() or m.recipient_id = auth.uid())
    )
  );

drop policy if exists "Users can remove their reactions" on public.message_reactions;
create policy "Users can remove their reactions"
  on public.message_reactions for delete to authenticated
  using (auth.uid() = user_id);

do $$
begin
  alter publication supabase_realtime add table public.message_reactions;
exception
  when duplicate_object then null;
  when undefined_object then null;
end
$$;

-- ─────────────────────────────────────────────
-- Удаление диалога и счётчик непрочитанного
-- ─────────────────────────────────────────────

create or replace function public.hide_conversation(partner uuid)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.message_hidden (message_id, user_id)
  select m.id, auth.uid()
  from public.messages m
  where auth.uid() is not null
    and (
      (m.sender_id = auth.uid() and m.recipient_id = partner)
      or (m.sender_id = partner and m.recipient_id = auth.uid())
    )
  on conflict (message_id, user_id) do nothing;
$$;

create or replace function public.delete_conversation(partner uuid)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.messages m
  where auth.uid() is not null
    and (
      (m.sender_id = auth.uid() and m.recipient_id = partner)
      or (m.sender_id = partner and m.recipient_id = auth.uid())
    );
$$;

create or replace function public.unread_message_count()
returns integer
language sql
security definer
set search_path = public
as $$
  select count(*)::integer
  from public.messages m
  where m.recipient_id = auth.uid()
    and m.read_at is null
    and not exists (
      select 1
      from public.message_hidden h
      where h.message_id = m.id
        and h.user_id = auth.uid()
    );
$$;

revoke execute on function public.hide_conversation(uuid) from public;
revoke execute on function public.delete_conversation(uuid) from public;
revoke execute on function public.unread_message_count() from public;

grant execute on function public.hide_conversation(uuid) to authenticated;
grant execute on function public.delete_conversation(uuid) to authenticated;
grant execute on function public.unread_message_count() to authenticated;
