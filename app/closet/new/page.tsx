import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { connection } from "next/server";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { NewCloth } from "@/components/closet/ClothDetail";
import { isAiConfigured } from "@/lib/ai";

export const metadata: Metadata = privateMetadata("옷 등록");

export default async function NewClothPage() {
  await connection(); // AI 키 연결 여부를 요청 시점에 확인
  return (
    <RequireLogin feature="옷 등록">
      <NewCloth aiReady={isAiConfigured()} />
    </RequireLogin>
  );
}
