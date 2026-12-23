/* 2つの図形をならべた図と、重ねる動き（レベル1・2の問題で使う）。
 *
 * 座標は、幅 343 × 高さ h の紙。左下が (0, 0)、1 が画面の 1px。
 * 2つの図形は、同じ番号の頂点どうしが対応する。名前だけをならべかえるので、
 * 「見た目の場所」と「対応する順」がちがう問題（子どもがよくまちがえるもの）を作れる。 */
import { RAD, angleAt, bounds, centroid, dirOf, dist, lerpP, meet, polar, rot, signedArea, triAngles, type P2 } from '../../figure/geom.ts';
import { ang, poly, seg, txt, vtx, type El, type Pen, type Scene, type TxtEl } from '../../figure/scene.ts';
import { softAngles } from '../../figure/anglefig.ts';
import { carryTo } from '../../kit/proof.ts';
import { mWidth, mx } from '../../math/m.ts';

export const FW = 343;

/** 辺につけるもの */
export interface SideMark {
  /** 長さの文字（記法） */
  t?: string;
  pen?: Pen;
  /** 等しい印の数 */
  tick?: number;
  hot?: boolean;
  /** 線を太く色づけする（t や tick だけなら、線の色は変えない） */
  line?: boolean;
}
/** 角につけるもの */
export interface AngMark {
  t?: string;
  pen?: Pen;
  /** 弧の数 */
  n?: number;
  hot?: boolean;
  right?: boolean;
}
export interface Shape2 {
  ps: readonly P2[];
  nm: readonly string[];
  /** 頂点の名前の色 */
  vp?: readonly (Pen | undefined)[];
  /** 辺 i は、頂点 i と i+1 の間 */
  s?: readonly (SideMark | null | undefined)[];
  g?: readonly (AngMark | null | undefined)[];
  pen?: Pen;
  fill?: number;
  /** ぜんぶをうすく */
  o?: number;
  /** 名前を書かない */
  bare?: boolean;
  /** 名前を、この高さのわくの中におさめる（回しながら動かすとき） */
  keep?: number;
  /** 動かしているとき：止まったところの頂点（角の文字の場所を、とちゅうで変えないため） */
  rest?: readonly P2[];
}

/** 角のおうぎ形の大きさ。せまい角ほど大きくする */
const arcR = (w: number, n: number = 1): number => Math.min(30, Math.max(17, 8.5 / Math.sin((Math.min(w, 170) / 2) * RAD))) + 4 * (n - 1);
/** 角の大きさの文字を置く場所。k は二等分線からのずらし（次の頂点のほうへ、角の半分の何倍か）、d は頂点からのはなれ。
 *  小さい図では、となりの角の文字とぶつかる。そこで、向きを少しずらした所や少し遠い所もためして、いちばん重ならない組をえらぶ。
 *  中に入りきらないときだけ、頂点の外がわ（名前のとなり）に出す。
 *  どの文字を出しているかでは変えない（1手ごとに文字の場所が動かないように、ぜんぶの角に文字があるつもりで決める） */
