// 데모 카탈로그 — 모든 브랜드·캐릭터는 CAPSULE POP 데모용 가상 IP다.
import type { Art, Brand, CategoryId, Gacha, Grade, Kuji, LineupSlot, Member, Product } from "./types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const CATEGORIES: { id: CategoryId | "all" | "kuji" | "brand"; label: string; art: Art; href: string }[] = [
  { id: "all", label: "전체", art: { kind: "star", color: "#FFD76A" }, href: "/gacha" },
  { id: "character", label: "캐릭터", art: { kind: "bear", color: "#E9C9A4" }, href: "/gacha?category=character" },
  { id: "anime", label: "애니/영화", art: { kind: "penguin", color: "#5B6170" }, href: "/gacha?category=anime" },
  { id: "animal", label: "동물", art: { kind: "cat", color: "#F2B880" }, href: "/gacha?category=animal" },
  { id: "daily", label: "일상소품", art: { kind: "cup", color: "#F4EDE1" }, href: "/gacha?category=daily" },
  { id: "keyring", label: "키링/액세서리", art: { kind: "ghost", color: "#FFFFFF" }, href: "/gacha?category=keyring" },
  { id: "miniature", label: "미니어처", art: { kind: "cake", color: "#F7D9D2" }, href: "/gacha?category=miniature" },
  { id: "figure", label: "피규어", art: { kind: "mushroom", color: "#D9775B" }, href: "/gacha?category=figure" },
  // 브랜드 페이지를 만든 뒤 다시 추가한다:
  { id: "kuji", label: "쿠지", art: { kind: "star", color: "#F5C84C", accent: "#292B30" }, href: "/kuji" },
  // { id: "brand", label: "브랜드", art: { kind: "dino", color: "#A9C79A" }, href: "/brands" },
];

export const CATEGORY_LABEL: Record<CategoryId, string> = {
  character: "캐릭터",
  anime: "애니/영화",
  animal: "동물",
  daily: "일상소품",
  keyring: "키링/액세서리",
  miniature: "미니어처",
  figure: "피규어",
};

export const BRANDS: Brand[] = [
  { id: "mellow", name: "Mellow Bear Club", tagline: "느긋한 곰돌이들의 하루", art: { kind: "bear", color: "#E9C9A4" } },
  { id: "nyang", name: "Nyang Studio", tagline: "고양이와 커피 한 잔", art: { kind: "cat", color: "#F2B880" } },
  { id: "puddle", name: "Puddle Friends", tagline: "비 오는 날의 작은 친구들", art: { kind: "frog", color: "#A9C79A" } },
  { id: "bakery", name: "Tiny Bakery Co.", tagline: "손바닥 위의 베이커리", art: { kind: "cake", color: "#F7D9D2" } },
  { id: "moss", name: "Moss & Mushroom", tagline: "숲속 버섯 마을", art: { kind: "mushroom", color: "#D9775B" } },
  { id: "ghosty", name: "Ghosty Pop", tagline: "무섭지 않은 유령들", art: { kind: "ghost", color: "#FFFFFF" } },
  { id: "dino", name: "Dino Daily", tagline: "공룡의 직장 생활", art: { kind: "dino", color: "#9CC3B5" } },
  { id: "cinema", name: "Little Cinema", tagline: "펭귄 극장의 필름 한 컷", art: { kind: "penguin", color: "#5B6170" } },
  { id: "diner", name: "Pocket Diner", tagline: "주머니 속 미니 레스토랑", art: { kind: "burger", color: "#E3A35B" } },
];

export const brandById = (id: string) => BRANDS.find((b) => b.id === id);

// ---------------------------------------------------------------------------
// 상품
// ---------------------------------------------------------------------------

type P = [id: string, name: string, art: Art, description?: string];

