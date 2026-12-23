/* 箱ひげ図STEP の解説（4）：箱ひげ図から言えること・言えないこと。
 *
 * 「正しい・正しくない・この図からはわからない」は、感じで決めない。
 * 同じ箱ひげ図になるデータを、いちばん小さいほうによせたもの・大きいほうによせたもの（lean）を実際に作って、
 * どちらでも成り立てば「正しい」、どちらでも成り立たなければ「正しくない」、分かれれば「わからない」とする。 */
import { Q, qadd, qdiv, qeq, qsub, type Rat } from '../../core/rational.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, why, type Builder, type Ng } from '../../kit/build.ts';
import { ctr, eq, say, type Line } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { linkFig, plot, posFig, wd, type Look } from './figs.ts';
import { judgeOf, meanBand, meanSpan, type PClaim, type PConcl, type PJudge, type PLeast, type PWord, type Verdict } from './model.ts';
import { chooseVal2 } from './quart.ts';
import { tend, twoFig, whoOf } from './s-read.ts';
import { cmpQ, cut, dataOf, fiveAlt, iqrOf, lean, N5, NAME5, one, posT, posT2, rangeOf, subMx, sure, T, U, V, X, type Ctx, type Dir, type Five } from './stat.ts';

export const VT: Record<Verdict, string> = { y: '正しい', n: '正しくない', u: 'この図からはわからない' };
const vQuiz = (q: string, v: Verdict, hint: Partial<Record<Verdict, string>>): Quiz => ({ q, ok: VT[v], ng: (['y', 'n', 'u'] as const).filter((x) => x !== v).map((x) => ({ a: VT[x], why: hint[x] ?? '図からかならず言えることと、言えないことを、分けて考えよう' })) });
const dirT = (d: Dir): string => (d === 'ge' ? '以上' : '以下');
const cntT = (c: Ctx): string => (c.c === '人' ? '人数' : c.c === '日' ? '日数' : '個数');
/** 数えるものの、1つ分の言い方 */
const oneT = (c: Ctx): string => (c.c === '人' ? '1人ずつの値' : '1つずつの値');

function startFig(f: Five): Scene {
  return plot(f, { show: [0, 1, 2, 3, 4], alt: `箱ひげ図。${fiveAlt(f)}` });
}

/* ---- 少なくとも何人・○人以上いる？ ---- */

/** 四分位数の場所を調べて、「少なくとも何人」を数えるまで */
function countSure(b: Builder, p: PLeast | PJudge): { k: number; j: number } {
  const { n, f, v, dir, c } = p,
    P = cut(n).pos,
    s = sure(n, f, v, dir),
    ge = dir === 'ge',
    w = whoOf(c),
    exact = qeq(f[s.j], v),
    alt = `箱ひげ図と、${n}${c.c}を小さい順にならべた列。`;
  const cutAt = { v: V(v), t: T(v) };
  const inR = (r: number): boolean => (ge ? r >= P[s.j].b : r <= P[s.j].a);
  const look = (r: number): Look => (inR(r) ? { pen: 'c' } : { o: 0.35 });
  b.add([1, 2, 3].map((k) => say(`${N5(k)}：${posT2(P[k])}`)), {
    label: `${c.c === '人' ? '人' : 'データ'}の列とつなぐ`,
    goal: `$${n}$${c.c}を小さい順にならべて、四分位数の場所を調べる`,
    desc: `下の列は、$${n}$${c.c}を小さい順にならべたもの。四分位数の場所で、4つに分かれている`,
    fig: linkFig(f, { n, c: c.c, below: 'count', alt }),
    why: why('なぜ、列にならべて考えるの？', `箱ひげ図には、${cntT(c)}が書いていない。四分位数が **何番目か** を調べると、${cntT(c)}がわかる。`, [{ play: [posFig(n, 1, [2], `${n}${c.c}の列の真ん中`, c.c), posFig(n, 3, [2, 1, 3], `${n}${c.c}の列を4つに分けた図`, c.c)] }, { text: `$${n}$${c.c}なら、中央値は ${posT2(P[2])}。` }]),
    quiz: chooseVal2(`$${n}$${c.c}のとき、${NAME5[ge ? 3 : 1]}は何番目？`, posT2(P[ge ? 3 : 1]), [
      [one(P[ge ? 3 : 1]) ? `$${P[ge ? 3 : 1].a}$番目と $${P[ge ? 3 : 1].a + 1}$番目の平均` : `$${P[ge ? 3 : 1].a}$番目`, `${ge ? '後半' : '前半'}の${cntT(c)}は、奇数か偶数かを確かめよう`],
      [posT2(P[2]), 'それは中央値の場所だよ'],
      [posT2(P[ge ? 1 : 3]), '小さいほうから数えて、前半か後半かを確かめよう'],
    ]),
  });
  b.add(say(`$${T(v)}$ ${exact ? 'は' : `より${ge ? '大きい' : '小さい'}、いちばん近い値は`}、${N5(s.j)}${exact ? '' : ` $${T(f[s.j])}$`}`), {
    label: '基準の値をさがす',
    goal: `$${T(v)}$ が、図のどこにあるかを見つける`,
    desc: exact ? `${U(v, c)} は、ちょうど${N5(s.j)}の所` : `${U(v, c)} は、線と線の間にある。かならず言えることは、${ge ? '右' : '左'}どなりの${N5(s.j)} $${T(f[s.j])}$ を使って考える`,
    fig: linkFig(f, { n, c: c.c, below: 'count', cutAt, alt: `${alt}${X(v)} の所に点線` }),
    why: exact
      ? why('なぜ、四分位数と同じ値だと考えやすいの？', '四分位数の場所は、何番目かがわかっている。だから、そこから数えられる。', [{ fig: linkFig(f, { n, c: c.c, below: 'none', cutAt, alt }) }, { text: `${U(v, c)} は、${NAME5[s.j]}。小さいほうから ${posT2(P[s.j])}。` }])
      : why('線と線の間は、どう考えるの？', `間の${cntT(c)}は、図からはわからない。**かならず言える所** まで、線をずらして考える。`, [{ text: `${U(f[s.j], c)} ${dirT(dir)}なら、かならず ${U(v, c)} ${dirT(dir)}でもある。だから、${U(f[s.j], c)} ${dirT(dir)}の${cntT(c)}を数えればよい。` }, { fig: linkFig(f, { n, c: c.c, below: 'none', cutAt, alt }) }]),
  });
  const from = ge ? P[s.j].b : 1,
    to = ge ? n : P[s.j].a;
  const line = s.j === 0 && ge ? ctr(`"ぜんぶで"${n}`) : s.j === 4 && !ge ? ctr(`"ぜんぶで"${n}`) : from === to ? say(`$${from}$番目の $1$${c.c}`) : ctr(ge ? `${n}-${from}+1=${s.k}` : `${to}`);
  const pair = !one(P[s.j]);
  b.add(line, {
    label: `かならずいる${cntT(c)}を数える`,
    goal: `かならず $${T(v)}$ ${dirT(dir)}だと言える${w === '人' ? '人' : 'データ'}を数える`,
    desc: `${from === to ? `$${from}$番目は` : `$${from}$番目から $${to}$番目までは`}、かならず ${U(f[s.j], c)} ${dirT(dir)}。だから、少なくとも $${s.k}$${c.c}`,
    fig: linkFig(f, { n, c: c.c, below: 'none', cutAt, look, foot: `${wd('少なくとも')}${s.k}${wd(c.c)}`, alt: `${alt}${from}番目から${to}番目までに色がついている` }),
    why: why(
      pair ? `$${ge ? P[s.j].a : P[s.j].b}$番目は、なぜ数えないの？` : 'なぜ「少なくとも」と言うの？',
      pair ? '四分位数が2つの値の平均のとき、2つの値は、四分位数をはさんで **両がわ** にあるかもしれないから。' : `ほかの${w === '人' ? '人' : 'データ'}も、同じ値かもしれない。図からかならず言えるのは、ここまで。`,
      [
        { fig: linkFig(f, { n, c: c.c, below: 'none', cutAt, look, alt }) },
        { text: pair ? `${NAME5[s.j]} $${T(f[s.j])}$ は、$${P[s.j].a}$番目と $${P[s.j].b}$番目の平均。$${P[s.j].a}$番目は $${T(f[s.j])}$ 以下、$${P[s.j].b}$番目は $${T(f[s.j])}$ 以上、とまではわかる。${ge ? `だから、かならず $${T(f[s.j])}$ 以上なのは $${P[s.j].b}$番目から` : `だから、かならず $${T(f[s.j])}$ 以下なのは $${P[s.j].a}$番目まで`}。` : `$${from}$番目から $${to}$番目まで、$${s.k}$${c.c}。${from === to ? '' : ge ? 'はしの番号も数えるので、ひいてから $1$ をたす。' : ''}` },
      ],
    ),
    quiz: chooseVal(`かならず $${T(v)}$ ${dirT(dir)}と言えるのは、何${c.c}？`, `$${s.k}$`, [
      [`$${n - s.k}$`, '「以上」と「以下」を、もう1回確かめよう'],
      pair && s.k < n && [`$${s.k + 1}$`, '平均する2つの値は、四分位数の両がわにあるかもしれないよ'],
      !pair && s.k > 1 && [`$${s.k - 1}$`, 'はしの番号も、数に入れよう'],
      [`$${Math.round(n / 2)}$`, '図の中で、色のつく部分がいくつ分かを見よう'],
      [`$${Math.round(n / 4)}$`, '図の中で、色のつく部分がいくつ分かを見よう'],
    ]),
  });
  return s;
}
export function solveLeast(p: PLeast): KitSolution {
  const b = steps(),
    { n, f, v, dir, c } = p,
    w = whoOf(c);
  b.start(say(`${U(v, c)} ${dirT(dir)}の${w}は、少なくとも何${c.c}？`), { label: '問題の図', desc: `$${n}$${c.c}分のデータの箱ひげ図。図からかならず言える${cntT(c)}を考える`, goal: `「少なくとも何${c.c}」と言えるかを求める`, fig: startFig(f) });
  const s = countSure(b, p);
  const back = sure(n, f, v, dir === 'ge' ? 'le' : 'ge', true).k;
  return b.done({
    answer: `少なくとも $${s.k}$${c.c}`,
    check: `反対がわからも見る。かならず ${U(v, c)} ${dir === 'ge' ? 'より小さい' : 'より大きい'}と言えるのは $${back}$${c.c}。$${s.k}$${c.c}と合わせても、$${n}$${c.c}をこえない。`,
    doneGoal: `「少なくとも」の${cntT(c)}がわかった`,
  });
}

