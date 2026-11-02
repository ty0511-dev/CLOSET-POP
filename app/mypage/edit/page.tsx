import type { Metadata } from "next";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { ProfileEdit } from "@/components/member/ProfileEdit";

export const metadata: Metadata = {
  title: "회원정보 수정 — CAPSULE POP",
  robots: { index: false },
};

export default function ProfileEditRoute() {
  return (
    <RequireLogin feature="회원정보 수정">
      <ProfileEdit />
    </RequireLogin>
  );
}
