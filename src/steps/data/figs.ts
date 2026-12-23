/* データSTEP の図の部品。画面には依存しない。
 *
 * 考え方：**データ1つ＝カード1枚**。カードは、ならべた所から階級の箱へ、箱から柱（ヒストグラム）へ、数直線の点へと、
 * 同じ id のまま動く。だから「ばらばらの数が積み上がって、形になる」ことが、文を読まなくても見える。
 *
 * 図は px の紙（chart.ts の paper。幅 327、下へ y がふえる）に置く。 */
import { at, boxAt, paper, PW, scaleX, type Scale } from '../../figure/chart.ts';
import { niceStep } from '../../figure/numline.ts';
import { dotp, frameAt, poly, seg, txt, type El, type P2, type Pen, type Scene, type TxtEl } from '../../figure/scene.ts';
import { mWidth, mx } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import { cls, counts, dv, edge, K, meanOf, members, par, type Data, type Tab } from './model.ts';

/** 文字の幅（em） */
export const em = (s: string): number => mWidth(mx(s));
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
/** ことばを、図の中の文字にする（画面の書体） */
export const wd = (s: string): string => `"${s}"`;

/* ---- カード（データ1つ） ---- */

/** 四角にも丸にもなれるように、いつも12の点で書く（点の数が同じなら、形がなめらかに変わる） */
export function rectP(x: number, y: number, w: number, h: number): P2[] {
  const q = (a: number, b: number): P2 => at(x + (w * a) / 3, y + (h * b) / 3);
  return [q(0, 0), q(1, 0), q(2, 0), q(3, 0), q(3, 1), q(3, 2), q(3, 3), q(2, 3), q(1, 3), q(0, 3), q(0, 2), q(0, 1)];
}
export const roundP = (cx: number, cy: number, r: number): P2[] =>
  Array.from({ length: 12 }, (_, k) => {
    const a = ((135 - 30 * k) * Math.PI) / 180;
    return at(cx + r * Math.cos(a), cy - r * Math.sin(a));
  });

export interface Look {
  pen?: Pen;
  o?: number;
  hot?: boolean;
  fill?: number;
}
export type LookFn = (i: number) => Look;
const plainLook: LookFn = () => ({});

/** カード1枚（四角）。v が無ければ、数を書かない */
function card(i: number, x: number, y: number, w: number, h: number, v: string | null, size: number, k: Look): El[] {
  const o = k.o ?? 1;
  return [
    poly(`d${i}`, rectP(x, y, w, h), { pen: k.pen ?? 'a', fill: k.fill ?? (k.pen && k.pen !== 'a' ? 0.3 : 0.14), w: 1.4, enter: 'fade', ...(o < 1 ? { o } : {}), ...(k.hot ? { hot: true } : {}) }),
    ...(v === null ? [] : [txt(`n${i}`, at(x + w / 2, y + h / 2), v, { size, ...(k.pen && k.pen !== 'a' ? { bold: true, pen: k.pen } : {}), ...(o < 1 ? { o } : {}) })]),
  ];
}

export interface Grid {
  els: El[];
  h: number;
  /** i 番のカードの四角（左, 上, 幅, 高さ） */
  at(i: number): [number, number, number, number];
}
/** カードを、左から順にならべる。order を渡すと、その順にならべる */
export function grid(D: Data, o: { y?: number; order?: readonly number[]; look?: LookFn; ch?: number; only?: (i: number) => boolean; ghost?: boolean; nth?: boolean; one?: boolean } = {}): Grid {
  const order = o.order ?? D.v.map((_, i) => i),
    look = o.look ?? plainLook,
    y0 = (o.y ?? 0) + (o.nth ? 13 : 0),
    gap = 3;
  const w = Math.max(1, ...D.v.map((q) => em(dv(D, q))));
  const most = o.one ? D.n : Math.max(4, Math.min(10, Math.floor((PW + gap) / (w * 14 + 5 + gap))));
  const rows = Math.ceil(D.n / most),
    cols = Math.ceil(D.n / rows);
  const cw = Math.min(42, (PW - gap * (cols - 1)) / cols),
    ch = o.ch ?? (D.n > 30 ? 20 : D.n > 20 ? 22 : 26),
    dy = ch + gap + (o.nth ? 12 : 0),
    x0 = (PW - (cw + gap) * cols + gap) / 2,
    size = Math.min(15.5, (cw - 4) / w, ch * 0.72);
  const pos = new Map<number, [number, number, number, number]>();
  order.forEach((id, k) => pos.set(id, [x0 + (k % cols) * (cw + gap), y0 + Math.floor(k / cols) * dy, cw, ch]));
  const els: El[] = [];
  order.forEach((id, k) => {
    const [x, y] = pos.get(id)!;
    if (o.nth) els.push(txt(`o${k + 1}`, at(x + cw / 2, y - 7), String(k + 1), { size: Math.min(10.5, cw * 0.5), pen: 'g' }));
    if (o.ghost && !(o.only?.(id) ?? true)) els.push(boxAt(`gh${id}`, x, y, cw, ch, { pen: 'g', dash: true, w: 1, o: 0.35, enter: 'none' }));
    if (o.only?.(id) ?? true) els.push(...card(id, x, y, cw, ch, dv(D, D.v[id]), size, look(id)));
  });
  return { els, h: y0 + rows * dy - gap - (o.nth ? 12 : 0), at: (i) => pos.get(i)! };
}
/** 1段にならべても、数が読める大きさで書けるか */
export const oneRow = (D: Data): boolean => D.n <= 15 && ((PW - 3 * (D.n - 1)) / D.n - 4) / Math.max(1, ...D.v.map((q) => em(dv(D, q)))) >= 9;
/** 部品を、下へ dy だけずらす */
const down = (els: readonly El[], dy: number): El[] => {
  const q = (p: P2): P2 => [p[0], p[1] - dy];
  return els.map((e) => (e.k === 'seg' ? { ...e, a: q(e.a), b: q(e.b) } : e.k === 'poly' ? { ...e, p: e.p.map(q) } : e.k === 'txt' || e.k === 'dot' ? { ...e, p: q(e.p) } : e));
};
/** カードだけの図 */
export function cardsFig(D: Data, alt: string, o: Parameters<typeof grid>[1] & { more?: (g: Grid) => { els: El[]; h?: number } } = {}): Scene {
  const g = grid(D, { y: 4, ...o }),
    m = o.more?.(g);
  return paper([...g.els, ...(m?.els ?? [])], Math.max(g.h, m?.h ?? 0) + 6, alt);
}
/** 入力の画面の図：打ったカードと、その個数。
 *  長いデータは、欄に入りきらず見えなくなる。カードと個数が見えていれば、打ちまちがいや打ちもらしに気づける */
export const typedFig = (D: Data): Scene =>
  cardsFig(D, `打ったデータのカード。いま ${D.n}個`, { more: (g) => ({ els: [txt('typed', at(PW - 2, g.h + 11), `"いま"${D.n}"個"`, { size: 13, pen: 'g', anchor: 'r', enter: 'none' })], h: g.h + 16 }) });

/* ---- 表（列を1つずつふやせる） ---- */

