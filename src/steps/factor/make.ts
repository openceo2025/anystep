/* 因数分解STEP：出題。どれも、人が打って入れられる形（Vals）で返す。
 * まず答え（かっこの中の数）を決めて、展開して問題の式を作る。だから、いつもきれいな数で因数分解できる。 */
import { Q } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { coefMx, sMx } from '../../math/num.ts';
import { cntAll } from './think.ts';
import { quad } from './core.ts';

type Make = (t: Tools) => Vals;
const fac = (s: string): Vals => vals('fac', [s]);
const choose = (t: Tools, list: readonly (readonly [number, Make])[]): Vals => {
  let r = t.rng() * list.reduce((s, [w]) => s + w, 0);
  for (const [w, f] of list) if ((r -= w) < 0) return f(t);
  return list[0][1](t);
};
const sign = (t: Tools, p: number = 0.5): 1 | -1 => (t.chance(p) ? -1 : 1);
const co = (c: number, m: string, lead: boolean = false): string => (c ? (m ? coefMx(Q(c), m, lead) : lead ? String(c) : sMx(Q(c))) : '');
const letter = (t: Tools): string => t.pick(['x', 'x', 'x', 'a', 'y']);
const gcd = (a: number, b: number): number => (b ? gcd(b, Math.abs(a % b)) : Math.abs(a));

/** 2つの数。kind：pp どちらも正、nn どちらも負、pn 正と負 */
function two(t: Tools, kind: 'pp' | 'nn' | 'pn', max: number = 9): [number, number] {
  return until(() => {
    const p = t.ri(1, max),
      q = t.ri(1, max);
    if (p === q || p * q > 60) return null;
    return kind === 'pp' ? [p, q] : kind === 'nn' ? [-p, -q] : [p, -q];
  });
}

/* ==== レベル1：共通因数・和と積 ==== */

/** ax+ay・3ab-6b・5x-10 */
const cf1: Make = (t) => {
  const [v, w, k] = t.pick([
    ['x', 'y', 'a'],
    ['a', 'b', 'm'],
    ['x', 'y', 'm'],
  ]);
  return until(() => {
    const f = t.ri(0, 3),
      n = t.ri(2, 6),
      p = t.ri(1, 5),
      q = t.nz(-7, 7);
    if (gcd(p, q) !== 1) return null;
    if (f === 0) return fac(`${k}${v}${q < 0 ? '-' : '+'}${k}${w}`);
    if (f === 1) return fac(`${co(n * p, k + v, true).replace(k + v, [k, v].sort().join(''))}${co(n * q, k)}`);
    if (f === 2) return fac(`${co(n * p, v, true)}${co(n * q, w)}`);
    return fac(`${co(n * p, v, true)}${co(n * q, '')}`);
  });
};
/** 4a²−2a・6x²y−9xy²・3x²−6xy+9x */
const cf2: Make = (t) => {
  const [v, w] = t.pick([
    ['x', 'y'],
    ['a', 'b'],
  ]);
  return until(() => {
    const f = t.ri(0, 4),
      n = t.pick([1, 2, 2, 3, 3, 4, 5]),
      p = t.ri(1, 4),
      q = t.nz(-5, 5),
      r = t.nz(-5, 5);
    if (gcd(gcd(p, q), f === 3 ? r : q) !== 1) return null;
    if (f <= 1) return fac(`${co(n * p, `${v}^2`, true)}${co(n * (f ? sign(t, 0.6) : q), v)}`);
    if (f === 2) return n === 1 && p === 1 ? null : fac(`${co(n * p, `${v}^2${w}`, true)}${co(n * q, `${v}${w}^2`)}`);
    if (f === 3) return fac(`${co(n * p, `${v}^2`, true)}${co(n * q, `${v}${w}`)}${co(n * r, v)}`);
    return fac(`${co(n * p, `${v}^2`, true)}${co(n * q, `${v}${w}`)}`);
  });
};
const ab =
  (kind: 'pp' | 'nn' | 'pn', max?: number): Make =>
  (t) => {
    const [p, q] = two(t, kind, max);
    return t.chance(0.3) ? vals('fx', [p + q, p * q]) : fac(quad(p + q, p * q, letter(t)));
  };
