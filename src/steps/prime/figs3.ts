/* 素因数分解の図（その3）：えらぶ数の札・わる数とあまりの帯・公倍数のならび・直方体と立方体。画面には依存しない。 */
import { at, boxAt, paper, PW } from '../../figure/chart.ts';
import { dotp, poly, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import type { Pens } from './num.ts';

/* ---- いくつかの数から、素数をえらぶ ---- */

/** 数の札。消えた数は、その素数の色でうすくなり、下に「3×17」のような分け方が出る */
export function chipFig(a: readonly number[], cut: ReadonlyMap<number, number>, o: { now?: number; end?: boolean; pens: Pens }): Scene {
  const per = a.length <= 4 ? a.length : Math.ceil(a.length / 2),
    cw = Math.min(82, PW / per),
    rows = Math.ceil(a.length / per);
  const els: El[] = [];
  a.forEach((v, i) => {
    const r = Math.floor(i / per),
      n = r === rows - 1 ? a.length - per * r : per;
    const x = PW / 2 + ((i % per) - (n - 1) / 2) * cw,
      y = 20 + r * 62,
      by = cut.get(v),
      hot = by !== undefined && by === o.now,
      pen: Pen | undefined = by === undefined ? (o.end ? 'c' : undefined) : by === 1 ? 'g' : o.pens(by);
    els.push(
      boxAt(`b${i}`, x - 30, y - 16, 60, 32, { ...(pen ? { pen } : {}), fill: by === undefined ? (o.end ? 0.2 : 0.05) : hot ? 0.3 : 0.08, w: by === undefined ? 2 : 1.2, ...(hot ? { hot: true } : {}), ...(by !== undefined && !hot ? { o: 0.6 } : {}) }),
      txt(`t${i}`, at(x, y), `${v}`, { size: 18, bold: by === undefined, ...(by !== undefined ? { pen: 'g' as Pen } : o.end ? { pen: 'c' as Pen } : {}) }),
    );
    if (by !== undefined) els.push(seg(`x${i}`, at(x - 22, y + 11), at(x + 22, y - 11), { pen: pen!, w: 1.8 }), txt(`f${i}`, at(x, y + 27), by === 1 ? '"約数は1つ"' : `${by}×${v / by}`, { size: 13, bold: hot, pen: pen! }));
    else if (o.end) els.push(txt(`f${i}`, at(x, y + 27), '素数', { size: 13, bold: true, pen: 'c' }));
  });
  const left = a.filter((v) => !cut.has(v));
  return paper(els, rows * 62 - 4, `数の札 ${a.join('、')}。${cut.size ? `消した数は ${[...cut.keys()].join('、')}` : 'まだ何も消していない'}${o.end ? `。残った数は ${left.join('、') || 'なし'}` : ''}`);
}

/* ---- わる数とあまり ---- */

export interface BarRow {
  /** 左に書く、帯ぜんぶの長さ */
  name: string;
  /** 1つ分に書く数 */
  unit: string;
  /** あまり（0 なら無い） */
  rest: number;
  pen: Pen;
}
/** 同じ長さの何こ分かと、あまり。cut なら、あまりを切りはなす */
export function barFig(rows: readonly BarRow[], cut: boolean = false): Scene {
  const x0 = 66,
    XE = PW - 58,
    u = 44;
  const els: El[] = [];
  rows.forEach((r, i) => {
    const y = 14 + i * 50,
      h = 30;
    els.push(txt(`n${i}`, at(x0 - 8, y + h / 2), r.name, { size: 15, bold: true, anchor: 'r' }));
    for (const [k, x] of [x0, x0 + u, XE - u].entries()) els.push(boxAt(`u${i}${k}`, x, y, u, h, { pen: r.pen, fill: 0.14, w: 2 }), txt(`v${i}${k}`, at(x + u / 2, y + h / 2), r.unit, { size: 15, bold: true, pen: r.pen }));
    els.push(txt(`d${i}`, at((x0 + 2 * u + XE - u) / 2, y + h / 2), '…', { size: 16, bold: true, pen: r.pen }));
    if (r.rest) {
      const x = XE + (cut ? 14 : 0);
      els.push(boxAt(`r${i}`, x, y, 40, h, { pen: 'e', fill: cut ? 0 : 0.2, w: 2, dash: cut, ...(cut ? { o: 0.45 } : { hot: true }) }), txt(`s${i}`, at(x + 20, y + h / 2), `${r.rest}`, { size: 15, bold: true, pen: 'e', ...(cut ? { o: 0.45 } : {}) }));
    }
  });
  const H = 14 + rows.length * 50;
  if (rows.some((r) => r.rest)) els.push(txt('am', at(XE + (cut ? 34 : 20), H - 2), cut ? 'ひく' : 'あまり', { size: 13, bold: true, pen: 'e' }));
  return paper(els, H + 10, `${rows.map((r) => `${r.name.replace('-', '−')} を ${r.unit} ずつに区切った帯${r.rest ? `。あまり ${r.rest}${cut ? ' を切りはなした' : ''}` : ''}`).join('。')}`);
}

/** 公倍数＋あまりの数を、小さい順に線の上にならべる。min から右が「えらんでよい」所 */
export function lineFig(L: number, r: number, min: number, k: number, stage: 1 | 2): Scene {
  const from = Math.max(0, k - 1),
    ks = [from, from + 1, from + 2],
    v = (i: number): number => L * i + r;
  const lo = v(from),
    X = (n: number): number => 46 + ((n - lo) / (2 * L)) * (PW - 96);
  /* 「何以上」が左にはみ出すときは、はしに寄せる */
  const xm = Math.max(12, Math.min(PW - 8, X(min)));
  const y = 66;
  const els: El[] = [
    boxAt('ok', xm, y - 26, PW - 2 - xm, 52, { pen: 'c', fill: 0.1, line: false }),
    seg('ax', at(4, y), at(PW - 2, y), { pen: 'g', w: 1.5 }),
    seg('mn', at(xm, y - 26), at(xm, y + 26), { pen: 'c', w: 2, dash: true }),
    txt('mt', at(Math.max(34, Math.min(PW - 34, xm)), 12), `${min}"以上 →"`, { size: 13, bold: true, pen: 'c' }),
  ];
  ks.forEach((q, i) => {
    const win = q === k,
      show = i === 0 || stage === 2;
    /* 1つ前の数を見ているあいだは、答えの数をまだ出さない */
    if (!show) return;
    const pen: Pen = win ? 'c' : v(q) < min ? 'e' : 'k';
    els.push(dotp(`p${q}`, at(X(v(q)), y), { pen, r: win ? 7 : 5, ...(win || (stage === 1 && i === 0) ? { hot: true } : {}) }), txt(`q${q}`, at(X(v(q)), y + 40), `${v(q)}`, { size: 15, bold: true, pen }), txt(`w${q}`, at(X(v(q)), y + 58), `${L}×${q}+${r}`, { size: 12, pen: 'g' }));
  });
  return paper(els, 136, `${L} ずつふえる数のならび。${ks.slice(0, stage === 2 ? 3 : 1).map(v).join('、')}。${min} 以上の所に色がついている`);
}

/* ---- 直方体と立方体 ---- */

/** たて A（おく行き）・よこ B・高さ C の直方体を、x・y・z ごとに区切った見取図 */
export function boxFig(A: number, B: number, C: number, s: { a: number; b: number; c: number } | null, o: { names?: readonly [string, string, string]; hot?: boolean; one?: boolean; foot?: string; frame?: number } = {}): Scene {
  /* おく行きは、ななめに半分くらいの長さで書く */
  const T = o.frame ?? 0,
    sx = Math.max(B, T) + Math.max(A, T) * 0.42,
    sy = Math.max(C, T) + Math.max(A, T) * 0.36;
  const k = Math.min(214 / sx, 142 / sy);
  /* 細長すぎる形は、見える太さにする */
  const fix = (n: number, d: number): number => Math.max(26, n * k * d);
  const w = fix(B, 1),
    h = fix(C, 1),
    dx = fix(A, 0.42),
    dy = (dx * 0.36) / 0.42;
  const W = T ? T * k : w,
    x0 = (PW - W - (T ? T * k * 0.42 : dx)) / 2 + 4,
    y0 = 16 + Math.max(h + dy, T ? T * k * 1.36 : 0);
  const P = (x: number, z: number, d: number): P2 => at(x0 + w * x + dx * d, y0 - h * z - dy * d);
  const f = (id: string, p: P2[], pen: Pen, fill: number, ww: number = 2): El => poly(id, p, { pen, fill, w: ww });
  const els: El[] = [];
  if (T) {
    const t = T * k,
      Q = (x: number, z: number, d: number): P2 => at(x0 + t * x + t * 0.42 * d, y0 - t * z - t * 0.36 * d);
    [[0, 0, 0, 1, 0, 0], [1, 0, 0, 1, 1, 0], [1, 1, 0, 0, 1, 0], [0, 1, 0, 0, 0, 0], [0, 1, 0, 0, 1, 1], [1, 1, 0, 1, 1, 1], [1, 0, 0, 1, 0, 1], [0, 1, 1, 1, 1, 1], [1, 1, 1, 1, 0, 1]].forEach(([a, b, c, d, e, g], i) => els.push(seg(`fr${i}`, Q(a, b, c), Q(d, e, g), { pen: 'c', dash: true, w: 1.4, o: 0.6 })));
  }
  const pen: Pen = o.hot ? 'c' : 'k';
  els.push(f('ff', [P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0)], pen, 0.06), f('ft', [P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1)], pen, 0.02), f('fs', [P(1, 0, 0), P(1, 0, 1), P(1, 1, 1), P(1, 1, 0)], pen, 0.12));
  if (s) {
    const lines = (n: number, px: number): number[] => (px / n < 4 ? [1, 2].filter((i) => i < n) : Array.from({ length: n - 1 }, (_, i) => i + 1)).map((i) => i / n);
    const nb = Math.round(B / s.b),
      na = Math.round(A / s.a),
      nc = Math.round(C / s.c);
    for (const [i, x] of lines(nb, w).entries()) els.push(seg(`gb${i}`, P(x, 0, 0), P(x, 1, 0), { pen: 'a', w: 1.3 }), seg(`gB${i}`, P(x, 1, 0), P(x, 1, 1), { pen: 'a', w: 1.3 }));
    for (const [i, z] of lines(nc, h).entries()) els.push(seg(`gc${i}`, P(0, z, 0), P(1, z, 0), { pen: 'a', w: 1.3 }), seg(`gC${i}`, P(1, z, 0), P(1, z, 1), { pen: 'a', w: 1.3 }));
    for (const [i, d] of lines(na, dx).entries()) els.push(seg(`ga${i}`, P(0, 1, d), P(1, 1, d), { pen: 'a', w: 1.3 }), seg(`gA${i}`, P(1, 0, d), P(1, 1, d), { pen: 'a', w: 1.3 }));
    /* 1こ分に色をつける（手前の左上） */
    const [x, z, d] = [1 / nb, 1 - 1 / nc, 1 / na];
    els.push(f('o1', [P(0, z, 0), P(x, z, 0), P(x, 1, 0), P(0, 1, 0)], 'b', 0.35), f('o2', [P(0, 1, 0), P(x, 1, 0), P(x, 1, d), P(0, 1, d)], 'b', 0.2));
  }
  const [na, nb, nc] = o.names ?? [`${A}'cm'`, `${B}'cm'`, `${C}'cm'`];
  const mid = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m1 = P(0.5, 0, 0),
    m2 = P(0, 0.5, 0),
    m3 = mid(P(1, 0, 0), P(1, 0, 1));
  els.push(txt('lb', [m1[0], m1[1] - 13], nb, { size: 14, bold: true, pen: 'a' }), txt('lc', [m2[0] - 7, m2[1]], nc, { size: 14, bold: true, pen: 'd', anchor: 'r' }), txt('la', T ? [P(1, 0, 0)[0] + 9, m1[1] - 13] : [m3[0] + 8, m3[1] - 9], na, { size: 14, bold: true, pen: 'b', anchor: 'l' }));
  if (o.foot) els.push(txt('ft0', at(PW / 2, y0 + 34), o.foot, { size: 14, bold: true, pen: 'c' }));
  return paper(els, y0 + 46, `たて ${A} cm、よこ ${B} cm、高さ ${C} cm の直方体${s ? `を、たて ${s.a} cm、よこ ${s.b} cm、高さ ${s.c} cm ごとに区切った見取図` : 'の見取図'}`);
}
