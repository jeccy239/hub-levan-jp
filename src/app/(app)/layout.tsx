import { Suspense } from "react";
import NotificationBell from "@/components/NotificationBell";
import Sidebar from "@/components/Sidebar";
import SidebarUser from "@/components/SidebarUser";
import { signOut } from "@/lib/auth";
import { getDisplayUser } from "@/lib/authz";

async function CurrentUser() {
  // 表示名はDBを正とする。JWTはログイン時の値のままなので、プロフィールを
  // 変更しても再ログインするまで古い名前が出てしまう。
  const shown = await getDisplayUser();
  if (!shown) return null;

  return (
    <SidebarUser
      user={{ name: shown.name, email: shown.email }}
      onSignOut={async () => {
        "use server";
        await signOut({ redirectTo: "/login" });
      }}
    />
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full md:flex bg-[var(--bg)] text-[var(--text)]">
      <Sidebar
        // スマホでは左メニューの上部バーにベルを置く（PCは右側のヘッダー）
        mobileActions={<NotificationBell />}
        // ユーザー名の取得（DB）で画面全体の表示を待たせない
        footer={
          <Suspense fallback={<div className="h-[117px] border-t border-[var(--line)]" />}>
            <CurrentUser />
          </Suspense>
        }
      />
      <div className="flex-1 min-w-0">
        <header className="hidden md:flex sticky top-0 z-30 h-14 items-center justify-end gap-2 border-b border-[var(--line)] bg-[var(--bg)]/85 px-6 backdrop-blur">
          <NotificationBell />
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
