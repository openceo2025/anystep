/* 箱ひげ図STEP の解説（1）：データから四分位数を求める・箱ひげ図をかく・もとのデータを考える。 */
import { Q, qadd, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { calc0, ctr, eq, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { plot, posFig, rows, type Look, type Part } from './figs.ts';
import type { PAdd, PBack, PFive, PGap, PPos, PRaw } from './model.ts';
import { addIqr, addRange, chooseVal2, listRows, quart, rawFig, type St } from './quart.ts';
import { cut, dataOf, fiveAlt, iqrOf, M5, N5, NAME5, one, posT, posT2, PT, rangeOf, T, U, V, X, type Ctx, type Data, type Five } from './stat.ts';

/* ---- データ → 四分位数・範囲・箱ひげ図 ---- */

const groupsT = (D: { n: number; cut: Data['cut'] }): string => {
  const c = D.cut,
    k = one(c.pos[1]) ? (c.h - 1) / 2 : c.h / 2;
  return `$${k}$個ずつ`;
};
const inBox = (D: Data): number => D.cut.pos[3].a - D.cut.pos[1].b + 1;

export function solveRaw(p: PRaw): KitSolution {
  const b = steps(),
    { D, c } = p,
    f = D.five;
  b.start(D.n <= 26 ? listRows(D.v.map(T)) : say(`$${D.n}$個のデータ`), {
    label: '問題のデータ',
    desc: `データは $${D.n}$個。カード1枚が、データ1つ`,
    goal: p.to === 'q' ? '小さい順にならべて、4つに分ける' : p.to === 'iqr' ? '四分位数を求めてから、広さを計算する' : '5つの値を求めて、箱ひげ図をかく',
    fig: rawFig(D, { stage: 0 }),
  });
  quart(b, D, { c });
  const last: St = { stage: 3, mark: [1, 2, 3], got: [0, 1, 2, 3, 4] };
  if (p.to === 'q')
    return b.done({
      answer: [1, 2, 3].map((k) => `${NAME5[k]} ${U(f[k], c)}`).join('、'),
      check: `カードの列を四分位数で切ると、${groupsT(D)}の4つの組に分かれている。${D.cut.odd ? '中央値のカードは、どの組にも入れない。' : ''}`,
      doneGoal: 'データを4つに分けられた',
    });
  if (p.to === 'iqr') {
    addRange(b, f, c, rawFig(D, { ...last, spans: ['range'] }));
    addIqr(b, f, c, rawFig(D, { ...last, spans: ['range', 'iqr'] }));
    return b.done({
      answer: `範囲 ${U(rangeOf(f), c)}、四分位範囲 ${U(iqrOf(f), c)}`,
      check: `逆にたすと、$${T(f[0])}+${PT(rangeOf(f))}=${T(f[4])}$（最大値）、$${T(f[1])}+${PT(iqrOf(f))}=${T(f[3])}$（第3四分位数）。どちらも合っている。`,
      doneGoal: '範囲と四分位範囲が求められた',
    });
  }
  draw(b, f, c, D);
  return b.done({
    answer: `${NAME5.map((n, k) => `${n} ${U(f[k], c)}`).join('、')} の箱ひげ図`,
    check: `数直線の上の点を数えると、$${D.n}$個のうち $${inBox(D)}$個が、第1四分位数から第3四分位数までにある。箱の中は、真ん中の約半分になっている。`,
    doneGoal: '箱ひげ図がかけた',
  });
}

const whyBox = (f: Five, D?: Data): Why =>
  why(
    '箱の中には、どのくらいのデータがあるの？',
    '箱の中は、第1四分位数から第3四分位数まで。4つに分けたうちの **真ん中の2つ** だから、全体の約 $50$%。',
    [
      { fig: plot(f, { D, hot: 'box', show: [1, 3], look: D ? (r) => (r >= D.cut.pos[1].b && r <= D.cut.pos[3].a ? { pen: 'e' } : { o: 0.45 }) : undefined, alt: '箱ひげ図。箱の部分が目立っている' }) },
      { text: D ? `$${D.n}$個のうち、箱の中にあるのは $${inBox(D)}$個（赤い点）。` : '左のひげに約 $25$%、箱に約 $50$%、右のひげに約 $25$%のデータがある。' },
    ],
    '箱が長いのは「個数が多い」ではなく「散らばっている」という意味。',
  );
const whyMed = (f: Five, c: Ctx): Why =>
  why(
    '箱の中の線は、平均値ではないの？',
    '箱の中の線は **中央値**。真ん中の順番にあるデータの値で、平均値とはちがう。',
    [{ fig: plot(f, { hot: 'med', show: [2], alt: '箱ひげ図。箱の中の線が目立っている' }) }, { text: `この箱では、線は箱の真ん中とはかぎらない。左がわの長さは $${T(qsub(f[2], f[1]))}$、右がわの長さは $${T(qsub(f[3], f[2]))}$。中央値 ${U(f[2], c)} の所にひく。` }],
    '平均値は、箱ひげ図に「＋」の印で書きそえることがある。書いていなければ、図からはわからない。',
  );
const whyEnds = (f: Five, c: Ctx): Why =>
  why('ひげは、どこまでのばすの？', 'ひげは、最小値と最大値 **ちょうど** までのばす。', [{ fig: plot(f, { hot: 'whisk', show: [0, 4], alt: '箱ひげ図。左右のひげが目立っている' }) }, { text: `左のひげの先は ${U(f[0], c)}、右のひげの先は ${U(f[4], c)}。目もりのはしまでのばすのではない。` }]);

/** 数直線の上に、箱ひげ図をかく手。D があれば、カードが点になって落ちる */
function draw(b: Builder, f: Five, c: Ctx, D?: Data): void {
  const P = (parts: readonly Part[], show: readonly number[], hot?: Part, note: string = ''): Scene => plot(f, { D, parts, show, hot, alt: `数直線${D ? 'と、データの点' : ''}。${note}` });
  b.group({
    label: '箱ひげ図をかく',
    goal: '求めた値を、数直線の上にとる',
    desc: `${N5(0)}と${N5(4)}にたての線、${N5(1)}から${N5(3)}までに箱をかいた`,
    quiz: [
      ...chooseVal2('箱の左はしと右はしは、どこにする？', `$${T(f[1])}$ と $${T(f[3])}$`, [
        [`$${T(f[0])}$ と $${T(f[4])}$`, 'そこは、ひげの先。箱は、真ん中の約半分が入る所だよ'],
        [`$${T(f[1])}$ と $${T(f[2])}$`, 'それだと、データの約4分の1しか入らないよ'],
        [`$${T(f[2])}$ と $${T(f[3])}$`, 'それだと、データの約4分の1しか入らないよ'],
      ]),
    ],
  });
  if (D) b.step(say(`データを、数直線の点にする`), { label: '目もりをとる', desc: `$${D.n}$個のデータを、数直線の上の点にした。同じ値は上に積む`, fig: P([], []) });
  b.step(say(`${N5(0)} $${T(f[0])}$、${N5(4)} $${T(f[4])}$`), { label: '両はしの線', desc: `${N5(0)} ${U(f[0], c)} と ${N5(4)} ${U(f[4], c)} の所に、短いたての線をひく`, fig: P(['ends'], [0, 4], undefined, `${X(f[0])} と ${X(f[4])} に短いたての線`), why: whyEnds(f, c) });
  b.step(say(`${N5(1)} $${T(f[1])}$、${N5(3)} $${T(f[3])}$`), { label: '箱をかく', desc: `${N5(1)} ${U(f[1], c)} から ${N5(3)} ${U(f[3], c)} までを、箱でかこむ`, fig: P(['ends', 'box'], [0, 1, 3, 4], 'box', `${X(f[1])} から ${X(f[3])} までに箱`), why: whyBox(f, D) });
  b.group({
    label: '中央値とひげをかく',
    goal: '箱の中の線と、ひげをかいて仕上げる',
    desc: `箱の中の ${N5(2)} に線をひいて、箱から両はしへひげをのばした`,
    quiz: [
      {
        q: '箱の中にひく線は、何の値？',
        ok: '中央値',
        ng: [
          { a: '平均値', why: '箱ひげ図は、データを4つに分けた図。真ん中で分ける値は何だったかな' },
          { a: '箱の長さの真ん中', why: '線の場所は、箱の形ではなく、データの順番で決まるよ' },
        ],
      },
    ],
  });
  b.step(say(`${N5(2)} $${T(f[2])}$`), { label: '中央値の線', desc: `${N5(2)} ${U(f[2], c)} の所に、箱の中の線をひく`, fig: P(['ends', 'box', 'med'], [0, 1, 2, 3, 4], 'med', `箱の中の ${X(f[2])} に線`), why: whyMed(f, c) });
  b.step(say(`ひげは $${T(f[0])}$ と $${T(f[4])}$ まで`), { label: 'ひげをかく', desc: '箱の左右から、両はしの線まで、ひげをのばす。これで完成', fig: P(['ends', 'whisk', 'box', 'med'], [0, 1, 2, 3, 4], undefined, `完成した箱ひげ図。${fiveAlt(f)}`) });
}

/* ---- 5つの値 → 図・範囲・四分位範囲 ---- */

export function solveFive(p: PFive): KitSolution {
  const b = steps(),
    { f, c } = p,
    ls = [say(`${N5(0)} $${T(f[0])}$、${N5(1)} $${T(f[1])}$`), say(`${N5(2)} $${T(f[2])}$、${N5(3)} $${T(f[3])}$、${N5(4)} $${T(f[4])}$`)];
  if (p.to === 'box') {
    b.start(ls, { label: '5つの値', desc: '5つの値が全部入るように、数直線の目もりをとる', goal: '5つの値を、数直線の上にとる', fig: plot(f, { parts: [], alt: '目もりだけの数直線' }) });
    draw(b, f, c);
    return b.done({
      answer: `箱は $${T(f[1])}$ から $${T(f[3])}$、中の線は $${T(f[2])}$、ひげは $${T(f[0])}$ と $${T(f[4])}$ まで`,
      check: `左から、ひげの先・箱のはし・中の線・箱のはし・ひげの先 の順に読むと、${f.map((q) => `$${T(q)}$`).join('、')}。もとの5つの値と同じ。`,
      doneGoal: '箱ひげ図がかけた',
    });
  }
  b.start(ls, { label: '5つの値', desc: '範囲ははしからはしまで、四分位範囲は箱の長さ', goal: '範囲と四分位範囲を求める', fig: plot(f, { show: [0, 1, 2, 3, 4], alt: `箱ひげ図。${fiveAlt(f)}` }) });
  addRange(b, f, c, plot(f, { show: [0, 1, 2, 3, 4], spans: ['range'], spanV: { range: T(rangeOf(f)) }, alt: `箱ひげ図。範囲 ${X(rangeOf(f))} の矢印がついている` }));
  addIqr(b, f, c, plot(f, { show: [0, 1, 2, 3, 4], spans: ['iqr', 'range'], spanV: { range: T(rangeOf(f)), iqr: T(iqrOf(f)) }, hot: 'box', alt: `箱ひげ図。範囲 ${X(rangeOf(f))} と、四分位範囲 ${X(iqrOf(f))} の矢印がついている` }));
  return b.done({
    answer: `範囲 ${U(rangeOf(f), c)}、四分位範囲 ${U(iqrOf(f), c)}`,
    check: `逆にたすと、$${T(f[0])}+${PT(rangeOf(f))}=${T(f[4])}$（最大値）、$${T(f[1])}+${PT(iqrOf(f))}=${T(f[3])}$（第3四分位数）。どちらも合っている。`,
    doneGoal: '範囲と四分位範囲が求められた',
  });
}

/* ---- 何番目か ---- */

/** n 個の列だけで考える「なぜ？」（値は使わない） */
export function solvePos(p: PPos): KitSolution {
  const b = steps(),
    n = p.n,
    c = cut(n),
    h = c.h,
    alt = `${n}個を小さい順に1列にならべた図`;
  b.start(say(`小さい順にならべた $${n}$個`), { label: '問題', desc: `$${n}$個のデータが、小さい順にならんでいる`, goal: '四分位数が何番目かを求める', fig: posFig(n, 1, [], alt) });
  b.add(ctr(c.odd ? `(${n}+1)÷2=#e{${c.pos[2].a}}` : `${n}÷2=${h}`), {
    label: '中央値の場所',
    goal: '左右に同じ個数が残る所をさがす',
    desc: c.odd ? `個数が奇数だから、真ん中は1つ。${N5(2)}は ${posT(c.pos[2])}` : `個数が偶数だから、真ん中は $${h}$番目と $${h + 1}$番目の間。${N5(2)}は、その2つの平均`,
    fig: posFig(n, 1, [2], `${alt}。真ん中に色がついている`),
    why: why(c.odd ? 'なぜ、1をたしてから2でわるの？' : 'なぜ、真ん中が2つあるの？', '真ん中は、左と右に **同じ個数** が残る所。', [
      { play: [posFig(n, 1, [2], alt), posFig(n, 2, [2], `${alt}。真ん中で分けてある`)] },
      { text: c.odd ? `$${c.pos[2].a}$番目の左には $${h}$個、右にも $${h}$個ある。$${n}÷2=${T(Q(n * 5, 10))}$ のままでは、何番目か決まらない。` : `$${h}$番目まででちょうど半分。だから、真ん中は $${h}$番目と $${h + 1}$番目の間になる。` },
    ]),
    quiz: chooseVal2(`$${n}$個のデータの中央値は、何番目？`, posT2(c.pos[2]), [
      [c.odd ? `$${h}$番目と $${h + 1}$番目の平均` : `$${h}$番目`, c.odd ? '個数が奇数のときは、真ん中は1つだけだよ' : '左に残る個数と、右に残る個数をくらべてみよう'],
      [c.odd ? `$${h}$番目` : `$${h + 1}$番目`, '左に残る個数と、右に残る個数をくらべてみよう'],
      [c.odd ? `$${h + 2}$番目` : `$${h + 1}$番目と $${h + 2}$番目の平均`, '左に残る個数と、右に残る個数をくらべてみよう'],
    ]),
  });
  b.add(say(c.odd ? `$${c.pos[2].a}$番目をのぞいて、$${h}$個ずつ` : `ちょうど $${h}$個ずつ`), {
    label: '前半と後半に分ける',
    goal: '同じ個数の、前半と後半に分ける',
    desc: `前半は $1$〜$${h}$番目、後半は $${n - h + 1}$〜$${n}$番目`,
    fig: posFig(n, 2, [2], `${alt}。前半と後半に、${h}個ずつ分けてある`),
    why: why(c.odd ? '中央値は、なぜ前半にも後半にも入れないの？' : '真ん中の2つは、のぞかなくていいの？', c.odd ? '真ん中の1個をのぞくと、前半と後半が **同じ個数** になるから。' : '個数が偶数なら、何ものぞかなくても **同じ個数** に分けられる。', [
      { text: c.odd ? `$${n}-1=${n - 1}$、$${n - 1}÷2=${h}$。のぞかないと、$${h + 1}$個と $${h}$個になってしまう。` : `$${h}+${h}=${n}$。真ん中の線は、データとデータの間を通っている。` },
      { fig: posFig(n, 2, [2], alt) },
    ]),
  });
  ([1, 3] as const).forEach((k) => {
    const P = c.pos[k],
      half = k === 1 ? '前半' : '後半',
      in1 = h % 2 ? (h + 1) / 2 : h / 2;
    b.add(k === 1 ? say(`${half} $${h}$個の真ん中は ${posT(P)}`) : ctr(h % 2 ? `${n - h}+${in1}=#d{${P.a}}` : `${n - h}+${in1}=#d{${P.a}}, ${n - h}+${in1 + 1}=#d{${P.b}}`), {
      label: `${NAME5[k]}の場所`,
      goal: `${half}の真ん中が、何番目かを求める`,
      desc: k === 1 ? `前半 $${h}$個の真ん中だから、${N5(1)}は ${posT2(P)}` : `後半の前に $${n - h}$個ある。後半の中の番目にたして、${N5(3)}は ${posT2(P)}`,
      fig: posFig(n, k === 1 ? 2 : 3, k === 1 ? [2, 1] : [2, 1, 3], `${alt}。${NAME5[k]}の場所に色がついている`),
      why:
        k === 1
          ? why('なぜ、前半の真ん中なの？', '半分にしたものを、もう1回半分にすると **4つ** に分かれる。その1つめの切れ目だから。', [{ play: [posFig(n, 1, [2], alt), posFig(n, 2, [2, 1], alt), posFig(n, 3, [2, 1, 3], alt)] }, { text: `4つの組は、どれも ${groupsT({ n, cut: c })}になる。` }])
          : why('右から数えてもいいの？', '列は左右で同じ形。右はしから数えても、同じ場所になる。', [{ text: `第1四分位数が左から ${posT(c.pos[1])} だから、第3四分位数は右から ${posT(c.pos[1])}。左から数えると ${posT(P)}。` }, { fig: posFig(n, 3, [1, 3], `${alt}。左右が同じ形になっている`) }]),
      quiz: chooseVal2(`${NAME5[k]}は、小さいほうから何番目？`, posT2(P), [
        k === 3 && [h % 2 ? `$${in1}$番目` : `$${in1}$番目と $${in1 + 1}$番目の平均`, 'それは「後半の中で」何番目か。全体で何番目かを答えよう'],
        [one(P) ? `$${P.a}$番目と $${P.a + 1}$番目の平均` : `$${P.a}$番目`, `${half}の個数は、奇数か偶数かを確かめよう`],
        [one(P) ? `$${P.a + (k === 1 ? 1 : -1)}$番目` : `$${P.b}$番目`, `${half}の両はしから、同じ個数ずつ数えてみよう`],
      ]),
    });
  });
  return b.done({
    answer: [1, 2, 3].map((k) => `${NAME5[k]}は ${posT2(c.pos[k])}`).join('、'),
    check: `四分位数で切ると、${groupsT({ n, cut: c })}の4つの組になる。${4 * (one(c.pos[1]) ? (h - 1) / 2 : h / 2) === n ? '' : `切れ目にあたるデータをたすと、ちょうど $${n}$個。`}`,
    doneGoal: '四分位数の場所がわかった',
  });
}

/* ---- 1つ加える・1つ直す ---- */

export function solveAdd(p: PAdd): KitSolution {
  const b = steps(),
    { D, E, c, neu, old, at: ix } = p,
    f = D.five,
    g = E.five,
    fix = old !== null,
    what = fix ? `の $${T(old!)}$ を $${T(neu)}$ に直す` : `に $${T(neu)}$ を加える`;
  b.start(D.n <= 26 ? listRows(D.v.map(T)) : say(`$${D.n}$個のデータ`), {
    label: 'もとのデータ',
    desc: `このデータ${what}と、箱ひげ図がどう変わるかを調べる`,
    goal: 'まず、もとのデータの四分位数を求める',
    fig: rawFig(D, { stage: 0, look: fix ? (r) => (r === ix + 1 ? { pen: 'e', hot: true } : {}) : undefined }),
  });
  quart(b, D, { c, fold: 'もと', goal: 'もとのデータの四分位数を求める' });
  b.add(fix ? ctr(`${T(old!)}"　→　"#e{${T(neu)}}`) : say(`新しい値 $#e{${T(neu)}}$ が入る`), {
    label: fix ? '値を直す' : '値を1つ加える',
    goal: '新しいデータにする',
    desc: fix ? `$${T(old!)}$ を $${T(neu)}$ に直した。個数は $${E.n}$個のまま` : `$${T(neu)}$ を加えたので、個数は $${D.n}$個から $${E.n}$個になった`,
    fig: rawFig(E, { stage: 0, look: (r) => (r === ix + 1 ? { pen: 'e', hot: true } : {}) }),
    why: why('もとの四分位数を、そのまま使えないの？', fix ? '値が変わると、**ならぶ順番** が変わることがある。' : '個数が変わると、**真ん中の場所** が変わるから。', [
      fix ? { text: `$${T(neu)}$ は、小さい順で ${rank(E, ix)}番目。もとの $${T(old!)}$ は ${rank(D, ix)}番目だった。${rank(E, ix) === rank(D, ix) ? '順番は同じだけれど、値が変わったので、四分位数の計算に使う所か確かめる。' : 'だから、ほかの値の番目もずれる。'}` } : { text: `$${D.n}$個の中央値は ${posT2(D.cut.pos[2])}。$${E.n}$個では ${posT2(E.cut.pos[2])}になる。` },
      { play: [posFig(D.n, 3, [1, 2, 3], `${D.n}個の列の四分位数の場所`), posFig(E.n, 3, [1, 2, 3], `${E.n}個の列の四分位数の場所`)] },
    ]),
  });
  quart(b, E, { c, fold: '変えたあと', goal: '新しいデータの四分位数を求める' });
  const R = (s?: 'range' | 'iqr'): Scene =>
    rows(
      [
        { id: 'A', name: 'もと', f, pen: 'a', show: s ? undefined : [0, 1, 2, 3, 4], span: s, spanV: s && T(s === 'range' ? rangeOf(f) : iqrOf(f)) },
        { id: 'B', name: 'あと', f: g, pen: 'c', show: s ? undefined : [0, 1, 2, 3, 4], span: s, spanV: s && T(s === 'range' ? rangeOf(g) : iqrOf(g)) },
      ],
      `もとの箱ひげ図と、変えたあとの箱ひげ図をならべた図${s === 'range' ? '。範囲の矢印つき' : s === 'iqr' ? '。四分位範囲の矢印つき' : ''}`,
    );
  const moved = [0, 1, 2, 3, 4].filter((k) => !qeq(f[k], g[k])),
    r0 = rangeOf(f),
    r1 = rangeOf(g),
    q0 = iqrOf(f),
    q1 = iqrOf(g);
  const names = (ks: readonly number[]): string => ks.map((k) => NAME5[k]).join('・');
  const okT = moved.length ? names(moved) : 'どれも変わらない';
  b.add([say(`もと：${f.map((q) => `$${T(q)}$`).join('、')}`), say(`あと：${g.map((q) => `$${T(q)}$`).join('、')}`)], {
    label: '箱ひげ図をくらべる',
    goal: '2つの箱ひげ図をならべて、動いた所をさがす',
    desc: moved.length ? `変わったのは、${moved.map((k) => N5(k)).join('・')}` : '5つの値は、どれも変わらなかった',
    fig: R(),
    why: why('1つ変えただけで、何か所も動くの？', '箱ひげ図は、決まった順番の値だけでできている。順番がずれると、使う値もずれる。', [{ fig: R() }, { text: moved.length === 5 ? '今回は、5つの値がぜんぶ動いた。' : moved.length ? `動かなかったのは、${names([0, 1, 2, 3, 4].filter((k) => !moved.includes(k)))}。` : '四分位数の計算に使う所が変わらなければ、図も変わらない。' }]),
    quiz: chooseVal2('5つの値のうち、変わったのは？', okT, [
      [names([4]), 'ほかの値も、もとの値とくらべてみよう'],
      ['どれも変わらない', '新しい5つの値を、もとの値と1つずつくらべよう'],
      [names([1, 2, 3]), '最小値と最大値も、もとの値と1つずつくらべよう'],
      [names([2]), 'ほかの値も、もとの値とくらべてみよう'],
      [names([0, 1, 2, 3, 4]), '変わっていない値もあるよ。1つずつくらべよう'],
    ]),
  });
  const ch = (a: Rat, z: Rat): string => (qeq(a, z) ? `$${T(a)}$ のまま` : `$${T(a)}$ から $${T(z)}$ になった`);
  b.group({
    label: '散らばりの変化を見る',
    goal: '範囲と四分位範囲の変わり方をくらべる',
    desc: `範囲は ${ch(r0, r1)}、四分位範囲は ${ch(q0, q1)}`,
    quiz: [],
  });
  b.step([eq('"範囲（もと）"', `${T(f[4])}-${PT(f[0])}=${T(r0)}`), eq('"範囲（あと）"', `${T(g[4])}-${PT(g[0])}=${T(r1)}`)], { label: '範囲の変化', desc: `範囲は ${ch(r0, r1)}`, fig: R('range') });
  const big = V(r0) > 0 && Math.abs(V(r1) - V(r0)) >= 0.5 * V(r0) && Math.abs(V(q1) - V(q0)) < Math.abs(V(r1) - V(r0)) / 2;
  b.step([eq('"もと"', `${T(f[3])}-${PT(f[1])}=${T(q0)}`), eq('"あと"', `${T(g[3])}-${PT(g[1])}=${T(q1)}`)], {
    label: '四分位範囲の変化',
    desc: `四分位範囲は ${ch(q0, q1)}${big ? '。範囲ほどは変わらない' : ''}`,
    fig: R('iqr'),
    why: why(
      big ? 'なぜ、四分位範囲はあまり変わらないの？' : '範囲と四分位範囲、どちらを見ればいいの？',
      '範囲は両はしの2つの値だけで決まる。四分位範囲は、はしの値を使わないので、かけはなれた値のえいきょうを受けにくい。',
      [{ play: [R('range'), R('iqr')] }, { text: `範囲の変化は $${T(qsub(r1, r0))}$、四分位範囲の変化は $${T(qsub(q1, q0))}$。${big ? `$${T(neu)}$ のように、ほかからはなれた値が入ると、このちがいがよく見える。` : 'かけはなれた値があるときは、四分位範囲で散らばりを見るとよい。'}` }],
    ),
  });
  return b.done({
    answer: `${NAME5.map((n, k) => `${n} ${U(g[k], c)}`).join('、')}（四分位範囲 ${U(q1, c)}）`,
    check: `新しい列でも、四分位数で切ると${groupsT(E)}の4つの組になる。${moved.includes(4) || moved.includes(0) ? '範囲が変わったのは、はしの値が変わったから。' : 'はしの値は変わらないので、範囲も同じ。'}`,
    doneGoal: '箱ひげ図の変化がわかった',
  });
}
/** 打った順の番号 i の値は、小さい順で何番目か */
const rank = (D: Data, i: number): string => `$${D.ord.indexOf(i) + 1}$`;

/* ---- 1つの値が x のデータ ---- */

export function solveBack(p: PBack): KitSolution {
  const b = steps(),
    { known: K, n, k2: k, t, c, ix, sol } = p,
    pos = cut(n).pos[k],
    nm = NAME5[k];
  /** x にその値を入れたときのデータ（カードの文字は x のまま） */
  const put = (v: Rat): Data => dataOf([...K.v.slice(0, ix), v, ...K.v.slice(ix)]);
  const far = Q(1),
    DL = put(qsub(K.s[0], far)),
    DR = put(qadd(K.s[K.n - 1], far)),
    DS = put(sol.v);
  const label = (D: Data) => (i: number) => (i === ix ? 'x' : T(D.v[i]));
  const fig = (D: Data, stage: 0 | 1, o: { mark?: boolean; got?: boolean } = {}): Scene =>
    rawFig(D, { stage, label: label(D), mark: o.mark ? [k] : [], got: [k], five: o.got ? undefined : DS.five, look: (r) => ((stage === 0 ? r - 1 : D.ord[r - 1]) === ix ? { pen: 'c', hot: true } : {}) as Look });
  b.start([...listRows(put(sol.v).v.map((q, i) => (i === ix ? '#c{x}' : T(q)))), eq(M5(k), T(t))], {
    label: '問題のデータ',
    desc: `$${n}$個のうち、1つが $#c{x}$。${N5(k)}が ${U(t, c)} になる $#c{x}$ をさがす`,
    goal: `${nm}が ${U(t, c)} になる x を求める`.replace(/\bx\b/, '$x$'),
    fig: fig(DS, 0, { got: true }),
  });
  b.add(say(`${N5(k)}は、小さいほうから ${posT2(pos)}`), {
    label: 'x 以外をならべる',
    goal: '$x$ 以外を小さい順にならべて、使う場所を決める',
    desc: `わかっている $${n - 1}$個を小さい順にならべた。$#c{x}$ は場所がわからないので、右はしに置いておく`,
    fig: fig(DR, 1),
    why: why(`${nm}は、なぜ ${posT(pos)}なの？`.replace(/\$/g, ''), `$x$ も入れて、個数は $${n}$個。四分位数の場所は、個数だけで決まる。`, [{ fig: posFig(n, k === 2 ? 1 : 2, k === 2 ? [2] : [2, k], `${n}個の列で、${nm}の場所に色がついている`) }, { text: '$x$ をぬいた個数で数えないように注意しよう。' }]),
    quiz: chooseVal2(`$x$ も入れた $${n}$個で、${nm}は何番目？`, posT2(pos), [
      [posT2(cut(n - 1).pos[k]), '$x$ も1個と数えよう。全部で何個あるかな'],
      [one(pos) ? `$${pos.a + 1}$番目` : `$${pos.a}$番目`, '小さい順の列で、もう1回数えよう'],
      [one(pos) ? `$${pos.a}$番目と $${pos.a + 1}$番目の平均` : `$${pos.b}$番目`, '個数が奇数か偶数かを確かめよう'],
    ]),
  });
  b.group({
    label: 'x の場所をさがす',
    goal: '$x$ が左はしのときと、右はしのときをくらべる',
    desc: `${N5(k)}は、$#c{x}$ が左はしなら $${T(DL.five[k])}$、右はしなら $${T(DR.five[k])}$`,
    quiz: [],
  });
  b.step(eq(M5(k), T(DL.five[k])), { label: 'x が左はしのとき', desc: `$#c{x}$ がいちばん小さいなら、${N5(k)}は $${T(DL.five[k])}$`, fig: fig(DL, 1, { mark: true, got: true }) });
  b.step(eq(M5(k), T(DR.five[k])), {
    label: 'x が右はしのとき',
    desc: `$#c{x}$ がいちばん大きいなら、${N5(k)}は $${T(DR.five[k])}$。${{ one: `$${T(t)}$ は、この間にある`, le: `$${T(t)}$ になるのは、左がわのとき`, ge: `$${T(t)}$ になるのは、右がわのとき`, any: '左はしのときと、同じ値になった' }[sol.kind]}`,
    fig: fig(DR, 1, { mark: true, got: true }),
    why: why('なぜ、左はしと右はしを調べるの？', '$x$ を大きくしていくと、四分位数は **小さくなることはない**。だから、両はしを調べると、動ける広さがわかる。', [{ play: [fig(DL, 1, { mark: true, got: true }), fig(DS, 1, { mark: true }), fig(DR, 1, { mark: true, got: true })] }, { text: `$x$ が右へ動くと、色のついたカードが1枚ずつずれる。${sol.kind === 'any' ? `でも、このデータでは、${N5(k)}はどこでも $${T(t)}$ のまま。` : `${N5(k)}は $${T(DL.five[k])}$ から $${T(DR.five[k])}$ まで変わる。`}` }]),
  });
  const A = K.s[pos.a - 2],
    Z = K.s[one(pos) ? pos.a - 1 : pos.a];
  if (sol.kind !== 'one') {
    const ge = sol.kind === 'ge',
      any = sol.kind === 'any',
      ans = any ? 'x' : `x${ge ? '≧' : '≦'}${T(sol.v)}`;
    b.add(any ? say('$x$ は、どんな数でもよい') : ctr(ans), {
      label: 'x の範囲を決める',
      goal: `${nm}が変わらない $x$ の範囲を見つける`,
      desc: any ? `左はしでも右はしでも、${N5(k)}は $${T(t)}$。だから $x$ は、どんな数でもよい` : `$${T(t)}$ は、$#c{x}$ が${ge ? '右' : '左'}がわにあるときの値。$#c{x}$ が $${T(sol.v)}$ ${ge ? '以上' : '以下'}なら、いつもこの値になる`,
      fig: fig(DS, 1, { mark: true, got: true }),
      why: why('x は、1つに決まらないの？', '四分位数は、決まった順番の値だけで計算する。ほかの場所にある値は、変わっても、ならぶ順が同じならえいきょうしない。', [{ fig: fig(ge ? DR : DL, 1, { mark: true, got: true }) }, { text: `色のついたカードに $x$ が入っていなければ、$x$ がいくつでも、${nm}は同じ。` }]),
      quiz: any ? [] : chooseVal2('$x$ について、言えることは？', `$${ans}$`, [[`$x=${T(sol.v)}$ だけ`, `$x$ を、もう少し${ge ? '大きく' : '小さく'}してみよう。${nm}は変わるかな`], [`$x${ge ? '≦' : '≧'}${T(sol.v)}$`, `$${T(t)}$ になったのは、$x$ が左はしと右はしの、どちらのときだったかな`]]),
    });
    return b.done({ answer: any ? '$x$ は、どんな数でもよい' : `$${ans}$`, check: any ? '左はしに置いても右はしに置いても、同じ値になった。' : `$x=${T(sol.v)}$ を入れて数えると、${nm}は $${T(DS.five[k])}$。`, doneGoal: '$x$ の範囲がわかった' });
  }
  const O = one(pos) ? null : K.s[pos.a - 1];
  b.add(ctr(`${T(A)}≦#c{x}≦${T(Z)}`), {
    label: 'x の場所を決める',
    goal: '$x$ が、どのカードの間に入るかを決める',
    desc: `$${T(t)}$ は両はしのときの値の間。だから $#c{x}$ は、四分位数を決める所に入る。$${T(A)}$ と $${T(Z)}$ の間`,
    fig: fig(DS, 1, { mark: true }),
    why: why('どうして、その間だとわかるの？', '$x$ がそれより左や右にあるときは、両はしのときと同じ値になってしまうから。', [{ play: [fig(DL, 1, { mark: true, got: true }), fig(DS, 1, { mark: true }), fig(DR, 1, { mark: true, got: true })] }, { text: `$x$ が $${T(A)}$ 以下なら、いつも $${T(DL.five[k])}$。$${T(Z)}$ 以上なら、いつも $${T(DR.five[k])}$。どちらも $${T(t)}$ ではない。` }]),
    quiz: chooseVal2('$x$ が入る所は？', `$${T(A)}$ と $${T(Z)}$ の間`, [
      [`$${T(K.s[0])}$ より左`, `左はしのとき、${nm}はいくつだったかな`],
      [`$${T(K.s[K.n - 1])}$ より右`, `右はしのとき、${nm}はいくつだったかな`],
    ]),
  });
  if (!O) {
    b.add(eq('#c{x}', T(sol.v)), { label: 'x を求める', goal: '$x$ の値を決める', desc: `${posT(pos)}のカードが $#c{x}$。${N5(k)}そのものだから、$x=${T(sol.v)}$`, fig: fig(DS, 1, { mark: true, got: true }), why: why('計算しなくていいの？', '真ん中が1つのときは、そこにある値が、そのまま四分位数になる。', [{ fig: fig(DS, 1, { mark: true, got: true }) }]) });
  } else {
    const sum = qmul(t, Q(2));
    b.group({
      label: '式を立てて解く',
      goal: '2つの平均が、わかっている値になる式を立てる',
      desc: `$${T(O)}$ と $#c{x}$ の平均が $${T(t)}$ だから、$x=${T(sol.v)}$`,
      quiz: chooseVal('$x$ を求める式は、どれ？', `$[${T(O)}+x/2]=${T(t)}$`, [
        [`$${T(O)}+x=${T(t)}$`, '平均だから、たしたあとに2でわるよ'],
        [`$[${T(A)}+x/2]=${T(t)}$`, `${posT(pos)}にあるカードを、もう1回見よう`],
        [`$[${T(Z)}+x/2]=${T(t)}$`, `${posT(pos)}にあるカードを、もう1回見よう`],
      ]),
    });
    b.step(eq(`[${T(O)}+#c{x}/2]`, T(t)), { label: '式を立てる', desc: `${posT(pos)}は $${T(O)}$ と $#c{x}$。その平均が $${T(t)}$`, fig: fig(DS, 1, { mark: true }) });
    b.step(eq(`${T(O)}+#c{x}`, T(sum)), { label: '両辺に2をかける', desc: `平均が $${T(t)}$ だから、2つの和は $${T(t)}×2=${T(sum)}$`, badge: '×2', fig: fig(DS, 1, { mark: true, got: true }), why: why('平均から、和がわかるの？', '平均は、和を個数でわったもの。だから、平均に個数をかけると、和にもどる。', [{ lines: [calc0(`[${T(O)}+x/2]×2=${T(O)}+x`), calc0(`${T(t)}×2=${T(sum)}`)] }, { text: '2つの平均だから、$2$ をかければよい。' }]) });
    b.step(eq('#c{x}', `${T(sum)}-${PT(O)}=${T(sol.v)}`), { label: 'x を求める', desc: `和から $${T(O)}$ をひいて、$x=${T(sol.v)}$` });
  }
  return b.done({ answer: `$x=${T(sol.v)}$`, check: `$x=${T(sol.v)}$ を入れて小さい順にならべると、${posT(pos)}は ${O ? `$${T(DS.s[pos.a - 1])}$ と $${T(DS.s[pos.b - 1])}$。平均は ` : ''}$${T(DS.five[k])}$ で、${nm}と合う。`, doneGoal: '$x$ が求められた' });
}

/* ---- 小さい順の列の、わからない値 ---- */

export function solveGap(p: PGap): KitSolution {
  const b = steps(),
    { f, c, n, un, S } = p,
    C5 = cut(n).pos,
    D = dataOf([...S]);
  const left = (r: number) => un.find((u) => u.r === r);
  const fig = (known: readonly string[], mark: readonly number[] = [], stage: 1 | 3 = 1): Scene =>
    rawFig(D, {
      stage,
      mark,
      got: [0, 1, 2, 3, 4],
      label: (i) => {
        const u = left(i + 1);
        return u && !known.includes(u.v) ? u.v : T(D.v[i]);
      },
      look: (r) => (left(r) ? { pen: 'c' } : {}),
    });
  const row = (known: readonly string[]): string[] =>
    S.map((q, i) => {
      const u = left(i + 1);
      return u ? (known.includes(u.v) ? `#c{${T(q)}}` : `#c{${u.v}}`) : T(q);
    });
  b.start(listRows(row([])), { label: '問題のデータ', desc: `小さい順の $${n}$個。箱ひげ図の5つの値から、わからない値を考える`, goal: '箱ひげ図の5つの値から、わからない値を求める', fig: fig([]) });
  b.add(
    [2, 1, 3].map((k) => say(`${N5(k)}は ${posT2(C5[k])}`)),
    {
      label: '四分位数の場所',
      goal: '四分位数が、何番目の値で決まるかを調べる',
      desc: `$${n}$個を半分に、また半分に分けて、四分位数の場所に色をつけた`,
      fig: fig([], [1, 3, 2], 3),
      why: why('場所を調べると、何がわかるの？', '四分位数は、決まった順番の値だけで計算する。その場所に文字があれば、式が立てられる。', [{ play: [posFig(n, 1, [2], '真ん中の場所'), posFig(n, 3, [2, 1, 3], '4つに分けた場所')] }, { text: `${[1, 2, 3].map((k) => `${NAME5[k]}は ${posT(C5[k])}`).join('、')}。` }]),
      quiz: chooseVal2(`$${n}$個のとき、第1四分位数は何番目？`, posT2(C5[1]), [
        [one(C5[1]) ? `$${C5[1].a}$番目と $${C5[1].a + 1}$番目の平均` : `$${C5[1].a}$番目`, '前半の個数は、奇数か偶数かを確かめよう'],
        [one(C5[1]) ? `$${C5[1].a + 1}$番目` : `$${C5[1].b}$番目`, '前半の両はしから、同じ個数ずつ数えてみよう'],
      ]),
    },
  );
  const done: string[] = [];
  un.forEach((u) => {
    const v = u.v,
      X0 = `#c{${v}}`;
    if (u.kind === 'free') {
      done.push(v);
      const same = qeq(u.lo!, u.hi!);
      b.add(ctr(same ? `${X0}=${T(u.lo!)}` : `${T(u.lo!)}≦${X0}≦${T(u.hi!)}`), {
        label: `${v} の範囲を決める`,
        goal: `$${v}$ が、どんな数になれるかを調べる`,
        desc: same ? `両どなりが $${T(u.lo!)}$ だから、$${v}$ も $${T(u.lo!)}$` : `$${v}$ は $${u.r}$番目で、四分位数の計算には使わない。小さい順だから、$${T(u.lo!)}$ 以上 $${T(u.hi!)}$ 以下とだけわかる`,
        fig: fig(same ? done : done.slice(0, -1), [], 3),
        why: why(same ? 'なぜ、1つに決まるの？' : `なぜ、${v} は1つに決まらないの？`, same ? '小さい順だから、両どなりが同じ値なら、間もその値になる。' : '箱ひげ図は、5つの値だけの図。そのほかの場所の値は、図からはわからない。', [{ text: same ? `$${T(u.lo!)}≦${v}≦${T(u.hi!)}$ にあてはまる数は、$${T(u.lo!)}$ だけ。` : `$${v}$ を $${T(u.lo!)}$ にしても $${T(u.hi!)}$ にしても、箱ひげ図は同じ形になる。` }, { fig: plot(f, { show: [0, 1, 2, 3, 4], alt: `箱ひげ図。${fiveAlt(f)}` }) }]),
        quiz: same ? [] : chooseVal2(`$${v}$ について、言えることは？`, `$${T(u.lo!)}$ 以上 $${T(u.hi!)}$ 以下`, [[`$${T(u.lo!)}$ と $${T(u.hi!)}$ の平均になる`, 'その場所は、四分位数の計算に使う所かな'], ['どんな数でもよい', 'データは、小さい順にならんでいるよ']]),
      });
      return;
    }
    if (u.kind === 'same') {
      done.push(v);
      const k = u.k!;
      b.add(eq(X0, T(u.x)), {
        label: `${v} を求める`,
        goal: `$${v}$ が、5つの値のどれと同じかを見つける`,
        desc: `$${v}$ は $${u.r}$番目。${k === 0 ? 'いちばん小さい値だから' : k === 4 ? 'いちばん大きい値だから' : `${NAME5[k]}の場所だから`}、${N5(k)}の $${T(u.x)}$`,
        fig: fig(done, k === 0 || k === 4 ? [] : [k], 3),
        why: why(`なぜ、${v} がすぐにわかるの？`, k === 0 || k === 4 ? '小さい順だから、はしの値が最小値と最大値になる。' : '真ん中が1つのときは、その場所の値が、そのまま四分位数になる。', [{ fig: plot(f, { show: [k], alt: `箱ひげ図の${NAME5[k]}` }) }, { text: `$${u.r}$番目が${NAME5[k]}。箱ひげ図から ${U(f[k], c)} と読める。` }]),
        quiz: chooseVal(`$${v}$ は、いくつ？`, `$${T(u.x)}$`, [0, 1, 2, 3, 4].filter((j) => j !== k).sort((x, y) => Math.abs(x - k) - Math.abs(y - k)).map((j) => [`$${T(f[j])}$`, `$${v}$ は $${u.r}$番目。5つの値のうち、どれの場所かな`] as [string, string])),
      });
      return;
    }
    const k = u.k!,
      q = u.other!,
      sum = qmul(f[k], Q(2)),
      left1 = u.r === C5[k].a,
      ex = left1 ? `[${X0}+${PT(q)}/2]` : `[${T(q)}+${X0}/2]`,
      ex2 = left1 ? `${X0}+${PT(q)}` : `${T(q)}+${X0}`;
    b.group({
      label: `${v} を求める`,
      goal: `$${v}$ が入る平均の式を立てる`,
      desc: `$${v}$ と $${T(q)}$ の平均が${N5(k)}だから、$${v}=${T(u.x)}$`,
      quiz: [
        ...chooseVal(`$${v}$ を求める式は、どれ？`, `$${ex.replace(/#c\{(.)\}/, '$1')}=${T(f[k])}$`, [
          [`$${ex2.replace(/#c\{(.)\}/, '$1')}=${T(f[k])}$`, '四分位数は、2つの値の平均だよ。たしたあとに2でわろう'],
          [`$${ex.replace(/#c\{(.)\}/, '$1')}=${T(f[k === 2 ? 1 : 2])}$`, `$${v}$ がある場所は、どの四分位数の場所かな`],
          [`$${v}=${T(f[k])}$`, 'その四分位数は、2つの値の平均だよ'],
        ]),
      ],
    });
    b.step(eq(ex, T(f[k])), { label: '式を立てる', desc: `${N5(k)}は ${posT2(C5[k])}。$${v}$ が、その1つ`, fig: fig(done, [k], 3), why: why('どうして、式が立てられるの？', `$${n}$個のとき、${NAME5[k]}は ${posT2(C5[k])}と決まっているから。`, [{ fig: posFig(n, 3, [k], `${n}個の列の${NAME5[k]}の場所`) }, { text: `箱ひげ図から${NAME5[k]}は $${T(f[k])}$。2つのうち1つが $${T(q)}$ とわかっているので、残りの1つが求められる。` }]) });
    b.step(eq(ex2, T(sum)), { label: '両辺に2をかける', desc: `2つの和は、$${T(f[k])}×2=${T(sum)}$`, badge: '×2' });
    done.push(v);
    b.step(eq(X0, `${T(sum)}-${PT(q)}=${T(u.x)}`), { label: `${v} を求める`, desc: `和から $${T(q)}$ をひいて、$${v}=${T(u.x)}$`, fig: fig(done, [k], 3) });
  });
  /* 求めた順ではなく、データの中の順（x、y の順）で答える */
  const ans = [...un].sort((a, b) => a.r - b.r).map((u) => (u.kind === 'free' && !qeq(u.lo!, u.hi!) ? `$${T(u.lo!)}≦${u.v}≦${T(u.hi!)}$` : `$${u.v}=${T(u.kind === 'free' ? u.lo! : u.x)}$`)).join('、');
  return b.done({
    answer: ans,
    check: `求めた値を入れても、小さい順のまま。5つの値を計算しなおすと ${D.five.map((q) => `$${T(q)}$`).join('、')} で、箱ひげ図と合う。`,
    doneGoal: 'わからない値が求められた',
  });
}
