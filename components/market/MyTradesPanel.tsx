"use client";
// 마이페이지 '교환' 탭: 받은 신청 · 진행 중 · 내가 쓴 글 · 보낸 신청 · 완료 내역
import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { productById } from "@/lib/catalog";
import { dateTime } from "@/lib/format";
import { fetchMyTrades, REQUEST_LABEL, type MyTrades, type TradePost, type TradeRequest } from "@/lib/trade";
import { ProductTile, StatusBadge } from "./TradeBits";

export function useMyTrades(userId: string | null) {
  const [state, setState] = useState<{ userId: string | null; data: MyTrades | null; error: string | null }>({ userId: null, data: null, error: null });
  useEffect(() => {
    if (!userId) return;
    let alive = true;
    fetchMyTrades(userId).then((r) => {
      if (!alive) return;
      setState(r.ok ? { userId, data: r.data, error: null } : { userId, data: null, error: r.error });
    });
    return () => {
      alive = false;
    };
  }, [userId]);
  return state.userId === userId ? state : { userId, data: null, error: null };
}

/** 탭 옆 숫자: 답을 기다리는 받은 신청 + 진행 중인 교환 */
export function tradeBadgeCount(d: MyTrades | null) {
  if (!d) return undefined;
  const waiting = d.received.filter((r) => r.status === "pending").length;
  const active = [...d.received, ...d.sent].filter((r) => r.status === "accepted").length;
  return waiting + active;
}

export function MyTradesPanel({ data, error }: { data: MyTrades | null; error: string | null }) {
  if (error) return <p className="rounded-xl bg-ivory px-5 py-4 text-sm">{error}</p>;
  if (!data) return <div className="h-48 animate-pulse rounded-[22px] bg-ivory" aria-busy="true" />;

  const received = data.received.filter((r) => r.status === "pending");
  const active = [...data.received, ...data.sent].filter((r) => r.status === "accepted");
  const myPosts = data.posts.filter((p) => p.status === "open" || p.status === "in_progress");
  const sent = data.sent.filter((r) => r.status === "pending" || r.status === "rejected" || r.status === "cancelled").slice(0, 20);
  const done = [...data.received, ...data.sent].filter((r) => r.status === "completed");

  if (!data.posts.length && !data.received.length && !data.sent.length) {
    return (
      <div className="rounded-[22px] bg-ivory px-6 py-14 text-center">
        <p className="text-sm text-sub">아직 교환 활동이 없어요. 중복으로 나온 굿즈가 있다면 교환마켓에 올려 보세요.</p>
        <div className="mt-4 flex justify-center gap-2">
          <Link href="/market" className="inline-flex h-11 items-center gap-1 rounded-full bg-white px-5 text-sm font-bold hover:bg-butter-soft">교환마켓 가기 <ChevronRight size={16} /></Link>
          <Link href="/market/new" className="inline-flex h-11 items-center gap-1 rounded-full bg-butter px-5 text-sm font-bold hover:bg-butter-deep"><Plus size={16} /> 교환글 등록</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <Block title="받은 교환 신청" count={received.length} highlight={received.length > 0} empty="답을 기다리는 신청이 없어요">
        {received.map((r) => (
          <ReqRow key={r.id} req={r} post={r.post} line={`${data.names[r.requester_id] ?? "회원"}님이 ${productName(r.product_id)}(으)로 신청했어요`} />
        ))}
      </Block>
      <Block title="교환 진행 중" count={active.length} highlight={active.length > 0} empty="진행 중인 교환이 없어요">
        {active.map((r) => (
          <ReqRow key={r.id} req={r} post={r.post} line="이전 방식으로 수락된 교환이에요. 글에서 마무리해 주세요" />
        ))}
      </Block>
      <Block title="내가 쓴 교환글" count={myPosts.length} empty="올린 교환글이 없어요">
        {myPosts.map((p) => (
          <li key={p.id}>
            <Link href={`/market/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-ivory">
              <ProductTile productId={p.product_id} className="h-12 w-12" ring={false} />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-bold">{p.title}</p>
                <p className="text-xs text-sub">{dateTime(new Date(p.created_at).getTime())} · 신청 {p.request_count}</p>
              </div>
              <StatusBadge post={p} />
            </Link>
          </li>
        ))}
      </Block>
      <Block title="보낸 교환 신청" count={data.sent.filter((r) => r.status === "pending").length} empty="보낸 신청이 없어요">
        {sent.map((r) => (
          <ReqRow key={r.id} req={r} post={r.post} line={`${r.post?.title ?? "교환글"} · ${data.names[r.post?.author_id ?? ""] ?? "회원"}`} />
        ))}
      </Block>
      <div className="md:col-span-2">
        <Block title="교환 완료 내역" count={done.length} empty="아직 완료된 교환이 없어요">
          {done.map((r) => (
            <ReqRow key={r.id} req={r} post={r.post} line={`${productName(r.post?.product_id ?? null)} ↔ ${productName(r.product_id)}`} />
          ))}
        </Block>
      </div>
    </div>
  );
}

const productName = (id: string | null) => (id ? productById(id)?.name ?? "굿즈" : "굿즈");

function Block({ title, count, empty, highlight, children }: { title: string; count: number; empty: string; highlight?: boolean; children: React.ReactNode }) {
  const items = Array.isArray(children) ? children : [children];
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 text-base font-bold">
        {title}
        <span className={`rounded-full px-2 py-0.5 font-display text-xs ${highlight ? "bg-butter text-ink" : "bg-ivory text-sub"}`}>{count}</span>
      </h2>
      {!items.filter(Boolean).length ? (
        <p className="rounded-[20px] bg-ivory px-5 py-8 text-center text-sm text-sub">{empty}</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[20px] ring-1 ring-line">{children}</ul>
      )}
    </section>
  );
}

function ReqRow({ req, post, line }: { req: TradeRequest; post: TradePost | null; line: string }) {
  return (
    <li>
      <Link href={post ? `/market/${post.id}` : "/market"} className="flex items-center gap-3 px-4 py-3 hover:bg-ivory">
        <ProductTile productId={post?.product_id} className="h-12 w-12" ring={false} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-1 text-sm font-bold">{line}</p>
          <p className="text-xs text-sub">{dateTime(new Date(req.updated_at ?? req.created_at).getTime())}</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${req.status === "accepted" ? "bg-[#FFE3D9] text-[#B4533A]" : req.status === "pending" ? "bg-butter-soft" : "bg-ivory text-sub"}`}>
          {REQUEST_LABEL[req.status]}
        </span>
      </Link>
    </li>
  );
}
