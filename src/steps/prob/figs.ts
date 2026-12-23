/* 確率の図。どの図も「全部の場合」を1つずつならべて、条件に合うものに色をつける。
 *
 *   itemsFig  さいころの目・カード・玉を、1列（何列か）にならべる（1回だけの問題）
 *   gridFig   たてとよこの表（2つのさいころ・くじ・2回とりだす玉）
 *   treeFig   樹形図（硬貨・じゃんけん・ならべ方）。左から右へ、1段ずつのびる
 *   wallFig   たくさんの場合を、小さなますにぜんぶ書く（120通りまで）
 * 色のきまり：#a{青} 全部の場合、#b{だいだい} 当てはまる場合。式の色とそろえる。 */
import { boxAt, paper as paper0, at, PW } from '../../figure/chart.ts';
import { circ, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { mWidth, mx } from '../../math/m.ts';

/** 図の紙。読み上げの説明（alt）には記法が使えないので、式の印（$）をとっておく */
export const paper: typeof paper0 = (els, h, alt, ...rest) => paper0(els, h, alt.replace(/\$/g, ''), ...rest);
export { at, boxAt, PW };

/** 図に置く「もの」 */
export type Look =
  | { t: 'die'; n: number }
  | { t: 'card'; v: string }
  | { t: 'ball'; c: 'r' | 'w' | 'b'; v?: string }
  | { t: 'lot'; win: boolean; v?: string }
  | { t: 'coin'; v: string; cap?: string }
  | { t: 'word'; v: string; pen?: Pen };

const PIP: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
export const BALL_PEN: Record<'r' | 'w' | 'b', Pen> = { r: 'e', w: 'g', b: 'a' };
export const wOf = (v: string, size: number): number => mWidth(mx(v)) * size;
/** 文字を、幅 w に入る大きさにする */
export const fit = (v: string, size: number, w: number, min: number = 9): number => Math.max(min, Math.min(size, (size * w) / Math.max(1, wOf(v, size))));

/** もの1つ。(x, y) が真ん中、s が大きさ（px） */
export function draw(id: string, L: Look, x: number, y: number, s: number, o: number = 1): El[] {
  const op = o < 1 ? { o } : {};
  switch (L.t) {
    case 'die':
      return [
        boxAt(`${id}-b`, x - s / 2, y - s / 2, s, s, { w: 1.5, ...op }),
        ...PIP[L.n].map(([a, b], i) => circ(`${id}-p${i}`, at(x + a * s * 0.27, y + b * s * 0.27), s * (L.n === 1 ? 0.14 : 0.095), { fill: 1, line: false, enter: 'fade', ...(L.n === 1 ? { pen: 'e' as const } : {}), ...op })),
      ];
    case 'card':
      return [boxAt(`${id}-b`, x - s * 0.42, y - s / 2, s * 0.84, s, { w: 1.5, ...op }), txt(`${id}-t`, at(x, y), L.v, { size: fit(L.v, s * 0.55, s * 0.72), ...op })];
    case 'ball':
      return [
        circ(`${id}-b`, at(x, y), s / 2, { pen: BALL_PEN[L.c], fill: L.c === 'w' ? 0.04 : 0.32, w: 1.6, enter: 'pop', ...op }),
        ...(L.v ? [txt(`${id}-t`, at(x, y), L.v, { size: Math.max(9.5, s * 0.6), ...op })] : []),
      ];
    case 'lot':
      return [
        boxAt(`${id}-b`, x - s * 0.4, y - s / 2, s * 0.8, s, { pen: L.win ? 'e' : 'g', fill: L.win ? 0.2 : 0.05, w: 1.4, ...op }),
        txt(`${id}-t`, at(x, y), `"${L.win ? '当' : 'は'}${L.v ?? ''}"`, { size: fit(`"${L.win ? '当' : 'は'}${L.v ?? ''}"`, s * 0.5, s * 0.72), ...(L.win ? { pen: 'e' as const, bold: true } : {}), ...op }),
      ];
    case 'coin':
      return [circ(`${id}-b`, at(x, y), s / 2, { w: 1.6, fill: L.v === '表' ? 0.12 : 0.02, ...(L.v === '表' ? { pen: 'c' as const } : { pen: 'g' as const }), ...op }), txt(`${id}-t`, at(x, y), L.v, { size: s * (s < 24 ? 0.58 : 0.46), ...op })];
    default:
      return [txt(`${id}-t`, at(x, y), L.v, { size: s, ...(L.pen ? { pen: L.pen } : {}), ...op })];
  }
}

/* ---- はじめの絵 ---- */

/** ものを大きく1列にならべて、下に名前を書く */
export function showFig(items: readonly { L: Look; cap?: string }[], alt: string, o: { s?: number; head?: string } = {}): Scene {
  const n = items.length,
    gap = Math.min(92, (PW - 10) / n),
    s = Math.min(o.s ?? 46, gap - 7),
    cap = items.some((x) => x.cap),
    top = o.head ? 24 : 4;
  const x0 = PW / 2 - (gap * (n - 1)) / 2;
  return paper(
    [
      ...(o.head ? [txt('head', at(PW / 2, 9), o.head, { size: 13.5 })] : []),
      ...items.flatMap((it, i) => [...draw(`s${i}`, it.L, x0 + i * gap, top + s / 2, it.L.t === 'word' ? s * 0.6 : s), ...(it.cap ? [txt(`sc${i}`, at(x0 + i * gap, top + s + 13), it.cap, { size: fit(it.cap, 13, gap - 4) })] : [])]),
    ],
    top + s + (cap ? 24 : 6),
    alt,
  );
}

/* ---- 1つずつならべた図（1回だけの問題） ---- */

export interface ItemsSt {
  /** 全部の場合に、青いわくをつける */
  all?: boolean;
  /** 当てはまるものに、色をつける */
  hits?: boolean;
  /** 図の下に書くことば（全部で 6 通り、など） */
  foot?: string;
}
export function itemsFig(ls: readonly Look[], hit: (i: number) => boolean, st: ItemsSt, alt: string, o: { cols?: number; mark?: (i: number) => Pen[] } = {}): Scene {
  const n = ls.length,
    cols = o.cols ?? (n <= 7 ? n : n <= 20 ? Math.ceil(n / 2) : n <= 30 ? 10 : n <= 60 ? 12 : 15),
    rows = Math.ceil(n / cols);
  const cw = Math.min(54, PW / cols),
    rh = Math.min(cw + 4, rows > 1 ? 200 / rows : 60),
    s = Math.min(cw, rh) - (n > 30 ? 5 : 10),
    x0 = (PW - cw * cols) / 2;
  const els: El[] = [];
  ls.forEach((L, i) => {
    const x = x0 + (i % cols) * cw,
      y = Math.floor(i / cols) * rh;
    const h = !!st.hits && hit(i),
      ms = o.mark?.(i) ?? [];
    if (st.all) els.push(boxAt(`f${i}`, x + 1.5, y + 1.5, cw - 3, rh - 3, { pen: h ? 'b' : 'a', fill: h ? 0.34 : 0.1, w: h ? 2.2 : 1 }));
    /* 2つの条件の色は、左半分と右半分に分けてぬる。両方に合うものは、2色になる */
    ms.forEach((p) => els.push(boxAt(`m${p}${i}`, x + 1.5 + (p === 'd' ? (cw - 3) / 2 : 0), y + 1.5, (cw - 3) / 2, rh - 3, { pen: p, fill: 0.4, line: false })));
    els.push(...draw(`i${i}`, L, x + cw / 2, y + rh / 2, s, st.hits && !h ? 0.4 : 1));
  });
  const H = rows * rh;
  if (st.foot) els.push(txt('foot', at(PW / 2, H + 14), st.foot, { size: 14 }));
  return paper(els, H + (st.foot ? 26 : 2), alt);
}

/* ---- 表 ---- */

export interface GridDef {
  rows: readonly Look[];
  cols: readonly Look[];
  /** たての見出し・よこの見出しの名前（3字まで） */
  rn: string;
  cn: string;
  /** ますの中身（mx） */
  val: (i: number, j: number) => string;
  hit: (i: number, j: number) => boolean;
  /** 'x' ありえないます（同じカードを2回など）、'd' 順番だけちがう同じ組 */
  off?: (i: number, j: number) => 'x' | 'd' | null;
  alt: string;
}
export interface GridSt {
  /** 全部のますを青くする行の数（省くと全部） */
  rows?: number;
  vals?: boolean;
  hits?: boolean;
  /** 'd' のますを、うすくする */
  dup?: boolean;
  /** 図の下のことば */
  foot?: string;
}
export function gridFig(g: GridDef, st: GridSt): Scene {
  const nr = g.rows.length,
    nc = g.cols.length;
  const L = 46,
    T = 30,
    rh = Math.min(27, 198 / nr),
    cw = Math.min(60, (PW - L) / nc),
    W = L + cw * nc,
    x0 = (PW - W) / 2,
    X = (j: number): number => x0 + L + j * cw,
    Y = (i: number): number => T + i * rh,
    s = Math.min(21, rh - 4, cw - 4);
  const els: El[] = [];
  const done = st.rows ?? nr;
  for (let i = 0; i < nr; i++)
    for (let j = 0; j < nc; j++) {
      const off = g.off?.(i, j) ?? null,
        h = !!st.hits && !off && g.hit(i, j);
      if (off === 'x') els.push(boxAt(`f${i}-${j}`, X(j), Y(i), cw, rh, { pen: 'g', fill: 0.3, line: false }), seg(`x${i}-${j}`, at(X(j) + 3, Y(i) + rh - 3), at(X(j) + cw - 3, Y(i) + 3), { pen: 'g', w: 1 }));
      else if (off === 'd' && st.dup) els.push(boxAt(`f${i}-${j}`, X(j), Y(i), cw, rh, { pen: 'g', fill: 0.1, line: false }));
      else if (i < done) els.push(boxAt(`f${i}-${j}`, X(j), Y(i), cw, rh, { pen: h ? 'b' : 'a', fill: h ? 0.42 : 0.12, line: false }));
    }
  els.push(boxAt('hr', x0, 0, W, T, { pen: 'g', fill: 0.14, line: false, enter: 'none' }), boxAt('hc', x0, T, L, nr * rh, { pen: 'g', fill: 0.14, line: false, enter: 'none' }));
  for (let i = 0; i <= nr; i++) els.push(seg(`gh${i}`, at(x0, Y(i)), at(x0 + W, Y(i)), { w: i === 0 || i === nr ? 1.4 : 0.8, pen: 'g', enter: 'none' }));
  for (let j = 0; j <= nc; j++) els.push(seg(`gv${j}`, at(X(j), 0), at(X(j), Y(nr)), { w: j === 0 || j === nc ? 1.4 : 0.8, pen: 'g', enter: 'none' }));
  els.push(seg('diag', at(x0, 0), at(x0 + L, T), { w: 0.8, pen: 'g', enter: 'none' }), ...(/[^"]/.test(g.rn) ? [txt('rn', at(x0 + 1, T - 8), g.rn, { size: fit(g.rn, 11.5, 28), anchor: 'l' }), txt('cn', at(x0 + L - 1, 8), g.cn, { size: fit(g.cn, 11.5, 28), anchor: 'r' })] : []));
  g.rows.forEach((r, i) => els.push(...draw(`r${i}`, r, x0 + L / 2, Y(i) + rh / 2, r.t === 'word' ? fit(r.v, Math.min(14.5, rh * 0.75), L - 5) : s)));
  g.cols.forEach((c, j) => els.push(...draw(`c${j}`, c, X(j) + cw / 2, T / 2, c.t === 'word' ? Math.min(14.5, cw * 0.6) : s)));
  if (st.vals)
    for (let i = 0; i < nr; i++)
      for (let j = 0; j < nc; j++) {
        const off = g.off?.(i, j) ?? null;
        if (off === 'x' || i >= done) continue;
        const v = g.val(i, j);
        if (!v) continue;
        const h = !!st.hits && !off && g.hit(i, j),
          pale = off === 'd' && st.dup;
        els.push(txt(`v${i}-${j}`, at(X(j) + cw / 2, Y(i) + rh / 2), v, { size: fit(v, Math.min(15, rh * 0.72), cw - 4), ...(h ? { bold: true } : {}), ...(pale ? { o: 0.25 } : st.hits && !h ? { o: 0.5 } : {}) }));
      }
  const H = Y(nr);
  if (st.foot) els.push(txt('foot', at(PW / 2, H + 13), st.foot, { size: 13.5 }));
  return paper(els, H + (st.foot ? 24 : 2), g.alt);
}
/** 表の、条件に合うますの数を、行ごとに数えたもの */
export const rowCounts = (g: GridDef): number[] => g.rows.map((_, i) => g.cols.filter((_c, j) => !g.off?.(i, j) && g.hit(i, j)).length);

/* ---- 樹形図 ---- */

export interface TN {
  L: Look;
  to?: TN[];
  /** 条件に合うか（枝の先だけに書く） */
  hit?: boolean;
  /** 枝の先のメモ（合計・できる数など。mx） */
  note?: string;
}
export interface TreeSt {
  /** 何段めまで見せるか（省くと全部） */
  d?: number;
  /** 何本めの根まで見せるか（省くと全部） */
  r?: number;
  notes?: boolean;
  hits?: boolean;
  foot?: string;
}
const leavesOf = (n: TN): number => (n.to?.length ? n.to.reduce((s, k) => s + leavesOf(k), 0) : 1);
const depthOf = (n: TN): number => 1 + Math.max(0, ...(n.to ?? []).map(depthOf));
const hitOf = (n: TN): boolean => (n.to?.length ? n.to.some(hitOf) : !!n.hit);
export function leafList(roots: readonly TN[]): { path: Look[]; leaf: TN }[] {
  const go = (n: TN, p: Look[]): { path: Look[]; leaf: TN }[] => (n.to?.length ? n.to.flatMap((k) => go(k, [...p, n.L])) : [{ path: [...p, n.L], leaf: n }]);
  return roots.flatMap((r) => go(r, []));
}

/** 根を、順番を変えずに c 列に分ける（いちばん長い列が、いちばん短くなるように） */
function panels(roots: readonly TN[], c: number): TN[][] {
  const ls = roots.map(leavesOf);
  for (let cap = Math.max(...ls); ; cap++) {
    const out: TN[][] = [[]];
    let s = 0;
    roots.forEach((r, i) => {
      if (s + ls[i] > cap) {
        out.push([]);
        s = 0;
      }
      out[out.length - 1].push(r);
      s += ls[i];
    });
    if (out.length <= c) return out;
  }
}
export function treeFig(roots: readonly TN[], st: TreeSt, o: { heads?: readonly string[]; alt: string }): Scene {
  const D = Math.max(...roots.map(depthOf)),
    leaves = leafList(roots),
    word = leaves[0].path[0].t === 'word',
    maxH = 212;
  const heads = o.heads;
  const NW = (sz: number): number => Math.max(0, ...leaves.map((l) => (l.leaf.note ? wOf(l.leaf.note, sz) + 9 : 0)));
  /* 列の数を決める：枝の間が 17px より広く、よこにも入るもの */
  let best: { ps: TN[][]; rh: number; s: number; step: number; nw: number; ns: number } | null = null;
  for (let c = 1; c <= Math.min(4, roots.length); c++) {
    const ps = panels(roots, c);
    if (ps.length !== c && c > 1) continue;
    const m = Math.max(...ps.map((p) => p.reduce((s, r) => s + leavesOf(r), 0)));
    const rh = Math.min(27, maxH / m),
      W = PW / c - (c > 1 ? 6 : 0);
    /* よこに入りきらないときは、字を少しずつ小さくしてためす */
    for (const f of [1, 0.9, 0.8, 0.7, 0.6]) {
      const s = Math.min(word ? 16 : 21, rh * 0.84) * f,
        ns = Math.max(10.5, Math.min(14, rh * 0.7) * f),
        nw = NW(ns),
        step = D > 1 ? Math.min(82, (W - s - 6 - nw) / (D - 1)) : 0;
      if (D > 1 && step < s * 1.45) continue;
      if (!best || (best.rh < 17.5 && s > best.s + 0.5)) best = { ps, rh, s, step, nw, ns };
      break;
    }
  }
  const { ps, rh, s, step, nw, ns } = best!;
  const top = heads ? 20 : 2,
    PWc = PW / ps.length,
    used = s + 6 + step * (D - 1) + nw,
    els: El[] = [],
    front: El[] = [];
  const show = st.d ?? D;
  let H = 0,
    key = 0;
  ps.forEach((p, pi) => {
    const x0 = pi * PWc + (PWc - used) / 2 + s / 2 + 3,
      X = (d: number): number => x0 + d * step;
    let row = 0;
    let off = false;
    const go = (n: TN, d: number, k: string): number => {
      const at0 = row;
      const kids = n.to ?? [];
      const ys = kids.map((q, i) => go(q, d + 1, `${k}-${i}`));
      if (!kids.length) row++;
      const y = kids.length ? (ys[0] + ys[ys.length - 1]) / 2 : top + (at0 + 0.5) * rh;
      const h = !!st.hits && hitOf(n),
        pale = !!st.hits && !h;
      kids.forEach((q, i) => {
        if (off || d + 2 > show) return;
        const hk = !!st.hits && hitOf(q);
        front.push(seg(`l${k}-${i}`, at(X(d) + s * 0.62, y), at(X(d + 1) - s * 0.66, ys[i]), { w: hk ? 2.4 : 1.3, pen: hk ? 'b' : 'g', ...(pale || (st.hits && !hk) ? { o: 0.4 } : {}) }));
      });
      if (!off && d + 1 <= show) {
        if (!kids.length && h) els.push(boxAt(`t${k}`, X(d) - s * 0.66, y - rh / 2 + 1, s * 1.32 + (st.notes ? nw : 0), rh - 2, { pen: 'b', fill: 0.32, line: false }));
        front.push(...draw(`n${k}`, n.L, X(d), y, n.L.t === 'word' ? s * 0.92 : s, pale ? 0.42 : 1));
        if (!kids.length && st.notes && n.note) front.push(txt(`m${k}`, at(X(d) + s * 0.75 + 3, y), n.note, { size: ns, anchor: 'l', ...(h ? { bold: true } : pale ? { o: 0.5 } : {}) }));
      }
      return y;
    };
    p.forEach((r) => {
      off = key >= (st.r ?? 99);
      go(r, 0, `${key++}`);
    });
    heads?.forEach((t, d) => {
      if (d < show) front.push(txt(`h${pi}-${d}`, at(X(d), 9), t, { size: fit(t, 12, Math.max(20, step - 4), 9), pen: 'g' }));
    });
    H = Math.max(H, top + row * rh);
  });
  els.push(...front);
  if (st.foot) els.push(txt('foot', at(PW / 2, H + 13), st.foot, { size: 13.5 }));
  return paper(els, H + (st.foot ? 24 : 4), o.alt);
}

/* ---- たくさんの場合を、ぜんぶ書く ---- */

export function wallFig(items: readonly { v: string; hit: boolean }[], cols: number, st: { hits?: boolean; upto?: number; foot?: string }, alt: string): Scene {
  const rows = Math.ceil(items.length / cols),
    cw = PW / cols,
    rh = Math.min(25, 208 / rows),
    els: El[] = [];
  items.forEach((it, i) => {
    if (i >= (st.upto ?? items.length)) return;
    const x = (i % cols) * cw,
      y = Math.floor(i / cols) * rh,
      h = !!st.hits && it.hit;
    els.push(boxAt(`f${i}`, x + 1, y + 1, cw - 2, rh - 2, { pen: h ? 'b' : 'a', fill: h ? 0.42 : 0.1, line: false }), txt(`v${i}`, at(x + cw / 2, y + rh / 2), it.v, { size: fit(it.v, Math.min(14, rh * 0.75), cw - 3), ...(h ? { bold: true } : st.hits ? { o: 0.5 } : {}) }));
  });
  if (st.foot) els.push(txt('foot', at(PW / 2, rows * rh + 13), st.foot, { size: 13.5 }));
  return paper(els, rows * rh + (st.foot ? 24 : 2), alt);
}

/* ---- なぜ？に使う小さな図 ---- */

/** 全部を同じ大きさのますに分けて、当てはまる分をぬる */
export function massFig(hit: number, tot: number, o: { foot?: string; cols?: number } = {}): Scene {
  const cols = o.cols ?? (tot <= 12 ? tot : tot <= 36 ? 12 : tot <= 72 ? 18 : 27),
    rows = Math.ceil(tot / cols),
    cw = Math.min(40, PW / cols),
    rh = Math.min(26, 130 / rows),
    x0 = (PW - cw * cols) / 2;
  const els: El[] = Array.from({ length: tot }, (_, i) => boxAt(`f${i}`, x0 + (i % cols) * cw + 1, Math.floor(i / cols) * rh + 1, cw - 2, rh - 2, { pen: i < hit ? 'b' : 'a', fill: i < hit ? 0.5 : 0.12, w: 1 }));
  if (o.foot) els.push(txt('foot', at(PW / 2, rows * rh + 14), o.foot, { size: 14 }));
  return paper(els, rows * rh + (o.foot ? 26 : 2), `全部で${tot}のます。そのうち${hit}に色がついている`);
}
/** 帯：同じ長さの帯を、tot 個に分けたときと、d 個に分けたとき */
export function barsFig(hit: number, tot: number, n: number, d: number, both: boolean): Scene {
  const bar = (id: string, y: number, a: number, b: number): El[] => [
    boxAt(`${id}w`, 0, y, PW, 30, { pen: 'a', fill: 0.12, w: 1.4 }),
    boxAt(`${id}h`, 0, y, (PW * a) / b, 30, { pen: 'b', fill: 0.45, w: 1.8 }),
    ...(b <= 60 ? Array.from({ length: b - 1 }, (_, i) => seg(`${id}s${i}`, at((PW * (i + 1)) / b, y), at((PW * (i + 1)) / b, y + 30), { pen: 'g', w: 0.8, enter: 'none' as const })) : []),
  ];
  return paper(
    [...bar('p', 26, hit, tot), txt('pt', at(0, 12), `"全部を"${tot}"に分けた"${hit}"こ分"`, { size: 13.5, anchor: 'l' }), ...(both ? [...bar('q', 92, n, d), txt('qt', at(0, 78), `"全部を"${d}"に分けた"${n}"こ分"`, { size: 13.5, anchor: 'l' })] : [])],
    124,
    `${tot}こに分けた${hit}こ分と、${d}こに分けた${n}こ分は、同じ長さ`,
  );
}
/** 全体 1 を、「起こる」と「起こらない」に分けた帯 */
export function wholeFig(parts: readonly { n: number; name: string; v?: string; pen: Pen; o?: number }[], o: { alt: string; foot?: string }): Scene {
  const sum = parts.reduce((s, p) => s + p.n, 0);
  let x = 0;
  const els: El[] = [boxAt('w1', 0, 6, PW, 22, { pen: 'g', fill: 0.12, w: 1.4 }), txt('w1t', at(PW / 2, 17), '"全体の確率 "1', { size: 14 })];
  parts.forEach((p, i) => {
    /* 小さすぎて字が入らないときは、見やすい幅にとどめる */
    const need = (q: { name: string }): number => Math.max(92, wOf(q.name, 11) + 6);
    const rest = parts.reduce((s, q, j) => (j === i ? s : s + need(q)), 0);
    const w = Math.max(need(p), Math.min(PW - rest, (PW * p.n) / sum));
    const ww = parts.length === 2 && i === 1 ? PW - x : w;
    els.push(boxAt(`w${i}b`, x, 34, ww, 44, { pen: p.pen, fill: p.o ?? 0.3, w: 1.8 }), txt(`w${i}n`, at(x + ww / 2, 90), p.name, { size: fit(p.name, 13.5, ww - 2) }));
    if (p.v) els.push(txt(`w${i}v`, at(x + ww / 2, 56), p.v, { size: 14.5 }));
    x += ww;
  });
  if (o.foot) els.push(txt('foot', at(PW / 2, 116), o.foot, { size: 14 }));
  return paper(els, o.foot ? 128 : 102, o.alt);
}
