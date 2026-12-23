/* 計算のくふう（num）と、2けたの数の速算（fast）。
 *
 * num は、打たれた式の形を見て、使える公式を自分でさがす：
 *   和と差の積（99×101）・2乗の公式（98²）・(x+a)(x+b)（101×102）・2乗の差（35²−25²）・2乗の形（57²−2×57×7+7²）・
 *   共通因数（37×23+37×77、2.5²×3−1.5²×3）・分配法則（98×37）・かける順（25×37×4）・となりの数（2026²−2025×2027）
 * 公式がかくれている式も見つける：98²+4×98+4（まん中が 2×98×2）・99×101+1 や 102×98×2（公式が使える積だけ先に）・
 *   (100−1)(100+1)（はじめから公式の形）・50²−49²+48²−47²（2乗の差が2組）
 * 見つからないときは、ふつうに計算する。そのとき「公式が使えない」とは言いきらない（うそになることがあるから）。 */
import { Q, qabs, qadd, qeq, qint, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { AreaFig, fitSize } from '../../figure/areafig.ts';
import type { Scene } from '../../figure/scene.ts';
import { term1, type Term } from '../../kit/algebra.ts';
import { Arith } from '../../kit/arith.ts';
import { choose, steps, why, type Builder, type Ng } from '../../kit/build.ts';
import { calc, calc0, ctr, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { nodesStr, rExpr, rInt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { evalQ, unpar, type E } from '../../math/ast.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import { wrap, type Job, type Part } from './core.ts';
import { flowFig, LD_ROOM, Lfig } from './figs.ts';

const N = (v: Rat | number): string => nMx(v, true);
/** 図に使う、数だけの項 */
const nt = (...a: (Rat | number)[]): Term[] => a.map((v) => term1(v, {}, true));
const q = (v: number): Rat => Q(v);
const sq = (v: Rat): Rat => qmul(v, v);

/* ---- 式の形を読む ---- */

/** ±（数の積）。同じ数の2乗は、同じ数を2回ならべる */
interface Mono1 {
  s: 1 | -1;
  fs: Rat[];
  /** (−98)² のように、かっこの中に負の数があった（符号は、もう s にまとめてある） */
  neg?: true;
}
/** 数だけの部分を読む。(−98) は −98 */
function lit1(e: E): Rat | null {
  const u = unpar(e);
  if (u.k === 'n') return u.v;
  if (u.k === '+' && u.a.length === 1) {
    const v = lit1(u.a[0].e);
    return v && (u.a[0].s < 0 ? qneg(v) : v);
  }
  return null;
}
function monos(e: E): Mono1[] | null {
  const x = unpar(e);
  const one = (t: E, s: 1 | -1): Mono1 | null => {
    const u = unpar(t);
    const v = lit1(u);
    if (v) return v.n < 0 ? { s: -s as 1 | -1, fs: [qneg(v)], neg: true } : { s, fs: [v] };
    if (u.k === '^') {
      const b = lit1(u.b),
        n = unpar(u.n);
      if (!b || n.k !== 'n' || n.v.d !== 1 || n.v.n !== 2) return null;
      return { s, fs: [qabs(b), qabs(b)], ...(b.n < 0 ? { neg: true as const } : {}) };
    }
    if (u.k === '*') {
      const out: Mono1 = { s, fs: [] };
      for (const f of u.a) {
        if (f.o === '/') return null;
        const m = one(f.e, 1);
        if (!m) return null;
        out.fs.push(...m.fs);
        out.s = (out.s * m.s) as 1 | -1;
        if (m.neg) out.neg = true;
      }
      return out;
    }
    return null;
  };
  const ts = x.k === '+' ? x.a.map((t) => one(t.e, t.s)) : [one(x, 1)];
  return ts.every((t): t is Mono1 => !!t && t.fs.every((f) => f.n > 0)) ? ts : null;
}
/** 0 でない数字が、上から何けたか（100 → 1、120 → 2、3.9 → 2） */
const sig = (v: Rat): number => String(Math.abs(v.n)).replace(/^0+|0+$/g, '').length || 1;
const decOk = (v: Rat): boolean => [1, 2, 4, 5, 8, 10, 20, 25, 40, 50, 100, 125, 200, 250, 500, 1000].includes(v.d);
/** その数の近くにある、きりのよい数 */
function nearRound(v: Rat): Rat | null {
  const x = qnum(v);
  if (x <= 0) return null;
  const p = 10 ** Math.floor(Math.log10(x) + 1e-9);
  /* 上から1けた（98 → 100）、だめなら上から2けた（123 → 120） */
  for (const step of [p, p / 10]) {
    const st = Q(Math.round(step * 1e6), 1e6);
    const r = qmul(Q(Math.round(x / step)), st);
    const d = qabs(qsub(v, r));
    if (r.n <= 0 || d.n === 0) continue;
    if (sig(d) === 1 && qnum(d) <= step * 0.31 && (step === p || qnum(d) <= 5 * step)) return r;
    if (step === p && x < 100 * (p / 10) && sig(d) === 1 && qnum(d) <= step * 0.51) return r;
  }
  return null;
}

type Plan =
  /* given は、(100−1)(100+1) のように、はじめから公式の形で打たれたとき */
  | { t: 'pm'; X: Rat; a: Rat; lo: Rat; hi: Rat; first: 'lo' | 'hi'; given?: true }
  | { t: 'sq'; v: Rat; X: Rat; a: Rat; s: 1 | -1; given?: true }
  | { t: 'ab'; X: Rat; a: Rat; b: Rat; p: Rat; q: Rat; given?: true }
  | { t: 'dist'; X: Rat; a: Rat; s: 1 | -1; v: Rat; k: Rat; front: boolean }
  | { t: 'order'; fs: Rat[]; i: number; j: number }
  | { t: 'dsq'; A: Rat; B: Rat; lit?: Rat }
  /* re は、A²±2×A×B+B² の形に書きなおした式（打たれた形とちがうときだけ） */
  | { t: 'psq'; A: Rat; B: Rat; s: 1 | -1; re?: string }
  | { t: 'dsq2'; ps: [Rat, Rat][] }
  /* 式の一部だけに公式が使える。i 番目の項の中の core を先に計算する。k は、いっしょにかかっている数 */
  | { t: 'part'; i: number; core: Core; src: string; k: Rat | null }
  | { t: 'com'; c: Rat; c2: boolean; rest: Mono1[] }
  | { t: 'near'; X: Rat; a: Rat; b: Rat; P: [Rat, Rat]; Q: [Rat, Rat]; flip: boolean }
  | { t: 'plain' };

type Core = Extract<Plan, { t: 'pm' | 'sq' | 'ab' | 'dist' | 'order' }>;

const eqAll = (a: readonly Rat[], b: readonly Rat[]): boolean => a.length === b.length && a.every((x, i) => qeq(x, b[i]));
const sorted = (a: readonly Rat[]): Rat[] => [...a].sort((x, y) => qnum(x) - qnum(y));
const half = (v: Rat): Rat => qmul(v, Q(1, 2));
const isTen = (v: Rat): boolean => v.d === 1 && /^10+$/.test(String(v.n));

/** 3つ以上のかけ算で、先にかけると 10 や 100 になる組 */
function orderOf(fs: Rat[]): Extract<Plan, { t: 'order' }> | null {
  if (fs.length < 3) return null;
  for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) if (isTen(qmul(fs[i], fs[j])) && fs[i].n !== 1 && fs[j].n !== 1) return { t: 'order', fs, i, j };
  return null;
}
function planOf(ms: Mono1[] | null): Plan {
  if (!ms) return { t: 'plain' };
  if (ms.length === 1) {
    const { fs, s } = ms[0];
    if (s < 0) return partOf(ms);
    if (fs.length === 2) {
      const [x, y] = fs;
      if (qeq(x, y)) {
        const X = nearRound(x);
        if (!X || sig(x) === 1) return { t: 'plain' };
        const d = qsub(x, X);
        return { t: 'sq', v: x, X, a: qabs(d), s: d.n < 0 ? -1 : 1 };
      }
      if (sig(x) === 1 || sig(y) === 1) {
        /* 98×3 や 102×4：片方が 100 や 1000 のすぐ近くなら、分けてかける */
        for (const [i, v] of fs.entries()) {
          const r = nearRound(v),
            k = fs[1 - i];
          if (r && isTen(r) && r.n >= 100 && qnum(qabs(qsub(v, r))) <= 5 && !isTen(k) && k.n !== 1) return { t: 'dist', X: r, a: qabs(qsub(v, r)), s: qnum(v) < qnum(r) ? -1 : 1, v, k, front: i === 0 };
        }
        return { t: 'plain' };
      }
      const X = half(qadd(x, y)),
        a = qabs(half(qsub(x, y)));
      if (sig(X) <= (qint(X) && X.n < 1000 ? 2 : 1) && sig(a) === 1 && qnum(a) * 3.4 <= qnum(X) && (sig(X) === 1 || qnum(a) * 8 <= qnum(X)) && nMx(X).endsWith('0') === (X.d === 1 && X.n >= 10))
        return { t: 'pm', X, a, lo: qsub(X, a), hi: qadd(X, a), first: qnum(x) < qnum(y) ? 'lo' : 'hi' };
      /* どちらも同じ、きりのよい数の近くか */
      const bases = [nearRound(x), nearRound(y)].filter((r): r is Rat => !!r && sig(r) === 1);
      const tens = x.d === 1 && y.d === 1 && x.n < 100 && y.n < 100 && Math.floor(x.n / 10) === Math.floor(y.n / 10) ? Q(Math.floor(x.n / 10) * 10) : null;
      if (tens && (x.n % 10) + (y.n % 10) === 10) return { t: 'ab', X: tens, a: qsub(x, tens), b: qsub(y, tens), p: x, q: y };
      for (const B of bases) {
        const u = qsub(x, B),
          v = qsub(y, B);
        if (u.n && v.n && qnum(qabs(u)) <= qnum(B) * 0.12 && qnum(qabs(v)) <= qnum(B) * 0.12) return { t: 'ab', X: B, a: u, b: v, p: x, q: y };
      }
      if (tens && tens.n && x.n % 10 <= 5 && y.n % 10 <= 5) return { t: 'ab', X: tens, a: qsub(x, tens), b: qsub(y, tens), p: x, q: y };
      /* 片方だけが、きりのよい数の近く */
      const near = ([x, y] as const).map((v, i) => ({ v, i, r: nearRound(v) })).filter((z) => z.r && sig(z.r) === 1 && qnum(qabs(qsub(z.v, z.r))) <= qnum(z.r) * 0.11);
      near.sort((m, n) => Math.abs(qnum(m.v) / qnum(m.r!) - 1) - Math.abs(qnum(n.v) / qnum(n.r!) - 1));
      if (near.length) {
        const { v, i, r } = near[0];
        const d = qsub(v, r!);
        return { t: 'dist', X: r!, a: qabs(d), s: d.n < 0 ? -1 : 1, v, k: fs[1 - i], front: i === 0 };
      }
      return { t: 'plain' };
    }
    return orderOf(fs) ?? partOf(ms);
  }
  if (ms.length === 3) {
    const p = psqOf(ms);
    if (p) return p;
  }
  /* 2乗の差が、2組・3組 */
  if (ms.length >= 4 && ms.length % 2 === 0 && ms.every((m, i) => m.s === (i % 2 ? -1 : 1) && rootOf(m, false)))
    return { t: 'dsq2', ps: ms.flatMap((m, i) => (i % 2 ? [] : [[m.fs[0], ms[i + 1].fs[0]] as [Rat, Rat]])) };
  if (ms.length === 2 && ms[0].s !== ms[1].s) {
    const [p, m] = ms;
    if (p.s > 0 && p.fs.length === 2 && m.fs.length === 2) {
      const pq = eqAll(p.fs, [p.fs[1], p.fs[0]]),
        mq = eqAll(m.fs, [m.fs[1], m.fs[0]]);
      if (pq && mq && qnum(p.fs[0]) !== qnum(m.fs[0])) return { t: 'dsq', A: p.fs[0], B: m.fs[0] };
      /* X²−(X−a)(X+a)、(X−a)(X+a)−(X−b)(X+b) */
      if (qeq(qadd(p.fs[0], p.fs[1]), qadd(m.fs[0], m.fs[1])) && !eqAll(sorted(p.fs), sorted(m.fs))) {
        const X = half(qadd(p.fs[0], p.fs[1]));
        const a = qabs(qsub(X, p.fs[0])),
          b = qabs(qsub(X, m.fs[0]));
        if (decOk(X) && qnum(X) > 10 && qnum(a) < 10 && qnum(b) < 10) return { t: 'near', X, a, b, P: [p.fs[0], p.fs[1]], Q: [m.fs[0], m.fs[1]], flip: false };
      }
    }
    if (p.s > 0 && p.fs.length === 2 && qeq(p.fs[0], p.fs[1]) && m.fs.length === 1 && m.fs[0].d === 1) {
      const r = Math.sqrt(m.fs[0].n);
      if (Number.isInteger(r) && r > 0 && qnum(p.fs[0]) !== r && (sig(qadd(p.fs[0], q(r))) === 1 || sig(qsub(p.fs[0], q(r))) === 1)) return { t: 'dsq', A: p.fs[0], B: q(r), lit: m.fs[0] };
    }
  }
  /* 共通因数 */
  const cand = [...ms[0].fs].sort((a, b) => qnum(b) - qnum(a));
  for (const c of cand) {
    if (qeq(c, Q(1))) continue;
    if (ms.every((m) => m.fs.some((f) => qeq(f, c)))) {
      const rest = ms.map((m) => {
        const i = m.fs.findIndex((f) => qeq(f, c));
        const fs = m.fs.filter((_, k) => k !== i);
        return { s: m.s, fs: fs.length ? fs : [Q(1)] };
      });
      return { t: 'com', c, c2: false, rest };
    }
  }
  return partOf(ms);
}
/** 何の2乗か。lit なら、4 や 9 のような、2乗の形で書かれていない数も見る */
function rootOf(m: Mono1, lit: boolean): Rat | null {
  if (m.fs.length === 2 && qeq(m.fs[0], m.fs[1])) return m.fs[0];
  if (!lit || m.fs.length !== 1 || m.fs[0].d !== 1) return null;
  const r = Math.round(Math.sqrt(m.fs[0].n));
  return r * r === m.fs[0].n ? Q(r) : null;
}
/** A²±2AB+B²。項の順がちがっても、まん中が 4×98 のようにまとめて書かれていても、見つける */
function psqOf(ms: Mono1[]): Extract<Plan, { t: 'psq' }> | null {
  for (const [i, j, k] of [
    [0, 2, 1],
    [0, 1, 2],
    [1, 2, 0],
  ]) {
    let A = rootOf(ms[i], true),
      B = rootOf(ms[j], true);
    if (!A || !B || qeq(A, B) || ms[i].s < 0 || ms[j].s < 0 || !(rootOf(ms[i], false) || rootOf(ms[j], false))) continue;
    if (!qeq(ms[k].fs.reduce(qmul, Q(1)), qmul(q(2), qmul(A, B)))) continue;
    if (qnum(A) < qnum(B) && (ms[k].s < 0 || k !== 1)) [A, B] = [B, A];
    const re = `${N(A)}^2${ms[k].s < 0 ? '-' : '+'}2×${N(A)}×${N(B)}+${N(B)}^2`;
    return { t: 'psq', A, B, s: ms[k].s, ...(re === sumStr(ms) ? {} : { re }) };
  }
  return null;
}
/** 式の一部だけに、公式が使えるか（−99×101、102×98×2、99×101+1） */
function partOf(ms: Mono1[]): Plan {
  const found: Extract<Plan, { t: 'part' }>[] = [];
  ms.forEach((m, i) => {
    if (m.fs.length < 2) return;
    /* 3つ以上のかけ算は、かける順だけを見る（planOf に聞くと、ここにもどってきて終わらない） */
    const whole: Plan = m.fs.length > 2 ? (orderOf(m.fs) ?? { t: 'plain' }) : planOf([{ s: 1, fs: m.fs }]);
    if (whole.t === 'pm' || whole.t === 'sq' || whole.t === 'ab' || (ms.length === 1 && (whole.t === 'dist' || whole.t === 'order'))) return void found.push({ t: 'part', i, core: whole, src: monoStr({ s: 1, fs: m.fs }), k: null });
    if (m.fs.length !== 3 || whole.t !== 'plain' ) return;
    for (const [a, b, c] of [
      [0, 1, 2],
      [1, 2, 0],
      [0, 2, 1],
    ]) {
      const p = planOf([{ s: 1, fs: [m.fs[a], m.fs[b]] }]);
      if (p.t === 'pm' || p.t === 'sq') return void found.push({ t: 'part', i, core: p, src: monoStr({ s: 1, fs: [m.fs[a], m.fs[b]] }), k: m.fs[c] });
    }
  });
  /* ほかの項が数だけのときに使う。公式の所が2つも3つもある式は、順に計算したほうが分かりやすい */
  const alone = ms.length > 1 || ms[0].s < 0 || ms[0].fs.length === 3;
  return alone && found.length === 1 && ms.length <= 3 && ms.every((m, i) => i === found[0].i || m.fs.length === 1) ? found[0] : { t: 'plain' };
}
/** はじめから、(100−1)(100+1) や (100+3)² の形で打たれた式 */
function givenOf(e: E): Core | null {
  const x = unpar(e);
  const sum2 = (t: E): { A: Rat; c: Rat } | null => {
    const u = unpar(t);
    if (u.k !== '+' || u.a.length !== 2 || u.a[0].s < 0) return null;
    const [A, B] = u.a.map((z) => lit1(z.e));
    if (!A || !B || A.n <= 0 || B.n <= 0 || sig(A) !== 1 || sig(B) !== 1 || qnum(B) * 4 > qnum(A)) return null;
    return { A, c: qmul(Q(u.a[1].s), B) };
  };
  const two = x.k === '*' && x.a.length === 2 && x.a.every((f) => f.o !== '/') ? x.a.map((f) => f.e) : x.k === '^' && qeq(lit1(x.n) ?? Q(0), Q(2)) ? [x.b, x.b] : null;
  if (!two) return null;
  const [u, v] = two.map(sum2);
  if (!u || !v || !qeq(u.A, v.A)) return null;
  const X = u.A;
  if (qeq(u.c, v.c)) return { t: 'sq', v: qadd(X, u.c), X, a: qabs(u.c), s: u.c.n < 0 ? -1 : 1, given: true };
  if (qeq(u.c, qneg(v.c))) return { t: 'pm', X, a: qabs(u.c), lo: qsub(X, qabs(u.c)), hi: qadd(X, qabs(u.c)), first: u.c.n < 0 ? 'lo' : 'hi', given: true };
  return { t: 'ab', X, a: u.c, b: v.c, p: qadd(X, u.c), q: qadd(X, v.c), given: true };
}
/** かっこの中に、たし算・ひき算があるか */
const hasSum = (e: E): boolean => {
  const go = (x: E, top: boolean): boolean => (x.k === '(' ? go(x.e, false) : x.k === '+' ? (!top && x.a.length > 1) || x.a.some((t) => go(t.e, false)) : x.k === '*' ? x.a.some((f) => go(f.e, false)) : x.k === '^' ? go(x.b, false) : false);
  return go(e, true);
};

/* ---- 書き方 ---- */

const monoStr = (m: Mono1): string => {
  const out: string[] = [];
  for (let i = 0; i < m.fs.length; i++) {
    if (i + 1 < m.fs.length && qeq(m.fs[i], m.fs[i + 1])) {
      out.push(`${N(m.fs[i])}^2`);
      i++;
    } else out.push(N(m.fs[i]));
  }
  return out.join('×');
};
const sumStr = (ms: readonly Mono1[]): string => ms.map((m, i) => (m.s < 0 ? '-' : i ? '+' : '') + monoStr(m)).join('');
const valOf = (ms: readonly Mono1[]): Rat => ms.reduce((a, m) => qadd(a, qmul(Q(m.s), m.fs.reduce(qmul, Q(1)))), Q(0));

/* ---- 公式をえらぶ問い ---- */

const FORM = {
  pm: ['和と差の積', '(x+a)(x-a)=x^2-a^2'],
  sq: ['和の平方の公式', '(x+a)^2=x^2+2ax+a^2'],
  sqm: ['差の平方の公式', '(x-a)^2=x^2-2ax+a^2'],
  ab: ['積の形の公式', '(x+a)(x+b)=x^2+(a+b)x+ab'],
  dsq: ['2乗の差の因数分解', 'x^2-a^2=(x+a)(x-a)'],
  psq: ['2乗の形の因数分解', 'x^2+2ax+a^2=(x+a)^2'],
  psqm: ['2乗の形の因数分解', 'x^2-2ax+a^2=(x-a)^2'],
  com: ['共通因数でくくる', 'mx+my=m(x+y)'],
  comm: ['共通因数でくくる', 'mx-my=m(x-y)'],
  dist: ['分配法則', '(a+b)c=ac+bc'],
  distm: ['分配法則', '(a-b)c=ac-bc'],
} as const;
type FKey = keyof typeof FORM;
const WHY_NG: Partial<Record<FKey, string>> = {
  pm: '和と差の積は、きりのよい数から**同じだけ**大きい数と小さい数のかけ算で使うよ',
  sq: '2乗の公式は、**同じ数**を2回かけるときに使うよ',
  sqm: '2乗の公式は、**同じ数**を2回かけるときに使うよ',
  dsq: '2乗の差は、「何かの2乗−何かの2乗」の形で使うよ。式の形をよく見よう',
  psq: 'まん中に「2×○×△」があるときの公式だよ。項の数を数えてみよう',
  psqm: 'まん中に「2×○×△」があるときの公式だよ。項の数を数えてみよう',
  com: 'どの項にも同じ数がかかっているかな？',
  comm: 'どの項にも同じ数がかかっているかな？',
};
function pickForm(b: Builder, key: FKey, ngs: FKey[], desc: string, o: { why?: Why; fig?: Scene; extra?: Partial<Record<FKey, string>> } = {}): void {
  b.add(ctr(FORM[key][1]), {
    label: '使う公式をえらぶ',
    goal: '式の形を見て、使える公式をさがす',
    desc,
    quiz: choose(
      '式の形を見て、どの公式を使う？',
      `$${FORM[key][1]}$`,
      ngs.map((k) => [`$${FORM[k][1]}$`, o.extra?.[k] ?? WHY_NG[k] ?? '式の形と、公式の形をくらべてみよう'] as Ng),
    ),
    why: o.why,
    fig: o.fig,
    fresh: true,
  });
}
const whyRound = (X: Rat): Why =>
  why(
    `なぜ、${N(X)} で考えるの？`,
    `$${N(X)}$ は、2乗しても、ほかの数にかけても、けたをずらすだけで計算できる「きりのよい数」だから。`,
    [
      { lines: [ctr(`${N(X)}^2=${N(sq(X))}`), ctr(`${N(X)}×7=${N(qmul(X, Q(7)))}`)], note: '暗算でできる' },
      { text: 'もとの数を「きりのよい数」と「小さい数」に分けると、のこりは小さい数の計算だけになる。' },
    ],
  );

/* ---- 解く ---- */

function calcUp(b: Builder, rows: string[], ans: string, o: { desc: string; ng: (Ng | null | false)[]; figs?: (Scene | undefined)[]; why?: Why; goal?: string; label?: string; mid?: [string, string] }): void {
  b.group({ label: o.label ?? '計算する', goal: o.goal ?? '残った、かんたんな計算をする', desc: o.desc, quiz: chooseVal('計算すると、いくつ？', `$${ans}$`, o.ng) });
  rows.forEach((r, i) => b.step(calc(r), { label: i === rows.length - 1 ? '答えを出す' : (o.mid?.[0] ?? '1つずつ計算する'), desc: i === rows.length - 1 ? o.desc : (o.mid?.[1] ?? '2乗とかけ算を、先に計算する'), fig: o.figs?.[i], why: i === 0 ? o.why : undefined }));
}
/** 別の方法で確かめる：片方の数を、位で分けてかける */
function checkMul(x: Rat, y: Rat): string {
  const v = qnum(y);
  const p = 10 ** Math.floor(Math.log10(v) + 1e-9);
  const hi = qmul(Q(Math.floor(v / p + 1e-9)), Q(Math.round(p * 1e6), 1e6)),
    lo = qsub(y, hi);
  const all = N(qmul(x, y));
  if (!lo.n) return `ふつうに計算しても、$${N(x)}×${N(y)}=${all}$ で同じ`;
  return `$${N(y)}$ を $${N(hi)}$ と $${N(lo)}$ に分けてかけても、$${N(qmul(x, hi))}+${N(qmul(x, lo))}=${all}$ で同じ`;
}

function solvePM(b: Builder, p: Extract<Plan, { t: 'pm' }>): string {
  const { X, a, lo, hi } = p;
  const xs = N(X),
    as = N(a);
  const cols = nt(X, a),
    rows = nt(X, qneg(a));
  const A = new AreaFig(rows, cols, { noTiles: true });
  pickForm(b, 'pm', ['sq', 'com', 'sqm'], p.given ? `かっこの中は、どちらも $${xs}$ と $${as}$。$+$ と $-$ だけがちがう` : `$${N(lo)}$ は $${xs}$ より $${as}$ 小さく、$${N(hi)}$ は $${xs}$ より $${as}$ 大きい。まん中が、きりのよい数`, { why: whyRound(X) });
  const order = p.first === 'lo' ? ['-', '+'] : ['+', '-'];
  if (!p.given) b.add(calc(`(#a{${xs}}${order[0]}#c{${as}})(#a{${xs}}${order[1]}#c{${as}})`), {
    label: 'きりのよい数で書く',
    goal: `$${xs}$ を使って、公式の形に書きなおす`,
    desc: `$${N(lo)}=${xs}-${as}$、$${N(hi)}=${xs}+${as}$ と書ける`,
    quiz: chooseVal('公式の使える形に書くと、どれ？', `$(${xs}${order[0]}${as})(${xs}${order[1]}${as})$`, [
      [`$(${xs}-${as})^2$`, `かける2つの数は、同じ数かな？ $${N(hi)}$ は、$${xs}$ より大きいよ`],
      [`$(${xs}+${as})^2$`, `かける2つの数は、同じ数かな？ $${N(lo)}$ は、$${xs}$ より小さいよ`],
      [`$(${xs}-${as})(${xs}+${N(qmul(a, Q(2)))})$`, `$${N(hi)}$ は、$${xs}$ よりいくつ大きい？`],
    ]),
    fig: A.view({ cut: 'none' }),
  });
  const ansV = qsub(sq(X), sq(a)),
    ans = N(ansV);
  const g = A.view({ swing: 1, cellT: (i, j) => (i || j ? null : `${xs}^2`) });
  const g1 = hideHole(g, `-${as}^2`);
  b.add(calc(`#a{${xs}}^2-#c{${as}}^2`), {
    label: '公式にあてはめる',
    goal: '和と差の積の公式で、2乗の差にする',
    desc: `長方形のはしを切って下に動かすと、1辺 $${xs}$ の正方形から、角の $${as}^2$ が欠けた形になる`,
    quiz: chooseVal('公式にあてはめると、どれ？', `$${xs}^2-${as}^2$`, [
      [`$${xs}^2+${as}^2$`, '図の角は、足りないかな？ あまっているかな？'],
      [`$${xs}^2-2×${xs}×${as}+${as}^2$`, `それは $(${xs}-${as})^2$ の公式だよ`],
      [`$${xs}^2-${as}$`, `欠けた角は、1辺が $${as}$ の正方形だよ`],
      [`$${xs}^2-2×${as}$`, `$${as}^2$ は、$${as}×${as}$ のことだよ`],
    ]),
    fig: g1,
    tween: ((f) => (t: number) => hideHole(f(t), `-${as}^2`))(A.swinging(g)),
    ms: 1900,
    why: whySwing(p, A),
  });
  calcUp(b, [`${N(sq(X))}-${N(sq(a))}`, ans], ans, {
    desc: `$${N(sq(X))}$ から $${N(sq(a))}$ をひくと、$${ans}$`,
    ng: [
      [`$${N(qadd(sq(X), sq(a)))}$`, 'ひき算だよ。角が欠けている分をひこう'],
      !qeq(a, Q(1)) && [`$${N(qsub(sq(X), qmul(a, Q(2))))}$`, `$${as}^2$ は、$${as}$ を2倍した数ではないよ`],
      [`$${N(qsub(sq(X), qmul(sq(a), Q(10))))}$`, 'ひく数の位を、たしかめよう'],
      [`$${N(qsub(ansV, qmul(X, Q(1))))}$`, `$${N(sq(X))}$ から、いくつひくのかな？`],
    ],
    figs: [A.view({ swing: 1 }), A.view({ swing: 1 })],
  });
  return ans;
}
/** 欠けた角の文字だけを、計算する前の形（−1²）にする */
function hideHole(s: Scene, v: string): Scene {
  return { ...s, els: s.els.map((e) => (e.k === 'txt' && /^-[\d.]+$/.test(e.v) ? { ...e, v } : e)) };
}
function whySwing(p: Extract<Plan, { t: 'pm' }>, A: AreaFig): Why {
  const xs = N(p.X),
    as = N(p.a);
  return why(
    `${N(p.lo)}×${N(p.hi)} が ${xs}²−${as}² になるのは、なぜ？`,
    `よこのはしの細い長方形を切って、下につける。すると、1辺 $${xs}$ の正方形に、あと角の $${as}×${as}$ だけ足りない形になる。`,
    [
      { play: [A.view({ swing: 0 }), A.view({ swing: 1 })], note: '切って動かしただけなので、面積は変わらない' },
      { lines: [calc0(`(${xs}-${as})(${xs}+${as})`), calc(`${xs}^2+${xs}×${as}-${as}×${xs}-${as}^2`), calc(`${xs}^2-${as}^2`)], note: `まん中の $${xs}×${as}$ は、たしてひくので消える` },
    ],
  );
}

function solveSq(b: Builder, p: Extract<Plan, { t: 'sq' }>): string {
  const { X, a, s, v } = p;
  const xs = N(X),
    as = N(a),
    pm = s < 0 ? '-' : '+';
  const T = nt(X, qmul(Q(s), a));
  const A = new AreaFig(T, T, { noTiles: true });
  pickForm(b, s < 0 ? 'sqm' : 'sq', ['pm', 'com'], p.given ? `$${xs}${pm}${as}$ の、ぜんたいを2乗している` : `$${N(v)}$ は、きりのよい数 $${xs}$ より $${as}$ だけ${s < 0 ? '小さい' : '大きい'}`, { why: whyRound(X), extra: { pm: 'かけている2つの数は、同じ数だね。2乗の公式をさがそう', com: '項が1つだけの式だよ。2乗の形に目をつけよう' } });
  if (!p.given) b.add(calc(`(#a{${xs}}${pm}#c{${as}})^2`), {
    label: 'きりのよい数で書く',
    goal: `$${xs}$ を使って、公式の形に書きなおす`,
    desc: `$${N(v)}=${xs}${pm}${as}$ と書ける`,
    quiz: chooseVal(`$${N(v)}^2$ を、公式の形に書くと？`, `$(${xs}${pm}${as})^2$`, [
      [`$(${xs}${s < 0 ? '+' : '-'}${as})^2$`, `$${N(v)}$ は、$${xs}$ より大きい？ 小さい？`],
      [`$${xs}^2${pm}${as}^2$`, `2乗するのは、$${N(v)}$ ぜんたい。かっこに入れて考えよう`],
      [`$(${xs}+${as})(${xs}-${as})$`, 'かける2つの数は、どちらも同じ数だよ'],
    ]),
    fig: A.view({ cut: 'none' }),
  });
  const v1 = sq(X),
    v2 = qmul(Q(2), qmul(X, a)),
    v3 = sq(a);
  const ansV = sq(v),
    ans = N(ansV);
  const un = A.view({ cellT: (i, j) => (i + j === 0 ? `${xs}^2` : i + j === 2 ? `${as}^2` : `${xs}×${as}`) });
  const naive = s < 0 ? qsub(v1, v3) : qadd(v1, v3);
  b.add(calc(`#a{${xs}}^2${pm}2×#a{${xs}}×#c{${as}}+#c{${as}}^2`), {
    label: '公式にあてはめる',
    goal: '2乗の公式で、3つの項に分ける',
    desc: s < 0 ? `$${xs}×${as}$ の帯を2本ひくと、角を2回ひいてしまう。だから $${as}^2$ をたしてもどす` : `$${xs}^2$ の正方形と、$${xs}×${as}$ の長方形が2つ、角の $${as}^2$ に分かれる`,
    quiz: chooseVal('公式にあてはめると、どれ？', `$${xs}^2${pm}2×${xs}×${as}+${as}^2$`, [
      [`$${xs}^2${pm}${as}^2$`, `図を見よう。$${xs}×${as}$ の長方形が、${s < 0 ? 'まだひかれていない' : 'まだ残っている'}よ`],
      [`$${xs}^2${pm}${xs}×${as}+${as}^2$`, `$${xs}×${as}$ の長方形は、図の中にいくつある？`],
      s < 0 && [`$${xs}^2-2×${xs}×${as}-${as}^2$`, '角は2回ひいてしまうので、最後はどうするとよいかな？'],
    ]),
    fig: un,
    why: whySquare(p),
  });
  calcUp(b, [`${N(v1)}${pm}${N(v2)}+${N(v3)}`, ans], ans, {
    desc: `$${N(v1)}${pm}${N(v2)}+${N(v3)}=${ans}$`,
    ng: [
      [`$${N(naive)}$`, `まん中の $2×${xs}×${as}$ を、わすれていないかな？`],
      [`$${N(qadd(qadd(v1, qmul(Q(s), half(v2))), v3))}$`, `まん中は、$${xs}×${as}$ の**2倍**だよ`],
      [`$${N(qsub(qadd(v1, qmul(Q(s), v2)), v3))}$`, `最後の $${as}^2$ は、ひくのではなくて、どうする？`],
    ],
    figs: [A.view(), A.view()],
  });
  return ans;
}
function whySquare(p: Extract<Plan, { t: 'sq' }>): Why {
  const xs = N(p.X),
    as = N(p.a);
  const T = nt(p.X, qmul(Q(p.s), p.a));
  const A = new AreaFig(T, T, { noTiles: true });
  const pm = p.s < 0 ? '-' : '+';
  return why(
    `${N(p.v)}² は、${xs}²${p.s < 0 ? '−' : '＋'}${as}² ではないの？`,
    `$${xs}^2$ と $${as}^2$ だけでは、$${xs}×${as}$ の長方形2つ分が${p.s < 0 ? 'あまってしまう' : '足りない'}。`,
    [
      { fig: A.view(), note: '4つの部分に分けて見ると、まん中が2つある' },
      { lines: [calc0(`(2${pm}1)^2=${p.s < 0 ? 1 : 9}`), calc0(`2^2${pm}1^2=${p.s < 0 ? 3 : 5}`)], note: '小さい数でためしても、ちがう数になる' },
    ],
  );
}

function solveAB(b: Builder, p: Extract<Plan, { t: 'ab' }>): string {
  const { X, a, b: c } = p;
  const xs = N(X);
  const sg = (v: Rat): string => (v.n < 0 ? `-${N(qabs(v))}` : `+${N(v)}`);
  const inn = (v: Rat): string => (v.n < 0 ? `(${N(v)})` : N(v));
  const A = new AreaFig(nt(X, a), nt(X, c), { noTiles: true });
  const mid = qadd(a, c),
    end = qmul(a, c);
  const ansV = qmul(p.p, p.q),
    ans = N(ansV);
  pickForm(b, 'ab', ['pm', 'sq', 'com'], `$${N(p.p)}$ も $${N(p.q)}$ も、$${xs}$ に近い。$${xs}$ とのちがいは $${N(qabs(a))}$ と $${N(qabs(c))}$`, { why: whyRound(X) });
  if (!p.given) b.add(calc(`(#a{${xs}}#c{${sg(a)}})(#a{${xs}}#d{${sg(c)}})`), {
    label: 'きりのよい数で書く',
    goal: `$${xs}$ を使って、公式の形に書きなおす`,
    desc: `$${N(p.p)}=${xs}${sg(a)}$、$${N(p.q)}=${xs}${sg(c)}$ と書ける`,
    quiz: chooseVal('公式の使える形に書くと、どれ？', `$(${xs}${sg(a)})(${xs}${sg(c)})$`, [
      [`$(${xs}${sg(qneg(a))})(${xs}${sg(qneg(c))})$`, `$${xs}$ より大きいか、小さいかを、1つずつ見よう`],
      [`$(${xs}${sg(a)})^2$`, 'かける2つの数は、同じ数かな？'],
      [`$${xs}^2${sg(end)}$`, `$${xs}×$ の項が、まだ残っているよ。まずは2つのかっこで書こう`],
    ]),
    fig: A.view({ cut: 'none' }),
  });
  const un = A.view({ cellT: (i, j) => (i + j === 0 ? `${xs}^2` : i && j ? `${N(qabs(a))}×${N(qabs(c))}` : `${xs}×${N(qabs(i ? a : c))}`) });
  b.add(calc(`#a{${xs}}^2+\\{#c{${N(a)}}+#d{${inn(c)}}\\}×#a{${xs}}+#c{${inn(a)}}×#d{${inn(c)}}`), {
    label: '公式にあてはめる',
    goal: '和と積を使って、3つの項に分ける',
    desc: `まん中は $${N(a)}$ と $${N(c)}$ の**和**、おわりは**積**`,
    quiz: chooseVal('公式にあてはめると、どれ？', `$${xs}^2+(${N(a)}+${inn(c)})×${xs}+${inn(a)}×${inn(c)}$`, [
      [`$${xs}^2+${inn(a)}×${inn(c)}×${xs}+(${N(a)}+${inn(c)})$`, '和と積が、入れかわっていないかな？'],
      [`$${xs}^2+${inn(a)}×${inn(c)}$`, `$${xs}×$ の長方形が2つ、残っているよ`],
      [`$${xs}^2+(${N(a)}+${inn(c)})×${xs}+(${N(a)}+${inn(c)})$`, 'おわりは、2つの数の和ではなくて、何だった？'],
    ]),
    fig: un,
    why: why('まん中が和、おわりが積になるのは、なぜ？', `$${xs}$ をかける長方形が2つある。くっつけると、はばが**和**になる。角の長方形は、小さい数どうしの**積**。`, [
      { fig: A.view(), note: `4つの部分に分けて、ぜんぶたす` },
      { lines: [calc0(`${N(a)}×${xs}+${inn(c)}×${xs}`), calc(`\\{${N(a)}+${inn(c)}\\}×${xs}`)], note: '同じ数をかけているので、先にたせる' },
    ]),
  });
  const m = qmul(mid, X);
  calcUp(b, [`${N(sq(X))}${sg(m)}${sg(end)}`, ans], ans, {
    desc: `$${N(sq(X))}${sg(m)}${sg(end)}=${ans}$`,
    ng: [
      [`$${N(qadd(sq(X), end))}$`, `まん中の $${xs}×$ の項を、たしたかな？`],
      [`$${N(qadd(qadd(sq(X), m), mid))}$`, 'おわりは、2つの小さい数の**積**だよ'],
      [`$${N(qadd(qadd(sq(X), qneg(m)), end))}$`, 'まん中の項の符号を、たしかめよう'],
      [`$${N(qsub(qadd(sq(X), m), end))}$`, 'おわりの項の符号を、たしかめよう'],
    ],
    figs: [A.view(), A.view()],
  });
  return ans;
}

function solveDist(b: Builder, p: Extract<Plan, { t: 'dist' }>): string {
  const { X, a, s, v, k } = p;
  const xs = N(X),
    as = N(a),
    ks = N(k),
    pm = s < 0 ? '-' : '+';
  const A = new AreaFig(nt(k), nt(X, qmul(Q(s), a)), { noTiles: true });
  const ansV = qmul(v, k),
    ans = N(ansV);
  const w = (c: string): string => (p.front ? `${c}×${ks}` : `${ks}×${c}`);
  pickForm(b, s < 0 ? 'distm' : 'dist', ['pm', s < 0 ? 'sqm' : 'sq'], `$${N(v)}$ は、きりのよい数 $${xs}$ より $${as}$ だけ${s < 0 ? '小さい' : '大きい'}。$${ks}$ は、そのまま使う`, { why: whyRound(X), extra: { pm: `$${ks}$ は、$${xs}$ の近くの数ではないね。片方だけを分けよう` } });
  b.add(calc(w(`(#a{${xs}}${pm}#c{${as}})`)), {
    label: 'きりのよい数で書く',
    goal: `$${N(v)}$ を、$${xs}$ を使って書く`,
    desc: `$${N(v)}=${xs}${pm}${as}$ と書ける`,
    quiz: chooseVal(`$${N(v)}$ を、きりのよい数で書くと？`, `$${w(`(${xs}${pm}${as})`)}$`, [
      [`$${w(`(${xs}${s < 0 ? '+' : '-'}${as})`)}$`, `$${N(v)}$ は、$${xs}$ より大きい？ 小さい？`],
      p.front ? [`$${xs}${pm}${as}×${ks}$`, 'かっこが無いと、$×$ の計算が先になってしまうよ'] : [`$${ks}×${xs}${pm}${as}$`, 'かっこが無いと、$×$ の計算が先になってしまうよ'],
      [`$${w(xs)}$`, `$${N(v)}$ と $${xs}$ のちがいの分も、わすれないように`],
    ]),
    fig: A.view({ cut: 'none' }),
  });
  const un = A.view({ cellT: (_, j) => (j ? `${as}×${ks}` : `${xs}×${ks}`) });
  b.add(calc(`${w(`#a{${xs}}`)}${pm}${w(`#c{${as}}`)}`), {
    label: '分配法則を使う',
    goal: 'かっこの中の、どの数にもかける',
    desc: `$${ks}$ を、$${xs}$ にも $${as}$ にもかける`,
    quiz: chooseVal('分配法則を使うと、どれ？', `$${w(xs)}${pm}${w(as)}$`, [
      [`$${w(xs)}${pm}${as}$`, `$${ks}$ は、うしろの $${as}$ にもかけよう`],
      [`$${w(xs)}${s < 0 ? '+' : '-'}${w(as)}$`, 'かっこの中の符号を、そのまま使おう'],
    ]),
    fig: un,
    why: why('うしろの数にもかけるのは、なぜ？', `長方形を2つに分けて考える。たて $${ks}$ は、どちらの長方形にもある。`, [{ fig: un, note: s < 0 ? '大きい長方形から、細い長方形をひく' : '2つの長方形の面積をたす' }]),
  });
  calcUp(b, [`${N(qmul(X, k))}${pm}${N(qmul(a, k))}`, ans], ans, {
    mid: ['1つずつ計算する', 'かけ算を、先に計算する'],
    desc: `$${N(qmul(X, k))}${pm}${N(qmul(a, k))}=${ans}$`,
    ng: [
      [`$${N(qadd(qmul(X, k), qmul(Q(s), a)))}$`, `$${ks}$ は、うしろの $${as}$ にもかけよう`],
      [`$${N(qsub(qmul(X, k), qmul(Q(s), qmul(a, k))))}$`, 'たすのか、ひくのか、たしかめよう'],
      [`$${N(qmul(X, k))}$`, 'ちがいの分も、計算に入れよう'],
    ],
    figs: [A.view(), A.view()],
  });
  return ans;
}

const Lab = (A: Rat, B: Rat, st: 0 | 1 | 2, area?: string): ReturnType<typeof Lfig> => {
  const a = N(A),
    b = N(B);
  return Lfig(qnum(A), qnum(B), st, { big: a, small: b, sqBig: st ? undefined : `${a}^2`, sqSmall: st ? undefined : `${b}^2`, diff: `${a}-${b}`, sum: `${a}+${b}`, strip: undefined, area }, st === 0 ? `1辺 ${a} の正方形の中に、1辺 ${b} の正方形がある図` : st === 1 ? `1辺 ${a} の正方形から、1辺 ${b} の正方形をとった、L の形` : `L の形をならべかえた、よこ ${a}＋${b}、たて ${a}−${b} の長方形`);
};
/** c があれば、前に c× をつけたまま進む（共通因数を出したあと） */
function solveDSq(b: Builder, p: Extract<Plan, { t: 'dsq' }>, c?: Rat): string {
  const { A, B } = p;
  const a = N(A),
    bb = N(B),
    h = c ? `${N(c)}×` : '';
  const S = qadd(A, B),
    D = qsub(A, B);
  const neg = D.n < 0;
  const ansV = qmul(qsub(sq(A), sq(B)), c ?? Q(1)),
    ans = N(ansV);
  const whyL = why('2乗の差が、和と差の積になるのは、なぜ？', `大きい正方形から小さい正方形をとると、**L の形**が残る。切ってつなぐと、1つの長方形になる。`, [
    { play: neg ? [Lab(B, A, 0).fig!, Lab(B, A, 1).fig!, Lab(B, A, 2).fig!] : [Lab(A, B, 0).fig!, Lab(A, B, 1).fig!, Lab(A, B, 2).fig!], note: neg ? `長方形の面積は $(${bb}+${a})(${bb}-${a})$。$${a}^2$ のほうが小さいので、答えは負の数` : `よこが $${a}+${bb}$、たてが $${a}-${bb}$ の長方形` },
  ]);
  pickForm(b, 'dsq', ['sqm', c ? 'psq' : 'comm'], `${p.lit ? `$${N(p.lit)}=${bb}^2$ だから、` : ''}「$${a}$ の2乗」から「$${bb}$ の2乗」をひいている`, {
    fig: neg ? undefined : Lab(A, B, 0).fig,
    extra: { sqm: `それは $${a}-${bb}$ の、ぜんたいの2乗の公式だよ` },
  });
  if (p.lit) b.step(calc(`${a}^2-${bb}^2`), { label: '2乗の差で書く', desc: `$${N(p.lit)}$ を $${bb}^2$ と書く` });
  const f1 = neg ? {} : Lab(A, B, 1),
    f2 = neg ? {} : Lab(A, B, 2);
  b.add(calc(`${h}(#a{${a}}+#b{${bb}})×(#a{${a}}-#b{${bb}})`), {
    label: '和と差の積にする',
    goal: '2乗の計算をしないで、かけ算1つにする',
    desc: neg ? '（たした数）×（ひいた数）になる' : `L の形を切ってつなぐと、よこ $${a}+${bb}$、たて $${a}-${bb}$ の長方形になる`,
    quiz: chooseVal('因数分解すると、どれ？', `$${h}(${a}+${bb})(${a}-${bb})$`, [
      [`$${h}(${a}-${bb})^2$`, '図の長方形の、よこの長さを見よう。どちらの辺も差、ではないよ'],
      [`$${h}(${a}+${bb})^2$`, '図の長方形の、たての長さを見よう。どちらの辺も和、ではないよ'],
      [`$${h}(${bb}+${a})(${bb}-${a})$`, 'ひく順番は、もとの式と同じにしよう'],
    ]),
    why: whyL,
    ...f2,
  });
  void f1;
  const rows = [`${h}${N(S)}×${N(D).startsWith('-') ? `(${N(D)})` : N(D)}`, ans];
  b.group({
    label: '計算する',
    goal: 'かっこの中を計算してから、かける',
    desc: `$${N(S)}$ と $${N(D)}$ をかけると、$${N(qmul(S, D))}$${c ? `。さらに $${N(c)}$ をかけて、$${ans}$` : ''}`,
    quiz: chooseVal('計算すると、いくつ？', `$${ans}$`, [
      [`$${N(qmul(sq(D), c ?? Q(1)))}$`, `$(${a}-${bb})^2$ を計算していないかな？`],
      c ? [`$${N(qmul(S, D))}$`, `前の $${N(c)}$ を、かけわすれていないかな？`] : [`$${N(qadd(S, D))}$`, '和と差は、たすのではなくて、かけるよ'],
      [`$${N(qmul(qneg(ansV), Q(1)))}$`, '答えの符号を、たしかめよう'],
      [`$${N(qmul(ansV, Q(10)))}$`, '位を、たしかめよう'],
    ]),
  });
  b.step(calc(rows[0]), { label: 'かっこの中を計算する', desc: `$${a}+${bb}=${N(S)}$、$${a}-${bb}=${N(D)}$`, why: why('2乗をそのまま計算するより、楽なの？', 'かけ算が1回ですむ。しかも、和か差が、きりのよい数になっていることが多い。', [{ lines: [calc0(`${a}^2-${bb}^2=${N(sq(A))}-${N(sq(B))}`), calc0(`${N(S)}×${N(D).startsWith('-') ? `(${N(D)})` : N(D)}`)], note: '上は2乗を2回計算する。下はかけ算が1回' }]), ...(neg ? {} : { fig: relabel(Lab(A, B, 2).fig!, { lb: N(S), ld: N(D) }) }) });
  if (c) b.step(calc(`${N(c)}×${N(qmul(S, D)).startsWith('-') ? `(${N(qmul(S, D))})` : N(qmul(S, D))}`), { label: '長方形の面積を出す', desc: `$${N(S)}×${N(D)}=${N(qmul(S, D))}$` });
  b.step(calc(ans), { label: '答えを出す', desc: `${c ? `$${N(c)}×${N(qmul(S, D))}=${ans}$` : `$${N(S)}×${N(D)}=${ans}$`}`, ...(neg || c ? {} : { fig: relabel(Lab(A, B, 2, ans).fig!, { lb: N(S), ld: N(D) }) }) });
  return ans;
}
/** 図の文字だけを変える */
export function relabel(s: Scene, m: Record<string, string>): Scene {
  return { ...s, els: s.els.map((e) => (e.k === 'txt' && m[e.id] ? { ...e, v: m[e.id], ...(e.id === 'ld' ? { size: fitSize(m.ld, LD_ROOM, 15, 11) } : {}) } : e)) };
}

function solvePSq(b: Builder, p: Extract<Plan, { t: 'psq' }>): string {
  const { A, B, s } = p;
  const a = N(A),
    c = N(B),
    pm = s < 0 ? '-' : '+';
  const T = nt(A, qmul(Q(s), B));
  const F = new AreaFig(T, T, { noTiles: true });
  const S = qadd(A, qmul(Q(s), B)),
    ans = N(sq(S));
  if (p.re) {
    const m = N(qmul(Q(2), qmul(A, B)));
    b.add(calc(p.re), {
      label: '公式の形に書く',
      goal: `まん中が $2×○×△$ になっているか、しらべる`,
      desc: `2乗の数は $${a}^2$ と $${c}^2$${qeq(B, Q(1)) ? '（$1$ は $1^2$）' : ''}。のこりは $2×${a}×${c}=${m}$ で、ぴったり合う`,
      quiz: chooseVal(`$${m}$ になる、$2×○×△$ の形は？`, `$2×${a}×${c}$`, [
        [`$2×${a}×${N(sq(B))}$`, `△ は、2乗する**前**の数だよ`],
        [`$2×${a}×${a}$`, `○ は $${a}$。△ は、もう1つの2乗から見つけよう`],
        [`$2×${N(sq(A))}×${c}$`, `○ は、2乗する**前**の数だよ`],
      ]),
      fig: F.view({ cellT: (i, j) => (i + j === 0 ? `${a}^2` : i + j === 2 ? `${c}^2` : `${a}×${c}`) }),
      why: why('この形に書きなおすのは、なぜ？', '2乗の公式は、**まん中が $2×○×△$** の形。もとの式のままだと、公式が使えることに気づきにくい。', [{ lines: [ctr(`${a}^2=${a}×${a}`), ctr(`${c}^2=${N(sq(B))}`), ctr(`2×${a}×${c}=${m}`)], note: '3つとも、もとの式の中にある' }]),
    });
  }
  pickForm(b, s < 0 ? 'psqm' : 'psq', ['dsq', 'com'], `はじめが $${a}^2$、おわりが $${c}^2$、まん中が $2×${a}×${c}$。2乗の公式の右辺と同じ形`, { extra: { dsq: '項が3つあるよ。まん中の $2×○×△$ に目をつけよう' } });
  b.add(calc(`(#a{${a}}${pm}#c{${c}})^2`), {
    label: '2乗の形にする',
    goal: '3つの項を、1つの2乗にまとめる',
    desc: s < 0 ? `1辺 $${a}$ の正方形から帯を2本ひき、角をたしてもどすと、1辺 $${a}-${c}$ の正方形` : `4つの部分を合わせると、1辺 $${a}+${c}$ の正方形になる`,
    quiz: chooseVal('1つの2乗にまとめると、どれ？', `$(${a}${pm}${c})^2$`, [
      [`$(${a}${s < 0 ? '+' : '-'}${c})^2$`, 'まん中の項の符号を見よう'],
      [`$(${a}+${c})(${a}-${c})$`, '展開すると、まん中の項が消えてしまうよ'],
      [`$${a}^2${pm}${c}^2$`, 'まん中の項も、ちゃんと使おう'],
    ]),
    fig: F.view({ cut: 'none' }),
    why: why('1つの2乗にまとめられるのは、なぜ？', '2乗の公式を、右から左へ逆向きに使う。3つの項が、ちょうど1つの正方形の部分になっている。', [{ fig: F.view(), note: 'まん中の長方形2つと、角の正方形' }, { lines: [calc0(`(${a}${pm}${c})^2`), calc(`${a}^2${pm}2×${a}×${c}+${c}^2`)], note: '展開すると、もとの式にもどる' }]),
  });
  calcUp(b, [`${N(S)}^2`, ans], ans, {
    mid: ['かっこの中を計算する', `$${a}${pm}${c}=${N(S)}$。きりのよい数になった`],
    desc: `$${a}${pm}${c}=${N(S)}$。$${N(S)}^2=${ans}$`,
    goal: 'かっこの中を計算してから、2乗する',
    ng: [
      [`$${N(qmul(S, Q(2)))}$`, `$${N(S)}^2$ は、$${N(S)}×${N(S)}$ だよ`],
      [`$${N(qadd(sq(A), qmul(Q(s), sq(B))))}$`, 'かっこの中を、先に計算しよう'],
      [`$${N(sq(qadd(A, qmul(Q(-s), B))))}$`, 'かっこの中は、たし算？ ひき算？'],
    ],
    why: why('くふうすると、どれだけ楽になるの？', `$${a}^2$、$2×${a}×${c}$、$${c}^2$ の3つを計算しなくても、$${N(S)}^2$ の**1回**ですむ。`, [{ lines: [calc0(`${a}^2${pm}2×${a}×${c}+${c}^2`), calc(`${N(sq(A))}${pm}${N(qmul(Q(2), qmul(A, B)))}+${N(sq(B))}`), calc(ans)], note: 'くふうしないで計算したとき。答えは同じ' }]),
    figs: [new AreaFig(T, T, { noTiles: true, whole: [N(S), N(S)] }).view({ cut: 'none', base: false, alt: `1辺 ${N(S)} の正方形` })],
  });
  return ans;
}

function solveCom(b: Builder, p: Extract<Plan, { t: 'com' }>, src: Mono1[]): string {
  const { c, rest } = p;
  const cs = N(c);
  const single = rest.every((r) => r.fs.length === 1);
  const inner = sumStr(rest);
  const total = valOf(rest),
    ansV = qmul(c, total),
    ans = N(ansV);
  /* 図は、2つの長方形（たてが同じ）だけのとき */
  const cols = single && rest.length === 2 && rest[0].s > 0 && (rest[1].s > 0 || qnum(rest[0].fs[0]) > qnum(rest[1].fs[0])) ? nt(rest[0].fs[0], qmul(Q(rest[1].s), rest[1].fs[0])) : null;
  const F = cols ? new AreaFig(nt(c), cols, { noTiles: true }) : null;
  const un = F ? F.view({ cellT: (_, j) => monoStr({ s: 1, fs: src[j].fs }) }) : undefined;
  const minus = rest[1].s < 0;
  pickForm(b, minus ? 'comm' : 'com', ['sq', 'pm'], `どの項にも $${cs}$ がかかっている`, { fig: un, why: why('同じ数を、前に出せるのは、なぜ？', `$${cs}$ が、どの項にもかかっている。「$${cs}$ が何個あるか」を、先に数えてよい。`, [F ? { fig: un!, note: `たてが同じ $${cs}$ なので、2つの長方形を1つにして考えられる` } : { lines: [calc0(sumStr(src)), calc(`${cs}×(${inner})`)] }, { text: '分配法則を、右から左へ逆向きに使っているよ。' }]) });
  b.add(calc(`#d{${cs}}×(${inner})`), {
    label: '共通な数を前に出す',
    goal: '同じ数をかける計算を、1回にする',
    desc: `$${cs}$ をかっこの前に出して、残りをかっこの中に入れる`,
    quiz: chooseVal('共通な数を前に出すと、どれ？', `$${cs}×(${inner})$`, [
      [`$${cs}×(${sumStr(rest.map((r, i) => (i ? { ...r, s: -r.s as 1 | -1 } : r)))})$`, 'かっこの中の符号を、もとの式とくらべよう'],
      [`$${cs}×${cs}×(${inner})$`, `前に出す $${cs}$ は、1つだけだよ`],
      [`$${inner}$`, `前に出した $${cs}$ も、書いておこう`],
    ]),
    fig: F?.view({ cut: 'none' }),
  });
  if (!single) {
    const pl = planOf(rest);
    if (pl.t === 'dsq') return solveDSq(b, pl, c);
  }
  const t = N(total);
  calcUp(b, [`${cs}×${total.n < 0 ? `(${t})` : t}`, ans], ans, {
    mid: ['かっこの中を計算する', 'かっこの中を、先に計算する'],
    desc: `$${inner}=${t}$。$${cs}×${total.n < 0 ? `(${t})` : t}=${ans}$`,
    goal: 'かっこの中を先に計算して、かける',
    ng: [
      [`$${N(qadd(c, total))}$`, 'かっこの前は、かけ算だよ'],
      [`$${N(qmul(ansV, Q(10)))}$`, '0 の数を、たしかめよう'],
      [`$${t}$`, `前の $${cs}$ を、かけわすれていないかな？`],
    ],
    why: why('くふうすると、どれだけ楽になるの？', `大きい数のかけ算が、${rest.length} 回から **1回**にへる。しかも、$${t}$ をかけるだけ。`, [{ lines: [calc0(sumStr(src)), calc(src.map((r, i) => (r.s < 0 ? '-' : i ? '+' : '') + N(valOf([{ ...r, s: 1 }]))).join('')), calc(ans)], note: 'くふうしないで計算したとき。答えは同じでも、筆算が何回もいる' }]),
    figs: cols ? [new AreaFig(nt(c), cols, { noTiles: true, whole: [cs, t] }).view({ cut: 'none', base: false, alt: `たて ${cs}、よこ ${t} の長方形` })] : [],
  });
  return ans;
}

function solveOrder(b: Builder, p: Extract<Plan, { t: 'order' }>): string {
  const { fs, i, j } = p;
  const others = fs.filter((_, k) => k !== i && k !== j);
  const ten = qmul(fs[i], fs[j]);
  const ans = N(fs.reduce(qmul, Q(1)));
  const o = others.map(N).join('×');
  b.add(calc(`(#c{${N(fs[i])}}×#c{${N(fs[j])}})×${o}`), {
    label: 'かける順を変える',
    goal: 'かけて、きりのよい数になる組をさがす',
    desc: `$${N(fs[i])}×${N(fs[j])}=${N(ten)}$ になる組を、先にかける`,
    quiz: choose('どの2つを、先にかけると楽？', `$${N(fs[i])}$ と $${N(fs[j])}$`, others.slice(0, 1).flatMap((x) => [[`$${N(fs[i])}$ と $${N(x)}$`, 'かけた数が、10 や 100 になる組はないかな？'] as Ng, [`$${N(fs[j])}$ と $${N(x)}$`, 'かけた数が、10 や 100 になる組はないかな？'] as Ng])),
    why: why('かける順を、変えてもいいの？', 'かけ算だけの式は、どの順にかけても答えが同じ（交換法則・結合法則）。', [{ lines: [ctr('2×3×5=6×5=30'), ctr('2×5×3=10×3=30')] }]),
  });
  calcUp(b, [`${N(ten)}×${o}`, ans], ans, {
    mid: ['先にかける', 'きりのよい数になるかけ算を、先にする'],
    desc: `$${N(ten)}$ をかけると、けたが動くだけ。答えは $${ans}$`,
    ng: [
      [`$${N(qmul(fs.reduce(qmul, Q(1)), Q(1, 10)))}$`, '0 の数を、たしかめよう'],
      [`$${N(qmul(fs.reduce(qmul, Q(1)), Q(10)))}$`, '0 の数を、たしかめよう'],
    ],
    why: why('10 や 100 をつくると、楽なのは、なぜ？', `$${N(ten)}$ をかける計算は、0 を書きたすか、小数点を動かすだけですむ。`, [{ lines: [ctr('2×5=10'), ctr('4×25=100'), ctr('8×125=1000')], note: 'おぼえておくと、すぐ見つかる組' }]),
  });
  return ans;
}

function solveNear(b: Builder, p: Extract<Plan, { t: 'near' }>): string {
  const { X, a, b: c, P, Q: R2 } = p;
  const xs = N(X);
  const f = (x: Rat): string => {
    const d = qsub(x, X);
    return !d.n ? 'n' : d.n < 0 ? `n-${N(qabs(d))}` : `n+${N(d)}`;
  };
  const side = (z: [Rat, Rat], k: Rat): string => (k.n ? `(${f(z[0])})(${f(z[1])})` : 'n^2');
  const plain1 = (_: [Rat, Rat], k: Rat): string => (k.n ? `(n^2-${N(sq(k))})` : 'n^2');
  const ansV = qsub(sq(c), sq(a)),
    ans = N(ansV);
  const L = side(P, a),
    M = side(R2, c);
  b.add([say(`$n=${xs}$ とおくと、`), calc(`${L}-${M}`)], {
    label: 'まん中の数を文字でおく',
    goal: '大きい数のかけ算を、しないですむ形にする',
    desc: `どの数も、$${xs}$ のすぐ近く。$${xs}$ を $n$ とおくと、ちがいだけが見える`,
    quiz: chooseVal(`$n=${xs}$ とおくと、式はどうなる？`, `$${L}-${M}$`, [
      [`$${M}-${L}$`, 'ひく順番は、もとの式と同じにしよう'],
      [`$${L}-${c.n ? `(${f(R2[0])})^2` : '(n-1)^2'}$`, 'うしろの2つの数を、1つずつ $n$ とくらべよう'],
      [`$${a.n ? `(${f(P[0])})^2` : '(n+1)^2'}-${M}$`, '前の2つの数を、1つずつ $n$ とくらべよう'],
    ]),
    why: why('数なのに、文字でおいていいの？', `$n$ は $${xs}$ の代わりの名前。あとでもどせば、もとの計算と同じになる。`, [{ text: '大きい数をかけ算するより、文字で計算して**消してしまう**ほうが、ずっと短い。' }, { lines: [ctr('5^2-4×6=25-24=1'), ctr('10^2-9×11=100-99=1')], note: '小さい数でも、同じしくみになっている' }]),
    fresh: true,
  });
  b.add(calc(`${plain1(P, a).replace(/^\((.*)\)$/, '$1')}-${plain1(R2, c)}`), {
    label: '和と差の積で展開する',
    goal: '公式を使って、かっこをなくす',
    desc: `$(n-a)(n+a)=n^2-a^2$ を使う`,
    quiz: chooseVal('公式で展開すると？', `$${plain1(P, a).replace(/^\((.*)\)$/, '$1')}-${plain1(R2, c)}$`, [
      [`$${plain1(P, a).replace(/^\((.*)\)$/, '$1')}-${plain1(R2, c).replace(/^\((.*)\)$/, '$1')}$`, c.n ? 'ひくのは、展開した式の**ぜんぶ**。かっこに入れておこう' : '展開すると、数の項はどうなる？'],
      [`$${plain1(P, a).replace(/-/, '+').replace(/^\((.*)\)$/, '$1')}-${plain1(R2, c).replace(/-/, '+')}$`, '和と差の積は、2乗の**差**になるよ'],
    ]),
    why: why('まん中の項が消えるのは、なぜ？', '$+$ と $-$ で、同じ大きさの項が1つずつできるから。', [{ lines: [calc0(`(n-1)(n+1)`), calc('n^2+n-n-1'), calc('n^2-1')] }]),
  });
  /* うしろが n² だけのときは、かっこが無いので、はずす行もいらない */
  calcUp(b, c.n ? [`${a.n ? `n^2-${N(sq(a))}` : 'n^2'}-n^2+${N(sq(c))}`, ans] : [ans], ans, {
    mid: ['かっこをはずす', '前が $-$ のかっこは、中のどの項の符号も変えてはずす'],
    label: 'まとめる',
    goal: '同じ項を消して、答えを出す',
    desc: `$n^2$ が消えて、$${ans}$ だけが残る。$n$ がどんな数でも同じ`,
    ng: [
      [`$${N(qneg(ansV))}$`, 'かっこをはずすとき、符号は変えたかな？'],
      [`$${N(qadd(sq(a), sq(c)))}$`, '数の項の符号を、1つずつたしかめよう'],
      [`$${xs}$`, '$n^2-n^2$ は、いくつになる？'],
    ],
    why: why('$n^2$ が消えるのは、なぜ？'.replace(/\$/g, '').replace('n^2', 'n²'), '同じ数から同じ数をひくと 0 になる。だから、大きい数の2乗を計算しなくてよかった。', [{ lines: [ctr(`${xs}^2-${xs}^2=0`)] }]),
  });
  return ans;
}

/** 2乗の差が何組か：50²−49²+48²−47² */
function solveDSq2(b: Builder, p: Extract<Plan, { t: 'dsq2' }>): string {
  const D = p.ps.map(([A, B]) => ({ a: N(A), b: N(B), s: qadd(A, B), d: qsub(A, B), v: qsub(sq(A), sq(B)) }));
  const total = D.reduce((x, z) => qadd(x, z.v), Q(0)),
    ans = N(total);
  const w = (v: Rat): string => (v.n < 0 ? `(${N(v)})` : N(v));
  const sg = (v: Rat, i: number): string => (i && v.n >= 0 ? '+' : '') + N(v);
  const [f] = D;
  pickForm(b, 'dsq', ['sqm', 'psq'], `前から2つずつ組にすると、どの組も「2乗−2乗」。まず $${f.a}^2-${f.b}^2$`, { extra: { sqm: `それは $${f.a}-${f.b}$ の、ぜんたいの2乗の公式だよ` }, why: why('なぜ、2乗の差に目をつけるの？', 'となりどうしの数は、差が小さい。和と差の積にすると、小さい数をかけるだけになる。', [{ lines: [calc0(`${f.a}^2-${f.b}^2`), calc(`(${f.a}+${f.b})×(${f.a}-${f.b})`), calc(`${N(f.s)}×${w(f.d)}`)] }]) });
  b.add(wrap(D.map((z, i) => `${i ? '+' : ''}(${z.a}+${z.b})(${z.a}-${z.b})`), calc), {
    label: '組ごとに因数分解する',
    goal: '2乗の計算をしないで、かけ算にする',
    desc: `$${f.a}^2-${f.b}^2=(${f.a}+${f.b})(${f.a}-${f.b})$。ほかの組も同じようにする`,
    quiz: chooseVal(`$${f.a}^2-${f.b}^2$ を因数分解すると？`, `$(${f.a}+${f.b})(${f.a}-${f.b})$`, [
      [`$(${f.a}-${f.b})^2$`, '展開すると、まん中の項が出てくるよ'],
      [`$(${f.a}+${f.b})^2$`, 'もとの式は、2乗どうしの**ひき算**だよ'],
    ]),
    why: why('2つずつ、組にしていいの？', 'たし算とひき算だけなので、どこから計算しても答えは同じ。前から2つずつ計算して、あとでたす。', [{ lines: [ctr('5^2-4^2+3^2-2^2'), ctr('(25-16)+(9-4)=9+5=14')], note: '小さい数でも、組ごとに計算できる' }]),
  });
  b.group({
    label: '計算する',
    goal: 'かっこの中を計算してから、かける',
    desc: `組ごとの値をたすと、$${ans}$`,
    quiz: chooseVal('計算すると、いくつ？', `$${ans}$`, [
      [`$${N(D[0].v)}$`, 'まだ、ほかの組が残っているよ'],
      [`$${N(D.reduce((x, z, i) => (i ? qsub(x, z.v) : z.v), Q(0)))}$`, '組と組の間は、たし算だよ。もとの式の符号を見よう'],
      [`$${N(qadd(total, Q(10)))}$`, 'くり上がりを、たしかめよう'],
    ]),
  });
  b.step(calc(D.map((z, i) => `${i ? '+' : ''}${w(z.s)}×${w(z.d)}`).join('')), { label: 'かっこの中を計算する', desc: `$${f.a}+${f.b}=${N(f.s)}$、$${f.a}-${f.b}=${N(f.d)}$` });
  b.step(calc(D.map((z, i) => sg(z.v, i)).join('')), { label: '組ごとにかける', desc: 'かけ算を、先に計算する' });
  b.step(calc(ans), { label: '答えを出す', desc: `ぜんぶたして、$${ans}$` });
  return ans;
}
const coreOf = (b: Builder, p: Core): string => (p.t === 'pm' ? solvePM(b, p) : p.t === 'sq' ? solveSq(b, p) : p.t === 'ab' ? solveAB(b, p) : p.t === 'dist' ? solveDist(b, p) : solveOrder(b, p));
/** 公式が使える積のもとの2つの数（たしかめの筆算に使う） */
const pairOf = (p: Core): [Rat, Rat] | null => (p.t === 'pm' ? [p.lo, p.hi] : p.t === 'sq' ? [p.v, p.v] : p.t === 'ab' ? [p.p, p.q] : p.t === 'dist' ? [p.v, p.k] : null);
/** 図：分けた後の長方形。label があれば、はじめの長さを書く */
function coreFig(p: Core, whole: boolean): Scene | undefined {
  const c = p.t === 'pm' ? [nt(p.X, qneg(p.a)), nt(p.X, p.a)] : p.t === 'sq' ? [nt(p.X, qmul(Q(p.s), p.a)), nt(p.X, qmul(Q(p.s), p.a))] : p.t === 'ab' ? [nt(p.X, p.a), nt(p.X, p.b)] : p.t === 'dist' ? [nt(p.k), nt(p.X, qmul(Q(p.s), p.a))] : null;
  const w = p.t === 'dist' ? ([N(p.k), N(p.v)] as [string, string]) : (pairOf(p)?.map(N) as [string, string] | undefined);
  return c ? new AreaFig(c[0], c[1], { noTiles: true, ...(whole && w ? { whole: w } : {}) }).view({ cut: 'none', ...(whole ? { base: false } : {}) }) : undefined;
}
/** 図：式を、いくつかの所に分けて見る。ans があれば、それぞれの値も書く */
function partFig(p: Extract<Plan, { t: 'part' }>, ms: Mono1[], ans?: string): Scene {
  const f = ms[p.i].fs;
  const one = ms.length === 1;
  const boxes = one
    ? ans
      ? [{ e: p.src, v: N(qmul(...(pairOf(p.core) as [Rat, Rat]))) }, { e: N(p.k!), v: N(p.k!) }]
      : f.map((x) => ({ e: N(x) }))
    : ms.map((m, i) => ({ e: (m.s < 0 ? '-' : i ? '+' : '') + monoStr(m), v: ans ? N(valOf([m])) : undefined }));
  return flowFig(['"もとの式"'], boxes.map((x, i) => ({ ...x, pen: (['b', 'd', 'c'] as const)[i % 3] })), one ? '×' : '', ans, { alt: ans ? 'もとの式を分けて計算し、答えを出した図' : 'もとの式を、いくつかの所に分けた図' });
}
/** 一部だけに公式が使える式：そこを先に計算してから、もとの式にもどす */
function solvePart(b: Builder, p: Extract<Plan, { t: 'part' }>, ms: Mono1[], v: Rat): string {
  const m = ms[p.i],
    ans = N(v);
  const rest = ms.length > 1 || p.k;
  const other = ms.filter((_, i) => i !== p.i);
  const only = !rest;
  b.add([say(only ? '符号はあとでつける。まず、' : 'まず、ここだけを計算する。'), calc0(p.src)], {
    label: '先に計算する所を決める',
    goal: 'くふうできるかけ算を、さがす',
    desc: only ? `$-$ はそのままにして、$${p.src}$ をくふうして計算する` : `$${p.src}$ は、公式を使って楽に計算できる`,
    quiz: only
      ? undefined
      : choose('公式を使って、楽に計算できる所は？', `$${p.src}$`, [p.k ? ([`$${N(m.fs[0])}×${N(p.k)}$`, 'きりのよい数の近くにある数を、さがそう'] as Ng) : null, other.length ? ([`$${N(other[0].fs[0])}$ の所`, 'かけ算の所を見よう。きりのよい数に近い数は？'] as Ng) : null, ['どこにも無い', 'きりのよい数に近い数を、さがそう']].filter((x): x is Ng => !!x)),
    fig: coreFig(p.core, true),
    why: only
      ? why('符号を、あとでつけてもいいの？', '負の数と正の数の積は、負の数。だから、数の部分だけを先に計算して、最後に $-$ をつければよい。', [{ lines: [ctr('-3×5=-(3×5)=-15')] }])
      : why('一部だけ、先に計算していいの？', 'かけ算は、どこから計算しても同じ。たし算・ひき算より、かけ算が先。だから、楽なかけ算を先にすませてよい。', [{ lines: p.k ? [ctr('7×5×2=7×10=70')] : [ctr('9×11+1=99+1=100')], note: '小さい数でためすと、こうなる' }]),
    fresh: true,
  });
  const c = coreOf(b, p.core);
  const back = ms.map((x, i) => (x.s < 0 ? '-' : i ? '+' : '') + (i === p.i ? c + (p.k ? `×${N(p.k)}` : '') : monoStr(x))).join('');
  const cv = pairOf(p.core);
  const rows = [calc0(back), ...(back === ans ? [] : [calc(ans)])];
  const coreV = cv ? qmul(...cv) : qabs(v);
  b.add([say('もとの式にもどすと、'), ...rows], {
    label: 'もとの式にもどす',
    goal: only ? '$-$ の符号をつけて、答えにする' : '残りの計算をして、答えを出す',
    ...(only ? {} : { fig: partFig(p, ms, ans) }),
    desc: only ? `$${p.src}=${c}$ に、$-$ をつける` : `$${p.src}$ の所を $${c}$ にして、残りを計算する`,
    quiz: chooseVal('さいごの答えは、いくつ？', `$${ans}$`, [
      only || !v.n ? null : [`$${N(coreV)}$`, 'もとの式に、まだ計算していない所があるよ'],
      only ? [`$${N(qneg(v))}$`, 'もとの式の、はじめの符号を見よう'] : null,
      other.length ? [`$${N(qsub(qmul(Q(2), qmul(Q(m.s), qmul(coreV, p.k ?? Q(1)))), v))}$`, 'たすのか、ひくのか、もとの式を見よう'] : null,
      p.k ? [`$${N(qadd(coreV, p.k))}$`, 'もとの式は、かけ算だよ'] : null,
      [`$${N(qmul(v.n ? v : Q(1), Q(10)))}$`, '位を、たしかめよう'],
    ].filter((x): x is Ng => !!x)),
    fresh: true,
  });
  return ans;
}

function solveNum(s: string, e: E): KitSolution {
  const b = steps();
  const ms = monos(e);
  /* −35²+65² は、65²−35² と見る */
  const back = ms && ms.length === 2 && ms[0].s < 0 && ms[1].s > 0 && !ms[0].neg ? [ms[1], ms[0]] : null;
  const bp = back && planOf(back);
  const turn = bp && (bp.t === 'dsq' || bp.t === 'near') ? bp : null;
  const p = givenOf(e) ?? turn ?? planOf(ms);
  const goal = 'くふうして、楽に計算する';
  const start = (fig: Scene | undefined, desc: string): void => {
    b.start(calc0(s), { label: '問題の式', goal, desc, fig });
    if (turn) b.add(calc(sumStr(back!)), { label: '順番を入れかえる', goal: '公式の形に近づける', desc: 'たし算とひき算は、符号ごと動かせば、順番を変えてよい', quiz: chooseVal('正の項を前にすると、どれ？', `$${sumStr(back!)}$`, [[`$${sumStr([{ ...back![1], s: 1 }, { ...back![0], s: -1 }])}$`, '項を動かすときは、前の符号もいっしょに動かそう']]) });
    /* (−98)² や 5×(−3) は、はじめに符号だけを決めてしまう */
    if (p.t !== 'plain' && ms?.some((m) => m.neg)) {
      const t = sumStr(ms);
      const i = ms.findIndex((m) => m.neg);
      const wr = sumStr(ms.map((m, j) => (j === i ? { ...m, s: -m.s as 1 | -1 } : m)));
      b.add(calc(t), {
        label: '符号を決める',
        goal: '負の数を、符号と数に分ける',
        desc: 'かける負の数が**2個**なら $+$、**1個**なら $-$',
        quiz: chooseVal('符号を先に決めると、どれ？', `$${t}$`, [[`$${wr}$`, '負の数は、いくつかけている？']]),
        why: why('負の数の2乗は、なぜ正になるの？', '同じ符号の2つの数をかけると、積は**正の数**になる。', [{ lines: [ctr('(-3)^2=(-3)×(-3)=9'), ctr('-3^2=-(3×3)=-9')], note: 'かっこが無いと、2乗するのは $3$ だけ' }]),
      });
    }
  };
  const v = evalQ(e);
  if (p.t === 'dsq2') {
    start(undefined, '2乗を何回も計算する前に、となりの項を見くらべよう');
    const ans = solveDSq2(b, p);
    return b.done({ answer: `$${ans}$`, check: `2乗を1つずつ計算しても、$${p.ps.map(([A, B], i) => `${i ? '+' : ''}${N(sq(A))}-${N(sq(B))}`).join('')}=${ans}$ で同じ`, doneGoal: '2乗の計算をせずに答えが出た！' });
  }
  if (p.t === 'part') {
    start(ms!.length === 1 && !p.k ? coreFig(p.core, true) : partFig(p, ms!), 'ぜんぶを順に計算する前に、くふうできる所をさがそう');
    const ans = solvePart(b, p, ms!, v);
    const w = pairOf(p.core);
    const sol = b.done({ answer: `$${ans}$`, check: w ? checkMul(...w).replace(/で同じ$/, 'になる') + `。残りの計算も合わせて、$${ans}$` : `左から順にかけても、$${ans}$ で同じ`, doneGoal: 'くふうして計算できた！' });
    /* とちゅうの値なのに「答えを出す」と書くと、そこで終わりに見える */
    sol.S = sol.S.map((x) => (x.label === '答えを出す' ? { ...x, label: 'この部分の値を出す' } : x));
    return sol;
  }
  if (p.t === 'pm') {
    start(coreFig(p, !p.given), 'かけ算の答えは、長方形の面積と同じ。筆算の前に、数の形を見よう');
    const ans = solvePM(b, p);
    return b.done({ answer: `$${ans}$`, check: checkMul(p.lo, p.hi), doneGoal: '筆算なしで計算できた！' });
  }
  if (p.t === 'sq') {
    start(coreFig(p, !p.given), '2乗は、正方形の面積と同じ。筆算の前に、数の形を見よう');
    const ans = solveSq(b, p);
    return b.done({ answer: `$${ans}$`, check: checkMul(p.v, p.v), doneGoal: '筆算なしで計算できた！' });
  }
  if (p.t === 'ab') {
    start(coreFig(p, !p.given), 'かけ算の答えは、長方形の面積と同じ。筆算の前に、数の形を見よう');
    const ans = solveAB(b, p);
    return b.done({ answer: `$${ans}$`, check: checkMul(p.p, p.q), doneGoal: '筆算なしで計算できた！' });
  }
  if (p.t === 'dist') {
    start(coreFig(p, true), 'かけ算の答えは、長方形の面積と同じ。筆算の前に、数の形を見よう');
    const ans = solveDist(b, p);
    return b.done({ answer: `$${ans}$`, check: checkMul(p.v, p.k), doneGoal: '筆算なしで計算できた！' });
  }
  if (p.t === 'dsq') {
    const neg = qnum(p.A) < qnum(p.B);
    start(neg ? undefined : Lab(p.A, p.B, 0).fig, '2乗を2回計算する前に、式の形を見よう');
    const ans = solveDSq(b, p);
    return b.done({ answer: `$${ans}$`, check: `2乗を計算してからひいても、$${N(sq(p.A))}-${N(sq(p.B))}=${ans}$ で同じ`, doneGoal: 'かけ算1回で計算できた！' });
  }
  if (p.t === 'psq') {
    const T = nt(p.A, qmul(Q(p.s), p.B));
    const F = new AreaFig(T, T, { noTiles: true });
    start(F.view({ cellT: (i, j) => (i + j === 0 ? `${N(p.A)}^2` : i + j === 2 ? `${N(p.B)}^2` : p.re ? '"？"' : `${N(p.A)}×${N(p.B)}`) }), '順に計算すると、2乗とかけ算が3つもある。式の形を見よう');
    const ans = solvePSq(b, p);
    return b.done({ answer: `$${ans}$`, check: `1つずつ計算しても、$${N(sq(p.A))}${p.s < 0 ? '-' : '+'}${N(qmul(Q(2), qmul(p.A, p.B)))}+${N(sq(p.B))}=${ans}$ で同じ`, doneGoal: '2乗1つで計算できた！' });
  }
  if (p.t === 'com') {
    const single = p.rest.every((r) => r.fs.length === 1);
    const inner = planOf(p.rest);
    const [r0, r1] = p.rest;
    const okFig = single && p.rest.length === 2 && r0.s > 0 && (r1.s > 0 || qnum(r0.fs[0]) > qnum(r1.fs[0]));
    const fig = okFig
      ? new AreaFig(nt(p.c), nt(r0.fs[0], qmul(Q(r1.s), r1.fs[0])), { noTiles: true }).view({ cellT: (_, j) => monoStr({ s: 1, fs: ms![j].fs }) })
      : !single && inner.t === 'dsq' && qnum(inner.A) > qnum(inner.B)
        ? Lab(inner.A, inner.B, 0).fig
        : undefined;
    start(fig, 'かけ算を何回もする前に、同じ数をさがそう');
    const ans = solveCom(b, p, ms!);
    return b.done({ answer: `$${ans}$`, check: `1つずつ計算しても、$${ms!.map((m, i) => (m.s < 0 ? '-' : i ? '+' : '') + N(m.fs.reduce(qmul, Q(1)))).join('')}=${ans}$ で同じ`, doneGoal: '共通な数で、楽に計算できた！' });
  }
  if (p.t === 'order') {
    start(undefined, 'かけ算だけの式。左から順にかける前に、組をさがそう');
    const ans = solveOrder(b, p);
    return b.done({ answer: `$${ans}$`, check: `左から順にかけても、$${N(qmul(p.fs[0], p.fs[1]))}×${p.fs.slice(2).map(N).join('×')}=${ans}$ で同じ`, doneGoal: 'かける順で、楽に計算できた！' });
  }
  if (p.t === 'near') {
    start(undefined, '大きい数のかけ算。でも、出てくる数はどれも近い');
    const ans = solveNear(b, p);
    return b.done({ answer: `$${ans}$`, check: `ふつうに計算しても、$${N(qmul(...p.P))}-${N(qmul(...p.Q))}=${ans}$ で同じ`, doneGoal: '大きいかけ算をせずに計算できた！' });
  }
  /* うまい組が無い：ふつうに計算する */
  const ar = new Arith(b, e, { quiz: true, line: (m, first) => (first ? calc0(m) : calc(m)) });
  start(undefined, 'まず、きりのよい数や、公式の形をさがす');
  /* 「公式が使えない」とは言わない。9×11 にも公式は使える。ふつうに計算したほうが速い、というわけを言う */
  const nums = (s.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  const small = nums.every((x) => x <= 20);
  const reason = hasSum(e) ? 'かっこの中が、先に計算できる。' : small ? '数が小さい。公式を使わなくても、すぐに計算できる。' : 'すぐに使えそうな公式は、見あたらない。';
  b.add(say(reason), {
    label: '形をしらべる',
    goal: '使える公式があるか、しらべる',
    desc: '順番どおりに計算するほうが速いことも多い。それも正しい判断',
    fresh: true,
    why: why('くふうできる式は、どう見分けるの？', '**近くにきりのよい数があるか・2乗の差か・同じ数があるか**の3つを見る。', [
      { lines: [ctr('99×101'), ctr('65^2-35^2'), ctr('37×23+37×77')], note: '上から、和と差の積・2乗の差・共通な数' },
      { text: `$${s}$ は、${hasSum(e) ? 'かっこの中を計算すると、数が1つになる' : small ? 'そのまま計算しても、暗算でできるくらい小さい' : 'きりのよい数や同じ数が、すぐには見つからない'}。むりに公式を使うと、かえって長くなるよ。` },
    ]),
  });
  b.add(calc0(s), { label: 'ふつうに計算する', goal: '計算の順番を守って、計算する', desc: '累乗 → かけ算・わり算 → たし算・ひき算 の順', fresh: true, why: why('計算の順番は、どうだった？', '累乗とかっこの中が先。つぎに、かけ算・わり算。たし算・ひき算は最後。', [{ lines: [ctr('2+3^2×4=2+36=38')] }]) });
  ar.run();
  if (!b.asked)
    b.ask(
      chooseVal('計算すると、いくつ？', `$${N(v)}$`, [
        [`$${N(qmul(v, Q(10)))}$`, '位を、たしかめよう'],
        [`$${N(qadd(v, Q(10)))}$`, 'くり上がりを、たしかめよう'],
      ]),
    );
  return b.done({ answer: `$${N(v)}$`, check: `電卓でたしかめると、$${s}=${N(v)}$。公式を使うか、ふつうに計算するかを見分けるのも大切`, doneGoal: 'ふつうに計算して、答えが出た' });
}

/* ---- 2けたの速算 ---- */

export function solveFast(x: number, y: number): KitSolution {
  const b = steps();
  const [t1, o1, t2, o2] = [Math.floor(x / 10), x % 10, Math.floor(y / 10), y % 10];
  const ans = x * y;
  const five = x === y;
  /* 57×57 のように、十の位も一の位も同じ組は、一の位の和が 10（55×55）のときだけ、こちら */
  if (t1 === t2 && o1 + o2 === 10) {
    const T = t1 * 10;
    const A = new AreaFig(nt(T, o1), nt(T, o2), { noTiles: true });
    const W = new AreaFig(nt(T, o1), nt(T, o2), { noTiles: true, whole: [`${x}`, `${y}`] });
    b.start(calc0(five ? `${x}^2` : `${x}×${y}`), { label: '問題の式', goal: '筆算をしないで計算する', desc: 'かけ算の答えは、長方形の面積と同じ', fig: W.view({ cut: 'none' }) });
    b.add([say(`十の位は、どちらも $#a{${t1}}$`), say(`一の位の和は $#c{${o1}}+#d{${o2}}=10$`)], {
      label: '数の形を見る',
      goal: '2つの数の、十の位と一の位をくらべる',
      desc: '**十の位が同じ**で、**一の位の和が 10**。この形は、すぐに計算できる',
      quiz: choose(`$${x}$ と $${y}$ の、とくべつな所は？`, '十の位が同じで、一の位の和が 10', [
        ['一の位が同じで、十の位の和が 10', '十の位と一の位を、指でさしてたしかめよう'],
        ['2つの数の和が 100', `$${x}+${y}$ を計算してみよう`],
        ['2つの数の差が 10', `$${Math.max(x, y)}-${Math.min(x, y)}$ を計算してみよう`],
      ].filter(([a]) => !(a.includes('和が 100') && x + y === 100) && !(a.includes('差が 10') && Math.abs(x - y) === 10) && !(a.startsWith('一の位が') && o1 === o2 && t1 + t2 === 10)) as Ng[]),
      fig: A.view({ cut: 'none' }),
      fresh: true,
    });
    const un = A.view({ cellT: (i, j) => (i + j === 0 ? `${T}^2` : i && j ? `${o1}×${o2}` : `${T}×${i ? o1 : o2}`) });
    b.add([calc(`(#a{${T}}+#c{${o1}})(#a{${T}}+#d{${o2}})`), calc(`#a{${T}}^2+(#c{${o1}}+#d{${o2}})×#a{${T}}+#c{${o1}}×#d{${o2}}`)], {
      label: '公式で展開する',
      goal: '十の位の分と、一の位の分に分ける',
      desc: `$(x+a)(x+b)=x^2+(a+b)x+ab$ の $x$ に、$${T}$ を入れた形`,
      quiz: chooseVal('展開すると、どれ？', `$${T}^2+(${o1}+${o2})×${T}+${o1}×${o2}$`, [
        [`$${T}^2+${o1}×${o2}$`, `図を見よう。$${T}×${o1}$ と $${T}×${o2}$ の長方形が残っているよ`],
        [`$${T}^2+${o1}×${o2}×${T}+(${o1}+${o2})$`, '和と積が、入れかわっていないかな？'],
      ]),
      fig: un,
      why: why('たてとよこを分けると、何が見えるの？', `$${T}×${o1}$ と $${T}×${o2}$ の、2つの長方形ができる。はばの和 $${o1}+${o2}$ が、ちょうど **10** になっている。`, [{ fig: un }]),
    });
    const J = A.view({ join: 1, sum: `${T}×10`, sumLen: '10', cellT: (i, j) => (i + j === 0 ? `${T}^2` : i && j ? `${o1}×${o2}` : null) });
    b.add([calc(`#a{${T}}×#a{${T}}+10×#a{${T}}+${o1}×${o2}`), calc(`#a{${T}}×#b{(${T}+10)}+${o1}×${o2}`), calc(`#a{${T}}×#b{${T + 10}}+${o1}×${o2}`)], {
      label: '長方形をくっつける',
      goal: '同じ数をかける2つを、1つのかけ算にする',
      desc: `はば $${o1}$ と $${o2}$ の長方形をならべると、ちょうど 10。よこが $${T}+10=${T + 10}$ の長方形になる`,
      quiz: chooseVal('2つの長方形をくっつけると？', `$${T}×${T + 10}+${o1}×${o2}$`, [
        [`$${T}×${T}+${o1}×${o2}$`, 'くっつけた長方形の分だけ、よこが長くなるよ'],
        [`$${T}×${T + 10}+${o1}+${o2}$`, '角の長方形の面積は、たてとよこの**積**だよ'],
        [`$${T + 10}×${T + 10}+${o1}×${o2}$`, 'のびるのは、よこだけだよ'],
      ]),
      fig: J,
      tween: A.joining(J),
      ms: 1700,
      why: why(`${t1}×${t1} ではなくて、${t1}×${t1 + 1} になるのは、なぜ？`, `横につけた長方形のはばが、合わせて **10**。だから、よこの十の位が **1 ふえる**。`, [{ play: [un, J], note: `$${T}×${T}$ が、$${T}×${T + 10}$ になった` }]),
    });
    const big = T * (T + 10),
      sm = o1 * o2,
      two = String(sm).padStart(2, '0');
    b.add(calc(`${big}+${sm}`), {
      label: 'それぞれ計算する',
      goal: '2つのかけ算をする',
      desc: `$${T}×${T + 10}=${big}$、$${o1}×${o2}=${sm}$`,
      fig: relabelAny(J, `${T}×10`, `${T * 10}`),
    });
    b.add([say(`前：$${t1}×${t1 + 1}=#a{${t1 * (t1 + 1)}}$　うしろ：$${o1}×${o2}=#c{${two}}$`), calc(`#a{${t1 * (t1 + 1)}}#c{${two}}`)], {
      label: 'ならべて書く',
      goal: '速く計算する書き方を知る',
      desc: `前に「十の位×（十の位＋1）」、うしろに「一の位の積」を**2けたで**書く${sm < 10 ? `。$${sm}$ は $${two}$ と書く` : ''}`,
      quiz: chooseVal('答えは、いくつ？', `$${ans}$`, [
        sm < 10 && [`$${t1 * (t1 + 1)}${sm}$`, `うしろは**2けた**で書くよ。$${sm}$ の前に 0 がいるね`],
        [`$${t1 * t1}${two}$`, `前は $${t1}×${t1}$ ではなくて、片方の十の位を 1 ふやすよ`],
        [`$${t1 * (t1 + 1) + sm}$`, '前の数は、百の位の数だよ。位をそろえてならべよう'],
        [`$${ans + 100}$`, `$${t1}×${t1 + 1}$ を、たしかめよう`],
      ]),
      why: why('ならべて書くだけで、いいの？', `$${T}×${T + 10}$ は、$${t1}×${t1 + 1}$ の**100倍**。だから、下の2けたは $00$ で、そこに一の位の積がそのまま入る。`, [{ lines: [calc0(`${T}×${T + 10}+${o1}×${o2}`), calc(`${t1}×${t1 + 1}×100+${sm}`), calc(`${big}+${sm}`)] }], sm < 10 ? `一の位の積が1けたのときは、$${two}$ のように 0 を書く。` : undefined),
      fresh: true,
    });
    return b.done({ answer: `$${ans}$`, check: checkMul(Q(x), Q(y)), doneGoal: '筆算なしで計算できた！' });
  }
  /* 十の位の和が 10、一の位が同じ */
  const T1 = t1 * 10,
    T2 = t2 * 10,
    o = o1;
  const A = new AreaFig(nt(T1, o), nt(T2, o), { noTiles: true });
  b.start(calc0(five ? `${x}^2` : `${x}×${y}`), { label: '問題の式', goal: '筆算をしないで計算する', desc: 'かけ算の答えは、長方形の面積と同じ', fig: new AreaFig(nt(T1, o), nt(T2, o), { noTiles: true, whole: [`${x}`, `${y}`] }).view({ cut: 'none' }) });
  b.add([say(`十の位の和は $#a{${t1}}+#b{${t2}}=10$`), say(`一の位は、どちらも $#c{${o}}$`)], {
    label: '数の形を見る',
    goal: '2つの数の、十の位と一の位をくらべる',
    desc: '**十の位の和が 10** で、**一の位が同じ**。この形も、すぐに計算できる',
    quiz: choose(`$${x}$ と $${y}$ の、とくべつな所は？`, '一の位が同じで、十の位の和が 10', [
      ['十の位が同じで、一の位の和が 10', '十の位と一の位を、指でさしてたしかめよう'],
      ['2つの数の和が 100', `$${x}+${y}$ を計算してみよう`],
    ]),
    fig: A.view({ cut: 'none' }),
    fresh: true,
  });
  const un = A.view({ cellT: (i, j) => (i + j === 0 ? `${T1}×${T2}` : i && j ? `${o}^2` : i ? `${o}×${T2}` : `${T1}×${o}`) });
  b.add([calc(`(#a{${T1}}+#c{${o}})(#b{${T2}}+#c{${o}})`), calc(`#a{${T1}}×#b{${T2}}+(#a{${T1}}+#b{${T2}})×#c{${o}}+#c{${o}}^2`)], {
    label: '展開する',
    goal: '4つの部分に分けて、同じ数をかける所をまとめる',
    desc: `$${o}$ をかける長方形が2つ。$${T1}+${T2}$ をまとめて考える`,
    quiz: chooseVal('展開すると、どれ？', `$${T1}×${T2}+(${T1}+${T2})×${o}+${o}^2$`, [
      [`$${T1}×${T2}+${o}^2$`, `図を見よう。$${o}$ をかける長方形が2つ残っているよ`],
      [`$${T1}×${T2}+(${T1}+${T2})×${o}+2×${o}$`, `角は、1辺 $${o}$ の正方形だよ`],
    ]),
    fig: un,
    why: why('まん中をまとめられるのは、なぜ？', `どちらの長方形も、はばが同じ $${o}$。長さの和 $${T1}+${T2}$ が、ちょうど **100** になる。`, [{ fig: un }]),
  });
  const h = t1 * t2 + o,
    two = String(o * o).padStart(2, '0');
  b.add([calc(`${T1 * T2}+100×#c{${o}}+${o * o}`), calc(`100×(${t1 * t2}+#c{${o}})+${o * o}`)], {
    label: '百の位でまとめる',
    goal: '100 がいくつあるかを数える',
    desc: `$${T1}×${T2}$ は 100 が $${t1 * t2}$ 個。$100×${o}$ と合わせると、100 が $${h}$ 個`,
    quiz: chooseVal('100 でまとめると、どれ？', `$100×(${t1 * t2}+${o})+${o * o}$`, [
      [`$100×${t1 * t2}+${o * o}$`, `$100×${o}$ の分も、わすれずに`],
      [`$100×(${t1 * t2}+${2 * o})+${o * o}$`, `$${o}$ をかける長方形は、合わせて $100×${o}$ だよ`],
    ]),
    fig: A.view({ hot: (i, j) => i + j === 1 }),
  });
  b.add([say(`前：$${t1}×${t2}+${o}=#a{${h}}$　うしろ：$${o}×${o}=#c{${two}}$`), calc(`#a{${h}}#c{${two}}`)], {
    label: 'ならべて書く',
    goal: '速く計算する書き方を知る',
    desc: `前に「十の位の積＋一の位」、うしろに「一の位の2乗」を**2けたで**書く${o * o < 10 ? `。$${o * o}$ は $${two}$ と書く` : ''}`,
    quiz: chooseVal('答えは、いくつ？', `$${ans}$`, [
      o * o < 10 && [`$${h}${o * o}$`, `うしろは**2けた**で書くよ。$${o * o}$ の前に 0 がいるね`],
      [`$${t1 * t2}${two}$`, '前の数に、一の位の数をたしたかな？'],
      [`$${ans + 100}$`, `$${t1}×${t2}+${o}$ を、たしかめよう`],
    ]),
    why: why('ならべて書くだけで、いいの？', `前の $${h}$ は「100 が $${h}$ 個」という意味。下の2けたは $00$ なので、$${o}×${o}$ がそのまま入る。`, [{ lines: [calc0(`${h}×100+${o * o}`), calc(`${ans}`)] }]),
    fresh: true,
  });
  return b.done({ answer: `$${ans}$`, check: checkMul(Q(x), Q(y)), doneGoal: '筆算なしで計算できた！' });
}
const relabelAny = (s: Scene, from: string, to: string): Scene => ({ ...s, els: s.els.map((e) => (e.k === 'txt' && e.v === from ? { ...e, v: to } : e)) });
/** 速算の形か */
export const fastOk = (x: number, y: number): boolean => {
  const [t1, o1, t2, o2] = [Math.floor(x / 10), x % 10, Math.floor(y / 10), y % 10];
  return (t1 === t2 && o1 + o2 === 10) || (t1 + t2 === 10 && o1 === o2 && o1 > 0);
};

/* ---- 入力 ---- */

/** 計算する所があるか */
const lone = (e: E): boolean => {
  const u = unpar(e);
  return u.k === 'n' || (u.k === '+' && u.a.length === 1 && lone(u.a[0].e));
};
export const NUM: Part[] = [
  {
    kind: {
      k: 'num',
      name: '計算のくふう',
      group: '計算のくふう',
      sub: '99×101、35²−25² など',
      form: 'くふうして計算する\n{0}',
      f: [{ name: '式', keys: ['sq', 'paren'], size: 'full' }],
      ex: ['99×101', '98^2', '65^2-35^2', '57^2-2×57×7+7^2', '2.5^2×3-1.5^2×3', '37×23+37×77', '98^2+4×98+4', '101×103', '98×37', '25×37×4', '102×98×2', '2026^2-2025×2027'].map((s) => vals('num', [s])),
      note: '2乗は $x^2$ のキーで打つ。公式が使えるかどうかも、しらべる',
    },
    read(v: Vals): Job {
      const e = rExpr(v.f[0], '式', { digits: 5 });
      const s = nodesStr(v.f[0]);
      if (lone(e)) throw new UserError('数が1つだけです。99×101 のように、計算する式を入れてください');
      if (mWidth(mx(s)) > 17) throw new UserError('式が長すぎます。数を少なくするか、2つに分けて入れてください');
      if (/\^(?!2(?!\d)|\{2\})/.test(s)) throw new UserError('この単元で使うのは、2乗だけです。65²−35² のように、2乗の式を入れてください');
      const r = evalQ(e);
      if (Math.abs(qnum(r)) > 1e8) throw new UserError('答えが大きくなりすぎます。4けたまでの数で入れてください');
      return { text: plain(s), ask: { text: 'くふうして計算しよう。', lines: [ctr(s)] }, start: 'くふうして、楽に計算する', solve: () => solveNum(s, e), data: { v: qnum(r), plan: (givenOf(e) ?? planOf(monos(e))).t } };
    },
  },
  {
    kind: {
      k: 'fast',
      name: '2けたの速算',
      group: '計算のくふう',
      sub: '35²、42×48 など',
      form: '{0} × {1} を、\n筆算をしないで計算する',
      f: [
        { name: '1つめの数', ops: '', size: 's' },
        { name: '2つめの数', ops: '', size: 's' },
      ],
      ex: [vals('fast', [35, 35]), vals('fast', [42, 48]), vals('fast', [41, 49]), vals('fast', [43, 63])],
      note: '十の位が同じで一の位の和が 10（$42×48$）か、一の位が同じで十の位の和が 10（$43×63$）の組',
    },
    read(v: Vals): Job {
      const x = rInt(v.f[0], '1つめの数', { min: 11, max: 99 }),
        y = rInt(v.f[1], '2つめの数', { min: 11, max: 99 });
      if (!fastOk(x, y)) throw new UserError('この速算が使えない組です。42×48（十の位が同じで、一の位の和が10）のような組にするか、「計算のくふう」の型で入れてください');
      return { text: x === y ? `${x}² の速算` : `${x}×${y} の速算`, ask: { text: '筆算をしないで計算しよう。', lines: [ctr(x === y ? `${x}^2` : `${x}×${y}`)] }, start: '筆算をしないで計算する', solve: () => solveFast(x, y), data: { v: x * y } };
    },
  },
];
