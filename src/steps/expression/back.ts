/* 逆に考える型：□ にあてはまる式（back）、まちがえた計算をなおす（miss）。画面には依存しない。
 *
 * どちらも「たした分をひけば、もとにもどる」だけで解ける。方程式は、まだ習っていないので使わない。
 * 図は、箱と矢印（flow.ts）。もどる矢印では、＋ と − が入れかわる。 */
import { Q, Q1, qadd, qmul } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { lookOf, plainMx, sameExpr, type Term } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { pickEnv } from '../../kit/fracexp.ts';
import { calc0, ctr, eq, lineMinWidth, lineWidth, type Line } from '../../kit/line.ts';
import { MAX_EM } from '../../kit/lint.ts';
import type { KitSolution, Why, WhyBlock } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { evalQ, varsOf, type E } from '../../math/ast.ts';
import { mWidth, mx } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { niceEnv, readExpr, substMx, valueLine } from './calc.ts';
import { Calc, type Result } from './engine.ts';
import { backFig, forkFig, type BackIn, type ForkIn } from './flow.ts';
import { bareMx, gfac, ndMx, negTm, prod, single, sumMx, sumOf, type NFac, type Nd, type Sum, type Tm } from './tree.ts';

const err = (m: string): UserError => new UserError(m);

export interface PBack {
  k: 'back' | 'miss';
  /** back：□ にした計算。miss：ほんとうにするはずだった計算 */
  op: 'add' | 'sub';
  P: E;
  R: E;
  sp: string;
  sr: string;
  vars: string[];
}
export function readBack(v: Vals, k: 'back' | 'miss', op: 'add' | 'sub', sp: string, sr: string): PBack {
  const names = k === 'back' ? ['□ の右の式', '答えの式'] : ['たす（ひく）式', 'まちがえた答え'];
  const P = readExpr(v.f[0], names[0], { num: true }),
    R = readExpr(v.f[1], names[1], { num: true });
  const vars = [...new Set([...varsOf(P), ...varsOf(R)])].sort();
  if (!vars.length) throw err('どちらの式にも、文字がありません。2x−3 のような、文字をふくむ式を入れてください');
  if (vars.length > 3) throw err('文字が多すぎます。合わせて3種類までにしてください');
  if (mWidth(mx(sp)) + mWidth(mx(sr)) > 17) throw err('式が長すぎます。項をへらしてください');
  return { k, op, P, R, sp, sr, vars };
}

/** 式を1つ、記号のうしろに置く形。項が1つだけなら、かっこは要らない（負の項には、かっこをつける） */
function put(s: Sum, sg: 1 | -1): Nd {
  const t = s.a.length === 1 && single(s.a[0]) ? s.a[0] : null;
  if (!t) return prod(sg, [gfac(s.a)]);
  if (t.c.n < 0) {
    const f: NFac = { k: 'n', id: t.id, o: '', c: t.c, m: t.m, par: true, ...(t.dec ? { dec: true } : {}), ...(t.over ? { over: true } : {}) };
    return prod(sg, [f]);
  }
  return sg > 0 ? { ...t } : negTm(t);
}
/** 画面の幅に入らない行なら、やさしく断る */
function fits(l: Line): Line {
  if (lineMinWidth(l) > MAX_EM) throw err('式が長すぎます。項をへらしてください');
  return l;
}
/** 「□＝…」の行。＝ をまん中に置く形（eq）だと、右の式が長いときに字がとても小さくなるので、左からつづけて書く。どの行も同じ所に ＝ が来る */
const box = (m: string): Line => calc0(`□=${m}`);
const mxOf = (n: Nd, first: boolean = false): string => ndMx(n, first, null);
const whyInverse = (op: 'add' | 'sub', p: string, r: string): Why =>
  op === 'add'
    ? why(
        'なぜ、ひけば、もとにもどるの？',
        `$□$ に $${p}$ をたしたら、$${r}$ になった。**たした分をひけば**、たす前の $□$ にもどる。`,
        [{ lines: [eq('□+3', '10'), eq('□', '10-3'), eq('□', '7')], note: '小さい数で考えてみよう。式でも、同じことがいえる' }],
        'ひくのは、$□$ の右の式**ぜんぶ**。だから、（ ）をつける。',
      )
    : why(
        'なぜ、たせば、もとにもどるの？',
        `$□$ から $${p}$ をひいたら、$${r}$ になった。**ひいた分をたせば**、ひく前の $□$ にもどる。`,
        [{ lines: [eq('□-3', '10'), eq('□', '10+3'), eq('□', '13')], note: '小さい数で考えてみよう。式でも、同じことがいえる' }],
        '$-$ があるからといって、また $-$ をしないように。もどるときは、逆の $+$。',
      );

