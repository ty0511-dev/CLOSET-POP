// 중고마켓 공통 값 — 화면 여러 곳이 함께 쓴다
import type { Category } from "./closet-meta";

export type ListingStatus = "selling" | "reserved" | "sold";
export type Condition = "new" | "like_new" | "good" | "fair";

export const STATUS: { key: ListingStatus; label: string }[] = [
  { key: "selling", label: "판매 중" },
  { key: "reserved", label: "예약 중" },
  { key: "sold", label: "판매 완료" },
];
export const statusLabel = (k: string) => STATUS.find((s) => s.key === k)?.label ?? k;

export const CONDITIONS: { key: Condition; label: string; desc: string }[] = [
  { key: "new", label: "새 상품", desc: "한 번도 입지 않음, 택 있음" },
  { key: "like_new", label: "거의 새것", desc: "1~2번 입음, 사용감 없음" },
  { key: "good", label: "사용감 적음", desc: "눈에 띄는 오염·손상 없음" },
  { key: "fair", label: "사용감 있음", desc: "보풀·늘어남 등 사용 흔적 있음" },
];
export const conditionLabel = (k: string) => CONDITIONS.find((c) => c.key === k)?.label ?? k;

export const MAX_PRICE = 10_000_000;

export interface Listing {
  id: string;
  seller_id: string;
  cloth_id: string | null;
  title: string;
  price: number;
  condition: Condition;
  size: string;
  category: Category;
  description: string;
  image_path: string;
  status: ListingStatus;
  buyer_id: string | null;
  like_count: number;
  chat_count: number;
  sold_at: string | null;
  created_at: string;
  updated_at: string;
}

export const LISTING_COLS = "id, seller_id, cloth_id, title, price, condition, size, category, description, image_path, status, buyer_id, like_count, chat_count, sold_at, created_at, updated_at";

export const won = (n: number) => (n === 0 ? "나눔" : `${n.toLocaleString("ko-KR")}원`);

export interface ChatSummary {
  id: string;
  listing_id: string;
  listing_title: string;
  listing_image: string;
  listing_price: number;
  listing_status: ListingStatus;
  i_am_seller: boolean;
  other_id: string | null;
  other_nickname: string | null;
  other_avatar: string | null;
  last_message: string;
  last_message_at: string;
  unread: number;
}

export interface ChatMessage {
  id: string;
  chat_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}
