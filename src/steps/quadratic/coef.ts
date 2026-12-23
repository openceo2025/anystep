/* 係数を求める：2つの解から（ab）・1つの解から（one）・ほかの方程式の解から（two）。
 * 核になる見方は「解は、入れると等号が成り立つ数。だから、x のところに入れてよい」。 */
import { Q, qadd, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt, paper } from '../../figure/chart.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { LinEq } from '../../kit/algebra.ts';
import { ctr, eq } from '../../kit/line.ts';
import { Multi } from '../../kit/multi.ts';
import { answerMx, bMx, Quad, sameQuad, solFig, zeroFig, type QuadRoots } from '../../kit/quad.ts';
import { foldRoot, sameRoot } from '../../kit/roots.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { plain } from '../../math/m.ts';
import { coefMx, nMx, pMx } from '../../math/num.ts';
import { coefOf, pMxs, psub, toPoly, type Poly } from '../../math/poly.ts';
import { radd, rmul, rMx, rneg, rnum, rq, rsub, type Rad } from '../../math/radical.ts';
import { eqL, putIn, radIsRat, subst, treeOf, type P, type Side } from './core.ts';

type Of<K extends P['k']> = Extract<P, { k: K }>;

/* ---- 図：わかっていること → 求めること ---- */

interface Box {
  t: string;
  v: string;
  pen: Pen;
}
/** 3つの箱（1つの解・a の値・もう1つの解）を、矢印でつなぐ。まだ分からないものは ？ */
function flowFig(bs: readonly Box[], n: number): Scene {
  const els: El[] = [];
  const w = 92,
    gap = 24;
  bs.forEach((x, i) => {
    const X = 2 + i * (w + gap),
      on = i < n;
    els.push(boxAt(`fl-b${i}`, X, 22, w, 46, { pen: on ? x.pen : 'g', fill: on ? 0.16 : 0.04, w: on ? 2.2 : 1.2, dash: !on, enter: 'none' }));
    els.push(txt(`fl-t${i}`, at(X + w / 2, 10), x.t, { size: 12, pen: 'g', enter: 'none' }));
    els.push(txt(`fl-v${i}`, at(X + w / 2, 45), on ? x.v : '？', { size: x.v.length > 9 ? 14 : 18, pen: on ? x.pen : 'g', bold: on }));
    if (i) els.push(seg(`fl-a${i}`, at(X - gap + 3, 45), at(X - 3, 45), { ends: '>', w: 2, pen: i < n + 1 ? 'k' : 'g', enter: 'none' }));
  });
  return paper(els, 76, bs.map((x, i) => `${x.t}：${i < n ? plain(x.v) : 'まだ分からない'}`).join('、'));
}

/* ---- 2つの解から ---- */

