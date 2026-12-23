/* 「連立方程式」（sys）いがいの型の出題。どの問題も、人が打つ形（Vals）で返す。画面には依存しない。
 * make.ts と同じで、答えを先に決めて、式をあとから作る。 */
import { Q, qadd, type Rat } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx } from '../../math/num.ts';
import { eq2, expr, gcd, mild, okPair, root2 } from './make.ts';

/** ほどよい大きさの一次式 ax+by（a は正が多い）。値が v になる x・y の係数をさがす */
const near = (t: Tools, lo: number = -4, hi: number = 5): [number, number] => [t.chance(0.85) ? t.ri(1, hi) : t.nz(lo, -1), t.nz(lo, hi)];

/* ---- 解をさがす・確かめる ---- */

/** 二元一次方程式の、自然数の解・0以上の整数の解・表 */
export function one(t: Tools): Vals {
  return until(() => {
    const how = t.pick(['nat', 'nat', 'nat', 'zero', 'tab', 'tab'] as const);
    if (how === 'tab') {
      /* y の係数は 1 か −1。どの x を入れても、y が整数になる */
      const a = t.pick([1, 2, 3]),
        b = t.pick([1, 1, -1]),
        c = b > 0 ? t.ri(3, 12) : t.ri(-4, 6);
      return vals('one', [t.chance(0.25) ? `y=${expr((-a * b) as number, 0, c * b)}` : `${expr(a, b)}=${nMx(c)}`], ['tab']);
    }
    const a = t.ri(1, 5),
      b = t.ri(1, 4),
      c = t.ri(5, 24),
      lo = how === 'nat' ? 1 : 0;
    if (gcd(a, b) !== 1) return null;
    let n = 0;
    for (let x = lo; a * x <= c; x++) {
      const y = (c - a * x) / b;
      if (Number.isInteger(y) && y >= lo) n++;
    }
    /* 解の組は 1〜4 こ。調べる回数も、多すぎないように */
    if (n < 1 || n > 4 || c / Math.max(a, b) > 7 || (n === 1 && !t.chance(0.2))) return null;
    return vals('one', [`${expr(a, b)}=${c}`], [how]);
  });
}
/** 2つの表から、共通の組をさがす */
export function tbl(t: Tools): Vals {
  return until(() => {
    const x = t.ri(1, 5),
      y = t.ri(-1, 8);
    const side = (): string | null => {
      const a = t.pick([1, 1, 2, 3, -1, -2]),
        b = t.pick([1, 1, -1]);
      if (a < 0 && b < 0) return null;
      const c = a * x + b * y;
      if (Math.abs(c) > 14) return null;
      /* ときどき、y＝2x＋1 の形 */
      return t.chance(0.25) ? `y=${expr(-a * b, 0, c * b)}` : a < 0 ? null : `${expr(a, b)}=${c}`;
    };
    const e = side(),
      f = side();
    if (!e || !f || e === f || slope(e) === slope(f)) return null;
    return vals('tbl', [e, f]);
  });
}
/** 直線のかたむき（同じなら、交わらない）。tbl の式は、y の係数が 1 か −1 */
const slope = (s: string): number => {
  const at = (x: number): number => {
    const [l, r] = s.split('=');
    if (l === 'y') return val(r, x);
    const b = l.includes('+y') || l === 'y' ? 1 : -1;
    return (Number(r) - val(l.replace(/[+-]y$/, ''), x)) * b;
  };
  return at(1) - at(0);
};
const val = (s: string, x: number): number => {
  const m = /^(-?\d*)x([+-]\d+)?$/.exec(s);
  if (!m) return Number(s);
  return (m[1] === '' ? 1 : m[1] === '-' ? -1 : Number(m[1])) * x + Number(m[2] ?? 0);
};

