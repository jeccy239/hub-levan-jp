import { after } from "next/server";
import { auth } from "@/lib/auth";
import { listNotifications, markNotificationsSeen, maybeSyncSignups } from "@/lib/notifications";

export const dynamic = "force-dynamic";

/** ヘッダーのベル用。未読数と最新のお知らせを返す。 */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });
  // 新規登録の検知は応答を待たせずに裏で行う（次の取得で反映される）
  after(() => maybeSyncSignups());
  const data = await listNotifications(session.user.id);
  return Response.json(data, { headers: { "Cache-Control": "no-store" } });
}

/** ベルを開いたら既読にする。 */
export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });
  await markNotificationsSeen(session.user.id);
  return Response.json({ ok: true });
}
