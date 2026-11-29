"use client";
// 관리자 콘솔 화면 — 대시보드 · 회원·등급 · 거래 내역 · 베스트 선정
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronRight, Gift, Headphones, Search, Send, Trophy } from "lucide-react";
import { fetchAdminListings, fetchAdminMembers, fetchAdminOrders, fetchAdminStats, kstNow, monthRange, ORDER_STATUS, prevMonth, PROVIDER, type AdminListing, type AdminMember, type AdminOrder, type AdminStats } from "@/lib/admin";
import { fetchBestPosts, timeAgo, type Post } from "@/lib/community";
import { GRADES, gradeOf } from "@/lib/grade";
import { statusLabel, won } from "@/lib/market-meta";
import { fetchSupport, sendSupport } from "@/lib/support";
import { toast } from "@/lib/toast";
import { GradeBadge } from "@/components/community/GradeBadge";
import { Banner, Button, Chip, Empty, Spinner } from "@/components/ui";

const dt = (iso: string | null) => (iso ? new Date(iso).toLocaleString("ko-KR", { year: "2-digit", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—");
const d = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("ko-KR", { year: "2-digit", month: "numeric", day: "numeric" }) : "—");

function useLoad<T>(fn: () => Promise<{ ok: true; value: T } | { ok: false; error: string }>) {
  const [state, setState] = useState<{ data: T | null; error: string | null }>({ data: null, error: null });
  useEffect(() => {
    let alive = true;
    fn().then((r) => alive && setState(r.ok ? { data: r.value, error: null } : { data: null, error: r.error }));
    return () => {
      alive = false;
    };
  }, [fn]);
  return state;
}

function Stat({ label, value, note, href }: { label: string; value: string; note?: string; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-sub">{label}</p>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
      {note && <p className="mt-1 text-xs text-sub">{note}</p>}
    </>
  );
  return href ? <Link href={href} className="block rounded-3xl bg-mist p-5 hover:ring-1 hover:ring-ink">{body}</Link> : <div className="rounded-3xl bg-mist p-5">{body}</div>;
}

// ---------------------------------------------------------------------------
// 대시보드
// ---------------------------------------------------------------------------
export function AdminDashboard() {
  const { data: s, error } = useLoad<AdminStats>(fetchAdminStats);
  const { data: members } = useLoad<AdminMember[]>(fetchAdminMembers);
  const grades = useMemo(() => {
    const list = (members ?? []).filter((m) => !m.is_admin);
    return GRADES.map((g) => ({ ...g, count: list.filter((m) => gradeOf(m.earned_points).key === g.key).length }));
  }, [members]);

  if (error) return <Banner tone="error">{error}</Banner>;
  if (!s) return <Spinner />;
  return (
    <div className="space-y-8">
      {s.support_waiting > 0 && (
        <Link href="/admin/support" className="flex items-center justify-between rounded-2xl bg-ink px-5 py-4 text-white hover:opacity-90">
          <span className="inline-flex items-center gap-2 font-bold"><Headphones size={18} /> 답장을 기다리는 문의 {s.support_waiting}건</span>
          <ChevronRight size={18} />
        </Link>
      )}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="전체 회원" value={`${s.members.toLocaleString()}명`} note={`최근 7일 +${s.members_7d}`} href="/admin/members" />
        <Stat label="등록된 옷" value={`${s.clothes.toLocaleString()}벌`} />
        <Stat label="커뮤니티 글" value={`${s.posts.toLocaleString()}개`} note={`이번 달 ${s.posts_month}개`} href="/admin/best" />
        <Stat label="판매 중 / 판매 완료" value={`${s.listings_selling} / ${s.listings_sold}`} href="/admin/trades" />
        <Stat label="결제 완료 주문" value={`${s.orders_paid}건`} note="토스 테스트 결제 포함" href="/admin/trades" />
        <Stat label="결제 금액 합계" value={won(Number(s.paid_amount))} note="취소된 결제 제외" href="/admin/trades" />
        <Stat label="답장 대기 문의" value={`${s.support_waiting}건`} href="/admin/support" />
      </section>
      <section>
        <h2 className="font-bold">등급별 회원 수</h2>
        <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          {grades.map((g) => (
            <li key={g.key} className="rounded-2xl p-4 ring-1 ring-line">
              <GradeBadge points={g.min} className="text-[11px]" />
              <p className="mt-2 font-display text-2xl font-bold">{g.count}명</p>
              <p className="text-xs text-sub">누적 {g.min.toLocaleString()}P 이상</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 회원·등급
// ---------------------------------------------------------------------------
type MemberSort = "new" | "points" | "posts" | "trades";
export function AdminMembers() {
  const { data, error } = useLoad<AdminMember[]>(fetchAdminMembers);
  const [q, setQ] = useState("");
  const [grade, setGrade] = useState<string>("all");
  const [sort, setSort] = useState<MemberSort>("new");
  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return (data ?? [])
      .filter((m) => !k || (m.nickname ?? "").toLowerCase().includes(k) || (m.email ?? "").toLowerCase().includes(k))
      .filter((m) => grade === "all" || (grade === "admin" ? m.is_admin : !m.is_admin && gradeOf(m.earned_points).key === grade))
      .sort((a, b) =>
        sort === "points" ? b.earned_points - a.earned_points : sort === "posts" ? b.posts + b.comments - (a.posts + a.comments) : sort === "trades" ? b.sold + b.bought - (a.sold + a.bought) : b.created_at.localeCompare(a.created_at),
      );
  }, [data, q, grade, sort]);

  if (error) return <Banner tone="error">{error}</Banner>;
  if (!data) return <Spinner />;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-[220px] flex-1 md:max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="닉네임·이메일 검색" className="h-10 w-full rounded-full bg-white pl-9 pr-3 text-sm outline-none ring-1 ring-line focus:ring-ink" />
        </label>
        <select value={sort} onChange={(e) => setSort(e.target.value as MemberSort)} aria-label="정렬" className="h-10 rounded-full bg-white px-3 text-sm ring-1 ring-line">
          <option value="new">가입 최신순</option>
          <option value="points">누적 포인트순</option>
          <option value="posts">글·댓글 많은 순</option>
          <option value="trades">거래 많은 순</option>
        </select>
      </div>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
        <Chip active={grade === "all"} onClick={() => setGrade("all")}>전체 {data.length}</Chip>
        {GRADES.map((g) => <Chip key={g.key} active={grade === g.key} onClick={() => setGrade(g.key)}>{g.label}</Chip>)}
        <Chip active={grade === "admin"} onClick={() => setGrade("admin")}>운영자</Chip>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl ring-1 ring-line">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead className="bg-mist text-xs text-sub">
            <tr>
              {["회원", "이메일 · 가입", "등급", "보유 / 누적 P", "옷", "글 / 댓글", "판매 / 판매완료 / 구매", "가입일", "최근 접속"].map((h) => <th key={h} className="px-3 py-2.5 font-bold">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((m) => (
              <tr key={m.id} className="hover:bg-mist/60">
                <td className="px-3 py-2.5 font-bold">{m.nickname ?? "가입 미완료"}</td>
                <td className="px-3 py-2.5"><span className="block max-w-[200px] truncate">{m.email ?? "—"}</span><span className="text-xs text-sub">{PROVIDER[m.provider] ?? m.provider}</span></td>
                <td className="px-3 py-2.5"><GradeBadge points={m.earned_points} admin={m.is_admin} /></td>
                <td className="px-3 py-2.5 tabular-nums">{m.points.toLocaleString()} / {m.earned_points.toLocaleString()}</td>
                <td className="px-3 py-2.5 tabular-nums">{m.clothes}</td>
                <td className="px-3 py-2.5 tabular-nums">{m.posts} / {m.comments}</td>
                <td className="px-3 py-2.5 tabular-nums">{m.listings} / {m.sold} / {m.bought}</td>
                <td className="px-3 py-2.5 text-xs">{d(m.created_at)}</td>
                <td className="px-3 py-2.5 text-xs text-sub">{m.last_sign_in_at ? timeAgo(m.last_sign_in_at) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="p-6 text-center text-sm text-sub">조건에 맞는 회원이 없어요.</p>}
      </div>
      <p className="mt-2 text-xs text-mute">등급은 지금까지 번 포인트(누적) 기준: {GRADES.map((g) => `${g.label} ${g.min.toLocaleString()}P`).join(" · ")}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 거래 내역
// ---------------------------------------------------------------------------
export function AdminTrades() {
  const [tab, setTab] = useState<"orders" | "listings">("orders");
  const orders = useLoad<AdminOrder[]>(fetchAdminOrders);
  const listings = useLoad<AdminListing[]>(fetchAdminListings);
  const [ostatus, setOstatus] = useState<string>("all");
  const [lstatus, setLstatus] = useState<string>("all");

  const error = orders.error ?? listings.error;
  if (error) return <Banner tone="error">{error}</Banner>;
  if (!orders.data || !listings.data) return <Spinner />;
  const o = orders.data.filter((x) => ostatus === "all" || x.status === ostatus);
  const l = listings.data.filter((x) => lstatus === "all" || x.status === lstatus);
  const paid = orders.data.filter((x) => x.status === "paid");

  return (
    <div>
      <div className="flex gap-2">
        <Chip active={tab === "orders"} onClick={() => setTab("orders")}>결제 주문 {orders.data.length}</Chip>
        <Chip active={tab === "listings"} onClick={() => setTab("listings")}>판매글 {listings.data.length}</Chip>
      </div>

      {tab === "orders" ? (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="no-scrollbar flex gap-2 overflow-x-auto">
              {["all", "paid", "cancelled", "ready", "failed"].map((k) => (
                <Chip key={k} active={ostatus === k} onClick={() => setOstatus(k)}>{k === "all" ? "전체" : ORDER_STATUS[k as AdminOrder["status"]]}</Chip>
              ))}
            </div>
            <p className="text-sm text-sub">결제 완료 {paid.length}건 · {won(paid.reduce((a, b) => a + b.amount, 0))}</p>
          </div>
          <div className="mt-3 overflow-x-auto rounded-2xl ring-1 ring-line">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-mist text-xs text-sub">
                <tr>{["주문 시각", "상품", "금액", "상태", "구매자", "판매자", "승인 / 취소"].map((h) => <th key={h} className="px-3 py-2.5 font-bold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-line">
                {o.map((x) => (
                  <tr key={x.id}>
                    <td className="px-3 py-2.5 text-xs">{dt(x.created_at)}</td>
                    <td className="px-3 py-2.5">{x.listing_id ? <Link href={`/market/${x.listing_id}`} className="font-bold underline-offset-2 hover:underline">{x.title}</Link> : <span className="font-bold">{x.title}</span>}</td>
                    <td className="px-3 py-2.5 tabular-nums">{won(x.amount)}</td>
                    <td className="px-3 py-2.5"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${x.status === "paid" ? "bg-ink text-white" : "bg-mist"}`}>{ORDER_STATUS[x.status]}</span></td>
                    <td className="px-3 py-2.5">{x.buyer_nickname ?? "탈퇴 회원"}</td>
                    <td className="px-3 py-2.5">{x.seller_nickname ?? "탈퇴 회원"}</td>
                    <td className="px-3 py-2.5 text-xs text-sub">{dt(x.approved_at)}{x.cancelled_at ? ` / ${dt(x.cancelled_at)}` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {o.length === 0 && <p className="p-6 text-center text-sm text-sub">주문이 없어요.</p>}
          </div>
          <p className="mt-2 text-xs text-mute">지금은 토스페이먼츠 테스트 결제라 실제 돈은 오가지 않아요. ‘결제 대기’는 결제창을 열고 끝내지 않은 주문이에요.</p>
        </>
      ) : (
        <>
          <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto">
            {["all", "selling", "reserved", "sold"].map((k) => (
              <Chip key={k} active={lstatus === k} onClick={() => setLstatus(k)}>{k === "all" ? "전체" : statusLabel(k)}</Chip>
            ))}
          </div>
          <div className="mt-3 overflow-x-auto rounded-2xl ring-1 ring-line">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-mist text-xs text-sub">
                <tr>{["등록일", "상품", "가격", "상태", "판매자", "구매자", "찜 / 채팅", "판매일"].map((h) => <th key={h} className="px-3 py-2.5 font-bold">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-line">
                {l.map((x) => (
                  <tr key={x.id}>
                    <td className="px-3 py-2.5 text-xs">{d(x.created_at)}</td>
                    <td className="px-3 py-2.5"><Link href={`/market/${x.id}`} className="font-bold underline-offset-2 hover:underline">{x.title}</Link></td>
                    <td className="px-3 py-2.5 tabular-nums">{won(x.price)}</td>
                    <td className="px-3 py-2.5"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${x.status === "sold" ? "bg-ink text-white" : "bg-mist"}`}>{statusLabel(x.status)}</span></td>
                    <td className="px-3 py-2.5">{x.seller_nickname ?? "탈퇴 회원"}</td>
                    <td className="px-3 py-2.5">{x.buyer_nickname ?? "—"}</td>
                    <td className="px-3 py-2.5 tabular-nums">{x.like_count} / {x.chat_count}</td>
                    <td className="px-3 py-2.5 text-xs">{d(x.sold_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {l.length === 0 && <p className="p-6 text-center text-sm text-sub">판매글이 없어요.</p>}
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 베스트 선정 — 지난달 1~3위 확인, 당첨 안내를 1:1 문의 채팅으로 보낸다
// ---------------------------------------------------------------------------
const winnerMessage = (y: number, m: number, rank: number, title: string) =>
  `🎉 [${y}년 ${m}월 베스트 포스팅] ${rank}위 당첨을 축하드려요!\n\n선정 글: “${title}”\n\n상품을 보내 드리려고 해요. 이 채팅으로 상품 받으실 방법을 알려 주세요. 안내 후 14일 안에 답이 없으면 당첨이 취소될 수 있어요.`;

export function AdminBest() {
  const now = kstNow();
  const last = prevMonth(now.year, now.month);
  const months = [now, last, prevMonth(last.year, last.month)];
  const [sel, setSel] = useState(1); // 기본: 지난달 (확정된 순위)
  const { year, month } = months[sel];
  const [state, setState] = useState<{ key: string; posts: Post[] | null; sent: Record<string, boolean> }>({ key: "", posts: null, sent: {} });
  const key = `${year}-${month}`;
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetchBestPosts(monthRange(year, month)).then(async (r) => {
      const posts = r.ok ? r.value : [];
      // 이미 당첨 안내를 보냈는지 (그 회원의 문의 채팅에 같은 달 안내가 있는지)
      const sent: Record<string, boolean> = {};
      await Promise.all(posts.map(async (p) => {
        const t = await fetchSupport(p.author_id);
        sent[p.id] = t.ok && t.value.some((m) => m.from_admin && m.body.includes(`[${year}년 ${month}월 베스트 포스팅]`));
      }));
      if (alive) setState({ key, posts, sent });
    });
    return () => {
      alive = false;
    };
  }, [year, month, key]);

  const posts = state.key === key ? state.posts : null;
  const sent = state.key === key ? state.sent : {};
  const isNow = year === now.year && month === now.month;

  const notify = async (p: Post, rank: number) => {
    if (!confirm(`${p.author?.nickname ?? "작성자"}님에게 ${rank}위 당첨 안내를 1:1 문의 채팅으로 보낼까요?`)) return;
    setBusy(p.id);
    const r = await sendSupport(winnerMessage(year, month, rank, p.title), p.author_id);
    setBusy(null);
    if (!r.ok) return toast(r.error, "error");
    toast("당첨 안내를 보냈어요");
    setState((s) => ({ ...s, sent: { ...s.sent, [p.id]: true } }));
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {months.map((m, i) => (
          <Chip key={`${m.year}-${m.month}`} active={sel === i} onClick={() => setSel(i)}>
            {m.year}년 {m.month}월{m.year === now.year && m.month === now.month ? " (진행 중)" : ""}
          </Chip>
        ))}
      </div>
      <p className="mt-3 text-sm text-sub">
        {isNow ? "진행 중인 달이라 순위가 바뀔 수 있어요. 당첨 안내는 달이 끝난 뒤 보내 주세요." : "확정된 순위예요. 부정 좋아요가 의심되면 글을 확인한 뒤 안내를 보내 주세요."}
      </p>

      {!posts && <Spinner />}
      {posts && posts.length === 0 && <Empty icon={<Trophy size={22} />} title="좋아요를 받은 글이 없어요" desc="이 달에는 선정할 글이 없어요." />}
      {posts && posts.length > 0 && (
        <ol className="mt-4 space-y-3">
          {posts.map((p, i) => (
            <li key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl p-4 ring-1 ring-line">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink font-display text-lg font-bold text-white">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <Link href={`/community/${p.id}`} className="block truncate font-bold underline-offset-2 hover:underline">{p.title}</Link>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-sub">
                  <span className="font-bold text-ink">{p.author?.nickname ?? "알 수 없음"}</span>
                  <GradeBadge points={p.author?.earned_points} admin={p.author?.is_admin} />
                  <span>좋아요 {p.like_count} · 댓글 {p.comment_count}</span>
                  <span>{d(p.created_at)}</span>
                </p>
              </div>
              {sent[p.id] ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-mist px-3 py-2 text-xs font-bold"><Check size={14} /> 안내 보냄</span>
              ) : (
                <Button size="sm" busy={busy === p.id} disabled={isNow} onClick={() => notify(p, i + 1)}>
                  {busy !== p.id && <Send size={14} />} 당첨 안내 보내기
                </Button>
              )}
            </li>
          ))}
        </ol>
      )}
      <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-sub"><Gift size={13} /> 당첨 안내는 회원의 고객센터 채팅으로 가요. 답장은 ‘문의 관리’ 탭에서 이어서 할 수 있어요.</p>
    </div>
  );
}
