/* 二次方程式の文章題（中3）。型ごとの中身は cons.ts などに分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { box, cut } from './box.ts';
import { cons, cons3 } from './cons.ts';
import { frame, road } from './land.ts';
import { dia, mat, pat, thr } from './misc.ts';
import { sqk, two } from './more.ts';
import { dot, line, tri } from './move.ts';
import { cal, miss, numw, sp } from './nums.ts';
import { points } from './points.ts';
import { rep, ud, upw } from './rate.ts';
import { diff, rect, str } from './rects.ts';
import { tieAll, tieAsk, type AnyWord } from './word.ts';

/** 入力の画面にならぶ順番 */
const WORDS: AnyWord[] = [cons, cons3, sqk, miss, numw, sp, cal, road, frame, rect, diff, str, two, box, cut, dot, tri, line, ud, rep, upw, thr, dia, mat, pat];
const BY = new Map(WORDS.map((w) => [w.kind.k, w]));

/** 読みとった問題。k は型の名前、p の形は型ごとにちがう */
export interface P {
  k: string;
  p: unknown;
}
const of = (k: string): AnyWord => {
  const w = BY.get(k);
  if (!w) throw new UserError('問題の種類を、えらびなおしてください');
  return w;
};

/** 図が無いと、どんな場面かが分かりにくい型。入力の画面でも、打っている間に図を見せる（解き方の1枚目と同じ図） */
const WITH_FIG: AnyWord[] = [road, frame, str, two, box, cut, dot, tri, line, thr, dia, pat, cal];
const preview = (w: AnyWord, v: Vals): Scene | null => (v.f.some((x) => x.length) ? (w.solve(w.read(v)).S[0].fig ?? null) : null);

/** レベルごとに出す型。1つの [ ] が1つの場所で、どの場所も同じだけ出る。よく出る型は2回書く */
const LEVEL: Record<number, AnyWord[][]> = {
  1: [[cons], [cons], [cons3], [sqk], [miss], [numw], [sp], [cal]],
  2: [[road], [road], [rect], [diff], [str], [two], [frame]],
  3: [[box], [box], [cut], [dot], [dot], [tri], [line]],
  4: [[thr], [thr], [dia], [mat], [upw], [pat], [ud], [rep]],
};

export const theme: Theme<P> = {
  id: 'word3',
  kinds: WORDS.map((w) => (WITH_FIG.includes(w) ? { ...w.kind, preview: (v: Vals) => preview(w, v) } : w.kind)),
  make: (lv, t: Tools) => t.pick(t.pick(LEVEL[lv] ?? LEVEL[1])).make(t),
  read: (v) => ({ k: v.k, p: of(v.k).read(v) }),
  text: ({ k, p }) => of(k).text(p),
  ask: ({ k, p }) => ({ text: tieAsk(of(k).ask(p)) }),
  start: ({ k, p }) => of(k).start(p),
  solve: ({ k, p }) => tieAll(of(k).solve(p)),
  points,
};
