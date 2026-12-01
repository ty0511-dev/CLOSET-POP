// 고객센터 채팅의 '자주 묻는 질문' 자동 안내 내용 — 실제로 동작하는 기능만 안내한다 (CLOSET POP 고객센터)

/** 고객센터 운영 시간 (한국 시간) — 바꾸려면 여기만 고치면 된다 */
export const SUPPORT_HOURS = {
  text: "평일 10:00~18:00 (점심 12:00~13:00) · 주말·공휴일 휴무",
  days: [1, 2, 3, 4, 5], // 월~금
  open: 10,
  close: 18,
  lunch: [12, 13] as const,
};

/** 그 시각(ISO)이 운영 시간인지 — 공휴일은 따로 알 수 없어 평일로 본다 */
export function isSupportOpenAt(iso: string) {
  const k = new Date(new Date(iso).getTime() + 9 * 3600 * 1000);
  const h = k.getUTCHours() + k.getUTCMinutes() / 60;
  return SUPPORT_HOURS.days.includes(k.getUTCDay()) && h >= SUPPORT_HOURS.open && h < SUPPORT_HOURS.close && !(h >= SUPPORT_HOURS.lunch[0] && h < SUPPORT_HOURS.lunch[1]);
}

/** 문의 접수 자동 안내 문구 */
export function receivedNotice(sentAt: string) {
  return isSupportOpenAt(sentAt)
    ? ["문의가 접수됐어요. 확인하는 대로 순서대로 답변드릴게요.", `운영 시간: ${SUPPORT_HOURS.text}`, "답변이 오면 이 채팅창과 오른쪽 아래 채팅 버튼에 표시돼요."]
    : ["문의가 접수됐어요. 지금은 운영 시간이 아니라 다음 영업일에 순서대로 답변드릴게요.", `운영 시간: ${SUPPORT_HOURS.text}`, "답변이 오면 이 채팅창과 오른쪽 아래 채팅 버튼에 표시돼요."];
}

export interface SupportTopic {
  id: string;
  label: string; // 빠른 질문 버튼 문구
  keywords: string[]; // 직접 입력한 질문에서 찾을 단어 (소문자)
  answer: string[]; // 말풍선 문단
  link?: { href: string; label: string };
}

