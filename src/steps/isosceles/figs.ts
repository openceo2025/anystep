/* 証明の問題の図。図ごとに、点と線のつながり・いつも成り立つ仮定・えらべる仮定・えらべる結論を書く。
 * 証明そのものは、ここには書かない。どの仮定をえらんでも、src/kit/proof.ts が、その場で証明を見つける。 */
import { polar, reflect, rot } from '../../figure/geom.ts';
import type { El, P2 } from '../../figure/scene.ts';
import { BASE, ISO, RIGHT, SUM, degA, eqA, eqS, isA, parL, perpL, type Dia, type Diagram, type Fact, type Given, type Pack } from '../../kit/proof.ts';
import { G_PF, G_PR } from './base.ts';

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
  group: string;
  sub: string;
  /** 入力の文のはじめ（ただの文字） */
  head: string;
  shapes: Shape[];
  /** いつも成り立つ仮定（二等辺三角形である、など） */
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
  extra?: (d: Dia) => El[];
  /** 証明のあとに書く、ひとこと（rich） */
  after?: string;
}

const S = (a: string, b: string): Pick<Hyp, 't' | 'g' | 'f'> => ({ t: `${a}＝${b}`, g: `$${a}=${b}$`, f: [eqS(a, b)] });
const A = (t: string, a: string, b: string): Pick<Hyp, 't' | 'g' | 'f'> => ({ t, g: `$${t.replace(/＝/g, '=')}$`, f: [eqA(a, b)] });
const gS = (v: string, a: string, b: string): Goal => ({ v, t: `${a}＝${b}`, f: eqS(a, b) });
const gA = (v: string, t: string, a: string, b: string): Goal => ({ v, t, f: eqA(a, b) });
const gI = (v: string, T: string): Goal => ({ v, t: `△${T} は二等辺三角形`, f: isA(T, '二等辺三角形') });
const abac: Given = { t: '$AB=AC$', f: [eqS('AB', 'AC')] };
/** 正三角形の仮定。使う辺と角だけを書く */
const equiG = (T: string, sides: [string, string], angs: string[]): Given => ({ t: `$△${T}$ は正三角形`, f: [eqS(...sides), ...angs.map((a) => degA(a, 60))], why: '正三角形の辺や角は等しいから、', show: [eqS(...sides)] });
const r3 = Math.sqrt(3) / 2;

