/* √の計算の型：calc 式の計算、simp √の中を簡単に、into √の中へ入れる、rat 分母の有理化。
 * 1手ずつの計算は、共通部品 src/kit/roots.ts。ここには、出題・入力の読み方・はじめと終わりの文を書く。 */
import { UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc as next, calc0, ctr } from '../../kit/line.ts';
import { RootCalc, primes, putIn, putInFig, sameRoot, surdMx } from '../../kit/roots.ts';
import { until, type Tools } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { nodesStr, rExpr, rInt, rNum, vals } from '../../kit/vals.ts';
import type { E } from '../../math/ast.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { rMx, rnum, simpRoot, type Rad } from '../../math/radical.ts';
import { gcd, qdecPlaces, type Rat } from '../../core/rational.ts';
import { about, near, type Part } from './part.ts';

/* ==== 出題の道具 ==== */

/** 値だけを求める（出した式が、きれいな答えになるかを見るため） */
const valueOf = (s: string): Rad => new RootCalc(steps(), s, {}).value;
/** 答えが、きれいな形か */
const nice = (v: Rad, o: { c?: number; n?: number; d?: number } = {}): boolean => v.every((t) => Math.abs(t.c.n) <= (o.c ?? 30) && t.n <= (o.n ?? 42) && t.c.d <= (o.d ?? 12));
const r = (n: number): string => `√{${n}}`;
/** 2つめからの項に置く、符号つきの c√n */
const plus = (c: number, n: number): string => (c < 0 ? '-' : '+') + surdMx(Math.abs(c), n);
const head = (c: number, n: number): string => (c < 0 ? '-' : '') + surdMx(Math.abs(c), n);
/** 2乗の数でわれる数（簡単にできる √ の中） */
const FAT = [8, 12, 18, 20, 24, 27, 28, 32, 45, 48, 50, 63, 75];
/** もう簡単にできない √ の中 */
const THIN = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15];
const free = (n: number): boolean => simpRoot(n).k === 1;

/* ==== レベル1：かけ算・わり算 ==== */

function lv1(t: Tools): string {
  return until(() => {
    const f = t.rng();
    let s: string;
    if (f < 0.34) {
      /* √a×√b。答えの √ の中に、2つ組がかくれているものを多めに */
      const a = t.pick(THIN),
        b = t.pick(THIN);
      if (a === b || (free(a * b) && t.chance(0.7))) return null;
      s = `${t.chance(0.14) ? '-' : ''}${r(a)}×${r(b)}`;
    } else if (f < 0.46) {
      /* 答えが整数になる：√2×√18、√3×√12 */
      const a = t.pick([2, 3, 5, 6, 7]),
        k = t.pick([2, 3, 4]);
      const p = [r(a), r(a * k * k)];
      s = (t.chance(0.5) ? p : p.reverse()).join('×');
    } else if (f < 0.6) {
      /* 先に √ の中を簡単にするとらくになる：√12×√18 */
      const [a, b] = t.sample(FAT, 2);
      s = `${r(a)}×${r(b)}`;
    } else if (f < 0.76) {
      /* 外にも数がある：2√3×3√2、2√6×√3 */
      const a = t.pick([2, 3, 5, 6, 7, 10]),
        b = t.pick([2, 3, 5, 6, 7, 10]);
      if (a === b) return null;
      s = `${head(t.ri(2, 5), a)}×${t.chance(0.25) ? `(${head(-t.ri(1, 4), b)})` : head(t.ri(1, 5), b)}`;
    } else {
      /* √a÷√b */
      const b = t.pick([2, 3, 5, 6, 7]),
        q = t.pick([2, 3, 4, 5, 6, 8, 9, 10, 12, 16, 18]);
      if (b * q > 112) return null;
      s = t.chance(0.3) ? `[${r(b * q)}/${r(b)}]` : `${t.chance(0.12) ? '-' : ''}${r(b * q)}÷${r(b)}`;
    }
    if (dull(s)) return null;
    const v = valueOf(s);
    return nice(v, { c: 40, n: 42, d: 1 }) && s;
  });
}

/* ==== レベル2：乗除のまじった計算（有理化は rat の型でも出す） ==== */

/** √25 のように、はじめから√をはずせる数や、÷√5×√5 のように、もとにもどるだけの式か（出題しない）。
 *  √6×√6÷√2 も、まず √6×√6=6 とするほうが早く、√の中をまとめる練習にならないので、出題しない */
