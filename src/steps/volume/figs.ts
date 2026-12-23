/* 立体の図の部品（この単元で使うもの）。立体を描く・底面を正面から見る・底面を積み上げる・ひらく・とかす・水を入れる。
 *
 * 図の大きさは「見やすい形」にとどめる（とても細長い立体は、少しずんぐりさせて描く）。数字は、いつも本当の長さを書く。
 * 図のわく（view と h）は、文字まで全部入るいちばん大きい縮尺を、fit が自動で決める。
 * わくの中に余白もふくめてあるので、図から図へ動くとき、縮尺もなめらかに変わる。 */
import { bounds, centroid, lerpP, RAD, signedArea, type P2 } from '../../figure/geom.ts';
import { arc, circ, curve, dim, dotp, ease, frameAt, labelOf, labelRect, poly, sceneHeight, seg, transform, txt, type El, type Pen, type PolyEl, type Scene, type SegEl, type View } from '../../figure/scene.ts';
import { add3, far3, openCone, openCyl, openPyr, prism, pyramid, solidEls, view3, type Cam, type P3, type Solid, type SolidOpt } from '../../figure/solid.ts';
import { mHeight, mWidth, mx } from '../../math/m.ts';

export type { Solid, Cam, El, P2, P3, Pen, Scene };

/** 角柱・角錐を見る向き（おくが右上へのびる、ノートに描くときの見取図の向き） */
export const CAM3: Cam = { yaw: -27, pitch: 22 };
/** 横にたおした角柱を見る向き（手前の面が、ほとんど本当の形に見える） */
export const CAML: Cam = { yaw: -24, pitch: 21 };
/** まるい立体を見る向き */
export const CAMR: Cam = { yaw: 0, pitch: 20 };
/** 真上・真正面 */
export const TOP: Cam = { yaw: 0, pitch: 90 };
export const FRONT: Cam = { yaw: 0, pitch: 0 };

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** t が a〜b のあいだに 0 → 1 */
export const ramp = (t: number, a: number, b: number): number => clamp((t - a) / (b - a || 1), 0, 1);

/* ---- わくを決める ---- */

