/* 出題。どの問題も、人が入力で打てる形（Vals）で作る。画面には依存しない。
 *
 * レベル1 同類項・加法と減法   項・係数・次数、同類項、x² と x、かっこのたし算・ひき算、A と B、（　）に入る式
 * レベル2 数との乗除・分数     数×（式）、（式）÷数、2つのかっこ、2A−3B、分数×（式）、分数の式の和と差
 * レベル3 単項式の乗除         かけ算、累乗、わり算、分数の係数、3つの式
 * レベル4 式の値と総合         簡単にしてから代入、比の条件、入れ子のかっこ、分数の式、累乗と分数のまじった式 */
import { Q, type Rat } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx } from '../../math/num.ts';

/** [係数, 文字] のならび → 式。0 の項は書かない */
export function ex(ts: readonly (readonly [number | Rat, string])[]): string {
  let s = '';
  for (const [c, m] of ts) {
    const q = typeof c === 'number' ? Q(c) : c;
    if (!q.n) continue;
    s += m ? coefMx(q, m, !s) : (q.n > 0 && s ? '+' : '') + nMx(q);
  }
  return s;
}
const pair = (t: Tools): [string, string] => t.pick([['x', 'y'], ['x', 'y'], ['a', 'b']] as [string, string][]);
const V = (k: string, f: (string | number | Rat)[], o: string[] = []): Vals => vals(k, f, o);
const sgn = (t: Tools): 1 | -1 => (t.chance(0.5) ? 1 : -1);

/* ---- レベル1 ---- */