function angSpots(ps: readonly P2[], g: NonNullable<Shape2['g']>, side: Shape2['s']): { k: number; d: number }[] {
  const n = ps.length;
  const V = ps.map((o, i) => {
    const a = ps[(i + n - 1) % n],
      b = ps[(i + 1) % n],
      w = angleAt(a, o, b);
    const e = ang('_', a, o, b),
      mid = (e.a0 + e.a1) / 2,
      to = ((dirOf(o, b) - mid + 540) % 360) - 180;
    /* 文字の幅の半分。まだ「？」のときも、あとで入る数の幅でとっておく */
    const t = g[i]?.t;
    const hw = (Math.max(mWidth(mx(w >= 99.5 ? '100°' : '88°')), t ? mWidth(mx(t)) : 0) * 13) / 2 + 1;
    return { o, w, r: arcR(w), mid, to, hw };
  });
  const G = centroid(ps);
  /* 辺の長さの字の場所（外がわに出すときに、重ならないように） */
  const tags = ps.flatMap((p, i) => {
    const t = side?.[i]?.t;
    if (!t) return [];
    const e = sideLab('_', p, ps[(i + 1) % n], t, G);
    return [{ x: p[0] / 2 + ps[(i + 1) % n][0] / 2 + (e.dx ?? 0), y: p[1] / 2 + ps[(i + 1) % n][1] / 2 - (e.dy ?? 0), w: (mWidth(mx(t)) * 14) / 2 }];
  });
  const at = (i: number, c: { k: number; d: number }): P2 => polar(V[i].o, c.d, V[i].mid + c.k * V[i].to);
  const least = (i: number, k: number): number => {
    const m = (V[i].mid + k * V[i].to) * RAD;
    return Math.min(58, Math.max(V[i].r + 3 + Math.abs(Math.cos(m)) * V[i].hw + Math.abs(Math.sin(m)) * 8, 13.5 / Math.sin((Math.min(V[i].w, 170) / 2) * RAD)));
  };
  /* 線分が、文字のわく（中心 c、半分の幅 w・高さ h）を通るか */
  const hits = (p: P2, q: P2, c: P2, w: number, h: number): boolean => {
    let [t0, t1] = [0, 1];
    for (const [x, d, m] of [[p[0] - c[0], q[0] - p[0], w], [p[1] - c[1], q[1] - p[1], h]]) {
      if (Math.abs(d) < 1e-9) {
        if (Math.abs(x) > m) return false;
        continue;
      }
      const [a, b] = [(-m - x) / d, (m - x) / d];
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
    }
    return t0 < t1;
  };
  const now = V.map((_, i) => ({ k: 0, d: least(i, 0) }));
  const cost = (i: number, c: { k: number; d: number }): number => {
    const p = at(i, c),
      out = Math.abs(c.k) > 1;
    let s = out ? 14 : 3 * Math.abs(c.k) + (c.d - least(i, c.k)) / 7;
    if (out) {
      /* 頂点の名前（重心の反対がわ）と、わくの左右のはし */
      const v = polar(V[i].o, 15.5, dirOf(G, V[i].o));
      if (Math.abs(p[0] - v[0]) < V[i].hw + 8 && Math.abs(p[1] - v[1]) < 16) s += 60;
      if (p[0] - V[i].hw < 1 || p[0] + V[i].hw > FW - 1) s += 200;
      if (tags.some((t) => Math.abs(t.x - p[0]) < t.w + V[i].hw && Math.abs(t.y - p[1]) < 14)) s += 60;
    }
    ps.forEach((q, j) => {
      if (hits(q, ps[(j + 1) % n], p, V[i].hw - 1.5, 5)) s += 90;
      if (j === i) return;
      /* ほかの頂点のほうが近いと、どの角の大きさか分からなくなる */
      if (dist(p, q) < 1.12 * c.d) s += 60;
      const u = at(j, now[j]);
      const ox = V[i].hw + V[j].hw + 2 - Math.abs(p[0] - u[0]),
        oy = 14 - Math.abs(p[1] - u[1]);
      if (ox > 0 && oy > 0) s += 40 + (ox * oy) / 10;
      if (dist(p, q) < V[j].r + 7) s += 5;
    });
    return s;
  };
  for (let pass = 0; pass < 3; pass++)
    V.forEach((_, i) => {
      let best = cost(i, now[i]);
      const C = [0, 0.25, -0.25, 0.5, -0.5].flatMap((k) => [0, 5, 10, 16, 22].map((more) => ({ k, d: least(i, k) + more })));
      /* 外がわ：二等分線の反対の向きから、左右に 45°〜100° ずらした所 */
      for (const a of [45, 60, 80, 100]) for (const g2 of [180 - a, 180 + a]) for (const d of [17, 21, 26, 31]) C.push({ k: g2 / V[i].to, d });
      for (const c of C) {
        const s = cost(i, c);
        if (s < best - 1e-9) {
          best = s;
          now[i] = c;
        }
      }
    });
  return now;
}