const PAD = 7;
const FULL_W = 343;
export interface Frame {
  view: View;
  h: number;
}
interface Lb {
  a: P2;
  b?: P2;
  off: number;
  ox: number;
  oy: number;
  w: number;
  h: number;
  an: 'c' | 'l' | 'r';
}
/** 図の部品がしめる所：座標の点と、文字（大きさは px） */
function extent(els: readonly El[]): { ps: P2[]; ls: Lb[] } {
  const ps: P2[] = [],
    ls: Lb[] = [];
  for (const e of els) {
    switch (e.k) {
      case 'seg':
        ps.push(e.a, e.b);
        break;
      case 'poly':
        ps.push(...e.p);
        break;
      case 'circ': {
        const ry = e.ry ?? e.r;
        ps.push([e.c[0] - e.r, e.c[1] - ry], [e.c[0] + e.r, e.c[1] + ry]);
        break;
      }
      case 'arc': {
        const ry = e.ry ?? e.r;
        for (let i = 0; i <= 12; i++) {
          const a = (e.a0 + ((e.a1 - e.a0) * i) / 12) * RAD;
          ps.push([e.c[0] + e.r * Math.cos(a), e.c[1] + ry * Math.sin(a)]);
        }
        if (e.pie) ps.push(e.c);
        break;
      }
      case 'dot':
        ps.push(e.p);
        break;
      case 'ang':
        ps.push(e.c);
        break;
      case 'txt':
      case 'dim': {
        if (!e.v) break;
        const m = mx(e.v),
          s = e.size ?? 15;
        const w = mWidth(m) * s + 6,
          h = mHeight(m) * s * 1.2;
        if (e.k === 'txt') ls.push({ a: e.p, off: 0, ox: e.dx ?? 0, oy: e.dy ?? 0, w, h, an: e.anchor ?? 'c' });
        else {
          ps.push(e.a, e.b);
          ls.push({ a: e.a, b: e.b, off: e.off ?? 16, ox: 0, oy: 0, w, h, an: 'c' });
        }
        break;
      }
      case 'grid':
        ps.push([e.box.x0, e.box.y0], [e.box.x1, e.box.y1]);
    }
  }
  return { ps, ls };
}
/** 文字まで全部入る、いちばん大きい縮尺のわく。いくつかの図をわたすと、どれも入るわくになる（同じ縮尺で見くらべられる） */
export function frameOf(lists: readonly (readonly El[])[], o: { maxH?: number; minH?: number; maxS?: number } = {}): Frame {
  const { ps, ls } = extent(lists.flat());
  const all: P2[] = [...ps, ...ls.map((l) => l.a)];
  const B = bounds(all);
  const maxH = o.maxH ?? 222,
    minH = o.minH ?? 118;
  const box = (s: number): { x0: number; y0: number; x1: number; y1: number } => {
    /* 線の太さのぶん、2px のゆとり */
    let x0 = B.x0 * s - 2,
      x1 = B.x1 * s + 2,
      y0 = B.y0 * s - 2,
      y1 = B.y1 * s + 2;
    for (const l of ls) {
      let cx = l.a[0] * s + l.ox,
        cy = l.a[1] * s - l.oy;
      if (l.b) {
        const dx = (l.b[0] - l.a[0]) * s,
          dy = (l.b[1] - l.a[1]) * s,
          L = Math.hypot(dx, dy) || 1;
        cx = ((l.a[0] + l.b[0]) / 2) * s - (dy / L) * l.off;
        cy = ((l.a[1] + l.b[1]) / 2) * s + (dx / L) * l.off;
      }
      const lx = l.an === 'l' ? cx : l.an === 'r' ? cx - l.w : cx - l.w / 2;
      x0 = Math.min(x0, lx);
      x1 = Math.max(x1, lx + l.w);
      y0 = Math.min(y0, cy - l.h / 2);
      y1 = Math.max(y1, cy + l.h / 2);
    }
    return { x0, y0, x1, y1 };
  };
  const aw = FULL_W - 2 * PAD,
    ah = maxH - 2 * PAD;
  let lo = 0.0001,
    hi = o.maxS ?? 4000 / Math.max(B.x1 - B.x0, B.y1 - B.y0, 1e-6);
  for (let i = 0; i < 40; i++) {
    const s = (lo + hi) / 2,
      b = box(s);
    if (b.x1 - b.x0 <= aw && b.y1 - b.y0 <= ah) lo = s;
    else hi = s;
  }
  const s = lo,
    b = box(s);
  const h = Math.max(minH, Math.min(maxH, b.y1 - b.y0 + 2 * PAD));
  const ex = (aw - (b.x1 - b.x0)) / 2,
    ey = (h - 2 * PAD - (b.y1 - b.y0)) / 2;
  const x0 = (b.x0 - ex) / s,
    y0 = (b.y0 - ey) / s;
  return { view: { x0, y0, x1: x0 + aw / s, y1: y0 + (h - 2 * PAD) / s }, h };
}
type Els = readonly (El | null | undefined | false | readonly El[])[];
export const flat = (els: Els): El[] => els.flatMap((e) => (!e ? [] : Array.isArray(e) ? (e as El[]) : [e as El]));
/** 図の線を、短い線分に分けて集める（見えないほどうすい線は、のぞく） */
function strokes(els: readonly El[]): [P2, P2][] {
  const out: [P2, P2][] = [];
  const chain = (p: readonly P2[], open: boolean): void => {
    for (let i = 0; i + 1 < p.length; i++) out.push([p[i], p[i + 1]]);
    if (!open && p.length > 2) out.push([p[p.length - 1], p[0]]);
  };
  const oval = (c: P2, r: number, ry: number, a0: number, a1: number): P2[] => Array.from({ length: 25 }, (_, i): P2 => [c[0] + r * Math.cos(lerp(a0, a1, i / 24) * RAD), c[1] + ry * Math.sin(lerp(a0, a1, i / 24) * RAD)]);
  for (const e of els) {
    if ((e.o ?? 1) < 0.4) continue;
    if (e.k === 'seg') out.push([e.a, e.b]);
    else if (e.k === 'poly' && e.line !== false) chain(e.p, !!e.open);
    else if (e.k === 'circ' && e.line !== false) chain(oval(e.c, e.r, e.ry ?? e.r, 0, 360), true);
    else if (e.k === 'arc' && e.line !== false) chain(oval(e.c, e.r, e.ry ?? e.r, e.a0, e.a1), true);
  }
  return out;
}
/** 線分 a-b が、中心 c・はば 2w・高さ 2h の長方形にかかるか */
function hits(a: P2, b: P2, c: P2, w: number, h: number): boolean {
  let t0 = 0,
    t1 = 1;
  for (const [p, d, r] of [[a[0] - c[0], b[0] - a[0], w], [a[1] - c[1], b[1] - a[1], h]]) {
    if (Math.abs(d) < 1e-9) {
      if (Math.abs(p) > r) return false;
      continue;
    }
    const u = (-r - p) / d,
      v = (r - p) / d;
    t0 = Math.max(t0, Math.min(u, v));
    t1 = Math.min(t1, Math.max(u, v));
  }
  return t0 <= t1;
}
/** 線が文字を横切っていると読みにくいので、その文字にだけ、白い下じきをつける */
function plates(f: Frame, els: El[]): El[] {
  const bare = (e: El): boolean => e.k === 'txt' && !e.box && !!e.v && (e.o ?? 1) >= 0.4;
  if (!els.some(bare)) return els;
  const s = scaleOf(f),
    ls = strokes(els).map(([a, b]): [P2, P2] => [[a[0] * s, a[1] * s], [b[0] * s, b[1] * s]]);
  return els.map((e) => {
    if (e.k !== 'txt' || !bare(e)) return e;
    const size = e.size ?? 15,
      w = wide(e.v, size) / 2;
    const c: P2 = [e.p[0] * s + (e.dx ?? 0) + (e.anchor === 'l' ? w : e.anchor === 'r' ? -w : 0), e.p[1] * s - (e.dy ?? 0)];
    return ls.some(([a, b]) => hits(a, b, c, w - 1, size * 0.34)) ? { ...e, box: true } : e;
  });
}
/** 文字の置き場所をさがす順（近い所・もとの大きさから。[右へ, 下へ, 文字の大きさの倍率]） */
const SPOTS = [1, 0.9, 0.8, 0.72]
  .flatMap((k) => [0, -8, 8, -16, 16, -26, 26, -38, 38, -52, 52].flatMap((x) => [0, -8, 8, -16, 16, -26, 26, -38, 38].map((y): [number, number, number] => [x, y, k])))
  .sort((a, b) => Math.hypot(a[0], a[1]) + (1 - a[2]) * 90 - Math.hypot(b[0], b[1]) - (1 - b[2]) * 90);
/** 動いている途中の図を作っているあいだは 1 以上。途中で文字の場所をなおすと、ちらついて見えるので、そのままにする */
let moving = 0;
/** けた数の多い答えなどで、文字がほかの文字に重なったり、わくから出たりしたときに、少しだけ動かすか小さくする。
 *  動かすのは、図の中に大きく書いた「求めた大きさ」（太字）だけ。寸法や点の名前は、場所を変えると意味が変わるので、小さくするだけにする */
