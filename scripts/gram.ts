/* 式を打つ単元に、でたらめに組み立てた式を大量に入れて、答えを別の計算で確かめる道具。
 *
 *   node scripts/gram.ts                 式を打つ型のある単元ぜんぶ
 *   node scripts/gram.ts signed -n 3000  単元と数をえらぶ　　-s 名前  ちがう式にする　　--why  断った文も見せる
 *
 * fuzz.ts は、例の式を少しだけ変える。こちらは、かっこ・分数・累乗・√ を何重にも組み合わせた式を、きまりに合わせてゼロから作る。
 * 見つけるもの：
 *   落ちた      UserError いがいの例外
 *   まちがい    答えの値が、もとの式の値とちがう（ここにある小さな計算機で、文字に数を入れてくらべる。src の計算は使わない）
 *   くずれた    共通の約束（lint）を守れていない
 *
 * tests/gram.test.ts が、数をへらして毎回ためしている。 */
import { UserError } from '../src/core/step.ts';
import { encodeVals } from '../src/kit/codec.ts';
import { lintVals } from '../src/kit/lint.ts';
import { makeTools, seeded } from '../src/kit/rng.ts';
import type { Theme } from '../src/kit/theme.ts';
import { vals } from '../src/kit/vals.ts';

/* ---- 小さな計算機（数だけで計算する。± は s で えらぶ） ---- */
type Env = Record<string, number>;
/** 記法から、色や印を取る */
const strip = (s: string): string => {
  let t = s.replace(/"[^"]*"|'[^']*'/g, '').replace(/[  ⁠\s]/g, '');
  for (let i = 0; i < 30; i++) {
    const n = t.replace(/(?:#[a-z]|&[a-z](?:@[\w-]+)?|@[\w-]+)\{((?:[^{}]|\\\{|\\\}|\^\{[^{}]*\}|√\{[^{}]*\})*)\}/g, '$1');
    if (n === t) break;
    t = n;
  }
  return t.replace(/\\\{/g, '(').replace(/\\\}/g, ')').replace(/−/g, '-').replace(/\$/g, '');
};
export function calc(src: string, env: Env, pm: 1 | -1 = 1): number {
  const s = strip(src);
  let i = 0;
  const bad = (): never => {
    throw new Error(`計算機が読めない：${s}（${i}文字目）`);
  };
  const sum = (): number => {
    let v = 0,
      first = true;
    while (i < s.length && !')]}/|'.includes(s[i])) {
      let sg = 1;
      if (s[i] === '+') i++;
      else if (s[i] === '-') {
        sg = -1;
        i++;
      } else if (s[i] === '±') {
        sg = pm;
        i++;
      } else if (!first) return bad();
      v += sg * prod();
      first = false;
    }
    return v;
  };
  const prod = (): number => {
    let v = unary();
    while (s[i] === '×' || s[i] === '÷') {
      const op = s[i++],
        w = unary();
      v = op === '×' ? v * w : v / w;
    }
    return v;
  };
  const unary = (): number => {
    if (s[i] === '-') {
      i++;
      return -unary();
    }
    if (s[i] === '+') {
      i++;
      return unary();
    }
    return group();
  };
  /** × を書かないかけ算（3xy や 2(x+1)）は、÷ より強くつながる */
  const group = (): number => {
    let v = pow();
    while (i < s.length && /[0-9a-zA-Zπ([√]/.test(s[i])) v *= pow();
    return v;
  };
  const pow = (): number => {
    let v = atom();
    while (s[i] === '^') {
      i++;
      let e = '';
      if (s[i] === '{') {
        i++;
        while (s[i] !== '}') e += s[i++];
        i++;
      } else e = s[i++];
      v **= Number(e);
    }
    return v;
  };
  const atom = (): number => {
    const c = s[i];
    if (/[0-9.]/.test(c)) {
      let t = '';
      while (i < s.length && /[0-9.]/.test(s[i])) t += s[i++];
      return Number(t);
    }
    if (c === '(') {
      i++;
      const v = sum();
      if (s[i++] !== ')') return bad();
      return v;
    }
    if (c === '[') {
      i++;
      const a = sum();
      if (s[i++] !== '/') return bad();
      const b = sum();
      if (s[i++] !== ']') return bad();
      return a / b;
    }
    if (c === '√') {
      i++;
      if (s[i] === '{') {
        i++;
        const v = sum();
        if (s[i++] !== '}') return bad();
        return Math.sqrt(v);
      }
      return Math.sqrt(Number(s[i++]));
    }
    if (c === 'π') {
      i++;
      return Math.PI;
    }
    if (/[a-zA-Z]/.test(c ?? '')) {
      i++;
      const v = env[c];
      return v === undefined ? bad() : v;
    }
    return bad();
  };
  const v = sum();
  return i < s.length ? bad() : v;
}
const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));

/* ---- 式を作る ---- */
type R = ReturnType<typeof makeTools>;
const num = (t: R, o: { frac?: number; dec?: number; max?: number } = {}): string => {
  if (t.chance(o.frac ?? 0)) return `[${t.ri(1, 9)}/${t.ri(2, 9)}]`;
  if (t.chance(o.dec ?? 0)) return `${t.ri(0, 9)}.${t.ri(1, 9)}`;
  return String(t.ri(1, o.max ?? 12));
};
/** 数だけの式。d は、かっこを重ねてよい数 */
function numExpr(t: R, d: number): string {
  const n = t.ri(1, d > 1 ? 3 : 2) + (d === 0 ? 1 : 0);
  let s = '';
  for (let i = 0; i < n; i++) {
    const sg = i ? t.pick(['+', '-']) : t.chance(0.25) ? '-' : '';
    s += sg + numTerm(t, d);
  }
  return s;
}
function numTerm(t: R, d: number): string {
  const n = t.pick([1, 1, 2, 2, 3]);
  return Array.from({ length: n }, (_, i) => (i ? t.pick(['×', '×', '÷']) : '') + numAtom(t, d)).join('');
}
function numAtom(t: R, d: number): string {
  const r = t.ri(1, 10);
  if (d > 0 && r <= 3) return `(${numExpr(t, d - 1)})${t.chance(0.2) ? '^{2}' : ''}`;
  if (r <= 6) return `(${t.pick(['-', '-', '-', '+'])}${num(t, { frac: 0.2, dec: 0.08 })})${t.chance(0.25) ? `^{${t.pick([2, 2, 3])}}` : ''}`;
  return num(t, { frac: 0.2, dec: 0.08 }) + (t.chance(0.12) ? '^{2}' : '');
}
/** 文字の式。vs は使う文字、deg は 2 なら2乗もまぜる */
function letTerm(t: R, vs: readonly string[], deg: number): string {
  const c = t.chance(0.35) ? '' : num(t, { frac: 0.12, dec: 0.05, max: 9 });
  if (c && t.chance(0.25)) return c;
  const v = t.pick(vs);
  return `${c}${v}${deg > 1 && t.chance(0.3) ? '^{2}' : ''}${vs.length > 1 && deg > 1 && t.chance(0.25) ? vs[(vs.indexOf(v) + 1) % vs.length] : ''}`;
}
function letSum(t: R, vs: readonly string[], n: number, deg: number = 1): string {
  return Array.from({ length: n }, (_, i) => (i ? t.pick(['+', '-']) : t.chance(0.2) ? '-' : '') + letTerm(t, vs, deg)).join('');
}
/** 一次式・多項式の計算：k(…)±k(…)、[…/n]±[…/n]、(…)÷n など */
function linExpr(t: R, vs: readonly string[], d: number, deg: number = 1): string {
  const n = t.ri(1, 3);
  let s = '';
  for (let i = 0; i < n; i++) {
    const sg = i ? t.pick(['+', '-']) : t.chance(0.2) ? '-' : '',
      k = t.ri(1, 10),
      inn = letSum(t, vs, t.ri(2, 3), deg);
    if (k <= 4) s += `${sg}${t.chance(0.2) ? '' : num(t, { frac: 0.15, dec: 0.05, max: 9 })}(${inn}${d > 0 && t.chance(0.2) ? `${t.pick(['+', '-'])}${t.chance(0.5) ? t.ri(2, 5) : ''}(${letSum(t, vs, 2, deg)})` : ''})`;
    else if (k <= 6) s += `${sg}[${inn}/${t.ri(2, 9)}]`;
    else if (k === 7) s += `${sg}(${inn})${t.pick(['÷', '×'])}${t.chance(0.3) ? `(-${t.ri(2, 6)})` : t.ri(2, 6)}`;
    else s += `${sg}${letTerm(t, vs, deg)}`;
  }
  return s;
}
/** 展開する式 */
function prodExpr(t: R, vs: readonly string[]): string {
  /* かっこの中には、同じ文字の項を2つ入れない（先にまとめる式は、展開の問題ではないので断っている） */
  const bin = (): string =>
      t
        .shuffle([...vs, ''])
        .slice(0, t.pick([2, 2, 2, 3]))
        .map((v, i) => `${i ? t.pick(['+', '-']) : t.chance(0.12) ? '-' : ''}${v && t.chance(0.5) ? '' : num(t, { frac: 0.05, dec: 0.02, max: 9 })}${v}`)
        .join(''),
    one = (): string => {
      const k = t.ri(1, 10);
      if (k <= 4) return `(${bin()})(${bin()})`;
      if (k <= 6) return `(${bin()})^{2}`;
      if (k <= 8) return `${num(t, { max: 5 })}${t.pick([...vs, ''])}(${bin()})`;
      if (k === 9) {
        const [a, b] = [letTerm(t, vs, 1), String(t.ri(1, 9))];
        return `(${a}+${b})(${a}-${b})`;
      }
      return letTerm(t, vs, 2);
    };
  return Array.from({ length: t.ri(1, 2) }, (_, i) => (i ? t.pick(['+', '-']) : '') + one()).join('');
}
/** √ の式 */
function rootAtom(t: R): string {
  const k = t.ri(1, 12);
  if (k <= 5) return `√{${t.pick([2, 3, 5, 6, 7, 8, 10, 12, 18, 20, 24, 27, 28, 32, 45, 48, 50, 54, 72, 75])}}`;
  if (k <= 8) return `${t.ri(2, 6)}√{${t.pick([2, 3, 5, 6, 7])}}`;
  if (k === 9) return `[${t.ri(1, 9)}/√{${t.pick([2, 3, 5, 6, 7, 8, 12])}}]`;
  if (k === 10) return `[√{${t.pick([2, 3, 5, 6])}}/${t.ri(2, 6)}]`;
  return String(t.ri(1, 9));
}
function rootExpr(t: R, d: number): string {
  const n = t.ri(1, 3);
  let s = '';
  for (let i = 0; i < n; i++) {
    const sg = i ? t.pick(['+', '-']) : t.chance(0.12) ? '-' : '',
      k = t.ri(1, 10);
    const inn = (): string => `${rootAtom(t)}${t.pick(['+', '-'])}${rootAtom(t)}`;
    if (d > 0 && k <= 2) s += `${sg}(${inn()})(${inn()})`;
    else if (d > 0 && k === 3) s += `${sg}(${inn()})^{2}`;
    else if (d > 0 && k === 4) s += `${sg}${rootAtom(t).replace(/^(\d+)$/, '√{$1}')}(${inn()})`;
    else if (k <= 7) s += `${sg}${rootAtom(t)}${t.pick(['×', '÷'])}${rootAtom(t)}`;
    else s += sg + rootAtom(t);
  }
  return s;
}

/* ---- 単元ごとの、入れ方と確かめ方 ---- */
interface Src {
  k: string;
  f: string[];
  o?: string[];
}
const put = (k: string, f: string[], o: string[] = []): Src => ({ k, f, o });
interface Job {
  make: (t: R) => Src;
  /** 合っていないわけ。合っていれば null */
  check: (v: string[], ans: string, t: R, o: readonly string[]) => string | null;
}
const envOf = (t: R): Env => Object.fromEntries('abcdefghijklmnopqrstuvwxyzABS'.split('').map((c) => [c, t.ri(-40, 40) / 7 + 0.0137]));
/** 答えの中の $…$ */
const maths = (a: string): string[] => [...a.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
const same: Job['check'] = (f, ans, t) => {
  /* 「（〜 でもよい）」は、べつの書き方。どちらも、もとの式と同じ値のはず。長い答えは、いくつかの $…$ に分けて書いてある */
  const list = [maths(ans.replace(/（[^）]*でもよい）/g, '')).join(''), ...[...ans.matchAll(/（([^）]*)でもよい）/g)].map((m) => maths(m[1]).join(''))];
  if (!list[0]) return '答えに式が無い';
  for (let i = 0; i < 3; i++) {
    const e = envOf(t),
      a = calc(f[0], e);
    if (!Number.isFinite(a)) return null;
    for (const m of list) {
      const b = calc(m.split('=').pop()!, e);
      if (!near(a, b)) return `もとの式は ${a.toFixed(5)}、答えは ${b.toFixed(5)}`;
    }
  }
  return null;
};
/** 「x＝…」がならんだ答えから、文字ごとの値を取り出す（± は2つに） */
const rootsOf = (ans: string, x: string): number[] =>
  maths(ans).flatMap((m) => {
    const p = strip(m);
    if (!p.startsWith(`${x}=`)) return [];
    const body = p.slice(2);
    return (body.includes('±') ? [1, -1] : [1]).map((s) => calc(body, {}, s as 1 | -1));
  });
const poly2 = (l: string, r: string): [number, number, number] => {
  const f = (x: number): number => calc(l, { x }) - calc(r, { x });
  const c = f(0),
    p = f(1),
    m = f(-1);
  return [(p + m) / 2 - c, (p - m) / 2, c];
};
const V2 = ['x', 'y'],
  AB = ['a', 'b'];
const JOBS: Record<string, Job[]> = {
  signed: [{ make: (t) => put('calc', [numExpr(t, t.ri(0, 2))]), check: same }],
  expression: [{ make: (t) => put('calc', [linExpr(t, [t.pick(['x', 'x', 'a'])], 1)]), check: same }],
  poly: [
    { make: (t) => put('calc', [linExpr(t, t.pick([V2, AB, ['x']]), 1, t.chance(0.3) ? 2 : 1)]), check: same },
    {
      make: (t) => {
        const mono = (): string => {
          const c = t.chance(0.3) ? '' : num(t, { frac: 0.2, max: 12 }),
            b = `${c}${t.pick(['x', 'y', 'xy', 'x^{2}', 'x^{2}y', 'xy^{2}', 'x^{3}'])}`;
          return t.chance(0.35) ? `(${t.chance(0.7) ? '-' : ''}${b})${t.chance(0.4) ? `^{${t.pick([2, 2, 3])}}` : ''}` : b;
        };
        return put('mono', [Array.from({ length: t.ri(2, 3) }, (_, i) => (i ? t.pick(['×', '÷']) : '') + mono()).join('')]);
      },
      check: same,
    },
  ],
  expand: [{ make: (t) => put('ex', [prodExpr(t, t.pick([['x'], ['x'], V2, AB]))], [t.pick(['auto', 'auto', 'each'])]), check: same }],
  factor: [
    {
      make: (t) => {
        /* 因数分解できる形から、展開した式を作って打つ */
        const v = t.pick([['x', ''], ['x', ''], ['x', 'y'], ['a', 'b']] as const),
          [p, q, k] = [t.ri(-9, 9), t.ri(-9, 9), t.pick([1, 1, 1, 2, 3, -1, -2])],
          y = v[1];
        const tm = (c: number, s: string, first = false): string => (c === 0 ? '' : `${c < 0 ? '-' : first ? '' : '+'}${Math.abs(c) === 1 && s ? '' : Math.abs(c)}${s}`);
        const g = t.pick(['', '', '', v[0]]);
        const pw = (s: string, n: number): string => (n === 0 ? '' : n === 1 ? s : `${s}^{${n}}`);
        const u = g ? 1 : 0;
        const src = `${tm(k, pw(v[0], 2 + u), true)}${tm(k * (p + q), `${pw(v[0], 1 + u)}${y}`)}${tm(k * p * q, `${pw(v[0], u)}${pw(y, y ? 2 : 0)}`)}`;
        return put('fac', [src]);
      },
      check: same,
    },
    { make: (t) => put('fac', [prodExpr(t, t.pick([['x'], V2]))]), check: same },
  ],
  rootcalc: [{ make: (t) => put('calc', [rootExpr(t, 1)]), check: same }],
  quadratic: [
    {
      make: (t) => {
        const side = (): string => t.pick([() => letSum(t, ['x'], t.ri(1, 3), 2), () => prodExpr(t, ['x']), () => String(t.ri(-9, 9)), () => '0'])();
        return put('eq', [prodExpr(t, ['x']), side()], [t.pick(['auto', 'auto', 'factor', 'formula', 'square', 'root'])]);
      },
      check: (f, ans) => {
        const [a, b, c] = poly2(f[0], f[1]),
          xs = rootsOf(ans, 'x').sort((p, q) => p - q);
        const zero = (v: number): boolean => Math.abs(v) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b), Math.abs(c));
        const D = b * b - 4 * a * c;
        const want = zero(a) ? (zero(b) ? null : [-c / b]) : zero(D) ? [-b / (2 * a)] : D < 0 ? [] : [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)].sort((p, q) => p - q);
        if (!want) return xs.length ? `x が決まらない式なのに、解が ${xs.length}つ出た` : null;
        return want.length === xs.length && want.every((w, i) => Math.abs(w - xs[i]) < 1e-6 * Math.max(1, Math.abs(w))) ? null : `正しい解は ${want.map((w) => w.toFixed(4)).join('、') || 'なし'}`;
      },
    },
  ],
  simul: [
    {
      make: (t) => {
        const eq = (): string => {
          const k = t.ri(1, 6);
          if (k === 1) return `${t.pick(V2)}=${letSum(t, [t.pick(V2)], 2)}`;
          if (k <= 3) return `${linExpr(t, V2, 0)}=${t.ri(-20, 20)}`;
          return `${t.pick(['', '2', '3', '4', '5'])}x${t.pick(['+', '-'])}${t.pick(['', '2', '3', '4', '5', '7'])}y=${t.ri(-20, 20)}`;
        };
        return put('sys', [eq(), eq()], [t.pick(['auto', 'auto', 'add', 'sub'])]);
      },
      check: (f, ans) => {
        const lin = (e: string): [number, number, number] => {
          const [l, r] = e.split('='),
            g = (x: number, y: number): number => calc(l, { x, y }) - calc(r, { x, y });
          const c = g(0, 0);
          return [g(1, 0) - c, g(0, 1) - c, -c];
        };
        const [a, b, c] = lin(f[0]),
          [p, q, r] = lin(f[1]),
          D = a * q - b * p;
        const x = rootsOf(ans, 'x'),
          y = rootsOf(ans, 'y');
        if (Math.abs(D) < 1e-9) return x.length || y.length ? '1つに決まらない組なのに、解が出た' : null;
        const X = (c * q - b * r) / D,
          Y = (a * r - c * p) / D;
        return x.length === 1 && y.length === 1 && near(x[0], X) && near(y[0], Y) ? null : `正しい解は x=${X.toFixed(4)}、y=${Y.toFixed(4)}`;
      },
    },
  ],
};

