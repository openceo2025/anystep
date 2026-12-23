/* まとめ。動かせる図は、ずらす・折る・回す・2回折る の4つ。 */
import { centroid, foot, rot, type P2 } from '../../figure/geom.ts';
import { seg, type El, type Scene } from '../../figure/scene.ts';
import { ctr } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { tileShow } from './tile.ts';
import { Sheet, clean, dirT, edges, foldOver, link, moving, pr, shape, slideBy, spot, square, wayT, type Nm, type Path, type Seg2 } from './base.ts';

const N = ['A', 'B', 'C'],
  M = N.map((n) => pr(n));
const T: P2[] = [[1, 3], [0, 0], [3, 1]];
/** 図の大きさを変えずに、つまみで動かす図をつくる */
function lab(fit: P2[], im: P2[], els: (sh: Sheet) => El[], extra: Nm[], segs: Seg2[], alt: string, ps = T): Scene {
  const sh = new Sheet(fit, { margin: 0.6 });
  sh.place([...extra, ...ps.map((q, i): Nm => ({ id: N[i], p: q, v: N[i], from: centroid(ps) })), ...im.map((q, i): Nm => ({ id: M[i], p: q, v: M[i], from: centroid(im) }))], [...edges(ps), ...edges(im), ...segs]);
  return sh.scene([shape('org', ps, 'a'), shape('img', im, 'e'), ...els(sh), ...sh.labs(N, { pen: 'a' }), ...sh.labs(M, { pen: 'e' })], alt);
}
const slideLab = (x: number, y: number): Scene => {
  const im = T.map((q): P2 => [q[0] + x, q[1] + y]);
  return lab([[-6, -4], [9, 5]], im, () => [...T.map((q, i) => link(`l${i}`, q, im[i], { ...(x || y ? { tick: 1 } : {}) })), spot('pA', im[0], 'e', { r: 7 })], [], T.map((q, i) => [q, im[i]] as const), '方眼の上で、三角形をずらした図');
};
const flipLab = (x: number, tilt: number): Scene => {
  const d: P2 = tilt ? [1, 1] : [0, 1],
    a: P2 = tilt ? [x, 0] : [x, 0],
    e: P2 = [a[0] + d[0], a[1] + d[1]];
  const im = T.map((q) => clean(foldOver(a, e)(q, 1))),
    f = T.map((q) => foot(q, a, e));
  const sh = new Sheet([[-3, -6], [11, 5]], { margin: 0.6 }),
    ax = sh.line(a, d);
  return lab([[-3, -6], [11, 5]], im, (s) => [seg('ax', ...ax, { pen: 'b', w: 2.8 }), s.lab('l', { pen: 'b' }), ...T.flatMap((q, i) => (Math.hypot(q[0] - f[i][0], q[1] - f[i][1]) > 0.3 ? [link(`l${i}`, q, im[i]), square(`q${i}`, q, f[i], ax[1])] : [])), spot('pX', a, 'b', { r: 7 })], [{ id: 'l', p: ax[1], v: 'ℓ', from: ax[0] }], [ax, ...T.map((q, i) => [q, im[i]] as const)], '方眼の上で、軸 ℓ をはさんで三角形を折り返した図');
};
const O: P2 = [0, 0];
const TR: P2[] = [[1, 4], [1, 1.4], [3.4, 2]];
const turnLab = (d: number): Scene => {
  const im = TR.map((q) => clean(rot(q, -d, O)));
  return lab([[-6, -4.3], [6, 4.3]], im, (s) => [...TR.slice(0, 2).flatMap((q, i) => [link(`l${i}`, O, q, { w: 1.6 }), link(`r${i}`, O, im[i], { w: 1.6 })]), ...(d > 3 && d < 357 ? [{ k: 'ang', id: 'g', c: O, a0: Math.atan2(4, 1) * (180 / Math.PI) - d, a1: Math.atan2(4, 1) * (180 / Math.PI), r: 26, pen: 'c', w: 2 } as El] : []), s.lab('O', { pen: 'b' }), spot('sO', O, 'b', { r: 6 })], [{ id: 'O', p: O, v: 'O', from: [0, 3], gap: 3 }], [...TR.slice(0, 2).flatMap((q, i): Seg2[] => [[O, q], [O, im[i]]])], '点 O を中心に、三角形を回した図', TR);
};
const twoLab = (d: number): Scene => {
  const p0: P2[] = [[-1.2, 3.2], [-2.4, 0.4], [-0.5, 1.2]];
  const p1 = p0.map((q): P2 => [-q[0], q[1]]),
    p2 = p1.map((q): P2 => [2 * d - q[0], q[1]]);
  const sh = new Sheet([[-3, 0], [12.4, 4.4]], { margin: 0.4 });
  const a1 = sh.line([0, 0], [0, 1]),
    a2 = sh.line([d, 0], [0, 1]);
  sh.place([{ id: 'l', p: a1[1], v: 'ℓ', from: a1[0] }, { id: 'm', p: a2[1], v: 'm', from: a2[0] }], [a1, a2]);
  return sh.scene([shape('org', p0, 'a'), shape('m1', p1, 'd', { fill: 0.08, dash: true, o: 0.7 }), shape('img', p2, 'e'), seg('a1', ...a1, { pen: 'b', w: 2.6 }), seg('a2', ...a2, { pen: 'b', w: 2.6 }), ...sh.labs(['l', 'm'], { pen: 'b' }), link('aa', p0[0], p2[0], { w: 2.4 }), spot('pM', [d, 0.2], 'b', { r: 7 })], '平行な2本の軸で、三角形を2回折り返した図');
};

