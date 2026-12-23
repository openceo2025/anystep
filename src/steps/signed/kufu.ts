/* 正負の数（中1）：くふうして計算する型と、逆数の型。
 *
 *   bun  分配法則・計算法則でくふうする。式の形を見て、4つのどれかで解く
 *          out  (−12)×(1/2−2/3)      かっこの外の数を、1つずつにかける
 *          in   17×(−9)+3×(−9)       同じ数でまとめる
 *          near 99×(−12)             99 を 100−1 とみる
 *          swap 25×(−7)×4            かける順を変える
 *   inv  逆数を求める
 *
 * 「計算」の型は、いつも決まった順番（かっこの中から）で解く。教科書には「分配法則を使って計算しなさい」という問題が
 * あるので、くふうする解き方は、こちらの型で見せる。答えを出すところは、共通の Arith にまかせる。 */
import { Q, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Arith } from '../../kit/arith.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, type Line } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import type { Kind, KitSolution, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rExpr, vals, type Vals } from '../../kit/vals.ts';
import { dotp, txt, type Scene } from '../../figure/scene.ts';
import { evalQ, unpar, type E } from '../../math/ast.ts';
import { nMx, qnum } from '../../math/num.ts';

/** 数と、その書き方（小数で書くか） */
interface N {
  v: Rat;
  dec: boolean;
}
type Shape =
  | { t: 'out'; m: N; a: N[]; left: boolean }
  | { t: 'in'; m: N; a: (N & { one?: boolean })[]; left: boolean }
  | { t: 'near'; base: number; k: number; m: N; src: N; left: boolean }
  | { t: 'swap'; a: N[]; i: number; j: number };
export interface BunP {
  k: 'bun';
  s: string;
  e: E;
  sh: Shape;
}
export interface InvP {
  k: 'inv';
  s: string;
  n: N;
}

/* ---- 読む ---- */

/** 数1つだけの式か（−3、(−3)、(+3) もふくむ） */
function leaf(x: E): N | null {
  const e = unpar(x);
  if (e.k === 'n') return { v: e.v, dec: e.f === 'd' };
  if (e.k === '+' && e.a.length === 1) {
    const n = leaf(e.a[0].e);
    return n && { v: e.a[0].s < 0 ? qneg(n.v) : n.v, dec: n.dec };
  }
  return null;
}
const minus = (n: N): N => ({ ...n, v: qneg(n.v) });
const leaves = (a: readonly { e: E }[]): N[] | null => {
  const r = a.map((x) => leaf(x.e));
  return r.every((x) => x) ? (r as N[]) : null;
};
/** かけ算だけの積か */
const mulOnly = (e: E): e is E & { k: '*' } => e.k === '*' && e.a.every((x) => x.o !== '/');

/** 99・102・−98・49 のように、切りのよい数の近くか。[切りのよい数, 差] */
function near(n: N): [number, number] | null {
  if (n.v.d !== 1) return null;
  const x = Math.abs(n.v.n);
  for (const R of [1000, 100]) if (x !== R && Math.abs(x - R) <= R / 20) return n.v.n < 0 ? [-R, R - x] : [R, x - R];
  const T = Math.round(x / 10) * 10;
  if (T >= 20 && T < 1000 && x !== T && Math.abs(x - T) <= 2) return n.v.n < 0 ? [-T, T - x] : [T, x - T];
  return null;
}

