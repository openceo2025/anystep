/* グラフ。
 *   graph … 傾きと切片を使って、グラフをかく（分数の傾き・分数の切片も）
 *   trio  … 表をつくってグラフをかき、表・式・グラフの関係を見る
 *   look  … 式から、傾き・切片・右上がりか右下がりか・急かゆるやかを読み取る
 *   cmp   … 式の a や b を変えると、グラフがどう動くか（平行移動・向き）
 *   onpt  … 点が、グラフの上にあるか
 * どれも「点を打つ → 右へ・上へ進む → 線になる」が、目で追えるように、1手ずつ図を足していく。 */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { PW, at, paper, table, type Cell } from '../../figure/chart.ts';
import { Board, FuncFig, HOP, HOP_TALL, clearScale, hopsAll, isScaleNum } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { curve, dotp, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc0, ctr, eq, say } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { rNum, vals } from '../../kit/vals.ts';
import { mWidth, mx } from '../../math/m.ts';
import { nMx, qnum, sMx } from '../../math/num.ts';
import { Given, alt, altLin, fOf, fitPlane, labelAt, linMx, linPen, nOf, nameLine, neat, offAxis, pair, ptMx, rLin, sOf, scaleOf, spotsAt, stairsFig, subLine, subMx, subRows, whyB, whyFrac, whyRate, whyStraight, yAt, type Lin, type Mod, type Spot, type Src } from './core.ts';

/** 「上へ 2」「下へ 3」 */
const updn = (n: number): string => (n < 0 ? `下へ $${-n}$` : `上へ $${n}$`);
const name = (g: Plane, l: Lin, o: { low?: boolean; pen?: Pen; size?: number; avoid?: readonly El[] } = {}): El[] => nameLine(g, 'fn', l, `y=${linPen(l)}`, o);
const P2of = (x: Rat | number, y: Rat | number): P2 => [typeof x === 'number' ? x : qnum(x), typeof y === 'number' ? y : qnum(y)];

/* ---- グラフをかく（graph） ---- */

export interface Graph {
  k: 'graph';
  src: Src;
}
/** x も y も整数になる点を、x＝1, 2, 3 … の順にさがす。無ければ null */
function lattice(l: Lin): Rat | null {
  for (let x = 0; x <= Math.max(l.a.d, 1); x++) if (yAt(l, x).d === 1) return Q(x);
  return null;
}
/** 傾きの意味 */
const whySlope = (l: Lin): Why =>
  why(
    `傾き $${nOf(l, l.a)}$ で、なぜ${l.a.n < 0 ? '下' : '上'}へ ${Math.abs(l.a.n)} なの？`,
    `傾きは、変化の割合と同じ数。$x$ が 1 増える（右へ 1）と、$y$ は $${nOf(l, l.a)}$ 増える。${l.a.n < 0 ? '負の数だけ増えるので、**下**へ進む。' : 'だから、**上**へ進む。'}`,
    [
      { play: [stairsFig(l, { show: 1 }), stairsFig(l, { show: 2 }), stairsFig(l)], note: `右へ 1 進むたびに、${l.a.n < 0 ? '下' : '上'}へ $${Math.abs(l.a.n)}$` },
      { lines: [calc0(`#c{${nOf(l, l.a)}}=[#c{${nOf(l, l.a)}}/#b{1}]`)], note: `分数で書くと、下の $1$ が右へ、上の $${nOf(l, l.a)}$ が${l.a.n < 0 ? '下' : '上'}へ進む数` },
    ],
    l.a.n < 0 ? '傾きが負の数のときに、上へ進んでしまうまちがいが多いよ。' : '右へ進む数と、上へ進む数を、逆にしないこと。',
  );