export interface Cell {
  v: string;
  pen?: Pen;
  bold?: boolean;
  hot?: boolean;
  o?: number;
}
export interface Col {
  key: string;
  head: string;
  /** 列の幅（px） */
  w: number;
  cells: (string | Cell | null)[];
  pen?: Pen;
  /** この列の文字の大きさの上限 */
  size?: number;
}
export interface Sheet {
  els: El[];
  /** 表の下はし */
  h: number;
  /** r 行め（0 から。見出しはふくまない）の、上はしと高さ */
  row(r: number): [number, number];
  /** その列の、左はしと右はし */
  x(key: string): [number, number];
  right: number;
}
/** 表。列に名前（key）があるので、列をふやしても、同じ列は同じものとしてすべって動く */
export function sheet(cols: readonly Col[], rows: number, o: { x?: number; y?: number; rh?: number; hh?: number; foot?: boolean; size?: number; hot?: Record<number, Pen>; id?: string; dim?: (r: number) => boolean } = {}): Sheet {
  const id = o.id ?? 't',
    x0 = o.x ?? 0,
    y0 = o.y ?? 0,
    rh = o.rh ?? 24,
    hh = o.hh ?? 22,
    size = o.size ?? Math.min(14.5, rh * 0.62);
  const X: Record<string, [number, number]> = {};
  let x = x0;
  for (const c of cols) {
    X[c.key] = [x, x + c.w];
    x += c.w;
  }
  const right = x,
    H = hh + rh * rows,
    els: El[] = [];
  const yOf = (r: number): number => y0 + hh + r * rh;
  els.push(boxAt(`${id}hd`, x0, y0, right - x0, hh, { pen: 'g', fill: 0.16, line: false, enter: 'none' }));
  for (const [r, p] of Object.entries(o.hot ?? {})) els.push(boxAt(`${id}on${r}`, x0, yOf(Number(r)), right - x0, rh, { pen: p, fill: 0.18, line: false }));
  for (let r = 0; r <= rows + 1; r++) {
    const y = r === 0 ? y0 : yOf(r - 1);
    els.push(seg(`${id}l${r}`, at(x0, y), at(right, y), { pen: 'g', w: r === 0 || r === rows + 1 || (o.foot && r === rows) ? 1.5 : 0.9, enter: 'none' }));
  }
  els.push(seg(`${id}v`, at(x0, y0), at(x0, y0 + H), { pen: 'g', w: 1.5, enter: 'none' }));
  for (const c of cols) els.push(seg(`${id}v-${c.key}`, at(X[c.key][1], y0), at(X[c.key][1], y0 + H), { pen: 'g', w: c === cols[cols.length - 1] ? 1.5 : 0.9, enter: 'fade' }));
  const put = (eid: string, c: Cell, k: Col, cy: number, sz: number): void => {
    const w = em(c.v) * sz,
      room = k.w - 5;
    els.push(txt(eid, at((X[k.key][0] + X[k.key][1]) / 2, cy), c.v, { size: w > room ? Math.max(8.5, (sz * room) / w) : sz, ...(c.pen ?? k.pen ? { pen: c.pen ?? k.pen } : {}), ...(c.bold ? { bold: true } : {}), ...(c.hot ? { hot: true } : {}), ...(c.o !== undefined ? { o: c.o } : {}) }));
  };
  for (const c of cols) {
    if (c.head) put(`${id}-${c.key}-h`, { v: c.head }, c, y0 + hh / 2, 12);
    c.cells.forEach((v, r) => {
      if (v === null || v === '') return;
      const cell = typeof v === 'string' ? { v } : v;
      put(`${id}-${c.key}-${r}`, o.dim?.(r) ? { ...cell, o: 0.35 } : cell, c, yOf(r) + rh / 2, Math.min(size, c.size ?? 99));
    });
  }
  return { els, h: y0 + H, row: (r) => [yOf(r), rh], x: (k) => X[k], right };
}

/** 階級の列の幅（px）。「10以上15未満」が入る長さ */
export const clsW = (T: Tab, size: number = 13): number => clamp(Math.max(...T.f.map((_, i) => em(cls(T, i)))) * size + 10, 74, 118);
export const clsCol = (T: Tab, extra: (Cell | string | null)[] = [], w?: number): Col => ({ key: 'c', head: wd(`階級${par(T.c.u)}`), w: w ?? clsW(T), size: 12.3, cells: [...T.f.map((_, i) => cls(T, i)), ...extra] });

/* ---- 階級の箱にカードを入れる ---- */

/** 階級の箱（表の形）と、入れたカード。cards なら、まだ入れていないカードを上にならべておく */
export function boxesFig(D: Data, T: Tab, o: { cards?: boolean; placed?: boolean; look?: LookFn; count?: boolean; total?: boolean; hot?: Record<number, Pen> } = {}): Scene {
  const k = K(T);
  const g = o.cards ? grid(D, { y: 2, look: o.look, only: () => !o.placed, ghost: true, ch: D.n > 30 ? 17 : D.n > 20 ? 19 : 23 }) : null;
  const top = g ? g.h + 7 : 0,
    hh = 20;
  const rows = k + (o.total ? 1 : 0),
    rh = clamp((224 - top - hh) / rows, 15, o.cards ? 23 : 27);
  const cw = clsW(T, 12.5),
    fw = 58,
    bw = PW - cw - fw;
  const sh = sheet(
    [
      clsCol(T, o.total ? ['合計'] : [], cw),
      { key: 'b', head: '', w: bw, cells: [] },
      { key: 'f', head: wd(`度数${par(T.c.n)}`), w: fw, cells: o.count ? [...T.f.map((f) => ({ v: String(f), pen: 'a' as Pen, bold: true })), ...(o.total ? [{ v: String(T.N), bold: true }] : [])] : [] },
    ],
    rows,
    { y: top, rh, hh, foot: o.total, hot: o.hot, size: Math.min(13.5, rh * 0.66) },
  );
  const els: El[] = [...(g?.els ?? []), ...sh.els];
  if (o.placed) {
    const most = Math.max(...T.f, 1),
      pad = 4,
      w = Math.min(26, (bw - pad * 2 + 2) / most - 2),
      wide = Math.max(...D.v.map((q) => em(dv(D, q)))),
      size = Math.min(13, (w - 2) / wide, rh * 0.62);
    T.f.forEach((_, i) =>
      members(D, T, i).forEach((id, j) => {
        const [y] = sh.row(i);
        els.push(...card(id, cw + pad + j * (w + 2), y + 2.5, w, rh - 5, size >= 8 ? dv(D, D.v[id]) : null, size, o.look?.(id) ?? {}));
      }),
    );
  }
  const alt = o.placed ? `度数分布表。${T.f.map((f, i) => `${cls(T, i)}が ${f}`).join('、')}` : `データのカードと、${k}つの階級の箱`;
  return paper(els, sh.h + 2, alt.replace(/-/g, '−'));
}

/* ---- ヒストグラム・度数折れ線 ---- */

