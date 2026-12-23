/* 出題。どの問題も「人が打つ形」で作る。
 * レベル1 移項とわり算 → 2 かっこ・分数 → 3 公式 → 4 値を求める・くらべる・図から式をつくる。 */
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { pc } from '../../math/poly.ts';
import { pMxs, sidePoly, type PEnv } from './core.ts';
import { formOf, formSides, type Form } from './forms.ts';

/** 等式の問題の型。文字のキーは1つの型にぜんぶは入らないので、公式に出る文字（S・V・h・r・t・π）や2乗がある式は fm、ほかは for */
export const kindOfEq = (eq: string): 'for' | 'fm' => (/[shrvtπ^]/.test(eq) ? 'fm' : 'for');
const f1 = (eq: string, t: string): Vals => vals(kindOfEq(eq), [eq], [t]);
/** 係数つきの文字（1 は書かない） */
const c = (n: number, v: string): string => (n === 1 ? v : `${n}${v}`);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/* ---- 公式 ---- */

/** 公式の欄（値を入れない問題） */
export function blank(f: Form, t: string, n: number = 0, m: number = 0): Vals {
  const cnt = f.k === 'buy' ? [n, m] : f.count ? [n] : [];
  const opt = f.k === 'mean' ? [n === 3 ? 'n3' : 'n2'] : [];
  const size = f.k === 'mean' ? 4 : f.ls(n || 2).length;
  return vals(f.k, [...cnt, ...Array.from({ length: size }, () => '')], [...opt, ...(f.to.length > 1 ? [t] : [])]);
}
/** 値も入れる問題：先に全部の長さを決めて、公式で面積などを計算しておく（だから、答えはきれいな数） */
function filled(f: Form, t: string, T: Tools, n: number = 0, m: number = 0): Vals {
  const nn = n || 2;
  const ls = f.ls(nn);
  const pick = (k: string): number => {
    switch (f.k) {
      case 'mean':
        return T.ri(11, 19) * 5;
      case 'speed':
        return k === 't' ? T.ri(2, 6) : 0;
      case 'pct':
        return k === 'a' ? T.pick([5, 10, 15, 20, 25, 30, 40, 60, 75]) : T.ri(3, 30) * 20;
      case 'temp':
        return T.ri(-4, 20) * 5;
      case 'road':
        return k === 'x' ? T.ri(2, 4) : k === 'a' ? T.ri(6, 15) : T.ri(12, 30);
      case 'tape':
        return k === 'b' ? T.ri(1, 4) : T.ri(10, 30);
      case 'track':
        return k === 'a' ? T.ri(4, 12) * 10 : T.ri(2, 8) * 5;
      case 'buy':
        return k === 'a' ? T.ri(6, 12) * 10 : T.ri(11, 20) * 10;
      default:
        return T.ri(3, 12);
    }
  };
  const [, R] = formSides(f, nn, m);
  return until(() => {
    const env: PEnv = {};
    for (const s of ls.slice(1)) env[s.v] = pc(pick(s.k));
    if (f.k === 'speed') env.x = pc(T.pick([4, 5, 6, 12, 15, 40, 45, 50, 60, 80]) * Number(pMxs(env.t)));
    const v = sidePoly(R, env);
    if (!v || v.some((x) => x.c.d !== 1)) return null;
    if (f.k === 'trap' && pMxs(env.a) === pMxs(env.b)) return null;
    env[ls[0].v] = v;
    if (v.some((x) => Math.abs(x.c.n) > 3000)) return null;
    const b = blank(f, t, n, m);
    const at = b.f.length - (f.k === 'mean' ? 4 : ls.length);
    const src = b.f.map(() => '' as string);
    if (f.k === 'buy') [src[0], src[1]] = [`${n}`, `${m}`];
    else if (f.count) src[0] = `${n}`;
    ls.forEach((s, i) => {
      if (s.k !== t) src[at + i] = pMxs(env[s.v]);
    });
    return vals(f.k, src, b.o);
  });
}
function form(T: Tools, k: string, t: string, put: number): Vals {
  const f = formOf(k)!;
  const n = f.k === 'mean' ? T.pick([2, 2, 3]) : f.k === 'tape' ? T.ri(2, 5) : f.k === 'buy' ? T.ri(2, 6) : 0;
  const m = f.k === 'buy' ? T.pick([2, 3, 4, 5].filter((x) => x !== n)) : 0;
  const to = f.k === 'mean' && n === 2 && t === 'c' ? 'b' : t;
  return T.chance(put) ? filled(f, to, T, n, m) : blank(f, to, n, m);
}
const anyForm = (T: Tools, ks: readonly string[], put: number): Vals => {
  const k = T.pick(ks);
  return form(T, k, T.pick(formOf(k)!.to), put);
};

/* ---- レベル1：移項とわり算 ---- */