/* ほかの型：代入・2つの式・わり算・等式の変形など */
const two = (t: R, vs: readonly string[]): string[] => [letSum(t, vs, t.ri(1, 3)), letSum(t, vs, t.ri(1, 3))];
const small = (t: R): string => (t.chance(0.15) ? `${t.chance(0.5) ? '-' : ''}[${t.ri(1, 5)}/${t.ri(2, 6)}]` : String(t.ri(-9, 9)));
/** 文字に入れる値を、ぶんどりではなく、欄から読む */
const valueAt =
  (names: readonly string[]): Job['check'] =>
  (f, ans) => {
    const e = Object.fromEntries(names.map((n, i) => [n, calc(f[i], {})])),
      src = f[names.length];
    /* 2つの文字が、式に出てきた順で決まる型（letters の val2）もある */
    const a = calc(src, e),
      b = calc(maths(ans)[0].split('=').pop()!, {});
    return !Number.isFinite(a) || near(a, b) ? null : `正しい値は ${a.toFixed(5)}、答えは ${b.toFixed(5)}`;
  };
/** A と B からできる式の値と、答えの式の値をくらべる */
const mix =
  (want: (a: number, b: number, f: readonly string[], o: readonly string[]) => number): Job['check'] =>
  (f, ans, t, o) => {
    for (let i = 0; i < 3; i++) {
      const e = envOf(t),
        w = want(calc(f[0], e), calc(f[1], e), f, o),
        b = calc(maths(ans)[0].split('=').pop()!, e);
      if (Number.isFinite(w) && !near(w, b)) return `正しい値は ${w.toFixed(5)}、答えは ${b.toFixed(5)}`;
    }
    return null;
  };
