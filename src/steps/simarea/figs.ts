/* 平面の図。座標は、そのまま px（よこ 327、上が +y）。
 *
 * この単元の図は、どれも同じ約束でかく。
 *   ・面積や体積の「比の数」は、丸で囲んだ数（tag）で、図の中に置く。cm² のついた数と見まちがえないように
 *   ・図の右の「一覧」（legend）に、求まったものから順にならべる
 *   ・長さの比は、辺のすぐそばに、丸なしで書く */
import { centroid, foot, lerpP, polar, type P2 } from '../../figure/geom.ts';
import { ang, circ, poly, seg, sideTxt, txt, vtxFree, type El, type Pen, type Scene } from '../../figure/scene.ts';

export { centroid, foot, lerpP, type El, type P2, type Pen, type Scene };
export const W = 327;
type Maybe = El | null | undefined | false;
export const frame = (els: readonly (Maybe | Maybe[])[], h: number, alt: string): Scene => ({ view: { x0: 0, x1: W, y0: 0, y1: h }, stretch: true, h: h + 16, pad: [8, 8, 8, 8], els: els.flat().filter((e): e is El => !!e), alt });
export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/** 比の数（丸で囲む） */
export function tag(id: string, p: P2, n: number | string, o: { pen?: Pen; hot?: boolean } = {}): El[] {
  const t = String(n),
    r = t.length <= 2 ? 12 : t.length === 3 ? 16 : t.length === 4 ? 20 : 24;
  return [
    circ(id, p, r, { pen: o.pen ?? 'k', w: 2, fill: 0.1, enter: 'fade', ...(o.hot ? { hot: true } : {}) }),
    txt(`${id}t`, p, t, { pen: o.pen ?? 'k', size: t.length <= 3 ? 14 : 13, bold: true, box: true }),
  ];
}

/* ---- 右の一覧 ---- */
export interface Leg {
  id: string;
  /** 名前（mx の記法） */
  name: string;
  /** 比の数 */
  n?: number | string;
  /** 大きさ（mx の記法。'12\'cm\'^2' など） */
  v?: string;
  pen?: Pen;
  hot?: boolean;
}
export function legend(ls: readonly (Leg | null | undefined | false)[], x: number, top: number): El[] {
  let y = top;
  const out: El[] = [];
  for (const l of ls) {
    if (!l) continue;
    y -= 13;
    out.push(txt(`g${l.id}`, [x, y], l.name, { anchor: 'l', size: 14, pen: l.pen ?? 'k' }));
    if (l.n !== undefined) out.push(...tag(`g${l.id}n`, [W - (String(l.n).length > 2 ? 17 : 14), y], l.n, { pen: l.pen, hot: l.hot }));
    y -= 13;
    if (l.v !== undefined) {
      y -= 9;
      out.push(txt(`g${l.id}v`, [x + 4, y], l.v, { anchor: 'l', size: 15, pen: l.pen ?? 'k', bold: true, ...(l.hot && l.n === undefined ? { hot: true } : {}) }));
      y -= 12;
    }
    y -= 6;
  }
  return out;
}

