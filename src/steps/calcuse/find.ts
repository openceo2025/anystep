/* 積の形にして、整数をさがす問題。
 *   facn  x²+nx+c が因数分解できる自然数 n
 *   dsq   x²−y²=N をみたす自然数 x、y／ n²+N が、ある整数の2乗になる自然数 n
 * どれも「かけて□になる組を、もれなく書き出す」表で進める。 */
import { UserError } from '../../core/step.ts';
import { paper, table, type Cell } from '../../figure/chart.ts';
import type { Scene } from '../../figure/scene.ts';
import { choose, steps, tsu, why, type Ng } from '../../kit/build.ts';
import { calc0, ctr, say } from '../../kit/line.ts';
import type { KitSolution, Quiz } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import type { Part } from './core.ts';
import { Lfig } from './figs.ts';

/** かけて n になる、自然数の組（大きい数, 小さい数） */
export const pairs = (n: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let i = 1; i * i <= n; i++) if (n % i === 0) out.push([n / i, i]);
  return out;
};
const g1 = (v: number): string => (v < 0 ? `(${v})` : `${v}`);
function tabFig(rows: (string | Cell)[][], alt: string, o: { size?: number } = {}): Scene {
  const t = table('t', rows, { head: 'row', rowH: rows.length > 7 ? 24 : 29, size: rows.length > 7 ? 13.5 : (o.size ?? 15) });
  return paper(t.els, t.h, alt);
}
const list = (a: readonly number[]): string => a.map((v) => `$${v}$`).join('、');

/* ---- 因数分解できる n ---- */

