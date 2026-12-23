/* 証明：三角形と比の定理・中点連結定理・角の二等分線の定理と、中点連結定理を使う証明。
 *
 * 1行ずつ「どの三角形で・何を根拠に・何が言えるか」を図で光らせながら書き、さいごに答案の形にまとめる。 */
import { add, dist, lerpP, mid, mul, sub, unit, type P2 } from '../../figure/geom.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, say, type Line } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { opt, type Job, type Part } from './base.ts';
import { Desk, Pic, ghost, place, triOf, type Fill, type Look } from './fig.ts';
import { quadPic, whyMid } from './mid.ts';
import { bisPic } from './bis.ts';

export const G_PF = '証明';
type W = 'tri' | 'mid' | 'para' | 'rhom' | 'rect' | 'iso' | 'bis';
interface St {
  label: string;
  goal: string;
  desc: string;
  lines: Line[];
  look: Look;
  /** この手から先、図に残すもの */
  set?: (d: Desk) => void;
  q: [string, string, [string, string][]];
  why?: Why;
  /** 三角形の写しを動かす（もとの三角形 → 重なる三角形） */
  move?: [string, string];
}
interface Pf {
  name: string;
  text: string;
  ask: string;
  start: string;
  first: string;
  given: string;
  desk: () => Desk;
  st: (d: Desk) => St[];
  /** 答案の文 */
  full: string[];
  answer: string;
  check: string;
}
const EQA = [
  { a: 'BAD', n: 1, pen: 'c' as const },
  { a: 'CAD', n: 1, pen: 'c' as const },
];
const quadDesk = (ac: number, bd: number, perp: boolean): Desk => {
  const d = new Desk(quadPic(ac, bd, perp));
  d.tick = [['AE', 1], ['EB', 1], ['BF', 2], ['FC', 2], ['CG', 3], ['GD', 3], ['DH', 4], ['HA', 4]];
  return d;
};
const F1: Fill[] = [
  { id: 'q1', t: 'BAC', pen: 'a', f: 0.18 },
  { id: 'q2', t: 'DAC', pen: 'b', f: 0.18 },
];
/** 四角形の中点の証明の、はじめの3手（EFGH が平行四辺形になるまで） */
const quadSt = (d: Desk): St[] => [
  {
    label: '補助線をひく',
    goal: '中点連結定理が使える三角形をつくる',
    desc: '対角線 $AC$ をひくと、中点を2つずつもつ三角形が2つできる',
    lines: [say('対角線 $AC$ をひく')],
    set: (x) => (x.aux = ['AC']),
    look: { fill: F1 },
    q: ['はじめに、どんな補助線をひく？', '対角線 $AC$', [['線分 $EG$', '$E$ と $G$ を結んでも、中点を2つもつ三角形はできないよ'], ['辺 $AB$ の延長', '4つの中点を、三角形の辺の上にのせたいね']]],
    why: why('なぜ、対角線をひくの？', '中点連結定理は**三角形**のきまり。四角形のままでは使えないので、対角線で三角形に分ける。', [{ play: [d.pic.scene({ tick: d.tick }), d.pic.scene({ tick: d.tick, aux: ['AC'], fill: F1 })], note: '青の三角形に $E$、$F$、だいだいの三角形に $H$、$G$' }]),
  },
  {
    label: '△BAC で使う',
    goal: 'EF について、平行と長さを言う',
    desc: '$E$、$F$ は、$BA$、$BC$ の中点',
    lines: [say('$△BAC$ で、中点連結定理により'), ctr('#a{EF}//AC、#a{EF}=[1/2]AC …①')],
    look: { fill: [F1[0]], hi: [{ s: 'EF', pen: 'a', hot: true }, { s: 'AC', pen: 'c' }] },
    q: ['中点連結定理から、言えることは？', '$EF//AC$ と $EF=[1/2]AC$', [['$EF//AC$ だけ', '長さについても、言えることがあるよ'], ['$EF=[1/2]AC$ だけ', '向きについても、言えることがあるよ']]],
    why: whyMid('BAC', 'E', 'F'),
  },
  {
    label: '△DAC で使う',
    goal: 'HG についても、同じことを言う',
    desc: '$H$、$G$ は、$DA$、$DC$ の中点。相手の辺は、同じ $AC$',
    lines: [say('$△DAC$ で、同じように'), ctr('#b{HG}//AC、#b{HG}=[1/2]AC …②')],
    look: { fill: F1, hi: [{ s: 'EF', pen: 'a' }, { s: 'HG', pen: 'b', hot: true }, { s: 'AC', pen: 'c' }] },
    q: ['$HG$ と平行で、長さが2倍の線分は？', '$AC$', [['$BD$', '$H$ と $G$ は、$DA$ と $DC$ の中点。$△DAC$ の残りの辺は？'], ['$EF$', '$EF$ は、$HG$ の2倍の長さかな？']]],
  },
  {
    label: '①と②をまとめる',
    goal: 'EF と HG の関係から、四角形の形を決める',
    desc: 'どちらも $AC$ に平行で、どちらも $AC$ の半分',
    lines: [say('①、②より'), ctr('EF//HG、EF=HG …③'), say('1組の向かい合う辺が平行で、長さが等しいので、四角形 $EFGH$ は平行四辺形')],
    look: { fill: [{ id: 'pg', t: 'EFGH', pen: 'c', f: 0.22 }], hi: [{ s: 'EF', pen: 'a' }, { s: 'HG', pen: 'b' }] },
    q: ['平行四辺形だと言うための、根拠は？', '1組の向かい合う辺が平行で、長さが等しい', [['1組の向かい合う辺が平行', 'それだけなら、台形かもしれないよ'], ['1組の向かい合う辺が等しい', '長さだけでは、向きが決まらないよ']]],
    why: why('平行か長さの、片方だけではだめ？', '平行だけなら**台形**のことがある。長さだけでも、向きがちがうことがある。**両方**そろうと、平行四辺形になる。', [{ fig: d.pic.scene({ aux: ['AC'], hi: [{ s: 'EF', pen: 'a' }, { s: 'HG', pen: 'b' }], par: [['EF', 1], ['HG', 1]] }), note: '中点連結定理からは、平行と長さが、いつも両方出てくる' }], '答案で、片方を書きわすれるまちがいが、とても多いよ。'),
  },
];
const EH: St = {
  label: '△ABD で使う',
  goal: 'となりの辺 EH を、対角線 BD で表す',
  desc: '$E$、$H$ は、$AB$、$AD$ の中点',
  lines: [say('$△ABD$ で、中点連結定理により'), ctr('#d{EH}//BD、#d{EH}=[1/2]BD …④')],
  set: (x) => (x.aux = ['AC', 'BD']),
  look: { fill: [{ id: 'q1', t: 'ABD', pen: 'd', f: 0.16 }], hi: [{ s: 'EH', pen: 'd', hot: true }, { s: 'BD', pen: 'c' }] },
  q: ['となり合う辺 $EH$ は、どの線分の半分？', '$BD$', [['$AC$', '$E$ と $H$ は、頂点 $A$ から出る2辺の中点。残りの辺は？'], ['$BC$', '$E$ と $H$ が中点になる三角形をさがそう']]],
  why: why('なぜ、もう1本の対角線を使うの？', '$EF$ は $AC$ とつながっている。$EH$ は、$A$ から出る2辺の中点を結ぶので、**$BD$ とつながる**。', [{ lines: [ctr('EF"は"AC、EH"は"BD')], note: '2本の対角線の関係が、となり合う2辺の関係になる' }]),
};
const FULLQ = ['対角線 $AC$ をひく。', '$△BAC$ で、$E$、$F$ は辺 $BA$、$BC$ の中点だから、中点連結定理により $EF//AC$、$EF=[1/2]AC$ …①', '$△DAC$ で、同じように $HG//AC$、$HG=[1/2]AC$ …②', '①、②より $EF//HG$、$EF=HG$', '1組の向かい合う辺が平行でその長さが等しいので、四角形 $EFGH$ は平行四辺形である。'];

