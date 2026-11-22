-- =============================================================================
-- CAPSULE POP · 교환마켓
-- Supabase SQL Editor에서 그대로 실행한다. 기존 데이터를 지우지 않으며 여러 번 실행해도 안전하다.
--
-- 원칙
--  · 교환글 작성 · 신청 · 수락 · 거절 · 취소 · 완료는 모두 아래 함수(RPC)로만 처리한다.
--    브라우저에서 trade_posts / trade_requests 에 직접 쓰는 정책은 없앤다.
--  · 함수는 auth.uid() 로 로그인한 회원을 확인하고, 클라이언트가 보낸 회원 ID를 받지 않는다.
--  · 교환에 쓰이는 굿즈는 collection_items.trade_lock 으로 잠가 중복 사용을 막는다.
--    (교환글의 굿즈 = 글 ID, 신청에 내놓은 굿즈 = 신청 ID)
--  · 같은 글에 대한 처리는 항상 글 행 → 신청 행 → 굿즈 행 순서로 잠가(for update) 동시 처리 시 중복 교환을 막는다.
--  · 교환 완료(양쪽 소유권 맞바꾸기)는 하나의 함수 = 하나의 트랜잭션에서 처리해 일부만 바뀌는 일이 없다.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. 컬럼 추가
-- -----------------------------------------------------------------------------
-- 컬렉션은 본인만 조회할 수 있으므로, 공개 목록에 보여 줄 상품 정보를 글·신청에 복사해 둔다
alter table public.trade_posts
  add column if not exists product_id          text,
  add column if not exists machine_id          text,
  add column if not exists request_count       integer not null default 0,
  add column if not exists accepted_request_id uuid,
  add column if not exists updated_at          timestamptz not null default now(),
  add column if not exists completed_at        timestamptz;

update public.trade_posts p
   set product_id = c.product_id, machine_id = c.machine_id
  from public.collection_items c
 where c.id = p.item_id and p.product_id is null;

alter table public.trade_requests
  add column if not exists product_id   text,
  add column if not exists completed_at timestamptz;

update public.trade_requests r
   set product_id = c.product_id
  from public.collection_items c
 where c.id = r.offer_item_id and r.product_id is null;

-- 신청 상태: pending(답변 대기) → accepted(수락, 양쪽 확인 대기) → completed / rejected / cancelled
alter table public.trade_requests drop constraint if exists trade_requests_status_check;
alter table public.trade_requests add constraint trade_requests_status_check
  check (status in ('pending', 'accepted', 'in_progress', 'completed', 'rejected', 'cancelled'));

create index if not exists trade_posts_status_idx on public.trade_posts (status, created_at desc);
create index if not exists trade_requests_post_idx on public.trade_requests (post_id, status);
-- 한 회원은 같은 글에 진행 중인 신청을 하나만 가질 수 있다
create unique index if not exists trade_requests_one_active
  on public.trade_requests (post_id, requester_id) where status in ('pending', 'accepted');

-- -----------------------------------------------------------------------------
-- 2. RLS — 조회 정책은 그대로 두고, 직접 쓰기 정책은 없앤다 (쓰기는 아래 함수로만)
-- -----------------------------------------------------------------------------
drop policy if exists "trade_posts: 본인 소유 상품으로 작성" on public.trade_posts;
drop policy if exists "trade_requests: 본인 소유 상품으로 신청" on public.trade_requests;

-- -----------------------------------------------------------------------------
-- 3. 교환 함수
--    오류는 영어 코드로 올리고(예: ITEM_LOCKED) 화면에서 한국어 안내로 바꾼다.
-- -----------------------------------------------------------------------------