/* ---- 動かない図・順に動く図 ---- */
const P3 = (path: Path, extra: (sh: Sheet) => El[], fit: P2[], nm: Nm[], alt: string): Scene[] => {
  const im = T.map((q) => clean(path(q, 1)));
  const sh = new Sheet([...T, ...im, ...fit], { margin: 0.8 });
  sh.place([...nm, ...T.map((q, i): Nm => ({ id: N[i], p: q, v: N[i], from: centroid(T) })), ...im.map((q, i): Nm => ({ id: M[i], p: q, v: M[i], from: centroid(im) }))], [...edges(T), ...edges(im)]);
  const m = moving(sh, [shape('org', T, 'a'), ...sh.labs(N, { pen: 'a' }), ...extra(sh)], T, path, N, M, alt);
  return [0, 0.35, 0.7, 1].map((t) => {
    const s = m(t);
    return { ...s, els: s.els.filter((e) => !(e.k === 'txt' && e.id.startsWith('m') && t < 1)) };
  });
};
function lineSet(): Scene {
  const sh = new Sheet([[0, 0], [13, 7]], { margin: 0, grid: false });
  const row = (y: number, id: string, a: number, b: number, name: string, ends?: '>' | '<>'): El[] => {
    const P: P2 = [6, y],
      Q: P2 = [10, y];
    return [seg(id, [a, y], [b, y], { pen: 'e', w: 2.8, ends }), spot(`${id}a`, P), spot(`${id}b`, Q), { k: 'txt', id: `${id}x`, p: P, v: 'A', dy: -15, bold: true }, { k: 'txt', id: `${id}y`, p: Q, v: 'B', dy: -15, bold: true }, { k: 'txt', id: `${id}n`, p: [0.2, y], v: `"${name} "AB`, anchor: 'l', size: 15 }] as El[];
  };
  return sh.scene([...row(6, 'p', 4.6, 12.6, '直線', '<>'), ...row(3.5, 'q', 6, 10, '線分'), ...row(1, 'r', 6, 12.6, '半直線', '>')], '直線 AB、線分 AB、半直線 AB をくらべた図');
}

