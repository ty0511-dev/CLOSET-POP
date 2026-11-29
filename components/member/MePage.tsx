"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, Coins, Headphones, MessageCircle, PenLine, Settings, Shield } from "lucide-react";
import { checkNicknameAvailable, validateNickname, validatePassword } from "@/lib/auth";
import { fetchPosts, timeAgo, type Post } from "@/lib/community";
import { changeAvatar, changePassword, clearAvatar, deleteAccount, fetchLedger, ledgerPostId, REASON_LABEL, updateNickname, type LedgerRow } from "@/lib/me";
import { useSession } from "@/lib/session";
import { useIsAdmin } from "@/lib/support";
import { GRADES, nextGrade, useMyEarned } from "@/lib/grade";
import { GradeBadge } from "@/components/community/GradeBadge";
import { toast } from "@/lib/toast";
import { Avatar } from "@/components/layout/Header";
import { Banner, Button, Container, Empty, Field, LinkButton, SideButton, Spinner } from "@/components/ui";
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
  // 운영자 계정에는 포인트 내역이 필요 없다 — 계정 설정부터 보여 준다
  const admin = useIsAdmin(u?.id ?? null);
  const tabs = admin ? TABS.filter((t) => t.key !== "points") : TABS;
  const shown: Tab = admin && tab === "points" ? "settings" : tab;
  if (!p || !u) return <Spinner />;

  return (
    <Container className="pt-10 md:pt-14">
      <p className="font-display text-xs font-semibold tracking-[0.25em] text-sub">MY PAGE</p>
      <ProfileCard />

      <div className="mt-8 flex gap-1 border-b border-line" role="tablist">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            role="tab"
            aria-selected={shown === key}
            onClick={() => setTab(key)}
            className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-4 py-3 text-sm font-bold transition-colors ${shown === key ? "border-ink text-ink" : "border-transparent text-sub hover:text-ink"}`}
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {shown === "points" && <PointHistory />}
        {shown === "posts" && <MyPosts userId={u.id} />}
        {shown === "settings" && <AccountSettings />}
      </div>
    </Container>
  );
}

function ProfileCard() {
  const session = useSession();
  const admin = useIsAdmin(session.user?.id ?? null);
  const earned = useMyEarned(session.user?.id ?? null);
  const next = earned !== null ? nextGrade(earned) : null;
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
      {admin ? (
        <Link href="/admin/support" className="rounded-2xl bg-white px-6 py-5 hover:ring-1 hover:ring-ink md:min-w-56">
          <p className="inline-flex items-center gap-1 text-xs font-bold text-sub"><Shield size={13} /> 운영자 계정</p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-lg font-bold"><Headphones size={18} /> 문의 관리 →</p>
          <p className="mt-1 text-[11px] leading-relaxed text-mute">회원 1:1 문의를 확인하고 답장해요.</p>
        </Link>
      ) : (
      <div className="rounded-2xl bg-white px-6 py-5 md:min-w-56">
        <p className="text-xs font-bold text-sub">보유 포인트</p>
        <p className="mt-1 font-display text-[34px] font-bold tracking-tight">{p.points.toLocaleString()} <span className="text-lg">P</span></p>
        <p className="mt-1 text-[11px] leading-relaxed text-mute">글 10P(하루 3회) · 댓글 2P(하루 10회) · 받은 좋아요 1P · 투표 참여 1P</p>
        {earned !== null && (
          <div className="mt-3 border-t border-line pt-3">
            <p className="flex items-center gap-1.5 text-xs font-bold">내 등급 <GradeBadge points={earned} className="text-[11px]" /></p>
            {next ? (
              <>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-mist" role="meter" aria-valuenow={next.pct} aria-valuemin={0} aria-valuemax={100} aria-label="다음 등급까지">
                  <div className="h-full rounded-full bg-ink" style={{ width: `${next.pct}%` }} />
                </div>
                <p className="mt-1 text-[11px] text-sub">{next.grade.label}까지 {next.left.toLocaleString()}P (누적 {earned.toLocaleString()}P)</p>
              </>
            ) : (
              <p className="mt-1 text-[11px] text-sub">최고 등급이에요! (누적 {earned.toLocaleString()}P)</p>
            )}
            <p className="mt-1 text-[10px] text-mute">{GRADES.map((g) => `${g.label} ${g.min.toLocaleString()}P`).join(" · ")}</p>
          </div>
        )}
      </div>
      )}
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

function Card({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl p-6 ring-1 ring-line md:p-8">
      <h2 className="text-lg font-bold">{title}</h2>
      {desc && <p className="mt-1 text-sm text-sub">{desc}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

type PwErrors = { current?: string; next?: string; confirm?: string; form?: string };

/**
 * 계정 설정 — 프로필 사진·닉네임·비밀번호를 한 화면에서 고치고, 맨 아래 '저장' 하나로 저장한다.
 * - 프로필 사진은 고르는 즉시 반영
 * - 닉네임은 바뀐 경우에만 저장 (중복 확인 필요)
 * - 비밀번호는 칸을 하나라도 채운 경우에만 변경 (이메일 회원만)
 */
function AccountSettings() {
  const session = useSession();
  const p = session.profile!;
  const u = session.user!;
  const isEmail = u.provider === "email";
  const [nickname, setNickname] = useState(p.nickname ?? "");
  const [checked, setChecked] = useState<string | null>(p.nickname);
  const [nickError, setNickError] = useState<string | null>(null);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState<PwErrors>({});
  const [busy, setBusy] = useState(false);
  const nickChanged = nickname.trim() !== (p.nickname ?? "");
  const nickOk = checked === nickname.trim();
  const setPwField = (k: keyof typeof pw) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setPw((x) => ({ ...x, [k]: e.target.value }));
    setPwErrors({});
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const pwTouched = isEmail && Boolean(pw.current || pw.next || pw.confirm);
    if (!nickChanged && !pwTouched) return toast("변경된 내용이 없어요");

    // 1) 입력값 검사 — 하나라도 틀리면 아무것도 저장하지 않는다
    let nickErr: string | null = null;
    if (nickChanged) nickErr = validateNickname(nickname) ?? (nickOk ? null : "닉네임 중복 확인을 해 주세요.");
    const pwErr: PwErrors = {};
    if (pwTouched) {
      if (!pw.current) pwErr.current = "현재 비밀번호를 입력해 주세요.";
      const invalid = validatePassword(pw.next);
      if (invalid) pwErr.next = invalid;
      if (pw.next !== pw.confirm) pwErr.confirm = "새 비밀번호가 일치하지 않아요.";
    }
    setNickError(nickErr);
    setPwErrors(pwErr);
    if (nickErr || Object.keys(pwErr).length) return;

    // 2) 저장
    setBusy(true);
    const done: string[] = [];
    if (pwTouched) {
      const r = await changePassword(u.email!, pw.current, pw.next);
      if (!r.ok) {
        setBusy(false);
        return setPwErrors(r.error.includes("현재") ? { current: r.error } : { form: r.error });
      }
      setPw({ current: "", next: "", confirm: "" });
      done.push("비밀번호");
    }
    if (nickChanged) {
      const r = await updateNickname(nickname);
      if (!r.ok) {
        setBusy(false);
        if (done.length) toast(`${done.join("·")}는 변경했어요`);
        return setNickError(r.error);
      }
      done.push("닉네임");
    }
    setBusy(false);
    toast(`${done.join("·")}${done[done.length - 1] === "비밀번호" ? "를" : "을"} 저장했어요`);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <form noValidate onSubmit={save} className="space-y-6">
        <Card title="프로필" desc="커뮤니티와 중고마켓에 표시되는 정보예요.">
          <AvatarRow />
          <div className="mt-6">
            <Field
              label="닉네임"
              maxLength={12}
              value={nickname}
              onChange={(e) => { setNickname(e.target.value); setNickError(null); }}
              error={nickError}
              success={nickOk && nickChanged ? "사용할 수 있는 닉네임이에요." : null}
              hint="2~12자 (한글·영문·숫자·_)"
              action={
                <SideButton
                  disabled={!nickChanged}
                  onClick={async () => {
                    const invalid = validateNickname(nickname);
                    if (invalid) return setNickError(invalid);
                    const r = await checkNicknameAvailable(nickname);
                    if (!r.ok) return setNickError(r.error);
                    if (!r.value) return setNickError("이미 사용 중인 닉네임이에요.");
                    setNickError(null);
                    setChecked(nickname.trim());
                  }}
                >
                  중복 확인
                </SideButton>
              }
            />
          </div>
          <dl className="mt-6 grid grid-cols-[88px_1fr] gap-y-2 text-sm">
            <dt className="text-sub">로그인</dt>
            <dd>{PROVIDER_LABEL[u.provider] ?? u.provider} 계정</dd>
            {u.email && (
              <>
                <dt className="text-sub">이메일</dt>
                <dd className="break-all">{u.email}</dd>
              </>
            )}
            <dt className="text-sub">가입일</dt>
            <dd>{new Date(p.created_at).toLocaleDateString("ko-KR")}</dd>
          </dl>
        </Card>

        {isEmail ? (
          <Card title="비밀번호 변경" desc="바꾸지 않으려면 비워 두세요.">
            <div className="space-y-4">
              <Field label="현재 비밀번호" type="password" autoComplete="current-password" value={pw.current} onChange={setPwField("current")} error={pwErrors.current} />
              <Field label="새 비밀번호" type="password" autoComplete="new-password" placeholder="영문+숫자 포함 8자 이상" value={pw.next} onChange={setPwField("next")} error={pwErrors.next} />
              <Field label="새 비밀번호 확인" type="password" autoComplete="new-password" value={pw.confirm} onChange={setPwField("confirm")} error={pwErrors.confirm} />
              {pwErrors.form && <Banner tone="error">{pwErrors.form}</Banner>}
            </div>
          </Card>
        ) : (
          <Card title="비밀번호" desc={`${PROVIDER_LABEL[u.provider] ?? u.provider}로 로그인한 계정이라 비밀번호가 따로 없어요. ${PROVIDER_LABEL[u.provider] ?? ""} 계정 설정에서 관리해 주세요.`}>
            <p className="text-sm text-sub">로그인할 때는 로그인 화면의 ‘{PROVIDER_LABEL[u.provider] ?? u.provider}로 계속하기’를 눌러 주세요.</p>
          </Card>
        )}

        <Button type="submit" busy={busy} className="w-full">
          저장
        </Button>
      </form>

      <WithdrawCard isEmail={isEmail} />
    </div>
  );
}

function AvatarRow() {
  const session = useSession();
  const p = session.profile!;
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex items-center gap-5">
      <Avatar url={p.avatar_url} size={80} />
      <div className="flex flex-wrap gap-2">
        <label className={`inline-flex h-9 cursor-pointer items-center rounded-full bg-mist px-4 text-[13px] font-bold hover:bg-line ${busy ? "pointer-events-none opacity-60" : ""}`}>
          {busy ? "올리는 중…" : "이미지 변경"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setBusy(true);
              const r = await changeAvatar(file, p.avatar_url);
              setBusy(false);
              toast(r.ok ? "프로필 이미지를 변경했어요" : r.error, r.ok ? "info" : "error");
            }}
          />
        </label>
        {p.avatar_url && (
          <Button
            size="sm"
            variant="line"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const r = await clearAvatar(p.avatar_url);
              setBusy(false);
              toast(r.ok ? "프로필 이미지를 삭제했어요" : r.error, r.ok ? "info" : "error");
            }}
          >
            삭제
          </Button>
        )}
      </div>
    </div>
  );
}

function WithdrawCard({ isEmail }: { isEmail: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Card title="회원 탈퇴">
      {!open ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-sub">탈퇴하면 계정과 모든 활동 기록이 삭제되며 복구할 수 없어요.</p>
          <Button size="sm" variant="line" onClick={() => setOpen(true)}>탈퇴하기</Button>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!agreed) return setError("안내 사항을 확인하고 동의해 주세요.");
            if (!value.trim()) return setError(isEmail ? "비밀번호를 입력해 주세요." : "‘탈퇴’라고 입력해 주세요.");
            setBusy(true);
            const r = await deleteAccount(isEmail ? { password: value } : { confirm: value.trim() });
            setBusy(false);
            if (!r.ok) return setError(r.error);
            toast("탈퇴가 완료되었어요. 그동안 이용해 주셔서 감사해요.");
            router.replace("/");
          }}
        >
          <ul className="space-y-1.5 rounded-2xl bg-mist p-5 text-sm leading-relaxed">
            <li>· 이메일, 닉네임, 프로필 이미지, 동의 기록이 즉시 삭제돼요.</li>
            <li>· 옷장의 옷·사진, 착용 기록, 저장한 코디, 여행 계획이 모두 삭제돼요.</li>
            <li>· 게시글·댓글·투표·포인트, 중고마켓 판매글·찜·채팅도 모두 삭제돼요.</li>
            <li>· 같은 이메일로 다시 가입할 수 있지만 이전 기록은 복구되지 않아요.</li>
          </ul>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setError(null); }} className="mt-0.5 h-4 w-4 accent-black" />
            위 내용을 확인했으며 탈퇴에 동의해요.
          </label>
          <Field
            label={isEmail ? "비밀번호 확인" : "확인 문구"}
            type={isEmail ? "password" : "text"}
            autoComplete={isEmail ? "current-password" : "off"}
            placeholder={isEmail ? "현재 비밀번호" : "‘탈퇴’라고 입력"}
            value={value}
            onChange={(e) => { setValue(e.target.value); setError(null); }}
          />
          {error && <Banner tone="error">{error}</Banner>}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => { setOpen(false); setValue(""); setAgreed(false); setError(null); }}>취소</Button>
            <Button type="submit" busy={busy}>탈퇴하기</Button>
          </div>
        </form>
      )}
    </Card>
  );
}
