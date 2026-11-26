"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ImagePlus, Repeat2, Share2, Sparkles, Trash2, Vote, X } from "lucide-react";
import { analyzeBuy, deleteCheck, fetchChecks, shareCheck } from "@/lib/buy";
import { VERDICT, type BuyResult, type PurchaseCheck } from "@/lib/buy-meta";
import { fetchClothes, removeImage, uploadImage } from "@/lib/closet";
import { publicImageUrl, type Cloth } from "@/lib/closet-meta";
import { timeAgo } from "@/lib/community";
import { refreshPoints } from "@/lib/session";
import { toast } from "@/lib/toast";
import { Banner, Button, Container, Field, FieldNote, LinkButton, PageHead, Spinner, inputClass } from "@/components/ui";
import { ClothImage } from "@/components/closet/ClothBits";
import { OutfitCard } from "./OutfitCard";

export function BuyAssistant({ aiReady }: { aiReady: boolean }) {
  const [clothes, setClothes] = useState<Cloth[]>([]);
  const [checks, setChecks] = useState<PurchaseCheck[] | null>(null);
  const [current, setCurrent] = useState<PurchaseCheck | null>(null);
  const byId = useMemo(() => new Map(clothes.map((c) => [c.id, c])), [clothes]);

  const reload = () => fetchChecks().then((r) => setChecks(r.ok ? r.value : []));
  useEffect(() => {
    fetchClothes({ activeOnly: true }).then((r) => r.ok && setClothes(r.value));
    fetchChecks().then((r) => setChecks(r.ok ? r.value : []));
  }, []);

  return (
    <Container className="pt-8 md:pt-12">
      <Link href="/stylist" className="inline-flex items-center gap-1.5 text-sm text-sub hover:text-ink"><ArrowLeft size={16} /> AI 스타일리스트</Link>
      <div className="mt-4">
        <PageHead eyebrow="BUY OR NOT" title="살까 말까" desc="사려는 옷을 내 옷장과 비교해 보고, 고민되면 커뮤니티 투표에 물어보세요." />
      </div>

      {!aiReady && (
        <div className="mt-6">
          <Banner>
            <b>AI 연결 필요</b> · AI 분석은 운영자가 AI 키를 연결하면 켜져요. 지금은{" "}
            <Link href="/community/new?kind=vote" className="font-bold underline">커뮤니티 투표</Link>로 바로 물어볼 수 있어요.
          </Banner>
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[400px_1fr]">
        <BuyForm
          aiReady={aiReady}
          onDone={(c) => {
            setCurrent(c);
            reload();
          }}
        />
        <div>
          {current?.ai_result ? (
            <ResultPanel check={current} byId={byId} onShared={(id) => { setCurrent({ ...current, post_id: id }); reload(); }} />
          ) : (
            <div className="flex h-full min-h-60 flex-col items-center justify-center rounded-3xl bg-mist p-8 text-center text-sm text-sub">
              <Sparkles size={26} className="text-ink" />
              <p className="mt-3 font-bold text-ink">사진을 올리고 분석해 보세요</p>
              <p className="mt-1">옷장 {clothes.length}벌과 비교해서 어울리는 옷, 겹치는 옷, 활용도를 알려 드려요.</p>
            </div>
          )}
        </div>
      </div>

      <section className="mt-14">
        <h2 className="text-lg font-bold">지난 고민</h2>
        {!checks ? (
          <Spinner />
        ) : checks.length === 0 ? (
          <p className="mt-3 text-sm text-sub">아직 분석한 옷이 없어요.</p>
        ) : (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {checks.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => { setCurrent(c); window.scrollTo({ top: 0, behavior: "smooth" }); }} className={`block w-full overflow-hidden rounded-2xl text-left ring-1 ${current?.id === c.id ? "ring-2 ring-ink" : "ring-line hover:ring-ink"}`}>
                  <div className="aspect-square bg-mist">
                    {c.image_path && (
                      // eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지
                      <img src={publicImageUrl("community", c.image_path)!} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-sm font-bold">{c.product_name}</p>
                    <p className="mt-0.5 text-xs text-sub">{c.ai_result ? `${VERDICT[c.ai_result.verdict].label} · ${c.ai_result.score}점` : "분석 없음"} · {timeAgo(c.created_at)}</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm(`'${c.product_name}' 기록을 삭제할까요? (커뮤니티에 올린 글은 남아요)`)) return;
                    const r = await deleteCheck(c);
                    if (!r.ok) return toast(r.error, "error");
                    if (current?.id === c.id) setCurrent(null);
                    reload();
                  }}
                  className="mt-1 inline-flex items-center gap-1 px-1 text-xs text-sub hover:text-ink"
                >
                  <Trash2 size={12} /> 삭제
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Container>
  );
}

function BuyForm({ aiReady, onDone }: { aiReady: boolean; onDone: (c: PurchaseCheck) => void }) {
  const [image, setImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [link, setLink] = useState("");
  const [memo, setMemo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // 분석하지 않고 나가면 올려 둔 사진을 지운다 (분석한 사진은 기록에 남으므로 image가 비워진 상태)
  const imageRef = useRef<string | null>(null);
  useEffect(() => {
    imageRef.current = image;
  }, [image]);
  useEffect(() => () => {
    if (imageRef.current) removeImage("community", imageRef.current);
  }, []);

  const priceNum = price.trim() ? Number(price.replace(/[^\d]/g, "")) : null;
  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!image) return setError("사려는 옷 사진을 올려 주세요.");
        if (!name.trim()) return setError("상품 이름을 입력해 주세요.");
        setBusy(true);
        setError(null);
        const r = await analyzeBuy({ imagePath: image, name, price: priceNum, link, memo });
        setBusy(false);
        if (!r.ok) return setError(r.error);
        onDone({ id: r.value.id, image_path: image, product_name: name.trim(), price: priceNum, link: link.trim(), ai_result: r.value.result, post_id: null, created_at: new Date().toISOString() });
        // 다음 고민을 위해 폼 비우기 (사진은 기록에 남는다)
        setImage(null);
        setName("");
        setPrice("");
        setLink("");
        setMemo("");
      }}
    >
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        setUploading(true);
        const r = await uploadImage("community", f);
        setUploading(false);
        if (!r.ok) return toast(r.error, "error");
        if (image) removeImage("community", image);
        setImage(r.value);
        setError(null);
      }} />
      {image ? (
        <div className="relative overflow-hidden rounded-3xl bg-mist">
          {/* eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지 */}
          <img src={publicImageUrl("community", image)!} alt="사려는 옷" className="aspect-square w-full object-cover" />
          <button type="button" aria-label="사진 빼기" onClick={() => { removeImage("community", image); setImage(null); }} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white"><X size={16} /></button>
        </div>
      ) : (
        <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-line bg-mist text-sub transition-colors hover:border-ink hover:text-ink">
          <ImagePlus size={34} strokeWidth={1.4} />
          <span className="text-[15px] font-bold">{uploading ? "사진 올리는 중…" : "사려는 옷 사진 올리기"}</span>
          <span className="text-xs">쇼핑몰 상품 사진 캡처도 괜찮아요</span>
        </button>
      )}
      <Field label="상품 이름" required maxLength={60} placeholder="예: 베이지 트렌치코트" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="가격 (원)" inputMode="numeric" placeholder="선택" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d,]/g, ""))} />
        <Field label="상품 링크" placeholder="선택" maxLength={500} value={link} onChange={(e) => setLink(e.target.value)} />
      </div>
      <label className="block">
        <span className="text-[13px] font-bold">고민 메모</span>
        <textarea rows={2} maxLength={300} placeholder="예: 출근용으로 자주 입을 수 있을까?" value={memo} onChange={(e) => setMemo(e.target.value)} className={`${inputClass} mt-2 h-auto resize-none py-3`} />
        <FieldNote hint={`${memo.length}/300`} />
      </label>
      {error && <Banner tone="error">{error}</Banner>}
      {aiReady ? (
        <Button type="submit" busy={busy} disabled={uploading} className="w-full">
          {!busy && <Sparkles size={17} />} {busy ? "내 옷장과 비교하는 중…" : "AI로 분석하기"}
        </Button>
      ) : (
        <LinkButton href="/community/new?kind=vote" className="w-full"><Vote size={17} /> 커뮤니티 투표로 물어보기</LinkButton>
      )}
    </form>
  );
}

