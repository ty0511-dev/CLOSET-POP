export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const SITE_NAME = "CLOSET POP";
export const OPERATOR_NAME = "김태연";
export const CONTACT_EMAIL = "kty020511@naver.com";

export const SITE_TITLE = "CLOSET POP | AI 기반 디지털 옷장 & 스타일링";
export const SITE_DESCRIPTION =
  "CLOSET POP은 나만의 옷장을 관리하고 AI에게 맞춤형 코디를 추천받을 수 있는 패션 플랫폼입니다. 디지털 옷장, AI 스타일리스트, 옷장 분석 리포트, 패션 커뮤니티와 중고거래까지 한곳에서 경험해 보세요.";
export const SITE_KEYWORDS = ["CLOSET POP", "클로젯팝", "클로젯 팝", "AI 옷장", "디지털 옷장", "AI 코디", "AI 스타일리스트", "코디 추천", "옷장 정리", "옷장 분석", "패션 커뮤니티", "OOTD", "중고 옷 거래", "의류 중고거래"];

/** 메인 메뉴 — 헤더와 모바일 하단 탭이 같은 목록을 쓴다 */
export const NAV = [
  { href: "/", label: "HOME", ko: "홈" },
  { href: "/closet", label: "MY CLOSET", ko: "옷장" },
  { href: "/stylist", label: "AI STYLIST", ko: "스타일리스트" },
  { href: "/market", label: "MARKET", ko: "마켓" },
  { href: "/community", label: "COMMUNITY", ko: "커뮤니티" },
] as const;

/** 운영자 계정 메뉴 — 옷장·스타일리스트 대신 문의 관리 */
export const ADMIN_NAV = [
  { href: "/", label: "HOME", ko: "홈" },
  { href: "/market", label: "MARKET", ko: "마켓" },
  { href: "/community", label: "COMMUNITY", ko: "커뮤니티" },
  { href: "/admin", label: "ADMIN", ko: "관리" },
] as const;