const pq: Make = (t) => {
  const [p, q] = two(t, t.pick(['pp', 'nn', 'pn', 'pn'] as const), 9);
  return vals('pq', [p * q, p + q]);
};
const tile: Make = (t) =>
  until(() => {
    const p = t.ri(1, 5),
      q = t.ri(1, 6);
    return p * q < 2 || p * q > 24 || p + q > 9 ? null : vals('tile', [p + q, p * q]);
  });
/** よくあるまちがい：＋1 を忘れる・くくり残し・符号が逆・和が合わない */
const chk1: Make = (t) => {
  const f = t.ri(0, 4),
    n = t.ri(2, 5),
    p = t.ri(2, 5);
  if (f === 0) return vals('chk', [`${n * p}x^2+${n}x`, `${n}x(${p}x)`]);
  if (f === 1) return vals('chk', [`${4 * p}x^2${co(-2 * n, 'x')}`, `2(${2 * p}x^2${co(-n, 'x')})`]);
  const [a, b] = two(t, f === 2 ? 'nn' : 'pn');
  if (f === 2) return vals('chk', [quad(a + b, a * b), `(x${sMx(Q(-a))})(x${sMx(Q(-b))})`]);
  return vals('chk', [quad(a + b, a * b), t.chance(0.7) ? `(x${sMx(Q(-a))})(x${sMx(Q(-b))})` : `(x${sMx(Q(a))})(x${sMx(Q(b))})`]);
};

/* ==== レベル2：平方の公式 ==== */

const sq1: Make = (t) => {
  const p = t.ri(1, 10) * sign(t, 0.5);
  return fac(quad(2 * p, p * p, letter(t)));
};
/** 4x²−12x+9・9a²−6ab+b² */
const sq2: Make = (t) =>
  until(() => {
    const [v, w] = t.pick([
        ['x', 'y'],
        ['a', 'b'],
      ]),
      a = t.ri(1, 5),
      b = t.ri(1, 7),
      s = sign(t),
      z = t.chance(0.5) ? w : '';
    if (gcd(a, b) !== 1 || (a === 1 && !z)) return null;
    return fac(`${co(a * a, `${v}^2`, true)}${co(2 * a * b * s, `${v}${z}`)}${co(b * b, z ? `${z}^2` : '')}`);
  });
const pm1: Make = (t) => {
  const n = t.ri(1, 12),
    v = letter(t);
  return t.chance(0.25) ? fac(`${n * n}-${v}^2`) : fac(`${v}^2-${n * n}`);
};
/** 9a²−16b²・4x²−25 */
const pm2: Make = (t) =>
  until(() => {
    const [v, w] = t.pick([
        ['x', 'y'],
        ['a', 'b'],
      ]),
      a = t.ri(1, 7),
      b = t.ri(1, 9),
      z = t.chance(0.6) ? w : '';
    if (gcd(a, b) !== 1 || (a === 1 && !z)) return null;
    return fac(`${co(a * a, `${v}^2`, true)}${co(-b * b, z ? `${z}^2` : '')}`);
  });
const pm3: Make = (t) =>
  until(() => {
    const a = t.pick([1, 1, 3, 5]),
      d = t.pick([2, 3, 4, 5]);
    if (gcd(a, d) !== 1) return null;
    return fac(`x^2-[${a * a}/${d * d}]`);
  });
const hsq: Make = (t) =>
  until(() => {
    const r = t.pick([1, 1, 1, 2, 3]),
      n = t.ri(2, 9);
    if (gcd(r, n) !== 1) return null;
    return t.chance(0.55) ? vals('hsq', [r * r, 2 * r * n * sign(t)], ['mid']) : vals('hsq', [r * r, n * n], ['last']);
  });