function settle(s: Scene): Scene {
  if (moving || !s.els.some((e) => e.k === 'txt' || e.k === 'dim')) return s;
  const H = sceneHeight(s, FULL_W),
    T = transform(s, FULL_W, H);
  type R = ReturnType<typeof labelRect>;
  const rect = (e: El): R | null => {
    const l = labelOf(e, T);
    /* 太字は、見積もりより1割くらい幅が広い */
    return l && l.o > 0.2 ? labelRect(l.bold ? { ...l, w: l.w * 1.1 } : l) : null;
  };
  const area = (r: R): number => (r.x1 - r.x0) * (r.y1 - r.y0);
  /** ほかの文字との重なり（小さいほうの文字の何割か）の、いちばん大きいもの */
  const over = (r: R, i: number): number =>
    rs.reduce((m, q, j) => {
      if (!q || j === i) return m;
      const ox = Math.min(r.x1, q.x1) - Math.max(r.x0, q.x0),
        oy = Math.min(r.y1, q.y1) - Math.max(r.y0, q.y0);
      return ox > 0 && oy > 0 ? Math.max(m, (ox * oy) / Math.min(area(r), area(q))) : m;
    }, 0);
  const out = (r: R, m: number): boolean => r.x0 < m || r.y0 < m || r.x1 > FULL_W - m || r.y1 > H - m;
  const els = [...s.els],
    rs = els.map(rect);
  /** 太字は、少しかかるだけでもよける。ほかの文字は、読めないほど重なったときだけ */
  const bad = (i: number): boolean => {
    const r = rs[i],
      e = els[i];
    return !!r && (out(r, -3) || over(r, i) > (e.k === 'txt' && e.bold ? 0.12 : 0.28));
  };
  if (!els.some((_, i) => bad(i))) return s;
  const fix = (i: number, spots: readonly (readonly [number, number, number])[]): void => {
    const e = els[i];
    if ((e.k !== 'txt' && e.k !== 'dim') || !bad(i)) return;
    for (const [x, y, k] of spots) {
      const size = Math.max(10.5, (e.size ?? 15) * k);
      const c: El = e.k === 'txt' ? { ...e, size, dx: (e.dx ?? 0) + x, dy: (e.dy ?? 0) + y } : { ...e, size };
      const q = rect(c)!;
      if (out(q, 1) || over(q, i) > 0.02) continue;
      els[i] = c;
      rs[i] = q;
      return;
    }
  };
  els.forEach((e, i) => e.k === 'txt' && e.bold && fix(i, SPOTS));
  els.forEach((_, i) => fix(i, [0.9, 0.8, 0.72].map((k) => [0, 0, k] as const)));
  return { ...s, els };
}
/** わくの中に置く */
export const put = (f: Frame, els: Els, alt: string): Scene => {
  const s = settle({ view: f.view, h: f.h, pad: [PAD, PAD, PAD, PAD], els: flat(els), alt });
  return { ...s, els: plates(f, [...s.els]) };
};
/** 1枚だけの図 */
export const fit = (els: Els, alt: string, o: { maxH?: number; minH?: number; maxS?: number } = {}): Scene => put(frameOf([flat(els)], o), els, alt);
export const mixFrame = (a: Frame, b: Frame, t: number): Frame => ({
  view: { x0: lerp(a.view.x0, b.view.x0, t), y0: lerp(a.view.y0, b.view.y0, t), x1: lerp(a.view.x1, b.view.x1, t), y1: lerp(a.view.y1, b.view.y1, t) },
  h: lerp(a.h, b.h, t),
});
export const frameIn = (s: Scene): Frame => ({ view: s.view, h: s.h ?? 200 });
/** 動きの途中で図のふちが切れないように、わくを広げる */
export function ensure(f: Frame, els: readonly El[]): Frame {
  const { ps } = extent(els);
  if (!ps.length) return f;
  const B = bounds(ps),
    v = f.view,
    m = (v.x1 - v.x0) * 0.006;
  return { view: { x0: Math.min(v.x0, B.x0 - m), y0: Math.min(v.y0, B.y0 - m), x1: Math.max(v.x1, B.x1 + m), y1: Math.max(v.y1, B.y1 + m) }, h: f.h };
}
/** 見る向きの、間 */
export const mixCam = (a: Cam, b: Cam, t: number): Cam => ({ yaw: lerp(a.yaw, b.yaw, t), pitch: lerp(a.pitch, b.pitch, t) });
/** 見る向きを from から to へ回しながら、図をかえていく動き。els は、向きと進み（0〜1）から部品を作る。
 *  la・lb は、はじめとおわりの寸法や文字（はじめのものは消え、おわりのものが出てくる） */
export function turning(a: Scene, b: Scene, from: Cam, to: Cam, els: (cam: Cam, e: number) => readonly El[]): Part {
  const skip = new Set(els(to, 1).map((e) => e.id));
  /* 塗りだけの部品は、2重に見えないように、前の図からは持ちこさない */
  const la = a.els.filter((e) => e.k === 'txt' || e.k === 'dim' || (!skip.has(e.id) && !((e.k === 'poly' || e.k === 'circ') && e.line === false))),
    lb = b.els.filter((e) => !skip.has(e.id));
  const A = new Map(a.els.map((e) => [e.id, e]));
  return (u) => {
    if (u >= 1) return b;
    const e = ease(u);
    const body = els(mixCam(from, to, e), e).map((x): El => {
      const y = A.get(x.id);
      return x.k === 'txt' && y?.k === 'txt' ? { ...x, p: lerpP(y.p, x.p, ramp(e, 0, 0.6)), size: lerp(y.size ?? 15, x.size ?? 15, e) } : x;
    });
    const has = new Set(body.map((x) => x.id));
    const o0 = 1 - ramp(u, 0, 0.3),
      o1 = ramp(u, 0.72, 1);
    return put(
      ensure(mixFrame(frameIn(a), frameIn(b), e), body),
      [body, o0 > 0 ? faint(la.filter((x) => !has.has(x.id)), o0).map((x): El => ({ ...x, id: `${x.id}~` })) : null, o1 > 0 ? faint(lb, o1) : null],
      b.alt,
    );
  };
}

/* ---- 動きをつなぐ ---- */

