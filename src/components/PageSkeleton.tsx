/** 画面の中身が届くまでの仮表示。各 loading.tsx から使う。 */
export default function PageSkeleton() {
  const block = "rounded-2xl border border-[var(--line)] bg-[var(--surface)]";
  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8 animate-pulse" role="status" aria-label="読み込み中">
      <div className="space-y-3">
        <div className="h-8 w-56 rounded-lg bg-[var(--line)]" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-[var(--surface-2)]" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-24 ${block}`} />
        ))}
      </div>
      <div className={`h-80 ${block}`} />
    </div>
  );
}
