/* 図をデータで表す（シーン）。画面には依存しない。
 *
 * 図は「id のついた部品（線・多角形・円・角の印・点・文字）のならび」で書く。
 *   - 前の図と次の図で同じ id の部品は「同じもの」。位置や大きさが変われば、その間がなめらかに動く。
 *   - 新しく出てきた部品は、線なら描かれるように、文字なら浮き出るように出てくる。無くなった部品はうすれて消える。
 * だから単元を作る人は「この手のあと、図はこう見える」だけを書けばよく、動きは書かなくてよい。
 * 回転のように、まっすぐに動かしてはいけないものだけ、状態に tween（t = 0〜1 の図を返す関数）をつける。
 *
 * 座標は数学の向き（上が +y）、角は度（反時計まわりが正）。文字の大きさや線の太さは px。
 * 描くのは src/figure/stage.ts。ここにある sceneToHTML は、テストと動かない図で使う。 */
import { mHTML, mHeight, mWidth, mx, plain, type Pen } from '../math/m.ts';
import { angleAt, centroid, dirOf, dist, lerpP, mid, polar, type P2 } from './geom.ts';

export type { P2, Pen };

interface Base {
  id: string;
  /** 色ペン（文章や式の #a{…} と同じ色になる）。省くと黒 */
  pen?: Pen;
  /** こさ（0〜1） */
  o?: number;
  /** 目立たせる（太く、ゆっくり光る） */
  hot?: boolean;
  /** 出てくるときの動き。省くと、線は draw、文字は fade、点は pop */
  enter?: 'draw' | 'fade' | 'pop' | 'none';
}
/** 線分。ends は矢印、tick は「長さが等しい」印の数、par は「平行」の印の数、mark は中点などに置く印の位置（0〜1） */
export interface SegEl extends Base {
  k: 'seg';
  a: P2;
  b: P2;
  w?: number;
  dash?: boolean;
  ends?: '>' | '<' | '<>';
  tick?: number;
  par?: number;
}
/** 折れ線・多角形・曲線（点をたくさんならべる）。fill は塗りのこさ（0〜1） */
export interface PolyEl extends Base {
  k: 'poly';
  p: readonly P2[];
  open?: boolean;
  w?: number;
  dash?: boolean;
  fill?: number;
  /** false なら、ふちの線を引かない */
  line?: boolean;
}
/** 円・楕円（ry を書くとだ円） */
export interface CircEl extends Base {
  k: 'circ';
  c: P2;
  r: number;
  ry?: number;
  w?: number;
  dash?: boolean;
  fill?: number;
  line?: boolean;
}
/** 弧。pie なら中心とつないだおうぎ形 */
export interface ArcEl extends Base {
  k: 'arc';
  c: P2;
  r: number;
  ry?: number;
  a0: number;
  a1: number;
  pie?: boolean;
  w?: number;
  dash?: boolean;
  fill?: number;
  line?: boolean;
}
/** 角の印。r は印の大きさ（px）、n は弧の数、right は直角の印 */
export interface AngEl extends Base {
  k: 'ang';
  c: P2;
  a0: number;
  a1: number;
  r?: number;
  n?: number;
  right?: boolean;
  fill?: number;
  w?: number;
}
export interface DotEl extends Base {
  k: 'dot';
  p: P2;
  r?: number;
  /** 中を白くぬく（ふくまない点） */
  hollow?: boolean;
}
/** 文字。v は mx の記法。dx・dy は px のずらし（dy は下が正）。box は白い背景つき */
export interface TxtEl extends Base {
  k: 'txt';
  p: P2;
  v: string;
  dx?: number;
  dy?: number;
  size?: number;
  anchor?: 'c' | 'l' | 'r';
  box?: boolean;
  bold?: boolean;
  /** 文字のまわりを、地の色でふちどる。どうしても線の上に来てしまう文字を、読めるようにする（box とちがって、線はほとんど消えない） */
  halo?: boolean;
}
/** 寸法（長さを示す、ふくらんだ点線と文字）。off はふくらみ（px）。a から b を見て左がわが正 */
export interface DimEl extends Base {
  k: 'dim';
  a: P2;
  b: P2;
  v: string;
  off?: number;
  size?: number;
}
/** 方眼（1つの部品でたくさんの線をひく） */
export interface GridEl extends Base {
  k: 'grid';
  box: { x0: number; y0: number; x1: number; y1: number };
  sx: number;
  sy: number;
}
export type El = SegEl | PolyEl | CircEl | ArcEl | AngEl | DotEl | TxtEl | DimEl | GridEl;