function solveGraph(p: Graph): ReturnType<Mod<Graph>['solve']> {
  const { src } = p,
    b = steps(),
    G = new Given(src);
  /* 小数の傾きは、進み方を決めるために分数になおす */
  const l: Lin = { ...src.l, dec: false };
  const turned = src.l.dec && (l.a.d !== 1 || l.b.d !== 1);
  const d = l.a.d,
    n = l.a.n,
    whole = l.b.d === 1;
  const found = whole ? Q0 : lattice(l);
  const x0 = found ?? Q0,
    y0 = yAt(l, x0);
  const pt = (t: number): [Rat, Rat] => [qadd(x0, Q(t * d)), qadd(y0, Q(t * n))];
  /* 3つ目の点：ふつうは、もう1回右へ。たてに長くなりすぎるときは、左へもどる */
  const span = (ts: number[]): number => {
    const ys = [0, ...ts.map((t) => qnum(pt(t)[1]))];
    return Math.max(...ys) - Math.min(...ys);
  };
  const back = span([0, 1, 2]) > 14 && span([-1, 0, 1]) < span([0, 1, 2]) - 1;
  const t3 = back ? -1 : 2;
  const P = [0, 1, t3].map((t) => P2of(...pt(t)));
  const g = fitPlane([...P, [0, qnum(l.b)]], { h: 250, least: 9, leastY: 8 });
  const dot = (i: number, o: { t?: boolean; hot?: boolean } = {}): El[] =>
    g.pt(`p${i}`, P[i], o.t ? ptMx(...pt([0, 1, t3][i])) : '', { pen: i === 0 && whole ? 'd' : 'a', r: 5, ...(o.hot ? { hot: true } : {}), ...spots[i] });
  const st = (i: number, k: 1 | 2 = 2, faint: boolean = false): El[] => {
    const [from, dx, dy] = i === 1 ? [P[0], d, n] : back ? [P[0], -d, -n] : [P[1], d, n];
    /* 名札の場所が決まったあとは、進んだ先の点の名札にも、かさならないようにする */
    const s = neat(offAxis(g.stair(`s${i}`, from, dx, dy, { tx: sMx(dx), ty: sMx(dy) }), scaleOf(g)), (q) => g.scene([...q, ...(spots.length > 2 ? dot(i, { t: true }) : [])], ''));
    const out = k === 1 ? s.filter((e) => !/-y/.test(e.id)) : s;
    return faint ? out.filter((e) => e.k !== 'txt').map((e) => ({ ...e, o: 0.35 })) : out;
  };
  /* 点の名札の置き場所は、はじめに1回だけ決める（手が進んでも、動かないように） */
  const spots: Spot[] = [];
  P.forEach((q, i) => {
    const v = ptMx(...pt([0, 1, t3][i]));
    spots.push(labelAt(g, l, q, v, [...st(1), ...st(2), ...P.flatMap((r, j) => (j === i ? [] : [dotp('_', r)])), ...spots.map((s, j) => txt('_', P[j], ptMx(...pt([0, 1, t3][j])), { size: 14, ...s }))]));
  });
  const A = nMx(l.a),
    B = nMx(l.b);
  const move = `右へ $${d}$、${updn(n)}`;
  /* 式を書くすみ：右上か右下の、x 軸にかからないほう */
  const ky = scaleOf(g).ky,
    tall = d > 1 || l.b.d > 1 ? 24 : 15;
  const corner = P2of(g.x1 - (g.x1 - g.x0) * 0.03, [g.y1 - (tall + 4) / ky, g.y0 + (tall + 4) / ky].find((y) => Math.abs(y) * ky > tall) ?? g.y1);

  b.start(G.line(), { label: '問題の式', goal: 'グラフをかく', desc: '傾きと切片を使って、点を打ち、直線をひく', fig: g.scene([], 'まだ何もかいていない座標平面') });
  G.tidy(b);
  if (turned)
    b.add(eq('y', linPen(l)), {
      label: '小数を分数になおす',
      goal: '右へ・上へ進む数が分かる形にする',
      desc: `$${nMx(l.a, true)}=${A}$。分数なら、進む数がそのまま読める`,
      why: why('なぜ、分数になおすの？', '傾きは「右へどれだけ、上へどれだけ」の**割合**。分数なら、分母が右、分子が上、とすぐに分かる。', [{ lines: [calc0(`${nMx(l.a, true)}=#c{[${n}/${d}]}`)], note: `右へ $${d}$、${n < 0 ? '下' : '上'}へ $${Math.abs(n)}$` }]),
    });
  b.add([ctr(`"傾き"=#c{${A}}`), ctr(`"切片"=#d{${B}}`)], {
    label: '傾きと切片を読む',
    goal: '式から、傾きと切片を読み取る',
    desc: `$y=ax+b$ の $a$ が傾き、$b$ が切片`,
    fig: g.scene([g.tag('fn', corner, `y=${linPen(l)}`, { anchor: 'r', size: 17 })], '座標平面。すみに、式が書いてある'),
    fresh: true,
  });
  const quizAt: Quiz[] = choose('はじめに点を打つのは、どこ？', `$${ptMx(0, l.b)}$`, [
    l.b.n !== 0 && [`$${ptMx(l.b, 0)}$`, 'それは $x$ 軸の上の点。切片は、$y$ 軸の上の数だよ'],
    [`$${ptMx(0, l.a)}$`, `$${A}$ は傾き。はじめの点は、切片で決まるよ`],
    [`$${ptMx(0, qneg(l.b))}$`, '切片の符号も、よく見よう'],
    [`$${ptMx(l.a, l.b)}$`, '傾きは、点の場所ではなく、進み方を表すよ'],
    l.b.n === 0 && [`$${ptMx(1, 0)}$`, '式の $x$ に $0$ を入れると、$y$ はいくつかな'],
  ]);
  if (whole)
    b.add(ctr(`"点"${ptMx(0, l.b, false, 'd')}`), {
      label: '切片に点を打つ',
      goal: '$y$ 軸の上に、はじめの点を打つ',
      desc: l.b.n ? `切片が $#d{${B}}$ なので、$y$ 軸の $${B}$ の所` : '切片が $0$ なので、原点から始める',
      fig: g.scene([...dot(0, { t: true, hot: true })], `y 軸の上の点 ${alt(ptMx(0, l.b))}`),
      why: whyB(l),
      quiz: quizAt,
      fresh: true,
    });
  else if (found) {
    const tries = Array.from({ length: qnum(found) }, (_, i) => i + 1);
    const showTry = tries.length > 4 ? [...tries.slice(0, 2), tries[tries.length - 1]] : tries;
    b.add(say(`切片は $#d{${B}}$。目もりの**間**なので、点を正しく打ちにくい`), {
      label: '切片の場所を見る',
      goal: '打ちやすい点があるかを考える',
      desc: '$x$ も $y$ も整数になる点なら、方眼のかどに、ぴったり打てる',
      fig: g.scene([...g.pt('b', [0, qnum(l.b)], B, { pen: 'd', hollow: true, r: 5, ...labelAt(g, l, [0, qnum(l.b)], B) })], `切片 ${alt(B)} は、目もりの間にある`),
      fresh: true,
    });
    b.add(subRows(l, showTry), {
      label: '整数になる点をさがす',
      goal: '$x$ に 1、2 …を入れて、$y$ が整数になる所をさがす',
      desc: `$x=${nMx(found)}$ のとき $y=${nMx(y0)}$。点 $${ptMx(x0, y0)}$ なら、正しく打てる`,
      fig: g.scene([dotp('b', [0, qnum(l.b)], { pen: 'g', hollow: true, r: 4.4 }), ...tries.slice(0, -1).map((x) => dotp(`t${x}`, [x, fOf(l)(x)], { pen: 'g', hollow: true, r: 4.4 })), ...dot(0, { t: true, hot: true })], `x が 1、2 …の点。${alt(ptMx(x0, y0))} だけが、方眼のかどにある`),
      why: why(
        '切片から始めなくていいの？',
        '直線が通る点なら、**どの点から始めても同じ**直線になる。だから、いちばん打ちやすい点を使う。',
        [{ play: [0, 1, 2].map((t) => g.scene([...g.line('f', qnum(l.a), qnum(l.b), { o: 0.5 }), dotp('p', P2of(...pt(t)), { r: 6, hot: true })], `直線の上の点 ${alt(ptMx(...pt(t)))}`)), note: `どの点から「${move.replace(/\$/g, '')}」に進んでも、同じ直線の上` }],
        '目分量で切片を打つと、直線が少しずつずれてしまう。',
      ),
      quiz: choose('方眼のかどに、ぴったり打てる点は、どれ？', `$${ptMx(x0, y0)}$`, [
        [`$${ptMx(0, l.b)}$`, `$${B}$ は、目もりの間にあるよ`],
        [`$${ptMx(x0, qadd(y0, Q1))}$`, `$x=${nMx(x0)}$ を式に入れて、計算してみよう`],
        [`$${ptMx(y0, x0)}$`, '先に書くのが $x$、あとに書くのが $y$ だよ'],
        [`$${ptMx(qadd(x0, Q(d)), y0)}$`, `$x=${nMx(qadd(x0, Q(d)))}$ を式に入れて、計算してみよう`],
      ]),
      fresh: true,
    });
  } else
    b.add(ctr(`"点"${ptMx(0, l.b, false, 'd')}`), {
      label: '切片に点を打つ',
      goal: '$y$ 軸の上に、はじめの点を打つ',
      desc: `この式には、$x$ も $y$ も整数になる点が無い。目もりの間の $${B}$ の所に打つ`,
      fig: g.scene([...dot(0, { t: true, hot: true })], `y 軸の上の点 ${alt(ptMx(0, l.b))}`),
      why: whyB(l),
      quiz: quizAt,
      fresh: true,
    });
  b.group({
    label: '傾きの分だけ進む',
    goal: '傾きを使って、2つ目の点を打つ',
    desc: `傾き $#c{${A}}$ なので、${move}`,
    quiz: choose(`傾き $${A}$ のとき、つぎの点へは、どう進む？`, move, [
      d !== Math.abs(n) && [`右へ $${Math.abs(n)}$、${updn(n < 0 ? -d : d)}`, d === 1 ? '右へは $1$。上下に進むのが、傾きの数だよ' : '分母と分子が逆だよ。分母が右、分子が上下'],
      [`右へ $${d}$、${updn(-n)}`, '傾きの符号を見よう'],
      d !== 1 && [`右へ $1$、${updn(n)}`, `右へ $1$ なら、進むのは $${A}$ だけ。分数にならない進み方を考えよう`],
      l.b.n !== 0 && l.b.d === 1 && [`右へ $${d}$、${updn(l.b.n)}`, `$${B}$ は切片。進み方は、傾きで決まるよ`],
      d === 1 && [`右へは進まず、${updn(n)}`, '傾きは、右へ $1$ 進んだときの変化。右へも進むよ'],
    ]),
  });
  const X = pt(0),
    Y = pt(1),
    Z = pt(t3);
  b.step(ctr(pair(`${nMx(X[0])}#b{+${d}}`, nMx(X[1]))), { label: '右へ進む', desc: `$x$ が $${d}$ 増える所まで、右へ`, fig: g.scene([...dot(0), ...st(1, 1)], `はじめの点から、右へ ${d}`), fresh: true });
  b.step(ctr(`${pair(`${nMx(X[0])}#b{+${d}}`, `${nMx(X[1])}#c{${sMx(n)}}`)}=${ptMx(...Y)}`), {
    label: `${n < 0 ? '下' : '上'}へ進んで、点を打つ`,
    desc: `${updn(n)} 進んだ所が、2つ目の点 $${ptMx(...Y)}$`,
    fig: g.scene([...dot(0), ...st(1), ...dot(1, { t: true, hot: true })], `右へ ${d}、${n < 0 ? '下' : '上'}へ ${Math.abs(n)} 進んだ点 ${alt(ptMx(...Y))}`),
    why: d === 1 ? whySlope(l) : whyFrac(l),
  });
  b.add(ctr(`${back ? pair(`${nMx(X[0])}#b{-${d}}`, `${nMx(X[1])}#c{${sMx(-n)}}`) : pair(`${nMx(Y[0])}#b{+${d}}`, `${nMx(Y[1])}#c{${sMx(n)}}`)}=${ptMx(...Z)}`), {
    label: back ? '反対がわにも進む' : 'もう1回進む',
    goal: '3つ目の点を打って、確かめる',
    desc: back ? `左へ $${d}$ なら、${updn(-n)}。向きをどちらも逆にする` : `同じだけ進むと、点 $${ptMx(...Z)}$。3つの点が一直線にならぶ`,
    fig: g.scene([...dot(0), ...st(1, 2, true), ...dot(1), ...st(2), ...dot(2, { t: true, hot: true })], `3つ目の点 ${alt(ptMx(...Z))}`),
    fresh: true,
    why: why(
      '点は、いくつ打てばいいの？',
      '直線は、**2つの点**が決まれば1本に決まる。3つ目の点は、打ちまちがいが無いかを確かめるため。',
      [
        { play: [g.scene([dotp('p0', P[0], { r: 5 }), ...[0.5, -0.4, 2].map((k, i) => g.line(`q${i}`, qnum(l.a) + k * (qnum(l.a) < 0 ? -1 : 1), P[0][1] - (qnum(l.a) + k * (qnum(l.a) < 0 ? -1 : 1)) * P[0][0], { pen: 'g', w: 1.6, o: 0.7 })[0])], '点が1つだと、直線は何本でもひける'), g.scene([dotp('p0', P[0], { r: 5 }), dotp('p1', P[1], { r: 5 }), ...g.line('f', qnum(l.a), qnum(l.b))], '点が2つあると、直線は1本に決まる')], note: '点が1つだと、直線は何本もひける。2つあれば、1本だけになる', ms: 1300 },
        { text: '点と点が近いと、少しのずれで直線が大きくかたむく。はなれた点も使うと、正確にかける。' },
      ],
    ),
  });
  b.add(eq('y', linPen(l)), {
    label: '直線をひく',
    goal: '点を通る直線を、はしまでひく',
    desc: '3つの点を通る直線を、方眼のはしからはしまでひく',
    fig: g.scene([...g.line('f', qnum(l.a), qnum(l.b)), ...name(g, l, { avoid: [...dot(0), ...dot(1), ...dot(2)] }), ...dot(0), ...dot(1), ...dot(2)], `${altLin(l)} のグラフ。${n < 0 ? '右下がり' : '右上がり'}の直線`),
    why: whyStraight(l),
    quiz: choose('かいたグラフは、どんな直線になる？', n < 0 ? '右下がりの直線' : '右上がりの直線', [
      [n < 0 ? '右上がりの直線' : '右下がりの直線', '傾きの符号を見よう'],
      ['点の所だけで止まる線', '式に合う点は、もっと先にもあるよ'],
      l.b.n !== 0 && ['かならず原点を通る直線', `$x=0$ のとき、$y$ は $${B}$ だよ`],
      l.b.n === 0 && ['原点を通らない直線', '$x=0$ のとき、$y$ はいくつかな'],
    ]),
    fresh: true,
  });
  const cx = back ? pt(-1) : pt(2);
  return b.done({
    answer: `点 $${ptMx(...X)}$ と $${ptMx(...Y)}$ を通る直線`,
    check: `$x=${nMx(cx[0])}$ を式に入れると $y=${subLine(l, cx[0], 'k', 'k')}$。3つ目の点 $${ptMx(...cx)}$ と同じ。グラフの上の点は、ぜんぶ式に合っている！`,
    doneGoal: 'グラフがかけた！',
  });
}
export const graphMod: Mod<Graph> = {
  kind: {
    k: 'graph',
    name: 'グラフをかく',
    group: 'グラフ',
    sub: '傾きと切片を使って',
    form: '$y=$ {0}',
    f: [{ name: '式', keys: ['x', 'frac', 'paren'], size: 'l' }],
    ex: [vals('graph', ['2x+1']), vals('graph', ['-3x+4']), vals('graph', ['[2/3]x-1']), vals('graph', ['-[1/2]x+3']), vals('graph', ['[2/3]x-[1/3]']), vals('graph', ['0.5x+2'])],
    note: '分数の傾きや、分数の切片もかける',
  },
  read: (v) => ({ k: 'graph', src: rLin(v.f[0]) }),
  text: (p) => `y＝${alt(p.src.s)} のグラフをかく`,
  ask: (p) => ({ text: '次の一次関数の**グラフ**をかこう。', lines: [eq('y', p.src.s)] }),
  start: () => 'グラフをかく',
  solve: solveGraph,
};

