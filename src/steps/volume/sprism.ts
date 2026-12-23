/* 柱（角柱・円柱）の、体積と表面積の途中式。
 *
 * 体積：底面を見つける → 底面積を求める → 高さをかける
 * 表面積：展開図にひらく → 底面積 → 側面の横の長さ → 側面積 → たす
 * 底面の形ごとにちがうのは「底面積の求め方」と「まわりの長さ」だけなので、それを Plan にまとめ、あとは同じ流れで書く。 */
import { choose, dbl, eq, half, pi, Q, qadd, qdiv, qeq, qmul, qnum, qsub, qt, seedOf, sq, tAdd, tMul, type Builder, type Fm, type Of, type Qt, type Quiz, type Rat } from './base.ts';
import { ellParts, paraCut, rhombHalf } from './fflat.ts';
import { clamp, dim, fit, frameOf, poly, put, seg, type P2, type Scene } from './figs.ts';
import { PrismFig, type Mark, type Shape, type Shot } from './fprism.ts';
import { CylFig } from './fround.ts';
import type { Why } from '../../kit/theme.ts';
import { why } from '../../kit/build.ts';
import { near, whyCircle, whyCm3, whyDent, whyDia, whyEdge, whyLayers, whyPi, whyRoll, whySurface, whyTrap, whyTri } from './whys.ts';

type Ng = [string, string] | null | false;
/** 底面積の求め方 */
export interface Plan {
  /** 底面の形（「三角形」） */
  face: string;
  /** 側面・ほかの面のよび方（まちがいの選択肢に使う） */
  other: string;
  rows: { m: string; label: string; desc: string }[];
  S: Qt;
  q: string;
  ng: Ng[];
  why?: Why;
}
/** 図のまとまり（角柱でも円柱でも、同じ名前で使えるように） */
export interface ColFig {
  start: () => Scene;
  bases: () => Scene;
  face: (o?: { area?: string }) => Scene;
  toFace: (from: Scene, o?: { area?: string }) => Shot;
  stack: (from: Scene, S: string) => Shot;
  total: (S: string, v: string) => Scene;
  grows: (us: readonly number[], S: string) => Scene[];
}
const GROW = [0.02, 0.35, 0.7, 1];

/* ---- 底面の形と、底面積の求め方 ---- */

export type PriP = Of<'box'> | Of<'tri'> | Of<'trap'> | Of<'quad'> | Of<'ell'> | Of<'stair'>;
interface PriSet {
  name: string;
  H: Rat;
  shape: Shape;
  lie: boolean;
  width: number;
  plan: Plan;
  /** 底面の辺の長さ（表面積のとき） */
  edges: Rat[] | null;
  /** まわりの長さの式と、図の中の文字 */
  around: { m: string; v: Rat; dent?: Scene[] } | null;
}
const inner = (id: string, a: P2, b: P2, c: P2, v: string, d: number, at = 0.66): Mark => ({ id, a, b, inner: true, c, v, d, at });
const EPS = 1e-9;

/** ななめの辺と高さから、足の長さ（図の座標に使う。三平方の定理は、画面には出さない） */
export const footOf = (p: Rat, h: Rat): number => Math.sqrt(Math.max(0, qnum(p) ** 2 - qnum(h) ** 2));

/** 三角形の頂点の足。左の辺 p・右の辺 q が書いてあれば、その長さに合う形 */
export function triFoot(a: Rat, h: Rat, p: Rat | null, q: Rat | null): number {
  const A = qnum(a);
  if (p) {
    const x = footOf(p, h);
    if (q) {
      const y = footOf(q, h);
      if (Math.abs(x + y - A) <= Math.abs(x - y - A) && Math.abs(x + y - A) <= Math.abs(y - x - A)) return x;
      return x > y ? x : -x;
    }
    return x;
  }
  return A * 0.36;
}
/** 台形の、上の辺の左はし */
export function trapFoot(p: Of<'trap'>): number {
  const a = qnum(p.a),
    c = qnum(p.c);
  if (!p.p || !p.q) return (a - c) * 0.4;
  const x = footOf(p.p, p.h),
    y = footOf(p.q, p.h);
  let best = x,
    e = 1e9;
  for (const [u, v] of [[x, y], [x, -y], [-x, y], [-x, -y]]) {
    const d = Math.abs(u + c + v - a);
    if (d < e - 1e-6) {
      e = d;
      best = u;
    }
  }
  return best;
}

