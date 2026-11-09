import "server-only";
// 카카오페이 온라인 단건 결제 (테스트 CID). 실제 금액은 청구되지 않는다.
const BASE = "https://open-api.kakaopay.com/online/v1/payment";
const CID = process.env.KAKAOPAY_CID || "TC0ONETIME";
const KEY = process.env.KAKAOPAY_SECRET_KEY ?? "";

export const isKakaoPayConfigured = Boolean(KEY);

type KakaoError = { error_code?: number; error_message?: string };

async function call<T>(path: string, body: Record<string, unknown>): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${BASE}/${path}`, {
      method: "POST",
      headers: { Authorization: `SECRET_KEY ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ cid: CID, ...body }),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => ({}))) as T & KakaoError;
    if (!res.ok) return { ok: false, error: json.error_message ?? `카카오페이 오류 (${res.status})` };
    return { ok: true, data: json };
  } catch {
    return { ok: false, error: "카카오페이에 연결하지 못했어요." };
  }
}

export function kakaoReady(input: {
  orderId: string; userId: string; itemName: string; quantity: number; total: number;
  approvalUrl: string; cancelUrl: string; failUrl: string;
}) {
  return call<{ tid: string; next_redirect_pc_url: string; next_redirect_mobile_url: string }>("ready", {
    partner_order_id: input.orderId,
    partner_user_id: input.userId,
    item_name: input.itemName,
    quantity: input.quantity,
    total_amount: input.total,
    tax_free_amount: 0,
    approval_url: input.approvalUrl,
    cancel_url: input.cancelUrl,
    fail_url: input.failUrl,
  });
}

export function kakaoApprove(input: { tid: string; orderId: string; userId: string; pgToken: string }) {
  return call<{ aid: string; amount: { total: number }; approved_at: string }>("approve", {
    tid: input.tid,
    partner_order_id: input.orderId,
    partner_user_id: input.userId,
    pg_token: input.pgToken,
  });
}

export function kakaoCancel(input: { tid: string; amount: number }) {
  return call<{ status: string }>("cancel", { tid: input.tid, cancel_amount: input.amount, cancel_tax_free_amount: 0 });
}
