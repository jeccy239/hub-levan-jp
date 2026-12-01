import { prisma } from "@/lib/prisma";
import CreateMailTaskForm from "./CreateMailTaskForm";
import MailTaskTable from "./MailTaskTable";

export const dynamic = "force-dynamic";

export default async function ClipbaseMailTasksPage() {
  const tasks = await prisma.clipbaseMailTask.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[var(--text)]">クリップベース メールタスク</h1>
        <p className="text-[var(--text-dim)] mt-1">新規顧客への営業メールの送信先と進捗を管理します。</p>
      </div>

      <CreateMailTaskForm />

      <MailTaskTable
        tasks={tasks.map((t) => ({
          id: t.id,
          companyName: t.companyName,
          channelName: t.channelName,
          email: t.email,
          contactFormUrl: t.contactFormUrl,
          status: t.status,
          createdOn: t.createdAt.toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" }),
        }))}
      />
    </div>
  );
}
