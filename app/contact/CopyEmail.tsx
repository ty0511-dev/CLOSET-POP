"use client";
import { Copy } from "lucide-react";
import { toast } from "@/lib/toast";

export function CopyEmail({ email }: { email: string }) {
  return (
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(email).then(
          () => toast("이메일 주소를 복사했어요"),
          () => toast("복사하지 못했어요. 주소를 직접 선택해 주세요", "error"),
        )
      }
      className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-5 text-sm font-bold ring-1 ring-line hover:ring-ink"
    >
      <Copy size={16} />
      주소 복사
    </button>
  );
}
