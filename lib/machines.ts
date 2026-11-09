// 가챠·쿠지 데이터 = 카탈로그(이름·이미지·설명) + Supabase(오픈 시각·재고).
// 재고와 오픈 시각은 서버(DB)가 기준이다. 결제·추첨도 DB 재고로 처리된다.
import { buildMachines } from "./catalog";
import type { Machine } from "./types";

export interface MachineRow {
  id: string;
  type: "gacha" | "kuji";
  name: string;
  price: number;
  open_at: string;
  machine_slots: { product_id: string; grade: string; initial_stock: number; stock: number }[];
}

export const MACHINE_SELECT = "id, type, name, price, open_at, machine_slots(product_id, grade, initial_stock, stock)";

/** DB 행을 카탈로그 정보와 합친다. 카탈로그에 없는 상품은 건너뛴다. */
export function mergeMachines(rows: MachineRow[], now = Date.now()): Machine[] {
  const catalog = new Map(buildMachines(now).map((m) => [m.id, m]));
  return rows.flatMap((r) => {
    const base = catalog.get(r.id);
    if (!base || base.type !== r.type) return [];
    const slots = new Map(r.machine_slots.map((s) => [s.product_id, s]));
    const lineup = base.lineup
      .filter((l) => slots.has(l.productId))
      .map((l) => ({ ...l, initialStock: slots.get(l.productId)!.initial_stock, stock: slots.get(l.productId)!.stock }));
    return [{ ...base, name: r.name, price: r.price, openAt: new Date(r.open_at).getTime(), lineup } as Machine];
  });
}

/** 추첨 가능한 횟수 (DB 제약: 1, 3, 5, 10회) */
export const DRAW_COUNTS = [1, 3, 5, 10] as const;
