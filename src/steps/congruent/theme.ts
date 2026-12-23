/* 合同と証明STEP（中2・三角形の合同と証明）。型ごとの中身は、同じフォルダの中のファイルに分けてある。ここでは、まとめるだけ。 */
import { UserError } from '../../core/step.ts';
import type { Theme } from '../../kit/theme.ts';
import type { Job, Part } from './job.ts';
import { COND_PARTS } from './cond.ts';
import { FIND } from './find.ts';
import { HYP } from './hyp.ts';
import { CON } from './compass.ts';
import { EXT } from './ext.ts';
import { FAR } from './far.ts';
import { FIX } from './fix.ts';
import { GEN } from './gen.ts';
import { hugAsk, hugPoint, hugSolution } from './hug.ts';
import { makeVals } from './make.ts';
import { PAIRS } from './match.ts';
import { ONE_PARTS } from './one.ts';
import { PF } from './pf.ts';
import { points } from './points.ts';
import { SHAPE } from './shape.ts';

const PARTS: Part[] = [...SHAPE, ...COND_PARTS, ...ONE_PARTS, PAIRS, FIND, HYP, FIX, EXT, GEN, ...PF, CON, FAR];
const partOf = (k: string): Part => {
  const p = PARTS.find((x) => x.kind.k === k);
  if (!p) throw new UserError('この単元に無い問題です');
  return p;
};

export const theme: Theme<Job> = {
  id: 'congruent',
  kinds: PARTS.map((p) => p.kind),
  make: (lv, t) => makeVals(lv, t, partOf),
  read: (v) => partOf(v.k).read(v),
  text: (p) => p.text,
  ask: (p) => hugAsk(p.ask),
  start: (p) => p.start,
  solve: (p) => hugSolution(p.solve()),
  points: points.map(hugPoint),
};