export interface View {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface Scene {
  /** 図に入れる範囲 */
  view: View;
  els: El[];
  /** 読み上げの文（どんな図か） */
  alt: string;
  /** 図の高さ（px。幅 343px のとき）。省くと view の縦横の比から決める */
  h?: number;
  /** たてとよこの縮尺を別にする（グラフ・表・グラフ用紙でない図） */
  stretch?: boolean;
  /** まわりの余白（px）[上, 右, 下, 左]。文字がはみ出さないように */
  pad?: readonly [number, number, number, number];
}

/* ---- 部品をつくる道具 ---- */

type Opt<T> = Partial<Omit<T, 'k' | 'id'>>;
export const seg = (id: string, a: P2, b: P2, o: Opt<SegEl> = {}): SegEl => ({ k: 'seg', id, a, b, ...o });
export const poly = (id: string, p: readonly P2[], o: Opt<PolyEl> = {}): PolyEl => ({ k: 'poly', id, p, ...o });
export const curve = (id: string, p: readonly P2[], o: Opt<PolyEl> = {}): PolyEl => ({ k: 'poly', id, p, open: true, ...o });
export const circ = (id: string, c: P2, r: number, o: Opt<CircEl> = {}): CircEl => ({ k: 'circ', id, c, r, ...o });
export const arc = (id: string, c: P2, r: number, a0: number, a1: number, o: Opt<ArcEl> = {}): ArcEl => ({ k: 'arc', id, c, r, a0, a1, ...o });
export const dotp = (id: string, p: P2, o: Opt<DotEl> = {}): DotEl => ({ k: 'dot', id, p, ...o });
export const txt = (id: string, p: P2, v: string, o: Opt<TxtEl> = {}): TxtEl => ({ k: 'txt', id, p, v, ...o });
export const dim = (id: string, a: P2, b: P2, v: string, o: Opt<DimEl> = {}): DimEl => ({ k: 'dim', id, a, b, v, ...o });
export const gridEl = (id: string, box: GridEl['box'], sx: number, sy: number, o: Opt<GridEl> = {}): GridEl => ({ k: 'grid', id, box, sx, sy, pen: 'g', o: 0.34, enter: 'none', ...o });

/** 角 AOB の印。小さいほうの角につける（reflex なら大きいほう） */
export function ang(id: string, a: P2, o: P2, b: P2, opt: Opt<AngEl> & { reflex?: boolean } = {}): AngEl {
  const { reflex, ...rest } = opt;
  let a0 = dirOf(o, a),
    a1 = dirOf(o, b);
  let sw = (((a1 - a0) % 360) + 360) % 360;
  if (sw > 180 !== !!reflex) {
    [a0, a1] = [a1, a0];
    sw = 360 - sw;
  }
  const right = rest.right ?? false;
  return { k: 'ang', id, c: o, a0, a1: a0 + sw, ...rest, right };
}
/** 角 AOB の中に置く文字。d は頂点からの長さ（px。せまい角ほど遠くに置く） */
export function angTxt(id: string, a: P2, o: P2, b: P2, v: string, opt: Opt<TxtEl> & { d?: number; reflex?: boolean } = {}): TxtEl {
  const { d, reflex, ...rest } = opt;
  const m = ang('_', a, o, b, { reflex });
  const w = m.a1 - m.a0;
  /* 角がせまいと、文字が2つの辺にはさまってしまうので、遠くに置く */
  const need = d ?? Math.min(58, Math.max(30, 13 / Math.sin((Math.min(w, 170) / 2) * (Math.PI / 180))));
  const dir = ((m.a0 + m.a1) / 2) * (Math.PI / 180);
  return { k: 'txt', id, p: o, v, dx: need * Math.cos(dir), dy: -need * Math.sin(dir), ...rest };
}
/** 頂点の名前。from（ふつうは図形の重心）から見て、外がわに置く */
export function vtx(id: string, p: P2, name: string, from: P2, opt: Opt<TxtEl> & { d?: number } = {}): TxtEl {
  const { d = 14, ...rest } = opt;
  const dir = dist(p, from) < 1e-9 ? 90 : dirOf(from, p);
  const r = dir * (Math.PI / 180);
  return { k: 'txt', id, p, v: name, dx: d * Math.cos(r), dy: -d * Math.sin(r), ...rest };
}
/** 点の名前を、まわりの線にいちばん重ならない向きに置く。lines は図の線、k は「座標の 1 が、画面で何 px になるか」の見積もり。
 *  from を書くと、できるだけ from の反対がわ（外がわ）をえらぶ */
export function vtxFree(id: string, p: P2, name: string, lines: readonly (readonly [P2, P2])[], k: number, opt: Opt<TxtEl> & { d?: number; from?: P2 } = {}): TxtEl {
  const { d = 13, from, ...rest } = opt;
  const want = from && dist(p, from) > 1e-9 ? dirOf(from, p) : null;
  let best = { s: -1e9, a: 90 };
  for (let a = 0; a < 360; a += 15) {
    const c: P2 = [p[0] * k + d * Math.cos((a * Math.PI) / 180), p[1] * k + d * Math.sin((a * Math.PI) / 180)];
    let m = 15;
    for (const [u, v] of lines) {
      const ux = u[0] * k,
        uy = u[1] * k,
        dx = v[0] * k - ux,
        dy = v[1] * k - uy;
      const t = Math.min(1, Math.max(0, ((c[0] - ux) * dx + (c[1] - uy) * dy) / (dx * dx + dy * dy || 1)));
      m = Math.min(m, Math.hypot(c[0] - ux - dx * t, c[1] - uy - dy * t));
    }
    const off = want === null ? 0 : Math.abs(((a - want + 540) % 360) - 180);
    const s = m - off * 0.028;
    if (s > best.s + 1e-9) best = { s, a };
  }
  const r = (best.a * Math.PI) / 180;
  return { k: 'txt', id, p, v: name, dx: d * Math.cos(r), dy: -d * Math.sin(r), ...rest };
}
/** 辺の長さなどの文字。辺の真ん中から、from の反対がわ（外がわ）へ d px ずらして置く */
export function sideTxt(id: string, a: P2, b: P2, v: string, from: P2, opt: Opt<TxtEl> & { d?: number; at?: number } = {}): TxtEl {
  const { d = 15, at = 0.5, ...rest } = opt;
  const m = lerpP(a, b, at);
  const L = dist(a, b) || 1;
  let nx = -(b[1] - a[1]) / L,
    ny = (b[0] - a[0]) / L;
  if (nx * (m[0] - from[0]) + ny * (m[1] - from[1]) < 0) {
    nx = -nx;
    ny = -ny;
  }
  return { k: 'txt', id, p: m, v, dx: d * nx, dy: -d * ny, ...rest };
}
/** 多角形と、頂点の名前をまとめてつくる */
export function named(id: string, ps: readonly P2[], names: string, opt: Opt<PolyEl> = {}): El[] {
  const g = centroid(ps);
  return [poly(id, ps, opt), ...[...names].map((n, i) => vtx(`${id}-${n}`, ps[i], n, g))];
}

/* ---- 画面の座標へ ---- */

export interface Tr {
  W: number;
  H: number;
  x(p: P2): number;
  y(p: P2): number;
  /** 長さの倍率（よこ・たて） */
  sx: number;
  sy: number;
  /** 画面の px → 図の座標（指で動かすとき） */
  inv(X: number, Y: number): P2;
}
export const DEFAULT_PAD: readonly [number, number, number, number] = [18, 20, 18, 20];
/** 図の幅の目安（スマホで式の欄に入る幅） */
export const BASE_W = 343;

/** 幅 W のときの図の高さ（px） */
export function sceneHeight(s: Scene, W: number): number {
  const p = s.pad ?? DEFAULT_PAD;
  const grow = Math.min(1.25, Math.max(0.86, W / BASE_W));
  if (s.h) return Math.round(s.h * grow);
  const vw = s.view.x1 - s.view.x0,
    vh = s.view.y1 - s.view.y0;
  const h = (vh / vw) * (W - p[1] - p[3]) + p[0] + p[2];
  return Math.round(Math.min(230 * grow, Math.max(90, h)));
}
export function transform(s: Scene, W: number, H: number): Tr {
  const p = s.pad ?? DEFAULT_PAD;
  const vw = s.view.x1 - s.view.x0 || 1,
    vh = s.view.y1 - s.view.y0 || 1;
  const aw = Math.max(10, W - p[1] - p[3]),
    ah = Math.max(10, H - p[0] - p[2]);
  let sx = aw / vw,
    sy = ah / vh;
  if (!s.stretch) sx = sy = Math.min(sx, sy);
  const ox = p[3] + (aw - vw * sx) / 2 - s.view.x0 * sx,
    oy = p[0] + (ah - vh * sy) / 2 + s.view.y1 * sy;
  return { W, H, sx, sy, x: (q) => ox + q[0] * sx, y: (q) => oy - q[1] * sy, inv: (X, Y) => [(X - ox) / sx, (oy - Y) / sy] };
}

const f1 = (n: number): string => (Math.round(n * 100) / 100).toString();
const RD = Math.PI / 180;

/** 弧を SVG の線にする（角は画面の上での向き。rx・ry は px） */
function arcD(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, pie: boolean): string {
  const sw = Math.min(359.99, Math.abs(a1 - a0)) * Math.sign(a1 - a0 || 1);
  const e = a0 + sw;
  const x0 = cx + rx * Math.cos(a0 * RD),
    y0 = cy - ry * Math.sin(a0 * RD),
    x1 = cx + rx * Math.cos(e * RD),
    y1 = cy - ry * Math.sin(e * RD);
  const big = Math.abs(sw) > 180 ? 1 : 0,
    dir = sw > 0 ? 0 : 1;
  const a = `A${f1(rx)} ${f1(ry)} 0 ${big} ${dir} ${f1(x1)} ${f1(y1)}`;
  return pie ? `M${f1(cx)} ${f1(cy)}L${f1(x0)} ${f1(y0)}${a}Z` : `M${f1(x0)} ${f1(y0)}${a}`;
}

/** 1つの部品（文字いがい）を SVG にする。draw（0〜1）は「どこまで描いたか」。色は外がわの <g> の color */
export function elSVG(e: El, T: Tr, draw: number = 1): string {
  const st = (w: number | undefined, dash: boolean | undefined, fill: number | undefined, line: boolean | undefined): string => {
    const f = fill ? ` fill="currentColor" fill-opacity="${f1(fill * (draw < 1 ? draw : 1))}"` : ' fill="none"';
    if (line === false) return `${f} stroke="none"`;
    const d = draw < 1 && !dash ? ` pathLength="1" stroke-dasharray="${f1(draw)} 1.2"` : dash ? ' stroke-dasharray="5 4.5"' : '';
    return `${f} stroke="currentColor" stroke-width="${w ?? 2}" stroke-linecap="${dash ? 'butt' : 'round'}" stroke-linejoin="round"${d}`;
  };
  /* 光らせる形に色がぬってあるときは、ぬる所と、線（class="hs"。ここだけ光る）を分けて描く */
  const two = (s: { w?: number; dash?: boolean; fill?: number; line?: boolean }, draws: (attrs: string) => string): string =>
    e.hot && s.fill && s.line !== false ? draws(st(s.w, s.dash, s.fill, false)) + draws(` class="hs"${st(s.w, s.dash, 0, s.line)}`) : draws(st(s.w, s.dash, s.fill, s.line));
  switch (e.k) {
    case 'seg': {
      const X0 = T.x(e.a),
        Y0 = T.y(e.a),
        full = [T.x(e.b), T.y(e.b)];
      const X1 = X0 + (full[0] - X0) * draw,
        Y1 = Y0 + (full[1] - Y0) * draw;
      let h = `<path d="M${f1(X0)} ${f1(Y0)}L${f1(X1)} ${f1(Y1)}" fill="none" stroke="currentColor" stroke-width="${e.w ?? 2}" stroke-linecap="${e.dash ? 'butt' : 'round'}"${e.dash ? ' stroke-dasharray="5 4.5"' : ''}/>`;
      const L = Math.hypot(full[0] - X0, full[1] - Y0) || 1,
        ux = (full[0] - X0) / L,
        uy = (full[1] - Y0) / L;
      const head = (x: number, y: number, s: 1 | -1): string => {
        const z = 8,
          bx = x - s * ux * z,
          by = y - s * uy * z;
        return `<path d="M${f1(bx - uy * z * 0.55)} ${f1(by + ux * z * 0.55)}L${f1(x)} ${f1(y)}L${f1(bx + uy * z * 0.55)} ${f1(by - ux * z * 0.55)}" fill="none" stroke="currentColor" stroke-width="${e.w ?? 2}" stroke-linecap="round" stroke-linejoin="round"/>`;
      };
      if (e.ends && e.ends.includes('>') && L * draw > 9) h += head(X1, Y1, 1);
      if (e.ends && e.ends.includes('<') && L * draw > 9) h += head(X0, Y0, -1);
      if (draw > 0.85) {
        const cx = (X0 + full[0]) / 2,
          cy = (Y0 + full[1]) / 2;
        if (e.tick) {
          for (let i = 0; i < e.tick; i++) {
            const k = (i - (e.tick - 1) / 2) * 4.5,
              x = cx + ux * k,
              y = cy + uy * k;
            h += `<path d="M${f1(x - uy * 5.5)} ${f1(y + ux * 5.5)}L${f1(x + uy * 5.5)} ${f1(y - ux * 5.5)}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`;
          }
        }
        if (e.par) {
          for (let i = 0; i < e.par; i++) {
            const k = (i - (e.par - 1) / 2) * 6 + 3,
              x = cx + ux * k,
              y = cy + uy * k,
              z = 6;
            h += `<path d="M${f1(x - ux * z - uy * z * 0.8)} ${f1(y - uy * z + ux * z * 0.8)}L${f1(x)} ${f1(y)}L${f1(x - ux * z + uy * z * 0.8)} ${f1(y - uy * z - ux * z * 0.8)}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
          }
        }
      }
      return h;
    }
    case 'poly': {
      if (!e.p.length) return '';
      const d = e.p.map((q, i) => `${i ? 'L' : 'M'}${f1(T.x(q))} ${f1(T.y(q))}`).join('') + (e.open ? '' : 'Z');
      return two(e, (a) => `<path d="${d}"${a}/>`);
    }
    case 'circ': {
      const rx = e.r * T.sx,
        ry = (e.ry ?? e.r) * T.sy;
      if (draw < 1 && !e.dash) return two(e, (a) => `<path d="${arcD(T.x(e.c), T.y(e.c), rx, ry, 90, 90 - 359.99, false)}Z"${a}/>`);
      return two(e, (a) => `<ellipse cx="${f1(T.x(e.c))}" cy="${f1(T.y(e.c))}" rx="${f1(Math.max(0, rx))}" ry="${f1(Math.max(0, ry))}"${a}/>`);
    }
    case 'arc': {
      const rx = e.r * T.sx,
        ry = (e.ry ?? e.r) * T.sy;
      /* おうぎ形は、弧がひらいていくように描く */
      const a1 = draw < 1 && (e.pie || e.dash) ? e.a0 + (e.a1 - e.a0) * draw : e.a1;
      return two(e, (a) => `<path d="${arcD(T.x(e.c), T.y(e.c), rx, ry, e.a0, a1, !!e.pie)}"${a}/>`);
    }
    case 'ang': {
      const cx = T.x(e.c),
        cy = T.y(e.c);
      /* 縮尺がたてとよこでちがう図でも、辺にぴったり合うように、画面の上の角になおす */
      const px = (a: number): number => (T.sx === T.sy ? a : Math.atan2(Math.sin(a * RD) * T.sy, Math.cos(a * RD) * T.sx) / RD);
      const a0 = px(e.a0),
        a1 = T.sx === T.sy ? e.a1 : a0 + ((((px(e.a1) - a0) % 360) + 360) % 360);
      if (e.right) {
        const s = e.r ?? 11,
          u = [Math.cos(a0 * RD) * s, -Math.sin(a0 * RD) * s],
          v = [Math.cos(a1 * RD) * s, -Math.sin(a1 * RD) * s];
        return `<path d="M${f1(cx + u[0])} ${f1(cy + u[1])}L${f1(cx + u[0] + v[0])} ${f1(cy + u[1] + v[1])}L${f1(cx + v[0])} ${f1(cy + v[1])}" fill="none" stroke="currentColor" stroke-width="${e.w ?? 1.8}" stroke-linejoin="round" opacity="${f1(draw)}"/>`;
      }
      const r = e.r ?? 20,
        n = e.n ?? 1,
        end = a0 + (a1 - a0) * draw;
      let h = '';
      if (e.fill) h += `<path d="${arcD(cx, cy, r, r, a0, end, true)}" fill="currentColor" fill-opacity="${f1(e.fill)}" stroke="none"/>`;
      for (let i = 0; i < n; i++) h += `<path${e.hot && e.fill ? ' class="hs"' : ''} d="${arcD(cx, cy, r - i * 4, r - i * 4, a0, end, false)}" fill="none" stroke="currentColor" stroke-width="${e.w ?? 2}"/>`;
      return h;
    }
    case 'dot': {
      const r = (e.r ?? 4) * draw;
      return `<circle cx="${f1(T.x(e.p))}" cy="${f1(T.y(e.p))}" r="${f1(r)}" ${e.hollow ? 'class="fhol" stroke="currentColor" stroke-width="2"' : 'fill="currentColor"'}/>`;
    }
    case 'dim': {
      const g = dimGeo(e, T);
      return `<path d="M${f1(g.x0)} ${f1(g.y0)}Q${f1(g.qx)} ${f1(g.qy)} ${f1(g.x1)} ${f1(g.y1)}" fill="none" stroke="currentColor" stroke-width="1.3" stroke-dasharray="3 3" opacity="${f1(draw * 0.8)}"/>`;
    }
    case 'grid': {
      const { x0, y0, x1, y1 } = e.box;
      let d = '';
      for (let i = Math.ceil(x0 / e.sx - 1e-6); i * e.sx <= x1 + 1e-6; i++) d += `M${f1(T.x([i * e.sx, y0]))} ${f1(T.y([0, y0]))}V${f1(T.y([0, y1]))}`;
      for (let i = Math.ceil(y0 / e.sy - 1e-6); i * e.sy <= y1 + 1e-6; i++) d += `M${f1(T.x([x0, 0]))} ${f1(T.y([0, i * e.sy]))}H${f1(T.x([x1, 0]))}`;
      return `<path d="${d}" fill="none" stroke="currentColor" stroke-width="0.8"/>`;
    }
    case 'txt':
      return '';
  }
}
function dimGeo(e: DimEl, T: Tr): { x0: number; y0: number; x1: number; y1: number; qx: number; qy: number; lx: number; ly: number } {
  const x0 = T.x(e.a),
    y0 = T.y(e.a),
    x1 = T.x(e.b),
    y1 = T.y(e.b),
    L = Math.hypot(x1 - x0, y1 - y0) || 1,
    off = e.off ?? 16;
  /* 画面では y が下向きなので、a から b を見て左がわ = (dy, -dx) の向き */
  const nx = (y1 - y0) / L,
    ny = -(x1 - x0) / L,
    mx0 = (x0 + x1) / 2,
    my0 = (y0 + y1) / 2;
  return { x0, y0, x1, y1, qx: mx0 + nx * off * 2, qy: my0 + ny * off * 2, lx: mx0 + nx * off, ly: my0 + ny * off };
}

/** 文字の置き場所（px）と HTML */
export interface Label {
  id: string;
  x: number;
  y: number;
  size: number;
  html: string;
  text: string;
  pen: Pen;
  o: number;
  anchor: 'c' | 'l' | 'r';
  box: boolean;
  bold: boolean;
  halo?: boolean;
  /** 見積もった大きさ（px） */
  w: number;
  h: number;
}
/** 図の文字の、形と大きさ（em）。同じ文字を何度もはかる（置き場所をためすとき）ので、おぼえておく。スマホで解くのが、はやくなる */
const looks = new Map<string, { html: string; text: string; w: number; h: number }>();
function lookOf(v: string): { html: string; text: string; w: number; h: number } {
  let r = looks.get(v);
  if (!r) {
    const m = mx(v);
    r = { html: mHTML(m), text: plain(m), w: mWidth(m), h: mHeight(m) };
    if (looks.size > 3000) looks.clear();
    looks.set(v, r);
  }
  return r;
}

export function labelOf(e: El, T: Tr): Label | null {
  if (e.k !== 'txt' && e.k !== 'dim') return null;
  if (!e.v) return null;
  const size = e.size ?? 15;
  const m = lookOf(e.v);
  const base = { id: e.id, size, html: m.html, text: m.text, pen: e.pen ?? 'k', o: e.o ?? 1, w: m.w * size, h: m.h * size * 1.2 } as const;
  if (e.k === 'dim') {
    const g = dimGeo(e, T);
    return { ...base, x: g.lx, y: g.ly, anchor: 'c', box: true, bold: false };
  }
  return { ...base, x: T.x(e.p) + (e.dx ?? 0), y: T.y(e.p) + (e.dy ?? 0), anchor: e.anchor ?? 'c', box: !!e.box, bold: !!e.bold, ...(e.halo ? { halo: true } : {}) };
}
/** 文字がしめる四角（px）。重なりや、はみ出しの確かめに使う */
export function labelRect(l: Label): { x0: number; y0: number; x1: number; y1: number } {
  const x0 = l.anchor === 'l' ? l.x : l.anchor === 'r' ? l.x - l.w : l.x - l.w / 2;
  return { x0, y0: l.y - l.h / 2, x1: x0 + l.w, y1: l.y + l.h / 2 };
}
export const labelHTML = (l: Label): string =>
  `<div class="figl pen-${l.pen}${l.box ? ' bx' : ''}${l.bold ? ' bd' : ''}${l.halo ? ' hl' : ''} an-${l.anchor}" data-id="${l.id}" style="left:${f1(l.x)}px;top:${f1(l.y)}px;font-size:${l.size}px${l.o < 1 ? `;opacity:${f1(l.o)}` : ''}">${l.html}</div>`;
/** 部品の見た目の class。光らせる形に色がぬってあれば hotf（わくだけ光る） */
export const groupClass = (e: El): string => `fg fp-${e.pen ?? 'k'}${!e.hot ? '' : 'fill' in e && e.fill && !('line' in e && e.line === false) ? ' hotf' : ' hot'}`;
export const groupAttrs = (e: El): string =>
  `class="${groupClass(e)}"${e.o !== undefined && e.o < 1 ? ` style="opacity:${f1(e.o)}"` : ''}`;

/** 動かない図の HTML（テストや「なぜ？」の小さな図） */
export function sceneToHTML(s: Scene, W: number = BASE_W): string {
  const H = sceneHeight(s, W),
    T = transform(s, W, H);
  const svg = s.els.map((e) => (e.k === 'txt' ? '' : `<g data-id="${e.id}" ${groupAttrs(e)}>${elSVG(e, T)}</g>`)).join('');
  const lab = s.els.map((e) => labelOf(e, T)).filter((l): l is Label => !!l);
  return `<div class="fig" role="img" aria-label="${s.alt.replace(/"/g, '&quot;')}" style="height:${H}px"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${svg}</svg>${lab.map(labelHTML).join('')}</div>`;
}

/* ---- 2つの図の間 ---- */

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lp = (a: P2, b: P2, t: number): P2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const ln = (a: number | undefined, b: number | undefined, d: number, t: number): number | undefined =>
  a === undefined && b === undefined ? undefined : lerp(a ?? d, b ?? d, t);

/** 同じ id・同じ種類の部品の、間の形。種類がちがえば null（消えて、新しく出てくる） */
function between(a: El, b: El, t: number): El | null {
  const o = ln(a.o, b.o, 1, t);
  const c = { ...(o !== undefined ? { o } : {}) };
  if (a.k === 'seg' && b.k === 'seg') return { ...b, ...c, a: lp(a.a, b.a, t), b: lp(a.b, b.b, t), w: ln(a.w, b.w, 2, t) };
  if (a.k === 'poly' && b.k === 'poly') {
    if (a.p.length !== b.p.length || !!a.open !== !!b.open) return null;
    return { ...b, ...c, p: a.p.map((q, i) => lp(q, b.p[i], t)), w: ln(a.w, b.w, 2, t), fill: ln(a.fill, b.fill, 0, t) };
  }
  if (a.k === 'circ' && b.k === 'circ')
    return { ...b, ...c, c: lp(a.c, b.c, t), r: lerp(a.r, b.r, t), ...(a.ry !== undefined || b.ry !== undefined ? { ry: lerp(a.ry ?? a.r, b.ry ?? b.r, t) } : {}), w: ln(a.w, b.w, 2, t), fill: ln(a.fill, b.fill, 0, t) };
  if (a.k === 'arc' && b.k === 'arc')
    return {
      ...b,
      ...c,
      c: lp(a.c, b.c, t),
      r: lerp(a.r, b.r, t),
      ...(a.ry !== undefined || b.ry !== undefined ? { ry: lerp(a.ry ?? a.r, b.ry ?? b.r, t) } : {}),
      a0: lerp(a.a0, b.a0, t),
      a1: lerp(a.a1, b.a1, t),
      w: ln(a.w, b.w, 2, t),
      fill: ln(a.fill, b.fill, 0, t),
    };
  if (a.k === 'ang' && b.k === 'ang') return { ...b, ...c, c: lp(a.c, b.c, t), a0: lerp(a.a0, b.a0, t), a1: lerp(a.a1, b.a1, t), r: ln(a.r, b.r, 20, t), fill: ln(a.fill, b.fill, 0, t) };
  if (a.k === 'dot' && b.k === 'dot') return { ...b, ...c, p: lp(a.p, b.p, t), r: ln(a.r, b.r, 4, t) };
  if (a.k === 'txt' && b.k === 'txt') {
    /* 中身が変わる文字は、半分まで来たところで入れかえる */
    return { ...b, ...c, v: t < 0.5 ? a.v : b.v, p: lp(a.p, b.p, t), dx: ln(a.dx, b.dx, 0, t), dy: ln(a.dy, b.dy, 0, t), size: ln(a.size, b.size, 15, t) };
  }
  if (a.k === 'grid' && b.k === 'grid') return { ...b, ...c };
  if (a.k === 'dim' && b.k === 'dim') return { ...b, ...c, a: lp(a.a, b.a, t), b: lp(a.b, b.b, t), v: t < 0.5 ? a.v : b.v, off: ln(a.off, b.off, 16, t) };
  return null;
}

export interface FrameEl {
  e: El;
  /** どこまで描いたか（1 = 全部） */
  draw: number;
}
/** なめらかに始まり、なめらかに止まる */
export const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

const waits = new WeakMap<Scene, WeakMap<Scene, Set<string>>>();
/** b で新しく出る文字のうち、a から消えていく文字と同じ場所に出るもの。
 *  いっしょに出すと、消えかけの「10」と出かけの「0.3」が重なって読めないので、前の文字が消えてから出す */
function waitOf(a: Scene, b: Scene): Set<string> {
  let m = waits.get(a);
  if (!m) waits.set(a, (m = new WeakMap()));
  let set = m.get(b);
  if (set) return set;
  set = new Set();
  const isT = (e: El): boolean => e.k === 'txt' || e.k === 'dim';
  const A = new Map(a.els.map((e) => [e.id, e])),
    B = new Map(b.els.map((e) => [e.id, e]));
  const gone = a.els.filter((e) => isT(e) && !(B.has(e.id) && between(e, B.get(e.id)!, 0))),
    born = b.els.filter((e) => isT(e) && !(A.has(e.id) && between(A.get(e.id)!, e, 0)));
  if (gone.length && born.length) {
    const TA = transform(a, BASE_W, sceneHeight(a, BASE_W)),
      TB = transform(b, BASE_W, sceneHeight(b, BASE_W));
    const rects = (es: readonly El[], T: Tr): { id: string; r: ReturnType<typeof labelRect> }[] =>
      es.flatMap((e) => {
        const l = labelOf(e, T);
        return l ? [{ id: e.id, r: labelRect(l) }] : [];
      });
    /* はじめは前の図の縮尺、終わりは次の図の縮尺なので、どちらでも確かめる */
    for (const T of [TA, TB]) {
      const g = rects(gone, T);
      for (const n of rects(born, T)) if (g.some(({ r }) => r.x0 < n.r.x1 - 1 && n.r.x0 < r.x1 - 1 && r.y0 < n.r.y1 - 2 && n.r.y0 < r.y1 - 2)) set.add(n.id);
    }
  }
  m.set(b, set);
  return set;
}

/** 前の図 a から次の図 b への、途中 t（0〜1）の図 */
export function frameAt(a: Scene | null, b: Scene, t: number): { view: View; els: FrameEl[] } {
  const u = ease(clamp01(t));
  const A = new Map((a?.els ?? []).map((e) => [e.id, e]));
  const els: FrameEl[] = [];
  const fresh = b.els.filter((e) => !A.has(e.id) || !between(A.get(e.id)!, e, 0));
  /* 新しい部品は、書いた順に少しずつずらして出す（いっぺんに出ると、何がふえたか分からない） */
  const order = new Map(fresh.map((e, i) => [e.id, i]));
  const n = Math.max(1, fresh.length),
    span = n === 1 ? 1 : Math.max(0.45, 1 / Math.sqrt(n));
  const wait = a ? waitOf(a, b) : null;
  for (const e of b.els) {
    const p = A.get(e.id);
    const m = p ? between(p, e, u) : null;
    if (m) {
      els.push({ e: m, draw: 1 });
      continue;
    }
    const i = order.get(e.id) ?? 0;
    const w = wait?.has(e.id) ? 0.4 : 0;
    const t0 = Math.max(w, n === 1 ? 0 : ((1 - span) * i) / (n - 1));
    const v = ease(clamp01((t - t0) / Math.min(span, 1 - t0)));
    const how = e.enter ?? (e.k === 'txt' ? 'fade' : e.k === 'dot' ? 'pop' : 'draw');
    if (how === 'none') els.push({ e, draw: 1 });
    else if (how === 'fade' || e.k === 'txt') els.push({ e: { ...e, o: (e.o ?? 1) * v }, draw: 1 });
    else els.push({ e, draw: v });
  }
  /* 無くなった部品は、はじめの4割の時間でうすれて消える */
  const B = new Set(b.els.map((e) => e.id));
  const gone = 1 - clamp01(t / 0.4);
  if (gone > 0)
    for (const e of a?.els ?? []) {
      const nx = B.has(e.id) ? b.els.find((x) => x.id === e.id)! : null;
      if (nx && between(e, nx, 0)) continue;
      els.unshift({ e: { ...e, id: e.id + '~', o: (e.o ?? 1) * gone, hot: false }, draw: 1 });
    }
  const va = a?.view ?? b.view,
    vb = b.view;
  return { view: { x0: lerp(va.x0, vb.x0, u), y0: lerp(va.y0, vb.y0, u), x1: lerp(va.x1, vb.x1, u), y1: lerp(va.y1, vb.y1, u) }, els };
}

/** ほかの文字と重なる「なくてもよい文字」（目もりの数字など。low で見分ける）を、図から除く */
export function declutter(s: Scene, low: (id: string) => boolean, W: number = BASE_W): Scene {
  const T = transform(s, W, sceneHeight(s, W));
  const rect = (e: El): ReturnType<typeof labelRect> | null => {
    const l = labelOf(e, T);
    if (!l || l.o <= 0.2) return null;
    const r = labelRect(l);
    /* 下地のついた文字は、下地のはしが、となりの数字を半分だけかくすことがある（「−4」の − だけ見える） */
    return l.box ? { ...r, x0: r.x0 - 4, x1: r.x1 + 4 } : r;
  };
  const keep = s.els.filter((e) => !low(e.id)).map(rect);
  const ok = (r: ReturnType<typeof labelRect> | null): boolean =>
    !r || keep.every((k) => !k || Math.min(r.x1, k.x1) - Math.max(r.x0, k.x0) < -3 || Math.min(r.y1, k.y1) - Math.max(r.y0, k.y0) < 2);
  return { ...s, els: s.els.filter((e) => !low(e.id) || ok(rect(e))) };
}

/* ---- 図の確かめ（テスト用） ---- */

/** 図の文字が、わくからはみ出していないか・重なっていないかを見る。おかしければ理由の一覧を返す。 */
export function sceneProblems(s: Scene, W: number = BASE_W): string[] {
  const out: string[] = [];
  const H = sceneHeight(s, W),
    T = transform(s, W, H);
  const ids = new Set<string>();
  for (const e of s.els) {
    if (ids.has(e.id)) out.push(`図の部品の id が2回：${e.id}`);
    ids.add(e.id);
    /* id や文字は見ない（自動でつけた id が、たまたま「…null」になることがある） */
    const nums = JSON.stringify(e, (k, v: unknown) => (k === 'id' || k === 'v' ? '' : v === null || (typeof v === 'number' && !Number.isFinite(v)) ? '★NaN' : v));
    if (nums.includes('★NaN')) out.push(`図の部品に数でない座標：${e.id}`);
    if ((e.k === 'txt' || e.k === 'dim') && /undefined|NaN|Infinity|null|\$|\*\*/.test(String(e.v ?? ''))) out.push(`図の文字がおかしい：${e.id}「${e.v}」`);
  }
  const L = s.els.map((e) => labelOf(e, T)).filter((l): l is Label => !!l && l.o > 0.2);
  for (const l of L) {
    const r = labelRect(l);
    if (r.x0 < -3 || r.y0 < -4 || r.x1 > W + 3 || r.y1 > H + 4) out.push(`図の文字がわくの外：${l.id}「${l.text}」（${r.x0.toFixed(0)},${r.y0.toFixed(0)} – ${r.x1.toFixed(0)},${r.y1.toFixed(0)} / ${W}×${H}）`);
  }
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) {
      const a = labelRect(L[i]),
        b = labelRect(L[j]);
      const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0),
        oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      /* 少しのかすりは見のがす。小さいほうの文字の3割より広く重なったら、読めないとみなす */
      if (ox > 1 && oy > 1 && ox * oy > 0.3 * Math.min(L[i].w * L[i].h, L[j].w * L[j].h)) out.push(`図の文字が重なる：${L[i].id}「${L[i].text}」と ${L[j].id}「${L[j].text}」`);
    }
  return out;
}

/* ---- 重なった文字を、はなす ---- */

type Rect = ReturnType<typeof labelRect>;
/** 重なった広さが、小さいほうの文字の何割か（sceneProblems と同じはかり方） */
const lapOf = (a: Rect, b: Rect): number => {
  const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0),
    oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  if (ox <= 1 || oy <= 1) return 0;
  return (ox * oy) / Math.max(1, Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0)));
};
/** 線分が、四角の中を通るか */
const crosses = (r: Rect, ax: number, ay: number, bx: number, by: number): boolean => {
  let t0 = 0,
    t1 = 1;
  for (const [p, q] of [
    [ax - bx, ax - r.x0],
    [bx - ax, r.x1 - ax],
    [ay - by, ay - r.y0],
    [by - ay, r.y1 - ay],
  ]) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
    } else if (p < 0) t0 = Math.max(t0, q / p);
    else t1 = Math.min(t1, q / p);
  }
  return t0 < t1;
};
/** ずらす所の候補（px）。近いほうから */
const NUDGE: readonly P2[] = Array.from({ length: 13 }, (_, k) => 4 + k * 3).flatMap((r) => Array.from({ length: 12 }, (_, i): P2 => [r * Math.cos((i * Math.PI) / 6), r * Math.sin((i * Math.PI) / 6)]));
const tidied = new WeakMap<Scene, Scene>();

