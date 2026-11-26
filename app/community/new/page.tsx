import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { PostForm } from "@/components/community/PostForm";

export const metadata: Metadata = privateMetadata("글쓰기");

export default function NewPostPage() {
  return (
    <RequireLogin feature="글쓰기">
      <Suspense>
        <PostForm />
      </Suspense>
    </RequireLogin>
  );
}