/* ---- 表をつくって、グラフをかく（trio） ---- */

export interface Trio {
  k: 'trio';
  src: Src;
  xs: number[];
}
function readTrio(v: Parameters<Mod<Trio>['read']>[0]): Trio {
  const src = rLin(v.f[0]);
  const d = src.l.dec && src.l.a.d > 4 ? 1 : src.l.a.d;
  const xs = d > 6 ? [-d, 0, d] : [-2, -1, 0, 1, 2].map((i) => i * d);
  return { k: 'trio', src, xs };
}
function solveTrio(p: Trio): ReturnType<Mod<Trio>['solve']> {
  const { l } = p.src,
    { xs } = p,
    b = steps(),
    G = new Given(p.src);
  const n = xs.length,
    m = (n - 1) / 2,
    dx = xs[1] - xs[0],
    dy = qmul(l.a, Q(dx));
  const isTall = (q: Rat): boolean => q.d !== 1 && !(l.dec && 1000 % q.d === 0);
  const F = new FuncFig({ xs, ys: (x) => yAt(l, x), top: HOP, bottom: isTall(dy) ? HOP_TALL : HOP, dec: l.dec });
  const Y = (x: number): string => nOf(l, yAt(l, x));
  const line = F.g.line('f', qnum(l.a), qnum(l.b));
  const HS = [...hopsAll('x', n, `+${dx}`), ...hopsAll('y', n, sOf(l, dy))];
  const tab = xs.map((x) => `x が ${alt(nMx(x))} のとき ${alt(Y(x))}`).join('、');
  const x1 = xs[0];
  b.start(G.line(), { label: '問題の式', goal: '表をつくって、グラフをかく', desc: `$x$ に数を入れて、$y$ の値を求めていく`, fig: F.scene({ y: 'none', alt: `x が ${xs.map((x) => alt(nMx(x))).join('、')} の表。y はまだ空いている` }) });
  G.tidy(b);
  b.group({
    label: '表をうめる',
    goal: '$x$ の値を式に入れて、$y$ を求める',
    desc: '式の $x$ に、表の数を順に入れて計算する',
    quiz: choose(`$x=${nMx(x1)}$ のとき、$y$ の値は？`, `$y=${Y(x1)}$`, [
      [`$y=${nOf(l, qadd(qneg(qmul(l.a, Q(x1))), l.b))}$`, '負の数をかけるときの符号を、たしかめよう'],
      l.b.n !== 0 && [`$y=${nOf(l, qmul(l.a, Q(x1)))}$`, `$${sOf(l, l.b)}$ を、わすれずに計算しよう`],
      [`$y=${nOf(l, qneg(yAt(l, x1)))}$`, '符号を、もう一度たしかめよう'],
      [`$y=${nOf(l, yAt(l, xs[1]))}$`, `$x=${nMx(x1)}$ を入れているか、たしかめよう`],
    ]),
  });
  b.step(subRows(l, [x1]), { label: '左はしの列を求める', desc: `$x=${nMx(x1)}$ を入れる。負の数は、かっこをつけて計算する`, fig: F.scene({ y: [0], dots: 'none', pick: { 0: 'b' }, alt: `表のいちばん左。x が ${alt(nMx(x1))} のとき、y は ${alt(Y(x1))}` }), fresh: true });
  b.step(subRows(l, xs.slice(1)), {
    label: 'のこりの列を求める',
    desc: dx === 1 ? '同じように、$x$ を 1 ずつ大きくして計算する' : `$x$ を $${dx}$ ずつ大きくする。分母の倍数にすると、$y$ が整数になる`,
    fig: F.scene({ dots: 'none', alt: `表がうまった。${tab}` }),
    fresh: true,
    why:
      dx === 1
        ? why('$x$ の値は、何を入れてもいいの？', '**どんな数でも**よい。計算しやすくて、グラフの中に入る小さい数をえらぶ。', [{ text: '$0$ と、その左右の数を入れておくと、グラフのようすが分かりやすい。' }, { lines: [eq('y', subLine(l, 0))], note: '$x=0$ は、計算がいちばん楽' }])
        : why(`なぜ、$x$ を $${dx}$ ずつにするの？`, `傾きの分母が $${dx}$ なので、$x$ が $${dx}$ の倍数だと、**約分されて整数**になる。`, [{ lines: subRows(l, [1, dx]), note: `$x=1$ だと分数、$x=${dx}$ なら整数` }], '$x$ が 1 のときも、もちろんグラフの上の点。打ちにくいだけだよ。'),
  });
  b.add(say(`${xs.map((x) => `$${ptMx(x, yAt(l, x), l.dec)}$`).join('、')} の点を打つ`), {
    label: '点を打つ',
    goal: '表の $x$ と $y$ の組を、点にする',
    desc: `表の1列が、グラフの点1つになる。左が $x$、右が $y$`,
    fig: F.scene({ drops: xs.map((_, i) => i), alt: `表の列の真下に、点が ${n} こならんだ` }),
    fresh: true,
    quiz: choose(`表の $x=${nMx(xs[n - 1])}$ の列は、どの点になる？`, `$${ptMx(xs[n - 1], yAt(l, xs[n - 1]), l.dec)}$`, [
      [`$${ptMx(yAt(l, xs[n - 1]), xs[n - 1], l.dec)}$`, '先に書くのが $x$、あとに書くのが $y$ だよ'],
      [`$${ptMx(xs[n - 1], yAt(l, xs[n - 2]), l.dec)}$`, 'となりの列と、まちがえていないかな'],
      [`$${ptMx(0, yAt(l, xs[n - 1]), l.dec)}$`, `$x$ は $0$ ではなく $${nMx(xs[n - 1])}$ だよ`],
    ]),
  });
  b.add(eq('y', linPen(l)), {
    label: '直線で結ぶ',
    goal: '点を通る直線をひく',
    desc: '点が一直線にならんだ。はしからはしまで、直線をひく',
    fig: F.scene({ on: line, alt: `${altLin(l)} のグラフ` }),
    why: whyStraight(l),
    fresh: true,
  });
  b.add([ctr(`x=0→y=#d{${Y(0)}}`), ctr(`"切片"=#d{${Y(0)}}`)], {
    label: '切片をくらべる',
    goal: '表・式・グラフの、同じ所を見つける',
    desc: `表の $x=0$ の列、式の数の項、$y$ 軸と交わる所。どれも $#d{${Y(0)}}$`,
    fig: F.scene({ on: line, pick: { [m]: 'd' }, drops: [m], eq: `y=${linPen(l)}`, alt: `表の x＝0 の列と、グラフが y 軸と交わる点が、同じ色` }),
    why: whyB(l),
    quiz: choose('グラフが $y$ 軸と交わる点は、表のどの列？', '$x=0$ の列', [
      ['$y=0$ の列', '$y$ 軸の上では、$x$ がいくつかな'],
      ['いちばん左の列', '表のはしは、たまたま選んだ数だよ'],
      [`$x=1$ の列`, '$y$ 軸の上では、$x$ がいくつかな'],
    ]),
    fresh: true,
  });
  b.add(calc0(isTall(dy) || dx === 1 || nOf(l, l.a) === `[${nOf(l, dy)}/${dx}]` || nOf(l, l.a) === `-[${nOf(l, qneg(dy))}/${dx}]` ? `"傾き"=#c{${nOf(l, l.a)}}` : `"傾き"=[#c{${nOf(l, dy)}}/#b{${dx}}]=#c{${nOf(l, l.a)}}`), {
    label: '傾きをくらべる',
    goal: '表の増え方と、グラフの階段をくらべる',
    desc: `表で「$x$ が $+${dx}$、$y$ が $${sOf(l, dy)}$」、グラフで「右へ $${dx}$、${l.a.n < 0 ? '下' : '上'}へ $${nOf(l, qabs(dy))}$」。同じこと`,
    fig: F.scene({ hops: HS, on: [...line, ...xs.slice(0, -1).flatMap((x, i) => F.g.stair(`s${i}`, [x, fOf(l)(x)], dx, qnum(dy)))], alt: `表の矢印 ${alt(sOf(l, dy))} と、グラフの階段の高さが同じ` }),
    why: whyRate(l, Q(xs[m]), Q(xs[n - 1])),
    quiz: choose('グラフの傾きは、表のどこに出ている？', '$x$ が 1 増えるときの、$y$ の増え方', [
      ['$x=0$ のときの $y$ の値', 'それは切片のほうだよ'],
      ['表のいちばん右の $y$ の値', '1つの値ではなく、となりとの**ちがい**を見よう'],
      ['$x$ の値の数', '$y$ が、どう変わっていくかを見よう'],
    ]),
    fresh: true,
  });
  return b.done({
    answer: `傾き $${nOf(l, l.a)}$、切片 $${nOf(l, l.b)}$ の直線`,
    check: `表に無い $x=${nMx(xs[n - 1] + dx)}$ でも調べてみよう。式では $y=${subLine(l, xs[n - 1] + dx, 'k', 'k')}$。表の右はしに $${sOf(l, dy)}$ しても $${Y(xs[n - 1])}${sOf(l, dy)}=${Y(xs[n - 1] + dx)}$。同じになった！`,
    doneGoal: '表・式・グラフがつながった！',
  });
}
export const trioMod: Mod<Trio> = {
  kind: {
    k: 'trio',
    name: '表からグラフをかく',
    group: 'グラフ',
    sub: '表・式・グラフをならべる',
    form: '$y=$ {0}',
    f: [{ name: '式', keys: ['x', 'frac', 'paren'], size: 'l' }],
    ex: [vals('trio', ['2x-1']), vals('trio', ['-x+3']), vals('trio', ['[1/2]x+1']), vals('trio', ['-[2/3]x+2'])],
  },
  read: readTrio,
  text: (p) => `y＝${alt(p.src.s)} の表とグラフ`,
  ask: (p) => ({ text: '$x$ と $y$ の**表**をつくって、**グラフ**をかこう。', lines: [eq('y', p.src.s)] }),
  start: () => '表をつくって、グラフをかく',
  solve: solveTrio,
};

