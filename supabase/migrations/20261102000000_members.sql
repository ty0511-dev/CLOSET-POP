-- =============================================================================
-- CAPSULE POP · 회원 시스템 + 결제/추첨 데이터 구조
-- Supabase SQL Editor에서 그대로 실행하거나 `supabase db push`로 적용한다.
-- 기존 데이터를 삭제하지 않으며, 여러 번 실행해도 안전하도록 IF NOT EXISTS를 사용한다.
-- =============================================================================

create extension if not exists citext with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- -----------------------------------------------------------------------------
-- 1. 회원 프로필 (auth.users 1:1) — 비밀번호는 Supabase Auth가 bcrypt로 저장, 여기엔 저장하지 않음
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  nickname            extensions.citext not null,
  avatar_url          text,
  interests           text[] not null default '{}',
  marketing_opt_in    boolean not null default false,
  marketing_opt_in_at timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint profiles_nickname_format check (char_length(nickname::text) between 2 and 12 and nickname::text ~ '^[가-힣A-Za-z0-9_]+$'),
  constraint profiles_interests_valid check (interests <@ array['character','anime','animal','daily','keyring','miniature','figure']::text[])
);
create unique index if not exists profiles_nickname_key on public.profiles (nickname);

-- 약관·개인정보·마케팅 동의 이력 (동의 여부와 시점을 버전별로 기록)
create table if not exists public.consents (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('terms', 'privacy', 'marketing')),
  version     text not null,
  agreed      boolean not null,
  created_at  timestamptz not null default now()
);
create index if not exists consents_user_idx on public.consents (user_id, kind, created_at desc);

-- 교환 게시판 등에 노출되는 공개 프로필 (이메일·동의 정보 제외)
create or replace view public.public_profiles with (security_invoker = false) as
  select id, nickname::text as nickname, avatar_url from public.profiles;

-- 가입 시 프로필 + 동의 기록 생성
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  marketing boolean := coalesce((meta ->> 'marketing_opt_in')::boolean, false);
begin
  if coalesce((meta ->> 'terms_agreed')::boolean, false) is not true
     or coalesce((meta ->> 'privacy_agreed')::boolean, false) is not true then
    raise exception 'REQUIRED_CONSENT_MISSING';
  end if;

  insert into public.profiles (id, nickname, interests, marketing_opt_in, marketing_opt_in_at)
  values (
    new.id,
    meta ->> 'nickname',
    coalesce(array(select jsonb_array_elements_text(meta -> 'interests')), '{}'),
    marketing,
    case when marketing then now() end
  );

  insert into public.consents (user_id, kind, version, agreed) values
    (new.id, 'terms',     coalesce(meta ->> 'terms_version', 'unknown'),   true),
    (new.id, 'privacy',   coalesce(meta ->> 'privacy_version', 'unknown'), true),
    (new.id, 'marketing', coalesce(meta ->> 'terms_version', 'unknown'),   marketing);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at 자동 갱신 + 마케팅 동의 변경 시 이력 기록
create or replace function public.profiles_before_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if new.marketing_opt_in is distinct from old.marketing_opt_in then
    new.marketing_opt_in_at := case when new.marketing_opt_in then now() end;
    insert into public.consents (user_id, kind, version, agreed)
    values (new.id, 'marketing', 'profile-edit', new.marketing_opt_in);
  end if;
  return new;
end $$;

drop trigger if exists profiles_before_update on public.profiles;
create trigger profiles_before_update before update on public.profiles
  for each row execute function public.profiles_before_update();

-- 중복 확인 (비로그인 상태의 회원가입 화면에서도 호출)
create or replace function public.is_email_available(p_email text)
returns boolean language sql stable security definer set search_path = public, auth as $$
  select not exists (select 1 from auth.users where lower(email) = lower(trim(p_email)));
$$;

create or replace function public.is_nickname_available(p_nickname text)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select not exists (
    select 1 from public.profiles
    where nickname = trim(p_nickname)::extensions.citext
      and id is distinct from auth.uid()  -- 로그인한 본인의 현재 닉네임은 사용 가능
  );
$$;

