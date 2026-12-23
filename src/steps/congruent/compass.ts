/* 作図が正しいことの証明（レベル4）。
 *
 * コンパスの弧を1つずつかいていき、「同じ開き ＝ 等しい長さ」を仮定として読みとる。
 * そのあとは、ふつうの証明と同じ（src/kit/proof.ts が証明を見つける）。
 * 作図の手順（CONS）は、「仮定と結論」の問題（hyp.ts）でも使う。 */
import { dirOf, dist, polar, type P2 } from '../../figure/geom.ts';
import { arc, dotp, seg, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps } from '../../kit/build.ts';
import { left, say } from '../../kit/line.ts';
import { Dia, ProofFig, ProofWriter, Prover, altOf, eqA, eqS, factMx, names, parL, perpL, type Diagram, type Fact, type Given, type Mark } from '../../kit/proof.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import type { Job, Part } from './job.ts';
import { plainText } from './pf.ts';

export const G_USE = '作図と利用';

/** コンパスの弧。n は、同じ開きなら同じ番号 */
interface ArcDef {
  c: string;
  /** 弧が通る点 */
  to: string;
  n: number;
}
interface Stage {
  label: string;
  /** 手順の文（rich） */
  t: string;
  d: string;
  arcs?: ArcDef[];
  /** この手順で引く線・名前がつく点 */
  segs?: string[];
  pts?: string[];
}
export interface Con {
  v: string;
  /** 選択肢の文 */
  t: string;
  /** 何の作図か（rich） */
  intro: string;
  src: Diagram;
  /** はじめから引いてある線と点 */
  first: { segs: string[]; pts: string[] };
  stages: Stage[];
  /** 作図から分かる、等しい長さ */
  hyps: { f: Fact; /** どうして等しいか */ by: string; n: number }[];
  goal: Fact;
  /** 結論を、言葉で言うと（rich） */
  means: string;
  /** 証明のためにひく線と、まちがえて結びやすい所（一言つき） */
  aid: string[];
  aidNg: [string, string];
  /** 仮定を読みとる問いの、まちがいの候補 */
  ng: [string, string][];
  other: [string, string][];
}
const NUM = '①②③④⑤';
const O0: P2 = [0, 0];

/** 角の二等分線・等しい角で使う点 */
const cross2 = (a: P2, ra: number, b: P2, rb: number, up: 1 | -1): P2 => {
  const d = dist(a, b),
    x = (d * d + ra * ra - rb * rb) / (2 * d),
    y = Math.sqrt(Math.max(0, ra * ra - x * x)) * up,
    t = dirOf(a, b);
  const p = polar(a, x, t);
  return polar(p, y, t + 90);
};
const bi = (() => {
  const A = polar(O0, 4.6, 29),
    B = polar(O0, 4.6, -29);
  return { O: O0, A, X: polar(O0, 8.2, 29), B, Y: polar(O0, 8.2, -29), P: cross2(A, 3.7, B, 3.7, 1) };
})();
const pb = (() => {
  const A: P2 = [0, 0],
    B: P2 = [8.4, 0];
  return { A, B, P: cross2(A, 5.4, B, 5.4, 1), Q: cross2(A, 5.4, B, 5.4, -1), M: [4.2, 0] as P2 };
})();
const cp = (() => {
  const C = polar([8, 0], 4, 40),
    A = polar(O0, 4, 40);
  return { O: O0, A, X: polar(O0, 6, 40), B: [4, 0] as P2, Y: [6, 0] as P2, P: [8, 0] as P2, C, R: polar([8, 0], 6, 40), D: [12, 0] as P2, Q: [14, 0] as P2 };
})();

