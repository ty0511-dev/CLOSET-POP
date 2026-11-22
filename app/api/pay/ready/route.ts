import { NextResponse, type NextRequest } from "next/server";
import { isKakaoPayConfigured, kakaoReady } from "@/lib/kakaopay";
import { DEFAULT_MAX_DRAW } from "@/lib/machines";
import { KUJI_COUNTS, kujiStatus } from "@/lib/kuji";
import { fetchKuji } from "@/lib/kuji-server";
import { fetchMachine } from "@/lib/machines-server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

// 결제 준비: 로그인 확인 → 오픈·재고 확인 → 주문 생성 → 카카오페이 테스트 결제창 주소 반환
// 금액은 클라이언트가 보낸 값이 아니라 DB 가격으로 서버가 계산한다.
export async function POST(request: NextRequest) {
  if (!isKakaoPayConfigured) return NextResponse.json({ error: "결제 기능을 준비하고 있어요." }, { status: 503 });

  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });

  const { machineId, count } = (await request.json().catch(() => ({}))) as { machineId?: string; count?: number };
  if (!machineId || !Number.isInteger(count) || count! < 1) {
    return NextResponse.json({ error: "뽑기 횟수를 다시 선택해 주세요." }, { status: 400 });
  }
  const machine = await fetchMachine(machineId);
  if (!machine) return NextResponse.json({ error: "상품을 찾을 수 없어요." }, { status: 404 });
  if (machine.openAt > Date.now()) return NextResponse.json({ error: "아직 오픈 전이에요." }, { status: 409 });
  const left = machine.lineup.reduce((s, l) => s + l.stock, 0);
  if (left < count!) return NextResponse.json({ error: `남은 수량(${left}개)보다 많이 뽑을 수 없어요.` }, { status: 409 });
  const max = machine.maxDraw ?? DEFAULT_MAX_DRAW;
  if (count! > max) return NextResponse.json({ error: `한 번에 최대 ${max}회까지 뽑을 수 있어요.` }, { status: 400 });

  // 쿠지: 정해진 횟수(1·3·5·10회)만, 종료된 쿠지는 결제 불가
  if (machine.type === "kuji") {
    if (!(KUJI_COUNTS as readonly number[]).includes(count!)) return NextResponse.json({ error: "추첨 횟수는 1·3·5·10회 중에서 골라 주세요." }, { status: 400 });
    const kuji = await fetchKuji(machine.id);
    if (!kuji || kujiStatus(kuji) === "ended") return NextResponse.json({ error: "종료된 쿠지예요." }, { status: 409 });
  }

  const admin = supabaseAdmin();
  const amount = machine.price * count!;
  const { data: order, error } = await admin
    .from("orders")
    .insert({ user_id: user.id, machine_id: machine.id, draw_count: count, amount })
    .select("id")
    .single();
  if (error || !order) return NextResponse.json({ error: "주문을 만들지 못했어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });

  const origin = request.nextUrl.origin;
  const back = (reason: string) => `${origin}/api/pay/cancel?order=${order.id}&reason=${reason}`;
  const ready = await kakaoReady({
    orderId: order.id,
    userId: user.id,
    itemName: `${machine.name} ${count}회`,
    quantity: count!,
    total: amount,
    approvalUrl: `${origin}/api/pay/approve?order=${order.id}`,
    cancelUrl: back("cancel"),
    failUrl: back("fail"),
  });
  if (!ready.ok) {
    await admin.from("orders").update({ status: "failed" }).eq("id", order.id);
    return NextResponse.json({ error: ready.error }, { status: 502 });
  }
  await admin.from("orders").update({ provider_tid: ready.data.tid }).eq("id", order.id);

  const mobile = /Mobi|Android|iPhone/i.test(request.headers.get("user-agent") ?? "");
  return NextResponse.json({ redirectUrl: mobile ? ready.data.next_redirect_mobile_url : ready.data.next_redirect_pc_url });
}
