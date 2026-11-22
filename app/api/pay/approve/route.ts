import { NextResponse, type NextRequest } from "next/server";
import { kakaoApprove, kakaoCancel } from "@/lib/kakaopay";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

// 카카오페이 결제창에서 승인 후 돌아오는 곳: 결제 승인 → 주문 paid → 서버 추첨 → 뽑기 화면
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const orderId = searchParams.get("order");
  const pgToken = searchParams.get("pg_token");
  const go = (path: string) => NextResponse.redirect(new URL(path, origin));

  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return go("/login");
  if (!orderId) return go("/gacha");

  const admin = supabaseAdmin();
  const { data: order } = await admin.from("orders").select("*").eq("id", orderId).eq("user_id", user.id).maybeSingle();
  if (!order) return go("/gacha");
  // 실패 시 돌아갈 상세 페이지 (가챠 / 쿠지)
  const { data: mach } = await admin.from("machines").select("type").eq("id", order.machine_id).maybeSingle();
  const fail = (reason: string) => go(`/${mach?.type === "kuji" ? "kuji" : "gacha"}/${order.machine_id}?pay=${reason}`);

  // 새로고침 등으로 다시 들어온 경우: 이미 만든 추첨 결과로 보낸다
  if (order.status === "paid") {
    const { data: draw } = await admin.from("draws").select("id").eq("order_id", order.id).maybeSingle();
    return draw ? go(`/draw/${draw.id}`) : fail("error");
  }
  if (order.status !== "ready" || !order.provider_tid || !pgToken) return fail("fail");

  const approved = await kakaoApprove({ tid: order.provider_tid, orderId: order.id, userId: user.id, pgToken });
  if (!approved.ok) {
    await admin.from("orders").update({ status: "failed" }).eq("id", order.id).eq("status", "ready");
    return fail("fail");
  }
  // status='ready' 조건으로 한 번만 paid로 바꾼다 (동시 요청 방지)
  const { data: paid } = await admin
    .from("orders")
    .update({ status: "paid", approved_at: new Date().toISOString() })
    .eq("id", order.id)
    .eq("status", "ready")
    .select("id");
  if (!paid?.length) {
    const { data: draw } = await admin.from("draws").select("id").eq("order_id", order.id).maybeSingle();
    return draw ? go(`/draw/${draw.id}`) : fail("error");
  }

  const { data: drawId, error } = await admin.rpc("perform_draw", { p_order_id: order.id });
  if (error || !drawId) {
    // 품절 등으로 추첨하지 못하면 결제를 취소한다
    await kakaoCancel({ tid: order.provider_tid, amount: order.amount });
    await admin.from("orders").update({ status: "cancelled" }).eq("id", order.id);
    return fail(error?.message.includes("OUT_OF_STOCK") ? "soldout" : error?.message.includes("MACHINE_CLOSED") ? "closed" : "error");
  }
  return go(`/draw/${drawId}`);
}
