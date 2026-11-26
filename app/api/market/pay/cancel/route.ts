import { NextResponse, type NextRequest } from "next/server";
import { tossCancel } from "@/lib/toss";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

// 결제 취소(환불) — 구매자·판매자 누구나. 판매글은 결제 전 상태로 돌아간다
export async function POST(request: NextRequest) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  const { orderId } = (await request.json().catch(() => ({}))) as { orderId?: string };
  if (!orderId) return NextResponse.json({ error: "주문을 찾을 수 없어요." }, { status: 400 });

  const admin = supabaseAdmin();
  const { data: order } = await admin.from("market_orders").select("*").eq("id", orderId).maybeSingle();
  if (!order || (order.buyer_id !== user.id && order.seller_id !== user.id)) return NextResponse.json({ error: "주문을 찾을 수 없어요." }, { status: 404 });
  if (order.status !== "paid" || !order.payment_key) return NextResponse.json({ error: "취소할 수 있는 결제가 아니에요." }, { status: 409 });

  const r = await tossCancel(order.payment_key, order.buyer_id === user.id ? "구매자 요청" : "판매자 요청");
  if (!r.ok && r.code !== "ALREADY_CANCELED_PAYMENT") return NextResponse.json({ error: `결제를 취소하지 못했어요. (${r.message})` }, { status: 502 });

  await admin.from("market_orders").update({ status: "cancelled", cancelled_at: new Date().toISOString() }).eq("id", order.id).eq("status", "paid");
  if (order.listing_id) {
    await admin.from("listings").update({ status: order.prev_status === "reserved" ? "reserved" : "selling" }).eq("id", order.listing_id).eq("buyer_id", order.buyer_id);
    const { data: chat } = await admin.from("chats").select("id").eq("listing_id", order.listing_id).eq("buyer_id", order.buyer_id).maybeSingle();
    if (chat) await admin.from("chat_messages").insert({ chat_id: chat.id, sender_id: user.id, body: "[결제 취소] 결제가 취소되어 환불됐어요." });
  }
  return NextResponse.json({ ok: true });
}
