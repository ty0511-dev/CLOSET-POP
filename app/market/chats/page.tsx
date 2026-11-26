import type { Metadata } from "next";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { ChatList } from "@/components/market/Chat";

export const metadata: Metadata = { title: "채팅 — AI CLOSET", robots: { index: false } };

export default function ChatsPage() {
  return (
    <RequireLogin feature="채팅">
      <ChatList />
    </RequireLogin>
  );
}