function ResultPanel({ check, byId, onShared }: { check: PurchaseCheck; byId: Map<string, Cloth>; onShared: (postId: string) => void }) {
  const router = useRouter();
  const r = check.ai_result as BuyResult;
  const [sharing, setSharing] = useState(false);
  const items = (ids: string[]) => ids.flatMap((id) => (byId.get(id) ? [byId.get(id)!] : []));
  const verdictTone = r.verdict === "buy" ? "bg-ink text-white" : r.verdict === "think" ? "bg-white text-ink ring-2 ring-ink" : "bg-mist text-ink ring-1 ring-line";

  return (
    <div className="space-y-6">
      <div className="flex gap-5">
        <div className="w-28 shrink-0 overflow-hidden rounded-2xl bg-mist sm:w-36">
          {check.image_path && (
            // eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지
            <img src={publicImageUrl("community", check.image_path)!} alt="" className="aspect-square w-full object-cover" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm text-sub">{r.itemSummary}</p>
          <h2 className="mt-0.5 text-[22px] font-bold leading-snug">{check.product_name}</h2>
          {check.price !== null && <p className="mt-0.5 text-sm">{check.price.toLocaleString()}원</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-4 py-1.5 text-sm font-bold ${verdictTone}`}>{VERDICT[r.verdict].label}</span>
            <span className="text-sm text-sub">활용도 <b className="font-display text-lg text-ink">{r.score}</b>점</span>
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-mist p-5">
        <p className="flex items-center gap-1.5 text-xs font-bold text-sub"><Sparkles size={13} /> AI 의견</p>
        <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{r.summary}</p>
        {r.caution && <p className="mt-3 text-sm text-sub">확인할 점 · {r.caution}</p>}
        {r.closetSize < 3 && <p className="mt-3 text-xs text-sub">옷장에 옷이 {r.closetSize}벌뿐이라 비교가 제한적이에요. 옷을 더 등록하면 더 정확해져요.</p>}
      </div>

      {r.pairs.length > 0 && <ItemRow title="잘 어울리는 내 옷" list={r.pairs} byId={byId} />}
      {r.similar.length > 0 && <ItemRow title="이미 가진 비슷한 옷" icon={<Repeat2 size={15} />} list={r.similar} byId={byId} />}

      {r.outfits.length > 0 && (
        <div>
          <p className="mb-3 text-[13px] font-bold">이걸 사면 이렇게 입을 수 있어요</p>
          <div className="grid gap-4 md:grid-cols-2">
            {r.outfits.map((o, i) => (
              <OutfitCard key={i} title={o.title} note={o.reason} items={items(o.itemIds)} linkItems ai />
            ))}
          </div>
          <p className="mt-2 text-xs text-mute">사려는 옷은 아직 옷장에 없어서 코디 사진에서 빠져 있어요.</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-line pt-6">
        {check.post_id ? (
          <LinkButton href={`/community/${check.post_id}`} variant="line"><Vote size={16} /> 올린 투표 보기</LinkButton>
        ) : (
          <Button
            busy={sharing}
            onClick={async () => {
              setSharing(true);
              const res = await shareCheck(check);
              setSharing(false);
              if (!res.ok) return toast(res.error, "error");
              onShared(res.value);
              const gained = await refreshPoints();
              toast(gained ? `투표를 올렸어요 · +${gained}P` : "투표를 올렸어요");
              router.push(`/community/${res.value}`);
            }}
          >
            {!sharing && <Share2 size={16} />} 커뮤니티 투표로 물어보기
          </Button>
        )}
        {check.link && (
          <a href={check.link.startsWith("http") ? check.link : `https://${check.link}`} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex h-12 items-center rounded-full px-5 text-[15px] font-bold ring-1 ring-line hover:ring-ink">
            상품 페이지
          </a>
        )}
      </div>
    </div>
  );
}

function ItemRow({ title, icon, list, byId }: { title: string; icon?: React.ReactNode; list: { id: string; reason: string }[]; byId: Map<string, Cloth> }) {
  return (
    <div>
      <p className="mb-3 flex items-center gap-1.5 text-[13px] font-bold">{icon}{title}</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((x) => {
          const c = byId.get(x.id);
          if (!c) return null;
          return (
            <li key={x.id}>
              <Link href={`/closet/${c.id}`} className="flex gap-3 rounded-2xl p-2 ring-1 ring-line hover:ring-ink">
                <ClothImage path={c.image_path} alt={c.name} className="w-16 shrink-0 rounded-xl" />
                <span className="min-w-0 py-1">
                  <span className="block truncate text-sm font-bold">{c.name}</span>
                  <span className="mt-0.5 line-clamp-2 text-xs text-sub">{x.reason}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
