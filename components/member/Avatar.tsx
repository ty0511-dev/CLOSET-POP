export function Avatar({ url, nickname, size = 64 }: { url: string | null | undefined; nickname: string; size?: number }) {
  return (
    <span className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-butter font-display font-semibold" style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage 공개 URL (도메인이 프로젝트마다 다름)
        <img src={url} alt={`${nickname} 프로필 이미지`} className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden>{nickname.slice(0, 1).toUpperCase()}</span>
      )}
    </span>
  );
}
