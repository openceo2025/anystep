/* 比例式（中1）。型ごとの中身は eq.ts（式だけ）・use.ts と split.ts（比を使う）・change.ts（比が変わる・つなぐ）・inv.ts（積の等式から比へ）。
 * ここでは、それを1つの単元にまとめる。解き方の共通の手は prop.ts、図は figs.ts。 */
import { UserError } from '../../core/step.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Theme } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { firstFig, type AnyWord } from './base.ts';
import { ageW, amtW, chainW, chgW, chshW } from './change.ts';
import { eqW, make1, make2, sameW, simpMake, simpW, whyW } from './eq.ts';
import { invW } from './inv.ts';
import { points } from './points.ts';
import { proW } from './pro.ts';
import { diffW, rectW, share3W, shareW, totW } from './split.ts';
import { guessW, mapW, mixW, scaleW, shadeW } from './use.ts';

/** 入力の画面にならぶ順番 */
const WORDS: AnyWord[] = [eqW, simpW, sameW, whyW, mixW, proW, guessW, shadeW, mapW, scaleW, shareW, share3W, totW, diffW, chgW, amtW, ageW, chainW, chshW, invW, rectW];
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

type Make = (t: Tools) => Vals;
/** レベルごとの出題。どれも同じだけ出る。よく出る型は、何回も書く */
const LEVEL: Record<number, Make[]> = {
  1: [make1, make1, make1, make1, make1, sameW.make, simpW.make, whyW.make],
  2: [make2, make2, make2, make2, make2, make2, make2, (t) => simpMake(t, 2), (t) => (t.chance(0.25) ? vals('why', ['a', 'b', 'c', 'd']) : make2(t))],
  3: [mixW.make, mixW.make, mapW.make, mapW.make, scaleW.make, shareW.make, shareW.make, share3W.make, totW.make, diffW.make, proW.make, proW.make, guessW.make, shadeW.make],
  4: [chgW.make, chgW.make, chgW.make, amtW.make, amtW.make, ageW.make, chainW.make, chshW.make, invW.make, rectW.make],
};

export const theme: Theme<P> = {
  id: 'ratio',
  kinds: WORDS.map((w) => (w.fig ? { ...w.kind, preview: (v: Vals) => (v.f.some((f) => f.length) ? firstFig(w, v) : null) } : w.kind)),
  make: (lv, t) => t.pick(LEVEL[lv] ?? LEVEL[1])(t),
  read: (v) => ({ k: v.k, p: of(v.k).read(v) }),
  text: ({ k, p }) => of(k).text(p),
  ask: ({ k, p }) => of(k).ask(p),
  start: ({ k, p }) => of(k).start(p),
  solve: ({ k, p }) => of(k).solve(p),
  points,
};