const dull = (s: string): boolean => [...s.matchAll(/√\{(\d+)\}/g)].some((m) => simpRoot(Number(m[1])).m === 1) || /÷(√\{\d+\})×\1/.test(s) || /×(√\{\d+\})÷\1/.test(s) || /(√\{\d+\})×\1/.test(s);

function lv2(t: Tools): string {
  return until(() => {
    const f = t.rng();
    let s: string;
    if (f < 0.2) {
      /* 先に簡単に：√12×√45、√20×√18×√2 など */
      const [a, b] = t.sample(FAT, 2);
      s = `${r(a)}×${r(b)}${t.chance(0.4) ? `×${r(t.pick([2, 3, 5]))}` : ''}`;
      if (!s.includes('×√{2}') && !s.includes('×√{3}') && !s.includes('×√{5}') && a * b < 400) return null;
    } else if (f < 0.42) {
      /* 2√6×√8÷√3 */
      const c = t.pick([2, 3, 5, 6]),
        a = c * t.pick([2, 3, 5]),
        b = t.pick([2, 3, 5, 6, 8, 10]);
      s = `${head(t.pick([1, 1, 2, 3]), a)}×${r(b)}÷${r(c)}`;
      if (free(a * b * c)) return null;
    } else if (f < 0.6) {
      /* √48÷√6×√2 */
      const c = t.pick([2, 3, 5, 6]),
        a = c * t.pick([2, 3, 5, 6, 8]),
        b = t.pick([2, 3, 5, 6]);
      s = `${head(t.pick([1, 1, 1, 2, 3]), a)}÷${r(c)}×${r(b)}`;
    } else if (f < 0.8) {
      /* 6√10÷2√5：÷2√5 は、2√5 ぜんぶでわる */
      const d = t.ri(2, 4),
        n = t.pick([2, 3, 5]),
        q = t.pick([2, 3, 4, 5, 6]);
      s = `${head(d * t.ri(1, 4), n * q)}÷${surdMx(d, n)}`;
    } else {
      /* わりきれない：√3÷√5、√2÷√6 */
      const a = t.pick([2, 3, 5, 7]),
        b = t.pick([3, 5, 6, 7, 8, 10, 12]);
      if (a === b) return null;
      s = `${head(t.pick([1, 1, 2, 3]), a)}÷${r(b)}`;
    }
    const v = valueOf(s);
    return !dull(s) && nice(v, { c: 36, n: 42, d: 10 }) && s;
  });
}

/* ==== レベル3：加法・減法 ==== */

function lv3(t: Tools): string {
  return until(() => {
    const f = t.rng();
    let s: string;
    if (f < 0.13) {
      /* 3√2+5√2、5√3−√3 */
      const n = t.pick([2, 3, 5, 6, 7]);
      const k = t.pick([2, 2, 3]);
      const cs = Array.from({ length: k }, (_, i) => (i ? t.nz(-7, 7) : t.ri(2, 8)));
      if (!cs.some((c) => Math.abs(c) === 1) && t.chance(0.4)) return null;
      s = cs.map((c, i) => (i ? plus(c, n) : head(c, n))).join('');
    } else if (f < 0.47) {
      /* √12+√27、√8−√18+√50 */
      const n = t.pick([2, 2, 3, 3, 5, 6]);
      const k = t.pick([2, 2, 3]);
      const ks = t.sample([1, 2, 3, 4, 5], k);
      if (ks.filter((x) => x > 1).length < 2) return null;
      s = ks
        .map((x, i) => {
          const c = t.chance(0.25) ? t.ri(2, 3) : 1;
          return (i ? (t.chance(0.5) ? '+' : '-') : '') + surdMx(c, n * x * x);
        })
        .join('');
    } else if (f < 0.64) {
      /* 2種類の √ がまじる：2√3+√5−4√3+3√5、√27+√8−√12 */
      const [a, b] = t.sample([2, 3, 5, 6, 7], 2);
      const p: [number, number][] = t.shuffle([
        [t.ri(1, 3), a],
        [t.ri(1, 4), a],
        [t.ri(1, 3), b],
        ...(t.chance(0.5) ? ([[t.ri(1, 4), b]] as [number, number][]) : []),
      ]);
      if (p[0][1] === p[1][1] && t.chance(0.7)) return null;
      s = p
        .map(([k, n], i) => {
          const fat = t.chance(0.5);
          return (i ? (t.chance(0.5) ? '+' : '-') : '') + (fat ? r(n * k * k) : surdMx(k, n));
        })
        .join('');
    } else if (f < 0.88) {
      /* 有理化してから：6/√3+√27、√50−4/√2 */
      const n = t.pick([2, 3, 5, 6]),
        c = n * t.pick([1, 1, 2, 3]),
        k = t.ri(1, 4);
      const x = `[${c}/${r(n)}]`,
        y = r(n * k * k);
      const o = t.chance(0.5) ? '+' : '-';
      s = t.chance(0.5) ? `${x}${o}${y}` : `${y}${o}${x}`;
      if (t.chance(0.25)) s += `${t.chance(0.5) ? '+' : '-'}${r(n * t.pick([4, 9, 16]))}`;
    } else if (f < 0.95) {
      /* 数だけの項がまじる：3+2√2−1+4√2 */
      const n = t.pick([2, 3, 5]);
      s = `${t.ri(2, 9)}${plus(t.nz(-5, 5), n)}${t.chance(0.5) ? '+' : '-'}${t.ri(1, 9)}${plus(t.nz(-5, 5), n)}`;
    } else {
      /* まとめられない式。√2＋√3 を √5 とするまちがいに、自分で気づけるように */
      const [a, b] = t.sample([2, 3, 5, 6, 7], 2);
      s = t.pick([`${r(a)}+${r(b)}`, `${r(a)}+${r(b)}`, `${t.ri(2, 5)}+${r(b)}`]);
      return s;
    }
    if (undo(s)) return null;
    const v = valueOf(s);
    return v.length > 0 && nice(v, { c: 24, n: 15, d: 6 }) && s;
  });
}
/** √5−√2+√2 のように、まったく同じ項を足して引くだけの式か（計算の練習にならないので、出題しない） */
function undo(s: string): boolean {
  const ts = (/^-/.test(s) ? s : `+${s}`).match(/[+-](?:\[[^\]]*\]|[^+\-[])+/g) ?? [];
  return ts.some((a) => ts.some((b) => a[0] !== b[0] && a.slice(1) === b.slice(1)));
}

