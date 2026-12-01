"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { logAudit } from "@/lib/audit";
import { requireUser } from "@/lib/authz";
import { CLIPBASE_MAIL_STATUSES, type ClipbaseMailStatus } from "@/lib/clipbase";
import { prisma } from "@/lib/prisma";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

const PATH = "/clipbase/mail-tasks";
const NOT_FOUND = "対象の企業が見つかりません（削除済みの可能性）。";

type MailTaskInput = {
  companyName: string;
  channelName: string | null;
  email: string | null;
  contactFormUrl: string | null;
};

function isHttpUrl(value: string) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function readInput(formData: FormData): { data: MailTaskInput } | { error: string } {
  const text = (name: string) => String(formData.get(name) ?? "").trim();
  const companyName = text("companyName");
  const channelName = text("channelName");
  const email = text("email").toLowerCase();
  const contactFormUrl = text("contactFormUrl");

  if (!companyName) return { error: "企業名を入力してください。" };
  if (companyName.length > 100) return { error: "企業名は100文字以内で入力してください。" };
  if (channelName.length > 100) return { error: "チャンネル名は100文字以内で入力してください。" };
  if (!email && !contactFormUrl) return { error: "メールアドレスか問い合わせフォームのどちらかを入力してください。" };
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { error: "メールアドレスの形式が正しくありません。" };
  }
  // 一覧でリンクにするため、http(s) 以外（javascript: など）は受け付けない
  if (contactFormUrl && (contactFormUrl.length > 2000 || !isHttpUrl(contactFormUrl))) {
    return { error: "問い合わせフォームは https:// から始まるURLで入力してください。" };
  }
  return {
    data: { companyName, channelName: channelName || null, email: email || null, contactFormUrl: contactFormUrl || null },
  };
}

const hasCode = (e: unknown, code: string) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === code;

/** 既知のDBエラーは画面に出せる文言にし、それ以外はそのまま投げる */
function dbError(e: unknown): ActionResult {
  if (hasCode(e, "P2002")) return { ok: false, error: "そのメールアドレスは既に登録されています。" };
  if (hasCode(e, "P2025")) return { ok: false, error: NOT_FOUND };
  throw e;
}

export async function createMailTask(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const input = readInput(formData);
  if ("error" in input) return { ok: false, error: input.error };
  try {
    const task = await prisma.clipbaseMailTask.create({ data: input.data });
    await logAudit({ userId: user.id, action: "clipbase_mail_task.create", targetType: "clipbase_mail_task", targetId: task.id });
  } catch (e) {
    return dbError(e);
  }
  revalidatePath(PATH);
  return { ok: true, message: `「${input.data.companyName}」を登録しました。` };
}

export async function updateMailTask(id: string, formData: FormData): Promise<ActionResult> {
  const user = await requireUser();
  const input = readInput(formData);
  if ("error" in input) return { ok: false, error: input.error };
  try {
    await prisma.clipbaseMailTask.update({ where: { id }, data: input.data });
    await logAudit({ userId: user.id, action: "clipbase_mail_task.update", targetType: "clipbase_mail_task", targetId: id, detail: input.data });
  } catch (e) {
    return dbError(e);
  }
  revalidatePath(PATH);
  return { ok: true };
}

export async function setMailTaskStatus(id: string, status: ClipbaseMailStatus): Promise<ActionResult> {
  const user = await requireUser();
  if (!CLIPBASE_MAIL_STATUSES.includes(status)) return { ok: false, error: "進捗の値が正しくありません。" };
  try {
    await prisma.clipbaseMailTask.update({ where: { id }, data: { status } });
    await logAudit({ userId: user.id, action: "clipbase_mail_task.status_change", targetType: "clipbase_mail_task", targetId: id, detail: { status } });
  } catch (e) {
    return dbError(e);
  }
  revalidatePath(PATH);
  return { ok: true };
}

export async function deleteMailTask(id: string): Promise<ActionResult> {
  const user = await requireUser();
  try {
    const task = await prisma.clipbaseMailTask.delete({ where: { id } });
    await logAudit({
      userId: user.id,
      action: "clipbase_mail_task.delete",
      targetType: "clipbase_mail_task",
      targetId: id,
      detail: { companyName: task.companyName, email: task.email, status: task.status },
    });
  } catch (e) {
    return dbError(e);
  }
  revalidatePath(PATH);
  return { ok: true };
}
