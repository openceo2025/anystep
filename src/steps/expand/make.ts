/* 展開STEP：出題。どれも、人が打って入れられる形（Vals）で返す。数は、途中の計算が大きくなりすぎないようにえらぶ。 */
import { Q, type Rat } from '../../core/rational.ts';
import { term1, type Term } from '../../kit/algebra.ts';
import { answerOf, expandProd, mistakes, multOf, sumMx, tidy } from '../../kit/multi.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { mWidth, mx } from '../../math/m.ts';
import { coefMx, sMx } from '../../math/num.ts';
import { signSlips } from './hunt.ts';

type Make = (t: Tools) => Vals;
type Num = number | Rat;
const q = (n: Num): Rat => (typeof n === 'number' ? Q(n) : n);
/** 2x+3 のような式（b が 0 なら、うしろは書かない） */
const lin = (a: Num, v: string, b: Num): string => `${coefMx(q(a), v, true)}${q(b).n ? sMx(q(b)) : ''}`;
/** 2x-3y のような式 */
const two = (a: Num, v: string, b: Num, w: string): string => `${coefMx(q(a), v, true)}${coefMx(q(b), w, false)}`;
const ex = (s: string, how: 'auto' | 'each' = 'auto'): Vals => vals('ex', [s], [how]);
const sign = (t: Tools, p: number = 0.5): 1 | -1 => (t.chance(p) ? -1 : 1);
/** 重みをつけて、型を1つえらぶ */
const choose = (t: Tools, list: readonly (readonly [number, Make])[]): Vals => {
  let r = t.rng() * list.reduce((s, [w]) => s + w, 0);
  for (const [w, f] of list) if ((r -= w) < 0) return f(t);
  return list[0][1](t);
};
const letter = (t: Tools): string => t.pick(['x', 'x', 'x', 'a', 'y']);
/** 公式を使う問題の文字。公式の a とまぎれるので、a は使わない（a のある式は、レベル3で ○・△ の公式といっしょに出す） */
const letterF = (t: Tools): string => t.pick(['x', 'x', 'x', 'x', 'y']);

/* ==== レベル1：展開の基本 ==== */