/** n の値と、2つの数の組 */
export function facnOf(c: number): { p: number; q: number; n: number }[] {
  const a = pairs(Math.abs(c));
  return a.flatMap(([m, s]) => (c > 0 ? [{ p: s, q: m, n: m + s }] : m > s ? [{ p: -s, q: m, n: m - s }] : [])).sort((x, y) => x.n - y.n);
}
function solveFacn(c: number): KitSolution {
  const b = steps();
  const all = pairs(Math.abs(c));
  const res = facnOf(c).sort((x, y) => y.n - x.n);
  const cs = c > 0 ? `+${c}` : `${c}`;
  const ansN = [...res].map((r) => r.n).sort((x, y) => x - y);
  const rows = (st: 0 | 1 | 2): (string | Cell)[][] => [
    [c > 0 ? `"かけて "${c}` : `"かけて "${c}`, '"たすと n"', '"因数分解した形"'],
    ...all.map(([m, s]): (string | Cell)[] => {
      const p = c > 0 ? s : -s,
        n = m + p,
        ok = n > 0;
      return [`${g1(p)}×${m}`, st ? { v: ok ? `${n}` : `"0 は×"`, pen: ok ? 'e' : 'g', bold: ok } : '"？"', st > 1 && ok ? { v: p === m ? `(x+${m})^2` : `(x${p < 0 ? p : `+${p}`})(x+${m})` } : ''];
    }),
  ];
  const alt = `かけて ${String(c).replace('-', '−')} になる組の表`;
  b.start(ctr(`x^2+nx${cs}`), { label: '問題の式', goal: '因数分解できる n を、ぜんぶさがす', desc: `$n$ は自然数。${c > 0 ? '1つとはかぎらない' : '1つとはかぎらない。おわりの数は負の数'}`, fig: tabFig([rows(0)[0], ['"？"', '"？"', '']], alt) });
  b.add(ctr(`x^2+(#c{p}+#d{q})x+#c{p}#d{q}=(x+#c{p})(x+#d{q})`), {
    label: '公式とくらべる',
    goal: 'n と、おわりの数の関係を見つける',
    desc: `$x$ の係数 $n$ は、2つの数の**和**。おわりの $${c}$ は、2つの数の**積**`,
    quiz: choose('$(x+p)(x+q)$ になるとき、$n$ は何？', '$p$ と $q$ の和', [['$p$ と $q$ の積', '積は、おわりの数のほうだよ'], [`$${c}$ と同じ数`, 'おわりの数と、まん中の数を、くらべよう'], ['どんな数でもよい', '$p$ と $q$ が決まると、$n$ も決まるね']]),
    why: why('なぜ、先に積から考えるの？', `かけて $${c}$ になる整数の組は、数が少ない。たして $n$ になる組は、いくらでもある。`, [{ text: `和からさがすと、$1+100$、$2+50$…と、きりがない。**積**なら、$${Math.abs(c)}$ の約数だけを調べればすむ。` }]),
    fresh: true,
  });
  const wrongN = all.length > 1 ? all.length - 1 : 2;
  b.add(say(all.map(([m, s]) => `$${g1(c > 0 ? s : -s)}×${m}$`).join('、')), {
    label: '積の組を書き出す',
    goal: `かけて ${String(c).replace('-', '−')} になる組を、もれなく書く`,
    desc: `$1$ から順に、$${Math.abs(c)}$ の約数をさがす。${c > 0 ? '$n$ は自然数なので、どちらも正の数の組でよい' : '積が負なので、2つの数の符号はちがう。和が正になるように、大きいほうを正にする'}`,
    quiz: choose(`かけて $${c}$ になる組は、いくつある？${c < 0 ? '（大きいほうが正）' : '（正の数）'}`, `${all.length} 組`, [[`${wrongN} 組`, all.length > 1 ? '$1×$ の組も、わすれずに数えたかな？' : '1から順に、わりきれるか、たしかめよう'], [`${all.length + 1} 組`, '同じ組を、2回数えていないかな？'], [`${all.length + 2} 組`, '順番を入れかえただけの組は、同じ組だよ']]),
    fig: tabFig(rows(0), alt),
    why: why('もれなく書き出すには？', `小さいほうの数を、$1, 2, 3$…と順に大きくしていく。2つの数の大きさが入れかわったら、おわり。`, [{ fig: tabFig(rows(0).map((r) => [r[0]]), alt), note: '小さいほうが、上から順に大きくなっている' }], `$1×${Math.abs(c)}$ を書きわすれるまちがいが多い。`),
    fresh: true,
  });
  const ans = ansN.length ? ansN.map((n) => `$${n}$`).join('、') : '';
  const zero = c < 0 && all.some(([m, s]) => m === s);
  if (!ansN.length) {
    b.add(say('どの組も、和が自然数にならない。'), { label: '和を求める', goal: 'それぞれの組をたして、n を求める', desc: 'たすと $0$ になる組しかない。$0$ は自然数ではない', fig: tabFig(rows(1), alt), quiz: choose('$n$ にできる自然数は？', '1つも無い', [['$1$', '表の和を見よう'], ['どんな自然数でもよい', '表の組のほかには、整数の組は無かったね']]), why: why('0 は、答えに入らないの？', '自然数は、$1, 2, 3$…のこと。$0$ はふくまない。', [{ lines: [ctr(`x^2+0×x${cs}=x^2${cs}`)], note: '$n=0$ なら因数分解できるけれど、問題は「自然数」と言っている' }]), fresh: true });
    return b.done({ answer: 'あてはまる自然数 $n$ は無い', check: `$n=0$ のときだけ、$x^2${cs}$ が因数分解できる`, doneGoal: '無いことが分かった' });
  }
  b.add(say(`$n=$ ${res.map((r) => `$${r.p < 0 ? `${r.q}-${-r.p}` : `${r.p}+${r.q}`}=${r.n}$`).join('、')}`), {
    label: 'それぞれ、たす',
    goal: '組ごとに和を求めて、n にする',
    desc: `組が決まると、$n$ も1つ決まる。${zero ? '和が $0$ の組は、自然数にならないのではずす。' : ''}`,
    quiz: choose('$n$ にあてはまる自然数を、ぜんぶえらぶと？', ans, ([
      ansN.length > 1 ? [ansN.slice(0, -1).map((n) => `$${n}$`).join('、'), `$1×${Math.abs(c)}$ の組も、たしかめたかな？`] : null,
      c < 0 ? [facnOf(-c).map((r) => `$${r.n}$`).join('、'), '積が負の数だよ。2つの数の符号は、どうなる？'] : null,
      [`$${Math.abs(c)}$ の約数 ぜんぶ`, '約数そのものではなくて、組の**和**が $n$ だよ'],
      [[...ansN.slice(0, -1), ansN[ansN.length - 1] + 1].map((n) => `$${n}$`).join('、'), 'もう一度、1つずつたしてみよう'],
    ] as (Ng | null)[]).filter((x): x is Ng => !!x && x[0] !== ans && x[0] !== '')),
    fig: tabFig(rows(1), alt),
    why: why('答えが、いくつもあっていいの？', '問題は「因数分解できる $n$ をぜんぶ」と聞いている。組の数だけ、式ができる。', [{ lines: res.slice(0, 3).map((r) => calc0(`x^2+${r.n === 1 ? '' : r.n}x${cs}=${r.p === r.q ? `(x+${r.p})^2` : `(x${r.p < 0 ? r.p : `+${r.p}`})(x+${r.q})`}`)), note: 'どれも、おわりの数は同じ。まん中だけがちがう' }]),
    fresh: true,
  });
  b.add(say(`$n=$ ${ans}`), {
    label: '答えをまとめる',
    goal: '小さい順にならべて、答える',
    desc: '表の右の列のように、本当に因数分解できることも、たしかめておこう',
    fig: tabFig(rows(2), alt),
    fresh: true,
  });
  const r0 = res[0];
  return b.done({ answer: `$n=$ ${ans}`, check: `$n=${r0.n}$ なら、$(x${r0.p < 0 ? r0.p : `+${r0.p}`})(x+${r0.q})=x^2+${r0.n === 1 ? '' : r0.n}x${cs}$。展開すると、もとの形にもどる`, doneGoal: 'もれなく見つかった！' });
}

