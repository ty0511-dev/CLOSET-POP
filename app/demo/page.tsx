import type { Metadata } from "next";
import { DemoCloset } from "@/components/demo/DemoCloset";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "예시 옷장으로 AI 코디 체험",
  description: "로그인 없이 CLOSET POP의 예시 옷장으로 AI 코디 추천을 체험해 보세요. 내 옷으로 하려면 자주 입는 옷 3~5벌만 등록하면 돼요.",
  path: "/demo",
});

export default function DemoPage() {
  return <DemoCloset />;
}