function shape(e0: E): Shape | null {
  /* 先頭の − だけがついた −12×(…) は、−12 をかけるとみる */
  let e = e0;
  let lead = false;
  if (e.k === '+' && e.a.length === 1) {
    lead = e.a[0].s < 0;
    e = e.a[0].e;
  }
  if (mulOnly(e)) {
    const f = e.a;
    if (f.length === 2) {
      const [x, y] = f.map((z) => z.e);
      const lx = leaf(x),
        ly = leaf(y);
      const inner = (z: E): N[] | null => {
        const u = unpar(z);
        if (u.k !== '+' || u.a.length < 2) return null;
        const r = u.a.map((t) => {
          const n = leaf(t.e);
          return n && (t.s < 0 ? minus(n) : n);
        });
        return r.every((q) => q) ? (r as N[]) : null;
      };
      if (lx && !ly) {
        const a = inner(y);
        return a && a.length < 4 ? { t: 'out', m: lead ? minus(lx) : lx, a, left: true } : null;
      }
      if (ly && !lx && !lead) {
        const a = inner(x);
        return a && a.length < 4 ? { t: 'out', m: ly, a, left: false } : null;
      }
      if (lx && ly) {
        const p = lead ? minus(lx) : lx;
        const np = near(p),
          nq = near(ly);
        /* どちらも近いときは、差の小さいほう */
        if (np && (!nq || Math.abs(np[1]) / Math.abs(np[0]) <= Math.abs(nq[1]) / Math.abs(nq[0]))) return { t: 'near', base: np[0], k: np[1], m: ly, src: p, left: true };
        if (nq) return { t: 'near', base: nq[0], k: nq[1], m: p, src: ly, left: false };
      }
      return null;
    }
    const a = leaves(f);
    if (!a || a.length > 5) return null;
    if (lead) a[0] = minus(a[0]);
    /* かけて 100・10・1 になる2つ。切りのよいものから先にさがす。
       はじめから切りのよい数（100×3 の 100、10×3 の 10）や 1 が入っている組は、くふうにならないので除く */
    for (const k of [100, 10, 1]) {
      const good = (v: Rat): boolean => (k === 1 ? qeq(qabs(v), Q1) : v.d === 1 && v.n !== 0 && v.n % k === 0);
      for (let i = 0; i < a.length; i++)
        for (let j = Math.max(i + 1, 2 - i); j < a.length; j++) if (!good(a[i].v) && !good(a[j].v) && good(qmul(a[i].v, a[j].v))) return { t: 'swap', a, i, j };
    }
    return null;
  }
  if (e0.k === '+' && e0.a.length > 1 && e0.a.length < 5) {
    /* 各項を「2つの数の積」にする。数だけの項は、1×(その数) とみる */
    const ts = e0.a.map((t): [N, N] | [N] | null => {
      if (mulOnly(t.e) && t.e.a.length === 2) {
        const l = leaves(t.e.a);
        return l && [t.s < 0 ? minus(l[0]) : l[0], l[1]];
      }
      const n = leaf(t.e);
      return n && [t.s < 0 ? minus(n) : n];
    });
    if (ts.some((t) => !t) || ts.filter((t) => t!.length === 2).length < 1) return null;
    const T = ts as ([N, N] | [N])[];
    for (const at of [1, 0]) {
      const h = T.find((t) => t.length === 2)!;
      const m = h[at]!;
      /* 項の前の − は、1つめの数のほうにつけてある。前にそろっているときは、共通の数と同じ符号になるよう、うしろの数へ移す */
      const a: (N & { one?: boolean })[] = [];
      const ok = T.every((t) => {
        if (t.length === 1) {
          if (qeq(t[0].v, m.v)) a.push({ v: Q1, dec: false, one: true });
          else if (qeq(t[0].v, qneg(m.v))) a.push({ v: Q(-1), dec: false, one: true });
          else return false;
          return true;
        }
        const c = t[at],
          o = t[1 - at];
        if (qeq(c.v, m.v)) a.push(o);
        else if (at === 0 && qeq(c.v, qneg(m.v))) a.push(minus(o));
        else return false;
        return true;
      });
      if (ok && m.v.n !== 0) return { t: 'in', m, a, left: at === 0 };
    }
  }
  return null;
}

export function readBun(s: string, e: E): BunP {
  const sh = shape(e);
  if (!sh) throw new UserError('くふうできる所が見つかりません。17×(−9)＋3×(−9) や 99×(−12) のような形で入れてください。ほかの式は「計算」の型で解けます');
  if (qnum(qabs(evalQ(e))) > 1e7) throw new UserError('答えが大きくなりすぎます。もう少し小さい数にしてください');
  return { k: 'bun', s, e, sh };
}
export function readInv(s: string, e: E): InvP {
  const n = leaf(e);
  if (!n) throw new UserError('逆数を求めたい数を1つだけ入れてください（−6、3/4、−0.4 など）');
  if (n.v.n === 0) throw new UserError('0 の逆数はありません。0 に何をかけても 1 にならないからです。0 でない数を入れてください');
  return { k: 'inv', s, n };
}

