// 상담 채팅의 자동 안내 내용. 이용 가이드·FAQ와 같은 사실만 담는다.
// 구현되지 않은 기능은 '준비 중'으로만 안내한다.

export interface SupportTopic {
  id: string;
  label: string; // 빠른 질문 버튼 문구
  keywords: string[]; // 직접 입력한 질문에서 찾을 단어 (소문자)
  answer: string[]; // 말풍선 문단
  link?: { href: string; label: string };
}

export const RESPONSE_TIME = "영업일 기준 2~3일 안에 답변드려요.";

export const TOPICS: SupportTopic[] = [
  {
    id: "draw",
    label: "뽑기 방법",
    keywords: ["뽑기", "뽑", "가챠", "이용 방법", "어떻게", "횟수", "손잡이"],
    answer: [
      "가챠샵에서 원하는 시리즈를 고른 뒤, 상세 페이지에서 뽑기 횟수(1·3·5·10회)를 선택하고 ‘카카오페이 테스트 결제로 뽑기’를 눌러 주세요.",
      "결제가 끝나면 뽑기 화면으로 바로 이동해요. 손잡이를 돌리고 캡슐을 열어 결과를 확인할 수 있어요.",
    ],
    link: { href: "/guide#draw", label: "이용 가이드에서 자세히 보기" },
  },
  {
    id: "payment",
    label: "결제 안내",
    keywords: ["결제", "카카오", "금액", "청구", "환불", "취소", "돈"],
    answer: [
      "CAPSULE POP의 결제는 카카오페이 테스트 결제로 진행되어 실제 금액이 청구되지 않아요.",
      "결제창에서 결제를 그만두면 뽑기 결과는 만들어지지 않고, 구매 내역에 ‘결제 취소’로 남아요. 뽑기 결과가 나온 뒤에는 결제를 취소할 수 없어요.",
    ],
    link: { href: "/faq#payment", label: "결제 FAQ 보기" },
  },
  {
    id: "shipping",
    label: "배송 안내",
    keywords: ["배송", "택배", "실물", "받을", "받아", "주소"],
    answer: [
      "CAPSULE POP은 실제 상품을 판매하거나 배송하지 않아요.",
      "뽑은 굿즈는 내 계정의 컬렉션에 디지털로 저장되고, 마이페이지에서 언제든 확인할 수 있어요.",
    ],
  },
  {
    id: "collection",
    label: "컬렉션 확인",
    keywords: ["컬렉션", "획득", "기록", "내역", "마이페이지", "어디서"],
    answer: [
      "뽑은 굿즈는 마이페이지의 ‘컬렉션’ 탭에서 볼 수 있어요.",
      "회차별 뽑기 결과는 ‘가챠 기록’, 테스트 결제 내역은 ‘구매 내역’ 탭에서 확인할 수 있어요.",
    ],
    link: { href: "/mypage?tab=collection", label: "내 컬렉션 보기" },
  },
  {
    id: "odds",
    label: "확률 안내",
    keywords: ["확률", "등급", "시크릿", "secret", "rare", "레어", "노멀", "normal"],
    answer: [
      "상품이 나올 확률은 남은 수량에 따라 바뀌어요. 남은 수량이 많은 상품일수록 나올 가능성이 높아요.",
      "각 시리즈 상세 페이지의 ‘라인업 · 확률’ 표에서 상품별 확률과 남은 수량을 확인할 수 있어요.",
    ],
    link: { href: "/gacha", label: "가챠샵 둘러보기" },
  },
  {
    id: "account",
    label: "회원 · 비밀번호",
    keywords: ["비밀번호", "로그인", "가입", "회원", "탈퇴", "인증", "메일", "닉네임"],
    answer: [
      "비밀번호를 잊었다면 로그인 화면의 ‘비밀번호 찾기’에서 가입한 이메일로 재설정 링크를 받을 수 있어요.",
      "인증 메일이 오지 않으면 스팸함을 확인하거나 ‘인증 메일 다시 보내기’를 눌러 주세요. 닉네임 변경과 회원 탈퇴는 마이페이지 → 회원정보 수정에서 할 수 있어요.",
    ],
    link: { href: "/forgot-password", label: "비밀번호 찾기" },
  },
  {
    id: "soon",
    label: "교환 · 포인트",
    keywords: ["교환", "포인트", "쿠폰", "쿠지", "적립"],
    answer: ["교환마켓, 포인트, 쿠폰, 쿠지는 아직 준비 중인 기능이에요. 기능이 열리면 이용 가이드와 FAQ에서 안내해 드릴게요."],
  },
];

/** 직접 입력한 질문과 가장 많이 겹치는 안내를 찾는다. 없으면 null */
export function findTopic(text: string): SupportTopic | null {
  const q = text.toLowerCase();
  let best: { topic: SupportTopic; score: number } | null = null;
  for (const topic of TOPICS) {
    const score = topic.keywords.filter((k) => q.includes(k)).length;
    if (score > 0 && (!best || score > best.score)) best = { topic, score };
  }
  return best?.topic ?? null;
}
