import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

// 결제창에서 취소하거나 실패해 돌아오는 곳 (failUrl) — 주문을 실패로 표시하고 상품 페이지로
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const orderId = searchParams.get("orderId") ?? searchParams.get("order");
  const code = searchParams.get("code") ?? "";
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !orderId) return NextResponse.redirect(new URL("/market", origin));
  const admin = supabaseAdmin();
  const { data: order } = await admin.from("market_orders").select("id, listing_id, status").eq("id", orderId).eq("buyer_id", user.id).maybeSingle();
  if (order?.status === "ready") await admin.from("market_orders").update({ status: "failed" }).eq("id", order.id);
  const pay = code === "PAY_PROCESS_CANCELED" || code === "USER_CANCEL" ? "canceled" : "fail";
  return NextResponse.redirect(new URL(order?.listing_id ? `/market/${order.listing_id}?pay=${pay}` : "/market", origin));
}
