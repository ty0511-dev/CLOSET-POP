-- =============================================================================
-- AI CLOSET · 중고마켓 구매하기 (토스페이먼츠 테스트 결제)
-- Supabase 대시보드 → SQL Editor → New query 에 전체를 붙여 넣고 Run.
-- (20261127000000_closet_market.sql 을 먼저 실행한 뒤에 실행. 여러 번 실행해도 안전)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 16. 주문 — 결제 준비·승인·취소는 서버(service_role)만 기록한다. 회원은 본인 주문 조회만
-- -----------------------------------------------------------------------------
create table if not exists public.market_orders (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid references public.listings (id) on delete set null,
  buyer_id     uuid not null references auth.users (id) on delete cascade,
  seller_id    uuid not null references auth.users (id) on delete cascade,
  title        text not null,                 -- 주문 당시 상품명 (판매글이 지워져도 내역에 남김)
  amount       integer not null check (amount > 0),
  status       text not null default 'ready' check (status in ('ready', 'paid', 'cancelled', 'failed')),
  payment_key  text,
  method       text,
  prev_status  text,                          -- 결제 전 판매글 상태 (승인 실패·취소 시 되돌림)
  created_at   timestamptz not null default now(),
  approved_at  timestamptz,
  cancelled_at timestamptz
);
create index if not exists market_orders_buyer_idx on public.market_orders (buyer_id, created_at desc);
create index if not exists market_orders_seller_idx on public.market_orders (seller_id, created_at desc);
create index if not exists market_orders_listing_idx on public.market_orders (listing_id);

alter table public.market_orders enable row level security;
drop policy if exists "market_orders: 당사자 조회" on public.market_orders;
create policy "market_orders: 당사자 조회" on public.market_orders for select to authenticated using (auth.uid() in (buyer_id, seller_id));
revoke insert, update, delete on public.market_orders from anon, authenticated;

-- 결제 완료된 판매글은 판매자가 상태를 되돌릴 수 없다 (결제 취소로만 되돌림)
create or replace function public.listings_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and old.status = 'sold'
     and (new.status <> 'sold' or new.buyer_id is distinct from old.buyer_id)
     and auth.role() is distinct from 'service_role'
     and exists (select 1 from public.market_orders where listing_id = new.id and status = 'paid') then
    raise exception 'PAID_ORDER';
  end if;
  if new.status = 'sold' then
    new.sold_at := coalesce(case when tg_op = 'UPDATE' and old.status = 'sold' then old.sold_at end, now());
    -- 구매자는 이 글로 채팅한 사람 중에서만 고를 수 있다
    if new.buyer_id is not null and not exists (select 1 from public.chats where listing_id = new.id and buyer_id = new.buyer_id) then
      raise exception 'BUYER_NOT_IN_CHAT';
    end if;
  else
    new.sold_at := null;
    new.buyer_id := null;
  end if;
  return new;
end $$;
