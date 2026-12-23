/* 座標平面の図で、文字（点の名前・式の名札・階段の「＋○」）を、線や点やほかの文字にかさならない所へ置く道具。
 * どんな数が入っても読める図にするために、一次関数の単元で作ったものを、どの関数の単元でも使えるようにした。画面には依存しない。
 *
 *   const g = fitPlane([[0, 0], [3, 7]]);                         点がぜんぶ入る、ちょうどよい座標平面（Plane）
 *   const curve = [g.parab('f', 0.5)];                            グラフ（graph.ts の部品。parab・fn は1つ、line・hyper は配列で返る）
 *   const s = spotAt(g, [3, 7], '(3," "7)', AROUND, curve);       点の名札の置き場所 { dx, dy, anchor }。curve をよける
 *   txt('p', [3, 7], '(3," "7)', { ...s, size: 14 })              → そこに置く（ptTag なら、この2つを1回で）
 *   ptTag(g, 'p', [3, 7], '(3," "7)', { avoid: curve })
 *   spotsAt(g, [{ p, v, cands: AROUND, avoid }, …])               いくつかの名札を、たがいにもかさならないように、まとめて
 *   nameLine(g, 'n', { a: 2, b: 1 }, 'y=2x+1', { avoid })         直線 y＝ax＋b の名前（式）を、直線のそばに
 *   nameCurve(g, 'n', curve, 'y=[1/2]x^2', { avoid })             曲線（放物線・双曲線・折れ線）の名前を、曲線のそばに
 *   offAxis(els, scaleOf(g))・neat(els, make)                     階段（funcfig の stairsOn）の「＋○」を、軸や名札からずらす
 *
 * avoid には、よけてほしい部品（線・点・文字）を、そのまま渡す。順番は、大事な文字から先に置くとよい。 */
import { qnum } from '../math/num.ts';
import type { Rat } from '../core/rational.ts';
import { mWidth, mx } from '../math/m.ts';
import { Plane, planeFor } from './graph.ts';
import { BASE_W, sceneHeight, sceneProblems, transform, txt, type El, type P2, type Pen, type Scene, type Tr } from './scene.ts';

/** 点がぜんぶ入る座標平面。小さい数のときは、方眼が正方形に近くなるようにする（傾きが、見た目どおりになるように）。
 *  tall は、分数の数（たてに長い）を下に書く点。図の下のふちで切れないように、その下をあける */
