/* 行の部品。字と字の空き（nice.ts）をととのえてから、共通の部品にわたす。 */
import * as L from '../../kit/line.ts';
import type { M } from '../../math/m.ts';
import { nice } from './nice.ts';

export type { Line } from '../../kit/line.ts';
type Src = M | string;
const n = (m: Src): Src => (typeof m === 'string' ? nice(m) : m);
export const ctr = (m: Src): L.Line => L.ctr(n(m));
export const eq = (l: Src, r: Src, s?: string): L.Line => L.eq(n(l), n(r), s);
export const calc = (m: Src): L.Line => L.calc(n(m));
export const calc0 = (m: Src): L.Line => L.calc0(n(m));
export const say = L.say;
