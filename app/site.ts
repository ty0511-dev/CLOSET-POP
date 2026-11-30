export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const SITE_NAME = "CLOSET POP";
export const OPERATOR_NAME = "김태연";
export const CONTACT_EMAIL = "kty020511@naver.com";

export const SITE_TITLE = "CLOSET POP | AI 옷장 관리 및 코디 추천 서비스";
export const SITE_DESCRIPTION =
  "옷은 많은데 입을 옷은 없나요? CLOSET POP은 옷 등록과 착용 기록으로 90일 넘게 안 입은 옷을 찾아 바로 중고 판매로 이어 주고, 팔린 옷은 옷장에서 자동으로 정리해 주는 옷장 관리 서비스입니다. AI 코디·커뮤니티도 함께 이용해 보세요.";
export const SITE_KEYWORDS = ["CLOSET POP", "클로젯팝", "클로젯 팝", "AI 옷장", "디지털 옷장", "AI 코디", "AI 스타일리스트", "코디 추천", "옷장 정리", "옷장 분석", "패션 커뮤니티", "OOTD", "중고 옷 거래", "의류 중고거래"];

/**
 * 메인 메뉴 — 헤더와 모바일 하단 탭이 같은 목록을 쓴다.
 * 핵심 흐름(옷장 → 분석 → 마켓)을 앞에, 부가 기능(AI 코디·커뮤니티)을 뒤에 둔다.
 */
export const NAV = [
  { href: "/", label: "HOME", ko: "홈" },
  { href: "/closet", label: "MY CLOSET", ko: "옷장" },
  { href: "/closet/report", label: "REPORT", ko: "분석" },
  { href: "/market", label: "MARKET", ko: "마켓" },
  { href: "/stylist", label: "AI STYLIST", ko: "AI 코디" },
  { href: "/community", label: "COMMUNITY", ko: "커뮤니티" },
] as const;

/** 운영자 계정 메뉴 — 옷장·스타일리스트 대신 문의 관리 */
export const ADMIN_NAV = [
  { href: "/", label: "HOME", ko: "홈" },
  { href: "/market", label: "MARKET", ko: "마켓" },
  { href: "/community", label: "COMMUNITY", ko: "커뮤니티" },
  { href: "/admin", label: "ADMIN", ko: "관리" },
] as const;