/** 2a(3a-5b)・4x(x+3)・-3x(2x-4y+1)・(x-3y)×(-2x) */
const mono: Make = (t) => {
  const [v, w] = t.pick([
      ['x', 'y'],
      ['a', 'b'],
    ]),
    k = t.pick([2, 3, 4, 5]) * sign(t, 0.35),
    a = t.pick([1, 1, 2, 3]),
    b = t.pick([1, 2, 3, 4, 5]) * sign(t),
    second = t.chance(0.55) ? w : '';
  const kx = coefMx(Q(k), v, true),
    inner = second ? two(a, v, b, second) : lin(a, v, b);
  return ex(t.chance(0.2) ? `(${inner})×${k < 0 ? `(${kx})` : kx}` : `${kx}(${inner})`);
};
const mono3: Make = (t) => {
  const [v, w] = t.pick([
      ['x', 'y'],
      ['a', 'b'],
    ]),
    k = t.pick([2, 3, 4]) * sign(t, 0.6);
  return ex(`${coefMx(Q(k), v, true)}(${two(t.pick([1, 2, 3]), v, t.pick([1, 2, 3, 4]) * sign(t), w)}${sMx(Q(t.pick([1, 2, 5]) * sign(t)))})`);
};
/** (4x^2+6x)÷2x・(6a^2b-9ab)÷(-3ab)。1 が残る項も、ときどき出す */
const div: Make = (t) => {
  const both = t.chance(0.35),
    [v, w] = t.pick([
      ['x', 'y'],
      ['a', 'b'],
    ]);
  const k = t.pick([2, 3, 4, 5]) * sign(t, 0.3),
    by = term1(k, both ? { [v]: 1, [w]: 1 } : { [v]: 1 });
  const quo = [term1(t.pick([1, 2, 3, 4]), { [v]: 1 }), both || t.chance(0.5) ? term1(t.pick([1, 1, 2, 3, 5]) * sign(t), {}) : term1(t.pick([1, 2, 3]) * sign(t), { [w]: 1 })];
  return vals('div', [sumMx(expandProd(quo, [by])), k < 0 ? `(${sumMx([by])})` : sumMx([by])]);
};
/** 同類項の出ない、4つの組：(x+2)(y+5)・(a-3)(b+4)・(a+b)(x+y) */
const four: Make = (t) => {
  if (t.chance(0.3)) return ex(`(${two(1, 'a', sign(t, 0.4), 'b')})(${two(t.pick([1, 1, 2]), 'x', t.pick([1, 1, 3]) * sign(t, 0.4), 'y')})`);
  const [v, w] = t.pick([
    ['x', 'y'],
    ['a', 'b'],
  ]);
  return ex(`(${lin(1, v, t.pick([2, 3, 4, 5, 6]) * sign(t, 0.4))})(${lin(t.pick([1, 1, 2]), w, t.pick([1, 2, 3, 5, 7]) * sign(t, 0.4))})`);
};
/** 公式を使わずに、1つずつかける：(2x-1)(x+4) */
const each: Make = (t) => {
  const v = letter(t);
  return until(() => {
    const a = t.pick([1, 1, 2, 3]),
      b = t.pick([1, 2, 3, 4, 5]) * sign(t, 0.4),
      d = t.pick([1, 2, 3, 4, 5]) * sign(t, 0.35);
    return a * d + b !== 0 && !(a === 1 && b === d) && ex(`(${lin(a, v, b)})(${lin(1, v, d)})`, 'each');
  });
};
/** x(x+2)-3x(x-1) */
const monoSum: Make = (t) => {
  const v = letter(t);
  return until(() => {
    const p = t.pick([1, 1, 2, 3]),
      r = t.pick([1, 2, 3]) * sign(t, 0.65),
      s = `${coefMx(Q(p), v, true)}(${lin(1, v, t.pick([1, 2, 3, 4, 5]) * sign(t))})${coefMx(Q(r), v, false)}(${lin(t.pick([1, 1, 2]), v, t.pick([1, 2, 3, 4]) * sign(t))})`;
    return answerOf(multOf(s)).length === 2 && ex(s);
  });
};

/* ==== レベル2：乗法公式 ==== */

const ab: Make = (t) =>
  until(() => {
    const v = letterF(t),
      a = t.ri(1, 9) * sign(t),
      b = t.ri(1, 9) * sign(t);
    return Math.abs(a) !== Math.abs(b) && Math.abs(a * b) <= 48 && ex(`(${lin(1, v, a)})(${lin(1, v, b)})`);
  });
const sq: Make = (t) => ex(`(${lin(1, letterF(t), t.ri(1, 9) * sign(t))})^2`);
const pm: Make = (t) => {
  const v = letterF(t),
    n = t.ri(1, 10);
  if (t.chance(0.25)) return ex(`(${n}+${v})(${n}-${v})`);
  return ex(t.chance(0.3) ? `(${v}-${n})(${v}+${n})` : `(${v}+${n})(${v}-${n})`);
};
const hole: Make = (t) => {
  const a = t.ri(2, 8),
    b = until(() => {
      const x = t.ri(1, 9);
      return x !== a && x;
    });
  return t.chance(0.55) ? vals('hole', [a, a * b], ['prod']) : vals('hole', [a, a + b], ['sum']);
};
const rect: Make = (t) => {
  const a = t.ri(1, 6),
    b = until(() => {
      const x = t.ri(1, 6);
      return x !== a && x;
    }),
    same = t.chance(0.2);
  return vals('rect', [a, same ? a : b], same ? ['up', 'down'] : [t.pick(['up', 'down']), t.pick(['up', 'down'])]);
};

/* ==== レベル3：いろいろな展開 ==== */