function like(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const [a, b, c, d] = [t.nz(-7, 7), t.nz(-7, 7), t.nz(-7, 7), t.nz(-7, 7)];
    if (!(a + c) || Math.abs(a + c) > 9 || Math.abs(b + d) > 9 || (a > 0 && b > 0 && c > 0 && d > 0)) return null;
    if (b + d === 0 && t.chance(0.7)) return null;
    const mid = t.chance(0.5) ? ([[c, x], [d, y]] as const) : ([[d, y], [c, x]] as const);
    return V('calc', [ex([[a, x], [b, y], ...mid])]);
  });
}
function square(t: Tools): Vals {
  const x = t.pick(['x', 'x', 'a', 'y']);
  return until(() => {
    const [a, b, c, d] = [t.nz(-4, 4), t.nz(-7, 7), t.nz(-4, 4), t.nz(-7, 7)];
    if (!(a + c) || !(b + d) || a < 0) return null;
    return V('calc', [ex([[a, `${x}^2`], [b, x], [c, `${x}^2`], [d, x]])]);
  });
}
function three(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const [a, b, k, c, l] = [t.nz(-5, 5), t.nz(-5, 5), t.nz(-6, 6), t.nz(-5, 5), t.nz(-6, 6)];
    if (!(a + c) || !(k + l) || (a > 0 && b > 0 && k > 0 && c > 0)) return null;
    return V('calc', [ex([[a, x], [b, y], [k, ''], [c, x], [l, '']])]);
  });
}
function parens(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const op = t.chance(0.35) ? 1 : -1,
      [a, b, c, d] = [t.nz(1, 7), t.nz(-6, 6), t.nz(-5, 6), t.nz(-6, 6)];
    if (!(a + op * c) || (op > 0 && b > 0 && d > 0 && c > 0)) return null;
    const A = ex([[a, x], [b, y]]),
      B = ex([[c, x], [d, y]]);
    return V('calc', [`(${A})${op > 0 ? '+' : '-'}(${B})`]);
  });
}
function parens2(t: Tools): Vals {
  const x = t.pick(['x', 'a']);
  return until(() => {
    const [a, b, c, d] = [t.ri(1, 4), t.nz(-6, 6), t.ri(1, 4), t.nz(-6, 6)];
    if (a === c || b === d) return null;
    return V('calc', [`(${ex([[a, `${x}^2`], [b, x]])})-(${ex([[c, `${x}^2`], [d, x]])})`]);
  });
}
function two(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const with3 = t.chance(0.4);
    const r = (): string => ex([[t.nz(-6, 6), x], [t.nz(-6, 6), y], ...(with3 ? [[t.nz(-7, 7), ''] as const] : [])]);
    const A = r(),
      B = r();
    if (A.startsWith('-') || A === B) return null;
    return V('two', [A, B], [t.pick(['add', 'sub', 'sub', 'rsub']), t.pick(['row', 'col', 'col'])]);
  });
}
function reads(t: Tools): Vals {
  const [x, y] = pair(t);
  const ask = t.pick(['term', 'coef', 'deg', 'name', 'like', 'mono', 'name', 'like']);
  return until(() => {
    const c = (m = 9): number => t.nz(-m, m);
    if (ask === 'like') {
      const m1 = t.pick([x, `${x}${y}`, `${x}^2`]),
        m2 = m1 === `${x}^2` ? x : m1 === x ? t.pick([y, `${x}^2`]) : t.pick([x, y]);
      const four = t.shuffle([[c(), m1], [c(), m2], [c(), m1], [c(), t.chance(0.5) ? m2 : '']] as [number, string][]);
      return four[0][0] > 0 ? V('deg', [ex(four)], ['like']) : null;
    }
    if (ask === 'mono') return V('deg', [t.pick([ex([[c(), `${x}^2${y}`]]), ex([[c(), x], [c(), y]]), `-${x}`, `[${x}/${t.ri(2, 5)}]`, ex([[c(), `${x}^2`], [c(), '']]), `-${t.ri(2, 9)}`, ex([[1, x], [c(), y], [c(), '']])])], ['mono']);
    if (ask === 'deg' && t.chance(0.6)) {
      const k = c();
      return Math.abs(k) > 1 ? V('deg', [`${k}${t.pick([`${x}^2${y}`, `${x}${y}`, `${x}^3`, `${x}^2${y}^2`, `${x}${y}^2`])}`], ['deg']) : null;
    }
    const f = t.pick([
      [[c(), `${x}^2`], [c(), x], [c(), '']],
      [[c(), x], [c(), y], [c(), '']],
      [[c(), `${x}^2${y}`], [c(), x], [c(), y]],
      [[t.pick([1, -1]), x], [c(), y]],
      [[c(), `${x}^2`], [t.pick([1, -1]), `${x}${y}`], [c(), '']],
      [[c(), `${x}^3`], [c(), `${x}^2`], [c(), '']],
    ] as [number, string][][]);
    if (f.every((q) => q[0] > 0)) return null;
    return V('deg', [ex(f)], [ask]);
  });
}
/** まちがえた計算から（ひくところを、たした）。もとの式が 0 や1つの項にならない数で作る */
function miss(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const [a, b, m, n] = [t.nz(-4, 5), t.nz(-5, 5), t.nz(-5, 6), t.nz(-6, 6)],
      sub = t.pick([true, true, false]),
      k = sub ? 1 : -1;
    /* 出た式と正しい答えも、2つの項が残るようにする */
    if ([m + k * a, n + k * b, m - k * a, n - k * b].some((v) => v === 0)) return null;
    return V('miss', [ex([[a, x], [b, y]]), ex([[m + k * a, x], [n + k * b, y]])], [sub ? 'sub' : 'add']);
  });
}
function hole(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const A = ex([[t.ri(1, 6), x], [t.nz(-6, 6), y]]),
      C = ex([[t.ri(1, 7), x], [t.nz(-7, 7), y]]);
    return A === C ? null : V('hole', [A, C], [t.pick(['add', 'add', 'sub'])]);
  });
}

/* ---- レベル2 ---- */

