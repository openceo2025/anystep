/* 証明の問題の図（15種類）。図ごとに、点と線のつながり・えらべる仮定・えらべる結論を書く。
 *
 * 証明そのものは、ここには書かない。どの仮定をえらんでも、src/kit/proof.ts が、その場で証明を見つける。
 * だから、図を1つ足せば、仮定と結論の組み合わせの数だけ、問題がふえる。 */
import { circ, seg, type El, type P2 } from '../../figure/scene.ts';
import { polar, rot } from '../../figure/geom.ts';
import { degA, eqA, eqS, parL, perpL, type Dia, type Diagram, type Fact, type Given } from '../../kit/proof.ts';

/** えらべる仮定 */
export interface Hyp {
  v: string;
  /** 選択肢に出す文（ただの文字） */
  t: string;
  /** 問題文に書く言い方（rich）。省くと、式のまま */
  g?: string;
  f: Fact[];
  /** 答案に書く根拠。省くと「仮定より、」 */
  why?: string;
}
export interface Goal {
  v: string;
  t: string;
  f: Fact;
}
/** 図の形のちがい（つながり方が変わるので、選択肢として出す） */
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
  group: string;
  sub: string;
  /** 入力の文のはじめ（ただの文字） */
  head: string;
  shapes: Shape[];
  /** いつも成り立つ仮定（正三角形である、など） */
  base?: (d: Dia) => Given[];
  hyps: Hyp[];
  /** えらぶ仮定の数。2つめからは「なし」もえらべる */
  n: number;
  goals: Goal[];
  /** 入力の例（仮定.仮定>結論。図の形があるときは、形:>結論） */
  ex: string[];
  /** 三角形をえらぶ問いの、まちがいの候補 */
  other: [string, string][];
  /** 2つの三角形が重なっていて、見にくい */
  overlap?: boolean;
  extra?: (d: Dia) => El[];
}

const S = (a: string, b: string): Pick<Hyp, 't' | 'f'> => ({ t: `${a}＝${b}`, f: [eqS(a, b)] });
/** 角の仮定。t は選択肢に出す書き方 */
const A = (t: string, a: string, b: string): Pick<Hyp, 't' | 'f'> => ({ t, f: [eqA(a, b)] });
const gS = (v: string, a: string, b: string): Goal => ({ v, t: `${a}＝${b}`, f: eqS(a, b) });
const gA = (v: string, t: string, a: string, b: string): Goal => ({ v, t, f: eqA(a, b) });
const r3 = Math.sqrt(3) / 2;
/** 中心 c、頂点 a の、正三角形・正方形の残りの点 */
const tip = (c: P2, a: P2, deg: number): P2 => rot(a, deg, c);

export const G_EASY = '証明（まず、ここから）',
  G_MORE = '証明（いろいろな図）';