/** 画面は、時間を ease でなめらかにしてから tween にわたす。場面を順につなぐときは、もとの時間にもどす */
const unease = (y: number): number => (y < 0.5 ? Math.cbrt(y / 4) : 1 - Math.cbrt(2 * (1 - y)) / 2);
/** つないだ動きの、時間が p（0〜1）のときの図。なぜ？に、途中の場面をならべるときに使う */
export const still = (tween: ((t: number) => Scene) | undefined, p: number): Scene => settle(tween!(ease(p)));
export type Part = (u: number) => Scene;
/** いくつかの場面を、順につなぐ動き。parts は [長さの割合, 0〜1 の図] */
export function movie(parts: readonly (readonly [number, Part])[]): (t: number) => Scene {
  const sum = parts.reduce((s, p) => s + p[0], 0);
  return (te) => {
    let t = unease(clamp(te, 0, 1)) * sum;
    moving++;
    try {
      for (let i = 0; i < parts.length; i++) {
        const [w, f] = parts[i];
        if (t <= w || i === parts.length - 1) return f(clamp(t / w, 0, 1));
        t -= w;
      }
      return parts[parts.length - 1][1](1);
    } finally {
      moving--;
    }
  };
}
/** 図 a から図 b へ。同じ id の部品はなめらかに動き、ほかは入れかわる */
export const cross =
  (a: Scene, b: Scene): Part =>
  (u) => {
    if (u >= 1) return b;
    const f = frameAt(a, b, u);
    return { view: f.view, h: lerp(a.h ?? 200, b.h ?? 200, ease(u)), pad: b.pad, alt: b.alt, els: f.els.map(({ e, draw }) => (draw < 1 ? ({ ...e, o: (e.o ?? 1) * draw } as El) : e)) };
  };
/* ---- 部品の見た目を、まとめて変える ---- */

type Tone = { pen?: Pen; o?: number; fill?: number; w?: number; hot?: boolean };
/** id が f に合う部品だけ、見た目を変える */
export const tone = (els: readonly El[], f: (id: string) => Tone | null | undefined | false): El[] =>
  els.map((e) => {
    const t = f(e.id);
    if (!t) return e;
    /* 値が undefined の項目は、もとのまま */
    return { ...e, ...Object.fromEntries(Object.entries(t).filter(([, v]) => v !== undefined)) } as El;
  });
/** ぜんぶをうすくする（o をかける） */
export const faint = (els: readonly El[], o: number): El[] => (o >= 1 ? [...els] : els.map((e) => ({ ...e, o: (e.o ?? 1) * o })));


/* ---- 文字 ---- */

/** 線分 a→b の真ん中（at）から、左がわへ d px ずらして置く文字。d が負なら右がわ */
export function beside(id: string, a: P2, b: P2, v: string, d: number, o: { at?: number; pen?: Pen; size?: number; box?: boolean; o?: number; bold?: boolean } = {}): El {
  const { at = 0.5, ...rest } = o;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = -(b[1] - a[1]) / L,
    ny = (b[0] - a[0]) / L;
  /* ななめの線では、字の角が線にかかりやすい。字のはばから、かからない長さを出して、足りなければひろげる（白い下じきつきの字は、線の上に置くのでそのまま） */
  const size = rest.size ?? 15,
    need = rest.box || d === 0 ? 0 : (Math.abs(nx) * wide(v, size)) / 2 + Math.abs(ny) * size * 0.38 + 2.5;
  const k = Math.sign(d) * Math.max(Math.abs(d), need);
  return txt(id, [lerp(a[0], b[0], at), lerp(a[1], b[1], at)], v, { dx: k * nx, dy: -k * ny, size: 15, ...rest });
}
/** 底面の半径の文字を、だ円の手前のふちのすぐ下（立体の外）に置く。小さい図では、線のすぐ下に書くと、ふちの線に重なって読めないため */
export const rimText = (id: string, c: P2, r: number, v: string, o: { size?: number; pen?: Pen; o?: number } = {}): El => txt(id, [c[0] + r / 2, c[1] - r * Math.sin(CAMR.pitch * RAD) * 0.87], v, { pen: 'b', size: 14, dy: 10, ...o });
/** 上の面の半径の文字を、だ円のおくのふちのすぐ上に置く */
export const lidText = (id: string, c: P2, r: number, v: string, o: { size?: number; pen?: Pen; o?: number } = {}): El => txt(id, [c[0] + r / 2, c[1] + r * Math.sin(CAMR.pitch * RAD) * 0.87], v, { pen: 'b', size: 14, dy: -9, ...o });
/** たての線のすぐ左に文字を置くときの、ずらす長さ（字のはばに合わせる） */
export const leftBy = (v: string, size: number = 15): number => -wide(v, size) / 2 - 5;
/** 文字のはば（px） */
export const wide = (v: string, size: number = 15): number => mWidth(mx(v)) * size;
/** わくの縮尺（図の 1 が何 px か） */
export const scaleOf = (f: Frame): number => (FULL_W - 2 * PAD) / (f.view.x1 - f.view.x0);


/* ---- まるい立体（円柱・円錐・円錐の上を切り取った形） ---- */

export interface Look {
  pen?: Pen;
  fill?: number;
}
export interface RoundOpt {
  cam?: Cam;
  /** 底面の中心 */
  at?: P3;
  pen?: Pen;
  w?: number;
  /** 側面・下の面・上の面の塗り */
  side?: Look;
  base?: Look;
  top?: Look;
  /** かくれる線（下の面の後ろがわ）を描かない */
  noBack?: boolean;
  /** 上の面の後ろがわの線：line 実線、dash 点線（上に別の立体がのっている）、none なし */
  lid?: 'line' | 'dash' | 'none';
  /** 全体を点線で描く（くりぬいた所など） */
  dash?: boolean;
}
/** 下の半径 R、上の半径 r、高さ h。R = r なら円柱、r = 0 なら円錐、R = 0 なら、さかさの円錐。
 *  どれも同じ id の組でできているので、ある形から別の形へなめらかに変わる */
