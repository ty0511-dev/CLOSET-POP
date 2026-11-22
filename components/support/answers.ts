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
      "결제창에서 결제를 그만두면 뽑기 결과는 만들어지지 않아요. 뽑기 결과가 나온 뒤에는 결제를 취소할 수 없어요.",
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
      "뽑은 굿즈는 마이페이지의 ‘전체’ 탭에서 한꺼번에 볼 수 있어요.",
      "가챠·쿠지별로 나눠 보고 싶으면 ‘가챠’, ‘쿠지’ 탭을 눌러 주세요. 굿즈마다 뽑은 날짜와 주문번호가 함께 보여요.",
    ],
    link: { href: "/mypage?tab=collection", label: "내 컬렉션 보기" },
  },
  {
    id: "odds",
    label: "확률 안내",
    keywords: ["확률", "당첨", "남은 수량", "재고"],
    answer: [
      "상품이 나올 확률은 남은 수량에 따라 바뀌어요. 남은 수량이 많은 상품일수록 나올 가능성이 높아요.",
      "각 시리즈 상세 페이지의 ‘라인업’과 ‘확률 안내’에서 상품별 남은 수량과 확률 계산 방법을 확인할 수 있어요.",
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
    id: "kuji",
    label: "쿠지",
    keywords: ["쿠지", "a상", "라스트원", "등급", "티켓"],
    answer: [
      "쿠지는 A상부터 E상까지 꽝 없는 등급제 추첨이에요. 추첨 횟수(1·3·5·10회)를 골라 카카오페이 테스트 결제로 진행되고, 실제 금액은 청구되지 않아요.",
      "확률은 남은 수량 기준으로 바뀌고, 마지막 티켓을 뽑은 분께는 라스트원상을 드려요. 이용 내역은 마이페이지 ‘쿠지’ 탭에서 볼 수 있어요.",
    ],
    link: { href: "/kuji", label: "쿠지 보러 가기" },
  },
  {
    id: "trade",
    label: "교환마켓",
    keywords: ["교환", "바꾸", "중복", "트레이드"],
    answer: [
      "교환마켓에서 내 컬렉션의 굿즈로 교환글을 올리거나, 다른 회원의 글에 내 굿즈로 교환을 신청할 수 있어요.",
      "작성자가 신청을 수락하면 그 자리에서 교환이 완료되고 굿즈가 서로 바뀌어요. 교환에 쓰이는 굿즈는 그동안 다른 교환에 쓸 수 없어요.",
    ],
    link: { href: "/market", label: "교환마켓 가기" },
  },
  {
    id: "soon",
    label: "포인트 · 쿠폰",
    keywords: ["포인트", "쿠폰", "적립"],
    answer: ["포인트와 쿠폰은 아직 준비 중인 기능이에요. 기능이 열리면 이용 가이드와 FAQ에서 안내해 드릴게요."],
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
