"use client";

import Image from "next/image";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type NavLink = { href: string; label: string };

type NavGroup = {
  key: string;
  label: string;
  // 表示サイズ（px）。元画像は大きいので、この幅に縮小して配信する。
  logo: { src: string; width: number; height: number };
  children: NavLink[];
};

const NAV_LINKS: NavLink[] = [
  { href: "/", label: "ダッシュボード" },
  { href: "/companies", label: "顧客管理" },
  { href: "/leads", label: "リード管理" },
  { href: "/projects", label: "案件管理" },
  { href: "/tasks", label: "タスク" },
];

const NAV_GROUPS: NavGroup[] = [
  {
    key: "clipbase",
    label: "クリップベース",
    logo: { src: "/clipbaselogo.png", width: 88, height: 15 },
    children: [{ href: "/clipbase/mail-tasks", label: "メールタスク" }],
  },
  {
    key: "webris",
    label: "WEBRIS",
    logo: { src: "/webrislogo.png", width: 71, height: 15 },
    children: [
      { href: "/webris/dashboard", label: "ダッシュボード" },
      { href: "/webris", label: "顧客一覧" },
      { href: "/sales-ai", label: "WEBRIS メール管理" },
      { href: "/blog", label: "ブログ" },
      { href: "/webris/claude-usage", label: "Claude Console API" },
    ],
  },
  {
    key: "simulator-studio",
    label: "シミュレータースタジオ",
    logo: { src: "/simulatorstudiologo.png", width: 97, height: 12 },
    children: [
      { href: "/simulator-studio", label: "契約店舗一覧" },
      { href: "/simulator-studio/demos", label: "デモページ管理" },
    ],
  },
];

/** 現在のパスに一致する子のうち、最も限定的なもの（hrefが最長）を選ぶ。
 *  "/webris" と "/webris/claude-usage" は前者が後者の接頭辞になるため、
 *  単純な startsWith だと両方が点灯してしまう。 */
function activeChildHref(pathname: string, children: { href: string }[]): string | null {
  const matches = children.filter(
    (c) => pathname === c.href || pathname.startsWith(c.href + "/"),
  );
  if (matches.length === 0) return null;
  return matches.reduce((a, b) => (b.href.length > a.href.length ? b : a)).href;
}

const linkClass = (isActive: boolean) =>
  `flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? "bg-[var(--surface)] text-[var(--text)] shadow-sm"
      : "text-[var(--text-dim)] hover:bg-[var(--surface)]/60 hover:text-[var(--text)]"
  }`;

/** 押したメニューの応答待ちを示す印。すぐ切り替わるときは出さない（globals.css で遅延表示）。 */
function PendingDot() {
  const { pending } = useLinkStatus();
  return <span aria-hidden className={`nav-pending-dot ${pending ? "is-pending" : ""}`} />;
}

function NavItemLink({ href, label, isActive }: NavLink & { isActive: boolean }) {
  return (
    <Link href={href} className={linkClass(isActive)} aria-current={isActive ? "page" : undefined}>
      {label}
      <PendingDot />
    </Link>
  );
}

export default function Sidebar({ footer }: { footer: React.ReactNode }) {
  const pathname = usePathname();
  // md未満では常設せず、上部バーのメニューボタンで開閉するドロワーにする。
  const [open, setOpen] = useState(false);
  // 手動で開閉したグループ。触っていないグループは、今いる画面を含むものだけ開く。
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  return (
    <>
      <div className="md:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--line)] bg-[var(--surface-2)] px-4">
        <Link href="/" className="block">
          <Image src="/logo_blue_02.png" alt="LEVAN ビジネスOS" width={109} height={28} className="h-7 w-auto" />
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="メニューを開く"
          aria-expanded={open}
          className="rounded-lg px-3 py-1.5 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface)]"
        >
          メニュー
        </button>
      </div>
      {open && <div className="md:hidden fixed inset-0 z-40 bg-black/30" onClick={() => setOpen(false)} aria-hidden />}
      <aside
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className={`w-60 shrink-0 h-screen flex flex-col border-r border-[var(--line)] bg-[var(--surface-2)] fixed inset-y-0 left-0 z-50 transition-transform md:sticky md:top-0 md:z-auto md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-5 py-5">
          <Link href="/" className="block">
            <Image
              src="/logo_blue_02.png"
              alt="LEVAN ビジネスOS"
              width={125}
              height={32}
              priority
              className="h-8 w-auto"
            />
          </Link>
        </div>
        <nav className="flex-1 min-h-0 overflow-y-auto px-3 pb-4 space-y-0.5">
          {NAV_LINKS.map((item) => (
            <NavItemLink
              key={item.href}
              {...item}
              isActive={pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"))}
            />
          ))}
          <div className="pt-3 space-y-1">
            {NAV_GROUPS.map((group) => {
              const activeChild = activeChildHref(pathname, group.children);
              const isOpen = toggled[group.key] ?? activeChild !== null;
              const panelId = `nav-group-${group.key}`;
              return (
                <div key={group.key}>
                  <button
                    type="button"
                    onClick={() => setToggled((t) => ({ ...t, [group.key]: !isOpen }))}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="block w-full rounded-xl px-3 py-2 text-left hover:bg-[var(--surface)]/60"
                  >
                    <span className="block text-xs font-medium text-[var(--text-dim)]">{group.label}</span>
                    <span className="mt-1.5 flex items-center justify-between gap-2">
                      {/* 名前は上の文字で伝わるため、ロゴの alt は空にする */}
                      <Image src={group.logo.src} alt="" width={group.logo.width} height={group.logo.height} loading="eager" />
                      <span
                        aria-hidden
                        className={`text-[10px] text-[var(--text-dim)] transition-transform ${isOpen ? "rotate-180" : ""}`}
                      >
                        ▼
                      </span>
                    </span>
                  </button>
                  <div id={panelId} hidden={!isOpen} className="pl-2 pt-0.5 pb-1 space-y-0.5">
                    {group.children.map((child) => (
                      <NavItemLink key={child.href} {...child} isActive={activeChild === child.href} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </nav>
        {footer}
      </aside>
    </>
  );
}
