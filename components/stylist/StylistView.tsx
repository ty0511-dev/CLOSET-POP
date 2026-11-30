"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Plus, Shirt } from "lucide-react";
import { fetchClothes } from "@/lib/closet";
import type { Cloth } from "@/lib/closet-meta";
import { fetchMyOutfits, type Outfit } from "@/lib/outfits";
import { Banner, Container, Empty, LinkButton, Spinner } from "@/components/ui";
import { ChatPanel } from "./ChatPanel";
import { ManualBuilder } from "./ManualBuilder";
import { SavedOutfits } from "./SavedOutfits";
import { StylistHeader } from "./StylistHeader";

type Tab = "chat" | "saved" | "manual";

export function StylistView({ aiReady }: { aiReady: boolean }) {
  const params = useSearchParams();
  const focusId = params.get("item");
  const initial = params.get("tab");
  const [tab, setTab] = useState<Tab>(initial === "saved" || initial === "manual" ? initial : "chat");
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
      <StylistHeader active={tab} savedCount={outfits?.length} onTab={(t) => {
          setTab(t);
          // 새로고침해도 같은 탭이 열리게 주소만 바꾼다 (페이지 이동 없음)
          window.history.replaceState(null, "", t === "chat" ? "/stylist" : `/stylist?tab=${t}`);
        }} />

      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {!clothes && !error && <Spinner />}

      {clothes && clothes.length < 2 && tab !== "saved" ? (
        <Empty
          icon={<Shirt size={24} />}
          title={clothes.length === 0 ? "자주 입는 옷 3~5벌만 등록해 보세요" : "옷을 조금만 더 등록해 주세요"}
          desc={`처음부터 다 등록할 필요 없어요. 자주 입는 상의·하의·신발 3~5벌만 있어도 AI 코디를 받을 수 있어요. (지금 ${clothes.length}벌)`}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <LinkButton href="/closet/new"><Plus size={18} /> 옷 등록하기</LinkButton>
              <LinkButton href="/demo" variant="line">예시 옷장으로 먼저 체험</LinkButton>
            </div>
          }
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
