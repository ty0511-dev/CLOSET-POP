export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const SITE_NAME = "CAPSULE POP";
export const OPERATOR_NAME = "김태연";
export const CONTACT_EMAIL = "kty020511@naver.com";

export const SITE_TITLE = "CAPSULE POP — 작은 캡슐 속에 담긴 일상의 설렘";
export const SITE_DESCRIPTION =
  "온라인 가챠 체험 플랫폼 캡슐팝. 좋아하는 캐릭터 가챠를 뽑고, 획득한 상품을 나만의 컬렉션으로 모아 보세요.";