/* ---- 傾き・切片・増減を読み取る（look） ---- */

export interface Look {
  k: 'look';
  src: Src;
}
function solveLook(p: Look): ReturnType<Mod<Look>['solve']> {
  const { l } = p.src,
    b = steps(),
    G = new Given(p.src);
  const f = fOf(l),
    dec = l.dec,
    A = nOf(l, l.a),
    B = nOf(l, l.b),
    neg = l.a.n < 0;
  const d = dec ? 1 : l.a.d;
  const one: Lin = { a: neg ? Q(-1) : Q1, b: l.b, dec };
  const g = fitPlane([[0, qnum(l.b)], [d, f(d)], [-1, f(-1)], [2, f(2)]], { h: 244, least: 9, leastY: 8 });
  const line = (o: number = 1): El[] => g.line('f', qnum(l.a), qnum(l.b), { o });
  const st = g.stair('s', [0, qnum(l.b)], d, qnum(qmul(l.a, Q(d))), { tx: `+${d}`, ty: sOf(l, qmul(l.a, Q(d))) });
  const b0 = dotp('b', [0, qnum(l.b)], { pen: 'd', r: 5.4 });
  const bt = txt('bt', [0, qnum(l.b)], B, { pen: 'd', bold: true, size: 15, box: true, anchor: 'r', dx: -9, dy: neg ? 9 : -9 });
  /* 直線の上を歩く点（右上がり・右下がりを見せる） */
  const s0 = g.line('_', qnum(l.a), qnum(l.b))[0] as Extract<El, { k: 'seg' }>;
  const lo = s0.a[0] < s0.b[0] ? s0.a : s0.b,
    hi = s0.a[0] < s0.b[0] ? s0.b : s0.a;
  const at01 = (t: number): P2 => [lo[0] + (hi[0] - lo[0]) * (0.12 + 0.76 * t), lo[1] + (hi[1] - lo[1]) * (0.12 + 0.76 * t)];
  const walk = (t: number): Scene => {
    const q = at01(t),
      s = at01(0);
    return g.scene([...line(), seg('wx', [s[0], 0], [q[0] + 1e-3, 0], { pen: 'b', w: 6, o: 0.5 }), seg('wy', [0, s[1]], [0, q[1] + 1e-3], { pen: 'c', w: 6, o: 0.5 }), dotp('w', q, { pen: 'a', r: 7, hot: true })], `点が、左から右へ歩く。${neg ? '下って' : '上って'}いく`);
  };
  const size = qnum(qabs(l.a)),
    cmp1 = size > 1 ? '急' : size < 1 ? 'ゆるやか' : '同じ';
  const wrong = -qnum(l.b) / qnum(l.a);
  b.start(G.line(), { label: '問題の式', goal: '式から、グラフのようすを読み取る', desc: '$y=ax+b$ の $a$ と $b$ を見れば、グラフのようすが分かる', fig: g.scene(line(0.35), `${altLin(l)} のグラフ`) });
  G.tidy(b);
  b.add([eq('y', linPen(l)), ctr(`"傾き"=#c{${A}}`)], {
    label: '傾きを読み取る',
    goal: '$x$ についている数を見る',
    desc: d === 1 ? `右へ $1$ 進むと、${neg ? '下' : '上'}へ $${nOf(l, qabs(l.a))}$ 進む直線` : `右へ $${d}$ 進むと、${neg ? '下' : '上'}へ $${Math.abs(l.a.n)}$ 進む直線`,
    fig: g.scene([...line(0.5), ...st], `直線の上の階段。右へ ${d}、たてへ ${alt(sOf(l, qmul(l.a, Q(d))))}`),
    why: why(
      '傾きって、何のこと？',
      '右へ 1 進んだときに、**上へどれだけ進むか**を表す数。変化の割合と同じ $a$ になる。',
      [
        { play: [stairsFig(l, { show: 1 }), stairsFig(l, { show: 2 }), stairsFig(l)], note: `どこから始めても、右へ $1$ で $${sOf(l, l.a)}$` },
        { text: '分数で書くと「上へ進む数 ÷ 右へ進む数」。坂道の急さを、数で表したもの。' },
      ],
      '「右へ進む数 ÷ 上へ進む数」では、逆になってしまうよ。',
    ),
    quiz: choose('この直線の傾きは、いくつ？', `$${A}$`, [
      l.b.n !== 0 && [`$${B}$`, 'それは切片。$x$ についている数は、どれかな'],
      [`$${nOf(l, qneg(l.a))}$`, '符号も、傾きの一部だよ'],
      [`$${linMx({ ...l, b: Q0 }) === 'x' ? '1x' : linMx({ ...l, b: Q0 })}$`, '$x$ はつけずに、数だけを答えるよ'],
      size !== 1 && [`$${nOf(l, qdiv(Q1, l.a))}$`, '「上へ進む数 ÷ 右へ進む数」だよ'],
    ]),
    fresh: true,
  });
  b.add(ctr(`"切片"=#d{${B}}`), {
    label: '切片を読み取る',
    goal: '$y$ 軸と交わる所の数を見る',
    desc: l.b.n ? `$y$ 軸の $${B}$ の所を通る` : '$b$ が書いていないのは $b=0$ のこと。原点を通る',
    fig: g.scene([...line(0.5), b0, bt], `直線が y 軸と交わる点。${alt(B)}`),
    why: whyB(l),
    quiz: choose('この直線の切片は、いくつ？', `$${B}$`, [
      [`$${A}$`, 'それは傾きだよ'],
      l.b.n !== 0 && [`$${nOf(l, qneg(l.b))}$`, '数の前の符号も、切片の一部だよ'],
      l.b.n !== 0 && Number.isInteger(wrong) && [`$${nMx(wrong)}$`, 'それは $x$ 軸と交わる所。切片は $y$ 軸で見るよ'],
      l.b.n === 0 && ['切片は無い', '$b$ を書いていないときは、$b=0$ だよ'],
      [`$${nOf(l, qadd(l.a, l.b))}$`, '$x=0$ を入れたときの $y$ が、切片だよ'],
    ]),
    fresh: true,
  });
  b.add([say(`傾き $#c{${A}}$ は**${neg ? '負の数' : '正の数'}** → **${neg ? '右下がり' : '右上がり'}**`), say(`$x$ が増加すると、$y$ は**${neg ? '減少' : '増加'}**する`)], {
    label: '向きを決める',
    goal: '右上がりか、右下がりかを決める',
    desc: `点を右へ歩かせると、${neg ? '下って' : '上って'}いく`,
    fig: walk(1),
    tween: walk,
    ms: 1800,
    why: whySign(l),
    quiz: choose('$x$ が増加すると、$y$ はどうなる？', neg ? '減少する' : '増加する', [
      [neg ? '増加する' : '減少する', '傾きの符号を見よう'],
      ['変わらない', '傾きが $0$ のときだけだよ'],
      l.b.n !== 0 && [`$${B}$ になったら止まる`, '切片は、$y$ 軸と交わる所の数だよ'],
    ]),
    fresh: true,
  });
  const u = neg ? '-1' : '1';
  b.add(say(size === 1 ? `かたむきの急さは、**ななめ 45°**` : `傾き $${u}$ の直線より、**${cmp1}**`), {
    label: '急さをくらべる',
    goal: '傾きの大きさを見る',
    desc: size === 1 ? '右へ 1 進むと、たてにも 1 進む。方眼の対角線を通っていく' : size > 1 ? `右へ 1 進むと、たてに $${nOf(l, qabs(l.a))}$ も進む。点線の直線は、たてに $1$ だけ` : `右へ 1 進んでも、たてには $${nOf(l, qabs(l.a))}$ だけ。点線の直線は、たてに $1$ 進む`,
    fig: g.scene([...g.line('one', qnum(one.a), qnum(l.b), { pen: 'g', dash: true, w: 2 }), ...line(), b0, ...(g.x1 >= 1 ? [seg('c1', [1, qnum(l.b)], [1, f(1)], { pen: 'c', w: 3.4, ends: '>' })] : [])], `灰色の点線は、傾き ${neg ? '−1' : '1'} の直線。それより${size === 1 ? '同じ急さ' : cmp1}`),
    why: whySteep(neg),
    quiz: choose(`傾き $${u}$ の直線（点線）とくらべると、急さは？`, size === 1 ? '同じ' : size > 1 ? '急になる' : 'ゆるやかになる', [
      size !== 1 && ['同じ', '右へ 1 進んだときに、たてにどれだけ進むかな'],
      size <= 1 && ['急になる', '右へ 1 進んだときに、たてにどれだけ進むかな'],
      size >= 1 && ['ゆるやかになる', '右へ 1 進んだときに、たてにどれだけ進むかな'],
    ]),
    fresh: true,
  });
  return b.done({
    answer: `傾き $${A}$、切片 $${B}$、**${neg ? '右下がり' : '右上がり'}**`,
    check: `数を入れてみよう。$x=0$ で $y=${B}$、$x=1$ で $y=${nOf(l, yAt(l, 1))}$、$x=2$ で $y=${nOf(l, yAt(l, 2))}$。$y$ は $${B}$ から始まって、$${nOf(l, qabs(l.a))}$ ずつ${neg ? '減って' : '増えて'}いる！`,
    doneGoal: 'グラフのようすが分かった！',
  });
}
const whySign = (l: Lin): Why => {
  const m = qabs(l.a),
    d = m.d;
  const g = fitPlane([[d, m.n], [d, -m.n], [-d, m.n], [-d, -m.n]], { h: 222, least: 8, leastY: 7 });
  const v = (s: 1 | -1): Scene =>
    g.scene([...g.line('f', s * qnum(m), 0), ...g.stair('s', [0, 0], d, s * m.n, { tx: `+${d}`, ty: sMx(s * m.n) })], `傾き ${alt(nMx(qmul(m, Q(s))))} の直線。${s > 0 ? '右上がり' : '右下がり'}`);
  return why(
    '傾きの符号で、なぜ向きが決まるの？',
    '右へ進んだとき、$y$ が増えれば上へ、減れば下へ行く。$a>0$ なら**右上がり**、$a<0$ なら**右下がり**。',
    [{ play: l.a.n < 0 ? [v(1), v(-1)] : [v(-1), v(1)], note: `傾きが $${nMx(m)}$ のときと、$${nMx(qneg(m))}$ のとき`, ms: 1300 }, { text: '「右上がり・右下がり」は、いつも**左から右へ**見て言う。右から左へ見ると、反対に見えるので注意。' }],
    '切片が負の数でも、右下がりとは限らない。向きを決めるのは、傾きの符号だけ。',
  );
};
const whySteep = (neg: boolean): Why => {
  const g = new Plane({ x: [-1, 6], y: neg ? [-6, 1] : [-1, 6], sx: 1, sy: 1, h: 222 });
  const s = neg ? -1 : 1;
  const v = (a: Rat): Scene => g.scene([...g.line('f', s * qnum(a), 0), ...g.stair('s', [0, 0], a.d, s * a.n, { tx: `+${a.d}`, ty: sMx(s * a.n) })], `傾き ${alt(nMx(qmul(a, Q(s))))} の直線`);
  return why(
    '急かどうかは、どこで決まるの？',
    `$a$ の**絶対値**（符号をとった大きさ）で決まる。大きいほど、右へ 1 進んだときに、たくさん${neg ? '下' : '上'}がるので急になる。`,
    [{ play: [v(Q(1, 2)), v(Q1), v(Q(2)), v(Q(3))], note: `傾きが $${neg ? '-' : ''}[1/2]$、$${neg ? '-' : ''}1$、$${neg ? '-' : ''}2$、$${neg ? '-' : ''}3$ と変わると、だんだん急になる`, ms: 1000 }],
    neg ? '$-3$ は $-1$ より小さい数。でも、グラフは $-3$ のほうが急になるよ。' : '「$a$ が大きいほど、ゆるやか」と、逆に覚えないように。',
  );
};
export const lookMod: Mod<Look> = {
  kind: {
    k: 'look',
    name: '傾きと切片を読む',
    group: 'グラフ',
    sub: '右上がり・右下がり・急さ',
    form: '$y=$ {0}',
    f: [{ name: '式', keys: ['x', 'frac', 'paren'], size: 'l' }],
    ex: [vals('look', ['3x-2']), vals('look', ['-2x+5']), vals('look', ['[1/2]x+1']), vals('look', ['4-x']), vals('look', ['-[3/4]x'])],
  },
  read: (v) => ({ k: 'look', src: rLin(v.f[0]) }),
  text: (p) => `y＝${alt(p.src.s)} の傾きと切片`,
  ask: (p) => ({ text: '次の直線の、**傾き**と**切片**を答えよう。グラフは右上がり？ それとも右下がり？', lines: [eq('y', p.src.s)] }),
  start: () => '式から、グラフのようすを読み取る',
  solve: solveLook,
};

