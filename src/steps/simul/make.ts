/* 連立方程式の出題。どの問題も、人が打つ形（Vals）で返す。画面には依存しない。
 *
 * 答え（x と y）を先に決めて、式をあとから作る。だから、答えはいつもきれいな数になる。
 * 図のタイルが1枚ずつ見えるように、係数はなるべく小さくしてある。 */
import { Q, qadd, qsub, type Rat } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { Simul } from '../../kit/simul.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx } from '../../math/num.ts';

/* ---- 式を書く道具 ---- */

/** ax+by（0 の項は書かない） */
export function expr(a: number | Rat, b: number | Rat, c: number | Rat = 0, v: readonly [string, string] = ['x', 'y'], dec: boolean = false): string {
  const z = (k: number | Rat): boolean => (typeof k === 'number' ? k : k.n) === 0;
  let s = '';
  if (!z(a)) s += coefMx(a, v[0], true, dec);
  if (!z(b)) s += coefMx(b, v[1], !s, dec);
  if (!z(c) || !s) s += s ? (num(c) < 0 ? nMx(c, dec) : `+${nMx(c, dec)}`) : nMx(c, dec);
  return s;
}
const num = (k: number | Rat): number => (typeof k === 'number' ? k : k.n / k.d);
/** ax+by=c */
export const eq2 = (a: number, b: number, x: number, y: number): string => `${expr(a, b)}=${nMx(a * x + b * y)}`;
/** 答えの組。0 は、ときどきだけ */
export const root2 = (t: Tools, lo: number = -4, hi: number = 6): [number, number] =>
  until(() => {
    const x = t.ri(lo, hi),
      y = t.ri(lo, hi);
    if ((x === 0 || y === 0) && !t.chance(0.25)) return null;
    /* x と y が同じ数だと、「とりちがえ」に気づけない */
    return x !== y ? [x, y] : null;
  });
/** 2つの式の係数の組が、答えの1つに決まる組か（0 の係数もさける） */
export const okPair = (a: number, b: number, p: number, q: number): boolean => a * q !== b * p && !!a && !!b && !!p && !!q;
/** 右辺が大きすぎない。2x−4y＝6 のように、ぜんぶの数が同じ数でわりきれる式もさける（先にわるほうが早いので、例題には向かない） */
export const mild = (s: string, m: number = 40): boolean => {
  const c = Math.abs(Number(s.split('=')[1].replace('−', '-')));
  const ks = [...s.split('=')[0].matchAll(/(\d*)[xy]/g)].map((q) => Number(q[1] || 1));
  return c <= m && ks.reduce(gcd, c) === 1;
};

/* ---- レベル1：加減法 ---- */

