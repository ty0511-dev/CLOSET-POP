import type { Metadata } from "next";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { DrawStage } from "@/components/shop/DrawStage";

export const metadata: Metadata = {
  title: "뽑기 — CAPSULE POP",
  robots: { index: false },
};

export default async function DrawPage({ params }: PageProps<"/draw/[id]">) {
  const { id } = await params;
  return (
    <RequireLogin feature="뽑기 결과">
      <DrawStage drawId={id} />
    </RequireLogin>
  );
}
