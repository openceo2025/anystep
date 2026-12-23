/* 解き方その1：1つ1つのデータから考える問題（度数分布表とグラフ・階級の幅・代表値・わからない値）。 */
import { Q, qadd, qdecPlaces, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { nMx, qnum, qround } from '../../math/num.ts';
import { at, balanceFig, boxesFig, canStack, cardIds, cardsFig, cutLines, dots, dropFig, histFig, levelFig, marksFig, oneByOne, oneRow, paper, PW, settle, sortedFig, sortMove, topOf, towersFig, type Look } from './figs.ts';
import { areaTris, barsFig, edgeFig } from './figs2.ts';
import { classOf, cls, clsT, counts, CTX, dataOf, dv, edgeAt, fm, hiQ, K, loQ, meanOf, medOf, members, mkTab, modeOf, nth, outlier, par, peaks, topCls, total, uq, uTail, type Data, type Lack, type Raw, type Tab, type Tbl, type Wid } from './model.ts';
import { choose, cutWhy, listLines, listT, near, nearM, sumLines, sumT } from './talk.ts';

/* ================ なぜ？（データ） ================ */

export const whyEdge = (T: Tab, j: number): Why => {
  const v = fm(loQ(T, j), T.dp),
    a = fm(loQ(T, j - 1), T.dp),
    z = fm(loQ(T, j + 1), T.dp);
  return why(
    '以上と未満は、どうちがうの？',
    '**以上** は、その数をふくむ。**未満** は、その数をふくまない。',
    [
      { fig: edgeFig(T, j), note: `$${v}$ は、右の階級だけに入る。どの数も、入る階級はちょうど1つ` },
      { text: `もし「$${a}$ から $${v}$ まで」「$${v}$ から $${z}$ まで」と区切ると、$${v}$ が両方に入って、2回数えてしまう。` },
    ],
    `「$${v}$ 以下」なら $${v}$ をふくむ。「未満」と「以下」を、まちがえないようにしよう。`,
  );
};
const whySplit = (D: Data, T: Tab): Why =>
  why('なぜ、階級に分けるの？', '1つ1つの値のままでは、どのあたりに多いかが見えにくい。近い値をひとまとめにすると、集まり方が見えてくる。', [
    { play: [cardsFig(D, 'ばらばらのカード'), boxesFig(D, T, { placed: true })], ms: 1500, note: '同じカードを、階級の箱に入れただけ。多い所と少ない所が、長さで見える' },
  ]);
const whyTotal = (D: Data, T: Tab): Why =>
  why('なぜ、合計がデータの数と同じになるの？', 'どのデータも、**ちょうど1つの階級** に入るから。', [
    { play: [boxesFig(D, T, { cards: true }), boxesFig(D, T, { cards: true, placed: true })], ms: 1500, note: `カードは $${D.n}$ 枚。1枚ずつ、どこか1つの箱に入る。だから、箱の中をぜんぶ合わせても $${D.n}$ 枚` },
    { text: '数え落とすと合計は少なくなり、2回数えると多くなる。合計を見れば、まちがいに気づける。' },
  ]);
const whyHist = (D: Data, T: Tab): Why =>
  why('ヒストグラムにすると、何が分かるの？', '表の数字だけでは見えにくい **分布の形**（どこに集まり、どう広がっているか）が、ひと目で分かる。', [
    { play: [boxesFig(D, T, { placed: true, count: true }), histFig(T, { D, num: true })], ms: 1600, note: `表の横の列を、立てただけ。カード1枚が、1${T.c.n}分の高さになる` },
  ]);
const whyGap = (T: Tab): Why => {
  const j = Math.max(1, Math.min(K(T) - 1, topCls(T)[0] || 1)),
    v = fm(loQ(T, j), T.dp),
    left = nMx(qsub(loQ(T, j), Q(1, T.dp ? 100 : 10)), true);
  return why(
    'なぜ、長方形の間をあけないの？',
    '横の軸が、**つながった数**（数直線）だから。',
    [
      { fig: barsFig([12, 8, 5], 0, { labels: ['カレー', 'うどん', 'パン'], h: 128, step: 5, alt: '好きな給食の棒グラフ。棒と棒の間があいている' }), note: '**棒グラフ**：べつべつのものをくらべる。つながっていないので、間をあける' },
      { fig: histFig(T, { h: 150 }), note: `**ヒストグラム**：$${v}$ のすぐ左は $${left}$…。数はずっとつながっていて、すき間が無い` },
    ],
    '間をあけてかくと、「そこの数のデータは無い」ように見えてしまう。',
  );
};
const whyTop = (T: Tab): Why => {
  const i = topCls(T)[0],
    f = histFig(T, { h: 160, bar: 'thin', line: 'dots', more: (g) => [seg('mk', at(g.col(i)[2], g.y(T.f[i])), at(g.col(i)[2], g.base), { pen: 'e', w: 2, dash: true })] });
  return why('なぜ、上の辺の真ん中に点を打つの？', '階級を1つの値で代表させるとき、**真ん中の値**（階級値）を使うから。', [{ fig: f, note: `「${cls(T, i).replace(/-/g, '−')}」の人たちを、まとめて真ん中の値にいるとみる` }], '点を、上の辺のはしに打つと、山の位置がずれてしまう。');
};
const whyEnds = (T: Tab): Why =>
  why('なぜ、両はしを 0 につなぐの？', '表の外にも、**度数 0 の階級** がつづいていると考えるから。', [
    { fig: histFig(T, { bar: 'thin', line: 'full', more: (g) => areaTris(T.f, g) }), note: 'こうすると、$#e{切り取った三角}$ と $#c{つけたした三角}$ が、同じ大きさの組になる。折れ線の下の広さは、ヒストグラムの広さと同じ' },
  ]);

/* ================ 度数分布表・ヒストグラム・度数折れ線 ================ */

/** 分布の形を、ことばにする */
function shapeT(T: Tab): string {
  const p = peaks(T.f).length,
    k = K(T),
    t = topCls(T)[0];
  if (topCls(T).length === k) return 'どの階級も、同じ高さ';
  if (p > 2) return 'でこぼこしていて、山がはっきりしない形';
  if (p === 2) return 'となりより高い所が $2$ つある形';
  if (Math.abs(t - (k - 1 - t)) <= 1) return '真ん中あたりが高く、両はしへ向かって低くなる山の形';
  return t < (k - 1) / 2 ? '山が左よりにあって、右へ長くのびた形' : '山が右よりにあって、左へ長くのびた形';
}
/** 形の見本を3つ。同じ部品が、のびちぢみして入れかわる */
const whyShape = (): Why => {
  const F = (f: number[], s: string): Scene => histFig(mkTab(CTX[0], Q(0), Q(5), f), { h: 160, max: 10, more: () => [txt('nm', at(170, 10), `"${s}"`, { size: 14, bold: true, pen: 'e' })], alt: `${s}のヒストグラム` });
  return why('形を見ると、何が分かるの？', '山の位置で **どのあたりに多いか** が、すその長さで **どれだけ散らばっているか** が分かる。', [
    { play: [F([1, 3, 6, 8, 6, 3, 1], '真ん中に山'), F([5, 8, 6, 4, 2, 2, 1], '左に山、右へのびる'), F([1, 2, 2, 4, 6, 8, 5], '右に山、左へのびる')], ms: 1700, note: 'どれも $28$ 個のデータ。数は同じでも、集まる所がちがうと、形がこんなに変わる' },
  ]);
};
/** 「15 は、どの階級に入る？」。境目の値があれば、それをたずねる */
function quizInto(D: Data, T: Tab): Quiz[] {
  const edgeV = D.v.find((q) => edgeAt(T, q) > 0),
    q = edgeV ?? D.v[Math.floor(D.n / 2)],
    i = classOf(T, q),
    s = dv(D, q),
    lo = fm(loQ(T, i), T.dp),
    hi = fm(hiQ(T, i), T.dp);
  return choose(`${uq(D.c, s)}は、どの階級に入る？`, `$${cls(T, i)}$`, [
    i > 0 && [`$${cls(T, i - 1)}$`, edgeV ? `「未満」は、その数をふくまないよ。$${s}$ は「$${s}$ 未満」といえるかな？` : `$${s}$ は、$${lo}$ より大きいかな？`],
    i < K(T) - 1 && [`$${cls(T, i + 1)}$`, `$${s}$ は、$${hi}$ より小さいよ`],
    edgeV ? ['となりあう2つの階級の、両方', '1つのデータは、1つの階級だけに入れるよ。両方に入れると、2回数えることになるね'] : null,
    i > 1 && [`$${cls(T, i - 2)}$`, `$${s}$ が、どの数とどの数の間にあるか、見てみよう`],
  ]);
}

export function solveTbl(p: Tbl): KitSolution {
  const { D, T, to } = p,
    c = D.c,
    b = steps(),
    k = K(T),
    w = fm(T.w, T.dp),
    min = nth(D, 1),
    max = nth(D, D.n);
  b.start([], {
    label: '問題のデータ',
    goal: 'ばらばらの数を、見やすく整理する',
    desc: `$${D.n}$ ${c.n}分の数が、${orderT(D)}ならんでいる。このままだと、どのあたりに多いかが分からない`,
    fig: cardsFig(D, `データ ${D.n}${c.n}分のカード`),
  });

  /* 1. 階級に区切る */
  const f1 = boxesFig(D, T, { cards: true }),
    ms = dv(D, max);
  const lastQ = choose(`いちばん大きい値は ${uq(c, ms)}。最後の階級は？`, `$${cls(T, k - 1)}$`, [
    [`$${cls(T, k - 2)}$`, `それだと、いちばん大きい $${ms}$ の入る階級が無いよ`],
    [`$${fm(loQ(T, k), T.dp)}以上${fm(loQ(T, k + 1), T.dp)}未満$`, 'その階級に入るデータは、1つも無いよ'],
    k > 2 && [`$${cls(T, k - 3)}$`, `いちばん大きい $${ms}$ まで入るように、区切っていこう`],
  ]);
  b.add([], {
    label: '階級に区切る',
    goal: 'データを入れる箱（階級）を用意する',
    desc: `${uq(c, fm(T.lo, T.dp))}から ${uq(c, w)}ごとに区切る。この区間を **階級**、${uq(c, w)}を **階級の幅** という`,
    fig: f1,
    why: whySplit(D, T),
    quiz: lastQ,
  });

  /* 2. 1つずつ入れる */
  const f2 = boxesFig(D, T, { cards: true, placed: true });
  const edgeV = D.v.find((q) => edgeAt(T, q) > 0);
  b.add([], {
    label: '1つずつ階級に入れる',
    goal: 'どのデータも、1つの階級に入れる',
    desc: edgeV ? `はじめから順に、1つずつ入れていく。境目の $${dv(D, edgeV)}$ は、「$${dv(D, edgeV)}$ 以上」のほうに入る` : 'はじめから順に、1つずつ入れていく。数え落とさないように、入れたものには印をつけよう',
    fig: f2,
    tween: oneByOne(f1, f2, D.v.map((_, i) => cardIds(i)), Math.max(0.12, Math.min(0.4, 3 / D.n))),
    ms: Math.min(7000, 900 + D.n * 210),
    why: whyEdge(T, edgeV ? edgeAt(T, edgeV) : Math.min(k - 1, Math.max(1, topCls(T)[0]))),
    quiz: quizInto(D, T),
  });

  /* 3. 度数と合計 */
  const top = topCls(T)[0];
  const cntQ: Quiz[] =
    D.n % 2
      ? choose(`「$${cls(T, top)}$」の度数は、いくつ？`, `$${T.f[top]}$ ${c.n}`, [
          [`$${T.f[top] - 1}$ ${c.n}`, '数え落としがあるかもしれない。箱の中のカードを、もう一度数えよう'],
          [`$${T.f[top] + 1}$ ${c.n}`, '1つ多いよ。となりの階級のカードまで、数えていないかな？'],
          [`${uq(c, w)}`, 'それは、階級の幅。度数は、箱に入った個数だよ'],
        ])
      : choose('数え落としが無いかは、どう確かめる？', '度数の合計が、データの数と同じか見る', [
          ['いちばん大きい度数を見る', 'それだけだと、ほかの階級で数え落としていても気づけないよ'],
          ['階級の数が、データの数と同じか見る', '階級の数は、箱の数。データの数とは、ちがっていていいよ'],
        ]);
  b.add(calc0(`${T.f.join('+')}=${T.N}`), {
    label: '度数を数える',
    goal: '階級ごとの個数を数えて、表をしあげる',
    desc: `階級に入った個数を **度数**、この表を **度数分布表** という。合計は $${T.N}$ で、データの数と同じ。数え落としは無い`,
    fig: boxesFig(D, T, { placed: true, count: true, total: true }),
    ...(to === 't' ? { why: whyTotal(D, T) } : {}),
    quiz: cntQ,
  });
  const inTop = members(D, T, top)
    .map((i) => D.v[i])
    .sort((x, y) => qnum(x) - qnum(y))
    .map((q) => dv(D, q));
  if (to === 't')
    return b.done({
      answer: `度数は、上から順に ${listT(T.f.map(String))}`,
      check: `いちばん小さい $${dv(D, min)}$ は1つめの階級に、いちばん大きい $${ms}$ は最後の階級に入っている。はしからはしまで、ちゃんと入った！`,
      doneGoal: '度数分布表に整理できた！',
    });

  /* 4. 積み上げて、ヒストグラムに */
  const stand = histFig(T, { D, num: true });
  b.add([], {
    label: '柱のように積み上げる',
    goal: '散らばりのようす（分布）を、形で見る',
    desc: '横の軸に階級、たての軸に度数をとる。表の横の列を立てて、柱のように積み上げる',
    fig: stand,
    /* 階級ごとに、表の横の列が1つずつ立ち上がる。左の階級から立てると、まだ残っている下の列と重なるので、右から立てる */
    ...(b.figure ? { tween: settle(b.figure, oneByOne(b.figure, stand, T.f.map((_, i) => members(D, T, i).flatMap(cardIds)).filter((g) => g.length).reverse(), Math.max(0.3, Math.min(0.6, 1.8 / k))), 0.2, 0.12) } : {}),
    ms: Math.min(4200, 1000 + k * 420),
    why: whyHist(D, T),
    quiz: choose('横の軸と、たての軸には、何をとる？', '横に階級、たてに度数', [
      ['横に度数、たてに階級', '多い所が「高く」見えるように、数えた個数は、たてにとろう'],
      ['横にデータの順番、たてに値', 'それだと、データを1つずつかくだけ。階級ごとの多さが見えないよ'],
    ]),
  });
  b.add([], {
    label: '長方形にする',
    goal: 'ヒストグラムをしあげる',
    desc: `1つの長方形は、横が階級の幅の ${uq(c, w)}、高さが度数。となりとの間は **あけない**。この図を **ヒストグラム** という`,
    fig: histFig(T, { D, solid: true, nums: true }),
    why: whyGap(T),
    quiz: choose('となりどうしの長方形の間は、どうする？', '間をあけずに、くっつける', [
      ['少しずつ、間をあける', `階級は $${fm(loQ(T, Math.max(1, top)), T.dp)}$ などを境に、すき間なくつながっているよ`],
      ['少しずつ、重ねる', '重なる所のデータは、どちらの階級のものか分からなくなるよ'],
    ]),
  });
  const whole = `カードを小さい順に見ると、「${cls(T, top).replace(/-/g, '−')}」に入るのは ${listT(inTop)} の $${T.f[top]}$ ${c.n}。長方形の高さと合っている。`;
  if (to === 'h') {
    const two = topCls(T).length > 1;
    b.add([], {
      label: '形を読む',
      goal: 'ヒストグラムから、分かることを言う',
      desc: two ? `いちばん高い長方形は $${topCls(T).length}$ つあって、度数は $${T.f[top]}$ ${c.n}ずつ` : `いちばん高いのは、${clsT(T, top)}の階級で $${T.f[top]}$ ${c.n}。${shapeT(T)}`,
      why: whyShape(),
      fig: histFig(T, { nums: true, pick: (i) => (topCls(T).includes(i) ? 'b' : null), hot: (i) => topCls(T).includes(i) }),
      quiz: two
        ? []
        : choose('度数がいちばん多い階級は、どれ？', `$${cls(T, top)}$`, [
            [`$${T.f[top]}$`, 'それは、その階級の度数。きかれているのは「どの階級か」だよ'],
            top + 1 < k && [`$${cls(T, top + 1)}$`, '長方形の高さを、見くらべてみよう'],
            top > 0 && [`$${cls(T, top - 1)}$`, '長方形の高さを、見くらべてみよう'],
          ]),
    });
    return b.done({
      answer: `いちばん多いのは ${topCls(T).map((i) => `$${cls(T, i)}$`).join(' と ')} の階級で、$${T.f[top]}$ ${c.n}${two ? 'ずつ' : ''}`,
      check: whole,
      doneGoal: 'ヒストグラムがかけた！',
    });
  }

  /* 5. 度数折れ線 */
  b.add([], {
    label: '真ん中に点を打つ',
    goal: '度数折れ線（度数分布多角形）をかく',
    desc: '長方形の **上の辺の真ん中** に、点を打つ',
    fig: histFig(T, { line: 'dots' }),
    why: whyTop(T),
    quiz: choose('折れ線の点は、長方形のどこに打つ？', '上の辺の真ん中', [
      ['上の辺の左はし', '左はしに打つと、山の位置が、左にずれてしまうよ'],
      ['上の辺の右はし', '右はしに打つと、山の位置が、右にずれてしまうよ'],
      ['長方形の真ん中', '高さが度数を表すように、上の辺に打とう'],
    ]),
  });
  b.group({
    label: '両はしの 0 までつなぐ',
    goal: '山のすそを、横の軸までつなぐ',
    desc: '両はしの1つ外に、度数 $0$ の点を打って、順に線で結ぶ',
    quiz: choose('折れ線の両はしは、どうする？', '1つ外に、度数 0 の階級があるとみてつなぐ', [
      ['いちばんはしの点で、終わりにする', 'そこで終わると、線がとちゅうで切れたままになるよ。表の外の度数は、いくつかな？'],
      ['いちばんはしの点から、まっすぐ下におろす', '度数の点は、いつも階級の真ん中に打つよ。となりの階級の真ん中は、どこかな？'],
    ]),
  });
  b.step([], { label: '両はしに 0 の点を打つ', desc: '表の外の階級は、データが無いので度数 $0$。その真ん中にも、点を打つ', fig: histFig(T, { line: 'ends' }), why: whyEnds(T) });
  b.step([], { label: '線で結ぶ', desc: '左から順に線で結ぶと、**度数折れ線**（度数分布多角形）になる', fig: histFig(T, { line: 'full' }), ms: 1600 });
  return b.done({
    answer: `図の度数折れ線。山のいちばん高い所は、${topCls(T).map((i) => `$${cls(T, i)}$`).join(' と ')} の階級`,
    check: whole,
    doneGoal: '度数折れ線がかけた！',
  });
}

/* ================ 階級の幅を変える ================ */

/** 山の数の言い方 */
const hills = (f: readonly number[]): string => {
  const n = peaks(f).length;
  return n === 0 ? '平ら' : `山が $${n}$ つ`;
};
export function solveWid(p: Wid): KitSolution {
  const { D, A, B } = p,
    c = D.c,
    b = steps(),
    wa = fm(A.w, A.dp),
    wb = fm(B.w, B.dp);
  const big = Math.max(qnum(A.w), qnum(B.w));
  const range: [number, number] = [qnum(A.lo) - big, Math.max(qnum(loQ(A, K(A))), qnum(loQ(B, K(B)))) + big * 0.6],
    max = topOf(Math.max(...A.f, ...B.f));
  const fig = (T: Tab, o: Parameters<typeof histFig>[1] = {}): Scene => histFig(T, { range, max, D, ...o });
  const pa = peaks(A.f),
    pb = peaks(B.f);
  /* 山の頂上。同じ高さの階級がとなりにならんでいるときは、ならんだ所を、ぜんぶ */
  const crest = (f: readonly number[], ps: readonly number[], i: number): boolean => ps.some((p) => f.slice(Math.min(i, p), Math.max(i, p) + 1).every((x) => x === f[p]));
  const best = topCls(A),
    high = best.length <= 2 ? `いちばん高いのは${best.map((i) => `「$${cls(A, i)}$」`).join('と')}` : `いちばん高いのは $${A.f[best[0]]}$ ${c.n}の所で、$${best.length}$ つある`;
  const f0 = cardsFig(D, `データ ${D.n}${c.n}分のカード`),
    d0 = dropFig(D, A, { range, max }),
    d1 = dropFig(D, A, { range, max, placed: true }),
    fb = fig(B, { num: true, nums: true, more: (g) => cutLines(B, g) }),
    seeA = fig(A, { solid: true, nums: true, pick: (i) => (crest(A.f, pa, i) ? 'b' : null) });
  /* 1枚ずつ、データの順に積む。柱の上の数は、その柱の最後の1枚といっしょに出す */
  const inA = D.v.map((q) => classOf(A, q));
  const drop = D.v.map((_, i) => [...cardIds(i), ...(inA.lastIndexOf(inA[i]) === i ? [`bn${inA[i]}`] : [])]);
  /* 積みなおすときは、もとの柱ごとに、左から順に動かす（1つの柱がどう分かれ、どうまとまるかを見せる） */
  const move = A.f.map((_, i) => [...members(D, A, i).flatMap(cardIds), ...B.f.flatMap((f, j) => (f && Math.max(...members(D, B, j).map((m) => inA[m])) === i ? [`bn${j}`] : []))]).filter((g) => g.length);
  /* 柱の上の数と目もりの数字は、横にすべらせず、消して書きなおす（別の柱の数が動いて来たように見えるため） */
  const from: Scene = { ...seeA, els: seeA.els.map((e) => (/^(bn|xn)\d/.test(e.id) ? { ...e, id: `o${e.id}` } : e)) };
  b.start([], { label: '問題のデータ', goal: '同じデータを、2通りの幅で見くらべる', desc: `$${D.n}$ ${c.n}分のデータ。区切り方を変えると、見え方がどう変わるかを調べる`, fig: f0 });
  b.group({
    label: '1つめの幅で積む',
    goal: `幅 ${wa} のヒストグラムをつくる`,
    desc: `${uq(c, fm(A.lo, A.dp))}から ${uq(c, wa)}ごとに区切って、積み上げる`,
    quiz: choose(`幅が ${uq(c, wa)}のとき、2つめの階級は？`, `$${cls(A, 1)}$`, [
      [`$${fm(qadd(loQ(A, 1), Q(1, 10 ** A.dp)), A.dp)}以上${fm(hiQ(A, 1), A.dp)}未満$`, `1つめの階級は「$${fm(loQ(A, 1), A.dp)}$ 未満」まで。すき間ができないように、つなげよう`],
      [`$${fm(A.lo, A.dp)}以上${fm(hiQ(A, 1), A.dp)}未満$`, 'それだと、1つめの階級と重なってしまうよ'],
    ]),
  });
  b.step(ctr(`#a{階級の幅}=#a{${wa}}`), { label: '幅を決めて区切る', desc: `${uq(c, fm(A.lo, A.dp))}から ${uq(c, wa)}ごとに、点線で区切る`, fig: d0, ms: 1300 });
  b.step([], { label: '1枚ずつ積む', desc: 'はじめのカードから順に、自分の入る階級へ積んでいく', fig: d1, tween: oneByOne(d0, d1, drop, Math.max(0.12, Math.min(0.4, 3 / D.n))), ms: Math.min(6500, 900 + D.n * 190) });
  b.add([], {
    label: '形を読む',
    goal: `幅 ${wa} の形を言葉にする`,
    desc: `${hills(A.f)}に見える。${pa.length ? high : 'どの階級も、同じくらいの度数'}`,
    fig: seeA,
    why: why('「山がいくつ」は、何を表しているの？', 'データが **集まっている所** の数。山が2つなら、ちがう2つの集まりが、まじっているのかもしれない。', [{ fig: histFig(A, { h: 160, pick: (i) => (crest(A.f, pa, i) ? 'b' : null) }), note: 'となりの階級より高い所（色のついた長方形）が、山のてっぺん' }]),
    quiz: choose('このヒストグラムの形は？', `${hills(A.f)}に見える`, [
      pa.length !== 1 && ['山が $1$ つに見える', 'となりより高い所が、いくつあるか見てみよう'],
      pa.length !== 2 && ['山が $2$ つに見える', 'となりより高い所が、いくつあるか見てみよう'],
      pa.length !== 3 && ['山が $3$ つに見える', 'となりより高い所が、いくつあるか見てみよう'],
    ]),
  });
  const finer = qnum(B.w) < qnum(A.w),
    multi = qdiv(A.w, B.w).d === 1 || qdiv(B.w, A.w).d === 1;
  b.add(ctr(`#a{階級の幅}=#a{${wb}}`), {
    label: '2つめの幅で積みなおす',
    goal: `同じデータを、幅 ${wb} で区切りなおす`,
    desc: `カードの数は同じまま、${uq(c, wb)}ごとに区切りなおす。${finer ? '細かく分けるので、1つ1つの長方形は低くなる' : '広くまとめるので、1つ1つの長方形は高くなる'}`,
    fig: fb,
    tween: oneByOne(from, fb, move, Math.max(0.3, Math.min(0.7, 1.6 / move.length))),
    ms: 1200 + move.length * 420,
    quiz: multi
      ? choose(`幅を ${uq(c, wb)}にすると、1つ1つの長方形は？`, finer ? '低くなるものが多い' : '高くなるものが多い', [
          [finer ? '高くなるものが多い' : '低くなるものが多い', finer ? '1つの箱を、もっと細かく分けるよ。1つの箱に入る数は、どうなるかな？' : 'となりどうしの箱を、1つにまとめるよ。入る数は、どうなるかな？'],
          ['どれも同じ高さのまま', '区切りが変わると、1つの箱に入る数も変わるよ'],
        ])
      : [],
  });
  const same = pa.length === pb.length;
  b.add([], {
    label: '形を見くらべる',
    goal: '2つの図のちがいを言葉にする',
    desc: same ? `こんども、${hills(B.f)}に見える。幅を変えても、集まり方の見え方は大きくは変わらない` : `こんどは、${hills(B.f)}に見える。同じデータでも、幅を変えると見える形が変わる`,
    fig: fig(B, { solid: true, nums: true, pick: (i) => (crest(B.f, pb, i) ? 'b' : null) }),
    why: why(
      '同じデータで、なぜ形が変わるの？',
      '幅が広いと、はなれた集まりも **1つの階級にまとまって**、へこんだ所が見えなくなるから。',
      [{ play: [fig(A, { solid: true }), fig(B, { solid: true }), fig(A, { solid: true }), fig(B, { solid: true })], ms: 1300, note: `幅 $${wa}$ と $${wb}$ を行ったり来たり。動いているのは、同じ $${D.n}$ 枚のカード` }],
      '幅がせますぎると、でこぼこばかりになって、かえって形が分かりにくい。',
    ),
    quiz: choose('この2つの図から、どう考えるとよい？', '幅を変えた図も見くらべてから、分布の形を考える', [
      ['1つめの図だけで、分布の形を決める', '1つの図だけだと、かくれている山に気づけないことがあるよ'],
      ['高いほうの図が、正しい図', 'どちらも正しい図だよ。同じデータを、区切り方を変えて見ているだけ'],
    ]),
  });
  return b.done({
    answer: same ? `幅 $${wa}$ でも、幅 $${wb}$ でも、${hills(B.f)}に見える` : `幅 $${wa}$ では ${hills(A.f)}、幅 $${wb}$ では ${hills(B.f)}に見える`,
    check: `どちらの図も、度数の合計は $${D.n}$。データは同じで、区切り方だけがちがう。`,
    doneGoal: '2つの図を見くらべた！',
  });
}

/* ================ 代表値と範囲 ================ */

/** もとの順番が、もう小さい順（up）・大きい順（down）になっているか */
const orderOf = (D: Data): 'up' | 'down' | 'mix' => {
  const v = D.v.map(qnum);
  return v.every((x, i) => !i || v[i - 1] <= x) ? 'up' : v.every((x, i) => !i || v[i - 1] >= x) ? 'down' : 'mix';
};
/** 「ばらばらに」「小さい順に」 */
function orderT(D: Data): string {
  return { up: '小さい順に', down: '大きい順に', mix: 'ばらばらに' }[orderOf(D)];
}
const START = (D: Data): string => `$${D.n}$ ${D.c.n}分のデータが、${orderT(D)}ならんでいる`;
const rawStart = (b: ReturnType<typeof steps>, D: Data, goal: string, fig?: Scene, desc?: string): void => {
  b.start([], { label: '問題のデータ', goal, desc: desc ?? START(D), fig: fig ?? cardsFig(D, `データ ${D.n}${D.c.n}分のカード`, { one: oneRow(D) }) });
};
/** 平均値の小数のけた数：データより1つ細かい所まで */
const mdp = (D: Data): number => Math.max(1, D.dp + 1);

const whyRange = (a: string, z: string): Why =>
  why(
    '範囲は、何を表しているの？',
    'データの **散らばりの広さ**。範囲が大きいほど、広く散らばっている。',
    [{ play: rangePlay(), ms: 1200, note: '平均値は同じ $5$ のまま。はしが広がると、範囲が大きくなる' }],
    `「$${a}$ から $${z}$ まで」とは書かない。ひき算をして、**1つの数** で答えよう。`,
  );
/** 範囲だけを、1手で求める（代表値もまとめて求める問題で使う） */
function addRange(b: ReturnType<typeof steps>, D: Data): string {
  const lo = nth(D, 1),
    hi = nth(D, D.n),
    s = dv(D, qsub(hi, lo)),
    a = dv(D, lo),
    z = dv(D, hi),
    pa = a.startsWith('-') ? `(${a})` : a;
  b.add(eq('"範囲"', `#e{${z}}-#c{${pa}}=#b{${s}}`), {
    label: '範囲を求める',
    goal: 'はしからはしまでの広さを求める',
    desc: `いちばん大きい $${z}$（**最大値**）から、いちばん小さい $${a}$（**最小値**）をひく`,
    fig: cardsFig(D, `最大値 ${z} と最小値 ${a} に色をつけたカード`.replace(/-/g, '−'), { one: oneRow(D), look: (i) => (qeq(D.v[i], hi) ? { pen: 'e', hot: true } : qeq(D.v[i], lo) ? { pen: 'c', hot: true } : { o: 0.45 }) }),
    why: whyRange(a, z),
    quiz: choose('範囲は、どの式で求める？', `$${z}-${pa}$`, [
      [`$${dv(D, D.v[D.n - 1])}-${dv(D, D.v[0]).startsWith('-') ? `(${dv(D, D.v[0])})` : dv(D, D.v[0])}$`, 'ならんでいる順番は、関係ないよ。いちばん大きい値と、小さい値をさがそう'],
      [`$[${z}+${pa}/2]$`, 'それは、はしとはしの真ん中の値。知りたいのは、はしからはしまでの長さだよ'],
      [`$${a}$ から $${z}$ まで`, '範囲は「○から○まで」ではなく、1つの数で表すよ'],
    ]),
  });
  return s;
}

/** 範囲：最大値と最小値の差 */
function solveRange(D: Data): KitSolution {
  const b = steps(),
    c = D.c,
    lo = nth(D, 1),
    hi = nth(D, D.n),
    r = qsub(hi, lo),
    s = dv(D, r),
    a = dv(D, lo),
    z = dv(D, hi);
  rawStart(b, D, 'データの散らばりの広さを、1つの数で表す');
  const look = (i: number): Look => (qeq(D.v[i], hi) ? { pen: 'e', hot: true } : qeq(D.v[i], lo) ? { pen: 'c', hot: true } : { o: 0.45 });
  b.add([eq('#e{最大値}', `#e{${z}}`), eq('#c{最小値}', `#c{${a}}`)], {
    label: '最大値と最小値をさがす',
    goal: 'いちばん大きい値と、小さい値を見つける',
    desc: `いちばん大きい値が **最大値**、いちばん小さい値が **最小値**`,
    fig: cardsFig(D, `最大値 ${z} と最小値 ${a} に色をつけたカード`, { one: oneRow(D), look }),
    quiz: choose('範囲を求めるのに使うのは、どの値？', '最大値と最小値', [
      ['いちばんはじめの値と、最後の値', 'ならんでいる順番は、関係ないよ。大きさで考えよう'],
      ['いちばん多く出てくる値', 'それは最頻値。範囲は、はしからはしまでの広さだよ'],
    ]),
  });
  const d = dots(D, { y: 96, name: par(c.u), look: (i) => look(i) }),
    xa = d.s.x(qnum(lo)),
    xz = d.s.x(qnum(hi));
  const span = (label: boolean): Scene =>
    paper([...d.els, ...(xa === xz ? [] : [seg('sp', at(xa, 26), at(xz, 26), { pen: 'b', w: 2.6, ends: '<>' }), seg('sa', at(xa, 20), at(xa, 92), { pen: 'g', w: 1.2, dash: true }), seg('sz', at(xz, 20), at(xz, 92), { pen: 'g', w: 1.2, dash: true })]), txt('spt', at((xa + xz) / 2, 12), label ? `範囲${s}` : '範囲', { pen: 'b', bold: true, size: 14.5 })], 130, `数直線の上のデータと、最小値から最大値までの矢印`);
  b.group({
    label: '最大値から最小値をひく',
    goal: 'はしからはしまでの長さを求める',
    desc: `**範囲**（レンジ）＝ 最大値 − 最小値。$${z}-${a.startsWith('-') ? `(${a})` : a}=${s}$`,
    quiz: choose('範囲は、どれ？', `$${z}-${a.startsWith('-') ? `(${a})` : a}$`, [
      [`$${a}$ から $${z}$ まで`, '範囲は「○から○まで」ではなく、1つの数で表すよ'],
      [`$[${z}+${a.startsWith('-') ? `(${a})` : a}/2]$`, 'それは、はしとはしの真ん中の値。知りたいのは、はしからはしまでの長さだよ'],
      [`$${z}+${a.startsWith('-') ? `(${a})` : a}$`, '数直線で、2つの点の間の長さは、どう求めるかな？'],
    ]),
  });
  b.step(calc0(`#e{${z}}-#c{${a.startsWith('-') ? `(${a})` : a}}`), {
    label: '差の式を立てる',
    desc: 'データを数直線にならべると、散らばりの広さが、矢印の長さで見える',
    fig: span(false),
    ms: 1500,
    why: whyRange(a, z),
  });
  b.step(calc(`#b{${s}}`), { label: '計算する', desc: `矢印の長さは $${s}$`, fig: span(true) });
  return b.done({
    answer: `${uq(c, s)}`,
    check: `最小値の $${a}$ に範囲の $${s}$ をたすと、$${a}+${s}=${z}$。最大値にもどる！`,
    doneGoal: '範囲が分かった！',
  });
}
/** 真ん中が同じで、散らばりだけが変わる動き */
function rangePlay(): Scene[] {
  return [
    [4, 5, 5, 6],
    [3, 5, 5, 7],
    [1, 4, 6, 9],
  ].map((vs) => {
    const D = dataOf(vs.map((v) => Q(v)), { v: 'num', t: '', what: '', u: '', n: '個', who: '', big: '', small: '' });
    const d = dots(D, { y: 80, min: 0, max: 10, r: 6, step: 1 }),
      a = d.s.x(vs[0]),
      z = d.s.x(vs[3]);
    return paper([...d.els, seg('sp', at(a, 24), at(z, 24), { pen: 'b', w: 2.6, ends: '<>' }), txt('spt', at((a + z) / 2, 11), `範囲${vs[3] - vs[0]}`, { pen: 'b', bold: true, size: 14 })], 100, `範囲が ${vs[3] - vs[0]} のデータ`);
  });
}

export const WHY_MEAN = (D: Data): Why =>
  why(
    '平均値は、何を表しているの？',
    '合計を変えずに、**ぜんぶ同じ大きさにならした** ときの値。',
    [
      { play: [levelFig(D, { mean: true }), levelFig(D, { mean: true, flat: true })], ms: 1600, note: '平均より $#e{上に出た分}$ が、足りない所をうめて、ちょうど平らになる' },
      { text: `$${D.n}$ ${D.c.n}で同じだけ分けるから、合計を $${D.n}$ でわる。` },
    ],
    '平均値は、じっさいのデータの中に **無い値** になることもある。',
  );

/** 合計を求めて、個数でわる（平均値だけの問題でも、3つくらべる問題でも使う） */
function addMean(b: ReturnType<typeof steps>, D: Data, o: { fold?: boolean; fig?: Scene } = {}): { s: string; exact: boolean; q: Rat } {
  const c = D.c,
    sum = total(D.v),
    m = meanOf(D),
    N = nearM(m, mdp(D)),
    ss = nMx(sum, true),
    vs = D.v.map((q) => dv(D, q)),
    flat = levelFig(D, { mean: true, flat: true, val: `${N.exact ? '' : '約'}${N.s}` });
  const askHow = choose('平均値は、どうやって求める？', '値の合計を、データの個数でわる', [
    ['小さい順にならべて、真ん中の値をとる', 'それは中央値。平均値は、全部の値を使ってならすよ'],
    ['いちばん多く出てくる値をえらぶ', 'それは最頻値。平均値は、全部の値を使ってならすよ'],
    ['最大値と最小値をたして、$2$ でわる', 'はしの2つだけでは、ほかの値が入っていないよ'],
  ]);
  const askN = choose('合計を、何でわる？', `データの個数の $${D.n}$`, [
    [`$2$`, '$2$ でわるのは、2つの値の平均のとき。データは、いくつあるかな？'],
    counts(D).length !== D.n && [`ちがう値の種類の数の $${counts(D).length}$`, '同じ値が2回出てきたら、2つ分として数えるよ'],
    [`最大値の $${dv(D, nth(D, D.n))}$`, '同じだけ分ける相手は、データの個数分だよ'],
  ]);
  if (!o.fold) {
    b.group({ label: '合計を求める', goal: 'ぜんぶの値をたす', desc: `ぜんぶたすと $${ss}$`, quiz: askHow });
    b.step(sumLines(vs), { label: '全部たす', desc: `$${D.n}$ ${c.n}分の値を、ぜんぶたす。同じ値も、1つずつたす`, fig: levelFig(D) });
    b.step(calc(`#a{${ss}}`), { label: 'たし算を計算する', desc: `合計は $${ss}$`, fig: levelFig(D, { sum: `合計${ss}` }) });
    b.group({ label: '個数でわる', goal: '合計を、同じ大きさにならす', desc: `平均値 ＝ 合計 ÷ 個数。$${ss}÷${D.n}${N.eq}${N.s}$`, quiz: askN });
    b.step(calc0(`[#a{${ss}}/${D.n}]`), { label: 'わり算の式にする', desc: `合計の $${ss}$ を、$${D.n}$ ${c.n}に同じだけ分ける`, fig: levelFig(D, { mean: true }), why: WHY_MEAN(D), fresh: true });
    b.step(N.exact ? calc(`#e{${N.s}}`) : calc0(`≒#e{${N.s}}`), { label: 'わり算を計算する', desc: N.exact ? 'でこぼこをならすと、どれもこの高さになる' : cutWhy(m, mdp(D)), fig: flat, ms: 1600 });
  } else {
    b.group({
      label: '平均値を求める',
      goal: '合計を、個数でわる',
      desc: `合計は $${ss}$。$${ss}÷${D.n}${N.eq}${N.s}$`,
      quiz: choose(`合計は $${ss}$。平均値は、どの式？`, `$${ss}÷${D.n}$`, [
        [`$${D.n}÷${ss}$`, 'わる数と、わられる数が逆だよ'],
        [`$${ss}÷${D.n - 1}$`, 'データの個数を、もう一度数えてみよう'],
        [`$${ss}÷2$`, '$2$ でわるのは、2つの値の平均のときだよ'],
      ]),
    });
    b.step(sumLines(vs), { label: '合計を求める', desc: `ぜんぶたすと $${ss}$`, fig: levelFig(D, { mean: true }), why: WHY_MEAN(D), fresh: true });
    b.step(N.exact ? calc0(`[${ss}/${D.n}]=#e{${N.s}}`) : calc0(`[${ss}/${D.n}]≒#e{${N.s}}`), { label: '個数でわる', desc: N.exact ? `平均値は ${uq(c, N.s)}` : `${cutWhy(m, mdp(D))}。平均値はおよそ ${uq(c, N.s)}`, fig: flat, ms: 1600, fresh: true });
  }
  return { s: N.s, exact: N.exact, q: m };
}
function solveMean(D: Data): KitSolution {
  const b = steps();
  rawStart(b, D, 'でこぼこをならした値を求める', D.n <= 14 ? levelFig(D) : undefined, `$${D.n}$ ${D.c.n}分の値を、棒の高さで表した。高いものも低いものもある`);
  const m = addMean(b, D);
  const up = D.v.filter((q) => qnum(q) > qnum(m.q)).reduce((s, q) => qadd(s, qsub(q, m.q)), Q(0)),
    dn = D.v.filter((q) => qnum(q) < qnum(m.q)).reduce((s, q) => qadd(s, qsub(m.q, q)), Q(0));
  return b.done({
    answer: `${m.exact ? '' : 'およそ '}${uq(D.c, m.s)}`,
    check: m.exact && qnum(up) > 0 ? `平均より大きい分をぜんぶたすと $${nMx(up, true)}$、小さい分をぜんぶたしても $${nMx(dn, true)}$。ちょうどつりあっている！` : `いちばん小さい $${dv(D, nth(D, 1))}$ と、いちばん大きい $${dv(D, nth(D, D.n))}$ の間の値になっている。`,
    doneGoal: '平均値が求められた！',
  });
}

/** もとの順で真ん中にあるカードの番号（個数が偶数なら2枚） */
const midIds = (D: Data): number[] => (D.n % 2 ? [(D.n - 1) / 2] : [D.n / 2 - 1, D.n / 2]);
/** 「真ん中のカード」が、ならべかえる前と後でちがう例にする。
 *  もう小さい順にならんでいるときや、たまたま同じになるときは、カードの順をずらした例を使う（ちがいが見えないと、わけが伝わらない） */
const whyD = (D: Data): Data => {
  const base = oneRow(D) ? D : dataOf(D.v.slice(0, 9), D.c);
  const differ = (E: Data): boolean => {
    const a = midIds(E).map((i) => E.v[i]),
      b = medOf(E).at.map((k) => nth(E, k));
    return !a.some((q) => b.some((r) => qeq(q, r)));
  };
  for (let k = 0; k < base.n; k++) {
    const E = k ? dataOf([...base.v.slice(k), ...base.v.slice(0, k)], D.c) : base;
    if (orderOf(E) !== 'up' && differ(E)) return E;
  }
  return base;
};
/** もとの順で真ん中にあったカード（オレンジ）が、ならべかえると真ん中からずれていく。最後に、本当の真ん中を赤にする */
function midMoves(E: Data): Scene[] {
  const old = midIds(E),
    look = (i: number): Look => (old.includes(i) ? { pen: 'b', fill: 0.36 } : {});
  /* 真ん中をさす矢印は、ずっと同じ所にある */
  const ptr = (h: number): { els: El[]; h: number } => ({
    els: [seg('mp', at(PW / 2, h + 19), at(PW / 2, h + 5), { pen: 'e', w: 2.2, ends: '>', enter: 'none' }), txt('mt', at(PW / 2, h + 28), '"ちょうど真ん中"', { size: 12.5, pen: 'e', bold: true, enter: 'none' })],
    h: h + 32,
  });
  return [
    cardsFig(E, 'もとの順のカード。真ん中のカードがオレンジ', { one: true, look, more: (g) => ptr(g.h) }),
    sortedFig(E, { look, more: ptr, alt: '小さい順にならべかえたカード。オレンジのカードは、真ん中からずれた' }),
    sortedFig(E, { look, more: ptr, hot: medOf(E).at, alt: '小さい順にならべかえたカード。真ん中のカードが赤' }),
  ];
}
const whySort = (D: Data): Why => {
  const E = whyD(D);
  /* 問題のカードと、ならび方や枚数を変えたときは、そのことを先にことわる */
  const head = E.n !== D.n ? `たとえば、この $${E.n}$ 枚で考える。` : E === D ? '' : orderOf(D) === 'up' ? 'もし、ばらばらにならんでいたら。' : 'もし、こうならんでいたら。';
  return why(
    'なぜ、ならべかえてから真ん中を見るの？',
    '中央値は「**大きさの順で** 真ん中」の値。もとの順番には、意味がないから。',
    [{ play: midMoves(E), ms: 1600, note: `${head}もとの順で真ん中にあった $#b{オレンジ}$ のカードは、ならべかえると、真ん中からずれてしまう` }],
    'もとの順のまま真ん中の値を答えるのは、とても多いまちがい。',
  );
};
/** ならべかえて、中央値を求める */
function addMedian(b: ReturnType<typeof steps>, D: Data, o: { sorted?: boolean } = {}): string {
  const c = D.c,
    M = medOf(D),
    n = D.n,
    h = Math.floor(n / 2),
    odd = n % 2 === 1,
    v = dv(D, nth(D, M.at[0])),
    raw = dv(D, D.v[Math.floor((n - 1) / 2)]),
    order = orderOf(D);
  const sorted = sortedFig(D),
    how = b.figure ? sortMove(b.figure, sorted, D) : null;
  if (!o.sorted)
    b.add(listLines(D.ord.map((i) => dv(D, D.v[i]))), {
      label: order === 'up' ? '順番に番号をつける' : '小さい順にならべる',
      goal: '大きさの順にして、真ん中を見つけやすくする',
      desc: order === 'up' ? 'もう小さい順にならんでいるので、そのまま番号をつける。同じ値も、1つずつ数える' : '残りの中でいちばん小さいカードを、1枚ずつ左へならべる。同じ値も、1つずつならべる',
      fig: sorted,
      ...(how ?? { ms: 1500 }),
      why: whySort(D),
      quiz:
        order === 'up'
          ? choose('中央値を求めるとき、はじめに確かめることは？', '小さい順にならんでいるかどうか', [
              ['合計がいくつになるか', 'たすのは、平均値を求めるときだよ'],
              ['同じ値が、何回出てくるか', '回数を数えるのは、最頻値を求めるときだよ'],
            ])
          : choose('中央値を求めるとき、はじめにすることは？', '小さい順にならべかえる', [
              order === 'mix' ? [`真ん中にある $${raw}$ を、そのまま答える`, 'いまの順番は、大きさの順ではないよ'] : ['いちばん多い値をさがす', 'それは、最頻値を求めるときだよ'],
              ['ぜんぶの値をたす', 'たすのは、平均値を求めるときだよ'],
            ]),
    });
  const up = `小さいほうに $${h}$ 個、大きいほうに $${h}$ 個`;
  b.group({
    label: '真ん中を見つける',
    goal: '大きさの順で、ちょうど真ん中の値をさがす',
    desc: odd ? `$${n}$ 個の真ん中は $${h + 1}$ 番目で、$${v}$` : `$${n}$ 個の真ん中は、$${h}$ 番目と $${h + 1}$ 番目の2つ`,
    quiz: odd
      ? choose(`データは $${n}$ 個。真ん中は何番目？`, `$${h + 1}$ 番目`, [
          [`$${h}$ 番目`, `$${h}$ 番目だと、前に $${h - 1}$ 個、うしろに $${n - h}$ 個。同じ数になっていないよ`],
          [`$${h + 2}$ 番目`, `$${h + 2}$ 番目だと、前に $${h + 1}$ 個、うしろに $${n - h - 2}$ 個。同じ数になっていないよ`],
          [`$${h}$ 番目と $${h + 1}$ 番目`, 'データの個数は奇数だから、真ん中は1つに決まるよ'],
        ])
      : choose(`データは $${n}$ 個。真ん中は何番目？`, `$${h}$ 番目と $${h + 1}$ 番目`, [
          [`$${h}$ 番目`, `$${h}$ 番目だと、前に $${h - 1}$ 個、うしろに $${h}$ 個。同じ数になっていないよ`],
          [`$${h + 1}$ 番目`, `$${h + 1}$ 番目だと、前に $${h}$ 個、うしろに $${h - 1}$ 個。同じ数になっていないよ`],
        ]),
  });
  b.step(odd ? calc0(`(${n}+1)÷2=${h + 1}`) : calc0(`${n}÷2=${h}`), {
    label: '何番目か考える',
    desc: odd ? `真ん中は $${h + 1}$ 番目。${up}になる` : `半分ずつに分けると、$${h}$ 個と $${h}$ 個。その境目の、$${h}$ 番目と $${h + 1}$ 番目が真ん中`,
    fig: sortedFig(D),
    fresh: true,
  });
  const f0 = sortedFig(D),
    cut = odd ? h : h - 1,
    f1 = sortedFig(D, { cut, hot: M.at });
  const pairs = Array.from({ length: cut }, (_, k) => [D.ord[k], D.ord[n - 1 - k]].flatMap((id) => [...cardIds(id), `x${id}`]));
  b.step(odd ? eq('#e{中央値}', `#e{${v}}`) : ctr(`${h}'番目は'#e{${v}},　${h + 1}'番目は'#e{${dv(D, nth(D, h + 1))}}`), {
    label: '両はしから消していく',
    desc: odd ? `両はしから1枚ずつ消していくと、最後に $${v}$ が残る。この真ん中の値が **中央値**（メジアン）` : `両はしから1枚ずつ消していくと、最後に2枚残る`,
    fig: f1,
    tween: oneByOne(f0, f1, [...pairs, M.at.flatMap((k) => cardIds(D.ord[k - 1]))], Math.max(0.16, Math.min(0.5, 1.6 / (cut + 1)))),
    ms: Math.min(5200, 900 + cut * 380),
    why: odd
      ? why('なぜ、両はしから消していくの？', '小さいほうと大きいほうを、**同じ数ずつ** 消していけば、最後に真ん中が残るから。', [{ fig: sortedFig(D, { cut: Math.max(1, cut - 1), hot: M.at }), note: `あと1組を消すと、$${v}$ だけが残る` }], '「何番目か」を答えないこと。中央値は、その番目にある **値** だよ。')
      : why('個数が偶数のとき、真ん中はどうするの？', '真ん中が **2つ** できる。どちらか1つだけだと、前とうしろの個数がそろわない。', [{ fig: sortedFig(D, { hot: M.at }), note: `$${h}$ 番目だけだと、前に $${h - 1}$ 個、うしろに $${h}$ 個。\n同じ数にならない` }], '真ん中の2つのうち、片方だけを答えないようにしよう。'),
  });
  if (odd) return v;
  const w = dv(D, nth(D, h + 1)),
    s = nMx(M.v, true),
    pw = w.startsWith('-') ? `(${w})` : w;
  b.group({
    label: '2つの平均をとる',
    goal: '真ん中の2つの、ちょうど間の値を求める',
    desc: `$(${v}+${pw})÷2=${s}$`,
    quiz: choose('中央値は、どれ？', `$${s}$`, [
      v !== s && [`$${v}$`, `それは $${h}$ 番目の値。もう1つの真ん中も使おう`],
      w !== s && [`$${w}$`, `それは $${h + 1}$ 番目の値。もう1つの真ん中も使おう`],
      [`$${nMx(qadd(nth(D, h), nth(D, h + 1)), true)}$`, 'たしただけだよ。2つの平均だから、$2$ でわろう'],
      [`$${nMx(Q(2 * h + 1, 2), true)}$`, 'それは「何番目か」の数。答えるのは、データの値だよ'],
    ]),
  });
  b.step(calc0(`[#e{${v}}+#e{${pw}}/2]`), { label: '平均の式にする', desc: `真ん中の2つの値、$${v}$ と $${w}$ をたして $2$ でわる`, fresh: true, why: why('なぜ、2つの平均をとるの？', '2つの値の **ちょうど真ん中** の点なら、どちらのがわにも同じ個数のデータがあるから。', [{ fig: midPair(D), note: `$${s}$ より小さいほうに $${h}$ 個、大きいほうに $${h}$ 個` }]) });
  b.step(calc(`#e{${s}}`), { label: '計算する', desc: `**中央値**（メジアン）は ${uq(c, s)}` });
  return s;
}
/** 数直線の上で、真ん中の2つの間に中央値の線をひいた図 */
function midPair(D: Data): Scene {
  const M = medOf(D);
  return marksFig(D, [{ id: 'md', v: qnum(M.v), label: `中央値${nMx(M.v, true)}`, pen: 'e' }], { look: (i) => (M.at.some((k) => D.ord[k - 1] === i) ? { pen: 'e' } : {}) });
}
function solveMed(D: Data): KitSolution {
  const b = steps();
  rawStart(b, D, '大きさの順で、真ん中の値を求める');
  const s = addMedian(b, D),
    h = Math.floor(D.n / 2);
  return b.done({
    answer: `${uq(D.c, s)}`,
    check: D.n % 2 ? `小さい順にならべたとき、$${s}$ の前に $${h}$ 個、うしろに $${h}$ 個。同じ数になっている！` : `小さい順にならべたとき、$${s}$ を境に、前に $${h}$ 個、うしろに $${h}$ 個。同じ数に分かれている！`,
    doneGoal: '中央値が求められた！',
  });
}

const whyMode = (): Why => {
  const sz = [22, 23, 23, 24, 24, 24, 24, 25, 25, 28].map((v) => Q(v)),
    D = dataOf(sz, { v: 'num', t: '', what: '', u: 'cm', n: '足', who: '', big: '', small: '' });
  return why(
    '最頻値は、どんなときに役に立つの？',
    '「いちばん多いのはどれか」を知りたいとき。平均値では、うまくいかないことがある。',
    [{ fig: towersFig(D, { hot: true }), note: `くつが売れたサイズ（cm）。平均値は $${nMx(meanOf(D), true)}$ だけど、そのサイズのくつは無い。たくさん用意したいのは $24$ cm` }],
    '最頻値で答えるのは、出てきた **回数** ではなく、その **値** のほう。',
  );
};
/** 同じ値を積んで、最頻値を求める */
function addMode(b: ReturnType<typeof steps>, D: Data, order: readonly number[] = D.v.map((_, i) => i)): { s: string; ok: boolean } {
  const c = D.c,
    M = modeOf(D),
    s = M.vs.map((q) => dv(D, q)),
    none = M.n === 1,
    many = M.vs.length > 1;
  const cs = counts(D),
    second = [...cs].filter((x) => x.ids.length < M.n).sort((x, y) => y.ids.length - x.ids.length)[0];
  /** 値ごとの置き場所を作って、カードを1枚ずつ積む。値の種類が多すぎるときは、点の図にする */
  const stack = (desc: string, w?: Why): void => {
    const last = w ? { why: w } : {};
    if (!canStack(D)) {
      b.step([], { label: '同じ値どうしを積む', desc, fig: towersFig(D), ms: 1500, ...last });
      return;
    }
    const t0 = towersFig(D, { tray: 'cards', order }),
      t1 = towersFig(D, { tray: 'ghost', order });
    b.step([], { label: '値ごとに場所を作る', desc: `出てくる値は $${cs.length}$ 種類。小さい順に、置き場所を作る`, fig: t0, ms: 1100 });
    b.step([], { label: '1枚ずつ積む', desc, fig: t1, tween: oneByOne(t0, t1, order.map(cardIds), Math.max(0.14, Math.min(0.4, 3 / D.n))), ms: Math.min(6000, 900 + D.n * 250), ...last });
  };
  if (none) {
    b.group({
      label: '同じ値どうしを積む',
      goal: 'いちばん多く出てくる値をさがす',
      desc: 'どの値も、1回ずつしか出てこない',
      quiz: choose('最頻値は、どうなる？', 'いちばん多い値が無いので、1つに決まらない', [
        ['$1$', '$1$ は出てきた回数。最頻値は、データの値だよ'],
        ['いちばん大きい値が最頻値になる', '大きさではなく、出てくる回数でくらべるよ'],
      ]),
    });
    stack('どの値も1枚ずつで、山ができない', why('最頻値が決まらないときは、どうするの？', '度数分布表に整理して、**度数がいちばん多い階級の、真ん中の値**（階級値）を最頻値にする。', [{ fig: towersFig(D), note: 'どの値も1回ずつだと、いちばん多い値をえらべない' }]));
    return { s: '', ok: false };
  }
  b.group({
    label: 'いちばん多い値を見つける',
    goal: 'いちばん多く出てくる値をさがす',
    desc: many ? `$${s.join('$ と $')}$ が、どちらも $${M.n}$ 回でいちばん多い` : `$${s[0]}$ が $${M.n}$ 回で、いちばん多い`,
    quiz: choose('最頻値は、どれ？', many ? `${s.map((x) => `$${x}$`).join(' と ')} の${s.length === 2 ? '両方' : 'ぜんぶ'}` : `$${s[0]}$`, [
      `${M.n}` !== s[0] ? [`$${M.n}$`, 'それは、出てきた回数。答えるのは、データの値だよ'] : null,
      many ? [`$${s[0]}$ だけ`, 'いちばん高い山は、ほかにもあるよ'] : null,
      second && [`$${dv(D, second.q)}$`, 'その値が何回出てくるか、数えてみよう。もっと多く出てくる値は無いかな？'],
      !many && [`$${dv(D, nth(D, D.n))}$`, 'いちばん大きい値ではなく、いちばん多く出てくる値だよ'],
    ]),
  });
  stack('同じ値のカードは、同じ場所に積み重ねる');
  b.step(eq('#e{最頻値}', s.map((x) => `#e{${x}}`).join(',')), {
    label: 'いちばん高い山を見る',
    desc: many ? `いちばん高い山は $${M.vs.length}$ つある。最頻値は、1つとはかぎらない` : `いちばん高い山は $${s[0]}$（$${M.n}$ ${c.n}）。この値が **最頻値**（モード）`,
    fig: towersFig(D, { hot: true }),
    why: whyMode(),
  });
  return { s: s.join('、'), ok: true };
}
function solveMode(D: Data): KitSolution {
  const b = steps();
  rawStart(b, D, 'いちばん多く出てくる値を求める');
  const m = addMode(b, D),
    M = modeOf(D);
  return b.done({
    answer: m.ok ? M.vs.map((q) => uq(D.c, dv(D, q))).join(' と ') : 'どの値も1回ずつなので、最頻値は決まらない',
    check: m.ok ? `小さい順にならべると、$${dv(D, M.vs[0])}$ が $${M.n}$ つ続く。ほかの値で、${M.vs.length > 1 ? 'これより多い' : `$${M.n}$ つ以上続く`}ものは無い。` : `データは $${D.n}$ 個で、値の種類も $${counts(D).length}$ 種類。同じ値が1組も無い。`,
    doneGoal: m.ok ? '最頻値が見つかった！' : '最頻値が無いことが分かった！',
  });
}

/** 外れた値が動くと、平均値だけが引っぱられる */
export function whyOut(): Why {
  const base = [2, 3, 3, 4];
  const F = (v: number): Scene => {
    const vs = [...base, v];
    return balanceFig(vs, vs.reduce((a, b) => a + b, 0) / 5, { min: 0, max: 20, median: 3, hot: 4 });
  };
  return why(
    '外れた値があると、なぜ平均値が動くの？',
    '平均値は **全部の値** を使って計算する。中央値は **順番** で決まるので、はしの値が大きくなっても変わらない。',
    [{ play: [F(3), F(8), F(13), F(18)], ms: 1100, note: '$#b{1つの点}$ を右へ動かすと、つりあう所（$#e{平均値}$）も右へ動く。$#c{中央値}$ は $3$ のまま' }],
    '外れた値があるときは、平均値だけで「ふつうはこれくらい」と決めないようにしよう。',
  );
}
function solveAll(D: Data): KitSolution {
  const b = steps(),
    c = D.c,
    out = outlier(D);
  rawStart(b, D, '範囲と、3つの代表値を求めて、くらべる');
  const rg = addRange(b, D);
  const med = addMedian(b, D);
  const mo = addMode(b, D, D.ord);
  const m = addMean(b, D, { fold: true });
  const M = modeOf(D),
    mv = qnum(m.q),
    dv0 = qnum(medOf(D).v);
  const marks = [
    { id: 'mn', v: mv, label: `平均値${m.s}`, pen: 'e' as const },
    { id: 'md', v: dv0, label: `中央値${med}`, pen: 'c' as const },
    ...(mo.ok && M.vs.length === 1 ? [{ id: 'mo', v: qnum(M.vs[0]), label: `最頻値${mo.s}`, pen: 'b' as const }] : []),
  ];
  const over = D.v.filter((q) => qnum(q) > mv).length,
    spread = qnum(nth(D, D.n)) - qnum(nth(D, 1));
  const near3 = Math.abs(mv - dv0) <= spread * 0.06;
  const oq = out ? dv(D, D.v[out.i]) : '';
  /* たしかめ：平均値（四捨五入したなら、その値）に個数をかけると、合計にもどる */
  const back = qmul(m.exact ? m.q : qround(m.q, mdp(D)), Q(D.n));
  b.add([], {
    label: '数直線で見くらべる',
    goal: 'どの代表値が、データのようすに合うかを考える',
    desc: out
      ? `$${oq}$ だけが、ほかから大きくはなれている（**外れ値**）。平均値は、そちらに引っぱられている`
      : near3
        ? '平均値と中央値が近い。かたよりの少ない分布なので、どちらも真ん中あたりを表している'
        : `平均値と中央値がはなれている。値が、${mv > dv0 ? '大きい' : '小さい'}ほうに長くのびている分布`,
    fig: marksFig(D, marks, { look: (i) => (out?.i === i ? { pen: 'e', hot: true } : {}) }),
    ms: 1500,
    why: whyOut(),
    quiz: out
      ? choose('このデータの代表値に、ふさわしいのは？', '中央値や最頻値', [
          ['平均値', `平均値より${out.side === 'hi' ? '大きい' : '小さい'}のは $${out.side === 'hi' ? over : D.n - over - D.v.filter((q) => qeq(q, m.q)).length}$ ${c.n}だけ。みんなの真ん中あたりを、表しているかな？`],
          ['最大値', '最大値は、いちばんはしの値。全体のようすは表せないよ'],
        ])
      : choose('平均値と中央値について、正しいのは？', '求め方がちがうので、同じ値にならないこともある', [
          ['いつも同じ値になる', '図の2本の線を見くらべてみよう'],
          [`平均値より大きい${c.who}は、いつもちょうど半分ある`, '半分に分けるのは、どちらの代表値だったかな？'],
        ]),
  });
  return b.done({
    answer: `範囲 ${uq(c, rg)}\n平均値 ${m.exact ? '' : '約 '}${uq(c, m.s)}\n中央値 ${uq(c, med)}\n最頻値 ${mo.ok ? M.vs.map((q) => uq(c, dv(D, q))).join(' と ') : 'なし'}`,
    check: out ? `$${oq}$ をのぞいて平均をとると、${near(qdiv(qsub(total(D.v), D.v[out.i]), Q(D.n - 1)), mdp(D)).exact ? '' : '約 '}$${near(qdiv(qsub(total(D.v), D.v[out.i]), Q(D.n - 1)), mdp(D)).s}$${uTail(c)}。中央値に近づくので、平均値は $${oq}$ に引っぱられていたと分かる。` : `平均値に個数をかけると、$${m.s}×${D.n}=${nMx(back, true)}$。値の合計の $${nMx(total(D.v), true)}$ ${m.exact ? 'にもどる' : 'とほぼ同じ'}。3つの代表値は、どれも最小値と最大値の間にある。`,
    doneGoal: '3つの代表値をくらべた！',
  });
}
export function solveRaw(p: Raw): KitSolution {
  switch (p.q) {
    case 'range':
      return solveRange(p.D);
    case 'mean':
      return solveMean(p.D);
    case 'med':
      return solveMed(p.D);
    case 'mode':
      return solveMode(p.D);
    case 'all':
      return solveAll(p.D);
  }
}

/* ================ わからない値を求める ================ */

export function lackX(p: Lack): Rat {
  const known = p.v.filter((q): q is Rat => !!q);
  return qsub(qmul(p.m, Q(p.v.length)), total(known));
}
export function solveLack(p: Lack): KitSolution {
  const b = steps(),
    c = p.c,
    n = p.v.length,
    at0 = p.v.indexOf(null),
    known = p.v.filter((q): q is Rat => !!q),
    x = lackX(p),
    sum = qmul(p.m, Q(n)),
    ks = total(known);
  const full: Data = { ...dataOf(p.v.map((q) => q ?? Q(0)), c), v: p.v.map((q) => q ?? x) };
  const F = (o: Parameters<typeof levelFig>[1]): Scene => levelFig(full, { x: at0, ...o });
  const s = (q: Rat): string => nMx(q, true),
    P = (q: Rat): string => (q.n < 0 ? `(${s(q)})` : s(q)),
    m = s(p.m);
  b.start([], { label: '分かっていること', goal: 'わからない 1つの値を求める', desc: `$${n}$ ${c.n}のうち、1つだけ値がわからない。平均値の ${uq(c, m)}は分かっている`, fig: F({ mean: true }) });
  b.group({
    label: '合計を求める',
    goal: '平均値から、全部の合計を求める',
    desc: `合計 ＝ 平均値 × 個数。$${m}×${n}=${s(sum)}$`,
    quiz: choose('平均値と個数が分かると、何が求められる？', '全部の値の合計', [
      ['いちばん大きい値', '平均値だけでは、1つ1つの値がどれくらいかは分からないよ'],
      ['中央値', '中央値は、値を大きさの順にならべないと分からないよ'],
    ]),
  });
  b.step(calc0(`#e{${m}}×${n}`), {
    label: '平均値に個数をかける',
    desc: `${n === 1 ? '' : 'どれも'}平均の高さにならしたと考えると、合計は「平均値 × 個数」`,
    fig: F({ mean: true, flat: true, val: m }),
    ms: 1500,
    why: why('平均値から、なぜ合計が分かるの？', 'ならす前もならした後も、**合計は同じ** だから。', [{ play: [levelFig(full, { mean: true, x: at0 }), levelFig(full, { mean: true, flat: true, x: at0 })], ms: 1500, note: `同じ高さの棒が $${n}$ 本。だから、合計は $${m}×${n}$` }, { lines: ctr('"平均値"=["合計"/"個数"]'), note: '両辺に個数をかけると、「平均値 × 個数 ＝ 合計」になる' }]),
  });
  b.step(calc(`#a{${s(sum)}}`), { label: '計算する', desc: `全部の合計は $${s(sum)}$`, fig: F({ mean: true, flat: true, val: m, sum: `合計${s(sum)}` }) });
  b.group({ label: '分かっている値をたす', goal: '残りがいくつかを調べる', desc: `分かっている $${n - 1}$ 個の合計は $${s(ks)}$` });
  b.step(sumLines(known.map(s)), { label: '分かっている値をたす', desc: `$x$ いがいの $${n - 1}$ 個をたす`, fig: F({}), ms: 1300, fresh: true });
  b.step(calc(s(ks)), { label: 'たし算を計算する', desc: `分かっている分は $${s(ks)}$`, fig: F({ sum: `"分かっている分"${s(ks)}` }) });
  b.group({
    label: 'x を求める',
    goal: '合計から、分かっている分をひく',
    desc: `$x=${s(sum)}-${P(ks)}=${s(x)}$`,
    quiz: choose('$x$ は、どの式で求められる？', `$${s(sum)}-${P(ks)}$`, [
      [`$${m}-${P(ks)}$`, '平均値からひいても、$x$ にはならないよ。合計どうしでくらべよう'],
      [`$${P(ks)}-${P(sum)}$`, 'ひく順番を見なおそう。全部の合計から、分かっている分をのぞくよ'],
      [`$${s(sum)}÷${n}$`, 'それは、平均値にもどってしまうよ'],
    ]),
  });
  b.step(eq('x', `#a{${s(sum)}}-${P(ks)}`), {
    label: '合計からひく',
    desc: '全部の合計から、分かっている分をのぞくと、残りが $x$',
    fresh: true,
    why: why('なぜ、合計からひけばいいの？', '全部の合計は「分かっている分」と「$x$」を合わせたものだから。', [{ lines: [ctr(`${s(ks)}+x=${s(sum)}`)], note: `分かっている $${n - 1}$ 個の合計と $x$ で、全部の合計になる` }, { fig: F({ mean: true }), note: '点線の $#b{x}$ の所が、残りの分' }]),
  });
  b.step(eq('x', `#b{${s(x)}}`), { label: '計算する', desc: `$x$ は ${uq(c, s(x))}`, fig: F({ mean: true, show: true }), ms: 1400 });
  /* 平均値が四捨五入した数だと、x がはんぱな数になる。もとのデータと同じけたの、いちばん近い数で、平均値が合うかを見る */
  const xr = qround(x, Math.max(...known.map(qdecPlaces))),
    sr = qadd(ks, xr),
    soft = !qeq(x, xr) && qeq(qround(qdiv(sr, Q(n)), qdecPlaces(p.m)), p.m);
  if (soft)
    b.add(ctr(`${s(x)}→#b{${s(xr)}}`), {
      label: '近い数になおす',
      goal: 'もとのデータに合う数をえらぶ',
      desc: `平均値の $${m}$ が四捨五入した数だと、ぴったりにならない。いちばん近い $${s(xr)}$ とみる`,
      fresh: true,
      fig: levelFig({ ...full, v: p.v.map((q) => q ?? xr) }, { x: at0, mean: true, show: true }),
      why: why('なぜ、ぴったりにならないの？', '平均値は、わり切れないときに **四捨五入した値** を書くから、もどすときに少しずれる。', [{ lines: ctr(`${s(sr)}÷${n}≒${m}`), note: `$x=${s(xr)}$ とすると、合計は $${s(sr)}$。わって四捨五入すると、問題の平均値になる` }]),
    });
  const odd = !soft && ((x.n < 0 && known.every((q) => q.n >= 0)) || (x.d !== 1 && known.every((q) => q.d === 1) && ['pt', 'sit', 'book'].includes(c.v)));
  return b.done({
    answer: `$x=${s(soft ? xr : x)}$${c.u ? `（${uq(c, s(soft ? xr : x))}）` : ''}`,
    check: soft ? `$x=${s(xr)}$ とすると、合計は $${s(sr)}$。$${s(sr)}÷${n}$ を四捨五入すると $${m}$ で、問題の平均値と合う！` : odd ? `計算は合っているけれど、${c.what}が ${uq(c, s(x))}になるのは、おかしい。問題の数を、もう一度見なおしてみよう。` : `平均値を求めなおすと、$(${sumT(p.v.map((q) => (q ? s(q) : s(x))))})÷${n}=${m}$。問題の平均値と同じになった！`,
    doneGoal: 'わからなかった値が求められた！',
  });
}
