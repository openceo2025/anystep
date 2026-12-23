/* 因数分解を、1手ずつ見せる共通の手。画面には依存しない。
 * 因数分解・式の計算の利用・二次方程式などで使う（逆の「展開」は src/kit/multi.ts）。
 *
 * ■ いちばん短い使い方（1つの式を因数分解する問題）
 *     const b = steps();
 *     const F = new Factor(b, '2x^2-8x-10', { fig: true });
 *     b.start(F.line(), { label: '問題の式', goal: '…', desc: '…', fig: F.fig() });
 *     F.run();                                   // 共通因数 → 公式 → かっこの中をもう一度見る、を最後まで
 *     return b.done({ answer: F.answer, check: F.check() });
 *   式は、記法の文字列・ast.ts の木（E）・項のならび（Term[]）のどれでもよい。
 *   run() のあとに読めるもの：F.fac 答え（下の Fac）／F.result 答えの記法（$ なし）／F.answer 答えの欄の形（$ つき）／
 *   F.none 1つも分解できなかったか（x²+9 など。「できない」説明の手は、run が足している）。
 *
 * ■ ほかの計算のとちゅうで使う（1まとまりにする）
 *     // 二次方程式 x²−5x+6=0 の左辺だけを因数分解する。行は「(x−2)(x−3) = 0」の形で出る
 *     const F = new Factor(b, 'x^2-5x+6', { fold: '左辺を因数分解する', line: (m) => eq(m, '0') });
 *     const f = F.run();                         // f.fs[0].ts は、項のならび x, −2
 *   ・fold：ぜんぶの手を1まとまりにする（文字を書くと、まとまりの名前。18字まで）。goal：そのまとまりの目的。
 *   ・line：式をどんな行にするか（省くと「= 式」）。これを書くと、公式や「かけて・たして」だけの行は出さず、式の行だけで進む。
 *   ・fold と fig の両方を書くと、「2つの数を見つける」手が1つ増える（組の表を見せるため）。
 *   ・fig を書かないと、図は付かない。quiz: false で、問いも出さない。
 *
 * ■ 答えだけがほしいとき
 *     factorOf('x^2-5x+6')      Fac を返す（途中式は作らない）。facMx(f) で記法、facPoly(f) で展開した項になる
 *     Fac は { c, m, fs: [{ ts, n }, …] }：c·m·(ts)^n·…（2x(x+1)^2 なら c=2、m={x:1}、fs=[{x+1, 2}]）
 *     pairsOf(b, c)             かけて c になる整数の組（符号は b と c から決める）。{ rows, pick }。pick は、たして b になる組の番号（無ければ −1）
 *
 * ■ できること（この順に見る）
 *   共通因数（数・文字・マイナス・分数）→ 2乗の差 → 2乗の形 → 和と積（x²+(a+b)x+ab。2文字、(2x)²+4(2x)+3、x⁴ の形も）
 *   → まん中の項を分ける（2x²+7x+3。中学では発展）→ 項の組（xy−x−y+1、x²−y²+2y−1、x²+2xy+y²−3x−3y−10 など）。
 *   かっこのある式：共通のかっこ（a(x−y)−b(y−x)）、おきかえ（(x+y)²−3(x+y)−10、(x+1)²−(y−2)²、(x+y)(x+y−3)−10）、だめなら展開して整理してから。
 *   項の順番がちがう式・かっこの中がまだ分解できる式（x⁴−16）も、最後まで進む。
 * ■ できないこと（どれも、画面に出せる文の UserError になる）
 *   かっこの中のかっこ、わり算の形、√、3乗の公式、4次より上、もう積の形になっている式、中学で習うやり方では分けられない式。
 *   x²+9・x²+3x+4 のような「分解できない」3つ以下の項の2次式は、エラーではなく、できないわけを見せる手になる。
 *
 * ■ 図だけを使う（途中式は自分で書くとき）
 *     abFig({ b: 7, c: 10, … }, 状態)      かけて・たしての表。小さい正の数なら、左にタイルもつく
 *     tileScene(b, c, p, q, 'loose' | 'rect')   x²・x・1 のタイル。ばらばら → 長方形
 *     stripFig({ g, t, cof }, 0〜2)       共通因数：高さの同じ長方形が、くっついて1つになる
 *     sqFig(…, 0〜3)                      2乗の形か、まん中をたしかめる図
 *     signTable(b, c)                     積と和の符号 → 2つの数の符号（3つめに true で、どの行も同じ濃さ）
 *     問いの選択肢は chooseMul(問い, 正解, まちがい)。等しい式を、まちがいに出さない
 *   手だけを使う：pairSteps(b, 7, 10, { fig })  「かけて10、たして7」の2つの数をさがす1まとまり（無いときは、無いことを見せる）
 *
 * 色：共通因数は紫。公式の ○ は青、△ は緑。2つの数は、緑と紫（展開の a・b と同じ）。
 * どの答えも、run の終わりに展開して、もとの式と同じになることを確かめている（ちがえば例外）。 */
import { gcd, lcm, Q, Q1, qabs, qdiv, qeq, qint, qmul, qneg, qsub, type Rat } from '../core/rational.ts';
import { UserError } from '../core/step.ts';
import { AreaFig, BoxFig, emWide, fits, fitSize, pensOf } from '../figure/areafig.ts';
import { at, boxAt, paper, table, type Cell } from '../figure/chart.ts';
import { poly, seg, txt, type El, type Pen, type Scene } from '../figure/scene.ts';
import type { E } from '../math/ast.ts';
import { coefMx, nMx, nTxt, pMx, sMx } from '../math/num.ts';
import { monoDeg, monoKey, norm, padd, peq, pmul, type Mono, type Poly, type PT } from '../math/poly.ts';
import { card, term1, termMx, type Term } from './algebra.ts';
import { choose, steps, why, type Builder, type StepOpt } from './build.ts';
import { calc, calc0, ctr, type Line } from './line.ts';
import { lookMul, Multi, multOf, sameMul as sameMul0, sumMx, tidy, type MItem, type Prod } from './multi.ts';
import type { Quiz, Why, WhyBlock } from './theme.ts';

/* ==== 項と式の道具 ==== */

type Move = Pick<StepOpt, 'fig' | 'tween' | 'ms'>;

const T = (c: Rat | number, m: Mono = {}): Term => term1(c, m);
/** 大文字の文字（A とおいた A）は、斜体で書く */
const up = (s: string): string => s.replace(/(?<!\\)([A-Z])/g, '\\$1').replace(/(\\[A-Z])([a-z]+)/g, '$2$1');
const tx = (t: Term, lead: boolean = true): string => up(termMx(t, lead));
const px = (t: Term): string => (t.c.n < 0 ? `(${tx(t)})` : tx(t));
const negT = (t: Term): Term => T(qneg(t.c), t.m);
const negs = (ts: readonly Term[]): Term[] => ts.map(negT);
/** − からはじまらないように、正の項を先にする（−y+x → x−y） */
const plusFirst = (ts: readonly Term[]): Term[] => [...ts.filter((t) => t.c.n > 0), ...ts.filter((t) => t.c.n < 0)];
const same = (a: readonly PT[], b: readonly PT[]): boolean => peq(norm(a), norm(b));
const anti = (a: readonly PT[], b: readonly Term[]): boolean => same(a, negs(b));
const mulM = (a: Mono, b: Mono): Mono => {
  const r: Record<string, number> = { ...a };
  for (const k in b) r[k] = (r[k] ?? 0) + b[k];
  return r;
};
const divM = (a: Mono, b: Mono): Mono => {
  const r: Record<string, number> = {};
  for (const k in a) if (a[k] - (b[k] ?? 0)) r[k] = a[k] - (b[k] ?? 0);
  return r;
};
const mulT = (a: PT, b: PT): Term => T(qmul(a.c, b.c), mulM(a.m, b.m));
const divT = (a: PT, b: PT): Term => T(qdiv(a.c, b.c), divM(a.m, b.m));
const degOf = (ts: readonly PT[]): number => Math.max(0, ...ts.map((t) => monoDeg(t.m)));
const one = (t: PT): boolean => qeq(t.c, Q1) && !monoDeg(t.m);
const sameOrder = (a: readonly Term[], b: readonly Term[]): boolean => a.length === b.length && a.every((t, i) => t === b[i] || (qeq(t.c, b[i].c) && monoKey(t.m) === monoKey(b[i].m)));
const isqrt = (n: number): number | null => {
  const r = Math.round(Math.sqrt(n));
  return r * r === n ? r : null;
};
const qroot = (q: Rat): Rat | null => {
  const a = q.n > 0 ? isqrt(q.n) : null,
    b = isqrt(q.d);
  return a && b ? Q(a, b) : null;
};
const monoRoot = (m: Mono): Mono | null => (Object.values(m).every((k) => k % 2 === 0) ? Object.fromEntries(Object.entries(m).map(([k, n]) => [k, n / 2])) : null);
/** 何の2乗か（9x² → 3x）。2乗でなければ null */
const rootT = (t: PT): Term | null => {
  const c = qroot(t.c),
    m = monoRoot(t.m);
  return c && m ? T(c, m) : null;
};
/** 2乗の形。2x なら (2x)^2 */
const bare = (t: Term): boolean => t.c.d === 1 && (monoDeg(t.m) === 0 || (qeq(t.c, Q1) && monoDeg(t.m) === 1));
const pw = (t: Term, pen?: Pen): string => (pen ? `#${pen}{${bare(t) ? tx(t) : `(${tx(t)})`}^2}` : `${bare(t) ? tx(t) : `(${tx(t)})`}^2`);
const listT = (ts: readonly Term[]): string => ts.map((t) => `$${tx(t)}$`).join('、');
/** 共通因数（符号は正） */
export function contentOf(ts: readonly PT[]): Term {
  const n = ts.reduce((s, t) => gcd(s, Math.abs(t.c.n)), 0),
    d = ts.reduce((s, t) => lcm(s, t.c.d), 1);
  const m: Record<string, number> = {};
  for (const v of Object.keys(ts[0].m)) {
    const k = Math.min(...ts.map((t) => t.m[v] ?? 0));
    if (k) m[v] = k;
  }
  return T(Q(n, d), m);
}

/* ==== 答えの形 ==== */

export interface Fac {
  c: Rat;
  m: Mono;
  fs: { ts: Term[]; n: number }[];
}
/** 答え → 記法 */
export function facMx(f: Fac): string {
  const pre = T(f.c, f.m);
  if (!f.fs.length) return tx(pre);
  const sum = (ts: readonly Term[]): string => sumMx(ts).replace(/\^\{(\d)\}/g, '^$1');
  if (one(pre) && f.fs.length === 1 && f.fs[0].n === 1) return sum(f.fs[0].ts);
  return `${preMx(pre)}${f.fs.map((x) => `(${sum(x.ts)})${x.n > 1 ? `^${x.n}` : ''}`).join('')}`;
}
const preMx = (pre: Term): string => (one(pre) ? '' : one(negT(pre)) ? '-' : tx(pre));
/** 答えを展開した項 */
export function facPoly(f: Fac): Poly {
  let r: Poly = norm([T(f.c, f.m)]);
  for (const x of f.fs) for (let i = 0; i < x.n; i++) r = pmul(r, norm(x.ts));
  return r;
}

/* ==== 和と積：2つの数をさがす ==== */

export interface Pairs {
  /** かけて c になる組（絶対値の小さい数が先） */
  rows: [number, number][];
  /** たして b になる組の番号。無ければ −1 */
  pick: number;
}
/** かけて c になる整数の組。符号は、積 c と和 b の符号から決めておく */
export function pairsOf(b: number, c: number): Pairs {
  const rows: [number, number][] = [],
    a = Math.abs(c);
  for (let d = 1; d * d <= a; d++) {
    if (a % d) continue;
    const e = a / d;
    if (c < 0) rows.push(b < 0 ? [d, -e] : [-d, e]);
    else rows.push(b < 0 ? [-d, -e] : [d, e]);
  }
  return { rows, pick: rows.findIndex(([p, q]) => p + q === b) };
}

/* ==== どの方法が使えるかを見る ==== */

/** A·X² + B·XY + C·Y² の形（X・Y は、係数1の単項式） */
interface QF {
  X: Term;
  Y: Term;
  A: Rat;
  B: Rat;
  C: Rat;
  ts: Term[];
}
/** 3つの項の、X² + XY + Y² の読みかた（どちらの端を X にするかで2通り） */
function quadForms(ts: readonly Term[]): QF[] {
  const out: QF[] = [];
  for (const [i, j, k] of [
    [0, 1, 2],
    [2, 1, 0],
    [0, 2, 1],
    [1, 2, 0],
    [1, 0, 2],
    [2, 0, 1],
  ]) {
    const x = monoRoot(ts[i].m),
      y = monoRoot(ts[k].m);
    if (!x || !y || monoKey(mulM(x, y)) !== monoKey(ts[j].m) || !monoDeg(x)) continue;
    out.push({ X: T(1, x), Y: T(1, y), A: ts[i].c, B: ts[j].c, C: ts[k].c, ts: [ts[i], ts[j], ts[k]] });
  }
  return out;
}
type SqM = { k: 'sq'; X: Term; Y: Term; s: 1 | -1; ts: Term[] };
type PmM = { k: 'pm'; X: Term; Y: Term; ts: Term[] };
type AbM = { k: 'ab'; X: Term; Y: Term; b: number; c: number; P: Pairs; ts: Term[] };
type SplitM = { k: 'split'; X: Term; Y: Term; a: number; b: number; c: number; P: Pairs; ts: Term[] };
/** 組：g はその項、it はくくった形 */
type GroupM = { k: 'group'; sets: { ts: Term[]; it: MItem }[]; B: Term[]; shape: '22' | 'sq' | 'mix'; ts: Term[] };
type Core = SqM | PmM | AbM | SplitM | GroupM;
type Meth = Core | { k: 'cf'; g: Term; rest: Term[] } | { k: 'order'; ts: Term[]; next: Core };

function sqOf(ts: readonly Term[]): SqM | null {
  if (ts.length !== 3) return null;
  for (const f of quadForms(ts)) {
    const a = qroot(f.A),
      c = qroot(f.C);
    if (a && c && qeq(qmul(f.B, f.B), qmul(Q(4), qmul(f.A, f.C)))) return { k: 'sq', X: T(a, f.X.m), Y: T(c, f.Y.m), s: f.B.n > 0 ? 1 : -1, ts: f.ts };
  }
  return null;
}
function pmOf(ts: readonly Term[]): PmM | null {
  if (ts.length !== 2 || ts[0].c.n * ts[1].c.n > 0) return null;
  const [a, b] = ts[0].c.n > 0 ? ts : [ts[1], ts[0]],
    X = rootT(a),
    Y = rootT(negT(b));
  return X && Y ? { k: 'pm', X, Y, ts: [a, b] } : null;
}
function core(ts: readonly Term[]): Core | null {
  if (ts.length === 2) return pmOf(ts);
  if (ts.length === 3) {
    const sq = sqOf(ts);
    if (sq) return sq;
    const fs = quadForms(ts).filter((f) => qint(f.A) && qint(f.B) && qint(f.C));
    for (const f of fs) {
      if (!qeq(f.A, Q1)) continue;
      const P = pairsOf(f.B.n, f.C.n);
      if (P.pick >= 0) return { k: 'ab', X: f.X, Y: f.Y, b: f.B.n, c: f.C.n, P, ts: f.ts };
    }
    for (const f of fs) {
      /* 4x²+8x+3：2x をひとまとまりとみる */
      const r = f.A.n > 1 ? isqrt(f.A.n) : null;
      if (!r || f.B.n % r) continue;
      const P = pairsOf(f.B.n / r, f.C.n);
      if (P.pick >= 0) return { k: 'ab', X: T(r, f.X.m), Y: f.Y, b: f.B.n / r, c: f.C.n, P, ts: f.ts };
    }
    for (const f of fs) {
      if (f.A.n < 2) continue;
      const P = pairsOf(f.B.n, f.A.n * f.C.n);
      if (P.pick >= 0) return { k: 'split', X: f.X, Y: f.Y, a: f.A.n, b: f.B.n, c: f.C.n, P, ts: f.ts };
    }
    return null;
  }
  return groupOf(ts);
}
const prod = (c: Rat, m: Mono, ts: Term[], n: number = 1): Prod => ({ k: 'p', id: `p${T(1).id}`, c, m, fs: Array.from({ length: n }, () => ts), pw: [n] });

