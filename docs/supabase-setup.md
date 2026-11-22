# Supabase 설정 (회원 시스템)

CAPSULE POP의 회원가입·로그인·마이페이지는 Supabase(Auth + Postgres + Storage)를 사용한다.

## 1. 프로젝트 생성
- https://supabase.com → New project → Region: **Northeast Asia (Seoul)**
- Project Settings → API에서 `Project URL`, `anon` 키, `service_role` 키 확인

## 2. 환경 변수
로컬은 `.env.local`, 배포는 Vercel → Project → Settings → Environment Variables에 같은 값을 넣는다.

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...      # 서버 전용 (탈퇴 처리·결제 승인 후 추첨). 절대 NEXT_PUBLIC_ 붙이지 말 것

# 카카오페이 테스트 결제 (없으면 상세 페이지 결제 버튼이 '결제 준비 중'으로 잠김)
KAKAOPAY_SECRET_KEY=DEV...         # developers.kakaopay.com → 내 애플리케이션 → 앱 키의 Secret key(dev). NEXT_PUBLIC_ 붙이지 말 것
# KAKAOPAY_CID=TC0ONETIME          # 생략하면 테스트용 가맹점 코드 사용 (실제 금액 청구 없음)
```

## 3. 데이터베이스
SQL Editor에서 순서대로 실행한다. 모두 여러 번 실행해도 기존 데이터를 지우지 않는다.
1. `supabase/migrations/20261102000000_members.sql` — 테이블, RLS, 트리거, 추첨 함수, 프로필 이미지 버킷
2. `supabase/migrations/20261117000000_draw_count_limit.sql` — 뽑기 횟수 자유 선택(1~100회), 상품별 최대 횟수 `machines.max_draw`
3. `supabase/migrations/20261122000000_trade_market.sql` — 교환마켓: 교환 함수(RPC), 굿즈 잠금, 직접 쓰기 정책 제거
4. `supabase/migrations/20261123000000_trade_instant.sql` — 교환마켓: 수락 즉시 교환 완료
5. `supabase/migrations/20261124000000_kuji.sql` — 쿠지: 종료 시각·비공개·라스트원상 칸, 추첨 함수에 라스트원상 지급 추가
6. `supabase/seed.sql` — 가챠·쿠지 재고 (`node scripts/gen-seed.ts`로 `lib/catalog.ts`에서 다시 생성 가능)

상품별 최대 뽑기 횟수는 Table Editor → `machines` → `max_draw` 칸에 숫자를 넣으면 바로 적용된다 (비우면 `lib/machines.ts`의 `DEFAULT_MAX_DRAW`).

## 4. Authentication 설정
- **URL Configuration**
  - Site URL: `https://www.capsulepop.co.kr`
  - Redirect URLs: `https://www.capsulepop.co.kr/**`, `http://localhost:3000/**`
- **Providers → Email**
  - Confirm email: 켜기 권장 (켜면 가입 후 인증 메일 링크를 눌러야 로그인 가능)
  - Minimum password length: `8`, Password requirements: `Letters and digits`
- **SMTP (필수)**: 기본 메일 서버는 프로젝트 팀원 주소로만, 시간당 소량만 발송된다.
  실제 회원에게 인증·비밀번호 재설정 메일을 보내려면 Settings → Authentication → SMTP Settings에
  Resend, 네이버/Gmail SMTP 등 외부 SMTP를 등록해야 한다.

## 5. 데이터 구조 요약
| 테이블 | 내용 | 회원 접근 |
|---|---|---|
| `profiles` | 닉네임, 프로필 이미지, 마케팅 동의 | 본인만 조회·수정 |
| `consents` | 약관·개인정보·마케팅 동의 이력(버전·시점) | 본인만 조회 |
| `public_profiles` (view) | 닉네임·이미지만 공개 | 누구나 조회 |
| `machines`, `machine_slots` | 가챠·쿠지 재고 | 누구나 조회 |
| `orders` | 테스트 결제 주문 (`is_test`는 항상 true) | 본인만 조회, 생성·변경은 서버만 |
| `draws`, `draw_results` | 추첨 기록 (`order_id` unique → 결제 1건당 추첨 1회) | 본인만 조회 |
| `collection_items` | 획득 상품 | 본인만 조회 |
| `trade_posts`, `trade_requests` | 교환 게시글·신청 | 글은 공개, 신청은 당사자만 조회. 쓰기는 `trade_*` 함수로만 |

