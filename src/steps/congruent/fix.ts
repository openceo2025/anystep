/* まちがった証明を直す（レベル3）。
 *
 * 正しい証明は src/kit/proof.ts が作る。それを1行だけ、よくあるまちがいに書きかえて出す。
 * 書きかえ方は FIXES に書く（どの行を、どう書きかえるか）。
 * 選択肢の名前には、まちがいの種類を書かない（問題を見る前に分かってしまうため）。 */
import type { Scene } from '../../figure/scene.ts';
import { choose, steps } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import { COND, ProofFig, ProofWriter, circled, factKey, factMx, marksOf, names, type Look, type Mark, type Move, type Proof } from '../../kit/proof.ts';
import type { Why, WhyBlock } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { figOf } from './figs.ts';
import { G_LOGIC } from './hyp.ts';
import type { Job, Part } from './job.ts';
import { plainText, setup, type Setup } from './pf.ts';

/** まちがいの種類 */
type Sort = 'goal' | 'look' | 'cond' | 'order' | 'lack' | 'reason';
interface Fix {
  v: string;
  t: string;
  f: string;
  h: string[];
  g: string;
  /** 書きかえる行（きまりの名前。given の行は given1、given2…） */
  at: string;
  because?: string;
  math?: string;
  /** at の行を、書きわすれている（合同条件の行がおかしくなる） */
  drop?: boolean;
  /** まちがいにつられて変わっている、あとの行 */
  also?: { at: string; because: string; say: string };
  sort: Sort;
  /** どこがおかしいか（rich） */
  bad: string;
  /** 直した行の説明（rich） */
  good: string;
  /** 直し方の、まちがいの候補 */
  ng: [string, string][];
}
const C = COND;
export const FIXES: Fix[] = [
  {
    v: 'a1',
    t: '交わる線分（その1）',
    f: 'cross',
    h: ['ao', 'co'],
    g: 'sd',
    at: 'vert',
    because: '仮定より、',
    math: 'AC=BD',
    also: { at: 'cong', because: `①、②、③より、${C.sss}から、`, say: '③が角に変わったので、合同条件も「2組の辺と **その間の角**」に変わる' },
    sort: 'goal',
    bad: '$AC=BD$ は、これから示す **結論**。問題文に「わかっていること」としては書いていない',
    good: '$AO$ と $CO$、$BO$ と $DO$ の間の角は、対頂角。これなら、理由を言える',
    ng: [
      ['合同だから、$AC=BD$', '合同は、まだ言えていないよ。それをこれから示すところ'],
      ['図を見ると等しいから、$AC=BD$', '見た目は、理由にならないよ'],
      ['仮定より、$∠AOC=∠BOD$', '問題文に、$∠AOC=∠BOD$ と書いてあったかな？'],
    ],
  },
  {
    v: 'a2',
    t: '交わる線分（その2）',
    f: 'cross',
    h: ['ao', 'co'],
    g: 'sd',
    at: 'vert',
    because: '図を見ると等しいから、',
    sort: 'look',
    bad: '等しいこと自体は正しい。でも、「図を見ると」は **理由になっていない**',
    good: '2つの直線が交わってできた、向かい合う角。だから「対頂角は等しい」と書く',
    ng: [
      ['はかると等しいから、$∠AOC=∠BOD$', 'はかった図では等しくても、ほかの図でも等しいとは言えないよ'],
      ['仮定より、$∠AOC=∠BOD$', '問題文に、$∠AOC=∠BOD$ と書いてあったかな？'],
      ['平行線の錯角は等しいから、$∠AOC=∠BOD$', 'この図に、平行とわかっている直線はあるかな？'],
    ],
  },
  {
    v: 'a3',
    t: '交わる線分（その3）',
    f: 'cross',
    h: ['ao', 'co'],
    g: 'aa',
    at: 'cong',
    because: '①、②、③より、1組の辺とその間の角がそれぞれ等しいから、',
    sort: 'cond',
    bad: '「その間の角」は、**2つの辺にはさまれた角** のこと。辺が1組では、「間」ができない',
    good: '①と②で、辺は2組。③は、その間の角。だから「2組の辺とその間の角」',
    ng: [
      [`①、②、③より、${C.asa}から、$△AOC≡△BOD$`, '①と②は、どちらも辺だよ。角は1つだけだね'],
      [`①、②、③より、${C.sss}から、$△AOC≡△BOD$`, '③は、辺ではなくて角だよ'],
      ['①、②、③より、2組の辺と1組の角がそれぞれ等しいから、$△AOC≡△BOD$', '角の **場所** も言おう。2つの辺の間にあることが大事だよ'],
    ],
  },
  {
    v: 'a4',
    t: '交わる線分（その4）',
    f: 'cross',
    h: ['ao', 'pr'],
    g: 'co',
    at: 'alt',
    because: '対頂角は等しいから、',
    sort: 'reason',
    bad: '$∠A$ と $∠B$ は、交わった所で **向かい合っていない**。対頂角ではない',
    good: '平行な $AC$ と $DB$ に、直線 $AB$ が交わってできた、内がわのななめの角。だから錯角',
    ng: [
      ['仮定より、$∠A=∠B$', '問題文に書いてあるのは、$AC//DB$ のほうだよ'],
      ['$AC//DB$ より、平行線の同位角は等しいから、$∠A=∠B$', '同じ位置にある角かな？ 内がわで、ななめに向かい合っているよ'],
      ['合同な図形の対応する角は等しいから、$∠A=∠B$', '合同は、まだ言えていないよ'],
    ],
  },
  {
    v: 'k1',
    t: 'たこ形（その1）',
    f: 'kite',
    h: ['ab', 'cb'],
    g: 'bd',
    at: 'comS',
    drop: true,
    because: `①、②より、${C.sss}から、`,
    sort: 'lack',
    bad: '「3組の辺」と言っているのに、等しい辺は **①と②の2組しか** 書いていない',
    good: '$AC$ は、どちらの三角形にも入っている辺。これを書くと、3組がそろう',
    ng: [
      ['合同条件を「2組の辺がそれぞれ等しい」に変える', 'そんな合同条件はないよ。2組だけでは、三角形は1つに決まらないね'],
      ['「仮定より、$∠B=∠D$ …③」をたす', '$∠B=∠D$ は、これから示すこと（結論）だよ'],
      ['「図を見ると、$∠BAC=∠DAC$ …③」をたす', '見た目は、理由にならないよ'],
    ],
  },
  {
    v: 'k2',
    t: 'たこ形（その2）',
    f: 'kite',
    h: ['ab', 'cb'],
    g: 'aa',
    at: 'cong',
    math: '△ABC≡△ACD',
    sort: 'order',
    bad: '$B$ に重なるのは $D$。この順だと、$B$ と $C$、$C$ と $D$ が重なることになってしまう',
    good: '$A$ と $A$、$B$ と $D$、$C$ と $C$ が重なる。この順にそろえる',
    ng: [
      ['$△ABC≡△DAC$', '$A$ に重なるのは、どの頂点かな？'],
      ['$△ABC≡△CDA$', '$A$ に重なるのは、$A$ だよ。1番目の文字を見よう'],
      ['$△ABC=△ADC$', '「＝」は、面積が等しいことなどに使う記号。合同は「≡」で書くよ'],
    ],
  },
  {
    v: 'k3',
    t: 'たこ形（その3）',
    f: 'kite',
    h: ['ab', 'aa'],
    g: 'cb',
    at: 'cong',
    because: `①、②、③より、${C.sss}から、`,
    sort: 'cond',
    bad: '②は **角**。辺は、①と③の2組しかない',
    good: '①と③が辺で、②は、その2つの辺にはさまれた角。だから「2組の辺とその間の角」',
    ng: [
      [`①、②、③より、${C.asa}から、$△ABC≡△ADC$`, '角は②の1つだけ。両はしの角には、角が2つ要るよ'],
      [`①、②より、${C.sas}から、$△ABC≡△ADC$`, '①と②だけでは、辺が1組、角が1組。あと1つ、どれを使うかな？'],
      ['①、②、③より、3組の辺と角が等しいから、$△ABC≡△ADC$', '合同条件は、3つの中からえらんで、そのままの言葉で書こう'],
    ],
  },
  {
    v: 's1',
    t: '共通の辺（その1）',
    f: 'share',
    h: ['ab', 'bb'],
    g: 'ac',
    at: 'cong',
    math: '△ABC≡△DBC',
    sort: 'order',
    bad: '$AB=DC$ だから、$B$ に重なるのは $C$。この順だと、$AB=DB$ という意味になってしまう',
    good: '$A$ と $D$、$B$ と $C$、$C$ と $B$ が重なる。同じ場所にある点でも、重なる相手はちがう',
    ng: [
      ['$△ABC≡△CBD$', '$A$ に重なるのは、どの頂点かな？ $AB=DC$ を手がかりにしよう'],
      ['$△ABC≡△CDB$', '$A$ に重なるのは $D$。1番目の文字を見よう'],
      ['$△ABC≡△BCD$', '$A$ に重なるのは $D$。1番目の文字を見よう'],
    ],
  },
  {
    v: 'b1',
    t: '角の二等分線（その1）',
    f: 'bis',
    h: ['bi', 'oa'],
    g: 'pa',
    at: 'given1',
    because: '分度器ではかると等しいから、',
    sort: 'look',
    bad: 'はかった図では等しくても、**ほかの図でも等しい** とは言えない。それに、はかると少しずれる',
    good: '$OP$ は $∠XOY$ の二等分線。問題文に書いてあるので、「仮定より」でよい',
    ng: [
      ['対頂角は等しいから、$∠AOP=∠BOP$', '2つの角は、向かい合っているかな？ となりどうしだね'],
      ['合同な図形の対応する角は等しいから、$∠AOP=∠BOP$', '合同は、まだ言えていないよ'],
      ['共通な角だから、$∠AOP=∠BOP$', '2つの角は、べつの角だよ。同じ1つの角ではないね'],
    ],
  },
  {
    v: 'p1',
    t: '線分の中点（その1）',
    f: 'perp',
    h: ['mi', 'pe'],
    g: 'pa',
    at: 'cps',
    because: '合同な図形の対応する角は等しいから、',
    sort: 'reason',
    bad: '$PA$ と $PB$ は **辺**。「対応する角」は、角が等しいことを言うときの理由',
    good: '示したいのは辺が等しいこと。だから「対応する **辺** は等しい」',
    ng: [
      ['仮定より、$PA=PB$', '$PA=PB$ は結論だよ。問題文に「わかっていること」としては書いていないね'],
      ['合同だから、$PA=PB$', '合同の **何が** 等しいのかまで書こう。「対応する〜は等しい」が要るよ'],
      ['共通な辺だから、$PA=PB$', '$PA$ と $PB$ は、べつの辺だよ'],
    ],
  },
  {
    v: 'd1',
    t: '四角形と対角線（その1）',
    f: 'diag',
    h: ['pb', 'pc'],
    g: 'ab',
    at: 'alt',
    because: '仮定より、',
    sort: 'reason',
    bad: '仮定に書いてあるのは、**平行** のほう。角が等しいことは、平行から導いた',
    good: '$AD//BC$ に、直線 $AC$ が交わってできた角。「平行だから、錯角が等しい」と書く',
    ng: [
      ['対頂角は等しいから、$∠ACB=∠CAD$', '2つの角は、1つの点で向かい合っているかな？'],
      ['共通な角だから、$∠ACB=∠CAD$', '2つの角は、べつの角だよ'],
      ['図を見ると等しいから、$∠ACB=∠CAD$', '見た目は、理由にならないよ'],
    ],
  },
  {
    v: 'd2',
    t: '四角形と対角線（その2）',
    f: 'diag',
    h: ['ab', 'bc'],
    g: 'pb',
    at: 'byalt',
    because: '平行線の錯角は等しいから、',
    sort: 'reason',
    bad: '向きが反対。「平行だから錯角が等しい」ではなく、いまは **角が等しいことから、平行を言う** ところ',
    good: '④で、錯角 $∠BAC=∠DCA$ が等しいと分かった。だから「錯角が等しいから、平行」',
    ng: [
      ['同位角が等しいから、$AB//DC$', '④の2つの角は、同じ位置にあるかな？ 内がわで、ななめに向かい合っているよ'],
      ['仮定より、$AB//DC$', '$AB//DC$ は結論だよ'],
      ['向かい合う辺だから、$AB//DC$', '向かい合う辺が、いつも平行とはかぎらないよ'],
    ],
  },
  {
    v: 'w1',
    t: '重なった三角形（その1）',
    f: 'wing',
    h: ['ab', 'ad'],
    g: 'be',
    at: 'cong',
    because: '①、②、③より、2組の辺と1組の角がそれぞれ等しいから、',
    sort: 'cond',
    bad: '「1組の角」では、**どこの角か** が分からない。間にない角だと、合同とは言えない',
    good: '$∠A$ は、①と②の辺にはさまれている。だから「その間の角」とはっきり書く',
    ng: [
      [`①、②、③より、${C.asa}から、$△ABE≡△ACD$`, '①と②は、どちらも辺だよ。角は1つだけだね'],
      [`①、②、③より、${C.sss}から、$△ABE≡△ACD$`, '③は、辺ではなくて角だよ'],
      [`①、②より、${C.sas}から、$△ABE≡△ACD$`, '①と②だけでは、角が入っていないよ'],
    ],
  },
  {
    v: 'w2',
    t: '重なった三角形（その2）',
    f: 'wing',
    h: ['ab', 'ad'],
    g: 'be',
    at: 'comA',
    drop: true,
    because: `①、②より、${C.sas}から、`,
    sort: 'lack',
    bad: '「その間の角」と言っているのに、**角が等しいことを書いていない**',
    good: '$∠A$ は、どちらの三角形にも入っている角。これを書くと、3つがそろう',
    ng: [
      ['合同条件を「2組の辺がそれぞれ等しい」に変える', 'そんな合同条件はないよ。2組だけでは、三角形は1つに決まらないね'],
      ['「仮定より、$BE=CD$ …③」をたす', '$BE=CD$ は、これから示すこと（結論）だよ'],
      ['「対頂角は等しいから、$∠A=∠A$ …③」をたす', '同じ1つの角が、両方の三角形に入っているね。こういう角は、何と言うかな？'],
    ],
  },
  {
    v: 't1',
    t: '平行線と中点（その1）',
    f: 'trap',
    h: ['mi'],
    g: 'am',
    at: 'alt',
    because: '共通な角だから、',
    sort: 'reason',
    bad: '$∠ADM$ と $∠ECM$ は、**べつの場所にある角**。同じ1つの角ではない',
    good: '$AD//BC$ に、直線 $CD$ が交わってできた、内がわのななめの角。だから錯角',
    ng: [
      ['対頂角は等しいから、$∠ADM=∠ECM$', '2つの角は、1つの点で向かい合っているかな？'],
      ['仮定より、$∠ADM=∠ECM$', '問題文に書いてあるのは、平行のほうだよ'],
      ['図を見ると等しいから、$∠ADM=∠ECM$', '見た目は、理由にならないよ'],
    ],
  },
  {
    v: 'o1',
    t: '円と三角形（その1）',
    f: 'circ',
    h: ['oo'],
    g: 'ab',
    at: 'given1',
    because: '共通な辺だから、',
    sort: 'reason',
    bad: '$OB$ と $OD$ は、**べつの線分**。1本の辺を、2つの三角形で使っているのではない',
    good: 'どちらも、円 $O$ の半径。1つの円の半径は、どこも同じ長さ',
    ng: [
      ['仮定より、$OB=OD$', '問題文に、$OB=OD$ という式は書いていないよ。円であることから分かるね'],
      ['図を見ると等しいから、$OB=OD$', '見た目は、理由にならないよ'],
      ['合同な図形の対応する辺は等しいから、$OB=OD$', '合同は、まだ言えていないよ'],
    ],
  },
];

