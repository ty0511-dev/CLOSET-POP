// 데이터 처리 로직 (UI와 분리된 순수 함수).
// ⚠️ DEMO: 실제 서비스에서는 이 모듈의 추첨·결제·재고 차감·교환 확정을 서버 트랜잭션으로 옮겨야 한다.
// 각 함수는 DB를 받아 새 DB를 돌려주며, 실패 시 EngineError를 던진다.
import {
  buildMachines, DEMO_TRADE_POSTS, EVENT_POINTS, FIRST_DRAW_BONUS, FREE_SHIPPING_COUNT, MEMBERS,
  productById, SHIPPING_FEE, WELCOME_POINTS,
} from "./catalog";
import type {
  CollectionItem, DB, DrawResult, DrawSession, Machine, MachineStatus, Notice, PointEntry, ShipStatus,
  Shipment, TradePost, TradeRequest, User,
} from "./types";

export const DB_VERSION = 1;

export class EngineError extends Error {}

export function uid(prefix: string) {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return `${prefix}_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

/** 암호학적 난수 [0, 1) — 테스트용 추첨에도 Math.random 대신 사용 */
function secureRandom() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 2 ** 32;
}

// ---------------------------------------------------------------------------
// 시드
// ---------------------------------------------------------------------------

export function createSeed(now = Date.now()): DB {
  const machines = buildMachines(now);
  const items: CollectionItem[] = [];
  const posts: TradePost[] = DEMO_TRADE_POSTS.map((p) => {
    const product = productById(p.productId)!;
    const machine = machines.find((m) => m.lineup.some((s) => s.productId === product.id))!;
    const item: CollectionItem = {
      id: uid("item"),
      ownerId: p.authorId,
      productId: p.productId,
      grade: p.grade,
      machineId: machine.id,
      acquiredAt: now - (p.agoH + 24) * 3_600_000,
      acquiredBy: "draw",
      shipStatus: "none",
      shipmentId: null,
      tradeLock: null,
    };
    items.push(item);
    const post: TradePost = {
      id: uid("post"),
      authorId: p.authorId,
      itemId: item.id,
      productId: p.productId,
      grade: p.grade,
      wantProductIds: p.want,
      wantText: p.wantText,
      title: p.title,
      body: p.body,
      status: "open",
      createdAt: now - p.agoH * 3_600_000,
    };
    item.tradeLock = post.id;
    return post;
  });
  return {
    version: DB_VERSION,
    seededAt: now,
    users: [],
    sessionUserId: null,
    members: MEMBERS,
    machines,
    payments: [],
    draws: [],
    items,
    posts,
    requests: [],
    shipments: [],
    points: [],
    notices: [],
  };
}

// ---------------------------------------------------------------------------
// 조회 헬퍼
// ---------------------------------------------------------------------------

export const totalStock = (m: Machine) => m.lineup.reduce((s, l) => s + l.stock, 0);
export const totalInitial = (m: Machine) => m.lineup.reduce((s, l) => s + l.initialStock, 0);

export function machineStatus(m: Machine, now = Date.now()): MachineStatus {
  if (now < m.openAt) return "upcoming";
  if (totalStock(m) === 0) return "soldout";
  return "open";
}

/** 현재 남은 재고 기준 당첨 확률 (재고 비례 → 확률과 재고가 항상 일치) */
export function slotProbability(m: Machine, productId: string) {
  const total = totalStock(m);
  const slot = m.lineup.find((l) => l.productId === productId);
  if (!slot || total === 0) return 0;
  return slot.stock / total;
}

export function currentUser(db: DB): User | null {
  return db.users.find((u) => u.id === db.sessionUserId) ?? null;
}

export function displayName(db: DB, id: string) {
  return db.users.find((u) => u.id === id)?.nickname ?? db.members.find((m) => m.id === id)?.nickname ?? "알 수 없음";
}

export function canShip(item: CollectionItem) {
  return item.shipStatus === "none" && !item.tradeLock;
}
export function canTrade(item: CollectionItem) {
  return item.shipStatus === "none" && !item.tradeLock;
}

// ---------------------------------------------------------------------------
// 내부 유틸
// ---------------------------------------------------------------------------

function requireUser(db: DB): User {
  const u = currentUser(db);
  if (!u) throw new EngineError("로그인이 필요해요.");
  return u;
}

function patchUser(db: DB, userId: string, patch: Partial<User>): DB {
  return { ...db, users: db.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)) };
}

function notify(db: DB, userId: string, n: Omit<Notice, "id" | "userId" | "read" | "createdAt">, now = Date.now()): DB {
  if (!db.users.some((u) => u.id === userId)) return db; // 데모 회원에게는 알림 저장 안 함
  const notice: Notice = { ...n, id: uid("ntc"), userId, read: false, createdAt: now };
  return { ...db, notices: [notice, ...db.notices] };
}

function addPoints(db: DB, userId: string, amount: number, reason: string, kind: PointEntry["kind"], now = Date.now()): DB {
  const user = db.users.find((u) => u.id === userId)!;
  const balance = user.points + amount;
  if (balance < 0) throw new EngineError("포인트가 부족해요.");
  const entry: PointEntry = { id: uid("pt"), userId, amount, balance, reason, kind, createdAt: now };
  return { ...patchUser(db, userId, { points: balance }), points: [entry, ...db.points] };
}

// ---------------------------------------------------------------------------
// 인증 (DEMO — 브라우저 저장소 기반, 실제 인증 아님)
// ---------------------------------------------------------------------------

export async function hashPassword(pw: string) {
  const data = new TextEncoder().encode(`capsulepop-demo:${pw}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function signup(db: DB, input: { email: string; nickname: string; passwordHash: string; isDemo?: boolean }, now = Date.now()): DB {
  const email = input.email.trim().toLowerCase();
  if (db.users.some((u) => u.email === email)) throw new EngineError("이미 가입된 이메일이에요.");
  if (db.users.some((u) => u.nickname === input.nickname.trim()) || db.members.some((m) => m.nickname === input.nickname.trim()))
    throw new EngineError("이미 사용 중인 닉네임이에요.");
  const user: User = {
    id: uid("usr"),
    email,
    nickname: input.nickname.trim(),
    passwordHash: input.passwordHash,
    createdAt: now,
    avatar: { kind: "bear", color: "#FFD76A" },
    points: 0,
    wishlist: [],
    openAlerts: [],
    welcomeClaimed: false,
    firstDrawBonusClaimed: false,
    notifySettings: { trade: true, shipping: true, open: true, marketing: false },
    addresses: [],
    isDemo: input.isDemo,
  };
  let next: DB = { ...db, users: [...db.users, user], sessionUserId: user.id };
  next = addPoints(next, user.id, WELCOME_POINTS, "가입 축하 체험 포인트 (데모)", "event", now);
  next = notify(next, user.id, {
    kind: "system",
    title: "CAPSULE POP에 오신 것을 환영해요",
    body: `체험용 ${WELCOME_POINTS.toLocaleString()}P가 지급되었어요. 실제 결제 없이 뽑기를 체험할 수 있어요.`,
    href: "/points",
  }, now);
  return next;
}

export function login(db: DB, email: string, passwordHash: string): DB {
  const user = db.users.find((u) => u.email === email.trim().toLowerCase());
  if (!user || user.passwordHash !== passwordHash) throw new EngineError("이메일 또는 비밀번호가 올바르지 않아요.");
  return { ...db, sessionUserId: user.id };
}

export function logout(db: DB): DB {
  return { ...db, sessionUserId: null };
}

export function updateProfile(db: DB, patch: { nickname?: string; avatar?: User["avatar"] }): DB {
  const user = requireUser(db);
  if (patch.nickname !== undefined) {
    const nick = patch.nickname.trim();
    if (nick.length < 2) throw new EngineError("닉네임은 2자 이상이어야 해요.");
    if (db.users.some((u) => u.id !== user.id && u.nickname === nick) || db.members.some((m) => m.nickname === nick))
      throw new EngineError("이미 사용 중인 닉네임이에요.");
    patch = { ...patch, nickname: nick };
  }
  return patchUser(db, user.id, patch);
}

export function updateNotifySettings(db: DB, settings: User["notifySettings"]): DB {
  const user = requireUser(db);
  return patchUser(db, user.id, { notifySettings: settings });
}

export function saveAddress(db: DB, address: Omit<User["addresses"][number], "id"> & { id?: string }): DB {
  const user = requireUser(db);
  const id = address.id ?? uid("addr");
  let list = user.addresses.filter((a) => a.id !== id);
  const entry = { ...address, id, isDefault: address.isDefault || list.length === 0 };
  if (entry.isDefault) list = list.map((a) => ({ ...a, isDefault: false }));
  return patchUser(db, user.id, { addresses: [...list, entry] });
}

export function deleteAddress(db: DB, id: string): DB {
  const user = requireUser(db);
  const list = user.addresses.filter((a) => a.id !== id);
  if (list.length && !list.some((a) => a.isDefault)) list[0] = { ...list[0], isDefault: true };
  return patchUser(db, user.id, { addresses: list });
}

// ---------------------------------------------------------------------------
// 찜 · 오픈 알림 · 포인트
// ---------------------------------------------------------------------------

export function toggleWish(db: DB, machineId: string): DB {
  const user = requireUser(db);
  const has = user.wishlist.includes(machineId);
  return patchUser(db, user.id, { wishlist: has ? user.wishlist.filter((x) => x !== machineId) : [...user.wishlist, machineId] });
}

export function toggleOpenAlert(db: DB, machineId: string): DB {
  const user = requireUser(db);
  const machine = db.machines.find((m) => m.id === machineId);
  if (!machine) throw new EngineError("상품을 찾을 수 없어요.");
  const has = user.openAlerts.includes(machineId);
  let next = patchUser(db, user.id, {
    openAlerts: has ? user.openAlerts.filter((x) => x !== machineId) : [...user.openAlerts, machineId],
  });
  if (!has) {
    next = notify(next, user.id, {
      kind: "open",
      title: "오픈 알림을 신청했어요",
      body: `'${machine.name}' 오픈 시 알림 페이지로 알려 드릴게요.`,
      href: `/${machine.type}/${machine.id}`,
    });
  }
  return next;
}

/** 오픈 시간이 지난 알림 신청 건을 알림으로 변환 (실서비스에서는 서버 스케줄러가 푸시 발송) */
export function flushOpenAlerts(db: DB, now = Date.now()): DB {
  let next = db;
  for (const user of db.users) {
    const due = user.openAlerts.filter((id) => {
      const m = db.machines.find((x) => x.id === id);
      return m && m.openAt <= now;
    });
    if (!due.length) continue;
    next = patchUser(next, user.id, { openAlerts: user.openAlerts.filter((id) => !due.includes(id)) });
    for (const id of due) {
      const m = db.machines.find((x) => x.id === id)!;
      if (user.notifySettings.open)
        next = notify(next, user.id, { kind: "open", title: "기다리던 상품이 오픈했어요", body: `'${m.name}' 지금 참여할 수 있어요.`, href: `/${m.type}/${m.id}` }, now);
    }
  }
  return next;
}

/** 테스트 충전 — 실제 결제 연동 전까지 결제 없이 포인트만 증가 */
export function demoCharge(db: DB, amount: number): DB {
  const user = requireUser(db);
  if (![5000, 10000, 30000, 50000].includes(amount)) throw new EngineError("충전 금액을 다시 선택해 주세요.");
  let next = addPoints(db, user.id, amount, "테스트 충전 (실제 결제 없음)", "charge");
  next = notify(next, user.id, { kind: "point", title: "테스트 포인트가 충전되었어요", body: `${amount.toLocaleString()}P (데모)`, href: "/points" });
  return next;
}

export function claimEventPoints(db: DB): DB {
  const user = requireUser(db);
  if (user.welcomeClaimed) throw new EngineError("이미 받은 이벤트예요.");
  let next = patchUser(db, user.id, { welcomeClaimed: true });
  next = addPoints(next, user.id, EVENT_POINTS, "웰컴 이벤트 포인트", "event");
  next = notify(next, user.id, { kind: "point", title: "이벤트 포인트가 지급되었어요", body: `${EVENT_POINTS.toLocaleString()}P가 적립되었어요.`, href: "/points" });
  return next;
}

// ---------------------------------------------------------------------------
// 결제 + 추첨 (DEMO — 클라이언트 테스트 추첨)
// ---------------------------------------------------------------------------

/**
 * 결제 → 추첨 → 재고 차감 → 컬렉션 저장을 하나의 원자적 단계로 처리한다.
 * 애니메이션은 반환된 DrawSession의 결과를 "보여 주기만" 한다.
 * 실제 서비스에서는 이 함수 전체가 서버 트랜잭션(재고 행 잠금)으로 대체되어야 한다.
 */
export function purchaseAndDraw(db: DB, machineId: string, count: number, now = Date.now()): { db: DB; session: DrawSession } {
  const user = requireUser(db);
  const machine = db.machines.find((m) => m.id === machineId);
  if (!machine) throw new EngineError("상품을 찾을 수 없어요.");
  if (![1, 3, 5, 10].includes(count)) throw new EngineError("뽑기 횟수를 다시 선택해 주세요.");
  const status = machineStatus(machine, now);
  if (status === "upcoming") throw new EngineError("아직 오픈 전이에요.");
  if (status === "soldout") throw new EngineError("품절된 상품이에요.");
  if (totalStock(machine) < count) throw new EngineError(`남은 수량(${totalStock(machine)}개)보다 많이 뽑을 수 없어요.`);
  const amount = machine.price * count;
  if (user.points < amount) throw new EngineError("포인트가 부족해요. 충전 후 다시 시도해 주세요.");

  // 1) 결제 (데모 포인트 차감)
  const paymentId = uid("pay");
  let next = addPoints(db, user.id, -amount, `${machine.name} ${count}회`, "draw", now);
  next = { ...next, payments: [{ id: paymentId, userId: user.id, machineId, count, amount, method: "demo-points", status: "paid", createdAt: now }, ...next.payments] };

  // 2) 결제 완료 후 추첨 — 남은 재고 비례 가중치, 1회마다 재고 차감
  const lineup = machine.lineup.map((l) => ({ ...l }));
  const results: DrawResult[] = [];
  const newItems: CollectionItem[] = [];
  for (let i = 0; i < count; i++) {
    const total = lineup.reduce((s, l) => s + l.stock, 0);
    let r = Math.floor(secureRandom() * total);
    const slot = lineup.find((l) => (r -= l.stock) < 0)!;
    slot.stock -= 1;
    const item: CollectionItem = {
      id: uid("item"), ownerId: user.id, productId: slot.productId, grade: slot.grade, machineId,
      acquiredAt: now, acquiredBy: "draw", shipStatus: "none", shipmentId: null, tradeLock: null,
    };
    newItems.push(item);
    results.push({ productId: slot.productId, grade: slot.grade, collectionItemId: item.id });
  }

  // 3) 확정 결과 저장 (새로고침해도 동일)
  const session: DrawSession = {
    id: uid("draw"), userId: user.id, machineId, machineType: machine.type, paymentId, results, revealed: 0, createdAt: now,
  };
  next = {
    ...next,
    machines: next.machines.map((m) => (m.id === machineId ? { ...m, lineup, popularity: m.popularity + count * 0.01 } : m)),
    items: [...newItems, ...next.items],
    draws: [session, ...next.draws],
  };
  next = notify(next, user.id, {
    kind: "draw", title: `${machine.name} ${count}회 결과가 도착했어요`, body: "획득한 상품은 내 컬렉션에 저장되었어요.", href: `/draw/${session.id}/result`,
  }, now);

  if (!user.firstDrawBonusClaimed) {
    next = patchUser(next, user.id, { firstDrawBonusClaimed: true });
    next = addPoints(next, user.id, FIRST_DRAW_BONUS, "첫 뽑기 보너스", "event", now);
    next = notify(next, user.id, { kind: "point", title: "첫 뽑기 보너스 지급", body: `${FIRST_DRAW_BONUS.toLocaleString()}P가 적립되었어요.`, href: "/points" }, now);
  }
  return { db: next, session };
}

export function markRevealed(db: DB, sessionId: string, revealed: number): DB {
  return { ...db, draws: db.draws.map((d) => (d.id === sessionId ? { ...d, revealed: Math.max(d.revealed, revealed) } : d)) };
}

// ---------------------------------------------------------------------------
// 교환마켓
// ---------------------------------------------------------------------------

export function createTradePost(db: DB, input: { itemId: string; wantProductIds: string[]; wantText: string; title: string; body: string }, now = Date.now()) {
  const user = requireUser(db);
  const item = db.items.find((i) => i.id === input.itemId);
  if (!item || item.ownerId !== user.id) throw new EngineError("내가 소유한 상품만 등록할 수 있어요.");
  if (!canTrade(item)) throw new EngineError("배송 신청 또는 교환 중인 상품은 등록할 수 없어요.");
  if (!input.title.trim()) throw new EngineError("게시글 제목을 입력해 주세요.");
  if (!input.wantProductIds.length && !input.wantText.trim()) throw new EngineError("원하는 상품을 선택하거나 입력해 주세요.");
  const post: TradePost = {
    id: uid("post"), authorId: user.id, itemId: item.id, productId: item.productId, grade: item.grade,
    wantProductIds: input.wantProductIds, wantText: input.wantText.trim(), title: input.title.trim(), body: input.body.trim(),
    status: "open", createdAt: now,
  };
  const next: DB = {
    ...db,
    posts: [post, ...db.posts],
    items: db.items.map((i) => (i.id === item.id ? { ...i, tradeLock: post.id } : i)),
  };
  return { db: next, post };
}

export function cancelTradePost(db: DB, postId: string): DB {
  const user = requireUser(db);
  const post = db.posts.find((p) => p.id === postId);
  if (!post || post.authorId !== user.id) throw new EngineError("내 게시글만 취소할 수 있어요.");
  if (post.status === "completed") throw new EngineError("이미 완료된 교환이에요.");
  const active = db.requests.filter((r) => r.postId === postId && (r.status === "pending" || r.status === "in_progress"));
  let next: DB = {
    ...db,
    posts: db.posts.map((p) => (p.id === postId ? { ...p, status: "cancelled" } : p)),
    requests: db.requests.map((r) => (active.some((a) => a.id === r.id) ? { ...r, status: "cancelled", updatedAt: Date.now() } : r)),
    items: db.items.map((i) =>
      i.id === post.itemId || active.some((a) => a.offerItemId === i.id) ? { ...i, tradeLock: null } : i),
  };
  for (const r of active) next = notify(next, r.requesterId, { kind: "trade", title: "교환 게시글이 취소되었어요", body: post.title, href: `/market/${post.id}` });
  return next;
}

/** 교환 신청 — 신청 상품은 잠기지만 소유권은 그대로 */
function insertRequest(db: DB, post: TradePost, requesterId: string, offerItem: CollectionItem, message: string, now: number) {
  const req: TradeRequest = {
    id: uid("req"), postId: post.id, requesterId, offerItemId: offerItem.id, offerProductId: offerItem.productId,
    offerGrade: offerItem.grade, message: message.trim(), status: "pending", confirmedByAuthor: false,
    confirmedByRequester: false, createdAt: now, updatedAt: now,
  };
  return {
    ...db,
    requests: [req, ...db.requests],
    posts: db.posts.map((p) => (p.id === post.id ? { ...p, status: "pending" as const } : p)),
    items: db.items.map((i) => (i.id === offerItem.id ? { ...i, tradeLock: req.id } : i)),
  };
}

export function requestTrade(db: DB, postId: string, offerItemId: string, message: string, now = Date.now()): DB {
  const user = requireUser(db);
  const post = db.posts.find((p) => p.id === postId);
  if (!post) throw new EngineError("게시글을 찾을 수 없어요.");
  if (post.authorId === user.id) throw new EngineError("내 게시글에는 신청할 수 없어요.");
  if (post.status !== "open" && post.status !== "pending") throw new EngineError("지금은 신청할 수 없는 게시글이에요.");
  if (db.requests.some((r) => r.postId === postId && r.requesterId === user.id && (r.status === "pending" || r.status === "in_progress")))
    throw new EngineError("이미 신청한 게시글이에요.");
  const item = db.items.find((i) => i.id === offerItemId);
  if (!item || item.ownerId !== user.id) throw new EngineError("내가 소유한 상품만 제안할 수 있어요.");
  if (!canTrade(item)) throw new EngineError("배송 신청 또는 교환 중인 상품은 제안할 수 없어요.");
  let next = insertRequest(db, post, user.id, item, message, now);
  next = notify(next, user.id, { kind: "trade", title: "교환을 신청했어요", body: `'${post.title}' 게시글 작성자의 수락을 기다리고 있어요.`, href: `/market/${post.id}` }, now);
  next = notify(next, post.authorId, { kind: "trade", title: "새 교환 신청이 도착했어요", body: post.title, href: `/market/${post.id}` }, now);
  return next;
}

/** 게시글 작성자의 수락/거절 */
export function respondTrade(db: DB, requestId: string, accept: boolean, actorId?: string, now = Date.now()): DB {
  const req = db.requests.find((r) => r.id === requestId);
  if (!req) throw new EngineError("신청을 찾을 수 없어요.");
  const post = db.posts.find((p) => p.id === req.postId)!;
  const actor = actorId ?? requireUser(db).id;
  if (actor !== post.authorId) throw new EngineError("게시글 작성자만 응답할 수 있어요.");
  if (req.status !== "pending") throw new EngineError("이미 처리된 신청이에요.");
  let next: DB;
  if (accept) {
    // 수락 시 같은 게시글의 다른 신청은 자동 거절
    const others = db.requests.filter((r) => r.postId === post.id && r.id !== req.id && r.status === "pending");
    next = {
      ...db,
      requests: db.requests.map((r) =>
        r.id === req.id ? { ...r, status: "in_progress", updatedAt: now } : others.some((o) => o.id === r.id) ? { ...r, status: "rejected", updatedAt: now } : r),
      posts: db.posts.map((p) => (p.id === post.id ? { ...p, status: "in_progress" } : p)),
      items: db.items.map((i) => (others.some((o) => o.offerItemId === i.id) ? { ...i, tradeLock: null } : i)),
    };
    next = notify(next, req.requesterId, { kind: "trade", title: "교환 신청이 수락되었어요", body: "교환 내용을 확인하고 최종 확정해 주세요.", href: `/market/${post.id}` }, now);
    for (const o of others) next = notify(next, o.requesterId, { kind: "trade", title: "교환 신청이 거절되었어요", body: post.title, href: `/market/${post.id}` }, now);
  } else {
    const stillPending = db.requests.some((r) => r.postId === post.id && r.id !== req.id && r.status === "pending");
    next = {
      ...db,
      requests: db.requests.map((r) => (r.id === req.id ? { ...r, status: "rejected", updatedAt: now } : r)),
      posts: db.posts.map((p) => (p.id === post.id ? { ...p, status: stillPending ? "pending" : "open" } : p)),
      items: db.items.map((i) => (i.id === req.offerItemId ? { ...i, tradeLock: null } : i)),
    };
    next = notify(next, req.requesterId, { kind: "trade", title: "교환 신청이 거절되었어요", body: post.title, href: `/market/${post.id}` }, now);
  }
  return next;
}

export function cancelTradeRequest(db: DB, requestId: string): DB {
  const user = requireUser(db);
  const req = db.requests.find((r) => r.id === requestId);
  if (!req || req.requesterId !== user.id) throw new EngineError("내 신청만 취소할 수 있어요.");
  if (req.status !== "pending" && req.status !== "in_progress") throw new EngineError("취소할 수 없는 상태예요.");
  const post = db.posts.find((p) => p.id === req.postId)!;
  const stillPending = db.requests.some((r) => r.postId === post.id && r.id !== req.id && r.status === "pending");
  let next: DB = {
    ...db,
    requests: db.requests.map((r) => (r.id === req.id ? { ...r, status: "cancelled", updatedAt: Date.now() } : r)),
    posts: db.posts.map((p) => (p.id === post.id && p.status !== "cancelled" ? { ...p, status: stillPending ? "pending" : "open" } : p)),
    items: db.items.map((i) => (i.id === req.offerItemId ? { ...i, tradeLock: null } : i)),
  };
  next = notify(next, post.authorId, { kind: "trade", title: "교환 신청이 취소되었어요", body: post.title, href: `/market/${post.id}` });
  return next;
}

/** 양측 최종 확인 — 둘 다 확인해야 소유권이 이동한다 */
export function confirmTrade(db: DB, requestId: string, actorId?: string, now = Date.now()): DB {
  const req = db.requests.find((r) => r.id === requestId);
  if (!req) throw new EngineError("신청을 찾을 수 없어요.");
  if (req.status !== "in_progress") throw new EngineError("진행 중인 교환만 확정할 수 있어요.");
  const post = db.posts.find((p) => p.id === req.postId)!;
  const actor = actorId ?? requireUser(db).id;
  const patch: Partial<TradeRequest> =
    actor === post.authorId ? { confirmedByAuthor: true } : actor === req.requesterId ? { confirmedByRequester: true } : {};
  if (!Object.keys(patch).length) throw new EngineError("교환 당사자만 확정할 수 있어요.");
  const updated = { ...req, ...patch, updatedAt: now };
  let next: DB = { ...db, requests: db.requests.map((r) => (r.id === req.id ? updated : r)) };
  if (updated.confirmedByAuthor && updated.confirmedByRequester) {
    // 소유권 이전 (교환 완료 시점에만)
    next = {
      ...next,
      requests: next.requests.map((r) => (r.id === req.id ? { ...r, status: "completed" } : r)),
      posts: next.posts.map((p) => (p.id === post.id ? { ...p, status: "completed" } : p)),
      items: next.items.map((i) => {
        if (i.id === post.itemId) return { ...i, ownerId: req.requesterId, tradeLock: null, acquiredAt: now, acquiredBy: "trade" };
        if (i.id === req.offerItemId) return { ...i, ownerId: post.authorId, tradeLock: null, acquiredAt: now, acquiredBy: "trade" };
        return i;
      }),
    };
    for (const id of [post.authorId, req.requesterId])
      next = notify(next, id, { kind: "trade", title: "교환이 완료되었어요", body: "받은 상품이 내 컬렉션에 추가되었어요.", href: "/collection" }, now);
  }
  return next;
}

// --- 데모 시뮬레이션: 가상 회원의 행동 (실서비스에서는 상대 사용자가 직접 수행) ---

export function simulateIncomingRequest(db: DB, postId: string, now = Date.now()): DB {
  const user = requireUser(db);
  const post = db.posts.find((p) => p.id === postId);
  if (!post || post.authorId !== user.id) throw new EngineError("내 게시글에서만 사용할 수 있어요.");
  if (post.status !== "open" && post.status !== "pending") throw new EngineError("신청을 받을 수 없는 상태예요.");
  const busy = new Set(db.requests.filter((r) => r.postId === postId && r.status === "pending").map((r) => r.requesterId));
  const member = db.members.find((m) => !busy.has(m.id));
  if (!member) throw new EngineError("모든 데모 회원이 이미 신청했어요.");
  const productId = post.wantProductIds[0] ?? db.machines.filter((m) => m.type === "gacha")[db.members.indexOf(member) % 5].lineup[0].productId;
  const machine = db.machines.find((m) => m.lineup.some((l) => l.productId === productId))!;
  const grade = machine.lineup.find((l) => l.productId === productId)!.grade;
  const item: CollectionItem = {
    id: uid("item"), ownerId: member.id, productId, grade, machineId: machine.id, acquiredAt: now - 86_400_000,
    acquiredBy: "draw", shipStatus: "none", shipmentId: null, tradeLock: null,
  };
  let next: DB = { ...db, items: [item, ...db.items] };
  next = insertRequest(next, post, member.id, item, "안녕하세요! 이 상품으로 교환 가능할까요?", now);
  next = notify(next, user.id, { kind: "trade", title: "새 교환 신청이 도착했어요 (데모)", body: `${member.nickname}님이 '${post.title}'에 교환을 신청했어요.`, href: `/market/${post.id}` }, now);
  return next;
}

// ---------------------------------------------------------------------------
// 배송 (DEMO — 택배 API 미연동)
// ---------------------------------------------------------------------------

export function shippingFee(count: number) {
  return count >= FREE_SHIPPING_COUNT ? 0 : SHIPPING_FEE;
}

export function requestShipping(
  db: DB,
  input: { itemIds: string[]; recipient: string; phone: string; zip: string; address1: string; address2: string; memo: string },
  now = Date.now(),
): { db: DB; shipment: Shipment } {
  const user = requireUser(db);
  if (!input.itemIds.length) throw new EngineError("배송받을 상품을 선택해 주세요.");
  const items = input.itemIds.map((id) => db.items.find((i) => i.id === id));
  if (items.some((i) => !i || i.ownerId !== user.id)) throw new EngineError("내가 소유한 상품만 배송받을 수 있어요.");
  if (items.some((i) => !canShip(i!))) throw new EngineError("이미 배송 신청했거나 교환 중인 상품이 포함되어 있어요.");
  if (!input.recipient.trim() || !/^01[0-9]-?\d{3,4}-?\d{4}$/.test(input.phone.trim()))
    throw new EngineError("수령인과 연락처를 정확히 입력해 주세요.");
  if (!/^\d{5}$/.test(input.zip.trim()) || !input.address1.trim()) throw new EngineError("우편번호(5자리)와 주소를 입력해 주세요.");
  const fee = shippingFee(items.length);
  const shipment: Shipment = {
    id: uid("ship"), userId: user.id, itemIds: input.itemIds, recipient: input.recipient.trim(), phone: input.phone.trim(),
    zip: input.zip.trim(), address1: input.address1.trim(), address2: input.address2.trim(), memo: input.memo.trim(),
    fee, status: "requested", trackingNo: null, history: [{ status: "requested", at: now }], createdAt: now,
  };
  let next: DB = fee > 0 ? addPoints(db, user.id, -fee, `배송비 (${items.length}개)`, "shipping", now) : db;
  next = {
    ...next,
    shipments: [shipment, ...next.shipments],
    items: next.items.map((i) => (input.itemIds.includes(i.id) ? { ...i, shipStatus: "requested", shipmentId: shipment.id } : i)),
  };
  next = notify(next, user.id, { kind: "shipping", title: "배송 신청이 완료되었어요", body: `상품 ${items.length}개 · 배송비 ${fee.toLocaleString()}P`, href: `/shipping?id=${shipment.id}` }, now);
  return { db: next, shipment };
}

const SHIP_FLOW: Exclude<ShipStatus, "none">[] = ["requested", "preparing", "ready", "shipping", "delivered"];

export const SHIP_LABEL: Record<ShipStatus, string> = {
  none: "배송 신청 전",
  requested: "배송 신청 완료",
  preparing: "상품 준비 중",
  ready: "배송 준비 완료",
  shipping: "배송 중",
  delivered: "배송 완료",
};

/** 데모: 물류 단계를 수동으로 한 단계 진행 (실서비스는 택배사 API 웹훅) */
export function advanceShipmentDemo(db: DB, shipmentId: string, now = Date.now()): DB {
  const user = requireUser(db);
  const s = db.shipments.find((x) => x.id === shipmentId);
  if (!s || s.userId !== user.id) throw new EngineError("배송 내역을 찾을 수 없어요.");
  const idx = SHIP_FLOW.indexOf(s.status);
  if (idx === SHIP_FLOW.length - 1) throw new EngineError("이미 배송이 완료되었어요.");
  const status = SHIP_FLOW[idx + 1];
  const trackingNo = s.trackingNo ?? (status === "ready" ? `DEMO-${now.toString().slice(-10)}` : null);
  let next: DB = {
    ...db,
    shipments: db.shipments.map((x) => (x.id === s.id ? { ...x, status, trackingNo, history: [...x.history, { status, at: now }] } : x)),
    items: db.items.map((i) => (s.itemIds.includes(i.id) ? { ...i, shipStatus: status } : i)),
  };
  if (user.notifySettings.shipping)
    next = notify(next, user.id, { kind: "shipping", title: `배송 상태: ${SHIP_LABEL[status]}`, body: trackingNo ? `운송장 ${trackingNo} (데모)` : "배송 상태가 변경되었어요.", href: `/shipping?id=${s.id}` }, now);
  return next;
}

// ---------------------------------------------------------------------------
// 알림
// ---------------------------------------------------------------------------

export function markNoticeRead(db: DB, id: string | "all"): DB {
  const user = requireUser(db);
  return { ...db, notices: db.notices.map((n) => (n.userId === user.id && (id === "all" || n.id === id) ? { ...n, read: true } : n)) };
}

export function deleteNotice(db: DB, id: string): DB {
  const user = requireUser(db);
  return { ...db, notices: db.notices.filter((n) => !(n.userId === user.id && n.id === id)) };
}
