// CAPSULE POP 도메인 타입.
// 사용자 · 상품 · 가챠 · 쿠지 · 재고 · 추첨 결과 · 결제 · 컬렉션 · 교환 · 배송 · 포인트 · 알림을 분리해서 관리한다.

export type CategoryId =
  | "character"
  | "anime"
  | "animal"
  | "daily"
  | "keyring"
  | "miniature"
  | "figure";

export type ArtKind =
  | "bear"
  | "cat"
  | "bunny"
  | "duck"
  | "frog"
  | "penguin"
  | "dino"
  | "ghost"
  | "mushroom"
  | "cake"
  | "cup"
  | "plant"
  | "camera"
  | "burger"
  | "star";

/** 상품 이미지 대신 사용하는 SVG 일러스트 사양 */
export interface Art {
  kind: ArtKind;
  color: string;
  accent?: string;
}

export type Grade = "SECRET" | "RARE" | "NORMAL" | "A" | "B" | "C" | "D" | "E" | "LAST";

export interface User {
  id: string;
  email: string;
  nickname: string;
  createdAt: number;
  avatar: Art;
  points: number;
  wishlist: string[]; // gacha / kuji id
  openAlerts: string[]; // 오픈 알림 신청한 gacha / kuji id
  welcomeClaimed: boolean;
  firstDrawBonusClaimed: boolean;
  notifySettings: { trade: boolean; shipping: boolean; open: boolean; marketing: boolean };
  addresses: Address[];
}

/** 다른 팬(데모용 가상 사용자) — 교환마켓에 등장 */
export interface Member {
  id: string;
  nickname: string;
  avatar: Art;
}

export interface Address {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  zip: string;
  address1: string;
  address2: string;
  isDefault: boolean;
}

export interface Product {
  id: string;
  name: string;
  brandId: string;
  category: CategoryId;
  art: Art;
  description: string;
}

export interface Brand {
  id: string;
  name: string;
  tagline: string;
  art: Art;
}

/** 라인업 한 칸 = 상품 + 등급 + 재고 */
export interface LineupSlot {
  productId: string;
  grade: Grade;
  initialStock: number;
  stock: number;
}

export interface Gacha {
  id: string;
  type: "gacha";
  name: string;
  brandId: string;
  category: CategoryId;
  price: number;
  description: string;
  cover: Art;
  openAt: number;
  createdAt: number;
  popularity: number;
  /** 한 번에 뽑을 수 있는 최대 횟수 (없으면 DEFAULT_MAX_DRAW) */
  maxDraw?: number;
  lineup: LineupSlot[];
}

export interface Kuji {
  id: string;
  type: "kuji";
  name: string;
  brandId: string;
  price: number;
  description: string;
  cover: Art;
  openAt: number;
  createdAt: number;
  popularity: number;
  maxDraw?: number;
  lineup: LineupSlot[]; // grade A~E
  /** 종료 시각 (없으면 기한 없음) */
  endsAt?: number;
  /** 운영자가 종료 처리한 쿠지 */
  closed?: boolean;
  /** 라스트원상: 마지막 티켓을 뽑은 회원에게 주는 특별 경품 (null = 사용 안 함) */
  lastOne?: { productId: string; awarded: boolean } | null;
}

export type Machine = Gacha | Kuji;

export type MachineStatus = "upcoming" | "open" | "soldout";

export interface Payment {
  id: string;
  userId: string;
  machineId: string;
  count: number;
  amount: number;
  method: "demo-points";
  status: "paid" | "failed";
  createdAt: number;
}

export interface DrawResult {
  productId: string;
  grade: Grade;
  collectionItemId: string;
}

/** 결제 완료 시점에 결과가 확정되어 저장되는 추첨 세션 */
export interface DrawSession {
  id: string;
  userId: string;
  machineId: string;
  machineType: "gacha" | "kuji";
  paymentId: string;
  results: DrawResult[];
  revealed: number; // 애니메이션으로 공개한 개수 (새로고침해도 결과는 그대로)
  createdAt: number;
}

export type ShipStatus = "none" | "requested" | "preparing" | "ready" | "shipping" | "delivered";

export interface CollectionItem {
  id: string;
  ownerId: string;
  productId: string;
  grade: Grade;
  machineId: string;
  acquiredAt: number;
  acquiredBy: "draw" | "trade";
  shipStatus: ShipStatus;
  shipmentId: string | null;
  tradeLock: string | null; // 교환 게시글/신청 id — 확정 전까지 잠금
}

export type TradeStatus = "open" | "pending" | "in_progress" | "completed" | "rejected" | "cancelled";

export interface TradePost {
  id: string;
  authorId: string; // user id 또는 member id
  itemId: string; // CollectionItem id (데모 회원의 경우 가상 아이템)
  productId: string;
  grade: Grade;
  wantProductIds: string[];
  wantText: string;
  title: string;
  body: string;
  status: TradeStatus;
  createdAt: number;
}

export interface TradeRequest {
  id: string;
  postId: string;
  requesterId: string;
  offerItemId: string;
  offerProductId: string;
  offerGrade: Grade;
  message: string;
  status: Exclude<TradeStatus, "open">;
  confirmedByAuthor: boolean;
  confirmedByRequester: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Shipment {
  id: string;
  userId: string;
  itemIds: string[];
  recipient: string;
  phone: string;
  zip: string;
  address1: string;
  address2: string;
  memo: string;
  fee: number;
  status: Exclude<ShipStatus, "none">;
  trackingNo: string | null;
  history: { status: ShipStatus; at: number }[];
  createdAt: number;
}

export interface PointEntry {
  id: string;
  userId: string;
  amount: number; // +적립 / -사용
  balance: number;
  reason: string;
  kind: "charge" | "draw" | "shipping" | "event" | "refund";
  createdAt: number;
}

export interface Notice {
  id: string;
  userId: string;
  kind: "draw" | "trade" | "shipping" | "point" | "open" | "system";
  title: string;
  body: string;
  href?: string;
  read: boolean;
  createdAt: number;
}

export interface DB {
  version: number;
  seededAt: number;
  users: User[];
  sessionUserId: string | null;
  members: Member[];
  machines: Machine[];
  payments: Payment[];
  draws: DrawSession[];
  items: CollectionItem[];
  posts: TradePost[];
  requests: TradeRequest[];
  shipments: Shipment[];
  points: PointEntry[];
  notices: Notice[];
}
