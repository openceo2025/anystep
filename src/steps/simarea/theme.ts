/* 面積比・体積比STEP（中3・相似な図形）。型ごとの中身は、同じフォルダの中のファイルに分けてある。ここでは、まとめるだけ。
 *   flat 相似な平面図形 ／ high 高さが等しい三角形 ／ inner 台形・平行四辺形 ／ solid 相似な立体 ／ use 利用 */
import type { Theme } from '../../kit/theme.ts';
import { UserError, type Job, type Part } from './base.ts';
import { FLAT } from './flat.ts';
import { HIGH } from './high.ts';
import { INNER } from './inner.ts';
import { make } from './make.ts';
import { points } from './points.ts';
import { SOLID } from './solid.ts';
import { USE } from './use.ts';

const PARTS: Part[] = [...FLAT, ...HIGH, ...INNER, ...SOLID, ...USE];
const partOf = (k: string): Part => {
  const p = PARTS.find((x) => x.kind.k === k);
  if (!p) throw new UserError('この単元に無い問題です');
  return p;
};

export const theme: Theme<Job> = {
  id: 'simarea',
  kinds: PARTS.map((p) => p.kind),
  make,
  read: (v) => partOf(v.k).read(v),
  text: (p) => p.text,
  ask: (p) => p.ask,
  start: (p) => p.start,
  solve: (p) => p.solve(),
  points,
};
