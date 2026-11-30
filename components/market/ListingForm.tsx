"use client";
// 판매글 등록·수정 — 옷장의 옷을 고르면 사진·이름·종류를 그대로 불러온다
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, ImagePlus, Shirt, Sparkles } from "lucide-react";
import { fetchClothes, removeImage, uploadImage } from "@/lib/closet";
import { CATEGORIES, colorLabel, publicImageUrl, type Category, type Cloth } from "@/lib/closet-meta";
import { createListing, updateListing, type ListingInput } from "@/lib/market";
import { CONDITIONS, MAX_PRICE, won, type Listing } from "@/lib/market-meta";
import { toast } from "@/lib/toast";
import { fetchWearLogs } from "@/lib/wear";
import { useSession } from "@/lib/session";
import { useIsAdmin } from "@/lib/support";
import { Banner, Button, Chip, Container, Empty, Field, LinkButton, Spinner, inputClass } from "@/components/ui";
import { ClothImage } from "@/components/closet/ClothBits";

const EMPTY: ListingInput = { title: "", price: 0, condition: "good", size: "", category: "top", description: "" };

function draftFromCloth(c: Cloth): ListingInput {
  const info = [c.colors.length ? `색상: ${c.colors.map(colorLabel).join(", ")}` : "", c.material ? `소재: ${c.material}` : "", c.brand ? `브랜드: ${c.brand}` : ""].filter(Boolean).join("\n");
  return { ...EMPTY, title: [c.brand, c.name].filter(Boolean).join(" ").slice(0, 40), category: c.category, description: info };
}

