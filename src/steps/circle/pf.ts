/* 証明の問題（図ごとに1つの型）。仮定と結論をえらぶと、証明を書く。仮定が足りないときは、何が足りないかを見せる。
 * 証明を見つけるのも、途中式に書き出すのも、共通の部品（src/kit/proof.ts）がする。ここでは、図と、等しい弧のきまりを足す。 */
import { UserError } from '../../core/step.ts';
import { foot, meet } from '../../figure/geom.ts';
import { arc, type P2, type Scene } from '../../figure/scene.ts';
import { say } from '../../kit/line.ts';
import { BASE, CIRCLE, Dia, ISO, ProofFig, ProofWriter, RIGHT, ROLE_PEN, SIM, altOf, checkText, congT, defineFact, defineRule, degA, eqA, eqS, factKey, factMx, names, parL, perpL, prepare, prodF, ratioF, simT, writeShort, type Diagram, type Fact, type Given, type Mark, type Move, type Pack, type Proof, type Rule } from '../../kit/proof.ts';
import type { KitSolution, Kind, Why } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { G_PF, Q, type Sub } from './base.ts';
import { steps } from './kitx.ts';
import { whyArc, whyDia, whyPerp, whySame } from './whys.ts';

/* ================= 等しい弧のきまり ================= */

