/* 学習の記録。この端末の中（localStorage）にだけ残し、どこへも送らない。
 *
 * 覚えておくのは「どの単元の、どのレベルを、何問やって、何問クリアしたか」だけ。
 * 名前や、打った式は残さない。ホームの「記録を消す」で、いつでも消せる。
 *   as-rec-v1 = { t: { 単元: { レベル: [見た数, やった数, クリアした数, 最後の日] } }, d: { 日: やった数 }, last: 単元 }
 * クリア：「やってみる」で、すべての問いに1回目で正しく答えられた問題。 */
import { store } from './dom.ts';

const KEY = 'as-rec-v1';
/** [見た数, やった数, クリアした数, 最後に使った日（1970年からの日数）] */
export type LevelRec = [number, number, number, number];
export interface Rec {
  t: Record<string, Record<string, LevelRec>>;
  d: Record<string, number>;
  last?: string;
}
/** 日ごとの数を残す日数 */
const KEEP_DAYS = 60;

const num = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
/** 保存してあったものを、形を確かめながら読む（こわれていたら、その部分だけ捨てる） */
export function parseRec(raw: string | null): Rec {
  const out: Rec = { t: {}, d: {} };
  try {
    const o = JSON.parse(raw || 'null') as { t?: unknown; d?: unknown; last?: unknown } | null;
    if (!o || typeof o !== 'object') return out;
    if (o.t && typeof o.t === 'object')
      for (const [id, lvs] of Object.entries(o.t as Record<string, unknown>)) {
        if (!/^[a-z0-9]+$/.test(id) || !lvs || typeof lvs !== 'object') continue;
        for (const [lv, r] of Object.entries(lvs as Record<string, unknown>)) {
          if (!/^[0-9]$/.test(lv) || !Array.isArray(r)) continue;
          (out.t[id] ??= {})[lv] = [num(r[0]), num(r[1]), num(r[2]), num(r[3])];
        }
      }
    if (o.d && typeof o.d === 'object') for (const [k, v] of Object.entries(o.d as Record<string, unknown>)) if (/^\d{1,6}$/.test(k)) out.d[k] = num(v);
    if (typeof o.last === 'string' && /^[a-z0-9]+$/.test(o.last)) out.last = o.last;
  } catch {
    /* 読めない記録は、無いのと同じ */
  }
  return out;
}
/** 端末の時刻での、きょうの日の番号 */
export const today = (now: Date = new Date()): number => Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);

export type RecKind = 'see' | 'try' | 'clear';
/** 1つ進めた記録を返す（元のものは変えない） */
export function addRec(r: Rec, step: string, lv: number, kind: RecKind, day: number): Rec {
  const n: Rec = { t: { ...r.t, [step]: { ...(r.t[step] ?? {}) } }, d: {}, last: step };
  const a: LevelRec = [...(r.t[step]?.[lv] ?? [0, 0, 0, 0])] as LevelRec;
  a[kind === 'see' ? 0 : kind === 'try' ? 1 : 2]++;
  a[3] = day;
  n.t[step][lv] = a;
  for (const [k, v] of Object.entries(r.d)) if (Number(k) > day - KEEP_DAYS) n.d[k] = v;
  if (kind === 'try') n.d[day] = (n.d[day] ?? 0) + 1;
  return n;
}
/** 星の数（0〜3）。クリアした問題が 1・3・5問 で、1つずつふえる */
export const stars = (r: LevelRec | undefined): number => (!r ? 0 : r[2] >= 5 ? 3 : r[2] >= 3 ? 2 : r[2] >= 1 ? 1 : 0);

export const loadRec = (): Rec => parseRec(store.get(KEY));
export const record = (step: string, lv: number, kind: RecKind): void => store.set(KEY, JSON.stringify(addRec(loadRec(), step, lv, kind, today())));
/** さいごに開いた単元（ホームの「つづきから」）。問題を開いた時点でおぼえる。とちゅうでやめても、もどってこられるように */
export function setLast(step: string): void {
  const r = loadRec();
  if (r.last !== step) store.set(KEY, JSON.stringify({ ...r, last: step }));
}
export const clearRec = (): void => store.set(KEY, '');
