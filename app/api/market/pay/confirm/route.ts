import { NextResponse, type NextRequest } from "next/server";
import { tossCancel, tossConfirm } from "@/lib/toss";
import { won } from "@/lib/market-meta";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

// 토스 결제창 인증 성공 후 돌아오는 곳 (successUrl)
// 1) 주문·금액 확인 → 2) 판매글을 먼저 판매 완료로 잡고(동시 구매 방지) → 3) 결제 승인 → 실패하면 되돌림
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const paymentKey = searchParams.get("paymentKey");
  const orderId = searchParams.get("orderId");
  const amount = Number(searchParams.get("amount"));
  const go = (path: string) => NextResponse.redirect(new URL(path, origin));

  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return go("/login?next=/market");
  if (!paymentKey || !orderId) return go("/market");

  const admin = supabaseAdmin();
  const { data: order } = await admin.from("market_orders").select("*").eq("id", orderId).eq("buyer_id", user.id).maybeSingle();
  if (!order) return go("/market");
  const back = (pay: string) => go(order.listing_id ? `/market/${order.listing_id}?pay=${pay}` : "/market/me");
  if (order.status === "paid") return back("done"); // 새로고침으로 다시 들어온 경우
  if (order.status !== "ready" || !order.listing_id) return back("fail");
  if (amount !== order.amount) {
    await admin.from("market_orders").update({ status: "failed" }).eq("id", order.id);
    return back("fail");
  }

  const { data: l } = await admin.from("listings").select("id, status, chat_count").eq("id", order.listing_id).maybeSingle();
  if (!l || l.status === "sold") {
    await admin.from("market_orders").update({ status: "failed" }).eq("id", order.id);
    return back("sold");
  }

  // 구매자 대화방 (없으면 만든다 — 판매자와 거래 이야기를 이어갈 수 있게)
  const { data: chat } = await admin.from("chats").select("id").eq("listing_id", l.id).eq("buyer_id", user.id).maybeSingle();
  let chatId = (chat?.id as string | undefined) ?? null;
  if (!chatId) {
    const { data: made } = await admin.from("chats").insert({ listing_id: l.id, seller_id: order.seller_id, buyer_id: user.id }).select("id").single();
    chatId = (made?.id as string | undefined) ?? null;
    if (chatId) await admin.from("listings").update({ chat_count: l.chat_count + 1 }).eq("id", l.id);
  }

  // 판매글을 먼저 잡는다 — 이미 다른 사람이 샀다면 결제를 승인하지 않는다(돈이 나가지 않음)
  const { data: claimed } = await admin.from("listings").update({ status: "sold", buyer_id: user.id }).eq("id", l.id).neq("status", "sold").select("id");
  if (!claimed?.length) {
    await admin.from("market_orders").update({ status: "failed" }).eq("id", order.id);
    return back("sold");
  }

  const r = await tossConfirm({ paymentKey, orderId: order.id, amount: order.amount });
  if (!r.ok || r.data.status !== "DONE") {
    await admin.from("listings").update({ status: l.status }).eq("id", l.id);
    await admin.from("market_orders").update({ status: "failed", prev_status: l.status }).eq("id", order.id);
    return back("fail");
  }

  const { error } = await admin
    .from("market_orders")
    .update({ status: "paid", payment_key: paymentKey, method: r.data.method ?? null, prev_status: l.status, approved_at: r.data.approvedAt ?? new Date().toISOString() })
    .eq("id", order.id)
    .eq("status", "ready");
  if (error) {
    // 기록에 실패하면 결제를 취소하고 판매글을 되돌린다
    await tossCancel(paymentKey, "주문 기록 실패");
    await admin.from("listings").update({ status: l.status }).eq("id", l.id);
    return back("fail");
  }
  if (chatId) await admin.from("chat_messages").insert({ chat_id: chatId, sender_id: user.id, body: `[테스트 결제 완료] ${won(order.amount)}을 테스트 결제했어요 (실제 청구 없음). 거래 방법을 알려 주세요.` });
  return back("done");
}
