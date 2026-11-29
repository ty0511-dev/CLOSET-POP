// 닉네임 옆 작은 등급 배지 — 번 포인트가 없으면(등급 SQL 실행 전) 표시하지 않는다
import { Shield } from "lucide-react";
import { gradeOf } from "@/lib/grade";

const STYLE: Record<string, string> = {
  sprout: "bg-white text-sub ring-1 ring-line",
  rookie: "bg-mist text-ink ring-1 ring-line",
  styler: "bg-white text-ink ring-1 ring-ink",
  fashionista: "bg-ink text-white ring-1 ring-ink",
};

export function GradeBadge({ points, admin, className = "" }: { points?: number | null; admin?: boolean | null; className?: string }) {
  if (admin) {
    return (
      <span className={`inline-flex shrink-0 items-center gap-0.5 rounded-full bg-ink px-1.5 py-px text-[10px] font-bold text-white ${className}`} title="CLOSET POP 운영자">
        <Shield size={9} /> 운영자
      </span>
    );
  }
  if (points === undefined || points === null) return null;
  const g = gradeOf(points);
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-1.5 py-px text-[10px] font-bold ${STYLE[g.key]} ${className}`} title={`${g.label} 등급 · 누적 ${points.toLocaleString()}P`}>
      {g.label}
    </span>
  );
}
