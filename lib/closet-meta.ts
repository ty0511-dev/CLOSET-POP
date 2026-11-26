// 옷장 분류 기준 — 화면(필터·입력 폼)과 서버(AI 분류 스키마)가 함께 쓴다
import { SUPABASE_URL } from "./supabase/env";

export const CATEGORIES = [
  { key: "top", label: "상의" },
  { key: "bottom", label: "하의" },
  { key: "outer", label: "아우터" },
  { key: "dress", label: "원피스" },
  { key: "shoes", label: "신발" },
  { key: "bag", label: "가방" },
  { key: "accessory", label: "액세서리" },
] as const;

export const COLORS = [
  { key: "black", label: "블랙", hex: "#111111" },
  { key: "white", label: "화이트", hex: "#ffffff" },
  { key: "gray", label: "그레이", hex: "#9e9e9e" },
  { key: "beige", label: "베이지", hex: "#d9c5a7" },
  { key: "brown", label: "브라운", hex: "#7b5338" },
  { key: "navy", label: "네이비", hex: "#1f2a44" },
  { key: "blue", label: "블루", hex: "#3b6fd8" },
  { key: "skyblue", label: "스카이블루", hex: "#9cc7ef" },
  { key: "green", label: "그린", hex: "#3f7d4e" },
  { key: "khaki", label: "카키", hex: "#6b6b3a" },
  { key: "red", label: "레드", hex: "#c8323b" },
  { key: "pink", label: "핑크", hex: "#f2a7b8" },
  { key: "purple", label: "퍼플", hex: "#8a64b8" },
  { key: "yellow", label: "옐로", hex: "#f2cf4a" },
  { key: "orange", label: "오렌지", hex: "#e9803a" },
  { key: "pattern", label: "패턴", hex: "conic-gradient(#c8323b, #f2cf4a, #3f7d4e, #3b6fd8, #8a64b8, #c8323b)" },
] as const;

export const SEASONS = [
  { key: "spring", label: "봄" },
  { key: "summer", label: "여름" },
  { key: "fall", label: "가을" },
  { key: "winter", label: "겨울" },
] as const;

export const STYLES = [
  { key: "casual", label: "캐주얼" },
  { key: "minimal", label: "미니멀" },
  { key: "street", label: "스트릿" },
  { key: "formal", label: "포멀" },
  { key: "sporty", label: "스포티" },
  { key: "lovely", label: "러블리" },
  { key: "vintage", label: "빈티지" },
  { key: "dandy", label: "댄디" },
] as const;

export type Category = (typeof CATEGORIES)[number]["key"];
export type ColorKey = (typeof COLORS)[number]["key"];
export type Season = (typeof SEASONS)[number]["key"];
export type StyleKey = (typeof STYLES)[number]["key"];

export interface Cloth {
  id: string;
  owner_id: string;
  image_path: string | null;
  name: string;
  category: Category;
  colors: string[];
  seasons: string[];
  styles: string[];
  material: string;
  brand: string;
  memo: string;
  ai_tagged: boolean;
  /** 중고마켓 판매 상태 — 판매글 상태를 DB 트리거가 옮겨 적는다 */
  sale_status: SaleStatus;
  created_at: string;
}

export type SaleStatus = "none" | "selling" | "reserved" | "sold";
export const SALE_LABEL: Record<SaleStatus, string> = { none: "", selling: "판매 중", reserved: "예약 중", sold: "판매 완료" };

/** 입력 폼에서 다루는 값 */
export type ClothDraft = Pick<Cloth, "image_path" | "name" | "category" | "colors" | "seasons" | "styles" | "material" | "brand" | "memo" | "ai_tagged">;

export const EMPTY_DRAFT: ClothDraft = { image_path: null, name: "", category: "top", colors: [], seasons: [], styles: [], material: "", brand: "", memo: "", ai_tagged: false };

const labelOf = (list: readonly { key: string; label: string }[], key: string) => list.find((x) => x.key === key)?.label ?? key;
export const categoryLabel = (k: string) => labelOf(CATEGORIES, k);
export const colorLabel = (k: string) => labelOf(COLORS, k);
export const seasonLabel = (k: string) => labelOf(SEASONS, k);
export const styleLabel = (k: string) => labelOf(STYLES, k);
export const colorHex = (k: string) => COLORS.find((c) => c.key === k)?.hex ?? "#ccc";

/** 공개 버킷 이미지 주소 */
export function publicImageUrl(bucket: "closet" | "community" | "avatars", path: string | null) {
  return path ? `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}` : null;
}
