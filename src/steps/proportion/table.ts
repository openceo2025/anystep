/* 表で見る比例。
 *   tj  … 表を見て、比例かどうかを決める（y÷x がいつも同じか）
 *   chg … x が □ 倍になる・□ 増えると、y はどうなるか
 *   tbl … 比例の表の空らんをうめる（1組の値から式を作り、負の x もふくめて計算する） */
import { Q, qdecPlaces, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { FuncFig, HOP, hop, hopsAll, stairsOn, type Hop } from '../../figure/funcfig.ts';
import { dotp, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, tsu } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { rList, rNum, rOpt, vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum, sMx } from '../../math/num.ts';
import {
  alt, altPro, checkSize, findA, fitPlane, flat, flatPro, fOf, isDec, neat, nameLine, nOf, offAxis, proMx, proPen, rCoef, scaleOf, sOf, stairsFig, subLine, subMx, Towers, whyConst, whyDouble, whyDown, whyStraight, writeForm, yAt, type Mod, type Pro,
  sideOf,
} from './core.ts';

/** となりにならべる数の文（$1$、$2$、$3$） */
const listJa = (qs: readonly string[]): string => qs.map((q) => `$${q}$`).join('、');
const same = (a: string, b: string): boolean => a === b;

/* ================ tj：表を見て、比例か ================ */

interface Tj {
  k: 'tj';
  xs: Rat[];
  ys: Rat[];
  dec: boolean;
  /** 比例なら、その式 */
  l: Pro | null;
}
function solveTj(p: Tj): ReturnType<Mod<Tj>['solve']> {
  const { xs, ys, dec, l } = p,
    b = steps(),
    n = xs.length;
  const N = (q: Rat): string => nMx(q, dec && qdecPlaces(q) >= 0),
    P = (q: Rat): string => pMx(q, dec && qdecPlaces(q) >= 0);
  /* はじめからある量（y＝2x＋5 の 5）が分かるときは、灰色のブロックで見せる */
  const T = new Towers({ xs, ys, dec, ...(l && qnum(yAt(l, 1)) ? { unit: qnum(l.a) * l.a.d } : {}) });
  const ok = xs.map((_, i) => i).filter((i) => xs[i].n !== 0),
    zero = xs.findIndex((x) => !x.n);
  const q = (i: number): Rat => qdiv(ys[i], xs[i]);
  const bad = ok.find((i) => !qeq(q(i), q(ok[0])));
  b.start([say('下の表を見て、$y$ が $x$ に比例するかを調べる')], {
    label: '問題の表',
    goal: '比例かどうかを、表で見分ける',
    desc: '上の段が $x$、下の段が $y$。棒の高さは、$y$ の大きさ',
    fig: T.scene({ y: 'all', alt: `x は ${xs.map((x) => alt(N(x))).join('、')}、y は ${ys.map((y) => alt(N(y))).join('、')} の表` }),
  });
  b.add(ctr('#c{y}÷#b{x}'), {
    label: '調べる計算を決める',
    goal: '比例の式から、何を調べればよいかを考える',
    desc: '比例なら $y=ax$ だから、$y÷x$ は、どの列でも同じ数 $a$ になるはず',
    fresh: true,
    why: why('なぜ、y÷xを調べるの？', '比例なら、$y$ はいつも $x$ の $a$ 倍。だから、「何倍か」を求める $y÷x$ が、**どの列でも同じ**になる。', [{ lines: [eq('#c{y}', '#d{a}×#b{x}'), eq('#c{y}÷#b{x}', '#d{a}')], note: '$a$ は、変わらない数（定数）' }], '$y$ が増えているか、だけでは決められない。$y=x+3$ も増えるけれど、比例ではないよ。'),
    quiz: choose('比例かどうかは、何を調べれば分かる？', '$y÷x$ が、いつも同じか', [
      ['$x$ が増えると、$y$ も増えるか', '増えても、比例でないものがあるよ'],
      ['$y-x$ が、いつも同じか', '差が同じなのは、$y=x+3$ のような式だよ'],
      ['$x×y$ が、いつも同じか', '比例の式 $y=ax$ から、$a$ を求める計算を考えよう'],
    ]),
  });
  const first = ok.slice(0, 1),
    all = bad === undefined ? ok : ok.filter((i) => i <= bad || i === ok[0]);
  b.group({
    label: 'y÷xを計算する',
    goal: '列ごとに $y÷x$ を計算して、くらべる',
    desc: `$y÷x$ は、${bad === undefined ? `どの列も $${N(q(ok[0]))}$` : `$${N(q(ok[0]))}$ の列と、$${N(q(bad))}$ の列がある`}`,
    quiz: choose(`$x=${N(xs[ok[1]])}$ の列の $y÷x$ は？`, `$${N(q(ok[1]))}$`, [
      ys[ok[1]].n !== 0 && [`$${N(qdiv(xs[ok[1]], ys[ok[1]]))}$`, 'それは $x÷y$ だよ。$y$ を $x$ でわろう'],
      [`$${N(qsub(ys[ok[1]], xs[ok[1]]))}$`, 'ひき算ではなく、わり算だよ'],
      [`$${N(qneg(q(ok[1])))}$`, '符号をたしかめよう'],
      [`$${N(qmul(xs[ok[1]], ys[ok[1]]))}$`, 'かけ算ではなく、わり算だよ'],
    ], undefined, same),
  });
  b.step(ctr(`#c{${N(ys[first[0]])}}÷#b{${P(xs[first[0]])}}=#d{${N(q(first[0]))}}`), { label: '1つめの列', desc: `$x=${N(xs[first[0]])}$ の列を計算する`, fig: T.scene({ y: 'all', quot: first, pick: { [first[0]]: 'd' as Pen }, alt: `1つめの列の y÷x は ${alt(N(q(first[0])))}` }), fresh: true });
  b.step(all.slice(1).slice(-2).map((i) => ctr(`#c{${N(ys[i])}}÷#b{${P(xs[i])}}=#${qeq(q(i), q(ok[0])) ? 'd' : 'e'}{${N(q(i))}}`)), {
    label: 'ほかの列',
    desc: bad === undefined ? '残りの列も、同じように計算する' : `$x=${N(xs[bad])}$ の列では、ちがう数になった`,
    fig: T.scene({ y: 'all', quot: all, ...(bad === undefined ? {} : { pick: { [ok[0]]: 'd' as Pen, [bad]: 'e' as Pen } }), alt: `y÷x は、${all.map((i) => alt(N(q(i)))).join('、')}` }),
    fresh: true,
    ...(zero >= 0 ? { why: why('x が 0 の列は、どうするの？', '$0$ でわることはできないので、$y÷x$ は計算しない。かわりに、$y$ **も** $0$ **か**を見る。', [{ lines: ctr(`x=0" のとき "y=${N(ys[zero])}`), note: ys[zero].n ? '$y$ が $0$ でないので、比例ではない' : '$y=a×0=0$ だから、比例の決まりに合っている' }]) } : {}),
  });
  const yes = !!l;
  b.add(say(yes ? `$y÷x$ が、いつも $#d{${N(l!.a)}}$ → **比例する**` : bad === undefined ? '$x=0$ なのに $y$ が $0$ でない → **比例しない**' : '$y÷x$ が、同じ数にならない → **比例しない**'), {
    label: '比例かどうかを決める',
    goal: '$y÷x$ が、いつも同じかどうかで決める',
    desc: yes ? '$y÷x$ が一定（いつも同じ）なので、$y$ は $x$ に比例する' : '1か所でも合わなければ、比例とはいえない',
    fresh: true,
    fig: T.scene({ y: 'all', quot: ok, alt: yes ? 'どの列も y÷x が同じ' : 'y÷x が、列によってちがう' }),
    why: yes ? whyConst(l!) : why('1つちがうだけで、比例ではないの？', '比例は「$x$ が**どの値でも**、$y$ は $x$ の $a$ 倍」という決まり。1か所でも合わなければ、比例ではない。', [{ fig: T.scene({ y: 'all', quot: ok, alt: 'y÷x が、列によってちがう' }), note: '下の紫の数が、そろっていない' }], '$y$ の増え方が一定でも、比例とはかぎらない。$y=2x+5$ は2ずつ増えるけれど、比例ではないよ。'),
    quiz: choose('この表で、$y$ は $x$ に比例する？', yes ? '比例する' : '比例しない', [
      [yes ? '比例しない' : '比例する', yes ? '紫の数は、そろっているかな' : '$y÷x$ の答えは、ぜんぶ同じだったかな'],
      yes && l!.a.n < 0 ? ['$y$ が減っているので、比例しない', '減っていても、$y÷x$ が同じなら比例だよ'] : null,
      !yes ? ['$y$ が変わっていくので、比例する', '変わるだけでは、比例とはいえないよ'] : null,
    ]),
  });
  if (l) writeForm(b, l, { why: whyDouble(l) });
  return b.done({
    answer: l ? `$y$ は $x$ に**比例する**。式は $y=${proMx(l)}$` : '$y$ は $x$ に**比例しない**',
    check: l
      ? `式に $x=${N(xs[n - 1])}$ を入れると、$y=${subMx(l, xs[n - 1])}=${N(ys[n - 1])}$。表と同じ！`
      : bad === undefined
        ? `比例なら、$x=0$ のとき $y=0$ になるはず。表では $y=${N(ys[zero])}$ だから、ちがう！`
        : `もし比例なら、$x=${N(xs[bad])}$ のとき $y=${N(q(ok[0]))}×${P(xs[bad])}=${N(qmul(q(ok[0]), xs[bad]))}$ のはず。表は $${N(ys[bad])}$ だから、ちがう！`,
    doneGoal: '表から見分けられた！',
  });
}
export const tjMod: Mod<Tj> = {
  kind: {
    k: 'tj',
    name: '表を見て比例か',
    group: '関数と比例の式',
    sub: 'y÷x がいつも同じか調べる',
    form: '$x$ の段 {0}\n$y$ の段 {1}',
    f: [
      { name: 'x の段', keys: [',', 'frac'], ops: '-.', size: 'full' },
      { name: 'y の段', keys: [',', 'frac'], ops: '-.', size: 'full' },
    ],
    ex: [vals('tj', ['1,2,3,4', '4,8,12,16']), vals('tj', ['1,2,3,4', '5,6,7,8']), vals('tj', ['1,2,3,6', '12,6,4,2']), vals('tj', ['0,2,4,6', '0,-3,-6,-9'])],
    note: '数は「,」でくぎる。$x$ と $y$ の数を、同じ個数にする',
  },
  read(v) {
    const o = { minLen: 3, maxLen: 6 },
      xs = rList(v.f[0], 'x の段', o),
      ys = rList(v.f[1], 'y の段', o);
    if (xs.length !== ys.length) throw new UserError(`x は ${xs.length} 個、y は ${ys.length} 個あります。同じ個数にしてください`);
    [...xs, ...ys].forEach((q) => checkSize('表の数', q, 2000, 10));
    if (new Set(xs.map((q) => `${q.n}/${q.d}`)).size !== xs.length) throw new UserError('x に同じ数が2回あります。ちがう数をならべてください');
    if (xs.filter((q) => q.n).length < 2) throw new UserError('x に、0 でない数を2つ以上入れてください');
    if (ys.every((q) => !q.n)) throw new UserError('y がぜんぶ 0 です。0 でない数を入れてください');
    const i = xs.findIndex((q) => q.n !== 0),
      a = qdiv(ys[i], xs[i]);
    if (xs.some((x, j) => x.n !== 0 && qdiv(ys[j], x).d > 60)) throw new UserError('y÷x が、こまかい分数になります。もう少しきりのよい数にしてください');
    const dec = isDec(v.f[0], v.f[1]);
    const yes = a.n !== 0 && xs.every((x, j) => qeq(qmul(a, x), ys[j]));
    return { k: 'tj', xs, ys, dec, l: yes ? { a, dec: dec && qdecPlaces(a) >= 0 } : null };
  },
  text: (p) => `x が ${p.xs.map((q) => flat(nMx(q, p.dec))).slice(0, 4).join('、')}… の表は、比例？`,
  ask: (p) => ({ text: `下の表で、$y$ は $x$ に比例するといえるかな。比例するなら、$y$ を $x$ の式で表そう。`, lines: [ctr(`x" … "${p.xs.map((q) => nMx(q, p.dec)).join('","')}`), ctr(`y" … "${p.ys.map((q) => nMx(q, p.dec)).join('","')}`)] }),
  start: () => '表を見て、比例かどうかを決める',
  solve: solveTj,
};

/* ================ chg：x が変わると、y はどう変わる ================ */

interface Chg {
  k: 'chg';
  l: Pro;
  m: Rat;
  how: 't' | 'p';
}
function solveTimes(p: Chg): ReturnType<Mod<Chg>['solve']> {
  const { l, m } = p,
    b = steps(),
    d = l.a.d,
    k = m.n;
  const N = (q: Rat | number): string => nOf(l, q);
  const xs = [...new Set([1, 2, 3, k])].sort((a, c) => a - c).map((t) => Q(t * d)),
    i2 = xs.findIndex((x) => x.n === k * d),
    i3 = xs.findIndex((x) => x.n === 2 * d);
  const T = new Towers({ xs, ys: xs.map((x) => yAt(l, x)), dec: l.dec, unit: qnum(l.a) * d });
  const y1 = yAt(l, xs[0]),
    y2 = yAt(l, xs[i2]);
  const lift = i2 > 1 ? { lift: 2 } : {};
  b.start(eq('y', proPen(l)), {
    label: '問題の式',
    goal: `$x$ が $${k}$ 倍のとき、$y$ が何倍になるかを調べる`,
    desc: `$y$ は、$x$ に $#d{${nOf(l, l.a)}}$ をかけた数`,
    fig: T.scene({ y: 'none', alt: 'x だけが入った表' }),
  });
  b.group({
    label: '2つのxで計算する',
    goal: `もとの $x$ と、$${k}$ 倍した $x$ で、$y$ を求める`,
    desc: `$x=${d}$ のとき $y=${N(y1)}$、$x=${k * d}$ のとき $y=${N(y2)}$`,
    quiz: choose(`$x=${k * d}$ のとき、$y$ の値は？`, `$y=${N(y2)}$`, [
      [`$y=${N(qmul(l.a, Q(k * d + d)))}$`, '$x$ に入れる数を、たしかめよう'],
      l.a.n < 0 && [`$y=${N(qneg(y2))}$`, '負の数をかけるので、答えの符号は − になるよ'],
      [`$y=${nMx(Q(l.a.n + k * d * l.a.d, l.a.d), l.dec)}$`, 'たすのではなく、かけるよ'],
    ]),
  });
  b.step(eq('y', subLine(l, d)), { label: 'もとの x', desc: `まず、$x=${d}$ を入れる`, fig: T.scene({ y: [0], pick: { 0: 'b' }, alt: `x＝${d} のとき y＝${alt(N(y1))}` }) });
  b.step(eq('y', subLine(l, k * d)), { label: `${k}倍した x`, desc: `$${d}$ の $${k}$ 倍は $${k * d}$。$x=${k * d}$ を入れる`, fig: T.scene({ y: [0, i2], hops: [hop('x', 0, i2, `×${k}`, lift)], pick: { [i2]: 'b' }, alt: `x＝${k * d} のとき y＝${alt(N(y2))}` }), fresh: true });
  b.add(ctr(`#c{${N(y2)}}÷#c{${pMx(y1, l.dec)}}=${k}`), {
    label: 'yが何倍かを求める',
    goal: '$y$ どうしをくらべる',
    desc: `$y$ は $${N(y1)}$ から $${N(y2)}$ になった。これは $${k}$ 倍`,
    fig: T.scene({ y: [0, i2], hops: [hop('x', 0, i2, `×${k}`, lift), hop('y', 0, i2, `×${k}`, lift)], alt: `x が ${k}倍になると、y も ${k}倍` }),
    fresh: true,
    why: whyDouble(l),
    quiz: choose(`$x$ が $${k}$ 倍になると、$y$ は？`, `$${k}$ 倍になる`, [
      [`$${k * Math.abs(l.a.n)}$ 倍になる`, `$y$ どうしをわり算してみよう。$${N(y2)}÷${pMx(y1, l.dec)}$ は？`],
      [`$${k}$ 増える`, '「何増えたか」ではなく「何倍か」を見よう'],
      l.a.n < 0 && [`$-${k}$ 倍になる`, `$${N(y1)}$ と $${N(y2)}$ は、どちらも負の数だよ`],
    ]),
  });
  const xk = 2 * d * k;
  b.add(ctr(`#c{${N(yAt(l, xk))}}÷#c{${pMx(yAt(l, 2 * d), l.dec)}}=${k}`), {
    label: 'ほかのxでも、同じか見る',
    goal: 'どこから始めても同じかを、たしかめる',
    desc: `$x=${2 * d}$ から始めて、$${k}$ 倍の $x=${xk}$ とくらべても、$y$ は $${k}$ 倍`,
    fig: T.scene({ y: 'all', hops: [hop('x', 0, i2, `×${k}`, lift), hop('y', 0, i2, `×${k}`, lift)], pick: i3 >= 0 ? { [i3]: 'b' } : {}, alt: '表のぜんぶの列をうめた' }),
    fresh: true,
    ...(l.a.n < 0 ? { why: why('yが減っているのに、比例なの？', '比例は「増えること」ではない。$x$ **が2倍、3倍のとき**、$y$ **も2倍、3倍**なら比例。', [{ fig: T.scene({ y: 'all', hops: [hop('x', 0, 1, '×2'), hop('y', 0, 1, '×2')], alt: '棒は下にのびるが、長さは2倍になっている' }), note: '下へのびる棒の長さも、2倍、3倍になっている' }]) } : { why: whyConst(l) }),
  });
  return b.done({
    answer: `$y$ も $${k}$ 倍になる`,
    check: `$x$ のかたまりが ${tsu(k)}分なら、$y$ のかたまりも ${tsu(k)}分。$${N(y1)}×${k}=${N(y2)}$ で、合っている！`,
    doneGoal: '何倍になるかが分かった！',
  });
}
function solvePlus(p: Chg): ReturnType<Mod<Chg>['solve']> {
  const { l, m } = p,
    b = steps(),
    neg = l.a.n < 0,
    dy = qmul(l.a, m);
  const N = (q: Rat | number): string => nOf(l, q),
    M = qnum(m);
  const f = fOf(l),
    unit = m.d === 1 && M <= 8;
  const g = fitPlane([[0, 0], [M, f(M)], [-1, f(-1)], [1, f(1)]], { h: 236, least: 9, leastY: 7 });
  const line = g.line('f', qnum(l.a), 0);
  const make = (els: readonly El[], a: string, name: boolean = true): Scene => g.scene([...line, ...(name ? nameLine(g, 'nm', l, `y=${proPen(l)}`, { avoid: els }) : []), ...els], a);
  const sc = scaleOf(g);
  const stair = (xs: number[], tx: string | undefined, ty: string | undefined): El[] => {
    const e = offAxis(stairsOn(g, 's', f, xs, { tx: (i) => (i === xs.length - 2 ? tx : undefined), ty: (i) => (i === xs.length - 2 ? ty : undefined), py: 'c' }), sc);
    return neat(e, (q) => make(q, '', true));
  };
  const O = dotp('o', [0, 0], { pen: 'a', r: 4.6 });
  const one = [O, ...stair([0, 1], '+1', sOf(l, l.a)), dotp('p1', [1, f(1)], { pen: 'a', r: 5 })];
  const many = unit && M > 1 ? [O, ...stair(Array.from({ length: M + 1 }, (_, i) => i), '+1', sOf(l, l.a)), ...Array.from({ length: M }, (_, i) => dotp(`p${i + 1}`, [i + 1, f(i + 1)], { pen: 'a', r: i + 1 === M ? 6 : 4.4 }))] : [O, ...stair([0, M], sOf(l, m), sOf(l, dy)), dotp('p1', [M, f(M)], { pen: 'a', r: 6 })];
  const word = (q: Rat): string => `$${N(Q(Math.abs(q.n), q.d))}$ ${q.n < 0 ? '減る' : '増える'}`;
  b.start(eq('y', proPen(l)), {
    label: '問題の式',
    goal: `$x$ が $${N(m)}$ 増えたときの、$y$ の変わり方を調べる`,
    desc: '式のグラフをかいた。グラフの上を、右へ進んでみる',
    fig: make([O], `${altPro(l)} のグラフ`),
  });
  b.add(say(`$x$ が $#b{1}$ 増えると、$y$ は $#c{${sOf(l, l.a)}}$`), {
    label: 'xが1増えるとき',
    goal: 'まず、右へ $1$ だけ進んでみる',
    desc: `右へ $1$ 進むと、${neg ? '下' : '上'}へ $${N(Q(Math.abs(l.a.n), l.a.d))}$ 進む。比例定数と同じ`,
    fig: make(one, `右へ 1 進むと、たてに ${alt(sOf(l, l.a))}`),
    fresh: true,
    why: why('なぜ、1増えるとaだけ変わるの？', `$x$ が $1$ 増えると、かける数が $1$ つ増える。だから、$y$ は $#d{${N(l.a)}}$ の $1$ つ分だけ変わる。`, [
      { lines: [ctr(`x=1" のとき "y=#c{${N(yAt(l, 1))}}`), ctr(`x=2" のとき "y=#c{${N(yAt(l, 2))}}`), ctr(`x=3" のとき "y=#c{${N(yAt(l, 3))}}`)], note: `$${sOf(l, l.a)}$ ずつ変わっている` },
      { play: [1, 2, 3].map((k) => stairsFig(l, { x0: 0, n: 3, show: k })), note: 'どの段も、同じ形', ms: 800 },
    ]),
    quiz: choose('$x$ が $1$ 増えると、$y$ はどうなる？', word(l.a), [
      [word(qneg(l.a)), '比例定数の符号を見よう'],
      !qeq(l.a, Q(1)) && ['$1$ 増える', '$x=1$ のときと $x=2$ のときの $y$ を、くらべてみよう'],
      ['$1$ 倍になる', '「何倍」ではなく、「いくつ変わるか」を見よう'],
    ]),
  });
  b.group({
    label: `${flat(N(m))}増えるときを求める`,
    goal: `$1$ 増えたときの変わり方を、$${N(m)}$ 倍する`,
    desc: `$#d{${N(l.a)}}$ ${m.d === 1 ? `が $#b{${N(m)}}$ ${m.n < 10 ? 'つ' : '個'}分` : `の $#b{${N(m)}}$ 倍`}だから、$#d{${N(l.a)}}×#b{${N(m)}}=#c{${N(dy)}}$`,
    quiz: choose(`$x$ が $${N(m)}$ 増えると、$y$ はどうなる？`, word(dy), [
      [word(qneg(dy)), '増えるのか減るのか、グラフの向きを見よう'],
      !qeq(m, Q(1)) && [word(l.a), 'それは、$x$ が $1$ 増えたときの変わり方だよ'],
      !qeq(m, dy) && [word(m), '$x$ と同じだけ変わるとは、かぎらないよ'],
      [word(Q(l.a.n * m.d + m.n * l.a.d, l.a.d * m.d)), 'たすのではなく、かけるよ'],
    ].map((t) => (t && !/\$0\$/.test(t[0]) ? t : false)) as ([string, string] | false)[]),
  });
  b.step(ctr(`#d{${pMx(l.a, l.dec)}}×#b{${N(m)}}`), { label: '増えた分をかける', desc: `$1$ 増えるごとに $${sOf(l, l.a)}$。${m.d === 1 ? `それが ${tsu(m.n)}分` : `その $${N(m)}$ 倍`}`, fig: make(many, `右へ ${alt(N(m))} 進むと、たてに ${alt(sOf(l, dy))}`), fresh: true, why: whyDown(l) });
  b.step(ctr(`#d{${pMx(l.a, l.dec)}}×#b{${N(m)}}=#c{${N(dy)}}`), { label: '計算する', desc: `$#c{${N(dy)}}$ だから、$y$ は ${word(dy)}`, fig: make([O, ...stair([0, M], sOf(l, m), sOf(l, dy)), dotp('p1', [M, f(M)], { pen: 'a', r: 6 })], `x が ${alt(N(m))} 増えると、y は ${alt(sOf(l, dy))}`) });
  b.add(say(neg ? 'グラフは**右下がり**の直線' : 'グラフは**右上がり**の直線'), {
    label: 'グラフの向きを見る',
    goal: '$y$ が増えるか減るかを、グラフの向きで見る',
    desc: `$a=#d{${N(l.a)}}$ は${neg ? '負' : '正'}の数。$x$ が増えると、$y$ は${neg ? '減る' : '増える'}`,
    fresh: true,
    quiz: choose(`$y=${proMx(l)}$ のグラフは、どんな向き？`, neg ? '右下がり' : '右上がり', [
      [neg ? '右上がり' : '右下がり', '右へ進むと、上がるかな。下がるかな'],
      neg && ['右下がりなので、比例ではない', '右下がりでも、原点を通る直線なら比例だよ'],
      ['真横にのびる', '$x$ が変わると、$y$ も変わるよ'],
    ]),
  });
  const x2 = qmul(m, Q(1));
  return b.done({
    answer: `$y$ は ${word(dy)}`,
    check: `$x=0$ のとき $y=0$、$x=${N(x2)}$ のとき $y=${N(yAt(l, x2))}$。$0$ から $${N(dy)}$ になったので、たしかに ${word(dy)}！`,
    doneGoal: '変わり方が分かった！',
  });
}
export const chgMod: Mod<Chg> = {
  kind: {
    k: 'chg',
    name: 'yの変わり方',
    group: 'グラフ',
    sub: 'xが2倍になる・3増えるとき',
    form: '$y=$ {0} $x$ で、\n$x$ が {1} {a} と、\n$y$ はどうなる？',
    f: [
      { name: '比例定数', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'x の変わる数', keys: ['frac'], ops: '.', size: 's' },
    ],
    o: [{ name: '変わり方', items: [{ v: 'p', t: '増える' }, { v: 't', t: '倍になる' }] }],
    ex: [vals('chg', [3, 4], ['p']), vals('chg', [-2, 3], ['p']), vals('chg', [5, 3], ['t']), vals('chg', ['[2/3]', 6], ['p'])],
  },
  read(v) {
    const l = rCoef(v.f[0], 'x の前の数', 30, 6),
      how = rOpt(v, 0, ['p', 't']),
      m = rNum(v.f[1], 'x の変わる数', { pos: true });
    if (how === 't') {
      if (m.d !== 1 || m.n < 2 || m.n > 10) throw new UserError('何倍かは、2 から 10 までの整数にしてください');
    } else checkSize('x の変わる数', m, 20, 6);
    return { k: 'chg', l, m, how };
  },
  text: (p) => `${flatPro(p.l)} で、xが${flat(nOf(p.l, p.m))}${p.how === 't' ? '倍になる' : '増える'}と？`,
  ask: (p) => ({ text: `$y=${proMx(p.l)}$ で、$x$ の値が $${nOf(p.l, p.m)}$ ${p.how === 't' ? '倍になると、$y$ の値は何倍になるかな。' : '増えると、$y$ の値はどれだけ増える（減る）かな。'}` }),
  start: (p) => (p.how === 't' ? '$y$ が何倍になるかを求める' : '$y$ がどれだけ変わるかを求める'),
  solve: (p) => (p.how === 't' ? solveTimes(p) : solvePlus(p)),
};

/* ================ tbl：表の空らんをうめる ================ */

interface Tbl {
  k: 'tbl';
  l: Pro;
  x0: Rat;
  xs: Rat[];
}
function solveTbl(p: Tbl): ReturnType<Mod<Tbl>['solve']> {
  const { l, x0, xs } = p,
    b = steps(),
    N = (q: Rat | number): string => nOf(l, q);
  const i0 = xs.findIndex((x) => qeq(x, x0)),
    rest = xs.map((_, i) => i).filter((i) => i !== i0);
  const F = new FuncFig({ xs, ys: (x) => yAt(l, x), top: HOP, bottom: HOP, side: true, dec: l.dec });
  const marks = Object.fromEntries(rest.map((i) => [i, '？']));
  const side = sideOf(l);
  b.start(eq('y', '#d{a}x'), {
    label: '比例の式の形',
    goal: '表の空らんをうめる',
    desc: '$y$ は $x$ に比例するから、式は $y=ax$ の形。まず $a$ を求める',
    fig: F.scene({ y: [i0], pick: { [i0]: 'e' }, mark: marks, alt: `x＝${alt(N(x0))} のとき y＝${alt(N(yAt(l, x0)))} だけが分かっている表とグラフ` }),
  });
  findA(b, l, x0, {
    desc: `表で両方が分かっているのは、$x=#b{${N(x0)}}$、$y=#c{${N(yAt(l, x0))}}$ の列`,
    figOut: F.scene({ y: [i0], pick: { [i0]: 'd' }, mark: marks, side: { ...side, hot: true }, alt: `x の段から y の段へ、${alt(side.v)}` }),
  });
  writeForm(b, l);
  const ask = rest.find((i) => qnum(xs[i]) < 0) ?? rest[rest.length - 1],
    ya = yAt(l, xs[ask]);
  b.group({
    label: '空らんを計算する',
    goal: '求めた式に、残りの $x$ を入れる',
    desc: `上の段の数に、どれも $#d{${N(l.a)}}$ をかける`,
    quiz: choose(`$x=${N(xs[ask])}$ のとき、$y$ の値は？`, `$y=${N(ya)}$`, [
      ya.n !== 0 && [`$y=${N(qneg(ya))}$`, '符号のきまりを思い出そう。負の数×負の数は、正の数だよ'],
      [`$y=${nMx(Q(xs[ask].n * l.a.d + l.a.n * xs[ask].d, xs[ask].d * l.a.d), l.dec)}$`, 'たすのではなく、かけるよ'],
      xs[ask].n === 0 && [`$y=${N(l.a)}$`, '$0$ に何をかけても $0$ だよ'],
      [`$y=${N(qmul(l.a, Q(xs[ask].n + xs[ask].d, xs[ask].d)))}$`, '$x$ に入れる数を、たしかめよう'],
    ]),
  });
  const done = [i0];
  rest.forEach((i, j) => {
    done.push(i);
    b.step(eq('y', subLine(l, xs[i])), {
      label: `x＝${flat(N(xs[i]))} の列`,
      desc: `$x=#b{${N(xs[i])}}$ を式に入れる`,
      fig: F.scene({ y: [...done], pick: { [i]: 'c' }, mark: marks, side, drops: [i], alt: `x＝${alt(N(xs[i]))} のとき y＝${alt(N(yAt(l, xs[i])))}。点がグラフに落ちる` }),
      fresh: true,
      ...(j === rest.length - 1 ? { why: l.a.n < 0 || xs.some((x) => x.n < 0) ? whyNeg(l, xs) : whyDouble(l) } : {}),
    });
  });
  b.add(say('点は、**原点を通る直線**の上にならぶ'), {
    label: 'グラフで、たしかめる',
    goal: 'うめた数が正しいかを、点のならびで見る',
    desc: '1つでも計算をまちがえると、その点だけ直線からはずれる',
    fig: F.scene({ on: F.g.line('f', qnum(l.a), 0), eq: `y=${proPen(l)}`, side, alt: `表の点が、${altPro(l)} の直線の上にならんでいる` }),
    fresh: true,
    why: whyStraight(l),
  });
  return b.done({
    answer: `式は $y=${proMx(l)}$。表の $y$ は、左から ${listJa(xs.map((x) => N(yAt(l, x))))}`,
    check: `$y÷x$ が同じかを見ると、${xs.filter((x) => x.n).slice(-2).map((x) => `$${N(yAt(l, x))}÷${pMx(x, l.dec)}=${N(l.a)}$`).join('、')}。どちらも同じ数！`,
    doneGoal: '表がぜんぶうまった！',
  });
}
/** 負の数をかけるときの、y の符号 */
function whyNeg(l: Pro, xs: readonly Rat[]): ReturnType<typeof why> {
  const ns = [-2, -1, 0, 1, 2].map((k) => Q(k * l.a.d)),
    F = new FuncFig({ xs: ns, ys: (x) => yAt(l, x), plane: false, top: HOP, bottom: HOP, dec: l.dec });
  const hs: Hop[] = [...hopsAll('x', 5, `+${l.a.d}`), ...hopsAll('y', 5, sMx(yAt(l, l.a.d), l.dec))];
  return why(
    'xが負の数でも、同じ式でいいの？',
    '比例の式は、$x$ が**負の数でも**そのまま使える。右から左へたどると、同じ数ずつ変わっている。',
    [
      { fig: F.scene({ hops: hs, alt: 'x が同じだけ増えると、y も同じだけ変わる表' }), note: `$x$ が $0$ をこえて負の数になっても、$y$ は $${sMx(yAt(l, l.a.d), l.dec)}$ ずつ変わりつづける` },
      { text: l.a.n < 0 ? `$a=${nOf(l, l.a)}$ は負の数。$x$ が負の数なら、負×負で $y$ は**正の数**になる。` : `$a=${nOf(l, l.a)}$ は正の数。$x$ が負の数なら、正×負で $y$ は**負の数**になる。` },
    ],
    xs.some((x) => !x.n) ? '$x=0$ のときは、$y=0$。$a$ をそのまま書かないように。' : undefined,
  );
}
export const tblMod: Mod<Tbl> = {
  kind: {
    k: 'tbl',
    name: '比例の表をうめる',
    group: '式を求める',
    sub: '1組の値から、残りを計算',
    form: 'y は x に比例し、\n$x=$ {0} のとき $y=$ {1}\nうめたい x {2}',
    f: [
      { name: 'x の値', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'y の値', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'うめたい x の値', keys: [',', 'frac'], ops: '-.', size: 'l' },
    ],
    ex: [vals('tbl', [2, 6, '-2,-1,0,1,3']), vals('tbl', [-4, 12, '-2,0,2,4']), vals('tbl', [6, 4, '-6,-3,0,3'])],
    note: '表の $x$ の段の数を「,」でくぎって入れる',
  },
  read(v) {
    const x0 = rNum(v.f[0], 'x の値'),
      y0 = rNum(v.f[1], 'y の値');
    const { a, dec } = readOne(x0, y0, isDec(...v.f));
    const list = rList(v.f[2], 'うめたい x の値', { minLen: 1, maxLen: 6 });
    list.forEach((q) => checkSize('表の x', q, 200, 6));
    const xs = [x0];
    for (const q of list) if (!xs.some((x) => qeq(x, q))) xs.push(q);
    if (xs.length < 2) throw new UserError('うめたい x に、分かっている x とちがう数を入れてください');
    if (xs.some((x) => Math.abs(qnum(qmul(a, x))) > 3000 || qmul(a, x).d > 24)) throw new UserError('y の値が、大きすぎるか、こまかい分数になります。もう少しきりのよい数にしてください');
    xs.sort((p, q) => qnum(p) - qnum(q));
    return { k: 'tbl', l: { a, dec }, x0, xs };
  },
  text: (p) => `x＝${flat(nOf(p.l, p.x0))} のとき y＝${flat(nOf(p.l, yAt(p.l, p.x0)))} の比例の表`,
  ask: (p) => ({ text: `$y$ は $x$ に比例し、$x=${nOf(p.l, p.x0)}$ のとき $y=${nOf(p.l, yAt(p.l, p.x0))}$。$x$ が ${listJa(p.xs.filter((x) => !qeq(x, p.x0)).map((x) => nOf(p.l, x)))} のときの $y$ を求めて、表をうめよう。` }),
  start: () => '表の空らんをうめる',
  solve: solveTbl,
};
/** 1組の値から、比例定数を読む（式を求める問題で、共通に使う） */
export function readOne(x0: Rat, y0: Rat, dec: boolean): Pro {
  if (!x0.n && !y0.n) throw new UserError('x＝0 のとき y＝0 は、どの比例でもなりたつので、式が1つに決まりません。0 でない x の値を入れてください');
  if (!x0.n) throw new UserError('比例では、x＝0 のとき、かならず y＝0 です。x の値と y の値を見直してください');
  if (!y0.n) throw new UserError('x が 0 でないのに y＝0 だと、比例定数が 0 になってしまいます。y の値を見直してください');
  checkSize('x の値', x0, 200, 6);
  checkSize('y の値', y0, 2000, 6);
  const a = qdiv(y0, x0);
  if (a.d > 12 && !(dec && qdecPlaces(a) >= 0)) throw new UserError('比例定数が、こまかい分数になります。もう少しきりのよい数にしてください');
  if (Math.abs(qnum(a)) > 500) throw new UserError('比例定数が大きすぎます。もう少し小さい数にしてください');
  return { a, dec: dec && qdecPlaces(a) >= 0 };
}
