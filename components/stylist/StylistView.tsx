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
