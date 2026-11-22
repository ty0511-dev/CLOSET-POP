-- =============================================================================
-- CAPSULE POP · 교환마켓 — 수락 즉시 교환 완료
-- 20261122000000_trade_market.sql 다음에 실행한다. 기존 데이터를 지우지 않으며 여러 번 실행해도 안전하다.
--
-- 변경: 글 작성자가 신청을 '수락'하면 양쪽 최종 확인 없이 그 자리에서 두 굿즈의 소유자를 맞바꾼다.
--       (하나의 함수 = 하나의 트랜잭션. 중간에 실패하면 아무것도 바뀌지 않는다)
-- 이전 방식으로 이미 '수락됨(accepted)' 상태인 신청이 있다면 마지막 부분에서 같은 방식으로 마무리한다.
-- =============================================================================

-- 수락 = 교환 완료, 거절 = 신청 거절 + 굿즈 잠금 해제
create or replace function public.trade_respond(p_request_id uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = public as $$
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

  -- 같은 글에 대한 처리는 글 행 → 신청 행 → 굿즈 행 순서로 잠가 동시 수락을 막는다
  select * into v_post from public.trade_posts where id = v_post_id for update;
  select * into v_req from public.trade_requests where id = p_request_id for update;
  if v_post.author_id <> v_uid then raise exception 'NOT_ALLOWED'; end if;
  if v_req.status <> 'pending' then raise exception 'INVALID_STATE'; end if;

  if not p_accept then
    update public.trade_requests set status = 'rejected', updated_at = now() where id = v_req.id;
    update public.collection_items set trade_lock = null where id = v_req.offer_item_id and trade_lock = v_req.id;
    update public.trade_posts set request_count = greatest(0, request_count - 1), updated_at = now() where id = v_post.id;
    return;
  end if;

  if v_post.status <> 'open' then raise exception 'POST_NOT_OPEN'; end if;

  -- 두 굿즈가 아직 각자 소유이며 이 교환에 묶여 있는지 다시 확인
  select * into v_mine from public.collection_items where id = v_post.item_id for update;
  select * into v_theirs from public.collection_items where id = v_req.offer_item_id for update;
  if v_mine.owner_id is distinct from v_post.author_id or v_mine.trade_lock is distinct from v_post.id
     or v_theirs.owner_id is distinct from v_req.requester_id or v_theirs.trade_lock is distinct from v_req.id then
    raise exception 'ITEM_CHANGED';
  end if;

  -- 소유자 맞바꾸기
  update public.collection_items
     set owner_id = v_req.requester_id, acquired_by = 'trade', acquired_at = now(), trade_lock = null
   where id = v_mine.id;
  update public.collection_items
     set owner_id = v_post.author_id, acquired_by = 'trade', acquired_at = now(), trade_lock = null
   where id = v_theirs.id;

  update public.trade_requests
     set status = 'completed', confirmed_by_author = true, confirmed_by_requester = true, completed_at = now(), updated_at = now()
   where id = v_req.id;

  -- 같은 글의 나머지 대기 신청은 거절하고 굿즈 잠금을 푼다
  update public.collection_items set trade_lock = null
   where trade_lock in (select id from public.trade_requests where post_id = v_post.id and status = 'pending');
  update public.trade_requests set status = 'rejected', updated_at = now()
   where post_id = v_post.id and status = 'pending';

  update public.trade_posts
     set status = 'completed', accepted_request_id = v_req.id, completed_at = now(), updated_at = now()
   where id = v_post.id;
end $$;

revoke all on function public.trade_respond(uuid, boolean) from public, anon;
grant execute on function public.trade_respond(uuid, boolean) to authenticated;

-- -----------------------------------------------------------------------------
-- 이전 방식으로 '수락됨' 상태에 멈춰 있는 교환을 마무리한다 (두 굿즈가 그대로 묶여 있을 때만)
-- -----------------------------------------------------------------------------
do $$
declare
  r record;
begin
  for r in
    select q.id as req_id, q.requester_id, q.offer_item_id, p.id as post_id, p.author_id, p.item_id
      from public.trade_requests q
      join public.trade_posts p on p.id = q.post_id
     where q.status = 'accepted' and p.status = 'in_progress' and p.accepted_request_id = q.id
     for update of q, p
  loop
    if exists (select 1 from public.collection_items where id = r.item_id and owner_id = r.author_id and trade_lock = r.post_id)
       and exists (select 1 from public.collection_items where id = r.offer_item_id and owner_id = r.requester_id and trade_lock = r.req_id) then
      update public.collection_items set owner_id = r.requester_id, acquired_by = 'trade', acquired_at = now(), trade_lock = null where id = r.item_id;
      update public.collection_items set owner_id = r.author_id, acquired_by = 'trade', acquired_at = now(), trade_lock = null where id = r.offer_item_id;
      update public.trade_requests set status = 'completed', completed_at = now(), updated_at = now() where id = r.req_id;
      update public.collection_items set trade_lock = null
       where trade_lock in (select id from public.trade_requests where post_id = r.post_id and status = 'pending');
      update public.trade_requests set status = 'rejected', updated_at = now() where post_id = r.post_id and status = 'pending';
      update public.trade_posts set status = 'completed', completed_at = now(), updated_at = now() where id = r.post_id;
    end if;
  end loop;
end $$;
