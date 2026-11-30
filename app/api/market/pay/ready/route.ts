import { NextResponse, type NextRequest } from "next/server";
import { isTossConfigured } from "@/lib/toss";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

// 결제 준비: 로그인·상품 상태 확인 → 주문 생성 → 결제창에 넘길 값 반환
// 금액은 클라이언트가 보낸 값이 아니라 DB의 판매 가격으로 정한다.
export async function POST(request: NextRequest) {
  if (!isTossConfigured()) return NextResponse.json({ error: "결제 기능이 아직 연결되지 않았어요." }, { status: 503 });
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const { listingId } = (await request.json().catch(() => ({}))) as { listingId?: string };
  if (!listingId) return NextResponse.json({ error: "상품을 다시 선택해 주세요." }, { status: 400 });

  const admin = supabaseAdmin();
  const [{ data: profile }, { data: l }] = await Promise.all([
    admin.from("profiles").select("onboarded").eq("id", user.id).maybeSingle(),
    admin.from("listings").select("id, seller_id, title, price, status").eq("id", listingId).maybeSingle(),
  ]);
  if (!profile?.onboarded) return NextResponse.json({ error: "가입을 마친 뒤 구매할 수 있어요." }, { status: 403 });
  if (!l) return NextResponse.json({ error: "삭제된 상품이에요." }, { status: 404 });
  if (l.seller_id === user.id) return NextResponse.json({ error: "내 상품은 구매할 수 없어요." }, { status: 400 });
  if (l.status !== "selling") return NextResponse.json({ error: l.status === "sold" ? "이미 판매된 상품이에요." : "예약 중인 상품이라 지금은 구매할 수 없어요." }, { status: 409 });
  if (l.price <= 0) return NextResponse.json({ error: "나눔 상품은 채팅으로 받아 주세요." }, { status: 400 });

  const { data: order, error } = await admin
    .from("market_orders")
    .insert({ listing_id: l.id, buyer_id: user.id, seller_id: l.seller_id, title: l.title, amount: l.price })
    .select("id")
    .single();
  if (error || !order) return NextResponse.json({ error: "주문을 만들지 못했어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });

  return NextResponse.json({ orderId: order.id, amount: l.price, orderName: `[테스트 결제] ${l.title}`.slice(0, 100), customerKey: user.id, customerEmail: user.email ?? undefined });
}