export function fitPlane(pts: readonly P2[], o: { h?: number; least?: number; leastY?: number; tall?: readonly P2[] } = {}): Plane {
  let g = planeOf(pts, o);
  const { h } = g;
  for (let i = 0; i < 6 && (o.tall ?? []).some((p) => px(g).y(p) + 40 > h); i++) g = new Plane({ x: [g.x0, g.x1], y: [g.y0 - g.sy, g.y1], sx: g.sx, sy: g.sy, h });
  return g;
}
/** x の変域の端 xs と、y の変域の端 ys のうち、分数で書くものの、軸の上の場所（fitPlane の tall に渡す） */
export const tallOn = (N: (q: Rat) => string, xs: readonly Rat[], ys: readonly Rat[]): P2[] => [...xs.filter((q) => N(q).includes('[')).map((): P2 => [0, 0]), ...ys.filter((q) => N(q).includes('[')).map((q): P2 => [0, qnum(q)])];
function planeOf(pts: readonly P2[], o: { h?: number; least?: number; leastY?: number }): Plane {
  const h = o.h ?? 250,
    W = 301,
    H = h - 36;
  const lo = (i: 0 | 1): number => Math.floor(Math.min(0, ...pts.map((p) => p[i])) + 1e-9) - 1,
    hi = (i: 0 | 1): number => Math.ceil(Math.max(0, ...pts.map((p) => p[i])) - 1e-9) + 1;
  let [x0, x1, y0, y1] = [lo(0), hi(0), lo(1), hi(1)];
  if (y1 - y0 <= 17 && x1 - x0 <= 24) {
    const u = Math.min(W / Math.max(o.least ?? 10, x1 - x0), H / Math.max(o.leastY ?? 8, y1 - y0));
    const grow = (a: number, b: number, n: number): [number, number] => {
      /* 足りない分を、せまいほうの側から1つずつ広げる */
      while (b - a < n) {
        if (-a < b) a--;
        else b++;
      }
      return [a, b];
    };
    [x0, x1] = grow(x0, x1, Math.floor(W / u + 1e-9));
    [y0, y1] = grow(y0, y1, Math.floor(H / u + 1e-9));
    return new Plane({ x: [x0, x1], y: [y0, y1], sx: 1, sy: 1, h });
  }
  return planeFor(pts, { h, least: 6, cx: 11, cy: 10 });
}
const TR = new WeakMap<Plane, Tr>();
/** 座標 → 図の px（文字の置き場所を決めるのに使う） */
export function px(g: Plane): Tr {
  let t = TR.get(g);
  if (!t) {
    const s = g.scene([], '');
    t = transform(s, BASE_W, sceneHeight(s, BASE_W));
    TR.set(g, t);
  }
  return t;
}
/** 図の中の文字・点・線が、画面のどこに出るか（px の四角のならび）。線は、こまかく区切った点で表す */
export function boxesOf(g: Plane, e: El): [number, number, number, number][] {
  const T = px(g);
  if (e.k === 'dot') return [[T.x(e.p) - 7, T.y(e.p) - 7, T.x(e.p) + 7, T.y(e.p) + 7]];
  if (e.k === 'seg') {
    const n = 40;
    return Array.from({ length: n + 1 }, (_, i) => {
      const q: P2 = [e.a[0] + ((e.b[0] - e.a[0]) * i) / n, e.a[1] + ((e.b[1] - e.a[1]) * i) / n];
      return [T.x(q) - 2, T.y(q) - 2, T.x(q) + 2, T.y(q) + 2];
    });
  }
  if (e.k === 'poly') {
    const ps = !e.open ? [...e.p, e.p[0]] : e.p,
      out: [number, number, number, number][] = [];
    for (let i = 0; i + 1 < ps.length; i++) {
      const [ax, ay, bx, by] = [T.x(ps[i]), T.y(ps[i]), T.x(ps[i + 1]), T.y(ps[i + 1])],
        n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 6));
      for (let j = 0; j <= n; j++) {
        const x = ax + ((bx - ax) * j) / n,
          y = ay + ((by - ay) * j) / n;
        out.push([x - 2, y - 2, x + 2, y + 2]);
      }
    }
    return out;
  }
  if (e.k !== 'txt' || !e.v) return [];
  const z = e.size ?? 15,
    w = mWidth(mx(e.v)) * z,
    h = z * (e.v.includes('[') ? 2.2 : 1.2),
    X = T.x(e.p) + (e.dx ?? 0),
    Y = T.y(e.p) + (e.dy ?? 0);
  const x0 = e.anchor === 'l' ? X : e.anchor === 'r' ? X - w : X - w / 2;
  return [[x0 - 3, Y - h / 2, x0 + w + 3, Y + h / 2]];
}
/** 点のそばの、文字の置き場所（点からのずれ） */
export interface Spot {
  dx: number;
  dy: number;
  anchor: 'c' | 'l' | 'r';
}
/** 1つの名札：点・文字・置き場所の候補（使いたい順）・よけるもの */
export interface Tag {
  p: P2;
  v: string;
  cands: readonly Spot[];
  avoid?: readonly El[];
  size?: number;
}
type Box = [number, number, number, number];
const meet = (a: Box, b: Box): boolean => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
/** 候補ごとの「置きにくさ」。図のふち・ほかの部品・軸にかかるほど、大きくなる */
function costs(g: Plane, t: Tag): { c: Spot; box: Box; cost: number }[] {
  const T = px(g),
    { avoid = [], size = 14 } = t,
    base = g.scene([], ''),
    /* 軸の名前も、よける */
    all = [...avoid, ...base.els.filter((e) => e.id === 'axxn' || e.id === 'axyn')],
    ng = all.map((e) => boxesOf(g, e)),
    H = sceneHeight(base, BASE_W),
    ox = T.x([0, 0]),
    oy = T.y([0, 0]);
  return t.cands.map((c, i) => {
    const box = boxesOf(g, txt('_', t.p, t.v, { ...c, size }))[0],
      [x0, y0, x1, y1] = box;
    let cost = i * 0.6;
    if (x0 < 3 || x1 > BASE_W - 3 || y0 < 3 || y1 > H - 3) cost += 100;
    /* 文字や点にかさなるのが、いちばん読みにくい。線の上なら、文字の下地で読める */
    ng.forEach((bs, j) => {
      if (bs.some((b) => meet(box, b))) cost += ['seg', 'poly'].includes(all[j].k) ? 6 : 20;
    });
    if ((x0 < ox && x1 > ox) || (y0 < oy && y1 > oy)) cost += 1.5;
    return { c, box, cost };
  });
}
/** 候補の中から、図のふち・ほかの部品（avoid）・軸に、いちばんかからない置き場所をえらぶ。候補は、使いたい順にならべる */
export const spotAt = (g: Plane, p: P2, v: string, cands: readonly Spot[], avoid: readonly El[] = [], size: number = 14): Spot => costs(g, { p, v, cands, avoid, size }).reduce((a, b) => (b.cost < a.cost - 1e-9 ? b : a)).c;
/** いくつかの名札の置き場所を、まとめて決める。1つずつ順に決めると、あとのものの場所が無くなることがあるので、
 *  ぜんぶの組み合わせの中から、たがいにもかさならないものをえらぶ */
