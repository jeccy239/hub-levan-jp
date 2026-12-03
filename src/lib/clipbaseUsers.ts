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
    totalSpentJpy: number; // 利用額（検収完了ぶん・追加修正料込み）
    lastOrderedAt: string | null;
    activePlans: string[]; // 契約中の継続プラン名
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

export class ClipbaseNotConfiguredError extends Error {}
export class ClipbaseApiError extends Error {}

export const CLIPBASE_ROLE_LABEL: Record<ClipbaseRole, string> = {
  CLIENT: "編集依頼者",
  EDITOR: "編集者",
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
  return data as ClipbaseUser[];
}

/** 一覧表示用（短時間キャッシュ）。詳細画面は fetchClipbaseUsers で最新を取る。 */
export const getClipbaseUsers = cachedRemote("clipbase-users", REMOTE_TAG.clipbase, fetchClipbaseUsers);

export function clipbaseErrorMessage(e: unknown): string {
  return e instanceof ClipbaseNotConfiguredError || e instanceof ClipbaseApiError
    ? e.message
    : "クリップベースの顧客情報の取得中に予期しないエラーが発生しました。";
}
