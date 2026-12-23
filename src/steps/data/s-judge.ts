/* 解き方その3：くらべる・判断する問題（2つの分布・言い方が正しいか・どちらをえらぶか・グラフの目もり・合うグラフ）。 */
import { Q, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, type Line } from '../../kit/line.ts';
import { seeded, makeTools } from '../../kit/rng.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { at } from '../../figure/chart.ts';
import { frameAt, seg, type Pen, type Scene } from '../../figure/scene.ts';
import { nMx, qnum } from '../../math/num.ts';
import { balanceFig, cardsFig, dots, histFig, paper, vline, type HistG } from './figs.ts';
import { barsFig, halfFig, pairFig, pairTable, tableFig } from './figs2.ts';
import { autoTab, catFig, scoreFig, seriesFig, twoDots, typeFig, wide } from './figs3.ts';
import { classOf, cls, clsAt, cntOf, counts, CTX, dataOf, dv, edge, fm, iru, K, meanOf, medOf, nth, relEq, relFmt, relS, tabMean, tabOf, topCls, total, uq, type Axis, type Cmp, type Data, type Graph, type Say, type Tab, type Two } from './model.ts';
import { choose, near, nearM, sumLines, tx } from './talk.ts';

const S = String;
/** ことばと数のあいだ：「A さん」のように、英字のあとを少しあける */
const nmT = (s: string): string => s.replace(/^([A-Z])(?=[^A-Z])/, '$1 ').replace(/([^A-Z ])([A-Z])$/, '$1 $2');

/* ================ 2つの分布を、相対度数でくらべる ================ */