export function NewListing({ clothId, aiReady = false, presetPrice = null }: { clothId: string | null; aiReady?: boolean; presetPrice?: number | null }) {
  const router = useRouter();
  const session = useSession();
  const admin = useIsAdmin(session.user?.id ?? null);
  const [clothes, setClothes] = useState<Cloth[] | null>(null);
  const [wear, setWear] = useState<Map<string, number>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"closet" | "photo">("closet");
  const [cloth, setCloth] = useState<Cloth | null>(null);
  const [draft, setDraft] = useState<ListingInput>(EMPTY);

  useEffect(() => {
    Promise.all([fetchClothes(), fetchWearLogs()]).then(([c, w]) => {
      if (!c.ok) return setError(c.error);
      setClothes(c.value);
      const m = new Map<string, number>();
      if (w.ok) w.value.forEach((l) => m.set(l.cloth_id, (m.get(l.cloth_id) ?? 0) + 1));
      setWear(m);
      const pre = clothId ? c.value.find((x) => x.id === clothId) : null;
      if (pre && pre.sale_status === "none") {
        setCloth(pre);
        setDraft(draftFromCloth(pre));
      } else if (pre) setError("이 옷은 이미 중고마켓에 올라가 있어요.");
    });
  }, [clothId]);

  // 판매 안 한 옷만, 안 입은 옷 → 적게 입은 옷 순
  const candidates = useMemo(
    () => (clothes ?? []).filter((c) => c.sale_status === "none").sort((a, b) => (wear.get(a.id) ?? 0) - (wear.get(b.id) ?? 0) || a.created_at.localeCompare(b.created_at)),
    [clothes, wear],
  );

  if (admin) return <Empty icon={<Shirt size={22} />} title="운영자 계정은 판매글을 올리지 않아요" desc="판매·구매는 회원 기능이에요. 거래 현황은 관리자 콘솔에서 볼 수 있어요." action={<LinkButton href="/admin/trades">거래 내역 보기</LinkButton>} />;

  return (
    <Container className="pt-8 md:pt-12">
      <Link href="/market" className="inline-flex items-center gap-1.5 text-sm text-sub hover:text-ink"><ArrowLeft size={16} /> 중고마켓</Link>
      <h1 className="mt-4 text-[28px] font-bold tracking-tight">판매하기</h1>
      <p className="mt-1.5 text-sm text-sub">옷장에 등록한 옷을 고르면 사진과 정보를 그대로 불러와요.</p>

      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {!clothes && !error && <Spinner />}

      {clothes && (
        <>
          <div className="mt-6 flex gap-2">
            <Chip active={mode === "closet"} onClick={() => setMode("closet")}><Shirt size={14} className="mr-1 inline" /> 내 옷장에서 고르기</Chip>
            <Chip active={mode === "photo"} onClick={() => { setMode("photo"); setCloth(null); setDraft(EMPTY); }}><ImagePlus size={14} className="mr-1 inline" /> 사진 직접 올리기</Chip>
          </div>

          {mode === "closet" && !cloth && (
            candidates.length === 0 ? (
              <Empty
                icon={<Shirt size={22} />}
                title={clothes.length ? "판매할 수 있는 옷이 없어요" : "옷장이 비어 있어요"}
                desc={clothes.length ? "옷장의 옷이 모두 이미 마켓에 올라가 있어요. 사진을 직접 올려 판매할 수도 있어요." : "옷장에 옷을 등록하거나, 사진을 직접 올려 판매하세요."}
                action={<LinkButton href="/closet/new" variant="line">옷 등록하기</LinkButton>}
              />
            ) : (
              <>
                <p className="mt-6 text-sm text-sub">안 입은 옷부터 보여 드려요.</p>
                <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                  {candidates.map((c) => {
                    const n = wear.get(c.id) ?? 0;
                    return (
                      <li key={c.id}>
                        <button type="button" onClick={() => { setCloth(c); setDraft(draftFromCloth(c)); }} className="block w-full text-left">
                          <div className="relative">
                            <ClothImage path={c.image_path} alt={c.name} className="rounded-xl" />
                            <span className={`absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${n ? "bg-white/90" : "bg-ink text-white"}`}>{n ? `${n}회 착용` : "안 입음"}</span>
                          </div>
                          <p className="mt-1.5 truncate text-xs font-bold">{c.name}</p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )
          )}

          {(mode === "photo" || cloth) && (
            <ListingFields
              key={cloth?.id ?? "photo"}
              initial={draft}
              cloth={cloth}
              wearCount={cloth ? wear.get(cloth.id) ?? 0 : null}
              initialImage={null}
              aiReady={aiReady}
              presetPrice={cloth && cloth.id === clothId ? presetPrice : null}
              onChangeCloth={cloth ? () => setCloth(null) : undefined}
              submitLabel="판매글 올리기"
              onCancel={() => router.push("/market")}
              onSubmit={async (input, uploaded) => {
                const r = await createListing({ ...input, cloth, uploadedPath: uploaded });
                if (r.ok) {
                  toast("판매글을 올렸어요");
                  router.push(`/market/${r.value}`);
                }
                return r;
              }}
            />
          )}
        </>
      )}
    </Container>
  );
}

export function EditListing({ listing, onDone }: { listing: Listing; onDone: (updated: Listing | null) => void }) {
  return (
    <Container className="pt-8 md:pt-12">
      <h1 className="text-[28px] font-bold tracking-tight">판매글 수정</h1>
      <ListingFields
        initial={{ title: listing.title, price: listing.price, condition: listing.condition, size: listing.size, category: listing.category, description: listing.description }}
        cloth={null}
        wearCount={null}
        initialImage={listing.image_path}
        submitLabel="저장"
        onCancel={() => onDone(null)}
        onSubmit={async (input, uploaded) => {
          const image = uploaded ?? listing.image_path;
          const r = await updateListing(listing.id, { ...input, image_path: image });
          if (r.ok) {
            if (uploaded) removeImage("community", listing.image_path);
            toast("수정했어요");
            onDone({ ...listing, ...input, image_path: image });
          }
          return r;
        }}
      />
    </Container>
  );
}

type FieldsProps = {
  initial: ListingInput;
  cloth: Cloth | null;
  wearCount: number | null;
  initialImage: string | null; // 수정 시 현재 사진 (community)
  aiReady?: boolean; // 새 판매글에서만 AI 추천 사용
  presetPrice?: number | null; // 옷장 분석에서 정한 예상 판매 금액 (미리 채우기만)
  onChangeCloth?: () => void;
  submitLabel: string;
  onCancel: () => void;
  onSubmit: (input: ListingInput, uploadedPath: string | null) => Promise<{ ok: boolean; error?: string }>;
};

type Suggestion = { priceLow: number; priceHigh: number; price: number; priceReason: string; market: { count: number; avg: number } | null };

function ListingFields({ initial, cloth, wearCount, initialImage, aiReady = false, presetPrice = null, onChangeCloth, submitLabel, onCancel, onSubmit }: FieldsProps) {
  const [suggesting, setSuggesting] = useState(false);
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [d, setD] = useState<ListingInput>(initial);
  // 수정할 때는 기존 가격, 옷장 분석에서 넘어오면 회원이 정한 예상 판매 금액
  const [priceText, setPriceText] = useState(initialImage ? String(initial.price) : presetPrice !== null ? String(presetPrice) : "");
  const [uploaded, setUploaded] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof ListingInput>(k: K, v: ListingInput[K]) => setD((p) => ({ ...p, [k]: v }));

  const preview = uploaded
    ? publicImageUrl("community", uploaded)
    : initialImage
      ? publicImageUrl("community", initialImage)
      : cloth?.image_path
        ? publicImageUrl("closet", cloth.image_path)
        : null;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    const r = await uploadImage("community", file);
    setUploading(false);
    if (!r.ok) return toast(r.error, "error");
    if (uploaded) removeImage("community", uploaded);
    setUploaded(r.value);
  };

  /** AI 판매글 추천 — 제목·설명을 채우고 추천 가격을 넣는다 (모두 고칠 수 있음) */
  const suggest = async () => {
    if (!cloth && !uploaded) return toast("상품 사진을 먼저 올려 주세요.", "error");
    if ((d.title.trim() && d.title !== initial.title) || (d.description.trim() && d.description !== initial.description)) {
      if (!confirm("직접 쓴 제목·설명을 AI 추천으로 바꿀까요?")) return;
    }
    setSuggesting(true);
    const res = await fetch("/api/market/suggest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ clothId: cloth?.id, imagePath: uploaded, title: d.title, category: d.category, condition: d.condition, size: d.size }),
    }).catch(() => null);
    const j = res ? await res.json().catch(() => ({})) : {};
    setSuggesting(false);
    if (!res?.ok) return toast(j.error ?? "AI 추천에 실패했어요. 잠시 후 다시 시도해 주세요.", "error");
    setD((p) => ({ ...p, title: j.title || p.title, description: j.description || p.description }));
    setPriceText(String(j.price));
    setSuggestion({ priceLow: j.priceLow, priceHigh: j.priceHigh, price: j.price, priceReason: j.priceReason, market: j.market ?? null });
    toast("AI가 판매글을 채웠어요. 확인하고 고쳐 주세요");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(priceText.replace(/[^0-9]/g, ""));
    if (!d.title.trim()) return setError("상품명을 입력해 주세요.");
    if (priceText.trim() === "" || !Number.isFinite(price)) return setError("판매 가격을 입력해 주세요. (나눔은 0)");
    if (price > MAX_PRICE) return setError(`가격은 ${MAX_PRICE.toLocaleString()}원까지 입력할 수 있어요.`);
    if (!preview) return setError("상품 사진을 올려 주세요.");
    setError(null);
    setSaving(true);
    const r = await onSubmit({ ...d, price }, uploaded);
    setSaving(false);
    if (!r.ok) setError(r.error ?? "저장하지 못했어요.");
  };

  const price = Number(priceText.replace(/[^0-9]/g, ""));

  return (
    <form onSubmit={submit} className="mt-8 grid gap-10 lg:grid-cols-[400px_1fr]">
      <div>
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-mist">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지
            <img src={preview} alt="상품 사진" className="h-full w-full object-cover" />
          ) : (
            <button type="button" onClick={() => fileRef.current?.click()} className="absolute inset-0 grid place-items-center text-sm text-sub">
              <span className="flex flex-col items-center gap-2"><ImagePlus size={28} /> 상품 사진 올리기</span>
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" busy={uploading} onClick={() => fileRef.current?.click()}>
            {!uploading && <ImagePlus size={14} />} {preview ? "다른 사진으로 바꾸기" : "사진 올리기"}
          </Button>
          {onChangeCloth && <Button size="sm" variant="ghost" onClick={onChangeCloth}>다른 옷 고르기</Button>}
        </div>
        {cloth && (
          <p className="mt-3 rounded-xl bg-mist px-4 py-3 text-sm">
            <Check size={14} className="mr-1 inline" /> 옷장의 <b>{cloth.name}</b>과(와) 연결돼요. 판매 상태가 옷장에도 표시되고, 판매 완료되면 코디 추천에서 빠져요.
            {wearCount !== null && <span className="mt-1 block text-xs text-sub">지금까지 {wearCount}회 입었어요.</span>}
          </p>
        )}
      </div>

      <div className="space-y-6">
        {aiReady && (
          <div className="rounded-2xl bg-mist p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-sm font-bold"><Sparkles size={15} /> AI 판매글 추천</p>
                <p className="mt-0.5 text-xs text-sub">사진과 옷장 정보를 보고 제목·설명·예상 가격을 채워 드려요. <b>상품 상태</b>를 먼저 고르면 가격이 더 정확해요.</p>
              </div>
              <Button size="sm" busy={suggesting} disabled={uploading || (!cloth && !uploaded)} onClick={suggest}>
                {!suggesting && <Sparkles size={14} />} {suggestion ? "다시 추천받기" : "AI로 판매글 채우기"}
              </Button>
            </div>
            {suggestion && (
              <div className="mt-3 rounded-xl bg-white p-3 text-sm">
                <p>
                  예상 판매가 <b>{won(suggestion.priceLow)} ~ {won(suggestion.priceHigh)}</b> · 추천 <b>{won(suggestion.price)}</b>
                  <span className="ml-1 rounded-full bg-mist px-2 py-0.5 text-[11px] font-bold text-sub">AI 추정</span>
                </p>
                {suggestion.priceReason && <p className="mt-1 text-xs leading-relaxed text-sub">{suggestion.priceReason}</p>}
                {suggestion.market && <p className="mt-1 text-xs text-sub">CLOSET POP 마켓에서 같은 종류가 최근 {suggestion.market.count}건 평균 {won(suggestion.market.avg)}에 팔렸어요.</p>}
                <p className="mt-1 text-[11px] text-mute">AI가 추정한 값이라 실제 시세와 다를 수 있어요. 가격은 판매자가 최종으로 정해요.</p>
              </div>
            )}
          </div>
        )}
        <Field label="상품명" required value={d.title} maxLength={40} onChange={(e) => set("title", e.target.value)} placeholder="예: 유니클로 울 블렌드 코트" />
        <Field
          label="판매 가격 (원)"
          required
          inputMode="numeric"
          value={priceText}
          onChange={(e) => setPriceText(e.target.value.replace(/[^0-9]/g, "").slice(0, 8))}
          placeholder="예: 25000 (나눔은 0)"
          hint={priceText ? `${won(price)}${presetPrice !== null && price === presetPrice ? " · 옷장 분석에서 정한 예상 판매 금액" : ""}` : "가격은 판매자가 직접 정해요."}
        />
        <div>
          <p className="text-[13px] font-bold">상품 상태 *</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {CONDITIONS.map((c) => (
              <button key={c.key} type="button" aria-pressed={d.condition === c.key} onClick={() => set("condition", c.key)} className={`rounded-xl px-4 py-3 text-left ring-1 transition-colors ${d.condition === c.key ? "bg-ink text-white ring-ink" : "ring-line hover:ring-ink"}`}>
                <span className="block text-sm font-bold">{c.label}</span>
                <span className={`block text-xs ${d.condition === c.key ? "text-white/70" : "text-sub"}`}>{c.desc}</span>
              </button>
            ))}
          </div>
        </div>
        <Field label="사이즈" value={d.size} maxLength={20} onChange={(e) => set("size", e.target.value)} placeholder="예: M, 95, FREE, 260" />
        <div>
          <p className="text-[13px] font-bold">카테고리 *</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => <Chip key={c.key} active={d.category === c.key} onClick={() => set("category", c.key as Category)}>{c.label}</Chip>)}
          </div>
        </div>
        <label className="block">
          <span className="text-[13px] font-bold">설명</span>
          <textarea value={d.description} maxLength={1000} rows={6} onChange={(e) => set("description", e.target.value)} placeholder="구매 시기, 착용 횟수, 하자 여부, 거래 방법(직거래 장소·택배) 등을 적어 주세요." className={`${inputClass} mt-2 h-auto py-3 leading-relaxed`} />
          <span className="mt-1 block text-right text-xs text-mute">{d.description.length}/1000</span>
        </label>
        {error && <Banner tone="error">{error}</Banner>}
        <div className="flex gap-2">
          <Button type="submit" busy={saving}>{submitLabel}</Button>
          <Button variant="ghost" onClick={() => { if (uploaded) removeImage("community", uploaded); onCancel(); }}>취소</Button>
        </div>
        <p className="text-xs leading-relaxed text-mute">CLOSET POP은 거래 당사자가 아니에요. 결제·배송은 판매자와 구매자가 채팅으로 직접 정해요.</p>
      </div>
    </form>
  );
}