export function spotsAt(g: Plane, tags: readonly Tag[]): Spot[] {
  const all = tags.map((t) => costs(g, t));
  let best = all.map((a) => a[0].c),
    m = Infinity;
  const go = (i: number, sum: number, got: { c: Spot; box: Box }[]): void => {
    if (sum >= m - 1e-9) return;
    if (i === all.length) {
      m = sum;
      best = got.map((q) => q.c);
      return;
    }
    for (const a of all[i]) go(i + 1, sum + a.cost + got.filter((q) => meet(q.box, a.box)).length * 20, [...got, a]);
  };
  go(0, 0, []);
  return best;
}
/** 点のまわりの置き場所の候補（左上・右上・右下・左下・右・左・上・下の順） */
export const AROUND: readonly Spot[] = [
  { dx: -8, dy: -12, anchor: 'r' },
  { dx: 8, dy: -12, anchor: 'l' },
  { dx: 8, dy: 14, anchor: 'l' },
  { dx: -8, dy: 14, anchor: 'r' },
  { dx: 13, dy: 0, anchor: 'l' },
  { dx: -13, dy: 0, anchor: 'r' },
  { dx: 0, dy: -18, anchor: 'c' },
  { dx: 0, dy: 19, anchor: 'c' },
];
/** 傾き a の直線の上の点の名札の、置き場所の候補（使いたい順）。右上がりなら左上か右下、右下がりなら右上か左下が、直線からいちばんはなれる */
export function aroundLine(a: number): Spot[] {
  const far: Spot[] = a > 0 ? [{ dx: -8, dy: -11, anchor: 'r' }, { dx: 8, dy: 14, anchor: 'l' }] : [{ dx: 8, dy: -11, anchor: 'l' }, { dx: -8, dy: 13, anchor: 'r' }];
  const near: Spot[] = a > 0 ? [{ dx: 13, dy: 4, anchor: 'l' }, { dx: -13, dy: -3, anchor: 'r' }] : [{ dx: 13, dy: -4, anchor: 'l' }, { dx: -13, dy: 4, anchor: 'r' }];
  const rest: Spot[] = [{ dx: 0, dy: -18, anchor: 'c' }, { dx: 0, dy: 19, anchor: 'c' }, { dx: 10, dy: 15, anchor: 'l' }, { dx: -10, dy: 15, anchor: 'r' }, { dx: 10, dy: -14, anchor: 'l' }, { dx: -10, dy: -14, anchor: 'r' }];
  return [...far, ...near, ...rest];
}
/** 点の名札を、いちばんかさならない所に置く */
export const ptTag = (g: Plane, id: string, p: P2, v: string, o: { avoid?: readonly El[]; size?: number; pen?: Pen; bold?: boolean; cands?: readonly Spot[]; box?: boolean } = {}): El =>
  txt(id, p, v, { ...spotAt(g, p, v, o.cands ?? AROUND, o.avoid ?? [], o.size ?? 14), size: o.size ?? 14, ...(o.pen ? { pen: o.pen } : {}), ...(o.bold ? { bold: true } : {}), ...(o.box === false ? {} : { box: true }) });