export function round(id: string, R: number, r: number, h: number, o: RoundOpt = {}): El[] {
  const cam = o.cam ?? CAMR,
    at = o.at ?? [0, 0, 0],
    pen = o.pen ?? 'k',
    w = o.w ?? 2;
  const sp = Math.sin(cam.pitch * RAD),
    cp = Math.cos(cam.pitch * RAD);
  const b = view3(at, cam),
    t = view3(add3(at, [0, 0, h]), cam);
  /* 側面のふちの線が、上下のだ円にふれる角。真上から見たときなど、ふちが見えないこともある */
  const k = Math.abs(R - r) < 1e-9 ? 0 : h * cp < 1e-9 ? 2 : ((R - r) * sp) / (h * cp);
  const none = Math.abs(k) >= 1;
  const th = none ? Math.sign(k) * 90 : Math.asin(k) / RAD;
  const pB = (a: number): P2 => [b[0] + R * Math.cos(a * RAD), b[1] + R * sp * Math.sin(a * RAD)],
    pT = (a: number): P2 => [t[0] + r * Math.cos(a * RAD), t[1] + r * sp * Math.sin(a * RAD)];
  const N = 30;
  const run = (f: (a: number) => P2, a0: number, a1: number): P2[] => Array.from({ length: N + 1 }, (_, i) => f(lerp(a0, a1, i / N)));
  const out: El[] = [];
  const thin = o.dash ? 1.6 : 1.5;
  if (R > 0 && o.base) out.push(circ(`${id}-bf`, b, R, { ry: R * sp, fill: o.base.fill ?? 0.3, line: false, pen: o.base.pen ?? 'b', enter: 'fade' }));
  if (o.side?.fill !== 0) out.push(poly(`${id}-sf`, [...run(pB, 180 - th, 360 + th), ...run(pT, 360 + th, 180 - th)], { fill: o.side ? (o.side.fill ?? 0.2) : 0.06, line: false, pen: o.side?.pen ?? 'a', enter: 'fade' }));
  if (r > 0 && (o.top || !o.dash)) out.push(circ(`${id}-tf`, t, r, { ry: r * sp, fill: o.top ? (o.top.fill ?? 0.3) : 0.08, line: false, pen: o.top?.pen ?? 'a', enter: 'fade' }));
  if (R > 0) {
    if (!o.noBack) out.push(arc(`${id}-bb`, b, R, th, 180 - th, { ry: R * sp, dash: true, w: thin, pen }));
    out.push(arc(`${id}-bt`, b, R, 180 - th, 360 + th, { ry: R * sp, w: o.dash ? thin : w, pen, ...(o.dash ? { dash: true } : {}) }));
  }
  const L0 = none ? t : pB(180 - th),
    L1 = none ? t : pT(180 - th),
    R0 = none ? t : pB(th),
    R1 = none ? t : pT(th);
  out.push(seg(`${id}-l`, L0, L1, { w: o.dash ? thin : w, pen, ...(o.dash ? { dash: true } : {}) }), seg(`${id}-r`, R0, R1, { w: o.dash ? thin : w, pen, ...(o.dash ? { dash: true } : {}) }));
  if (r > 0) {
    const lid = o.lid ?? 'line';
    if (lid !== 'none') out.push(arc(`${id}-tb`, t, r, 0, 180, { ry: r * sp, w: lid === 'dash' || o.dash ? thin : w, pen, ...(lid === 'dash' || o.dash ? { dash: true } : {}) }));
    out.push(arc(`${id}-tt`, t, r, 180, 360, { ry: r * sp, w: o.dash ? thin : w, pen, ...(o.dash ? { dash: true } : {}) }));
  }
  return out;
}
/** 円錐の、右のふちの線（母線）。上の半径 r の所から下の半径 R の所まで */
export function edgeR(R: number, r: number, h: number, o: { cam?: Cam; at?: P3; left?: boolean } = {}): [P2, P2] {
  const cam = o.cam ?? CAMR,
    at = o.at ?? [0, 0, 0];
  const sp = Math.sin(cam.pitch * RAD),
    cp = Math.cos(cam.pitch * RAD);
  const k = clamp(((R - r) * sp) / (h * cp), -1, 1),
    th = Math.asin(k);
  const b = view3(at, cam),
    t = view3(add3(at, [0, 0, h]), cam),
    m = o.left ? -1 : 1;
  return [
    [t[0] + m * r * Math.cos(th), t[1] + r * sp * Math.sin(th)],
    [b[0] + m * R * Math.cos(th), b[1] + R * sp * Math.sin(th)],
  ];
}
/** 積み上がった1だん1だんの線（まるい立体の手前だけ） */
export const rings = (id: string, r: number, zs: readonly number[], o: { cam?: Cam; at?: P3; pen?: Pen; o?: number } = {}): El[] => {
  const cam = o.cam ?? CAMR;
  return zs.map((z, i) => arc(`${id}-k${i}`, view3(add3(o.at ?? [0, 0, 0], [0, 0, z]), cam), r, 180, 360, { ry: r * Math.sin(cam.pitch * RAD), w: 1.1, pen: o.pen ?? 'b', o: o.o ?? 0.55, enter: 'fade' }));
};

export interface BallOpt {
  cam?: Cam;
  at?: P3;
  pen?: Pen;
  w?: number;
  side?: Look;
  /** 半球の平らな面の塗り */
  flat?: Look;
  /** up 平らな面が下、down 平らな面が上（おわんの形） */
  half?: 'up' | 'down';
  /** 半球の平らな面の、後ろがわの線を点線にする */
  back?: 'line' | 'dash' | 'none';
  dash?: boolean;
}
/** 球・半球（at は中心） */
export function ball(id: string, r: number, o: BallOpt = {}): El[] {
  const cam = o.cam ?? CAMR,
    c = view3(o.at ?? [0, 0, 0], cam),
    e = r * Math.sin(cam.pitch * RAD),
    pen = o.pen ?? 'k',
    w = o.w ?? 2;
  const fill = o.side ? (o.side.fill ?? 0.2) : 0.08,
    fp = o.side?.pen ?? 'a';
  const oval = (rx: number, ry: number, a0: number, a1: number): P2[] => Array.from({ length: 31 }, (_, i) => [c[0] + rx * Math.cos(lerp(a0, a1, i / 30) * RAD), c[1] + ry * Math.sin(lerp(a0, a1, i / 30) * RAD)]);
  const d = o.dash ? { dash: true as const, w: 1.6 } : { w };
  if (!o.half)
    return [
      circ(`${id}-sf`, c, r, { fill, line: false, pen: fp, enter: 'fade' }),
      arc(`${id}-bb`, c, r, 0, 180, { ry: e, dash: true, w: 1.3, pen: 'g' }),
      arc(`${id}-bt`, c, r, 180, 360, { ry: e, w: 1.3, pen: 'g', ...(o.dash ? { dash: true } : {}) }),
      circ(`${id}-t`, c, r, { ...d, pen }),
    ];
  const up = o.half === 'up';
  const back = o.back ?? (up ? 'dash' : 'line');
  return [
    /* 見える曲面：上向きなら、上の半円と手前のだ円のあいだ。下向きなら、手前のだ円より下 */
    poly(`${id}-sf`, up ? [...oval(r, r, 0, 180), ...oval(r, e, 180, 360)] : [...oval(r, r, 180, 360), ...oval(r, e, 360, 180)], { fill, line: false, pen: fp, enter: 'fade' }),
    ...(o.flat ? [circ(`${id}-bf`, c, r, { ry: e, fill: o.flat.fill ?? 0.3, line: false, pen: o.flat.pen ?? 'b', enter: 'fade' as const })] : []),
    ...(back === 'none' ? [] : [arc(`${id}-bb`, c, r, 0, 180, { ry: e, pen, ...(back === 'dash' || o.dash ? { dash: true, w: 1.5 } : { w }) })]),
    arc(`${id}-bt`, c, r, 180, 360, { ry: e, ...d, pen }),
    arc(`${id}-t`, c, r, up ? 0 : 180, up ? 180 : 360, { ...d, pen }),
  ];
}

