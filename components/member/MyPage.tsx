"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType } from "react";
import {
  ArrowLeftRight, Camera, ChevronLeft, ChevronRight, Coins, Headphones, Heart, Info, LogOut, Package, Receipt, Settings,
  Sparkles, Ticket, User, UserCog,
} from "lucide-react";
import { ProductArt } from "@/components/art/ProductArt";
import { signOut, uploadAvatar } from "@/lib/auth";
import { brandById, CATEGORY_LABEL, productById } from "@/lib/catalog";
import { dateTime, krw, shortDate, won } from "@/lib/format";
import { useMemberData, type MemberData } from "@/lib/member-data";
import { refreshSession, useSession } from "@/lib/session";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import type { CategoryId, Machine } from "@/lib/types";

const TABS = [
  { id: "orders", label: "구매 내역" },
  { id: "draws", label: "가챠 기록" },
  { id: "collection", label: "컬렉션" },
  { id: "trades", label: "교환 활동" },
] as const;
type TabId = (typeof TABS)[number]["id"];
type Icon = ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;

const ORDER_STATUS: Record<string, string> = { ready: "결제 대기", paid: "테스트 결제 완료", failed: "결제 실패", cancelled: "결제 취소" };
const TRADE_STATUS: Record<string, string> = {
  open: "신청 대기", pending: "수락 대기", in_progress: "교환 진행 중", completed: "교환 완료", rejected: "거절", cancelled: "취소",
};

