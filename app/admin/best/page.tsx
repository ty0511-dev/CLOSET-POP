import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminBest } from "@/components/admin/AdminScreens";

export const metadata: Metadata = privateMetadata("베스트 선정");

export default function Page() {
  return (
    <RequireLogin feature="관리자 콘솔">
      <AdminShell>
        <AdminBest />
      </AdminShell>
    </RequireLogin>
  );
}