/* ==== レベル4：展開 ==== */

function lv4(t: Tools): string {
  return until(() => {
    const f = t.rng();
    const P = [2, 3, 5, 6, 7];
    const [a, b] = t.sample(P, 2);
    const o = (): string => t.pick(['+', '-']);
    let s: string;
    if (f < 0.17) {
      /* √2(√6+3)、√3(2√6−√2) */
      const c = t.pick([2, 3, 5]);
      const x = t.pick([surdMx(t.ri(1, 3), c * t.pick([1, 2, 3, 5])), r(t.pick([6, 8, 10, 12, 15]))]);
      s = `${t.chance(0.2) ? surdMx(2, c) : r(c)}(${x}${o()}${t.pick([String(t.ri(1, 6)), r(t.pick(P)), surdMx(2, t.pick(P))])})`;
    } else if (f < 0.36) {
      /* (√5+√2)²、(√6−2)²、(2√3+1)² */
      s = t.pick([`(${r(Math.max(a, b))}${o()}${r(Math.min(a, b))})^2`, `(${r(a)}${o()}${t.ri(1, 5)})^2`, `(${surdMx(2, a)}${o()}${t.ri(1, 3)})^2`]);
    } else if (f < 0.5) {
      /* (√7+2)(√7−2)、(2√3+√2)(2√3−√2) */
      const two = t.chance(0.34);
      const x = two ? surdMx(2, a) : r(Math.max(a, b)),
        y = t.chance(0.5) ? String(t.ri(1, 4)) : r(two ? b : Math.min(a, b));
      s = t.chance(0.75) ? `(${x}+${y})(${x}-${y})` : `(${x}-${y})(${x}+${y})`;
    } else if (f < 0.68) {
      /* (√3+1)(√3−4) */
      const p = t.nz(-6, 6),
        q = t.nz(-6, 6);
      if (p === q || p === -q) return null;
      s = `(${r(a)}${p < 0 ? '-' : '+'}${Math.abs(p)})(${r(a)}${q < 0 ? '-' : '+'}${Math.abs(q)})`;
    } else if (f < 0.77) {
      /* 公式の形でない：(√3+√2)(2√3−√2)、(√6+1)(√2−3) */
      s = t.pick([`(${r(a)}${o()}${r(b)})(${surdMx(2, a)}${o()}${r(b)})`, `(${r(t.pick([6, 10]))}${o()}${t.ri(1, 3)})(${r(2)}${o()}${t.ri(1, 4)})`]);
    } else if (f < 0.88) {
      /* 展開と、ほかの √ がまじる */
      const p = t.ri(1, 4);
      s = t.pick([`(${r(a)}${o()}${p})^2${o()}${r(a * t.pick([4, 9]))}`, `${r(a)}(${r(b)}${o()}${r(a)})${o()}${r(a * b * 4)}`, `(${r(a)}${o()}${r(b)})^2${o()}[${a * b}/${r(a * b)}]`]);
    } else {
      /* (…)(…)−(…)² や、2つの √(…)：項が多いので、小さい数だけ */
      const p = t.ri(1, 2);
      s = t.pick([`(${r(a)}+${p})(${r(a)}-${p})-(${r(a)}-1)^2`, `${r(2)}(${r(6)}${o()}${r(2)})${o()}${r(3)}(${t.ri(1, 4)}${o()}${r(3)})`]);
    }
    /* √9 のように、はじめから√をはずせる数や、√168 のように大きすぎる数は、展開の練習のじゃまになる */
    if (loose(s) || dull(s) || [...s.matchAll(/√\{(\d+)\}/g)].some((m) => Number(m[1]) > 128)) return null;
    const v = valueOf(s);
    return v.length > 0 && nice(v, { c: 48, n: 42, d: 6 }) && s;
  });
}
/** √2(√12+√3) のように、かっこの中が先に1つの項にまとまってしまう式か（展開の練習にならないので、出題しない） */
const loose = (s: string): boolean => [...s.matchAll(/\(([^()]+)\)/g)].some((m) => valueOf(m[1]).length < m[1].replace(/^-/, '').split(/[+-]/).length);

