export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const SITE_NAME = "AI CLOSET";
export const OPERATOR_NAME = "김태연";
export const CONTACT_EMAIL = "kty020511@naver.com";

export const SITE_TITLE = "AI CLOSET | 내 옷으로 코디하는 AI 옷장";
export const SITE_DESCRIPTION =
  "가진 옷을 사진으로 정리하고, AI 스타일리스트에게 내 옷장 속 옷으로 오늘의 코디를 추천받으세요. 살까 말까 고민되는 옷은 커뮤니티 투표로, 여행 짐은 날씨에 맞춰 챙겨 드려요.";

/** 메인 메뉴 — 헤더와 모바일 하단 탭이 같은 목록을 쓴다 */
export const NAV = [
  { href: "/", label: "HOME", ko: "홈" },
  { href: "/closet", label: "MY CLOSET", ko: "옷장" },
  { href: "/stylist", label: "AI STYLIST", ko: "스타일리스트" },
  { href: "/market", label: "MARKET", ko: "마켓" },
  { href: "/community", label: "COMMUNITY", ko: "커뮤니티" },
] as const;
