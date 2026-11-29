-- =============================================================================
-- CLOSET POP · 알림 (사이트 안 알림함 + 브라우저 알림)
-- Supabase 대시보드 → SQL Editor → New query 에 전체를 붙여 넣고 Run.
-- (앞의 마이그레이션들을 먼저 실행한 뒤에 실행. 여러 번 실행해도 안전)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 21. 알림 — DB 트리거만 만든다 (회원은 자기 알림을 읽고 '읽음' 처리만)
-- -----------------------------------------------------------------------------
create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('chat', 'order', 'support', 'comment')),
  title      text not null,
  body       text not null default '',
  link       text not null default '/',
  group_key  text,                          -- 같은 대화의 알림은 하나로 묶는다 (안 읽은 동안)
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);
create index if not exists notifications_group_idx on public.notifications (user_id, group_key) where read_at is null;

alter table public.notifications enable row level security;
drop policy if exists "notifications: 본인 조회" on public.notifications;
create policy "notifications: 본인 조회" on public.notifications for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete on public.notifications from anon, authenticated;

-- 알림 만들기 — 같은 group_key의 안 읽은 알림이 있으면 내용·시각만 새로 바꾼다
create or replace function public.notify(p_user uuid, p_kind text, p_title text, p_body text, p_link text, p_group text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if p_user is null then return; end if;
  if p_group is not null then
    select id into v_id from public.notifications where user_id = p_user and group_key = p_group and read_at is null limit 1;
  end if;
  if v_id is not null then
    update public.notifications set title = left(p_title, 80), body = left(coalesce(p_body, ''), 140), link = p_link, created_at = now() where id = v_id;
  else
    insert into public.notifications (user_id, kind, title, body, link, group_key)
    values (p_user, p_kind, left(p_title, 80), left(coalesce(p_body, ''), 140), p_link, p_group);
  end if;
  -- 회원당 최근 100개만 남긴다
  delete from public.notifications where user_id = p_user and id in (
    select id from public.notifications where user_id = p_user order by created_at desc offset 100
  );
end $$;
revoke all on function public.notify(uuid, text, text, text, text, text) from public, anon, authenticated;

-- 읽음 처리 — 전부, 특정 알림들, 또는 특정 화면(link)의 알림
create or replace function public.mark_notifications_read(p_ids uuid[] default null, p_link text default null)
returns void language sql security definer set search_path = public as $$
  update public.notifications set read_at = now()
  where user_id = auth.uid() and read_at is null
    and (p_ids is null or id = any (p_ids))
    and (p_link is null or link = p_link);
$$;
grant execute on function public.mark_notifications_read(uuid[], text) to authenticated;

-- -----------------------------------------------------------------------------
-- 알림을 만드는 트리거들
-- -----------------------------------------------------------------------------

-- 중고 채팅: 상대방에게
create or replace function public.notify_chat_message()
returns trigger language plpgsql security definer set search_path = public as $$
declare c record; v_to uuid; v_nick text;
begin
  select ch.seller_id, ch.buyer_id, l.title into c from public.chats ch join public.listings l on l.id = ch.listing_id where ch.id = new.chat_id;
  if c is null then return null; end if;
  v_to := case when new.sender_id = c.seller_id then c.buyer_id else c.seller_id end;
  select nickname::text into v_nick from public.profiles where id = new.sender_id;
  perform public.notify(v_to, 'chat', coalesce(v_nick, '회원') || '님의 새 채팅 · ' || c.title, new.body, '/market/chats/' || new.chat_id, 'chat:' || new.chat_id);
  return null;
end $$;
drop trigger if exists chat_messages_notify on public.chat_messages;
create trigger chat_messages_notify after insert on public.chat_messages
  for each row execute function public.notify_chat_message();

-- 결제 완료 → 판매자 / 결제 취소 → 판매자·구매자
create or replace function public.notify_order()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_buyer text;
begin
  if new.status = old.status then return null; end if;
  if new.status = 'paid' then
    select nickname::text into v_buyer from public.profiles where id = new.buyer_id;
    perform public.notify(new.seller_id, 'order', coalesce(v_buyer, '구매자') || '님이 결제했어요', new.title || ' · ' || to_char(new.amount, 'FM999,999,999') || '원', '/market/' || coalesce(new.listing_id::text, ''), null);
  elsif new.status = 'cancelled' and old.status = 'paid' then
    perform public.notify(new.seller_id, 'order', '결제가 취소됐어요', new.title, '/market/' || coalesce(new.listing_id::text, ''), null);
    perform public.notify(new.buyer_id, 'order', '결제가 취소됐어요', new.title, '/market/' || coalesce(new.listing_id::text, ''), null);
  end if;
  return null;
end $$;
drop trigger if exists market_orders_notify on public.market_orders;
create trigger market_orders_notify after update on public.market_orders
  for each row execute function public.notify_order();

-- 고객센터: 운영자 답장 → 회원 / 회원 문의 → 운영자들
create or replace function public.notify_support()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_nick text; a record;
begin
  if new.from_admin then
    perform public.notify(new.user_id, 'support', '운영자 답장이 왔어요', new.body, '/contact#support', 'support');
  else
    select nickname::text into v_nick from public.profiles where id = new.user_id;
    for a in select user_id from public.app_admins loop
      perform public.notify(a.user_id, 'support', coalesce(v_nick, '회원') || '님의 1:1 문의', new.body, '/admin/support', 'support:' || new.user_id);
    end loop;
  end if;
  return null;
end $$;
drop trigger if exists support_messages_notify on public.support_messages;
create trigger support_messages_notify after insert on public.support_messages
  for each row execute function public.notify_support();

-- 커뮤니티: 내 글에 남이 댓글을 달면 글쓴이에게
create or replace function public.notify_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare p record; v_nick text;
begin
  select author_id, title into p from public.posts where id = new.post_id;
  if p is null or p.author_id = new.author_id then return null; end if;
  select nickname::text into v_nick from public.profiles where id = new.author_id;
  perform public.notify(p.author_id, 'comment', coalesce(v_nick, '회원') || '님이 댓글을 남겼어요 · ' || p.title, new.body, '/community/' || new.post_id, 'comment:' || new.post_id);
  return null;
end $$;
drop trigger if exists comments_notify on public.comments;
create trigger comments_notify after insert on public.comments
  for each row execute function public.notify_comment();

-- 실시간으로 새 알림 받기
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;