grant execute on function public.is_email_available(text) to anon, authenticated;
grant execute on function public.is_nickname_available(text) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. 상품 재고 (서버 추첨의 기준) — 상품명·이미지 등 표시용 정보는 프론트 카탈로그(lib/catalog.ts)
-- -----------------------------------------------------------------------------
create table if not exists public.machines (
  id         text primary key,
  type       text not null check (type in ('gacha', 'kuji')),
  name       text not null,
  price      integer not null check (price > 0),
  open_at    timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.machine_slots (
  machine_id    text not null references public.machines (id) on delete cascade,
  product_id    text not null,
  grade         text not null,
  initial_stock integer not null check (initial_stock >= 0),
  stock         integer not null check (stock >= 0),
  primary key (machine_id, product_id)
);

-- -----------------------------------------------------------------------------
-- 3. 주문(테스트 결제) → 추첨 → 결과 → 컬렉션
-- -----------------------------------------------------------------------------
create table if not exists public.orders (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users (id) on delete cascade,
  machine_id        text not null references public.machines (id),
  draw_count        integer not null check (draw_count in (1, 3, 5, 10)),
  amount            integer not null check (amount > 0),
  is_test           boolean not null default true check (is_test),  -- 실제 결제는 이 스키마로 처리하지 않음
  provider          text not null default 'kakaopay_test',
  provider_tid      text unique,
  status            text not null default 'ready' check (status in ('ready', 'paid', 'failed', 'cancelled')),
  approved_at       timestamptz,
  created_at        timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);

create table if not exists public.draws (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null unique references public.orders (id) on delete cascade, -- 결제 1건당 추첨 1회
  user_id     uuid not null references auth.users (id) on delete cascade,
  machine_id  text not null references public.machines (id),
  revealed    integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists draws_user_idx on public.draws (user_id, created_at desc);

create table if not exists public.collection_items (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users (id) on delete cascade,
  product_id   text not null,
  grade        text not null,
  machine_id   text not null references public.machines (id),
  acquired_by  text not null default 'draw' check (acquired_by in ('draw', 'trade')),
  acquired_at  timestamptz not null default now(),
  trade_lock   uuid
);
create index if not exists collection_owner_idx on public.collection_items (owner_id, acquired_at desc);

create table if not exists public.draw_results (
  draw_id            uuid not null references public.draws (id) on delete cascade,
  idx                integer not null,
  product_id         text not null,
  grade              text not null,
  collection_item_id uuid references public.collection_items (id) on delete set null,
  primary key (draw_id, idx)
);

-- -----------------------------------------------------------------------------
-- 4. 교환 게시판
-- -----------------------------------------------------------------------------
create table if not exists public.trade_posts (
  id               uuid primary key default gen_random_uuid(),
  author_id        uuid not null references auth.users (id) on delete cascade,
  item_id          uuid not null references public.collection_items (id) on delete cascade,
  title            text not null check (char_length(title) between 1 and 60),
  body             text not null default '' check (char_length(body) <= 1000),
  want_product_ids text[] not null default '{}',
  want_text        text not null default '' check (char_length(want_text) <= 100),
  status           text not null default 'open' check (status in ('open', 'pending', 'in_progress', 'completed', 'rejected', 'cancelled')),
  created_at       timestamptz not null default now()
);
create index if not exists trade_posts_author_idx on public.trade_posts (author_id, created_at desc);

create table if not exists public.trade_requests (
  id                     uuid primary key default gen_random_uuid(),
  post_id                uuid not null references public.trade_posts (id) on delete cascade,
  requester_id           uuid not null references auth.users (id) on delete cascade,
  offer_item_id          uuid not null references public.collection_items (id) on delete cascade,
  message                text not null default '' check (char_length(message) <= 300),
  status                 text not null default 'pending' check (status in ('pending', 'in_progress', 'completed', 'rejected', 'cancelled')),
  confirmed_by_author    boolean not null default false,
  confirmed_by_requester boolean not null default false,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create index if not exists trade_requests_requester_idx on public.trade_requests (requester_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 5. 행 단위 보안 (RLS) — 회원은 자기 데이터만 조회
-- -----------------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.consents         enable row level security;
alter table public.machines         enable row level security;
alter table public.machine_slots    enable row level security;
alter table public.orders           enable row level security;
alter table public.draws            enable row level security;
alter table public.draw_results     enable row level security;
alter table public.collection_items enable row level security;
alter table public.trade_posts      enable row level security;
alter table public.trade_requests   enable row level security;

drop policy if exists "profiles: 본인 조회" on public.profiles;
create policy "profiles: 본인 조회" on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists "profiles: 본인 수정" on public.profiles;
create policy "profiles: 본인 수정" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "consents: 본인 조회" on public.consents;
create policy "consents: 본인 조회" on public.consents for select to authenticated using (user_id = auth.uid());

drop policy if exists "machines: 누구나 조회" on public.machines;
create policy "machines: 누구나 조회" on public.machines for select using (true);
drop policy if exists "machine_slots: 누구나 조회" on public.machine_slots;
create policy "machine_slots: 누구나 조회" on public.machine_slots for select using (true);

-- 주문·추첨·컬렉션: 조회만 허용. 생성·변경은 서버(service_role)에서 결제 검증 후에만 수행
drop policy if exists "orders: 본인 조회" on public.orders;
create policy "orders: 본인 조회" on public.orders for select to authenticated using (user_id = auth.uid());
drop policy if exists "draws: 본인 조회" on public.draws;
create policy "draws: 본인 조회" on public.draws for select to authenticated using (user_id = auth.uid());
drop policy if exists "draw_results: 본인 조회" on public.draw_results;
create policy "draw_results: 본인 조회" on public.draw_results for select to authenticated
  using (exists (select 1 from public.draws d where d.id = draw_id and d.user_id = auth.uid()));
drop policy if exists "collection: 본인 조회" on public.collection_items;
create policy "collection: 본인 조회" on public.collection_items for select to authenticated using (owner_id = auth.uid());

-- 교환 게시판: 게시글은 공개, 신청은 당사자만
drop policy if exists "trade_posts: 누구나 조회" on public.trade_posts;
create policy "trade_posts: 누구나 조회" on public.trade_posts for select using (true);
drop policy if exists "trade_posts: 본인 소유 상품으로 작성" on public.trade_posts;
create policy "trade_posts: 본인 소유 상품으로 작성" on public.trade_posts for insert to authenticated
  with check (author_id = auth.uid() and exists (
    select 1 from public.collection_items c where c.id = item_id and c.owner_id = auth.uid() and c.trade_lock is null));
drop policy if exists "trade_requests: 당사자 조회" on public.trade_requests;
create policy "trade_requests: 당사자 조회" on public.trade_requests for select to authenticated
  using (requester_id = auth.uid() or exists (select 1 from public.trade_posts p where p.id = post_id and p.author_id = auth.uid()));
drop policy if exists "trade_requests: 본인 소유 상품으로 신청" on public.trade_requests;
create policy "trade_requests: 본인 소유 상품으로 신청" on public.trade_requests for insert to authenticated
  with check (requester_id = auth.uid() and exists (
    select 1 from public.collection_items c where c.id = offer_item_id and c.owner_id = auth.uid() and c.trade_lock is null));

grant select on public.public_profiles to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 6. 서버 추첨 함수 — 결제 승인(status='paid') 확인 후에만, 결제 1건당 1회만 실행
--    service_role 전용: 브라우저에서 직접 호출할 수 없다.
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

  select * into m from public.machines where id = o.machine_id;
  if m.open_at > now() then raise exception 'MACHINE_NOT_OPEN'; end if;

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

  return v_draw;
end $$;

revoke all on function public.perform_draw(uuid) from public, anon, authenticated;
grant execute on function public.perform_draw(uuid) to service_role;

-- -----------------------------------------------------------------------------
-- 7. 프로필 이미지 저장소 — 공개 조회, 본인 폴더({user_id}/...)에만 업로드
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "avatars: 본인 폴더 업로드" on storage.objects;
create policy "avatars: 본인 폴더 업로드" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars: 본인 파일 수정" on storage.objects;
create policy "avatars: 본인 파일 수정" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "avatars: 본인 파일 삭제" on storage.objects;
create policy "avatars: 본인 파일 삭제" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