const cross = (o: P2, a: P2, b: P2): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** 弧 ab（ほかの点をはさまないほう）。a0 から反時計まわりに a1 まで。どちらがわにも点があるときは null */
function arcOf(d: Dia, ab: string): { c: P2; r: number; a0: number; a1: number } | null {
  const [a, b] = names(ab);
  for (const x of d.src.circles ?? []) {
    const on = names(x.on);
    if (!on.includes(a) || !on.includes(b)) continue;
    const { c, r } = d.circleOf(x);
    const dir = (p: string): number => (Math.atan2(d.P[p][1] - c[1], d.P[p][0] - c[0]) * 180) / Math.PI;
    for (const [s, e] of [[a, b], [b, a]]) {
      const a0 = dir(s),
        size = (((dir(e) - a0) % 360) + 360) % 360;
      if (on.every((p) => p === a || p === b || (((dir(p) - a0) % 360) + 360) % 360 > size)) return { c, r, a0, a1: a0 + size };
    }
  }
  return null;
}
const arcMx = (ab: string): string => `⌒{${[...names(ab)].sort().join('')}}`;
const arcE = (a: string, b: string): Fact => ({ k: 'arcE', a, b });
defineFact('arcE', {
  key: (d, f) => [d.segKey(f.a), d.segKey(f.b!)].sort().join(' '),
  mx: (_, f) => `${arcMx(f.a)}=${arcMx(f.b!)}`,
  err: (d, f) => {
    const [x, y] = [arcOf(d, f.a), arcOf(d, f.b!)];
    return [x && y ? (x.a1 - x.a0 - (y.a1 - y.a0)) / 60 : 1];
  },
  els: (d, f, id, m) => [f.a, f.b!].flatMap((s, i) => {
    const x = arcOf(d, s);
    return x ? [arc(`${id}${i}`, x.c, x.r, x.a0, x.a1, { pen: ROLE_PEN[m.role], w: m.hot ? 6 : 4.4, ...(m.o === undefined ? {} : { o: m.o }) })] : [];
  }),
});
const arcRule: Rule = ({ d, know, say: tell }) => {
  for (const x of d.src.circles ?? []) {
    const on = names(x.on);
    const arcs: string[] = [];
    for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) if (arcOf(d, on[i] + on[j])) arcs.push(on[i] + on[j]);
    /* 弧 ab を見る角の頂点（弧の反対がわにある点） */
    const see = (ab: string): string[] => {
      const [a, b] = names(ab);
      return on.filter((p) => p !== a && p !== b && d.drawn(p, a) && d.drawn(p, b));
    };
    for (let i = 0; i < arcs.length; i++)
      for (let j = i + 1; j < arcs.length; j++) {
        const [s, t] = [arcs[i], arcs[j]],
          F = arcE(s, t);
        const [a, b] = names(s),
          [c, e] = names(t);
        if (know(F)) {
          for (const p of see(s)) for (const q of see(t)) tell(eqA(a + p + b, c + q + e), { r: 'arcang', t: '{&}、等しい弧に対する円周角は等しいから、', from: [F] });
          if (d.drawn(a, b) && d.drawn(c, e)) tell(eqS(s, t), { r: 'arcside', t: '{&}、等しい弧に対する弦は等しいから、', from: [F] });
        } else
          for (const p of see(s))
            for (const q of see(t)) {
              const A = eqA(a + p + b, c + q + e);
              if (know(A)) tell(F, { r: 'angarc', t: '{*}、等しい円周角に対する弧は等しいから、', from: [A] });
            }
      }
  }
};
const now1 = (title: string, rule: string, warn: string) => (_w: unknown, _m: unknown, now: Scene): Why => ({ title, rule, blocks: [{ fig: now }], warn });
defineRule('arcang', { word: '等しい弧に対する円周角は等しい', src: '等しい弧', label: '等しい弧の円周角', desc: () => '弧の長さが等しければ、中心角が等しい。円周角はその半分なので、円周角も等しい', ng: ['insc', 'given', 'look'], reply: '2つの角が見ている弧は、べつの弧だね。長さが等しいと、分かっているかな？', why: () => ({ ...whyArc(), title: 'なぜ、等しい弧なら円周角も等しいの？' }) });
defineRule('arcside', { word: '等しい弧に対する弦は等しい', src: '等しい弧', label: '等しい弧の弦', desc: () => '弧の長さが等しければ、その両はしを結んだ **弦** の長さも等しい', ng: ['rad', 'given', 'look'], reply: '等しいと分かっている弧の、両はしを結んだ線かな？', why: now1('なぜ、弦も等しいの？', '円を中心のまわりに回すと、**等しい弧はぴったり重なる**。両はしが重なるので、弦も重なる。', '逆に、弧が2倍になっても、弦の長さは2倍には **ならない**。') });
defineRule('angarc', { word: '等しい円周角に対する弧は等しい', src: '等しい円周角', label: '円周角から弧へ', desc: () => '円周角が等しければ、中心角も等しい。だから、弧の長さも等しい', ng: ['insc', 'given', 'look'], reply: '等しい円周角から、弧のことを言いたいときのきまりだよ', why: now1('なぜ、弧も等しいと言えるの？', '1つの円では、**弧の長さは円周角の大きさで決まる**。円周角が等しければ、弧も等しい。', 'ちがう大きさの円では、角が等しくても、弧の長さは等しくならない。') });
/** 一直線の片方が 90° なら、となりも 90°（直径と円周角のあとで使う） */
const besideRule: Rule = ({ d, know, say: tell }) => {
  for (const L of d.lines)
    for (let i = 1; i + 1 < L.length; i++)
      for (const p of d.pts) {
        if (L.includes(p) || !d.drawn(p, L[i])) continue;
        for (const [a, b] of [[L[i - 1], L[i + 1]], [L[i + 1], L[i - 1]]]) {
          const A = degA(a + L[i] + p, 90);
          if (know(A)) tell(degA(b < p ? b + L[i] + p : p + L[i] + b, 90), { r: 'beside', t: '{*}、一直線の角は $180°$ だから、', from: [A], w: 0.6 });
        }
      }
};
defineRule('beside', { word: '一直線の角は $180°$', src: '一直線の角', label: 'となりの角も直角', desc: () => '一直線は $180°$。片方が $90°$ なら、もう片方も $180°-90°=90°$', ng: ['dia', 'given', 'look'], reply: 'となり合う2つの角が、一直線にならんでいるかな？', why: now1('なぜ、となりも 90° なの？', 'となり合う2つの角をたすと、**一直線** で $180°$。片方が $90°$ なら、残りも $90°$。', '使えるのは、2つの角が **一直線の上で、となり合っている** ときだけ。') });
const BESIDE: Pack = { rules: [besideRule] };
/** 「90° → 垂直 → 90°」の遠回りをしない BASE */
const BASE90: Pack = { ...BASE, rules: BASE.rules.map((rule): Rule => (c) => rule({ ...c, say: (f, by) => (f.k === 'perp' ? undefined : c.say(f, by)) })) };
const ARCS: Pack = { rules: [arcRule], tell: { easy: ['円周角'] } };

/* ================= 図 ================= */

