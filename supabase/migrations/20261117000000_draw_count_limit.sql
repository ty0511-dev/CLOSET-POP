-- 뽑기 횟수를 1·3·5·10회 고정에서 1회 단위 자유 선택으로 바꾼다.
-- 상품별 최대 횟수는 machines.max_draw로 정한다 (비워 두면 코드의 기본값 DEFAULT_MAX_DRAW 사용).

-- 1) 주문의 뽑기 횟수: 1~100회 아무 숫자나 허용 (100은 실수 방지용 안전 상한)
alter table public.orders drop constraint if exists orders_draw_count_check;
alter table public.orders add constraint orders_draw_count_check check (draw_count between 1 and 100);

-- 2) 상품별 최대 뽑기 횟수 (null = 기본값)
alter table public.machines add column if not exists max_draw integer;
alter table public.machines drop constraint if exists machines_max_draw_check;
alter table public.machines add constraint machines_max_draw_check check (max_draw is null or max_draw between 1 and 100);
comment on column public.machines.max_draw is '한 번에 뽑을 수 있는 최대 횟수 (비워 두면 기본값)';