const productDefs: { brandId: string; category: CategoryId; items: P[] }[] = [
  {
    brandId: "mellow",
    category: "character",
    items: [
      ["mellow-sandwich", "샌드위치 베어", { kind: "bear", color: "#E9C9A4", accent: "#FFD76A" }],
      ["mellow-blanket", "돗자리 베어", { kind: "bear", color: "#D8B08A", accent: "#F28B82" }],
      ["mellow-lemonade", "레모네이드 베어", { kind: "bear", color: "#F1DDBF", accent: "#F5C84C" }],
      ["mellow-nap", "낮잠 베어", { kind: "bear", color: "#C9A27E", accent: "#AFC7E8" }],
      ["mellow-basket", "바구니 베어", { kind: "bear", color: "#EED9C0", accent: "#A9C79A" }],
      ["mellow-golden", "골든 피크닉 베어", { kind: "bear", color: "#F5C84C", accent: "#FFFFFF" }],
      ["mellow-star-1", "별빛 키링 · 문", { kind: "star", color: "#FFE8A3" }],
      ["mellow-star-2", "별빛 키링 · 선", { kind: "star", color: "#F5C84C" }],
      ["mellow-star-3", "별빛 키링 · 스카이", { kind: "star", color: "#BFD7EA" }],
      ["mellow-star-4", "별빛 키링 · 오로라", { kind: "star", color: "#E8D5F0", accent: "#FFD76A" }],
      ["mellow-kuji-a", "[A상] 빅 쿠션 베어", { kind: "bear", color: "#E9C9A4", accent: "#FFD76A" }],
      ["mellow-kuji-b", "[B상] 베어 머그컵", { kind: "cup", color: "#FFF6DD", accent: "#E9C9A4" }],
      ["mellow-kuji-c", "[C상] 아크릴 스탠드", { kind: "bear", color: "#F1DDBF", accent: "#AFC7E8" }],
      ["mellow-kuji-d", "[D상] 러버 키링", { kind: "star", color: "#FFD76A", accent: "#E9C9A4" }],
      ["mellow-kuji-e", "[E상] 스티커 세트", { kind: "star", color: "#F4EDE1" }],
      ["mellow-kuji-last", "[라스트원상] 골든 빅 쿠션 베어", { kind: "bear", color: "#F5C84C", accent: "#FFFFFF" }],
    ],
  },
  {
    brandId: "nyang",
    category: "animal",
    items: [
      ["nyang-latte", "라떼 냥", { kind: "cat", color: "#F2B880", accent: "#F4EDE1" }],
      ["nyang-americano", "아메리카노 냥", { kind: "cat", color: "#5E5248", accent: "#292B30" }],
      ["nyang-cream", "크림 냥", { kind: "cat", color: "#FFF6E8", accent: "#F7D9D2" }],
      ["nyang-mocha", "모카 냥", { kind: "cat", color: "#9C7458", accent: "#F2B880" }],
      ["nyang-barista", "바리스타 냥", { kind: "cat", color: "#B9B9B9", accent: "#292B30" }],
      ["nyang-cup", "냥 머그컵", { kind: "cup", color: "#FFF6E8", accent: "#F2B880" }],
      ["nyang-snow", "눈사람 냥", { kind: "cat", color: "#FFFFFF", accent: "#AFC7E8" }],
      ["nyang-mitten", "벙어리장갑 냥", { kind: "cat", color: "#F2B880", accent: "#D9775B" }],
      ["nyang-cocoa", "코코아 냥", { kind: "cat", color: "#8A6A55", accent: "#FFFFFF" }],
      ["nyang-aurora", "오로라 냥", { kind: "cat", color: "#E8D5F0", accent: "#FFD76A" }],
    ],
  },
  {
    brandId: "puddle",
    category: "character",
    items: [
      ["puddle-frog", "우비 개구리", { kind: "frog", color: "#A9C79A", accent: "#FFD76A" }],
      ["puddle-duck", "장화 오리", { kind: "duck", color: "#FFE08A", accent: "#E3A35B" }],
      ["puddle-frog-2", "우산 개구리", { kind: "frog", color: "#8FB98A", accent: "#AFC7E8" }],
      ["puddle-duck-2", "물웅덩이 오리", { kind: "duck", color: "#FFF1B8", accent: "#AFC7E8" }],
      ["puddle-frog-3", "무지개 개구리", { kind: "frog", color: "#C2DDB5", accent: "#F28B82" }],
      ["puddle-bunny-1", "벚꽃 토끼", { kind: "bunny", color: "#FFFFFF", accent: "#F7D9D2" }],
      ["puddle-bunny-2", "새싹 토끼", { kind: "bunny", color: "#F4EDE1", accent: "#A9C79A" }],
      ["puddle-bunny-3", "봄비 토끼", { kind: "bunny", color: "#EDEDED", accent: "#AFC7E8" }],
      ["puddle-bunny-4", "꽃다발 토끼", { kind: "bunny", color: "#FFF6E8", accent: "#F28B82" }],
      ["puddle-bunny-5", "선샤인 토끼", { kind: "bunny", color: "#FFE8A3", accent: "#F5C84C" }],
    ],
  },
  {
    brandId: "bakery",
    category: "miniature",
    items: [
      ["bakery-strawberry", "딸기 쇼트케이크", { kind: "cake", color: "#F7D9D2", accent: "#F28B82" }],
      ["bakery-choco", "초코 가나슈", { kind: "cake", color: "#8A6A55", accent: "#5E4436" }],
      ["bakery-lemon", "레몬 타르트", { kind: "cake", color: "#FFE8A3", accent: "#F5C84C" }],
      ["bakery-matcha", "말차 롤", { kind: "cake", color: "#C2DDB5", accent: "#8FB98A" }],
      ["bakery-latte", "카페라떼 컵", { kind: "cup", color: "#F4EDE1", accent: "#C9A27E" }],
      ["bakery-gold", "골드 웨딩 케이크", { kind: "cake", color: "#FFF6DD", accent: "#F5C84C" }],
    ],
  },
  {
    brandId: "moss",
    category: "figure",
    items: [
      ["moss-red", "빨간 모자 버섯", { kind: "mushroom", color: "#D9775B", accent: "#FFFFFF" }],
      ["moss-brown", "도토리 버섯", { kind: "mushroom", color: "#A87B5A", accent: "#F4EDE1" }],
      ["moss-cream", "크림 버섯", { kind: "mushroom", color: "#EED9C0", accent: "#C9A27E" }],
      ["moss-plant", "이끼 화분", { kind: "plant", color: "#8FB98A", accent: "#D9B48F" }],
      ["moss-fern", "고사리 화분", { kind: "plant", color: "#6E9C6A", accent: "#F4EDE1" }],
      ["moss-glow", "반딧불 버섯", { kind: "mushroom", color: "#F5C84C", accent: "#FFF6DD" }],
      ["moss-kuji-a", "[A상] 버섯 하우스 디오라마", { kind: "mushroom", color: "#D9775B", accent: "#FFD76A" }],
      ["moss-kuji-b", "[B상] 테라리움 화분", { kind: "plant", color: "#8FB98A", accent: "#AFC7E8" }],
      ["moss-kuji-c", "[C상] 버섯 무드등", { kind: "mushroom", color: "#FFE8A3", accent: "#FFFFFF" }],
      ["moss-kuji-d", "[D상] 도토리 키링", { kind: "mushroom", color: "#A87B5A", accent: "#F4EDE1" }],
      ["moss-kuji-e", "[E상] 숲속 엽서", { kind: "plant", color: "#C2DDB5" }],
      ["moss-kuji-last", "[라스트원상] 황금 버섯 하우스", { kind: "mushroom", color: "#F5C84C", accent: "#FFFFFF" }],
    ],
  },
  {
    brandId: "ghosty",
    category: "keyring",
    items: [
      ["ghosty-boo", "부 키링", { kind: "ghost", color: "#FFFFFF", accent: "#F7D9D2" }],
      ["ghosty-sleepy", "졸린 유령 키링", { kind: "ghost", color: "#EEF1F6", accent: "#AFC7E8" }],
      ["ghosty-candy", "사탕 유령 키링", { kind: "ghost", color: "#FFF6E8", accent: "#F28B82" }],
      ["ghosty-moon", "달빛 유령 키링", { kind: "ghost", color: "#FFF1B8", accent: "#F5C84C" }],
      ["ghosty-shadow", "그림자 유령 키링", { kind: "ghost", color: "#5B6170", accent: "#FFD76A" }],
      ["ghosty-kuji-a", "[A상] 대형 유령 쿠션", { kind: "ghost", color: "#FFFFFF", accent: "#FFD76A" }],
      ["ghosty-kuji-b", "[B상] 유령 랜턴", { kind: "ghost", color: "#FFF1B8", accent: "#F5C84C" }],
      ["ghosty-kuji-c", "[C상] 유령 머그", { kind: "cup", color: "#EEF1F6", accent: "#5B6170" }],
      ["ghosty-kuji-d", "[D상] 유령 뱃지", { kind: "ghost", color: "#EEF1F6", accent: "#AFC7E8" }],
      ["ghosty-kuji-e", "[E상] 유령 스티커", { kind: "ghost", color: "#F4EDE1" }],
      ["ghosty-kuji-last", "[라스트원상] 오로라 유령 쿠션", { kind: "ghost", color: "#E8D5F0", accent: "#FFD76A" }],
    ],
  },
  {
    brandId: "dino",
    category: "daily",
    items: [
      ["dino-laptop", "야근 공룡", { kind: "dino", color: "#9CC3B5", accent: "#5B6170" }],
      ["dino-coffee", "커피 수혈 공룡", { kind: "dino", color: "#A9C79A", accent: "#8A6A55" }],
      ["dino-meeting", "회의 중 공룡", { kind: "dino", color: "#B7D3A8", accent: "#AFC7E8" }],
      ["dino-lunch", "점심시간 공룡", { kind: "dino", color: "#C2DDB5", accent: "#F28B82" }],
      ["dino-mug", "공룡 사무실 머그", { kind: "cup", color: "#FFFFFF", accent: "#9CC3B5" }],
      ["dino-ceo", "대표 공룡", { kind: "dino", color: "#F5C84C", accent: "#292B30" }],
      ["dino-classic-1", "클래식 티라노", { kind: "dino", color: "#8FB98A", accent: "#F4EDE1" }],
      ["dino-classic-2", "클래식 브라키오", { kind: "dino", color: "#9CC3B5", accent: "#F4EDE1" }],
      ["dino-classic-3", "클래식 트리케라", { kind: "dino", color: "#D9B48F", accent: "#F4EDE1" }],
    ],
  },
  {
    brandId: "cinema",
    category: "anime",
    items: [
      ["cinema-director", "감독 펭귄", { kind: "penguin", color: "#5B6170", accent: "#FFD76A" }],
      ["cinema-popcorn", "팝콘 펭귄", { kind: "penguin", color: "#3F4450", accent: "#F28B82" }],
      ["cinema-camera", "필름 카메라", { kind: "camera", color: "#292B30", accent: "#F5C84C" }],
      ["cinema-hero", "히어로 펭귄", { kind: "penguin", color: "#5B6170", accent: "#AFC7E8" }],
      ["cinema-ticket", "티켓 펭귄", { kind: "penguin", color: "#6B7180", accent: "#F4EDE1" }],
      ["cinema-oscar", "트로피 펭귄", { kind: "penguin", color: "#F5C84C", accent: "#292B30" }],
    ],
  },
  {
    brandId: "diner",
    category: "miniature",
    items: [
      ["diner-burger", "치즈 버거", { kind: "burger", color: "#E3A35B", accent: "#F5C84C" }],
      ["diner-double", "더블 패티 버거", { kind: "burger", color: "#C98A4A", accent: "#A9C79A" }],
      ["diner-shake", "바닐라 쉐이크", { kind: "cup", color: "#FFF6E8", accent: "#F7D9D2" }],
      ["diner-soda", "멜론 소다", { kind: "cup", color: "#C2DDB5", accent: "#F28B82" }],
      ["diner-pancake", "팬케이크 타워", { kind: "cake", color: "#F1DDBF", accent: "#F5C84C" }],
      ["diner-golden", "골든 버거", { kind: "burger", color: "#F5C84C", accent: "#FFFFFF" }],
    ],
  },
];