/* ---- 式を変えると（cmp） ---- */

export interface Cmp {
  k: 'cmp';
  p: Src;
  q: Src;
}
/** 3段の表（x・はじめの式・変えたあとの式）と、グラフを、1つの図にしたもの */
class CmpFig {
  readonly B: Board;
  private readonly p: Lin;
  private readonly q: Lin;
  private readonly xs: number[];
  private readonly rowH: number;
  /** 表の右の、2段目から3段目への矢印を書く場所。傾きだけが変わるときは使わない */
  private readonly side: number;
  private readonly head: number;

  constructor(p: Lin, q: Lin) {
    this.p = p;
    this.q = q;
    const d = p.a.d === q.a.d ? p.a.d : 1;
    this.xs = (d > 3 ? [-1, 0, 1] : [-2, -1, 0, 1, 2]).map((i) => i * (d > 6 ? 1 : d));
    const pts = this.xs.flatMap((x): P2[] => [[x, fOf(p)(x)], [x, fOf(q)(x)]]);
    const ty = [p, q].some((l) => this.xs.some((x) => !this.plain(l, yAt(l, x))));
    this.rowH = ty ? 31 : 24;
    this.head = 74;
    this.side = qeq(p.b, q.b) ? 0 : 44;
    const w = PW - this.side - this.head,
      step = this.xs[1] - this.xs[0],
      n = this.xs.length;
    const ys = pts.map((t) => t[1]);
    const near = fitPlane([[0, Math.min(...ys)], [0, Math.max(...ys)]], { h: 200, least: 4, leastY: 6 });
    const top = this.rowH * 3 + 8;
    const g = new Plane({ x: [this.xs[0] - step / 2, this.xs[n - 1] + step / 2], y: [near.y0, near.y1], sx: step, sy: near.sy, nx: step, ny: (near.y1 - near.y0) / near.sy > 7 ? near.sy * 2 : near.sy });
    this.B = new Board(g, { x: this.head, y: top + 4, w, h: 264 - top - 11 });
  }
  private plain(l: Lin, y: Rat): boolean {
    return y.d === 1 || (l.dec && 1000 % y.d === 0);
  }
  /** row：何段目まで y が入っているか（1 = はじめの式だけ、2 = 両方）。at は、いまの直線の a と b */
  scene(o: { row: 1 | 2; now?: [number, number]; side?: string; arrows?: boolean; stairs?: boolean; base?: number; dots?: boolean; alt: string }): Scene {
    const { p, q, xs, rowH, B } = this;
    const cells = (l: Lin, on: boolean, pen?: Pen): (Cell | string)[] => xs.map((x) => (on ? { v: nOf(l, yAt(l, x)), ...(pen ? { pen } : {}) } : ''));
    const t = table('ct', [['x', ...xs.map((x) => nMx(x))], [{ v: linMx(p), pen: 'g' }, ...cells(p, true)], [{ v: linPen(q), pen: 'a' }, ...cells(q, o.row > 1, 'a')]], { head: 'col', rowH, size: 13.5, cols: [this.head, ...xs.map(() => (PW - this.side - this.head) / xs.length)], x: 0, y: 0, w: PW - this.side });
    const els: El[] = [...B.base()];
    const g = B.g,
      fp = fOf(p),
      fq = fOf(q);
    const inside = (y: number): boolean => y >= g.y0 - 1e-9 && y <= g.y1 + 1e-9;
    els.push(...B.put(g.line('p', qnum(p.a), qnum(p.b), { pen: 'g', w: 2, dash: true, o: o.base ?? 1 })));
    if (o.now) els.push(...B.put(g.line('q', o.now[0], o.now[1])));
    if (o.arrows) els.push(...B.put(xs.filter((x) => inside(fp(x)) && inside(fq(x))).map((x) => seg(`up${x}`, [x, fp(x)], [x, fq(x)], { pen: 'd', w: 2.4, ends: '>' }))));
    if (o.dots !== false) els.push(...B.put(xs.filter((x) => inside(fp(x))).map((x) => dotp(`dp${x}`, [x, fp(x)], { pen: 'g', r: 3.6 }))));
    if (o.arrows) els.push(...B.put(xs.filter((x) => inside(fq(x))).map((x) => dotp(`dq${x}`, [x, fq(x)], { pen: 'a', r: 4.2 }))));
    if (o.stairs) {
      const k = xs[1] - xs[0];
      els.push(...B.put([seg('sx', [0, qnum(p.b)], [k, qnum(p.b)], { pen: 'b', w: 2.4, ends: '>' }), ...(inside(fp(k)) ? [seg('sp', [k, qnum(p.b)], [k, fp(k)], { pen: 'g', w: 3, ends: '>' })] : []), ...(o.row > 1 && inside(fq(k)) ? [seg('sq', [k, qnum(p.b)], [k, fq(k)], { pen: 'c', w: 3, ends: '>' })] : []), dotp('sb', [0, qnum(p.b)], { pen: 'd', r: 5 })]));
    }
    els.push(...t.els.filter((e) => e.k !== 'txt' || e.v));
    if (o.side) {
      /* 2段目から3段目への矢印と、増えた数 */
      const x = PW - this.side + 3,
        a = rowH * 1.5,
        c = rowH * 2.5,
        q2 = (u: number): [number, number] => [x + 36 * u * (1 - u), a + (c - a) * u];
      els.push(curve('cs', [...Array.from({ length: 11 }, (_, i) => q2(i / 10)), [x + 7, c - 2] as [number, number], [x, c] as [number, number], [x + 3, c - 7] as [number, number]].map(([X, Y]) => at(X, Y)), { pen: 'd', w: 1.9 }), txt('cst', at(x + 13, (a + c) / 2), o.side, { anchor: 'l', pen: 'd', bold: true, size: Math.min(13.5, 34 / mWidth(mx(o.side))) }));
    }
    return paper(clearScale(els), 264, o.alt, isScaleNum);
  }
}
const kindOf = (p: Lin, q: Lin): 'a' | 'b' | 'ab' => (qeq(p.a, q.a) ? 'b' : qeq(p.b, q.b) ? 'a' : 'ab');
/** 傾きが変わったときの、グラフの変わり方 */
function turnText(p: Lin, q: Lin): string {
  if (p.a.n < 0 !== q.a.n < 0) return p.a.n < 0 ? '右下がりから、右上がりに変わる' : '右上がりから、右下がりに変わる';
  return qnum(qabs(q.a)) > qnum(qabs(p.a)) ? '急になる' : 'ゆるやかになる';
}
/** a を変えると回り、b を変えると上下に動く。この問題の式から始めて、片方ずつ変えてみせる */
function whyAB(p: Lin, q: Lin): Why {
  const a: Lin = { ...p, a: qeq(p.a, q.a) ? qneg(p.a) : q.a },
    c: Lin = { ...p, b: qeq(p.b, q.b) ? qadd(p.b, Q(p.b.n > 0 ? -3 : 3)) : q.b };
  const g = fitPlane([p, a, c].flatMap((l) => [-1, 0, 1].map((x): P2 => [x, fOf(l)(x)])), { h: 214, least: 8, leastY: 7 });
  const sc = (l: Lin, s: string): Scene =>
    g.scene([...g.line('p', qnum(p.a), qnum(p.b), { pen: 'g', w: 2, dash: true }), ...g.line('f', qnum(l.a), qnum(l.b)), dotp('b', [0, qnum(l.b)], { pen: 'd', r: 5.4 })], s);
  return why(
    '式のどこを見れば、動きが分かるの？',
    '$a$ が変わると**向き**が、$b$ が変わると**高さ**が変わる。$a$ と $b$ は、別々にはたらく。',
    [
      { play: [sc(p, `${altLin(p)} の直線`), sc(a, `傾きだけを変えた直線。y 軸の点は動かない`), sc(p, 'もとの直線'), sc(c, '切片だけを変えた直線。向きは変わらない')], note: `点線は $y=${linMx(p)}$。はじめに $a$ だけを、次に $b$ だけを変えてみた`, ms: 1300 },
      { lines: [ctr('#c{a}→"グラフの向き"'), ctr('#d{b}→"グラフの高さ"')], note: '$b$ は、$x=0$ のときの高さ。$a$ は、そこから進む向き' },
      { text: '両方が変わるときは、まず向きを変えて、そのあと高さを変える。1つずつ見れば、まよわない。' },
    ],
    '数が大きくなったからといって、いつも「上へ動く」わけではないよ。',
  );
}
/** 切片が変わったときの、動かし方 */
const moveText = (d: Rat, l: Lin): string => (d.n > 0 ? `上へ $${nOf(l, d)}$ 動く` : `下へ $${nOf(l, qneg(d))}$ 動く`);
function solveCmp(c: Cmp): ReturnType<Mod<Cmp>['solve']> {
  const p = c.p.l,
    q = c.q.l,
    b = steps(),
    F = new CmpFig(p, q),
    ty = kindOf(p, q);
  const db = qsub(q.b, p.b),
    N = (v: Rat): string => nOf(q, v);
  const [a1, b1, a2, b2] = [qnum(p.a), qnum(p.b), qnum(q.a), qnum(q.b)];
  const lerp = (u: number, v: number, t: number): number => u + (v - u) * t;
  b.start([eq('y', c.p.s), eq('y', c.q.s)], {
    label: '2つの式をならべる',
    goal: '式を変えると、グラフがどう動くかを調べる',
    desc: '上の式を、下の式に変える。はじめに、もとのグラフを見る',
    fig: F.scene({ row: 1, alt: `${altLin(p)} の表とグラフ。変えたあとの段は、まだ空いている` }),
  });
  /* ならべかえが要るときは、ここで y＝ax＋b の形にそろえる */
  if (!c.p.std || !c.q.std)
    b.add([eq('y', linPen(p)), eq('y', linPen(q))], { label: '形をそろえる', goal: '$y=ax+b$ の形にそろえる', desc: '$x$ の項を前に書いて、傾きと切片が見えるようにする' });
  b.add([ctr(`"傾き"：#c{${nOf(p, p.a)}}→#c{${N(q.a)}}`), ctr(`"切片"：#d{${nOf(p, p.b)}}→#d{${N(q.b)}}`)], {
    label: 'ちがう所を見つける',
    goal: '傾きと切片の、どちらが変わったかを見る',
    desc: ty === 'b' ? '傾きは同じ。変わったのは、切片だけ' : ty === 'a' ? '切片は同じ。変わったのは、傾きだけ' : '傾きも切片も変わった。1つずつ順に考える',
    fresh: true,
    why: whyAB(p, q),
    quiz: choose('変わったのは、どれ？', ty === 'b' ? '切片だけ' : ty === 'a' ? '傾きだけ' : '傾きと切片の両方', [
      ty !== 'b' && ['切片だけ', '$x$ についている数も、くらべてみよう'],
      ty !== 'a' && ['傾きだけ', 'うしろの数も、くらべてみよう'],
      ty !== 'ab' && ['傾きと切片の両方', '同じままの数があるよ'],
    ]),
  });
  if (ty !== 'b') {
    const mid: Lin = { ...q, b: p.b };
    const M = ty === 'ab' ? new CmpFig(p, mid) : F;
    const flip = a1 < 0 !== a2 < 0,
      k = p.a.d === q.a.d ? p.a.d : 1;
    b.add([ctr(`"右へ"#b{${k}}"で："#g{${sOf(p, qmul(p.a, Q(k)))}}→#c{${sOf(q, qmul(q.a, Q(k)))}}`)], {
      label: '右へ進んだ所をくらべる',
      goal: `$y$ 軸の点から右へ進むと、どうなるかを見る`,
      desc: `どちらも $y$ 軸の $${nOf(p, p.b)}$ から出発。右へ $${k}$ 進んだときの、たての動きがちがう`,
      fig: M.scene({ row: 2, stairs: true, now: [a1, b1], dots: false, alt: `y 軸の同じ点から、右へ ${k} 進んだときの、たての矢印をくらべる` }),
      fresh: true,
    });
    b.add(say(`グラフは **${turnText(p, q)}**`), {
      label: '向きを変える',
      goal: '傾きが変わったときの動きを見る',
      desc: `$y$ 軸の点 $${ptMx(0, p.b, p.dec)}$ を中心にして、向きだけが変わる`,
      fig: M.scene({ row: 2, stairs: true, now: [a2, b1], dots: false, alt: `直線が、y 軸の点を中心に向きを変えた` }),
      tween: (t) => M.scene({ row: 2, stairs: true, now: [lerp(a1, a2, t), b1], dots: false, alt: '直線の向きが変わっていく' }),
      ms: 1700,
      why: whyTurn(p, mid),
      quiz: choose('傾きを変えると、グラフはどうなる？', turnText(p, q), [
        flip && ['向きは変わらず、急になる', '傾きの符号が変わっているよ'],
        !flip && [turnText(q, p), '右へ 1 進んだときに、たてにどれだけ進むかな'],
        ['同じ向きのまま、上へ動く', 'それは、切片が変わったときの動きだよ'],
        ['同じ向きのまま、右へ動く', '$y$ 軸と交わる点は、変わっていないよ'],
      ]),
      fresh: true,
    });
  }
  if (ty !== 'a') {
    const from: Lin = ty === 'ab' ? { ...q, b: p.b } : p;
    const M = ty === 'ab' ? new CmpFig(from, q) : F;
    const x1 = Q1;
    b.add([ctr(`x=0:${nOf(from, yAt(from, 0))}#d{${sOf(q, db)}}=${N(yAt(q, 0))}`), ctr(`x=1:${nOf(from, yAt(from, x1))}#d{${sOf(q, db)}}=${N(yAt(q, x1))}`)], {
      label: '同じ x でくらべる',
      goal: '$x$ が同じとき、$y$ がどれだけちがうかを見る',
      desc: `どの $x$ でも、$y$ は**いつも** $${N(qabs(db))}$ だけ${db.n > 0 ? '大きい' : '小さい'}`,
      fig: M.scene({ row: 2, arrows: true, side: sOf(q, db), alt: `どの x でも、点が ${alt(N(qabs(db)))} だけ${db.n > 0 ? '上' : '下'}にある` }),
      fresh: true,
      quiz: choose('$x$ が同じとき、変えたあとの $y$ は？', `いつも $${N(qabs(db))}$ だけ${db.n > 0 ? '大きい' : '小さい'}`, [
        [`いつも $${N(qabs(db))}$ だけ${db.n > 0 ? '小さい' : '大きい'}`, '表の、たてにならんだ数をくらべよう'],
        [`$${N(qabs(db))}$ 倍になる`, '1つの列だけでなく、ほかの列でも調べてみよう'],
        ['$x$ によって、ちがいが変わる', '表の、たてにならんだ数の差を計算してみよう'],
      ]),
    });
    b.add(say(`グラフは、そのまま${moveText(db, q)}`), {
      label: 'グラフをずらす',
      goal: '切片が変わったときの動きを見る',
      desc: `傾きは変わらない。向きを変えずに動かすことを**平行移動**という`,
      fig: M.scene({ row: 2, side: sOf(q, db), now: [a2, b2], alt: `直線が、たてに ${alt(sOf(q, db))} だけ平行に動いた` }),
      tween: (t) => M.scene({ row: 2, side: sOf(q, db), now: [a2, lerp(qnum(from.b), b2, t)], alt: '直線が、平行に動いていく' }),
      ms: 1700,
      why: whyShift(from, q, db),
      quiz: choose('切片を変えると、グラフはどう動く？', moveText(db, q), [
        [moveText(qneg(db), q), `$${sOf(q, db)}$ だから、$y$ はどうなるかな`],
        [`右へ $${N(qabs(db))}$ 動く`, '変わったのは $y$ の値。動くのは、たての向きだよ'],
        [`左へ $${N(qabs(db))}$ 動く`, '変わったのは $y$ の値。動くのは、たての向きだよ'],
        ['急になる', '傾きは変わっていないよ'],
      ]),
      fresh: true,
    });
  }
  const parts = [ty !== 'b' ? turnText(p, q) : '', ty !== 'a' ? moveText(db, q) : ''].filter(Boolean);
  const X = Q(2);
  return b.done({
    answer: ty === 'b' ? `$y$ 軸にそって、${moveText(db, q).replace(' 動く', ' だけ**平行移動**する')}` : `**${parts.map((s) => s.replace(/\$([^$]*)\$/g, '**$$$1$$**')).join('。')}**`.replace('****', ''),
    check: `$x=2$ で確かめよう。はじめは $y=${nOf(p, yAt(p, X))}$、変えたあとは $y=${N(yAt(q, X))}$。${ty === 'b' ? `ちがいは $${sOf(q, db)}$ で、合っている！` : ty === 'a' ? `$x=0$ のときは、どちらも $${N(p.b)}$ のまま。合っている！` : `$x=0$ のときは $${nOf(p, p.b)}$ から $${N(q.b)}$ へ。切片も傾きも変わっている！`}`,
    doneGoal: '式とグラフの動きが分かった！',
  });
}
const whyShift = (p: Lin, q: Lin, db: Rat): Why =>
  why(
    'なぜ、横ではなく、たてに動くの？',
    `$b$ は、$y$ の計算の**最後にたす数**。同じ $x$ のままで、$y$ だけが $${sOf(q, db)}$ される。だから、たてに動く。`,
    [
      { lines: [eq('y', linMx({ ...p, b: Q0 }) + (p.b.n ? sOf(p, p.b) : '')), eq('y', `${linMx({ ...p, b: Q0 })}#d{${q.b.n ? sOf(q, q.b) : '+0'}}`)], note: `$x$ に同じ数を入れると、$${linMx({ ...p, b: Q0 })}$ の部分は同じ。ちがうのは、うしろの数だけ` },
      { text: `直線の上の**すべての点**が、同じだけ${db.n > 0 ? '上' : '下'}へ動く。だから、直線の形も向きも変わらない。` },
    ],
    `「$${sOf(q, q.b)}$ だから右へ」と考えないこと。$x$ 軸の上の数ではなく、$y$ の値が変わるよ。`,
  );
