/* 箱ひげ図STEP の図。画面には依存しない。
 *
 * 考え方：**データ1つ＝カード1枚**。ばらばらのカードが小さい順にならび、まん中で2つに、さらに半分に分かれる。
 * 同じカードが数直線の上の点になり、その上に箱とひげができる。だから「箱の中に、まん中の約半分が入っている」ことが目で見える。
 * もう1つの大事な図は linkFig：上に箱ひげ図、下に人の列（どの人も同じ間かく）。
 * 箱やひげの長さはばらばらでも、下の人数は4つとも同じ、が見える。
 *
 * 図は px の紙（chart.ts の paper。幅 327、下へ y がふえる）に置く。 */
import { at, boxAt, paper, PW } from '../../figure/chart.ts';
import { niceStep } from '../../figure/numline.ts';
import { poly, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { mWidth, mx } from '../../math/m.ts';
import { cut, fiveAlt, NAME5, one, PEN5, T, V, X, type Data, type Five } from './stat.ts';

export const em = (s: string): number => mWidth(mx(s));
/** ことばを、図の中の文字にする */
export const wd = (s: string): string => `"${s}"`;
const r1 = (v: number): number => Math.round(v * 1e6) / 1e6;

/* ---- カード ---- */

/** 四角にも丸にもなれるように、いつも12の点で書く（点の数が同じなら、形がなめらかに変わる） */
function rectP(x: number, y: number, w: number, h: number): P2[] {
  const q = (a: number, b: number): P2 => at(x + (w * a) / 3, y + (h * b) / 3);
  return [q(0, 0), q(1, 0), q(2, 0), q(3, 0), q(3, 1), q(3, 2), q(3, 3), q(2, 3), q(1, 3), q(0, 3), q(0, 2), q(0, 1)];
}
const roundP = (cx: number, cy: number, r: number): P2[] =>
  Array.from({ length: 12 }, (_, k) => {
    const a = ((135 - 30 * k) * Math.PI) / 180;
    return at(cx + r * Math.cos(a), cy - r * Math.sin(a));
  });

export interface Look {
  pen?: Pen;
  o?: number;
  hot?: boolean;
}
type Slot = readonly [x: number, y: number, w: number, h: number];

/** 0 打った順、1 小さい順、2 前半と後半に分けた、3 4つに分けた */
export type Stage = 0 | 1 | 2 | 3;
export interface CardsOpt {
  /** 部品の id の前につける文字（2つのデータをならべるとき） */
  pre?: string;
  y?: number;
  /** r は 1 から数えた順番（stage 0 では、打った順） */
  look?: (r: number) => Look;
  /** カードの文字（打った順の番号から）。省くと値 */
  label?: (i: number) => string;
  /** 前半・後半の名前と個数を書かない */
  noName?: boolean;
}
/** データのカードをならべる。個数が多いと、1段 → 前半と後半の2段 → 4つの組の4段 と、ならべ方を変える */
export function cards(D: Data, stage: Stage, o: CardsOpt = {}): { els: El[]; h: number } {
  const { n, cut: c } = D,
    h = c.h,
    pre = o.pre ?? '',
    y0 = o.y ?? 0,
    label = o.label ?? ((i: number) => T(D.v[i])),
    look = o.look ?? ((): Look => ({})),
    w = Math.max(1, ...D.v.map((_, i) => em(label(i)))),
    M = 36,
    up = 12;
  const wOne = Math.min(30, (PW - 52 - 3 * (n - 1)) / n),
    wTwo = Math.min(30, (PW - M - 26 - 3 * (n - h - 1)) / (n - h)),
    cols4 = Math.floor(h / 2) + 1,
    wFour = Math.min(34, (PW - M - 14 - 3 * (cols4 - 1)) / cols4);
  const mode = n <= 15 && (wOne - 3) / w >= 10 ? 1 : n <= 28 && (wTwo - 3) / w >= 10 ? 2 : 4;
  const cw = mode === 1 ? wOne : mode === 2 ? wTwo : wFour,
    ch = mode === 1 ? 27 : mode === 2 ? 23 : 20,
    size = Math.min(15.5, (cw - 3) / w, ch * 0.72);
  const S: Slot[] = [];
  let bottom = 0;
  const els: El[] = [];
  const g = 3;
  if (mode === 1) {
    let x = 0;
    for (let r = 1; r <= n; r++) {
      let k = r === 1 ? 0 : g;
      if (stage >= 2 && r > 1) k += c.odd ? (r === h + 1 || r === h + 2 ? 9 : 0) : r === h + 1 ? 14 : 0;
      if (stage >= 3)
        for (const p of [c.pos[1], c.pos[3]]) {
          if (one(p) ? r === p.a || r === p.a + 1 : r === p.b) k += r === 1 ? 0 : one(p) ? 5 : 9;
        }
      x += k;
      S.push([x, y0 + up, cw, ch]);
      x += cw;
    }
    const dx = (PW - x) / 2;
    S.forEach((s, i) => (S[i] = [s[0] + dx, s[1], s[2], s[3]]));
    bottom = y0 + up + ch;
    if (stage >= 2 && !o.noName) {
      const y = bottom + 7;
      ([
        ['L', 1, h, '前半', 'b'],
        ['R', n - h + 1, n, '後半', 'd'],
      ] as const).forEach(([k, a, b, t, pen]) => {
        const x0 = S[a - 1][0],
          x1 = S[b - 1][0] + cw;
        els.push(seg(`${pre}br${k}`, at(x0, y), at(x1, y), { pen, w: 1.6 }), txt(`${pre}bn${k}`, at((x0 + x1) / 2, y + 11), `${wd(t)}${h}${wd('個')}`, { size: 12.5, pen }));
      });
    }
    bottom += o.noName ? 0 : 24;
  } else {
    /* 段ごとの順番の数。stage が進んでも、カードがあまり動かないようにする */
    const cols = mode === 2 ? n - h : cols4,
      dy = up + ch + 2;
    const rows: number[][] = [];
    const rng = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    if (stage === 0) for (let a = 1; a <= n; a += cols) rows.push(rng(a, Math.min(n, a + cols - 1)));
    else if (mode === 2) {
      if (c.odd && stage >= 2) rows.push(rng(1, h), [h + 1], rng(h + 2, n));
      else rows.push(rng(1, n - h), rng(n - h + 1, n));
    } else {
      const q = Math.floor(h / 2) + (h % 2);
      rows.push(rng(1, q), rng(q + 1, n - h), rng(n - h + 1, n - h + q), rng(n - h + q + 1, n));
    }
    const gapAt = (i: number): number => {
      if (stage < 2 || i === 0) return 0;
      if (mode === 2) return c.odd ? 0 : 8;
      return i === 2 ? 8 : stage >= 3 ? 4 : 0;
    };
    let y = y0;
    rows.forEach((row, i) => {
      y += gapAt(i);
      const mid = mode === 2 && c.odd && stage >= 2 && i === 1;
      let x = mid ? M + (cols * (cw + g)) / 2 - cw / 2 : M;
      row.forEach((r) => {
        if (!mid && mode === 2 && stage >= 3) {
          for (const p of [c.pos[1], c.pos[3]]) if (one(p) ? r === p.a || r === p.a + 1 : r === p.b) x += one(p) ? 5 : 9;
        }
        if (mode === 4 && c.odd && stage >= 2 && r === h + 1) x += 9;
        S[r - 1] = [x, y + up, cw, ch];
        x += cw + g;
      });
      y += dy;
    });
    bottom = y0 + (mode === 2 ? (c.odd ? 3 : 2) * dy + 8 : 4 * dy + 16);
    if (stage >= 2 && !o.noName) {
      const mid = (a: number, b: number): number => (S[a - 1][1] + S[b - 1][1] + ch) / 2;
      els.push(txt(`${pre}bnL`, at(0, mid(1, h) - 7), wd('前半'), { size: 12.5, pen: 'b', anchor: 'l' }), txt(`${pre}bcL`, at(0, mid(1, h) + 8), `${h}${wd('個')}`, { size: 12.5, pen: 'b', anchor: 'l' }));
      els.push(txt(`${pre}bnR`, at(0, mid(n - h + 1, n) - 7), wd('後半'), { size: 12.5, pen: 'd', anchor: 'l' }), txt(`${pre}bcR`, at(0, mid(n - h + 1, n) + 8), `${h}${wd('個')}`, { size: 12.5, pen: 'd', anchor: 'l' }));
    }
  }
  for (let r = 1; r <= n; r++) {
    const i = stage === 0 ? r - 1 : D.ord[r - 1],
      [x, y, cw2, ch2] = S[r - 1],
      k = look(r),
      fade = k.o !== undefined && k.o < 1 ? { o: k.o } : {};
    els.push(poly(`${pre}d${i}`, rectP(x, y, cw2, ch2), { pen: k.pen ?? 'a', fill: k.pen ? 0.32 : 0.12, w: k.pen ? 2 : 1.3, enter: 'fade', ...fade, ...(k.hot ? { hot: true } : {}) }));
    els.push(txt(`${pre}n${i}`, at(x + cw2 / 2, y + ch2 / 2), label(i), { size, ...(k.pen ? { bold: true, pen: k.pen } : {}), ...fade }));
    if (stage >= 1) els.push(txt(`${pre}r${r}`, at(x + cw2 / 2, y - 6), String(r), { size: Math.min(10.5, cw2 * 0.52), pen: 'g', enter: 'none', ...fade }));
  }
  return { els, h: bottom };
}

/* ---- 5つの値の表 ---- */

const CW5 = [52, 84, 55, 84, 52];
export const cx5 = (k: number): number => CW5.slice(0, k).reduce((a, b) => a + b, 0) + CW5[k] / 2;
/** 5つの値を書きこむ表。まだ求めていない所は「？」。spans で、範囲・四分位範囲の矢印を下につける */
export function strip(f: Five, got: readonly number[], y: number, o: { spans?: readonly ('range' | 'iqr')[]; done?: boolean; hot?: number } = {}): { els: El[]; h: number } {
  const els: El[] = [];
  let x = 0;
  CW5.forEach((w, k) => {
    const has = got.includes(k);
    els.push(boxAt(`sb${k}`, x, y, w, 42, { pen: PEN5[k], fill: has ? 0.16 : 0.03, w: 1.3, ...(o.hot === k ? { hot: true } : {}) }));
    els.push(txt(`sh${k}`, at(x + w / 2, y + 11), wd(NAME5[k]), { size: 12, pen: PEN5[k], enter: 'none' }));
    els.push(has ? txt(`sv${k}`, at(x + w / 2, y + 29), T(f[k]), { size: Math.min(17, (w - 6) / Math.max(1, em(T(f[k])))), bold: true, pen: PEN5[k] }) : txt(`sq${k}`, at(x + w / 2, y + 29), wd('？'), { size: 14, pen: 'g', enter: 'none' }));
    x += w;
  });
  let yy = y + 42;
  (o.spans ?? []).forEach((s) => {
    const [a, b] = s === 'range' ? [0, 4] : [1, 3];
    yy += 14;
    els.push(seg(`sp${s}`, at(cx5(a), yy), at(cx5(b), yy), { pen: 'a', w: 2, ends: '<>' }), txt(`st${s}`, at(PW / 2, yy), wd(s === 'range' ? '範囲' : '四分位範囲'), { size: 12.5, pen: 'a', box: true, bold: true }));
  });
  return { els, h: yy + (o.spans?.length ? 8 : 0) };
}

/* ---- 目もり ---- */

export interface Axis {
  els: El[];
  x(v: number): number;
  st: number;
}
export interface RulerOpt {
  L?: number;
  R?: number;
  /** 方眼の線を、ここまでのばす（px） */
  to?: number;
  /** 小さい目もり */
  minor?: number;
  /** 目もりの数字の、きざみの数の目安 */
  k?: number;
  id?: string;
}
/** 目もりの範囲 */
export function span(vs: readonly number[], k: number = 7): { a: number; b: number; st: number } {
  const lo = Math.min(...vs),
    hi = Math.max(...vs),
    st = niceStep(hi - lo || 1, k);
  return { a: r1(Math.floor(lo / st + 1e-9) * st), b: r1(Math.ceil(hi / st - 1e-9) * st), st };
}
export function ruler(vs: readonly number[], y: number, o: RulerOpt = {}): Axis {
  const { a, b, st } = span(vs, o.k ?? 7),
    L = o.L ?? 18,
    R = o.R ?? 18,
    id = o.id ?? 'ax',
    x = (v: number): number => L + ((v - a) / (b - a || 1)) * (PW - L - R);
  const els: El[] = [];
  if (o.minor) for (let i = 1; a + i * o.minor < b - 1e-9; i++) els.push(seg(`${id}m${i}`, at(x(a + i * o.minor), y), at(x(a + i * o.minor), y + 5), { pen: 'g', w: 1, enter: 'none' }));
  for (let i = 0; a + i * st <= b + 1e-9; i++) {
    const v = r1(a + i * st);
    if (o.to !== undefined) els.push(seg(`${id}g${i}`, at(x(v), o.to), at(x(v), y), { pen: 'g', w: 0.8, o: 0.4, enter: 'none' }));
    els.push(seg(`${id}k${i}`, at(x(v), y - 3), at(x(v), y + 7), { pen: 'g', w: 1.4, enter: 'none' }), txt(`${id}n${i}`, at(x(v), y + 16), T(v), { size: 11.5, pen: 'g', enter: 'none' }));
  }
  els.push(seg(`${id}`, at(L - 8, y), at(PW - R + 8, y), { w: 1.8, enter: 'none' }));
  return { els, x, st };
}

/* ---- 箱ひげ図 ---- */

export type Part = 'ends' | 'whisk' | 'box' | 'med';
export interface BoxOpt {
  pen?: Pen;
  o?: number;
  parts?: readonly Part[];
  hot?: Part;
  /** たて向き */
  tate?: boolean;
  medPen?: Pen;
}
/** 箱ひげ図1つ。X は値 → px、c は箱のまん中（px）、H は箱の太さの半分 */
export function bx(id: string, f: Five, x: (v: number) => number, c: number, H: number, o: BoxOpt = {}): El[] {
  const pen = o.pen ?? 'a',
    parts = o.parts ?? ['ends', 'whisk', 'box', 'med'],
    p = (k: number, off: number): P2 => (o.tate ? at(c + off, x(V(f[k]))) : at(x(V(f[k])), c + off)),
    base = { ...(o.o !== undefined && o.o < 1 ? { o: o.o } : {}) },
    hot = (k: Part): { hot?: true } => (o.hot === k ? { hot: true } : {});
  const els: El[] = [];
  if (parts.includes('box')) els.push(poly(`${id}-box`, [p(1, -H), p(3, -H), p(3, H), p(1, H)], { pen, fill: 0.2, w: 2.2, enter: 'fade', ...base, ...hot('box') }));
  if (parts.includes('whisk')) els.push(seg(`${id}-w0`, p(1, 0), p(0, 0), { pen, w: 2.2, ...base, ...hot('whisk') }), seg(`${id}-w1`, p(3, 0), p(4, 0), { pen, w: 2.2, ...base, ...hot('whisk') }));
  if (parts.includes('ends')) els.push(seg(`${id}-e0`, p(0, -H * 0.6), p(0, H * 0.6), { pen, w: 2.2, ...base, ...hot('ends') }), seg(`${id}-e1`, p(4, -H * 0.6), p(4, H * 0.6), { pen, w: 2.2, ...base, ...hot('ends') }));
  if (parts.includes('med')) els.push(seg(`${id}-m`, p(2, -H), p(2, H), { pen: o.medPen ?? 'e', w: 3.2, ...base, ...hot('med') }));
  return els;
}
/** 近い所にある文字を、順をかえずに少しずつはなす */
export function spread(xs: readonly number[], ws: readonly number[], lo: number = 0, hi: number = PW): number[] {
  const p = [...xs];
  for (let t = 0; t < 60; t++) {
    for (let i = 0; i + 1 < p.length; i++) {
      const need = (ws[i] + ws[i + 1]) / 2 + 5,
        d = need - (p[i + 1] - p[i]);
      if (d > 0.01) {
        p[i] -= d / 2;
        p[i + 1] += d / 2;
      }
    }
    p[0] = Math.max(p[0], lo + ws[0] / 2);
    const e = p.length - 1;
    p[e] = Math.min(p[e], hi - ws[e] / 2);
  }
  return p;
}
/** 5つの値の数字（色つき）を、箱ひげ図の上にならべる。y は文字のまん中、to は線をのばす先 */
export function nums5(id: string, f: Five, x: (v: number) => number, y: number, to: number, show: readonly number[] = [0, 1, 2, 3, 4], o: { size?: number; pen?: Pen; lo?: number } = {}): El[] {
  const size = o.size ?? 14,
    ks = [0, 1, 2, 3, 4].filter((k) => show.includes(k)),
    xs = ks.map((k) => x(V(f[k]))),
    ps = spread(xs, ks.map((k) => em(T(f[k])) * size), o.lo ?? 0);
  return ks.flatMap((k, i) => [
    seg(`${id}l${k}`, at(ps[i], y + size * 0.55), at(xs[i], to), { pen: o.pen ?? PEN5[k], w: 1.1, o: 0.55, enter: 'fade' }),
    txt(`${id}t${k}`, at(ps[i], y), T(f[k]), { size, bold: true, pen: o.pen ?? PEN5[k] }),
  ]);
}

/** 数直線の上に、データの点を積む（カードと同じ id。カードが、点になって落ちる） */
export function dots(D: Data, x: (v: number) => number, y: number, room: number, look: (r: number) => Look = () => ({}), pre: string = ''): El[] {
  const count = new Map<number, number>();
  D.s.forEach((q) => count.set(V(q), (count.get(V(q)) ?? 0) + 1));
  const ks = [...count.keys()].sort((a, b) => a - b);
  let gap = 11;
  ks.forEach((v, i) => i && (gap = Math.min(gap, x(v) - x(ks[i - 1]))));
  const r = Math.max(2, Math.min(5, Math.max(2.6, gap / 2 - 0.3), room / (2.2 * Math.max(...count.values()))));
  const seen = new Map<number, number>();
  return D.s.map((q, i) => {
    const k = seen.get(V(q)) ?? 0,
      L = look(i + 1);
    seen.set(V(q), k + 1);
    return poly(`${pre}d${D.ord[i]}`, roundP(x(V(q)), y - r - 2 - k * 2.2 * r, r), { pen: L.pen ?? 'a', fill: L.pen ? 0.75 : 0.45, w: 1.2, enter: 'fade', ...(L.o !== undefined ? { o: L.o } : {}), ...(L.hot ? { hot: true } : {}) });
  });
}

export interface PlotOpt {
  parts?: readonly Part[];
  hot?: Part;
  /** 数を見せる所（0 最小値 〜 4 最大値） */
  show?: readonly number[];
  /** データの点もかく */
  D?: Data;
  look?: (r: number) => Look;
  spans?: readonly ('range' | 'iqr')[];
  /** 矢印の上に書く数 */
  spanV?: Partial<Record<'range' | 'iqr', string>>;
  minor?: number;
  alt: string;
  /** 目もりの範囲を決める値（省くと5つの値） */
  over?: readonly number[];
}
/** 箱ひげ図1つと数直線（点・範囲の矢印もつけられる） */
export function plot(f: Five, o: PlotOpt): Scene {
  const c = 46,
    H = 17,
    room = o.D ? 66 : 0,
    yS = c + H,
    down = o.spans ? o.spans.length * 21 + 4 : 0,
    y = yS + 14 + room + down;
  const A = ruler(o.over ?? f.map(V), y, { minor: o.minor });
  const els: El[] = [...A.els];
  if (o.D) els.push(...dots(o.D, A.x, y - 3, room, o.look));
  els.push(...bx('q', f, A.x, c, H, { parts: o.parts, hot: o.hot }));
  els.push(...nums5('v', f, A.x, 10, c - H, o.show ?? []));
  (o.spans ?? []).forEach((s, i) => {
    const [a, b] = s === 'range' ? [0, 4] : [1, 3],
      yy = yS + 16 + i * 21,
      x0 = A.x(V(f[a])),
      x1 = A.x(V(f[b])),
      v = o.spanV?.[s],
      t = `${wd(s === 'range' ? '範囲' : '四分位範囲')}${v ? ` ${v}` : ''}`,
      w = em(t) * 12.5 + 8;
    els.push(seg(`sg${s}0`, at(x0, c), at(x0, yy + 4), { pen: 'a', w: 1, dash: true, o: 0.7 }), seg(`sg${s}1`, at(x1, c), at(x1, yy + 4), { pen: 'a', w: 1, dash: true, o: 0.7 }));
    els.push(seg(`sp${s}`, at(x0, yy), at(x1, yy), { pen: 'a', w: 2, ends: '<>' }));
    /* 矢印が短いときは、文字を横に出す */
    const inside = x1 - x0 > w + 16,
      right = x1 + 6 + w < PW;
    els.push(txt(`st${s}`, at(inside ? (x0 + x1) / 2 : right ? x1 + 6 : x0 - 6, yy), t, { size: 12.5, bold: true, pen: 'a', box: inside, anchor: inside ? 'c' : right ? 'l' : 'r' }));
  });
  return paper(els, y + 24, o.alt);
}

/* ---- 人の列（どの人も同じ間かく） ---- */

export interface LineOpt {
  y: number;
  stage?: Stage;
  look?: (r: number) => Look;
  L?: number;
  R?: number;
  c?: string;
  /** 組の人数を下に書く */
  counts?: boolean;
  /** 組の下に書く文字を、自分で決める（4つ） */
  texts?: readonly (string | null)[];
  pens?: readonly (Pen | undefined)[];
}
/** n 人を小さい順に1列にならべる。44人をこえたら、点のかわりに帯でかく */
export function people(n: number, o: LineOpt): { els: El[]; x(r: number): number } {
  const c = cut(n),
    L = o.L ?? 8,
    R = o.R ?? 8,
    st = o.stage ?? 1,
    g2 = st >= 2 ? 12 : 0,
    g3 = st >= 3 ? 9 : 0,
    total = g2 + g3 * 2,
    d = (PW - L - R - total) / n;
  /* 切れ目は、はさむ2人の間（1人が切れ目のときは、その人の両わきに半分ずつ） */
  const jump = (p: { a: number; b: number }, g: number, r: number): number => (one(p) ? (r > p.a ? g : r === p.a ? g / 2 : 0) : r >= p.b ? g : 0);
  const x = (r: number): number => L + (r - 0.5) * d + jump(c.pos[2], g2, r) + jump(c.pos[1], g3, r) + jump(c.pos[3], g3, r);
  const els: El[] = [];
  const parts: [number, number][] =
    st >= 3
      ? [
          [1, one(c.pos[1]) ? c.pos[1].a - 1 : c.pos[1].a],
          [c.pos[1].a + 1, one(c.pos[2]) ? c.pos[2].a - 1 : c.pos[2].a],
          [c.pos[2].a + 1, one(c.pos[3]) ? c.pos[3].a - 1 : c.pos[3].a],
          [c.pos[3].a + 1, n],
        ]
      : st === 2
        ? [
            [1, c.h],
            [n - c.h + 1, n],
          ]
        : [[1, n]];
  const r0 = Math.min(5.2, d / 2 - 0.4);
  if (n <= 44)
    for (let r = 1; r <= n; r++) {
      const k = o.look?.(r) ?? {};
      els.push(poly(`p${r}`, roundP(x(r), o.y, r0), { pen: k.pen ?? 'a', fill: k.pen ? 0.75 : 0.35, w: 1.2, enter: 'fade', ...(k.o !== undefined ? { o: k.o } : {}), ...(k.hot ? { hot: true } : {}) }));
    }
  else {
    parts.forEach(([a, b], i) => {
      const k = o.look?.(Math.round((a + b) / 2)) ?? {};
      els.push(boxAt(`pt${st}-${i}`, x(a) - d / 2, o.y - 8, x(b) - x(a) + d, 16, { pen: k.pen ?? 'a', fill: k.pen ? 0.45 : 0.2, w: 1.5, ...(k.o !== undefined ? { o: k.o } : {}) }));
    });
    for (const j of [1, 2, 3]) {
      const p = c.pos[j];
      if (!one(p) || (j !== 2 && st < 3) || st < 2) continue;
      els.push(boxAt(`pm${j}`, x(p.a) - 2, o.y - 9, 4, 18, { pen: PEN5[j], fill: 0.8, w: 1 }));
    }
  }
  if (o.counts || o.texts)
    parts.forEach(([a, b], i) => {
      const t = o.texts ? o.texts[i] : `${b - a + 1}${wd(o.c ?? '個')}`;
      const x0 = x(a) - d / 2 + 1,
        x1 = x(b) + d / 2 - 1,
        pen = o.pens?.[i] ?? 'a';
      if (b < a || t === null || t === undefined) return;
      els.push(seg(`pb${st}-${i}`, at(x0, o.y + 13), at(x1, o.y + 13), { pen, w: 1.6 }), txt(`pc${st}-${i}`, at((x0 + x1) / 2, o.y + 24), t, { size: 12.5, pen, bold: !!o.pens?.[i] }));
    });
  return { els, x };
}
/** n 個を小さい順にならべて、四分位数が何番目かを見る図 */
export function posFig(n: number, stage: Stage, mark: readonly number[], alt: string, c: string = '個'): Scene {
  const C = cut(n),
    y = 50;
  const look = (r: number): Look => {
    const k = mark.find((j) => r === C.pos[j].a || r === C.pos[j].b);
    return k ? { pen: PEN5[k], hot: k === mark[mark.length - 1] } : {};
  };
  const q = people(n, { y, stage, look: n <= 44 ? look : undefined, counts: true, c });
  const size = 12.5,
    ts = mark.map((k) => (one(C.pos[k]) ? `${C.pos[k].a}${wd('番目')}` : `${C.pos[k].a}${wd('と')}${C.pos[k].b}${wd('番目')}`)),
    ks = [...mark.keys()].sort((a, b) => mark[a] - mark[b]),
    xs = ks.map((i) => (q.x(C.pos[mark[i]].a) + q.x(C.pos[mark[i]].b)) / 2),
    ps = spread(xs, ks.map((i) => Math.max(em(ts[i]), em(wd(NAME5[mark[i]]))) * size));
  const els: El[] = [...q.els];
  ks.forEach((i, j) => {
    const k = mark[i];
    els.push(txt(`mn${k}`, at(ps[j], 6), wd(NAME5[k]), { size, pen: PEN5[k] }), txt(`mk${k}`, at(ps[j], 21), ts[i], { size, bold: true, pen: PEN5[k] }), seg(`ml${k}`, at(ps[j], 29), at(xs[j], y - 8), { pen: PEN5[k], w: 1.4, o: 0.7 }));
  });
  return paper(els, y + 34, alt);
}

/* ---- 箱ひげ図と、人の列をつなぐ図 ---- */

export interface LinkOpt {
  n: number;
  c: string;
  /** 数を見せる所 */
  show?: readonly number[];
  /** 色をつける部分（0〜3：左のひげ・箱の左・箱の右・右のひげ） */
  on?: readonly number[];
  onPen?: Pen;
  /** 人の色（on のかわりに、1人ずつ決める） */
  look?: (r: number) => Look;
  /** 下の文字：割合・人数・なし */
  below?: 'pct' | 'count' | 'none';
  /** 下の文字を、自分で決める（4つ） */
  texts?: readonly (string | null)[];
  /** 箱と人の列をつなぐ線 */
  link?: boolean;
  /** 縦の点線（その値） */
  cutAt?: { v: number; t: string; pen?: Pen };
  /** いちばん下の、1行の文字 */
  foot?: string;
  footPen?: Pen;
  alt: string;
}
/** 上に箱ひげ図、下に人の列。箱やひげの長さはちがっても、下の人数は同じ */
export function linkFig(f: Five, o: LinkOpt): Scene {
  const c = 50,
    H = 14,
    y = 112,
    { a, b } = span(f.map(V).concat(o.cutAt ? [o.cutAt.v] : [])),
    x = (v: number): number => 12 + ((v - a) / (b - a || 1)) * (PW - 24),
    C = cut(o.n),
    pen = o.onPen ?? 'c';
  const els: El[] = [];
  (o.on ?? []).forEach((k) => els.push(boxAt(`on${k}`, x(V(f[k])), c - H - 4, x(V(f[k + 1])) - x(V(f[k])), H * 2 + 8, { pen, fill: 0.3, line: false })));
  els.push(...bx('q', f, x, c, H), ...nums5('v', f, x, 9, c - H, o.show ?? [0, 1, 2, 3, 4], { size: 13.5 }));
  const part = (r: number): number => {
    for (let k = 0; k < 4; k++) if (r < C.pos[k + 1].a || (r === C.pos[k + 1].a && !one(C.pos[k + 1]))) return k;
    return 3;
  };
  const look =
    o.look ??
    ((r: number): Look => {
      if (!o.on) return {};
      const at1 = [1, 2, 3].find((k) => one(C.pos[k]) && C.pos[k].a === r);
      const on = at1 ? o.on.includes(at1 - 1) && o.on.includes(at1) : o.on.includes(part(r));
      return on ? { pen } : { o: 0.35 };
    });
  const pct = [0, 1, 2, 3].map(() => `${wd('約')}25%`.replace('%', "'%'"));
  const q = people(o.n, { y, stage: 3, look, c: o.c, counts: o.below === 'count', ...(o.texts ? { texts: o.texts } : o.below === 'none' || o.below === 'count' ? {} : { texts: pct }), pens: [0, 1, 2, 3].map((k) => (o.on?.includes(k) ? pen : undefined)) });
  els.push(...q.els);
  if (o.link !== false)
    [0, 1, 2, 3, 4].forEach((k) => {
      const p = C.pos[k],
        xx = k === 0 ? q.x(1) : k === 4 ? q.x(o.n) : (q.x(p.a) + q.x(p.b)) / 2;
      els.push(seg(`lk${k}`, at(x(V(f[k])), c + H + 2), at(xx, y - 9), { pen: PEN5[k], w: 1.5, dash: true, o: 0.8 }));
    });
  if (o.cutAt) els.push(seg('ct', at(x(o.cutAt.v), 20), at(x(o.cutAt.v), c + H + 10), { pen: o.cutAt.pen ?? 'k', w: 2, dash: true }));
  if (o.foot) els.push(txt('foot', at(PW / 2, y + 44), o.foot, { size: 13.5, bold: true, pen: o.footPen ?? pen }));
  return paper(els, y + (o.foot ? 54 : 34), o.alt);
}

/* ---- いくつかの箱ひげ図をならべる（横向き） ---- */

export interface Row {
  id: string;
  name: string;
  f: Five;
  pen: Pen;
  o?: number;
  /** 数を見せる所 */
  show?: readonly number[];
  span?: 'range' | 'iqr';
  spanV?: string;
  hot?: Part;
  /** 名前の下に出す印（× など） */
  mark?: string;
  markPen?: Pen;
}
export function rows(list: readonly Row[], alt: string, o: { over?: readonly number[]; spans?: boolean; guide?: { v: number; pen: Pen } } = {}): Scene {
  const dy = 58,
    H = 12,
    L = 58;
  const y = list.length * dy + 6;
  const A = ruler(o.over ?? list.flatMap((r) => r.f.map(V)), y, { L, R: 14, to: 14, k: 6 });
  const els: El[] = [...A.els];
  list.forEach((r, i) => {
    const c = 30 + i * dy;
    els.push(...bx(r.id, r.f, A.x, c, H, { pen: r.pen, o: r.o, hot: r.hot }));
    els.push(txt(`${r.id}-name`, at(2, c), wd(r.name), { size: 14, bold: true, pen: r.pen, anchor: 'l', ...(r.o !== undefined ? { o: r.o } : {}) }));
    if (r.mark) els.push(txt(`${r.id}-mark`, at(18, c + 17), wd(r.mark), { size: 13, bold: true, pen: r.markPen ?? 'e' }));
    if (r.show) els.push(...nums5(`${r.id}-v`, r.f, A.x, c - H - 11, c - H + 1, r.show, { size: 13, lo: L - 12 }));
    if (r.span) {
      const [p, q] = r.span === 'range' ? [0, 4] : [1, 3],
        x0 = A.x(V(r.f[p])),
        x1 = A.x(V(r.f[q])),
        t = r.spanV ?? '';
      els.push(seg(`${r.id}-sp`, at(x0, c + H + 8), at(x1, c + H + 8), { pen: r.pen, w: 2, ends: '<>' }));
      if (t) {
        const w = em(t) * 13 + 8,
          inside = x1 - x0 > w + 14,
          right = x1 + 6 + w < PW;
        els.push(txt(`${r.id}-st`, at(inside ? (x0 + x1) / 2 : right ? x1 + 6 : x0 - 6, c + H + 8), t, { size: 13, bold: true, pen: r.pen, box: true, anchor: inside ? 'c' : right ? 'l' : 'r' }));
      }
    }
  });
  if (o.guide) els.push(seg('gd', at(A.x(o.guide.v), 10), at(A.x(o.guide.v), y), { pen: o.guide.pen, w: 1.8, dash: true }));
  return paper(els, y + 24, alt);
}

/* ---- たて向き ---- */

export interface Col {
  id: string;
  name: string;
  f: Five;
  pen?: Pen;
  o?: number;
  hot?: Part;
  show?: readonly number[];
  /** 名前の下に書く数 */
  note?: string;
  notePen?: Pen;
}
/** たて向きの箱ひげ図をならべる。月ごとの変化などに使う */
export function columns(list: readonly Col[], alt: string, o: { minor?: number; noted?: boolean; join?: number; guides?: readonly { v: number; pen: Pen; t?: string; o?: number }[]; k?: number } = {}): Scene {
  const top = 12,
    bot = 178,
    L = 40;
  const { a, b, st } = span(list.flatMap((c) => c.f.map(V)), o.k ?? 6),
    y = (v: number): number => bot - ((v - a) / (b - a || 1)) * (bot - top);
  const els: El[] = [];
  if (o.minor) for (let i = 1; a + i * o.minor < b - 1e-9; i++) els.push(seg(`axm${i}`, at(L - 4, y(a + i * o.minor)), at(L, y(a + i * o.minor)), { pen: 'g', w: 1, enter: 'none' }));
  for (let i = 0; a + i * st <= b + 1e-9; i++) {
    const v = r1(a + i * st);
    els.push(seg(`axg${i}`, at(L, y(v)), at(PW, y(v)), { pen: 'g', w: 0.8, o: 0.4, enter: 'none' }), seg(`axk${i}`, at(L - 7, y(v)), at(L, y(v)), { pen: 'g', w: 1.4, enter: 'none' }), txt(`axn${i}`, at(L - 10, y(v)), T(v), { size: 11.5, pen: 'g', anchor: 'r', enter: 'none' }));
  }
  els.push(seg('ax', at(L, top - 8), at(L, bot + 4), { w: 1.8, enter: 'none' }));
  /* 目もりへの線と数字。値が近いときは、数字だけ上下にずらして、短い線でつなぐ */
  const G = [...(o.guides ?? [])].sort((p, q) => q.v - p.v),
    gy = G.length ? spread(G.map((g) => y(g.v)), G.map(() => 11), 0, bot + 12) : [];
  const gw = Math.max(0, ...G.map((g) => em(g.t ?? '') * 14));
  G.forEach((g, i) => {
    const x1 = PW - gw - 16,
      d = { pen: g.pen, w: 1.6, dash: true, ...(g.o !== undefined && g.o < 1 ? { o: g.o } : {}) };
    els.push(seg(`gd${g.pen}${r1(g.v)}`, at(L, y(g.v)), at(x1, y(g.v)), d), seg(`ge${g.pen}${r1(g.v)}`, at(x1, y(g.v)), at(x1 + 12, gy[i]), { ...d, dash: false }));
    if (g.t) els.push(txt(`gt${g.pen}${r1(g.v)}`, at(PW - 2, gy[i]), g.t, { size: 14, bold: true, pen: g.pen, anchor: 'r' }));
  });
  const W = (PW - L) / list.length,
    cx = (i: number): number => L + W * (i + 0.5);
  list.forEach((c, i) => {
    const dim = c.o !== undefined ? { o: c.o } : {};
    els.push(...bx(c.id, c.f, y, cx(i), list.length === 1 ? 24 : 18, { pen: c.pen ?? 'a', tate: true, o: c.o, hot: c.hot }));
    if (c.name) els.push(txt(`${c.id}-name`, at(cx(i), bot + 18), wd(c.name), { size: 14, bold: true, pen: c.pen ?? 'a', ...dim }));
    if (c.note) els.push(txt(`${c.id}-note`, at(cx(i), bot + 36), c.note, { size: 13, bold: true, pen: c.notePen ?? c.pen ?? 'a' }));
    const sk = [...(c.show ?? [])].sort((p, q) => q - p),
      sy = sk.length ? spread(sk.map((k) => y(V(c.f[k]))), sk.map(() => 11), 0, bot + 8) : [];
    /* 月から月へ線をひくときは、線が通らないがわに数字を置く */
    const nx = o.join === undefined ? undefined : list[i + 1],
      off = nx ? (V(nx.f[o.join!]) > V(c.f[o.join!]) ? 12 : -12) : 0;
    sk.forEach((k, h) => els.push(txt(`${c.id}-v${k}`, at(cx(i) + 23, sy[h] + off), T(c.f[k]), { size: 13, bold: true, pen: PEN5[k], anchor: 'l' })));
  });
  if (o.join !== undefined)
    for (let i = 0; i + 1 < list.length; i++) els.push(seg(`jn${i}`, at(cx(i) + 18, y(V(list[i].f[o.join]))), at(cx(i + 1) - 18, y(V(list[i + 1].f[o.join]))), { pen: PEN5[o.join], w: 2.2, dash: true }));
  return paper(els, bot + (o.noted ? 46 : 28), alt);
}

/* ---- ヒストグラム ---- */

export interface BarOpt {
  id?: string;
  x0: number;
  x1: number;
  top: number;
  base: number;
  nums?: boolean;
  pick?: Readonly<Record<number, Pen>>;
  hot?: number;
  edges?: boolean;
  /** 累積度数を下に書く（何本目まで） */
  cum?: number;
  max?: number;
  pen?: Pen;
}
/** ヒストグラム。x(v) で、同じ目もりの箱ひげ図を重ねられる */
export function bars(freq: readonly number[], from: number, step: number, o: BarOpt): { els: El[]; x(v: number): number } {
  const id = o.id ?? 'h',
    n = freq.length,
    W = (o.x1 - o.x0) / n,
    x = (v: number): number => o.x0 + ((v - from) / step) * W,
    max = o.max ?? Math.max(...freq, 1),
    y = (f: number): number => o.base - (f / max) * (o.base - o.top);
  const els: El[] = [];
  freq.forEach((f, i) => {
    const a = o.x0 + i * W,
      p = o.pick?.[i];
    els.push(poly(`${id}b${i}`, [at(a, o.base), at(a, y(f)), at(a + W, y(f)), at(a + W, o.base)], { pen: p ?? o.pen ?? 'a', fill: p ? 0.42 : 0.18, w: 1.5, enter: 'fade', ...(o.hot === i ? { hot: true } : {}) }));
    if (o.nums) els.push(txt(`${id}n${i}`, at(a + W / 2, y(f) - 8), String(f), { size: Math.min(13, W * 0.5), bold: true, pen: p ?? 'k' }));
    if (o.cum !== undefined && i < o.cum) els.push(txt(`${id}c${i}`, at(a + W / 2, o.base + 30), String(freq.slice(0, i + 1).reduce((s, k) => s + k, 0)), { size: Math.min(13, W * 0.42), bold: true, pen: 'c' }));
  });
  els.push(seg(`${id}ax`, at(o.x0 - 5, o.base), at(o.x1 + 5, o.base), { w: 1.8, enter: 'none' }));
  if (o.edges !== false) {
    const w = Math.max(...freq.map((_, i) => em(T(r1(from + i * step)))), em(T(r1(from + n * step)))) * 11.5 + 5,
      ev = Math.max(1, Math.ceil(w / W));
    for (let i = 0; i <= n; i += ev) els.push(txt(`${id}e${i}`, at(o.x0 + i * W, o.base + 12), T(r1(from + i * step)), { size: 11.5, pen: 'g', enter: 'none' }));
  }
  return { els, x };
}

/** 箱ひげ図の、部分の名前がついた図（まとめ・なぜ？） */
export function nameFig(f: Five): Scene {
  const c = 62,
    H = 20,
    x = ruler(f.map(V), 0, {}).x,
    y = c + H + 38;
  const els: El[] = [...ruler(f.map(V), y).els, ...bx('q', f, x, c, H)];
  const ks = [0, 1, 2, 3, 4],
    ws = ks.map((k) => em(wd(NAME5[k])) * 11.5),
    ps = spread(ks.map((k) => x(V(f[k]))), ws);
  ks.forEach((k) => els.push(txt(`nm${k}`, at(ps[k], 10), wd(NAME5[k]), { size: 11.5, bold: true, pen: PEN5[k] }), seg(`nl${k}`, at(ps[k], 18), at(x(V(f[k])), c - H), { pen: PEN5[k], w: 1.2, o: 0.6 })));
  const mid = (a: number, b: number): number => (x(V(f[a])) + x(V(f[b]))) / 2;
  els.push(txt('pw0', at(mid(0, 1), c + H + 12), wd('ひげ'), { size: 13, pen: 'a' }), txt('pb', at(mid(1, 3), c + H + 12), wd('箱'), { size: 13, pen: 'a' }), txt('pw1', at(mid(3, 4), c + H + 12), wd('ひげ'), { size: 13, pen: 'a' }));
  return paper(els, y + 24, `箱ひげ図の部分の名前。${fiveAlt(f)}。箱は第1四分位数から第3四分位数まで、ひげは最小値と最大値までのびる`);
}
export const listAlt = (D: Data): string => (D.n <= 20 ? D.s : [...D.s.slice(0, 8), ...D.s.slice(-3)]).map(X).join('、');
