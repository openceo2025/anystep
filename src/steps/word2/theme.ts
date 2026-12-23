/* 連立方程式の文章題（中2）。型ごとの中身は count.ts などに分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { buy, crane, grp, hand, sassa, shot } from './count.ts';
import { age, jan, rect, seat, share } from './life.ts';
import { more } from './more.ts';
import { dig, dig3, div, grid, mul, two } from './nums.ts';
import { points } from './points.ts';
import { ave, cost, pop, price, rate } from './rate.ts';
import { salt, salt2 } from './salt.ts';
import { fee, food, set, swap } from './sets.ts';
import { drive, pass, walk } from './speed.ts';
import { meet, over, pond, ride, river, train } from './speed2.ts';
import { tie, tieAll, tiePoint, type AnyWord } from './word.ts';

/** 入力の画面にならぶ順番 */
const WORDS: AnyWord[] = [buy, set, more, fee, hand, shot, crane, sassa, swap, two, mul, div, dig, dig3, age, grid, jan, rect, grp, share, seat, walk, drive, pass, pond, meet, train, river, over, ride, pop, price, cost, rate, ave, salt, salt2, food];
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

/** ますの場所が、文だけでは分かりにくい型。入力の画面でも、打っている間に図を見せる（解き方の1枚目と同じ図） */
const WITH_FIG: AnyWord[] = [grid];

/** レベルごとに出す型。1つの [ ] が1つの場所で、どの場所も同じだけ出る。
 *  めずらしい型は、いくつかで1つの場所にして、出すぎないようにする */
const LEVEL: Record<number, AnyWord[][]> = {
  1: [[buy], [buy], [set], [more], [fee], [hand], [shot], [crane, sassa], [swap]],
  2: [[two, mul], [dig], [dig], [age], [grp], [share], [seat], [rect], [div, dig3], [grid, jan]],
  3: [[walk], [walk], [drive], [pass], [pond], [meet], [train], [river], [over, ride]],
  4: [[pop], [pop], [price], [price], [cost, rate], [ave], [salt], [salt], [salt2], [food]],
};

export const theme: Theme<P> = {
  id: 'word2',
  kinds: WORDS.map((w) => (WITH_FIG.includes(w) ? { ...w.kind, preview: (v: Vals) => (v.f.some((x) => x.length) ? (w.solve(w.read(v)).S[0].fig ?? null) : null) } : w.kind)),
  make: (lv, t: Tools) => t.pick(t.pick(LEVEL[lv] ?? LEVEL[1])).make(t),
  read: (v) => ({ k: v.k, p: of(v.k).read(v) }),
  text: ({ k, p }) => of(k).text(p),
  ask: ({ k, p }) => ({ text: tie(of(k).ask(p)) }),
  start: ({ k, p }) => of(k).start(p),
  solve: ({ k, p }) => tieAll(of(k).solve(p)),
  points: points.map(tiePoint),
};