/** 4つ以上の項を、共通の部分ができるように組に分ける */
function groupOf(ts: readonly Term[]): GroupM | null {
  const n = ts.length;
  if (n < 4 || n > 6) return null;
  const idx = ts.map((_, i) => i),
    sub = (a: readonly number[]): Term[] => a.map((i) => ts[i]),
    rest = (a: readonly number[]): number[] => idx.filter((i) => !a.includes(i));
  /** 共通因数でくくって、かっこの中が B（か −B）になるか */
  const as = (g: Term[], B: Term[]): MItem | null => {
    const c = contentOf(g),
      r = g.map((t) => divT(t, c));
    return same(r, B) ? prod(c.c, c.m, B) : anti(r, B) ? prod(qneg(c.c), c.m, B) : null;
  };
  /** 組の項を、かっこの中の順にならべる */
  const sort = (g: Term[], it: MItem, B: Term[]): Term[] => {
    const k = it.k === 'p' ? T(it.c, it.m) : T(1);
    return B.map((b) => g.find((t) => same([t], [mulT(b, k)]))!);
  };
  const halves: number[][] = n === 4 ? [[0, 1], [0, 2], [0, 3]] : n === 6 ? [[0, 1, 2], [0, 1, 3], [0, 1, 4], [0, 1, 5], [0, 2, 3], [0, 2, 4], [0, 2, 5], [0, 3, 4], [0, 3, 5], [0, 4, 5]] : [];
  for (const h of halves) {
    const g1 = sub(h),
      g2 = sub(rest(h)),
      c = contentOf(g1),
      neg = g1[0].c.n < 0,
      k = neg ? negT(c) : c,
      B = g1.map((t) => divT(t, k)),
      i2 = as(g2, B);
    if (!i2 || (one(contentOf(g1)) && one(contentOf(g2)))) continue;
    const s2 = sort(g2, i2, B);
    return { k: 'group', shape: '22', B, ts: [...g1, ...s2], sets: [{ ts: g1, it: prod(k.c, k.m, B) }, { ts: s2, it: i2 }] };
  }
  /* 3つの項が 2乗の形になる組 */
  const trios: number[][] = [];
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) trios.push([i, j, k]);
  for (const g of trios) {
    for (const s of [1, -1] as const) {
      const sq = sqOf(s > 0 ? sub(g) : negs(sub(g)));
      if (!sq) continue;
      const B = [sq.X, T(qmul(Q(sq.s), sq.Y.c), sq.Y.m)],
        R = sub(rest(g)),
        me = { ts: s > 0 ? sq.ts : negs(sq.ts), it: prod(Q(s), {}, B, 2) };
      if (R.length === 1) {
        if (R[0].c.n * s < 0 && rootT(s > 0 ? negT(R[0]) : R[0])) {
          const o = { ts: R, it: R[0] as MItem },
            sets = s > 0 ? [me, o] : [o, me];
          return { k: 'group', shape: 'sq', B, sets, ts: sets.flatMap((x) => x.ts) };
        }
      } else if (s > 0) {
        if (R.length === 3) {
          const q2 = sqOf(negs(R));
          if (q2) {
            const sets = [me, { ts: negs(q2.ts), it: prod(Q(-1), {}, [q2.X, T(qmul(Q(q2.s), q2.Y.c), q2.Y.m)], 2) }];
            return { k: 'group', shape: 'sq', B, sets, ts: sets.flatMap((x) => x.ts) };
          }
        }
        for (const last of R.length === 3 ? R.filter((t) => !monoDeg(t.m)) : [null]) {
          const mid = R.filter((t) => t !== last),
            it = mid.length === 2 ? as(mid, B) : null;
          if (!it || it.k !== 'p' || (last && pairsOf(it.c.n, last.c.n).pick < 0) || (last && monoDeg(it.m))) continue;
          const sets = [me, { ts: sort(mid, it, B), it: it as MItem }, ...(last ? [{ ts: [last], it: last as MItem }] : [])];
          return { k: 'group', shape: 'mix', B, sets, ts: sets.flatMap((x) => x.ts) };
        }
      }
    }
  }
  /* x²−y²+x+y：2乗の差と、残りの組 */
  if (n === 4)
    for (const h of [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]) {
      const pm = pmOf(sub(h));
      if (!pm) continue;
      const P = [pm.X, pm.Y],
        M = [pm.X, negT(pm.Y)],
        g2 = sub(rest(h));
      for (const B of [P, M]) {
        const it = as(g2, B);
        if (!it) continue;
        const sets = [{ ts: pm.ts, it: { k: 'p', id: T(1).id, c: Q1, m: {}, fs: [P, M], pw: [1, 1] } as MItem }, { ts: sort(g2, it, B), it }];
        return { k: 'group', shape: 'mix', B, sets, ts: sets.flatMap((x) => x.ts) };
      }
    }
  return null;
}
/** その式で、つぎに使う方法。もう分解できない（か、分からない）ときは null */
function look(ts: readonly Term[], part: boolean = false): Meth | null {
  if (ts.length < 2) return null;
  const g = contentOf(ts);
  /* 公式から出てきた (x/2+1/3) のようなかっこは、分数をくくり出さない（教科書の答えの形） */
  if (part && !qint(g.c)) return null;
  if (!qint(g.c)) {
    const c = sqOf(ts) ?? pmOf(ts);
    if (c) return ordered(ts, c);
  }
  if (!one(g)) {
    const k = ts[0].c.n < 0 ? negT(g) : g;
    return { k: 'cf', g: k, rest: ts.map((t) => divT(t, k)) };
  }
  if (degOf(ts) < 2) return null;
  const c = core(ts);
  if (c) return ordered(ts, c);
  if (ts.length === 3) {
    const n = core(negs(ts));
    if (n) return sameOrder(n.ts, negs(ts)) ? { k: 'cf', g: T(-1), rest: negs(ts) } : { k: 'order', ts: negs(n.ts), next: n };
  }
  return null;
}
const ordered = (ts: readonly Term[], c: Core): Meth => (sameOrder(ts, c.ts) || c.k === 'group' ? c : { k: 'order', ts: c.ts, next: c });

/** 整数（有理数）の範囲で、もう分解できないと言い切れるか */
function irreducible(ts: readonly Term[]): boolean {
  if (degOf(ts) < 2) return true;
  const vs = [...new Set(ts.flatMap((t) => Object.keys(t.m)))];
  /* ある文字について1次で、その係数が数だけ */
  if (vs.some((v) => ts.filter((t) => t.m[v]).length === 1 && ts.some((t) => t.m[v] === 1 && monoDeg(t.m) === 1))) return true;
  const ratio = (a: Mono, b: Mono): number => vs.reduce((g, v) => gcd(g, Math.abs((a[v] ?? 0) - (b[v] ?? 0))), 0);
  if (ts.length === 2) {
    const k = ratio(ts[0].m, ts[1].m),
      r = qneg(qdiv(ts[1].c, ts[0].c));
    return k === 1 || (k === 2 && !qroot(r));
  }
  if (ts.length === 3)
    return quadForms(ts).some((f) => {
      const d = qsub(qmul(f.B, f.B), qmul(Q(4), qmul(f.A, f.C)));
      return ratio(f.X.m, f.Y.m) === 1 && (d.n < 0 || (d.n > 0 && !qroot(d)));
    });
  return false;
}
const HARD = 'この式は、中学校で習うやり方では、因数分解できない形です。式を見直してみてください（例：x²+5x+6）';

/* ==== 図 ==== */

/** 共通因数の図の中身。g 共通因数、t もとの項、cof くくったあとの項（どれも記法） */
export interface Strip {
  g: string;
  t: readonly string[];
  cof: readonly string[];
  pens?: readonly Pen[];
}
/** 高さの同じ長方形をならべる図。0 ばらばら（面積だけ）、1 たてとよこの長さを書く、2 くっつけて1つにする */
export function stripFig(s: Strip, st: 0 | 1 | 2): Scene {
  const n = s.t.length,
    gw = Math.min(64, emWide(s.g) * 15 + 12),
    need = s.t.map((t, i) => Math.max(40, emWide(t) * 15 + 14, emWide(s.cof[i]) * 14 + 10)),
    room = 327 - gw * n - 6,
    k = Math.min(1.25, room / need.reduce((a, b) => a + b, 0)),
    w = need.map((x) => x * k),
    pens = s.pens ?? (['a', 'b', 'c', 'e', 'g', 'a'] as const),
    y0 = 40,
    H = 62,
    els: El[] = [];
  const total = w.reduce((a, b) => a + b, 0);
  let x = (327 - total - gw * (st === 2 ? 1 : n)) / 2 + gw;
  const x0 = x;
  s.t.forEach((t, i) => {
    els.push(boxAt(`c${i}`, x, y0, w[i], H, { pen: pens[i], fill: 0.16, w: 1.6 }));
    els.push(txt(`t${i}`, at(x + w[i] / 2, y0 + H / 2), t, { pen: pens[i], size: fitSize(t, w[i] - 8, 17, 10), bold: true }));
    if (st) els.push(txt(`k${i}`, at(x + w[i] / 2, y0 - 16), s.cof[i], { size: fitSize(s.cof[i], w[i] - 4, 16, 10), hot: st === 2 }));
    if (st === 1 || (st === 2 && !i)) {
      els.push(seg(`e${i}`, at(x, y0), at(x, y0 + H), { pen: 'd', w: 4.5, hot: true, enter: 'fade' }));
      els.push(txt(`g${i}`, at(x - gw / 2, y0 + H / 2), s.g, { pen: 'd', size: fitSize(s.g, gw - 8, 17, 10), bold: true }));
    }
    x += w[i] + (st === 2 ? 0 : gw);
  });
  if (st === 2) els.push(boxAt('all', x0, y0, total, H, { pen: 'd', w: 2.6 }));
  return paper(els, 110, st === 2 ? `高さが同じ長方形${n}つを、くっつけて1つにした図` : `面積が、それぞれの項になっている長方形${n}つ${st ? '。高さはどれも同じ' : ''}`);
}

/** タイルで見せられる大きさか */
export const tileOk = (b: number, c: number): boolean => b >= 2 && c >= 1 && b <= 12 && c <= 36;
const TW = 150;
/** x² 1まい・x が b まい・1 が c まいのタイル。loose ばらばら、rect は (x+p)(x+q) の長方形。x0・y0 は左上（px） */
export function tiles(b: number, c: number, p: number, q: number, st: 'loose' | 'rect', x0: number = 0, y0: number = 0, v: string = 'x'): El[] {
  const L = 54,
    els: El[] = [],
    lo = Math.min(p, q),
    hi = Math.max(p, q);
  if (st === 'loose') {
    const pitch = Math.min(13, TW / b),
      u = 9,
      cols = Math.max(5, Math.ceil(Math.sqrt(c * 1.3))),
      sx = x0 + L + 18,
      gap = Math.min(12.5, (TW - L - 18) / cols);
    els.push(boxAt('X', x0, y0 + 14, L, L, { pen: 'e', fill: 0.2 }), txt('Xt', at(x0 + L / 2, y0 + 14 + L / 2), `${v}^2`, { pen: 'e', size: 15, bold: true }));
    for (let i = 0; i < b; i++) {
      const x = x0 + i * pitch,
        y = y0 + 98;
      els.push(poly(`x${i}`, [at(x, y), at(x + u, y), at(x + u, y + L), at(x, y + L)], { pen: 'a', fill: 0.22, w: 1.3, enter: 'fade' }));
    }
    for (let i = 0; i < c; i++) els.push(boxAt(`u${i}`, sx + (i % cols) * gap, y0 + 14 + Math.floor(i / cols) * gap, u, u, { pen: 'b', fill: 0.3, w: 1.2 }));
    els.push(txt('xn', at(x0 + 24, y0 + 86), coefMx(Q(b), v, true), { pen: 'a', size: 14, bold: true }));
    els.push(txt('un', at(sx + 12, y0 + 3), `${c}`, { pen: 'b', size: 14, bold: true }));
    return els;
  }
  const u = Math.min(12, (TW - 22 - L) / hi, 90 / Math.max(lo, 1)),
    ox = x0 + 22,
    oy = y0 + 24,
    e = L; // x の長さ
  els.push(boxAt('X', ox, oy, e, e, { pen: 'e', fill: 0.2 }), txt('Xt', at(ox + e / 2, oy + e / 2), `${v}^2`, { pen: 'e', size: 15, bold: true }));
  /* 右にたてに hi 本、下によこに lo 本。よこの棒は、たての棒が 90° まわったもの（頂点の対応を回転に合わせる） */
  for (let i = 0; i < b; i++) {
    if (i < hi) {
      const x = ox + e + i * u;
      els.push(poly(`x${i}`, [at(x, oy), at(x + u, oy), at(x + u, oy + e), at(x, oy + e)], { pen: 'a', fill: 0.22, w: 1.3, enter: 'fade' }));
    } else {
      const y = oy + e + (i - hi) * u;
      els.push(poly(`x${i}`, [at(ox, y + u), at(ox, y), at(ox + e, y), at(ox + e, y + u)], { pen: 'a', fill: 0.22, w: 1.3, enter: 'fade' }));
    }
  }
  for (let i = 0; i < c; i++) els.push(boxAt(`u${i}`, ox + e + (i % hi) * u, oy + e + Math.floor(i / hi) * u, u, u, { pen: 'b', fill: 0.3, w: 1.2 }));
  const pl = p <= q ? 'c' : 'd',
    ph = p <= q ? 'd' : 'c';
  els.push(txt('lx', at(ox + e / 2, oy - 12), v, { size: 15 }), txt('lx2', at(ox - 13, oy + e / 2), v, { size: 15 }));
  els.push(txt('lq', at(ox + e + (hi * u) / 2, oy - 12), `${hi}`, { pen: ph, size: 15, bold: true }), txt('lp', at(ox - 13, oy + e + (lo * u) / 2), `${lo}`, { pen: pl, size: 15, bold: true }));
  return els;
}
/** タイルだけの図（大きく、まん中に） */
export function tileScene(b: number, c: number, p: number, q: number, st: 'loose' | 'rect'): Scene {
  return paper(tiles(b, c, p, q, st, 88, 2), 170, tileAlt(b, c, p, q, st));
}
const tileAlt = (b: number, c: number, p: number, q: number, st: 'loose' | 'rect'): string => (st === 'loose' ? `x² のタイル1まい、x のタイル${b}まい、1のタイル${c}まいが、ばらばらに置いてある` : `ぜんぶのタイルで、たて x+${Math.min(p, q)}、よこ x+${Math.max(p, q)} の長方形ができた`);
/** 1 のタイルを d×e にならべてみたとき、x のタイルが足りるか（なぜ？ の図） */
export function tryScene(b: number, d: number, e: number): Scene {
  const L = 54,
    lo = Math.min(d, e),
    hi = Math.max(d, e),
    u = Math.min(12, 150 / hi, 84 / lo),
    ox = 66,
    oy = 24,
    els: El[] = [boxAt('X', ox, oy, L, L, { pen: 'e', fill: 0.2 }), txt('Xt', at(ox + L / 2, oy + L / 2), 'x^2', { pen: 'e', size: 15, bold: true })],
    need = lo + hi;
  for (let i = 0; i < Math.max(b, need); i++) {
    const have = i < b,
      o = have ? { pen: 'a' as const, fill: 0.22, w: 1.3 } : { pen: 'e' as const, dash: true, w: 1.3 };
    if (i < hi) els.push(poly(`x${i}`, [at(ox + L + i * u, oy), at(ox + L + (i + 1) * u, oy), at(ox + L + (i + 1) * u, oy + L), at(ox + L + i * u, oy + L)], { ...o, enter: 'fade' }));
    else if (i < need) els.push(poly(`x${i}`, [at(ox, oy + L + (i - hi + 1) * u), at(ox, oy + L + (i - hi) * u), at(ox + L, oy + L + (i - hi) * u), at(ox + L, oy + L + (i - hi + 1) * u)], { ...o, enter: 'fade' }));
    else els.push(poly(`x${i}`, [at(4 + (i - need) * 12, oy), at(13 + (i - need) * 12, oy), at(13 + (i - need) * 12, oy + L), at(4 + (i - need) * 12, oy + L)], { ...o, enter: 'fade' }));
  }
  for (let i = 0; i < lo * hi; i++) els.push(boxAt(`u${i}`, ox + L + (i % hi) * u, oy + L + Math.floor(i / hi) * u, u, u, { pen: 'b', fill: 0.3, w: 1.2 }));
  els.push(txt('lq', at(ox + L + (hi * u) / 2, oy - 13), `${hi}`, { size: 15, bold: true }), txt('lp', at(ox - 14, oy + L + Math.max(8, (lo * u) / 2)), `${lo}`, { size: 15, bold: true }));
  const say = need === b ? `x のタイルが、ちょうど ${b} まい` : need > b ? `x のタイルが、${need - b} まい足りない` : `x のタイルが、${b - need} まいあまる`;
  els.push(txt('say', at(163, 176), `"${say}"`, { pen: need === b ? 'c' : 'e', size: 14, bold: true }));
  return paper(els, 190, `1 のタイルを ${lo}×${hi} にならべた図。${say}`);
}