export interface HistO {
  /** 図の高さ */
  h?: number;
  /** 柱の上に数を書く */
  nums?: boolean | ((i: number) => boolean);
  /** 柱の上に書く数（省くと度数） */
  numS?: (i: number) => string;
  pick?: (i: number) => Pen | null;
  dim?: (i: number) => boolean;
  hot?: (i: number) => boolean;
  /** 度数折れ線：dots 点だけ、ends 両はしの 0 の点も、full 線まで */
  line?: 'dots' | 'ends' | 'full';
  /** 柱をかかない・うすくする */
  bar?: 'no' | 'thin';
  /** たての目もりの上限 */
  max?: number;
  /** カードを積んで柱にする。num は数も書く */
  D?: Data;
  num?: boolean;
  /** 柱の輪郭をかく（カードを積むとき） */
  solid?: boolean;
  /** よこの目もりの範囲（省くと、両はしに1階級ずつあけた範囲） */
  range?: [number, number];
  /** この値の所に、たての線をひく。柱の上の数と重なるときは、数に地をつけて読めるようにする */
  mark?: number;
  /** 軸の下を広くあけて、数字を下げる（支点の三角を置くとき） */
  low?: number;
  more?: (g: HistG) => El[];
  alt?: string;
  xName?: string;
  yName?: string;
}
export interface HistG {
  x(v: number): number;
  y(f: number): number;
  /** i 番の柱の左はし・右はし・真ん中 */
  col(i: number): [number, number, number];
  L: number;
  R: number;
  base: number;
  top: number;
  h: number;
}
const HL = 34,
  HR = 12,
  HT = 24,
  HB = 38;
/** 軸と目もりだけ */
export function axes(o: { lo: number; hi: number; max: number; h: number; ticks: { v: number; s: string; hot?: boolean }[]; xName?: string; yName?: string; fmtY?: (v: number) => string; L?: number; low?: number }): { els: El[]; g: Omit<HistG, 'col'> } {
  const L = o.L ?? HL,
    h = o.h,
    low = o.low ?? 0;
  const st = Math.max(niceStep(o.max, 6), 1e-6);
  const x = (v: number): number => L + ((v - o.lo) / (o.hi - o.lo)) * (PW - L - HR),
    y = (f: number): number => h - low - HB - (f / o.max) * (h - low - HT - HB);
  const els: El[] = [];
  for (let i = 0; i * st <= o.max + 1e-9; i++) {
    const v = Math.round(i * st * 1e6) / 1e6;
    if (i) els.push(seg(`gy${i}`, at(L, y(v)), at(PW - HR, y(v)), { pen: 'g', w: 0.8, o: 0.4, enter: 'fade' }));
    els.push(txt(`yn${i}`, at(L - 5, y(v)), o.fmtY ? o.fmtY(v) : nMx(v, true), { size: 11.5, pen: 'g', anchor: 'r', enter: 'fade' }));
  }
  /* 書かない目もり（s が空）も番号はとばさない。同じ境目の数字が、いつも同じ部品になるように */
  o.ticks.forEach((t, i) => t.s && els.push(txt(`xn${i}`, at(x(t.v), y(0) + 12 + low), t.s, { size: t.hot ? 13 : 11.5, pen: t.hot ? 'e' : 'g', bold: !!t.hot, enter: 'none' })));
  els.push(seg('ax', at(L, y(0)), at(PW - HR + 4, y(0)), { w: 1.8, enter: 'none' }), seg('ay', at(L, y(0)), at(L, HT - 8), { w: 1.8, enter: 'none' }));
  if (o.xName) els.push(txt('xname', at(PW - 4, h - 8), wd(o.xName), { size: 12, anchor: 'r', enter: 'none' }));
  if (o.yName) els.push(txt('yname', at(2, 7), wd(o.yName), { size: 12, anchor: 'l', enter: 'none' }));
  return { els, g: { x, y, L, R: PW - HR, base: y(0), top: y(o.max), h } };
}
/** 文字のだいたいの四角（左・上・右・下）。文字どうしがぶつかるかを、書く前に調べる */
const rectOf = (t: TxtEl): [number, number, number, number] => {
  const s = t.size ?? 14,
    w = em(t.v) * s,
    x = t.p[0] - (t.anchor === 'r' ? w : t.anchor === 'l' ? 0 : w / 2),
    y = -t.p[1];
  return [x, y - s * 0.6, x + w, y + s * 0.6];
};
const hits = (a: TxtEl, b: TxtEl): boolean => {
  const [p, q] = [rectOf(a), rectOf(b)];
  return p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
};
/** たての目もりの上限：いちばん高い柱の少し上まで */
export const topOf = (m: number): number => {
  const st = Math.max(1, niceStep(Math.max(m, 1), 6));
  return (Math.floor(m / st + 1e-9) + 1) * st;
};
export function histFig(T: Tab, o: HistO = {}): Scene {
  const h = o.h ?? 206,
    k = K(T),
    lo = qnum(T.lo),
    w = qnum(T.w),
    max = o.max ?? topOf(Math.max(...T.f));
  /* よこの数字がつまるときは、1つおき・2つおきに書く */
  const span = o.range ? (o.range[1] - o.range[0]) / w : k + 2;
  const ev = Math.max(1, Math.ceil((Math.max(em(edge(T, 0)), em(edge(T, k))) * 11.5 + 5) / ((PW - HL - HR) / span)));
  const [r0, r1] = o.range ?? [lo - w, lo + w * (k + 1)];
  const A = axes({ lo: r0, hi: r1, max, h, ticks: Array.from({ length: k + 1 }, (_, i) => ({ v: lo + w * i, s: i % ev ? '' : edge(T, i) })), xName: o.xName ?? par(T.c.u), yName: o.yName ?? par(T.c.n), low: o.low });
  const col = (i: number): [number, number, number] => {
    const a = A.g.x(lo + w * i),
      b = A.g.x(lo + w * (i + 1));
    return [a, b, (a + b) / 2];
  };
  const g: HistG = { ...A.g, col };
  const els: El[] = [...A.els];
  const stacked = !!o.D;
  if (o.D) {
    const D = o.D,
      uh = (g.base - g.top) / max,
      cw = col(0)[1] - col(0)[0],
      wide = Math.max(...D.v.map((q) => em(dv(D, q)))),
      size = Math.min(13, (cw - 3) / wide, uh * 0.78);
    T.f.forEach((_, i) =>
      members(D, T, i).forEach((id, j) => {
        els.push(...card(id, col(i)[0] + (o.solid ? 0 : 1.2), g.base - (j + 1) * uh + (o.solid ? 0 : 0.8), cw - (o.solid ? 0 : 2.4), uh - (o.solid ? 0 : 1.6), o.num && size >= 7.5 ? dv(D, D.v[id]) : null, size, { fill: 0.14, ...(o.dim?.(i) ? { o: 0.35 } : {}) }));
      }),
    );
  }
  if (o.bar !== 'no' && (!stacked || o.solid))
    T.f.forEach((f, i) => {
      const [a, b] = col(i),
        p = o.pick?.(i) ?? null,
        dim = o.dim?.(i) || o.bar === 'thin';
      els.push(poly(`b${i}`, [at(a, g.y(0)), at(a, g.y(f)), at(b, g.y(f)), at(b, g.y(0))], { pen: p ?? 'a', fill: stacked ? (p ? 0.3 : 0.08) : p ? 0.4 : 0.2, w: stacked ? 2.4 : 1.7, enter: 'fade', ...(dim ? { o: 0.32 } : {}), ...(o.hot?.(i) ? { hot: true } : {}) }));
    });
  /* 書き足す部品（平均値の線など）の文字と、柱の上の数がぶつかるかを、先に調べておく */
  const more = o.more?.(g) ?? [],
    words = more.filter((e): e is TxtEl => e.k === 'txt');
  T.f.forEach((f, i) => {
    const show = typeof o.nums === 'function' ? o.nums(i) : o.nums;
    const num = (y: number): TxtEl => txt(`bn${i}`, at(col(i)[2], y), o.numS ? o.numS(i) : String(f), { size: 12.5, bold: true, ...(o.pick?.(i) ? { pen: o.pick(i)! } : {}), ...(o.dim?.(i) ? { o: 0.4 } : {}), ...(o.mark !== undefined && Math.abs(g.x(o.mark) - col(i)[2]) < 14 ? { box: true } : {}) });
    /* 折れ線の点や、線の名前とぶつかるときは、柱の中に書く。柱がひくくて入らないときは書かない */
    const up = num(g.y(f) - 9),
      inside = !!o.line || words.some((t) => hits(t, up)),
      room = g.base - g.y(f);
    if (show && (f || o.numS) && (!inside || room > 24)) els.push(inside ? num(g.y(f) + 15) : up);
  });
  if (o.line) els.push(...lineEls('p', T.f, g, { step: o.line }));
  els.push(...more);
  return paper(els, h, (o.alt ?? `ヒストグラム。${T.f.map((f, i) => `${cls(T, i)}が ${f}`).join('、')}`).replace(/-/g, '−'));
}
/** 階級の境目に、たての点線をひく（「ここで区切る」を見せる）。id に境目の数を使うので、幅を変えても、同じ境目の線は動かない */
export const cutLines = (T: Tab, g: HistG): El[] =>
  Array.from({ length: K(T) + 1 }, (_, i) => {
    const x = i < K(T) ? g.col(i)[0] : g.col(i - 1)[1];
    return seg(`cu${edge(T, i)}`, at(x, g.base), at(x, g.top - 4), { pen: 'g', w: 1.2, dash: true, o: 0.8 });
  });