/** 쿠지 경품 설명 (디지털 체험용 가상 경품) */
const KUJI_PRIZE_DESC: Record<string, string> = {
  "mellow-kuji-a": "품에 꼭 안기는 40cm 대형 곰돌이 쿠션.",
  "mellow-kuji-b": "곰돌이 얼굴이 그려진 도자기 머그컵.",
  "mellow-kuji-c": "피크닉 장면을 담은 아크릴 스탠드.",
  "mellow-kuji-d": "가방에 달기 좋은 말랑한 러버 키링.",
  "mellow-kuji-e": "다이어리 꾸미기용 스티커 6종 세트.",
  "mellow-kuji-last": "마지막 티켓을 뽑은 단 한 명에게만 주어지는 골든 컬러 빅 쿠션.",
  "moss-kuji-a": "작은 버섯 마을을 통째로 담은 디오라마.",
  "moss-kuji-b": "이끼와 버섯이 자라는 미니 테라리움 화분.",
  "moss-kuji-c": "은은한 빛을 내는 버섯 모양 무드등.",
  "moss-kuji-d": "도토리 모자를 쓴 버섯 키링.",
  "moss-kuji-e": "숲속 풍경 엽서 4종.",
  "moss-kuji-last": "마지막 티켓을 뽑은 단 한 명에게만 주어지는 황금빛 버섯 하우스.",
  "ghosty-kuji-a": "무섭지 않은 유령 모양 대형 쿠션.",
  "ghosty-kuji-b": "불을 켜면 유령이 떠오르는 랜턴.",
  "ghosty-kuji-c": "유령이 빼꼼 나온 머그컵.",
  "ghosty-kuji-d": "반짝이는 유령 뱃지.",
  "ghosty-kuji-e": "유령 친구들 스티커 시트.",
  "ghosty-kuji-last": "마지막 티켓을 뽑은 단 한 명에게만 주어지는 오로라 컬러 유령 쿠션.",
};

