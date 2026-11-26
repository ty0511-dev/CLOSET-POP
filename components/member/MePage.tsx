"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, Coins, LogOut, MessageCircle, PenLine, Settings, Trash2 } from "lucide-react";
import { signOut } from "@/lib/auth";
import { fetchPosts, timeAgo, type Post } from "@/lib/community";
import { changeAvatar, clearAvatar, deleteAccount, fetchLedger, ledgerPostId, REASON_LABEL, updateMarketing, updateNickname, type LedgerRow } from "@/lib/me";
import { useSession } from "@/lib/session";
import { toast } from "@/lib/toast";
import { Avatar } from "@/components/layout/Header";
import { Banner, Button, Container, Empty, Field, LinkButton, Spinner, inputClass } from "@/components/ui";
import { PostCard } from "@/components/community/PostBits";

type Tab = "points" | "posts" | "settings";
const TABS: { key: Tab; label: string; icon: typeof Coins }[] = [
  { key: "points", label: "포인트 내역", icon: Coins },
  { key: "posts", label: "내가 쓴 글", icon: MessageCircle },
  { key: "settings", label: "계정 설정", icon: Settings },
];

const PROVIDER_LABEL: Record<string, string> = { email: "이메일", google: "Google", kakao: "카카오" };

export function MePage() {
  const session = useSession();
  const [tab, setTab] = useState<Tab>("points");
  const p = session.profile;
  const u = session.user;
  if (!p || !u) return <Spinner />;

  return (
    <Container className="pt-10 md:pt-14">
      <p className="font-display text-xs font-semibold tracking-[0.25em] text-sub">MY PAGE</p>
      <ProfileCard />

      <div className="mt-8 flex gap-1 border-b border-line" role="tablist">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-4 py-3 text-sm font-bold transition-colors ${tab === key ? "border-ink text-ink" : "border-transparent text-sub hover:text-ink"}`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "points" && <PointHistory />}
        {tab === "posts" && <MyPosts userId={u.id} />}
        {tab === "settings" && <AccountSettings />}
      </div>
    </Container>
  );
}

function ProfileCard() {
  const session = useSession();
  const p = session.profile!;
  const u = session.user!;
  const [editing, setEditing] = useState(false);
  const [nick, setNick] = useState(p.nickname ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"nick" | "avatar" | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <section className="mt-3 flex flex-col gap-6 rounded-3xl bg-mist p-6 md:flex-row md:items-center md:justify-between md:p-8">
      <div className="flex items-center gap-5">
        <div className="relative">
          <Avatar url={p.avatar_url} size={84} />
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBusy("avatar");
            const r = await changeAvatar(f, p.avatar_url);
            setBusy(null);
            toast(r.ok ? "프로필 사진을 바꿨어요" : r.error, r.ok ? "info" : "error");
          }} />
          <button type="button" aria-label="프로필 사진 바꾸기" disabled={busy === "avatar"} onClick={() => fileRef.current?.click()} className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full bg-ink text-white ring-4 ring-mist disabled:opacity-50">
            <Camera size={15} />
          </button>
        </div>
        <div className="min-w-0">
          {editing ? (
            <form
              className="flex flex-wrap items-start gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (nick.trim() === p.nickname) return setEditing(false);
                setBusy("nick");
                const r = await updateNickname(nick);
                setBusy(null);
                if (!r.ok) return setError(r.error);
                setError(null);
                setEditing(false);
                toast("닉네임을 바꿨어요");
              }}
            >
              <div className="w-52">
                <Field label="닉네임" maxLength={12} value={nick} onChange={(e) => { setNick(e.target.value); setError(null); }} error={error} autoFocus />
              </div>
              <div className="mt-7 flex gap-1.5">
                <Button size="sm" type="submit" busy={busy === "nick"}>저장</Button>
                <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setNick(p.nickname ?? ""); setError(null); }}>취소</Button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <h1 className="truncate text-[26px] font-bold tracking-tight">{p.nickname}</h1>
                <button type="button" onClick={() => setEditing(true)} className="rounded-full p-1.5 text-sub hover:bg-white hover:text-ink" aria-label="닉네임 바꾸기"><PenLine size={15} /></button>
              </div>
              <p className="mt-1 text-sm text-sub">
                {PROVIDER_LABEL[u.provider] ?? u.provider} 계정{u.email ? ` · ${u.email}` : ""}
              </p>
              <p className="mt-0.5 text-xs text-mute">가입일 {new Date(p.created_at).toLocaleDateString("ko-KR")}</p>
              {p.avatar_url && (
                <button type="button" disabled={busy === "avatar"} onClick={async () => { setBusy("avatar"); const r = await clearAvatar(p.avatar_url); setBusy(null); toast(r.ok ? "프로필 사진을 지웠어요" : r.error, r.ok ? "info" : "error"); }} className="mt-2 text-xs text-sub underline-offset-2 hover:text-ink hover:underline">
                  프로필 사진 지우기
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <div className="rounded-2xl bg-white px-6 py-5 md:min-w-56">
        <p className="text-xs font-bold text-sub">보유 포인트</p>
        <p className="mt-1 font-display text-[34px] font-bold tracking-tight">{p.points.toLocaleString()} <span className="text-lg">P</span></p>
        <p className="mt-1 text-[11px] leading-relaxed text-mute">글 10P(하루 3회) · 댓글 2P(하루 10회) · 받은 좋아요 1P · 투표 1P</p>
      </div>
    </section>
  );
}

function PointHistory() {
  const [rows, setRows] = useState<LedgerRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetchLedger().then((r) => (r.ok ? setRows(r.value) : setError(r.error)));
  }, []);
  if (error) return <Banner tone="error">{error}</Banner>;
  if (!rows) return <Spinner />;
  if (!rows.length) return <Empty icon={<Coins size={22} />} title="아직 포인트 내역이 없어요" desc="커뮤니티에서 활동하면 포인트가 쌓여요." />;
  return (
    <ul className="divide-y divide-line rounded-3xl ring-1 ring-line">
      {rows.map((r) => {
        const postId = ledgerPostId(r);
        const inner = (
          <>
            <span>
              <span className="block text-[15px] font-bold">{REASON_LABEL[r.reason]}</span>
              <span className="text-xs text-mute">{timeAgo(r.created_at)}</span>
            </span>
            <span className="font-display text-lg font-bold">+{r.amount}P</span>
          </>
        );
        return (
          <li key={r.id}>
            {postId ? (
              <Link href={`/community/${postId}`} className="flex items-center justify-between px-5 py-4 hover:bg-mist">{inner}</Link>
            ) : (
              <div className="flex items-center justify-between px-5 py-4">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function MyPosts({ userId }: { userId: string }) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetchPosts({ kind: "all", sort: "new", page: 0, authorId: userId }).then((r) => (r.ok ? setPosts(r.value.posts) : setError(r.error)));
  }, [userId]);
  if (error) return <Banner tone="error">{error}</Banner>;
  if (!posts) return <Spinner />;
  if (!posts.length) return <Empty icon={<MessageCircle size={22} />} title="아직 쓴 글이 없어요" desc="코디를 자랑하거나 살까 말까 투표를 올려 보세요." action={<LinkButton href="/community/new"><PenLine size={17} /> 글쓰기</LinkButton>} />;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {posts.map((p) => (
        <li key={p.id}><PostCard p={p} /></li>
      ))}
    </ul>
  );
}

function AccountSettings() {
  const router = useRouter();
  const session = useSession();
  const p = session.profile!;
  const isEmail = session.user?.provider === "email";
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="max-w-xl space-y-8">
      <section>
        <h2 className="font-bold">알림</h2>
        <label className="mt-3 flex cursor-pointer items-center justify-between gap-4 rounded-2xl px-5 py-4 ring-1 ring-line">
          <span>
            <span className="block text-[15px]">이벤트·새 기능 소식 받기</span>
            <span className="text-xs text-mute">선택 사항이에요. 언제든 바꿀 수 있어요.</span>
          </span>
          <input
            type="checkbox"
            checked={p.marketing_opt_in}
            disabled={busy === "mkt"}
            onChange={async (e) => {
              setBusy("mkt");
              const r = await updateMarketing(e.target.checked);
              setBusy(null);
              toast(r.ok ? "설정을 저장했어요" : r.error, r.ok ? "info" : "error");
            }}
            className="h-5 w-5 accent-black"
          />
        </label>
      </section>

      <section>
        <h2 className="font-bold">로그인</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {isEmail && <LinkButton href="/forgot-password" variant="line" size="sm">비밀번호 재설정 메일 받기</LinkButton>}
          <Button
            variant="line"
            size="sm"
            onClick={async () => {
              await signOut();
              toast("로그아웃했어요");
              router.replace("/");
            }}
          >
            <LogOut size={14} /> 로그아웃
          </Button>
        </div>
      </section>

      <section className="border-t border-line pt-8">
        <h2 className="font-bold">회원 탈퇴</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-sub">탈퇴하면 옷장·코디·게시글·댓글·포인트가 모두 바로 삭제되고 되돌릴 수 없어요.</p>
        {!open ? (
          <Button variant="ghost" size="sm" className="mt-3" onClick={() => setOpen(true)}><Trash2 size={14} /> 탈퇴하기</Button>
        ) : (
          <form
            className="mt-4 space-y-3 rounded-2xl p-5 ring-1 ring-ink"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy("delete");
              const r = await deleteAccount(isEmail ? { password: confirmText } : { confirm: confirmText.trim() });
              setBusy(null);
              if (!r.ok) return setError(r.error);
              toast("탈퇴가 완료됐어요. 그동안 고마웠어요");
              router.replace("/");
            }}
          >
            <label className="block">
              <span className="text-[13px] font-bold">{isEmail ? "확인을 위해 비밀번호를 입력해 주세요" : "확인을 위해 '탈퇴'라고 입력해 주세요"}</span>
              <input type={isEmail ? "password" : "text"} autoComplete={isEmail ? "current-password" : "off"} value={confirmText} onChange={(e) => { setConfirmText(e.target.value); setError(null); }} placeholder={isEmail ? "비밀번호" : "탈퇴"} className={`${inputClass} mt-2`} />
            </label>
            {error && <Banner tone="error">{error}</Banner>}
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setOpen(false); setConfirmText(""); setError(null); }}>취소</Button>
              <Button type="submit" size="sm" busy={busy === "delete"} disabled={!confirmText}>영구 삭제</Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