/* ---- 書く ---- */
const w = (n: N, lead: boolean = false): string => (n.v.n < 0 && !lead ? `(${nMx(n.v, n.dec)})` : nMx(n.v, n.dec));
/** 項をならべた形（17+3、−7+2−5） */
const flat = (a: readonly N[]): string => a.map((n, i) => (i && n.v.n >= 0 ? '+' : '') + nMx(n.v, n.dec)).join('');
const tree = (s: string): E => rExpr(vals('bun', [s]).f[0], '式');
const sum = (a: readonly N[]): N => ({ v: a.reduce((s, n) => qadd(s, n.v), Q(0)), dec: a.some((n) => n.dec) });
const val = (n: N): string => nMx(n.v, n.dec);

/* ---- なぜ？ ---- */
/** 3だんにならんだ点。左の4列と右の2列 */
const dotsFig = (gap: number): Scene => ({
  view: { x0: -1.6, y0: -0.6, x1: 7.6, y1: 3.2 },
  h: 150,
  els: [
    ...[0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4, 5].map((c) => dotp(`d${r}${c}`, [c + (c > 3 ? gap : 0), r], { pen: c > 3 ? 'b' : 'a', r: 7 }))),
    txt('l', [1.5, 2.8], '4', { pen: 'a', bold: true }),
    txt('r', [4.5 + gap, 2.8], '2', { pen: 'b', bold: true }),
    txt('h', [-0.9, 1], '3'),
  ],
  alt: `3だんにならんだ点。青が1だんに4個、だいだいが1だんに2個${gap ? '。青とだいだいを、左右に分けた' : ''}`,
});
/* 答えは、ここではまだ見せない（このあとの問いで聞くから） */
const whyBun = (l: string, r: string, title: string): Why =>
  why(
    title,
    '$(a+b)×c=a×c+b×c$。これを **分配法則** という。負の数でも成り立つ。',
    [
      { play: [dotsFig(0), dotsFig(1)], note: 'まとめて数えると $3×(4+2)$ 個。色ごとに数えると $3×4+3×2$ 個。どちらも 18個' },
      { lines: [calc0(l), calc(r)], note: 'この問題も、同じ形をしている' },
    ],
    'かっこの中の**どの数にも**かける。うしろの数を、わすれやすいよ。',
  );
const WHY_SWAP: Why = why('かける順を、変えていいの？', 'かけ算だけの式は、**どの順にかけても、答えは同じ**（交換法則・結合法則）。', [
  { lines: [calc0('2×7×5'), calc('14×5'), calc('70')] },
  { lines: [calc0('2×5×7'), calc('10×7'), calc('70')], note: '先に 10 を作ると、暗算でもできる' },
], 'わり算がまじった式は、そのまま入れかえてはいけない。$12÷2$ と $2÷12$ はちがう数だよ。');

/* ---- 解く ---- */

/** のこりの計算を Arith にまかせて、答えまで進める */
function rest(a: Arith): { v: Rat; s: string } {
  const v = a.run();
  return { v, s: nMx(v, a.last?.f === 'd') };
}
const GOAL = 'くふうして、らくに計算する';

