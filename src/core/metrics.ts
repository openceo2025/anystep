/* 匿名の利用計測。
 *
 * 知りたいのは「どの画面で、何が、どれくらい起きているか」だけ。だれが使ったかは知らなくてよい。
 *   - 名前・メール・端末の番号など、人や端末を見分けるものは作らないし、送らない。Cookie も使わない。
 *   - 入力された式そのものは送らない。
 *   - 送り先（VITE_METRICS_URL）が決まっていなければ、何も送らない。
 *   - ブラウザで「追跡しないでください」（DNT / GPC）が有効なら、何も送らない。
 *
 * 続けて使われているかは、端末の中だけに「はじめて使った日」「使った日数」「最後に使った日・週」を覚えておき、
 * それを「はじめて使った週」「使った日数のおおまかな区分」に丸めてから送ることで見る。
 *
 * 再訪率（1週間後にもどってきたか）は、端末ごとに「その日の最初の1回」だけ送る出来事 day で数える。
 *   day の中身：{ newWeek: その週で最初の日か, week: その週の月曜日 }
 *   週 W に使いはじめた端末の数   ＝ first = W で days = '1' の day の数
 *   翌週にもどってきた端末の数     ＝ first = W、week = W の翌週、newWeek = true の day の数
 * week を送るのは、送る中身にほかの日付が無いため。受け口の時計（UTC のことが多い）で週を決めると、
 * 日本の月曜の朝（0〜9時）が前の週に入ってしまう。週は first と同じく、端末の時刻で決める。 */
import { store } from './dom.ts';

type Props = Record<string, string | number | boolean>;
export interface MetricEvent {
  /** サービス名 */
  app: 'anystep';
  /** どのステップか（例：equation） */
  step: string;
  /** 何が起きたか（例：day, start, done, why） */
  e: string;
  /** その出来事の中身（例：{ lv: 2 }） */
  p: Props;
  /** はじめて使った週の月曜日（例：2026-12-07） */
  first: string;
  /** 使った日数の区分：1 / 2 / 3-6 / 7-13 / 14+ */
  days: string;
}

/** 端末に覚えておく値（localStorage の as-first / as-days / as-last / as-week） */
export interface DeviceDays {
  /** はじめて使った日 */
  first: string;
  /** 使った日数 */
  days: number;
  /** 最後に使った日 */
  last: string;
  /** 最後に使った週の月曜日 */
  week: string;
}

const endpoint: string = (import.meta.env?.VITE_METRICS_URL as string | undefined) ?? '';
let step = '';
let cohort: { first: string; days: string } | null = null;
/** 直近の出来事（開発中の確認用。送り先が無くても、ここには残る） */
export const recentEvents: MetricEvent[] = [];

const pad = (n: number): string => String(n).padStart(2, '0');
const ymd = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
/** その日をふくむ週の月曜日 */
export function weekOf(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
  return ymd(dt);
}
export const daysBucket = (n: number): string => (n <= 1 ? '1' : n === 2 ? '2' : n <= 6 ? '3-6' : n <= 13 ? '7-13' : '14+');

/** ページを開いたときに、端末の値をどう進めるか（画面なし。日付を差しかえて試せるように分けてある）。
 *  その日の最初の1回なら、出来事 day の中身も返す。 */
export function advanceDay(
  prev: { first?: string | null; days?: string | null; last?: string | null; week?: string | null },
  today: string,
): { next: DeviceDays; day: { newWeek: boolean; week: string } | null } {
  const first = isDay(prev.first) ? prev.first : today;
  let days = parseInt(prev.days || '0', 10) || 0;
  const thisWeek = weekOf(today);
  if (prev.last === today) {
    return { next: { first, days: Math.max(days, 1), last: today, week: isDay(prev.week) ? prev.week : thisWeek }, day: null };
  }
  days++;
  return { next: { first, days, last: today, week: thisWeek }, day: { newWeek: prev.week !== thisWeek, week: thisWeek } };
}

function optedOut(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean; doNotTrack?: string | null };
  return n.doNotTrack === '1' || n.globalPrivacyControl === true;
}

/** ページを開いたときに1回よぶ。端末の値を進め、その日の最初の1回なら day を送る。 */
export function initMetrics(stepName: string): void {
  step = stepName;
  const { next, day } = advanceDay(
    { first: store.get('as-first'), days: store.get('as-days'), last: store.get('as-last'), week: store.get('as-week') },
    ymd(new Date()),
  );
  store.set('as-first', next.first);
  store.set('as-days', String(next.days));
  store.set('as-last', next.last);
  store.set('as-week', next.week);
  cohort = { first: weekOf(next.first), days: daysBucket(next.days) };
  if (day) track('day', day);
}

/** エラーの文から、打った数や式を取りのぞく。「x＝5 のとき…」のように、文の中に入力した値が入ることがあるため
 *  （入力された式は送らない、という約束を守る）。どの種類のエラーが多いかは、のこりの日本語で分かる */
export const maskMsg = (s: string): string =>
  s
    .replace(/\$[^$]*\$/g, '#')
    .replace(/[0-9０-９A-Za-zπ√²³⁰-⁹₀-₉αβ][0-9０-９A-Za-zπ√²³⁰-⁹₀-₉αβ.,:/^{}[\]()=＝+＋−\-×÷°′]*/g, '#')
    .replace(/[+＋−\-×÷=＝]+#|#[+＋−\-×÷=＝]+/g, '#')
    .replace(/#(?:\s*#)+/g, '#')
    .slice(0, 80);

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