/** 上にカードをならべ、下に区切った軸を置いた図。placed なら、カードを1枚ずつ積み終わった形（もとの場所は点線のわく） */
export function dropFig(D: Data, T: Tab, o: { range: [number, number]; max: number; placed?: boolean }): Scene {
  const g = grid(D, { y: 2, only: () => !o.placed, ghost: true, ch: D.n > 30 ? 17 : D.n > 20 ? 19 : 22 }),
    h = D.n > 20 ? 158 : 170;
  const H = histFig(T, { range: o.range, max: o.max, h, more: (q) => cutLines(T, q), ...(o.placed ? { D, num: true, nums: true } : { bar: 'no' }) });
  return paper([...g.els, ...down(H.els, g.h + 2)], g.h + 2 + h, o.placed ? H.alt : `${D.n}枚のカードと、${K(T)}つの階級に区切った軸`);
}
/** 度数折れ線（点と線）。id は、線が <id>l、点が <id>d0…（0 と最後は、両はしの 0 の点） */
export function lineEls(id: string, f: readonly number[], g: HistG, o: { step?: 'dots' | 'ends' | 'full'; pen?: Pen; w?: number; dim?: boolean; hot?: (i: number) => boolean; r?: number } = {}): El[] {
  const step = o.step ?? 'full',
    pen = o.pen ?? 'b',
    n = f.length;
  const x = (i: number): number => (i < 0 ? 2 * g.col(0)[2] - g.col(1)[2] : i >= n ? 2 * g.col(n - 1)[2] - g.col(n - 2)[2] : g.col(i)[2]);
  const ps: P2[] = Array.from({ length: n + 2 }, (_, j) => at(x(j - 1), g.y(j === 0 || j === n + 1 ? 0 : f[j - 1])));
  const dim = o.dim ? { o: 0.35 } : {};
  return [
    ...(step === 'full' ? [poly(`${id}l`, ps, { open: true, pen, w: o.w ?? 2.6, ...dim })] : []),
    ...ps.flatMap((q, j) => (step === 'dots' && (j === 0 || j === n + 1) ? [] : [dotp(`${id}d${j}`, q, { pen, r: o.r ?? 3.8, ...dim, ...(o.hot?.(j) || (step === 'ends' && (j === 0 || j === n + 1)) ? { hot: true } : {}) })])),
  ];
}
/** ヒストグラムに書きこむ、たての線（境目・平均値など） */
export function vline(id: string, x: number, g: Pick<HistG, 'base' | 'top'>, label: string, pen: Pen, o: { y0?: number; below?: boolean; dash?: boolean; hot?: boolean; lx?: number } = {}): El[] {
  const y0 = o.y0 ?? g.top - 4;
  return [
    seg(`${id}`, at(x, y0), at(x, g.base + (o.below ? 5 : 0)), { pen, w: 2.2, dash: o.dash ?? true, ...(o.hot ? { hot: true } : {}) }),
    ...(label ? [txt(`${id}t`, o.below ? at(x, g.base + 26) : at(o.lx ?? clamp(x, 28, PW - 28), y0 - 9), label, { pen, bold: true, size: 13.5, box: true })] : []),
  ];
}
/** よこにならぶ文字の真ん中の位置を、重ならないように少しずつ左右へずらす。xs は小さい順、ws は文字の幅 */
export function apart(xs: readonly number[], ws: readonly number[], gap: number = 7): number[] {
  const r = [...xs];
  for (let t = 0; t < 40; t++)
    for (let i = 0; i < r.length; i++) {
      r[i] = clamp(r[i], ws[i] / 2 + 2, PW - ws[i] / 2 - 2);
      if (!i) continue;
      const need = (ws[i - 1] + ws[i]) / 2 + gap - (r[i] - r[i - 1]);
      if (need > 0) {
        r[i - 1] -= need / 2;
        r[i] += need / 2;
      }
    }
  return r;
}
/** 平均値の印（てんびんの支点の三角） */
export const pivot = (id: string, x: number, y: number, pen: Pen = 'e', s: number = 9): El => poly(id, [at(x, y), at(x + s, y + s * 1.5), at(x - s, y + s * 1.5)], { pen, fill: 0.85, w: 1.2, enter: 'fade' });

/* ---- 数直線の上の点（ドットプロット） ---- */

/** 目もりの数。きざみが 0.2 なら 8 も 8.0 と書いて、けたをそろえる（0 は 0 のまま） */
export function tickS(v: number, st: number): string {
  const dp = [0, 1, 2, 3].find((d) => Math.abs(st * 10 ** d - Math.round(st * 10 ** d)) < 1e-9) ?? 3;
  return dp && v ? `${v < 0 ? '-' : ''}${Math.abs(v).toFixed(dp)}` : nMx(v, true);
}

