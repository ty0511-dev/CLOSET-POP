import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

// 결제창에서 취소하거나 실패했을 때 돌아오는 곳
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const orderId = searchParams.get("order");
  const reason = searchParams.get("reason") === "fail" ? "fail" : "cancel";

  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !orderId) return NextResponse.redirect(new URL("/gacha", origin));

  const admin = supabaseAdmin();
  const { data: order } = await admin
    .from("orders")
    .update({ status: reason === "fail" ? "failed" : "cancelled" })
    .eq("id", orderId)
    .eq("user_id", user.id)
    .eq("status", "ready")
    .select("machine_id")
    .maybeSingle();
  const machineId = order?.machine_id ?? (await admin.from("orders").select("machine_id").eq("id", orderId).eq("user_id", user.id).maybeSingle()).data?.machine_id;
  if (!machineId) return NextResponse.redirect(new URL("/gacha", origin));
  const { data: mach } = await admin.from("machines").select("type").eq("id", machineId).maybeSingle();
  return NextResponse.redirect(new URL(`/${mach?.type === "kuji" ? "kuji" : "gacha"}/${machineId}?pay=${reason}`, origin));
}