/** 割合で見当をつける、たしかめの文 */
function roughT(p: PJudge): string {
  const { n, f, v, dir, c } = p,
    ge = dir === 'ge',
    /* 5つの値の番号 k で切ったとき、あてはまるほうの割合（%） */
    pc = (k: number): number => (ge ? 100 - 25 * k : 25 * k),
    /* 25% きざみなので、小数第2位までで書ける */
    ct = (q: number): string => `$${(n * q) / 100}$${c.c}`,
    k = f.findIndex((q) => qeq(q, v)),
    who = `$${T(v)}$ ${dirT(dir)}`;
  if (k >= 0) {
    if (pc(k) === 100) return `$${T(v)}$ は${NAME5[k]}。どのデータも $${T(v)}$ ${dirT(dir)}なので、$${n}$${c.c}ぜんぶがあてはまる。`;
    if (pc(k) === 0) return `$${T(v)}$ は${NAME5[k]}。その値のデータは、かならず1つはある。`;
    return `割合でも見当をつける。${who}は、4つの部分のうち $${pc(k) / 25}$つ分で、約 $${pc(k)}$%。$${n}$${c.c}の $${pc(k)}$%は ${ct(pc(k))}で、求めた数と近い。`;
  }
  const i = f.findIndex((q) => cmpQ(q, v) > 0),
    [a, z] = [pc(i), pc(i - 1)].sort((x, y) => x - y);
  return `割合でも見当をつける。${who}は、${a ? `約 $${a}$%から約 $${z}$%の間。$${n}$${c.c}の $${a}$%は ${ct(a)}、$${z}$%は ${ct(z)}` : `多くても約 $${z}$%。$${n}$${c.c}の $${z}$%は ${ct(z)}`}。`;
}
export function solveJudge(p: PJudge): KitSolution {
  const b = steps(),
    { n, f, v, m, dir, c } = p,
    w = whoOf(c),
    J = judgeOf(p),
    alt = `箱ひげ図と、${n}${c.c}を小さい順にならべた列。`,
    st = `${U(v, c)} ${dirT(dir)}の${w}は、$${m}$${c.c}以上いる`;
  b.start(say(`「${st}」`), { label: '問題の文', desc: `$${n}$${c.c}分のデータの箱ひげ図。この文が正しいかを考える`, goal: '図からかならず言えるかを調べる', fig: startFig(f) });
  const s = countSure(b, p);
  const o: Dir = dir === 'ge' ? 'le' : 'ge',
    s2 = sure(n, f, v, o, true),
    P = cut(n).pos,
    cutAt = { v: V(v), t: T(v) };
  /* かならずあてはまらない所 */
  const inR = (r: number): boolean => (o === 'ge' ? r >= P[s2.j].b : r <= P[s2.j].a);
  if (J.v !== 'y') {
    const small = dir === 'ge' ? 'より小さい' : 'より大きい';
    b.add(ctr(`${n}-${s2.k}=${J.most}`), {
      label: `多くて何${c.c}かを調べる`,
      goal: `いちばん多いときで、何${c.c}になるかを調べる`,
      desc: s2.k ? `かならず $${T(v)}$ ${small}のは $${s2.k}$${c.c}。残りは $${J.most}$${c.c}だから、$${T(v)}$ ${dirT(dir)}は、多くても $${J.most}$${c.c}` : `$${T(v)}$ ${small}と、かならず言えるものは無い。多いときは、$${n}$${c.c}ぜんぶ`,
      fig: linkFig(f, { n, c: c.c, below: 'none', cutAt, look: (r) => (s2.k && inR(r) ? { pen: 'e' } : {}), foot: `${wd('多くても')}${J.most}${wd(c.c)}`, footPen: 'a', alt: `${alt}${X(v)}${small}と言える所が赤い` }),
      why: why('少なくとも、だけではだめなの？', `「$${m}$${c.c}以上」が正しくないと言うには、**いちばん多いとき** でも、とどかないことを確かめる。`, [{ fig: linkFig(f, { n, c: c.c, below: 'none', cutAt, look: (r) => (s2.k && inR(r) ? { pen: 'e' } : {}), alt }) }, { text: `少なくとも $${J.least}$${c.c}、多くても $${J.most}$${c.c}。本当の${cntT(c)}は、この間のどれか。` }]),
    });
  }
  const reason: Record<Verdict, string> = {
    y: s.k === m ? `少なくとも $${s.k}$${c.c}いる。ちょうど $${m}$${c.c}でも、「$${m}$${c.c}以上」にあてはまる` : `少なくとも $${s.k}$${c.c}いる。$${s.k}$ は $${m}$ より大きいので、かならず「$${m}$${c.c}以上」と言える`,
    n: `いちばん多いときでも $${J.most}$${c.c}。$${m}$${c.c}にはとどかない`,
    u: `本当の${cntT(c)}は $${J.least}$${c.c}から $${J.most}$${c.c}の間。$${m}$${c.c}以上のことも、$${m}$${c.c}より少ないこともある`,
  };
  b.add(say(`→ **${VT[J.v]}**`), {
    label: '文が正しいかを決める',
    goal: `$${m}$${c.c}と、求めた${cntT(c)}をくらべる`,
    desc: reason[J.v],
    fig: linkFig(f, { n, c: c.c, below: 'none', cutAt, look: (r) => ((dir === 'ge' ? r >= P[s.j].b : r <= P[s.j].a) ? { pen: 'c' } : J.v === 'y' || (s2.k && inR(r)) ? { o: 0.35 } : J.v === 'n' ? { pen: 'c' } : {}), foot: J.v === 'n' ? `${wd('多くても')}${J.most}${wd(c.c)}` : J.v === 'u' ? `${J.least}${wd(`${c.c}から`)}${J.most}${wd(c.c)}` : `${wd('少なくとも')}${J.least}${wd(c.c)}`, alt: `${alt}${VT[J.v]}` }),
    why: why('「わからない」は、どんなとき？', '同じ箱ひげ図になるデータの中に、**正しいもの** も **正しくないもの** もあるとき。', [{ text: `この問題では、${reason[J.v]}。` }, { text: '「正しくない」は、どんなデータでも成り立たないとき。「わからない」とは、区別して使う。' }]),
    quiz: [vQuiz(`「$${m}$${c.c}以上いる」は？`, J.v, { y: J.v === 'n' ? `多くても何${c.c}かを、もう1回見よう` : `少なくとも言える${cntT(c)}と、$${m}$${c.c}をくらべよう`, n: J.v === 'y' ? '少なくとも言える数と、くらべてみよう' : `いちばん多いときは、$${m}$${c.c}にとどくかな`, u: J.v === 'y' ? `かならずいる${cntT(c)}だけで、$${m}$${c.c}にとどくかな` : `いちばん多いときでも、$${m}$${c.c}にとどくかな` })],
  });
  return b.done({ answer: `**${VT[J.v]}**（${J.v === 'y' ? `少なくとも $${J.least}$${c.c}いる` : J.v === 'n' ? `多くても $${J.most}$${c.c}しかいない` : `$${J.least}$${c.c}から $${J.most}$${c.c}の間のどれか、としかわからない`}）`, check: roughT(p), doneGoal: '文が正しいかを決められた' });
}

