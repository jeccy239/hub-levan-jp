"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

/**
 * 一覧の行や絞り込みボタンなど、1画面に何本も並ぶリンク用。
 * 通常の Link は画面に入った時点ですべて先読みし、一覧を開くだけで何十回も
 * サーバーを呼ぶ。こちらは触れた（ホバー・タッチ・フォーカス）1本だけを先読みする。
 */
export default function HoverLink({
  onMouseEnter,
  onTouchStart,
  onFocus,
  ...props
}: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [active, setActive] = useState(false);
  return (
    <Link
      {...props}
      prefetch={active ? null : false}
      onMouseEnter={(e) => {
        setActive(true);
        onMouseEnter?.(e);
      }}
      onTouchStart={(e) => {
        setActive(true);
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        setActive(true);
        onFocus?.(e);
      }}
    />
  );
}