const PFS: Record<W, Pf> = {
  tri: {
    name: '三角形と比の定理',
    text: '証明：DE//BC なら AD:DB=AE:EC',
    ask: '$△ABC$ の辺 $AB$、$AC$ 上に、それぞれ点 $D$、$E$ があり、$DE//BC$ である。\nこのとき、$AD:DB=AE:EC$ となることを証明しよう。',
    start: '下の部分にも、相似な三角形をつくる',
    first: '$AD:DB$ を辺にもつ、2つの三角形がほしい',
    given: '$DE//BC$',
    desk() {
      const t = place(triOf(9, 9.6, 11), { x0: 56, y0: 28, x1: 287, y1: 194 });
      const D = lerpP(t.A, t.B, 0.6),
        E = lerpP(t.A, t.C, 0.6);
      const d = new Desk(new Pic({ P: { ...t, D, E, F: add(t.C, sub(D, E)) }, h: 218, edges: ['AB', 'AC', 'BC', 'DE'], later: 'F', auxs: ['DF'], alt: '三角形 ABC で、DE と BC が平行な図' }));
      d.par = [['DE', 1], ['BC', 1]];
      return d;
    },
    st: () => [
      {
        label: '補助線をひく',
        goal: 'DB をふくむ三角形をつくる',
        desc: 'この線で、$△ADE$ と同じ形の $△DBF$ ができる',
        lines: [say('$D$ を通り $AC$ に平行な線をひき、$BC$ との交点を $F$ とする')],
        set: (d) => {
          d.aux = ['DF'];
          d.pts = 'F';
        },
        look: {},
        q: ['$DB$ を辺にもつ三角形をつくるには？', '$D$ から $AC$ に平行な線をひく', [['$D$ から $BC$ に垂線をひく', '$△ADE$ と相似な三角形がほしい。角が等しくなる線は？'], ['$D$ と $C$ を結ぶ', '$△DBC$ は、$△ADE$ と同じ形かな？']]],
        why: why('なぜ、平行線をひくの？', '$EC$ は、どの三角形の辺でもない。平行線をひくと、**$DB$ をふくむ三角形**ができて、$EC$ を $DF$ に置きかえられる。', [{ lines: [ctr('EC=DF')], note: '四角形 DFCE が平行四辺形になるから' }]),
      },
      {
        label: '相似な三角形を言う',
        goal: '△ADE と △DBF が相似だと言う',
        desc: '平行線の同位角が、2組とも等しい',
        lines: [ctr('∠DAE=∠BDF、∠ADE=∠DBF'), say('2組の角がそれぞれ等しいので'), ctr('#a{△ADE}∽#b{△DBF}')],
        look: { fill: [{ id: 'a', t: 'ADE', pen: 'a', f: 0.26 }, { id: 'b', t: 'DBF', pen: 'b', f: 0.26 }], angs: [{ a: 'DAE', pen: 'c' }, { a: 'BDF', pen: 'c' }, { a: 'ADE', n: 2, pen: 'd' }, { a: 'DBF', n: 2, pen: 'd' }] },
        q: ['$∠DAE$ と等しい角は？', '$∠BDF$', [['$∠DBF$', '$AC//DF$ の同位角をさがそう'], ['$∠DFC$', '$AB$ と交わる所にできる、同位角を見よう']]],
        move: ['ADE', 'DBF'],
        why: why('どの線の、同位角なの？', '$∠DAE$ と $∠BDF$ は **$AC//DF$**、$∠ADE$ と $∠DBF$ は **$DE//BC$** の同位角。', [{ lines: [ctr('AC//DF → ∠DAE=∠BDF'), ctr('DE//BC → ∠ADE=∠DBF')], note: '2組の平行線を、1回ずつ使う' }]),
      },
      {
        label: '比の式を書く',
        goal: '相似から、対応する辺の比を書く',
        desc: '$A$ と $D$、$D$ と $B$、$E$ と $F$ が対応する',
        lines: [ctr('#a{AD}:#b{DB}=#a{AE}:#b{DF} …①')],
        look: { fill: [{ id: 'a', t: 'ADE', pen: 'a', f: 0.14 }, { id: 'b', t: 'DBF', pen: 'b', f: 0.14 }], hi: [{ s: 'AD', pen: 'a' }, { s: 'DB', pen: 'b' }, { s: 'AE', pen: 'a' }, { s: 'DF', pen: 'b' }] },
        q: ['$AE$ に対応する辺は？', '$DF$', [['$BF$', '$△ADE$ と $△DBF$ の名前を、順にくらべよう'], ['$EC$', '$EC$ は、三角形の辺ではないよ']]],
      },
      {
        label: 'DF を EC におきかえる',
        goal: 'DF と EC が等しいことを言う',
        desc: '2組の向かい合う辺が平行なので、四角形 $DFCE$ は平行四辺形',
        lines: [say('四角形 $DFCE$ は平行四辺形だから'), ctr('DF=EC …②')],
        look: { fill: [{ id: 'c', t: 'DFCE', pen: 'c', f: 0.22 }], hi: [{ s: 'DF', pen: 'b' }, { s: 'EC', pen: 'b' }] },
        q: ['$DF=EC$ と言えるのは、なぜ？', '平行四辺形の向かい合う辺だから', [['中点を結んだ線分だから', '$D$ は、中点とはかぎらないよ'], ['二等辺三角形の2辺だから', '$DF$ と $EC$ は、どんな四角形の辺かな？']]],
      },
      {
        label: '結論を言う',
        goal: '①と②から、証明したい式を出す',
        desc: '①の $DF$ を、$EC$ に置きかえる',
        lines: [say('①、②より'), ctr('#a{AD}:#b{DB}=#a{AE}:#b{EC}')],
        look: { hi: [{ s: 'AD', pen: 'a' }, { s: 'DB', pen: 'b' }, { s: 'AE', pen: 'a' }, { s: 'EC', pen: 'b' }] },
        q: ['①の、どこを置きかえる？', '$DF$ を $EC$ に', [['$AE$ を $EC$ に', '等しいと分かったのは、どれとどれ？'], ['$DB$ を $DF$ に', '②で等しいと言えたのは、$DF$ と何かな？']]],
      },
    ],
    full: ['$D$ を通り $AC$ に平行な線をひき、$BC$ との交点を $F$ とする。', '$△ADE$ と $△DBF$ で、$AC//DF$ の同位角だから $∠DAE=∠BDF$', '$DE//BC$ の同位角だから $∠ADE=∠DBF$', '2組の角がそれぞれ等しいので $△ADE∽△DBF$。よって $AD:DB=AE:DF$ …①', '四角形 $DFCE$ は平行四辺形だから $DF=EC$ …②', '①、②より $AD:DB=AE:EC$'],
    answer: '$AD:DB=AE:EC$',
    check: '使ったのは、平行線の同位角・相似条件・平行四辺形の性質だけ。$AD$ と $DB$ がどんな長さでも成り立つ！',
  },
  mid: {
    name: '中点連結定理',
    text: '証明：中点連結定理',
    ask: '$△ABC$ の辺 $AB$、$AC$ の中点を、それぞれ $M$、$N$ とする。\nこのとき、$MN//BC$、$MN=[1/2]BC$ となることを証明しよう。',
    start: '相似な三角形を見つけて、平行と長さを言う',
    first: '小さい $△AMN$ と、大きい $△ABC$ をくらべる',
    given: '$AM=MB$、$AN=NC$',
    desk() {
      const t = place(triOf(9, 10, 11), { x0: 56, y0: 28, x1: 287, y1: 194 });
      const d = new Desk(new Pic({ P: { ...t, M: mid(t.A, t.B), N: mid(t.A, t.C) }, h: 218, edges: ['AB', 'AC', 'BC', 'MN'], alt: '三角形 ABC の2辺の中点 M、N を結んだ図' }));
      d.tick = [['AM', 1], ['MB', 1], ['AN', 2], ['NC', 2]];
      return d;
    },
    st: () => {
      const F: Fill[] = [
        { id: 'b', t: 'ABC', pen: 'b', f: 0.13 },
        { id: 'a', t: 'AMN', pen: 'a', f: 0.26 },
      ];
      return [
        {
          label: '2辺の比を言う',
          goal: '中点であることを、比で表す',
          desc: '中点だから、$AB$ は $AM$ の2倍、$AC$ は $AN$ の2倍',
          lines: [ctr('#a{AM}:#b{AB}=1:2、#a{AN}:#b{AC}=1:2 …①')],
          look: { fill: F },
          q: ['$M$ が $AB$ の中点なら、$AM:AB$ は？', '$1:2$', [['$1:1$', 'それは $AM:MB$。$AB$ は全体だよ'], ['$2:1$', '$AM$ と $AB$ は、どちらが長いかな？']]],
          why: why('なぜ、$AM:MB$ ではないの？', '小さい三角形と大きい三角形の、**対応する辺**をくらべるから。$AM$ に対応するのは $AB$。', [{ lines: [ctr('△#a{AM}N"と"△#b{AB}C')], note: '$MB$ は、どちらの三角形の辺でもない' }]),
        },
        {
          label: '相似を言う',
          goal: '△AMN と △ABC が相似だと言う',
          desc: '2組の辺の比と、その間の角が等しい',
          lines: [ctr('∠A"は共通" …②'), say('①、②より、2組の辺の比とその間の角がそれぞれ等しいので'), ctr('#a{△AMN}∽#b{△ABC}')],
          look: { fill: F, angs: [{ a: 'BAC', pen: 'c' }] },
          q: ['使う相似条件は？', '2組の辺の比とその間の角', [['3組の辺の比', '$MN$ と $BC$ の比は、まだ分かっていないよ'], ['2組の角', '等しいと分かっている角は、まだ1つだけだよ']]],
          move: ['AMN', 'ABC'],
          why: why('$∠A$ を使えるのは、なぜ？', '$∠A$ は、**小さい三角形にも大きい三角形にも入っている角**。2組の辺 $AM$、$AN$ の間にある。', [{ lines: [ctr('∠MAN=∠BAC')], note: '重なっている角は「共通」と書く' }]),
        },
        {
          label: '平行を言う',
          goal: '相似から、等しい角を取り出す',
          desc: '対応する角が等しい。同位角が等しいので、平行',
          lines: [ctr('∠AMN=∠ABC'), say('同位角が等しいので'), ctr('MN//BC')],
          look: { angs: [{ a: 'AMN', pen: 'c' }, { a: 'ABC', pen: 'c' }], hi: [{ s: 'MN', pen: 'a' }, { s: 'BC', pen: 'b' }] },
          q: ['平行だと言うための、根拠は？', '同位角が等しい', [['対頂角が等しい', '$∠AMN$ と $∠ABC$ の、位置の関係を見よう'], ['長さが半分', '長さが分かっても、向きは決まらないよ']]],
        },
        {
          label: '長さを言う',
          goal: '相似比から、MN の長さを言う',
          desc: '相似比が $1:2$ だから、$MN$ は $BC$ の半分',
          lines: [ctr('#a{MN}:#b{BC}=1:2'), ctr('MN=[1/2]BC')],
          set: (d) => (d.par = [['MN', 1], ['BC', 1]]),
          look: { hi: [{ s: 'MN', pen: 'a', hot: true }, { s: 'BC', pen: 'b' }] },
          q: ['$MN:BC$ は？', '$1:2$', [['$1:1$', '相似比は、$AM:AB$ と同じだよ'], ['$1:4$', '辺の比は、相似比そのもの。面積の比ではないよ']]],
        },
      ];
    },
    full: ['$△AMN$ と $△ABC$ で、$M$、$N$ は $AB$、$AC$ の中点だから $AM:AB=1:2$、$AN:AC=1:2$ …①', '$∠A$ は共通 …②', '①、②より、2組の辺の比とその間の角がそれぞれ等しいので $△AMN∽△ABC$', 'よって $∠AMN=∠ABC$。同位角が等しいので $MN//BC$', '相似比は $1:2$ だから $MN=[1/2]BC$'],
    answer: '$MN//BC$、$MN=[1/2]BC$',
    check: '平行は「角」から、長さは「相似比」から。どちらも、1つの相似から言えた！',
  },
  para: {
    name: '中点の四角形',
    text: '証明：4辺の中点を結ぶと平行四辺形',
    ask: '四角形 $ABCD$ の辺 $AB$、$BC$、$CD$、$DA$ の中点を、それぞれ $E$、$F$、$G$、$H$ とする。\nこのとき、四角形 $EFGH$ は平行四辺形であることを証明しよう。',
    start: '対角線をひいて、中点連結定理を使う',
    first: '中点が4つある。三角形をつくれば、定理が使える',
    given: '$E$、$F$、$G$、$H$ は、それぞれ辺の中点',
    desk: () => quadDesk(10, 8.4, false),
    st: quadSt,
    full: FULLQ,
    answer: '四角形 $EFGH$ は平行四辺形',
    check: '四角形 $ABCD$ の形は、どこにも使っていない。だから、どんな四角形でも成り立つ！',
  },
  rhom: {
    name: '対角線が等しいとき',
    text: '証明：AC=BD なら中点の四角形はひし形',
    ask: '四角形 $ABCD$ の辺 $AB$、$BC$、$CD$、$DA$ の中点を、それぞれ $E$、$F$、$G$、$H$ とする。\n$AC=BD$ のとき、四角形 $EFGH$ はひし形であることを証明しよう。',
    start: 'まず平行四辺形、それから辺の長さを言う',
    first: '$AC=BD$ を、どこで使うかを考えながら進める',
    given: '$E$〜$H$ は中点、$AC=BD$',
    desk: () => quadDesk(10, 10, false),
    st: (d) => [
      ...quadSt(d),
      EH,
      {
        label: 'となり合う辺をくらべる',
        goal: 'AC＝BD を使って、EF と EH をくらべる',
        desc: '①と④で、$AC=BD$ だから、その半分どうしも等しい',
        lines: [say('$AC=BD$ と①、④より'), ctr('#a{EF}=#d{EH}'), say('となり合う辺が等しい平行四辺形なので、ひし形')],
        look: { fill: [{ id: 'pg', t: 'EFGH', pen: 'c', f: 0.24 }], hi: [{ s: 'EF', pen: 'a', hot: true }, { s: 'EH', pen: 'd', hot: true }] },
        q: ['平行四辺形が、ひし形になる条件は？', 'となり合う辺が等しい', [['向かい合う辺が等しい', 'それは、どんな平行四辺形でも成り立つよ'], ['1つの角が直角', 'それは、長方形になる条件だよ']]],
      },
    ],
    full: [...FULLQ, '$△ABD$ で、同じように $EH=[1/2]BD$ …③', '仮定より $AC=BD$ だから、①、③より $EF=EH$', 'となり合う辺が等しい平行四辺形だから、四角形 $EFGH$ はひし形である。'],
    answer: '四角形 $EFGH$ はひし形',
    check: '4つの辺は、どれも「等しい対角線の半分」。だから、4辺とも等しい！',
  },
  rect: {
    name: '対角線が垂直のとき',
    text: '証明：AC⊥BD なら中点の四角形は長方形',
    ask: '四角形 $ABCD$ の辺 $AB$、$BC$、$CD$、$DA$ の中点を、それぞれ $E$、$F$、$G$、$H$ とする。\n$AC⊥BD$ のとき、四角形 $EFGH$ は長方形であることを証明しよう。',
    start: 'まず平行四辺形、それから角の大きさを言う',
    first: '$AC⊥BD$ を、どこで使うかを考えながら進める',
    given: '$E$〜$H$ は中点、$AC⊥BD$',
    desk: () => quadDesk(10, 8, true),
    st: (d) => [
      ...quadSt(d),
      EH,
      {
        label: 'となり合う辺の向き',
        goal: 'AC⊥BD を使って、角の大きさを言う',
        desc: '$EF$ は $AC$ と、$EH$ は $BD$ と同じ向き。だから、2つの辺も垂直',
        lines: [say('$EF//AC$、$EH//BD$、$AC⊥BD$ より'), ctr('#a{EF}⊥#d{EH}'), say('1つの角が直角の平行四辺形なので、長方形')],
        look: { fill: [{ id: 'pg', t: 'EFGH', pen: 'c', f: 0.24 }], hi: [{ s: 'EF', pen: 'a' }, { s: 'EH', pen: 'd' }], angs: [{ a: 'FEH', right: true, pen: 'e' }] },
        q: ['平行四辺形が、長方形になる条件は？', '1つの角が直角', [['となり合う辺が等しい', 'それは、ひし形になる条件だよ'], ['向かい合う角が等しい', 'それは、どんな平行四辺形でも成り立つよ']]],
      },
    ],
    full: [...FULLQ, '$△ABD$ で、同じように $EH//BD$', '仮定より $AC⊥BD$ で、$EF//AC$、$EH//BD$ だから $EF⊥EH$', '1つの角が直角の平行四辺形だから、四角形 $EFGH$ は長方形である。'],
    answer: '四角形 $EFGH$ は長方形',
    check: '長方形には「長さ」ではなく「向き」を使った。対角線の長さは、ちがっていてもよい！',
  },
  iso: {
    name: '二等辺三角形になる',
    text: '証明：AD=BC の四角形と3つの中点',
    ask: '$AD=BC$ の四角形 $ABCD$ で、辺 $AB$、$CD$、対角線 $BD$ の中点を、それぞれ $M$、$N$、$P$ とする。\nこのとき、$△PMN$ は二等辺三角形であることを証明しよう。',
    start: '対角線の両がわで、中点連結定理を使う',
    first: '$PM$ と $PN$ が等しいことを言えばよい',
    given: '$AD=BC$、$M$、$N$、$P$ は中点',
    desk() {
      const s = place({ A: [0.4, 1.75] as P2, B: [0, 0] as P2, C: [1.62, -0.18] as P2, D: [1.93, 1.18] as P2 }, { x0: 44, y0: 28, x1: 299, y1: 200 }, 0.01);
      const d = new Desk(new Pic({ P: { ...s, M: mid(s.A, s.B), N: mid(s.C, s.D), P: mid(s.B, s.D) }, h: 224, edges: ['AB', 'BC', 'CD', 'DA', 'BD', 'PM', 'PN', 'MN'], alt: 'AD と BC の長さが等しい四角形 ABCD で、中点 M、N、P を結んだ三角形の図' }));
      d.tick = [['AD', 1], ['BC', 1]];
      return d;
    },
    st: () => [
      {
        label: '△ABD で使う',
        goal: 'PM の長さを、AD で表す',
        desc: '$M$、$P$ は、$BA$、$BD$ の中点',
        lines: [say('$△ABD$ で、中点連結定理により'), ctr('#a{PM}=[1/2]AD …①')],
        look: { fill: [{ id: 'a', t: 'ABD', pen: 'a', f: 0.18 }], hi: [{ s: 'PM', pen: 'a', hot: true }] },
        q: ['$PM$ は、どの辺の半分？', '$AD$', [['$BC$', '$M$ と $P$ が中点になっている三角形は、どれかな？'], ['$CD$', '$M$ は $AB$、$P$ は $BD$ の中点。残りの辺は？']]],
        why: whyMid('BAD', 'M', 'P'),
      },
      {
        label: '△BCD で使う',
        goal: 'PN の長さを、BC で表す',
        desc: '$P$、$N$ は、$DB$、$DC$ の中点',
        lines: [say('$△BCD$ で、同じように'), ctr('#b{PN}=[1/2]BC …②')],
        look: { fill: [{ id: 'a', t: 'ABD', pen: 'a', f: 0.12 }, { id: 'b', t: 'BCD', pen: 'b', f: 0.2 }], hi: [{ s: 'PM', pen: 'a' }, { s: 'PN', pen: 'b', hot: true }] },
        q: ['$PN$ は、どの辺の半分？', '$BC$', [['$AD$', '$P$ と $N$ が中点になっている三角形は、どれかな？'], ['$AB$', '$P$ は $DB$、$N$ は $DC$ の中点。残りの辺は？']]],
        why: why('$P$ を、2回使っていいの？', '$P$ は対角線 $BD$ の中点。$BD$ は**両がわの三角形がいっしょにもつ辺**なので、どちらでも中点になる。', [{ lines: [ctr('△ABD"と"△BCD')], note: '対角線の中点が、2つの三角形をつないでいる' }]),
      },
      {
        label: '仮定を使う',
        goal: 'AD＝BC から、PM と PN をくらべる',
        desc: '等しいものの半分どうしは、等しい',
        lines: [say('仮定より $AD=BC$ だから、①、②より'), ctr('#a{PM}=#b{PN}')],
        set: (d) => (d.tick = [...d.tick, ['PM', 2], ['PN', 2]]),
        look: { fill: [{ id: 'p', t: 'PMN', pen: 'c', f: 0.24 }], hi: [{ s: 'PM', pen: 'a' }, { s: 'PN', pen: 'b' }] },
        q: ['ここで使う仮定は？', '$AD=BC$', [['$AB=CD$', '①と②の右がわに出てくる辺を見よう'], ['$AD//BC$', '平行かどうかは、書いていないよ']]],
      },
      {
        label: '結論を言う',
        goal: '二等辺三角形の定義にもどる',
        desc: '2つの辺が等しい三角形が、二等辺三角形',
        lines: [say('2つの辺が等しいので、$△PMN$ は二等辺三角形')],
        look: { fill: [{ id: 'p', t: 'PMN', pen: 'c', f: 0.3 }], angs: [{ a: 'PMN', pen: 'e' }, { a: 'PNM', pen: 'e' }] },
        q: ['$△PMN$ で、等しい角はどれとどれ？', '$∠PMN$ と $∠PNM$', [['$∠MPN$ と $∠PMN$', '等しい2辺 $PM$、$PN$ の、向かい合う角を見よう'], ['3つとも等しい', '$MN$ の長さは、分かっていないよ']]],
      },
    ],
    full: ['$△ABD$ で、$M$、$P$ は辺 $BA$、$BD$ の中点だから、中点連結定理により $PM=[1/2]AD$ …①', '$△BCD$ で、$P$、$N$ は辺 $DB$、$DC$ の中点だから、同じように $PN=[1/2]BC$ …②', '仮定より $AD=BC$ だから、①、②より $PM=PN$', '2つの辺が等しいので、$△PMN$ は二等辺三角形である。'],
    answer: '$△PMN$ は二等辺三角形',
    check: '等しい2辺 $AD$、$BC$ の、それぞれ半分が $PM$ と $PN$。だから、いつも等しい！',
  },
  bis: {
    name: '二等分線と比',
    text: '証明：角の二等分線と比 AB:AC=BD:DC',
    ask: '$△ABC$ で、$∠A$ の二等分線と辺 $BC$ の交点を $D$ とする。\nこのとき、$AB:AC=BD:DC$ となることを証明しよう。',
    start: '平行線をひいて、AC と等しい長さを移す',
    first: '$AB$ と $AC$ が、1つの直線の上にならんでいればよいのに…',
    given: '$∠BAD=∠CAD$',
    desk() {
      const p = bisPic(8, 6, 7.6),
        { A, B, C, D } = p.P;
      const P = place({ A, B, C, D, E: add(A, mul(unit(sub(A, B)), dist(A, C))) }, { x0: 40, y0: 28, x1: 303, y1: 220 }, 0.01);
      const d = new Desk(new Pic({ P, h: 244, edges: ['AB', 'AC', 'BC', 'AD'], later: 'E', auxs: ['AE', 'CE'], alt: '三角形 ABC で、角 A の二等分線と辺 BC の交点を D とした図' }));
      d.angs = EQA;
      return d;
    },
    st: () => {
      const iso: Fill = { id: 'c', t: 'ACE', pen: 'c', f: 0.22 };
      const two = [...EQA, { a: 'AEC', pen: 'c' as const }, { a: 'ACE', pen: 'c' as const }];
      return [
        {
          label: '補助線をひく',
          goal: 'ピラミッド形ができるように、平行線をひく',
          desc: 'この線で、頂点が $B$ のピラミッド形 $△BCE$ ができる',
          lines: [say('$C$ を通り $DA$ に平行な線をひき、$BA$ の延長との交点を $E$ とする')],
          set: (d) => {
            d.aux = ['AE', 'CE'];
            d.pts = 'E';
            d.par = [['AD', 1], ['CE', 1]];
          },
          look: {},
          q: ['$AB$ と $AC$ を、比の式に入れるには？', '$C$ から $DA$ に平行な線をひく', [['$A$ から $BC$ に垂線をひく', '比を使うには、平行線がつくるピラミッド形がほしいね'], ['$D$ と $AB$ の中点を結ぶ', '中点は、この問題には出てこないよ']]],
          why: why('なぜ、この線を思いつくの？', '「比」がほしいときは、**平行線をひいてピラミッド形をつくる**。$DA$ に平行にすると、二等分した角もいっしょに使える。', [{ lines: [ctr('BA:AE=BD:DC')], note: '$AE$ が $AC$ と等しければ、証明が終わる' }]),
        },
        {
          label: '等しい角を集める',
          goal: '平行線の角を使って、角を移す',
          desc: '同位角と錯角。もとの2つの角は、二等分線だから等しい',
          lines: [ctr('∠BAD=∠AEC"（同位角）" …①'), ctr('∠CAD=∠ACE"（錯角）" …②'), ctr('∠BAD=∠CAD"（仮定）" …③')],
          look: { angs: two },
          q: ['$∠CAD$ と等しい角は？', '$∠ACE$', [['$∠ACB$', '$DA//CE$ の錯角をさがそう'], ['$∠CAE$', '$AD$ と $CE$ が平行なことを使おう']]],
          why: why('同位角と錯角は、どう見分けるの？', '$DA$ と $CE$ に交わる線を見る。**$BE$ で見ると同位角**、**$AC$ で見ると錯角**。', [{ lines: [ctr('BE"で見る"∠BAD"と"∠AEC'), ctr('AC"で見る"∠CAD"と"∠ACE')], note: '緑の印が、みんな等しくなる' }]),
        },
        {
          label: '二等辺三角形を言う',
          goal: 'AE と AC が等しいことを言う',
          desc: '2つの角が等しい三角形は、二等辺三角形',
          lines: [say('①、②、③より'), ctr('∠AEC=∠ACE'), say('2つの角が等しいので'), ctr('AE=AC …④')],
          look: { fill: [iso], angs: two, hi: [{ s: 'AE', pen: 'b' }, { s: 'AC', pen: 'b' }] },
          q: ['$△ACE$ は、どんな三角形？', '$AE=AC$ の二等辺三角形', [['$AE=CE$ の二等辺三角形', '等しい2つの角に、向かい合う辺をさがそう'], ['正三角形', '3つの角がみな等しいとは、かぎらないよ']]],
        },
        {
          label: 'ピラミッド形の比',
          goal: '△BCE で、三角形と比の定理を使う',
          desc: '頂点が $B$ のピラミッド形。平行線が、$BE$ と $BC$ を同じ比に切り分ける',
          lines: [say('$△BCE$ で、$DA//CE$ だから'), ctr('#a{BA}:#b{AE}=#a{BD}:#b{DC} …⑤')],
          look: { fill: [{ id: 'b', t: 'BCE', pen: 'b', f: 0.12 }, { id: 'a', t: 'BDA', pen: 'a', f: 0.26 }], hi: [{ s: 'AB', pen: 'a' }, { s: 'AE', pen: 'b' }, { s: 'BD', pen: 'a' }, { s: 'DC', pen: 'b' }] },
          q: ['$DA//CE$ から分かる比は？', '$BA:AE=BD:DC$', [['$BA:AE=DC:BD$', '頂点 $B$ に近いほうから、順にならべよう'], ['$BA:AE=DA:CE$', '$DA$ と $CE$ は三角形の辺。くらべるなら $BA:BE$ だよ']]],
          move: ['BDA', 'BCE'],
        },
        {
          label: '結論を言う',
          goal: 'AE を AC におきかえる',
          desc: '④の $AE=AC$ を、⑤に使う',
          lines: [say('④、⑤より'), ctr('#a{AB}:#b{AC}=#a{BD}:#b{DC}')],
          look: { hi: [{ s: 'AB', pen: 'a' }, { s: 'AC', pen: 'b' }, { s: 'BD', pen: 'a' }, { s: 'DC', pen: 'b' }] },
          q: ['⑤の、どこを置きかえる？', '$AE$ を $AC$ に', [['$DC$ を $AC$ に', '④で等しいと言えたのは、どれとどれ？'], ['$BD$ を $BA$ に', '④で等しいと言えたのは、どれとどれ？']]],
        },
      ];
    },
    full: ['$C$ を通り $DA$ に平行な線をひき、$BA$ の延長との交点を $E$ とする。', '$DA//CE$ だから、$∠BAD=∠AEC$（同位角）、$∠CAD=∠ACE$（錯角）', '仮定より $∠BAD=∠CAD$ だから $∠AEC=∠ACE$', '2つの角が等しいので $AE=AC$ …①', '$△BCE$ で、$DA//CE$ だから $BA:AE=BD:DC$ …②', '①、②より $AB:AC=BD:DC$'],
    answer: '$AB:AC=BD:DC$',
    check: '$AC$ を $BA$ の延長の上に移して、ピラミッド形の比にした。$AB$ と $AC$ がどんな長さでも成り立つ！',
  },
};
const ORDER: W[] = ['tri', 'mid', 'para', 'rhom', 'rect', 'iso', 'bis'];
const readW = (v: Vals): W => rOpt(v, 0, ORDER);