/* ---- 「平均値は○」「範囲は○」「○の人がいる」 ---- */

export const claimT = (p: PClaim): string => {
  const { c, v, what } = p;
  return what === 'exist' ? `${U(v, c)} ${c.v === 'none' ? 'のデータが' : `の${c.who}が`}、かならずいる`.replace(/いる$/, c.c === '人' ? 'いる' : 'ある') : `${{ mean: '平均値', med: '中央値', range: '範囲', iqr: '四分位範囲' }[what]}は、${U(v, c)} である`;
};
/** 平均値について言えること。同じ図になるデータの、平均値の限り */
export const meanLim = (n: number, f: Five): [Rat, Rat] => meanSpan(n, f, lean);
export function existOf(n: number, f: Five, v: Rat): { v: Verdict; k: number } {
  const P = cut(n).pos,
    ks = [0, 1, 2, 3, 4].filter((k) => qeq(f[k], v));
  if (cmpQ(v, f[0]) < 0 || cmpQ(v, f[4]) > 0) return { v: 'n', k: -1 };
  if (ks.length && one(P[ks[0]])) return { v: 'y', k: ks[0] };
  return { v: 'u', k: ks.length ? ks[0] : -1 };
}
export function claimOf(p: PClaim): Verdict {
  const { n, f, what, v } = p;
  if (what === 'med') return qeq(f[2], v) ? 'y' : 'n';
  if (what === 'range') return qeq(rangeOf(f), v) ? 'y' : 'n';
  if (what === 'iqr') return qeq(iqrOf(f), v) ? 'y' : 'n';
  if (what === 'exist') return existOf(n, f, v).v;
  const [a, z] = meanLim(n, f);
  return cmpQ(v, a) < 0 || cmpQ(v, z) > 0 ? 'n' : 'u';
}
const near2 = (q: Rat): string => {
  const x = V(q),
    r = Math.round(x * 10) / 10;
  return Math.abs(r - x) < 1e-9 ? T(q) : `"約"${T(Q(Math.round(x * 10), 10))}`;
};

/** 平均値の行。丸めたときは ≒ にする */
const meanLine = (q: Rat): Line => {
  const r = Q(Math.round(V(q) * 10), 10);
  return qeq(r, q) ? eq('"平均値"', T(q)) : eq('"平均値"', T(r), '≒');
};
/** 四分位数 k の両がわに、同じだけはなして2つの値をとる（となりの値をこえないように） */
const apartBy = (f: Five, k: number): Rat => [Q(1), qsub(f[k], f[Math.max(0, k - 1)]), qsub(f[Math.min(4, k + 1)], f[k])].filter((q) => V(q) > 0).reduce((a, x) => (cmpQ(x, a) < 0 ? x : a));

