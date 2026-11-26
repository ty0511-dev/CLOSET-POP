"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, ImagePlus, X } from "lucide-react";
import { removeImage, uploadImage } from "@/lib/closet";
import { publicImageUrl } from "@/lib/closet-meta";
import { createPost, KINDS, type PostKind } from "@/lib/community";
import { fetchMyOutfits, type Outfit } from "@/lib/outfits";
import { refreshPoints } from "@/lib/session";
import { toast } from "@/lib/toast";
import { Banner, Button, Container, Field, FieldNote, inputClass } from "@/components/ui";
import { OutfitCard } from "@/components/stylist/OutfitCard";

export function PostForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [kind, setKind] = useState<PostKind>((params.get("kind") as PostKind) || "ootd");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [outfits, setOutfits] = useState<Outfit[] | null>(null);
  const [outfitId, setOutfitId] = useState<string | null>(params.get("outfit"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const posted = useRef(false);
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => {
    fetchMyOutfits().then((r) => setOutfits(r.ok ? r.value : []));
    // 글을 올리지 않고 나가면 올려 둔 사진을 지운다
    return () => {
      if (!posted.current) imagesRef.current.forEach((p) => removeImage("community", p));
    };
  }, []);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = 4 - images.length;
    if (room <= 0) return toast("사진은 4장까지 올릴 수 있어요", "error");
    setUploading(true);
    for (const f of [...files].slice(0, room)) {
      const r = await uploadImage("community", f);
      if (r.ok) setImages((p) => [...p, r.value]);
      else toast(r.error, "error");
    }
    setUploading(false);
  };

  const selected = outfits?.find((o) => o.id === outfitId) ?? null;

  return (
    <Container className="max-w-3xl pt-8 md:pt-12">
      <Link href="/community" className="inline-flex items-center gap-1.5 text-sm text-sub hover:text-ink"><ArrowLeft size={16} /> 커뮤니티</Link>
      <h1 className="mt-4 text-[28px] font-bold tracking-tight">글쓰기</h1>
      <p className="mt-1.5 text-sm text-sub">글 1개에 10P (하루 3번까지)</p>

      <form
        noValidate
        className="mt-8 space-y-7"
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          setBusy(true);
          const r = await createPost({ kind, title, body, images, outfitId: kind === "vote" ? null : outfitId });
          if (!r.ok) {
            setBusy(false);
            return setError(r.error);
          }
          posted.current = true;
          const gained = await refreshPoints();
          toast(gained ? `글을 올렸어요 · +${gained}P` : "글을 올렸어요 (오늘 글 포인트는 모두 받았어요)");
          router.replace(`/community/${r.value}`);
        }}
      >
        {/* 종류 */}
        <div className="grid gap-2 sm:grid-cols-3">
          {KINDS.map((k) => (
            <button key={k.key} type="button" aria-pressed={kind === k.key} onClick={() => setKind(k.key)} className={`rounded-2xl p-4 text-left transition-colors ${kind === k.key ? "bg-ink text-white" : "bg-white ring-1 ring-line hover:ring-ink"}`}>
              <p className="font-bold">{k.label}</p>
              <p className={`mt-1 text-xs leading-relaxed ${kind === k.key ? "text-white/70" : "text-sub"}`}>{k.desc}</p>
            </button>
          ))}
        </div>

        <Field label="제목" required maxLength={60} placeholder={kind === "vote" ? "예: 이 트렌치코트 살까요?" : kind === "question" ? "예: 네이비 니트에 어울리는 바지?" : "예: 오늘의 출근룩"} value={title} onChange={(e) => setTitle(e.target.value)} />

        <label className="block">
          <span className="text-[13px] font-bold">내용</span>
          <textarea maxLength={2000} rows={6} placeholder={kind === "vote" ? "가격, 고민되는 이유, 가진 옷과 어울릴지 등을 적어 주세요" : "자유롭게 적어 주세요"} value={body} onChange={(e) => setBody(e.target.value)} className={`${inputClass} mt-2 h-auto resize-none py-3`} />
          <FieldNote hint={`${body.length}/2000`} />
        </label>

        {/* 사진 */}
        <div>
          <p className="text-[13px] font-bold">사진 {kind === "vote" && <span>*</span>} <span className="ml-1 font-normal text-mute">{images.length}/4</span></p>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          <div className="mt-2.5 grid grid-cols-4 gap-2">
            {images.map((p) => (
              <div key={p} className="relative aspect-square overflow-hidden rounded-2xl bg-mist">
                {/* eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지 */}
                <img src={publicImageUrl("community", p)!} alt="" className="h-full w-full object-cover" />
                <button type="button" aria-label="사진 빼기" onClick={() => { removeImage("community", p); setImages((x) => x.filter((y) => y !== p)); }} className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white"><X size={14} /></button>
              </div>
            ))}
            {images.length < 4 && (
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line text-xs text-sub hover:border-ink hover:text-ink disabled:opacity-50">
                <ImagePlus size={22} strokeWidth={1.5} /> {uploading ? "올리는 중…" : "추가"}
              </button>
            )}
          </div>
        </div>

        {/* 저장한 코디 첨부 */}
        {kind !== "vote" && (
          <div>
            <p className="text-[13px] font-bold">저장한 코디 붙이기 <span className="ml-1 font-normal text-mute">선택</span></p>
            {outfits === null ? (
              <p className="mt-2 text-sm text-sub">불러오는 중…</p>
            ) : outfits.length === 0 ? (
              <p className="mt-2 text-sm text-sub">저장한 코디가 없어요. <Link href="/stylist" className="font-bold text-ink underline">AI 스타일리스트</Link>에서 만들 수 있어요.</p>
            ) : (
              <div className="no-scrollbar -mx-4 mt-2.5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
                {outfits.map((o) => {
                  const on = outfitId === o.id;
                  return (
                    <button key={o.id} type="button" aria-pressed={on} onClick={() => setOutfitId(on ? null : o.id)} className={`relative w-40 shrink-0 overflow-hidden rounded-2xl text-left ring-1 ${on ? "ring-2 ring-ink" : "ring-line"}`}>
                      <div className="grid grid-cols-2 gap-px bg-line">
                        {o.items.slice(0, 4).map((it) => (
                          <div key={it.id} className="aspect-square bg-mist">
                            {it.image_path && (
                              // eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지
                              <img src={publicImageUrl("closet", it.image_path)!} alt="" className="h-full w-full object-cover" />
                            )}
                          </div>
                        ))}
                      </div>
                      <p className="truncate px-2.5 py-2 text-xs font-bold">{o.title}</p>
                      {on && <span className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-ink text-white"><Check size={14} /></span>}
                    </button>
                  );
                })}
              </div>
            )}
            {selected && <div className="mt-4 max-w-sm"><OutfitCard title={selected.title} occasion={selected.occasion} items={selected.items} ai={selected.source === "ai"} /></div>}
            {selected && <p className="mt-2 text-xs text-sub">코디에 들어간 옷 사진·이름이 다른 사람에게 보여요.</p>}
          </div>
        )}

        {error && <Banner tone="error">{error}</Banner>}
        <Button type="submit" busy={busy} disabled={uploading || !title.trim()} className="w-full">
          올리기
        </Button>
      </form>
    </Container>
  );
}
