/* 円周角STEP（中3）。型ごとの中身は、同じフォルダのファイルに分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Kind, Theme } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import type { Sub } from './base.ts';
import { arcr, arl, arp, div, divx } from './arcs.ts';
import { big, cen, copy, cpf } from './cen.ts';
import { alt, inv, inv2, pos, qout, quad, quad2 } from './conv.ts';
import { dia1, dia2, dia3 } from './dia.ts';
import { log, mk, mk3, mka, photo, ship } from './draw.ts';
import { until } from './kitx.ts';
import { PF } from './pf.ts';
import { points } from './points.ts';
import { add, rad1, rad2, rad3, same } from './same.ts';
import { outer } from './outer.ts';
import { sim, simb, simd, simh, simo } from './sim.ts';
import { len, len4, lenr, per, tan } from './tan.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Sub<any>;
const SUBS: Any[] = [cen, copy, big, same, outer, add, rad1, rad2, rad3, cpf, dia1, dia2, dia3, div, divx, arcr, arl, arp, inv, pos, inv2, alt, quad, quad2, qout, tan, len, len4, lenr, per, sim, simo, simh, simd, simb, ...PF, mk, mka, mk3, ship, photo, log];
const BY = new Map(SUBS.map((s) => [s.kind.k, s]));
const sub = (k: string): Any => {
  const s = BY.get(k);
  if (!s) throw new UserError('この単元に無い問題です');
  return s;
};

/** 同じ型を n 回ならべる（n が大きいほど、よく出る） */
const x = (n: number, ...ss: Any[]): Any[] => ss.flatMap((s) => Array<Any>(n).fill(s));
const LEVELS: Any[][] = [
  /* 1 円周角と中心角 */
  [...x(6, cen), ...x(4, copy), ...x(3, big, rad1), ...x(1, cpf)],
  /* 2 直径・弧と円周角 */
  [...x(4, dia1), ...x(3, dia2, same, div, arcr), ...x(2, add, rad2, arl, arp), ...x(1, divx, log)],
  /* 3 定理の逆・四角形 */
  [...x(4, inv, quad), ...x(3, pos, inv2, quad2), ...x(2, dia3, rad3, alt, outer), ...x(1, ship, photo, mk3, divx)],
  /* 4 円と相似・接線（証明は8つの図を合わせて、4分の1くらい） */
  [...x(3, tan, len, sim, mk), ...x(2, len4, lenr, per, simo, simh, simd, simb, mka, qout), ...x(1, ...PF), ...x(1, alt)],
];

export interface P {
  k: string;
  p: unknown;
}

/** 入力中の図。数がまだ入っていない間も、どの角が①②なのかが分かるように、例の数で形だけを出す */
function preview(s: Any, v: Vals): Scene | null {
  try {
    return s.fig(s.read(v));
  } catch (e) {
    if (!(e instanceof UserError)) throw e;
    /* 欄がぜんぶうまっているのに読めないときは、前の図のまま */
    if (v.f.some((q) => q.length) && v.f.every((q) => q.length)) return null;
    const same = (q: Vals): number => Number(q.o.join() === v.o.join());
    for (const q of [...s.kind.ex].sort((a, b) => same(b) - same(a))) {
      try {
        return s.fig(s.read({ ...q, o: v.o }), true);
      } catch {
        /* この例では、えらんだ図にならない。次の例へ */
      }
    }
    return null;
  }
}

export const theme: Theme<P> = {
  id: 'circle',
  kinds: SUBS.map((s): Kind => ({ ...s.kind, preview: (v) => preview(s, v) })),
  make(lv, t) {
    /* 図に文字が入らない数の組は、入力でも断っている。出題でも、同じ見はりを通ったものだけを使う */
    return until(() => {
      const v = t.pick(LEVELS[lv - 1]).make(t, lv);
      try {
        sub(v.k).read(v);
        return v;
      } catch {
        return null;
      }
    });
  },
  read(v) {
    const s = sub(v.k);
    /* 数の欄が無い型でも、入力の画面は、空の欄を1つ渡してくる。共有リンクがこわれないように、欄の数を型に合わせておく */
    if (!s.kind.f.length) v.f = [];
    return { k: v.k, p: s.read(v) };
  },
  text: (q) => sub(q.k).text(q.p),
  ask: (q) => sub(q.k).ask(q.p),
  start: (q) => sub(q.k).start(q.p),
  solve: (q) => sub(q.k).solve(q.p),
  points,
};