function dist(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const k = t.pick([2, 3, 4, 5, -2, -3, -4]),
      A = ex([[t.nz(-6, 6), x], [t.nz(-6, 6), y]]);
    if (A.startsWith('-') && k < 0) return null;
    return V('calc', [t.chance(0.75) ? `${k}(${A})` : `(${A})×${k < 0 ? `(${k})` : k}`]);
  });
}
function div(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const d = t.pick([2, 3, 4, 5, 6, -2, -3, -4]),
      a = t.nz(-5, 6),
      b = t.nz(-5, 5);
    if (a < 0 && d < 0) return null;
    if (t.chance(0.3)) {
      /* 分数でわる */
      const [p, q] = t.pick([[2, 3], [3, 2], [3, 4], [2, 5], [4, 3]]);
      return V('calc', [`(${ex([[a * p, x], [b * p, y]])})÷[${p}/${q}]`]);
    }
    return V('calc', [`(${ex([[a * Math.abs(d), x], [b * Math.abs(d), y]])})÷${d < 0 ? `(${d})` : d}`]);
  });
}
function twoParens(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const [k, l] = [t.ri(2, 4), t.nz(-4, 4)],
      [a, b, c, d] = [t.nz(1, 4), t.nz(-4, 4), t.nz(-3, 4), t.nz(-4, 4)];
    if (Math.abs(l) < 2 || !(k * a + l * c) || (l > 0 && b > 0 && d > 0 && c > 0)) return null;
    return V('calc', [`${k}(${ex([[a, x], [b, y]])})${l < 0 ? '-' : '+'}${Math.abs(l)}(${ex([[c, x], [d, y]])})`]);
  });
}
function ab(t: Tools, big: boolean = false): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const A = ex([[t.ri(1, big ? 5 : 4), x], [t.nz(-4, 4), y]]),
      B = ex([[t.nz(-3, 4), x], [t.nz(-4, 4), y]]),
      m = t.ri(1, 3),
      n = t.ri(big ? 2 : 1, 4);
    if (A === B || (m === 1 && n === 1)) return null;
    return V('ab', [A, B, m, n], [t.pick(['sub', 'sub', 'add'])]);
  });
}
function fracTimes(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const [p, q] = t.pick([[1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [3, 2]]),
      a = t.nz(-3, 5) * q,
      b = t.nz(-4, 4) * q;
    if (t.chance(0.5)) return a > 0 ? V('calc', [`[${p}/${q}](${ex([[a, x], [b, y]])})`]) : null;
    const [r, s] = t.pick([[1, 2], [1, 3], [1, 4], [2, 3]]),
      c = t.nz(-3, 3) * s,
      d = t.nz(-3, 3) * s;
    if (a < 0 || !((p * a) / q - (r * c) / s)) return null;
    return V('calc', [`[${p}/${q}](${ex([[a, x], [b, y]])})-[${r}/${s}](${ex([[c, x], [d, y]])})`]);
  });
}
function fracSumOf(t: Tools, hard: boolean): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const [p, q] = t.pick(hard ? [[3, 4], [4, 6], [2, 5], [6, 4], [3, 5]] : [[2, 3], [3, 2], [2, 4], [4, 2], [3, 6], [6, 3], [2, 3]]);
    const [a, b, c, d] = [t.ri(1, hard ? 5 : 3), t.nz(-4, 4), t.ri(1, hard ? 4 : 3), t.nz(-4, 4)];
    const g = (u: number, v: number, k: number): boolean => [2, 3, 5].some((r) => u % r === 0 && v % r === 0 && k % r === 0);
    if (g(a, b, p) || g(c, d, q)) return null;
    const op = t.chance(0.7) ? '-' : '+';
    const L = (p * q) / (p % q === 0 ? q : q % p === 0 ? p : p === 4 && q === 6 ? 2 : p === 6 && q === 4 ? 2 : 1);
    const n1 = (a * L) / p + (op === '-' ? -1 : 1) * ((c * L) / q);
    const n2 = (b * L) / p + (op === '-' ? -1 : 1) * ((d * L) / q);
    if (!n1 || !n2) return null;
    const A = ex([[a, x], [b, y]]),
      B = ex([[c, x], [d, y]]);
    if (hard && t.chance(0.35)) return V('calc', [`${t.pick([x, `2${x}`, y])}${op}[${B}/${q}]`]);
    if (hard && t.chance(0.6)) {
      /* [3(x−2y)/4] のように、分子に数×（式）がある形 */
      const k = t.pick([2, 3]);
      if (p % k && Math.abs(a) < 3 && Math.abs(b) < 4 && n1 + ((k - 1) * a * L) / p && n2 + ((k - 1) * b * L) / p) return V('calc', [`[${k}(${A})/${p}]${op}[${B}/${q}]`]);
    }
    return V('calc', [`[${A}/${p}]${op}[${B}/${q}]`]);
  });
}

/* ---- レベル3 ---- */

