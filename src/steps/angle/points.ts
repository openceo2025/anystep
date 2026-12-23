/* まとめ：この単元のきまり9つ。動かせる図（lab）では、角の大きさを変えても「きまりは変わらない」ことを、自分の指で確かめられる。
 * きまりごとに、説明（証明）で理由に書くときの言い方もそえる。 */
import { Q } from '../../core/rational.ts';
import { angleScene, dirW, fitR, midW, slideW, through, type AngSpec, type Wedge } from '../../figure/anglefig.ts';
import { RAD, dirOf, polar } from '../../figure/geom.ts';
import { dotp, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { col, dg } from './base.ts';
import { bendGeo } from './bend.ts';
import { biGeo } from './bis.ts';
import { boomGeo, toE } from './boom.ts';
import { an, paraFig, triFig } from './figs.ts';
import { frames } from './whys.ts';

/** つまみで動かす図の角。文字の場所を角の大きさだけで決めて、動かしている間に文字がとびはねないようにする */
const la = (id: string, w: Wedge, v: string, pen: Pen, o: Partial<AngSpec> = {}): AngSpec => {
  const m = midW(w) * RAD,
    hw = v.length > 1 ? 13 : 5;
  return an(id, w, v, pen, { at: { d: fitR(w, v) - hw * Math.abs(Math.cos(m)) - 8 * Math.abs(Math.sin(m)) }, ...o });
};
/** 理由の書き方 */
const reason = (...s: string[]): string => `\n理由に書くとき：${s.map((x) => `「${x}」`).join('')}`;

/* ---- 1 対頂角 ---- */
const O1: P2 = [171, 84];
function oppFig(a: number): Scene {
  const box = { x0: 20, y0: 10, x1: 323, y1: 158 };
  const [p, q] = through(O1, 0, box),
    [r, s] = through(O1, a, box);
  const A = dg(a),
    B = dg(180 - a);
  return angleScene({
    h: 168,
    lines: [
      { id: 'l', a: p, b: q },
      { id: 'k', a: r, b: s },
    ],
    angs: [la('a1', dirW(O1, 0, a), A, 'a'), la('a2', dirW(O1, 180, 180 + a), A, 'a'), la('b1', dirW(O1, a, 180), B, 'c'), la('b2', dirW(O1, 180 + a, 360), B, 'c')],
    els: [dotp('p', polar(O1, Math.min(124, 66 / Math.sin(a * RAD)), a), { pen: 'k', r: 7 })],
    alt: `2本の直線が交わる図。向かいあう角は ${a}° と ${a}°、${180 - a}° と ${180 - a}°`,
  });
}

/* ---- 2 平行線と同位角・錯角 ---- */
function corFig(th: number, tilt: number): Scene {
  const f = paraFig(th, { tilt, h: 206, par: tilt === 0 });
  return angleScene({
    h: f.h,
    lines: f.lines,
    angs: [la('d', f.w(3), dg(th), 'a'), la('b', f.w(1), dg(th), 'a'), la('h', f.w(7), dg(th - tilt), tilt ? 'e' : 'a')],
    alt: `直線 ℓ・m に直線 n が交わる図。上の角は ${th}°、下の角は ${th - tilt}°`,
  });
}

/* ---- 3 平行線になるための条件 ---- */
function parPlay(): Scene[] {
  const f = paraFig(64, { h: 190, par: false }),
    [l, m, n] = f.lines;
  const w = f.w(3),
    v = dg(64);
  const base = { h: f.h, alt: '2直線 ℓ・m に直線 n が交わる図。同位角がどちらも 64°' };
  const x = an('x', f.w(7), v, 'c');
  const k = (y: number, dx: number): { id: string; a: P2; b: P2; pen: 'b'; w: number; o: number } => ({ id: 'k', a: [58 + dx, y], b: [296 + dx, y], pen: 'b', w: 3, o: 0.75 });
  const dx = f.Q[0] - f.P[0];
  return frames(
    { ...base, lines: [l, m, n], angs: [an('a', w, v, 'a'), x] },
    { ...base, lines: [l, m, n, k(f.P[1], 0)], angs: [an('a', w, v, 'a'), x], alt: 'ℓ に、もう1本の直線を重ねた図' },
    { ...base, lines: [l, m, n, k(f.Q[1], dx)], angs: [an('a', slideW(w, f.Q), v, 'a')], alt: 'ℓ と角をいっしょにずらすと、m に重なる' },
    { ...base, lines: [{ ...l, par: 1, parAt: 0.86, hot: true }, { ...m, par: 1, parAt: 0.86, hot: true }, n], angs: [an('a', w, v, 'a'), x], alt: '同位角が等しいから、ℓ と m は平行' },
  );
}

/* ---- 4 内角の和 ---- */
const B4: P2 = [46, 30],
  C4: P2 = [297, 30];
/** 頂点 A の場所 → 3つの角（整数。たすと、かならず 180） */
function three(x: number, y: number): [number, number, number] {
  const b = Math.round(dirOf(B4, [x, y])),
    c = Math.round(180 - dirOf(C4, [x, y]));
  return [180 - b - c, b, c];
}
function sumFig(x: number, y: number): Scene {
  const A: P2 = [x, y],
    [a, b, c] = three(x, y);
  const [tb, tc] = [dirOf(B4, A), dirOf(C4, A)];
  return angleScene({
    h: 206,
    lines: [
      { id: 'de', a: [16, y], b: [327, y], help: true, par: 1, parAt: 0.94 },
      { id: 'ab', a: A, b: B4 },
      { id: 'bc', a: B4, b: C4, par: 1, parAt: 0.52 },
      { id: 'ca', a: C4, b: A },
    ],
    angs: [
      la('A', dirW(A, 180 + tb, 180 + tc), dg(a), 'a', { r: 26 }),
      la('B', dirW(B4, 0, tb), dg(b), 'c'),
      la('C', dirW(C4, tc, 180), dg(c), 'd'),
      an('b2', dirW(A, 180, 180 + tb), '', 'c', { r: 26 }),
      an('c2', dirW(A, 180 + tc, 360), '', 'd', { r: 26 }),
    ],
    names: [
      { p: A, v: 'A', from: [x, y - 30] },
      { p: B4, v: 'B', from: [170, 80] },
      { p: C4, v: 'C', from: [170, 80] },
    ],
    els: [dotp('p', A, { pen: 'k', r: 7 })],
    alt: `三角形 ABC。∠A が ${a}°、∠B が ${b}°、∠C が ${c}°。A を通る BC に平行な線で、3つの角が一直線にならぶ`,
  });
}

/* ---- 5 外角 ---- */
function extFig(a: number, b: number): Scene {
  const t = triFig(a, b, 180 - a - b, { ext: true, h: 200 });
  return angleScene({
    h: t.h,
    lines: [...t.sides, t.toD, t.toE],
    names: [...t.names, { p: t.D, v: 'D' }],
    angs: [la('A', t.wA, dg(a), 'a'), la('B', t.wB, dg(b), 'c'), an('a2', t.A2, '', 'a', { r: 30 }), an('b2', t.B2, '', 'c', { r: 30 }), an('x', t.ext, dg(a + b), 'e', { span: true, r: 44, bold: true })],
    alt: `三角形 ABC。∠A が ${a}°、∠B が ${b}°、C の外角が ${a + b}°`,
  });
}

/* ---- 6 三角形の種類 ---- */
const B6 = 40;
function kindFig(a: number): Scene {
  const as = [a, B6, 140 - a],
    top = Math.max(...as),
    t = triFig(as[0], as[1], as[2], { h: 188 });
  const one = (id: string, w: Wedge, d: number): AngSpec => (d === top ? { ...la(id, w, dg(d), 'e', { bold: true }), ...(d === 90 ? { right: true, r: 13 } : {}) } : la(id, w, dg(d), 'g'));
  return angleScene({ h: t.h, lines: t.sides, names: t.names, angs: [one('A', t.wA, as[0]), one('B', t.wB, as[1]), one('C', t.wC, as[2])], alt: `∠A が ${as[0]}°、∠B が ${as[1]}°、∠C が ${as[2]}° の三角形` });
}
function kindSay(a: number): string {
  const c = 140 - a,
    top = Math.max(a, c),
    who = a === c ? '$∠A$ と $∠C$' : a > c ? '$∠A$' : '$∠C$';
  const T = `$${col('e', dg(top))}$`;
  if (top === 90) return `いちばん大きい角は、${who} の ${T}。直角があるから、**直角三角形**`;
  return `いちばん大きい角は、${who} の ${T}。${top < 90 ? '3つとも鋭角だから、**鋭角三角形**' : '鈍角があるから、**鈍角三角形**'}`;
}

/* ---- 7 折れ線 ---- */
function bendFig(a: number, b: number): Scene {
  const g = bendGeo([a, b], { tall: 132 }),
    k = g.at(1);
  return angleScene({
    h: g.h,
    lines: [...g.lines, g.help(1)],
    names: g.names,
    angs: [la('a', g.wA, dg(a), 'a'), la('b', g.wB, dg(b), 'c'), an('a2', k.up, '', 'a', { r: 30 }), an('b2', k.low, '', 'c', { r: 30 }), an('x', k.all, dg(a + b), 'e', { span: true, r: 44, bold: true })],
    alt: `平行な2直線の間の折れ線。上の角が ${a}°、下の角が ${b}°、折れ目の角が ${a + b}°`,
  });
}

/* ---- 8 へこんだ形 ---- */
function boomPlay(): Scene[] {
  const g = boomGeo(50, 32, 38);
  const L = [...g.lines, toE(g)],
    N = [...g.names, { p: g.E, v: 'E' }];
  const [a, b, c] = [an('a', g.wA, '50°', 'a'), an('b', g.wB, '32°', 'c'), an('c', g.wC, '38°', 'd')];
  const at = (id: string, w: Wedge, pen: Pen, r: number): AngSpec => an(id, w, '', pen, { r });
  return frames(
    { h: g.h, lines: g.lines, names: g.names, angs: [a, b, c, at('a2', g.wA, 'a', 27), at('b2', g.wB, 'c', 33), at('c2', g.wC, 'd', 27)], alt: 'へこんだ形。とがった角は 50°、32°、38°' },
    { h: g.h, lines: L, names: N, angs: [a, b, c, at('a2', g.wA, 'a', 27), at('b2', g.wB, 'c', 33), at('c2', g.wC, 'd', 27)], alt: 'BD をのばして、辺 AC との交点を E とした図' },
    { h: g.h, lines: L, names: N, angs: [a, b, c, at('a2', g.aE, 'a', 26), at('b2', g.bE, 'c', 26), at('c2', g.wC, 'd', 27)], alt: '50° と 32° の角が、E の外角の中に集まった図' },
    { h: g.h, lines: L, names: N, angs: [a, b, c, at('a2', slideW(g.wA, g.D), 'a', 26), at('b2', g.bD, 'c', 26), at('c2', g.cD, 'd', 26), an('x', g.wD, '120°', 'e', { span: true, r: 42, bold: true })], alt: '3つの角が、へこんだ所の角の中に集まり、120° になった図' },
  );
}

/* ---- 9 二等分線 ---- */
/** ∠A と、∠B の分け方（％）から、半分の角 a・b（整数） */
function halves(A: number, s: number): [number, number] {
  const S = (180 - A) / 2,
    a = Math.round((S * s) / 100);
  return [a, S - a];
}
function biLab(A: number, s: number): Scene {
  const [a, b] = halves(A, s),
    g = biGeo({ k: 'in', A: Q(A) }, 2 * a),
    I = 180 - a - b;
  const part = (id: string, w: Wedge, i: number, v: string, pen: Pen, n: number): AngSpec => la(id, { o: w.o, a0: w.a0 + ((w.a1 - w.a0) * i) / 2, a1: w.a0 + ((w.a1 - w.a0) * (i + 1)) / 2 }, v, pen, { n, r: n > 1 ? 30 : 27, fill: 0.18 });
  return angleScene({
    h: g.h,
    lines: g.lines,
    names: g.names,
    angs: [la('A', g.wA, dg(A), 'a'), la('I', g.wI, dg(I), 'e', { bold: true }), part('a1', g.b, 0, 'a', 'c', 1), part('a2', g.b, 1, 'a', 'c', 1), part('b1', g.c, 0, 'b', 'd', 2), part('b2', g.c, 1, 'b', 'd', 2)],
    alt: `三角形 ABC の ∠B と ∠C の二等分線が I で交わる図。∠A が ${A}°、∠BIC が ${I}°`,
  });
}

export const points: Point[] = [
  {
    title: '対頂角と、となりの角',
    text: `2本の直線が交わるとき、**向かいあう角**を **対頂角** という。**対頂角は等しい**。\nとなりの角とは、合わせて一直線。**たすと** $180°$ になる。${reason('対頂角は等しいから', '一直線の角は $180°$ だから')}`,
    lab: {
      params: [{ id: 'a', name: '青い角', min: 20, max: 160, step: 1, init: 65, fmt: (v) => `${v}°` }],
      scene: ({ a }) => oppFig(a),
      say: ({ a }) => (a === 90 ? '4つの角が、ぜんぶ $90°$。このとき、2直線は **垂直**' : `向かいあう角は、どちらも $#a{${a}°}$。となりの角は $180°-#a{${a}°}=#c{${180 - a}°}$`),
      drag: [{ id: 'p', move: (q) => ({ a: Math.abs(dirOf(O1, q)) }) }],
      hint: '黒い点を動かして、直線を回してみよう。向かいあう角は、いつも等しい',
    },
    warn: 'となりの角は、対頂角ではない。「等しい」ではなく「たすと $180°$」だよ。',
    ex: vals('cross2', [65], ['all']),
  },
  {
    title: '平行線と、同位角・錯角',
    text: `**同位角**は、2つの交点で**同じ位置**にある角。**錯角**は、2直線の**内がわ**で、**反対がわ**にある角。\n2直線が平行なら、**同位角は等しい**。**錯角も等しい**。${reason('平行線の同位角は等しいから', '平行線の錯角は等しいから')}`,
    lab: {
      params: [
        { id: 't', name: '$n$ の角', min: 50, max: 130, step: 1, init: 66, fmt: (v) => `${v}°` },
        { id: 'm', name: '$m$ の向き', min: -14, max: 14, step: 1, init: 0, fmt: (v) => (v === 0 ? '平行' : `${v > 0 ? '+' : ''}${v}°`) },
      ],
      scene: ({ t, m }) => corFig(t, m),
      say: ({ t, m }) => (m === 0 ? `$ℓ//m$ だから、同位角も錯角も $#a{${t}°}$ で**等しい**` : `平行でないから、上の角は $#a{${t}°}$、下の角は $#e{${t - m}°}$。**等しくない**`),
      hint: '下の角から見て、上の右が**同位角**、上の左が**錯角**。$m$ の向きを変えて、平行をくずしてみよう',
    },
    warn: '平行でないときは、同位角も錯角も「等しい」とはいえない。平行かどうかを、先に確かめよう。',
    ex: vals('para', [62], ['d', 'f']),
  },
  {
    title: '平行線になるための条件',
    text: `**同位角が等しい**か、**錯角が等しい**とき、2直線は**平行**。\n内がわの同じ側の角は、**和が** $180°$ のとき平行。${reason('同位角が等しいから', '錯角が等しいから')}`,
    play: parPlay(),
    warn: '「平行だから、角が等しい」と「角が等しいから、平行」は、**逆の使い方**。いま分かっているほうを、理由に書こう。',
    ex: vals('cond', [70, 68, 110, 108]),
  },
  {
    title: '三角形の内角の和は 180°',
    text: `どんな三角形でも、3つの内角をたすと $180°$。\n頂点を通る**平行線**をひくと、錯角で3つの角が1か所に集まって、一直線になる。${reason('三角形の内角の和は $180°$ だから')}`,
    lab: {
      params: [
        { id: 'x', name: '$A$ の左右', min: 70, max: 272, step: 1, init: 150, fmt: () => '' },
        { id: 'y', name: '$A$ の高さ', min: 104, max: 170, step: 1, init: 158, fmt: () => '' },
      ],
      scene: ({ x, y }) => sumFig(x, y),
      say: ({ x, y }) => {
        const [a, b, c] = three(x, y);
        return `$#a{${a}°}+#c{${b}°}+#d{${c}°}=180°$`;
      },
      drag: [{ id: 'p', move: (q) => ({ x: q[0], y: q[1] }) }],
      hint: '頂点 $A$ の黒い点を、好きな所へ動かしてみよう。角の大きさは変わっても、和は変わらない',
    },
    ex: vals('tri', [48, 75], ['in']),
  },
  {
    title: '三角形の外角',
    text: `辺をのばした線と、となりの辺の間の角を **外角** という。のばし方は2通りあるけれど、大きさは同じ。\n**外角は、となり合わない2つの内角の和**と等しい。${reason('三角形の外角だから')}`,
    lab: {
      params: [
        { id: 'a', name: '$∠A$', min: 30, max: 90, step: 1, init: 62, fmt: (v) => `${v}°` },
        { id: 'b', name: '$∠B$', min: 30, max: 70, step: 1, init: 48, fmt: (v) => `${v}°` },
      ],
      scene: ({ a, b }) => extFig(a, b),
      say: ({ a, b }) => `$∠ACD=#a{${a}°}+#c{${b}°}=#e{${a + b}°}$`,
      hint: '青と緑の角が、外角の中にぴったり入るようすを見てみよう',
    },
    warn: '外角と、**となりの内角**は、たすと $180°$。等しいのは、はなれた**2つの内角の和**だよ。',
    ex: vals('ext', [110, 62], ['f1']),
  },
  {
    title: '鋭角・鈍角と、三角形の種類',
    text: '$0°$ より大きく $90°$ より小さい角が **鋭角**、$90°$ より大きく $180°$ より小さい角が **鈍角**。\n三角形は、**いちばん大きい角**で分ける。鋭角なら **鋭角三角形**、$90°$ なら **直角三角形**、鈍角なら **鈍角三角形**。',
    lab: {
      params: [{ id: 'a', name: '$∠A$', min: 40, max: 120, step: 5, init: 65, fmt: (v) => `${v}°` }],
      scene: ({ a }) => kindFig(a),
      say: ({ a }) => kindSay(a),
      hint: '$∠B$ は $40°$ のまま、$∠A$ を変えてみよう。名前が変わるのは、どこかな',
    },
    warn: '鋭角が1つあるだけでは、鋭角三角形とはいえない。直角三角形にも鈍角三角形にも、鋭角は2つある。',
    ex: vals('kind', [35, 40]),
  },
  {
    title: '補助線：平行な線をひく',
    text: '平行線の間の折れ線は、折れ目を通って、2直線に**平行な線**をひく。\n錯角で、上の角と下の角が、折れ目に集まる。',
    lab: {
      params: [
        { id: 'a', name: '上の角', min: 28, max: 66, step: 1, init: 40, fmt: (v) => `${v}°` },
        { id: 'b', name: '下の角', min: 28, max: 66, step: 1, init: 54, fmt: (v) => `${v}°` },
      ],
      scene: ({ a, b }) => bendFig(a, b),
      say: ({ a, b }) => `折れ目の角は、$#a{${a}°}+#c{${b}°}=#e{${a + b}°}$`,
      hint: '上の角と下の角を変えて、折れ目の角を予想してみよう',
    },
    warn: '折れ目を通る線は、**平行に**ひく。平行でないと、錯角が等しくならない。',
    ex: vals('bend1', [40, 54], ['f1', 'par']),
  },
  {
    title: '補助線：辺をのばす',
    text: 'へこんだ形は、**辺をのばして三角形を作る**。外角のきまりを、2回使える。\nへこんだ所の角は、**とがった3つの角の和**になる。',
    play: boomPlay(),
    warn: 'へこんだ所には、角が2つある。求めるのは、$180°$ より**小さい**ほうかどうかを、図で確かめよう。',
    ex: vals('boom', [50, 32, 38], ['ext']),
  },
  {
    title: '二等分線・折り返し',
    text: '**二等分線**でも、紙の**折り返し**でも、同じ大きさの角が2つずつできる。その1つを $a$、$b$ とおく。\n1つずつは分からなくても、**和**の $a+b$ が分かれば、答えが出せる。',
    lab: {
      params: [
        { id: 'A', name: '$∠A$', min: 54, max: 96, step: 2, init: 64, fmt: (v) => `${v}°` },
        { id: 's', name: '$∠B:∠C$', min: 40, max: 60, step: 1, init: 55, fmt: (v) => `${v}:${100 - v}` },
      ],
      scene: ({ A, s }) => biLab(A, s),
      say: ({ A, s }) => {
        const [a, b] = halves(A, s);
        return `$#c{a}=${a}°$、$#d{b}=${b}°$ で、和は $${a + b}°$。$∠BIC=180°-${a + b}°=#e{${180 - a - b}°}$`;
      },
      hint: '$∠A$ を決めたら、$∠B$ と $∠C$ の分け方だけを変えてみよう。$∠BIC$ は、変わるかな',
    },
    warn: '$a$ と $b$ を、1つずつ求めようとしなくてよい。使うのは、和だけ。',
    ex: vals('fold', [28], ['f1']),
  },
];
