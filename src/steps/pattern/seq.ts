/* 数の列から、n 番目の式を見つける。
 *   同じだけ増える（減る）列 …… 「a の段」とくらべる → an＋b
 *   増え方が増える列 …………… 「n×n の列」（または 1＋2＋… の列）とくらべる → 残りは、同じだけ増える列
 *   同じ数をかけていく列・くり返す列も受ける。見つからない列は、わけを言って断る。 */
import { Q, qadd, qdiv, qeq, qint, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, why, type Builder, type Ng } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { at, boxAt as box, paper, PW } from '../../figure/chart.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { chooseVal, lin, listOf, steps, th, thT } from './base.ts';
import { NTH, solveRev } from './solve.ts';
import { pair, rows, whyPair } from './square.ts';
import { whyNm1, whyPut } from './whys.ts';

export type Rule =
  | { k: 'lin'; a: Rat; b: Rat }
  /** m×（n² か 1＋2＋…＋n）＋ an ＋ b */
  | { k: 'quad'; tri: boolean; m: number; a: Rat; b: Rat }
  | { k: 'geo'; c: Rat; r: number }
  | { k: 'rep'; p: number };
export interface SeqP {
  xs: Rat[];
  rule: Rule;
  /** 番号から数を求める（n）か、数から番号をさがす（T）か */
  n?: number;
  T?: Rat;
}
const D = (v: Rat | number): string => nMx(v, true);
const S = (v: Rat | number): string => sMx(v, true);
const diffs = (a: readonly Rat[]): Rat[] => a.slice(1).map((v, i) => qsub(v, a[i]));
const allEq = (a: readonly Rat[]): boolean => a.every((v) => qeq(v, a[0]));

/** きまりを見つける。見つからなければ、画面に出せる文で断る */
export function findRule(xs: readonly Rat[]): Rule {
  const d = diffs(xs);
  if (allEq(xs)) throw new UserError(`ずっと同じ数がならんでいるので、何番目でも ${D(xs[0]).replace(/-/g, '−')} です。変わっていく列を入れてください`);
  if (allEq(d)) return { k: 'lin', a: d[0], b: qsub(xs[0], d[0]) };
  for (let p = 2; p * 2 <= xs.length; p++) if (xs.every((v, i) => qeq(v, xs[i % p]))) return { k: 'rep', p };
  const e = diffs(d);
  if (allEq(e) && qint(e[0])) {
    const v = e[0].n;
    const tri = v % 2 !== 0;
    if (!tri || v > 0) {
      const m = tri ? v : v / 2;
      const base = (n: number): Rat => Q(tri ? (m * n * (n + 1)) / 2 : m * n * n);
      const r = xs.map((x, i) => qsub(x, base(i + 1)));
      const a = qsub(r[1], r[0]);
      return { k: 'quad', tri, m, a, b: qsub(r[0], a) };
    }
  }
  if (xs.every((v) => v.n !== 0)) {
    const r = qdiv(xs[1], xs[0]);
    if (qint(r) && r.n >= 2 && xs.slice(1).every((v, i) => qeq(v, qmul(xs[i], r)))) return { k: 'geo', c: xs[0], r: r.n };
  }
  if (xs.slice(2).every((v, i) => qeq(v, qadd(xs[i], xs[i + 1])))) throw new UserError('前の2つの数をたして、次の数になる列です。きまりはありますが、中学で習う n の式では表せません。ほかの列を入れてください');
  throw new UserError('この列のきまりは、見つけられませんでした。同じだけ増える列・増え方が同じだけ増える列・2倍・3倍となる列・くり返す列なら解けます。打ちまちがいがないかも、確かめてください');
}
export function valueAt(xs: readonly Rat[], r: Rule, n: number): Rat {
  if (r.k === 'lin') return qadd(qmul(r.a, Q(n)), r.b);
  if (r.k === 'quad') return qadd(Q(r.tri ? (r.m * n * (n + 1)) / 2 : r.m * n * n), qadd(qmul(r.a, Q(n)), r.b));
  if (r.k === 'geo') return qmul(r.c, Q(r.r ** (n - 1)));
  return xs[(n - 1) % r.p];
}
const baseMx = (r: { tri: boolean; m: number }, n = 'n'): string => (r.tri ? `[${r.m === 1 ? '' : r.m}${n}(${n}+1)/2]` : `${r.m === 1 ? '' : r.m === -1 ? '-' : r.m}${n}^2`);
/** n 番目の式 */
export function ruleMx(r: Rule): string {
  if (r.k === 'lin') return lin(r.a, r.b, 'n', true);
  if (r.k === 'quad') return baseMx(r) + (r.a.n ? coefMx(r.a, 'n', false, true) : '') + (r.b.n ? S(r.b) : '');
  if (r.k === 'geo') return qeq(r.c, Q(r.r)) ? `${r.r}^n` : qeq(r.c, Q(1)) ? `${r.r}^{n-1}` : `${D(r.c)}×${r.r}^{n-1}`;
  return '';
}

/** くり返す列を、何個までならべて見せるか。1回分が長いと、6個ではくり返しが見えないので、短い数のときは 10個まで出す */
export const wideOf = (xs: readonly Rat[]): number => Math.min(xs.length, xs.some((v) => D(v).length > 2) ? 6 : 10);

/* ---- 図 ---- */

