import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminTrades } from "@/components/admin/AdminScreens";

export const metadata: Metadata = privateMetadata("거래 내역");

export default function Page() {
  return (
    <RequireLogin feature="관리자 콘솔">
      <AdminShell>
        <AdminTrades />
      </AdminShell>
    </RequireLogin>
  );
}