/* ---- 2乗の差 ---- */

/** 大きい数・小さい数（どちらも自然数） */
export function dsqOf(N: number): { a: number; b: number; x: number; y: number }[] {
  return pairs(N)
    .filter(([a, b]) => (a + b) % 2 === 0 && a > b)
    .map(([a, b]) => ({ a, b, x: (a + b) / 2, y: (a - b) / 2 }));
}
function solveDsq(N: number, mode: 'xy' | 'nk'): KitSolution {
  const b = steps();
  /* X が大きいほう、Y が小さいほう。nk では、X=k、Y=n */
  const [X, Y] = mode === 'xy' ? ['x', 'y'] : ['k', 'n'];
  const all = pairs(N),
    res = dsqOf(N);
  const alt = `かけて ${N} になる、${X}＋${Y} と ${X}−${Y} の組の表`;
  const head = [`${X}+${Y}`, `${X}-${Y}`, X, Y];
  const rows = (st: 0 | 1 | 2): (string | Cell)[][] => [
    head,
    ...all.map(([p, q]): (string | Cell)[] => {
      const ok = (p + q) % 2 === 0 && p > q,
        half = (p + q) % 2 !== 0;
      if (!st) return [`${p}`, `${q}`, '"？"', '"？"'];
      const w = (v: number): Cell => ({ v: half ? `${v / 2}` : `${v / 2}`, pen: ok ? 'e' : 'g', bold: ok });
      return [`${p}`, `${q}`, w(p + q), w(p - q)];
    }),
  ];
  const Lf = (st: 0 | 1 | 2): Scene => Lfig(8, 4.4, st, { big: X, small: Y, diff: `${X}-${Y}`, sum: `${X}+${Y}`, ...(st === 0 ? { sqBig: `${N}`, sqSmall: `${Y}^2` } : {}), area: `${N}` }, st ? `よこ ${X}＋${Y}、たて ${X}−${Y}、面積 ${N} の長方形` : `1辺 ${X} の正方形から、1辺 ${Y} の正方形をとった残りの面積が ${N}`).fig!;
  if (mode === 'xy') b.start(ctr(`x^2-y^2=${N}`), { label: '問題の式', goal: 'あてはまる自然数の組を、ぜんぶさがす', desc: 'L の形の面積が、分かっている数になる図', fig: Lf(0) });
  else {
    b.start(ctr(`n^2+${N}`), { label: '問題の式', goal: 'n²＋□ が整数の2乗になる n をさがす', desc: '「ある整数の2乗になる」を、式で書くことを考えよう', fig: Lf(0) });
    b.add([say('ある整数を $k$（自然数）とすると、'), ctr(`n^2+${N}=k^2`), ctr(`k^2-n^2=${N}`)], {
      label: '式に表す',
      goal: '「ある整数の2乗」を、文字で表す',
      desc: `$n^2$ を右辺にうつして、2乗の差の形にする`,
      quiz: choose('「ある整数の2乗になる」を、式にすると？', `$n^2+${N}=k^2$`, [[`$n^2+${N}=k$`, '「2乗になる」だから、$k$ のままではないね'], [`$n^2+${N}=2k$`, '2乗と2倍は、ちがうよ'], [`$n^2+${N}=n^2$`, '左と右が同じ $n$ だと、いつまでも等しくならないよ']]),
      why: why('なぜ、別の文字 k を使うの？', '何の2乗になるかは、まだ分からない。分からない数は、文字でおいておく。', [{ text: `大きいほうの正方形の1辺が $k$、小さいほうの1辺が $n$。面積の差が $${N}$ になる。` }, { fig: Lf(0) }]),
      fresh: true,
    });
  }
  b.add(ctr(`(#a{${X}+${Y}})(#b{${X}-${Y}})=${N}`), {
    label: '積の形にする',
    goal: '左辺を因数分解して、かけ算の形にする',
    desc: '2乗の差は、和と差の積。L の形を切ってつなぐと、1つの長方形になる',
    quiz: choose(`$${X}^2-${Y}^2$ を因数分解すると？`, `$(${X}+${Y})(${X}-${Y})$`, [[`$(${X}-${Y})^2$`, '展開すると、まん中の項が出てくるよ'], [`$(${X}+${Y})^2$`, '展開すると、まん中の項が出てくるよ'], [`$${X}${Y}(${X}-${Y})$`, '展開して、もとの式にもどるか、たしかめよう']]),
    fig: Lf(2),
    tween: Lfig(8, 4.4, 2, { big: X, small: Y, diff: `${X}-${Y}`, sum: `${X}+${Y}`, area: `${N}` }, alt).tween,
    ms: 1700,
    why: why('なぜ、積の形にすると、さがせるの？', `かけて $${N}$ になる自然数の組は、少ししかない。たし算・ひき算の形のままだと、いくらでもためすことになる。`, [{ lines: Array.from({ length: Math.ceil(all.length / 3) }, (_, i) => ctr(`${i ? '=' : `${N}=`}${all.slice(3 * i, 3 * i + 3).map(([p, q]) => `${p}×${q}`).join('=')}`)), note: `${tsu(all.length)}の組だけを調べればよい` }]),
    fresh: true,
  });
  b.add([say(`$${X}+${Y}$ は、$${X}-${Y}$ より大きい。`), say(all.map(([p, q]) => `$${p}×${q}$`).join('、'))], {
    label: '積の組を書き出す',
    goal: `かけて ${N} になる自然数の組を、もれなく書く`,
    desc: `$${Y}$ は自然数だから、たした $${X}+${Y}$ のほうが大きい。大きいほうを $${X}+${Y}$ にする`,
    quiz: choose(`$${X}+${Y}$ と $${X}-${Y}$ では、どちらが大きい？`, `$${X}+${Y}$`, [[`$${X}-${Y}$`, `$${Y}$ は自然数。たすのと、ひくのとでは、どちらが大きくなる？`], ['どちらともいえない', `$${Y}$ が $1$ 以上だと、どうなるかな？`]]),
    fig: tabFig(rows(0), alt),
    why: why('大きいほうを決めると、何がいいの？', `$${N}=1×${N}$ と $${N}×1$ の、どちらを使うかまよわなくてすむ。調べる組が半分になる。`, [{ text: `$${X}+${Y}=1$ だとすると、$${X}$ も $${Y}$ も自然数にはできないね。` }], `$1×${N}$ の組を、わすれないようにしよう。`),
    fresh: true,
  });
  const [p, q] = all[0];
  b.add([say(`$${X}+${Y}=${p}$、$${X}-${Y}=${q}$ のとき、`), say(`2つの式をたすと $2${X}=${p + q}$、$${X}=${(p + q) / 2}$`), say(`2つの式をひくと $2${Y}=${p - q}$、$${Y}=${(p - q) / 2}$`)], {
    label: '1つめの組で求める',
    goal: `組ごとに、${X} と ${Y} を求める`,
    desc: `たすと $${Y}$ が消え、ひくと $${X}$ が消える。連立方程式と同じ`,
    quiz: choose(`$${X}+${Y}=${p}$、$${X}-${Y}=${q}$ のとき、$${X}$ は？`, `$${(p + q) / 2}$`, ([[`$${p + q}$`, `たして出てくるのは $2${X}$ だよ`], [`$${(p - q) / 2}$`, `それは $${Y}$ の値だよ`], [`$${p}$`, `$${p}$ は、$${X}+${Y}$ の値だよ`]] as Ng[]).filter(([a]) => a !== `$${(p + q) / 2}$`).filter((x, i, a) => a.findIndex((y) => y[0] === x[0]) === i)),
    fig: tabFig(rows(0).map((r, i) => (i === 1 ? rows(1)[1] : r)), alt),
    why: why('たす・ひくで求まるのは、なぜ？', `$(${X}+${Y})+(${X}-${Y})=2${X}$ で、$${Y}$ が消えるから。`, [{ lines: [calc0(`(${X}+${Y})+(${X}-${Y})=2${X}`), calc0(`(${X}+${Y})-(${X}-${Y})=2${Y}`)] }]),
    fresh: true,
  });
  const good = (r: { x: number; y: number }): string => (mode === 'xy' ? `$x=${r.x}$、$y=${r.y}$` : `$${r.y}$`);
  const why0 = all.some(([a, c]) => (a + c) % 2) ? `和と差の一方だけが奇数の組は、$${X}$ が整数にならない。` : '';
  const why1 = all.some(([a, c]) => a === c) ? `和と差が同じ組は、$${Y}=0$ になり、自然数にならない。` : '';
  if (!res.length) {
    b.add(say('どの組も、自然数にならない。'), {
      label: 'のこりの組も調べる',
      goal: '自然数になる組だけを、答えにする',
      desc: why0 + why1,
      quiz: choose('あてはまる自然数は、ある？', '1組も無い', [['1組ある', '表の数が、どちらも自然数になっている行は、あるかな？'], ['2組ある', '表の数が、どちらも自然数になっている行は、あるかな？']]),
      fig: tabFig(rows(1), alt),
      why: why('答えが無いことも、あるの？', '全部の組を調べて、1つも合わなければ「無い」といえる。もれなく調べたから、言い切れる。', [{ fig: tabFig(rows(1), alt) }]),
      fresh: true,
    });
    return b.done({ answer: mode === 'xy' ? 'あてはまる自然数の組は無い' : 'あてはまる自然数 $n$ は無い', check: `$${N}$ の約数の組を、ぜんぶ調べた：${all.map(([a, c]) => `$${a}×${c}$`).join('、')}`, doneGoal: '無いことが分かった' });
  }
  b.add([...res.map((r) => say(`$${r.a}×${r.b}$ → $${X}=${r.x}$、$${Y}=${r.y}$`))].slice(0, 8), {
    label: 'のこりの組も調べる',
    goal: '自然数になる組だけを、答えにする',
    desc: all.length === 1 ? '組は1つだけ。もう調べおわっている' : why0 + why1 || `どの組も、$${X}$ と $${Y}$ が自然数になる`,
    quiz: choose(mode === 'xy' ? 'あてはまる自然数の組は、いくつある？' : 'あてはまる自然数 $n$ は、いくつある？', `${tsu(res.length)}`, ([[tsu(all.length), '$x$ も $y$ も自然数になるか、1組ずつたしかめよう'.replace('$x$', `$${X}$`).replace('$y$', `$${Y}$`)], [tsu(res.length + 1), '表を見て、数えなおそう'], res.length > 1 ? [tsu(res.length - 1), '$1×$ の組も、数えたかな？'] : [tsu(res.length + 2), '表を見て、数えなおそう']] as Ng[]).filter((x, i, a) => x[0] !== tsu(res.length) && a.findIndex((y) => y[0] === x[0]) === i)) as Quiz[],
    fig: tabFig(rows(1), alt),
    why: all.length > res.length ? why('使えない組があるのは、なぜ？', `和が奇数だと、$2${X}$ が奇数になり、$${X}$ が整数にならない。$${Y}=0$ も、自然数ではない。`, [{ fig: tabFig(rows(1), alt), note: '灰色の行は、使えない組' }]) : why('答えが、1つとはかぎらないの？', 'かけ算の組が1つ決まるごとに、答えが1つできる。だから、組を全部調べる。', [{ fig: tabFig(rows(1), alt) }]),
    fresh: true,
  });
  const ansL = mode === 'xy' ? res.map(good) : [list([...res].sort((x, y) => x.y - y.y).map((r) => r.y))];
  if (mode === 'nk') b.add(say(`$n=$ ${ansL[0]}`), { label: '問題に答える', goal: '聞かれている n だけを答える', desc: `$k$ は、さがすために使った文字。答えるのは $n$ だけ`, quiz: choose('答えるのは、どの文字の値？', '$n$', [['$k$', '$k$ は、自分でおいた文字だよ。問題文を見なおそう'], ['$n$ と $k$ の両方', '問題文は、何を求めなさいと言っていたかな？']]), fresh: true });
  const c = res[0];
  return b.done({
    answer: mode === 'xy' ? (res.length > 3 ? res.map((r) => `$(${r.x}, ${r.y})$`).join('、') : res.map(good).join('\n')) : `$n=$ ${ansL[0]}`,
    check: mode === 'xy' ? `もとの式に入れると、$${c.x}^2-${c.y}^2=${c.x ** 2}-${c.y ** 2}=${N}$` : `$n=${c.y}$ なら、$${c.y}^2+${N}=${c.y ** 2 + N}=${c.x}^2$。たしかに整数の2乗`,
    doneGoal: 'もれなく見つかった！',
  });
}