interface SeqFig {
  /** となりどうしの差（1段め）と、差の差（2段め） */
  d?: string[];
  dd?: string[];
  /** くらべる列 */
  base?: { name: string; v: string[] };
  /** ちがい */
  gap?: string[];
  /** 数ごとの色わけ（くり返す列） */
  cyc?: number;
  alt?: string;
  /** さいごに書く「n 番目」の列。あるときは、はじめの3つだけにして、あいだを「…」にする */
  nth?: { n: string; v: string; base?: string; gap?: string };
  /** 1番目から n 番目までの、変わる回数（下に長いかっこで書く） */
  jump?: string;
}
export function seqFig(xs: readonly Rat[], o: SeqFig = {}): Scene {
  const m = o.nth ? 3 : Math.min(xs.length, o.cyc ? wideOf(xs) : 6);
  const X0 = 66,
    cw = o.nth ? 48 : (PW - X0 - 18) / m,
    nw = 78;
  const sz = (t: string): number => (t.length > 9 ? 12 : t.length > 7 ? 14 : 16);
  /* n番目の列があるときは、さいごの列だけ広くする（−3n＋53 のような式が入る） */
  const cx = (i: number): number => (o.nth && i > 2 ? (i === 3 ? X0 + 3 * cw + 16 : PW - 6 - nw / 2) : X0 + (i + 0.5) * cw);
  const els: El[] = [];
  const size = Math.max(...xs.slice(0, m).map((v) => D(v).length)) > 4 ? 13 : 16;
  els.push(txt('n0', at(28, 12), '番号', { size: 13, pen: 'g' }), txt('v0', at(28, 42), '数の列', { size: 13 }));
  for (let i = 0; i < m; i++) {
    const pen = o.cyc ? (['a', 'b', 'c', 'd', 'e'] as const)[(i % o.cyc) % 5] : undefined;
    els.push(txt(`n${i + 1}`, at(cx(i), 12), `${i + 1}`, { size: 13, pen: 'g' }));
    els.push(box(`b${i}`, cx(i) - cw / 2 + 2, 26, cw - 4, 32, { fill: pen ? 0.18 : 0.06, w: 1.3, ...(pen ? { pen } : {}) }));
    els.push(txt(`v${i + 1}`, at(cx(i), 42), D(xs[i]), { size, bold: true, ...(pen ? { pen } : {}) }));
  }
  els.push(txt('vd', at(o.nth ? cx(3) : PW - 8, 42), '"…"', { size: 15 }));
  if (o.nth)
    els.push(
      txt('nN', at(cx(4), 12), o.nth.n, { size: 14, pen: 'b', bold: true }),
      box('bN', cx(4) - nw / 2 + 2, 26, nw - 4, 32, { pen: 'b', fill: 0.14, w: 1.6 }),
      txt('vN', at(cx(4), 42), o.nth.v, { size: sz(o.nth.v), bold: true }),
    );
  let y = 62;
  const arcs = (id: string, v: string[], x: (i: number) => number, pen: 'b' | 'e'): void => {
    v.forEach((t, i) => {
      els.push(seg(`${id}l${i}`, at(x(i) + 5, y + 2), at((x(i) + x(i + 1)) / 2, y + 9), { pen, w: 1.4 }), seg(`${id}r${i}`, at((x(i) + x(i + 1)) / 2, y + 9), at(x(i + 1) - 5, y + 2), { pen, w: 1.4 }));
      els.push(txt(`${id}t${i}`, at((x(i) + x(i + 1)) / 2, y + 20), t, { size: 14, pen, bold: true }));
    });
    y += 32;
  };
  if (o.d) arcs('d', o.d.slice(0, m - 1), cx, 'b');
  if (o.dd) arcs('e', o.dd.slice(0, m - 2), (i) => cx(i) + cw / 2, 'e');
  if (o.jump) {
    y += 2;
    els.push(seg('jl', at(cx(0), y), at(cx(0), y + 8), { pen: 'b', w: 1.4 }), seg('jm', at(cx(0), y + 8), at(cx(4), y + 8), { pen: 'b', w: 1.4 }), seg('jr', at(cx(4), y + 8), at(cx(4), y), { pen: 'b', w: 1.4 }));
    els.push(txt('jt', at((cx(0) + cx(4)) / 2, y + 22), o.jump, { size: 14, pen: 'b', bold: true }));
    y += 36;
  }
  if (o.base) {
    y += 4;
    if (o.nth?.base)
      els.push(txt('w9', at(cx(3), y + 15), '"…"', { size: 15, pen: 'c' }), box('cN', cx(4) - nw / 2 + 2, y, nw - 4, 30, { pen: 'c', fill: 0.14, w: 1.3 }), txt('wN', at(cx(4), y + 15), o.nth.base, { size: sz(o.nth.base), pen: 'c', bold: true }));
    els.push(txt('w0', at(28, y + 15), o.base.name, { size: 13, pen: 'c' }));
    o.base.v.slice(0, m).forEach((t, i) => {
      els.push(box(`c${i}`, cx(i) - cw / 2 + 2, y, cw - 4, 30, { pen: 'c', fill: 0.14, w: 1.3 }), txt(`w${i + 1}`, at(cx(i), y + 15), t, { size: t.length > 4 ? 13 : 16, pen: 'c', bold: true }));
    });
    y += 36;
  }
  if (o.gap) {
    els.push(txt('g0', at(28, y + 10), 'ちがい', { size: 13, pen: 'a' }));
    o.gap.slice(0, m).forEach((t, i) => els.push(txt(`g${i + 1}`, at(cx(i), y + 10), t, { size: t.length > 4 ? 13 : 16, pen: 'a', bold: true })));
    if (o.nth?.gap) els.push(txt('gN', at(cx(4), y + 10), o.nth.gap, { size: sz(o.nth.gap), pen: 'a', bold: true }));
    y += 24;
  }
  /* 段がふえても図の高さが変わりすぎないように、はじめから少し余白をとる */
  return paper(els, Math.max(y, 100), o.alt ?? `数の列。${xs.slice(0, m).map((v) => D(v).replace(/-/g, '−')).join('、')}`);
}

/* ---- 解き方 ---- */

export const listMx = (xs: readonly Rat[], len = 6): string => listOf(xs.slice(0, len).map(D)) + ', "…"';

export function solveSeq(p: SeqP): KitSolution {
  const b = steps();
  const { xs, rule } = p;
  b.start([ctr(listMx(xs, rule.k === 'rep' ? wideOf(xs) : 6))], {
    label: '問題の列',
    desc: 'となりどうしの数が、どう変わっていくかを見よう',
    goal: p.n !== undefined ? `きまりを見つけて、${p.n}番目の数を求める` : `きまりを見つけて、${D(p.T!).replace(/-/g, '−')} が何番目かを求める`,
    fig: seqFig(xs),
  });
  if (rule.k === 'lin') return linear(b, p, rule);
  if (rule.k === 'quad') return quad(b, p, rule);
  if (rule.k === 'geo') return geo(b, p, rule);
  return repeat(b, p, rule.p);
}

const whyDiff = (xs: readonly Rat[]): Why =>
  why('はじめに、差を見るのは、なぜ？', '差を見ると、列の**増え方のきまり**が分かるから。毎回同じなら「同じ数×番号」、ちがうなら別のくらべ方をする。', [
    { fig: seqFig(xs, { d: diffs(xs).map(S) }) },
    { text: `次の数から前の数をひくと、差になる。$${D(xs[1])}-${pMx(xs[0], true)}=${D(qsub(xs[1], xs[0]))}$` },
  ], '1か所だけで決めないように。となりの差を、ぜんぶ調べよう。');

