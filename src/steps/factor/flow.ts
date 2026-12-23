/* 因数分解STEP：式を因数分解する（fac）・2つの数をさがす（pq）・タイルで長方形を作る（tile）の解き方。
 * 1手ずつの流れは src/kit/factors.ts（ほかの単元でも使う共通の部品）。ここでは、はじめの見方と、問題のことばをつなぐ手を書く。 */
import { choose, steps, why } from '../../kit/build.ts';
import { AreaFig } from '../../figure/areafig.ts';
import { abFig, Factor, pairsOf, pairSteps, tileOk, tileScene, tryScene } from '../../kit/factors.ts';
import { calc, calc0, ctr } from '../../kit/line.ts';
import { hasPar } from '../../kit/multi.ts';
import type { KitSolution, Why, WhyBlock } from '../../kit/theme.ts';
import type { Scene } from '../../figure/scene.ts';
import { parseE } from '../../math/ast.ts';
import { nMx, pMx, sMx } from '../../math/num.ts';
import { pMxs, toPoly } from '../../math/poly.ts';
import { qneg } from '../../core/rational.ts';
import { nodesOf } from '../../kit/vals.ts';
import { termsOf } from '../../kit/algebra.ts';
import { quad, type PFac, type PPq, type PTile } from './core.ts';

/** 「因数分解」とは何をすることか */
function whyWhat(): Why {
  const A = new AreaFig(termsOf('x+2'), termsOf('x+3'));
  const blocks: WhyBlock[] = [
    { lines: [ctr('12=3×4'), ctr('x^2+5x+6=(x+2)(x+3)')], note: '数を、かけ算の形で書くのと同じ。かけ合わせている $x+2$ や $x+3$ を、もとの式の**因数**という' },
    { play: [A.view({ join: 1 }), A.view({ join: 0.5 }), A.view(), A.view({ cut: 'none' })], note: '面積が $x^2+5x+6$ になる長方形の、たてとよこを見つけるのと同じ', ms: 1100 },
  ];
  return why('因数分解って、何をすること？', '**展開の逆**。たし算・ひき算でつながった式を、**かけ算だけの形**に書きかえること。', blocks, '答えを、もう一度展開しないように。かけ算の形になったら、終わり。');
}
export function solveFac(p: PFac): KitSolution {
  const b = steps(),
    F = new Factor(b, p.its, { fig: true });
  b.start(F.line(), {
    label: '問題の式',
    goal: 'かけ算の形に書きかえる',
    desc: hasPar(p.its) ? 'まず、同じかっこや、共通なものが無いかを見る' : '①共通因数　②項の数　の順に見ていく',
    fig: F.fig(),
    why: whyWhat(),
  });
  F.run();
  /* 同じ種類の項をまとめただけで終わるとき（xy＋xy−1 など）は、問いが1つもつかない */
  if (!b.asked) {
    const q = toPoly(parseE(nodesOf(F.result), { what: '式', vars: 'abcdefghijklmnopqrstuvwxyz' })),
      last = q.length - 1;
    b.ask(
      choose('同じ種類の項をまとめると、どれ？', `$${F.result}$`, [
        [`$${pMxs(q.map((t, i) => (i === last ? { ...t, c: qneg(t.c) } : t)))}$`, '項の前の符号まで、いっしょに書きうつそう'],
        q.length > 1 && [`$${pMxs(q.slice(0, last))}$`, 'まとめるのは、文字の部分が同じ項だけ。残りの項も、わすれずに書こう'],
        q.length > 1 && [`$${pMxs(q.slice(1))}$`, '文字の部分が同じ項は、消えずに、1つの項になるよ'],
      ]),
    );
  }
  const f = F.fac;
  const two = f.fs.length === 2 && f.fs.every((x) => x.n === 1);
  return b.done({
    answer: F.none ? `$${F.result}$ は、整数の範囲では、これ以上因数分解できない` : F.answer,
    check: `${F.check()}${two && !F.none ? '\nかける順番は、どちらが先でもよい。' : ''}`,
    doneGoal: F.none ? '分けられないことが分かった！' : 'かけ算の形になった！',
  });
}

/* ==== かけて c、たして b ==== */

const whyUse = (b: number, c: number): Why =>
  why(
    '2つの数を、どうしてさがすの？',
    '因数分解の公式 $x^2+(a+b)x+ab=(x+a)(x+b)$ で、**いちばん大事な所**だから。',
    [
      { lines: [ctr(`x^2${b ? `${sMx(b)}x` : ''}${sMx(c)}`.replace(/([+-])1x/, '$1x'))], note: `「かけて $${nMx(c)}$、たして $${nMx(b)}$」の2つの数が分かれば、この式が因数分解できる` },
      { text: '式がなくても、先に2つの数をさがす練習をしておくと、因数分解がとても早くなる。' },
    ],
    '「かけて」と「たして」の、**両方**に合うかをたしかめよう。',
  );