export function solveClaim(p: PClaim): KitSolution {
  const b = steps(),
    { n, f, what, v, c } = p,
    ans = claimOf(p);
  b.start(say(`「${claimT(p)}」`), { label: '問題の文', desc: `$${n}$${c.c}分のデータの箱ひげ図。図から言えることかを考える`, goal: 'この文が、図からわかることかを調べる', fig: startFig(f) });
  const know: Quiz = {
    q: 'この文のことは、箱ひげ図から読み取れる？',
    ok: what === 'mean' ? '図に、平均値はかかれていない' : what === 'exist' ? '四分位数の場所を調べて考える' : '読み取れる',
    ng: what === 'mean' ? [{ a: '箱の中の線を見ればわかる', why: '箱の中の線は中央値。平均値とはちがう値だよ' }, { a: '箱の真ん中を見ればわかる', why: '箱の真ん中は、データの真ん中とも平均値ともちがうよ' }] : what === 'exist' ? [{ a: '線がある所には、かならずデータがある', why: '線の値が、2つの値の平均のこともあるよ' }, { a: '図は、1つずつの値をぜんぶ表している', why: '図に表れているのは、5つの値だけだよ' }] : [{ a: 'データがないとわからない', why: '図には、5つの値がかかれているよ。その値だけで求められないかな' }],
  };
  if (what === 'mean') {
    const [a, z] = meanLim(n, f),
      L = dataOf(lean(n, f, false)),
      R = dataOf(lean(n, f, true));
    const over = f.map(V);
    const FL = plot(f, { D: L, show: [0, 1, 2, 3, 4], over, alt: '箱ひげ図と、小さいほうによせたデータの点' }),
      FR = plot(f, { D: R, show: [0, 1, 2, 3, 4], over, alt: '箱ひげ図と、大きいほうによせたデータの点' });
    b.add(say(`箱ひげ図にあるのは、${[0, 1, 2, 3, 4].map((k) => N5(k)).join('・')}`), { label: '図にある値を確かめる', goal: '図から読み取れる値を、ならべてみる', desc: '図にかかれているのは、この5つだけ。平均値は入っていない', fig: startFig(f), why: why('平均値は、どうやって求めるんだった？', `平均値は「データの合計 ÷ 個数」。${oneT(c)}がわからないと、合計が求められない。`, [{ text: `この図からわかるのは、$${n}$${c.c}のうちの5か所の値だけ。残りは、だいたいの場所しかわからない。` }, { fig: startFig(f) }], '箱の中の線は中央値。平均値と思いこまないように。'), quiz: [know] });
    b.group({ label: '平均値の限りを調べる', goal: '同じ図になるデータを、2通り作ってみる', desc: `同じ箱ひげ図でも、平均値は $${near2(a)}$ から $${near2(z)}$ まで変わる`, quiz: [] });
    b.step(meanLine(a), { label: '小さいほうによせる', desc: '箱ひげ図を変えないように、点をできるだけ左によせた', fig: FL });
    b.step(meanLine(z), { label: '大きいほうによせる', desc: '今度は、できるだけ右によせた。箱ひげ図は同じなのに、平均値が変わった', fig: FR, why: why('図が同じなのに、平均値が変わるの？', '四分位数の場所にある値を動かさなければ、ほかの値が動いても、箱ひげ図は **同じ形** のまま。', [{ play: [FL, FR] }, { text: `平均値は $${near2(a)}$ から $${near2(z)}$ まで、いろいろな値になれる。` }]) });
    b.add(say(`→ **${VT[ans]}**`), {
      label: '文が正しいかを決める',
      goal: `$${T(v)}$ が、平均値になれるかを考える`,
      desc: ans === 'u' ? `$${T(v)}$ は、なれる範囲の中にある。でも、平均値がちょうど $${T(v)}$ かは、図からは決まらない` : `どんなデータでも、平均値は $${near2(a)}$ から $${near2(z)}$ まで。$${T(v)}$ にはならない`,
      fig: ans === 'u' ? FL : FR,
      quiz: [vQuiz(`「${claimT(p)}」は？`, ans, { y: '平均値は、図のどこにもかかれていないよ', n: `平均値が $${T(v)}$ になるデータは、作れないかな`, u: `いちばん小さいときと大きいときの平均値と、$${T(v)}$ をくらべよう` })],
    });
    return b.done({ answer: `**${VT[ans]}**（${ans === 'u' ? '平均値は、箱ひげ図からは決まらない' : `平均値は $${near2(a)}$ から $${near2(z)}$ までにしかならない`}）`, check: `上の2通りのデータは、四分位数の場所の値がどちらも同じ。箱ひげ図が同じで平均値がちがうデータが、本当にある。`, doneGoal: '図から言えることを見分けた' });
  }
  if (what === 'exist') {
    const P = cut(n).pos,
      e = existOf(n, f, v),
      k = e.k;
    b.add(say(k >= 0 ? `$${T(v)}$ は、${N5(k)}` : e.v === 'n' ? `$${T(v)}$ は、図の外` : `$${T(v)}$ は、線と線の間`), {
      label: '値の場所をさがす',
      goal: `$${T(v)}$ が、図のどこにあるかを見つける`,
      desc: k >= 0 ? `${U(v, c)} は${N5(k)}。小さいほうから何番目の値かを調べる` : e.v === 'n' ? `${N5(0)}は ${U(f[0], c)}、${N5(4)}は ${U(f[4], c)}。${U(v, c)} は、その外にある` : `${U(v, c)} は、5つの値のどれでもない`,
      fig: linkFig(f, { n, c: c.c, below: 'count', cutAt: { v: V(v), t: T(v) }, alt: `箱ひげ図と、${n}${c.c}の列。${X(v)} の所に点線` }),
      why: why('線があれば、その値のデータがあるの？', '四分位数が **2つの値の平均** のときは、その値のデータが無いこともある。', [{ text: `たとえば、真ん中の2つが $${T(qsub(f[2], apartBy(f, 2)))}$ と $${T(qadd(f[2], apartBy(f, 2)))}$ なら、中央値は $${T(f[2])}$。でも、$${T(f[2])}$ のデータは無い。` }, { fig: posFig(n, 3, [1, 2, 3], `${n}${c.c}の列の四分位数の場所`, c.c) }]),
      quiz: [know],
    });
    const pos = k >= 0 ? P[k] : null;
    b.add(say(pos ? `${N5(k)}：${posT2(pos)}` : e.v === 'n' ? `いちばん${cmpQ(v, f[0]) < 0 ? '小さい' : '大きい'}値は $${T(f[cmpQ(v, f[0]) < 0 ? 0 : 4])}$` : '間の値は、図にかかれていない'), {
      label: '何番目の値かを調べる',
      goal: 'その場所に、データが1つあるかを調べる',
      desc: pos ? (one(pos) ? `$${n}$${c.c}のとき、${N5(k)}は ${posT(pos)}の値そのもの` : `$${n}$${c.c}のとき、${N5(k)}は ${posT(pos)}の、2つの値の平均`) : e.v === 'n' ? `すべてのデータは、${U(f[0], c)} から ${U(f[4], c)} までにある` : `図からわかるのは5つの値だけ。${U(v, c)} のデータがあってもなくても、図は変わらない`,
      fig: pos ? posFig(n, 3, [k === 0 || k === 4 ? k : k], `${n}${c.c}の列で、${NAME5[k]}の場所に色がついている`, c.c) : linkFig(f, { n, c: c.c, below: 'count', cutAt: { v: V(v), t: T(v) }, alt: `箱ひげ図と、${n}${c.c}の列` }),
      why: pos && !one(pos) ? why('平均の値と同じデータは、無いの？', '**あるかもしれない** し、**無いかもしれない**。どちらでも、箱ひげ図は同じになる。', [{ text: `2つの値がどちらも $${T(v)}$ なら、ある。$${T(qsub(v, apartBy(f, k)))}$ と $${T(qadd(v, apartBy(f, k)))}$ なら、平均は $${T(v)}$ だけれど、$${T(v)}$ のデータは無い。` }]) : undefined,
    });
    b.add(say(`→ **${VT[ans]}**`), {
      label: '文が正しいかを決める',
      goal: '「かならず」と言えるかを決める',
      desc: ans === 'y' ? `${posT(pos!)}の値が $${T(v)}$ だから、かならず${c.c === '人' ? 'いる' : 'ある'}` : ans === 'n' ? `$${T(v)}$ は、データのある所の外だから、${c.c === '人' ? '1人もいない' : '1つも無い'}` : pos ? `2つの値が、どちらも $${T(v)}$ とはかぎらない。${c.c === '人' ? 'いる' : 'ある'}かどうかは、決まらない` : `間の値は、${c.c === '人' ? 'いる' : 'ある'}とも${c.c === '人' ? 'いない' : '無い'}とも言えない`,
      fig: startFig(f),
      quiz: [vQuiz(`「${claimT(p)}」は？`, ans, { y: pos ? 'その値は、1つのデータの値かな。それとも、2つの平均かな' : '5つの値のほかは、図にかかれていないよ', n: ans === 'u' ? 'その値のデータがあるときも、考えてみよう' : '何番目の値かを、もう1回見よう', u: ans === 'y' ? '何番目の値かを、もう1回見よう' : 'データは、どこからどこまでにあるかな' })],
      why: why('「かならず」と言えるのは、どんなとき？', '最小値と最大値は、かならず実際のデータ。四分位数は、**真ん中が1つに決まるとき** だけ、実際のデータの値になる。', [{ fig: posFig(n, 3, [1, 2, 3], `${n}${c.c}の列の四分位数の場所`, c.c) }, { text: `$${n}$${c.c}のとき：${[1, 2, 3].map((j) => `${NAME5[j]}は ${posT2(P[j])}`).join('、')}。` }]),
    });
    return b.done({ answer: `**${VT[ans]}**（${ans === 'y' ? `${NAME5[k]}は、実際のデータの値` : ans === 'n' ? '最小値から最大値までの外にある' : pos ? `${NAME5[k]}は、2つの値の平均` : '5つの値のほかは、図からはわからない'}）`, check: ans === 'u' ? `${U(v, c)} のデータがある場合と無い場合を、両方考えてみる。どちらでも同じ箱ひげ図になるので、図からは決められない。` : ans === 'y' ? `$${n}$${c.c}を1列にならべて数えると、${NAME5[k]}の場所には、ちょうど1つのデータがある。` : `ひげの先の外には、データは無い。$${T(v)}$ は、$${T(f[0])}$ から $${T(f[4])}$ の中に入っていない。`, doneGoal: '図から言えることを見分けた' });
  }
  /* 中央値・範囲・四分位範囲：図から求められる */
  const real = what === 'med' ? f[2] : what === 'range' ? rangeOf(f) : iqrOf(f),
    nmT = { med: '中央値', range: '範囲', iqr: '四分位範囲' }[what],
    ks = what === 'med' ? [2] : what === 'range' ? [0, 4] : [1, 3];
  b.add(say(`${nmT}は、${ks.map((k) => N5(k)).reverse().join(' − ')}${what === 'med' ? '（箱の中の線）' : ''}`), {
    label: '使う値をさがす',
    goal: `${nmT}が、図のどこからわかるかを見つける`,
    desc: what === 'med' ? '中央値は、箱の中の線' : what === 'range' ? '範囲は、ひげの先から先までの長さ' : '四分位範囲は、箱の長さ',
    fig: plot(f, { show: ks, hot: what === 'med' ? 'med' : what === 'range' ? 'whisk' : 'box', alt: `箱ひげ図。${nmT}に使う所が目立っている` }),
    why: why(`${nmT}は、図からわかる値なの？`, '箱ひげ図は、5つの値をかいた図。その値だけで計算できるものは、図からわかる。', [{ fig: plot(f, { show: [0, 1, 2, 3, 4], alt: `箱ひげ図。${fiveAlt(f)}` }) }, { text: 'わかるもの：中央値・範囲・四分位範囲。わからないもの：平均値・1つずつの値。' }]),
    quiz: [know],
  });
  const wrongT: Ng[] = what === 'range' ? [[`$${T(iqrOf(f))}$`, 'それは四分位範囲。範囲は、ひげの先から先までだよ']] : what === 'iqr' ? [[`$${T(rangeOf(f))}$`, 'それは範囲。四分位範囲は、箱の長さだよ']] : [[`$${T(qdiv(qadd(f[1], f[3]), Q(2)))}$`, '箱の真ん中ではなく、箱の中の線を読もう']];
  b.add(eq(`"${nmT}"`, what === 'med' ? T(real) : `${subMx(f[ks[1]], f[ks[0]])}=${T(real)}`), {
    label: `${nmT}を求める`,
    goal: `図から、${nmT}を求める`,
    desc: `${nmT}は ${U(real, c)}`,
    fig: plot(f, { show: ks, ...(what === 'med' ? { hot: 'med' as const } : { spans: [what] as const, spanV: { [what]: T(real) } }), alt: `箱ひげ図。${nmT}は ${X(real)}` }),
    quiz: chooseVal(`図から求めた${nmT}は？`, `$${T(real)}$`, [...wrongT, [`$${T(f[ks[ks.length - 1]])}$`, '使う値を、もう1回確かめよう'], [`$${T(qsub(f[4], f[2]))}$`, '使う値を、もう1回確かめよう'], [`$${T(qsub(f[3], f[2]))}$`, '使う値を、もう1回確かめよう'], [`$${T(f[1])}$`, '使う値を、もう1回確かめよう']]),
  });
  b.add(say(`→ **${VT[ans]}**`), { label: '文が正しいかを決める', goal: '文の中の値と、くらべる', desc: ans === 'y' ? `文の中の $${T(v)}$ と同じ` : `文の中の値は $${T(v)}$、図から求めた値は $${T(real)}$ で、ちがう`, fig: startFig(f), why: why('まちがえやすいのは、どこ？', '範囲（ひげの先から先まで）と、四分位範囲（箱の長さ）を、取りちがえやすい。', [{ text: `この図では、範囲は $${T(rangeOf(f))}$、四分位範囲は $${T(iqrOf(f))}$、中央値は $${T(f[2])}$。` }, { fig: plot(f, { spans: ['iqr', 'range'], alt: '範囲と四分位範囲の矢印をつけた箱ひげ図' }) }]) });
  return b.done({ answer: `**${VT[ans]}**（${nmT}は ${U(real, c)}）`, check: what === 'med' ? '箱の中の線の目もりを、もう1回読んで確かめる。' : `逆にたすと、$${T(f[ks[0]])}+${T(real)}=${T(f[ks[1]])}$ で、図の値と合う。`, doneGoal: '図から言えることを見分けた' });
}