export function setOf(p: PriP, f: Fm): PriSet {
  const u = (v: Rat): string => f.u(v);
  switch (p.k) {
    case 'box': {
      const a = qnum(p.a),
        b = clamp(qnum(p.b), a * 0.4, a * 1.5);
      const sqr = qeq(p.a, p.b);
      return {
        name: sqr && qeq(p.a, p.h) ? '立方体' : sqr ? '正四角柱' : '直方体',
        H: p.h,
        lie: false,
        width: a,
        shape: { b: [[0, 0], [a, 0], [a, b], [0, b]], need: [{ id: 'front', a: [0, 0], b: [a, 0], v: u(p.a), d: -13 }, { id: 'side', a: [a, 0], b: [a, b], v: u(p.b), d: -20 }] },
        plan: {
          face: sqr ? '正方形' : '長方形',
          other: '側面',
          rows: [
            { m: `${f.n(p.a)}×${f.n(p.b)}`, label: '底面積の式を書く', desc: `底面は、たて $${f.n(p.b)}$ cm、横 $${f.n(p.a)}$ cm の${sqr ? '正方形' : '長方形'}` },
            { m: f.n(qmul(p.a, p.b)), label: '底面積を計算する', desc: `$${f.n(p.a)}×${f.n(p.b)}=${f.n(qmul(p.a, p.b))}$` },
          ],
          S: qt(qmul(p.a, p.b)),
          q: '#b{底面積}を求める式は、どれ？',
          ng: [
            [`$(${f.n(p.a)}+${f.n(p.b)})×2$`, 'それは、底面のまわりの長さだよ。いま求めたいのは、面の広さ'],
            [`$${f.n(p.a)}×${f.n(p.h)}$`, 'それは側面の面積だよ。下の面の、2つの辺を見よう'],
            [`$${f.n(p.a)}×${f.n(p.b)}×2$`, p.w === 's' ? '2つ分にするのは、もう少しあとで。まず、底面1つの面積を求めよう' : '柱に積み重なっているのは、底面1つ分の形だよ'],
          ],
        },
        edges: [p.a, p.b, p.a, p.b],
        around: { m: sqr ? `${f.n(p.a)}×4` : `(${f.n(p.a)}+${f.n(p.b)})×2`, v: sqr ? qmul(p.a, Q(4)) : dbl(qadd(p.a, p.b)) },
      };
    }
    case 'tri': {
      const a = qnum(p.a),
        h = clamp(qnum(p.h), a * 0.36, a * 1.6);
      let x = triFoot(p.a, p.h, p.p, p.q);
      x = clamp(x, -a * 0.6, a * 1.6);
      const right = Math.abs(x) < a * 0.01,
        rightR = Math.abs(x - a) < a * 0.01;
      if (right) x = 0;
      if (rightR) x = a;
      const T: P2 = [x, h],
        F: P2 = [x, 0];
      const need: Mark[] = [{ id: 'front', a: [0, 0], b: [a, 0], v: u(p.a), d: -13 }, right ? inner('h', T, F, [a, 0], u(p.h), -20, 0.5) : rightR ? inner('h', T, F, [0, 0], u(p.h), 20, 0.5) : inner('h', T, F, [a, 0], u(p.h), 20)];
      const more: Mark[] = [];
      if (p.p && !right) more.push({ id: 'p', a: [0, 0], b: T, v: u(p.p), d: 20, box: true });
      if (p.q && !rightR) more.push({ id: 'q', a: [a, 0], b: T, v: u(p.q), d: -20 });
      const S = half(qmul(p.a, p.h));
      const slant = p.q && !qeq(p.q, p.h) ? p.q : p.p && !qeq(p.p, p.h) ? p.p : null;
      return {
        name: '三角柱',
        H: p.H,
        lie: p.lie,
        width: a,
        shape: { b: [[0, 0], [a, 0], T], need, more },
        plan: {
          face: right || rightR ? '直角三角形' : '三角形',
          other: '長方形',
          rows: [
            { m: `[1/2]×${f.n(p.a)}×${f.n(p.h)}`, label: '底面積の式を書く', desc: right || rightR ? `直角をはさむ2つの辺が、底辺 $${f.n(p.a)}$ cm と高さ $${f.n(p.h)}$ cm になる` : `底面の三角形は、底辺 $${f.n(p.a)}$ cm、高さ $${f.n(p.h)}$ cm` },
            { m: f.n(S), label: '底面積を計算する', desc: `$${f.n(p.a)}×${f.n(p.h)}=${f.n(qmul(p.a, p.h))}$ の半分で、$${f.n(S)}$` },
          ],
          S: qt(S),
          q: '#b{底面積}を求める式は、どれ？',
          ng: [
            [`$${f.n(p.a)}×${f.n(p.h)}$`, 'それだと長方形の面積になるよ。三角形は、その半分'],
            slant ? [`$[1/2]×${f.n(p.a)}×${f.n(slant)}$`, `$${f.n(slant)}$ cm は、ななめの辺だよ。底辺に垂直な長さを使おう`] : null,
            [`$[1/2]×${f.n(p.a)}×${f.n(p.H)}$`, `$${f.n(p.H)}$ cm は、柱の高さだよ。底面の三角形の中にある高さを使おう`],
            [`$(${f.n(p.a)}+${f.n(p.h)})×2$`, 'それは長さの計算だよ。面積は、かけ算で求める'],
          ],
          why: whyTri(f, p.a, p.h, { a, h, x: clamp(x, 0, a) }),
        },
        edges: p.p && p.q ? [p.a, p.q, p.p] : null,
        around: p.p && p.q ? { m: `${f.n(p.a)}+${f.n(p.q)}+${f.n(p.p)}`, v: qadd(qadd(p.a, p.q), p.p) } : null,
      };
    }
    case 'trap': {
      const w = Math.max(qnum(p.a), qnum(p.c)),
        h = clamp(qnum(p.h), w * 0.32, w * 1.3),
        k = h / qnum(p.h);
      const a = qnum(p.a),
        c = qnum(p.c);
      let x = trapFoot(p);
      /* 高さを見やすく変えたときは、ななめの辺のかたむきもいっしょに変える */
      if (k !== 1) x = clamp(x, -0.4 * w, 0.4 * w);
      const s = qadd(p.a, p.c),
        S = half(qmul(s, p.h));
      const lx = Math.abs(x) < EPS * 10 || Math.abs(x) < w * 0.01;
      if (lx) x = 0;
      const t = lx ? 0 : Math.max(x, 0) + Math.min(a, x + c) * 0.24;
      const need: Mark[] = [{ id: 'front', a: [0, 0], b: [a, 0], v: u(p.a), d: -13 }, { id: 'c', a: [x, h], b: [x + c, h], v: u(p.c), d: 13 }, lx ? inner('h', [0, h], [0, 0], [a, 0], u(p.h), -20, 0.5) : inner('h', [t, h], [t, 0], [a, 0], u(p.h), 20, 0.5)];
      const more: Mark[] = [];
      if (p.p && !lx) more.push({ id: 'p', a: [0, 0], b: [x, h], v: u(p.p), d: 20, box: true });
      if (p.q) more.push({ id: 'q', a: [a, 0], b: [x + c, h], v: u(p.q), d: -20 });
      const slant = p.q && !qeq(p.q, p.h) ? p.q : p.p && !qeq(p.p, p.h) ? p.p : null;
      return {
        name: '四角柱',
        H: p.H,
        lie: true,
        width: w,
        shape: { b: [[0, 0], [a, 0], [x + c, h], [x, h]], need, more },
        plan: {
          face: '台形',
          other: '長方形',
          rows: [
            { m: `[1/2]×(${f.n(p.a)}+${f.n(p.c)})×${f.n(p.h)}`, label: '底面積の式を書く', desc: `台形の面積は「（上底＋下底）×高さ」の半分。平行な辺は $${f.n(p.c)}$ cm と $${f.n(p.a)}$ cm` },
            { m: `[1/2]×${f.n(s)}×${f.n(p.h)}`, label: 'かっこの中を計算', desc: `$${f.n(p.a)}+${f.n(p.c)}=${f.n(s)}$` },
            { m: f.n(S), label: '底面積を計算する', desc: `$${f.n(s)}×${f.n(p.h)}=${f.n(qmul(s, p.h))}$ の半分で、$${f.n(S)}$` },
          ],
          S: qt(S),
          q: '台形の面積の式は、どれ？',
          ng: [
            [`$(${f.n(p.a)}+${f.n(p.c)})×${f.n(p.h)}$`, 'それは、台形2つ分の平行四辺形の面積だよ'],
            slant ? [`$[1/2]×(${f.n(p.a)}+${f.n(p.c)})×${f.n(slant)}$`, `$${f.n(slant)}$ cm は、ななめの辺だよ。平行な2つの辺のあいだの長さを使おう`] : null,
            [`$[1/2]×(${f.n(p.a)}+${f.n(p.c)})×${f.n(p.H)}$`, `$${f.n(p.H)}$ cm は、柱の高さだよ。台形の高さは、平行な2つの辺のあいだの長さ`],
            [`$[1/2]×${f.n(p.a)}×${f.n(p.h)}$`, 'それは三角形の面積だよ。平行な2つの辺を、どちらも使おう'],
          ],
          why: whyTrap(f, p.a, p.c, p.h, { a: a / w * 6, c: c / w * 6, h: h / w * 6, x: x / w * 6 }),
        },
        edges: p.p && p.q ? [p.a, p.q, p.c, p.p] : null,
        around: p.p && p.q ? { m: `${f.n(p.a)}+${f.n(p.q)}+${f.n(p.c)}+${f.n(p.p)}`, v: qadd(qadd(p.a, p.q), qadd(p.c, p.p)) } : null,
      };
    }
    case 'quad': {
      const rh = p.s === 'rhom';
      const a = qnum(p.a),
        h = clamp(qnum(p.h), a * 0.4, a * 1.4);
      const S = rh ? half(qmul(p.a, p.h)) : qmul(p.a, p.h);
      const x = a * 0.3;
      const shape: Shape = rh
        ? { b: [[0, 0], [a / 2, h / 2], [0, h], [-a / 2, h / 2]], need: [{ ...inner('d1', [-a / 2, h / 2], [a / 2, h / 2], [0, h], u(p.a), 11, 0.76), corner: [0, h / 2] }, { ...inner('d2', [0, h], [0, 0], [a / 2, h / 2], u(p.h), -20, 0.3), c: undefined }] }
        : { b: [[0, 0], [a, 0], [a + x, h], [x, h]], need: [{ id: 'front', a: [0, 0], b: [a, 0], v: u(p.a), d: -13 }, inner('h', [x, h], [x, 0], [a, 0], u(p.h), 20, 0.5)] };
      return {
        name: '四角柱',
        H: p.H,
        lie: true,
        width: a,
        shape,
        plan: {
          face: rh ? 'ひし形' : '平行四辺形',
          other: '長方形',
          rows: [
            { m: rh ? `[1/2]×${f.n(p.a)}×${f.n(p.h)}` : `${f.n(p.a)}×${f.n(p.h)}`, label: '底面積の式を書く', desc: rh ? `ひし形の面積は「対角線×対角線」の半分。対角線は $${f.n(p.a)}$ cm と $${f.n(p.h)}$ cm` : `平行四辺形の面積は「底辺×高さ」。底辺 $${f.n(p.a)}$ cm、高さ $${f.n(p.h)}$ cm` },
            { m: f.n(S), label: '底面積を計算する', desc: rh ? `$${f.n(p.a)}×${f.n(p.h)}=${f.n(qmul(p.a, p.h))}$ の半分で、$${f.n(S)}$` : `$${f.n(p.a)}×${f.n(p.h)}=${f.n(S)}$` },
          ],
          S: qt(S),
          q: '#b{底面積}を求める式は、どれ？',
          ng: [
            rh ? [`$${f.n(p.a)}×${f.n(p.h)}$`, 'それは、ひし形をかこむ長方形の面積だよ。ひし形は、その半分'] : [`$[1/2]×${f.n(p.a)}×${f.n(p.h)}$`, 'それは三角形の面積だよ。平行四辺形は、切って動かすと長方形になる'],
            [`$${f.n(p.a)}×${f.n(p.H)}$`, `$${f.n(p.H)}$ cm は柱の高さだよ。底面の中にある長さだけを使おう`],
            [`$(${f.n(p.a)}+${f.n(p.h)})×2$`, 'それは長さの計算だよ。面積は、かけ算で求める'],
          ],
          why: rh
            ? why('ひし形の面積は、なぜ半分にするの？', 'ひし形は、2本の対角線がたてと横になる長方形の、ちょうど半分だから。', [{ play: rhombHalf((a / Math.max(a, h)) * 6, (h / Math.max(a, h)) * 6, u(p.a), u(p.h)), note: `長方形は $${f.n(p.a)}×${f.n(p.h)}=${f.n(qmul(p.a, p.h))}$。外がわの4つの直角三角形は、中の4つと同じ形` }], '対角線は、向かい合う頂点をむすんだ線。辺の長さとまちがえないように。')
            : why('平行四辺形は、なぜ底辺×高さなの？', '三角形の部分を切って反対がわへ動かすと、たてと横が同じ長方形になるから。', [{ play: paraCut((a / Math.max(a, h)) * 6, (h / Math.max(a, h)) * 6, (x / Math.max(a, h)) * 6, u(p.a), u(p.h)), note: `長方形の面積は $${f.n(p.a)}×${f.n(p.h)}=${f.u(S, 'cm2')}$` }], '高さは、底辺に**垂直**な長さ。ななめの辺は使わない。'),
        },
        edges: null,
        around: null,
      };
    }
    case 'ell': {
      const M = Math.max(qnum(p.W), qnum(p.T));
      const W = clamp(qnum(p.W) / M, 0.5, 1) * 6,
        T = clamp(qnum(p.T) / M, 0.5, 1) * 6,
        a = W * clamp(qnum(p.a) / qnum(p.W), 0.28, 0.72),
        h = T * clamp(qnum(p.h) / qnum(p.T), 0.28, 0.72);
      const A = qmul(p.W, p.T),
        B = qmul(p.a, p.h),
        S = qsub(A, B);
      return {
        name: 'L字の形の柱',
        H: p.H,
        lie: true,
        width: M,
        shape: {
          b: [[0, 0], [W, 0], [W, T - h], [W - a, T - h], [W - a, T], [0, T]],
          need: [
            { id: 'front', a: [0, 0], b: [W, 0], v: u(p.W), d: -13 },
            { id: 'T', a: [0, 0], b: [0, T], v: u(p.T), d: 20 },
            { id: 'a', a: [W - a, T - h], b: [W, T - h], v: u(p.a), d: 12 },
            { id: 'h', a: [W - a, T - h], b: [W - a, T], v: u(p.h), d: 20 },
          ],
        },
        plan: {
          face: 'L字の形',
          other: '長方形',
          rows: [
            { m: `${f.n(p.W)}×${f.n(p.T)}-${f.n(p.a)}×${f.n(p.h)}`, label: '底面積の式を書く', desc: `$${f.n(p.W)}×${f.n(p.T)}$ の大きい長方形から、欠けている $${f.n(p.a)}×${f.n(p.h)}$ をひく` },
            { m: `${f.n(A)}-${f.n(B)}`, label: 'かけ算を先に', desc: `$${f.n(p.W)}×${f.n(p.T)}=${f.n(A)}$、$${f.n(p.a)}×${f.n(p.h)}=${f.n(B)}$` },
            { m: f.n(S), label: 'ひき算をする', desc: `$${f.n(A)}-${f.n(B)}=${f.n(S)}$` },
          ],
          S: qt(S),
          q: 'L字の形の面積の式は、どれ？',
          ng: [
            [`$${f.n(p.W)}×${f.n(p.T)}$`, '欠けている所まで、入れてしまっているよ'],
            [`$${f.n(p.W)}×${f.n(p.T)}+${f.n(p.a)}×${f.n(p.h)}$`, '右上は、欠けている所だよ。たすのかな、ひくのかな'],
            [`$(${f.n(p.W)}+${f.n(p.T)})×2$`, 'それは、まわりの長さだよ。いまは面積を求めたい'],
          ],
          why: why('L字の形の面積は、どう考えるの？', '長方形ではない形は、長方形をたしたり、ひいたりして考える。', [
            { play: ellParts(W, T, a, h, { all: `${f.n(p.W)}×${f.n(p.T)}`, cut: `${f.n(p.a)}×${f.n(p.h)}` }), note: `$${f.n(A)}-${f.n(B)}=${f.u(S, 'cm2')}$` },
            { text: `2つの長方形に分けてたしても、$${f.n(p.W)}×${f.n(qsub(p.T, p.h))}+${f.n(qsub(p.W, p.a))}×${f.n(p.h)}=${f.n(S)}$ で、同じ答えになる。` },
          ], 'どの辺がどの長さか、図でたしかめてから式を書こう。'),
        },
        edges: [p.W, qsub(p.T, p.h), p.a, p.h, qsub(p.W, p.a), p.T],
        around: { m: `(${f.n(p.W)}+${f.n(p.T)})×2`, v: dbl(qadd(p.W, p.T)), dent: dents(W, T, [[W, T - h], [W - a, T - h], [W - a, T]]) },
      };
    }
    default: {
      const n = p.n,
        W = 6,
        T = clamp(qnum(p.T) / qnum(p.W), 0.6, 1.1) * 6,
        w = W / n,
        t = T / n;
      const wr = qdiv(p.W, Q(n)),
        tr = qdiv(p.T, Q(n));
      const b: P2[] = [[0, 0], [W, 0]];
      for (let i = 1; i <= n; i++) b.push([W - w * (i - 1), t * i], [W - w * i, t * i]);
      b.pop();
      b.push([0, T]);
      const cols = Array.from({ length: n }, (_, i) => qmul(wr, qmul(tr, Q(n - i))));
      const S = cols.reduce((s, v) => qadd(s, v), Q(0));
      const lines: Mark[] = Array.from({ length: n - 1 }, (_, i): Mark => ({ id: `s${i}`, a: [w * (i + 1), t * (n - i - 1)], b: [w * (i + 1), 0], v: '', d: 0, inner: true }));
      return {
        name: '階段の形の柱',
        H: p.H,
        lie: true,
        width: qnum(p.W),
        shape: { b, need: [{ id: 'front', a: [0, 0], b: [W, 0], v: u(p.W), d: -13 }, { id: 'T', a: [0, 0], b: [0, T], v: u(p.T), d: 20 }, { id: 'w', a: [W - w, t], b: [W, t], v: u(wr), d: 12 }, { id: 't', a: [W, 0], b: [W, t], v: u(tr), d: p.w === 's' ? -20 : 18 }], more: lines },
        plan: {
          face: '階段の形',
          other: '長方形',
          rows: [
            { m: cols.map((_, i) => `${f.n(wr)}×${f.n(qmul(tr, Q(n - i)))}`).join('+'), label: '底面積の式を書く', desc: `たてに切って、${n} つの長方形に分ける。どれも横は $${f.n(wr)}$ cm` },
            { m: cols.map((v) => f.n(v)).join('+'), label: 'かけ算を先に', desc: `1つずつの長方形の面積を求める` },
            { m: f.n(S), label: 'ぜんぶたす', desc: `$${cols.map((v) => f.n(v)).join('+')}=${f.n(S)}$` },
          ],
          S: qt(S),
          q: '階段の形の面積の式は、どれ？',
          ng: [
            [`$${f.n(p.W)}×${f.n(p.T)}$`, 'それだと、階段の上のあいている所まで入ってしまうよ'],
            [`$${f.n(wr)}×${f.n(tr)}×${n}$`, 'たての長さは、1つずつちがうよ。左の長方形がいちばん高い'],
            [`$(${f.n(p.W)}+${f.n(p.T)})×2$`, 'それは、まわりの長さだよ。いまは面積を求めたい'],
          ],
          why: why('階段の形の面積は、どう考えるの？', '長方形に分ければ、1つずつ「たて×横」で求められる。', [
            { play: stairCols(W, T, n, cols.map((v) => f.n(v))), note: `左から順に、$${cols.map((v) => f.n(v)).join('$、$')}$。たすと $${f.u(S, 'cm2')}$` },
          ], 'たての長さは、1だん・2だん・…と、だんだん変わる。同じ長さとして計算しないように。'),
        },
        edges: [p.W, ...Array.from({ length: n }, () => [tr, wr]).flat(), p.T],
        around: { m: `(${f.n(p.W)}+${f.n(p.T)})×2`, v: dbl(qadd(p.W, p.T)), dent: dents(W, T, b.slice(2, b.length - 1)) },
      };
    }
  }
}
/** へこんだ所の辺を、外がわへ動かす図 */
function dents(W: number, T: number, mid: readonly P2[]): Scene[] {
  const base: P2[] = [[0, 0], [W, 0], ...mid, [0, T]];
  const f = frameOf([[poly('_', [[0, 0], [W, T]], { open: true }), dim('_1', [0, T], [0, 0], '1', { off: 14 })]], { maxH: 170 });
  const at = (t: number): Scene =>
    put(
      f,
      [
        poly('e', base, { pen: 'b', fill: 0.22, w: 1.6 }),
        /* 横の辺は上へ、たての辺は右へ動かす */
        base.map((p, i) => {
          const q = base[(i + 1) % base.length];
          const hor = Math.abs(p[1] - q[1]) < 1e-9;
          if (i === 0 || i === base.length - 1) return seg(`k${i}`, p, q, { pen: i ? 'c' : 'b', w: 3 });
          const m = (r: P2): P2 => (hor ? [r[0], r[1] + (T - r[1]) * t] : [r[0] + (W - r[0]) * t, r[1]]);
          return seg(`k${i}`, m(p), m(q), { pen: hor ? 'b' : 'c', w: 3 });
        }),
      ],
      'へこんだ所の辺を外がわへ動かすと、長方形のまわりと同じ長さになる図',
    );
  return [at(0), at(1)];
}
function stairCols(W: number, T: number, n: number, v: string[]): Scene[] {
  const w = W / n,
    t = T / n;
  const col = (i: number, d: number): P2[] => {
    const x = w * i + (i - (n - 1) / 2) * d;
    return [[x, 0], [x + w, 0], [x + w, t * (n - i)], [x, t * (n - i)]];
  };
  const at = (d: number, lab: boolean): Scene =>
    fit(
      [
        Array.from({ length: n }, (_, i) => poly(`c${i}`, col(i, d), { pen: 'b', fill: 0.3, w: 2 })),
        lab ? Array.from({ length: n }, (_, i) => ({ k: 'txt' as const, id: `t${i}`, p: [col(i, d)[0][0] + w / 2, (t * (n - i)) / 2] as P2, v: v[i], pen: 'b' as const, bold: true, size: 15 })) : null,
      ],
      '階段の形を、たての長方形に分けた図',
      { maxH: 170 },
    );
  return [at(0, false), at(0.45, true)];
}

