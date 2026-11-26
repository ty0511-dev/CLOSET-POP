import type { Metadata } from "next";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { ChatRoom } from "@/components/market/Chat";

export const metadata: Metadata = { title: "채팅 — AI CLOSET", robots: { index: false } };

export default async function ChatRoomPage({ params }: PageProps<"/market/chats/[id]">) {
  const { id } = await params;
  return (
    <RequireLogin feature="채팅">
      <ChatRoom id={id} />
    </RequireLogin>
  );
}