export function MyPage() {
  const router = useRouter();
  const params = useSearchParams();
  const session = useSession();
  const { db, user: local, now } = useStore();
  const { data, error } = useMemberData(session.user?.id ?? null);
  const initialTab = TABS.some((t) => t.id === params.get("tab")) ? (params.get("tab") as TabId) : "orders";
  const [tab, setTab] = useState<TabId>(initialTab);
  // 마이페이지에 있는 상태에서 하단 탭·메뉴로 ?tab= 이 바뀌면 탭도 따라 바꾼다
  const [syncedTab, setSyncedTab] = useState<TabId>(initialTab);
  if (syncedTab !== initialTab) {
    setSyncedTab(initialTab);
    setTab(initialTab);
  }

  if (!session.user) return null; // RequireLogin이 처리
  const { user, profile } = session;
  const nickname = profile?.nickname ?? user.email.split("@")[0];
  const machineName = (id: string) => db.machines.find((m) => m.id === id)?.name ?? id;
  // 포인트·찜은 회원별 브라우저 데이터 (헤더와 같은 기준)
  const mine = local?.id === user.id ? local : null;
  const points = mine?.points ?? 0;
  const wishCount = mine?.wishlist.length ?? 0;
  const counts: Record<TabId, number | undefined> = {
    orders: data?.orders.length, draws: data?.draws.length, collection: data?.items.length, trades: data ? data.posts.length + data.requests.length : undefined,
  };
  const goTab = (id: TabId) => {
    setTab(id);
    document.getElementById("activity")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const logout = async () => {
    await signOut();
    toast("로그아웃했어요");
    router.push("/");
  };
  const joined = new Date(user.createdAt).getTime();
  const days = Math.max(1, Math.floor((now - joined) / 86_400_000) + 1);

  return (
    <div className="mx-auto max-w-[1080px] px-4 pb-10 pt-6 md:px-8 md:pt-12">
      {params.get("welcome") && (
        <p role="status" className="mb-6 rounded-xl bg-butter px-5 py-3.5 text-sm font-bold">이메일 인증이 완료되었어요. CAPSULE POP에 오신 것을 환영해요!</p>
      )}

      {/* 프로필 + 요약 */}
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <section aria-label="내 프로필" className="relative overflow-hidden rounded-[28px] bg-butter-soft p-6 md:p-8">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-butter/60" />
          <span aria-hidden className="pointer-events-none absolute -bottom-16 right-16 h-28 w-28 rounded-full border-[10px] border-white/70" />
          <div className="relative flex items-center gap-5">
            <AvatarUploader url={profile?.avatar_url} nickname={nickname} />
            <div className="min-w-0">
              <p className="font-display text-xs font-semibold tracking-wider text-ink/50">MY PAGE</p>
              <h1 className="mt-0.5 truncate text-[26px] font-bold leading-tight">{nickname}<span className="text-lg font-medium">님</span></h1>
              <p className="mt-1 truncate text-sm text-ink/60">{user.email}</p>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-medium">
                {shortDate(joined)} 가입 <span className="text-line">|</span> 함께한 지 <b className="font-display">D+{days}</b>
              </p>
            </div>
          </div>
          {!!profile?.interests.length && (
            <ul className="relative mt-5 flex flex-wrap gap-1.5" aria-label="관심 카테고리">
              {profile.interests.map((c) => (
                <li key={c} className="rounded-full bg-white px-3 py-1 text-xs font-medium">#{CATEGORY_LABEL[c as CategoryId] ?? c}</li>
              ))}
            </ul>
          )}
          <div className="relative mt-6 flex gap-2">
            <Link href="/mypage/edit" className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink px-5 text-sm font-bold text-white hover:bg-ink/85 sm:flex-none">
              <Settings size={16} /> 회원정보 수정
            </Link>
            <button type="button" onClick={logout} className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-5 text-sm font-medium hover:bg-ivory sm:flex-none">
              <LogOut size={16} /> 로그아웃
            </button>
          </div>
        </section>

        <section aria-label="보유 현황" className="flex flex-col rounded-[28px] bg-white p-2 ring-1 ring-line">
          <dl className="grid flex-1 grid-cols-3 divide-x divide-line">
            <Stat icon={Coins} label="포인트" value={won(points)} />
            <Stat icon={Ticket} label="쿠폰" value="0장" note="준비 중" />
            <Stat icon={Package} label="컬렉션" value={data ? `${data.items.length}개` : "–"} onClick={() => goTab("collection")} />
          </dl>
          <div className="m-2 mt-1 flex items-center gap-3 rounded-[20px] bg-ivory px-4 py-3.5 text-sm">
            <Heart size={17} className="shrink-0 text-butter-deep" fill="currentColor" />
            <span className="flex-1 text-ink/80">찜한 가챠</span>
            <b className="font-display text-base">{wishCount}</b>
          </div>
        </section>
      </div>

      {/* 바로가기 */}
      <nav aria-label="활동 바로가기" className="mt-4 grid grid-cols-3 gap-2 rounded-[24px] bg-ivory p-2">
        {([
          ["draws", "가챠 기록", Sparkles],
          ["orders", "구매 내역", Receipt],
          ["trades", "교환 활동", ArrowLeftRight],
        ] as const).map(([id, label, Ico]) => (
          <button
            key={id} type="button" onClick={() => goTab(id)}
            className="group flex flex-col items-center gap-2 rounded-[18px] px-2 py-4 transition-colors hover:bg-white md:flex-row md:justify-center md:gap-3 md:py-5"
          >
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white transition-colors group-hover:bg-butter">
              <Ico size={21} strokeWidth={1.9} />
            </span>
            <span className="text-center md:text-left">
              <span className="block text-sm font-bold md:text-[15px]">{label}</span>
              <span className="font-display text-xs text-sub">{counts[id] ?? "–"}건</span>
            </span>
          </button>
        ))}
      </nav>

      {/* 배너 */}
      <PromoBanners machines={db.machines} now={now} />

      {/* 활동 내역 */}
      <section id="activity" aria-label="활동 내역" className="mt-12 scroll-mt-24">
        <div role="tablist" aria-label="활동 내역" className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors ${tab === t.id ? "bg-ink text-white" : "bg-ivory text-ink/70 hover:text-ink"}`}
            >
              {t.label}
              {counts[t.id] !== undefined && (
                <span className={`font-display text-xs ${tab === t.id ? "text-butter" : "text-sub"}`}>{counts[t.id]}</span>
              )}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="pt-5">
          {error ? (
            <p className="rounded-xl bg-ivory px-5 py-4 text-sm">{error}</p>
          ) : !data ? (
            <div className="h-48 animate-pulse rounded-[22px] bg-ivory" aria-busy="true" />
          ) : (
            <TabContent tab={tab} data={data} machineName={machineName} />
          )}
        </div>
      </section>

      {/* MY MENU */}
      <section aria-labelledby="my-menu" className="mt-12">
        <h2 id="my-menu" className="font-display text-lg font-semibold">MY MENU</h2>
        <ul className="mt-3 grid overflow-hidden rounded-[24px] ring-1 ring-line md:grid-cols-2 md:divide-x md:divide-line">
          {[
            [
              { icon: Heart, label: "내 찜 목록", soon: true },
              { icon: Package, label: "내 컬렉션", onClick: () => goTab("collection") },
              { icon: Sparkles, label: "가챠 추첨 기록", onClick: () => goTab("draws") },
              { icon: Receipt, label: "구매 내역", onClick: () => goTab("orders") },
              { icon: ArrowLeftRight, label: "교환 활동 내역", onClick: () => goTab("trades") },
            ],
            [
              { icon: Ticket, label: "쿠폰 관리", soon: true },
              { icon: Coins, label: "포인트 내역", soon: true },
              { icon: UserCog, label: "회원정보 수정", href: "/mypage/edit" },
              { icon: Headphones, label: "고객센터", href: "/contact" },
            ],
          ].map((col, i) => (
            <li key={i}>
              <ul className="divide-y divide-line">
                {col.map((m) => (
                  <li key={m.label}>
                    <MenuRow {...m} />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      {/* 이용 안내 */}
      <aside className="mt-6 flex gap-3 rounded-[20px] bg-ivory px-5 py-4 text-xs leading-relaxed text-ink/70">
        <Info size={16} className="mt-0.5 shrink-0" />
        <p>
          결제는 카카오페이 <b className="text-ink">테스트 결제</b>로 진행되어 실제 금액이 청구되지 않아요. 획득한 상품은 내 컬렉션에 보관되며
          실물 배송은 제공하지 않아요. 자세한 내용은{" "}
          <Link href="/terms" className="font-medium text-ink underline underline-offset-2">이용약관</Link>에서 확인할 수 있어요.
        </p>
      </aside>
    </div>
  );
}

function AvatarUploader({ url, nickname }: { url: string | null | undefined; nickname: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="relative shrink-0">
      <span className="grid h-[88px] w-[88px] place-items-center overflow-hidden rounded-full bg-white ring-4 ring-white md:h-24 md:w-24">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage 공개 URL (도메인이 프로젝트마다 다름)
          <img src={url} alt={`${nickname} 프로필 이미지`} className="h-full w-full object-cover" />
        ) : (
          <User size={40} strokeWidth={1.6} className="text-ink/30" aria-label="기본 프로필" />
        )}
      </span>
      <label
        className={`absolute -bottom-0.5 -right-0.5 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-ink text-white ring-[3px] ring-butter-soft hover:bg-ink/85 ${busy ? "pointer-events-none opacity-60" : ""}`}
        aria-label="프로필 이미지 변경"
        title="프로필 이미지 변경"
      >
        <Camera size={16} />
        <input
          type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setBusy(true);
            const r = await uploadAvatar(file);
            if (r.ok) await refreshSession();
            setBusy(false);
            toast(r.ok ? "프로필 이미지를 바꿨어요" : r.error, r.ok ? "info" : "error");
          }}
        />
      </label>
    </div>
  );
}

function Stat({ icon: Ico, label, value, note, onClick }: { icon: Icon; label: string; value: string; note?: string; onClick?: () => void }) {
  const body = (
    <>
      <dt className="flex items-center justify-center gap-1 text-xs text-sub">
        <Ico size={14} /> {label}
      </dt>
      <dd className="mt-2 font-display text-xl font-semibold md:text-2xl">{value}</dd>
      {note && <dd className="mt-1 text-[11px] text-sub">{note}</dd>}
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className="rounded-[20px] px-2 py-5 text-center hover:bg-ivory">{body}</button>
  ) : (
    <div className="px-2 py-5 text-center">{body}</div>
  );
}

function MenuRow({ icon: Ico, label, href, onClick, soon }: { icon: Icon; label: string; href?: string; onClick?: () => void; soon?: boolean }) {
  const inner = (
    <>
      <Ico size={20} strokeWidth={1.8} className="shrink-0" />
      <span className="flex-1 text-[15px] font-medium">{label}</span>
      {soon ? <span className="rounded-full bg-ivory px-2.5 py-1 text-[11px] text-sub">준비 중</span> : <ChevronRight size={18} className="text-sub" />}
    </>
  );
  const cls = "flex min-h-[60px] w-full items-center gap-4 px-5 text-left";
  if (soon) return <div className={`${cls} text-ink/45`} aria-disabled="true">{inner}</div>;
  if (href) return <Link href={href} className={`${cls} hover:bg-ivory`}>{inner}</Link>;
  return <button type="button" onClick={onClick} className={`${cls} hover:bg-ivory`}>{inner}</button>;
}

// --- 배너: 카탈로그의 실제 오픈 일정·라인업과 서비스 이용 방법만 보여 준다 ---

function PromoBanners({ machines, now }: { machines: Machine[]; now: number }) {
  const upcoming = machines.filter((m) => m.openAt > now).sort((a, b) => a.openAt - b.openAt)[0];
  const open = machines.filter((m) => m.openAt <= now);
  const newest = [...open].sort((a, b) => b.openAt - a.openAt)[0];
  const popular = [...open].sort((a, b) => b.popularity - a.popularity).find((m) => m.id !== newest?.id);
  const art = (m: Machine) => productById(m.lineup[0]?.productId ?? "")?.art ?? m.cover;

  const slides: { key: string; tag: string; title: string; body: string; tone: string; visual: React.ReactNode }[] = [];
  if (upcoming) {
    slides.push({
      key: "upcoming", tag: "OPEN SOON", tone: "bg-ink text-white",
      title: upcoming.name,
      body: `${brandById(upcoming.brandId)?.name ?? ""} · ${dateTime(upcoming.openAt)} 오픈 예정`,
      visual: <ProductArt art={art(upcoming)} className="h-full w-full" />,
    });
  }
  if (newest) {
    slides.push({
      key: "new", tag: "NEW ARRIVAL", tone: "bg-butter",
      title: newest.name,
      body: `가장 최근에 문을 연 ${newest.type === "kuji" ? "쿠지" : "가챠"}예요. 라인업 ${newest.lineup.length}종`,
      visual: <ProductArt art={art(newest)} className="h-full w-full" />,
    });
  }
  if (popular) {
    slides.push({
      key: "popular", tag: "MOST LOVED", tone: "bg-butter-soft",
      title: popular.name,
      body: `지금 CAPSULE POP에서 가장 인기 있는 라인업이에요.`,
      visual: <ProductArt art={art(popular)} className="h-full w-full" />,
    });
  }
  slides.push({
    key: "market", tag: "HOW TO TRADE", tone: "bg-ivory",
    title: "중복 캡슐은 교환마켓에서",
    body: "교환글 등록 → 신청 받기 → 수락하면 서로의 컬렉션으로 이동해요.",
    visual: <ArrowLeftRight size={64} strokeWidth={1.4} className="text-ink/80" />,
  });

  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const next = (i + count) % count;
    el.scrollTo({ left: (el.children[next] as HTMLElement).offsetLeft - el.offsetLeft, behavior: "smooth" });
  };

  useEffect(() => {
    if (paused || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => go(index + 1), 5000);
    return () => window.clearInterval(t);
  });

  return (
    <section
      aria-roledescription="carousel" aria-label="CAPSULE POP 소식"
      className="relative mt-8"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
    >
      <div
        ref={track}
        className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto"
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
      >
        {slides.map((s, i) => (
          <article
            key={s.key} aria-roledescription="slide" aria-label={`${i + 1} / ${count}`}
            className={`flex h-[150px] w-full shrink-0 snap-start items-center gap-4 overflow-hidden rounded-[24px] px-6 md:h-[170px] md:px-10 ${s.tone}`}
          >
            <div className="min-w-0 flex-1">
              <p className="font-display text-[11px] font-semibold tracking-widest opacity-60">{s.tag}</p>
              <h3 className="mt-1.5 line-clamp-1 text-lg font-bold md:text-2xl">{s.title}</h3>
              <p className="mt-1.5 line-clamp-2 text-xs opacity-75 md:text-sm">{s.body}</p>
            </div>
            <div className="grid h-24 w-24 shrink-0 place-items-center md:h-32 md:w-32">{s.visual}</div>
          </article>
        ))}
      </div>
      {count > 1 && (
        <div className="mt-3 flex items-center justify-center gap-3">
          <button type="button" onClick={() => go(index - 1)} aria-label="이전 배너" className="hidden h-8 w-8 place-items-center rounded-full bg-ivory hover:bg-butter-soft md:grid">
            <ChevronLeft size={16} />
          </button>
          <div className="flex gap-1.5">
            {slides.map((s, i) => (
              <button
                key={s.key} type="button" onClick={() => go(i)} aria-label={`${i + 1}번 배너 보기`} aria-current={i === index}
                className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-ink" : "w-1.5 bg-line"}`}
              />
            ))}
          </div>
          <button type="button" onClick={() => go(index + 1)} aria-label="다음 배너" className="hidden h-8 w-8 place-items-center rounded-full bg-ivory hover:bg-butter-soft md:grid">
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}

// --- 활동 내역 탭 ---

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-[22px] bg-ivory px-6 py-14 text-center">
      <p className="text-sm text-sub">{text}</p>
      <Link href="/" className="mt-4 inline-flex h-11 items-center gap-1 rounded-full bg-butter px-5 text-sm font-bold hover:bg-butter-deep">
        가챠 둘러보기 <ChevronRight size={16} />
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
    if (!data.orders.length) return <Empty text="아직 구매 내역이 없어요." />;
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
    if (!data.draws.length) return <Empty text="아직 가챠 기록이 없어요." />;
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
    if (!data.items.length) return <Empty text="컬렉션이 비어 있어요. 가챠를 뽑으면 여기에 모여요." />;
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
  if (none) return <Empty text="아직 교환 활동이 없어요." />;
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
