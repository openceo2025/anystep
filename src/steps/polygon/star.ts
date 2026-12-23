/* 星形：先の角の和（五角・六角・七角）、星形五角形の1つの先の角 */
import { Q, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Board, angleScene, slideW, turnW, wedge, type AngSpec, type FigSpec, type LineSpec, type NameSpec } from '../../figure/anglefig.ts';
import { meet, polar } from '../../figure/geom.ts';
import { poly, type El, type P2, type Pen } from '../../figure/scene.ts';
import { quiz, steps, why, type Builder } from '../../kit/build.ts';
import { eq } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { until } from '../../kit/rng.ts';
import { chooseVal } from '../../kit/value.ts';
import { nodesOf, nodesStr, rNum, rOpt, vals } from '../../kit/vals.ts';
import { tu, M, X, checkAng, col, dg, dt, minus, num, ringPen, sumQ, type Sub } from './base.ts';
import { an, frames, pencilFig } from './figs.ts';
import { whyExt, whyTri, whyWalk } from './whys.ts';

const HS = 222;
const C0: P2 = [171, 108],
  R = 88;
const NM = 'ABCDEFG';
/** 先の色。x の角は赤にするので、ここには赤を入れない */
const TIP: readonly Pen[] = ['a', 'c', 'd', 'b', 'g'];

/** 円の上に、間の角 arcs でならべた点。A が上、左まわり */
function onCircle(arcs: readonly number[]): P2[] {
  let d = 90;
  return arcs.map((a) => {
    const p = polar(C0, R, d);
    d += a;
    return p;
  });
}
/** 先の角が as の星形五角形。円の上の点では、先の角は「向かいの弧の角の半分」になる。だから、弧を角の2倍にすると、ぴったりの星形になる */
export const star5 = (as: readonly number[]): P2[] => onCircle([0, 1, 2, 3, 4].map((j) => 2 * as[(j + 3) % 5]));
const EVEN: Record<'6' | '7' | '7b', number[]> = { '6': [58, 63, 57, 64, 56, 62], '7': [50, 53, 50, 52, 51, 53, 51], '7b': [50, 53, 50, 52, 51, 53, 51] };

export interface Star {
  vs: P2[];
  /** いくつ先の頂点と結ぶか */
  k: number;
}
/** 先 i の角 */
const tipW = (s: Star, i: number): ReturnType<typeof wedge> => {
  const n = s.vs.length;
  return wedge(s.vs[(i + s.k) % n], s.vs[i], s.vs[(i + n - s.k) % n]);
};
const lines = (s: Star, o: (i: number) => Partial<LineSpec> = () => ({})): LineSpec[] => s.vs.map((a, i) => ({ id: `l${i}`, a, b: s.vs[(i + s.k) % s.vs.length], w: 2.2, ...o(i) }));
const names = (s: Star): NameSpec[] => s.vs.map((p, i) => ({ p, v: NM[i], from: C0 }));
const tips = (s: Star, vs?: readonly string[], pens?: readonly Pen[], on: (i: number) => number = () => 1): AngSpec[] => s.vs.map((_, i) => an(`t${i}`, tipW(s, i), vs?.[i] ?? '', pens?.[i] ?? ringPen(i, s.vs.length), { r: 26, fill: 0.45, ...(on(i) < 1 ? { o: on(i) } : {}) }));

/* ======== 星形五角形：角を1つの三角形に集める ======== */

