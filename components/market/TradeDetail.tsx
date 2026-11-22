"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeftRight, Check, ChevronLeft, Clock, Pencil, Trash2, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { productById } from "@/lib/catalog";
import { dateTime } from "@/lib/format";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toast";
import {
  cancelRequest, confirmTrade, deletePost, fetchFreeItems, fetchNames, fetchPost, fetchRequestsForPost, isTradeDemo, REQUEST_LABEL,
  requestTrade, respondRequest, updatePost, type FreeItem, type Names, type PostInput, type TradePost, type TradeRequest,
} from "@/lib/trade";
import { Nick, ProductTile, SafetyNotice, StatusBadge, useSeriesOf } from "./TradeBits";
import { WantPicker } from "./TradeForm";

const input = "w-full rounded-2xl bg-white px-4 py-3 text-[15px] outline-none ring-1 ring-line placeholder:text-sub focus:ring-2 focus:ring-butter-deep";
const btn = "inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-bold disabled:opacity-40";

export function TradeDetail({ id }: { id: string }) {
  const router = useRouter();
  const session = useSession();
  const seriesOf = useSeriesOf();
  const me = session.user?.id ?? null;
  const [post, setPost] = useState<TradePost | null | "missing">(null);
  const [error, setError] = useState<string | null>(null);
  const [requests, setRequests] = useState<TradeRequest[]>([]);
  const [names, setNames] = useState<Names>({});
  const [free, setFree] = useState<FreeItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    const r = await fetchPost(id);
    if (!r.ok) return setError(r.error);
    if (!r.data || r.data.status === "cancelled") return setPost("missing");
    const p = r.data;
    const reqs = me ? await fetchRequestsForPost(p.id) : [];
    const n = await fetchNames([p.author_id, ...reqs.map((x) => x.requester_id)]);
    setPost(p);
    setRequests(reqs);
    setNames(n);
    if (me && me !== p.author_id) setFree(await fetchFreeItems(me));
  }, [id, me]);

  useEffect(() => {
    let alive = true;
    // 첫 로드 (이후에는 각 동작이 끝난 뒤 load()로 새로 고친다)
    Promise.resolve().then(() => {
      if (alive) void load();
    });
    return () => {
      alive = false;
    };
  }, [load]);

  /** 동작 실행 → 결과 안내 → 최신 상태로 새로고침 */
  const run = async (fn: () => Promise<{ ok: true; data?: unknown } | { ok: false; error: string }>, done: string | ((data: unknown) => string)) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok) {
      toast(r.error);
    } else {
      toast(typeof done === "function" ? done(r.data) : done);
    }
    await load();
    return r.ok;
  };

  if (error) return <p className="mx-auto mt-16 max-w-md rounded-2xl bg-ivory px-5 py-4 text-center text-sm">{error}</p>;
  if (post === null) return <div className="mx-auto mt-8 h-[60vh] max-w-[860px] animate-pulse rounded-[32px] bg-ivory" aria-busy="true" />;
  if (post === "missing") {
    return (
      <div className="mx-auto max-w-md px-4 pt-20 text-center">
        <h1 className="text-xl font-bold">교환글을 찾을 수 없어요</h1>
        <p className="mt-2 text-sm text-sub">작성자가 글을 내렸거나 없는 주소예요.</p>
        <Link href="/market" className="mt-6 inline-flex h-12 items-center rounded-full bg-butter px-6 text-sm font-bold">교환마켓으로</Link>
      </div>
    );
  }

  const product = post.product_id ? productById(post.product_id) : null;
  const isAuthor = me === post.author_id;
  const mine = requests.find((r) => r.requester_id === me && (r.status === "pending" || r.status === "accepted")) ?? requests.find((r) => r.requester_id === me);
  const accepted = requests.find((r) => r.id === post.accepted_request_id && r.status === "accepted");

  const remove = async () => {
    const pending = requests.filter((r) => r.status === "pending").length;
    const ask = pending ? `받은 신청 ${pending}건이 함께 취소돼요. 교환글을 내릴까요?` : "교환글을 내릴까요?";
    if (!window.confirm(ask)) return;
    setBusy(true);
    const r = await deletePost(post.id);
    setBusy(false);
    if (!r.ok) return toast(r.error);
    toast("교환글을 내렸어요");
    router.push("/market");
  };

  return (
    <div className="mx-auto max-w-[860px] px-4 pb-16 pt-6 md:px-8 md:pt-10">
      <Link href="/market" className="inline-flex items-center gap-1 text-sm text-sub hover:text-ink">
        <ChevronLeft size={16} /> 교환마켓
      </Link>

      <motion.article initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-[32px] bg-white p-6 shadow-[0_8px_28px_rgba(41,43,48,0.06)] ring-1 ring-line md:p-8">
        <div className="flex items-center justify-between gap-3">
          <Nick name={names[post.author_id]} />
          <StatusBadge post={post} />
        </div>
        {editing ? (
          <EditForm post={post} busy={busy} onCancel={() => setEditing(false)} onSave={async (v) => (await run(() => updatePost(post.id, v), "교환글을 고쳤어요")) && setEditing(false)} />
        ) : (
          <>
            <h1 className="mt-4 text-[22px] font-bold leading-snug md:text-[26px]">{post.title}</h1>
            <p className="mt-1 text-[13px] text-sub">{dateTime(new Date(post.created_at).getTime())} 등록</p>

            {/* 교환 구성 */}
            <div className="mt-6 grid items-center gap-4 rounded-[26px] bg-ivory p-5 sm:grid-cols-[1fr_auto_1fr]">
              <div className="flex flex-col items-center text-center">
                <p className="mb-2 text-[12px] font-bold text-sub">드려요</p>
                <ProductTile productId={post.product_id} className="h-36 w-36" />
                <p className="mt-3 font-bold">{product?.name ?? "굿즈"}</p>
                <p className="text-[12px] text-sub">{seriesOf(post.product_id, post.machine_id)}</p>
              </div>
              <ArrowLeftRight size={24} className="mx-auto rotate-90 text-butter-deep sm:rotate-0" />
              <div className="flex flex-col items-center text-center">
                <p className="mb-2 text-[12px] font-bold text-sub">원해요</p>
                {post.want_product_ids.length ? (
                  <ul className="flex flex-wrap justify-center gap-2">
                    {post.want_product_ids.map((pid) => (
                      <li key={pid} className="flex w-[84px] flex-col items-center">
                        <ProductTile productId={pid} className={post.want_product_ids.length > 2 ? "h-16 w-16" : "h-24 w-24"} />
                        <span className="mt-1.5 line-clamp-1 text-[12px] font-bold">{productById(pid)?.name ?? pid}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="grid h-36 w-36 place-items-center rounded-[20px] bg-butter-soft px-3 text-[14px] font-bold ring-1 ring-butter/60">{post.want_text || "아무거나 좋아요"}</span>
                )}
                {!!post.want_product_ids.length && post.want_text && <p className="mt-2 text-[13px] text-ink/70">{post.want_text}</p>}
              </div>
            </div>

            {post.body && <p className="mt-5 whitespace-pre-line rounded-2xl bg-ivory px-5 py-4 text-[15px] leading-relaxed">&ldquo;{post.body}&rdquo;</p>}
            {post.status !== "completed" && (
              <p className="mt-3 flex items-center gap-2 rounded-2xl bg-ivory px-5 py-3.5 text-[14px]">
                <Users size={17} className="text-butter-deep" />
                {post.request_count > 0 ? <span><b className="text-butter-deep">{post.request_count}명</b>이 교환 신청 중</span> : <span className="text-sub">아직 교환 신청이 없어요</span>}
              </p>
            )}

            {isAuthor && post.status === "open" && (
              <div className="mt-5 flex gap-2">
                <button type="button" onClick={() => setEditing(true)} className={`${btn} bg-ivory hover:bg-butter-soft`}><Pencil size={15} /> 수정</button>
                <button type="button" onClick={remove} disabled={busy} className={`${btn} bg-ivory text-[#B4533A] hover:bg-[#FFF1EC]`}><Trash2 size={15} /> 글 내리기</button>
              </div>
            )}
          </>
        )}
      </motion.article>

      <div className="mt-4">
        <SafetyNotice />
      </div>

      {isTradeDemo ? (
        <p className="mt-6 rounded-2xl bg-ivory px-5 py-6 text-center text-sm text-sub">미리보기 화면이라 교환 신청은 할 수 없어요.</p>
      ) : post.status === "completed" ? (
        <p className="mt-6 rounded-2xl bg-butter-soft px-5 py-6 text-center text-sm font-bold">교환이 완료된 글이에요 🎉</p>
      ) : null}

      {/* 작성자: 받은 신청 */}
      {isAuthor && !isTradeDemo && (
        <section className="mt-8">
          <h2 className="text-[18px] font-bold">받은 교환 신청 <span className="font-display text-butter-deep">{requests.filter((r) => r.status === "pending" || r.status === "accepted").length}</span></h2>
          {!requests.length ? (
            <EmptyBox title="아직 받은 교환 신청이 없어요" body="다른 회원이 신청하면 여기와 마이페이지에 보여요." />
          ) : (
            <ul className="mt-3 space-y-3">
              {requests.map((r) => (
                <RequestCard key={r.id} req={r} name={names[r.requester_id]} who="requester">
                  {r.status === "pending" && (
                    <div className="mt-3 flex gap-2">
                      <button type="button" disabled={busy || post.status !== "open"} onClick={() => window.confirm("수락하면 바로 교환이 완료되고 되돌릴 수 없어요. 이 신청과 교환할까요?") && run(() => respondRequest(r.id, true), "교환이 완료됐어요! 받은 굿즈가 내 컬렉션에 들어왔어요.")} className={`${btn} flex-1 bg-butter hover:bg-butter-deep`}>수락하고 교환하기</button>
                      <button type="button" disabled={busy} onClick={() => run(() => respondRequest(r.id, false), "신청을 거절했어요")} className={`${btn} flex-1 bg-ivory hover:bg-[#FFF1EC]`}>거절</button>
                    </div>
                  )}
                  {r.status === "pending" && post.status === "in_progress" && <p className="mt-2 text-[12px] text-sub">다른 신청과 교환을 진행 중이에요. 그 교환이 취소되면 다시 수락할 수 있어요.</p>}
                  {accepted?.id === r.id && <ConfirmBox req={r} role="author" busy={busy} run={run} />}
                </RequestCard>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* 다른 회원: 내 신청 또는 신청하기 */}
      {!isAuthor && !isTradeDemo && post.status !== "completed" && (
        <section className="mt-8">
          {!me ? (
            <div className="rounded-[26px] bg-ivory px-6 py-8 text-center">
              <p className="font-bold">로그인하면 교환을 신청할 수 있어요</p>
              <Link href={`/login?next=${encodeURIComponent(`/market/${post.id}`)}`} className="mt-4 inline-flex h-12 items-center rounded-full bg-butter px-7 text-[15px] font-bold hover:bg-butter-deep">로그인</Link>
            </div>
          ) : mine && (mine.status === "pending" || mine.status === "accepted") ? (
            <>
              <h2 className="text-[18px] font-bold">내 교환 신청</h2>
              <ul className="mt-3">
                <RequestCard req={mine} name={session.profile?.nickname ?? "나"} who="me">
                  {mine.status === "pending" && (
                    <button type="button" disabled={busy} onClick={() => run(() => cancelRequest(mine.id), "신청을 취소했어요")} className={`${btn} mt-3 w-full bg-ivory hover:bg-[#FFF1EC]`}>신청 취소</button>
                  )}
                  {mine.status === "accepted" && <ConfirmBox req={mine} role="requester" busy={busy} run={run} />}
                </RequestCard>
              </ul>
            </>
          ) : post.status === "open" ? (
            <ApplyForm free={free} busy={busy} onApply={(itemId, msg) => run(() => requestTrade(post.id, itemId, msg), "교환을 신청했어요. 작성자가 수락하면 바로 교환돼요.")} lastStatus={mine?.status} />
          ) : (
            <EmptyBox title="지금은 다른 회원과 교환을 진행 중이에요" body="진행 중인 교환이 취소되면 다시 신청할 수 있어요." />
          )}
        </section>
      )}
    </div>
  );
}

function EmptyBox({ title, body }: { title: string; body: string }) {
  return (
    <div className="mt-3 rounded-[26px] bg-ivory px-6 py-10 text-center">
      <p className="font-bold">{title}</p>
      <p className="mt-1 text-sm text-sub">{body}</p>
    </div>
  );
}

function RequestCard({ req, name, who, children }: { req: TradeRequest; name?: string; who: "requester" | "me"; children?: React.ReactNode }) {
  const done = req.status === "rejected" || req.status === "cancelled";
  return (
    <li className={`rounded-[24px] bg-white p-4 ring-1 ring-line ${done ? "opacity-60" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <Nick name={who === "me" ? `${name} (나)` : name} />
        <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${req.status === "accepted" ? "bg-[#FFE3D9] text-[#B4533A]" : req.status === "completed" ? "bg-butter text-ink" : "bg-ivory text-ink/70"}`}>
          {REQUEST_LABEL[req.status]}
        </span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <ProductTile productId={req.product_id} className="h-16 w-16" />
        <div className="min-w-0">
          <p className="text-[12px] text-sub">내놓은 굿즈</p>
          <p className="line-clamp-1 font-bold">{req.product_id ? productById(req.product_id)?.name ?? req.product_id : "굿즈"}</p>
          <p className="text-[11px] text-sub">{dateTime(new Date(req.created_at).getTime())}</p>
        </div>
      </div>
      {req.message && <p className="mt-3 rounded-2xl bg-ivory px-4 py-2.5 text-[14px]">{req.message}</p>}
      {children}
    </li>
  );
}

type Run = (fn: () => Promise<{ ok: true; data?: unknown } | { ok: false; error: string }>, done: string | ((data: unknown) => string)) => Promise<boolean>;

/** 수락된 교환의 최종 확인 — 두 사람이 모두 누르면 굿즈가 서로 바뀐다 */
function ConfirmBox({ req, role, busy, run }: { req: TradeRequest; role: "author" | "requester"; busy: boolean; run: Run }) {
  const meDone = role === "author" ? req.confirmed_by_author : req.confirmed_by_requester;
  const otherDone = role === "author" ? req.confirmed_by_requester : req.confirmed_by_author;
  return (
    <div className="mt-3 rounded-2xl bg-butter-soft p-4">
      <p className="text-[14px] font-bold">교환이 수락됐어요. 두 사람이 모두 최종 확인하면 굿즈가 서로 바뀌어요.</p>
      <ul className="mt-2 space-y-1 text-[13px]">
        <li className="flex items-center gap-1.5">{meDone ? <Check size={15} className="text-butter-deep" /> : <Clock size={15} className="text-sub" />} 나 {meDone ? "확인 완료" : "확인 전"}</li>
        <li className="flex items-center gap-1.5">{otherDone ? <Check size={15} className="text-butter-deep" /> : <Clock size={15} className="text-sub" />} 상대방 {otherDone ? "확인 완료" : "확인 대기 중"}</li>
      </ul>
      <div className="mt-3 flex gap-2">
        {!meDone && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => confirmTrade(req.id), (d) => (d === "completed" ? "교환이 완료됐어요! 바꾼 굿즈가 내 컬렉션에 들어왔어요." : "최종 확인했어요. 상대방이 확인하면 교환이 끝나요."))}
            className={`${btn} flex-1 bg-ink text-white hover:bg-ink/85`}
          >
            최종 교환 확인
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => window.confirm("진행 중인 교환을 취소할까요? 글은 다시 '교환 가능' 상태가 돼요.") && run(() => cancelRequest(req.id), "교환을 취소했어요")}
          className={`${btn} ${meDone ? "flex-1" : ""} bg-white hover:bg-[#FFF1EC]`}
        >
          교환 취소
        </button>
      </div>
    </div>
  );
}

function ApplyForm({ free, busy, onApply, lastStatus }: { free: FreeItem[] | null; busy: boolean; onApply: (itemId: string, msg: string) => void; lastStatus?: string }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (picked) onApply(picked, msg);
      }}
      className="rounded-[28px] bg-white p-5 ring-1 ring-line md:p-6"
    >
      <h2 className="text-[18px] font-bold">교환 신청하기</h2>
      {lastStatus === "rejected" && <p className="mt-1 text-[13px] text-sub">지난 신청은 거절됐어요. 다른 굿즈로 다시 신청할 수 있어요.</p>}
      <p className="mt-1 text-[13px] text-sub">내 컬렉션에서 내놓을 굿즈를 골라 주세요.</p>
      {!free ? (
        <div className="mt-3 h-24 animate-pulse rounded-2xl bg-ivory" />
      ) : !free.length ? (
        <div className="mt-3 rounded-2xl bg-ivory px-5 py-8 text-center">
          <p className="font-bold">교환에 쓸 수 있는 굿즈가 없어요</p>
          <p className="mt-1 text-sm text-sub">이미 다른 교환에 쓰이는 굿즈는 고를 수 없어요.</p>
          <Link href="/gacha" className="mt-4 inline-flex h-11 items-center rounded-full bg-butter px-5 text-sm font-bold hover:bg-butter-deep">가챠 둘러보기</Link>
        </div>
      ) : (
        <ul className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {free.map((it) => {
            const on = picked === it.id;
            return (
              <li key={it.id} className="shrink-0">
                <button type="button" onClick={() => setPicked(on ? null : it.id)} aria-pressed={on} className={`relative flex w-[92px] flex-col items-center rounded-[20px] p-1.5 ${on ? "bg-butter-soft ring-2 ring-butter-deep" : "bg-ivory"}`}>
                  <ProductTile productId={it.product_id} className="h-[76px] w-[76px]" ring={false} />
                  {on && <span className="absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-butter-deep text-white"><Check size={12} strokeWidth={3} /></span>}
                  <span className="mt-1 line-clamp-1 text-[11px] font-bold">{productById(it.product_id)?.name ?? it.product_id}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <textarea value={msg} onChange={(e) => setMsg(e.target.value.slice(0, 300))} rows={3} placeholder="작성자에게 남길 말 (선택)" className={`${input} mt-4 resize-none`} />
      <ul className="mt-3 space-y-1 text-[12px] text-sub">
        <li>· 신청한 굿즈는 교환이 끝나거나 신청을 취소할 때까지 다른 교환에 쓸 수 없어요.</li>
        <li>· 작성자가 수락하면 그 자리에서 교환이 완료되고 굿즈가 서로 바뀌어요.</li>
      </ul>
      <button type="submit" disabled={busy || !picked} className="mt-4 h-14 w-full rounded-full bg-butter text-[16px] font-bold hover:bg-butter-deep disabled:opacity-40">
        {busy ? "신청하는 중…" : "교환 신청하기"}
      </button>
    </form>
  );
}

function EditForm({ post, busy, onCancel, onSave }: { post: TradePost; busy: boolean; onCancel: () => void; onSave: (v: PostInput) => void }) {
  const [v, setV] = useState<PostInput>({ title: post.title, body: post.body, wantProductIds: post.want_product_ids, wantText: post.want_text });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.title.trim()) return toast("제목을 써 주세요");
        onSave(v);
      }}
      className="mt-5 space-y-4"
    >
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-bold">제목</span>
        <input value={v.title} onChange={(e) => setV({ ...v, title: e.target.value.slice(0, 60) })} className={input} />
      </label>
      <div>
        <span className="mb-1.5 block text-[13px] font-bold">원하는 굿즈</span>
        <WantPicker ids={v.wantProductIds} onIds={(ids) => setV({ ...v, wantProductIds: ids })} text={v.wantText} onText={(t) => setV({ ...v, wantText: t })} />
      </div>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-bold">교환 조건 · 설명</span>
        <textarea value={v.body} onChange={(e) => setV({ ...v, body: e.target.value.slice(0, 1000) })} rows={4} className={`${input} resize-none`} />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={`${btn} flex-1 bg-butter hover:bg-butter-deep`}>{busy ? "저장 중…" : "저장"}</button>
        <button type="button" onClick={onCancel} className={`${btn} bg-ivory`}>취소</button>
      </div>
    </form>
  );
}
