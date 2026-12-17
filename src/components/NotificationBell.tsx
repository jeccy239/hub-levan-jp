"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * ヘッダー右上のベル（お知らせ）。
 *
 * スマホ用とPC用のヘッダーに1つずつ置くため、取得結果はこのファイルの中で共有し、
 * 取得も1本だけ走らせる。画面を開いている間は1分おきと、タブに戻ったときに取り直す
 * （裏のタブでは取得しない）。取得は /api/notifications（通常の fetch）なので、
 * 上部の更新バーは出ない。
 */

type Item = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  occurredAt: string;
  createdAt: string;
};
type Data = { unread: number; seenAt: string | null; items: Item[] };

const POLL_MS = 60_000;
let data: Data | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function emit(next: Data) {
  data = next;
  listeners.forEach((l) => l());
}

async function refresh() {
  if (document.visibilityState !== "visible") return;
  try {
    const res = await fetch("/api/notifications", { cache: "no-store" });
    if (res.ok) emit(await res.json());
  } catch {
    // 通信できないときは前回の表示のままにする
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    void refresh();
    timer = setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    }
  };
}

const KIND_LABEL: Record<string, string> = {
  clipbase_signup: "クリップベース",
  webris_signup: "WEBRIS",
};

function timeAgo(iso: string, now: number) {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const min = Math.floor(diff / 60_000);
  if (min < 1) return "たった今";
  if (min < 60) return `${min}分前`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}時間前`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}日前`;
  return new Date(iso).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric" });
}

function BellIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  );
}

export default function NotificationBell() {
  const current = useSyncExternalStore(subscribe, () => data, () => null);
  const [open, setOpen] = useState(false);
  // 開いた時点の既読位置。パネルを開いている間は、それより新しいものを未読として強調する
  const [openedSeenAt, setOpenedSeenAt] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const unread = current?.unread ?? 0;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpenedSeenAt(current?.seenAt ?? null);
    setNow(Date.now());
    setOpen(true);
    if (current && current.unread > 0) {
      // 開いた瞬間に未読の印を消し、サーバーにも既読を記録する
      emit({ ...current, unread: 0, seenAt: new Date().toISOString() });
      void fetch("/api/notifications", { method: "POST" }).catch(() => undefined);
    }
  }

  const isUnread = (n: Item) => !openedSeenAt || n.createdAt > openedSeenAt;

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread > 0 ? `お知らせ（未読${unread}件）` : "お知らせ"}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-dim)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
      >
        <BellIcon />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-[var(--danger)] px-1 text-center text-[10px] font-semibold leading-[18px] text-white tabular-nums">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="お知らせ"
          // スマホではベルが画面の右端に無いので、画面幅いっぱい（左右16px空け）に出す
          className="fixed inset-x-4 top-16 z-50 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-lg md:absolute md:inset-x-auto md:right-0 md:top-full md:mt-2 md:w-[360px]"
        >
          <div className="border-b border-[var(--line)] px-4 py-3 text-sm font-semibold text-[var(--text)]">お知らせ</div>
          {!current ? (
            <p className="px-4 py-8 text-center text-sm text-[var(--text-dim)]">読み込み中…</p>
          ) : current.items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[var(--text-dim)]">お知らせはまだありません。</p>
          ) : (
            <ul className="max-h-[420px] divide-y divide-[var(--line)] overflow-y-auto">
              {current.items.map((n) => {
                const content = (
                  <>
                    <span className="flex items-center gap-2 text-[11px] text-[var(--text-dim)]">
                      {isUnread(n) && <span aria-label="未読" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />}
                      <span>{KIND_LABEL[n.kind] ?? "お知らせ"}</span>
                      <span>・{timeAgo(n.occurredAt, now)}</span>
                    </span>
                    <span className={`mt-0.5 block text-sm text-[var(--text)] ${isUnread(n) ? "font-semibold" : ""}`}>{n.title}</span>
                    {n.body && <span className="mt-0.5 block text-xs text-[var(--text-dim)]">{n.body}</span>}
                  </>
                );
                return (
                  <li key={n.id} className={isUnread(n) ? "bg-[var(--accent-tint)]/40" : ""}>
                    {n.href ? (
                      <Link href={n.href} onClick={() => setOpen(false)} className="block px-4 py-3 hover:bg-[var(--surface-2)]">
                        {content}
                      </Link>
                    ) : (
                      <div className="px-4 py-3">{content}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