const whyRelTwo = (A: Tab, B: Tab, nm: readonly [string, string]): Why => {
  const i = topCls(B)[0],
    cnt = cntOf(A.c.n),
    same = A.N === B.N;
  return why(
    `${cnt}がちがうと、なぜ度数でくらべられないの？`,
    `もとの${cnt}が多ければ、**どの階級の度数も大きくなりやすい** から。`,
    [
      { fig: pairFig(A, B, nm, { rel: false, h: 190 }), note: `度数のままだと、${same ? `同じ${cnt}なので、そのままくらべられる` : `${cnt}の多い ${nmT(A.N > B.N ? nm[0] : nm[1])} のほうが、高くなりやすい`}` },
      { lines: [eq(`"${nm[0]}"`, `[${A.f[i]}/${A.N}]${relEq(A.f[i], A.N, relFmt(A.f, A.N)) ? '=' : '≒'}#a{${relS(A.f[i], A.N, relFmt(A.f, A.N))}}`, ':'), eq(`"${nm[1]}"`, `[${B.f[i]}/${B.N}]${relEq(B.f[i], B.N, relFmt(B.f, B.N)) ? '=' : '≒'}#b{${relS(B.f[i], B.N, relFmt(B.f, B.N))}}`, ':')], note: `「$${cls(A, i)}$」の割合。全体を $1$ とみれば、${cnt}がちがっても同じ土台でくらべられる` },
    ],
    'わけは「**度数の合計がちがうから**」。「階級ごとの度数がちがうから」ではない。',
  );
};
/** 相対度数の折れ線の、上下の入れかわり（A が左なら −1、右なら 1、どちらとも言えなければ 0） */
export function shiftOf(A: Tab, B: Tab): -1 | 0 | 1 {
  let lo = false,
    hi = false;
  for (let i = 0; i < K(A) - 1; i++) {
    const d = A.cum[i] * B.N - B.cum[i] * A.N;
    if (d > 0) lo = true;
    if (d < 0) hi = true;
  }
  return lo === hi ? 0 : lo ? -1 : 1;
}
export function solveTwo(p: Two): KitSolution {
  const { A, B, nm } = p,
    c = A.c,
    b = steps(),
    k = K(A),
    na = nmT(nm[0]),
    nb = nmT(nm[1]),
    Ra = relFmt(A.f, A.N),
    Rb = relFmt(B.f, B.N),
    same = A.N === B.N,
    cnt = cntOf(c.n),
    many = A.N > B.N ? na : nb;
  const equal = A.f.every((f, i) => f * B.N === B.f[i] * A.N),
    sh = shiftOf(A, B),
    /* 境目ごとに「それより小さい割合」をくらべて、いちばん大きい差が 0.05 も無いなら、「どちらが大きい傾向」とは言わない */
    alike = !equal && Math.max(...A.cum.map((x, i) => Math.abs(x / A.N - B.cum[i] / B.N))) < 0.05;
  b.start([], {
    label: '2つの度数分布表',
    goal: same ? '2つの分布を、くらべる方法を考える' : `${cnt}のちがう2つを、公平にくらべる方法を考える`,
    desc: `${na} は $${A.N}$ ${c.n}、${nb} は $${B.N}$ ${c.n}。同じ階級に分けてある`,
    fig: pairTable(A, B, nm),
  });
  b.add([], {
    label: '度数のままかいてみる',
    goal: 'まず、度数の折れ線でくらべてみる',
    desc: same ? `どちらも $${A.N}$ ${c.n}なので、度数のままでも、そのままくらべられる` : `${many} の折れ線が、全体に高く見える。でも、${many} はもともと${cnt}が多い`,
    fig: pairFig(A, B, nm, { rel: false }),
    ms: 1500,
    why: whyRelTwo(A, B, nm),
    quiz: same
      ? choose(`どちらも $${A.N}$ ${c.n}。度数のままくらべてよい？`, '合計が同じなので、よい', [['いつも相対度数にしないと、くらべられない', '相対度数にするのは、もとの数がちがうときに、土台をそろえるためだよ']])
      : choose('相対度数でくらべるほうがよいのは、なぜ？', '2つの度数の合計がちがうから', [
          ['階級ごとの度数がちがうから', '合計が同じなら、度数がちがっていても、そのままくらべられるよ'],
          ['階級の幅がちがうから', `階級の幅は、どちらも同じ ${uq(c, fm(A.w, A.dp))}だよ`],
          ['相対度数のほうが、数が小さくて計算しやすいから', '計算のしやすさではなく、公平にくらべられるかどうかだよ'],
        ]),
  });
  const ia = topCls(A)[0],
    ib = topCls(B)[0];
  const ex = (T: Tab, i: number, F: ReturnType<typeof relFmt>, pen: string): Line => calc0(`[#${pen}{${T.f[i]}}/${T.N}]${relEq(T.f[i], T.N, F) ? '=' : '≒'}#${pen}{${relS(T.f[i], T.N, F)}}`);
  b.group({
    label: '相対度数を求める',
    goal: '度数を、それぞれの合計でわって、土台をそろえる',
    desc: `${na} は $${A.N}$ で、${nb} は $${B.N}$ でわる`,
    quiz: choose(`${nb} の相対度数を求めるとき、何でわる？`, `${nb} の合計の $${B.N}$`, [
      !same && [`${na} の合計の $${A.N}$`, `${nb} の中での割合だから、${nb} の合計を使うよ`],
      [`2つを合わせた $${A.N + B.N}$`, 'それぞれの中での割合を求めよう'],
      [`階級の数の $${k}$`, '割合は、全体の数をもとにするよ'],
    ]),
  });
  b.step(ex(A, ia, Ra, 'a'), { label: `${nm[0]}の相対度数`, desc: `どの階級の度数も $${A.N}$ でわる。「$${cls(A, ia)}$」は $${relS(A.f[ia], A.N, Ra)}$`, fig: pairTable(A, B, nm, { a: true, hot: { [ia]: 'a' } }), fresh: true });
  b.step(ex(B, ib, Rb, 'b'), { label: `${nm[1]}の相対度数`, desc: `どの階級の度数も $${B.N}$ でわる。「$${cls(B, ib)}$」は $${relS(B.f[ib], B.N, Rb)}$`, fig: pairTable(A, B, nm, { a: true, b: true, hot: { [ib]: 'b' } }), fresh: true });
  const f0 = pairFig(A, B, nm, { rel: false }),
    f1 = pairFig(A, B, nm, { rel: true });
  /* 2つの位置を言葉にする */
  const dir = sh === 0 ? '' : sh < 0 ? '右' : '左'; /* B が A より */
  const posQ: Quiz[] = equal
    ? choose('2つの折れ線は、どうなった？', 'ぴったり重なった', [[`${nb} のほうが右にある`, '図をよく見くらべてみよう'], same ? [`${na} のほうが右にある`, '図をよく見くらべてみよう'] : [`${cnt}が同じだと分かった`, `同じなのは割合。${cnt}は、ちがっていてもよいよ`]])
    : alike
      ? choose('2つの折れ線は、どうなった？', 'ほとんど重なった', [[`${nb} のほうが、大きく右にずれている`, '山の位置と、はしの位置を見くらべてみよう'], ['山の場所が、まったくちがう', 'いちばん高い所は、どの階級かな？']])
    : sh !== 0
      ? choose(`${nb} の折れ線は、${na} とくらべてどこにある？`, `${dir}にある`, [
          [`${dir === '右' ? '左' : '右'}にある`, `山のいちばん高い所を、見くらべてみよう`],
          ['同じ所にある', '山のいちばん高い所や、はしの位置を見くらべてみよう'],
        ])
      : choose('2つの折れ線の、ちがいは？', '広がり方がちがう', [
          [`${nb} が、全体に右にある`, `左のほうでも、${nb} が高い所はないかな？`],
          ['ちがいは無い', '山の高さや、広がりを見くらべてみよう'],
        ]);
  const pa = topCls(A)[0],
    pb = topCls(B)[0];
  b.add([], {
    label: '相対度数の折れ線',
    goal: '土台をそろえた折れ線で、形と位置を見る',
    desc: equal ? '2つの折れ線が、ぴったり重なる。割合は、どの階級も同じ' : alike ? '2つの折れ線が、ほとんど重なる。少しのずれはあるけれど、形も位置も、だいたい同じ' : sh !== 0 ? `高さがそろって、くらべやすくなった。${nb} のほうが、全体に **${dir}** にある` : `高さがそろって、くらべやすくなった。${wide(A) === wide(B) ? '山の高さ' : '広がり方'}がちがう`,
    fig: f1,
    tween: (t) => frameScene(f0, f1, t),
    ms: 2200,
    quiz: posQ,
    why: (equal && same) || alike
      ? why('少しでもずれていたら、「ちがう」と言うの？', '小さなずれは、**たまたま** のこともある。はっきり言えるほどの差かどうかを、数で確かめよう。', [{ play: [f0, f1], ms: 1600, note: equal ? '度数でも、相対度数でも、ぴったり重なる' : 'ずれは、ほんの少ししかない' }], '「ちがいがあるはず」と決めつけずに、グラフを見よう。')
      : equal
      ? why(`割合が同じなら、${cnt}も同じなの？`, `**ちがう**。相対度数は、全体を $1$ とみた割合。もとの${cnt}がちがっても、同じ割合になることがある。`, [
          { play: [f0, f1], ms: 1600, note: `度数では高さがちがうのに、相対度数にすると重なる。${na} は $${A.N}$ ${c.n}、${nb} は $${B.N}$ ${c.n}のまま` },
          { lines: [eq(`"${nm[0]}"`, `[${A.f[pa]}/${A.N}]${relEq(A.f[pa], A.N, Ra) ? '=' : '≒'}${relS(A.f[pa], A.N, Ra)}`, ':'), eq(`"${nm[1]}"`, `[${B.f[pa]}/${B.N}]${relEq(B.f[pa], B.N, Rb) ? '=' : '≒'}${relS(B.f[pa], B.N, Rb)}`, ':')], note: `「$${cls(A, pa)}$」で確かめると、${cnt}はちがっても、割合は同じ` },
        ], `「相対度数が同じだから、${cnt}も同じ」とは言えない。`)
      : sh === 0
        ? why('折れ線の形から、何が分かるの？', '横の位置は **値の大きさ**、山の高さは **そこに集まっている割合** を表す。', [{ play: [f0, f1], ms: 1600, note: '度数のグラフが、相対度数にするとどう変わるか' }], '山が高いことと、値が大きいことは、べつのこと。')
        : why('折れ線が右にあると、何が言えるの？', `横の軸は、右へ行くほど値が大きい。だから右にある折れ線は、**${c.what}が${c.big}${c.who}の割合が大きい**。`, [{ play: [f0, f1], ms: 1600, note: '度数のグラフが、相対度数にするとどう変わるか' }], '「ずれている」だけでは足りない。**どちらが、右か左か** まで書こう。'),
  });
  if (equal)
    return b.done({
      answer: `相対度数で見ると、2つの分布は同じ。${same ? `${cnt}も同じなので、度数までぜんぶ同じ` : `${cnt}は ${na} が $${A.N}$ ${c.n}、${nb} が $${B.N}$ ${c.n}でちがう`}`,
      check: same ? `どの階級も、度数がぴったり同じ。合計も、どちらも $${A.N}$ ${c.n}。` : `「$${cls(A, pa)}$」でくらべると、$${A.f[pa]}÷${A.N}$ と $${B.f[pa]}÷${B.N}$ は、どちらも $${relS(A.f[pa], A.N, Ra)}$。`,
      doneGoal: '2つの分布をくらべた！',
    });
  /* いちばん差が大きい境目で、割合をくらべる（根拠になる数） */
  let e = 0,
    gap = -1;
  for (let i = 0; i < k - 1; i++) {
    const d = Math.abs(A.cum[i] / A.N - B.cum[i] / B.N);
    if (d > gap + 1e-9) {
      gap = d;
      e = i;
    }
  }
  const line = uq(c, edge(A, e + 1)),
    x = near(Q(A.cum[e], A.N), alike ? 3 : 2),
    y = near(Q(B.cum[e], B.N), alike ? 3 : 2);
  const more = A.cum[e] / A.N > B.cum[e] / B.N ? 0 : 1; /* 小さいほうの割合が大きい方 */
  const bigger = nmT(nm[1 - more]);
  if (alike) {
    b.add([eq(`"${nm[0]}"`, `[#a{${A.cum[e]}}/${A.N}]${x.eq}#a{${x.s}}`, ':'), eq(`"${nm[1]}"`, `[#b{${B.cum[e]}}/${B.N}]${y.eq}#b{${y.s}}`, ':')], {
      label: '数でも確かめる',
      goal: '小さなずれが、どのくらいかを見る',
      desc: `いちばん差がある所でも、${line}未満の割合は、${na} が $${x.s}$、${nb} が $${y.s}$。ほとんど変わらない`,
      fig: pairFig(A, B, nm, { rel: true, band: Array.from({ length: e + 1 }, (_, i) => i), edge: e + 1, more: (g: HistG) => [seg('mk', at(g.col(e)[1], g.base), at(g.col(e)[1], g.top), { pen: 'e', w: 1.8, dash: true, enter: 'fade' })] }),
      fresh: true,
      quiz: choose('この差から、どう言える？', '2つの分布は、ほとんど同じ', [
        [`${bigger} のほうが、はっきり${c.big}`, '2つの割合の差は、どのくらいかな？'],
        [`${cnt}がちがうので、くらべられない`, '割合にしたので、土台はそろっているよ'],
      ]),
    });
    return b.done({
      answer: `2つの分布は、**ほとんど同じ**。どちらが${c.big}とは言えない`,
      check: `表から平均値を求めると、${meanPair(na, A, nb, B)}。${meanGap(A, B)}`,
      doneGoal: '2つの分布をくらべた！',
    });
  }
  if (sh !== 0) {
    b.add([eq(`"${nm[0]}"`, `[#a{${A.cum[e]}}/${A.N}]${x.eq}#a{${x.s}}`, ':'), eq(`"${nm[1]}"`, `[#b{${B.cum[e]}}/${B.N}]${y.eq}#b{${y.s}}`, ':')], {
      label: '根拠になる数を出す',
      goal: '見た感じだけでなく、数でもくらべる',
      desc: `${line}未満の割合（累積相対度数）は、${na} が $${x.s}$、${nb} が $${y.s}$。${nmT(nm[more])} のほうが、${c.small}${c.who}の割合が大きい`,
      fig: pairFig(A, B, nm, { rel: true, band: Array.from({ length: e + 1 }, (_, i) => i), edge: e + 1, more: (g: HistG) => [seg('mk', at(g.col(e)[1], g.base), at(g.col(e)[1], g.top), { pen: 'e', w: 1.8, dash: true, enter: 'fade' })] }),
      fresh: true,
      why: why('根拠は、何を書けばいいの？', '**折れ線の形や位置** と、**数**（ある値より小さい割合・山のいちばん高い階級など）を書く。', [{ text: `例：「山のいちばん高い階級は、${na} が「$${cls(A, pa)}$」、${nb} が「$${cls(B, pb)}$」」` }, { text: `例：「${line}未満の割合は、${na} が $${x.s}$、${nb} が $${y.s}$」` }], '「なんとなく」や「多いから」だけでは、相手に伝わらない。'),
      quiz: choose('どちらの説明が、よく伝わる？', `「折れ線が ${bigger} のほうが右にあるので、${bigger} のほうが${c.big}傾向がある」`, [
        ['「折れ線がずれているので、ちがいがある」', 'どちらがどちらへずれているのか、それで何が言えるのかも書こう'],
        [`「${many} のほうが度数が大きいので、${many} のほうが${c.big}」`, `度数が大きいのは、${cnt}が多いからかもしれないよ`],
      ]),
    });
    return b.done({
      answer: `${bigger} のほうが、${c.what}が${c.big}傾向がある`,
      check: `表から平均値を求めると、${meanPair(na, A, nb, B)}。${bigger} のほうが大きいので、折れ線の位置と合っている。`,
      doneGoal: '根拠をつけて、くらべられた！',
    });
  }
  /* 位置では決まらないとき：広がりでくらべる */
  const ma = relS(A.f[pa], A.N, Ra),
    mb = relS(B.f[pb], B.N, Rb),
    tight = A.f[pa] / A.N > B.f[pb] / B.N ? 0 : 1;
  const tie = A.f[pa] * B.N === B.f[pb] * A.N;
  b.add([eq(`"${nm[0]}の山"`, `#a{${ma}}`, ':'), eq(`"${nm[1]}の山"`, `#b{${mb}}`, ':')], {
    label: '山の高さと広がりを見る',
    goal: '位置で決まらないときは、集まり方をくらべる',
    desc: tie ? `山の高さは、どちらも $${ma}$。度数のある階級は、${na} が $${wide(A)}$ つ、${nb} が $${wide(B)}$ つ` : `${nmT(nm[tight])} は、1つの階級に多く集まっている。${nmT(nm[1 - tight])} は、広く散らばっている`,
    fig: pairFig(A, B, nm, { rel: true, band: [pa, pb] }),
    fresh: true,
    why: why('折れ線が交わっているときは、どう考えるの？', `「どちらが${c.big}」とは、すぐに言えない。**集まっているか、散らばっているか** に注目する。`, [{ fig: pairFig(A, B, nm, { rel: true, h: 190 }), note: '高くてせまい山は集まっている。低くて広い山は散らばっている' }], '分からないことを、無理に「こちらが上」と決めないことも大切。'),
    quiz: choose(`どちらが${c.big}と、言い切れる？`, '折れ線が交わっているので、言い切れない', [
      [`${nmT(nm[tight])} のほうが${c.big}と言い切れる`, '山が高いのは、そこに集まっているということだよ'],
      [`${many} のほうが${c.big}と言い切れる`, `${cnt}が多いことと、値の大きさは、べつのことだよ`],
    ]),
  });
  return b.done({
    answer: tie ? `どちらが${c.big}とは言い切れない。山の高さも、どちらも同じくらい` : `どちらが${c.big}とは言い切れない。${nmT(nm[tight])} のほうが、1つの所に集まっている`,
    check: `表から平均値を求めると、${meanPair(na, A, nb, B)}。${meanGap(A, B)}`,
    doneGoal: '根拠をつけて、くらべられた！',
  });
}
/** 「1組は約 24.1、2組は約 25.3」。書ききれるときは「約」をつけない。四捨五入で同じ数に見えてしまうときは、もう1けた書く */
const meanPair = (na: string, A: Tab, nb: string, B: Tab): string => {
  const [p, q] = [tabMean(A), tabMean(B)];
  let dp = 1;
  while (dp < 4 && !qeq(p, q) && near(p, dp).s === near(q, dp).s) dp++;
  const say = (who: string, x: Rat): string => {
    const m = near(x, dp);
    return `${who} は${m.exact ? ' ' : '約 '}$${m.s}$`;
  };
  return `${say(na, p)}、${say(nb, q)}`;
};
/** 平均値の差から言えること。位置では決まらない2つの分布で使う */
const meanGap = (A: Tab, B: Tab): string => {
  const [p, q] = [tabMean(A), tabMean(B)],
    d = Math.abs(qnum(p) - qnum(q));
  if (qeq(p, q)) return '平均値も同じになった。';
  /* 階級の幅の半分より小さい差なら、「少ししかちがわない」と言ってよい */
  const r = d < 0.1 ? Q(Math.round(d * 1000), 1000) : Q(Math.round(d * 10), 10);
  if (d < qnum(A.w) / 2) return r.n ? `${uq(A.c, nMx(r, true))}しかちがわない。` : '差は、ほとんど無い。';
  return '平均値には差がある。でも、折れ線が交わっているので、平均値だけで決めないようにしよう。';
};
/** 2枚の図の間の形（部品の id ごとに動かす）を、1枚の図として返す */
export function frameScene(a: Scene, b: Scene, t: number): Scene {
  if (t >= 1) return b;
  const seen = new Set<string>();
  const f = frameAt(a, b, t);
  return {
    ...b,
    h: (a.h ?? 0) + ((b.h ?? 0) - (a.h ?? 0)) * t,
    view: { x0: b.view.x0, x1: b.view.x1, y0: a.view.y0 + (b.view.y0 - a.view.y0) * t, y1: a.view.y1 + (b.view.y1 - a.view.y1) * t },
    els: f.els.map(({ e }) => {
      /* 消えていく部品と出てくる部品が同じ id のことがあるので、2つめの名前を変える */
      const id = seen.has(e.id) ? `${e.id}~` : e.id;
      seen.add(id);
      return id === e.id ? e : { ...e, id };
    }),
  };
}