/** そのままたす・ひく。w は消す文字（0 が x、1 が y）、how は係数の符号 */
function direct(t: Tools): Vals {
  return until(() => {
    const how = t.pick(['plus', 'plus', 'minus', 'minus', 'neg'] as const),
      w = t.chance(0.35) ? 0 : 1;
    const k = t.ri(1, 5),
      u = t.nz(-4, 5),
      v = t.nz(-4, 5);
    const [k1, k2] = how === 'plus' ? t.shuffle([k, -k]) : how === 'minus' ? [k, k] : [-k, -k];
    /* 残る文字の係数が負どうし・たして 0 になる組はさける */
    if (u < 0 && v < 0) return null;
    const [a, b, p, q] = w ? [u, k1, v, k2] : [k1, u, k2, v];
    /* 先頭が負の式は、少しだけ。2つとも負だと、はじめに解く問題には重い */
    if ((a < 0 && p < 0) || ((a < 0 || p < 0) && !t.chance(0.25))) return null;
    if (!okPair(a, b, p, q) || Math.abs(a) + Math.abs(b) > 8 || Math.abs(p) + Math.abs(q) > 8) return null;
    const [x, y] = root2(t),
      e = eq2(a, b, x, y),
      f = eq2(p, q, x, y);
    return mild(e) && mild(f) && vals('sys', [e, f], ['add']);
  });
}
/** 一方だけ何倍かする */
function scaleOne(t: Tools): Vals {
  return until(() => {
    const w = t.chance(0.4) ? 0 : 1,
      k = t.pick([1, 1, 1, 2, 2, 3]),
      m = t.pick([2, 2, 3, 3, 4]);
    const s1 = t.chance(0.35) ? -1 : 1,
      s2 = t.chance(0.35) ? -1 : 1;
    const u = t.nz(-3, 5),
      v = t.nz(-3, 5);
    if (Math.abs(k * m) > 8) return null;
    let e = w ? [u, s1 * k] : [s1 * k, u],
      f = w ? [v, s2 * k * m] : [s2 * k * m, v];
    if (t.chance(0.5)) [e, f] = [f, e];
    const [a, b] = e,
      [p, q] = f;
    if (a < 0 || p < 0 || !okPair(a, b, p, q)) return null;
    /* もう一方の文字まで、そろってしまわない（「どちらを消す？」の答えが1つになるように） */
    const o = w ? [a, p] : [b, q];
    if (Math.abs(o[0]) === Math.abs(o[1]) || Math.abs(a) + Math.abs(b) > 9 || Math.abs(p) + Math.abs(q) > 9) return null;
    const [x, y] = root2(t),
      E = eq2(a, b, x, y),
      F = eq2(p, q, x, y);
    return mild(E) && mild(F) && vals('sys', [E, F], ['add']);
  });
}
/** 両方を何倍かする（2と5、3と4 など） */
function scaleBoth(t: Tools): Vals {
  return until(() => {
    const [m, n] = t.shuffle([...t.pick([[2, 3], [2, 3], [2, 5], [3, 4], [3, 5], [4, 6]] as const)]);
    const w = t.chance(0.5) ? 0 : 1;
    const s = t.chance(0.5) ? -1 : 1;
    const u = t.pick([2, 3, 3, 4, 5, 7]),
      v = t.pick([2, 3, 3, 4, 5, 7]);
    const [a, b, p, q] = w ? [u, m, v, s * n] : [m, u, n, s * v];
    if (!okPair(a, b, p, q)) return null;
    /* どちらの文字も、そのままではそろわない。1つ何倍かするだけでもそろわない */
    const bad = (i: number, j: number): boolean => Math.abs(i) % Math.abs(j) === 0 || Math.abs(j) % Math.abs(i) === 0;
    if (bad(a, p) || bad(b, q)) return null;
    const [x, y] = root2(t, -4, 5),
      E = eq2(a, b, x, y),
      F = eq2(p, q, x, y);
    return mild(E) && mild(F) && vals('sys', [E, F], ['add']);
  });
}

/* ---- レベル2：代入法と使い分け ---- */

