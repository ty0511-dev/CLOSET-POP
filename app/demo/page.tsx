import type { Metadata } from "next";
import { DemoCloset } from "@/components/demo/DemoCloset";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "내 옷으로 AI 코디 체험",
  description: "로그인 없이 가진 옷 사진을 최대 10벌까지 올려 AI 코디 추천을 체험해 보세요. 체험은 저장되지 않아요.",
  path: "/demo",
});

export default function DemoPage() {
  return <DemoCloset />;
}
