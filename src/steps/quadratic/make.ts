/* 二次方程式STEP：出題。どの問題も、人が打つ形（Vals）で返す。 */
import { gcd, Q } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx } from '../../math/num.ts';

type S2 = [string, string];
const solve = (s: S2, m: string = 'auto'): Vals => vals('eq', s, [m]);
/** ax²+bx+c の記法（v は x² の前の文字） */
const quad = (a: number, b: number, c: number): string => `${coefMx(a, 'x^2')}${b ? coefMx(b, 'x', false) : ''}${c ? (c > 0 ? `+${c}` : nMx(c)) : ''}`;
const lin = (m: number, a: number = 1): string => `${coefMx(a, 'x')}${m > 0 ? `+${m}` : m < 0 ? nMx(m) : ''}`;
const isSq = (n: number): boolean => n >= 0 && Number.isInteger(Math.sqrt(n));
/** 2乗でない、√の中に入れる数 */
const NS = [2, 3, 5, 6, 7, 10, 11, 13, 15];
/** かけて c、たして b になりうる2つの解 */
const two = (t: Tools, m: number): [number, number] =>
  until(() => {
    const p = t.nz(-m, m),
      q = t.nz(-m, m);
    return p !== q && p !== -q && Math.abs(p * q) <= 48 ? [p, q] : null;
  });

/* ---- レベル1：平方根・因数分解 ---- */
function lv1(t: Tools): Vals {
  const r = t.rng();
  if (r < 0.1) {
    /* x²＝k、ax²＝b */
    const k = t.pick([...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => n * n), ...NS, 8, 12, 18, 20, 24, 27, 28]);
    if (t.chance(0.35)) return solve(['x^2', String(k)]);
    const a = t.pick([2, 3, 4, 5]);
    return solve([`${a}x^2`, String(a * k)]);
  }
  if (r < 0.21) {
    /* ax²−b＝0。答えが分数になるものもまぜる */
    if (t.chance(0.45)) {
      const p = t.pick([2, 3, 4, 5]),
        q = t.pick([1, 2, 3, 4, 5, 7].filter((x) => gcd(x, p) === 1));
      return solve([`${p * p}x^2-${q * q}`, '0']);
    }
    const a = t.pick([1, 1, 2, 3]);
    return solve([`${coefMx(a, 'x^2')}-${a * t.pick([4, 9, 16, 25, 36, 5, 7, 8, 12])}`, '0']);
  }
  if (r < 0.34) {
    /* (x+m)²＝n² */
    const m = t.nz(-7, 7),
      n = t.pick([2, 3, 4, 5, 6, 7]);
    const a = t.pick([1, 1, 1, 2, 3]);
    return solve([`${a > 1 ? a : ''}(${lin(m)})^2`, String(a * n * n)]);
  }
  if (r < 0.46) {
    /* 積＝0 */
    const [p, q] = two(t, 9);
    const f = t.rng();
    if (f < 0.25) return solve([`x(${lin(p)})`, '0']);
    if (f < 0.5) return solve([`(${lin(p)})(${lin(t.pick([1, 3, 5, 7]) * (t.chance(0.5) ? 1 : -1), 2)})`, '0']);
    return solve([`(${lin(p)})(${lin(q)})`, '0']);
  }
  if (r < 0.7) {
    const [p, q] = two(t, 9);
    return solve([quad(1, p + q, p * q), '0']);
  }
  if (r < 0.78) {
    const m = t.nz(-9, 9);
    return solve([quad(1, 2 * m, m * m), '0']);
  }
  if (r < 0.88) {
    const k = t.nz(-9, 9);
    return t.chance(0.6) ? solve(['x^2', coefMx(k, 'x')]) : solve([quad(1, k, 0), '0']);
  }
  /* 代入して、解をえらぶ */
  const [p, q] = until(() => {
    const [a, b] = two(t, 5);
    return Math.abs(a - b) > 1 ? [a, b] : null;
  });
  const cs = until(() => {
    const w = t.sample(
      [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].filter((x) => x !== p && x !== q),
      2,
    );
    return w.length === 2 ? w : null;
  });
  const xs = [p, q, ...cs].sort((a, b) => a - b);
  const list = xs.map((x) => nMx(x)).join(',');
  return t.chance(0.6) ? vals('chk', [list, quad(1, -(p + q), p * q), '0']) : vals('chk', [list, 'x^2', lin(-p * q, p + q)]);
}

