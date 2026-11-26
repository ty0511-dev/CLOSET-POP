import type { Metadata } from "next";
import { privateMetadata } from "@/lib/seo";
import { RequireLogin } from "@/components/auth/RequireLogin";
import { ChatList } from "@/components/market/Chat";

export const metadata: Metadata = privateMetadata("채팅");

export default function ChatsPage() {
  return (
    <RequireLogin feature="채팅">
      <ChatList />
    </RequireLogin>
  );
}
