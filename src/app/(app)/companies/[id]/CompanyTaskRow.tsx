"use client";

import { useOptimistic, type ReactNode } from "react";
import { TASK_STATUS_LABEL } from "@/lib/labels";
import { runOptimistic } from "@/lib/runOptimistic";
import { updateTaskStatus } from "../actions";

type Status = "TODO" | "DOING" | "DONE";

/** タスク1行。状態ボタンは押した瞬間に切り替え、失敗したら元に戻す。 */
export default function CompanyTaskRow({
  id,
  companyId,
  title,
  status,
  detail,
}: {
  id: string;
  companyId: string;
  title: string;
  status: Status;
  detail: ReactNode;
}) {
  const [shown, setShown] = useOptimistic(status);
  const done = shown === "DONE";
  return (
    <div className="border border-[var(--line)] rounded-xl p-3 flex items-center justify-between gap-4">
      <div className="text-sm text-[var(--text)]">
        <span className={done ? "line-through text-[var(--text-dim)]" : ""}>{title}</span>
        <span className="ml-2 text-xs text-[var(--text-dim)]">{detail}</span>
      </div>
      <form
        action={async () => {
          const next: Status = done ? "TODO" : "DONE";
          setShown(next);
          await runOptimistic(() => updateTaskStatus(id, next, companyId));
        }}
      >
        <button
          type="submit"
          className={`text-xs px-2.5 py-1 rounded-full font-medium ${
            done ? "bg-[var(--accent)] text-white" : "bg-[var(--surface-2)] text-[var(--text-dim)] hover:bg-[var(--line)]"
          }`}
        >
          {TASK_STATUS_LABEL[shown]}
        </button>
      </form>
    </div>
  );
}