/* ---- レベル2：解の公式・平方の形 ---- */
function lv2(t: Tools): Vals {
  const r = t.rng();
  if (r < 0.12) {
    const m = t.nz(-6, 6),
      n = t.pick([...NS, 8, 12, 18, 20]);
    const a = t.pick([1, 1, 2, 3]);
    return solve([`${a > 1 ? a : ''}(${lin(m)})^2`, String(a * n)]);
  }
  if (r < 0.24) {
    const b = t.nz(-9, 9) * (t.chance(0.7) ? 2 : 1);
    return vals('sq', [Math.abs(b) === 1 ? 2 * b : b]);
  }
  if (r < 0.38) {
    /* 平方の形にして解く */
    return until(() => {
      const b = 2 * t.nz(-5, 5),
        c = t.nz(-9, 12);
      const k = (b * b) / 4 - c;
      return k > 1 && !isSq(k) && k < 40 ? solve([quad(1, b, c), '0'], 'square') : null;
    });
  }
  if (r < 0.46) {
    /* 解がない */
    return until(() => {
      if (t.chance(0.3)) return solve([t.pick(['x^2', '2x^2', 'x^2+3']), String(-t.pick([2, 4, 6, 8]))]);
      const a = t.pick([1, 1, 2]),
        b = t.nz(-5, 5),
        c = t.ri(1, 7);
      const D = b * b - 4 * a * c;
      return D < 0 && D > -40 ? solve([quad(a, b, c), '0'], 'formula') : null;
    });
  }
  /* 解の公式：そのまま／約分／√が消える */
  const f = r < 0.68 ? 'odd' : r < 0.86 ? 'even' : 'sq';
  return until(() => {
    const a = f === 'even' ? t.pick([1, 1, 1, 2, 3]) : f === 'sq' ? t.pick([2, 3]) : t.pick([1, 1, 2, 2, 3, 5]);
    const b = f === 'even' ? 2 * t.nz(-4, 4) : t.nz(-9, 9),
      c = t.nz(-8, 8);
    const D = b * b - 4 * a * c;
    if (D <= 0 || D > 150) return null;
    if (f === 'odd' && (b % 2 === 0 || isSq(D))) return null;
    if (f === 'even' && isSq(D)) return null;
    if (f === 'sq' && (!isSq(D) || b % a === 0)) return null;
    /* 全体が約分できる式（2x²+4x+6）は、レベル3で */
    const g = [2, 3, 5].some((k) => a % k === 0 && b % k === 0 && c % k === 0);
    return g ? null : solve([quad(a, b, c), '0'], f === 'odd' ? 'auto' : t.pick(['auto', 'auto', 'formula']));
  });
}