/* ---- 点と線の図 ---- */
export interface MeshO {
  pts: Record<string, P2>;
  /** 線（2文字ずつ）。うしろに ' をつけると点線 */
  segs: readonly string[];
  fills?: readonly ({ p: string; pen: Pen; fill?: number; hot?: boolean } | null | undefined | false)[];
  /** 線を色で目立たせる */
  glow?: readonly ({ s: string; pen: Pen } | null | undefined | false)[];
  /** 線のそばの文字（長さや、長さの比）。from の反対がわに置く */
  marks?: readonly ({ s: string; v: string; from: string | P2; pen?: Pen; d?: number; at?: number; size?: number } | null | undefined | false)[];
  tags?: readonly ({ at: string | P2; n: number | string; pen?: Pen; hot?: boolean; id?: string } | null | undefined | false)[];
  legend?: readonly (Leg | null | undefined | false)[];
  legX?: number;
  /** 頂点の名前（省くと、ぜんぶ） */
  names?: string;
  /** 名前の置き場所を決めておくとき（px のずらし。下が正） */
  nameAt?: Record<string, readonly [number, number]>;
  /** 平行の印 */
  par?: readonly string[];
  /** 高さ：頂点から線に下ろす */
  high?: { from: string; to: string; id?: string }[];
  h: number;
  alt: string;
  extra?: readonly Maybe[];
}
export function mesh(o: MeshO): Scene {
  const P = (c: string): P2 => o.pts[c];
  const cen = centroid(Object.values(o.pts));
  const lines: [P2, P2][] = o.segs.map((s) => [P(s[0]), P(s[1])]);
  const at = (x: string | P2): P2 => (typeof x === 'string' ? centroid([...x].map(P)) : x);
  const els: Maybe[] = [];
  for (const f of o.fills ?? []) if (f) els.push(poly(`f${f.p}`, [...f.p].map(P), { pen: f.pen, fill: f.fill ?? 0.24, line: false, enter: 'fade', ...(f.hot ? { hot: true, line: true, w: 2.4 } : {}) }));
  els.push(...(o.extra ?? []));
  for (const s of o.segs) els.push(seg(`s${s[0]}${s[1]}`, P(s[0]), P(s[1]), s[2] ? { dash: true, w: 1.5, pen: 'g' } : { w: 2, ...(o.par?.includes(s) ? { par: 1 } : {}) }));
  for (const h of o.high ?? []) {
    const f = foot(P(h.from), P(h.to[0]), P(h.to[1])),
      id = h.id ?? `h${h.from}`,
      far = Math.hypot(P(h.to[0])[0] - f[0], P(h.to[0])[1] - f[1]) > 14 ? P(h.to[0]) : P(h.to[1]);
    els.push(seg(id, P(h.from), f, { dash: true, pen: 'e', w: 2, hot: true }), ang(`${id}r`, P(h.from), f, far, { right: true, r: 8, pen: 'e' }));
  }
  for (const g of o.glow ?? []) if (g) els.push(seg(`w${g.s}`, P(g.s[0]), P(g.s[1]), { pen: g.pen, w: 5, hot: true }));
  for (const t of o.tags ?? []) if (t) els.push(...tag(t.id ?? `t${typeof t.at === 'string' ? t.at : t.at.map(Math.round).join('_')}`, at(t.at), t.n, { pen: t.pen, hot: t.hot }));
  for (const m of o.marks ?? []) if (m) els.push(sideTxt(`m${m.s}`, P(m.s[0]), P(m.s[1]), m.v, at(m.from), { d: m.d ?? 13, at: m.at ?? 0.5, pen: m.pen ?? 'k', size: m.size ?? 15, bold: true, ...(o.high?.length ? { box: true } : {}) }));
  for (const c of o.names ?? Object.keys(o.pts).join('')) els.push(o.nameAt?.[c] ? txt(`n${c}`, P(c), c, { dx: o.nameAt[c][0], dy: o.nameAt[c][1], size: 15, ...(o.high?.length ? { box: true } : {}) }) : vtxFree(`n${c}`, P(c), c, lines, 1, { from: cen, size: 15, d: 12, ...(o.high?.length ? { box: true } : {}) }));
  if (o.legend) els.push(...legend(o.legend, o.legX ?? 226, o.h - 2));
  return frame(els, o.h, o.alt);
}

