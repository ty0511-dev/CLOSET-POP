import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminMembers } from "@/components/admin/AdminScreens";

export const metadata: Metadata = privateMetadata("회원·등급 관리");

export default function Page() {
  return (
    <RequireLogin feature="관리자 콘솔">
      <AdminShell>
        <AdminMembers />
      </AdminShell>
    </RequireLogin>
  );
}
