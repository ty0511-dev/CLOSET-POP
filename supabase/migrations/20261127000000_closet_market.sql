-- =============================================================================
-- AI CLOSET · 착용 기록 · 옷장 분석 · 중고마켓 · 채팅
-- Supabase 대시보드 → SQL Editor → New query 에 전체를 붙여 넣고 Run.
-- (20261126000000_ai_closet.sql 을 먼저 실행한 뒤에 실행. 여러 번 실행해도 안전)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 11. 착용 기록 — 옷 하나당 하루 한 번. 미래 날짜는 기록할 수 없다 (한국 시간 기준)
-- -----------------------------------------------------------------------------
create table if not exists public.wear_logs (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users (id) on delete cascade,
  cloth_id    uuid not null references public.clothes (id) on delete cascade,
  worn_on     date not null default ((now() at time zone 'Asia/Seoul')::date),
  outfit_id   uuid references public.outfits (id) on delete set null,
  created_at  timestamptz not null default now(),
  unique (cloth_id, worn_on)
);
create index if not exists wear_logs_owner_idx on public.wear_logs (owner_id, worn_on desc);

alter table public.wear_logs enable row level security;
drop policy if exists "wear_logs: 본인 조회" on public.wear_logs;
create policy "wear_logs: 본인 조회" on public.wear_logs for select to authenticated using (owner_id = auth.uid());
drop policy if exists "wear_logs: 본인 기록" on public.wear_logs;
create policy "wear_logs: 본인 기록" on public.wear_logs for insert to authenticated
  with check (owner_id = auth.uid() and public.owns_cloth(cloth_id)
    and (outfit_id is null or public.owns_outfit(outfit_id))
    and worn_on <= (now() at time zone 'Asia/Seoul')::date and worn_on >= date '2000-01-01');
drop policy if exists "wear_logs: 본인 삭제" on public.wear_logs;
create policy "wear_logs: 본인 삭제" on public.wear_logs for delete to authenticated using (owner_id = auth.uid());
revoke update on public.wear_logs from anon, authenticated;

-- -----------------------------------------------------------------------------
-- 12. 옷의 판매 상태 — 중고마켓 글의 상태를 트리거가 그대로 옮겨 적는다 (사용자는 직접 못 바꿈)
--     none: 판매 안 함 / selling: 판매 중 / reserved: 예약 중 / sold: 판매 완료(코디 추천에서 제외)
-- -----------------------------------------------------------------------------
alter table public.clothes add column if not exists sale_status text not null default 'none'
  check (sale_status in ('none', 'selling', 'reserved', 'sold'));

revoke insert, update on public.clothes from anon, authenticated;
grant insert (owner_id, image_path, name, category, colors, seasons, styles, material, brand, memo, ai_tagged) on public.clothes to authenticated;
grant update (image_path, name, category, colors, seasons, styles, material, brand, memo, ai_tagged) on public.clothes to authenticated;