export interface Dots {
  els: El[];
  s: Scale;
  r: number;
  /** その値の点の山の、いちばん上 */
  top(v: number): number;
}
/** データを数直線の上に積む。同じ値は上に重ねる。カードと同じ id なので、カードが点になって落ちてくる */
export function dots(D: Data, o: { y: number; min?: number; max?: number; look?: LookFn; name?: string; r?: number; id?: string; sid?: string; L?: number; step?: number }): Dots {
  const vs = D.v.map(qnum),
    lo = o.min ?? Math.min(...vs),
    hi = o.max ?? Math.max(...vs),
    pad = Math.max((hi - lo) * 0.03, D.dp ? 0.05 : 0.3);
  const st = o.step ?? Math.max(niceStep(hi - lo + pad * 2, 8), D.dp ? 0.1 : 1);
  /* 0 以上のデータなら、数直線も 0 から（−2 人のような目もりを出さない） */
  const s = scaleX(o.sid ?? 's', lo >= 0 ? Math.max(0, lo - pad) : lo - pad, hi + pad, { y: o.y, step: st, ...(o.name ? { name: wd(o.name) } : {}), L: o.L ?? 16, R: 16 });
  const cs = counts(D);
  let gap = 99;
  cs.forEach((c, i) => {
    if (i) gap = Math.min(gap, s.x(qnum(c.q)) - s.x(qnum(cs[i - 1].q)));
  });
  const most = Math.max(...cs.map((c) => c.ids.length));
  const r = o.r ?? clamp(Math.min((gap - 0.8) / 2, (o.y - 14) / (most * 2.2)), 2.6, 5.6);
  const els: El[] = s.els.map((e) => (e.k === 'txt' && /-n\d+$/.test(e.id) ? { ...e, v: tickS(Number(e.v.replace(/^[-−]/, '-')), st) } : e));
  const tops = new Map<number, number>();
  for (const c of cs) {
    c.ids.forEach((id, j) => {
      const k = o.look?.(id) ?? {},
        cy = o.y - r - 5 - j * (r * 2 + 1);
      els.push(poly(`${o.id ?? 'd'}${id}`, roundP(s.x(qnum(c.q)), cy, r), { pen: k.pen ?? 'a', fill: k.fill ?? 0.75, w: 1, enter: 'fade', ...(k.o !== undefined ? { o: k.o } : {}), ...(k.hot ? { hot: true } : {}) }));
    });
    tops.set(qnum(c.q), o.y - 5 - c.ids.length * (r * 2 + 1));
  }
  return { els, s, r, top: (v) => tops.get(v) ?? o.y };
}

/* ---- でこぼこをならす（平均値） ---- */

/** 値を棒の高さにしてならべる。flat なら、平均の高さにならした形（val は、線の上に書く平均の値）。sum は、いちばん上に書く合計 */
export function levelFig(D: Data, o: { flat?: boolean; mean?: boolean; val?: string; sum?: string; x?: number; show?: boolean } = {}): Scene {
  const vs = D.v.map(qnum),
    m = qnum(meanOf(D)),
    lo = Math.min(...vs),
    hi = Math.max(...vs);
  /* 値がどれも大きいとき（身長など）は、0 からかくと差が見えないので、とちゅうからかく */
  const base = lo > 0 && lo > (hi - lo) * 1.2 ? lo - (hi - lo || 1) * 0.6 : Math.min(0, lo) - (hi - Math.min(0, lo)) * (lo < (hi - lo) * 0.25 ? 0.18 : 0);
  const H = 168,
    top = 20,
    y = (v: number): number => H - ((v - base) / (hi - base || 1)) * (H - top);
  const gap = D.n > 20 ? 1.5 : 4,
    w = Math.min(40, (PW - 40 - gap * (D.n - 1)) / D.n),
    x0 = (PW - 40 - (w + gap) * D.n + gap) / 2;
  const wide = Math.max(...D.v.map((q) => em(dv(D, q))));
  const size = Math.min(13, (w + gap - 1) / wide);
  const els: El[] = [];
  vs.forEach((v0, i) => {
    /* わからない値は、答えが見えないように、平均の高さの点線のわくにしておく */
    const hide = o.x === i && !o.show,
      v = hide ? m : v0;
    const x = x0 + i * (w + gap),
      t = o.flat ? m : v,
      over = v > m;
    const cut = o.mean && !o.flat && over ? m : t;
    els.push(poly(`m${i}`, [at(x, H), at(x, y(cut)), at(x + w, y(cut)), at(x + w, H)], { pen: o.x === i ? 'b' : 'a', fill: hide ? 0.06 : 0.26, w: 1.3, enter: 'fade', ...(hide ? { dash: true } : {}), ...(o.x === i ? { hot: true } : {}) }));
    if (o.mean) {
      /* 平均より上に出た分（赤）が、足りない分（点線）をうめる */
      if (over) els.push(poly(`u${i}`, [at(x, y(m)), at(x, y(o.flat ? m : v)), at(x + w, y(o.flat ? m : v)), at(x + w, y(m))], { pen: 'e', fill: 0.45, w: 1.3, enter: 'none', ...(o.flat ? { o: 0 } : {}) }));
      else if (v < m) els.push(poly(`w${i}`, [at(x, y(o.flat ? m : v)), at(x, y(m)), at(x + w, y(m)), at(x + w, y(o.flat ? m : v))], { pen: 'g', dash: true, w: 1.2, enter: 'fade', ...(o.flat ? { o: 0 } : {}) }));
    }
    /* 平らにならしたら、どの棒も平均の値になる（7.2 が 5本で 7.2×5） */
    const same = o.flat ? (o.val && !o.val.startsWith('約') && em(o.val) * 11 < w ? o.val : '') : null;
    if (same !== null ? same : size >= 8.5) els.push(txt(`n${i}`, at(x + w / 2, H - 10), same ?? (hide ? 'x' : dv(D, D.v[i])), { size: same ? Math.min(13, (w - 2) / em(same)) : hide ? 16 : size, bold: true, ...(hide ? { pen: 'b' as Pen } : {}) }));
  });
  els.push(seg('base', at(x0 - 4, H), at(x0 + (w + gap) * D.n + 2, H), { w: 1.8, enter: 'none' }));
  if (o.sum) els.push(txt('sum', y(m) < 34 ? at(x0, 8) : at((PW - 40) / 2, 8), o.sum, { pen: 'a', bold: true, size: 14.5, ...(y(m) < 34 ? { anchor: 'l' as const } : {}) }));
  if (o.mean) els.push(seg('mean', at(x0 - 4, y(m)), at(x0 + (w + gap) * D.n + 4, y(m)), { pen: 'e', w: 2.2, dash: !o.flat }), o.val === undefined ? txt('meant', at(Math.min(PW - 1, x0 + (w + gap) * D.n + 8), y(m)), '平均', { pen: 'e', bold: true, size: 13, anchor: 'l' }) : txt('meant', at((PW - 40) / 2 - em(`平均${o.val}`) * 8, Math.max(10, y(m) - 13)), `平均${o.val}`, { pen: 'e', bold: true, size: 16, anchor: 'l' }));
  return paper(els, H + 6, o.flat ? `でこぼこをならして、どれも平均の高さにした図` : `${D.n}個の値を、棒の高さで表した図`);
}

/* ---- てんびん（平均値＝つりあう所） ---- */