export const CONS: Con[] = [
  {
    v: 'bi',
    t: '角の二等分線',
    intro: '$∠XOY$ の二等分線を、コンパスと定規で作図した。',
    src: { pts: bi, lines: ['OAX', 'OBY'], segs: ['OX', 'OY', 'OP', 'AP', 'BP'], tris: ['OAP', 'OBP'] },
    first: { segs: ['OX', 'OY'], pts: ['O', 'X', 'Y'] },
    stages: [
      { label: '角の頂点から円', t: '点 $O$ を中心に円をかき、$OX$、$OY$ との交点を $A$、$B$ とする', d: 'コンパスの針を $O$ に置き、開きを変えずに、2つの辺に印をつける', arcs: [{ c: 'O', to: 'A', n: 1 }, { c: 'O', to: 'B', n: 1 }], pts: ['A', 'B'] },
      { label: '2つの点から円', t: '$A$、$B$ を中心に、等しい半径の円をかき、交点を $P$ とする', d: '針を $A$ に、次に $B$ に置く。このとき、コンパスの **開きは変えない**', arcs: [{ c: 'A', to: 'P', n: 2 }, { c: 'B', to: 'P', n: 2 }], pts: ['P'] },
      { label: '線をひく', t: '$O$ と $P$ を結ぶ', d: 'これが、$∠XOY$ の二等分線になるはず。でも、本当に2等分されているかな？', segs: ['OP'] },
    ],
    hyps: [
      { f: eqS('OA', 'OB'), by: '①の円の半径', n: 1 },
      { f: eqS('AP', 'BP'), by: '②の、等しい半径', n: 2 },
    ],
    goal: eqA('AOP', 'BOP'),
    means: '$OP$ が $∠XOY$ を2等分する',
    aid: ['AP', 'BP'],
    aidNg: ['$AB$ だけ', '$OP$ の両がわに、三角形が1つずつできるかな？ $∠AOP$ と $∠BOP$ をふくむ三角形をつくろう'],
    ng: [
      ['$∠AOP=∠BOP$', 'それは、これから示すこと（結論）だよ。作図の **手順** に書いてあることをえらぼう'],
      ['$OA=AP$', '①と②で、コンパスの開きが同じとは、書いていないよ'],
    ],
    other: [
      ['OAB', 'PAB'],
      ['OAP', 'PAB'],
    ],
  },
  {
    v: 'mid',
    t: '線分の垂直二等分線（中点を通る）',
    intro: '線分 $AB$ の垂直二等分線を、コンパスと定規で作図した。',
    src: { pts: { A: pb.A, B: pb.B, P: pb.P, Q: pb.Q, M: pb.M }, lines: ['AMB', 'PMQ'], segs: ['AB', 'PQ', 'PM', 'AP', 'BP', 'AQ', 'BQ'], tris: ['PAQ', 'PBQ', 'PAM', 'PBM'], dir: { M: 315 } },
    first: { segs: ['AB'], pts: ['A', 'B'] },
    stages: [
      { label: 'A から円', t: '点 $A$ を中心に、円をかく', d: '開きは、$AB$ の半分より大きくする（小さいと、次の円と交わらない）', arcs: [{ c: 'A', to: 'P', n: 1 }, { c: 'A', to: 'Q', n: 1 }] },
      { label: 'B から、同じ半径の円', t: '点 $B$ を中心に、等しい半径の円をかき、交点を $P$、$Q$ とする', d: 'コンパスの **開きは変えない**', arcs: [{ c: 'B', to: 'P', n: 1 }, { c: 'B', to: 'Q', n: 1 }], pts: ['P', 'Q'] },
      { label: '線をひく', t: '$P$ と $Q$ を結ぶ。$AB$ との交点を $M$ とする', d: '$M$ は、本当に $AB$ のまん中かな？', segs: ['PQ'], pts: ['M'] },
    ],
    hyps: [
      { f: eqS('AP', 'BP'), by: '等しい半径', n: 1 },
      { f: eqS('AQ', 'BQ'), by: '等しい半径', n: 1 },
    ],
    goal: eqS('AM', 'BM'),
    means: '$M$ が $AB$ の中点になる',
    aid: ['AP', 'BP', 'AQ', 'BQ'],
    aidNg: ['$AP$ と $AQ$ だけ', '三角形が、片がわにしかできないよ。くらべる相手が要るね'],
    ng: [
      ['$AM=BM$', 'それは、これから示すこと（結論）だよ。作図の **手順** に書いてあることをえらぼう'],
      ['$PQ=AB$', '$PQ$ と $AB$ の長さは、コンパスでくらべていないよ'],
    ],
    other: [
      ['APB', 'AQB'],
      ['PAM', 'QBM'],
    ],
  },
  {
    v: 'perp',
    t: '線分の垂直二等分線（垂直に交わる）',
    intro: '線分 $AB$ の垂直二等分線を、コンパスと定規で作図した。',
    src: { pts: { A: pb.A, B: pb.B, P: pb.P, Q: pb.Q, M: pb.M }, lines: ['AMB', 'PMQ'], segs: ['AB', 'PQ', 'PM', 'AP', 'BP', 'AQ', 'BQ'], tris: ['PAQ', 'PBQ', 'PAM', 'PBM'], dir: { M: 315 } },
    first: { segs: ['AB'], pts: ['A', 'B'] },
    stages: [
      { label: 'A から円', t: '点 $A$ を中心に、円をかく', d: '開きは、$AB$ の半分より大きくする（小さいと、次の円と交わらない）', arcs: [{ c: 'A', to: 'P', n: 1 }, { c: 'A', to: 'Q', n: 1 }] },
      { label: 'B から、同じ半径の円', t: '点 $B$ を中心に、等しい半径の円をかき、交点を $P$、$Q$ とする', d: 'コンパスの **開きは変えない**', arcs: [{ c: 'B', to: 'P', n: 1 }, { c: 'B', to: 'Q', n: 1 }], pts: ['P', 'Q'] },
      { label: '線をひく', t: '$P$ と $Q$ を結ぶ。$AB$ との交点を $M$ とする', d: '$PQ$ と $AB$ は、本当に垂直かな？', segs: ['PQ'], pts: ['M'] },
    ],
    hyps: [
      { f: eqS('AP', 'BP'), by: '等しい半径', n: 1 },
      { f: eqS('AQ', 'BQ'), by: '等しい半径', n: 1 },
    ],
    goal: perpL('PQ', 'AB'),
    means: '$PQ$ が $AB$ に垂直になる',
    aid: ['AP', 'BP', 'AQ', 'BQ'],
    aidNg: ['$AP$ と $AQ$ だけ', '三角形が、片がわにしかできないよ。くらべる相手が要るね'],
    ng: [
      ['$PQ⊥AB$', 'それは、これから示すこと（結論）だよ。作図の **手順** に書いてあることをえらぼう'],
      ['$PM=QM$', '図ではそう見えるけれど、手順には書いていないよ'],
    ],
    other: [
      ['APB', 'AQB'],
      ['PAM', 'QBM'],
    ],
  },
  {
    v: 'on',
    t: '直線上の点を通る垂線',
    intro: '直線 $XY$ 上の点 $P$ を通る、$XY$ の垂線を作図した。',
    src: { pts: { X: [-5.4, 0], A: [-3.2, 0], P: [0, 0], B: [3.2, 0], Y: [5.4, 0], Q: [0, 4] }, lines: ['XAPBY'], segs: ['XY', 'PQ', 'QA', 'QB'], tris: ['QAP', 'QBP'] },
    first: { segs: ['XY'], pts: ['X', 'Y', 'P'] },
    stages: [
      { label: 'P から円', t: '点 $P$ を中心に円をかき、直線との交点を $A$、$B$ とする', d: '針を $P$ に置き、開きを変えずに、左右に印をつける', arcs: [{ c: 'P', to: 'A', n: 1 }, { c: 'P', to: 'B', n: 1 }], pts: ['A', 'B'] },
      { label: '2つの点から円', t: '$A$、$B$ を中心に、等しい半径の円をかき、交点を $Q$ とする', d: 'さっきより、少し大きく開く。$A$ と $B$ では、**開きを変えない**', arcs: [{ c: 'A', to: 'Q', n: 2 }, { c: 'B', to: 'Q', n: 2 }], pts: ['Q'] },
      { label: '線をひく', t: '$P$ と $Q$ を結ぶ', d: '$PQ$ は、本当に $XY$ と垂直かな？', segs: ['PQ'] },
    ],
    hyps: [
      { f: eqS('PA', 'PB'), by: '①の円の半径', n: 1 },
      { f: eqS('QA', 'QB'), by: '②の、等しい半径', n: 2 },
    ],
    goal: perpL('PQ', 'XY'),
    means: '$PQ$ が $XY$ に垂直になる',
    aid: ['QA', 'QB'],
    aidNg: ['$QA$ だけ', '三角形が、片がわにしかできないよ。くらべる相手が要るね'],
    ng: [
      ['$PQ⊥XY$', 'それは、これから示すこと（結論）だよ。作図の **手順** に書いてあることをえらぼう'],
      ['$PA=PQ$', '①と②では、コンパスの開きがちがうよ'],
    ],
    other: [
      ['QAP', 'QAB'],
      ['QAB', 'QBP'],
    ],
  },
  {
    v: 'off',
    t: '直線の外の点を通る垂線',
    intro: '直線 $XY$ の外の点 $P$ を通る、$XY$ の垂線を作図した。',
    src: { pts: { X: [-5.2, 0], A: [-3, 0], H: [0, 0], B: [3, 0], Y: [5.2, 0], P: [0, 3.4], Q: [0, -2.7] }, lines: ['XAHBY', 'PHQ'], segs: ['XY', 'PQ', 'PH', 'PA', 'PB', 'QA', 'QB'], tris: ['PAQ', 'PBQ', 'PAH', 'PBH'] },
    first: { segs: ['XY'], pts: ['X', 'Y', 'P'] },
    stages: [
      { label: 'P から円', t: '点 $P$ を中心に円をかき、直線との交点を $A$、$B$ とする', d: '直線と2か所で交わるように、大きめに開く', arcs: [{ c: 'P', to: 'A', n: 1 }, { c: 'P', to: 'B', n: 1 }], pts: ['A', 'B'] },
      { label: '2つの点から円', t: '$A$、$B$ を中心に、等しい半径の円をかき、交点を $Q$ とする', d: '$A$ と $B$ では、**開きを変えない**', arcs: [{ c: 'A', to: 'Q', n: 2 }, { c: 'B', to: 'Q', n: 2 }], pts: ['Q'] },
      { label: '線をひく', t: '$P$ と $Q$ を結ぶ。$XY$ との交点を $H$ とする', d: '$PQ$ は、本当に $XY$ と垂直かな？', segs: ['PQ'], pts: ['H'] },
    ],
    hyps: [
      { f: eqS('PA', 'PB'), by: '①の円の半径', n: 1 },
      { f: eqS('QA', 'QB'), by: '②の、等しい半径', n: 2 },
    ],
    goal: perpL('PQ', 'XY'),
    means: '$PQ$ が $XY$ に垂直になる',
    aid: ['PA', 'PB', 'QA', 'QB'],
    aidNg: ['$PA$ と $QA$ だけ', '三角形が、片がわにしかできないよ。くらべる相手が要るね'],
    ng: [
      ['$PQ⊥XY$', 'それは、これから示すこと（結論）だよ。作図の **手順** に書いてあることをえらぼう'],
      ['$PA=QA$', '①と②で、コンパスの開きが同じとは、書いていないよ'],
    ],
    other: [
      ['PAB', 'QAB'],
      ['PAH', 'QBH'],
    ],
  },
  {
    v: 'copy',
    t: '等しい角をうつす',
    intro: '$∠XOY$ と等しい角を、半直線 $PQ$ の上に作図した。',
    src: { pts: cp, lines: ['OAX', 'OBY', 'PDQ', 'PCR'], segs: ['OX', 'OY', 'PQ', 'PR', 'AB', 'CD'], tris: ['OAB', 'PCD'], long: 'OP' },
    first: { segs: ['OX', 'OY', 'PQ'], pts: ['O', 'X', 'Y', 'P', 'Q'] },
    stages: [
      { label: 'もとの角に円', t: '点 $O$ を中心に円をかき、$OX$、$OY$ との交点を $A$、$B$ とする', d: '開きを変えずに、2つの辺に印をつける', arcs: [{ c: 'O', to: 'A', n: 1 }, { c: 'O', to: 'B', n: 1 }], pts: ['A', 'B'] },
      { label: '同じ半径の円', t: '点 $P$ を中心に、①と等しい半径の円をかき、$PQ$ との交点を $D$ とする', d: '①の開きのまま、針を $P$ に移す', arcs: [{ c: 'P', to: 'D', n: 1 }, { c: 'P', to: 'C', n: 1 }], pts: ['D'] },
      { label: '開きをうつす', t: '$D$ を中心に、半径 $BA$ の円をかき、②の円との交点を $C$ とする', d: '$A$ と $B$ の間の長さを、コンパスでとって、うつす', arcs: [{ c: 'B', to: 'A', n: 2 }, { c: 'D', to: 'C', n: 2 }], pts: ['C'] },
      { label: '線をひく', t: '$P$ から $C$ を通る半直線 $PR$ をひく', d: '$∠RPQ$ は、本当に $∠XOY$ と等しいかな？', segs: ['PR'], pts: ['R'] },
    ],
    hyps: [
      { f: eqS('OA', 'PC'), by: '①と②の、等しい半径', n: 1 },
      { f: eqS('OB', 'PD'), by: '①と②の、等しい半径', n: 1 },
      { f: eqS('AB', 'CD'), by: '③でうつした長さ', n: 2 },
    ],
    goal: eqA('AOB', 'CPD'),
    means: '$∠XOY=∠RPQ$ となる',
    aid: ['AB', 'CD'],
    aidNg: ['$AB$ だけ', '三角形が1つしかできないよ。くらべる相手が要るね'],
    ng: [
      ['$∠AOB=∠CPD$', 'それは、これから示すこと（結論）だよ。作図の **手順** に書いてあることをえらぼう'],
      ['$OA=AB$', '①と③では、コンパスの開きがちがうよ'],
    ],
    other: [
      ['OAB', 'PRQ'],
      ['XOY', 'PCD'],
    ],
  },
  {
    v: 'par',
    t: '平行な直線をひく',
    intro: '点 $C$ を通り、線分 $AB$ に平行な直線を作図した。',
    src: { pts: { A: [0, 0], B: [7, 0], C: [2.4, 4.2], D: [9.4, 4.2] }, segs: ['AB', 'CD', 'AC', 'BD', 'BC'], tris: ['ABC', 'DCB'] },
    first: { segs: ['AB'], pts: ['A', 'B', 'C'] },
    stages: [
      { label: 'C から円', t: '点 $C$ を中心に、半径 $AB$ の円をかく', d: '$A$ と $B$ の間の長さを、コンパスでとってから、針を $C$ に置く', arcs: [{ c: 'C', to: 'D', n: 1 }] },
      { label: 'B から円', t: '点 $B$ を中心に、半径 $AC$ の円をかき、交点を $D$ とする', d: 'こんどは、$A$ と $C$ の間の長さをとって、針を $B$ に置く', arcs: [{ c: 'B', to: 'D', n: 2 }], pts: ['D'] },
      { label: '線をひく', t: '$C$ と $D$ を通る直線をひく', d: '$CD$ は、本当に $AB$ と平行かな？', segs: ['CD'] },
    ],
    hyps: [
      { f: eqS('AB', 'DC'), by: '①で、うつした長さ', n: 1 },
      { f: eqS('AC', 'DB'), by: '②で、うつした長さ', n: 2 },
    ],
    goal: parL('AB', 'CD'),
    means: '$CD$ が $AB$ と平行になる',
    aid: ['AC', 'BD', 'BC'],
    aidNg: ['$BC$ だけ', '$AC$ と $BD$ も結ばないと、三角形ができないよ'],
    ng: [
      ['$AB//CD$', 'それは、これから示すこと（結論）だよ。作図の **手順** に書いてあることをえらぼう'],
      ['$AB=AC$', '①と②では、ちがう長さをとっているよ'],
    ],
    other: [
      ['ABC', 'ABD'],
      ['ABC', 'DCA'],
    ],
  },
];