const pair = (x: readonly number[], y: readonly number[], X: number, Y: number): string | null =>
  x.length === 1 && y.length === 1 && near(x[0], X) && near(y[0], Y) ? null : `正しい解は x=${X.toFixed(4)}、y=${Y.toFixed(4)}`;
/** 2つの一次式 = 0 の解。1つに決まらなければ null */
const solve2 = (g: (x: number, y: number) => number, h: (x: number, y: number) => number): [number, number] | null => {
  const [c, r] = [g(0, 0), h(0, 0)],
    [a, b, p, q] = [g(1, 0) - c, g(0, 1) - c, h(1, 0) - r, h(0, 1) - r],
    D = a * q - b * p;
  return Math.abs(D) < 1e-9 ? null : [(b * r - c * q) / D, (c * p - a * r) / D];
};
const side = (e: string): ((x: number, y: number) => number) => {
  const [l, r] = e.split('=');
  return (x, y) => calc(l, { x, y }) - calc(r, { x, y });
};
const lineOf = (t: R): string => {
  const k = t.ri(1, 5);
  if (k <= 3) return `y=${t.pick(['', '-', '2', '-2', '3', '-3', '[1/2]', '-[2/3]', '4'])}x${t.pick(['+', '-'])}${t.ri(1, 9)}`;
  if (k === 4) return `${t.pick(['', '2', '3', '4'])}x${t.pick(['+', '-'])}${t.pick(['', '2', '3', '5'])}y=${t.ri(-12, 12)}`;
  return `${t.pick(['', '2', '3'])}x${t.pick(['+', '-'])}${t.pick(['', '2', '3'])}y${t.pick(['+', '-'])}${t.ri(1, 9)}=0`;
};
const more = (id: string, js: Job[]): void => {
  JOBS[id] = [...(JOBS[id] ?? []), ...js];
};
more('letters', [
  {
    make: (t) => {
      const at = (): string => t.pick([() => t.pick(['a', 'b', 'x', 'y']), () => t.pick(['a', 'x']), () => String(t.ri(1, 9)), () => `(-${t.ri(1, 9)})`, () => `(${t.pick(['a', 'x'])}${t.pick(['+', '-'])}${t.pick(['b', 'y', '3'])})`])();
      const one = (): string => Array.from({ length: t.ri(1, 4) }, (_, i) => (i ? t.pick(['×', '×', '÷']) : '') + at()).join('');
      return put('write', [Array.from({ length: t.ri(1, 2) }, (_, i) => (i ? t.pick(['+', '-']) : '') + one()).join('')]);
    },
    check: same,
  },
  { make: (t) => put('back', [t.pick([() => letSum(t, AB, t.ri(1, 3), 2), () => `[${letSum(t, V2, 2)}/${t.ri(2, 7)}]`, () => `${t.ri(2, 9)}(${letSum(t, V2, 2)})`])()]), check: same },
  { make: (t) => put('val1', [small(t), t.pick([() => letSum(t, ['x'], t.ri(1, 3), 2), () => `[${t.ri(1, 24)}/x]${t.pick(['+', '-'])}${t.ri(1, 9)}`, () => linExpr(t, ['x'], 0)])()]), check: valueAt(['x']) },
  { make: (t) => put('val2', [small(t), small(t), `${letTerm(t, ['x'], 2)}${t.pick(['+', '-'])}${t.pick([() => letTerm(t, ['y'], 2), () => `${t.ri(2, 5)}y`])()}`]), check: (f, a, t, o) => (f[2].includes('x') && f[2].includes('y') ? valueAt(['x', 'y'])(f, a, t, o) : null) },
]);
more('expression', [
  { make: (t) => put('two', two(t, ['x']), [t.pick(['add', 'sub', 'rsub']), t.pick(['row', 'col'])]), check: mix((a, b, _f, o) => (o[0] === 'add' ? a + b : o[0] === 'sub' ? a - b : b - a)) },
  { make: (t) => put('ab', [...two(t, ['x']), String(t.ri(1, 9)), String(t.ri(1, 9))], [t.pick(['add', 'sub'])]), check: mix((a, b, f, o) => Number(f[2]) * a + (o[0] === 'add' ? 1 : -1) * Number(f[3]) * b) },
  /* A＋□＝C なら □＝C−A、A−□＝C なら □＝A−C。欄の順は「□ の右の式・答えの式」なので、□＋A＝C・□−A＝C */
  { make: (t) => put('back', two(t, ['x']), [t.pick(['add', 'sub'])]), check: mix((a, c, _f, o) => (o[0] === 'add' ? c - a : c + a)) },
]);
more('poly', [
  { make: (t) => put('two', two(t, V2), [t.pick(['add', 'sub', 'rsub']), t.pick(['row', 'col'])]), check: mix((a, b, _f, o) => (o[0] === 'add' ? a + b : o[0] === 'sub' ? a - b : b - a)) },
  { make: (t) => put('ab', [...two(t, V2), String(t.ri(1, 9)), String(t.ri(1, 9))], [t.pick(['add', 'sub'])]), check: mix((a, b, f, o) => Number(f[2]) * a + (o[0] === 'add' ? 1 : -1) * Number(f[3]) * b) },
  /* A＋（ ）＝C なら C−A、A−（ ）＝C なら A−C */
  { make: (t) => put('hole', two(t, V2), [t.pick(['add', 'sub'])]), check: mix((a, c, _f, o) => (o[0] === 'add' ? c - a : a - c)) },
  { make: (t) => put('val2', [small(t), small(t), t.pick([() => linExpr(t, V2, 0), () => letSum(t, V2, 2, 2), () => `${t.ri(2, 12)}x^{2}y÷${t.pick(['2x', '(-4x)', '3y', '(-xy)'])}`])()]), check: valueAt(V2) },
  { make: (t) => put('valab', [small(t), small(t), t.pick([() => linExpr(t, AB, 0), () => letSum(t, AB, 2, 2)])()]), check: valueAt(AB) },
]);
more('ratio', [
  {
    make: (t) => {
      const q = (): string => (t.chance(0.15) ? `[${t.ri(1, 9)}/${t.ri(2, 9)}]` : t.chance(0.15) ? `${t.ri(0, 5)}.${t.ri(1, 9)}` : String(t.ri(1, 20))),
        f = [q(), q(), q(), q()],
        i = t.ri(0, 3);
      f[i] = t.pick(['x', 'x', '(x+2)', '(x-3)', '2x', '(2x+1)']).replace(/^\((.*)\)$/, '$1');
      if (t.chance(0.12)) f[(i + 2) % 4] = t.pick(['x', 'x-1', '3x']);
      return put('eq', f);
    },
    check: (f, ans) => {
      const g = (x: number): number => calc(f[0], { x }) * calc(f[3], { x }) - calc(f[1], { x }) * calc(f[2], { x });
      const c = g(0),
        a = (g(1) - g(-1)) / 2,
        d = (g(1) + g(-1)) / 2 - c,
        xs = rootsOf(ans, 'x');
      if (Math.abs(d) > 1e-9) return null;
      /* 比のうしろの数が 0 になる x は、答えにしない（8：x＝7：x の x＝0 など。比の値が決まらない） */
      const x = -c / a,
        want = Math.abs(a) > 1e-9 && [f[1], f[3]].every((e) => Math.abs(calc(e, { x })) > 1e-9) ? [x] : [];
      return xs.length === want.length && want.every((w) => near(xs[0], w)) ? null : `正しい解は ${want.map((w) => w.toFixed(5)).join('') || 'なし'}`;
    },
  },
]);
more('rearrange', [
  {
    make: (t) => {
      const [p, q] = t.pick([['x', 'y'], ['a', 'b'], ['x', 'y']] as const),
        tm = (v: string): string => `${t.pick(['', '', '2', '3', '4', '5'])}${v}`;
      const l = t.pick([() => `${tm(p)}${t.pick(['+', '-'])}${tm(q)}=${t.ri(1, 20)}`, () => `${t.ri(2, 5)}(${p}${t.pick(['+', '-'])}${q})=${t.pick(['m', 'c', '10'])}`, () => `[${tm(p)}${t.pick(['+', '-'])}${tm(q)}/${t.ri(2, 5)}]=${t.pick(['m', 'c', '4'])}`, () => `[${p}/${t.ri(2, 5)}]${t.pick(['+', '-'])}[${q}/${t.ri(2, 5)}]=${t.ri(1, 6)}`, () => `${p}=${tm(q)}${t.pick(['+', '-'])}${t.ri(1, 9)}`, () => `${tm(p)}${q}=${t.ri(1, 12)}`])();
      return put('for', [l], [t.chance(0.6) ? q : p]);
    },
    check: (f, ans, t, o) => {
      const v = o[0],
        [l, r] = f[0].split('=');
      for (const m of maths(ans)) {
        const [h, body] = strip(m).split('=');
        if (h !== v) return `「${v}＝」の形になっていない`;
        const e = envOf(t);
        e[v] = calc(body, e);
        if (!near(calc(l, e), calc(r, e))) return `もとの等式に入れると、成り立たない：${m}`;
      }
      return null;
    },
  },
]);
more('simul', [
  {
    make: (t) => put('abc', [letSum(t, V2, 2), letSum(t, V2, 2), t.pick([() => String(t.ri(-12, 12)), () => letSum(t, V2, 3)])()]),
    check: (f, ans) => {
      const g = (s: string) => (x: number, y: number): number => calc(s, { x, y });
      const [A, B, C] = f.map(g),
        s = solve2((x, y) => A(x, y) - C(x, y), (x, y) => B(x, y) - C(x, y));
      return s ? pair(rootsOf(ans, 'x'), rootsOf(ans, 'y'), ...s) : /\$x=/.test(ans) ? '1つに決まらない組なのに、解が出た' : null;
    },
  },
]);
more('lineq', [
  {
    make: (t) => put('cross', [lineOf(t), lineOf(t)], [t.pick(['calc', 'graph'])]),
    check: (f, ans) => {
      const s = solve2(side(f[0]), side(f[1]));
      if (!s) return /\d/.test(maths(ans).join('')) ? '交わらない（か、重なる）2直線なのに、交点が出た' : null;
      const m = maths(ans).join('').replace(/"([^"]*)"/g, '$1').replace(/\s/g, ''),
        p = /^\((.*),(.*)\)$/.exec(m);
      const [x, y] = p ? [[calc(p[1], {})], [calc(p[2], {})]] : [rootsOf(ans, 'x'), rootsOf(ans, 'y')];
      return pair(x, y, ...s);
    },
  },
]);
more('expand', [
  {
    make: (t) => {
      const [p, q] = t.pick([V2, AB]),
        d = t.pick([`${t.ri(2, 6)}${p}`, `-${t.ri(2, 6)}${p}`, p, `[${t.ri(1, 5)}/${t.ri(2, 6)}]${p}`, `${t.ri(2, 4)}${p}${q}`]);
      const m = (v: string): string => `${t.ri(1, 12)}${v}`;
      const top = d.endsWith(p + q) ? `${m(`${p}^{2}${q}`)}${t.pick(['+', '-'])}${m(`${p}${q}^{2}`)}` : `${m(`${p}^{2}`)}${t.pick(['+', '-'])}${m(`${p}${t.chance(0.5) ? q : ''}`)}`;
      return put('div', [top, d]);
    },
    check: mix((a, b) => a / b),
  },
  { make: (t) => put('col', [`${t.ri(1, 6)}x${t.pick(['+', '-'])}${t.ri(1, 9)}`, `${t.pick(['', '2', '3'])}x${t.pick(['+', '-'])}${t.ri(1, 9)}`]), check: mix((a, b) => a * b) },
]);
more('rootcalc', [
  {
    make: (t) => {
      const r = t.pick([2, 3, 5, 6, 7]),
        a = t.ri(1, 5);
      return put('val', [t.pick([`√{${r}}+${a}`, `√{${r}}-${a}`, `${a}+√{${r}}`, `${a}-√{${r}}`, `${t.ri(2, 3)}√{${r}}+${a}`]), t.pick([`x^{2}-${2 * a}x+${a * a}`, `x^{2}+${2 * a}x`, `x^{2}-${a * a}`, `x^{2}-${a}x-${t.ri(1, 9)}`, `(x-${a})^{2}`, `(x+1)(x-1)`])]);
    },
    check: valueAt(['x']),
  },
]);

