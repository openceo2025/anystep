/* 因数分解STEP：この単元だけで使う図。和と積の穴うめ・2乗の穴うめ・□ をぜんぶさがす表・答えくらべの表・見分け方の流れ・タイルの動き。
 * 「かけて・たして」の表やタイルなど、ほかの単元でも使う図は src/kit/factors.ts。 */
import { fitSize } from '../../figure/areafig.ts';
import { at, boxAt, paper, table, type Cell } from '../../figure/chart.ts';
import { ease, poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { tileScene } from '../../kit/factors.ts';
import type { Term } from '../../kit/algebra.ts';
import { sumMx } from '../../kit/multi.ts';
import { nMx } from '../../math/num.ts';
import { monoDeg, monoKey, monoMx } from '../../math/poly.ts';

/* ==== 穴うめ：和と積のつながり ==== */

export interface HoleTxt {
  /** まん中（x の係数）・おわり・かっこの中の2つの数 */
  mid: string;
  last: string;
  a: string;
  d: string;
  hot?: 'mid' | 'last' | 'd';
}
/** 上に x² と まん中と おわり、下に2つの数。矢印で「たす」「かける」を結ぶ */
export function holeFig(h: HoleTxt): Scene {
  const els: El[] = [
    txt('sq', at(52, 27), 'x^2', { size: 19, bold: true }),
    boxAt('bm', 98, 8, 82, 38, { pen: 'a', fill: 0.14, hot: h.hot === 'mid' }),
    txt('tm', at(139, 27), `${h.mid}x`, { pen: 'a', size: fitSize(`${h.mid}x`, 72, 18, 10), bold: true }),
    boxAt('bl', 208, 8, 82, 38, { pen: 'b', fill: 0.14, hot: h.hot === 'last' }),
    txt('tl', at(249, 27), h.last, { pen: 'b', size: fitSize(h.last, 72, 18, 10), bold: true }),
    seg('am', at(158, 112), at(141, 50), { pen: 'a', ends: '>' }),
    seg('al', at(232, 112), at(248, 50), { pen: 'b', ends: '>' }),
    txt('wm', at(118, 82), '"たす"', { pen: 'a', size: 14, bold: true }),
    txt('wl', at(274, 82), '"かける"', { pen: 'b', size: 14, bold: true }),
    boxAt('ba', 122, 116, 62, 36, { pen: 'c', fill: 0.14 }),
    txt('ta', at(153, 134), h.a, { pen: 'c', size: fitSize(h.a, 54, 18, 10), bold: true }),
    txt('to', at(195, 134), '"と"', { size: 14 }),
    boxAt('bd', 206, 116, 62, 36, { pen: 'd', fill: 0.14, hot: h.hot === 'd' }),
    txt('td', at(237, 134), h.d, { pen: 'd', size: fitSize(h.d, 54, 18, 10), bold: true }),
  ];
  return paper(els, 158, `2つの数をたすと x の係数、かけると数の項になる図`);
}

/* ==== 穴うめ：2乗の形 ==== */

export interface SqTxt {
  /** 上の3つの箱 */
  t: readonly [string, string, string];
  /** ○ と △ */
  X: string;
  Y: string;
  mid?: string;
  foot?: string;
  hot?: 'X' | 'Y' | 'mid' | 'box1' | 'box2';
}
export function sqHoleFig(h: SqTxt): Scene {
  const cx = [62, 163, 264],
    pens: Pen[] = ['e', 'a', 'b'],
    els: El[] = [];
  h.t.forEach((s, i) => {
    els.push(boxAt(`q${i}`, cx[i] - 45, 6, 90, 34, { pen: pens[i], fill: 0.14, hot: h.hot === `box${i}` }), txt(`qt${i}`, at(cx[i], 23), s, { size: fitSize(s, 80, 18, 10), bold: true }));
  });
  els.push(seg('l0', at(62, 82), at(62, 44), { pen: 'a', ends: '>' }), seg('l2', at(264, 82), at(264, 44), { pen: 'c', ends: '>' }));
  els.push(txt('n0', at(88, 63), '"2乗"', { size: 12, pen: 'g' }), txt('n2', at(238, 63), '"2乗"', { size: 12, pen: 'g' }));
  els.push(txt('X', at(62, 98), h.X, { pen: 'a', size: 19, bold: true, hot: h.hot === 'X' }), txt('Y', at(264, 98), h.Y, { pen: 'c', size: 19, bold: true, hot: h.hot === 'Y' }));
  if (h.mid) els.push(seg('l1', at(163, 104), at(163, 44), { pen: 'd', ends: '>' }), txt('mid', at(163, 118), h.mid, { size: fitSize(h.mid, 130, 17, 11), bold: true, hot: h.hot === 'mid' }));
  if (h.foot) els.push(txt('foot', at(163, 152), h.foot, { size: 20, bold: true, hot: true }));
  return paper(els, 168, 'はじめとおわりが、何の2乗か。まん中が、その2つの積の2倍かを見る図');
}

/* ==== □ をぜんぶさがす表 ==== */

/** かけて c になる組を、符号のちがう2つの列にならべる。n1・n2：左・右の列に書く組の数、s：和も書く */
export function cntFig(c: number, pairs: readonly [number, number][], n1: number, n2: number, s: number): Scene {
  const head: Cell = { v: `"かけて"${nMx(c)}`, pen: 'g' },
    sum: Cell = { v: '□', pen: 'g', bold: true };
  const rows: (string | Cell)[][] = [
    [head, sum, head, sum],
    ...pairs.map(([p, q], i): (string | Cell)[] => {
      const one = (u: number, v: number, on: boolean, z: boolean): Cell[] => [{ v: on ? `${nMx(u)}"、"${nMx(v)}` : '' }, on && z ? { v: nMx(u + v), fill: 'c', bold: true } : { v: '' }];
      return [...one(p, q, i < n1, i < s), ...one(-p, -q, i < n2, i + pairs.length < s)];
    }),
  ];
  const t = table('t', rows, { head: 'row', rowH: 29, cols: [96, 66, 96, 66], size: 14.5 });
  return paper(t.els, t.h, `かけて ${String(c).replace('-', '−')} になる組と、その和の表`);
}

/* ==== 答えくらべの表 ==== */

/** もとの式と、答えを展開した式を、項の種類ごとにたてにそろえる。part：答えの行を書くか、judge：合う・合わないの印 */
export function cmpFig(a: readonly Term[], b: readonly Term[], part: boolean, judge: boolean): Scene {
  /* 次数の高い順。数の項は、いちばん右 */
  const keys = [...new Map([...a, ...b].map((t) => [monoKey(t.m), t.m])).entries()].sort((u, v) => monoDeg(v[1]) - monoDeg(u[1])).slice(0, 6),
    find = (ts: readonly Term[], k: string): Term | undefined => ts.find((t) => monoKey(t.m) === k),
    say = (t?: Term): string => (t ? (monoKey(t.m) ? sumMx([t]) : nMx(t.c)) : '0');
  const rows: (string | Cell)[][] = [
    [{ v: '' }, ...keys.map(([k, m]): Cell => ({ v: k ? monoMx(m) : '数', pen: 'g' }))],
    ['もとの式', ...keys.map(([k]) => say(find(a, k)))],
    ['答えを展開', ...keys.map(([k]) => (part ? say(find(b, k)) : ''))],
  ];
  if (judge)
    keys.forEach(([k], i) => {
      const ok = say(find(a, k)) === say(find(b, k));
      for (const r of [1, 2]) rows[r][i + 1] = { v: rows[r][i + 1] as string, fill: ok ? 'c' : 'e', bold: !ok, ...(ok ? {} : { hot: r === 2 }) };
    });
  const t = table('t', rows, { head: 'both', rowH: 36, cols: [92, ...keys.map(() => 225 / keys.length)], size: 15 });
  return paper(t.els, t.h, `もとの式と、答えを展開した式を、項の種類ごとにならべた表`);
}

/* ==== 見分け方の流れ ==== */

export function flowFig(): Scene {
  const els: El[] = [];
  const b = (id: string, x: number, y: number, w: number, h: number, v: string, pen: Pen, size: number = 13.5, fill: number = 0.12): void => {
    els.push(boxAt(id, x, y, w, h, { pen, fill, w: 1.6 }), txt(`${id}t`, at(x + w / 2, y + h / 2), v, { size, bold: true }));
  };
  const arrow = (id: string, x0: number, y0: number, x1: number, y1: number): void => void els.push(seg(id, at(x0, y0), at(x1, y1), { pen: 'g', ends: '>' }));
  b('s1', 0, 0, 150, 28, '"① 共通因数はある？"', 'd');
  b('r1', 186, 0, 141, 28, '"前にくくり出す"', 'd');
  arrow('a1', 152, 14, 183, 14);
  b('s2', 0, 48, 150, 28, '"② 項はいくつ？"', 'a');
  arrow('a2', 75, 30, 75, 46);
  const rows: [string, string, Pen][] = [
    ['"2つ"', '○^2-△^2=(○+△)(○-△)', 'a'],
    ['"3つ（2乗の形）"', '○^2±2○△+△^2=(○±△)^2', 'c'],
    ['"3つ（それいがい）"', '"かけて・たして の2つの数"', 'c'],
    ['"4つ以上"', '"組にして、同じかっこを作る"', 'b'],
  ];
  arrow('a3', 8, 78, 8, 88);
  rows.forEach(([l, r, pen], i) => {
    const y = 90 + i * 28;
    b(`l${i}`, 0, y, 118, 24, l, pen, 12);
    b(`m${i}`, 122, y, 205, 24, r, pen, 12.5, 0.05);
  });
  b('s3', 0, 212, 327, 28, '"③ かっこの中は、まだ分けられる？ → もう一度 ① から"', 'e', 12.5);
  arrow('a4', 163, 201, 163, 211);
  return paper(els, 242, '因数分解の見分け方。①共通因数があれば前に出す。②項が2つなら2乗の差、3つなら2乗の形か和と積、4つ以上なら組にする。③かっこの中をもう一度見る');
}

/* ==== タイルの動き ==== */

/** ばらばら（t = 0）から長方形（t = 1）へ */
export function tileMove(p: number, q: number, t: number): Scene {
  const b = p + q,
    c = p * q,
    A = tileScene(b, c, p, q, 'loose'),
    B = tileScene(b, c, p, q, 'rect');
  if (t <= 0) return A;
  if (t >= 1) return B;
  const k = ease(t);
  const els = A.els.flatMap((e): El[] => {
    const f = B.els.find((x) => x.id === e.id);
    if (!f || e.k !== f.k) return [];
    if (e.k === 'poly' && f.k === 'poly') return [poly(e.id, e.p.map((u, i) => [u[0] + (f.p[i][0] - u[0]) * k, u[1] + (f.p[i][1] - u[1]) * k] as const), { pen: e.pen, fill: e.fill, w: e.w })];
    if (e.k === 'txt' && f.k === 'txt') return [txt(e.id, [e.p[0] + (f.p[0] - e.p[0]) * k, e.p[1] + (f.p[1] - e.p[1]) * k], e.v, { pen: e.pen, size: e.size, bold: e.bold })];
    return [];
  });
  return { ...A, els, alt: 'タイルが、長方形になるように動いているとちゅうの図' };
}