const G = '整数をさがす';
export const FIND: Part[] = [
  {
    kind: {
      k: 'facn',
      name: '因数分解できる n',
      group: G,
      sub: 'x²＋nx＋12 の n をさがす',
      form: 'x²＋nx＋□ が因数分解できる\n自然数 n をぜんぶ求める。\n□ ＝ {0}',
      f: [{ name: '□の数', ops: '-', size: 's' }],
      ex: [vals('facn', [12]), vals('facn', [-6]), vals('facn', [16])],
    },
    read(v) {
      const c = rInt(v.f[0], '□の数', { min: -120, max: 120, nz: true });
      const s = `x²＋nx${c > 0 ? '＋' : '−'}${Math.abs(c)}`;
      return { text: `${s} が因数分解できる自然数 n`, ask: { text: `$x^2+nx${c > 0 ? '+' : ''}${c}$ が、整数を使って因数分解できるような自然数 $n$ を、ぜんぶ求めよう。` }, start: '因数分解できる n を、ぜんぶさがす', solve: () => solveFacn(c), data: { c } };
    },
  },
  {
    kind: {
      k: 'dsq',
      name: '2乗の差と自然数',
      group: G,
      sub: 'x²−y²＝15 をみたす自然数',
      form: '{a}\n□ ＝ {0}',
      f: [{ name: '□の数', ops: '', size: 's' }],
      o: [{ name: '問題', items: [{ v: 'xy', t: 'x²−y²＝□ をみたす自然数 x、y' }, { v: 'nk', t: 'n²＋□ が整数の2乗になる自然数 n' }] }],
      ex: [vals('dsq', [15], ['xy']), vals('dsq', [15], ['nk']), vals('dsq', [24], ['xy']), vals('dsq', [45], ['nk'])],
    },
    read(v) {
      const N = rInt(v.f[0], '□の数', { min: 0, max: 400 }),
        m = rOpt(v, 0, ['xy', 'nk'] as const);
      if (N === 0) throw new UserError(m === 'xy' ? '0 だと、x と y が同じ数なら、いくらでも成り立ってしまいます。1 以上の整数にしてください' : '0 だと、n² そのものなので、どんな n でもよくなってしまいます。1 以上の整数にしてください');
      return {
        text: m === 'xy' ? `x²−y²＝${N} をみたす自然数 x、y` : `n²＋${N} が整数の2乗になる自然数 n`,
        ask: { text: m === 'xy' ? `$x^2-y^2=${N}$ をみたす自然数 $x$、$y$ の組を、ぜんぶ求めよう。` : `$n^2+${N}$ が、ある整数の2乗になるような自然数 $n$ を、ぜんぶ求めよう。` },
        start: 'あてはまる自然数を、ぜんぶさがす',
        solve: () => solveDsq(N, m),
        data: { N, m },
      };
    },
  },
];