export const PRODUCTS: Product[] = productDefs.flatMap((group) =>
  group.items.map(([id, name, art, description = KUJI_PRIZE_DESC[id]]) => ({
    id,
    name,
    art,
    brandId: group.brandId,
    category: id === "dino-mug" || id === "nyang-cup" ? "daily" : group.category,
    description:
      description ??
      `${brandById(group.brandId)?.name ?? ""}의 ${name}. 약 4~6cm 크기의 PVC 소재로, 손바닥 위에 올려 두기 좋은 사이즈예요.`,
  })),
);

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id);

// ---------------------------------------------------------------------------
// 가챠 · 쿠지 (시드 시점 기준 상대 시간으로 생성)
// ---------------------------------------------------------------------------

type SlotDef = [productId: string, grade: Grade, stock: number, remain?: number];

interface MachineDef {
  id: string;
  type: "gacha" | "kuji";
  name: string;
  brandId: string;
  category: CategoryId;
  price: number;
  description: string;
  cover: string; // 대표 상품 id
  openInH: number; // 음수 = 이미 오픈
  createdAgoH: number;
  popularity: number;
  slots: SlotDef[];
  /** 쿠지: 라스트원상 상품 id, 종료까지 남은 시간(시간 단위, 없으면 기한 없음) */
  lastOne?: string;
  endsInH?: number;
}

