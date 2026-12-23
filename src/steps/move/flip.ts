/* 対称移動：かく（flip）と、対称の軸をみつける（axis）。 */
import { rInt, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { bounds, centroid, dist, foot, reflect, sub, type P2 } from '../../figure/geom.ts';
import { seg, type El, type Scene } from '../../figure/scene.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { NAMES, SHAPE_OPT, Sheet, clean, edges, foldOver, link, moving, n1, pickPoint, pr, same, shape, shapeN, shapeOf, spot, square, tw, type Nm, type Seg2, type Sub } from './base.ts';

/** 軸の置き方：右・左にたて、上・下によこ、ななめ（右上がり・右下がり） */
export type AxK = 'r' | 'l' | 't' | 'b' | 'd' | 'u';
const AXK: readonly AxK[] = ['r', 'l', 't', 'b', 'd', 'u'];
export interface FlipP {
  ps: P2[];
  /** 軸の上の点と、軸の向き */
  a: P2;
  d: P2;
  ax: AxK;
}
export const axT: Record<AxK, string> = { r: '右にある、たての直線', l: '左にある、たての直線', t: '上にある、よこの直線', b: '下にある、よこの直線', d: '右上がりのななめの直線', u: '右下がりのななめの直線' };
/** 図形から gap ますはなれた軸 */
export function axisOf(ps: readonly P2[], ax: AxK, gap: number): { a: P2; d: P2 } {
  const b = bounds(ps);
  if (ax === 'r') return { a: [b.x1 + gap, 0], d: [0, 1] };
  if (ax === 'l') return { a: [b.x0 - gap, 0], d: [0, 1] };
  if (ax === 't') return { a: [0, b.y1 + gap], d: [1, 0] };
  if (ax === 'b') return { a: [0, b.y0 - gap], d: [1, 0] };
  /* ななめ：図形は軸の左上（右下がりなら左下）にくる */
  if (ax === 'd') return { a: [0, Math.min(...ps.map((p) => p[1] - p[0])) - gap], d: [1, 1] };
  return { a: [0, Math.max(...ps.map((p) => p[0] + p[1])) + gap], d: [1, -1] };
}

interface Kit {
  sh: Sheet;
  im: P2[];
  N: string[];
  M: string[];
  /** 各頂点から軸へ下ろした垂線の足 */
  f: P2[];
  ax: Seg2;
  segs: Seg2[];
}
function kit(p: FlipP): Kit {
  const { ps, a, d } = p,
    e: P2 = [a[0] + d[0], a[1] + d[1]];
  const im = ps.map((q) => clean(reflect(q, a, e))),
    f = ps.map((q) => clean(foot(q, a, e)));
  const N = NAMES.slice(0, ps.length),
    M = N.map((n) => pr(n));
  const sh = new Sheet([...ps, ...im, ...f]);
  const ax = sh.line(a, d);
  const segs: Seg2[] = [...edges(ps), ...edges(im), ax, ...ps.map((q, i) => [q, im[i]] as const)];
  const g = centroid(ps),
    gi = centroid(im);
  sh.place(
    [
      ...ps.map((q, i): Nm => ({ id: N[i], p: q, v: N[i], from: g })),
      ...im.flatMap((q, i): Nm[] => (same(q, ps[i]) ? [] : [{ id: M[i], p: q, v: M[i], from: gi }])),
      { id: 'ell', p: ax[1][1] > ax[0][1] + 0.1 ? ax[1] : ax[0], v: 'ℓ', from: ax[1][1] > ax[0][1] + 0.1 ? ax[0] : ax[1] },
    ],
    segs,
  );
  /* 軸の上の頂点は、動かない。名前も、もとの場所のまま */
  im.forEach((q, i) => same(q, ps[i]) && (M[i] = N[i]));
  return { sh, im, N, M, f, ax, segs };
}
const axEls = (K: Kit, o: { hot?: boolean } = {}): El[] => [seg('ax', K.ax[0], K.ax[1], { pen: 'b', w: 2.6, ...o }), K.sh.lab('ell', { pen: 'b' })];
const orig = (K: Kit, ps: P2[], o: { o?: number } = {}): El[] => [shape('org', ps, 'a', o), ...K.sh.labs(K.N, { pen: 'a', ...o })];
const img = (K: Kit): El[] => [shape('img', K.im, 'e'), ...K.sh.labs(K.M.filter((m, i) => m !== K.N[i]), { pen: 'e' })];
/** 点と、垂線の足との間のますの数（ななめの軸では、ますの対角線で数える） */
const cells = (p: P2, f: P2): number => Math.max(Math.abs(p[0] - f[0]), Math.abs(p[1] - f[1]));
const diag = (p: FlipP): boolean => p.ax === 'd' || p.ax === 'u';
const cnt = (p: FlipP, q: P2, f: P2, pen = true): string => {
  const c = n1(cells(q, f)),
    v = pen ? `#c{$${c}$ます}` : `$${c}$ます`;
  return diag(p) ? `ななめに ${v}` : v;
};
/** 長さの数の札 */
const lenTag = (sh: Sheet, id: string, a: P2, b: P2, v: string): El => {
  const d = sub(b, a),
    l = Math.hypot(d[0], d[1]) || 1,
    n: P2 = [d[1] / l, d[0] / l];
  /* 線に垂直な向きに、少しずらす。短い線のときは、もっとはなす */
  const out = (k: number, s = 0): P2 => [n[0] * k + (d[0] / l) * s, n[1] * k - (d[1] / l) * s];
  const all = [out(12), out(-12), out(19), out(-19), out(12, 12), out(-12, -12), out(26), out(-26), out(14, 20), out(-14, -20), out(14, -20), out(-14, 20), out(34), out(-34)];
  return sh.tag(id, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v, all);
};

/* ---- なぜ？ ---- */

function whyPerp(p: FlipP, K: Kit, i: number): Why {
  const { ps } = p,
    n = K.N[i],
    A = ps[i],
    M = K.f[i],
    P = foldOver(K.ax[0], K.ax[1]);
  const fr = (t: number): Scene =>
    K.sh.scene(
      [
        ...axEls(K),
        spot('wA', A, 'a'),
        K.sh.lab(n, { pen: 'a' }),
        seg('wl', A, M, { pen: 'a', w: 2.4 }),
        seg('wr', M, P(A, t), { pen: 'e', w: 2.4 }),
        spot('wB', P(A, t), 'e'),
        spot('wM', M, 'b'),
        ...(t === 1 ? [square('wq', A, M, K.ax[1]), K.sh.lab(K.M[i], { pen: 'e' })] : []),
      ],
      '点から軸へ下ろした垂直な線が、軸で折り返されて、反対がわに重なる図',
    );
  return why(
    `$${n}${pr(n)}$ が軸と垂直になるのは、なぜ？`,
    '紙を折ると、軸の**両がわの角がぴったり重なる**。2つ合わせて $180°$ だから、1つは $90°$ になる。',
    [
      { play: [fr(0), fr(0.3), fr(0.7), fr(1)], note: `$${n}$ から軸へ引いた線が、折ると反対がわへ重なる` },
      { lines: [ctr('180°÷2=90°')], note: '重なる2つの角は等しい。合わせると一直線の角だから、半分ずつ' },
      { text: `折り目からの長さも、折る前と同じ。だから、軸は $${n}${pr(n)}$ の**真ん中**を通る。` },
    ],
    '軸がななめのときも同じ。たて・よこではなく、**軸に垂直な向き**に進もう。',
  );
}
function whyFold(p: FlipP, K: Kit): Why {
  const { ps } = p,
    P = foldOver(K.ax[0], K.ax[1], centroid(ps));
  return why(
    '対称移動すると、なぜ裏返しになるの？',
    '折り目で折ると、**紙の表と裏が入れかわる**。だから、右回りだったならびは、左回りになる。',
    [
      { play: [0, 0.25, 0.5, 0.75, 1].map((t) => K.sh.scene([...axEls(K), ...orig(K, ps, { o: 0.45 }), shape('w', ps.map((q) => P(q, t)), 'e')], '図形が、軸を折り目にして、反対がわへ折り返される図')), note: '軸を折り目にして、パタンと折ったようす' },
      { text: `$${K.N.join('→')}$ と回る向きと、$${K.N.map((n) => pr(n)).join('→')}$ と回る向きは、反対になっている。` },
    ],
    'そのままの向きで軸の反対がわに写すと、平行移動になってしまう。',
  );
}
const whyCount = (p: FlipP, K: Kit, i: number): Why =>
  why(
    '点と軸のきょりは、どこをはかるの？',
    '点と直線の**きょり**は、点から直線へ**垂直に**引いた線分の長さ。いちばん短い長さになる。',
    [
      {
        fig: K.sh.scene(
          [...axEls(K), spot('wA', p.ps[i], 'a'), K.sh.lab(K.N[i], { pen: 'a' }), seg('n1', p.ps[i], K.f[i], { pen: 'c', w: 2.8 }), square('nq', p.ps[i], K.f[i], K.ax[1]), ...[0.25, 0.75].map((t, j) => seg(`far${j}`, p.ps[i], [K.ax[0][0] + (K.ax[1][0] - K.ax[0][0]) * t, K.ax[0][1] + (K.ax[1][1] - K.ax[0][1]) * t], { pen: 'g', w: 1.5, dash: true }))],
          '点から軸へ引いた線のうち、垂直な線がいちばん短いことを示す図',
        ),
        note: '灰色のななめの線より、#c{垂直な線}のほうが短い',
      },
      { text: diag(p) ? '45°のななめの軸では、垂直な線は、**ますの対角線**にそって進む。' : 'たて・よこの軸では、垂直な線は、**方眼の線**にそって進む。' },
    ],
  );

/* ---- 解き方：かく ---- */

export function solveFlip(p: FlipP): KitSolution {
  const { ps } = p,
    K = kit(p),
    { sh, im, N, M, f } = K;
  const b = steps();
  /* 軸の上に無い頂点から始める */
  const idx = N.map((_, i) => i).filter((i) => M[i] !== N[i]),
    fix = N.filter((n, i) => M[i] === n);
  const i0 = idx[0],
    n0 = N[i0],
    A = ps[i0],
    M0 = f[i0],
    A2 = im[i0];
  const D = diag(p);
  const base = [...orig(K, ps), ...axEls(K)];
  const scene = (els: El[], alt: string): Scene => sh.scene([...base, ...els], alt);
  /* ますの数え方をまちがえた点・そのままずらした点・軸に垂直に進まなかった点 */
  const off = sub(A2, A),
    un: P2 = [Math.sign(off[0]), Math.sign(off[1])];
  const pick = pickPoint(
    sh,
    `$${n0}$ に対応する点は、図のどれ？`,
    A2,
    [
      [D ? (p.ax === 'd' ? [A[1] - p.a[1] + (A[1] - p.a[1] - A[0]), A[1]] : [p.a[1] - A[1] + (p.a[1] - A[1] - A[0]), A[1]]) : null, 'よこに進んでいるよ。**軸に垂直**な向きに進もう'],
      [[A2[0] + 2 * un[0], A2[1] + 2 * un[1]], '軸からの長さが、反対がわのほうが長くなっているよ'],
      [D ? [A[0], p.ax === 'd' ? 2 * (A[0] + p.a[1]) - A[1] : 2 * (p.a[1] - A[0]) - A[1]] : null, 'たてに進んでいるよ。**軸に垂直**な向きに進もう'],
      [cells(A, M0) > 2 ? [A2[0] - 2 * un[0], A2[1] - 2 * un[1]] : null, '軸からの長さが、反対がわのほうが短くなっているよ'],
      [D ? null : p.d[0] ? [A2[0] + 2, A2[1]] : [A2[0], A2[1] - 2], '軸に垂直に進んだ所かな。ななめにずれているよ'],
      [D ? null : p.d[0] ? [A2[0] - 2, A2[1]] : [A2[0], A2[1] + 2], '軸に垂直に進んだ所かな。ななめにずれているよ'],
      [M0, 'そこは軸の上。軸をこえて、同じ長さだけ進もう'],
    ],
    [...ps, ...im.filter((_, i) => M[i] === N[i])],
    [...edges(ps), K.ax, [A, M0]],
    M,
    '軸から同じ長さの所だね',
  );
  b.start([], {
    label: '問題の図',
    desc: `図形を、1つの直線を折り目にして**折り返す**移動を **対称移動** という。折り目の直線 #b{$ℓ$} が **対称の軸**。`,
    goal: '頂点が、軸の反対がわのどこへうつるかを調べる',
    fig: scene([], `方眼の上の図形と、対称の軸 ℓ（${axT[p.ax]}）`),
  });
  b.add([say(`$${n0}$ から $ℓ$ まで：${cnt(p, A, M0)}`)], {
    label: `${n0} から軸へ垂直な線`,
    goal: `${n0} と軸とのきょりを調べる`,
    desc: `$${n0}$ から、軸 $ℓ$ に**垂直に**進む。軸まで ${cnt(p, A, M0, false)}。`,
    fig: scene([seg('h0', A, M0, { pen: 'c', w: 2.8 }), square('q0', A, M0, K.ax[1]), lenTag(sh, 'c0', A, M0, n1(cells(A, M0))), ...pick.els(sh)], `${n0} から軸へ、垂直な線を引いた図`),
    why: whyCount(p, K, i0),
    quiz: choose(`$${n0}$ から軸へ、どの向きに線を引く？`, '軸に垂直な向き', [
      D ? ['まよこの向き', '軸がななめだよ。軸に対して $90°$ になる向きは、どちらかな'] : ['ななめの向き', 'まっすぐ折ったときの向きを考えよう'],
      ['軸に平行な向き', '軸と平行に進んでも、軸に着かないよ'],
      ['どの向きでもよい', '折ったときに重なる点は、1つに決まるよ'],
    ]),
  });
  const doneEls = (n: number): El[] => idx.slice(0, n).flatMap((i) => [spot(`s${N[i]}`, im[i], 'e'), sh.lab(M[i], { pen: 'e' })]);
  const path = (i: number, tag: boolean): El[] => [
    seg('h0', ps[i], f[i], { pen: 'c', w: 2.8 }),
    square('q0', ps[i], f[i], K.ax[1]),
    seg('h1', f[i], im[i], { pen: 'c', w: 2.8 }),
    /* 軸までが短すぎるときは、2つの数を置く場所が無い。長さは、行の文で言っている */
    ...(tag && Math.hypot(ps[i][0] - f[i][0], ps[i][1] - f[i][1]) * sh.k >= 22 ? [lenTag(sh, 'c0', ps[i], f[i], n1(cells(ps[i], f[i]))), lenTag(sh, 'c1', f[i], im[i], n1(cells(ps[i], f[i])))] : []),
  ];
  b.add([say(`$ℓ$ から $${M[i0]}$ まで：${cnt(p, A, M0)}`)], {
    label: '反対がわへ同じだけ進む',
    goal: `${n0} に対応する点を見つける`,
    desc: `軸をこえて、同じ長さ（${cnt(p, A, M0, false)}）だけ進んだ点が $${M[i0]}$。`,
    fig: scene([...path(i0, true), ...doneEls(1)], `軸の反対がわの、同じ長さの所に ${M[i0]} がある図`),
    why: whyPerp(p, K, i0),
    quiz: pick.quiz,
  });
  const rest = idx.slice(1);
  if (rest.length || fix.length) {
    b.group({
      label: 'のこりの頂点もうつす',
      goal: 'ほかの頂点に対応する点を見つける',
      desc: `ほかの頂点も、「軸まで垂直に → 反対がわへ同じだけ」。${fix.length ? `軸の上にある $${fix.join(', ')}$ は、動かない。` : ''}`,
      quiz: fix.length
        ? choose(`軸の上にある点 $${fix[0]}$ は、どこへうつる？`, '動かない', [
            ['軸の反対がわ', '軸までの長さが 0 だから、反対がわへも 0 だけ進むよ'],
            ['軸にそって、少しずれる', '折り目の上の点は、折ってもそのままの場所だよ'],
          ])
        : choose(`$${N[rest[0]]}$ に対応する点は、軸から何ます？`, `$${n1(cells(ps[rest[0]], f[rest[0]]))}$ます`, [
            cells(ps[rest[0]], f[rest[0]]) !== cells(A, M0) && [`$${n1(cells(A, M0))}$ます`, `それは $${n0}$ の数。$${N[rest[0]]}$ から軸まで、数えなおそう`],
            [`$${n1(cells(ps[rest[0]], f[rest[0]]) * 2)}$ます`, 'それは、もとの点からの長さ。軸からの長さは、その半分だよ'],
            [`$${n1(cells(ps[rest[0]], f[rest[0]]) + 1)}$ます`, `$${N[rest[0]]}$ から軸までのますを、もう一度数えよう`],
          ]),
    });
    if (fix.length)
      b.step([say(`$${fix.join(', ')}$ は軸の上 → そのまま`)], {
        label: '軸の上の頂点',
        desc: `$${fix.join(', ')}$ は、軸の上にある。折り目の上の点は、折っても動かない。`,
        fig: scene([...doneEls(1), ...fix.map((n) => spot(`s${n}`, ps[N.indexOf(n)], 'b', { hot: true, r: 5 }))], '軸の上の頂点は動かないことを示す図'),
      });
    rest.forEach((i, j) =>
      b.step([say(`$${N[i]}$ → 軸まで ${cnt(p, ps[i], f[i])} → 反対がわへ ${cnt(p, ps[i], f[i])}`)], {
        label: `頂点 ${N[i]} をうつす`,
        desc: `$${N[i]}$ から軸まで ${cnt(p, ps[i], f[i], false)}。反対がわへも、同じだけ進んで $${M[i]}$。`,
        fig: scene([...path(i, true), ...doneEls(j + 2)], `${N[i]} を軸の反対がわにうつした図`),
      }),
    );
  }
  b.add([ctr(shapeN(N.map((n, i) => M[i] || n)))], {
    label: '頂点を順に結ぶ',
    goal: '折り返したあとの図形をかく',
    desc: '頂点を順に結ぶ。軸で折ると、2つの図形は**ぴったり重なる**。向きは、裏返しになる。',
    fig: scene(img(K), '軸の両がわに、折り返した形の図形がならんでいる図'),
    ...tw(moving(sh, base, ps, foldOver(K.ax[0], K.ax[1], centroid(ps)), N, M.map((m, i) => (m === N[i] ? N[i] : m)), '図形が、軸を折り目にして折り返される図'), 2200),
    why: whyFold(p, K),
  });
  const X = `${n0}${M[i0]}`;
  b.add([ctr(`${X}⊥ℓ`), ctr(`${n0}"から"ℓ"まで"=${M[i0]}"から"ℓ"まで"`)], {
    label: '対応する点を結ぶ',
    goal: '対称移動のきまりをたしかめる',
    desc: `軸 $ℓ$ は、$${idx.map((i) => N[i] + M[i]).join(', ')}$ の**真ん中を通り、垂直**に交わる。このような直線を、線分の **垂直二等分線** という。`,
    fig: scene([...img(K), ...idx.flatMap((i) => [seg(`u${i}`, ps[i], f[i], { pen: 'c', w: 2, tick: (idx.indexOf(i) % 3) + 1 }), seg(`v${i}`, f[i], im[i], { pen: 'c', w: 2, tick: (idx.indexOf(i) % 3) + 1 }), square(`q${i}`, ps[i], f[i], K.ax[1])])], '対応する点を結ぶ線分が、どれも軸と垂直に交わり、軸で半分に分かれている図'),
    quiz: choose(`線分 $${X}$ と、軸 $ℓ$ の関係は？`, '$ℓ$ は真ん中を通り、垂直', [
      ['$ℓ$ は真ん中を通るが、垂直ではない', '交わる所の角を、方眼で見てみよう'],
      ['垂直だが、真ん中は通らない', `$${n0}$ と $${M[i0]}$ から軸までの長さを、くらべてみよう`],
      ['平行', '線分は、軸と交わっているよ'],
    ]),
  });
  return b.done({
    answer: `$${idx.map((i) => M[i]).join(', ')}$ は、軸 $ℓ$ をはさんで $${idx.map((i) => N[i]).join(', ')}$ と反対がわの、同じきょりの点${fix.length ? `（$${fix.join(', ')}$ は動かない）` : ''}`,
    check: `軸 $ℓ$ を折り目にして折ると、2つの図形はぴったり重なる。$${N[0]}→${N[1]}→${N[2]}$ と回る向きは、反対になっている。`,
    doneGoal: '対称移動した図がかけた！',
  });
}
export function figFlip(p: FlipP): Scene {
  const K = kit(p);
  return K.sh.scene([...orig(K, p.ps), ...axEls(K)], `方眼の上の図形と、対称の軸 ℓ（${axT[p.ax]}）`);
}

const AX_OPT = { name: '軸の場所', items: AXK.map((v) => ({ v, t: axT[v].replace('にある、', 'の、').replace('のななめ', '、ななめ') })) };
const GAP = { name: '図形から軸までのます', ops: '', size: 's' as const };
const readFlip = (v: Vals): FlipP => {
  const ps = shapeOf(v.o[0]),
    ax = rOpt(v, 1, AXK);
  const gap = rInt(v.f[0] ?? [], '図形から軸までのます', { min: 0, max: 9 });
  const p = { ps, ax, ...axisOf(ps, ax, gap) };
  if (gap > (ax === 't' || ax === 'b' ? 4 : 6)) throw new UserError(`図が大きすぎて、方眼に入りきりません。図形から軸までのますは、${ax === 't' || ax === 'b' ? 4 : 6} 以下にしてください`);
  return p;
};
const size = (p: FlipP): number => {
  try {
    return kit(p).sh.k;
  } catch {
    return 0;
  }
};

export const flip: Sub<FlipP> = {
  kind: {
    k: 'flip',
    name: '対称移動した図',
    group: '1回の移動',
    sub: '軸で折り返す',
    form: '{a}を、図形から {0} ます はなれた\n{b}を軸として対称移動する',
    f: [GAP],
    o: [SHAPE_OPT, AX_OPT],
    ex: [vals('flip', [1], ['s', 'r']), vals('flip', [1], ['o', 'b']), vals('flip', [1], ['r', 'd']), vals('flip', [0], ['q', 'r']), vals('flip', [2], ['s', 'u'])],
    note: '0 ますなら、軸は図形にふれる',
  },
  read: readFlip,
  fig: figFlip,
  text: (p) => `${shapeN(NAMES.slice(0, p.ps.length))}を、${axT[p.ax].replace('にある、', 'の、').replace('直線', '軸')}で対称移動`,
  ask: () => ({ text: '方眼の上の図形を、直線 #b{$ℓ$} を**対称の軸**として対称移動した図をかこう。' }),
  start: () => '対称移動した図をかく',
  solve: solveFlip,
  make: (t) =>
    until(() => {
      const k = t.pick(['r', 's', 'o', 'q', 't', 's']),
        ax = t.pick<AxK>(['r', 'l', 't', 'b', 'd', 'u', 'd', 'u', 'r']),
        gap = t.pick([0, 1, 1, 1, 2]);
      const v = vals('flip', [gap], [k, ax]);
      return size(readFlip(v)) >= 19 ? v : null;
    }, 200),
};

/* ---- 解き方：軸をみつける ---- */

function solveAxis(p: FlipP): KitSolution {
  const { ps } = p,
    K = kit(p),
    { sh, im, N, M, f } = K,
    b = steps();
  const idx = N.map((_, i) => i).filter((i) => M[i] !== N[i]);
  /* 1組目は A、2組目は、真ん中の点が1組目とちがう頂点。無ければ、軸の上の頂点を使う */
  const i0 = idx[0],
    i1 = [...idx.slice(1), ...N.map((_, i) => i).filter((i) => M[i] === N[i])].find((i) => dist(f[i], f[i0]) > 0.2);
  const base = [...orig(K, ps), ...img(K)];
  sh.place([{ id: 'm0', p: f[i0], v: 'M' }], K.segs);
  if (i1 !== undefined && !N.includes(M[i1])) sh.place([{ id: 'm1', p: f[i1], v: 'N' }], K.segs);
  const n0 = N[i0],
    X = `${n0}${M[i0]}`;
  const fixed = N.filter((n, i) => M[i] === n);
  const scene = (els: El[], alt: string): Scene => sh.scene([...base, ...els], alt);
  b.start([], {
    label: '問題の図',
    desc: '#a{青の図形}を対称移動したものが、#e{赤の図形}。向きが、裏返しになっているね。',
    goal: '対応する点を手がかりに、軸をさがす',
    fig: scene([], '方眼の上に、裏返しの関係にある図形が2つある図'),
  });
  b.add([say(`$${n0}$ と $${M[i0]}$ を結ぶ`)], {
    label: '対応する点を結ぶ',
    goal: '軸をさがす手がかりの線分を引く',
    desc: `対応する点 $${n0}$ と $${M[i0]}$ を、線分で結ぶ。`,
    fig: scene([link('h', ps[i0], im[i0], { w: 2.4 })], `対応する点 ${n0} と ${M[i0]} を結んだ図`),
    quiz: choose('軸をさがすには、どの点とどの点を結ぶ？', `対応する点 $${n0}$ と $${M[i0]}$`, [
      [`$${n0}$ と $${pr(N[idx[1] ?? (i0 + 1) % N.length])}$`, `$${n0}$ が折り返されて重なる点は、どれかな`],
      [`$${N[0]}$ と $${N[1]}$`, 'それは、青の図形の中の辺だよ'],
    ]),
  });
  const mid0 = [seg('h0', ps[i0], f[i0], { pen: 'c', w: 2.4, tick: 1 }), seg('h1', f[i0], im[i0], { pen: 'c', w: 2.4, tick: 1 }), spot('sm', f[i0], 'b', { r: 5 }), sh.lab('m0', { pen: 'b' })];
  b.add([ctr(`${n0}M=${M[i0]}M`)], {
    label: '真ん中の点をとる',
    goal: '対応する点の、真ん中を見つける',
    desc: `線分の真ん中の点を **中点** という。$${X}$ の中点 $M$ は、$${n0}$ から ${cnt(p, ps[i0], f[i0], false)}の所。`,
    fig: scene(mid0, `${X} の真ん中に点 M をとった図`),
    why: whyPerp(p, K, i0),
    quiz: choose(`軸は、線分 $${X}$ のどこを通る？`, '真ん中の点', [
      [`$${n0}$ の所`, `軸は、$${n0}$ と $${M[i0]}$ から同じきょりにあるよ`],
      [`$${M[i0]}$ の所`, `軸は、$${n0}$ と $${M[i0]}$ から同じきょりにあるよ`],
      ['線分と交わらない所', '折り目をはさんで、反対がわどうしの点だよ'],
    ]),
  });
  const two = i1 === undefined ? [] : fixed.includes(N[i1]) ? [spot('sn', f[i1], 'b', { r: 5 })] : [seg('g0', ps[i1], f[i1], { pen: 'c', w: 2.4, tick: 2 }), seg('g1', f[i1], im[i1], { pen: 'c', w: 2.4, tick: 2 }), spot('sn', f[i1], 'b', { r: 5 }), sh.lab('m1', { pen: 'b' })];
  if (i1 !== undefined) {
    const on = fixed.includes(N[i1]);
    b.add([on ? say(`$${N[i1]}$ は動いていない → 軸の上の点`) : ctr(`${N[i1]}N=${M[i1]}N`)], {
      label: 'もう1つ、軸の上の点',
      goal: '軸の上の点を、もう1つ見つける',
      desc: on ? `$${N[i1]}$ は、どちらの図形の頂点でもある。動かない点は、軸の上にある。` : `$${N[i1]}$ と $${M[i1]}$ も結んで、中点 $N$ をとる。`,
      fig: scene([...mid0, ...two], '軸の上の点が、2つ見つかった図'),
      why: why('なぜ、点を2つとるの？', '直線は、**通る点が2つ決まれば、1本に決まる**から。', [
        { fig: sh.scene([spot('sm', f[i0], 'b', { r: 5 }), sh.lab('m0', { pen: 'b' }), ...[[1, 3], [3, 1], [2, -1]].map((d, i) => seg(`x${i}`, sh.line(f[i0], d as unknown as P2)[0], sh.line(f[i0], d as unknown as P2)[1], { pen: 'g', w: 1.6, dash: true }))], '1つの点を通る直線が、何本もある図'), note: '$M$ だけだと、通る直線は何本でもある' },
        { text: '2つめの点もとれば、直線は1本だけ。' },
      ]),
    });
  }
  b.add([ctr(`${X}⊥ℓ`)], {
    label: '軸をひく',
    goal: '見つけた点を通る直線をひく',
    desc: i1 !== undefined ? `見つけた2つの点を通る直線が、対称の軸 #b{$ℓ$}。$${X}$ と**垂直**になっている。` : `中点 $M$ を通り、$${X}$ に**垂直**な直線が、対称の軸 #b{$ℓ$}。`,
    fig: scene([...mid0, ...two, ...axEls(K), square('q0', ps[i0], f[i0], K.ax[1])], '見つけた点を通る直線 ℓ をひいた図'),
    quiz: choose(`軸 $ℓ$ と、線分 $${X}$ の関係は？`, '垂直', [
      ['平行', `軸は、$${X}$ の中点を通るよ。交わるはずだね`],
      ['$45°$ で交わる', '折って重なる2つの角は等しい。合わせて $180°$ だよ'],
    ]),
  });
  b.add([say('軸で折ると、ぴったり重なる')], {
    label: '折ってたしかめる',
    goal: '軸で折ると重なることをたしかめる',
    desc: '#b{$ℓ$} を折り目にして折ると、#a{青の図形}が #e{赤の図形}にぴったり重なる。',
    fig: scene(axEls(K, { hot: true }), '軸 ℓ の両がわに、折り返した形の図形がならんでいる図'),
    ...tw(moving(sh, [...orig(K, ps), ...axEls(K), shape('goal', im, 'e', { o: 0.35 })], ps, foldOver(K.ax[0], K.ax[1], centroid(ps)), N, M, '図形が、軸を折り目にして折り返される図'), 2200),
    why: whyFold(p, K),
  });
  const where = diag(p) ? '' : `（$${n0}$ から ${({ r: '右', l: '左', t: '上', b: '下' } as Record<string, string>)[p.ax]}へ $${n1(cells(ps[i0], f[i0]))}$ますの所の、${p.d[0] ? 'よこ' : 'たて'}の直線）`;
  return b.done({
    answer: `線分 $${X}$ の**垂直二等分線**。真ん中を通り、垂直な直線${where}`,
    check: `ほかの頂点でも、軸までのきょりが、両がわで等しくなっている。`,
    doneGoal: '対称の軸が見つかった！',
  });
}
export const axis: Sub<FlipP> = {
  kind: {
    k: 'axis',
    name: '対称の軸をさがす',
    group: '1回の移動',
    sub: '2つの図形から、軸をかく',
    form: '{a}と、それを {0} ます はなれた\n{b}で折り返した図形から、軸をさがす',
    f: [GAP],
    o: [SHAPE_OPT, AX_OPT],
    ex: [vals('axis', [1], ['s', 'r']), vals('axis', [1], ['r', 'd']), vals('axis', [1], ['o', 't'])],
  },
  read: readFlip,
  fig: (p) => {
    const K = kit(p);
    return K.sh.scene([...orig(K, p.ps), ...img(K)], '方眼の上に、裏返しの関係にある図形が2つある図');
  },
  text: () => '対称移動した2つの図形から、軸をさがす',
  ask: () => ({ text: '#e{赤の図形}は、#a{青の図形}を**対称移動**したもの。対称の軸は、どこ？' }),
  start: () => '対称の軸をかく',
  solve: solveAxis,
  make: (t) =>
    until(() => {
      const v = vals('axis', [t.pick([0, 1, 1, 1, 2])], [t.pick(['r', 's', 'o', 'q', 't', 's']), t.pick<AxK>(['r', 'l', 't', 'b', 'd', 'u', 'd', 'u'])]);
      return size(readFlip(v)) >= 19 ? v : null;
    }, 200),
};
