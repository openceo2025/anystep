/* 回転移動：かく（turn）と、何度回したかを読む（turnv）。180° のときは点対称移動。 */
import { UserError } from '../../core/step.ts';
import { angleAt, bounds, centroid, dist, polar, dirOf, rot, sub, type P2 } from '../../figure/geom.ts';
import { ang, angTxt, arc, seg, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { NAMES, SHAPE_OPT, Sheet, arcSegs, clean, dirT, edges, link, moving, onGrid, pickPoint, pr, same, shape, shapeN, shapeOf, spot, tw, turnBy, wayT, type Nm, type Seg2, type Sub } from './base.ts';

export interface TurnP {
  ps: P2[];
  o: P2;
  /** 中心の名前。頂点なら、その名前 */
  on: string;
  deg: number;
  cw: boolean;
}
type CK = 'r' | 'u' | 'a' | 'b' | 'c' | 'm';
const CKS: readonly CK[] = ['r', 'u', 'a', 'b', 'c', 'm'];
export function centerOf(ps: readonly P2[], c: CK): { o: P2; on: string } {
  const b = bounds(ps);
  if (c === 'r') return { o: [b.x1 + 1, b.y0], on: 'O' };
  if (c === 'u') return { o: [Math.floor((b.x0 + b.x1) / 2), b.y0 - 1], on: 'O' };
  if (c === 'm') return { o: [(ps[1][0] + ps[2][0]) / 2, (ps[1][1] + ps[2][1]) / 2], on: 'M' };
  const i = c === 'a' ? 0 : c === 'b' ? 1 : 2;
  return { o: ps[i], on: NAMES[i] };
}

interface Kit {
  sh: Sheet;
  im: P2[];
  N: string[];
  M: string[];
  /** 動く頂点の番号 */
  idx: number[];
  segs: Seg2[];
  s: number;
}
function kit(p: TurnP): Kit {
  const { ps, o, deg } = p,
    s = p.cw ? -deg : deg;
  const im = ps.map((q) => clean(rot(q, s, o))),
    N = NAMES.slice(0, ps.length),
    M = N.map((n) => pr(n));
  const n = Math.max(2, Math.ceil(deg / 15));
  /* 動いている間も、紙からはみ出さないように、通る道もふくめて大きさを決める */
  const way = ps.flatMap((q) => Array.from({ length: n + 1 }, (_, i) => rot(q, (s * i) / n, o)));
  const sh = new Sheet([...ps, ...im, o, ...way.map((q): P2 => [q[0] * 0.94 + o[0] * 0.06, q[1] * 0.94 + o[1] * 0.06])]);
  const idx = N.map((_, i) => i).filter((i) => !same(ps[i], o));
  const segs: Seg2[] = [...edges(ps), ...edges(im), ...idx.flatMap((i) => [[o, ps[i]] as const, [o, im[i]] as const])];
  const g = centroid(ps),
    gi = centroid(im),
    vertex = N.includes(p.on);
  sh.place(
    [
      ...ps.map((q, i): Nm => ({ id: N[i], p: q, v: N[i], from: g, ...(N[i] === p.on ? { gap: 4 } : {}) })),
      ...idx.map((i): Nm => ({ id: M[i], p: im[i], v: M[i], from: gi })),
      ...(vertex ? [] : [{ id: 'O', p: o, v: p.on, from: [(g[0] + gi[0]) / 2, (g[1] + gi[1]) / 2] as P2, gap: 3 }]),
    ],
    segs,
    { soft: idx.flatMap((i) => arcSegs(o, ps[i], s)) },
  );
  ps.forEach((_, i) => !idx.includes(i) && (M[i] = N[i]));
  return { sh, im, N, M, idx, segs, s };
}
const orig = (K: Kit, ps: P2[], o: { o?: number } = {}): El[] => [shape('org', ps, 'a', o), ...K.sh.labs(K.N, { pen: 'a', ...o })];
const img = (K: Kit): El[] => [shape('img', K.im, 'e'), ...K.sh.labs(K.idx.map((i) => K.M[i]), { pen: 'e' })];
const cen = (p: TurnP, K: Kit): El[] => [spot('sO', p.o, 'b', { r: 5.5 }), ...(K.N.includes(p.on) ? [] : [K.sh.lab('O', { pen: 'b' })])];
/** 点が通った道（中心のまわりの弧） */
const trail = (id: string, p: TurnP, K: Kit, q: P2, u: number, oo = 1): El => {
  const a = dirOf(p.o, q),
    e = a + K.s * u;
  return arc(id, p.o, dist(p.o, q), Math.min(a, e), Math.max(a, e) + 1e-6, { pen: 'c', w: 1.8, dash: true, o: oo, enter: 'fade' });
};
/** 角の印と大きさ。180° をこえる角でも、回した向きのまま書く */
function turnMark(id: string, p: TurnP, K: Kit, q: P2, r: number, label?: string): El[] {
  const a = dirOf(p.o, q),
    e = a + K.s;
  const lo = Math.min(a, e),
    hi = Math.max(a, e);
  const m = (lo + hi) / 2,
    at = (d: number, x: number): P2 => {
      const q = polar([0, 0], d, m + x);
      return [q[0], -q[1]];
    };
  return [
    p.deg === 90 ? ({ k: 'ang', id, c: p.o, a0: lo, a1: hi, right: true, r: 10, pen: 'c', w: 2 } as El) : ({ k: 'ang', id, c: p.o, a0: lo, a1: hi, r, pen: 'c', w: 2 } as El),
    ...(label ? [K.sh.tag(`${id}t`, p.o, label, [at(r + 17, 0), at(r + 24, 0), at(r + 20, 14), at(r + 20, -14), at(r + 34, 0), at(r + 24, 28), at(r + 24, -28), at(r + 46, 0), at(r + 40, 30), at(r + 40, -30), at(r + 56, 0), at(r + 56, 25), at(r + 56, -25)], { avoid: [...edges(p.ps), [p.o, q], [p.o, rot(q, K.s, p.o)], ...arcSegs(p.o, q, K.s)] })] : []),
  ];
}
const deg = (p: TurnP): string => `$${p.deg}°$`;
/** 「時計回りに 90°」。180° は、どちらの向きでも同じ */
const how = (p: TurnP): string => (p.deg === 180 ? deg(p) : `${dirT(p.cw)}に ${deg(p)}`);
const howP = (p: TurnP): string => (p.deg === 180 ? '180°' : `${dirT(p.cw)}に${p.deg}°`);

/* ---- なぜ？ ---- */

function whyTurn(p: TurnP, K: Kit, i: number): Why {
  const { ps, o } = p,
    n = K.N[i],
    P = turnBy(o, K.s);
  const fr = (t: number): Scene =>
    K.sh.scene(
      [...cen(p, K), ...idxSegs(p, K, 0.35), seg('w', o, P(ps[i], t), { pen: 'e', w: 2.6 }), spot('wp', P(ps[i], t), 'e'), ...(t ? [trail('wt', p, K, ps[i], t)] : []), spot('wa', ps[i], 'a'), K.sh.lab(n, { pen: 'a' })],
      `中心と ${n} を結ぶ線が、時計のはりのように回る図`,
    );
  return why(
    '回しても、長さが変わらないのは、なぜ？',
    `線分 $${p.on}${n}$ を、**時計のはり**だと思おう。はりは、回っても長さが変わらない。`,
    [{ play: [0, 0.34, 0.67, 1].map(fr), note: `中心 $${p.on}$ はとまったまま、$${n}$ は**円をえがいて**動く` }, { text: `だから、$${p.on}${n}=${p.on}${K.M[i]}$。どの頂点の「はり」も、同じ角だけ回る。` }],
    '中心から近い点は少しだけ、遠い点はたくさん動く。でも、**回る角は、どの点も同じ**。',
  );
}
const idxSegs = (p: TurnP, K: Kit, o: number): El[] => K.idx.map((i) => seg(`x${i}`, p.o, p.ps[i], { pen: 'g', w: 1.4, o }));
/** どの頂点も、同じ角だけいっしょに回る */
const whyEq = (p: TurnP, K: Kit): Why => {
  const P = turnBy(p.o, K.s);
  return why(
    'なぜ、どの頂点も同じ角だけ回すの？',
    '図形は、**形をくずさずに、全体がいっしょに**回る。1つの頂点だけ角がちがうと、形が変わってしまう。',
    [
      {
        play: [0, 0.34, 0.67, 1].map((t) => K.sh.scene([shape('org', p.ps, 'a', { o: 0.45 }), ...cen(p, K), ...K.idx.map((i) => seg(`n${i}`, p.o, P(p.ps[i], t), { pen: 'c', w: 2 })), shape('w', p.ps.map((q) => P(q, t)), 'e')], '中心と頂点を結ぶ線が、ぜんぶいっしょに回る図')),
        note: '#c{緑のはり}が、同じ角ずつ、いっしょに回る',
      },
      { text: '頂点の行き先だけを決めれば、あとは線で結ぶだけでよい。' },
    ],
    '中心から遠い頂点ほど、動く道のりは長い。でも、回る角は同じ。',
  );
};
function whyGrid(p: TurnP, K: Kit, i: number): Why {
  const v = sub(p.ps[i], p.o),
    w = sub(K.im[i], p.o),
    n = K.N[i];
  const leg = (id: string, q: P2, pen: 'a' | 'e'): El[] => [seg(`${id}1`, p.o, [q[0], p.o[1]], { pen, w: 2 }), seg(`${id}2`, [q[0], p.o[1]], q, { pen, w: 2 }), seg(`${id}3`, p.o, q, { pen, w: 2.6 }), spot(`${id}p`, q, pen)];
  const legT = (id: string, t: number): El[] => {
    const P = turnBy(p.o, K.s);
    const c: P2 = [p.ps[i][0], p.o[1]];
    return [seg(`${id}1`, p.o, P(c, t), { pen: 'e', w: 2 }), seg(`${id}2`, P(c, t), P(p.ps[i], t), { pen: 'e', w: 2 }), seg(`${id}3`, p.o, P(p.ps[i], t), { pen: 'e', w: 2.6 }), spot(`${id}p`, P(p.ps[i], t), 'e')];
  };
  return why(
    '方眼では、どうやって数えるの？',
    p.deg === 180 ? '$180°$ 回すと、「右」は「左」に、「上」は「下」に変わる。ますの数は、そのまま。' : '$90°$ 回すと、**よこの動きが、たての動き**に変わる。ますの数は、そのまま。',
    [
      { play: [0, 0.33, 0.67, 1].map((t) => K.sh.scene([...cen(p, K), ...leg('a', p.ps[i], 'a'), ...legT('e', t)], '中心と頂点を結ぶ、よことたての道が、いっしょに回る図')), note: '#a{青い道}が、形をくずさずに回って、#e{赤い道}になる' },
      { text: `$${p.on}$ から $${n}$ は ${wayT(v)}。$${p.on}$ から $${K.M[i]}$ は ${wayT(w)}。` },
    ],
  );
}
function whyHalf(p: TurnP, K: Kit, i: number): Why {
  const { ps, o } = p,
    P = turnBy(o, K.s),
    n = K.N[i];
  return why(
    `$${n}$ と中心と $${K.M[i]}$ が一直線なのは、なぜ？`,
    '**一直線の角は $180°$**。$180°$ 回すと、はりは、ちょうど反対の向きをさす。',
    [
      { play: [0, 0.25, 0.5, 0.75, 1].map((t) => K.sh.scene([...cen(p, K), seg('a', o, ps[i], { pen: 'a', w: 2.6 }), seg('w', o, P(ps[i], t), { pen: 'e', w: 2.6 }), spot('wp', P(ps[i], t), 'e'), spot('wa', ps[i], 'a'), K.sh.lab(n, { pen: 'a' }), ...(t ? [trail('wt', p, K, ps[i], t)] : [])], '中心と頂点を結ぶ線が、半回転して、反対の向きになる図')), note: `$${p.on}${n}$ が半回転すると、反対がわへまっすぐのびる` },
      { text: `長さは変わらないから、中心 $${p.on}$ は、$${n}${K.M[i]}$ の**ちょうど真ん中**にある。` },
    ],
    '$180°$ の回転は、時計回りでも反時計回りでも、同じ場所に着く。',
  );
}
const whyDir = (p: TurnP, K: Kit): Why => {
  const { ps, o } = p,
    i = K.idx[0];
  return why(
    '時計回りって、どちら向き？',
    '**時計のはりが進む向き**が、時計回り。その反対が、反時計回り。',
    [
      { fig: K.sh.scene([...cen(p, K), seg('a', o, ps[i], { pen: 'a', w: 2.4 }), ...[1, -1].flatMap((d) => { const e = clean(rot(ps[i], d * 60, o)); return [seg(`z${d}`, o, e, { pen: d < 0 ? 'e' : 'g', w: 2, dash: true }), ang(`q${d}`, ps[i], o, e, { r: 26, pen: d < 0 ? 'e' : 'g' }), angTxt(`p${d}`, ps[i], o, e, d < 0 ? '"時計"' : '"反時計"', { d: 48, size: 12, pen: d < 0 ? 'e' : 'g', box: true })]; })], '時計回りと反時計回りの向きをくらべた図'), note: '#e{赤}が時計回り、灰色が反時計回り' },
      { text: '図の**上のほう**で見ると、右へ進むのが時計回り。図の**下のほう**では、左へ進むのが時計回り。' },
    ],
  );
};

/* ---- 解き方：かく ---- */

export function solveTurn(p: TurnP): KitSolution {
  const { ps, o } = p,
    K = kit(p),
    { sh, im, N, M, idx, s } = K,
    b = steps();
  const half = p.deg === 180,
    sq = p.deg % 90 === 0,
    g = sq && idx.every((i) => onGrid(sub(ps[i], o)));
  const i0 = idx[0],
    n0 = N[i0],
    A = ps[i0],
    O = p.on;
  const base = [...orig(K, ps), ...cen(p, K)];
  const scene = (els: El[], alt: string): Scene => sh.scene([...base, ...els], alt);
  const nm = shapeN(N);
  const wrongD = p.deg === 90 ? 180 : 90;
  const pick = pickPoint(
    sh,
    `$${n0}$ を ${how(p)} 回すと、どの点に来る？`,
    im[i0],
    [
      half ? [clean(rot(A, 90, o)), 'それは $90°$ 回した所。$180°$ は、一直線の角だよ'] : [clean(rot(A, -s, o)), `それは${dirT(!p.cw)}。時計のはりの動きを思いうかべよう`],
      half ? [[2 * o[0] - A[0], A[1]], `$${O}$ と結んで、まっすぐ反対がわへのばしてみよう`] : [clean(rot(A, (p.cw ? -1 : 1) * wrongD, o)), `それは $${wrongD}°$ 回した所だよ`],
      half ? [[A[0], 2 * o[1] - A[1]], `$${O}$ と結んで、まっすぐ反対がわへのばしてみよう`] : null,
      [clean([o[0] + (im[i0][0] - o[0]) * 1.5, o[1] + (im[i0][1] - o[1]) * 1.5]), '向きは合っているよ。中心からの長さをくらべよう'],
      [clean([o[0] + (im[i0][0] - o[0]) * 0.5, o[1] + (im[i0][1] - o[1]) * 0.5]), '向きは合っているよ。中心からの長さをくらべよう'],
    ].filter((x): x is [P2, string] => !!x),
    [...ps, o],
    [...edges(ps), [o, A]],
    M,
    '中心からのきょりは、変わらないね',
  );
  const fixed = N.filter((n) => n === O);
  b.start([], {
    label: '問題の図',
    desc: half ? `図形を、1つの点を中心にして回す移動を **回転移動** という。中でも、$180°$ 回す移動を **点対称移動** という。中心は #b{点 $${O}$}。` : `図形を、1つの点を中心にして回す移動を **回転移動** という。#b{点 $${O}$} が **回転の中心**。`,
    goal: '頂点が、それぞれどこへ回るかを調べる',
    fig: scene([], `方眼の上の図形と、回転の中心 ${O}`),
    why: half ? undefined : whyDir(p, K),
  });
  b.add([say(`中心 $${O}$ と $${n0}$ を結ぶ`)], {
    label: `中心と ${n0} を結ぶ`,
    goal: `${n0} を回すための「はり」をつくる`,
    desc: `線分 $${O}${n0}$ を引く。これを、時計のはりのように回す。${g ? `$${O}$ から $${n0}$ は、${wayT(sub(A, o))}。` : ''}`,
    fig: scene([seg('h0', o, A, { pen: 'c', w: 2.8 }), ...pick.els(sh)], `中心 ${O} と ${n0} を結んだ図`),
    why: whyTurn(p, K, i0),
    quiz: choose(`$${n0}$ を回すとき、中心 $${O}$ からの長さは、どうなる？`, '変わらない', [
      ['長くなる', '時計のはりは、回っても長さが同じだよ'],
      ['短くなる', '時計のはりは、回っても長さが同じだよ'],
    ]),
  });
  const mark = (i: number, u: number): El[] => {
    const q = turnBy(o, s)(ps[i], u);
    return [seg('h0', o, ps[i], { pen: 'c', w: 2.4 }), seg('h1', o, q, { pen: 'c', w: 2.8 }), trail(`tr${i}`, p, K, ps[i], u)];
  };
  const doneEls = (n: number): El[] => idx.slice(0, n).flatMap((i) => [spot(`s${N[i]}`, im[i], 'e'), sh.lab(M[i], { pen: 'e' })]);
  const swing = (i: number, n: number) => (t: number): Scene => scene([...mark(i, t), ...doneEls(n), spot('fl', turnBy(o, s)(ps[i], t), 'e')], `${N[i]} が、中心 ${O} のまわりを回る図`);
  b.add([say(`$${n0}$ → $${M[i0]}$：${how(p)}`)], {
    label: `${n0} を回す`,
    goal: `${n0} の行き先を見つける`,
    desc: g
      ? `「${wayT(sub(A, o))}」を ${how(p)} 回すと、「${wayT(sub(im[i0], o))}」。ここが $${M[i0]}$。`
      : `分度器で ${deg(p)} をはかり、$${O}${n0}$ と同じ長さの所に $${M[i0]}$ をとる。`,
    fig: scene([...mark(i0, 1), ...turnMark('am', p, K, A, 20, `${p.deg}°`), ...doneEls(1)], `${n0} を、${O} を中心に${howP(p)}回した点が ${M[i0]}`),
    ...tw(swing(i0, 0), 1800),
    quiz: pick.quiz,
    why: half ? whyHalf(p, K, i0) : g ? whyGrid(p, K, i0) : whyDir(p, K),
  });
  const rest = idx.slice(1);
  b.group({
    label: 'のこりの頂点も回す',
    goal: 'ほかの頂点の行き先を見つける',
    desc: `ほかの頂点も、中心 $${O}$ と結んで、${how(p)} 回す。${fixed.length ? `中心の $${O}$ は、動かない。` : ''}`,
    quiz: fixed.length
      ? choose(`中心になっている頂点 $${O}$ は、どうなる？`, '動かない', [
          [`${how(p)} 分だけ動く`, 'コンパスのはりをさす所だと思おう。動くかな'],
          ['図形の反対がわにうつる', '中心からの長さは 0 だよ'],
        ])
      : choose(`$${N[rest[0]]}$ は、どう回す？`, `$${O}$ を中心に、${how(p)}`, [
          [`$${n0}$ を中心に、${how(p)}`, `中心は、ずっと点 $${O}$ のままだよ`],
          p.deg !== 45 && p.deg !== 180 ? [`$${O}$ を中心に、${dirT(!p.cw)}に ${deg(p)}`, `$${n0}$ と同じ向きに回さないと、形がくずれるよ`] : null,
          [`$${O}$ を中心に、$${n0}$ より大きい角だけ`, '遠い点も近い点も、回る角は同じだよ'],
        ]),
  });
  if (fixed.length) b.step([say(`$${O}$ は中心 → そのまま`)], { label: '中心の頂点', desc: `$${O}$ は回転の中心。回しても、場所は変わらない。`, fig: scene([...doneEls(1), spot('sO2', o, 'b', { r: 7, hot: true })], '中心の頂点は動かないことを示す図') });
  rest.forEach((i, j) =>
    b.step([say(`$${N[i]}$ → $${M[i]}$：${how(p)}`)], {
      ...(j === 0 ? { why: whyEq(p, K) } : {}),
      label: `頂点 ${N[i]} を回す`,
      desc: g ? `「${wayT(sub(ps[i], o))}」が、「${wayT(sub(im[i], o))}」になる。` : `$${O}${N[i]}$ も、同じ長さのまま ${how(p)} 回して $${M[i]}$。`,
      fig: scene([...mark(i, 1), ...turnMark('am', p, K, ps[i], 20, `${p.deg}°`), ...doneEls(j + 2)], `${N[i]} を回した点が ${M[i]}`),
      ...tw(swing(i, j + 1), 1600),
    }),
  );
  b.add([ctr(shapeN(M))], {
    label: '頂点を順に結ぶ',
    goal: '回したあとの図形をかく',
    desc: `頂点を順に結ぶと、$${nm.replace('四角形', '"四角形"')}$ を ${how(p)} 回した図形になる。形も大きさも変わらない。`,
    fig: scene(img(K), `図形を${howP(p)}回した図`),
    ...tw(moving(sh, base, ps, turnBy(o, s), N, M, `図形が、${O} を中心に回る図`, { extra: (t) => idx.map((i) => trail(`tr${i}`, p, K, ps[i], t, 0.7)) }), 2200),
  });
  const list = idx.map((i) => `${O}${N[i]}=${O}${M[i]}`);
  b.add(half ? [ctr(`${O}${n0}=${O}${M[i0]}`), say(`$${n0}, ${O}, ${M[i0]}$ は一直線`)] : [ctr(list.slice(0, 2).join(',"  "')), ctr(`${idx.map((i) => `∠${N[i]}${O}${M[i]}`).join('=')}=${p.deg > 180 ? 360 - p.deg : p.deg}°`)], {
    label: '対応する点を中心と結ぶ',
    goal: half ? '点対称移動のきまりをたしかめる' : '回転移動のきまりをたしかめる',
    desc: half ? `対応する点を結ぶ線分は、どれも中心 $${O}$ を通り、$${O}$ が**真ん中**になる。` : `対応する点は、中心から**同じきょり**。中心と結んでできる角は、**どれも等しい**。${p.deg > 180 ? `（回した $${p.deg}°$ の、反対がわの角は $360°-${p.deg}°=${360 - p.deg}°$）` : ''}`,
    fig: scene([...img(K), ...idx.slice(0, 3).flatMap((i, j) => [link(`l${i}`, o, ps[i], { tick: j + 1, w: 1.8 }), link(`r${i}`, o, im[i], { tick: j + 1, w: 1.8 })])], half ? '対応する点を結ぶ線分が、どれも中心を通る図' : '中心と、対応する点をそれぞれ結んだ図'),
    quiz: half
      ? choose(`$${n0}$ と $${M[i0]}$ を結ぶと、中心 $${O}$ は、どこにある？`, `線分 $${n0}${M[i0]}$ の真ん中`, [
          [`線分 $${n0}${M[i0]}$ の上だが、真ん中ではない`, `$${O}${n0}$ と $${O}${M[i0]}$ の長さをくらべよう`],
          [`線分 $${n0}${M[i0]}$ の上にはない`, '$180°$ は、一直線の角だよ'],
        ])
      : choose(`$∠${n0}${O}${M[i0]}$ と等しい角は、どれ？`, `$∠${N[idx[1]]}${O}${M[idx[1]]}$`, [
          [`$∠${n0}${O}${N[idx[1]]}$`, 'それは、青い図形の2つの頂点がつくる角だよ'],
          angleAt(ps[idx[1]], ps[i0], o) !== p.deg && [`$∠${O}${n0}${N[idx[1]]}$`, `回した角は、中心 $${O}$ の所にできるよ`],
        ]),
  });
  return b.done({
    answer: `$${idx.map((i) => M[i]).join(', ')}$ は、点 $${O}$ を中心に $${idx.map((i) => N[i]).join(', ')}$ を ${how(p)} 回した点${fixed.length ? `（$${O}$ は動かない）` : ''}`,
    check: half ? `図を逆さまにして見ると、もとの図と同じに見える。$${O}$ は、対応する点を結ぶ線分の真ん中にある。` : `$${N[0]}→${N[1]}→${N[2]}$ と回る向きは、もとの図形と同じ。裏返しにはなっていない。`,
    doneGoal: half ? '点対称移動した図がかけた！' : '回転移動した図がかけた！',
  });
}
export function figTurn(p: TurnP): Scene {
  const K = kit(p);
  return K.sh.scene([...orig(K, p.ps), ...cen(p, K)], `方眼の上の図形と、回転の中心 ${p.on}`);
}
const CEN = {
  name: '回転の中心',
  items: [
    { v: 'r', t: '図形の右にある点 O' },
    { v: 'u', t: '図形の下にある点 O' },
    { v: 'a', t: '頂点 A' },
    { v: 'b', t: '頂点 B' },
    { v: 'c', t: '頂点 C' },
    { v: 'm', t: '辺 BC の真ん中の点 M' },
  ],
};
const DIR = { name: '回す向き', items: [{ v: 'cw', t: '時計回り' }, { v: 'ccw', t: '反時計回り' }] };
const DEG = { name: '回す角', ops: '', size: 's' as const };
export function readDeg(v: Vals, i = 0): number {
  const d = rInt(v.f[i] ?? [], '回す角', { min: 0, max: 9999 });
  if (d % 360 === 0) throw new UserError('0° や 360° だけ回すと、もとの場所と同じです。1° から 359° までにしてください');
  if (d > 360) throw new UserError('360° で1回りしてもとにもどるので、回す角は 1° から 359° までにしてください');
  return d;
}
const read = (v: Vals): TurnP => {
  const ps = shapeOf(v.o[0]),
    c = centerOf(ps, rOpt(v, 1, CKS));
  const deg = readDeg(v);
  if (deg < 10 || deg > 350) throw new UserError('回す角が小さすぎて、図が重なってしまいます。10° から 350° までにしてください');
  return { ps, ...c, deg, cw: rOpt(v, 2, ['cw', 'ccw']) === 'cw' };
};
const cell = (p: TurnP): number => {
  try {
    return kit(p).sh.k;
  } catch {
    return 0;
  }
};
export const turn: Sub<TurnP> = {
  kind: {
    k: 'turn',
    name: '回転移動した図',
    group: '1回の移動',
    sub: '90°回す・点対称移動',
    form: '{a}を、{b}を中心に、\n{c}に {0} ° 回転移動する',
    f: [DEG],
    o: [SHAPE_OPT, CEN, DIR],
    ex: [vals('turn', [90], ['s', 'r', 'cw']), vals('turn', [180], ['r', 'r', 'cw']), vals('turn', [90], ['o', 'b', 'ccw']), vals('turn', [180], ['s', 'm', 'cw']), vals('turn', [60], ['r', 'c', 'cw'])],
    note: '180° なら、点対称移動',
  },
  read,
  fig: figTurn,
  text: (p) => `${shapeN(NAMES.slice(0, p.ps.length))}を、点${p.on}を中心に${howP(p)}回転移動`,
  ask: (p) => ({ text: `方眼の上の図形を、#b{点 $${p.on}$} を中心として、**${how(p)}** ${p.deg === 180 ? '回転移動（点対称移動）' : '回転移動'}した図をかこう。` }),
  start: (p) => (p.deg === 180 ? '点対称移動した図をかく' : '回転移動した図をかく'),
  solve: solveTurn,
  make: (t) =>
    until(() => {
      const v = vals('turn', [t.pick([90, 90, 90, 180, 180, 180, 270])], [t.pick(['r', 's', 'o', 'q', 't', 's']), t.pick(['r', 'r', 'u', 'u', 'a', 'b', 'c', 'm']), t.pick(['cw', 'ccw'])]);
      const p = read(v);
      if (v.o[1] === 'm' && p.deg !== 180) return null;
      return cell(p) >= 19 ? v : null;
    }, 300),
};

/* ---- 解き方：何度回したかを読む ---- */

function solveRead(p: TurnP): KitSolution {
  const { ps, o } = p,
    K = kit(p),
    { sh, im, N, M, idx, s } = K,
    b = steps(),
    O = p.on;
  const i0 = idx[0],
    i1 = idx[1],
    n0 = N[i0],
    A = ps[i0];
  /* 大きい角で回したときは、反対向きの小さい角で答えてもよい */
  const small = p.deg > 180 ? 360 - p.deg : p.deg,
    cw = p.deg > 180 ? !p.cw : p.cw,
    half = p.deg === 180;
  const S: TurnP = { ...p, deg: small, cw },
    KS: Kit = { ...K, s: cw ? -small : small };
  const base = [...orig(K, ps), ...img(K), ...cen(p, K)];
  const scene = (els: El[], alt: string): Scene => sh.scene([...base, ...els], alt);
  b.start([], {
    label: '問題の図',
    desc: `#a{青の図形}を、#b{点 $${O}$} を中心に回したものが、#e{赤の図形}。`,
    goal: '対応する点を、中心と結ぶ',
    fig: scene([], `中心 ${O} と、回す前・回したあとの図形`),
  });
  const two = (i: number, o2 = 1): El[] => [seg(`p${i}`, o, ps[i], { pen: 'c', w: 2.6, o: o2 }), seg(`q${i}`, o, im[i], { pen: 'c', w: 2.6, o: o2 })];
  b.add([say(`$${O}$ と $${n0}$、$${O}$ と $${M[i0]}$ を結ぶ`)], {
    label: '対応する点を中心と結ぶ',
    goal: '回した角が見えるように、線を引く',
    desc: `対応する点 $${n0}$ と $${M[i0]}$ を、それぞれ中心 $${O}$ と結ぶ。できた $∠${n0}${O}${M[i0]}$ が、回した角。`,
    fig: scene(two(i0), `中心 ${O} と、対応する点 ${n0}・${M[i0]} を結んだ図`),
    why: whyTurn(S, KS, i0),
    quiz: choose('回した角の大きさは、どの角をはかれば分かる？', `$∠${n0}${O}${M[i0]}$`, [
      [`$∠${n0}${O}${M[i1]}$`, `$${n0}$ が動いた先は、$${M[i1]}$ かな`],
      [`$∠${N[i1]}${n0}${O}$`, `角の頂点（真ん中の文字）は、中心の $${O}$ になるよ`],
      [`$∠${n0}${M[i0]}${O}$`, `角の頂点（真ん中の文字）は、中心の $${O}$ になるよ`],
    ]),
  });
  b.add(half ? [ctr(`∠${n0}${O}${M[i0]}=180°`)] : [ctr(`∠${n0}${O}${M[i0]}=${small}°`)], {
    label: '角の大きさを読む',
    goal: '何度回したかを読む',
    desc: half ? `$${n0}$、$${O}$、$${M[i0]}$ は一直線にならんでいる。だから $180°$。` : small === 90 ? `方眼で見ると、$${O}${n0}$ と $${O}${M[i0]}$ は**垂直**。だから $90°$。` : `分度器ではかると、$${small}°$。`,
    fig: scene([...two(i0), ...turnMark('am', S, KS, A, 20, `${small}°`)], `角 ${n0}${O}${M[i0]} は ${small}°`),
    quiz: choose(`$∠${n0}${O}${M[i0]}$ は、何度？`, `$${small}°$`, [
      half ? ['$90°$', `$${n0}, ${O}, ${M[i0]}$ のならび方を見よう`] : ['$180°$', '$180°$ なら、3つの点が一直線にならぶよ'],
      small === 90 ? ['$45°$', '正方形のますの角と、くらべてみよう'] : small === 60 ? null : ['$60°$', '角の開きぐあいを、もう一度見よう'],
      small !== 120 && !half ? ['$120°$', '$90°$ と、くらべてみよう'] : null,
      half ? ['$360°$', '$360°$ 回すと、もとの場所にもどるよ'] : null,
    ]),
    why: half ? whyHalf(S, KS, i0) : small === 90 && onGrid(sub(A, o)) ? whyGrid(S, KS, i0) : undefined,
  });
  if (!half)
    b.add([say(`回した向き：**${dirT(cw)}**`)], {
      label: '回した向きを見る',
      goal: 'どちら向きに回したかを調べる',
      desc: `#a{$${n0}$} から #e{$${M[i0]}$} へは、${dirT(cw)}に回っている。`,
      fig: scene([...two(i0), trail('tr', S, KS, A, 1), ...turnMark('am', S, KS, A, 20, `${small}°`)], `${n0} から ${M[i0]} への弧をかいた図`),
      ...tw((t) => scene([...two(i0), trail('tr', S, KS, A, Math.max(t, 0.02)), spot('fl', turnBy(o, KS.s)(A, t), 'e'), ...turnMark('am', S, KS, A, 20, `${small}°`)], '点が、弧をえがいて動く図'), 1600),
      why: whyDir(S, KS),
      quiz: choose(`$${n0}$ から $${M[i0]}$ へは、どちら向き？`, dirT(cw), [[dirT(!cw), `青から赤へ、時計のはりだと思って動かしてみよう`]]),
    });
  b.add([ctr(`∠${N[i1]}${O}${M[i1]}=${small}°`)], {
    label: 'ほかの頂点でたしかめる',
    goal: '図形全体が、同じ角だけ回ったかを見る',
    desc: `$${N[i1]}$ と $${M[i1]}$ も、中心と結ぶと $${small}°$。どの頂点も、同じ角だけ回っている。`,
    fig: scene([...two(i0, 0.4), ...two(i1), ...turnMark('am', S, KS, ps[i1], 20)], `${N[i1]} と ${M[i1]} でも、同じ角になっている図`),
    ...tw(moving(sh, [...base, ...two(i1)], ps, turnBy(o, KS.s), N, M, `図形が、${O} を中心に回る図`, { id: 'mv' }), 2200),
    quiz: choose(`$∠${N[i1]}${O}${M[i1]}$ は、何度？`, `$${small}°$`, [
      [`$${small}°$ より大きい`, '回る角は、どの頂点も同じだよ'],
      [`$${small}°$ より小さい`, '回る角は、どの頂点も同じだよ'],
    ]),
  });
  void s;
  return b.done({
    answer: half ? `点 $${O}$ を中心に、**$180°$** 回転移動した（点対称移動）` : `点 $${O}$ を中心に、**${dirT(cw)}に $${small}°$** 回転移動した`,
    check: half ? '時計回りに見ても、反時計回りに見ても、同じ $180°$ になる。' : `反対の向きに見れば、${dirT(!cw)}に $360°-${small}°=${360 - small}°$ 回したのと同じ。`,
    doneGoal: '回した向きと角が分かった！',
  });
}
export const turnv: Sub<TurnP> = {
  kind: {
    k: 'turnv',
    name: '何度回した？',
    group: '1回の移動',
    sub: '回した向きと角を読む',
    form: '{a}を、{b}を中心に、{c}に {0} °\n回した図から、向きと角を読みとる',
    f: [DEG],
    o: [SHAPE_OPT, CEN, DIR],
    ex: [vals('turnv', [90], ['s', 'u', 'ccw']), vals('turnv', [180], ['r', 'r', 'cw']), vals('turnv', [90], ['o', 'c', 'cw'])],
  },
  read,
  fig: (p) => {
    const K = kit(p);
    return K.sh.scene([...orig(K, p.ps), ...img(K), ...cen(p, K)], `中心 ${p.on} と、回す前・回したあとの図形`);
  },
  text: (p) => `点${p.on}を中心に、どちら向きに何度回したか`,
  ask: (p) => ({ text: `#e{赤の図形}は、#a{青の図形}を、#b{点 $${p.on}$} を中心に**回転移動**したもの。どちら向きに、何度回した？` }),
  start: () => '回した向きと角を読む',
  solve: solveRead,
  make: (t) =>
    until(() => {
      const v = vals('turnv', [t.pick([90, 90, 90, 180])], [t.pick(['r', 's', 'o', 'q', 't', 's']), t.pick(['r', 'u', 'a', 'b', 'c', 'r', 'u']), t.pick(['cw', 'ccw'])]);
      return cell(read(v)) >= 19 ? v : null;
    }, 300),
};