const machineDefs: MachineDef[] = [
  {
    id: "mellow-picnic", type: "gacha", name: "멜로우베어 피크닉 시리즈", brandId: "mellow", category: "character", price: 3000,
    description: "햇살 좋은 날, 돗자리를 펴고 앉은 곰돌이들. 바구니 속 샌드위치와 레모네이드까지 함께 담았어요.",
    cover: "mellow-sandwich", openInH: -240, createdAgoH: 260, popularity: 98,
    slots: [["mellow-sandwich", "NORMAL", 40, 26], ["mellow-blanket", "NORMAL", 40, 22], ["mellow-lemonade", "NORMAL", 40, 19], ["mellow-nap", "NORMAL", 40, 24], ["mellow-basket", "RARE", 12, 6], ["mellow-golden", "SECRET", 3, 1]],
  },
  {
    id: "nyang-cafe", type: "gacha", name: "냥스튜디오 카페 타임", brandId: "nyang", category: "animal", price: 4000,
    description: "커피 향 가득한 작은 카페의 고양이 바리스타들. 컵 위에 쏙 앉은 포즈가 포인트예요.",
    cover: "nyang-latte", openInH: -120, createdAgoH: 130, popularity: 95,
    slots: [["nyang-latte", "NORMAL", 30, 12], ["nyang-americano", "NORMAL", 30, 15], ["nyang-cream", "NORMAL", 30, 9], ["nyang-mocha", "NORMAL", 30, 14], ["nyang-cup", "RARE", 10, 4], ["nyang-barista", "SECRET", 2, 1]],
  },
  {
    id: "puddle-rain", type: "gacha", name: "퍼들프렌즈 비 오는 날", brandId: "puddle", category: "character", price: 3500,
    description: "우비와 장화를 챙긴 개구리와 오리. 물웅덩이를 첨벙첨벙 건너는 장면을 미니 피규어로.",
    cover: "puddle-frog", openInH: -60, createdAgoH: 70, popularity: 91,
    slots: [["puddle-frog", "NORMAL", 35, 20], ["puddle-duck", "NORMAL", 35, 18], ["puddle-frog-2", "NORMAL", 35, 25], ["puddle-duck-2", "NORMAL", 35, 21], ["puddle-frog-3", "RARE", 10, 7]],
  },
  {
    id: "bakery-mini", type: "gacha", name: "타이니 베이커리 미니어처", brandId: "bakery", category: "miniature", price: 5000,
    description: "진짜처럼 정교한 1/12 스케일 디저트 미니어처. 진열장 한 칸을 작은 베이커리로 만들어 보세요.",
    cover: "bakery-strawberry", openInH: -30, createdAgoH: 40, popularity: 88,
    slots: [["bakery-strawberry", "NORMAL", 25, 18], ["bakery-choco", "NORMAL", 25, 20], ["bakery-lemon", "NORMAL", 25, 17], ["bakery-matcha", "NORMAL", 25, 21], ["bakery-latte", "RARE", 8, 6], ["bakery-gold", "SECRET", 2, 2]],
  },
  {
    id: "moss-forest", type: "gacha", name: "모스 숲속 버섯 피규어", brandId: "moss", category: "figure", price: 4500,
    description: "이끼 낀 숲속 버섯 마을의 주민들. 무광 도장으로 차분하게 완성한 피규어 시리즈예요.",
    cover: "moss-red", openInH: -20, createdAgoH: 26, popularity: 84,
    slots: [["moss-red", "NORMAL", 30, 24], ["moss-brown", "NORMAL", 30, 27], ["moss-cream", "NORMAL", 30, 22], ["moss-plant", "NORMAL", 30, 26], ["moss-fern", "RARE", 10, 9], ["moss-glow", "SECRET", 2, 2]],
  },
  {
    id: "ghosty-night", type: "gacha", name: "고스티팝 한밤의 키링", brandId: "ghosty", category: "keyring", price: 3000,
    description: "가방에 달면 은은하게 빛나는 축광 유령 키링. 무섭지 않고 귀여운 유령들이에요.",
    cover: "ghosty-boo", openInH: -10, createdAgoH: 14, popularity: 80,
    slots: [["ghosty-boo", "NORMAL", 40, 33], ["ghosty-sleepy", "NORMAL", 40, 35], ["ghosty-candy", "NORMAL", 40, 31], ["ghosty-moon", "RARE", 12, 11], ["ghosty-shadow", "SECRET", 3, 3]],
  },
  {
    id: "dino-office", type: "gacha", name: "다이노 데일리 오피스 라이프", brandId: "dino", category: "daily", price: 3500,
    description: "출근한 공룡들의 평범한 하루. 노트북, 커피, 회의까지 — 책상 위에 올려 두면 공감 백배.",
    cover: "dino-laptop", openInH: -6, createdAgoH: 8, popularity: 86,
    slots: [["dino-laptop", "NORMAL", 30, 28], ["dino-coffee", "NORMAL", 30, 27], ["dino-meeting", "NORMAL", 30, 29], ["dino-lunch", "NORMAL", 30, 30], ["dino-mug", "RARE", 10, 10], ["dino-ceo", "SECRET", 2, 2]],
  },
  {
    id: "cinema-film", type: "gacha", name: "리틀시네마 펭귄 극장", brandId: "cinema", category: "anime", price: 4000,
    description: "펭귄들이 운영하는 작은 극장. 감독, 배우, 관객까지 영화 한 편이 완성되는 라인업.",
    cover: "cinema-director", openInH: -3, createdAgoH: 5, popularity: 82,
    slots: [["cinema-director", "NORMAL", 30, 30], ["cinema-popcorn", "NORMAL", 30, 29], ["cinema-camera", "NORMAL", 30, 30], ["cinema-hero", "NORMAL", 30, 28], ["cinema-ticket", "RARE", 10, 10], ["cinema-oscar", "SECRET", 2, 2]],
  },
  {
    id: "diner-menu", type: "gacha", name: "포켓 다이너 미니 메뉴", brandId: "diner", category: "miniature", price: 4000,
    description: "레트로 다이너의 인기 메뉴를 손톱만 한 크기로. 버거부터 쉐이크까지 모두 모아 보세요.",
    cover: "diner-burger", openInH: -2, createdAgoH: 3, popularity: 79,
    slots: [["diner-burger", "NORMAL", 30, 30], ["diner-double", "NORMAL", 30, 30], ["diner-shake", "NORMAL", 30, 29], ["diner-soda", "NORMAL", 30, 30], ["diner-pancake", "RARE", 10, 10], ["diner-golden", "SECRET", 2, 2]],
  },
  {
    id: "mellow-star", type: "gacha", name: "멜로우 별빛 키링", brandId: "mellow", category: "keyring", price: 2500,
    description: "곰돌이 클럽의 별 모양 아크릴 키링. 빛을 받으면 반짝이는 홀로그램 소재예요.",
    cover: "mellow-star-2", openInH: -1, createdAgoH: 1, popularity: 75,
    slots: [["mellow-star-1", "NORMAL", 40, 40], ["mellow-star-2", "NORMAL", 40, 39], ["mellow-star-3", "NORMAL", 40, 40], ["mellow-star-4", "RARE", 10, 10]],
  },
  {
    id: "dino-classic", type: "gacha", name: "다이노 클래식 컬렉션", brandId: "dino", category: "figure", price: 3000,
    description: "다이노 데일리의 첫 번째 시리즈. 많은 사랑을 받아 전량 소진되었어요.",
    cover: "dino-classic-1", openInH: -900, createdAgoH: 920, popularity: 70,
    slots: [["dino-classic-1", "NORMAL", 30, 0], ["dino-classic-2", "NORMAL", 30, 0], ["dino-classic-3", "RARE", 10, 0]],
  },
  {
    id: "puddle-spring", type: "gacha", name: "퍼들프렌즈 봄비 토끼", brandId: "puddle", category: "character", price: 3500,
    description: "벚꽃과 새싹 사이를 뛰노는 토끼들. 퍼들프렌즈의 새 친구들이 곧 찾아와요.",
    cover: "puddle-bunny-1", openInH: 53, createdAgoH: 2, popularity: 90,
    slots: [["puddle-bunny-1", "NORMAL", 35, 35], ["puddle-bunny-2", "NORMAL", 35, 35], ["puddle-bunny-3", "NORMAL", 35, 35], ["puddle-bunny-4", "RARE", 10, 10], ["puddle-bunny-5", "SECRET", 2, 2]],
  },
  {
    id: "nyang-winter", type: "gacha", name: "냥스튜디오 겨울 코코아", brandId: "nyang", category: "animal", price: 4000,
    description: "따뜻한 코코아와 함께하는 고양이들의 겨울 이야기.",
    cover: "nyang-snow", openInH: 140, createdAgoH: 1, popularity: 85,
    slots: [["nyang-snow", "NORMAL", 30, 30], ["nyang-mitten", "NORMAL", 30, 30], ["nyang-cocoa", "NORMAL", 30, 30], ["nyang-aurora", "SECRET", 3, 3]],
  },
  // 쿠지
  {
    id: "mellow-kuji", type: "kuji", name: "멜로우베어 1번 쿠지", brandId: "mellow", category: "character", price: 7000,
    description: "꽝 없는 등급제 쿠지. A상 빅 쿠션부터 E상 스티커까지, 모든 티켓이 상품으로 교환돼요.",
    cover: "mellow-kuji-a", openInH: -72, createdAgoH: 80, popularity: 93,
    lastOne: "mellow-kuji-last", endsInH: 24 * 21,
    slots: [["mellow-kuji-a", "A", 2, 1], ["mellow-kuji-b", "B", 6, 4], ["mellow-kuji-c", "C", 12, 8], ["mellow-kuji-d", "D", 20, 14], ["mellow-kuji-e", "E", 30, 21]],
  },
  {
    id: "moss-kuji", type: "kuji", name: "모스 숲속 쿠지", brandId: "moss", category: "figure", price: 6500,
    description: "버섯 하우스 디오라마가 A상! 숲속 마을을 통째로 담은 쿠지예요.",
    cover: "moss-kuji-a", openInH: -12, createdAgoH: 18, popularity: 87,
    lastOne: "moss-kuji-last", endsInH: 24 * 30,
    slots: [["moss-kuji-a", "A", 2, 2], ["moss-kuji-b", "B", 5, 5], ["moss-kuji-c", "C", 10, 9], ["moss-kuji-d", "D", 18, 16], ["moss-kuji-e", "E", 25, 22]],
  },
  {
    id: "ghosty-kuji", type: "kuji", name: "고스티팝 윈터나이트 쿠지", brandId: "ghosty", category: "keyring", price: 6000,
    description: "겨울밤을 밝히는 유령 랜턴과 대형 쿠션. 오픈 알림을 신청해 두세요.",
    cover: "ghosty-kuji-a", openInH: 77, createdAgoH: 1, popularity: 83,
    lastOne: "ghosty-kuji-last",
    slots: [["ghosty-kuji-a", "A", 2, 2], ["ghosty-kuji-b", "B", 5, 5], ["ghosty-kuji-c", "C", 10, 10], ["ghosty-kuji-d", "D", 18, 18], ["ghosty-kuji-e", "E", 25, 25]],
  },
];

