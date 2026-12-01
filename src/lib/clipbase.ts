// クリップベースの営業メール管理表の共通定義。クライアントからも使うため、
// Prisma の生成物は import しない（値は schema.prisma の ClipbaseMailStatus と一致させる）。

export const CLIPBASE_MAIL_STATUSES = ["UNSENT", "SENT", "DECLINED", "WON"] as const;
export type ClipbaseMailStatus = (typeof CLIPBASE_MAIL_STATUSES)[number];

export const CLIPBASE_MAIL_STATUS_LABEL: Record<ClipbaseMailStatus, string> = {
  UNSENT: "メール未送信",
  SENT: "メール済み",
  DECLINED: "見送り",
  WON: "成約",
};

/** 登録フォームと一覧の編集で共通の入力項目（表示順） */
export const CLIPBASE_MAIL_FIELDS = [
  { name: "companyName", label: "企業名", type: "text", maxLength: 100, required: true, placeholder: "株式会社〇〇" },
  { name: "channelName", label: "チャンネル名", type: "text", maxLength: 100, required: false, placeholder: "〇〇チャンネル" },
  { name: "email", label: "メールアドレス", type: "email", maxLength: 254, required: false, placeholder: "info@example.com" },
  { name: "contactFormUrl", label: "問い合わせフォーム", type: "url", maxLength: 2000, required: false, placeholder: "https://example.com/contact" },
] as const;

export const CLIPBASE_MAIL_STATUS_STYLE: Record<ClipbaseMailStatus, string> = {
  UNSENT: "bg-[var(--gold-tint)] text-[var(--gold)]",
  SENT: "bg-[var(--accent-tint)] text-[var(--accent-strong)]",
  DECLINED: "bg-[var(--surface-2)] text-[var(--text-dim)]",
  WON: "bg-[var(--accent)] text-white",
};

export type ClipbaseMailTaskRow = {
  id: string;
  companyName: string;
  channelName: string | null;
  email: string | null;
  contactFormUrl: string | null;
  status: ClipbaseMailStatus;
  createdOn: string; // 表示用の日付（JST）
};
