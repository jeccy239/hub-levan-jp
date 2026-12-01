import { Suspense } from "react";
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
        // ユーザー名の取得（DB）で画面全体の表示を待たせない
        footer={
          <Suspense fallback={<div className="h-[117px] border-t border-[var(--line)]" />}>
            <CurrentUser />
          </Suspense>
        }
      />
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
