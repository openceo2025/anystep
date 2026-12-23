/* 仮定と結論に分ける（レベル3）。
 *
 * 「ならば」のある文 → 「ならば」のない文 → 図の問題の文 → 作図の手順、とだんだんむずかしくなる。
 * どの文も、仮定は緑、結論は赤で、文と図の両方に色をつける（証明の問題と同じ色）。 */
import { centroid, rot, type P2 } from '../../figure/geom.ts';
import { ang, circ, poly, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import { Dia, ProofFig, congT, degA, eqA, eqS, factMx, names, parL, perpL, type Diagram, type Fact, type Mark } from '../../kit/proof.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { CONS, conFig, conScene } from './compass.ts';
import { figOf } from './figs.ts';
import type { Job, Part } from './job.ts';
import { plainText } from './pf.ts';
import { sheet } from './two.ts';

export const G_LOGIC = '証明のしくみ';

/** 仮定を hs 個めまで、結論を c のとき、色をつけた図 */
type Pic = (hs: number, c: boolean, hot?: 'h' | 'c') => Scene;
interface Stmt {
  v: string;
  /** 選択肢の文 */
  t: string;
  /** 問題の文（rich） */
  q: string;
  kind: 'if' | 'no' | 'task' | 'con';
  /** 仮定（rich）。いくつかあるときは、1つずつ */
  h: string[];
  /** 仮定が、文のどこから分かるか（task・con のとき） */
  from?: string[];
  c: string;
  /** 「ならば」に直すときの、まちがいの候補（直した文、一言） */
  ifNg?: [string, string][];
  /** 仮定をえらぶ問いの、まちがいの候補 */
  hNg: [string, string][];
  pic: Pic;
  why?: Why;
  check: string;
}

/* ---- 図 ---- */

/** 図の点と線から作る図。h・c は印にする事実、hEl・cEl は印のほかに足す部品 */
function geo(src: Diagram, alt: string, o: { h: Fact[][]; c: Fact[]; hEl?: (d: Dia) => El[]; cEl?: (d: Dia) => El[] }): Pic {
  const d = new Dia(src);
  return (hs, c, hot) => {
    const F = new ProofFig(d);
    const marks: Mark[] = [
      ...o.h.slice(0, hs).flatMap((fs, i) => fs.map((f): Mark => ({ f, role: 'given', ...(hot === 'h' && i === hs - 1 ? { hot: true } : {}) }))),
      ...(c ? o.c.map((f): Mark => ({ f, role: 'goal', equal: true, ...(hot === 'c' ? { hot: true } : {}) })) : []),
    ];
    const back = [...(hs ? (o.hEl?.(d) ?? []) : []), ...(c ? (o.cEl?.(d) ?? []) : [])];
    return F.scene({ alt: `${alt}${hs ? '。仮定を緑にしたところ' : ''}${c ? '。結論を赤にしたところ' : ''}`, marks, back });
  };
}
/** 三角形を色でぬる */
const tint =
  (ts: string[], pen: Pen, word?: string) =>
  (d: Dia): El[] =>
    ts.flatMap((t): El[] => {
      const p = names(t).map((n) => d.P[n]);
      return [poly(`tint${pen}${t}`, p, { pen, fill: pen === 'e' ? 0.2 : 0.22, w: 3, enter: 'fade' }), ...(word ? [txt(`tw${pen}${t}`, centroid(p), `"${word}"`, { pen, size: 13, bold: true })] : [])];
    });
const A0: P2 = [1.8, 4.2],
  B0: P2 = [0, 0],
  C0: P2 = [4.8, 0];
const to = (p: P2): P2 => {
  const q = rot(p, 24, B0);
  return [q[0] + 7.4, q[1] - 0.6];
};
const TWO: Diagram = { pts: { A: A0, B: B0, C: C0, D: to(A0), E: to(B0), F: to(C0) }, segs: ['AB', 'BC', 'CA', 'DE', 'EF', 'FD'], tris: ['ABC', 'DEF'] };
const PAR: Diagram = (() => {
  const E: P2 = [6.4, 5.2],
    F: P2 = [3.4, -1.2];
  const at = (y: number): P2 => [F[0] + ((E[0] - F[0]) * (y - F[1])) / (E[1] - F[1]), y];
  return { pts: { A: [0, 3.5], P: at(3.5), B: [10, 3.5], C: [0, 0.5], Q: at(0.5), D: [10, 0.5], E, F }, lines: ['APB', 'CQD', 'EPQF'], segs: ['AB', 'CD', 'EF'] };
})();
const TRI: Diagram = { pts: { A: [2.2, 4.4], B: B0, C: [6.4, 0] }, segs: ['AB', 'BC', 'CA'], tris: ['ABC'] };
const EQ: Diagram = { pts: { A: [3, 3 * Math.sqrt(3)], B: B0, C: [6, 0] }, segs: ['AB', 'BC', 'CA'], tris: ['ABC'] };
const RECT: Diagram = { pts: { A: [0, 4], B: B0, C: [7, 0], D: [7, 4] }, segs: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD'], tris: ['ABC', 'DCB'] };
const X2: Diagram = { pts: { A: [0, 0], B: [9, 4.4], C: [1, 4.8], D: [8.4, -0.4], O: [4.6, 2.25] }, lines: ['AOB', 'COD'], segs: ['AB', 'CD'] };

/** 数のなかま（小さい丸 ＝ 仮定、大きい丸 ＝ 結論）。star は、丸でかこむ数 */
const nest =
  (inn: string, out: string, a: number[], b: number[], c: number[]) =>
  (hs: number, big: boolean, hot?: 'h' | 'c', star?: number): Scene => {
    const O: P2 = [176, 92],
      I: P2 = [150, 84];
    const at: P2[] = [
      [132, 88],
      [166, 92],
      [136, 62],
      [166, 64],
      [236, 112],
      [238, 78],
      [206, 36],
      [164, 24],
      [38, 44],
      [50, 132],
      [306, 46],
      [300, 142],
    ];
    const pi: Pen = hs ? 'c' : 'g',
      po: Pen = big ? 'e' : 'g';
    return sheet(184, `${out}の丸の中に、${inn}の丸が入っている図`, [
      circ('o', O, 84, { pen: po, fill: big ? 0.12 : 0.04, w: hot === 'c' ? 3.6 : 2.2, enter: 'none' }),
      circ('i', I, 47, { pen: pi, fill: hs ? 0.22 : 0.06, w: hot === 'h' ? 3.6 : 2.2, enter: 'none' }),
      txt('no', [184, 158], `"${out}"`, { pen: po === 'g' ? 'k' : po, size: 13, bold: true, enter: 'none' }),
      txt('ni', [150, 114], `"${inn}"`, { pen: pi === 'g' ? 'k' : pi, size: 12.5, bold: true, enter: 'none' }),
      ...[...a, ...b, ...c].map((n, i) => txt(`n${i}`, at[i], String(n), { size: 15, enter: 'none', ...(n === star ? { pen: 'e' as Pen, bold: true } : {}) })),
      ...(star !== undefined ? [circ('st', at[[...a, ...b, ...c].indexOf(star)], 13, { pen: 'e', w: 2.4, enter: 'pop' })] : []),
    ]);
  };
const n6 = nest('6 の倍数', '3 の倍数', [6, 12, 18, 24], [3, 9, 15, 21], [4, 8, 10, 14]);
const n4 = nest('4 の倍数', '偶数', [4, 8, 12, 16], [2, 6, 10, 14], [1, 3, 5, 9]);

/** figs.ts の図を使う問題の文 */
const task = (fig: string, h: Fact[][], c: Fact): Pic => {
  const f = figOf(fig);
  return geo(f.shapes[0].src, plainText(f.shapes[0].intro).replace(/。$/, ''), { h, c: [c] });
};
/** 作図の図（印は、図に無い線にもつくので、線は証明のときと同じに、ぜんぶかく） */
const conPic = (v: string): Pic => {
  const c = CONS.find((x) => x.v === v)!;
  const d = new Dia(c.src);
  return (hs, big, hot) => {
    const F = conFig(c, d);
    const alt = plainText(c.intro).replace(/。$/, '');
    if (!hs && !big) return conScene(c, F, c.stages.length - 1, alt);
    const marks: Mark[] = [...c.hyps.slice(0, hs).map((h, i): Mark => ({ f: h.f, role: 'given', ...(hot === 'h' && i === hs - 1 ? { hot: true } : {}) })), ...(big ? [{ f: c.goal, role: 'goal' as const, equal: true, ...(hot === 'c' ? { hot: true } : {}) }] : [])];
    return F.scene({ alt: `${alt}。仮定を緑${big ? '、結論を赤' : ''}にしたところ`, marks });
  };
};
const conQ = (v: string): string => {
  const c = CONS.find((x) => x.v === v)!;
  return `${c.stages.map((s, i) => `${'①②③④'[i]} ${s.t}。`).join('\n')}\nこのとき、${c.means}。`;
};
const conH = (v: string): string[] => {
  const c = CONS.find((x) => x.v === v)!;
  const d = new Dia(c.src);
  return c.hyps.map((h) => `$${factMx(d, h.f)}$`);
};
const conC = (v: string): string => {
  const c = CONS.find((x) => x.v === v)!;
  return `$${factMx(new Dia(c.src), c.goal)}$`;
};

/* ---- 文 ---- */

const GOAL_NG = 'それは、「ならば」の **後ろ** にあること。これから示すことだよ';
const SEE_NG = '図ではそう見えるけれど、文には書いていないよ。仮定は、文に書いてあることだけ';

export const STMTS: Stmt[] = [
  {
    v: 'if1',
    t: '△ABC≡△DEF ならば、AB＝DE',
    q: '$△ABC≡△DEF$ ならば、$AB=DE$ である。',
    kind: 'if',
    h: ['$△ABC≡△DEF$'],
    c: '$AB=DE$',
    hNg: [
      ['$AB=DE$', GOAL_NG],
      ['$∠B=∠E$', 'それも正しいことだけれど、この文には書いていないよ'],
    ],
    pic: geo(TWO, '2つの三角形 ABC と DEF', { h: [[congT('ABC', 'DEF')]], c: [eqS('AB', 'DE')], hEl: tint(['ABC', 'DEF'], 'c') }),
    check: '「合同だから、対応する辺は等しい」という文。証明のさいごの1行で、いつも使っている。',
  },
  {
    v: 'if2',
    t: 'AB＝DE、BC＝EF、CA＝FD ならば、合同',
    q: '$AB=DE$、$BC=EF$、$CA=FD$ ならば、$△ABC≡△DEF$ である。',
    kind: 'if',
    h: ['$AB=DE$、$BC=EF$、$CA=FD$'],
    c: '$△ABC≡△DEF$',
    hNg: [
      ['$△ABC≡△DEF$', GOAL_NG],
      ['$AB=DE$ だけ', '「ならば」の前には、ほかにも書いてあるよ。ぜんぶが仮定だよ'],
    ],
    pic: geo(TWO, '2つの三角形 ABC と DEF', { h: [[eqS('AB', 'DE'), eqS('BC', 'EF'), eqS('CA', 'FD')]], c: [], cEl: tint(['ABC', 'DEF'], 'e') }),
    check: '合同条件の「3組の辺がそれぞれ等しい」を、「ならば」で書いた文。仮定は、1つとはかぎらない。',
  },
  {
    v: 'if3',
    t: 'AB // CD ならば、錯角が等しい',
    q: '$AB//CD$ ならば、$∠APQ=∠DQP$ である。',
    kind: 'if',
    h: ['$AB//CD$'],
    c: '$∠APQ=∠DQP$',
    hNg: [
      ['$∠APQ=∠DQP$', GOAL_NG],
      ['$∠APQ$ と $∠DQP$ が錯角であること', '図の位置の話だね。文の「ならば」の前には、何と書いてあるかな？'],
    ],
    pic: geo(PAR, '2直線 AB、CD に、直線 EF が交わっている図', { h: [[parL('AB', 'CD')]], c: [eqA('APQ', 'DQP')] }),
    why: {
      title: '仮定と結論を、入れかえたら？',
      rule: '入れかえると、**べつの文** になる。使う場面もちがう。',
      blocks: [{ text: '「$AB//CD$ ならば、錯角は等しい」…平行だと分かっているときに使う。\n「錯角が等しいならば、$AB//CD$」…平行だと言いたいときに使う。' }],
      warn: '証明では、いま分かっているのがどちらなのかを見て、使い分ける。',
    },
    check: '平行だと分かっていて、角が等しいことを言うときの文。',
  },
  {
    v: 'if4',
    t: '錯角が等しいならば、AB // CD',
    q: '$∠APQ=∠DQP$ ならば、$AB//CD$ である。',
    kind: 'if',
    h: ['$∠APQ=∠DQP$'],
    c: '$AB//CD$',
    hNg: [
      ['$AB//CD$', GOAL_NG],
      ['2直線は、いつも平行', 'それは、いつも正しいとは言えないね。文の「ならば」の前を読もう'],
    ],
    pic: geo(PAR, '2直線 AB、CD に、直線 EF が交わっている図', { h: [[eqA('APQ', 'DQP')]], c: [parL('AB', 'CD')] }),
    why: {
      title: '仮定と結論を、入れかえたら？',
      rule: '入れかえると、**べつの文** になる。使う場面もちがう。',
      blocks: [{ text: '「錯角が等しいならば、$AB//CD$」…平行だと言いたいときに使う。\n「$AB//CD$ ならば、錯角は等しい」…平行だと分かっているときに使う。' }],
      warn: '「平行だから」と「平行になる」を、とりちがえないようにしよう。',
    },
    check: '角が等しいことから、平行を言うときの文。平行を示す証明の、さいごに使う。',
  },
  {
    v: 'if5',
    t: '6 の倍数ならば、3 の倍数',
    q: '$x$ が 6 の倍数ならば、$x$ は 3 の倍数である。',
    kind: 'if',
    h: ['$x$ が 6 の倍数'],
    c: '$x$ は 3 の倍数',
    hNg: [
      ['$x$ は 3 の倍数', GOAL_NG],
      ['$x$ は 18', '18 は、例の1つ。文には、「6 の倍数」と書いてあるよ'],
    ],
    pic: n6,
    why: {
      title: '仮定と結論を、入れかえたら？',
      rule: '入れかえた文は、**正しいとはかぎらない**。「3 の倍数ならば、6 の倍数」は、9 のときに成り立たない。',
      blocks: [{ play: [n6(1, true), n6(1, true, undefined, 9)], note: '9 は、大きい丸（3 の倍数）には入るけれど、小さい丸（6 の倍数）には入らない' }],
      warn: '仮定と結論の **順番** は、大事。どちらから、どちらを言う文なのかを、はっきりさせよう。',
    },
    check: '小さい丸（仮定）に入っていれば、かならず大きい丸（結論）にも入っている。だから、この文は正しい。',
  },
  {
    v: 'no1',
    t: '対頂角は等しい。',
    q: '対頂角は等しい。',
    kind: 'no',
    h: ['2つの角が対頂角'],
    c: 'その2つの角は等しい',
    ifNg: [
      ['2つの角が等しい **ならば** 対頂角である', '順番が反対だよ。等しくても、対頂角でない角はたくさんあるね'],
      ['直線が2本ある **ならば** 角ができる', 'もとの文は、「何」が「等しい」と言っているかな？'],
    ],
    hNg: [
      ['2つの角は等しい', GOAL_NG],
      ['2直線が平行', '平行のことは、文には書いていないよ。文の「何が」にあたる所は、どこかな？'],
    ],
    pic: geo(X2, '線分 AB と CD が、点 O で交わっている図', {
      h: [[]],
      c: [eqA('AOC', 'BOD')],
      hEl: (d) => [poly('v1', [d.P.A, d.P.O, d.P.C], { pen: 'c', fill: 0.16, line: false, enter: 'fade' }), poly('v2', [d.P.B, d.P.O, d.P.D], { pen: 'c', fill: 0.16, line: false, enter: 'fade' })],
    }),
    check: '「対頂角」であることが仮定、「等しい」が結論。証明で「対頂角は等しいから」と書くときは、この文を使っている。',
  },
  {
    v: 'no2',
    t: '平行な2直線の同位角は等しい。',
    q: '平行な2直線に1つの直線が交わるとき、同位角は等しい。',
    kind: 'no',
    h: ['2直線が平行'],
    c: '同位角は等しい',
    ifNg: [
      ['同位角が等しい **ならば** 2直線は平行', 'それも正しい文だけれど、仮定と結論が入れかわっているよ'],
      ['2直線がある **ならば** 同位角は等しい', '「平行な」がぬけているよ。平行でないと、同位角は等しくならないね'],
    ],
    hNg: [
      ['同位角は等しい', GOAL_NG],
      ['直線が3本ある', 'それは、場面の説明。等しいと言えるための **条件** は、何かな？'],
    ],
    pic: geo(PAR, '2直線 AB、CD に、直線 EF が交わっている図', { h: [[parL('AB', 'CD')]], c: [eqA('EPB', 'PQD')] }),
    check: '「平行な」が仮定のしるし。平行でない2直線では、同位角は等しくならない。',
  },
  {
    v: 'no3',
    t: '合同な三角形の面積は等しい。',
    q: '合同な2つの三角形の、面積は等しい。',
    kind: 'no',
    h: ['2つの三角形が合同'],
    c: '面積は等しい',
    ifNg: [
      ['2つの三角形の面積が等しい **ならば** 合同', '順番が反対だよ。面積が等しくても、形のちがう三角形があるね'],
      ['2つの三角形がある **ならば** 面積は等しい', '「合同な」がぬけているよ'],
    ],
    hNg: [
      ['面積は等しい', GOAL_NG],
      ['2つの三角形の向きが同じ', '向きのことは、文には書いていないよ'],
    ],
    pic: geo(TWO, '2つの三角形 ABC と DEF', { h: [[]], c: [], hEl: tint(['ABC', 'DEF'], 'c'), cEl: tint(['ABC', 'DEF'], 'e', '面積') }),
    why: {
      title: '入れかえた文は、正しい？',
      rule: '「面積が等しいならば、合同」は、**正しくない**。面積が同じでも、形がちがう三角形がある。',
      blocks: [{ fig: sameArea(), note: '底辺 6、高さ 4 の三角形が2つ。面積はどちらも 12 なのに、重ならない' }],
      warn: '「合同だから面積が等しい」とは言えるけれど、「面積が等しいから合同」とは言えない。',
    },
    check: '「合同な」が仮定のしるし。「〜な…は」の形の文は、「…が〜ならば」と読みかえる。',
  },
  {
    v: 'no4',
    t: '正三角形の3つの角は、どれも 60°。',
    q: '正三角形の3つの角は、どれも $60°$ である。',
    kind: 'no',
    h: ['三角形が正三角形'],
    c: '3つの角は、どれも $60°$',
    ifNg: [
      ['3つの角が $60°$ **ならば** 正三角形', 'それも正しい文だけれど、仮定と結論が入れかわっているよ'],
      ['三角形 **ならば** 3つの角は $60°$', '「正三角形」が、ただの「三角形」になっているよ'],
    ],
    hNg: [
      ['3つの角は、どれも $60°$', GOAL_NG],
      ['1つの角が $60°$', '文の「何が」にあたる所は、どこかな？'],
    ],
    pic: geo(EQ, '三角形 ABC', { h: [[eqS('AB', 'BC'), eqS('BC', 'CA')]], c: [degA('ABC', 60), degA('BCA', 60), degA('CAB', 60)] }),
    check: '仮定の「正三角形」は、「3つの辺が等しい三角形」のこと。図には、辺の印でかきこむ。',
  },
  {
    v: 'no5',
    t: '長方形の2本の対角線は、長さが等しい。',
    q: '長方形の2本の対角線は、長さが等しい。',
    kind: 'no',
    h: ['四角形が長方形'],
    c: '2本の対角線の長さは等しい',
    ifNg: [
      ['対角線の長さが等しい **ならば** 長方形', '順番が反対だよ。長方形でなくても、対角線の長さが等しい四角形があるね'],
      ['四角形 **ならば** 対角線の長さは等しい', '「長方形」が、ただの「四角形」になっているよ'],
    ],
    hNg: [
      ['2本の対角線の長さは等しい', GOAL_NG],
      ['対角線が2本ある', 'どんな四角形にも、対角線は2本あるよ。文の「何の」にあたる所は、どこかな？'],
    ],
    pic: geo(RECT, '四角形 ABCD に、対角線 AC と BD をひいた図', { h: [[degA('ABC', 90), degA('BCD', 90), degA('CDA', 90), degA('DAB', 90)]], c: [eqS('AC', 'DB')] }),
    check: '仮定の「長方形」は、「4つの角がどれも直角の四角形」のこと。図には、直角の印でかきこむ。',
  },
  {
    v: 'no6',
    t: '三角形の内角の和は、180° である。',
    q: '三角形の内角の和は、$180°$ である。',
    kind: 'no',
    h: ['図形が三角形'],
    c: '内角の和は $180°$',
    ifNg: [
      ['3つの角がある **ならば** 和は $90°$', '和の大きさが、もとの文とちがっているよ'],
      ['内角の和が $180°$ **ならば** 角は3つ', '順番が反対だよ。「何の」内角の和の話かな？'],
    ],
    hNg: [
      ['内角の和は $180°$', GOAL_NG],
      ['3つの角が等しい', '角が等しいとは、文には書いていないよ。「何の」内角の和の話かな？'],
    ],
    pic: geo(TRI, '三角形 ABC', {
      h: [[]],
      c: [],
      hEl: tint(['ABC'], 'c'),
      cEl: (d) => ['CAB', 'ABC', 'BCA'].map((s, i) => { const [x, o, y] = names(s); return ang(`sum${i}`, d.P[x], d.P[o], d.P[y], { pen: 'e', r: 22, fill: 0.4 }); }),
    }),
    check: '「三角形の」が仮定のしるし。四角形なら、内角の和は $360°$ になる。',
  },
  {
    v: 'no7',
    t: '4 の倍数は、偶数である。',
    q: '4 の倍数は、偶数である。',
    kind: 'no',
    h: ['ある数が 4 の倍数'],
    c: 'その数は偶数',
    ifNg: [
      ['ある数が偶数 **ならば** その数は 4 の倍数', '順番が反対だよ。6 は偶数だけれど、4 の倍数かな？'],
      ['4 の倍数がある **ならば** 偶数もある', '「ある・ない」ではなく、1つの数について言おう'],
    ],
    hNg: [
      ['その数は偶数', GOAL_NG],
      ['ある数は 8', '8 は、例の1つ。文には、「4 の倍数」と書いてあるよ'],
    ],
    pic: n4,
    why: {
      title: '入れかえた文は、正しい？',
      rule: '「偶数ならば、4 の倍数」は、**正しくない**。6 は偶数なのに、4 の倍数ではない。',
      blocks: [{ play: [n4(1, true), n4(1, true, undefined, 6)], note: '6 は、大きい丸（偶数）には入るけれど、小さい丸（4 の倍数）には入らない' }],
      warn: '成り立たない例が **1つ** あれば、その文は正しいと言えない。',
    },
    check: '小さい丸（仮定）に入っていれば、かならず大きい丸（結論）にも入っている。だから、この文は正しい。',
  },
  {
    v: 'ta1',
    t: '図の文：交わる2つの線分',
    q: '線分 $AB$ の中点 $O$ を通る、線分 $CD$ をひく。\n$CO=DO$ のとき、$AC=BD$ となる。',
    kind: 'task',
    h: ['$AO=BO$', '$CO=DO$'],
    from: ['「$AB$ の中点 $O$」', '「$CO=DO$ のとき」'],
    c: '$AC=BD$',
    hNg: [
      ['$AC=BD$', '「〜のとき」の **後ろ** にあるよ。それは結論'],
      ['$∠A=∠B$', SEE_NG],
    ],
    pic: task('cross', [[eqS('AO', 'BO')], [eqS('CO', 'DO')]], eqS('AC', 'BD')),
    check: '「〜のとき」は、「〜ならば」と同じ。その前の文にある「中点」も、わすれずに仮定に入れる。',
  },
  {
    v: 'ta2',
    t: '図の文：線分の中点と、垂直な直線',
    q: '線分 $AB$ の中点 $M$ を通り、$AB$ に垂直な直線の上に、点 $P$ をとる。\nこのとき、$PA=PB$ となる。',
    kind: 'task',
    h: ['$AM=BM$', '$PM⊥AB$'],
    from: ['「中点 $M$」', '「$AB$ に垂直」'],
    c: '$PA=PB$',
    hNg: [
      ['$PA=PB$', '「このとき」の **後ろ** にあるよ。それは結論'],
      ['$∠A=∠B$', SEE_NG],
    ],
    pic: task('perp', [[eqS('AM', 'BM')], [perpL('PM', 'AB')]], eqS('PA', 'PB')),
    check: '「中点」「垂直」のような言葉は、式に直してはじめて、証明で使える。',
  },
  {
    v: 'ta3',
    t: '図の文：角の二等分線と、垂線',
    q: '$∠XOY$ の二等分線の上の点 $P$ から、$OX$、$OY$ に垂線 $PA$、$PB$ をひく。\nこのとき、$PA=PB$ となる。',
    kind: 'task',
    h: ['$∠AOP=∠BOP$', '$PA⊥OX$、$PB⊥OY$'],
    from: ['「二等分線」', '「垂線」'],
    c: '$PA=PB$',
    hNg: [
      ['$PA=PB$', '「このとき」の **後ろ** にあるよ。それは結論'],
      ['$OA=OB$', SEE_NG],
    ],
    pic: task('bis', [[eqA('AOP', 'BOP')], [perpL('PA', 'OX'), perpL('PB', 'OY')]], eqS('PA', 'PB')),
    check: '「二等分線」は、2つの角が等しいこと。「垂線」は、$90°$ で交わること。どちらも、式に直せる。',
  },
  {
    v: 'ta4',
    t: '図の文：正三角形の中の2点',
    q: '正三角形 $ABC$ の辺 $BC$、$CA$ の上に、$BD=CE$ となる点 $D$、$E$ をとる。\nこのとき、$AD=BE$ となる。',
    kind: 'task',
    h: ['$AB=BC$、$∠ABC=∠BCA=60°$', '$BD=CE$'],
    from: ['「正三角形」', '「$BD=CE$ となる」'],
    c: '$AD=BE$',
    hNg: [
      ['$AD=BE$', '「このとき」の **後ろ** にあるよ。それは結論'],
      ['$∠BAD=∠CBE$', SEE_NG],
    ],
    pic: task('eqin', [[eqS('AB', 'BC'), degA('ABC', 60), degA('BCA', 60)], [eqS('BD', 'CE')]], eqS('AD', 'BE')),
    check: '「正三角形」の1語の中に、「3辺が等しい」「3つの角が $60°$」が、かくれている。',
  },
  {
    v: 'co1',
    t: '作図の手順：角の二等分線',
    q: conQ('bi'),
    kind: 'con',
    h: conH('bi'),
    from: ['①の「円をかき」', '②の「等しい半径」'],
    c: conC('bi'),
    hNg: [
      ['$∠AOP=∠BOP$', '「このとき」の **後ろ** にあるよ。それは結論'],
      ['$OA=AP$', '①と②で、半径が同じとは、書いていないよ'],
    ],
    pic: conPic('bi'),
    check: '「円をかく」「等しい半径」という手順が、等しい長さを表している。',
  },
  {
    v: 'co2',
    t: '作図の手順：線分の垂直二等分線',
    q: conQ('mid'),
    kind: 'con',
    h: conH('mid'),
    from: ['②の「等しい半径」', '②の「等しい半径」'],
    c: conC('mid'),
    hNg: [
      ['$AM=BM$', '「このとき」の **後ろ** にあるよ。それは結論'],
      ['$PM=QM$', SEE_NG],
    ],
    pic: conPic('mid'),
    check: '「等しい半径」という言葉を、式に直すことが大事。そうしないと、証明で使えない。',
  },
  {
    v: 'co3',
    t: '作図の手順：直線上の点を通る垂線',
    q: conQ('on'),
    kind: 'con',
    h: conH('on'),
    from: ['①の「円をかき」', '②の「等しい半径」'],
    c: conC('on'),
    hNg: [
      ['$PQ⊥XY$', '「このとき」の **後ろ** にあるよ。それは結論'],
      ['$PA=PQ$', '①と②では、コンパスの開きがちがうよ'],
    ],
    pic: conPic('on'),
    check: '手順に「垂直」という言葉は出てこない。だから、垂直は仮定ではなく、これから示すこと（結論）。',
  },
];
/** 面積が同じで、合同でない2つの三角形 */
function sameArea(): Scene {
  const P: P2[] = [
      [40, 40],
      [142, 40],
      [91, 108],
    ],
    R: P2[] = [
      [196, 40],
      [298, 40],
      [298, 108],
    ];
  return sheet(140, '底辺と高さが同じで、形のちがう三角形が2つ', [
    poly('a', P, { pen: 'a', fill: 0.18, w: 2.4 }),
    poly('b', R, { pen: 'b', fill: 0.18, w: 2.4 }),
    txt('ta', [91, 64], '"面積 12"', { pen: 'a', size: 13 }),
    txt('tb', [270, 60], '"面積 12"', { pen: 'b', size: 13 }),
    txt('la', [91, 26], '6', { size: 13 }),
    txt('lb', [247, 26], '6', { size: 13 }),
  ]);
}

const stmtOf = (v: string): Stmt => STMTS.find((s) => s.v === v)!;

export const HYP: Part = {
  kind: {
    k: 'hyp',
    name: '仮定と結論',
    group: G_LOGIC,
    sub: '「ならば」の前と後ろに分ける',
    form: '文：{a}\nこの文を、仮定と結論に分けよう。',
    f: [],
    o: [{ name: 'どの文か', items: STMTS.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('hyp', [], ['if1']), vals('hyp', [], ['no1']), vals('hyp', [], ['ta2']), vals('hyp', [], ['co1']), vals('hyp', [], ['if5'])],
    note: '緑が仮定、赤が結論',
    preview: (v) => stmtOf(v.o[0]).pic(0, false),
  },
  read(v) {
    v.f = [];
    return hypJob(stmtOf(rOpt(v, 0, STMTS.map((s) => s.v))));
  },
};
const paint = (pen: string, t: string): string => t.replace(/\$([^$]*)\$|([^$、]+)/g, (_, m: string | undefined, w: string | undefined) => (m !== undefined ? `$#${pen}{${m}}$` : `#${pen}{${w}}`));

function hypJob(s: Stmt): Job {
  const HEAD: Record<Stmt['kind'], string> = { if: '「ならば」がある文。前と後ろで、2つに分けられる', no: '「ならば」がない文。まず、どこで切れるかを考える', task: '図の問題の文。「このとき」や「〜のとき」が、「ならば」と同じはたらきをする', con: '作図の手順の文。手順の中から、等しい長さを読みとる' };
  const H = s.h.join('、');
  return {
    text: `仮定と結論：${s.t.replace(/。$/, '')}`,
    ask: { text: `次の文を、仮定と結論に分けよう。\n${s.q}` },
    start: '文を、仮定と結論に分ける',
    solve: () => (s.kind === 'task' || s.kind === 'con' ? longStmt(s, HEAD[s.kind], H) : shortStmt(s, HEAD[s.kind], H)),
  };
}
const WHY_SPLIT = (s: Stmt): Why => ({
  title: '仮定と結論を、なぜ分けるの？',
  rule: '証明で **使ってよいのは仮定**、**これから示すのが結論**。まぜると、示したいことを理由に使ってしまう。',
  blocks: [{ play: [s.pic(0, false), s.pic(s.h.length, false, 'h'), s.pic(s.h.length, true, 'c')], note: '緑（仮定）から出発して、赤（結論）を目ざす' }],
  warn: '図から見えることは、仮定にも結論にも入らない。文に書いてあることだけを見る。',
});
/** その文で、「ならば」のかわりをしている言葉 */
const keyOf = (s: Stmt): string => (s.q.includes('このとき') ? '「このとき」' : '「〜のとき」');
const askH = (s: Stmt): Quiz[] => choose('仮定（わかっていること）は、どれ？', s.h.join('、'), s.hNg, s.kind === 'con' ? '手順に書いてあることが、仮定' : s.kind === 'task' ? `${keyOf(s)}の前が、仮定` : '「ならば」の前が、仮定');

/** 1文だけのもの */
function shortStmt(s: Stmt, head: string, H: string): KitSolution {
  const b = steps();
  b.start([say(s.q)], { label: '文を読む', goal: '文を、仮定と結論に分ける', desc: head, fig: s.pic(0, false) });
  const whole = `${H} **ならば** ${s.c}`;
  if (s.kind === 'no')
    b.add([say(whole)], {
      label: '「ならば」の形に直す',
      goal: 'どこで切れるかが、分かる形にする',
      desc: '「**何が** そうなっているとき」「**どうなる**」の2つに分けて、間に「ならば」を入れる',
      fig: s.pic(0, false),
      quiz: choose('「〜ならば…」の形に直すと、どれ？', whole, s.ifNg ?? []),
      why: {
        title: 'なぜ「ならば」に直すの？',
        rule: '「ならば」の **前が仮定、後ろが結論**。直しておくと、どこまでが使ってよいことかが、はっきりする。',
        blocks: [{ text: `「${plainText(s.q).replace(/。$/, '')}」という短い文にも、「〜ならば」がかくれている。` }],
        warn: '意味が変わらないように直そう。前と後ろを入れかえると、べつの文になる。',
      },
    });
  b.group({ label: '2つに分ける', goal: '「ならば」の前と後ろに分ける', desc: '「ならば」の前を緑（仮定）、後ろを赤（結論）にする', quiz: askH(s) });
  b.step([say(`**仮定**　${paint('c', H)}`)], { label: '仮定をぬき出す', desc: '「ならば」の **前**。わかっていること、使ってよいこと', fig: s.pic(1, false, 'h') });
  b.step([say(`**仮定**　${paint('c', H)}`), say(`**結論**　${paint('e', s.c)}`)], { label: '結論をぬき出す', desc: '「ならば」の **後ろ**。これから示すこと', fig: s.pic(1, true, 'c'), why: s.why ?? WHY_SPLIT(s) });
  return b.done({ answer: `仮定：${H}\n結論：${s.c}`, check: s.check, doneGoal: '使ってよいことと、示すことが分かれた！' });
}
/** 問題の文・作図の手順 */
function longStmt(s: Stmt, head: string, H: string): KitSolution {
  const b = steps();
  const con = s.kind === 'con';
  b.start([say(con ? '作図の手順を、図で見る' : '図と文を、見くらべる')], { label: '文を読む', goal: '文を、仮定と結論に分ける', desc: head, fig: s.pic(0, false) });
  b.group({
    label: '仮定をぬき出す',
    goal: con ? '手順の中から、等しい長さを見つける' : `${keyOf(s)}の前から、使えることを見つける`,
    desc: con ? '同じ円の半径・等しい半径 は、**等しい長さ** のこと。式に直しておく' : `${keyOf(s)}の前にあることを、ぜんぶ **式に直して** ぬき出す。前の文も、見落とさない`,
    quiz: askH(s),
  });
  const lines = s.h.map((h, i) => say(`${s.from![i]} → ${paint('c', h)}`));
  s.h.forEach((h, i) =>
    b.step(lines.slice(0, i + 1), {
      label: `仮定 ${i + 1}つめ`,
      desc: s.from![i].includes(h) ? `${s.from![i]}は、もう式になっている。このまま使える` : `${s.from![i]}を、式に直すと ${h}`,
      fig: s.pic(i + 1, false, 'h'),
      ...(i === s.h.length - 1
        ? {
            why: {
              title: '図から見えることは、仮定にならないの？',
              rule: 'ならない。図は、**1つの例** をかいただけ。仮定は、文（や手順）に書いてあることだけ。',
              blocks: [{ fig: s.pic(s.h.length, false), note: '緑の印がついた所だけが、文から分かること' }],
              warn: con ? '作図では、「円をかく」「等しい半径」の言葉が、等しい長さの合図。' : '「中点」「垂直」「二等分線」「正三角形」などの言葉が、仮定の合図。',
            },
          }
        : {}),
    }),
  );
  b.add([say(`**結論**　${paint('e', s.c)}`)], {
    label: '結論をぬき出す',
    goal: `${keyOf(s)}の後ろから、示すことを見つける`,
    desc: con ? '「このとき」の **後ろ**。作図のねらいが、結論になる' : `${keyOf(s)}の **後ろ** が、これから示すこと`,
    fig: s.pic(s.h.length, true, 'c'),
    quiz: choose('結論（これから示すこと）は、どれ？', s.c, [
      [s.h[0], 'それは、もう分かっていること。仮定だよ'],
      [s.hNg[1][0], `${con ? '手順' : '図'}から、そう言えるかな？ 文の${keyOf(s)}の後ろを読もう`],
    ]),
    why: WHY_SPLIT(s),
  });
  b.add([say(`${paint('c', H)}\n**ならば** ${paint('e', s.c)}`)], {
    label: '1つの文にまとめる',
    goal: '「〜ならば…」の形で、短く書く',
    desc: '長い文も、「仮定 ならば 結論」の形に短くまとまる。証明は、ここから始まる',
    fig: s.pic(s.h.length, true),
  });
  return b.done({ answer: `仮定：${H}\n結論：${s.c}`, check: s.check, doneGoal: '使ってよいことと、示すことが分かれた！' });
}