-- 교환글 작성: 본인 컬렉션의 잠기지 않은 굿즈만 올릴 수 있다
create or replace function public.trade_create_post(
  p_item_id uuid, p_title text, p_body text default '', p_want_product_ids text[] default '{}', p_want_text text default ''
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_title text := trim(coalesce(p_title, ''));
  v_body  text := trim(coalesce(p_body, ''));
  v_want  text := trim(coalesce(p_want_text, ''));
  v_ids   text[] := coalesce(p_want_product_ids, '{}');
  v_item  public.collection_items;
  v_post  uuid;
begin
  if v_uid is null then raise exception 'NOT_LOGGED_IN'; end if;
  if char_length(v_title) not between 1 and 60 or char_length(v_body) > 1000
     or char_length(v_want) > 100 or coalesce(array_length(v_ids, 1), 0) > 5 then
    raise exception 'INVALID_INPUT';
  end if;

  select * into v_item from public.collection_items where id = p_item_id for update;
  if not found or v_item.owner_id <> v_uid then raise exception 'ITEM_NOT_OWNED'; end if;
  if v_item.trade_lock is not null then raise exception 'ITEM_LOCKED'; end if;

  insert into public.trade_posts (author_id, item_id, product_id, machine_id, title, body, want_product_ids, want_text)
  values (v_uid, v_item.id, v_item.product_id, v_item.machine_id, v_title, v_body, v_ids, v_want)
  returning id into v_post;

  update public.collection_items set trade_lock = v_post where id = v_item.id;
  return v_post;
end $$;

-- 교환글 수정: 작성자 본인, 아직 수락한 신청이 없을 때만
create or replace function public.trade_update_post(
  p_post_id uuid, p_title text, p_body text default '', p_want_product_ids text[] default '{}', p_want_text text default ''
) returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_title text := trim(coalesce(p_title, ''));
  v_body  text := trim(coalesce(p_body, ''));
  v_want  text := trim(coalesce(p_want_text, ''));
  v_ids   text[] := coalesce(p_want_product_ids, '{}');
  v_post  public.trade_posts;
begin
  if v_uid is null then raise exception 'NOT_LOGGED_IN'; end if;
  select * into v_post from public.trade_posts where id = p_post_id for update;
  if not found or v_post.status = 'cancelled' then raise exception 'POST_NOT_FOUND'; end if;
  if v_post.author_id <> v_uid then raise exception 'NOT_ALLOWED'; end if;
  if v_post.status <> 'open' then raise exception 'POST_NOT_OPEN'; end if;
  if char_length(v_title) not between 1 and 60 or char_length(v_body) > 1000
     or char_length(v_want) > 100 or coalesce(array_length(v_ids, 1), 0) > 5 then
    raise exception 'INVALID_INPUT';
  end if;

  update public.trade_posts
     set title = v_title, body = v_body, want_product_ids = v_ids, want_text = v_want, updated_at = now()
   where id = v_post.id;
end $$;

-- 교환글 삭제(내리기): 진행 중·완료된 글은 내릴 수 없다. 대기 중인 신청은 함께 취소되고 굿즈 잠금이 풀린다.
create or replace function public.trade_delete_post(p_post_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_post public.trade_posts;
begin
  if v_uid is null then raise exception 'NOT_LOGGED_IN'; end if;
  select * into v_post from public.trade_posts where id = p_post_id for update;
  if not found or v_post.status = 'cancelled' then raise exception 'POST_NOT_FOUND'; end if;
  if v_post.author_id <> v_uid then raise exception 'NOT_ALLOWED'; end if;
  if v_post.status = 'in_progress' then raise exception 'POST_IN_PROGRESS'; end if;
  if v_post.status = 'completed' then raise exception 'POST_COMPLETED'; end if;

  update public.collection_items set trade_lock = null
   where trade_lock in (select id from public.trade_requests where post_id = v_post.id and status = 'pending');
  update public.trade_requests set status = 'cancelled', updated_at = now()
   where post_id = v_post.id and status = 'pending';
  update public.collection_items set trade_lock = null where id = v_post.item_id and trade_lock = v_post.id;
  update public.trade_posts set status = 'cancelled', request_count = 0, updated_at = now() where id = v_post.id;
end $$;

-- 교환 신청: 다른 회원의 열린 글에, 본인 컬렉션의 잠기지 않은 굿즈로만
create or replace function public.trade_request(p_post_id uuid, p_offer_item_id uuid, p_message text default '')
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_msg  text := trim(coalesce(p_message, ''));
  v_post public.trade_posts;
  v_item public.collection_items;
  v_req  uuid;
begin
  if v_uid is null then raise exception 'NOT_LOGGED_IN'; end if;
  if char_length(v_msg) > 300 then raise exception 'INVALID_INPUT'; end if;

  select * into v_post from public.trade_posts where id = p_post_id for update;
  if not found or v_post.status = 'cancelled' then raise exception 'POST_NOT_FOUND'; end if;
  if v_post.author_id = v_uid then raise exception 'OWN_POST'; end if;
  if v_post.status <> 'open' then raise exception 'POST_NOT_OPEN'; end if;
  if exists (select 1 from public.trade_requests
              where post_id = v_post.id and requester_id = v_uid and status in ('pending', 'accepted')) then
    raise exception 'DUPLICATE_REQUEST';
  end if;

  select * into v_item from public.collection_items where id = p_offer_item_id for update;
  if not found or v_item.owner_id <> v_uid then raise exception 'ITEM_NOT_OWNED'; end if;
  if v_item.trade_lock is not null then raise exception 'ITEM_LOCKED'; end if;

  insert into public.trade_requests (post_id, requester_id, offer_item_id, product_id, message)
  values (v_post.id, v_uid, v_item.id, v_item.product_id, v_msg)
  returning id into v_req;

  update public.collection_items set trade_lock = v_req where id = v_item.id;
  update public.trade_posts set request_count = request_count + 1, updated_at = now() where id = v_post.id;
  return v_req;
end $$;

-- 신청 수락/거절: 글 작성자만. 수락해도 소유권은 바뀌지 않고, 양쪽이 최종 확인해야 완료된다.
create or replace function public.trade_respond(p_request_id uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_post_id uuid;
  v_post    public.trade_posts;
  v_req     public.trade_requests;
begin
  if v_uid is null then raise exception 'NOT_LOGGED_IN'; end if;
  select post_id into v_post_id from public.trade_requests where id = p_request_id;
  if not found then raise exception 'REQUEST_NOT_FOUND'; end if;

  select * into v_post from public.trade_posts where id = v_post_id for update;
  select * into v_req from public.trade_requests where id = p_request_id for update;
  if v_post.author_id <> v_uid then raise exception 'NOT_ALLOWED'; end if;
  if v_req.status <> 'pending' then raise exception 'INVALID_STATE'; end if;

  if p_accept then
    if v_post.status <> 'open' then raise exception 'POST_NOT_OPEN'; end if;
    update public.trade_requests set status = 'accepted', updated_at = now() where id = v_req.id;
    update public.trade_posts set status = 'in_progress', accepted_request_id = v_req.id, updated_at = now() where id = v_post.id;
  else
    update public.trade_requests set status = 'rejected', updated_at = now() where id = v_req.id;
    update public.collection_items set trade_lock = null where id = v_req.offer_item_id and trade_lock = v_req.id;
    update public.trade_posts set request_count = greatest(0, request_count - 1), updated_at = now() where id = v_post.id;
  end if;
end $$;

-- 신청 취소: 대기 중이면 신청자가, 수락된 뒤에는 신청자·작성자 누구든 (글은 다시 '교환 가능'으로 돌아간다)
create or replace function public.trade_cancel_request(p_request_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_post_id uuid;
  v_post    public.trade_posts;
  v_req     public.trade_requests;
begin
  if v_uid is null then raise exception 'NOT_LOGGED_IN'; end if;
  select post_id into v_post_id from public.trade_requests where id = p_request_id;
  if not found then raise exception 'REQUEST_NOT_FOUND'; end if;

  select * into v_post from public.trade_posts where id = v_post_id for update;
  select * into v_req from public.trade_requests where id = p_request_id for update;

  if v_req.status = 'pending' then
    if v_req.requester_id <> v_uid then raise exception 'NOT_ALLOWED'; end if;
  elsif v_req.status = 'accepted' then
    if v_uid not in (v_req.requester_id, v_post.author_id) then raise exception 'NOT_ALLOWED'; end if;
    update public.trade_posts set status = 'open', accepted_request_id = null where id = v_post.id;
  else
    raise exception 'INVALID_STATE';
  end if;

  update public.trade_requests
     set status = 'cancelled', confirmed_by_author = false, confirmed_by_requester = false, updated_at = now()
   where id = v_req.id;
  update public.collection_items set trade_lock = null where id = v_req.offer_item_id and trade_lock = v_req.id;
  update public.trade_posts set request_count = greatest(0, request_count - 1), updated_at = now() where id = v_post.id;
end $$;

-- 최종 교환 확인: 수락된 신청의 두 당사자가 각각 확인한다. 둘 다 확인하면 그 자리에서 소유권을 맞바꾼다.
-- 반환값: 'confirmed'(상대 확인 대기) 또는 'completed'(교환 완료)
create or replace function public.trade_confirm(p_request_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_post_id uuid;
  v_post    public.trade_posts;
  v_req     public.trade_requests;
  v_mine    public.collection_items;
  v_theirs  public.collection_items;
begin
  if v_uid is null then raise exception 'NOT_LOGGED_IN'; end if;
  select post_id into v_post_id from public.trade_requests where id = p_request_id;
  if not found then raise exception 'REQUEST_NOT_FOUND'; end if;

  select * into v_post from public.trade_posts where id = v_post_id for update;
  select * into v_req from public.trade_requests where id = p_request_id for update;
  if v_uid not in (v_req.requester_id, v_post.author_id) then raise exception 'NOT_ALLOWED'; end if;
  if v_req.status <> 'accepted' or v_post.status <> 'in_progress' or v_post.accepted_request_id is distinct from v_req.id then
    raise exception 'INVALID_STATE';
  end if;

  if v_uid = v_post.author_id then
    update public.trade_requests set confirmed_by_author = true, updated_at = now() where id = v_req.id returning * into v_req;
  else
    update public.trade_requests set confirmed_by_requester = true, updated_at = now() where id = v_req.id returning * into v_req;
  end if;

  if not (v_req.confirmed_by_author and v_req.confirmed_by_requester) then
    return 'confirmed';
  end if;

  -- 두 굿즈를 잠그고, 아직 각자 소유이며 이 교환에 묶여 있는지 다시 확인
  select * into v_mine from public.collection_items where id = v_post.item_id for update;
  select * into v_theirs from public.collection_items where id = v_req.offer_item_id for update;
  if v_mine.owner_id is distinct from v_post.author_id or v_mine.trade_lock is distinct from v_post.id
     or v_theirs.owner_id is distinct from v_req.requester_id or v_theirs.trade_lock is distinct from v_req.id then
    raise exception 'ITEM_CHANGED';
  end if;

  update public.collection_items
     set owner_id = v_req.requester_id, acquired_by = 'trade', acquired_at = now(), trade_lock = null
   where id = v_mine.id;
  update public.collection_items
     set owner_id = v_post.author_id, acquired_by = 'trade', acquired_at = now(), trade_lock = null
   where id = v_theirs.id;

  update public.trade_requests set status = 'completed', completed_at = now(), updated_at = now() where id = v_req.id;

  -- 같은 글의 나머지 대기 신청은 거절하고 굿즈 잠금을 푼다
  update public.collection_items set trade_lock = null
   where trade_lock in (select id from public.trade_requests where post_id = v_post.id and status = 'pending');
  update public.trade_requests set status = 'rejected', updated_at = now()
   where post_id = v_post.id and status = 'pending';

  update public.trade_posts set status = 'completed', completed_at = now(), updated_at = now() where id = v_post.id;
  return 'completed';
end $$;

-- 로그인한 회원만 호출할 수 있다
revoke all on function public.trade_create_post(uuid, text, text, text[], text) from public, anon;
revoke all on function public.trade_update_post(uuid, text, text, text[], text) from public, anon;
revoke all on function public.trade_delete_post(uuid) from public, anon;
revoke all on function public.trade_request(uuid, uuid, text) from public, anon;
revoke all on function public.trade_respond(uuid, boolean) from public, anon;
revoke all on function public.trade_cancel_request(uuid) from public, anon;
revoke all on function public.trade_confirm(uuid) from public, anon;
grant execute on function public.trade_create_post(uuid, text, text, text[], text) to authenticated;
grant execute on function public.trade_update_post(uuid, text, text, text[], text) to authenticated;
grant execute on function public.trade_delete_post(uuid) to authenticated;
grant execute on function public.trade_request(uuid, uuid, text) to authenticated;
grant execute on function public.trade_respond(uuid, boolean) to authenticated;
grant execute on function public.trade_cancel_request(uuid) to authenticated;
grant execute on function public.trade_confirm(uuid) to authenticated;