/* ---- 角柱 ---- */

/** 角柱の図。base は底面（0→1 の辺が手前。0 番は原点）、h は高さ。lie なら横にたおして、底面を手前に向ける */
export class Prism {
  readonly b: P2[];
  readonly h: number;
  readonly lie: boolean;
  readonly cam: Cam;
  /** 弧を細かい線でかいた所（何番の点から何番の点までか） */
  readonly soft?: readonly [number, number];
  constructor(base: readonly P2[], h: number, lie: boolean = false, cam?: Cam, soft?: readonly [number, number]) {
    this.b = [...base];
    this.soft = soft;
    this.h = h;
    this.lie = lie;
    this.cam = cam ?? (lie ? CAML : CAM3);
  }
  /** たおれ具合 phi（0 で立っている、90 でたおれている）のときの、立体の点。z は底面からの高さ */
  p3(p: P2, z: number, phi: number = this.lie ? 90 : 0): P3 {
    const c = Math.cos(phi * RAD),
      s = Math.sin(phi * RAD);
    return [p[0], p[1] * c - z * s, p[1] * s + z * c];
  }
  at(p: P2, z: number, cam: Cam = this.cam, phi?: number): P2 {
    return view3(this.p3(p, z, phi), cam);
  }
  /** 底面を真正面から見る向き */
  get face(): Cam {
    return this.lie ? FRONT : TOP;
  }
  solid(o: { phi?: number; z0?: number; z1?: number } = {}): Solid {
    const z0 = o.z0 ?? 0,
      z1 = o.z1 ?? this.h;
    const s = prism(this.b, z1 - z0, z0);
    return { v: s.v.map((v) => this.p3([v[0], v[1]], v[2], o.phi)), f: s.f };
  }
  els(id: string, o: SolidOpt & { phi?: number; z0?: number; z1?: number } = {}): El[] {
    const { phi, z0, z1, ...rest } = o;
    const out = solidEls(id, this.solid({ phi, z0, z1 }), { cam: this.cam, ...rest });
    return this.soft ? this.smooth(id, out, rest.cam ?? this.cam, phi, z0 ?? 0, z1 ?? this.h) : out;
  }
  /** 弧の所を、なめらかなまがった面にする：たての辺は輪郭だけをのこし、細かい面と線は、つながったもの1つにまとめる */
  private smooth(id: string, els: readonly El[], cam: Cam, phi: number | undefined, z0: number, z1: number): El[] {
    const [s, e] = this.soft!,
      n = this.b.length,
      vis = new Set(this.seen(cam, phi)),
      by = new Map(els.map((x) => [x.id, x])),
      gone = new Set<string>();
    const at = (i: number, z: number): P2 => this.at(this.b[i % n], z, cam, phi);
    const key = (i: number, j: number, up: boolean): string => {
      const [a, b] = [i % n, j % n].sort((x, y) => x - y);
      return `${id}-e${a + (up ? n : 0)}-${b + (up ? n : 0)}`;
    };
    /* たての辺：見える面と見えない面のさかいだけが、輪郭になる */
    for (let i = s + 1; i < e; i++) if (vis.has(i - 1) === vis.has(i)) gone.add(`${id}-e${i}-${i + n}`);
    const lines: El[] = [],
      sides = new Map<string, El>();
    /* 同じ見え方がつづく所を、1つにまとめる */
    const runs = (same: (i: number) => string, put: (i: number, j: number) => void): void => {
      for (let i = s; i < e; ) {
        let j = i + 1;
        while (j < e && same(j) === same(i)) j++;
        put(i, j);
        i = j;
      }
    };
    const span = (i: number, j: number): number[] => Array.from({ length: j - i + 1 }, (_, k) => i + k);
    for (const up of [false, true]) {
      const get1 = (i: number): SegEl | undefined => by.get(key(i, i + 1, up)) as SegEl | undefined;
      runs(
        (i) => `${!!get1(i)}${!!get1(i)?.dash}`,
        (i, j) => {
          const g = get1(i);
          for (let k = i; k < j; k++) gone.add(key(k, k + 1, up));
          if (g) lines.push(curve(`${id}-${up ? 'ct' : 'cb'}${i}`, span(i, j).map((k) => at(k, up ? z1 : z0)), { w: g.w, dash: g.dash, pen: g.pen }));
        },
      );
    }
    runs(
      (i) => `${by.has(`${id}-f${i + 2}`)}${vis.has(i)}`,
      (i, j) => {
        const g = by.get(`${id}-f${i + 2}`) as PolyEl | undefined;
        for (let k = i + 1; k < j; k++) gone.add(`${id}-f${k + 2}`);
        if (g) sides.set(g.id, { ...g, p: [...span(i, j).map((k) => at(k, z0)), ...span(i, j).reverse().map((k) => at(k, z1))] });
      },
    );
    return [...els.filter((x) => !gone.has(x.id)).map((x) => sides.get(x.id) ?? x), ...lines];
  }
  /** 手前に見えている側面の辺（番号 i は、底面の辺 i→i+1） */
  private seen(cam: Cam, phi?: number): number[] {
    const n = this.b.length;
    return this.b.map((_, i) => i).filter((i) => {
      const j = (i + 1) % n;
      const q = [this.at(this.b[i], 0, cam, phi), this.at(this.b[j], 0, cam, phi), this.at(this.b[j], this.h, cam, phi), this.at(this.b[i], this.h, cam, phi)];
      let s = 0;
      q.forEach((p, k) => {
        const r = q[(k + 1) % 4];
        s += p[0] * r[1] - p[1] * r[0];
      });
      return s > 1e-9;
    });
  }
  /** 積み上がった1だん1だんの線 */
  layers(id: string, zs: readonly number[], o: { pen?: Pen; o?: number; cam?: Cam } = {}): El[] {
    const cam = o.cam ?? this.cam,
      vis = this.seen(cam),
      n = this.b.length;
    const [s, e] = this.soft ?? [0, 0],
      look = { w: 1.1, pen: o.pen ?? 'b', o: o.o ?? 0.55, enter: 'fade' } as const;
    const arcs = vis.filter((i) => i >= s && i < e);
    return zs.flatMap((z, k): El[] => [
      ...vis.filter((i) => i < s || i >= e).map((i) => seg(`${id}-k${k}x${i}`, this.at(this.b[i], z, cam), this.at(this.b[(i + 1) % n], z, cam), look)),
      /* 弧の所は、1本のまがった線でかく（見える所は、ひとつながり） */
      ...(arcs.length ? [curve(`${id}-k${k}s`, [...arcs, arcs[arcs.length - 1] + 1].map((i) => this.at(this.b[i % n], z, cam)), look)] : []),
    ]);
  }
}
/** 何だんに分けて見せるか：1 cm ずつ（多すぎるときは、まとめて）。disp は図の高さ、real は本当の高さ */
export function levels(real: number, disp: number, max: number = 10): number[] {
  if (real <= 1) return [];
  let s = 1;
  while (real / s > max) s = s === 1 ? 2 : s === 2 ? 5 : s * 2;
  const out: number[] = [];
  for (let z = s; z < real - 1e-9; z += s) out.push((z / real) * disp);
  return out;
}

