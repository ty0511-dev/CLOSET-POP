-- =============================================================================
-- AI CLOSET · 전체 데이터 구조 (새 Supabase 프로젝트용)
-- Supabase 대시보드 → SQL Editor → New query 에 전체를 붙여 넣고 Run.
-- 여러 번 실행해도 안전하도록 IF NOT EXISTS / DROP ... IF EXISTS 를 사용한다.
-- =============================================================================

create extension if not exists citext with schema extensions;

-- -----------------------------------------------------------------------------
-- 1. 회원 프로필 · 동의 기록
--    이메일 가입: 가입 화면에서 닉네임·약관 동의를 받아 바로 프로필 완성
--    간편 로그인(Google·카카오): 닉네임 없이 프로필 생성 → /welcome 에서 닉네임·약관 동의 후 완성
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  nickname            extensions.citext,
  avatar_url          text,
  onboarded           boolean not null default false,
  points              integer not null default 0,
  marketing_opt_in    boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint profiles_nickname_format check (
    nickname is null or (char_length(nickname::text) between 2 and 12 and nickname::text ~ '^[가-힣A-Za-z0-9_]+$'))
);
create unique index if not exists profiles_nickname_key on public.profiles (nickname);

create table if not exists public.consents (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('terms', 'privacy', 'marketing')),
  version     text not null,
  agreed      boolean not null,
  created_at  timestamptz not null default now()
);
create index if not exists consents_user_idx on public.consents (user_id, kind, created_at desc);

-- 커뮤니티에 보이는 공개 프로필 (이메일·동의·포인트 제외)
create or replace view public.public_profiles with (security_invoker = false) as
  select id, nickname::text as nickname, avatar_url from public.profiles;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  agreed boolean := coalesce((meta ->> 'terms_agreed')::boolean, false) and coalesce((meta ->> 'privacy_agreed')::boolean, false);
  marketing boolean := coalesce((meta ->> 'marketing_opt_in')::boolean, false);
begin
  if agreed and meta ? 'nickname' then
    -- 이메일 가입: 닉네임과 동의가 함께 들어온다
    insert into public.profiles (id, nickname, onboarded, marketing_opt_in)
    values (new.id, meta ->> 'nickname', true, marketing);
    insert into public.consents (user_id, kind, version, agreed) values
      (new.id, 'terms',     coalesce(meta ->> 'terms_version', 'unknown'),   true),
      (new.id, 'privacy',   coalesce(meta ->> 'privacy_version', 'unknown'), true),
      (new.id, 'marketing', coalesce(meta ->> 'terms_version', 'unknown'),   marketing);
  else
    -- 간편 로그인: 프로필 사진만 받아 두고, 닉네임·동의는 /welcome 에서 받는다
    insert into public.profiles (id, avatar_url) values (new.id, coalesce(meta ->> 'avatar_url', meta ->> 'picture'));
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.profiles_before_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if new.marketing_opt_in is distinct from old.marketing_opt_in then
    insert into public.consents (user_id, kind, version, agreed) values (new.id, 'marketing', 'profile-edit', new.marketing_opt_in);
  end if;
  return new;
end $$;

drop trigger if exists profiles_before_update on public.profiles;
create trigger profiles_before_update before update on public.profiles
  for each row execute function public.profiles_before_update();