function lv1(T: Tools): Vals {
  const [x, y] = T.pick([
    ['x', 'y'],
    ['x', 'y'],
    ['a', 'b'],
    ['m', 'n'],
  ]);
  switch (T.pick([0, 0, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 6])) {
    case 0: {
      /* x＋y＝7、x−y＝5：動かすだけ */
      const n = T.ri(3, 15);
      return T.chance(0.5) ? f1(`${x}+${y}=${n}`, T.pick([x, y])) : f1(`${x}-${y}=${n}`, T.pick([x, x, y]));
    }
    case 1: {
      /* 4x＋y＝8、3x−y＝7 */
      const a = T.ri(2, 7),
        n = T.ri(3, 15);
      return f1(`${a}${x}${T.pick(['+', '+', '-'])}${y}=${n}`, y);
    }
    case 2:
      /* 2x＋3y＝12：移項して、わる */
      return until(() => {
        const a = T.ri(2, 7),
          b = T.ri(2, 7),
          s = T.chance(0.7) ? '+' : '-',
          n = T.pick([T.ri(1, 9), b * T.ri(2, 6), a * T.ri(2, 6)]);
        if (a === b || gcd(gcd(a, b), n) > 1) return null;
        return f1(`${a}${x}${s}${b}${y}=${n}`, s === '+' ? T.pick([x, y]) : x);
      });
    case 3:
      /* ぜんぶの項が、わり切れる */
      return until(() => {
        const b = T.ri(2, 5),
          a = b * T.ri(2, 4),
          n = b * T.ri(2, 7);
        return n === a ? null : f1(`${a}${x}+${b}${y}=${n}`, y);
      });
    case 4: {
      /* かけ算だけの式 */
      const k = T.ri(2, 6);
      return T.pick([() => blank(formOf('rect')!, T.pick(['a', 'b'])), () => blank(formOf('circ')!, 'r'), () => f1(`${k}ab=${k * T.ri(2, 6)}`, T.pick(['a', 'b'])), () => f1(`y=${k}x`, 'x'), () => f1('y=ax', T.pick(['a', 'x'])), () => blank(formOf('box')!, T.pick(['a', 'b', 'c']))])();
    }
    case 5: {
      /* 右辺にある文字：左右を入れかえる */
      const k = T.ri(2, 6);
      return T.pick([() => f1(`y=${k}x+${T.ri(1, 9)}`, 'x'), () => f1(`y=${k}x-${T.ri(1, 9)}`, 'x'), () => f1(`c=a+${k}b`, T.pick(['a', 'b'])), () => f1(`l=${k}a-b`, T.pick(['a', 'b']))])();
    }
    default: {
      const k = T.ri(2, 6);
      return T.pick([() => f1(`ax+b=c`, 'x'), () => f1(`${k}a-b=c`, T.pick(['a', 'b'])), () => f1(`ax+${k}y=${T.ri(2, 12)}`, 'y')])();
    }
  }
}

/* ---- レベル2：かっこ・分数 ---- */

function lv2(T: Tools): Vals {
  const k = T.ri(2, 5);
  switch (T.pick([0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6])) {
    case 0:
      return until(() => {
        const p = T.ri(2, 6),
          q = T.ri(2, 6);
        if (p === q) return null;
        return T.chance(0.6) ? f1(`[x/${p}]${T.pick(['+', '-'])}[y/${q}]=${T.ri(1, 3)}`, T.pick(['x', 'y', 'y'])) : f1(`[x/${p}]${T.pick(['+', '-'])}y=${T.ri(2, 6)}`, 'x');
      });
    case 1:
      return until(() => {
        const q = T.ri(2, 5),
          p = T.ri(1, 5);
        if (gcd(p, q) !== 1) return null;
        const h = p === 1 && T.chance(0.5) ? `[x/${q}]` : `[${p}/${q}]x`;
        return f1(`y=${h}${T.pick(['+', '-'])}${T.ri(1, 8)}`, 'x');
      });
    case 2:
      return T.pick([() => blank(formOf('peri')!, T.pick(['a', 'b'])), () => f1(`c=${k}(a${T.pick(['+', '-'])}b)`, 'a'), () => f1(`${k}(x+y)=${k * T.ri(2, 7)}`, T.pick(['x', 'y'])), () => f1(`m=${k}(x-${T.ri(1, 6)})`, 'x'), () => f1('s=a(b+c)', T.pick(['a', 'b', 'c']))])();
    case 3:
      return T.pick([() => f1(`m=[a+b/2]`, T.pick(['a', 'b'])), () => f1(`c=[a-b/${k}]`, 'a'), () => f1(`[${k}a+b/${k + 1}]=c`, T.pick(['a', 'b'])), () => f1(`a=[b-2c/${k + 1}]`, T.pick(['b', 'c'])), () => f1(`c=[${k}a+${k + 1}b/${2 * k + 1}]`, T.pick(['a', 'b']))])();
    case 4:
      return T.pick([() => f1(`${k}(x+${T.ri(2, 4)}y)=x+${T.ri(5, 20)}`, 'x'), () => f1(`${k + 1}(x-y)=${k}x+${T.ri(1, 9)}`, T.pick(['x', 'y'])), () => f1(`${k}(x-${T.ri(1, 4)})+${k + 1}y=${T.ri(6, 20)}`, 'y')])();
    case 5:
      return T.pick([() => f1('y=[a/x]', 'x'), () => f1('v=[x/t]', T.pick(['x', 't'])), () => blank(formOf('tri')!, T.pick(['a', 'h'])), () => f1(`[ab/${k}]=c`, T.pick(['a', 'b']))])();
    default:
      return f1(`x=[1/${k}](a${T.pick(['+', '-'])}${T.ri(2, 5)}b)`, 'a');
  }
}