-- 옷장 분석 AI 결과 (회원당 최신 1개)
create table if not exists public.closet_insights (
  owner_id    uuid primary key references auth.users (id) on delete cascade,
  result      jsonb not null,
  created_at  timestamptz not null default now()
);
alter table public.closet_insights enable row level security;
drop policy if exists "closet_insights: 본인" on public.closet_insights;
create policy "closet_insights: 본인" on public.closet_insights for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- -----------------------------------------------------------------------------
-- 13. 중고마켓 — 판매글 · 찜
--     사진은 community 버킷의 판매자 폴더에 복사해 둔다 (옷장에서 옷을 지워도 판매글 사진은 남는다)
-- -----------------------------------------------------------------------------
create table if not exists public.listings (
  id           uuid primary key default gen_random_uuid(),
  seller_id    uuid not null references auth.users (id) on delete cascade,
  cloth_id     uuid references public.clothes (id) on delete set null,
  title        text not null check (char_length(title) between 1 and 40),
  price        integer not null check (price between 0 and 10000000),
  condition    text not null check (condition in ('new', 'like_new', 'good', 'fair')),
  size         text not null default '' check (char_length(size) <= 20),
  category     text not null check (category in ('top', 'bottom', 'outer', 'dress', 'shoes', 'bag', 'accessory')),
  description  text not null default '' check (char_length(description) <= 1000),
  image_path   text not null,
  status       text not null default 'selling' check (status in ('selling', 'reserved', 'sold')),
  buyer_id     uuid references auth.users (id) on delete set null,
  like_count   integer not null default 0,
  chat_count   integer not null default 0,
  sold_at      timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
-- 옷 한 벌에 판매글 하나
create unique index if not exists listings_cloth_key on public.listings (cloth_id) where cloth_id is not null;
create index if not exists listings_created_idx on public.listings (created_at desc);
create index if not exists listings_seller_idx on public.listings (seller_id, created_at desc);
create index if not exists listings_buyer_idx on public.listings (buyer_id) where buyer_id is not null;

create table if not exists public.listing_likes (
  listing_id  uuid not null references public.listings (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (listing_id, user_id)
);
create index if not exists listing_likes_user_idx on public.listing_likes (user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 14. 판매자–구매자 채팅 (판매글마다 구매 희망자 1명당 대화방 1개)
-- -----------------------------------------------------------------------------
create table if not exists public.chats (
  id               uuid primary key default gen_random_uuid(),
  listing_id       uuid not null references public.listings (id) on delete cascade,
  seller_id        uuid not null references auth.users (id) on delete cascade,
  buyer_id         uuid not null references auth.users (id) on delete cascade,
  last_message     text not null default '',
  last_message_at  timestamptz not null default now(),
  seller_read_at   timestamptz not null default now(),
  buyer_read_at    timestamptz not null default now(),
  created_at       timestamptz not null default now(),
  unique (listing_id, buyer_id)
);
create index if not exists chats_seller_idx on public.chats (seller_id, last_message_at desc);
create index if not exists chats_buyer_idx on public.chats (buyer_id, last_message_at desc);

create table if not exists public.chat_messages (
  id          uuid primary key default gen_random_uuid(),
  chat_id     uuid not null references public.chats (id) on delete cascade,
  sender_id   uuid not null references auth.users (id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 1000),
  created_at  timestamptz not null default now()
);
create index if not exists chat_messages_chat_idx on public.chat_messages (chat_id, created_at);

create or replace function public.is_chat_member(p_chat uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.chats where id = p_chat and auth.uid() in (seller_id, buyer_id));
$$;
grant execute on function public.is_chat_member(uuid) to authenticated;

-- 판매글: 수정 시각, 판매 완료 시각, 구매자 확인
create or replace function public.listings_before_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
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
drop trigger if exists listings_before_write on public.listings;
create trigger listings_before_write before insert or update on public.listings
  for each row execute function public.listings_before_write();

-- 판매글 상태 → 옷장의 옷 상태
create or replace function public.listings_sync_cloth()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.cloth_id is not null then update public.clothes set sale_status = 'none' where id = old.cloth_id; end if;
    return null;
  end if;
  if new.cloth_id is not null then update public.clothes set sale_status = new.status where id = new.cloth_id; end if;
  return null;
end $$;
drop trigger if exists listings_sync_cloth on public.listings;
create trigger listings_sync_cloth after insert or update of status or delete on public.listings
  for each row execute function public.listings_sync_cloth();

-- 찜 개수
create or replace function public.on_listing_like()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.listings set like_count = like_count + 1 where id = new.listing_id;
  else
    update public.listings set like_count = greatest(like_count - 1, 0) where id = old.listing_id;
  end if;
  return null;
end $$;
drop trigger if exists listing_likes_changed on public.listing_likes;
create trigger listing_likes_changed after insert or delete on public.listing_likes
  for each row execute function public.on_listing_like();

-- 메시지 → 대화방 미리보기·시간 갱신, 보낸 사람은 읽음 처리
create or replace function public.on_chat_message()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.chats set
    last_message = left(new.body, 100),
    last_message_at = new.created_at,
    seller_read_at = case when seller_id = new.sender_id then new.created_at else seller_read_at end,
    buyer_read_at  = case when buyer_id  = new.sender_id then new.created_at else buyer_read_at end
  where id = new.chat_id;
  return null;
end $$;
drop trigger if exists chat_messages_after_insert on public.chat_messages;
create trigger chat_messages_after_insert after insert on public.chat_messages
  for each row execute function public.on_chat_message();

-- 대화 시작 (이미 있으면 그 방을 돌려준다). 판매 완료된 글에는 새 대화를 열 수 없다
create or replace function public.open_chat(p_listing uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_seller uuid;
  v_status text;
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and onboarded) then raise exception 'NOT_ONBOARDED'; end if;
  select seller_id, status into v_seller, v_status from public.listings where id = p_listing;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v_seller = auth.uid() then raise exception 'OWN_LISTING'; end if;
  select id into v_id from public.chats where listing_id = p_listing and buyer_id = auth.uid();
  if v_id is not null then return v_id; end if;
  if v_status = 'sold' then raise exception 'SOLD'; end if;
  insert into public.chats (listing_id, seller_id, buyer_id) values (p_listing, v_seller, auth.uid()) returning id into v_id;
  update public.listings set chat_count = chat_count + 1 where id = p_listing;
  return v_id;
end $$;

create or replace function public.mark_chat_read(p_chat uuid)
returns void language sql security definer set search_path = public as $$
  update public.chats set
    seller_read_at = case when seller_id = auth.uid() then now() else seller_read_at end,
    buyer_read_at  = case when buyer_id  = auth.uid() then now() else buyer_read_at end
  where id = p_chat and auth.uid() in (seller_id, buyer_id);
$$;

-- 내 대화방 목록 (상대 닉네임·상품·안 읽은 수 포함)
create or replace function public.my_chats()
returns table (
  id uuid, listing_id uuid, listing_title text, listing_image text, listing_price integer, listing_status text,
  i_am_seller boolean, other_id uuid, other_nickname text, other_avatar text,
  last_message text, last_message_at timestamptz, unread integer
) language sql stable security definer set search_path = public as $$
  select c.id, l.id, l.title, l.image_path, l.price, l.status,
         c.seller_id = auth.uid(),
         o.id, o.nickname::text, o.avatar_url,
         c.last_message, c.last_message_at,
         (select count(*)::integer from public.chat_messages m
           where m.chat_id = c.id and m.sender_id <> auth.uid()
             and m.created_at > case when c.seller_id = auth.uid() then c.seller_read_at else c.buyer_read_at end)
    from public.chats c
    join public.listings l on l.id = c.listing_id
    left join public.profiles o on o.id = case when c.seller_id = auth.uid() then c.buyer_id else c.seller_id end
   where auth.uid() in (c.seller_id, c.buyer_id)
   order by c.last_message_at desc;
$$;

revoke all on function public.open_chat(uuid), public.mark_chat_read(uuid), public.my_chats() from public, anon;
grant execute on function public.open_chat(uuid), public.mark_chat_read(uuid), public.my_chats() to authenticated;

-- -----------------------------------------------------------------------------
-- 15. RLS
-- -----------------------------------------------------------------------------
alter table public.listings      enable row level security;
alter table public.listing_likes enable row level security;
alter table public.chats         enable row level security;
alter table public.chat_messages enable row level security;

-- 판매글: 누구나 조회, 가입을 마친 회원이 본인 이름·본인 옷·본인 사진으로만 등록
drop policy if exists "listings: 누구나 조회" on public.listings;
create policy "listings: 누구나 조회" on public.listings for select using (true);
drop policy if exists "listings: 본인 등록" on public.listings;
create policy "listings: 본인 등록" on public.listings for insert to authenticated
  with check (seller_id = auth.uid()
    and exists (select 1 from public.profiles pr where pr.id = auth.uid() and pr.onboarded)
    and (cloth_id is null or public.owns_cloth(cloth_id))
    and image_path like auth.uid()::text || '/%');
drop policy if exists "listings: 본인 수정" on public.listings;
create policy "listings: 본인 수정" on public.listings for update to authenticated
  using (seller_id = auth.uid()) with check (seller_id = auth.uid() and image_path like auth.uid()::text || '/%');
drop policy if exists "listings: 본인 삭제" on public.listings;
create policy "listings: 본인 삭제" on public.listings for delete to authenticated using (seller_id = auth.uid());
revoke insert, update on public.listings from anon, authenticated;
grant insert (seller_id, cloth_id, title, price, condition, size, category, description, image_path) on public.listings to authenticated;
grant update (title, price, condition, size, category, description, image_path, status, buyer_id) on public.listings to authenticated;

-- 찜: 본인 것만 조회·추가·취소, 내 글에는 불가 (개수는 like_count로 공개)
drop policy if exists "listing_likes: 본인 조회" on public.listing_likes;
create policy "listing_likes: 본인 조회" on public.listing_likes for select to authenticated using (user_id = auth.uid());
drop policy if exists "listing_likes: 남의 글에만" on public.listing_likes;
create policy "listing_likes: 남의 글에만" on public.listing_likes for insert to authenticated
  with check (user_id = auth.uid() and not exists (select 1 from public.listings l where l.id = listing_id and l.seller_id = auth.uid()));
drop policy if exists "listing_likes: 본인 취소" on public.listing_likes;
create policy "listing_likes: 본인 취소" on public.listing_likes for delete to authenticated using (user_id = auth.uid());

-- 채팅: 대화 당사자만. 방은 open_chat 으로만 만들고, 메시지는 본인 이름으로만 보낸다 (수정·삭제 불가)
drop policy if exists "chats: 당사자 조회" on public.chats;
create policy "chats: 당사자 조회" on public.chats for select to authenticated using (auth.uid() in (seller_id, buyer_id));
revoke insert, update, delete on public.chats from anon, authenticated;

drop policy if exists "chat_messages: 당사자 조회" on public.chat_messages;
create policy "chat_messages: 당사자 조회" on public.chat_messages for select to authenticated using (public.is_chat_member(chat_id));
drop policy if exists "chat_messages: 당사자 전송" on public.chat_messages;
create policy "chat_messages: 당사자 전송" on public.chat_messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_chat_member(chat_id));
revoke update, delete on public.chat_messages from anon, authenticated;

-- 새 메시지를 실시간으로 받는다 (Supabase Realtime, RLS 그대로 적용)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages') then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end $$;