-- 간편 로그인 회원의 가입 마무리 (닉네임 + 약관 동의)
create or replace function public.complete_onboarding(p_nickname text, p_marketing boolean, p_terms_version text, p_privacy_version text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  update public.profiles
     set nickname = trim(p_nickname), onboarded = true, marketing_opt_in = coalesce(p_marketing, false)
   where id = auth.uid() and onboarded = false;
  if not found then raise exception 'ALREADY_ONBOARDED'; end if;
  insert into public.consents (user_id, kind, version, agreed) values
    (auth.uid(), 'terms',     p_terms_version,   true),
    (auth.uid(), 'privacy',   p_privacy_version, true),
    (auth.uid(), 'marketing', p_terms_version,   coalesce(p_marketing, false));
end $$;

create or replace function public.is_email_available(p_email text)
returns boolean language sql stable security definer set search_path = public, auth as $$
  select not exists (select 1 from auth.users where lower(email) = lower(trim(p_email)));
$$;

create or replace function public.is_nickname_available(p_nickname text)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select not exists (
    select 1 from public.profiles
    where nickname = trim(p_nickname)::extensions.citext and id is distinct from auth.uid());
$$;

revoke all on function public.complete_onboarding(text, boolean, text, text) from public, anon;
grant execute on function public.complete_onboarding(text, boolean, text, text) to authenticated;
grant execute on function public.is_email_available(text) to anon, authenticated;
grant execute on function public.is_nickname_available(text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. 옷장 (내 옷)
-- -----------------------------------------------------------------------------
create table if not exists public.clothes (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users (id) on delete cascade,
  image_path   text,                -- closet 버킷 경로 ({user_id}/...)
  name         text not null check (char_length(name) between 1 and 40),
  category     text not null check (category in ('top', 'bottom', 'outer', 'dress', 'shoes', 'bag', 'accessory')),
  colors       text[] not null default '{}',
  seasons      text[] not null default '{}' check (seasons <@ array['spring', 'summer', 'fall', 'winter']::text[]),
  styles       text[] not null default '{}',
  material     text not null default '' check (char_length(material) <= 30),
  brand        text not null default '' check (char_length(brand) <= 30),
  memo         text not null default '' check (char_length(memo) <= 200),
  ai_tagged    boolean not null default false,  -- AI가 분류한 값인지 (사용자가 수정해도 유지)
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists clothes_owner_idx on public.clothes (owner_id, created_at desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end $$;

drop trigger if exists clothes_touch on public.clothes;
create trigger clothes_touch before update on public.clothes for each row execute function public.touch_updated_at();

-- -----------------------------------------------------------------------------
-- 3. 저장한 코디 (AI 스타일리스트 추천 또는 직접 구성)
-- -----------------------------------------------------------------------------
create table if not exists public.outfits (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 40),
  occasion    text not null default '' check (char_length(occasion) <= 60),
  note        text not null default '' check (char_length(note) <= 1000),
  source      text not null default 'ai' check (source in ('ai', 'manual')),
  created_at  timestamptz not null default now()
);
create index if not exists outfits_owner_idx on public.outfits (owner_id, created_at desc);

create table if not exists public.outfit_items (
  outfit_id  uuid not null references public.outfits (id) on delete cascade,
  item_id    uuid not null references public.clothes (id) on delete cascade,
  position   integer not null default 0,
  primary key (outfit_id, item_id)
);

-- -----------------------------------------------------------------------------
-- 4. 커뮤니티 — 게시글 · 좋아요 · 댓글 · 구매 고민 투표
-- -----------------------------------------------------------------------------
create table if not exists public.posts (
  id             uuid primary key default gen_random_uuid(),
  author_id      uuid not null references auth.users (id) on delete cascade,
  kind           text not null default 'ootd' check (kind in ('ootd', 'question', 'vote')),
  title          text not null check (char_length(title) between 1 and 60),
  body           text not null default '' check (char_length(body) <= 2000),
  images         text[] not null default '{}' check (cardinality(images) <= 4),  -- community 버킷 경로
  outfit_id      uuid references public.outfits (id) on delete set null,
  like_count     integer not null default 0,
  comment_count  integer not null default 0,
  created_at     timestamptz not null default now()
);
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists posts_author_idx on public.posts (author_id, created_at desc);

create table if not exists public.post_likes (
  post_id     uuid not null references public.posts (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (post_id, user_id)   -- 한 사람이 한 글에 한 번만
);

create table if not exists public.comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts (id) on delete cascade,
  author_id   uuid not null references auth.users (id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 500),
  created_at  timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);

-- 구매 고민 글(kind = 'vote')에 대한 살까/말까 투표
create table if not exists public.post_votes (
  post_id     uuid not null references public.posts (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  choice      text not null check (choice in ('buy', 'skip')),
  created_at  timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- AI 구매 도우미 기록 (커뮤니티 투표로 공유하면 post_id 연결)
create table if not exists public.purchase_checks (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid not null references auth.users (id) on delete cascade,
  image_path    text,
  product_name  text not null check (char_length(product_name) between 1 and 60),
  price         integer check (price is null or price >= 0),
  link          text not null default '' check (char_length(link) <= 500),
  ai_result     jsonb,
  post_id       uuid references public.posts (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index if not exists purchase_checks_owner_idx on public.purchase_checks (owner_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 5. 포인트 — 장부(ledger)에만 기록하고, 서버 트리거만 쓸 수 있다
--    같은 (회원, 사유, 대상)은 한 번만 적립 → 좋아요 취소/재클릭, 글 삭제 후 재작성 등으로 반복 적립 불가
--    하루 한도: 글 3회, 댓글 10회 (한국 시간 기준)
-- -----------------------------------------------------------------------------
create table if not exists public.point_ledger (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  amount      integer not null,
  reason      text not null check (reason in ('signup', 'post', 'comment', 'like_received', 'vote')),
  ref_id      text not null,
  created_at  timestamptz not null default now(),
  unique (user_id, reason, ref_id)
);
create index if not exists point_ledger_user_idx on public.point_ledger (user_id, created_at desc);

create or replace function public.award_points(p_user uuid, p_amount integer, p_reason text, p_ref text, p_daily_cap integer default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  today_count integer;
begin
  if p_daily_cap is not null then
    select count(*) into today_count from public.point_ledger
     where user_id = p_user and reason = p_reason
       and created_at >= date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul';
    if today_count >= p_daily_cap then return; end if;
  end if;
  insert into public.point_ledger (user_id, amount, reason, ref_id) values (p_user, p_amount, p_reason, p_ref)
  on conflict (user_id, reason, ref_id) do nothing;
  if found then
    update public.profiles set points = points + p_amount where id = p_user;
  end if;
end $$;
revoke all on function public.award_points(uuid, integer, text, text, integer) from public, anon, authenticated;

-- 가입 마무리 시 +100
create or replace function public.on_profile_onboarded()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.onboarded and (tg_op = 'INSERT' or not old.onboarded) then
    perform public.award_points(new.id, 100, 'signup', new.id::text);
  end if;
  return null;
end $$;
drop trigger if exists profiles_onboarded on public.profiles;
create trigger profiles_onboarded after insert or update of onboarded on public.profiles
  for each row execute function public.on_profile_onboarded();

-- 글 작성 +10 (하루 3회)
create or replace function public.on_post_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.award_points(new.author_id, 10, 'post', new.id::text, 3);
  return null;
end $$;
drop trigger if exists posts_award on public.posts;
create trigger posts_award after insert on public.posts for each row execute function public.on_post_created();

-- 좋아요: 개수 갱신 + 받은 사람 +1 (같은 사람의 같은 글 좋아요는 한 번만)
create or replace function public.on_like_changed()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_author uuid;
begin
  if tg_op = 'INSERT' then
    update public.posts set like_count = like_count + 1 where id = new.post_id returning author_id into v_author;
    if v_author is distinct from new.user_id then
      perform public.award_points(v_author, 1, 'like_received', new.post_id::text || ':' || new.user_id::text);
    end if;
  else
    update public.posts set like_count = greatest(like_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end $$;
drop trigger if exists post_likes_changed on public.post_likes;
create trigger post_likes_changed after insert or delete on public.post_likes for each row execute function public.on_like_changed();

-- 댓글: 개수 갱신 + 남의 글에 쓴 댓글 +2 (하루 10회, 같은 글엔 한 번만)
create or replace function public.on_comment_changed()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_author uuid;
begin
  if tg_op = 'INSERT' then
    update public.posts set comment_count = comment_count + 1 where id = new.post_id returning author_id into v_author;
    if v_author is distinct from new.author_id then
      perform public.award_points(new.author_id, 2, 'comment', new.post_id::text, 10);
    end if;
  else
    update public.posts set comment_count = greatest(comment_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end $$;
drop trigger if exists comments_changed on public.comments;
create trigger comments_changed after insert or delete on public.comments for each row execute function public.on_comment_changed();

-- 투표 참여 +1 (글마다 한 번)
create or replace function public.on_vote_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.award_points(new.user_id, 1, 'vote', new.post_id::text);
  return null;
end $$;
drop trigger if exists post_votes_award on public.post_votes;
create trigger post_votes_award after insert on public.post_votes for each row execute function public.on_vote_created();

-- -----------------------------------------------------------------------------
-- 6. 여행 플래너
-- -----------------------------------------------------------------------------
create table if not exists public.trips (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 40),
  destination  text not null check (char_length(destination) between 1 and 60),
  latitude     double precision,
  longitude    double precision,
  start_date   date not null,
  end_date     date not null,
  purpose      text not null default '' check (char_length(purpose) <= 100),
  weather      jsonb,    -- { source: 'open-meteo' | 'manual', days: [...] }
  plan         jsonb,    -- AI 추천 결과
  created_at   timestamptz not null default now(),
  check (end_date >= start_date and end_date - start_date <= 30)
);
create index if not exists trips_owner_idx on public.trips (owner_id, start_date desc);

create table if not exists public.trip_items (
  trip_id  uuid not null references public.trips (id) on delete cascade,
  item_id  uuid not null references public.clothes (id) on delete cascade,
  packed   boolean not null default false,
  primary key (trip_id, item_id)
);

-- -----------------------------------------------------------------------------
-- 7. 행 단위 보안 (RLS)
-- -----------------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.consents        enable row level security;
alter table public.clothes         enable row level security;
alter table public.outfits         enable row level security;
alter table public.outfit_items    enable row level security;
alter table public.posts           enable row level security;
alter table public.post_likes      enable row level security;
alter table public.comments        enable row level security;
alter table public.post_votes      enable row level security;
alter table public.purchase_checks enable row level security;
alter table public.point_ledger    enable row level security;
alter table public.trips           enable row level security;
alter table public.trip_items      enable row level security;

-- 프로필: 본인만 조회. 수정은 닉네임·사진·마케팅 동의만 (포인트·가입 상태는 서버만 변경)
drop policy if exists "profiles: 본인 조회" on public.profiles;
create policy "profiles: 본인 조회" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "profiles: 본인 수정" on public.profiles;
create policy "profiles: 본인 수정" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (nickname, avatar_url, marketing_opt_in) on public.profiles to authenticated;

drop policy if exists "consents: 본인 조회" on public.consents;
create policy "consents: 본인 조회" on public.consents for select to authenticated using (user_id = auth.uid());

-- 옷장 · 코디 · 구매 도우미 · 여행: 본인 것만
drop policy if exists "clothes: 본인" on public.clothes;
create policy "clothes: 본인" on public.clothes for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- 정책끼리 서로의 테이블을 조회하면 무한 반복(42P17)이 생기므로,
-- 소유·공유 여부 확인은 RLS를 거치지 않는 함수로 한다 (결과는 참/거짓만 돌려준다)
create or replace function public.owns_cloth(p_item uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.clothes where id = p_item and owner_id = auth.uid());
$$;
create or replace function public.owns_outfit(p_outfit uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.outfits where id = p_outfit and owner_id = auth.uid());
$$;
create or replace function public.owns_trip(p_trip uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.trips where id = p_trip and owner_id = auth.uid());
$$;
create or replace function public.is_shared_outfit(p_outfit uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.posts where outfit_id = p_outfit);
$$;
create or replace function public.is_shared_cloth(p_item uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.outfit_items oi join public.posts p on p.outfit_id = oi.outfit_id where oi.item_id = p_item);
$$;
grant execute on function public.owns_cloth(uuid), public.owns_outfit(uuid), public.owns_trip(uuid),
  public.is_shared_outfit(uuid), public.is_shared_cloth(uuid) to anon, authenticated;

drop policy if exists "outfits: 본인" on public.outfits;
create policy "outfits: 본인" on public.outfits for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
-- 커뮤니티 글에 붙은 코디는 누구나 볼 수 있다
drop policy if exists "outfits: 공유된 코디 조회" on public.outfits;
create policy "outfits: 공유된 코디 조회" on public.outfits for select using (public.is_shared_outfit(id));

drop policy if exists "outfit_items: 본인" on public.outfit_items;
create policy "outfit_items: 본인" on public.outfit_items for all to authenticated
  using (public.owns_outfit(outfit_id))
  with check (public.owns_outfit(outfit_id) and public.owns_cloth(item_id));
drop policy if exists "outfit_items: 공유된 코디 조회" on public.outfit_items;
create policy "outfit_items: 공유된 코디 조회" on public.outfit_items for select using (public.is_shared_outfit(outfit_id));
-- 공유된 코디에 들어간 옷은 누구나 조회 가능 (사진·이름·카테고리 표시용)
drop policy if exists "clothes: 공유된 코디의 옷 조회" on public.clothes;
create policy "clothes: 공유된 코디의 옷 조회" on public.clothes for select using (public.is_shared_cloth(id));

drop policy if exists "purchase_checks: 본인" on public.purchase_checks;
create policy "purchase_checks: 본인" on public.purchase_checks for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "trips: 본인" on public.trips;
create policy "trips: 본인" on public.trips for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "trip_items: 본인" on public.trip_items;
create policy "trip_items: 본인" on public.trip_items for all to authenticated
  using (public.owns_trip(trip_id))
  with check (public.owns_trip(trip_id) and public.owns_cloth(item_id));

-- 게시글: 누구나 조회, 가입을 마친 회원만 작성, 본인 글만 수정·삭제
-- 좋아요·댓글 수는 트리거만 바꾼다 (작성·수정 가능한 컬럼을 제한)
drop policy if exists "posts: 누구나 조회" on public.posts;
create policy "posts: 누구나 조회" on public.posts for select using (true);
drop policy if exists "posts: 본인 작성" on public.posts;
create policy "posts: 본인 작성" on public.posts for insert to authenticated
  with check (author_id = auth.uid()
    and exists (select 1 from public.profiles pr where pr.id = auth.uid() and pr.onboarded)
    and (outfit_id is null or public.owns_outfit(outfit_id)));
drop policy if exists "posts: 본인 수정" on public.posts;
create policy "posts: 본인 수정" on public.posts for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
drop policy if exists "posts: 본인 삭제" on public.posts;
create policy "posts: 본인 삭제" on public.posts for delete to authenticated using (author_id = auth.uid());
revoke insert, update on public.posts from anon, authenticated;
grant insert (author_id, kind, title, body, images, outfit_id) on public.posts to authenticated;
grant update (title, body) on public.posts to authenticated;

-- 좋아요: 누구나 조회, 본인 이름으로만, 자기 글에는 불가
drop policy if exists "post_likes: 누구나 조회" on public.post_likes;
create policy "post_likes: 누구나 조회" on public.post_likes for select using (true);
drop policy if exists "post_likes: 남의 글에만" on public.post_likes;
create policy "post_likes: 남의 글에만" on public.post_likes for insert to authenticated
  with check (user_id = auth.uid() and not exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid()));
drop policy if exists "post_likes: 본인 취소" on public.post_likes;
create policy "post_likes: 본인 취소" on public.post_likes for delete to authenticated using (user_id = auth.uid());

drop policy if exists "comments: 누구나 조회" on public.comments;
create policy "comments: 누구나 조회" on public.comments for select using (true);
drop policy if exists "comments: 본인 작성" on public.comments;
create policy "comments: 본인 작성" on public.comments for insert to authenticated
  with check (author_id = auth.uid() and exists (select 1 from public.profiles pr where pr.id = auth.uid() and pr.onboarded));
drop policy if exists "comments: 본인 삭제" on public.comments;
create policy "comments: 본인 삭제" on public.comments for delete to authenticated using (author_id = auth.uid());

-- 투표: 결과는 누구나, 투표 글에만, 자기 글에는 불가, 선택 변경 가능
drop policy if exists "post_votes: 누구나 조회" on public.post_votes;
create policy "post_votes: 누구나 조회" on public.post_votes for select using (true);
drop policy if exists "post_votes: 남의 투표 글에만" on public.post_votes;
create policy "post_votes: 남의 투표 글에만" on public.post_votes for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.posts p where p.id = post_id and p.kind = 'vote' and p.author_id <> auth.uid()));
drop policy if exists "post_votes: 본인 변경" on public.post_votes;
create policy "post_votes: 본인 변경" on public.post_votes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke update on public.post_votes from anon, authenticated;
grant update (choice) on public.post_votes to authenticated;

drop policy if exists "point_ledger: 본인 조회" on public.point_ledger;
create policy "point_ledger: 본인 조회" on public.point_ledger for select to authenticated using (user_id = auth.uid());

grant select on public.public_profiles to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 8. 이미지 저장소 — 본인 폴더({user_id}/...)에만 업로드
--    closet: 내 옷 사진 / community: 게시글 사진 / avatars: 프로필 사진
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('closet',    'closet',    true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('community', 'community', true, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('avatars',   'avatars',   true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "images: 본인 폴더 업로드" on storage.objects;
create policy "images: 본인 폴더 업로드" on storage.objects for insert to authenticated
  with check (bucket_id in ('closet', 'community', 'avatars') and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "images: 본인 파일 수정" on storage.objects;
create policy "images: 본인 파일 수정" on storage.objects for update to authenticated
  using (bucket_id in ('closet', 'community', 'avatars') and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "images: 본인 파일 삭제" on storage.objects;
create policy "images: 본인 파일 삭제" on storage.objects for delete to authenticated
  using (bucket_id in ('closet', 'community', 'avatars') and (storage.foldername(name))[1] = auth.uid()::text);
-- 파일 삭제·교체 시 Supabase가 조회 권한도 확인하므로 본인 폴더 조회를 허용한다
drop policy if exists "images: 본인 파일 조회" on storage.objects;
create policy "images: 본인 파일 조회" on storage.objects for select to authenticated
  using (bucket_id in ('closet', 'community', 'avatars') and (storage.foldername(name))[1] = auth.uid()::text);

-- -----------------------------------------------------------------------------
-- 9. AI 사용 횟수 — 1인당 하루 한도 (한국 시간 기준). 서버가 AI를 부르기 전에 consume_ai_quota로 1회 차감
-- -----------------------------------------------------------------------------
create table if not exists public.ai_usage (
  user_id  uuid not null references auth.users (id) on delete cascade,
  day      date not null,
  count    integer not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
drop policy if exists "ai_usage: 본인 조회" on public.ai_usage;
create policy "ai_usage: 본인 조회" on public.ai_usage for select to authenticated using (user_id = auth.uid());

-- 한도 안이면 사용 횟수(1 이상)를, 넘었으면 -1을 돌려준다
create or replace function public.consume_ai_quota(p_limit integer)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_day date := (now() at time zone 'Asia/Seoul')::date;
  v_count integer;
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  insert into public.ai_usage as u (user_id, day, count) values (auth.uid(), v_day, 1)
  on conflict (user_id, day) do update set count = u.count + 1 where u.count < greatest(p_limit, 1)
  returning count into v_count;
  return coalesce(v_count, -1);
end $$;
revoke all on function public.consume_ai_quota(integer) from public, anon;
grant execute on function public.consume_ai_quota(integer) to authenticated;

-- -----------------------------------------------------------------------------
-- 10. 여행 체크리스트 — 옷 말고 챙길 물건 (여권, 충전기 …)
-- -----------------------------------------------------------------------------
create table if not exists public.trip_checklist (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips (id) on delete cascade,
  label       text not null check (char_length(label) between 1 and 40),
  checked     boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists trip_checklist_trip_idx on public.trip_checklist (trip_id, created_at);
alter table public.trip_checklist enable row level security;
drop policy if exists "trip_checklist: 본인" on public.trip_checklist;
create policy "trip_checklist: 본인" on public.trip_checklist for all to authenticated
  using (public.owns_trip(trip_id)) with check (public.owns_trip(trip_id));
