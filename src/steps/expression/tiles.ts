/* タイルの図。文字式を「長いタイル（x）」と「小さいタイル（1）」で表す。画面には依存しない。
 *
 *   x のタイルは長い、1 のタイルは小さい正方形。だから、文を読まなくても「種類がちがう」ことが目で分かる。
 *   色は式の札と同じ（x は青、2つめの文字は緑、数は黄〜だいだい）。
 *   負のタイルは、色をぬらない「うら返し」。− の印がつく。表とうらが重なると、灰色のななめ線になり、消えて 0 になる。
 *
 * 図は Zone（まとまり）のならびで書く。Zone の中は、つぎのどれか1つ：
 *   blks … 1つの項（Blk）を、左からならべる          rows … 行ごとに同じものをくり返す形（かける・わる）
 *   kids … かっこの中のかっこ（Zone の中に Zone）      bars … 分数の帯（[2x−1/3] を「帯を3つに切った1つ分」で表す）
 * タイル1枚ずつに id があるので、式の項が動くと、同じタイルがいっしょに動く。 */
import { PW, at, boxAt, paper } from '../../figure/chart.ts';
import { ease, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { mWidth, mx } from '../../math/m.ts';

/** タイルの種類：x（1つめの文字）、y（2つめの文字）、c（数の 1）、f（分数の帯の1ます） */
export type Kd = 'x' | 'y' | 'c' | 'f';
export interface Tl {
  id: string;
  kd: Kd;
  neg: boolean;
  /** 帯のますの幅（px）。x を等分した1つ分のときも、ここに書く */
  w?: number;
}
export const PEN: Record<Kd, Pen> = { x: 'a', y: 'c', c: 'b', f: 'd' };

/** タイルの大きさ（px） */
export interface Size {
  /** x のタイル・y のタイルの長さ */
  L: number;
  Y: number;
  /** 1 のタイルの1辺（どのタイルも、たての長さはこれ） */
  U: number;
  g: number;
  /** わくの内がわの空き・まとまりのあいだ・項のあいだ・列のあいだ（省くと、ふつうの空き） */
  pad?: number;
  zg?: number;
  bg?: number;
  cg?: number;
  /** わくの横に書く文字の大きさ */
  hd?: number;
  /** 1行に入らないとき、2段に分けてよいか */
  wrap?: boolean;
}
const S60: Size = { L: 60, Y: 38, U: 20, g: 3.5 },
  S52: Size = { L: 52, Y: 33, U: 18, g: 3 },
  S46: Size = { L: 46, Y: 29, U: 16, g: 3 },
  S40: Size = { L: 40, Y: 26, U: 15, g: 3 },
  S34: Size = { L: 34, Y: 23, U: 14, g: 2.5 },
  S29: Size = { L: 29, Y: 20, U: 13, g: 2.5, pad: 6, zg: 9, bg: 11, cg: 9, hd: 16 },
  S25: Size = { L: 25, Y: 18, U: 12, g: 2, pad: 5, zg: 7, bg: 9, cg: 7, hd: 15 };
const two = (s: Size): Size => ({ ...s, wrap: true });
/** ためす順。その問題のどの手でも幅に入る、はじめのものを使う。
 *  できるだけ1段で見せる（2段から1段に変わる手は、動きが大きくて目で追いにくい）。いちばん小さいタイルにするより、2段のほうが見やすい */
export const SIZES: readonly Size[] = [S60, S52, S46, S40, S34, S29, two(S40), two(S34), two(S29), S25, two(S25)];

/** 1つの項のタイル。per を書くと「1行に per 枚」、省くと「たてに5枚ずつ」 */
export interface Blk {
  id: string;
  ts: readonly Tl[];
  /** うち消し合うタイル：[重ねるタイル, 重ねる相手（ts の中のタイル）の id] */
  onto?: readonly (readonly [Tl, string])[];
  per?: number;
  /** 下に書く文字（mx の記法） */
  label?: string;
}
export interface Zone {
  id: string;
  blks?: readonly Blk[];
  /** 行ごとのタイル。rows[行][列] */
  rows?: readonly (readonly (readonly Tl[])[])[];
  /** rows の、うしろの何行を「使わない行」として、うすく書くか（[3/5]×5x では、5行のうちの2行） */
  off?: number;
  /** かっこの中の、まとまりのならび */
  kids?: readonly Zone[];
  /** 分数の帯。帯1本が、分子の式1つ分。w は幅（px）、d は何等分、rows はぬったます */
  bars?: { w: number; d: number; rows: readonly (readonly Tl[])[] };
  /** rows の列の下に書く文字 */
  feet?: readonly { id: string; v: string; pen?: Pen }[];
  /** rows の行の左に書く文字（たての計算の、上の段・下の段） */
  side?: readonly { id: string; v: string; pen?: Pen }[];
  /** たての計算の答え。rows の下に線を引いて、その下に、列ごとにタイルを置く */
  sum?: readonly (readonly Tl[])[];
  /** 列の幅を決めるタイル（タイルが減っても、列の場所を変えたくないとき） */
  span?: readonly (readonly Tl[])[];
  /** rows の中で、うち消し合うタイル：[重ねるタイル, 相手の id] */
  onto?: readonly (readonly [Tl, string])[];
  /** 紫のわく。all は全体に1つ、each は行ごとに1つ */
  frame?: 'all' | 'each';
  /** わくの左・右・上に書く文字 */
  head?: string;
  tail?: string;
  top?: string;
}

interface Put {
  t: Tl;
  x: number;
  y: number;
  /** たての縮み（うら返す途中） */
  sy?: number;
  /** うち消し合っている（灰色にして、ななめ線を引く） */
  gone?: 'on' | 'under';
  /** 重なって読めないあいだは、中の文字や印を書かない */
  mute?: boolean;
  o?: number;
}
export interface Board {
  puts: Put[];
  deco: El[];
  w: number;
  h: number;
  alt: string;
}
/** 幅に入らない。小さいタイルでやり直すための印（画面には出さない） */
export class TooWide extends Error {}

const wOf = (t: Tl, s: Size): number => t.w ?? (t.kd === 'x' ? s.L : t.kd === 'y' ? s.Y : s.U);
const tw = (v: string, size: number): number => mWidth(mx(v)) * size;
const LAB = 15;
/** 使わない行の、うすさ */
const DIM = 0.24;

/** 1つの項のタイルのならべ方。左上を (0, 0) とした場所と、しめる大きさ */
function layBlk(b: Blk, s: Size): { p: { t: Tl; x: number; y: number }[]; w: number; h: number } {
  const p: { t: Tl; x: number; y: number }[] = [];
  const pitch = s.U + s.g;
  let w = 0,
    h = 0;
  if (b.per) {
    b.ts.forEach((t, i) => {
      const k = wOf(t, s) + s.g,
        c = i % b.per!,
        r = Math.floor(i / b.per!);
      p.push({ t, x: c * k, y: r * pitch });
      w = Math.max(w, (c + 1) * k - s.g);
      h = Math.max(h, (r + 1) * pitch - s.g);
    });
    return { p, w, h };
  }
  /* たてに5枚ずつ。表とうらが変わる所では、列も変える（数えやすいように） */
  let x = 0,
    r = 0;
  const cols: { t: Tl; x: number; y: number }[][] = [[]];
  b.ts.forEach((t, i) => {
    const k = wOf(t, s) + s.g;
    if (i && (r === 5 || b.ts[i - 1].neg !== t.neg)) {
      x += k + (b.ts[i - 1].neg !== t.neg ? 3 : 0);
      r = 0;
      cols.push([]);
    }
    cols[cols.length - 1].push({ t, x, y: r * pitch });
    r++;
    w = Math.max(w, x + k - s.g);
    h = Math.max(h, r * pitch - s.g);
  });
  /* 下から積んだように、どの列も下をそろえる */
  for (const c of cols) for (const q of c) p.push({ ...q, y: q.y + h - (c.length * pitch - s.g) });
  return { p, w, h };
}

/** わくが何重か（かっこの中のかっこでは、外のわくほど大きくする） */
const levelOf = (z: Zone): number => (z.kids ? Math.max(0, ...z.kids.map(levelOf)) : 0) + (z.frame ? 1 : 0);

interface Line {
  puts: Put[];
  deco: El[];
  w: number;
  /** 下の端（次の段は、ここから下に書く） */
  h: number;
}
/** まとまりを、1段にならべる。top は、その段の上の端 */
function layLine(zs: readonly Zone[], s: Size, top: number): Line {
  const pitch = s.U + s.g,
    PAD = s.pad ?? 7,
    HEAD = s.hd ?? 17,
    lvs = Math.max(0, ...zs.map(levelOf)),
    y0 = top + (zs.some((z) => z.top) ? 20 : 3) + lvs * PAD;
  const puts: Put[] = [],
    deco: El[] = [],
    feet: { id: string; x: number; v: string; pen?: Pen }[] = [];
  let x = 0;

  /** 高さのちがうものを、左からならべて、下の端をそろえる（下に書く文字が、いつもタイルのすぐ下になる）。高さを返す */
  const even = (n: number, min: number, f: (i: number) => number): number => {
    const got = Array.from({ length: n }, (_, i) => {
      const p = puts.length,
        d = deco.length,
        h = f(i);
      return { h, p, d, p1: puts.length, d1: deco.length };
    });
    const h = Math.max(min, ...got.map((g) => g.h));
    for (const g of got) {
      for (let i = g.p; i < g.p1; i++) puts[i].y += h - g.h;
      for (let i = g.d; i < g.d1; i++) deco[i] = shift(deco[i], 0, h - g.h);
    }
    return h;
  };

  /** 行ごとにくり返す形。高さを返す */
  const layRows = (z: Zone, fx: number): number => {
    const rows = z.rows!,
      gap = z.frame === 'each' ? PAD * 2 : 0,
      yOf = (ri: number): number => y0 + ri * (pitch + gap),
      dim = (ri: number): boolean => ri >= rows.length - (z.off ?? 0);
    const nc = Math.max(1, ...rows.map((r) => r.length));
    const hit = new Map((z.onto ?? []).map(([t, id]) => [id, t]));
    if (z.side) {
      /* 「−B」が「＋」に変わっても、列の場所が動かないように、幅は決めておく */
      const w = tw('-B', HEAD);
      z.side.forEach((q, ri) => {
        if (q.v) deco.push(txt(q.id, at(x + w / 2, yOf(ri) + s.U / 2), q.v, { size: HEAD, bold: true, ...(q.pen ? { pen: q.pen } : {}) }));
      });
      x += w + 10;
    }
    const cols: { x: number; w: number }[] = [];
    for (let c = 0; c < nc; c++) {
      const long = (a: readonly Tl[] = []): number => a.reduce((q, t) => q + wOf(t, s) + s.g, 0);
      const tiles = Math.max(long(z.span?.[c]), ...rows.map((r) => long(r[c]))) - s.g;
      const foot = z.feet?.[c];
      const w = Math.max(tiles, foot?.v ? tw(foot.v, LAB) : 0, s.U);
      rows.forEach((r, ri) => {
        let tx = x + (w - Math.max(0, tiles)) / 2;
        for (const t of r[c] ?? []) {
          const y = yOf(ri),
            on = hit.get(t.id);
          puts.push({ t, x: tx, y, ...(on ? { gone: 'under' as const } : {}), ...(dim(ri) ? { o: DIM } : {}) });
          if (on) puts.push({ t: on, x: tx, y, gone: 'on' });
          tx += wOf(t, s) + s.g;
        }
      });
      if (foot?.v) feet.push({ id: foot.id, x: x + w / 2, v: foot.v, pen: foot.pen });
      cols.push({ x, w });
      x += w + (c < nc - 1 ? (s.cg ?? 12) : 0);
    }
    if (z.frame === 'each')
      rows.forEach((_, ri) => {
        deco.push(boxAt(`${z.id}-f${ri}`, fx, yOf(ri) - PAD + 1.5, x + PAD - fx, s.U + PAD * 2 - 3, dim(ri) ? { pen: 'g', w: 1.2, dash: true, o: 0.5 } : { pen: 'd', fill: 0.07, w: 1.8 }));
      });
    const h = rows.length * (pitch + gap) - s.g - gap;
    if (!z.sum) return h;
    const yl = y0 + h + PAD + 5;
    deco.push(seg(`${z.id}-ln`, at(fx - 2, yl), at(x + PAD + 2, yl), { w: 2.2, enter: 'fade' }));
    let n = 1;
    z.sum.forEach((ts, c) => {
      if (!ts.length) return;
      /* 列の幅に入らないときは、下に折り返す */
      const k = wOf(ts[0], s) + s.g,
        per = Math.max(1, Math.floor((cols[c].w + s.g + 0.5) / k)),
        wide = Math.min(per, ts.length) * k - s.g;
      ts.forEach((t, i) => puts.push({ t, x: cols[c].x + (cols[c].w - wide) / 2 + (i % per) * k, y: yl + 7 + Math.floor(i / per) * pitch }));
      n = Math.max(n, Math.ceil(ts.length / per));
    });
    /* わくの下の空き（PAD）は、このあと足されるので、引いておく */
    return yl + 7 + n * pitch - s.g - y0 - PAD + 2;
  };
  /** 分数の帯。行のあいだは、あとでタイルの行に変わったときと同じにする */
  const layBars = (z: Zone): number => {
    const { w, d, rows } = z.bars!,
      gap = pitch + PAD * 2;
    rows.forEach((r, ri) => {
      const y = y0 + ri * gap;
      deco.push(boxAt(`${z.id}-f${ri}`, x, y, w, s.U, { pen: 'd', fill: 0.05, w: 1.8 }));
      for (let j = 1; j < d; j++) deco.push(seg(`${z.id}-c${ri}-${j}`, at(x + (w * j) / d, y), at(x + (w * j) / d, y + s.U), { pen: 'g', w: 1.2, enter: 'fade' }));
      r.forEach((t, j) => puts.push({ t, x: x + (w / d) * j, y }));
    });
    const foot = z.feet?.[0];
    if (foot) feet.push({ id: foot.id, x: x + w / 2, v: foot.v, pen: foot.pen });
    x += w;
    return rows.length * gap - PAD * 2 - s.g;
  };
  const layBlks = (z: Zone): number =>
    even(z.blks?.length ?? 0, pitch - s.g, (i) => {
      const b = z.blks![i];
      if (i) x += s.bg ?? 14;
      const L = layBlk(b, s);
      const w = Math.max(L.w, b.label ? tw(b.label, LAB) : 0);
      const dx = x + (w - L.w) / 2;
      const hit = new Map((b.onto ?? []).map(([t, id]) => [id, t]));
      for (const p of L.p) {
        const t = hit.get(p.t.id);
        puts.push({ t: p.t, x: dx + p.x, y: y0 + p.y, ...(t ? { gone: 'under' as const } : {}) });
        if (t) puts.push({ t, x: dx + p.x, y: y0 + p.y, gone: 'on' });
      }
      if (b.label) feet.push({ id: `${b.id}-l`, x: x + w / 2, v: b.label, pen: PEN[b.ts[0]?.kd ?? 'c'] });
      x += w;
      return L.h;
    });
  const place = (z: Zone): number => {
    /* − だけのときは、小さくて見落としやすいので、大きく書く */
    const HS = z.head === '-' ? HEAD + 10 : HEAD,
      headW = z.head ? tw(z.head, HS) : 0,
      hx = x + headW / 2;
    if (z.head) x += headW + 5;
    const fx = x,
      py = PAD * levelOf(z);
    if (z.frame) x += PAD;
    const h = z.kids ? row(z.kids, pitch - s.g) : z.bars ? layBars(z) : z.rows ? layRows(z, fx) : layBlks(z);
    if (z.frame) x += PAD;
    /* 中のタイルが全部消えたかっこも、わくの形を残す */
    if (z.frame) x = Math.max(x, fx + 28);
    if (z.frame === 'all') deco.push(boxAt(`${z.id}-f0`, fx, y0 - py, x - fx, h + py * 2, { pen: 'd', fill: 0.07, w: 1.8 }));
    if (z.head) deco.push(txt(`${z.id}-head`, at(hx, y0 + h / 2), z.head, { size: HS, pen: 'e', bold: true }));
    if (z.top) deco.push(txt(`${z.id}-top`, at((fx + x) / 2, y0 - py - 11), z.top, { size: LAB, pen: 'd', bold: true }));
    if (z.tail) {
      const w = tw(z.tail, HEAD);
      deco.push(txt(`${z.id}-tail`, at(x + 5 + w / 2, y0 + h / 2), z.tail, { size: HEAD, pen: 'e', bold: true }));
      x += w + 5;
    }
    return h;
  };
  /** まとまりを、左から順にならべる */
  const row = (a: readonly Zone[], min: number): number =>
    even(a.length, min, (i) => {
      if (i) x += s.zg ?? 12;
      return place(a[i]);
    });
  const maxH = row(zs, pitch);
  /* 分数の入った文字は背が高いので、わくとのあいだをあける */
  const tall = feet.some((f) => f.v.includes('[')),
    low = y0 + maxH + lvs * PAD,
    yf = low + (tall ? 21 : 13);
  for (const f of feet) deco.push(txt(f.id, at(f.x, yf), f.v, { size: LAB, ...(f.pen ? { pen: f.pen } : {}) }));
  return { puts, deco, w: x, h: feet.length ? yf + (tall ? 20 : 13) : low + 6 };
}

/** 2段に分ける所の候補。わくの前でも、項のあいだでもよい */
function breaksOf(zs: readonly Zone[]): { a: Zone[]; b: Zone[]; cost: number }[] {
  const out: { a: Zone[]; b: Zone[]; cost: number }[] = [];
  zs.forEach((z, i) => {
    if (i) out.push({ a: zs.slice(0, i), b: zs.slice(i), cost: z.frame ? 0 : 12 });
    if (z.frame || !z.blks) return;
    for (let j = 1; j < z.blks.length; j++) out.push({ a: [...zs.slice(0, i), { ...z, blks: z.blks.slice(0, j) }], b: [{ ...z, id: `${z.id}r`, blks: z.blks.slice(j) }, ...zs.slice(i + 1)], cost: 40 });
  });
  return out;
}

export interface BoardOpt {
  alt: string;
  /** タイルが1枚も無いときに、まん中に書く文字 */
  empty?: string;
}
/** まとまりのならびを、幅 327px の紙の上に置く */
export function board(zs: readonly Zone[], s: Size, o: BoardOpt): Board {
  let ls = [layLine(zs, s, 0)];
  if (ls[0].w > PW + 0.5) {
    if (!s.wrap) throw new TooWide();
    let best: { ls: Line[]; cost: number } | null = null;
    for (const c of breaksOf(zs)) {
      const a = layLine(c.a, s, 0),
        b = layLine(c.b, s, a.h + 1),
        cost = Math.max(a.w, b.w) + c.cost;
      if (Math.max(a.w, b.w) <= PW + 0.5 && (!best || cost < best.cost)) best = { ls: [a, b], cost };
    }
    if (!best) throw new TooWide();
    ls = best.ls;
  }
  const puts: Put[] = [],
    deco: El[] = [];
  for (const l of ls) {
    /* まん中に寄せる */
    const dx = (PW - l.w) / 2;
    for (const p of l.puts) puts.push({ ...p, x: p.x + dx });
    for (const e of l.deco) deco.push(shift(e, dx));
  }
  const h = ls[ls.length - 1].h;
  if (!puts.length) {
    /* わくだけが残っているときは、わくの中に 0 を書く */
    const box = deco.find((e) => e.k === 'poly' && e.id.endsWith('-f0')),
      mid = box?.k === 'poly' ? ([0, 1].map((i) => box.p.reduce((a, q) => a + q[i], 0) / box.p.length) as [number, number]) : at(PW / 2, (h - 26) / 2 + 2);
    deco.push(txt('zero', mid, o.empty ?? '0', { size: box ? 17 : 24, bold: true, pen: 'b' }));
  }
  return { puts, deco, w: Math.max(...ls.map((l) => l.w)), h, alt: o.alt };
}
/** 右へ dx、下へ dy だけ動かす（紙の y は、下がマイナス） */
function shift(e: El, dx: number, dy: number = 0): El {
  const m = (q: readonly [number, number]): readonly [number, number] => [q[0] + dx, q[1] - dy];
  if (e.k === 'txt') return { ...e, p: m(e.p) };
  if (e.k === 'poly') return { ...e, p: e.p.map(m) };
  if (e.k === 'seg') return { ...e, a: m(e.a), b: m(e.b) };
  return e;
}

/** タイル1枚。負は「うら」（ぬらずに、− の印） */
function tileEls(p: Put, s: Size): El[] {
  const w = wOf(p.t, s),
    k = p.sy ?? 1,
    h = Math.max(0.6, s.U * k),
    y = p.y + (s.U - h) / 2,
    pen = PEN[p.t.kd],
    cx = p.x + w / 2,
    cy = p.y + s.U / 2;
  const o = p.o === undefined ? {} : { o: p.o };
  if (p.t.kd === 'f') return [boxAt(p.t.id, p.x, p.y, w, s.U, { pen, fill: 0.36, w: 1.6, ...o })];
  if (p.gone) {
    /* 重なった2枚は、1枚の灰色のタイルに見せて、ななめ線で消す */
    const out: El[] = [boxAt(p.t.id, p.x, y, w, h, { pen: 'g', fill: p.gone === 'on' ? 0.02 : 0.1, w: 1.3, dash: true, ...o })];
    if (p.gone === 'on') out.push(seg(`${p.t.id}-k`, at(p.x + 2, p.y + s.U - 2), at(p.x + w - 2, p.y + 2), { pen: 'e', w: 1.8, enter: 'fade', ...o }));
    return out;
  }
  const out: El[] = [boxAt(p.t.id, p.x, y, w, h, { pen, fill: p.t.neg ? 0.04 : 0.45, w: 1.7, ...o })];
  if (k > 0.55 && !p.mute) {
    if (p.t.kd !== 'c' && p.t.w === undefined) out.push(txt(`${p.t.id}-t`, at(cx, cy), `${p.t.neg ? '-' : ''}${p.t.kd === 'x' ? '"%x"' : '"%y"'}`, { size: s.U * 0.82, pen, ...o }));
    else if (p.t.neg) {
      const r = Math.min(w, s.U) * 0.26;
      out.push(seg(`${p.t.id}-m`, at(cx - r, cy), at(cx + r, cy), { pen, w: 2, enter: 'fade', ...o }));
    }
  }
  return out;
}
/** 板 → 図。names は、x・y のタイルに書く文字（a など）。h は、その問題のどの手でも同じにする高さ。own は中身の高さ（紙のまん中に置くため） */
export function toScene(b: Board, s: Size, names: readonly string[], h: number = b.h, own: number = b.h): Scene {
  const back = b.deco.filter((e) => e.k === 'poly'),
    front = b.deco.filter((e) => e.k !== 'poly');
  const els = [...back, ...b.puts.flatMap((p) => tileEls(p, s)), ...front].map((e) => (e.k === 'txt' ? { ...e, v: e.v.replace('"%x"', names[0] ?? 'x').replace('"%y"', names[1] ?? 'y') } : e));
  const p = paper(els, h, b.alt),
    dy = (h - own) / 2;
  return { ...p, view: { ...p.view, y0: -h + dy, y1: dy } };
}

export interface MoveOpt {
  /** うら返すタイルの id */
  flip?: ReadonlySet<string>;
  /** 新しいタイル → 出てくるもと（同じ場所から分かれて出る） */
  from?: ReadonlyMap<string, string>;
}
/** 画面から渡ってくる t は、もう ease がかかっている。何段階かに分けて動かすために、もとの時間の割合にもどす */
export const unease = (u: number): number => (u < 0.5 ? Math.cbrt(u / 4) : 1 - Math.cbrt(2 * (1 - u)) / 2);
/** t のうち a〜b の部分だけを、0〜1 にのばす */
export const part = (t: number, a: number, b: number): number => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** 板 a から b への動き（うら返す・分かれて出る、のように、まっすぐ動かすだけでは伝わらないもの）。
 *  うら返すときは、式の札の動き（浮く → 符号が変わる → 下りる）と時間を合わせて、「うら返る → かっこが消えて、つまる」の順に動かす */
export function boardTween(a: Board, b: Board, s: Size, names: readonly string[], h: number, m: MoveOpt): (t: number) => Scene {
  const A = new Map(a.puts.map((p) => [p.t.id, p]));
  const B = new Set(b.puts.map((p) => p.t.id));
  const da = new Map(a.deco.map((e) => [e.id, e])),
    db = new Set(b.deco.map((e) => e.id));
  const mix = (p: number, q: number, u: number): number => p + (q - p) * u;
  const flips = b.puts.filter((p) => m.flip?.has(p.t.id));
  const order = new Map(flips.map((p, i) => [p.t.id, i / Math.max(1, flips.length - 1)]));
  return (t0) => {
    const u0 = Math.min(1, Math.max(0, t0)),
      lin = unease(u0);
    const t = flips.length ? ease(part(lin, 0.7, 1)) : u0;
    /* 項の文字（x → −x）は、タイルがうら返るまん中で変える */
    const late = flips.length ? lin >= 0.5 : t >= 0.5;
    const puts: Put[] = [];
    for (const p of b.puts) {
      const born = !A.has(p.t.id) && !!m.from?.has(p.t.id);
      const src = A.get(p.t.id) ?? (born ? A.get(m.from!.get(p.t.id)!) : undefined);
      if (!src) {
        puts.push({ ...p, o: t * (p.o ?? 1) });
        continue;
      }
      const x = mix(src.x, p.x, t),
        y = mix(src.y, p.y, t),
        o = p.o === undefined && src.o === undefined ? {} : { o: mix(born ? 1 : (src.o ?? 1), p.o ?? 1, t) };
      /* 重なりきるまでは、ふつうのタイルのまま動かす */
      if (p.gone && t < 0.86) {
        puts.push({ ...p, x, y, gone: undefined, ...o });
        continue;
      }
      if (order.has(p.t.id)) {
        /* 左のタイルから、少しずつおくれて、うら返る */
        const from = 0.24 + 0.26 * order.get(p.t.id)!,
          u = ease(part(lin, from, from + 0.2));
        const c = Math.cos(Math.PI * u);
        puts.push({ ...p, x, y, ...o, sy: Math.max(0.05, Math.abs(c)), t: { ...p.t, neg: u < 0.5 ? src.t.neg : p.t.neg } });
      } else puts.push({ ...p, x, y, ...o, ...(born && t < 0.8 ? { mute: true } : {}) });
    }
    for (const p of a.puts) if (!B.has(p.t.id) && t < 0.5) puts.push({ ...p, o: (p.o ?? 1) * (1 - t * 2) });
    const deco: El[] = [];
    for (const e of b.deco) {
      /* わくや帯が行ごとに分かれるときは、1つめのわくから分かれて出る */
      const q = da.get(e.id) ?? da.get(e.id.replace(/-f[0-9]+$/, '-f0').replace(/-c[0-9]+-/, '-c0-'));
      if (q && q.k === 'txt' && e.k === 'txt') deco.push({ ...(late ? e : q), p: [mix(q.p[0], e.p[0], t), mix(q.p[1], e.p[1], t)] });
      else if (q && q.k === 'seg' && e.k === 'seg') deco.push({ ...e, a: [mix(q.a[0], e.a[0], t), mix(q.a[1], e.a[1], t)], b: [mix(q.b[0], e.b[0], t), mix(q.b[1], e.b[1], t)] });
      else if (q && q.k === 'poly' && e.k === 'poly' && q.p.length === e.p.length) deco.push({ ...e, p: q.p.map((c, i) => [mix(c[0], e.p[i][0], t), mix(c[1], e.p[i][1], t)] as const) });
      else if (t > 0.5) deco.push({ ...e, o: (e.o ?? 1) * (t * 2 - 1) });
    }
    for (const e of a.deco) if (!db.has(e.id) && t < 0.5) deco.push({ ...e, o: (e.o ?? 1) * (1 - t * 2) });
    return toScene({ ...b, puts, deco }, s, names, h, mix(a.h, b.h, t));
  };
}
