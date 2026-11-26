import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { ChatRoom } from "@/components/market/Chat";

export const metadata: Metadata = privateMetadata("채팅");

export default async function ChatRoomPage({ params }: PageProps<"/market/chats/[id]">) {
  const { id } = await params;
  return (
    <RequireLogin feature="채팅">
      <ChatRoom id={id} />
    </RequireLogin>
  );
}
