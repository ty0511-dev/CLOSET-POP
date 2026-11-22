export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const SITE_NAME = "CAPSULE POP";
export const OPERATOR_NAME = "김태연";
export const CONTACT_EMAIL = "kty020511@naver.com";

export const SITE_TITLE = "캡슐팝(CAPSULE POP) | 캐릭터 가챠·쿠지 온라인샵";
export const SITE_DESCRIPTION =
  "캐릭터 가챠와 쿠지를 온라인에서 즐겨보세요. 피규어, 키링, 미니어처 굿즈를 직접 랜덤으로 뽑고 내 컬렉션에 모아, 중복된 굿즈는 교환마켓에서 바꿀 수 있는 온라인 가챠샵 캡슐팝입니다.";