const abCoef: Make = (t) => {
  const v = letterF(t),
    k = t.pick([2, 3, 4, 5]);
  return until(() => {
    const a = t.ri(1, 7) * sign(t),
      b = t.ri(1, 7) * sign(t);
    return Math.abs(a) !== Math.abs(b) && ex(`(${lin(k, v, a)})(${lin(k, v, b)})`);
  });
};
const sqCoef: Make = (t) => {
  const [v, w] = t.pick([
    ['x', 'y'],
    ['a', 'b'],
  ]);
  if (t.chance(0.4)) return ex(`(${lin(t.pick([2, 3, 4, 5]), v, t.pick([1, 2, 3, 4, 5]) * sign(t))})^2`);
  const a = t.pick([1, 2, 3]),
    b = t.pick(a === 1 ? [2, 3, 4, 5] : [1, 3, 5].filter((x) => x !== a));
  return ex(`(${two(a, v, b * sign(t), w)})^2`);
};
const pmCoef: Make = (t) => {
  const [v, w] = t.pick([
    ['x', 'y'],
    ['a', 'b'],
  ]);
  const a = t.pick([2, 3, 4, 5]),
    b = t.pick([1, 2, 3, 5, 7].filter((x) => x !== a));
  return t.chance(0.45) ? ex(`(${lin(a, v, b)})(${lin(a, v, -b)})`) : ex(`(${two(a, v, b, w)})(${two(a, v, -b, w)})`);
};
const abTwo: Make = (t) => {
  const [v, w] = t.pick([
    ['x', 'y'],
    ['a', 'b'],
  ]);
  return until(() => {
    const a = t.ri(1, 7) * sign(t),
      b = t.ri(1, 7) * sign(t);
    return Math.abs(a) !== Math.abs(b) && ex(`(${two(1, v, a, w)})(${two(1, v, b, w)})`);
  });
};
const frac: Make = (t) => {
  const d = t.pick([2, 2, 3, 3, 4, 5]),
    n = until(() => {
      const x = t.ri(1, d === 2 ? 3 : d - 1);
      return x % d !== 0 && Q(x, d).d === d && x;
    });
  const f = Q(n, d);
  if (t.chance(0.6)) return ex(`(${lin(1, 'x', t.chance(0.5) ? f : Q(-n, d))})^2`);
  return ex(`(${lin(1, 'x', f)})(${lin(1, 'x', Q(-n, d))})`);
};
/** おきかえ：(x+y+3)(x+y-2)・(a-b+2)^2・(a-b+4)(a-b-4) */
const letA: Make = (t) => {
  const s = t.pick(['x+y', 'x-y', 'a+b', 'a-b']),
    a = t.ri(1, 6) * sign(t),
    r = t.rng();
  if (r < 0.3) return ex(`(${s}${sMx(Q(a))})^2`);
  if (r < 0.5) return ex(`(${s}+${Math.abs(a)})(${s}-${Math.abs(a)})`);
  return until(() => {
    const b = t.ri(1, 6) * sign(t);
    return Math.abs(a) !== Math.abs(b) && ex(`(${s}${sMx(Q(a))})(${s}${sMx(Q(b))})`);
  });
};
/** (4x^2-6xy)÷[2/3]x：答えが整数になるように、わる式からつくる */
const divFrac: Make = (t) => {
  const [n, d] = t.pick([
      [2, 3],
      [3, 2],
      [3, 4],
      [1, 2],
      [2, 5],
      [4, 3],
    ]),
    by = term1(Q(n * sign(t, 0.25), d), { x: 1 });
  const quo: Term[] = [term1(d * t.pick([1, 2, 3]), { x: 1 }), t.chance(0.5) ? term1(d * t.pick([1, 2, 3]) * sign(t), { y: 1 }) : term1(d * t.pick([1, 2, 3]) * sign(t), {})];
  return vals('div', [sumMx(expandProd(quo, [by])), by.c.n < 0 ? `(${sumMx([by])})` : sumMx([by])]);
};
const holeNeg: Make = (t) =>
  until(() => {
    const a = t.ri(1, 8) * sign(t),
      b = t.ri(1, 9) * sign(t);
    return a !== b && a + b !== 0 && (a < 0 || b < 0) && (t.chance(0.6) ? vals('hole', [a, a * b], ['prod']) : vals('hole', [a, a + b], ['sum']));
  });