/** 図形1つ分の部品 */
export function shapeEls(id: string, f: Shape2): El[] {
  const { ps, nm } = f,
    n = ps.length,
    g = centroid(ps);
  const op = f.o !== undefined && f.o < 1 ? { o: f.o } : {};
  const out: El[] = [poly(`${id}f`, ps, { pen: f.pen ?? 'k', fill: f.fill ?? 0.12, w: 2.2, enter: 'fade', ...op })];
  f.s?.forEach((m, i) => {
    if (!m) return;
    const a = ps[i],
      b = ps[(i + 1) % n];
    if (m.line || m.hot) out.push(seg(`${id}s${i}`, a, b, { pen: m.pen, w: m.hot ? 4.6 : 3.2, enter: 'draw', ...(m.hot ? { hot: true } : {}), ...op }));
    if (m.tick) {
      const e = Math.min(0.3, (3 + 2.3 * m.tick) / dist(a, b));
      out.push(seg(`${id}k${i}`, lerpP(a, b, 0.5 - e), lerpP(a, b, 0.5 + e), { pen: m.pen, tick: m.tick, w: m.hot ? 4.6 : 2.6, enter: 'fade', ...op }));
    }
  });
  const spots = f.g?.some((m) => m?.t) ? angSpots(f.rest ?? ps, f.g, f.s) : [];
  f.g?.forEach((m, i) => {
    if (!m) return;
    const a = ps[(i + n - 1) % n],
      o = ps[i],
      b = ps[(i + 1) % n];
    const w = angleAt(a, o, b);
    if (m.right) {
      out.push(ang(`${id}a${i}`, a, o, b, { pen: m.pen, right: true, r: 11, w: m.hot ? 3 : 2, enter: 'fade', ...(m.hot ? { hot: true } : {}), ...op }));
      return;
    }
    /* 90° と書いてある角は、教科書と同じように、四角い印にする */
    const sq = m.t === '90°' && Math.abs(w - 90) < 0.5 && (m.n ?? 1) === 1;
    const r = sq ? 11 : arcR(w, m.n);
    out.push(ang(`${id}a${i}`, a, o, b, { pen: m.pen, ...(sq ? { right: true } : { n: m.n ?? 1 }), r, w: m.hot ? 2.6 : 2, fill: m.hot ? 0.34 : 0.14, ...(m.hot ? { hot: true } : {}), ...op }));
    if (m.t) {
      const e = ang('_', a, o, b),
        mid = (e.a0 + e.a1) / 2,
        to = ((dirOf(o, b) - mid + 540) % 360) - 180;
      const c = polar([0, 0], spots[i].d, mid + spots[i].k * to);
      const y = f.keep ? Math.min(f.keep - 9, Math.max(9, o[1] + c[1])) : o[1] + c[1];
      out.push(txt(`${id}b${i}`, o, m.t, { dx: c[0], dy: o[1] - y, pen: m.pen, size: 13, ...op }));
    }
  });
  f.s?.forEach((m, i) => {
    if (m?.t) out.push(sideLab(`${id}t${i}`, ps[i], ps[(i + 1) % n], m.t, g, { pen: m.pen, ...op }));
  });
  if (!f.bare)
    nm.forEach((x, i) => {
      const v = vtx(`${id}v${i}`, ps[i], x, g, { pen: f.vp?.[i], size: 15, d: 15.5, enter: 'none', ...op });
      if (f.keep) {
        const y = f.keep - ps[i][1] + (v.dy ?? 0);
        v.dy = (v.dy ?? 0) + Math.min(f.keep - 10, Math.max(10, y)) - y;
        const X = ps[i][0] + (v.dx ?? 0);
        v.dx = (v.dx ?? 0) + Math.min(FW - 9, Math.max(9, X)) - X;
      }
      out.push(v);
    });
  return out;
}
/** 辺の外がわに、長さの文字を置く。たての辺では文字の幅のぶん、よこの辺では高さのぶんだけはなす（線に重ならないように） */
export function sideLab(id: string, a: P2, b: P2, v: string, from: P2, o: Partial<Omit<TxtEl, 'k' | 'id'>> = {}): TxtEl {
  const size = o.size ?? 14;
  const m = lerpP(a, b, 0.5),
    L = dist(a, b) || 1;
  let n: P2 = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
  if (n[0] * (m[0] - from[0]) + n[1] * (m[1] - from[1]) < 0) n = [-n[0], -n[1]];
  const d = 6 + (Math.abs(n[0]) * mWidth(mx(v)) * size) / 2 + Math.abs(n[1]) * size * 0.62;
  return txt(id, m, v, { size, dx: d * n[0], dy: -d * n[1], ...o });
}
export const sheet = (h: number, alt: string, els: El[]): Scene => ({ view: { x0: 0, y0: 0, x1: FW, y1: h }, h, pad: [0, 0, 0, 0], alt, els });

