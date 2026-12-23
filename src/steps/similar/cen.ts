/* 相似の位置：方眼に拡大図・縮図をかく（grid）・点 O を中心に何倍かする（cen）・相似の中心を見つける（cfind） */
import { UserError } from '../../core/step.ts';
import { add, bounds, centroid, dirOf, dist, lerpP, mul, polar, sub, type P2 } from '../../figure/geom.ts';
import { dim, dotp, ease, gridEl, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, type Builder } from '../../kit/build.ts';
import { ctr, left, say } from '../../kit/line.ts';
import type { Quiz } from '../../kit/theme.ts';
import { nodesStr, rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { clamp } from './defs.ts';
import { hit, sheet, sideTag, type SLab } from './fig.ts';
import type { Job, Part } from './job.ts';
import { whyCross } from './len.ts';
import { rLen } from './nest.ts';
import { Q, less, low, nt, nv, qadd, qdiv, qmul, qnum, qsub, same, type Rat } from './num.ts';

const G4 = '拡大図・相似の中心';
/** 比の式 m:n＝x:k（x が左。flip なら m:n＝k:x）を、かけ算の式にして解く */
export function prop(b: Builder, m: Rat, n: Rat, k: Rat, flip: boolean, u: string, fig?: (v: string) => Scene, name: string = 'x'): Rat {
  const x = flip ? qdiv(qmul(n, k), m) : qdiv(qmul(m, k), n);
  const [c, d, e] = flip ? [m, n, k] : [n, m, k]; /* c×x＝d×e */
  const right = qmul(d, e);
  const [p, q, r, s] = flip ? [nv(m), nv(n), nv(k), 'x'] : [nv(m), nv(n), 'x', nv(k)];
  const lhs = flip ? `${nv(m)}×x` : `${nv(m)}×${nv(k)}`,
    rhs = flip ? `${nv(n)}×${nv(k)}` : `${nv(n)}×x`;
  b.add([ctr(`#a{${lhs}}=#b{${rhs}}`)], {
    label: 'かけ算の式にする',
    goal: '比の式を、ふつうの方程式になおす',
    desc: '外側の2つをかけた積と、内側の2つをかけた積は等しい',
    fresh: true,
    why: whyCross(p, q, r, s),
    quiz: choose('かけ算の式にすると？', `$${lhs}=${rhs}$`, [[`$${p}×${q}=${r}×${s}$`, '外側どうし、内側どうしをかけよう'], [`$${p}×${r}=${q}×${s}$`, '外側どうし、内側どうしをかけよう'], [`$${p}+${s}=${q}+${r}$`, '比の式では、たし算ではなく、かけ算を使うよ']]),
  });
  b.group({ label: 'x を求める', goal: `方程式を解いて、${name} を出す`, desc: same(c, Q(1)) ? `$1×x$ は $x$。だから $x=${nv(x)}$` : `$x$ の前の数 $${nv(c)}$ で、両辺をわる`, quiz: choose('$x$ の値は？', `$${nv(x)}$`, [!same(right, x) && [`$${nv(right)}$`, '$x$ の前についている数で、わったかな？'], [`$${nv(qmul(right, c))}$`, 'かけるのかな、わるのかな？'], [`$${nv(qdiv(qmul(c, e), d))}$`, '比の順を、もう一度たしかめよう'], [`$${nv(qadd(x, Q(1)))}$`, '計算を、もう一度たしかめよう']]) });
  if (!same(c, Q(1))) b.step([ctr(`${nv(c)}x=${nv(right)}`)], { label: 'かけ算をする', desc: 'かけ算をまとめて、$x$ を左に書く', fresh: true });
  b.step([ctr(`x=#e{${nv(x)}}`)], { label: same(c, Q(1)) ? 'かけ算をする' : `両辺を ${nt(c)} でわる`, desc: `$${name === 'x' ? 'x' : name}=${nv(x)}${u}$`, fresh: true, ...(fig ? { fig: fig(nv(x)) } : {}) });
  return x;
}

/* ---- 方眼に拡大図・縮図をかく ---- */

const TIMES = [
  { v: 'x2', t: '2倍の拡大図', k: Q(2) },
  { v: 'x3', t: '3倍の拡大図', k: Q(3) },
  { v: 'h2', t: '1/2の縮図', k: Q(1, 2) },
  { v: 'h3', t: '1/3の縮図', k: Q(1, 3) },
];
interface Gr {
  p: P2[];
  k: Rat;
  t: string;
}
function readGrid(v: Vals): Gr {
  const t = TIMES.find((x) => x.v === v.o[0]) ?? TIMES[0];
  const [b, c, d] = ['B の右', 'C の右', 'C の上'].map((n, i) => rNum(v.f[i], n, { int: true, min: i === 1 ? 0 : 1, max: 9 }).n);
  const w = Math.max(b, c),
    k = qnum(t.k);
  if (k > 1 && (w * k > 9 || d * k > 6)) throw new UserError(`${t.t}が、方眼に入りません。もっと小さい三角形にしてください（右へ ${Math.floor(9 / k)}、上へ ${Math.floor(6 / k)} まで）`);
  if (k < 1 && [b, c, d].some((x) => x % t.k.d)) throw new UserError(`${t.k.d} でわりきれるます目の数にしてください（縮図の頂点が、方眼の角に来るように）`);
  if (d > 6) throw new UserError('C の上のます目は、6 までにしてください');
  return { p: [[0, 0], [b, 0], [c, d]], k: t.k, t: t.t };
}
const AB1 = ['A', 'B', 'C'],
  AB2 = ['A′', 'B′', 'C′'];
/** n は、うつした頂点の数。go は、C へ行く「右へ・上へ」の矢印の進みぐあい */
function gridFig(o: Gr, n: number, o2: { side?: number; hot?: number; go?: number; alt?: string } = {}): Scene {
  const k = qnum(o.k),
    q = o.p.map((x) => mul(x, k));
  const w1 = Math.max(...o.p.map((x) => x[0])),
    w2 = Math.max(...q.map((x) => x[0])),
    hh = Math.max(o.p[2][1], q[2][1]);
  const cols = w1 + w2 + 4,
    rows = hh + 2;
  const s = Math.min(24, Math.floor((343 - 20) / cols)),
    W = Math.floor(323 / s) * s,
    x0 = (343 - W) / 2,
    H = rows * s + 20;
  const a = Math.floor((323 / s - cols) / 2);
  const at = (x: P2, c: number): P2 => [x0 + (x[0] + c) * s, 10 + (x[1] + 1) * s];
  const P = o.p.map((x) => at(x, a + 1)),
    R = q.map((x) => at(x, a + w1 + 3));
  const els: El[] = [gridEl('g', { x0, y0: 10, x1: x0 + W, y1: 10 + rows * s }, s, s)];
  els.push(poly('p', P, { pen: 'a', fill: 0.17, w: 2.8, enter: 'none' }));
  if (n >= 3) els.push(poly('q', R, { pen: 'b', fill: 0.17, w: 2.8 }));
  else if (n >= 2) els.push(seg('q0', R[0], R[1], { pen: 'b', w: 2.8 }));
  const go = o2.go ?? 0;
  const path = (id: string, A: P2, c: P2, u: number, pen: Pen): void => {
    const m: P2 = [c[0], A[1]];
    const wv = Math.abs(c[0] - A[0]);
    if (wv > 1) els.push(seg(`${id}h`, A, lerpP(A, m, Math.min(1, u * 2)), { pen, w: 3.4, ends: '>', enter: 'none' }));
    if (u > 0.5) els.push(seg(`${id}v`, m, lerpP(m, c, u * 2 - 1), { pen, w: 3.4, ends: '>', enter: 'none' }));
  };
  if (go) {
    path('m', P[0], P[2], 1, 'c');
    path('w', R[0], R[2], go, 'd');
  }
  if (o2.side !== undefined) {
    const i = o2.side,
      j = (i + 1) % 3;
    els.push(seg('h0', P[i], P[j], { pen: 'c', w: 5 }), seg('h1', R[i], R[j], { pen: 'c', w: 5 }));
  }
  [P, R].forEach((g, z) =>
    g.forEach((x, i) => {
      if (z && i >= n) return;
      els.push(dotp(`d${z}${i}`, x, { pen: z ? 'b' : 'a', r: 4, ...(z && o2.hot === i ? { hot: true } : {}) }));
      const top = i === 2;
      els.push(txt(`v${z}${i}`, x, (z ? AB2 : AB1)[i], { dx: top ? 0 : i ? 11 : -9, dy: top ? -13 : 13, pen: z ? 'b' : 'a', size: 15, box: true }));
    }),
  );
  return sheet(H, o2.alt ?? `方眼の上の三角形 ABC と、その${o.t}`, els);
}
const grid: Part = {
  kind: {
    k: 'grid',
    name: '方眼に拡大図・縮図',
    group: G4,
    sub: 'ます目を数えてかく',
    form: '方眼の上の △ABC\nB は、A から右へ {0} ます\nC は、A から右へ {1} ます、\nそこから上へ {2} ます\n{a} をかこう',
    f: ['B の右', 'C の右', 'C の上'].map((name) => ({ name, ops: '', size: 's' as const })),
    o: [{ name: 'かく図', items: TIMES.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('grid', [4, 1, 3], ['x2']), vals('grid', [6, 4, 4], ['h2']), vals('grid', [3, 2, 2], ['x3'])],
    preview: (v) => gridFig(readGrid(v), 0),
  },
  read(v): Job {
    const o = readGrid(v),
      [, B, C] = o.p,
      k = o.k,
      kt = nv(k),
      f = (x: number): number => Math.round(x * qnum(k));
    return {
      text: `方眼に ${o.t}（B 右${B[0]}、C 右${C[0]} 上${C[1]}）`,
      ask: { text: `方眼の上に $△ABC$ がある。$B$ は $A$ から右へ $${B[0]}$ ます、$C$ は $A$ から右へ $${C[0]}$ ます、上へ $${C[1]}$ ますの所にある。\n$△ABC$ の${o.t.replace('1/2', ' $[1/2]$ ').replace('1/3', ' $[1/3]$ ')} $△A′B′C′$ をかこう。` },
      start: 'ます目を数えて、頂点を1つずつうつす',
      solve() {
        const b = steps();
        b.start([left(`B："右へ"${B[0]}"ます"`), left(`C："右へ"${C[0]}"ます、上へ"${C[1]}"ます"`)], { label: 'ます目を数える', goal: 'ます目を数えて、頂点を1つずつうつす', desc: '$A$ から見て、$B$ と $C$ がどこにあるかを、ます目で数える', fig: gridFig(o, 1) });
        b.add([left(`B′："右へ"${B[0]}×${kt}=#c{${f(B[0])}}"ます"`)], {
          label: '底の辺をうつす',
          goal: '辺 A′B′ をかく',
          desc: `$AB$ は $${B[0]}$ ます。これに $${kt}$ をかけた $${f(B[0])}$ ます分、右へ進んだ所が $B′$`,
          fresh: true,
          fig: gridFig(o, 2, { hot: 1 }),
          quiz: choose('$B′$ は、$A′$ から右へ何ます？', `$${f(B[0])}$ ます`, [[`$${B[0]}$ ます`, 'それでは、もとと同じ長さだよ'], less(Q(1), k) ? [`$${B[0] + qnum(k)}$ ます`, 'たすのではなくて、何倍かするよ'] : [`$${B[0] * k.d}$ ます`, '縮図だから、もとより短くなるよ'], [`$${f(B[0]) + 1}$ ます`, 'ます目を、もう一度数えよう']]),
          why: { title: '拡大図・縮図って、何？', rule: '**どの辺も同じ割合で** 長くした図を拡大図、短くした図を縮図という。もとの図形と **相似** になる。', blocks: [{ fig: gridFig(o, 3, { side: 0 }), note: `$A′B′$ は、$AB$ の $${kt}$ 倍` }], warn: 'ます目を同じ数だけ「たす」のではない。かけ算で考える。' },
        });
        b.add([left(`C′："右へ"${C[0]}×${kt}=#d{${f(C[0])}}"ます"`), left(`C′："上へ"${C[1]}×${kt}=#d{${f(C[1])}}"ます"`)], {
          label: '残りの頂点をうつす',
          goal: '頂点 C′ の場所を決める',
          desc: 'ななめの辺は、「右へ何ます、上へ何ます」に分けて数える。両方に、同じ数をかける',
          fresh: true,
          fig: gridFig(o, 2, { go: 1 }),
          tween: (t) => gridFig(o, 2, { go: ease(Math.max(0.02, Math.min(1, t / 0.9))) }),
          ms: 1700,
          quiz: choose('$C′$ は、$A′$ からどこにある？', `右へ $${f(C[0])}$、上へ $${f(C[1])}$`, [[`右へ $${f(C[0])}$、上へ $${C[1]}$`, 'たての方向にも、同じ数をかけよう'], [`右へ $${C[0]}$、上へ $${f(C[1])}$`, 'よこの方向にも、同じ数をかけよう'], [`右へ $${f(C[1])}$、上へ $${f(C[0])}$`, '右と上が、入れかわっていないかな？']].filter((x) => x[0] !== `右へ $${f(C[0])}$、上へ $${f(C[1])}$`) as [string, string][]),
          why: { title: 'ななめの長さは、どうやって何倍にするの？', rule: '**右の分** と **上の分** の両方に同じ数をかけると、ななめの辺も、同じ数をかけた長さになる。', blocks: [{ play: [gridFig(o, 2, { go: 0.5 }), gridFig(o, 2, { go: 1 }), gridFig(o, 3)], note: '小さい直角三角形も、同じ割合で変わっている' }], warn: 'ななめの辺を、ます目のたて・よこと同じように数えないこと。' },
        });
        const [m, n] = low(Q(1), k);
        b.add([ctr('#a{△ABC}∽#b{△A′B′C′}'), ctr(`AB:A′B′=${B[0]}:${f(B[0])}=${m}:${n}`)], {
          label: '結んで、たしかめる',
          goal: '3つの頂点を結んで、相似な図形を完成させる',
          desc: `形は同じで、大きさがちがう。対応する辺の長さの比 $${m}:${n}$ が、**相似比**`,
          fresh: true,
          fig: gridFig(o, 3, { side: 0 }),
          quiz: choose('$△ABC$ と $△A′B′C′$ の相似比は？', `$${m}:${n}$`, [[`$${n}:${m}$`, '$△ABC$ のほうを、先に書こう'], [`$${m}:${m + n}$`, '$AB$ と $A′B′$ の、ます目の数をくらべよう'], [`$${m * m}:${n * n}$`, 'くらべるのは、辺の長さ。広さではないよ']]),
        });
        return b.done({ answer: `$B′$ は $A′$ から右へ $${f(B[0])}$ ます、$C′$ は右へ $${f(C[0])}$ ます・上へ $${f(C[1])}$ ます`, check: `$BC$ と $B′C′$ もくらべると、よこは $${Math.abs(B[0] - C[0])}$ ますと $${f(Math.abs(B[0] - C[0]))}$ ます、たては $${C[1]}$ ますと $${f(C[1])}$ ます。どちらも、同じ割合で変わっている。`, doneGoal: '相似な三角形がかけた！' });
      },
    };
  },
};

/* ---- 点 O を中心に、何倍かする ---- */

/** O から見た A、B、C の場所（図の単位）と、倍率（反対側なら負）から、紙の上の場所を決める */
class Rays {
  readonly O: P2;
  readonly P: P2[];
  readonly R: P2[];
  readonly h: number;
  readonly k: number;
  private readonly g: P2;
  private readonly gr: P2;
  constructor(a: number, b: number, w: number, k: number) {
    /* 倍率は、図がつぶれない範囲でかく */
    this.k = k > 0 ? (k > 1 ? clamp(k, 1.35, 3) : clamp(k, 0.34, 0.75)) : -clamp(-k, 0.4, 2);
    const A = polar([0, 0], a, w * 0.62),
      B = polar([0, 0], b, -w * 0.38),
      C = polar([0, 0], Math.max(a, b) * (k > 0 && k < 1 ? 1.2 : 1.42), w * 0.2);
    const q = [A, B, C].map((x) => mul(x, this.k));
    const bx = bounds([[0, 0], A, B, C, ...q]);
    const s = Math.min((343 - 56) / (bx.x1 - bx.x0), 190 / (bx.y1 - bx.y0));
    this.h = Math.round((bx.y1 - bx.y0) * s + 54);
    const ox = (343 - (bx.x1 - bx.x0) * s) / 2;
    const f = (x: P2): P2 => [ox + (x[0] - bx.x0) * s, 27 + (x[1] - bx.y0) * s];
    this.O = f([0, 0]);
    this.P = [A, B, C].map(f);
    this.R = q.map(f);
    this.g = centroid(this.P);
    this.gr = centroid(this.R);
  }
  /** ray：光ののび（0〜1）、img：頂点が動いたぐあい（0〜1）、n：うつした頂点の数 */
  fig(o: { ray?: number; img?: number; tri?: boolean; labs?: SLab[]; dims?: { to: number; img?: boolean; v: string; pen?: Pen; off?: number; from?: 'O' | 'P' }[]; hot?: number; hideO?: boolean; alt?: string }): Scene {
    const els: El[] = [];
    const { O, P, R } = this;
    const ray = o.ray ?? 0,
      img = o.img ?? -1;
    if (ray > 0)
      P.forEach((p, i) => {
        const far = this.k > 1 ? R[i] : p;
        const end = add(O, mul(sub(far, O), 1 + 12 / Math.max(20, dist(far, O))));
        els.push(seg(`r${i}`, O, lerpP(O, end, ray), { pen: 'g', w: 1.6, dash: true, enter: 'none' }));
        if (this.k < 0) els.push(seg(`s${i}`, O, lerpP(O, add(O, mul(sub(R[i], O), 1.06)), ray), { pen: 'g', w: 1.6, dash: true, enter: 'none' }));
      });
    els.push(poly('p', P, { pen: 'a', fill: 0.17, w: 2.8, enter: 'none' }));
    const from = this.k > 0 ? P : P.map(() => O);
    const M = R.map((r, i) => lerpP(from[i], r, Math.max(0, img)));
    if (o.tri) els.push(poly('q', M, { pen: 'b', fill: 0.17, w: 2.8, enter: 'none' }));
    const nm = (id: string, p: P2, v: string, c: P2, pen: Pen): El => {
      const r = (dirOf(c, p) * Math.PI) / 180;
      return txt(id, p, v, { dx: clamp(p[0] + 14 * Math.cos(r), 11, 332) - p[0], dy: p[1] - clamp(p[1] + 14 * Math.sin(r), 9, this.h - 9), pen, size: 15, box: true, enter: 'none' });
    };
    const vs = [...P.map((p, i) => nm(`vp${i}`, p, AB1[i], this.g, 'a')), ...(img >= 0.6 ? M.map((p, i) => nm(`vq${i}`, p, AB2[i], this.gr, 'b')) : [])];
    const tag = (id: string, a: P2, b: P2, l: { v: string; pen?: Pen }, c: P2): void => {
      els.push(seg(`${id}l`, a, b, { pen: l.pen ?? 'c', w: 5, enter: 'fade' }));
      if (!l.v) return;
      /* 2つの三角形がかさなっていると、辺の長さが、もう1つの三角形の頂点の名前にかさなることがある。辺にそって、あいている所へずらす */
      const cand = [id === 'LAB' && Math.abs(this.k) < 1 && this.k > 0 ? 0.26 : 0.5, 0.5, 0.36, 0.64, 0.24, 0.76].map((at) => sideTag(`${id}t`, a, b, l.v, c, { pen: l.pen ?? 'c', at }));
      els.push(cand.find((e) => !vs.some((v) => hit(e, v))) ?? cand[0]);
    };
    for (const l of o.labs ?? []) {
      const im = l.s.includes('′'),
        g = im ? M : P,
        [x, y] = l.s.replace(/′/g, '').split('').map((c) => 'ABC'.indexOf(c));
      tag(`L${l.s}`, g[x], g[y], l, im ? this.gr : this.g);
    }
    for (const d of o.dims ?? []) {
      const e = (d.img ? M : P)[d.to];
      const s = d.from === 'P' ? P[d.to] : O;
      els.push(dim(`D${d.to}${d.img ? 'q' : 'p'}`, s, e, d.v, { off: d.off ?? 16, pen: d.pen ?? 'c' }));
    }
    if (!o.hideO) els.push(dotp('O', O, { pen: 'e', r: 5 }), txt('vO', O, 'O', { dx: this.k > 0 ? -13 : 0, dy: this.k > 0 ? 4 : 16, pen: 'e', size: 15 }));
    els.push(...vs.slice(0, 3));
    if (img >= 0) M.forEach((p, i) => els.push(dotp(`dq${i}`, p, { pen: 'b', r: 4, ...(o.hot === i ? { hot: true } : {}) })));
    els.push(...vs.slice(3));
    return sheet(this.h, o.alt ?? '点 O から、三角形 ABC の頂点を通る直線をひき、相似な三角形をかいた図', els);
  }
}
/** OA、OB、AB から、角 AOB */
const angO = (a: number, b: number, c: number): number => (Math.acos(clamp((a * a + b * b - c * c) / (2 * a * b), -1, 1)) * 180) / Math.PI;

const SIDE = { name: 'かく側', items: [{ v: 'same', t: '同じ側' }, { v: 'opp', t: '反対側' }] };
interface Ce {
  k: Rat;
  a: Rat;
  b: Rat;
  c: Rat;
  opp: boolean;
  r: Rays;
}
function readCen(v: Vals): Ce {
  const opp = rOpt(v, 0, ['same', 'opp'] as const) === 'opp';
  const k = rNum(v.f[0], '倍率', { pos: true, max: 10 }),
    [a, b, c] = ['OA', 'OB', 'AB'].map((n, i) => rLen(v, i + 1, n));
  if (same(k, Q(1)) && !opp) throw new UserError('1倍だと、もとの三角形と同じ所に重なります。1 とちがう数にしてください');
  if (k.d > 20) throw new UserError('倍率の分母は、20 までにしてください');
  if (!less(c, qadd(a, b)) || !less(a, qadd(b, c)) || !less(b, qadd(a, c))) throw new UserError('OA、OB、AB の長さでは、三角形 OAB ができません。1つの辺が、ほかの2つの和より短くなるようにしてください');
  const [x, y, z] = [a, b, c].map(qnum);
  const u = clamp(y / x, 0.62, 1.6);
  return { k, a, b, c, opp, r: new Rays(10, 10 * u, clamp(angO(x, y, z), 26, 80), opp ? -qnum(k) : qnum(k)) };
}
const cen: Part = {
  kind: {
    k: 'cen',
    name: '点 O を中心に何倍',
    group: G4,
    sub: '相似の中心から頂点をうつす',
    form: '点 O を相似の中心として、△ABC を {0} 倍した\n△A′B′C′ を、O について {a} にかく\nOA = {1} cm、OB = {2} cm\nAB = {3} cm',
    f: [{ name: '倍率', ops: './', size: 's' }, ...['OA', 'OB', 'AB'].map((name) => ({ name, ops: '.', size: 's' as const }))],
    o: [SIDE],
    ex: [vals('cen', [2, 3, 4, 3], ['same']), vals('cen', ['[1/2]', 8, 6, 6], ['same']), vals('cen', ['1.5', 4, 5, 4], ['opp'])],
    note: '倍率は 2 や 1/2 のように入れる',
    preview: (v) => readCen(v).r.fig({}),
  },
  read(v): Job {
    const o = readCen(v),
      { r, k, a, b: ob, c } = o,
      kt = nodesStr(v.f[0]).includes('/') ? `[${k.n}/${k.d}]` : nv(k);
    const [A1, B1, C1] = [a, ob, c].map((x) => qmul(x, k));
    const where = o.opp ? '反対側' : '同じ側';
    return {
      text: `O を中心に ${nt(k)}倍（${where}） OA=${nt(a)} OB=${nt(ob)} AB=${nt(c)}`,
      ask: { text: `点 $O$ を相似の中心として、$△ABC$ を $${kt}$ 倍した $△A′B′C′$ を、$O$ について $△ABC$ と **${where}** にかく。$OA=${nv(a)}'cm'$、$OB=${nv(ob)}'cm'$、$AB=${nv(c)}'cm'$ のとき、\n(1) $OA′$、$OB′$ の長さを求めてかこう。\n(2) $A′B′$ の長さを求めよう。` },
      start: 'O から頂点を通る直線をひいて、頂点をうつす',
      solve() {
        const b = steps();
        b.start([say(`$O$ を中心に、$${kt}$ 倍（${where}）`)], { label: '図を見る', goal: 'O から頂点を通る直線をひいて、頂点をうつす', desc: '点 $O$ から光を当てて、影を大きくするように、図形を拡大・縮小する', fig: r.fig({}) });
        b.add([say(o.opp ? '直線 $AO$、$BO$、$CO$ を、$O$ の向こうまでひく' : '半直線 $OA$、$OB$、$OC$ をひく')], {
          label: '線をひく',
          goal: 'O と、それぞれの頂点を通る線をひく',
          desc: `うつした頂点は、かならず、この線の上に来る${o.opp ? '。反対側なので、$O$ をこえてのばす' : ''}`,
          fresh: true,
          fig: r.fig({ ray: 1 }),
          tween: (t) => r.fig({ ray: ease(Math.max(0.01, Math.min(1, t / 0.9))) }),
          ms: 1700,
          quiz: choose('はじめに、どんな線をひく？', '点 $O$ と、それぞれの頂点を通る線', [['$△ABC$ の辺をのばした線', '頂点は、点 $O$ を中心にして動くよ'], ['$O$ を通って、辺に平行な線', '頂点 $A$ が動いていく先は、$O$ と $A$ を通る線の上だよ'], ['$O$ から辺にひいた垂線', '頂点 $A$ が動いていく先は、どの線の上かな？']]),
        });
        const dims = (z: 0 | 1 | 2): NonNullable<Parameters<Rays['fig']>[0]['dims']> => [{ to: z, v: nv([a, ob][z] ?? a), pen: 'a', off: !o.opp && less(k, Q(1)) ? 38 : 16 }, { to: z, img: true, v: nv([A1, B1][z] ?? A1), pen: 'e', off: o.opp ? -16 : less(k, Q(1)) ? 16 : 38 }];
        b.add([left(`OA′=${kt}×OA=${kt}×${nv(a)}=#e{${nv(A1)}}`), left(`OB′=${kt}×OB=${kt}×${nv(ob)}=#e{${nv(B1)}}`)], {
          label: '頂点をうつす',
          goal: 'O からの長さを、それぞれ同じ数だけ何倍かする',
          desc: `長さは、いつも **$O$ から** はかる。$C′$ も同じように、$OC′=${kt}×OC$ の所にとる`,
          fresh: true,
          fig: r.fig({ ray: 1, img: 1, dims: dims(0) }),
          tween: (t) => r.fig({ ray: 1, img: ease(Math.min(1, t / 0.9)) }),
          ms: 1900,
          quiz: choose('$OA′$ の長さは？', `$${nv(A1)}'cm'$`, [
            !o.opp && less(Q(1), k) && !same(qmul(a, qadd(k, Q(1))), A1) && [`$${nv(qmul(a, qadd(k, Q(1))))}'cm'$`, '$A$ からはかっていないかな？ 長さは、$O$ からはかるよ'],
            [`$${nv(qadd(a, k))}'cm'$`, 'たすのではなくて、何倍かするよ'],
            [`$${nv(a)}'cm'$`, 'それは $OA$ の長さ。何倍にするのかな？'],
            [`$${nv(qdiv(a, k))}'cm'$`, 'かけるのかな、わるのかな？'],
          ]),
          why: { title: 'なぜ、O からはかるの？', rule: `$O$ からの長さを **どれも同じ $${kt}$ 倍** にすると、図形ぜんたいが、形を変えずに $${kt}$ 倍になる。`, blocks: [{ play: [r.fig({ ray: 1, img: 0, tri: true }), r.fig({ ray: 1, img: 0.5, tri: true }), r.fig({ ray: 1, img: 1, tri: true })], note: '中心から光がのびるように、頂点が動く' }], warn: '$A$ から長さをはからないこと。$AA′$ ではなく、$OA′$ が $OA$ の何倍かを考える。' },
        });
        b.add([ctr('#a{△ABC}∽#b{△A′B′C′}')], {
          label: '結んで完成',
          goal: '3点を結んで、できた図形を見る',
          desc: '対応する頂点を通る直線が、ぜんぶ点 $O$ に集まる。このような場所にあることを **相似の位置** にあるといい、$O$ を **相似の中心** という',
          fresh: true,
          fig: r.fig({ ray: 1, img: 1, tri: true }),
          tween: (t) => r.fig({ ray: 1, img: ease(Math.min(1, t / 0.9)), tri: true }),
          ms: 1800,
          why: { title: 'なぜ、相似になるの？', rule: '$△OAB$ と $△OA′B′$ は、2組の辺の比と、その間の角が等しいので相似。だから $A′B′$ も、$AB$ の同じ倍率になる。', blocks: [{ fig: r.fig({ ray: 1, img: 1, tri: true, labs: [{ s: 'AB', v: '', pen: 'c' }, { s: 'A′B′', v: '', pen: 'c' }] }), note: 'どの辺も同じ倍率なので、形が変わらない。$AB$ と $A′B′$ は平行' }], warn: o.opp ? '反対側にかくと、$180°$ 回した向きになる。それでも、相似である。' : '「相似の位置」は、向きまでそろっている、特別な置き方。' },
        });
        b.add([ctr(`A′B′=${kt}×AB=${kt}×${nv(c)}=#e{${nv(C1)}}`)], {
          label: '辺の長さを求める',
          goal: '相似比から、A′B′ の長さを出す',
          desc: `$O$ からの長さを $${kt}$ 倍したので、辺の長さも $${kt}$ 倍になる`,
          fresh: true,
          fig: r.fig({ ray: 1, img: 1, tri: true, labs: [{ s: 'AB', v: nv(c), pen: 'c' }, { s: 'A′B′', v: nv(C1), pen: 'e' }] }),
          quiz: choose('$A′B′$ の長さは？', `$${nv(C1)}'cm'$`, [[`$${nv(c)}'cm'$`, 'それは $AB$ の長さ。図形ぜんたいが、何倍になったかな？'], [`$${nv(qdiv(c, k))}'cm'$`, 'かけるのかな、わるのかな？'], [`$${nv(qadd(c, k))}'cm'$`, 'たすのではなくて、何倍かするよ']]),
        });
        const [m, n] = low(Q(1), k);
        return b.done({ answer: `$OA′=${nv(A1)}'cm'$、$OB′=${nv(B1)}'cm'$、$A′B′=${nv(C1)}'cm'$`, check: `相似比は $AB:A′B′=${nv(c)}:${nv(C1)}=${m}:${n}$。$OA:OA′=${nv(a)}:${nv(A1)}=${m}:${n}$ と、同じ比になっている！`, doneGoal: '拡大・縮小した図形がかけた！' });
      },
    };
  },
};

/* ---- 相似の中心を見つける ---- */

interface Cf {
  s: Rat;
  t: Rat;
  d: Rat;
  opp: boolean;
  r: Rays;
}
function readFind(v: Vals): Cf {
  const opp = rOpt(v, 0, ['same', 'opp'] as const) === 'opp';
  const [s, t, d] = ['AB', 'A′B′', 'AA′'].map((n, i) => rLen(v, i, n));
  if (!opp && same(s, t)) throw new UserError('AB と A′B′ が同じ長さだと、線が平行になって、同じ側に中心ができません。ちがう長さにしてください');
  const k = qnum(qdiv(t, s));
  return { s, t, d, opp, r: new Rays(10, 9.2, 40, opp ? -k : k) };
}
const cfind: Part = {
  kind: {
    k: 'cfind',
    name: '相似の中心を見つける',
    group: G4,
    sub: '中心からの長さを求める',
    form: '相似の位置にある △ABC と △A′B′C′\nAB = {0} cm、A′B′ = {1} cm\nAA′ = {2} cm\n中心 O が、2つの三角形の {a} にあるとき、OA は？',
    f: ['AB', 'A′B′', 'AA′'].map((name) => ({ name, ops: '.', size: 's' as const })),
    o: [{ name: 'O の場所', items: [{ v: 'same', t: '外' }, { v: 'opp', t: '間' }] }],
    ex: [vals('cfind', [2, 6, 8], ['same']), vals('cfind', [4, 6, 3], ['same']), vals('cfind', [3, 6, 12], ['opp'])],
    preview: (v) => readFind(v).r.fig({ img: 1, tri: true, hideO: true }),
  },
  read(v): Job {
    const { s, t, d, opp, r } = readFind(v);
    const [m, n] = low(s, t);
    const w = opp ? m + n : Math.abs(n - m);
    /* A′ が O と A の間にあるときは、OA の点線を外に出して、A′ の名前にかぶせない */
    const far1 = !opp && n < m ? 38 : 16;
    const all = { img: 1, tri: true } as const;
    const labs: SLab[] = [{ s: 'AB', v: nv(s), pen: 'c' }, { s: 'A′B′', v: nv(t), pen: 'c' }];
    const alt = '相似の位置にある、2つの三角形 ABC と A′B′C′';
    return {
      text: `相似の中心 AB=${nt(s)} A′B′=${nt(t)} AA′=${nt(d)} → OA`,
      ask: { text: `$△ABC$ と $△A′B′C′$ は、相似の位置にある。\n(1) 相似の中心 $O$ を見つけよう。\n(2) $AB=${nv(s)}'cm'$、$A′B′=${nv(t)}'cm'$、$AA′=${nv(d)}'cm'$ のとき、$OA$ の長さを求めよう。${opp ? '\n（$O$ は、$A$ と $A′$ の間にある）' : ''}` },
      start: '対応する頂点を通る線を、ひいてみる',
      solve() {
        const b = steps();
        b.start([left(`AB=${nv(s)}、A′B′=${nv(t)}`), left(`AA′=${nv(d)}`)], { label: '図を見る', goal: '対応する頂点を通る線を、ひいてみる', desc: '2つの三角形は、対応する辺が平行。相似の中心が、どこかにかくれている', fig: r.fig({ ...all, hideO: true, labs, alt }) });
        b.add([say('直線 $AA′$、$BB′$、$CC′$ をひく'), ctr('"3本が交わる点"→#e{"相似の中心"O}')], {
          label: '中心を見つける',
          goal: '対応する頂点どうしを通る線をひく',
          desc: '対応する頂点を通る線は、どれも相似の中心を通る。だから、交わった所が $O$',
          fresh: true,
          fig: r.fig({ ...all, ray: 1 }),
          tween: (u) => r.fig({ ...all, ray: ease(Math.max(0.01, Math.min(1, u / 0.9))) }),
          ms: 1800,
          quiz: choose('相似の中心 $O$ は、どうやって見つける？', '$AA′$ と $BB′$ を通る直線の、交わる点', [['$AB$ と $A′B′$ をのばして、交わる点', '$AB$ と $A′B′$ は平行だから、交わらないよ'], ['$AA′$ のまん中の点', '大きさがちがうので、まん中にはならないよ'], ['$△ABC$ のまん中の点', '対応する頂点を結ぶ線は、どこに集まるかな？']]),
          why: { title: 'なぜ、線が1つの点に集まるの？', rule: '相似の位置は、**1つの点から光を当てて、大きくした（小さくした）** 置き方だから。', blocks: [{ play: [r.fig({ ray: 1, img: 0, tri: true }), r.fig({ ray: 1, img: 0.5, tri: true }), r.fig({ ray: 1, img: 1, tri: true })], note: '線にそって、頂点が動いている' }], warn: '2本ひけば、交わる点は決まる。3本目は、たしかめに使える。' },
        });
        b.add([ctr(`OA:OA′=AB:A′B′=${nv(s)}:${nv(t)}${`${m}` === nv(s) && `${n}` === nv(t) ? '' : `=${m}:${n}`}`)], {
          label: '比になおす',
          goal: 'O からの長さの比を、相似比で表す',
          desc: `$O$ から $A$、$O$ から $A′$ までの長さの比は、相似比と同じ $${m}:${n}$`,
          fresh: true,
          fig: r.fig({ ...all, ray: 1, dims: [{ to: 0, v: `${m}`, pen: 'c', off: far1 }, { to: 0, img: true, v: `${n}`, pen: 'd', off: opp ? -16 : n > m ? 38 : 16 }] }),
          quiz: choose('$OA:OA′$ と同じ比なのは？', '$AB:A′B′$', [['$A′B′:AB$', '$OA$ は、$△ABC$ のほうの長さだよ。順をそろえよう'], ['$AB:AA′$', '相似比は、対応する辺の比だよ'], ['$OA:AA′$', '$AA′$ は、2つの頂点の間の長さだよ']]),
        });
        b.add([ctr(`OA:AA′=${m}:${opp ? `(${m}+${n})` : n > m ? `(${n}-${m})` : `(${m}-${n})`}=${m}:${w}`), ctr(`#e{x}:${nv(d)}=${m}:${w}`)], {
          label: 'AA′ の比を出す',
          goal: '長さの分かっている AA′ と、OA をくらべる',
          desc: `図を見ると、$AA′$ は $${opp ? `${m}+${n}` : n > m ? `${n}-${m}` : `${m}-${n}`}=${w}$ ${w < 10 ? 'つ' : '個'}分。$OA$ を $x$ とおく`,
          fresh: true,
          fig: r.fig({ ...all, ray: 1, dims: opp ? [{ to: 0, v: `${m}`, pen: 'c', off: 16 }, { to: 0, img: true, v: `${n}`, pen: 'd', off: -16 }] : [{ to: 0, v: `${m}`, pen: 'c', off: n > m ? 16 : 38 }, { to: 0, img: true, from: 'P', v: `${w}`, pen: 'e', off: n > m ? 16 : -16 }] }),
          quiz: choose('$AA′$ は、比でいうと何つ分？', `$${w}$ ${w < 10 ? 'つ' : '個'}分`, [[`$${opp ? Math.abs(n - m) || w + 1 : m + n}$ ${(opp ? Math.abs(n - m) || w + 1 : m + n) < 10 ? 'つ' : '個'}分`, opp ? '$O$ は、$A$ と $A′$ の間にあるよ。図で、たすのか、ひくのか見よう' : '$O$ は、外にあるよ。図で、たすのか、ひくのか見よう'], [`$${n}$ ${n < 10 ? 'つ' : '個'}分`, 'それは $OA′$ の分だよ'], [`$${m}$ ${m < 10 ? 'つ' : '個'}分`, 'それは $OA$ の分だよ']].filter((x) => x[0] !== `$${w}$ ${w < 10 ? 'つ' : '個'}分`) as [string, string][]),
          why: { title: 'なぜ、比をたしたりひいたりするの？', rule: '長さが分かっているのは $AA′$ だけ。だから、$AA′$ が **比でいうと何つ分か** を先に出す。', blocks: [{ lines: [ctr(opp ? `AA′=OA+OA′"："${m}+${n}=${w}` : n > m ? `AA′=OA′-OA"："${n}-${m}=${w}` : `AA′=OA-OA′"："${m}-${n}=${w}`)], note: '3つの点は、1本の直線の上にある' }], warn: '$OA′$ と $AA′$ を、取りちがえないこと。はじまりの点を見よう。' },
        });
        const x = prop(b, Q(m), Q(w), d, false, "'cm'", (z) => r.fig({ ...all, ray: 1, dims: [{ to: 0, v: z, pen: 'e', off: far1 }] }), 'OA');
        const far = opp ? qsub(d, x) : n > m ? qadd(x, d) : qsub(x, d);
        return b.done({ answer: `$OA=${nv(x)}'cm'$`, check: `$OA′=${opp ? `${nv(d)}-${nv(x)}` : n > m ? `${nv(x)}+${nv(d)}` : `${nv(x)}-${nv(d)}`}=${nv(far)}'cm'$。$OA:OA′=${nv(x)}:${nv(far)}=${low(x, far).join(':')}$ で、相似比と同じ！`, doneGoal: '相似の中心と、長さが分かった！' });
      },
    };
  },
};

export const CENS: Part[] = [grid, cen, cfind];
export type { Quiz };
