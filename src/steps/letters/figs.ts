/* 文字の式の図。式の値の「計算の木」、「1つ分 × いくつ分」の箱のならび、不等式の範囲。画面には依存しない。
 * 紙の座標は story.ts と同じ（幅 PW = 327、左上が (0,0)、下へ y がふえる px）。 */
import { boxAt, brace, dotp, seg, txt, type El, type Pen, type Scene } from './el.ts';
import { at, PW, sheet, wOf, type Block } from '../../figure/story.ts';

/** 数を橙、文字を青にする（'…' と "…" の中の、単位やことばは、そのまま） */
export const hue = (s: string): string => s.replace(/"[^"]*"|'[^']*'|[0-9]+(?:\.[0-9]+)?|[a-zπ]/g, (m) => (/^["']/.test(m) ? m : /^[0-9]/.test(m) ? `#b{${m}}` : `#a{${m}}`));

/** 幅 max に入る文字の大きさ */
export const fitSize = (v: string, size: number, max: number, least: number = 9): number => {
  const w = wOf(v, size);
  return w <= max ? size : Math.max(least, (size * max) / w);
};
/** わくに入った文字 */
export function tile(id: string, x: number, y: number, w: number, h: number, v: string, o: { pen?: Pen; fill?: number; size?: number; hot?: boolean; dash?: boolean; o?: number; bold?: boolean; tpen?: Pen } = {}): El[] {
  const els: El[] = [boxAt(id, x, y, w, h, { pen: o.pen ?? 'a', fill: o.fill ?? 0.14, w: 1.8, ...(o.hot ? { hot: true } : {}), ...(o.dash ? { dash: true } : {}), ...(o.o !== undefined ? { o: o.o } : {}) })];
  if (v) els.push(txt(`${id}-t`, at(x + w / 2, y + h / 2), v, { size: fitSize(v, o.size ?? 15, w - 6), ...(o.bold ? { bold: true } : {}), ...(o.tpen ? { pen: o.tpen } : {}), ...(o.o !== undefined ? { o: o.o } : {}) }));
  return els;
}

/* ---- 式の値：文字の箱に数を入れて、上から下へ計算していく ---- */