const w = (c: number, m: string, first: boolean): string => {
  const s = ex([[c, m]]);
  return c < 0 && !first ? `(${s})` : s;
};
function mul(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const [a, b] = [t.nz(-8, 8), t.nz(-8, 8)],
      m1 = t.pick([x, x, y, `${x}^2`, `${x}${y}`]),
      m2 = t.pick([x, y, y, `${x}^2`, `${x}${y}`, `${x}^3`]);
    if ((Math.abs(a) === 1 && Math.abs(b) === 1) || Math.abs(a * b) > 48) return null;
    return V('mono', [`${w(a, m1, true)}×${w(b, m2, false)}`]);
  });
}
function pow(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const k = t.pick([2, 3, 4, 5, -2, -3, -4, -5]),
      n = Math.abs(k) <= 3 && t.chance(0.25) ? 3 : 2,
      m = t.pick([x, x, `${x}${y}`]);
    const base = t.chance(0.15) ? `-(${Math.abs(k)}${m})^${n}` : `(${k}${m})^${n}`;
    const f = t.ri(0, 3);
    const c = t.nz(-4, 4);
    if (f === 0) return V('mono', [base]);
    if (Math.abs(k ** n * c) > 90) return null;
    if (f === 1) return V('mono', [`${base}×${w(c, t.pick([x, y]), false)}`]);
    return base.startsWith('-') ? null : V('mono', [`${w(c, t.pick([x, y]), true)}×${base}`]);
  });
}
function quo(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const d = t.pick([2, 3, 4, 5, 6, 7, -2, -3, -4, -6]),
      q = t.nz(-6, 6);
    const [top, bot] = t.pick([[`${x}${y}`, x], [`${x}${y}`, y], [`${x}^2${y}`, x], [`${x}^2${y}`, `${x}${y}`], [`${x}^3`, x], [`${x}^3`, `${x}^2`], [`${x}^2${y}^2`, `${x}${y}`], [x, y], [`${x}^2`, x]]);
    let n = d * q;
    if (t.chance(0.2)) {
      /* 割り切れない係数 */
      n = Math.abs(d) % 2 === 0 ? (Math.abs(d) / 2) * t.pick([3, 5]) : 2 * t.pick([4, 5, 7]);
    }
    if (Math.abs(n) > 60 || (n < 0 && d < 0 && t.chance(0.5))) return null;
    return V('mono', [`${w(n, top, true)}÷${w(d, bot, false)}`]);
  });
}
function quoFrac(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const [p, q] = t.pick([[2, 3], [3, 4], [3, 2], [4, 5], [5, 6], [3, 5], [4, 3]]),
      k = t.pick([1, 2, 3, 4]),
      s = t.chance(0.3) ? '-' : '';
    const [top, bot] = t.pick([[`${x}${y}`, x], [`${x}${y}^2`, y], [`${x}^2${y}`, `${x}${y}`], [`${x}^2`, x], [`${x}^2${y}`, x]]);
    const div2 = s ? `(-[${p}/${q}]${bot})` : `[${p}/${q}]${bot}`;
    if (t.chance(0.6)) return V('mono', [`${ex([[p * k, top]])}÷${div2}`]);
    const [r, u] = t.pick([[p, q * 2], [p * 2, q], [p, q === 2 ? 4 : 2 * q]]);
    const g = r % 2 === 0 && u % 2 === 0;
    if (g || r % u === 0 || (r % 3 === 0 && u % 3 === 0)) return null;
    return V('mono', [`[${r}/${u}]${top}÷${div2}`]);
  });
}
function mix(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const d = t.pick([2, 3, 4, 6, -2, -3, -4]),
      a = t.nz(-4, 4) * d,
      c = t.nz(-4, 5);
    if (Math.abs(a) < 2 || Math.abs(a) > 24) return null;
    const f = t.ri(0, 2);
    if (f === 0) return V('mono', [`${w(a, `${x}^2${y}`, true)}÷${w(d, x, false)}×${w(c, t.pick([y, x]), false)}`]);
    if (f === 1) return V('mono', [`${w(a, `${x}${y}`, true)}×${w(c, x, false)}÷${w(d, y, false)}`]);
    const e = t.pick([2, 3]),
      A = Math.abs(d) * e * t.ri(1, 3);
    return A > 36 ? null : V('mono', [`${A}${x}^2${y}^2÷${w(d, x, false)}÷${w(e, y, false)}`]);
  });
}
function powMix(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const k = t.pick([2, 3, -2, -3, 4, -4]),
      sq = k * k;
    const d = t.pick([2, 3, 4, 6, -2, -3, -4, -6]);
    const f = t.ri(0, 2);
    if (f === 0) return sq % d ? null : V('mono', [`(${k}${x}${y})^2÷${w(d, t.pick([x, y, `${x}${y}`]), false)}`]);
    if (f === 1) return (sq * 3) % d ? null : V('mono', [`(${k}${x})^2×${w(3, y, false)}÷${w(d, x, false)}`]);
    const c = sq * t.ri(1, 3);
    return c > 40 ? null : V('mono', [`${c}${x}^3${y}÷(${k}${x})^2`]);
  });
}

