/* 証明の問題の図。図ごとに、点と線のつながり・いつも成り立つ仮定・えらべる仮定・えらべる結論を書く。
 * 証明そのものは、ここには書かない。どの仮定をえらんでも、src/kit/proof.ts が、その場で証明を見つける。 */
import { foot } from '../../figure/geom.ts';
import type { P2 } from '../../figure/scene.ts';
import { eq } from '../../kit/line.ts';
import { BASE, ISO, PARA, RIGHT, defineRule, degA, eqA, eqS, factKey, isA, parL, perpL, type Dia, type Diagram, type Fact, type Given, type Pack, type Rule } from '../../kit/proof.ts';
import { G_PF } from './base.ts';

export interface Hyp {
  v: string;
  /** 選択肢に出す文（ただの文字） */
  t: string;
  /** 問題文に書く言い方（rich） */
  g: string;
  f: Fact[];
  why?: string;
}
export interface Goal {
  v: string;
  t: string;
  f: Fact;
}
export interface Shape {
  v: string;
  t: string;
  src: Diagram;
  /** 問題文のはじめ（図の説明） */
  intro: string;
}
export interface FigDef {
  k: string;
  name: string;
  sub: string;
  group: string;
  /** 入力の文のはじめ（ただの文字） */
  head: string;
  shapes: Shape[];
  /** いつも成り立つ仮定（平行四辺形である、など） */
  base?: (d: Dia, shape: string) => Given[];
  hyps: Hyp[];
  /** えらぶ仮定の数（0 もある） */
  n: number;
  goals: Goal[];
  /** 出題するもの・入力の例（形:仮定.仮定>結論） */
  ex: string[];
  /** 三角形をえらぶ問いの、まちがいの候補 */
  other: [string, string][];
  overlap?: boolean;
  packs: Pack[];
  /** 証明のあとに書く、ひとこと（rich） */
  after?: string;
}

/* ================= この単元で足すきまり ================= */

/** 平行四辺形のきまりのうち、いくつかだけを使う。性質や条件「そのもの」を証明する図で、証明したいことを先に使わないように */
const only = (...rs: string[]): Pack => ({ rules: PARA.rules.map((rule): Rule => (c) => rule({ ...c, say: (f, by) => (rs.includes(by.r) ? c.say(f, by) : undefined) })) });

/** 全体が等しくて、どちらもまん中で分けたなら、半分どうしも等しい（中点・角の二等分線） */
const halves: Rule = ({ d, know, say: tell }) => {
  const mids: [string, string, string][] = [];
  for (const L of d.lines)
    for (let i = 0; i + 2 < L.length; i++)
      for (let k = i + 2; k < L.length; k++) for (let j = i + 1; j < k; j++) if (know(eqS(L[i] + L[j], L[j] + L[k]))) mids.push([L[i], L[j], L[k]]);
  for (const [a, m, b] of mids)
    for (const [c, n, e] of mids) {
      if (a + m + b >= c + n + e) continue;
      const whole = eqS(a + b, c + e);
      if (!know(whole) || factKey(d, eqS(a + b, a + b)) === factKey(d, eqS(c + e, c + e))) continue;
      const by = { r: 'halfs', t: '{*}、等しい長さの半分どうしだから、', from: [whole, eqS(a + m, m + b), eqS(c + n, n + e)] };
      for (const x of [a, b]) for (const y of [c, e]) tell(eqS(x + m, y + n), by);
    }
};
const bisects: Rule = ({ d, know, say: tell }) => {
  const cuts: [string, string, string, string][] = [];
  for (const o of d.pts) {
    const rs = d.rays(o);
    for (const p of rs) for (const q of rs) for (const m of rs) if (p < q && m !== p && m !== q && know(eqA(p + o + m, q + o + m)) && Math.abs(d.deg(p + o + m) + d.deg(q + o + m) - d.deg(p + o + q)) < 1e-6) cuts.push([p, o, m, q]);
  }
  for (const [p, o, m, q] of cuts)
    for (const [s, u, n, t] of cuts) {
      if (o >= u) continue;
      const whole = eqA(p + o + q, s + u + t);
      if (!know(whole)) continue;
      const by = { r: 'halfa', t: '{*}、等しい角の半分どうしだから、', from: [whole, eqA(p + o + m, q + o + m), eqA(s + u + n, t + u + n)] };
      for (const x of [p, q]) for (const y of [s, t]) tell(eqA(x + o + m, y + u + n), by);
    }
};
defineRule('halfs', {
  word: '等しい長さの半分どうし',
  src: '半分どうし',
  label: '半分どうしをくらべる',
  desc: () => 'もとの長さが等しく、どちらもまん中で分けている。だから、半分どうしも等しい',
  ng: ['given', 'pside', 'look'],
  reply: 'もとの長さが等しい2つの辺を、まん中で分けているかな？',
  why: (_w, _m, now) => ({ title: 'なぜ、半分どうしも等しいの？', rule: '**等しいものを、同じ数でわっても等しい** から。', blocks: [{ fig: now }, { lines: [eq('AD', 'BC'), eq('AD÷2', 'BC÷2')], note: 'もとの辺が等しいことを、先に言っておく' }], warn: '「中点だから等しい」だけでは足りない。**もとの辺が等しい** ことも書く。' }),
});
defineRule('halfa', {
  word: '等しい角の半分どうし',
  src: '半分どうし',
  label: '半分の角をくらべる',
  desc: () => 'もとの角が等しく、どちらも二等分線で分けている。だから、半分の角どうしも等しい',
  ng: ['given', 'pang', 'look'],
  reply: 'もとの角が等しい2つの角を、二等分線で分けているかな？',
  why: (_w, _m, now) => ({ title: 'なぜ、半分の角どうしも等しいの？', rule: '**等しいものを、同じ数でわっても等しい** から。', blocks: [{ fig: now }, { lines: [eq('∠A', '∠C'), eq('∠A÷2', '∠C÷2')], note: '平行四辺形の向かい合う角は等しい。その半分どうしも等しい' }], warn: '「二等分線だから等しい」だけでは足りない。**もとの角が等しい** ことも書く。' }),
});
/** 性質の証明では、教科書と同じに、合同な三角形から言う（内角の和の近道は使わない） */
const NOREST: Pack = { rules: BASE.rules.map((rule): Rule => (c) => rule({ ...c, say: (f, by) => (by.r === 'rest' ? undefined : c.say(f, by)) })) };
const HALF: Pack = { rules: [halves, bisects] };