/* ---- レベル3：公式 ---- */

const lv3 = (T: Tools): Vals =>
  T.chance(0.1)
    ? T.pick([() => f1('s=2πrh', T.pick(['h', 'r'])), () => f1('v=[1/3]sh', T.pick(['s', 'h'])), () => f1('s=[1/2]lr', T.pick(['l', 'r'])), () => f1('l=2(a+b+c)', 'c')])()
    : anyForm(T, ['tri', 'tri', 'trap', 'trap', 'peri', 'circ', 'box', 'cyl', 'cone', 'mean', 'mean', 'speed', 'pct', 'temp'], 0.5);

/* ---- レベル4：値・くらべる・図から式・文字が2か所 ---- */

function lv4(T: Tools): Vals {
  switch (T.pick([0, 0, 0, 1, 1, 2, 3, 3, 3, 4, 4, 5])) {
    case 0:
      return until(() => {
        const a = T.ri(2, 7),
          b = T.ri(2, 7),
          s = T.chance(0.5) ? 1 : -1,
          x = T.nz(-6, 6),
          y = T.nz(-6, 6);
        const n = a * x + s * b * y;
        /* 右辺は正の数にする（帯の図で見せられる） */
        if (a === b || n <= 0 || n > 40 || x === y) return null;
        return vals('val', [`${a}x${s > 0 ? '+' : '-'}${b}y=${nMx(n)}`, x], []);
      });
    case 1:
      /* 2つの等式をくらべる。半分は同じ関係、半分は1か所だけちがう */
      return until(() => {
        const a = T.nz(-5, 5),
          b = T.ri(2, 5),
          n = T.nz(-9, 9);
        if (gcd(Math.abs(a), b) !== 1) return null;
        const A = `${nMx(a)}x+${b}y=${nMx(n)}`.replace(/^(-?)1x/, '$1x');
        const same = T.chance(0.5),
          d = same ? 0 : T.pick([1, 2]);
        const p = d === 1 ? a : -a,
          q = d === 2 ? -n : n;
        const term = (c1: number, x: string, lead: boolean): string => {
          const g = gcd(Math.abs(c1), b),
            u = Math.abs(c1) / g,
            w = b / g;
          return `${c1 < 0 ? '-' : lead ? '' : '+'}${w === 1 ? (u === 1 && x ? '' : u) : `[${u}/${w}]`}${x}`;
        };
        const k = T.ri(2, 3);
        const B = T.chance(0.6) ? `y=${term(p, 'x', true)}${term(q, '', false)}` : `${c(k * b, 'y')}=${nMx(k * p)}x${q < 0 ? '-' : '+'}${Math.abs(k * q)}`;
        return vals('same', [A, B], []);
      });
    case 2:
      return vals('cmp', [T.ri(2, 4), T.pick([1, 1, 2, 3])], []);
    case 3:
      return anyForm(T, ['road', 'tape', 'track', 'buy'], 0.55);
    case 4:
      return T.pick([
        () =>
          until(() => {
            const [p, q] = [T.ri(2, 7), T.ri(2, 7)];
            return p === q ? null : f1(`ax+${p}=${q}x+b`, 'x');
          }),
        () => f1('ax+b=cx+d', 'x'),
        () => f1('ax-b=x+c', 'x'),
        () => f1(`ax=${T.ri(2, 6)}(x+b)`, 'x'),
      ])();
    default:
      return T.pick([() => f1('[1/a]+[1/b]=[1/c]', T.pick(['c', 'a'])), () => f1('[1/x]+[1/y]=[1/z]', 'x'), () => f1('y=[a/x]+b', 'x'), () => f1(`c=[a/b+${T.ri(1, 5)}]`, 'b'), () => f1('y=[x+a/x]', 'x')])();
  }
}
export const make = (lv: number, T: Tools): Vals => [lv1, lv2, lv3, lv4][lv - 1](T);
