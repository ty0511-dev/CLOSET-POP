"use client";
import { useCallback, useEffect, useState } from "react";
import { MessageCircle, Plus, Search, Store, User } from "lucide-react";
import { CATEGORIES } from "@/lib/closet-meta";
import { fetchListings, SORTS, unreadTotal, type ListingCardData, type Sort } from "@/lib/market";
import { useSession } from "@/lib/session";
import { useIsAdmin } from "@/lib/support";
import { Banner, Button, Chip, Container, Empty, LinkButton, PageHead, Spinner, btnClass } from "@/components/ui";
import Link from "next/link";
import { ListingCard } from "./MarketBits";

type Filters = { category: string; q: string; onlySelling: boolean; sort: Sort };

export function MarketHome() {
  const session = useSession();
  const [f, setF] = useState<Filters>({ category: "all", q: "", onlySelling: false, sort: "new" });
  const [word, setWord] = useState("");
  const [items, setItems] = useState<ListingCardData[] | null>(null);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);

  const load = useCallback(
    (filters: Filters, p: number) =>
      fetchListings({ ...filters, page: p }).then((r) => {
        if (!r.ok) return setError(r.error);
        setError(null);
        setMore(r.value.more);
        setItems((prev) => (p === 0 ? r.value.items : [...(prev ?? []), ...r.value.items]));
      }),
    [],
  );

  // 로그인 상태가 정해진 뒤 불러와야 '내가 찜한 상품'이 맞게 표시된다
  const ready = session.status !== "loading";
  const loggedIn = Boolean(session.user);
  const admin = useIsAdmin(session.user?.id ?? null); // 운영자: 판매·채팅·내 거래 대신 관리자 거래 내역
  useEffect(() => {
    if (!ready) return;
    load(f, 0);
  }, [ready, f, load]);
  useEffect(() => {
    if (loggedIn) unreadTotal().then(setUnread);
  }, [loggedIn]);

  const change = (patch: Partial<Filters>) => {
    setItems(null);
    setPage(0);
    setF((p) => ({ ...p, ...patch }));
  };

  return (
    <Container className="pt-10 md:pt-14">
      <PageHead
        eyebrow="MARKET"
        title="중고마켓"
        desc="옷장에서 잠자는 옷을 팔고, 다른 사람의 옷을 득템하세요."
        action={
          admin ? (
            <LinkButton href="/admin/trades" variant="line"><Store size={17} /> 거래 내역 (관리자 콘솔)</LinkButton>
          ) : (
          <div className="flex flex-wrap gap-2">
            {loggedIn && (
              <>
                <Link href="/market/chats" className={btnClass("line", "md", "relative")}>
                  <MessageCircle size={17} /> 채팅
                  {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[11px] text-white ring-2 ring-white">{unread}</span>}
                </Link>
                <LinkButton href="/market/me" variant="line"><User size={17} /> 내 거래</LinkButton>
              </>
            )}
            <LinkButton href="/market/new"><Plus size={17} /> 판매하기</LinkButton>
          </div>
          )
        }
      />

      <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {[{ key: "all", label: "전체" }, ...CATEGORIES].map((c) => (
          <Chip key={c.key} active={f.category === c.key} onClick={() => change({ category: c.key })}>{c.label}</Chip>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-mist p-4 sm:flex-row sm:items-center">
        <form
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            change({ q: word });
          }}
        >
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input value={word} onChange={(e) => setWord(e.target.value)} placeholder="상품명 검색 (예: 코트, 니트)" aria-label="상품 검색" className="h-10 w-full rounded-full bg-white pl-9 pr-20 text-sm outline-none ring-1 ring-line focus:ring-ink" />
          <button type="submit" className="absolute right-1 top-1 h-8 rounded-full bg-ink px-4 text-xs font-bold text-white">검색</button>
        </form>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.onlySelling} onChange={(e) => change({ onlySelling: e.target.checked })} className="h-4 w-4 accent-black" />
            판매 완료 제외
          </label>
          <select value={f.sort} onChange={(e) => change({ sort: e.target.value as Sort })} aria-label="정렬" className="h-10 rounded-full bg-white px-3 text-sm ring-1 ring-line">
            {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {f.q && (
        <p className="mt-4 text-sm">
          <b>‘{f.q}’</b> 검색 결과{" "}
          <button type="button" className="ml-2 font-bold underline" onClick={() => { setWord(""); change({ q: "" }); }}>검색 지우기</button>
        </p>
      )}

      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {!items && !error && <Spinner />}
      {items && items.length === 0 && (
        <Empty
          icon={<Store size={22} />}
          title={f.q || f.category !== "all" ? "조건에 맞는 상품이 없어요" : "아직 올라온 상품이 없어요"}
          desc="옷장 분석에서 안 입는 옷을 찾아 첫 상품으로 올려 보세요."
          action={admin ? undefined : <LinkButton href="/market/new">판매하기</LinkButton>}
        />
      )}
      {items && items.length > 0 && (
        <>
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
            {items.map((l) => <li key={l.id}><ListingCard l={l} /></li>)}
          </ul>
          {more && (
            <div className="mt-10 text-center">
              <Button
                variant="line"
                busy={loadingMore}
                onClick={async () => {
                  setLoadingMore(true);
                  await load(f, page + 1);
                  setPage(page + 1);
                  setLoadingMore(false);
                }}
              >
                더 보기
              </Button>
            </div>
          )}
        </>
      )}
    </Container>
  );
}
