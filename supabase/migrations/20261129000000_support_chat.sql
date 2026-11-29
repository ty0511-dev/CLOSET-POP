-- =============================================================================
-- CLOSET POP · 고객센터 1:1 문의 채팅 (회원 ↔ 운영자)
-- Supabase 대시보드 → SQL Editor → New query 에 전체를 붙여 넣고 Run.
-- (앞의 마이그레이션들을 먼저 실행한 뒤에 실행. 여러 번 실행해도 안전)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 17. 운영자 목록 — admin@capsulepop.co.kr 계정을 운영자로 지정
-- -----------------------------------------------------------------------------
create table if not exists public.app_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.app_admins enable row level security;
revoke all on public.app_admins from anon, authenticated;

insert into public.app_admins (user_id)
select id from auth.users where email = 'admin@capsulepop.co.kr'
on conflict do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.app_admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to authenticated;

-- -----------------------------------------------------------------------------
-- 18. 문의 메시지 — 회원 1명당 대화 1개 (user_id가 대화방 역할)
-- -----------------------------------------------------------------------------
create table if not exists public.support_messages (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade, -- 문의한 회원
  from_admin boolean not null default false,
  body       text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists support_messages_user_idx on public.support_messages (user_id, created_at);

-- 읽음 표시 (회원·운영자 각각 마지막으로 읽은 시각)
create table if not exists public.support_reads (
  user_id         uuid primary key references auth.users (id) on delete cascade,
  user_read_at    timestamptz not null default 'epoch',
  admin_read_at   timestamptz not null default 'epoch'
);

alter table public.support_messages enable row level security;
alter table public.support_reads enable row level security;

drop policy if exists "support_messages: 본인·운영자 조회" on public.support_messages;
create policy "support_messages: 본인·운영자 조회" on public.support_messages for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- 회원은 자기 대화에 회원 메시지만, 운영자는 아무 대화에 운영자 메시지만 쓴다
drop policy if exists "support_messages: 작성" on public.support_messages;
create policy "support_messages: 작성" on public.support_messages for insert to authenticated
  with check (
    (user_id = auth.uid() and from_admin = false)
    or (public.is_admin() and from_admin = true)
  );
revoke update, delete on public.support_messages from anon, authenticated;
revoke all on public.support_reads from anon, authenticated;

-- 도배 방지: 회원은 1분에 10개까지
create or replace function public.support_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.body := btrim(new.body);
  new.created_at := now();
  if not new.from_admin and (
    select count(*) from public.support_messages
    where user_id = new.user_id and from_admin = false and created_at > now() - interval '1 minute'
  ) >= 10 then
    raise exception 'SUPPORT_RATE_LIMIT';
  end if;
  return new;
end $$;
drop trigger if exists support_before_insert on public.support_messages;
create trigger support_before_insert before insert on public.support_messages
  for each row execute function public.support_before_insert();

-- 읽음 처리 — 회원은 자기 대화, 운영자는 지정한 대화
create or replace function public.mark_support_read(p_user uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_user is null or p_user = auth.uid() then
    insert into public.support_reads (user_id, user_read_at) values (auth.uid(), now())
    on conflict (user_id) do update set user_read_at = now();
  elsif public.is_admin() then
    insert into public.support_reads (user_id, admin_read_at) values (p_user, now())
    on conflict (user_id) do update set admin_read_at = now();
  end if;
end $$;
grant execute on function public.mark_support_read(uuid) to authenticated;

-- 회원: 운영자 답장 중 안 읽은 수
create or replace function public.my_support_unread()
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::integer from public.support_messages m
  where m.user_id = auth.uid() and m.from_admin
    and m.created_at > coalesce((select user_read_at from public.support_reads where user_id = auth.uid()), 'epoch');
$$;
grant execute on function public.my_support_unread() to authenticated;

-- 운영자: 문의 목록 (최근 메시지 순, 안 읽은 회원 메시지 수 포함)
create or replace function public.admin_support_threads()
returns table (user_id uuid, nickname text, avatar_url text, last_message text, last_from_admin boolean, last_at timestamptz, unread integer)
language sql stable security definer set search_path = public as $$
  select t.user_id, p.nickname, p.avatar_url, t.body, t.from_admin, t.created_at,
    (select count(*)::integer from public.support_messages u
      where u.user_id = t.user_id and not u.from_admin
        and u.created_at > coalesce((select admin_read_at from public.support_reads r where r.user_id = t.user_id), 'epoch'))
  from (
    select distinct on (m.user_id) m.user_id, m.body, m.from_admin, m.created_at
    from public.support_messages m
    order by m.user_id, m.created_at desc
  ) t
  left join public.profiles p on p.id = t.user_id
  where public.is_admin()
  order by t.created_at desc;
$$;
grant execute on function public.admin_support_threads() to authenticated;

-- 실시간으로 새 메시지 받기
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'support_messages') then
    alter publication supabase_realtime add table public.support_messages;
  end if;
end $$;
