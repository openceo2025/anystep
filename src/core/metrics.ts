/* 匿名の利用計測。
 *
 * 知りたいのは「どの画面で、何が、どれくらい起きているか」だけ。だれが使ったかは知らなくてよい。
 *   - 名前・メール・端末の番号など、人や端末を見分けるものは作らないし、送らない。Cookie も使わない。
 *   - 入力された式そのものは送らない。
 *   - 送り先（VITE_METRICS_URL）が決まっていなければ、何も送らない。
 *   - ブラウザで「追跡しないでください」（DNT / GPC）が有効なら、何も送らない。
 *
 * 続けて使われているかは、端末の中だけに「はじめて使った日」と「使った日数」を覚えておき、
 * それを「はじめて使った週」「使った日数のおおまかな区分」に丸めてから送ることで見る。 */
import { store } from './dom.ts';

type Props = Record<string, string | number | boolean>;
export interface MetricEvent {
  /** サービス名 */
  app: 'anystep';
  /** どのステップか（例：equation） */
  step: string;
  /** 何が起きたか（例：start, done, why） */
  e: string;
  /** その出来事の中身（例：{ lv: 2 }） */
  p: Props;
  /** はじめて使った週の月曜日（例：2026-12-07） */
  first: string;
  /** 使った日数の区分：1 / 2 / 3-6 / 7-13 / 14+ */
  days: string;
}

const endpoint: string = (import.meta.env?.VITE_METRICS_URL as string | undefined) ?? '';
let step = '';
let cohort: { first: string; days: string } | null = null;
/** 直近の出来事（開発中の確認用。送り先が無くても、ここには残る） */
export const recentEvents: MetricEvent[] = [];

const pad = (n: number): string => String(n).padStart(2, '0');
const ymd = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** その日をふくむ週の月曜日 */
export function weekOf(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return ymd(dt);
}
export const daysBucket = (n: number): string => (n <= 1 ? '1' : n === 2 ? '2' : n <= 6 ? '3-6' : n <= 13 ? '7-13' : '14+');

function optedOut(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean; doNotTrack?: string | null };
  return n.doNotTrack === '1' || n.globalPrivacyControl === true;
}

/** ページを開いたときに1回よぶ。端末の中の「はじめて使った日」「使った日数」を進める。 */
export function initMetrics(stepName: string): void {
  step = stepName;
  const today = ymd(new Date());
  let first = store.get('as-first') || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(first)) {
    first = today;
    store.set('as-first', first);
  }
  let days = parseInt(store.get('as-days') || '0', 10) || 0;
  if (store.get('as-last') !== today) {
    days++;
    store.set('as-days', String(days));
    store.set('as-last', today);
  }
  cohort = { first: weekOf(first), days: daysBucket(days) };
}

/** 出来事を1つ記録する。失敗しても、アプリの動きには影響させない。 */
export function track(e: string, p: Props = {}): void {
  try {
    if (!cohort) return;
    const ev: MetricEvent = { app: 'anystep', step, e, p, first: cohort.first, days: cohort.days };
    recentEvents.push(ev);
    if (recentEvents.length > 50) recentEvents.shift();
    if (!endpoint || optedOut()) return;
    /* text/plain にして、ブラウザの事前確認（プリフライト）なしで送れるようにする */
    navigator.sendBeacon(endpoint, new Blob([JSON.stringify(ev)], { type: 'text/plain;charset=UTF-8' }));
  } catch {
    /* 計測の失敗は、だまって無視する */
  }
}