/* ---- 角錐 ---- */

export interface PyrOpt extends SolidOpt {
  /** 上を切り取る割合（1 なら切らない。0 に近いほど、下だけが残る） */
  cut?: number;
}
/** 角錐の図。cut をつけると、高さの cut の所で切った下の部分（頂点が底面と同じ形に広がる） */
export function pyrEls(id: string, base: readonly P2[], apex: P3, o: PyrOpt = {}): El[] {
  return solidEls(id, pyramid(base, apex), { cam: CAM3, ...o });
}
/** 上の面の大きさが k 倍（0〜1）の、角錐台。k = 0 で角錐、k = 1 で角柱。体積が等しいまま形を変える「とかす動き」に使う */
export function frusEls(id: string, base: readonly P2[], h: number, k: number, o: SolidOpt = {}): El[] {
  const g = centroid(base),
    n = base.length;
  const s: Solid = {
    v: [...base.map((p): P3 => [p[0], p[1], 0]), ...base.map((p): P3 => [g[0] + (p[0] - g[0]) * k, g[1] + (p[1] - g[1]) * k, h])],
    f: [Array.from({ length: n }, (_, i) => n - 1 - i), Array.from({ length: n }, (_, i) => n + i), ...Array.from({ length: n }, (_, i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i])],
  };
  return solidEls(id, s, { cam: CAM3, ...o });
}
/** とかしても体積が変わらないように、上の大きさ k のときの高さ（もとの高さ h の錐から） */
export const meltH = (h: number, k: number): number => h / (1 + k + k * k);

/* ---- 立体を回して置きなおす ---- */

const sub3 = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crs3 = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const uni3 = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mean3 = (a: readonly P3[]): P3 => [a.reduce((s, p) => s + p[0], 0) / a.length, a.reduce((s, p) => s + p[1], 0) / a.length, a.reduce((s, p) => s + p[2], 0) / a.length];
/** 点 p を、原点を通る軸 u（長さ 1）のまわりに、角 q（ラジアン）だけ回す */
export function spin3(p: P3, u: P3, q: number): P3 {
  const c = Math.cos(q),
    s = Math.sin(q),
    d = (p[0] * u[0] + p[1] * u[1] + p[2] * u[2]) * (1 - c),
    x = crs3(u, p);
  return [p[0] * c + x[0] * s + u[0] * d, p[1] * c + x[1] * s + u[1] * d, p[2] * c + x[2] * s + u[2] * d];
}
/** 立体を、P の置き方から Q の置き方へ、形を変えずに回しながら動かす（P と Q は、同じ立体の、同じ順の頂点。はじめの3点は1直線上にない） */
export function rigid(P: readonly P3[], Q: readonly P3[]): (t: number) => P3[] {
  const axes = (a: readonly P3[]): [P3, P3, P3] => {
    const e = uni3(sub3(a[1], a[0])),
      n = uni3(crs3(e, sub3(a[2], a[0])));
    return [e, crs3(n, e), n];
  };
  const A = axes(P),
    B = axes(Q);
  const m = (i: number, j: number): number => B[0][i] * A[0][j] + B[1][i] * A[1][j] + B[2][i] * A[2][j];
  const q = Math.acos(clamp((m(0, 0) + m(1, 1) + m(2, 2) - 1) / 2, -1, 1));
  let u: P3 = [m(2, 1) - m(1, 2), m(0, 2) - m(2, 0), m(1, 0) - m(0, 1)];
  if (Math.hypot(...u) < 1e-6) {
    /* ちょうど半回転のときの軸 */
    const cs = [0, 1, 2].map((j): P3 => [m(0, j) + (j === 0 ? 1 : 0), m(1, j) + (j === 1 ? 1 : 0), m(2, j) + (j === 2 ? 1 : 0)]);
    u = cs.reduce((x, y) => (Math.hypot(...y) > Math.hypot(...x) ? y : x));
  }
  u = uni3(u);
  const cp = mean3(P),
    cq = mean3(Q);
  return (t) => P.map((p) => add3(spin3(sub3(p, cp), u, q * t), [lerp(cp[0], cq[0], t), lerp(cp[1], cq[1], t), lerp(cp[2], cq[2], t)]));
}

