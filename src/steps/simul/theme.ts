/* 連立方程式（中2）。型ごとの中身は、同じフォルダのファイルに分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Kind, KitSolution, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { fits, tied, type AnySub } from './base.ts';
import { coef, cond, same } from './coefs.ts';
import { abc, ratio, recip } from './forms.ts';
import * as KIND from './make-kinds.ts';
import { SYS } from './make.ts';
import { points } from './points.ts';
import { chk, one, sel, tbl } from './sols.ts';
import { sys } from './sys.ts';

const SUBS: AnySub[] = [sys, abc, ratio, recip, coef, same, cond, one, tbl, chk, sel];
const BY = new Map(SUBS.map((s) => [s.kind.k, s]));

export interface P {
  k: string;
  p: unknown;
}
const sub = (k: string): AnySub => {
  const s = BY.get(k);
  if (!s) throw new UserError('問題の型を確認してください');
  return s;
};

/** レベルごとの、出題の割合（たすと 100） */
const MIX: readonly (readonly [number, (t: Tools) => Vals])[][] = [
  /* 1 加減法：たすとひくの見分け → 1つを何倍か → 両方を何倍か。「解」とは何かの問題もまぜる */
  [[40, SYS.direct], [20, SYS.scaleOne], [14, SYS.scaleBoth], [8, KIND.one], [5, KIND.tbl], [6, KIND.chk], [7, KIND.sel]],
  /* 2 代入法と使い分け */
  [[32, SYS.plug], [10, SYS.plugBoth], [11, SYS.plugWhole], [15, SYS.rewrite], [15, SYS.choose], [17, SYS.arrange]],
  /* 3 かっこ・分数・小数（割合は make.ts の tidyUp の中） */
  [[100, (t) => SYS.tidyUp(t)]],
  /* 4 いろいろな連立 */
  [[21, KIND.abc], [16, KIND.coef], [13, KIND.same], [8, KIND.cond], [13, SYS.special], [11, KIND.ratio], [9, KIND.recip], [9, SYS.hard]],
];
function make(lv: number, t: Tools): Vals {
  const mix = MIX[Math.min(4, Math.max(1, lv)) - 1];
  let r = t.rng() * mix.reduce((s, [w]) => s + w, 0);
  for (const [w, f] of mix) if ((r -= w) < 0) return f(t);
  return mix[0][1](t);
}

/* 読むときに1回解いて、途中の式や図が画面に入るかを確かめる。そのときの解説を、次に1回だけ使いまわす（同じ計算を2度しない） */
const made = new WeakMap<P, KitSolution>();

export const theme: Theme<P> = {
  id: 'simul',
  kinds: SUBS.map((s): Kind => tied(s.kind)),
  make,
  read: (v) => {
    const s = sub(v.k),
      p: P = { k: v.k, p: s.read(v) },
      sol = tied(s.solve(p.p));
    fits(sol);
    made.set(p, sol);
    return p;
  },
  text: ({ k, p }) => sub(k).text(p),
  ask: ({ k, p }) => tied(sub(k).ask(p)),
  start: ({ k, p }) => sub(k).start(p),
  solve: (p) => {
    const sol = made.get(p);
    made.delete(p);
    return sol ?? tied(sub(p.k).solve(p.p));
  },
  points: tied(points),
};