/* ---- 体積 ---- */

export interface VolOpt {
  seed: number;
  /** 立体の名前 */
  name: string;
  /** 前の手（回転させるなど）がもうあるか。あれば「底面を見つける」は短くする */
  cont?: boolean;
  /** 横にたおれているか */
  lie?: boolean;
  /** cm³ の説明に使う、直方体の3つの長さ */
  box?: [Rat, Rat, Rat];
  round?: boolean;
  /** 底面積だけ分かっている問題 */
  given?: boolean;
}

/** 底面積を求めるまとまり。図は、見取図から底面を正面に向ける */
export function areaGroup(b: Builder, f: Fm, plan: Plan, fig: ColFig, o: { seed: number; quiz?: boolean }): void {
  const n = plan.rows.length;
  b.group({ label: '底面積を求める', goal: '#b{底面積}を求める', desc: `底面の${plan.face}の面積は $${f.u(plan.S, 'cm2')}$`, quiz: o.quiz === false ? undefined : choose(plan.q, `$${plan.rows[0].m}$`, plan.ng) });
  plan.rows.forEach((r, i) => {
    const last = i === n - 1;
    const S = f.u(plan.S, 'cm2');
    b.step(eq('#b{底面積}', last ? `#b{${r.m}}` : r.m), {
      label: r.label,
      desc: r.desc,
      ...(i === 0 ? { ...fig.toFace(b.figure!), ...(plan.why ? { why: plan.why } : {}) } : last ? { fig: fig.face({ area: S }) } : {}),
    });
  });
}
/** 「どこが底面？」の問い */
function baseQuiz(o: VolOpt, plan: Plan): Quiz[] {
  const f = `${plan.face}の面`;
  if (o.lie)
    return choose(`この${o.name}の、底面はどれ？`, f, [
      ['下になっている面', 'たおれて置いてあるだけだよ。底面は、平行で、形も大きさも同じ2つの面'],
      ['いちばん広い面', '広さでは決まらないよ。向かい合っていて、同じ形の面をさがそう'],
      [`${plan.other}の面`, 'それは側面だよ。底面は、立体の両はしにある2つの面'],
    ]);
  return choose(`この${o.name}の、底面はどれ？`, f, [
    [`まわりの${plan.other}の面`, 'それは側面だよ。底面は、平行で、形も大きさも同じ2つの面'],
    ['いちばん広い面', '広さでは決まらないよ。向かい合っていて、同じ形の面をさがそう'],
  ]);
}
const formQuiz = (): Quiz[] =>
  choose('柱の体積を求める式は、どれ？', '#b{底面積} × #c{高さ}', [
    ['#b{底面積} × #c{高さ} $×[1/3]$', '$[1/3]$ をかけるのは、先がとがった立体（錐）のときだよ'],
    ['#b{底面積} $×2$ ＋ 側面積', 'それは表面積の式だよ。体積は、積み重なった量で考えよう'],
    ['#b{底面のまわりの長さ} × #c{高さ}', 'それは側面の広さになるよ。中身の量を求めるには、面積を積み重ねよう'],
  ]);