/** P と Q に集めた角の、弧の大きさ。2つの角が重ならないように、PQ の半分より小さくする */
const near = (p: P2, q: P2): number => Math.min(22, Math.hypot(p[0] - q[0], p[1] - q[1]) * 0.47);
interface Five {
  s: Star;
  P: P2;
  Q: P2;
  base: FigSpec;
}
function five(as: readonly number[], vs: readonly string[], pens: readonly Pen[]): Five {
  const s: Star = { vs: star5(as), k: 2 },
    [A, B, C, D, E] = s.vs;
  const P1 = meet(A, C, B, E)!,
    Q1 = meet(A, D, B, E)!;
  return { s, P: P1, Q: Q1, base: { h: HS, lines: lines(s), names: names(s), angs: tips(s, vs, pens), alt: `星形五角形 ABCDE。先の角に印${vs.some(Boolean) ? `。${vs.map((v, i) => `${NM[i]} が ${v || '印'}`).join('、')}` : ''}` } };
}
/** B と D の角を Q へ、C と E の角を P へ集める手（3まとまり）。最後の行は「5つの角の和 = 180°」 */
function gather(b: Builder, bd: Board, f: Five, pens: readonly Pen[], names5: readonly string[], sumL: string): void {
  const { s, P, Q: K } = f,
    [A, B, C, D, E] = s.vs;
  const tri = (id: string, ps: P2[], pen: Pen): El => poly(id, ps, { pen, fill: 0.14, line: false });
  const pq: NameSpec[] = [
    { p: P, v: 'P', from: [K[0], K[1] + 40] },
    { p: K, v: 'Q', from: [P[0], P[1] + 40] },
  ];
  const w = [0, 1, 2, 3, 4].map((i) => tipW(s, i));
  const pale = (keep: number[]): AngSpec[] => (f.base.angs ?? []).map((a, i) => (keep.includes(i) ? a : { ...a, o: 0.35 }));
  const r = near(P, K);
  const b2 = an('b2', turnW(slideW(w[1], K), 180), '', pens[1], { r, fill: 0.5 }),
    d2 = an('d2', slideW(w[3], K), '', pens[3], { r, fill: 0.5 });
  const c2 = an('c2', slideW(w[2], P), '', pens[2], { r, fill: 0.5 }),
    e2 = an('e2', turnW(slideW(w[4], P), 180), '', pens[4], { r, fill: 0.5 });
  const c = (i: number): string => col(pens[i], names5[i]);
  b.add(eq('∠AQP', `${c(1)}+${c(3)}`), {
    label: 'B と D の角を集める',
    goal: 'B と D の角を、上の三角形へ移す',
    desc: '三角形 $BDQ$ を見る。$∠AQP$ はその **外角**だから、$∠B$ と $∠D$ の和に等しい',
    ...bd.move({ ...f.base, back: [tri('tq', [B, D, K], 'b')], names: [...f.base.names!, ...pq], angs: [...pale([1, 3]), b2, d2], alt: '三角形 BDQ に色をつけ、∠B と ∠D を、点 Q の外角に集めた図' }, [
      { id: 'b2', from: 't1', via: 'both', spin: 180, at: [0, 0.6] },
      { id: 'd2', from: 't3', via: 'slide', at: [0.4, 1] },
    ], 2400),
    quiz: quiz('三角形 $BDQ$ の外角 $∠AQP$ と等しいのは？', '$∠B+∠D$', [
      ['$∠B+∠E$', '三角形 $BDQ$ の角に、$∠E$ はふくまれていないよ'],
      ['$∠BQD$', 'それは、となりの内角。外角は、**はなれた2つの内角**の和だよ'],
      ['$∠A+∠B$', '三角形 $BDQ$ の3つの頂点を、指でたどってみよう'],
    ]),
    why: whyExt('"B"', '"D"'),
  });
  b.add(eq('∠APQ', `${c(2)}+${c(4)}`), {
    label: 'C と E の角を集める',
    goal: '同じやり方で、C と E の角も移す',
    desc: 'こんどは三角形 $CEP$。$∠APQ$ はその外角だから、$∠C$ と $∠E$ の和',
    ...bd.move({ ...f.base, back: [tri('tp', [C, E, P], 'd')], names: [...f.base.names!, ...pq], angs: [...pale([2, 4]), b2, d2, c2, e2], alt: '三角形 CEP に色をつけ、∠C と ∠E を、点 P の外角に集めた図' }, [
      { id: 'c2', from: 't2', via: 'slide', at: [0, 0.6] },
      { id: 'e2', from: 't4', via: 'both', spin: 180, at: [0.4, 1] },
    ], 2400),
    quiz: quiz('$∠APQ$ は、どの三角形の外角と見る？', '三角形 $CEP$', [
      ['三角形 $APQ$', '$∠APQ$ は、三角形 $APQ$ では**内角**だよ。となりの三角形をさがそう'],
      ['三角形 $BDQ$', 'さっき使った三角形だね。$P$ を頂点にもつ三角形をさがそう'],
    ]),
    why: why('なぜ、同じやり方が使えるの？', '星形を裏返してみると、$C$ と $E$ は、$D$ と $B$ の場所に来る。左と右で、**同じ形の図**になっているから。', [{ play: [angleScene({ ...f.base, angs: [], back: [tri('u1', [B, D, K], 'b')], alt: '三角形 BDQ に色をつけた図' }), angleScene({ ...f.base, angs: [], back: [tri('u2', [C, E, P], 'd')], alt: '三角形 CEP に色をつけた図' })], note: '左右を入れかえた三角形' }]),
  });
  b.add(eq('∠A+∠APQ+∠AQP', '180°'), {
    label: '上の三角形を見る',
    goal: '角が集まった三角形 APQ を使う',
    desc: '三角形 $APQ$ の内角の和は $180°$。この中に、5つの先の角が**ぜんぶ入っている**',
    ...bd.show({ ...f.base, back: [tri('ta', [A, P, K], 'e')], names: [...f.base.names!, ...pq], angs: [...pale([0]), b2, d2, c2, e2], alt: '三角形 APQ の3つの角に、5つの先の角が集まった図' }),
    quiz: quiz('5つの先の角が、ぜんぶ集まった三角形は？', '三角形 $APQ$', [
      ['三角形 $BDQ$', 'その三角形にあるのは、$∠B$ と $∠D$ だけだよ'],
      ['まん中の五角形', 'まん中の五角形の角は、先の角ではないよ。色のついた角が集まったのは、どこかな？'],
    ]),
    why: whyTri(),
  });
  b.add(eq(sumL, '180°'), { label: 'もとの角にもどす', goal: '5つの先の角の和の式にする', desc: '$∠APQ$ は $∠C+∠E$、$∠AQP$ は $∠B+∠D$。入れかえると、5つの先の角の和になる' });
}
/** 星形の先の角の和が 180° のわけ（まとめ・ほかの型の、なぜ？に） */
export const whyStar = (): Why => {
  const f = five([36, 40, 34, 38, 32], [], TIP);
  return why('星形の先の角の和は、なぜ 180° なの？', '三角形の外角を使うと、5つの先の角が、ぜんぶ**1つの三角形**に集まるから。', [{ play: frames(f.base, starEnd(f)), note: '上の小さな三角形に、5つの色がぜんぶ集まる' }], 'まん中の五角形の角は、先の角ではない。まぜてたさないように。');
};
/** 角が集まった最後の図 */
function starEnd(f: Five): FigSpec {
  const w = [0, 1, 2, 3, 4].map((i) => tipW(f.s, i)),
    r = near(f.P, f.Q);
  return {
    ...f.base,
    back: [poly('ta', [f.s.vs[0], f.P, f.Q], { pen: 'e', fill: 0.14, line: false })],
    angs: [...(f.base.angs ?? []), an('b2', turnW(slideW(w[1], f.Q), 180), '', TIP[1], { r, fill: 0.5 }), an('d2', slideW(w[3], f.Q), '', TIP[3], { r, fill: 0.5 }), an('c2', slideW(w[2], f.P), '', TIP[2], { r, fill: 0.5 }), an('e2', turnW(slideW(w[4], f.P), 180), '', TIP[4], { r, fill: 0.5 })],
  };
}
/** 星形五角形の図（まとめの、動かす図で使う） */
export function starFig(vs: readonly P2[], vals5: readonly string[], els: El[] = []): FigSpec {
  const s: Star = { vs: [...vs], k: 2 };
  const w = [0, 1, 2, 3, 4].map((i) => tipW(s, i));
  const [A, B, C, D, E] = s.vs,
    P = meet(A, C, B, E)!,
    K = meet(A, D, B, E)!;
  return {
    h: HS,
    back: [poly('ta', [A, P, K], { pen: 'e', fill: 0.12, line: false })],
    lines: lines(s),
    angs: [
      ...s.vs.map((_, i) => an(`t${i}`, w[i], vals5[i], TIP[i], { r: i ? 24 : 18, fill: 0.45, at: i ? { d: Math.min(68, Math.max(44, 11 / Math.tan(((w[i].a1 - w[i].a0) * Math.PI) / 360))) } : { d: 30, off: 105 } })), /* 上の先の角は、下に集まる角とぶつかるので、先の横に書く */
      an('b2', turnW(slideW(w[1], K), 180), '', TIP[1], { r: Math.min(17, near(P, K)), fill: 0.5 }),
      an('d2', slideW(w[3], K), '', TIP[3], { r: Math.min(17, near(P, K)), fill: 0.5 }),
      an('c2', slideW(w[2], P), '', TIP[2], { r: Math.min(17, near(P, K)), fill: 0.5 }),
      an('e2', turnW(slideW(w[4], P), 180), '', TIP[4], { r: Math.min(17, near(P, K)), fill: 0.5 }),
    ],
    els,
    alt: `星形五角形。先の角は ${vals5.map((v) => v.replace(/[#$]/g, '')).join('、')}。上の三角形に集まる`,
  };
}

