import { Suspense } from "react";
import Sidebar from "@/components/Sidebar";
import SidebarUser from "@/components/SidebarUser";
import { auth, signOut } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function CurrentUser() {
  const session = await auth();
  // 表示名はDBを正とする。JWTはログイン時の値のままなので、プロフィールを
  // 変更しても再ログインするまで古い名前が出てしまう。
  const user = session?.user?.id
    ? await prisma.user
        .findUnique({ where: { id: session.user.id }, select: { name: true, email: true } })
        .catch(() => null)
    : null;
  const shown = user ?? session?.user;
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