/* ================ 「平均値が○だから…」は正しい？ ================ */

export const sayText = (p: Say): string => {
  const { T, m, s } = p,
    c = T.c,
    M = uq(c, nMx(m, true));
  return s === 'near' ? `平均値が ${M}だから、${M}くらいの${c.who}がいちばん多い` : s === 'half' ? `平均値が ${M}だから、${M}以上の${c.who}は、ちょうど半分${iru(c.n)}` : `平均値が ${M}だから、${M}より${c.big}${c.who}は、かならず大きいほうの半分に入る`;
};
export function solveSay(p: Say): KitSolution {
  const { T, m, s } = p,
    c = T.c,
    b = steps(),
    i = classOf(T, m),
    ms = nMx(m, true),
    M = uq(c, ms),
    top = topCls(T),
    N = T.N;
  const L = (o: Parameters<typeof histFig>[1] = {}): Scene => histFig(T, { nums: true, h: 214, mark: qnum(m), ...o, more: (g) => vline('mk', g.x(qnum(m)), g, `平均値${ms}`, 'e') });
  b.start([], { label: '分布のヒストグラム', goal: '言い方が正しいかを、分布の形で確かめる', desc: `平均値は ${M}。でも、平均値だけでは、分布の形は分からない`, fig: histFig(T, { nums: true, h: 214 }) });
  b.add(ctr(`${edge(T, i)}≦#e{${ms}}<${edge(T, i + 1)}`), {
    label: '平均値の位置に線をひく',
    goal: '平均値が、図のどこにあるかを見る',
    desc: `平均値は「$${cls(T, i)}$」の中にある。この階級の度数は $${T.f[i]}$ ${c.n}`,
    fig: L({ pick: (j) => (j === i ? 'e' : null) }),
    why: why('平均値は、図のどこにあるの？', '板にのせたときに、**つりあう所**。遠くにある少しの値にも、引っぱられる。', [{ play: [balanceFig([2, 3, 3, 4, 4, 5], 3.5, { min: 0, max: 14 }), balanceFig([2, 3, 3, 4, 4, 14], 5, { min: 0, max: 14, hot: 5 })], ms: 1500, note: '1つの点が右へはなれると、つりあう所も右へ動く。ほかの $5$ つは、動いていない' }], '平均値の所に、いちばん多く集まっているとはかぎらない。'),
    quiz: choose('平均値は、どの階級の中にある？', `$${cls(T, i)}$`, [
      !top.includes(i) && [`$${cls(T, top[0])}$`, `そこは度数がいちばん大きい階級。平均値の ${M}は、入っているかな？`],
      i + 1 < K(T) && [`$${cls(T, i + 1)}$`, `$${ms}$ は、$${edge(T, i + 1)}$ より小さいよ`],
      i > 0 && [`$${cls(T, i - 1)}$`, `$${ms}$ は、$${edge(T, i)}$ より大きいかな？`],
    ]),
  });
  if (s === 'near') {
    const ok = top.includes(i),
      only = ok && top.length === 1;
    const near1 = !ok && top.some((j) => Math.abs(j - i) === 1);
    b.add([eq('"平均値がある階級"', `#e{${T.f[i]}}"${c.n}"`, ':'), eq('"いちばん多い階級"', `#b{${T.f[top[0]]}}"${c.n}"`, ':')], {
      label: '度数を見くらべる',
      goal: 'いちばん多いのは、どの階級かを確かめる',
      desc: ok ? (only ? '平均値がある階級が、いちばん多い' : '平均値がある階級は、いちばん多い階級の1つ。同じ度数の階級が、ほかにもある') : `いちばん多いのは「$${cls(T, top[0])}$」で $${T.f[top[0]]}$ ${c.n}。平均値の所ではない`,
      fig: L({ pick: (j) => (top.includes(j) ? 'b' : j === i ? 'e' : null), dim: (j) => j !== i && !top.includes(j) }),
      fresh: true,
      why: why('平均値と最頻値は、なぜちがうの？', '最頻値は「いちばん多い所」。平均値は「ならした高さ」。**べつのもの** なので、形によってはなれる。', [{ fig: L({ pick: (j) => (top.includes(j) ? 'b' : null) }), note: ok ? '左右のかたよりが少ない分布では、平均値と最頻値が近くなる' : `長くのびた${qnum(m) > qnum(midOf(T, top[0])) ? '右' : '左'}がわに引っぱられて、平均値が山からずれている` }]),
      quiz: choose('「いちばん多い」かどうかは、何を見れば分かる？', '度数がいちばん大きい階級', [
        ['平均値がある階級', '平均値の所が、いちばん多いとはかぎらないよ'],
        ['いちばん右の階級', '右のはしは、値がいちばん大きい所だよ'],
      ]),
    });
    return b.done({
      answer: ok ? `この分布では、**正しい**。平均値のある「$${cls(T, i)}$」${only ? 'の階級が、いちばん多い' : `は、いちばん多い階級の1つ（同じ度数の階級が、ぜんぶで $${top.length}$ つある）`}` : `**正しくない**。いちばん多いのは「$${cls(T, top[0])}$」の階級`,
      check: ok ? 'ただし「平均値だから」が理由ではない。分布の形がちがえば、平均値の所が、いちばん多くないこともある。' : `平均値のある階級は $${T.f[i]}$ ${c.n}で、いちばん多い $${T.f[top[0]]}$ ${c.n}より $${T.f[top[0]] - T.f[i]}$ ${c.n}少ない。${near1 ? 'となりの階級だけれど、いちばん多いとは言えない。' : ''}`,
      doneGoal: '分布を見て、判断できた！',
    });
  }
  const above = T.f.slice(i + 1).reduce((a, x) => a + x, 0),
    most = above + T.f[i],
    half = nMx(Q(N, 2), true);
  if (s === 'half') {
    const exact = qeq(m, loOf(T, i)),
      /* 平均値以上が、少なくとも何人か。平均値がちょうど境目なら、線のある階級も、ぜんぶ入る */
      lo2 = exact ? most : above,
      less = most < N / 2,
      more = lo2 > N / 2;
    /* 線より右の階級の度数。3つまでなら、たし算も書く */
    const ups = T.f.slice(i + 1).filter((x) => x),
      plus = ups.length > 1 && ups.length < 4 ? `${ups.join('+')}=` : '',
      all = T.f.slice(i).filter((x) => x);
    const cnt: Line[] = exact ? [calc0(`${all.length > 1 && all.length < 7 ? `${all.join('+')}=` : ''}#b{${most}}`)] : [eq('"少なくて"', `${plus}#b{${above}}`, ':'), eq('"多くて"', `#b{${above}}+#e{${T.f[i]}}=${most}`, ':')];
    b.add(cnt, {
      label: `平均値以上を数える`,
      goal: `平均値以上の${c.who}が、何${c.n}${iru(c.n)}かを調べる`,
      desc: exact ? `線より右の階級をたすと、$${most}$ ${c.n}` : `線より右の階級だけで $${above}$ ${c.n}。線のある階級を全部入れても $${most}$ ${c.n}`,
      fig: L({ pick: (j) => (j > i || (exact && j === i) ? 'b' : j === i ? 'e' : null), dim: (j) => j < i }),
      fresh: true,
      why: why('半分ずつに分けるのは、どの代表値？', '**中央値**。小さい順にならべた真ん中なので、前とうしろが同じ数になる。', [{ play: [balanceFig([2, 3, 3, 4, 14], 5.2, { min: 0, max: 14, median: 3 }), balanceFig([2, 3, 3, 4, 4], 3.2, { min: 0, max: 14, median: 3 })], ms: 1500, note: '$#c{中央値}$ より右は、いつも $2$ つ。$#e{平均値}$ より右の数は、変わってしまう' }], '平均値は、値の大きさで決まる。データを半分に分ける所ではない。'),
      quiz: choose('データをちょうど半分に分けるのは？', '中央値', [
        ['平均値', '大きい値が少しあるだけで、平均値はそちらに動くよ'],
        ['最頻値', '最頻値は、いちばん多い値だよ'],
      ]),
    });
    b.add(ctr(less ? `#${exact ? 'b' : 'e'}{${most}}<${half}` : more ? `#b{${lo2}}>${half}` : qnum(Q(N, 2)) === lo2 && lo2 === most ? `${N}÷2=#b{${half}}` : `${lo2}≦${half}≦${most}`), {
      label: '全体の半分とくらべる',
      goal: '数えた結果と、全体の半分を見くらべる',
      desc: `$${N}$ ${c.n}の半分は $${half}$ ${c.n}。${less ? '半分より少ない' : more ? '半分より多い' : exact ? 'ちょうど半分になっている' : '半分になるかどうかは、この表だけでは決められない'}`,
      fresh: true,
      fig: halfFig({ N, sure: exact ? most : above, maybe: exact ? 0 : T.f[i], half, u: c.n }),
      quiz: choose(`$${N}$ ${c.n}の半分とくらべると？`, less ? '半分より少ない' : more ? '半分より多い' : exact ? 'ちょうど半分' : '半分かどうか、決められない', [
        ['いつも、ちょうど半分になる', '数えた数と、半分の数を見くらべてみよう'],
        less ? ['半分より多い', '数えた数と、半分の数を見くらべてみよう'] : ['半分より少ない', '数えた数と、半分の数を見くらべてみよう'],
      ]),
    });
    return b.done({
      answer: less || more ? `**正しくない**。平均値以上は、${exact ? `$${most}$ ${c.n}` : less ? `多くても $${most}$ ${c.n}` : `少なくても $${above}$ ${c.n}`}で、半分の $${half}$ ${c.n}より${less ? '少ない' : '多い'}` : exact ? `この分布では、ちょうど半分になっている。でも「平均値だから」が理由ではない` : `**そうとは言い切れない**。半分になるのは平均値ではなく、中央値`,
      check: `小さいほうから数えると、真ん中の $${Math.ceil(N / 2)}$ 番目は「$${cls(T, clsAt(T, Math.ceil(N / 2)))}$」の階級に${iru(c.n)}。平均値の階級と${clsAt(T, Math.ceil(N / 2)) === i ? '同じだけれど、同じ値とはかぎらない' : 'ちがう'}。`,
      doneGoal: '分布を見て、判断できた！',
    });
  }
  /* 平均値より上なら、上位半分か */
  const h = Math.ceil(N / 2),
    c1 = clsAt(T, h),
    c2 = clsAt(T, Math.floor(N / 2) + 1);
  /* 平均値より上なのは、above 人から most 人の間。半分をこえるなら「かならず」とは言えない。多くても半分までなら、みんな上位半分に入る */
  const wrong = above * 2 > N,
    right = most * 2 <= N,
    two = c1 !== c2,
    /* 真ん中の2つが、平均値の階級の手前で、ちょうど分かれているとき。中央値と平均値のどちらが大きいかは分からないが、人数で言い切れる */
    fit = right && c2 === i;
  b.add(ctr(`${c1 > 0 ? T.cum[c1 - 1] : 0}<#c{${h}}≦${T.cum[c1]}`), {
    label: '中央値の階級をさがす',
    goal: `真ん中の${c.who}が、どの階級に${iru(c.n)}かを調べる`,
    desc: `$${N}$ ${c.n}の真ん中は $${h}$ 番目${N % 2 ? '' : `と $${h + 1}$ 番目`}。小さいほうからたすと、${two ? `「$${cls(T, c1)}$」と「$${cls(T, c2)}$」に分かれて` : `「$${cls(T, c1)}$」で`}出てくる`,
    fig: tableFig(T, { cols: ['f', 'cum'], bars: 'stair', foot: { f: S(N) }, upto: c2 + 1, fill: { cum: c2 + 1 }, hot: { [c1]: 'c', [c2]: 'c' }, cut: { at: N / 2, label: '"真ん中"', pen: 'c' } }),
    fresh: true,
    why: why('「上位半分」は、どの代表値で分かるの？', '**中央値**。中央値より大きければ、大きいほうの半分に入っている。', [{ fig: balanceFig([1, 6, 7, 7, 8], 5.8, { min: 0, max: 10, median: 7 }), note: '$6$ は、$#e{平均値}$ の $5.8$ より大きい。でも、$5$ つの中では、下から $2$ 番目' }]),
    quiz: choose('上位半分かどうかは、どの値とくらべる？', '中央値', [
      ['平均値', '平均値は、1つの大きい（小さい）値でも動いてしまうよ'],
      ['最頻値', 'いちばん多い値より上でも、半分より上とはかぎらないよ'],
    ]),
  });
  b.add([eq('"平均値の階級"', `#e{${cls(T, i)}}`, ':'), ...(two ? [eq(`"${h}番目"`, `#c{${cls(T, c1)}}`, ':'), eq(`"${h + 1}番目"`, `#c{${cls(T, c2)}}`, ':')] : [eq('"中央値の階級"', `#c{${cls(T, c1)}}`, ':')])], {
    label: '2つの位置をくらべる',
    goal: fit ? '平均値より上なのが、多くて何番目からかを見る' : '平均値と中央値の、どちらが右にあるかを見る',
    desc: fit ? `平均値より上の${c.who}は、大きいほうから $${most}$ ${c.n}の中だけに${iru(c.n)}。半分の $${half}$ ${c.n}に、おさまっている` : wrong ? `中央値のほうが、平均値より大きい。その間の${c.who}は、平均値より上でも、小さいほうの半分に入る` : right ? '中央値のほうが、平均値より小さい。平均値より上なら、中央値よりも上になる' : two ? '真ん中の2つが、ちがう階級に分かれている。平均値と中央値のどちらが大きいかは、この表だけでは分からない' : '同じ階級の中にあるので、どちらが大きいかは、この表だけでは分からない',
    fig: histFig(T, { h: 214, nums: true, mark: qnum(m), pick: (j) => (j === i ? 'e' : j === c1 || j === c2 ? 'c' : null), more: (g) => vline('mk', g.x(qnum(m)), g, `平均値${ms}`, 'e') }),
    fresh: true,
    quiz: fit
      ? choose(`平均値より上の${c.who}は、多くて何${c.n}？`, `$${most}$ ${c.n}`, [
          above > 0 && [`$${above}$ ${c.n}`, `平均値と同じ階級の中にも、平均値より上の${c.who}が${iru(c.n)}かもしれないよ`],
          [`$${N}$ ${c.n}`, `平均値の階級より下の${c.who}は、入るかな？`],
        ])
      : choose('中央値は、平均値とくらべてどうなっている？', wrong ? '中央値のほうが大きい' : right ? '中央値のほうが小さい' : two ? 'この表だけでは、分からない' : '同じ階級なので、分からない', [
      ['いつも同じ値になる', '2つの階級を、見くらべてみよう'],
      !wrong && !right
        ? ['中央値のほうが大きい', two ? '真ん中の2つの、ちょうど間が中央値。1つ1つの値は、表から分かるかな？' : '2つとも、同じ長方形の中。その中の、どちらよりにあるかは分かるかな？']
        : wrong
          ? ['中央値のほうが小さい', '図の右にあるほうが、大きい値だよ']
          : ['中央値のほうが大きい', '図の右にあるほうが、大きい値だよ'],
    ]),
  });
  return b.done({
    answer: wrong ? `**正しくない**。中央値が平均値より大きいので、平均値より上でも、下の半分に入る${c.who}が${iru(c.n)}` : fit ? `この分布では、**正しい**。平均値より上の${c.who}は、多くても半分の $${half}$ ${c.n}なので、みんな上位半分に入る` : right ? `この分布では、**正しい**。中央値が平均値より小さいので、平均値より上なら、上位半分に入る` : '**そうとは言い切れない**。中央値とくらべないと、上位半分かどうかは分からない',
    check: wrong ? `平均値の階級より上だけでも $${above}$ ${c.n}。半分の $${half}$ ${c.n}より多いので、全員が上位半分には入れない。` : right ? `平均値の階級より上は $${above}$ ${c.n}、その階級を入れても $${most}$ ${c.n}。半分の $${half}$ ${c.n}におさまっている。` : `平均値より上なのは、$${above}$ ${c.n}から $${most}$ ${c.n}の間。半分の $${half}$ ${c.n}をふくむので、どちらとも言えない。`,
    doneGoal: '分布を見て、判断できた！',
  });
}
const loOf = (T: Tab, i: number): Rat => qadd(T.lo, qmul(T.w, Q(i)));
const midOf = (T: Tab, i: number): Rat => qadd(loOf(T, i), qdiv(T.w, Q(2)));