/** 点をのせた板と支点。支点が平均の所にないと、板がかたむく */
export function balanceFig(vs: readonly number[], piv: number, o: { min: number; max: number; median?: number; hot?: number; drag?: boolean; name?: string; label?: string; ids?: string }): Scene {
  const n = vs.length,
    mean = vs.reduce((a, b) => a + b, 0) / n,
    span = o.max - o.min;
  const L = 22,
    x = (v: number): number => L + ((v - o.min) / span) * (PW - L * 2);
  /* 板は、ものさしのように数を書いた厚い板にする。数が板の中にあるので、支点の三角にかくれない */
  const TH = 20,
    tilt = clamp(((mean - piv) / span) * 0.9, -0.16, 0.16),
    py = 104 + TH,
    px = x(piv);
  /** 板の上の点（s は支点からの横の長さ、u は板の下の面からの高さ） */
  const on = (s: number, u: number): [number, number] => [px + s * Math.cos(tilt) + u * Math.sin(tilt), py + s * Math.sin(tilt) - u * Math.cos(tilt)];
  const els: El[] = [];
  const line = (id: string, a: [number, number], b: [number, number], e: Partial<{ pen: Pen; w: number; o: number }>): void => {
    els.push(seg(id, at(...a), at(...b), { enter: 'none', ...e }));
  };
  const [bl, br] = [x(o.min) - 17 - px, x(o.max) + 17 - px];
  els.push(poly('beam', [on(bl, 0), on(br, 0), on(br, TH), on(bl, TH)].map(([a, b]) => at(a, b)), { pen: 'g', fill: 0.13, w: 1.8, enter: 'none' }));
  const st = Math.max(niceStep(span, 10), 1e-6);
  for (let i = 0; o.min + i * st <= o.max + 1e-9; i++) {
    const v = Math.round((o.min + i * st) * 1e6) / 1e6;
    line(`k${i}`, on(x(v) - px, TH), on(x(v) - px, TH - 4), { pen: 'g', w: 1.2 });
    const p = on(x(v) - px, 8);
    els.push(txt(`kn${i}`, at(...p), nMx(v, true), { size: 11, pen: 'g', enter: 'none' }));
  }
  const cnt = new Map<number, number>();
  const srt = vs.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v || a.i - b.i);
  const mid = n % 2 ? [srt[(n - 1) / 2].i] : [srt[n / 2 - 1].i, srt[n / 2].i];
  for (const { v, i } of srt) {
    const k = cnt.get(v) ?? 0;
    cnt.set(v, k + 1);
    const [cx, cy] = on(x(v) - px, TH + 9 + k * 14.5),
      pen: Pen = i === o.hot ? 'b' : o.median !== undefined && mid.includes(i) ? 'c' : 'a';
    els.push(dotp(`q${i}`, at(cx, cy), { r: i === o.hot ? 7.4 : 6.4, pen, ...(i === o.hot ? { hot: true } : {}) }));
  }
  els.push(pivot('piv', px, py + 2, 'e', 10));
  els.push(txt('pivt', at(clamp(px, 34, PW - 34), py + 33), o.label ?? `平均${nMx(Math.round(piv * 100) / 100, true)}`, { pen: 'e', bold: true, size: 14 }));
  if (o.median !== undefined) {
    const mxx = x(o.median);
    els.push(seg('med', at(mxx, 24), at(mxx, py - TH - 2), { pen: 'c', w: 2, dash: true }), txt('medt', at(clamp(mxx, 34, PW - 34), 13), `中央値${nMx(o.median, true)}`, { pen: 'c', bold: true, size: 14 }));
  }
  return paper(els, 145 + TH, `${n}個の点をのせたてんびん。支点は ${nMx(Math.round(piv * 100) / 100, true).replace('-', '−')} の所`);
}

/* ---- 帯（全体を1とみる） ---- */

export interface TapePart {
  n: number;
  v?: string;
  pen?: Pen;
  fill?: number;
  hot?: boolean;
}
/** 帯1本。部品の id は <id>0… */
export function tapeEls(id: string, y: number, parts: readonly TapePart[], o: { x?: number; w?: number; h?: number; size?: number; total?: number } = {}): El[] {
  const x0 = o.x ?? 0,
    W = o.w ?? PW,
    h = o.h ?? 32,
    sum = o.total ?? (parts.reduce((s, p) => s + p.n, 0) || 1);
  let x = x0;
  return parts.flatMap((p, i) => {
    const w = (W * p.n) / sum,
      a = x;
    x += w;
    const s = p.v ? Math.min(o.size ?? 14, (w - 4) / em(p.v)) : 0;
    return [
      poly(`${id}${i}`, [at(a, y), at(a + w, y), at(a + w, y + h), at(a, y + h)], { pen: p.pen ?? 'a', fill: p.fill ?? 0.2, w: 1.8, enter: 'fade', ...(p.hot ? { hot: true } : {}) }),
      ...(p.v && s >= 9 ? [txt(`${id}t${i}`, at(a + w / 2, y + h / 2), p.v, { size: s, ...(p.pen && p.pen !== 'g' ? { pen: p.pen, bold: true } : {}) })] : []),
    ];
  });
}
/** 帯の上や下に書く、長さを示す線と文字 */
export function brace(id: string, x0: number, x1: number, y: number, label: string, o: { pen?: Pen; up?: boolean; size?: number } = {}): El[] {
  const s = o.up ? -1 : 1,
    t = 5 * s;
  return [
    poly(id, [at(x0, y), at(x0, y + t), at(x1, y + t), at(x1, y)], { open: true, pen: o.pen ?? 'g', w: 1.5, enter: 'fade' }),
    txt(`${id}t`, at(clamp((x0 + x1) / 2, 6 + (em(label) * (o.size ?? 13)) / 2, PW - 6 - (em(label) * (o.size ?? 13)) / 2), y + t + 10 * s), label, { size: o.size ?? 13, ...(o.pen ? { pen: o.pen, bold: true } : {}) }),
  ];
}

/* ---- 1つずつ順に動かす ---- */

/** なめらかな時間（stage が渡してくる t）を、まっすぐな時間にもどす */
const unease = (u: number): number => (u <= 0 ? 0 : u >= 1 ? 1 : u < 0.5 ? Math.cbrt(u / 4) : 1 - Math.cbrt(2 * (1 - u)) / 2);
const c01 = (t: number): number => clamp(t, 0, 1);
/** 図 a から b へ、部品を groups の順に1組ずつ動かす。span は1組が動く時間（全体を1として）。
 *  groups に無い部品は、はじめの3割の時間で動く（表のわくなど） */
