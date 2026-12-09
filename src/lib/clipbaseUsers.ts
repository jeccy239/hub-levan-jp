// クリップベース（clipbase.levan.jp）の登録ユーザーを読む。WEBRIS・シミュレーター
// スタジオと同じく、HUB は相手のDBに直接つながず、認証つきの読み取り専用APIを呼ぶ。
// API の実装はクリップベース側の src/app/api/levanhub/users/route.ts。

import { cachedRemote, REMOTE_TAG } from "./remoteCache";

export type ClipbaseRole = "CLIENT" | "EDITOR";

export type ClipbaseUser = {
  id: string;
  role: ClipbaseRole;
  name: string;
  email: string;
  companyName: string | null;
  createdAt: string; // ISO — 登録日
  lastLoginAt: string | null; // ISO — 最後にログインした日時
  client: {
    orderedCount: number; // 発注確定（仮払い済み）の件数
    acceptedCount: number; // 検収完了の件数
    activeCount: number; // 進行中の件数
    totalSpentJpy: number; // 利用額（検収完了ぶん）
    lastOrderedAt: string | null;
  } | null;
  editor: {
    headline: string;
    genres: string[];
    rank: string; // BRONZE | SILVER | GOLD | PLATINUM
    deliveredCount: number;
    repeatCount: number;
    onTimeRate: number; // 0〜1（実績なしは1）
    ratingAvg: number; // 0〜5
    ratingCount: number;
    capacity: number;
    activeCount: number;
    acceptingWork: boolean;
    probation: boolean; // 最初の3件は運営が最終チェック
    totalPayoutJpy: number; // 支払済み合計（検収完了ぶん）
  } | null;
};

/**
 * 決済手数料の想定料率（Stripe の国内カード標準 3.6%）。クリップベースは手数料の実額を
 * 保存していないため、利益は流通総額にこの率を掛けた概算で出す。料率が変わったらここだけ直す。
 */
export const CLIPBASE_PAYMENT_FEE_RATE = 0.036;

/**
 * 運営の売上と利益（検収済みの案件だけが対象）。
 * - 流通総額 = 依頼者の支払総額の合計
 * - 手数料売上 = 流通総額 − クリエイターへの支払（依頼者5%＋クリエイター18%）。
 *   クリップベースの運営ダッシュボードの「運営売上」と同じ定義
 * - 利益（概算） = 手数料売上 − 決済手数料（流通総額 × 想定料率）
 */
export function clipbaseEarnings(users: ClipbaseUser[]) {
  const gmv = users.reduce((s, u) => s + (u.client?.totalSpentJpy ?? 0), 0);
  const payouts = users.reduce((s, u) => s + (u.editor?.totalPayoutJpy ?? 0), 0);
  const feeRevenue = gmv - payouts;
  const paymentFees = Math.round(gmv * CLIPBASE_PAYMENT_FEE_RATE);
  const profit = feeRevenue - paymentFees;
  return {
    gmv,
    payouts,
    feeRevenue,
    paymentFees,
    profit,
    takeRate: gmv > 0 ? feeRevenue / gmv : null,
    profitRate: gmv > 0 ? profit / gmv : null,
  };
}

export class ClipbaseNotConfiguredError extends Error {}
export class ClipbaseApiError extends Error {}

export const CLIPBASE_ROLE_LABEL: Record<ClipbaseRole, string> = {
  CLIENT: "依頼者（クライアント）",
  EDITOR: "編集者（クリエイター）",
};

export const CLIPBASE_RANK_LABEL: Record<string, string> = {
  BRONZE: "ブロンズ",
  SILVER: "シルバー",
  GOLD: "ゴールド",
  PLATINUM: "プラチナ",
};

export const CLIPBASE_RANK_STYLE: Record<string, string> = {
  BRONZE: "bg-[#f6ebe1] text-[#8a5a32]",
  SILVER: "bg-[#eef0f2] text-[#5b636b]",
  GOLD: "bg-[var(--gold-tint)] text-[var(--gold)]",
  PLATINUM: "bg-[#f4e9ff] text-[#7c3aed]",
};