/* ================ どちらをえらぶ？ ================ */

export const CMP_NM: [string, string] = ['Aさん', 'Bさん'];
export function solveCmp(p: Cmp): KitSolution {
  const { A, B, good } = p,
    c = A.c,
    b = steps(),
    nm = CMP_NM,
    [na, nb] = [nmT(nm[0]), nmT(nm[1])],
    D = [A, B] as const,
    big = good === 'big';
  const F = (o: Parameters<typeof twoDots>[3] = {}): Scene => twoDots(A, B, nm, { xName: c.u ? `（${c.u}）` : undefined, ...o });
  const best = (x: Rat, y: Rat, up: boolean): 0 | 1 | null => (qeq(x, y) ? null : qnum(x) > qnum(y) === up ? 0 : 1);
  const mean = D.map(meanOf),
    med = D.map((d) => medOf(d).v),
    rng = D.map((d) => qsub(nth(d, d.n), nth(d, 1))),
    dp = Math.max(A.dp, B.dp) + 1;
  const ns = mean.map((m) => near(m, dp)),
    ds = med.map((m) => nMx(m, true)),
    rs = rng.map((m) => nMx(m, true));
  const W = [best(mean[0], mean[1], big), best(med[0], med[1], big), best(rng[0], rng[1], false)] as const;
  const who = (w: 0 | 1 | null): string => (w === null ? '' : w ? nb : na);
  b.start([], { label: '2人の記録', goal: 'どちらをえらぶかを、根拠をつけて決める', desc: `${A.n === B.n ? `どちらも、$${A.n}$ 回の記録がある` : `${na} は $${A.n}$ 回、${nb} は $${B.n}$ 回の記録がある`}。値が **${big ? '大きい' : '小さい'}** ほうがよい`, fig: F() });
  const sums = D.map((d) => nMx(total(d.v), true));
  b.group({
    label: '平均値をくらべる',
    goal: 'ならした値で、くらべてみる',
    desc: `${na} は $${ns[0].s}$、${nb} は $${ns[1].s}$。${W[0] === null ? '平均値は同じ' : `平均値では ${who(W[0])} のほうがよい`}`,
    quiz: choose('いちばんよい記録だけを見て、決めてよい？', 'よくない。全体のようすも見る', [
      ['よい。いちばんよい記録が実力だから', '1回だけのよい記録かもしれないよ。ほかの回は、どうだったかな？'],
      ['よい。ほかの記録は関係ないから', 'ほかの記録も、その人のようすを表しているよ'],
    ]),
  });
  D.forEach((d, k) =>
    b.step(calc0(`${sums[k]}÷${d.n}${ns[k].eq}#${k ? 'b' : 'a'}{${ns[k].s}}`), {
      label: `${nm[k]}の平均値`,
      desc: `合計は $${sums[k]}$。$${d.n}$ 回でわると、平均値は ${uq(c, ns[k].s)}`,
      fig: F({ dim: k ? 0 : 1, marks: [{ id: `m${k}`, row: k as 0 | 1, v: qnum(mean[k]), label: `平均値${ns[k].s}`, pen: 'e' }] }),
      fresh: true,
      ...(k === 0 ? { why: why('平均値だけで、決めてはいけないの？', '平均値は、**1つの外れた値** にも引っぱられる。中央値や散らばりも見て、合わせて考える。', [{ play: [balanceFig([5, 6, 6, 7, 7], 6.2, { min: 0, max: 20, median: 6 }), balanceFig([5, 6, 6, 7, 20], 8.8, { min: 0, max: 20, median: 6, hot: 4 })], ms: 1500, note: '1回だけ、とても大きい記録が出ると、$#e{平均値}$ が大きく上がる' }], '1つの代表値だけで決めないようにしよう。') } : {}),
    }),
  );
  b.group({ label: '中央値をくらべる', goal: '真ん中の値でも、くらべてみる', desc: `${na} は $${ds[0]}$、${nb} は $${ds[1]}$。${W[1] === null ? '中央値は同じ' : `中央値では ${who(W[1])} のほうがよい`}` });
  D.forEach((d, k) => {
    const at0 = medOf(d).at,
      v = at0.map((x) => dv(d, nth(d, x)));
    b.step(at0.length === 1 ? eq(`"${at0[0]}番目の値"`, `#${k ? 'b' : 'a'}{${v[0]}}`) : calc0(`(${v[0]}+${v[1]})÷2=#${k ? 'b' : 'a'}{${ds[k]}}`), {
      label: `${nm[k]}の中央値`,
      desc: at0.length === 1 ? `小さい順にならべると、真ん中は $${at0[0]}$ 番目の $${v[0]}$` : `小さい順にならべると、真ん中は $${at0[0]}$ 番目の $${v[0]}$ と $${at0[1]}$ 番目の $${v[1]}$`,
      fig: F({ dim: k ? 0 : 1, marks: [{ id: `m${k}`, row: k as 0 | 1, v: qnum(med[k]), label: `中央値${ds[k]}`, pen: 'c' }] }),
      fresh: true,
    });
  });
  const P = (s: string): string => (s.startsWith('-') ? `(${s})` : s);
  b.add([eq(`"${nm[0]}"`, `${dv(A, nth(A, A.n))}-${P(dv(A, nth(A, 1)))}=#a{${rs[0]}}`, ':'), eq(`"${nm[1]}"`, `${dv(B, nth(B, B.n))}-${P(dv(B, nth(B, 1)))}=#b{${rs[1]}}`, ':')], {
    label: '範囲をくらべる',
    goal: '散らばりの広さも、くらべる',
    desc: W[2] === null ? '範囲は同じ。散らばりの広さは、同じくらい' : `${who(W[2])} のほうが範囲が小さい。記録が **安定している**`,
    fig: F({ span: [0, 1] }),
    fresh: true,
    why: why('範囲が小さいと、何がよいの？', 'いつも同じくらいの記録を出せる、つまり **安定している** ということ。', [{ fig: F({ span: [0, 1] }), note: '矢印が短いほど、記録のばらつきが小さい' }], '範囲も、外れた値が1つあると、急に大きくなる。'),
    quiz: choose('記録が安定しているのは、どちら？', W[2] === null ? '範囲が同じなので、同じくらい' : `範囲が小さい ${who(W[2])}`, [
      W[2] === null ? [`${na}`, '矢印の長さを見くらべてみよう'] : [`範囲が大きい ${who(W[2] ? 0 : 1)}`, '範囲が大きいのは、よいときと悪いときの差が大きいということだよ'],
      A.n !== B.n && [`記録の回数が多い ${A.n > B.n ? na : nb}`, '回数の多さではなく、広がりを見よう'],
      W[2] !== null && ['どちらも同じ', '矢印の長さを、見くらべてみよう'],
    ]),
  });
  const rows = [
    { name: '平均値', a: ns[0].s, b: ns[1].s, win: W[0] },
    { name: '中央値', a: ds[0], b: ds[1], win: W[1] },
    { name: '範囲', a: rs[0], b: rs[1], win: W[2] },
  ];
  const wins = W.filter((w): w is 0 | 1 => w !== null),
    all = wins.length > 0 && wins.every((w) => w === wins[0]);
  /* 「平均値も中央値も大きく、範囲が小さい」のように、1つの文にまとめる */
  const reason = (k: 0 | 1): string => {
    /* 小さいほうがよいときは、範囲もふくめて「小さい」にそろえる */
    if (!big) {
      const ws = ['平均値', '中央値', '範囲'].filter((_, i) => W[i] === k);
      return ws.length > 1 ? `${ws.join('も')}も小さい` : `${ws[0]}が小さい`;
    }
    const mm = W[0] === k && W[1] === k ? '平均値も中央値も' : W[0] === k ? '平均値が' : W[1] === k ? '中央値が' : '';
    if (!mm) return '範囲が小さい';
    return W[2] === k ? `${mm}大きく、範囲が小さい` : `${mm}大きい`;
  };
  const ans = !wins.length ? '平均値も中央値も範囲も同じなので、この記録だけでは決められない' : all ? `**${who(wins[0])}** をえらぶ。${reason(wins[0])}から` : `根拠があれば、どちらでもよい。${na} は${reason(0)}。${nb} は${reason(1)}`;
  const w0 = wins[0] ?? 0;
  /* 説明の例に使う数：差がついたもののうち、いちばん上 */
  const r0 = rows.find((r) => r.win !== null) ?? rows[0],
    tie = rows.filter((r) => r.win === null).map((r) => r.name);
  b.add([], {
    label: '表にまとめて決める',
    goal: '根拠になる数をならべて、えらぶ',
    desc: !wins.length ? 'どの数も同じ。もっと記録を集めてから決めよう' : all ? `${tie.length ? `${tie.join('と')}は同じ。${rows.filter((r) => r.win !== null).map((r) => r.name).join('と')}は、` : 'どの数を見ても、'}${who(wins[0])} のほうがよい` : 'くらべる数によって、よいほうがちがう。**何を大事にするか** で、えらび方が変わる',
    fig: scoreFig(nm, rows),
    ms: 1300,
    why: why(all ? '理由は、どう書けばいいの？' : '答えが1つに決まらなくても、いいの？', all ? '**どの数をくらべたか** と、**どちらがよいか** を書く。' : 'よい。大事なのは、**どの数を根拠にしたか** を、はっきり書くこと。', [{ fig: scoreFig(nm, rows), note: 'わくがついているのが、よいほう' }, { text: `書き方の例：「${r0.name}をくらべると、${na} は $${r0.a}$、${nb} は $${r0.b}$。${wins.length ? `だから、${who(w0)} をえらぶ` : '差がないので、もっと記録を集める'}」` }]),
    quiz: choose('えらんだ理由として、よく伝わるのは？', wins.length ? `${r0.name}をくらべると、${who(w0)} のほうがよいから` : 'どの数も同じなので、決められないから', [
      [`なんとなく、${who(w0) || na} のほうがよさそうだから`, 'だれが見てもなっとくできるように、数を使って書こう'],
      [`${na} のほうが、名前が先に書いてあるから`, 'データのどの数を根拠にするか、考えよう'],
    ]),
  });
  return b.done({ answer: ans, check: `次も同じ結果になるとは、言い切れない。記録がふえたら、もう一度、代表値と散らばりを見なおそう。`, doneGoal: '根拠をつけて、えらべた！' });
}