/** 三角形 ABC を、1辺 n こずつの同じ小さい三角形に分ける線 */
export function triGrid(id: string, A: P2, B: P2, C: P2, n: number, o: number = 0.55): El[] {
  const out: El[] = [];
  for (let k = 1; k < n; k++) {
    const t = k / n;
    out.push(
      seg(`${id}h${k}`, lerpP(A, B, t), lerpP(A, C, t), { w: 1.2, pen: 'g', o }),
      seg(`${id}l${k}`, lerpP(B, A, t), lerpP(B, C, t), { w: 1.2, pen: 'g', o }),
      seg(`${id}r${k}`, lerpP(C, A, t), lerpP(C, B, t), { w: 1.2, pen: 'g', o }),
    );
  }
  return out;
}

/* ---- 相似な2つの図形をならべた図 ---- */
export type Flat = 'tri' | 'rect' | 'pent' | 'circ';
export interface PairO {
  a: number;
  b: number;
  shape: Flat;
  /** 小さい同じ形に分ける（1辺を a こ、b こに） */
  tile?: boolean;
  /** 辺の下に書く文字 */
  side?: readonly [string | undefined, string | undefined];
  tags?: readonly [number | string | undefined, number | string | undefined];
  /** 面積など（下に書く） */
  val?: readonly [string | undefined, string | undefined];
  /** 目立たせる図形 */
  hot?: 0 | 1 | 2;
  glow?: 'side' | 'around' | 'both';
  /** 小さい1つ分を目立たせる */
  one?: boolean;
  /** 図の上に出す文 */
  top?: string;
  names?: readonly [string, string];
  alt?: string;
}
const NAME: Record<Flat, string> = { tri: '三角形', rect: '長方形', pent: '正五角形', circ: '円' };
/** 図の下に書く文字の位置（分数は、たてに長い）。[辺の文字、量の文字、図の底] */
export function under(side: PairO['side'], val: PairO['val']): [number, number, number] {
  const f = (x?: readonly (string | undefined)[]): boolean => !!x?.some((t) => t?.includes('['));
  const a = f(side) ? 21 : 13,
    b = a + (f(side) ? 9 : 0) + (f(val) ? 29 : 20);
  return [a, b, b + (f(val) ? 18 : 9)];
}
/** 比が大きくちがうときは、見やすい比にとどめる */
export function shown(a: number, b: number, m: number = 4): [number, number] {
  const k = clamp(b / a, 1 / m, m);
  return k >= 1 ? [1, k] : [1 / k, 1];
}
export const canTile = (a: number, b: number): boolean => Math.max(a, b) <= 6 && Math.max(a, b) / Math.min(a, b) <= 4;
export function pairFig(o: PairO): Scene {
  const [ka, kb] = shown(o.a, o.b),
    asp = { tri: 0.84, rect: 0.72, pent: 0.96, circ: 1 }[o.shape];
  const s = Math.min(276 / (ka + kb), 122 / (Math.max(ka, kb) * asp));
  const w = [ka * s, kb * s],
    gap = Math.min(70, (W - w[0] - w[1]) / 3),
    x0 = (W - w[0] - w[1] - gap) / 2,
    X = [x0, x0 + w[0] + gap],
    [dl, dv, base] = under(o.side, o.val),
    topH = o.top ? (o.top.includes('[') ? 60 : 44) : 22,
    H = base + Math.max(...w) * asp + topH;
  const tile = !!o.tile && canTile(o.a, o.b);
  const pens: Pen[] = ['a', 'b'],
    nm = o.names ?? ['P', 'Q'];
  const els: Maybe[] = [];
  [0, 1].forEach((i) => {
    const id = i ? 'q' : 'p',
      x = X[i],
      ww = w[i],
      hh = ww * asp,
      n = i ? o.b : o.a,
      pen = pens[i],
      hot = o.hot === i || o.hot === 2;
    const L: P2 = [x, base],
      R: P2 = [x + ww, base],
      T: P2 = [x + ww * 0.42, base + hh],
      c: P2 = [x + ww / 2, base + hh / 2];
    const look = { pen, fill: 0.2, w: 2.4, ...(hot ? { hot: true } : {}) };
    let mid: P2 = c;
    if (o.shape === 'tri') {
      els.push(poly(id, [T, L, R], look));
      mid = centroid([T, L, R]);
      if (tile) els.push(...triGrid(`${id}g`, T, L, R, n));
      if (tile && o.one) els.push(poly(`${id}1`, [T, lerpP(T, L, 1 / n), lerpP(T, R, 1 / n)], { pen: 'e', fill: 0.45, w: 2, hot: true }));
    } else if (o.shape === 'rect') {
      els.push(poly(id, [[x, base + hh], L, R, [x + ww, base + hh]], look));
      if (tile)
        for (let k = 1; k < n; k++)
          els.push(seg(`${id}gv${k}`, [x + (ww * k) / n, base], [x + (ww * k) / n, base + hh], { w: 1.2, pen: 'g', o: 0.55 }), seg(`${id}gh${k}`, [x, base + (hh * k) / n], [x + ww, base + (hh * k) / n], { w: 1.2, pen: 'g', o: 0.55 }));
      if (tile && o.one) els.push(poly(`${id}1`, [[x, base + hh], [x, base + hh - hh / n], [x + ww / n, base + hh - hh / n], [x + ww / n, base + hh]], { pen: 'e', fill: 0.45, w: 2, hot: true }));
    } else {
      if (tile) {
        els.push(poly(`${id}bx`, [[x, base], [x + ww, base], [x + ww, base + ww], [x, base + ww]], { pen: 'g', w: 1.2, dash: true, o: 0.7 }));
        for (let k = 1; k < n; k++)
          els.push(seg(`${id}gv${k}`, [x + (ww * k) / n, base], [x + (ww * k) / n, base + ww], { w: 1, pen: 'g', o: 0.45 }), seg(`${id}gh${k}`, [x, base + (ww * k) / n], [x + ww, base + (ww * k) / n], { w: 1, pen: 'g', o: 0.45 }));
      }
      if (o.shape === 'circ') els.push(circ(id, c, ww / 2, look));
      else
        els.push(
          poly(
            id,
            [0, 1, 2, 3, 4].map((k) => polar([c[0], base + ww * 0.475], ww * 0.525, 90 + 72 * k)),
            look,
          ),
        );
      if (o.shape === 'pent') mid = [c[0], base + ww * 0.475];
    }
    /* 円は、直径を長さとして書く */
    const SA: P2 = o.shape === 'circ' ? [x, c[1]] : o.shape === 'pent' ? [c[0] - ww * 0.309, base + ww * 0.05] : L,
      SB: P2 = o.shape === 'circ' ? [x + ww, c[1]] : o.shape === 'pent' ? [c[0] + ww * 0.309, base + ww * 0.05] : R;
    if (o.glow === 'side' || o.glow === 'both') els.push(seg(`${id}s`, SA, SB, { pen: 'c', w: 4.5, hot: true }));
    else if (o.shape === 'circ' && o.side?.[i]) els.push(seg(`${id}s`, SA, SB, { pen: 'c', w: 1.6, dash: true }));
    if (o.glow === 'both') els.push(seg(`${id}u`, [x - 6, base], [x - 6, base + hh], { pen: 'e', w: 3, ends: '<>', hot: true }));
    if (o.side?.[i]) els.push(txt(`${id}l`, [c[0], base - dl], o.side[i]!, { pen: 'c', size: 15, bold: true }));
    if (o.val?.[i]) els.push(txt(`${id}v`, [c[0], base - dv], o.val[i]!, { pen, size: 15, bold: true }));
    if (o.tags?.[i] !== undefined) els.push(...tag(`${id}t`, mid, o.tags[i]!, { pen }));
    els.push(txt(`${id}n`, [o.shape === 'tri' ? T[0] : c[0], base + (o.shape === 'circ' || o.shape === 'pent' ? ww : hh) + 11], nm[i], { size: 16, pen, bold: true }));
  });
  if (o.top) els.push(txt('top', [W / 2, H - (topH > 50 ? 19 : 11)], o.top, { pen: 'e', size: 15, bold: true }));
  return frame(els, H, o.alt ?? `相似な2つの${NAME[o.shape]} ${nm.join(' と ').replace(/"/g, '')}${tile ? '。同じ大きさの小さい形に分けてある' : ''}`);
}

