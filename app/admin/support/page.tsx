import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminSupport } from "@/components/support/AdminSupport";

export const metadata: Metadata = privateMetadata("문의 관리");

export default function Page() {
  return (
    <RequireLogin feature="관리자 콘솔">
      <AdminShell>
        <AdminSupport />
      </AdminShell>
    </RequireLogin>
  );
}
