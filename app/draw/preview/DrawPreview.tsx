"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { DrawMachine, MACHINE_THEMES, type MachineThemeId } from "@/components/shop/DrawMachine";
import { KujiShow } from "@/components/kuji/KujiShow";
import { buildMachines } from "@/lib/catalog";

// 연출 화면은 브라우저 저장소(오늘 하루 보지 않기)를 읽으므로 서버 렌더링 없이 띄운다
const DrawShow = dynamic(() => import("@/components/shop/DrawStage").then((m) => m.DrawShow), { ssr: false });
const machine = buildMachines(0).find((m) => m.type === "gacha")!;

export function DrawPreview({ count, theme }: { count: number; theme?: MachineThemeId }) {
  const results = Array.from({ length: count }, (_, i) => ({ idx: i, product_id: machine.lineup[i % machine.lineup.length].productId }));
  return <DrawShow machineId={machine.id} machine={machine} results={results} theme={theme} />;
}

/** 뽑기통 색 후보를 한 화면에 나란히 보여 준다. 누르면 그 색으로 연출을 해 볼 수 있다. */
export function ThemeCompare() {
  return (
    <div className="min-h-[calc(100dvh-4rem)] px-4 py-10" style={{ background: "radial-gradient(120% 80% at 50% 0%, #FFFDF7 0%, #FBF4E4 55%, #F3E9D2 100%)" }}>
      <h1 className="text-center text-2xl font-bold">뽑기통 색 후보</h1>
      <p className="mt-2 text-center text-sm text-sub">마음에 드는 색을 누르면 그 색으로 직접 돌려 볼 수 있어요.</p>
      <ul className="mx-auto mt-10 grid max-w-[1200px] grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-5">
        {(Object.keys(MACHINE_THEMES) as MachineThemeId[]).map((id) => (
          <li key={id}>
            <Link href={`/draw/preview?theme=${id}`} className="group flex flex-col items-center rounded-3xl p-4 transition-colors hover:bg-white/60">
              <DrawMachine phase="zoom" dropColor={0} onTurn={() => {}} theme={id} className="pointer-events-none h-[300px] w-auto" />
              <span className="mt-3 text-[15px] font-bold">{MACHINE_THEMES[id].label}</span>
              <span className="text-xs text-sub">?theme={id}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 쿠지 결과 연출 미리보기: n장 + (last=1이면) 라스트원상. 첫 장은 A상으로 고정해 특별 연출을 볼 수 있다 */
export function KujiPreview({ count, last }: { count: number; last: boolean }) {
  const kuji = buildMachines(0).find((m) => m.type === "kuji")!;
  const byGrade = (g: string) => kuji.lineup.find((l) => l.grade === g)!.productId;
  const order = ["A", "C", "E", "D", "B", "E", "D", "E", "C", "E"];
  const results = Array.from({ length: count }, (_, i) => ({ idx: i, grade: order[i % order.length], product_id: byGrade(order[i % order.length]) }));
  if (last && kuji.type === "kuji" && kuji.lastOne) results.push({ idx: count, grade: "LAST", product_id: kuji.lastOne.productId });
  return <KujiShow machineId={kuji.id} machine={kuji} results={results} />;
}