/** 座標の 1 が、画面で何 px か（よこ・たて） */
export const scaleOf = (g: Plane): { kx: number; ky: number } => ({ kx: px(g).sx, ky: px(g).sy });
/** 階段の「＋○」が軸の上に来ると、軸の線や名前にかかって読みにくい。そのときは、矢印にそって、軸からはなれるほうへずらす。
 *  k は、座標の 1 が何 px か */
export const offAxis = (els: readonly El[], k: { kx: number; ky: number }): El[] =>
  els.map((e) => {
    if (e.k !== 'txt' || !/-[xy]t$/.test(e.id)) return e;
    const s = els.find((q) => q.id === e.id.slice(0, -1));
    if (!s || s.k !== 'seg') return e;
    if (e.id.endsWith('-yt')) {
      if (Math.abs(e.p[1]) * k.ky > 17) return e;
      const at = (t: number): P2 => [s.a[0], s.a[1] + (s.b[1] - s.a[1]) * t];
      /* 上と下が同じくらいなら、目もりの数字が無い、上のほうにする */
      const far = (q: P2): number => Math.round(Math.abs(q[1]) * 1e4) + (q[1] > 0 ? 0.5 : 0);
      return { ...e, p: [0.24, 0.76].map(at).sort((u, v) => far(v) - far(u))[0] };
    }
    /* よこの矢印が y 軸をまたぐとき：軸で分けた2つのうち、長いほうのまん中へ */
    const half = (mWidth(mx(e.v)) * (e.size ?? 15)) / 2 + 4;
    if (s.a[0] * s.b[0] >= -1e-9 || Math.abs(e.p[0]) * k.kx > half) return e;
    const end = Math.abs(s.b[0]) >= Math.abs(s.a[0]) ? s.b[0] : s.a[0];
    return { ...e, p: [Math.sign(end) * Math.min(Math.abs(end), Math.max(Math.abs(end) / 2, (half + 1) / k.kx)), e.p[1]] };
  });
/** 階段の「＋○」が、軸の名前や点の名前にかさなるときは、矢印の反対がわや、矢印にそった別の所へ動かす。
 *  make は、階段から図を作る関数。かさなりの無い置き方が見つかるまで、順にためす */
export function neat(els: readonly El[], make: (els: El[]) => Scene): El[] {
  const hits = (q: readonly El[]): number => sceneProblems(make([...q])).filter((m) => /-[xy]t「/.test(m)).length;
  let best = [...els],
    m = hits(els);
  if (!m) return best;
  /** 1つの文字の置き方：side は矢印の反対がわ、t は矢印にそった場所（0 が始まり、1 が先） */
  const put = (e: El, side: boolean, t: number | null): El => {
    const s = els.find((q) => q.id === e.id.slice(0, -1));
    if (e.k !== 'txt' || !s || s.k !== 'seg') return e;
    const f = side ? { ...e, dx: -(e.dx ?? 0), dy: -(e.dy ?? 0), ...(e.anchor === 'l' ? { anchor: 'r' as const } : e.anchor === 'r' ? { anchor: 'l' as const } : {}) } : e;
    return t === null ? f : { ...f, p: [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t] };
  };
  const ways = [null, 0.24, 0.76].flatMap((t) => [false, true].map((side) => [side, t] as const));
  for (const x of ways)
    for (const y of ways) {
      const q = els.map((e) => (e.id.endsWith('-xt') ? put(e, ...x) : e.id.endsWith('-yt') ? put(e, ...y) : e)),
        n = hits(q);
      if (!n) return q;
      if (n < m) {
        m = n;
        best = q;
      }
    }
  return best;
}
/** 直線の名前（式）を、直線のそばの、ほかの文字（avoid）や軸にかさならない所に書く。
 *  ふつうは上のはしの近く、low なら下のはしの近くから、場所をさがす */