const KANA = 'アイウエオカキクケコサシ';
interface Row {
  /** もとの証明の、何番目の行か（書きわすれた行をのぞいて数える） */
  i: number;
  m: Move;
  t: string;
}
const rowText = (because: string, math: string, no: number): string => `${because}$${math}$${no ? ` …${circled(no)}` : ''}`;
const right = (m: Move): string => (m.k === 'open' ? `$△${m.f.a}$ と $△${m.f.b}$ において、` : rowText(m.because, m.math, m.no));

interface FixSet {
  fx: Fix;
  s: Setup;
  p: Proof;
  /** まちがいのある答案 */
  rows: Row[];
  /** まちがいのある行（rows の番号） */
  bad: number;
  /** つられて変わっている行（rows の番号） */
  also: number;
  /** 書きかえた（ぬけていた）もとの行 */
  hit: Move;
}
function fixOf(v: string): FixSet {
  const fx = FIXES.find((x) => x.v === v)!;
  const s = setup(figOf(fx.f), '', fx.h, fx.g);
  const p = s.proof!;
  let n = 0;
  const key = p.moves.map((m) => (m.k === 'open' ? 'open' : m.k === 'cong' ? 'cong' : m.r === 'given' ? `given${++n}` : m.r));
  const at = key.indexOf(fx.at);
  if (at < 0) throw new Error(`${fx.v}：${fx.at} の行が無い（${key.join(' ')}）`);
  const cong = key.indexOf('cong');
  const rows: Row[] = [];
  p.moves.forEach((m, i) => {
    if (fx.drop && i === at) return;
    let t = right(m);
    if (!fx.drop && i === at) t = rowText(fx.because ?? m.because, fx.math ?? m.math, m.no);
    if (fx.drop && i === cong) t = rowText(fx.because!, m.math, m.no);
    if (fx.also && key[i] === fx.also.at) t = rowText(fx.also.because, m.math, m.no);
    rows.push({ i, m, t });
  });
  const find = (i: number): number => rows.findIndex((r) => r.i === i);
  return { fx, s, p, rows, bad: find(fx.drop ? cong : at), also: fx.also ? find(key.indexOf(fx.also.at)) : -1, hit: p.moves[at] };
}