export function buildMachines(now: number): (Gacha | Kuji)[] {
  return machineDefs.map((d) => {
    const lineup: LineupSlot[] = d.slots.map(([productId, grade, stock, remain]) => ({
      productId,
      grade,
      initialStock: stock,
      stock: remain ?? stock,
    }));
    const base = {
      id: d.id,
      name: d.name,
      brandId: d.brandId,
      price: d.price,
      description: d.description,
      cover: productById(d.cover)!.art,
      openAt: Math.round((now + d.openInH * HOUR) / 60000) * 60000,
      createdAt: now - d.createdAgoH * HOUR,
      popularity: d.popularity,
      lineup,
    };
    if (d.type === "gacha") return { ...base, type: "gacha", category: d.category };
    return {
      ...base,
      type: "kuji",
      endsAt: d.endsInH === undefined ? undefined : Math.round((now + d.endsInH * HOUR) / 60000) * 60000,
      closed: false,
      lastOne: d.lastOne ? { productId: d.lastOne, awarded: false } : null,
    };
  });
}

// ---------------------------------------------------------------------------
// 교환마켓 데모 회원
// ---------------------------------------------------------------------------

export const MEMBERS: Member[] = [
  { id: "m-hana", nickname: "캡슐수집가하나", avatar: { kind: "bunny", color: "#FFF6E8", accent: "#F7D9D2" } },
  { id: "m-jun", nickname: "곰돌이덕후", avatar: { kind: "bear", color: "#E9C9A4" } },
  { id: "m-mint", nickname: "버섯마을주민", avatar: { kind: "mushroom", color: "#D9775B" } },
  { id: "m-yuri", nickname: "냥냥라떼", avatar: { kind: "cat", color: "#F2B880" } },
  { id: "m-sol", nickname: "다이노출근러", avatar: { kind: "dino", color: "#9CC3B5" } },
];

