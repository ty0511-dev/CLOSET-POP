"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Pencil, Sparkles, Trash2 } from "lucide-react";
import { createCloth, deleteCloth, fetchCloth, updateCloth } from "@/lib/closet";
import { categoryLabel, colorLabel, EMPTY_DRAFT, seasonLabel, styleLabel, type Cloth } from "@/lib/closet-meta";
import { toast } from "@/lib/toast";
import { Banner, Button, Container, Empty, LinkButton, Spinner } from "@/components/ui";
import { ClothForm } from "./ClothForm";
import { ClothImage, ColorDot, SaleBadge } from "./ClothBits";
import { SaleSection, SoldNote, WearSection } from "./ClothExtras";

function Back() {
  return (
    <Link href="/closet" className="inline-flex items-center gap-1.5 text-sm text-sub hover:text-ink">
      <ArrowLeft size={16} /> 내 옷장
    </Link>
  );
}

export function NewCloth({ aiReady }: { aiReady: boolean }) {
  const router = useRouter();
  return (
    <Container className="pt-8 md:pt-12">
      <Back />
      <h1 className="mt-4 text-[28px] font-bold tracking-tight">옷 등록</h1>
      <p className="mt-1.5 text-sm text-sub">{aiReady ? "사진을 올리면 AI가 종류·색·계절을 채워 줘요." : "사진과 정보를 입력해 옷장에 추가하세요."}</p>
      <p className="mt-1 text-sm font-bold">자주 입는 옷부터 3~5벌만 등록해도 바로 AI 코디를 받을 수 있어요.</p>
      <div className="mt-8">
        <ClothForm
          initial={EMPTY_DRAFT}
          aiReady={aiReady}
          submitLabel="옷장에 추가"
          onCancel={() => router.push("/closet")}
          onSubmit={async (d) => {
            const r = await createCloth(d);
            if (r.ok) {
              toast("옷장에 추가했어요");
              router.push("/closet");
            }
            return r;
          }}
        />
      </div>
    </Container>
  );
}

export function ClothDetail({ id, aiReady }: { id: string; aiReady: boolean }) {
  const router = useRouter();
  const [cloth, setCloth] = useState<Cloth | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchCloth(id).then((r) => (r.ok ? setCloth(r.value) : setError(r.error)));
  }, [id]);

  if (error) return <Container className="pt-10"><Banner tone="error">{error}</Banner></Container>;
  if (cloth === undefined) return <Spinner />;
  if (cloth === null) return <Empty title="옷을 찾을 수 없어요" desc="삭제되었거나 다른 회원의 옷이에요." action={<LinkButton href="/closet">내 옷장으로</LinkButton>} />;

  if (editing) {
    return (
      <Container className="pt-8 md:pt-12">
        <Back />
        <h1 className="mt-4 text-[28px] font-bold tracking-tight">정보 수정</h1>
        <div className="mt-8">
          <ClothForm
            initial={cloth}
            aiReady={aiReady}
            submitLabel="저장"
            onCancel={() => setEditing(false)}
            onSubmit={async (d) => {
              const r = await updateCloth(cloth.id, d);
              if (r.ok) {
                setCloth({ ...cloth, ...d });
                setEditing(false);
                toast("저장했어요");
              }
              return r;
            }}
          />
        </div>
      </Container>
    );
  }

  const rows: [string, React.ReactNode][] = [
    ["카테고리", categoryLabel(cloth.category)],
    [
      "색",
      cloth.colors.length ? (
        <span className="flex flex-wrap gap-3">
          {cloth.colors.map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5"><ColorDot k={k} /> {colorLabel(k)}</span>
          ))}
        </span>
      ) : null,
    ],
    ["계절", cloth.seasons.map(seasonLabel).join(" · ")],
    ["스타일", cloth.styles.map(styleLabel).join(" · ")],
    ["소재", cloth.material],
    ["브랜드", cloth.brand],
    ["메모", cloth.memo],
  ];

  return (
    <Container className="pt-8 md:pt-12">
      <Back />
      <div className="mt-6 grid gap-10 lg:grid-cols-[480px_1fr]">
        <ClothImage path={cloth.image_path} alt={cloth.name} className="rounded-3xl" />
        <div>
          <p className="text-sm text-sub">{categoryLabel(cloth.category)}</p>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-[30px] font-bold tracking-tight">
            {cloth.name} <SaleBadge status={cloth.sale_status} />
          </h1>
          <SoldNote cloth={cloth} />
          {cloth.ai_tagged && (
            <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-mist px-3 py-1 text-xs font-medium">
              <Sparkles size={12} /> AI 분류
            </p>
          )}
          <dl className="mt-8 divide-y divide-line border-y border-line">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[88px_1fr] gap-4 py-4 text-[15px]">
                <dt className="text-sub">{k}</dt>
                <dd className={v ? "" : "text-mute"}>{v || "—"}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-mute">등록일 {new Date(cloth.created_at).toLocaleDateString("ko-KR")}</p>
          <div className="mt-8 flex flex-wrap gap-2">
            <Button variant="line" onClick={() => setEditing(true)}>
              <Pencil size={16} /> 수정
            </Button>
            {cloth.sale_status !== "sold" && (
              <LinkButton href={`/stylist?item=${cloth.id}`} variant="solid">
                <Sparkles size={16} /> 이 옷으로 코디 추천
              </LinkButton>
            )}
            <Button
              variant="ghost"
              busy={deleting}
              onClick={async () => {
                if (!confirm(`'${cloth.name}'을(를) 옷장에서 삭제할까요?\n저장한 코디·착용 기록에서도 빠져요.${cloth.sale_status !== "none" ? "\n중고마켓 판매글은 그대로 남아요." : ""}`)) return;
                setDeleting(true);
                const r = await deleteCloth(cloth);
                setDeleting(false);
                if (!r.ok) return toast(r.error, "error");
                toast("삭제했어요");
                router.push("/closet");
              }}
            >
              {!deleting && <Trash2 size={16} />} 삭제
            </Button>
          </div>
          <WearSection cloth={cloth} />
          <SaleSection cloth={cloth} />
        </div>
      </div>
    </Container>
  );
}