interface S1 {
  t: '5' | '6' | '7' | '7b';
}
const starOf = (t: S1['t']): Star => (t === '5' ? { vs: star5([38, 35, 37, 33, 37]), k: 2 } : { vs: onCircle(EVEN[t]), k: t === '7b' ? 3 : 2 });
const TNAME: Record<S1['t'], string> = { '5': '星形五角形', '6': '星形六角形', '7': '星形七角形（1つとばし）', '7b': '星形七角形（2つとばし）' };
export const star: Sub<S1> = {
  kind: {
    k: 'star',
    name: '星形の角の和',
    group: '星形',
    sub: '先の角を、ぜんぶたす',
    form: '{a} の、\n先の角の和は？',
    f: [],
    o: [
      {
        name: '星の形',
        items: [
          { v: '5', t: '星形五角形' },
          { v: '6', t: '星形六角形' },
          { v: '7', t: '星形七角形（1つとばし）' },
          { v: '7b', t: '星形七角形（2つとばし）' },
        ],
      },
    ],
    ex: [vals('star', [], ['5']), vals('star', [], ['6']), vals('star', [], ['7']), vals('star', [], ['7b'])],
    note: '「1つとばし」は、頂点を1つとばして結んだ星。先の数が同じでも、和がちがう',
  },
  read: (v) => ({ t: rOpt(v, 0, ['5', '6', '7', '7b']) }),
  fig: ({ t }) => {
    const s = starOf(t);
    return angleScene({ h: HS, lines: lines(s), names: names(s), angs: tips(s, undefined, t === '5' ? TIP : undefined), alt: `${TNAME[t]}。先の角に印` });
  },
  text: ({ t }) => `${TNAME[t]}の、先の角の和`,
  ask: ({ t }) => ({ text: `図の**${TNAME[t]}**で、印をつけた ${t[0]}つの先の角の和を求めよう。` }),
  start: () => '先の角の和を求める',
  solve({ t }) {
    const b = steps(),
      bd = new Board(),
      s = starOf(t);
    if (t === '5') {
      const L = ['∠A', '∠B', '∠C', '∠D', '∠E'];
      const sumL = L.map((x, i) => col(TIP[i], x)).join('+');
      const f = five([38, 35, 37, 33, 37], [], TIP);
      b.start(eq(sumL, '"？"'), { label: '問題の図', goal: '先の角の和を求める', desc: 'ばらばらの所にある5つの角を、**1つの三角形に集める**ことを考えよう', ...bd.show(f.base) });
      gather(b, bd, f, TIP, L, sumL);
      return b.done({ answer: '$180°$', check: 'まわり方でも確かめられる。鉛筆が星をなぞって1周すると、向きは2回転する。$180°×5-360°×2=180°$', doneGoal: '5つの角が、1つの三角形に集まった' });
    }
    const base: FigSpec = { h: HS, lines: lines(s), names: names(s), angs: tips(s), alt: `${TNAME[t]}。先の角に印` };
    b.start(eq('先の角の和', '"？"'), { label: '問題の図', goal: '先の角の和を求める', desc: t === '6' ? '6つの先の角。どんな形が重なっているかを見よう' : `7つの先の角の和。${t === '7' ? '星のまわりの、小さな三角形に目をつけよう' : '鉛筆で、星を1周なぞることを考えよう'}`, ...bd.show(base) });
    if (t === '6') {
      const one = (id: string, k: number, pen: Pen): El => poly(id, [s.vs[k], s.vs[k + 2], s.vs[k + 4]], { pen, fill: 0.2, w: 3 });
      const pen6 = (i: number): Pen => (i % 2 ? 'c' : 'a');
      const angs = tips(s, undefined, [0, 1, 2, 3, 4, 5].map(pen6));
      b.add(eq('#a{∠A+∠C+∠E}', '180°'), {
        label: '1つめの三角形',
        goal: '線をたどって、三角形を見つける',
        desc: '$A$、$C$、$E$ を結ぶ線は、大きな三角形。3つの先の角は、その**内角**',
        ...bd.show({ ...base, back: [one('q1', 0, 'a')], angs: angs.map((a, i) => (i % 2 ? { ...a, o: 0.35 } : a)), alt: '星形六角形の中の三角形 ACE' }),
        quiz: quiz('$A$ から線をたどると、どんな形になる？', '三角形 $ACE$', [
          ['六角形 $ABCDEF$', '$A$ と $B$ は、線で結ばれていないよ。線の上だけをたどってみよう'],
          ['四角形 $ACDF$', '$A$ から $C$、$C$ からどこへ行けるかな？'],
        ]),
        why: whyTri(),
      });
      b.add(eq('#c{∠B+∠D+∠F}', '180°'), {
        label: '2つめの三角形',
        goal: 'のこりの3つの角も、三角形にする',
        desc: 'のこりの $B$、$D$、$F$ も、大きな三角形',
        ...bd.show({ ...base, back: [one('q1', 0, 'a'), one('q2', 1, 'c')], angs, alt: '星形六角形を、2つの三角形に分けた図' }),
      });
      b.add(eq('先の角の和', '180°×2=360°'), {
        label: '2つをたす',
        goal: '三角形2つ分の角をたす',
        desc: '6つの先の角は、三角形2つ分の内角。$180°×2=360°$',
        quiz: chooseVal('先の角の和は？', '$360°$', [
          ['$180°$', 'それは、三角形1つ分だよ'],
          ['$720°$', 'それは、六角形の内角の和。星の**先の角**だけをたそう'],
        ]),
        why: why('なぜ、先の角だけで三角形になるの？', '星形六角形は、三角形を2つ、向きをかえて重ねた形。だから、先の角は、ちょうど三角形の角。', [{ fig: angleScene({ h: HS, lines: lines(s), back: [one('q1', 0, 'a'), one('q2', 1, 'c')], alt: '2つの三角形を重ねた図' }) }]),
      });
      return b.done({ answer: '$360°$', check: 'まわりの小さな三角形は 6つ。角をぜんぶたして $180°×6$、まん中の六角形の外角 2組分 $360°×2$ をひいても、$1080°-720°=360°$', doneGoal: '三角形2つ分の角だった' });
    }
    if (t === '7') {
      /* まん中の七角形の頂点：となりあう2本の線の交点 */
      const X7 = s.vs.map((_, i) => meet(s.vs[i], s.vs[(i + 2) % 7], s.vs[(i + 6) % 7], s.vs[(i + 1) % 7])!);
      const small: El[] = s.vs.map((v, i) => poly(`q${i}`, [v, X7[i], X7[(i + 1) % 7]], { pen: ringPen(i, 7), fill: 0.2, line: false }));
      const baseAng = (on: number): AngSpec[] => s.vs.flatMap((v, i) => [an(`u${i}`, wedge(v, X7[i], X7[(i + 1) % 7]), '', 'e', { r: 11, fill: 0.55, o: on }), an(`w${i}`, wedge(v, X7[(i + 1) % 7], X7[i]), '', 'e', { r: 11, fill: 0.55, o: on })]);
      b.add(eq('小さな三角形の角ぜんぶ', '180°×7=1260°'), {
        label: '小さな三角形を見る',
        goal: '先の角をふくむ三角形を、7つ見つける',
        desc: '先の角1つにつき、小さな三角形が1つ。7つ分の角の和は $1260°$',
        ...bd.show({ ...base, back: small, alt: '星形七角形のまわりの、7つの小さな三角形に色をつけた図' }),
        ms: 1800,
        quiz: chooseVal('7つの小さな三角形の角を、ぜんぶたすと？', '$180°×7$', [
          ['$180°×(7-2)$', 'それは、七角形の内角の和。いまは、小さな**三角形が7つ**だよ'],
          ['$360°×7$', '三角形1つの内角の和は、何度だったかな？'],
        ]),
        why: whyTri(),
      });
      b.add(eq('#e{"いらない角"}', '360°×2=720°'), {
        label: 'いらない角を見つける',
        goal: '先の角ではない角の和を調べる',
        desc: '赤い角は、まん中の七角形の **外角**。どの頂点にも2つずつあるから、外角の和 $360°$ が**2組**',
        ...bd.show({ ...base, back: small.map((e) => ({ ...e, o: 0.5 }) as El), angs: [...tips(s, undefined, undefined, () => 0.4), ...baseAng(1)], alt: 'まん中の七角形の外角に、赤い印をつけた図' }),
        ms: 1800,
        quiz: quiz('赤い角は、まん中の七角形の、何にあたる？', '外角が2組分', [
          ['内角', '七角形の**外**にある角だよ。辺をのばした線の間にあるね'],
          ['外角が1組分', '1つの頂点に、赤い角はいくつある？'],
        ]),
        why: whyWalk(7, '六角形の例。'),
      });
      b.add(eq('先の角の和', '1260°-#e{720°}=540°'), {
        label: 'いらない角をひく',
        goal: '先の角だけをのこす',
        desc: '三角形の角ぜんぶから、赤い角をひくと、先の角だけがのこる',
        ...bd.show({ ...base, back: small }),
        quiz: chooseVal('先の角の和は？', '$540°$', [
          ['$900°$', '赤い角は、外角の和 $360°$ の**2組**分だよ'],
          ['$1260°$', 'そこから、先の角ではない赤い角をひくよ'],
          ['$180°$', 'それは、星形五角形のときの和。星の形がちがうと、和も変わるよ'],
        ]),
      });
      return b.done({ answer: '$540°$', check: '同じやり方で星形五角形を求めると、$180°×5-360°×2=180°$。知っている答えと合っている', doneGoal: 'いらない角をひいて求めた' });
    }
    /* 鉛筆は先の外がわにはみ出すので、星を少し小さくして、場所をあける */
    const mini: Star = { ...s, vs: s.vs.map((p): P2 => [C0[0] + (p[0] - C0[0]) * 0.7, C0[1] + (p[1] - C0[1]) * 0.7]) };
    const ring = mini.vs.map((_, i) => mini.vs[(i * 3) % 7]);
    const at = (u: number, h = HS): FigSpec => pencilFig(ring, u, { h, at: [40, 200], alt: '鉛筆が、星形七角形を1周なぞる図' });
    b.add(eq('#c{"曲がる角"}', '180°-先の角'), {
      label: '1つの先で曲がる角',
      goal: '鉛筆が、先で何度曲がるかを見る',
      desc: '辺をまっすぐのばした線から、次の辺まで曲がる。先の角と合わせて、一直線の $180°$',
      ...bd.show({ ...at(1 - 1e-6), names: names(mini) }),
      ms: 1600,
      quiz: chooseVal('先の角が $30°$ なら、鉛筆は何度曲がる？', '$150°$', [
        ['$30°$', 'まっすぐ進むなら $0°$。とがった先では、ほとんど後ろを向くよ'],
        ['$330°$', '先の角と、曲がる角を合わせると、一直線だよ'],
      ]),
      why: why('なぜ、180° からひくの？', '多角形の外角と同じ。のばした線と次の辺の間の角が「曲がる角」で、先の角（内角）と合わせると、一直線になる。', [{ fig: angleScene(at(1 - 1e-6)), note: '色のついた角が、曲がる角' }]),
    });
    b.add(eq('#c{"曲がる角の和"}', '360°×3=1080°'), {
      label: '1周で何回転するか',
      goal: '星を1周すると、向きが何回転するか数える',
      desc: '七角形なら1回転。この星は、先がとがっているので、1周する間に向きが **3回転**する',
      ...bd.show({ ...at(7 - 1e-6), names: names(mini) }),
      ms: 2600,
      quiz: quiz('星を1周する間に、鉛筆の向きは何回転する？', '3回転', [
        ['1回転', '1回転になるのは、七角形のまわりを1周するとき。この星では、1つの先で、ほとんど後ろを向くよ'],
        ['2回転', '1つの先で、だいたい $150°$ 曲がる。先は7つあるから、合わせるとどのくらいかな？'],
        ['7回転', '先は7つあるけれど、1つの先で、1回転もするかな？'],
      ]),
      why: why('なぜ、3回転なの？', '鉛筆を動かして、向きが変わった角をたしていくと分かる。頂点を**2つとばし**で進むので、中心のまわりを3回まわって、もとにもどる。', [{ play: frames(...[1, 2, 3, 4, 5, 6, 7].map((u) => at(u - 1e-6))), ms: 900, note: '左上の数が、ここまでに向きを変えた角。もどると $1080°$（3回転）' }]),
    });
    b.group({
      label: '先の角の和を出す',
      goal: '一直線7つ分から、曲がる角をひく',
      desc: '先の角と曲がる角をぜんぶたすと $180°×7$。そこから、曲がる角の和をひく',
      quiz: chooseVal('先の角の和を求める式は？', '$180°×7-1080°$', [
        ['$180°×(7-2)-1080°$', '先は7つ。先の角と曲がる角を合わせると、一直線が**7つ分**だよ'],
        ['$180°×7-360°$', 'この星では、1周で3回転したね'],
      ]),
    });
    b.step(eq('先の角の和', '180°×7-1080°'), { label: 'ひき算の式にする', desc: '先の角と曲がる角をぜんぶたすと $180°×7$。そこから、曲がる角の和をひく', ...bd.show(base) });
    b.step(eq('先の角の和', '180°'), { label: '計算する', desc: '$1260°-1080°=180°$' });
    return b.done({ answer: '$180°$', check: '同じやり方で星形五角形を求めると、2回転するから $180°×5-360°×2=180°$。知っている答えと合っている', doneGoal: '回転の数から求めた' });
  },
  make: (t) => vals('star', [], [t.pick(['5', '6', '7', '7b'])]),
};