/* ---- レベル4 ---- */

const val = (x: string): string => (x === 'x' ? 'val2' : 'valab');
function valPoly(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const [k, l] = [t.ri(2, 4), t.ri(1, 4)],
      [a, b, c, d] = [t.ri(1, 4), t.nz(-4, 4), t.ri(1, 4), t.nz(-4, 4)],
      op = t.pick([1, -1, -1]);
    const p = k * a + op * l * c,
      q = k * b + op * l * d;
    if (!p || !q || Math.abs(p) > 9 || Math.abs(q) > 9) return null;
    const X = t.nz(-4, 5),
      Y = t.pick([t.nz(-4, 5), t.nz(-4, 5), Q(sgn(t), 2), Q(sgn(t), 3)]);
    if (typeof Y !== 'number' && q % Y.d) return null;
    if (X > 0 && (typeof Y === 'number' ? Y : Y.n) > 0) return null;
    return V(val(x), [X, Y, `${k}(${ex([[a, x], [b, y]])})${op > 0 ? '+' : '-'}${l === 1 ? '' : l}(${ex([[c, x], [d, y]])})`]);
  });
}
/** 分数の式を通分してから、代入する（入試によく出る形） */
function valFrac(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const [p, q] = t.pick([[2, 3], [3, 2], [4, 2], [2, 4], [3, 6]]),
      [a, b, c, d] = [t.ri(1, 3), t.nz(-3, 3), t.ri(1, 3), t.nz(-3, 3)];
    const L = p * q === 6 ? 6 : Math.max(p, q),
      n1 = (a * L) / p - (c * L) / q,
      n2 = (b * L) / p - (d * L) / q;
    const [X, Y] = [t.nz(-4, 5), t.nz(-4, 5)];
    const s = n1 * X + n2 * Y;
    /* 答えは、整数か、分母が 2 の分数 */
    if (!n1 || !n2 || (X > 0 && Y > 0) || !s || (2 * s) % L) return null;
    if ([[a, b, p], [c, d, q]].some(([u, v, k]) => [2, 3].some((r) => u % r === 0 && v % r === 0 && k % r === 0))) return null;
    return V(val(x), [X, Y, `[${ex([[a, x], [b, y]])}/${p}]-[${ex([[c, x], [d, y]])}/${q}]`]);
  });
}
function valMono(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const d = t.pick([2, 3, 4, 6, -2, -3, -4]),
      q = t.nz(-3, 4),
      a = d * q;
    if (Math.abs(a) < 2) return null;
    const X = t.pick([-3, -2, 2, 3, 4, -1]),
      Y = t.pick([-3, -2, 2, 3, 5, -1]);
    if (X > 0 && Y > 0) return null;
    const s = t.pick([`${w(a, `${x}^2${y}`, true)}÷${w(d, x, false)}`, `${w(a, `${x}${y}^2`, true)}÷${w(d, y, false)}`, `${w(a, `${x}^2${y}^2`, true)}÷${w(d, `${x}${y}`, false)}`, `${w(q, x, true)}×${w(t.pick([2, 3, 4, 6]), `${x}${y}`, false)}÷2${x}`]);
    return V(val(x), [X, Y, s]);
  });
}
function ratio(t: Tools): Vals {
  return until(() => {
    const r = t.sample([1, 2, 3, 4, 5, 6, 7], 3);
    if (t.chance(0.6)) {
      const [a, b, c] = r;
      if ([2, 3].some((g) => r.every((q) => q % g === 0))) return null;
      const s = t.pick(['[a+b/c]', '[b+c/a]', '[a+c/b]', '[2a+b/c]', '[a+b/a+c]', '[3a-b/c]', '[c-a/b]']);
      const N: Record<string, number> = { '[3a-b/c]': 3 * a - b, '[c-a/b]': c - a };
      if (s in N && N[s] <= 0) return null;
      return V('ratio', [`${a}:${b}:${c}`, s]);
    }
    const [a, b] = r.map((q) => q + 1);
    if ([2, 3, 5, 7].some((g) => a % g === 0 && b % g === 0)) return null;
    const s = t.pick(['[a+b/a]', '[a+b/b]', '[2a+b/b]', '[a+b/a-b]', '[a-b/a+b]', '[3a-b/a]']);
    if (/a-b/.test(s) && 3 * a - b <= 0) return null;
    return V('equal', [a, b, s]);
  });
}
function nest(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const [a, b, c, d] = [t.ri(2, 8), t.ri(1, 6), t.ri(1, 5), t.nz(-5, 5)];
    const f = t.ri(0, 1);
    if (f === 0) return V('calc', [`${a}${x}-(${ex([[b, y]])}-(${ex([[c, x], [d, y]])}))`]);
    const k = t.ri(2, 3);
    return V('calc', [`${a}${x}-${k}(${ex([[b, x], [d, y]])}-(${ex([[c, x], [t.nz(-4, 4), y]])}))`]);
  });
}
function monoHard(t: Tools): Vals {
  const [x, y] = pair(t);
  return until(() => {
    const f = t.ri(0, 2);
    if (f === 0) {
      const k = t.pick([2, 3, -2, -3]),
        [p, q] = t.pick([[2, 3], [4, 3], [3, 4], [3, 2]]);
      return (k * k * q) % p ? null : V('mono', [`(${k}${x}${y})^2÷[${p}/${q}]${t.pick([`${x}${y}^2`, x, `${x}^2${y}`])}×${w(t.pick([-1, 2, -2]), y, false)}`]);
    }
    if (f === 1) return V('mono', [`(-2${x})^3÷${w(t.pick([4, -4, 8, 2]), `${x}^2`, false)}×${w(t.nz(-3, 3), y, false)}`]);
    const [p, q] = t.pick([[1, 2], [2, 3], [3, 2]]);
    return V('mono', [`${w(t.pick([8, 6, 12, -6]), `${x}^2${y}`, true)}÷(-[${p}/${q}]${x})^2`]);
  });
}

