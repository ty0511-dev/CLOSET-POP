// lib/catalog.ts → supabase/seed.sql 생성 (재고의 단일 출처를 카탈로그로 유지)
// 실행: node scripts/gen-seed.ts
import { writeFileSync } from "node:fs";
import { buildMachines } from "../lib/catalog.ts";

const now = Date.now();
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const machines = buildMachines(now);

const lines = [
  "-- 자동 생성 파일: node scripts/gen-seed.ts",
  "-- 이미 있는 상품·재고는 건드리지 않는다 (on conflict do nothing).",
  "insert into public.machines (id, type, name, price, open_at) values",
  machines
    .map((m) => `  (${q(m.id)}, ${q(m.type)}, ${q(m.name)}, ${m.price}, now() + interval '${Math.round((m.openAt - now) / 60000)} minutes')`)
    .join(",\n") + "\non conflict (id) do nothing;",
  "",
  "insert into public.machine_slots (machine_id, product_id, grade, initial_stock, stock) values",
  machines
    .flatMap((m) => m.lineup.map((l) => `  (${q(m.id)}, ${q(l.productId)}, ${q(l.grade)}, ${l.initialStock}, ${l.stock})`))
    .join(",\n") + "\non conflict (machine_id, product_id) do nothing;",
  "",
];

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), lines.join("\n"));
console.log(`seed.sql: ${machines.length} machines`);