export function solvePq(p: PPq): KitSolution {
  const { b, c } = p,
    f = (st: Parameters<typeof abFig>[1]): Scene => abFig({ b, c }, { ...st, noFoot: true });
  const B = steps();
  B.start(ctr(`"かけて" ${nMx(c)}"、　たして" ${nMx(b)}`), { label: '問題の条件', goal: '2つの条件に合う数を見つける', desc: '2つの条件の、両方に合う整数の組をさがす', fig: f({}) });
  const r = pairSteps(B, b, c, { fig: f, why: whyUse(b, c), head: { rows: [`#c{□}×#d{△}=${nMx(c)}　#c{□}+#d{△}=${nMx(b)}`], label: '条件を式で書く', desc: '2つの数を □ と △ とする。かけ算の組をならべて、たした数をくらべる' } });
  if (!r)
    return B.done({
      answer: 'あてはまる整数の組は、無い',
      check: `かけて $${nMx(c)}$ になる整数の組を、ぜんぶ調べた。${b === 0 && c > 0 ? 'どちらも負の組にしても、' : ''}たして $${nMx(b)}$ になるものは無かった。`,
      doneGoal: '無いことが分かった！',
    });
  const [u, v] = r;
  B.add([ctr(`#c{${pMx(u)}}×#d{${pMx(v)}}=${nMx(c)}　"○"`), ctr(`#c{${pMx(u)}}+#d{${pMx(v)}}=${nMx(b)}　"○"`)], {
    label: '2つの条件をたしかめる',
    goal: 'かけて・たして、両方に合うかを見る',
    desc: `$${nMx(u)}$ と $${nMx(v)}$ は、どちらの条件にも合う`,
    fresh: true,
    why: why(
      'この数で、因数分解もできるの？',
      '見つけた2つの数を、$(x+□)(x+△)$ に入れるだけ。',
      [{ lines: [calc0(quad(b, c)), calc(`(x#c{${sMx(u)}})(x#d{${sMx(v)}})`)], note: `$x$ の係数が $${nMx(b)}$、数の項が $${nMx(c)}$ の式` }],
      '符号も、そのまま入れる。負の数なら、かっこの中は − になるよ。',
    ),
    quiz: choose(`$${quad(b, c)}$ を因数分解すると？`, `$(x${sMx(u)})(x${sMx(v)})$`, [
      [`$(x${sMx(-u)})(x${sMx(-v)})$`, '見つけた数を、符号ごとそのまま入れよう'],
      u !== v ? [`$(x${sMx(b)})(x${sMx(c)})$`, '入れるのは、見つけた2つの数のほうだよ'] : null,
      [`$(x${sMx(-u)})(x${sMx(v)})$`, 'かけたとき、符号が合うかな？'],
    ].filter((z) => z && !(u === -v && z[0] === `$(x${sMx(-u)})(x${sMx(-v)})$`)) as [string, string][]),
  });
  return B.done({ answer: `$${nMx(u)}$ と $${nMx(v)}$`, check: `$${pMx(u)}×${pMx(v)}=${nMx(c)}$、$${nMx(u)}+${pMx(v)}=${nMx(b)}$。両方の条件に合っている！`, doneGoal: '2つの数が見つかった！' });
}

/* ==== タイル ==== */

