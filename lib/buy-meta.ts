// 살까 말까 도우미 — 화면과 서버가 함께 쓰는 형식
export interface BuyResult {
  itemSummary: string;
  category: string;
  verdict: "buy" | "think" | "skip";
  score: number;
  summary: string;
  pairs: { id: string; reason: string }[];
  similar: { id: string; reason: string }[];
  outfits: { title: string; itemIds: string[]; reason: string }[];
  caution: string;
  closetSize: number;
}

export const VERDICT: Record<BuyResult["verdict"], { label: string; desc: string }> = {
  buy: { label: "사도 좋아요", desc: "가진 옷과 잘 어울리고 활용도가 높아요" },
  think: { label: "고민해 봐요", desc: "장점과 아쉬운 점이 함께 있어요" },
  skip: { label: "다시 생각해요", desc: "비슷한 옷이 있거나 활용도가 낮아요" },
};

export interface PurchaseCheck {
  id: string;
  image_path: string | null;
  product_name: string;
  price: number | null;
  link: string;
  ai_result: BuyResult | null;
  post_id: string | null;
  created_at: string;
}