export interface ValFig {
  /** 文字と、入れる数（記法） */
  env: [string, string][];
  /** 項：もとの形・× を書いた形・数を入れた形・計算した値 */
  terms: { raw: string; full: string; sub: string; val: string }[];
  total: string;
}
/** stage：0 もとの式、1 × を書いた、2 数を入れた、3 項の値、4 合計 */
export function valFig(f: ValFig, stage: number): Scene {
  const n = f.terms.length,
    size = 19;
  const wide = f.terms.map((t) => Math.max(46, ...[t.raw, t.full, t.sub].map((v) => wOf(v, size) + 18)));
  const gap = n > 2 ? 8 : 16,
    room = PW - gap * (n - 1),
    sum = wide.reduce((a, b) => a + b, 0),
    k = Math.min(1, room / sum);
  const ws = wide.map((w) => w * k),
    left = (PW - ws.reduce((a, b) => a + b, 0) - gap * (n - 1)) / 2;
  const xs = ws.map((_, i) => left + ws.slice(0, i).reduce((a, b) => a + b, 0) + gap * i);
  const mid = xs.map((x, i) => x + ws[i] / 2);
  const els: El[] = [];
  const tall = f.terms.some((t) => [t.raw, t.full, t.sub].some((v) => v.includes('['))),
    vt = f.terms.some((t) => t.val.includes('[')) || f.total.includes('[');
  const y1 = 56,
    h1 = tall ? 50 : 36,
    y2 = y1 + h1 + 24,
    h2 = vt ? 44 : 32,
    y3 = y2 + h2 + 26;
  /* 上：文字と数の札 */
  const tag = 78,
    m = f.env.length,
    x0 = (PW - m * tag - (m - 1) * 26) / 2;
  f.env.forEach(([v, s], i) => {
    const x = x0 + i * (tag + 26),
      pen: Pen = i ? 'c' : 'a',
      ht = s.includes('[') ? 38 : 28;
    els.push(...tile(`e${v}`, x, 34 - ht + 2, tag, ht, `${v}=${s}`, { pen, size: 16, bold: true, hot: stage === 2 }));
    if (stage >= 2)
      f.terms.forEach((t, j) => {
        if (t.raw.replace(/#[a-g]\{/g, '').includes(v)) els.push(seg(`ar${v}${j}`, at(x + tag / 2, 38), at(mid[j] + (m > 1 ? (i ? 6 : -6) : 0), y1 - 2), { pen, w: 1.8, ends: '>', ...(stage === 2 ? {} : { o: 0.35 }) }));
      });
  });
  f.terms.forEach((t, i) => {
    const v = stage === 0 ? t.raw : stage === 1 ? t.full : t.sub;
    els.push(boxAt(`b${i}`, xs[i], y1, ws[i], h1, { pen: 'k', fill: 0.03, w: 1.6, ...(stage === 1 ? { hot: true } : {}) }), txt(`t${i}`, at(mid[i], y1 + h1 / 2), v, { size: fitSize(v, size, ws[i] - 8) }));
    if (stage >= 3 || n === 1) {
      const on = stage >= 3;
      els.push(seg(`d${i}`, at(mid[i], y1 + h1 + 3), at(mid[i], y2 - 3), { pen: 'g', w: 1.6, ends: '>', ...(on ? {} : { o: 0.35 }) }));
      els.push(...tile(`v${i}`, mid[i] - Math.max(23, wOf(t.val, 18) / 2 + 9), y2, Math.max(46, wOf(t.val, 18) + 18), h2, on ? t.val : '？', { pen: on ? 'b' : 'g', size: 18, bold: true, dash: !on, hot: on && (n === 1 || stage === 3) }));
    }
  });
  if (n > 1) {
    const w = Math.max(60, wOf(f.total, 19) + 26),
      on = stage >= 4;
    if (on) f.terms.forEach((_, i) => els.push(seg(`u${i}`, at(mid[i], y2 + h2 + 3), at(PW / 2 + (mid[i] - PW / 2) * 0.12, y3 - 3), { pen: 'g', w: 1.6, ends: '>' })));
    els.push(...tile('tot', (PW - w) / 2, y3, w, h2, on ? f.total : '？', { pen: on ? 'e' : 'g', size: 19, bold: true, dash: !on, hot: on }));
    if (stage < 3) f.terms.forEach((_, i) => els.push(...tile(`v${i}`, mid[i] - 23, y2, 46, h2, '？', { pen: 'g', size: 16, dash: true })));
  }
  const h = n > 1 ? y3 + h2 : y2 + h2;
  const env = f.env.map(([v, s]) => `${v}＝${s}`).join('、');
  return sheet(`${env} を式に入れて、項ごとに計算する図`.replace(/[[\](){}]/g, '').replace(/-/g, '−'), [() => ({ els, h })]);
}

/* ---- 1つ分 × いくつ分 ---- */

export interface UnitRow {
  id: string;
  /** 1つ分の中身（箱の中の文字。記法） */
  each: string;
  /** いくつ分か。数でないとき（文字）は null。大きい数・整数でない数も、「…」で省いてかく */
  n: number | null;
  /** 上の波かっこの文字（「x 個」など） */
  count: string;
  /** 下の波かっこの文字（全部の量） */
  total?: string;
  name?: string;
  pen?: Pen;
  hot?: 'each' | 'count' | 'total';
  /** 使うよこの幅 */
  w?: number;
  /** 1つぶんの箱の幅の上限 */
  max?: number;
  /** 全部の量を出す場所を、はじめからあけておく */
  keep?: boolean;
}
/** 同じ大きさの箱をならべた帯。count は「いくつ分」、each は「1つ分」 */
export function unitRow(o: UnitRow, y: number): Block {
  const nm = o.name ? Math.min(72, wOf(o.name, 13) + 10) : 0,
    W = (o.w ?? PW) - nm,
    whole = o.n !== null && Number.isInteger(o.n) && o.n >= 1 && o.n <= 6,
    slots = whole ? o.n! : 4,
    pen = o.pen ?? 'a';
  const bw = Math.min(o.max ?? 74, (W - 4) / slots),
    x0 = nm + (W - bw * slots) / 2,
    top = y + 28,
    h = o.each.includes('[') ? 42 : 32;
  const els: El[] = [];
  if (o.name) els.push(txt(`${o.id}-n`, at(0, top + h / 2), o.name, { size: 13, anchor: 'l', bold: true }));
  for (let i = 0; i < slots; i++) {
    const x = x0 + i * bw;
    if (!whole && i === 2) els.push(txt(`${o.id}-dots`, at(x + bw / 2, top + h / 2), '…', { size: 22, pen: 'g', bold: true }));
    else els.push(...tile(`${o.id}-${whole || i < 2 ? i : 'z'}`, x + 1, top, bw - 2, h, o.each, { pen, size: 15, hot: o.hot === 'each' && i === 0, fill: 0.16 }));
  }
  if (o.count) els.push(...brace(`${o.id}-c`, x0, x0 + bw * slots, top - 3, o.count, { pen: o.hot === 'count' ? 'b' : 'g', size: 14.5, hot: o.hot === 'count' }));
  if (o.total) els.push(...brace(`${o.id}-s`, x0, x0 + bw * slots, top + h + 3, o.total, { down: true, pen: o.hot === 'total' ? 'e' : 'g', size: 14.5, hot: o.hot === 'total' }));
  const tt = (o.total ?? '').includes('[');
  return { els, h: top + h + (o.total || o.keep ? (tt ? 44 : 32) : 0) };
}

/* ---- 不等式・等式の範囲 ---- */

export type Rel = 'eq' | 'ge' | 'le' | 'gt' | 'lt';
export const REL: Record<Rel, { s: string; name: string; full: string }> = {
  eq: { s: '=', name: '等しい', full: '＝（等しい）' },
  ge: { s: '≧', name: '以上', full: '以上' },
  le: { s: '≦', name: '以下', full: '以下' },
  gt: { s: '>', name: 'より大きい', full: 'より大きい' },
  lt: { s: '<', name: '未満', full: '未満' },
};
/** 数直線の上の範囲。● はふくむ、○ はふくまない。what が入る所を、太い線で示す。r が null なら、まだ範囲をかかない */
export function rangeRow(r: Rel | null, mark: string, what: string, y: number): Block {
  const Y = y + 44,
    c = PW / 2,
    els: El[] = [];
  els.push(seg('ln', at(8, Y), at(PW - 8, Y), { w: 1.8, ends: '>' }), seg('mk', at(c, Y - 7), at(c, Y + 7), { w: 2 }), txt('mt', at(c, Y + 22), mark, { size: 15, bold: true, pen: 'd' }));
  els.push(txt('sm', at(6, Y + 21), '小さい', { size: 12, pen: 'g', anchor: 'l' }), txt('bg', at(PW - 6, Y + 21), '大きい', { size: 12, pen: 'g', anchor: 'r' }));
  if (r && r !== 'eq') {
    const right = r === 'ge' || r === 'gt',
      x = right ? PW - 34 : 26,
      inc = r === 'ge' || r === 'le';
    const m = (c + x) / 2,
      sz = fitSize(what, 13.5, Math.abs(c - x) + 30);
    els.push(seg('up', at(c, Y - 1), at(c, Y - 22), { pen: 'a', w: 2.4, enter: 'fade' }), seg('rg', at(c, Y - 22), at(x, Y - 22), { pen: 'a', w: 4.5, ends: '>' }), dotp('dt', at(c, Y), { pen: 'a', r: 6, ...(inc ? {} : { hollow: true }) }), txt('rt', at(m, Y - 37), what, { size: sz, bold: true, pen: 'a' }));
  } else if (r === 'eq') els.push(dotp('dt', at(c, Y), { pen: 'a', r: 6.5 }), txt('rt', at(c, Y - 24), what, { size: 13.5, bold: true, pen: 'a' }));
  else els.push(txt('rt', at(c, Y - 26), '？', { size: 16, pen: 'g', bold: true }));
  return { els, h: Y + 32 };
}
/** 5つの言い方を、1つの数直線で見くらべる図（なぜ？・まとめ） */
export const rangeFig = (r: Rel, mark: string, what: string): Scene => sheet(`${what}が ${mark} ${REL[r].name}の範囲`.replace(/["'$]/g, ''), [(y) => rangeRow(r, mark, what, y)]);

export { sheet, brace, wOf, PW, at, type Block };
