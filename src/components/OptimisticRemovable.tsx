"use client";

import { createContext, useContext, useOptimistic, type ReactNode } from "react";
import { runOptimistic } from "@/lib/runOptimistic";

const RemoveAction = createContext<(() => Promise<void>) | undefined>(undefined);

/**
 * 削除・完了で消える行。押した瞬間に隠し、サーバーの処理が失敗したら元に戻る。
 * 送信中のフォームを取り外さないよう、消すのではなく hidden にしている。
 * 中に <RemoveForm> を置き、その中の送信ボタンで action が走る。
 */
export function OptimisticRemovable({
  action,
  as: Tag = "div",
  className,
  children,
}: {
  action: () => Promise<void>;
  as?: "div" | "span";
  className?: string;
  children: ReactNode;
}) {
  const [removed, setRemoved] = useOptimistic(false);
  return (
    <Tag className={className} hidden={removed}>
      <RemoveAction
        value={async () => {
          setRemoved(true);
          await runOptimistic(action);
        }}
      >
        {children}
      </RemoveAction>
    </Tag>
  );
}

export function RemoveForm({ children }: { children: ReactNode }) {
  return <form action={useContext(RemoveAction)}>{children}</form>;
}
