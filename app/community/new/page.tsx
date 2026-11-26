import type { Metadata } from "next";
import { Suspense } from "react";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { PostForm } from "@/components/community/PostForm";

export const metadata: Metadata = { title: "글쓰기 — AI CLOSET", robots: { index: false } };

export default function NewPostPage() {
  return (
    <RequireLogin feature="글쓰기">
      <Suspense>
        <PostForm />
      </Suspense>
    </RequireLogin>
  );
}
