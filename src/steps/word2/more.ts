/* 「ノート1冊はペン1本より60円高い。ノート3冊とペン2本で…」のように、1つ分の値段のちがいと、代金の合計から求める問題。
 * 教科書でもワークでもよく出るが、2通りの買い方（set）では打てないので、べつの型にしてある。 */
import { at, bars, sheet } from '../../figure/story.ts';
import { txt, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Simul } from '../../kit/simul.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { shelf } from './sets.ts';
import { Flow, askAns, askE, askXY, by, cramer, fitMoney, isNat, lin, nd, num, nx, pd, td, whyTwo, type Kn, type Word } from './word.ts';

interface MoreP {
  d: number;
  a: number;
  b: number;
  T: number;
  it: string;
  up: boolean;
}
interface Item {
  A: string;
  B: string;
  uA: string;
  uB: string;
  what: string;
  /** 1つめが高いときの、1つめ・2つめの値段の範囲 */
  pa: [number, number];
  pb: [number, number];
}
const ITEM: Record<string, Item> = {
  note: { A: 'ノート', B: 'ペン', uA: '冊', uB: '本', what: '値段', pa: [120, 200], pb: [60, 150] },
  fruit: { A: 'りんご', B: 'みかん', uA: '個', uB: '個', what: '値段', pa: [110, 200], pb: [40, 90] },
  cake: { A: 'ケーキ', B: 'プリン', uA: '個', uB: '個', what: '値段', pa: [280, 450], pb: [150, 250] },
  zoo: { A: '大人', B: '子ども', uA: '人', uB: '人', what: '入園料', pa: [500, 900], pb: [200, 400] },
};
const word = (up: boolean): string => (up ? '高い' : '安い');