/* ---- 決まった文の正しい・正しくない ---- */

export function wordT(p: Pick<PWord, 'f' | 'st' | 'c'>): string {
  const { f, st, c } = p,
    r = V(qsub(f[4], f[3])) > V(qsub(f[1], f[0])),
    L = V(qsub(f[2], f[1])) < V(qsub(f[3], f[2]));
  if (st === 'whisk') return `${r ? '右' : '左'}のひげのほうが長いから、${r ? '右' : '左'}のひげの${cntT(c)}のほうが多い`;
  if (st === 'boxhalf') return `${U(f[1], c)} 以上 ${U(f[3], c)} 以下の${whoOf(c)}は、全体の約半分${c.c === '人' ? 'いる' : 'ある'}`;
  if (st === 'line') return `箱の中の線は、平均値が ${U(f[2], c)} であることを表している`;
  if (st === 'dense') return `箱の中では、${L ? '左' : '右'}がわのほうが、データがせまい所に集まっている`;
  return `${U(f[1], c)} 以上の${whoOf(c)}は、全体の約 $75$%${c.c === '人' ? 'いる' : 'ある'}`;
}
export const wordOf = (st: PWord['st']): Verdict => (st === 'whisk' || st === 'line' ? 'n' : 'y');

export function solveWord(p: PWord): KitSolution {
  const b = steps(),
    { n, f, st, c } = p,
    ans = wordOf(st),
    alt = `箱ひげ図と、${n}${c.c}を小さい順にならべた列。`,
    P = cut(n).pos,
    k = one(P[1]) ? (cut(n).h - 1) / 2 : cut(n).h / 2,
    r = V(qsub(f[4], f[3])) > V(qsub(f[1], f[0])),
    L = V(qsub(f[2], f[1])) < V(qsub(f[3], f[2]));
  const on = { whisk: [0, 3], boxhalf: [1, 2], line: [], dense: [1, 2], up75: [1, 2, 3] }[st];
  b.start(say(`「${wordT(p)}」`), { label: '問題の文', desc: `$${n}$${c.c}分のデータの箱ひげ図。この文が正しいかを考える`, goal: 'この文が、図のどこの話かを見つける', fig: startFig(f) });
  if (st === 'line') {
    b.add(say(`箱の中の線は、${N5(2)}`), { label: '線の意味を確かめる', goal: '箱の中の線が、何の値かを思い出す', desc: `線は、小さい順にならべたときの真ん中の値。$${n}$${c.c}なら、${posT2(P[2])}`, fig: posFig(n, 2, [2], `${n}${c.c}の列。真ん中に色がついている`, c.c), why: why('平均値と中央値は、どうちがうの？', '平均値は「合計 ÷ 個数」。中央値は「真ん中の順番の値」。求め方がちがう。', [{ text: '例：$1$、$2$、$3$、$4$、$20$ では、中央値は $3$、平均値は $30÷5=6$。大きな値が1つあるだけで、平均値は中央値からはなれる。' }]), quiz: [{ q: '箱の中の線は、何を表している？', ok: '中央値', ng: [{ a: '平均値', why: '箱ひげ図は、小さい順にならべて4つに分けた図だよ' }, { a: '最頻値', why: 'いちばん多い値は、箱ひげ図からはわからないよ' }] }] });
    const A = dataOf(lean(n, f, false)),
      Z = dataOf(lean(n, f, true)),
      [a, z] = meanLim(n, f);
    b.add(say(`平均値は、$${near2(a)}$ から $${near2(z)}$ までのどこか`), { label: '平均値を考える', goal: '平均値が、図から決まるかを調べる', desc: `同じ箱ひげ図になるデータでも、平均値は $${near2(a)}$ から $${near2(z)}$ まで、いろいろある`, fig: plot(f, { D: Z, show: [2], alt: '箱ひげ図と、大きいほうによせたデータの点' }), why: why('なぜ、平均値は決まらないの？', `図からわかるのは、5つの値だけ。${oneT(c)}がわからないと、合計が求められない。`, [{ play: [plot(f, { D: A, show: [2], alt: '小さいほうによせたデータの点' }), plot(f, { D: Z, show: [2], alt: '大きいほうによせたデータの点' })] }, { text: '点の場所がちがっても、箱ひげ図は同じ。平均値は、図には表れない。' }]) });
  } else {
    b.add(ctr(`100'%'÷4=25'%'`), {
      label: '4つの部分に分ける',
      goal: `4つの部分の${cntT(c)}を、くらべる`,
      desc: `小さい順にならべて分けると、4つの部分は、どれも約 $25$%で同じくらい`,
      fig: linkFig(f, { n, c: c.c, alt: `${alt}4つの部分に、約25%ずつ` }),
      why: why('長さがちがうのに、同じなの？', `四分位数は、${cntT(c)}が同じになるように切った所の値。長さは **散らばり** を表す。`, [{ play: [linkFig(f, { n, c: c.c, link: false, below: 'none', alt }), linkFig(f, { n, c: c.c, below: 'count', alt })] }, { text: `$${n}$${c.c}を4つに分けると、どの組も $${k}$${c.c}。長い所は、その $${k}$${c.c}が、広い所に散らばっている。` }], `「長い所に、たくさん${c.c === '人' ? 'いる' : 'ある'}」は、よくあるまちがい。`),
      quiz: [{ q: `箱やひげの長さは、何を表している？`, ok: '散らばりの大きさ', ng: [{ a: `${cntT(c)}の多さ`, why: `4つの部分の${cntT(c)}は、どれも約 $25$%だよ` }, { a: '平均値の大きさ', why: '長さは、値と値の差だよ。平均ではないよ' }] }],
    });
    const sum = on.length * 25;
    b.add(st === 'whisk' ? say(`左のひげ 約 $25$%、右のひげ 約 $25$%`) : st === 'dense' ? [eq('"箱の左がわ"', `${subMx(f[2], f[1])}=${T(qsub(f[2], f[1]))}`), eq('"箱の右がわ"', `${subMx(f[3], f[2])}=${T(qsub(f[3], f[2]))}`)] : ctr(`25'%'×${on.length}=${sum}'%'`), {
      label: '文の部分を調べる',
      goal: '文に出てくる部分だけを、取り出して考える',
      desc: st === 'whisk' ? `ひげの長さはちがっても、入っている${cntT(c)}はどちらも約 $25$%` : st === 'dense' ? `どちらにも約 $25$%ずつ入っている。${L ? '左' : '右'}がわのほうが短いので、せまい所に集まっている` : `あてはまるのは、4つのうちの $${on.length}$つ。約 $25$%が $${on.length}$つ分で、約 $${sum}$%`,
      fig: linkFig(f, { n, c: c.c, on, below: st === 'dense' || st === 'whisk' ? 'count' : 'pct', ...(st === 'dense' || st === 'whisk' ? {} : { foot: `${wd('約')}${sum}'%'` }), alt: `${alt}文に出てくる部分に色がついている` }),
      why: st === 'dense' ? why('短いほうが、集まっているの？', '同じ個数が、せまい所に入っているほうが、**こみ合っている**。', [{ text: `左がわのはばは $${T(qsub(f[2], f[1]))}$、右がわのはばは $${T(qsub(f[3], f[2]))}$。そこに、同じくらいの${cntT(c)}が入っている。` }, { fig: linkFig(f, { n, c: c.c, on, alt }) }]) : undefined,
    });
  }
  b.add(say(`→ **${VT[ans]}**`), {
    label: '文が正しいかを決める',
    goal: '調べたことと、文をくらべる',
    desc: { whisk: `長い短いに関係なく、左右のひげの${cntT(c)}は同じくらい。だから、正しくない`, boxhalf: '箱の中には、真ん中の約 $50$%が入っている。だから、正しい', line: '線が表しているのは中央値。平均値ではないので、正しくない', dense: `同じくらいの${cntT(c)}が、せまい${L ? '左' : '右'}がわに入っている。だから、正しい`, up75: '第1四分位数より右には、4つのうち3つの部分がある。だから、正しい' }[st],
    fig: st === 'line' ? plot(f, { show: [2], hot: 'med', alt: '箱ひげ図。箱の中の線が目立っている' }) : linkFig(f, { n, c: c.c, on, alt: `${alt}${VT[ans]}` }),
    quiz: [vQuiz('この文は？', ans, { y: st === 'line' ? '線の意味を、もう1回思い出そう' : `長さと${cntT(c)}を、分けて考えよう`, n: '調べたことと、文を1つずつくらべよう', u: '図からわかることだけで、決められるよ' })],
    why: why('どうやって見分ければいいの？', `文に出てくる言葉が、図の **長さ**（散らばり）の話か、**割合・${cntT(c)}** の話かを分けて考える。`, [{ text: { whisk: `「${r ? '右' : '左'}のひげが長い」は正しい。でも「だから多い」が正しくない。`, boxhalf: '「箱の中」と「約半分」は、どんな箱ひげ図でも成り立つ。', line: `「平均値」を「中央値」に直せば、正しい文になる。`, dense: '「集まっている」は、せまい所に入っているという意味。箱が短いほうを見る。', up75: '「以上」は右がわ。第1四分位数の右には、箱の2つと、右のひげがある。' }[st] }, { fig: startFig(f) }]),
  });
  return b.done({ answer: `**${VT[ans]}**（${{ whisk: `ひげの長さは散らばり。${cntT(c)}は、どちらも約 $25$%`, boxhalf: '箱の中は、約 $25$%が2つ分', line: '箱の中の線は中央値', dense: `同じくらいの${cntT(c)}が、せまい所に入っている`, up75: '約 $25$%が3つ分' }[st]}）`, check: st === 'line' ? `${NAME5[2]}は $${n}$${c.c}の真ん中の値。合計を使わずに決まるので、平均値とはちがう。` : `$${n}$${c.c}を4つに分けると、どの部分も $${k}$${c.c}ずつ${4 * k === n ? '' : '（切れ目にあたるデータをのぞく）'}。実際の数でも確かめられる。`, doneGoal: '文が正しいかを決められた' });
}

