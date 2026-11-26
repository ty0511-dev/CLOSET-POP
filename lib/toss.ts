import "server-only";
// 토스페이먼츠 결제 승인·취소 (서버 전용). 테스트 키(test_ck / test_sk)를 쓰면 실제 돈이 나가지 않는다.

const API = "https://api.tosspayments.com/v1/payments";

export const isTossConfigured = () => Boolean(process.env.TOSS_SECRET_KEY && process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY);

const auth = () => `Basic ${Buffer.from(`${process.env.TOSS_SECRET_KEY}:`).toString("base64")}`;

type TossPayment = { paymentKey: string; orderId: string; status: string; totalAmount: number; method?: string; approvedAt?: string };
type TossResult = { ok: true; data: TossPayment } | { ok: false; code: string; message: string };

async function call(url: string, body: Record<string, unknown>, idempotencyKey: string): Promise<TossResult> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { Authorization: auth(), "Content-Type": "application/json", "Idempotency-Key": idempotencyKey.slice(0, 300) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
    const j = (await res.json().catch(() => ({}))) as TossPayment & { code?: string; message?: string };
    if (!res.ok) return { ok: false, code: j.code ?? String(res.status), message: j.message ?? "결제 서버 오류" };
    return { ok: true, data: j };
  } catch {
    return { ok: false, code: "NETWORK", message: "결제 서버에 연결하지 못했어요." };
  }
}

/** 결제 승인 — 결제창 인증 후 10분 안에 호출해야 한다 */
export const tossConfirm = (p: { paymentKey: string; orderId: string; amount: number }) => call(`${API}/confirm`, p, `confirm-${p.orderId}`);

/** 전액 취소 */
export const tossCancel = (paymentKey: string, cancelReason: string) => call(`${API}/${encodeURIComponent(paymentKey)}/cancel`, { cancelReason }, `cancel-${paymentKey}`);