export function solveAb(p: Of<'ab'>): KitSolution {
  const b = steps();
  const one = qeq(p.p, p.q);
  const rs: QuadRoots = one
    ? { kind: 'one', xs: [nMx(p.p)], nums: [p.p.n / p.p.d], p: p.p, c: Q(0), n: 1 }
    : (() => {
        const [lo, hi] = p.p.n * p.q.d < p.q.n * p.p.d ? [p.p, p.q] : [p.q, p.p];
        const m = qmul(qadd(lo, hi), Q(1, 2));
        return { kind: 'two', xs: [nMx(lo), nMx(hi)], nums: [lo.n / lo.d, hi.n / hi.d], p: m, c: qadd(hi, qneg(m)), n: 1 } as QuadRoots;
      })();
  const f = (r: Rat): string => (r.n === 0 ? 'x' : `x${r.n < 0 ? '+' : '-'}${nMx(r.n < 0 ? qneg(r) : r)}`);
  const pr = (r: Rat): string => (r.n === 0 ? 'x' : `(${f(r)})`);
  const prod = one ? `${pr(p.p)}^2` : p.q.n === 0 ? `${pr(p.q)}${pr(p.p)}` : `${pr(p.p)}${pr(p.q)}`;
  const bad = (x: Rat, y: Rat): string => (one ? `${pr(x)}^2` : y.n === 0 ? `${pr(y)}${pr(x)}` : `${pr(x)}${pr(y)}`);
  const ps = one ? [p.p] : [p.p, p.q];
  const fs = ps.map((r) => ({ f: f(r), x: r }));
  const A = qneg(qadd(p.p, p.q)),
    B = qmul(p.p, p.q);
  const std = pMxs(toPoly(treeOf(prod, 'x')));
  b.start(eq('x^2+ax+b', '0'), {
    label: '問題の式',
    goal: '2つの解から、a と b の値を求める',
    desc: one ? `解は $${nMx(p.p)}$ だけ。1つに重なっている` : `解は $${nMx(p.p)}$ と $${nMx(p.q)}$。解が分かっているので、**逆にたどる**`,
    fig: solFig(rs),
  });
  b.add(ctr(ps.map((r) => `${f(r)}=0`).join('"　または　"')), {
    label: '解から、もとの形へ',
    goal: '解を求めるときの1つ前の式に、もどす',
    desc: ps.map((r) => (r.n === 0 ? '$x=0$ は、そのまま' : `$x=${nMx(r)}$ だから $${f(r)}=0$`)).join('、'),
    fresh: true,
    fig: zeroFig(fs, 2),
    why: why(
      'なぜ、逆にたどれるの？',
      '因数分解で解いたとき、「$x-3=0$ だから $x=3$」とした。その**逆向き**をしている。',
      [{ lines: [ctr(`${f(p.p)}=0`), ctr(`x=${nMx(p.p)}`)], note: 'いつもは上から下。いまは、下から上へもどる' }],
      `$x=${nMx(p.p)}$ のとき 0 になる式をえらぶよ。${p.p.n ? `$x${p.p.n > 0 ? '+' : '-'}${nMx(p.p.n < 0 ? qneg(p.p) : p.p)}$ に入れると、0 にならない。` : ''}`,
    ),
    quiz: choose(`$x=${nMx(ps.find((r) => r.n !== 0) ?? p.p)}$ のとき 0 になる式は？`, `$${f(ps.find((r) => r.n !== 0) ?? p.p)}$`, [
      [`$${f(qneg(ps.find((r) => r.n !== 0) ?? Q(1)))}$`, '入れて計算してみよう。0 になるかな？'],
      [`$${coefMx(ps.find((r) => r.n !== 0) ?? Q(2), 'x')}$`, 'かけ算ではなく、ひいたり、たしたりして 0 にする形だよ'],
    ]),
  });
  b.add(eq(prod, '0'), {
    label: 'かけ算の形にする',
    goal: 'どちらかが 0 なら 0 になる式を作る',
    desc: one ? '同じかっこが重なっているので、2乗にする' : '2つの式をかけて $=0$ とすれば、どちらの解でも成り立つ',
    fig: zeroFig(fs, 0),
    why: why('かけるだけで、いいの？', `$${prod}=0$ の解は、ちょうど${one ? '' : '2つとも'}問題の解と同じ。しかも、展開したときの $x^2$ の係数が 1 になる。`, [{ fig: zeroFig(fs, 2), note: 'どちらの解を入れても、積は 0' }], '$x^2$ の係数が 1 でないときは、前にその数をかけるよ。'),
    quiz: choose('この解をもつ方程式は、どれ？', `$${prod}=0$`, [
      [`$${bad(qneg(p.p), qneg(p.q))}=0$`, '解の符号と、かっこの中の符号に気をつけよう'],
      !one && [`$${bad(p.p, qneg(p.q))}=0$`, '2つの解を、どちらも入れてたしかめよう'],
      !one && [`$${pr(p.p)}+${pr(p.q)}=0$`, 'たし算では、片方が 0 でも、全体は 0 にならないよ'],
    ], undefined, sameQuad),
  });
  /* 解が 0 だけのとき（x²＝0）は、もう展開した形になっている */
  if (/\(/.test(prod)) new Multi(b, prod, { fold: '左辺を展開する', goal: 'かっこをはずして、問題の式とくらべられる形にする', line: (m) => eq(m, '0') }).run();
  b.add([eq('x^2+#a{a}x+#b{b}', '0'), eq(`x^2${A.n === 0 ? '+#a{0}x' : A.n < 0 ? `#a{-${nMx(qneg(A))}}x` : `+#a{${nMx(A)}}x`}${B.n < 0 ? `#b{-${nMx(qneg(B))}}` : `+#b{${nMx(B)}}`}`, '0')], {
    label: '係数をくらべる',
    goal: '問題の式とならべて、a と b を読みとる',
    desc: `$x$ の係数が $a$、数の項が $b$。だから、$a=${nMx(A)}$、$b=${nMx(B)}$`,
    fresh: true,
    fig: solFig(rs),
    why: why(
      'くらべるだけで、いいの？',
      '同じ方程式を、2通りの書き方で書いただけ。だから、**同じ場所の数**は等しい。',
      [{ lines: [eq('x^2+#a{a}x+#b{b}', '0'), eq(std, '0')], note: '上下にならべて、同じ場所を見る' }],
      '符号もいっしょに読もう。$-3x$ なら、係数は $-3$。',
    ),
    quiz: choose('$a$ と $b$ の値は？', `$a=${nMx(A)}$、$b=${nMx(B)}$`, [
      A.n !== 0 && [`$a=${nMx(qneg(A))}$、$b=${nMx(B)}$`, `$x$ の係数の符号を、たしかめよう`],
      B.n !== 0 && [`$a=${nMx(A)}$、$b=${nMx(qneg(B))}$`, '数の項の符号を、たしかめよう'],
      !qeq(A, B) && [`$a=${nMx(B)}$、$b=${nMx(A)}$`, '$a$ は $x$ の係数、$b$ は数の項だよ'],
    ]),
  });
  const chk = ps.map((r) => `$x=${nMx(r)}$ で $${bMx(r)}^2+${pMx(A)}×${pMx(r)}+${pMx(B)}=${nMx(qadd(qadd(qmul(r, r), qmul(A, r)), B))}$`).join('、');
  return b.done({ answer: `$a=${nMx(A)}$、$b=${nMx(B)}$`, check: `$x^2+ax+b$ に入れてみると、${chk}。${one ? '' : 'どちらも '}0 になった！`, doneGoal: 'a と b が分かった！' });
}

/* ---- 1つの解から ---- */

const side2 = (P0: Poly): string => (P0.length ? pMxs(P0) : '0');
/** x に数を入れて、項を1つずつ計算した形（まとめる前）。x²＋ax＋2a に −1 → 1−a＋2a */
export function termwise(s: Side, x: Rat): string {
  const ts = s.e.k === '+' ? s.e.a : [{ s: 1, e: s.e }];
  const out = ts
    .map((t) => ({ s: t.s, p: putIn(toPoly(t.e), 'x', x) }))
    .filter((t) => t.p.length)
    .map((t) => {
      const m = pMxs(t.p);
      if (t.p.length > 1) return `${t.s < 0 ? '-' : '+'}(${m})`;
      const neg = m.startsWith('-');
      return `${neg !== t.s < 0 ? '-' : '+'}${neg ? m.slice(1) : m}`;
    })
    .join('');
  return out ? (out.startsWith('+') ? out.slice(1) : out) : '0';
}

/** L＝R（a をふくむ）の解の1つが r のとき、a ともう1つの解を求める手を足す */
function findA(b: Builder, L: Side, R: Side, r: Rad, fig: (n: number, a?: string, o?: string) => Scene): { a: Rat; other: string | null; q: Quad } {
  const PL = toPoly(L.e),
    PR = toPoly(R.e),
    D = psub(PL, PR);
  const rt = radIsRat(r),
    rs = rMx(r);
  /* a の係数と、数の部分に r を入れた値 */
  const pow = (n: number): Rad => (n === 0 ? rq(1) : n === 1 ? r : rmul(r, r));
  const at2 = (deg: 0 | 1): Rad => [0, 1, 2].reduce<Rad>((s, n) => radd(s, rmul(rq(D.filter((t) => (t.m.a ?? 0) === deg && (t.m.x ?? 0) === n).reduce((c, t) => qadd(c, t.c), Q(0))), pow(n))), []);
  const ka = radIsRat(at2(1)),
    k0 = radIsRat(at2(0));
  if (at2(1).length === 0) throw new UserError('この解を入れると、a が消えてしまいます。a の値が決まらないので、式か解を見直してください');
  if (!ka || !k0) throw new UserError('a の値に √ が残ってしまいます。式か解を見直してください');
  const a = Q(-k0.n * ka.d, k0.d * ka.n);
  /* けたの多い a をもとの式にもどすと、√ の中がとても大きな数になって、画面に入らない */
  if (a.d > 100 || Math.abs(a.n) > 5000) throw new UserError('この解だと、a のけた数が多くなって、途中の式が画面に入りません。解を、もう少しかんたんな数にしてください');
  const QL = putIn(PL, 'a', a),
    QR = putIn(PR, 'a', a);
  if (coefOf(psub(QL, QR), 'x', 2).n === 0) throw new UserError('a を求めると、x の2乗の項が消えてしまいます。式か解を見直してください');
  const sl = subst(L.e, 'x', rs),
    sr = subst(R.e, 'x', rs);
  b.group({
    label: '解を代入する',
    goal: `${plain(rs)} は解なので、x に入れて a だけの式にする`,
    desc: `$x=${rs}$ を入れると、等号が成り立つ`,
    quiz: choose('$a$ を求めるには、どうする？', `$x$ に $${rs}$ を入れる`, [
      [`$a$ に $${rs}$ を入れる`, `$${rs}$ は、$x$ の値だよ。$a$ の値ではないね`],
      ['このまま、因数分解する', '$a$ が分からないので、まだ因数分解はできないよ'],
      ['このまま、解の公式に入れる', '$a$ が残ってしまうよ。先に、分かっている解を使おう'],
    ]),
  });
  b.step(eq(sl, sr), {
    label: `x に ${plain(rs)} を入れる`,
    desc: '負の数や、項が2つある数は、かっこをつけて入れる',
    why: why(
      'なぜ、x に入れていいの？',
      `「$${rs}$ が解」とは、$x$ に $${rs}$ を入れると**等号が成り立つ**ということ。だから、入れた式はかならず正しい。`,
      [{ lines: [eqL(L, R), eq(sl, sr)], note: '$x$ が消えて、文字は $a$ だけになった' }],
      `$${rs}$ を $a$ のところに入れないように。`,
    ),
    fig: fig(1),
  });
  if (rt) {
    const l = side2(putIn(PL, 'x', rt)),
      rr = side2(putIn(PR, 'x', rt));
    /* まず項ごとに計算し（1−a＋2a）、それから同じ種類の項をまとめる（a＋1） */
    const ml = termwise(L, rt),
      mr = termwise(R, rt);
    const same = (x: string, y: string): boolean => plain(x) === plain(y);
    if (!same(`${ml}=${mr}`, `${sl}=${sr}`))
      b.step(eq(ml, mr), {
        label: '項ごとに計算する',
        desc: rt.n < 0 && /x\^2/.test(`${L.s}${R.s}`) ? `$${bMx(rt)}^2=${nMx(qmul(rt, rt))}$。負の数の2乗は、正の数になる` : '2乗とかけ算を、先に計算する',
        why: why('$a$ が残っていても、計算できるの？', '$a$ は、まだ分からない**数**。数のところだけ計算して、$a$ の項はそのまま残す。', [{ lines: [eq(sl, sr), eq(ml, mr)], note: '項の1つ1つを、べつべつに計算した' }], '項の前の符号まで、いっしょに計算しよう。'),
      });
    if (!same(`${ml}=${mr}`, `${l}=${rr}`)) b.step(eq(l, rr), { label: '項をまとめる', desc: '$a$ の項どうし、数どうしをまとめる' });
    new LinEq(l, rr, { v: 'a' }).solve(b, { fold: 'a の方程式を解く', goal: 'a の一次方程式とみて、a の値を求める' });
  } else {
    /* √ のある解：数の部分を先に計算する */
    const n = [2, 1, 0].flatMap((d) => D.filter((t) => (t.m.x ?? 0) === d && !t.m.a).map((t) => (d === 0 ? nMx(t.c) : `${Math.abs(t.c.n) === 1 && t.c.d === 1 ? (t.c.n < 0 ? '-' : '') : nMx(t.c)}${d === 2 || !(Math.abs(t.c.n) === 1 && t.c.d === 1 && t.c.n > 0) ? `(${rs})${d === 2 ? '^2' : ''}` : `(${rs})`}`)));
    const src = n.map((s, i) => (i && !s.startsWith('-') ? `+${s}` : s)).join('');
    const ak = coefMx(ka, 'a', false);
    foldRoot(b, src, { label: '√のある部分を計算する', goal: '√ の項が消えることを、たしかめる', line: (m) => eq(`${m}${ak}`, '0') });
    new LinEq(`${nMx(k0)}${ak}`, '0', { v: 'a' }).solve(b, { fold: 'a の方程式を解く', goal: 'a の一次方程式とみて、a の値を求める' });
  }
  const as = nMx(a);
  const tl = side2(QL),
    tr = side2(QR);
  const bl = side2(putIn(PL, 'a', qneg(a))),
    br = side2(putIn(PR, 'a', qneg(a)));
  b.add(eq(tl, tr), {
    label: 'a をもとの式にもどす',
    goal: 'もう1つの解を求めるために、方程式を完成させる',
    desc: `$a=${as}$ を入れると、文字が $x$ だけの二次方程式になる`,
    fresh: true,
    fig: fig(2, `a=${as}`),
    why: why('a が分かったら、終わり？', 'もう1つの解も、聞かれている。$a$ をもどして、**完成した方程式**を解こう。', [{ lines: [eqL(L, R), eq(tl, tr)], note: `$a$ のところに $${pMx(a)}$ が入った` }], '「$a$ の値」と「もう1つの解」の、両方を答えるよ。'),
    quiz: a.n ? choose('$a$ をもどすと、どれ？', `$${tl}=${tr}$`, [[`$${bl}=${br}$`, '$a$ の値の符号を、たしかめよう']], undefined, sameQuad) : [],
  });
  const q = new Quad(tl, tr);
  q.solve(b, { fold: true });
  const near = q.roots.nums.map((x) => Math.abs(x - rnum(r)) < 1e-9);
  const oi = near.findIndex((x) => !x);
  const other = q.roots.kind === 'two' ? q.roots.xs[oi] : null;
  b.add([], {
    label: other ? 'もう1つの解をえらぶ' : '解は1つだけ',
    goal: '2つの解のうち、はじめから分かっていないほうを答える',
    desc: other ? `解は $${q.roots.xs.join('$ と $')}$。$${rs}$ ではないほうが、もう1つの解` : `解は $${rs}$ だけ。2つの解が重なっているので、もう1つの解は無い`,
    fig: fig(3, `a=${as}`, other ? `x=${other}` : '無い'),
    why: why('もとの解も、出てくるのは、なぜ？', `$${rs}$ が解になるように $a$ を決めたので、かならず出てくる。出てこなかったら、**計算まちがい**の合図。`, [{ fig: solFig(q.roots), note: '方程式の解を、数直線で見たもの' }]),
    quiz: other
      ? choose('もう1つの解は？', `$x=${other}$`, [[`$x=${rs}$`, 'それは、はじめから分かっていた解だよ'], [`$x=${as}$`, `それは $a$ の値だよ`], [`$x=${rMx(rneg(q.roots.n === 1 ? rq(oi ? qadd(q.roots.p, q.roots.c) : qadd(q.roots.p, qneg(q.roots.c))) : rsub(rq(qmul(Q(2), q.roots.p)), r)))}$`, '符号を、もう一度たしかめよう']], undefined, (x, y) => sameRoot(x.replace(/\$|x=/g, ''), y.replace(/\$|x=/g, '')))
      : [],
  });
  return { a, other, q };
}
const fin = (a: Rat, other: string | null): string => `$a=${nMx(a)}$、${other ? `もう1つの解は $x=${other}$` : 'もう1つの解は無い（重なる）'}`;
/** 1つの解・a・もう1つの解の箱の図 */
const figOf =
  (rs: string, head: string) =>
  (n: number, a: string = 'a=？', o: string = 'x=？'): Scene =>
    flowFig(
      [
        { t: head, v: `x=${rs}`, pen: 'a' },
        { t: 'aの値', v: a, pen: 'b' },
        { t: 'もう1つの解', v: o, pen: 'c' },
      ],
      n,
    );

export function solveOne(p: Of<'one'>): KitSolution {
  const b = steps(),
    rs = rMx(p.r),
    fig = figOf(rs, '1つの解');
  b.start(eqL(p.L, p.R), {
    label: '問題の式',
    goal: 'a の値と、もう1つの解を求める',
    desc: `分かっているのは、$x=${rs}$ が解だということ。ここから、順にたどる`,
    fig: fig(1),
  });
  const { a, other, q } = findA(b, p.L, p.R, p.r, fig);
  return b.done({ answer: fin(a, other), check: `$a=${nMx(a)}$ のとき、方程式の解は ${answerMx(q.roots)}。$${rs}$ が、ちゃんと入っている！`, doneGoal: '両方とも求められた！' });
}

export function solveTwo(p: Of<'two'>): KitSolution {
  const b = steps();
  const q1 = new Quad(p.L1.e, p.R1.e);
  const r = q1.roots,
    i = p.big ? 1 : 0,
    x0 = qadd(r.p, p.big ? r.c : qneg(r.c)),
    rs = nMx(x0);
  const fig = figOf(rs, '①の解');
  b.start([eq(p.L1.s, p.R1.s, '=', { tag: '①' }), eq(p.L.s, p.R.s, '=', { tag: '②' })], {
    label: '問題の式',
    goal: 'a の値と、②のもう1つの解を求める',
    desc: '①には $a$ が無いので、すぐに解ける。まず①から始める',
    fig: fig(0),
  });
  b.add(q1.line(), {
    label: '①から始める',
    goal: '分からない文字が1つだけの式を、先に解く',
    desc: '②には $x$ と $a$ の2つの文字がある。①は $x$ だけ',
    fresh: true,
    why: why('なぜ、①が先なの？', '文字が2つある式は、1つだけでは決まらない。文字が1つの①なら、解が求められる。', [{ lines: [ctr(`①：${p.L1.s}=${p.R1.s}`), ctr(`②：${p.L.s}=${p.R.s}`)] }]),
    quiz: choose('どこから、手をつける？', '①を解く', [['②を解く', '②には、分からない文字が2つあるよ'], ['①と②を、たてにひく', '$x^2$ や $a$ が残って、うまくいかないよ']]),
  });
  q1.solve(b, { fold: '①を解く', goal: '①の2つの解を求める' });
  b.add(ctr(`x=${rs}`), {
    label: `${p.big ? '大きい' : '小さい'}ほうをえらぶ`,
    goal: '②の解でもあるほうを決める',
    desc: `$${r.xs[0]}$ と $${r.xs[1]}$ のうち、${p.big ? '大きい' : '小さい'}ほうは $${rs}$`,
    fresh: true,
    fig: fig(1),
    why: why('どちらが大きいか、まよったら？', '数直線で、**右にあるほうが大きい**。負の数どうしは、とくに気をつけよう。', [{ fig: solFig(r) }]),
    quiz: choose(`${p.big ? '大きい' : '小さい'}ほうの解は？`, `$x=${rs}$`, [[`$x=${r.xs[1 - i]}$`, '数直線で、右にあるほうが大きい数だよ']]),
  });
  const { a, other, q } = findA(b, p.L, p.R, rq(x0), fig);
  return b.done({ answer: fin(a, other), check: `$a=${nMx(a)}$ のとき、②の解は ${answerMx(q.roots)}。①の${p.big ? '大きい' : '小さい'}ほうの解 $${rs}$ が入っている！`, doneGoal: '②の解まで、たどりついた！' });
}