/** y＝○x＋○ や x＝○y＋○ を、もう一方に入れる */
function plug(t: Tools): Vals {
  return until(() => {
    const xForm = t.chance(0.4),
      k = t.nz(-3, 4),
      [x, y] = root2(t);
    const m = xForm ? x - k * y : y - k * x;
    if (Math.abs(m) > 12) return null;
    /* 定数のない形（y＝2x）は、少しだけ */
    if (m === 0 && !t.chance(0.3)) return null;
    if (m === 0 && k === 1) return null;
    const a = t.pick([1, 2, 3, 4, 5]),
      b = t.nz(-3, 3);
    if (a + Math.abs(b) > 7) return null;
    const line = xForm ? `x=${expr(0, k, m)}` : `y=${expr(k, 0, m)}`,
      f = eq2(a, b, x, y);
    /* 代入したあと、文字が消えてしまわない */
    if ((xForm ? a * k + b : a + b * k) === 0 || !mild(f)) return null;
    /* 同じ問題でも、代入する式が①のときと②のときがある */
    return vals('sys', t.chance(0.6) ? [line, f] : [f, line], [t.chance(0.5) ? 'sub' : 'auto']);
  });
}
/** どちらも y＝… の形 */
function plugBoth(t: Tools): Vals {
  return until(() => {
    const [x, y] = root2(t),
      k = t.nz(-4, 5),
      l = t.nz(-4, 5);
    const m = y - k * x,
      n = y - l * x;
    if (k === l || Math.abs(m) > 14 || Math.abs(n) > 14 || (!m && !n)) return null;
    return vals('sys', [`y=${expr(k, 0, m)}`, `y=${expr(l, 0, n)}`], ['sub']);
  });
}
/** 2y＝4x−6 のように、まとめて入れられる形 */
function plugWhole(t: Tools): Vals {
  return until(() => {
    const [x, y] = root2(t),
      c = t.pick([2, 3, 3, 5]),
      k = t.nz(-4, 5),
      m = c * y - k * x;
    /* ぜんぶ c でわれる式は、y＝… にできてしまう */
    if (Math.abs(m) > 15 || (k % c === 0 && m % c === 0)) return null;
    const a = t.pick([1, 2, 3, 4, 5]),
      s = t.chance(0.5) ? 1 : -1;
    if (a + s * k === 0 || a + s * k < -5) return null;
    const f = eq2(a, s * c, x, y),
      line = `${coefMx(c, 'y')}=${expr(k, 0, m)}`;
    return mild(f) && vals('sys', t.chance(0.5) ? [line, f] : [f, line], [t.chance(0.6) ? 'sub' : 'auto']);
  });
}
/** 一方を x＝… か y＝… に変えてから代入する */
function rewrite(t: Tools): Vals {
  return until(() => {
    const [x, y] = root2(t),
      w = t.chance(0.6) ? 0 : 1,
      k = t.nz(-4, 4);
    const [a, b] = w ? [k, 1] : [1, k];
    const p = t.pick([2, 3, 4, 5]),
      q = t.nz(-4, 4);
    if (Math.abs(k) < 2 || Math.abs(q) < 2 || a < 0 || !okPair(a, b, p, q)) return null;
    const E = eq2(a, b, x, y),
      F = eq2(p, q, x, y);
    if (!mild(E, 20) || !mild(F, 30) || Math.abs(w ? p - q * k : q - p * k) > 12) return null;
    return vals('sys', t.chance(0.5) ? [E, F] : [F, E], ['sub']);
  });
}
/** どちらの解き方が合うかを、式の形から決める */
function choose(t: Tools): Vals {
  const v = t.chance(0.5) ? plug(t) : t.chance(0.5) ? direct(t) : scaleBoth(t);
  return { ...v, o: ['auto'] };
}
/** ax+by=c に整えてから解く */
function arrange(t: Tools): Vals {
  return until(() => {
    const [x, y] = root2(t);
    const a = t.pick([2, 3, 4, 5]),
      b = t.nz(-4, 4),
      p = t.pick([1, 2, 3, 4]),
      q = t.nz(-4, 4);
    if (!okPair(a, b, p, q)) return null;
    const c = a * x + b * y;
    if (Math.abs(c) > 25) return null;
    /* ①のくずし方：文字を右辺へうつす・両辺に文字・数を左辺へ・文字の順番を逆に */
    const form = t.pick(['side', 'both', 'left', 'order'] as const);
    let E: string;
    if (form === 'side') E = `${expr(a, 0)}=${expr(0, -b, c)}`;
    else if (form === 'left') E = `${expr(a, b, -c)}=0`;
    else if (form === 'order') E = `${coefMx(b, 'y')}${coefMx(a, 'x', false)}=${nMx(c)}`;
    else {
      const r = t.pick([1, 2]),
        s = t.pick([1, -1, 2]);
      if (b + s === 0 || Math.abs(a + r) > 6) return null;
      E = `${expr(a + r, b + s)}=${expr(r, s, c)}`;
    }
    if (c === 0 && form !== 'both') return null;
    const F = eq2(p, q, x, y);
    if (!mild(F, 30)) return null;
    return vals('sys', t.chance(0.65) ? [E, F] : [F, E], ['add']);
  });
}

