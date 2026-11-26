"use client";
import { useRef, useState } from "react";
import { Camera, ImagePlus, RefreshCw, Sparkles } from "lucide-react";
import type { Result } from "@/lib/auth";
import { classifyImage, removeImage, uploadImage } from "@/lib/closet";
import { CATEGORIES, COLORS, SEASONS, STYLES, type ClothDraft } from "@/lib/closet-meta";
import { toast } from "@/lib/toast";
import { Banner, Button, Chip, Field, FieldNote, inputClass } from "@/components/ui";
import { ClothImage, ColorDot } from "./ClothBits";

type Props = {
  initial: ClothDraft;
  aiReady: boolean;
  submitLabel: string;
  onSubmit: (d: ClothDraft) => Promise<Result<unknown>>;
  onCancel: () => void;
};

const toggle = (list: string[], k: string) => (list.includes(k) ? list.filter((x) => x !== k) : [...list, k]);

/** 옷 등록·수정 폼 — 사진을 올리면 AI가 채우고, 사람이 고친다 */
export function ClothForm({ initial, aiReady, submitLabel, onSubmit, onCancel }: Props) {
  const [d, setD] = useState<ClothDraft>(initial);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; form?: string; ai?: string }>({});
  const [aiFilled, setAiFilled] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // 이번 화면에서 새로 올린 사진 — 저장하지 않고 나가면 지운다
  const uploaded = useRef<string[]>([]);

  const set = <K extends keyof ClothDraft>(k: K, v: ClothDraft[K]) => setD((p) => ({ ...p, [k]: v }));

  const runAi = async (path: string) => {
    setAnalyzing(true);
    setErrors((p) => ({ ...p, ai: undefined }));
    const r = await classifyImage(path);
    setAnalyzing(false);
    if (!r.ok) return setErrors((p) => ({ ...p, ai: r.error }));
    setD((p) => ({ ...p, ...r.value }));
    setAiFilled(true);
    toast("AI가 정보를 채웠어요. 틀린 부분은 고쳐 주세요");
  };

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    const r = await uploadImage("closet", file);
    setUploading(false);
    if (!r.ok) return toast(r.error, "error");
    const prev = d.image_path;
    if (prev && uploaded.current.includes(prev)) {
      removeImage("closet", prev);
      uploaded.current = uploaded.current.filter((p) => p !== prev);
    }
    uploaded.current.push(r.value);
    set("image_path", r.value);
    setAiFilled(false);
    if (aiReady) runAi(r.value);
  };

  const cleanupUnsaved = (keep: string | null) => {
    uploaded.current.filter((p) => p !== keep).forEach((p) => removeImage("closet", p));
    uploaded.current = [];
  };

  return (
    <form
      noValidate
      className="grid gap-10 lg:grid-cols-[420px_1fr]"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!d.name.trim()) return setErrors({ name: "이름을 입력해 주세요." });
        setSaving(true);
        const r = await onSubmit(d);
        setSaving(false);
        if (!r.ok) return setErrors({ form: r.error });
        // 저장 성공: 쓰지 않게 된 사진 정리 (새로 올렸다가 바꾼 것, 수정 시 이전 사진)
        cleanupUnsaved(d.image_path);
        if (initial.image_path && initial.image_path !== d.image_path) removeImage("closet", initial.image_path);
      }}
    >
      {/* 사진 */}
      <div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        {d.image_path ? (
          <div className="relative">
            <ClothImage path={d.image_path} alt="옷 사진" className="rounded-3xl" />
            {(uploading || analyzing) && (
              <div className="absolute inset-0 grid place-items-center rounded-3xl bg-white/70 text-sm font-bold backdrop-blur-[2px]">
                <span className="flex items-center gap-2">
                  <Sparkles size={18} className="animate-pulse" /> {uploading ? "사진 올리는 중…" : "AI가 옷을 살펴보는 중…"}
                </span>
              </div>
            )}
            <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading || analyzing} className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-bold shadow ring-1 ring-line hover:ring-ink disabled:opacity-50">
              <Camera size={15} /> 사진 바꾸기
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-line bg-mist text-sub transition-colors hover:border-ink hover:text-ink"
          >
            <ImagePlus size={36} strokeWidth={1.4} />
            <span className="text-[15px] font-bold">{uploading ? "사진 올리는 중…" : "옷 사진 올리기"}</span>
            <span className="text-xs">바닥이나 옷걸이에 펼쳐 찍으면 더 정확해요</span>
          </button>
        )}

        {/* AI 상태 */}
        <div className="mt-4">
          {aiReady ? (
            d.image_path && (
              <Button variant="ghost" size="sm" busy={analyzing} disabled={uploading} onClick={() => d.image_path && runAi(d.image_path)}>
                {!analyzing && <RefreshCw size={14} />} {aiFilled ? "AI로 다시 분석" : "AI로 자동 채우기"}
              </Button>
            )
          ) : (
            <div className="rounded-xl bg-mist px-4 py-3 text-xs leading-relaxed text-sub">
              <b className="text-ink">AI 연결 필요</b> · AI 자동 분류는 운영자가 AI 키를 연결하면 켜져요. 지금은 아래 정보를 직접 입력해 주세요.
            </div>
          )}
          {errors.ai && <p role="alert" className="mt-2 text-xs font-bold">⚠ {errors.ai}</p>}
          {aiFilled && !analyzing && <p className="mt-2 text-xs text-sub">✓ AI가 채운 값이에요. 다르면 직접 고쳐 주세요.</p>}
        </div>
      </div>

      {/* 정보 */}
      <div className="space-y-7">
        <Field label="이름" required maxLength={40} placeholder="예: 네이비 울 니트" value={d.name} onChange={(e) => { set("name", e.target.value); setErrors((p) => ({ ...p, name: undefined })); }} error={errors.name} />

        <Group label="카테고리">
          {CATEGORIES.map((c) => (
            <Chip key={c.key} active={d.category === c.key} onClick={() => set("category", c.key)}>
              {c.label}
            </Chip>
          ))}
        </Group>

        <Group label="색" hint="여러 개 고를 수 있어요">
          {COLORS.map((c) => {
            const on = d.colors.includes(c.key);
            return (
              <button key={c.key} type="button" aria-pressed={on} onClick={() => setD((p) => ({ ...p, colors: toggle(p.colors, c.key) }))} className={`inline-flex h-9 items-center gap-1.5 rounded-full pl-2 pr-3 text-[13px] ${on ? "bg-ink text-white" : "bg-white ring-1 ring-line hover:ring-ink"}`}>
                <ColorDot k={c.key} size={18} /> {c.label}
              </button>
            );
          })}
        </Group>

        <Group label="계절">
          {SEASONS.map((s) => (
            <Chip key={s.key} active={d.seasons.includes(s.key)} onClick={() => setD((p) => ({ ...p, seasons: toggle(p.seasons, s.key) }))}>
              {s.label}
            </Chip>
          ))}
        </Group>

        <Group label="스타일">
          {STYLES.map((s) => (
            <Chip key={s.key} active={d.styles.includes(s.key)} onClick={() => setD((p) => ({ ...p, styles: toggle(p.styles, s.key) }))}>
              {s.label}
            </Chip>
          ))}
        </Group>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="소재" maxLength={30} placeholder="예: 울, 면, 데님" value={d.material} onChange={(e) => set("material", e.target.value)} />
          <Field label="브랜드" maxLength={30} placeholder="선택" value={d.brand} onChange={(e) => set("brand", e.target.value)} />
        </div>
        <label className="block">
          <span className="text-[13px] font-bold">메모</span>
          <textarea maxLength={200} rows={3} placeholder="예: 세탁 시 뒤집어서, 핏이 살짝 큼" value={d.memo} onChange={(e) => set("memo", e.target.value)} className={`${inputClass} mt-2 h-auto resize-none py-3`} />
          <FieldNote hint={`${d.memo.length}/200`} />
        </label>

        {errors.form && <Banner tone="error">{errors.form}</Banner>}
        <div className="flex gap-2">
          <Button
            variant="ghost"
            onClick={() => {
              cleanupUnsaved(initial.image_path);
              onCancel();
            }}
          >
            취소
          </Button>
          <Button type="submit" busy={saving} disabled={uploading || analyzing} className="flex-1">
            {submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Group({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[13px] font-bold">
        {label} {hint && <span className="ml-1 font-normal text-mute">{hint}</span>}
      </p>
      <div className="mt-2.5 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
