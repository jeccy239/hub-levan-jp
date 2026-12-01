import { unstable_rethrow } from "next/navigation";

/**
 * 即時反映（useOptimistic）とセットで使う。失敗しても画面全体をエラーにせず、
 * 表示は自動で元に戻るので、その理由だけを知らせる。
 */
export async function runOptimistic(action: () => Promise<void>): Promise<void> {
  try {
    await action();
  } catch (e) {
    unstable_rethrow(e); // リダイレクトなど Next.js 内部の制御はそのまま通す
    alert("保存できませんでした。画面を再読み込みして、もう一度お試しください。");
  }
}