/** 図形 ps を、向きを変えて（そのまま・回す・裏返す）写したもの。形も大きさも変わらない */
export type Turn = 'same' | 'turn' | 'flip';
export function moved(ps: readonly P2[], how: Turn, deg: number = 128): P2[] {
  if (how === 'same') return ps.map((p) => [...p] as P2);
  if (how === 'flip') return ps.map((p) => rot([-p[0], p[1]], 24));
  return ps.map((p) => rot(p, deg));
}
/** 2つの図形を、左右のわくに、同じ倍率で入れる。tags：辺につける長さの文字（わくの外に出ないように、図をちぢめる） */
export function placeTwo(a: readonly P2[], b: readonly P2[], h: number, o: { m?: number; top?: number; tags?: readonly (readonly (string | null)[])[] } = {}): [P2[], P2[]] {
  const { m = 32, top = 30, tags } = o;
  if (tags) {
    for (let k = m; ; k += 3) {
      const R = placeTwo(a, b, h, { m: k, top });
      /** 長さの字の場所と、幅の半分 */
      const spot = (i: number, j: number): { x: number; y: number; w: number } | null => {
        const t = tags[i][j],
          ps = R[i];
        if (!t) return null;
        const e = sideLab('_', ps[j], ps[(j + 1) % ps.length], t, centroid(ps));
        return { x: e.p[0] + (e.dx ?? 0), y: e.p[1] - (e.dy ?? 0), w: (mWidth(mx(t)) * 14) / 2 + 3 };
      };
      const out = R.some((_, i) =>
        tags[i].some((_t, j) => {
          const c = spot(i, j);
          if (!c) return false;
          const { x, y, w } = c;
          /* 左の図の字と、右の図の字が重ならないか */
          if (i === 0 && tags[1].some((_u, l) => ((z) => !!z && Math.abs(z.x - x) < z.w + w && Math.abs(z.y - y) < 16)(spot(1, l)))) return true;
          /* わくの外に出ないか・となりの図の頂点の名前に重ならないか */
          const q = R[1 - i],
            g = centroid(q);
          return x - w < 0 || x + w > FW || q.some((v) => ((n) => Math.abs(n[0] - x) < w + 5 && Math.abs(n[1] - y) < 15)(polar(v, 15.5, dirOf(g, v))));
        }),
      );
      if (!out || k > 62) return R;
    }
  }
  const w = FW / 2 - 2 * m + 12,
    hh = h - 2 * top;
  const A = bounds(a),
    B = bounds(b);
  const k = Math.min(w / (A.x1 - A.x0), hh / (A.y1 - A.y0), w / (B.x1 - B.x0), hh / (B.y1 - B.y0));
  const put = (ps: readonly P2[], bb: typeof A, cx: number): P2[] => ps.map((p) => [cx + (p[0] - (bb.x0 + bb.x1) / 2) * k, h / 2 + (p[1] - (bb.y0 + bb.y1) / 2) * k]);
  return [put(a, A, FW / 4 + 2), put(b, B, (3 * FW) / 4 - 2)];
}
/** 3辺の長さから三角形（A, B, C）。細すぎるときは、見やすい形に直す（直したら exact が false） */
export function triOf(ab: number, bc: number, ca: number, least: number = 28): { ps: P2[]; exact: boolean } {
  const cosD = (x: number, y: number, z: number): number => (Math.acos(Math.max(-1, Math.min(1, (x * x + y * y - z * z) / (2 * x * y)))) * 180) / Math.PI;
  return triOfAngles(cosD(ab, ca, bc), cosD(ab, bc, ca), least);
}
/** 2つの角から三角形（A, B, C） */
export function triOfAngles(A: number, B: number, least: number = 28): { ps: P2[]; exact: boolean } {
  const { as, exact } = softAngles([A, B, 180 - A - B], least);
  return { ps: triAngles(as[1], as[2], 10), exact };
}
/** 四角形：AB、BC と、∠A・∠B・∠C から。できなければ null */
export function quadOf(ab: number, bc: number, A: number, B: number, C: number): P2[] | null {
  const b: P2 = [0, 0],
    c: P2 = [bc, 0],
    a = polar(b, ab, B);
  const d = meet(a, polar(a, 1, B + 180 + A), c, polar(c, 1, 180 - C));
  if (!d) return null;
  const q = [a, b, c, d];
  /* どの角も、となりの辺と同じ向きに回っているか（へこんでいないか・ねじれていないか） */
  for (let i = 0; i < 4; i++) {
    const [p, x, y] = [q[i], q[(i + 1) % 4], q[(i + 2) % 4]];
    if (signedArea([p, x, y]) <= 1e-9) return null;
  }
  return q;
}
/** 四角形として、見やすい形か */
export const quadFine = (q: readonly P2[]): boolean => {
  const L = q.map((p, i) => dist(p, q[(i + 1) % 4])),
    G = q.map((p, i) => angleAt(q[(i + 3) % 4], p, q[(i + 1) % 4]));
  return Math.min(...L) > 0.5 * Math.max(...L) && Math.min(...G) > 38 && Math.max(...G) < 158;
};