const whyTurn = (p: Lin, q: Lin): Why =>
  why(
    '傾きを変えると、なぜ向きが変わるの？',
    `傾きは「右へ 1 進んだときに、たてに進む数」。$${nOf(p, p.a)}$ から $${nOf(q, q.a)}$ に変わると、1歩ごとのたての動きが変わる。`,
    [
      { play: [stairsFig(p, { show: 3 }), stairsFig(q, { show: 3 })], note: `1歩ごとに $${sOf(p, p.a)}$ の階段が、$${sOf(q, q.a)}$ の階段に変わる`, ms: 1200 },
      { text: `$x=0$ のときの $y$ は、どちらも $${nOf(p, p.b)}$。だから、$y$ 軸の点だけは動かない。` },
    ],
    '急かどうかは、符号をとった数（絶対値）でくらべるよ。',
  );
export const cmpMod: Mod<Cmp> = {
  kind: {
    k: 'cmp',
    name: '式を変えると？',
    group: 'グラフ',
    sub: '平行移動と、向きの変化',
    form: '$y=$ {0} の式を\n$y=$ {1} に変えると、グラフは？',
    f: [
      { name: 'はじめの式', keys: ['x', 'frac'], size: 'm' },
      { name: '変えたあとの式', keys: ['x', 'frac'], size: 'm' },
    ],
    ex: [vals('cmp', ['2x', '2x+3']), vals('cmp', ['x+1', '3x+1']), vals('cmp', ['-2x+4', '-2x-1']), vals('cmp', ['2x-1', '-2x-1']), vals('cmp', ['2x+1', '[1/2]x-2'])],
  },
  read: (v) => {
    const p = rLin(v.f[0], 'はじめの式'),
      q = rLin(v.f[1], '変えたあとの式');
    if (qeq(p.l.a, q.l.a) && qeq(p.l.b, q.l.b)) throw new UserError('2つの式が同じです。傾きか切片を変えた式を入れてください');
    for (const { l } of [p, q]) if (Math.abs(qnum(l.a)) > 20 || Math.abs(qnum(l.b)) > 50) throw new UserError('数が大きすぎて、グラフをならべられません。もう少し小さい数にしてください');
    return { k: 'cmp', p, q };
  },
  text: (p) => `y＝${alt(p.p.s)} を y＝${alt(p.q.s)} に変えると`,
  ask: (p) => ({ text: `$y=${p.p.s}$ の式を、$y=${p.q.s}$ に変える。グラフは、どう動く？` }),
  start: () => 'グラフがどう動くかを調べる',
  solve: solveCmp,
};