/* ==== 式の種類ごとの、はじめの文 ==== */

const bare = (e: E): E => (e.k === '(' ? bare(e.e) : e);
function has(e: E, f: (x: E) => boolean): boolean {
  if (f(e)) return true;
  switch (e.k) {
    case 'n':
    case 'v':
      return false;
    case '+':
    case '*':
      return (e.a as { e: E }[]).some((t) => has(t.e, f));
    case '^':
      return has(e.b, f);
    case '(':
    case 'q':
      return has(e.e, f);
    default:
      return has(e.n, f) || has(e.d, f);
  }
}
/** 計算の順番。たし算・ひき算と、かけ算・累乗がまじる式につける */
const whyOrder = (s: string): Why =>
  why(
    '√がある式は、どこから計算するの？',
    'ふつうの数の計算と、同じ順番。**累乗・かっこの中 → かけ算・わり算 → たし算・ひき算**。',
    [
      { lines: [calc0('1+2×3'), next('1+6'), next('7')], note: '先にかけ算。$1+2$ を先にしてはいけない' },
      { text: `$${s}$ も、＋ と − の所で **項に分けて** 見ると、どこを先に計算するかが分かる。` },
    ],
    '左から順に計算すればよい、というわけではないよ。',
  );

interface Calc {
  s: string;
  e: E;
}
interface Look {
  goal: string;
  desc: string;
  why?: Why;
}
function lookOf(p: Calc, c: RootCalc, fig: boolean): Look {
  const e = bare(p.e);
  const isDiv = (x: E): boolean => x.k === '/' || (x.k === '*' && x.a.some((t) => t.o === '/'));
  const isMul = (x: E): boolean => x.k === '*' && x.a.length > 1;
  const isPar = (x: E): boolean => (x.k === '*' || x.k === '^') && has(x, (y) => y.k === '(' && bare(y).k === '+' && (bare(y) as { a: unknown[] }).a.length > 1);
  if (c.solo) {
    const color = '√の外の数は#a{青}、√の中の数は#b{だいだい}。図の札も、同じ色';
    if (e.k === 'q') return { goal: '√の中を、できるだけ小さい自然数にする', desc: fig ? color : '√の中の数を、できるだけ小さくする' };
    if (e.k === '/' && !has(e, (x) => isMul(x) && has(x, (y) => y.k === '*' && y.a.some((t) => t.o !== '')))) return { goal: '分母に√の無い形にする', desc: fig ? color : '分母の√を、なくすことを考える' };
    return {
      goal: has(e, isDiv) ? 'わり算をして、√の中をできるだけ小さくする' : 'かけ算をして、√の中をできるだけ小さくする',
      desc: fig ? color : 'かけ算・わり算だけの式。√の外の数と中の数に分けて見る',
    };
  }
  const order = (e.k === '+' && e.a.some((t) => isPar(bare(t.e)) || (bare(t.e).k === '*' && has(bare(t.e), (y) => y.k === '*' && y.a.some((u) => u.o !== '')))));
  if (has(e, isPar))
    return {
      goal: 'かっこをはずして、√が同じ項をまとめる',
      desc: fig ? '図は、かけ算の表。たてと横の数を、ますの中でかけていく' : 'かっこの中には、これ以上まとめられる項があるかな。まず、そこを見よう',
      ...(order ? { why: whyOrder(p.s) } : {}),
    };
  return {
    goal: '√が同じ項を見つけて、まとめる',
    desc: fig ? '帯の長さは、1つ1つの項の大きさ。√の中が同じになる項をさがそう' : '√の中が、同じになる項をさがそう',
    ...(order ? { why: whyOrder(p.s) } : {}),
  };
}
const endOf = (v: Rad, solo: boolean): string => (v.every((t) => t.n === 1) ? '√が消えて、1つの数になった！' : v.length > 1 ? 'もう、これ以上まとめられない！' : solo ? '√の中が、いちばん小さい数になった！' : '√のついた項が、1つにまとまった！');