결제 연동 시 흐름: 서버 Route Handler가 카카오페이 승인 API로 결제를 검증 → `orders.status = 'paid'` →
`perform_draw(order_id)`(service_role 전용) 호출. 같은 주문으로 다시 호출하면 기존 추첨 ID를 그대로 돌려준다.
회원 탈퇴 시 `auth.users` 삭제와 함께 위 데이터가 모두 연쇄 삭제된다.

교환마켓 흐름: 글 작성(`trade_create_post`, 굿즈 잠금) → 신청(`trade_request`, 내놓은 굿즈 잠금) →
작성자 수락(`trade_respond`) → 같은 트랜잭션에서 두 굿즈의 소유자를 맞바꾸고 잠금 해제(즉시 완료). 거절 시 신청 굿즈 잠금 해제.
신청 취소는 `trade_cancel_request`, 글 내리기는 `trade_delete_post`(진행 중·완료된 글은 불가). 모든 함수는 `auth.uid()`로 회원을 확인한다.

## 6. 쿠지 운영 (관리자 페이지 대신 Supabase 대시보드에서)
관리자 페이지는 아직 없다. 대시보드는 프로젝트 소유자만 로그인할 수 있으므로, 쿠지 등록·수정은 **Table Editor / SQL Editor**에서 한다.
(일반 회원은 RLS 때문에 `machines`·`machine_slots`를 바꿀 수 없다.)

- **재고·가격 수정**: Table Editor → `machine_slots`의 `stock`, `machines`의 `price`
- **오픈·종료 시각**: `machines.open_at`, `machines.ends_at` (비우면 기한 없음)
- **공개/비공개**: `machines.is_public` (false면 목록·상세에서 사라지고 결제도 막힌다)
- **종료 처리**: SQL Editor에서 `select public.kuji_close('mellow-kuji');`
- **라스트원상 켜기/끄기**: `machines.enable_last_one`, 경품은 `last_one_product_id`
- **새 쿠지 추가**: 이름·이미지(SVG)·경품 설명은 `lib/catalog.ts`에 추가하고(코드 배포), 재고는 SQL로 넣는다.
  ```sql
  insert into public.machines (id, type, name, price, open_at, ends_at, enable_last_one, last_one_product_id)
  values ('new-kuji', 'kuji', '새 쿠지', 6000, now(), now() + interval '30 days', true, 'new-kuji-last');
  insert into public.machine_slots (machine_id, product_id, grade, initial_stock, stock) values
    ('new-kuji', 'new-kuji-a', 'A', 2, 2), ('new-kuji', 'new-kuji-b', 'B', 5, 5), ('new-kuji', 'new-kuji-c', 'C', 10, 10),
    ('new-kuji', 'new-kuji-d', 'D', 18, 18), ('new-kuji', 'new-kuji-e', 'E', 25, 25);
  ```

쿠지 흐름: 상세 페이지에서 횟수(1·3·5·10회) 선택 → `/api/pay/ready`(로그인·오픈·종료·남은 티켓·횟수 검증, 금액은 DB 가격으로 계산)
→ 카카오페이 테스트 결제 → `/api/pay/approve` → `perform_draw`(상품 행·재고 행 잠금, 암호학적 난수, 재고 차감·추첨 기록·컬렉션 저장을 한 트랜잭션으로)
→ 마지막 티켓이 나가면 같은 트랜잭션에서 라스트원상(grade `LAST`) 지급 → `/draw/[id]`에서 티켓 뜯기 연출.