const hole: Make = (t) => {
  const [p, q] = two(t, t.pick(['pp', 'nn', 'pn', 'pn'] as const));
  return t.chance(0.6) ? vals('hole', [p, p * q], ['prod']) : vals('hole', [p, p + q], ['sum']);
};
const chk2: Make = (t) => {
  const n = t.ri(2, 7),
    f = t.ri(0, 5);
  /* 2乗の和は、分けられない */
  if (f === 5) return vals('chk', [`x^2+${n * n}`, t.chance(0.6) ? `(x+${n})^2` : `(x+${n})(x-${n})`]);
  if (f === 0) return vals('chk', [`x^2-${n * n}`, `(x-${n})^2`]);
  if (f === 1) return vals('chk', [`x^2-${n * n}`, `(x-${n * n})(x+${n * n})`]);
  if (f === 2) return vals('chk', [`x^2-${2 * n}x+${n * n}`, `(x+${n})^2`]);
  if (f === 3) return vals('chk', [`x^2+${n * n + 1}x+${n * n}`, `(x+${n})^2`]);
  return vals('chk', [`4x^2+${4 * n}x+${n * n}`, `(2x+${n})^2`]);
};

/* ==== レベル3：組み合わせ ==== */

/** 2x²−8x−10・ax²−ax−6a・-3x²+… */
const kab: Make = (t) => {
  const [p, q] = two(t, t.pick(['pp', 'nn', 'pn', 'pn'] as const), 7);
  if (t.chance(0.3)) return fac(`ax^2${co(p + q, 'ax')}${co(p * q, 'a')}`);
  const k = t.ri(2, 5) * sign(t, 0.25);
  return fac(`${co(k, 'x^2', true)}${co(k * (p + q), 'x')}${co(k * p * q, '')}`);
};
/** 3x²−12・ax²−9a・18x²−8y² */
const kpm: Make = (t) =>
  until(() => {
    const f = t.ri(0, 3),
      n = t.ri(1, 7),
      k = t.ri(2, 5);
    if (f === 0) return fac(`${k}x^2-${k * n * n}`);
    if (f === 1) return fac(`ax^2-${co(n * n, 'a', true)}`);
    const a = t.ri(1, 3),
      b = t.ri(1, 4);
    if (gcd(a, b) !== 1 || a === b) return null;
    if (f === 2) return fac(`${co(k * a * a, 'x^2', true)}-${co(k * b * b, 'y^2', true)}`);
    return fac(`${co(k * a * a, 'ax^2', true)}-${co(k * b * b, 'ay^2', true)}`);
  });
/** 3x²+12x+12・x²y−6xy+9y */
const ksq: Make = (t) => {
  const p = t.ri(1, 6) * sign(t);
  if (t.chance(0.4)) return fac(`x^2y${co(2 * p, 'xy')}${co(p * p, 'y')}`);
  const k = t.ri(2, 5);
  return fac(`${k}x^2${co(2 * k * p, 'x')}${co(k * p * p, '')}`);
};
/** x²+5xy+6y² */
const xy2: Make = (t) => {
  const [p, q] = two(t, t.pick(['pp', 'nn', 'pn', 'pn'] as const), 8),
    [v, w] = t.pick([
      ['x', 'y'],
      ['x', 'y'],
      ['a', 'b'],
    ]);
  return fac(`${v}^2${co(p + q, v + w)}${co(p * q, `${w}^2`)}`);
};
const x4: Make = (t) => {
  const n = t.pick([1, 2, 3]);
  if (t.chance(0.5)) return fac(`x^4-${n ** 4}`);
  const k = t.ri(1, 5);
  return fac(`${co(k, 'x^3', true)}-${co(k * n * n, 'x', true)}`);
};
/** 並びかえがいるもの・− でくくるもの */
const messy: Make = (t) => {
  const [p, q] = two(t, t.pick(['pp', 'nn', 'pn'] as const), 6);
  if (t.chance(0.5)) return fac(`-x^2${co(-(p + q), 'x')}${co(-p * q, '')}`);
  return fac(`${p * q}${co(p + q, 'x')}+x^2`);
};
/** 途中で終わる・わって消す */
const chk3: Make = (t) => {
  const k = t.ri(2, 4),
    n = t.ri(2, 5),
    f = t.ri(0, 4);
  if (f === 0) return vals('chk', [`${k}x^2-${k * n * n}`, `${k}(x^2-${n * n})`]);
  if (f === 1) return vals('chk', [`ax^2-${co(n * n, 'a', true)}`, `a(x-${n})^2`]);
  const [p, q] = two(t, 'pn', 6),
    s = `${k}x^2${co(k * (p + q), 'x')}${co(k * p * q, '')}`;
  if (f === 2) return vals('chk', [s, `(x${sMx(Q(p))})(x${sMx(Q(q))})`]);
  /* いつも「まちがい」にならないように、正しい答えもまぜる */
  if (f === 3) return vals('chk', [s, `${k}(x${sMx(Q(p))})(x${sMx(Q(q))})`]);
  return vals('chk', [quad(p + q, p * q), p + q ? `x(x${sMx(Q(p + q))})${sMx(Q(p * q))}` : `(x${sMx(Q(p))})^2`]);
};

