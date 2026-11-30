-- =============================================================================
-- CLOSET POP · 옷장 분석 '희망 판매 가격' + 결제 알림에 테스트 결제 표시
-- Supabase 대시보드 → SQL Editor → New query 에 전체를 붙여 넣고 Run. (여러 번 실행해도 안전)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 22. 희망 판매 가격 — 회원이 직접 정하는 값 (서비스가 가격을 확정하지 않는다). 비워 둘 수 있다
-- -----------------------------------------------------------------------------
alter table public.clothes add column if not exists resale_price integer;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'clothes_resale_price_range') then
    alter table public.clothes add constraint clothes_resale_price_range check (resale_price is null or resale_price between 0 and 10000000);
  end if;
end $$;
-- 본인 옷만 고칠 수 있는 기존 RLS 정책을 그대로 따르고, 이 칸만 추가로 수정 허용
grant update (resale_price) on public.clothes to authenticated;

-- -----------------------------------------------------------------------------
-- 결제 알림 — 테스트 결제라는 점을 알림에도 표시 (실제 결제 기능은 없다)
-- -----------------------------------------------------------------------------
create or replace function public.notify_order()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_buyer text;
begin
  if new.status = old.status then return null; end if;
  if new.status = 'paid' then
    select nickname::text into v_buyer from public.profiles where id = new.buyer_id;
    perform public.notify(new.seller_id, 'order', coalesce(v_buyer, '구매자') || '님이 테스트 결제했어요', new.title || ' · ' || to_char(new.amount, 'FM999,999,999') || '원 (실제 청구 없음)', '/market/' || coalesce(new.listing_id::text, ''), null);
  elsif new.status = 'cancelled' and old.status = 'paid' then
    perform public.notify(new.seller_id, 'order', '테스트 결제가 취소됐어요', new.title, '/market/' || coalesce(new.listing_id::text, ''), null);
    perform public.notify(new.buyer_id, 'order', '테스트 결제가 취소됐어요', new.title, '/market/' || coalesce(new.listing_id::text, ''), null);
  end if;
  return null;
end $$;