/** 読んだ式を、いちど解いてみる。1手も進まない式・長すぎる式を断る */
function trial(s: string, name: string): void {
  if (mWidth(mx(s)) > 20.5) throw new UserError(`${name}が長すぎます。2つに分けて入れてください`);
  const b = steps();
  const c = new RootCalc(b, s, {});
  b.start(c.line(true));
  c.run();
  const n = b.done({ answer: '' }).S.length;
  if (n < 2) throw new UserError('もう、これ以上計算できない形です。√12×√18 や √8+√18 のような式を入れてください');
  if (n > 31) throw new UserError('途中の式が長くなりすぎます。2つに分けて入れてください');
}

/* ==== calc ==== */

export const calc: Part<Calc> = {
  kind: {
    k: 'calc',
    name: '√をふくむ式',
    group: '√の計算',
    sub: 'かける・わる・たす・ひく・展開',
    form: '{0}',
    f: [{ name: '式', keys: ['root', 'frac', 'paren', 'sq'], size: 'full' }],
    ex: [
      vals('calc', ['√{12}×√{18}']),
      vals('calc', ['√8-√{18}+√{50}']),
      vals('calc', ['(√5+√2)^2']),
      vals('calc', ['2√6×√8÷√3']),
      vals('calc', ['[6/√3]+√{27}']),
      vals('calc', ['(√3+1)(√3-4)']),
      vals('calc', ['√2(√6+3)']),
      vals('calc', ['√2+√3']),
    ],
    note: '$÷2√3$ と打つと、$2√3$ ぜんぶでわる計算になる',
  },
  make: (t, lv) => vals('calc', [[lv1, lv2, lv3, lv4][lv - 1](t)]),
  read(v) {
    const e = rExpr(v.f[0], '式', { root: true });
    const s = nodesStr(v.f[0]);
    /* 「√が消えた」などの言い方が合わなくなるので、√の無い計算は、ここでは受けない */
    if (!s.includes('√')) throw new UserError('√の入った式を入れてください（√12×√18 など）');
    trial(s, '式');
    return { s, e };
  },
  text: (p) => plain(p.s),
  ask: (p) => ({ lines: [ctr(p.s)] }),
  start: (p) => lookOf(p, new RootCalc(steps(), p.s, { fig: true }), true).goal,
  solve(p) {
    const b = steps();
    const c = new RootCalc(b, p.s, { quiz: true, fig: true });
    const fig = c.fig();
    const look = lookOf(p, c, !!fig);
    b.start(c.line(true), { label: '問題の式', desc: look.desc, goal: look.goal, ...(look.why ? { why: look.why } : {}), ...(fig ? { fig } : {}) });
    const v = c.run();
    if (!b.asked) b.ask(choose('計算すると、どれ？', `$${c.answer}$`, [[`$${rMx(v.map((t) => ({ c: { n: -t.c.n, d: t.c.d }, n: t.n })))}$`, '符号を、もう一度たしかめよう'], ['$1$', '1つ前の行から、順に計算してみよう']], undefined, sameRoot));
    return b.done({ answer: `$${c.answer}$`, check: c.check(), doneGoal: endOf(v, c.solo) });
  },
};

/* ==== simp：√の中を簡単に ==== */