export function nameLine(g: Plane, id: string, l: { a: number; b: number }, v: string, o: { pen?: Pen; low?: boolean; size?: number; avoid?: readonly El[] } = {}): El[] {
  const s = g.line('_', l.a, l.b)[0];
  if (!s || s.k !== 'seg') return [];
  const T = px(g),
    size = o.size ?? 15,
    w = mWidth(mx(v)) * size + 6,
    tall = v.includes('[') ? 19 : 11;
  const L = 18,
    R = T.x([g.x1, 0]) + 18,
    top = Math.max(T.y([0, g.y1]), Math.min(T.y(s.a), T.y(s.b))) + tall,
    bot = Math.min(T.y([0, g.y0]), Math.max(T.y(s.a), T.y(s.b))) - tall;
  const sl = (T.y(s.b) - T.y(s.a)) / (T.x(s.b) - T.x(s.a) || 1);
  /** その高さ Y のときの、直線の x（px） */
  const xAt = (Y: number): number => T.x(s.a) + (Y - T.y(s.a)) / (sl || 1e-6);
  /* 文字や点にかさなると読めないが、線の上なら下地で読めるので、少しだけゆるす */
  const ng = (o.avoid ?? []).map((e) => ({ bs: boxesOf(g, e), cost: e.k === 'seg' ? 14 : 40 }));
  /* 目もりの数字も、できるだけかくさない */
  for (const e of g.scene([], '').els) if (e.k === 'txt') ng.push({ bs: boxesOf(g, e), cost: /^ax.n$/.test(e.id) ? 40 : 2.5 });
  const ox = T.x([0, 0]),
    oy = T.y([0, 0]);
  const N = 9;
  /** 置き場所の候補（左上の x、まん中の y、えらびにくさ） */
  const cand: [number, number, number][] = [];
  /* 急な直線：線の左どなり・右どなり。文字の上と下の両方で、線から 7px はなす */
  for (let i = 0; i <= N; i++) {
    const Y = o.low ? bot - ((bot - top) * i) / N : top + ((bot - top) * i) / N,
      xs = [xAt(Y - tall), xAt(Y + tall)];
    /* 図のすみに少しだけ見える直線では、すぐ横に点の名前があることも多い。そのときは、もう少し横へはなす */
    for (const far of [0, 36, 72]) for (const X of [Math.min(...xs) - 7 - far - w, Math.max(...xs) + 7 + far]) cand.push([X, Y, i * 0.5 + far / 6]);
  }
  /* ゆるやかな直線：線の上・下。文字の左はしと右はしの両方で、線からはなす */
  const [xl, xr] = [Math.min(T.x(s.a), T.x(s.b)), Math.max(T.x(s.a), T.x(s.b))];
  if (xr - xl > w)
    for (let i = 0; i <= N; i++) {
      const X = xl + ((xr - xl - w) * i) / N,
        ys = [X, X + w].map((t) => T.y(s.a) + (t - T.x(s.a)) * sl),
        far = (sl < 0) === !o.low ? N - i : i;
      for (const gap of [4, 20, 36])
        for (const Y of [Math.min(...ys) - tall - gap, Math.max(...ys) + tall + gap]) if (Y - tall > T.y([0, g.y1]) - 8 && Y + tall < T.y([0, g.y0]) + 8) cand.push([X, Y, far * 0.5 + 0.4 + Math.abs(ys[0] - ys[1]) / 40 + (gap - 4) / 6]);
    }
  let best: [number, number] = [Math.min(R - w, Math.max(L, xAt(top) + 10)), top],
    m = Infinity;
  for (const [X, Y, cost] of cand) {
    if (X < L || X + w > R) continue;
    let c = cost;
    for (const { bs, cost } of ng) if (bs.some((b) => X < b[2] && X + w > b[0] && Y - tall < b[3] && Y + tall > b[1])) c += cost;
    /* 軸をまたぐと、軸が切れて見える。軸の先の矢印には、とくにかからないようにする */
    if (X < ox + 2 && X + w > ox - 2) c += Y - tall < T.y([0, g.y1]) + 14 ? 12 : 5;
    if (Y - tall < oy + 2 && Y + tall > oy - 2) c += X + w > T.x([g.x1, 0]) - 14 ? 12 : 5;
    if (c < m - 1e-9) {
      m = c;
      best = [X, Y];
    }
  }
  return [txt(id, T.inv(best[0], best[1]), v, { anchor: 'l', size, bold: true, box: true, pen: o.pen ?? 'a' })];
}

