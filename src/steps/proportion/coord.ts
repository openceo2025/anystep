/* 座標。
 *   pt  … 点をとる・座標を読む・x軸／y軸／原点について対称な点
 *   mv  … 点を右（左）・上（下）へ動かす
 *   tri … 3点を結ぶ三角形の面積（軸に平行な辺があれば底辺と高さ、無ければ長方形でかこんでひく）
 * 進む矢印は、x の方向をだいだい、y の方向を緑で書く。 */
import { Q, qadd, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Plane } from '../../figure/graph.ts';
import { dotp, poly, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { alt, fitPlane, flat, isDec, ptMx, px, spotAt, type Mod } from './core.ts';
import type { Spot } from './fit.ts';

const V = (p: readonly [Rat, Rat]): P2 => [qnum(p[0]), qnum(p[1])];
/** 点の名前の置き場所の候補。原点と反対がわから順に */
const spots = (p: P2): Spot[] => {
  const h = p[0] < 0 ? -1 : 1,
    v = p[1] < 0 ? 1 : -1;
  const s = (a: number, b: number): Spot => ({ dx: a * 9, dy: b * 13, anchor: a > 0 ? 'l' : 'r' });
  return [s(h, v), s(-h, v), s(h, -v), s(-h, -v), { dx: 0, dy: -19, anchor: 'c' }, { dx: 0, dy: 20, anchor: 'c' }];
};
/** 点と、その名札（ほかの部品にかさならない所に置く） */
function named(g: Plane, id: string, p: P2, v: string, pen: Pen, avoid: readonly El[] = [], hot: boolean = false): El[] {
  return [dotp(id, p, { pen, r: 6, ...(hot ? { hot: true } : {}) }), txt(`${id}-n`, p, v, { ...spotAt(g, p, v, spots(p), avoid), size: 14, bold: true, pen, box: true })];
}
/** 進む向きのことば */
const goX = (x: Rat, dec: boolean): string => (x.n ? `${x.n > 0 ? '右' : '左'}へ $${nMx(Q(Math.abs(x.n), x.d), dec)}$` : '');
const goY = (y: Rat, dec: boolean): string => (y.n ? `${y.n > 0 ? '上' : '下'}へ $${nMx(Q(Math.abs(y.n), y.d), dec)}$` : '');
/** 矢印（原点や点から、よこ・たてへ） */
const arrow = (id: string, a: P2, b: P2, pen: Pen): El[] => (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 1e-9 ? [] : [seg(id, a, b, { ends: '>', w: 3.4, pen })]);

const whyPair = (p: readonly [Rat, Rat], dec: boolean): Why => {
  const a = V(p),
    b: P2 = [a[1], a[0]],
    swap = a[0] !== a[1],
    /* 順番を逆にした点も、図の中に入るようにする */
    g = fitPlane([a, b, [-a[0], -a[1]]], { h: 250, least: 9, leastY: 8 });
  const A = named(g, 'A', a, ptMx(p[0], p[1], dec), 'e');
  return why(
    'なぜ、xを先に書くの？',
    '数の順番を決めておかないと、どちらが横でどちらがたてか、分からなくなる。（$x$ **座標**, $y$ **座標**）の順と決まっている。',
    [swap ? { fig: g.scene([...A, ...named(g, 'B', b, ptMx(p[1], p[0], dec), 'g', A)], '座標の順番を逆にすると、ちがう点になる'), note: `順番を逆にした $${ptMx(p[1], p[0], dec)}$ は、まったくちがう場所` } : { text: '横 → たて の順。「横に歩いてから、階段をのぼる」とおぼえよう。' }],
    '$x$ 軸の上の点は $y$ 座標が $0$、$y$ 軸の上の点は $x$ 座標が $0$。$(0," "3)$ と $(3," "0)$ は、ちがう点だよ。',
  );
};
const whyTwo: (g: Plane) => Why = (g) =>
  why(
    'なぜ、数が2つもいるの？',
    '平らな面の上の場所は、**横**と**たて**の2つが決まって、はじめて1つに決まる。数直線を2本、直角に組み合わせたものが**座標軸**。',
    [
      {
        fig: g.scene([seg('hx', [g.x0, 0], [g.x1, 0], { pen: 'b', w: 4, o: 0.6 }), seg('hy', [0, g.y0], [0, g.y1], { pen: 'c', w: 4, o: 0.6 }), dotp('o', [0, 0], { pen: 'k', r: 5 })], 'よこの x 軸、たての y 軸、交わる所が原点 O'),
        note: 'よこの数直線が $x$ **軸**、たての数直線が $y$ **軸**。交わる点が**原点 O**',
      },
    ],
    '$x$ 軸と $y$ 軸に1つずつ印をつけても、点をとったことにはならない。両方から進んで出会う**1つの点**だよ。',
  );

/* ================ pt ================ */

type PtOp = 'd' | 'r' | 'x' | 'y' | 'o';
interface Pt {
  k: 'pt';
  p: [Rat, Rat];
  op: PtOp;
  dec: boolean;
}
const ABOUT: Record<'x' | 'y' | 'o', string> = { x: 'x 軸', y: 'y 軸', o: '原点' };
const aboutM: Record<'x' | 'y' | 'o', string> = { x: '$x$ 軸', y: '$y$ 軸', o: '原点' };
const image = (p: Pt): [Rat, Rat] => [p.op === 'x' ? p.p[0] : qneg(p.p[0]), p.op === 'y' ? p.p[1] : qneg(p.p[1])];
/** 座標をえらぶ問いの、まちがい */
const ngPt = (x: Rat, y: Rat, dec: boolean): [string, string][] => [
  [`$${ptMx(y, x, dec)}$`, '左が $x$ 座標（横）、右が $y$ 座標（たて）だよ'],
  [`$${ptMx(qneg(x), y, dec)}$`, '$x$ 座標の符号を見直そう。右が ＋、左が −'],
  [`$${ptMx(x, qneg(y), dec)}$`, '$y$ 座標の符号を見直そう。上が ＋、下が −'],
  [`$${ptMx(qneg(x), qneg(y), dec)}$`, '符号を、もう一度たしかめよう'],
];
function solvePt(p: Pt): ReturnType<Mod<Pt>['solve']> {
  const { op, dec } = p,
    [x, y] = p.p,
    b = steps(),
    a = V(p.p),
    N = (q: Rat): string => nMx(q, dec);
  const g = fitPlane([a, [-a[0], -a[1]]], { h: 250, least: 9, leastY: 8 });
  const O: P2 = [0, 0],
    foot: P2 = [a[0], 0];
  const ax = (els: readonly (El | false | null)[], t: string): Scene => g.scene(els, t);
  const X = `#b{${N(x)}}`,
    Y = `#c{${N(y)}}`,
    A = ptMx(x, y, dec);
  const aAlt = `(${alt(N(x))}, ${alt(N(y))})`;
  if (op === 'd') {
    const o = dotp('o', O, { pen: 'k', r: 5 });
    b.start(ctr(`"A"(${X}," "${Y})`), { label: '問題の点', goal: '点 A を、座標平面にとる', desc: '原点 O から出発して、点 A まで進む', fig: ax([o], '座標平面。原点 O に点') });
    b.add([eq('"x座標"', X), eq('"y座標"', Y)], {
      label: '2つの数の意味を見る',
      goal: 'どちらが横で、どちらがたてかを決める',
      desc: '左の数が $x$ 座標（横）、右の数が $y$ 座標（たて）',
      why: whyTwo(g),
      quiz: choose(`$${A}$ で、$x$ 座標はどれ？`, `$${N(x)}$`, [[`$${N(y)}$`, '$x$ 座標は、かっこの左の数だよ'], [`$${N(qneg(x))}$`, '符号も、そのまま読もう'], ['$0$', 'かっこの左の数を見よう']]),
    });
    b.add(say(x.n ? `原点から${goX(x, dec)} 進む` : '$x$ 座標が $0$ なので、**横には進まない**'), {
      label: '横に進む',
      goal: 'まず、$x$ 軸の方向に進む',
      desc: x.n ? `$x$ 座標は $${N(x)}$。${x.n > 0 ? '＋ だから右' : '− だから左'}へ進む` : 'ずっと $y$ 軸の上にいる',
      fig: ax([o, ...arrow('ax', O, foot, 'b')], `原点から横へ ${alt(N(x))}`),
      fresh: true,
      quiz: choose('原点から、横にはどう進む？', x.n ? goX(x, dec) : '進まない', [
        x.n ? [goX(qneg(x), dec), '＋ は右、− は左だよ'] : ['右へ $1$', '$x$ 座標は $0$ だよ'],
        !!y.n && [goX(y, dec), 'それは $y$ 座標の数だよ。$x$ 座標は左の数'],
        !!x.n && ['進まない', '$x$ 座標は $0$ ではないよ'],
      ]),
    });
    b.add(say(y.n ? `そこから${goY(y, dec)} 進む` : '$y$ 座標が $0$ なので、**たてには進まない**'), {
      label: 'たてに進む',
      goal: '次に、$y$ 軸の方向に進む',
      desc: y.n ? `$y$ 座標は $${N(y)}$。${y.n > 0 ? '＋ だから上' : '− だから下'}へ進む。着いた所が点 A` : 'いまいる $x$ 軸の上が、点 A',
      fig: ax([o, ...arrow('ax', O, foot, 'b'), ...arrow('ay', foot, a, 'c'), ...named(g, 'A', a, `"A"${A}`, 'e', [...arrow('ax', O, foot, 'b'), ...arrow('ay', foot, a, 'c')])], `点 A${aAlt} をとった`),
      fresh: true,
      why: whyPair(p.p, dec),
      quiz: choose('そこから、たてにはどう進む？', y.n ? goY(y, dec) : '進まない', [
        y.n ? [goY(qneg(y), dec), '＋ は上、− は下だよ'] : ['上へ $1$', '$y$ 座標は $0$ だよ'],
        !!x.n && [goY(x, dec), 'それは $x$ 座標の数だよ'],
        !!y.n && ['進まない', '$y$ 座標は $0$ ではないよ'],
      ]),
    });
    const way = [goX(x, dec), goY(y, dec)].filter(Boolean).join('、');
    return b.done({
      answer: way ? `点 A は、原点から${way}進んだ所` : '点 A は、**原点 O** そのもの',
      check: `とった点から、$x$ 軸と $y$ 軸へまっすぐもどると、目もりは $${N(x)}$ と $${N(y)}$。問題の座標と同じ！`,
      doneGoal: '点をとれた！',
    });
  }
  const guide = (k: 0 | 1 | 2): El[] => [
    ...(k > 0 && y.n ? [seg('gx', a, foot, { dash: true, w: 1.8, pen: 'b' })] : []),
    ...(k > 0 ? [txt('gxt', [a[0], 0], N(x), { pen: 'b', bold: true, size: 15, dy: y.n >= 0 ? 15 : -14, box: true })] : []),
    ...(k > 1 && x.n ? [seg('gy', a, [0, a[1]], { dash: true, w: 1.8, pen: 'c' })] : []),
    ...(k > 1 ? [txt('gyt', [0, a[1]], N(y), { pen: 'c', bold: true, size: 15, dx: x.n >= 0 ? -8 : 8, anchor: x.n >= 0 ? 'r' : 'l', box: true })] : []),
  ];
  const label = (v: string, more: readonly El[] = []): El[] => named(g, 'A', a, v, 'e', more);
  if (op === 'r') {
    b.start(say('点 A の座標を読む'), { label: '問題の点', goal: '点 A の座標を読む', desc: '点 A から、2つの軸へまっすぐ下ろした所の目もりを読む', fig: ax(label('"A"'), '座標平面の上に点 A') });
    b.add(eq('"x座標"', X), {
      label: 'x座標を読む',
      goal: '横の目もりを読む',
      desc: y.n ? `点 A からたてに進んで $x$ 軸にぶつかる所は、$${N(x)}$` : `点 A は $x$ 軸の上にある。目もりは $${N(x)}$`,
      fig: ax([...guide(1), ...label('"A"', guide(1))], `x 軸の目もりは ${alt(N(x))}`),
      fresh: true,
      why: whyTwo(g),
      quiz: choose('点 A の $x$ 座標は？', `$${N(x)}$`, [[`$${N(y)}$`, 'それは、たての目もりだよ。横の目もりを読もう'], [`$${N(qneg(x))}$`, '原点より右が ＋、左が −'], [`$${N(qadd(x, Q(1)))}$`, '目もりを、もう一度数えよう']]),
    });
    b.add(eq('"y座標"', Y), {
      label: 'y座標を読む',
      goal: 'たての目もりを読む',
      desc: x.n ? `点 A から横に進んで $y$ 軸にぶつかる所は、$${N(y)}$` : `点 A は $y$ 軸の上にある。目もりは $${N(y)}$`,
      fig: ax([...guide(2), ...label('"A"', guide(2))], `y 軸の目もりは ${alt(N(y))}`),
      fresh: true,
      quiz: choose('点 A の $y$ 座標は？', `$${N(y)}$`, [[`$${N(x)}$`, 'それは、横の目もりだよ。たての目もりを読もう'], [`$${N(qneg(y))}$`, '原点より上が ＋、下が −'], [`$${N(qadd(y, Q(1)))}$`, '目もりを、もう一度数えよう']]),
    });
    b.add(ctr(`"A"(${X}," "${Y})`), {
      label: '2つの数をならべて書く',
      goal: '（$x$ 座標, $y$ 座標）の順に書く',
      desc: '横の数を先に、たての数をあとに書く',
      fig: ax([...guide(2), ...label(`"A"${A}`, guide(2))], `点 A${aAlt}`),
      fresh: true,
      why: whyPair(p.p, dec),
      quiz: choose('点 A の座標は、どれ？', `$${A}$`, ngPt(x, y, dec)),
    });
    return b.done({
      answer: `点 A の座標は $${A}$`,
      check: `原点から${[goX(x, dec), goY(y, dec)].filter(Boolean).join('、') || '動かない'}${x.n || y.n ? ' 進む' : ''}と、点 A に着く。合っている！`,
      doneGoal: '座標が読めた！',
    });
  }
  /* 対称な点 */
  const [x2, y2] = image(p),
    B = V([x2, y2]),
    still = x2.n * x.d === x.n * x2.d && y2.n * y.d === y.n * y2.d;
  const B2 = ptMx(x2, y2, dec);
  const axisHot: El[] = op === 'x' ? [seg('mir', [g.x0, 0], [g.x1, 0], { pen: 'd', w: 3.6, o: 0.8 })] : op === 'y' ? [seg('mir', [0, g.y0], [0, g.y1], { pen: 'd', w: 3.6, o: 0.8 })] : [dotp('mir', O, { pen: 'd', r: 7 })];
  /** t だけ折り返した（まわした）ところ */
  const at = (t: number): P2 => {
    if (op === 'o') {
      const c = Math.cos(Math.PI * t),
        s = Math.sin(Math.PI * t);
      return [a[0] * c - a[1] * s, a[0] * s + a[1] * c];
    }
    const c = Math.cos(Math.PI * t);
    return op === 'x' ? [a[0], a[1] * c] : [a[0] * c, a[1]];
  };
  const mir: P2 = op === 'x' ? [a[0], 0] : op === 'y' ? [0, a[1]] : O;
  const tail = still ? [] : [seg('t1', a, mir, { pen: 'g', dash: true, w: 1.8, tick: 1 })];
  const fold = (t: number, name: boolean): Scene => {
    const q = at(t),
      base = [...axisHot, ...tail, ...(still ? [] : [seg('t2', mir, q, { pen: 'a', w: 2.2, ...(t === 1 ? { tick: 1 } : {}) })])];
    return ax([...base, ...named(g, 'A', a, `"A"${A}`, 'e', [...base, dotp('_', B)]), ...(still ? [] : name ? named(g, 'B', q, `"B"${t === 1 && name ? B2 : ''}`, 'a', [...base, ...named(g, 'A', a, `"A"${A}`, 'e', [...base, dotp('_', B)])]) : [dotp('B', q, { pen: 'a', r: 6 })])], `点 A を、${ABOUT[op]}について折り返す`);
  };
  b.start(ctr(`"A"(${X}," "${Y})`), {
    label: '問題の点',
    goal: `${aboutM[op]}について対称な点を求める`,
    desc: op === 'o' ? '「原点について対称」は、原点を中心に $180°$ まわすと重なる、ということ' : `「${aboutM[op]}について対称」は、${aboutM[op]}で折ると重なる、ということ`,
    fig: ax([...axisHot, ...label(`"A"${A}`)], `点 A${aAlt} と、${ABOUT[op]}`),
  });
  const moveWord = op === 'x' ? '$y$ 座標の符号だけが変わる' : op === 'y' ? '$x$ 座標の符号だけが変わる' : '$x$ 座標も $y$ 座標も、符号が変わる';
  b.add(say(op === 'o' ? '原点を中心に、$180°$ まわす' : `${aboutM[op]}で、折り返す`), {
    label: op === 'o' ? '半回転させる' : '折り返す',
    goal: '対称な点が、どこに来るかを見る',
    desc: still ? '点 A は動かない。折り返しても、同じ場所' : op === 'o' ? '原点をはさんで、ちょうど反対がわに来る。原点からのきょりは同じ' : `${aboutM[op]}をはさんで、反対がわに来る。${aboutM[op]}までのきょりは同じ`,
    fig: fold(1, false),
    tween: (t) => fold(t, false),
    ms: 1600,
    fresh: true,
    why: why(
      op === 'o' ? 'なぜ、両方の符号が変わるの？' : 'なぜ、片方の符号だけ変わるの？',
      op === 'o' ? '半回転すると、右と左、上と下が**両方とも**入れかわるから。' : op === 'x' ? '$x$ 軸で折ると、**上と下**だけが入れかわる。横の場所は変わらないから。' : '$y$ 軸で折ると、**右と左**だけが入れかわる。高さは変わらないから。',
      [{ play: [0, 0.33, 0.66, 1].map((t) => fold(t, false)), note: op === 'o' ? '点 A が、原点のまわりを半分まわる' : '点 A が、軸をこえて反対がわへ', ms: 500 }],
      op === 'x' ? '「$x$ 軸について対称」で変わるのは、$x$ 座標ではなく $y$ **座標**。名前につられないように。' : op === 'y' ? '「$y$ 軸について対称」で変わるのは、$y$ 座標ではなく $x$ **座標**。名前につられないように。' : '片方だけの符号を変えると、軸について対称な点になってしまうよ。',
    ),
    quiz: choose(`${aboutM[op]}について対称な点では、座標はどうなる？`, moveWord, [
      [op === 'x' ? '$x$ 座標の符号だけが変わる' : '$y$ 座標の符号だけが変わる', op === 'o' ? '半回転すると、右と左も入れかわるよ' : '図で、点がどちら向きに動くかを想像しよう'],
      [op === 'o' ? '$x$ 座標の符号だけが変わる' : '$x$ 座標も $y$ 座標も、符号が変わる', op === 'o' ? '半回転すると、上と下も入れかわるよ' : '軸で折ると、動くのは1つの向きだけだよ'],
      ['$x$ 座標と $y$ 座標が入れかわる', '数の大きさや順番は、変わらないよ'],
    ]),
  });
  b.add(ctr(`"B"(#b{${N(x2)}}," "#c{${N(y2)}})`), {
    label: '座標を書く',
    goal: '対称な点の座標を書く',
    desc: still ? `点 A が${op === 'o' ? '原点' : '軸の上'}にあるので、座標は変わらない` : `${moveWord}。$${A}$ → $${B2}$`,
    fig: fold(1, true),
    fresh: true,
    ...(still ? {} : { why: why('ほんとうに、きょりは同じ？', op === 'o' ? '原点までの、横のきょりもたてのきょりも同じ。符号だけがちがう。' : `${aboutM[op]}までのきょりは、どちらも $${N(op === 'x' ? Q(Math.abs(y.n), y.d) : Q(Math.abs(x.n), x.d))}$。向きだけが反対。`, [{ fig: fold(1, true), note: '同じ印のついた線は、同じ長さ' }]) }),
    quiz: choose('対称な点の座標は、どれ？', `$${B2}$`, still ? ngPt(x2, y2, dec).filter((q) => q[0] !== `$${B2}$`) : [[`$${ptMx(qneg(x2), qneg(y2), dec)}$`, '符号が変わるのは、どちらの座標かな'], [`$${ptMx(y2, x2, dec)}$`, '$x$ 座標と $y$ 座標の順番は、変わらないよ'], [`$${A}$`, '点は動いたよ。どちらかの符号が変わるはず'], [`$${ptMx(qneg(x2), y2, dec)}$`, '折り返す向きを、図で見直そう'], [`$${ptMx(x2, qneg(y2), dec)}$`, '折り返す向きを、図で見直そう']]),
  });
  return b.done({
    answer: `$${B2}$`,
    check: still ? 'もう1回折り返しても、同じ場所のまま。合っている！' : `もう1回${op === 'o' ? '半回転させる' : '折り返す'}と、$${B2}$ → $${A}$。もとの点にもどる！`,
    doneGoal: '対称な点が分かった！',
  });
}
const OPS: [PtOp, string][] = [['d', 'を座標平面にとる'], ['r', 'の座標を読む'], ['x', 'と x軸について対称な点'], ['y', 'と y軸について対称な点'], ['o', 'と 原点について対称な点']];
const lim = (q: Rat, name: string): Rat => {
  if (Math.abs(qnum(q)) > 20) throw new UserError(`${name}は、−20 から 20 までの数にしてください`);
  if (q.d > 4 && q.d !== 10 && q.d !== 5) throw new UserError(`${name}が、こまかすぎます。もう少しきりのよい数にしてください`);
  return q;
};
const cs = { ops: '-.', size: 's' as const };
export const ptMod: Mod<Pt> = {
  kind: {
    k: 'pt',
    name: '点と座標',
    group: '座標',
    sub: '点をとる・読む・対称な点',
    form: '点 A（ {0} , {1} ）\n{a}',
    f: [
      { name: 'x 座標', ...cs },
      { name: 'y 座標', ...cs },
    ],
    o: [{ name: 'すること', items: OPS.map(([v, t]) => ({ v, t })) }],
    ex: [vals('pt', [3, -2], ['d']), vals('pt', [-4, 3], ['x']), vals('pt', [2, 5], ['o']), vals('pt', [0, 3], ['d']), vals('pt', [-3, 1], ['r'])],
    preview: (v) => {
      const p = readPt(v),
        a = V(p.p),
        g = fitPlane([a, [-a[0], -a[1]]], { h: 230, least: 9, leastY: 8 });
      return g.scene(named(g, 'A', a, `"A"${ptMx(p.p[0], p.p[1], p.dec)}`, 'e'), '座標平面の上の点 A');
    },
  },
  read: readPt,
  text: (p) => {
    const c = `(${flat(nMx(p.p[0], p.dec))}, ${flat(nMx(p.p[1], p.dec))})`;
    return p.op === 'd' ? `点 ${c} をとる` : p.op === 'r' ? '点 A の座標を読む' : `${c} と、${ABOUT[p.op]}について対称な点`;
  },
  ask: (p) => {
    const c = `$${ptMx(p.p[0], p.p[1], p.dec)}$`;
    return { text: p.op === 'd' ? `点 A${c} を、座標平面にとろう。` : p.op === 'r' ? '下の図の、点 A の座標を答えよう。' : `点 A${c} と、${aboutM[p.op]}について対称な点 B の座標を答えよう。` };
  },
  start: (p) => (p.op === 'd' ? '点 A を、座標平面にとる' : p.op === 'r' ? '点 A の座標を読む' : `${aboutM[p.op]}について対称な点を求める`),
  solve: solvePt,
};
function readPt(v: Parameters<Mod<Pt>['read']>[0]): Pt {
  return { k: 'pt', p: [lim(rNum(v.f[0], 'x 座標'), 'x 座標'), lim(rNum(v.f[1], 'y 座標'), 'y 座標')], op: rOpt(v, 0, ['d', 'r', 'x', 'y', 'o']), dec: isDec(...v.f) };
}

/* ================ mv ================ */

interface Mv {
  k: 'mv';
  p: [Rat, Rat];
  d: [Rat, Rat];
  dec: boolean;
}
function solveMv(p: Mv): ReturnType<Mod<Mv>['solve']> {
  const { dec } = p,
    [x, y] = p.p,
    [dx, dy] = p.d,
    b = steps(),
    N = (q: Rat): string => nMx(q, dec);
  const x2 = qadd(x, dx),
    y2 = qadd(y, dy),
    a = V([x, y]),
    m: P2 = [qnum(x2), qnum(y)],
    c = V([x2, y2]);
  const g = fitPlane([a, m, c], { h: 250, least: 9, leastY: 8 });
  const A = `"A"${ptMx(x, y, dec)}`,
    C = ptMx(x2, y2, dec);
  const way = [goX(dx, dec), goY(dy, dec)].filter(Boolean).join('、');
  const ax = arrow('ax', a, m, 'b'),
    ay = arrow('ay', m, c, 'c');
  const nA = (av: readonly El[]): El[] => named(g, 'A', a, A, 'e', av);
  const sum = (q: Rat, d: Rat): string => `${N(q)}${d.n < 0 ? '-' : '+'}${N(Q(Math.abs(d.n), d.d))}`;
  b.start(ctr(`"A"(#b{${N(x)}}," "#c{${N(y)}})`), { label: 'もとの点', goal: '動かしたあとの点の座標を求める', desc: `点 A を、${way} 動かす`, fig: g.scene(nA([]), `点 A(${alt(N(x))}, ${alt(N(y))})`) });
  b.add(eq('"x座標"', dx.n ? `#b{${sum(x, dx)}}=#b{${N(x2)}}` : `#b{${N(x)}}`), {
    label: '横に動かす',
    goal: '横に動いたとき、$x$ 座標がどうなるかを見る',
    desc: dx.n ? `${goX(dx, dec)} 動くと、$x$ 座標が $${N(Q(Math.abs(dx.n), dx.d))}$ ${dx.n > 0 ? '大きく' : '小さく'}なる。高さは変わらない` : '横には動かないので、$x$ 座標はそのまま',
    fig: g.scene([...ax, ...nA([...ax, ...ay]), dotp('B', m, { pen: 'a', r: 6 })], '点が横に動いた'),
    fresh: true,
    why: why('横に動くと、変わるのはどっち？', '横の場所を表しているのは $x$ 座標。だから、横に動くと $x$ **座標だけ**が変わる。', [{ fig: g.scene([...ax, ...nA(ax), dotp('B', m, { pen: 'a', r: 6 })], '横の矢印。高さは同じ'), note: `高さ（$y$ 座標）は $${N(y)}$ のまま` }], '右は「たす」、左は「ひく」。数直線と同じだよ。'),
    quiz: choose(dx.n ? `${goX(dx, dec)} 動くと、どうなる？` : '横に動かないとき、$x$ 座標は？', dx.n ? `$x$ 座標が $${N(x2)}$ になる` : `$${N(x)}$ のまま`, dx.n ? [
      [`$y$ 座標が $${N(qadd(y, dx))}$ になる`, '横に動いても、高さは変わらないよ'],
      [`$x$ 座標が $${N(qadd(x, qneg(dx)))}$ になる`, '右へ動くと大きく、左へ動くと小さくなるよ'],
      [`$x$ 座標が $${N(dx)}$ になる`, 'もとの場所から動いた分を、たそう'],
    ] : [[`$${N(qadd(x, dy))}$ になる`, 'たてに動いても、横の場所は変わらないよ']]),
  });
  b.add(eq('"y座標"', dy.n ? `#c{${sum(y, dy)}}=#c{${N(y2)}}` : `#c{${N(y)}}`), {
    label: 'たてに動かす',
    goal: 'たてに動いたとき、$y$ 座標がどうなるかを見る',
    desc: dy.n ? `${goY(dy, dec)} 動くと、$y$ 座標が $${N(Q(Math.abs(dy.n), dy.d))}$ ${dy.n > 0 ? '大きく' : '小さく'}なる` : 'たてには動かないので、$y$ 座標はそのまま',
    fig: g.scene([...ax, ...ay, ...nA([...ax, ...ay]), dotp('B', c, { pen: 'a', r: 6 })], '点がたてに動いた'),
    fresh: true,
  });
  b.add(ctr(`"B"(#b{${N(x2)}}," "#c{${N(y2)}})`), {
    label: '座標を書く',
    goal: '（$x$ 座標, $y$ 座標）の順に書く',
    desc: '横の数を先に、たての数をあとに書く',
    fig: g.scene([...ax, ...ay, ...nA([...ax, ...ay, dotp('_', c)]), ...named(g, 'B', c, `"B"${C}`, 'a', [...ax, ...ay, ...nA([...ax, ...ay, dotp('_', c)])])], `動かしたあとの点 B(${alt(N(x2))}, ${alt(N(y2))})`),
    fresh: true,
    why: whyPair([x2, y2], dec),
    quiz: choose('動かしたあとの点の座標は、どれ？', `$${C}$`, [
      [`$${ptMx(qadd(x, qneg(dx)), qadd(y, qneg(dy)), dec)}$`, '右と上は ＋、左と下は −'],
      [`$${ptMx(qadd(x, dy), qadd(y, dx), dec)}$`, '横の動きは $x$ 座標、たての動きは $y$ 座標だよ'],
      [`$${ptMx(y2, x2, dec)}$`, '左が $x$ 座標、右が $y$ 座標だよ'],
      [`$${ptMx(dx, dy, dec)}$`, '動いた分だけでなく、もとの座標にたそう'],
    ]),
  });
  return b.done({
    answer: `$${C}$`,
    check: `点 B から逆向きにもどると、$x$ は $${N(x2)}-${pMx(dx, dec)}=${N(x)}$、$y$ は $${N(y2)}-${pMx(dy, dec)}=${N(y)}$。もとの点 A にもどる！`,
    doneGoal: '動かした点の座標が分かった！',
  });
}
export const mvMod: Mod<Mv> = {
  kind: {
    k: 'mv',
    name: '点を動かす',
    group: '座標',
    sub: '右へ4、下へ3 動かすと？',
    form: '点（ {0} , {1} ）を\n{a}へ {2}、\n{b}へ {3} 動かす',
    f: [
      { name: 'x 座標', ...cs },
      { name: 'y 座標', ...cs },
      { name: '横に動かす数', ops: '.', size: 's' },
      { name: 'たてに動かす数', ops: '.', size: 's' },
    ],
    o: [
      { name: '横の向き', items: [{ v: 'r', t: '右' }, { v: 'l', t: '左' }] },
      { name: 'たての向き', items: [{ v: 'u', t: '上' }, { v: 'd', t: '下' }] },
    ],
    ex: [vals('mv', [-2, 1, 5, 2], ['r', 'u']), vals('mv', [3, 2, 4, 5], ['l', 'd']), vals('mv', [-1, -3, 2, 6], ['l', 'u'])],
  },
  read(v) {
    const dx = lim(rNum(v.f[2], '横に動かす数', { min: 0 }), '横に動かす数'),
      dy = lim(rNum(v.f[3], 'たてに動かす数', { min: 0 }), 'たてに動かす数');
    if (!dx.n && !dy.n) throw new UserError('横にもたてにも動いていません。どちらかを 0 でない数にしてください');
    return { k: 'mv', p: [lim(rNum(v.f[0], 'x 座標'), 'x 座標'), lim(rNum(v.f[1], 'y 座標'), 'y 座標')], d: [rOpt(v, 0, ['r', 'l']) === 'r' ? dx : qneg(dx), rOpt(v, 1, ['u', 'd']) === 'u' ? dy : qneg(dy)], dec: isDec(...v.f) };
  },
  text: (p) => `点 (${flat(nMx(p.p[0], p.dec))}, ${flat(nMx(p.p[1], p.dec))}) を、${[goX(p.d[0], p.dec), goY(p.d[1], p.dec)].filter(Boolean).join('、').replace(/ ?\$([^$]*)\$/g, (_, s: string) => flat(s))} 動かす`,
  ask: (p) => ({ text: `点 A$${ptMx(p.p[0], p.p[1], p.dec)}$ を、${[goX(p.d[0], p.dec), goY(p.d[1], p.dec)].filter(Boolean).join('、')} 動かした点 B の座標を答えよう。` }),
  start: () => '動かしたあとの点の座標を求める',
  solve: solveMv,
};

/* ================ tri：三角形の面積 ================ */

type I2 = readonly [number, number];
interface Tri {
  k: 'tri';
  ps: [I2, I2, I2];
}
const ABC = ['A', 'B', 'C'];
const cross = (p: I2, q: I2, r: I2): number => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
/** 長方形でかこんだときの、まわりの部品（直角三角形と、ときどき長方形） */
interface Piece {
  p: I2[];
  w: number;
  h: number;
  half: boolean;
}
function around3(ps: readonly I2[]): { box: [number, number, number, number]; pieces: Piece[] } {
  const X = ps.map((p) => p[0]),
    Y = ps.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];
  const w = x1 - x0,
    h = y1 - y0;
  /* 長方形のかどにある頂点を、左下に来るように見る（左右・上下をひっくり返して考える） */
  const v = ps.findIndex((p) => (p[0] === x0 || p[0] === x1) && (p[1] === y0 || p[1] === y1));
  const fx = ps[v][0] === x0,
    fy = ps[v][1] === y0;
  const to = (p: I2): I2 => [fx ? p[0] - x0 : x1 - p[0], fy ? p[1] - y0 : y1 - p[1]];
  const back = (p: I2): I2 => [fx ? p[0] + x0 : x1 - p[0], fy ? p[1] + y0 : y1 - p[1]];
  const rest = ps.filter((_, i) => i !== v).map(to);
  const piece = (half: boolean, ...q: I2[]): Piece => {
    const qx = q.map((t) => t[0]),
      qy = q.map((t) => t[1]);
    return { p: q.map(back), w: Math.max(...qx) - Math.min(...qx), h: Math.max(...qy) - Math.min(...qy), half };
  };
  const far = rest.findIndex((p) => p[0] === w && p[1] === h);
  if (far >= 0) {
    const [r, s] = rest[1 - far];
    const low = s * w < r * h;
    return {
      box: [x0, y0, x1, y1],
      pieces: low
        ? [piece(true, [0, 0], [0, h], [w, h]), piece(true, [0, 0], [r, 0], [r, s]), piece(false, [r, 0], [w, 0], [w, s], [r, s]), piece(true, [r, s], [w, s], [w, h])]
        : [piece(true, [0, 0], [w, 0], [w, h]), piece(true, [0, 0], [0, s], [r, s]), piece(false, [0, s], [0, h], [r, h], [r, s]), piece(true, [r, s], [r, h], [w, h])],
    };
  }
  const R = rest.find((p) => p[0] === w)!,
    U = rest.find((p) => p[1] === h)!;
  return { box: [x0, y0, x1, y1], pieces: [piece(true, [0, 0], [w, 0], [w, R[1]]), piece(true, R, [w, h], U), piece(true, U, [0, h], [0, 0])] };
}
const half = (n: number): string => nMx(Q(n, 2), true);
function solveTri(p: Tri): ReturnType<Mod<Tri>['solve']> {
  const { ps } = p,
    b = steps();
  const g = fitPlane(ps, { h: 252, least: 9, leastY: 8 });
  const area2 = Math.abs(cross(...ps));
  const dots = ps.map((q, i) => dotp(`v${i}`, q, { pen: 'k', r: 5 }));
  const sides = ps.map((q, i) => seg(`_s${i}`, q, ps[(i + 1) % 3]));
  /* 名前は、重心と反対がわを優先して、線にかからない所に置く */
  const c: P2 = [(ps[0][0] + ps[1][0] + ps[2][0]) / 3, (ps[0][1] + ps[1][1] + ps[2][1]) / 3];
  const names = ps.map((q, i) => {
    const far = spots([q[0] - c[0], q[1] - c[1]]);
    return txt(`n${i}`, q, ABC[i], { ...spotAt(g, q, ABC[i], far, [...sides, ...dots.filter((_, j) => j !== i)]), size: 15, bold: true });
  });
  const T = (fill: number = 0.22, o: number = 1): El => poly('T', ps, { pen: 'a', fill, w: 2.6, o });
  const sc = (els: readonly El[], a: string, f?: number): Scene => g.scene([T(f), ...els, ...dots, ...names], a);
  const list = ps.map((q, i) => `"${ABC[i]}"${ptMx(q[0], q[1])}`);
  b.start([ctr(`${list[0]}"、"${list[1]}`), ctr(list[2])], { label: '3つの点', goal: '三角形 ABC の面積を求める', desc: '3つの点を座標平面にとる。1目もりは $1$ cm とする', fig: g.scene([...dots, ...names], `点 ${ps.map((q, i) => `${ABC[i]}(${alt(nMx(q[0]))}, ${alt(nMx(q[1]))})`).join('、')}`) });
  /* 軸に平行な辺があるか */
  let base = -1,
    dir: 'x' | 'y' = 'x';
  for (let i = 0; i < 3 && base < 0; i++) {
    const q = ps[i],
      r = ps[(i + 1) % 3];
    if (q[1] === r[1]) [base, dir] = [i, 'x'];
    else if (q[0] === r[0]) [base, dir] = [i, 'y'];
  }
  if (base >= 0) {
    const P0 = ps[base],
      P1 = ps[(base + 1) % 3],
      P2_ = ps[(base + 2) % 3],
      nm = [ABC[base], ABC[(base + 1) % 3]].sort().join(''),
      top = ABC[(base + 2) % 3],
      k = dir === 'x' ? 0 : 1,
      m = 1 - k;
    const lo = Math.min(P0[k], P1[k]),
      hi = Math.max(P0[k], P1[k]),
      bl = hi - lo,
      hh = Math.abs(P2_[m] - P0[m]);
    const ft: I2 = dir === 'x' ? [P2_[0], P0[1]] : [P0[0], P2_[1]];
    const bs = seg('bs', P0, P1, { pen: 'b', w: 5 });
    const out = P2_[k] < lo || P2_[k] > hi ? [seg('ex', ft, Math.abs(ft[k] - lo) < Math.abs(ft[k] - hi) ? (dir === 'x' ? [lo, P0[1]] : [P0[0], lo]) : dir === 'x' ? [hi, P0[1]] : [P0[0], hi], { pen: 'g', dash: true, w: 1.8 })] : [];
    const ht = [...out, seg('ht', P2_, ft, { pen: 'c', dash: true, w: 2.6 })];
    /* 同じ三角形を、さかさまにしてつなげた平行四辺形（「なぜ、2でわるの？」の図） */
    const D: P2 = [P1[0] + P2_[0] - P0[0], P1[1] + P2_[1] - P0[1]],
      g2 = fitPlane([...ps, D], { h: 230, least: 9, leastY: 8 });
    const twin = (on: boolean): Scene => g2.scene([poly('T', ps, { pen: 'a', fill: 0.3, w: 2.6 }), ...(on ? [poly('T2', [P1, D, P2_], { pen: 'c', fill: 0.18, w: 2.2 })] : []), seg('bs', P0, P1, { pen: 'b', w: 5 })], on ? '同じ三角形を2つ合わせた、平行四辺形' : '三角形 ABC');
    /* たしかめは、高さの線で分けた2つの直角三角形で。外に出るときは、大きいほうから小さいほうをひく */
    const [r1, r2] = [Math.abs(ft[k] - lo), Math.abs(hi - ft[k])].sort((p, q) => q - p),
      rt = (n: number): string => half(n * hh);
    const again = out.length
      ? `点 ${top} から下ろした高さで、2つの直角三角形を考える。大きいほうから小さいほうをひくと、$${rt(r1)}-${rt(r2)}=${half(area2)}$（cm²）。合っている！`
      : r2
        ? `高さの線で2つの直角三角形に分けると、$${rt(r1)}+${rt(r2)}=${half(area2)}$（cm²）。合っている！`
        : `直角三角形なので、2辺が $${bl}$ と $${hh}$ の長方形の、ちょうど半分。$${bl * hh}÷2=${half(area2)}$（cm²）で、合っている！`;
    const word = dir === 'x' ? '$x$ 座標' : '$y$ 座標',
      word2 = dir === 'x' ? '$y$ 座標' : '$x$ 座標';
    b.add(say(`辺 ${nm} は、${dir === 'x' ? '$x$ 軸' : '$y$ 軸'}に平行`), {
      label: '底辺にする辺を決める',
      goal: '長さが読める辺をさがす',
      desc: `${ABC[base]} と ${ABC[(base + 1) % 3]} は、${word2}が同じ。まっすぐなので、長さがすぐ読める`,
      fig: sc([bs], `三角形 ABC。辺 ${nm} は、軸に平行`),
      fresh: true,
      why: why('なぜ、軸に平行な辺を選ぶの？', 'ななめの辺は、目もりでは長さが読めない。軸に平行な辺なら、**座標の差**がそのまま長さになる。', [{ fig: sc([bs, ...ht], '底辺と高さが、方眼の線にそっている'), note: '底辺も高さも、方眼の線にそって測れる' }]),
      quiz: choose('底辺にするとよいのは、どの辺？', `辺 ${nm}`, [0, 1, 2].filter((i) => i !== base).map((i) => [`辺 ${[ABC[i], ABC[(i + 1) % 3]].sort().join('')}`, '方眼の線にそった辺なら、長さがすぐ読めるよ'] as [string, string])),
    });
    b.add(eq(`"${nm}"`, `${hi}-${pMx(lo)}=#b{${bl}}`), {
      label: '底辺の長さを求める',
      goal: `${word}の差を求める`,
      desc: `大きいほうの ${word}から、小さいほうの ${word}をひく`,
      fresh: true,
      quiz: choose(`底辺 ${nm} の長さは？`, `$${bl}$ cm`, [[`$${Math.abs(hi + lo)}$ cm`, '$0$ をまたぐときは、とくに符号に気をつけよう'], [`$${hh}$ cm`, 'それは、もう一方の向きの長さだよ'], [`$${bl + 1}$ cm`, '点の数ではなく、あいだの目もりの数を数えよう']], undefined, (a, q) => a === q),
    });
    const [h1, h0] = [Math.max(P2_[m], P0[m]), Math.min(P2_[m], P0[m])];
    b.add(eq('"高さ"', `${h1}-${pMx(h0)}=#c{${hh}}`), {
      label: '高さを求める',
      goal: `点 ${top} から底辺までの、まっすぐなきょり`,
      desc: `点 ${top} と底辺の、${word2}の差`,
      fig: sc([bs, ...ht], `点 ${top} から底辺へ、まっすぐ下ろした高さ`),
      fresh: true,
      ...(out.length ? { why: why('高さが、三角形の外に出てもいいの？', '高さは「頂点から、底辺を**のばした直線**までのきょり」。外に出ても、面積の公式は同じ。', [{ fig: sc([bs, ...ht], '底辺をのばした点線に、高さを下ろす'), note: 'グレーの点線は、底辺をのばした線' }]) } : {}),
      quiz: choose('高さは、いくつ？', `$${hh}$ cm`, [[`$${Math.abs(h1 + h0)}$ cm`, '座標の差を求めよう。符号に気をつけて'], [`$${bl}$ cm`, 'それは底辺の長さだよ'], [`$${hh + 1}$ cm`, 'あいだの目もりの数を数えよう']]),
    });
    b.add([ctr(`#b{${bl}}×#c{${hh}}÷2=${half(area2)}`)], {
      label: '面積を計算する',
      goal: '三角形の面積の公式にあてはめる',
      desc: '三角形の面積＝底辺×高さ÷2',
      fig: sc([bs, ...ht], `面積は ${half(area2)} cm²`, 0.42),
      fresh: true,
      why: why('なぜ、2でわるの？', '同じ三角形を2つ合わせると、平行四辺形になる。三角形は、その**半分**。', [{ play: [twin(false), twin(true)], note: `平行四辺形は、底辺×高さで $${bl}×${hh}=${bl * hh}$。三角形は、その半分で $${half(area2)}$`, ms: 900 }]),
      quiz: choose('面積は、いくつ？', `$${half(area2)}'cm'^2$`, [[`$${area2}'cm'^2$`, '三角形だから、$2$ でわろう'], [`$${bl + hh}'cm'^2$`, 'たすのではなく、かけるよ'], [`$${half(area2 * 4)}'cm'^2$`, '$2$ をかけるのではなく、$2$ でわるよ']]),
    });
    return b.done({
      answer: `$${half(area2)}'cm'^2$`,
      check: again,
      doneGoal: '面積が分かった！',
    });
  }
  const { box, pieces } = around3(ps),
    [x0, y0, x1, y1] = box,
    W = x1 - x0,
    H = y1 - y0;
  const KANA = ['ア', 'イ', 'ウ', 'エ'],
    PENS: Pen[] = ['b', 'c', 'd', 'e'];
  const val = (q: Piece): number => (q.half ? (q.w * q.h) / 2 : q.w * q.h);
  const bx = poly('bx', [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], { pen: 'g', w: 2.2 });
  const T0 = px(g);
  const pc = (n: number): El[] =>
    pieces.slice(0, n).flatMap((q, i): El[] => {
      const m: P2 = [q.p.reduce((s, t) => s + t[0], 0) / q.p.length, q.p.reduce((s, t) => s + t[1], 0) / q.p.length];
      /* せまい所と、頂点の名前のすぐ横には、書かない */
      const room = Math.min(q.w * T0.sx, q.h * T0.sy) > 30 && ps.every((u) => Math.hypot(T0.x(u) - T0.x(m), T0.y(u) - T0.y(m)) > 32);
      return [poly(`pc${i}`, q.p, { pen: PENS[i], fill: 0.24, w: 1.4 }), ...(room ? [txt(`pn${i}`, m, KANA[i], { size: 14, bold: true, pen: PENS[i] })] : [])];
    });
  const total = pieces.reduce((s, q) => s + val(q), 0);
  const lab = (n: number): string => nMx(Q(Math.round(n * 2), 2), true);
  b.add(say('どの辺もななめなので、**長方形でかこむ**'), {
    label: '求め方を決める',
    goal: '長さが読めない三角形の、くふうを考える',
    desc: 'かこんだ長方形から、まわりのいらない部分をひく',
    fig: sc([bx], '三角形 ABC を、軸に平行な長方形でかこむ'),
    fresh: true,
    why: why('なぜ、長方形でかこむの？', 'ななめの辺は、長さが読めない。でも、まわりの部分は**直角三角形や長方形**だから、目もりで計算できる。', [{ play: [sc([], '三角形だけ'), sc([bx], '長方形でかこむ'), sc([bx, ...pc(pieces.length)], 'まわりの部分に分ける')], note: '長方形 −（まわりの部分）＝ 三角形', ms: 900 }]),
    quiz: choose('この三角形の面積は、どうやって求める？', '長方形でかこんで、まわりをひく', [['辺 AB を底辺にして、長さを読む', 'AB はななめ。目もりで長さが読めるかな'], ['3つの辺の長さをたす', 'それは、まわりの長さだよ'], ['3つの座標を、ぜんぶたす', '図の中の長さを使って考えよう']]),
  });
  b.add(ctr(`${W}×${H}=${W * H}`), {
    label: '長方形の面積を求める',
    goal: 'かこんだ長方形の、横とたてを読む',
    desc: `横は $${x1}-${pMx(x0)}=${W}$、たては $${y1}-${pMx(y0)}=${H}$`,
    fresh: true,
    why: why('横とたては、どうやって読むの？', '3つの点のうち、いちばん右と左の $x$ 座標の差が横、いちばん上と下の $y$ 座標の差がたて。', [{ lines: [eq('"横"', `${x1}-${pMx(x0)}=${W}`), eq('"たて"', `${y1}-${pMx(y0)}=${H}`)] }], '負の数をひくときは、たし算になる。'),
    quiz: choose('長方形の面積は？', `$${W * H}'cm'^2$`, [[`$${2 * (W + H)}'cm'^2$`, 'それは、まわりの長さだよ'], [`$${(W + 1) * (H + 1)}'cm'^2$`, '点の数ではなく、あいだの目もりの数を数えよう'], [`$${W + H}'cm'^2$`, '長方形の面積は、横×たて']]),
  });
  b.group({ label: 'まわりの面積を求める', goal: 'ひく部分を、1つずつ計算する', desc: `ぜんぶで $${pieces.map((q) => lab(val(q))).join('+')}=${lab(total)}$`, quiz: choose(`直角三角形アの面積は？（横 $${pieces[0].w}$、たて $${pieces[0].h}$）`, `$${lab(val(pieces[0]))}$`, [[`$${pieces[0].w * pieces[0].h}$`, '三角形だから、$2$ でわろう'], [`$${pieces[0].w + pieces[0].h}$`, 'たすのではなく、かけて $2$ でわるよ'], [`$${lab(val(pieces[1]))}$`, 'それは、イの面積だよ']]) });
  pieces.forEach((q, i) =>
    b.step(eq(`#${PENS[i]}{"${KANA[i]}"}`, q.half ? `${q.w}×${q.h}÷2=#${PENS[i]}{${lab(val(q))}}` : `${q.w}×${q.h}=#${PENS[i]}{${val(q)}}`), {
      label: `${KANA[i]}の面積`,
      desc: q.half ? `横 $${q.w}$、たて $${q.h}$ の直角三角形` : `横 $${q.w}$、たて $${q.h}$ の長方形`,
      fig: sc([bx, ...pc(i + 1)], `まわりの ${KANA[i]} の面積は ${lab(val(q))}`),
      fresh: true,
    }),
  );
  b.add([ctr(`${W * H}-(${pieces.map((q, i) => `#${PENS[i]}{${lab(val(q))}}`).join('+')})`), ctr(`=${W * H}-${lab(total)}=${half(area2)}`)], {
    label: '長方形からひく',
    goal: '残った部分が、三角形 ABC',
    desc: `長方形 $${W * H}$ から、まわりの $${lab(total)}$ をひく`,
    fig: sc([bx, ...pc(pieces.length).map((e) => ({ ...e, o: 0.35 }))], `三角形 ABC の面積は ${half(area2)} cm²`, 0.45),
    fresh: true,
    quiz: choose('三角形 ABC の面積は？', `$${half(area2)}'cm'^2$`, [[`$${lab(total)}'cm'^2$`, 'それは、まわりの部分の合計だよ'], [`$${lab(W * H - val(pieces[0]))}'cm'^2$`, 'ひく部分は、1つだけかな'], [`$${half(area2 * 2)}'cm'^2$`, '計算を、もう一度たしかめよう']]),
  });
  return b.done({
    answer: `$${half(area2)}'cm'^2$`,
    check: `まわりの部分と三角形をたすと、$${lab(total)}+${half(area2)}=${W * H}$。長方形の面積にもどる！`,
    doneGoal: '面積が分かった！',
  });
}
export const triMod: Mod<Tri> = {
  kind: {
    k: 'tri',
    name: '三角形の面積',
    group: '座標',
    sub: '3つの点を結んでできる',
    form: 'A（ {0} , {1} ）\nB（ {2} , {3} ）\nC（ {4} , {5} ）',
    f: ['A の x 座標', 'A の y 座標', 'B の x 座標', 'B の y 座標', 'C の x 座標', 'C の y 座標'].map((name) => ({ name, ops: '-', size: 's' as const })),
    ex: [vals('tri', [1, 5, -3, -1, 4, -1]), vals('tri', [-3, 1, 4, -2, 2, 5]), vals('tri', [0, 0, 6, 4, 2, 4])],
    note: '1目もりを $1$ cm として、面積を求める',
  },
  read(v) {
    const n = v.f.map((f, i) => rInt(f, `${ABC[i >> 1]} の ${i % 2 ? 'y' : 'x'} 座標`, { min: -12, max: 12 }));
    const ps: Tri['ps'] = [
      [n[0], n[1]],
      [n[2], n[3]],
      [n[4], n[5]],
    ];
    if (!cross(...ps)) throw new UserError('この3つの点は、一直線の上にならんでいるので、三角形になりません。点を変えてください');
    return { k: 'tri', ps };
  },
  text: (p) => `${p.ps.map((q, i) => `${ABC[i]}(${flat(nMx(q[0]))},${flat(nMx(q[1]))})`).join(' ')} の三角形`,
  ask: (p) => ({ text: `3点 ${p.ps.map((q, i) => `$"${ABC[i]}"${ptMx(q[0], q[1])}$`).join('、')} を結んでできる三角形 ABC の面積を求めよう。ただし、座標の1目もりは $1$ cm とする。` }),
  start: () => '三角形 ABC の面積を求める',
  solve: solveTri,
};