/* ======== 星形五角形の1つの角 ======== */

export const starx: Sub<{ qs: Rat[]; i: number }> = {
  kind: {
    k: 'starx',
    name: '星形の1つの角',
    group: '星形',
    sub: '星形五角形の先の角 x',
    form: '星形五角形の先の角が順に\n{0}（度）\nのとき、$∠x$ は？',
    f: [{ name: '先の角', keys: ['x', ','], ops: '.', size: 'full' }],
    ex: [vals('starx', ['x,40,35,30,38']), vals('starx', ['32,45,x,28,36']), vals('starx', ['40,25,38,x,42'])],
    note: '図の $A$ から左まわりに5つ。分からない角を $x$ にして、「,」でくぎる',
  },
  read(v) {
    if (!v.f[0]?.length) throw new UserError('先の角が空です。「x,40,35,30,38」のように、5つの角を「,」でくぎって入れてください');
    const parts = nodesStr(v.f[0]).split(',');
    if (parts.length > 1 && !parts[parts.length - 1].trim()) parts.pop();
    if (parts.length !== 5) throw new UserError(`先の角は、x をふくめて 5つ入れてください（いま ${tu(parts.length)}）`);
    if (parts.some((s) => !s.trim())) throw new UserError('「,」が続いています。間に、角の大きさを入れてください');
    const xs = parts.flatMap((s, i) => (s.trim() === 'x' ? [i] : []));
    if (xs.length !== 1) throw new UserError(xs.length ? 'x は1つだけにしてください（x が2つあると、1つに決まりません）' : '求めたい角を x にしてください。5つのうち、どれか1つだけです');
    const qs = parts.map((s, i) => (i === xs[0] ? Q(0) : rNum(nodesOf(s), `${NM[i]} の角`, { noFrac: true })));
    qs.forEach((q, i) => i !== xs[0] && checkAng(q, `${NM[i]} の角`, ''));
    const x = qsub(Q(180), sumQ(...qs));
    if (num(x) <= 0) throw new UserError(`4つの角の和が ${dt(sumQ(...qs))} です。星形の先の角の和は 180° なので、4つの和を 180° より小さくしてください`);
    qs[xs[0]] = x;
    qs.forEach((q, i) => {
      if (num(q) < 12 || num(q) > 80) throw new UserError(`${NM[i]} の角が ${dt(q)} になります。図がつぶれないように、どの先の角も 12° から 80° までにしてください`);
    });
    return { qs, i: xs[0] };
  },
  fig: (p) => angleScene(xFive(p).base),
  text: (p) => `星形五角形の先の角：${p.qs.map((q, i) => (i === p.i ? 'x' : dt(q))).join('、')}`,
  ask: () => ({ text: '図の星形五角形で、$∠x$ の大きさを求めよう。' }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      f = xFive(p),
      pens = xPens(p.i);
    const L = p.qs.map((q, i) => (i === p.i ? '∠x' : dg(q)));
    const sumL = L.map((x, i) => col(pens[i], x)).join('+');
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: 'はなれた所にある5つの角を、**1つの三角形に集める**と、和が分かる', ...bd.show(f.base) });
    gather(b, bd, f, pens, L, sumL);
    const x = p.qs[p.i];
    minus(b, {
      lhs: X,
      from: { s: '180°', q: Q(180) },
      parts: p.qs.flatMap((q, i) => (i === p.i ? [] : [{ s: col(pens[i], dg(q)), q }])),
      goal: '5つの角の和 180° から、4つをひく',
      desc: '5つの先の角の和は $180°$。分かっている4つをひいた残りが $#e{∠x}$',
      ng: [num(x) !== 90 && [M(dg(qsub(Q(360), sumQ(...p.qs.filter((_, i) => i !== p.i))))), '5つの角は、**三角形1つ**に集まったね。何度だった？']],
      end: bd.show({ ...f.base, angs: f.base.angs!.map((a, i) => (i === p.i ? { ...a, v: dg(x), bold: true } : a)) }),
    });
    return b.done({ answer: M(`∠x=${dg(x)}`), check: `5つをたすと、${M(`${p.qs.map((q) => dg(q)).join('+')}=180°`)}`, doneGoal: '∠x の大きさが分かった' });
  },
  make: (t) =>
    until(() => {
      const as = Array.from({ length: 4 }, () => (t.chance(0.5) ? t.ri(5, 10) * 5 : t.ri(24, 50)));
      const x = 180 - as.reduce((s, a) => s + a, 0);
      if (x < 22 || x > 58 || as.includes(x)) return null;
      const s: string[] = as.map(String);
      s.splice(t.ri(0, 4), 0, 'x');
      return vals('starx', [s.join(',')]);
    }),
};
function xPens(i: number): Pen[] {
  let k = 0;
  return [0, 1, 2, 3, 4].map((j) => (j === i ? 'e' : TIP[k++]));
}
const xFive = (p: { qs: Rat[]; i: number }): Five =>
  five(
    p.qs.map(num),
    p.qs.map((q, i) => (i === p.i ? 'x' : dg(q))),
    xPens(p.i),
  );