/** 平行四辺形 ＋ となり合う角が等しい → 長方形、平行四辺形 ＋ となり合う辺が等しい → ひし形 */
const special: Rule = ({ all, know, say: tell }) => {
  for (const g of all('is').filter((x) => x.n === '平行四辺形')) {
    const q = [...g.a];
    for (let i = 0; i < 4; i++) {
      const [A, B, C, D] = [0, 1, 2, 3].map((k) => q[(i + k) % 4]);
      const an = eqA(D + A + B, A + B + C),
        sd = eqS(A + B, B + C);
      if (know(an)) tell(isA(g.a, '長方形'), { r: 'torect', t: '{&}、平行四辺形の向かい合う角は等しいので、4つの角がすべて等しいから、', from: [g, an] });
      if (know(sd)) tell(isA(g.a, 'ひし形'), { r: 'torhom', t: '{&}、平行四辺形の向かい合う辺は等しいので、4つの辺がすべて等しいから、', from: [g, sd] });
    }
  }
};
defineRule('torect', {
  word: '4つの角がすべて等しい',
  label: '長方形と言う',
  desc: () => 'となり合う角が等しく、向かい合う角も等しい。だから、**4つの角がすべて等しい**',
  ng: ['torhom', 'top1', 'look'],
  reply: '長方形の定義は、辺の話かな？ 角の話かな？',
  plan: (want, need) => `${want} と言うには、4つの角がすべて等しければよい。ここでは、${need} を示す`,
  why: (_w, _m, now) => ({ title: 'なぜ、となり合う角だけでいいの？', rule: '平行四辺形なら、**向かい合う角はもう等しい**。となり合う1組が等しければ、4つがぜんぶつながる。', blocks: [{ fig: now }, { lines: [eq('∠A=∠C', '∠B=∠D', '、')], note: 'これは、平行四辺形の性質' }], warn: '長方形の **定義** は、「4つの角がすべて等しい四角形」。「対角線が等しい四角形」ではない。' }),
});
defineRule('torhom', {
  word: '4つの辺がすべて等しい',
  label: 'ひし形と言う',
  desc: () => 'となり合う辺が等しく、向かい合う辺も等しい。だから、**4つの辺がすべて等しい**',
  ng: ['torect', 'top1', 'look'],
  reply: 'ひし形の定義は、辺の話かな？ 角の話かな？',
  plan: (want, need) => `${want} と言うには、4つの辺がすべて等しければよい。ここでは、${need} を示す`,
  why: (_w, _m, now) => ({ title: 'なぜ、となり合う辺だけでいいの？', rule: '平行四辺形なら、**向かい合う辺はもう等しい**。となり合う1組が等しければ、4つがぜんぶつながる。', blocks: [{ fig: now }, { lines: [eq('AB=DC', 'AD=BC', '、')], note: 'これは、平行四辺形の性質' }], warn: 'ひし形の **定義** は、「4つの辺がすべて等しい四角形」。「対角線が垂直な四角形」ではない。' }),
});
const SPECIAL: Pack = { rules: [special] };

