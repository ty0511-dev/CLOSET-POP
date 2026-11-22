"use client";
// 마이페이지 데이터 — RLS 정책에 따라 로그인한 회원 본인의 행만 조회된다.
import { useEffect, useState } from "react";
import { supabaseBrowser } from "./supabase/client";

export interface OrderRow {
  id: string;
  machine_id: string;
  draw_count: number;
  amount: number;
  is_test: boolean;
  provider: string;
  status: "ready" | "paid" | "failed" | "cancelled";
  approved_at: string | null;
  created_at: string;
}
export interface DrawRow {
  id: string;
  order_id: string;
  machine_id: string;
  created_at: string;
  draw_results: { idx: number; product_id: string; grade: string; collection_item_id: string | null }[];
}
export interface ItemRow {
  id: string;
  product_id: string;
  grade: string;
  machine_id: string;
  acquired_by: "draw" | "trade";
  acquired_at: string;
  trade_lock: string | null;
}
export interface PostRow {
  id: string;
  title: string;
  status: string;
  created_at: string;
  item: { product_id: string; grade: string } | null;
}
export interface RequestRow {
  id: string;
  post_id: string;
  status: string;
  created_at: string;
  offer: { product_id: string; grade: string } | null;
}

export interface MemberData {
  orders: OrderRow[];
  draws: DrawRow[];
  items: ItemRow[];
  posts: PostRow[];
  requests: RequestRow[];
}

export function useMemberData(userId: string | null) {
  const [state, setState] = useState<{ userId: string | null; data: MemberData | null; error: string | null }>({ userId: null, data: null, error: null });

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    const sb = supabaseBrowser();
    Promise.all([
      sb.from("orders").select("*").order("created_at", { ascending: false }).limit(50),
      sb.from("draws").select("id, order_id, machine_id, created_at, draw_results(idx, product_id, grade, collection_item_id)").order("created_at", { ascending: false }).limit(50),
      sb.from("collection_items").select("id, product_id, grade, machine_id, acquired_by, acquired_at, trade_lock").order("acquired_at", { ascending: false }),
      sb.from("trade_posts").select("id, title, status, created_at, item:collection_items(product_id, grade)").eq("author_id", userId).order("created_at", { ascending: false }),
      sb.from("trade_requests").select("id, post_id, status, created_at, offer:collection_items(product_id, grade)").eq("requester_id", userId).order("created_at", { ascending: false }),
    ]).then(([orders, draws, items, posts, requests]) => {
      if (cancelled) return;
      const failed = [orders, draws, items, posts, requests].find((r) => r.error);
      if (failed) return setState({ userId, data: null, error: "활동 기록을 불러오지 못했어요. 잠시 후 새로고침해 주세요." });
      setState({
        userId,
        error: null,
        data: {
          orders: (orders.data ?? []) as OrderRow[],
          draws: (draws.data ?? []) as DrawRow[],
          items: (items.data ?? []) as ItemRow[],
          posts: (posts.data ?? []) as unknown as PostRow[],
          requests: (requests.data ?? []) as unknown as RequestRow[],
        },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  // 다른 회원으로 바뀐 직후에는 이전 회원 데이터를 보여 주지 않는다
  return state.userId === userId ? state : { userId, data: null, error: null };
}
