-- =============================================================================
-- CLOSET POP · 회원 등급 배지 + 관리자 콘솔
-- Supabase 대시보드 → SQL Editor → New query 에 전체를 붙여 넣고 Run.
-- (20261129000000_support_chat.sql 을 먼저 실행한 뒤에 실행. 여러 번 실행해도 안전)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 19. 공개 프로필에 '지금까지 번 포인트'와 운영자 여부를 더한다 — 등급 배지 계산용
--     (보유 포인트가 아니라 적립 합계라서, 나중에 포인트를 써도 등급은 내려가지 않는다)
-- -----------------------------------------------------------------------------
create or replace view public.public_profiles with (security_invoker = false) as
  select
    p.id,
    p.nickname::text as nickname,
    p.avatar_url,
    coalesce((select sum(l.amount) from public.point_ledger l where l.user_id = p.id and l.amount > 0), 0)::integer as earned_points,
    exists (select 1 from public.app_admins a where a.user_id = p.id) as is_admin
  from public.profiles p;

grant select on public.public_profiles to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 20. 관리자 콘솔 — 운영자(is_admin)만 결과를 받는 함수들. 일반 회원이 불러도 빈 결과/오류
-- -----------------------------------------------------------------------------

-- 요약 숫자
create or replace function public.admin_stats()
returns table (
  members integer, members_7d integer, clothes integer, posts integer, posts_month integer,
  listings_selling integer, listings_sold integer, orders_paid integer, paid_amount bigint, support_waiting integer
) language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN'; end if;
  return query select
    (select count(*)::integer from public.profiles),
    (select count(*)::integer from public.profiles where created_at > now() - interval '7 days'),
    (select count(*)::integer from public.clothes),
    (select count(*)::integer from public.posts),
    (select count(*)::integer from public.posts where created_at >= date_trunc('month', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul'),
    (select count(*)::integer from public.listings where status in ('selling', 'reserved')),
    (select count(*)::integer from public.listings where status = 'sold'),
    (select count(*)::integer from public.market_orders where status = 'paid'),
    (select coalesce(sum(amount), 0)::bigint from public.market_orders where status = 'paid'),
    (select count(*)::integer from (
       select distinct on (m.user_id) m.user_id, m.from_admin from public.support_messages m order by m.user_id, m.created_at desc
     ) t where not t.from_admin);
end $$;
grant execute on function public.admin_stats() to authenticated;

-- 회원 목록 (등급 계산용 번 포인트, 활동 수 포함)
create or replace function public.admin_members()
returns table (
  id uuid, nickname text, email text, provider text, created_at timestamptz, last_sign_in_at timestamptz,
  points integer, earned_points integer, clothes integer, posts integer, comments integer,
  listings integer, sold integer, bought integer, is_admin boolean
) language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN'; end if;
  return query select
    p.id, p.nickname::text, u.email::text, coalesce(u.raw_app_meta_data ->> 'provider', 'email'), p.created_at, u.last_sign_in_at,
    p.points,
    coalesce((select sum(l.amount) from public.point_ledger l where l.user_id = p.id and l.amount > 0), 0)::integer,
    (select count(*)::integer from public.clothes c where c.owner_id = p.id),
    (select count(*)::integer from public.posts x where x.author_id = p.id),
    (select count(*)::integer from public.comments x where x.author_id = p.id),
    (select count(*)::integer from public.listings x where x.seller_id = p.id),
    (select count(*)::integer from public.listings x where x.seller_id = p.id and x.status = 'sold'),
    (select count(*)::integer from public.listings x where x.buyer_id = p.id),
    exists (select 1 from public.app_admins a where a.user_id = p.id)
  from public.profiles p
  left join auth.users u on u.id = p.id
  order by p.created_at desc;
end $$;
grant execute on function public.admin_members() to authenticated;

-- 주문(결제) 내역
create or replace function public.admin_orders()
returns table (
  id uuid, listing_id uuid, title text, amount integer, status text, method text,
  buyer_id uuid, buyer_nickname text, seller_id uuid, seller_nickname text,
  created_at timestamptz, approved_at timestamptz, cancelled_at timestamptz
) language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN'; end if;
  return query select
    o.id, o.listing_id, o.title, o.amount, o.status, o.method,
    o.buyer_id, b.nickname::text, o.seller_id, s.nickname::text,
    o.created_at, o.approved_at, o.cancelled_at
  from public.market_orders o
  left join public.profiles b on b.id = o.buyer_id
  left join public.profiles s on s.id = o.seller_id
  order by o.created_at desc
  limit 500;
end $$;
grant execute on function public.admin_orders() to authenticated;

-- 판매글 내역 (상태·판매자·구매자)
create or replace function public.admin_listings()
returns table (
  id uuid, title text, price integer, status text, image_path text,
  seller_id uuid, seller_nickname text, buyer_id uuid, buyer_nickname text,
  like_count integer, chat_count integer, created_at timestamptz, sold_at timestamptz
) language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'NOT_ADMIN'; end if;
  return query select
    l.id, l.title, l.price, l.status, l.image_path,
    l.seller_id, s.nickname::text, l.buyer_id, b.nickname::text,
    l.like_count, l.chat_count, l.created_at, l.sold_at
  from public.listings l
  left join public.profiles s on s.id = l.seller_id
  left join public.profiles b on b.id = l.buyer_id
  order by l.created_at desc
  limit 500;
end $$;
grant execute on function public.admin_listings() to authenticated;
