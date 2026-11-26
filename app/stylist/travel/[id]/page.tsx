import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { connection } from "next/server";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { TripDetail } from "@/components/travel/TripDetail";
import { isAiConfigured } from "@/lib/ai";

export const metadata: Metadata = privateMetadata("여행 코디");

export default async function TripPage({ params }: PageProps<"/stylist/travel/[id]">) {
  await connection();
  const { id } = await params;
  return (
    <RequireLogin feature="여행 코디">
      <TripDetail id={id} aiReady={isAiConfigured()} />
    </RequireLogin>
  );
}
