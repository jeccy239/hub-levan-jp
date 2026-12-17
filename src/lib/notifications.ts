// ヘッダーのお知らせ（ベル）。
//
// お知らせは全員共通で、既読は人ごとに User.notificationsSeenAt（最後にベルを開いた日時）
// より後に届いたかで判定する。各サービスの新規登録の検知は、15分おきの cron
// （/api/cron/webris-contracts）と、誰かがHUBを開いているときの取得（下の maybeSync）で行う。

import { prisma } from "@/lib/prisma";
import { CLIPBASE_ROLE_LABEL, fetchClipbaseUsers } from "@/lib/clipbaseUsers";

export type HubNotificationItem = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  href: string | null;
  occurredAt: string;
  createdAt: string;
};

const LIST_LIMIT = 30;

export async function listNotifications(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { notificationsSeenAt: true } });
  const seenAt = user?.notificationsSeenAt ?? null;
  const [items, unread] = await Promise.all([
    prisma.hubNotification.findMany({ orderBy: [{ createdAt: "desc" }, { occurredAt: "desc" }], take: LIST_LIMIT }),
    prisma.hubNotification.count({ where: seenAt ? { createdAt: { gt: seenAt } } : undefined }),
  ]);
  return {
    unread,
    seenAt: seenAt?.toISOString() ?? null,
    items: items.map(
      (n): HubNotificationItem => ({
        id: n.id,
        kind: n.kind,
        title: n.title,
        body: n.body,
        href: n.href,
        occurredAt: n.occurredAt.toISOString(),
        createdAt: n.createdAt.toISOString(),
      }),
    ),
  };
}

export async function markNotificationsSeen(userId: string) {
  await prisma.user.update({ where: { id: userId }, data: { notificationsSeenAt: new Date() } });
}

/** お知らせを追加する。同じ sourceKey のものは二重に作らない。 */
export async function addNotifications(
  rows: { kind: string; title: string; body?: string | null; href?: string | null; sourceKey: string; occurredAt: Date }[],
) {
  if (rows.length === 0) return 0;
  const r = await prisma.hubNotification.createMany({ data: rows, skipDuplicates: true });
  return r.count;
}

/**
 * クリップベースの新規登録を検知してお知らせにする。
 * 初回（まだ1人も記録が無い）は既存ユーザーを「見た」ことにするだけで、お知らせは出さない
 * （出すと全員分が一度に届いてしまう）。
 */
export async function syncClipbaseSignups(): Promise<{ checked: number; backfilled: number; notified: number }> {
  const users = await fetchClipbaseUsers();
  const seen = await prisma.externalUserSeen.findMany({
    where: { key: { startsWith: "clipbase:" } },
    select: { key: true },
  });
  const seenKeys = new Set(seen.map((s) => s.key));
  const fresh = users.filter((u) => u.id && !seenKeys.has(`clipbase:${u.id}`));
  if (fresh.length === 0) return { checked: users.length, backfilled: 0, notified: 0 };

  await prisma.externalUserSeen.createMany({
    data: fresh.map((u) => ({ key: `clipbase:${u.id}` })),
    skipDuplicates: true,
  });
  if (seenKeys.size === 0) return { checked: users.length, backfilled: fresh.length, notified: 0 };

  const notified = await addNotifications(
    fresh.map((u) => ({
      kind: "clipbase_signup",
      title: `${u.name}さんがクリップベースに登録しました`,
      body: [CLIPBASE_ROLE_LABEL[u.role], u.companyName].filter(Boolean).join("・"),
      href: `/clipbase/customers/${u.id}`,
      sourceKey: `clipbase:user:${u.id}`,
      occurredAt: new Date(u.createdAt),
    })),
  );
  return { checked: users.length, backfilled: 0, notified };
}

// 誰かがHUBを開いている間は、cron を待たずに数分おきに検知する（サーバーインスタンス単位）。
const SYNC_INTERVAL_MS = 2 * 60 * 1000;
let lastSyncAt = 0;
let running: Promise<unknown> | null = null;

export function maybeSyncSignups(): Promise<unknown> {
  if (running || Date.now() - lastSyncAt < SYNC_INTERVAL_MS) return running ?? Promise.resolve();
  lastSyncAt = Date.now();
  running = syncClipbaseSignups()
    .catch(() => undefined) // 連携の不調はお知らせの表示を止めない（cron 側で記録される）
    .finally(() => {
      running = null;
    });
  return running;
}