/** 図の文字が重なる・わくから出るときだけ、少しずらして読めるようにする。だいじょうぶな図は、そのまま返す。
 *
 *  単元の図は、ふつうの数なら重ならないように作ってある。これは、めずらしい数（とても近い2点、けた数の多い数）が
 *  打たれたときのための、最後の手当て。Builder の done が、ぜんぶの図にかける。
 *  動かすのは文字だけ（線や点は動かさない）。寸法（dim）の文字は動かさず、相手のほうを動かす。 */
export function tidy(s: Scene): Scene {
  const was = tidied.get(s);
  if (was) return was;
  const r = tidyUp(s, BASE_W);
  tidied.set(s, r);
  tidied.set(r, r);
  return r;
}
function tidyUp(s: Scene, W: number): Scene {
  const H = sceneHeight(s, W),
    T = transform(s, W, H);
  const L = s.els.flatMap((e, i) => {
    const l = labelOf(e, T);
    return l && l.o > 0.2 ? [{ i, e, l, r: labelRect(l), dx: 0, dy: 0, z: 1 }] : [];
  });
  type Lab = (typeof L)[number];
  const moved = new Set<Lab>();
  const move = (a: Lab, dx: number, dy: number): void => {
    a.dx += dx;
    a.dy += dy;
    a.r = { x0: a.r.x0 + dx, x1: a.r.x1 + dx, y0: a.r.y0 + dy, y1: a.r.y1 + dy };
    moved.add(a);
  };
  /* わくから出ている文字を、中へ */
  for (const a of L) {
    const { x0, y0, x1, y1 } = a.r;
    if (a.e.k !== 'txt' || (x0 >= -3 && y0 >= -4 && x1 <= W + 3 && y1 <= H + 4)) continue;
    const w = x1 - x0;
    if (w > W - 4) {
      /* 長すぎるときは、小さくする */
      const z = Math.max(0.62, (W - 6) / w);
      a.z = z;
      const cx = (x0 + x1) / 2,
        cy = (y0 + y1) / 2;
      a.r = { x0: cx - (w * z) / 2, x1: cx + (w * z) / 2, y0: cy - ((y1 - y0) * z) / 2, y1: cy + ((y1 - y0) * z) / 2 };
      /* 左右のはしで止めた文字は、小さくすると、その分だけ寄る */
      const an = a.l.anchor === 'l' ? -1 : a.l.anchor === 'r' ? 1 : 0;
      a.dx -= (an * w * (1 - z)) / 2;
    }
    move(a, a.r.x0 < 1 ? 1 - a.r.x0 : a.r.x1 > W - 1 ? W - 1 - a.r.x1 : 0, a.r.y0 < 0 ? -a.r.y0 : a.r.y1 > H ? H - a.r.y1 : 0);
  }
  const clash = (): [Lab, Lab] | null => {
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (lapOf(L[i].r, L[j].r) > 0.3 && !(stuck.has(L[i]) && stuck.has(L[j]))) return [L[i], L[j]];
    return null;
  };
  const stuck = new Set<Lab>();
  let hit = clash();
  if (!hit && !moved.size) return s;
  /* 線（文字が線の上に来ないように） */
  const lines = s.els.flatMap((e): number[][] => {
    if (e.k === 'seg') return [[T.x(e.a), T.y(e.a), T.x(e.b), T.y(e.b)]];
    if (e.k === 'poly' && e.line !== false && e.p.length <= 40) {
      const q = e.p.map((p) => [T.x(p), T.y(p)]);
      return q.slice(e.open ? 1 : 0).map((p, i) => [...(e.open ? q[i] : (q[i - 1] ?? q[q.length - 1])), ...p]);
    }
    return [];
  });
  const over = (r: Rect): number => lines.filter((g) => crosses({ x0: r.x0 + 2, x1: r.x1 - 2, y0: r.y0 + 3, y1: r.y1 - 3 }, g[0], g[1], g[2], g[3])).length;
  /** 動かしにくさ。目もりの数は、もとの所にあってほしい。点の名前は、動かしやすい */
  const heavy = (a: Lab): number => (/^ax|g[xy]t$/.test(a.e.id) && /\d/.test(a.l.text) ? 2.2 : /^[A-Z]′?$/.test(a.l.text) ? 1 : 1.4);
  for (let round = 0; hit && round < 14; round++) {
    let best: { a: Lab; d: P2; c: number } | null = null;
    for (const a of hit) {
      if (a.e.k !== 'txt') continue;
      const base = over(a.r);
      for (const d of NUDGE) {
        const far = Math.hypot(d[0], d[1]) * heavy(a);
        if (best && far >= best.c) continue;
        const r = { x0: a.r.x0 + d[0], x1: a.r.x1 + d[0], y0: a.r.y0 + d[1], y1: a.r.y1 + d[1] };
        if (r.x0 < -1 || r.y0 < -2 || r.x1 > W + 1 || r.y1 > H + 2) continue;
        if (L.some((b) => b !== a && lapOf(r, b.r) > 0.04)) continue;
        const c = far + Math.max(0, over(r) - base) * 9;
        if (!best || c < best.c) best = { a, d, c };
      }
    }
    if (best) move(best.a, best.d[0], best.d[1]);
    else hit.forEach((a) => stuck.add(a));
    hit = clash();
  }
  if (!moved.size) return s;
  const at = new Map([...moved].map((a) => [a.i, a]));
  const r1 = (v: number): number => Math.round(v * 10) / 10;
  return {
    ...s,
    els: s.els.map((e, i) => {
      const a = at.get(i);
      return a && e.k === 'txt' ? { ...e, dx: r1((e.dx ?? 0) + a.dx), dy: r1((e.dy ?? 0) + a.dy), ...(a.z < 1 ? { size: r1((e.size ?? 15) * a.z) } : {}) } : e;
    }),
  };
}
/** tidy で文字をずらした図 to へ向かう動きでも、文字がとちゅうで飛ばないように、ずれを少しずつ足す */
export function tidyTween(f: (t: number) => Scene, to: Scene): (t: number) => Scene {
  const end = tidy(to);
  if (end === to) return f;
  const off = new Map<string, P2>();
  to.els.forEach((e, i) => {
    const n = end.els[i];
    if (e.k === 'txt' && n.k === 'txt' && n !== e) off.set(e.id, [(n.dx ?? 0) - (e.dx ?? 0), (n.dy ?? 0) - (e.dy ?? 0)]);
  });
  return (t) => {
    const s = f(t);
    return { ...s, els: s.els.map((e) => (e.k === 'txt' && off.has(e.id) ? { ...e, dx: (e.dx ?? 0) + off.get(e.id)![0] * t, dy: (e.dy ?? 0) + off.get(e.id)![1] * t } : e)) };
  };
}

export { angleAt, centroid, dirOf, dist, lerpP, mid, polar };