/* ---- レベル3：整理してから解く ---- */
function lv3(t: Tools): Vals {
  const r = t.rng();
  const [p, q] = two(t, 7);
  const b = p + q,
    c = p * q;
  if (r < 0.16) {
    /* x(x+3)＝10 */
    return -c > 0 && -c <= 40 ? solve([`x(${lin(b)})`, String(-c)]) : solve([`x(${lin(b)})`, nMx(-c)]);
  }
  if (r < 0.36) {
    /* (x+m)(x+n)＝kx+l */
    const m = t.nz(-6, 6),
      n = t.nz(-6, 6);
    const k = m + n - b,
      l = m * n - c;
    if (Math.abs(k) <= 9 && Math.abs(l) <= 40 && (k || l)) return solve([m === n ? `(${lin(m)})^2` : `(${lin(m)})(${lin(n)})`, k ? lin(l, k) : nMx(l)]);
    return solve([quad(1, b, 0), nMx(-c)]);
  }
  if (r < 0.52) {
    /* 全体をわれる・x² の係数が負 */
    const g = t.pick([2, 3, 4, 5, -1, -1, -2]);
    return solve([quad(g, g * b, g * c), '0']);
  }
  if (r < 0.68) {
    /* 両辺に項がある */
    const k = t.nz(-6, 6),
      a = t.pick([2, 3]);
    return t.chance(0.5) ? solve([quad(1, b + k, 0), lin(-c, k)]) : solve([quad(a, b + k, 0), `${quad(a - 1, k, -c)}`]);
  }
  if (r < 0.82) {
    /* 二次方程式をえらぶ */
    const w = t.nz(-5, 5),
      u = t.ri(1, 6);
    const yes = [`x^2=${coefMx(w, 'x')}`, `x(x${u ? `+${u}` : ''})=${t.ri(3, 9)}`, `${t.ri(2, 4)}x^2=${t.ri(5, 20)}`, `x^2+${lin(u, 2)}=x`],
      no = [`x(x+${u})=x^2+${t.ri(2, 9)}`, `(x+${u})^2=x^2+${coefMx(t.ri(1, 5), 'x')}`, `x^3+x^2=${t.ri(1, 9)}`, `${lin(u, 3)}=${t.ri(10, 20)}`, `x^2+${coefMx(t.ri(2, 6), 'x')}=x^2-${u}`];
    const n = t.pick([1, 2]);
    return vals('is', t.shuffle([...t.sample(yes, n), ...t.sample(no, 3 - n)]));
  }
  /* 数の問題：x²＝mx±d */
  return until(() => {
    const x = t.ri(3, 12),
      y = t.nz(-10, 10);
    const m = x + y,
      d = -x * y;
    if (m < 2 || m > 12 || Math.abs(d) < 4) return null;
    return vals('num', [m, Math.abs(d)], [d > 0 ? 'more' : 'less', t.pick(['pos', 'pos', 'any'])]);
  });
}

/** 解の1つを a とする式の値。解は √ になる（解いて入れると大変なので、かたまりで見る） */
function subval(t: Tools): Vals {
  return until(() => {
    const b = t.nz(-7, 7),
      c = t.nz(-9, 9),
      k = t.pick([1, 1, 2, 3, -1]),
      m = t.nz(-9, 9);
    const D = b * b - 4 * c;
    if (D <= 0 || isSq(D)) return null;
    return vals('sub', [quad(1, b, c), '0', `${coefMx(k, 'a^2')}${coefMx(k * b, 'a', false)}${m > 0 ? `+${m}` : nMx(m)}`]);
  });
}

