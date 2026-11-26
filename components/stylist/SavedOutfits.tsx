"use client";
import { Bookmark, Footprints, Trash2 } from "lucide-react";
import { useState } from "react";
import { deleteOutfit, type Outfit } from "@/lib/outfits";
import { toast } from "@/lib/toast";
import { logWear } from "@/lib/wear";
import { Button, Empty, Spinner } from "@/components/ui";
import { OutfitCard } from "./OutfitCard";

export function SavedOutfits({ outfits, onChange }: { outfits: Outfit[] | null; onChange: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  if (!outfits) return <Spinner />;
  if (outfits.length === 0) return <Empty icon={<Bookmark size={22} />} title="저장한 코디가 없어요" desc="AI 추천 코디를 저장하거나 직접 코디를 만들어 보세요." />;
  return (
    <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {outfits.map((o) => (
        <li key={o.id}>
          <OutfitCard
            title={o.title}
            occasion={[o.occasion, new Date(o.created_at).toLocaleDateString("ko-KR")].filter(Boolean).join(" · ")}
            note={o.note}
            items={o.items}
            ai={o.source === "ai"}
            linkItems
            footer={
              <>
              <Button
                size="sm"
                variant="line"
                busy={busy === `wear-${o.id}`}
                disabled={!o.items.length}
                onClick={async () => {
                  setBusy(`wear-${o.id}`);
                  const r = await logWear(o.items.map((i) => i.id), undefined, o.id);
                  setBusy(null);
                  if (!r.ok) return toast(r.error, "error");
                  toast(r.value ? `오늘 입은 옷 ${r.value}벌을 기록했어요` : "오늘 이미 기록한 옷들이에요");
                }}
              >
                {busy !== `wear-${o.id}` && <Footprints size={14} />} 오늘 입었어요
              </Button>
              <Button
                size="sm"
                variant="ghost"
                busy={busy === o.id}
                onClick={async () => {
                  if (!confirm(`'${o.title}' 코디를 삭제할까요? 옷장의 옷은 그대로 남아요.`)) return;
                  setBusy(o.id);
                  const r = await deleteOutfit(o.id);
                  setBusy(null);
                  if (!r.ok) return toast(r.error, "error");
                  toast("코디를 삭제했어요");
                  onChange();
                }}
              >
                {busy !== o.id && <Trash2 size={14} />} 삭제
              </Button>
              </>
            }
          />
        </li>
      ))}
    </ul>
  );
}
