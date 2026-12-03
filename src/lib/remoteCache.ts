import { unstable_cache } from "next/cache";

/**
 * 外部サービス（WEBRIS・シミュレータースタジオ・クリップベース等）の読み取りAPIの結果を
 * 短時間だけ使い回す。メニューを押すたびに外部APIの応答を待たないようにし、
 * 相手側のサーバーにかかる負荷も減らすためのもの。
 *
 * - FRESH_SECONDS 以内: 保存済みの結果をそのまま返す。
 * - それ以降: 保存済みの結果を返しつつ、裏で取り直す。
 * - MAX_AGE_MS を超えた結果は返さない（時間枠をキーに含めているため、枠が
 *   変わると必ず取り直しになる）。久しぶりに開いたとき昨日の数字が出るのを防ぐ。
 *
 * 失敗（例外）は保存されない。HUB から書き込んだときは、Server Action で
 * updateTag(REMOTE_TAG.xxx) を呼んで即座に破棄すること。
 * 解約・削除・メール配信の宛先など、古い値では困る処理では使わず、各クライアントの
 * fetch* 関数を直接呼ぶ。
 */
export const REMOTE_TAG = {
  webris: "remote:webris",
  webrisBlog: "remote:webris-blog",
  simulatorStudio: "remote:simulator-studio",
  clipbase: "remote:clipbase",
  anthropicCost: "remote:anthropic-cost",
  fxRate: "remote:fx-rate",
} as const;

const FRESH_SECONDS = 60;
const MAX_AGE_MS = 10 * 60 * 1000;

export function cachedRemote<Args extends (string | undefined)[], T>(
  name: string,
  tag: (typeof REMOTE_TAG)[keyof typeof REMOTE_TAG],
  load: (...args: Args) => Promise<T>,
): (...args: Args) => Promise<T> {
  const cached = unstable_cache((_window: number, ...args: Args) => load(...args), [name], {
    tags: [tag],
    revalidate: FRESH_SECONDS,
  });
  return (...args: Args) => cached(Math.floor(Date.now() / MAX_AGE_MS), ...args);
}