function linear(b: Builder, p: SeqP, r: { a: Rat; b: Rat }): KitSolution {
  const { xs } = p,
    { a, b: c } = r;
  const f = lin(a, c, 'n', true);
  const down = a.n < 0;
  const A = D(a),
    abs = D(down ? qneg(a) : a);
  const word = down ? `${abs}$ ずつ減る` : `${abs}$ ずつ増える`;
  const d = diffs(xs).map(S);
  b.add([ctr(listMx(xs)), ctr(`#b{${S(a)}}"ずつ"`)], {
    label: 'となりどうしの差を見る',
    goal: '何ずつ変わっているかを調べる',
    desc: `どこも #b{$${word}}`,
    fig: seqFig(xs, { d }),
    why: whyDiff(xs),
    quiz: choose('この列は、どう変わっている？', `$${word}`, [
      xs[0].n > 0 && [`$${D(xs[0])}$ ずつ${down ? '減る' : '増える'}`, 'それは1番目の数。となりどうしの差を計算しよう'],
      [`${down ? '減り' : '増え'}方が、だんだん大きくなる`, 'となりどうしの差を、ぜんぶ計算してくらべてみよう'],
      [`$${D(qadd(down ? qneg(a) : a, Q(1)))}$ ずつ${down ? '減る' : '増える'}`, '次の数から、前の数をひいてみよう'],
    ]),
  });
  /* a の段とくらべる */
  const mul = xs.map((_, i) => qmul(a, Q(i + 1)));
  const same = c.n === 0;
  const L = (i: number): Line => eq(th(i), `#b{${A}}×${i}${same ? '' : `#a{${S(c)}}`}`);
  const cN = D(c.n < 0 ? qneg(c) : c);
  b.group({
    label: `${A.replace(/-/g, '−')} の倍数とくらべる`,
    goal: `番号に ${A.replace(/-/g, '−')} をかけた数と、列の数をくらべる`,
    desc: same ? `番号に $${A}$ をかけた数と、ぴったり同じ` : `どの番号でも、$${A}×$（番号）より $${cN}$ だけ${c.n > 0 ? '大きい' : '小さい'}`,
    quiz: chooseVal(`1番目の $${D(xs[0])}$ を、$${A}×1$ を使って表すと？`, `$${A}×1${same ? '' : S(c)}$`, [
      !same && [`$${A}×1${S(qneg(c))}$`, `$${A}$ から $${D(xs[0])}$ にするには、たすのかな、ひくのかな`],
      !same && [`$${A}×1$`, `$${A}×1=${A}$。1番目の数と同じかな`],
      [`$${A}×1${S(xs[0])}$`, `計算すると、$${D(qadd(a, xs[0]))}$ になってしまうよ`],
      same && [`$${A}×1+1$`, '計算して、1番目の数と合うか確かめよう'],
    ]),
  });
  const bs = { name: `${A}×"番号"`, v: mul.map(D) };
  const gap = xs.map((x, i) => (same ? '0' : S(qsub(x, mul[i]))));
  const nf: NthFig = (n, v, bv) => seqFig(xs, { d, base: bs, gap, nth: { n, v, base: bv, gap: same ? '0' : S(c) } });
  b.step([L(1)], { label: `${A.replace(/-/g, '−')} に番号をかける`, desc: `$${A}×1=${A}$。1番目の $${D(xs[0])}$ ${same ? 'と同じ' : `は、それより $${cN}$ ${c.n > 0 ? '大きい' : '小さい'}`}`, fig: seqFig(xs, { d, base: bs }), fresh: true });
  b.step([L(1), L(2), L(3)], {
    label: 'ほかの番号も調べる',
    desc: same ? '2番目も3番目も、ぴったり同じ' : `2番目も3番目も、ちがいは $${S(c)}$`,
    fig: seqFig(xs, { d, base: bs, gap }),
    why: why(`${A.replace(/-/g, '−')} の倍数とくらべるのは、なぜ？`, `$${A}×$（番号）の列も、番号が1つ進むと $${A}$ だけ変わる。**変わり方が同じ**だから、ちがいはずっと同じになる。`, [
      { lines: [ctr(`${listOf(mul.slice(0, 4).map(D))}, "…"`), ctr(`${listOf(xs.slice(0, 4).map(D))}, "…"`)], note: `上が $${A}×$（番号）、下が問題の列。どちらも $${S(a)}$ ずつ変わる` },
      { text: same ? 'この列は、ちがいが $0$ だった。' : `1番目のちがいが $${S(c)}$ なら、何番目まで進んでも $${S(c)}$ のまま。` },
    ]),
  });
  b.add([eq('n番目', f)], {
    label: 'n番目の式にする',
    goal: '番号を n にして、式で表す',
    desc: `番号の所を $n$ にすると、$${f}$`,
    fresh: true,
    fig: nf('n', f, lin(a, 0, 'n', true)),
    quiz: chooseVal('$n$ 番目の数を表す式は？', `$${f}$`, [
      !same && [`$${lin(a, 0, 'n', true)}$`, `$n=1$ を入れると $${A}$。1番目の数と合うかな`],
      [`$${lin(a, xs[0], 'n', true)}$`, `$n=1$ を入れると $${D(qadd(a, xs[0]))}$。1番目の数と合うかな`],
      [`$n${S(a)}$`, `$${word}のは、$n$ の何倍かな`],
      !same && [`$${lin(a, qneg(c), 'n', true)}$`, `$n=1$ を入れて、1番目の数と合うか確かめよう`],
    ]),
    why: whyFirstCheck(xs, f, a, c),
  });
  b.group({
    label: '1番目からも考える',
    goal: '別の考え方でも、同じ式になるか確かめる',
    desc: `1番目の $${D(xs[0])}$ から、$${S(a)}$ を $(n-1)$ 回`,
    quiz: chooseVal(`1番目の $${D(xs[0])}$ から数えると、$n$ 番目までに $${S(a)}$ は何回？`, '$(n-1)$ 回', [
      ['$n$ 回', '1番目では、まだ1回も変わっていないよ'],
      ['$(n+1)$ 回', '2番目で1回、3番目で2回。番号より多いかな、少ないかな'],
    ]),
  });
  b.step([eq('n番目', `#c{${D(xs[0])}}${down ? '-' : '+'}#b{${abs}}(n-1)`)], { label: '1番目からたしていく', desc: `$n$ 番目までに、変わるのは $(n-1)$ 回`, fresh: true, fig: seqFig(xs, { d, nth: { n: 'n', v: '"?"' }, jump: `${S(a)}" が "(n-1)"回"` }), why: whyNm1(`#c{${D(xs[0])}}`, down ? `(${A})` : A) });
  b.step([eq('n番目', f)], { label: '計算して、くらべる', desc: `かっこをはずすと $${D(xs[0])}${down ? '-' : '+'}${abs === '1' ? '' : abs}n${down ? '+' : '-'}${abs}$。まとめると、さっきと同じ`, fig: nf('n', f, lin(a, 0, 'n', true)) });

  if (p.n !== undefined) {
    const v = put(b, p, f, nf, D(qmul(a, Q(p.n))));
    return b.done({
      answer: `$n$ 番目 $${f}$\n${thT(p.n)} $${D(v)}$`,
      check: p.n > 1 ? `1番目から $${S(a)}$ を $${p.n - 1}$ 回で、$${D(xs[0])}${S(qmul(a, Q(p.n - 1)))}=${D(v)}$。同じ！` : `列の1番目の $${D(xs[0])}$ と同じ！`,
      doneGoal: 'n番目の式ができた！',
    });
  }
  const T = p.T!;
  const q = qdiv(qsub(T, c), a);
  const nice = qint(a) && qint(c) && qint(T) && a.n > 0 && qnum(q) >= 1;
  if (nice) {
    const res = solveRev(b, { a: a.n, b: c.n, T: T.n, unit: '', baseT: `はじめの分の $${c.n}$ `, word: { ...NTH, whole: '列の数' } });
    if (res.n !== null) return foundAt(b, p, f, res.n);
    return notFound(b, `$${D(valueAt(xs, p.rule, res.lo))}$ の次は $${D(valueAt(xs, p.rule, res.lo + 1))}$ だから`, T);
  }
  /* 減っていく列・小数の列・1番目より前になるとき */
  const M = qsub(T, c);
  b.group({
    label: '式を立てて解く',
    goal: `n番目が ${D(T).replace(/-/g, '−')} になる n を求める`,
    desc: `$${f}=${D(T)}$ を解くと、$n=${nMx(q)}$`,
    quiz: chooseVal(`$${D(T)}$ になる番号を求める式は？`, `$${f}=${D(T)}$`, [
      !same && [`$${lin(a, 0, 'n', true)}=${D(T)}$`, `$n$ 番目の式は $${f}$ だったね`],
      [`$${lin(a, xs[0], 'n', true)}=${D(T)}$`, `$n$ 番目の式は $${f}$ だったね`],
    ]),
  });
  b.step([eq(f, D(T))], { label: '式を立てる', desc: `$n$ 番目は $${f}$。それが $${D(T)}$`, fresh: true });
  if (!same) b.step([eq(lin(a, 0, 'n', true), D(M))], { label: c.n > 0 ? `両辺から ${cN} をひく` : `両辺に ${cN} をたす`, desc: `$${D(T)}${S(qneg(c))}=${D(M)}$` });
  b.step([eq('n', nMx(q))], { label: `両辺を ${A.replace(/-/g, '−')} でわる`, desc: `$${D(M)}÷${pMx(a, true)}=${nMx(q)}$` });
  if (qint(q) && q.n >= 1) return foundAt(b, p, f, q.n);
  const [x0, x1] = [xs[0], xs[1]];
  return notFound(b, qint(q) ? `$n=${nMx(q)}$ は、1番目より前になってしまうから` : qnum(q) < 1 ? `1番目の $${D(x0)}$ より前の数だから` : `$${D(x0)}$、$${D(x1)}$、… と $${S(a)}$ ずつ変わる間を、通りこしてしまうから`, T);
}
function whyFirstCheck(xs: readonly Rat[], f: string, a: Rat, c: Rat): Why {
  const at1 = (i: number): Line => eq(th(i), `${D(a)}×${i}${c.n ? S(c) : ''}=${D(xs[i - 1])}`);
  return why('式が合っているか、どう確かめるの？', '$n$ に **$1$、$2$、$3$ を入れて**、もとの列と同じになるか見る。', [{ lines: [at1(1), at1(2), at1(3)], note: `$${f}$ に入れると、列の数と、ぜんぶ合う` }], '$n=1$ だけでなく、$n=2$ も確かめよう。2つ合えば、増え方も合っている。');
}
function foundAt(b: Builder, p: SeqP, f: string, n: number): KitSolution {
  const v = (k: number): string => D(valueAt(p.xs, p.rule, k));
  return b.done({
    answer: `${thT(n)}`,
    check: `${n > 1 ? `${thT(n - 1)}は $${v(n - 1)}$、` : ''}${thT(n)}は $${v(n)}$、${thT(n + 1)}は $${v(n + 1)}$。$n$ に $${n}$ を入れると、ちょうど $${D(p.T!)}$`,
    doneGoal: `${f ? '番号が求められた！' : ''}`,
  });
}
const notFound = (b: Builder, t: string, T: Rat): KitSolution =>
  b.done({ answer: `$${D(T)}$ は、この列に出てこない`, check: `${t}、$${D(T)}$ にはならない`, doneGoal: '出てこないことがわかった！' });

/** 「n 番目」の列をつけた図をかくもの（番号・数・くらべた列の数） */
type NthFig = (n: string, v: string, base: string) => Scene;
/** n に数を入れる */
function put(b: Builder, p: SeqP, f: string, nf?: NthFig, base = ''): Rat {
  const n = p.n!,
    r = p.rule,
    v = valueAt(p.xs, r, n);
  const ng: (Ng | null | false)[] = [];
  let l1 = '',
    l2 = '';
  if (r.k === 'lin') {
    l1 = `${D(r.a)}×#b{${n}}${r.b.n ? S(r.b) : ''}`;
    l2 = r.b.n ? `${D(qmul(r.a, Q(n)))}${S(r.b)}` : '';
    ng.push(r.b.n !== 0 && [`$${D(qmul(r.a, Q(n)))}$`, 'かけ算のあとに、まだ計算がのこっているよ']);
    ng.push([`$${D(valueAt(p.xs, r, n - 1))}$`, `$n$ に入れる数は、$${n}$ でよいかな`]);
    ng.push([`$${D(qadd(p.xs[0], qmul(r.a, Q(n))))}$`, `1番目の数に、$${n}$ 回たしていないかな。式の $n$ に入れて計算しよう`]);
  } else if (r.k === 'quad') {
    const rest = `${r.a.n ? `${S(r.a)}×#b{${n}}` : ''}${r.b.n ? S(r.b) : ''}`;
    const bv = r.tri ? (r.m * n * (n + 1)) / 2 : r.m * n * n;
    l1 = (r.tri ? `[${r.m === 1 ? '' : `${r.m}×`}#b{${n}}×${n + 1}/2]` : `${r.m === 1 ? '' : r.m === -1 ? '-' : `${r.m}×`}#b{${n}^2}`) + rest;
    l2 = r.a.n || r.b.n ? `${bv}${r.a.n ? S(qmul(r.a, Q(n))) : ''}${r.b.n ? S(r.b) : ''}` : '';
    ng.push([`$${D(qsub(v, Q(bv - (r.tri ? r.m * n * (n + 1) : r.m * 2 * n))))}$`, r.tri ? '$2$ でわるのを、わすれていないかな' : `$${n}^2$ は $${n}×${n}$。$${n}×2$ ではないよ`]);
    ng.push((r.a.n !== 0 || r.b.n !== 0) && [`$${bv}$`, 'まだ、のこりの計算があるよ']);
    ng.push([`$${D(valueAt(p.xs, r, n - 1))}$`, `$n$ に入れる数は、$${n}$ でよいかな`]);
  } else if (r.k === 'geo') {
    l1 = qeq(r.c, Q(r.r)) ? `${r.r}^{#b{${n}}}` : `${qeq(r.c, Q(1)) ? '' : `${D(r.c)}×`}${r.r}^{#b{${n}}-1}`;
    l2 = n > 1 && !qeq(r.c, Q(r.r)) ? `${qeq(r.c, Q(1)) ? '' : `${D(r.c)}×`}${r.r ** (n - 1)}` : '';
    ng.push([`$${D(qmul(v, Q(r.r)))}$`, 'かける回数を、もう一度数えよう']);
    ng.push([`$${D(qmul(r.c, Q(r.r * (n - 1))))}$`, `$${r.r}^{${n - 1}}$ は、$${r.r}$ を $${n - 1}$ 回かけた数だよ`]);
    ng.push([`$${D(qadd(v, Q(r.r)))}$`, 'たし算ではなく、かけ算で進む列だよ']);
  }
  ng.push([`$${D(qadd(v, Q(1)))}$`, 'もう一度、ていねいに計算しよう']);
  b.group({ label: `${n}番目を求める`, goal: `できた式の n に、${n} を入れる`, desc: `$${f}$ の $n$ に $${n}$ を入れると、$${D(v)}$`, quiz: chooseVal(`${thT(n)}の数は？`, `$${D(v)}$`, ng) });
  b.step([eq(th(n), l1)], { label: `n に ${n} を入れる`, desc: `$n$ の所に $${n}$ を入れる`, fresh: true, why: whyPut(f, n, '数', true), ...(nf ? { fig: nf(`${n}`, '"?"', '"?"') } : {}) });
  const how = r.k === 'lin' ? `$${D(r.a)}×${n}=${D(qmul(r.a, Q(n)))}$` : r.k === 'geo' ? `$${r.r}$ を $${n - 1}$ 回かけると、$${r.r ** (n - 1)}$` : r.k === 'quad' ? `はじめの部分は $${r.tri ? (r.m * n * (n + 1)) / 2 : r.m * n * n}$` : '';
  if (l2 && l2 !== D(v)) b.step([eq(th(n), l2)], { label: r.k === 'quad' ? '1つずつ計算する' : 'かけ算をする', desc: how, ...(nf ? { fig: nf(`${n}`, '"?"', base) } : {}) });
  b.step([eq(th(n), D(v))], { label: '答えを出す', desc: `${thT(n)}の数は $${D(v)}$`, ...(nf ? { fig: nf(`${n}`, D(v), base) } : {}) });
  return v;
}

/** 4、9、16 は (n+1)²、2、6、12 は n(n+1) とも書ける。本の答えがこの形のことが多いので、たしかめで知らせる */
function otherForm(xs: readonly Rat[], r: Extract<Rule, { k: 'quad' }>): string {
  if (r.tri || r.m !== 1 || !r.a.n || r.a.d !== 1 || r.b.d !== 1) return '';
  const a = r.a.n;
  const v = (k: number, f: (n: number) => string): string => [1, 2, 3].map((n) => `$${D(xs[n - 1])}=${f(n)}$`).join('、') + `、…と見て、$${k ? '(n' : 'n(n'}`;
  if (a % 2 === 0 && r.b.n === (a / 2) ** 2 && a > 0) return `\n${v(1, (n) => `${n + a / 2}^2`)}+${a / 2})^2$ と書いてもよい。`;
  if (!r.b.n && a > 0) return `\n${v(0, (n) => `${n}×${n + a}`)}+${a})$ と書いてもよい。`;
  return '';
}
function quad(b: Builder, p: SeqP, r: Extract<Rule, { k: 'quad' }>): KitSolution {
  const { xs } = p;
  const f = ruleMx(r);
  const d = diffs(xs),
    dd = diffs(d);
  const m = Math.min(xs.length, 6);
  const step = D(dd[0]);
  b.group({
    label: 'となりどうしの差を見る',
    goal: '何ずつ変わっているかを調べる',
    desc: `差は $${d.slice(0, m - 1).map(D).join('$、$')}$。その差が、また $${step}$ ずつ変わる`,
    quiz: choose('この列の、差の変わり方は？', `差が $${step}$ ずつ変わっていく`, [
      [`差は、いつも $${D(d[0])}$`, 'となりどうしの差を、ぜんぶ計算してみよう'],
      ['差に、きまりはない', '差をならべて、そのまた差も見てみよう'],
      [`数が $${D(d[0])}$ 倍になっていく`, '次の数から、前の数をひいてみよう'],
    ]),
  });
  b.step([ctr(listMx(xs)), ctr(listOf(d.slice(0, m - 1).map((v) => `#b{${S(v)}}`)))], { label: '差を調べる', desc: '差が毎回ちがうので、「同じ数×番号」とはくらべられない', fig: seqFig(xs, { d: d.map(S) }), why: whyDiff(xs) });
  b.step([ctr(listMx(xs)), ctr(`#e{${S(dd[0])}}"ずつ、差が変わる"`)], { label: '差の差を調べる', desc: `差をならべると、#e{$${step}$ ずつ}変わっている`, fig: seqFig(xs, { d: d.map(S), dd: dd.map(S) }) });
  const bv = xs.map((_, i) => (r.tri ? (r.m * (i + 1) * (i + 2)) / 2 : r.m * (i + 1) ** 2));
  const nm = r.tri ? (r.m === 1 ? '1+2+"…"' : `${r.m}(1+2+"…")`) : baseMx(r);
  const nmT = r.tri ? `$${r.m === 1 ? '' : `${r.m}×(`}1+2+3+…+n${r.m === 1 ? '' : ')'}$ の列`.replace('…', '"…"') : `$${baseMx(r)}$ の列`;
  const rest = xs.map((x, i) => qsub(x, Q(bv[i])));
  const none = r.a.n === 0 && r.b.n === 0;
  const bs = { name: nm, v: bv.map((v) => D(v)) };
  const nf: NthFig = (n, v, base) => {
        const g = n === 'n' ? (r.a.n ? lin(r.a, r.b, 'n', true) : S(r.b)) : S(qadd(qmul(r.a, Q(Number(n))), r.b));
        return seqFig(xs, { base: bs, ...(none ? {} : { gap: rest.map(S) }), nth: { n, v, base, ...(none ? {} : { gap: g }) } });
      };
  b.group({
    label: r.tri ? '1＋2＋3＋… とくらべる' : 'n×n の列とくらべる',
    goal: '差の変わり方が同じ、知っている列とくらべる',
    desc: none ? `${nmT}と、ぴったり同じ` : r.a.n === 0 ? `${nmT}との、ちがいは、いつも $${S(r.b)}$` : `${nmT}との、ちがいは $${rest.slice(0, m).map(D).join('$、$')}$`,
    quiz: choose('どの列とくらべると、きまりが見える？', `$${listOf(bv.slice(0, 4).map((v) => D(v)))}, "…"$（${r.tri ? '順にたした数' : r.m === 1 ? '同じ数を2回かけた数' : `同じ数を2回かけて、$${r.m}$ 倍した数`}）`, [
      [`$${listOf([1, 2, 3, 4].map((k) => D(qmul(d[0], Q(k)))))}, "…"$（$${D(d[0])}$ の倍数）`, '倍数の列は、差がいつも同じ。この列は、差が変わっていくね'],
      ['$10, 20, 30, 40, "…"$（$10$ の倍数）', '倍数の列は、差がいつも同じ。この列は、差が変わっていくね'],
    ]),
  });
  b.step([ctr(`${listOf(bv.slice(0, 5).map((v) => `#c{${D(v)}}`))}, "…"`)], {
    label: 'くらべる列をならべる',
    desc: r.tri ? `$1$、$1+2=3$、$1+2+3=6$ と、順にたした数${r.m === 1 ? '' : `の $${r.m}$ 倍`}。この列も、差が $${step}$ ずつ変わる` : `$1×1=1$、$2×2=4$、$3×3=9$、…${r.m === 1 ? '' : ` の $${r.m}$ 倍`}。この列も、差が $${step}$ ずつ変わる`,
    fig: seqFig(xs, { base: bs }),
    fresh: true,
    why: whyBase(r, bv),
  });
  b.step([ctr(none ? '"ちがいは "0' : `"ちがい "${listOf(rest.slice(0, 5).map((v) => `#a{${D(v)}}`))}`)], { label: 'ちがいを調べる', desc: none ? 'どの番号でも、ぴったり同じ数' : r.a.n === 0 ? `どの番号でも、ちがいは $${S(r.b)}$` : `ちがいは、$${D(r.a)}$ ずつ変わる、かんたんな列`.replace('、かんたんな列', '列'), fig: seqFig(xs, { base: bs, gap: rest.map((v) => (v.n ? S(v) : '0')) }), fresh: true });
  if (r.a.n !== 0) {
    const g = lin(r.a, r.b, 'n', true);
    b.add([eq('"ちがい"', `#a{${g}}`)], {
      label: 'ちがいを n の式にする',
      goal: 'のこった列の、n番目の式を作る',
      desc: `$${D(r.a)}$ ずつ変わる列なので、$${D(r.a)}×n$ とくらべて $${g}$`,
      fresh: true,
      quiz: chooseVal(`ちがいの列 $${listOf(rest.slice(0, 4).map(D))}, "…"$ の $n$ 番目は？`, `$${g}$`, [
        [`$${lin(r.a, rest[0], 'n', true)}$`, '$n=1$ を入れて、1番目のちがいと合うか確かめよう'],
        [`$n${S(r.a)}$`, `$${D(r.a)}$ ずつ変わるのは、$n$ の何倍かな`],
        [`$${lin(qadd(r.a, Q(1)), r.b, 'n', true)}$`, '$n=1$、$n=2$ を入れて確かめよう'],
        [`$${lin(r.a, qadd(r.b, Q(1)), 'n', true)}$`, '$n=1$ を入れて、1番目のちがいと合うか確かめよう'],
      ]),
      why: whyFirstCheck(rest, g, r.a, r.b),
    });
  }
  if (r.tri)
    b.add([eq('1+2+"… + "n', '#c{[n(n+1)/2]}')], {
      label: '1 から n までたす',
      goal: '順にたした数を、かけ算で求める式を作る',
      desc: '同じ階段を2つ合わせると、たて $n$、横 $(n+1)$ の長方形。階段は、その半分',
      fresh: true,
      fig: pair(5, 1, ['n', 'n+1']),
      ms: 1200,
      why: whyPair(),
      quiz: choose('$1+2+3$ は、3段の階段の形。同じ階段を2つ合わせて長方形にすると、大きさは？', 'たて $3$、横 $4$', [
        ['たて $3$、横 $3$', '階段の数は $6$、2つ分で $12$。かけ算で合うかな'],
        ['たて $3$、横 $6$', '逆さの階段は、すきまにぴったり入るよ。横は、いくつ広がるかな'],
      ]),
    });
  b.add([eq('n番目', none ? f : `#c{${baseMx(r)}}${r.a.n ? `#a{${coefMx(r.a, 'n', false, true)}}` : ''}${r.b.n ? `#a{${S(r.b)}}` : ''}`)], {
    label: 'n番目の式にする',
    goal: 'くらべた列に、ちがいをたす',
    desc: none ? (r.tri ? `くらべた列と同じなので、$${f}$` : `$n$ 番目は $${f}$`) : `#c{くらべた列}に、#a{ちがい}をたして、$${f}$`,
    fresh: true,
    ...(r.tri ? {} : { fig: nf('n', f, baseMx(r)) }),
    quiz: chooseVal('$n$ 番目の数を表す式は？', `$${f}$`, [
      !none && [`$${baseMx(r)}$`, '$n=1$ を入れて、1番目と合うか確かめよう。ちがいを、わすれていないかな'],
      !none && [`$${baseMx(r)}${r.a.n ? coefMx(qneg(r.a), 'n', false, true) : ''}${r.b.n ? S(qneg(r.b)) : ''}$`, '列の数は、くらべた列より大きいかな、小さいかな'],
      [`$${lin(r.tri ? 1 : 2 * r.m, qadd(xs[0], Q(r.tri ? -1 : -2 * r.m)), 'n', true)}$`, '$n=2$、$n=3$ も入れて確かめよう。差は、いつも同じではなかったね'],
      none && [r.tri ? '$n(n+1)$' : `$${r.m === 1 ? '' : r.m}n(n+1)$`, '$n=1$ を入れて、1番目と合うか確かめよう'],
    ]),
  });
  if (p.n !== undefined) {
    const v = put(b, p, f, nf, `${r.tri ? (r.m * p.n * (p.n + 1)) / 2 : r.m * p.n * p.n}`);
    return b.done({
      answer: `$n$ 番目 $${f}$\n${thT(p.n)} $${D(v)}$`,
      check: `できた式に $n=1$、$2$、$3$、$4$ を入れると、$${[1, 2, 3, 4].map((k) => D(valueAt(xs, r, k))).join('$、$')}$。もとの列と、ぜんぶ合う！${otherForm(xs, r)}`,
      doneGoal: 'n番目の式ができた！',
    });
  }
  return trial(b, p, f, (k) => (none && !r.tri && r.m === 1 ? `${k}×${k}=${k * k}` : `"n="${k}"  →  "${D(valueAt(xs, r, k))}`));
}
function whyBase(r: Extract<Rule, { k: 'quad' }>, bv: number[]): Why {
  return r.tri
    ? why('1＋2＋3＋… の列とくらべるのは？', 'たす数が $2$、$3$、$4$ と $1$ ずつ増えるので、**差が $1$ ずつ増える列**になるから。', [
        { fig: pair(4, 1, ['4', '5']), note: '$1+2+3+4$ は、階段の形。同じものを2つ合わせると $4×5$ の長方形なので、$4×5÷2=10$' },
        { lines: [eq('1+2+"… + "n', '[n(n+1)/2]')], note: '$n$ 番目まで順にたした数は、この式で求められる' },
      ])
    : why('n×n の列とくらべるのは、なぜ？', `$${bv.slice(0, 4).map((v) => D(v)).join('$、$')}$、… も、**差が同じだけ変わっていく列**だから。変わり方が同じなら、ちがいは単純になる。`, [
        { play: [rows('full', 1, null), rows('full', 2, null), rows('full', 3, null), rows('full', 4, null)], note: '正方形にならべた数は $1$、$4$、$9$、$16$。増える数は $3$、$5$、$7$ と、$2$ ずつ大きくなる', ms: 800 },
      ]);
}

/** 番号を順に入れて、T になる所をさがす */
function trial(b: Builder, p: SeqP, f: string, line: (k: number) => string): KitSolution {
  const T = qnum(p.T!),
    v = (k: number): number => qnum(valueAt(p.xs, p.rule, k));
  const T0 = D(p.T!);
  /* 増える一方になってから、はじめて T 以上になる番号 */
  const far = p.rule.k === 'geo' ? 20 : 3000,
    dir = v(far === 20 ? 5 : 400) >= v(1) ? 1 : -1;
  let hit = 0,
    k = 1;
  for (let i = 1; i <= far && !hit && Math.abs(v(i)) < 1e12; i++) if (v(i) === T) hit = i;
  while (k < far && dir * v(k) < dir * T) k++;
  if (!hit && k >= far) throw new UserError(`${T0.replace(/-/g, '−')} は、番号が大きくなりすぎます。もっと小さい数にしてください`);
  const end = hit || k;
  const list = (hit ? [end - 2, end - 1, end] : [end - 1, end]).filter((x) => x >= 1);
  b.group({
    label: '番号を入れてさがす',
    goal: `n に数を入れて、${T0.replace(/-/g, '−')} になる番号をさがす`,
    desc: hit ? `$n=${hit}$ のとき、ちょうど $${T0}$ になる` : list.length > 1 ? `$n=${end - 1}$ と $n=${end}$ の間で、$${T0}$ を通りこす` : `1番目が、もう $${D(p.xs[0])}$`,
    quiz: hit
      ? chooseVal(`$${T0}$ になるのは、何番目？`, `${thT(hit)}`, [
          [`${thT(hit + 1)}`, `$n$ に $${hit + 1}$ を入れて、確かめてみよう`],
          hit > 1 && [`${thT(hit - 1)}`, `$n$ に $${hit - 1}$ を入れて、確かめてみよう`],
          [`${thT(hit + 3)}`, `$n$ に $${hit + 3}$ を入れて、確かめてみよう`],
        ])
      : [{ q: `$${T0}$ は、この列に出てくる？`, ok: '出てこない', ng: [{ a: '出てくる', why: `$n=${list[0]}$ と、その次の番号を入れて、計算してみよう` }] }],
  });
  list.forEach((x, i) =>
    b.step(
      list.slice(0, i + 1).map((y) => ctr(line(y))),
      {
        label: `n に ${x} を入れる`,
        desc: x === hit ? `ちょうど $${T0}$ になった！` : `$${D(valueAt(p.xs, p.rule, x))}$。$${T0}$ ${v(x) < T ? 'より小さい' : 'より大きい'}`,
        ...(i === 0
          ? {
              fresh: true,
              why: why('どの番号から試せばいいの？', '**きりのよい番号**を入れて、大きすぎるか小さすぎるかを見る。そこから、せまくしていけばよい。', [
                { lines: [5, 10, 20].map((z) => ctr(`"n="${z}"  →  "${D(valueAt(p.xs, p.rule, z))}`)), note: `$${T0}$ が、どこに入るかを見よう` },
              ]),
            }
          : {}),
      },
    ),
  );
  if (hit) return foundAt(b, p, f, hit);
  return notFound(b, list.length > 1 ? `${thT(end - 1)}が $${D(valueAt(p.xs, p.rule, end - 1))}$、${thT(end)}が $${D(valueAt(p.xs, p.rule, end))}$ なので` : `1番目が $${D(p.xs[0])}$ で、そこから${dir > 0 ? '大きく' : '小さく'}なっていくので`, p.T!);
}

function geo(b: Builder, p: SeqP, r: Extract<Rule, { k: 'geo' }>): KitSolution {
  const { xs } = p,
    R = r.r,
    f = ruleMx(r),
    c = D(r.c);
  b.add([ctr(listMx(xs)), ctr(`"いつも "#b{×${R}}`)], {
    label: '何倍かを見る',
    goal: 'となりどうしの数を、くらべる',
    desc: `次の数は、いつも前の数の #b{$${R}$ 倍}`,
    fig: seqFig(xs, { d: xs.slice(1).map(() => `×${R}`) }),
    quiz: choose('この列は、どう変わっている？', `$${R}$ 倍になっていく`, [
      [`$${D(qsub(xs[1], xs[0]))}$ ずつ増える`, '2番目と3番目の差も、計算してみよう'],
      [`$${R + 1}$ 倍になっていく`, '次の数を、前の数でわってみよう'],
      ['差が同じだけ変わっていく', '差をならべて、そのまた差も見てみよう'],
    ]),
    why: why('差ではなく、何倍かを見るのは？', '差が**どんどん大きくなる**ときは、かけ算で進んでいることがある。次の数を前の数でわって、確かめよう。', [{ lines: xs.slice(1, 4).map((v, i) => ctr(`${D(v)}÷${pMx(xs[i], true)}=${R}`)) }]),
  });
  const L = (i: number): Line => eq(th(i), `${c}${`×#b{${R}}`.repeat(i - 1)}`);
  b.group({
    label: '番号を使って表す',
    goal: `${R} を何回かけたかを数える`,
    desc: `$n$ 番目は、$${c}$ に $${R}$ を $(n-1)$ 回かけた数`,
    quiz: choose(`4番目は、$${c}$ に $${R}$ を何回かけた数？`, '$3$ 回', [
      ['$4$ 回', '1番目では、まだ1回もかけていないよ'],
      ['$5$ 回', '2番目で1回、3番目で2回かけているよ'],
    ]),
  });
  b.step([L(1), L(2)], { label: '1番目・2番目', desc: `1番目は $${c}$。2番目で、はじめて $${R}$ をかける`, fresh: true });
  b.step([L(1), L(2), L(3)], { label: '3番目', desc: `3番目は、$${R}$ を $2$ 回かける。回数は、番号より $1$ 少ない`, why: whyGeo(c, R) });
  b.add([eq('n番目', f)], {
    label: 'n番目の式にする',
    goal: 'かけた回数を、右上の小さい数で表す',
    desc: qeq(r.c, Q(R)) ? `1番目の $${R}$ も合わせると、$${R}$ を $n$ 回かけている` : `$${R}$ を $(n-1)$ 回かけることを、$${R}^{n-1}$ と書く`,
    fresh: true,
    quiz: choose('$n$ 番目の数を表す式は？', `$${f}$`, [
      [`$${R}n$`, '$n=3$ を入れて、3番目と合うか確かめよう'],
      qeq(r.c, Q(R)) ? [`$${R}^{n-1}$`, '$n=1$ を入れて、1番目と合うか確かめよう'] : [`$${qeq(r.c, Q(1)) ? '' : `${c}×`}${R}^n$`, '$n=1$ を入れて、1番目と合うか確かめよう'],
      [`$n^${R}$`, `くり返しかけているのは、$${R}$ かな、$n$ かな`],
    ]),
    why: why('右上の小さい数は、何を表すの？', '**同じ数を何回かけたか**を表す。$2×2×2$ なら $2^3$。', [{ lines: [eq(`${R}^2`, `${R}×${R}=${R * R}`), eq(`${R}^3`, `${R}×${R}×${R}=${R ** 3}`)] }], `$${R}^3$ は $${R}×3$ ではないよ。`),
  });
  if (p.n !== undefined) {
    const v = put(b, p, f);
    return b.done({ answer: `$n$ 番目 $${f}$\n${thT(p.n)} $${D(v)}$`, check: `${p.n > 1 ? `1つ前の ${thT(p.n - 1)}は $${D(valueAt(xs, r, p.n - 1))}$。それを $${R}$ 倍すると $${D(v)}$ で、合う！` : `列の1番目の $${c}$ と同じ！`}`, doneGoal: 'n番目の式ができた！' });
  }
  return trial(b, p, f, (k) => `"n="${k}"  →  "${D(valueAt(xs, r, k))}`);
}
const whyGeo = (c: string, R: number): Why =>
  why('かける回数が、番号より 1 少ないのは？', '**1番目では、まだ1回もかけていない**から。2番目で1回、3番目で2回になる。', [
    { lines: [eq(th(1), c), eq(th(2), `${c}×#b{${R}}`), eq(th(3), `${c}×#b{${R}}×#b{${R}}`), eq(th(4), `${c}×#b{${R}}×#b{${R}}×#b{${R}}`)], note: '#b{橙}の個数を数えよう。$0$ 個、$1$ 個、$2$ 個、$3$ 個' },
  ]);

/** given：1回分の数が、問題に書いてあるとき（くり返しをさがす手はいらない） */
export function repeat(b: Builder, p: SeqP, k: number, given = false): KitSolution {
  const { xs } = p;
  const one = xs.slice(0, k).map(D).join('$、$');
  if (!given) b.add([ctr(listMx(xs, wideOf(xs))), ctr(`${k}"個で、くり返す"`)], {
    label: 'くり返しを見つける',
    goal: 'どこまでが、1回分のまとまりかを見る',
    desc: `$${one}$ の $${k}$ 個を、くり返している`,
    fig: seqFig(xs, { cyc: k }),
    quiz: choose('この列は、何個でくり返している？', `$${k}$ 個`, [
      [`$${k + 1}$ 個`, 'はじめの数が、次に出てくる所をさがそう'],
      k > 2 ? [`$${k - 1}$ 個`, '1回分の中に、同じならびが入っているか見てみよう'] : [`$${k + 2}$ 個`, 'もっと短いまとまりで、くり返していないかな'],
    ]),
    why: why('n の式にしないで、くり返しを見るのは？', '増えたり減ったりをくり返す列は、かけ算の式では表しにくい。**まとまりの何番目か**が分かれば、数が決まる。', [{ fig: seqFig(xs, { cyc: k }), note: `同じ色は、同じ数。$${k}$ 個ごとに、もとにもどる` }]),
  });
  if (p.n !== undefined) {
    const n = p.n,
      q = Math.floor(n / k),
      r = n % k,
      v = D(valueAt(xs, p.rule, n));
    const others = [...new Set(xs.slice(0, k).map(D))].filter((x) => x !== v);
    b.add([ctr(`${n}÷${k}=${q}${r ? `"あまり"#b{${r}}` : ''}`)], {
      label: `${k} でわる`,
      goal: `${n}番目までに、まとまりが何回入るかを調べる`,
      desc: r ? `まとまり $${q}$ 回分のあと、#b{$${r}$ 個}進んだ所` : `ちょうど $${q}$ 回分なので、まとまりの さいごの数`.replace('の さいご', 'のさいご'),
      fresh: true,
      quiz: choose(`${thT(n)}は、まとまりの中の何番目？`, r ? `まとまりの $${r}$ 番目` : `まとまりのさいご（$${k}$ 番目）`, [
        r > 0 && r !== k - 1 ? [`まとまりの $${r + 1}$ 番目`, 'あまりの数だけ、進んだ所だよ'] : null,
        r ? [`まとまりのさいご`, 'わり切れたときが、さいごになるよ'] : ['まとまりの $1$ 番目', 'わり切れるのは、まとまりが終わった所だよ'],
        r > 1 ? [`まとまりの $${r - 1}$ 番目`, 'あまりの数だけ、進んだ所だよ'] : r === 0 ? ['決められない', 'わり切れたときは、まとまりがちょうど終わった所だよ'] : null,
      ]),
      why: why('あまりで、場所が分かるのは、なぜ？', `$${k}$ 個進むごとに、はじめにもどるから。**まとまりを取りのぞいた、のこり（あまり）**だけを見ればよい。`, [
        { lines: [ctr(`${k}×${q}=${k * q}`)], note: `${thT(k * q)}までで、まとまりが $${q}$ 回分、ちょうど終わる` },
      ], 'わり切れたときは、まとまりのさいごの数になる。1番目ではないよ。'),
    });
    b.add([eq(th(n), v)], { label: '数を決める', goal: 'まとまりの中の場所から、数を読む', desc: `まとまりは $${one}$。その ${r ? `$${r}$ 番目` : 'さいご'}は $${v}$`, fresh: true, quiz: others.length ? choose(`${thT(n)}の数は？`, `$${v}$`, others.slice(0, 3).map((o): Ng => [`$${o}$`, 'まとまりの中の、何番目かを見直そう'])) : [] });
    return b.done({ answer: `${thT(n)} $${v}$`, check: r ? `${thT(k * q + 1)}から、まとまりがまた始まる。${thT(n)}は、そこから $${r}$ 個め` : `次の ${thT(n + 1)}が、まとまりのはじめ。だから ${thT(n)}は、まとまりのさいご`, doneGoal: 'くり返しから、数がわかった！' });
  }
  const T = p.T!;
  const pos = xs.slice(0, k).map((x, i) => (qeq(x, T) ? i + 1 : 0)).filter((x) => x);
  if (!pos.length) {
    b.add([ctr(`"まとまりは "${xs.slice(0, k).map(D).join(', ')}`)], { label: 'まとまりの中をさがす', goal: `${D(T).replace(/-/g, '−')} があるかを見る`, desc: `まとまりの中に $${D(T)}$ は無いので、何番目まで進んでも出てこない`, fresh: true });
    return notFound(b, `出てくるのは $${one}$ だけなので`, T);
  }
  const all = [0, 1, 2].flatMap((c) => pos.map((x) => x + c * k)).slice(0, 4);
  b.add([ctr(`${all.join(', ')}, "…"`)], { label: '出てくる番号をならべる', goal: `${D(T).replace(/-/g, '−')} が出てくる番号を、順に書く`, desc: `まとまりの $${pos.join('$ 番目と $')}$ 番目。そのあとは、$${k}$ ずつ大きい番号に出てくる`, fresh: true });
  return b.done({ answer: `$${all.join('$、$')}$、… 番目`, check: `$${k}$ でわったあまりが、${pos.map((x) => `$${x % k}$`).join('か')} になる番号に出てくる`, doneGoal: '出てくる番号がわかった！' });
}
