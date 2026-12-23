/* 三平方の定理STEP（中3）。型ごとの中身は、同じフォルダの中のファイルに分けてある。ここでは、まとめるだけ。
 * 三平方の定理で辺を求める手そのものは、共通の部品 src/kit/pythag.ts にある。 */
import { UserError } from '../../core/step.ts';
import type { Theme } from '../../kit/theme.ts';
import type { Job, Part1 } from './base.ts';
import { BASIC } from './basic.ts';
import { PROVE } from './prove.ts';
import { SPEC } from './spec.ts';
import { PLANE } from './plane.ts';
import { CIRCLE } from './circle.ts';
import { COORD } from './coord.ts';
import { EQS } from './eqs.ts';
import { MORE } from './more.ts';
import { TWO } from './two.ts';
import { make } from './make.ts';
import { points } from './points.ts';

const PARTS: Part1[] = [...BASIC, ...PROVE, ...SPEC, ...PLANE, ...TWO, ...CIRCLE, ...COORD, ...EQS, ...MORE];
const partOf = (k: string): Part1 => {
  const p = PARTS.find((x) => x.kind.k === k);
  if (!p) throw new UserError('この単元に無い問題です');
  return p;
};

export const theme: Theme<Job> = {
  id: 'pythagoras',
  kinds: PARTS.map((p) => p.kind),
  make,
  read: (v) => partOf(v.k).read(v),
  text: (p) => p.text,
  ask: (p) => p.ask,
  start: (p) => p.start,
  solve: (p) => p.solve(),
  points,
};
