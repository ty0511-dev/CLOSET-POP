import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { connection } from "next/server";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { ClothDetail } from "@/components/closet/ClothDetail";
import { isAiConfigured } from "@/lib/ai";

export const metadata: Metadata = privateMetadata("옷 정보");

export default async function ClothPage({ params }: PageProps<"/closet/[id]">) {
  await connection();
  const { id } = await params;
  return (
    <RequireLogin feature="내 옷장">
      <ClothDetail id={id} aiReady={isAiConfigured()} />
    </RequireLogin>
  );
}