export const DEMO_TRADE_POSTS: {
  authorId: string;
  productId: string;
  grade: Grade;
  want: string[];
  wantText: string;
  title: string;
  body: string;
  agoH: number;
}[] = [
  { authorId: "m-hana", productId: "mellow-golden", grade: "SECRET", want: ["nyang-barista"], wantText: "", title: "골든 피크닉 베어 ↔ 바리스타 냥", body: "바리스타 냥과 교환 원해요. 뽑자마자 컬렉션에 보관했어요.", agoH: 3 },
  { authorId: "m-jun", productId: "nyang-latte", grade: "NORMAL", want: ["mellow-nap", "mellow-basket"], wantText: "", title: "라떼 냥 → 낮잠 베어 구해요", body: "중복으로 2개 나와서 교환합니다. 낮잠 베어 또는 바구니 베어 원해요!", agoH: 7 },
  { authorId: "m-mint", productId: "puddle-duck", grade: "NORMAL", want: ["moss-glow"], wantText: "버섯 시리즈 아무거나도 좋아요", title: "장화 오리 교환해요", body: "버섯 마을 컬렉션 완성 중이에요.", agoH: 20 },
  { authorId: "m-yuri", productId: "bakery-choco", grade: "NORMAL", want: ["nyang-cream"], wantText: "", title: "초코 가나슈 ↔ 크림 냥", body: "크림 냥만 있으면 카페 세트 완성이에요 🙏", agoH: 30 },
  { authorId: "m-sol", productId: "ghosty-candy", grade: "NORMAL", want: ["dino-ceo"], wantText: "공룡 시리즈 아무거나", title: "사탕 유령 키링 → 대표 공룡 찾아요", body: "대표 공룡이 제일 좋지만 공룡 시리즈면 다 좋아요.", agoH: 50 },
  { authorId: "m-hana", productId: "moss-red", grade: "NORMAL", want: ["puddle-frog-3"], wantText: "", title: "빨간 모자 버섯 교환", body: "무지개 개구리 구합니다.", agoH: 72 },
];

export const SHIPPING_FEE = 3500;
export const FREE_SHIPPING_COUNT = 10;
export const WELCOME_POINTS = 30000;
export const EVENT_POINTS = 3000;
export const FIRST_DRAW_BONUS = 2000;
export const DAY_MS = DAY;