/* ---- ほかの人の結論を見直す ---- */

export function conclT(st: PConcl['st'], c: Ctx): string {
  const [a, z] = c.ab;
  return {
    tend: `${z}のほうが、${c.hi}傾向がある`,
    all: c.c === '人' ? `${z}の人は全員、${a}のどの人よりも${c.hi}` : `${z}の${c.who}はどれも、${a}のどの${c.who}よりも${c.hi.replace(/^みかんが/, '')}`,
    mean: `平均値は、${z}のほうが大きい`,
    max: `${c.top}は、${z}に${c.c === '人' ? 'いる' : 'ある'}`,
    spread: `真ん中の約半分の散らばりは、${z}のほうが大きい`,
    cause: `${z}の値が${a}とちがうのは、${c.cause}だ`,
  }[st];
}
/** その結論は、図から言えるか */
export function conclOf(st: PConcl['st'], A: Five, B: Five): boolean {
  if (st === 'tend') return tend(A, B).d < 0;
  if (st === 'all') return cmpQ(B[0], A[4]) > 0;
  if (st === 'max') return cmpQ(B[4], A[4]) > 0;
  if (st === 'spread') return cmpQ(iqrOf(B), iqrOf(A)) > 0;
  if (st === 'mean') return cmpQ(meanBand(B)[0], meanBand(A)[1]) > 0;
  return false;
}
const NUM = (c: Ctx, A: Five, B: Five, k: number): string => `${N5(k)}：${c.ab[0]} $${T(A[k])}$、${c.ab[1]} $${T(B[k])}$`;