export function solveBun(p: BunP): KitSolution {
  const b = steps();
  const sh = p.sh;
  const start = (desc: string): void => void b.start(calc0(p.s), { label: '問題の式', desc, goal: GOAL });
  if (sh.t === 'out') {
    start(`かっこの外の $${val(sh.m)}$ を、中の数に1つずつかけられないか考える`);
    const { r, v } = spread(b, sh.m, sh.a, sh.left, p.s);
    return b.done({
      answer: `$${r}$`,
      check: `かっこの中を先に計算しても、$${sh.left ? `${w(sh.m)}×${w(sum(sh.a))}` : `${w(sum(sh.a))}×${w(sh.m)}`}=${v}$ で、同じ答え！`,
      doneGoal: '1つの数になった！',
    });
  }
  if (sh.t === 'near') {
    const R: N = { v: Q(sh.base), dec: false },
      K: N = { v: Q(sh.k), dec: false };
    start(`$${val(sh.src)}$ が、切りのよい数 $${sh.base}$ に近いことに目をつける`);
    const par = `(${flat([R, K])})`;
    const put = (x: string): string => (sh.left ? `${x}×${w(sh.m)}` : `${w(sh.m, true)}×${x}`);
    b.add(calc(put(par)), {
      label: '切りのよい数を使って表す',
      goal: `${val(sh.src).replace('-', '−')} を、切りのよい数で表す`,
      desc: `$${val(sh.src)}=${flat([R, K])}$ とみる`,
      why: why('なぜ、わざわざ2つの数に分けるの？', `$${Math.abs(sh.base)}$ をかける計算や、$${Math.abs(sh.k)}$ をかける計算なら、暗算でできるから。`, [
        { lines: [eq(val(sh.src), flat([R, K]))], note: '数の大きさは、変わっていない' },
        { text: 'このあと分配法則を使うと、らくなかけ算2つに分けられるよ。' },
      ]),
      quiz: choose(`$${val(sh.src)}$ を、切りのよい数で表すと、どれ？`, `$${put(par)}$`, [
        [`$${put(`(${flat([R, minus(K)])})`)}$`, `かっこの中を計算すると、$${flat([R, minus(K)])}=${sh.base - sh.k}$ になってしまうよ`],
        [`$${sh.left ? `${flat([R, K])}×${w(sh.m)}` : `${w(sh.m, true)}×${w(R)}${sh.k < 0 ? '' : '+'}${sh.k}`}$`, 'かっこをつけないと、片方の数にしか、かけたことにならないよ'],
      ]),
    });
    const { r } = spread(b, sh.m, [R, K], !sh.left, put(par));
    const q = qabs(sh.m.v);
    return b.done({
      answer: `$${r}$`,
      check: sh.m.v.d === 1 && q.n ? `逆の計算でもどしてみると、$${r.startsWith('-') ? `(${r})` : r}÷${w(sh.m)}=${val(sh.src)}$。もとの数にもどる！` : `だいたいの大きさは $${put(w(R, sh.left))}$ に近い。答えの $${r}$ は、その近くの数になっている`,
      doneGoal: '1つの数になった！',
    });
  }
  if (sh.t === 'in') {
    const M = w(sh.m),
      one = sh.a.some((n) => n.one);
    start(`どの項にも $${val(sh.m)}$ がかけられていることに目をつける`);
    const side = (x: string): string => (sh.left ? `${M}×${x}` : `${x}×${M}`);
    const joined = side(`(${flat(sh.a)})`);
    const flipped = sh.a.map((n, i) => (i ? minus(n) : n));
    b.add(calc(joined), {
      label: '同じ数でまとめる',
      goal: `${val(sh.m).replace('-', '−')} を、かっこの外に出す`,
      desc: one ? `$${val(sh.m)}$ は $1×${M}$ とみて、残りの数をかっこの中に集める` : `同じ $${val(sh.m)}$ をかっこの外に出して、残りの数を中に集める`,
      why: whyBun(p.s, joined, 'なぜ、まとめてかけても同じになるの？'),
      quiz: chooseVal('同じ数でまとめると、どれ？', `$${joined}$`, [
        [`$${side(`(${flat(flipped)})`)}$`, '残りの数は、項の符号といっしょに、かっこの中へ入れるよ'],
        !one && [`$${side(`(${sh.a.map((n, i) => w(n, !i)).join('×')})`)}$`, '項と項の間は たし算・ひき算だから、かっこの中も たし算・ひき算になるよ'],
        one && [`$${side(`(${flat(sh.a.filter((n) => !n.one))})`)}$`, `$${val(sh.m)}$ だけの項は、$1×${M}$。1 をわすれないようにしよう`],
        [`$${flat(sh.a)}${sh.m.v.n < 0 ? '' : '+'}${val(sh.m)}$`, `$${val(sh.m)}$ は、かけられている数。たすのではなく、かけるよ`],
      ]),
    });
    const S = sum(sh.a);
    const next = side(w(S, !sh.left));
    b.add(calc(next), {
      label: 'かっこの中を計算',
      goal: 'かっこの中を、1つの数にする',
      desc: `$${flat(sh.a)}=${val(S)}$`,
      why: why('なぜ、まとめるとらくになるの？', `かけ算が ${sh.a.length}回から、**1回だけ**になる。`, [
        { lines: [calc0(p.s), calc(next)], note: qnum(qabs(S.v)) % 10 === 0 ? 'しかも、切りのよい数のかけ算になった' : 'かけ算は、あと1回' },
      ]),
      quiz: chooseVal('かっこの中を計算すると、どれ？', `$${next}$`, [
        S.v.n !== 0 && [`$${side(w(minus(S), !sh.left))}$`, 'かっこの中の答えの符号を、もう一度見てみよう'],
        [`$${side(w(sum(flipped), !sh.left))}$`, '2つめの数の符号を、もう一度見てみよう'],
        [`$${side(w({ v: qadd(S.v, Q(S.v.n < 0 ? -10 : 10)), dec: S.dec }, !sh.left))}$`, 'くり上がり・くり下がりを、もう一度たしかめよう'],
      ]),
    });
    const { s } = rest(new Arith(b, tree(next), { quiz: true, pre: 'r' }));
    /* 別のやり方：1つずつかけてから、たす */
    const each = sh.a.map((n): N => ({ v: qmul(n.v, sh.m.v), dec: n.dec || sh.m.dec }));
    return b.done({ answer: `$${s}$`, check: `1つずつかけてからたしても、$${flat(each)}=${s}$ で、同じ答え！`, doneGoal: '1つの数になった！' });
  }
  /* swap */
  const { a, i, j } = sh;
  const others = a.filter((_, k) => k !== i && k !== j);
  const pr: N = { v: qmul(a[i].v, a[j].v), dec: false };
  start('かけると $10$ や $100$ や $1$ になる組が無いか、さがす');
  const chain = (ns: readonly N[]): string => ns.map((n, k) => w(n, !k)).join('×');
  const moved = [a[i], a[j], ...others];
  b.add(calc(chain(moved)), {
    label: 'かける順を変える',
    goal: 'らくな組み合わせを、先にかける',
    desc: `$${val(a[j])}$ を、$${val(a[i])}$ のとなりに動かす。符号もいっしょに動かす`,
    why: WHY_SWAP,
    quiz: chooseVal('先にかけるとらくになる組は、どれ？', `$${w(a[i], true)}×${w(a[j])}$`, [
      ...others.flatMap((o): [string, string][] => [
        [`$${w(a[i], true)}×${w(o)}$`, `計算できるけれど、答えが $${nMx(qmul(a[i].v, o.v), a[i].dec || o.dec)}$ で、切りのよい数にならないよ`],
        [`$${w(o, true)}×${w(a[j])}$`, `計算できるけれど、答えが $${nMx(qmul(a[j].v, o.v), a[j].dec || o.dec)}$ で、切りのよい数にならないよ`],
      ]),
    ]),
  });
  const next = chain([pr, ...others]);
  b.add(calc(next), {
    label: 'らくな組を計算',
    goal: '切りのよい数を作る',
    desc: `$${w(a[i], true)}×${w(a[j])}=${val(pr)}$`,
    why: why('なぜ、ここを先に計算するの？', `$${val({ ...pr, v: qabs(pr.v) })}$ をかける計算は、筆算をしなくてもできるから。`, [
      { lines: [calc0(chain(a)), calc(next)], note: '前から順にかけるより、ずっとらくな式になった' },
    ]),
    quiz: chooseVal('次の行は、どれ？', `$${next}$`, [
      [`$${chain([minus(pr), ...others])}$`, '負の数の個数を数えて、符号をたしかめよう'],
      [`$${chain([sum([a[i], a[j]]), ...others])}$`, 'たし算ではなく、かけ算をするよ'],
      [`$${chain([{ v: qmul(pr.v, Q(10)), dec: false }, ...others])}$`, '0 の個数を、もう一度たしかめよう'],
    ]),
  });
  const { s } = rest(new Arith(b, tree(next), { quiz: true, pre: 'r' }));
  let r = a[0].v;
  const mid = a.slice(1).map((n) => nMx((r = qmul(r, n.v)), a.some((x) => x.dec)));
  return b.done({ answer: `$${s}$`, check: `左から順にかけても、$${mid.join('$ → $')}$ となって、同じ答え！`, doneGoal: '1つの数になった！' });
}

