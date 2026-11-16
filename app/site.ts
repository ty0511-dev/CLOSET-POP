export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const SITE_NAME = "CAPSULE POP";
export const OPERATOR_NAME = "김태연";
export const CONTACT_EMAIL = "kty020511@naver.com";

export const SITE_TITLE = "캡슐팝(CAPSULE POP) - 온라인 가챠·랜덤 굿즈 뽑기 체험";
export const SITE_DESCRIPTION =
  "CAPSULE POP에서 다양한 가챠 상품을 둘러보고 온라인 랜덤 뽑기를 경험해 보세요. 획득한 굿즈를 나만의 컬렉션으로 모아 관리할 수 있습니다.";
