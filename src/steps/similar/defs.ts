/* 図の中の相似：図のつながり・仮定・相似な三角形の組を、ここにまとめて書く。
 *
 * 証明の問題（proof.ts）も、長さを求める問題（nest.ts）も、同じ図を使う。
 * src の引数は「だいたいの形を決める数」。入力の長さに合わせて形を変えるが、つぶれないように、見やすい範囲でとめる。 */
import { foot, lerpP, meet, polar, type P2 } from '../../figure/geom.ts';
import { seg, txt, type El } from '../../figure/scene.ts';
import { BASE, PARA, SIM, SUM, degA, eqA, given, isA, lenS, parL, perpL, type Dia, type Diagram, type Given, type Pack } from '../../kit/proof.ts';

export interface FigDef {
  v: string;
  /** えらぶときの名前 */
  t: string;
  /** 図の説明（rich） */
  intro: string;
  /** p、q は、形を決める数（図ごとに意味がちがう。省くと見本の形） */
  src: (p?: number, q?: number) => Diagram;
  given: (d: Dia) => Given[];
  /** 相似な三角形（対応する順） */
  pair: [string, string];
  /** 比の式：1つめ:2つめ＝3つめ:4つめ */
  ratio: [string, string, string, string];
  /** かけ算の式にすると、きれいな形になる図だけ */
  prod?: [string, string, string, string];
  extra?: (d: Dia) => El[];
  /** 重なっていて見にくい図 */
  overlap: boolean;
  /** 「どの三角形？」の、まちがいの候補 */
  other?: [string, string][];
  alt: string;
}
export const PACKS: Pack[] = [BASE, SUM, PARA, SIM];
export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
/** 書いてある長さに、いちばん近い形をえらぶ（同じくらいなら、先に書いた形）。
 *  「3cm の辺が、9cm の辺より長い」図にならないように、3つめの長さの割合にも合わせる */
export const nearest = <T>(list: readonly T[], ratio: (x: T) => number, want: number): T => {
  const far = (x: T): number => Math.max(0, Math.abs(Math.log(ratio(x) / want)) - 0.06);
  return list.reduce((a, b) => (far(b) < far(a) - 1e-6 ? b : a));
};

/** 三角形 ABC の形の候補：A の横、A の高さ、BC */
const PARAS: [number, number, number][] = [[3.4, 6.4, 9.4], [3, 6.4, 8.4], [2.6, 6.6, 7.4], [2.4, 7, 6.4], [2, 7.4, 5.4], [3.4, 6, 9.8], [3.2, 5.4, 10], [3, 4.8, 10], [2.6, 4.4, 10], [4.6, 6.2, 8.6], [5.6, 6, 8.2], [6.2, 5.4, 8.4], [6.8, 4.8, 8.8]];
/** 砂時計の形の候補：A の横（左へ）、B の横（右へ）、A と B の高さ */
const HOURS: [number, number, number][] = [[2.3, 1.7, 1.7], [2, 2, 1.7], [1.7, 2.3, 1.7], [1.4, 2.6, 1.7], [1.1, 2.9, 1.6], [0.8, 3.1, 1.5], [2.6, 1.4, 1.7], [2.9, 1.1, 1.6], [3.1, 0.8, 1.5], [2, 1.5, 2], [1.8, 1.2, 2.2], [1.7, 0.9, 2.4], [1.5, 0.7, 2.5]];