/* ==== レベル4：工夫する因数分解 ==== */

/** (x+y)²−5(x+y)+6・(x+3)²−4(x+3)−12 */
const let1: Make = (t) => {
  const [p, q] = two(t, t.pick(['pp', 'nn', 'pn', 'pn'] as const), 6),
    B = t.pick(['x+y', 'x-y', 'a+b', 'a-b', `x+${t.ri(1, 5)}`, `x-${t.ri(1, 5)}`]);
  /* (x+y)(x+y−3)−10：展開しないで、x+y を A とおく */
  if (p + q && !/\d/.test(B) && t.chance(0.35)) return fac(`(${B})(${B}${sMx(Q(p + q))})${sMx(Q(p * q))}`);
  return fac(`(${B})^2${co(p + q, 'Z').replace('Z', `(${B})`)}${sMx(Q(p * q))}`);
};
/** (x+1)²−9・(x+y)²−z²・(2x−1)²−(x+3)² */
const let2: Make = (t) =>
  until(() => {
    const f = t.ri(0, 2),
      a = t.nz(-5, 5),
      n = t.ri(2, 7),
      b = t.nz(-5, 5);
    if (f === 0) return fac(`(x${sMx(Q(a))})^2-${n * n}`);
    if (f === 1) return fac(`(${t.pick(['x+y', 'x-y', 'a+b', 'a-b'])})^2-${t.chance(0.5) ? n * n : 'z^2'}`);
    const c = t.pick([1, 2, 3]);
    if (gcd(c + 1, a + b) !== 1 || gcd(c - 1 || 1, a - b) !== 1 || (c === 1 && a === b)) return null;
    return c === 1 ? fac(`(x${sMx(Q(a))})^2-(y${sMx(Q(b))})^2`) : fac(`(${c}x${sMx(Q(a))})^2-(x${sMx(Q(b))})^2`);
  });
