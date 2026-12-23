/* 正三角形・正方形・平行線と組み合わせた角。角の二等分線と平行線でできる長さ。紙テープの折り返し。 */
import { Q, qadd, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { angleScene, carry, foldP, wedge, type AngSpec, type LineSpec } from '../../figure/anglefig.ts';
import { centroid, dist, lerpP, meet, mid, polar, rot, triAngles, type P2 } from '../../figure/geom.ts';
import { dim, poly, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { cm, geoFig } from './basic.ts';
import { ln, nms, place, shapeSub, type ShP, type Shape } from './chain.ts';
import { Chase, type Geo } from './chase.ts';
import { G_MIX, GOT, M, dg, dt, evenAng, half, ngd, ngv, niceAng, num, numField, rAng, rLen, rest, sumQ, twice, type Sub } from './base.ts';

const EQ: [P2, P2, P2] = triAngles(60, 60, 100);
/** 「正三角形の角は 60°」 */
const why60 = why('なぜ、正三角形の角は $60°$ なの？'.replace(/\$/g, ''), '正三角形は、**3つの辺が等しい**。どの2辺を見ても二等辺三角形だから、3つの角がぜんぶ等しい。', [
  { lines: [eq('AB=AC', '∠B=∠C', '→'), eq('BA=BC', '∠A=∠C', '→'), eq('∠A=∠B=∠C', '180°÷3=60°')], note: '底角のきまりを、2回使っている' },
], '正三角形は、二等辺三角形の特別な形。だから、二等辺三角形の性質は、ぜんぶ使える。');
/** 正三角形の角に 60° を書く */
function sixty(c: Chase, ks: string[], tri: string, o: { goal?: string; desc?: string } = {}): void {
  c.fixed(ks, 60, 'c', eq(ks.map((k) => `#c{${c.t(k)}}`).join('='), '#c{60°}'), {
    label: '正三角形の角を書く',
    goal: o.goal ?? '分かっている角を、図に書き入れる',
    desc: o.desc ?? `$△${tri}$ は正三角形。1つの角は、いつも $60°$`,
    tri,
    quiz: choose('正三角形の1つの角は、何度？', '$60°$', [
      ['$90°$', '$90°$ は、正方形の角だよ'],
      ['$45°$', '3つの等しい角をたすと、$180°$ になるね'],
      ['分からない', '3つの角が等しくて、和が $180°$。だから決まるよ'],
    ]),
    ...c.once('sixty', () => why60),
  });
}

const EQUI: Shape[] = [
  {
    v: 'in',
    t: '辺の上の点と結ぶ',
    intro: '$△ABC$ は正三角形。辺 $BC$ の上に点 $D$ をとり、$A$ と結んだ。',
    given: 'BAD',
    x: 'ADC',
    gt: '∠BAD',
    min: 8,
    max: 52,
    names: { ABC: '∠B' },
    geo(a) {
      const [A, B, C] = EQ;
      const P = place('ABCD', [A, B, C, meet(A, polar(A, 10, 240 + a), B, C)!]);
      const g = centroid([P.A, P.B, P.C]);
      return { h: 210, P, lines: [ln(P, 'AB', { tick: 1 }), ln(P, 'AC', { tick: 1 }), ln(P, 'BC'), ln(P, 'AD')], names: nms(P, { A: g, B: g, C: g, D: P.A }), alt: '正三角形 ABC と、辺 BC の上の点 D' };
    },
    desc: '書いてある角は1つだけ。でも、**正三角形の角**は分かっている',
    run(c) {
      sixty(c, ['ABC'], 'ABC');
      c.ext('ADC', 'BAD', 'ABD', 'ADB', { goal: '∠x を、△ABD の外角とみる' });
    },
    check: (a, x) => `$△ADC$ で、$∠DAC=60°-${dg(a)}=${dg(qsub(Q(60), a))}$、$∠C=60°$。たすと ${M(`${dg(x)}+${dg(qsub(Q(60), a))}+60°=180°`)}`,
    make: (t) => niceAng(t, 12, 48),
  },
  {
    v: 'ex',
    t: '辺をのばした点と結ぶ',
    intro: '$△ABC$ は正三角形。辺 $BC$ を $C$ のほうへのばした直線の上に点 $D$ をとり、$A$ と結んだ。',
    given: 'ADC',
    x: 'CAD',
    gt: '∠D',
    min: 14,
    max: 48,
    names: { ADC: '∠D', ACB: '∠ACB' },
    geo(a) {
      const [A, B, C] = EQ;
      const P = place('ABCD', [A, B, C, meet(A, polar(A, 10, -a), B, C)!], { x0: 30, y0: 28, x1: 313, y1: 184 });
      return { h: 208, P, lines: [ln(P, 'AB', { tick: 1 }), ln(P, 'AC', { tick: 1 }), ln(P, 'BC', { tick: 1 }), ln(P, 'CD'), ln(P, 'AD')], names: nms(P, { A: P.C, B: P.D, C: P.A, D: P.B }), alt: '正三角形 ABC と、BC をのばした所の点 D' };
    },
    desc: '右の $△ACD$ の角を求める。正三角形の角が、手がかりになる',
    run(c) {
      sixty(c, ['ACB'], 'ABC');
      c.extRest('CAD', 'ACB', 'ADC', { goal: '∠ACB を、△ACD の外角とみる' });
    },
    check: (a, x) => `$∠ACD=180°-60°=120°$。$△ACD$ の内角の和は ${M(`120°+${dg(a)}+${dg(x)}=180°`)}`,
    make: (t) => niceAng(t, 16, 44),
  },
  {
    v: 'pl',
    t: '平行線と正三角形',
    intro: '$ℓ//m$ で、$△ABC$ は正三角形。頂点 $A$ と点 $P$ は $ℓ$ の上、頂点 $C$ と点 $Q$ は $m$ の上にある。',
    given: 'PAB',
    x: 'BCQ',
    gt: '∠PAB',
    min: 10,
    max: 50,
    geo: (a) => zigGeo(a, 60, 60),
    desc: '正三角形の頂点 $B$ が、2本の平行線の間にある',
    run(c, _a, b) {
      sixty(c, ['ABC'], 'ABC', { goal: '平行線の間にある角を、書き入れる' });
      auxLine(c, b);
      c.diff('RBC', 'ABC', 'ABR', { goal: '60° を、補助線で2つに分ける', pen: 'd' });
      c.alt2('BCQ', 'RBC', 'BR//m', { goal: 'もう一度、錯角で写す', quiz: choose('$∠x$ と等しい角は？', '$∠RBC$', [['$∠ABR$', '$∠ABR$ は、上の直線 $ℓ$ の角を写したものだよ'], ['$∠ABC$', '$∠ABC$ は、2つの角を合わせた大きさだよ']]) });
    },
    check: (a, x) => `2つの角をたすと ${M(`${dg(a)}+${dg(x)}=60°`)}。正三角形の角と同じになる`,
    make: (t) => niceAng(t, 14, 46),
  },
  {
    v: 'ov',
    t: '正三角形を2つ重ねる',
    intro: '$△ABC$ と $△ADE$ は、どちらも正三角形。点 $D$ は辺 $BC$ の上にある。',
    given: 'BAD',
    x: 'EDC',
    gt: '∠BAD',
    min: 10,
    max: 50,
    names: { ABC: '∠B' },
    geo(a) {
      const [A, B, C] = EQ,
        D = meet(A, polar(A, 10, 240 + a), B, C)!;
      const P = place('ABCDE', [A, B, C, D, rot(D, 60, A)]);
      return { h: 210, P, lines: [ln(P, 'AB'), ln(P, 'AC'), ln(P, 'BC'), ln(P, 'AD'), ln(P, 'DE'), ln(P, 'AE')], names: nms(P, { A: [P.A[0] + 6, P.A[1] - 40], B: P.C, C: [P.C[0] - 26, P.C[1] + 26], D: P.A, E: P.D }), back: [poly('t1', [P.A, P.B, P.C], { pen: 'g', fill: 0.08, line: false }), poly('t2', [P.A, P.D, P.E], { pen: 'c', fill: 0.08, line: false })], alt: '正三角形 ABC と正三角形 ADE が、頂点 A で重なった図。点 D は辺 BC の上' };
    },
    desc: '$60°$ の角が、2つの三角形に3つずつある。どの $60°$ を使うかを考えよう',
    run(c) {
      sixty(c, ['ABC'], 'ABC', { goal: '左がわの △ABD で、使える角をさがす' });
      c.ext('ADC', 'BAD', 'ABD', 'ADB', { goal: '△ABD の外角で、∠ADC を出す', pen: 'd' });
      c.fixed(['ADE'], 60, 'c', eq('#c{∠ADE}', '#c{60°}'), { label: 'もう1つの正三角形', goal: '△ADE の角も、書き入れる', desc: '$∠ADC$ の中に、$△ADE$ の角 $60°$ が入っている', tri: 'ADE', quiz: choose('$∠ADC$ の中に入っている角は？', '$∠ADE$ と $∠x$', [['$∠ADB$ と $∠x$', '$∠ADB$ は、$AD$ の左がわ。$∠ADC$ の外にあるよ'], ['$∠DAE$ と $∠x$', '$∠DAE$ は、頂点が $A$ の角だよ']]) });
      c.diff('EDC', 'ADC', 'ADE', { goal: '∠ADC から、60° をひく' });
    },
    check: (a) => `$∠ADB=${dg(rest(Q(60), a))}$。点 $D$ の一直線で ${M(`${dg(rest(Q(60), a))}+60°+${dg(a)}=180°`)}。じつは、$∠x$ はいつも $∠BAD$ と等しい`,
    make: (t) => niceAng(t, 14, 46),
  },
  {
    v: 'cr',
    t: '等しい長さをとって結ぶ',
    intro: '正三角形 $ABC$ の辺 $BC$、$CA$ の上に、$BD=CE$ となる点 $D$、$E$ をとる。$AD$ と $BE$ の交点を $F$ とする。',
    given: 'BAD',
    x: 'AFE',
    gt: '∠BAD',
    min: 12,
    max: 48,
    names: {},
    geo(a) {
      const [A, B, C] = EQ,
        D = meet(A, polar(A, 10, 240 + a), B, C)!,
        E = lerpP(C, A, dist(B, D) / dist(B, C));
      const P = place('ABCDEF', [A, B, C, D, E, meet(A, D, B, E)!]);
      const g = centroid([P.A, P.B, P.C]);
      return { h: 210, P, lines: [ln(P, 'AB'), ln(P, 'AC'), ln(P, 'BC'), ln(P, 'AD'), ln(P, 'BE'), { id: 'bd', a: P.B, b: P.D, tick: 2 }, { id: 'ce', a: P.C, b: P.E, tick: 2 }], names: nms(P, { A: g, B: g, C: g, D: P.A, E: P.B, F: [P.F[0], P.F[1] + 30] }), alt: '正三角形 ABC の辺 BC、CA の上に BD＝CE となる点 D、E をとり、AD と BE が F で交わる図' };
    },
    desc: '角は1つしか分からない。まず、**合同な三角形**をさがそう',
    run(c, a, b) {
      sixty(c, ['ABC', 'BCA'], 'ABC', { goal: '合同を調べるために、等しい角を書き入れる' });
      b.add([ctr('AB=BC、BD=CE、∠ABD=∠BCE'), ctr('△ABD≡△BCE')], {
        label: '合同な三角形を見つける',
        goal: 'AD と BE を辺にもつ三角形をくらべる',
        desc: '**2組の辺とその間の角**がそれぞれ等しいから、合同',
        ...c.show(['ABC', 'BCA'], { plain: true, alt: '三角形 ABD と三角形 BCE が合同' }),
        quiz: choose('$△ABD$ と合同なのは、どれ？', '$△BCE$', [
          ['$△ACD$', '$△ACD$ は、$BD$ のかわりに $DC$ が辺。同じ長さとはかぎらないよ'],
          ['$△ABF$', '$△ABF$ は、$△ABD$ の一部分だよ'],
        ]),
        why: why('なぜ、合同と言えるの？', '正三角形だから、辺も角もそろっている。そこに $BD=CE$ が加わって、3つになる。', [{ lines: [eq('AB', 'BC'), eq('BD', 'CE'), eq('∠ABD', '∠BCE=60°')], note: '2組の辺と、その間の角' }]),
      });
      c.set('CBE', a, 'a');
      b.add(eq('#a{∠CBE}', `#a{∠BAD}=#a{${dg(a)}}`), {
        label: '対応する角は等しい',
        goal: '合同から、等しい角を見つける',
        desc: '合同な三角形の、対応する角は等しい',
        ...c.show(['BAD', 'CBE']),
        quiz: choose('$∠BAD$ に対応する角は？', '$∠CBE$', [['$∠BEC$', '$△ABD≡△BCE$ の順を見よう。$A$ に対応するのは $B$ だよ'], ['$∠ABE$', '$△BCE$ の中の角を、さがそう']]),
      });
      c.diff('ABE', 'ABC', 'CBE', { goal: '60° から、∠CBE をひく', pen: 'd' });
      c.ext('AFE', 'BAF', 'ABF', 'AFB', { goal: '∠x を、△ABF の外角とみる' });
    },
    check: (a) => `$${dg(a)}$ を、ほかの大きさに変えても ${M(`${dg(a)}+(60°-${dg(a)})=60°`)}。$∠x$ は、いつも $60°$ になる`,
    make: (t) => t.ri(16, 44),
  },
  {
    v: 'bo',
    t: '2つの正三角形をならべる',
    intro: '線分 $BE$ の上に点 $C$ をとり、$BE$ の同じがわに正三角形 $ABC$ と正三角形 $DCE$ をかいた。$AE$ と $BD$ の交点を $P$ とする。',
    given: 'CBD',
    x: 'APB',
    gt: '∠CBD',
    min: 18,
    max: 40,
    names: {},
    geo(a) {
      /* ∠CBD が a になるように、右の正三角形の1辺を決める（左は 1） */
      const t = Math.tan((a * Math.PI) / 180),
        s = t / (Math.sin(Math.PI / 3) - t / 2);
      const B: P2 = [0, 0],
        C: P2 = [1, 0],
        E: P2 = [1 + s, 0],
        A = polar(B, 1, 60),
        D = polar(C, s, 60);
      const P = place('ABCDEP', [A, B, C, D, E, meet(A, E, B, D)!], { x0: 34, y0: 30, x1: 309, y1: 184 });
      return { h: 208, P, lines: [ln(P, 'AB'), ln(P, 'AC'), ln(P, 'BE'), ln(P, 'CD'), ln(P, 'DE'), ln(P, 'AE'), ln(P, 'BD')], names: nms(P, { A: P.C, B: P.A, C: [P.C[0], P.C[1] - 30], D: P.C, E: P.D, P: [P.P[0], P.P[1] + 30] }), back: [poly('t1', [P.A, P.B, P.C], { pen: 'g', fill: 0.08, line: false }), poly('t2', [P.D, P.C, P.E], { pen: 'c', fill: 0.08, line: false })], alt: '線分 BE の上の点 C をはさんで、正三角形 ABC と正三角形 DCE がならび、AE と BD が P で交わる図' };
    },
    desc: '$∠x$ は、$△PBE$ の外角。$∠PEB$ が分かればよい',
    run(c, a, b) {
      sixty(c, ['ACB', 'DCE'], 'ABC', { goal: '決まっている角を、図に書き入れる', desc: '$△ABC$ と $△DCE$ は、どちらも正三角形。1つの角は $60°$' });
      c.extRest('BDC', 'DCE', 'CBD', { goal: '△BCD で、残りの角を出す', pen: 'd' });
      b.add([ctr('AC=BC、CE=CD、∠ACE=∠BCD'), ctr('△ACE≡△BCD')], {
        label: '合同な三角形を見つける',
        goal: 'AE と BD を辺にもつ三角形をくらべる',
        desc: '**2組の辺とその間の角**がそれぞれ等しいから、合同',
        ...c.show(['BDC', 'CBD'], { alt: '三角形 ACE と三角形 BCD が合同' }),
        quiz: choose('$△BCD$ と合同なのは、どれ？', '$△ACE$', [
          ['$△ABC$', '$△ABC$ は正三角形。$△BCD$ は、3つの辺がぜんぶ等しいかな？'],
          ['$△PBE$', '$△PBE$ には、正三角形の辺が、そのまま入っているかな？'],
        ]),
        why: why('なぜ、∠ACE＝∠BCD なの？', 'どちらも、$60°$ に **同じ角**（$∠ACD$）をたした角だから。', [{ lines: [eq('∠ACE', '60°+∠ACD'), eq('∠BCD', '60°+∠ACD')], note: '左の正三角形の $60°$ と、右の正三角形の $60°$' }], '$∠ACE$ と $∠BCD$ は「共通な角」ではない。重なっているのは、一部分の $∠ACD$ だけ。'),
      });
      const e = c.q('BDC');
      c.set('AEC', e, 'd');
      b.add(eq('#d{∠AEC}', `#d{∠BDC}=#d{${dg(e)}}`), {
        label: '対応する角は等しい',
        goal: '合同から、等しい角を見つける',
        desc: '合同な三角形の、対応する角は等しい',
        ...c.show(['BDC', 'AEC']),
        quiz: choose('$∠BDC$ に対応する角は？', '$∠AEC$', [['$∠CAE$', '$△ACE≡△BCD$ の順を見よう。$D$ に対応するのは $E$ だよ'], ['$∠DEC$', '$∠DEC$ は、正三角形の角。$△ACE$ の中の角をさがそう']]),
      });
      c.drop('BDC', 'ACB', 'DCE');
      c.ext('APB', 'CBD', 'AEC', 'BPE', { goal: '∠x を、△PBE の外角とみる' });
      void a;
    },
    check: (a) => `$${dg(a)}$ を、ほかの大きさに変えても ${M(`${dg(a)}+(60°-${dg(a)})=60°`)}。$∠x$ は、いつも $60°$ になる`,
    make: (t) => t.ri(20, 38),
  },
];
export const equi: Sub<ShP> = shapeSub({
  k: 'equi',
  name: '正三角形の角',
  group: G_MIX,
  sub: '平行線・2つの正三角形など',
  shapes: EQUI,
  title: '正三角形',
  pick: (lv) => (lv <= 2 ? ['in', 'ex', 'pl', 'ov'] : ['cr', 'cr', 'bo', 'bo', 'ov']),
});

/* ---- 平行線の間に、三角形の頂点 B があるとき ---- */

/** ℓ と AB の角 c、∠B の大きさ B、頂角 A（AB＝AC なら B＝C）。B から左へ補助線 */
function zigGeo(c: number, B: number, A: number): Geo {
  const x = B - c;
  const O: P2 = [0, 0],
    a: P2 = polar(O, 1, 180 - c),
    bc = Math.sin((A * Math.PI) / 180) / Math.sin(((180 - A - B) * Math.PI) / 180);
  const C = polar(O, bc, 180 + x);
  const w = Math.max(-a[0], -C[0]);
  const P = place('BACRPQSU', [O, a, C, [-w * 0.6 - 0.35, 0], [w * 0.12, a[1]], [w * 0.12, C[1]], [-w - 0.55, a[1]], [-w - 0.55, C[1]]], { x0: 26, y0: 28, x1: 290, y1: 184 });
  return {
    h: 212,
    P,
    lines: [
      { id: 'l', a: P.S, b: P.P, ext: [0, 26], name: 'ℓ', par: 1, parAt: 0.12 },
      { id: 'm', a: P.U, b: P.Q, ext: [0, 26], name: 'm', par: 1, parAt: 0.12 },
      ln(P, 'AB'),
      ln(P, 'BC'),
      ln(P, 'AC'),
    ],
    names: [...nms(P, { A: P.B, B: P.R, C: P.B }), { p: P.P, v: 'P', from: P.C, dot: true }, { p: P.Q, v: 'Q', from: P.A, dot: true }],
    back: [poly('t1', [P.A, P.B, P.C], { pen: 'g', fill: 0.08, line: false })],
    alt: '平行な2直線の間に、三角形 ABC の頂点 B がある図',
  };
}
/** B を通る補助線をひいて、上の角を写す */
function auxLine(c: Chase, b: Builder): void {
  const g = c.g;
  c.g = { ...g, lines: [...g.lines, { id: 'aux', a: g.P.B, b: g.P.R, help: true }], names: [...g.names, { p: g.P.R, v: 'R', pen: 'b' }] };
  b.add(ctr('#b{BR}//ℓ//m'), {
    label: '平行な補助線をひく',
    goal: '折れた所の角を、平行線の角とつなげる',
    desc: '点 $B$ を通って、$ℓ$ と $m$ に**平行な線** $#b{BR}$ をひく',
    ...c.show(['ABC']),
    quiz: choose('どんな線をひくと、錯角が使える？', '$B$ を通り、$ℓ$ に平行な線', [
      ['$B$ から $ℓ$ への垂線', '錯角が使えるのは、**平行** な線どうしのときだよ'],
      ['$A$ を通り、$BC$ に平行な線', '$∠B$ を2つに分けられる線を考えよう'],
    ]),
    why: why('なぜ、補助線をひくの？', '$ℓ$ の角と $m$ の角は、はなれていて、そのままではくらべられない。補助線で $B$ に**集める**と、つながる。', [{ text: '$∠B$ の上の部分は、$ℓ$ との錯角。下の部分は、$m$ との錯角。2つを合わせると、ちょうど $∠B$ になる。' }]),
  });
  c.alt2('ABR', 'PAB', 'ℓ//BR', { goal: '上の角を、B に写す', also: ['ABC'], quiz: choose('$∠PAB$ と等しいのは？', '$∠ABR$', [['$∠RBC$', '$∠RBC$ は、下の直線 $m$ の角とつながっているよ'], ['$∠ABC$', '$∠ABC$ は、2つに分かれる前の大きさだよ']]) });
}

interface ZigP {
  A: Rat;
  c: Rat;
}
export const zig: Sub<ZigP> = {
  kind: {
    k: 'zig',
    name: '平行線の間の頂点',
    group: G_MIX,
    sub: '補助線をひく',
    form: 'ℓ と m は平行で、\nAB＝AC の二等辺三角形 ABC がある。\n∠BAC＝{0}°、\n∠PAB＝{1}° のとき、∠BCQ は？',
    f: [numField('∠BAC'), numField('∠PAB')],
    ex: [vals('zig', [40, 25]), vals('zig', [70, 30]), vals('zig', [50, 40])],
    note: '$∠PAB$ は、底角 $∠ABC$ より小さく',
  },
  read(v) {
    const A = rAng(v, 0, '∠BAC', 20, 140, 'この図がかける範囲'),
      c = rAng(v, 1, '∠PAB', 7, 75, 'この図がかける範囲'),
      x = qsub(half(rest(A)), c);
    if (num(x) <= 0) throw new UserError(`∠PAB は、底角（${dt(half(rest(A)))}）より小さくしてください`);
    if (num(x) < 6) throw new UserError('∠x が小さすぎて、図がつぶれてしまいます。∠PAB を、もう少し小さくしてください');
    return { A, c };
  },
  fig: (p, blank) => geoFig(zigGeo(num(p.c), num(half(rest(p.A))), num(p.A)), [['BAC', blank ? '①' : dg(p.A)], ['PAB', blank ? '②' : dg(p.c)]], 'BCQ'),
  text: (p) => `平行線の間の二等辺三角形：∠BAC＝${dt(p.A)}、∠PAB＝${dt(p.c)}`,
  ask: (p) => ({ text: `$ℓ//m$ で、$△ABC$ は $AB=AC$ の二等辺三角形。点 $P$ は $ℓ$ の上、点 $Q$ は $m$ の上にある。\n$∠BAC=${dg(p.A)}$、$∠PAB=${dg(p.c)}$ のとき、$∠x$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      B = half(rest(p.A));
    const c = new Chase(b, zigGeo(num(p.c), num(B), num(p.A)), { x: 'BCQ' });
    c.start({ BAC: p.A, PAB: p.c }, 'BCQ', `頂角は ${M(`#a{${dg(p.A)}}`)}。頂点 $B$ が、平行線の間で折れ曲がった形になっている`);
    c.bases('ABC', { goal: '平行線の間にある ∠B の大きさを出す' });
    c.drop('ACB');
    auxLine(c, b);
    c.diff('RBC', 'ABC', 'ABR', { goal: '∠B を、補助線で2つに分ける', pen: 'b' });
    c.alt2('BCQ', 'RBC', 'BR//m', { goal: 'もう一度、錯角で写す', quiz: choose('$∠x$ と等しい角は？', '$∠RBC$', [['$∠ABR$', '$∠ABR$ は、上の直線 $ℓ$ の角を写したものだよ'], ['$∠ABC$', '$∠ABC$ は、2つの角を合わせた大きさだよ']]) });
    const x = c.q('BCQ');
    return b.done({ answer: M(`∠x=${dg(x)}`), check: `2つの角をたすと ${M(`${dg(p.c)}+${dg(x)}=${dg(B)}`)}。底角 $∠B$ と同じになる`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const A = evenAng(t, 30, 100),
        c = niceAng(t, 14, 55),
        x = (180 - A) / 2 - c;
      return x >= 14 && x !== c && vals('zig', [A, c]);
    }),
};

/* ---- 平行線と二等辺三角形（①が1つ） ---- */

const slant = (a: number, w: number = 1.75): P2[] => {
  /* 向かい合う辺が平行な四角形 ABCD（A が左上、∠A = a）。AB の長さが 1 */
  const B: P2 = [0, 0],
    A = polar(B, 1, 180 - a);
  return [A, B, [w, 0], [A[0] + w, A[1]]];
};
const PARA: Shape[] = [
  {
    v: 'top',
    t: '頂点が平行線の上',
    intro: '$ℓ//m$ で、$△ABC$ は $AB=AC$ の二等辺三角形。頂点 $A$ と点 $P$ は $ℓ$ の上、底辺 $BC$ は $m$ の上にある。',
    given: 'PAB',
    x: 'BAC',
    gt: '∠PAB',
    min: 24,
    max: 80,
    names: { ABC: '∠B', ACB: '∠C' },
    geo(a) {
      const [A, B, C] = triAngles(a, a, 100),
        w = Math.max(60, A[1] * 0.75);
      const P = place('ABCPQSU', [A, B, C, [Math.min(B[0], A[0] - w) - 12, A[1]], [Math.max(C[0], A[0] + w) + 12, A[1]], [Math.min(B[0], A[0] - w) - 12, 0], [Math.max(C[0], A[0] + w) + 12, 0]], { x0: 22, y0: 30, x1: 310, y1: 180 });
      return { h: 208, P, lines: [{ id: 'l', a: P.P, b: P.Q, name: 'ℓ', par: 1, parAt: 0.9 }, { id: 'm', a: P.S, b: P.U, name: 'm', par: 1, parAt: 0.9 }, ln(P, 'AB', { tick: 1 }), ln(P, 'AC', { tick: 1 })], names: [...nms(P, { A: P.B.map((v, i) => (i ? v : P.A[0])) as unknown as P2, B: P.A, C: P.A }), { p: lerpP(P.P, P.A, 0.12), v: 'P', from: P.B, dot: true }], alt: '平行な2直線の間に、二等辺三角形 ABC がある図' };
    },
    desc: '$∠PAB$ は、三角形の**外**にある角。まず、三角形の中に写そう',
    run(c) {
      c.alt2('ABC', 'PAB', 'ℓ//m', { goal: '外にある角を、三角形の中へ写す', quiz: choose('$∠PAB$ と等しいのは？', '$∠B$', [['$∠BAC$', '$∠BAC$ は、$∠PAB$ のとなりの角だよ。Z の形をさがそう'], ['等しい角は無い', '平行線があるときは、錯角・同位角が等しいよ']]) });
      c.base('ABC', 'B', 'C');
      c.apex('ABC');
    },
    check: (a, x) => `点 $A$ の一直線で、左の角も右の角も ${M(dg(a))}。${M(`${dg(a)}+${dg(x)}+${dg(a)}=180°`)}`,
    make: (t) => niceAng(t, 32, 76),
  },
  {
    v: 'ad',
    t: '頂点から底辺に平行な線',
    intro: '$AB=AC$ の二等辺三角形 $ABC$ がある。頂点 $A$ を通って、底辺 $BC$ に平行な半直線 $AD$ をひいた。',
    given: 'BAC',
    x: 'CAD',
    gt: '∠BAC',
    min: 24,
    max: 120,
    names: { ABC: '∠B', ACB: '∠C' },
    geo(a) {
      const [A, B, C] = triAngles(90 - a / 2, 90 - a / 2, 100);
      const P = place('ABCD', [A, B, C, [A[0] + Math.max(75, A[1] * 0.7), A[1]]], { x0: 36, y0: 28, x1: 307, y1: 182 });
      return { h: 208, P, lines: [ln(P, 'AB', { tick: 1 }), ln(P, 'AC', { tick: 1 }), ln(P, 'BC', { par: 1, parAt: 0.8 }), ln(P, 'AD', { par: 1, parAt: 0.85 })], names: nms(P, { A: P.C, B: P.C, C: P.A, D: P.C }), alt: 'AB＝AC の三角形 ABC と、A を通って BC に平行な半直線 AD' };
    },
    desc: '$∠x$ は三角形の外の角。平行線で、三角形の中の角とつながる',
    run(c) {
      c.bases('ABC');
      c.alt2('CAD', 'ACB', 'AD//BC', { goal: '底角を、錯角で ∠x に写す', quiz: choose('$∠x$ と等しい角は？', '$∠C$', [['$∠BAC$', '$∠BAC$ は、$∠x$ のとなりの角だよ'], ['どの角とも等しくない', '$AD//BC$ だから、錯角をさがそう。Z の形だよ']]) });
    },
    check: (a, x) => `$BA$ をのばすと、同位角が $∠B=${dg(x)}$。${M(`${dg(a)}+${dg(x)}+${dg(x)}=180°`)} で、一直線になる`,
    make: (t) => evenAng(t, 30, 110),
  },
  {
    v: 'bi',
    t: '角の二等分線と平行線',
    intro: '四角形 $ABCD$ は、$AD//BC$、$AB//DC$。$∠B$ の二等分線と辺 $AD$ との交点を $E$ とする。',
    given: 'BAD',
    x: 'AEB',
    gt: '∠A',
    min: 50,
    max: 140,
    names: { BAD: '∠A' },
    geo(a) {
      const [A, B, C, D] = slant(a);
      const P = place('ABCDE', [A, B, C, D, [A[0] + 1, A[1]]]);
      const g = centroid([P.A, P.C]);
      return { h: 208, P, lines: [ln(P, 'AB'), ln(P, 'BC', { par: 1 }), ln(P, 'CD'), ln(P, 'AD', { par: 1, parAt: 0.85 }), ln(P, 'BE')], names: nms(P, { A: g, B: g, C: g, D: g, E: P.B }), alt: 'AD と BC、AB と DC が平行な四角形 ABCD で、角 B の二等分線が辺 AD と E で交わる図' };
    },
    desc: '等しい辺は、書かれていない。**等しい角**をさがして、二等辺三角形を見つけよう',
    run(c, _a, b) {
      c.set('ABE', undefined, 'c', '●');
      c.set('EBC', undefined, 'c', '●');
      b.add(eq('#c{∠ABE}', '#c{∠EBC}'), {
        label: '二等分線の印をつける',
        goal: '等しい角に、同じ印をつける',
        desc: '$BE$ は $∠B$ の二等分線。2つの ● は同じ大きさ',
        ...c.show(['ABE', 'EBC']),
        quiz: choose('$BE$ が $∠B$ の二等分線だから、等しいのは？', '$∠ABE$ と $∠EBC$', [['$AB$ と $AE$', '二等分線は、角を2つに分ける線。まず、角のことが分かるよ'], ['$AE$ と $ED$', '辺のまん中を通るとは、かぎらないよ']]),
      });
      c.set('AEB', undefined, 'e', 'x');
      b.add(eq('#e{∠x}', '#c{∠EBC}'), {
        label: '錯角も等しい',
        goal: 'AD と BC が平行なことを使う',
        desc: '$AD//BC$ の錯角だから、$∠x$ も ● と同じ大きさ',
        ...c.show(['AEB', 'EBC'], {}, [{ id: c.id('AEB'), from: c.id('EBC'), via: 'slide-turn', spin: 180 }], 2200),
        quiz: choose('$AD//BC$ から、$∠x$ と等しい角は？', '$∠EBC$', [['$∠ABE$', '$∠ABE$ は、平行線 $BC$ と $BE$ の間の角ではないよ。Z の形をさがそう'], ['$∠A$', '$∠A$ と $∠x$ は、同じ三角形の中の、べつの角だよ']]),
        why: why('なぜ、錯角は等しいの？', '平行な2直線に $BE$ が交わると、**同じ向きの角** ができる。半回転させると、ぴったり重なる。', [{ text: '$∠EBC$ を $BE$ にそってすべらせて、半回転させると $∠x$ になる。' }]),
      });
      c.find('ABE', {
        label: '二等辺三角形になる',
        line: say('$∠ABE=∠AEB$ だから、$AB=AE$ の **二等辺三角形**'),
        goal: '2つの角が等しい三角形を見つける',
        desc: '$∠ABE$ と $∠x$ は、どちらも ● と等しい。**2つの角が等しい**から、$AB=AE$ の二等辺三角形',
        quiz: choose('$∠ABE=∠AEB$ だから、等しい辺は？', '$AB$ と $AE$', [['$AB$ と $BE$', '等しい角の **向かい** にある辺を見よう。$∠AEB$ の向かいは $AB$ だよ'], ['$AE$ と $BE$', '$∠ABE$ の向かいは $AE$、$∠AEB$ の向かいは、どの辺かな']]),
        why: why('なぜ、角が等しいと、辺も等しいの？', '**2つの角が等しい三角形は、二等辺三角形**。残りの角を2等分する線で折ると、左右がぴったり重なる。', [{ lines: [eq('∠ABE=∠AEB', 'AB=AE', '→')], note: '底角のきまりの「逆」' }], '等しい辺は、等しい角の**向かいの辺**。どの2辺かを、取りちがえないように。'),
      });
      c.bases('ABE', { why: null });
    },
    check: (a, x) => `$AD//BC$ だから、$∠B=180°-${dg(a)}=${dg(rest(a))}$。その半分は ${M(dg(x))} で、$∠x$ と同じ`,
    make: (t) => evenAng(t, 60, 130),
  },
  {
    v: 'pq',
    t: 'となりの角の二等分線',
    intro: '四角形 $ABCD$ は、$AD//BC$、$AB//DC$。$∠A$ の二等分線と $∠B$ の二等分線の交点を $P$ とする。',
    given: 'BAD',
    x: 'APB',
    gt: '∠A',
    min: 60,
    max: 130,
    names: { BAD: '∠A', ABC: '∠B' },
    geo(a) {
      const [A, B, C, D] = slant(a, 1.6);
      const P = place('ABCDP', [A, B, C, D, mid(A, [1, 0])]);
      const g = centroid([P.A, P.C]);
      const far = (p: P2): P2 => lerpP(p, P.P, 1.3);
      return { h: 210, P, lines: [ln(P, 'AB'), ln(P, 'BC', { par: 1, parAt: 0.85 }), ln(P, 'CD'), ln(P, 'AD', { par: 1, parAt: 0.85 }), { id: 'ap', a: P.A, b: far(P.A) }, { id: 'bp', a: P.B, b: far(P.B) }], names: nms(P, { A: g, B: g, C: g, D: g, P: P.A.map((v, i) => (i ? P.P[1] : v)) as unknown as P2 }), alt: '向かい合う辺が平行な四角形 ABCD で、角 A と角 B の二等分線が P で交わる図' };
    },
    desc: '$∠x$ は $△ABP$ の角。$∠A$ の半分と、$∠B$ の半分が分かればよい',
    run(c, a, b) {
      const B = rest(a);
      c.set('ABC', B, 'c');
      b.add(eq('#c{∠B}', `180°-#a{∠A}=#c{${dg(B)}}`), {
        label: '平行線から ∠B を出す',
        goal: 'となり合う2つの角の、和を考える',
        desc: '$AD//BC$ だから、$∠A$ と $∠B$ の和は $180°$（$∠A$ の外角と $∠B$ が、同位角で等しいため）',
        ...c.show(['BAD', 'ABC']),
        quiz: choose('$AD//BC$ のとき、$∠A$ と $∠B$ の関係は？', 'たすと $180°$', [['等しい', '図を見ると、大きさがちがうね。$∠A$ の外角と $∠B$ が、同位角になるよ'], ['たすと $360°$', '四角形の4つの角の和が $360°$。2つだけなら？']]),
        why: why('なぜ、たすと 180° になるの？', '$BA$ を $A$ の先へのばすと、$∠A$ の **外角** ができる。それは $∠B$ と同位角で、等しい。', [{ lines: [eq('∠A+"外角"', '180°'), eq('"外角"', '∠B'), eq('∠A+∠B', '180°')] }]),
      });
      c.drop('BAD', 'ABC');
      const h1 = half(a),
        h2 = half(B);
      c.set('BAP', h1, 'a');
      c.set('ABP', h2, 'c');
      b.add([eq('#a{∠BAP}', `${dg(a)}÷2=#a{${dg(h1)}}`), eq('#c{∠ABP}', `${dg(B)}÷2=#c{${dg(h2)}}`)], {
        label: '2つとも、半分にする',
        goal: '二等分線で、角を半分にする',
        desc: `$△ABP$ の2つの角が、${M(dg(h1))} と ${M(dg(h2))} に決まる`,
        ...c.show(['BAP', 'ABP']),
        quiz: choose('$∠BAP$ と $∠ABP$ の和は？', '$90°$', [['$180°$', '半分にする前の和が $180°$ だよ'], ['$60°$', '$∠A+∠B=180°$ を、半分にすると？']]),
        why: why('なぜ、和が 90° になるの？', '全体の和が $180°$。**どちらも半分**にするから、和も半分になる。', [{ lines: [eq('∠A+∠B', '180°'), eq('∠A÷2+∠B÷2', '90°')], note: 'もとの角の大きさが何度でも、同じになる' }]),
      });
      c.third('ABP', 'APB', { goal: '△ABP の内角の和から、∠x を出す' });
    },
    check: () => '$∠A$ と $∠B$ の和はいつも $180°$。半分どうしの和は $90°$ だから、$∠x$ も**いつも** $90°$。4つの角の二等分線で囲まれた四角形は、4つの角がぜんぶ $90°$ の**長方形**になる',
    make: (t) => evenAng(t, 64, 124),
  },
];
export const para: Sub<ShP> = shapeSub({
  k: 'para',
  name: '平行線と二等辺三角形',
  group: G_MIX,
  sub: '錯角・角の二等分線',
  shapes: PARA,
  title: '平行線',
  pick: (lv) => (lv <= 2 ? ['top', 'top', 'ad', 'ad'] : ['bi', 'pq', 'bi']),
});

/* ================= 正方形と正三角形 ================= */

interface SqP {
  side: 'i' | 'o';
  ask: 'b' | 'e' | 'd';
}
const SQX = { b: 'BAE', e: 'AED', d: 'EAD' } as const;
const sqAns = (p: SqP): number => (p.side === 'i' ? { b: 75, d: 15, e: 150 } : { b: 15, d: 75, e: 30 })[p.ask];
function sqGeo(p: SqP): Geo {
  const s = p.side === 'i' ? 1 : -1;
  const P = place('ABCDE', [[0, 1], [0, 0], [1, 0], [1, 1], [0.5, (s * Math.sqrt(3)) / 2]], { x0: 60, y0: 26, x1: 283, y1: p.side === 'i' ? 190 : 206 });
  const g = mid(P.A, P.C);
  return {
    h: p.side === 'i' ? 214 : 230,
    P,
    back: [poly('sq', [P.A, P.B, P.C, P.D], { pen: 'g', fill: 0.08, line: false }), poly('et', [P.E, P.B, P.C], { pen: 'c', fill: 0.12, line: false })],
    lines: [ln(P, 'AB', { tick: 1 }), ln(P, 'BC', { tick: 1 }), ln(P, 'CD', { tick: 1 }), ln(P, 'AD', { tick: 1 }), ln(P, 'BE', { tick: 1 }), ln(P, 'CE', { tick: 1 }), ln(P, 'AE'), ln(P, 'DE')],
    names: nms(P, { A: g, B: p.side === 'i' ? g : [P.B[0] + 40, P.B[1] + 20], C: p.side === 'i' ? g : [P.C[0] - 40, P.C[1] + 20], D: g, E: p.side === 'i' ? [P.E[0], P.E[1] - 60] : g }),
    alt: `正方形 ABCD と、その${p.side === 'i' ? '内' : '外'}がわにかいた正三角形 EBC`,
  };
}
export const sq: Sub<SqP> = {
  kind: {
    k: 'sq',
    name: '正方形と正三角形',
    group: G_MIX,
    sub: '数が無くても角が決まる',
    form: '正方形 ABCD の{a}に、\nBC を1辺とする正三角形 EBC をかく。\n{b} の大きさは？',
    f: [],
    o: [
      { name: '正三角形の場所', items: [{ v: 'i', t: '内がわ' }, { v: 'o', t: '外がわ' }] },
      { name: '求める角', items: [{ v: 'b', t: '∠BAE' }, { v: 'd', t: '∠EAD' }, { v: 'e', t: '∠AED' }] },
    ],
    ex: [vals('sq', [], ['i', 'b']), vals('sq', [], ['i', 'e']), vals('sq', [], ['o', 'b']), vals('sq', [], ['o', 'e'])],
  },
  read: (v) => ({ side: rOpt(v, 0, ['i', 'o'] as const), ask: rOpt(v, 1, ['b', 'd', 'e'] as const) }),
  fig: (p) => geoFig(sqGeo(p), [], SQX[p.ask]),
  text: (p) => `正方形と${p.side === 'i' ? '内' : '外'}がわの正三角形：∠${SQX[p.ask]}`,
  ask: (p) => ({ text: `正方形 $ABCD$ の**${p.side === 'i' ? '内がわ' : '外がわ'}**に、辺 $BC$ を1辺とする正三角形 $EBC$ をかいた。\n$∠x$（$∠${SQX[p.ask]}$）の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      inn = p.side === 'i',
      c = new Chase(b, sqGeo(p), { x: SQX[p.ask] });
    c.start({}, SQX[p.ask], '数は1つも書いていない。でも、正方形の角は $90°$、正三角形の角は $60°$ と分かっている');
    const B = Q(inn ? 30 : 150);
    c.set('ABC', Q(90), 'a');
    c.set('EBC', Q(60), 'c');
    b.add([eq('#a{∠ABC}', '#a{90°}'), eq('#c{∠EBC}', '#c{60°}')], {
      label: '決まった角を書き入れる',
      goal: '正方形と正三角形の角を、図に書く',
      desc: '点 $B$ に、$90°$ と $60°$ の角が集まっている',
      ...c.show(['ABC', 'EBC']),
      quiz: choose('$∠ABC$ と $∠EBC$ の大きさは？', '$90°$ と $60°$', [['$90°$ と $45°$', '$△EBC$ は、正三角形だよ'], ['$60°$ と $60°$', '$∠ABC$ は、正方形の角だよ']]),
      why: why60,
    });
    c.drop('ABC', 'EBC');
    c.set('ABE', B, 'd');
    b.add(eq('#d{∠ABE}', `#a{90°}${inn ? '-' : '+'}#c{60°}=#d{${dg(B)}}`), {
      label: '∠ABE を求める',
      goal: '△ABE の、1つの角を出す',
      desc: inn ? '正三角形が内がわにあるから、$90°$ から $60°$ を**ひく**' : '正三角形が外がわにあるから、$90°$ と $60°$ を**たす**',
      ...c.show(['ABE']),
      quiz: choose('$∠ABE$ を求める式は？', inn ? '$90°-60°$' : '$90°+60°$', [[inn ? '$90°+60°$' : '$90°-60°$', inn ? '$BE$ は、$∠ABC$ の内がわにあるよ' : '$BE$ は、正方形の外にあるよ。2つの角がとなりどうしだね'], ['$180°-90°-60°$', '一直線の角ではないよ。$∠ABC$ と $∠EBC$ の位置を見よう']]),
      why: why('たすの？　ひくの？', `図で、$∠EBC$ が $∠ABC$ の **${inn ? '中' : '外'}** にあるかどうかで決まる。`, [{ fig: geoFig(sqGeo({ ...p, side: 'i' }), [['ABC', '', 'a'], ['EBC', '60°', 'c']], 'ABE'), note: '内がわのとき：$90°-60°=30°$' }, { fig: geoFig(sqGeo({ ...p, side: 'o' }), [['ABC', '90°', 'a'], ['EBC', '60°', 'c']], 'BAE'), note: '外がわのとき：$90°+60°=150°$' }], '図がかわると、たし算とひき算が入れかわる。'),
    });
    c.find('BAE', {
      label: '二等辺三角形を見つける',
      goal: '正方形と正三角形の、共通の辺を使う',
      desc: '$BC$ は、正方形の辺でもあり、正三角形の辺でもある。だから $BA=BC=BE$',
      quiz: choose('$△ABE$ は、どんな三角形？', '$BA=BE$ の二等辺三角形', [['$AB=AE$ の二等辺三角形', '$AE$ は、正方形の辺でも、正三角形の辺でもないよ'], ['直角三角形', '$90°$ の角は、無いね。辺の長さをくらべてみよう'], ['正三角形', `$∠ABE$ は ${M(dg(B))} だよ`]]),
      why: why('なぜ、BA＝BE と言えるの？', '正方形の4つの辺は等しい。正三角形の3つの辺も等しい。$BC$ が、**両方に入っている**から。', [{ lines: [eq('BA', 'BC'), eq('BC', 'BE'), eq('BA', 'BE')] }]),
    });
    c.bases('BAE', { pen: 'c' });
    if (p.ask !== 'b') {
      const r = Q(inn ? 15 : 75);
      c.drop('ABE', 'AEB');
      c.set('EAD', r, p.ask === 'd' ? 'e' : 'a');
      b.add(eq(p.ask === 'd' ? '#e{∠x}' : '#a{∠EAD}', `90°-#c{${dg(c.q('BAE'))}}=#${p.ask === 'd' ? 'e' : 'a'}{${dg(r)}}`), {
        label: '正方形の角からひく',
        goal: '∠BAD＝90° の、残りの角を出す',
        desc: `正方形の角 $∠BAD$ は $90°$。そこから $∠BAE$ をひく`,
        ...c.show(['BAE', 'EAD']),
        quiz: choose('$∠EAD$ の大きさは？', M(dg(r)), ngd(r, [[Q(105), '$∠BAD$ は $90°$。そこからの残りだよ'], [Q(30), '$∠BAE$ を、$90°$ からひいてみよう'], [Q(45), '$AE$ は、正方形の角を2等分しているとはかぎらないよ']])),
      });
      if (p.ask === 'e') {
        c.drop('BAE');
        c.set('EDA', r, 'a');
        b.add(eq('#a{∠EDA}', `#a{∠EAD}=#a{${dg(r)}}`), {
          label: '右がわも同じ',
          goal: '左右が同じ形であることを使う',
          desc: '右の $△DCE$ も、左の $△ABE$ と同じ形。だから、$∠EDA$ も同じ大きさ',
          ...c.show(['EAD', 'EDA'], { tri: 'EAD' }),
          quiz: choose('$△EAD$ は、どんな三角形？', '$EA=ED$ の二等辺三角形', [['$AE=AD$ の二等辺三角形', '左右が同じ形なので、$EA$ と $ED$ が等しくなるよ'], ['正三角形', `$∠EAD$ は ${M(dg(r))}。$60°$ ではないね`]]),
          why: why('なぜ、右も同じ大きさなの？', '$△ABE$ と $△DCE$ は、**2組の辺とその間の角**がそれぞれ等しいから合同。', [{ lines: [eq('AB', 'DC'), eq('BE', 'CE'), eq('∠ABE', `∠DCE=${dg(B)}`)] }]),
        });
        c.apex('EAD', { goal: '△EAD の内角の和から、∠x を出す' });
      }
    }
    const x = sqAns(p);
    const chk = { b: `$△ABE$ の内角の和は ${M(`${dg(B)}+${dg(half(rest(B)))}+${dg(half(rest(B)))}=180°`)}`, d: `点 $A$ で ${M(`${dg(90 - x)}+${dg(x)}=90°`)}。正方形の角になる`, e: inn ? '点 $E$ のまわりで $75°+60°+75°+150°=360°$。ちょうど1まわりになる' : '点 $E$ で $15°+30°+15°=60°$。正三角形の角と同じになる' }[p.ask];
    return b.done({ answer: M(`∠x=${dg(x)}`), check: chk, doneGoal: GOT });
  },
  make: (t) => vals('sq', [], [t.pick(['i', 'i', 'o']), t.pick(['b', 'd', 'e'])]),
};

/* ================= 角の二等分線と平行線でできる長さ ================= */

interface LenP {
  ab: Rat;
  ad: Rat;
  ask: 'e' | 'd';
}
function lenGeo(p: LenP): Record<string, P2> {
  const k = Math.min(3.2, Math.max(1.16, num(p.ad) / num(p.ab)));
  const [A, B, C, D] = slant(112, k);
  /* 図の E は、AB＝AE になる所 */
  return place('ABCDE', [A, B, C, D, [A[0] + 1, A[1]]], { x0: 44, y0: 38, x1: 299, y1: 176 });
}
function lenFig(p: LenP, st: number, blank = false): Scene {
  const P = lenGeo(p),
    g = centroid([P.A, P.C]);
  const mk = (id: string, k: string, on: number): AngSpec[] => (st >= on ? [{ id, w: wedge(P[k[0]], P[k[1]], P[k[2]]), v: '●', pen: 'a', ...(st === on ? { hot: true } : {}) }] : []);
  const de = qsub(p.ad, p.ab);
  const els: El[] = [
    dim('dad', P.A, P.D, blank ? '②' : cm(p.ad), { off: 26, pen: 'k', size: 14 }),
    txt('tab', mid(P.A, P.B), blank ? '①' : cm(p.ab), { dx: -26, size: 14, pen: st >= 3 ? 'b' : 'k' }),
    ...(st >= 4 ? [txt('tae', mid(P.A, P.E), cm(p.ab), { dy: 15, size: 14, pen: 'b', bold: p.ask === 'e' })] : []),
    ...(st >= 5 ? [txt('tde', mid(P.E, P.D), cm(de), { dy: 15, size: 14, pen: 'e', bold: true })] : []),
  ];
  const big = st >= 3;
  return angleScene({
    h: 214,
    back: big ? [poly('tri', [P.A, P.B, P.E], { pen: 'b', fill: 0.14, line: false })] : [],
    lines: [
      ln(P, 'AB', big ? { pen: 'b', w: 4 } : {}),
      ln(P, 'BC', { par: 1, parAt: 0.8 }),
      ln(P, 'CD'),
      { id: 'ae', a: P.A, b: P.E, ...(big ? { pen: 'b' as const, w: 4 } : {}) },
      { id: 'ed', a: P.E, b: P.D, ...(st >= 5 ? { pen: 'e' as const, w: 4 } : p.ask === 'd' ? { pen: 'e' as const } : {}) },
      ln(P, 'BE'),
    ],
    angs: [...mk('a1', 'ABE', 1), ...mk('a2', 'EBC', 1), ...mk('a3', 'AEB', 2)],
    names: nms(P, { A: g, B: g, C: g, D: g, E: P.B }),
    els,
    alt: `AD と BC、AB と DC が平行な四角形 ABCD。角 B の二等分線と AD の交点が E。AB は ${plain(cm(p.ab))}、AD は ${plain(cm(p.ad))}`,
  });
}
export const lenQ: Sub<LenP> = {
  kind: {
    k: 'len',
    name: '二等分線でできる長さ',
    group: G_MIX,
    sub: '平行線と角の二等分線',
    form: 'AD // BC、AB // DC の四角形 ABCD で、\n∠B の二等分線と AD の交点を E とする。\nAB＝{0} cm、AD＝{1} cm のとき、\n{a} の長さは？',
    f: [numField('AB の長さ'), numField('AD の長さ')],
    o: [{ name: '求める長さ', items: [{ v: 'd', t: 'DE' }, { v: 'e', t: 'AE' }] }],
    ex: [vals('len', [5, 8], ['d']), vals('len', [6, 10], ['e']), vals('len', ['4.5', 7], ['d'])],
    note: '$AD$ は、$AB$ より長く',
  },
  read(v) {
    const ab = rLen(v, 0, 'AB の長さ'),
      ad = rLen(v, 1, 'AD の長さ');
    if (num(ad) <= num(ab)) throw new UserError('AD は、AB より長くしてください（二等分線が、辺 AD と交わるようにするため）');
    return { ab, ad, ask: rOpt(v, 0, ['d', 'e'] as const) };
  },
  fig: (p, blank) => lenFig(p, 0, blank),
  text: (p) => `角の二等分線と平行線：${p.ask === 'd' ? 'DE' : 'AE'} の長さ`,
  ask: (p) => ({ text: `四角形 $ABCD$ は、$AD//BC$、$AB//DC$。$∠B$ の二等分線と辺 $AD$ との交点を $E$ とする。\n$AB=${cm(p.ab)}$、$AD=${cm(p.ad)}$ のとき、$${p.ask === 'd' ? 'DE' : 'AE'}$ の長さを求めよう。` }),
  start: (p) => `${p.ask === 'd' ? 'DE' : 'AE'} の長さを求める`,
  solve(p) {
    const b = steps(),
      t = p.ask === 'd' ? 'DE' : 'AE',
      de = qsub(p.ad, p.ab);
    b.start(eq(`#e{${t}}`, '"？"'), { label: '問題の図', goal: `${t} の長さを求める`, desc: '$AE$ の長さが分かれば、$DE$ も分かる。$AE$ をふくむ**三角形**を見よう', fig: lenFig(p, 0) });
    b.add(eq('#a{∠ABE}', '#a{∠EBC}'), {
      label: '二等分線の印をつける',
      goal: '等しい角に、同じ印をつける',
      desc: '$BE$ は $∠B$ の二等分線。2つの角は等しい',
      fig: lenFig(p, 1),
      quiz: choose('二等分線から、すぐに言えることは？', '$∠ABE=∠EBC$', [['$AE=DE$', '二等分線は、**角** を2つに分ける線。辺のまん中を通るとはかぎらないよ'], ['$BE⊥AD$', '直角になるのは、特別な場合だけだよ']]),
      why: why('なぜ、長さの問題で角を見るの？', '**等しい角** が2つある三角形を見つければ、**等しい辺** が見つかるから。', [{ lines: [eq('"等しい角"', '"等しい辺"', '→')], note: '$AE$ と同じ長さの辺を、角からさがす作戦' }]),
    });
    b.add(eq('#a{∠AEB}', '#a{∠EBC}'), {
      label: '錯角に印をつける',
      goal: '平行線から、等しい角をもう1つ見つける',
      desc: '$AD//BC$ だから、錯角は等しい。3つめの ● がついた',
      fig: lenFig(p, 2),
      tween: (() => {
        const s0 = lenFig(p, 1),
          s1 = lenFig(p, 2);
        return carry(s0, s1, [{ id: 'a3', from: 'a2', via: 'slide-turn', spin: 180 }]);
      })(),
      ms: 2200,
      quiz: choose('$AD//BC$ から、$∠EBC$ と等しい角は？', '$∠AEB$', [['$∠A$', '$∠EBC$ は、$BE$ と $BC$ の間の角。$BE$ をはさんだ反対がわを見よう'], ['$∠DEB$', '$∠DEB$ は $∠EBC$ と同じがわ。錯角は、Z の形だよ']]),
      why: why('なぜ、錯角は等しいの？', '平行な2直線に $BE$ が交わると、**同じ向きの角** ができる。半回転させると、ぴったり重なる。', [{ fig: lenFig(p, 2), note: '$∠EBC$ を、$BE$ にそってすべらせて半回転' }]),
    });
    b.add([eq('∠ABE', '∠AEB'), eq('#b{AB}', '#b{AE}')], {
      label: '二等辺三角形になる',
      goal: '2つの角が等しい三角形を見つける',
      desc: '$△ABE$ は、2つの角が等しい。だから $AB=AE$ の**二等辺三角形**',
      fig: lenFig(p, 3),
      quiz: choose('$∠ABE=∠AEB$ だから、等しい辺は？', '$AB$ と $AE$', [['$AB$ と $BE$', '等しい角の **向かい** の辺を見よう。$∠AEB$ の向かいは $AB$ だよ'], ['$AE$ と $BE$', '$∠ABE$ の向かいは $AE$。$∠AEB$ の向かいは？']]),
      why: why('なぜ、角が等しいと、辺も等しいの？', '**2つの角が等しい三角形は、二等辺三角形**。頂点 $A$ の角を2等分する線で折ると、左右がぴったり重なる。', [{ lines: [eq('∠ABE=∠AEB', 'AB=AE', '→')] }], '等しい辺は、等しい角の**向かいの辺**。'),
    });
    b.add(eq(p.ask === 'e' ? '#e{AE}' : '#b{AE}', `AB=${p.ask === 'e' ? '#e' : '#b'}{${cm(p.ab)}}`), {
      label: 'AE の長さが分かる',
      goal: '等しい辺の長さを写す',
      desc: `$AB$ と同じ長さだから、$AE=${cm(p.ab)}$`,
      fig: lenFig(p, 4),
      quiz: choose('$AE$ の長さは？', M(cm(p.ab)), ngv(p.ab, [[cm(half(p.ad)), half(p.ad), '$E$ は、$AD$ のまん中とはかぎらないよ'], [cm(p.ad), p.ad, 'それは、$AD$ ぜんたいの長さだよ'], [cm(de), de, '$AE$ と等しいのは、どの辺だったかな']])),
    });
    if (p.ask === 'e') return b.done({ answer: M(`AE=${cm(p.ab)}`), check: `$AE=${cm(p.ab)}$ は、$AD=${cm(p.ad)}$ より短い。$E$ は、たしかに辺 $AD$ の上にある`, doneGoal: 'AE の長さが分かった' });
    b.add([eq('#e{DE}', 'AD-AE'), eq('#e{DE}', `${nMx(p.ad, true)}-#b{${nMx(p.ab, true)}}=#e{${cm(de)}}`)], {
      label: 'AD から AE をひく',
      goal: 'AD ぜんたいから、AE をひく',
      desc: `$DE$ は、$AD$ から $AE$ をとった残り`,
      fig: lenFig(p, 5),
      quiz: choose('$DE$ の長さは？', M(cm(de)), ngv(de, [[cm(p.ab), p.ab, 'それは、$AE$ の長さだよ'], [cm(half(p.ad)), half(p.ad), '$E$ は、$AD$ のまん中とはかぎらないよ'], [cm(qadd(p.ad, p.ab)), qadd(p.ad, p.ab), '$DE$ は、$AD$ の一部分だよ']])),
    });
    return b.done({ answer: M(`DE=${cm(de)}`), check: `$AE+DE$ は ${M(`${nMx(p.ab, true)}+${nMx(de, true)}=${nMx(p.ad, true)}`)}。$AD$ の長さになる`, doneGoal: 'DE の長さが分かった' });
  },
  make: (t) => {
    const ab = t.ri(3, 9);
    return vals('len', [ab, ab + t.ri(2, Math.min(7, ab + 2))], [t.pick(['d', 'd', 'd', 'e'])]);
  },
};

/* ================= 紙テープの折り返し ================= */

interface TapeP {
  a: Rat;
}
function tapeGeo(a: number): { P: Record<string, P2>; back: P2[]; h: number } {
  const y1 = 200,
    y0 = 128,
    H = y1 - y0,
    c = (d: number): number => Math.cos((d * Math.PI) / 180) / Math.sin((d * Math.PI) / 180);
  const s = Math.max(Math.min(150, 168 / Math.abs(Math.sin((2 * a * Math.PI) / 180))), H * c(a) + 14);
  /* 折ったあとの先が、紙の中に入るように、折り目の場所を決める */
  const ends = [Math.cos((2 * a * Math.PI) / 180) * s, H * c(2 * a) - 12, 0, H * c(a), s];
  let px = 171 - (Math.min(...ends) + Math.max(...ends)) / 2;
  px = Math.max(px, 24 - Math.min(0, ends[0], ends[1]));
  px = Math.min(px, 326 - s);
  const P: P2 = [px, y1],
    Q2: P2 = [px + H * c(a), y0],
    R: P2 = [px + H * c(2 * a), y0],
    S: P2 = [px + s, y1],
    U: P2 = [px + s, y0];
  return { P: { P, Q: Q2, R, S, U, L: [14, y1], K: [14, y0] }, back: [P, S, U, Q2], h: 222 };
}
/** k は、折ったわりあい（0〜1） */
function tapeBase(a: number, k: number): { back: El[]; lines: LineSpec[] } {
  const g = tapeGeo(a),
    { P } = g;
  const f = g.back.map((x) => foldP(x, P.P, P.Q, k));
  return {
    back: [poly('left', [P.L, P.P, P.Q, P.K], { pen: 'g', fill: 0.12, line: false }), poly('flap', f, { pen: 'b', fill: 0.2, line: false })],
    lines: [
      { id: 'lp', a: P.L, b: P.P },
      { id: 'kq', a: P.K, b: P.Q },
      { id: 'ps', a: f[0], b: f[1] },
      { id: 'su', a: f[1], b: f[2] },
      { id: 'uq', a: f[2], b: f[3] },
      { id: 'pq', a: P.P, b: P.Q, ...(k ? {} : { help: true }) },
      ...(k ? [{ id: 'g1', a: P.P, b: P.S, dash: true, pen: 'g' as const }, { id: 'g2', a: P.S, b: P.U, dash: true, pen: 'g' as const }, { id: 'g3', a: P.U, b: P.Q, dash: true, pen: 'g' as const }] : []),
    ],
  };
}
function tapeGeoOf(a: number): Geo {
  const g = tapeGeo(a),
    t = tapeBase(a, 1);
  return { h: g.h, P: g.P, back: t.back, lines: t.lines, names: [{ p: g.P.P, v: 'P', from: [g.P.P[0], 100] }, { p: g.P.Q, v: 'Q', from: [g.P.Q[0] - 14, g.P.Q[1] + 30] }, { p: g.P.R, v: 'R', from: [g.P.R[0] + 14, g.P.R[1] + 30] }, { p: g.P.S, v: 'S', from: g.P.U }], alt: '紙テープを、線分 PQ で折り返した図。重なりの部分が三角形 PQR' };
}
export const tape: Sub<TapeP> = {
  kind: {
    k: 'tape',
    name: '紙テープを折る',
    group: G_MIX,
    sub: '重なりは二等辺三角形',
    form: '紙テープを、線分 PQ で折り返す。\n折る前の角 ∠SPQ＝{0}° のとき、\n重なりの △PQR の ∠R は？',
    f: [numField('∠SPQ')],
    ex: [vals('tape', [65]), vals('tape', [50]), vals('tape', [72])],
  },
  read: (v) => ({ a: rAng(v, 0, '∠SPQ', 35, 75, 'この図がかける範囲') }),
  fig: (p, blank) => geoFig(tapeGeoOf(num(p.a)), [['SPQ', blank ? '①' : dg(p.a)]], 'PRQ'),
  text: (p) => `紙テープの折り返し：∠SPQ＝${dt(p.a)}`,
  ask: (p) => ({ text: `はばが同じ紙テープを、線分 $PQ$ を折り目にして折り返した。重なった部分が $△PQR$ になる。\n$∠SPQ=${dg(p.a)}$ のとき、$∠x$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      a = num(p.a),
      g = tapeGeoOf(a),
      c = new Chase(b, g, { x: 'PRQ' });
    c.start({ SPQ: p.a }, 'PRQ', '点線は、折る前のテープ。だいだいの所が、折って重なった部分');
    const s0 = c.show().fig;
    c.set('QPR', p.a, 'a');
    const end = c.show(['SPQ', 'QPR']).fig;
    b.add(eq('#a{∠QPR}', `#a{∠SPQ}=#a{${dg(p.a)}}`), {
      label: '折った角は等しい',
      goal: '折る前と、折ったあとの角をくらべる',
      desc: '折り返した角は、**もとの角と同じ大きさ**。折り目 $PQ$ の両がわに、同じ角ができる',
      fig: end,
      tween: (t) => {
        if (t >= 1) return end;
        /* いったん開いて、また折る */
        const k = t < 0.25 ? 1 - t * 4 : Math.min(1, (t - 0.25) / 0.65);
        const base = tapeBase(a, Math.max(0.001, k));
        const w = wedge(foldP(g.P.S, g.P.P, g.P.Q, Math.max(0.001, k)), g.P.P, g.P.Q);
        return angleScene({ h: g.h, back: base.back, lines: base.lines, names: g.names, angs: [{ id: c.id('SPQ'), w: wedge(g.P.S, g.P.P, g.P.Q), v: dg(p.a), pen: 'a' }, ...(k > 0.93 || k < 0.05 ? [{ id: c.id('QPR'), w, pen: 'a' as const }] : [])], alt: '紙テープを折っているところ' }, s0);
      },
      ms: 2800,
      quiz: choose('折ったあと、$∠SPQ$ と等しい角は？', '$∠QPR$', [['$∠PRQ$', '折り目 $PQ$ をはさんで、反対がわに重なる角を見よう'], ['どこにも無い', '紙を折っても、角の大きさは変わらないよ']]),
      why: why('なぜ、折った角は等しいの？', '折るのは、**折り目で裏返すだけ**。形も大きさも変わらないから、もとの図形と合同。', [{ fig: end, note: '折り目 $PQ$ の両がわに、同じ大きさの角' }], '「折る前と後で等しい」は、問題に書いていなくても使ってよい。'),
    });
    c.alt2('PQR', 'SPQ', 'PS//RQ', { goal: 'テープの上下が平行なことを使う', desc: 'テープの上のふちと下のふちは平行。錯角だから、$∠PQR$ も同じ大きさ', quiz: choose('テープの上下のふちは平行。$∠SPQ$ の錯角は？', '$∠PQR$', [['$∠PRQ$', '錯角は、折り目 $PQ$ の両はしにできる、Z の形の角だよ'], ['$∠QPR$', '$∠QPR$ は、折って重なる角だったね']]) });
    c.find('RPQ', {
      label: '二等辺三角形になる',
      line: say('$∠QPR=∠PQR$ だから、$RP=RQ$ の **二等辺三角形**'),
      goal: '2つの角が等しい三角形を見つける',
      desc: '$∠QPR$ と $∠PQR$ が等しい。**2つの角が等しい**から、$RP=RQ$ の二等辺三角形',
      quiz: choose('重なった $△PQR$ は、どんな三角形？', '$RP=RQ$ の二等辺三角形', [['正三角形', a === 60 ? 'この数ではたまたま正三角形だけれど、いつも言えることを答えよう' : `$∠QPR$ は ${M(dg(p.a))}。$60°$ ではないね`], ['$PQ=PR$ の二等辺三角形', '等しい2つの角の、**向かい** にある辺を見よう'], ['直角三角形', '$90°$ の角があるとは、かぎらないよ']]),
      why: why('なぜ、いつも二等辺三角形なの？', '折った角と、錯角。**2つの理由**で、同じ大きさの角が $P$ と $Q$ にできるから。', [{ lines: [eq('∠QPR', '∠SPQ'), eq('∠PQR', '∠SPQ'), eq('∠QPR', '∠PQR')], note: '折る角度を変えても、いつも成り立つ' }]),
    });
    c.apex('RPQ', { label: '∠x を求める', why: null });
    const x = c.q('PRQ');
    return b.done({ answer: M(`∠x=${dg(x)}`), check: `$△PQR$ の内角の和は ${M(`${dg(p.a)}+${dg(p.a)}+${dg(x)}=180°`)}`, doneGoal: GOT });
  },
  make: (t) => vals('tape', [until(() => { const x = niceAng(t, 48, 74); return x !== 60 && x; })]),
};
export { sumQ, twice };
export type { Rat };