/* ---- レベルごとの組み合わせ ---- */

type Gen = (t: Tools) => Vals;
const MIX: readonly (readonly (readonly [number, Gen])[])[] = [
  [
    [3, reads],
    [3, like],
    [2, square],
    [2, three],
    [3, parens],
    [1, parens2],
    [2, two],
    [1, hole],
  ],
  [
    [3, dist],
    [3, div],
    [3, twoParens],
    [2, (t) => ab(t)],
    [2, fracTimes],
    [4, (t) => fracSumOf(t, false)],
  ],
  [
    [3, mul],
    [3, pow],
    [3, quo],
    [3, quoFrac],
    [4, mix],
    [2, powMix],
  ],
  [
    [3, valPoly],
    [3, valMono],
    [1, valFrac],
    [2, ratio],
    [3, nest],
    [3, (t) => fracSumOf(t, true)],
    [2, monoHard],
    [1, (t) => ab(t, true)],
    [2, miss],
  ],
];
/** タイルやカードの図が入る問題だけを出す（入力したときは、図が無くても解ける）。fits は theme.ts がわたす */
export function make(lv: number, t: Tools, fits: (v: Vals) => boolean): Vals {
  for (let i = 0; i < 12; i++) {
    const v = one(lv, t);
    if (fits(v)) return v;
  }
  return one(lv, t);
}
function one(lv: number, t: Tools): Vals {
  const m = MIX[lv - 1],
    all = m.reduce((s, [n]) => s + n, 0);
  let r = t.rng() * all;
  for (const [n, f] of m) {
    r -= n;
    if (r < 0) return f(t);
  }
  return m[0][1](t);
}