/* ================= 図 ================= */

const S = (a: string, b: string): Pick<Hyp, 't' | 'g' | 'f'> => ({ t: `${a}＝${b}`, g: `$${a}=${b}$`, f: [eqS(a, b)] });
const L = (a: string, b: string): Pick<Hyp, 't' | 'g' | 'f'> => ({ t: `${a} // ${b}`, g: `$${a}//${b}$`, f: [parL(a, b)] });
const gS = (v: string, a: string, b: string): Goal => ({ v, t: `${a}＝${b}`, f: eqS(a, b) });
const gA = (v: string, t: string, a: string, b: string): Goal => ({ v, t, f: eqA(a, b) });
const gQ = (v: string, q: string, n: string = '平行四辺形'): Goal => ({ v, t: `四角形 ${q} は${n}`, f: isA(q, n) });

/** 見本の平行四辺形 */
const A: P2 = [2, 4.4],
  B: P2 = [0, 0],
  C: P2 = [6.6, 0],
  D: P2 = [8.6, 4.4],
  O: P2 = [4.3, 2.2];
const at = (p: P2, q: P2, t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const SIDES = ['AB', 'BC', 'CD', 'AD'];
const para = (q: string = 'ABCD'): Given => ({ t: `四角形 $${q}$ は平行四辺形`, f: [isA(q, '平行四辺形')], show: [] });
/** 定義（2組の辺が平行）だけを使ってよい平行四辺形 */
const paraDef: Given = { t: '四角形 $ABCD$ は平行四辺形', f: [parL('AB', 'DC'), parL('AD', 'BC')], why: '平行四辺形の定義から、', show: [parL('AB', 'DC'), parL('AD', 'BC')] };
const G = { group: G_PF };

export const FIGS: FigDef[] = [
  {
    ...G,
    k: 'pfp',
    name: '性質の証明',
    sub: '定義から、辺と角の性質を言う',
    head: '平行四辺形 ABCD に対角線 AC をひく。\n（使ってよいのは、定義だけ）',
    shapes: [{ v: 'x', t: '', src: { pts: { A, B, C, D }, segs: [...SIDES, 'AC'], tris: ['ABC', 'CDA'] }, intro: '$▱ABCD$ に対角線 $AC$ をひいた。使ってよいのは、定義「2組の向かい合う辺がそれぞれ平行」だけとする。' }],
    base: () => [paraDef],
    hyps: [],
    n: 0,
    goals: [gS('ab', 'AB', 'CD'), gS('bc', 'BC', 'DA'), gA('bd', '∠B＝∠D', 'ABC', 'CDA')],
    ex: ['>ab', '>bd', '>bc'],
    other: [['ABC', 'ACD']],
    packs: [NOREST],
    after: '「向かい合う辺は等しい」を、理由に使ってはいけない。**証明したいことそのもの** だから。',
  },
  {
    ...G,
    k: 'pfg',
    name: '対角線の性質の証明',
    sub: 'まん中で交わるわけ',
    head: '平行四辺形 ABCD の対角線の交点を O とする。\n（向かい合う辺が等しいことは、使ってよい）',
    shapes: [{ v: 'x', t: '', src: { pts: { A, B, C, D, O }, lines: ['AOC', 'BOD'], segs: [...SIDES, 'AC', 'BD'], tris: ['ABO', 'CDO'], long: 'O' }, intro: '$▱ABCD$ の対角線の交点を $O$ とする。使ってよいのは、定義と、「向かい合う辺は等しい」こと。' }],
    base: () => [para()],
    hyps: [],
    n: 0,
    goals: [gS('oa', 'OA', 'OC'), gS('ob', 'OB', 'OD')],
    ex: ['>oa', '>ob'],
    other: [['ABO', 'ADO'], ['ABO', 'BCO']],
    packs: [BASE, only('pdef', 'pside')],
    after: '「対角線はまん中で交わる」を、理由に使ってはいけない。**証明したいことそのもの** だから。',
  },
  {
    ...G,
    k: 'pfc',
    name: '条件のわけ（辺）',
    sub: 'なぜ、平行四辺形になる？',
    head: '四角形 ABCD に対角線 AC をひく。',
    shapes: [{ v: 'x', t: '', src: { pts: { A, B, C, D }, segs: [...SIDES, 'AC'], tris: ['ABC', 'CDA'] }, intro: '四角形 $ABCD$ に対角線 $AC$ をひいた。使ってよいのは、平行四辺形の **定義** だけとする。' }],
    hyps: [
      { v: 's1', ...S('AB', 'CD') },
      { v: 's2', ...S('BC', 'DA') },
      { v: 'p1', ...L('AB', 'DC') },
      { v: 'p2', ...L('AD', 'BC') },
    ],
    n: 2,
    goals: [gQ('pg', 'ABCD')],
    ex: ['s1.s2>pg', 's2.p2>pg', 's1.p1>pg', 's1.p2>pg'],
    other: [['ABC', 'ACD']],
    packs: [BASE, only('topp')],
    after: 'これで、条件の1つが証明できた。次からは、**理由として使ってよい**。',
  },
  {
    ...G,
    k: 'pfm',
    name: '条件のわけ（対角線）',
    sub: 'まん中で交わるなら？',
    head: '四角形 ABCD の対角線の交点を O とする。',
    shapes: [{ v: 'x', t: '', src: { pts: { A, B, C, D, O }, lines: ['AOC', 'BOD'], segs: [...SIDES, 'AC', 'BD'], tris: ['ABO', 'CDO', 'ADO', 'CBO'] }, intro: '四角形 $ABCD$ の対角線の交点を $O$ とする。使ってよいのは、平行四辺形の **定義** だけとする。' }],
    hyps: [
      { v: 'm1', ...S('OA', 'OC') },
      { v: 'm2', ...S('OB', 'OD') },
      { v: 'p1', ...L('AB', 'DC') },
      { v: 'p2', ...L('AD', 'BC') },
    ],
    n: 2,
    goals: [gQ('pg', 'ABCD')],
    ex: ['m1.m2>pg', 'm1.p1>pg', 'm2.p2>pg'],
    other: [['ABO', 'ADO']],
    packs: [BASE, only('topp')],
    after: '合同な三角形の組を2つ使って、2組の辺が平行だと言った。',
  },
  {
    ...G,
    k: 'pfo',
    name: 'O を通る直線',
    sub: '対角線の交点を使う',
    head: '▱ABCD の対角線の交点 O を通る直線が、\n{a} で交わる。',
    shapes: [
      { v: 'ad', t: '辺 AD と E、辺 BC と F', src: { pts: { A, B, C, D, O, E: at(A, D, 0.3), F: at(C, B, 0.3) }, lines: ['AOC', 'BOD', 'AED', 'BFC', 'EOF'], segs: [...SIDES, 'AC', 'BD', 'EF'], tris: ['AOE', 'COF'] }, intro: '$▱ABCD$ の対角線の交点 $O$ を通る直線が、辺 $AD$ と点 $E$、辺 $BC$ と点 $F$ で交わっている。' },
      { v: 'ab', t: '辺 AB と E、辺 CD と F', src: { pts: { A, B, C, D, O, E: at(A, B, 0.4), F: at(C, D, 0.4) }, lines: ['AOC', 'BOD', 'AEB', 'CFD', 'EOF'], segs: [...SIDES, 'AC', 'BD', 'EF'], tris: ['AOE', 'COF'] }, intro: '$▱ABCD$ の対角線の交点 $O$ を通る直線が、辺 $AB$ と点 $E$、辺 $CD$ と点 $F$ で交わっている。' },
    ],
    base: () => [para()],
    hyps: [],
    n: 0,
    goals: [gS('oe', 'OE', 'OF'), gS('ae', 'AE', 'CF')],
    ex: ['ad:>oe', 'ab:>oe', 'ad:>ae', 'ab:>ae'],
    other: [['AOE', 'DOE'], ['AOE', 'BOF']],
    packs: [BASE, PARA],
    after: '$O$ のまわりに半回転させると、$E$ は $F$ に重なる。',
  },
  {
    ...G,
    k: 'pfh',
    name: '対角線への2本の垂線',
    sub: '直角三角形の合同を使う',
    head: '▱ABCD の頂点 B、D から、対角線 AC に\n垂線 BE、DF をひく。',
    shapes: [{ v: 'x', t: '', src: { pts: { A, B, C, D, E: foot(B, A, C), F: foot(D, A, C) }, lines: ['AEFC'], segs: [...SIDES, 'AC', 'BE', 'DF'], tris: ['ABE', 'CDF'] }, intro: '$▱ABCD$ の頂点 $B$、$D$ から対角線 $AC$ に垂線をひき、交点をそれぞれ $E$、$F$ とする。' }],
    base: () => [para(), { t: '$BE⊥AC$、$DF⊥AC$', f: [perpL('BE', 'AC'), perpL('DF', 'AC')] }],
    hyps: [],
    n: 0,
    goals: [gS('be', 'BE', 'DF'), gS('ae', 'AE', 'CF'), gA('ab', '∠ABE＝∠CDF', 'ABE', 'CDF')],
    ex: ['>be', '>ae'],
    other: [['ABC', 'CDA'], ['ABE', 'CBE']],
    packs: [BASE, RIGHT, PARA],
  },
  {
    ...G,
    k: 'pfe',
    name: '辺の上の2点と四角形',
    sub: '同じ1組の辺に注目する',
    head: '▱ABCD の辺 AD、BC の上に\n点 E、F をとり、A と F、C と E を結ぶ。',
    shapes: [{ v: 'x', t: '', src: { pts: { A, B, C, D, E: at(A, D, 0.5), F: at(B, C, 0.5) }, lines: ['AED', 'BFC'], segs: [...SIDES, 'AF', 'CE'], tris: ['ABF', 'CDE'] }, intro: '$▱ABCD$ の辺 $AD$、$BC$ の上に点 $E$、$F$ をとり、$A$ と $F$、$C$ と $E$ を結ぶ。' }],
    base: () => [para()],
    hyps: [
      { v: 'md', t: 'E、F は AD、BC の中点', g: '$E$、$F$ はそれぞれ $AD$、$BC$ の中点', f: [eqS('AE', 'DE'), eqS('BF', 'CF')], why: '点 $E$、$F$ は中点だから、' },
      { v: 'ae', ...S('AE', 'CF') },
      { v: 'de', ...S('DE', 'BF') },
    ],
    n: 1,
    goals: [gQ('pg', 'AFCE'), gS('af', 'AF', 'CE')],
    ex: ['md>pg', 'ae>pg', 'de>pg', 'de>af'],
    other: [['ABF', 'AFC']],
    packs: [BASE, PARA, HALF],
  },
  {
    ...G,
    k: 'pfd',
    name: '対角線の上の2点',
    sub: '対角線の条件を使う',
    head: '▱ABCD の対角線の交点を O とし、\nAC の上に点 E、F をとって四角形 EBFD をつくる。',
    shapes: [{ v: 'x', t: '', src: { pts: { A, B, C, D, O, E: at(A, C, 0.24), F: at(A, C, 0.76) }, lines: ['AEOFC', 'BOD'], segs: [...SIDES, 'AC', 'BD', 'BE', 'BF', 'DE', 'DF'], tris: ['ABE', 'CDF'] }, intro: '$▱ABCD$ の対角線の交点を $O$ とし、対角線 $AC$ の上に点 $E$、$F$ をとって、四角形 $EBFD$ をつくる。' }],
    base: () => [para()],
    hyps: [
      { v: 'ae', ...S('AE', 'CF') },
      { v: 'oe', ...S('OE', 'OF') },
      { v: 'ab', t: '∠ABE＝∠CDF', g: '$∠ABE=∠CDF$', f: [eqA('ABE', 'CDF')] },
    ],
    n: 1,
    goals: [gQ('pg', 'EBFD'), gS('be', 'BE', 'DF')],
    ex: ['ae>pg', 'oe>pg', 'ae>be', 'ab>be'],
    other: [['ABE', 'CBF'], ['ABO', 'CDO']],
    packs: [BASE, PARA],
  },
  {
    ...G,
    k: 'pfx',
    name: '辺の中点と延長線',
    sub: '対頂角と錯角を使う',
    head: '▱ABCD の辺 BC の中点を E とし、\nAE の延長と DC の延長の交点を F とする。',
    shapes: [{ v: 'x', t: '', src: { pts: { A, B, C, D, E: [3.3, 0], F: [4.6, -4.4] }, lines: ['AEF', 'BEC', 'DCF'], segs: ['AB', 'BC', 'AD', 'DF', 'AF', 'AC', 'BF'], tris: ['ABE', 'FCE'] }, intro: '$▱ABCD$ の辺 $BC$ の中点を $E$ とし、$AE$ の延長と $DC$ の延長の交点を $F$ とする。$A$ と $C$、$B$ と $F$ も結ぶ。' }],
    base: () => [para(), { t: '$E$ は辺 $BC$ の中点', f: [eqS('BE', 'CE')], why: '点 $E$ は中点だから、' }],
    hyps: [],
    n: 0,
    goals: [gS('ab', 'AB', 'FC'), gS('dc', 'DC', 'CF'), gQ('pg', 'ABFC')],
    ex: ['>ab', '>pg', '>dc'],
    other: [['ABE', 'ACE'], ['ACE', 'FBE']],
    packs: [BASE, PARA],
  },
  {
    ...G,
    k: 'pfb',
    name: '2本の角の二等分線',
    sub: '半分の角どうしも等しい',
    head: '▱ABCD の ∠A、∠C の二等分線が、\n辺 BC、AD と交わる点を E、F とする。',
    shapes: [
      (() => {
        const a: P2 = [1.6, 3.6],
          c: P2 = [6.6, 0],
          d: P2 = [8.2, 3.6],
          ab = Math.hypot(1.6, 3.6);
        return { v: 'x', t: '', src: { pts: { A: a, B, C: c, D: d, E: [ab, 0], F: [8.2 - ab, 3.6] }, lines: ['BEC', 'AFD'], segs: [...SIDES, 'AE', 'CF'], tris: ['ABE', 'CDF'] }, intro: '$▱ABCD$ の $∠A$ の二等分線と辺 $BC$ の交点を $E$、$∠C$ の二等分線と辺 $AD$ の交点を $F$ とする。' } as Shape;
      })(),
    ],
    base: () => [para(), { t: '$AE$、$CF$ はそれぞれ $∠A$、$∠C$ の二等分線', f: [eqA('BAE', 'DAE'), eqA('BCF', 'DCF')], why: '$AE$、$CF$ は角の二等分線だから、' }],
    hyps: [],
    n: 0,
    goals: [gS('be', 'BE', 'DF'), gS('ae', 'AE', 'CF'), gQ('pg', 'AECF')],
    ex: ['>be', '>pg', '>ae'],
    other: [['ABE', 'AEC']],
    packs: [BASE, PARA, HALF],
  },
  {
    ...G,
    k: 'pfr',
    name: '4つの辺の上の点',
    sub: '合同な三角形を2組使う',
    head: '▱ABCD の辺 AB、BC、CD、DA の上に\n点 E、F、G、H をとる。',
    shapes: [{ v: 'x', t: '', src: { pts: { A, B, C, D, E: at(A, B, 0.36), F: at(B, C, 0.4), G: at(C, D, 0.36), H: at(D, A, 0.4) }, lines: ['AEB', 'BFC', 'CGD', 'AHD'], segs: [...SIDES, 'EF', 'FG', 'GH', 'HE'], tris: ['AEH', 'CGF', 'BEF', 'DGH'] }, intro: '$▱ABCD$ の辺 $AB$、$BC$、$CD$、$DA$ の上に、それぞれ点 $E$、$F$、$G$、$H$ をとる。' }],
    base: () => [para()],
    hyps: [
      { v: 'ae', ...S('AE', 'CG') },
      { v: 'ah', ...S('AH', 'CF') },
      { v: 'bf', ...S('BF', 'DH') },
      { v: 'be', ...S('BE', 'DG') },
    ],
    n: 2,
    goals: [gQ('pg', 'EFGH'), gS('eh', 'EH', 'GF')],
    ex: ['ae.ah>pg', 'ae.bf>pg', 'ae.ah>eh', 'be.bf>pg'],
    other: [['AEH', 'BEF'], ['AEH', 'DGH']],
    packs: [BASE, PARA],
  },
  {
    ...G,
    k: 'pfn',
    name: '4つの辺の中点',
    sub: '中点を結んだ四角形',
    head: '▱ABCD の辺 AB、BC、CD、DA の中点を、\n順に E、F、G、H とする。',
    shapes: [{ v: 'x', t: '', src: { pts: { A, B, C, D, E: at(A, B, 0.5), F: at(B, C, 0.5), G: at(C, D, 0.5), H: at(D, A, 0.5) }, lines: ['AEB', 'BFC', 'CGD', 'AHD'], segs: [...SIDES, 'EF', 'FG', 'GH', 'HE'], tris: ['AEH', 'CGF', 'BEF', 'DGH'] }, intro: '$▱ABCD$ の辺 $AB$、$BC$、$CD$、$DA$ の中点を、それぞれ $E$、$F$、$G$、$H$ とする。' }],
    base: () => [para(), { t: '$E$、$F$、$G$、$H$ は各辺の中点', f: [eqS('AE', 'BE'), eqS('BF', 'CF'), eqS('CG', 'DG'), eqS('AH', 'DH')], why: '各辺の中点だから、' }],
    hyps: [],
    n: 0,
    goals: [gQ('pg', 'EFGH'), gS('eh', 'EH', 'GF')],
    ex: ['>pg', '>eh'],
    other: [['AEH', 'BEF'], ['AEH', 'DGH']],
    packs: [BASE, PARA, HALF],
  },
  {
    ...G,
    k: 'pft',
    name: '2つの平行四辺形',
    sub: '共通な辺をなかだちにする',
    head: '辺 BC を共有する2つの平行四辺形\nABCD と EBCF がある。',
    shapes: [
      { v: 'up', t: '点 E、F が右下にある図', src: { pts: { A: [1.4, 3.4], B: [0, 0], C: [5.4, 0], D: [6.8, 3.4], E: [2.6, -2.6], F: [8, -2.6] }, segs: ['AB', 'BC', 'CD', 'AD', 'BE', 'CF', 'EF', 'AE', 'DF'], tris: ['ABE', 'DCF'] }, intro: '辺 $BC$ を共有する2つの平行四辺形 $ABCD$、$EBCF$ がある。$A$ と $E$、$D$ と $F$ を結ぶ。' },
      { v: 'dn', t: '点 E、F が左にある図', src: { pts: { A: [3.2, 3.2], B: [2, 0], C: [7.2, 0], D: [8.4, 3.2], E: [-1.4, -1.9], F: [3.8, -1.9] }, segs: ['AB', 'BC', 'CD', 'AD', 'BE', 'CF', 'EF', 'AE', 'DF'], tris: ['ABE', 'DCF'] }, intro: '辺 $BC$ を共有する2つの平行四辺形 $ABCD$、$EBCF$ がある。$A$ と $E$、$D$ と $F$ を結ぶ。' },
    ],
    base: () => [para(), para('EBCF')],
    hyps: [],
    n: 0,
    goals: [gQ('pg', 'AEFD'), gS('ae', 'AE', 'DF')],
    ex: ['up:>pg', 'dn:>pg', 'up:>ae'],
    other: [['ABE', 'BCF']],
    packs: [BASE, PARA],
  },
  {
    ...G,
    k: 'pfl',
    name: '長方形の対角線の証明',
    sub: '対角線の長さが等しいわけ',
    head: '長方形 ABCD に対角線 AC、BD をひく。',
    shapes: [{ v: 'x', t: '', src: { pts: { A: [0, 4], B: [0, 0], C: [6.4, 0], D: [6.4, 4] }, segs: [...SIDES, 'AC', 'BD'], tris: ['ABC', 'DCB'] }, intro: '長方形 $ABCD$ に対角線 $AC$、$BD$ をひいた。' }],
    base: () => [{ t: '四角形 $ABCD$ は長方形', f: [eqS('AB', 'DC'), degA('ABC', 90), degA('DCB', 90), eqS('AD', 'BC'), degA('BAD', 90), degA('ADC', 90)], why: '長方形の辺や角の性質から、', show: [eqS('AB', 'DC'), degA('ABC', 90), degA('DCB', 90)] }],
    hyps: [],
    n: 0,
    goals: [gS('ac', 'AC', 'DB'), gA('an', '∠ACB＝∠DBC', 'ACB', 'DBC')],
    ex: ['>ac', '>an'],
    other: [['ABC', 'CDA'], ['ABC', 'BCD']],
    overlap: true,
    packs: [BASE],
    after: '逆に、対角線が等しい **平行四辺形** は、長方形になる。',
  },
  {
    ...G,
    k: 'pfv',
    name: 'ひし形の対角線の証明',
    sub: '垂直に交わるわけ',
    head: 'ひし形 ABCD の対角線の交点を O とする。',
    shapes: [{ v: 'x', t: '', src: { pts: { A: [0, 3], B: [-4.2, 0], C: [0, -3], D: [4.2, 0], O: [0, 0] }, lines: ['AOC', 'BOD'], segs: [...SIDES, 'AC', 'BD'], tris: ['ABO', 'ADO'] }, intro: 'ひし形 $ABCD$ の対角線の交点を $O$ とする。' }],
    base: () => [{ t: '四角形 $ABCD$ はひし形', f: [eqS('AB', 'AD'), eqS('BO', 'DO'), eqS('AB', 'BC'), eqS('BC', 'CD'), eqS('AO', 'CO')], why: 'ひし形の辺と対角線の性質から、', show: [eqS('AB', 'AD'), eqS('BO', 'DO')] }],
    hyps: [],
    n: 0,
    goals: [{ v: 'pe', t: 'AC⊥BD', f: perpL('AC', 'BD') }, gA('an', '∠BAO＝∠DAO', 'BAO', 'DAO')],
    ex: ['>pe', '>an'],
    other: [['ABO', 'BCO']],
    packs: [BASE],
    after: '逆に、対角線が垂直に交わる **平行四辺形** は、ひし形になる。',
  },
  {
    ...G,
    k: 'pfs',
    name: '特別な形になる証明',
    sub: '長方形・ひし形になることを言う',
    head: '▱ABCD の対角線の交点を O とする。',
    shapes: [{ v: 'x', t: '', src: { pts: { A: [1.2, 4.2], B: [0, 0], C: [5.4, 0], D: [6.6, 4.2], O: [3.3, 2.1] }, lines: ['AOC', 'BOD'], segs: [...SIDES, 'AC', 'BD'], tris: ['ABC', 'DCB', 'ABO', 'ADO'] }, intro: '$▱ABCD$ の対角線の交点を $O$ とする。' }],
    base: () => [para()],
    hyps: [
      { v: 'ac', ...S('AC', 'BD') },
      { v: 'pe', t: 'AC⊥BD', g: '$AC⊥BD$', f: [perpL('AC', 'BD')] },
      { v: 'bi', t: '∠BAO＝∠DAO', g: '$∠BAO=∠DAO$', f: [eqA('BAO', 'DAO')] },
    ],
    n: 1,
    goals: [gQ('re', 'ABCD', '長方形'), gQ('rh', 'ABCD', 'ひし形')],
    ex: ['ac>re', 'pe>rh', 'bi>rh', 'ac>rh'],
    other: [['ABC', 'ABD'], ['ABO', 'CDO']],
    overlap: false,
    packs: [BASE, PARA, ISO, SPECIAL],
    after: '「**平行四辺形** である」ことを使った。ふつうの四角形なら、これだけでは言えない。',
  },
  {
    ...G,
    k: 'pfw',
    name: 'テープの重なりの証明',
    sub: '同じ幅なら、ひし形になる',
    head: '同じ幅の2本のテープが重なった四角形 ABCD。\nA からひいた2本の垂線が AE、AF。',
    shapes: [
      (() => {
        const t = (62 * Math.PI) / 180,
          s = 4.4;
        const a: P2 = [s * Math.cos(t), s * Math.sin(t)],
          c: P2 = [s, 0],
          d: P2 = [a[0] + s, a[1]];
        return { v: 'x', t: '', src: { pts: { A: a, B, C: c, D: d, E: foot(a, B, c), F: foot(a, c, d) }, lines: ['BEC', 'CFD'], segs: [...SIDES, 'AE', 'AF'], tris: ['ABE', 'ADF'], long: 'A' }, intro: '同じ幅の2本のテープが重なっている。重なった部分の四角形 $ABCD$ で、$A$ から $BC$、$CD$ に垂線 $AE$、$AF$ をひいた。' } as Shape;
      })(),
    ],
    base: () => [
      { t: '四角形 $ABCD$ は平行四辺形（テープのふちが平行）', f: [isA('ABCD', '平行四辺形')], show: [] },
      { t: '$AE⊥BC$、$AF⊥CD$', f: [perpL('AE', 'BC'), perpL('AF', 'CD')] },
      { t: '$AE=AF$（テープの幅が同じ）', f: [eqS('AE', 'AF')] },
    ],
    hyps: [],
    n: 0,
    goals: [gQ('rh', 'ABCD', 'ひし形'), gS('ab', 'AB', 'AD')],
    ex: ['>rh', '>ab'],
    other: [['ABE', 'AEC']],
    packs: [BASE, RIGHT, PARA, SPECIAL],
    after: '幅がちがうテープなら、$AB$ と $AD$ は等しくならず、ふつうの平行四辺形になる。',
  },
  {
    ...G,
    k: 'pfq',
    name: '正方形の中の線分',
    sub: '90°と等しい辺を使う',
    head: '正方形 ABCD の辺 BC、CD の上に\n点 E、F をとり、AE と BF をひく。',
    shapes: [
      (() => {
        const a: P2 = [0, 5],
          b: P2 = [0, 0],
          c: P2 = [5, 0],
          d: P2 = [5, 5],
          e: P2 = [2, 0],
          f: P2 = [5, 2];
        return { v: 'x', t: '', src: { pts: { A: a, B: b, C: c, D: d, E: e, F: f }, lines: ['BEC', 'CFD'], segs: [...SIDES, 'AE', 'BF'], tris: ['ABE', 'BCF'], long: 'B' }, intro: '正方形 $ABCD$ の辺 $BC$、$CD$ の上に点 $E$、$F$ をとり、$AE$ と $BF$ をひく。' } as Shape;
      })(),
    ],
    base: () => [{ t: '四角形 $ABCD$ は正方形', f: [eqS('AB', 'BC'), degA('ABE', 90), degA('BCF', 90), eqS('BC', 'CD'), eqS('AB', 'AD')], why: '正方形の辺や角は等しいから、', show: [eqS('AB', 'BC'), degA('ABE', 90), degA('BCF', 90)] }],
    hyps: [
      { v: 'be', ...S('BE', 'CF') },
      { v: 'ae', ...S('AE', 'BF') },
    ],
    n: 1,
    goals: [gS('ae', 'AE', 'BF'), gA('an', '∠BAE＝∠CBF', 'BAE', 'CBF'), gS('be', 'BE', 'CF')],
    ex: ['be>ae', 'be>an', 'ae>be'],
    other: [['ABE', 'ABF'], ['ABF', 'BCF']],
    overlap: true,
    packs: [BASE, RIGHT],
  },
];