interface Simp {
  s: string;
  q: Rat;
}
/** 手が1つだけで、判断のいる所が無かった式（√{46/46} など）につける問い */
const askValue = (ans: string, s: string): ReturnType<typeof choose> => choose(`$√{${s}}$ は、いくつ？`, `$${ans}$`, [['$0$', '2乗すると、√の中の数になる数をさがそう'], [`$√{2}$`, '√の中を、1つの数にしてから考えよう']], undefined, sameRoot);
/** 2乗して、もとの数にもどるかを見る文 */
function backCheck(v: Rad, q: Rat, s: string): string {
  const { c, n } = v[0];
  const x = rnum(v);
  const [N, D] = [c.n * c.n * n, c.d * c.d];
  if (c.d > 1) {
    const top = n === 1 ? `${c.n}^2` : c.n === 1 ? `(√{${n}})^2` : `(${surdMx(c.n, n)})^2`;
    return `2乗してもどすと、$[${top}/${c.d}^2]=[${N}/${D}]${s.includes('.') || N !== q.n ? `=${nMx(q, s.includes('.'))}` : ''}$。√の中の数にもどる！`;
  }
  if (n === 1) return `$${c.n}^2=${c.n * c.n}$ だから、$√{${s}}=${c.n}$ でまちがいない！`;
  if (c.n === 1) return `$√{${n}}${about(x)}$。整数でも、きりのよい小数でもない数だから、√のまま答える。`;
  return `2乗してもどすと、$(${surdMx(c.n, n)})^2=${c.n}^2×${n}=${c.n * c.n}×${n}=${N}$。√の中の数にもどる！`;
}
export const simp: Part<Simp> = {
  kind: {
    k: 'simp',
    name: '√の中を簡単に',
    group: '√の計算',
    sub: '√72 を a√b の形にする',
    form: '√の中の数 {0}\n√の外へ出せる数を、ぜんぶ出す',
    f: [{ name: '√の中の数', keys: ['frac'], ops: '.', size: 'm' }],
    ex: [vals('simp', ['72']), vals('simp', ['[7/9]']), vals('simp', ['0.03']), vals('simp', ['180']), vals('simp', ['49']), vals('simp', ['30'])],
    note: '分数や小数でもよい（$√{[7/9]}$、$√{0.03}$ など）',
  },
  make(t) {
    const f = t.rng();
    if (f < 0.62) return vals('simp', [t.pick([8, 12, 18, 20, 24, 27, 28, 32, 40, 44, 45, 48, 50, 52, 54, 56, 60, 63, 72, 75, 80, 84, 90, 96, 98, 108, 112, 125, 126, 128, 135, 147, 150, 162, 175, 180, 200])]);
    if (f < 0.84) return vals('simp', [until(() => ((n, d) => free(n) && gcd(n, d) === 1 && `[${n}/${d * d}]`)(t.pick([2, 3, 5, 6, 7, 10, 11, 13]), t.pick([2, 3, 4, 5, 6, 7, 10])))]);
    return vals('simp', [t.pick(['0.03', '0.05', '0.02', '0.07', '0.06', '0.11', '0.13', '0.15', '0.08', '0.12', '0.18', '0.2', '0.5'])]);
  },
  read(v) {
    const q = rNum(v.f[0], '√の中の数', { pos: true, max: 100000 });
    if (q.n > 100000 || q.d > 10000) throw new UserError('√の中の数が大きすぎます。もう少し小さい数にしてください');
    return { s: nodesStr(v.f[0]), q };
  },
  text: (p) => `${plain(`√{${p.s}}`)} を簡単にする`,
  ask: (p) => ({ text: '√の中を、できるだけ小さい自然数にする。', lines: [ctr(`√{${p.s}}`)] }),
  start: () => '√の外へ出せる数を、ぜんぶ外へ出す',
  solve(p) {
    const b = steps();
    const c = new RootCalc(b, `√{${p.s}}`, { quiz: true, fig: true, detail: true });
    const fig = c.fig();
    b.start(c.line(true), {
      label: '問題の式',
      desc: p.q.d > 1 ? `√の中が${p.s.includes('.') ? '小数。まず、分数になおす' : '分数。分母と分子に分けて、√をとっていく'}` : `√の中の $${p.s}$ を、かけ算に分けてみよう`,
      goal: '√の外へ出せる数を、ぜんぶ外へ出す',
      why: why(
        '√の中を簡単にするって、どういうこと？',
        '同じ大きさのまま、√の中を**できるだけ小さい自然数**にすること。大きさをくらべたり、まとめたりしやすくなる。',
        [{ lines: ctr(`√{8}=2√2`), note: '見た目はちがうけれど、どちらも約 2.83。同じ数の、2つの書き方だよ' }],
      ),
      ...(fig ? { fig } : {}),
    });
    const v = c.run();
    if (!b.asked) b.ask(askValue(c.answer, p.s));
    /* 小数で聞かれて、√が消えたときは、小数の答えも書きそえる（√0.25 → 1/2 ＝ 0.5） */
    const dec = p.s.includes('.') && v[0].n === 1 && v[0].c.d > 1 && qdecPlaces(v[0].c) !== null ? `（$${nMx(v[0].c, true)}$）` : '';
    return b.done({ answer: `$${c.answer}$${dec}`, check: backCheck(v, p.q, p.s), doneGoal: v[0].n === 1 ? '√が消えて、1つの数になった！' : v[0].c.n === 1 && v[0].c.d === 1 ? 'はじめから、いちばん小さい形だった！' : '√の中が、いちばん小さい数になった！' });
  },
};