/** 答えのわかっている、かるい連立方程式を1組 */
function pairOf(t: Tools, x: number, y: number): [string, string] {
  return until(() => {
    const [a, b] = near(t, -3, 3),
      [p, q] = near(t, -3, 3);
    if (a < 0 || p < 0 || !okPair(a, b, p, q)) return null;
    const e = eq2(a, b, x, y),
      f = t.chance(0.2) && Math.abs(q) === 1 ? `y=${expr(-p * q, 0, (p * x + q * y) * q)}` : eq2(p, q, x, y);
    return mild(e, 20) && (f.startsWith('y') || mild(f, 20)) && ([e, f] as [string, string]);
  });
}
/** 式 s（ax+by=c か y=kx+m）に、整数の組を入れたら成り立つか */
const holds = (s: string, x: number, y: number): boolean => {
  const [l, r] = s.split('=');
  const side = (u: string): number =>
    [...u.matchAll(/([+-]?)(\d*)([xy]?)/g)].reduce((n, m) => (m[0] ? n + (m[1] === '-' ? -1 : 1) * (m[2] === '' ? 1 : Number(m[2])) * (m[3] === 'x' ? x : m[3] === 'y' ? y : 1) : n), 0);
  return side(l) === side(r);
};
/** 組が、連立方程式の解かどうか */
export function chk(t: Tools): Vals {
  return until(() => {
    const [x, y] = root2(t, -3, 5),
      [e, f] = pairOf(t, x, y);
    const r = t.rng();
    if (r < 0.45) return vals('chk', [e, f, x, y]);
    /* まちがいの組：①だけに合う・②だけに合う・x と y が逆 */
    const c = near1(t, x, y).filter(([u, w]) => holds(e, u, w) !== holds(f, u, w) || (u === y && w === x));
    if (!c.length) return null;
    const [u, w] = t.pick(c);
    return vals('chk', [e, f, u, w]);
  });
}
/** 解の近くの、解でない組 */
const near1 = (t: Tools, x: number, y: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let u = -5; u <= 7; u++) for (let w = -6; w <= 9; w++) if (u !== x || w !== y) out.push([u, w]);
  return t.shuffle(out);
};
/** 3つの組から、解をえらぶ */
export function sel(t: Tools): Vals {
  return until(() => {
    const [x, y] = root2(t, -3, 5),
      [e, f] = pairOf(t, x, y);
    const all = near1(t, x, y);
    const a = all.find(([u, w]) => holds(e, u, w) && Math.abs(u - x) <= 4),
      b = t.chance(0.5) && x !== y && !holds(e, y, x) ? ([y, x] as [number, number]) : all.find(([u, w]) => holds(f, u, w) && Math.abs(u - x) <= 4);
    if (!a || !b || (a[0] === b[0] && a[1] === b[1])) return null;
    return vals('sel', [e, f, ...t.shuffle([[x, y], a, b]).map((p) => p.join(','))]);
  });
}

/* ---- いろいろな連立 ---- */