/* ---- 三角形を、底辺に平行な線で切った図 ---- */
export interface NestO {
  /** 上から順に、AB を分ける比（2つか3つ） */
  cuts: readonly number[];
  /** 小さい三角形に分ける */
  tile?: boolean;
  tags?: readonly (number | string | undefined)[];
  /** 辺 AB の横の比（省くと cuts） */
  marks?: readonly (string | undefined)[] | false;
  /** DE と BC の横に書く数（DE:BC で問題が出たとき） */
  bcm?: readonly [string, string];
  /** AD と AB の横に書く数（AD:AB で問題が出たとき） */
  abm?: readonly [string, string];
  /** 目立たせる部分（上から何番目か。'all' は △ABC 全体） */
  hot?: number | 'all' | 'tri';
  legend?: MeshO['legend'];
  /** 全体の一辺（AB の長さの比）を、AB の外がわに書く */
  glow?: MeshO['glow'];
  alt?: string;
}
/** ならんだ数の割合を、図で見分けられる大きさにとどめる */
export function parts(ns: readonly number[], min: number): number[] {
  const s = ns.reduce((a, b) => a + b, 0);
  let r = ns.map((n) => n / s);
  for (let i = 0; i < 6; i++) {
    r = r.map((x) => Math.max(x, min));
    const t = r.reduce((a, b) => a + b, 0),
      big = r.filter((x) => x > min).reduce((a, b) => a + b, 0) || 1;
    r = r.map((x) => (x > min ? x - ((t - 1) * x) / big : x));
  }
  return r;
}
const NEST_PENS: Pen[] = ['a', 'b', 'c'];
/** AB 全体の長さを、辺の外がわに、両はしに矢印のついた線で書く */
function abLine(A: P2, B: P2, v: string): El[] {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]),
    n: P2 = [(B[1] - A[1]) / L, (A[0] - B[0]) / L],
    at = (p: P2, d: number): P2 => [p[0] + n[0] * d, p[1] + n[1] * d];
  return [seg('abk', at(A, 26), at(B, 26), { pen: 'd', w: 1.8, ends: '<>' }), txt('abt', at(lerpP(A, B, 0.5), 40), v, { pen: 'd', size: 15, bold: true })];
}
export function nestFig(o: NestO): Scene {
  const n = o.cuts.length,
    H = n > 2 ? 206 : 188,
    A: P2 = [104, H - 22],
    B: P2 = [26, 22],
    C: P2 = [204, 22];
  const total = o.cuts.reduce((a, b) => a + b, 0);
  const f = parts(o.cuts, n > 2 ? 0.24 : 0.26),
    exact = f.every((x, i) => Math.abs(x - o.cuts[i] / total) < 1e-9);
  const pts: Record<string, P2> = { A, B, C };
  let t = 0;
  const lv = ['DE', 'FG'].slice(0, n - 1);
  lv.forEach((q, i) => {
    t += f[i];
    pts[q[0]] = lerpP(A, B, t);
    pts[q[1]] = lerpP(A, C, t);
  });
  const L = ['A', ...lv.map((q) => q[0]), 'B'],
    R = ['A', ...lv.map((q) => q[1]), 'C'];
  const reg = (i: number): string => (i === 0 ? `A${L[1]}${R[1]}` : `${L[i]}${L[i + 1]}${R[i + 1]}${R[i]}`);
  const at = (i: number): P2 => {
    const c = centroid([...reg(i)].map((x) => pts[x]));
    return i === 0 ? [c[0], c[1] - 3] : c;
  };
  return mesh({
    pts,
    segs: ['AB', 'BC', 'AC', ...lv],
    par: [...lv, 'BC'],
    fills: [
      ...o.cuts.map((_, i) => ({ p: reg(i), pen: NEST_PENS[i], fill: o.hot === undefined || o.hot === i || (o.hot === 'tri' && i === 0) ? 0.26 : o.hot === 'all' ? 0.16 : 0.07, hot: o.hot === i || (o.hot === 'tri' && i === 0) })),
      o.hot === 'all' && { p: 'ABC', pen: 'd' as Pen, fill: 0.1, hot: true },
    ],
    extra: [...(o.tile && exact && total <= 7 ? triGrid('g', A, B, C, total) : []), ...(o.abm ? abLine(A, B, o.abm[1]) : [])],
    glow: o.glow,
    marks: o.bcm ? (o.tile ? [] : [{ s: 'DE', v: o.bcm[0], from: 'A', pen: 'c' as Pen, d: 14 }, { s: 'BC', v: o.bcm[1], from: 'A', pen: 'c' as Pen, d: 13 }]) : o.abm ? [{ s: 'AD', v: o.abm[0], from: 'C', pen: 'c' as Pen, d: 13 }] : o.marks === false ? [] : o.cuts.map((c, i) => ({ s: L[i] + L[i + 1], v: o.marks ? (o.marks[i] ?? '') : String(c), from: 'C', pen: 'c' as Pen, d: 15 })),
    tags: o.cuts.map((_, i) => o.tags?.[i] !== undefined && { id: `t${i}`, at: at(i), n: o.tags[i]!, pen: NEST_PENS[i], hot: o.hot === i }),
    legend: o.legend,
    legX: 222,
    h: H,
    alt: o.alt ?? `三角形 ABC を、BC に平行な線${n > 2 ? '2本 DE、FG' : 'DE'} で切った図`,
  });
}