const pf: Part = {
  kind: {
    k: 'pf',
    name: '証明',
    group: G_PF,
    sub: '定理と、中点を使う証明',
    form: 'つぎのことを証明する\n{a}',
    f: [],
    o: [opt('証明すること', ORDER.map((w) => [w, PFS[w].name]))],
    ex: ORDER.map((w) => vals('pf', [], [w])),
    preview: (v) => PFS[readW(v)].desk().look(),
  },
  read(v): Job {
    const p = PFS[readW(v)];
    return {
      text: p.text,
      ask: { text: p.ask },
      start: p.start,
      solve() {
        const b = steps(),
          d = p.desk();
        b.start(say(`仮定：${p.given}`), { label: '図をかく', goal: '分かっていることを、図に書く', desc: p.first, fig: d.look() });
        for (const s of p.st(d)) {
          s.set?.(d);
          const fig = d.look(s.look);
          b.add(s.lines, { label: s.label, goal: s.goal, desc: s.desc, quiz: choose(...s.q), fig, ...(s.why ? { why: s.why } : {}), ...(s.move ? ghost(fig, d.pic.pts(s.move[0]), d.pic.pts(s.move[1]), 'a') : {}) });
        }
        b.add(p.full.map((t) => say(t)), {
          label: '答案にまとめる',
          goal: 'ここまでの内容を、答案の形で書く',
          desc: '「どの三角形で」「何を根拠に」「何が言えるか」を、順に書く',
          why: why('答案では、何を書けばいいの？', '1行ごとに、**根拠**と**言えること**を組にして書く。あとで使う式には、番号をつける。', [{ lines: [say('$△□□□$ で、（根拠）だから、（言えること） …①')], note: '読む人が、図を見ながらたどれるように書く' }]),
          fig: d.look(),
        });
        return b.done({ answer: p.answer, check: p.check, doneGoal: '証明ができた！' });
      },
    };
  },
};
export const PF: Part[] = [pf];