export const points: Point[] = [
  {
    title: '直線・線分・半直線',
    text: '**直線 $AB$** は両方にのびる。**線分 $AB$** は $A$ と $B$ で止まる。**半直線 $AB$** は $A$ から出て、$B$ のほうへだけのびる。\n線分 $AB$ の長さが、**2点 $A, B$ の間のきょり**（距離）。',
    fig: lineSet(),
    warn: '半直線 $AB$ と半直線 $BA$ は、出発する点がちがう、別の線。',
    ex: vals('line', [], ['ray', 'ba', 'd']),
  },
  {
    title: '角・垂直・平行の記号',
    text: '角は、頂点を**真ん中**に書いて $∠ABC$。三角形は $△ABC$。\n**垂直**は $⊥$、**平行**は $//$。点と直線とのきょりは、**垂線の長さ**。',
    lines: [ctr('AB⊥BC'), ctr('AD//BC')],
    fig: (() => {
      const ps: P2[] = [[2, 5], [2, 1], [10, 1], [7, 5]],
        sh = new Sheet([[0, 0], [12, 6]], { margin: 0 });
      sh.place(ps.map((q, i): Nm => ({ id: 'ABCD'[i], p: q, v: 'ABCD'[i], from: centroid(ps) })), edges(ps));
      return sh.scene([shape('q', ps, 'k', { fill: 0.06 }), seg('ad', ps[0], ps[3], { pen: 'a', w: 3, par: 1 }), seg('bc', ps[1], ps[2], { pen: 'a', w: 3, par: 1 }), seg('ab', ps[0], ps[1], { pen: 'c', w: 3 }), square('r', ps[0], ps[1], ps[2]), ...sh.labs(['A', 'B', 'C', 'D'])], '直角のある台形 ABCD。AB と BC が垂直、AD と BC が平行');
    })(),
    warn: '点の所に角がいくつもあるときは、$∠B$ と1文字で書かずに、3文字で書く。',
    ex: vals('ps', [], ['trap', 'ad', 'bc']),
  },
  {
    title: '平行移動：ずらす',
    text: '図形を、一定の向きに、一定の長さだけずらす。\n対応する点を結ぶ線分は、どれも **平行**で、**長さが等しい**。',
    lab: {
      params: [
        { id: 'x', name: '左右', min: -5, max: 6, step: 1, init: 5, fmt: (v) => (v === 0 ? '0' : v > 0 ? `右へ${v}` : `左へ${-v}`) },
        { id: 'y', name: '上下', min: -4, max: 2, step: 1, init: -2, fmt: (v) => (v === 0 ? '0' : v > 0 ? `上へ${v}` : `下へ${-v}`) },
      ],
      scene: ({ x, y }) => slideLab(x, y),
      say: ({ x, y }) => (x || y ? `どの頂点も、${wayT([x, y])}。#c{緑の線分}は、いつも平行で同じ長さ` : 'まだ動かしていない。$A$ と $A′$ が、同じ場所にある'),
      drag: [{ id: 'pA', move: (p) => ({ x: p[0] - T[0][0], y: p[1] - T[0][1] }) }],
      hint: '点 $A′$ を指で動かしてみよう。ほかの頂点も、同じだけついてくる',
    },
    ex: vals('slide', [4, 2], ['r', 'r', 'u', 'w']),
  },
  {
    title: '対称移動：折り返す',
    text: '図形を、**対称の軸**を折り目にして折り返す。\n軸は、対応する点を結ぶ線分の **垂直二等分線**（**真ん中を通り、垂直**な直線）。',
    lab: {
      params: [
        { id: 'x', name: '軸の場所', min: 0, max: 7, step: 1, init: 4, fmt: (v) => `${v}` },
        { id: 't', name: '軸の向き', min: 0, max: 1, step: 1, init: 0, fmt: (v) => (v ? 'ななめ' : 'たて') },
      ],
      scene: ({ x, t }) => flipLab(x, t),
      say: ({ t }) => (t ? '軸がななめでも、#c{緑の線分}は、いつも軸と垂直。軸が真ん中を通る' : '軸を動かすと、赤い三角形は、軸の**2倍**動く。#c{緑の線分}は、いつも軸と垂直'),
      drag: [{ id: 'pX', move: (p, v) => ({ ...v, x: p[0] }) }],
      hint: 'だいだいの点を動かしてみよう。軸が図形の中を通ると、どうなるかな',
    },
    warn: '軸がななめのときは、たて・よこではなく、**軸に垂直な向き**に数える。',
    ex: vals('flip', [1], ['r', 'd']),
  },
  {
    title: '回転移動：回す',
    text: '図形を、**回転の中心**のまわりに、一定の角だけ回す。\n中心からの**きょりは等しく**、対応する点と中心でできる**角は、すべて等しい**。$180°$ の回転を **点対称移動** という。',
    lab: {
      params: [{ id: 'd', name: '回す角', min: 0, max: 360, step: 10, init: 90, fmt: (v) => `${v}°` }],
      scene: ({ d }) => turnLab(d),
      say: ({ d }) => (d === 0 ? 'まだ回していない。つまみを動かしてみよう' : d === 180 ? '$180°$。$A, O, A′$ が**一直線**にならんだ。これが点対称移動' : d === 360 ? '$360°$ で、もとの場所にもどった' : `${dirT(true)}に $${d}°$。$OA=OA′$、$OB=OB′$ のまま、どちらも同じ角だけ回る`),
      hint: '$180°$ にすると、$A, O, A′$ のならび方は、どうなるかな',
    },
    warn: '「中心・向き・角度」の3つを、かならず書く。',
    ex: vals('turn', [90], ['s', 'r', 'cw']),
  },
  {
    title: '3つの移動をくらべる',
    text: '**平行移動**は向きが同じ。**対称移動**は裏返し。**回転移動**は、向きが変わるが、裏返しにはならない。\nどれも、**形と大きさは変わらない**。だから、3つのどれでも、もとの図形とぴったり重なる。',
    play: [
      P3(slideBy([5, 1]), () => [], [], [], '平行移動')[3],
      P3(foldOver([4, 0], [4, 1], [4, 1]), (sh) => [seg('ax', ...sh.line([4, 0], [0, 1]), { pen: 'b', w: 2.6 })], [], [], '対称移動')[3],
      P3((p, t) => rot(p, -90 * t, [4, 0]), () => [spot('o', [4, 0], 'b', { r: 6 })], [[4, 0]], [], '回転移動')[3],
    ],
    warn: '軸の反対がわに、そのままの向きで写すと、対称移動ではなく平行移動になってしまう。',
    ex: vals('tile', [], ['rh', 't1', 't7']),
  },
  {
    title: 'しきつめもよう',
    text: '**麻の葉もよう**や、**万華鏡**のもようは、1つの三角形を、くり返し動かしてできている。\n三角形を重ねる移動は、1つとはかぎらない。平行移動・対称移動・回転移動を、**1つずつためす**。',
    play: tileShow,
    warn: '答えには、条件まで書く。平行移動は「向きと長さ」、対称移動は「軸」、回転移動は「中心・向き・角度」。',
    ex: vals('tileset', [], ['asa', 't1', 'r']),
  },
  {
    title: '線対称と点対称',
    text: '**折って**重なるのが線対称、**$180°$ 回して**重なるのが点対称。\n平行四辺形は、点対称だが、線対称ではない。ひし形・長方形・正方形は、その両方。',
    fig: (() => {
      const ps: P2[] = [[4, 5], [2, 1], [8, 1], [10, 5]],
        c: P2 = [6, 3],
        sh = new Sheet([[0, 0], [12, 6]], { margin: 0, grid: false });
      sh.place([{ id: 'O', p: c, v: 'O' }, ...ps.map((q, i): Nm => ({ id: 'ABCD'[i], p: q, v: 'ABCD'[i], from: c }))], [...edges(ps), [ps[0], ps[2]], [ps[1], ps[3]]]);
      return sh.scene([shape('q', ps, 'a', { fill: 0.12 }), ...[[0, 1], [1, 2]].flatMap(([i, k]) => [seg(`u${i}`, ps[i], c, { pen: 'c', w: 2, tick: k }), seg(`v${i}`, c, ps[i + 2], { pen: 'c', w: 2, tick: k })]), spot('o', c, 'b', { r: 6 }), sh.lab('O', { pen: 'b' }), ...sh.labs(['A', 'B', 'C', 'D'])], '平行四辺形 ABCD。対角線の交わる点 O が、対称の中心');
    })(),
    ex: vals('symfig', [], ['para']),
  },
  {
    title: '2回折り返すと？',
    text: '**平行な2本の軸**で2回折り返すと、**平行移動**と同じ。ずれる長さは、軸のきょりの **2倍**。\n**交わる2本の軸**なら、**回転移動**と同じ。回る角は、軸がつくる角の **2倍**。',
    lab: {
      params: [{ id: 'd', name: '2本の軸のきょり', min: 3, max: 6, step: 1, init: 4, fmt: (v) => `${v}ます` }],
      scene: ({ d }) => twoLab(d),
      say: ({ d }) => `軸のきょりは $${d}$ます。青から赤へのずれは、$${d}×2=${2 * d}$ます`,
      drag: [{ id: 'pM', move: (p) => ({ d: p[0] }) }],
      hint: '軸 $m$ を動かして、#c{緑の線分}の長さをくらべてみよう',
    },
    ex: vals('twopar', [5], ['lm']),
  },
];
