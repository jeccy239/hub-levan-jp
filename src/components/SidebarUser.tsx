"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function SidebarUser({
  user,
  onSignOut,
}: {
  user: { name?: string | null; email?: string | null };
  onSignOut: () => void;
}) {
  const pathname = usePathname();
  return (
    <div className="px-3 py-4 border-t border-[var(--line)] space-y-1">
      <Link
        href="/settings/profile"
        className={`block rounded-xl px-3 py-2 transition-colors ${
          pathname === "/settings/profile" ? "bg-[var(--surface)] shadow-sm" : "hover:bg-[var(--surface)]/60"
        }`}
      >
        <span className="block text-sm font-medium text-[var(--text)] truncate">{user.name ?? user.email}</span>
        <span className="block text-[11px] text-[var(--text-dim)]">プロフィール設定</span>
      </Link>
      <form action={onSignOut}>
        <button
          type="submit"
          className="w-full text-left rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-dim)] hover:bg-[var(--surface)]/60 hover:text-[var(--text)]"
        >
          ログアウト
        </button>
      </form>
    </div>
  );
}