export function oneByOne(a: Scene, b: Scene, groups: readonly (readonly string[])[], span: number = 0.3): (t: number) => Scene {
  const A = new Map(a.els.map((e) => [e.id, e])),
    B = new Set(b.els.map((e) => e.id)),
    when = new Map<string, number>();
  const n = Math.max(1, groups.length);
  groups.forEach((g, i) => g.forEach((id) => when.set(id, n === 1 ? 0 : ((1 - span) * i) / (n - 1))));
  const mix = (p: number, q: number, u: number): number => p + (q - p) * u;
  return (u) => {
    const t = unease(u),
      low = -mix(a.view.y0, b.view.y0, u);
    const els: El[] = [];
    for (const e of a.els) if (!B.has(e.id)) {
      const g = 1 - c01(t / 0.25);
      if (g > 0) els.push({ ...e, id: `${e.id}~`, o: (e.o ?? 1) * g, hot: false });
    }
    for (const e of b.els) {
      const at0 = when.get(e.id),
        lt = at0 === undefined ? c01(t / 0.3) : c01((t - at0) / span);
      const p = A.get(e.id);
      if (!p) {
        /* 紙がまだのびきっていなくて、外にはみ出す文字は、書くのを待つ */
        if (e.k === 'txt' && (e.size ?? 15) * 0.7 - e.p[1] > low + 6) continue;
        if (e.enter === 'none' && at0 === undefined) els.push(e);
        else if (lt > 0) els.push({ ...e, o: (e.o ?? 1) * lt });
        continue;
      }
      if (lt >= 1) els.push(e);
      else if (lt <= 0) els.push(p);
      else els.push(...frameAt({ ...a, els: [p] }, { ...b, els: [e] }, lt).els.map((f) => f.e));
    }
    /* 舞台の高さは u にまっすぐ比例して変わる（stage.ts）。図の範囲も同じに変えないと、たてにつぶれて見える */
    return { ...b, view: { x0: b.view.x0, x1: b.view.x1, y0: mix(a.view.y0, b.view.y0, u), y1: mix(a.view.y1, b.view.y1, u) }, h: mix(a.h ?? 0, b.h ?? 0, u), els };
  };
}
/** 2枚の図の間の形（部品の id ごとに動かす）を、1枚の図として返す */
export function frameScene(a: Scene, b: Scene, t: number): Scene {
  if (t >= 1) return b;
  const seen = new Set<string>();
  const f = frameAt(a, b, t);
  return {
    ...b,
    h: (a.h ?? 0) + ((b.h ?? 0) - (a.h ?? 0)) * t,
    view: { x0: b.view.x0, x1: b.view.x1, y0: a.view.y0 + (b.view.y0 - a.view.y0) * t, y1: a.view.y1 + (b.view.y1 - a.view.y1) * t },
    els: f.els.map(({ e, draw }) => {
      /* 消えていく部品と出てくる部品が同じ id のことがあるので、2つめの名前を変える */
      const id = seen.has(e.id) ? `${e.id}~` : e.id;
      seen.add(id);
      /* 図には「どこまで描いたか」を書けないので、かわりに、こさで少しずつ出す */
      return { ...e, id, ...(draw < 1 ? { o: (e.o ?? 1) * draw } : {}) };
    }),
  };
}
/** 新しくふえる目もり（軸・数字・よこ線）を、前の図の目もりが無くなってから出す。
 *  いっしょに出すと、前の「10」と新しい「0.3」が同じ所に重なって、読めないため。from・len は、全体の時間を 1 とした、出はじめと長さ */
export function settle(a: Scene, f: (u: number) => Scene, from: number = 0.5, len: number = 0.2): (u: number) => Scene {
  const A = new Set(a.els.map((e) => e.id));
  return (u) => {
    const k = c01((unease(u) - from) / len),
      s = f(u);
    if (u >= 1) return s;
    return {
      ...s,
      els: s.els.flatMap((e): El[] => {
        if (A.has(e.id)) return [e];
        /* 紙がまだのびきっていなくて、外にはみ出す文字は、書くのを待つ */
        if (e.k === 'txt' && (e.size ?? 15) * 0.7 - e.p[1] > 6 - s.view.y0) return [];
        if (!/^(gy\d+|yn\d+|xn\d+|ax|ay|xname|yname|s-(k|n|g)\d+|s-ax|s-name)$/.test(e.id)) return [e];
        return k > 0 ? [{ ...e, o: (e.o ?? 1) * k }] : [];
      }),
    };
  };
}
/** カードを、小さいものから1枚ずつぬき出して、左からならべる動き。
 *  いっせいに動かすと、カードどうしが重なって、何が起きたのか分からないため。
 *  a はもとの順の図、b は sortedFig。2段になるときは、道すじがこみ入るので作らない（ふつうの動きにまかせる） */
export function sortMove(a: Scene, b: Scene, D: Data): { tween: (u: number) => Scene; ms: number } | null {
  if (!oneRow(D)) return null;
  const A = new Map(a.els.map((e) => [e.id, e])),
    B = new Map(b.els.map((e) => [e.id, e])),
    rank = new Map(D.ord.map((id, k) => [id, k]));
  const left = (id: number): number => (B.get(`d${id}`) as { p: readonly P2[] }).p[0][0],
    pitch = left(D.ord[1]) - left(D.ord[0]);
  /** カード id を、左から s 番目（小数もよい）に、up だけ持ち上げて置いた形 */
  const put = (id: number, s: number, up: number, k: Look & { bold?: boolean }): El[] => {
    const dx = (s - rank.get(id)!) * pitch,
      q = (p: P2): P2 => [p[0] + dx, p[1] + up];
    return cardIds(id).flatMap((eid): El[] => {
      const e = B.get(eid);
      const look = { ...(k.pen ? { pen: k.pen } : {}), ...(k.o !== undefined ? { o: k.o } : {}) };
      if (e?.k === 'poly') return [{ ...e, p: e.p.map(q), ...look, ...(k.fill ? { fill: k.fill } : {}), ...(k.hot ? { hot: true } : {}) }];
      return e?.k === 'txt' ? [{ ...e, p: q(e.p), ...look, ...(k.bold ? { bold: true } : {}) }] : [];
    });
  };
  /* k 番目に小さいカードが、いま左から何番目にあるか。ぬき出すと、間のカードは1つずつ右へずれる */
  let row = D.v.map((_, i) => i);
  const plan = D.ord.map((id, k) => {
    const from = row.indexOf(id),
      before = row;
    row = [...row.slice(0, k), id, ...row.slice(k, from), ...row.slice(from + 1)];
    return { id, k, from, before, w: from === k ? 0.45 : 1 };
  });
  const W = plan.reduce((s, p) => s + p.w, 0),
    HEAD = 0.1,
    dim: Look = { o: 0.5 };
  const soft = (t: number): number => t * t * (3 - 2 * t),
    mix = (p: number, q: number, u: number): number => p + (q - p) * u;
  const view = (u: number): Pick<Scene, 'view' | 'h'> => ({ view: { ...b.view, y0: mix(a.view.y0, b.view.y0, u), y1: mix(a.view.y1, b.view.y1, u) }, h: mix(a.h ?? 0, b.h ?? 0, u) });
  const tween = (u: number): Scene => {
    if (u >= 1) return b;
    const t = unease(u);
    if (t < HEAD) {
      const els = D.v.flatMap((_, i) => put(i, i, 0, dim)).flatMap((e) => {
        const p = A.get(e.id);
        return p ? frameAt({ ...a, els: [p] }, { ...b, els: [e] }, t / HEAD).els.map((f) => f.e) : [e];
      });
      return { ...b, ...view(u), els };
    }
    let r = ((t - HEAD) / (1 - HEAD)) * W,
      j = 0;
    while (j < plan.length - 1 && r >= plan[j].w) r -= plan[j++].w;
    const { id, k, from, before, w } = plan[j],
      /* 着いたあと少し止まってから、次のカードへ */
      e = soft(c01(r / w / 0.8));
    const els: El[] = [];
    before.forEach((c, i) => {
      if (c !== id) els.push(...put(c, i >= k && i < from ? i + e : i, 0, i < k ? {} : dim));
    });
    for (let m = 0; m <= k; m++) {
      const o = B.get(`o${m + 1}`);
      if (o) els.push(m < k ? o : { ...o, o: e });
    }
    els.push(...put(id, mix(from, k, e), from === k ? 0 : 11 * Math.sin(Math.PI * e), { pen: 'e', fill: 0.34, hot: true, bold: true }));
    return { ...b, ...view(u), els };
  };
  return { tween, ms: Math.min(6500, 700 + W * 430) };
}
/** カード1枚の部品の id */
export const cardIds = (i: number): string[] => [`d${i}`, `n${i}`];
export { at, boxAt, paper, PW };

