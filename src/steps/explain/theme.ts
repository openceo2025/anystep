/* 式で説明STEP（中2・文字式による説明）。型ごとの中身は、同じフォルダの s-*.ts。ここでは、まとめるだけ。 */
import { UserError } from '../../core/step.ts';
import type { Theme } from '../../kit/theme.ts';
import type { Job, Part } from './core.ts';
import { makeVals } from './make.ts';
import { points } from './points.ts';
import { CAL } from './s-cal.ts';
import { DIGS } from './s-dig.ts';
import { GEO } from './s-geo.ts';
import { GUESS } from './s-guess.ts';
import { MAGIC } from './s-magic.ts';
import { OE } from './s-oe.ts';
import { REPS } from './s-rep.ts';
import { SUM } from './s-sum.ts';

const PARTS: Part[] = [...REPS, ...SUM, ...OE, ...DIGS, ...CAL, ...GEO, ...GUESS, ...MAGIC];

export const theme: Theme<Job> = {
  id: 'explain',
  kinds: PARTS.map((p) => p.kind),
  make: makeVals,
  read(v) {
    const p = PARTS.find((x) => x.kind.k === v.k);
    if (!p) throw new UserError('この単元に無い問題です');
    return p.read(v);
  },
  text: (p) => p.text,
  ask: (p) => p.ask,
  start: (p) => p.start,
  solve: (p) => p.solve(),
  points,
};