/* ---- 点がグラフの上にあるか（onpt） ---- */

export interface Onpt {
  k: 'onpt';
  src: Src;
  x: Rat;
  y: Rat;
}
function solveOnpt(p: Onpt): ReturnType<Mod<Onpt>['solve']> {
  const { l } = p.src,
    { x, y } = p,
    b = steps(),
    G = new Given(p.src);
  const Y = yAt(l, x),
    on = qeq(Y, y),
    dec = l.dec,
    N = (v: Rat): string => nMx(v, dec || (y.d !== 1 && 100 % y.d === 0 && dec));
  const q: P2 = P2of(x, y),
    r: P2 = P2of(x, Y);
  const g = fitPlane([q, r, [0, qnum(l.b)]], { h: 244, least: 9, leastY: 8 });
  const guide = seg('gx', [q[0], g.y0], [q[0], g.y1], { pen: 'b', dash: true, w: 1.6 });
  /* 2つの点の名札。上の点は上に、下の点は下に、y 軸から遠いほうへ書く。図の外や、線・軸の名前にかかるときは、ほかの所へ */
  const lower = q[1] <= r[1];
  const cands = (dn: boolean): Spot[] => {
    const s = q[0] >= 0 ? 1 : -1,
      v = dn ? 12 : -12;
    return [[1, 1], [-1, 1], [1, 1.7], [-1, 1.7], [1, -1], [-1, -1]].map(([h, t]) => ({ dx: 10 * s * h, dy: v * t, anchor: s * h > 0 ? 'l' : 'r' }));
  };
  const near = [guide, ...g.line('_', qnum(l.a), qnum(l.b))];
  const [sq, sr] = spotsAt(g, [
    { p: q, v: ptMx(x, y, dec), cands: cands(on || lower), avoid: near },
    ...(on ? [] : [{ p: r, v: ptMx(x, Y, dec), cands: cands(!lower), avoid: near }]),
  ]);
  const pt = g.pt('q', q, ptMx(x, y, dec), { pen: 'e', r: 5.4, ...sq });
  const cal = g.pt('r', r, on ? '' : ptMx(x, Y, dec), { pen: 'a', r: 5, ...sr });
  const gap = qsub(y, Y);
  b.start(G.line(), {
    label: '問題の式と点',
    goal: `点 $${ptMx(x, y, dec)}$ がグラフの上にあるかを調べる`,
    desc: 'グラフをかかなくても、式に数を入れれば分かる',
    fig: g.scene(pt, `点 ${alt(ptMx(x, y, dec))} だけがある座標平面。直線は、まだかいていない`),
  });
  G.tidy(b);
  b.add(subRows(l, [x]), {
    label: 'x の値を式に入れる',
    goal: `$x=${N(x)}$ のときの $y$ を求める`,
    desc: `点の $x$ 座標は $${N(x)}$。グラフの上では、$x=${N(x)}$ のとき $y=${N(Y)}$`,
    fig: g.scene([guide, ...pt, ...cal], `x が ${alt(N(x))} のたての線の上で、直線が通るのは y が ${alt(N(Y))} の所`),
    fresh: true,
    why: why('なぜ、$x$ のほうを入れるの？', '$x$ を1つ決めると、グラフの上の $y$ は**1つに決まる**。その $y$ と、点の $y$ をくらべればよい。', [{ fig: g.scene([...g.line('f', qnum(l.a), qnum(l.b), { o: 0.6 }), guide, dotp('r', r, { pen: 'a', r: 6, hot: true })], `x が ${alt(N(x))} のたての線と、直線は、1か所だけで交わる`), note: `$x=${N(x)}$ のたての線の上で、直線が通る所は1つだけ` }, { text: '$y$ のほうを入れて、$x$ をくらべてもよい。ただし、方程式を解くので、少し手間がかかる。' }], '$x$ と $y$ の順番に注意。左の数が $x$ 座標だよ。'),
    quiz: choose(`$x=${N(x)}$ を式に入れると、$y$ はいくつ？`, `$y=${N(Y)}$`, [
      !on && [`$y=${N(y)}$`, '問題の点の $y$ ではなく、式で計算した $y$ を求めよう'],
      l.b.n !== 0 && [`$y=${N(qmul(l.a, x))}$`, `$${sOf(l, l.b)}$ を、わすれずに計算しよう`],
      [`$y=${N(qadd(qneg(qmul(l.a, x)), l.b))}$`, 'かけ算の符号を、たしかめよう'],
      [`$y=${N(qneg(Y))}$`, '符号を、もう一度たしかめよう'],
    ]),
  });
  b.add(say(`式で求めた $y$ は $#a{${N(Y)}}$、点の $y$ は $#e{${N(y)}}$。${on ? '**同じ**' : '**ちがう**'}`), {
    label: 'y の値をくらべる',
    goal: '計算した $y$ と、点の $y$ をくらべる',
    desc: on ? '同じなので、点は直線の上にある' : `点は、直線より $${N(qabs(gap))}$ だけ${gap.n > 0 ? '上' : '下'}にずれている`,
    fig: g.scene([guide, ...(on ? [] : [seg('gap', r, q, { pen: 'e', w: 3, ends: '>' })]), ...pt, ...cal], on ? '2つの点が、ぴったり重なった' : `点が、${alt(N(qabs(gap)))} だけ${gap.n > 0 ? '上' : '下'}にずれている`),
    fresh: true,
    why: why(
      'なぜ、式に入れると分かるの？',
      'グラフは、式に合う点を**ぜんぶ**集めたもの。だから、式に合う点はグラフの上にあり、合わない点は無い。',
      [
        { play: [0, 1, 2].map((k) => g.scene([...Array.from({ length: 9 }, (_, i) => Math.ceil(g.x0) + ((g.x1 - g.x0) * (i + 0.5)) / 9).filter((u) => fOf(l)(u) > g.y0 && fOf(l)(u) < g.y1).map((u, i) => (k < 2 && i % (k ? 1 : 2) ? null : dotp(`z${i}`, [u, fOf(l)(u)], { r: 4 }))), ...(k > 1 ? g.line('f', qnum(l.a), qnum(l.b)) : [])], '式に合う点を集めると、直線になる')), note: '式に合う点を集めていくと、直線ができる', ms: 1000 },
        { lines: [eq(N(y), subMx(l, x, 'k'), on ? '=' : '≠')], note: on ? '左辺と右辺が同じ。式に合っている' : '左辺と右辺がちがう。式に合っていない' },
      ],
      '$x$ と $y$ を入れかえて代入しないこと。座標は $(x," "y)$ の順だよ。',
    ),
    quiz: choose(`点 $${ptMx(x, y, dec)}$ は、このグラフの上にある？`, on ? 'ある' : 'ない', [
      [on ? 'ない' : 'ある', '計算した $y$ と、点の $y$ をくらべよう'],
      ['グラフをかかないと分からない', '計算した $y$ と、点の $y$ をくらべれば分かるよ'],
    ]),
  });
  b.add(eq('y', linPen(l)), {
    label: 'グラフで確かめる',
    goal: '直線をひいて、目でも確かめる',
    desc: on ? `直線は、点 $${ptMx(x, y, dec)}$ をちゃんと通っている` : `直線は、点 $${ptMx(x, y, dec)}$ のそばを通るけれど、点の上は通らない`,
    fig: g.scene([...g.line('f', qnum(l.a), qnum(l.b)), ...pt, ...(on ? [] : cal), ...name(g, l, { low: r[1] > (g.y0 + g.y1) / 2, avoid: [...pt, ...cal] })], `${altLin(l)} の直線。点 ${alt(ptMx(x, y, dec))} を${on ? '通っている' : '通っていない'}`),
    fresh: true,
  });
  return b.done({
    answer: `点 $${ptMx(x, y, dec)}$ を **${on ? '通る' : '通らない'}**`,
    check: on ? `式に両方の数を入れると $${N(y)}=${subMx(l, x, 'k')}$。右辺も $${N(Y)}$ になるので、合っている！` : `$x=${N(x)}$ のときに通るのは $${ptMx(x, Y, dec)}$。$y$ が $${N(qabs(gap))}$ ちがうので、やはり通らない！`,
    doneGoal: '通るかどうかが分かった！',
  });
}
export const onptMod: Mod<Onpt> = {
  kind: {
    k: 'onpt',
    name: '点を通るか調べる',
    group: 'グラフ',
    sub: '式に代入して調べる',
    form: '$y=$ {0} のグラフは、\n点（{1}，{2}）を通る？',
    f: [
      { name: '式', keys: ['x', 'frac', 'paren'], size: 'm' },
      { name: '点の x', keys: ['frac'], ops: '-.', size: 's' },
      { name: '点の y', keys: ['frac'], ops: '-.', size: 's' },
    ],
    ex: [vals('onpt', ['2x-3', '4', '5']), vals('onpt', ['-3x+4', '2', '-1']), vals('onpt', ['[1/2]x+3', '-4', '1'])],
  },
  read: (v) => {
    const src = rLin(v.f[0]),
      x = rNum(v.f[1], '点の x', { max: 100 }),
      y = rNum(v.f[2], '点の y', { max: 1000 });
    if ([x, y].some((q) => q.d > 12 && 100 % q.d !== 0)) throw new UserError('点の座標の分母が大きすぎます。もう少し、きりのよい数にしてください');
    if (Math.abs(qnum(yAt(src.l, x))) > 5000) throw new UserError('y の値が大きすぎて、図にできません。もう少し小さい数にしてください');
    return { k: 'onpt', src, x, y };
  },
  text: (p) => `y＝${alt(p.src.s)} は点（${alt(nMx(p.x, p.src.l.dec))}，${alt(nMx(p.y, p.src.l.dec))}）を通る？`,
  ask: (p) => ({ text: `次の一次関数のグラフは、点 $${ptMx(p.x, p.y, p.src.l.dec)}$ を**通る**？ 通らない？`, lines: [eq('y', p.src.s)] }),
  start: (p) => `点 $${ptMx(p.x, p.y, p.src.l.dec)}$ がグラフの上にあるかを調べる`,
  solve: solveOnpt,
};