export interface AbSpec {
  b: number;
  c: number;
  /** 公式の x・もう1つの文字（省くと x と 1） */
  X?: Term;
  Y?: Term;
}
export interface AbState {
  /** 数がまだ分からない（展開する前など） */
  blank?: boolean;
  /** 積の組を、いくつ書くか（省くと 0） */
  rows?: number;
  /** 和を、いくつ書くか */
  sums?: number;
  /** 合う組を光らせる */
  hit?: boolean;
  /** 下の (x+□)(x+□) の、□ の前の符号を、決まったものにする */
  sign?: boolean;
  /** 下の (x+□)(x+□) に、数を入れる */
  fill?: boolean;
  /** タイルを長方形にする */
  rect?: boolean;
  /** 下の (x+□)(x+□) を書かない */
  noFoot?: boolean;
}
const MAXR = 7;
/** 表に出す組（多いときは、答えのまわりだけ） */
function shownRows(P: Pairs, b: number): { rows: [number, number][]; from: number } {
  if (P.rows.length <= MAXR) return { rows: P.rows, from: 0 };
  const near = P.pick >= 0 ? P.pick : P.rows.reduce((best, r, i) => (Math.abs(r[0] + r[1] - b) < Math.abs(P.rows[best][0] + P.rows[best][1] - b) ? i : best), 0),
    from = Math.max(0, Math.min(P.rows.length - MAXR, near - 4));
  return { rows: P.rows.slice(from, from + MAXR), from };
}
/** 「かけて c、たして b」の表。小さい正の数なら、左にタイルの図がつく */
export function abFig(a: AbSpec, st: AbState = {}): Scene {
  const P = pairsOf(a.b, a.c),
    { rows, from } = shownRows(P, a.b),
    X = a.X ?? T(1, { x: 1 }),
    Y = a.Y ?? T(1),
    tl = !st.blank && one(Y) && one(T(X.c)) && /^[a-z]$/.test(tx(X)) && tileOk(a.b, a.c) && P.pick >= 0 && !st.noFoot,
    x0 = tl ? 160 : 30,
    w = tl ? 167 : 267,
    els: El[] = [],
    n = st.rows ?? 0,
    m = st.sums ?? 0,
    pick = P.pick - from;
  if (tl) els.push(...tiles(a.b, a.c, ...P.rows[P.pick], st.rect ? 'rect' : 'loose', 0, 6, tx(X)));
  const c1 = x0 + w * 0.32,
    c2 = x0 + w * 0.78,
    head = (s: string, v: number): string => `"${s}"${st.blank ? '？' : nMx(v)}`;
  els.push(boxAt('h1', x0, 0, w * 0.6, 26, { pen: 'k', fill: 0.06, line: false }), boxAt('h2', x0 + w * 0.6 + 3, 0, w * 0.4 - 3, 26, { pen: 'k', fill: 0.06, line: false }));
  els.push(txt('h1t', at(c1, 13), head('かけて ', a.c), { size: 14, bold: true }), txt('h2t', at(c2 + 2, 13), head('たして ', a.b), { size: fitSize(head('たして ', a.b), w * 0.4 - 4, 14, 10), bold: true }));
  const R = 23;
  rows.forEach(([p, q], i) => {
    if (i >= n) return;
    const y = 30 + i * R,
      ok = i === pick,
      on = st.hit && ok,
      off = st.hit && !ok;
    if (on) els.push(boxAt('hit', x0, y + 1, w, R - 2, { pen: 'c', fill: 0.16, hot: true }));
    els.push(txt(`r${i}`, at(c1, y + R / 2), `${on ? `#c{${nMx(p)}}` : nMx(p)}"　と　"${on ? `#d{${nMx(q)}}` : nMx(q)}`, { size: 15, bold: !!on, o: off ? 0.42 : 1 }));
    if (i < m) {
      els.push(txt(`s${i}`, at(c2 - 6, y + R / 2), nMx(p + q), { size: 15, bold: !!on, o: off ? 0.42 : 1 }));
      els.push(txt(`m${i}`, at(x0 + w - 11, y + R / 2), ok ? '"○"' : '"×"', { size: 13, pen: ok ? 'c' : 'e', bold: true, o: off ? 0.5 : 1 }));
    }
  });
  const fy = 30 + rows.length * R + 18,
    y1 = one(Y) ? '' : tx(Y);
  if (!st.noFoot) {
    const hole = '□',
      yes = st.fill && pick >= 0,
      [p, q] = pick >= 0 ? rows[pick] : [0, 0],
      f = (v: number, pen: Pen, neg: boolean): string => (yes ? `#${pen}{${coefMx(Q(v), y1, false)}}` : `${st.sign && neg ? '-' : '+'}${hole}${y1}`),
      n1 = a.c > 0 ? a.b < 0 : a.b >= 0,
      n2 = a.b < 0,
      s = `(${tx(X)}${f(p, 'c', n1)})(${tx(X)}${f(q, 'd', n2)})`;
    els.push(txt('foot', at(x0 + w / 2, fy), yes && y1 === '' ? `(${tx(X)}#c{${sMx(p)}})(${tx(X)}#d{${sMx(q)}})` : s, { size: fitSize(s, w - 4, 17, 11), bold: true, hot: !!yes }));
  }
  const h = Math.max(tl ? 172 : 0, st.noFoot ? fy - 12 : fy + 14);
  const alt = `かけて ${st.blank ? '？' : a.c} になる組の表${n ? `。${rows.slice(0, n).map(([p, q]) => `${p} と ${q}`).join('、')}` : ''}${st.hit && pick >= 0 ? `。たして ${a.b} になるのは ${rows[pick].join(' と ')}` : ''}`;
  return paper(els, h, `${tl ? `${tileAlt(a.b, a.c, ...P.rows[P.pick], st.rect ? 'rect' : 'loose')}。` : ''}${alt}`.replace(/-/g, '−'));
}
/** 表の行の数 */
export const abRows = (b: number, c: number): number => Math.min(MAXR, pairsOf(b, c).rows.length);

/** 2乗の形か、しらべる図。0 項だけ、1 はじめとおわりが何の2乗か、2 まん中をたしかめる、3 (○±△)² */
export function sqFig(m: { X: Term; Y: Term; s: 1 | -1; ts: readonly Term[] }, st: 0 | 1 | 2 | 3): Scene {
  const tl = one(T(m.X.c)) && /^[a-z]$/.test(tx(m.X)) && !monoDeg(m.Y.m) && m.Y.c.d === 1 && m.s > 0 && tileOk(m.Y.c.n * 2, m.Y.c.n ** 2);
  const x0 = tl ? 160 : 10,
    w = tl ? 167 : 307,
    cw = w / 3,
    cx = [0, 1, 2].map((i) => x0 + cw * (i + 0.5)),
    y = 46,
    els: El[] = [],
    look = pensOf(m.ts.map((t) => t.m)),
    pens = m.ts.map((t) => look(t.m));
  if (tl) els.push(...tiles(m.Y.c.n * 2, m.Y.c.n ** 2, m.Y.c.n, m.Y.c.n, st === 3 ? 'rect' : 'loose', 0, 6, tx(m.X)));
  m.ts.forEach((t, i) => {
    const s = tx(t, i === 0);
    els.push(boxAt(`q${i}`, cx[i] - cw / 2 + 3, y - 32, cw - 6, 32, { pen: pens[i], fill: 0.15 }));
    els.push(txt(`qt${i}`, at(cx[i], y - 16), s, { size: fitSize(s, cw - 10, 17, 9), bold: true }));
  });
  if (st >= 1) {
    els.push(seg('l0', at(cx[0], y + 36), at(cx[0], y + 3), { pen: 'a', ends: '>' }), seg('l2', at(cx[2], y + 36), at(cx[2], y + 3), { pen: 'c', ends: '>' }));
    els.push(txt('n0', at(cx[0] + (tl ? 17 : 24), y + 20), '"2乗"', { size: 11, pen: 'g' }), txt('n2', at(cx[2] - (tl ? 17 : 24), y + 20), '"2乗"', { size: 11, pen: 'g' }));
    els.push(txt('nX', at(cx[0], y + 50), tx(m.X), { pen: 'a', size: fitSize(tx(m.X), cw - 8, 18, 10), bold: true, hot: st === 1 }), txt('nY', at(cx[2], y + 50), tx(m.Y), { pen: 'c', size: fitSize(tx(m.Y), cw - 8, 18, 10), bold: true, hot: st === 1 }));
  }
  if (st >= 2) {
    const s = `2×${px(m.X)}×${px(m.Y)}`;
    els.push(seg('l1', at(cx[1], y + 64), at(cx[1], y + 3), { pen: 'd', ends: '>' }));
    els.push(txt('mid', at(cx[1], y + 76), `2×#a{${px(m.X)}}×#c{${px(m.Y)}}`, { size: fitSize(s, cw + (tl ? 26 : 34), 16, 10), bold: true, hot: st === 2, box: true }));
  }
  if (st === 3) els.push(txt('foot', at(x0 + w / 2, y + 110), `(#a{${tx(m.X)}}${m.s > 0 ? '+' : '-'}#c{${tx(m.Y)}})^2`, { size: 20, bold: true, hot: true }));
  return paper(els, 176, `3つの項を、${st < 2 ? 'はじめ・まん中・おわりに分けた図' : 'まん中が2倍の形になっているか、たしかめる図'}`);
}

/** 2乗の差：t = 0 角が欠けた正方形、1 長方形。数や文字が入らないときは、AreaFig の側で文字を小さくする */
function pmArea(m: { X: Term; Y: Term }): AreaFig {
  return new AreaFig([m.X, m.Y], [m.X, negT(m.Y)], { rowPen: ['a', 'c'], colPen: ['a', 'c'] });
}
/** 式の中の、同じかっこを箱にした図。st 1 で、箱が A に変わる */
interface Chunk {
  s: string;
  id: string;
  pen?: Pen;
  pow?: number;
}
type Letter = { B: Term[]; L: string; pen: Pen };
/** 式を、よこ1列にかく。pen のある所は箱に入れる */
function chunkRow(ch: readonly Chunk[], hot: boolean): El[] {
  const wide = (z: number): number[] => ch.map((c) => emWide(c.s) * z + (c.pen ? 16 : 6) + (c.pow && c.pow > 1 ? 10 : 0));
  let z = 18;
  while (z > 9 && wide(z).reduce((a, b) => a + b, 0) > 318) z -= 0.5;
  const ws = wide(z),
    els: El[] = [];
  let x = (327 - ws.reduce((a, b) => a + b, 0)) / 2;
  ch.forEach((c, i) => {
    const w = ws[i],
      bw = w - (c.pow && c.pow > 1 ? 10 : 0);
    if (c.pen) els.push(boxAt(`${c.id}b`, x + 1, 12, bw - 2, 34, { pen: c.pen, fill: 0.16, hot }));
    els.push(txt(c.id, at(x + bw / 2, 29), c.s, { size: z, bold: !!c.pen, ...(c.pen ? { pen: c.pen } : {}) }));
    if (c.pow && c.pow > 1) els.push(txt(`${c.id}p`, at(x + bw + 4, 14), String(c.pow), { size: 13, bold: true }));
    x += w;
  });
  return els;
}
/** A をもとにもどす図。st 0 箱の中は A、1 箱の中が、もとの式になる */
function backFig(fs: readonly { ts: Term[]; n: number }[], letters: readonly Letter[], st: 0 | 1): Scene {
  const ch: Chunk[] = [];
  let k = 0;
  const put = (s: string, pen?: Pen): void => void ch.push({ s, id: `${pen ? 'b' : 'w'}${k++}`, ...(pen ? { pen } : {}) });
  fs.forEach((f) => {
    put('"("');
    f.ts.forEach((t, i) => {
      const l = letters.find((x) => t.m[x.L]);
      if (!l) return put(tx(t, i === 0));
      const c = T(t.c, divM(t.m, { [l.L]: 1 })),
        s = one(c) ? (i ? '+' : '') : one(negT(c)) ? '-' : tx(c, i === 0);
      if (s) put(s);
      put(st ? sumMx(l.B) : `\\${l.L}`, l.pen);
    });
    put('")"');
    ch[ch.length - 1].pow = f.n;
  });
  const els = chunkRow(ch, st === 1);
  letters.forEach((l, i) => {
    const y = 78 + i * 40,
      s = sumMx(l.B),
      bw = Math.max(54, emWide(s) * 17 + 18);
    els.push(boxAt(`kb${i}`, 104, y - 16, 40, 32, { pen: l.pen, fill: 0.3 }), txt(`kl${i}`, at(124, y), `\\${l.L}`, { pen: l.pen, size: 18, bold: true }));
    els.push(txt(`ke${i}`, at(161, y), '"→"', { size: 17 }));
    els.push(boxAt(`k${i}`, 178, y - 16, bw, 32, { pen: l.pen, fill: 0.16 }), txt(`kt${i}`, at(178 + bw / 2, y), s, { pen: l.pen, size: 17, bold: true }));
  });
  return paper(els, 60 + letters.length * 40, `かけ算の形の中の ${letters.map((l) => l.L).join('・')} を${st ? '、もとの式にもどした図' : '箱でかこんだ図'}`);
}
function letFig(its: readonly MItem[], letters: readonly Letter[], st: 0 | 1): Scene {
  const ch: Chunk[] = [];
  let k = 0;
  its.forEach((it, i) => {
    if (it.k === 't') ch.push({ s: tx(it, i === 0), id: `w${k++}` });
    else if (it.k === 'p') {
      const c = T(it.c, it.m),
        s = one(c) ? (i ? '+' : '') : one(negT(c)) ? '-' : tx(c, i === 0);
      if (s) ch.push({ s, id: `w${k++}` });
      runs(it.fs).forEach(({ ts, n }) => {
        const l = letters.find((x) => same(x.B, ts)),
          l2 = l ? undefined : letters.find((x) => same(x.B, ts.filter((t) => monoDeg(t.m))));
        if (l2) {
          ch.push({ s: '"("', id: `w${k++}` }, { s: st ? `\\${l2.L}` : sumMx(l2.B), id: `b${k++}`, pen: l2.pen });
          ch.push({ s: ts.filter((t) => !monoDeg(t.m)).map((t) => tx(t, false)).join(''), id: `w${k++}` }, { s: '")"', id: `w${k++}`, pow: n });
          return;
        }
        ch.push(l ? { s: st ? `\\${l.L}` : sumMx(ts), id: `b${k++}`, pen: l.pen, pow: n } : { s: `(${sumMx(ts)})${n > 1 ? `^${n}` : ''}`, id: `w${k++}` });
      });
    }
  });
  const els = chunkRow(ch, st === 0);
  letters.forEach((l, i) => {
    const y = 78 + i * 40,
      s = sumMx(l.B),
      bw = Math.max(54, emWide(s) * 17 + 18);
    els.push(boxAt(`k${i}`, 150 - bw, y - 16, bw, 32, { pen: l.pen, fill: 0.16 }), txt(`kt${i}`, at(150 - bw / 2, y), s, { pen: l.pen, size: 17, bold: true }));
    els.push(txt(`ke${i}`, at(166, y), st ? '=' : '"→"', { size: 17 }));
    els.push(boxAt(`kb${i}`, 182, y - 16, 40, 32, { pen: l.pen, fill: st ? 0.3 : 0.05, dash: !st, hot: !!st }), txt(`kl${i}`, at(202, y), st ? `\\${l.L}` : '？', { pen: l.pen, size: 18, bold: true }));
  });
  return paper(els, 60 + letters.length * 40, `式の中の、同じかっこを箱でかこんだ図${st ? `。${letters.map((l) => `箱を ${l.L}`).join('、')} に書きかえた` : ''}`);
}

/** 項のカードを、組ごとにならべた図。st 0 ばらばら、1 組に分ける、2 組をくくった形も書く */
function cardFig(sets: readonly { ts: Term[]; it: MItem }[], order: readonly Term[], st: 0 | 1 | 2): Scene {
  const all = sets.flatMap((s) => s.ts),
    pens: Pen[] = ['a', 'c', 'b'],
    gap = st ? 18 : 5,
    els: El[] = [];
  const wide = (z: number): number[] => all.map((t) => emWide(tx(t, false)) * z + 14);
  let z = 17;
  while (z > 9 && wide(z).reduce((a, b) => a + b, 0) > 318 - all.length * 4 - 18 * (sets.length - 1) - 12) z -= 0.5;
  const ws = wide(z),
    find = (t: Term): number => all.findIndex((u) => same([u], [t]));
  /* はじめは、打った順番にならべる */
  const seq = st ? all.map((_, i) => i) : order.map(find),
    who = all.map((t) => sets.findIndex((s) => s.ts.includes(t)));
  const total = ws.reduce((a, b) => a + b, 0) + 4 * (all.length - 1) + (st ? (gap - 4) * (sets.length - 1) : 0);
  let x = (327 - total) / 2;
  const span: [number, number][] = sets.map(() => [999, 0]);
  seq.forEach((i, n) => {
    if (n) x += st && who[i] !== who[seq[n - 1]] ? gap : 4;
    els.push(boxAt(`c${i}`, x, 14, ws[i], 34, { pen: st ? pens[who[i]] : 'g', fill: 0.14 }), txt(`ct${i}`, at(x + ws[i] / 2, 31), tx(all[i], n === 0), { size: z, bold: true }));
    const s = span[who[i]];
    s[0] = Math.min(s[0], x);
    s[1] = Math.max(s[1], x + ws[i]);
    x += ws[i];
  });
  if (st)
    sets.forEach((s, i) => {
      const [a, b] = span[i],
        m = (a + b) / 2;
      els.push(seg(`g${i}`, at(a, 56), at(b, 56), { pen: pens[i], w: 3 }));
      if (st === 2) {
        const v = itemMx(s.it, i === 0);
        els.push(seg(`ga${i}`, at(m, 60), at(m, 80), { pen: pens[i], ends: '>' }), txt(`gt${i}`, at(m, 96), v, { pen: pens[i], size: fitSize(v, Math.max(b - a + 14, 48), 18, 10), bold: true, hot: true }));
      }
    });
  return paper(els, 112, `項のカード${all.length}まい${st ? `を、${sets.length}つの組に分けた図` : ''}`);
}

/** 積と和の符号から、2つの数の符号を決める表（当てはまる行が光る。all なら、どの行も光らせない） */
export function signTable(b: number, c: number, all: boolean = false): Scene {
  const me = all ? -1 : c > 0 ? (b > 0 ? 0 : 1) : b > 0 ? 2 : 3,
    data = [
      ['+', '+', '"どちらも 正"'],
      ['+', '-', '"どちらも 負"'],
      ['-', '+', '"正と負（絶対値は正が大）"'],
      ['-', '-', '"正と負（絶対値は負が大）"'],
    ];
  const rows: (string | Cell)[][] = [['かけて', 'たして', '2つの数'], ...data.map((r, i) => r.map((v): Cell => ({ v, ...(i === me ? { fill: 'c' as Pen, bold: true } : {}) })))];
  const t = table('t', rows, { head: 'row', rowH: 30, cols: [66, 66, 190], size: 14 });
  return paper(t.els, t.h, '積の符号と和の符号から、2つの数の符号を決める表');
}

/* ==== 式を書く ==== */

const runs = (fs: readonly Term[][]): { ts: Term[]; n: number }[] => {
  const out: { ts: Term[]; n: number }[] = [];
  for (const f of fs) {
    const l = out[out.length - 1];
    if (l && same(l.ts, f)) l.n++;
    else out.push({ ts: f, n: 1 });
  }
  return out;
};
/** かっこのまとまり → 記法。B と同じかっこは、色をつける。show1 なら、±1 も書く（1×(y-1)） */
function itemMx(it: MItem, first: boolean, B?: readonly Term[], show1?: boolean): string {
  if (it.k === 't') return tx(it, first);
  if (it.k !== 'p') return '';
  const c = T(it.c, it.m),
    unit = one(c) || one(negT(c));
  const pre = unit ? `${it.c.n < 0 ? '-' : first ? '' : '+'}${show1 && it.fs.length === 1 ? '1×' : ''}` : tx(c, first);
  return `${pre}${runs(it.fs)
    .map(({ ts, n }) => {
      const s = `(${sumMx(ts)})`;
      return `${B && same(ts, B) ? `#d{${s}}` : s}${n > 1 ? `^${n}` : ''}`;
    })
    .join('')}`;
}
const itemsMx = (its: readonly MItem[], B?: readonly Term[], show1?: boolean): string => its.map((it, i) => itemMx(it, i === 0, B, show1)).join('');
const valOf = (it: MItem): Poly => (it.k === 't' ? norm([it]) : it.k === 'p' ? it.fs.reduce<Poly>((s, f) => pmul(s, norm(f)), norm([T(it.c, it.m)])) : []);
const valAll = (its: readonly MItem[]): Poly => its.reduce<Poly>((s, it) => padd(s, valOf(it)), []);

/* ==== なぜ？ ==== */

function whyCf(s: Strip, g: Term, ts: readonly Term[], rest: readonly Term[]): Why {
  const u = rest.findIndex((t) => qeq(qabs(t.c), Q1) && !monoDeg(t.m));
  return why(
    'なぜ、前にくくり出せるの？',
    '分配法則 $m(a+b)=ma+mb$ を、**右から左へ**使っている。',
    [
      { play: [stripFig(s, 0), stripFig(s, 1), stripFig(s, 2)], note: '高さが同じ長方形は、くっつけて1つの長方形にできる' },
      { lines: [calc0(`${preMx(g)}(${sumMx(rest)})`), calc(sumMx(ts))], note: '展開すると、もとの式にもどる。だから、同じ式' },
    ],
    u >= 0 ? `$${tx(ts[u])}÷${px(g)}=${tx(rest[u])}$。ぜんぶくくり出した項は、なくならずに $${nMx(qabs(rest[u].c))}$ が残るよ。` : '数も文字も、できるだけ大きくくくり出そう。のこっていないか、かっこの中をもう一度見よう。',
  );
}
function whyFirst(ts: readonly Term[], g: Term, rest: readonly Term[]): Why {
  return why(
    'なぜ、共通因数を先に出すの？',
    'かっこの中の数が小さくなって、**公式が見つけやすくなる**から。',
    [{ lines: [ctr(sumMx(ts)), ctr(`${preMx(g)}(#a{${sumMx(rest)}})`)], note: '上のままでは、公式の形に見えない。下の青い所なら、公式が使えそう' }, { text: '先に出しておくと、分解しのこしもふせげる。だから、いつも**いちばんはじめ**に共通因数をさがそう。' }],
    `$${preMx(g)}$ で「わって消す」のではないよ。前に出して、さいごまで書いておこう。`,
  );
}
const whyMinus = (ts: readonly Term[], rest: readonly Term[]): Why =>
  why(
    'なぜ、− を前に出すの？',
    'はじめの項を**正**にすると、公式の形とくらべやすくなる。',
    [{ lines: [calc0(sumMx(ts)), calc(`-(${sumMx(rest)})`)], note: '− をくくり出すと、かっこの中は**どの項も**符号が変わる' }, { lines: [calc0(`-(${sumMx(rest)})`), calc(sumMx(ts))], note: 'かっこをはずすと、もとにもどる' }],
    'はじめの項だけでなく、ぜんぶの項の符号を変えよう。',
  );
function whyForm(X: Term, Y: Term): Why {
  const x = tx(X),
    y = one(Y) ? '' : tx(Y),
    A = [T(1, X.m), T(2, Y.m)],
    C = [T(1, X.m), T(3, Y.m)],
    pic = fits(A, C) && one(T(X.c)) && one(Y) ? new AreaFig(A, C) : null;
  const j = pic?.canJoin ? pic.view({ join: 1, sum: coefMx(Q(5), x, true), sumLen: '5' }) : null;
  return why(
    'なぜ「かけて・たして」なの？',
    '展開すると、まん中には**和**、おわりには**積**が出てくるから。その逆をたどる。',
    [
      ...(pic && j ? [{ play: [pic.view({ cut: 'none' }), pic.view(), j], note: 'たとえば、$2$ と $3$ のとき。まん中は $2+3=5$、おわりは $2×3=6$' } as WhyBlock] : []),
      { lines: [calc0(`(${x}+2${y})(${x}+3${y})`), calc(`${pw(X)}+(2+3)${one(T(X.c)) ? x : `(${x})`}${y}+2×3${y ? `${y}^2` : ''}`)], note: '数を変えても、いつも「まん中が和、おわりが積」になる' },
    ],
    '「かけて」はおわりの数、「たして」はまん中の数。取りちがえないように。',
  );
}
function whySign(b: number, c: number): Why {
  const rule =
    c > 0
      ? `かけて**正**になるのは、**同じ符号**どうし。たして${b > 0 ? '正' : '負'}だから、どちらも${b > 0 ? '正' : '負'}。`
      : `かけて**負**になるのは、**ちがう符号**のとき。たして${b > 0 ? '正' : '負'}だから、${b > 0 ? '正' : '負'}の数のほうが、絶対値が大きい。`;
  return why('なぜ、符号が先に決まるの？', rule, [{ fig: signTable(b, c), note: '積の符号と、和の符号を見れば、2つの数の符号が分かる' }], c < 0 ? '「どちらが負か」は、和の符号で決まる。絶対値の大きいほうの符号が、和の符号になるよ。' : 'おわりの数が正だからといって、2つとも正とはかぎらない。まん中の符号も見よう。');
}
function whyPairs(b: number, c: number, tl: boolean): Why {
  const P = pairsOf(b, c),
    k = b >= 0 ? 1 : -1,
    /* 相手が負の数になる所から書く（1+4 と 4+1 のような、同じ組をならべないため） */
    ex = [1, 2, 3].map((d) => (b >= 0 ? `${nMx(b + d)}+${pMx(-d)}` : `${nMx(d)}+${pMx(b - d)}`));
  const some = P.rows.filter((_, i) => i !== P.pick).slice(0, 2);
  return why(
    'なぜ、かけ算の組を先に書くの？',
    `かけて ${nTxt(c)} になる整数の組は、**数えられるだけ**しかない。たして ${nTxt(b)} になる組は、いくらでもある。`,
    [
      ...(tl && P.pick >= 0 && some.length ? [{ play: [...some.map(([d, e]) => tryScene(b, d, e)), tryScene(b, ...P.rows[P.pick])], note: '1 のタイルの、ならべ方をかえてみた。x のタイルがぴったり合うのは、1とおりだけ', ms: 1500 } as WhyBlock] : []),
      { lines: [ctr(`${ex.join('　')}　…`)], note: `たして $${nMx(b)}$ になる組は、このように、どこまでもつづく` },
      { text: `だから、先に「かけて $${nMx(c)}$」の組をぜんぶ書き出して、その中から「たして $${nMx(b)}$」をえらぶ。` },
    ],
    k > 0 ? '頭の中だけで考えずに、紙に組を書き出すと、見落としがなくなるよ。' : '負の数どうしの和は、絶対値をたして − をつける。',
  );
}
/** 展開して、もとにもどるかを見る */
function whyBackAb(X: Term, Y: Term, p: number, q: number): Why {
  const F = [X, T(p, Y.m)],
    G = [X, T(q, Y.m)],
    a = expandTs(F, G);
  const area = p > 0 && q > 0 && p <= 9 && q <= 9 && fits(F, G);
  const fig = area ? new AreaFig(F, G).view() : new BoxFig(F, G).view();
  return why(
    '合っているかを、たしかめるには？',
    '展開して、**もとの式にもどれば**正しい。因数分解と展開は、逆の計算。',
    [{ fig, note: '4つのますを合わせると、もとの式になる' }, { lines: [calc0(`(${sumMx(F)})(${sumMx(G)})`), calc(sumMx(a)), calc(sumMx(tidy(a)))] }],
    '答えを書いたあとで、また展開した式を答えにしないように。かけ算の形が答えだよ。',
  );
}
const expandTs = (F: readonly Term[], G: readonly Term[]): Term[] => F.flatMap((f) => G.map((g) => mulT(f, g)));
function whyMid(m: SqM): Why {
  const x = tx(m.X),
    y = tx(m.Y);
  return why(
    'なぜ、まん中もたしかめるの？',
    'はじめとおわりが2乗でも、まん中が **2×○×△** でなければ、2乗の形にはならない。',
    [
      { lines: [calc0('x^2+6x+9'), calc('(x+3)^2')], note: '$2×x×3=6x$。まん中も合うので、2乗の形' },
      { lines: [calc0('x^2+10x+9'), calc('(x+1)(x+9)')], note: 'はじめとおわりは同じでも、まん中がちがうと、2乗の形ではない' },
    ],
    `この問題では、$2×${px(m.X)}×${px(m.Y)}=${tx(mulT(T(2), mulT(m.X, m.Y)))}$。$${x}$ と $${y}$ をかけて、**2倍**する。`,
  );
}
function whySquare(m: SqM): Why {
  const F = [m.X, T(qmul(Q(m.s), m.Y.c), m.Y.m)],
    ex = expandTs(F, F);
  const blocks: WhyBlock[] = [];
  if (fits(F, F)) {
    const A = new AreaFig(F, F, { colPen: ['k', 'c'] });
    if (m.s > 0 && A.canJoin) blocks.push({ play: [A.view({ join: 1 }), A.view({ join: 0.5 }), A.view()], note: '同じ長方形が2つ。1つを下へまわすと、ちょうど正方形になる' });
    else blocks.push({ fig: A.view(), note: m.s > 0 ? '同じ長方形が2つと、角の正方形で、大きな正方形になる' : 'ひく帯が2本。重なった角を、1回たしてもどすと、小さな正方形になる' });
  }
  blocks.push({ lines: [calc0(`(${sumMx(F)})^2`), calc(sumMx(ex)), calc(sumMx(tidy(ex)))], note: '展開すると、もとの式にもどる' });
  return why('なぜ、2乗の形になるの？', m.s > 0 ? '同じ項が2つ出て、まん中が**2倍**になる。それを逆にたどった。' : 'まん中が − なら、かっこの中も −。おわりは、負の数を2回かけるので ＋ になる。', blocks, m.s > 0 ? 'まん中の符号が ＋ なら、かっこの中も ＋。' : 'まん中の − を見落として、$+$ にしないように。');
}
function whyPm(m: { X: Term; Y: Term }): Why {
  const F = [m.X, m.Y],
    G = [m.X, negT(m.Y)],
    ex = expandTs(F, G),
    blocks: WhyBlock[] = [];
  if (fits(F, G)) {
    const A = pmArea(m);
    if (A.isPM) blocks.push({ play: [A.view({ swing: 1 }), A.view({ swing: 0.5 }), A.view({ swing: 0 })], note: '角が欠けた正方形を切って、動かすと、1つの長方形になる' });
  }
  blocks.push({ lines: [calc0(`(${sumMx(F)})(${sumMx(G)})`), calc(sumMx(ex)), calc(sumMx([ex[0], ex[3]]))], note: `展開すると、$${tx(ex[1])}$ と $${tx(ex[2])}$ が消えて、2乗の差だけが残る` });
  return why('なぜ、和と差の積になるの？', '展開すると、まん中の2つの項が**ちょうど消える**から。その逆をたどる。', blocks, `$(${sumMx(G)})^2$ ではないよ。$(${sumMx(G)})^2$ を展開すると、まん中に $${tx(mulT(T(-2), mulT(m.X, m.Y)))}$ が残ってしまう。`);
}

/* ==== かけて c、たして b になる2つの数をさがす手 ==== */

export interface PairOpt {
  /** 図（abFig を、状態だけ変えてよぶ関数など）。省くと図なし */
  fig?: (st: AbState) => Scene;
  /** はじめの行（公式とくらべる・問題のことばから、など） */
  head?: { rows: string[]; desc: string; label: string };
  /** はじめの行の なぜ？ */
  why?: Why;
  /** はじめに出す、別の問い */
  which?: Quiz[];
  quiz?: boolean;
}
/** 「かけて c、たして b」になる2つの数をさがす1まとまり。見つかった組（絶対値の小さい数が先）を返す。無ければ、無いことを見せて null */
export function pairSteps(B: Builder, b: number, c: number, o: PairOpt = {}): [number, number] | null {
  const P = pairsOf(b, c),
    hit = P.pick >= 0,
    [p, q] = hit ? P.rows[P.pick] : [0, 0],
    r = abRows(b, c),
    f = o.fig,
    d1 = b > 0 ? 1 : -1;
  const two = (u: number, v: number): string => `$${nMx(u)}$ と $${nMx(v)}$`,
    other = P.rows.filter((_, i) => i !== P.pick).sort((u, v) => Math.abs(u[0] + u[1] - b) - Math.abs(v[0] + v[1] - b));
  /* 和だけが合う、まちがいの組。答えの組を入れかえただけのもの（2 と 3 → 3 と 2）は使わない */
  const near = [d1, -d1, 2 * d1].map((d): [number, number] => [p + d, q - d]).find(([u, v]) => u * v !== 0 && u !== q);
  const move = (end: AbState, mid: (t: number) => AbState): Move => (f ? { fig: f(end), tween: (t) => f(t >= 1 ? end : mid(t)), ms: 500 + 380 * r } : {});
  const ok = hit ? two(p, q) : '整数では、見つからない';
  B.group({
    label: '2つの数をさがす',
    goal: `かけて ${nTxt(c)}、たして ${nTxt(b)} になる2つの数を見つける`,
    desc: hit ? `$${pMx(p)}×${pMx(q)}=${nMx(c)}$、$${nMx(p)}+${pMx(q)}=${nMx(b)}$ だから、${ok}` : `かけて $${nMx(c)}$ になる組は、どれも、たして $${nMx(b)}$ にならない`,
    quiz:
      o.quiz === false
        ? []
        : [
            ...(o.which ?? []),
            ...choose(`かけて $${nMx(c)}$、たして $${nMx(b)}$ になる2つの数は？`, ok, [
              other[0] ? [two(...other[0]), `かけると合うけれど、たすと $${nMx(other[0][0] + other[0][1])}$ になるよ`] : null,
              hit && p !== -q ? [two(-p, -q), `符号に気をつけよう。たすと $${nMx(-b)}$ になるよ`] : null,
              !hit
                ? b - d1 !== 0
                  ? [two(d1, b - d1), `たすと合うけれど、かけると $${nMx(d1 * (b - d1))}$ になるよ`]
                  : null
                : c < 0
                  ? [two(Math.abs(p), Math.abs(q)), `かけると $${Math.abs(c)}$ になるよ。符号は合っているかな？`]
                  : near
                    ? [two(...near), `たすと合うけれど、かけると $${nMx(near[0] * near[1])}$ になるよ`]
                    : null,
              [two(b, c), hit ? 'その数は、2つの数を**たした**ものと**かけた**ものだよ' : 'その2つを、かけたり、たしたりしてみよう'],
            ]),
          ],
  });
  const h = o.head ?? { rows: [], label: '2つの条件をならべる', desc: '「かけて」と「たして」の、2つの条件に合う数をさがす' };
  B.step([...h.rows.map((s) => ctr(s)), ctr(`"かけて" ${nMx(c)}"、　たして" ${nMx(b)}`)], { fresh: true, label: h.label, desc: h.desc, ...(f ? { fig: f({}) } : {}), ...(o.why ? { why: o.why } : {}) });
  const sign = (b < 0 || c < 0) && b !== 0;
  if (sign)
    B.step([ctr(`"かけて" ${nMx(c)}　"→"　${c < 0 ? '"ちがう符号"' : '"同じ符号"'}`), ctr(`"たして" ${nMx(b)}　"→"　${c < 0 ? `"絶対値が大きいほうが${b > 0 ? '正' : '負'}"` : '"どちらも負"'}`)], {
      fresh: true,
      label: '符号を先に決める',
      desc: c < 0 ? `かけて負だから、正の数と負の数。たして${b > 0 ? '正' : '負'}だから、絶対値の大きいほうが${b > 0 ? '正' : '負'}` : 'かけて正だから、同じ符号。たして負だから、どちらも負の数',
      ...(f ? { fig: f({ sign: true }) } : {}),
      why: whySign(b, c),
    });
  const { rows } = shownRows(P, b),
    it = rows.slice(0, 6).map(([u, v]) => `${pMx(u)}×${pMx(v)}`),
    lines = it.length > 3 ? [it.slice(0, 3).join('　'), it.slice(3).join('　')] : [it.join('　')];
  B.step(
    lines.map((s) => ctr(s)),
    {
      fresh: true,
      label: 'かけ算の組を書き出す',
      desc: `かけて $${nMx(c)}$ になる組を、${Math.abs(rows[0][0]) === 1 ? '$1$ から順に書く' : '小さい数から順に書く'}${rows.length < P.rows.length ? '（図には、答えに近い組だけをのせた）' : ''}`,
      ...move({ rows: r, sign }, (t) => ({ rows: Math.floor(t * (r + 0.6)), sign })),
      why: whyPairs(b, c, tileOk(b, c)),
    },
  );
  B.step(hit ? [ctr(`#c{${pMx(p)}}×#d{${pMx(q)}}=${nMx(c)}`), ctr(`#c{${pMx(p)}}+#d{${pMx(q)}}=${nMx(b)}`)] : ctr(`"たして" ${nMx(b)}" になる組は 無い"`), {
    fresh: true,
    label: hit ? 'たして合う組をえらぶ' : 'たして合う組が無い',
    desc: hit ? `たして $${nMx(b)}$ になるのは、$#c{${nMx(p)}}$ と $#d{${nMx(q)}}$` : `ぜんぶの組をたしてみても、$${nMx(b)}$ になるものは無い`,
    ...move({ rows: r, sums: r, hit, sign }, (t) => ({ rows: r, sums: Math.floor(t * (r + 0.6)), sign })),
  });
  return hit ? [p, q] : null;
}

/* ==== 途中式を組み立てる ==== */

export interface FactorOpt {
  /** 式を行にする。first は、はじめの行。省くと「= 式」（はじめの行は = なし） */
  line?: (mx: string, first: boolean) => Line;
  /** やってみるの問い（省くと、つける。fold のときは、答えをたずねる1問だけ） */
  quiz?: boolean;
  /** 図をつける（省くと、つけない） */
  fig?: boolean;
  /** ぜんぶの手を1まとまりにする。文字を書くと、まとまりの名前になる */
  fold?: boolean | string;
  /** fold のときの、いまの目的 */
  goal?: string;
}
interface Cel {
  ts: Term[];
  n: number;
  /** 積の公式から出てきたかっこ（もう分けられないとき、いちいち説明しない） */
  part?: boolean;
}
const METHOD = { cf: '共通因数をくくり出す', pm: '**2乗の差**の公式', sq: '**2乗の形**にする公式', ab: '**和と積**で、2つの数をさがす' };

export class Factor {
  readonly b: Builder;
  readonly o: FactorOpt;
  /** もとの式を展開した形（答えの確かめに使う） */
  readonly value: Poly;
  readonly src: MItem[];
  private pre: Term = T(1);
  private fs: Cel[] = [];
  /** いまのまとまりに足す、かっこのある式（まだ整理していないとき） */
  private items: MItem[] | null = null;
  private letters: { B: Term[]; L: string; pen: Pen }[] = [];
  private used = 0;
  private stuck: string[] = [];
  private ran = false;
  /** 1つも分解できなかった */
  none = false;

  constructor(b: Builder, src: string | E | readonly MItem[], o: FactorOpt = {}) {
    this.b = b;
    this.o = o;
    this.src = Array.isArray(src) ? [...(src as MItem[])] : multOf(src as string | E);
    if (this.src.some((it) => it.k === 'd')) throw new UserError('わり算のある式は、因数分解できません。÷ を使わない式にしてください');
    this.value = valAll(this.src);
    if (!this.value.length) throw new UserError('計算すると 0 になる式です。式を見直してください');
    if (degOf(this.value) > 4 || this.src.some((it) => it.k === 'p' && degOf(valOf(it)) > 4)) throw new UserError('次数が高すぎます。4次までの式にしてください');
    if (this.src.length === 1 && this.src[0].k === 'p') {
      /* はじめから積の形：かっこの中が、まだ分けられるかを見る */
      const p = this.src[0];
      this.pre = T(p.c, p.m);
      this.fs = runs(p.fs).map((x) => ({ ...x }));
    } else if (this.src.some((it) => it.k === 'p')) {
      this.items = this.src;
      this.fs = [{ ts: [], n: 1 }];
    } else {
      this.fs = [{ ts: this.src as Term[], n: 1 }];
      if (this.src.length === 1 || this.value.length === 1) throw new UserError(`${this.src.length > 1 ? 'まとめると、' : ''}項が1つだけの式です。2つ以上の項がある式を入れてください`);
    }
  }

  /* ---- 行 ---- */

  private ln(m: string, first: boolean = false): Line {
    return this.o.line ? this.o.line(m, first) : first ? calc0(m) : calc(m);
  }
  /** はじめの行 */
  line(): Line[] {
    return [this.ln(this.items ? itemsMx(this.items) : this.cur(), true)];
  }
  /** いまの式。i 番目のかっこを s に書きかえる。prod なら s は積の形 */
  private cur(i: number = -1, s: string = '', o: { prod?: boolean; pre?: string } = {}): string {
    const alone = one(this.pre) && this.fs.length === 1 && o.pre === undefined;
    if (alone && this.fs[0].n === 1) return i === 0 ? s : this.cardsMx(this.fs[0].ts);
    return `${o.pre ?? preMx(this.pre)}${this.fs
      .map((f, j) => {
        const pwr = f.n > 1 ? `^${f.n}` : '';
        if (j !== i) return `(${sumMx(f.ts)})${pwr}`;
        if (o.prod && f.n === 1) return s;
        return `${/[()]/.test(s) ? `\\{${s}\\}` : `(${s})`}${pwr}`;
      })
      .join('')}`;
  }
  private cardsMx(ts: readonly Term[]): string {
    const look = lookMul(ts);
    return ts.map((t) => up(card(t, look))).join('');
  }
  private get plain(): string {
    return this.items ? itemsMx(this.items) : facMx(this.fac);
  }

  /* ---- 手を足す ---- */

  private group(o: { label: string; goal: string; desc: string; quiz?: Quiz[] }): void {
    this.used++;
    if (!this.o.fold) this.b.group({ ...o, quiz: this.o.quiz === false ? [] : (o.quiz ?? []) });
  }
  private step(mx: string, o: StepOpt & Move): void {
    this.b.step(this.ln(mx), this.cut(o));
  }
  /** 式ではない行（公式・かけて・たして）。line や fold のときは、出さない */
  private note(ls: string[], o: StepOpt & Move): void {
    if (this.o.line || this.o.fold) return;
    this.b.step(
      ls.map((s) => ctr(s)),
      { fresh: true, ...this.cut(o) },
    );
  }
  private cut(o: StepOpt & Move): StepOpt {
    if (this.o.fig) return o;
    const { fig: _f, tween: _t, ms: _m, ...r } = o;
    return r;
  }
  /** どの方法を使うかの問い */
  private which(k: 'cf' | 'pm' | 'sq' | 'ab', n: number): Quiz[] {
    const inner = this.used > 0 && !(one(this.pre) && this.fs.length === 1),
      say: Record<string, string> = {
        cf: 'どの項にも入っている数や文字は、もう無いよ',
        pm: n === 2 ? '' : '2乗の差の公式は、項が**2つ**のときだよ',
        sq: n === 2 ? '項が2つしかないよ。まん中の項が無い' : 'おわりの数は、何かの2乗かな？ まん中も、2倍の形になっているか見てみよう',
        ab: '項が2つしかないよ。引き算になっていることに注目しよう',
      };
    const ng = (['cf', 'sq', 'pm', 'ab'] as const).filter((x) => x !== k && !(k === 'sq' && x === 'ab')).map((x): [string, string] => [METHOD[x], k === 'cf' ? 'その前に、どの項にも入っている数や文字がないか、見てみよう' : say[x] || 'もう一度、式の形を見てみよう']);
    if (inner) return choose('かっこの中は、まだ因数分解できる？', `できる。${METHOD[k]}`, [['もうできない。これで終わり', k === 'pm' ? 'かっこの中を、もう一度見てみよう。2乗−2乗の形になっていないかな？' : 'かっこの中の3つの項を、公式とくらべてみよう'], ...ng.map(([a, w]): [string, string] => [`できる。${a}`, w])]);
    return choose('どの方法を使う？', METHOD[k], ng);
  }

  /* ---- 図 ---- */

  /** はじめの図（fig: true のとき） */
  fig(): Scene | undefined {
    if (!this.o.fig) return undefined;
    if (this.items) {
      const pl = this.planItems(this.items);
      if (pl.k === 'common') return stripFig(this.stripB(pl.its, pl.B), 0);
      if (pl.k === 'let') return letFig(pl.its, pl.letters, 0);
      return this.multi(steps()).fig() ?? abFig({ b: 1, c: 1 }, { blank: true });
    }
    for (const f of this.fs) {
      const ts = this.src.length > 1 && this.value.length < f.ts.length ? tidy(f.ts) : f.ts,
        m = look(ts);
      if (m) return this.figOf(m, ts);
    }
    return this.plainFig((this.fs.find((x) => degOf(x.ts) >= 2) ?? this.fs[0]).ts);
  }
  /** 方法を決める前の図。「どの方法を使う？」の答えが先に分からないように、項の面積だけを見せる（小さい正の数なら、ばらばらのタイル） */
  private plainFig(ts: readonly Term[]): Scene {
    const q = ts.length === 3 ? quadForms(ts).find((f) => qeq(f.A, Q1) && qint(f.B) && qint(f.C) && one(f.Y) && /^[a-z]$/.test(tx(f.X))) : undefined;
    if (q && tileOk(q.B.n, q.C.n)) return paper(tiles(q.B.n, q.C.n, 1, 1, 'loose', 88, 2, tx(q.X)), 170, tileAlt(q.B.n, q.C.n, 1, 1, 'loose'));
    return stripFig(this.stripT(T(1), ts, ts), 0);
  }
  private figOf(m: Meth, ts: readonly Term[]): Scene {
    switch (m.k) {
      case 'cf':
        return stripFig(this.stripT(m.g, ts, m.rest), 0);
      case 'group':
        return this.groupFig(m, ts, 0);
      default:
        return this.plainFig(ts);
    }
  }
  private stripT(g: Term, ts: readonly Term[], rest: readonly Term[]): Strip {
    const p = pensOf(ts.map((t) => t.m)),
      raw = ts.map((t) => p(t.m)),
      dup = new Set(raw).size < raw.length || raw.includes('d') || raw.includes('k');
    return { g: tx(g), t: ts.map((t) => tx(t)), cof: rest.map((t, i) => tx(t, i === 0)), ...(dup ? {} : { pens: raw }) };
  }
  private stripB(its: readonly MItem[], B: readonly Term[]): Strip {
    return { g: sumMx(B), t: its.map((it, i) => itemMx(it, i === 0)), cof: this.without(its, B).map((it, i) => itemMx(it, i === 0, undefined)) };
  }
  private pmFig(m: { X: Term; Y: Term }, swing: 0 | 1): Move {
    const F = [m.X, m.Y],
      G = [m.X, negT(m.Y)];
    if (fits(F, G)) {
      const A = pmArea(m);
      if (A.isPM) {
        const end = A.view({ swing });
        return swing ? { fig: end } : { fig: end, tween: (t) => (t >= 1 ? end : A.view({ swing: 1 - t })), ms: 1900 };
      }
    }
    return { fig: new BoxFig(F, G).view() };
  }
  private groupFig(m: GroupM, ts: readonly Term[], st: 0 | 1 | 2 | 3): Scene {
    if (m.shape === '22' && m.B.length === 2) {
      const ks = m.sets.map((s) => (s.it.k === 'p' ? T(s.it.c, s.it.m) : T(1)));
      const B = new BoxFig(ks, m.B, { rowT: [st >= 1 ? null : '？', st >= 2 ? null : '？'] });
      const v = B.view({ heads: st >= 1 ? 2 : 0, hot: (i: number) => st > 0 && i === st - 1 });
      if (st < 3) return v;
      const old = new Set(v.els.map((e) => e.id));
      return { ...v, els: [...v.els, ...[0, 1].flatMap((col) => B.view({ heads: 2, hotHead: { col } }).els.filter((e) => !old.has(e.id)).map((e) => ({ ...e, id: `${e.id}h${col}`, pen: 'd' as const })))] };
    }
    return cardFig(m.sets, ts, st === 3 ? 2 : (st as 0 | 1 | 2));
  }
  /** 分解できないときの図：かけて・たしての表 */
  private noneFig(ts: readonly Term[], st: 0 | 1 | 2): Scene | undefined {
    const n = noneNums(ts);
    if (!n) return undefined;
    const r = abRows(n.b, n.c);
    return abFig({ b: n.b, c: n.c }, { noFoot: true, rows: st ? r : 0, sums: st === 2 ? r : 0 });
  }

  /* ---- 進める ---- */

  /** いまの答え */
  get fac(): Fac {
    return { c: this.pre.c, m: this.pre.m, fs: this.fs.map(({ ts, n }) => ({ ts, n })) };
  }
  get result(): string {
    return facMx(this.fac);
  }
  /** 答えの欄に書く形（$ つき） */
  get answer(): string {
    return `$${this.result}$`;
  }
  /** たしかめの文：展開して、もとの式にもどす */
  check(): string {
    const v = sumMx(tidy(this.value.map((t) => T(t.c, t.m)))),
      raw = !this.src.some((it) => it.k === 'p');
    const s = this.stuck.length ? `\n$${this.stuck[0]}$ は、これ以上分けられない。` : '';
    if (this.none) {
      const n = noneNums(this.fs[0].ts);
      return n ? `かけて $${nMx(n.c)}$、たして $${nMx(n.b)}$ になる整数の組は、1つも無かった。だから、これ以上は分けられない。` : '整数の範囲では、これ以上因数分解できない。';
    }
    return `$${this.result}$ を展開すると、\n$${v}$。\n${raw ? 'もとの式にもどった！' : 'もとの式を展開した形と、同じになった！'}${s}`;
  }
  /** 手をぜんぶ足して、答えを返す */
  run(): Fac {
    if (this.ran) return this.fac;
    this.ran = true;
    const src = this.plain;
    if (this.o.fold) {
      const f = factorFrom(this.src);
      this.b.group({
        label: typeof this.o.fold === 'string' ? this.o.fold : '因数分解する',
        goal: this.o.goal ?? 'かけ算の形に書きかえる',
        desc: `$${src}$ を因数分解すると、$${facMx(f)}$`,
        quiz: this.o.quiz === false ? [] : chooseMul('因数分解すると、どれ？', `$${facMx(f)}$`, facMistakes(f)),
      });
    }
    if (this.items) this.runItems(0, this.items);
    else if (this.src.every((it) => it.k === 't')) this.runLike();
    for (let guard = 0; guard < 24; guard++) {
      if (this.next()) continue;
      if (this.letters.length) {
        this.restore();
        continue;
      }
      break;
    }
    if (!this.used) {
      if (this.src.length === 1 && this.src[0].k === 'p') throw new UserError('この式は、もう因数分解できています。かっこをはずした式や、たし算・ひき算の形の式を入れてください');
      throw new UserError(irreducible(this.fs[0].ts) ? 'この式には、共通因数がなく、使える公式もありません。整数の範囲では、これ以上因数分解できない式です' : HARD);
    }
    this.none = this.fs.length === 1 && this.fs[0].n === 1 && !monoDeg(this.pre.m) && qeq(qabs(this.pre.c), Q1);
    /* 答えを展開して、もとの式と同じかを確かめる */
    if (!peq(facPoly(this.fac), this.value)) throw new Error(`因数分解がまちがっている：${src} → ${this.result}`);
    return this.fac;
  }
  /** 同じ種類の項（2x+3x など）が残っていたら、先にまとめる */
  private runLike(): void {
    const ts = this.fs[0].ts;
    if (this.value.length === ts.length) return;
    const to = tidy(ts),
      m = look(to);
    this.group({ label: '同じ種類の項をまとめる', goal: '項の数をへらして、見やすくする', desc: '因数分解の前に、文字の部分が同じ項を、1つにまとめる' });
    this.fs = [{ ts: to, n: 1 }];
    this.step(this.cur(0, this.cardsMx(to)), {
      desc: '係数どうしを計算して、次数の高い順にならべる',
      ...(m ? { fig: this.figOf(m, to) } : {}),
      why: why('なぜ、先にまとめるの？', '項の数が決まらないと、どの公式を使うか、えらべないから。', [{ lines: [calc0(sumMx(ts)), calc(sumMx(to))] }], '文字の部分がちがう項（$x^2$ と $x$ など）は、まとめられないよ。'),
    });
  }
  /** 1つの方法を使って、1段進める。もう進めなければ false */
  private next(): boolean {
    for (let i = 0; i < this.fs.length; i++) {
      const f = this.fs[i],
        m = look(f.ts, f.part);
      if (m) {
        this.apply(i, m);
        return true;
      }
    }
    if (this.letters.length) return false;
    for (const f of this.fs) {
      if (degOf(f.ts) < 2 || this.stuck.includes(sumMx(f.ts))) continue;
      if (!irreducible(f.ts)) throw new UserError(HARD);
      if (!f.part && noneNums(f.ts)) {
        this.runNone(f.ts);
        return true;
      }
      if (this.used) this.stuck.push(sumMx(f.ts));
    }
    return false;
  }
  private apply(i: number, m: Meth): void {
    if (m.k === 'cf') this.runCf(i, m.g, m.rest);
    else if (m.k === 'order') {
      this.group({ label: '項の順番をならべかえる', goal: '公式とくらべやすい順にする', desc: m.next.k === 'pm' ? 'ひく形に見えるように、正の項を前に書く' : `$${tx(m.ts[0])}$ がはじめ、$${tx(m.ts[m.ts.length - 1])}$ がおわりになるようにならべる` });
      this.fs[i] = { ...this.fs[i], ts: m.ts };
      this.step(this.cur(i, this.cardsMx(m.ts)), {
        desc: '符号も、いっしょに動かす',
        fig: this.figOf(m.next, m.ts),
        why: why('順番を変えても、いいの？', 'たし算は、順番を変えても答えが同じ。**符号ごと**動かせば、式の値は変わらない。', [{ lines: [calc0('5-3'), calc('-3+5'), calc('2')], note: '$-3$ を、符号ごと動かした' }], '符号をおいていかないように、気をつけよう。'),
      });
    } else if (m.k === 'pm') this.runPm(i, m);
    else if (m.k === 'sq') this.runSq(i, m);
    else if (m.k === 'ab') this.runAb(i, m);
    else if (m.k === 'split') this.runSplit(i, m);
    else this.runGroup(i, m);
    this.tidyUp();
  }
  /** i 番目のかっこを、いくつかのかっこに分ける。同じかっこは2乗にまとめる */
  private put(i: number, parts: Cel[]): void {
    const n = this.fs[i].n;
    this.fs.splice(i, 1, ...parts.map((p) => ({ ...p, n: p.n * n })));
  }
  /** (x+1)(x+1)(x−1) を、(x+1)²(x−1) の形に直す */
  private tidyUp(): void {
    const out: Cel[] = [];
    let dup = false;
    for (const f of this.fs) {
      const e = out.find((x) => same(x.ts, f.ts));
      if (e) {
        e.n += f.n;
        dup = true;
      } else out.push({ ...f });
    }
    if (dup) {
      this.fs = out;
      this.group({ label: '同じかっこを、2乗で書く', goal: '同じものの積を、まとめて書く', desc: `$(${sumMx(out.find((f) => f.n > 1)!.ts)})$ が2つあるので、2乗で書く` });
      this.step(this.cur(), {
        desc: '$a×a=a^2$ と同じ',
        why: why('なぜ、2乗で書けるの？', '同じものを2回かけることを、**2乗**と書くから。', [{ lines: [ctr('3×3=3^2'), ctr('(x+1)(x+1)=(x+1)^2')] }], 'かっこの中がぜんぶ同じときだけ。符号もたしかめよう。'),
      });
    }
  }

  /* ==== 共通因数 ==== */

  private runCf(i: number, g: Term, rest: Term[]): void {
    const ts = this.fs[i].ts,
      S = this.stripT(g, ts, rest),
      minus = one(negT(g)),
      nx = look(rest),
      n = this.fs[i].n,
      a = qabs(g.c),
      left = degOf(rest) >= 2 && nx;
    const letters = monoDeg(g.m) > 0,
      gt = tx(g);
    if (minus) {
      this.group({ label: '− をくくり出す', goal: 'はじめの項を、正の数にする', desc: '− を前に出して、かっこの中の符号をぜんぶ変える', quiz: chooseMul('− をくくり出すと、どれ？', `$-(${sumMx(rest)})$`, [[`$-(${sumMx([rest[0], ...ts.slice(1)])})$`, 'うしろの項の符号も、変わるはずだよ'], [`$${sumMx(rest)}$`, '前に出した − が、なくなっているよ'], [`$-(${sumMx([...rest.slice(0, -1), negT(rest[rest.length - 1])])})$`, 'さいごの項の符号を、もう一度見てみよう']]) });
      this.pre = mulT(this.pre, n % 2 ? T(-1) : T(1));
      this.fs[i] = { ...this.fs[i], ts: rest };
      this.step(this.cur(i, this.cardsMx(rest)), { desc: '− を前に出すと、かっこの中は、どの項も符号が変わる', fig: nx ? this.figOf(nx, rest) : undefined, why: whyMinus(ts, rest) });
      return;
    }
    const zero = rest.findIndex((t) => qeq(qabs(t.c), Q1) && !monoDeg(t.m)),
      wrongIn = (r: Term[]): string => `$${preMx(g)}(${sumMx(r)})$`;
    const smaller = [letters && !qeq(a, Q1) ? T(a) : null, letters && !qeq(a, Q1) ? T(1, g.m) : null, qint(a) && a.n > 3 && Q(a.n).n % 2 === 0 ? T(Q(2), g.m) : null, qeq(a, Q1) ? null : T(qmul(a, Q(2)), g.m)].filter((t): t is Term => !!t && !same([t], [T(a, g.m)]));
    const lose = (t: Term): boolean => ts.every((u) => Object.keys(t.m).every((v) => (u.m[v] ?? 0) >= t.m[v]) && qint(qdiv(u.c, t.c)));
    const biggest = ts.reduce((p, t) => mulT({ c: Q1, m: {} }, T(1, Object.fromEntries([...new Set([...Object.keys(p.m), ...Object.keys(t.m)])].map((v) => [v, Math.max(p.m[v] ?? 0, t.m[v] ?? 0)])))), T(1));
    const q1 = choose('どの項にも入っている共通因数は？', `$${tx(T(a, g.m))}$`, [
      ...smaller.map((t): [string, string] => [`$${tx(t)}$`, lose(t) ? 'まだ、ほかにも共通な数や文字があるよ。いちばん大きくとろう' : 'わり切れない項があるよ。どの項も、わり切れるかな？']),
      [`$${tx(T(a, biggest.m))}$`, 'その文字が入っていない（足りない）項があるよ'],
      [`$${tx(mulT(T(a, g.m), T(2)))}$`, 'わり切れない項があるよ'],
      [`$${tx(T(qmul(a, Q(3)), g.m))}$`, 'わり切れない項があるよ'],
    ]);
    const q2 = chooseMul('くくり出すと、どれ？', wrongIn(rest), [
      zero >= 0 && rest.length > 1 ? [wrongIn(rest.filter((_, j) => j !== zero)), `$${tx(ts[zero])}$ は $${px(g)}×${px(rest[zero])}$。ぜんぶくくり出しても、$1$ が残るよ`] : null,
      [wrongIn(rest.map((t, j) => (j ? negT(t) : t))), 'かっこの中の符号を、たしかめよう。展開して、もとにもどるかな？'],
      [wrongIn(rest.map((t, j) => (j === rest.length - 1 ? ts[j] : t))), 'さいごの項も、共通因数でわってから書こう'],
      [`$${sumMx(rest)}$`, 'わって消してはいけないよ。共通因数は、前に書いておこう'],
    ]);
    this.group({
      label: METHOD.cf,
      goal: 'どの項にも入っている数・文字を、前に出す',
      desc: `どの項にも $${gt}$ が入っているので、かっこの前に出す`,
      quiz: this.used > 0 && !(one(this.pre) && this.fs.length === 1) ? q2 : [...q1, ...q2],
    });
    const eachs = ts.map((_, j) => `${j ? '+' : ''}#d{@cf${j}{${j || g.c.n < 0 ? px(g) : gt}}}×${px(rest[j])}`).join('');
    const parts = ts.map((t, j) => `$${tx(t)}=${px(g)}×${px(rest[j])}$`).join('、');
    this.step(this.cur(i, eachs), { label: '共通因数との積で書く', desc: parts, fig: stripFig(S, 1), why: whyCf(S, g, ts, rest) });
    const pre = this.pre;
    if (n > 1) {
      /* (2x+4)² → 4(x+2)²：前に出す数も、同じ回数だけかける */
      const p = Array.from({ length: n }, () => g).reduce((s, t) => mulT(s, t), T(1));
      this.pre = mulT(pre, p);
    } else this.pre = mulT(pre, g);
    this.fs[i] = { ...this.fs[i], ts: rest };
    const bare1 = one(pre) && n === 1;
    this.step(this.cur(i, this.cardsMx(rest), bare1 ? { pre: `#d{@cf{${preMx(g)}}}` } : {}), {
      label: 'かっこの前に出す',
      desc: n > 1 ? `$${gt}$ も $${n}$ 乗されるので、前に出すと $${preMx(this.pre)}$ になる` : bare1 ? `$${gt}$ を1つだけ前に書いて、残りをかっこの中に入れる` : `$${gt}$ を前に出して、前の $${preMx(pre) || '1'}$ にかける`,
      ...(bare1 ? { merge: { cf: ts.map((_, j) => `cf${j}`) } } : {}),
      fig: stripFig(S, 2),
      ...(left ? { why: whyFirst(ts, g, rest) } : {}),
    });
    /* かっこの中が、項1つになることはない（共通因数はぜんぶ出してある） */
  }

  /* ==== 2乗の差 ==== */

  private runPm(i: number, m: PmM): void {
    const n = this.fs[i].n,
      P = [m.X, m.Y],
      M = [m.X, negT(m.Y)],
      x = tx(m.X),
      y = tx(m.Y),
      start = this.pmFig(m, 1),
      end = this.pmFig(m, 0);
    /* x²−A² のように、もう2乗の差の形で書いてあるときは、書きなおす手を出さない */
    const flat = (s: string): string => s.replace(/[{}]/g, '');
    const plainSq = flat(pw(m.X)) === flat(tx(m.ts[0])) && flat(pw(m.Y)) === flat(tx(negT(m.ts[1]))) && (this.used > 0 || this.letters.length > 0);
    if (!plainSq) this.group({ label: '2乗の差とみる', goal: '2つの項が、何の2乗かを見つける', desc: `$${tx(m.ts[0])}$ は $${x}$ の2乗、$${tx(negT(m.ts[1]))}$ は $${y}$ の2乗`, quiz: this.which('pm', 2) });
    if (!plainSq) this.step(this.cur(i, `${pw(m.X, 'a')}-${pw(m.Y, 'c')}`), {
      desc: `項が2つで、ひき算。$${pw(m.X, 'a')}-${pw(m.Y, 'c')}$ の形`,
      ...start,
      why: why(
        '2乗の差は、どう見つけるの？',
        '項が**2つ**で、あいだが **−**。どちらも「何かの2乗」なら、2乗の差。',
        [
          { lines: [ctr(`${tx(m.ts[0])}=${px(m.X)}×${px(m.X)}`), ctr(`${tx(negT(m.ts[1]))}=${px(m.Y)}×${px(m.Y)}`)], note: '数も文字も、2回かけた形にできるかを見る' },
          { lines: [ctr('1、4、9、16、25、36、49、64'), ctr('81、100、121、144、169、196、225')], note: '同じ整数を2回かけた数。おぼえておくと、すぐ見つかる' },
        ],
        `$${tx(m.ts[0])}+${tx(negT(m.ts[1]))}$ のような「2乗の**和**」は、この公式では分けられないよ。`,
      ),
    });
    const w = (a: Term[], b: Term[]): string => `$${this.cur(i, `(${sumMx(a)})(${sumMx(b)})`, { prod: true })}$`,
      raw = [T(m.ts[0].c, m.ts[0].m), negT(m.ts[1])];
    this.group({
      label: '和と差の積にする',
      goal: '公式を使って、和と差のかけ算にする',
      desc: `$○$ が $${x}$、$△$ が $${y}$`,
      quiz: [...(plainSq ? this.which('pm', 2) : []), ...chooseMul('因数分解すると、どれ？', w(P, M), [
        [`$${this.cur(i, `(${sumMx(M)})^2`, { prod: true })}$`, `$(${sumMx(M)})^2$ を展開すると、まん中の項が出てくるよ。同じ式になるかな？`],
        [w(raw, [raw[0], negT(raw[1])]), `何の2乗かを、たしかめよう。かっこの中は、2乗する**前**のものだよ`],
        [`$${this.cur(i, `(${sumMx(P)})^2`, { prod: true })}$`, '展開して、まん中の項がどうなるかを、たしかめてみよう'],
        [w([T(1, m.X.m), m.Y], [T(1, m.X.m), negT(m.Y)]), `$${tx(m.ts[0])}$ は、何の2乗かな？ 前の数も見よう`],
      ])],
    });
    this.note([`#a{○^2}-#c{△^2}=(#a{○}+#c{△})(#a{○}-#c{△})`], { label: '公式を思い出す', desc: '2乗の差は、**和**と**差**のかけ算になる', ...(plainSq ? start : {}) });
    const s = `(#a{${x}}+#c{${y}})(#a{${x}}-#c{${y}})`;
    this.step(this.cur(i, s, { prod: true }), { label: '公式にあてはめる', desc: `$○=${x}$、$△=${y}$ を入れる`, ...end, why: whyPm(m) });
    this.put(i, [{ ts: P, n: 1, part: true }, { ts: M, n: 1, part: true }]);
    this.unbrace(n);
  }
  /** {(…)(…)}² の形になっていたら、1つずつの2乗に直す */
  private unbrace(n: number): void {
    if (n < 2) return;
    this.step(this.cur(), { label: '1つずつ2乗する', desc: '積の2乗は、それぞれの2乗の積' });
  }

  /* ==== 2乗の形 ==== */

  private runSq(i: number, m: SqM): void {
    const n = this.fs[i].n,
      sg = m.s > 0 ? '+' : '-',
      B = [m.X, T(qmul(Q(m.s), m.Y.c), m.Y.m)],
      x = tx(m.X),
      y = tx(m.Y),
      mid = mulT(T(2), mulT(m.X, m.Y));
    this.group({ label: '2乗の形かを、しらべる', goal: 'はじめ・おわり・まん中を、順に見る', desc: `$${tx(m.ts[0])}$ は $${x}$ の2乗、$${tx(m.ts[2])}$ は $${y}$ の2乗。まん中も合う`, quiz: this.which('sq', 3) });
    this.step(this.cur(i, `${pw(m.X, 'a')}${m.ts[1].c.n > 0 ? '+' : ''}${tx(m.ts[1])}+${pw(m.Y, 'c')}`), { label: 'はじめとおわりを見る', desc: `$${tx(m.ts[0])}$ は $#a{${x}}$ の2乗、$${tx(m.ts[2])}$ は $#c{${y}}$ の2乗`, fig: sqFig(m, 1) });
    this.step(this.cur(i, `${pw(m.X, 'a')}${sg}2×#a{${px(m.X)}}×#c{${px(m.Y)}}+${pw(m.Y, 'c')}`), { label: 'まん中をたしかめる', desc: `$2×${px(m.X)}×${px(m.Y)}=${tx(mid)}$。まん中の項と、ぴったり合う`, fig: sqFig(m, 2), why: whyMid(m) });
    const w = (a: Term[]): string => `$${this.cur(i, `(${sumMx(a)})^2`, { prod: true })}$`;
    this.group({
      label: '2乗の形にする',
      goal: '公式を使って、かっこの2乗にする',
      desc: `$○$ が $${x}$、$△$ が $${y}$。まん中の符号が $${sg}$ だから、かっこの中も $${sg}$`,
      quiz: chooseMul('因数分解すると、どれ？', w(B), [
        [w([m.X, T(qmul(Q(-m.s), m.Y.c), m.Y.m)]), 'まん中の項の符号を、もう一度見てみよう'],
        [w([m.X, T(qmul(Q(m.s), m.ts[2].c), m.ts[2].m)]), `$${tx(m.ts[2])}$ は、何の2乗かな？ かっこの中は、2乗する**前**のものだよ`],
        [w([m.X, mulT(T(Q(m.s, 2)), T(mid.c, m.Y.m))].map((t, j) => (j && same([t], [B[1]]) ? mulT(t, T(2)) : t))), 'まん中の数は2倍になっているよ。半分にして考えよう'],
        [`$${this.cur(i, `(${sumMx([m.X, m.Y])})(${sumMx([m.X, negT(m.Y)])})`, { prod: true })}$`, 'それは2乗の差になるよ。まん中の項が消えてしまう'],
      ]),
    });
    const s = `(#a{${x}}${sg}#c{${y}})^2`;
    this.step(this.cur(i, s, { prod: true }), { desc: `まん中の符号を見て、$${sg}$ でつなぐ`, fig: sqFig(m, 3), ms: 1300, why: whySquare(m) });
    this.put(i, [{ ts: B, n: 2, part: true }]);
    this.unbrace(n);
  }

  /* ==== 和と積 ==== */

  /** 2つの数をさがすまとまり。式ではない行を出せないとき（fold・line）は、行を出さずに、つぎの手の説明にまかせる */
  private hunt(b: number, c: number, P: Pairs, f: (st: AbState) => Scene, head: { rows: string[]; desc: string; label: string }, whyHead: Why, which: Quiz[]): [number, number] {
    if (this.o.line || this.o.fold) {
      /* 図をつけた1まとまりでは、2つの数がとつぜん出てこないように、さがす手を1つだけ入れる */
      const [p, q] = P.rows[P.pick],
        r = abRows(b, c),
        s = b < 0 || c < 0;
      if (this.o.fold && this.o.fig)
        this.b.step([ctr(`#c{${pMx(p)}}×#d{${pMx(q)}}=${nMx(c)}`), ctr(`#c{${pMx(p)}}+#d{${pMx(q)}}=${nMx(b)}`)], {
          fresh: true,
          label: '2つの数を見つける',
          desc: `かけて $${nMx(c)}$ になる組の中で、たして $${nMx(b)}$ になるのは、$#c{${nMx(p)}}$ と $#d{${nMx(q)}}$`,
          fig: f({ rows: r, sums: r, hit: true, sign: s }),
          tween: (t) => (t >= 1 ? f({ rows: r, sums: r, hit: true, sign: s }) : f({ rows: Math.floor(Math.min(1, t * 2) * (r + 0.6)), sums: Math.floor(Math.max(0, t * 2 - 1) * (r + 0.6)), sign: s })),
          ms: 700 + 560 * r,
          why: whyPairs(b, c, tileOk(b, c)),
        });
      return [p, q];
    }
    this.used++;
    return pairSteps(this.b, b, c, { ...(this.o.fig ? { fig: f } : {}), head, why: whyHead, which, ...(this.o.quiz === false ? { quiz: false } : {}) })!;
  }
  private runAb(i: number, m: AbM): void {
    const y = one(m.Y) ? '' : tx(m.Y),
      x = tx(m.X),
      xs = one(T(m.X.c)) ? x : `(${x})`,
      f = (st: AbState): Scene => abFig(m, st),
      n = this.fs[i].n;
    const head = { rows: [`${pw(m.X)}+(#c{□}+#d{△})${xs}${y}+#c{□}#d{△}${y ? `${y.length > 1 ? `(${y})` : y}^2` : ''}`], desc: `まん中の $${nMx(m.b)}$ が**和**、おわりの $${nMx(m.c)}$ が**積**になる`, label: '公式とくらべる' };
    if (!bare(m.X)) head.desc = `$${x}$ をひとまとまりとみる。$${tx(m.ts[1])}=${nMx(m.b)}×${xs}${y ? `×${y}` : ''}$ だから、和は $${nMx(m.b)}$`;
    const [p, q] = this.hunt(m.b, m.c, m.P, f, head, whyForm(m.X, m.Y), this.which('ab', 3));
    const F = [m.X, T(p, m.Y.m)],
      G = [m.X, T(q, m.Y.m)],
      r = abRows(m.b, m.c),
      full: AbState = { rows: r, sums: r, hit: true, fill: true, rect: true, sign: true };
    const w = (u: number, v: number, z: Mono = m.Y.m): string => `$${this.cur(i, `(${sumMx([m.X, T(u, z)])})(${sumMx([m.X, T(v, z)])})`, { prod: true })}$`,
      o = m.P.rows.find((_, k) => k !== m.P.pick);
    const bx = T(m.b, m.Y.m);
    this.group({
      label: 'かけ算の形にする',
      goal: '見つけた2つの数を、かっこに入れる',
      desc: `$${nMx(p)}$ と $${nMx(q)}$ を、$(${x}+□${y})(${x}+△${y})$ に入れる`,
      quiz: choose('因数分解すると、どれ？', w(p, q), [
        [w(-p, -q), '2つの数の符号が、逆になっているよ'],
        y ? [w(p, q, {}), `おわりは $${y}^2$ のついた項だよ。$${y}$ は、どこへ行ったかな？`] : null,
        [`$${this.cur(i, `${xs}(${sumMx([m.X, bx])})${tx(m.ts[2], false)}`)}$`, `さいごに $${tx(m.ts[2], false)}$ が残っているよ。ぜんぶを**かけ算だけ**の形にしよう`],
        o ? [w(...o), `たすと $${nMx(o[0] + o[1])}$ だよ。まん中の数と合うかな？`] : [w(p, -q), '符号を、もう一度たしかめよう'],
      ]),
    });
    /* 中に負の数のかっこがあるときは、外がわを中かっこにする（ほかのかっこの中に入るときは、そのまま） */
    const alone = one(this.pre) && this.fs.length === 1 && this.fs[0].n === 1,
      [lb, rb] = q < 0 && alone ? ['\\{', '\\}'] : ['(', ')'];
    this.step(this.cur(i, `${pw(m.X)}+${lb}#c{${nMx(p)}}+#d{${pMx(q)}}${rb}${xs}${y}+#c{${pMx(p)}}×#d{${pMx(q)}}${y ? `${y.length > 1 ? `(${y})` : y}^2` : ''}`), { label: '2つの数で書く', desc: `$${nMx(m.b)}$ を $${nMx(p)}+${pMx(q)}$、$${nMx(m.c)}$ を $${nMx(p)}×${pMx(q)}$ と書く`, fig: f({ rows: r, sums: r, hit: true, sign: true }) });
    const s = `(${x}#c{${tx(F[1], false)}})(${x}#d{${tx(G[1], false)}})`;
    const eq = p === q;
    this.step(this.cur(i, eq ? `(${x}#c{${tx(F[1], false)}})^2` : s, { prod: true }), { label: 'かけ算の形にする', desc: `$x+□$ の □ に、2つの数を入れる`.replace('x+□', `${x}+□${y}`), fig: f(full), ms: 1500, why: whyBackAb(m.X, m.Y, p, q) });
    this.put(i, [{ ts: F, n: 1, part: true }, { ts: G, n: 1, part: true }]);
    this.unbrace(n);
  }

  /* ==== まん中の項を分ける（2x²+7x+3） ==== */

  private runSplit(i: number, m: SplitM): void {
    const ac = m.a * m.c,
      f = (st: AbState): Scene => abFig({ b: m.b, c: ac }, { ...st, noFoot: true });
    const wy = why(
      `なぜ、$${nMx(m.a)}×${pMx(m.c)}$ なの？`,
      `$${tx(m.X)}^2$ の係数が $1$ でないときは、**両はしの係数をかけた数**を使うと、うまく組に分けられる。`,
      [{ lines: [calc0('(2x+1)(x+3)'), calc('2x^2+6x+x+3')], note: 'まん中の $6$ と $1$ は、かけると $6$。両はしの $2$ と $3$ の積と、同じになる' }],
      '高校でくわしく習うやり方だけれど、「かけて・たして」と「組にしてくくる」だけでできるよ。',
    );
    const [p, q] = this.hunt(m.b, ac, m.P, f, { rows: [], label: '両はしの係数をかける', desc: `両はしの係数をかけると、$${nMx(m.a)}×${pMx(m.c)}=${nMx(ac)}$。これが「かけて」の数` }, wy, []);
    const XY = mulM(m.X.m, m.Y.m),
      four = [m.ts[0], T(p, XY), T(q, XY), m.ts[2]];
    this.group({ label: 'まん中の項を分ける', goal: '4つの項にして、2つずつ組にする', desc: `$${tx(m.ts[1])}$ を、$${tx(four[1])}$ と $${tx(four[2])}$ に分ける` });
    this.step(this.cur(i, this.cardsMx(four)), { desc: `$${tx(m.ts[1])}=${tx(four[1])}${tx(four[2], false)}$ だから、式は変わらない`, fig: f({ rows: abRows(m.b, ac), sums: abRows(m.b, ac), hit: true }), why: why('分けても、いいの？', 'まとめる前の形に、**もどした**だけ。', [{ lines: [calc0(`${tx(four[1])}${tx(four[2], false)}`), calc(tx(m.ts[1]))] }], 'さがした2つの数を、そのまま係数に使うよ。') });
    /* 分けた4つの項は、かならず 2つずつの組でくくれる（ac=pq だから） */
    const c1 = contentOf(four.slice(0, 2)),
      B = four.slice(0, 2).map((t) => divT(t, c1)),
      g2 = four.slice(2),
      c2 = contentOf(g2),
      r2 = g2.map((t) => divT(t, c2)),
      k2 = same(r2, B) ? c2 : negT(c2);
    const g: GroupM = { k: 'group', shape: '22', B, ts: four, sets: [{ ts: four.slice(0, 2), it: prod(c1.c, c1.m, B) }, { ts: g2, it: prod(k2.c, k2.m, B) }] };
    this.fs[i] = { ...this.fs[i], ts: four };
    this.runGroup(i, g);
  }

  /* ==== 項の組 ==== */

  private runGroup(i: number, m: GroupM): void {
    const ts = this.fs[i].ts,
      fg = (st: 0 | 1 | 2 | 3): Scene => this.groupFig(m, ts, st),
      two = m.shape === '22',
      col = (k: number): Pen => (['a', 'c', 'b'] as const)[k];
    const its = m.sets.map((s) => s.it),
      neg = its.find((it, k): it is Prod => k > 0 && it.k === 'p' && it.c.n < 0);
    const nxt = its.length === 2 && m.shape === 'sq' ? '2乗の差' : two ? '共通なかっこ' : '同じかっこ';
    const wg = why(
      'どうやって、組をえらぶの？',
      '組ごとにくくったとき、**同じかっこ**や**2乗の差**ができる組をさがす。',
      [
        m.shape === '22'
          ? { lines: [ctr(its.map((it, k) => `#${col(k)}{${itemMx(it, k === 0)}}`).join('')), ctr(`#d{(${sumMx(m.B)})}`)], note: 'どちらの組にも、同じかっこができた' }
          : { fig: cardFig(m.sets, ts, 2), note: `3つの項が2乗の形になると、${nxt}ができる` },
        { text: 'えらび方：①同じ文字が入っている項どうし　②$x^2+2x+1$ のような、2乗の形になる3つの項' },
      ],
      '1回でうまくいかなくても大丈夫。同じかっこができなければ、組をかえてみよう。',
    );
    const wn =
      neg &&
      why(
        '− でくくると、符号はどうなる？',
        'かっこの中の符号が、**ぜんぶ変わる**。',
        [{ lines: [calc0(sumMx(m.sets[its.indexOf(neg)].ts)), calc(itemMx(neg, true))], note: 'かっこをはずすと、もとにもどる。たしかめてみよう' }],
        'かっこの中のさいごの項の符号を、変えわすれることが多いよ。',
      );
    const shown = (n: number): string => m.sets.map((s, k) => (k < n ? `#${col(k)}{${itemMx(s.it, k === 0)}}` : s.ts.map((t, j) => tx(t, k === 0 && j === 0)).join(''))).join('');
    const many = m.sets.filter((s) => s.it.k === 'p').length;
    const flip = neg ? { ...neg, fs: neg.fs.map((f) => f.map((t, j) => (j ? negT(t) : t))) } : null;
    this.group({
      label: '組を作って、くくる',
      goal: '同じかっこや、2乗の形ができるように組にする',
      desc: `${m.sets.filter((s) => s.ts.length > 1).map((s) => `$${sumMx(s.ts)}$`).join(' と ')} を、${many > 1 ? 'それぞれ' : '1つの組に'}まとめる`,
      quiz: chooseMul('組にしてくくると、どれ？', `$${itemsMx(its)}$`, [
        flip ? [`$${itemsMx(its.map((it) => (it === neg ? flip : it)))}$`, '− でくくると、かっこの中の符号は、ぜんぶ変わるよ'] : null,
        neg ? [`$${itemsMx(its.map((it) => (it === neg ? { ...neg, c: qneg(neg.c) } : it)))}$`, 'うしろの組の符号を、もう一度見てみよう'] : null,
        ...its.map((it, k): [string, string] | null => (it.k === 'p' && k === 0 ? [`$${itemsMx(its.map((u, j) => (j ? u : { ...it, fs: it.fs.map((f) => f.map((t, z) => (z ? negT(t) : t))) })))}$`, 'はじめの組を展開して、もとにもどるか、たしかめよう'] : null)),
        its[1].k === 't' ? [`$${itemsMx([its[0], negT(its[1])])}$`, '組に入れなかった項の符号は、そのままだよ'] : null,
        its[0].k === 't' && its[1].k === 'p' ? [`$${itemsMx([its[0], { ...its[1], fs: [its[1].fs[0]], pw: [1] } as MItem])}$`, '3つの項の組は、何の形になるかな？ 展開して、たしかめてみよう'] : null,
        its[0].k === 'p' && its[0].pw?.[0] === 2 && its[1].k === 't' ? [`$${itemsMx([{ ...its[0], fs: [its[0].fs[0]], pw: [1] } as MItem, its[1]])}$`, '3つの項の組は、何の形になるかな？ 展開して、たしかめてみよう'] : null,
        its[0].k === 'p' && its[0].fs.length === 2 ? [`$${itemsMx([{ ...its[0], fs: [its[0].fs[1], its[0].fs[1]], pw: [2] } as MItem, ...its.slice(1)])}$`, `$(${sumMx(its[0].fs[1])})^2$ を展開すると、まん中の項が出てくるよ`] : null,
        its[1].k === 'p' ? [`$${itemsMx([its[0], { ...its[1], c: qmul(its[1].c, Q(2)) } as MItem, ...its.slice(2)])}$`, 'うしろの組を展開して、たしかめてみよう'] : null,
      ]),
    });
    if (!sameOrder(ts, m.ts)) {
      this.fs[i] = { ...this.fs[i], ts: m.ts };
      this.step(this.cur(i, this.cardsMx(m.ts)), { label: '組ごとにならべかえる', desc: `${m.sets.filter((s) => s.ts.length > 1).map((s) => listT(s.ts)).join(' と、')} を、となりにならべる`, fig: two ? fg(0) : cardFig(m.sets, ts, 1), why: wg });
    }
    let first = sameOrder(ts, m.ts);
    m.sets.forEach((s, k) => {
      if (s.it.k !== 'p') return;
      if (sumMx(s.ts) === itemMx(s.it, true).replace(/^\(|\)$/g, '') && s.it.fs.length === 1 && one(T(s.it.c, s.it.m))) {
        /* くくる数が 1 の組：かっこをつけるだけ */
        this.step(this.cur(i, shown(k + 1)), { label: many > 1 ? `${k + 1}つめの組をくくる` : '組をくくる', desc: `$${sumMx(s.ts)}$ は、そのままかっこに入れる。前に $1$ がかかっていると考える`, fig: two ? fg((k + 1) as 1 | 2) : cardFig(m.sets, ts, 2), ...(first ? { why: wg } : {}) });
        first = false;
        return;
      }
      const c = T(s.it.c, s.it.m),
        isSq = s.it.pw?.[0] === 2 && s.it.fs.length === 2,
        isPm = !isSq && s.it.fs.length === 2;
      const last = m.sets.slice(k + 1).every((z) => z.it.k !== 'p');
      this.step(this.cur(i, shown(k + 1)), {
        label: many > 1 ? `${k + 1}つめの組をくくる` : '組をくくる',
        desc: isPm ? `$${sumMx(s.ts)}$ は、2乗の差` : isSq ? `$${sumMx(s.ts)}$ は、${one(negT(c)) ? '− をくくり出すと、' : ''}2乗の形になる` : `$${sumMx(s.ts)}$ を、$${tx(c)}$ でくくる`,
        fig: two ? fg((k + 1) as 1 | 2) : last ? cardFig(m.sets, ts, 2) : cardFig(m.sets, ts, 1),
        ...(s.it === neg && wn ? { why: wn } : first ? { why: wg } : {}),
      });
      first = false;
    });
    this.runItems(i, its, two ? fg(3) : undefined);
  }

  /* ==== かっこのある式 ==== */

  /** ほかのかっことくらべて、同じ形（符号ちがいもふくむ）にそろえてから、進め方を決める */
  private planItems(src: readonly MItem[]):
    | { k: 'common'; its: MItem[]; B: Term[]; flipped: Term[] | null; tail: Term[] | null }
    | { k: 'let'; its: MItem[]; letters: { B: Term[]; L: string; pen: Pen }[]; ts: Term[]; flipped: Term[] | null; tail: Term[] | null; mid?: { s: string; prod: string; open: string } }
    | { k: 'expand' } {
    const seen: Term[][] = [];
    let flipped: Term[] | null = null;
    let its = src.map((it): MItem => {
      if (it.k !== 'p') return it;
      let c = it.c;
      const fs = it.fs.map((f) => {
        const a = seen.find((s) => same(s, f));
        if (a) return a;
        const z = seen.find((s) => anti(s, f));
        if (z) {
          c = qneg(c);
          flipped = f;
          return z;
        }
        seen.push(f);
        return f;
      });
      return { ...it, c, fs };
    });
    /* かっこのない項を合わせると、同じかっこになる（(x+y)²−2x−2y） */
    let tail: Term[] | null = null;
    const rawT = its.filter((it): it is Term => it.k === 't');
    if (seen.length === 1 && rawT.length >= 2) {
      const B = seen[0];
      for (const set of [rawT, rawT.filter((t) => monoDeg(t.m) > 0)]) {
        if (set.length !== B.length || set.length < 2) continue;
        const k = contentOf(set),
          r = set.map((t) => divT(t, k)),
          s = same(r, B) ? k : anti(r, B) ? negT(k) : null;
        if (!s) continue;
        tail = set;
        const rest = its.filter((it) => !(it.k === 't' && set.includes(it)));
        const p = prod(s.c, s.m, B),
          where = rest.findIndex((it) => it.k === 't');
        its = where < 0 ? [...rest, p] : [...rest.slice(0, where), p, ...rest.slice(where)];
        break;
      }
    }
    const ps = its.filter((it): it is Prod => it.k === 'p');
    if (ps.length === its.length && its.length >= 2) {
      const B = seen.find((s) => ps.every((p) => p.fs.some((f) => same(f, s))));
      if (B) return { k: 'common', its, B, flipped, tail };
    }
    /* (x+y)(x+y−3)−10：2つのかっこの中に、同じ x+y がある。A とおくと A(A−3)−10 */
    const nr = ps.length === 1 && ps[0].fs.length === 2 && !monoDeg(ps[0].m) ? ps[0] : null,
      others = its.filter((it) => it !== nr);
    if (nr && others.every((it) => it.k === 't' && !monoDeg(it.m))) {
      const B = nr.fs[0].filter((t) => monoDeg(t.m)),
        num = (f: readonly Term[]): Rat => f.reduce((s, t) => (monoDeg(t.m) ? s : qsub(s, qneg(t.c))), Q(0)),
        [p, q] = nr.fs.map(num),
        A = T(1, { A: 1 });
      if (B.length >= 2 && !same(nr.fs[0], nr.fs[1]) && same(B, nr.fs[1].filter((t) => monoDeg(t.m)))) {
        const rest = others.reduce((s, it) => (it.k === 't' ? qsub(s, qneg(it.c)) : s), Q(0)),
          open = [T(nr.c, { A: 2 }), T(qmul(nr.c, qsub(p, qneg(q))), { A: 1 }), T(qmul(nr.c, qmul(p, q)))].filter((t) => t.c.n),
          last = qsub(qmul(nr.c, qmul(p, q)), qneg(rest)),
          ts = [...open.filter((t) => monoDeg(t.m)), T(last)].filter((t) => t.c.n),
          m = look(ts);
        const par = (c: Rat): string => (c.n ? `(${sumMx([A, T(c)])})` : tx(A)),
          one1 = T(nr.c),
          prodMx = `${preMx(one1)}${p.n && !q.n ? par(q) + par(p) : par(p) + par(q)}`;
        if (m && m.k !== 'cf' && m.k !== 'group' && m.k !== 'split') return { k: 'let', its, letters: [{ B, L: 'A', pen: 'a' }], ts, flipped, tail, mid: { s: `${prodMx}${others.map((it) => itemMx(it, false)).join('')}`, prod: prodMx, open: sumMx(open) } };
      }
    }
    /* A・B とおく */
    const cnt = seen.map((s) => ps.filter((p) => p.fs.some((f) => same(f, s))).length + ps.filter((p) => runs(p.fs).some((r) => r.n > 1 && same(r.ts, s))).length);
    const use = seen.filter((_, k) => cnt[k] >= 1);
    if (use.length === seen.length && use.length <= 2) {
      const pens: Pen[] = ['a', 'c'],
        letters = use.map((B, k) => ({ B, L: 'AB'[k], pen: pens[k] }));
      const ts = its.map((it) => (it.k === 't' ? T(it.c, it.m) : it.k === 'p' ? T(it.c, it.fs.reduce<Mono>((m, f) => mulM(m, { [letters.find((l) => same(l.B, f))!.L]: 1 }), it.m)) : T(0)));
      const free = its.every((it) => it.k !== 't' || !Object.keys(it.m).some((v) => use.some((B) => B.some((t) => t.m[v]))));
      if (new Set(ts.map((t) => monoKey(t.m))).size === ts.length && free) {
        const m = look(ts),
          mm = m?.k === 'cf' ? look(m.rest) : m;
        if (mm && mm.k !== 'cf' && mm.k !== 'group' && mm.k !== 'split') return { k: 'let', its, letters, ts, flipped, tail };
      }
    }
    return { k: 'expand' };
  }
  private without(its: readonly MItem[], B: readonly Term[]): MItem[] {
    return its.map((it) => {
      if (it.k !== 'p') return it;
      const j = it.fs.findIndex((f) => same(f, B)),
        fs = it.fs.filter((_, k) => k !== j);
      return fs.length ? { ...it, fs, pw: undefined } : T(it.c, it.m);
    });
  }
  private multi(b: Builder): Multi {
    return new Multi(b, this.items ?? [], { fig: this.o.fig, fold: '展開して整理する', quiz: this.o.quiz, goal: '同じ文字の項をまとめて、ふつうの式にする', ...(this.o.line ? { line: this.o.line } : {}) });
  }
  private runItems(i: number, src: readonly MItem[], box?: Scene): void {
    const pl = this.planItems(src);
    if (pl.k === 'expand') {
      if (this.o.fold) {
        /* 1まとまりのときは、展開した結果だけを1行で見せる */
        const ts = tidy(this.value.map((t) => T(t.c, t.m)));
        this.items = null;
        this.fs[i] = { ts, n: 1 };
        this.step(this.cur(i, this.cardsMx(ts)), { label: '展開して整理する', desc: 'かっこをはずして、同じ文字の項をまとめる' });
        return;
      }
      const ts = this.multi(this.b).run();
      this.items = null;
      this.fs[i] = { ts: ts.map((t) => T(t.c, t.m)), n: 1 };
      this.used++;
      return;
    }
    this.items = null;
    if (pl.flipped || pl.tail) {
      const B = pl.k === 'common' ? pl.B : pl.letters[0].B;
      this.group({
        label: '同じかっこを作る',
        goal: 'かっこの中を、同じ式にそろえる',
        desc: pl.tail ? `${listT(pl.tail)} をくくると、$(${sumMx(B)})$ ができる` : `符号がぜんぶ逆のかっこは、− を前に出すと同じになる`,
      });
      const fg = pl.k === 'common' ? stripFig(this.stripB(pl.its, pl.B), 0) : letFig(pl.its, pl.letters, 0);
      this.step(this.cur(i, itemsMx(pl.its)), {
        desc: pl.tail ? `$${sumMx(pl.tail)}=${itemMx(pl.its.find((it) => it.k === 'p' && !src.includes(it))!, true)}$` : `$(${sumMx(pl.flipped!)})=-(${sumMx(plusFirst(negs(pl.flipped!)))})$ だから、かっこの前の符号が変わる`,
        fig: fg,
        why: pl.tail
          ? why('なぜ、くくると同じになるの？', '残りの項の中に、同じ式がかくれているから。', [{ lines: [calc0(sumMx(pl.tail)), calc(itemMx(pl.its.find((it) => it.k === 'p' && !src.includes(it))!, true))] }], '− でくくるときは、かっこの中の符号を、ぜんぶ変えよう。')
          : why('符号が逆のかっこは、どうする？', 'かっこの中の符号がぜんぶ逆なら、**−1 倍**の関係。', [{ lines: [calc0(sumMx(pl.flipped!)), calc(`-(${sumMx(plusFirst(negs(pl.flipped!)))})`)], note: 'たとえば $3-5=-2$、$5-3=2$。順番を逆にすると、符号だけが変わる' }], 'かっこの前の符号も、いっしょに変わるよ。'),
      });
    }
    if (pl.k === 'common') this.runCommon(i, pl.its, pl.B, box);
    else this.runLet(i, pl.its, pl.letters, pl.ts, pl.mid);
  }
  /** 共通のかっこをくくり出す */
  private runCommon(i: number, its: MItem[], B: Term[], box?: Scene): void {
    const rest = this.without(its, B),
      S = this.stripB(its, B),
      g = (st: 0 | 1 | 2): Scene => box ?? stripFig(S, st),
      inner = tidy([...valAll(rest)].map((t) => T(t.c, t.m))),
      simple = rest.every((it) => it.k === 't') && same(rest as Term[], inner) && rest.length === inner.length,
      /* はじめが負なら、正の項を前に書く（−x+5 → 5−x） */
      front = (ts: Term[]): Term[] => (ts[0].c.n < 0 && ts.some((t) => t.c.n > 0) ? [...ts.filter((t) => t.c.n > 0), ...ts.filter((t) => t.c.n < 0)] : ts),
      kept = simple ? (rest as Term[]) : front(inner),
      b = sumMx(B);
    const w = (ts: readonly Term[]): string => `$${this.cur(i, `(${b})(${sumMx(ts)})`, { prod: true })}$`;
    const u = rest.findIndex((it) => it.k === 't' && qeq(qabs(it.c), Q1) && !monoDeg(it.m));
    const wy = why(
      'かっこも、くくり出せるの？',
      `$(${b})$ を**1つの文字**とみると、ふつうの共通因数と同じ。`,
      [
        { play: [stripFig(S, 0), stripFig(S, 1), stripFig(S, 2)], note: '高さが同じ長方形を、くっつけるのと同じ' },
        { lines: [calc0(rest.map((it, k) => itemMx(it.k === 't' ? it : T(1), k === 0)).length === 2 && simple ? `${rest.map((it, k) => (it.k === 't' ? (qeq(qabs(it.c), Q1) && !monoDeg(it.m) ? (it.c.n < 0 ? '-' : k ? '+' : '') : tx(it, k === 0)) : '')).map((s) => `${s}#d{\\M}`).join('')}` : `#d{\\M}a+#d{\\M}b`), calc(simple && rest.length === 2 ? `#d{\\M}(${sumMx(rest as Term[])})` : '#d{\\M}(a+b)')], note: `$\\M=${b}$ とおくと、こうなる` },
      ],
      u >= 0 ? `$${itemMx(its[u], true)}$ は $${nMx((rest[u] as Term).c)}×(${b})$。くくり出しても、$${nMx((rest[u] as Term).c)}$ が残るよ。` : 'くくり出したあとの、かっこの中の符号に気をつけよう。',
    );
    this.group({
      label: '共通のかっこをくくり出す',
      goal: 'かっこを、1つの文字のようにみる',
      desc: `どちらにも $(${b})$ があるので、前に出す`,
      quiz: chooseMul('くくり出すと、どれ？', w(kept), [
        u >= 0 && kept.length > 1 ? [w(kept.filter((t) => !same([t], [rest[u] as Term]))), `$(${b})$ がそのまま残っている所は、$1×(${b})$ とみよう`] : null,
        kept.length > 1 ? [w(kept.map((t, j) => (j ? negT(t) : t))), 'かっこの中の符号を、たしかめよう'] : null,
        [`$${this.cur(i, `(${b})^2(${sumMx(kept)})`, { prod: true })}$`, `$(${b})$ をくくり出すと、前に**1つ**だけ書くよ`],
        [w([...kept.slice(0, -1), T(qmul(kept[kept.length - 1].c, Q(2)), kept[kept.length - 1].m)]), 'もう一度、残った数をたしかめよう'],
      ]),
    });
    const again = this.used > 1 && itemsMx(its, B, true).replace(/#d\{(\([^()]*\))\}/g, '$1') === itemsMx(its);
    if (!again) this.step(this.cur(i, itemsMx(its, B, true)), { label: '同じかっこを見つける', desc: `$#d{(${b})}$ が、どの部分にもある${u >= 0 ? '。$1$ や $-1$ がかくれていることに注意' : ''}`, fig: g(1), why: wy });
    if (simple) this.step(this.cur(i, `#d{(${b})}(${sumMx(kept)})`, { prod: true }), { label: 'かっこを前に出す', desc: `残りの $${sumMx(kept)}$ を、もう1つのかっこに入れる`, fig: g(2), ...(again ? { why: wy } : {}) });
    else {
      this.step(this.cur(i, `#d{(${b})}\\{${itemsMx(rest)}\\}`, { prod: true }), { label: 'かっこを前に出す', desc: '残りを、中かっこに入れる', fig: g(2), ...(again ? { why: wy } : {}) });
      this.step(this.cur(i, kept.length > 1 ? `#d{(${b})}(${sumMx(kept)})` : `${tx(kept[0])}(${b})`, { prod: true }), { label: 'かっこの中を整理する', desc: `$${itemsMx(rest)}=${sumMx(kept)}$`, why: why('中かっこの中は、どうするの？', 'かっこをはずして、**同じ文字の項**をまとめる。', [{ lines: [calc0(itemsMx(rest)), calc(sumMx(kept))] }], '前に − があるかっこは、はずすと中の符号がぜんぶ変わるよ。') });
    }
    if (kept.length > 1) this.put(i, [{ ts: B, n: 1 }, { ts: kept, n: 1 }]);
    else {
      this.pre = mulT(this.pre, kept[0]);
      this.put(i, [{ ts: B, n: 1 }]);
    }
    this.tidyUp();
  }
  /** 同じ部分を A とおく */
  private runLet(i: number, its: MItem[], letters: { B: Term[]; L: string; pen: Pen }[], ts: Term[], mid?: { s: string; prod: string; open: string }): void {
    this.letters = letters;
    const say = letters.map((l) => `$${sumMx(l.B)}=\\${l.L}$`).join('、'),
      name = letters.map((l) => l.L).join('・'),
      bad = ts.map((t) => (Object.values(t.m)[0] === 2 && Object.keys(t.m)[0] === 'A' ? T(t.c, { A: 1 }) : t));
    this.group({
      label: `同じ部分を ${name} とおく`,
      goal: 'かっこを1つの文字にして、式をかんたんにする'.replace('かんたんに', '見やすく'),
      desc: `${say} とおくと、公式が見えてくる`,
      quiz: mid ? choose(`${say} とおくと、どんな式になる？`, `$${mid.s}$`, [
        [`$${mid.s.replace(mid.prod, '\\A^2')}$`, 'もう1つのかっこには、数もついているよ。その数は、どこへ行ったかな？'],
        [`$${mid.s.replace(mid.prod, mid.prod.replace(/([+-])(\d+)\)/, (_, g, d) => `${g === '+' ? '-' : '+'}${d})`))}$`, 'かっこの中の符号を、もう一度見てみよう'],
        [`$${mid.s.replace(mid.prod, `2${mid.prod}`)}$`, 'かっこの前に、数はついていたかな？'],
      ]) : chooseMul(`${say} とおくと、どんな式になる？`, `$${this.cur(i, sumMx(ts))}$`, [
        !same(bad, ts) ? [`$${this.cur(i, sumMx(bad))}$`, 'かっこの2乗は、$\\A$ の2乗になるよ'] : null,
        [`$${this.cur(i, sumMx(ts.map((t, k) => (k === ts.length - 1 ? negT(t) : t))))}$`, 'さいごの項の符号は、そのままだよ'],
        [`$${this.cur(i, sumMx(ts.map((t, k) => (k ? T(t.c, t.m) : T(qmul(t.c, Q(2)), t.m)))))}$`, '2乗は、$2$ をかけることではないよ'],
      ]),
    });
    this.fs[i] = { ...this.fs[i], ts };
    this.step(this.cur(i, mid ? mid.s : this.cardsMx(ts)), {
      desc: `${say} とおいた。かっこが、1つの文字になった`,
      fig: letFig(its, letters, 1),
      why: why(
        `なぜ、${name} とおくの？`,
        'かっこのかたまりを**1つの文字**にすると、いつもの公式と同じ形に見えるから。',
        [{ play: [letFig(its, letters, 0), letFig(its, letters, 1)], note: '同じ箱を、同じ文字に書きかえただけ' }, { text: '展開してから考えてもできるけれど、項がふえて、たいへんになる。' }],
        `さいごに、$\\A$ を**もとの式にもどす**のを、わすれないように。`,
      ),
    });
    if (mid)
      this.step(this.cur(i, this.cardsMx(ts)), {
        label: 'A の式を展開する',
        desc: `$${mid.prod}=${mid.open}$ だから、3つの項の式になる`,
        why: why('因数分解なのに、展開していいの？', '「かけ算」と「数」がまざった形では、公式が使えない。一度、項をならべた形にする。', [{ lines: [calc0(mid.s), calc(sumMx(ts))], note: '$\\A$ だけの式だから、展開しても項は3つですむ' }], 'もとの式のまま展開すると、項がたくさんになる。$\\A$ とおいてから展開しよう。'),
      });
    this.tidyUp();
  }
  /** A をもとにもどして、かっこの中を計算する */
  private restore(): void {
    const Ls = this.letters,
      has = (ts: readonly Term[]): boolean => ts.some((t) => Ls.some((l) => t.m[l.L])),
      name = Ls.map((l) => l.L).join('・');
    /** A の項を、かっこにもどした記法 */
    const back = (ts: readonly Term[]): string =>
      ts
        .map((t, k) => {
          const l = Ls.find((x) => t.m[x.L]);
          if (!l) return tx(t, k === 0);
          const c = T(t.c, divM(t.m, { [l.L]: 1 })),
            s = one(c) ? (k ? '+' : '') : one(negT(c)) ? '-' : tx(c, k === 0);
          return `${s}#${l.pen}{(${sumMx(l.B)})}`;
        })
        .join('');
    const val = (ts: readonly Term[]): Term[] => {
      const p = ts.reduce<Poly>((s, t) => {
        const l = Ls.find((x) => t.m[x.L]);
        return padd(s, l ? pmul(norm([T(t.c, divM(t.m, { [l.L]: 1 }))]), norm(l.B)) : norm([t]));
      }, []);
      /* 文字の順は、A の中のならびを先に */
      const order = ts.flatMap((t) => {
        const l = Ls.find((x) => t.m[x.L]);
        return l ? l.B.map((u) => monoKey(u.m)) : [monoKey(t.m)];
      });
      /* 4−(x−1) のように、数からはじまる式は、数を先に書く（−x+5 ではなく 5−x） */
      const front = !monoDeg(ts[0].m) ? -1 : 1;
      return [...p].map((t) => T(t.c, t.m)).sort((a, b) => front * ((monoDeg(b.m) ? 1 : 0) - (monoDeg(a.m) ? 1 : 0)) || order.indexOf(monoKey(a.m)) - order.indexOf(monoKey(b.m)));
    };
    this.lost = Ls;
    const old = this.fs,
      now = old.map((f) => (has(f.ts) ? { ...f, ts: val(f.ts) } : f)),
      show = (g: (f: Cel) => string): string => `${preMx(this.pre)}${old.map((f) => (has(f.ts) ? g(f) : `(${sumMx(f.ts)})${f.n > 1 ? `^${f.n}` : ''}`)).join('')}`;
    /** 項が1つだけになったかっこ（(x−1)+1 → x）は、かっこの前に出す */
    const lift = (fs: Cel[]): { pre: Term; fs: Cel[] } => ({ pre: fs.filter((f) => f.ts.length === 1).reduce((s, f) => Array.from({ length: f.n }, () => f.ts[0]).reduce((u, t) => mulT(u, t), s), this.pre), fs: fs.filter((f) => f.ts.length !== 1) });
    const facM = (fs: Cel[]): string => {
      const l = lift(fs);
      return facMx({ c: l.pre.c, m: l.pre.m, fs: l.fs });
    };
    const ansOf = (fs: Cel[]): string => `$${facM(fs)}$`,
      bad = old.map((f) => (has(f.ts) ? { ...f, ts: this.dropB(f.ts) } : f));
    const neg = old.some((f) => f.ts.some((t) => t.c.n < 0 && Ls.some((l) => t.m[l.L] && l.B.length > 1)));
    this.letters = [];
    this.group({
      label: `${name} をもとにもどす`,
      goal: 'もとの文字の式にもどして、かっこの中を整理する',
      desc: `${Ls.map((l) => `$\\${l.L}$ を $${sumMx(l.B)}$`).join('、')} にもどす`,
      quiz: chooseMul('もとにもどすと、どれ？', ansOf(now), [
        [`$${facMx({ c: this.pre.c, m: this.pre.m, fs: old })}$`, `$\\A$ は、自分で決めた文字。もとの式にもどして答えよう`],
        neg ? [ansOf(old.map((f) => (has(f.ts) ? { ...f, ts: this.badMinus(f.ts, Ls) } : f))), '− のあとのかっこをはずすと、中の符号がぜんぶ変わるよ'] : null,
        [ansOf(bad), '$\\A$ の中の項が、ぬけているよ'],
        [ansOf(now.map((f) => ({ ...f, ts: f.ts.map((t) => (monoDeg(t.m) ? t : negT(t))) }))), '数の項の符号を、もう一度たしかめよう'],
      ]),
    });
    this.step(show((f) => `\\{${back(f.ts)}\\}${f.n > 1 ? `^${f.n}` : ''}`), {
      label: 'もとの式を入れる',
      fig: backFig(old, Ls, 1),
      tween: (t) => backFig(old, Ls, t < 0.45 ? 0 : 1),
      ms: 1100,
      desc: `${Ls.map((l) => `$\\${l.L}$ の所に $(${sumMx(l.B)})$`).join('、')} を入れる`,
      why: why('なぜ、もどすの？', '$\\A$ は、見やすくするために**自分で決めた**文字。問題の式には、出てこないから。', [{ lines: Ls.map((l) => ctr(`\\${l.L}=${sumMx(l.B)}`)), note: 'おいた所を見直して、同じものを入れる' }], 'かっこをつけて入れると、符号のまちがいをふせげるよ。'),
    });
    const up1 = lift(now),
      single = up1.fs.length < now.length;
    this.pre = up1.pre;
    this.fs = up1.fs;
    this.step(single || this.cur(-1).startsWith('&') ? this.plain : show((f) => `(${sumMx(now[old.indexOf(f)].ts)})${f.n > 1 ? `^${f.n}` : ''}`), { label: 'かっこの中を整理する', desc: neg ? '− のあとのかっこは、符号をぜんぶ変えてはずす' : '中のかっこをはずして、同じ種類の項をまとめる' });
    this.tidyUp();
  }
  private dropB(ts: readonly Term[]): Term[] {
    return ts.map((t) => {
      const l = this.lost.find((x) => t.m[x.L]);
      return l ? mulT(T(t.c, divM(t.m, { [l.L]: 1 })), l.B[0]) : t;
    });
  }
  /** おいた文字（もどしたあとの、問いの選択肢を作るのに使う） */
  private lost: readonly { B: Term[]; L: string }[] = [];
  /** − のあとのかっこの、2つめからの符号を変えわすれた形 */
  private badMinus(ts: readonly Term[], Ls: readonly { B: Term[]; L: string }[]): Term[] {
    const all = ts.flatMap((t) => {
      const l = Ls.find((x) => t.m[x.L]);
      return l ? l.B.map((u, k) => (k && t.c.n < 0 ? T(qmul(qneg(t.c), u.c), u.m) : mulT(T(t.c), u))) : [t];
    });
    return tidy(all).map((t) => T(t.c, t.m));
  }

  /* ==== 分解できないとき ==== */

  private runNone(ts: Term[]): void {
    const { b, c } = noneNums(ts)!,
      s = sumMx(ts),
      two = ts.length === 2,
      r = abRows(b, c),
      f1 = this.noneFig(ts, 1)!,
      f2 = this.noneFig(ts, 2)!,
      P = pairsOf(b, c),
      near = P.rows.slice(0, 3),
      X = rt(ts[0]);
    const plus = two && c > 0,
      minus = two && c < 0,
      whole = one(T(X.c)) ? '' : `$${tx(X)}$ をひとまとまりとみる。`;
    this.group({
      label: '分けられるか、しらべる',
      goal: `かけて ${nTxt(c)}、たして ${nTxt(b)} になる整数があるか見る`,
      desc: `どの組も、たして $${nMx(b)}$ にならない。だから、整数の範囲では分けられない`,
      quiz: choose(`$${s}$ は、因数分解できる？`, '整数の範囲では、できない', [
        plus ? [`できる。$(${sumMx([rt(ts[0]), rt(ts[1])])})^2$`, '展開すると、まん中の項が出てくるよ。同じ式になるかな？'] : [`できる。$${sumMx([T(1, monoRoot(ts[0].m) ?? {}), T(near[0]?.[0] ?? 1)]).replace(/^(.*)$/, '($1)')}${sumMx([T(1, monoRoot(ts[0].m) ?? {}), T(near[0]?.[1] ?? 1)]).replace(/^(.*)$/, '($1)')}$`, '展開して、まん中の項をたしかめてみよう'],
        plus ? [`できる。$(${sumMx([rt(ts[0]), rt(ts[1])])})(${sumMx([rt(ts[0]), negT(rt(ts[1]))])})$`, 'それは2乗の**差**だよ。符号を見てみよう'] : minus ? [`できる。$(${sumMx([X, T(-c)])})(${sumMx([X, T(c)])})$`, `$${-c}$ は、何かの整数の2乗かな？ 展開して、たしかめてみよう`] : [`できる。$(${sumMx([T(1, monoRoot(ts[0].m) ?? {}), T(b || 1)])})^2$`, '2乗の形なら、おわりの数は何かの2乗になるよ'],
      ]),
    });
    /* 1まとまりのときや、行の形が決まっているときは、式の行のまま進める */
    const eqOnly = !!(this.o.line || this.o.fold),
      put = (ls: string[], o: StepOpt & Move): void => (eqOnly ? this.step(this.plain, o) : this.note(ls, o)),
      it = shownRows(P, b).rows.slice(0, 6).map(([u, v]) => `${pMx(u)}×${pMx(v)}`);
    put(it.length > 3 ? [it.slice(0, 3).join('　'), it.slice(3).join('　')] : [it.join('　')], { label: 'かけ算の組を書き出す', desc: `${whole}かけて $${nMx(c)}$ になる整数の組を、ぜんぶ書き出す${b === 0 && c > 0 ? '（どちらも負の組も、符号が変わるだけ）' : ''}`, fig: f1, tween: (t) => (t >= 1 ? f1 : abFig({ b, c }, { noFoot: true, rows: Math.floor(t * (r + 0.6)) })), ms: 500 + 380 * r });
    put([`"たして" ${nMx(b)}" になる組は 無い"`], {
      label: 'たして合う組が無い',
      desc: `たして $${nMx(b)}$ になる組は、1つも無い。整数の範囲では、これ以上因数分解できない`,
      fig: f2,
      tween: (t) => (t >= 1 ? f2 : abFig({ b, c }, { noFoot: true, rows: r, sums: Math.floor(t * (r + 0.6)) })),
      ms: 500 + 380 * r,
      why: plus
        ? why(
            '2乗の和は、なぜ分けられないの？',
            `まん中の項が $0$ になるには、2つの数が **＋と−で同じ大きさ**。すると、積は**負**になってしまう。`,
            [{ lines: [ctr('(x+3)(x-3)=x^2-9'), ctr('(x+3)^2=x^2+6x+9'), ctr('(x-3)^2=x^2-6x+9')], note: 'どれも $x^2+9$ にはならない' }],
            `$${s}$ のような「2乗の**和**」を見たら、そこで止まっていいよ。`,
          )
        : minus
          ? why(
              'ひき算なのに、なぜ分けられないの？',
              `$${-c}$ は、**整数を2回かけた数ではない**から。`,
              [{ lines: [ctr(`${sqBelow(-c)}^2=${sqBelow(-c) ** 2}`), ctr(`${sqBelow(-c) + 1}^2=${(sqBelow(-c) + 1) ** 2}`)], note: `$${-c}$ は、この2つの間。2乗して $${-c}$ になる整数は無い` }],
              '「2乗の差」の公式を使う前に、どちらも何かの2乗になっているかをたしかめよう。',
            )
          : why('分けられない式も、あるの？', '数に**素数**があるように、式にも、これ以上分けられないものがある。', [{ fig: f2, note: 'かけ算の組をぜんぶ調べても、たして合う組が無い' }], 'さがしのこしがないように、$1$ から順に、組をぜんぶ書き出そう。'),
    });
    this.stuck.push(s);
  }
}
/** 2乗して n をこえない、いちばん大きい整数 */
const sqBelow = (n: number): number => Math.floor(Math.sqrt(n));
const rt = (t: Term): Term => rootT(T(qabs(t.c), t.m)) ?? T(qabs(t.c), t.m);
/** X²+bXY+cY²（係数は整数で、はじめが 1）の b と c。それいがいは null */
function noneNums(ts: readonly Term[]): { b: number; c: number } | null {
  if (ts.length === 2) {
    const [a, b] = ts;
    /* 4x²+9：2x をひとまとまりとみる */
    if (rootT(a) && rootT(b) && qint(a.c) && qint(b.c) && monoDeg(a.m) >= 2) return { b: 0, c: b.c.n };
    return qeq(a.c, Q1) && monoRoot(a.m) && monoRoot(b.m) && qint(b.c) && monoDeg(a.m) >= 2 ? { b: 0, c: b.c.n } : null;
  }
  if (ts.length !== 3) return null;
  const f = quadForms(ts).find((x) => qeq(x.A, Q1) && qint(x.B) && qint(x.C));
  return f ? { b: f.B.n, c: f.C.n } : null;
}
/** 項・かっこのならびを、途中式なしで因数分解する */
function factorFrom(src: string | E | readonly MItem[]): Fac {
  const b = steps(),
    F = new Factor(b, src, { quiz: false });
  b.start(F.line(), { label: '式', desc: '式' });
  return F.run();
}
/** 答えだけを求める。分解できない式なら、そのままの式が返る（fs が1つ） */
export const factorOf = (src: string | E | readonly MItem[]): Fac => factorFrom(src);
/** 1まとまりにしたときの問いの、まちがいの候補 */
export function facMistakes(f: Fac): [string, string][] {
  /* (x−7)² のように、2乗のかっこだけのとき */
  const one = f.fs.length === 1 && f.fs[0].n === 2 ? f.fs[0].ts : null;
  const S = (fs: Fac['fs'], c: Rat = f.c): string => `$${facMx({ c, m: f.m, fs })}$`,
    fl = (ts: readonly Term[]): Term[] => ts.map((t, i) => (i ? negT(t) : t));
  return [
    [S(f.fs.map((x) => ({ ...x, ts: fl(x.ts) }))), 'かっこの中の符号を、たしかめよう。展開して、もとにもどるかな？'],
    one ? [S([{ ts: one, n: 1 }, { ts: fl(one), n: 1 }]), '展開すると、まん中の項が消えてしまうよ。2つのかっこの符号を見よう'] : null,
    one ? [S([{ ts: one.map((t, i) => (i ? T(qmul(qmul(t.c, t.c), Q(t.c.n < 0 ? -1 : 1)), t.m) : t)), n: 2 }]), 'かっこの中は、2乗する**前**の数だよ。展開して、たしかめよう'] : null,
    f.fs.length === 2 && f.fs.every((x) => x.n === 1) ? [S([{ ts: f.fs[0].ts, n: 2 }]), '2つのかっこが、いつも同じになるとはかぎらないよ。展開して、たしかめよう'] : [S(f.fs.map((x, i) => (i ? x : { ...x, ts: fl(x.ts) }))), '展開して、もとの式にもどるか、たしかめよう'],
    !qeq(f.c, Q1) ? [S(f.fs, Q1), '前の数を消してはいけないよ。さいごまで書いておこう'] : [S(f.fs.map((x, i) => (i ? { ...x, ts: fl(x.ts) } : x))), '2つの数を、たして・かけて、たしかめよう'],
  ].filter((x): x is [string, string] => !!x);
}

/** 選択肢の式どうしが、見た目はちがっても等しいか。A・B とおいた文字を、式の中の a・b と取りちがえないように、先に別の文字にする */
export function sameMul(a: string, b: string): boolean {
  const f = (s: string): string => s.replace(/\\A/g, 'q').replace(/\\B/g, 'r');
  return sameMul0(f(a), f(b));
}
/** choose と同じ。まちがいどうしが、a(x+5)² と a(x+5)(x+5) のように等しいときも、1つにする */
export function chooseMul(q: string, ok: string, ng: Parameters<typeof choose>[2]): ReturnType<typeof choose> {
  const keep: [string, string][] = [];
  for (const c of ng) if (c && !keep.some((d) => sameMul(c[0], d[0]))) keep.push([c[0], c[1]]);
  return choose(q, ok, keep, undefined, sameMul);
}
