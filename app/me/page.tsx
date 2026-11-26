import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { MePage } from "@/components/member/MePage";

export const metadata: Metadata = privateMetadata("내 정보");

export default function Page() {
  return (
    <RequireLogin feature="내 정보">
      <MePage />
    </RequireLogin>
  );
}
