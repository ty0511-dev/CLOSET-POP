export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const SITE_TITLE = "운명서재 運命書齋 — 운명을 읽는 가장 트렌디한 시선";
export const SITE_DESCRIPTION =
  "생년월일시에 담긴 당신의 사주팔자, 1초 만에 팩폭 진단서로 확인하세요.";