/* ---- レベル4：係数を求める・総合 ---- */
function lv4(t: Tools): Vals {
  const r = t.rng();
  const [p, q] = two(t, 7);
  const b = p + q,
    c = p * q;
  if (r < 0.2) {
    /* 1つの解から a を */
    const f = t.rng();
    const cx = (s: string): Vals => vals('one', [s, '0', -p]);
    if (f < 0.4) return cx(`x^2+ax${c > 0 ? `+${c}` : nMx(c)}`);
    if (f < 0.65) return cx(`${quad(1, b, 0)}+a`);
    if (f < 0.85) return oneTwoA(t);
    /* √ のある解 */
    const m = t.nz(-4, 4),
      n = t.pick([2, 3, 5, 6, 7]);
    return vals('one', [`${quad(1, -2 * m, 0)}+a`, '0', `${nMx(m)}${t.chance(0.5) ? '+' : '-'}√${n}`]);
  }
  if (r < 0.28) return t.chance(0.12) ? vals('ab', [p, p]) : vals('ab', [p, q]);
  if (r < 0.34) return subval(t);
  if (r < 0.46) {
    /* ほかの方程式の解から */
    const s = until(() => {
      const k = t.nz(-7, 7);
      return k !== p && k !== q ? k : null;
    });
    const big = t.chance(0.5),
      x0 = big ? Math.max(-p, -q) : Math.min(-p, -q);
    const e2 = -(x0 + s),
      f2 = x0 * s;
    return vals('two', [quad(1, b, c), '0', t.chance(0.6) ? `x^2+ax${f2 > 0 ? `+${f2}` : nMx(f2)}` : e2 ? `${quad(1, e2, 0)}+a` : `x^2+ax${f2 > 0 ? `+${f2}` : nMx(f2)}`, '0'], [big ? 'big' : 'small']);
  }
  if (r < 0.62) {
    /* おきかえ */
    const m = t.nz(-5, 5);
    const B = -b,
      C = c;
    if (t.chance(0.25)) return solve([`(${lin(m)})^2`, `${Math.abs(p) === 1 ? 3 : Math.abs(p)}(${lin(m)})`]);
    return solve([`(${lin(m)})^2${B > 0 ? '+' : '-'}${Math.abs(B) === 1 ? '' : Math.abs(B)}(${lin(m)})${C > 0 ? `+${C}` : nMx(C)}`, '0']);
  }
  if (r < 0.76) {
    /* 分数の係数 */
    const f = t.rng();
    if (f < 0.35) {
      const d = t.pick([2, 3, 4, 6]);
      const x = Q(b, d),
        y = Q(c, d);
      const s = (z: typeof x): string => (z.n > 0 ? '+' : '') + nMx(z);
      return solve([`[1/${d}]x^2${s(x)}x${s(y)}`.replace(/([+-])1x/, '$1x'), '0']);
    }
    if (f < 0.7) return until(() => {
      const m = t.pick([2, 3, 4]),
        n = t.pick([2, 3, 6].filter((k) => k !== m)),
        k = t.nz(-5, 5);
      return solve([`[x^2/${m}]`, `[${lin(k, t.pick([1, 2]))}/${n}]`]);
    });
    const d = t.pick([5, 10]);
    const dec = (z: number): string => String(Math.abs(z) / d);
    return solve([`${1 / d}x^2${b > 0 ? '+' : '-'}${dec(b) === '1' ? '' : dec(b)}x${c > 0 ? '+' : '-'}${dec(c)}`, '0']);
  }
  /* 解の公式を導く */
  if (r > 0.95)
    return until(() => {
      const A = t.pick([2, 3]),
        B = t.pick([1, 3, 5, 7]) * (t.chance(0.6) ? 1 : -1),
        C = t.nz(-4, 4);
      const D = B * B - 4 * A * C;
      return D > 0 && D < 90 && !isSq(D) && B % A !== 0 ? vals('der', [A, B, C]) : null;
    });
  /* かっこがいくつもある式。答えに √ が出るものもまぜる */
  return until(() => {
    const m = t.nz(-5, 5),
      n = t.nz(-5, 5),
      k = t.nz(-4, 4),
      l = t.ri(-9, 9);
    const f = t.rng();
    let L: string, R: string, abc: [number, number, number];
    if (f < 0.4) {
      /* (x+m)²＝k(x+n)＋… */
      L = `(${lin(m)})^2`;
      R = `${k === 1 ? '' : k === -1 ? '-' : k}(${lin(n)})${l ? (l > 0 ? `+${l}` : nMx(l)) : ''}`;
      if (k === 1) R = `${lin(n + l)}`;
      abc = [1, 2 * m - k, m * m - k * n - l];
    } else if (f < 0.75) {
      /* 2x(x+m)＝(x+n)² */
      L = `2x(${lin(m)})`;
      R = `(${lin(n)})^2`;
      abc = [1, 2 * m - 2 * n, -n * n];
    } else {
      /* (x+m)(x+n)＋(x+k)²＝l */
      L = `(${lin(m)})(${lin(n)})+(${lin(k)})^2`;
      R = nMx(l);
      abc = [2, m + n + 2 * k, m * n + k * k - l];
    }
    const D = abc[1] ** 2 - 4 * abc[0] * abc[2];
    if (D <= 0 || D > 160 || (m === n && f >= 0.75) || !abc[1]) return null;
    if (!isSq(D) && t.chance(0.35)) return null;
    return solve([L, R]);
  });
}
/** x²＋ax＋2a＝0 の形：a が2か所にある */
function oneTwoA(t: Tools): Vals {
  return until(() => {
    const a = t.nz(-12, 12),
      k = t.pick([1, 2, 3, -1, -2, -3]);
    /* x²＋ax＋ka＝0 の解が整数になる a */
    const D = a * a - 4 * k * a;
    if (D <= 0 || !isSq(D)) return null;
    const x = (-a + (t.chance(0.5) ? 1 : -1) * Math.sqrt(D)) / 2;
    if (!Number.isInteger(x) || x === -k || x === 0) return null;
    return vals('one', [`x^2+ax${coefMx(k, 'a', false)}`, '0', x]);
  });
}

export const make = (lv: number, t: Tools): Vals => [lv1, lv2, lv3, lv4][lv - 1](t);