export const FIX: Part = {
  kind: {
    k: 'fix',
    name: '証明のまちがい直し',
    group: G_LOGIC,
    sub: '1行ずつ、理由を確かめる',
    form: '証明：{a}\nこの証明の、まちがいを\n1つ見つけて直そう。',
    f: [],
    o: [{ name: 'どの証明か', items: FIXES.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('fix', [], ['a1']), vals('fix', [], ['k1']), vals('fix', [], ['w1']), vals('fix', [], ['s1']), vals('fix', [], ['d1'])],
    note: '理由・合同条件・頂点の順を、1行ずつ見る',
    preview: (v) => {
      const { s, p } = fixOf(v.o[0]);
      return new ProofFig(s.d, { extra: s.f.extra?.(s.d) }).scene({ alt: plainText(s.shape.intro), marks: marksOf(p) });
    },
  },
  read(v) {
    v.f = [];
    return fixJob(fixOf(rOpt(v, 0, FIXES.map((x) => x.v))));
  },
};

/** 正しい行の説明 */
function fine(p: Proof, m: Move): string {
  const f = `$${factMx(p.d, m.f)}$`;
  switch (m.k === 'fact' ? m.r : m.k) {
    case 'open':
      return 'どの2つの三角形の話かが書いてある。頂点も、対応する順になっている';
    case 'given':
      return /半径/.test(m.because) ? '1つの円の半径は、どこも同じ長さ。この理由で正しい' : /仮定/.test(m.because) ? `${f} は、問題文に書いてある。「仮定より」で正しい` : `問題文に書いてある図形のきまりから分かる。この理由で正しい`;
    case 'vert':
      return '2つの直線が交わった所で、向かい合う角。対頂角は、いつも等しい';
    case 'comS':
      return '1本の辺が、どちらの三角形にも入っている。「共通な辺」で正しい';
    case 'comA':
      return '1つの角が、どちらの三角形にも入っている。「共通な角」で正しい';
    case 'alt':
      return '平行な2直線の、内がわのななめの角。「錯角」で正しい';
    case 'cong':
      return '集めた3つと、合同条件の名前が合っている。頂点の順も正しい';
    case 'cps':
      return '合同を言ったあとだから、対応する辺は等しいと言ってよい';
    case 'cpa':
      return '合同を言ったあとだから、対応する角は等しいと言ってよい';
    default:
      return '前の行から、そう言える。正しい';
  }
}
const SORT: Record<Sort, { name: string; title: string; rule: string; warn: string }> = {
  goal: {
    name: '結論を、理由に使っていた',
    title: 'なぜ、結論を理由に使うとだめなの？',
    rule: '結論は、**これから示すこと**。それを理由にすると、「正しいから正しい」と言っているだけで、何も示していない。',
    warn: '「仮定より」と書いた所は、ほんとうに問題文に書いてあるか、見なおそう。',
  },
  look: {
    name: '見た目や、はかった値を、理由にしていた',
    title: 'なぜ、見た目やはかった値ではだめなの？',
    rule: '図は、**1つの例** をかいただけ。形が変わっても成り立つと言えるのは、きまりを理由にしたときだけ。',
    warn: '「〜に見える」「はかると〜」は、答えの見当をつけるときだけに使う。',
  },
  cond: {
    name: '合同条件の言い方が、ちがっていた',
    title: 'なぜ、決まった言い方で書くの？',
    rule: '合同条件は3つだけ。**どこの辺・どこの角か** まで言わないと、合同にならない組み合わせも、ふくんでしまう。',
    warn: '辺がいくつ、角がいくつかを数えて、角の場所も確かめよう。',
  },
  order: {
    name: '頂点が、対応する順になっていなかった',
    title: 'なぜ、対応する順に書くの？',
    rule: '同じ場所の文字どうしが、**重なる頂点**。順がちがうと、等しくない辺を「等しい」と言うことになる。',
    warn: '集めた①②③の文字を、順に見くらべると、重なる頂点が分かる。',
  },
  lack: {
    name: '共通な辺・共通な角を、書きわすれていた',
    title: 'なぜ、図を見れば分かることも書くの？',
    rule: '合同条件には、**3つ** 要る。読む人が「3つそろっている」と確かめられるように、かくれた材料も書く。',
    warn: '合同条件を書く前に、番号が3つあるか数えよう。',
  },
  reason: {
    name: '根拠の名前が、ちがっていた',
    title: 'なぜ、根拠の名前が大事なの？',
    rule: '同じ「等しい」でも、**なぜ等しいか** は、場所によってちがう。根拠がちがうと、正しいかどうか確かめられない。',
    warn: '図のどこにある角（辺）かを見て、名前を決めよう。',
  },
};

function fixJob(x: FixSet): Job {
  const { fx, s, p, rows, bad, also, hit } = x;
  const goal = `$${factMx(s.d, p.goal)}$`;
  const cond = s.hyps.map((h) => h.g ?? `$${h.t.replace(/＝/g, '=').replace(/ \/\/ /g, '//')}$`).join('、');
  return {
    text: `まちがい直し：${fx.t}`,
    ask: { text: `${s.shape.intro}\n「${cond} ならば ${goal}」の証明を書いた。まちがいを **1つ** 見つけて、直そう。` },
    start: 'まちがいを見つけて、正しく直す',
    solve() {
      const b = steps();
      const F = new ProofFig(s.d, { extra: s.f.extra?.(s.d) });
      const alt = plainText(s.shape.intro).replace(/。$/, '');
      const cg = p.moves.find((m) => m.k === 'cong')!;
      const pr: [string, string] = [cg.f.a, cg.f.b!];
      const look = (marks: readonly Mark[], tail: string, tri = false): Look => ({ alt: `${alt}。${tail}`, marks, ...(tri ? { tri: pr } : {}) });
      const L = (k: number, sign: '○' | '×', t = rows[k].t): string => `$#${sign === '○' ? 'c' : 'e'}{${sign}}$ **${KANA[k]}**　${t}`;
      b.start(rows.map((r, k) => say(`**${KANA[k]}**　${r.t}`)), {
        label: '答案を読む',
        goal: 'まちがいを見つけて、正しく直す',
        desc: 'まず、さいごまで読む。どの行も正しそうに見えるけれど、1つだけ、おかしい行がある',
        fig: F.scene(look(marksOf(p), '仮定の印をつけたところ')),
      });
      /* 1行ずつ確かめる */
      const others = [...rows.keys()].filter((k) => k !== bad && k !== also && !(fx.drop && k > bad));
      const near = [...others].sort((a, c) => Math.abs(a - bad) - Math.abs(c - bad)).slice(0, 3).sort((a, c) => a - c);
      b.group({
        label: '1行ずつ確かめる',
        goal: 'どの行がおかしいかを見つける',
        desc: '「**その理由で、そう言えるか**」を、上から順に見ていく',
        quiz: choose(
          'まちがいがあるのは、どの行？',
          KANA[bad],
          near.map((k): [string, string] => [KANA[k], `${fine(p, rows[k].m)}よ`]),
        ),
      });
      for (let k = 0; k < bad; k++) {
        const m = rows[k].m;
        b.step([say(L(k, '○'))], {
          label: `${KANA[k]}の行`,
          desc: fine(p, m),
          fig: m.k === 'open' ? F.scene(look(marksOf(p), '2つの三角形に色をつけたところ', true)) : m.k === 'cong' ? F.joined(pr[0], pr[1], look([], '2つの三角形を重ねたところ')) : F.scene(look(marksOf(p, rows[k].i), `${plainText(`$${factMx(p.d, m.f)}$`)} に印をつけたところ`, !afterCong(p, rows[k].i))),
        });
      }
      b.step([say(L(bad, '×'))], {
        label: `${KANA[bad]}の行が、おかしい`,
        desc: fx.bad,
        fig: wrongFig(x, F, look, pr),
        why: whySort(x, F, look, pr),
      });
      /* 直す */
      const fixed = fx.drop ? right(hit) : right(rows[bad].m);
      b.group({
        label: '正しく直す',
        goal: '正しい理由に書きなおす',
        desc: fx.good,
        quiz: choose('どう直せばよい？', fx.drop ? `「${fixed}」をたす` : fixed, fx.ng.map(([t, w]): [string, string] => [t, w])),
      });
      const goodMarks = marksOf(p, p.moves.indexOf(hit));
      const goodFig: Scene =
        fx.sort === 'order' ? F.joined(pr[0], pr[1], look([], '2つの三角形を重ねたところ')) : fx.sort === 'cond' ? F.apart(pr[0], pr[1], look(useOf(p, cg), '3つの材料に印をつけたところ')) : F.scene(look(goodMarks, '直した行に印をつけたところ', !afterCong(p, p.moves.indexOf(hit))));
      b.step([say(fx.drop ? `**＋**　${fixed}` : L(bad, '○', fixed))], {
        label: fx.drop ? 'ぬけていた行をたす' : `${KANA[bad]}の行を直す`,
        desc: fx.good,
        fig: goodFig,
        ...(fx.sort === 'order' ? { tween: F.join(pr[0], pr[1], look([], '2つの三角形を重ねるところ')), ms: 1700 } : {}),
      });
      if (fx.drop)
        b.step([say(L(bad, '○', right(cg)))], { label: `${KANA[bad]}の行も直す`, desc: '番号が①、②、③の3つになった。これで、合同条件とぴったり合う', fig: F.apart(pr[0], pr[1], look(useOf(p, cg), '3つの材料に印をつけたところ')) });
      else if (also >= 0)
        b.step([say(L(also, '○', right(rows[also].m)))], { label: `${KANA[also]}の行も直す`, desc: fx.also!.say, fig: F.apart(pr[0], pr[1], look(useOf(p, cg), '3つの材料に印をつけたところ')) });
      new ProofWriter(b, p, F, { alt }).whole();
      return b.done({
        answer: fx.drop ? `「${fixed}」がぬけている` : `${KANA[bad]}の行が、まちがい。正しくは、「${fixed}」`,
        check: `まちがいの種類：**${SORT[fx.sort].name}**。${SORT[fx.sort].warn}`,
        doneGoal: '証明を、読んで直せた！',
      });
    },
  };
}
const afterCong = (p: Proof, i: number): boolean => p.moves.slice(0, i).some((m) => m.k === 'cong');
/** 合同条件に使う3つの印 */
const useOf = (p: Proof, cg: Move): Mark[] => {
  const all = marksOf(p, p.moves.indexOf(cg), { hot: false });
  return all.filter((m) => cg.from.some((f) => factKey(p.d, f) === factKey(p.d, m.f))).map((m) => ({ ...m, hot: true }));
};
type LookOf = (marks: readonly Mark[], tail: string, tri?: boolean) => Look;
/** おかしい行の図 */
function wrongFig(x: FixSet, F: ProofFig, look: LookOf, pr: [string, string]): Scene {
  const { fx, p, hit } = x;
  const before = marksOf(p, p.moves.indexOf(hit) - 1, { hot: false });
  switch (fx.sort) {
    case 'goal':
      return F.scene(look([...before, { f: p.goal, role: 'goal', hot: true, ask: true }], `結論 ${plainText(`$${factMx(p.d, p.goal)}$`)} は、まだ言えていない`, true));
    case 'cond':
      return F.apart(pr[0], pr[1], look(useOf(p, hit), '3つの材料に印をつけたところ'));
    case 'lack':
      return F.apart(pr[0], pr[1], look(before.map((m) => ({ ...m, hot: true })), '材料が2つしかないところ'));
    case 'order':
      return F.apart(pr[0], pr[1], look(useOf(p, hit), '頂点の順を見くらべるところ'));
    default:
      return F.scene(look([...before, { f: hit.f, role: 'goal', hot: true, equal: true }], `${plainText(`$${factMx(p.d, hit.f)}$`)} を、赤でしめしたところ`, !afterCong(p, p.moves.indexOf(hit))));
  }
}
function whySort(x: FixSet, F: ProofFig, look: LookOf, pr: [string, string]): Why {
  const { fx, p, hit } = x;
  const w = SORT[fx.sort];
  const blocks: WhyBlock[] = [];
  const goal = `$${factMx(p.d, p.goal)}$`;
  if (fx.sort === 'goal') blocks.push({ fig: F.scene(look([...marksOf(p), { f: p.goal, role: 'goal', ask: true }], '仮定は緑、結論は赤')), note: `使ってよいのは、緑（仮定）だけ。赤の ${goal} は、さいごの行で、はじめて出てくる` });
  else if (fx.sort === 'cond') blocks.push({ fig: F.apart(pr[0], pr[1], look(useOf(p, hit), '3つの材料に印をつけたところ')), note: `正しい言い方は「${COND[hit.cond!]}」` });
  else if (fx.sort === 'order') {
    const [a, c] = pr.map(names);
    blocks.push({ fig: F.joined(pr[0], pr[1], look([], '2つの三角形を重ねたところ')), note: `${a.map((t, i) => `$${t}$ と $${c[i]}$`).join('、')} が重なる` });
  } else if (fx.sort === 'lack')
    blocks.push({ play: [F.scene(look([{ f: hit.f, role: 'found', hot: true }], 'かくれた材料に印をつけたところ', true)), F.apart(pr[0], pr[1], look([{ f: hit.f, role: 'found', hot: true }], 'かくれた材料に印をつけたところ'))], note: '取り出すと、どちらの三角形にも入っていることが分かる' });
  else if (fx.sort === 'look') blocks.push({ fig: F.scene(look([{ f: hit.f, role: 'found', hot: true }], '印をつけたところ')), note: fx.good });
  else blocks.push({ fig: F.scene(look([...hit.from.filter((f) => f.k === 'par').map((f): Mark => ({ f, role: 'given' })), { f: hit.f, role: 'found', hot: true }], '印をつけたところ')), note: fx.good });
  return { title: w.title, rule: w.rule, blocks, warn: w.warn };
}