/* ==== into：外の数を √ の中へ ==== */

interface Into {
  a: number;
  n: number;
  neg: boolean;
}
export const into: Part<Into> = {
  kind: {
    k: 'into',
    name: '√の中へ入れる',
    group: '√の計算',
    sub: '3√2 を √a の形にする',
    form: '√の外の数 {0}\n√の中の数 {1}\n外の数を、√の中へ入れる',
    f: [
      { name: '√の外の数', ops: '-', size: 's' },
      { name: '√の中の数', ops: '', size: 's' },
    ],
    ex: [vals('into', [3, 2]), vals('into', [2, 5]), vals('into', [5, 3]), vals('into', [-2, 7])],
  },
  make: (t) => {
    const n = t.pick([2, 3, 5, 6, 7, 10, 11]);
    return vals('into', [t.ri(2, n > 6 ? 4 : 7), n]);
  },
  read(v) {
    const a = rInt(v.f[0], '√の外の数', { nz: true, min: -100, max: 100 }),
      n = rInt(v.f[1], '√の中の数', { pos: true, max: 1000 });
    if (Math.abs(a) === 1) throw new UserError('√の外の数は、2 以上（負なら −2 以下）にしてください');
    if (n === 1) throw new UserError('√の中の数は、2 以上にしてください');
    return { a: Math.abs(a), n, neg: a < 0 };
  },
  text: (p) => `${plain(`${p.neg ? '-' : ''}${p.a}√{${p.n}}`)} を √□ の形にする`,
  ask: (p) => ({ text: '外の数を√の中へ入れて、$√a$ の形にする。', lines: [ctr(`${p.neg ? '-' : ''}${p.a}√{${p.n}}`)] }),
  start: () => '外の数を、√の中へ入れる',
  solve(p) {
    const b = steps();
    const sg = p.neg ? '-' : '';
    b.start(calc0(`${sg}@o{#a{${p.a}}}√{@i{#b{${p.n}}}}`), {
      label: '問題の式',
      desc: `$${p.a}√{${p.n}}$ は「$√{${p.n}}$ の $${p.a}$ 倍」${p.neg ? '。前の $-$ は、外に残しておく' : ''}`,
      goal: '外の数を、√の中へ入れる',
      why: why(
        'どんなときに使うの？',
        '√の数の**大きさをくらべる**ときに便利。√の中だけを見れば、どちらが大きいか分かる。',
        [{ lines: [ctr('3√2=√{18}'), ctr('2√5=√{20}')], note: '$18<20$ だから、$3√2<2√5$' }],
      ),
      fig: putInFig(p.a, p.n),
    });
    const N = putIn(b, p.a, p.n, { quiz: true, fig: true, neg: p.neg, from: { a: 'o', n: 'i' } });
    const x = p.a * Math.sqrt(p.n);
    const at3 = Math.sqrt(p.n).toFixed(3);
    const back = simpRoot(N);
    return b.done({
      answer: `$${sg}√{${N}}$`,
      check: free(p.n) && back.k === p.a ? `逆にもどすと、$√{${N}}=√{${p.a}^2×${p.n}}=${p.a}√{${p.n}}$。小数で見ても、$${p.a}×${at3}≒${near(x)}$ と $√{${N}}≒${near(Math.sqrt(N))}$ で同じ！` : `小数で見ると、$${p.a}×${at3}≒${near(x)}$、$√{${N}}≒${near(Math.sqrt(N))}$。同じ大きさ！`,
      doneGoal: '√が1つだけの形になった！',
    });
  },
};

/* ==== rat：分母の有理化 ==== */