/* ---- ためす ---- */
export interface Found {
  kind: '落ちた' | 'まちがい' | 'くずれた';
  src: string;
  why: string;
  code: string;
}
export interface Swept {
  ok: number;
  ng: number;
  found: Found[];
  /** 断った文と、その回数 */
  why: Map<string, number>;
}
export const GRAM_IDS: readonly string[] = Object.keys(JOBS);
/** 1つの単元に、n 個の式を入れてみる。lint は時間がかかるので、5個に1個だけ */
export async function sweep(id: string, n: number, seed: string): Promise<Swept> {
  const { theme } = (await import(`../src/steps/${id}/theme.ts`)) as { theme: Theme };
  const t = makeTools(seeded(`${seed} ${id}`)),
    jobs = JOBS[id];
  const r: Swept = { ok: 0, ng: 0, found: [], why: new Map() };
  for (let i = 0; i < n; i++) {
    const job = jobs[i % jobs.length],
      s = job.make(t),
      o = s.o ?? [],
      v = vals(s.k, s.f, o);
    const hit = (kind: Found['kind'], why: string): void => void r.found.push({ kind, src: `${s.k}：${s.f.join(' ; ')}${o.length ? `［${o.join('・')}］` : ''}`, why, code: encodeVals(v) });
    try {
      const sol = theme.solve(theme.read(v));
      r.ok++;
      const bad = job.check(s.f, sol.answer, t, o);
      if (bad) hit('まちがい', `答え ${sol.answer}　${bad}`);
      if (Math.floor(i / jobs.length) % 5 === 0) {
        /* 計算する所がほとんど無い式（1x など）では、問いや「なぜ？」が少なくてもよい */
        const m = lintVals(theme, v).problems.filter((x) => !/長すぎる|なぜ|問いが1つも無い/.test(x));
        if (m.length) hit('くずれた', m[0].slice(0, 170));
      }
    } catch (e) {
      if (e instanceof UserError) {
        r.ng++;
        const m = `${s.k}：${e.message.replace(/「[^」]*」/g, '「…」').replace(/\d+/g, 'N')}`;
        r.why.set(m, (r.why.get(m) ?? 0) + 1);
      } else hit('落ちた', e instanceof Error ? e.message.slice(0, 200) : String(e));
    }
  }
  return r;
}

