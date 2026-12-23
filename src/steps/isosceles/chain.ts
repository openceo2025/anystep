/* 二等辺三角形がつながった図の角。図ごとに「点の場所・分かっている角・求める角・使うきまりの順」を書く。
 * 角は、どれも Chase（chase.ts）が1手ずつ求める。 */
import { Q, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { angleScene, fitTo, wedge, type AngSpec, type LineSpec } from '../../figure/anglefig.ts';
import { centroid, dist, lerpP, meet, mid, polar, triAngles, type P2 } from '../../figure/geom.ts';
import { circ, type Scene } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import type { Tools } from '../../kit/rng.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { geoFig } from './basic.ts';
import { Chase, whyBase, type Geo } from './chase.ts';
import { G_MIX, GOT, M, dg, dt, evenAng, half, ngv, niceAng, num, numField, rAng, rest, sumQ, twice, type Sub } from './base.ts';

const BOX = { x0: 40, y0: 28, x1: 303, y1: 184 };
/** 点の集まりを紙に入れて、名前つきの点にする */
export function place(names: string, raw: readonly P2[], box: { x0: number; y0: number; x1: number; y1: number } = BOX): Record<string, P2> {
  const q = fitTo(raw, box);
  return Object.fromEntries([...names].map((n, i) => [n, q[i]]));
}
export const ln = (P: Record<string, P2>, ab: string, o: Partial<LineSpec> = {}): LineSpec => ({ id: ab.toLowerCase(), a: P[ab[0]], b: P[ab[1]], ...o });
/** 名前。from は、反対がわに置きたい点 */
export const nms = (P: Record<string, P2>, from: Record<string, P2>): Geo['names'] => Object.keys(P).filter((k) => from[k]).map((k) => ({ p: P[k], v: k, from: from[k] }));

/** 図の1つ */
export interface Shape {
  v: string;
  t: string;
  /** 問題文（図の説明） */
  intro: string;
  /** 分かっている角・求める角（'ABC'） */
  given: string;
  x: string;
  /** 分かっている角の言い方 */
  gt: string;
  min: number;
  max: number;
  geo: (a: number) => Geo;
  names?: Record<string, string>;
  desc: string;
  run: (c: Chase, a: Rat, b: Builder) => void;
  check: (a: Rat, x: Rat) => string;
  make: (t: Tools) => number;
}
export interface ShP {
  s: Shape;
  a: Rat;
}
/** 図をえらぶ型を、まとめて作る */
export function shapeSub(o: { k: string; name: string; group: string; sub: string; shapes: Shape[]; title: string; note?: string; pick: (lv: number) => string[] }): Sub<ShP> {
  const by = (v: string): Shape => o.shapes.find((s) => s.v === v)!;
  return {
    kind: {
      k: o.k,
      name: o.name,
      group: o.group,
      sub: o.sub,
      form: '図：{a}\n図の ①＝{0}° のとき、∠x は？',
      f: [numField('①の角')],
      o: [{ name: '図の形', items: o.shapes.map(({ v, t }) => ({ v, t })) }],
      ex: o.shapes.map((s) => vals(o.k, [Math.round((s.min + s.max) / 2 / 2) * 2], [s.v])),
      note: o.note ?? '図をえらぶと、①と $x$ の場所が出る',
    },
    read(v) {
      const s = by(rOpt(v, 0, o.shapes.map((x) => x.v)));
      return { s, a: rAng(v, 0, '①の角', s.min, s.max, 'この図がかける範囲') };
    },
    fig: (p, blank) => geoFig(p.s.geo(num(p.a)), [[p.s.given, blank ? '①' : dg(p.a)]], p.s.x),
    text: (p) => `${o.title}：${p.s.t}、${dt(p.a)}`,
    ask: (p) => ({ text: `${p.s.intro}\n$${p.s.gt}=${dg(p.a)}$ のとき、$∠x$ の大きさを求めよう。` }),
    start: () => '∠x の大きさを求める',
    solve(p) {
      const b = steps(),
        c = new Chase(b, p.s.geo(num(p.a)), { x: p.s.x, names: p.s.names });
      c.start({ [p.s.given]: p.a }, p.s.x, p.s.desc);
      p.s.run(c, p.a, b);
      const x = c.q(p.s.x);
      return b.done({ answer: M(`∠x=${dg(x)}`), check: p.s.check(p.a, x), doneGoal: GOT });
    },
    make(t, lv) {
      const s = by(t.pick(o.pick(lv)));
      return vals(o.k, [s.make(t)], [s.v]);
    },
  };
}

const iso = (a: number): [P2, P2, P2] => triAngles(90 - a / 2, 90 - a / 2, 100);

const CHAIN: Shape[] = [
  {
    v: 'cir',
    t: '円の半径でできる',
    intro: '円 $O$ の周の上に、3点 $A$、$B$、$C$ がある。$AC$ は円の直径。',
    given: 'OAB',
    x: 'BOC',
    gt: '∠OAB',
    min: 12,
    max: 78,
    names: { OAB: '∠OAB' },
    geo(a) {
      const O: P2 = [171, 106],
        r = 80;
      const P = { O, A: [O[0] - r, O[1]] as P2, C: [O[0] + r, O[1]] as P2, B: polar(O, r, 2 * a) };
      return { h: 212, P, back: [circ('cir', O, r, { w: 1.8, pen: 'g' })], lines: [ln(P, 'AC'), ln(P, 'AB'), ln(P, 'OB')], names: [{ p: O, v: 'O', from: [O[0], O[1] + 30] }, { p: P.A, v: 'A', from: O }, { p: P.B, v: 'B', from: O }, { p: P.C, v: 'C', from: O }], alt: '円 O と、直径 AC、円の上の点 B' };
    },
    desc: '長さの印が、どこにもない。でも、**円の半径**は、どれも同じ長さ',
    run(c) {
      c.find('OAB', {
        label: '半径で二等辺三角形',
        goal: '円の半径に目をつける',
        desc: '$OA$ と $OB$ は、どちらも円 $O$ の半径。だから、同じ長さ',
        quiz: choose('$OA=OB$ と言えるのは、なぜ？', '同じ円の半径だから', [
          ['$O$ がまん中にあるから', '「まん中」だけでは、長さのことは言えないよ。$O$ から円の上の点までの線を、何と言う？'],
          ['図で同じ長さに見えるから', '見た目は、理由にならないよ。$A$ も $B$ も、円の上の点だね'],
        ]),
        why: why('なぜ、半径は等しいの？', '円は、中心から**同じ距離**にある点の集まり。円の上のどの点を結んでも、同じ長さになる。', [{ text: '図に長さの印が無くても、「円の中心と、円の上の点」を結ぶ線が2本あれば、二等辺三角形ができる。' }]),
      });
      c.base('OAB', 'A', 'B', { goal: '底角どうしを等しくする' });
      c.ext('BOC', 'OAB', 'ABO', 'AOB', { goal: '∠x を外角とみて、2つの底角をたす' });
    },
    check: (a, x) => `$∠AOB=180°-${dg(a)}×2=${dg(rest(a, a))}$。${M(`${dg(rest(a, a))}+${dg(x)}=180°`)} で、一直線になる`,
    make: (t) => niceAng(t, 20, 65),
  },
  {
    v: 'in',
    t: 'AB＝AC と BD＝BC',
    intro: '$AB=AC$ の二等辺三角形 $ABC$ がある。辺 $AC$ の上に、$BD=BC$ となる点 $D$ をとった。',
    given: 'BAC',
    x: 'ABD',
    gt: '∠A',
    min: 20,
    max: 48,
    names: { BAC: '∠A', ACB: '∠C' },
    geo(a) {
      const [A, B, C] = iso(a),
        t = (2 * dist(B, C) * Math.cos(((90 - a / 2) * Math.PI) / 180)) / dist(A, C);
      const P = place('ABCD', [A, B, C, lerpP(C, A, t)]);
      const g = centroid([P.A, P.B, P.C]);
      return { h: 210, P, lines: [ln(P, 'AB'), ln(P, 'AC'), ln(P, 'BC', { tick: 2 }), ln(P, 'BD', { tick: 2 })], names: nms(P, { A: g, B: g, C: g, D: P.B }), alt: 'AB＝AC の三角形 ABC で、辺 AC の上に BD＝BC となる点 D がある図' };
    },
    desc: '二等辺三角形が2つ、重なっている。$△ABC$ と $△BCD$',
    run(c) {
      c.bases('ABC');
      c.base('BCD', 'C', 'D', { goal: '小さい二等辺三角形 BCD に注目する' });
      c.extRest('ABD', 'BDC', 'BAC', { goal: '△ABD の外角から、∠x を出す' });
    },
    check: (a, x) => `$∠ABC=${dg(half(rest(a)))}$、$∠DBC=180°-${dg(half(rest(a)))}×2=${dg(a)}$。ひくと $${dg(half(rest(a)))}-${dg(a)}=${dg(x)}$ で、同じになる`,
    make: (t) => evenAng(t, 24, 46),
  },
  {
    v: 'mid',
    t: 'AB＝AC と DA＝DB',
    intro: '$AB=AC$ の二等辺三角形 $ABC$ がある。辺 $BC$ の上に、$DA=DB$ となる点 $D$ をとった。',
    given: 'ABC',
    x: 'DAC',
    gt: '∠B',
    min: 18,
    max: 52,
    names: { ABC: '∠B', ACB: '∠C' },
    geo(a) {
      const [A, B, C] = iso(180 - 2 * a),
        k = dist(A, B) / (2 * Math.cos((a * Math.PI) / 180)) / dist(B, C);
      const P = place('ABCD', [A, B, C, lerpP(B, C, k)]);
      const g = centroid([P.A, P.B, P.C]);
      return { h: 210, P, lines: [ln(P, 'AB'), ln(P, 'AC'), ln(P, 'BC'), ln(P, 'AD', { tick: 2 }), ], names: nms(P, { A: g, B: g, C: g, D: P.A }), alt: 'AB＝AC の三角形 ABC で、辺 BC の上に DA＝DB となる点 D がある図' };
    },
    desc: '二等辺三角形は $△ABC$ と $△DAB$ の2つ。どちらも底角に $∠B$ をもつ',
    run(c) {
      c.base('ABC', 'B', 'C', { goal: '大きい二等辺三角形 ABC に注目する' });
      c.base('DAB', 'B', 'A', { goal: '小さい二等辺三角形 DAB に注目する' });
      c.ext('ADC', 'BAD', 'ABD', 'ADB', { goal: '△ABD の外角を出す', pen: 'd' });
      c.third('ADC', 'DAC', { goal: '△ADC の内角の和から、∠x を出す' });
    },
    check: (a, x) => `$∠BAC=${dg(a)}+${dg(x)}=${dg(sumQ(a, x))}$。$△ABC$ の内角の和は ${M(`${dg(sumQ(a, x))}+${dg(a)}+${dg(a)}=180°`)}`,
    make: (t) => niceAng(t, 22, 42),
  },
  {
    v: 'out',
    t: '外にもう1つつなげる',
    intro: '$AB=AC$ の二等辺三角形 $ABC$ がある。辺 $BC$ を $C$ のほうへのばして、$CA=CD$ となる点 $D$ をとった。',
    given: 'ADC',
    x: 'BAC',
    gt: '∠D',
    min: 14,
    max: 38,
    names: { ADC: '∠D', ABC: '∠B' },
    geo(a) {
      const [A, B, C] = iso(180 - 4 * a);
      const P = place('ABCD', [A, B, C, [C[0] + dist(A, C), C[1]]], { x0: 30, y0: 30, x1: 313, y1: 184 });
      return { h: 206, P, lines: [ln(P, 'AB', { tick: 1 }), ln(P, 'AC', { tick: 1 }), ln(P, 'BC'), ln(P, 'CD', { tick: 1 }), ln(P, 'AD')], names: nms(P, { A: P.C, B: P.D, C: P.A, D: P.B }), alt: 'AB＝AC の三角形 ABC と、BC をのばした所の点 D。CA＝CD' };
    },
    desc: '3つの線分 $AB$、$AC$、$CD$ は、どれも同じ長さ',
    run(c) {
      c.base('CAD', 'D', 'A', { goal: '右の二等辺三角形 CAD に注目する' });
      c.ext('ACB', 'CAD', 'ADC', 'ACD', { goal: '∠ACB を、右の三角形の外角とみる', pen: 'd' });
      c.base('ABC', 'C', 'B', { goal: '左の二等辺三角形 ABC に注目する' });
      c.apex('ABC');
    },
    check: (a, x) => `$∠ACB$ は $∠D$ の2倍で $${dg(twice(a))}$。${M(`${dg(x)}+${dg(twice(a))}+${dg(twice(a))}=180°`)} になる`,
    make: (t) => t.ri(16, 37),
  },
  {
    v: 'bis',
    t: '底角の二等分線',
    intro: '$AB=AC$ の二等辺三角形 $ABC$ がある。$∠B$ の二等分線と辺 $AC$ との交点を $D$ とする。',
    given: 'BAC',
    x: 'BDC',
    gt: '∠A',
    min: 24,
    max: 120,
    names: { BAC: '∠A', ABC: '∠B', ACB: '∠C' },
    geo(a) {
      const [A, B, C] = iso(a);
      const D = meet(B, polar(B, 10, (90 - a / 2) / 2), A, C)!;
      const P = place('ABCD', [A, B, C, D]);
      const g = centroid([P.A, P.B, P.C]);
      return { h: 210, P, lines: [ln(P, 'AB', { tick: 1 }), ln(P, 'AC'), ln(P, 'BC'), ln(P, 'BD')], names: nms(P, { A: g, B: g, C: g, D: P.B }), alt: 'AB＝AC の三角形 ABC で、角 B の二等分線が辺 AC と D で交わる図' };
    },
    desc: '$BD$ は、底角 $∠B$ を2等分する線',
    run(c, a, b) {
      const B = half(rest(a)),
        h = half(B);
      c.bases('ABC');
      c.drop('ABC');
      c.set('ABD', h, 'd');
      c.set('DBC', h, 'd');
      b.add(eq('#d{∠ABD}', `#c{${dg(B)}}÷2=#d{${dg(h)}}`), {
        label: '底角を2等分する',
        goal: '二等分線で、∠B を半分にする',
        desc: `$BD$ は $∠B$ の二等分線。${M(dg(B))} が、${M(dg(h))} ずつに分かれる`,
        ...c.show(['ABD', 'DBC']),
        quiz: choose('$∠ABD$ の大きさは？', M(dg(h)), ngv(h, [
          [dg(B), B, '二等分線で、半分に分かれるよ'],
          [dg(half(a)), half(a), '2等分するのは、$∠A$ ではなくて $∠B$ だよ'],
          [dg(twice(B)), twice(B), '2等分だから、2倍ではなく半分だよ'],
        ])),
      });
      c.ext('BDC', 'BAC', 'ABD', 'ADB', { goal: '∠x を、△ABD の外角とみる' });
    },
    check: (a, x) => `$△BCD$ の内角は $${dg(half(half(rest(a))))}$、$${dg(half(rest(a)))}$、$${dg(x)}$。たすと $180°$ になる`,
    make: (t) => t.ri(8, 27) * 4,
  },
  {
    v: 'two',
    t: '底角の二等分線2本',
    intro: '$AB=AC$ の二等辺三角形 $ABC$ がある。$∠B$ の二等分線と $∠C$ の二等分線の交点を $D$ とする。',
    given: 'BAC',
    x: 'BDC',
    gt: '∠A',
    min: 20,
    max: 130,
    names: { BAC: '∠A', ABC: '∠B', ACB: '∠C' },
    geo(a) {
      const [A, B, C] = iso(a),
        q = (90 - a / 2) / 2;
      const P = place('ABCD', [A, B, C, meet(B, polar(B, 10, q), C, polar(C, 10, 180 - q))!]);
      const g = centroid([P.A, P.B, P.C]);
      return { h: 210, P, lines: [ln(P, 'AB', { tick: 1 }), ln(P, 'AC', { tick: 1 }), ln(P, 'BC'), ln(P, 'BD'), ln(P, 'CD')], names: nms(P, { A: g, B: g, C: g, D: [P.D[0], P.D[1] - 40] }), alt: 'AB＝AC の三角形 ABC で、底角の二等分線2本が D で交わる図' };
    },
    desc: '底角が等しいから、その半分どうしも等しい',
    run(c, a, b) {
      const B = half(rest(a)),
        h = half(B);
      c.bases('ABC');
      c.drop('ABC', 'ACB');
      c.set('DBC', h, 'd');
      c.set('DCB', h, 'd');
      b.add(eq('#d{∠DBC}', `#d{∠DCB}=#c{${dg(B)}}÷2=#d{${dg(h)}}`), {
        label: '底角を2等分する',
        goal: '2本の二等分線で、底角を半分にする',
        desc: `底角はどちらも ${M(dg(B))}。半分にすると、どちらも ${M(dg(h))}。だから $△DBC$ も**二等辺三角形**`,
        ...c.show(['DBC', 'DCB'], { tri: 'DBC' }),
        quiz: choose('$△DBC$ は、どんな三角形？', '$DB=DC$ の二等辺三角形', [
          ['正三角形', '3つの角が、ぜんぶ $60°$ になるかな？'],
          ['直角三角形', '$90°$ の角があるとは、言えないよ。2つの底角の半分どうしを、くらべてみよう'],
          ['$DB=BC$ の二等辺三角形', '等しい角は $∠DBC$ と $∠DCB$。その向かいにある辺は、どれとどれかな'],
        ]),
        why: why('なぜ、二等辺三角形と言えるの？', '**2つの角が等しい三角形は、二等辺三角形**。底角のきまりを、反対向きに使っている。', [{ lines: [eq('"辺が等しい"', '"角が等しい"', '→'), eq('"角が等しい"', '"辺が等しい"', '→')], note: 'どちらの向きも、正しいきまり' }]),
      });
      c.apex('DBC', { goal: '△DBC の、残りの角を出す', label: '∠x を求める' });
    },
    check: (a, x) => `$90°$ に、$∠A$ の半分 $${dg(half(a))}$ をたすと $${dg(x)}$。この図では、いつもこうなる`,
    make: (t) => t.ri(6, 30) * 4,
  },
  {
    v: 'fan',
    t: '3つつづけてつなげる',
    intro: '$∠XOY$ の辺の上に、$OA=AB=BC$ となるように、点 $A$、$B$、$C$ を順にとった。',
    given: 'AOB',
    x: 'XBC',
    gt: '∠O',
    min: 12,
    max: 40,
    names: { AOB: '∠O' },
    geo(a) {
      /* A は辺 OY、B は辺 OX、C は辺 OY の上 */
      const O: P2 = [0, 0],
        A: P2 = [1, 0],
        B = polar(O, 2 * Math.cos((a * Math.PI) / 180), a),
        C: P2 = [2 * B[0] - 1, 0];
      const far = Math.max(C[0], B[0]) + 0.5;
      const X = polar(O, Math.max(far * 0.98, dist(O, B) + 0.55), a);
      const P = place('OABCXY', [O, A, B, C, X, [far, 0]], { x0: 32, y0: 30, x1: 322, y1: 180 });
      return { h: 206, P, lines: [{ id: 'ox', a: P.O, b: P.X }, { id: 'oy', a: P.O, b: P.Y }, ln(P, 'OA', { tick: 1 }), ln(P, 'AB', { tick: 1 }), ln(P, 'BC', { tick: 1 })], names: [{ p: P.O, v: 'O', from: P.B }, { p: P.A, v: 'A', from: P.B }, { p: P.B, v: 'B', from: P.A }, { p: P.C, v: 'C', from: P.B }, { p: P.X, v: 'X', from: P.O }, { p: P.Y, v: 'Y', from: P.O }], alt: '角 XOY の2つの辺の間に、同じ長さの線分 OA、AB、BC がジグザグにつながった図' };
    },
    desc: '同じ長さの線分が、ジグザグにつながっている。はしの三角形から順に見よう',
    run(c) {
      c.base('AOB', 'O', 'B', { goal: 'はしの二等辺三角形 AOB から始める' });
      c.ext('BAC', 'ABO', 'AOB', 'OAB', { goal: '△AOB の外角を出す', pen: 'd' });
      c.base('BAC', 'A', 'C', { goal: '次の二等辺三角形 BAC に進む' });
      c.ext('XBC', 'BCA', 'AOB', 'OBC', { label: '大きい三角形の外角', goal: '∠x を、△OBC の外角とみる' });
    },
    check: (a, x) => `$∠x$ は $∠O$ の3倍。${M(`${dg(a)}×3=${dg(x)}`)}`,
    make: (t) => t.ri(14, 34),
  },
];
export const chain: Sub<ShP> = shapeSub({
  k: 'chain',
  name: '二等辺三角形が続く図',
  group: G_MIX,
  sub: '円の半径・ジグザグなど7つの図',
  shapes: CHAIN,
  title: '続く図',
  pick: (lv) => (lv === 1 ? ['cir'] : ['in', 'mid', 'out', 'bis', 'two', 'fan', 'cir']),
});

/* ================= AD＝BD＝BC：角を x とおく ================= */

interface GoldP {
  /** 全部等しい図か、∠DBC が分かっている図か */
  kind: 'g' | 'd';
  d: Rat;
  A: Rat;
}
function goldGeo(p: GoldP): Geo {
  const a = num(p.A);
  const [A, B, C] = iso(a),
    D = meet(B, polar(B, 10, 90 - a / 2 - a), A, C)!;
  const P = place('ABCD', [A, B, C, D]);
  const g = centroid([P.A, P.B, P.C]);
  const t = p.kind === 'g' ? 2 : 0;
  return {
    h: 212,
    P,
    lines: [ln(P, 'AB'), { id: 'ad', a: P.A, b: P.D, tick: 2 }, { id: 'dc', a: P.D, b: P.C }, ln(P, 'BC', t ? { tick: 2 } : {}), ln(P, 'BD', { tick: 2 })],
    names: nms(P, { A: g, B: g, C: g, D: P.B }),
    alt: `AB＝AC の三角形 ABC で、辺 AC の上に AD＝BD${t ? '＝BC' : ''} となる点 D がある図`,
  };
}
type GL = Record<string, [v: string, pen: AngSpec['pen']]>;
const goldFig = (p: GoldP, L: GL, tri?: string, hot: string[] = []): Scene => {
  const g = goldGeo(p);
  const T = tri ? [...tri].map((n) => g.P[n]) : null;
  return angleScene({
    h: g.h,
    lines: [...g.lines, ...(T ? [{ id: 'eq1', a: T[0], b: T[1], pen: 'b' as const, w: 4 }, { id: 'eq2', a: T[0], b: T[2], pen: 'b' as const, w: 4 }] : [])],
    names: g.names,
    angs: Object.entries(L).map(([k, [v, pen]]) => ({ id: k, w: wedge(g.P[k[0]], g.P[k[1]], g.P[k[2]]), v, pen, ...(hot.includes(k) ? { hot: true } : {}) })),
    alt: g.alt,
  });
};
export const gold: Sub<GoldP> = {
  kind: {
    k: 'gold',
    name: '角を x とおく図',
    group: G_MIX,
    sub: 'AD＝BD＝BC の有名な図',
    form: 'AB＝AC の△ABC の辺 AC 上に\n点 D がある。{a}\n∠DBC＝{0}° のとき、∠A は？',
    f: [numField('∠DBC')],
    o: [{ name: '等しい辺', items: [{ v: 'd', t: 'AD＝BD' }, { v: 'g', t: 'AD＝BD＝BC（∠DBC は 36°）' }] }],
    ex: [vals('gold', [36], ['g']), vals('gold', [30], ['d']), vals('gold', [15], ['d'])],
    note: '$AD=BD=BC$ のときは、角が1つも分からなくても解ける（$∠DBC$ は $36°$ に決まる）',
  },
  read(v) {
    const kind = rOpt(v, 0, ['d', 'g'] as const);
    const d = rAng(v, 0, '∠DBC', 6, 66, 'この図がかける範囲');
    if (kind === 'g' && num(d) !== 36) throw new UserError('AD＝BD＝BC のときは、∠DBC が 36° に決まります。36 と入れてください');
    const A = qdiv(qsub(Q(180), twice(d)), Q(3));
    if (100 % A.d) throw new UserError('この数だと、∠A がわり切れません。3 でわり切れる数にしてください（15、30、36 など）');
    return { kind, d, A };
  },
  fig: (p, blank) => goldFig(p, { BAC: ['x', 'e'], ...(p.kind === 'd' ? { DBC: [blank ? '①' : dg(p.d), 'a'] as [string, 'a'] } : {}) }),
  text: (p) => (p.kind === 'g' ? 'AB＝AC、AD＝BD＝BC の図の ∠A' : `AB＝AC、AD＝BD、∠DBC＝${dt(p.d)} の図の ∠A`),
  ask: (p) => ({ text: `$AB=AC$ の二等辺三角形 $ABC$ がある。辺 $AC$ の上に点 $D$ をとると、${p.kind === 'g' ? '$AD=BD=BC$ になった。' : `$AD=BD$、$∠DBC=${dg(p.d)}$ になった。`}\n$∠A$ の大きさを求めよう。` }),
  start: () => '∠A の大きさを求める',
  solve(p) {
    const b = steps(),
      g = p.kind === 'g',
      dd = nMx(p.d, true),
      base = half(rest(p.A));
    const D0: GL = g ? {} : { DBC: [dg(p.d), 'a'] };
    b.start(eq('#e{∠A}', '"？"'), { label: '問題の図', goal: '∠A の大きさを求める', desc: g ? '角の大きさは、1つも書いていない。手がかりは、**等しい辺**だけ' : `分かっている角は ${M(dg(p.d))} だけ。このままでは、180° からひけない`, fig: goldFig(p, D0) });
    b.add(eq('#e{∠A}', '#e{x°}'), {
      label: '求める角を x とおく',
      goal: '分からない角を x° とおいて、式で表す',
      desc: '数で求められないときは、$x$ とおく。ほかの角を、$x$ を使って表していこう',
      fig: goldFig(p, { ...D0, BAC: ['x', 'e'] }, undefined, ['BAC']),
      quiz: choose('はじめに、どうする？', '$∠A$ を $x°$ とおく', [
        ['$∠A$ を分度器ではかる', '図の角は、正確とはかぎらないよ。計算で求めよう'],
        [`$180°$ から${g ? '' : ` $${dg(p.d)}$ を`}ひく`, '$180°$ からひくには、三角形の残りの角が分かっていないといけないね'],
      ]),
      why: why('なぜ、x とおくの？', '等しい角どうしを **同じ文字** で表せば、大きさが分からなくても式がつくれるから。', [{ text: '方程式と同じ考え方。分からない数を $x$ とおいて、「内角の和は $180°$」という式にあてはめる。' }]),
    });
    b.add(eq('#e{∠ABD}', '#e{∠A}=#e{x°}'), {
      label: '△DAB の底角',
      goal: '二等辺三角形 DAB に注目する',
      desc: '$DA=DB$ だから、底角の $∠A$ と $∠ABD$ は等しい。どちらも $x°$',
      fig: goldFig(p, { ...D0, BAC: ['x', 'e'], ABD: ['x', 'e'] }, 'DAB', ['BAC', 'ABD']),
      quiz: choose('$DA=DB$ から、$∠A$ と等しい角は？', '$∠ABD$', [
        ['$∠ADB$', '$∠ADB$ は、$DA$ と $DB$ にはさまれた頂角だよ'],
        ['$∠DBC$', '$∠DBC$ は、$△DAB$ の角ではないよ'],
      ]),
      why: whyBase(100, ['D', 'A', 'B'], 'x'),
    });
    let L: GL;
    let E: LinEq;
    if (g) {
      b.add(eq('#c{∠BDC}', '#e{x°}+#e{x°}=#c{2x°}'), {
        label: '外角を使う',
        goal: '△DAB の外角を、x で表す',
        desc: '$∠BDC$ は $△DAB$ の外角。はなれた2つの内角の和だから $2x°$',
        fig: goldFig(p, { BAC: ['x', 'e'], ABD: ['x', 'e'], BDC: ['2x', 'c'] }, undefined, ['BDC']),
        quiz: choose('$∠BDC$ を $x$ で表すと？', '$2x°$', [
          ['$x°$', '外角は、内角 **2つ** の和だよ'],
          ['$(180-2x)°$', 'それは、となりの内角 $∠ADB$ の大きさだよ'],
        ]),
        why: why('なぜ、外角は2つの内角の和なの？', '内角の和も、一直線の角も $180°$。どちらも $∠ADB$ をひいた残りだから、等しい。', [{ lines: [eq('#e{x}+#e{x}+∠ADB', '180°'), eq('#c{∠BDC}+∠ADB', '180°')] }]),
      });
      b.add(eq('#c{∠C}', '#c{∠BDC}=#c{2x°}'), {
        label: '△BCD の底角',
        goal: '二等辺三角形 BCD に注目する',
        desc: '$BD=BC$ だから、底角の $∠BDC$ と $∠C$ は等しい。どちらも $2x°$',
        fig: goldFig(p, { BAC: ['x', 'e'], ABD: ['x', 'e'], BDC: ['2x', 'c'], ACB: ['2x', 'c'] }, 'BCD', ['BDC', 'ACB']),
        quiz: choose('$BD=BC$ から、$∠BDC$ と等しい角は？', '$∠C$', [
          ['$∠DBC$', '$∠DBC$ は、$BD$ と $BC$ にはさまれた頂角だよ'],
          ['$∠ABD$', '$△BCD$ の中の角を、さがそう'],
        ]),
      });
      L = { BAC: ['x', 'e'], ABC: ['2x', 'c'], ACB: ['2x', 'c'] };
      b.add(eq('#c{∠ABC}', '#c{∠C}=#c{2x°}'), {
        label: '△ABC の底角',
        goal: '大きい二等辺三角形 ABC に注目する',
        desc: '$AB=AC$ だから、$∠ABC$ と $∠C$ も等しい。これで、$△ABC$ の3つの角がそろった',
        fig: goldFig(p, L, 'ABC', ['ABC', 'ACB']),
        quiz: choose('$AB=AC$ から、$∠C$ と等しい角は？', '$∠ABC$', [
          ['$∠A$', '$∠A$ は、$AB$ と $AC$ にはさまれた頂角だよ'],
          ['$∠ABD$', '大きい三角形 $ABC$ の底角は、$∠B$ のぜんぶだよ'],
        ]),
      });
      E = new LinEq('x+2x+2x', '180');
    } else {
      const s = `(x+${dd})°`;
      b.add(eq('#c{∠ABC}', `#e{x°}+#a{${dg(p.d)}}`), {
        label: '∠ABC を x で表す',
        goal: '2つの角をたして、大きい角を作る',
        desc: `$∠ABC$ は、${M('#e{x°}')} と ${M(`#a{${dg(p.d)}}`)} を合わせた角`,
        fig: goldFig(p, { BAC: ['x', 'e'], ABD: ['x', 'e'], DBC: [dg(p.d), 'a'] }, undefined, ['ABD', 'DBC']),
        quiz: choose('$∠ABC$ を $x$ で表すと？', M(s), [
          [M('x°'), `$∠ABC$ には、${M(dg(p.d))} の部分もふくまれているよ`],
          [M(`(x-${dd})°`), '2つの角が合わさっているよ。たし算かな、ひき算かな'],
        ]),
        why: why('なぜ、たし算なの？', '点 $B$ の角は、$BD$ で2つに分かれている。**合わせると**、$∠ABC$ ぜんたいになる。', [{ lines: [eq('∠ABC', '∠ABD+∠DBC')] }], '$∠B$ と書くと、どの角か分からない。3つの文字で書こう。'),
      });
      L = { BAC: ['x', 'e'], ABC: [`x+${dd}`, 'c'], ACB: [`x+${dd}`, 'c'] };
      b.add(eq('#c{∠C}', `#c{∠ABC}=#c{${s}}`), {
        label: '△ABC の底角',
        goal: '大きい二等辺三角形 ABC に注目する',
        desc: '$AB=AC$ だから、$∠ABC$ と $∠C$ は等しい',
        fig: goldFig(p, L, 'ABC', ['ABC', 'ACB']),
        quiz: choose('$AB=AC$ から、$∠C$ と等しい角は？', '$∠ABC$', [
          ['$∠A$', '$∠A$ は、$AB$ と $AC$ にはさまれた頂角だよ'],
          ['$∠DBC$', '大きい三角形 $ABC$ の底角は、$∠B$ のぜんぶだよ'],
        ]),
      });
      E = new LinEq(`x+x+${dd}+x+${dd}`, '180');
    }
    b.add(E.line(), {
      label: '方程式をつくる',
      goal: '△ABC の内角の和を、式にする',
      desc: '$△ABC$ の3つの角をたすと、$180°$',
      quiz: choose('どの三角形の内角の和を使う？', '$△ABC$', [
        ['$△DAB$', '$△DAB$ の3つめの角 $∠ADB$ は、まだ $x$ で表していないよ'],
        [g ? '四角形 $ABCD$' : '$△BCD$', g ? '$A$、$D$、$C$ は一直線の上にあるよ' : '$△BCD$ の $∠BDC$ は、まだ分かっていないよ'],
      ]),
      why: why('なぜ、式が1つで解けるの？', '分からない数が $x$ の **1つだけ** だから。3つの角が、ぜんぶ $x$ で表せた。', [{ fig: goldFig(p, L) }]),
    });
    E.solve(b, { fold: true, goal: 'x の値を求める' });
    b.add(eq('#e{∠A}', `#e{${dg(p.A)}}`), {
      label: '角の大きさを答える',
      goal: '図にもどって、角の大きさを書き入れる',
      desc: `$∠A=${dg(p.A)}$、底角は ${M(dg(base))} が2つ`,
      fig: goldFig(p, { BAC: [dg(p.A), 'e'], ABC: [dg(base), 'c'], ACB: [dg(base), 'c'] }, 'ABC'),
      quiz: choose(`$∠A=${dg(p.A)}$ のとき、底角 $∠C$ の大きさは？`, M(dg(base)), ngv(base, [
        [dg(p.A), p.A, '頂角と底角は、等しいとはかぎらないよ'],
        [dg(rest(p.A)), rest(p.A), 'それは、底角2つ分だよ'],
        [dg(qmul(base, Q(2))), twice(base), '$180°$ をこえないか、たしかめよう'],
      ])),
    });
    return b.done({ answer: M(`∠A=${dg(p.A)}`), check: `$△ABC$ の内角の和は ${M(`${dg(p.A)}+${dg(base)}+${dg(base)}=180°`)}。$∠DBC=${dg(base)}-${dg(p.A)}=${dg(qsub(base, p.A))}$ にもなっている`, doneGoal: '∠A の大きさが分かった' });
  },
  make: (t) => (t.chance(0.4) ? vals('gold', [36], ['g']) : vals('gold', [t.ri(3, 19) * 3], ['d'])),
};
export { mid, say };
