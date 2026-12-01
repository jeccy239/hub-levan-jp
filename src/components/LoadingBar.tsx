"use client";

import Link, { useLinkStatus } from "next/link";
import { useEffect, useSyncExternalStore, type ComponentProps } from "react";

/**
 * 更新中・読み込み中に画面上部へ出す青いバー。全画面共通で、色は WEBRIS の
 * #3D7EFF（globals.css の .webris-loading-bar）。
 *
 * - 保存・削除などの更新（Server Action）と、画面データの取得（画面遷移・再取得）は
 *   通信を見て自動で表示する。各ボタンやフォーム側の対応は要らない。
 * - 通信の前後も含めて出したい箇所は <LoadingSignal> で知らせる。
 *
 * 読み込み中は左から少しずつ伸び（終わりが分からないので 90% 手前で減速）、
 * 終わったら右端まで伸びきってから消える。バー本体は app/layout.tsx に1つだけ置く。
 */

type Phase = "idle" | "loading" | "done";
type BarState = { phase: Phase; progress: number };

const IDLE: BarState = { phase: "idle", progress: 0 };
let bar: BarState = IDLE;
let activeCount = 0;
let trickle: ReturnType<typeof setInterval> | undefined;
let reset: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function emit(next: BarState) {
  bar = next;
  listeners.forEach((l) => l());
}

function start() {
  clearTimeout(reset);
  // 0 から描画し、次のフレームで最初の一歩を出す（transition を効かせるため）
  emit({ phase: "loading", progress: 0 });
  requestAnimationFrame(() => {
    if (activeCount > 0) emit({ phase: "loading", progress: 0.15 });
  });
  trickle = setInterval(() => {
    emit({ phase: "loading", progress: bar.progress + (0.9 - bar.progress) * 0.1 });
  }, 250);
}

function finish() {
  clearInterval(trickle);
  emit({ phase: "done", progress: 1 });
  reset = setTimeout(() => emit(IDLE), 600);
}

function setActive(delta: number) {
  activeCount += delta;
  if (delta > 0 && activeCount === 1) start();
  if (delta < 0 && activeCount === 0) finish();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** show の間、上部バーを進行中にする（描画はしない）。 */
export function LoadingSignal({ show }: { show: boolean }) {
  useEffect(() => {
    if (!show) return;
    setActive(1);
    return () => setActive(-1);
  }, [show]);
  return null;
}

/** 更新・画面データ取得の通信か。裏の先読み（prefetch）と、それ以外の通信は対象外。 */
function isTrackedRequest(init?: RequestInit): boolean {
  if (!init?.headers) return false;
  const headers = new Headers(init.headers);
  if (headers.has("next-action")) return true;
  return headers.has("rsc") && !headers.has("next-router-prefetch") && !headers.has("next-router-segment-prefetch");
}

/** 応答を最後まで受け取るまで待つ（本体は複製を読むので、呼び出し元には影響しない）。 */
async function waitForBody(copy: Response) {
  const reader = copy.body?.getReader();
  while (reader && !(await reader.read()).done);
}

/** fetch の引数も戻り値も変えず、対象の通信の開始と終了だけを数える。 */
function trackRequests(): () => void {
  const original = window.fetch;
  const tracked: typeof window.fetch = (input, init) => {
    const response = original.call(window, input, init);
    if (!isTrackedRequest(init)) return response;
    // React の描画中に呼ばれることがあるため、状態の更新は次のタイミングに回す
    queueMicrotask(() => setActive(1));
    response
      .then((r) => waitForBody(r.clone()))
      .catch(() => undefined) // 失敗・中断は呼び出し元が処理する
      .finally(() => setActive(-1));
    return response;
  };
  window.fetch = tracked;
  return () => {
    if (window.fetch === tracked) window.fetch = original;
  };
}

export function TopLoadingBar() {
  useEffect(trackRequests, []);
  const { phase, progress } = useSyncExternalStore(
    subscribe,
    () => bar,
    () => IDLE,
  );

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] transition-opacity duration-300 ${
        phase === "loading" ? "opacity-100" : phase === "done" ? "opacity-0 delay-200" : "opacity-0"
      }`}
    >
      <div
        className={`webris-loading-bar h-full origin-left ${
          phase === "idle" ? "" : "transition-transform duration-200 ease-out"
        }`}
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

function LinkPending() {
  const { pending } = useLinkStatus();
  return <LoadingSignal show={pending} />;
}

/**
 * ダッシュボード内の遷移用リンク。クリックから描画までの間、上部バーを出す。
 * prefetch を切っているのは、prefetch 済みだと pending 状態が発生せず
 * バーが出ないため（どのみちこの画面のデータは都度サーバーで取得する）。
 */
export function DashLink({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props} prefetch={false}>
      {children}
      <LinkPending />
    </Link>
  );
}