/* ================ グラフの目もりのトリック ================ */

export function solveAxis(p: Axis): KitSolution {
  const b = steps(),
    v = p.v.map(qnum),
    lo = qnum(p.lo),
    s = p.v.map((q) => fm(q, p.dp)),
    ls = nMx(p.lo, true),
    n = v.length,
    up = v[n - 1] > v[0];
  const [f, l] = up ? [0, n - 1] : [n - 1, 0]; /* 小さいほう・大きいほう */
  const da = qsub(p.v[f], p.lo),
    db = qsub(p.v[l], p.lo),
    see = nearM(qdiv(db, da), 1),
    real = near(qdiv(p.v[l], p.v[f]), 2);
  const pick: Record<number, Pen> = { [f]: 'a', [l]: 'b' },
    lab = Array.from({ length: n }, (_, i) => `"${i + 1}回目"`),
    zero = lo === 0,
    /* はじまりの数が小さくて、0 からかいても見た目がほとんど変わらないとき */
    alike = qnum(db) / qnum(da) / (v[l] / v[f]) < 1.15;
  /* 「もし、とちゅうから始めたら」を見せるための、きりのよいはじまり（いちばん小さい値の6割より上） */
  const min = Math.min(...v),
    low2 = [10000, 1000, 100, 10, 1, 0.1, 0.01].map((u) => Math.round(Math.floor((min * 0.95) / u) * u * 100) / 100).find((x) => x >= min * 0.6) ?? 0;
  const F0 = (m: boolean): Scene => barsFig(v, lo, { pick, labels: lab, ...(m ? { marks: [{ i: f, label: nMx(da, true) }, { i: l, label: nMx(db, true) }] } : {}) }),
    F1 = barsFig(v, 0, { pick, labels: lab });
  b.start([], { label: '問題のグラフ', goal: '見た目の印象と、じっさいの差をくらべる', desc: `$${n}$ 回の値の棒グラフ。1回目は $${s[0]}$、$${n}$ 回目は $${s[n - 1]}$`, fig: F0(false) });
  const nameL = `${l + 1}回目`,
    nameF = `${f + 1}回目`;
  if (zero) {
    b.add([], {
      label: '目もりのはじまりを見る',
      goal: '0 から始まるグラフかを確かめる',
      desc: 'たての目もりは $0$ から始まっている。だから、棒の長さが、そのまま値の大きさを表す',
      fig: F0(true),
      why: why('0 からではないグラフも、あるの？', '小さなちがいを **見やすくする** ために、とちゅうから始めることがある。', [{ play: [F1, barsFig(v, low2, { pick, labels: lab }), F1, barsFig(v, low2, { pick, labels: lab })], ms: 1500, note: `もし目もりを $${low2}$ から始めると、同じデータでも、差がこんなに大きく見える` }], '棒グラフは、ふつう $0$ から始める。とちゅうを省くときは、波線を入れて知らせる。'),
      quiz: choose('このグラフを見るとき、まず確かめる所は？', 'たての目もりが、いくつから始まるか', [
        ['棒の色', '色は、印象を変えることがあるけれど、大きさは表していないよ'],
        ['棒の本数', '本数は、くらべている回数だよ'],
      ]),
    });
    b.add(calc0(`#b{${s[l]}}÷#a{${s[f]}}${real.eq}${real.s}`), {
      label: '棒の長さをくらべる',
      goal: '棒の長さをくらべて、何倍かを求める',
      desc: `${nameL}の棒は、${nameF}の棒の${real.exact ? ' ' : 'およそ '}$${real.s}$ 倍の長さ。値も、同じ倍になっている`,
      fig: F1,
      fresh: true,
      quiz: choose(`${nameL}は、${nameF}の何倍？`, `$${s[l]}÷${s[f]}$ で求める`, [
        [`$${s[l]}-${s[f]}$ で求める`, 'それは差。「何倍か」を求めるのは、どの計算かな？'],
        [`$${s[f]}÷${s[l]}$ で求める`, `もとにするのは、どちらの値かな？ 「${nameF}の何倍」だよ`],
      ]),
    });
    const d0 = qsub(p.v[l], p.v[f]),
      pc = near(qmul(qdiv(d0, p.v[f]), Q(100)), 0);
    return b.done({
      answer: `見た目のとおり。${nameL}は、${nameF}の${real.exact ? ' ' : '約 '}$${real.s}$ 倍`,
      check: `差は $${s[l]}-${s[f]}=${nMx(d0, true)}$。もとの $${s[f]}$ の${pc.exact ? '' : '、およそ'} $${pc.s}$ ％にあたる。`,
      doneGoal: '目もりを確かめて、読みとれた！',
    });
  }
  b.add(calc0(`#b{${nMx(db, true)}}÷#a{${nMx(da, true)}}${see.eq}${see.s}`), {
    label: '棒の長さをくらべる',
    goal: '見た目では、何倍に見えるかを調べる',
    desc: `目もりは $${ls}$ から始まるので、見えている棒の長さは $${nMx(da, true)}$ と $${nMx(db, true)}$。見た目は${see.exact ? ' ' : 'およそ '}$${see.s}$ 倍`,
    fig: F0(true),
    why: why('棒の長さは、何を表しているの？', `棒の長さは「値 − 目もりのはじまり」。$${ls}$ より下が、**切りとられている**。`, [{ lines: [eq(`"${nameF}"`, `${s[f]}-${ls}=#a{${nMx(da, true)}}`, ':'), eq(`"${nameL}"`, `${s[l]}-${ls}=#b{${nMx(db, true)}}`, ':')] }]),
    quiz: choose('このグラフを見るとき、まず確かめる所は？', 'たての目もりが、いくつから始まるか', [
      ['棒の色', '色は、印象を変えることがあるけれど、大きさは表していないよ'],
      ['棒の本数', '本数は、くらべている回数だよ'],
    ]),
  });
  b.add([], {
    label: '0 からかきなおす',
    goal: '切りとられた下の部分を、もどしてみる',
    desc: `目もりを $0$ から始めると、棒の長さが、そのまま値を表す。${alike ? '見た目は、あまり変わらない' : '差は小さく見える'}`,
    fig: F1,
    ms: 2200,
    why: why('なぜ、0 からではないグラフがあるの？', '小さなちがいを **見やすくする** ため。まちがいではないけれど、差が大きく見えることに気をつけて読む。', [{ play: [F0(false), F1, F0(false), F1], ms: 1500, note: alike ? 'はじまりの数が小さいときは、印象はあまり変わらない' : '同じデータなのに、目もりのはじまりを変えるだけで、印象がこんなに変わる' }], '棒グラフは、ふつう $0$ から始める。とちゅうを省くときは、波線を入れて知らせる。'),
    quiz: choose('目もりを 0 から始めると、棒の差はどう見える？', alike ? 'ほとんど変わらない' : '小さく見える', [
      ['大きく見える', 'どの棒にも、同じ長さがつけたされるよ'],
      alike ? ['とても小さく見える', `切りとられているのは $${ls}$ だけ。つけたす長さは、短いよ`] : ['変わらない', `いまは $${ls}$ より下が、かくれているよ`],
    ]),
  });
  b.group({ label: 'じっさいの何倍かを求める', goal: '値どうしで、くらべなおす', desc: `$${s[l]}÷${s[f]}${real.eq}${real.s}$（倍）`, quiz: choose(`${nameL}は、${nameF}のじっさい何倍？`, `$${s[l]}÷${s[f]}$ で求める`, [[`$${nMx(db, true)}÷${nMx(da, true)}$ で求める`, 'それは、見えている棒の長さどうしの比だよ'], [`$${s[l]}-${s[f]}$ で求める`, 'それは差。「何倍か」を求めるのは、どの計算かな？']]) });
  b.step(calc0(`#b{${s[l]}}÷#a{${s[f]}}`), { label: '値どうしでわる', desc: `棒の長さではなく、書いてある値を使う`, fresh: true });
  b.step(real.exact ? calc(real.s) : calc0(`≒${real.s}`), { label: '計算する', desc: `じっさいは${real.exact ? ' ' : 'およそ '}$${real.s}$ 倍` });
  const pct = near(qmul(qsub(qdiv(p.v[l], p.v[f]), Q(1)), Q(100)), 0);
  return b.done({
    answer: alike ? `見た目と、あまり変わらない。見た目は${see.exact ? ' ' : '約 '}$${see.s}$ 倍、じっさいは${real.exact ? ' ' : '約 '}$${real.s}$ 倍` : `見た目ほど大きくない。${nameL}は${nameF}の${see.exact ? ' ' : '約 '}$${see.s}$ 倍に見えるけれど、じっさいは${real.exact ? ' ' : '約 '}$${real.s}$ 倍`,
    check: `差は $${s[l]}-${s[f]}=${nMx(qsub(p.v[l], p.v[f]), true)}$。もとの $${s[f]}$ の${pct.exact ? '' : '、およそ'} $${pct.s}$ ％にあたる。${alike ? '' : `大きく見えたのは、$${ls}$ より下が切りとられているから。`}`,
    doneGoal: '目もりに気づいて、読みとれた！',
  });
}

