import HoverLink from "./HoverLink";

/** 1ページの件数。これ以下のときはページ送りを表示しない（見た目は従来どおり）。 */
export const PAGE_SIZE = 200;

export function parsePage(value: string | undefined): number {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

export default function Pager({ page, total, hrefFor }: { page: number; total: number; hrefFor: (page: number) => string }) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;
  const linkClass = "rounded-xl px-4 py-2 font-medium bg-[var(--surface-2)] hover:bg-[var(--line)] text-[var(--text)]";
  return (
    <nav aria-label="ページ送り" className="flex items-center justify-center gap-4 text-sm">
      {page > 1 && (
        <HoverLink href={hrefFor(page - 1)} className={linkClass}>
          前へ
        </HoverLink>
      )}
      <span className="tabular-nums text-[var(--text-dim)]">
        {page} / {pages}ページ（全{total.toLocaleString("ja-JP")}件）
      </span>
      {page < pages && (
        <HoverLink href={hrefFor(page + 1)} className={linkClass}>
          次へ
        </HoverLink>
      )}
    </nav>
  );
}