/** 分配法則でかっこをはずして、答えまで。front は、かける数 m が前にあるか */
function spread(b: Builder, m: N, a: readonly N[], front: boolean, before: string): { r: string; v: string } {
  const one = (n: N): string => (front ? `${w(m)}×${w(n)}` : `${w(n)}×${w(m)}`);
  const line = (xs: readonly N[]): string => xs.map(one).join('+');
  const ex = line(a);
  const A = new Arith(b, tree(ex), { quiz: true });
  b.add(A.line(false), {
    label: '分配法則を使う',
    goal: 'かっこの外の数を、中のどの数にもかける',
    desc: a.map((n) => `$${val(n)}$`).join(' と ') + ` のそれぞれに、$${val(m)}$ をかける`,
    why: whyBun(before, ex, 'なぜ、分けてかけても同じになるの？'),
    quiz: chooseVal('分配法則を使うと、どれ？', `$${ex}$`, [
      [`$${one(a[0])}${a.slice(1).map((n) => (n.v.n < 0 ? '' : '+') + val(n)).join('')}$`, `うしろの数にも、$${val(m)}$ をかけるよ`],
      [`$${line(a.map((n, i) => (i ? minus(n) : n)))}$`, 'かっこの中の数は、符号といっしょに取り出すよ'],
      [`$${line(a.map((n, i) => (i ? n : minus(n))))}$`, 'はじめの数の符号が変わっているよ。そのまま取り出そう'],
    ]),
  });
  const { s } = rest(A);
  return { r: s, v: s };
}