export function solveTile(p: PTile): KitSolution {
  const { b, c } = p,
    P = pairsOf(b, c),
    hit = P.pick >= 0,
    s = quad(b, c),
    B = steps();
  const [u, v] = hit ? P.rows[P.pick] : [1, 1],
    big = tileScene(b, c, u, v, 'loose');
  const tiled = hit && tileOk(b, c),
    f = (st: Parameters<typeof abFig>[1]): Scene => abFig({ b, c }, tiled ? st : { ...st, noFoot: true });
  B.start([], { label: 'タイルの問題', goal: 'ばらばらのタイルを、1つの長方形にする', desc: 'タイルの面積は、大きい正方形が $x^2$、長方形が $x$、小さい正方形が $1$', fig: big });
  B.add(ctr(s), {
    label: '面積を式で表す',
    goal: 'ぜんぶのタイルの面積をたす',
    desc: `$x^2$ が1まい、$x$ が $${b}$ まい、$1$ が $${c}$ まい。合わせた面積は $${s}$`,
    fig: big,
    why: why(
      'なぜ、面積を考えるの？',
      '長方形の面積は **たて×よこ**。面積をかけ算の形にできれば、たてとよこが分かる。',
      [
        { play: [new AreaFig(termsOf('x+1'), termsOf('x+2')).view({ join: 1 }), new AreaFig(termsOf('x+1'), termsOf('x+2')).view({ join: 0.5 }), new AreaFig(termsOf('x+1'), termsOf('x+2')).view()], note: 'たとえば、面積 $x^2+3x+2$ のタイルは、たて $x+1$、よこ $x+2$ の長方形になる' },
        { text: 'つまり、**式を因数分解すること**と、**タイルを長方形にすること**は、同じこと。' },
      ],
    ),
    quiz: choose('ぜんぶのタイルの面積を、式で表すと？', `$${s}$`, [
      [`$${quad(c, b)}$`, '長方形のタイルが $x$、小さい正方形が $1$ だよ。まい数を見直そう'],
      [`$${b + c}x^2$`, '形のちがうタイルは、まとめて数えられないよ'],
      [`$x^2+${b + c}x$`, '小さい正方形の面積は、$x$ ではなく $1$ だよ'],
    ]),
  });
  const r = pairSteps(B, b, c, {
    fig: f,
    head: { rows: [], label: '長方形の形を考える', desc: `小さい正方形 $${c}$ まいを、長方形にならべる（かけて $${c}$）。長方形のタイルは、まわりに $${b}$ まい（たして $${b}$）` },
    why: why(
      'タイルのならべ方と、何が関係あるの？',
      '小さい正方形を ○×△ にならべると、$x$ のタイルは **○＋△ まい**いる。',
      [
        hit && P.rows.length > 1
          ? { play: [...P.rows.filter((_, i) => i !== P.pick).slice(0, 2).map(([d, e]) => tryScene(b, d, e)), tryScene(b, u, v)], note: `$x$ のタイル $${b}$ まいを、ぴったり使いきれるならべ方をさがす`, ms: 1500 }
          : { fig: tryScene(b, P.rows[0][0], P.rows[0][1]), note: `小さい正方形を $${P.rows[0][0]}×${P.rows[0][1]}$ にならべたとき。$x$ のタイルは $${P.rows[0][0]}+${P.rows[0][1]}=${P.rows[0][0] + P.rows[0][1]}$ まいいる` },
      ],
      '右がわと下がわの、両方のまい数をたそう。',
    ),
  });
  if (!r) {
    const near = P.rows[P.rows.length - 1];
    B.add(ctr(s), {
      label: '長方形にはできない',
      goal: 'できないことを、図で見る',
      desc: `どうならべても、$x$ のタイルが足りないか、あまってしまう`,
      fresh: true,
      fig: tryScene(b, near[0], near[1]),
      why: why('ほかのならべ方も、だめなの？', `小さい正方形 $${c}$ まいで作れる長方形は、かけて $${c}$ になる組の数だけ。`, [{ play: P.rows.length > 1 ? P.rows.slice(0, 3).map(([d, e]) => tryScene(b, d, e)) : [tileScene(b, c, 1, 1, 'loose'), tryScene(b, 1, c)], note: 'どれも、ぴったりにならない', ms: 1500 }], '因数分解できない式は、長方形にもできない式だよ。'),
    });
    return B.done({ answer: '長方形にはできない', check: `$${s}$ は、整数の範囲では因数分解できない。`, doneGoal: '作れないことが分かった！' });
  }
  const n = P.rows.length > 7 ? 7 : P.rows.length,
    end = tiled ? f({ rows: n, sums: n, hit: true, fill: true, rect: true }) : tileScene(b, c, u, v, 'rect');
  B.add(ctr(`${s}=(x+#c{${u}})(x+#d{${v}})`), {
    label: '長方形にならべる',
    goal: '見つけた2つの数で、たてとよこを決める',
    desc: `右がわに $${v}$ まい、下がわに $${u}$ まいの長方形をならべると、すきまなく合う`,
    fresh: true,
    fig: end,
    ms: 1700,
    why: why(
      '式で見ると、どうなっているの？',
      'たて×よこを展開すると、タイルのまい数にもどる。',
      [{ fig: new AreaFig(termsOf(`x+${u}`), termsOf(`x+${v}`)).view() }, { lines: [calc0(`(x+${u})(x+${v})`), calc(`x^2+${v === 1 ? '' : v}x+${u === 1 ? '' : u}x+${c}`), calc(s)] }],
      'たてとよこは、入れかえても同じ長方形だよ。',
    ),
    quiz: choose('長方形の、たてとよこの長さは？', `$x+${u}$ と $x+${v}$`, [
      P.rows.length > 1 ? [`$x+${P.rows[P.pick ? 0 : 1][0]}$ と $x+${P.rows[P.pick ? 0 : 1][1]}$`, '小さい正方形は合うけれど、長方形のまい数が合わないよ'] : null,
      [`$${u === 1 ? '' : u}x$ と $${v === 1 ? '' : v}x$`, 'それだと、$x^2$ のタイルが何まいもいるよ'],
      [`$x+${b}$ と $x+${c}$`, `その数は、たした数とかけた数だよ`],
    ]),
  });
  return B.done({ answer: `$x+${u}$ と $x+${v}$`, check: `$(x+${u})(x+${v})$ を展開すると $${s}$。タイルの面積の合計と同じ！`, doneGoal: '1つの長方形になった！' });
}
