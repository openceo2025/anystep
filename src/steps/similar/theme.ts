/* 相似STEP（中3・相似な図形）。型ごとの中身は、同じフォルダの中のファイルに分けてある。ここでは、まとめるだけ。 */
import { UserError } from '../../core/step.ts';
import type { Theme } from '../../kit/theme.ts';
import { maker } from './make.ts';
import { points } from './points.ts';
import { hugAsk, hugPoint, hugSolution } from './hug.ts';
import type { Job, Part } from './job.ts';
import { NEST } from './nest.ts';
import { CENS } from './cen.ts';
import { CONDS } from './cond.ts';
import { RAT } from './rat.ts';
import { SPECIAL } from './special.ts';
import { USES } from './use.ts';

const PARTS: Part[] = [...RAT, ...CENS, ...CONDS, ...NEST, ...USES, ...SPECIAL];
const partOf = (k: string): Part => {
  const p = PARTS.find((x) => x.kind.k === k);
  if (!p) throw new UserError('この単元に無い問題です');
  return p;
};

export const theme: Theme<Job> = {
  id: 'similar',
  kinds: PARTS.map((p) => p.kind),
  make: maker(partOf),
  read: (v) => partOf(v.k).read(v),
  text: (p) => p.text,
  ask: (p) => hugAsk(p.ask),
  start: (p) => p.start,
  solve: (p) => hugSolution(p.solve()),
  points: points.map(hugPoint),
};