/** A＝B＝C */
export function abc(t: Tools): Vals {
  return until(() => {
    const [x, y] = root2(t, -3, 5),
      [a, b] = near(t),
      [p, q] = near(t),
      v = a * x + b * y;
    if (!okPair(a, b, p, q) || a < 0 || p < 0 || Math.abs(v) > 24) return null;
    if (t.chance(0.65)) {
      /* 3x+2y＝5x−y＝13。数の場所は、最後が多い */
      if (p * x + q * y !== v || v === 0) return null;
      const s = [expr(a, b), expr(p, q)];
      s.splice(t.chance(0.75) ? 2 : t.pick([0, 1]), 0, nMx(v));
      return vals('abc', s);
    }
    /* 3x+2y＝5x−2y＝x+y+5。どれも文字の式。どの2つを組にしても、文字が2つとも残るようにする */
    const [c, d] = t.pick([[1, 0], [0, 1], [1, 1], [1, -1]] as const);
    const m = v - (p * x + q * y),
      n = v - (c * x + d * y);
    if (Math.abs(m) > 9 || Math.abs(n) > 9 || n === 0) return null;
    if (!okPair(a - p, b - q, a - c, b - d) || !(p - c) || !(q - d)) return null;
    return vals('abc', t.shuffle([expr(a, b), expr(p, q, m), expr(c, d, n)]));
  });
}
/** 比例式と、もう1つの式 */
export function ratio(t: Tools): Vals {
  return until(() => {
    const [m, n] = t.pick([[3, 2], [2, 3], [1, 2], [2, 5], [5, 2], [3, 4], [4, 3], [1, 3], [3, 5], [5, 3]] as const);
    const k = t.pick([1, 2, 2, 3, 4]),
      a = t.pick([1, 1, 2, 3]),
      b = t.nz(-3, 3);
    if (t.chance(0.65)) {
      const [x, y] = [m * k, n * k],
        c = a * x + b * y;
      /* 0 になると、比だけで決まらない式になってしまう */
      if (c === 0 || Math.abs(c) > 30) return null;
      return vals('ratio', ['x', 'y', m, n, `${expr(a, b)}=${nMx(c)}`]);
    }
    /* (x+1)：y＝2：1 のように、式の入った比 */
    const u = t.nz(-3, 4),
      w = t.chance(0.35) ? t.nz(-3, 4) : 0,
      x = m * k - u,
      y = n * k - w;
    const c = a * x + b * y;
    if (x === y || x === 0 || y === 0 || Math.abs(c) > 25 || m * a + n * b === 0) return null;
    return vals('ratio', [expr(1, 0, u), w ? expr(0, 1, w) : 'y', m, n, `${expr(a, b)}=${nMx(c)}`]);
  });
}
/** 分母に x と y */
export function recip(t: Tools): Vals {
  return until(() => {
    const [a, b] = [t.pick([1, 1, 2, 3]), t.pick([1, 1, 2, 3])],
      [p, q] = [t.pick([1, 1, 2, 3, 4]), t.pick([1, -1, -1, -2, -3])];
    if (!okPair(a, b, p, q)) return null;
    const f = (k: number, v: string, lead: boolean): string => `${k < 0 ? '-' : lead ? '' : '+'}[${Math.abs(k)}/${v}]`;
    const line = (i: number, j: number, c: Rat): string => `${f(i, 'x', true)}${f(j, 'y', false)}=${nMx(c)}`;
    if (t.chance(0.6)) {
      /* 答えが整数 */
      const x = t.pick([1, 2, 2, 3, 4, 5, 6]),
        y = t.pick([-2, 2, 3, 3, 4, 5, 6]);
      if (x === y) return null;
      const c = qadd(Q(a, x), Q(b, y)),
        d = qadd(Q(p, x), Q(q, y));
      if (c.n === 0 || d.n === 0 || c.d > 12 || d.d > 12 || (Math.abs(a) === Math.abs(p) ? 0 : 1) + (Math.abs(b) === Math.abs(q) ? 0 : 1) === 2) return null;
      return vals('recip', [line(a, b, c), line(p, q, d)]);
    }
    /* 1/x と 1/y が整数（答えは分数） */
    const X = t.ri(1, 4),
      Y = t.ri(1, 5),
      c = a * X + b * Y,
      d = p * X + q * Y;
    if (X === Y || c === 0 || d === 0 || Math.abs(c) > 16) return null;
    return vals('recip', [line(a, b, Q(c)), line(p, q, Q(d))]);
  });
}

/* ---- 係数を求める ---- */

/** a（か b）のついた項。k は、a の前の数 */
const term = (k: number, u: 'a' | 'b' | '', v: 'x' | 'y', lead: boolean): string => coefMx(k, `${u}${v}`, lead);

