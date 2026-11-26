import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { ClosetView } from "@/components/closet/ClosetView";

export const metadata: Metadata = privateMetadata("내 옷장");

export default function ClosetPage() {
  return (
    <RequireLogin feature="내 옷장">
      <ClosetView />
    </RequireLogin>
  );
}
