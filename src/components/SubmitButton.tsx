"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

/**
 * Server Action を呼ぶフォームの送信ボタン。押した瞬間に無効化して反応を示し、
 * 二重送信（AI生成や承認が2回走るなど）を防ぐ。見た目は className のまま。
 */
export default function SubmitButton({ disabled, ...props }: Omit<ComponentProps<"button">, "type">) {
  const { pending } = useFormStatus();
  return <button {...props} type="submit" disabled={disabled || pending} aria-busy={pending || undefined} />;
}
