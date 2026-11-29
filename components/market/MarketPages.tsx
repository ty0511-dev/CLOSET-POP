"use client";
import { GradeBadge } from "@/components/community/GradeBadge";
// 판매자 프로필 · 내 거래(판매 상품 / 구매 내역 / 찜)
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Heart, Package, ShoppingBag, Store } from "lucide-react";
import { publicImageUrl } from "@/lib/closet-meta";
import type { Author } from "@/lib/community";
import { fetchMyMarket, fetchSeller, type ListingCardData, type MyMarketData } from "@/lib/market";
import { STATUS, won, type Listing } from "@/lib/market-meta";
import { useSession } from "@/lib/session";
import { Avatar } from "@/components/layout/Header";
import { Banner, Chip, Container, Empty, LinkButton, PageHead, Spinner } from "@/components/ui";
import { ListingCard } from "./MarketBits";

function Grid({ items }: { items: Listing[] }) {
  return (
    <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((l) => <li key={l.id}><ListingCard l={l} /></li>)}
    </ul>
  );
}

export function SellerPage({ id }: { id: string }) {
  const session = useSession();
  const [data, setData] = useState<{ seller: Author | null; listings: ListingCardData[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"on" | "sold">("on");
  const ready = session.status !== "loading";
  useEffect(() => {
    if (ready) fetchSeller(id).then((r) => (r.ok ? setData(r.value) : setError(r.error)));
  }, [ready, id]);

  if (error) return <Container className="pt-10"><Banner tone="error">{error}</Banner></Container>;
  if (!data) return <Spinner />;
  const on = data.listings.filter((l) => l.status !== "sold");
  const sold = data.listings.filter((l) => l.status === "sold");
  const shown = tab === "on" ? on : sold;
  const mine = session.user?.id === id;

  return (
    <Container className="pt-8 md:pt-12">
      <Link href="/market" className="inline-flex items-center gap-1.5 text-sm text-sub hover:text-ink"><ArrowLeft size={16} /> 중고마켓</Link>
      <div className="mt-6 flex flex-wrap items-center gap-5 border-b border-ink pb-6">
        <Avatar url={data.seller?.avatar_url ?? null} size={72} />
        <div className="flex-1">
          <p className="font-display text-xs font-semibold tracking-[0.25em] text-sub">SELLER</p>
          <h1 className="mt-1 flex items-center gap-2 text-[26px] font-bold tracking-tight">{data.seller?.nickname ?? "알 수 없는 회원"} <GradeBadge points={data.seller?.earned_points} admin={data.seller?.is_admin} className="text-[12px]" /></h1>
          <p className="mt-1 text-sm text-sub">판매 중 {on.length} · 거래 완료 {sold.length}</p>
        </div>
        {mine && <LinkButton href="/market/me" variant="line">내 거래 관리</LinkButton>}
      </div>
      <div className="mt-6 flex gap-2">
        <Chip active={tab === "on"} onClick={() => setTab("on")}>판매 중·예약 {on.length}</Chip>
        <Chip active={tab === "sold"} onClick={() => setTab("sold")}>거래 완료 {sold.length}</Chip>
      </div>
      {shown.length ? <Grid items={shown} /> : <Empty icon={<Store size={22} />} title={tab === "on" ? "판매 중인 상품이 없어요" : "거래 완료된 상품이 없어요"} />}
    </Container>
  );
}


export function MyMarket() {
  const [data, setData] = useState<MyMarketData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"selling" | "bought" | "liked">("selling");
  const [status, setStatus] = useState<"all" | Listing["status"]>("all");
  useEffect(() => {
    fetchMyMarket().then((r) => (r.ok ? setData(r.value) : setError(r.error)));
  }, []);

  const selling = (data?.selling ?? []).filter((l) => status === "all" || l.status === status);
  const soldTotal = (data?.selling ?? []).filter((l) => l.status === "sold").reduce((a, l) => a + l.price, 0);

  return (
    <Container className="pt-10 md:pt-14">
      <PageHead eyebrow="MY MARKET" title="내 거래" desc="판매 상품, 구매 내역, 찜한 상품을 한곳에서 확인해요." action={<LinkButton href="/market/new">판매하기</LinkButton>} />
      {error && <div className="mt-6"><Banner tone="error">{error}</Banner></div>}
      {!data && !error && <Spinner />}
      {data && (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            <Chip active={tab === "selling"} onClick={() => setTab("selling")}><Package size={14} className="mr-1 inline" /> 판매 상품 {data.selling.length}</Chip>
            <Chip active={tab === "bought"} onClick={() => setTab("bought")}><ShoppingBag size={14} className="mr-1 inline" /> 구매 내역 {data.bought.length}</Chip>
            <Chip active={tab === "liked"} onClick={() => setTab("liked")}><Heart size={14} className="mr-1 inline" /> 찜한 상품 {data.liked.length}</Chip>
          </div>

          {tab === "selling" && (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-mist p-3">
                {[{ key: "all" as const, label: "전체" }, ...STATUS].map((s) => (
                  <Chip key={s.key} active={status === s.key} onClick={() => setStatus(s.key)} className="h-8 px-3">
                    {s.label} {s.key === "all" ? data.selling.length : data.selling.filter((l) => l.status === s.key).length}
                  </Chip>
                ))}
                <span className="ml-auto pr-2 text-sm">판매 완료 금액 <b>{won(soldTotal).replace("나눔", "0원")}</b></span>
              </div>
              {selling.length ? (
                <Grid items={selling} />
              ) : (
                <Empty icon={<Package size={22} />} title="판매 상품이 없어요" desc="옷장 분석에서 안 입는 옷을 찾아 올려 보세요." action={<LinkButton href="/closet/report" variant="line">옷장 분석 보기</LinkButton>} />
              )}
            </>
          )}

          {tab === "bought" &&
            (data.bought.length ? (
              <ul className="mt-6 divide-y divide-line border-y border-line">
                {data.bought.map((l) => (
                  <li key={l.id}>
                    <Link href={`/market/${l.id}`} className="flex items-center gap-4 py-4 hover:bg-mist">
                      <ListingThumb l={l} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{l.title}</span>
                        <span className="block text-sm">{won(l.price)}</span>
                        <span className="block text-xs text-sub">판매자 {l.seller?.nickname ?? "알 수 없음"} · {l.sold_at ? new Date(l.sold_at).toLocaleDateString("ko-KR") : ""} 구매</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={<ShoppingBag size={22} />} title="구매 내역이 없어요" desc="판매자가 거래를 마치며 나를 구매자로 고르면 여기에 표시돼요." />
            ))}

          {tab === "liked" && (data.liked.length ? <Grid items={data.liked} /> : <Empty icon={<Heart size={22} />} title="찜한 상품이 없어요" action={<LinkButton href="/market" variant="line">마켓 둘러보기</LinkButton>} />)}
        </>
      )}
    </Container>
  );
}

function ListingThumb({ l }: { l: Listing }) {
  return (
    <span className="w-16 shrink-0 overflow-hidden rounded-xl">
      {/* eslint-disable-next-line @next/next/no-img-element -- Supabase 저장소 이미지 */}
      <img src={publicImageUrl("community", l.image_path) ?? ""} alt="" className="aspect-square w-full object-cover" />
    </span>
  );
}