const holeSq: Make = (t) => {
  const r = t.ri(2, 10);
  return t.chance(0.5) ? vals('hsq', [r * r], [t.pick(['sum', 'diff']), 'last']) : vals('hsq', [2 * r], [t.pick(['sum', 'diff']), 'mid']);
};
const col2: Make = (t) =>
  until(() => {
    const a = t.pick([2, 3, 4]),
      b = t.ri(1, 7) * sign(t),
      c = t.pick([1, 2, 3]),
      d = t.ri(1, 6) * sign(t);
    return a * d + b * c !== 0 && vals('col', [lin(a, 'x', b), lin(c, 'x', d)]);
  });

/* ==== レベル4：展開してまとめる ==== */

/** (x-3)^2-(x+4)(x-4)・2(x+1)^2-(x-3)(x+2) など */
const combine: Make = (t) =>
  until(() => {
    const v = t.pick(['x', 'x', 'a']);
    const n = (m: number): number => t.ri(1, m) * sign(t);
    const S = (m: number): string => `(${lin(1, v, n(m))})^2`,
      P = (m: number): string => {
        const k = t.ri(1, m);
        return `(${lin(1, v, k)})(${lin(1, v, -k)})`;
      },
      A = (m: number): string => {
        const a = n(m),
          b = n(m);
        return Math.abs(a) === Math.abs(b) ? '' : `(${lin(1, v, a)})(${lin(1, v, b)})`;
      };
    const k = t.pick([1, 1, 2, 3]),
      left = t.pick([S(5), S(5), A(6)]),
      right = t.pick([P(6), A(5), S(4)]);
    if (!left || !right) return null;
    const s = `${k > 1 ? k : ''}${left}${t.chance(0.8) ? '-' : '+'}${right}`;
    return answerOf(multOf(s)).length >= 2 && ex(s);
  });
const combineXY: Make = (t) =>
  until(() => {
    const [v, w] = t.pick([
      ['x', 'y'],
      ['a', 'b'],
    ]);
    const a = t.pick([1, 1, 2, 3]) * sign(t),
      b = t.pick([1, 1, 2, 3]);
    const s = t.chance(0.5) ? `(${two(1, v, a, w)})^2-(${two(1, v, b, w)})(${two(1, v, -b, w)})` : `(${two(1, v, Math.abs(a), w)})^2-(${two(1, v, -Math.abs(a), w)})^2`;
    return answerOf(multOf(s)).length >= 1 && ex(s);
  });
const three: Make = (t) => {
  if (t.chance(0.5)) return ex(`(${lin(1, 'x', t.pick([2, 3, 4]) * sign(t, 0.4))})(${two(1, 'x', t.pick([1, 2, 3]) * sign(t, 0.7), 'y')}${sMx(Q(t.pick([1, 2, 5]) * sign(t)))})`);
  return ex(`(${two(1, 'a', t.pick([1, 2, 3]) * sign(t, 0.6), 'b')})(${two(1, 'a', t.pick([1, 2]) * sign(t, 0.4), 'b')}${sMx(Q(t.pick([1, 2, 3, 4]) * sign(t)))})`);
};
/** (x+y-3)(x-y+3)：符号が反対の部分をまとめて A とおく */
const letNeg: Make = (t) => {
  const [v, w] = t.pick([
      ['x', 'y'],
      ['a', 'b'],
    ]),
    n = t.ri(1, 5) * sign(t);
  return ex(`(${v}+${w}${sMx(Q(n))})(${v}-${w}${sMx(Q(-n))})`);
};
const fourth: Make = (t) => {
  const n = t.pick([1, 2, 3]),
    v = t.pick(['x', 'a']);
  return ex(t.chance(0.5) ? `(${v}+${n})(${v}-${n})(${v}^2+${n * n})` : `(${v}+${n})(${v}^2+${n * n})(${v}-${n})`);
};
/** 合っているかをたしかめる。まちがいの答えは、よくあるまちがいからつくる */
const check: Make = (t) =>
  until(() => {
    const src = t.chance(0.65) ? t.pick([sq, ab, pm, sqCoef, abCoef])(t) : combine(t);
    const s = srcOf(src),
      its = multOf(s),
      one = its.length === 1 && its[0].k === 'p' && its[0].fs.length === 2 ? its[0] : null;
    if (t.chance(0.12)) return vals('chk', [s, sumMx(answerOf(its))]);
    const list = (one ? mistakes(one.fs[0], one.fs[1]).slice(0, 4) : signSlips(its)).map((x) => tidy(x.ts)).filter((ts) => ts.length > 1 && sumMx(ts) !== sumMx(answerOf(its)) && mWidth(mx(sumMx(ts))) < 15);
    return list.length > 0 && vals('chk', [s, sumMx(t.pick(list))]);
  });
