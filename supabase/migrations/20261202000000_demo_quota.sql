-- =============================================================================
-- CLOSET POP · 예시 옷장 AI 코디 체험 — 비로그인 사용 횟수 제한
-- Supabase 대시보드 → SQL Editor → New query 에 전체를 붙여 넣고 Run. (여러 번 실행해도 안전)
-- 예시 옷장 자체는 사이트 파일(public/demo, lib/demo-closet.ts)이라 DB에 저장하지 않는다.
-- =============================================================================

-- 하루 사용 횟수 (방문자 키 = 서버가 만든 IP 해시, 'all' = 전체 합계)
create table if not exists public.demo_ai_usage (
  key   text not null,
  day   date not null,
  count integer not null default 0,
  primary key (key, day)
);
alter table public.demo_ai_usage enable row level security;
revoke all on public.demo_ai_usage from anon, authenticated;

-- 1회 사용을 기록한다. 방문자 한도나 전체 한도를 넘으면 false (서버의 service_role만 호출)
create or replace function public.consume_demo_quota(p_key text, p_limit integer, p_total_limit integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_day date := (now() at time zone 'Asia/Seoul')::date;
  v_mine integer;
  v_all integer;
begin
  select count into v_mine from public.demo_ai_usage where key = p_key and day = v_day;
  select count into v_all from public.demo_ai_usage where key = 'all' and day = v_day;
  if coalesce(v_mine, 0) >= p_limit or coalesce(v_all, 0) >= p_total_limit then
    return false;
  end if;
  insert into public.demo_ai_usage (key, day, count) values (p_key, v_day, 1)
    on conflict (key, day) do update set count = demo_ai_usage.count + 1;
  insert into public.demo_ai_usage (key, day, count) values ('all', v_day, 1)
    on conflict (key, day) do update set count = demo_ai_usage.count + 1;
  -- 7일 지난 기록은 지운다
  delete from public.demo_ai_usage where day < v_day - 7;
  return true;
end $$;
revoke all on function public.consume_demo_quota(text, integer, integer) from public, anon, authenticated;