/* ---- 小さい順にならべて、両はしから消す（中央値） ---- */

/** 小さい順のカード。cut は両はしから消した組の数、hot は目立たせる位置（1から） */
export function sortedFig(D: Data, o: { cut?: number; hot?: readonly number[]; alt?: string; nth?: boolean; look?: LookFn; more?: (h: number) => { els: El[]; h: number } } = {}): Scene {
  const cut = o.cut ?? 0,
    n = D.n,
    rank = new Map(D.ord.map((id, k) => [id, k + 1]));
  const gone = (id: number): boolean => {
    const k = rank.get(id)!;
    return k <= cut || k > n - cut;
  };
  const isHot = (id: number): boolean => !!o.hot?.includes(rank.get(id)!);
  const g = grid(D, { y: 4, order: D.ord, one: oneRow(D), nth: o.nth ?? true, look: (id) => (isHot(id) ? { pen: 'e', hot: true, fill: 0.3 } : gone(id) ? { o: 0.32, pen: 'g' } : (o.look?.(id) ?? {})) });
  const xs = D.ord.filter(gone).map((id) => {
    const [x, y, w, h] = g.at(id);
    return seg(`x${id}`, at(x + 2, y + h - 2), at(x + w - 2, y + 2), { pen: 'e', w: 1.8, o: 0.75, enter: 'draw' });
  });
  const m = o.more?.(g.h);
  return paper([...g.els, ...xs, ...(m?.els ?? [])], (m?.h ?? g.h) + 6, o.alt ?? (cut ? '小さい順にならべたカードを、両はしから1枚ずつ消した図' : `小さい順にならべた ${n}枚のカード`));
}

/* ---- 同じ値どうしを積む（最頻値） ---- */

/** 同じ値のカードを、たてに積んだ図。値の種類が多いときは、数直線の上の点にする */
export function towersFig(D: Data, o: { hot?: boolean; tray?: 'cards' | 'ghost'; order?: readonly number[] } = {}): Scene {
  const cs = counts(D),
    most = Math.max(...cs.map((c) => c.ids.length)),
    m = cs.length,
    wide = Math.max(...D.v.map((q) => em(dv(D, q)))),
    gap = 4,
    cw = Math.min(44, (PW - gap * (m - 1)) / m),
    size = Math.min(15, (cw - 4) / wide);
  const top = most > 1 && o.hot;
  const alt = `同じ値どうしを積んだ図。いちばん多いのは ${cs.filter((c) => c.ids.length === most).map((c) => dv(D, c.q)).join(' と ')} で ${most}${D.c.n}`.replace(/-/g, '−');
  if (size < 8.5) {
    const d = dots(D, { y: 118, name: par(D.c.u), look: (i) => (top && cs.some((c) => c.ids.length === most && c.ids.includes(i)) ? { pen: 'e', hot: true } : {}) });
    const tags = top ? cs.filter((c) => c.ids.length === most).slice(0, 3).map((c, i) => txt(`tg${i}`, at(clamp(d.s.x(qnum(c.q)), 16, PW - 16), d.top(qnum(c.q)) - 9), dv(D, c.q), { pen: 'e', bold: true, size: 14, box: true })) : [];
    return paper([...d.els, ...tags], 152, alt);
  }
  /* 積む前：カードは上にならべておき、下に値ごとの置き場所を作る。積んだあと：もとの場所は点線のわく */
  const g = o.tray ? grid(D, { y: 2, ch: D.n > 20 ? 19 : 23, order: o.order, only: () => o.tray === 'cards', ghost: true, one: oneRow(D) }) : null,
    up = g ? g.h + 10 : 0;
  const ch = Math.min(25, (g ? 196 - up : 150) / most - 2),
    H = g ? up + most * (ch + 2) : Math.max(66, most * (ch + 2) + 22),
    x0 = (PW - (cw + gap) * m + gap) / 2;
  const els: El[] = [...(g?.els ?? []), seg('base', at(x0 - 4, H), at(x0 + (cw + gap) * m, H), { w: 1.8, enter: 'none' })];
  if (g) cs.forEach((c, k) => els.push(txt(`tl${k}`, at(x0 + k * (cw + gap) + cw / 2, H + 11), dv(D, c.q), { size: Math.min(size, 13), pen: 'g' })));
  if (o.tray !== 'cards') cs.forEach((c, k) => {
    const x = x0 + k * (cw + gap),
      hit = top && c.ids.length === most;
    c.ids.forEach((id, j) => els.push(...card(id, x, H - (j + 1) * (ch + 2), cw, ch, dv(D, c.q), Math.min(size, ch * 0.74), hit ? { pen: 'e', hot: true, fill: 0.3 } : top ? { o: 0.45 } : {})));
    if (hit) els.push(txt(`tn${k}`, at(x + cw / 2, H - c.ids.length * (ch + 2) - 10), `${c.ids.length}${D.c.n}`, { size: 13, pen: 'e', bold: true }));
  });
  return paper(els, H + (g ? 21 : 6), o.tray === 'cards' ? `${D.n}枚のカードと、${m}つの値の置き場所` : alt);
}
/** カードを1枚ずつ積む図にできるか（値の種類が多すぎると、数が読めないので、点の図にする） */
export const canStack = (D: Data): boolean => {
  const m = counts(D).length;
  return (Math.min(44, (PW - 4 * (m - 1)) / m) - 4) / Math.max(...D.v.map((q) => em(dv(D, q)))) >= 8.5;
};

/* ---- 数直線の上で、代表値を見くらべる ---- */

export interface Mark {
  id: string;
  v: number;
  label: string;
  pen: Pen;
}
/** 点の図に、平均値・中央値などの線を書きこむ。文字の高さをずらすので、値が近くても重ならない */
export function marksFig(D: Data, marks: readonly Mark[], o: { look?: LookFn; name?: string; min?: number; max?: number; alt?: string } = {}): Scene {
  const top = marks.length * 19 + 6,
    cs = counts(D),
    most = Math.max(...cs.map((c) => c.ids.length)),
    y = top + clamp(most * 11 + 16, 44, 92);
  const d = dots(D, { y, name: o.name ?? par(D.c.u), look: o.look, min: o.min, max: o.max, r: undefined });
  const els: El[] = [...d.els];
  marks.forEach((m, i) => {
    const x = d.s.x(m.v),
      ty = 9 + i * 19,
      w = em(m.label) * 13.5;
    els.push(seg(m.id, at(x, ty + 9), at(x, y + 4), { pen: m.pen, w: 2.2, dash: true }), txt(`${m.id}t`, at(clamp(x, w / 2 + 3, PW - w / 2 - 3), ty), m.label, { pen: m.pen, bold: true, size: 13.5, box: true }));
  });
  return paper(els, y + 34, o.alt ?? `数直線の上のデータと、${marks.map((m) => `${m.label}`).join('、')}の線`.replace(/"/g, ''));
}