export function solveBack(p: PBack): KitSolution {
  return p.k === 'miss' ? solveMiss(p) : solveBox(p);
}

/* ---- □ にあてはまる式 ---- */

function solveBox(p: PBack): KitSolution {
  const b = steps(),
    look = lookOf(p.vars),
    P = sumOf(p.P),
    R = sumOf(p.R);
  const sg = p.op === 'add' ? 1 : -1;
  const go = put(P, sg),
    back = put(P, -sg as 1 | -1),
    res = put(R, 1);
  const sP = sumMx(P, null),
    sR = sumMx(R, null);
  const F: BackIn = { op: mxOf(go), inv: mxOf(back), res: sR };
  b.start(fits(eq(`□${ndMx(go, false, look)}`, sumMx(R, look))), {
    label: '問題の式',
    goal: '□ にあてはまる式を求める',
    desc: `$□$ ${p.op === 'add' ? `に $${sP}$ をたしたら` : `から $${sP}$ をひいたら`}、$${sR}$ になった`,
    fig: backFig(F, 0),
  });
  const root: Sum = { a: [res, back] };
  const f = (a: Nd, c: Nd): string => `$${sumMx({ a: [a, c] }, null)}$`;
  b.group({
    label: '逆の計算にする',
    goal: 'もとの □ にもどるための計算を考える',
    desc: p.op === 'add' ? 'たした分を**ひけば**、もとの $□$ にもどる' : 'ひいた分を**たせば**、もとの $□$ にもどる',
    quiz: choose('$□$ を求める計算は、どれ？', f(res, back), [
      [f(res, go), p.op === 'add' ? 'たした式を、もう一度たしても、もとにはもどらないよ' : 'ひいた式を、もう一度ひいても、もとにはもどらないよ'],
      [f(put(P, 1), put(R, -1)), p.op === 'add' ? 'どちらから、どちらをひけばもどるかな？' : 'もどすときに、何をたせばいいかな？'],
      /* たすときは、（ ）が無くても値は同じなので、まちがいの選択肢にはしない */
      P.a.length > 1 && p.op === 'add' && [`$${sR}${bareMx(P, Q1, '-')}$`, '式は、ひとまとまり。（ ）をつけて計算しよう'],
    ], '行きと逆の計算をすれば、もどれるね', sameExpr),
  });
  b.step(fits(box(sumMx(root, look))), { desc: p.op === 'add' ? 'たした分を**ひけば**、もとの $□$ にもどる' : 'ひいた分を**たせば**、もとの $□$ にもどる', merge: {}, fig: backFig(F, 1), why: whyInverse(p.op, sP, sR) });
  const r = new Calc(b, root, { vars: p.vars, look, line: box }).run();
  const sol = b.done({ answer: r.mx === r.split ? `$□=${r.mx}$` : `$□=${r.mx}$\n（$${r.split}$ でもよい）`, check: backCheck(p, r, mxOf(go), sR), doneGoal: '□ にあてはまる式が見つかった！' });
  sol.S[sol.S.length - 1].fig = backFig(F, 1, r.mx);
  return sol;
}
/** □ に答えを入れ、文字にも数を入れて、＝ の左と右をくらべる文 */
function backCheck(p: PBack, r: Result, go: string, right: string): string {
  const env = niceEnv(p.vars, p.R);
  /* 答えが2つ以上の項のときは、（ ）をつけて □ に入れる。1つの分数のときは、線がひとまとまりにしている */
  const ans = r.ts.length > 1 && !/^\[[^[\]]*\]$/.test(r.mx) ? `(${r.mx})` : r.mx;
  if (!env) return `$□$ に答えを入れると、$${ans}${go}=${right}$ になる`;
  const v = nMx(env.v);
  return `$□$ に答えを入れて、${env.text} でくらべよう。\n${valueLine('左', substMx(ans + go, env.env), v)}\n${valueLine('右', substMx(right, env.env), v)}\nどちらも $${v}$ で、同じ！`;
}

