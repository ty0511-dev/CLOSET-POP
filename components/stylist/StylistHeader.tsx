"use client";
// AI 스타일리스트 공통 머리말 + 탭 — 코디 추천·살까 말까·여행 코디·저장한 코디·직접 만들기를 한 줄에서 오간다
import Link from "next/link";
import { Bookmark, Luggage, MessagesSquare, Plus, Vote } from "lucide-react";
import { PageHead } from "@/components/ui";

export type StylistTab = "chat" | "buy" | "travel" | "saved" | "manual";

const TABS: { key: StylistTab; label: string; icon: typeof Plus; href: string }[] = [
  { key: "chat", label: "AI 코디 추천", icon: MessagesSquare, href: "/stylist" },
  { key: "buy", label: "살까 말까", icon: Vote, href: "/stylist/buy" },
  { key: "travel", label: "여행 코디", icon: Luggage, href: "/stylist/travel" },
  { key: "saved", label: "저장한 코디", icon: Bookmark, href: "/stylist?tab=saved" },
  { key: "manual", label: "직접 만들기", icon: Plus, href: "/stylist?tab=manual" },
];

const DESC: Record<StylistTab, string> = {
  chat: "상황·날씨만 말하면 내 옷장 속 옷으로 코디를 짜 드려요.",
  buy: "사려는 옷을 내 옷장과 비교해 보고, 고민되면 커뮤니티 투표에 물어보세요.",
  travel: "여행지 날씨에 맞춰 내 옷으로 날짜별 코디와 짐 목록을 만들어요.",
  saved: "AI가 추천했거나 직접 만든 코디를 모아 봐요.",
  manual: "내 옷을 골라 코디를 직접 만들어 저장해요.",
};

/** onTab이 있으면 같은 화면 안의 탭(코디 추천·저장·직접 만들기)은 페이지 이동 없이 바꾼다 */
export function StylistHeader({ active, savedCount, onTab }: { active: StylistTab; savedCount?: number; onTab?: (t: "chat" | "saved" | "manual") => void }) {
  return (
    <>
      <PageHead eyebrow="AI STYLIST" title="AI 스타일리스트" desc={DESC[active]} />
      <nav className="no-scrollbar -mx-4 mt-6 flex gap-1 overflow-x-auto px-4 md:mx-0 md:px-0" role="tablist" aria-label="AI 스타일리스트 메뉴">
        {TABS.map(({ key, label, icon: Icon, href }, i) => {
          const on = active === key;
          const cls = `inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors ${on ? "bg-ink text-white" : "text-sub hover:bg-mist hover:text-ink"}`;
          const inner = (
            <>
              <Icon size={16} /> {label}
              {key === "saved" && savedCount !== undefined && <span className={on ? "text-white/60" : "text-mute"}>{savedCount}</span>}
            </>
          );
          const local = onTab && (key === "chat" || key === "saved" || key === "manual");
          return (
            <span key={key} className="flex shrink-0 items-center">
              {i === 3 && <span className="mx-2 h-5 w-px bg-line" aria-hidden />}
              {local ? (
                <button type="button" role="tab" aria-selected={on} onClick={() => onTab(key)} className={cls}>{inner}</button>
              ) : (
                <Link href={href} role="tab" aria-selected={on} className={cls}>{inner}</Link>
              )}
            </span>
          );
        })}
      </nav>
    </>
  );
}