/** 弧を部品にする。hot は、いまかいている弧の番号 */
export function arcEls(P: Readonly<Record<string, P2>>, A: readonly ArcDef[], o: { hot?: (a: ArcDef) => boolean; pen?: Pen; faint?: boolean } = {}): El[] {
  return A.flatMap((a, i): El[] => {
    const c = P[a.c],
      p = P[a.to],
      r = dist(c, p),
      t = dirOf(c, p);
    const w = Math.min(24, 1.25 / (r * 0.0175)) ;
    const hot = o.hot?.(a) ?? false;
    const id = `k${a.c}${a.to}`;
    const out: El[] = [arc(id, c, r, t - w, t + w, { pen: hot ? (o.pen ?? 'a') : 'g', w: hot ? 2.6 : 1.6, ...(o.faint ? { o: 0.55 } : {}), enter: 'draw' })];
    if (hot) out.push(seg(`${id}r`, c, p, { pen: o.pen ?? 'a', dash: true, w: 1.8, enter: 'fade' }), ...(i === A.findIndex((x) => x.c === a.c) ? [dotp(`${id}c`, c, { pen: o.pen ?? 'a', r: 4 })] : []));
    return out;
  });
}
/** 作図の、k 番目の手順までの図 */
export function conScene(c: Con, F: ProofFig, k: number, alt: string): Scene {
  const S = c.stages.slice(0, k + 1);
  const segs = [...c.first.segs, ...S.flatMap((x) => x.segs ?? [])],
    pts = [...c.first.pts, ...S.flatMap((x) => x.pts ?? [])];
  const all = S.flatMap((x) => x.arcs ?? []),
    now = S[k]?.arcs ?? [];
  const els = arcEls(F.d.P, all, { hot: (a) => now.includes(a) });
  /* はじめからある点でも、線のはしでないもの（直線の外の点など）は、丸をつけないと場所が分からない */
  const solo = (p: string): boolean => !c.first.segs.some((s) => names(s).includes(p));
  const ring = pts.filter((p) => !c.first.pts.includes(p) || solo(p)).map((p) => dotp(`d${p}`, F.d.P[p], { pen: (S[k]?.pts ?? []).includes(p) ? 'e' : 'k', r: 3.6 }));
  return F.scene({ alt, part: { segs, pts }, extra: [...els, ...ring] });
}
export const arcsOf = (c: Con): ArcDef[] => c.stages.flatMap((s) => s.arcs ?? []);
/** 図の、いちばん外がわまで入るように、弧をあずけておく */
export const conFig = (c: Con, d: Dia): ProofFig => new ProofFig(d, { extra: arcEls(d.P, arcsOf(c), { faint: true }) });

