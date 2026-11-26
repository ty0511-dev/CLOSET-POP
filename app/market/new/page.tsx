import type { Metadata } from "next";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { NewListing } from "@/components/market/ListingForm";

export const metadata: Metadata = { title: "판매하기 — AI CLOSET", robots: { index: false } };

export default async function NewListingPage({ searchParams }: PageProps<"/market/new">) {
  const { cloth } = await searchParams;
  return (
    <RequireLogin feature="판매하기">
      <NewListing clothId={typeof cloth === "string" ? cloth : null} />
    </RequireLogin>
  );
}