/** a(x−y)+b(x−y)・a(x−y)−b(y−x)・x(y+2)−3(y+2) */
const com: Make = (t) => {
  const f = t.ri(0, 2),
    n = t.ri(1, 7),
    m = t.ri(2, 7),
    s = t.pick(['+', '-']);
  const B = t.pick(['(x+y)', '(x-y)']),
    C = `(y${t.pick(['+', '-'])}${n})`;
  if (f === 0) return fac(`${t.pick(['a', '2a', '3a'])}${B}${s}b${B}`);
  if (f === 1) return fac(`a(x-y)${s}${t.pick(['b', '2b', '3'])}(y-x)`);
  return fac(`x${C}${s}${m}${C}`);
};
/** (x+3)(x−2)−6・(x−4)²+5x−… */
const open: Make = (t) =>
  until(() => {
    const [p, q] = two(t, t.pick(['pp', 'nn', 'pn', 'pn'] as const), 7);
    if (t.chance(0.6)) {
      /* (x+a)(x+b)+c：a+b=p+q になるようにえらぶ */
      const a = t.nz(-7, 7),
        b = p + q - a,
        c = p * q - a * b;
      if (!b || !c || a === b || Math.abs(b) > 8 || Math.abs(c) > 30 || a === p || a === q) return null; // a＝b だと (x−1)(x−1)−25 のような、ふつうは2乗で書く式になる
      return fac(`(x${sMx(Q(a))})(x${sMx(Q(b))})${sMx(Q(c))}`);
    }
    const a = t.nz(-5, 5),
      m = p + q - 2 * a,
      c = p * q - a * a;
    if (!m || !c || Math.abs(m) > 9 || Math.abs(c) > 30) return null;
    return fac(`(x${sMx(Q(a))})^2${co(m, 'x')}${sMx(Q(c))}`);
  });
/** xy−x−y+1・ab+2a−3b−6 */
const grp: Make = (t) => {
  const [v, w] = t.pick([
      ['x', 'y'],
      ['a', 'b'],
    ]),
    p = t.nz(-4, 4),
    q = t.nz(-4, 4);
  return fac(`${v}${w}${co(q, v)}${co(p, w)}${co(p * q, '')}`);
};
/** x²+2x+1−y²・x²−y²+2y−1・x²+2xy+y²−9 */
const sqg: Make = (t) => {
  const f = t.ri(0, 3),
    n = t.ri(1, 5),
    s = sign(t),
    [v, w] = t.pick([
      ['x', 'y'],
      ['a', 'b'],
    ]);
  if (f === 0) return fac(`${v}^2${co(2 * n * s, v)}+${n * n}-${w}^2`);
  if (f === 1) return fac(`${v}^2-${w}^2${co(2 * n * s, w)}-${n * n}`);
  if (f === 2) return fac(`${v}^2${s > 0 ? '+' : '-'}2${v}${w}+${w}^2-${n * n}`);
  return fac(`${v}^2-${w}^2${t.pick([`+${v}+${w}`, `-${v}+${w}`, `+${v}-${w}`, `-${v}-${w}`])}`);
};
const cnt: Make = (t) =>
  until(() => {
    const c = t.pick([6, 8, 10, 12, 14, 15, 16, 18, 20]) * sign(t, 0.4);
    return cntAll(c).length > 8 ? null : vals('cnt', [c]);
  });
/** 2(x+1)²−18・x⁴−5x²+4 */
const deep: Make = (t) => {
  if (t.chance(0.5)) {
    const [a, b] = t.pick([
      [1, 4],
      [1, 9],
      [4, 9],
      [1, 16],
      [4, 25],
    ]);
    return fac(`x^4-${a + b}x^2+${a * b}`);
  }
  const k = t.ri(2, 4),
    n = t.ri(1, 5);
  return fac(`${k}(x${sMx(Q(t.nz(-4, 4)))})^2-${k * n * n}`);
};

export function make(lv: number, t: Tools): Vals {
  if (lv === 1) return choose(t, [[2, cf1], [3, cf2], [2, ab('pp')], [2, ab('nn')], [3, ab('pn')], [2, pq], [1.6, tile], [1.6, chk1]]);
  if (lv === 2) return choose(t, [[3, sq1], [3, sq2], [2.5, pm1], [3, pm2], [0.7, pm3], [2, hsq], [1.4, hole], [1.8, chk2]]);
  if (lv === 3) return choose(t, [[3, kab], [3, kpm], [2, ksq], [3, xy2], [1.2, x4], [1.2, messy], [1.8, chk3]]);
  return choose(t, [[2.4, let1], [2.2, let2], [1.8, com], [2, open], [2.2, grp], [2.2, sqg], [1.4, cnt], [1, deep]]);
}