export interface Hyp {
  v: string;
  t: string;
  g: string;
  f: Fact[];
  why?: string;
}
interface Goal {
  v: string;
  t: string;
  f: Fact;
}
export interface FigDef {
  k: string;
  name: string;
  sub: string;
  head: string;
  src: Diagram;
  intro: string;
  base?: Given[];
  hyps: Hyp[];
  n: number;
  goals: Goal[];
  /** 仮定.仮定>結論 */
  ex: string[];
  /** 仮定が足りない例（入力の例だけに出す） */
  less?: string;
  other: [string, string][];
  packs: Pack[];
  overlap?: boolean;
  after?: string;
}
const at = (deg: number): P2 => [3 * Math.cos((deg * Math.PI) / 180), 3 * Math.sin((deg * Math.PI) / 180)];
const on = (o: Record<string, number>): Record<string, P2> => Object.fromEntries(Object.entries(o).map(([k, a]) => [k, at(a)]));
const X = (P: Record<string, P2>, a: string, b: string): P2 => meet(P[a[0]], P[a[1]], P[b[0]], P[b[1]])!;
const seg = (a: string, b: string): Pick<Hyp, 't' | 'g' | 'f'> => ({ t: `${a}＝${b}`, g: `$${a}=${b}$`, f: [eqS(a, b)] });
const ark = (a: string, b: string): Pick<Hyp, 't' | 'g' | 'f'> => ({ t: `弧 ${a}＝弧 ${b}`, g: `$⌒{${a}}=⌒{${b}}$`, f: [arcE(a, b)] });
const C1 = on({ A: 165, C: 240, B: 350, D: 75 });
const C2 = on({ A: 105, D: 285, B: 200, C: 340 });
const C3 = on({ A: 112, B: 200, C: 340, D: 270 });
const C4 = on({ A: 90, B: 215, C: 325, D: 18 });
const C7 = on({ A: 158, B: 22, C: 322, D: 218 });
const C8 = on({ A: 172, B: 222, C: 318, D: 8 });
const O: P2 = [0, 0];
const E4 = ((): P2 => {
  const k = Math.hypot(C4.C[0] - C4.D[0], C4.C[1] - C4.D[1]) / Math.hypot(C4.B[0] - C4.D[0], C4.B[1] - C4.D[1]);
  return [C4.B[0] + (C4.D[0] - C4.B[0]) * k, C4.B[1] + (C4.D[1] - C4.B[1]) * k];
})();
const T5 = { A: [0, 2.4] as P2, B: [0, -2.4] as P2 };
const Ph = -(2.4 * 2.4) / 1.8;
export const FIGS: FigDef[] = [
  {
    k: 'pfx',
    name: '交わる2本の弦の証明',
    sub: '同じ弧の円周角と、対頂角',
    head: '円の弦 AB、CD が、点 P で交わる。',
    src: { pts: { ...C1, P: X(C1, 'AB', 'CD') }, lines: ['APB', 'CPD'], segs: ['AB', 'CD', 'AC', 'DB'], tris: ['PAC', 'PDB'], circles: [{ on: 'ACBD' }] },
    intro: '円の周の上に4点 $A$、$B$、$C$、$D$ がある。弦 $AB$ と弦 $CD$ は、点 $P$ で交わっている。',
    hyps: [],
    n: 0,
    goals: [{ v: 'sim', t: '△PAC ∽ △PDB', f: simT('PAC', 'PDB') }, { v: 'rat', t: 'PA：PD＝PC：PB', f: ratioF('PA', 'PD', 'PC', 'PB') }, { v: 'pro', t: 'PA×PB＝PC×PD', f: prodF('PA', 'PB', 'PC', 'PD') }],
    ex: ['>sim', '>rat', '>pro'],
    other: [['PAC', 'PBD']],
    packs: [BASE, SIM, CIRCLE],
  },
  {
    k: 'pfd',
    name: '直径と垂線の証明',
    sub: '2つの直角と、同じ弧の円周角',
    head: '円 O に内接する △ABC で、AH⊥BC、AD は直径。',
    src: { pts: { ...C2, O, H: foot(C2.A, C2.B, C2.C) }, lines: ['BHC', 'AOD'], segs: ['AB', 'BC', 'AC', 'AH', 'AD', 'DC'], tris: ['ABH', 'ADC'], circles: [{ on: 'ABDC', o: 'O' }] },
    intro: '$△ABC$ の3つの頂点は、円 $O$ の周の上にある。$A$ から $BC$ に垂線 $AH$ をひき、円 $O$ の直径 $AD$ をひいた。',
    base: [{ t: '$AH⊥BC$', f: [perpL('AH', 'BC')] }],
    hyps: [],
    n: 0,
    goals: [{ v: 'sim', t: '△ABH ∽ △ADC', f: simT('ABH', 'ADC') }, { v: 'ang', t: '∠BAH＝∠DAC', f: eqA('BAH', 'DAC') }, { v: 'pro', t: 'AB×AC＝AD×AH', f: prodF('AB', 'AC', 'AD', 'AH') }],
    ex: ['>sim', '>ang', '>pro'],
    other: [['ABH', 'ACH']],
    packs: [BASE, SIM, CIRCLE],
  },
  {
    k: 'pfb',
    name: '等しい弧と相似の証明',
    sub: '弧のまん中の点・角の二等分線',
    head: '円に内接する △ABC の、\nA をふくまない弧 BC 上に点 D がある。\nAD と BC の交点が E。',
    src: { pts: { ...C3, E: X(C3, 'AD', 'BC') }, lines: ['AED', 'BEC'], segs: ['AB', 'BC', 'AC', 'AD', 'BD', 'CD'], tris: ['ABD', 'AEC', 'DBE', 'DAB'], circles: [{ on: 'ABDC' }], long: 'ABCDE' },
    intro: '$△ABC$ の3つの頂点は、円の周の上にある。$A$ をふくまない $⌒{BC}$ の上に点 $D$ をとり、$AD$ と $BC$ の交点を $E$ とする。',
    hyps: [{ v: 'arc', ...ark('BD', 'CD') }, { v: 'ang', t: '∠BAD＝∠CAD', g: '$∠BAD=∠CAD$', f: [eqA('BAD', 'CAD')] }],
    n: 1,
    goals: [{ v: 'big', t: '△ABD ∽ △AEC', f: simT('ABD', 'AEC') }, { v: 'sml', t: '△DBE ∽ △DAB', f: simT('DBE', 'DAB') }, { v: 'bd', t: 'BD＝CD', f: eqS('BD', 'CD') }],
    ex: ['arc>big', 'ang>big', 'arc>sml', 'ang>sml', 'ang>bd'],
    other: [['ABD', 'ACD'], ['ABE', 'AEC']],
    packs: [BASE, SIM, CIRCLE, ARCS],
  },
  {
    k: 'pfe',
    name: '等しい弦と合同の証明',
    sub: '同じ弧の円周角で、合同を言う',
    head: '円に内接する △ABC の、\nB をふくまない弧 AC 上に点 D がある。\nE は、線分 BD の上の点。',
    src: { pts: { ...C4, E: E4 }, lines: ['BED'], segs: ['AB', 'BC', 'AC', 'BD', 'CD', 'AD', 'AE'], tris: ['ABE', 'ACD'], circles: [{ on: 'ABCD' }], long: 'ABCDE' },
    intro: '$△ABC$ の3つの頂点は、円の周の上にある。$B$ をふくまない $⌒{AC}$ の上に点 $D$ をとり、線分 $BD$ の上に点 $E$ をとる。',
    hyps: [{ v: 'ab', ...seg('AB', 'AC') }, { v: 'be', ...seg('BE', 'CD') }, { v: 'eq', t: '∠BAE＝∠CAD', g: '$∠BAE=∠CAD$', f: [eqA('BAE', 'CAD')] }],
    n: 2,
    goals: [{ v: 'con', t: '△ABE ≡ △ACD', f: congT('ABE', 'ACD') }, { v: 'ae', t: 'AE＝AD', f: eqS('AE', 'AD') }, { v: 'gbe', t: 'BE＝CD', f: eqS('BE', 'CD') }],
    ex: ['ab.be>con', 'ab.be>ae', 'ab.eq>gbe', 'ab.eq>ae'],
    less: 'ab>ae',
    other: [['ABE', 'AED'], ['ABD', 'ACD']],
    packs: [BASE, CIRCLE, ARCS],
  },
  {
    k: 'pfs',
    name: '等しい弧と二等辺三角形',
    sub: '等しい弧から、2つの底角へ',
    head: '円の上に A、B、C、D がこの順にある。\nAC と BD の交点が P。',
    src: { pts: { ...C8, P: X(C8, 'AC', 'BD') }, lines: ['APC', 'BPD'], segs: ['AB', 'BC', 'CD', 'AC', 'BD'], tris: ['ABC', 'DCB'], circles: [{ on: 'ABCD' }], long: 'BC' },
    intro: '円の周の上に、4点 $A$、$B$、$C$、$D$ がこの順にある。$AC$ と $BD$ の交点を $P$ とする。',
    hyps: [{ v: 'arc', ...ark('AB', 'CD') }, { v: 'ang', t: '∠ACB＝∠DBC', g: '$∠ACB=∠DBC$', f: [eqA('ACB', 'DBC')] }],
    n: 1,
    goals: [{ v: 'pb', t: 'PB＝PC', f: eqS('PB', 'PC') }, { v: 'ab', t: 'AB＝CD', f: eqS('AB', 'CD') }, { v: 'con', t: '△ABC ≡ △DCB', f: congT('ABC', 'DCB') }],
    ex: ['arc>pb', 'ang>ab', 'arc>con'],
    other: [['PAB', 'PBC'], ['ABC', 'BCD']],
    packs: [BASE, ISO, CIRCLE, ARCS],
    overlap: true,
  },
  {
    k: 'pfl',
    name: '平行な弦と弧の証明',
    sub: '錯角と円周角をつなぐ',
    head: '円の上に A、D、C、B がこの順にあり、\nAC が結んである。',
    src: { pts: C7, segs: ['AB', 'DC', 'AC'], tris: [], circles: [{ on: 'ADCB' }], long: 'AC' },
    intro: '円の周の上に4点 $A$、$B$、$C$、$D$ があり、弦 $AB$、$DC$、$AC$ がひいてある。',
    hyps: [{ v: 'par', t: 'AB // DC', g: '$AB//DC$', f: [parL('AB', 'DC')] }, { v: 'arc', ...ark('AD', 'BC') }],
    n: 1,
    goals: [{ v: 'gar', t: '弧 AD＝弧 BC', f: arcE('AD', 'BC') }, { v: 'gpa', t: 'AB // DC', f: parL('AB', 'DC') }],
    ex: ['par>gar', 'arc>gpa'],
    other: [],
    packs: [BASE, CIRCLE, ARCS],
  },
  {
    k: 'pft',
    name: '接線の長さの証明',
    sub: '直角三角形の合同条件を使う',
    head: '円 O の外の点 P から、\n接線 PA、PB をひく（A、B は接点）。',
    src: { pts: { P: [Ph, 0], O: [1.8, 0], ...T5 }, segs: ['PA', 'PB', 'OA', 'OB', 'PO'], tris: ['PAO', 'PBO'], circles: [{ on: 'AB', o: 'O' }], long: 'PO' },
    intro: '円 $O$ の外の点 $P$ から、円 $O$ に2本の接線 $PA$、$PB$ をひいた。$A$、$B$ は接点である。',
    base: [{ t: '$PA$、$PB$ は円 $O$ の接線', f: [degA('PAO', 90), degA('PBO', 90)], why: '接線は、接点を通る半径に垂直だから、' }],
    hyps: [],
    n: 0,
    goals: [{ v: 'pa', t: 'PA＝PB', f: eqS('PA', 'PB') }, { v: 'con', t: '△PAO ≡ △PBO', f: congT('PAO', 'PBO') }, { v: 'ang', t: '∠APO＝∠BPO', f: eqA('APO', 'BPO') }],
    ex: ['>pa', '>con', '>ang'],
    other: [['PAB', 'OAB']],
    packs: [BASE, RIGHT, CIRCLE],
  },
  {
    k: 'pfi',
    name: '直径と二等辺三角形',
    sub: '半円の弧の円周角から、直角へ',
    head: 'AB＝AC の △ABC がある。\nAB を直径とする円 O と BC の交点が D。',
    src: ((): Diagram => {
      const A: P2 = [0, 4.6],
        B: P2 = [-2.3, 0],
        C: P2 = [2.3, 0],
        D: P2 = [0, 0];
      return { pts: { A, B, C, D, O: [-1.15, 2.3] }, lines: ['AOB', 'BDC'], segs: ['AB', 'BC', 'AC', 'AD'], tris: ['ABD', 'ACD'], circles: [{ on: 'ABD', o: 'O' }], long: 'AD' };
    })(),
    intro: '$AB=AC$ の二等辺三角形 $ABC$ がある。$AB$ を直径とする円 $O$ と、辺 $BC$ の交点を $D$ とする。',
    base: [{ t: '$AB=AC$', f: [eqS('AB', 'AC')] }],
    hyps: [],
    n: 0,
    goals: [{ v: 'bd', t: 'BD＝CD', f: eqS('BD', 'CD') }, { v: 'con', t: '△ABD ≡ △ACD', f: congT('ABD', 'ACD') }, { v: 'ang', t: '∠BAD＝∠CAD', f: eqA('BAD', 'CAD') }],
    ex: ['>bd', '>con', '>ang'],
    other: [['ABD', 'ABC']],
    packs: [BASE90, RIGHT, CIRCLE, BESIDE],
  },
];