/* ---- 展開図 ---- */

export interface NetFig {
  els: El[];
  at: Record<string, P2>;
}
/** ふちの線。とじている間は、側面のつなぎ目が見えないので、輪郭の線をたす（ひらくと消える） */
const rimOf = (els: readonly El[], id: string): readonly P2[] => {
  const e = els.find((x) => x.id === id);
  return e && e.k === 'poly' ? e.p : [];
};
export function netCyl(id: string, r: number, h: number, t: number, o: { open?: boolean } = {}): NetFig {
  const N = openCyl(id, r, h, t, o);
  const lo = rimOf(N.els, `${id}-lo`),
    hi = rimOf(N.els, `${id}-hi`);
  let l = 0,
    m = 0;
  lo.forEach((p, i) => {
    if (p[0] < lo[l][0]) l = i;
    if (p[0] > lo[m][0]) m = i;
  });
  const vis = 1 - ramp(t, 0.12, 0.4);
  return { els: [...N.els, ...(vis > 0 ? [seg(`${id}-ol`, lo[l], hi[l], { pen: 'a', w: 1.8, o: vis }), seg(`${id}-or`, lo[m], hi[m], { pen: 'a', w: 1.8, o: vis })] : [])], at: N.at };
}
export function netCone(id: string, r: number, l: number, t: number, o: { open?: boolean } = {}): NetFig {
  const N = openCone(id, r, l, t, o);
  const rim = rimOf(N.els, `${id}-rim`),
    a = N.at.a;
  let li = 0,
    ri = 0;
  const dir = (p: P2): number => Math.atan2(p[0] - a[0], a[1] - p[1]);
  rim.forEach((p, i) => {
    if (dir(p) < dir(rim[li])) li = i;
    if (dir(p) > dir(rim[ri])) ri = i;
  });
  const vis = 1 - ramp(t, 0.12, 0.4);
  return { els: [...N.els, ...(vis > 0 ? [seg(`${id}-ol`, a, rim[li], { pen: 'a', w: 1.8, o: vis }), seg(`${id}-or`, a, rim[ri], { pen: 'a', w: 1.8, o: vis })] : [])], at: N.at };
}
/** 角柱の側面を、よこ1列にひらく。底面の 0→1 の辺の上の面は、動かない。
 *  へこみのある形（階段の形）もひらけるように、曲がる向きを左右どちらも見る（solid.ts の openTube は、へこみの無い形だけ） */
export function netTube(id: string, base: readonly P2[], h: number, t: number, cam0: Cam = CAM3, soft?: readonly [number, number]): NetFig {
  const n = base.length;
  const cam: Cam = { yaw: cam0.yaw * (1 - t), pitch: cam0.pitch * (1 - t) };
  const L = base.map((p, i) => Math.hypot(base[(i + 1) % n][0] - p[0], base[(i + 1) % n][1] - p[1]));
  const dir = base.map((p, i) => Math.atan2(base[(i + 1) % n][1] - p[1], base[(i + 1) % n][0] - p[0]));
  const pts: P2[] = [base[0], base[1]];
  let a = 0;
  for (let i = 1; i < n; i++) {
    let turn = dir[i] - dir[i - 1];
    while (turn <= -Math.PI) turn += 2 * Math.PI;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    a += turn * (1 - t);
    const q = pts[pts.length - 1];
    pts.push([q[0] + L[i] * Math.cos(a), q[1] + L[i] * Math.sin(a)]);
  }
  const w = (Math.PI / 2) * t;
  const fs: { id: string; pen: Pen; p: P3[] }[] = [];
  const wall = (i: number, j: number): P3[] => {
    const u = pts.slice(i, j + 1);
    return [...u.map((p): P3 => [p[0], p[1], 0]), ...[...u].reverse().map((p): P3 => [p[0], p[1], h])];
  };
  const [s0, s1] = soft ?? [0, 0];
  const front = (i: number): boolean => signedArea(wall(i, i + 1).map((p) => view3(p, cam))) > 0;
  for (let i = 0; i < n; ) {
    /* 弧の所は、同じ向きに見える面を1つにまとめて、まがった面にする */
    let j = i + 1;
    if (i >= s0 && i < s1) while (j < Math.min(s1, n) && front(j) === front(i)) j++;
    fs.push({ id: `${id}-s${i}`, pen: 'a', p: wall(i, j) });
    i = j;
  }
  fs.push(
    { id: `${id}-b`, pen: 'b', p: base.map((p): P3 => [p[0], p[1] * Math.cos(w), -p[1] * Math.sin(w)]) },
    { id: `${id}-t`, pen: 'b', p: base.map((p): P3 => [p[0], p[1] * Math.cos(w), h + p[1] * Math.sin(w)]) },
  );
  const z = (f: { p: P3[] }): number => f.p.reduce((s, p) => s + far3(p, cam), 0) / f.p.length;
  fs.sort((x, y) => z(y) - z(x));
  return { els: fs.map((f) => poly(f.id, f.p.map((p) => view3(p, cam)), { pen: f.pen, fill: 0.16, w: 1.8 })), at: {} };
}
export const netPyr = (id: string, base: readonly P2[], apex: P3, t: number, cam: Cam = CAM3): NetFig => openPyr(id, base, apex, t, { yaw: cam.yaw, pitch: cam.pitch });

/** 展開図の側面だけ・底面だけの色を変える */
export const netTone = (els: readonly El[], id: string, o: { side?: Tone; base?: Tone }): El[] =>
  tone(els, (x) => {
    if (!x.startsWith(`${id}-`)) return null;
    const n = x.slice(id.length + 1);
    if (n === 'b' || n === 't') return o.base;
    /* 塗るのは、側面の面（s0, s1, …）だけ。ふちの線は、こさだけをそろえる */
    return /^s\d+$/.test(n) ? o.side : { o: o.side?.o };
  });

export { add3, far3, prism, pyramid, solidEls, sub3, arc, bounds, lerpP, RAD, centroid, circ, curve, dim, dotp, ease, poly, seg, txt, view3 };