/* ---- まちがえた計算を、なおす ---- */

function solveMiss(p: PBack): KitSolution {
  const b = steps(),
    look = lookOf(p.vars),
    P = sumOf(p.P),
    R = sumOf(p.R);
  const sg = p.op === 'add' ? 1 : -1;
  const wrong = put(P, -sg as 1 | -1),
    right = put(P, sg),
    res = put(R, 1);
  const sP = sumMx(P, null),
    sR = sumMx(R, null);
  const F: ForkIn = { bad: mxOf(wrong), good: mxOf(right), wrong: sR };
  /* 「P の2つ分」の書き方。計算を始めると P の中身が変わるので、ここで作っておく */
  const two = P.a.length > 1 ? `2(${sP})` : `2×${P.a[0].k === 't' && P.a[0].c.n < 0 ? `(${sP})` : sP}`;
  const did = p.op === 'add' ? 'ひいて' : 'たして',
    should = p.op === 'add' ? 'たす' : 'ひく';
  b.start(fits(eq(`□${ndMx(wrong, false, look)}`, sumMx(R, look))), {
    label: 'まちがえた計算を式にする',
    goal: 'ある式を □ として、したことを式に書く',
    desc: `ある式を $□$ とする。$${sP}$ を${did}しまい、$${sR}$ になった`,
    fig: forkFig(F, 0),
  });
  /* 1) ある式にもどる */
  const root: Sum = { a: [res, right] };
  const f = (a: Nd, c: Nd): string => `$${sumMx({ a: [a, c] }, null)}$`;
  b.group({
    label: 'ある式にもどる',
    goal: 'まず、もとの「ある式」を求める',
    desc: p.op === 'add' ? 'ひいてしまった分を**たせば**、ある式にもどる' : 'たしてしまった分を**ひけば**、ある式にもどる',
    quiz: choose('「ある式」を求める計算は、どれ？', f(res, right), [
      [f(res, wrong), `$${sP}$ を${did}しまったのだから、\n逆の計算でもどそう`],
      [f(put(P, 1), put(R, -1)), 'まちがえた答えから、もどることを考えよう'],
      P.a.length > 1 && p.op === 'sub' && [`$${sR}${bareMx(P, Q1, '-')}$`, '式は、ひとまとまり。（ ）をつけて計算しよう'],
    ], undefined, sameExpr),
  });
  b.step(fits(box(sumMx(root, look))), { desc: p.op === 'add' ? 'ひいてしまった分を**たせば**、ある式にもどる' : 'たしてしまった分を**ひけば**、ある式にもどる', merge: {}, fig: forkFig(F, 1), why: whyInverse(p.op === 'add' ? 'sub' : 'add', sP, sR) });
  const r1 = new Calc(b, root, { vars: p.vars, look, line: box }).run();
  /* いま出した行の番号（図の □ に、分かった式を入れるため、あとで使う） */
  const n1 = b.done({ answer: '' }).S.length - 1;
  const ts = r1.ts.filter((t) => t.c.n !== 0);

  /* 2) 正しい計算をする */
  const P2 = sumOf(p.P);
  const rest = put(P2, sg);
  const x1: Nd | null = ts.length ? put({ a: ts.map((t: Term): Tm => ({ ...t })) }, 1) : null;
  const root2: Sum = { a: x1 ? [x1, rest] : [rest] };
  const s1 = plainMx(ts);
  b.group({
    label: '正しい計算をする',
    goal: `ある式に、ほんとうにするはずだった計算をする`,
    desc: `ある式 $${ts.length ? s1 : '0'}$ ${p.op === 'add' ? 'に' : 'から'} $${sP}$ を${should}`,
    quiz: choose('正しい答えを求める計算は、どれ？', `$${sumMx(root2, null)}$`, [
      x1 && [f(x1, put(P2, -sg as 1 | -1)), `ほんとうは、$${sP}$ を${should}はずだったよ`],
      [f(put(R, 1), rest), 'まちがえた答えではなく、「ある式」から計算しなおそう'],
    ], undefined, sameExpr),
  });
  b.step(fits(calc0(sumMx(root2, look))), { desc: `ある式 $${ts.length ? s1 : '0'}$ ${p.op === 'add' ? 'に' : 'から'} $${sP}$ を${should}`, merge: {}, fig: forkFig(F, 2, { q: r1.mx }), why: whyAgain(p.op, sP) });
  const r2 = root2.a.length > 1 || !single(root2.a[0]) ? new Calc(b, root2, { vars: p.vars, look }).run() : { mx: sumMx(root2, null), split: sumMx(root2, null), ts: root2.a as Tm[] };
  /* べつの求め方：まちがえた答えと、正しい答えのちがいは、ひいた（たした）式の2つ分 */
  const v = pickEnv(p.vars, (e) => qadd(evalQ(p.R, e), qmul(Q(2 * sg), evalQ(p.P, e))));
  const chk = `${should}ところを${did}しまったので、正しい答えとのちがいは、$${sP}$ の2つ分。\n$${sR}${sg > 0 ? '+' : '-'}${two}=${r2.mx}$ となり、同じ！${v && substMx(r2.mx, v.env) !== r2.mx ? `\n（${v.text} なら、どちらも $${nMx(v.v)}$）` : ''}`;
  const sol = b.done({ answer: r2.mx === r2.split ? `$${r2.mx}$` : `$${r2.mx}$\n（$${r2.split}$ でもよい）`, check: chk, doneGoal: '正しい答えになおせた！' });
  sol.S[n1].fig = forkFig(F, 1, { q: r1.mx });
  sol.S[sol.S.length - 1].fig = forkFig(F, 2, { q: r1.mx, ans: r2.mx });
  return sol;
}
/** まちがい → もとの式 → 正しい計算。長いときは、たてにならべる */
function againLines(op: 'add' | 'sub', p: string): WhyBlock {
  const [bad, good] = op === 'add' ? ['-', '+'] : ['+', '-'];
  const one = ctr(`□${bad}(${p})"　→　"□"　→　"□${good}(${p})`);
  return lineWidth(one) <= 22 ? { lines: [one], note: 'まちがい → もとの式 → 正しい計算' } : { lines: [ctr(`□${bad}(${p})`), ctr('□'), ctr(`□${good}(${p})`)], note: '上から、まちがい・もとの式・正しい計算' };
}
const whyAgain = (op: 'add' | 'sub', p: string): Why =>
  why(
    'なぜ、ある式から計算しなおすの？',
    'まちがえた答えには、**まちがえた計算**がまざっている。いったん、もとの式にもどしてから、正しい計算をする。',
    [
      againLines(op, p),
      { text: op === 'add' ? 'たし忘れではなく、**ひいて**しまったので、1回たすだけでは、もとの式にもどるだけ。もう1回たして、正しい答えになる。' : 'ひき忘れではなく、**たして**しまったので、1回ひくだけでは、もとの式にもどるだけ。もう1回ひいて、正しい答えになる。' },
    ],
  );
