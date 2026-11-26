"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Bookmark, Luggage, MessagesSquare, Plus, Shirt, Vote } from "lucide-react";
import { fetchClothes } from "@/lib/closet";
import type { Cloth } from "@/lib/closet-meta";
import { fetchMyOutfits, type Outfit } from "@/lib/outfits";
import { Banner, Container, Empty, LinkButton, PageHead, Spinner } from "@/components/ui";
import { ChatPanel } from "./ChatPanel";
import { ManualBuilder } from "./ManualBuilder";
import { SavedOutfits } from "./SavedOutfits";

type Tab = "chat" | "saved" | "manual";
const TABS: { key: Tab; label: string; icon: typeof Shirt }[] = [
  { key: "chat", label: "AI 코디 추천", icon: MessagesSquare },
  { key: "saved", label: "저장한 코디", icon: Bookmark },
  { key: "manual", label: "직접 만들기", icon: Plus },
];

export function StylistView({ aiReady }: { aiReady: boolean }) {
  const focusId = useSearchParams().get("item");
  const [tab, setTab] = useState<Tab>("chat");
  const [clothes, setClothes] = useState<Cloth[] | null>(null);
  const [outfits, setOutfits] = useState<Outfit[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reloadOutfits = () => fetchMyOutfits().then((r) => (r.ok ? setOutfits(r.value) : setError(r.error)));
  useEffect(() => {
    fetchClothes({ activeOnly: true }).then((r) => (r.ok ? setClothes(r.value) : setError(r.error)));
    fetchMyOutfits().then((r) => (r.ok ? setOutfits(r.value) : setError(r.error)));
  }, []);

  const byId = useMemo(() => new Map((clothes ?? []).map((c) => [c.id, c])), [clothes]);

  return (
    <Container className="pt-10 md:pt-14">
      <PageHead eyebrow="AI STYLIST" title="AI 스타일리스트" desc="내 옷장 속 옷으로 코디를 추천받고 저장해요." />

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 md:mx-0 md:px-0" role="tablist">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors ${tab === key ? "bg-ink text-white" : "text-sub hover:bg-mist hover:text-ink"}`}
            >
              <Icon size={16} /> {label}
              {key === "saved" && outfits && <span className={tab === key ? "text-white/60" : "text-mute"}>{outfits.length}</span>}
            </button>
          ))}
        </div>
        <div className="flex gap-2 text-[13px]">
          <Link href="/stylist/buy" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 ring-1 ring-line hover:ring-ink"><Vote size={15} /> 살까 말까</Link>
          <Link href="/stylist/travel" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 ring-1 ring-line hover:ring-ink"><Luggage size={15} /> 여행 코디</Link>
        </div>
      </div>

      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {!clothes && !error && <Spinner />}

      {clothes && clothes.length < 2 && tab !== "saved" ? (
        <Empty
          icon={<Shirt size={24} />}
          title={clothes.length === 0 ? "옷장이 비어 있어요" : "옷이 1벌 더 필요해요"}
          desc="코디를 만들려면 옷장에 옷이 2벌 이상 있어야 해요. 상의·하의·신발을 먼저 등록해 보세요."
          action={<LinkButton href="/closet/new"><Plus size={18} /> 옷 등록하기</LinkButton>}
        />
      ) : (
        clothes && (
          <div className="mt-6">
            {tab === "chat" && <ChatPanel aiReady={aiReady} byId={byId} focus={focusId ? byId.get(focusId) ?? null : null} onSaved={reloadOutfits} />}
            {tab === "saved" && <SavedOutfits outfits={outfits} onChange={reloadOutfits} />}
            {tab === "manual" && <ManualBuilder clothes={clothes} onSaved={() => { reloadOutfits(); setTab("saved"); }} />}
          </div>
        )
      )}
    </Container>
  );
}