/* ---- 三角形の中の図（底辺の比） ---- */
/** 底辺 BC の上に D（E）、AD の上に E がある三角形 */
export function fanPts(bd: number, dc: number, ae?: number, ed?: number): Record<string, P2> {
  const A: P2 = [92, 168],
    B: P2 = [16, 40],
    C: P2 = [210, 40];
  const D = lerpP(B, C, parts([bd, dc], 0.22)[0]);
  return { A, B, C, D, ...(ae && ed ? { E: lerpP(A, D, parts([ae, ed], 0.28)[0]) } : {}) };
}

/* ---- 台形・平行四辺形 ---- */
export function trapPts(a: number, b: number): Record<string, P2> {
  const [x, y] = shown(a, b, 3.2),
    u = 188 / Math.max(x, y),
    H = 166,
    y0 = 24;
  const lx = 24;
  const [ta, tb] = [x * u, y * u];
  /* 短いほうを、少し左に寄せて置く（左右がちがう、ふつうの台形にする） */
  const off = Math.abs(ta - tb) * 0.36;
  const A: P2 = [lx + (ta < tb ? off : 0), H],
    D: P2 = [A[0] + ta, H],
    B: P2 = [lx + (ta < tb ? 0 : off), y0],
    C: P2 = [B[0] + tb, y0];
  return { A, B, C, D, O: lerpP(A, C, x / (x + y)) };
}
export function paraPts(be?: number, ec?: number, cf?: number, fd?: number): Record<string, P2> {
  const A: P2 = [54, 166],
    B: P2 = [18, 30],
    C: P2 = [186, 30],
    D: P2 = [222, 166];
  const out: Record<string, P2> = { A, B, C, D };
  if (be && ec) out.E = lerpP(B, C, parts([be, ec], 0.24)[0]);
  if (cf && fd) out.F = lerpP(C, D, parts([cf, fd], 0.24)[0]);
  return out;
}
