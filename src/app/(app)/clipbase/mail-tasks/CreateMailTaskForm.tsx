"use client";

import { useActionState } from "react";
import { CLIPBASE_MAIL_FIELDS } from "@/lib/clipbase";
import { createMailTask, type ActionResult } from "./actions";

const inputClass =
  "w-full border border-[var(--line)] rounded-xl px-3.5 py-2.5 text-sm bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--text-dim)]";

type FormState = { result: ActionResult | null; values: Record<string, string> };

export default function CreateMailTaskForm() {
  // 入力エラー時に入力内容が消えないよう、直前の値を defaultValue に戻す
  const [state, action, pending] = useActionState(
    async (prev: FormState, formData: FormData): Promise<FormState> => {
      const result = await createMailTask(prev.result, formData);
      return {
        result,
        values: result.ok
          ? {}
          : Object.fromEntries(CLIPBASE_MAIL_FIELDS.map((f) => [f.name, String(formData.get(f.name) ?? "")])),
      };
    },
    { result: null, values: {} },
  );

  return (
    <form action={action} className="bg-[var(--surface)] border border-[var(--line)] rounded-2xl p-5 shadow-sm space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-4">
        {CLIPBASE_MAIL_FIELDS.map((f) => (
          <label key={f.name} className="space-y-1.5">
            <span className="block text-xs text-[var(--text-dim)]">
              {f.label}
              {f.required && "（必須）"}
            </span>
            <input
              name={f.name}
              type={f.type}
              required={f.required}
              maxLength={f.maxLength}
              defaultValue={state.values[f.name] ?? ""}
              placeholder={f.placeholder}
              className={inputClass}
            />
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-white rounded-xl px-5 py-2.5 text-sm font-medium shadow-sm"
        >
          {pending ? "登録中…" : "登録"}
        </button>
        <span className="text-xs text-[var(--text-dim)]">メールアドレスか問い合わせフォームのどちらかは入力してください。</span>
      </div>
      {state.result && (
        <p role="status" className={`text-sm ${state.result.ok ? "text-[var(--accent-strong)]" : "text-[var(--danger)]"}`}>
          {state.result.ok ? state.result.message : state.result.error}
        </p>
      )}
    </form>
  );
}
