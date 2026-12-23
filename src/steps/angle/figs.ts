/* この単元の図の下書き：1点で交わる直線・平行線・三角形。
 * ここでは「点の場所・線・角の向き」だけを決める。色や文字は、使う所でつける（図にするのは src/figure/anglefig.ts）。 */
import { dirW, fitTo, innerW, outerW, slideW, softAngles, through, turnW, type AngSpec, type Box, type LineSpec, type NameSpec, type Wedge } from '../../figure/anglefig.ts';
import { RAD, centroid, dirOf, polar, triAngles } from '../../figure/geom.ts';
import type { P2, Pen } from '../../figure/scene.ts';

/** 角を1つ書く */
export const an = (id: string, w: Wedge, v: string, pen: Pen, o: Partial<AngSpec> = {}): AngSpec => ({ id, w, v, pen, ...o });

/* ---- 1点で交わる直線 ---- */

export interface Cross {
  h: number;
  O: P2;
  lines: LineSpec[];
  /** となりあう2本の線の間の角。0 が右、反時計まわりに 1, 2, 3 … */
  w: (i: number, n?: number) => Wedge;
}
/** as：右から反時計まわりにならぶ角（たすと 180°）。その反対がわにも、同じ角ができる */
export function crossFig(as: readonly number[], h: number = 190, spin: number = 6): Cross {
  const O: P2 = [171, h / 2],
    box: Box = { x0: 26, y0: 12, x1: 316, y1: h - 12 };
  const dirs: number[] = [];
  let d = spin - as[0] / 2;
  for (const a of as) {
    dirs.push(d);
    d += a;
  }
  const at = (i: number): number => dirs[i % as.length] + 180 * Math.floor(i / as.length);
  return {
    h,
    O,
    lines: dirs.map((x, i) => {
      const [a, b] = through(O, x, box);
      return { id: `n${i}`, a, b };
    }),
    w: (i, n = 1) => ({ o: O, a0: at(i), a1: at(i + n) }),
  };
}

/* ---- 平行な2直線と、それに交わる直線 ---- */

export interface Para {
  h: number;
  /** ℓ との交点・m との交点 */
  P: P2;
  Q: P2;
  th: number;
  lines: LineSpec[];
  /** 8つの角。上の交点で、左上から反時計まわりに 0 a・1 b・2 c・3 d、下の交点で 4 e・5 f・6 g・7 h */
  w: (i: number) => Wedge;
}
export const LET = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
/** th：ℓ（右向き）から直線 n までの角。tilt：m が平行からずれている角（0 なら平行） */
export function paraFig(th: number, o: { tilt?: number; h?: number; cx?: number; par?: boolean; names?: readonly [string, string, string] } = {}): Para {
  const h = o.h ?? 206,
    tilt = o.tilt ?? 0,
    cx = o.cx ?? 165,
    [l, m, n] = o.names ?? ['ℓ', 'm', 'n'];
  const cot = 1 / Math.tan(th * RAD);
  /* n が寝ているときは、2直線の間をせまくして、交点が紙の中に入るようにする */
  const all = Math.min(h - 30, 284 / Math.max(0.001, Math.abs(cot))),
    gap = all * 0.5,
    over = all * 0.25;
  const P: P2 = [cx + (gap / 2) * cot, h / 2 + gap / 2],
    Q: P2 = [cx - (gap / 2) * cot, h / 2 - gap / 2];
  const box: Box = { x0: 16, y0: 12, x1: 316, y1: h - 12 };
  const [ma, mb] = through(Q, tilt, box);
  const par = o.par ?? tilt === 0;
  return {
    h,
    P,
    Q,
    th,
    lines: [
      { id: 'l', a: [16, P[1]], b: [316, P[1]], name: l, ...(par ? { par: 1, parAt: 0.86 } : {}) },
      { id: 'm', a: ma, b: mb, name: m, ...(par ? { par: 1, parAt: 0.86 } : {}) },
      { id: 'n', a: Q, b: P, ext: over / Math.sin(th * RAD), name: n },
    ],
    w: (i) => {
      const c = i < 4 ? P : Q,
        t = i < 4 ? 0 : tilt;
      switch (i % 4) {
        case 0:
          return dirW(c, th, 180 + t);
        case 1:
          return dirW(c, 180 + t, 180 + th);
        case 2:
          return dirW(c, 180 + th, 360 + t);
        default:
          return dirW(c, t, th);
      }
    },
  };
}