export async function fetchClipbaseUsers(): Promise<ClipbaseUser[]> {
  const baseUrl = process.env.CLIPBASE_API_URL;
  const secret = process.env.CLIPBASE_API_SECRET;
  if (!baseUrl || !secret) {
    throw new ClipbaseNotConfiguredError(
      "CLIPBASE_API_URL / CLIPBASE_API_SECRET が未設定です。連携を有効にするには環境変数を設定してください。",
    );
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/levanhub/users`, {
      headers: { Authorization: `Bearer ${secret}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ClipbaseApiError("クリップベースに接続できませんでした。ネットワークまたはURL設定を確認してください。");
  }

  if (response.status === 404) {
    throw new ClipbaseApiError("クリップベース側に連携API（/api/levanhub/users）がまだデプロイされていません。");
  }
  if (response.status === 401) {
    throw new ClipbaseApiError("認証に失敗しました。両サービスのシークレットが一致しているか確認してください。");
  }
  if (response.status === 503) {
    throw new ClipbaseApiError("クリップベース側の LEVANHUB_API_SECRET が未設定です。");
  }
  if (!response.ok) {
    throw new ClipbaseApiError(`クリップベースからエラーが返されました（HTTP ${response.status}）。`);
  }

  const data = await response.json().catch(() => null);
  if (!Array.isArray(data)) throw new ClipbaseApiError("クリップベースからの応答形式が想定と異なります。");
  return data.map(normalizeUser);
}

// クリップベースは別のリポジトリで開発が進んでいて、APIの項目が増減することがある
// （継続プランの廃止で項目が消え、画面が落ちたことがある）。足りない項目は既定値で埋め、
// 項目が欠けても画面全体がエラーにならないようにする。
type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw | null => (v && typeof v === "object" ? (v as Raw) : null);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const str = (v: unknown) => (typeof v === "string" ? v : "");
const strOrNull = (v: unknown) => (typeof v === "string" && v ? v : null);
const strList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

function normalizeUser(value: unknown): ClipbaseUser {
  const u = obj(value) ?? {};
  const c = obj(u.client);
  const e = obj(u.editor);
  return {
    id: str(u.id),
    role: u.role === "CLIENT" ? "CLIENT" : "EDITOR",
    name: str(u.name) || "（名前未設定）",
    email: str(u.email),
    companyName: strOrNull(u.companyName),
    createdAt: str(u.createdAt) || new Date(0).toISOString(),
    lastLoginAt: strOrNull(u.lastLoginAt),
    client: c && {
      orderedCount: num(c.orderedCount),
      acceptedCount: num(c.acceptedCount),
      activeCount: num(c.activeCount),
      totalSpentJpy: num(c.totalSpentJpy),
      lastOrderedAt: strOrNull(c.lastOrderedAt),
    },
    editor: e && {
      headline: str(e.headline),
      genres: strList(e.genres),
      rank: str(e.rank) || "BRONZE",
      deliveredCount: num(e.deliveredCount),
      repeatCount: num(e.repeatCount),
      onTimeRate: typeof e.onTimeRate === "number" ? e.onTimeRate : 1,
      ratingAvg: num(e.ratingAvg),
      ratingCount: num(e.ratingCount),
      capacity: num(e.capacity),
      activeCount: num(e.activeCount),
      acceptingWork: e.acceptingWork === true,
      probation: e.probation === true,
      totalPayoutJpy: num(e.totalPayoutJpy),
    },
  };
}

/** 一覧表示用（短時間キャッシュ）。詳細画面は fetchClipbaseUsers で最新を取る。 */
export const getClipbaseUsers = cachedRemote("clipbase-users", REMOTE_TAG.clipbase, fetchClipbaseUsers);

export function clipbaseErrorMessage(e: unknown): string {
  return e instanceof ClipbaseNotConfiguredError || e instanceof ClipbaseApiError
    ? e.message
    : "クリップベースの顧客情報の取得中に予期しないエラーが発生しました。";
}
