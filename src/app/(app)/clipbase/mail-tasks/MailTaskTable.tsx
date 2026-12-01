"use client";

import { useOptimistic, useState, useTransition } from "react";
import {
  CLIPBASE_MAIL_STATUSES,
  CLIPBASE_MAIL_STATUS_LABEL,
  CLIPBASE_MAIL_STATUS_STYLE,
  type ClipbaseMailStatus,
  type ClipbaseMailTaskRow,
} from "@/lib/clipbase";
import { deleteMailTask, setMailTaskStatus, updateMailTask, type ActionResult } from "./actions";

const inputClass =
  "w-full border border-[var(--line)] rounded-xl px-3 py-1.5 text-sm bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--text-dim)]";
const textButton = "text-xs font-medium rounded-lg px-2 py-1 text-[var(--text-dim)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]";

type Patch = { id: string; status: ClipbaseMailStatus };

/** 絞り込みと検索はブラウザ内で行い、押すたびにサーバーへ問い合わせない。 */
export default function MailTaskTable({ tasks }: { tasks: ClipbaseMailTaskRow[] }) {
  const [rows, applyStatus] = useOptimistic(tasks, (current, patch: Patch) =>
    current.map((t) => (t.id === patch.id ? { ...t, status: patch.status } : t)),
  );
  const [pending, startTransition] = useTransition();
  const [filter, setFilter] = useState<ClipbaseMailStatus | null>(null);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = (action: () => Promise<ActionResult>, opts: { optimistic?: Patch; onSuccess?: () => void } = {}) => {
    startTransition(async () => {
      if (opts.optimistic) applyStatus(opts.optimistic);
      const result = await action().catch((): ActionResult => ({
        ok: false,
        error: "保存できませんでした。通信状況を確認して、もう一度お試しください。",
      }));
      startTransition(() => {
        setError(result.ok ? null : result.error);
        if (result.ok) opts.onSuccess?.();
      });
    });
  };

  const changeStatus = (id: string, status: ClipbaseMailStatus) => {
    run(() => setMailTaskStatus(id, status), { optimistic: { id, status } });
  };

  const needle = search.trim().toLowerCase();
  const visible = rows.filter(
    (t) =>
      (filter === null || t.status === filter) &&
      (!needle || t.companyName.toLowerCase().includes(needle) || t.email.includes(needle)),
  );
  const count = (status: ClipbaseMailStatus) => rows.filter((t) => t.status === status).length;

  const pills: { value: ClipbaseMailStatus | null; label: string; count: number }[] = [
    { value: null, label: "すべて", count: rows.length },
    ...CLIPBASE_MAIL_STATUSES.map((s) => ({ value: s, label: CLIPBASE_MAIL_STATUS_LABEL[s], count: count(s) })),
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="進捗で絞り込み">
          {pills.map((p) => (
            <button
              key={p.value ?? "all"}
              type="button"
              aria-pressed={filter === p.value}
              onClick={() => setFilter(p.value)}
              className={`text-xs px-3 py-1.5 rounded-full font-medium ${
                filter === p.value
                  ? "bg-[var(--text)] text-white"
                  : "bg-[var(--surface-2)] text-[var(--text-dim)] hover:text-[var(--text)]"
              }`}
            >
              {p.label} <span className="tabular-nums">{p.count}</span>
            </button>
          ))}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="企業名・メールで検索"
          aria-label="企業名・メールで検索"
          className={`${inputClass} sm:max-w-60`}
        />
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-[var(--danger-tint)] px-4 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </p>
      )}

      <div className="overflow-x-auto border border-[var(--line)] rounded-2xl bg-[var(--surface)] shadow-sm">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="text-left text-xs font-medium tracking-wide text-[var(--text-dim)] border-b border-[var(--line)]">
              <th className="px-4 py-3">企業名</th>
              <th className="px-4 py-3">メールアドレス</th>
              <th className="px-4 py-3">進捗</th>
              <th className="px-4 py-3">登録日</th>
              <th className="px-4 py-3" aria-label="操作" />
            </tr>
          </thead>
          <tbody>
            {visible.map((t) => {
              const editing = editingId === t.id;
              const formId = `edit-${t.id}`;
              return (
                <tr key={t.id} className="border-b border-[var(--line)] last:border-0 hover:bg-[var(--surface-2)] transition-colors">
                  <td className="px-4 py-3 font-medium text-[var(--text)]">
                    {editing ? (
                      <input form={formId} name="companyName" defaultValue={t.companyName} required maxLength={100} aria-label="企業名" className={inputClass} />
                    ) : (
                      t.companyName
                    )}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-dim)]">
                    {editing ? (
                      <input form={formId} name="email" type="email" defaultValue={t.email} required maxLength={254} aria-label="メールアドレス" className={inputClass} />
                    ) : (
                      t.email
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={t.status}
                      onChange={(e) => changeStatus(t.id, e.target.value as ClipbaseMailStatus)}
                      aria-label={`${t.companyName}の進捗`}
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${CLIPBASE_MAIL_STATUS_STYLE[t.status]}`}
                    >
                      {CLIPBASE_MAIL_STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-white text-black">
                          {CLIPBASE_MAIL_STATUS_LABEL[s]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-dim)] tabular-nums whitespace-nowrap">{t.createdOn}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {editing ? (
                      <form
                        id={formId}
                        className="inline"
                        onSubmit={(e) => {
                          e.preventDefault();
                          const data = new FormData(e.currentTarget);
                          run(() => updateMailTask(t.id, data), { onSuccess: () => setEditingId(null) });
                        }}
                      >
                        <button type="submit" disabled={pending} className={`${textButton} text-[var(--accent)]`}>
                          保存
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setError(null);
                          }}
                          className={textButton}
                        >
                          キャンセル
                        </button>
                      </form>
                    ) : (
                      <>
                        <button type="button" onClick={() => setEditingId(t.id)} className={textButton}>
                          編集
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => {
                            if (confirm(`「${t.companyName}」を削除しますか？元に戻せません。`)) run(() => deleteMailTask(t.id));
                          }}
                          className={`${textButton} hover:text-[var(--danger)]`}
                        >
                          削除
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })}
            {visible.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[var(--text-dim)]">
                  {rows.length === 0 ? "まだ登録がありません。上のフォームから企業を登録してください。" : "条件に一致する企業がありません。"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
