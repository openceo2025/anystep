/* まとめ：作図の大切なこと。動かせる図では、点や角を自分の指で動かして、「動かしても変わらないもの」をたしかめられる。 */
import { circleCircle, circumcenter, dist, foot, lineCircle, meet, polar, reflect, type P2 } from '../../figure/geom.ts';
import type { Scene } from '../../figure/scene.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { an, arcIt, area, cir, eqs, ln, nameAt, pt, reel, still, type It } from './pad.ts';

/** 1 cm を、図の何 px でかくか */
const U = 25;
const cmOf = (px: number): string => `${(px / U).toFixed(1)}'cm'`;
/** 点 c を中心とする円の、点 p のそばだけの弧 */
const bit = (id: string, c: P2, p: P2, pen: 'a' | 'b' | 'c', wide: number = 13): It[] => {
  const r = dist(c, p),
    d = (Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI,
    w = ((wide / r) * 180) / Math.PI;
  return arcIt(id, c, r, d - w, d + w, { pen, role: 'mark' });
};
const clamp = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

/* ---- 垂直二等分線の上の点 ---- */
const PA: P2 = [86, 104],
  PB: P2 = [256, 104];
function pbLab(y: number): Scene {
  const P: P2 = [171, 104 + y],
    [s, t] = circleCircle(PA, 104, PB, 104);
  return still(
    208,
    [ln('AB', PA, PB), ln('m', [171, 200], [171, 8], { pen: 'c', w: 2.4 }), bit('s1', PA, s, 'a'), bit('s2', PB, s, 'a'), bit('t1', PA, t, 'a'), bit('t2', PB, t, 'a'), ln('AP', PA, P, { pen: 'e', w: 2.8, role: 'mark' }), ln('BP', PB, P, { pen: 'e', w: 2.8, role: 'mark' }), pt('A', PA, { dir: 180 }), pt('B', PB, { dir: 0 }), pt('', P, { id: 'P', pen: 'e', r: 7 }), nameAt('P', [P[0] + 8, P[1]], { dir: 0, pen: 'e' })],
    `線分AB の垂直二等分線の上の点P。AP と BP は、どちらも約 ${(dist(PA, P) / U).toFixed(1)} cm`,
  );
}

/* ---- 角の二等分線の上の点 ---- */
const AO: P2 = [44, 34];
const abP = (deg: number): P2 => polar(AO, 168, deg / 2);
function abLab(deg: number): Scene {
  const X: P2 = [330, 34],
    Y = polar(AO, Math.min(286, 172 / Math.sin((deg * Math.PI) / 180)), deg),
    P = abP(deg),
    H = foot(P, AO, X),
    K = foot(P, AO, Y);
  return still(
    220,
    [ln('x', AO, X), ln('y', AO, Y), ln('m', AO, polar(AO, 262, deg / 2), { pen: 'c', w: 2.4 }), an('1', X, AO, P, { pen: 'a', r: 34 }), an('2', P, AO, Y, { pen: 'a', r: 34 }), eqs('h', P, H, 1, 'e'), eqs('k', P, K, 1, 'e'), an('r1', X, H, P, { right: true, pen: 'e' }), an('r2', Y, K, P, { right: true, pen: 'e' }), pt('O', AO, { dir: 200, bare: true }), pt('P', P, { pen: 'e', r: 5, dir: 0 })],
    `${deg}度の角の二等分線の上の点P。2つの辺までのきょりは等しい`,
  );
}

/* ---- 3つの基本の作図を、ならべてくらべる ---- */
function threeFig(): Scene {
  const y = 92;
  /* 垂直二等分線 */
  const a: P2 = [18, y],
    b: P2 = [98, y],
    [p, q] = circleCircle(a, 52, b, 52);
  /* 角の二等分線 */
  const o: P2 = [130, 60],
    c: P2 = [176, 60],
    d = polar(o, 46, 56),
    e = polar(o, 78, 28);
  /* 垂線 */
  const g: P2 = [282, 122],
    [h, i] = lineCircle([242, 78], [330, 78], g, 54),
    j = reflect(g, h, i);
  return still(
    158,
    [
      ln('l1', a, b),
      bit('p1', a, p, 'a', 10),
      bit('p2', b, p, 'a', 10),
      bit('q1', a, q, 'a', 10),
      bit('q2', b, q, 'a', 10),
      ln('m1', [58, 28], [58, 148], { pen: 'e', w: 2.6 }),
      pt('', a, { id: 'a' }),
      pt('', b, { id: 'b' }),
      ln('l2', o, [222, 60]),
      ln('l3', o, polar(o, 92, 56)),
      arcIt('w', o, 46, -8, 64, { pen: 'a', role: 'mark' }),
      bit('e1', c, e, 'b', 10),
      bit('e2', d, e, 'b', 10),
      ln('m2', o, polar(o, 100, 28), { pen: 'e', w: 2.6 }),
      pt('', o, { id: 'o' }),
      ln('l4', [236, 78], [332, 78]),
      bit('h1', g, h, 'a', 10),
      bit('i1', g, i, 'a', 10),
      bit('j1', h, j, 'b', 10),
      bit('j2', i, j, 'b', 10),
      ln('m3', [282, 148], [282, 20], { pen: 'e', w: 2.6 }),
      pt('', g, { id: 'g' }),
    ],
    '左から、垂直二等分線、角の二等分線、垂線の作図',
  );
}

/* ---- 3点を通る円 ---- */
const CB: P2 = [92, 50],
  CC: P2 = [250, 50];
function c3Lab(x: number, y: number): Scene {
  const A: P2 = [x, y],
    O = circumcenter(A, CB, CC),
    r = dist(O, A);
  return still(
    224,
    [area('t', [A, CB, CC], 'g', { line: true, fill: 0.06 }), cir('c', O, r, { pen: 'e', role: 'mark' }), eqs('a', O, A, 1, 'b'), eqs('b', O, CB, 1, 'b'), eqs('d', O, CC, 1, 'b'), pt('', A, { id: 'A', r: 7 }), nameAt('A', [x, y + 7], { dir: 90 }), pt('B', CB, { dir: 210 }), pt('C', CC, { dir: 330 }), pt('O', O, { pen: 'e', dir: 270 })],
    '三角形ABC の3つの頂点を通る円。中心O から3点までの長さは等しい',
  );
}
/** 円が紙からはみ出さない所だけ、A を動かせる */
const okC3 = (x: number, y: number): boolean => {
  const O = circumcenter([x, y], CB, CC),
    r = dist(O, CB);
  return r < 100 && O[0] - r > 14 && O[0] + r < 329 && O[1] - r > 6 && O[1] + r < 206;
};

/* ---- 直線と円の位置 ---- */
const TR = 3;
function tanLab(d: number): Scene {
  const O: P2 = [171, 118],
    r = TR * U,
    y = O[1] - d * U,
    H: P2 = [171, y],
    hit = d < TR ? lineCircle([20, y], [320, y], O, r) : [];
  return still(
    224,
    [cir('c', O, r), ln('l', [10, y], [333, y], { pen: d === TR ? 'e' : 'k', w: d === TR ? 3 : 2.2 }), nameAt('ℓ', [326, y]), ln('d', O, H, { pen: 'b', w: 2.8, role: 'mark' }), an('r', [300, y], H, O, { right: true, pen: 'b' }), ...hit.map((q, i) => pt('', q, { id: `x${i}`, pen: 'a', r: 4.6 })), pt('H', H, { pen: d === TR ? 'e' : 'b', r: 5, dir: 235 }), pt('O', O, { dir: 90 })],
    d < TR ? '直線が円と2点で交わっている' : d === TR ? '直線が円にちょうど接している' : '直線と円がはなれている',
  );
}

/* ---- 最短の道 ---- */
const SA: P2 = [70, 176],
  SB: P2 = [270, 200],
  SY = 112,
  SA2: P2 = [70, 2 * SY - 176],
  SP = meet(SA2, SB, [0, SY], [343, SY])!;
function shLab(x: number): Scene {
  const P: P2 = [x, SY];
  return still(
    224,
    [ln('l', [10, SY], [333, SY]), nameAt('ℓ', [326, SY]), ln('s', SA2, SB, { pen: 'g', w: 1.8, dash: true }), ln('m', SA2, P, { pen: 'b', w: 2.8, role: 'mark' }), ln('a', SA, P, { pen: 'e', w: 3, role: 'mark' }), ln('b', P, SB, { pen: 'e', w: 3, role: 'mark' }), pt('A', SA, { dir: 150 }), pt('B', SB, { dir: 20 }), pt('A′', SA2, { id: 'A2', pen: 'b', dir: 210 }), pt('', P, { id: 'P', pen: 'e', r: 7 }), nameAt('P', [x, SY - 8], { dir: 270, pen: 'e' })],
    '点P を直線の上で動かす図。A から P、P から B への道と、折り返した道',
  );
}

export const points: Point[] = [
  {
    title: '作図で使う道具',
    text: '**定規** は、まっすぐな線を引く道具。**コンパス** は、円をかき、**同じ長さをうつす** 道具。\nこの2つだけで図をかくことを **作図** という。',
    play: reel(
      150,
      [ln('a', [40, 116], [150, 116], { pen: 'a', w: 3 }), pt('', [40, 116], { id: 'a1' }), pt('', [150, 116], { id: 'a2' }), ln('l', [180, 40], [333, 40]), pt('O', [194, 40], { dir: 270 })],
      [
        { add: [arcIt('u', [40, 116], 110, -14, 14, { pen: 'a', role: 'mark' })], alt: 'コンパスの幅を、線分の長さに合わせる' },
        { add: [arcIt('v', [194, 40], 110, -14, 14, { pen: 'a', role: 'mark' }), pt('P', [304, 40], { dir: 270 })], alt: '同じ幅のまま、直線の上に弧をかく' },
        { add: [ln('w', [194, 40], [304, 40], { pen: 'a', w: 3.4, role: 'mark' })], alt: '同じ長さがうつった' },
      ],
      '線分と、半直線',
    ),
    warn: '定規の **目もり** や、**分度器** は使わない。作図でかいた線は、**消さずに残す**。どうかいたかを、見る人に伝えるためだよ。',
    ex: vals('len', [5, 3], ['sum']),
  },
  {
    title: '垂直二等分線',
    text: '線分のまん中（**中点**）を通って、線分に垂直な直線。両はしから **同じ幅** の弧をかいて、2つの交点を結ぶ。\nこの線の上の点は、どこでも、**2点から等しいきょり** にある。',
    lab: {
      params: [{ id: 'y', name: 'P の高さ', min: -80, max: 84, step: 1, init: 48, fmt: (v) => `${(v / U).toFixed(1)}` }],
      scene: ({ y }) => pbLab(y),
      say: ({ y }) => `$AP$ は約 $${cmOf(Math.hypot(85, y))}$、$BP$ も約 $${cmOf(Math.hypot(85, y))}$。**いつも等しい**`,
      drag: [{ id: 'pP', move: (p) => ({ y: Math.round(clamp(p[1] - 104, -80, 84)) }) }],
      hint: '点 $P$ を、上下に動かしてみよう',
    },
    warn: '両はしで、コンパスの幅を変えない。交点は **2つ** とって、結ぶ。',
    ex: vals('pb', [6], ['bis', 'h']),
  },
  {
    title: '角の二等分線',
    text: '角を半分に分ける半直線。頂点から2辺に **同じ長さ** をとり、そこから同じ幅の弧をかいて、交点と頂点を結ぶ。\nこの線の上の点は、**2つの辺から等しいきょり** にある。',
    lab: {
      params: [{ id: 'd', name: '角の大きさ', min: 30, max: 120, step: 2, init: 60, fmt: (v) => `${v}°` }],
      scene: ({ d }) => abLab(d),
      say: ({ d }) => `$${d}°$ の半分は $${d / 2}°$。$P$ から2つの辺までのきょりは、どちらも約 $${cmOf(168 * Math.sin((d * Math.PI) / 360))}$`,
      hint: '角の大きさを変えても、2つのきょりは、いつも等しい',
    },
    warn: 'この図は、二等分線で折ると、ぴったり重なる（**線対称**）。二等分線は、その **対称の軸**。点対称ではないよ。',
    ex: vals('ab', [60], ['r']),
  },
  {
    title: '垂線',
    text: '点を中心に弧をかいて、直線の上に **2点** をとる。その2点から同じ幅の弧をかいて、交点ともとの点を結ぶ。点が直線の **上** にあっても、**外** にあっても、手順は同じ。',
    play: reel(
      190,
      [ln('l', [24, 96], [319, 96]), nameAt('ℓ', [312, 96]), pt('P', [171, 166], { dir: 180 })],
      [
        { add: [arcIt('u', [171, 166], 92, 218, 322, { pen: 'a', role: 'mark' }), ...lineCircle([24, 96], [319, 96], [171, 166], 92).map((q, i) => pt('', q, { id: `x${i}`, pen: 'a' }))], alt: '点P を中心に弧をかいて、直線の上に2点をとる' },
        { add: [...lineCircle([24, 96], [319, 96], [171, 166], 92).map((q, i) => bit(`v${i}`, q, [171, 26], 'b')), pt('', [171, 26], { id: 'q', pen: 'b' })], alt: 'その2点から、同じ幅の弧をかく' },
        { add: [ln('m', [171, 182], [171, 8], { pen: 'e', w: 3 }), an('r', [300, 96], [171, 96], [171, 166], { right: true, pen: 'e' })], alt: '交点と点P を結ぶと、垂線になる' },
      ],
      '直線ℓ と、その外の点P',
    ),
    warn: '目分量で「まっすぐ下」に引かない。三角形の高さが外に出るときは、先に **辺をのばして** から作図する。',
    ex: vals('pl', [0], ['out']),
  },
  {
    title: '3つの基本の作図をくらべる',
    text: '**垂直二等分線**（左）：2つの **点** から等しいきょり。\n**角の二等分線**（中）：2つの **辺** から等しいきょり。\n**垂線**（右）：点を通って、直線に垂直な線。点と直線のきょりを決める線。',
    fig: threeFig(),
    warn: '「点から等しい」のか「辺から等しい」のかを、問題文で見分けよう。使う作図が変わるよ。',
    ex: vals('pt', [65, 50], ['bb', 'eca']),
  },
  {
    title: 'いろいろな角のつくり方',
    text: '**正三角形** の角は $60°$、**垂線** の角は $90°$。これを、半分にしたり、たしたり、ひいたりすると、いろいろな角ができる。',
    lines: [eq('30°', '60°÷2'), eq('45°', '90°÷2'), eq('75°', '60°+30°÷2'), eq('105°', '90°+30°÷2'), eq('135°', '90°+90°÷2')],
    fig: still(
      150,
      [ln('b', [24, 24], [319, 24]), ...[30, 45, 60, 90, 135].map((d) => ln(`r${d}`, [150, 24], polar([150, 24], 96, d), { pen: d === 60 ? 'a' : d === 90 ? 'c' : 'e', w: 2.4 })), ...[30, 45, 60, 90, 135].map((d) => nameAt(`${d}°`, polar([150, 24], 98, d), { dir: d, pen: d === 60 ? 'a' : d === 90 ? 'c' : 'e' })), pt('', [150, 24], { id: 'o' })],
      '直線の上の点から、30度、45度、60度、90度、135度の半直線',
    ),
    warn: '**どの角** を二等分するのかを、まちがえないように。つくり方は1つではない。$30°$ は $90°-60°$ でもできる。',
    ex: vals('ang', [75], ['a']),
  },
  {
    title: '条件に合う点は、線の交点',
    text: '条件が2つあるときは、**1つずつ「線」になおす**。両方の線の上にある点、つまり **交点** が、求める点。',
    play: reel(
      180,
      [area('t', [[60, 34], [290, 34], [140, 156]], 'g', { line: true, fill: 0.05 }), pt('B', [60, 34], { bare: true, dir: 210 }), pt('C', [290, 34], { bare: true, dir: 330 }), pt('A', [140, 156], { bare: true, dir: 90 })],
      [
        { add: [ln('m', [175, 14], [175, 172], { pen: 'a', w: 2.6, role: 'mark' }), eqs('e1', [60, 34], [175, 34], 1, 'a'), eqs('e2', [175, 34], [290, 34], 1, 'a')], alt: '2点B、C から等しいきょりの点は、垂直二等分線の上' },
        { add: [ln('n', [60, 34], polar([60, 34], 236, 28.37), { pen: 'c', w: 2.6, role: 'mark' })], alt: '辺BA、BC から等しいきょりの点は、角B の二等分線の上' },
        { add: [pt('P', [175, 34 + 115 * Math.tan((28.37 * Math.PI) / 180)], { pen: 'e', r: 6, dir: 0 })], alt: '2本の線の交点が、両方に合う点P' },
      ],
      '三角形ABC',
    ),
    warn: '条件の **片方だけ** で、点を決めてしまわない。',
    ex: vals('onl', [2, 4, 5]),
  },
  {
    title: '3点を通る円・円の中心',
    text: '円の中心は、円の上のどの点からも等しいきょり。だから、円の上の2点を結ぶ線分の **垂直二等分線** を2本かくと、その交点が中心になる。',
    lab: {
      params: [
        { id: 'x', name: 'A のよこ', min: 70, max: 272, step: 2, init: 130, fmt: (v) => `${((v - 171) / U).toFixed(1)}` },
        { id: 'y', name: 'A のたて', min: 120, max: 200, step: 2, init: 184, fmt: (v) => `${((v - 50) / U).toFixed(1)}` },
      ],
      scene: ({ x, y }) => (okC3(x, y) ? c3Lab(x, y) : c3Lab(clamp(x, 120, 222), clamp(y, 150, 190))),
      say: ({ x, y }) => {
        const [a, b] = okC3(x, y) ? [x, y] : [clamp(x, 120, 222), clamp(y, 150, 190)];
        const r = cmOf(dist(circumcenter([a, b], CB, CC), CB));
        return `$OA$、$OB$、$OC$ は、どれも約 $${r}$。**いつも等しい**`;
      },
      drag: [{ id: 'pA', move: (p, v) => (okC3(Math.round(p[0]), Math.round(p[1])) && p[1] >= 120 && p[0] >= 70 && p[0] <= 272 ? { x: Math.round(p[0]), y: Math.round(p[1]) } : { x: v.x, y: v.y }) }],
      hint: '点 $A$ を動かしても、円は3点を通ったまま',
    },
    warn: '**3つの辺に接する円** のときは、「辺から等しい」なので、**角の二等分線** を使う。',
    ex: vals('c3', [70, 55], ['out']),
  },
  {
    title: '円の接線は、半径に垂直',
    text: '円と1点だけでくっつく直線を **接線**、くっつく点を **接点** という。**接線は、接点を通る半径に垂直**。\n接線の作図は、半径を外へのばして、接点を通る垂線をかく。',
    lab: {
      params: [{ id: 'd', name: 'O と ℓ のきょり', min: 1, max: 4, step: 0.2, init: 2, fmt: (v) => `${v.toFixed(1)} cm` }],
      scene: ({ d }) => tanLab(Math.round(d * 10) / 10),
      say: ({ d }) => {
        const e = Math.round(d * 10) / 10;
        return e < TR ? `半径 $3'cm'$ より近い。$ℓ$ は円と **2点** で交わる` : e === TR ? `半径と同じ $3'cm'$。$ℓ$ は円に **接する**。$H$ が接点` : '半径 $3\'cm\'$ より遠い。$ℓ$ は円にとどかない';
      },
      hint: 'きょりが、半径と同じ $3\'cm\'$ になるように動かしてみよう',
    },
    warn: '半径を **のばさない** と、接点の両がわに点をとれない。直線に接する円をかくときは、中心だけでなく **半径** も、垂線で決める。',
    ex: vals('tan', [5, 60]),
  },
  {
    title: '折り目は、対称の軸',
    text: '点を **点** に重ねる折り目は、2点を結ぶ線分の **垂直二等分線**。\n辺を **辺** に重ねる折り目は、2辺がつくる **角の二等分線**。',
    lines: [ctr('"点と点 → 垂直二等分線"'), ctr('"辺と辺 → 角の二等分線"')],
    fig: still(
      150,
      [area('p', [[92, 126], [92, 24], [250, 24], [250, 126]], 'g', { line: true, fill: 0.07 }), ln('f', [92, 24], [194, 126], { pen: 'e', w: 3, dash: true }), an('1', [250, 24], [92, 24], [194, 126], { pen: 'a', r: 30 }), an('2', [194, 126], [92, 24], [92, 126], { pen: 'a', r: 30 }), pt('A', [92, 126], { bare: true, dir: 135 }), pt('B', [92, 24], { bare: true, dir: 225 }), pt('C', [250, 24], { bare: true, dir: 315 }), pt('D', [250, 126], { bare: true, dir: 45 })],
      '長方形の紙。辺BA を辺BC に重ねる折り目は、角B の二等分線',
    ),
    warn: '辺を辺に重ねる折り目は、向かいの辺の **中点** を通るとはかぎらない。',
    ex: vals('fold', [6, 9], ['e1']),
  },
  {
    title: '最短の道は、折り返してまっすぐに',
    text: '$A$ から $ℓ$ に寄って $B$ へ行くとき、$A$ を $ℓ$ で折り返した点 $A′$ をとる。$AP=A′P$ だから、$A′$ と $B$ を **まっすぐ結んだ** ときの交点 $P$ で、道がいちばん短くなる。',
    lab: {
      params: [{ id: 'x', name: 'P の場所', min: 40, max: 300, step: 1, init: 220, fmt: (v) => `${((v - 40) / U).toFixed(1)}` }],
      scene: ({ x }) => shLab(x),
      say: ({ x }) => {
        const s = dist(SA, [x, SY]) + dist([x, SY], SB),
          m = dist(SA2, SB);
        return `$AP+PB$ は約 $${cmOf(s)}$。${Math.abs(x - SP[0]) < 2.6 ? '$A′$、$P$、$B$ が **一直線**。ここが最短！' : `いちばん短いときは約 $${cmOf(m)}$`}`;
      },
      drag: [{ id: 'pP', move: (p) => ({ x: Math.round(clamp(p[0], 40, 300)) }) }],
      hint: '点 $P$ を左右に動かして、いちばん短くなる所をさがそう',
    },
    warn: '$A$ と $B$ の垂直二等分線を使うと、「2点から等しいきょり」の点になる。最短の点とは、かぎらないよ。',
    ex: vals('short', [3, 4, 7]),
  },
];
