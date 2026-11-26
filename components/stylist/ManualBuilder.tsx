"use client";
import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { CATEGORIES, type Cloth } from "@/lib/closet-meta";
import { saveOutfit } from "@/lib/outfits";
import { toast } from "@/lib/toast";
import { Banner, Button, Chip, Field } from "@/components/ui";
import { ClothImage } from "@/components/closet/ClothBits";
import { OutfitCard } from "./OutfitCard";

/** AI 없이 내 옷을 골라 코디를 만든다 */
export function ManualBuilder({ clothes, onSaved }: { clothes: Cloth[]; onSaved: () => void }) {
  const [cat, setCat] = useState<string>("all");
  const [picked, setPicked] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [occasion, setOccasion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const byId = useMemo(() => new Map(clothes.map((c) => [c.id, c])), [clothes]);
  const list = clothes.filter((c) => cat === "all" || c.category === cat);
  const items = picked.flatMap((id) => (byId.get(id) ? [byId.get(id)!] : []));

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {[{ key: "all", label: "전체" }, ...CATEGORIES].map((c) => (
            <Chip key={c.key} active={cat === c.key} onClick={() => setCat(c.key)}>{c.label}</Chip>
          ))}
        </div>
        <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-5">
          {list.map((c) => {
            const on = picked.includes(c.id);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPicked((p) => (on ? p.filter((x) => x !== c.id) : p.length >= 6 ? p : [...p, c.id]))}
                  className="relative block w-full text-left"
                >
                  <ClothImage path={c.image_path} alt={c.name} className={`rounded-2xl transition ${on ? "ring-[3px] ring-ink" : ""}`} />
                  {on && <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-ink text-white"><Check size={14} /></span>}
                  <span className="mt-1.5 block truncate text-xs">{c.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <p className="text-[13px] font-bold">미리보기 <span className="font-normal text-mute">{picked.length}/6</span></p>
        {items.length ? <OutfitCard title={title.trim() || "나의 코디"} occasion={occasion} items={items} /> : <div className="grid h-40 place-items-center rounded-3xl bg-mist text-sm text-sub">왼쪽에서 옷을 2~6개 골라 주세요</div>}
        <Field label="코디 이름" maxLength={40} placeholder="예: 월요일 출근룩" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Field label="상황" maxLength={60} placeholder="예: 출근, 데이트, 여행" value={occasion} onChange={(e) => setOccasion(e.target.value)} />
        {error && <Banner tone="error">{error}</Banner>}
        <Button
          className="w-full"
          busy={busy}
          disabled={picked.length < 2}
          onClick={async () => {
            setBusy(true);
            setError(null);
            const r = await saveOutfit({ title, occasion, note: "", source: "manual", itemIds: picked });
            setBusy(false);
            if (!r.ok) return setError(r.error);
            toast("코디를 저장했어요");
            setPicked([]);
            setTitle("");
            setOccasion("");
            onSaved();
          }}
        >
          코디 저장
        </Button>
      </div>
    </div>
  );
}