/* ---- 直接動かしたとき ---- */
if (/scripts[\\/]gram\.ts$/.test(process.argv[1] ?? '')) {
  const args = process.argv.slice(2);
  const flag = (n: string, d: string): string => (args.includes(n) ? (args[args.indexOf(n) + 1] ?? d) : d);
  const only = args.filter((a, i) => !a.startsWith('-') && !['-n', '-s'].includes(args[i - 1]));
  const N = Number(flag('-n', '1500'));
  for (const id of GRAM_IDS) {
    if (only.length && !only.includes(id)) continue;
    const t0 = performance.now(),
      r = await sweep(id, N, flag('-s', 'g'));
    const n = (k: string): number => r.found.filter((x) => x.kind === k).length;
    console.log(`${id}：${N}個、解けた ${r.ok}・断った ${r.ng}　${r.found.length ? `落ちた ${n('落ちた')}・まちがい ${n('まちがい')}・くずれた ${n('くずれた')}` : '問題なし'}　（${((performance.now() - t0) / 1000).toFixed(0)}秒）`);
    [...r.found].sort((a, b) => a.src.length - b.src.length).slice(0, 12).forEach((x) => console.log(`  ■ ${x.kind}  ${x.src}\n         ${x.why}   ?q=${x.code}`));
    if (args.includes('--why')) [...r.why].sort((a, b) => b[1] - a[1]).slice(0, 10).forEach(([m, c]) => console.log(`  断った ${c}回：${m}`));
  }
}
