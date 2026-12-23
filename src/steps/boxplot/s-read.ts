/* 箱ひげ図STEP の解説（3）：箱ひげ図を読む・割合と人数・2つや3つの箱ひげ図をくらべる。 */
import { Q, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { paper } from '../../figure/chart.ts';
import { txt, type Pen, type Scene } from '../../figure/scene.ts';
import { steps, why, type Ng } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { KitSolution, Quiz } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { cards, columns, linkFig, plot, rows, wd, type Col, type Part, type Row } from './figs.ts';
import type { PartKey, PMonths, PRate, PRead, PTwo } from './model.ts';
import { addIqr, addRange, chooseVal2, quart, rawFig } from './quart.ts';
import { cmpQ, five5T, iqrOf, N5, NAME5, PEN5, rangeOf, subMx, T, U, V, X, type Ctx, type Data, type Five } from './stat.ts';

/* ---- 図から読み取る ---- */

export function solveRead(p: PRead): KitSolution {
  const b = steps(),
    { f, c, dir, minor, major } = p,
    tate = dir === 'tate';
  const F = (show: readonly number[], hot?: Part, spans?: readonly ('range' | 'iqr')[]): Scene => {
    const alt = `${tate ? 'たて向き' : '横向き'}の箱ひげ図${show.length ? `。読み取った値は、${show.map((k) => `${NAME5[k]} ${X(f[k])}`).join('、')}` : '。目もりから5つの値を読む'}`;
    if (!tate) return plot(f, { show, hot, minor, alt, spans, spanV: spans && { range: T(rangeOf(f)), iqr: T(iqrOf(f)) } });
    /* いま読んでいる値ははっきり、もう読んだ値はうすく残す */
    const now = spans ? (spans.length > 1 ? [1, 3] : [0, 4]) : show;
    return columns([{ id: 'q', name: '', f, hot }], alt, { minor, guides: now.map((k) => ({ v: V(f[k]), pen: PEN5[k], t: T(f[k]), o: spans || hot === undefined || k === show[show.length - 1] ? 1 : 0.4 })) });
  };
  const parts = Math.round(major / minor),
    dirT = tate ? '上下' : '左右';
  b.start(say(`${tate ? 'たて向き' : '横向き'}の箱ひげ図。目もりを読もう`), { label: '問題の図', desc: 'ひげの先・箱のはし・箱の中の線が、目もりのどこにあるかを読む', goal: '目もり1つ分の大きさを確かめる', fig: F([]) });
  b.add(ctr(parts > 1 ? `${T(major)}÷${parts}=${T(minor)}` : `"1目もり"=${T(minor)}`), {
    label: '目もり1つ分を調べる',
    goal: '目もり1つ分が、いくつかを確かめる',
    desc: parts > 1 ? `数字と数字の間は $${T(major)}$。それを $${parts}$等分しているので、小さい目もり1つは $${T(minor)}$` : `数字の書いてある目もりが、$${T(minor)}$ ずつふえている`,
    fig: F([]),
    why: why('なぜ、はじめに目もりを調べるの？', '目もり1つ分は、図によってちがう。確かめずに読むと、ぜんぶの値がずれてしまう。', [{ text: minor === 1 ? `「1目もりは $2$」と思いこむと、$${T(major)}$ の1つ先を $${T(major + 2)}$ と読んでしまう。この図では、正しくは $${T(major + 1)}$。` : `「1目もりは $1$」と思いこむと、$${T(major)}$ の1つ先を $${T(major + 1)}$ と読んでしまう。この図では、正しくは $${T(qadd(rat(minor), rat(major)))}$。` }, { fig: F([]) }], '0 から始まっていない図もある。目もりの数字を、かならず見よう。'),
    quiz: parts > 1 ? chooseVal('小さい目もり1つ分は、いくつ？', `$${T(minor)}$`, [[`$${T(major)}$`, 'それは、数字から数字までの大きさだよ'], ['$1$', `数字の間が、いくつに分かれているかを数えよう`], [`$${T(minor / 2)}$`, '数字と数字の間に、目もりがいくつ分あるか数えよう'], [`$${T(minor * 2)}$`, '数字と数字の間に、目もりがいくつ分あるか数えよう']]) : [],
  });
  const near = (k: number): Ng[] => [
    ...[0, 1, 2, 3, 4].filter((j) => j !== k).sort((x, y) => Math.abs(x - k) - Math.abs(y - k)).slice(0, 2).map((j): Ng => [`$${T(f[j])}$`, `そこは、${k === 2 ? '箱の中の線' : k === 0 || k === 4 ? 'ひげの先' : '箱のはし'}ではないよ。もう1回、場所を確かめよう`]),
    [`$${T(qadd(f[k], rat(minor)))}$`, '目もりを1つ、読みちがえているよ'],
    [`$${T(qsub(f[k], rat(minor)))}$`, '目もりを1つ、読みちがえているよ'],
  ];
  const ask = (k: number): Quiz[] => chooseVal(`${NAME5[k]}は、いくつ？`, `$${T(f[k])}$`, near(k));
  b.group({ label: 'ひげの先を読む', goal: '最小値と最大値を読む', desc: `ひげの先は、${N5(0)} ${U(f[0], c)} と ${N5(4)} ${U(f[4], c)}`, quiz: ask(4) });
  b.step(eq(`#c{"最小値"}`, T(f[0])), { label: '最小値を読む', desc: `${tate ? '下' : '左'}のひげの先は $${T(f[0])}$`, fig: F([0], 'whisk') });
  b.step(eq(`#c{"最大値"}`, T(f[4])), { label: '最大値を読む', desc: `${tate ? '上' : '右'}のひげの先は $${T(f[4])}$`, fig: F([0, 4], 'whisk'), why: why('ひげの先は、何を表しているの？', '短い線のある所が、いちばん小さい値と、いちばん大きい値。', [{ fig: F([0, 4], 'whisk') }, { text: `データは、ぜんぶ ${U(f[0], c)} から ${U(f[4], c)} までの間にある。` }]) });
  b.group({ label: '箱のはしを読む', goal: '第1四分位数と第3四分位数を読む', desc: `箱のはしは、${N5(1)} ${U(f[1], c)} と ${N5(3)} ${U(f[3], c)}`, quiz: ask(3) });
  b.step(eq(`#b{"第1四分位数"}`, T(f[1])), { label: '第1四分位数を読む', desc: `箱の${tate ? '下' : '左'}はしは $${T(f[1])}$`, fig: F([0, 4, 1], 'box') });
  b.step(eq(`#d{"第3四分位数"}`, T(f[3])), {
    label: '第3四分位数を読む',
    desc: `箱の${tate ? '上' : '右'}はしは $${T(f[3])}$`,
    fig: F([0, 4, 1, 3], 'box'),
    why: why('どちらが、第1四分位数なの？', '小さいほうから数えるので、小さいほうの箱のはしが第1、大きいほうが第3。', [{ text: `第1四分位数 $${T(f[1])}$、第2四分位数（中央値）、第3四分位数 $${T(f[3])}$ の順に、大きくなる。箱が${dirT}のどちらによっていても、この順は変わらない。` }, { fig: F([1, 3], 'box') }]),
  });
  b.add(eq(`#e{"中央値"}`, T(f[2])), {
    label: '箱の中の線を読む',
    goal: '中央値を読む',
    desc: `箱の中の線は $${T(f[2])}$。これが${N5(2)}（第2四分位数）`,
    fig: F([0, 4, 1, 3, 2], 'med'),
    why: why('箱の中の線は、平均値ではないの？', '箱の中の線は **中央値**。小さい順にならべたときの、真ん中の値。', [{ fig: F([2], 'med') }, { text: `線は、箱の真ん中とはかぎらない。この箱の真ん中は $${T(qdiv(qadd(f[1], f[3]), Q(2)))}$${qeq(qmul(f[2], Q(2)), qadd(f[1], f[3])) ? ' で、たまたま線と同じ。' : `、線は $${T(f[2])}$。`}` }]),
    quiz: ask(2),
  });
  if (p.to === 'iqr') {
    addRange(b, f, c, F([0, 1, 2, 3, 4], undefined, ['range']));
    addIqr(b, f, c, F([0, 1, 2, 3, 4], 'box', ['iqr', 'range']));
    return b.done({ answer: `範囲 ${U(rangeOf(f), c)}、四分位範囲 ${U(iqrOf(f), c)}`, check: `目もりの数でも確かめる。1目もりが $${T(minor)}$ で、箱の長さは $${T(Math.round(V(iqrOf(f)) / minor))}$目もり分。$${T(minor)}×${T(Math.round(V(iqrOf(f)) / minor))}=${T(iqrOf(f))}$ で合う。`, doneGoal: '広さを読み取れた' });
  }
  return b.done({ answer: five5T(f, c), check: `小さい順になっているかを見る。${f.map((q) => `$${T(q)}$`).join('、')} と、小さくなる所はない。`, doneGoal: '5つの値を読み取れた' });
}
const rat = (v: number): Rat => Q(Math.round(v * 1e4), 1e4);

/* ---- 割合と人数 ---- */

const PART: Record<PartKey, { on: number[]; t: (f: Five, c: Ctx) => string }> = {
  le1: { on: [0], t: (f, c) => `${U(f[1], c)} 以下` },
  ge1: { on: [1, 2, 3], t: (f, c) => `${U(f[1], c)} 以上` },
  le2: { on: [0, 1], t: (f, c) => `${U(f[2], c)} 以下` },
  ge2: { on: [2, 3], t: (f, c) => `${U(f[2], c)} 以上` },
  le3: { on: [0, 1, 2], t: (f, c) => `${U(f[3], c)} 以下` },
  ge3: { on: [3], t: (f, c) => `${U(f[3], c)} 以上` },
  box: { on: [1, 2], t: (f, c) => `${U(f[1], c)} 以上 ${U(f[3], c)} 以下` },
};
export const partT = (p: PRate): string => PART[p.part].t(p.f, p.c);
/** 「人」「日」「みかん」につなげる言い方：12点以上の人 */
export const whoOf = (c: Ctx): string => (c.v === 'none' ? 'データ' : c.who);
const PARTN = ['ひげ（小さいほう）', '箱（小さいほう）', '箱（大きいほう）', 'ひげ（大きいほう）'];

export function solveRate(p: PRate): KitSolution {
  const b = steps(),
    { n, f, c } = p,
    on = PART[p.part].on,
    pct = on.length * 25,
    num = qdiv(qmul(Q(n), Q(pct)), Q(100)),
    exact = num.d === 1,
    near = Math.round(V(num)),
    w = whoOf(c),
    what = `${partT(p)}の${w}`,
    alt = `箱ひげ図と、${n}${c.c}を小さい順にならべた列。`;
  b.start(say(`${what}は、約何%？ 約何${c.c}？`), { label: '問題の図', desc: `$${n}$${c.c}分のデータの箱ひげ図。値の大きさではなく、${c.c === '人' ? '人数' : c.c === '日' ? '日数' : '個数'}に目を向ける`, goal: `${c.c === '人' ? '人' : 'データ'}が、どう分かれているかを見る`, fig: plot(f, { show: [0, 1, 2, 3, 4], alt: `箱ひげ図。${NAME5.map((q, k) => `${q} ${X(f[k])}`).join('、')}` }) });
  b.add(ctr(`100'%'÷4=25'%'`), {
    label: '4つに分けて見る',
    goal: '1つの部分に、約何%あるかを確かめる',
    desc: `箱ひげ図は、データを4つに分けた図。ひげ・箱の左・箱の右・ひげに、約 $25$%ずつある`,
    fig: linkFig(f, { n, c: c.c, alt: `${alt}4つの部分に、約25%ずつ` }),
    why: why('長さがちがうのに、なぜ同じ割合なの？', `四分位数は、${c.c === '人' ? '人数' : '個数'}が同じになるように切った所の値。**長さは、散らばり** を表している。`, [
      { play: [linkFig(f, { n, c: c.c, link: false, below: 'none', alt }), linkFig(f, { n, c: c.c, alt })] },
      { text: `下の列は、$${n}$${c.c}を小さい順にならべたもの。切れ目から線をひくと、4つとも同じくらいの${c.c === '人' ? '人数' : '個数'}になっている。` },
    ], '箱が長い所は「多い」のではなく「広く散らばっている」。'),
    quiz: [
      {
        q: '4つの部分の割合について、正しいのは？',
        ok: 'どれも約 $25$%で、同じくらい',
        ng: [
          { a: '長い部分ほど、割合が大きい', why: '長さは、値の散らばり。人数や個数ではないよ' },
          { a: '箱の中のほうが、ひげより多い', why: '箱は2つ、ひげも2つ。1つずつくらべてみよう' },
        ],
      },
    ],
  });
  b.add(say(`${what}：${on.length === 1 ? PARTN[on[0]] : `$${on.length}$つの部分`}`), {
    label: 'あてはまる部分をさがす',
    goal: `${what}が、図のどこかを見つける`,
    desc: `${partT(p)}は、図では${p.part === 'box' ? '箱の中' : `${N5(Number(p.part[2]))}より${p.part.startsWith('ge') ? '右' : '左'}`}。4つのうち $${on.length}$つの部分`,
    fig: linkFig(f, { n, c: c.c, on, alt: `${alt}あてはまる部分に色がついている` }),
    why: why('どちらがわを見ればいいの？', '目もりは右へいくほど大きい。「以上」は右がわ、「以下」は左がわ。', [{ fig: linkFig(f, { n, c: c.c, on, alt: `${alt}あてはまる部分に色がついている` }) }, { text: `${p.part === 'box' ? `${U(f[1], c)} は箱の左はし、${U(f[3], c)} は箱の右はし。その間が、箱の中。` : `${U(f[Number(p.part[2])], c)} は${NAME5[Number(p.part[2])]}。${p.part.startsWith('ge') ? 'そこから右' : 'そこから左'}に、色のついた部分が $${on.length}$つある。`}` }]),
  });
  b.add(ctr(on.length === 1 ? `"約"25'%'` : `25'%'×${on.length}=${pct}'%'`), {
    label: '割合を求める',
    goal: '約 $25$%が、いくつ分かを数える',
    desc: `約 $25$%が $${on.length}$つ分だから、約 $${pct}$%`,
    fig: linkFig(f, { n, c: c.c, on, foot: `${wd('約')}${pct}'%'`, alt: `${alt}合わせて約${pct}%` }),
    quiz: chooseVal(`${what}は、約何%？`, `$${pct}'%'$`, [
      [`$${100 - pct}'%'$`, '反対がわの割合だよ。「以上」か「以下」かを、もう1回見よう'],
      [`$25'%'$`, 'あてはまる部分は、1つだけかな'],
      [`$50'%'$`, 'あてはまる部分が、いくつあるか数えよう'],
      [`$75'%'$`, 'あてはまる部分が、いくつあるか数えよう'],
    ]),
  });
  b.add(eq(`${n}×[${pct}/100]`, exact ? T(num) : `${T(num)}`), {
    label: c.c === '人' ? '人数になおす' : `${c.c === '日' ? '日数' : '個数'}になおす`,
    goal: `全部で $${n}$${c.c}のうちの、約 $${pct}$%を求める`,
    desc: exact ? `$${n}$${c.c}の $${pct}$%は $${near}$${c.c}` : `$${n}$${c.c}の $${pct}$%は $${T(num)}$${c.c}分。だから、約 $${near}$${c.c}`,
    fig: linkFig(f, { n, c: c.c, on, foot: `${wd('約')}${near}${wd(c.c)}`, alt: `${alt}色のついた所は約${near}${c.c}` }),
    why: why('なぜ「約」がつくの？', `ちょうど4等分できるとはかぎらない。切れ目の${w === '人' ? '人' : 'データ'}や、同じ値の${w === '人' ? '人' : 'データ'}もあるから。`, [{ fig: linkFig(f, { n, c: c.c, on, below: 'count', alt: `${alt}4つの組の数が書いてある` }) }, { text: `$${n}$${c.c}を実際に4つに分けると、上の図のようになる。` }]),
    quiz: chooseVal(`それは、約何${c.c}？`, `$${near}$`, [
      [`$${n - near}$`, '反対がわの数になっているよ'],
      [`$${pct}$`, `それは%の数。$${n}$${c.c}のうちの $${pct}$%を計算しよう`],
      [`$${Math.round(n / 4)}$`, '4つのうちの、いくつ分かな'],
      [`$${Math.round(n / 2)}$`, '4つのうちの、いくつ分かな'],
      [`$${Math.round((n * 3) / 4)}$`, '4つのうちの、いくつ分かな'],
    ]),
  });
  return b.done({ answer: `約 $${pct}$%、約 $${near}$${c.c}`, check: `残りの部分は約 $${100 - pct}$%で、約 $${n - near}$${c.c}。$${near}+${n - near}=${n}$ で、全部の数と合う。`, doneGoal: '割合と数がわかった' });
}

/* ---- 2つをくらべる ---- */

const AB: readonly Pen[] = ['a', 'c'];
const sgn = (a: Rat, b: Rat): number => Math.sign(cmpQ(a, b));
/** 全体の傾向。1 なら1つめ、−1 なら2つめが大きい、0 はどちらとも言えない */
export function tend(A: Five, B: Five): { d: number; mixed: boolean } {
  const s = [1, 2, 3].map((k) => sgn(A[k], B[k])),
    up = s.some((x) => x > 0),
    down = s.some((x) => x < 0);
  if (up && down) return { d: 0, mixed: true };
  return { d: up ? 1 : down ? -1 : 0, mixed: false };
}
export function twoFig(A: Five, B: Five, c: Ctx, o: { show?: readonly number[]; span?: 'range' | 'iqr'; only?: 0 | 1; hot?: Part; guide?: { v: number; pen: Pen }; alt?: string } = {}): Scene {
  const mk = (i: 0 | 1, f: Five): Row => ({ id: i ? 'B' : 'A', name: c.ab[i], f, pen: AB[i], show: o.show, hot: o.hot, ...(o.span && (o.only === undefined || o.only >= i) ? { span: o.span, spanV: T(o.span === 'range' ? rangeOf(f) : iqrOf(f)) } : {}) });
  return rows([mk(0, A), mk(1, B)], `${c.ab[0]}と${c.ab[1]}の箱ひげ図をならべた図。${c.ab[0]}は ${A.map(X).join('、')}、${c.ab[1]}は ${B.map(X).join('、')}${o.alt ?? ''}`, { guide: o.guide });
}
const nm = (c: Ctx, i: number): string => `#${AB[i]}{${c.ab[i]}}`;
function pairFig(A: Data, B: Data, c: Ctx): Scene {
  const a = cards(A, 0, { pre: 'A', y: 12, noName: true }),
    b = cards(B, 0, { pre: 'B', y: a.h + 22, noName: true });
  return paper([txt('ta', [0, -8], wd(c.ab[0]), { size: 14, bold: true, pen: 'a', anchor: 'l' }), ...a.els, txt('tb', [0, -(a.h + 18)], wd(c.ab[1]), { size: 14, bold: true, pen: 'c', anchor: 'l' }), ...b.els], b.h + 4, `${c.ab[0]}と${c.ab[1]}のデータのカード`);
}

export function solveTwo(p: PTwo): KitSolution {
  const b = steps(),
    { A, B, c, to } = p,
    fs = [A, B];
  const goal = to === 'high' ? `どちらのほうが${c.hi}傾向かを調べる` : 'どちらのほうが散らばっているかを調べる';
  if (p.DA && p.DB) {
    b.start([say(`${nm(c, 0)}：$${p.DA.n}$${c.c}`), say(`${nm(c, 1)}：$${p.DB.n}$${c.c}`)], { label: '2つのデータ', desc: 'ばらばらの数のままでは、くらべにくい。それぞれを箱ひげ図にする', goal, fig: pairFig(p.DA, p.DB, c) });
    [p.DA, p.DB].forEach((D, i) => quart(b, D, { c, fold: c.ab[i], fig: (s) => rawFig(D, { ...s, pre: i ? 'B' : 'A' }, `${c.ab[i]}。`) }));
    b.add(fs.map((f, i) => say(`${nm(c, i)}：${f.map((q) => `$${T(q)}$`).join('、')}`)), {
      label: '箱ひげ図をならべる',
      goal: '同じ目もりの上に、2つの箱ひげ図をかく',
      desc: '最小値・第1四分位数・中央値・第3四分位数・最大値を、同じ目もりの上にとった',
      fig: twoFig(A, B, c),
      why: why('なぜ、同じ目もりにならべるの？', '目もりがそろっていないと、箱の場所や長さを、そのままくらべられないから。', [{ fig: twoFig(A, B, c) }, { text: p.DA.n === p.DB.n ? `どちらも $${p.DA.n}$${c.c}。もし数がちがっていても、箱ひげ図なら、割合でくらべられる。` : `$${p.DA.n}$${c.c}と $${p.DB.n}$${c.c}で、数がちがう。それでも、箱ひげ図なら、割合でくらべられる。` }]),
    });
  } else
    b.start(fs.map((f, i) => say(`${nm(c, i)}：${f.map((q) => `$${T(q)}$`).join('、')}`)), { label: '2つの箱ひげ図', desc: '同じ目もりの上にならんでいる。箱の場所と、箱の長さに目を向ける', goal, fig: twoFig(A, B, c) });

  if (to === 'high') {
    const d = sgn(A[2], B[2]),
      t = tend(A, B),
      big = t.d > 0 ? 0 : 1,
      m = d >= 0 ? 0 : 1;
    b.add(say(`${N5(2)}：${nm(c, 0)} $${T(A[2])}$、${nm(c, 1)} $${T(B[2])}$`), {
      label: '中央値をくらべる',
      goal: '真ん中の値を、くらべる',
      desc: d ? `${N5(2)}は、${nm(c, m)}のほうが $${T(qsub(fs[m][2], fs[1 - m][2]))}$ 大きい` : `${N5(2)}は、どちらも ${U(A[2], c)} で同じ`,
      fig: twoFig(A, B, c, { show: [2], hot: 'med' }),
      why: why('なぜ、最大値でくらべないの？', '最大値は、**たった1つ** の値。全体のようすは、真ん中の値や箱の場所に表れる。', [{ fig: twoFig(A, B, c, { show: [2, 4] }) }, { text: `最大値は ${c.ab[0]}が $${T(A[4])}$、${c.ab[1]}が $${T(B[4])}$。中央値は $${T(A[2])}$ と $${T(B[2])}$。${d && sgn(A[4], B[4]) === -d ? 'この2つでは、最大値だけで決めると、反対の答えになってしまう。' : '1つの値だけでなく、全体を見て決めよう。'}` }]),
      quiz: [{ q: '全体の傾向をくらべたい。まず、どこを見る？', ok: '中央値', ng: [{ a: '最大値だけ', why: '最大値は、たった1つの値。全体のようすとはかぎらないよ' }, { a: '箱の長さ', why: '箱の長さは、散らばりを表しているよ' }] }],
    });
    b.group({ label: '箱の場所をくらべる', goal: '第1四分位数と第3四分位数も、くらべる', desc: t.mixed ? '四分位数によって、大きいほうがちがう' : t.d ? `箱が、${nm(c, big)}のほうが大きいほうによっている` : '3つの四分位数が、ぜんぶ同じ', quiz: [] });
    ([1, 3] as const).forEach((k) => {
      const s = sgn(A[k], B[k]);
      b.step(say(`${N5(k)}：${nm(c, 0)} $${T(A[k])}$、${nm(c, 1)} $${T(B[k])}$`), { label: `${NAME5[k]}をくらべる`, desc: s ? `${N5(k)}は、${nm(c, s > 0 ? 0 : 1)}のほうが大きい` : `${N5(k)}は、同じ`, fig: twoFig(A, B, c, { show: k === 1 ? [1] : [1, 3], hot: 'box' }) });
    });
    const ans = t.d ? `${c.ab[big]}のほうが、${c.hi}傾向がある` : t.mixed ? `どちらのほうが${c.hi}とは、言い切れない` : `${c.hi}傾向に、ちがいは見られない`;
    const wins = [1, 2, 3].filter((k) => t.d && sgn(A[k], B[k]) === t.d),
      ground = t.d ? wins.map((k) => `${N5(k)}（$${T(fs[big][k])}$ と $${T(fs[1 - big][k])}$）`).join('、') : '';
    b.add(say(ans), {
      label: '根拠をつけてまとめる',
      goal: 'くらべた値を根拠にして、傾向を言う',
      desc: t.d ? `${ground}が、${nm(c, big)}のほうが大きい。だから、${ans}` : t.mixed ? `${[1, 2, 3].map((k) => `${NAME5[k]}は${sgn(A[k], B[k]) ? `${c.ab[sgn(A[k], B[k]) > 0 ? 0 : 1]}が大きい` : '同じ'}`).join('、')}。大小が、そろっていない` : `四分位数が3つとも同じなので、${ans}`,
      fig: twoFig(A, B, c, { show: [1, 2, 3] }),
      why: why('なぜ「傾向がある」と言うの？', `${c.c === '人' ? '全員' : 'ぜんぶ'}がそうなのではなく、**全体としてそうなっている** という意味だから。`, [{ fig: twoFig(A, B, c) }, { text: V(A[0]) > V(B[4]) || V(B[0]) > V(A[4]) ? '2つの図は重なっていないので、この問題では全体がはっきり分かれている。' : `2つの図には、重なっている所がある。だから、1つずつくらべると、反対になる組もある。` }], '説明には、くらべた値を **根拠** として書く。「なんとなく右にあるから」では足りない。'),
      quiz: chooseVal2('根拠といっしょに、正しく言えているのは？', t.d ? `四分位数が、どれも${c.ab[1 - big]}${wins.length === 3 ? 'より大きい' : 'より大きいか同じだ'}から、${ans}` : ans, [
        t.d ? [`${c.ab[1 - big]}のほうが、${c.hi}傾向がある`, '3つの四分位数を、もう1回くらべよう'] : [`${c.ab[0]}のほうが、${c.hi}傾向がある`, '3つの四分位数が、そろって大きいかな'],
        t.d ? [`${c.ab[big]}は、どれも${c.ab[1 - big]}より大きい`, '図の重なっている所を見よう。「どれも」とは言えるかな'] : [`${c.ab[1]}のほうが、${c.hi}傾向がある`, '3つの四分位数が、そろって大きいかな'],
        ['最大値が大きいほうが、全体に大きい', '最大値は、たった1つの値だよ'],
      ].filter((x) => !(t.d && x[0].includes('どれも') && cmpQ(fs[big][0], fs[1 - big][4]) > 0)) as Ng[]),
    });
    return b.done({
      answer: t.d ? `${ans}。中央値は ${c.ab[0]}が ${U(A[2], c)}、${c.ab[1]}が ${U(B[2], c)} で、箱全体も${c.ab[big]}のほうが大きいほうにある` : `${ans}。${t.mixed ? '3つの四分位数の大小が、そろっていない' : '3つの四分位数が同じ'}`,
      check: `図で確かめる。${t.d ? `${c.ab[big]}の箱は、${c.ab[1 - big]}の箱より右によっている。` : '箱の場所が、はっきりどちらかによっていない。'}最大値や最小値だけで決めていないかも、見直そう。`,
      doneGoal: '傾向を説明できた',
    });
  }

  /* 散らばり */
  const q = fs.map(iqrOf),
    r = fs.map(rangeOf),
    dq = sgn(q[0], q[1]),
    dr = sgn(r[0], r[1]),
    big = (dq || dr) >= 0 ? 0 : 1;
  const wq = why('箱が長いと、何がわかるの？', '箱の中には、いつも真ん中の約半分がある。それが広い所に広がっていれば、**散らばりが大きい**。', [{ fig: twoFig(A, B, c, { span: 'iqr' }) }, { text: `箱の長さは $${T(q[0])}$ と $${T(q[1])}$。どちらも、約 $50$%のデータが入っているはば。` }], '箱が長いほうが「個数が多い」のではない。');
  b.group({
    label: '四分位範囲をくらべる',
    goal: '箱の長さをくらべる',
    desc: `四分位範囲は、${nm(c, 0)}が $${T(q[0])}$、${nm(c, 1)}が $${T(q[1])}$`,
    quiz: [{ q: '真ん中の約半分の散らばりは、何でくらべる？', ok: '四分位範囲（箱の長さ）', ng: [{ a: '中央値', why: '中央値は、真ん中の値。広がりは表していないよ' }, { a: '最大値', why: '最大値は、たった1つの値。広がりは表していないよ' }] }],
  });
  b.step(eq(`#a{"${c.ab[0]}"}`, `${subMx(A[3], A[1])}=${T(q[0])}`), { label: `${c.ab[0]}の四分位範囲`, desc: `${N5(3)} $${T(A[3])}$ から ${N5(1)} $${T(A[1])}$ をひく`, fig: twoFig(A, B, c, { span: 'iqr', only: 0 }) });
  b.step(eq(`#c{"${c.ab[1]}"}`, `${subMx(B[3], B[1])}=${T(q[1])}`), { label: `${c.ab[1]}の四分位範囲`, desc: `${N5(3)} $${T(B[3])}$ から ${N5(1)} $${T(B[1])}$ をひく`, fig: twoFig(A, B, c, { span: 'iqr' }), why: wq });
  b.group({ label: '範囲もくらべる', goal: 'はしからはしまでの広さも、くらべる', desc: `範囲は、${nm(c, 0)}が $${T(r[0])}$、${nm(c, 1)}が $${T(r[1])}$`, quiz: [] });
  b.step(fs.map((f, i) => eq(`#${AB[i]}{"${c.ab[i]}"}`, `${subMx(f[4], f[0])}=${T(r[i])}`)), {
    label: '範囲を求める',
    desc: '最大値から最小値をひく',
    fig: twoFig(A, B, c, { span: 'range' }),
    why: why('範囲だけで、くらべてはだめなの？', '範囲は、両はしの2つの値だけで決まる。1つだけかけはなれた値があると、大きくなってしまう。', [{ fig: twoFig(A, B, c, { span: 'range' }) }, { text: `範囲は $${T(r[0])}$ と $${T(r[1])}$、四分位範囲は $${T(q[0])}$ と $${T(q[1])}$。${dq && dr && dq !== dr ? 'この2つでは、範囲と四分位範囲で、大きいほうが入れかわっている。' : '両方を見ると、散らばりのようすがよくわかる。'}` }]),
  });
  const ans = dq ? `四分位範囲で見ると、${c.ab[big]}のほうが散らばりが大きい` : dr ? `四分位範囲は同じで、範囲は${c.ab[big]}のほうが大きい` : '四分位範囲も範囲も同じで、散らばりは同じくらい';
  b.add(say(ans), {
    label: '根拠をつけてまとめる',
    goal: '求めた広さを根拠にして、散らばりを言う',
    desc: dq ? `$${T(q[big])}$ は $${T(q[1 - big])}$ より大きいので、真ん中の約半分は${nm(c, big)}のほうが散らばっている${dr && dq !== dr ? `。ただし、範囲は${nm(c, 1 - big)}のほうが大きい` : ''}` : ans,
    fig: twoFig(A, B, c, { span: 'iqr', hot: 'box' }),
    why: why('根拠には、何を書けばいいの？', 'くらべた値の **名前と数** を書くと、ほかの人にも伝わる。', [{ text: `例：「${c.ab[0]}の四分位範囲は $${T(q[0])}$、${c.ab[1]}の四分位範囲は $${T(q[1])}$ だから、…」` }, { fig: twoFig(A, B, c, { span: 'iqr' }) }]),
    quiz: chooseVal2('正しく言えているのは？', ans, [
      dq ? [`四分位範囲で見ると、${c.ab[1 - big]}のほうが散らばりが大きい`, '四分位範囲の数が大きいほうが、散らばっているよ'] : [`四分位範囲で見ると、${c.ab[0]}のほうが散らばりが大きい`, '2つの四分位範囲の数を、もう1回見よう'],
      [`箱が長いので、${c.ab[big]}のほうが${c.c === '人' ? '人数' : '個数'}が多い`, '箱の中は、いつも約半分。長さは散らばりを表すよ'],
      [`箱が長いので、${c.ab[big]}のほうが${c.hi}`, '箱の長さは散らばり。大きさは、箱の場所でくらべるよ'],
    ]),
  });
  return b.done({ answer: `${ans}（四分位範囲は ${c.ab[0]}が ${U(q[0], c)}、${c.ab[1]}が ${U(q[1], c)}）`, check: `図で確かめる。${dq ? `${c.ab[big]}の箱のほうが長い。` : '2つの箱の長さは同じ。'}長さは「散らばり」で、${c.c === '人' ? '人数' : '個数'}の多さではない。`, doneGoal: '散らばりを説明できた' });
}

/* ---- 3か月をくらべる（たて向き） ---- */

export const MON = ['4月', '5月', '6月'] as const;
const MP: readonly Pen[] = ['a', 'a', 'a'];
export function monFig(fs: readonly Five[], c: Ctx, o: { show?: readonly number[]; notes?: readonly (string | null)[]; win?: readonly number[]; join?: number; hot?: Part } = {}): Scene {
  return columns(
    fs.map((f, i): Col => ({ id: `m${i}`, name: MON[i], f, pen: MP[i], show: o.show, hot: o.win ? (o.win.includes(i) ? (o.hot ?? 'box') : undefined) : o.hot, o: o.win && !o.win.includes(i) ? 0.45 : undefined, note: o.notes?.[i] ?? undefined, notePen: 'a' })),
    `たて向きの箱ひげ図が3つ（${c.t}）。${fs.map((f, i) => `${MON[i]}は ${f.map(X).join('、')}`).join('。')}`,
    { noted: true, join: o.join },
  );
}
/** 「中央値は、5月に大きくなり、6月は小さくなっている」のような、変わり方の文 */
function chgT(nm: string, x: number, y: number): string {
  if (x === y) return x ? `${nm}は、月ごとに${x > 0 ? '大きく' : '小さく'}なっている` : `${nm}は、3か月とも同じ`;
  return `${nm}は、5月に${x > 0 ? '大きくなり' : x < 0 ? '小さくなり' : '変わらず'}、6月は${y > 0 ? '大きくなっている' : y < 0 ? '小さくなっている' : '変わっていない'}`;
}
const chgAlts = (nm: string, msg: string): Ng[] => [[1, 1], [-1, -1], [1, -1], [-1, 1]].map(([x, y]): Ng => [chgT(nm, x, y), msg]);
export function solveMonths(p: PMonths): KitSolution {
  const b = steps(),
    { fs, c, to } = p;
  const by = (g: (f: Five) => Rat): { v: Rat[]; win: number[] } => {
    const v = fs.map(g),
      m = v.reduce((a, x) => (cmpQ(x, a) > 0 ? x : a));
    return { v, win: v.flatMap((x, i) => (qeq(x, m) ? [i] : [])) };
  };
  const names = (w: readonly number[]): string => w.map((i) => MON[i]).join('と');
  const goalT = { med: '中央値がいちばん大きい月を見つける', iqr: '四分位範囲がいちばん大きい月を見つける', range: '範囲がいちばん大きい月を見つける', chg: '3か月の変わり方を読み取る' }[to];
  b.start(fs.map((f, i) => say(`${MON[i]}：${f.map((q) => `$${T(q)}$`).join('、')}`)), { label: '3つの箱ひげ図', desc: 'たて向きの図。上へいくほど、値が大きい', goal: goalT, fig: monFig(fs, c) });
  const wrongMon = (w: readonly number[], other: readonly number[], msg: string): Ng[] => [...(other.join() !== w.join() ? [[names(other), msg] as Ng] : []), ...[0, 1, 2].map((i): Ng => [MON[i], msg])];
  if (to === 'med' || to === 'chg') {
    const M = by((f) => f[2]),
      mx = by((f) => f[4]);
    b.add(fs.map((f, i) => say(`${MON[i]}の${N5(2)}：$${T(f[2])}$`)), {
      label: '中央値を読む',
      goal: '箱の中の線を、3つともくらべる',
      desc: `${N5(2)}は、${fs.map((f, i) => `${MON[i]}が $${T(f[2])}$`).join('、')}`,
      fig: monFig(fs, c, { show: [2], hot: 'med' }),
      why: why('たて向きのときは、どう読むの？', '横向きの図を、左へ $90$° まわしただけ。上のひげの先が最大値、下のひげの先が最小値。', [{ fig: monFig(fs, c, { show: [0, 4] }) }, { text: '箱の下はしが第1四分位数、上はしが第3四分位数。読む順は、下から上へ。' }]),
      quiz: [{ q: '3つの月の、真ん中の値をくらべたい。どこを見る？', ok: '箱の中の線の高さ', ng: [{ a: '箱の長さ', why: '箱の長さは、散らばりを表しているよ' }, { a: '上のひげの先の高さ', why: 'そこは最大値。たった1つの値だよ' }] }],
    });
    if (to === 'med') {
      b.add(say(`${names(M.win)}の ${U(M.v[M.win[0]], c)} がいちばん大きい`), {
        label: 'いちばん大きい月を決める',
        goal: '中央値の大きさをくらべて、月を決める',
        desc: `$${M.v.map(T).join('$、$')}$ をくらべると、いちばん大きいのは${names(M.win)}`,
        fig: monFig(fs, c, { show: [2], win: M.win, hot: 'med' }),
        why: why('最大値がいちばん大きい月とは、ちがうの？', '中央値と最大値は、別の値。中央値は、その月の **真ん中** のようすを表す。', [{ fig: monFig(fs, c, { show: [2, 4] }) }, { text: `最大値がいちばん大きいのは${names(mx.win)}、中央値がいちばん大きいのは${names(M.win)}。${mx.win.join() === M.win.join() ? 'この3か月では同じ月だけれど、いつも同じとはかぎらない。' : 'ちがう月になっている。'}` }]),
        quiz: chooseVal2('中央値がいちばん大きい月は？', names(M.win), wrongMon(M.win, mx.win, '箱の中の線の高さを、もう1回くらべよう')),
      });
      return b.done({ answer: names(M.win), check: `${names(M.win)}は、データの約半分が ${U(M.v[M.win[0]], c)} 以上。ほかの月の線は、それより下にある。`, doneGoal: '月が決まった' });
    }
    const d1 = sgn(fs[1][2], fs[0][2]),
      d2 = sgn(fs[2][2], fs[1][2]);
    const chT = chgT('中央値', d1, d2),
      alts = chgAlts('中央値', '箱の中の線を、4月から順に、となりどうしでくらべよう');
    b.add(say(chT), {
      label: '中央値の変化を見る',
      goal: '中央値が、月ごとにどう変わるかを見る',
      desc: d1 || d2 ? `${N5(2)}は、$${T(fs[0][2])}$ → $${T(fs[1][2])}$ → $${T(fs[2][2])}$ と変わっている` : `${N5(2)}は、どの月も $${T(fs[0][2])}$`,
      fig: monFig(fs, c, { show: [2], join: 2 }),
      why: why('線でつなぐと、何がわかるの？', '時間の順にならんだ図では、中央値の動きが、**全体の動き** を表す。', [{ fig: monFig(fs, c, { join: 2 }) }, { text: '箱の場所も、いっしょに上下しているかを見ると、もっとはっきりする。' }]),
      quiz: chooseVal2('中央値の変化を、正しく言っているのは？', chT, alts),
    });
  }
  const g = to === 'range' ? rangeOf : iqrOf,
    G = by(g),
    other = by(to === 'range' ? iqrOf : rangeOf),
    k = to === 'range' ? '範囲' : '四分位範囲';
  b.add(
    fs.map((f, i) => eq(`"${MON[i]}"`, `${to === 'range' ? subMx(f[4], f[0]) : subMx(f[3], f[1])}=${T(G.v[i])}`)),
    {
      label: `${k}を求める`,
      goal: to === 'range' ? 'ひげの先から先までの長さを求める' : '箱の長さを求める',
      desc: `${to === 'range' ? `${N5(4)}から${N5(0)}` : `${N5(3)}から${N5(1)}`}をひくと、${fs.map((_, i) => `${MON[i]}は $${T(G.v[i])}$`).join('、')}`,
      fig: monFig(fs, c, { hot: to === 'range' ? 'whisk' : 'box', notes: G.v.map((v) => T(v)) }),
      why: why(`${k}は、図のどこの長さ？`, to === 'range' ? '下のひげの先から、上のひげの先まで。全体の広がりを表す。' : '箱の下はしから、上はしまで。**真ん中の約半分** の広がりを表す。', [{ fig: monFig(fs, c, { show: to === 'range' ? [0, 4] : [1, 3] }) }, { text: `4月なら $${to === 'range' ? subMx(fs[0][4], fs[0][0]) : subMx(fs[0][3], fs[0][1])}=${T(G.v[0])}$。` }]),
      quiz: chooseVal(`4月の${k}は、いくつ？`, `$${T(G.v[0])}$`, [
        [`$${T(other.v[0])}$`, to === 'range' ? 'それは四分位範囲。範囲は、ひげの先から先までだよ' : 'それは範囲。四分位範囲は、箱の長さだよ'],
        [`$${T(qsub(fs[0][2], fs[0][1]))}$`, 'ひかれる数が、中央値になっているよ'],
        [`$${T(fs[0][to === 'range' ? 4 : 3])}$`, 'その値から、小さいほうの値をひこう'],
      ]),
    },
  );
  const allSame = G.win.length === 3;
  if (to === 'chg') {
    const d1 = sgn(G.v[1], G.v[0]),
      d2 = sgn(G.v[2], G.v[1]),
      dq = sgn(G.v[2], G.v[0]),
      chT = chgT('四分位範囲', d1, d2);
    b.add(say(chT), {
      label: '散らばりの変化を見る',
      goal: '四分位範囲が、月ごとにどう変わるかを見る',
      desc: `${allSame ? `どの月も $${T(G.v[0])}$` : `$${G.v.map(T).join('$ → $')}$`}。${dq ? `4月とくらべて、6月の真ん中の約半分は、${dq > 0 ? '広く散らばっている' : 'せまい所に集まっている'}` : '4月と6月では、散らばりの大きさは同じ'}`,
      fig: monFig(fs, c, { notes: G.v.map((v) => T(v)), show: [1, 3] }),
      why: why('長い図の月は、データが多いの？', '長さは **散らばり**。データの個数とは関係がない。', [{ fig: monFig(fs, c, { notes: G.v.map((v) => T(v)), hot: 'box' }) }, { text: 'どの月も、箱の中には約 $50$%、ひげの1本には約 $25$%のデータがある。箱が長い月は、その約 $50$%が広い所に散らばっている。' }]),
      quiz: chooseVal2('四分位範囲の変化を、正しく言っているのは？', chT, chgAlts('四分位範囲', '箱の長さを、4月から順に、となりどうしでくらべよう')),
    });
    const d = sgn(fs[2][2], fs[0][2]);
    return b.done({ answer: `中央値は $${T(fs[0][2])}$ → $${T(fs[1][2])}$ → $${T(fs[2][2])}$ と変わった。四分位範囲は、${allSame ? `どの月も $${T(G.v[0])}$ で同じ` : `$${G.v.map((v) => T(v)).join('$ → $')}$ と変わった`}`, check: `4月と6月だけをくらべると、中央値は${d > 0 ? '6月のほうが大きい' : d < 0 ? '6月のほうが小さい' : '同じ'}。図の中の線の高さとも合う。`, doneGoal: '変わり方を読み取れた' });
  }
  b.add(say(allSame ? `${k}は、3か月とも同じ` : `${names(G.win)}の $${T(G.v[G.win[0]])}$ がいちばん大きい`), {
    label: 'いちばん大きい月を決める',
    goal: `${k}をくらべて、散らばりのちがいを見る`,
    desc: allSame ? '3か月とも、散らばりは同じくらい' : `${k}がいちばん大きいのは${names(G.win)}。${to === 'range' ? '全体が、いちばん広く散らばっている' : '真ん中の約半分が、いちばん広く散らばっている'}`,
    fig: monFig(fs, c, { notes: G.v.map((v) => T(v)), win: G.win, hot: to === 'range' ? 'whisk' : 'box' }),
    why: why('長い図の月は、データが多いの？', '長さは **散らばり**。データの個数とは関係がない。', [{ fig: monFig(fs, c, { notes: G.v.map((v) => T(v)) }) }, { text: `どの月も、箱の中には約 $50$%、ひげの1本には約 $25$%のデータがある。${allSame || other.win.length === 3 || other.win.join() === G.win.join() ? '' : `${to === 'range' ? '四分位範囲' : '範囲'}がいちばん大きいのは${names(other.win)}で、${k}とはちがう月になっている。`}` }]),
    quiz: allSame ? [] : chooseVal2(`${k}がいちばん大きい月は？`, names(G.win), wrongMon(G.win, other.win, `${to === 'range' ? 'ひげの先から先まで' : '箱'}の長さを、もう1回くらべよう`)),
  });
  return b.done({ answer: allSame ? '3か月とも同じ' : names(G.win), check: `図で確かめる。${allSame ? '3つの長さは同じ。' : `${names(G.win)}の${to === 'range' ? 'ひげの先から先まで' : '箱'}が、いちばん長い。`}`, doneGoal: '月が決まった' });
}