/** 解が分かっている連立方程式の、a と b */
export function coef(t: Tools): Vals {
  return until(() => {
    const [x, y] = root2(t, -3, 5),
      [a, b] = root2(t, -3, 5);
    if (!x || !y || !a || !b || Math.abs(x) > 4 || Math.abs(y) > 4) return null;
    const form = t.pick(['swap', 'swap', 'sign', 'each', 'each', 'mix'] as const);
    let e: string, f: string, c: number, d: number;
    if (form === 'swap') {
      /* ax+by、bx+ay（入れかわった形） */
      const s = t.chance(0.6) ? 1 : -1;
      if (Math.abs(x) === Math.abs(y)) return null;
      [e, f] = ['ax+by', s > 0 ? 'bx+ay' : 'bx-ay'];
      [c, d] = [a * x + b * y, b * x + s * a * y];
    } else if (form === 'sign') {
      [e, f] = ['ax+by', 'ax-by'];
      [c, d] = [a * x + b * y, a * x - b * y];
    } else if (form === 'each') {
      /* 片方に a だけ、もう片方に b だけ */
      const m = t.nz(-4, 4),
        n = t.pick([1, 2, 3, 4]);
      const sw = t.chance(0.3);
      [e, f] = [`${term(1, 'a', 'x', true)}${term(m, '', 'y', false)}`, sw ? `${term(1, 'b', 'x', true)}${term(n, '', 'y', false)}` : `${term(n, '', 'x', true)}${term(1, 'b', 'y', false)}`];
      [c, d] = [a * x + m * y, sw ? b * x + n * y : n * x + b * y];
    } else {
      /* 2ax+by、ax−3by のように、係数に数がついた形 */
      const k = t.pick([2, 3]),
        l = t.pick([2, 3, -2, -3]);
      [e, f] = [`${term(k, 'a', 'x', true)}+by`, `ax${term(l, 'b', 'y', false)}`];
      [c, d] = [k * a * x + b * y, a * x + l * b * y];
      if (k * l === 1) return null;
    }
    if (Math.abs(c) > 20 || Math.abs(d) > 20) return null;
    return vals('coef', [`${e}=${nMx(c)}`, `${f}=${nMx(d)}`, x, y]);
  });
}
/** 同じ解をもつ2組 */
export function same(t: Tools): Vals {
  return until(() => {
    const [x, y] = root2(t, -2, 4),
      [a, b] = root2(t, -3, 5);
    if (!x || !y || !a || !b || Math.abs(x) === Math.abs(y)) return null;
    /* 先に解く2つは、かるい計算にする */
    const [m, n] = [t.pick([1, 1, 2, 3]), t.pick([1, 1, 2, -1])],
      [p, q] = [t.pick([1, 1, 2, 3]), t.pick([1, -1, -1, -2])];
    if (!okPair(m, n, p, q) || (Math.abs(n) !== Math.abs(q) && Math.abs(m) !== Math.abs(p) && Math.abs(n) !== 1 && Math.abs(q) !== 1)) return null;
    const P = [eq2(m, n, x, y), eq2(p, q, x, y)];
    const [f, c, d] = t.pick([
      ['bx+ay', a * x + b * y, b * x + a * y],
      ['bx-ay', a * x + b * y, b * x - a * y],
      ['ax-by', a * x + b * y, a * x - b * y],
    ] as const);
    if (!P.every((s) => mild(s, 14)) || Math.abs(c) > 20 || Math.abs(d) > 20) return null;
    const R = [`ax+by=${nMx(c)}`, `${f}=${nMx(d)}`];
    /* ①②に1つずつ、③④に1つずつ */
    const one2 = t.chance(0.6) ? [P[0], R[0]] : [R[0], P[0]],
      two2 = t.chance(0.6) ? [P[1], R[1]] : [R[1], P[1]];
    return vals('same', [...one2, ...two2]);
  });
}
/** 解が、もう1つの式も成り立たせるときの a */
export function cond(t: Tools): Vals {
  return until(() => {
    const [x, y] = root2(t, -3, 5),
      a = t.nz(-3, 5);
    if (!x || !y) return null;
    const [m, n] = near(t, -3, 3),
      [p, q] = near(t, -3, 3);
    if (m < 0 || p < 0 || !okPair(m, n, p, q)) return null;
    /* 条件の式は、x＝2y や y＝x+1 の形のこともある（それも、先に解く2つに使う） */
    const e = eq2(m, n, x, y),
      r = t.rng();
    let f = eq2(p, q, x, y);
    if (r < 0.2 && x % y === 0 && Math.abs(x / y) > 1) f = `x=${coefMx(x / y, 'y')}`;
    else if (r < 0.4 && Math.abs(y - x) <= 5 && y !== x) f = `y=${expr(1, 0, y - x)}`;
    const k = t.nz(-3, 4),
      onX = t.chance(0.5);
    const g = onX ? `ax${coefMx(k, 'y', false)}` : `${coefMx(Math.abs(k), 'x')}+ay`,
      c = onX ? a * x + k * y : Math.abs(k) * x + a * y;
    if (!mild(e, 18) || (f.includes('x+') || f.startsWith('y') || f.startsWith('x=') ? false : !mild(f, 18)) || Math.abs(c) > 20) return null;
    /* ①と②の組が、決まらない形（m：n が同じ）にならないように */
    if ((f.startsWith('x=') && m * (x / y) + n === 0) || (f.startsWith('y=') && m + n === 0)) return null;
    const A = `${g}=${nMx(c)}`;
    /* a のある式は、③か、①②の1つ */
    return vals('cond', t.pick([[e, f, A], [e, f, A], [e, A, f], [A, e, f]]));
  });
}