export const FIGS: FigDef[] = [
  {
    k: 'pbase',
    name: '性質と条件の証明',
    group: G_PF,
    sub: '底角・二等分線・垂直・逆',
    head: '△ABC の辺 BC 上に点 D をとる。',
    shapes: [{ v: 'x', t: '', src: { pts: { A: [4, 6], B: [0, 0], C: [8, 0], D: [4, 0] }, lines: ['BDC'], segs: ['AB', 'AC', 'BC', 'AD'], tris: ['ABD', 'ACD'] }, intro: '$△ABC$ の辺 $BC$ の上に点 $D$ をとり、$A$ と結んだ。' }],
    hyps: [
      { v: 'ab', ...S('AB', 'AC') },
      { v: 'ba', ...A('∠BAD＝∠CAD', 'BAD', 'CAD') },
      { v: 'bb', ...A('∠B＝∠C', 'ABD', 'ACD') },
      { v: 'bd', ...S('BD', 'CD') },
      { v: 'pe', t: 'AD⊥BC', g: '$AD⊥BC$', f: [perpL('AD', 'BC')] },
    ],
    n: 2,
    goals: [gA('bb', '∠B＝∠C', 'ABD', 'ACD'), gS('ab', 'AB', 'AC'), gS('bd', 'BD', 'CD'), { v: 'pe', t: 'AD⊥BC', f: perpL('AD', 'BC') }, gA('ba', '∠BAD＝∠CAD', 'BAD', 'CAD')],
    ex: ['ab.ba>bb', 'bb.ba>ab', 'ab.ba>pe', 'ab.bd>bb', 'ab.pe>bd', 'ab.bd>pe'],
    other: [['ABC', 'ABD']],
    packs: [BASE, RIGHT],
  },
  {
    k: 'pside',
    name: '底辺の上の等しい線分',
    group: G_PF,
    sub: '延長した図への書きかえも',
    head: '二等辺三角形 ABC（AB＝AC）で、\n点 D、E を',
    shapes: [
      { v: 'in', t: '底辺 BC 上にとる', src: { pts: { A: [5, 6], B: [0, 0], C: [10, 0], D: [3, 0], E: [7, 0] }, lines: ['BDEC'], segs: ['AB', 'AC', 'BC', 'AD', 'AE'], tris: ['ABD', 'ACE'] }, intro: '$AB=AC$ の二等辺三角形 $ABC$ の底辺 $BC$ の上に、点 $D$、$E$ をとる。' },
      { v: 'out', t: 'BC の延長上にとる', src: { pts: { A: [5, 6], B: [2, 0], C: [8, 0], D: [-0.6, 0], E: [10.6, 0] }, lines: ['DBCE'], segs: ['AB', 'AC', 'DE', 'AD', 'AE'], tris: ['ABD', 'ACE'] }, intro: '$AB=AC$ の二等辺三角形 $ABC$ の底辺 $BC$ を両方へのばした直線の上に、点 $D$、$E$ をとる。' },
    ],
    base: () => [abac],
    hyps: [
      { v: 'bd', ...S('BD', 'CE') },
      { v: 'ba', ...A('∠BAD＝∠CAE', 'BAD', 'CAE') },
    ],
    n: 1,
    goals: [gS('ad', 'AD', 'AE'), gI('is', 'ADE'), gA('ba', '∠BAD＝∠CAE', 'BAD', 'CAE'), gS('bd', 'BD', 'CE')],
    ex: ['in:bd>ad', 'in:bd>is', 'out:bd>ad', 'in:ba>bd', 'out:bd>is'],
    other: [['ABE', 'ACD'], ['ADE', 'ABC']],
    packs: [BASE, ISO],
  },
  {
    k: 'pmid',
    name: '2辺の上の等しい線分',
    group: G_PF,
    sub: 'BE と CD が交わる図',
    head: '二等辺三角形 ABC（AB＝AC）で、\n点 D、E を {a}\nBE と CD の交点を P とする。',
    shapes: [{ v: 'in', t: '辺 AB、AC の上にとる。', src: { pts: { A: [4, 7], B: [0, 0], C: [8, 0], D: [1.8, 3.15], E: [6.2, 3.15], P: [4, 1.9] }, lines: ['ADB', 'AEC', 'BPE', 'CPD'], segs: ['AB', 'AC', 'BC', 'BE', 'CD'], tris: ['ABE', 'ACD', 'DBC', 'ECB'] }, intro: '$AB=AC$ の二等辺三角形 $ABC$ の辺 $AB$、$AC$ の上に点 $D$、$E$ をとり、$BE$ と $CD$ の交点を $P$ とする。' },
      { v: 'out', t: 'AB、AC の延長上にとる。', src: { pts: { A: [4, 7], B: [1.4, 2.45], C: [6.6, 2.45], D: [0, 0], E: [8, 0], P: [4, 1.485] }, lines: ['ABD', 'ACE', 'BPE', 'CPD'], segs: ['AD', 'AE', 'BC', 'BE', 'CD'], tris: ['ABE', 'ACD', 'DBC', 'ECB'] }, intro: '$AB=AC$ の二等辺三角形 $ABC$ の辺 $AB$、$AC$ を、$B$、$C$ のほうへのばした直線の上に点 $D$、$E$ をとり、$BE$ と $CD$ の交点を $P$ とする。' }],
    base: () => [abac],
    hyps: [
      { v: 'bd', ...S('BD', 'CE') },
      { v: 'ad', ...S('AD', 'AE') },
      { v: 'pa', ...A('∠ABE＝∠ACD', 'ABE', 'ACD') },
    ],
    n: 1,
    goals: [gS('be', 'BE', 'CD'), gI('ip', 'PBC'), gS('ad', 'AD', 'AE')],
    ex: ['in:ad>be', 'in:bd>ip', 'in:pa>ad', 'in:bd>be', 'out:bd>be', 'out:ad>be'],
    other: [['PDB', 'PEC']],
    overlap: true,
    packs: [BASE, ISO],
  },
  {
    k: 'peq',
    name: '2つの正三角形',
    group: G_PF,
    sub: '60°＋同じ角・60°−同じ角',
    head: '頂点 C を共有する正三角形 ABC と\nDCE がある。',
    shapes: [
      { v: 'l', t: '3点 B、C、E が一直線', src: { pts: { B: [0, 0], C: [6, 0], E: [10, 0], A: [3, 6 * r3], D: [8, 4 * r3] }, lines: ['BCE'], segs: ['AB', 'AC', 'BE', 'DC', 'DE', 'AE', 'BD'], tris: ['ACE', 'BCD'], dir: { C: 270 } }, intro: '線分 $BE$ の上の点を $C$ とし、$BE$ の同じがわに、正三角形 $ABC$ と正三角形 $DCE$ をかいた。' },
      { v: 'r', t: '△DCE を回した図', src: { pts: { B: [0, 0], C: [6, 0], A: [3, 6 * r3], D: polar([6, 0], 4.4, 82), E: polar([6, 0], 4.4, 22) }, segs: ['AB', 'AC', 'BC', 'DC', 'DE', 'CE', 'AE', 'BD'], tris: ['ACE', 'BCD'], dir: { C: 270 } }, intro: '頂点 $C$ が共通な、2つの正三角形 $ABC$ と $DCE$ がある。' },
      { v: 's', t: '△DCE が重なった図', src: { pts: { B: [0, 0], C: [6, 0], A: [3, 6 * r3], D: polar([6, 0], 3.9, 148), E: polar([6, 0], 3.9, 88) }, segs: ['AB', 'AC', 'BC', 'DC', 'DE', 'CE', 'AE', 'BD'], tris: ['ACE', 'BCD'], dir: { C: 270 } }, intro: '頂点 $C$ が共通な、2つの正三角形 $ABC$ と $DCE$ があり、点 $D$ は $△ABC$ の中にある。' },
    ],
    base: () => [equiG('ABC', ['AC', 'BC'], ['ACB']), equiG('DCE', ['CE', 'CD'], ['DCE'])],
    hyps: [],
    n: 0,
    goals: [gS('ae', 'AE', 'BD'), gA('an', '∠CAE＝∠CBD', 'CAE', 'CBD'), gA('en', '∠AEC＝∠BDC', 'AEC', 'BDC')],
    ex: ['l:>ae', 'r:>ae', 's:>ae', 'l:>an', 'r:>en'],
    other: [['ABC', 'DCE'], ['ABC', 'ACE']],
    overlap: true,
    packs: [BASE],
  },
  {
    k: 'psq',
    name: '2つの正方形',
    group: G_PF,
    sub: '90°から同じ角をひく（正方形）',
    head: '頂点 C を共有する正方形 ABCD と\nCEFG がある。',
    shapes: [
      (() => {
        const c: P2 = [0, 0],
          a = 24,
          e = polar(c, 3.4, a);
        const g = rot(e, 90, c);
        const f: P2 = [e[0] + g[0], e[1] + g[1]];
        return { v: 'x', t: '', src: { pts: { C: c, B: [-4.4, 0], A: [-4.4, 4.4], D: [0, 4.4], E: e, F: f, G: g }, segs: ['AB', 'BC', 'CD', 'AD', 'CE', 'EF', 'FG', 'CG', 'BG', 'DE'], tris: ['BCG', 'DCE'], dir: { C: 270, G: 150 } }, intro: '頂点 $C$ が共通な、2つの正方形 $ABCD$ と $CEFG$ がある。$B$ と $G$、$D$ と $E$ を結ぶ。' } as Shape;
      })(),
    ],
    base: () => [
      { t: '四角形 $ABCD$ は正方形', f: [eqS('BC', 'DC'), degA('BCD', 90), eqS('AB', 'BC'), eqS('AD', 'DC'), degA('ABC', 90), degA('BAD', 90), degA('ADC', 90)], why: '正方形の辺や角は等しいから、', show: [eqS('BC', 'DC'), degA('BCD', 90)] },
      { t: '四角形 $CEFG$ は正方形', f: [eqS('CG', 'CE'), degA('ECG', 90), eqS('EF', 'CE'), eqS('FG', 'CG'), degA('CEF', 90), degA('EFG', 90), degA('CGF', 90)], why: '正方形の辺や角は等しいから、', show: [eqS('CG', 'CE'), degA('ECG', 90)] },
    ],
    hyps: [],
    n: 0,
    goals: [gS('bg', 'BG', 'DE'), gA('an', '∠CBG＝∠CDE', 'CBG', 'CDE')],
    ex: ['>bg', '>an'],
    other: [['BCG', 'BCD']],
    overlap: true,
    packs: [BASE],
  },
  {
    k: 'pein',
    name: '正三角形の中の線分',
    group: G_PF,
    sub: '等しい長さを順にとる',
    head: '正三角形 ABC で、点 D、E を\n{a}',
    shapes: [{ v: 'in', t: '辺 BC、CA の上にとる。', src: { pts: { A: [4, 8 * r3], B: [0, 0], C: [8, 0], D: [2.72, 0], E: [6.64, 2.72 * r3] }, lines: ['BDC', 'CEA'], segs: ['AB', 'BC', 'AC', 'AD', 'BE'], tris: ['ABD', 'BCE'] }, intro: '正三角形 $ABC$ の辺 $BC$、$CA$ の上に点 $D$、$E$ をとった。' },
      { v: 'out', t: 'BC、CA の延長上にとる。', src: { pts: { A: [4, 8 * r3], B: [0, 0], C: [8, 0], D: [11, 0], E: [2.5, 11 * r3] }, lines: ['BCD', 'CAE'], segs: ['AB', 'BD', 'CE', 'AD', 'BE'], tris: ['ABD', 'BCE'] }, intro: '正三角形 $ABC$ の辺 $BC$ を $C$ のほうへ、辺 $CA$ を $A$ のほうへのばした直線の上に、点 $D$、$E$ をとり、$AD$、$BE$ をひいた。' }],
    base: () => [{ t: '$△ABC$ は正三角形', f: [eqS('AB', 'BC'), eqA('ABD', 'BCE'), eqS('BC', 'AC')], why: '正三角形の辺や角は等しいから、', show: [eqS('AB', 'BC')] }],
    hyps: [
      { v: 'bd', ...S('BD', 'CE') },
      { v: 'ba', ...A('∠BAD＝∠CBE', 'BAD', 'CBE') },
    ],
    n: 1,
    goals: [gS('ad', 'AD', 'BE'), gA('ba', '∠BAD＝∠CBE', 'BAD', 'CBE'), gS('bd', 'BD', 'CE')],
    ex: ['in:bd>ad', 'in:bd>ba', 'in:ba>bd', 'out:bd>ad'],
    other: [['ACD', 'ABE'], ['ABC', 'ABD']],
    overlap: true,
    packs: [BASE],
  },
  {
    k: 'pfold',
    name: '折り返した長方形',
    group: G_PF,
    sub: '重なりは二等辺三角形',
    head: '長方形 ABCD を、対角線 BD で折り返す。\n頂点 C が来た点を F、\nAD と BF の交点を E とする。',
    shapes: [
      (() => {
        const w = 8,
          h = 4.6,
          B: P2 = [0, 0],
          D: P2 = [w, h],
          C: P2 = [w, 0];
        const F = reflect(C, B, D);
        const x = (F[0] * h) / F[1];
        return { v: 'x', t: '', src: { pts: { A: [0, h], B, C, D, F, E: [x, h] }, lines: ['AED', 'BEF'], segs: ['AB', 'BC', 'CD', 'AD', 'BD', 'BF', 'DF'], tris: ['ABE', 'FDE', 'EBD'], long: 'BD' }, intro: '長方形 $ABCD$ の紙を、対角線 $BD$ で折り返した。頂点 $C$ が来た点を $F$、$AD$ と $BF$ の交点を $E$ とする。' } as Shape;
      })(),
    ],
    base: () => [
      { t: '四角形 $ABCD$ は長方形', f: [parL('AD', 'BC'), eqS('AB', 'CD'), degA('BAE', 90)], why: '長方形だから、', show: [parL('AD', 'BC')] },
      { t: '$BD$ で折り返した', f: [eqA('DBC', 'DBF'), eqS('CD', 'FD'), degA('DFE', 90)], why: '折り返した図形だから、', show: [eqA('DBC', 'DBF')] },
    ],
    hyps: [],
    n: 0,
    goals: [gI('is', 'EBD'), gS('eb', 'EB', 'ED'), gS('ae', 'AE', 'FE')],
    ex: ['>is', '>ae', '>eb'],
    other: [['ABD', 'FDB'], ['ABE', 'EBD']],
    packs: [BASE, ISO],
  },
  {
    k: 'pbil',
    name: '角の二等分線と平行線',
    group: G_PF,
    sub: '錯角・同位角から二等辺へ',
    head: '△ABC の∠A の二等分線と BC の交点を\nD とする。C を通り DA に平行な直線と、\nBA の延長との交点を E とする。',
    shapes: [
      (() => {
        const Aa: P2 = [3.2, 4],
          B: P2 = [0, 0],
          C: P2 = [7, 0];
        const ab = Math.hypot(3.2, 4),
          ac = Math.hypot(3.8, 4);
        const D: P2 = [(7 * ab) / (ab + ac), 0];
        const E: P2 = [Aa[0] + (3.2 * ac) / ab, 4 + (4 * ac) / ab];
        return { v: 'x', t: '', src: { pts: { A: Aa, B, C, D, E }, lines: ['BAE', 'BDC'], segs: ['BE', 'BC', 'AC', 'AD', 'CE'], tris: ['ACE'], long: 'AC' }, intro: '$△ABC$ の $∠A$ の二等分線と辺 $BC$ との交点を $D$ とする。$C$ を通って $DA$ に平行な直線と、$BA$ を $A$ のほうへのばした直線との交点を $E$ とする。' } as Shape;
      })(),
    ],
    base: () => [
      { t: '$∠BAD=∠CAD$', f: [eqA('BAD', 'CAD')] },
      { t: '$AD//EC$', f: [parL('AD', 'EC')] },
    ],
    hyps: [],
    n: 0,
    goals: [gS('ac', 'AC', 'AE'), gI('is', 'ACE'), gA('ce', '∠ACE＝∠AEC', 'ACE', 'AEC')],
    ex: ['>ac', '>is'],
    other: [['ABD', 'ACD']],
    packs: [BASE, ISO],
  },
  {
    k: 'pin',
    name: '2つの二等分線と平行線',
    group: G_PF,
    sub: '交点を通って底辺に平行',
    head: '△ABC の∠B、∠C の二等分線の交点を\nI とする。I を通り BC に平行な直線と\nAB、AC の交点を D、E とする。',
    shapes: [
      (() => {
        const a = 7,
          b = Math.hypot(4, 5),
          c = Math.hypot(3, 5),
          s = a + b + c;
        const I: P2 = [(a * 3 + c * a) / s, (a * 5) / s];
        const t = I[1] / 5;
        return { v: 'x', t: '', src: { pts: { A: [3, 5], B: [0, 0], C: [7, 0], I, D: [3 * t, I[1]], E: [7 - 4 * t, I[1]] }, lines: ['ADB', 'AEC', 'DIE'], segs: ['AB', 'AC', 'BC', 'DE', 'BI', 'CI'], tris: ['DBI', 'ECI'], long: 'BC' }, intro: '$△ABC$ の $∠B$ の二等分線と $∠C$ の二等分線の交点を $I$ とする。$I$ を通って $BC$ に平行な直線をひき、$AB$、$AC$ との交点を $D$、$E$ とする。' } as Shape;
      })(),
    ],
    base: () => [
      { t: '$∠DBI=∠CBI$', f: [eqA('DBI', 'CBI')] },
      { t: '$∠ECI=∠BCI$', f: [eqA('ECI', 'BCI')] },
      { t: '$DE//BC$', f: [parL('DE', 'BC')] },
    ],
    hyps: [],
    n: 0,
    goals: [gS('db', 'DB', 'DI'), gS('ec', 'EC', 'EI'), gI('is', 'DBI')],
    ex: ['>db', '>ec', '>is'],
    other: [['DBI', 'IBC']],
    packs: [BASE, ISO],
    after: '$DB=DI$ と $EC=EI$ をたすと、$DE=DB+EC$ も言える。',
  },
  /* ---- 直角三角形 ---- */
  {
    k: 'pdist',
    name: '角の二等分線と垂線',
    group: G_PR,
    sub: '2辺までの距離が等しい',
    head: '∠XOY の内部の点 P から、2辺に垂線\nPA、PB をひく。',
    shapes: [
      {
        v: 'x',
        t: '',
        src: { pts: { O: [0, 0], X: polar([0, 0], 9, 31), Y: polar([0, 0], 9, -31), P: [7.4, 0], A: polar([0, 0], 7.4 * Math.cos((31 * Math.PI) / 180), 31), B: polar([0, 0], 7.4 * Math.cos((31 * Math.PI) / 180), -31) }, lines: ['OAX', 'OBY'], segs: ['OX', 'OY', 'OP', 'PA', 'PB'], tris: ['PAO', 'PBO'] },
        intro: '$∠XOY$ の中に点 $P$ がある。$P$ から2辺 $OX$、$OY$ に垂線をひき、交点を $A$、$B$ とする。',
      },
    ],
    base: () => [{ t: '$∠PAO=∠PBO=90°$', f: [degA('PAO', 90), degA('PBO', 90)] }],
    hyps: [
      { v: 'bi', ...A('∠AOP＝∠BOP', 'AOP', 'BOP') },
      { v: 'pa', ...S('PA', 'PB') },
      { v: 'oa', ...S('OA', 'OB') },
    ],
    n: 1,
    goals: [gS('pa', 'PA', 'PB'), gA('bi', '∠AOP＝∠BOP', 'AOP', 'BOP'), gS('oa', 'OA', 'OB')],
    ex: ['bi>pa', 'pa>bi', 'oa>pa', 'bi>oa'],
    other: [['OAB', 'PAB']],
    packs: [BASE, RIGHT],
    after: '点と直線の距離は、**垂線の長さ**。角の二等分線の上の点は、2辺までの距離が等しい。',
  },
  {
    k: 'pperp',
    name: '底角の頂点からの垂線',
    group: G_PR,
    sub: '2本の垂線の長さ',
    head: '二等辺三角形 ABC（AB＝AC）で、\nB から AC に垂線 BD、C から AB に\n垂線 CE をひき、交点を P とする。',
    shapes: [
      (() => {
        const a: P2 = [4, 7],
          b: P2 = [0, 0],
          c: P2 = [8, 0];
        const n = 16 + 49,
          t = (4 * 8) / n; /* C から CA の向きへ、t の割合の所に D */
        const D: P2 = [8 - 4 * t, 7 * t],
          E: P2 = [4 * t, 7 * t];
        return { v: 'x', t: '', src: { pts: { A: a, B: b, C: c, D, E, P: [4, (4 * D[1]) / D[0]] }, lines: ['AEB', 'ADC', 'BPD', 'CPE'], segs: ['AB', 'AC', 'BC', 'BD', 'CE'], tris: ['EBC', 'DCB', 'ABD', 'ACE'] }, intro: '$AB=AC$ の二等辺三角形 $ABC$ で、$B$ から $AC$ に垂線 $BD$、$C$ から $AB$ に垂線 $CE$ をひき、その交点を $P$ とする。' } as Shape;
      })(),
    ],
    base: () => [abac, { t: '$∠BDC=∠CEB=90°$', f: [degA('BDC', 90), degA('CEB', 90), degA('ADB', 90), degA('AEC', 90)], show: [degA('BDC', 90), degA('CEB', 90)] }],
    hyps: [],
    n: 0,
    goals: [gS('bd', 'BD', 'CE'), gI('ip', 'PBC'), gS('ad', 'AD', 'AE'), gS('be', 'BE', 'CD')],
    ex: ['>bd', '>ip', '>ad', '>be'],
    other: [['PEB', 'PDC']],
    overlap: true,
    packs: [BASE, RIGHT, ISO],
  },
  {
    k: 'phyp',
    name: '底辺の中点からの垂線',
    group: G_PR,
    sub: '二等辺三角形だと示す',
    head: '△ABC の辺 BC の中点 M から、\nAB、AC に垂線 MD、ME をひく。',
    shapes: [
      (() => {
        const t = 16 / 52; /* B から BA の向きへ、BM の正射影 */
        return { v: 'x', t: '', src: { pts: { A: [4, 6], B: [0, 0], C: [8, 0], M: [4, 0], D: [4 * t, 6 * t], E: [8 - 4 * t, 6 * t] }, lines: ['ADB', 'AEC', 'BMC'], segs: ['AB', 'AC', 'BC', 'MD', 'ME'], tris: ['DBM', 'ECM'] }, intro: '$△ABC$ の辺 $BC$ の中点を $M$ とし、$M$ から辺 $AB$、$AC$ に垂線 $MD$、$ME$ をひいた。' } as Shape;
      })(),
    ],
    base: () => [
      { t: '点 $M$ は $BC$ の中点', f: [eqS('BM', 'CM')] },
      { t: '$∠MDB=∠MEC=90°$', f: [degA('MDB', 90), degA('MEC', 90)] },
    ],
    hyps: [
      { v: 'md', ...S('MD', 'ME') },
      { v: 'bd', ...S('BD', 'CE') },
    ],
    n: 1,
    goals: [gS('ab', 'AB', 'AC'), gI('is', 'ABC'), gA('bb', '∠B＝∠C', 'DBM', 'ECM')],
    ex: ['md>ab', 'bd>is', 'md>bb', 'md>is'],
    other: [['ADM', 'AEM']],
    packs: [BASE, RIGHT, ISO],
  },
  {
    k: 'pcut',
    name: '斜辺の上に写した図',
    group: G_PR,
    sub: '共通な斜辺を使う',
    head: '∠C＝90° の直角三角形 ABC で、\n斜辺 AB 上に、BD＝BC の点 D をとる。\nD を通る AB の垂線と\nAC の交点を E とする。',
    shapes: [
      (() => {
        /* C を右下、B を右上、A を左下に置く */
        const c: P2 = [8, 0],
          b: P2 = [8, 5.4],
          a: P2 = [0, 0];
        const ab = Math.hypot(8, 5.4),
          k = 5.4 / ab;
        const D: P2 = [8 - 8 * k, 5.4 - 5.4 * k];
        const e = (ab * (1 - k)) / (8 / ab);
        return { v: 'x', t: '', src: { pts: { A: a, B: b, C: c, D, E: [e, 0] }, lines: ['ADB', 'AEC'], segs: ['AB', 'BC', 'AC', 'DE', 'BE'], tris: ['BDE', 'BCE'] }, intro: '$∠C=90°$ の直角三角形 $ABC$ の斜辺 $AB$ の上に、$BD=BC$ となる点 $D$ をとる。$D$ を通る $AB$ の垂線と辺 $AC$ との交点を $E$ とする。' } as Shape;
      })(),
    ],
    base: () => [
      { t: '$BD=BC$', f: [eqS('BD', 'BC')] },
      { t: '$∠BDE=∠BCE=90°$', f: [degA('BDE', 90), degA('BCE', 90)] },
    ],
    hyps: [],
    n: 0,
    goals: [gS('de', 'DE', 'CE'), gA('bi', '∠DBE＝∠CBE', 'DBE', 'CBE')],
    ex: ['>de', '>bi'],
    other: [['ADE', 'BCE'], ['ADE', 'ABC']],
    packs: [BASE, RIGHT],
  },
  {
    k: 'prt2',
    name: '直角二等辺と2本の垂線',
    group: G_PR,
    sub: '90°から同じ角をひく',
    head: '∠A＝90°、AB＝AC の直角二等辺三角形\nABC の頂点 A を通る直線に、\n垂線 BD、CE をひく。',
    shapes: [
      (() => {
        const A0: P2 = [0, 0],
          B = polar(A0, 6, 142),
          C = polar(A0, 6, 52);
        return { v: 'x', t: '', src: { pts: { A: A0, B, C, D: [B[0], 0], E: [C[0], 0] }, lines: ['DAE'], segs: ['AB', 'AC', 'BC', 'DE', 'BD', 'CE'], tris: ['ABD', 'CAE'] }, intro: '$∠BAC=90°$、$AB=AC$ の直角二等辺三角形 $ABC$ がある。頂点 $A$ を通る直線に、$B$、$C$ から垂線 $BD$、$CE$ をひいた。' } as Shape;
      })(),
    ],
    base: () => [abac, { t: '$∠BAC=90°$', f: [degA('BAC', 90)] }, { t: '$∠ADB=∠CEA=90°$', f: [degA('ADB', 90), degA('CEA', 90)] }],
    hyps: [],
    n: 0,
    goals: [gS('bd', 'BD', 'AE'), gS('ad', 'AD', 'CE'), gA('an', '∠ABD＝∠CAE', 'ABD', 'CAE')],
    ex: ['>bd', '>ad'],
    other: [['ABC', 'ABD']],
    packs: [BASE, RIGHT, SUM],
    after: '$BD=AE$、$AD=CE$ をたすと、$DE=BD+CE$ も言える。',
  },
];