const con: Part = {
  kind: {
    k: 'con',
    name: '作図のわけ',
    group: G_USE,
    sub: 'コンパスの跡から証明する',
    form: '作図：{a}\nこの作図が正しいことを\n証明しよう。',
    f: [],
    o: [{ name: 'どの作図か', items: CONS.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('con', [], ['bi']), vals('con', [], ['on']), vals('con', [], ['copy']), vals('con', [], ['mid']), vals('con', [], ['par'])],
    note: '「同じ開きのコンパス」が、等しい長さになる',
    preview: (v) => {
      const c = conOf(v.o[0]);
      const d = new Dia(c.src);
      return conScene(c, conFig(c, d), c.stages.length - 1, plainText(c.intro));
    },
  },
  read(v) {
    v.f = [];
    return conJob(conOf(rOpt(v, 0, CONS.map((c) => c.v))));
  },
};
const conOf = (v: string): Con => CONS.find((c) => c.v === v)!;

function conJob(c: Con): Job {
  const d = new Dia(c.src);
  const goal = `$${factMx(d, c.goal)}$`;
  return {
    text: `作図：${c.t}`,
    ask: { text: `${c.intro}\n${c.means}こと（${goal}）を、証明しよう。` },
    start: '作図が正しいわけを、証明する',
    solve() {
      const b = steps();
      const F = conFig(c, d);
      const alt = plainText(c.intro).replace(/。$/, '');
      const givens: Given[] = c.hyps.map((h) => ({ t: `$${factMx(d, h.f)}$`, f: [h.f] }));
      const p = new Prover(d, givens).prove(c.goal)!;
      b.start([say(c.intro)], {
        label: '問題を読む',
        goal: '作図が正しいわけを、証明する',
        desc: `示したいのは、${c.means}こと。まず、作図の手順を、はじめから見てみよう`,
        fig: conScene(c, F, -1, `${alt}。作図をはじめる前`),
      });
      b.group({ label: '作図の手順を見る', goal: 'どうやってかいたのかを、順に見る', desc: 'コンパスの **開きを変えたか、変えていないか** に注目する' });
      c.stages.forEach((s, i) =>
        b.step([say(`${NUM[i]} ${s.t}`)], {
          label: s.label,
          desc: s.d,
          fig: conScene(c, F, i, `${alt}。${plainText(s.t)}`),
          ...(i === c.stages.length - 1
            ? {
                why: {
                  title: 'きれいにかけたら、証明はいらない？',
                  rule: '1つの図がうまくかけても、**いつでも** うまくいくとはかぎらない。証明すれば、どんな大きさの図でも正しいと分かる。',
                  blocks: [{ play: [-1, ...c.stages.map((_, k) => k)].map((k) => conScene(c, F, k, `${alt}。手順 ${k + 1}`)), note: 'もう一度、手順を順に見てみよう' }],
                  warn: 'はかって確かめるのは、証明ではない。はかると、かならず少しずれる。',
                },
              }
            : {}),
        }),
      );
      /* 等しい長さを読みとる */
      const last = c.stages.length - 1;
      const all = conScene(c, F, last, alt);
      const segs = [...c.first.segs, ...c.stages.flatMap((s) => s.segs ?? [])];
      const eqFig = (i: number): Scene => {
        const h = c.hyps[i];
        const A = arcsOf(c);
        const on = (a: ArcDef): boolean => a.n === h.n && [h.f.a, h.f.b!].some((x) => names(x).includes(a.c) && names(x).includes(a.to)) ;
        const M: Mark[] = c.hyps.slice(0, i + 1).map((x, j) => ({ f: x.f, role: 'given', ...(j === i ? { hot: true } : {}) }));
        const base = F.scene({
          alt: `${alt}。${plain(factMx(d, h.f))} が、同じ開きのコンパスでとった長さ`,
          marks: M,
          part: { segs, pts: d.pts },
          /* まだ線をひいていない所は、点線で示す */
          extra: [
            ...arcEls(d.P, A, { hot: on, pen: 'c' }),
            ...c.hyps.slice(0, i + 1).flatMap((x) => [x.f.a, x.f.b!].map((s) => seg(`y${s}`, d.P[names(s)[0]], d.P[names(s)[1]], { pen: 'c', dash: true, w: 1.6, enter: 'fade' }))),
          ],
        });
        return base;
      };
      const okText = c.hyps.map((h) => `$${factMx(d, h.f)}$`).join('、');
      b.group({
        label: '等しい長さを読みとる',
        goal: '作図の手順から、仮定を見つける',
        desc: '同じ開きのコンパスでかいた円は、半径が等しい。これが、証明で使ってよい **仮定** になる',
        quiz: choose('作図の手順から、等しいと分かるのは、どれ？', okText, c.ng),
      });
      c.hyps.forEach((h, i) =>
        b.step([...c.hyps.slice(0, i + 1).flatMap((x) => [left(`#c{${factMx(d, x.f)}}　"（${x.by}）"`)])], {
          label: `等しい長さ ${i + 1}`,
          desc: `$${h.f.a}$ と $${h.f.b}$ は、同じ開きのコンパスでとった長さ`,
          fig: eqFig(i),
          ...(i === c.hyps.length - 1
            ? {
                why: {
                  title: 'コンパスの跡が、なぜ仮定になるの？',
                  rule: '円は、中心から **同じきょり** の点の集まり。開きを変えなければ、とった長さは、かならず等しい。',
                  blocks: [{ play: [all, ...c.hyps.map((_, k) => eqFig(k))], note: '緑の点線が、同じ開きでとった長さ' }],
                  warn: '「等しく見えるから」ではなく「**同じ半径だから**」と言う。作図の手順に書いてあることが、仮定。',
                },
              }
            : {}),
        }),
      );
      const M = givens.flatMap((g) => g.f.map((f): Mark => ({ f, role: 'given' })));
      b.add([say(`${c.aid.map((s) => `$#c{${s}}$`).join('、')} を結ぶ`)], {
        label: '三角形をつくる',
        goal: '証明で使う三角形ができるように、線をひく',
        desc: '作図には無かった線を、証明のためにひく。これで、くらべる三角形ができる',
        fig: F.scene({ alt: `${alt}。証明のための線をひいたところ`, marks: M }),
        quiz: choose('三角形をつくるには、どこを結べばよい？', c.aid.map((s) => `$${s}$`).join('、'), [
          ['結ばなくてよい', '合同を使うには、三角形が2つ要るよ。図の中に、三角形はできているかな？'],
          c.aidNg,
        ]),
      });
      const goalMark: Mark = { f: c.goal, role: 'goal', ask: true, hot: true };
      b.add([say(`**仮定**\n${c.hyps.map((h) => `$#c{${factMx(d, h.f)}}$`).join('、')}`), say(`**結論**\n$#e{${factMx(d, c.goal)}}$`)], {
        label: '仮定と結論を書く',
        goal: '使ってよいことと、示すことを分ける',
        desc: `${c.means}ことを、式で書くと ${goal}`,
        fig: F.scene({ alt: altOf(d, alt, [...M, goalMark]), marks: [...M, goalMark] }),
        quiz: choose(`「${plainText(c.means)}」を、式で書くと？`, goal, [
          ...c.hyps.slice(0, 1).map((h): [string, string] => [`$${factMx(d, h.f)}$`, 'それは仮定。コンパスで等しくとった長さだよ']),
          [goalNg(d, c.goal), '図の、どの部分の話かを、もう一度たしかめよう'],
          ...c.hyps.slice(1, 2).map((h): [string, string] => [`$${factMx(d, h.f)}$`, 'それは仮定。コンパスで等しくとった長さだよ']),
        ]),
        why: {
          title: '結論を、なぜ式で書くの？',
          rule: '言葉のままだと、何を示せばよいかが分かりにくい。**辺や角の式** に直すと、どの三角形を見ればよいかが決まる。',
          blocks: [{ fig: F.scene({ alt: altOf(d, alt, [...M, goalMark]), marks: [...M, goalMark] }), note: '赤い所が、これから示すこと' }],
          warn: '作図が正しいことを示すのだから、結論を先に使ってはいけない。',
        },
      });
      const W = new ProofWriter(b, p, F, { alt, other: c.other, skipGiven: true });
      W.all();
      return b.done({
        answer: `${goal} が証明できた。だから、この作図は正しい`,
        check: `使ったのは、${c.hyps.map((h) => `${okBy(h.by)} $${factMx(d, h.f)}$`).join('、')} と、いつも正しいきまりだけ。図の大きさが変わっても、同じ証明が使える。`,
        doneGoal: '作図が正しいわけを、説明できた！',
      });
    },
  };
}
const okBy = (t: string): string => (/半径$/.test(t) ? `${t}だから` : `${t}の`);
/** 結論の式の、まちがいの候補 */
function goalNg(d: Dia, g: Fact): string {
  if (g.k === 'ang') return `$${factMx(d, { ...g, k: 'seg', a: names(g.a).slice(0, 2).join(''), b: names(g.a).slice(1).join('') })}$`;
  if (g.k === 'perp') return `$${g.a}//${g.b}$`;
  if (g.k === 'par') return `$${g.a}⊥${g.b}$`;
  return `$${g.a}⊥${g.b}$`;
}
export const CON: Part = con;