interface Ratio {
  s: string;
  n: string;
  d: string;
  /** 分母の √ の中（簡単にしたあと）と、外の数 */
  t: number;
}
export const rat: Part<Ratio> = {
  kind: {
    k: 'rat',
    name: '分母の有理化',
    group: '√の計算',
    sub: '6/√3 の分母から√をなくす',
    form: '分子 {0}\n分母 {1}',
    f: [
      { name: '分子', keys: ['root'], ops: '+-', size: 'l' },
      { name: '分母', keys: ['root'], ops: '+-', size: 'l' },
    ],
    ex: [vals('rat', ['1', '√2']), vals('rat', ['6', '√3']), vals('rat', ['3', '2√6']), vals('rat', ['√2', '3√5']), vals('rat', ['5', '√{12}']), vals('rat', ['√2+1', '√3'])],
    note: '分母は、$√3$ や $2√6$ のように、項が1つのものを入れる',
  },
  make: (t) =>
    until(() => {
      const f = t.rng();
      const n = t.pick([2, 3, 5, 6, 7, 10]);
      let N: string, D: string;
      if (f < 0.16) [N, D] = ['1', r(n)];
      else if (f < 0.42) [N, D] = [String(n * t.ri(1, 4)), r(n)];
      else if (f < 0.6) [N, D] = [r(t.pick([2, 3, 5, 7, 11].filter((x) => x !== n))), r(n)];
      else if (f < 0.8) [N, D] = [String(t.ri(1, 9)), surdMx(t.ri(2, 4), n)];
      else if (f < 0.9) [N, D] = [r(t.pick([2, 3, 5, 7].filter((x) => x !== n))), surdMx(t.ri(2, 3), n)];
      else [N, D] = [String(t.ri(1, 9)), r(t.pick([8, 12, 18, 20, 27, 45]))];
      const v = valueOf(`[${N}/${D}]`);
      return nice(v, { c: 12, n: 70, d: 30 }) && vals('rat', [N, D]);
    }),
  read(v) {
    rExpr(v.f[0], '分子', { root: true });
    rExpr(v.f[1], '分母', { root: true });
    const [n, d] = v.f.map(nodesStr);
    const s = `[${n}/${d}]`;
    const dv = new RootCalc(steps(), d, {}).value;
    if (!dv.length) throw new UserError('分母は、0 でない数にしてください');
    if (dv.length > 1) throw new UserError('分母が √3＋1 のように2つの項の有理化は、高校で習います。分母の項が1つの式を入れてください');
    if (!d.includes('√')) throw new UserError('分母に√がありません。√3 や 2√5 のような分母を入れてください');
    trial(s, '式');
    return { s, n, d, t: dv[0].n };
  },
  text: (p) => plain(p.s),
  ask: (p) => ({ text: '分母を有理化する。', lines: [ctr(p.s)] }),
  start: () => '分母に√の無い形にする',
  solve(p) {
    const b = steps();
    const c = new RootCalc(b, p.s, { quiz: true, fig: true });
    const fig = c.fig();
    b.start(c.line(true), {
      label: '問題の式',
      desc: p.t > 1 ? `分母に $${p.d}$ がある。大きさを変えずに、分母の√をなくしたい` : '分母の√は、はずせる数かな',
      goal: '分母に√の無い形にする',
      ...(fig ? { fig } : {}),
    });
    const v = c.run();
    /* 分子が 0 のときは、答えも 0。「0 になる」をまちがいの選択肢にできないので、べつの選択肢にする */
    if (!b.asked) b.ask(choose('計算すると、どれ？', `$${c.answer}$`, v.length ? [['$0$', '同じ数でわると、いくつになるかな'], [`$${p.n}$`, `分母の $${p.d}$ でも、わるよ`]] : [[`$${p.d}$`, '$0$ を、どんな数でわっても、$0$ のままだよ'], ['$1$', '$1$ になるのは、分子と分母が同じ数のときだよ']], undefined, sameRoot));
    const x = rnum(v);
    const back = c.answer;
    const one = v.length === 1;
    return b.done({
      answer: `$${back}$`,
      check: one && !p.n.includes('+') && !p.n.includes('-') && p.t > 1 && mWidth(mx(`${back}×${p.d}=${p.n}`)) < 14 ? `答えに分母の $${p.d}$ をかけると、$${back}×${p.d}=${p.n}$。分子にもどる！ 大きさは、約 ${near(x)}。` : c.check(),
      doneGoal: '分母の√が無くなった！',
    });
  },
};
export { primes };
