// 로그인 없이 AI 코디 체험 — 방문자가 직접 올린 옷 사진으로 코디를 받아 본다.
// 사진은 브라우저 안에서만 보여 주고 서버로 보내지 않는다. 서버에는 종류·색·이름(글자)만 가고, 아무것도 저장하지 않는다.
// 실제 회원 옷장(clothes 테이블)과 완전히 분리되어 있다.

/** 로그인 없이 AI 코디를 체험할 수 있는 하루 횟수 (방문자당) */
export const DEMO_DAILY_LIMIT = 5;

/** 체험으로 올려 볼 수 있는 옷 수 */
export const DEMO_MAX_CLOTHES = 10;

/** 서버로 보내는 옷 정보 (사진 없이 글자만) */
export interface DemoClothInput {
  category: string;
  color: string;
  name: string;
}