const srcOf = (v: Vals): string =>
  v.f[0].reduce((s, n) => s + (n.t === 'c' ? (n.v === '*' ? '×' : n.v === '/' ? '÷' : n.v) : n.t === 'p' ? `^${n.e.map((x) => (x.t === 'c' ? x.v : '')).join('')}` : n.t === 'f' ? `[${n.n.map((x) => (x.t === 'c' ? x.v : '')).join('')}/${n.d.map((x) => (x.t === 'c' ? x.v : '')).join('')}]` : ''), '');
/** (x²+2x-3)(3x²-x+4) の x² の係数 */
const coef: Make = (t) =>
  until(() => {
    const n = (m: number): number => t.ri(1, m) * sign(t);
    const F = `x^2${coefMx(Q(n(4)), 'x', false)}${sMx(Q(n(5)))}`,
      G = t.chance(0.6) ? `${coefMx(Q(t.pick([1, 2, 3])), 'x^2', true)}${coefMx(Q(n(4)), 'x', false)}${sMx(Q(n(5)))}` : lin(t.pick([1, 2, 3]), 'x', n(5)),
      m = t.pick(['x^2', 'x^2', 'x']);
    const all = tidy(multOf(`(${F})(${G})`).flatMap((it) => (it.k === 'p' ? expandProd(it.fs[0], it.fs[1]) : [])));
    return all.some((x) => sumMx([{ ...x, c: Q(1) }]) === m) && vals('coef', [F, G, m]);
  });
const col3: Make = (t) =>
  until(() => {
    const n = (m: number): number => t.ri(1, m) * sign(t);
    const F = `x^2${coefMx(Q(n(4)), 'x', false)}${sMx(Q(n(5)))}`,
      G = lin(t.pick([1, 2, 3]), 'x', n(4));
    return tidy(multOf(`(${F})(${G})`).flatMap((it) => (it.k === 'p' ? expandProd(it.fs[0], it.fs[1]) : []))).length === 4 && vals('col', [F, G]);
  });

const LEVELS: readonly (readonly (readonly [number, Make])[])[] = [
  [
    [3, mono],
    [2, mono3],
    [3, div],
    [3, four],
    [3, each],
    [2, monoSum],
  ],
  [
    [4, ab],
    [3, sq],
    [3, pm],
    [2, hole],
    [1.6, rect],
  ],
  [
    [2, abCoef],
    [2.4, sqCoef],
    [1.8, pmCoef],
    [1.4, abTwo],
    [1.4, frac],
    [3, letA],
    [1.2, divFrac],
    [1, holeNeg],
    [1, holeSq],
    [1.2, col2],
  ],
  [
    [5, combine],
    [1.6, combineXY],
    [2, three],
    [1.6, letNeg],
    [1, fourth],
    [2, check],
    [1.6, coef],
    [1.2, col3],
  ],
];
export const make = (lv: number, t: Tools): Vals => choose(t, LEVELS[lv - 1]);
