/* 公式の図。手のたびに「その式は、図のどこの話か」が分かるように、使う所だけを目立たせる。
 * 求める長さは青、ほかの長さは だいだい、面積・体積・全体の長さは緑。座標は px（上から下）。 */
import { at, boxAt as box, paper } from '../../figure/chart.ts';
import { rot } from '../../figure/geom.ts';
import { arc, circ, poly, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { mWidth, mx } from '../../math/m.ts';
import type { Mul } from './core.ts';
import type { Phase, Shot } from './solve.ts';

/** 図を描くときにわたすもの */
export interface Pic {
  ph: Phase | 'model';
  /** 求める文字 */
  t: string;
  /** その文字の名札（数が入ったあとは、数） */
  lab: (v: string) => string;
  by?: Mul;
  /** 枚数・個数 */
  n?: number;
}
export type Draw = (p: Pic) => Shot;
export type { P2 };

const H = 206;
/** 求める文字が決まるまでは、どの長さも同じ色。「求める文字を決める」手で、その長さだけが青になる */
const aim = (p: Pic, v: string): boolean => v === p.t && p.ph !== 'start' && p.ph !== 'model';
const penV = (p: Pic, v: string): Pen => (aim(p, v) ? 'a' : 'b');
/** いまの手より、あとの形か */
const ORDER: Record<Phase | 'model', number> = { start: 0, model: 1, role: 2, swap: 3, mulA: 4, mul: 5, open: 6, cutA: 7, cut: 8, move: 9, sum: 10, factor: 10, neg: 11, order: 11, divA: 12, div: 13, red: 14, put: 15, end: 16 };
const from = (p: Pic, x: Phase | 'model'): boolean => ORDER[p.ph] >= ORDER[x];
/** 図の下の、短い説明 */
const cap = (v: string, y: number = H - 17): El => txt('cap', at(163, y), v, { size: 14, enter: 'fade' });
const pic = (els: readonly (El | null | false)[], alt: string, h: number = H): Shot => ({ fig: paper(els, h, alt) });
const dimEls = (id: string, x0: number, x1: number, y: number, v: string, pen: Pen, o: { hot?: boolean; o?: number; up?: boolean } = {}): El[] => [
  seg(`${id}-d`, at(x0, y), at(x1, y), { ends: '<>', pen, w: 1.6, o: o.o ?? 1, hot: !!o.hot }),
  txt(`${id}-dt`, at((x0 + x1) / 2, y + (o.up ? -11 : v.includes('[') ? 21 : 12)), v, { pen, size: 15, bold: true, o: o.o ?? 1 }),
];
const isDiv = (p: Pic): boolean => p.ph === 'divA' || p.ph === 'cutA';

/* ---- 長方形 ---- */

export const rectFig: Draw = (p) => {
  const [x0, y0, w, h] = [82, 24, 170, 112];
  const o = p.t === 'a' ? 'b' : 'a';
  return pic(
    [
      box('r', x0, y0, w, h, { pen: 'c', fill: from(p, 'div') ? 0.1 : 0.2, hot: p.ph === 'swap' }),
      seg('a', at(x0, y0), at(x0, y0 + h), { pen: penV(p, 'a'), w: 4, hot: p.t === 'a' && p.ph !== 'start' }),
      seg('b', at(x0, y0 + h), at(x0 + w, y0 + h), { pen: penV(p, 'b'), w: 4, hot: p.t === 'b' && p.ph !== 'start' }),
      txt('ta', at(x0 - 16, y0 + h / 2), p.lab('a'), { pen: penV(p, 'a'), size: 17, bold: true, anchor: 'c' }),
      txt('tb', at(x0 + w / 2, y0 + h + 16), p.lab('b'), { pen: penV(p, 'b'), size: 17, bold: true }),
      txt('ts', at(x0 + w / 2, y0 + h / 2), p.lab('\\S'), { pen: 'c', size: 18, bold: true }),
      isDiv(p) ? cap(`"面積を "#b{${o}}" でわると、のこりの辺"`) : from(p, 'div') ? cap(`#a{${p.t}}=[#c{\\S}/#b{${o}}]`) : cap('"たて × よこ ＝ 面積"'),
    ],
    `たて a、よこ b の長方形。面積は S。求めるのは ${p.t}`,
  );
};

/** まわりの長さ：4つの辺を、1本の線にのばす */
export const periFig: Draw = (p) => {
  const [x0, y0, w, h] = [88, 14, 140, 74];
  const cut = from(p, 'cut'),
    mv = from(p, 'move');
  const o = p.t === 'a' ? 'b' : 'a';
  const e = (id: string, a: P2, b: P2, v: string, on: boolean): El => seg(id, a, b, { pen: penV(p, v), w: 4, o: on ? 1 : 0.2, hot: on && v === p.t && p.ph !== 'start' });
  const keep = (v: string, first: boolean): boolean => (!cut || first) && (!mv || v === p.t);
  /* のばした線。a はたて、b はよこ（辺と同じ割合） */
  const K = 0.66,
    ys = 138,
    A = h * K,
    B = w * K;
  let x = 163 - (A + B);
  const xs: [string, number, number][] = [];
  (['b', 'a', 'b', 'a'] as const).forEach((v) => {
    const l = v === 'a' ? A : B;
    xs.push([v, x, x + l]);
    x += l;
  });
  const s0 = xs[0][1];
  return pic(
    [
      e('top', at(x0, y0), at(x0 + w, y0), 'b', keep('b', false)),
      e('left', at(x0, y0), at(x0, y0 + h), 'a', keep('a', true)),
      e('bot', at(x0, y0 + h), at(x0 + w, y0 + h), 'b', keep('b', true)),
      e('right', at(x0 + w, y0), at(x0 + w, y0 + h), 'a', keep('a', false)),
      txt('ta', at(x0 - 15, y0 + h / 2), p.lab('a'), { pen: penV(p, 'a'), size: 16, bold: true, o: mv && p.t !== 'a' ? 0.3 : 1 }),
      txt('tb', at(x0 + w / 2, y0 + h - 14), p.lab('b'), { pen: penV(p, 'b'), size: 16, bold: true, o: mv && p.t !== 'b' ? 0.3 : 1 }),
      ...xs.flatMap(([v, a, b], i) => {
        const on = keep(v, i < 2);
        return [seg(`s${i}`, at(a + 1.5, ys), at(b - 1.5, ys), { pen: penV(p, v), w: 7, o: on ? 1 : 0.18 }), txt(`st${i}`, at((a + b) / 2, ys - 15), v, { pen: penV(p, v), size: 14, o: on ? 1 : 0.25 })];
      }),
      isDiv(p) && seg('cutline', at(xs[1][2], ys - 24), at(xs[1][2], ys + 16), { pen: 'e', w: 2.4, dash: true }),
      ...(mv ? [] : dimEls('len', s0, cut ? xs[1][2] : xs[3][2], ys + 14, cut ? '#c{[ℓ/2]}' : p.lab('ℓ'), 'c', { hot: p.ph === 'swap' })),
      mv ? cap(`#a{${p.t}}=#c{[ℓ/2]}-#b{${o}}`, H - 24) : cut ? null : null,
    ],
    `たて a、よこ b の長方形と、4つの辺を1本にのばした線。${mv ? `${p.t} だけが残る` : cut ? 'まわりの長さの半分は、a と b の1つずつ' : 'まわりの長さは、a が2つと b が2つ'}`,
  );
};

/* ---- 三角形・台形：同じ形をもう1つつけて、平行四辺形にする ---- */

const turned = (ps: readonly P2[], c: P2, deg: number): P2[] => ps.map((q) => rot(q, deg, c));
/** 同じ形が、くるりと回って横につく動き */
function twice(draw: (deg: number | null) => Scene, on: boolean, move: boolean): Shot {
  if (!on) return { fig: draw(null) };
  return move ? { fig: draw(180), tween: (t) => draw(180 * t), ms: 1100 } : { fig: draw(180) };
}

export const triFig: Draw = (p) => {
  const A = at(118, 26),
    B = at(56, 140),
    C = at(206, 140),
    M: P2 = [(A[0] + C[0]) / 2, (A[1] + C[1]) / 2];
  const two = from(p, 'mulA');
  const draw = (deg: number | null): Scene =>
    paper(
      [
        poly('tri', [A, B, C], { pen: 'c', fill: 0.2, w: 2, hot: p.ph === 'swap' }),
        deg !== null && poly('tri2', turned([A, B, C], M, deg), { pen: 'c', fill: 0.1, w: 1.8, dash: true, enter: 'none' }),
        seg('a', B, C, { pen: penV(p, 'a'), w: 4, hot: p.t === 'a' && p.ph !== 'start' }),
        seg('h', A, at(118, 140), { pen: penV(p, 'h'), w: p.t === 'h' ? 3 : 2, dash: p.t !== 'h', hot: p.t === 'h' && p.ph !== 'start' }),
        poly('sq', [at(118, 131), at(127, 131), at(127, 140)], { open: true, w: 1.2, pen: 'g' }),
        txt('ta', at(131, 156), p.lab('a'), { pen: penV(p, 'a'), size: 17, bold: true }),
        txt('th', at(105, 104), p.lab('h'), { pen: penV(p, 'h'), size: 17, bold: true }),
        txt('ts', two ? at(196, 74) : at(150, 118), two ? '2\\S' : p.lab('\\S'), { pen: 'c', size: 17, bold: true }),
        from(p, 'put')
          ? cap(`#a{${p.t}}=[2#c{\\S}/#b{${p.t === 'a' ? 'h' : 'a'}}]`, H - 20)
          : from(p, 'div')
            ? cap(`"平行四辺形の "#a{${p.t}}" は、"[2#c{\\S}/#b{${p.t === 'a' ? 'h' : 'a'}}]`, H - 20)
            : cap(p.ph === 'mul' ? '"平行四辺形の面積は、底辺 "a" × 高さ "h' : two ? '"三角形2つ分は、平行四辺形"' : '"底辺 × 高さ の半分が、面積"'),
      ],
      H,
      `底辺 a、高さ h の三角形${two ? 'を2つつないだ平行四辺形。面積は 2S' : '。面積は S'}。求めるのは ${p.t}`,
    );
  return twice(draw, two, p.ph === 'mulA');
};

export const trapFig: Draw = (p) => {
  const BL = at(36, 134),
    BR = at(161, 134),
    TL = at(66, 34),
    TR = at(136, 34);
  const M: P2 = [(BR[0] + TR[0]) / 2, (BR[1] + TR[1]) / 2];
  const two = from(p, 'mulA'),
    cut = from(p, 'cut') && p.t !== 'h',
    mv = from(p, 'move') && p.t !== 'h';
  const o = p.t === 'a' ? 'b' : 'a';
  const dimA = mv && p.t !== 'a' ? 0.25 : 1,
    dimB = mv && p.t !== 'b' ? 0.25 : 1;
  const draw = (deg: number | null): Scene => {
    const done = deg === 180;
    return paper(
      [
        poly('tz', [TL, BL, BR, TR], { pen: 'c', fill: 0.2, w: 2, hot: p.ph === 'swap' }),
        deg !== null && poly('tz2', turned([TL, BL, BR, TR], M, deg), { pen: 'c', fill: 0.1, w: 1.8, dash: true, enter: 'none' }),
        seg('a', TL, TR, { pen: penV(p, 'a'), w: 4, o: dimA, hot: p.t === 'a' && p.ph !== 'start' && !two }),
        seg('b', BL, BR, { pen: penV(p, 'b'), w: 4, o: dimB, hot: p.t === 'b' && p.ph !== 'start' }),
        done && seg('a2', at(161, 134), at(231, 134), { pen: penV(p, 'a'), w: 4, o: dimA, hot: p.t === 'a' }),
        seg('h', at(90, 34), at(90, 134), { pen: penV(p, 'h'), w: p.t === 'h' ? 3 : 2, dash: p.t !== 'h', hot: p.t === 'h' && p.ph !== 'start' }),
        txt('ta', at(101, 18), p.lab('a'), { pen: penV(p, 'a'), size: 16, bold: true, o: dimA }),
        txt('tb', at(98, 150), p.lab('b'), { pen: penV(p, 'b'), size: 16, bold: true, o: dimB }),
        done && txt('ta2', at(196, 150), p.lab('a'), { pen: penV(p, 'a'), size: 16, bold: true, o: dimA }),
        txt('th', at(76, 96), p.lab('h'), { pen: penV(p, 'h'), size: 16, bold: true }),
        txt('ts', two ? at(168, 82) : at(122, 84), two ? '2\\S' : p.lab('\\S'), { pen: 'c', size: 17, bold: true }),
        from(p, 'put')
          ? null
          : mv
            ? cap(`#a{${p.t}}=[2#c{\\S}/#b{h}]-#b{${o}}`, H - 20)
            : cut
              ? cap(`"底辺 "a+b" は、"[2#c{\\S}/#b{h}]`, H - 20)
              : p.t === 'h' && from(p, 'div')
                ? cap(`#a{h}=[2#c{\\S}/#b{a+b}]`, H - 20)
                : cap(p.ph === 'mul' ? '"平行四辺形の底辺は "a+b"、高さは "h' : two ? '"台形2つ分は、平行四辺形"' : '"（上底 ＋ 下底）× 高さ の半分が、面積"'),
      ],
      H,
      `上底 a、下底 b、高さ h の台形${two ? 'を2つつないだ平行四辺形。底辺は a＋b、面積は 2S' : '。面積は S'}。求めるのは ${p.t}`,
    );
  };
  return twice(draw, two, p.ph === 'mulA');
};

/* ---- 円周：まわりを、1本の線にのばす ---- */

export const circFig: Draw = (p) => {
  const R = 44,
    cy = 54,
    L = 2 * Math.PI * R,
    x0 = 163 - L / 2,
    ys = 132;
  const cut = isDiv(p) || from(p, 'div');
  return pic(
    [
      circ('c', at(163, cy), R, { pen: 'c', w: 3.5, hot: p.ph === 'start' || p.ph === 'swap' }),
      seg('r', at(163, cy), at(163 + R, cy), { pen: penV(p, 'r'), w: 4, hot: p.ph !== 'start' }),
      txt('tr', at(163 + R / 2, cy - 13), p.lab('r'), { pen: penV(p, 'r'), size: 17, bold: true }),
      from(p, 'role') && seg('line', at(x0, ys), at(x0 + L, ys), { pen: 'c', w: 6, o: cut ? 0.35 : 1 }),
      ...(cut ? Array.from({ length: 6 }, (_, i) => seg(`k${i}`, at(x0 + R * (i + 1), ys - 9), at(x0 + R * (i + 1), ys + 9), { pen: 'e', w: 2 })) : []),
      cut && seg('one', at(x0 + 1, ys), at(x0 + R - 1, ys), { pen: 'a', w: 7, hot: true }),
      ...(cut ? Array.from({ length: 6 }, (_, i) => txt(`kr${i}`, at(x0 + R * (i + 0.5), ys - 17), 'r', { pen: i ? 'g' : 'a', size: 14 })) : []),
      from(p, 'role') && txt('tl', at(163 + 22, ys + 22), p.lab('ℓ'), { pen: 'c', size: 17, bold: true }),
      !from(p, 'role') && txt('tl', at(163 + R + 18, cy + 34), p.lab('ℓ'), { pen: 'c', size: 17, bold: true }),
      from(p, 'div') ? cap(`#a{r}=[#c{ℓ}/2π]`, H - 20) : cap(cut ? '"円周は、半径が "2π" 個分（約6.28個分）"' : from(p, 'role') ? '"円周を、まっすぐにのばした線"' : '"直径 × 円周率 ＝ 円周"'),
    ],
    `半径 r の円${from(p, 'role') ? 'と、円周をまっすぐにのばした線' : ''}。${cut ? '線を、半径の長さで切ると、約6.28個分' : ''}`,
  );
};

/* ---- 立体 ---- */

export const boxFig: Draw = (p) => {
  const [x0, y0, w, h, dx, dy] = [70, 56, 128, 82, 54, -34];
  const F = [at(x0, y0), at(x0 + w, y0), at(x0 + w, y0 + h), at(x0, y0 + h)];
  const G = F.map((q): P2 => [q[0] + dx, q[1] - dy]);
  const on = isDiv(p) || from(p, 'div');
  /* わるのは、求める辺いがいの2つの辺でできる面 */
  const face = p.t === 'c' ? [F[3], F[2], G[2], G[3]] : p.t === 'a' ? F : [F[1], G[1], G[2], F[2]];
  const names = ['a', 'b', 'c'].filter((v) => v !== p.t);
  return pic(
    [
      poly('front', F, { w: 1.8, enter: 'none' }),
      poly('top', [F[0], G[0], G[1], F[1]], { w: 1.8, enter: 'none' }),
      poly('side', [F[1], G[1], G[2], F[2]], { w: 1.8, enter: 'none' }),
      seg('d1', F[3], G[3], { dash: true, w: 1.3, pen: 'g', enter: 'none' }),
      seg('d2', G[3], G[2], { dash: true, w: 1.3, pen: 'g', enter: 'none' }),
      seg('d3', G[3], G[0], { dash: true, w: 1.3, pen: 'g', enter: 'none' }),
      on && poly('face', face, { pen: 'b', fill: 0.35, line: false }),
      seg('b', F[3], F[2], { pen: penV(p, 'b'), w: 4, hot: p.t === 'b' && p.ph !== 'start' }),
      seg('c', F[0], F[3], { pen: penV(p, 'c'), w: 4, hot: p.t === 'c' && p.ph !== 'start' }),
      seg('a', F[2], G[2], { pen: penV(p, 'a'), w: 4, hot: p.t === 'a' && p.ph !== 'start' }),
      txt('tb', at(x0 + w / 2, y0 + h + 15), p.lab('b'), { pen: penV(p, 'b'), size: 16, bold: true }),
      txt('tc', at(x0 - 15, y0 + h / 2), p.lab('c'), { pen: penV(p, 'c'), size: 16, bold: true }),
      txt('ta', at(x0 + w + 40, y0 + h - 4), p.lab('a'), { pen: penV(p, 'a'), size: 16, bold: true }),
      txt('tv', at(x0 + w / 2 + 26, y0 + 24), p.lab('\\V'), { pen: 'c', size: 17, bold: true }),
      from(p, 'div') ? cap(`#a{${p.t}}=[#c{\\V}/#b{${names.join('')}}]`, H - 20) : cap(on ? `"色の面の面積 "#b{${names.join('')}}" で、まとめてわる"` : '"たて × よこ × 高さ ＝ 体積"'),
    ],
    `たて a、よこ b、高さ c の直方体。体積は V。求めるのは ${p.t}`,
  );
};

/** 円柱・円錐。cone なら、3つ分で円柱になる図も出す */
const round =
  (cone: boolean): Draw =>
  (p) => {
    const cx = 150,
      rx = 60,
      ry = 15,
      yt = 32,
      yb = 134;
    const cyl = !cone || from(p, 'mulA');
    const on = isDiv(p) || from(p, 'div');
    return pic(
      [
        on && circ('base', at(cx, yb), rx, { ry, pen: 'b', fill: 0.4, line: false }),
        arc('b1', at(cx, yb), rx, 180, 360, { ry, w: 2, enter: 'none' }),
        arc('b2', at(cx, yb), rx, 0, 180, { ry, w: 1.3, dash: true, pen: 'g', enter: 'none' }),
        cone && seg('g1', at(cx, yt), at(cx - rx, yb), { w: 2, enter: 'none' }),
        cone && seg('g2', at(cx, yt), at(cx + rx, yb), { w: 2, enter: 'none' }),
        cyl && circ('t', at(cx, yt), rx, { ry, w: 2, ...(cone ? { pen: 'c' as Pen, dash: true } : {}) }),
        cyl && seg('w1', at(cx - rx, yt), at(cx - rx, yb), { w: 2, ...(cone ? { pen: 'c' as Pen, dash: true } : {}) }),
        cyl && seg('w2', at(cx + rx, yt), at(cx + rx, yb), { w: 2, ...(cone ? { pen: 'c' as Pen, dash: true } : {}) }),
        seg('r', at(cx, yb), at(cx + rx, yb), { pen: 'b', w: 3 }),
        txt('tr', at(cx + rx / 2, yb + 24), p.lab('r'), { pen: 'b', size: 15, bold: true }),
        seg('h', at(cx, yt), at(cx, yb), { pen: penV(p, 'h'), w: 3, hot: p.ph !== 'start' }),
        txt('th', at(cx - 13, (yt + yb) / 2 + 14), p.lab('h'), { pen: penV(p, 'h'), size: 17, bold: true }),
        txt('tv', at(cx + rx + 42, 78), cone && cyl ? '3\\V' : p.lab('\\V'), { pen: 'c', size: 18, bold: true }),
        from(p, 'div')
          ? cap(`#a{h}=[${cone ? '3' : ''}#c{\\V}/#b{πr^2}]`, H - 20)
          : cap(on ? '"底面の円の面積 "#b{πr^2}" で、まとめてわる"' : cone && cyl ? '"円錐3つ分は、同じ底面・高さの円柱"' : cone ? '"円柱の体積の "[1/3]' : '"底面積 × 高さ ＝ 体積"', cone && !cyl ? H - 20 : H - 17),
      ],
      `底面の半径 r、高さ h の${cone ? '円錐' : '円柱'}。${cone && cyl ? '円錐3つ分は、円柱1つ分' : '体積は V'}。求めるのは高さ h`,
    );
  };
export const cylFig = round(false);
export const coneFig = round(true);

/** 円柱の側面：まわりを切って開くと、よこ 2πr、たて h の長方形 */
export const wallFig: Draw = (p) => {
  const [cx, rx, ry, yt, yb] = [64, 38, 10, 34, 130];
  const [x0, x1] = [136, 304];
  const t = p.t === 'r' ? '\"半径 \"#a{r}' : '#a{h}';
  return pic(
    [
      circ('t', at(cx, yt), rx, { ry, w: 2, enter: 'none' }),
      arc('b1', at(cx, yb), rx, 180, 360, { ry, w: 2, enter: 'none' }),
      arc('b2', at(cx, yb), rx, 0, 180, { ry, w: 1.3, dash: true, pen: 'g', enter: 'none' }),
      seg('w1', at(cx - rx, yt), at(cx - rx, yb), { w: 2, enter: 'none' }),
      seg('w2', at(cx + rx, yt), at(cx + rx, yb), { w: 2, enter: 'none' }),
      seg('r', at(cx, yt), at(cx + rx, yt), { pen: penV(p, 'r'), w: 3, hot: aim(p, 'r') }),
      txt('tr', at(cx + rx / 2, yt - 19), 'r', { pen: penV(p, 'r'), size: 16, bold: true }),
      box('wall', x0, yt, x1 - x0, yb - yt, { pen: 'c', fill: 0.2, hot: p.ph === 'swap' }),
      txt('ts', at((x0 + x1) / 2, (yt + yb) / 2), '\\S', { pen: 'c', size: 18, bold: true }),
      seg('h', at(x0, yt), at(x0, yb), { pen: penV(p, 'h'), w: 4, hot: aim(p, 'h') }),
      txt('th', at(x0 - 13, (yt + yb) / 2), 'h', { pen: penV(p, 'h'), size: 16, bold: true }),
      seg('w', at(x0, yb), at(x1, yb), { pen: penV(p, 'r'), w: 4 }),
      txt('tw', at((x0 + x1) / 2, yb + 17), '2πr', { pen: penV(p, 'r'), size: 16, bold: true }),
      from(p, 'div') ? cap(`${t}=[#c{\\S}/#b{${p.t === 'r' ? '2πh' : '2πr'}}]`, H - 22) : cap('"側面を開くと、長方形になる"', H - 20),
    ],
    `半径 r、高さ h の円柱と、その側面を開いた、よこ 2πr・たて h の長方形。側面積は S。求めるのは ${p.t}`,
  );
};

/* ---- 平均：でこぼこを、同じ高さにならす ---- */

export const meanFig: Draw = (p) => {
  const n = p.n ?? 2;
  const vs = ['a', 'b', 'c'].slice(0, n),
    hs: Record<string, number> = n === 2 ? { a: 44, b: 76 } : { a: 32, b: 56, c: 38 };
  const m = vs.reduce((s, v) => s + hs[v], 0) / n,
    y0 = 158,
    W = 46;
  const up = from(p, 'mul'),
    mv = from(p, 'move');
  const els: El[] = [seg('floor', at(20, y0 + 1), at(307, y0 + 1), { pen: 'g', w: 1.6, enter: 'none' })];
  if (!up) {
    vs.forEach((v, i) => {
      const x = 44 + i * (W + 10);
      els.push(box(v, x, y0 - hs[v], W, hs[v], { pen: penV(p, v), fill: 0.28, hot: v === p.t && p.ph !== 'start' }), txt(`t${v}`, at(x + W / 2, y0 - hs[v] * 0.38), p.lab(v), { pen: penV(p, v), size: 16, bold: true }));
    });
    const xe = 44 + n * (W + 10);
    els.push(seg('lv', at(34, y0 - m), at(xe + 8, y0 - m), { pen: 'c', w: 2.4, dash: true, hot: p.ph === 'swap' }), box('m0', 236, y0 - m, W, m, { pen: 'c', fill: 0.22 }), txt('tm0', at(236 + W / 2, y0 - m / 2), p.lab('m'), { pen: 'c', size: 16, bold: true }));
    els.push(cap('"ならした高さが、平均 "#c{m}', H - 22));
  } else {
    /* 積み上げた高さは、平均の n 個分。求めるものを、いちばん下に置く */
    const ord = [p.t, ...vs.filter((v) => v !== p.t)];
    let y = y0;
    ord.forEach((v) => {
      const gone = mv && v !== p.t;
      els.push(box(v, 74, y - hs[v], W + 14, hs[v], { pen: penV(p, v), fill: gone ? 0 : 0.28, dash: gone, o: gone ? 0.4 : 1, hot: v === p.t }), txt(`t${v}`, at(74 + (W + 14) / 2, y - hs[v] / 2), p.lab(v), { pen: penV(p, v), size: 16, bold: true, o: gone ? 0.4 : 1 }));
      y -= hs[v];
    });
    for (let i = 0; i < n; i++) els.push(box(`m${i}`, 196, y0 - m * (i + 1), W + 14, m, { pen: 'c', fill: 0.22, o: mv ? 0.55 : 1 }), txt(`tm${i}`, at(196 + (W + 14) / 2, y0 - m * (i + 0.5)), p.lab('m'), { pen: 'c', size: 16, bold: true, o: mv ? 0.55 : 1 }));
    if (mv) els.push(seg('lv', at(66, y0 - hs[p.t]), at(192, y0 - hs[p.t]), { pen: 'a', w: 2.4, dash: true }));
    els.push(cap(mv ? `#a{${p.t}}=${n}#c{m}${vs.filter((v) => v !== p.t).map((v) => `-#b{${v}}`).join('')}` : `"合計は、平均 "#c{m}" の ${n} つ分"`, H - 22));
  }
  return pic(els, `${vs.join('、')} の ${n} つの数を柱で表し、${up ? `積み上げると平均 m の ${n} つ分と同じ高さ` : 'ならした高さが平均 m'}。求めるのは ${p.t}`);
};

/* ---- 速さ ---- */

export const speedFig: Draw = (p) => {
  const x0 = 28,
    x1 = 299,
    n = 5,
    w = (x1 - x0) / n,
    y = 74;
  const all = from(p, 'mul');
  const tlab = p.lab('t');
  return pic(
    [
      seg('x-d', at(x0, 34), at(x1, 34), { ends: '<>', pen: aim(p, 'x') ? 'a' : 'c', w: 1.8, hot: p.t === 'x' && p.ph !== 'start' }),
      txt('x-dt', at(163, 20), `"道のり "${p.lab('x')}`, { pen: aim(p, 'x') ? 'a' : 'c', size: 15, bold: true }),
      ...Array.from({ length: n }, (_, i) => {
        const on = all || i === 0;
        return box(`v${i}`, x0 + i * w + 1, y - 17, w - 2, 34, { pen: 'b', fill: on ? 0.28 : 0.04, dash: !on, o: on ? 1 : 0.45 });
      }),
      ...Array.from({ length: n }, (_, i) => (all || i === 0 ? txt(`tv${i}`, at(x0 + (i + 0.5) * w, y), p.lab('v'), { pen: 'b', size: 16, bold: true }) : null)),
      seg('t-d', at(x0, 116), at(x1, 116), { ends: '<>', pen: penV(p, 't'), w: 1.8, hot: p.t === 't' && p.ph !== 'start' }),
      txt('t-dt', at(163, 131), `${tlab}" 時間分"`, { pen: penV(p, 't'), size: 15, bold: true }),
      from(p, 'div') && p.t === 't' ? cap(`"道のり "#c{x}" の中に、"#b{v}" が "#a{[x/v]}" 個"`, H - 22) : cap(all ? '"1時間に進む "#b{v}" が、"t" 時間分"' : '#b{v}" は、1時間に進む道のり"', H - 22),
    ],
    `道のり x を、1時間に進む道のり v で区切った帯。${all ? 'v が t 時間分で、道のり x になる。' : ''}求めるのは ${p.t}`,
  );
};

/* ---- 割合 ---- */

export const pctFig: Draw = (p) => {
  const x0 = 26,
    x1 = 301,
    W = x1 - x0,
    k = 0.4;
  const one = from(p, 'div');
  return pic(
    [
      txt('nx', at(x0, 22), `"もとの量 "${p.lab('x')}`, { pen: penV(p, 'x'), size: 14.5, bold: true, anchor: 'l' }),
      txt('n100', at(x1, 22), "100'%'", { pen: penV(p, 'x'), size: 14.5, anchor: 'r' }),
      box('bx', x0, 36, W, 32, { pen: penV(p, 'x'), fill: 0.18, hot: p.t === 'x' && p.ph !== 'start' }),
      box('by', x0, 86, W * k, 32, { pen: 'c', fill: 0.26, hot: p.ph === 'swap' }),
      txt('ny', at(x0 + W * k + 8, 102), `"くらべる量 "${p.lab('y')}`, { pen: 'c', size: 14.5, bold: true, anchor: 'l' }),
      txt('na', at(x0 + (W * k) / 2, 132), `${p.lab('a')}'%'`, { pen: penV(p, 'a'), size: 16, bold: true, hot: p.t === 'a' && p.ph !== 'start' }),
      seg('edge', at(x0 + W * k, 36), at(x0 + W * k, 118), { dash: true, pen: 'g', w: 1.6 }),
      ...(one ? Array.from({ length: 9 }, (_, i) => seg(`c${i}`, at(x0 + (W * (i + 1)) / 10, 36), at(x0 + (W * (i + 1)) / 10, 68), { pen: 'g', w: 1, o: 0.6 })) : []),
      one ? cap(p.t === 'x' ? '#a{x}=[100#c{y}/#b{a}]' : '#a{a}=[100#c{y}/#b{x}]', H - 24) : cap("\"もとの量の \"#b{a}'%'\" が、くらべる量\"".replace('#b{a}', aim(p, 'a') ? '#a{a}' : '#b{a}'), H - 24),
    ],
    `もとの量 x を 100% とした帯と、その a% にあたる y の帯。求めるのは ${p.t}`,
  );
};

/* ---- 温度：2つの目もり ---- */

export const tempFig: Draw = (p) => {
  const x0 = 40,
    x1 = 290,
    X = (c: number): number => x0 + ((x1 - x0) * c) / 100,
    c0 = 60;
  /* この公式は、先に移項してから分母をはらう。分母をはらう手でも、32 からの分を出したままにする */
  const mv = from(p, 'move') || p.ph.startsWith('mul'),
    fin = from(p, 'div');
  const tick = (id: string, x: number, y: number, v: string, up: boolean, pen: Pen = 'g'): El[] => [seg(`${id}`, at(x, y - 5), at(x, y + 5), { w: 1.4, pen, enter: 'none' }), txt(`${id}t`, at(x, y + (up ? -14 : 15)), v, { size: 12.5, pen, enter: 'none' })];
  return pic(
    [
      seg('sc', at(x0 - 8, 58), at(x1 + 14, 58), { w: 2, enter: 'none' }),
      seg('sf', at(x0 - 8, 122), at(x1 + 14, 122), { w: 2, enter: 'none' }),
      ...tick('c0', X(0), 58, '0', true),
      ...tick('c1', X(100), 58, '100', true),
      ...tick('f0', X(0), 122, '32', false),
      ...tick('f1', X(100), 122, '212', false),
      txt('uc', at(4, 34), '"℃"', { size: 13, pen: 'g', anchor: 'l', enter: 'none' }),
      txt('uf', at(4, 145), '"°F"', { size: 13, pen: 'g', anchor: 'l', enter: 'none' }),
      seg('same', at(X(c0), 58), at(X(c0), 122), { dash: true, pen: 'g', w: 1.6 }),
      seg('cc', at(X(0), 58), at(X(c0), 58), { pen: penV(p, '\\C'), w: 6, o: fin ? 1 : 0.5, hot: fin || p.ph === 'role' }),
      txt('tc', at(X(c0), 42), p.lab('\\C'), { pen: penV(p, '\\C'), size: 17, bold: true }),
      mv ? seg('ff', at(X(0), 122), at(X(c0), 122), { pen: 'b', w: 6 }) : null,
      txt('tf', at(X(c0), 139), p.lab('\\F'), { pen: 'b', size: 17, bold: true }),
      mv && txt('t32', at((X(0) + X(c0)) / 2, 108), '\\F-32', { pen: 'b', size: 15, bold: true }),
      cap(fin ? '#a{\\C}=[5(#b{\\F}-32)/9]' : mv ? '"°F の目もりの、32 からの分だけを見る"' : "\"1℃ ふえると、\"[9/5]'°F'\" ふえる\"", H - 21),
    ],
    `セ氏 C とカ氏 F の、2つの目もり。0℃ が 32°F、100℃ が 212°F。${mv ? '32 からの分が F−32' : ''}`,
  );
};

/* ---- 図から式をつくる ---- */

/** 長方形の土地と、まっすぐな道 */
export const roadFig: Draw = (p) => {
  const [x0, y0, w, h, rw] = [46, 34, 236, 92, 36];
  const shift = from(p, 'model');
  const cut0 = 96;
  const cutd = from(p, 'cut'),
    x1 = x0 + w - rw;
  return pic(
    [
      box('g1', x0, y0, cut0, h, { pen: 'c', fill: 0.26, enter: 'none' }),
      box('g2', x0 + cut0 + (shift ? 0 : rw), y0, w - cut0 - rw, h, { pen: 'c', fill: 0.26, enter: 'none' }),
      box('road', shift ? x1 : x0 + cut0, y0, rw, h, { pen: penV(p, 'x'), fill: 0.12, dash: true, hot: p.t === 'x' && from(p, 'role') }),
      txt('tx', at((shift ? x1 : x0 + cut0) + rw / 2, y0 - 13), p.lab('x'), { pen: penV(p, 'x'), size: 16, bold: true }),
      txt('ta', at(x0 - 16, y0 + h / 2), p.lab('a'), { pen: penV(p, 'a'), size: 16, bold: true, hot: p.t === 'a' && from(p, 'role') }),
      txt('ts', at(x0 + (shift ? cut0 + 52 : cut0 / 2), y0 + h / 2), p.lab('\\S'), { pen: 'c', size: 17, bold: true }),
      ...dimEls('b', x0, x0 + w, y0 + h + 34, p.lab('b'), penV(p, 'b'), { hot: p.t === 'b' && from(p, 'role') }),
      ...(shift ? dimEls('in', x0, x1, y0 + h + 9, cutd ? '[\\S/a]' : 'b-x', 'c', {}).map((e) => (e.k === 'txt' ? { ...e, p: at((x0 + x1) / 2, y0 + h + 9), box: true, size: 14 } : e)) : []),
    ],
    `たて a、よこ b の長方形の土地に、幅 x のまっすぐな道。${shift ? '道をはしへよせると、のこりは、たて a、よこ b−x の長方形' : 'のこりの面積は S'}`,
  );
};

/** のりしろでつないだテープ */
export const tapeFig: Draw = (p) => {
  const n = p.n ?? 3,
    f = 0.24;
  const A = 286 / (n - (n - 1) * f),
    B = A * f,
    x0 = 20,
    y = 74;
  const on = from(p, 'model');
  const els: El[] = [];
  /* 重なりの名札：長い数だと となりと重なるので、1つめだけに書く */
  const each = (step: number, i: number): boolean => i === 1 || (mWidth(mx(p.lab('b'))) + 0.5) * 14 < step;
  if (from(p, 'move')) {
    /* 重ねずにならべた長さ（n 枚分）は、全体 ℓ より、重なりの分だけ長い */
    const A1 = 286 / n,
      B1 = A1 * f,
      xl = x0 + 286 - (n - 1) * B1,
      fin = from(p, p.t === 'b' && n === 2 ? 'neg' : 'div');
    for (let i = 0; i < n; i++) els.push(box(`t${i}`, x0 + i * A1, 34, A1, 34, { pen: penV(p, 'a'), fill: 0.16, hot: p.t === 'a' && fin && i === 0 }), ...(i === 0 || (mWidth(mx(p.lab('a'))) + 0.3) * 15 < A1 ? [txt(i ? `ta${i}` : 'a-dt', at(x0 + (i + 0.5) * A1, 51), p.lab('a'), { pen: penV(p, 'a'), size: 15, bold: true })] : []));
    els.push(box('l', x0, 84, xl - x0, 34, { pen: 'c', fill: 0.22 }), txt('l-dt', at((x0 + xl) / 2, 101), p.lab('ℓ'), { pen: 'c', size: 16, bold: true }));
    for (let i = 1; i < n; i++) els.push(box(`o${i}`, xl + (i - 1) * B1, 84, B1, 34, { pen: penV(p, 'b'), fill: 0.45, hot: p.t === 'b' && (!fin || i === 1) }), ...(each(B1, i) ? [txt(`tb${i}`, at(xl + (i - 0.5) * B1, 132), p.lab('b'), { pen: penV(p, 'b'), size: 14, bold: true })] : []));
    const oth = n === 2 ? '#b{b}' : `${n - 1}#b{b}`;
    const eqn = p.t === 'a' ? `#a{a}=[#c{ℓ}+${oth}/${n}]` : n === 2 ? '#a{b}=2#b{a}-#c{ℓ}' : `#a{b}=[${n}#b{a}-#c{ℓ}/${n - 1}]`;
    els.push(txt('cap', at(163, 160), fin ? eqn : `"テープ ${n} 枚分は、全体 "#c{ℓ}" と重なり ${n - 1} つ分"`, { size: 14 }));
    return pic(els, `重ねずにならべたテープ ${n} 枚分の長さと、全体の長さ ℓ に重なり b を ${n - 1} つたした長さは同じ`, 184);
  }
  for (let i = 0; i < n; i++) els.push(box(`t${i}`, x0 + i * (A - B), y + (i % 2) * 7, A, 34, { pen: penV(p, 'a'), fill: 0.16, enter: 'none' }));
  for (let i = 1; i < n; i++) {
    const x = x0 + i * (A - B);
    els.push(box(`o${i}`, x, y, B, 41, { pen: penV(p, 'b'), fill: 0.45, hot: on && p.ph === 'model' }));
    if (each(A - B, i)) els.push(txt(`tb${i}`, at(x + B / 2, y + 55), p.lab('b'), { pen: penV(p, 'b'), size: 14, bold: true }));
  }
  els.push(...dimEls('a', x0, x0 + A, y - 14, p.lab('a'), penV(p, 'a'), { up: true }));
  els.push(...dimEls('l', x0, 306, y + 76, p.lab('ℓ'), 'c'));
  if (on) els.push(txt('cnt', at(230, 34), `"重なりは ${n - 1} か所"`, { size: 14, pen: penV(p, 'b') }));
  return pic(els, `長さ a のテープ ${n} 枚を、のりしろ b でつないだ図。全体の長さは ℓ`, 184);
};

/** トラック：2本の直線と、2つの半円 */
export const trackFig: Draw = (p) => {
  const r = 46,
    x0 = 104,
    x1 = 222,
    yc = 72;
  const on = from(p, 'model'),
    mv = from(p, 'move'),
    fin = from(p, 'div');
  const strO = mv && p.t !== 'a' ? 0.2 : 1,
    arcO = mv && p.t !== 'r' ? 0.2 : 1;
  const pa = penV(p, 'a'),
    pr = penV(p, 'r');
  return pic(
    [
      seg('s1', at(x0, yc - r), at(x1, yc - r), { pen: pa, w: 4, o: strO, hot: p.t === 'a' && mv }),
      seg('s2', at(x0, yc + r), at(x1, yc + r), { pen: pa, w: 4, o: fin && p.t === 'a' ? 0.2 : strO, hot: p.t === 'a' && mv && !fin }),
      arc('a1', at(x0, yc), r, 90, 270, { pen: pr, w: 4, o: arcO, hot: p.t === 'r' && mv }),
      arc('a2', at(x1, yc), r, 270, 450, { pen: pr, w: 4, o: arcO, hot: p.t === 'r' && mv }),
      seg('d1', at(x0, yc - r), at(x0, yc + r), { dash: true, pen: 'g', w: 1.3 }),
      seg('d2', at(x1, yc - r), at(x1, yc + r), { dash: true, pen: 'g', w: 1.3 }),
      seg('r', at(x1, yc), at(x1 + r, yc), { pen: pr, w: 2.6 }),
      txt('tr', at(x1 + r / 2, yc - 11), p.lab('r'), { pen: pr, size: 16, bold: true }),
      txt('ta', at((x0 + x1) / 2, yc - r + 15), p.lab('a'), { pen: pa, size: 16, bold: true }),
      txt('ta2', at((x0 + x1) / 2, yc + r - 14), p.lab('a'), { pen: pa, size: 16, bold: true, o: fin && p.t === 'a' ? 0.3 : 1 }),
      fin
        ? cap(p.t === 'a' ? `#a{a}=[ℓ-2πr/2]` : `#a{r}=[ℓ-2a/2π]`, H - 26)
        : mv
          ? cap(p.t === 'a' ? '"直線2本は、"ℓ-#b{2πr}' : '"半円2つ（円1つ分）は、"ℓ-#b{2a}', H - 30)
          : cap(on ? `"直線2本 "#${pa}{2a}" と、円1つ分 "#${pr}{2πr}` : '"1周の長さは "ℓ', H - 30),
    ],
    `2本の直線 a と、半径 r の半円2つでできたトラック。1周の長さは ℓ`,
  );
};

/** 2つの円柱をくらべる。k は、B の半径が A の何倍か */
export function twoCyl(k: number, o: { x: string; r2: string; hot?: 'r' | 'h' | 'v'; done?: number; vA?: string; vB?: string }): Scene {
  const R = Math.min(34, 66 / k),
    Rb = Math.min(74, R * k),
    ha = 84,
    hb = Math.max(9, Math.min(104, o.done ? ha * o.done : 84)),
    yb = 128;
  const cyl = (id: string, cx: number, r: number, h: number, pen: Pen, dash: boolean): El[] => [
    circ(`${id}t`, at(cx, yb - h), r, { ry: r * 0.24, w: 2, pen, dash }),
    arc(`${id}b`, at(cx, yb), r, 180, 360, { ry: r * 0.24, w: 2, pen, dash }),
    seg(`${id}1`, at(cx - r, yb - h), at(cx - r, yb), { w: 2, pen, dash }),
    seg(`${id}2`, at(cx + r, yb - h), at(cx + r, yb), { w: 2, pen, dash }),
    seg(`${id}r`, at(cx, yb), at(cx + r, yb), { w: 3, pen: 'b', hot: o.hot === 'r' }),
  ];
  return paper(
    [
      ...cyl('a', 76, R, ha, 'k', false),
      ...cyl('b', 222, Rb, hb, 'k', !o.done),
      txt('na', at(76, 12), '"もとの円柱"', { size: 13.5, pen: 'g' }),
      txt('nb', at(222, 12), '"新しい円柱"', { size: 13.5, pen: 'g' }),
      txt('ra', at(76 + R / 2, yb + 22), 'r', { pen: 'b', size: 15, bold: true }),
      txt('rb', at(222 + Rb / 2, yb + 26), o.r2, { pen: 'b', size: 15, bold: true }),
      txt('ha', at(76 - R - 13, yb - ha / 2), 'h', { pen: 'c', size: 16, bold: true }),
      txt('hb', at(222 + Rb + 8, yb - hb / 2), o.x, { pen: 'a', size: 16, bold: true, hot: o.hot === 'h', anchor: 'l' }),
      ...(o.vA ? [txt('va', at(76, 182), o.vA, { size: 14, pen: 'k' })] : []),
      ...(o.vB ? [txt('vb', at(222, 182), o.vB, { size: 14, pen: 'k' })] : []),
    ],
    202,
    `もとの円柱（半径 r、高さ h）と、半径が ${k} 倍の新しい円柱`,
  );
}
