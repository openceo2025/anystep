/* 素因数分解の図（その1）：枝分かれ・はしご算・素数のカード・ベン図・2乗の組。画面には依存しない。
 *
 * どの図でも、素数は「まるいカード」、まだ分けられる数は「四角いカード」。素数の色は num.ts の Pens。
 * 同じカードには同じ id をつけるので、枝から落ちた素数が、そのまま下にならび、重なって指数になる。 */
import { at, boxAt, paper, PW } from '../../figure/chart.ts';
import { dotp, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { facMx, isPrime, powMx, product, type Fac, type Pens } from './num.ts';

/* ---- カード ---- */

export interface CardOpt {
  r?: number;
  hot?: boolean;
  o?: number;
  /** 文字を出さない（重なったカードの下になるもの） */
  blank?: boolean;
}
/** カードの幅（px）。2けたまでは丸、それより大きい素数は横長 */
export const cardW = (p: number, r: number = 13): number => (p < 100 ? 2 * r : String(p).length * 8.6 + 12);
/** 素数のカード */
export function card(id: string, p: number, x: number, y: number, pen: Pen, o: CardOpt = {}): El[] {
  const { r = 13, hot, blank } = o;
  const op = o.o === undefined ? {} : { o: o.o };
  const h = hot ? { hot } : {};
  const w = cardW(p, r);
  const face = p < 100 ? dotp(id, at(x, y), { pen, r, hollow: true, ...h, ...op }) : boxAt(id, x - w / 2, y - 12, w, 24, { pen, fill: 0.08, w: 2, ...h, ...op });
  return blank ? [face] : [face, txt(`${id}t`, at(x, y), `${p}`, { pen, bold: true, size: p < 10 ? Math.min(15, r * 1.25) : Math.min(13, r * 1.05), ...op })];
}
export const boxW = (n: number | string): number => String(n).length * 9 + 14;
/** まだ分けられる数のカード（四角） */
export function numBox(id: string, n: number, x: number, y: number, o: { hot?: boolean; o?: number; pen?: Pen } = {}): El[] {
  const w = boxW(n),
    op = o.o === undefined ? {} : { o: o.o },
    pn = o.pen ? { pen: o.pen } : {};
  return [boxAt(id, x - w / 2, y - 12, w, 24, { fill: 0.05, w: 1.5, ...pn, ...(o.hot ? { hot: true } : {}), ...op }), txt(`${id}t`, at(x, y), `${n}`, { size: 15, bold: true, ...pn, ...op })];
}
/** カードを1列にならべたときの、まん中の x（全体を cx のまわりに置く） */
export function rowX(ps: readonly number[], cx: number, maxW: number, gap: number = 6): { x: number[]; r: number } {
  const wide = ps.filter((p) => p >= 100).reduce((s, p) => s + cardW(p) + gap, 0);
  const small = ps.filter((p) => p < 100).length;
  const sp = small ? Math.min(26 + gap, (maxW - wide) / small) : 0;
  const r = small ? Math.min(13, sp / 2 - 0.8) : 13;
  const ws = ps.map((p) => (p < 100 ? sp : cardW(p) + gap));
  const total = ws.reduce((a, b) => a + b, 0);
  let x = cx - total / 2;
  return {
    r,
    x: ws.map((w) => {
      x += w;
      return x - w / 2;
    }),
  };
}
/** 同じ素数のカードを重ねて、指数を書く（2^3 × 3^2 × 5）。cards の id は c0, c1, … */
export function pileEls(f: Fac, cx: number, y: number, pens: Pens, hot: boolean = true): El[] {
  const wOf = ([p, e]: readonly [number, number]): number => cardW(p) + (e > 1 ? (p < 10 ? 25 : 34) : 0);
  const gap = Math.min(20, (PW - f.reduce((s, x) => s + wOf(x), 0)) / Math.max(1, f.length - 1));
  let x = cx - (f.reduce((s, g) => s + wOf(g), 0) + gap * (f.length - 1)) / 2,
    j = 0;
  const out: El[] = [];
  f.forEach(([p, e], i) => {
    const cw = cardW(p),
      sh = e > 1 ? Math.min(3, 9 / (e - 1)) : 0;
    for (let k = 0; k < e; k++, j++) out.push(...card(`c${j}`, p, x + cw / 2 + (k - (e - 1) / 2) * sh, y + ((e - 1) / 2 - k) * sh, pens(p), { blank: k < e - 1, hot: hot && e > 1 }));
    if (e > 1) out.push(txt(`pw${p}`, at(x + cw + 6, y), powMx(p, e), { size: 18, bold: true, pen: pens(p), anchor: 'l' }));
    x += wOf([p, e]);
    if (i < f.length - 1) out.push(txt(`tm${i}`, at(x + gap / 2, y), '×', { size: 14, pen: 'g' }));
    x += gap;
  });
  return out;
}

/* ---- 枝分かれの図 ---- */

const TV = 5, // 一度に見せる段の数。もっと深い数は、上の段から順に、素数だけを下へ集めていく
  DY = 33,
  TX = 38;
export type TreeMode = 'tree' | 'tray' | 'pile';
/** 数 n が、小さい素数 ps[0], ps[1], … を1つずつ落としながら、枝分かれしていく図。i は分けた回数 */
export function treeFig(n: number, ps: readonly number[], i: number, pens: Pens, mode: TreeMode = 'tree'): Scene {
  const N = ps.length,
    L = Math.min(N - 1, TV),
    rest = (j: number): number => product(ps.slice(j));
  const s = Math.max(0, i - TV);
  const total = 26 + 13 + TX * L + Math.max(boxW(n) / 2, 20);
  const x0 = (PW - total) / 2 + 39 + (L === 0 ? -20 : 0);
  const X = (j: number): number => x0 + (j - s) * TX,
    Y = (j: number): number => 14 + (j - s) * DY;
  const ty = 14 + L * DY + (N > 1 ? 42 : 0),
    H = ty + 16;
  const tray = rowX(ps, PW / 2, 322);
  const done = mode !== 'tree';
  const els: El[] = [];
  const dimO = done ? { o: 0.28 } : {};
  if (N === 1) els.push(...card('c0', n, PW / 2, 14, pens(n), { hot: true }));
  else {
    /* 枝（線）→ 四角い数 → 素数のカード の順にかく */
    for (let j = s; j < i; j++) {
      const now = j === i - 1 && !done;
      els.push(seg(`l${j}`, at(X(j) - 5, Y(j) + 12), at(X(j) - 23, Y(j + 1) - 13), { pen: pens(ps[j]), w: 2, ...dimO }));
      els.push(seg(`r${j}`, at(X(j) + 5, Y(j) + 12), at(X(j + 1) - 3, Y(j + 1) - 12), { w: 2, pen: 'g', ...dimO }));
      if (now) els.push(txt('dv', at(X(j) + boxW(rest(j)) / 2 + 5, Y(j) + 6), `÷${ps[j]}`, { size: 12, pen: pens(ps[j]), anchor: 'l' }));
    }
    for (let j = s; j <= i; j++) if (j < N - 1) els.push(...numBox(`n${j}`, rest(j), X(j), Y(j), { hot: j === i && !done && i > 0, ...dimO }));
    if (mode === 'pile') els.push(...pileEls(group(ps), PW / 2, ty, pens));
    else
      for (let j = 0; j < N; j++) {
        if (j >= i && !(j === N - 1 && i === N - 1)) continue;
        if (mode === 'tray' || j < s) els.push(...card(`c${j}`, ps[j], tray.x[j], ty, pens(ps[j]), { r: tray.r }));
        else if (j === N - 1) els.push(...card(`c${j}`, ps[j], X(j), Y(j), pens(ps[j]), { hot: true }));
        else els.push(...card(`c${j}`, ps[j], X(j) - 27, Y(j + 1), pens(ps[j]), { hot: j === i - 1 }));
      }
  }
  const said = i === 0 ? `数 ${n}` : `${n} が ${[...ps.slice(0, i), rest(i)].join('×')} に枝分かれした図`;
  return paper(els, H, said);
}
/** ならんだ素数 → 素数と個数 */
export function group(ps: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  for (const p of ps) {
    const g = out.find((x) => x[0] === p);
    if (g) g[1]++;
    else out.push([p, 1]);
  }
  return out;
}
/** はしご算の図（1つの数）。枝分かれの図と同じ id なので、続けて出すと、枝がまっすぐにならびなおす */
export function ladder1(n: number, ps: readonly number[], pens: Pens): Scene {
  const N = ps.length,
    h = Math.min(31, 240 / N),
    r = Math.min(13, h / 2 - 1.5),
    xp = PW / 2 - 44,
    xn = PW / 2 + 14,
    w = boxW(n);
  const els: El[] = [];
  for (let j = 0; j < N - 1; j++) {
    const y = 14 + j * h;
    els.push(seg(`l${j}`, at(xp + 20, y - h / 2 + 2), at(xp + 20, y + h / 2), { pen: 'g', w: 2 }), seg(`r${j}`, at(xp + 20, y + h / 2), at(xn + w / 2 + 6, y + h / 2), { pen: 'g', w: 2 }));
    els.push(txt(`n${j}t`, at(xn, y), `${product(ps.slice(j))}`, { size: Math.min(16, h * 0.6), bold: true }));
    els.push(...card(`c${j}`, ps[j], xp - Math.max(0, cardW(ps[j]) / 2 - 13), y, pens(ps[j]), { r }));
  }
  els.push(...card(`c${N - 1}`, ps[N - 1], xn, 14 + (N - 1) * h, pens(ps[N - 1]), { r }));
  return paper(els, 14 + (N - 1) * h + 16, `はしご算。左に ${ps.slice(0, -1).join('、')}、いちばん下に ${ps[N - 1]}`);
}

/* ---- すきな順に分ける枝分かれ ---- */

export interface Fork {
  v: number;
  k?: [Fork, Fork];
}
/** まん中に近い2つの数のかけ算に、分けていく（小さい素数からではない、別の分け方） */
export function evenFork(n: number): Fork {
  if (isPrime(n)) return { v: n };
  let a = Math.floor(Math.sqrt(n));
  while (n % a) a--;
  return { v: n, k: [evenFork(a), evenFork(n / a)] };
}
export const forkDepth = (t: Fork): number => (t.k ? 1 + Math.max(forkDepth(t.k[0]), forkDepth(t.k[1])) : 0);
const leavesOf = (t: Fork): number[] => (t.k ? [...leavesOf(t.k[0]), ...leavesOf(t.k[1])] : [t.v]);
/** 枝分かれの図。show は何段めまで出すか。tray なら、素数を下に小さい順にならべる */
export function forkFig(t: Fork, show: number, pens: Pens, tray: boolean = false): Scene {
  const leaves = leavesOf(t),
    D = forkDepth(t),
    sp = Math.min(48, 316 / leaves.length),
    dy = 40;
  const x0 = PW / 2 - ((leaves.length - 1) * sp) / 2;
  const sorted = leaves.map((v, j) => ({ v, j })).sort((a, b) => a.v - b.v || a.j - b.j);
  const ty = 14 + D * dy + 38,
    row = rowX(
      sorted.map((x) => x.v),
      PW / 2,
      320,
    );
  const lines: El[] = [],
    els: El[] = [];
  let li = 0;
  const op = tray ? { o: 0.28 } : {};
  /* 葉（素数）の場所を左から順に決め、上の数は、2つの子のまん中に置く */
  const go = (u: Fork, d: number, path: string): number => {
    const y = 14 + d * dy;
    if (!u.k) {
      const j = li++,
        x = x0 + j * sp;
      if (tray) {
        const at2 = sorted.findIndex((q) => q.j === j);
        els.push(...card(`lf${j}`, u.v, row.x[at2], ty, pens(u.v), { r: row.r }));
      } else if (d <= show) els.push(...card(`lf${j}`, u.v, x, y, pens(u.v), { r: Math.min(13, sp / 2 - 1), hot: d === show }));
      return x;
    }
    const a = go(u.k[0], d + 1, `${path}0`),
      b = go(u.k[1], d + 1, `${path}1`),
      x = (a + b) / 2;
    if (d < show) for (const [i, c] of [a, b].entries()) lines.push(seg(`e${path}${i}`, at(x, y + 12), at(c, y + dy - 13), { pen: 'g', w: 2, ...op }));
    if (d <= show) els.push(...numBox(`b${path}`, u.v, x, y, op));
    return x;
  };
  go(t, 0, 'r');
  return paper([...lines, ...els], ty + 16, `${t.v} を ${t.k ? `${t.k[0].v}×${t.k[1].v} から` : ''}枝分かれさせた図。最後は ${sorted.map((x) => x.v).join('、')}`);
}

/* ---- 2つ・3つの数のはしご算 ---- */

export interface Rung {
  /** わる数。いちばん下の段には無い */
  p?: number;
  a: readonly number[];
}
/** はしご算。total は、最後まで計算したときの段の数（図の大きさを変えないため）。
 *  mark：'left' 左の数だけを囲む（最大公約数）、'both' 左と下をL字に囲む（最小公倍数） */
export function rungFig(rows: readonly Rung[], total: number, o: { mark?: 'left' | 'both'; res?: string; names?: readonly string[]; o?: number } = {}): Scene {
  const m = rows[0].a.length,
    h = Math.max(17, Math.min(34, 226 / total)),
    top = o.names ? 34 : 15,
    cw = Math.min(64, 190 / m),
    big = Math.max(...rows.flatMap((r) => r.p ?? 1)),
    xp = PW / 2 - (cw * m) / 2 - 14 - Math.max(0, cardW(big) / 2 - 13),
    xl = xp + Math.max(18, cardW(big) / 2 + 5),
    X = (i: number): number => xl + 6 + cw * (i + 0.5),
    size = Math.min(17, h * 0.62),
    r = Math.min(13, h / 2 - 1);
  const els: El[] = [];
  const last = rows.length - 1,
    yOf = (k: number): number => top + k * h;
  if (o.mark) {
    const n = rows.filter((x) => x.p).length;
    if (n) els.push(boxAt('mk', xp - cardW(big) / 2 - 4, yOf(0) - h / 2, cardW(big) + 8, h * n, { pen: 'c', fill: 0.14, line: false }));
    if (o.mark === 'both') els.push(boxAt('mk2', xl + 2, yOf(last) - h / 2 + 1, cw * m + 8, h - 1, { pen: 'c', fill: 0.14, line: false }));
  }
  o.names?.forEach((s, i) => els.push(txt(`nm${i}`, at(X(i), 9), s, { size: 12, pen: 'g' })));
  rows.forEach((row, k) => {
    const y = yOf(k);
    row.a.forEach((v, i) => {
      const same = k > 0 && rows[k - 1].a[i] === v;
      els.push(txt(`a${k}-${i}`, at(X(i), y), `${v}`, { size, bold: true, ...(same ? { pen: 'g' as Pen } : {}), ...(k === last && k > 0 && !o.mark ? { hot: true } : {}), ...(o.mark === 'both' && k === last ? { pen: 'c' as Pen } : {}) }));
    });
    if (row.p) {
      els.push(seg(`v${k}`, at(xl, y - h / 2 + 2), at(xl, y + h / 2 - 1), { pen: 'g', w: 2 }), seg(`h${k}`, at(xl, y + h / 2 - 1), at(xl + cw * m + 10, y + h / 2 - 1), { pen: 'g', w: 2 }));
      els.push(...card(`p${k}`, row.p, xp, y, 'c', { r, hot: k === last - 1 && !o.mark }));
    }
  });
  if (o.res) els.push(txt('res', at(PW / 2, top + (total - 0.5) * h + 15), o.res, { size: 15, bold: true, pen: 'c' }));
  return paper(els, top + (total - 0.5) * h + 27, `はしご算。${rows[0].a.join('、')} を ${rows.flatMap((x) => (x.p ? [x.p] : [])).join('、') || 'まだわっていない'}。いちばん下は ${rows[last].a.join('、')}`);
}

/* ---- 素因数のカードを、素数ごとにそろえた表 ---- */

export interface AlignRow {
  name: string;
  f: Fac;
}
/** 数ごとに1段、素数ごとに1列。いちばん下の段に、えらんだカードが落ちてくる。
 *  pick：素数ごとに、えらんだ段の番号（まだなら undefined、1枚も無いなら −1） */
export function alignFig(rows: readonly AlignRow[], ps: readonly number[], pens: Pens, o: { show?: number; res?: string; pick?: readonly (number | undefined)[]; src?: readonly number[]; hot?: number; done?: string } = {}): Scene {
  const { show = rows.length, res, pick = [], src = [] } = o;
  const L = 58,
    cw = Math.min(100, (PW - L - 4) / ps.length),
    h = 36,
    x0 = L + (PW - L - cw * ps.length) / 2;
  const cx = (c: number): number => x0 + cw * (c + 0.5),
    cy = (r: number): number => 20 + r * h + (r >= rows.length ? 10 : 0);
  /* いちばん枚数の多いますが入るように、カードの大きさを決める（どの段も同じ大きさにして、枚数をくらべやすく） */
  const most = Math.max(...rows.flatMap((r) => r.f.filter((x) => x[0] < 100).map((x) => x[1]))),
    R0 = Math.max(8, Math.min(11, (cw - 6) / most / 2 - 0.5));
  const cap = (p: number): number => Math.max(1, Math.floor((cw - 5) / (cardW(p, R0) + 0.9)));
  const els: El[] = [];
  const cell = (id: string, c: number, e: number, y: number, op?: number): El[] => {
    const p = ps[c],
      ox = op === undefined ? {} : { o: op };
    if (e <= cap(p)) return Array.from({ length: e }, (_, k) => card(`${id}-${k}`, p, cx(c) + (k - (e - 1) / 2) * Math.min((cw - 4) / e, cardW(p, R0) + 2), y, pens(p), { r: R0, ...ox })).flat();
    const w = Math.min(cw - 4, 46);
    return [boxAt(`${id}-0`, cx(c) - w / 2, y - 12, w, 24, { pen: pens(p), fill: 0.08, w: 2, ...ox }), txt(`${id}-0t`, at(cx(c), y), powMx(p, e), { size: 14, bold: true, pen: pens(p), ...ox })];
  };
  if (o.hot !== undefined) els.push(boxAt('col', cx(o.hot) - cw / 2 + 1, 3, cw - 2, rows.length * h, { pen: pens(ps[o.hot]), fill: 0.08, line: false }));
  rows.forEach((r, i) => {
    els.push(txt(`rn${i}`, at(L - 8, cy(i)), r.name, { size: 16, bold: true, anchor: 'r' }));
    if (i < show)
      ps.forEach((p, c) => {
        const e = r.f.find((x) => x[0] === p)?.[1] ?? 0;
        els.push(...(e ? cell(`k${i}-${c}`, c, e, cy(i)) : [txt(`z${i}-${c}`, at(cx(c), cy(i)), '−', { size: 14, pen: 'g' })]));
      });
  });
  const R = rows.length;
  els.push(seg('ln', at(8, cy(R) - 23), at(PW - 4, cy(R) - 23), { pen: 'g', w: 1.5 }));
  if (res) els.push(txt('rs', at(L - 6, cy(R)), res, { size: 11, bold: true, anchor: 'r', pen: 'c' }));
  /* えらぶ前から、もとの段に重ねて見えないカードを置いておく。えらぶと、そこから下へすべり落ちる */
  ps.forEach((p, c) => {
    const s = src[c] ?? -1;
    if (s < 0) {
      if (pick[c] !== undefined) els.push(txt(`q${c}`, at(cx(c), cy(R)), '−', { size: 14, pen: 'g' }));
      return;
    }
    const e = rows[s].f.find((x) => x[0] === p)?.[1] ?? 0;
    els.push(...(pick[c] === undefined ? cell(`t${c}`, c, e, cy(s), 0) : cell(`t${c}`, c, e, cy(R))));
  });
  if (o.done) els.push(txt('dn', at(PW / 2, cy(R) + 29), o.done, { size: 15, bold: true, pen: 'c' }));
  return paper(els, cy(R) + 40, `素因数のカードの表。${rows.map((r, i) => `${r.name} は ${i < show ? r.f.map(([p, e]) => `${p} が${e}枚`).join('、') : 'まだ分けていない'}`).join('。')}${o.done ? `。${o.done.replace(/"/g, '')}` : ''}`);
}

/* ---- ベン図 ---- */

export interface VennOpt {
  names: readonly [string, string];
  /** 左だけ・重なり・右だけ に入る素数 */
  L: readonly number[];
  M: readonly number[];
  R: readonly number[];
  /** false なら、重なりに入れる前（同じカードが、左と右に1組ずつある） */
  joined?: boolean;
  /** 光らせる所 */
  hot?: 'mid' | 'all' | 'left' | 'right';
  /** 下に書く文 */
  foot?: string;
  /** 中身の代わりに書く文字（？ など） */
  ask?: Partial<Record<'L' | 'M' | 'R', string>>;
  /** 中身の下に、かけた数を書く */
  vals?: Partial<Record<'L' | 'M' | 'R', string>>;
}
/** せまい場所にカードをならべる。多いときは、累乗を書いた1枚にまとめる */
function packed(id: string, ps: readonly number[], cx: number, cy: number, pens: Pens, op?: number): El[] {
  const ox = op === undefined ? {} : { o: op };
  if (ps.length <= 6 && ps.every((p) => p < 100)) {
    const cols = ps.length <= 3 ? 1 : 2,
      n = Math.ceil(ps.length / cols);
    return ps.flatMap((p, k) => {
      const r = Math.floor(k / cols),
        inRow = Math.min(cols, ps.length - r * cols);
      return card(`${id}${k}`, p, cx + ((k % cols) - (inRow - 1) / 2) * 28, cy + (r - (n - 1) / 2) * 28, pens(p), { r: 12, ...ox });
    });
  }
  const g = group(ps);
  return g.flatMap(([p, e], k) => {
    const y = cy + (k - (g.length - 1) / 2) * 27;
    return [boxAt(`${id}${k}`, cx - 24, y - 12, 48, 24, { pen: pens(p), fill: 0.08, w: 2, ...ox }), txt(`${id}${k}t`, at(cx, y), powMx(p, e), { size: 14, bold: true, pen: pens(p), ...ox })];
  });
}
/** 2つの数の素因数を、2つの輪に入れた図。重なりが最大公約数、ぜんぶで最小公倍数 */
export function vennFig(o: VennOpt, pens: Pens): Scene {
  const cy = 98,
    ry = 74,
    rx = 92,
    x1 = 112,
    x2 = PW - 112,
    joined = o.joined !== false;
  const oval = (cx: number): (readonly [number, number])[] => Array.from({ length: 48 }, (_, i) => at(cx + rx * Math.cos((i * Math.PI) / 24), cy + ry * Math.sin((i * Math.PI) / 24)));
  const hotL = o.hot === 'left' || o.hot === 'all',
    hotR = o.hot === 'right' || o.hot === 'all';
  const els: El[] = [
    { k: 'poly', id: 'va', p: oval(x1), pen: 'a', fill: hotL ? 0.16 : 0.05, w: hotL ? 3 : 2 },
    { k: 'poly', id: 'vb', p: oval(x2), pen: 'b', fill: hotR ? 0.16 : 0.05, w: hotR ? 3 : 2 },
    txt('na', at(62, 11), o.names[0], { size: 17, bold: true, pen: 'a' }),
    txt('nb', at(PW - 62, 11), o.names[1], { size: 17, bold: true, pen: 'b' }),
  ];
  if (o.hot === 'mid') {
    /* 重なりの形（左の輪の右がわと、右の輪の左がわ） */
    const k = Math.acos((x2 - x1) / 2 / rx),
      n = 14;
    const arc = (cx: number, from: number, to: number): (readonly [number, number])[] => Array.from({ length: n + 1 }, (_, i) => at(cx + rx * Math.cos(from + ((to - from) * i) / n), cy + ry * Math.sin(from + ((to - from) * i) / n)));
    els.push({ k: 'poly', id: 'vm', p: [...arc(x1, -k, k), ...arc(x2, Math.PI - k, Math.PI + k)], pen: 'c', fill: 0.22, w: 2.5 });
  }
  const X = { L: 66, M: PW / 2, R: PW - 66 },
    ink = (z: 'L' | 'M' | 'R', ps: readonly number[]): void => {
      if (o.ask?.[z]) els.push(txt(`q${z}`, at(X[z], cy), o.ask[z]!, { size: 22, bold: true, pen: 'e' }));
      else if (z !== 'M' || joined) els.push(...packed(`v${z}`, ps, X[z], cy, pens));
      if (o.vals?.[z]) els.push(txt(`w${z}`, at(X[z], cy + ry + 14), o.vals[z]!, { size: 15, bold: true }));
    };
  ink('L', o.L);
  ink('R', o.R);
  ink('M', o.M);
  if (!joined && o.M.length) {
    /* 重なりに入れる前：同じカードが、左の輪と右の輪に1組ずつ */
    els.push(...packed('vM', o.M, 122, cy, pens), ...packed('vN', o.M, PW - 122, cy, pens));
  } else if (o.M.length && !o.ask?.M) els.push(...packed('vN', o.M, X.M, cy, pens, 0));
  if (o.foot) els.push(txt('ft', at(PW / 2, 191), o.foot, { size: 15, bold: true, pen: 'c' }));
  return paper(els, 203, `2つの輪の図。${o.names[0]} だけに ${o.ask?.L ? '？' : o.L.join('、') || 'なし'}、重なりに ${o.ask?.M ? '？' : o.M.join('、') || 'なし'}、${o.names[1]} だけに ${o.ask?.R ? '？' : o.R.join('、') || 'なし'}`);
}

/* ---- 同じ組を k つつくる（2乗・3乗） ---- */

export type PairStage = 'cards' | 'slots' | 'fix' | 'root';
/** 素数のカードを、k 段にならべた図。どの段も同じになれば、ある数の k 乗。
 *  x（かける）は空いた所が光り、fix でカードが入る。d（わる）は、はんぱなカードが下へ出ていく */
export function pairFig(f: Fac, k: 2 | 3, op: 'x' | 'd', stage: PairStage, pens: Pens): Scene {
  const cols = f.map(([, e]) => Math.ceil(e / k));
  const sum = cols.reduce((a, b) => a + b, 0),
    gap = 8,
    wide = Math.max(...f.map(([p]) => cardW(p) + 6)),
    cw = Math.min(34, (258 - gap * (f.length - 1)) / sum),
    w = Math.max(cw, Math.min(wide, (258 - gap * (f.length - 1)) / sum)),
    r = Math.min(13, w / 2 - 1),
    h = 36,
    y0 = 22;
  const total = sum * w + gap * (f.length - 1),
    left = (270 - total) / 2 + 4;
  let x = left;
  const fixed = stage === 'fix' || stage === 'root';
  const back: El[] = [],
    els: El[] = [],
    out: { p: number; id: string }[] = [];
  const need = f.flatMap(([p, e]) => (e % k ? Array.from({ length: op === 'x' ? k - (e % k) : e % k }, () => p) : []));
  let j = 0,
    root = 1;
  for (const [i, [p, e]] of f.entries()) {
    const bad = e % k !== 0;
    back.push(boxAt(`g${i}`, x, y0 - 18, cols[i] * w, h * k, { pen: pens(p), fill: stage !== 'cards' && bad && !fixed ? 0.16 : 0.06, line: false, ...(stage === 'slots' && bad ? { hot: true } : {}) }));
    const full = e - (e % k);
    for (let t = 0; t < cols[i] * k; t++) {
      const cx = x + (Math.floor(t / k) + 0.5) * w,
        cy = y0 + (t % k) * h;
      if (t < e) {
        const extra = op === 'd' && t >= full;
        if (extra && fixed) out.push({ p, id: `c${j++}` });
        else els.push(...card(`c${j++}`, p, cx, cy, pens(p), { r, ...(extra && stage === 'slots' ? { hot: true } : {}) }));
      } else if (op === 'x') {
        if (!fixed) {
          if (stage === 'slots') back.push(boxAt(`s${i}-${t}`, cx - r, cy - r, 2 * r, 2 * r, { pen: 'e', dash: true, hot: true, w: 2 }));
          out.push({ p, id: `m${i}-${t}` });
        } else els.push(...card(`m${i}-${t}`, p, cx, cy, pens(p), { r, hot: stage === 'fix' }));
      }
    }
    root *= p ** (op === 'x' ? Math.ceil(e / k) : Math.floor(e / k));
    x += cols[i] * w + gap;
  }
  const by = y0 + k * h + 12;
  /* 下の列：わって出ていったカード。かけるカードは、見えないまま下で待っていて、fix で上へ入る（問いの前に答えを見せない） */
  const show = op === 'd' && fixed;
  if (need.length && fixed) els.push(txt('lb', at(8, by), op === 'x' ? 'かける数：' : 'わる数：', { size: 13, pen: 'e', bold: true, anchor: 'l' }));
  const row = rowX(
    out.map((c) => c.p),
    op === 'd' ? 208 : PW / 2,
    op === 'd' ? 170 : 180,
  );
  out.forEach((c, i) => els.push(...card(c.id, c.p, row.x[i], by, pens(c.p), { r: row.r, ...(show ? { hot: true } : { o: 0 }) })));
  if (fixed && need.length) els.push(txt('nd', at(op === 'x' ? 74 : 61, by), `${product(need)}`, { size: 17, bold: true, pen: 'e', anchor: 'l' }));
  if (stage === 'root')
    for (let q = 0; q < k; q++) {
      /* わくは、カードのならびの幅に合わせる（1段分がどれかを見せる） */
      back.push(boxAt(`rw${q}`, left - 7, y0 + q * h - 16, total + 14, 32, { pen: 'c', hot: true, w: 2 }));
      els.push(txt(`rt${q}`, at(left + total + 13, y0 + q * h), `${root}`, { size: 17, bold: true, pen: 'c', anchor: 'l' }));
    }
  return paper([...back, ...els], by + 16, `素数のカードを ${k} 段にならべた図。${f
    .map(([p, e]) => [p, !fixed || !(e % k) ? e : op === 'x' ? e + k - (e % k) : e - (e % k)])
    .map(([p, e]) => `${p} が${e}枚`)
    .join('、')}${stage === 'root' ? `。どの段も、かけると ${root}` : ''}`);
}
export { facMx };
