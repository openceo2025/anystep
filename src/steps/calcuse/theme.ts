/* 式の利用STEP（中3・式の計算の利用）。型ごとの中身は、同じフォルダのファイル。ここでは、まとめるだけ。
 *   num.ts 計算のくふう ／ val.ts 式の値 ／ nums.ts・table.ts 数の性質 ／ find.ts 整数をさがす ／ geom.ts 道の面積・図形 ／ pat.ts 規則性 */
import { UserError } from '../../core/step.ts';
import type { Theme } from '../../kit/theme.ts';
import type { Job, Part } from './core.ts';
import { FIND } from './find.ts';
import { GEOM } from './geom.ts';
import { makeVals } from './make.ts';
import { NUM } from './num.ts';
import { NUMS } from './nums.ts';
import { PATS } from './pat.ts';
import { points } from './points.ts';
import { TABLE } from './table.ts';
import { VAL } from './val.ts';

const PARTS: Part[] = [...NUM, ...VAL, ...NUMS, ...TABLE, ...FIND, ...GEOM, ...PATS];

export const theme: Theme<Job> = {
  id: 'calcuse',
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
