// 쿠지 공통 조각: 데모 서비스 안내 · 등급 배지
import { Info } from "lucide-react";
import { GRADE_STYLE } from "@/lib/kuji";

export function DemoNotice() {
  return (
    <p className="flex items-start gap-2 rounded-2xl bg-ivory px-4 py-3 text-[13px] leading-relaxed text-ink/75">
      <Info size={16} className="mt-0.5 shrink-0 text-butter-deep" />
      <span>
        CAPSULE POP은 대학교 캡스톤 디자인용 <b>데모 서비스</b>예요. 쿠지는 디지털 체험용 추첨이며, 카카오페이 <b>테스트 결제</b>로 진행되어
        <b> 실제 금액이 청구되지 않아요.</b> 실물 경품 배송이나 현금 교환은 제공하지 않아요.
      </span>
    </p>
  );
}

export function GradeChip({ grade, className = "" }: { grade: string; className?: string }) {
  const s = GRADE_STYLE[grade] ?? { label: grade, chip: "bg-ivory text-ink" };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-display text-[12px] font-bold ${s.chip} ${className}`}>{s.label}</span>;
}
