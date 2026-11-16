// 이용 가이드 · FAQ 같은 글 중심 페이지에서 함께 쓰는 블록
import { Info } from "lucide-react";

/** 강조 안내 박스. tone="butter"는 핵심 안내, "ivory"는 보조 안내 */
export function Callout({ title, tone = "ivory", children }: { title?: string; tone?: "butter" | "ivory"; children: React.ReactNode }) {
  return (
    <div className={`flex gap-3 rounded-[20px] px-5 py-4 text-[14px] leading-relaxed ${tone === "butter" ? "bg-butter-soft" : "bg-ivory"}`}>
      <Info size={17} className="mt-0.5 shrink-0 text-butter-deep" aria-hidden />
      <div className="min-w-0 text-ink/80">
        {title && <p className="mb-1 font-bold text-ink">{title}</p>}
        {children}
      </div>
    </div>
  );
}

/** 번호가 붙은 단계 목록 */
export function Steps({ items }: { items: { title: string; body: React.ReactNode }[] }) {
  return (
    <ol className="grid gap-3 sm:grid-cols-2">
      {items.map((s, i) => (
        <li key={s.title} className="rounded-[20px] bg-white p-5 ring-1 ring-line">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-butter font-display text-sm font-semibold">{i + 1}</span>
          <p className="mt-3 text-[15px] font-bold text-ink">{s.title}</p>
          <div className="mt-1.5 text-[14px] leading-relaxed text-ink/70">{s.body}</div>
        </li>
      ))}
    </ol>
  );
}

/** 점 목록 (본문용) */
export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5">
          <span aria-hidden className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-butter-deep" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