const para: FigDef = {
  v: 'para',
  t: 'DE // BC の三角形',
  intro: '$△ABC$ の辺 $AB$ 上に点 $D$、辺 $AC$ 上に点 $E$ があり、$DE//BC$。',
  /* q は、AB を1としたときの長さ。正の数なら BC、負の数なら AC（− をとった長さ） */
  src: (p = 0.6, q = 1.3) => {
    const t = clamp(p, 0.36, 0.72);
    const [ax, ay, c] = nearest(PARAS, ([x, y, w]) => (q > 0 ? w : Math.hypot(w - x, y)) / Math.hypot(x, y), Math.abs(q));
    const [A, B, C]: P2[] = [[ax, ay], [0, 0], [c, 0]];
    return { pts: { A, B, C, D: lerpP(A, B, t), E: lerpP(A, C, t) }, lines: ['ADB', 'AEC'], segs: ['AB', 'AC', 'BC', 'DE'], tris: ['ADE', 'ABC'] };
  },
  given: (d) => [given(d, parL('DE', 'BC'))],
  pair: ['ADE', 'ABC'],
  ratio: ['AD', 'AB', 'DE', 'BC'],
  overlap: true,
  other: [['ADE', 'DBE'], ['ADE', 'ACB']],
  alt: '三角形 ABC の辺 AB 上の点 D と、辺 AC 上の点 E を結ぶ線分 DE が、辺 BC に平行な図',
};
const hour: FigDef = {
  v: 'hour',
  t: '砂時計の形（AB // CD）',
  intro: '線分 $AD$ と $BC$ が点 $O$ で交わり、$AB//CD$。',
  /* q は、OA を1としたときの長さ。正の数なら AB、負の数なら OB（− をとった長さ） */
  src: (p = 1.5, q = 1.4) => {
    const r = clamp(p, 0.52, 1.9);
    const [a, b, h] = nearest(HOURS, ([x, y, z]) => (q > 0 ? x + y : Math.hypot(y, z)) / Math.hypot(x, z), Math.abs(q));
    const A: P2 = [-a, h],
      B: P2 = [b, h];
    return { pts: { O: [0, 0], A, B, C: [-B[0] * r, -B[1] * r], D: [-A[0] * r, -A[1] * r] }, lines: ['AOD', 'BOC'], segs: ['AD', 'BC', 'AB', 'CD'], tris: ['OAB', 'ODC'], dir: { O: 0 } };
  },
  given: (d) => [given(d, parL('AB', 'CD'))],
  pair: ['OAB', 'ODC'],
  ratio: ['OA', 'OD', 'AB', 'DC'],
  overlap: false,
  other: [['OAB', 'OCD'], ['ABC', 'DCB']],
  alt: '線分 AD と BC が点 O で交わり、AB と CD が平行な、砂時計の形の図',
};
const anti: FigDef = {
  v: 'anti',
  t: '∠ADE ＝ ∠ACB の図',
  intro: '$△ABC$ の辺 $AB$ 上に点 $D$、辺 $AC$ 上に点 $E$ があり、$∠ADE=∠ACB$。',
  /* p は AD÷AC、q は AB÷AC */
  src: (p = 0.52, q = 0.86) => {
    const u = clamp(q, 0.8, 1.22),
      v = clamp(p, 0.42, Math.min(0.72, u * 0.78));
    const A: P2 = [0, 0];
    return { pts: { A, B: polar(A, 8 * u, 234), C: polar(A, 8, 297), D: polar(A, 8 * v, 234), E: polar(A, 8 * u * v, 297) }, lines: ['ADB', 'AEC'], segs: ['AB', 'AC', 'BC', 'DE'], tris: ['ADE', 'ACB'] };
  },
  given: (d) => [given(d, eqA('ADE', 'ACB'))],
  pair: ['ADE', 'ACB'],
  ratio: ['AD', 'AC', 'AE', 'AB'],
  prod: ['AB', 'AD', 'AC', 'AE'],
  overlap: true,
  other: [['ADE', 'ABC'], ['ADE', 'EDB']],
  alt: '三角形 ABC の辺 AB 上の点 D と、辺 AC 上の点 E を結び、角 ADE と角 ACB が等しい図。DE と BC は平行ではない',
};
const share: FigDef = {
  v: 'share',
  t: '∠ABD ＝ ∠ACB の図',
  intro: '$△ABC$ の辺 $AC$ 上に点 $D$ があり、$∠ABD=∠ACB$。',
  /* p は AB÷AC */
  src: (p = 0.68) => {
    const u = clamp(p, 0.6, 0.82);
    return { pts: { A: [0, 0], C: [10, 0], B: polar([0, 0], 10 * u, 52), D: [10 * u * u, 0] }, lines: ['ADC'], segs: ['AB', 'BC', 'AC', 'BD'], tris: ['ABD', 'ACB'] };
  },
  given: (d) => [given(d, eqA('ABD', 'ACB'))],
  pair: ['ABD', 'ACB'],
  ratio: ['AB', 'AC', 'AD', 'AB'],
  prod: ['AB', 'AB', 'AC', 'AD'],
  overlap: true,
  other: [['ABD', 'CBD'], ['ABD', 'ABC']],
  alt: '三角形 ABC の辺 AC 上の点 D と頂点 B を結び、角 ABD と角 ACB が等しい図',
};
const altSrc = (p = 0.34): Diagram => {
  const t = clamp(p, 0.2, 0.8);
  return { pts: { A: [10 * t, 10 * Math.sqrt(t * (1 - t))], B: [0, 0], C: [10, 0], D: [10 * t, 0] }, lines: ['BDC'], segs: ['AB', 'AC', 'BC', 'AD'], tris: ['ABC', 'DBA', 'DAC'] };
};
const altGiven = (d: Dia): Given[] => [given(d, degA('BAC', 90)), given(d, perpL('AD', 'BC'))];
const altIntro = '$∠A=90°$ の直角三角形 $ABC$ で、頂点 $A$ から辺 $BC$ に垂線 $AD$ をひく。';
const altAlt = '角 A が直角の三角形 ABC で、頂点 A から斜辺 BC に垂線 AD をひいた図';
const alt: FigDef = {
  v: 'alt',
  t: '直角の頂点からの垂線（大と小）',
  intro: altIntro,
  src: altSrc,
  given: altGiven,
  pair: ['ABC', 'DBA'],
  ratio: ['BA', 'BD', 'BC', 'BA'],
  prod: ['AB', 'AB', 'BD', 'BC'],
  overlap: true,
  other: [['ABD', 'ABC'], ['ABC', 'DAC']],
  alt: altAlt,
};
const altc: FigDef = { ...alt, v: 'altc', pair: ['ABC', 'DAC'], ratio: ['CA', 'CD', 'BC', 'AC'], prod: ['AC', 'AC', 'CD', 'BC'], other: [['ABC', 'DCA'], ['ABC', 'ABD']] };
const alt2: FigDef = {
  ...alt,
  v: 'alt2',
  t: '直角の頂点からの垂線（小と小）',
  pair: ['DBA', 'DAC'],
  ratio: ['DB', 'DA', 'DA', 'DC'],
  prod: ['AD', 'AD', 'BD', 'CD'],
  overlap: false,
  other: [['DBA', 'DCA'], ['ABD', 'ABC']],
};
const perp2: FigDef = {
  v: 'perp2',
  t: '2本の垂線 BD と CE',
  intro: '$△ABC$ の頂点 $B$ から辺 $AC$ に垂線 $BD$、頂点 $C$ から辺 $AB$ に垂線 $CE$ をひく。',
  src: () => {
    const [A, B, C]: P2[] = [[3.7, 6.6], [0, 0], [9.2, 0]];
    return { pts: { A, B, C, D: foot(B, A, C), E: foot(C, A, B) }, lines: ['ADC', 'AEB'], segs: ['AB', 'BC', 'CA', 'BD', 'CE'], tris: ['ABD', 'ACE'] };
  },
  given: (d) => [given(d, perpL('BD', 'AC')), given(d, perpL('CE', 'AB'))],
  pair: ['ABD', 'ACE'],
  ratio: ['AB', 'AC', 'AD', 'AE'],
  prod: ['AB', 'AE', 'AC', 'AD'],
  overlap: true,
  other: [['ABD', 'CBD'], ['ABD', 'CBE']],
  alt: '三角形 ABC の頂点 B から辺 AC に垂線 BD、頂点 C から辺 AB に垂線 CE をひいた図',
};
const trap: FigDef = {
  v: 'trap',
  t: '台形の対角線',
  intro: '$AD//BC$ の台形 $ABCD$ で、対角線 $AC$ と $BD$ の交点を $O$ とする。',
  /* p は BC÷AD */
  src: (p = 1.7) => {
    const r = clamp(p, 0.55, 2);
    const A: P2 = [-1.7, 1.9],
      D: P2 = [2.5, 1.9];
    return { pts: { O: [0, 0], A, D, C: [-A[0] * r, -A[1] * r], B: [-D[0] * r, -D[1] * r] }, lines: ['AOC', 'BOD'], segs: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD'], tris: ['OAD', 'OCB'], dir: { O: 0 } };
  },
  given: (d) => [given(d, parL('AD', 'BC'))],
  pair: ['OAD', 'OCB'],
  ratio: ['OA', 'OC', 'AD', 'CB'],
  overlap: false,
  other: [['OAD', 'OBC'], ['OAB', 'ODC']],
  alt: 'AD と BC が平行な台形 ABCD で、対角線 AC と BD が点 O で交わる図',
};
const pg: FigDef = {
  v: 'pg',
  t: '平行四辺形の中',
  intro: '平行四辺形 $ABCD$ の辺 $BC$ 上に点 $E$ をとり、$AE$ と対角線 $BD$ の交点を $F$ とする。',
  /* p は BE÷BC */
  src: (p = 0.6) => {
    const t = clamp(p, 0.4, 0.8);
    const [A, B, C, D]: P2[] = [[1.8, 4.6], [0, 0], [7.4, 0], [9.2, 4.6]];
    const E: P2 = [7.4 * t, 0];
    return { pts: { A, B, C, D, E, F: meet(A, E, B, D)! }, lines: ['BEC', 'AFE', 'BFD'], segs: ['AB', 'BC', 'CD', 'DA', 'AE', 'BD'], tris: ['FAD', 'FEB'], dir: { F: 163 } };
  },
  given: () => [{ t: '四角形 $ABCD$ は平行四辺形', f: [isA('ABCD', '平行四辺形')], show: [parL('AD', 'BC')] }],
  pair: ['FAD', 'FEB'],
  ratio: ['FA', 'FE', 'AD', 'EB'],
  overlap: false,
  other: [['FAD', 'FBE'], ['ABF', 'EBF']],
  alt: '平行四辺形 ABCD の辺 BC 上の点 E と頂点 A を結び、対角線 BD との交点を F とした図',
};
const SIXTY = (d: Dia, a: string[]): Given => ({ t: '$△ABC$ は正三角形', f: a.map((x) => degA(x, 60)), why: '$△ABC$ は正三角形だから、', show: a.filter((x) => d.src.tris!.some(() => true) && x.length === 3).map((x) => degA(x, 60)) });
const eq60: FigDef = {
  v: 'eq60',
  t: '正三角形と ∠ADE ＝ 60°',
  intro: '正三角形 $ABC$ の辺 $BC$ 上に点 $D$、辺 $AC$ 上に点 $E$ があり、$∠ADE=60°$。',
  /* p は BD÷BC */
  src: (p = 0.36) => {
    const t = clamp(p, 0.22, 0.78);
    const [A, B, C]: P2[] = [[5, 5 * Math.sqrt(3)], [0, 0], [10, 0]];
    return { pts: { A, B, C, D: [10 * t, 0], E: lerpP(C, A, t * (1 - t)) }, lines: ['BDC', 'AEC'], segs: ['AB', 'BC', 'CA', 'AD', 'DE'], tris: ['ABD', 'DCE'] };
  },
  given: (d) => [SIXTY(d, ['ABD', 'DCE']), given(d, degA('ADE', 60))],
  pair: ['ABD', 'DCE'],
  ratio: ['AB', 'DC', 'BD', 'CE'],
  overlap: false,
  other: [['ABD', 'ADE'], ['ABD', 'ECD']],
  alt: '正三角形 ABC の辺 BC 上に点 D、辺 AC 上に点 E があり、角 ADE が 60°の図',
};
const RECT = (a: string[]): Given => ({ t: '四角形 $ABCD$ は長方形', f: a.map((x) => degA(x, 90)), why: '長方形の角は $90°$ だから、' });
const sq: FigDef = {
  v: 'sq',
  t: '長方形と ∠AEF ＝ 90°',
  intro: '長方形 $ABCD$ の辺 $BC$ 上に点 $E$、辺 $CD$ 上に点 $F$ があり、$∠AEF=90°$。',
  /* p は BE÷BC、q は AB÷BC */
  src: (p = 0.36, q = 0.62) => {
    const t = clamp(p, 0.22, 0.78),
      h = clamp(q, Math.sqrt(t * (1 - t)) + 0.04, 0.8);
    const w = 10;
    return { pts: { A: [0, h * w], B: [0, 0], C: [w, 0], D: [w, h * w], E: [w * t, 0], F: [w, (w * t * (1 - t)) / h] }, lines: ['BEC', 'CFD'], segs: ['AB', 'BC', 'CD', 'DA', 'AE', 'EF'], tris: ['ABE', 'ECF'] };
  },
  given: (d) => [RECT(['ABE', 'ECF']), given(d, degA('AEF', 90))],
  pair: ['ABE', 'ECF'],
  ratio: ['AB', 'EC', 'BE', 'CF'],
  overlap: false,
  other: [['ABE', 'AEF'], ['ABE', 'FCE']],
  alt: '長方形 ABCD の辺 BC 上に点 E、辺 CD 上に点 F があり、角 AEF が直角の図',
};
/** 折る前の線（点線）と、折る前の点の名前 */
const ghost = (ends: [P2, P2][], p: P2, name: string, dx: number, dy: number): El[] => [...ends.map(([a, b], i) => seg(`old${i}`, a, b, { dash: true, w: 1.8, o: 0.55, enter: 'none' })), txt('oldv', p, name, { dx, dy, size: 15, o: 0.75, enter: 'none' })];
const fold: FigDef = {
  v: 'fold',
  t: '長方形の折り返し',
  intro: '長方形 $ABCD$ の紙を、$AE$ を折り目として折ると、頂点 $D$ が辺 $BC$ 上の点 $F$ に重なった。',
  /* p は BF÷AF */
  src: (p = 0.6) => {
    const c = 10,
      b = 10 * clamp(p, 0.38, 0.84),
      a = Math.sqrt(c * c - b * b);
    return { pts: { A: [0, a], B: [0, 0], C: [c, 0], F: [b, 0], E: [c, (b * (c - b)) / a] }, lines: ['BFC'], segs: ['AB', 'BC', 'CE', 'AF', 'FE', 'AE'], tris: ['ABF', 'FCE'], dir: { E: 0 } };
  },
  given: () => [
    { t: '四角形 $ABCD$ は長方形', f: [degA('ABF', 90), degA('FCE', 90)], why: '長方形の角は $90°$ だから、' },
    { t: '折り返した角は等しいので、$∠AFE=∠D=90°$', f: [degA('AFE', 90)] },
  ],
  pair: ['ABF', 'FCE'],
  ratio: ['AB', 'FC', 'BF', 'CE'],
  extra: (d) => {
    const D: P2 = [d.P.C[0], d.P.A[1]];
    return ghost([[d.P.A, D], [d.P.E, D]], D, 'D', 9, -9);
  },
  overlap: false,
  other: [['ABF', 'AFE'], ['ABF', 'ECF']],
  alt: '長方形 ABCD の紙を、AE を折り目として折り、頂点 D が辺 BC 上の点 F に重なった図',
};
const tri60: FigDef = {
  v: 'tri60',
  t: '正三角形の折り返し',
  intro: '正三角形 $ABC$ の紙を、$DE$ を折り目として折ると、頂点 $A$ が辺 $BC$ 上の点 $F$ に重なった。（$D$ は $AB$ 上、$E$ は $AC$ 上）',
  /* p は BF÷BC */
  src: (p = 0.28) => {
    const t = clamp(p, 0.18, 0.82);
    const [A, B, C]: P2[] = [[5, 5 * Math.sqrt(3)], [0, 0], [10, 0]];
    const bd = (1 - t * t) / (2 - t),
      u = 1 - t,
      ce = (1 - u * u) / (2 - u);
    return { pts: { B, C, F: [10 * t, 0], D: lerpP(B, A, bd), E: lerpP(C, A, ce) }, lines: ['BFC'], segs: ['BD', 'BC', 'CE', 'DF', 'FE', 'DE'], tris: ['DBF', 'FCE'], dir: { D: 150, E: 30 } };
  },
  given: () => [
    { t: '$△ABC$ は正三角形', f: [degA('DBF', 60), degA('FCE', 60)], why: '$△ABC$ は正三角形だから、' },
    { t: '折り返した角は等しいので、$∠DFE=∠A=60°$', f: [degA('DFE', 60)] },
  ],
  pair: ['DBF', 'FCE'],
  ratio: ['DB', 'FC', 'BF', 'CE'],
  extra: (d) => {
    const A = meet(d.P.B, d.P.D, d.P.C, d.P.E)!;
    return ghost([[d.P.D, A], [d.P.E, A]], A, 'A', 0, -12);
  },
  overlap: false,
  other: [['DBF', 'DFE'], ['DBF', 'ECF']],
  alt: '正三角形 ABC の紙を、DE を折り目として折り、頂点 A が辺 BC 上の点 F に重なった図',
};

/** 長さが分かっている図（2組の辺の比とその間の角）。長さどおりにかく */
export function rarDef(ab: number, ac: number, ad: number, ae: number, cross: boolean): FigDef {
  /* D・E が辺のまん中あたりにあると、辺ぜんたいの長さの数と重なる。名前を、数の下へ下げる */
  const near = (r: number): boolean => Math.abs(r - 0.5) < 0.12;
  const dir: Record<string, number> = { ...(near(ad / ab) ? { D: 195 } : {}), ...(near(ae / ac) ? { E: 345 } : {}) };
  return {
    v: 'rar',
    t: '辺の長さが分かっている図',
    intro: `$△ABC$ の辺 $AB$ 上に点 $D$、辺 $AC$ 上に点 $E$ があり、$AB=${ab}$、$AC=${ac}$、$AD=${ad}$、$AE=${ae}$。`,
    src: () => {
      const A: P2 = [0, 0];
      return { pts: { A, B: polar(A, ab, 236), C: polar(A, ac, 299), D: polar(A, ad, 236), E: polar(A, ae, 299) }, lines: ['ADB', 'AEC'], segs: ['AB', 'AC', 'BC', 'DE'], tris: cross ? ['ADE', 'ACB'] : ['ADE', 'ABC'], dir };
    },
    given: () => (['AB', 'AC', 'AD', 'AE'] as const).map((s, i) => ({ t: `$${s}=${[ab, ac, ad, ae][i]}$`, f: [lenS(s, [ab, ac, ad, ae][i])] })),
    pair: cross ? ['ADE', 'ACB'] : ['ADE', 'ABC'],
    ratio: cross ? ['AD', 'AC', 'DE', 'CB'] : ['AD', 'AB', 'DE', 'BC'],
    overlap: true,
    other: cross ? [['ADE', 'ABC'], ['ADE', 'EDB']] : [['ADE', 'ACB'], ['ADE', 'DBE']],
    alt: '三角形 ABC の辺 AB 上に点 D、辺 AC 上に点 E があり、AB、AC、AD、AE の長さが分かっている図',
  };
}
const rar = rarDef(9, 12, 4, 3, true);

export const DEFS: FigDef[] = [para, hour, trap, pg, anti, share, perp2, rar, alt, alt2, sq, eq60, fold, tri60, altc];
export const def = (v: string): FigDef => DEFS.find((f) => f.v === v)!;
