/* 解き方その2：度数分布表から考える問題（読みとる・代表値・相対度数・累積・何番目・わからない度数）。 */
import { lcm, Q, qadd, qdecPlaces, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { LinEq } from '../../kit/algebra.ts';
import { steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, type Line } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { seg, txt, type Pen, type Scene } from '../../figure/scene.ts';
import { fixed, nMx, qnum, qround } from '../../math/num.ts';
import { apart, at, em, frameScene, histFig, pivot, settle, vline, type HistG, type HistO } from './figs.ts';
import { cumFig, middleFig, midFig, partsFig, tableFig, wholeFig, type ColKey, type TabO } from './figs2.ts';
import { classOf, cls, clsAt, clsP, cntOf, edge, edgeAt, fm, iru, K, midQ, midS, mkTab, relEq, relFmt, relS, tabMean, topCls, um, uq, type Freq, type Miss, type Pos, type Read, type Rel, type Tab } from './model.ts';
import { whyEdge } from './s-data.ts';
import { choose, cutAt, cutWhy, listT, near, nearM, sumLines, sumT } from './talk.ts';

type B = ReturnType<typeof steps>;
const S = String;
/** 度数を、上から「3、8、9」とならべた文 */
const list = (vs: readonly string[]): string => vs.map((v) => `$${v}$`).join('、');
/** 合計の行をつけた表 */
const tab = (T: Tab, o: Partial<TabO> & { cols?: ColKey[] } = {}): Scene => tableFig(T, { cols: ['f'], bars: 'f', foot: { f: S(T.N) }, ...o });
const start = (b: B, T: Tab, goal: string, desc: string, fig?: Scene, label: string = '問題の表'): void => {
  b.start([], { label, goal, desc, fig: fig ?? tab(T) });
};
const ABOUT = (T: Tab): string => `階級の幅は ${uq(T.c, fm(T.w, T.dp))}。度数の合計は $${T.N}$ ${T.c.n}。右の棒の長さは、度数を表す`;

/* ================ なぜ？（表） ================ */

/** 1人は1つの階級にだけ入るから、度数はたしてよい */
const whyAdd = (T: Tab): Why =>
  why('なぜ、度数をたすだけでいいの？', `どの${T.c.who}も、**1つの階級にだけ** 入っているから。2回数える心配がない。`, [
    { fig: tab(T), note: `上から下まで、棒はどれも別の${T.c.who}。つなげれば、そのまま${cntOf(T.c.n)}の合計になる` },
  ]);
export const whyMid = (T: Tab, i: number): Why =>
  why(
    'なぜ、階級の真ん中の値を使っていいの？',
    '表では、1つ1つの値が分からない。小さめと大きめが **うち消しあう** ので、全部が真ん中の値だとみても、大きくはずれない。',
    [{ play: [midFig(T, i, false), midFig(T, i, true)], ms: 1500, note: `真ん中より小さい分と大きい分が、だいたい同じ。だから $#d{${midS(T, i)}}$ で代表させる` }],
    `真ん中の値は **階級値**。階級の幅の $${fm(T.w, T.dp)}$ とまちがえないようにしよう。`,
  );
const whyRel = (T: Tab, i: number, F: ReturnType<typeof relFmt>): Why =>
  why(
    '相対度数は、何を表しているの？',
    '全体を **1** とみたときの、その階級の割合。全体の数がちがっても、くらべられる形になる。',
    [{ fig: wholeFig({ r: T.f[i] / T.N, all: `${T.N}"${T.c.n}"`, part: `${T.f[i]}"${T.c.n}"`, rel: relS(T.f[i], T.N, F), pen: 'c' }), note: `$${T.N}$ ${T.c.n}ぜんぶを $1$ とみると、$${T.f[i]}$ ${T.c.n}は $${relS(T.f[i], T.N, F)}$ にあたる` }],
    `わる数は、いつも **度数の合計**。階級の数の $${K(T)}$ でわらない。`,
  );

/* ================ 表やヒストグラムを読む ================ */

const mark = (v: number, label: string, pen: Pen = 'e') => (g: HistG) => vline('mk', g.x(v), g, label, pen);
/** 境目の線を引いたヒストグラム */
const cutFig = (T: Tab, v: number, label: string, o: HistO = {}): Scene => histFig(T, { nums: true, h: 214, mark: v, ...o, more: mark(v, label) });

export function solveRead(p: Read): KitSolution {
  return p.q === 'cls' || p.q === 'mid' ? readClass(p) : readCount(p);
}
function readClass(p: Read): KitSolution {
  const { T, v, q } = p,
    c = T.c,
    b = steps(),
    i = classOf(T, v),
    k = K(T),
    s = nMx(v, true),
    lo = edge(T, i),
    hi = edge(T, i + 1),
    w = fm(T.w, T.dp);
  start(b, T, '図のどこを見ればよいかを考える', `横の軸は${c.what}${c.u ? `（${c.u}）` : ''}、たての軸は度数（${c.n}）。長方形1つが、1つの階級`, histFig(T, { nums: true, h: 214 }), '表をグラフで見る');
  b.add(eq('#d{階級の幅}', `${edge(T, 1)}-${edge(T, 0).startsWith('-') ? `(${edge(T, 0)})` : edge(T, 0)}=#d{${w}}`), {
    label: '階級の幅を読む',
    goal: '横の軸の、1つの区切りの大きさを知る',
    desc: `となりの目もりとの差が、**階級の幅**。$${edge(T, 0)}$ から $${edge(T, 1)}$ までで $${w}$`,
    fig: histFig(T, { nums: true, h: 214, pick: (j) => (j === 0 ? 'd' : null), more: (g) => [seg('wd', at(g.col(0)[0], g.base - 5), at(g.col(0)[1], g.base - 5), { pen: 'd', w: 2.6, ends: '<>' })] }),
    quiz: choose('階級の幅は、どれ？', `$${w}$`, [
      [`$${k}$`, 'それは、階級の数。幅は、1つの長方形の横の長さだよ'],
      [`$${T.f[0]}$`, 'それは、はじめの階級の度数（高さ）。横の長さを見よう'],
      [`$${midS(T, 0)}$`, 'それは、はじめの階級の真ん中の値だよ'],
    ]),
  });
  const e = edgeAt(T, v);
  b.add(ctr(`${lo}≦#e{${s}}<${hi}`), {
    label: '入る階級を見つける',
    goal: `${s.replace('-', '−')} が入る階級を、図でさがす`,
    desc: e >= 0 ? `${uq(c, s)}は、ちょうど境目。「$${s}$ 以上」の、右がわの階級に入る` : `${uq(c, s)}は、$${lo}$ と $${hi}$ の間にある`,
    fig: cutFig(T, qnum(v), um(c, s), { pick: (j) => (j === i ? 'b' : null), hot: (j) => j === i }),
    why: whyEdge(T, Math.min(k - 1, Math.max(1, e > 0 ? e : i || 1))),
    quiz: choose(`${uq(c, s)}は、どの階級に入る？`, `$${cls(T, i)}$`, [
      i > 0 && [`$${cls(T, i - 1)}$`, e >= 0 ? `「$${s}$ 未満」に、$${s}$ はふくまれるかな？` : `$${s}$ は、$${lo}$ より大きいかな？`],
      i < k - 1 && [`$${cls(T, i + 1)}$`, `$${s}$ は、$${hi}$ より小さいよ`],
      [`$${T.f[i]}$ ${c.n}`, 'それは度数。きかれているのは、階級だよ'],
    ]),
  });
  if (q === 'cls') {
    const others = T.f.map((f, j) => ({ f, j })).filter((x) => x.f !== T.f[i]);
    b.add(eq('#b{度数}', `#b{${T.f[i]}}"${c.n}"`), {
      label: '度数を読む',
      goal: 'その階級の、長方形の高さを読む',
      desc: `長方形の高さが度数。この階級には $${T.f[i]}$ ${c.n}${iru(c.n)}`,
      fig: histFig(T, { nums: (j) => j === i, h: 214, pick: (j) => (j === i ? 'b' : null), dim: (j) => j !== i, more: (g) => [seg('rd', at(g.L, g.y(T.f[i])), at(g.col(i)[0], g.y(T.f[i])), { pen: 'b', w: 2, dash: true })] }),
      quiz: choose('この階級の度数は？', `$${T.f[i]}$ ${c.n}`, [
        ...others.slice(0, 2).map(({ f, j }): [string, string] => [`$${f}$ ${c.n}`, `それは「$${cls(T, j)}$」の度数だよ`]),
        [`${uq(c, w)}`, 'それは、階級の幅。高さのほうを見よう'],
      ]),
      why: why('度数は、図のどこに出ているの？', '長方形の **高さ**。横の長さ（階級の幅）は、どれも同じだから、高いほど多い。', [{ fig: histFig(T, { nums: true, h: 170, pick: (j) => (j === i ? 'b' : null) }) }]),
    });
    return b.done({ answer: `$${cls(T, i)}$ の階級。度数は $${T.f[i]}$ ${c.n}`, check: `$${s}$ は $${lo}$ 以上で、しかも $${hi}$ より小さい。ほかの階級には入らない。`, doneGoal: '入る階級が分かった！' });
  }
  const m = midS(T, i),
    pl = lo.startsWith('-') ? `(${lo})` : lo;
  b.group({
    label: '階級値を求める',
    goal: '階級の真ん中の値を求める',
    desc: `はしの2つの平均で、$(${lo}+${hi.startsWith('-') ? `(${hi})` : hi})÷2=${m}$`,
    quiz: choose(`「$${cls(T, i)}$」の階級値は、どれ？`, `$${m}$`, [
      [`$${w}$`, `$${hi}-${pl}$ は、階級の幅。階級値は、真ん中の値だよ`],
      [`$${hi}$`, 'それは、階級のはし。階級値は、真ん中の値だよ'],
      [`$${T.f[i]}$`, 'それは、その階級の度数だよ'],
      [`$${lo}$`, 'それは、階級のはし。階級値は、真ん中の値だよ'],
    ]),
  });
  const F = (label: string): Scene => histFig(T, { h: 214, pick: (j) => (j === i ? 'd' : null), dim: (j) => j !== i, more: (g) => vline('mk', g.col(i)[2], { base: g.base, top: g.top }, label, 'd') });
  b.step(calc0(`[${lo}+${hi.startsWith('-') ? `(${hi})` : hi}/2]`), { label: 'はしの2つをたして2でわる', desc: `$${lo}$ と $${hi}$ の、ちょうど真ん中の値を求める`, fig: F('階級値'), fresh: true, why: whyMid(T, i) });
  b.step(calc(`#d{${m}}`), { label: '計算する', desc: `階級値は ${uq(c, m)}`, fig: F(`階級値${m}`) });
  return b.done({ answer: uq(c, m), check: `$${lo}$ から $${m}$ までも、$${m}$ から $${hi}$ までも $${nMx(qdiv(T.w, Q(2)), true)}$。ちょうど真ん中になっている。`, doneGoal: '階級値が求められた！' });
}
/** 「20 m 以上は何人？」「何％？」 */
function readCount(p: Read): KitSolution {
  const { T, v, q } = p,
    c = T.c,
    b = steps(),
    k = K(T),
    s = nMx(v, true),
    up = q === 'ge' || q === 'pge',
    pct = q === 'pge' || q === 'plt',
    word = up ? '以上' : '未満',
    side = up ? '右' : '左';
  const e = edgeAt(T, v),
    mid = e < 0 ? classOf(T, v) : -1;
  const inc = T.f.map((_, i) => i).filter((i) => (e >= 0 ? (up ? i >= e : i < e) : up ? i > mid : i < mid)),
    out = T.f.map((_, i) => i).filter((i) => !inc.includes(i) && i !== mid);
  const sum = inc.reduce((a, i) => a + T.f[i], 0),
    max = sum + (mid >= 0 ? T.f[mid] : 0),
    fuzzy = mid >= 0 && T.f[mid] > 0;
  start(b, T, `${uTxt(c.u, s)}${word}の所だけを、数える`, `長方形の高さが、その階級の${cntOf(c.n)}（度数）。左から順に $${T.f.join('$、$')}$ ${c.n}`, histFig(T, { nums: true, h: 214 }), '表をグラフで見る');
  const lab = um(c, s);
  b.add([], {
    label: '境目に線をひく',
    goal: `${uTxt(c.u, s)}の所で、図を2つに分ける`,
    desc: mid >= 0 ? `$${s}$ は、「$${cls(T, mid)}$」の **とちゅう** にある` : `$${s}$ の目もりに線をひく。「${uq(c, s)}${word}」は、線より${side}の階級`,
    fig: cutFig(T, qnum(v), lab, { pick: (i) => (inc.includes(i) ? 'b' : i === mid ? 'e' : null) }),
    why: mid >= 0 ? why('とちゅうの階級は、なぜ数えられないの？', `表には「その階級に何${c.n}${iru(c.n)}か」だけが書いてある。**1つ1つの値は、分からない** から。`, [{ fig: midFig(T, mid, false), note: `この階級の中で、$${s}$ より右に何${c.n}${iru(c.n)}かは、表からは決められない` }]) : whyEdge(T, Math.min(k - 1, Math.max(1, e))),
    quiz: choose(`「${uq(c, s)}${word}」にあたるのは？`, mid >= 0 ? `線より${side}の階級ぜんぶと、線のある階級の一部` : `線より${side}の階級ぜんぶ`, [
      [`線より${up ? '左' : '右'}の階級ぜんぶ`, `$${s}$ より${up ? '大きい' : '小さい'}ほうは、どちらがわかな？`],
      inc.length > 1 && [`線のすぐ${side}の階級だけ`, `もっと${side}の階級の${c.who}も、「$${s}$ ${word}」だよ`],
      [`線より${side}の階級ぜんぶと、すぐ${up ? '左' : '右'}の階級`, `すぐ${up ? '左' : '右'}の階級は、$${s}$ ${up ? '未満' : '以上'}だよ`],
    ]),
  });
  const terms = inc.map((i) => S(T.f[i])),
    show = (more: boolean): Scene => cutFig(T, qnum(v), lab, { nums: (i) => inc.includes(i) || (more && i === mid), pick: (i) => (inc.includes(i) ? 'b' : more && i === mid ? 'e' : null), dim: (i) => !inc.includes(i) && !(more && i === mid) });
  const sumLine: Line | Line[] = terms.length > 1 ? sumLines([...terms.slice(0, -1), `${terms[terms.length - 1]}=#b{${sum}}`]) : calc0(`#b{${sum}}`);
  const around = up ? inc[0] - 1 : inc[inc.length - 1] + 1;
  b.add(sumLine, {
    label: '度数をたす',
    goal: mid >= 0 ? `かならず「${s}${word}」といえる分をたす`.replace('-', '−') : `線より${side}の度数を、ぜんぶたす`,
    desc: !inc.length ? `線より${side}に階級は無いので、$0$ ${c.n}` : terms.length > 1 ? `線より${side}の $${terms.length}$ つの階級をたして、$${sum}$ ${c.n}` : `線より${side}の階級は1つだけで、$${sum}$ ${c.n}`,
    fig: show(false),
    why: whyAdd(T),
    quiz: inc.length
      ? choose(`線より${side}の${cntOf(c.n)}を求める式は？`, terms.length > 1 ? `$${terms.join('+')}$` : `$${terms[0]}$ だけ`, [
          around >= 0 && around < k && around !== mid ? [`$${(up ? [S(T.f[around]), ...terms] : [...terms, S(T.f[around])]).join('+')}$`, `「$${cls(T, around)}$」は、線より${side}にあるかな？`] : null,
          terms.length > 1 ? [`$${up ? terms[0] : terms[terms.length - 1]}$ だけ`, `線のすぐ${side}だけでなく、もっと${side}の階級もあてはまるよ`] : null,
          out.length ? [`$${out.map((i) => T.f[i]).join('+')}$`, `それは、線より${up ? '左' : '右'}にある階級の合計だよ`] : null,
        ])
      : [],
  });
  if (fuzzy)
    b.add(calc0(`#b{${sum}}+#e{${T.f[mid]}}=${max}`), {
      label: `多くて何${c.n}かを考える`,
      goal: 'はっきりしない階級を、ぜんぶたしてみる',
      desc: `「$${cls(T, mid)}$」の $${T.f[mid]}$ ${c.n}が、ぜんぶ $${s}$ ${word}だったとしても、$${max}$ ${c.n}`,
      fig: show(true),
      quiz: choose(`この階級の${c.who}は、何${c.n}が $${s}$ ${word}？`, '表だけでは、はっきり決められない', [
        [`$${T.f[mid]}$ ${c.n}ぜんぶ`, `$${s}$ ${up ? '未満' : '以上'}の${c.who}も、まじっているかもしれないよ`],
        [`ちょうど半分の $${nMx(Q(T.f[mid], 2), true)}$ ${c.n}`, '真ん中にそろっているとはかぎらないよ'],
      ]),
    });
  const unit = c.n;
  if (!pct) {
    const rest = out.map((i) => S(T.f[i]));
    return b.done({
      answer: fuzzy ? `$${sum}$ ${unit}以上 $${max}$ ${unit}以下（この表だけでは、1つに決まらない）` : `$${sum}$ ${unit}`,
      check: fuzzy ? `階級の境目の $${edge(T, mid)}$ か $${edge(T, mid + 1)}$ で区切れば、はっきり数えられる。` : `線より${up ? '左' : '右'}は $${rest.length ? sumT(rest) : 0}${rest.length > 1 ? `=${T.N - sum}` : ''}$ ${unit}。合計の $${T.N}$ からひくと $${T.N}-${T.N - sum}=${sum}$。同じになった！`,
      doneGoal: fuzzy ? '分かる所まで、言えた！' : `${cntOf(unit)}が分かった！`,
    });
  }
  /* 割合（％） */
  const P = (n: number) => near(Q(n * 100, T.N), 1),
    a = P(sum),
    z = P(max);
  b.add(sumLines([...T.f.map(S).slice(0, -1), `${T.f[k - 1]}=#a{${T.N}}`]), { label: '度数の合計を求める', goal: `全体が何${c.n}かを調べる`, desc: `割合を求めるには、全体の数がいる。ぜんぶで $${T.N}$ ${c.n}`, fig: histFig(T, { nums: true, h: 214 }), fresh: true });
  b.group({
    label: '割合を求める',
    goal: '全体をもとにした割合を、％で表す',
    desc: `$${sum}÷${T.N}×100${a.eq}${a.s}$（％）`,
    quiz: choose('割合を求める式は、どれ？', `$${sum}÷${T.N}$`, [
      [`$${T.N}÷${sum || 1}$`, 'わる数と、わられる数が逆。全体の数でわるよ'],
      [`$${sum}÷${T.N - sum || 2}$`, `$${T.N - sum}$ は、残りの${cntOf(c.n)}。わるのは、全体の数だよ`],
      [`$${sum}÷${k}$`, `$${k}$ は、階級の数。わるのは、全体の${cntOf(c.n)}だよ`],
    ]),
  });
  b.step(calc0(`[#b{${sum}}/#a{${T.N}}]×100`), { label: '全体の数でわる', desc: `$${T.N}$ ${c.n}のうちの $${sum}$ ${c.n}。％にするので $100$ をかける`, fresh: true, fig: pctFig(T, sum, '"何％？"', c.n), why: why('なぜ、全体の数でわるの？', '割合は「全体を 1 とみると、どれくらいか」。だから、**もとにする量は全体** の数になる。', [{ fig: pctFig(T, sum, `${a.s}"％"`, c.n), note: `$${T.N}$ ${c.n}を $100$ ％ とみると、$${sum}$ ${c.n}は $${a.s}$ ％` }], '半分なら $50$ ％、全部なら $100$ ％。だいたいの大きさと合っているか、確かめよう。') });
  b.step(a.exact ? calc(`#b{${a.s}}`) : calc0(`≒#b{${a.s}}`), { label: '計算する', desc: a.exact ? `${uq(c, s)}${word}の${c.who}は、全体の $${a.s}$ ％` : `${cutAt(1)}して、全体の $${a.s}$ ％`, fig: pctFig(T, sum, `${a.exact ? '' : '"約"'}${a.s}"％"`, c.n) });
  if (fuzzy) b.add(calc0(`[${max}/${T.N}]×100${z.eq}${z.s}`), { label: '多いほうも求める', goal: 'はっきりしない分もふくめて求める', desc: `多くても、$${z.s}$ ％`, fresh: true });
  return b.done({
    answer: fuzzy ? `およそ $${a.s}$ ％以上 $${z.s}$ ％以下（この表だけでは、1つに決まらない）` : `${a.exact ? '' : 'およそ '}$${a.s}$ ％`,
    check: `全体の半分は $${nMx(Q(T.N, 2), true)}$ ${c.n}。$${sum}$ ${c.n}は、それより${sum * 2 > T.N ? '多い' : sum * 2 < T.N ? '少ない' : '多くも少なくもない'}ので、$50$ ％${sum * 2 > T.N ? 'より大きい' : sum * 2 < T.N ? 'より小さい' : 'になる'}。`,
    doneGoal: '割合が分かった！',
  });
}
const pctFig = (T: Tab, n: number, s: string, u: string): Scene => wholeFig({ r: n / T.N, all: `${T.N}"${u}"`, part: `${n}"${u}"`, rel: s, one: '"全体"=100"％"', pen: 'b' });
/** ただの文字の「20 m」（目的の文に使う） */
const uTxt = (u: string, s: string): string => `${s.replace('-', '−')}${/^[a-z]/i.test(u) ? ' ' : ''}${u}`;

/* ================ 表から求める（代表値・相対度数・累積） ================ */

export function solveFreq(p: Freq): KitSolution {
  switch (p.q) {
    case 'mode':
      return freqMode(p.T);
    case 'mean':
      return freqMean(p.T);
    case 'med':
      return freqMed(p.T);
    case 'rel':
      return freqRel(p.T);
    case 'cum':
      return freqCum(p.T);
    case 'crel':
      return freqCrel(p.T);
  }
}
/** 階級の真ん中に線をひいて、上に名前を書く。となりどうしの階級に線をひくときは、文字を左右にはなす */
const midLine = (T: Tab, is: readonly number[], label: (i: number) => string): Scene =>
  histFig(T, {
    h: 214,
    pick: (i) => (is.includes(i) ? 'd' : null),
    dim: (i) => !is.includes(i),
    more: (g) => {
      const lx = apart(
        is.map((i) => g.col(i)[2]),
        is.map((i) => em(label(i)) * 13.5),
      );
      return is.flatMap((i, j) => vline(`mk${i}`, g.col(i)[2], g, label(i), 'd', { lx: lx[j] }));
    },
  });

function freqMode(T: Tab): KitSolution {
  const b = steps(),
    c = T.c,
    ts = topCls(T),
    i = ts[0],
    top = T.f[i],
    k = K(T),
    many = ts.length > 1,
    m = midS(T, i),
    lo = edge(T, i),
    hi = edge(T, i + 1);
  start(b, T, '表から、いちばん多い所をさがす', ABOUT(T));
  b.add(eq('"いちばん大きい度数"', `#a{${top}}`), {
    label: 'いちばん長い棒をさがす',
    goal: '度数がいちばん大きい階級を見つける',
    desc: many ? `度数がいちばん大きいのは $${top}$ ${c.n}で、${ts.map((j) => `「$${cls(T, j)}$」`).join('と')}の $${ts.length}$ つある` : `度数がいちばん大きいのは $${top}$ ${c.n}の、「$${cls(T, i)}$」の階級`,
    fig: tab(T, { hot: Object.fromEntries(ts.map((j) => [j, 'd' as Pen])), dim: (r) => !ts.includes(r) }),
    why: why('最頻値は、表からどうやって求めるの？', '表では、1つ1つの値が分からない。そこで、**いちばん度数の大きい階級** の、真ん中の値で代表させる。', [{ fig: midLine(T, [i], (j) => midS(T, j)) }], '答えは、度数でも階級でもなく **階級値**。1つの数で答えよう。'),
    quiz: choose('最頻値を求めるには、どの階級を見る？', '度数がいちばん大きい階級', [
      ['値がいちばん大きい階級（いちばん下）', '「頻」は「たびたび起こる」という意味。多く出てくるのは、どこかな？'],
      ['表の真ん中にある階級', '真ん中の階級が、いちばん多いとはかぎらないよ'],
    ]),
  });
  b.group({
    label: '階級値を求める',
    goal: 'その階級の、真ん中の値を求める',
    desc: many ? `${ts.map((j) => `$${midS(T, j)}$`).join(' と ')} の $${ts.length}$ つ` : `$(${lo}+${hi})÷2=${m}$`,
    quiz: choose('最頻値は、どれ？', many ? ts.map((j) => `$${midS(T, j)}$`).join(' と ') : `$${m}$`, [
      [`$${top}$`, 'それは度数。最頻値は、その階級の真ん中の値だよ'],
      [`$${fm(T.w, T.dp)}$`, 'それは、階級の幅だよ'],
      many ? [`$${m}$ だけ`, `度数が $${top}$ の階級は、ほかにもあるよ`] : [`$${hi}$`, 'それは、階級のはし。真ん中の値を求めよう'],
      [`$${midS(T, Math.floor(k / 2))}$`, 'いちばん度数の大きい階級の、真ん中の値かな？'],
    ]),
  });
  const P = (x: string): string => (x.startsWith('-') ? `(${x})` : x);
  b.step(calc0(`[${lo}+${P(hi)}/2]`), { label: 'はしの2つをたして2でわる', desc: `「$${cls(T, i)}$」の真ん中の値を求める`, fig: midLine(T, ts, () => '階級値'), ms: 1600, fresh: true, why: whyMid(T, i) });
  b.step(calc(`#d{${m}}`), { label: '計算する', desc: many ? `1つめの最頻値は ${uq(c, m)}` : `最頻値は ${uq(c, m)}`, fig: midLine(T, ts, (j) => midS(T, j)) });
  ts.slice(1, 4).forEach((j, n) => b.step(calc0(`[${edge(T, j)}+${P(edge(T, j + 1))}/2]=#d{${midS(T, j)}}`), { label: `${n + 2}つめの階級値を求める`, desc: `「$${cls(T, j)}$」の真ん中の値も、最頻値になる`, fresh: true }));
  return b.done({
    answer: ts.map((j) => uq(c, midS(T, j))).join(' と '),
    check: `度数を大きい順に見ると、いちばん上は $${top}$。${many ? `$${ts.length}$ つの階級が同じ度数なので、最頻値も $${ts.length}$ つある。` : `$2$ 番目は $${Math.max(...T.f.filter((f) => f !== top), 0)}$ なので、1つに決まる。`}`,
    doneGoal: '最頻値が求められた！',
  });
}

/** 平均値の所に、つりあいの三角を置いたヒストグラム */
export const pivotFig = (T: Tab, m: number, label: string): Scene =>
  histFig(T, { h: 216, low: 10, more: (g) => [seg('mean', at(g.x(m), g.top - 2), at(g.x(m), g.base), { pen: 'e', w: 2.2, dash: true }), pivot('piv', g.x(m), g.base + 1, 'e', 8), txt('mt', at(Math.min(290, Math.max(40, g.x(m))), g.top - 12), label, { pen: 'e', bold: true, size: 13.5, box: true })] });

function freqMean(T: Tab): KitSolution {
  const b = steps(),
    c = T.c,
    k = K(T);
  const prod = T.f.map((f, i) => qmul(midQ(T, i), Q(f))),
    ps = prod.map((q) => nMx(q, true)),
    sum = prod.reduce(qadd, Q(0)),
    ss = nMx(sum, true),
    mean = tabMean(T),
    dp = Math.max(1, T.dp + 1),
    N = nearM(mean, dp);
  const P = (x: string): string => (x.startsWith('-') ? `(${x})` : x);
  /* 「17.5＋17.5＋…」と、同じ数を何回書くか（長い数や負の数のときは、1行に入るようにへらす） */
  const rep = midS(T, 0).length > 6 || midQ(T, 0).n < 0 ? 2 : midS(T, 0).length > 4 ? 3 : 4;
  start(b, T, '1つ1つの値が分からない表から、平均値を求める', ABOUT(T));
  b.add(calc0(`(${edge(T, 0)}+${P(edge(T, 1))})÷2=#d{${midS(T, 0)}}`), {
    label: '階級値を書く',
    goal: '1つ1つの値のかわりになる数を決める',
    desc: `はじめの階級の真ん中は $${midS(T, 0)}$。下の階級は、幅の $${fm(T.w, T.dp)}$ ずつふえていく`,
    fig: tab(T, { cols: ['mid', 'f'] }),
    why: whyMid(T, topCls(T)[0]),
    quiz: choose(`「$${cls(T, 0)}$」の${c.who}を、どの値とみる？`, `真ん中の $${midS(T, 0)}$`, [
      [`階級の幅の $${fm(T.w, T.dp)}$`, `幅は、階級の広さ。その階級の${c.who}の値を表してはいないよ`],
      [`いちばん小さい $${edge(T, 0)}$`, '全部がいちばん小さい値だとすると、平均が小さくなりすぎるよ'],
      [`度数の $${T.f[0]}$`, `度数は、その階級にいくつ入っているかの数だよ`],
    ]),
  });
  b.group({
    label: '階級値×度数を求める',
    goal: '階級ごとに、値の合計を見つもる',
    desc: '階級ごとに「階級値 × 度数」を計算して、表に書きこむ',
    quiz: choose('「階級値×度数」は、何を表している？', `その階級の${c.who}の、値の合計（およそ）`, [
      [`その階級の${c.who}の、平均値`, '1つ分の値に、個数をかけているよ。何が求められるかな？'],
      ['その階級の、度数の合計', '度数に、値をかけているよ。人数や個数ではないね'],
    ]),
  });
  T.f.forEach((f, i) =>
    b.step(calc0(`#d{${midS(T, i)}}×#a{${f}}=${ps[i]}`), {
      label: `${i + 1}つめの階級`,
      desc: f ? `${uq(c, midS(T, i))}の${c.who}が $${f}$ ${c.n}${iru(c.n)}とみて、合計は $${ps[i]}$` : '度数が $0$ なので、合計も $0$',
      fig: tab(T, { cols: ['mid', 'f', 'mf'], fill: { mf: i + 1 }, hot: { [i]: 'd' } }),
      fresh: true,
      ...(i === 0
        ? {
            why: why('なぜ、度数をかけるの？', `同じ値の${c.who}が何${c.n}も${iru(c.n)}ので、**その回数だけたす** かわりに、かけ算をする。`, [
              { lines: ctr(f > 1 ? `${Array.from({ length: Math.min(f, rep) }, (_, j) => (j ? P(midS(T, 0)) : midS(T, 0))).join('+')}${f > rep ? '+…' : ''}=${midS(T, 0)}×${f}` : `${midS(T, 0)}×${f}=${ps[0]}`), note: `$${midS(T, 0)}$ が $${f}$ 個分` },
              { text: '度数をかけないで階級値だけをたすと、多い階級も少ない階級も、同じ重さになってしまう。' },
            ], `階級値の合計を、階級の数の $${k}$ でわるのは、よくあるまちがい。`),
          }
        : {}),
    }),
  );
  b.add(sumLines([...ps.slice(0, -1), ps[k - 1]].map((x, i, a) => (i === a.length - 1 ? `${P(x)}=${ss}` : x))), {
    label: 'ぜんぶたす',
    goal: '全体の、値の合計を求める',
    desc: `階級ごとの合計を、ぜんぶたすと $${ss}$`,
    fig: tab(T, { cols: ['mid', 'f', 'mf'], foot: { f: S(T.N), mf: ss } }),
    fresh: true,
  });
  b.group({
    label: '度数の合計でわる',
    goal: '合計を、全体の数でわって、ならす',
    desc: `$${ss}÷${T.N}${N.eq}${N.s}$`,
    quiz: choose(`合計の $${ss}$ を、何でわる？`, `度数の合計の $${T.N}$`, [
      k !== T.N && [`階級の数の $${k}$`, `値をたしたのは $${T.N}$ ${c.n}分。階級の数ではないよ`],
      [`階級の幅の $${fm(T.w, T.dp)}$`, '幅は、平均を求めるわり算には使わないよ'],
      [`いちばん大きい度数の $${Math.max(...T.f)}$`, `全体は、何${c.n}かな？`],
    ]),
  });
  b.step(calc0(`[${ss}/#a{${T.N}}]`), { label: 'わり算の式にする', desc: '平均値 ＝（階級値×度数の合計）÷（度数の合計）', fresh: true, why: why('なぜ、階級の数でわらないの？', `平均は「**1${c.n}あたり**」の値。だから、**全体の${cntOf(c.n)}** でわる。`, [{ fig: tab(T, { cols: ['mid', 'f', 'mf'], foot: { f: S(T.N), mf: ss } }), note: `合計の $${ss}$ は、$${T.N}$ ${c.n}分の値をたしたもの` }], k === T.N ? undefined : qnum(mean) * (T.N / k) > qnum(T.lo) + qnum(T.w) * k ? `$${ss}÷${k}$ とすると、とても大きな数になって、表の範囲をこえてしまう。` : `階級の数の $${k}$ でわっても、1${c.n}あたりの値にはならない。`) });
  const last = pivotFig(T, qnum(mean), `平均値${N.s}`),
    b0 = b.figure ?? last;
  b.step(N.exact ? calc(`#e{${N.s}}`) : calc0(`≒#e{${N.s}}`), { label: 'わり算を計算する', desc: N.exact ? `平均値は ${uq(c, N.s)}。ヒストグラムが、つりあう所になる` : cutWhy(mean, dp), fig: last, ...(b.figure ? { tween: settle(b0, (u) => frameScene(b0, last, u), 0.3, 0.2) } : {}), ms: 1900 });
  /* べつの方法で確かめる：平均値より小さいほうのずれと、大きいほうのずれが、つりあうか（図のてんびんと同じこと） */
  const less = T.f.reduce((s, f, i) => (qnum(midQ(T, i)) < qnum(mean) ? qadd(s, qmul(qsub(mean, midQ(T, i)), Q(f))) : s), Q(0)),
    G = near(less, 2);
  return b.done({
    answer: `${N.exact ? '' : 'およそ '}${uq(c, N.s)}`,
    check: less.n ? `「平均値との差×度数」を、平均値より小さい階級でたすと${G.exact ? ' ' : '約 '}$${G.s}$。大きい階級でたしても${G.exact ? ' ' : '約 '}$${G.s}$。左右がつりあっている！` : `データは1つの階級だけに入っているので、平均値は、その階級値と同じになる。`,
    doneGoal: '表から平均値が求められた！',
  });
}

/** 累積度数を、階級ごとに順にたす手。upto 番の階級まで（1 から数える）。rest なら、3つめからはまとめて1手 */
function stair(b: B, T: Tab, upto: number, o: { fig: (j: number) => Scene; why?: Why; rest?: boolean }): void {
  const c = T.c;
  for (let j = 0; j < upto; j++) {
    if (o.rest && j === 2 && upto > 3) {
      b.step(sumLines(T.f.slice(2, upto).map((f, i) => (i === 0 ? `#b{${T.cum[1]}}+${f}` : S(f))).map((x, i, a) => (i === a.length - 1 ? `${x}=#b{${T.cum[upto - 1]}}` : x))), { label: '残りも同じようにたす', desc: `1つ前の合計に、度数を1つずつたしていく。$${T.cum.slice(2, upto).join('$、$')}$`, fig: o.fig(upto), fresh: true, ms: 1500 });
      return;
    }
    b.step(j === 0 ? calc0(`#b{${T.f[0]}}`) : calc0(`#b{${T.cum[j - 1]}}+#a{${T.f[j]}}=#b{${T.cum[j]}}`), {
      label: `${j + 1}つめの階級まで`,
      desc: j === 0 ? `いちばん上の階級は、度数がそのまま合計になる` : `${uq(c, edge(T, j + 1))}未満は、ぜんぶで $${T.cum[j]}$ ${c.n}`,
      fig: o.fig(j + 1),
      ...(j === 0 ? { fresh: true } : {}),
      ...(j === Math.min(1, upto - 1) && o.why ? { why: o.why } : {}),
    });
  }
}
const whyCum = (T: Tab): Why => {
  const j = Math.min(2, K(T) - 1);
  return why(
    '累積度数は、何が便利なの？',
    `いちばん小さい階級から **そこまでの合計** なので、「○○ 未満は何${T.c.n}？」に、すぐ答えられる。`,
    [{ fig: tab(T, { cols: ['f', 'cum'], bars: 'stair', hot: { [j]: 'b' } }), note: `次の棒を、前の棒の続きからかいた図。${uq(T.c, edge(T, j + 1))}未満は、$${T.cum[j]}$ ${T.c.n}まで進んでいる` }],
    'その階級だけの度数と、まちがえないようにしよう。',
  );
};

function freqMed(T: Tab): KitSolution {
  const b = steps(),
    c = T.c,
    N = T.N,
    h = Math.floor(N / 2),
    odd = N % 2 === 1,
    ks = odd ? [h + 1] : [h, h + 1],
    cl = ks.map((x) => clsAt(T, x)),
    i = cl[cl.length - 1],
    split = !odd && cl[0] !== cl[1],
    k = K(T);
  const cut = { at: odd ? h + 0.5 : h, label: odd ? `"${h + 1}番目"` : `"${h}・${h + 1}番目"` };
  start(b, T, '真ん中の値が、どの階級にあるかをさがす', ABOUT(T));
  b.add(odd ? calc0(`(${N}+1)÷2=#e{${h + 1}}`) : calc0(`${N}÷2=#e{${h}}`), {
    label: '真ん中は何番目か',
    goal: '小さい順にならべたときの、真ん中の番号を知る',
    desc: odd ? `$${N}$ ${c.n}の真ん中は、小さいほうから $${h + 1}$ 番目` : `$${N}$ ${c.n}の真ん中は、小さいほうから $${h}$ 番目と $${h + 1}$ 番目の2つ`,
    fig: tab(T, { bars: 'stair', upto: 0, cut }),
    why: why('なぜ、真ん中の「番号」から考えるの？', '中央値は、小さい順にならべた **真ん中の値**。表では値がならんでいないので、何番目かを手がかりにする。', [{ fig: middleFig(N, c.n), note: `$${N}$ ${c.n}を小さい順にならべた図。前とうしろが、同じ数になる所が真ん中` }]),
    quiz: choose(`$${N}$ ${c.n}の真ん中は、何番目？`, odd ? `$${h + 1}$ 番目` : `$${h}$ 番目と $${h + 1}$ 番目`, [
      odd ? [`$${h}$ 番目`, `前に $${h - 1}$ ${c.n}、うしろに $${h + 1}$ ${c.n}。同じ数になっていないよ`] : [`$${h}$ 番目だけ`, `前に $${h - 1}$ ${c.n}、うしろに $${h}$ ${c.n}。同じ数になっていないよ`],
      [`$${Math.ceil(k / 2)}$ 番目`, `$${k}$ は、階級の数。ならべるのは $${N}$ ${c.n}のデータだよ`],
      odd ? [`$${h + 1}$ 番目と $${h + 2}$ 番目`, '全体の数は奇数だから、真ん中は1つに決まるよ'] : [`$${h + 1}$ 番目だけ`, `前に $${h}$ ${c.n}、うしろに $${h - 1}$ ${c.n}。同じ数になっていないよ`],
    ]),
  });
  const midC = Math.floor(k / 2);
  b.group({
    label: '小さい階級からたす',
    goal: `${ks.join('番目と ')}番目が、どの階級に出てくるか`,
    desc: `上から順に度数をたしていくと、「$${cls(T, i)}$」で $${T.cum[i]}$ ${c.n}になる`,
    quiz: choose('中央値が入る階級は、どうやってさがす？', '小さい階級から、度数を順にたしていく', [
      [`上から $${midC + 1}$ つめの、真ん中の階級をえらぶ`, '階級の真ん中と、データの真ん中は、ちがうことが多いよ'],
      ['度数がいちばん大きい階級をえらぶ', 'それは、最頻値のさがし方だよ'],
    ]),
  });
  stair(b, T, i + 1, { fig: (j) => tab(T, { cols: ['f', 'cum'], bars: 'stair', fill: { cum: j }, upto: j, hot: { [j - 1]: 'b' }, cut }), why: whyCum(T) });
  const before = i > 0 ? T.cum[i - 1] : 0;
  b.add(split ? [ctr(`#e{${h}}'番目' → ${T.cum[cl[0]]}"${c.n}まで"`), ctr(`#e{${h + 1}}'番目' → ${T.cum[i]}"${c.n}まで"`)] : ctr(`${before}<#e{${ks.join(",'\u00a0'")}}≦${T.cum[i]}`), {
    label: '真ん中がある階級を決める',
    goal: '番号と、たした度数を見くらべる',
    desc: split ? `$${h}$ 番目は「$${cls(T, cl[0])}$」、$${h + 1}$ 番目は「$${cls(T, i)}$」。真ん中の2つが、ちがう階級に分かれている` : before ? `$${before}$ 番目までは、前の階級。$${before + 1}$ 番目から $${T.cum[i]}$ 番目までが「$${cls(T, i)}$」` : `$1$ 番目から $${T.cum[i]}$ 番目までが「$${cls(T, i)}$」`,
    fig: tab(T, { cols: ['f', 'cum'], bars: 'stair', fill: { cum: i + 1 }, upto: i + 1, hot: Object.fromEntries([...new Set(cl)].map((x) => [x, 'e' as Pen])), cut }),
    fresh: true,
    why: why('表からは、なぜ中央値が1つの数で出ないの？', '表には、階級ごとの度数だけが書いてある。その階級の中で、**どの値か** までは分からない。', [{ fig: midFig(T, i, false), note: `$${ks[ks.length - 1]}$ 番目は、この中のどこかに${iru(c.n)}` }], split ? undefined : `1つの数で答えるときは、その階級の階級値 $${midS(T, i)}$ を使うことがある。`),
    quiz: split
      ? choose('真ん中の2つは、同じ階級にある？', `ちがう階級に分かれている`, [
          [`どちらも「$${cls(T, cl[0])}$」`, `そこまでの合計は $${T.cum[cl[0]]}$ ${c.n}。$${h + 1}$ 番目は、入っているかな？`],
          [`どちらも「$${cls(T, i)}$」`, `その階級は、$${before + 1}$ 番目から始まるよ`],
        ])
      : /* 答えの階級は、前の手でもう見えている。だから、えらんだ「わけ」をきく */
        choose(`真ん中が「$${cls(T, i)}$」にあると、なぜいえる？`, `たした合計が、ここではじめて $${ks[ks.length - 1]}$ にとどくから`, [
          [`たした合計が、$${ks[ks.length - 1]}$ にいちばん近いから`, NEAR(c.who)],
          ['度数がいちばん大きい階級だから', 'それは、最頻値のさがし方だよ'],
          ['表の真ん中にある階級だから', '階級の真ん中と、データの真ん中は、ちがうことが多いよ'],
        ]),
  });
  /* 大きいほうから数えて、同じ階級に出てくるかを見る */
  const back: number[] = [];
  for (let j = k - 1, s = 0; j >= i; j--) back.push((s += T.f[j]));
  return b.done({
    answer: split ? `真ん中の $${h}$ 番目は「$${cls(T, cl[0])}$」、$${h + 1}$ 番目は「$${cls(T, i)}$」に分かれる。中央値は、${i - cl[0] > 1 ? `その間の $${edge(T, cl[0] + 1)}$ から $${edge(T, i)}$ のあたり` : `およそ境目の $${edge(T, i)}$ のあたり`}` : `$${cls(T, i)}$ の階級`,
    check: split ? `「$${edge(T, i)}$ 未満」がちょうど半分の $${h}$ ${c.n}、「$${edge(T, i)}$ 以上」も $${N - h}$ ${c.n}。` : `大きいほうから数えると、$${h + (odd ? 1 : 0)}$ 番目。${back.length > 1 ? `下の階級から ${listT(back.map(S), 5)} とたしていくと、` : ''}同じ階級に出てくる。`,
    doneGoal: split ? '真ん中の場所が分かった！' : '中央値の入る階級が分かった！',
  });
}

function freqRel(T: Tab): KitSolution {
  const b = steps(),
    c = T.c,
    k = K(T),
    F = relFmt(T.f, T.N),
    rs = T.f.map((f) => relS(f, T.N, F)),
    i0 = topCls(T)[0] === 0 && k > 1 ? 1 : 0;
  start(b, T, '全体を 1 とみたときの、階級ごとの割合を求める', ABOUT(T));
  b.add(sumLines(T.f.map((f, i) => (i === k - 1 ? `${f}=#a{${T.N}}` : S(f)))), {
    label: '度数の合計を求める',
    goal: 'もとにする「全体の数」を知る',
    desc: `度数をぜんぶたすと $${T.N}$ ${c.n}。この数で、それぞれの度数をわる`,
    fig: tab(T, { cols: ['f'], hot: { [k]: 'a' } }),
    quiz: choose('相対度数を求めるとき、何でわる？', `度数の合計の $${T.N}$`, [
      k !== T.N && [`階級の数の $${k}$`, `全体は何${c.n}かな？ 割合は、全体の数をもとにするよ`],
      [`いちばん大きい度数の $${Math.max(...T.f)}$`, '全体を $1$ とみるので、わるのは全体の数だよ'],
    ]),
  });
  const f = T.f[i0],
    cum0 = relS(T.cum[i0], T.N, F);
  b.group({
    label: '度数を合計でわる',
    goal: '階級ごとに、全体の何倍にあたるかを求める',
    desc: `相対度数 ＝ その階級の度数 ÷ 度数の合計。どの階級も $${T.N}$ でわる`,
    quiz: choose(`「$${cls(T, i0)}$」の相対度数は、どれ？`, `$${rs[i0]}$`, [
      [`$${f}$`, 'それは度数。相対度数は、全体の数でわった値だよ'],
      f && f !== T.N ? [`$${near(Q(T.N, f), 1).s}$`, `$${T.N}÷${f}$ になっているよ。わる数は、どちらだったかな？`] : null,
      f && Q(f, T.N).n * 10 < Q(f, T.N).d * 10 ? [`$${fixed(qmul(Q(f, T.N), Q(10)), 1)}$`, '小数点の位置を、確かめよう。全体の半分より多いか少ないかで、見当がつくよ'] : null,
      i0 > 0 ? [`$${cum0}$`, 'それは、その階級までをぜんぶ合わせた割合だよ'] : null,
    ]),
  });
  T.f.forEach((x, i) => {
    const ok = relEq(x, T.N, F);
    b.step(calc0(`[#a{${x}}/${T.N}]${ok ? '=' : '≒'}#c{${rs[i]}}`), {
      label: `${i + 1}つめの階級`,
      desc: i === 0 ? (ok ? `度数の $${x}$ を、合計の $${T.N}$ でわる。$${T.N}$ ${c.n}のうちの $${x}$ ${c.n}の割合` : `$${x}÷${T.N}$ は${qdecPlaces(Q(x, T.N)) < 0 ? 'わり切れない' : 'けたが長くつづく'}ので、${cutAt(F.dp)}する`) : ok ? `$${T.N}$ ${c.n}のうち $${x}$ ${c.n}の割合は $${rs[i]}$` : `$${x}÷${T.N}$ を、小数第${F.dp}位まで求める`,
      fig: tab(T, { cols: ['f', 'rel'], fill: { rel: i + 1 }, hot: { [i]: 'c' } }),
      fresh: true,
      ...(i === 0 ? { why: whyRel(T, i0, F) } : {}),
    });
  });
  const tot = rs.reduce((s, r) => qadd(s, rDec(r)), Q(0)),
    one = qeq(tot, Q(1)),
    ts = fixed(tot, F.dp);
  b.add(sumLines(rs.map((r, i) => (i === k - 1 ? `${r}=#c{${ts}}` : r))), {
    label: '合計が 1 か確かめる',
    goal: '計算まちがいが無いかを見る',
    desc: one ? '相対度数の合計は $1$。全体を $1$ とみたので、ぴったり合う' : `合計が $${ts}$ になった。四捨五入した数をたしたための、小さなずれ`,
    fig: tab(T, { cols: ['f', 'rel'], foot: { f: S(T.N), rel: one ? ts : `1` } }),
    fresh: true,
    why: one
      ? why('なぜ、合計が 1 になるの？', '全体の数を、**全体の数でわった** のと同じになるから。', [{ lines: ctr(`[${T.f.length <= 7 && T.f.join('+').length + 2 * String(T.N).length < 28 ? T.f.join('+') : `${T.f.slice(0, 2).join('+')}+…+${T.f[k - 1]}`}/${T.N}]=[${T.N}/${T.N}]=1`), note: '同じ分母の分数をたすと、分子は度数の合計になる' }], '合計が $1$ から大きくずれたら、どこかで計算をまちがえている。')
      : why(`合計が ${ts} でも、だいじょうぶ？`, 'だいじょうぶ。**四捨五入で、少しずつふえたり減ったり** したずれが、合計に出ただけ。', [{ lines: T.f.map((x, i) => ({ x, i })).filter(({ x }) => !relEq(x, T.N, F)).slice(0, 3).map(({ x, i }) => eq(`[${x}/${T.N}]`, `${longDec(x, T.N)}→${rs[i]}`)), note: 'もとの分数のままたせば、ちょうど $1$ になる' }, { text: '表の合計の欄には、$1$ と書いておく。' }], 'ずれが $0.02$ より大きいときは、わり算を見なおそう。'),
    quiz: choose('相対度数を、ぜんぶたすといくつになる？', '$1$（四捨五入で、少しずれることもある）', [
      [`$${T.N}$`, 'それは、度数の合計。相対度数は、全体を $1$ とみた割合だよ'],
      ['$100$', '％で表したときの合計だよ。小数の割合では、いくつかな？'],
    ]),
  });
  return b.done({
    answer: `上から順に ${list(rs)}`,
    check: `いちばん度数の大きい「$${cls(T, topCls(T)[0])}$」が、相対度数もいちばん大きい（$${rs[topCls(T)[0]]}$）。大きさの順は、度数と同じになる。`,
    doneGoal: '相対度数が求められた！',
  });
}
/** 小数の文字 → 有理数 */
const rDec = (s: string): Rat => {
  const k = (s.split('.')[1] ?? '').length;
  return Q(Math.round(Number(s) * 10 ** k), 10 ** k);
};
/** 0.2666… のような、とちゅうまでの小数 */
const longDec = (a: number, n: number): string => {
  const x = Math.floor((a * 10000) / n) / 10000;
  return `${x.toFixed(4)}…`;
};

function freqCum(T: Tab): KitSolution {
  const b = steps(),
    c = T.c,
    k = K(T),
    j = Math.min(2, k - 1);
  const F = (n: number): Scene => tab(T, { cols: ['f', 'cum'], bars: 'stair', fill: { cum: n }, upto: n, hot: { [n - 1]: 'b' } });
  start(b, T, 'いちばん上の階級から、そこまでの合計を求める', ABOUT(T), tab(T, { bars: 'stair', upto: 0 }));
  b.group({
    label: '上から順にたす',
    goal: 'いちばん小さい階級から、度数をたしていく',
    desc: `1つ前までの合計に、その階級の度数をたす。${list(T.cum.map(S))} となる`,
    quiz: choose(`「$${cls(T, j)}$」までの累積度数は？`, `$${T.cum[j]}$`, [
      [`$${T.f[j]}$`, 'それは、その階級だけの度数。いちばん上の階級から、ぜんぶたすよ'],
      [`$${T.cum[j] - T.f[0]}$`, 'いちばん上の階級を、たし忘れていないかな？'],
      [`$${T.cum[j - 1]}$`, 'その階級の度数も、たそう'],
      [`$${T.N - T.cum[j]}$`, 'それは、その階級より下の合計だよ'],
    ]),
  });
  stair(b, T, k, { fig: F, why: whyCum(T) });
  b.add(ctr(`#b{${T.cum[k - 1]}}=#a{${T.N}}`), {
    label: '最後を合計とくらべる',
    goal: 'たしまちがいが無いかを確かめる',
    desc: `いちばん下の累積度数は、度数の合計の $${T.N}$ と同じになる`,
    fig: tab(T, { cols: ['f', 'cum'], bars: 'stair', hot: { [k - 1]: 'b' } }),
    fresh: true,
    why: why('なぜ、最後が合計と同じになるの？', `いちばん下の階級までたすと、**ぜんぶの${c.who}** をたしたことになるから。`, [{ fig: tab(T, { cols: ['f', 'cum'], bars: 'stair' }), note: 'いちばん下の棒の右はしが、全体の合計' }]),
    quiz: choose('いちばん下の累積度数は、何と同じになる？', '度数の合計', [
      ['いちばん下の階級の度数', 'いちばん上から、ぜんぶたしてきた数だよ'],
      ['$1$', 'それは、累積相対度数（割合）のときだよ'],
    ]),
  });
  /* 5. グラフ：表の階段の棒を立てて、段の右上の角を結ぶ */
  const v = uq(c, edge(T, j + 1));
  b.group({
    label: 'グラフに表す',
    goal: '累積度数のふえ方を、目で見る',
    desc: `段を積み上げて、右はしの点を結ぶ。${v}未満は $${T.cum[j]}$ ${c.n}だと、グラフからも読める`,
    quiz: choose('累積度数の点は、階級のどこに打つ？', '階級の右はし', [
      ['階級の真ん中', `それは、度数折れ線のとき。累積度数は、階級の **終わりまで** 数えた合計だよ`],
      ['階級の左はし', '左はしでは、まだその階級の分を数えていないよ'],
    ]),
  });
  b.step([], { label: '段を積み上げる', desc: '表の階段の棒を、立てる。1つの段の高さが度数、いちばん下から段の上までが累積度数', fig: cumFig(T), ms: 1800 });
  b.step([], {
    label: '右はしの点を結ぶ',
    desc: `$${edge(T, j + 1)}$ から上へ進んで、左を見ると $${T.cum[j]}$ ${c.n}。「${v}未満」の${cntOf(c.n)}が読める`,
    fig: cumFig(T, { line: 'full', read: j }),
    ms: 1500,
    why: why('なぜ、右はしに点を打つの？', '累積度数は、その階級の **終わりまで** を、ぜんぶ数えた合計だから。', [
      { fig: cumFig(T, { line: 'full', read: j, h: 190 }), note: `「${v}未満は $${T.cum[j]}$ ${c.n}」だから、点は $${edge(T, j + 1)}$ の真上に打つ` },
      { text: `線の傾きが急な所ほど、その階級の度数が多い。いちばん急なのは「$${cls(T, topCls(T)[0])}$」。` },
    ], '真ん中に点を打つのは、**度数折れ線** のとき。まちがえないようにしよう。'),
  });
  return b.done({
    answer: `上から順に ${list(T.cum.map(S))}`,
    check: `表の1つ上の数との差をとると、もとの度数にもどる。たとえば $${T.cum[j]}-${T.cum[j - 1]}=${T.f[j]}$ は、「$${cls(T, j)}$」の度数。`,
    doneGoal: '累積度数が求められた！',
  });
}

function freqCrel(T: Tab): KitSolution {
  const b = steps(),
    c = T.c,
    k = K(T),
    F = relFmt(T.cum, T.N),
    cs = T.cum.map((x) => relS(x, T.N, F)),
    j = Math.min(1, k - 1);
  const Fr = relFmt(T.f, T.N);
  start(b, T, 'いちばん上の階級から、そこまでの割合を求める', ABOUT(T), tab(T, { bars: 'stair', upto: 0 }));
  b.group({
    label: '累積度数を求める',
    goal: 'まず、そこまでの合計を出しておく',
    desc: `上から順にたして、${list(T.cum.map(S))}`,
    quiz: choose('累積度数は、どうやって求める？', '上の階級から、度数を順にたしていく', [
      ['その階級の度数を、そのまま書く', 'それは、ただの度数。「累積」は、つみ重ねるという意味だよ'],
      ['下の階級から、順にたしていく', 'ふつうは、いちばん小さい階級からたすよ'],
    ]),
  });
  stair(b, T, k, { rest: true, fig: (n) => tab(T, { cols: ['f', 'cum'], bars: 'stair', fill: { cum: n }, upto: n, hot: { [n - 1]: 'b' } }), why: whyCum(T) });
  b.group({
    label: '合計でわる',
    goal: 'そこまでの合計が、全体のどれだけかを求める',
    desc: `累積度数を、度数の合計の $${T.N}$ でわる`,
    quiz: choose(`「$${cls(T, j)}$」までの累積相対度数は？`, `$${cs[j]}$`, [
      [`$${relS(T.f[j], T.N, Fr)}$`, 'それは、その階級だけの相対度数。上の階級の分も合わせよう'],
      [`$${T.cum[j]}$`, 'それは累積度数。割合にするには、全体の数でわろう'],
      k > 2 && [`$${cs[j + 1]}$`, '1つ下の階級まで、たしていないかな？'],
    ]),
  });
  T.cum.forEach((x, i) => {
    const ok = relEq(x, T.N, F);
    const last = i === k - 1;
    b.step(calc0(`[#b{${x}}/${T.N}]${ok ? '=' : '≒'}#c{${cs[i]}}`), {
      label: `${i + 1}つめまでの割合`,
      desc: last ? '最後は、全体を全体でわるので $1$' : `${uq(c, edge(T, i + 1))}未満が、全体の $${cs[i]}$（$${near(Q(x * 100, T.N), 1).s}$ ％）${ok ? '' : `。${cutAt(F.dp)}した`}`,
      fig: tab(T, { cols: ['f', 'cum', 'crel'], bars: 'stair', fill: { crel: i + 1 }, hot: { [i]: 'c' } }),
      fresh: true,
      ...(i === 0
        ? {
            why: why('累積相対度数は、何が便利なの？', `「○○ 未満は、全体の何％？」が、**すぐ分かる**。${cntOf(c.n)}のちがう2つを、くらべることもできる。`, [{ fig: tab(T, { cols: ['f', 'cum', 'crel'], bars: 'stair', hot: { [Math.floor(k / 2)]: 'c' } }), note: `${uq(c, edge(T, Math.floor(k / 2) + 1))}未満は、全体の $${cs[Math.floor(k / 2)]}$` }], '相対度数を四捨五入してからたすと、最後が $1$ にならないことがある。**累積度数を求めてからわる** と、ずれない。'),
          }
        : {}),
    });
  });
  return b.done({
    answer: `上から順に ${list(cs)}`,
    check: `最後が $1$ になっている。また、${T.cum.some((x) => x * 2 === T.N) ? '$0.5$ にちょうどとどく' : '$0.5$ をはじめてこえる'}「$${cls(T, T.cum.findIndex((x) => x * 2 >= T.N))}$」${T.cum.some((x) => x * 2 === T.N) ? 'の終わりのあたり' : ''}に、真ん中の${c.who}が${iru(c.n)}。`,
    doneGoal: '累積相対度数が求められた！',
  });
}

/** 「合計がいちばん近い階級」をえらんだときの一言。じっさいによくあるまちがい */
const NEAR = (who: string): string => `近いかどうかではないよ。その${who}を、もう数え終わったかどうかを見よう`;

/* ================ 何番目・何％の位置 ================ */

export function solvePos(p: Pos): KitSolution {
  const { T, side, by } = p,
    c = T.c,
    b = steps(),
    k = K(T),
    low = side === 's',
    from = low ? '小さい' : '大きい';
  const ord = T.f.map((_, i) => (low ? i : k - 1 - i));
  const acc: number[] = [];
  ord.forEach((i, j) => acc.push((acc[j - 1] ?? 0) + T.f[i]));
  const n = nMx(p.n, true),
    target = by === 'n' ? p.n : qdiv(qmul(p.n, Q(T.N)), Q(100));
  const hit = acc.findIndex((a) => qnum(Q(a)) >= qnum(target)),
    i = ord[hit];
  const F = relFmt(acc, T.N),
    rs = acc.map((x) => relS(x, T.N, F)),
    goalR = nMx(qdiv(p.n, Q(100)), true);
  const heads: Partial<Record<ColKey, string>> = low ? {} : { cum: '下から合計', crel: '下から割合' };
  const step = (r: number): number => (low ? r : k - 1 - r);
  const fig = (nc: number, nr: number | null, hot?: number, cut: boolean = true): Scene =>
    tab(T, {
      cols: nr === null ? ['f', 'cum'] : ['f', 'cum', 'crel'],
      heads,
      bars: 'stair',
      from: low ? 's' : 'l',
      upto: nc,
      cell: (key, r) => (key === 'cum' ? (step(r) < nc ? S(acc[step(r)]) : null) : key === 'crel' ? (step(r) < (nr ?? 0) ? rs[step(r)] : null) : undefined),
      ...(hot === undefined ? {} : { hot: { [ord[hot]]: hot === hit ? 'e' : 'b' } }),
      ...(cut ? { cut: { at: by === 'n' ? qnum(p.n) - 0.5 : qnum(target), label: by === 'n' ? `"${n}番目"` : `${n}％` } } : {}),
    });
  const top = low ? '上' : '下',
    word = low ? c.small : c.big;
  start(b, T, by === 'n' ? `${from}ほうから ${n}番目が、どの階級かを調べる` : `${from}ほうから ${n}％の位置が、どの階級か調べる`, `${word === from ? '' : `「${word}ほう」は、値が${from}ほう。`}表の、いちばん${top}の階級から数えていく。合計は $${T.N}$ ${c.n}`, tab(T, { bars: 'stair', from: low ? 's' : 'l', upto: 0 }));
  b.group({
    label: `${from}ほうからたす`,
    goal: `${from}階級から順に、合計を出していく`,
    desc: by === 'n' ? `「$${cls(T, i)}$」までたすと $${acc[hit]}$ ${c.n}。$${n}$ 番目が、この中に入る` : `${top}の階級から順にたして、${list(acc.map(S))}`,
    quiz: choose(`${from}ほうから数えるには、どの階級から始める？`, `いちばん${top}の「$${cls(T, ord[0])}$」`, [
      [`いちばん${low ? '下' : '上'}の「$${cls(T, ord[k - 1])}$」`, `${from}値は、表のどちらのはしにあるかな？`],
      ['度数がいちばん大きい階級', '数える順番は、度数の大きさではなく、値の大きさで決めるよ'],
    ]),
  });
  const last = by === 'n' ? hit : k - 1;
  for (let j = 0; j <= last; j++) {
    const a = ord[j];
    if (by === 'p' && j === 2 && last > 2) {
      b.step(sumLines(ord.slice(2).map((x, q, arr) => `${q === 0 ? `#b{${acc[1]}}+` : ''}${T.f[x]}${q === arr.length - 1 ? `=#b{${acc[k - 1]}}` : ''}`)), { label: '残りも同じようにたす', desc: `1つ前の合計に、順にたしていく。最後は、全体の $${T.N}$ ${c.n}`, fig: fig(k, null, k - 1, false), fresh: true, ms: 1500 });
      break;
    }
    b.step(j === 0 ? calc0(`#b{${T.f[a]}}`) : calc0(`#b{${acc[j - 1]}}+#a{${T.f[a]}}=#b{${acc[j]}}`), {
      label: `${j + 1}つめの階級まで`,
      desc: j === 0 ? `いちばん${top}の階級に $${T.f[a]}$ ${c.n}` : by === 'n' && j === hit ? `ここまでで $${acc[j]}$ ${c.n}。$${n}$ 番目が、この中に入った` : `ここまでで $${acc[j]}$ ${c.n}`,
      fig: fig(j + 1, null, j, by === 'n'),
      ...(j === 0 ? { fresh: true, why: why('なぜ、順にたしていくの？', `表には番号が書いていない。でも、${from}階級から順に度数をたすと、**その階級が何番目までか** が分かる。`, [{ fig: fig(Math.min(k, hit + 1), null, hit), note: `点線が ${by === 'n' ? `$${n}$ 番目` : `$${n}$ ％`} の位置。\nどの棒が、点線にとどくかを見る` }]) } : {}),
    });
  }
  if (by === 'n') {
    const before = hit > 0 ? acc[hit - 1] : 0;
    b.add(ctr(`${before}<#e{${n}}≦${acc[hit]}`), {
      label: '何番目かとくらべる',
      goal: `${n}番目が、どこに入るかを決める`,
      desc: before ? `前の階級までは $${before}$ 番目。だから $${n}$ 番目は「$${cls(T, i)}$」に${iru(c.n)}` : `$1$ 番目から $${acc[hit]}$ 番目までが、「$${cls(T, i)}$」`,
      fig: fig(hit + 1, null, hit),
      fresh: true,
      why: why('なぜ「はじめて」の階級なの？', `${before ? `前の階級までの合計が $${before}$ だから、` : `いちばん${top}の階級だけで $${acc[hit]}$ ${c.n}になるから、`}その階級には $${before + 1}$ 番目から $${acc[hit]}$ 番目までが入る。`, [{ fig: fig(hit + 1, null, hit) }]),
      /* 答えの階級は、前の手でもう見えている。だから、えらんだ「わけ」をきく */
      quiz: choose(`$${n}$ 番目が「$${cls(T, i)}$」だと、なぜいえる？`, `たした合計が、ここではじめて $${n}$ にとどくから`, [
        [`たした合計が、$${n}$ にいちばん近いから`, NEAR(c.who)],
        ['度数がいちばん大きい階級だから', '数える順番は、度数の大きさではなく、値の大きさで決めるよ'],
        ['表の真ん中にある階級だから', '階級の場所ではなく、そこまでに何番目まで数えたかを見よう'],
      ]),
    });
    return b.done({
      answer: `$${cls(T, i)}$ の階級`,
      check: `反対がわから数えると、$${T.N - p.n.n + 1}$ 番目。${low ? '下' : '上'}の階級から ${listT(ord.slice(hit).reverse().reduce<number[]>((a, q) => [...a, (a.at(-1) ?? 0) + T.f[q]], []).map(S), 5)} とたしていくと、同じ階級に出てくる。`,
      doneGoal: '入る階級が分かった！',
    });
  }
  /* ％の位置：割合にして、はじめてとどく階級をさがす */
  b.group({
    label: '合計でわって割合にする',
    goal: 'ここまでが、全体の何％かを求める',
    desc: `$${T.N}$ でわると、${top}から順に ${list(rs)}`,
    quiz: choose(`$${n}$ ％の位置は、何とくらべてさがす？`, low ? '累積相対度数' : 'たした数を、合計でわった割合', [
      ['その階級だけの相対度数', '「ここまでで何％か」が知りたいよ。その階級だけでは、分からないね'],
      [`$${n}$ 番目`, `$${n}$ ％は割合。全体は $${T.N}$ ${c.n}だよ`],
    ]),
  });
  /* 四捨五入した割合だと、まだとどいていないのに、同じ数に見えることがある。そのときは、もとの数（何人分か）でくらべる */
  const goal = qnum(p.n) / 100,
    blur = (j: number): boolean => Number(rs[j]) >= goal - 1e-9 !== (j >= hit),
    byCount = blur(hit) || (hit > 0 && blur(hit - 1)),
    tg = nMx(target, true);
  for (let j = 0; j <= hit; j++) {
    const ok = relEq(acc[j], T.N, F);
    b.step(calc0(`[#b{${acc[j]}}/${T.N}]${ok ? '=' : '≒'}#c{${rs[j]}}`), {
      label: `${j + 1}つめまでの割合`,
      desc: blur(j) ? `$${goalR}$ は $${tg}$ ${c.n}分。$${acc[j]}$ ${c.n}では、${j === hit ? 'はじめてとどく' : 'まだとどかない'}` : j === hit ? `$${rs[j]}$。目あての $${goalR}$ に、はじめてとどいた` : `$${rs[j]}$。まだ $${goalR}$ にとどかない`,
      fig: fig(k, j + 1, j),
      fresh: true,
      ...(j === 0 ? { why: why(`${n}％の位置とは、どういう意味？`, `${from}順にならべて、全体の **${n}％の所に${iru(c.n)}** ${c.who}のこと。`, [{ fig: fig(k, 1, 0), note: `全体 $${T.N}$ ${c.n}を $1$ とみたときの、$${goalR}$ の所に点線がある` }, { lines: ctr(`${T.N}×${goalR}=${nMx(target, true)}`), note: `$${T.N}$ ${c.n}の $${n}$ ％は、$${nMx(target, true)}$ ${c.n}分` }], `「$${n}$ ％」と「$${n}$ 番目」は、ちがう。`) } : {}),
    });
  }
  const prev = hit > 0 ? rs[hit - 1] : '0';
  b.add(ctr(byCount ? `${hit > 0 ? acc[hit - 1] : 0}<#e{${tg}}≦${acc[hit]}` : `${prev}<#e{${goalR}}≦${rs[hit]}`), {
    label: '位置を決める',
    goal: byCount ? `四捨五入する前の、${cntOf(c.n)}でくらべる` : `${goalR} が、どこに入るかを決める`,
    desc: byCount ? `$${T.N}×${goalR}=${tg}$ なので、「$${cls(T, i)}$」の階級` : `$${prev}$ と $${rs[hit]}$ の間なので、「$${cls(T, i)}$」の階級`,
    fig: fig(k, hit + 1, hit),
    fresh: true,
    quiz: choose(`$${n}$ ％の位置が「$${cls(T, i)}$」だと、なぜいえる？`, byCount ? `たした合計が、ここではじめて $${tg}$ ${c.n}分にとどくから` : `ここまでの割合が、はじめて $${goalR}$ にとどくから`, [
      [byCount ? `たした合計が、$${tg}$ ${c.n}分にいちばん近いから` : `ここまでの割合が、$${goalR}$ にいちばん近いから`, NEAR(c.who)],
      ['度数がいちばん大きい階級だから', '数える順番は、度数の大きさではなく、値の大きさで決めるよ'],
      ['表の真ん中にある階級だから', '階級の場所ではなく、そこまでが何％かを見よう'],
    ]),
  });
  return b.done({
    answer: `$${cls(T, i)}$ の階級`,
    check: `$${T.N}$ ${c.n}の $${n}$ ％は $${T.N}×${goalR}=${nMx(target, true)}$。${from}ほうから $${Math.ceil(qnum(target) - 1e-9)}$ 番目は、${low ? '累積度数' : 'たした合計'}が $${acc[hit]}$ ${c.n}になる「$${cls(T, i)}$」に出てくる。`,
    doneGoal: '入る階級が分かった！',
  });
}

/* ================ 相対度数から、度数や合計を求める ================ */

export function solveRel(p: Rel): KitSolution {
  const { c, by, n, r } = p,
    b = steps(),
    rs = nMx(r, true),
    u = c.n,
    cnt = cntOf(u),
    dp = Math.max(0, qdecPlaces(r));
  if (by === 'all') {
    const f = qmul(Q(n), r),
      fs = nMx(f, true),
      whole = f.d === 1,
      g = qround(f, 0),
      gs = nMx(g);
    const W = (part: string, hot?: 'all' | 'part'): Scene => wholeFig({ r: qnum(r), all: `${n}"${u}"`, part, rel: rs, relPen: 'c', hot });
    b.start([], { label: '分かっていること', goal: '割合から、その階級の度数を求める', desc: `全体は $${n}$ ${u}。ある階級の相対度数は $${rs}$`, fig: W('"?"') });
    b.group({
      label: '合計に相対度数をかける',
      goal: `全体を 1 とみて、${rs} にあたる${cnt}を求める`,
      desc: `度数 ＝ 度数の合計 × 相対度数。$${n}×${rs}=${fs}$`,
      quiz: choose('度数を求める式は、どれ？', `$${n}×${rs}$`, [
        [`$${n}÷${rs}$`, `計算すると、全体の $${n}$ ${u}より多くなってしまうよ`],
        [`$${rs}÷${n}$`, 'それは、もっと小さい割合になってしまうよ'],
        [`$${n}-${rs}$`, `$${rs}$ は${cnt}ではなく、割合だよ`],
      ]),
    });
    b.step(calc0(`#a{${n}}×#c{${rs}}`), { label: 'かけ算の式にする', desc: `$1$ にあたるのが $${n}$ ${u}。その $${rs}$ 倍`, fig: W('"?"', 'part'), why: why('なぜ、かけ算になるの？', '相対度数は「全体を 1 とみた割合」。だから **全体の数 × 割合** で、その部分の数になる。', [{ fig: W(whole ? `${fs}"${u}"` : `"約"${gs}"${u}"`), note: '上の長さ（数）と、下の長さ（割合）が、同じ所をさしている' }, { lines: ctr('"相対度数"=["度数"/"合計"]'), note: '両辺に合計をかけると「合計 × 相対度数 ＝ 度数」になる' }]) });
    b.step(calc(`#a{${fs}}`), { label: '計算する', desc: whole ? `その階級の度数は $${fs}$ ${u}` : `$${fs}$ になった。${cnt}は整数なので、このあと整えよう`, fig: W(whole ? `${fs}"${u}"` : `"約"${gs}"${u}"`) });
    if (!whole)
      b.add(calc0(`${fs}→#a{${gs}}`), {
        label: '整数になおす',
        goal: `${cnt}は整数なので、いちばん近い整数をえらぶ`,
        desc: `相対度数が四捨五入した数だと、ぴったりにならない。いちばん近い $${gs}$ ${u}とみる`,
        fresh: true,
        why: why('なぜ、整数にならないの？', '相対度数は、わり切れないときに **四捨五入した値** を書くから、少しずれる。', [{ lines: calc0(`[${gs}/${n}]=${longOr(g.n, n)}`), note: `小数第${dp}位までの数にすると、$${fixed(Q(g.n, n), dp)}$` }]),
        quiz: choose(`$${fs}$ ${u}に、いちばん近い${cnt}は？`, `$${gs}$ ${u}`, [
          [`$${Math.floor(qnum(f)) === g.n ? g.n + 1 : g.n - 1}$ ${u}`, `$${fs}$ に近いのは、どちらの整数かな？`],
          [`$${fs}$ ${u}のままでよい`, `${cnt}に、小数は使えないよ`],
        ]),
      });
    const back = Q(g.n, n),
      ok = qeq(qround(back, dp), r);
    return b.done({
      answer: `${whole ? '' : 'およそ '}$${gs}$ ${u}`,
      check: `$${gs}÷${n}=${longOr(g.n, n)}$${whole ? '。問題の相対度数と同じになる！' : ok ? `。四捨五入すると $${rs}$ で、問題と合う！` : `。$${rs}$ とは少しちがうので、相対度数か合計の数を見なおしてみよう。`}`,
      doneGoal: '度数が求められた！',
    });
  }
  /* 度数と相対度数から、合計を求める */
  const N = qdiv(Q(n), r),
    whole = N.d === 1,
    g = qround(N, 0),
    gs = nMx(g),
    ns = near(N, 1);
  const W = (all: string, hot?: 'all' | 'part'): Scene => wholeFig({ r: qnum(r), all, part: `${n}"${u}"`, rel: rs, relPen: 'c', hot });
  b.start([], { label: '分かっていること', goal: '部分の数と割合から、全体の数を求める', desc: `ある階級の度数は $${n}$ ${u}で、相対度数は $${rs}$。全体の${cnt}は分からない`, fig: W('"?"') });
  b.group({
    label: '度数を相対度数でわる',
    goal: `${rs} が ${n} ${u}のとき、1 は何${u}かを求める`,
    desc: `合計 ＝ 度数 ÷ 相対度数。$${n}÷${rs}${ns.eq}${ns.s}$`,
    quiz: choose('全体の数を求める式は、どれ？', `$${n}÷${rs}$`, [
      [`$${n}×${rs}$`, `計算すると $${n}$ より小さくなるよ。全体は、部分より大きいはずだね`],
      [`$${rs}÷${n}$`, 'わる数と、わられる数が逆だよ'],
      [`$${n}+${rs}$`, `${cnt}と割合は、たせないよ`],
    ]),
  });
  b.step(calc0(`#a{${n}}÷#c{${rs}}`), {
    label: 'わり算の式にする',
    desc: `$${rs}$ にあたるのが $${n}$ ${u}。$1$ にあたる数を求める`,
    fig: W('"?"', 'all'),
    why: why('なぜ、わり算になるの？', '「合計 × 相対度数 ＝ 度数」だから、**合計は、度数を相対度数でわる** と求められる。', [{ lines: [ctr(`x×${rs}=${n}`), ctr(`x=${n}÷${rs}`)], note: '全体の数を $x$ として、式にしてみた' }, { fig: W(whole ? `${gs}"${u}"` : `"約"${gs}"${u}"`, 'all') }]),
  });
  b.step(whole ? calc(`#e{${gs}}`) : calc0(`≒#e{${ns.s}}`), { label: '計算する', desc: whole ? `全体の${cnt}は $${gs}$ ${u}` : `$${ns.s}$ になった。${cnt}は整数なので、このあと整えよう`, fig: W(whole ? `${gs}"${u}"` : `"約"${gs}"${u}"`, 'all') });
  if (!whole)
    b.add(calc0(`${ns.s}→#e{${gs}}`), {
      label: '整数になおす',
      goal: `${cnt}は整数なので、いちばん近い整数をえらぶ`,
      desc: `相対度数が四捨五入した数だと、ぴったりにならない。およそ $${gs}$ ${u}とみる`,
      fresh: true,
      why: why('なぜ、整数にならないの？', '相対度数は、わり切れないときに **四捨五入した値** を書くから、もどすときに少しずれる。', [{ lines: calc0(`[${n}/${gs}]=${longOr(n, g.n)}`), note: `小数第${dp}位までの数にすると、$${fixed(Q(n, g.n), dp)}$` }]),
      quiz: choose(`$${ns.s}$ ${u}に、いちばん近い${cnt}は？`, `$${gs}$ ${u}`, [
        [`$${Math.floor(qnum(N)) === g.n ? g.n + 1 : g.n - 1}$ ${u}`, `$${ns.s}$ に近いのは、どちらの整数かな？`],
        [`$${ns.s}$ ${u}のままでよい`, `${cnt}に、小数は使えないよ`],
      ]),
    });
  return b.done({
    answer: `${whole ? '' : 'およそ '}$${gs}$ ${u}`,
    check: `$${n}÷${gs}=${longOr(n, g.n)}$${whole ? '。問題の相対度数と同じになる！' : qeq(qround(Q(n, g.n), dp), r) ? `。四捨五入すると $${rs}$ で、問題と合う！` : `。$${rs}$ とは少しちがうので、問題の数を見なおしてみよう。`}`,
    doneGoal: '合計が求められた！',
  });
}
/** わり切れれば小数、わり切れなければ 0.2666… */
const longOr = (a: number, n: number): string => {
  const q = Q(a, n),
    k = qdecPlaces(q);
  return k >= 0 && k <= 4 ? nMx(q, true) : longDec(a, n);
};

/* ================ わからない度数 ================ */

export function missX(p: Miss): Rat {
  const { T, at: i, by, g } = p;
  if (by === 'sum') return qsub(g, Q(T.N));
  if (by === 'rel') return qsub(qdiv(Q(T.N), qsub(Q(1), g)), Q(T.N));
  /* 平均：Σ(階級値−平均)×度数 = 0 */
  const dev = T.f.reduce((s, f, j) => qadd(s, qmul(qsub(midQ(T, j), g), Q(f))), Q(0)),
    d = qsub(midQ(T, i), g);
  return d.n === 0 ? Q(-1) : qdiv(qsub(Q(0), dev), d);
}
const whyWhole = (play: Scene[]): Why =>
  why('なぜ、残りの割合が分かるの？', '相対度数を **ぜんぶたすと 1** になるから。1つが分かれば、残りは 1 からひけばよい。', [
    { play, ms: 1500, note: '全体は、$x$ の階級と、ほかの階級の2つに分けられる' },
    { lines: ctr('x"の階級"+"ほかの階級"=1') },
  ]);

/** 「17.5x」「x」「−x」。係数の 1 は書かない */
const cx = (q: Rat): string => (q.n === 0 ? '0' : qeq(q, Q(1)) ? 'x' : qeq(q, Q(-1)) ? '-x' : `${nMx(q, true)}x`);
/** 「17.5x+30」「−2.5x−30」。負の数は「−」でつなぎ、0 は書かない */
const lin = (a: Rat, b: Rat): string => (a.n === 0 ? nMx(b, true) : `${cx(a)}${b.n === 0 ? '' : `${b.n > 0 ? '+' : ''}${nMx(b, true)}`}`);
/** 「21(x+15)」。かっこの前の 1 は書かない */
const times = (g: Rat, n: number): string => (g.n === 0 ? '0' : `${qeq(g, Q(1)) ? '' : qeq(g, Q(-1)) ? '-' : nMx(g, true)}(x+${n})`);

/** 「はじめに何をする？」。小数があれば両辺を何倍かして、無ければかっこをはずす */
function quizFirst(m: Rat, ks: Rat, g: Rat, n: number): Quiz[] {
  const M = [m, ks, g, qmul(g, Q(n))].reduce((a, q) => lcm(a, q.d), 1),
    gs = nMx(g, true),
    bare = (q: string): string => q.replace(/\./g, '');
  if (g.n === 0)
    return choose('この方程式。はじめに何をする？', M > 1 ? `両辺に $${M}$ をかけて、小数をなくす` : `$${nMx(ks, true)}$ を、符号を変えて右辺に移す`, [
      [`$${nMx(ks, true)}$ を、そのままの符号で右辺に移す`, '＝ をこえた項は、符号が変わるよ'],
      ['右辺が $0$ なので、答えも $0$ とする', '$x=0$ を入れても、左辺は $0$ にならないよ'],
    ]);
  if (M > 1)
    return choose('小数のある方程式。はじめに何をすると、計算しやすい？', `両辺に $${M}$ をかけて、小数をなくす`, [
      [`左辺だけに $${M}$ をかける`, '等しいままにするには、両辺に同じことをするよ'],
      /* けた数がちがうのに小数点だけ消すと、左右でちがう倍になってしまう */
      new Set([m, ks, g].map(qdecPlaces)).size > 1 ? [`小数点を消して $${bare(lin(m, ks))}=${bare(times(g, n))}$ とする`, '小数点を消すと、$10$ 倍になる数と $100$ 倍になる数がまざってしまうよ'] : null,
      [`$${gs}$ と $${n}$ の両方に $${M}$ をかける`, '右辺は、1つのかけ算。どちらか1つを何倍かすれば、全体もその倍になるよ'],
    ]);
  return choose('かっこをはずすと、右辺はどうなる？', `$${lin(g, qmul(g, Q(n)))}$`, [
    [`$${lin(g, Q(n))}$`, `うしろの $${n}$ にも、$${gs}$ をかけるよ`],
    [`$${lin(g, qadd(g, Q(n)))}$`, 'かっこの前の数は、たすのではなく、かけるよ'],
  ]);
}

export function solveMiss(p: Miss): KitSolution {
  const { T, at: i, by, g } = p,
    c = T.c,
    b = steps(),
    k = K(T),
    u = c.n,
    cnt = cntOf(u),
    x = missX(p),
    xs = nMx(x, true),
    known = T.f.filter((_, j) => j !== i),
    gs = nMx(g, true);
  const good = x.d === 1 && x.n >= 0,
    X: Tab = good ? mkTab(c, T.lo, T.w, T.f.map((f, j) => (j === i ? x.n : f))) : T;
  /** x の所を「x」と書いた表。done なら答えを入れる */
  const fig = (o: { cols?: ColKey[]; done?: boolean; foot?: Partial<Record<ColKey, string>>; mf?: number; hot?: Record<number, Pen> } = {}): Scene => {
    const base = o.done ? X : { ...T, f: T.f.map((f, j) => (j === i ? Math.max(1, Math.round((good ? x.n : 1) || 1)) : f)) };
    const sc = tableFig(base, {
      cols: o.cols ?? ['f'],
      bars: 'f',
      foot: o.foot ?? { f: by === 'sum' ? gs : '"?"' },
      hot: { ...(o.hot ?? {}), [i]: 'b' },
      cell: (key, r) => {
        if (key === 'f' && r === i) return { v: o.done ? xs : 'x', pen: 'b', bold: true, hot: !o.done };
        if (key === 'mf') {
          if (r >= (o.mf ?? k)) return null;
          if (r === i) return { v: `${midS(T, i)}x`, pen: 'b', bold: true };
          return nMx(qmul(midQ(T, r), Q(T.f[r])), true);
        }
        return undefined;
      },
      alt: `度数分布表。「${clsP(T, i)}」の度数だけが、わからない`,
    });
    /* わからない所の棒は、長さで答えが見えないように、点線のわくにする */
    return o.done ? sc : { ...sc, els: sc.els.map((e) => (e.id === `b${i}` && e.k === 'poly' ? { ...e, dash: true, fill: 0, pen: 'b' as Pen, o: 0.7 } : e)) };
  };
  const finish = (check: string): KitSolution =>
    b.done({
      answer: `$x=${xs}$${good ? `（$${xs}$ ${u}）` : ''}`,
      check: good ? check : `計算は合っているけれど、度数が $${xs}$ ${u}になることはない。度数は $0$ 以上の整数。問題の数を、もう一度見なおしてみよう。`,
      doneGoal: good ? 'わからない度数が求められた！' : 'あてはまる度数が無いと分かった',
    });

  if (by === 'sum') {
    b.start([], { label: '問題の表', goal: 'わからない度数を、合計から求める', desc: `「$${cls(T, i)}$」の度数だけが、わからない。合計は $${gs}$ ${u}`, fig: fig() });
    b.add(sumLines(known.map((f, j) => (j === known.length - 1 ? `${f}=${T.N}` : S(f)))), {
      label: '分かっている度数をたす',
      goal: '分かっている分が、ぜんぶでいくつかを知る',
      desc: `$x$ いがいの $${known.length}$ つの階級で、$${T.N}$ ${u}`,
      fig: fig({ hot: Object.fromEntries(T.f.map((_, j) => [j, 'a' as Pen]).filter(([j]) => j !== i)) }),
      quiz: choose('$x$ を求めるには、はじめに何をする？', '分かっている度数を、ぜんぶたす', [
        ['となりの2つの階級の、平均をとる', '度数は、となりの階級の真ん中になるとはかぎらないよ'],
        [`合計の $${gs}$ を、階級の数の $${k}$ でわる`, 'それだと、どの階級も同じ度数だと考えることになるよ'],
      ]),
    });
    b.group({ label: '合計からひく', goal: '合計から、分かっている分をひく', desc: `$${gs}-${T.N}=${xs}$`, quiz: choose('$x$ を求める式は？', `$${gs}-${T.N}$`, [[`$${gs}+${T.N}$`, '合計は、もう全部をたした数だよ'], [`$${gs}÷${T.N}$`, '「あといくつあるか」は、どの計算で分かるかな？']]) });
    b.step(eq('x', `${gs}-${T.N}`), { label: '合計からひく', desc: `全部の $${gs}$ ${u}から、分かっている $${T.N}$ ${u}をのぞく`, fresh: true, why: why('なぜ、ひき算で求められるの？', `度数の合計は、**ぜんぶの階級の度数をたしたもの** だから。`, [...(good && x.n > 0 ? [{ fig: partsFig(g.n, T.N, u) }] : []), { lines: ctr(`${T.N}+x=${gs}`), note: '分かっている分と $x$ を合わせると、合計になる' }]) });
    b.step(eq('x', `#b{${xs}}`), { label: '計算する', desc: `「$${cls(T, i)}$」の度数は $${xs}$ ${u}`, fig: fig({ done: true }) });
    return finish(`$${sumT(X.f.map(S), 10)}=${X.N}$。合計と同じになった！`);
  }

  if (by === 'rel') {
    const rest = qsub(Q(1), g),
      rs = nMx(rest, true),
      all = qdiv(Q(T.N), rest),
      A = near(all, 1);
    const W = (o: { hot?: 'all' | 'part' | 'rest'; all?: string; part?: string; restRel?: string }): Scene => wholeFig({ r: qnum(g), all: o.all ?? '"?"', part: o.part ?? 'x', rel: gs, rest: `${T.N}"${u}"`, restRel: o.restRel, hot: o.hot, pen: 'b' });
    b.start([], { label: '問題の表', goal: 'わからない度数を、相対度数から求める', desc: `「$${cls(T, i)}$」の度数 $x$ が、わからない。この階級の相対度数は $${gs}$`, fig: fig() });
    b.add(calc0(`1-#b{${gs}}=${rs}`), {
      label: '残りの割合を求める',
      goal: '分かっている階級が、全体のどれだけかを知る',
      desc: `全体は $1$。$x$ の階級が $${gs}$ なので、ほかの階級を合わせると $${rs}$`,
      fig: W({ hot: 'rest', restRel: rs }),
      why: whyWhole([W({}), W({ hot: 'rest', restRel: rs })]),
      quiz: choose('ほかの階級ぜんぶの、相対度数の合計は？', `$${rs}$`, [
        [`$${gs}$`, 'それは、$x$ の階級の相対度数だよ'],
        ['$1$', '$1$ は、$x$ の階級もふくめた全体だよ'],
        [`$${T.N}$`, `$${T.N}$ は、${cnt}。割合ではいくつかな？`],
      ]),
    });
    b.group({
      label: '全体の数を求める',
      goal: `${rs} が ${T.N} ${u}のとき、1 は何${u}か`,
      desc: `$${T.N}÷${rs}${A.eq}${A.s}$（${u}）`,
      quiz: choose('全体の数を求める式は？', `$${T.N}÷${rs}$`, [
        [`$${T.N}×${rs}$`, `計算すると $${T.N}$ より小さくなるよ。全体は、もっと多いはずだね`],
        [`$${T.N}÷${gs}$`, `$${T.N}$ ${u}にあたる割合は、$${gs}$ かな？`],
      ]),
    });
    b.step([calc0(sumT(known.map(S), 9) + `=${T.N}`)], { label: '分かっている度数をたす', desc: `$x$ いがいの階級を合わせて、$${T.N}$ ${u}。これが $${rs}$ にあたる`, fresh: true });
    b.step(calc0(`${T.N}÷${rs}${A.eq}#e{${A.s}}`), { label: '割合でわる', desc: `$1$ にあたる、全体の数は $${A.s}$ ${u}`, fig: W({ hot: 'all', all: `${A.s}"${u}"`, restRel: rs }), fresh: true, why: why('なぜ、わり算で全体が分かるの？', '「全体 × 割合 ＝ 部分」だから、**部分 ÷ 割合 ＝ 全体**。', [{ fig: W({ hot: 'rest', restRel: rs }), note: `長さ $${rs}$ が $${T.N}$ ${u}。では、長さ $1$ は何${u}？` }, { lines: [ctr(`"全体"×${rs}=${T.N}`), ctr(`"全体"=${T.N}÷${rs}`)] }]) });
    b.add(eq('x', `${A.s}-${T.N}=#b{${near(x, 1).s}}`), {
      label: 'x を求める',
      goal: '全体から、分かっている分をひく',
      desc: `残りが $x$ の階級の度数`,
      fig: good ? fig({ done: true, foot: { f: A.s } }) : W({ all: `${A.s}"${u}"`, restRel: rs }),
      fresh: true,
      quiz: choose('$x$ を求める式は？', `$${A.s}-${T.N}$`, [
        [`$${A.s}×${rs}$`, 'それは、分かっている階級の合計にもどってしまうよ'],
        [`$${T.N}×${gs}$`, `$${gs}$ は、全体をもとにした割合。$${T.N}$ ${u}をもとにした割合ではないよ`],
      ]),
      why: why('ほかの求め方もある？', '全体が分かれば、**全体 × 相対度数** でも求められる。', [{ lines: ctr(`${A.s}×${gs}${qdecPlaces(x) >= 0 && A.exact ? '=' : '≒'}${near(x, 1).s}`), note: 'どちらで計算しても、同じ答えになる' }]),
    });
    if (!good && x.n > 0) {
      const r = qround(x, 0);
      const t = T.N + r.n;
      const ok = qeq(qround(Q(r.n, t), Math.max(1, qdecPlaces(g))), g);
      if (ok) {
        b.add(calc0(`${near(x, 1).s}→#b{${r.n}}`), { label: '整数になおす', goal: `${cnt}は整数なので、いちばん近い整数をえらぶ`, desc: `相対度数が四捨五入した数なので、ぴったりにならない。いちばん近い $${r.n}$ ${u}とみる`, fresh: true, why: why('なぜ、整数にならないの？', '相対度数は、わり切れないときに **四捨五入した値** を書くから、少しずれる。', [{ lines: calc0(`[${r.n}/${t}]=${longOr(r.n, t)}`), note: `小数第${Math.max(1, qdecPlaces(g))}位までにすると、$${gs}$` }]) });
        return b.done({ answer: `$x=${r.n}$（$${r.n}$ ${u}）`, check: `$x=${r.n}$ とすると、合計は $${t}$ ${u}。$${r.n}÷${t}=${longOr(r.n, t)}$ で、四捨五入すると $${gs}$ になる！`, doneGoal: 'わからない度数が求められた！' });
      }
    }
    return finish(`$x=${xs}$ とすると、合計は $${X.N}$ ${u}。$${xs}÷${X.N}=${longOr(x.n, X.N || 1)}$ で、問題の相対度数と同じになった！`);
  }

  /* 平均値から：x をふくむ方程式をつくる */
  const pk = T.f.map((f, j) => (j === i ? null : qmul(midQ(T, j), Q(f)))),
    ks = pk.filter((q): q is Rat => !!q).reduce(qadd, Q(0)),
    kss = nMx(ks, true),
    m = midS(T, i),
    mq = midQ(T, i),
    /* 値の合計を表す式と、「平均値×度数の合計」の式 */
    L = lin(mq, ks),
    R = times(g, T.N);
  b.start([], { label: '問題の表', goal: 'わからない度数を、平均値から求める', desc: `「$${cls(T, i)}$」の度数 $x$ が、わからない。表から求めた平均値は ${uq(c, gs)}`, fig: fig() });
  b.add(calc0(`(${edge(T, 0)}+${edge(T, 1).startsWith('-') ? `(${edge(T, 1)})` : edge(T, 1)})÷2=#d{${midS(T, 0)}}`), {
    label: '階級値を書く',
    goal: '平均値の計算に使う数を、そろえる',
    desc: `階級の真ん中の値を書く。下へ $${fm(T.w, T.dp)}$ ずつふえる`,
    fig: fig({ cols: ['mid', 'f'] }),
    why: whyMid(T, i),
    quiz: choose('表から平均値を求めるとき、何を使う？', '階級の真ん中の値（階級値）', [
      ['階級の幅', `幅は、階級の広さ。その階級の${c.who}の値を表してはいないよ`],
      ['階級の、いちばん大きい値', '全部がいちばん大きい値だとすると、平均が大きくなりすぎるよ'],
    ]),
  });
  b.group({ label: '階級値×度数を書く', goal: '値の合計を、x を使った式で表す', desc: `$x$ の階級は $${m}×x=${cx(mq)}$。ほかは、いつもどおり計算する` });
  b.step(calc0(`#d{${m}}×#b{x}=#b{${cx(mq)}}`), { label: 'x の階級を式にする', desc: `$${m}$ の${c.who}が $x$ ${u}なので、合計は $${cx(mq)}$`, fig: fig({ cols: ['mid', 'f', 'mf'] }), fresh: true });
  b.step(calc0(mq.n === 0 ? `#b{0}+${ks.n < 0 ? `(${kss})` : kss}=${kss}` : `#b{${cx(mq)}}${ks.n < 0 ? kss : `+${kss}`}`), { label: 'ほかの階級もたす', desc: `分かっている階級の「階級値×度数」の合計は $${kss}$`, fig: fig({ cols: ['mid', 'f', 'mf'], foot: { f: `x+${T.N}`, mf: L } }), fresh: true });
  const E = new LinEq(L, R);
  b.add(E.line(), {
    label: '方程式をつくる',
    goal: '同じ合計を、2通りに表して、＝で結ぶ',
    desc: g.n === 0 ? '合計は「平均値 × 度数の合計」でも表せる。平均値が $0$ なので、合計も $0$' : `合計は「平均値 × 度数の合計」でも表せる。度数の合計は $x+${T.N}$`,
    fresh: true,
    why: why('なぜ、この2つが等しいの？', 'どちらも、**全部の値の合計** を表しているから。', [{ lines: ctr('"平均値"=["階級値×度数の合計"/"度数の合計"]'), note: '両辺に「度数の合計」をかけると、「平均値 × 度数の合計 ＝ 階級値×度数の合計」になる' }], `度数の合計にも $x$ が入る。$${T.N}$ だけにしないようにしよう。`),
    quiz: choose('方程式は、どれ？', `$${L}=${R}$`, [
      ...(g.n === 0
        ? ([[`$${L}=x+${T.N}$`, '右辺は「平均値 × 度数の合計」。平均値は、いくつだったかな？']] as [string, string][])
        : ([
            [`$${L}=${gs}×${T.N}$`, `度数の合計には、$x$ ${u}もふくまれるよ`],
            [`$${L}=${gs}$`, '左は値の合計。平均値と同じになるかな？'],
            [`$${L}=${times(g, k)}$`, `$${k}$ は階級の数。かけるのは、度数の合計だよ`],
          ] as [string, string][])),
    ]),
  });
  E.solve(b, { fold: true, quiz: false, goal: '方程式を解いて、x を求める' });
  b.ask(quizFirst(midQ(T, i), ks, g, T.N));
  if (good) b.add(eq('x', `#b{${xs}}`), { label: '表にもどして確かめる', goal: '求めた度数を、表に入れてみる', desc: `「$${cls(T, i)}$」の度数は $${xs}$ ${u}。合計は $${X.N}$ ${u}になる`, fig: pivotFig(X, qnum(g), `平均値${gs}`), fresh: true, ms: 1500, why: why('平均値は、図のどこにあるの？', 'ヒストグラムが **つりあう所**。x が多いほど、その階級のほうへ引っぱられる。', [{ fig: pivotFig(X, qnum(g), `平均値${gs}`) }]) });
  const tot = X.f.reduce((s, f, j) => qadd(s, qmul(midQ(X, j), Q(f))), Q(0));
  return finish(`$x=${xs}$ のとき、値の合計は $${nMx(tot, true)}$、度数の合計は $${X.N}$。$${nMx(tot, true)}÷${X.N}=${gs}$ で、平均値と同じになった！`);
}