/* ---- 逆数 ---- */
const flipS = (v: Rat): string => (v.n < 0 ? '-' : '') + `[${v.d}/${Math.abs(v.n)}]`;
export function solveInv(p: InvP): KitSolution {
  const b = steps();
  const { v, dec } = p.n;
  const r = qdiv(Q1, v);
  const frac = v.n < 0 ? `-[${Math.abs(v.n)}/${v.d}]` : `[${v.n}/${v.d}]`;
  const plainN = nMx(v, dec);
  const lines = (x: string): Line => eq('"もとの数"', x);
  const sg = v.n < 0 ? '負' : '正';
  b.start(lines(plainN), { label: 'もとの数', desc: `$${plainN}$ にかけると $1$ になる数を求める`, goal: 'かけて 1 になる数を求める' });
  if (dec || v.d === 1)
    b.add(lines(frac), {
      label: '分数の形にする',
      goal: '分母と分子がある形に書きなおす',
      desc: dec ? `小数を分数になおすと、$${plainN}=${frac}$` : `整数は、分母が $1$ の分数とみる`,
      why: why(dec ? 'なぜ、分数になおすの？' : '分母が 1 の分数って、なに？', dec ? '小数のままだと、入れかえる分母と分子が無いから。' : '$[6/1]$ は $6÷1$ のことで、$6$ と同じ数。', [
        { lines: [eq(plainN, frac)], note: '書き方が変わっただけで、数の大きさは同じ' },
      ]),
      quiz: chooseVal('分数の形にすると、どれ？', `$${frac}$`, [
        [`$${flipS(v)}$`, `$${plainN}$ と同じ大きさの分数にするよ。まだ入れかえないでね`],
        [`$${v.n < 0 ? frac.slice(1) : '-' + frac}$`, '分数になおしても、符号は変わらないよ'],
      ]),
    });
  b.add(eq('"逆数"', flipS(v)), {
    label: '分母と分子を入れかえる',
    goal: '分母と分子を入れかえる',
    desc: `$${frac}$ の分母と分子を入れかえて、$${flipS(v)}$。符号は $${v.n < 0 ? '-' : '+'}$ のまま`,
    why: why(
      '逆数の符号は、変わらないの？',
      `逆数は、**かけて 1 になる数**。$1$ は正の数だから、${sg}の数の逆数は${sg}の数。`,
      [{ lines: [ctr(`${v.n < 0 ? `(${frac})` : frac}×${v.n < 0 ? `(${flipS(v)})` : flipS(v)}=1`)], note: v.n < 0 ? '負の数が2個だから、答えは正の数' : '分母と分子が、ぜんぶ約分できる' }],
      '「逆」という字があるけれど、符号を反対にするのではないよ。',
    ),
    quiz: qeq(r, v)
      ? choose('逆数は、どれ？', `$${flipS(v)}$`, [[`$${flipS(qneg(v))}$`, 'かけて 1 になるように、符号も考えよう'], ['$0$', '0 をかけると、0 になってしまうよ']])
      : chooseVal('逆数は、どれ？', `$${flipS(v)}$`, [
          [`$${flipS(qneg(v))}$`, 'かけてみると −1 になるよ。逆数の符号は、もとの数と同じ'],
          [`$${nMx(qneg(v))}$`, '符号だけを変えた数だよ。かけて 1 になるかな？'],
        ]),
  });
  if (Math.abs(v.n) === 1)
    b.add(eq('"逆数"', nMx(r)), {
      label: '整数で書く',
      goal: '分母が 1 の分数を、整数にする',
      desc: `$${flipS(v)}=${nMx(r)}$`,
    });
  const par = (s: string): string => (s.startsWith('-') ? `(${s})` : s);
  return b.done({ answer: `$${nMx(r)}$`, check: `かけてみると、$${par(plainN)}×${par(nMx(r))}=1$。ちゃんと 1 になる！`, doneGoal: '逆数が求められた！' });
}

