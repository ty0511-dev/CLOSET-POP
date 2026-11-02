"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ChevronRight, LogOut, Settings } from "lucide-react";
import { ProductArt } from "@/components/art/ProductArt";
import { signOut } from "@/lib/auth";
import { CATEGORY_LABEL, productById } from "@/lib/catalog";
import { dateTime, krw, shortDate } from "@/lib/format";
import { useMemberData, type MemberData } from "@/lib/member-data";
import { useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import type { CategoryId } from "@/lib/types";
import { Avatar } from "./Avatar";

const TABS = [
  { id: "orders", label: "테스트 주문" },
  { id: "draws", label: "뽑기 기록" },
  { id: "collection", label: "컬렉션" },
  { id: "trades", label: "교환 활동" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const ORDER_STATUS: Record<string, string> = { ready: "결제 대기", paid: "테스트 결제 완료", failed: "결제 실패", cancelled: "결제 취소" };
const TRADE_STATUS: Record<string, string> = {
  open: "신청 대기", pending: "수락 대기", in_progress: "교환 진행 중", completed: "교환 완료", rejected: "거절", cancelled: "취소",
};

export function MyPage() {
  const router = useRouter();
  const params = useSearchParams();
  const session = useSession();
  const { db } = useStore();
  const { data, error } = useMemberData(session.user?.id ?? null);
  const initialTab = TABS.some((t) => t.id === params.get("tab")) ? (params.get("tab") as TabId) : "orders";
  const [tab, setTab] = useState<TabId>(initialTab);

  if (!session.user) return null; // RequireLogin이 처리
  const { user, profile } = session;
  const nickname = profile?.nickname ?? user.email.split("@")[0];
  const machineName = (id: string) => db.machines.find((m) => m.id === id)?.name ?? id;
  const counts: Record<TabId, number | undefined> = {
    orders: data?.orders.length, draws: data?.draws.length, collection: data?.items.length, trades: data ? data.posts.length + data.requests.length : undefined,
  };

  return (
    <div className="mx-auto max-w-[1080px] px-4 pt-8 md:px-8 md:pt-12">
      {params.get("welcome") && (
        <p role="status" className="mb-6 rounded-xl bg-butter px-5 py-3.5 text-sm font-bold">이메일 인증이 완료되었어요. CAPSULE POP에 오신 것을 환영해요!</p>
      )}

      {/* 프로필 */}
      <section className="flex flex-col gap-6 rounded-[28px] bg-ivory p-6 md:flex-row md:items-center md:p-8">
        <Avatar url={profile?.avatar_url} nickname={nickname} size={88} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-sm font-semibold text-butter-deep">MY PAGE</p>
          <h1 className="mt-1 text-2xl font-bold">{nickname}님</h1>
          <p className="mt-1 truncate text-sm text-sub">
            {user.email} · {shortDate(new Date(user.createdAt).getTime())} 가입
          </p>
          {!!profile?.interests.length && (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="관심 카테고리">
              {profile.interests.map((c) => (
                <li key={c} className="rounded-full bg-white px-3 py-1 text-xs font-medium">{CATEGORY_LABEL[c as CategoryId] ?? c}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="flex gap-2">
          <Link href="/mypage/edit" className="inline-flex h-11 items-center gap-1.5 rounded-full bg-butter px-5 text-sm font-bold hover:bg-butter-deep">
            <Settings size={16} /> 회원정보 수정
          </Link>
          <button
            type="button"
            onClick={async () => {
              await signOut();
              toast("로그아웃했어요");
              router.push("/");
            }}
            className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-5 text-sm font-medium hover:bg-butter-soft"
          >
            <LogOut size={16} /> 로그아웃
          </button>
        </div>
      </section>

      <p className="mt-4 rounded-xl bg-white px-4 py-3 text-xs leading-relaxed text-sub ring-1 ring-line">
        <b className="font-display text-ink">TEST</b> · 주문은 카카오페이 <b className="text-ink">테스트 결제</b>로만 처리되며 실제 금액이 청구되지 않고, 상품도 실제로 배송되지 않아요.
      </p>

      {/* 탭 */}
      <div role="tablist" aria-label="활동 내역" className="no-scrollbar mt-10 flex gap-2 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={`-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-4 py-3 text-[15px] font-bold transition-colors ${tab === t.id ? "border-butter-deep text-ink" : "border-transparent text-sub hover:text-ink"}`}
          >
            {t.label}
            {counts[t.id] !== undefined && <span className={`rounded-full px-2 py-0.5 text-xs ${tab === t.id ? "bg-butter" : "bg-ivory"}`}>{counts[t.id]}</span>}
          </button>
        ))}
      </div>

      <div role="tabpanel" className="pt-6">
        {error ? (
          <p className="rounded-xl bg-ivory px-5 py-4 text-sm">{error}</p>
        ) : !data ? (
          <div className="h-48 animate-pulse rounded-[22px] bg-ivory" aria-busy="true" />
        ) : (
          <TabContent tab={tab} data={data} machineName={machineName} />
        )}
      </div>
    </div>
  );
}

function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="rounded-[22px] bg-ivory px-6 py-14 text-center">
      <p className="text-sm text-sub">{text}</p>
      <Link href={href} className="mt-4 inline-flex h-11 items-center gap-1 rounded-full bg-butter px-5 text-sm font-bold hover:bg-butter-deep">
        {cta} <ChevronRight size={16} />
      </Link>
    </div>
  );
}

function ProductThumb({ productId, size = "h-14 w-14" }: { productId: string; size?: string }) {
  const p = productById(productId);
  return (
    <span className={`grid shrink-0 place-items-center rounded-2xl bg-ivory ${size}`}>
      {p && <ProductArt art={p.art} title={p.name} className="h-[80%] w-[80%]" />}
    </span>
  );
}

function TabContent({ tab, data, machineName }: { tab: TabId; data: MemberData; machineName: (id: string) => string }) {
  if (tab === "orders") {
    if (!data.orders.length) return <Empty text="아직 테스트 주문 내역이 없어요." href="/gacha" cta="가챠 둘러보기" />;
    return (
      <ul className="divide-y divide-line rounded-[22px] ring-1 ring-line">
        {data.orders.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <p className="font-bold">{machineName(o.machine_id)} · {o.draw_count}회</p>
              <p className="mt-0.5 text-xs text-sub">{dateTime(new Date(o.created_at).getTime())} · 주문번호 {o.id.slice(0, 8).toUpperCase()}</p>
            </div>
            <div className="text-right">
              <p className="font-bold">{krw(o.amount)}</p>
              <p className="mt-0.5 text-xs">
                {o.is_test && <span className="mr-1 rounded bg-butter-soft px-1.5 py-0.5 font-display font-semibold">TEST</span>}
                {ORDER_STATUS[o.status]}
              </p>
            </div>
          </li>
        ))}
      </ul>
    );
  }
  if (tab === "draws") {
    if (!data.draws.length) return <Empty text="아직 뽑기 기록이 없어요." href="/gacha" cta="첫 뽑기 하러 가기" />;
    return (
      <ul className="space-y-3">
        {data.draws.map((d) => (
          <li key={d.id} className="rounded-[22px] p-5 ring-1 ring-line">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-bold">{machineName(d.machine_id)}</p>
              <p className="text-xs text-sub">{dateTime(new Date(d.created_at).getTime())}</p>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {[...d.draw_results].sort((a, b) => a.idx - b.idx).map((r) => (
                <li key={r.idx} className="flex items-center gap-2 rounded-2xl bg-ivory py-1.5 pl-1.5 pr-3">
                  <ProductThumb productId={r.product_id} size="h-10 w-10" />
                  <span className="text-xs">
                    <b className="block">{productById(r.product_id)?.name ?? r.product_id}</b>
                    <span className="text-sub">{r.grade}</span>
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    );
  }
  if (tab === "collection") {
    if (!data.items.length) return <Empty text="컬렉션이 비어 있어요. 가챠를 뽑으면 여기에 모여요." href="/gacha" cta="가챠 둘러보기" />;
    return (
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {data.items.map((i) => (
          <li key={i.id}>
            <span className="grid aspect-square place-items-center rounded-[20px] bg-ivory">
              {productById(i.product_id) && <ProductArt art={productById(i.product_id)!.art} className="h-[70%] w-[70%]" />}
            </span>
            <p className="mt-2 line-clamp-1 text-sm font-bold">{productById(i.product_id)?.name ?? i.product_id}</p>
            <p className="text-xs text-sub">
              {i.grade} · {i.acquired_by === "trade" ? "교환으로 획득" : shortDate(new Date(i.acquired_at).getTime())}
              {i.trade_lock && " · 교환 중"}
            </p>
          </li>
        ))}
      </ul>
    );
  }
  const none = !data.posts.length && !data.requests.length;
  if (none) return <Empty text="아직 교환 활동이 없어요." href="/market" cta="교환마켓 둘러보기" />;
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {([["내가 쓴 교환글", data.posts], ["내가 보낸 교환 신청", data.requests]] as const).map(([title, rows]) => (
        <section key={title}>
          <h2 className="mb-3 text-base font-bold">{title}</h2>
          {!rows.length ? (
            <p className="rounded-[20px] bg-ivory px-5 py-8 text-center text-sm text-sub">없어요</p>
          ) : (
            <ul className="divide-y divide-line rounded-[20px] ring-1 ring-line">
              {rows.map((r) => {
                const pid = "item" in r ? r.item?.product_id : r.offer?.product_id;
                return (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                    {pid && <ProductThumb productId={pid} size="h-11 w-11" />}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-bold">{"title" in r ? r.title : productById(pid ?? "")?.name ?? "교환 신청"}</p>
                      <p className="text-xs text-sub">{dateTime(new Date(r.created_at).getTime())}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-butter-soft px-2.5 py-1 text-xs font-bold">{TRADE_STATUS[r.status] ?? r.status}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