/* ---- 三角形 ---- */

export interface TriOpt {
  /** BC をのばした D と、C を通る BA に平行な直線 CE の場所をとる */
  ext?: boolean;
  h?: number;
  least?: number;
  names?: readonly [string, string, string];
  /** 底辺の下にあける場所（px）。角を底辺の下まで回すときは、広くとる */
  low?: number;
}
export interface Tri {
  h: number;
  A: P2;
  B: P2;
  C: P2;
  /** BC を C の先へのばした点、C を通って BA に平行な直線の上の点 */
  D: P2;
  E: P2;
  ps: [P2, P2, P2];
  g: P2;
  /** 図の角が、入れた角のとおりか */
  exact: boolean;
  sides: LineSpec[];
  names: NameSpec[];
  /** BC をのばした線（C から D） */
  toD: LineSpec;
  /** 平行線 CE（補助線） */
  toE: LineSpec;
  wA: Wedge;
  wB: Wedge;
  wC: Wedge;
  /** C の外角 ∠ACD */
  ext: Wedge;
  /** ∠A・∠B を、C にうつした場所（∠ACE・∠ECD） */
  A2: Wedge;
  B2: Wedge;
}
/** 角 A・B・C（度）の三角形。B が左下、C が右下、A が上 */
export function triFig(a: number, b: number, c: number, o: TriOpt = {}): Tri {
  const h = o.h ?? 206;
  const { as, exact } = softAngles([a, b, c], o.least ?? 14);
  const raw = triAngles(as[1], as[2]);
  /* D のほうにも場所をとる。C の右に、すこし（BA が左にたおれているときは、CE が左へ行くので少なくてよい） */
  const low = o.low ?? 30;
  const box: Box = o.ext ? { x0: 30, y0: low, x1: 252, y1: h - 26 } : { x0: 36, y0: low, x1: 307, y1: h - 26 };
  const ps = fitTo(raw, box) as [P2, P2, P2];
  const [A, B, C] = ps;
  const D: P2 = [Math.min(326, C[0] + 78), C[1]],
    dirE = dirOf(B, A);
  const E = through(C, dirE, { x0: 14, y0: 14, x1: 326, y1: Math.min(h - 12, C[1] + 118) })[1];
  const g = centroid(ps);
  const n = o.names ?? ['A', 'B', 'C'];
  const wA = innerW(ps, 0),
    wB = innerW(ps, 1);
  return {
    h,
    A,
    B,
    C,
    D,
    E,
    ps,
    g,
    exact,
    sides: [
      { id: 'ab', a: A, b: B },
      { id: 'bc', a: B, b: C },
      { id: 'ca', a: C, b: A },
    ],
    names: ps.map((p, i) => ({ p, v: n[i], from: g })),
    toD: { id: 'cd', a: C, b: D },
    toE: { id: 'ce', a: C, b: E, help: true },
    wA,
    wB,
    wC: innerW(ps, 2),
    ext: outerW(ps, 2),
    A2: turnW(slideW(wA, C), -180),
    B2: slideW(wB, C),
  };
}
/** 点 o から、向き dir へ r だけ進んだ点（図の点を、あとから足すときに） */
export const go = (o: P2, r: number, dir: number): P2 => polar(o, r, dir);
/** 図の角が正確でないときに、文にそえる一言 */
export const roughNote = (exact: boolean): string => (exact ? '' : '\n（図は見やすい形に直してあり、角は正確ではない）');