/* ================= 問題にする ================= */

const NONE = 'x0';
export interface Setup {
  f: FigDef;
  hyps: Hyp[];
  goal: Goal;
  givens: Given[];
  d: Dia;
  proof: Proof | null;
}
const asGiven = (h: Hyp): Given => ({ t: h.g, f: h.f, ...(h.why ? { why: h.why } : {}) });
export function setup(f: FigDef, hs: readonly string[], g: string): Setup {
  const hyps = hs.filter((v) => v !== NONE).map((v) => f.hyps.find((h) => h.v === v)!),
    goal = f.goals.find((x) => x.v === g);
  if (!goal || hyps.some((h) => !h)) throw new UserError('問題の形を確認してください');
  if (new Set(hyps).size < hyps.length) throw new UserError('同じ仮定が2つあります。べつのものをえらんでください');
  const d0 = new Dia(f.src);
  const givens = [...(f.base ?? []), ...hyps.map(asGiven)];
  if (givens.some((x) => x.f.some((y) => factKey(d0, y) === factKey(d0, goal.f)))) throw new UserError(`結論の「${goal.t}」が、仮定にも入っています。結論は、仮定とはちがうものをえらんでください`);
  const q = prepare(f.src, givens, goal.f, f.packs);
  if (!q) throw new UserError('この仮定では、図をかけません。仮定を1つ変えてください');
  return { f, hyps, goal, givens, d: q.d, proof: q.proof };
}
const plainText = (t: string): string => t.replace(/\*\*/g, '').replace(/\$([^$]*)\$/g, (_, m: string) => plain(m));
const altBase = (s: Setup): string => plainText(s.f.intro).replace(/。$/, '');
const marksAll = (s: Setup): Mark[] => s.givens.flatMap((g) => (g.show ?? g.f).map((x): Mark => ({ f: x, role: 'given' })));
const goalText = (s: Setup): string => `$${factMx(s.d, s.goal.f)}$`;
export function exOf(f: FigDef, e: string): Vals {
  const [h, g] = e.split('>');
  const hs = h ? h.split('.') : [];
  while (hs.length < f.n) hs.push(NONE);
  return vals(f.k, [], [...hs, g]);
}
export function pfSub(f: FigDef): Sub<Setup> {
  const o: NonNullable<Kind['o']> = [];
  const slot = (): string => `{${String.fromCharCode(97 + o.length)}}`;
  let form = f.head;
  for (let i = 0; i < f.n; i++) {
    form += `\n${i ? '　　　' : '仮定：'}${slot()}`;
    const items = [...f.hyps.slice(i), ...f.hyps.slice(0, i)].map(({ v, t }) => ({ v, t }));
    o.push({ name: `仮定${f.n > 1 ? i + 1 : ''}`, items: i ? [...items, { v: NONE, t: '（なし）' }] : items });
  }
  form += `\n結論：${slot()}`;
  o.push({ name: '結論', items: f.goals.map(({ v, t }) => ({ v, t })) });
  return {
    kind: { k: f.k, name: f.name, group: G_PF, sub: f.sub, form, f: [], o, ex: [...f.ex, ...(f.less ? [f.less] : [])].map((e) => exOf(f, e)), note: f.n ? '仮定をえらぶと、図に印がつく。足りないときは、何が足りないかも分かる' : '結論をえらぶと、図で光る' },
    read(v) {
      const a = [...v.o],
        g = a.pop()!;
      return setup(f, a, g);
    },
    fig: (s) => new ProofFig(s.d).scene({ alt: altOf(s.d, altBase(s), marksAll(s)), marks: [...marksAll(s), { f: s.goal.f, role: 'goal', ask: true }] }),
    text(s) {
      const c = s.hyps.map((h) => plainText(h.g)).join('、').replace(/ ([=＝]) /g, '$1'),
        g = plainText(goalText(s)).replace(/ ([=＝×]) /g, '$1');
      return `${f.name}：${c ? `${c} → ` : ''}${g}`;
    },
    ask: (s) => ({ text: `${s.f.intro}\n${s.hyps.length ? `${s.hyps.map((h) => h.g).join('、')} のとき、` : 'このとき、'}${goalText(s)} であることを証明しよう。` }),
    start: (s) => `${plainText(goalText(s)).replace(/ ([=＝×]) /g, '$1')} を証明する`,
    solve: (s) => (s.proof ? proved(s, s.proof) : short(s)),
    make: (t) => exOf(f, t.pick(f.ex)),
  };
}
const sentence = (s: Setup): string => (s.givens.length ? `${s.givens.map((g) => g.t).join('、')} **ならば** ${goalText(s)}` : `図のとき、いつも ${goalText(s)}`);
/** この単元の「なぜ？」にそろえる（共通の部品の文は短いので） */
const whyOf = (m: Move): Why | null => (m.r === 'insc' ? whySame(Q(40), true) : m.r === 'dia' ? whyDia() : m.r === 'given' && /接線/.test(m.because) ? whyPerp() : null);
function proved(s: Setup, p: Proof): KitSolution {
  const b = steps(),
    F = new ProofFig(s.d);
  /* 「まだ言えない」まちがいの候補に、二等辺三角形の底角など、本当は言えるものを出さないように、習ったきまりをぜんぶ使って判定する */
  const W = new ProofWriter(b, { ...p, packs: [...new Set([...p.packs, ISO])] }, F, { alt: altBase(s), other: s.f.other, overlap: s.f.overlap && p.moves.some((m) => m.k === 'cong'), why: whyOf });
  b.start([say(sentence(s))], { label: '問題を読む', goal: '何を証明するのかを、つかむ', desc: s.givens.length ? '「〜ならば…」の形の文。わかっていることと、示すことが、どちらも書いてある' : '図の中の **円** が、大事な手がかり。円周角の定理が使える', fig: F.scene(W.look([])) });
  W.all();
  const sol = b.done({ answer: `${goalText(s)} が証明できた`, check: checkText(p) + (s.f.after ?? ''), doneGoal: '仮定から結論まで、つながった！' });
  /* 共通の部品の説明は、角の名前の文字から弧の名前を作るので、辺の途中に点があると、ちがう弧になる（∠PAC なら ⌒PC）。
   * 根拠に書いてある、正しい弧の名前に直す */
  const arcs = p.moves.filter((m) => m.r === 'insc').map((m) => /⌒\{\w+\}/.exec(m.because)?.[0]);
  const fix = (list: { desc: string }[]): void => {
    let i = 0;
    for (const x of list) if (/^どちらも \$⌒\{\w+\}\$ に対する円周角/.test(x.desc)) x.desc = x.desc.replace(/⌒\{\w+\}/, (o) => arcs[i++] ?? o);
  };
  fix(sol.S);
  fix(sol.G);
  /* 「△ABD と △ACD を対応させるには、どの三角形を見る？」のように、問いの文に答えが入ってしまうものは出さない */
  for (const x of sol.G) if (x.quiz) x.quiz = x.quiz.filter((q) => !q.q?.startsWith(q.ok));
  return sol;
}
function short(s: Setup): KitSolution {
  const b = steps();
  const cand = s.f.hyps.filter((h) => !s.hyps.includes(h) && h.v !== s.goal.v).map(asGiven);
  const tr = s.f.src.tris!;
  const r = writeShort(b, { d: s.d, givens: s.givens, goal: s.goal.f, proof: null, packs: s.f.packs }, { alt: altBase(s), sentence: sentence(s), cand, ...(tr.length > 1 ? { pair: [tr[0], tr[1]] as const } : {}) });
  return b.done({ ...r, doneGoal: '何が足りないか、分かった！' });
}
export const PF: Sub<Setup>[] = FIGS.map(pfSub);
export { cross };