/** 柱の体積（底面を見つける → 底面積 → 高さをかける） */
export function volSteps(b: Builder, f: Fm, plan: Plan, fig: ColFig, H: Rat, o: VolOpt): Qt {
  const S = plan.S,
    V = tMul(S, H),
    s3 = f.u(S, 'cm2');
  const first = o.seed % 2 === 0 && !o.round && plan.face !== '長方形' && plan.face !== '正方形';
  b.add(eq('体積', '#b{底面積}×#c{高さ}'), {
    label: '底面を見つける',
    goal: '底面と高さを見つけて、体積の式を書く',
    desc: o.round
      ? '底面は、上と下の#b{円}。平行で、大きさも同じ2つの面'
      : plan.face === '長方形' || plan.face === '正方形'
        ? `下の#b{${plan.face}}を底面とみる。その形が、上まで続いている`
        : o.lie
          ? `平行で、同じ形の2つの面が底面。横にたおしても、#b{${plan.face}}が底面になる`
          : `平行で、形も大きさも同じ2つの面が底面。ここでは#b{${plan.face}}`,
    quiz: first ? baseQuiz(o, plan) : formQuiz(),
    fig: fig.bases(),
    why: whyLayers(f, S, H, fig.grows(GROW, s3), !!o.round),
  });
  if (!o.given) areaGroup(b, f, plan, fig, { seed: o.seed });
  const st = fig.stack(b.figure!, s3);
  b.group({
    label: '高さをかける',
    goal: '#b{底面積}に#c{高さ}をかけて、体積を求める',
    desc: `$${f.q(S)}×${f.n(H)}=${f.q(V)}$。単位は cm³`,
    quiz: hQuiz(f, S, H, V, o),
  });
  b.step(eq('体積', `#b{${f.q(S)}}×#c{${f.n(H)}}`), { label: '数を入れる', desc: `底面積 $${s3}$ が、高さ $${f.n(H)}$ cm のぶんだけ積み重なる`, ...st });
  b.step(eq('体積', `#e{${f.u(V, 'cm3')}}`), { label: '計算して単位をつける', desc: `$${f.q(S)}×${f.n(H)}=${f.q(V)}$。体積だから、単位は cm³`, fig: fig.total(s3, f.u(V, 'cm3')), why: whyCm3(o.box ?? null) });
  return V;
}
/** 高さをかけるときの問い：どの長さをかけるか・式・単位を、問題によって変える */
function hQuiz(f: Fm, S: Qt, H: Rat, V: Qt, o: VolOpt): Quiz[] {
  if (o.seed % 3 === 1)
    return choose('体積は、どれ？', `$${f.u(V, 'cm3')}$`, [
      [`$${f.u(V, 'cm2')}$`, 'cm² は面積の単位だよ。面積に高さをかけると、何の量になるかな'],
      S.pi ? [`$${f.u(qt(V.c), 'cm3')}$`, '底面積についていた $π$ が、消えてしまっているよ'] : [`$${f.u(tAdd(S, qt(H)), 'cm3')}$`, 'たすのではなく、積み重ねる回数だけかけるよ'],
      [`$${f.u(V, 'cm')}$`, 'cm は長さの単位だよ'],
    ]);
  return choose('体積の式に数を入れると、どれ？', `$${f.q(S)}×${f.n(H)}$`, [
    [`$[1/3]×${f.q(S)}×${f.n(H)}$`, '$[1/3]$ をかけるのは、先がとがった立体（錐）のときだよ'],
    S.pi ? [`$${f.n(S.c)}×${f.n(H)}$`, '底面積の $π$ を、わすれているよ'] : [`$${f.q(S)}×2×${f.n(H)}$`, '底面は2つあるけれど、積み重なっているのは1つ分の形だよ'],
    [`$${f.q(S)}+${f.n(H)}$`, 'たすのではなく、高さのぶんだけ積み重ねるよ'],
  ]);
}

