/* 証明の型（pf）：三平方の定理の証明（4枚の三角形・相似）と、定理の逆の証明。空らんをうめるように、1手ずつ組み立てる。 */
import type { P2 } from '../../figure/geom.ts';
import type { Scene } from '../../figure/scene.ts';
import { quiz, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { fourFig } from '../../kit/pythag.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import type { Job, Part1 } from './base.ts';
import { draw, type Geo, type Look } from './fig.ts';

const REL = '#a{a^2}+#c{b^2}=#b{c^2}';

/* ---- 4枚の直角三角形 ---- */
const four = (): Job => ({
  text: '三平方の定理の証明（4枚の直角三角形）',
  ask: { text: '直角をはさむ2辺が #a{$a$}、#c{$b$}、斜辺が #b{$c$} の直角三角形がある。同じ三角形を4枚ならべて、次の式が成り立つことを証明しよう。', lines: [ctr(REL)] },
  start: '4枚ならべた図の面積で、定理を証明する',
  pic: () => fourFig(0),
  solve() {
    const b = steps();
    b.start([], { label: '直角三角形', desc: '辺の長さを文字でおく。どんな直角三角形でも成り立つことを示すため', goal: '4枚ならべた図の面積で、定理を証明する', fig: fourFig(0) });
    b.add(say('外がわは、1辺が $#a{a}+#c{b}$ の正方形'), {
      label: '4枚をならべる',
      goal: '直角の角を四すみに置いて、正方形を作る',
      desc: '四すみは、どれも三角形の直角。辺は、どこも $a$ と $b$ がつながっている',
      quiz: chooseVal('外がわの正方形の1辺は、どれ？', '$a+b$', [['$c$', '$c$ は、中のななめの辺だよ'], ['$ab$', '2つの長さが、まっすぐつながっているよ。かけ算ではないね'], ['$2a$', '1つの辺に、$a$ と $b$ が1つずつあるよ']]),
      why: why('なぜ、辺がまっすぐつながるの？', '四すみには、三角形の直角がぴったり入る。1つの辺の上には、$a$ と $b$ が1つずつならぶ。', [{ play: [fourFig(0), fourFig(1)], note: '4枚とも、同じ三角形。向きだけがちがう' }]),
      fig: fourFig(1),
    });
    b.add([say('中の四角形は、4つの辺がどれも #b{$c$}。'), ctr('180°-90°=90°')], {
      label: '中も正方形だと示す',
      goal: '中にできた四角形が、正方形であることをたしかめる',
      desc: '三角形の直角でない2つの角の和は $90°$。だから、残りの角は $180°-90°=90°$',
      quiz: quiz('中の角が $90°$ になるのは、なぜ？', '三角形の直角でない2つの角の和が $90°$ だから', [['4つの辺が等しいから', '辺が4つ等しいだけでは、ひし形かもしれないよ'], ['中の角が、三角形の直角と重なっているから', '三角形の直角は、外の四すみにあるよ']]),
      why: why('辺が等しいだけでは、だめなの？', '4つの辺が等しい四角形は、ひし形。正方形と言うには、**角が $90°$** であることも必要。', [{ text: '中の角の両どなりには、三角形の、直角でない角が1つずつある。この2つは、もともと1つの三角形の角なので、和は $180°-90°=90°$。一直線は $180°$ だから、中の角は $180°-90°=90°$。' }]),
      fig: fourFig(1, { hot: true }),
      fresh: true,
    });
    b.add(ctr('(a+b)^2=4×[1/2]ab+#b{c^2}'), {
      label: '面積を2通りに表す',
      goal: '外の正方形の面積を、2つの見方で書く',
      desc: '左辺は、1辺が $a+b$ の正方形。右辺は、三角形4枚と、中の正方形の合計',
      quiz: chooseVal('面積を表す、正しい式は？', '$(a+b)^2=4×[1/2]ab+c^2$', [['$(a+b)^2=[1/2]ab+c^2$', '三角形は、何枚あるかな'], ['$(a+b)^2=4ab+c^2$', '三角形の面積は「底辺×高さ÷2」だよ'], ['$a^2+b^2=4×[1/2]ab+c^2$', '外の正方形の1辺は $a+b$。その2乗だよ']]),
      why: why('なぜ、2通りに表すの？', '同じ図形の面積は、どんな見方で求めても同じ。だから、2つの式を $=$ で結べる。', [{ fig: fourFig(1), note: '全体で見れば $(a+b)^2$。分けて見れば、三角形4枚＋中の正方形' }]),
      fresh: true,
    });
    b.group({
      label: '展開して整理する',
      goal: '式を整理して、定理の形にする',
      desc: '両辺に $2ab$ があるので、消える',
      quiz: chooseVal('左辺を展開すると、どうなる？', '$a^2+2ab+b^2$', [['$a^2+b^2$', '$2ab$ を落としていないかな。$(a+b)(a+b)$ と書いて、展開してみよう'], ['$a^2+ab+b^2$', '$a×b$ は、2回出てくるよ']]),
    });
    b.step(ctr('a^2+@m{2ab}+b^2=4×[1/2]ab+c^2'), { label: '左辺を展開する', desc: '$(a+b)^2=a^2+2ab+b^2$', why: why('$2ab$ は、どこにあるの？', '1辺 $a+b$ の正方形を分けると、$a^2$ と $b^2$ のほかに、たて $a$・よこ $b$ の長方形が**2つ**ある。', [{ fig: fourFig(2), note: 'むらさきの長方形2つが $2ab$。三角形4枚分と同じ' }], '$(a+b)^2$ を $a^2+b^2$ としないこと。') });
    b.step(ctr('a^2+2ab+b^2=2ab+c^2'), { label: '右辺を計算する', desc: '$4×[1/2]ab=2ab$' });
    b.step(ctr(REL), { label: '両辺から2abをひく', desc: '両辺に同じ $2ab$ があるので、ひいて消す。これで、証明できた', fig: fourFig(2, { hot: true }) });
    return b.done({ answer: `$${REL}$`, check: '4枚をならべかえた図でも、すきまは、$a^2$ と $b^2$ の正方形になる。外の大きさは同じなので、$c^2$ と等しい。', doneGoal: '三平方の定理が証明できた！' });
  },
});

/* ---- 相似 ---- */
const SG: Geo = { P: { A: [0, 0], B: [5, 0], C: [3.2, 2.4], D: [3.2, 0] }, segs: ['AB', 'BC', 'CA'], h: 200, names: 'ABC', box: { y0: 44 } };
const sfig = (o: Look): Scene =>
  draw(SG, { ...o, labs: { BC: { v: 'a', pen: 'a' }, CA: { v: 'b', pen: 'c' }, AB: { v: 'c', pen: 'b', dim: -26 }, ...o.labs }, angs: [{ a: 'ACB', right: true }, ...(o.angs ?? [])], alt: o.alt ?? '角 C が直角の三角形 ABC。C から斜辺 AB に垂線 CD をひいた図' });
const HD: Look = { help: ['CD'], names: 'ABCD', angs: [{ a: 'CDB', right: true }] };
const sim = (): Job => ({
  text: '三平方の定理の証明（相似を使う）',
  ask: { text: '$∠C=90°$ の直角三角形 $ABC$ で、$BC=#a{a}$、$CA=#c{b}$、$AB=#b{c}$ とする。頂点 $C$ から $AB$ に垂線 $CD$ をひき、相似を使って、次の式を証明しよう。', lines: [ctr(REL)] },
  start: '相似な三角形の比を使って、定理を証明する',
  pic: () => sfig({ alt: '角 C が直角の三角形 ABC' }),
  solve() {
    const b = steps();
    b.start([], { label: '問題の図', desc: '$∠C$ が直角の三角形。斜辺は #b{$AB$}', goal: '相似な三角形の比を使って、定理を証明する', fig: sfig({ alt: '角 C が直角の三角形 ABC' }) });
    b.add(say('頂点 $C$ から $AB$ に、垂線 $CD$ をひく'), { label: '垂線をひく', goal: '相似な三角形を作る', desc: '大きい直角三角形の中に、小さい直角三角形が2つできる', why: why('なぜ、垂線をひくの？', '直角がもう1つでき、もとの三角形と**2組の角が等しい** 三角形が2つできる。', [{ play: [sfig({ ...HD, fills: [{ p: 'BCD', pen: 'a', fill: 0.3 }] }), sfig({ ...HD, fills: [{ p: 'ACD', pen: 'c', fill: 0.3 }] })], note: 'どちらの小さい三角形も、大きい三角形と形が同じ' }]), fig: sfig(HD) });
    const part = (one: boolean): void => {
      const [s, t, v, w, pen] = one ? (['BD', 'CBD', 'B', 'a', 'a'] as const) : (['AD', 'ACD', 'A', 'b', 'c'] as const);
      const tr = one ? 'BCD' : 'ACD';
      const f = (labs: Look['labs'] = {}): Scene => sfig({ ...HD, fills: [{ p: tr, pen, fill: 0.3 }], angs: [...HD.angs!, { a: one ? 'CBD' : 'CAD', pen: 'd', n: one ? 1 : 2 }], labs });
      b.group({
        label: one ? '1組目の相似' : '2組目の相似',
        goal: `$${w}^2$ を、$c$ と $${s}$ で表す`,
        desc: `$△ABC∽△${t}$ なので、$${w}^2=c×${s}$`,
        quiz: one
          ? quiz('$△ABC$ と $△CBD$ が相似なのは、なぜ？', '直角と、共通な $∠B$ で、2組の角が等しいから', [['3組の辺が、それぞれ等しいから', 'それは合同条件。大きさはちがうよ'], ['$CD$ が共通な辺だから', '$CD$ は、$△ABC$ の辺ではないよ']])
          : chooseVal('$b^2$ を表す式は、どれ？', '$b^2=c×AD$', [['$b^2=c×BD$', '$A$ をふくむ三角形で考えよう'], ['$b^2=AD×BD$', '大きい三角形の斜辺 $c$ と、くらべているよ'], ['$b^2=c×CD$', '$b$ に対応する辺の組を、もう一度見よう']]),
      });
      b.step(ctr(`△ABC∽△${t}`), { label: '相似を見つける', desc: `直角と、共通な $∠${v}$。**2組の角がそれぞれ等しい**`, fig: f(), fresh: true, ...(one ? {} : { why: why('こちらも、同じように言えるの？', '$∠A$ が共通で、直角もある。だから、もう1つの小さい三角形も、大きい三角形と相似。', [{ fig: f(), note: '共通な角は $∠A$。斜辺は、大きいほうが $c$、小さいほうが $b$' }]) }) });
      b.step(ctr(one ? 'AB:CB=BC:BD' : 'AB:AC=AC:AD'), { label: '対応する辺の比', desc: `斜辺どうしの比と、$∠${v}$ をはさむもう1つの辺どうしの比が等しい`, fresh: true, ...(one ? { why: why('どの辺とどの辺をくらべるの？', '対応する辺は、**等しい角の向かい**どうし。斜辺は、直角の向かい。', [{ fig: f(), note: '大きい三角形の斜辺は $AB=c$、小さい三角形の斜辺は $BC=a$' }], '頂点の順をそろえて $△ABC∽△CBD$ と書くと、対応がわかりやすい。') } : {}) });
      b.step(ctr(`#b{c}:#${pen}{${w}}=#${pen}{${w}}:${s}`), { label: '文字を入れる', desc: `$AB=c$、$${one ? 'BC' : 'AC'}=${w}$` });
      b.step(ctr(`#${pen}{${w}^2}=c×${s}`, { tag: one ? '①' : '②' }), { label: '比の式をかけ算に', desc: `内側の積 $${w}×${w}$ と、外側の積 $c×${s}$ が等しい`, fig: f({ [s]: { v: s, pen } }) });
    };
    part(true);
    part(false);
    b.group({
      label: '2つの式をたす',
      goal: '①と②をたして、定理の形にする',
      desc: '$BD+AD$ は、ちょうど $AB$ の長さ',
      quiz: chooseVal('$BD+AD$ は、どれと等しい？', '$c$', [['$a+b$', '点 $D$ は、どの辺の上にあるかな'], ['$CD$', '$CD$ は垂線の長さだよ']]),
    });
    b.step(ctr('#a{a^2}+#c{b^2}=c×BD+c×AD'), { label: '①＋②', desc: '左辺どうし、右辺どうしをたす', fresh: true, fig: sfig({ ...HD, labs: { BD: { v: 'BD', pen: 'a' }, AD: { v: 'AD', pen: 'c' } } }), why: why('式どうしを、たしていいの？', '等しいものどうしをたした結果も、等しい。連立方程式の加減法と同じ考え方。', [{ lines: [ctr('a^2=c×BD'), ctr('b^2=c×AD')], note: '左辺の和と右辺の和は等しい' }]) });
    b.step(ctr('#a{a^2}+#c{b^2}=c×(BD+AD)'), { label: 'cでくくる', desc: '共通な $c$ を、かっこの外へ出す' });
    b.step(ctr('#a{a^2}+#c{b^2}=c×c'), { label: 'BD＋AD＝c', desc: '$D$ は $AB$ の上の点なので、$BD+AD=AB=c$', fig: sfig(HD) });
    b.step(ctr(REL), { label: '定理の形になった', desc: '$c×c=c^2$。これで、証明できた' });
    return b.done({ answer: `$${REL}$`, check: '3辺が $3$、$4$、$5$ のとき、$BD=[9/5]$、$AD=[16/5]$。$5×[9/5]=9=3^2$、$5×[16/5]=16=4^2$ となり、①②が成り立っている。', doneGoal: '三平方の定理が証明できた！' });
  },
});

/* ---- 逆の証明 ---- */
const CP: Record<string, P2> = { A: [0, 3], B: [4, 0], C: [0, 0], D: [6.6, 3], E: [10.6, 0], F: [6.6, 0] };
const CG: Geo = { P: CP, segs: ['AB', 'BC', 'CA', 'DE', 'EF', 'FD'], h: 176, box: { x0: 30, x1: 318 } };
const cfig = (st: number): Scene =>
  draw(CG, {
    labs: { BC: { v: 'a', pen: 'a' }, CA: { v: 'b', pen: 'c' }, AB: { v: 'c', pen: 'b' }, ...(st ? { EF: { v: 'a', pen: 'a' }, FD: { v: 'b', pen: 'c' }, DE: { v: st > 1 ? 'c' : 'x', pen: 'b' } } : {}) },
    hide: st ? [] : ['DE', 'EF', 'FD'],
    fills: st > 2 ? [{ p: 'ABC', pen: 'b', fill: 0.18 }, { p: 'DEF', pen: 'b', fill: 0.18 }] : [],
    angs: [...(st ? [{ a: 'DFE', right: true }] : []), ...(st > 3 ? [{ a: 'ACB', right: true, pen: 'e' as const }] : [])],
    alt: st === 0 ? '3辺が a、b、c の三角形 ABC。直角かどうかは、まだわからない' : `三角形 ABC と、同じ2辺 a、b で直角をはさむ直角三角形 DEF${st > 3 ? '。合同なので、角 C も直角' : ''}`,
  });
const conv = (): Job => ({
  text: '三平方の定理の逆の証明',
  ask: { text: '$BC=#a{a}$、$CA=#c{b}$、$AB=#b{c}$ の $△ABC$ で、次の式が成り立つとき、$∠C=90°$ であることを証明しよう。', lines: [ctr(REL)] },
  start: '$∠C$ が直角であることを示す',
  pic: () => cfig(0),
  solve() {
    const b = steps();
    b.start([], { label: '問題の図', desc: 'わかっているのは、3辺の間の式だけ。$∠C$ が直角かどうかは、まだ言えない', goal: '$∠C$ が直角であることを示す', fig: cfig(0) });
    b.add(say('$EF=a$、$FD=b$、$∠F=90°$ の $△DEF$ をかく'), {
      label: '直角三角形をかく',
      goal: 'くらべるための、直角三角形を用意する',
      desc: 'はじめから直角にかいた三角形なので、こちらには三平方の定理が使える',
      quiz: quiz('どんな三角形をかいて、くらべる？', '同じ2辺 $a$、$b$ で、直角をはさむ三角形', [['3辺が $a$、$b$、$c$ の三角形', 'それは、もとの三角形と同じ。直角があるかどうかは、わからないままだよ'], ['$△ABC$ と相似な三角形', '$∠C$ が直角かどうか、まだわからないよ']]),
      why: why('なぜ、別の三角形をかくの？', '$△ABC$ には、まだ三平方の定理を使えない。直角だと**わかっている**三角形を用意して、ぴったり重なることを示す。', [{ play: [cfig(0), cfig(1)], note: '左は「直角かもしれない」三角形、右は「直角にかいた」三角形' }], '「$△ABC$ は直角三角形だから」と書き始めると、示したいことを先に使ってしまう。'),
      fig: cfig(1),
    });
    b.group({ label: '残りの辺をくらべる', goal: '$DE$ の長さを $c$ とくらべる', desc: '$x^2=c^2$ なので、$x=c$', quiz: quiz('$△DEF$ に使うのは、どのきまり？', '三平方の定理', [['三平方の定理の逆', '逆は、直角だと**わかっていない**三角形に使うよ。$△DEF$ は、直角だとわかっているね'], ['中点連結定理', '中点は出てきていないよ']]) });
    b.step(eq('#b{x}^2', '#a{a^2}+#c{b^2}'), { label: '三平方の定理を使う', desc: '$DE=x$ とおく。$△DEF$ は $∠F=90°$ の直角三角形', fresh: true });
    b.step(eq('#b{x}^2', '#b{c^2}'), { label: '仮定を使う', desc: '問題の式から、$a^2+b^2=c^2$', why: why('ここで、何を使ったの？', '$a^2+b^2$ が2回出てくる。1つは $△DEF$ の三平方の定理、もう1つは、問題で「成り立つ」と言われた式。', [{ lines: [ctr('#b{x}^2=a^2+b^2'), ctr('a^2+b^2=#b{c^2}')], note: '2つを合わせると $x^2=c^2$' }]) });
    b.step(eq('#b{x}', '#b{c}'), { label: '正の平方根をとる', desc: '$x$ も $c$ も長さなので、正の数。だから $x=c$', fig: cfig(2) });
    b.add([say('$BC=EF$、$CA=FD$、$AB=DE$'), ctr('△ABC≡△DEF')], {
      label: '合同だと示す',
      goal: '2つの三角形が、ぴったり重なることを示す',
      desc: '**3組の辺がそれぞれ等しい**ので、合同',
      quiz: quiz('使う合同条件は、どれ？', '3組の辺がそれぞれ等しい', [['2組の辺とその間の角がそれぞれ等しい', '$∠C$ が $90°$ かどうかは、まだ言えていないよ'], ['直角三角形の斜辺と他の1辺がそれぞれ等しい', '$△ABC$ が直角三角形だとは、まだ言えないよ']]),
      why: why('なぜ、直角三角形の合同条件は使えないの？', 'それを使えるのは、**両方とも**直角三角形だとわかっているとき。$△ABC$ が直角かどうかは、これから示すこと。', [{ fig: cfig(3), note: 'わかっているのは、3組の辺が等しいことだけ' }]),
      fig: cfig(3),
      fresh: true,
    });
    b.add(ctr('∠C=∠F=90°'), { label: '直角だと言える', goal: '合同な図形の性質から、角を決める', desc: '合同な図形では、対応する角が等しい。だから、$∠C$ も $90°$', fig: cfig(4), fresh: true, why: why('これで、何が言えたの？', '3辺が $a^2+b^2=c^2$ になる三角形は、**かならず**直角三角形。これが「三平方の定理の逆」。', [{ text: 'なわに等しい間かくで結び目を12個つけ、$3$、$4$、$5$ に分けて三角形を作ると、直角ができる。逆が成り立つから、これで直角を作れる。' }]) });
    return b.done({ answer: '$∠C=90°$（$△ABC$ は $AB$ を斜辺とする直角三角形）', check: '3辺が $3$、$4$、$5$ なら $3^2+4^2=5^2$。実際にかいてみると、$5$ の辺の向かいが直角になる。', doneGoal: '定理の逆が証明できた！' });
  },
});

const JOBS = { four, sim, conv };
export const PROVE: Part1[] = [
  {
    kind: {
      k: 'pf',
      name: '定理の証明',
      group: '基本',
      sub: '4枚の三角形・相似・定理の逆',
      form: '{a}',
      f: [],
      o: [{ name: '証明', items: [{ v: 'four', t: '三平方の定理（4枚の直角三角形）' }, { v: 'sim', t: '三平方の定理（相似を使う）' }, { v: 'conv', t: '三平方の定理の逆' }] }],
      ex: [vals('pf', [], ['four']), vals('pf', [], ['sim']), vals('pf', [], ['conv'])],
      preview: (v) => JOBS[rOpt(v, 0, ['four', 'sim', 'conv'])]().pic!(),
    },
    read: (v) => JOBS[rOpt(v, 0, ['four', 'sim', 'conv'])](),
  },
];