export const FIGS: FigDef[] = [
  {
    k: 'cross',
    name: '交わる2つの線分',
    group: G_EASY,
    sub: '対頂角・錯角・平行を示す',
    head: '線分 AB と CD が、点 O で交わっている。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { A: [0, 0], B: [10, 6], C: [1, 6.5], D: [9, -0.9], O: [4.6, 3] }, lines: ['AOB', 'COD'], segs: ['AB', 'CD', 'AC', 'DB'], tris: ['AOC', 'BOD'] },
        intro: '線分 $AB$ と $CD$ が、点 $O$ で交わっている。',
      },
    ],
    hyps: [
      { v: 'ao', ...S('AO', 'BO') },
      { v: 'co', ...S('CO', 'DO') },
      { v: 'aa', ...A('∠A＝∠B', 'OAC', 'OBD') },
      { v: 'ac', ...A('∠C＝∠D', 'OCA', 'ODB') },
      { v: 'pr', t: 'AC // DB', f: [parL('AC', 'DB')] },
      { v: 'sd', ...S('AC', 'BD') },
    ],
    n: 2,
    goals: [gS('sd', 'AC', 'BD'), gA('aa', '∠A＝∠B', 'OAC', 'OBD'), gA('ac', '∠C＝∠D', 'OCA', 'ODB'), { v: 'pr', t: 'AC // DB', f: parL('AC', 'DB') }, gS('ao', 'AO', 'BO'), gS('co', 'CO', 'DO')],
    ex: ['ao.co>sd', 'ao.pr>co', 'ao.co>pr'],
    other: [
      ['AOD', 'BOC'],
      ['ABC', 'ABD'],
    ],
  },
  {
    k: 'kite',
    name: 'たこ形',
    group: G_EASY,
    sub: '共通な辺が、まん中にある',
    head: '四角形 ABCD に、対角線 AC をひいた。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { A: [0, 0], B: [4, 3.4], C: [10.4, 0], D: [4.2, -3.2] }, segs: ['AB', 'CB', 'CD', 'AD', 'AC'], tris: ['ABC', 'ADC'] },
        intro: '四角形 $ABCD$ に、対角線 $AC$ をひいた。',
      },
    ],
    hyps: [
      { v: 'ab', ...S('AB', 'AD') },
      { v: 'cb', ...S('CB', 'CD') },
      { v: 'aa', ...A('∠BAC＝∠DAC', 'BAC', 'DAC') },
      { v: 'ac', ...A('∠BCA＝∠DCA', 'BCA', 'DCA') },
      { v: 'bd', ...A('∠B＝∠D', 'ABC', 'ADC') },
    ],
    n: 2,
    goals: [gA('bd', '∠B＝∠D', 'ABC', 'ADC'), gA('aa', '∠BAC＝∠DAC', 'BAC', 'DAC'), gA('ac', '∠BCA＝∠DCA', 'BCA', 'DCA'), gS('ab', 'AB', 'AD'), gS('cb', 'CB', 'CD')],
    ex: ['ab.cb>bd', 'ab.aa>cb', 'aa.ac>ab'],
    other: [
      ['ABD', 'CBD'],
      ['ABC', 'ABD'],
    ],
  },
  {
    k: 'share',
    name: '共通の辺',
    group: G_EASY,
    sub: '辺 BC が、両方の三角形に入る',
    head: '△ABC と △DCB が、辺 BC で重なっている。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { A: [2, 5.6], D: [8, 5.6], B: [0, 0], C: [10, 0] }, segs: ['AB', 'DC', 'BC', 'AC', 'DB'], tris: ['ABC', 'DCB'] },
        intro: '$△ABC$ と $△DCB$ は、辺 $BC$ が重なっている。',
      },
    ],
    hyps: [
      { v: 'ab', ...S('AB', 'DC') },
      { v: 'ac', ...S('AC', 'DB') },
      { v: 'bb', ...A('∠ABC＝∠DCB', 'ABC', 'DCB') },
      { v: 'cc', ...A('∠ACB＝∠DBC', 'ACB', 'DBC') },
      { v: 'aa', ...A('∠A＝∠D', 'BAC', 'CDB') },
    ],
    n: 2,
    goals: [gA('aa', '∠A＝∠D', 'BAC', 'CDB'), gA('bb', '∠ABC＝∠DCB', 'ABC', 'DCB'), gA('cc', '∠ACB＝∠DBC', 'ACB', 'DBC'), gS('ac', 'AC', 'DB'), gS('ab', 'AB', 'DC')],
    ex: ['ab.ac>aa', 'ab.bb>ac', 'bb.cc>ab'],
    other: [
      ['ABD', 'ACD'],
      ['ABC', 'ADC'],
    ],
    overlap: true,
  },
  {
    k: 'bis',
    name: '角の二等分線',
    group: G_EASY,
    sub: '二等分線の上の点から、2つの辺へ',
    head: '∠XOY の中に点 P があり、OX 上に点 A、OY 上に点 B がある。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { O: [0, 0], A: [5.4, 2.9], X: [9.4, 5.05], B: [5.4, -2.9], Y: [9.4, -5.05], P: [8.4, 0] }, lines: ['OAX', 'OBY'], segs: ['OX', 'OY', 'OP', 'PA', 'PB'], tris: ['OAP', 'OBP'] },
        intro: '$∠XOY$ の中に点 $P$ があり、辺 $OX$ 上に点 $A$、辺 $OY$ 上に点 $B$ がある。',
      },
    ],
    hyps: [
      { v: 'bi', t: 'OP は ∠XOY の二等分線', g: '$OP$ が $∠XOY$ の二等分線', f: [eqA('AOP', 'BOP')] },
      { v: 'oa', ...S('OA', 'OB') },
      { v: 'pa', ...S('PA', 'PB') },
      { v: 'pp', ...A('∠OPA＝∠OPB', 'OPA', 'OPB') },
      { v: 'oo', ...A('∠OAP＝∠OBP', 'OAP', 'OBP') },
      { v: 'pe', t: 'PA⊥OX、PB⊥OY', g: '$PA⊥OX$、$PB⊥OY$', f: [perpL('PA', 'OX'), perpL('PB', 'OY')] },
    ],
    n: 2,
    goals: [gS('pa', 'PA', 'PB'), gS('oa', 'OA', 'OB'), gA('pp', '∠OPA＝∠OPB', 'OPA', 'OPB'), gA('oo', '∠OAP＝∠OBP', 'OAP', 'OBP'), gA('bi', '∠AOP＝∠BOP', 'AOP', 'BOP')],
    ex: ['bi.oa>pa', 'oa.pa>bi', 'bi.pe>pa'],
    other: [
      ['OAB', 'PAB'],
      ['OAP', 'PAB'],
    ],
  },
  {
    k: 'perp',
    name: '線分と、外の点',
    group: G_EASY,
    sub: '中点・垂直二等分線',
    head: '線分 AB 上に点 M があり、線分の外に点 P がある。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { P: [5, 6], A: [0, 0], M: [5, 0], B: [10, 0] }, lines: ['AMB'], segs: ['AB', 'PM', 'PA', 'PB', 'AM', 'BM'], tris: ['PAM', 'PBM'] },
        intro: '線分 $AB$ 上に点 $M$、線分の外に点 $P$ がある。',
      },
    ],
    hyps: [
      { v: 'mi', t: 'M は AB の中点', g: '点 $M$ が線分 $AB$ の中点', f: [eqS('AM', 'BM')] },
      { v: 'pe', t: 'PM⊥AB', f: [perpL('PM', 'AB')] },
      { v: 'pa', ...S('PA', 'PB') },
      { v: 'pp', ...A('∠APM＝∠BPM', 'APM', 'BPM') },
      { v: 'aa', ...A('∠A＝∠B', 'PAM', 'PBM') },
    ],
    n: 2,
    goals: [gS('pa', 'PA', 'PB'), gA('aa', '∠A＝∠B', 'PAM', 'PBM'), gA('pp', '∠APM＝∠BPM', 'APM', 'BPM'), gS('mi', 'AM', 'BM'), { v: 'pe', t: 'PM⊥AB', f: perpL('PM', 'AB') }],
    ex: ['mi.pe>pa', 'mi.pa>aa', 'mi.pa>pe'],
    other: [
      ['PAM', 'PAB'],
      ['PAB', 'PBM'],
    ],
  },
  {
    k: 'diag',
    name: '四角形と対角線',
    group: G_MORE,
    sub: '平行・錯角・共通な辺',
    head: '四角形 ABCD に、対角線 AC をひいた。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { A: [2.4, 5.2], B: [0, 0], C: [7.6, 0], D: [10, 5.2] }, segs: ['AB', 'BC', 'CD', 'AD', 'AC'], tris: ['ABC', 'CDA'] },
        intro: '四角形 $ABCD$ に、対角線 $AC$ をひいた。',
      },
    ],
    hyps: [
      { v: 'ab', ...S('AB', 'CD') },
      { v: 'bc', ...S('BC', 'DA') },
      { v: 'pb', t: 'AB // DC', f: [parL('AB', 'DC')] },
      { v: 'pc', t: 'AD // BC', f: [parL('AD', 'BC')] },
      { v: 'aa', ...A('∠BAC＝∠DCA', 'BAC', 'DCA') },
      { v: 'cc', ...A('∠ACB＝∠CAD', 'ACB', 'CAD') },
      { v: 'bd', ...A('∠B＝∠D', 'ABC', 'CDA') },
    ],
    n: 2,
    goals: [
      { v: 'pb', t: 'AB // DC', f: parL('AB', 'DC') },
      { v: 'pc', t: 'AD // BC', f: parL('AD', 'BC') },
      gA('bd', '∠B＝∠D', 'ABC', 'CDA'),
      gA('aa', '∠BAC＝∠DCA', 'BAC', 'DCA'),
      gA('cc', '∠ACB＝∠CAD', 'ACB', 'CAD'),
      gS('ab', 'AB', 'CD'),
      gS('bc', 'BC', 'DA'),
    ],
    ex: ['ab.bc>pb', 'pb.pc>ab', 'ab.pb>pc'],
    other: [
      ['ABD', 'CDB'],
      ['ABC', 'BCD'],
    ],
  },
  {
    k: 'slide',
    name: 'ずらした三角形',
    group: G_MORE,
    sub: '一直線の上に、2つならぶ',
    head: '4点 B、E、C、F が、この順に一直線上にある。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { B: [0, 0], E: [3.6, 0], C: [6.4, 0], F: [10, 0], A: [2.1, 4.9], D: [5.7, 4.9] }, lines: ['BECF'], segs: ['BF', 'AB', 'AC', 'DE', 'DF'], tris: ['ABC', 'DEF'] },
        intro: '4点 $B$、$E$、$C$、$F$ が、この順に一直線上にあり、直線の同じ側に点 $A$、$D$ がある。',
      },
    ],
    hyps: [
      { v: 'be', ...S('BE', 'CF') },
      { v: 'ab', ...S('AB', 'DE') },
      { v: 'ac', ...S('AC', 'DF') },
      { v: 'pb', t: 'AB // DE', f: [parL('AB', 'DE')] },
      { v: 'pc', t: 'AC // DF', f: [parL('AC', 'DF')] },
      { v: 'aa', ...A('∠A＝∠D', 'BAC', 'EDF') },
      { v: 'bc', ...S('BC', 'EF') },
    ],
    n: 3,
    goals: [{ v: 'pb', t: 'AB // DE', f: parL('AB', 'DE') }, { v: 'pc', t: 'AC // DF', f: parL('AC', 'DF') }, gA('aa', '∠A＝∠D', 'BAC', 'EDF'), gS('ab', 'AB', 'DE'), gS('ac', 'AC', 'DF')],
    ex: ['be.ab.ac>pb', 'be.ab.pb>pc', 'be.pb.pc>ab'],
    other: [
      ['ABC', 'DEC'],
      ['ABE', 'DCF'],
    ],
    overlap: true,
  },
  {
    k: 'wing',
    name: '重なる三角形',
    group: G_MORE,
    sub: '共通な角 ∠A に気づく',
    head: '線分 AB 上に点 D、線分 AC 上に点 E がある。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { A: [0, 9.4], B: [-5.2, 0], C: [5.2, 0], D: [-2.35, 5.15], E: [2.35, 5.15], F: [0, 3.55] }, lines: ['ADB', 'AEC', 'BFE', 'CFD'], segs: ['AB', 'AC', 'BE', 'CD', 'DB', 'EC', 'AE', 'AD', 'BF', 'CF', 'DF', 'EF'], tris: ['ABE', 'ACD', 'DBF', 'ECF'] },
        intro: '線分 $AB$ 上に点 $D$、線分 $AC$ 上に点 $E$ があり、$BE$ と $CD$ の交点を $F$ とする。',
      },
    ],
    hyps: [
      { v: 'ab', ...S('AB', 'AC') },
      { v: 'ad', ...S('AE', 'AD') },
      { v: 'bb', ...A('∠ABE＝∠ACD', 'ABE', 'ACD') },
      { v: 'ee', ...A('∠AEB＝∠ADC', 'AEB', 'ADC') },
      { v: 'bd', ...S('DB', 'EC') },
      { v: 'be', ...S('BE', 'CD') },
      { v: 'pe', t: 'BE⊥AC、CD⊥AB', g: '$BE⊥AC$、$CD⊥AB$', f: [perpL('BE', 'AC'), perpL('CD', 'AB')] },
    ],
    n: 2,
    goals: [gS('be', 'BE', 'CD'), gA('bb', '∠ABE＝∠ACD', 'ABE', 'ACD'), gA('ee', '∠AEB＝∠ADC', 'AEB', 'ADC'), gS('ad', 'AE', 'AD'), gS('ab', 'AB', 'AC')],
    ex: ['ab.ad>be', 'ab.bb>ad', 'ab.bd>be'],
    other: [
      ['ABE', 'ADE'],
      ['ABC', 'ADE'],
    ],
    overlap: true,
  },
  {
    k: 'trap',
    name: '平行線と中点',
    group: G_MORE,
    sub: '線をのばして、三角形をつくる',
    head: 'AD // BC の四角形 ABCD で、辺 CD 上に点 M をとる。AM の延長と、BC の延長の交点を E とする。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { A: [1.6, 5.4], D: [5.6, 5.4], B: [0, 0], C: [7.2, 0], M: [6.4, 2.7], E: [11.2, 0] }, lines: ['AME', 'DMC', 'BCE'], segs: ['AB', 'AD', 'DC', 'BE', 'AE', 'DM', 'CM', 'AM', 'EM'], tris: ['AMD', 'EMC'] },
        intro: '$AD//BC$ の四角形 $ABCD$ で、辺 $CD$ 上に点 $M$ をとる。$AM$ の延長と、$BC$ の延長の交点を $E$ とする。',
      },
    ],
    base: () => [{ t: '$AD//BC$', f: [parL('AD', 'BC')] }],
    hyps: [
      { v: 'mi', t: 'M は CD の中点', g: '点 $M$ が辺 $CD$ の中点', f: [eqS('DM', 'CM')] },
      { v: 'am', ...S('AM', 'EM') },
      { v: 'ad', ...S('AD', 'EC') },
    ],
    n: 1,
    goals: [gS('ad', 'AD', 'EC'), gS('am', 'AM', 'EM'), gS('mi', 'DM', 'CM')],
    ex: ['mi>ad', 'mi>am', 'am>mi'],
    other: [
      ['ABE', 'AMD'],
      ['AMD', 'ABM'],
    ],
  },
  {
    k: 'eqt',
    name: '正三角形2つ',
    group: G_MORE,
    sub: '60° に、同じ角をたす・ひく',
    head: '点 C が共通な、2つの正三角形 ACD と CBE がある。図は',
    shapes: [
      {
        v: 'line',
        t: 'A、C、B が一直線',
        src: { pts: { A: [0, 0], C: [6, 0], B: [10, 0], D: [3, 6 * r3], E: [8, 4 * r3] }, lines: ['ACB'], segs: ['AB', 'AD', 'DC', 'CE', 'BE', 'AE', 'DB'], tris: ['ACE', 'DCB'] },
        intro: '線分 $AB$ 上に点 $C$ をとり、$AB$ の同じ側に、正三角形 $ACD$ と正三角形 $CBE$ をつくる。',
      },
      {
        v: 'turn',
        t: '少し回した図',
        src: { pts: (() => { const C: P2 = [6, 0], B = rot([10.2, 0], -24, C); return { A: [0, 0] as P2, C, B, D: [3, 6 * r3] as P2, E: tip(C, B, 60) }; })(), segs: ['AC', 'CB', 'AD', 'DC', 'CE', 'BE', 'AE', 'DB'], tris: ['ACE', 'DCB'] },
        intro: '2つの正三角形 $ACD$ と $CBE$ が、頂点 $C$ でくっついている。',
      },
      {
        v: 'over',
        t: '重なった図',
        src: { pts: (() => { const C: P2 = [6, 0], B = rot([10.6, 0], 78, C); return { A: [0, 0] as P2, C, B, D: [3, 6 * r3] as P2, E: tip(C, B, 60) }; })(), segs: ['AC', 'CB', 'AD', 'DC', 'CE', 'BE', 'AE', 'DB'], tris: ['ACE', 'DCB'] },
        intro: '2つの正三角形 $ACD$ と $CBE$ が、頂点 $C$ を共有して、少し重なっている。',
      },
    ],
    base: () => [
      { t: '$△ACD$ と $△CBE$ は正三角形', f: [eqS('AC', 'DC'), eqS('CE', 'CB'), degA('ACD', 60), degA('BCE', 60)], why: '$△ACD$ と $△CBE$ は正三角形だから、' },
    ],
    hyps: [],
    n: 0,
    goals: [gS('ae', 'AE', 'DB'), gA('aa', '∠CAE＝∠CDB', 'CAE', 'CDB'), gA('ee', '∠AEC＝∠DBC', 'AEC', 'DBC')],
    ex: ['line:>ae', 'turn:>ae', 'over:>aa'],
    other: [
      ['ACD', 'CBE'],
      ['ABE', 'DBE'],
    ],
    overlap: true,
  },
  {
    k: 'eqin',
    name: '正三角形の中',
    group: G_MORE,
    sub: '60° の角と、等しい辺',
    head: '正三角形 ABC の、辺 BC 上に点 D、辺 CA 上に点 E がある。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { A: [5, 10 * r3], B: [0, 0], C: [10, 0], D: [3.4, 0], E: [10 - 1.7, 3.4 * r3] }, lines: ['BDC', 'CEA'], segs: ['AB', 'BC', 'CA', 'AD', 'BE', 'BD', 'CE', 'DC', 'EA'], tris: ['ABD', 'BCE'] },
        intro: '正三角形 $ABC$ の辺 $BC$ 上に点 $D$、辺 $CA$ 上に点 $E$ がある。',
      },
    ],
    base: () => [{ t: '$△ABC$ は正三角形', f: [eqS('AB', 'BC'), eqS('BC', 'CA'), degA('ABC', 60), degA('BCA', 60), degA('CAB', 60)], show: [eqS('AB', 'BC'), degA('ABC', 60), degA('BCA', 60)], why: '$△ABC$ は正三角形だから、' }],
    hyps: [
      { v: 'bd', ...S('BD', 'CE') },
      { v: 'dc', ...S('DC', 'EA') },
      { v: 'aa', ...A('∠BAD＝∠CBE', 'BAD', 'CBE') },
      { v: 'dd', ...A('∠ADB＝∠BEC', 'ADB', 'BEC') },
    ],
    n: 1,
    goals: [gS('ad', 'AD', 'BE'), gA('aa', '∠BAD＝∠CBE', 'BAD', 'CBE'), gA('dd', '∠ADB＝∠BEC', 'ADB', 'BEC'), gS('bd', 'BD', 'CE')],
    ex: ['bd>ad', 'bd>aa', 'dc>ad'],
    other: [
      ['ABD', 'ACD'],
      ['ADC', 'BEA'],
    ],
    overlap: true,
  },
  {
    k: 'sqs',
    name: '正方形2つ',
    group: G_MORE,
    sub: '90° の角と、等しい辺',
    head: '点 C が共通な、2つの正方形 ABCD と CEFG がある。図は',
    shapes: [
      {
        v: 'line',
        t: 'B、C、E が一直線',
        src: { pts: { A: [0, 6], B: [0, 0], C: [6, 0], D: [6, 6], E: [9.8, 0], F: [9.8, 3.8], G: [6, 3.8] }, dir: { G: 140 }, lines: ['BCE', 'CGD'], segs: ['AB', 'BC', 'CD', 'DA', 'CE', 'EF', 'FG', 'GC', 'BG', 'DE'], tris: ['BCG', 'DCE'] },
        intro: '正方形 $ABCD$ の辺 $BC$ を $C$ のほうへのばした直線上に点 $E$ をとり、正方形 $CEFG$ をつくる。点 $G$ は辺 $CD$ 上にある。',
      },
      {
        v: 'turn',
        t: '少し回した図',
        src: { pts: (() => { const C: P2 = [6, 0], E = rot([10.2, 0], -22, C), G = tip(C, E, 90); return { A: [0, 6] as P2, B: [0, 0] as P2, C, D: [6, 6] as P2, E, F: [E[0] + G[0] - C[0], E[1] + G[1] - C[1]] as P2, G }; })(), segs: ['AB', 'BC', 'CD', 'DA', 'CE', 'EF', 'FG', 'GC', 'BG', 'DE'], tris: ['BCG', 'DCE'] },
        intro: '2つの正方形 $ABCD$ と $CEFG$ が、頂点 $C$ でくっついている。',
      },
    ],
    base: () => [
      { t: '四角形 $ABCD$ と四角形 $CEFG$ は正方形', f: [eqS('BC', 'DC'), eqS('CG', 'CE'), degA('BCD', 90), degA('ECG', 90)], why: '四角形 $ABCD$ と四角形 $CEFG$ は正方形だから、' },
    ],
    hyps: [],
    n: 0,
    goals: [gS('bg', 'BG', 'DE'), gA('bb', '∠CBG＝∠CDE', 'CBG', 'CDE'), gA('gg', '∠BGC＝∠DEC', 'BGC', 'DEC')],
    ex: ['line:>bg', 'turn:>bg', 'line:>bb'],
    other: [
      ['ABG', 'FGE'],
      ['BCG', 'CGE'],
    ],
    overlap: true,
  },
  {
    k: 'sqin',
    name: '正方形の中',
    group: G_MORE,
    sub: '90° の角と、等しい辺',
    head: '正方形 ABCD の、辺 BC 上に点 E、辺 CD 上に点 F がある。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { A: [0, 8], B: [0, 0], C: [8, 0], D: [8, 8], E: [3.4, 0], F: [8, 3.4] }, lines: ['BEC', 'CFD'], segs: ['AB', 'BC', 'CD', 'DA', 'AE', 'BF', 'BE', 'CF', 'EC', 'FD'], tris: ['ABE', 'BCF'] },
        intro: '正方形 $ABCD$ の辺 $BC$ 上に点 $E$、辺 $CD$ 上に点 $F$ がある。',
      },
    ],
    base: () => [{ t: '四角形 $ABCD$ は正方形', f: [eqS('AB', 'BC'), eqS('BC', 'CD'), degA('ABC', 90), degA('BCD', 90)], show: [eqS('AB', 'BC'), degA('ABC', 90), degA('BCD', 90)], why: '四角形 $ABCD$ は正方形だから、' }],
    hyps: [
      { v: 'be', ...S('BE', 'CF') },
      { v: 'ec', ...S('EC', 'FD') },
      { v: 'aa', ...A('∠BAE＝∠CBF', 'BAE', 'CBF') },
      { v: 'ee', ...A('∠AEB＝∠BFC', 'AEB', 'BFC') },
    ],
    n: 1,
    goals: [gS('ae', 'AE', 'BF'), gA('aa', '∠BAE＝∠CBF', 'BAE', 'CBF'), gA('ee', '∠AEB＝∠BFC', 'AEB', 'BFC'), gS('be', 'BE', 'CF')],
    ex: ['be>ae', 'be>aa', 'ec>ae'],
    other: [
      ['ABE', 'ADE'],
      ['ABF', 'BCE'],
    ],
    overlap: true,
  },
  {
    k: 'circ',
    name: '円の半径',
    group: G_MORE,
    sub: '半径はどれも等しい',
    head: '円 O の周上に、4点 A、B、C、D がある。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { O: [0, 0], A: polar([0, 0], 5, 225), B: polar([0, 0], 5, 150), C: polar([0, 0], 5, -15), D: polar([0, 0], 5, 60) }, segs: ['OA', 'OB', 'OC', 'OD', 'AB', 'CD'], tris: ['OAB', 'OCD'] },
        intro: '円 $O$ の周上に、4点 $A$、$B$、$C$、$D$ がある。',
      },
    ],
    base: () => [{ t: '$OA$、$OB$、$OC$、$OD$ は円 $O$ の半径', f: [eqS('OA', 'OC'), eqS('OB', 'OD'), eqS('OA', 'OB')], show: [eqS('OA', 'OB'), eqS('OA', 'OC'), eqS('OA', 'OD')], why: '円 $O$ の半径だから、' }],
    hyps: [
      { v: 'oo', ...A('∠AOB＝∠COD', 'AOB', 'COD') },
      { v: 'ab', ...S('AB', 'CD') },
    ],
    n: 1,
    goals: [gS('ab', 'AB', 'CD'), gA('oo', '∠AOB＝∠COD', 'AOB', 'COD'), gA('aa', '∠OAB＝∠OCD', 'OAB', 'OCD')],
    ex: ['oo>ab', 'ab>oo', 'oo>aa'],
    other: [
      ['OAC', 'OBD'],
      ['OAB', 'OBC'],
    ],
    extra: (d) => [circ('ring', d.P.O, Math.hypot(d.P.A[0] - d.P.O[0], d.P.A[1] - d.P.O[1]), { pen: 'g', w: 1.8, enter: 'none' })],
  },
  {
    k: 'fold',
    name: '折り返した長方形',
    group: G_MORE,
    sub: '残りの角も等しい',
    head: '長方形 ABCD を、対角線 BD で折り返す。C の移った点を E、AD と BE の交点を F とする。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: foldSrc(9.6, 5.4),
        intro: '長方形 $ABCD$ を、対角線 $BD$ で折り返す。$C$ の移った点を $E$、$AD$ と $BE$ の交点を $F$ とする。',
      },
    ],
    base: () => [
      { t: '四角形 $ABCD$ は長方形で、$△EBD$ は $△CBD$ を折り返したもの', f: [eqS('AB', 'ED'), degA('BAF', 90), degA('DEF', 90)], why: '長方形を折り返した図形だから、' },
    ],
    hyps: [],
    n: 0,
    goals: [gS('bf', 'BF', 'DF'), gS('af', 'AF', 'EF'), gA('bb', '∠ABF＝∠EDF', 'ABF', 'EDF')],
    ex: ['>bf', '>af', '>bb'],
    other: [
      ['ABD', 'EDB'],
      ['ABF', 'FBD'],
    ],
    extra: (d) => {
      /* 折る前の、もとの場所（点線） */
      const { B, D, A: a } = d.P;
      const C: P2 = [B[0] + D[0] - a[0], B[1] + D[1] - a[1]];
      return [seg('bc', B, C, { pen: 'g', dash: true, w: 1.6, enter: 'none' }), seg('cd', C, D, { pen: 'g', dash: true, w: 1.6, enter: 'none' })];
    },
  },
];

/** 長方形 ABCD（よこ w、たて h）を、対角線 BD で折った図。C の移った先が E、AD と BE の交点が F */
function foldSrc(w: number, h: number): Diagram {
  const B: P2 = [0, 0],
    D: P2 = [w, h];
  const k = (2 * w * h) / (w * w + h * h);
  /* C(w, 0) を、直線 BD について折り返す */
  const E: P2 = [(w * (w * w - h * h)) / (w * w + h * h), k * w];
  const t = h / E[1];
  return { pts: { A: [0, h], B, D, E, F: [E[0] * t, h] }, lines: ['AFD', 'BFE'], segs: ['AB', 'AD', 'BD', 'BE', 'ED', 'BF', 'DF', 'AF', 'EF'], tris: ['ABF', 'EDF'] };
}
export const figOf = (k: string): FigDef => FIGS.find((f) => f.k === k)!;
