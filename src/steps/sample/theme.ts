/* 標本調査（中3）。型ごとの中身は s-pick.ts（調査の選び方）・s-claim.ts（調べ方を見直す・まとめる）・s-rate.ts（割合から）・
 * s-mark.ts（印をつける・加える）・s-mean.ts（標本平均）。ここでは、それを1つの単元にまとめる。図は figs.ts、共通の手は prop.ts。 */
import { UserError } from '../../core/step.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { firstFig, type AnyWord } from './base.ts';
import { claimW, planW } from './s-claim.ts';
import { addW, markW, totW } from './s-mark.ts';
import { boxW, meanW, sizeW } from './s-mean.ts';
import { kindW, ownW, pickW, randW, termW } from './s-pick.ts';
import { points } from './points.ts';
import { ratW, repsW, tvW, voteW } from './s-rate.ts';

/** 入力の画面にならぶ順番 */
const WORDS: AnyWord[] = [kindW, ownW, termW, pickW, randW, claimW, planW, ratW, tvW, repsW, voteW, meanW, sizeW, boxW, totW, markW, addW];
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

type Make = (t: Tools, lv: number) => Vals;
/** レベルごとの出題。よく出る型は、何回も書く */
const LEVEL: Record<number, Make[]> = {
  1: [kindW.make, kindW.make, kindW.make, pickW.make, pickW.make, pickW.make, termW.make, termW.make, randW.make, randW.make, ownW.make],
  2: [ratW.make, ratW.make, ratW.make, ratW.make, totW.make, totW.make, tvW.make, planW.make, repsW.make],
  3: [meanW.make, meanW.make, meanW.make, sizeW.make, sizeW.make, boxW.make, boxW.make, repsW.make, claimW.make],
  4: [markW.make, markW.make, markW.make, addW.make, addW.make, addW.make, voteW.make, claimW.make, ratW.make, meanW.make],
};

export const theme: Theme<P> = {
  id: 'sample',
  kinds: WORDS.map((w) => ({ ...w.kind, preview: (v: Vals) => (v.f.some((f) => f.length) || !v.f.length ? firstFig(w, v) : null) })),
  make: (lv, t) => t.pick(LEVEL[lv] ?? LEVEL[1])(t, lv),
  read: (v) => ({ k: v.k, p: of(v.k).read(v) }),
  text: ({ k, p }) => of(k).text(p),
  ask: ({ k, p }) => of(k).ask(p),
  start: ({ k, p }) => of(k).start(p),
  solve: ({ k, p }) => of(k).solve(p),
  points,
};
