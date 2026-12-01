"use client";

import { useDeferredValue, useMemo, useOptimistic, useState, useTransition } from "react";
import {
  CLIPBASE_MAIL_FIELDS,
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

type Change = { id: string; remove: true } | { id: string; remove?: false; patch: Partial<ClipbaseMailTaskRow> };

/** 一度に描く行数。超える分は「さらに表示」で足す（絞り込み・検索は常に全件が対象）。 */
const ROWS_PER_STEP = 100;

/** 絞り込みと検索はブラウザ内で行い、押すたびにサーバーへ問い合わせない。 */
export default function MailTaskTable({ tasks }: { tasks: ClipbaseMailTaskRow[] }) {
  const [rows, applyChange] = useOptimistic(tasks, (current, change: Change) =>
    change.remove
      ? current.filter((t) => t.id !== change.id)
      : current.map((t) => (t.id === change.id ? { ...t, ...change.patch } : t)),
  );
  const [pending, startTransition] = useTransition();
  const [filter, setFilter] = useState<ClipbaseMailStatus | null>(null);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(ROWS_PER_STEP);

  const run = (action: () => Promise<ActionResult>, change: Change, onSuccess?: () => void) => {
    startTransition(async () => {
      applyChange(change);
      const result = await action().catch((): ActionResult => ({
        ok: false,
        error: "保存できませんでした。通信状況を確認して、もう一度お試しください。",
      }));
      startTransition(() => {
        setError(result.ok ? null : result.error);
        if (result.ok) onSuccess?.();
      });
    });
  };

  const changeStatus = (id: string, status: ClipbaseMailStatus) => {
    run(() => setMailTaskStatus(id, status), { id, patch: { status } });
  };

  const needle = useDeferredValue(search.trim().toLowerCase());
  const matched = useMemo(
    () =>
      rows.filter(
        (t) =>
          (filter === null || t.status === filter) &&
          (!needle || CLIPBASE_MAIL_FIELDS.some((f) => t[f.name]?.toLowerCase().includes(needle))),
      ),
    [rows, filter, needle],
  );
  const visible = matched.slice(0, limit);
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
              onClick={() => {
                setFilter(p.value);
                setLimit(ROWS_PER_STEP);
              }}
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
          placeholder="企業名・チャンネル名などで検索"
          aria-label="企業名・チャンネル名などで検索"
          className={`${inputClass} sm:max-w-64`}
        />
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-[var(--danger-tint)] px-4 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </p>
      )}

      <div className="overflow-x-auto border border-[var(--line)] rounded-2xl bg-[var(--surface)] shadow-sm">
        <table className="w-full min-w-[980px] text-sm">
          <thead>
            <tr className="text-left text-xs font-medium tracking-wide text-[var(--text-dim)] border-b border-[var(--line)]">
              {CLIPBASE_MAIL_FIELDS.map((f) => (
                <th key={f.name} className="px-4 py-3 whitespace-nowrap">
                  {f.label}
                </th>
              ))}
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
                  {CLIPBASE_MAIL_FIELDS.map((f) => (
                    <td
                      key={f.name}
                      className={`px-4 py-3 ${f.name === "companyName" ? "font-medium text-[var(--text)]" : "text-[var(--text-dim)]"}`}
                    >
                      {editing ? (
                        <input
                          form={formId}
                          name={f.name}
                          type={f.type}
                          defaultValue={t[f.name] ?? ""}
                          required={f.required}
                          maxLength={f.maxLength}
                          aria-label={f.label}
                          className={inputClass}
                        />
                      ) : f.name === "contactFormUrl" && t.contactFormUrl ? (
                        <a
                          href={t.contactFormUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={t.contactFormUrl}
                          className="block max-w-52 truncate text-[var(--accent)] hover:underline"
                        >
                          {t.contactFormUrl.replace(/^https?:\/\//, "")}
                        </a>
                      ) : (
                        (t[f.name] ?? "—")
                      )}
                    </td>
                  ))}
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
                          const value = (name: string) => String(data.get(name) ?? "").trim();
                          const patch = {
                            companyName: value("companyName") || t.companyName,
                            channelName: value("channelName") || null,
                            email: value("email").toLowerCase() || null,
                            contactFormUrl: value("contactFormUrl") || null,
                          };
                          run(() => updateMailTask(t.id, data), { id: t.id, patch }, () => setEditingId(null));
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
                            if (confirm(`「${t.companyName}」を削除しますか？元に戻せません。`)) run(() => deleteMailTask(t.id), { id: t.id, remove: true });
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
                <td colSpan={7} className="px-4 py-8 text-center text-[var(--text-dim)]">
                  {rows.length === 0 ? "まだ登録がありません。上のフォームから企業を登録してください。" : "条件に一致する企業がありません。"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {matched.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + ROWS_PER_STEP)}
          className="mx-auto block rounded-xl px-4 py-2 text-sm font-medium bg-[var(--surface-2)] hover:bg-[var(--line)] text-[var(--text)]"
        >
          さらに表示（残り{matched.length - limit}件）
        </button>
      )}
    </section>
  );
}
