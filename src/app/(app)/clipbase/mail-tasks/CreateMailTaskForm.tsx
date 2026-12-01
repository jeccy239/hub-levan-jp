"use client";

import { useActionState } from "react";
import { createMailTask, type ActionResult } from "./actions";

const inputClass =
  "w-full border border-[var(--line)] rounded-xl px-3.5 py-2.5 text-sm bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--text-dim)]";

type FormState = { result: ActionResult | null; companyName: string; email: string };

export default function CreateMailTaskForm() {
  // 入力エラー時に入力内容が消えないよう、直前の値を defaultValue に戻す
  const [state, action, pending] = useActionState(
    async (prev: FormState, formData: FormData): Promise<FormState> => {
      const result = await createMailTask(prev.result, formData);
      return result.ok
        ? { result, companyName: "", email: "" }
        : { result, companyName: String(formData.get("companyName") ?? ""), email: String(formData.get("email") ?? "") };
    },
    { result: null, companyName: "", email: "" },
  );

  return (
    <form action={action} className="bg-[var(--surface)] border border-[var(--line)] rounded-2xl p-5 shadow-sm space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 sm:items-end">
        <label className="space-y-1.5">
          <span className="block text-xs text-[var(--text-dim)]">企業名</span>
          <input name="companyName" required maxLength={100} defaultValue={state.companyName} placeholder="株式会社〇〇" className={inputClass} />
        </label>
        <label className="space-y-1.5">
          <span className="block text-xs text-[var(--text-dim)]">メールアドレス</span>
          <input name="email" type="email" required maxLength={254} defaultValue={state.email} placeholder="info@example.com" className={inputClass} />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-white rounded-xl px-5 py-2.5 text-sm font-medium shadow-sm"
        >
          {pending ? "登録中…" : "登録"}
        </button>
      </div>
      {state.result && (
        <p role="status" className={`text-sm ${state.result.ok ? "text-[var(--accent-strong)]" : "text-[var(--danger)]"}`}>
          {state.result.ok ? state.result.message : state.result.error}
        </p>
      )}
    </form>
  );
}