/* ---- レベル3：かっこ・分数・小数 ---- */

/** かっこのある式を1つ */
function parenEq(t: Tools, x: number, y: number): string {
  return until(() => {
    const k = t.pick([2, 3, 4, -2, -3]),
      form = t.pick(['num', 'both', 'two'] as const);
    if (form === 'num') {
      /* 3(x−2)+2y=… */
      const m = t.nz(-5, 5),
        b = t.nz(-4, 5),
        c = k * (x + m) + b * y;
      const lead = k > 0;
      const s = lead ? `${k}(x${m < 0 ? m : `+${m}`})${coefMx(b, 'y', false)}` : `${coefMx(Math.abs(b), 'y')}${k}(x${m < 0 ? m : `+${m}`})`;
      return Math.abs(lead ? c : k * (x + m) + Math.abs(b) * y) <= 30 && `${s}=${nMx(lead ? c : k * (x + m) + Math.abs(b) * y)}`;
    }
    if (form === 'both') {
      /* 2(x+y)−y=… */
      const s = t.pick([1, -1]),
        a = t.pick([1, 3, 5]),
        c = a * x + k * (x + s * y);
      if (a + k === 0) return null;
      return Math.abs(c) <= 30 && `${coefMx(a, 'x')}${k > 0 ? `+${k}` : k}(x${s < 0 ? '-' : '+'}y)=${nMx(c)}`;
    }
    /* 4x−(y−3)=… の形 */
    const m = t.nz(-6, 6),
      a = t.pick([2, 3, 4]),
      c = a * x - (y + m);
    return Math.abs(c) <= 30 && `${coefMx(a, 'x')}-(y${m < 0 ? m : `+${m}`})=${nMx(c)}`;
  });
}
/** 分数の式を1つ（右辺も整数か分数） */
function fracEq(t: Tools, x: number, y: number): string {
  return until(() => {
    if (t.chance(0.6)) {
      /* x/2+y/3=… */
      const p = t.pick([2, 3, 4, 5, 6]),
        q = t.pick([2, 3, 4, 5, 6]);
      if (p === q) return null;
      const n = t.pick([1, 1, 2, 3]),
        m = t.pick([1, 1, 2, 3]) * (t.chance(0.35) ? -1 : 1);
      if (gcd(n, p) !== 1 || gcd(Math.abs(m), q) !== 1) return null;
      const c = qadd(Q(n * x, p), Q(m * y, q));
      const l = (p * q) / gcd(p, q);
      if (l > 12 || l % c.d !== 0 || Math.abs(c.n / c.d) > 12 || c.d > 6 || (c.d !== 1 && !t.chance(0.4))) return null;
      const f = (k: number, d: number, v: string, lead: boolean): string => `${k < 0 ? '-' : lead ? '' : '+'}[${Math.abs(k) === 1 ? '' : Math.abs(k)}${v}/${d}]`;
      return `${f(n, p, 'x', true)}${f(m, q, 'y', false)}=${nMx(c)}`;
    }
    /* 分子に項が2つ：(x+y)/2−(x−y)/3 のほか、x−(y−1)/2=… */
    if (t.chance(0.5)) {
      const p = t.pick([2, 3, 4]),
        q = t.pick([2, 3, 4, 6]),
        s = t.pick([1, -1]),
        u = t.nz(-3, 3);
      if (p === q) return null;
      const c = qadd(Q(x + s * y, p), Q(y + u, q));
      return c.d === 1 && Math.abs(c.n) <= 9 && `[x${s < 0 ? '-' : '+'}y/${p}]+[y${u < 0 ? u : `+${u}`}/${q}]=${nMx(c)}`;
    }
    const p = t.pick([2, 3, 4, 5]),
      u = t.nz(-5, 5),
      a = t.pick([1, 1, 2]),
      c = qsub(Q(a * x), Q(y + u, p));
    return c.d === 1 && Math.abs(c.n) <= 12 && `${coefMx(a, 'x')}-[y${u < 0 ? u : `+${u}`}/${p}]=${nMx(c)}`;
  });
}
/** 小数の式を1つ。k は 10 か 100 */
function decEq(t: Tools, x: number, y: number, k: number): string {
  return until(() => {
    const a = t.ri(1, k === 10 ? 9 : 12),
      b = t.nz(k === 10 ? -9 : -12, k === 10 ? 9 : 12);
    const c = a * x + b * y;
    if (a % 10 === 0 || b % 10 === 0 || Math.abs(c) > (k === 10 ? 60 : 120) || gcd(gcd(a, Math.abs(b)), Math.abs(c)) > 1) return null;
    /* 右辺は、整数の問題も作る（10倍し忘れやすい） */
    if (c % k !== 0 && t.chance(0.35)) return null;
    return `${expr(Q(a, k), Q(b, k), 0, ['x', 'y'], true)}=${nMx(Q(c, k), true)}`;
  });
}
const plainEq = (t: Tools, x: number, y: number): string =>
  until(() => {
    const a = t.pick([1, 1, 2, 3]),
      b = t.nz(-3, 3),
      s = eq2(a, b, x, y);
    return mild(s, 25) && s;
  });
