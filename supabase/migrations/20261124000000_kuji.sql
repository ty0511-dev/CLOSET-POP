-- =============================================================================
-- CAPSULE POP · 쿠지(KUJI)
-- Supabase SQL Editor에서 그대로 실행한다. 기존 데이터를 지우지 않으며 여러 번 실행해도 안전하다.
--
-- 새 테이블을 만들지 않고 기존 구조를 확장한다.
--   쿠지 상품   = machines (type = 'kuji')        ← 종료 시각 · 공개 여부 · 라스트원상 칸 추가
--   등급별 경품 = machine_slots (grade = 'A'~'E') ← 그대로 사용 (전체 수량 · 남은 수량)
--   추첨 기록   = orders → draws → draw_results    ← 그대로 사용 (라스트원상 표시 칸 추가)
--   획득 경품   = collection_items                 ← 라스트원상 표시 칸 추가 (등급은 grade 칸, 라스트원상은 'LAST')
--
-- 추첨은 기존 perform_draw 하나로 처리한다 (가챠와 같은 결제 → 서버 추첨 흐름).
-- 이 파일은 perform_draw에 ① 종료·비공개 쿠지 차단 ② 라스트원상 지급만 더한다. 가챠 동작은 바뀌지 않는다.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 칸 추가
-- -----------------------------------------------------------------------------
alter table public.machines
  add column if not exists ends_at             timestamptz,                 -- 종료 시각 (없으면 기한 없음)
  add column if not exists is_public           boolean not null default true, -- false면 회원 화면에 보이지 않음
  add column if not exists closed_at           timestamptz,                 -- 운영자가 종료 처리한 시각
  add column if not exists enable_last_one     boolean not null default false,
  add column if not exists last_one_product_id text,
  add column if not exists last_one_at         timestamptz;                 -- 라스트원상이 지급된 시각 (받은 회원은 추첨 기록에 남는다)

alter table public.collection_items add column if not exists is_last_one boolean not null default false;
alter table public.draw_results     add column if not exists is_last_one boolean not null default false;

-- 데모 쿠지 설정 (이미 값이 있으면 건드리지 않는다)
update public.machines
   set enable_last_one = true, last_one_product_id = id || '-last'
 where type = 'kuji' and last_one_product_id is null;
update public.machines set ends_at = now() + interval '21 days' where id = 'mellow-kuji' and ends_at is null;
update public.machines set ends_at = now() + interval '30 days' where id = 'moss-kuji' and ends_at is null;

-- -----------------------------------------------------------------------------
-- 2. RLS — 비공개 상품은 조회되지 않는다 (공개 상품은 기존처럼 누구나 조회)
-- -----------------------------------------------------------------------------
drop policy if exists "machines: 누구나 조회" on public.machines;
create policy "machines: 누구나 조회" on public.machines for select using (is_public);
drop policy if exists "machine_slots: 누구나 조회" on public.machine_slots;
create policy "machine_slots: 누구나 조회" on public.machine_slots for select
  using (exists (select 1 from public.machines m where m.id = machine_id and m.is_public));


-- -----------------------------------------------------------------------------
-- 3. 서버 추첨 함수 — 결제 승인(status='paid') 확인 후에만, 결제 1건당 1회만 실행 (service_role 전용)
-- -----------------------------------------------------------------------------
create or replace function public.perform_draw(p_order_id uuid)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare
  o        public.orders;
  m        public.machines;
  v_draw   uuid;
  v_total  integer;
  v_pick   integer;
  v_slot   record;
  v_item   uuid;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;

  -- 같은 결제 건이면 기존 추첨 결과를 그대로 돌려준다 (중복 추첨 방지)
  select id into v_draw from public.draws where order_id = o.id;
  if found then return v_draw; end if;

  if o.status <> 'paid' then raise exception 'ORDER_NOT_PAID'; end if;

  -- 상품 행 잠금 → 같은 상품의 동시 추첨은 한 건씩 처리 (마지막 티켓·라스트원상 중복 방지)
  select * into m from public.machines where id = o.machine_id for update;
  if m.open_at > now() then raise exception 'MACHINE_NOT_OPEN'; end if;
  if not m.is_public or m.closed_at is not null or (m.ends_at is not null and m.ends_at <= now()) then
    raise exception 'MACHINE_CLOSED';
  end if;

  -- 재고 행 잠금 → 동시 추첨 시 중복 차감 방지
  perform 1 from public.machine_slots where machine_id = o.machine_id for update;
  select coalesce(sum(stock), 0) into v_total from public.machine_slots where machine_id = o.machine_id;
  if v_total < o.draw_count then raise exception 'OUT_OF_STOCK'; end if;

  insert into public.draws (order_id, user_id, machine_id) values (o.id, o.user_id, o.machine_id) returning id into v_draw;

  for i in 0 .. o.draw_count - 1 loop
    -- 남은 재고 비례 가중 추첨 (암호학적 난수)
    v_pick := (('x' || encode(gen_random_bytes(4), 'hex'))::bit(32)::bigint % v_total)::integer;
    for v_slot in select product_id, grade, stock from public.machine_slots
                  where machine_id = o.machine_id and stock > 0 order by product_id loop
      if v_pick < v_slot.stock then exit; end if;
      v_pick := v_pick - v_slot.stock;
    end loop;

    update public.machine_slots set stock = stock - 1 where machine_id = o.machine_id and product_id = v_slot.product_id;
    insert into public.collection_items (owner_id, product_id, grade, machine_id)
      values (o.user_id, v_slot.product_id, v_slot.grade, o.machine_id) returning id into v_item;
    insert into public.draw_results (draw_id, idx, product_id, grade, collection_item_id)
      values (v_draw, i, v_slot.product_id, v_slot.grade, v_item);
    v_total := v_total - 1;
  end loop;

  -- 쿠지 라스트원상: 이번 추첨으로 마지막 티켓이 나갔고 아직 지급 전이면 이 회원에게 지급
  if m.type = 'kuji' and m.enable_last_one and m.last_one_product_id is not null
     and m.last_one_at is null and v_total = 0 then
    insert into public.collection_items (owner_id, product_id, grade, machine_id, is_last_one)
      values (o.user_id, m.last_one_product_id, 'LAST', o.machine_id, true) returning id into v_item;
    insert into public.draw_results (draw_id, idx, product_id, grade, collection_item_id, is_last_one)
      values (v_draw, o.draw_count, m.last_one_product_id, 'LAST', v_item, true);
    update public.machines set last_one_at = now() where id = m.id;  -- 받은 회원은 draw_results·collection_items에 기록됨
  end if;

  return v_draw;
end $$;

revoke all on function public.perform_draw(uuid) from public, anon, authenticated;
grant execute on function public.perform_draw(uuid) to service_role;

-- -----------------------------------------------------------------------------
-- 4. 운영자용 — 쿠지 종료 처리 (SQL Editor에서 service_role로만 실행)
--    예) select public.kuji_close('mellow-kuji');
-- -----------------------------------------------------------------------------
create or replace function public.kuji_close(p_machine_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.machines set closed_at = coalesce(closed_at, now()) where id = p_machine_id and type = 'kuji';
  if not found then raise exception 'KUJI_NOT_FOUND'; end if;
end $$;

revoke all on function public.kuji_close(text) from public, anon, authenticated;
grant execute on function public.kuji_close(text) to service_role;