/** 図形 b を、図形 a に重ねる動き。t = 1 で、頂点の名前が「A・E」のようにならぶ */
export function lay(h: number, alt: string, a: Shape2, b: Shape2): (t: number) => Scene {
  const f = carryTo(b.ps, a.ps);
  return (t) => {
    if (t > 0.985) return laid(h, alt, a, b);
    return sheet(h, alt, [poly('gh', b.ps, { pen: 'g', dash: true, w: 1.4, o: Math.min(1, t * 4) }), ...shapeEls('p', a), ...shapeEls('q', { ...b, keep: h, ps: f(ease(Math.min(1, t / 0.94))) })]);
  };
}
/** 重なったところ */
export function laid(h: number, alt: string, a: Shape2, b: Shape2): Scene {
  const g = centroid(a.ps);
  const names: El[] = a.bare
    ? []
    : a.ps.map((p, i) => {
        const r = dirOf(g, p) * RAD;
        const c = (x: string, pen: Pen | undefined): string => (pen ? `#${pen}{${x}}` : x);
        const v = `${c(a.nm[i], a.vp?.[i])}・${c(b.nm[i], b.vp?.[i])}`,
          half = (mWidth(mx(v)) * 15) / 2 + 3;
        /* わくの外に出ないように、よこの位置をもどす */
        const want = p[0] + 26 * Math.cos(r),
          x = Math.min(FW - half, Math.max(half, want));
        /* よこにもどした分だけ頂点に近づくので、上か下へ、もう少しはなす */
        const dy = Math.abs(x - want) > 2 ? (Math.sin(r) >= 0 ? -20 : 20) : -16 * Math.sin(r);
        return txt(`pv${i}`, p, v, { dx: x - p[0], dy, size: 15, enter: 'none' });
      });
  /* もとの場所は、点線で残しておく（どこから動いてきたかが分かるように） */
  return sheet(h, alt, [poly('gh', b.ps, { pen: 'g', dash: true, w: 1.4, enter: 'fade' }), ...shapeEls('p', { ...a, bare: true }), ...shapeEls('q', { ...b, ps: a.ps, bare: true }), ...names]);
}
/** 重なったところから、もとの場所にもどる動き */
export function unlay(h: number, alt: string, a: Shape2, b: Shape2, after?: { a: Shape2; b: Shape2 }): (t: number) => Scene {
  const f = carryTo(a.ps, b.ps);
  const A = after?.a ?? a,
    B = after?.b ?? b;
  return (t) => sheet(h, alt, [...shapeEls('p', A), ...shapeEls('q', { ...B, keep: h, rest: b.ps, ps: t > 0.985 ? b.ps : f(ease(Math.min(1, t / 0.94))) })]);
}
export const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