/** 答えが1組に決まり、整えたあとの係数が大きすぎない */
function good(e1: string, e2: string): boolean {
  const S = new Simul(e1, e2);
  return S.kind === 'one' && S.std.every((s) => s.slice(0, 2).every((q) => q.n !== 0));
}

/** 整えてから解く。hard なら、2つの式の両方を整える */
function tidyUp(t: Tools, hard: boolean = false): Vals {
  return until(() => {
    const [x, y] = root2(t, -5, 8);
    const r = t.rng();
    let e: string, f: string;
    if (hard) {
      const [g, h] = t.sample([parenEq, fracEq, (q: Tools, u: number, w: number): string => decEq(q, u, w, 10), fracEq], 2);
      e = g(t, x, y);
      f = h(t, x, y);
    } else if (r < 0.3) {
      e = parenEq(t, x, y);
      f = t.chance(0.4) ? parenEq(t, x, y) : plainEq(t, x, y);
    } else if (r < 0.62) {
      e = fracEq(t, x, y);
      f = t.chance(0.2) ? fracEq(t, x, y) : plainEq(t, x, y);
    } else if (r < 0.85) {
      e = decEq(t, x, y, t.chance(0.65) ? 10 : 100);
      f = plainEq(t, x, y);
    } else {
      e = t.chance(0.5) ? fracEq(t, x, y) : decEq(t, x, y, 10);
      f = parenEq(t, x, y);
    }
    if (t.chance(0.35)) [e, f] = [f, e];
    return good(e, f) && vals('sys', [e, f], [t.chance(0.75) ? 'add' : 'auto']);
  });
}

/* ---- レベル4：いろいろな連立 ---- */

/** 解がない・解が無数にある */
function special(t: Tools): Vals {
  return until(() => {
    const a = t.pick([1, 2, 3]),
      b = t.nz(-3, 3),
      k = t.pick([2, 2, 3, -2]),
      c = t.nz(-6, 8);
    if (gcd(gcd(a, Math.abs(b)), Math.abs(c)) > 1) return null;
    const many = t.chance(0.45),
      d = many ? c * k : c * k + t.nz(-4, 4);
    if (Math.abs(d) > 24 || Math.abs(b * k) > 8) return null;
    let E = `${expr(a, b)}=${nMx(c)}`;
    const F = `${expr(a * k, b * k)}=${nMx(d)}`;
    /* 見た目では気づきにくい形も */
    if (b === 1 && t.chance(0.5)) E = `y=${expr(-a, 0, c)}`;
    const p = t.chance(0.5) ? [E, F] : [F, E];
    return vals('sys', p, [E.startsWith('y') ? 'sub' : 'add']);
  });
}

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const SYS = { direct, scaleOne, scaleBoth, plug, plugBoth, plugWhole, rewrite, choose, arrange, tidyUp, hard: (t: Tools): Vals => tidyUp(t, true), special };
