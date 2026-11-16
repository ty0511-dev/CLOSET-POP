"use client";
import { MessageCircle } from "lucide-react";
import { openSupportChat } from "./ChatWidget";

/** 상담 채팅을 여는 버튼 (서버 컴포넌트 페이지에서 사용) */
export function OpenChatButton({ className = "", children = "채팅으로 문의하기" }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" onClick={openSupportChat} className={`inline-flex items-center gap-1.5 ${className}`}>
      <MessageCircle size={16} /> {children}
    </button>
  );
}