export const TOPICS: SupportTopic[] = [
  {
    id: "closet",
    label: "옷 등록하기",
    keywords: ["옷 등록", "등록", "사진", "옷장", "자동", "카테고리", "배경"],
    answer: [
      "MY CLOSET에서 ‘옷 등록’을 누르고 옷 사진을 올려 주세요. AI가 종류·색·계절·스타일을 자동으로 채워 줘요.",
      "AI가 잘못 고른 부분은 저장 전에 직접 고칠 수 있고, 등록한 뒤에도 옷 상세 화면의 ‘수정’에서 바꿀 수 있어요.",
    ],
    link: { href: "/closet/new", label: "옷 등록하러 가기" },
  },
  {
    id: "stylist",
    label: "AI 코디 추천",
    keywords: ["코디", "추천", "스타일리스트", "ai", "날씨", "저장"],
    answer: [
      "AI 스타일리스트에서 “내일 비 오는데 출근룩”처럼 상황·날씨를 말하면 내 옷장 속 옷으로만 코디를 짜 드려요. 자주 입는 옷 3~5벌만 등록해도 돼요. 로그인 전이라면 체험하기(/demo)에서 옷 사진을 최대 10벌까지 올려 하루 5번 체험할 수 있어요(저장은 안 돼요).",
      "마음에 드는 코디는 ‘코디 저장’을 누르면 ‘저장한 코디’ 탭에 모여요. AI 기능은 1인당 하루 30회까지 쓸 수 있어요.",
    ],
    link: { href: "/stylist", label: "AI 스타일리스트 열기" },
  },
  {
    id: "buy",
    label: "살까 말까",
    keywords: ["살까", "말까", "구매 고민", "투표", "활용도"],
    answer: [
      "AI 스타일리스트의 ‘살까 말까’ 탭에서 사려는 옷 사진을 올리고 ‘AI로 분석하기’를 누르면, 내 옷장과 비교해 판정·활용도 점수·어울리는 옷을 알려 드려요.",
      "고민되면 ‘커뮤니티 투표로 물어보기’를 눌러 다른 사람들에게 사라/말아 투표를 받을 수 있어요.",
    ],
    link: { href: "/stylist/buy", label: "살까 말까 열기" },
  },
  {
    id: "report",
    label: "옷장 분석 · 착용 기록",
    keywords: ["분석", "리포트", "착용", "입었", "기록", "활용률", "안 입"],
    answer: [
      "옷을 입은 날 옷 상세 화면이나 옷장의 ‘오늘 입은 옷 기록’, 저장한 코디의 ‘오늘 입었어요’로 기록해 주세요.",
      "기록이 쌓이면 옷장 분석에서 활용률·많이 입은 옷·90일 넘게 안 입은 옷을 보여 드리고, 안 입는 옷은 바로 판매글로 올릴 수 있어요.",
    ],
    link: { href: "/closet/report", label: "옷장 분석 보기" },
  },
  {
    id: "market",
    label: "중고마켓 판매",
    keywords: ["판매", "팔", "중고", "마켓", "판매글", "끌어올", "가격"],
    answer: [
      "옷 상세 화면의 ‘중고로 판매하기’나 옷장 분석의 ‘중고마켓에서 판매하기’를 누르면 옷장 사진과 정보가 채워진 판매글 작성 화면이 열려요. 가격·사이즈·상태만 적으면 돼요.",
      "옷장 분석에서 90일 넘게 안 입은 옷에 ‘예상 판매 금액’(내가 정한 희망 가격)을 적어 두면 판매글 가격 칸에 미리 채워져요. ‘AI 추정’은 참고용이에요.",
      "판매가 끝나면 그 옷은 옷장에 ‘판매 완료’로 표시되고 AI 코디 추천에서 자동으로 빠져요.",
    ],
    link: { href: "/market", label: "중고마켓 둘러보기" },
  },
  {
    id: "payment",
    label: "결제 · 환불",
    keywords: ["결제", "구매", "토스", "환불", "취소", "돈", "카드"],
    answer: [
      "중고마켓 상품은 ‘구매하기’로 토스페이먼츠 결제를 할 수 있어요. 지금은 테스트 결제라 실제로 돈이 나가지 않아요.",
      "결제 후에는 구매자와 판매자 모두 상품 화면에서 ‘결제 취소’를 눌러 환불할 수 있어요. CLOSET POP은 거래 당사자가 아니라서 상품 상태·배송은 채팅으로 판매자와 직접 확인해 주세요.",
    ],
  },
  {
    id: "chat",
    label: "판매자와 채팅",
    keywords: ["채팅", "대화", "메시지", "연락", "판매자"],
    answer: [
      "판매글에서 ‘판매자와 채팅하기’를 누르면 1:1 채팅이 열려요. 나눈 대화는 오른쪽 위 프로필 메뉴의 ‘채팅’에서 다시 볼 수 있어요.",
      "계좌번호·연락처를 주고받을 땐 주의해 주세요.",
    ],
    link: { href: "/market/chats", label: "내 채팅 보기" },
  },
  {
    id: "points",
    label: "포인트 · 등급",
    keywords: ["포인트", "적립", "p ", "점수", "등급", "배지", "베스트", "상품", "이벤트"],
    answer: [
      "가입하면 100P를 드려요. 커뮤니티 글 10P(하루 3번까지), 남의 글 첫 댓글 2P(하루 10번까지), 내 글이 받은 좋아요 1P, 투표 참여 1P가 쌓여요. 지금까지 번 포인트에 따라 새싹 → 루키(200P) → 스타일러(600P) → 패피(1,500P) 등급 배지가 붙어요.",
      "매달 좋아요를 가장 많이 받은 글 1~3위는 ‘이달의 베스트’에 소개돼요. 포인트는 현금이나 상품으로 바꿀 수 없는 활동 기록이에요.",
    ],
    link: { href: "/community/best", label: "이달의 베스트 보기" },
  },
  {
    id: "hours",
    label: "운영 시간",
    keywords: ["운영 시간", "운영시간", "영업", "언제", "답변", "답장", "상담 시간", "주말"],
    answer: [
      "고객센터 운영 시간은 평일 10:00~18:00 (점심 12:00~13:00)이고, 주말·공휴일은 쉬어요.",
      "‘운영자에게 문의’로 남겨 주신 문의는 운영 시간에 순서대로 답변드려요. 운영 시간 밖에 남기셔도 접수는 바로 돼요.",
    ],
  },
  {
    id: "account",
    label: "회원 · 비밀번호",
    keywords: ["비밀번호", "로그인", "가입", "회원", "탈퇴", "인증", "메일", "닉네임", "구글"],
    answer: [
      "비밀번호를 잊었다면 로그인 화면의 ‘비밀번호 찾기’에서 가입한 이메일로 재설정 링크를 받을 수 있어요.",
      "닉네임·프로필 사진·비밀번호 변경과 회원 탈퇴는 내 정보 → 계정 설정에서 할 수 있어요. 탈퇴하면 옷장·코디·글·판매글이 모두 삭제돼요.",
    ],
    link: { href: "/forgot-password", label: "비밀번호 찾기" },
  },
];

/** 직접 입력한 질문에서 가장 많이 맞는 주제를 찾는다 */
export function findTopic(text: string): SupportTopic | null {
  const q = ` ${text.toLowerCase()} `;
  let best: SupportTopic | null = null;
  let score = 0;
  for (const t of TOPICS) {
    const s = t.keywords.filter((k) => q.includes(k)).length;
    if (s > score) {
      best = t;
      score = s;
    }
  }
  return best;
}