/* ================ データに合うグラフ ================ */

const whyType = (): Why =>
  why(
    '質的データと量的データは、どうちがうの？',
    '**質的データ** は種類や名前。**量的データ** は、大きさ（量）を表す数。',
    [
      { fig: typeFig(), note: '「どちらが大きい？」とくらべて、意味があるかを考える' },
    ],
    '背番号や電話番号は、数字で書かれていても **質的データ**。平均の背番号を出しても、意味がない。',
  );
export function solveGraph(p: Graph): KitSolution {
  const { tp } = p;
  return tp.kind === 'q' ? graphQual(p) : tp.kind === 's' ? graphSeries(p) : graphQuant(p);
}
const QUAL_OK = '質的データ（種類を表す）',
  QUANT_OK = '量的データ（大きさを表す）';
function graphQual(p: Graph): KitSolution {
  const { tp } = p,
    b = steps(),
    f = p.v.map((q) => q.n),
    N = f.reduce((a, x) => a + x, 0),
    names = tp.cats.slice(0, f.length);
  const t = makeTools(seeded(`${tp.v}${f.join()}`)),
    who = t.shuffle(f.flatMap((n, i) => Array.from({ length: n }, () => i)));
  const F = (as: 'cards' | 'stack' | 'bars' | 'band'): Scene => catFig(names, f, { as, who });
  const [x, y] = [names[0], names[1]];
  b.start([], { label: '集めたデータ', goal: 'どんなデータかを見て、合うグラフを決める', desc: `$${N}$ 人に「${tp.what}」をきいた。答えは「${tx(x)}」「${tx(y)}」など`, fig: F('cards') });
  b.add([], {
    label: 'データの種類を見分ける',
    goal: '大きさを表す数か、種類を表すものか',
    desc: tp.num ? `数字で書いてあるけれど、「${x}」と「${y}」の平均を出しても、意味がない。だから **質的データ**` : `「${x}」と「${y}」は、大きさでくらべられない。種類を表すので **質的データ**`,
    why: whyType(),
    quiz: choose(`「${tp.what}」は、どちらのデータ？`, QUAL_OK, [
      tp.num ? ['量的データ（数字で書いてあるから）', `「${x}」は「${y}」より多い、と言えるかな？ 数字が、名前のかわりに使われているよ`] : [QUANT_OK, `「${x}」と「${y}」で、大きいのはどちら？ と言えるかな？`],
      ['どちらでもない', '種類で分けられるか、大きさでくらべられるかを考えよう'],
    ]),
  });
  b.add(sumLines(f.map((n, i) => (i === f.length - 1 ? `${n}=${N}` : S(n)))), {
    label: '種類ごとに数える',
    goal: '同じ答えを集めて、人数を数える',
    desc: `同じ答えを1つの所に積む。合計は $${N}$ 人で、きいた人数と同じ`,
    fig: F('stack'),
    ms: 1700,
    quiz: choose('種類ごとの多さをくらべるのに、合うグラフは？', '棒グラフ', [
      ['ヒストグラム', 'ヒストグラムは、横の軸が、つながった数（階級）のときに使うよ'],
      ['折れ線グラフ', `「${x}」から「${y}」へ、変わっていくわけではないよ`],
      ['ドットプロット', '数直線にならべられるのは、大きさのある数だよ'],
    ]),
  });
  b.add([], {
    label: '棒グラフにする',
    goal: '多さを、棒の高さでくらべる',
    desc: '種類ごとに、棒を1本ずつかく。種類はつながっていないので、棒と棒の間を **あける**',
    fig: F('bars'),
    why: why('ヒストグラムとは、どこがちがうの？', '棒グラフの横は **べつべつの種類**。ヒストグラムの横は **つながった数**。だから、間をあけるか、あけないかがちがう。', [{ fig: F('bars'), note: '棒の順番を入れかえても、意味は変わらない。ヒストグラムでは、順番は変えられない' }]),
  });
  b.add([], {
    label: '割合なら帯グラフ',
    goal: '全体の中での割合を見たいとき',
    desc: '全体を $100$ ％とみて、種類ごとの割合を、帯の長さで表す。円グラフでもよい',
    fig: F('band'),
    ms: 1700,
    why: why('グラフは、どうやってえらぶの？', '**何を伝えたいか** で決める。', [{ lines: [eq('"多さをくらべる"', '"棒グラフ"', '→'), eq('"割合を見る"', '"帯グラフ・円グラフ"', '→'), eq('"変化を見る"', '"折れ線グラフ"', '→'), eq('"分布を見る"', '"ヒストグラム"', '→')] }]),
    quiz: choose('全体の中での割合を見せたいときは？', '帯グラフや円グラフ', [
      ['折れ線グラフ', '折れ線グラフは、変化のようすを見るときに使うよ'],
      ['ヒストグラム', 'ヒストグラムは、つながった数の分布を見るときに使うよ'],
    ]),
  });
  return b.done({
    answer: '質的データ。多さをくらべるなら **棒グラフ**、割合を見るなら **帯グラフ・円グラフ**',
    check: `「${x}」と「${y}」の順番を入れかえても、グラフの意味は変わらない。大きさの順が無い、種類のデータだから。`,
    doneGoal: 'データに合うグラフがえらべた！',
  });
}
function graphQuant(p: Graph): KitSolution {
  const { tp } = p,
    b = steps(),
    c = CTX.find((x) => x.v === tp.v)!,
    D: Data = dataOf(p.v, c),
    { lo, w } = autoTab(D),
    flat = qeq(nth(D, 1), nth(D, D.n));
  const a = dv(D, nth(D, 1)),
    z = dv(D, nth(D, D.n));
  b.start([], { label: '集めたデータ', goal: 'どんなデータかを見て、合うグラフを決める', desc: `$${D.n}$ ${c.n}の「${tp.what}」を調べた。1人ずつの値がある`, fig: cardsFig(D, `データ ${D.n}${c.n}分のカード`) });
  b.add([], {
    label: 'データの種類を見分ける',
    goal: '大きさを表す数か、種類を表すものか',
    desc: `${uq(c, a)}と ${uq(c, z)}なら、大きさをくらべられる。平均にも意味がある。だから **量的データ**`,
    why: whyType(),
    quiz: choose(`「${tp.what}」は、どちらのデータ？`, QUANT_OK, [
      [QUAL_OK, '大きい・小さいをくらべたり、平均を出したりできるかな？'],
      ['どちらでもない', '種類で分けられるか、大きさでくらべられるかを考えよう'],
    ]),
  });
  /* 同じ値が重なる数に合わせて、図の高さを決める（重ならないのに高いと、上が空っぽに見える） */
  const y = Math.min(120, Math.max(...counts(D).map((k) => k.ids.length)) * 12 + 36),
    d = dots(D, { y, name: `（${c.u}）` });
  b.add([], {
    label: '数直線にならべる',
    goal: '1つ1つの値を、大きさの順に見る',
    desc: '値の所に点を打ち、同じ値は上に積む。この図を **ドットプロット** という',
    fig: paper(d.els, y + 34, tx(`ドットプロット。${a} から ${z} まで`)),
    ms: 1700,
    quiz: choose('値の散らばりのようすを見るのに、合うグラフは？', 'ドットプロットやヒストグラム', [
      ['帯グラフ', '帯グラフは、全体の中での割合を見るときに使うよ'],
      ['折れ線グラフ', '時間がたって変わっていくデータかな？ べつべつの人の値だよ'],
      ['円グラフ', '円グラフは、全体の中での割合を見るときに使うよ'],
    ]),
    why: why('ドットプロットは、どんなときに使うの？', 'データの数が **少なめ** のとき。1つ1つの値が、そのまま見える。', [{ fig: paper(d.els, y + 34, 'ドットプロット'), note: 'データが多くなると、点が多すぎて見にくい。そのときは、階級に分けたヒストグラムを使う' }]),
  });
  if (!flat) {
    const T = tabOf(D, lo, w);
    b.add([], {
      label: 'ヒストグラムにする',
      goal: '階級に分けて、全体の形を見る',
      desc: `${uq(c, fm(T.lo, T.dp))}から ${uq(c, fm(T.w, T.dp))}ごとに区切って積むと、どのあたりに多いかが、ひと目で分かる`,
      fig: histFig(T, { D, solid: true, nums: true }),
      ms: 1700,
      why: why('ドットプロットと、どちらがいいの？', 'データが多いとき・全体の形を見たいときは、**ヒストグラム**。1つ1つの値を残したいときは、ドットプロット。', [{ play: [paper(d.els, y + 34, 'ドットプロット'), histFig(T, { D, num: true })], ms: 1600, note: '同じ点を、階級ごとに積みなおしただけ' }]),
    });
  }
  return b.done({
    answer: '量的データ。散らばりのようすを見るので、**ドットプロット** や **ヒストグラム** が合う',
    check: `いちばん小さい値は $${a}$、いちばん大きい値は $${z}$。大きさの順にならべられるので、数直線（横の軸）が使える。`,
    doneGoal: 'データに合うグラフがえらべた！',
  });
}
function graphSeries(p: Graph): KitSolution {
  const { tp } = p,
    b = steps(),
    v = p.v.map(qnum),
    n = v.length,
    names = tp.cats.slice(0, n),
    s = (i: number): string => fm(p.v[i], p.dp);
  const F = (as: 'cards' | 'dots' | 'line'): Scene => seriesFig(names, v, { as, u: tp.u, txt: s });
  const hi = v.indexOf(Math.max(...v)),
    lo = v.indexOf(Math.min(...v));
  b.start([], { label: '集めたデータ', goal: 'どんなデータかを見て、合うグラフを決める', desc: `「${tp.what}」を、時間の順に調べた。${names[0]}は $${s(0)}$ ${tp.u}`, fig: F('cards') });
  b.add([], {
    label: 'データの種類を見分ける',
    goal: '大きさを表す数か、種類を表すものか',
    desc: `$${s(0)}$ ${tp.u}と $${s(n - 1)}$ ${tp.u}なら、大きさをくらべられる。だから **量的データ**`,
    why: whyType(),
    quiz: choose(`「${tp.what}」は、どちらのデータ？`, QUANT_OK, [
      [QUAL_OK, '大きい・小さいをくらべられる数かな？'],
      ['どちらでもない', '種類で分けられるか、大きさでくらべられるかを考えよう'],
    ]),
  });
  b.add([], {
    label: '順番に意味があるか見る',
    goal: '時間の順に、変わっていくデータか',
    desc: `${names[0]}、${names[1]}、… と、**時間の順** にならんでいる。順番を入れかえると、変化が分からなくなる`,
    fig: F('dots'),
    ms: 1600,
    quiz: choose('時間による変化を見せたいときは、どのグラフ？', '折れ線グラフ', [
      ['ヒストグラム', 'ヒストグラムにすると、いつの値だったかが、消えてしまうよ'],
      ['円グラフ', '円グラフは、全体の中での割合を見るときに使うよ'],
      ['ドットプロット', '値の散らばりは分かるけれど、いつの値だったかが、消えてしまうよ'],
    ]),
    why: why('なぜ、ヒストグラムではだめなの？', 'ヒストグラムは「どの値がいくつあるか」だけを見る。**いつの値か** が、消えてしまう。', [{ play: [F('dots'), F('line')], ms: 1500, note: '時間の順にならべて線でつなぐと、ふえたり減ったりするようすが見える' }]),
  });
  b.add([], {
    label: '線でつなぐ',
    goal: '変化のようすを見えるようにする',
    desc: `線でつなぐと **折れ線グラフ**。いちばん高いのは${names[hi]}の $${s(hi)}$ ${tp.u}`,
    fig: F('line'),
    ms: 1600,
    why: why('線の傾きから、何が分かるの？', '線が急なほど、**変わり方が大きい**。', [{ fig: F('line'), note: '右上がりなら、ふえている。右下がりなら、減っている' }]),
  });
  return b.done({
    answer: '量的データ。時間による変化を見るので、**折れ線グラフ** が合う',
    check: `いちばん低いのは${names[lo]}の $${s(lo)}$ ${tp.u}、いちばん高いのは${names[hi]}の $${s(hi)}$ ${tp.u}。「いつ」が分かるグラフになっている。`,
    doneGoal: 'データに合うグラフがえらべた！',
  });
}
