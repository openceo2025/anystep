/* 平行移動：かく（slide）と、どれだけ動いたかを読む（slidev）。 */
import { UserError } from '../../core/step.ts';
import { bounds, centroid, cross, dist, sub, type P2 } from '../../figure/geom.ts';
import { seg, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { NAMES, SHAPES, SHAPE_OPT, Sheet, add2, edges, link, moving, pickPoint, pr, shape, shapeN, shapeOf, slideBy, spot, tw, wayP, wayT, type Nm, type Seg2, type Sub } from './base.ts';

export interface SlideP {
  ps: P2[];
  v: P2;
  arrow: boolean;
}

/* ---- 図のしたく ---- */

/** 矢印 PQ の置き場所。図形や、点の動く道にかぶらず、方眼があまり大きくならない所をさがす */
function arrowAt(ps: readonly P2[], im: readonly P2[], v: P2): Seg2 {
  const segs = [...edges(ps), ...edges(im), ...ps.map((p, i) => [p, im[i]] as const)];
  const pts = segs.flatMap(([a, b]) => Array.from({ length: 9 }, (_, i): P2 => [a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8]));
  const all = [...ps, ...im],
    b = bounds(all);
  let best: { s: number; p: P2 } = { s: 1e9, p: [b.x0, b.y1 + 2] };
  for (let x = b.x0 - 7; x <= b.x1 + 7; x++)
    for (let y = b.y0 - 7; y <= b.y1 + 7; y++) {
      const q = add2([x, y], v);
      /* 矢印と、たて・よこの点線がつくる三角形のまわりを見る */
      const mine = [0, 0.25, 0.5, 0.75, 1].flatMap((t): P2[] => [[x + v[0] * t, y + v[1] * t], [x + v[0] * t, y], [q[0], y + v[1] * t]]);
      if (mine.some((m) => pts.some((c) => dist(m, c) < 1.45))) continue;
      const g = bounds([...all, [x, y], q]);
      const w = Math.max(13, g.x1 - g.x0),
        h = Math.max(6, g.y1 - g.y0);
      const s = Math.max(w / 1.55, h) * 10 + Math.abs(x - b.x0) * 0.1 + Math.abs(y - b.y1) * 0.1;
      if (s < best.s) best = { s, p: [x, y] };
    }
  return [best.p, add2(best.p, v)];
}
/** たて・よこに分けた道（右へ → 上へ）。長さの数もつける */
function stairs(id: string, a: P2, v: P2, sh: Sheet, away: P2, o: { num?: boolean } = {}): El[] {
  const c: P2 = [a[0] + v[0], a[1]],
    b = add2(a, v),
    out: El[] = [];
  const num = o.num !== false;
  const sx = v[1] > 0 ? 1 : v[1] < 0 ? -1 : away[1] > a[1] ? 1 : -1,
    sy = v[0] >= 0 ? 1 : -1;
  if (v[0]) {
    out.push(seg(`${id}x`, a, c, { pen: 'c', w: 2.4, ends: v[1] ? undefined : '>' }));
    if (num) out.push(sh.tag(`${id}xn`, [(a[0] + c[0]) / 2, a[1]], `${Math.abs(v[0])}`, [[0, 11 * sx], [14, 11 * sx], [-14, 11 * sx], [0, -11 * sx], [26, 11 * sx], [-26, 11 * sx], [20, -11 * sx], [-20, -11 * sx]]));
  }
  if (v[1]) {
    out.push(seg(`${id}y`, c, b, { pen: 'c', w: 2.4, ends: '>' }));
    if (num) out.push(sh.tag(`${id}yn`, [c[0], (c[1] + b[1]) / 2], `${Math.abs(v[1])}`, [[11 * sy, 0], [-11 * sy, 0], [11 * sy, 9], [11 * sy, -9], [22 * sy, 0], [-11 * sy, 13], [-11 * sy, -13], [-22 * sy, 0], [28 * sy, 8], [28 * sy, -8]]));
  }
  return out;
}

interface Kit {
  sh: Sheet;
  im: P2[];
  N: string[];
  M: string[];
  segs: Seg2[];
  arr: Seg2 | null;
}
function kit(p: { ps: P2[]; v: P2; arrow: boolean }): Kit {
  const { ps, v } = p,
    im = ps.map((q) => add2(q, v)),
    N = NAMES.slice(0, ps.length),
    M = N.map((n) => pr(n));
  const arr = p.arrow ? arrowAt(ps, im, v) : null;
  const sh = new Sheet([...ps, ...im, ...(arr ?? [])]);
  const segs: Seg2[] = [...edges(ps), ...edges(im), ...ps.map((q, i) => [q, im[i]] as const)];
  const g = centroid(ps),
    gi = centroid(im);
  sh.place(
    [
      ...ps.map((q, i): Nm => ({ id: N[i], p: q, v: N[i], from: g })),
      ...im.map((q, i): Nm => ({ id: M[i], p: q, v: M[i], from: gi })),
      ...(arr
        ? [
            { id: 'P', p: arr[0], v: 'P', from: arr[1] },
            { id: 'Q', p: arr[1], v: 'Q', from: arr[0] },
          ]
        : []),
    ],
    [...segs, ...ps.flatMap((q, i): Seg2[] => [[q, [im[i][0], q[1]]], [[im[i][0], q[1]], im[i]]]), ...(arr ? [arr, [arr[0], [arr[1][0], arr[0][1]]] as const, [arr[1], [arr[1][0], arr[0][1]]] as const] : [])],
  );
  return { sh, im, N, M, segs, arr };
}
const arrEls = (K: Kit, hot = false): El[] => (K.arr ? [seg('arr', K.arr[0], K.arr[1], { pen: 'b', w: 2.6, ends: '>', hot }), K.sh.lab('P', { pen: 'b' }), K.sh.lab('Q', { pen: 'b' })] : []);
const orig = (K: Kit, ps: P2[], o: { o?: number } = {}): El[] => [shape('org', ps, 'a', o), ...K.sh.labs(K.N, { pen: 'a', ...o })];
const img = (K: Kit): El[] => [shape('img', K.im, 'e'), ...K.sh.labs(K.M, { pen: 'e' })];
/** 対応する点を結ぶ線分のうち、1つの直線の上に重なるものがあるか */
const onOne = (ps: readonly P2[], v: P2): boolean => ps.some((a, i) => ps.some((b, j) => j > i && Math.abs(cross(sub(b, a), v)) < 1e-9));

/* ---- なぜ？ ---- */

function whyPar(K: Kit, ps: P2[], v: P2): Why {
  const base = (els: El[], alt: string): Scene => K.sh.scene([...orig(K, ps, { o: 0.45 }), ...els], alt);
  const fr = [0, 0.35, 0.7, 1].map((t) =>
    base([...ps.map((q, i) => seg(`w${i}`, q, slideBy(v)(q, Math.max(t, 0.001)), { pen: 'c', w: 2.2, ends: t ? '>' : undefined })), shape('w', ps.map((q) => slideBy(v)(q, t)), 'e')], '図形がまっすぐずれて、どの頂点からも、同じ向き・同じ長さの線がのびていく図'),
  );
  return why(
    '結んだ線分が、どれも平行で等しいのは、なぜ？',
    'どの点も、**同じ向きに、同じ長さ**だけ動くから。1つでもちがう動き方をすると、形がくずれる。',
    [{ play: fr, note: `どの頂点からも、「${wayT(v)}」の線がのびる` }, { text: '同じ向きの線分は**平行**。動いた長さも同じだから、**長さも等しい**。' }],
    onOne(ps, v) ? '動く向きと同じ向きの辺があるときは、線分どうしが、1つの直線の上に重なる。' : '1つの頂点だけ動かして、のこりを目分量でかくと、形が変わってしまう。どの頂点も、ますを数えよう。',
  );
}
function whyArrow(K: Kit, v: P2): Why {
  const [P, Q] = K.arr!;
  const base = (els: El[]): Scene => K.sh.scene([...arrEls(K), ...els], '矢印を、よこの動きと、たての動きに分けた図');
  return why(
    '矢印を、たてとよこに分けていいの？',
    'ななめの動きは、**よこに動いてから、たてに動く**のと、着く所が同じ。',
    [
      { play: [base([]), base([seg('h1', P, [Q[0], P[1]], { pen: 'c', w: 2.6 })]), base([seg('h1', P, [Q[0], P[1]], { pen: 'c', w: 2.6 }), seg('h2', [Q[0], P[1]], Q, { pen: 'c', w: 2.6, ends: '>' })])], note: 'P から、よこ → たて と進んでも、Q に着く' },
      { text: `だから、「矢印の分だけ動く」は、「${wayT(v)} 動く」と言いかえられる。これなら、方眼のますで数えられる。` },
    ],
    '数えるのは「ます」の数。点の数を数えると、1つ多くなってしまう。',
  );
}
const whyAll = (K: Kit, ps: P2[], v: P2): Why => {
  const bad = ps.map((q, i) => (i === 0 ? add2(q, v) : i === 1 ? add2(q, [v[0] - Math.sign(v[0] || 1), v[1]]) : add2(q, v)));
  return why(
    'なぜ、どの頂点も同じだけ動かすの？',
    '平行移動は、図形を**そのままの形で**ずらす移動。1つでも動き方がちがうと、形が変わる。',
    [
      { fig: K.sh.scene([...orig(K, ps, { o: 0.5 }), shape('bad', bad, 'g', { dash: true }), shape('ok', K.im, 'e')], '正しくずらした図形と、点 B だけ1ます少なく動かして形がくずれた図形'), note: '灰色の点線は、$B$ だけ 1 ます少なく動かしたもの。形がくずれている' },
      { text: '頂点の行き先が決まれば、それを順に線で結ぶだけで、動かした図形がかける。' },
    ],
  );
};

/* ---- 解き方：かく ---- */

export function solveSlide(p: SlideP): KitSolution {
  const { ps, v } = p,
    K = kit(p),
    { sh, im, N, M } = K;
  const T = wayT(v),
    name = shapeN(N);
  const b = steps();
  const pick = pickPoint(
    sh,
    `頂点 $A$ は、図のどの点に動く？`,
    im[0],
    [
      [[ps[0][0] - v[0], ps[0][1] - v[1]], '向きが反対だよ。右と左、上と下を、もう一度見よう'],
      [v[0] && v[1] && Math.abs(v[0]) !== Math.abs(v[1]) ? [ps[0][0] + Math.sign(v[0]) * Math.abs(v[1]), ps[0][1] + Math.sign(v[1]) * Math.abs(v[0])] : null, 'よことたての数が、入れかわっているよ'],
      [v[1] ? [im[0][0], ps[0][1] - v[1]] : [ps[0][0], ps[0][1] - v[0]], '上と下の向きを、たしかめよう'],
      [v[0] ? [ps[0][0] - v[0], im[0][1]] : [ps[0][0] - v[1], ps[0][1]], '右と左の向きを、たしかめよう'],
      [add2(im[0], [2 * Math.sign(v[0] || 1), 0]), 'ますの数を、もう一度数えよう。$A$ のとなりの線が「1」だよ'],
      [add2(im[0], [0, 2]), 'ますの数を、もう一度数えよう'],
      [add2(im[0], [0, -2]), 'ますの数を、もう一度数えよう'],
    ],
    ps,
    K.segs.slice(0, ps.length),
    M,
    '1つの頂点の行き先が分かったね',
  );
  const f0 = (extra: El[], alt = ''): Scene => sh.scene([...orig(K, ps), ...arrEls(K), ...extra], `方眼の上の${name.replace('△', '三角形')}${p.arrow ? '。矢印 PQ がある' : ''}${alt}`);
  b.start([], {
    label: '問題の図',
    desc: `図形を、**向きを変えずに、まっすぐずらす**移動を **平行移動** という。${p.arrow ? '矢印 $PQ$ の向きに、その長さだけずらそう' : '頂点 $A$ は、図の小さい丸の、どこへ動くかな'}`,
    goal: '頂点が、それぞれどこへ動くかを調べる',
    fig: p.arrow ? f0([]) : f0(pick.els(sh)),
  });
  if (p.arrow && K.arr) {
    const [P] = K.arr;
    b.add([say(`矢印：${T}`)], {
      label: '矢印を、ますで読む',
      goal: '矢印の動きを、よこ と たて に分ける',
      desc: `矢印 $PQ$ は、$P$ から $Q$ まで、${T}。`,
      why: whyArrow(K, v),
      fig: f0([...stairs('pq', P, v, sh, [P[0], P[1] + 1]), ...pick.els(sh)]),
      quiz: choose('矢印 $PQ$ は、どれだけ動くことを表している？', T, [
        !!(v[0] && v[1]) && Math.abs(v[0]) !== Math.abs(v[1]) && [wayT([Math.sign(v[0]) * Math.abs(v[1]), Math.sign(v[1]) * Math.abs(v[0])]), 'よこの数と、たての数を、もう一度見よう'],
        [wayT([-v[0], -v[1]]), '矢印の先（とがったほう）が、着く所だよ'],
        [wayT([v[0] ? v[0] + Math.sign(v[0]) : 0, v[1] ? v[1] + Math.sign(v[1]) : 0]), '点の数ではなく、ますの数を数えよう'],
      ]),
    });
  }
  const done = (i: number): El[] => [...im.slice(0, i).map((q, j) => spot(`s${M[j]}`, q, 'e')), ...sh.labs(M.slice(0, i), { pen: 'e' })];
  b.add([say(`$A$ → $A′$：${T}`)], {
    label: '頂点 A を動かす',
    goal: '頂点 A の行き先を見つける',
    desc: `$A$ から、${T} 進んだ点が $A′$。この点を、$A$ に **対応する点** という。`,
    fig: f0([...stairs('go', ps[0], v, sh, centroid(ps)), ...done(1)], '。A から進んだ所に A′'),
    why: whyAll(K, ps, v),
    quiz: pick.quiz,
  });
  const rest = N.slice(1);
  b.group({
    label: 'のこりの頂点も動かす',
    goal: 'ほかの頂点の行き先を見つける',
    desc: `${rest.map((n) => `$${n}$`).join('・')} も、$A$ とまったく同じだけ動かす。`,
    quiz: choose(`のこりの頂点 $${rest.join(', ')}$ は、どう動かす？`, `どれも ${T}`, [
      ['動かさずに、$A′$ と結ぶ', '$A$ だけ動かすと、形が変わってしまうよ'],
      [`どれも ${wayT([-v[0], -v[1]])}`, '$A$ と反対の向きに動かすと、形がくずれるよ'],
      [`$A′$ から見て ${T}`, '出発するのは、それぞれの頂点からだよ'],
    ]),
  });
  rest.forEach((n, j) => {
    b.step([say(`$${n}$ → $${pr(n)}$：${T}`)], {
      label: `頂点 ${n} を動かす`,
      desc: `$${n}$ からも、${T} 進んで $${pr(n)}$。`,
      fig: f0([...stairs('go', ps[j + 1], v, sh, centroid(ps)), ...done(j + 2)], `。${n} から進んだ所に ${pr(n)}`),
    });
  });
  const base = [...orig(K, ps), ...arrEls(K)];
  b.add([ctr(shapeN(M))], {
    label: '頂点を順に結ぶ',
    goal: '動かしたあとの図形をかく',
    desc: `$${M.join(', ')}$ を順に結ぶと、${name} をそのままずらした図形になる。`.replace(name, `$${name}$`.replace('四角形', '"四角形"')),
    fig: sh.scene([...base, ...img(K)], '動かしたあとの図形が、もとの図形と同じ向き・同じ形でならんでいる図'),
    ...tw(moving(sh, base, ps, slideBy(v), N, M, '図形が、まっすぐずれていく図')),
  });
  const line1 = onOne(ps, v);
  const pair = N.map((n) => `${n}${pr(n)}`);
  b.add([ctr(pair.join('//')), ctr(pair.join('='))], {
    label: '対応する点を結ぶ',
    goal: '平行移動のきまりをたしかめる',
    desc: `対応する点を結ぶ線分は、どれも**平行**で、**長さが等しい**。${line1 ? '（1つの直線の上に、重なるものもある）' : ''}`,
    fig: sh.scene([...orig(K, ps), ...img(K), ...ps.map((q, i) => link(`l${N[i]}`, q, im[i], { tick: 1, w: 2.2 }))], '対応する点を結ぶ3本の線分が、平行で同じ長さになっている図'),
    why: whyPar(K, ps, v),
    quiz: choose(`$${pair.join('$、$')}$ には、どんな関係がある？`, '平行で、長さが等しい', [
      ['長さは等しいが、平行ではない', 'どの点も、同じ向きに動いたよ'],
      ['平行だが、長さはちがう', 'どの点も、同じますの数だけ動いたよ'],
      ['1つの点で交わる', '線分を、頭の中でのばしてみよう。交わるかな'],
    ]),
  });
  return b.done({
    answer: `$${N.map((n) => pr(n)).join(', ')}$ は、それぞれ $${N.join(', ')}$ から ${T} の点`,
    check: `${ps.length === 3 ? '三角形' : '四角形'}の向きが、もとの図形と同じ。辺 $AB$ と $A′B′$ も、平行で長さが等しい。`,
    doneGoal: '平行移動した図がかけた！',
  });
}
export function figSlide(p: SlideP): Scene {
  const K = kit(p);
  return K.sh.scene([...orig(K, p.ps), ...arrEls(K)], `方眼の上の図形。${wayP(p.v)} 平行移動する`);
}

const LR = { name: '左右', items: [{ v: 'r', t: '右' }, { v: 'l', t: '左' }] };
const UD = { name: '上下', items: [{ v: 'u', t: '上' }, { v: 'd', t: '下' }] };
export function rVec(v: Vals, i: number, oi: number): P2 {
  const x = rInt(v.f[i] ?? [], '左右のますの数', { min: -9, max: 9 }),
    y = rInt(v.f[i + 1] ?? [], '上下のますの数', { min: -9, max: 9 });
  if (!x && !y) throw new UserError('0ますと 0ますでは、図形が動きません。どちらかを、1以上の数にしてください');
  return [x * (rOpt(v, oi, ['r', 'l']) === 'r' ? 1 : -1) + 0, y * (rOpt(v, oi + 1, ['u', 'd']) === 'u' ? 1 : -1) + 0];
}
export const vecVals = (v: P2): { f: number[]; o: string[] } => ({ f: [Math.abs(v[0]), Math.abs(v[1])], o: [v[0] < 0 ? 'l' : 'r', v[1] < 0 ? 'd' : 'u'] });
const FN = [
  { name: '左右のますの数', ops: '-', size: 's' as const },
  { name: '上下のますの数', ops: '-', size: 's' as const },
];
/** 平行移動しても、もとの図形とあまり重ならない動き */
export const apart = (ps: readonly P2[], v: P2): boolean => {
  const b = bounds(ps);
  return Math.abs(v[0]) > b.x1 - b.x0 || Math.abs(v[1]) > b.y1 - b.y0;
};
const cellOf = (p: SlideP): number => {
  try {
    return kit(p).sh.k;
  } catch {
    return 0;
  }
};

export const slide: Sub<SlideP> = {
  kind: {
    k: 'slide',
    name: '平行移動した図',
    group: '1回の移動',
    sub: '右へ4、上へ2 ずらす',
    form: '{a}を、{b}へ {0} ます、{c}へ {1} ます\n平行移動する（{d}）',
    f: FN,
    o: [SHAPE_OPT, LR, UD, { name: '問題の出し方', items: [{ v: 'w', t: 'ことばで出す' }, { v: 'a', t: '矢印で出す' }] }],
    ex: [vals('slide', [4, 2], ['r', 'r', 'u', 'w']), vals('slide', [5, 1], ['s', 'r', 'd', 'a']), vals('slide', [6, 2], ['q', 'l', 'd', 'w']), vals('slide', [5, 0], ['t', 'r', 'u', 'a'])],
  },
  read: (v) => ({ ps: shapeOf(v.o[0]), v: rVec(v, 0, 1), arrow: rOpt(v, 3, ['w', 'a']) === 'a' }),
  fig: figSlide,
  text: (p) => `${shapeN(NAMES.slice(0, p.ps.length))}を ${wayP(p.v)} 平行移動`,
  ask: (p) => ({
    text: p.arrow
      ? `方眼の上の図形を、**矢印 $PQ$ の向きに、その長さだけ**平行移動した図をかこう。`
      : `方眼の上の図形を、**${wayT(p.v)}** 平行移動した図をかこう。`,
  }),
  start: () => '平行移動した図をかく',
  solve: solveSlide,
  make: (t) => {
    const k = t.pick(['r', 's', 'o', 'q', 't', 's', 'r']),
      arrow = t.chance(0.55);
    const v = until(() => {
      const v: P2 = [t.nz(-7, 7), t.ri(-4, 4)];
      if (!v[1] && t.chance(0.7)) return null;
      return apart(SHAPES[k].ps, v) && !onOne(SHAPES[k].ps, v) && cellOf({ ps: SHAPES[k].ps, v, arrow }) >= 19 ? v : null;
    }, 400);
    const x = vecVals(v);
    return vals('slide', x.f, [k, ...x.o, arrow ? 'a' : 'w']);
  },
};

/* ---- 解き方：どれだけ動いたかを読む ---- */

export interface SlideV {
  ps: P2[];
  v: P2;
}
function solveRead(p: SlideV): KitSolution {
  const { ps, v } = p,
    K = kit({ ...p, arrow: false }),
    { sh, im, N, M } = K;
  const T = wayT(v),
    b = steps(),
    B = bounds(ps),
    bi = bounds(im);
  /* 動かしたあとの頂点の記号は、左上から順に ア・イ・ウ（A に対応するのがアとは、かぎらない） */
  const ord = im.map((q, i) => ({ q, i })).sort((a, c) => a.q[0] - c.q[0] || c.q[1] - a.q[1]);
  const kn = im.map((_, i) => ['ア', 'イ', 'ウ', 'エ'][ord.findIndex((x) => x.i === i)]);
  const kids = im.map((q, i): Nm => ({ id: `k${i}`, p: q, v: kn[i], from: centroid(im) }));
  sh.place(kids, K.segs, { free: M, size: 14 });
  const s0 = sh.scene([...orig(K, ps), shape('img', im, 'e'), ...kids.map((x) => sh.lab(x.id, { pen: 'e' }))], '方眼の上に、同じ形・同じ向きの図形が2つある図');
  b.start([], {
    label: '問題の図',
    desc: '#a{青の図形}を平行移動したものが、#e{赤の図形}。向きは変わっていないね。',
    goal: '頂点が、どこへ動いたかを調べる',
    fig: s0,
  });
  const g2 = (extra: El[]): Scene => sh.scene([...orig(K, ps), ...img(K), ...extra], '2つの図形の、対応する頂点に名前をつけた図');
  b.add([say(N.map((n, i) => `$${n}$ → ${kn[i]}`).join('、'))], {
    label: '対応する点をさがす',
    goal: 'A が動いた先の点を見つける',
    desc: `向きが変わらないから、図形の同じ場所にある点が、対応する点。$A$ に対応する ${kn[0]} を $A′$ とする。`,
    fig: g2([]),
    quiz: choose(`$A$ に対応する点は、どれ？`, `点 ${kn[0]}`, im.slice(1).map((_, i) => [`点 ${kn[i + 1]}`, `その点は、$${N[i + 1]}$ と同じ場所にある点だよ`] as [string, string])),
    why: why('対応する点は、どう見分けるの？', '**平行移動では、向きが変わらない**。だから、図形の「上の点は上の点」「左の点は左の点」に動く。', [
      { play: [0, 0.5, 1].map((t) => sh.scene([...orig(K, ps, { o: 0.4 }), shape('w', ps.map((q) => slideBy(v)(q, t)), 'e'), spot('wa', slideBy(v)(ps[0], t), 'e', { hot: true })], '図形がずれて、頂点 A がどこへ着くかを示す図')), note: '点 $A$ の行き先を、目で追ってみよう' },
      { text: `対応する点が分かれば、あとは、**その2つの点だけ**を見て、ますを数えればよい。` },
    ]),
  });
  /* よくあるまちがい：図形と図形の「すきま」を数えてしまう */
  const gapX = v[0] > 0 ? bi.x0 - B.x1 : B.x0 - bi.x1,
    gapY = v[1] > 0 ? bi.y0 - B.y1 : B.y0 - bi.y1;
  const gap: P2 = [v[0] ? Math.sign(v[0]) * Math.max(0, gapX) : 0, gapY > 0 ? Math.sign(v[1]) * gapY : v[1]];
  b.group({
    label: '対応する点まで数える',
    goal: 'A が、何ます動いたかを数える',
    desc: `$A$ から $A′$ まで、${T} 動いている。`,
    quiz: choose('$A$ から $A′$ まで、どれだけ動いた？', T, [
      v[0] !== gap[0] && (gap[0] || gap[1]) ? [wayT(gap), '図形と図形のすきまではなく、$A$ から $A′$ までを数えよう'] : null,
      !!(v[0] && v[1]) && Math.abs(v[0]) !== Math.abs(v[1]) && [wayT([Math.sign(v[0]) * Math.abs(v[1]), Math.sign(v[1]) * Math.abs(v[0])]), 'よことたての数を、もう一度たしかめよう'],
      [wayT([-v[0], -v[1]]), 'それは、赤の図形から青の図形へもどる動きだよ'],
      [wayT([v[0] ? v[0] + Math.sign(v[0]) : 0, v[1] ? v[1] + Math.sign(v[1]) : 0]), '点ではなく、ますの数を数えよう'],
    ]),
  });
  if (v[0]) b.step([say(`よこ：${wayT([v[0], 0], 'c')}`)], { label: 'よこの動きを数える', desc: `まず、よこ。$A$ から ${wayT([v[0], 0])}。`, fig: g2(stairs('go', ps[0], [v[0], 0], sh, centroid(ps))) });
  if (v[1])
    b.step([say(`${v[0] ? `よこ：${wayT([v[0], 0], 'c')}\n` : ''}たて：${wayT([0, v[1]], 'c')}`)], {
      label: 'たての動きを数える',
      desc: `${v[0] ? 'つぎに、たて。そこから' : '$A$ から'} ${wayT([0, v[1]])}で、$A′$ に着く。`,
      fig: g2(stairs('go', ps[0], v, sh, centroid(ps))),
      why: why('すきまのますを数えては、だめなの？', '動いた長さは、**同じ点どうし**でくらべる。すきまは、図形の大きさの分だけ短くなってしまう。', [
        { fig: g2(stairs('go', ps[0], v, sh, centroid(ps))), note: '$A$ から $A′$ までが、動いた分' },
        { text: `青の図形をずらすとき、どの点も同じだけ動く。だから、対応する点を1組えらんで数えればよい。` },
      ]),
    });
  const base = orig(K, ps);
  b.add([say(`$B$ → $B′$：${T}`)], {
    label: 'ほかの頂点でたしかめる',
    goal: 'B も同じだけ動いているかをたしかめる',
    desc: `$B$ から $B′$ も、${T}。どの頂点も、同じだけ動いている。`,
    fig: g2([...stairs('go', ps[1], v, sh, centroid(ps)), ...ps.map((q, i) => link(`l${N[i]}`, q, im[i], { o: 0.55, dash: true, w: 1.5 }))]),
    ...tw(moving(sh, base, ps, slideBy(v), N, M, '青の図形が、赤の図形の場所まで、まっすぐずれていく図')),
    why: whyPar(K, ps, v),
    quiz: choose('$B$ から $B′$ までは、どれだけ動いている？', `$A$ と同じで、${T}`, [
      ['$A$ とは、ちがう分だけ動いている', '図の $B$ と $B′$ の間も、数えてみよう'],
      ['数えなければ、分からない', '平行移動では、どの点も同じように動くよ'],
    ]),
  });
  return b.done({
    answer: `**${T}** の平行移動`,
    check: `$C$ からも ${T} 進むと、ちょうど $C′$ に着く。`,
    doneGoal: '動いた向きと長さが分かった！',
  });
}

export const slidev: Sub<SlideV> = {
  kind: {
    k: 'slidev',
    name: 'どれだけずれた？',
    group: '1回の移動',
    sub: '2つの図形から、動きを読む',
    form: '{a}が、{b}へ {0} ます、{c}へ {1} ます\n動いた図から、動きを読みとる',
    f: FN,
    o: [SHAPE_OPT, LR, UD],
    ex: [vals('slidev', [5, 2], ['s', 'r', 'd']), vals('slidev', [6, 1], ['o', 'r', 'u']), vals('slidev', [4, 3], ['r', 'l', 'u'])],
  },
  read: (v) => ({ ps: shapeOf(v.o[0]), v: rVec(v, 0, 1) }),
  fig: (p) => {
    const K = kit({ ...p, arrow: false });
    return K.sh.scene([...orig(K, p.ps), shape('img', K.im, 'e')], '方眼の上に、同じ形・同じ向きの図形が2つある図');
  },
  text: (p) => `平行移動の向きと長さを読む（${wayP(p.v)}）`.replace(/（.*/, ''),
  ask: () => ({ text: '#e{赤の図形}は、#a{青の図形}を**平行移動**したもの。どの向きに、どれだけ動かした？' }),
  start: () => 'どの向きに、どれだけ動いたかを読む',
  solve: solveRead,
  make: (t) => {
    const k = t.pick(['r', 's', 'o', 'q', 't']);
    const v = until(() => {
      const v: P2 = [t.nz(-7, 7), t.nz(-3, 3)];
      return apart(SHAPES[k].ps, v) && !onOne(SHAPES[k].ps, v) && cellOf({ ps: SHAPES[k].ps, v, arrow: false }) >= 21 ? v : null;
    }, 400);
    const x = vecVals(v);
    return vals('slidev', x.f, [k, ...x.o]);
  },
};
