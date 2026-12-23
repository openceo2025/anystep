/* 平行線と比STEP（中3・相似な図形）。型ごとの中身は、同じフォルダの中のファイルに分けてある。ここでは、まとめるだけ。 */
import { UserError } from '../../core/step.ts';
import type { Theme } from '../../kit/theme.ts';
import type { Job, Part } from './base.ts';
import { BIS } from './bis.ts';
import { INV } from './inv.ts';
import { LINK } from './link.ts';
import { maker } from './make.ts';
import { MID } from './mid.ts';
import { MORE } from './more.ts';
import { PAR } from './par.ts';
import { PF } from './pf.ts';
import { points } from './points.ts';
import { TRI } from './tri.ts';

const PARTS: Part[] = [...TRI, ...INV, ...PAR, ...MORE, ...MID, ...BIS, ...LINK, ...PF];
const partOf = (k: string): Part => {
  const p = PARTS.find((x) => x.kind.k === k);
  if (!p) throw new UserError('この単元に無い問題です');
  return p;
};

export const theme: Theme<Job> = {
  id: 'ratioline',
  kinds: PARTS.map((p) => p.kind),
  make: maker(partOf),
  read: (v) => partOf(v.k).read(v),
  text: (p) => p.text,
  ask: (p) => p.ask,
  start: (p) => p.start,
  solve: (p) => p.solve(),
  points,
};