/* ---- 出題 ---- */
const inn = (n: number): string => (n < 0 ? `(${n})` : `${n}`);
export function makeInv(t: Tools): Vals {
  const r = t.rng();
  if (r < 0.35) return vals('inv', [`${t.nz(-12, 12)}`]);
  if (r < 0.5) return vals('inv', [t.pick(['-0.4', '-0.3', '0.6', '-1.5', '-0.25', '0.7'])]);
  return until(() => {
    const d = t.ri(2, 9),
      n = t.nz(-9, 9);
    const q = Q(n, d);
    return q.d === d && vals('inv', [nMx(q)]);
  });
}
export function makeBun(t: Tools): Vals {
  const r = t.rng();
  if (r < 0.34)
    return until(() => {
      const d1 = t.pick([2, 3, 4]),
        d2 = t.pick([3, 4, 5, 6]);
      const L = [12, 18, 20, 24, 30, 36].filter((k) => k % d1 === 0 && k % d2 === 0);
      const a = Q(t.nz(-d1 + 1, d1 - 1), d1),
        c = Q(t.ri(1, d2 - 1), d2);
      if (!L.length || a.d !== d1 || c.d !== d2 || d1 === d2) return null;
      const m = t.pick(L) * (t.chance(0.6) ? -1 : 1);
      const par = `(${nMx(a)}${t.pick(['+', '-'])}${nMx(c)})`;
      return vals('bun', [t.chance(0.6) ? `${inn(m)}×${par}` : `${par}×${inn(m)}`]);
    });
  if (r < 0.7)
    return until(() => {
      /* たすと 10・100 になる組で、同じ数をまとめる */
      const S = t.pick([10, 20, 30, 100, 100]);
      const a = t.ri(2, S + 30),
        c = S - a;
      if (!c || Math.abs(c) < 2 || a % 10 === 0) return null;
      const m = t.pick([-3, -6, -7, -8, -9, -12, -13, 7, 13, 18]);
      const op = c < 0 ? '-' : '+';
      const x = `${a}×${inn(m)}${op}${Math.abs(c)}×${inn(m)}`,
        y = `${inn(m)}×${a}${op}${inn(m)}×${Math.abs(c)}`;
      if (m > 0 && c > 0) return null;
      return vals('bun', [t.chance(0.6) ? x : y]);
    });
  if (r < 0.88) {
    const n = t.pick([99, 98, 101, 102, 97, 103, -99, -98]),
      m = n < 0 ? t.pick([7, 12, 15, 23]) : t.pick([-6, -8, -12, -15, -23, -35]);
    return vals('bun', [t.chance(0.6) ? `${inn(n)}×${inn(m)}` : `${inn(m)}×${inn(n)}`]);
  }
  const [x, y] = t.pick([
    [25, 4],
    [5, 2],
    [50, 2],
    [25, 8],
    [125, 8],
  ]);
  const k = t.pick([3, 7, 9, 13, 17]);
  const sg = t.pick([
    [1, -1, 1],
    [-1, 1, -1],
    [-1, -1, -1],
    [1, 1, -1],
  ]);
  const [p, q] = t.chance(0.5) ? [x, y] : [y, x];
  return vals('bun', [`${inn(p * sg[0])}×${inn(k * sg[1])}×${inn(q * sg[2])}`]);
}

export const KUFU: Kind[] = [
  {
    k: 'bun',
    name: 'くふうして計算',
    sub: '分配法則・かける順を変える',
    form: '{0} を、くふうして計算する',
    f: [{ name: '式', keys: ['frac', 'paren'], size: 'full' }],
    ex: [vals('bun', ['(-12)×([1/2]-[2/3])']), vals('bun', ['17×(-9)+3×(-9)']), vals('bun', ['99×(-12)']), vals('bun', ['25×(-7)×4'])],
    note: '分配法則を使う式、99 や 102 をかける式、25×4 が作れる式など',
  },
  {
    k: 'inv',
    name: '逆数',
    sub: 'かけて 1 になる数',
    form: '{0} の逆数を求める',
    f: [{ name: '数', keys: ['frac', 'paren'], ops: '-.', size: 'm' }],
    ex: [vals('inv', ['-[3/4]']), vals('inv', ['-6']), vals('inv', ['-0.4'])],
  },
];
