/* 図の部品を、この単元の中で1か所からよぶための入口。文字のある部品は、字と字の空き（nice.ts）をととのえてからわたす */
import * as C from '../../figure/scene.ts';
import * as T from '../../figure/story.ts';
import { nice } from './nice.ts';

export { boxAt } from '../../figure/chart.ts';
export { ang, arc, circ, dim, dotp, poly, seg, sideTxt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';

export const txt: typeof C.txt = (id, p, v, ...o) => C.txt(id, p, nice(v), ...o);
export const brace: typeof T.brace = (id, a, b, y, v = '', o = {}) => T.brace(id, a, b, y, nice(v), o);
type Tape = Parameters<typeof T.bars>[1][number];
const span = <S extends { v: string }>(s: S): S => ({ ...s, v: nice(s.v) });
export const bars: typeof T.bars = (id, rows, o) =>
  T.bars(
    id,
    rows.map((r: Tape) => ({ ...r, parts: r.parts.map((p) => (p.v ? { ...p, v: nice(p.v) } : p)), ...(r.up ? { up: r.up.map(span) } : {}), ...(r.down ? { down: r.down.map(span) } : {}) })),
    o,
  );
export const cups: typeof T.cups = (id, list, o) => T.cups(id, list.map((c) => ({ ...c, ...(c.weight ? { weight: nice(c.weight) } : {}), ...(c.salt?.v ? { salt: { ...c.salt, v: nice(c.salt.v) } } : {}) })), o);