/** 曲線（放物線・双曲線・折れ線）の名前（式）を、曲線のそばの、ほかの文字（avoid）や軸にかさならない所に書く。
 *  els は、graph.ts の fn・parab・hyper などが返した部品。はしに近い所から、場所をさがす */
export function nameCurve(g: Plane, id: string, curve: El | readonly El[], v: string, o: { pen?: Pen; size?: number; avoid?: readonly El[] } = {}): El[] {
  const els = Array.isArray(curve) ? (curve as readonly El[]) : [curve as El];
  const T = px(g),
    size = o.size ?? 15,
    w = mWidth(mx(v)) * size + 6,
    tall = v.includes('[') ? 19 : 11;
  const L = T.x([g.x0, 0]) - 6,
    R = T.x([g.x1, 0]) + 6,
    top = T.y([0, g.y1]) - 4,
    bot = T.y([0, g.y0]) + 4;
  const self = els.flatMap((e) => boxesOf(g, e)),
    ng = (o.avoid ?? []).map((e) => ({ bs: boxesOf(g, e), cost: e.k === 'txt' || e.k === 'dot' ? 40 : 10 }));
  for (const e of g.scene([], '').els) if (e.k === 'txt') ng.push({ bs: boxesOf(g, e), cost: /^ax.n$/.test(e.id) ? 40 : 2.5 });
  const ox = T.x([0, 0]),
    oy = T.y([0, 0]);
  let best: [number, number] = [R - w, top + tall],
    m = Infinity;
  /* 曲線の上の点を、まばらにとり、その左右・上下を候補にする。図のふちに近い点ほど、名前らしく見える */
  const pick = self.filter((_, i) => i % 4 === 0).map((b): [number, number] => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]).filter(([x, y]) => x > L && x < R && y > top && y < bot);
  for (const [x, y] of pick) {
    const edge = Math.min(y - top, bot - y, x - L, R - x) / 30;
    for (const gap of [9, 22, 40])
      for (const [X, Y] of [[x + gap, y], [x - gap - w, y], [x - w / 2, y - tall - gap], [x - w / 2, y + tall + gap], [x + gap, y - tall], [x - gap - w, y - tall], [x + gap, y + tall], [x - gap - w, y + tall]]) {
        if (X < L || X + w > R || Y - tall < top || Y + tall > bot) continue;
        const hit = (b: readonly number[], pad: number): boolean => X - pad < b[2] && X + w + pad > b[0] && Y - tall - pad / 2 < b[3] && Y + tall + pad / 2 > b[1];
        let c = edge + (gap - 9) / 8;
        if (self.some((b) => hit(b, 3))) c += 60;
        for (const { bs, cost } of ng) if (bs.some((b) => hit(b, 0))) c += cost;
        if (X < ox + 2 && X + w > ox - 2) c += 6;
        if (Y - tall < oy + 2 && Y + tall > oy - 2) c += 6;
        if (c < m - 1e-9) {
          m = c;
          best = [X, Y];
        }
      }
  }
  return [txt(id, T.inv(best[0], best[1]), v, { anchor: 'l', size, bold: true, box: true, pen: o.pen ?? 'a' })];
}
