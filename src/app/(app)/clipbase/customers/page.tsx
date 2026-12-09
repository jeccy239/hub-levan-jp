import Form from "next/form";
import HoverLink from "@/components/HoverLink";
import { formatYen } from "@/lib/labels";
import {
  CLIPBASE_PAYMENT_FEE_RATE,
  CLIPBASE_RANK_LABEL,
  CLIPBASE_RANK_STYLE,
  CLIPBASE_ROLE_LABEL,
  clipbaseEarnings,
  clipbaseErrorMessage,
  getClipbaseUsers,
  type ClipbaseRole,
  type ClipbaseUser,
} from "@/lib/clipbaseUsers";

export const dynamic = "force-dynamic";

const card = "border border-[var(--line)] rounded-2xl p-5 bg-[var(--surface)] shadow-sm";

const pill = (active: boolean) =>
  `text-xs px-3 py-1.5 rounded-full font-medium transition-all duration-200 ${
    active
      ? "bg-white/70 text-[var(--text)] backdrop-blur-xl shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
      : "text-[var(--text-dim)] hover:bg-white/30 hover:text-[var(--text)]"
  }`;

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" }) : "—");

/** 割合を「22.0%」の形で出す */
const pct = (rate: number) => `${(rate * 100).toFixed(1)}%`;

/** 日本時間の「年-月」（今月の新規登録の判定用） */
const jstMonth = (iso: string) =>
  new Date(iso).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit" });

function buildQuery(params: Record<string, string | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `?${s}` : "";
}