export const more: Word<MoreP> = {
  kind: {
    k: 'more',
    name: '値段のちがいと代金',
    group: '個数と代金',
    sub: '1冊は1本より60円高い。3冊と2本で…',
    form: '{a}がある。\n1つめの値段は、2つめより {0} 円{b}。\n1つめ {1} と、2つめ {2} で {3} 円',
    f: [
      { name: '値段のちがい', ops: '', size: 's' },
      { name: '1つめの数', ops: '', size: 's' },
      { name: '2つめの数', ops: '', size: 's' },
      { name: '代金の合計', ops: '', size: 'm' },
    ],
    o: [
      { name: '品物', items: [{ v: 'note', t: 'ノートとペン' }, { v: 'fruit', t: 'りんごとみかん' }, { v: 'cake', t: 'ケーキとプリン' }, { v: 'zoo', t: '大人と子どもの入園料' }] },
      { name: '高いか安いか', items: [{ v: 'up', t: '高い' }, { v: 'down', t: '安い' }] },
    ],
    ex: [vals('more', [60, 3, 2, 680], ['note', 'up']), vals('more', [400, 2, 3, 2300], ['zoo', 'up']), vals('more', [30, 5, 2, 760], ['note', 'down'])],
    note: '1つ分の値段を、それぞれ求める',
  },
  make: (t) =>
    until(() => {
      const it = t.pick(Object.keys(ITEM)),
        I = ITEM[it],
        a = t.ri(1, 5),
        b = t.ri(1, 5),
        x = by(t, I.pa[0], I.pa[1], 10),
        y = by(t, I.pb[0], I.pb[1], 10);
      /* 1つと1つだけだと「和と差」の問題になり、2けたの型と同じになってしまう */
      if (x === y || a + b < 3) return null;
      return vals('more', [Math.abs(x - y), a, b, a * x + b * y], [it, x > y ? 'up' : 'down']);
    }),
  read: (v) => ({
    it: rOpt(v, 0, ['note', 'fruit', 'cake', 'zoo'] as const),
    up: rOpt(v, 1, ['up', 'down'] as const) === 'up',
    d: rInt(v.f[0], '値段のちがい', { min: 1, max: 999999 }),
    a: rInt(v.f[1], '1つめの数', { min: 1, max: 99 }),
    b: rInt(v.f[2], '2つめの数', { min: 1, max: 99 }),
    T: rInt(v.f[3], '代金の合計', { min: 1, max: 999999 }),
  }),
  text: ({ d, a, b, T, it, up }) => {
    const { A, B, uA, uB } = ITEM[it];
    return `${A}1${uA}は${B}1${uB}より${d}円${word(up)}、${a}${uA}と${b}${uB}で${T}円`;
  },
  ask: ({ d, a, b, T, it, up }) => {
    const { A, B, uA, uB, what } = ITEM[it];
    return it === 'zoo'
      ? `ある動物園の入園料は、大人1人のほうが、子ども1人より ${d} 円${word(up)}。大人 ${a} 人と子ども ${b} 人で入ると、合わせて ${T} 円になる。大人1人、子ども1人の入園料は、それぞれ何円？`
      : `${A}1${uA}の${what}は、${B}1${uB}の${what}より ${d} 円${word(up)}。${A} ${a} ${uA}と${B} ${b} ${uB}を買うと、代金は ${T} 円。${A}1${uA}と${B}1${uB}の${what}は、それぞれ何円？`;
  },
  start: ({ it }) => `${ITEM[it].A}と${ITEM[it].B}の、1${ITEM[it].uA}分の${ITEM[it].what}を求める`.replace('1冊分', '1つ分').replace('1個分', '1つ分'),
  solve: ({ d, a, b, T, it, up }) => {
    const { A, B, uA, uB, what } = ITEM[it];
    /* 入園料は「1つ分・代金」とは言わないので、言葉をかえる */
    const [one, sum] = it === 'zoo' ? ['1人分', '合わせた入園料'] : ['1つ分', '代金の合計'];
    const s = up ? 1 : -1,
      sg = up ? '+' : '-';
    const nA = `${A}1${uA}の${what}`,
      nB = `${B}1${uB}の${what}`;
    const r = cramer(1, -1, s * d, a, b, T)!,
      { x, y } = r;
    const ok = isNat(x) && isNat(y);
    const e1 = `x=y${sg}${d}`,
      e2 = `${lin(a, b)}=${T}`;
    const f = new Flow(new Simul(e1, e2));
    const fig = (k: number, v: Kn = {}): Scene => {
      const [va, vb] = [v.x ? nd(v.x) : k ? 'x' : '？', v.y ? nd(v.y) : k ? 'y' : '？'];
      const hot1 = k === 2 || v.on === 0 || !!v.both,
        hot2 = k === 3 || v.on === 1 || !!v.both;
      /* 値段が分かるまでは、ちがいを短いほうの半分くらいにかく。分かったら、ほんとうの長さにする（文字が入らないほど短くはしない） */
      const low = up ? y : x;
      const gap = v.x && v.y && num(low) > 0 ? Math.max(1.3, Math.min(6, (4 * d) / num(low))) : 2;
      const diff = { n: gap, v: `${d}"円"`, pen: 'b' as const, dash: true, ...(hot1 ? { hot: true } : {}) };
      const rowA = { name: `${A}1${uA}`, parts: [{ n: up ? 4 + gap : 4, v: `${va}"円"`, pen: k ? ('a' as const) : ('g' as const), id: 'a' }, ...(up ? [] : [{ ...diff, id: 'd' }])] },
        rowB = { name: `${B}1${uB}`, parts: [{ n: up ? 4 : 4 + gap, v: `${vb}"円"`, pen: k ? ('c' as const) : ('g' as const), id: 'b' }, ...(up ? [{ ...diff, id: 'd' }] : [])] };
      return sheet(
        `${nA}は、${nB}より${d}円${word(up)}ことを表す2本の帯と、${A}${a}${uA}と${B}${b}${uB}で${T}円の図${k ? `。${nA}は ${v.x ? td(v.x) : 'x'} 円、${nB}は ${v.y ? td(v.y) : 'y'} 円` : ''}`,
        [
          (yy) => {
            const t = txt('t1', at(0, yy + 8), `${one}の${what}をくらべる`, { size: 13, bold: true, anchor: 'l', enter: 'none', ...(hot1 ? { pen: 'b' as const } : {}) });
            const z = bars('m', [rowA, rowB], { y: yy + 18, h: 25, gap: 4, max: 4 + gap, nameW: 72 });
            return { els: [t, ...z.els], h: z.h };
          },
          (yy) => shelf('p', yy, { a, b, va, vb, T: `${T} 円`, on: k > 0, title: sum, hot: hot2 }),
        ],
        { gap: 12 },
      );
    };
    f.draw({ fig: fig(0), desc: `上は、${one}の${what}のくらべっこ。下は、${sum}。${nA}と${nB}が分からない` });
    f.let(nA, '円', nB, '円', {
      fig: fig(1),
      quiz: askXY(`${nA} と ${nB}`, [
        [`${A}の数 と ${B}の数`, `数は ${a} ${uA}と ${b} ${uB}で、もう分かっているよ`],
        [`${nA} と ${what}のちがい`, `ちがいは ${d} 円と、もう分かっているよ`],
        [`${nA} と ${sum}`, `合計は ${T} 円と、もう分かっているよ`],
      ]),
      why: whyTwo(nA, nB, `${a > 1 ? a : ''}(y${sg}${d})+${nx(b, 'y')}=${T}`, `${A}のほうを $y${sg}${d}$ と書けば、文字1つでもできる。文字を2つ使うと、文を順に式にできる`),
    });
    f.eq(0, {
      fig: fig(2),
      desc: `$x$ は、$y$ より ${d} 円${word(up)}。${up ? '長い' : '短い'}ほうの帯が $x$`,
      quiz: askE(`「${d} 円${word(up)}」の式は、どれ？`, e1, [
        [`x=y${up ? '-' : '+'}${d}`, `それだと、${A}のほうが${up ? '安く' : '高く'}なってしまうよ。帯の長さを見よう`],
        [`x+y=${d}`, `${d} 円は、2つを合わせた${what}ではなく、**ちがい**だよ`],
        [`x=${d}y`, `「${d} 円${word(up)}」は、${d} 倍ではないよ`],
      ]),
      why: why(`なぜ、y のほうに ${d} を${up ? 'たす' : 'ひく'}の？`, `${up ? '安い' : '高い'}ほうの $y$ 円に ${d} 円を${up ? 'たす' : 'ひく'}と、ちょうど $x$ 円と等しくなるから。`, [
        { fig: fig(2), note: up ? `下の帯に、点線の ${d} 円をつぎたすと、上の帯と同じ長さ` : `下の帯から、点線の ${d} 円の分をとると、上の帯と同じ長さ` },
        { lines: ctr(up ? `100+${d}=${100 + d}` : `${100 + d}-${d}=100`), note: `たとえば${B}1${uB}が ${up ? 100 : 100 + d} 円なら、${A}1${uA}は ${up ? 100 + d : 100} 円。$y$ 円でも、同じように書ける` },
      ], `「${word(up)}」と読んで、すぐに $x${sg}${d}$ と書かないように。**どちらが高いか**を先に考えよう。`),
    });
    f.eq(1, {
      fig: fig(3),
      desc: `${A} ${a} ${uA}で $${nx(a, 'x')}$ 円、${B} ${b} ${uB}で $${nx(b, 'y')}$ 円。合わせて ${T} 円`,
      quiz: askE(`${sum}の式は、どれ？`, e2, [
        a !== b && [`${lin(b, a)}=${T}`, `$x$ は${A}のほうだよ。${A}は、いくつ分かな？`],
        [`${a + b}(x+y)=${T}`, `${A}と${B}は、数がべつべつだよ。べつべつにかけよう`],
        (a > 1 || b > 1) && [`x+y=${T}`, `それは、1つずつのときの合計だよ`],
        a === b && [`${lin(a, b)}=${T + d}`, `合計は ${T} 円だよ。ちがいの ${d} 円は、①で使ったね`],
      ]),
    });
    f.solve((v) => fig(4, v));
    const l1 = ctr(`${nd(y)}${sg}${d}=${nd(x)}`),
      l2 = ctr(`${nd(x)}×${a}+${pd(y)}×${b}=${T}`);
    const wf = fitMoney(`${nA}と${nB}`);
    if (!ok) {
      const [q, n] = isNat(x) ? [y, nB] : [x, nA];
      const bad = q.d !== 1 ? `${n}が、整数にならない` : q.n === 0 ? `${n}が 0 円になってしまう` : `${n}が、負の数になる`;
      f.check([l1, l2], { ok: false, fig: fig(4), desc: `計算は合っている。でも、$${nd(q)}$ 円という${what}は、おかしい`, why: wf });
      return f.none(`この数だと、${bad}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `2つの式に入れて、計算は合っていることを確かめた。${what}が 0 より大きい整数になる数でないと、本当の${what}にはならない。` });
    }
    f.check([l1, l2], { fig: fig(4, r), desc: `どちらも 0 より大きい整数。ちがいも、合計も、問題と合う`, why: wf });
    f.answer(`${A}1${uA} **${x.n} 円**、${B}1${uB} **${y.n} 円**`, {
      desc: `$x$ は${nA}、$y$ は${nB}。単位をつけて答える`,
      quiz: askAns(`${A}1${uA} ${x.n} 円、${B}1${uB} ${y.n} 円`, [
        [`${A}1${uA} ${y.n} 円、${B}1${uB} ${x.n} 円`, `${A}のほうが${word(up)}はずだよ`],
        a > 1 ? [`${A}1${uA} ${a * x.n} 円、${B}1${uB} ${y.n} 円`, `それは、${A} ${a} ${uA}分だよ。きかれているのは1${uA}分だね`] : [`${A}1${uA} ${x.n} 円、${B}1${uB} ${b * y.n} 円`, `それは、${B} ${b} ${uB}分だよ。きかれているのは1${uB}分だね`],
        [`$x=${x.n}$、$y=${y.n}$`, '$x$、$y$ が何だったか、読む人には分からないよ。ことばと単位で答えよう'],
      ]),
    });
    return f.done(`べつの考え方：${A}を全部${B}にとりかえると、${d * a} 円${up ? '安く' : '高く'}なる。$${T}${up ? '-' : '+'}${d * a}=${T - s * d * a}$（円）が、${B} ${a + b} ${uB}分。$${T - s * d * a}÷${a + b}=${y.n}$ で、答えと合う。`);
  },
};