export function solveConcl(p: PConcl): KitSolution {
  const b = steps(),
    { A, B, c, st } = p,
    ok = conclOf(st, A, B),
    [a, z] = c.ab,
    word = ok ? '図から言える' : '図からは言えない';
  b.start([say(`「${conclT(st, c)}」`)], { label: '友だちの結論', desc: `${a}と${z}の箱ひげ図を見て、友だちが書いた結論。データに合っているかを見直す`, goal: 'この結論が、図から言えるかを調べる', fig: twoFig(A, B, c) });
  const okLook = { tend: '3つの四分位数', all: `${z}の最小値と、${a}の最大値`, mean: '平均値（図にはない）', max: '2つの最大値', spread: '2つの四分位範囲', cause: '理由（図にはない）' }[st];
  const looks = ['3つの四分位数', '2つの最大値', '2つの四分位範囲', `${z}の最小値と、${a}の最大値`, '平均値（図にはない）'];
  const show = { tend: [1, 2, 3], all: [0, 4], mean: [1, 2, 3], max: [4], spread: [1, 3], cause: [2] }[st];
  const F2 = st === 'spread' ? twoFig(A, B, c, { span: 'iqr' }) : twoFig(A, B, c, { show, ...(st === 'all' ? { guide: { v: V(A[4]), pen: 'a' as const } } : {}) });
  b.add(say({ tend: '見る所：四分位数の大小', all: `見る所：${z}の最小値と、${a}の最大値`, mean: '平均値は、図にかかれていない', max: '見る所：最大値の大小', spread: '見る所：箱の長さ', cause: '理由は、図にかかれていない' }[st]), {
    label: '必要な値を見つける',
    goal: 'この結論を確かめるのに、どの値がいるかを考える',
    desc: { tend: '「傾向」は全体の話。中央値と、箱のはしの2つを見る', all: `「どれも大きい」と言うには、${z}のいちばん小さい値が、${a}のいちばん大きい値より大きくなければいけない`, mean: '平均値を求めるには、1つずつの値の合計がいる。図にあるのは、5つの値だけ', max: '「いちばん」は、最大値の話。ひげの右はしを見る', spread: '「真ん中の約半分の散らばり」は、四分位範囲。箱の長さを見る', cause: '図からわかるのは、値の分かれ方だけ。「なぜそうなったか」は、別に調べないとわからない' }[st],
    fig: F2,
    why: why('なぜ、使う値を先に決めるの？', '結論には、いろいろな種類がある。**何についての文か** で、見る所が変わる。', [{ text: '傾向 → 中央値と箱の場所。散らばり → 四分位範囲や範囲。いちばん → 最大値・最小値。' }, { text: '平均値・1つずつの値・理由は、箱ひげ図からは読み取れない。' }]),
    quiz: chooseVal2('この結論を確かめるのに、必要なのは？', okLook, looks.filter((x) => x !== okLook).map((x): Ng => [x, 'それは、別のことを確かめるときに見る所だよ。結論の言葉を、もう1回読もう']).sort((x, y) => (st === 'tend' ? (x[0].includes('最大値') ? -1 : 1) - (y[0].includes('最大値') ? -1 : 1) : 0))),
  });
  const mA = meanBand(A),
    mB = meanBand(B),
    t = tend(A, B),
    big = cmpQ(B[2], A[2]);
  const lines2 = {
    tend: [1, 2, 3].map((k) => say(NUM(c, A, B, k))),
    all: [say(`${z}の${N5(0)} $${T(B[0])}$、${a}の${N5(4)} $${T(A[4])}$`)],
    mean: [say(`${a}の平均値：およそ $${T(rd(mA[0]))}$ から $${T(rd(mA[1]))}$ のどこか`), say(`${z}の平均値：およそ $${T(rd(mB[0]))}$ から $${T(rd(mB[1]))}$ のどこか`)],
    max: [say(NUM(c, A, B, 4))],
    spread: [eq(`"${a}"`, `${subMx(A[3], A[1])}=${T(iqrOf(A))}`), eq(`"${z}"`, `${subMx(B[3], B[1])}=${T(iqrOf(B))}`)],
    cause: [say(`図からわかること：${N5(2)}は ${a} $${T(A[2])}$、${z} $${T(B[2])}$`)],
  }[st];
  const d2 = {
    tend: t.d < 0 ? `3つとも、${z}のほうが${[1, 2, 3].every((k) => cmpQ(B[k], A[k]) > 0) ? '大きい' : '大きいか、同じ'}` : t.d > 0 ? `3つとも、${a}のほうが${[1, 2, 3].every((k) => cmpQ(A[k], B[k]) > 0) ? '大きい' : '大きいか、同じ'}` : t.mixed ? '3つの大小が、そろっていない' : '3つとも同じ',
    all: ok ? `${z}の最小値 $${T(B[0])}$ は、${a}の最大値 $${T(A[4])}$ より大きい。2つの図は、まったく重なっていない` : `$${T(B[0])}$ は $${T(A[4])}$ ${qeq(B[0], A[4]) ? 'と同じ' : 'より小さい'}。2つの図は、重なっている`,
    mean: ok ? '平均値がありうる所は、重ならない。どんなデータでも、大小は変わらない' : '平均値がありうる所が、重なっている。どちらが大きいかは、決まらない',
    max: qeq(A[4], B[4]) ? '最大値は、2つとも同じ' : `最大値は、${cmpQ(B[4], A[4]) > 0 ? z : a}のほうが大きい`,
    spread: qeq(iqrOf(A), iqrOf(B)) ? '四分位範囲は、2つとも同じ' : `四分位範囲は、${cmpQ(iqrOf(B), iqrOf(A)) > 0 ? z : a}のほうが大きい`,
    cause: `${big ? `値の大きさにちがいがあること` : '中央値が同じこと'}は、図からわかる。でも、その理由は、どこにもかかれていない`,
  }[st];
  const calc: Why = {
    tend: why('中央値だけでは、だめなの？', '中央値だけだと、真ん中の1か所しか見ていない。箱のはしも見ると、全体の傾向だと言える。', [{ fig: twoFig(A, B, c, { show: [1, 2, 3] }) }, { text: '3つの四分位数の大小がそろっていれば、「全体に大きい」と、自信をもって言える。' }]),
    all: why('傾向があっても、「どれも」ではないの？', '傾向は、**全体として** の話。図に重なりがあれば、反対になる組もある。', [{ fig: twoFig(A, B, c, { show: [0, 4] }) }, { text: ok ? 'この問題では重なりが無いので、本当に「どれも」と言える。めずらしい場合だよ。' : `たとえば、${a}で ${U(A[4], c)} のデータは、${z}で ${U(B[0], c)} のデータより大きいか、同じ。` }]),
    mean: why('平均値の「およそ」は、どう求めたの？', '4つの部分に約 $25$%ずつある。どの部分も左はしによせたときと、右はしによせたときの平均を計算した。', [{ text: `${a}の小さいほう：$(${A.slice(0, 4).map(T).join('+')})÷4$、大きいほう：$(${A.slice(1).map(T).join('+')})÷4$。`.replace(/\+-/g, '-') }, { fig: twoFig(A, B, c, { show: [0, 1, 2, 3, 4] }) }]),
    max: why('最大値だけで、全体の傾向も言えるの？', '最大値は、たった1つの値。**「いちばん」の話** にだけ使える。', [{ fig: twoFig(A, B, c, { show: [2, 4] }) }, { text: `中央値は $${T(A[2])}$ と $${T(B[2])}$。最大値の大小と、同じとはかぎらない。` }]),
    spread: why('散らばりは、範囲ではだめなの？', '「真ん中の約半分」と書いてあるから、箱の長さ（四分位範囲）を使う。範囲は、全体の広さ。', [{ fig: twoFig(A, B, c, { span: 'range' }) }, { text: `範囲は $${T(rangeOf(A))}$ と $${T(rangeOf(B))}$。四分位範囲とは、大きいほうがちがうこともある。` }]),
    cause: why('理由を知りたいときは、どうするの？', '**新しい問題** として、調べる計画を立てて、データを集め直す。', [{ text: '問題 → 計画 → データ → 分析 → 結論、の順にくり返す。結論から、次の問題が生まれる。' }, { text: `くらべるときは、条件をそろえることも大切。${a}と${z}で、集めた時期や方法がちがうと、公平にくらべられない。` }]),
  }[st];
  b.add(lines2, { label: st === 'cause' ? '図から言えることを書く' : '値を調べる', goal: st === 'cause' ? '図から言えることと、言えないことを分ける' : '図の値をくらべる', desc: d2, fig: st === 'spread' ? twoFig(A, B, c, { span: 'iqr', hot: 'box' }) : twoFig(A, B, c, { show, hot: st === 'max' ? 'ends' : st === 'all' ? 'whisk' : st === 'cause' ? 'med' : 'box', ...(st === 'all' ? { guide: { v: V(A[4]), pen: 'a' as const } } : {}) }), why: calc });
  const fixT = {
    tend: t.d > 0 ? conclT('tend', { ...c, ab: [z, a] }) : t.mixed ? '四分位数の大小がそろわず、どちらとも言い切れない' : '四分位数は、3つとも同じ',
    all: t.d < 0 ? conclT('tend', c) : `2つのデータは、重なっている所がある`,
    mean: big ? `中央値は、${big > 0 ? z : a}のほうが大きい` : '中央値は、2つとも同じ',
    max: qeq(A[4], B[4]) ? '最大値は、2つとも同じ' : `最大値は、${a}のほうが大きい`,
    spread: qeq(iqrOf(A), iqrOf(B)) ? '四分位範囲は、2つとも同じ' : conclT('spread', { ...c, ab: [z, a] }),
    cause: big ? `中央値は、${big > 0 ? z : a}のほうが大きい` : '中央値は、2つとも同じ',
  }[st];
  b.add(say(`→ **${word}**`), {
    label: '結論を見直す',
    goal: 'データから言えることだけを、結論にする',
    desc: ok ? '調べた値と合っている。この結論は、データから言える' : `この結論は、データからは言えない。言えるのは「${fixT}」まで`,
    fig: twoFig(A, B, c, { show }),
    why: why('結論を書くとき、何に気をつけるの？', '**使った値** と **言えること** を、いっしょに書く。データに無いことまで、書かない。', [{ text: ok ? `例：「${d2.replace(/。.*$/, '')}。だから、${conclT(st, c)}」` : `例：「${fixT}」。これなら、図の値が根拠になる。` }, { fig: twoFig(A, B, c) }]),
    quiz: [{ q: 'この結論は、図から言える？', ok: ok ? '言える' : '言えない', ng: [{ a: ok ? '言えない' : '言える', why: ok ? '調べた値を、もう1回くらべてみよう' : { tend: '四分位数の大小を、もう1回くらべよう', all: '2つの図に、重なりはないかな', mean: '平均値は、図からはっきり決まるかな', max: '最大値の大小を、もう1回くらべよう', spread: '箱の長さを、もう1回くらべよう', cause: '「理由」は、図のどこにかかれているかな' }[st] }] }],
  });
  return b.done({ answer: `**${word}**（${ok ? d2.replace(/。.*$/, '') : `言えるのは「${fixT}」まで`}）`, check: { tend: `箱の場所を見ても、${t.d ? `${t.d < 0 ? z : a}の箱が、右によっている。` : 'はっきり右によっているほうは無い。'}`, all: ok ? '2つの図を、たての線で分けることができる。' : '2つの図を、たての線1本で分けることはできない。', mean: ok ? 'いちばんはなれた場合を考えても、大小は入れかわらない。' : `${a}を右はしに、${z}を左はしによせると、平均値は${qeq(mA[1], mB[0]) ? `${z}と同じになる` : `${a}のほうが大きくなる`}。`, max: `ひげの右はしは、${a}が $${T(A[4])}$、${z}が $${T(B[4])}$。`, spread: `箱の長さは、${a}が $${T(iqrOf(A))}$、${z}が $${T(iqrOf(B))}$。`, cause: '「〜だから」という理由の文は、箱ひげ図のどの値とも、くらべることができない。' }[st], doneGoal: '結論を見直せた' });
}
/** 小数第1位までのおよその値 */
const rd = (q: Rat): Rat => Q(Math.round(V(q) * 10), 10);