export default async function ClipbaseCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; q?: string }>;
}) {
  const params = await searchParams;
  const role: ClipbaseRole = params.role === "CLIENT" ? "CLIENT" : "EDITOR";
  const search = (params.q ?? "").trim();

  let users: ClipbaseUser[] = [];
  let error: string | null = null;
  try {
    users = await getClipbaseUsers();
  } catch (e) {
    error = clipbaseErrorMessage(e);
  }

  const editors = users.filter((u) => u.role === "EDITOR");
  const clients = users.filter((u) => u.role === "CLIENT");
  const thisMonth = jstMonth(new Date().toISOString());
  const newThisMonth = users.filter((u) => jstMonth(u.createdAt) === thisMonth).length;
  const accepting = editors.filter((u) => u.editor?.acceptingWork).length;
  const earnings = clipbaseEarnings(users);
  const ordering = clients.filter((u) => (u.client?.orderedCount ?? 0) > 0).length;

  const needle = search.toLowerCase();
  const rows = (role === "EDITOR" ? editors : clients).filter((u) => {
    if (!needle) return true;
    return [u.name, u.email, u.companyName ?? "", ...(u.editor?.genres ?? [])].join(" ").toLowerCase().includes(needle);
  });

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[var(--text)]">クリップベース 顧客管理</h1>
        <p className="text-[var(--text-dim)] mt-1">clipbase.levan.jp に登録している編集者（クリエイター）と依頼者（クライアント）を確認します。</p>
      </div>

      {error && (
        <div className="border border-[var(--gold)]/30 bg-[var(--gold-tint)] rounded-2xl p-5 text-sm text-[var(--text)]">
          <p className="font-medium mb-1">クリップベースとの連携が完了していません</p>
          <p className="text-[var(--text-dim)]">{error}</p>
        </div>
      )}

      {!error && (
        <>
          <section className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className={card}>
              <div className="text-xs text-[var(--text-dim)] mb-1">{CLIPBASE_ROLE_LABEL.EDITOR}</div>
              <div className="text-2xl font-semibold tabular-nums text-[var(--text)]">{editors.length}名</div>
              <div className="text-xs text-[var(--text-dim)] mt-1">受付中 {accepting}名</div>
            </div>
            <div className={card}>
              <div className="text-xs text-[var(--text-dim)] mb-1">{CLIPBASE_ROLE_LABEL.CLIENT}</div>
              <div className="text-2xl font-semibold tabular-nums text-[var(--text)]">{clients.length}名</div>
              <div className="text-xs text-[var(--text-dim)] mt-1">発注あり {ordering}名</div>
            </div>
            <div className={card}>
              <div className="text-xs text-[var(--text-dim)] mb-1">今月の新規登録</div>
              <div className="text-2xl font-semibold tabular-nums text-[var(--text)]">{newThisMonth}名</div>
            </div>
          </section>

          <section aria-label="売上と利益" className="space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className={card}>
                <div className="text-xs text-[var(--text-dim)] mb-1">流通総額</div>
                <div className="text-2xl font-semibold tabular-nums text-[var(--text)]">{formatYen(earnings.gmv)}</div>
                <div className="text-xs text-[var(--text-dim)] mt-1">依頼者の支払総額</div>
              </div>
              <div className={card}>
                <div className="text-xs text-[var(--text-dim)] mb-1">手数料売上</div>
                <div className="text-2xl font-semibold tabular-nums text-[var(--text)]">{formatYen(earnings.feeRevenue)}</div>
                <div className="text-xs text-[var(--text-dim)] mt-1">
                  依頼者5%＋クリエイター18%{earnings.takeRate !== null && `（流通の${pct(earnings.takeRate)}）`}
                </div>
              </div>
              <div className={card}>
                <div className="text-xs text-[var(--text-dim)] mb-1">決済手数料（概算）</div>
                <div className="text-2xl font-semibold tabular-nums text-[var(--text)]">{formatYen(earnings.paymentFees)}</div>
                <div className="text-xs text-[var(--text-dim)] mt-1">流通総額 × {pct(CLIPBASE_PAYMENT_FEE_RATE)}（Stripe想定）</div>
              </div>
              <div className={card}>
                <div className="text-xs text-[var(--text-dim)] mb-1">利益（概算）</div>
                <div
                  className={`text-2xl font-semibold tabular-nums ${earnings.profit < 0 ? "text-[var(--danger)]" : "text-[var(--text)]"}`}
                >
                  {formatYen(earnings.profit)}
                </div>
                <div className="text-xs text-[var(--text-dim)] mt-1">
                  手数料売上 − 決済手数料{earnings.profitRate !== null && `（流通の${pct(earnings.profitRate)}）`}
                </div>
              </div>
            </div>
            <p className="text-[11px] text-[var(--text-dim)]">
              すべて検収済みの案件の累計です（進行中・取消は含みません）。クリエイターへの支払は{" "}
              {formatYen(earnings.payouts)}。決済手数料はクリップベースに実額が記録されていないため、想定料率で計算しています。
            </p>
          </section>

          <div className="inline-flex flex-wrap gap-1 p-1 rounded-full bg-black/[0.05] backdrop-blur-xl backdrop-saturate-150 border border-white/40 shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_1px_2px_rgba(0,0,0,0.04)]">
            {(["EDITOR", "CLIENT"] as const).map((r) => (
              <HoverLink
                key={r}
                href={`/clipbase/customers${buildQuery({ role: r === "EDITOR" ? undefined : r, q: search || undefined })}`}
                className={pill(role === r)}
              >
                {CLIPBASE_ROLE_LABEL[r]} {r === "EDITOR" ? editors.length : clients.length}
              </HoverLink>
            ))}
          </div>

          <Form action="/clipbase/customers" className="border border-[var(--line)] rounded-2xl bg-[var(--surface)] shadow-sm p-4">
            {role === "CLIENT" && <input type="hidden" name="role" value="CLIENT" />}
            <div className="flex flex-wrap gap-3">
              <input
                key={search}
                name="q"
                defaultValue={search}
                placeholder={role === "EDITOR" ? "名前・メール・ジャンルで検索" : "名前・会社名・メールで検索"}
                className="flex-1 min-w-[220px] border border-[var(--line)] rounded-xl px-3.5 py-2 text-xs bg-[var(--surface)] text-[var(--text)] placeholder:text-[var(--text-dim)]"
              />
              <button
                type="submit"
                className="text-xs bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-white rounded-xl px-4 py-2 font-medium shadow-sm"
              >
                検索
              </button>
              {search && (
                <HoverLink
                  href={`/clipbase/customers${buildQuery({ role: role === "CLIENT" ? "CLIENT" : undefined })}`}
                  className="text-xs text-[var(--text-dim)] hover:text-[var(--text)] rounded-xl px-4 py-2 font-medium"
                >
                  クリア
                </HoverLink>
              )}
            </div>
          </Form>

          <div className="overflow-x-auto border border-[var(--line)] rounded-2xl bg-[var(--surface)] shadow-sm">
            {role === "EDITOR" ? <EditorTable rows={rows} /> : <ClientTable rows={rows} />}
            {rows.length === 0 && (
              <p className="px-3 py-8 text-center text-[11px] text-[var(--text-dim)]">
                {search ? "条件に一致するユーザーがいません。" : `${CLIPBASE_ROLE_LABEL[role]}はまだ登録されていません。`}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const th = "px-3 py-2 whitespace-nowrap";
const td = "px-3 py-2";
const rowClass = "border-b border-[var(--line)] last:border-0 hover:bg-[var(--surface-2)] transition-colors";

function NameCell({ u }: { u: ClipbaseUser }) {
  return (
    <td className={td}>
      <HoverLink href={`/clipbase/customers/${u.id}`} className="font-medium text-[var(--text)] hover:text-[var(--accent)]">
        {u.name}
      </HoverLink>
      <div className="text-[10px] text-[var(--text-dim)]">{u.email}</div>
    </td>
  );
}

function EditorTable({ rows }: { rows: ClipbaseUser[] }) {
  if (rows.length === 0) return null;
  return (
    <table className="w-full text-[11px]">
      <thead>
        <tr className="text-left text-[10px] font-medium tracking-wide text-[var(--text-dim)] border-b border-[var(--line)]">
          <th className={th}>{CLIPBASE_ROLE_LABEL.EDITOR}</th>
          <th className={th}>ランク</th>
          <th className={th}>得意ジャンル</th>
          <th className={`${th} text-right`}>納品</th>
          <th className={`${th} text-right`}>納期遵守率</th>
          <th className={`${th} text-right`}>評価</th>
          <th className={`${th} text-right`}>稼働</th>
          <th className={th}>受付</th>
          <th className={`${th} text-right`}>累計支払</th>
          <th className={th}>登録日</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((u) => {
          const e = u.editor;
          return (
            <tr key={u.id} className={rowClass}>
              <NameCell u={u} />
              {e ? (
                <>
                  <td className={td}>
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap ${CLIPBASE_RANK_STYLE[e.rank] ?? ""}`}>
                      {CLIPBASE_RANK_LABEL[e.rank] ?? e.rank}
                    </span>
                  </td>
                  <td className={`${td} text-[var(--text-dim)]`}>{e.genres.join("・") || "—"}</td>
                  <td className={`${td} text-right tabular-nums`}>{e.deliveredCount}件</td>
                  <td className={`${td} text-right tabular-nums`}>{e.deliveredCount > 0 ? `${Math.round(e.onTimeRate * 100)}%` : "—"}</td>
                  <td className={`${td} text-right tabular-nums`}>
                    {e.ratingCount > 0 ? `${e.ratingAvg.toFixed(1)}（${e.ratingCount}）` : "—"}
                  </td>
                  <td className={`${td} text-right tabular-nums`}>
                    {e.activeCount} / {e.capacity}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>
                    {e.acceptingWork ? (
                      <span className="text-[var(--accent-strong)]">受付中</span>
                    ) : (
                      <span className="text-[var(--text-dim)]">停止中</span>
                    )}
                    {e.probation && <div className="text-[10px] text-[var(--gold)]">運営チェック中</div>}
                  </td>
                  <td className={`${td} text-right tabular-nums whitespace-nowrap`}>{formatYen(e.totalPayoutJpy)}</td>
                </>
              ) : (
                <td colSpan={8} className={`${td} text-[var(--text-dim)]`}>
                  プロフィール未作成
                </td>
              )}
              <td className={`${td} text-[var(--text-dim)] whitespace-nowrap`}>{fmtDate(u.createdAt)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function ClientTable({ rows }: { rows: ClipbaseUser[] }) {
  if (rows.length === 0) return null;
  return (
    <table className="w-full text-[11px]">
      <thead>
        <tr className="text-left text-[10px] font-medium tracking-wide text-[var(--text-dim)] border-b border-[var(--line)]">
          <th className={th}>{CLIPBASE_ROLE_LABEL.CLIENT}</th>
          <th className={th}>会社名</th>
          <th className={`${th} text-right`}>発注</th>
          <th className={`${th} text-right`}>進行中</th>
          <th className={`${th} text-right`}>検収済み</th>
          <th className={`${th} text-right`}>利用額</th>
          <th className={th}>最終発注</th>
          <th className={th}>登録日</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((u) => {
          const c = u.client;
          return (
            <tr key={u.id} className={rowClass}>
              <NameCell u={u} />
              <td className={`${td} text-[var(--text)]`}>{u.companyName ?? "—"}</td>
              <td className={`${td} text-right tabular-nums`}>{c?.orderedCount ?? 0}件</td>
              <td className={`${td} text-right tabular-nums`}>{c?.activeCount ?? 0}件</td>
              <td className={`${td} text-right tabular-nums`}>{c?.acceptedCount ?? 0}件</td>
              <td className={`${td} text-right tabular-nums whitespace-nowrap`}>{formatYen(c?.totalSpentJpy ?? 0)}</td>
              <td className={`${td} text-[var(--text-dim)] whitespace-nowrap`}>{fmtDate(c?.lastOrderedAt ?? null)}</td>
              <td className={`${td} text-[var(--text-dim)] whitespace-nowrap`}>{fmtDate(u.createdAt)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