/* ---- 円柱の底面積 ---- */

export function circlePlan(f: Fm, r: Rat, o: { d?: boolean; why?: boolean } = {}): Plan {
  const S = pi(sq(r));
  return {
    face: '円',
    other: 'まがった面',
    rows: [
      { m: `π×${f.n(r)}^2`, label: '底面積の式を書く', desc: `円の面積は $π×$半径$×$半径。半径は $${f.n(r)}$ cm` },
      { m: f.q(S), label: '底面積を計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(sq(r))}$。数を前に、$π$ をうしろに書く` },
    ],
    S,
    q: '#b{底面積}（円の面積）の式は、どれ？',
    ng: [
      [`$${f.n(r)}^2$`, '半径×半径だけだと、正方形の面積になってしまうよ。円の面積には、もう1つかけるものがある'],
      o.d ? [`$π×${f.n(dbl(r))}^2$`, `$${f.n(dbl(r))}$ cm は直径だよ。円の面積は半径を使う`] : [`$2×π×${f.n(r)}$`, 'それは円周（まわりの長さ）の式だよ'],
      o.d ? [`$π×${f.n(dbl(r))}$`, 'それは円周（まわりの長さ）の式だよ'] : [`$π×${f.n(dbl(r))}^2$`, `$${f.n(dbl(r))}$ cm は直径だよ。円の面積は半径を使う`],
      [`$π×${f.n(r)}×2$`, '「2乗」は、同じ数を2回かけることだよ'],
    ],
    why: whyCircle(f, r),
  };
}
/** 直径しか書いていないとき、半径を先に求める */
export function radiusGroup(b: Builder, f: Fm, r: Rat, fig: Scene): void {
  const d = dbl(r);
  b.group({
    label: '半径を求める',
    goal: '直径から、#b{半径}を求める',
    desc: `直径 $${f.n(d)}$ cm の半分が半径。$${f.n(r)}$ cm`,
    quiz: choose('底面の円の#b{半径}は、どれ？', `$${f.u(r)}$`, [
      [`$${f.u(d)}$`, '図の線は、円のはしからはしまでの長さだよ'],
      [`$${f.u(dbl(d))}$`, '半径は、直径より短いよ'],
    ]),
  });
  b.step(eq('#b{半径}', `${f.n(d)}÷2`), { label: '直径を半分にする', desc: `$${f.n(d)}$ cm は直径（円のはしからはしまで）。中心からの長さは、その半分`, why: whyDia(f, d, b.figure!) });
  b.step(eq('#b{半径}', `#b{${f.u(r)}}`), { label: '半径を計算する', desc: `$${f.n(d)}÷2=${f.n(r)}$。ここからは、半径 $${f.n(r)}$ cm を使う`, fig });
}

/* ---- 表面積 ---- */

/** 角柱の表面積（want が l なら、側面積だけ） */
export function priSurface(b: Builder, f: Fm, set: PriSet, fig: PrismFig, want: 's' | 'l', seed: number): Qt {
  const S = set.plan.S,
    P = set.around!,
    H = set.H,
    A = qmul(P.v, H);
  const lab = set.edges!.map((v) => f.u(v));
  const n = lab.length;
  const cubeNet = fig.net({ hi: 'all' });
  const shot = fig.open(b.figure!, cubeNet);
  const opens = fig.opens([0, 0.34, 0.67, 1]);
  b.add(eq(want === 's' ? '表面積' : '#a{側面積}', want === 's' ? '#b{底面積}×2+#a{側面積}' : '#c{高さ}×#b{底面のまわり}'), {
    label: '展開図にひらく',
    goal: '立体をひらいて、どんな面があるかを見る',
    desc: want === 's' ? `#b{底面}は上と下に2つ。#a{側面}は、ひらくと1つの大きな長方形になる` : '#a{側面}をひらくと、1つの大きな長方形になる',
    quiz: want === 's' ? surfaceQuiz(set.name) : sideQuiz(),
    ...shot,
    why: whySurface(opens, `${set.name}は、底面2つと、側面${n > 4 ? '' : `の長方形${n} つ`}に分かれる`, '底面は2つある。1つしかたさないまちがいが、とても多い。'),
  });
  if (want === 's') {
    const net = (o: { hi: 'base' | 'side' | 'edge' | 'all'; S?: string }): Scene => fig.net(o);
    b.group({ label: '底面積を求める', goal: '#b{底面}1つの面積を求める', desc: `底面の${set.plan.face}の面積は $${f.u(S, 'cm2')}$`, quiz: choose(set.plan.q, `$${set.plan.rows[0].m}$`, set.plan.ng) });
    set.plan.rows.forEach((r, i) => {
      const last = i === set.plan.rows.length - 1;
      b.step(eq('#b{底面積}', last ? `#b{${r.m}}` : r.m), { label: r.label, desc: r.desc, ...(i === 0 ? { fig: net({ hi: 'base' }), ...(set.plan.why ? { why: set.plan.why } : {}) } : last ? { fig: net({ hi: 'base', S: f.u(S, 'cm2') }) } : {}) });
    });
  }
  const s2 = want === 's' ? f.u(S, 'cm2') : undefined;
  b.group({
    label: '側面の横の長さ',
    goal: '#a{側面}の長方形の、横の長さを求める',
    desc: `横の長さは、底面のまわりの長さと同じ $${f.n(P.v)}$ cm`,
    quiz: choose('側面の長方形の、横の長さは？', '底面の**まわりの長さ**と同じ', [
      ['底面の面積と同じ', '面積と長さは、くらべられないよ。展開図の、下の辺を見よう'],
      [`底面の1つの辺と同じ`, '側面は、底面の辺の数だけつながっているよ'],
      ['柱の高さと同じ', '高さは、長方形のたての長さになるよ'],
    ]),
  });
  b.step(eq('横', P.m), { label: 'まわりの長さの式', desc: P.dent ? 'へこんだ所の辺を外へ動かして考えると、大きい長方形のまわりと同じ長さ' : `底面の辺が、順にならんでいる。ぜんぶたすと横の長さ`, fig: fig.net({ hi: 'edge', edges: lab, S: s2 }), why: P.dent ? whyDent(P.dent, f, ...denOf(set)) : whyEdge([...opens].reverse(), `${P.m}=${f.n(P.v)}`, n) });
  b.step(eq('横', f.u(P.v)), { label: '横の長さを計算する', desc: /^\(.*\)×2$/.test(P.m) ? `$${P.m.slice(1, -3)}=${f.n(half(P.v))}$ だから、$${f.n(half(P.v))}×2=${f.n(P.v)}$` : `$${P.m}=${f.n(P.v)}$`, fig: fig.net({ hi: 'edge', sum: f.u(P.v), S: s2 }) });
  b.group({
    label: '側面積を求める',
    goal: 'たて×横 で、#a{側面積}を求める',
    desc: `たて $${f.n(H)}$ cm、横 $${f.n(P.v)}$ cm の長方形だから、$${f.u(A, 'cm2')}$`,
    quiz: seed % 2
      ? choose('#a{側面積}の式は、どれ？', `$${f.n(H)}×${f.n(P.v)}$`, [
          [`$(${f.n(H)}+${f.n(P.v)})×2$`, 'それは、長方形のまわりの長さだよ'],
          [`$[1/2]×${f.n(H)}×${f.n(P.v)}$`, '側面は長方形だから、半分にはしないよ'],
          [`$${f.n(H)}×${f.n(set.edges![0])}$`, 'それは、側面のうちの1まい分だけだよ'],
        ])
      : undefined,
  });
  b.step(eq('#a{側面積}', `#c{${f.n(H)}}×${f.n(P.v)}`), { label: '側面積の式を書く', desc: `たては柱の#c{高さ} $${f.n(H)}$ cm、横は $${f.n(P.v)}$ cm`, fig: fig.net({ hi: 'side', sum: f.u(P.v), S: s2 }) });
  b.step(eq('#a{側面積}', want === 'l' ? `#e{${f.u(A, 'cm2')}}` : `#a{${f.n(A)}}`), { label: '側面積を計算する', desc: `$${f.n(H)}×${f.n(P.v)}=${f.n(A)}$`, fig: fig.net({ hi: want === 'l' ? 'side' : 'all', sum: f.u(P.v), S: s2, A: f.u(A, 'cm2') }), ...(want === 'l' ? { why: whyEach(f, set) } : {}) });
  if (want === 'l') return qt(A);
  return sumFaces(b, f, S, qt(A), `上と下の底面で $${f.q(S)}×2=${f.q(tMul(S, Q(2)))}$`, whyEach(f, set));
}
const denOf = (s: PriSet): [Rat, Rat] => {
  const e = s.edges!;
  return [e[0], e[e.length - 1]];
};
/** 面を1まいずつ計算しても同じ、という説明 */
function whyEach(f: Fm, set: PriSet): Why {
  const e = set.edges!,
    H = set.H;
  const parts = e.map((v) => f.n(qmul(v, H)));
  const sum = e.reduce((s, v) => qadd(s, v), Q(0));
  const list = parts.length > 5 ? null : parts.join('+');
  return why('側面を1まいずつ計算しても、同じになる？', '同じになる。たてがどれも柱の高さだから、横だけ先にたしてもよい。', [
    list
      ? { lines: [eq('1まいずつ', list), eq('合わせて', `${f.n(H)}×${f.n(sum)}=${f.n(qmul(sum, H))}`)], note: `$${e.map((v) => `${f.n(v)}×${f.n(H)}`).join('$、$')}$ を、ぜんぶたしている` }
      : { text: `側面は ${parts.length} まい。1まいずつの面積をぜんぶたしても、$${f.n(qmul(sum, H))}$ になる。まとめて計算すると、数えわすれがない。` },
  ], '1まいずつ計算するときは、面の数をわすれないように、図に印をつけよう。');
}
const surfaceQuiz = (name: string): Quiz[] =>
  choose(`${name}の表面積は、どうやって求める？`, '#b{底面積} $×2$ ＋ #a{側面積}', [
    ['#b{底面積} ＋ #a{側面積}', '展開図を見よう。底面は、上にも下にもあるよ'],
    ['#b{底面積} × #c{高さ}', 'それは体積の式だよ。表面積は、まわりの面の広さの合計'],
    ['#a{側面積} だけ', '底面も、外から見える面だよ'],
  ]);
const sideQuiz = (): Quiz[] =>
  choose('#a{側面}をひらくと、どんな形になる？', '1つの長方形', [
    ['おうぎ形', 'それは円錐の側面だよ。柱の側面は、たての長さがどこも同じ'],
    ['三角形がならんだ形', 'それは角錐の側面だよ'],
  ]);

/** 底面積×2 と側面積をたす */
export function sumFaces(b: Builder, f: Fm, S: Qt, A: Qt, note: string, w?: Why): Qt {
  const D = tMul(S, Q(2)),
    T = tAdd(D, A);
  b.group({
    label: 'ぜんぶの面をたす',
    goal: '底面2つと側面をたして、表面積を求める',
    desc: `$${f.q(D)}+${f.q(A)}=${f.q(T)}$。面積だから、単位は cm²`,
    quiz: choose('表面積の式に数を入れると、どれ？', `$${f.q(S)}×2+${f.q(A)}$`, [
      [`$${f.q(S)}+${f.q(A)}$`, '底面は、上と下に2つあるよ'],
      [`$(${f.q(S)}+${f.q(A)})×2$`, '側面は、ひとつながりで1つだけ。2倍するのは、どの面かな'],
      [`$${f.q(S)}×${f.q(A)}$`, '面積どうしは、合わせるときにたすよ'],
    ]),
  });
  b.step(eq('表面積', `#b{${f.q(S)}}×2+#a{${f.q(A)}}`), { label: '数を入れる', desc: '底面は2つあるから、2倍する', ...(w ? { why: w } : {}) });
  b.step(eq('表面積', `#b{${f.q(D)}}+#a{${f.q(A)}}`), { label: 'かけ算を先に', desc: note });
  b.step(eq('表面積', `#e{${f.u(T, 'cm2')}}`), { label: 'たして単位をつける', desc: `$${f.q(D)}+${f.q(A)}=${f.q(T)}$。面積だから、単位は cm²`, ...(S.pi ? { why: whyPi(f, D.c, A.c, '+') } : {}) });
  return T;
}

/** 円柱の表面積（want が l なら、側面積だけ） */
export function cylSurface(b: Builder, f: Fm, r: Rat, h: Rat, fig: CylFig, want: 's' | 'l', seed: number, o: { d?: boolean } = {}): Qt {
  const S = pi(sq(r)),
    C = pi(dbl(r)),
    A = tMul(C, h);
  const cm2 = (q: Qt): string => f.u(q, 'cm2');
  const opens = fig.opens([0, 0.34, 0.67, 1]);
  b.add(eq(want === 's' ? '表面積' : '#a{側面積}', want === 's' ? '#b{底面積}×2+#a{側面積}' : '#c{高さ}×#b{底面の円周}'), {
    label: '展開図にひらく',
    goal: '円柱をひらいて、どんな面があるかを見る',
    desc: want === 's' ? '#b{円}が2つと、#a{側面}の長方形が1つになる' : 'まがっていた#a{側面}は、ひらくと長方形になる',
    quiz: want === 's' ? surfaceQuiz('円柱') : sideQuiz(),
    ...fig.open(b.figure!, fig.net({ hi: 'all' })),
    why: whySurface(opens, '円柱は、円が2つと長方形が1つに分かれる。まがった面も、ひらけば平らな長方形', '底面の円は2つある。1つしかたさないまちがいが、とても多い。'),
  });
  if (want === 's') {
    const plan = circlePlan(f, r, { d: o.d });
    b.group({ label: '底面積を求める', goal: '#b{底面}の円1つの面積を求める', desc: `円の面積は $${cm2(S)}$`, quiz: choose(plan.q, `$${plan.rows[0].m}$`, plan.ng) });
    b.step(eq('#b{底面積}', plan.rows[0].m), { label: plan.rows[0].label, desc: plan.rows[0].desc, fig: fig.net({ hi: 'base' }), why: plan.why });
    b.step(eq('#b{底面積}', `#b{${plan.rows[1].m}}`), { label: plan.rows[1].label, desc: plan.rows[1].desc, fig: fig.net({ hi: 'base', S: cm2(S) }) });
  }
  const s2 = want === 's' ? cm2(S) : undefined;
  b.group({
    label: '側面の横の長さ',
    goal: '#a{側面}の長方形の、横の長さを求める',
    desc: `横の長さは、底面の円周と同じ $${f.pi(C.c)}$ cm`,
    quiz: choose('側面の長方形の、横の長さはどれ？', `$2π×${f.n(r)}$（底面の円周）`, [
      [`$${f.n(dbl(r))}$（底面の直径）`, '巻いてある紙をひらくと、円のまわり1周分の長さになるよ'],
      [`$π×${f.n(r)}^2$（底面の円の面積）`, '面積ではなく、長さを考えよう'],
      [`$${f.n(h)}$（円柱の高さ）`, '高さは、長方形のたての長さになるよ'],
    ]),
  });
  b.step(eq('横', `2π×${f.n(r)}`), { label: '円周の式を書く', desc: `円周は $2π×$半径。底面の円のまわりが、そのまま横の長さになる`, ...fig.roll(b.figure!, `2π×${f.n(r)}'cm'`), why: whyRoll(f, r, fig.rolls([0, 0.35, 0.7, 1], `2π×${f.n(r)}'cm'`)) });
  b.step(eq('横', f.u(C)), { label: '横の長さを計算する', desc: `$2×${f.n(r)}=${f.n(C.c)}$ だから、$${f.pi(C.c)}$`, fig: fig.net({ hi: 'edge', c: f.u(C) }) });
  b.group({
    label: '側面積を求める',
    goal: 'たて×横 で、#a{側面積}を求める',
    desc: `たて $${f.n(h)}$ cm、横 $${f.pi(C.c)}$ cm の長方形だから、$${cm2(A)}$`,
    quiz: seed % 2 ? choose('#a{側面積}の式は、どれ？', `$${f.n(h)}×${f.pi(C.c)}$`, [[`$${f.n(h)}×${f.pi(S.c)}$`, 'それは体積の計算だよ。長方形の「たて×横」を考えよう'], [`$${f.n(h)}×${f.n(dbl(r))}$`, '横の長さは、直径ではなく円周だよ'], [`$[1/2]×${f.n(h)}×${f.pi(C.c)}$`, '側面は長方形だから、半分にはしないよ']]) : undefined,
  });
  b.step(eq('#a{側面積}', `#c{${f.n(h)}}×${f.pi(C.c)}`), { label: '側面積の式を書く', desc: `たては#c{高さ} $${f.n(h)}$ cm、横は円周 $${f.pi(C.c)}$ cm`, fig: fig.net({ hi: 'side', c: f.u(C), S: s2 }) });
  b.step(eq('#a{側面積}', want === 'l' ? `#e{${cm2(A)}}` : `#a{${f.q(A)}}`), { label: '側面積を計算する', desc: `$${f.n(h)}×${f.n(C.c)}=${f.n(A.c)}$。$π$ はそのまま残す`, fig: fig.net({ hi: want === 'l' ? 'side' : 'all', c: f.u(C), S: s2, A: cm2(A) }), ...(want === 'l' ? { why: whyPiMul(f, h, C.c) } : {}) });
  if (want === 'l') return A;
  return sumFaces(b, f, S, A, `上と下の円で $${f.q(S)}×2=${f.q(tMul(S, Q(2)))}$`);
}
/** 数 × π のかけ算 */
const whyPiMul = (f: Fm, h: Rat, c: Rat): Why =>
  why('$π$ がついた数は、どうやってかけるの？', '$π$ は1つの数だから、$x$ と同じように、うしろに残しておけばいい。', [{ lines: [eq(`${f.n(h)}×${f.pi(c)}`, `${f.n(h)}×${f.n(c)}×π`), eq(`${f.n(h)}×${f.pi(c)}`, f.pi(qmul(h, c)))], note: `$${f.n(h)}×${f.n(c)}x=${f.n(qmul(h, c))}x$ と同じ` }], '$π$ のところに 3.14 を入れて計算しなくてよい。答えは $π$ のまま。');

/* ---- 1問ごとの組み立て ---- */

const vOut = (f: Fm, V: Qt): string => `$${f.u(V, 'cm3')}$`;
const sOut = (f: Fm, S: Qt): string => `$${f.u(S, 'cm2')}$`;

export function solvePrism(b: Builder, p: PriP, f: Fm): { answer: string; check: string; doneGoal: string } {
  const set = setOf(p, f),
    w = 'w' in p ? p.w : 'v';
  const fig = new PrismFig(set.name, set.shape, set.H, f.u(set.H), { lie: set.lie && w === 'v', width: set.width, ...(p.k === 'box' || (set.lie && w === 'v') ? {} : { cam: { yaw: -18, pitch: 30 } }) });
  const seed = seedOf(set.plan.S.c, set.H, p.k.length);
  b.start([], { label: '問題の図', desc: startDesc(p, f, set), goal: goalOf(w), fig: fig.start() });
  if (w === 'v') {
    const V = volSteps(b, f, set.plan, fig, set.H, { seed, name: set.name, lie: set.lie, ...(p.k === 'box' ? { box: [p.a, p.b, p.h] } : {}) });
    return { answer: vOut(f, V), check: volCheck(p, f, V), doneGoal: '体積が求められた！' };
  }
  const S = priSurface(b, f, set, fig, w, seed);
  return { answer: sOut(f, S), check: surfCheck(f, set, S, w), doneGoal: w === 's' ? '表面積が求められた！' : '側面積が求められた！' };
}
export const goalOf = (w: 'v' | 's' | 'l'): string => (w === 'v' ? '立体の体積を求める' : w === 's' ? '立体の表面積を求める' : '側面の面積を求める');

function startDesc(p: PriP, f: Fm, set: PriSet): string {
  switch (p.k) {
    case 'box':
      return qeq(p.a, p.b) ? `底面は、1辺 $${f.n(p.a)}$ cm の#b{正方形}。高さは $#c{${f.n(p.h)}}$ cm` : `底面は、$${f.n(p.a)}$ cm と $${f.n(p.b)}$ cm の#b{長方形}。高さは $#c{${f.n(p.h)}}$ cm`;
    case 'tri':
      return `底面は、底辺 $${f.n(p.a)}$ cm、高さ $${f.n(p.h)}$ cm の#b{三角形}。柱の高さは $#c{${f.n(p.H)}}$ cm`;
    case 'trap':
      return `底面は、平行な辺が $${f.n(p.c)}$ cm と $${f.n(p.a)}$ cm の#b{台形}。柱の高さは $#c{${f.n(p.H)}}$ cm`;
    case 'quad':
      return p.s === 'rhom' ? `底面は、対角線が $${f.n(p.a)}$ cm と $${f.n(p.h)}$ cm の#b{ひし形}。柱の高さは $#c{${f.n(p.H)}}$ cm` : `底面は、底辺 $${f.n(p.a)}$ cm、高さ $${f.n(p.h)}$ cm の#b{平行四辺形}。柱の高さは $#c{${f.n(p.H)}}$ cm`;
    default:
      return `#b{${set.plan.face}}の面を底面とみると、高さ $#c{${f.n(set.H)}}$ cm の柱になる`;
  }
}

function volCheck(p: PriP, f: Fm, V: Qt): string {
  const v = f.n(V.c);
  switch (p.k) {
    case 'box': {
      if ([p.a, p.b, p.h].every((x) => x.d === 1)) return `1辺 1 cm の立方体は、手前の面に $${f.n(p.a)}×${f.n(p.h)}=${f.n(qmul(p.a, p.h))}$ 個。それがおくへ $${f.n(p.b)}$ 列で、$${v}$ 個。同じ答えになる`;
      return `手前の面を底面とみると、$${f.n(p.a)}×${f.n(p.h)}×${f.n(p.b)}=${v}$。どの面を底面にしても、同じ答えになる`;
    }
    case 'tri':
      return `底面が $${f.n(p.a)}$ cm と $${f.n(p.h)}$ cm の長方形なら、直方体の体積は $${f.n(p.a)}×${f.n(p.h)}×${f.n(p.H)}=${f.n(qmul(qmul(p.a, p.h), p.H))}$。三角柱はその半分だから、$${v}$`;
    case 'trap': {
      const big = qmul(qmul(qadd(p.a, p.c), p.h), p.H);
      return `同じ柱を2つ合わせると、底辺が $${f.n(qadd(p.a, p.c))}$ cm の平行四辺形の柱になる。その体積 $${f.n(big)}$ の半分で、$${v}$`;
    }
    case 'quad':
      return p.s === 'rhom' ? `かこむ直方体の体積は $${f.n(p.a)}×${f.n(p.h)}×${f.n(p.H)}=${f.n(qmul(qmul(p.a, p.h), p.H))}$。ひし形の柱はその半分だから、$${v}$` : `底面の三角形を切って動かすと、直方体になる。$${f.n(p.a)}×${f.n(p.h)}×${f.n(p.H)}=${v}$`;
    case 'ell': {
      const big = qmul(qmul(p.W, p.T), p.H),
        c = qmul(qmul(p.a, p.h), p.H);
      return `大きい直方体から、欠けた直方体をひいても求められる。$${f.n(big)}-${f.n(c)}=${v}$`;
    }
    default: {
      /* 同じ階段をさかさにして合わせると、段1つ分だけ高い直方体になる */
      const T2 = qmul(p.T, qdiv(Q(p.n + 1), Q(p.n))),
        two = qmul(qmul(p.W, T2), p.H);
      return `同じ階段をさかさにして合わせると、横 $${f.n(p.W)}$ cm、たて $${f.n(T2)}$ cm の直方体になる。その体積 $${f.n(two)}$ の半分で、$${v}$`;
    }
  }
}
function surfCheck(f: Fm, set: PriSet, S: Qt, w: 's' | 'l'): string {
  const e = set.edges!;
  const parts = e.map((v) => f.n(qmul(v, set.H)));
  const s = set.plan.S;
  if (parts.length > 5) {
    /* 辺が多いので、1まいずつではなく、へこんでいない直方体とくらべる（側面積は同じで、底面だけが減る） */
    const box = qmul(e[0], e[e.length - 1]),
      big = qadd(dbl(box), qmul(set.around!.v, set.H)),
      gap = dbl(qsub(box, s.c));
    return `へこんでいない直方体なら、表面積は $${f.n(big)}$。へこんで減るのは、底面2つ分の $${f.n(qsub(box, s.c))}×2=${f.n(gap)}$ だけ。$${f.n(big)}-${f.n(gap)}=${f.n(S.c)}$ で、同じ答えになる`;
  }
  return w === 'l' ? `側面を1まいずつ計算して、$${parts.join('+')}=${f.n(S.c)}$ で、同じ答えになる` : `面を1まいずつたしてみる。$${[f.q(s), f.q(s), ...parts].join('+')}=${f.n(S.c)}$ で、同じ答えになる`;
}

export function solveCyl(b: Builder, p: Of<'cyl'>, f: Fm): { answer: string; check: string; doneGoal: string } {
  const { r, h, w } = p;
  const fig = new CylFig(r, h, { r: f.u(r), h: f.u(h), ...(p.d ? { d: f.u(dbl(r)) } : {}) });
  const seed = seedOf(r, h, 3);
  b.start([], { label: '問題の図', desc: p.d ? `底面は、直径 $${f.n(dbl(r))}$ cm の#b{円}。高さは $#c{${f.n(h)}}$ cm` : `底面は、半径 $${f.n(r)}$ cm の#b{円}。高さは $#c{${f.n(h)}}$ cm`, goal: goalOf(w), fig: fig.start() });
  if (p.d) radiusGroup(b, f, r, fig.start({ half: true }));
  if (w === 'v') {
    const V = volSteps(b, f, circlePlan(f, r, { d: p.d }), fig, h, { seed, name: '円柱', round: true });
    return { answer: vOut(f, V), check: cylCheck(f, r, h, V), doneGoal: '体積が求められた！' };
  }
  const S = cylSurface(b, f, r, h, fig, w, seed, { d: p.d });
  const all = pi(qmul(dbl(r), qadd(r, h)));
  return {
    answer: sOut(f, S),
    check: w === 's' ? `まとめて $2π×$半径×（半径＋高さ） でも計算できる。$2π×${f.n(r)}×(${f.n(r)}+${f.n(h)})=${f.q(all)}$ で、同じ答えになる` : `側面を、たて $${f.n(h)}$ cm、横 $${near(pi(dbl(r)))}$ cm くらいの長方形とみると、だいたい $${near(S)}'cm'^2$ になる。$${f.q(S)}$ と同じくらい`,
    doneGoal: w === 's' ? '表面積が求められた！' : '側面積が求められた！',
  };
}
export function cylCheck(f: Fm, r: Rat, h: Rat, V: Qt): string {
  const box = qmul(sq(dbl(r)), h);
  return `円柱がぴったり入る正四角柱とくらべる。その体積は $${f.n(dbl(r))}×${f.n(dbl(r))}×${f.n(h)}=${f.n(box)}$。円柱は $${f.q(V)}$（だいたい ${near(V)}）で、少し小さい。よさそうだ`;
}

