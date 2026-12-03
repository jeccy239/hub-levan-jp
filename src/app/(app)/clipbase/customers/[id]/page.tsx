import { notFound } from "next/navigation";
import HoverLink from "@/components/HoverLink";
import { formatYen } from "@/lib/labels";
import {
  CLIPBASE_RANK_LABEL,
  CLIPBASE_RANK_STYLE,
  CLIPBASE_ROLE_LABEL,
  clipbaseErrorMessage,
  fetchClipbaseUsers,
  type ClipbaseUser,
} from "@/lib/clipbaseUsers";

export const dynamic = "force-dynamic";

const card = "border border-[var(--line)] rounded-2xl p-5 bg-[var(--surface)] shadow-sm";

const fmtDateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 py-2 text-sm border-b border-[var(--line)] last:border-0">
      <div className="w-32 shrink-0 text-[var(--text-dim)]">{label}</div>
      <div className="min-w-0 text-[var(--text)] break-all">{children}</div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className={card}>
      <div className="text-xs text-[var(--text-dim)] mb-1">{label}</div>
      <div className="text-2xl font-semibold tabular-nums text-[var(--text)]">{value}</div>
      {sub && <div className="text-xs text-[var(--text-dim)] mt-1">{sub}</div>}
    </div>
  );
}

export default async function ClipbaseCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let users: ClipbaseUser[];
  try {
    users = await fetchClipbaseUsers();
  } catch (e) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-10">
        <div className="border border-[var(--gold)]/30 bg-[var(--gold-tint)] rounded-2xl p-5 text-sm text-[var(--text)]">
          {clipbaseErrorMessage(e)}
        </div>
      </div>
    );
  }

  const u = users.find((x) => x.id === id);
  if (!u) notFound();
  const backHref = u.role === "CLIENT" ? "/clipbase/customers?role=CLIENT" : "/clipbase/customers";

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-6">
      <HoverLink href={backHref} className="text-sm text-[var(--text-dim)] hover:text-[var(--text)]">
        ← {CLIPBASE_ROLE_LABEL[u.role]}一覧
      </HoverLink>

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[26px] font-semibold tracking-tight text-[var(--text)]">{u.name}</h1>
          <span
            className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium ${
              u.role === "EDITOR" ? "bg-[var(--accent-tint)] text-[var(--accent-strong)]" : "bg-[var(--gold-tint)] text-[var(--gold)]"
            }`}
          >
            {CLIPBASE_ROLE_LABEL[u.role]}
          </span>
          {u.editor && (
            <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-medium ${CLIPBASE_RANK_STYLE[u.editor.rank] ?? ""}`}>
              {CLIPBASE_RANK_LABEL[u.editor.rank] ?? u.editor.rank}
            </span>
          )}
        </div>
        {u.editor?.headline && <p className="text-[var(--text-dim)] mt-1">{u.editor.headline}</p>}
      </div>

      {u.editor && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Stat label="納品" value={`${u.editor.deliveredCount}件`} sub={`継続依頼 ${u.editor.repeatCount}件`} />
          <Stat
            label="納期遵守率"
            value={u.editor.deliveredCount > 0 ? `${Math.round(u.editor.onTimeRate * 100)}%` : "—"}
          />
          <Stat
            label="評価"
            value={u.editor.ratingCount > 0 ? u.editor.ratingAvg.toFixed(1) : "—"}
            sub={u.editor.ratingCount > 0 ? `${u.editor.ratingCount}件の評価` : "評価なし"}
          />
          <Stat label="累計支払" value={formatYen(u.editor.totalPayoutJpy)} sub="検収完了ぶん" />
        </section>
      )}

      {u.client && (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Stat label="発注" value={`${u.client.orderedCount}件`} sub="仮払い済み" />
          <Stat label="進行中" value={`${u.client.activeCount}件`} />
          <Stat label="検収済み" value={`${u.client.acceptedCount}件`} />
          <Stat label="利用額" value={formatYen(u.client.totalSpentJpy)} sub="検収完了ぶん・追加修正料込み" />
        </section>
      )}

      <section className={card}>
        <h2 className="font-semibold text-[var(--text)] mb-2">登録情報</h2>
        <Row label="名前">{u.name}</Row>
        <Row label="メールアドレス">
          <a href={`mailto:${u.email}`} className="text-[var(--accent)] hover:underline">
            {u.email}
          </a>
        </Row>
        {u.role === "CLIENT" && <Row label="会社名">{u.companyName ?? "—"}</Row>}
        <Row label="登録日時">{fmtDateTime(u.createdAt)}</Row>
        <Row label="最終ログイン">{fmtDateTime(u.lastLoginAt)}</Row>
      </section>

      {u.editor && (
        <section className={card}>
          <h2 className="font-semibold text-[var(--text)] mb-2">編集者プロフィール</h2>
          <Row label="得意ジャンル">{u.editor.genres.join("・") || "—"}</Row>
          <Row label="稼働状況">
            {u.editor.activeCount}件進行中（上限 {u.editor.capacity}件）・{u.editor.acceptingWork ? "受付中" : "受付停止中"}
          </Row>
          <Row label="運営チェック">{u.editor.probation ? "対象（最初の3件は運営が最終チェック）" : "対象外"}</Row>
        </section>
      )}

      {u.client && (
        <section className={card}>
          <h2 className="font-semibold text-[var(--text)] mb-2">取引</h2>
          <Row label="最終発注">{fmtDateTime(u.client.lastOrderedAt)}</Row>
          <Row label="継続プラン">{u.client.activePlans.join("・") || "契約なし"}</Row>
        </section>
      )}

      {u.role === "EDITOR" && !u.editor && (
        <p className="text-sm text-[var(--text-dim)]">この編集者はまだプロフィールを作成していません。</p>
      )}
    </div>
  );
}
