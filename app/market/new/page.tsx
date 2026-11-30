import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { isAiConfigured } from "@/lib/ai";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { NewListing } from "@/components/market/ListingForm";

export const metadata: Metadata = privateMetadata("판매하기");

export default async function NewListingPage({ searchParams }: PageProps<"/market/new">) {
  const { cloth, price } = await searchParams;
  const preset = typeof price === "string" && /^\d{1,8}$/.test(price) ? Number(price) : null;
  return (
    <RequireLogin feature="판매하기">
      <NewListing clothId={typeof cloth === "string" ? cloth : null} aiReady={isAiConfigured()} presetPrice={preset !== null && preset <= 10_000_000 ? preset : null} />
    </RequireLogin>
  );
}
