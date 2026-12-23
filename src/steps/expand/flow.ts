/* 展開STEP：式の展開・わり算（ex）、公式に入れる（fx）、長方形の面積（rect）の解き方。
 * 1手ずつの流れは、共通の部品 src/kit/multi.ts の Multi が作る。ここでは、はじめの1行・たしかめ・文章題の前後を書く。 */
import { Q, Q0, qabs, qadd, qmul, qneg, type Rat } from '../../core/rational.ts';
import { AreaFig, BoxFig, fits } from '../../figure/areafig.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, say, type Line } from '../../kit/line.ts';
import { FORMULA_NAME, formulaMx, judge, Multi, MulPic, multMx, quotNeg, sumMx, type MItem, type PicKind, type Prod } from '../../kit/multi.ts';
import type { KitSolution, Why, WhyBlock } from '../../kit/theme.ts';
import { term1, termsOf, type Term } from '../../kit/algebra.ts';
import { plain } from '../../math/m.ts';
import { coefMx, nMx, sMx } from '../../math/num.ts';
import type { PEx, PFx, PRect } from './core.ts';

/** 見た目がちがうか（空きと、省いてもよい × は気にしない） */
const flat = (s: string): string => plain(s).replace(/ /g, '').replace(/×(?=\()/g, '').replace(/\)×\(/g, ')(');
const alone = (its: readonly MItem[]): Prod | null => (its.length === 1 && its[0].k === 'p' ? its[0] : null);

/* ==== はじめの行の説明 ==== */

/** たとえの図：3(x+2)。答えを先に見せないように、その問題とはちがう式で見せる */
const demo = new AreaFig(termsOf('3'), termsOf('x+2')),
  demoPlay: WhyBlock = { play: [demo.start(), demo.view({ show: 1, hot: 'last' }), demo.view({ hot: 'last' }), demo.view()], note: 'たて $3$、よこ $x+2$ の長方形。$3x$ と $6$ に分けて、たすと、もとの面積になる' };
/** たとえの図：12÷3 */
const demoDiv = new BoxFig(termsOf('3'), termsOf('4'), { mark: 'たて', cellT: () => '12' }),
  demoTab = new BoxFig(termsOf('3'), termsOf('4'), { cellT: () => '12' });

/** 「展開する」とは・図の見かた・計算の順番 */
function whyStart(p: PEx): Why {
  const one = alone(p.its);
  const d = p.its.length === 1 && p.its[0].k === 'd' ? p.its[0] : null;
  /* 負の項があるときは、「負の長さ」にならないように、かけ算の表として見せる */
  if (d && quotNeg(d))
    return why(
      'わり算を、表でどう見るの？',
      'かけ算の表では、左と上をかけると、ますになる。わり算は、ますと左から、**上に入る式**を求める計算。',
      [
        { play: [demoTab.view({ heads: 0 }), demoTab.view({ heads: 0, hotHead: { row: 0 } }), demoTab.view({ heads: 1, hotHead: { col: 0 } })], note: '左が $3$、ますが $12$ なら、上に入るのは $12÷3=4$' },
        { text: `この問題では、左が $${sumMx([d.by])}$、ますが ${d.ts.map((t) => `$${sumMx([t])}$`).join('、')}。上に入る式が、答えになる。` },
      ],
      `ますが $${d.ts.length}$ つあるので、上に入る項も $${d.ts.length}$ つになるよ。`,
    );
  if (d)
    return why(
      'わり算を、図でどう見るの？',
      '長方形では、**面積 ÷ たて** で、**よこ**の長さが出る。わる式を、たての長さとみる。',
      [
        { play: [demoDiv.view({ heads: 0 }), demoDiv.view({ heads: 0, hotHead: { row: 0 } }), demoDiv.view({ heads: 1, hotHead: { col: 0 } })], note: '面積が $12$、たてが $3$ の長方形の、よこは $12÷3=4$' },
        { text: `この問題では、面積が $${sumMx(d.ts)}$、たてが $${sumMx([d.by])}$。よこの長さが、答えになる。` },
      ],
      '面積の項が2つあれば、よこの長さの項も2つになるよ。',
    );
  if (!one) {
    const minus = p.its.some((it, i) => i > 0 && it.k === 'p' && it.c.n < 0);
    return why(
      'どの順番で計算するの？',
      '**展開（かけ算）が先**、たし算・ひき算はあと。',
      [
        { lines: [calc0('20-2×3'), calc('20-6'), calc('14')], note: '数の計算と同じ順番。$20-2$ を先にしてはいけない' },
        { text: `この式では、${p.its.filter((x) => x.k !== 't').length === 1 ? 'かっこのある所を先に展開' : 'かっこのある所を1つずつ展開'}して、さいごに同類項をまとめる。` },
      ],
      minus ? 'ひく式の展開は、**かっこに入れたまま**書くと、符号のまちがいをふせげるよ。' : '一度にぜんぶやろうとせず、1つずつ進めよう。',
    );
  }
  const n = one.fs.length;
  if (n > 2)
    return why(
      'どこから、かければいいの？',
      'かけ算だけの式は、**どこから計算してもよい**。公式が使える2つを先にかけると、らくになる。',
      [{ lines: ctr('2×7×5=(2×5)×7=70'), note: '$2×5=10$ を先に計算すると、らくになるのと同じ' }],
      'かけたあとの式には、かっこをつけておこう。次のかっこを、ぜんぶにかけるためだよ。',
    );
  if (n === 2 && !(one.c.n === 1 && one.c.d === 1 && !Object.keys(one.m).length)) {
    const h = sumMx([{ ...termsOf('1')[0], c: one.c, m: one.m }]);
    return why(
      'かっこの前の数は、いつかけるの？',
      '**かっこどうしを先に展開**して、さいごに前の数をかける。',
      [
        { lines: [calc0('2×3^2'), calc('2×9'), calc('18')], note: '$2×3$ を先に計算して $6^2=36$ とすると、ちがう答えになる' },
        { text: `2乗は、**すぐ左のかっこだけ**についている。前の $${h}$ は、2乗しない。` },
      ].slice(0, one.pw ? 2 : 1) as WhyBlock[],
      '展開した式は、かっこに入れたまま書いて、そのあとで前の数をかけよう。',
    );
  }
  /* ひく長さがあると、分けた図は「たす」だけでは読めない。そのときは、たとえの図（3(x+2)）で見せる */
  const j = n === 2 && one.fs.flat().every((t) => t.c.n > 0) ? judge(one.fs[0], one.fs[1]) : null,
    pic = j && !j.A ? new MulPic(one.fs[0], one.fs[1], { form: j.form }) : null;
  return why(
    '「展開する」って、どういうこと？',
    '**積の形**の式を、かっこをはずして、**項のたし算の形**に書きかえること。',
    [
      { lines: [calc0('3(x+2)'), calc('3x+6')], note: '分配法則でかっこをはずすのも、展開の1つ' },
      pic?.A ? { play: [pic.start(), pic.strips()], note: 'かけ算は、長方形の面積。分けても、たし合わせれば、もとの面積と同じ' } : demoPlay,
    ],
    'これからの因数分解や二次方程式でも、ずっと使う計算だよ。',
  );
}
/** はじめの行の一言。かっこ2つのときは、図の種類（面積・弧・かけ算の表）に合わせる */
function descStart(p: PEx, pic: PicKind | null): string {
  const one = alone(p.its);
  const d = p.its[0];
  if (!one) return p.its.length === 1 ? d.k === 'd' && quotNeg(d) ? '左にわる式、ますにわられる式を書いた、**かけ算の表**。上に入る式が答え' : 'わる式を、長方形の**たて**とみると、答えは**よこ**の長さになる' : '展開してから、同類項をまとめる。表は、同じ文字の項を、たてにそろえたもの';
  const k = one.fs.length;
  if (k > 2) return 'かっこが3つ以上。まず、2つをえらんで展開する';
  if (k === 1) {
    const h = { ...termsOf('1')[0], c: one.c, m: one.m };
    return one.c.n > 0 && fits([h], one.fs[0]) ? `たて $${sumMx([h])}$、よこ $${sumMx(one.fs[0])}$ の、長方形の面積と同じ` : `かっこの前の $${sumMx([h])}$ は、$${sumMx(one.fs[0])}$ の**ぜんぶ**にかかる`;
  }
  const sq = !!one.pw,
    [F, G] = one.fs.map(sumMx);
  if (!(one.c.n === 1 && one.c.d === 1 && !Object.keys(one.m).length)) return `まず、$${multMx([{ ...one, c: termsOf('1')[0].c, m: {} }])}$ を展開する。前の数は、そのあとでかける`;
  if (pic === 'box') return '前のかっこの項を左に、うしろのかっこの項を上に書いた、**かけ算の表**を使う';
  if (pic === 'pair') return '前の項と、うしろの項を、**組にして**かけていく';
  return sq ? `1辺が $${F}$ の、正方形の面積と同じ` : `たて $${F}$、よこ $${G}$ の、長方形の面積と同じ`;
}

/* ==== 式の展開・わり算 ==== */

export function solveEx(p: PEx): KitSolution {
  const b = steps(),
    M = new Multi(b, p.its, { fig: true, dist: p.dist });
  const typed = flat(p.s) !== flat(multMx(p.its)),
    calcs = p.its.length > 1 || p.its[0].k === 'd';
  b.start(typed ? calc0(p.s) : M.line(), {
    label: '問題の式',
    goal: p.its.length > 1 ? 'まず、かけ算の所を展開する' : p.its[0].k === 'd' ? 'わり算を、かけ算になおして計算する' : 'かけ算の式を、項のたし算の形に書きかえる',
    desc: descStart(p, M.picKind),
    why: whyStart(p),
    fig: M.fig(),
  });
  if (typed)
    b.add(asCalc(M.line()), {
      label: '見やすい形に書き直す',
      goal: '数や文字のかけ算を、先にまとめておく',
      desc: `$${multMx(p.its)}$ と書いても、同じ式`,
      why: why('書き直しても、いいの？', 'かけ算は、**どの順番でかけても**答えが同じ。数や文字を、先にまとめておける。', [{ lines: ctr('3×(2+5)×2=6×(2+5)'), note: '$3×2=6$ を先に計算した' }], 'たし算やひき算をこえて、まとめることはできないよ。'),
    });
  M.run();
  const ans = M.result;
  if (!b.asked) b.ask(choose('計算すると、どれ？', `$${ans}$`, [['$1$', '順番に計算してみよう'], ['$0$', '順番に計算してみよう']]));
  return b.done({ answer: M.answer, check: M.check(), doneGoal: calcs ? '1つの式にまとまった！' : 'かっこの無い式になった！' });
}
/** はじめの行の形（= なし）を、つづきの行（= つき）にする */
const asCalc = (ls: Line[]): Line[] => ls.map((l, i) => (i === 0 && l.kind === 'calc0' ? { ...l, kind: 'calc' } : l));

/* ==== 公式に入れて展開する ==== */

/** 公式の文字。「x に 2x を入れる」では、どちらの x か分からなくなるので、○ と △ で書く */
export const SHAPES = { x: '○', a: '△', b: '□' };

export function solveFx(p: PFx): KitSolution {
  const b = steps(),
    M = new Multi(b, p.its, { fig: true, pick: false, keep: true }),
    X = sumMx([p.X]),
    A = sumMx([p.A]);
  /* ○ は、x いがいのものが入るとき青（つぎの行の色と同じ） */
  const [F, G] = (p.its[0] as Prod).fs,
    f = formulaMx(judge(F, G, true), SHAPES),
    maru = f.L.includes('#a{') ? '#a' : '#k',
    bareX = [X, A].every((s) => /^([a-z]|\d+)$/.test(s)),
    long = /^([a-z]|\d+)$/.test(X) ? A : X;
  b.start([ctr(`${f.L}=${f.R}`), ctr(`${maru}{○}"→"${maru}{${X}}"、　"#c{△}"→"#c{${A}}`)], {
    label: '使う公式',
    goal: '公式の ○ と △ に、何を入れるかをたしかめる',
    desc: `${FORMULA_NAME[p.f]}。○ に $${X}$、△ に $${A}$ を入れる`,
    why: why(
      '公式に、どんな式を入れてもいいの？',
      '公式の $x$ と $a$ は、**どんな数・どんな式でも**入る「入れもの」。だから、○ と △ で書いてもよい。',
      [
        { lines: [calc0('(#a{10}+#c{3})^2'), calc('#a{10^2}+2×#c{3}×#a{10}+#c{3^2}'), calc('100+60+9'), calc('169')], note: '数を入れても、$13^2=169$ とぴったり合う' },
        { text: bareX ? '入れるときは、○ と △ の所を、そのまま書きかえればよい。$2△○$ は、$2×△×○$ のこと。' : `$${long}$ のように、数と文字がくっついたものは、**かっこをつけて**入れる。$(${long})^2$ のように書くと、まちがえない。` },
      ],
      '○ の所には、どこにも同じものを入れる。△ も同じ。',
    ),
    fig: M.fig(),
  });
  M.run();
  return b.done({ answer: M.answer, check: M.check(), doneGoal: 'かっこの無い式になった！' });
}

/* ==== 長方形の面積 ==== */

const word = (q: Rat): string => (q.n < 0 ? '短く' : '長く');
/** 「長く・短く」の意味を、数の正方形（1辺 10 cm）で見せる。col なら、よこを変える */
function whySide(q: Rat, col: boolean): Why {
  const k = q.n < 0 ? -2 : 2,
    ten = [term1(10)],
    two = [term1(10), term1(k)],
    A = col ? new AreaFig(ten, two, { colPen: ['k', 'd'] }) : new AreaFig(two, ten);
  return why(
    `「${word(q)}する」は、どんな計算？`,
    k < 0 ? '短くするのは、もとの長さから**ひく**こと。' : '長くするのは、もとの長さに**たす**こと。',
    [
      { play: [A.changing(0, 0), A.changing(col ? 0 : 1, col ? 1 : 0)], note: `1辺 $10$ cm の正方形の${col ? 'よこ' : 'たて'}を $2$ cm ${word(q)}すると、$10${k < 0 ? '-' : '+'}2=${10 + k}$ (cm)` },
      { text: 'もとの長さが $x$ cm でも、考え方は同じ。まよったら、数にかえて考えてみよう。' },
    ],
    `「$2$ cm ${word(q)}」は、「$2$ 倍」や「半分」とは、ちがうよ。`,
  );
}
export function solveRect(p: PRect): KitSolution {
  const b = steps(),
    F = termsOf(`x${sMx(p.a, p.dec[0])}`),
    G = termsOf(`x${sMx(p.b, p.dec[1])}`),
    form = judge(F, G).form,
    M = new Multi(b, p.its, { fig: true }),
    fig = new AreaFig(F, G, form === 'sq' || form === 'pm' ? { colPen: ['k', 'c'] } : {}),
    tate = sumMx(F),
    yoko = sumMx(G),
    turn = p.a.n < 0 !== p.b.n < 0;
  const askSide = (name: string, q: Rat, dec: boolean): ReturnType<typeof choose> => {
    const n = nMx(qabs(q), dec);
    return choose(`${name}の長さは、どう表せる？`, `$(x${sMx(q, dec)})$ cm`, [
      [`$(x${sMx(qneg(q), dec)})$ cm`, `${word(q)}するのは、たす？ ひく？`],
      [`$${coefMx(qabs(q), 'x', true, dec)}$ cm`, `$${n}$ cm ${word(q)}するのと、$${n}$ 倍にするのは、ちがうよ`],
      [`$(${n}-x)$ cm`, 'もとの長さは $x$ cm。そこから考えよう'],
    ]);
  };
  const descSide = (q: Rat, dec: boolean): string => `$${nMx(qabs(q), dec)}$ cm ${word(q)}するので、$x$ ${q.n < 0 ? 'から' : 'に'} $${nMx(qabs(q), dec)}$ を**${q.n < 0 ? 'ひく' : 'たす'}**`;
  b.start(say('もとの正方形は、1辺 $x$ cm'), {
    label: '図にかく',
    goal: '問題の文を、図にかいて考える',
    desc: 'この正方形の、たてとよこを変えていく。求めるのは、変えたあとの面積',
    fig: fig.changing(0, 0),
    why: why(
      'なぜ、はじめに図をかくの？',
      '文だけでは、何が分かっていて、何を求めるのかが見えにくい。図にすると、**使う長さ**がはっきりする。',
      [{ text: '文章題は、① 図にかく → ② 長さを文字の式で表す → ③ 面積の式を立てる → ④ 計算する、の順に進めよう。' }],
      '求めるのは、もとの正方形ではなく、**変えたあと**の長方形の面積。',
    ),
  });
  b.add(ctr(`"たて"　${tate}`), {
    label: 'たてを式で表す',
    goal: '変えたあとのたてを、x を使って表す',
    desc: descSide(p.a, p.dec[0]),
    fig: fig.changing(1, 0),
    tween: (t) => fig.changing(t, 0),
    ms: 1200,
    why: whySide(p.a, false),
    quiz: askSide('たて', p.a, p.dec[0]),
  });
  b.add([ctr(`"たて"　${tate}`), ctr(`"よこ"　${yoko}`)], {
    label: 'よこを式で表す',
    goal: '変えたあとのよこも、x を使って表す',
    desc: descSide(p.b, p.dec[1]),
    fig: fig.changing(1, 1),
    tween: (t) => fig.changing(1, t),
    ms: 1200,
    ...(turn ? { why: whySide(p.b, true) } : {}),
    ...(tate === yoko ? {} : { quiz: askSide('よこ', p.b, p.dec[1]) }),
  });
  b.add(M.line(), {
    label: '面積の式を立てる',
    goal: '「たて×よこ」の式を立てる',
    desc: 'たても、よこも、**かっこに入れて**かける',
    fresh: true,
    fig: M.fig(),
    why: why(
      'どうして、かっこがいるの？',
      `たての長さは、$${tate}$ の**ぜんぶ**。かっこは「ひとまとまり」の印。`,
      [
        { lines: [calc0('(10+2)×10'), calc('12×10'), calc('120')], note: 'たて $10+2$ (cm)、よこ $10$ (cm) の長方形の面積。先に、たての長さを出す' },
        { lines: [calc0('10+2×10'), calc('10+20'), calc('30')], note: 'かっこが無いと、かけ算が先になって、ちがう計算になる' },
      ],
      '面積は「たて×よこ」。まわりの長さと、まちがえないように。',
    ),
    quiz: choose('面積を表す式は、どれ？', `$${p.s}$`, [
      [`$${tate}×${yoko}$`, 'たてもよこも、ひとまとまり。かっこに入れよう'],
      [`$2(${tate})+2(${yoko})$`, 'それは、まわりの長さになるよ。面積は、たて×よこ'],
      [`$x^2${sMx(p.a, p.dec[0])}${sMx(p.b, p.dec[1])}$`, '長さをたしただけでは、面積にならないよ'],
    ]),
  });
  M.run();
  return b.done({ answer: `$(${M.result})$ $'cm'^2$`, check: checkRect(p, M.terms), doneGoal: '面積を、展開した式で表せた！' });
}
/** x に数を入れて、長方形の面積と、答えの式をくらべる */
function checkRect(p: PRect, ans: readonly Term[]): string {
  /* 短くしても、長さが正になる数（10 の倍数）をえらぶ */
  const less = Math.max(0, -p.a.n / p.a.d, -p.b.n / p.b.d),
    x = 10 * Math.ceil((less + 1) / 10),
    at = (t: Term): Rat => qmul(t.c, Q(x ** (t.m.x ?? 0))),
    h = qadd(Q(x), p.a),
    w = qadd(Q(x), p.b),
    dec = p.dec[0] || p.dec[1],
    n = (q: Rat): string => nMx(q, dec),
    sum = ans.map((t, i) => (at(t).n < 0 ? n(at(t)) : `${i ? '+' : ''}${n(at(t))}`)).join('');
  return `$x=${x}$ とすると、\nたて $${n(h)}$ cm、よこ $${n(w)}$ cm\n面積は $${n(h)}×${n(w)}=${n(qmul(h, w))}$\n答えの式は $${sum}=${n(ans.reduce((v, t) => qadd(v, at(t)), Q0))}$\n同じになった！`;
}
