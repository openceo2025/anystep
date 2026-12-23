/* 応用：座標・方程式の解・三角形・面積・図形の上を動く点・起こらない確率。
 * どれも「さいころ2つの表（36通り）」か「樹形図」にもどして数える。 */
import { Q, qmul, qsub, type Rat } from '../../core/rational.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { rInt, rList, rNum, rOpt, rPoly, vals } from '../../kit/vals.ts';
import { coefOf, pdeg, pMxs, type Poly } from '../../math/poly.ts';
import { plain } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import { table } from '../../figure/chart.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import type { Plane } from '../../figure/graph.ts';
import { at, gridFig, paper, PW, showFig, treeFig, wallFig, wholeFig, type GridDef, type Look, type TN } from './figs.ts';
import { hopFig, latFig, nextOf, SOLID, triFig, VN, walkFig } from './figs2.ts';
import { dice2, growDice, hitLines, pairs36, pairT } from './k-dice.ts';
import { cntLine, askN, askP, chk, D6, finish, kd, listT, no, pEq, range, S, sumLine } from './base.ts';

const ab = (alt: string, hit: (a: number, b: number) => boolean, val: (a: number, b: number) => string = (a, b) => `(${a}, ${b})`): GridDef => dice2(val, hit, alt, 'a', 'b');
const abDice = (a: number, b: number): Scene => showFig([{ L: { t: 'die', n: a }, cap: '"大きいさいころ "a' }, { L: { t: 'die', n: b }, cap: '"小さいさいころ "b' }], '大きいさいころの目を a、小さいさいころの目を b とする', { s: 50 });
const AB_T = '大小2つのさいころを同時に投げる。\n大きいさいころの目を $a$、\n小さいさいころの目を $b$ とする。';

/* ================ 点 (a, b) と直線 ================ */

interface Xy {
  f: Poly;
  s: string;
  to: 'on' | 'up' | 'low';
}
const valAt = (p: Xy, a: number): Rat => Q(coefOf(p.f, 'x', 1).n * a * coefOf(p.f, 'x', 0).d + coefOf(p.f, 'x', 0).n * coefOf(p.f, 'x', 1).d, coefOf(p.f, 'x', 1).d * coefOf(p.f, 'x', 0).d);
const xyOk = (p: Xy, a: number, b: number): boolean => {
  const y = qnum(valAt(p, a));
  return p.to === 'on' ? b === y : p.to === 'up' ? b > y : b < y;
};
const XT = { on: '直線の上にある', up: '直線より上がわにある', low: '直線より下がわにある' } as const;
const xy = kd<Xy>({
  kind: {
    k: 'xy',
    name: '点(a, b)と直線',
    group: '座標・図形の応用',
    sub: '点が y=x+1 の上にある',
    form: 'さいころの目を大 a、小 b とする。\n点(a, b)が、直線 y = {0} について\n{a} 確率',
    f: [{ name: '直線の式', keys: ['frac', 'x'], ops: '+-', size: 'm' }],
    o: [{ name: '点の場所', items: (['on', 'up', 'low'] as const).map((v) => ({ v, t: XT[v] })) }],
    ex: [vals('xy', ['x+1'], ['on']), vals('xy', ['-x+7'], ['on']), vals('xy', ['2x'], ['low']), vals('xy', ['[1/2]x+1'], ['on'])],
    note: '直線の式は $x+1$ や $-x+7$ のように入れる',
  },
  read(v) {
    const f = rPoly(v.f[0], '直線の式', { vars: 'x', maxDeg: 1 });
    if (pdeg(f, 'x') > 1) throw no('直線の式は、x の一次式にしてください');
    for (const q of [coefOf(f, 'x', 1), coefOf(f, 'x', 0)]) if (Math.abs(qnum(q)) > 30 || q.d > 12) throw no('直線の式の数が大きすぎます。30 までの数にしてください');
    return { f, s: pMxs(f), to: rOpt(v, 0, ['on', 'up', 'low']) };
  },
  text: (p) => `点(a, b)が直線 y=${plain(p.s).replace(/ /g, '')} ${{ on: 'の上', up: 'より上', low: 'より下' }[p.to]}にある確率`,
  ask: (p) => ({ text: `${AB_T}\n点 $(a, b)$ が、直線 $y=${p.s}$ **${{ on: 'の上にある', up: 'より上がわにある', low: 'より下がわにある' }[p.to]}** 確率を求めよう。` }),
  start: () => '点 (a, b) が、全部で何個か数える',
  solve(p) {
    const b = steps(),
      h = (x: number, y: number): boolean => xyOk(p, x, y),
      hs = pairs36(h),
      k = qnum(coefOf(p.f, 'x', 1)),
      c = qnum(coefOf(p.f, 'x', 0)),
      ln = (g: Plane): El[] => g.line('f', k, c, { pen: 'c', w: 2.6 });
    b.start([pEq(null, null)], { label: '目を座標にする', desc: '大きいほうの目 $a$ が $x$ 座標、小さいほうの目 $b$ が $y$ 座標', goal: '点 (a, b) が、全部で何個か数える', fig: abDice(2, 5) });
    b.add([ctr('6×6=#a{36}"（通り）"'), pEq(null, '36')], { label: '全部の点を打つ', goal: '点 (a, b) が、全部で何個か数える', desc: '$a$ が $6$ 通り、$b$ が $6$ 通り。点は全部で #a{$36$ 個}', fig: latFig(h, { all: true }, () => [], '1 から 6 までの目でできる36個の点'), fresh: true, why: why('(2, 5) と (5, 2) は、同じ点？', 'ちがう点。$x$ 座標と $y$ 座標が入れかわると、**場所が変わる**。', [{ fig: latFig((x, y) => (x === 2 && y === 5) || (x === 5 && y === 2), { all: true, hits: true }, () => [], '点 (2, 5) と点 (5, 2) に色をつけた図'), note: '#b{だいだい} の2つが $(2, 5)$ と $(5, 2)$' }], '$a$ と $b$ の順番を、逆に入れないように。'), quiz: askN('点は、全部で何個できる？', 36, [[12, '6通りずつが、6列あるよ'], [21, '(2, 5) と (5, 2) は、ちがう点だよ']], '個') });
    b.group({ label: '直線をかいて調べる', goal: `直線${p.to === 'on' ? 'の上' : p.to === 'up' ? 'より上' : 'より下'}にある点を見つける`, desc: `当てはまる点は #b{$${hs.length}$ 個}`, quiz: askN(p.to === 'on' ? '直線の上にある点は、何個？' : `直線より${p.to === 'up' ? '上' : '下'}がわの点は、何個？`, hs.length, [p.to === 'on' ? [6, '$y$ が 1 から 6 の整数になるものだけだよ'] : [pairs36((x, y) => h(x, y) || y === qnum(valAt(p, x))).length, '直線の上の点は、入らないよ'], [36 - hs.length, 'それは、当てはまらないほうの数だよ']], '個', '1 から 6 までを、順に代入してみよう') });
    b.step([ctr(`y=${p.s}`)], { label: '直線をかきいれる', desc: `直線 $y=${p.s}$ を、点と同じ図にかく`, fig: latFig(h, { all: true }, ln, `36個の点と、直線 y=${plain(p.s)}`), fresh: true });
    const ys = D6.map((x) => valAt(p, x));
    const T = table('t', [['x', ...D6.map(S)], ['y', ...ys.map((y, i) => ({ v: y.d === 1 ? S(y.n).replace('-', '-') : `"${y.n < 0 ? '−' : ''}${Math.abs(y.n)}/${y.d}"`, ...(p.to === 'on' && h(i + 1, qnum(y)) && qnum(y) >= 1 && qnum(y) <= 6 && y.d === 1 ? { fill: 'b' as const, bold: true } : {}) }))]], { head: 'col' });
    const cnt = D6.map((x) => D6.filter((y) => h(x, y)).length);
    if (p.to === 'on') b.step([ctr(`y=${p.s}`)], { label: '1 から 6 を代入する', desc: '$x$ に $1$ から $6$ を入れて、$y$ も $1$ から $6$ の整数になるものをさがす', fig: paper([...T.els, txt('n', at(PW / 2, T.h + 16), '"y が "1"〜"6" の整数なら、さいころの目になる"', { size: 13.5 })], T.h + 28, `x に1から6を代入したときの y の表`), why: why('なぜ、代入して調べるの？', `点が直線の上にあるのは、$x$ と $y$ が **式に合う** とき。だから、$b=${p.s.replace(/x/g, 'a')}$ になる組をさがす。`, [{ fig: paper(T.els, T.h, '代入した表') }], '$y$ が $7$ 以上や $0$ 以下、分数のときは、さいころの目にならない。') });
    b.step([(p.to === 'on' ? null : sumLine(cnt)) ?? cntLine(hs.length)], { label: '当てはまる点に色をつける', desc: hs.length && hs.length <= 6 ? `${listT(hs.map(pairT), 6)} の #b{$${hs.length}$ 個}` : hs.length ? `たての列ごとに数えて、#b{$${hs.length}$ 個}` : '当てはまる点は、1つもない', fig: latFig(h, { all: true, hits: true }, ln, `直線 y=${plain(p.s)} と、当てはまる点`), ...(p.to === 'on' ? {} : { why: why('上がわは、式ではどうなる？', p.to === 'up' ? '点の $y$ 座標が、直線の $y$ の値 **より大きい** とき、点は直線より上にある。' : '点の $y$ 座標が、直線の $y$ の値 **より小さい** とき、点は直線より下にある。', [{ fig: latFig(h, { all: true, hits: true }, ln, '直線と点'), note: `$b${p.to === 'up' ? '>' : '<'}${p.s.replace(/x/g, 'a')}$ となる点` }], '直線の上にある点は、どちらにも入らない。') }), fresh: p.to !== 'on' });
    const a = finish(b, hs.length, 36, { quiz: askP(hs.length, 36, hs.length && hs.length !== 36 ? [[`$[${hs.length}/12]$`, '点は、全部で36個あるよ']] : []) });
    return b.done({ answer: `$${a}$`, check: chk(hs.length, 36, p.to === 'on' && hs.length ? `$(${hs[0].join(', ')})$ を式に入れると、$x=${hs[0][0]}$ のとき $y=${hs[0][1]}$ で合っている。\n` : ''), doneGoal: '座標の確率が出た！' });
  },
});

/* ================ 方程式 ax = b の解 ================ */

interface Ax {
  to: 'int' | 'one' | 'big';
}
const AXT = { int: '解が整数になる', one: '解が 1 になる', big: '解が 1 より大きくなる' } as const;
const axOk = (p: Ax, a: number, b: number): boolean => (p.to === 'int' ? b % a === 0 : p.to === 'one' ? a === b : b > a);
const axb = kd<Ax>({
  kind: {
    k: 'axb',
    name: '方程式 ax=b の解',
    group: '座標・図形の応用',
    sub: '解が整数になる',
    form: 'さいころの目を大 a、小 b とする。\nx についての方程式 ax = b の\n{a} 確率',
    f: [],
    o: [{ name: '解の条件', items: (['int', 'one', 'big'] as const).map((v) => ({ v, t: AXT[v] })) }],
    ex: [vals('axb', [], ['int']), vals('axb', [], ['one']), vals('axb', [], ['big'])],
  },
  read: (v) => ({ to: rOpt(v, 0, ['int', 'one', 'big']) }),
  text: (p) => `さいころの目a、bで、方程式ax=bの${AXT[p.to].replace(/ /g, '')}確率`,
  ask: (p) => ({ text: `${AB_T}\n$x$ についての方程式 $ax=b$ の **${AXT[p.to].replace('1', '$1$')}** 確率を求めよう。` }),
  start: () => '方程式を解いて、解を a と b で表す',
  solve(p) {
    const b = steps(),
      h = (x: number, y: number): boolean => axOk(p, x, y),
      hs = pairs36(h),
      v = (x: number, y: number): string => {
        const q = Q(y, x);
        return q.d === 1 ? S(q.n) : `"${q.n}/${q.d}"`;
      },
      g = ab('方程式 ax=b の解の表', h, v);
    b.start([ctr('ax=b')], { label: '方程式', desc: 'まず方程式を解いて、解がどんな数になるかを見る', goal: '方程式を解いて、解を a と b で表す', fig: abDice(2, 4) });
    b.add([ctr('x=[b/a]')], { label: '両辺を a でわる', goal: '解を a と b で表す', desc: '$a$ は $1$ から $6$ の目なので、$0$ ではない。両辺を $a$ でわれる', why: why('解は、何を表すことになる？', '$x=[b/a]$ なので、**小の目 ÷ 大の目** の値。', [{ lines: [ctr('a=2"、"b=4"　→　"x=[4/2]=2'), ctr('a=4"、"b=2"　→　"x=[2/4]=[1/2]')] }], 'わる数は $a$（大の目）。逆にしないように。'), quiz: choose('$ax=b$ の解は、どれ？', '$x=[b/a]$', [['$x=[a/b]$', '$x$ についている $a$ で、両辺をわろう'], ['$x=b-a$', '$ax$ は $a×x$。ひくのではなく、わろう']]) });
    growDice(b, g, '目の出方が、全部で何通りか数える', ['a', 'b']);
    b.group({ label: '解を調べて数える', goal: `${AXT[p.to]}ますを数える`, desc: `${AXT[p.to]}のは #b{$${hs.length}$ 通り}`, quiz: askN(`${AXT[p.to]}のは、何通り？`, hs.length, [p.to === 'int' ? [8, 'a が 1 のときと、a と b が同じときも、整数だよ'] : p.to === 'one' ? [1, '2 ÷ 2 も 3 ÷ 3 も、1 になるよ'] : [18, 'a と b が同じときの解は 1。1 より大きくはないよ'], p.to === 'big' ? [21, 'a と b が同じときの解は 1。1 より大きくはないよ'] : null]) });
    b.step([ctr('x=[b/a]')], { label: '解を表に書く', desc: 'どのますにも、$b÷a$ の値を書く', fig: gridFig(g, { vals: true }), fresh: true });
    b.step(hitLines(g, hs.length), { label: '色をつけて数える', desc: `${AXT[p.to]}のは #b{$${hs.length}$ 通り}`, fig: gridFig(g, { vals: true, hits: true }), why: why(p.to === 'int' ? '整数になるのは、どんなとき？' : p.to === 'one' ? '1 になるのは、どんなとき？' : '1 より大きいのは、どんなとき？', p.to === 'int' ? '$a$ が **$b$ の約数** のとき。$b$ が $a$ でわり切れる。' : p.to === 'one' ? '$a$ と $b$ が **同じ数** のとき。' : '$b$ が $a$ **より大きい** とき。', [{ fig: gridFig(g, { vals: true, hits: true }) }]) });
    const a = finish(b, hs.length, 36);
    return b.done({ answer: `$${a}$`, check: chk(hs.length, 36), doneGoal: '方程式と確率が、つながった！' });
  },
});

/* ================ 三角形ができるか（さいころ） ================ */

interface Tri {
  c: number;
}
const triOk = (a: number, b: number, c: number): boolean => a + b > c && a + c > b && b + c > a;
const whyTri = (c: number): ReturnType<typeof why> =>
  why('三角形ができるのは、どんなとき？', '**いちばん長い辺が、ほかの2辺の和より短い** とき。', [{ play: [triFig(Math.max(1, Math.ceil(c / 2) - 1), Math.max(1, Math.floor(c / 2) - 1), c, '2辺が短すぎて、とどかない'), triFig(Math.max(2, c - 1), Math.max(2, c - 1), c, '三角形ができる')], ms: 1300, note: '2辺の和が足りないと、先がつながらない' }], '2辺の和がちょうど同じ長さのときは、まっすぐになって、三角形はできない。');
const tri = kd<Tri>({
  kind: {
    k: 'tri',
    name: '三角形ができる確率',
    group: '座標・図形の応用',
    sub: 'さいころの目を辺の長さに',
    form: 'さいころの目を大 a、小 b とする。\na cm、b cm、{0} cm の3つの長さで\n三角形ができる確率',
    f: [{ name: 'もう1つの辺', ops: '', size: 's' }],
    ex: [vals('tri', [5]), vals('tri', [4]), vals('tri', [6])],
  },
  read: (v) => ({ c: rInt(v.f[0], 'もう1つの辺', { min: 1, max: 12 }) }),
  text: (p) => `さいころの目acm、bcmと${p.c}cmで三角形ができる確率`,
  ask: (p) => ({ text: `${AB_T}\n長さが $a'cm'$、$b'cm'$、$${p.c}'cm'$ の3本の棒で、**三角形ができる** 確率を求めよう。` }),
  start: () => '三角形ができる条件を考える',
  solve(p) {
    const b = steps(),
      { c } = p,
      h = (x: number, y: number): boolean => triOk(x, y, c),
      hs = pairs36(h),
      g = ab(`三角形ができる組の表。もう1つの辺は${c}cm`, h);
    const bad = pairs36((x, y) => !h(x, y) && x + y <= c)[0] ?? pairs36((x, y) => !h(x, y))[0],
      good = hs.length ? hs[Math.floor(hs.length / 2)] : null;
    const f0 = good ? triFig(good[0], good[1], c, `辺が${good[0]}cm、${good[1]}cm、${c}cmのとき、三角形ができる`) : triFig(6, 6, c, `辺が6cm、6cm、${c}cmでも、三角形ができない`);
    b.start([ctr(`a'cm'"、"b'cm'"、"${c}'cm'`)], { label: '3本の棒', desc: good ? `たとえば $a=${good[0]}$、$b=${good[1]}$ なら、三角形ができる` : `$a=6$、$b=6$ でも、$${c}'cm'$ にはとどかない`, goal: '三角形ができる条件を考える', fig: f0 });
    const L = bad ? Math.max(bad[0], bad[1], c) : c,
      two = bad ? bad[0] + bad[1] + c - L : 0;
    b.add([ctr('"いちばん長い辺" < "ほかの2辺の和"')], {
      label: 'できる条件を考える',
      goal: '三角形ができる条件を、式にする',
      desc: bad ? `$${bad[0]}'cm'$、$${bad[1]}'cm'$、$${c}'cm'$ だと、$${two}${two === L ? '=' : '<'}${L}$ なので、できない` : 'どの組でも、この条件に合う',
      fig: bad ? triFig(bad[0], bad[1], c, `辺が${bad[0]}cm、${bad[1]}cm、${c}cmのときは、三角形ができない`) : f0,
      fresh: true,
      why: whyTri(Math.min(Math.max(c, 4), 8)),
      quiz: choose('三角形ができるのは、どんなとき？', 'いちばん長い辺が、ほかの2辺の和より短い', [['いちばん長い辺が、ほかの2辺の和と同じ', 'ぴったり同じだと、まっすぐになってしまうよ'], ['いちばん長い辺が、ほかの2辺の和より長い', '2つの棒の先が、とどくかな？'], ['3つの辺の長さが、ぜんぶ同じ', 'それもできるけれど、ほかにもできるときがあるよ']]),
    });
    growDice(b, g, '目の出方が、全部で何通りか数える', ['a', 'b']);
    b.add(hitLines(g, hs.length), { label: '条件に合う組を数える', goal: '三角形ができる組に、色をつけて数える', desc: `三角形ができるのは #b{$${hs.length}$ 通り}`, fig: gridFig(g, { vals: true, hits: true }), why: why('どの順に調べると、もれない？', '$a$ を1つ決めて、$b$ を $1$ から $6$ まで順に調べる。', [{ lines: [1, Math.min(4, c), 6].filter((x, i, s) => s.indexOf(x) === i).map((x) => ctr(`a=${x}"："${D6.filter((y) => h(x, y)).length ? `b=${D6.filter((y) => h(x, y)).join('", "')}` : '"できない"'}`)), note: '表の1行ぶんずつ、確かめていく' }]), quiz: askN('三角形ができるのは、何通り？', hs.length, [[pairs36((x, y) => x + y > c).length, `$a$ や $b$ が、いちばん長くなるときも調べよう`], [pairs36((x, y) => x + y >= c && Math.abs(x - y) <= c).length, 'ぴったり同じ長さだと、三角形はできないよ']]) });
    const a = finish(b, hs.length, 36);
    return b.done({ answer: `$${a}$`, check: chk(hs.length, 36, `(1, ${Math.min(c, 6)}) と (${Math.min(c, 6)}, 1) のように、$a$ と $b$ を入れかえた組も、同じようにできる。表は、ななめを境に同じ形。\n`).replace(/\((\d), (\d)\)/g, '$($1, $2)$'), doneGoal: '三角形の条件で、数えられた！' });
  },
});

/* ================ 棒を3本えらぶ ================ */

interface Stick {
  c: number[];
}
const stick = kd<Stick>({
  kind: {
    k: 'stick',
    name: '棒を3本えらぶ',
    group: '座標・図形の応用',
    sub: '3本で三角形ができる',
    form: '長さが {0} cm の棒がある。\n同時に3本えらぶとき、\n三角形ができる確率',
    f: [{ name: '棒の長さ', keys: [','], ops: '', size: 'l' }],
    ex: [vals('stick', ['2,3,4,5']), vals('stick', ['1,2,3,4,5']), vals('stick', ['2,3,4,6,8'])],
    note: '長さは「,」で区切って入れる（4〜6本）',
  },
  read(v) {
    const c = rList(v.f[0], '棒の長さ', { int: true, pos: true, max: 30, minLen: 4, maxLen: 6 }).map((q) => q.n).sort((x, y) => x - y);
    if (new Set(c).size !== c.length) throw no('同じ長さの棒があります。ちがう長さにしてください');
    return { c };
  },
  text: (p) => `${p.c.join('・')}cmの棒から3本で、三角形ができる確率`,
  ask: (p) => ({ text: `長さが ${p.c.map((x) => `$${x}'cm'$`).join('、')} の $${p.c.length}$ 本の棒がある。\nこの中から同時に3本をえらぶとき、**三角形ができる** 確率を求めよう。` }),
  start: () => '3本のえらび方を、もれなく書き出す',
  solve(p) {
    const b = steps(),
      { c } = p,
      n = c.length,
      ts = range(n).flatMap((i) => range(n).flatMap((j) => range(n).flatMap((k) => (i < j && j < k ? [[c[i], c[j], c[k]]] : [])))),
      good = (t: number[]): boolean => t[0] + t[1] > t[2],
      hit = ts.filter(good).length,
      tot = ts.length,
      L = (v: number): Look => ({ t: 'word', v: S(v) }),
      alt = `${c.join('、')}cmの棒から3本えらぶ`;
    const roots: TN[] = range(n - 2).map((i) => ({ L: L(c[i]), to: range(n - 2 - i, i + 1).map((j) => ({ L: L(c[j]), to: range(n - 1 - j, j + 1).map((k) => ({ L: L(c[k]), hit: good([c[i], c[j], c[k]]), note: `"　"${c[i] + c[j]}${c[i] + c[j] > c[k] ? '>' : c[i] + c[j] === c[k] ? '=' : '<'}${c[k]}` })) })) }));
    const fig = (st: { vals?: boolean; hits?: boolean }): Scene => (n <= 5 ? treeFig(roots, { notes: !!st.vals, hits: !!st.hits }, { heads: ['"1本目"', '"2本目"', '"3本目"'], alt }) : wallFig(ts.map((t) => ({ v: `"${t.join('・')}"`, hit: good(t) })), 4, { hits: !!st.hits }, alt));
    const sticks = paper(
      c.flatMap((x, i): El[] => [seg(`s${i}`, at(56, 14 + i * 24), at(56 + (x * 250) / c[n - 1], 14 + i * 24), { w: 6, pen: 'a' }), txt(`t${i}`, at(4, 14 + i * 24), `${x}'cm'`, { size: 14, anchor: 'l' })]),
      n * 24 + 6,
      `長さが${c.join('、')}cmの棒`,
    );
    const firsts = range(n - 2).map((i) => ts.filter((t) => t[0] === c[i]).length);
    b.start([pEq(null, null)], { label: `${n}本の棒`, desc: '短い順にならべておくと、調べやすい', goal: '3本のえらび方を、もれなく書き出す', fig: sticks });
    b.add([ctr(`${firsts.join('+')}=#a{${tot}}"（通り）"`), pEq(null, S(tot))], { label: '3本の組を書き出す', goal: '3本のえらび方が、全部で何通りか数える', desc: `短いほうから順にえらぶ。全部で #a{$${tot}$ 通り}`, fig: fig({}), fresh: true, why: why('同じ組を2回書かないコツは？', '**短い棒から順に** えらぶ。いまえらんだ棒より短い棒には、もどらない。', [{ text: `$${ts[0].join('$、$')}$ をえらんだら、$${[ts[0][1], ts[0][0], ts[0][2]].join('$、$')}$ は同じ組なので書かない。` }, { fig: fig({}) }], '同時にえらぶので、順番は区別しない。'), quiz: askN('3本のえらび方は、全部で何通り？', tot, [[n * (n - 1) * (n - 2), '順番だけがちがう組を、何回も数えていないかな？'], [n, 'それは、棒の本数だよ']]) });
    const nb = ts.find((t) => !good(t)) ?? ts[0];
    b.add([ctr('"いちばん長い棒" < "ほかの2本の和"')], { label: 'できる条件を考える', goal: '三角形ができる条件を、式にする', desc: `$${nb.join('$、$')}$ なら、$${nb[0]}+${nb[1]}=${nb[0] + nb[1]}$ で、$${nb[2]}$ ${good(nb) ? 'より長いのでできる' : nb[0] + nb[1] === nb[2] ? 'と同じなのでできない' : 'より短いのでできない'}`, fig: triFig(nb[0], nb[1], nb[2], `辺が${nb.join('cm、')}cmのとき`), fresh: true, why: whyTri(6), quiz: choose(`$${nb.join('$、$')}$ の3本で、三角形はできる？`, good(nb) ? 'できる' : 'できない', [[good(nb) ? 'できない' : 'できる', `$${nb[0]}+${nb[1]}$ と $${nb[2]}$ を、くらべてみよう`]]) });
    b.add([cntLine(hit)], { label: '条件に合う組を数える', goal: '三角形ができる組に、色をつけて数える', desc: hit ? `短い2本の和が、長い1本より大きい組は #b{$${hit}$ 通り}` : '条件に合う組は、1つもない', fig: fig({ vals: true, hits: true }), fresh: true, quiz: askN('三角形ができる組は、何通り？', hit, [[ts.filter((t) => t[0] + t[1] >= t[2]).length, 'ぴったり同じ長さだと、三角形はできないよ'], [tot - hit, 'それは、できないほうの数だよ']]), why: why('3つの辺を、ぜんぶ調べるの？', 'いちばん長い棒と、**ほかの2本の和** だけをくらべればよい。', [{ lines: ts.slice(0, 5).map((t) => ctr(`${t[0]}+${t[1]}=${t[0] + t[1]}"　"${good(t) ? '>' : t[0] + t[1] === t[2] ? '=' : '<'}"　"${t[2]}"　"${good(t) ? '"できる"' : '"できない"'}`)) }]) });
    const a = finish(b, hit, tot);
    return b.done({ answer: `$${a}$`, check: chk(hit, tot), doneGoal: '三角形の条件で、数えられた！' });
  },
});

/* ================ 三角形の面積 ================ */

interface Area {
  s: Rat;
  how: 'eq' | 'ge' | 'le';
}
const HT = { eq: 'になる', ge: '以上になる', le: '以下になる' } as const;
const area = kd<Area>({
  kind: {
    k: 'area',
    name: '三角形の面積',
    group: '座標・図形の応用',
    sub: '目でできる三角形の面積',
    form: 'さいころの目を大 a、小 b とする。\nO(0, 0)、A(a, 0)、B(0, b) を頂点と\nする三角形の面積が {0} {a} 確率',
    f: [{ name: '面積', keys: ['frac'], ops: '.', size: 's' }],
    o: [{ name: '条件', items: (['eq', 'ge', 'le'] as const).map((v) => ({ v, t: HT[v] })) }],
    ex: [vals('area', [6], ['eq']), vals('area', [10], ['ge']), vals('area', [3], ['le'])],
    note: '座標の1めもりを 1 cm とする（面積の単位は cm²）',
  },
  read(v) {
    const s = rNum(v.f[0], '面積', { pos: true, max: 100 });
    if (2 % s.d) throw no('面積は、3 や 4.5 のように、0.5 きざみの数にしてください（a×b÷2 で表せる数）');
    return { s, how: rOpt(v, 0, ['eq', 'ge', 'le']) };
  },
  text: (p) => `目でできる三角形の面積が${S(qnum(p.s))}cm²${HT[p.how]}確率`,
  ask: (p) => ({ text: `${AB_T}\n3点 $O(0, 0)$、$A(a, 0)$、$B(0, b)$ を頂点とする三角形 $OAB$ の面積が、**$${nMx(p.s, true)}'cm'^2$ ${HT[p.how]}** 確率を求めよう。\n（座標の1めもりは $1'cm'$）` }),
  start: () => '面積を、a と b の式で表す',
  solve(p) {
    const b = steps(),
      m = qnum(p.s) * 2,
      h = (x: number, y: number): boolean => (p.how === 'eq' ? x * y === m : p.how === 'ge' ? x * y >= m : x * y <= m),
      hs = pairs36(h),
      g = ab('a×b の表', h, (x, y) => S(x * y)),
      rel = { eq: '=', ge: '≧', le: '≦' }[p.how],
      [ea, eb] = hs[Math.floor(hs.length / 2)] ?? [4, 3],
      F = (o: { t?: boolean }): Scene => latFig(() => false, {}, (pl) => [pl.region('tr', [[0, 0], [ea, 0], [0, eb]], { pen: 'c', fill: 0.25 }), ...pl.pt('A', [ea, 0], 'A', { pen: 'a', dy: -14 }), ...pl.pt('B', [0, eb], 'B', { pen: 'a', dx: 14 }), ...(o.t ? [pl.tag('at', [ea / 2, 0], 'a', { pen: 'a', dy: -10 }), pl.tag('bt', [0, eb / 2], 'b', { pen: 'a', dx: 12 })] : [])], `O、A(${ea}, 0)、B(0, ${eb}) を頂点とする三角形`);
    b.start([ctr('"面積"=[1/2]×"底辺"×"高さ"')], { label: '三角形をかく', desc: `図は、$a=${ea}$、$b=${eb}$ のときの例。$O$ の角は直角`, goal: '面積を、a と b の式で表す', fig: F({}) });
    b.add([ctr('"面積"=[1/2]×a×b')], { label: '面積を a、b で表す', goal: '面積を、a と b の式で表す', desc: '底辺 $OA$ は $a$、高さ $OB$ は $b$', fig: F({ t: true }), why: why('なぜ、a と b が底辺と高さなの？', '$A$ は $x$ 軸、$B$ は $y$ 軸の上にあり、2つの軸は **垂直** だから。', [{ fig: F({ t: true }) }]), quiz: choose('三角形の面積を表す式は、どれ？', '$[1/2]ab$', [['$ab$', 'それは長方形の面積だよ。三角形は、その半分'], ['$[1/2](a+b)$', '底辺と高さは、かけ算だよ']]) });
    b.add([ctr(`[1/2]ab${rel}${nMx(p.s, true)}`), ctr(`ab${rel}${m}`)], { label: '条件を式にする', goal: '$a×b$ が、いくつになればよいかを求める', desc: `両辺に $2$ をかけると、$ab${rel}${m}$`, fresh: true, why: why('式を、かんたんにするのはなぜ？', '$a×b$ の値だけを見ればよくなるから。**積の表** で調べられる。', [{ lines: [ctr(`[1/2]ab${rel}${nMx(p.s, true)}`), ctr(`[1/2]ab×2${rel}${nMx(p.s, true)}×2`), ctr(`ab${rel}${m}`)] }]), quiz: choose('$a×b$ の条件は、どれ？', `$ab${rel}${m}$`, [[`$ab${rel}${nMx(p.s, true)}$`, '$[1/2]$ を、忘れていないかな？'], [`$ab${rel}${nMx(qmul(p.s, Q(1, 2)), true)}$`, '$[1/2]$ をなくすには、両辺に 2 をかけよう']]) });
    growDice(b, g, '目の出方が、全部で何通りか数える', ['a', 'b']);
    b.group({ label: '積の表で数える', goal: `$ab${rel}${m}$ になるますを数える`, desc: `当てはまるのは #b{$${hs.length}$ 通り}`, quiz: askN(`$ab${rel}${m}$ になるのは、何通り？`, hs.length, [p.how === 'eq' ? [pairs36((x, y) => h(x, y) && x <= y).length, '$a$ と $b$ を入れかえた組も、数えよう'] : [pairs36((x, y) => h(x, y) && x * y !== m).length, `ちょうど $${m}$ も入るよ`], [36 - hs.length, 'それは、当てはまらないほうの数だよ']]) });
    b.step([ctr(`ab${rel}${m}`)], { label: '積を表に書く', desc: 'どのますにも、$a×b$ の値を書く', fig: gridFig(g, { vals: true }), fresh: true });
    b.step(hitLines(g, hs.length), { label: '色をつけて数える', desc: hs.length ? `${hs.length <= 6 ? `${listT(hs.map(pairT), 6)} の ` : ''}#b{$${hs.length}$ 通り}` : `積が $${m}$ ${HT[p.how]}ますは、1つもない`, fig: gridFig(g, { vals: true, hits: true }) });
    const a = finish(b, hs.length, 36);
    return b.done({ answer: `$${a}$`, check: chk(hs.length, 36, hs.length ? `$a=${hs[0][0]}$、$b=${hs[0][1]}$ のとき、面積は $[1/2]×${hs[0][0]}×${hs[0][1]}=${nMx(Q(hs[0][0] * hs[0][1], 2), true)}$ で、条件に合う。\n` : ''), doneGoal: '面積の条件で、数えられた！' });
  },
});

/* ================ 三角形の内部の点 ================ */

interface Inner {
  p: number;
  q: number;
  to: 'in' | 'on' | 'both';
}
const INT = { in: '内部にある', on: '辺の上にある', both: '内部か辺の上にある' } as const;
const inner = kd<Inner>({
  kind: {
    k: 'inner',
    name: '三角形の内部の点',
    group: '座標・図形の応用',
    sub: '点(a, b)が図形の中にある',
    form: 'O(0, 0)、A( {0} , 0)、\nB(0, {1} ) の三角形がある。\nさいころの目を a、b とするとき、\n点(a, b)が三角形の {a} 確率',
    f: [
      { name: 'A の x 座標', ops: '', size: 's' },
      { name: 'B の y 座標', ops: '', size: 's' },
    ],
    o: [{ name: '点の場所', items: (['in', 'on', 'both'] as const).map((v) => ({ v, t: INT[v] })) }],
    ex: [vals('inner', [7, 7], ['in']), vals('inner', [6, 6], ['both']), vals('inner', [8, 4], ['on'])],
    note: '「内部」には、辺の上の点は入らない',
  },
  read: (v) => ({ p: rInt(v.f[0], 'A の x 座標', { min: 2, max: 9 }), q: rInt(v.f[1], 'B の y 座標', { min: 2, max: 9 }), to: rOpt(v, 0, ['in', 'on', 'both']) }),
  text: (p) => `点(a, b)が、3点O・A(${p.p}, 0)・B(0, ${p.q})の三角形の${INT[p.to].slice(0, 5)}`.replace(/に$/, ''),
  ask: (p) => ({ text: `3点 $O(0, 0)$、$A(${p.p}, 0)$、$B(0, ${p.q})$ を頂点とする三角形がある。\n${AB_T}\n点 $(a, b)$ が、この三角形の **${INT[p.to]}** 確率を求めよう。` }),
  start: () => '点 (a, b) が、全部で何個か数える',
  solve(p) {
    const b = steps(),
      w = (x: number, y: number): number => x * p.q + y * p.p - p.p * p.q,
      h = (x: number, y: number): boolean => (p.to === 'in' ? w(x, y) < 0 : p.to === 'on' ? w(x, y) === 0 : w(x, y) <= 0),
      hs = pairs36(h),
      max = Math.max(7, p.p, p.q),
      T = (g: Plane): El[] => [g.region('tr', [[0, 0], [p.p, 0], [0, p.q]], { pen: 'c', fill: 0.18 }), ...g.pt('A', [p.p, 0], 'A', { pen: 'c', dy: -14, dx: 6 }), ...g.pt('B', [0, p.q], 'B', { pen: 'c', dx: 14, dy: -6 })];
    const cnt = D6.map((x) => D6.filter((y) => h(x, y)).length),
      onN = pairs36((x, y) => w(x, y) === 0).length;
    b.start([pEq(null, null)], { label: '三角形をかく', desc: `$O$、$A(${p.p}, 0)$、$B(0, ${p.q})$ を結ぶ`, goal: '点 (a, b) が、全部で何個か数える', fig: latFig(h, {}, T, `O、A(${p.p}, 0)、B(0, ${p.q}) を結んだ三角形`, { max }) });
    b.add([ctr('6×6=#a{36}"（通り）"'), pEq(null, '36')], { label: '全部の点を打つ', goal: '点 (a, b) が、全部で何個か数える', desc: '$a$ も $b$ も $1$ から $6$。点は全部で #a{$36$ 個}', fig: latFig(h, { all: true }, T, '三角形と、36個の点', { max }), why: why('軸の上の点は、無いの？', '無い。さいころの目は $1$ から $6$ なので、$a$ も $b$ も **$0$ にならない**。', [{ fig: latFig(h, { all: true }, T, '三角形と、36個の点', { max }) }], '辺 $OA$ と辺 $OB$ の上には、点は来ない。'), quiz: askN('点は、全部で何個できる？', 36, [[12, '6通りずつが、6列あるよ'], [49, '0 の目は、無いよ']], '個') });
    b.add([sumLine(cnt) ?? cntLine(hs.length)], { label: '当てはまる点を数える', goal: `${INT[p.to]}点を、列ごとに数える`, desc: hs.length ? `$a=1$ の列から順に数えて、#b{$${hs.length}$ 個}` : '当てはまる点は、1つもない', fig: latFig(h, { all: true, hits: true }, T, `三角形の${INT[p.to]}点に色をつけた図`, { max }), why: why('辺の上の点は、入るの？', p.to === 'in' ? '「内部」には、**辺の上の点は入らない**。' : p.to === 'on' ? '辺の上の点だけを数える。内部の点は入らない。' : '「内部か辺の上」なので、**辺の上の点も入る**。', [{ fig: latFig((x, y) => w(x, y) === 0, { all: true, hits: true }, T, '辺の上の点に色をつけた図', { max }), note: onN ? `辺 $AB$ の上の点は $${onN}$ 個` : '今回は、辺の上に来る点は無い' }], '問題文の「内部」「辺の上」「周」を、よく読もう。'), quiz: askN(`三角形の${INT[p.to]}点は、何個？`, hs.length, [p.to === 'in' ? [hs.length + onN, '辺の上の点は、内部に入らないよ'] : p.to === 'both' ? [hs.length - onN, '辺の上の点も、入れよう'] : [pairs36((x, y) => w(x, y) < 0).length, 'それは、内部の点の数だよ'], [36 - hs.length, 'それは、当てはまらない点の数だよ']], '個', '$a=1$ の列から、順に数えなおそう') });
    const a = finish(b, hs.length, 36);
    return b.done({ answer: `$${a}$`, check: chk(hs.length, 36, `$a=1$ から順に、${cnt.map((x) => `$${x}$`).join('、')} 個。\n`).replace(/通り/g, '個'), doneGoal: '図形と点の確率が出た！' });
  },
});

/* ================ 図形の頂点を進む点 ================ */

interface Walk {
  n: 3 | 4 | 5 | 6;
  two: boolean;
  g: number;
}
const PN: Record<number, string> = { 3: '正三角形', 4: '正方形', 5: '正五角形', 6: '正六角形' };
const walk = kd<Walk>({
  kind: {
    k: 'walk',
    name: '頂点を進む点',
    group: '座標・図形の応用',
    sub: '目の数だけ、頂点を進む',
    form: '{a} の頂点 A に点 P がある。\nさいころを {b} 投げ、目の数だけ\nA→B→C→… と進む。\n頂点 {c} に止まる確率',
    f: [],
    o: [
      { name: '図形', items: [{ v: 'n3', t: '正三角形' }, { v: 'n4', t: '正方形' }, { v: 'n5', t: '正五角形' }, { v: 'n6', t: '正六角形' }] },
      { name: 'さいころ', items: [{ v: 'd2', t: '2つ（目の和）' }, { v: 'd1', t: '1つ' }] },
      { name: '止まる頂点', items: ['a', 'b', 'c', 'd', 'e', 'f'].map((v) => ({ v, t: v.toUpperCase() })) },
    ],
    ex: [vals('walk', [], ['n4', 'd2', 'a']), vals('walk', [], ['n5', 'd1', 'b']), vals('walk', [], ['n5', 'd2', 'c']), vals('walk', [], ['n3', 'd2', 'a'])],
  },
  read(v) {
    const n = Number(rOpt(v, 0, ['n3', 'n4', 'n5', 'n6'])[1]) as 3 | 4 | 5 | 6,
      g = 'abcdef'.indexOf(rOpt(v, 2, ['a', 'b', 'c', 'd', 'e', 'f']));
    if (g >= n) throw no(`${PN[n]}の頂点は、A から ${VN[n - 1]} までです。止まる頂点を見直してください`);
    return { n, two: rOpt(v, 1, ['d2', 'd1']) === 'd2', g };
  },
  text: (p) => `${PN[p.n]}の頂点を、さいころ${p.two ? '2つの和' : 'の目'}だけ進み、${VN[p.g]}に止まる確率`,
  ask: (p) => ({ text: `${PN[p.n]} $${VN.slice(0, p.n)}$ の頂点 $A$ に、点 $P$ がある。\n${p.two ? '大小2つのさいころを同時に投げて、**出た目の和** だけ' : '1つのさいころを投げて、**出た目の数** だけ'}、$P$ は頂点を $A→B→C→…$ の順に1つずつ進む。\n点 $P$ が **頂点 $${VN[p.g]}$** に止まる確率を求めよう。` }),
  start: () => '何つ進むと、どの頂点に止まるか調べる',
  solve(p) {
    const b = steps(),
      { n, g } = p,
      ks = p.two ? range(11, 2) : D6,
      good = ks.filter((k) => k % n === g),
      ex = n + 1 <= (p.two ? 12 : 6) ? n + 1 : p.two ? 5 : 4,
      G = VN[g];
    const tb = ks.map((k) => ({ v: S(k), to: VN[k % n], hit: k % n === g }));
    b.start([pEq(null, null)], { label: `${PN[n]}と点 P`, desc: '1つ進むと $B$、2つ進むと $C$、…。$A$ は数えはじめに入れない', goal: '何つ進むと、どの頂点に止まるか調べる', fig: walkFig(n, 0, { goal: g }, `${PN[n]}の頂点 A に点 P がある`) });
    const trail = (k: number): string => range(k + 1).map((i) => VN[i % n]).join('→');
    b.group({ label: '進んだ先を調べる', goal: '何つ進むと、どの頂点に止まるか調べる', desc: `$${G}$ に止まるのは、${good.length ? `進む数が $${good.join('$、$')}$ のとき` : 'どの目でもない'}`, quiz: choose(`$${ex}$ つ進むと、どの頂点に止まる？`, `$${VN[ex % n]}$`, [[`$${VN[(ex + n - 1) % n]}$`, '$A$ を「1つ目」と数えていないかな？ 1つ進むと $B$ だよ'], [`$${VN[(ex + 1) % n]}$`, '1つずつ、指でたどってみよう'], n > 3 ? [`$${VN[(ex + 2) % n]}$`, `$${n}$ つ進むと、1周して $A$ にもどるよ`] : null]) });
    b.step([ctr(`"${trail(ex)}"`)], { label: `${ex}つ進んでみる`, desc: ex > n ? `$${n}$ つで1周して $A$ にもどり、のこり $${ex - n}$ つ進む` : `$A$ から $${ex}$ つ進むと $${VN[ex % n]}$`, fig: walkFig(n, ex, { goal: g }, `${ex}つ進んで${VN[ex % n]}に止まる`), fresh: true });
    b.step([ctr(good.length ? `"${G} に止まる："${good.join('"、"')}` : `"${G} に止まる目は、無い"`)], { label: '全部の数を調べる', desc: `$${n}$ つ進むごとに、1周して同じ頂点にもどる`, fig: walkFig(n, 0, { goal: g, table: tb, hits: true }, `進む数と、止まる頂点の表。${G}に止まるものに色がついている`), fresh: true, why: why('1周をこえたら、どう考える？', `$${n}$ つ進むと、ちょうど **1周して $A$** にもどる。だから、$${n}$ をひいた数だけ進むのと同じ。`, [{ play: [0, 1, 2, 3, 4, 5, 6].slice(0, n + 2).map((k) => walkFig(n, k, {}, `${k}つ進んだ所`)), ms: 650 }, { text: `進む数を $${n}$ でわった **あまり** で、止まる頂点が決まる。あまり $0$ なら $A$、$1$ なら $B$。` }], '1周をこえる場合を、忘れずに数えよう。') });
    if (!p.two) {
      const one = (hits: boolean): Scene => walkFig(n, 0, { goal: g, table: tb, hits }, `目と、止まる頂点の表`);
      b.add([cntLine(good.length)], { label: '当てはまる目を数える', goal: `$${G}$ に止まる目が、いくつあるか数える`, desc: good.length ? `目は全部で #a{$6$ 通り}。$${G}$ に止まるのは #b{$${good.length}$ 通り}` : `$${G}$ に止まる目は、1つもない`, fig: one(true), fresh: true, quiz: askN(`$${G}$ に止まる目は、何通り？`, good.length, [[good.length > 1 ? 1 : 3, '1周をこえる場合も、数えたかな？']]), why: why('なぜ、全部で6通りなの？', 'さいころの目が $1$ から $6$ までの、**6通り** だから。頂点の数ではない。', [{ fig: one(true) }], `頂点が $${n}$ 個だから $[1/${n}]$、とはかぎらない。`) });
      const a1 = finish(b, good.length, 6);
      return b.done({ answer: `$${a1}$`, check: chk(good.length, 6, `ほかの頂点も合わせると、${range(n).map((i) => `$${VN[i]}$ が $${D6.filter((k) => k % n === i).length}$`).join('、')} 通りで、合計 $6$ 通り。\n`), doneGoal: '動く点の確率が出た！' });
    }
    const gr = dice2((x, y) => S(x + y), (x, y) => (x + y) % n === g, `目の和の表。${G}に止まるますに色がついている`),
      hit = pairs36((x, y) => (x + y) % n === g).length;
    growDice(b, gr, '目の出方が、全部で何通りか数える');
    const each = good.map((k) => pairs36((x, y) => x + y === k).length);
    b.group({ label: '和の表で数える', goal: `$${G}$ に止まる和のますを数える`, desc: `$${G}$ に止まるのは #b{$${hit}$ 通り}`, quiz: askN(`$${G}$ に止まるのは、何通り？`, hit, [[good.length, '和の種類の数ではなく、ますの数を数えよう'], [each[0] ?? 1, '1周をこえる場合も、数えたかな？']]) });
    b.step([ctr(`"和が "${good.join('"、"')}`)], { label: '和を表に書く', desc: 'どのますにも、大と小の目の和を書く', fig: gridFig(gr, { vals: true }), fresh: true });
    b.step([ctr(`${each.length > 1 ? `${each.join('+')}=` : ''}#b{${hit}}"（通り）"`)], { label: '色をつけて数える', desc: `和が ${good.map((k, i) => `$${k}$ のとき $${each[i]}$ 通り`).join('、')}`, fig: gridFig(gr, { vals: true, hits: true }), why: why(hit * n === 36 ? `頂点が${n}個だから、1/${n}なの？` : `頂点は${n}個なのに、1/${n}ではない？`, hit * n === 36 ? `今回は $[${hit}/36]=[1/${n}]$ になる。でも、和によって起こりやすさがちがうので、**ますを数えて** 確かめる。` : '和が $2$ から $12$ までの **どれになるかで、起こりやすさがちがう** から。', [{ fig: gridFig(gr, { vals: true, hits: true }), note: `和が $7$ は $6$ 通りもあるが、和が $2$ や $12$ は $1$ 通りだけ` }], hit * n === 36 ? '正方形や正五角形では、止まる頂点によって確率がちがう。' : `頂点の数だけで $[1/${n}]$ と決めないようにしよう。`) });
    const a = finish(b, hit, 36);
    return b.done({ answer: `$${a}$`, check: chk(hit, 36, `頂点ごとに数えると、${range(n).map((i) => `$${VN[i]}$ が $${pairs36((x, y) => (x + y) % n === i).length}$`).join('、')} 通り。合計 $36$ 通り。\n`), doneGoal: '動く点の確率が出た！' });
  },
});

/* ================ 立体の頂点を移る点 ================ */

interface Hop {
  s: keyof typeof SOLID;
  m: number;
  g: number;
}
const hop = kd<Hop>({
  kind: {
    k: 'hop',
    name: '立体の頂点を移る点',
    group: '座標・図形の応用',
    sub: 'となりの頂点へ、2回・3回',
    form: '{a} の頂点 A に点 P がある。\nP は1回ごとに、辺にそってとなりの頂点へ\n移る。{0} 回移ったとき、頂点 {b} にいる確率',
    f: [{ name: '移る回数', ops: '', size: 's' }],
    o: [
      { name: '図形', items: [{ v: 'tetra', t: '正四面体' }, { v: 'cube', t: '立方体' }, { v: 'square', t: '正方形' }] },
      { name: '頂点', items: 'abcdefgh'.split('').map((v) => ({ v, t: v.toUpperCase() })) },
    ],
    ex: [vals('hop', [2], ['tetra', 'a']), vals('hop', [2], ['cube', 'a']), vals('hop', [3], ['tetra', 'b']), vals('hop', [3], ['cube', 'g'])],
    note: 'どの頂点へ移ることも、同様に確からしいとする（回数は 2 か 3）',
  },
  read(v) {
    const s = rOpt(v, 0, ['tetra', 'cube', 'square']),
      g = 'abcdefgh'.indexOf(rOpt(v, 1, ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'])),
      m = rInt(v.f[0], '移る回数', { min: 1 });
    if (m < 2 || m > 3) throw no('移る回数は、2回か3回にしてください（4回からは、樹形図が画面に入りません）');
    if (g >= SOLID[s].v.length) throw no(`${SOLID[s].name}の頂点は、A から ${VN[SOLID[s].v.length - 1]} までです。頂点を見直してください`);
    return { s, m, g };
  },
  text: (p) => `${SOLID[p.s].name}の頂点を${p.m}回移って、${VN[p.g]}にいる確率`,
  ask: (p) => ({ text: `${SOLID[p.s].name} $${VN.slice(0, SOLID[p.s].v.length)}$ の頂点 $A$ に、点 $P$ がある。\n$P$ は1回ごとに、辺にそって **となりの頂点** へ移る。どの頂点へ移ることも、同様に確からしい。\n$${p.m}$ 回移ったとき、$P$ が **頂点 $${VN[p.g]}$** にいる確率を求めよう。` }),
  start: () => '1回で移れる頂点が、いくつあるか調べる',
  solve(p) {
    const b = steps(),
      k = nextOf(p.s, 0).length,
      tot = k ** p.m,
      G = VN[p.g],
      L = (i: number): Look => ({ t: 'word', v: VN[i], ...(i === p.g ? { pen: 'b' as const } : {}) });
    const mk = (from: number, d: number): TN[] => nextOf(p.s, from).map((j) => (d === p.m ? { L: L(j), hit: j === p.g } : { L: L(j), to: mk(j, d + 1) }));
    const roots = mk(0, 1),
      heads = range(p.m, 1).map((i) => `"${i}回"`),
      tf = (d: number, hits = false): Scene => treeFig(roots, { d, hits }, { heads, alt: `点 P の移り方の樹形図（${d}回め まで）` });
    const paths = (from: number, d: number): number[][] => (d === 0 ? [[from]] : nextOf(p.s, from).flatMap((j) => paths(j, d - 1).map((x) => [from, ...x])));
    const all = paths(0, p.m),
      hs = all.filter((x) => x[p.m] === p.g),
      hit = hs.length,
      nx = nextOf(p.s, 0).map((i) => VN[i]);
    b.start([pEq(null, null)], { label: `${SOLID[p.s].name}と点 P`, desc: `$P$ は $A$ から出発する。辺でつながった頂点だけに移れる`, goal: '1回で移れる頂点が、いくつあるか調べる', fig: hopFig(p.s, [0], { goal: p.g }, `${SOLID[p.s].name}の頂点 A に点 P がある`) });
    b.add([ctr(`"A から："${nx.map((x) => x).join('", "')}"　→ "${k}"通り"`)], { label: '1回で移れる頂点', goal: '1回で移れる頂点が、いくつあるか調べる', desc: `どの頂点からも、となりの頂点は $${k}$ つ。移り方は $${k}$ 通り`, fig: hopFig(p.s, [0], { next: true, goal: p.g }, `A から${nx.join('、')}へ移れる`), fresh: true, quiz: choose('$A$ から1回で移れる頂点は、いくつ？', `$${k}$ つ`, [[`$${SOLID[p.s].v.length - 1 === k ? k + 1 : SOLID[p.s].v.length - 1}$ つ`, '辺でつながった頂点だけだよ'], [`$${k - 1}$ つ`, '頂点 $A$ から出ている辺を、数えてみよう']]), why: why('「となりの頂点」って、どこ？', '1本の **辺でつながっている** 頂点。面の対角線では、移れない。', [{ play: nextOf(p.s, 0).map((j) => hopFig(p.s, [0, j], {}, `A から${VN[j]}へ移る`)), ms: 700 }]) });
    b.group({ label: '樹形図をかく', goal: '移り方が、全部で何通りか数える', desc: `枝の先は #a{$${tot}$ 本}。全部で #a{$${tot}$ 通り}`, quiz: askN(`$${p.m}$ 回の移り方は、全部で何通り？`, tot, [[k * p.m, '1回ごとに、枝の先が何倍になるかな？'], [k, 'それは、1回だけのときの数だよ']]) });
    range(p.m, 1).forEach((d) => b.step([ctr(d === 1 ? `${k}"（通り）"` : `${range(d).map(() => k).join('×')}=${d === p.m ? `#a{${tot}}` : k ** d}"（通り）"`), ...(d === p.m ? [pEq(null, S(tot))] : [])], { label: `${d}回目の枝をかく`, desc: d === 1 ? `はじめは ${nx.map((x) => `$${x}$`).join('、')} の $${k}$ 通り` : `それぞれの頂点から、また $${k}$ 通りずつ。もといた頂点にもどってもよい`, fig: tf(d), ...(d === 1 ? { fresh: true } : {}), ...(d === p.m ? { why: why('もとの頂点に、もどっていいの？', '「となりの頂点へ移る」だけがきまり。だから、**来た道をもどる** 場合も数える。', [{ fig: hopFig(p.s, [0, nextOf(p.s, 0)[0], 0], {}, `A から${nx[0]}へ移って、A にもどる`), note: `$A→${nx[0]}→A$ も、1通り` }], '1回も動かない、という場合は無い。') } : {}) }));
    b.add([cntLine(hit)], { label: '当てはまる枝を数える', goal: `最後に $${G}$ にいる枝を数える`, desc: hit ? `最後が $${G}$ の枝は #b{$${hit}$ 通り}` : `最後が $${G}$ の枝は、1本もない`, fig: tf(p.m, true), quiz: askN(`最後に $${G}$ にいるのは、何通り？`, hit, [[tot - hit, 'それは、当てはまらないほうの数だよ'], [k ** (p.m - 1) === hit ? hit + 2 : k ** (p.m - 1), '枝のいちばん右だけを、見ていこう']]), why: why('枝の、どこを見ればいいの？', `$${p.m}$ 回目の、**いちばん右の頂点** だけを見る。途中で $${G}$ を通っても、最後にいなければ数えない。`, [{ fig: tf(p.m, true) }, ...(hit ? [] : [{ text: `$${p.m}$ 回では、どう移っても $${G}$ に着けない。` }])]) });
    const a = finish(b, hit, tot);
    return b.done({ answer: `$${a}$`, check: chk(hit, tot, hit && hit <= 7 ? `道すじを書き出すと、${hs.map((x) => `$${x.map((i) => VN[i]).join('→')}$`).join('、')}。\n` : ''), doneGoal: '移り方を、もれなく数えられた！' });
  },
});

/* ================ 起こらない確率 ================ */

interface Notp {
  p: Rat;
  dec: boolean;
  w: string;
}
const NW: Record<string, [string, string, string]> = { lot: ['くじに当たる', 'くじにはずれる', 'くじを1本ひく'], rain: ['雨がふる', '雨がふらない', 'ある日の天気'], red: ['赤玉が出る', '赤玉が出ない', 'ふくろから玉を1個とり出す'], goal: ['シュートが決まる', 'シュートが決まらない', 'シュートを1本うつ'] };
const notp = kd<Notp>({
  kind: {
    k: 'notp',
    name: '起こらない確率',
    group: '1回だけ',
    sub: '1 からひいて求める',
    form: '{a} 確率は {0}。\n起こらない確率は？',
    f: [{ name: '起こる確率', keys: ['frac'], ops: '.', size: 's' }],
    o: [{ name: 'ことがら', items: Object.entries(NW).map(([v, t]) => ({ v, t: t[0] })) }],
    ex: [vals('notp', ['[2/7]'], ['lot']), vals('notp', ['0.3'], ['rain']), vals('notp', ['[5/12]'], ['red'])],
    note: '確率は 0 以上 1 以下の分数か小数で入れる',
  },
  read(v) {
    const p = rNum(v.f[0], '起こる確率');
    if (qnum(p) < 0 || qnum(p) > 1) throw no('確率は、0 以上 1 以下の数にしてください（80% なら 0.8）');
    if (p.d > 1000) throw no('確率の分母が大きすぎます。1000 までにしてください');
    return { p, dec: v.f[0].some((x) => x.t === 'c' && x.v === '.'), w: rOpt(v, 0, Object.keys(NW)) };
  },
  text: (p) => `${NW[p.w][0]}確率が${p.dec ? S(qnum(p.p)) : `${p.p.n}${p.p.d > 1 ? `/${p.p.d}` : ''}`}のとき、${NW[p.w][1]}確率`,
  ask: (p) => ({ text: `${NW[p.w][2]}とき、${NW[p.w][0]}確率は $${nMx(p.p, p.dec)}$ である。`.replace('天気とき', '天気で') + `\n**${NW[p.w][1]}** 確率を求めよう。` }),
  start: (p) => `「${NW[p.w][1]}」は、何の反対かを考える`,
  solve(p) {
    const b = steps(),
      [ev, not] = NW[p.w],
      q = qsub(Q(1), p.p),
      s = nMx(p.p, p.dec),
      r = nMx(q, p.dec),
      edge = p.p.n === 0 || q.n === 0;
    const F = (st: 0 | 1 | 2): Scene => wholeFig([{ n: Math.max(p.p.n, 0), name: `"${ev}"`, pen: 'a', v: s }, { n: Math.max(q.n, 0), name: `"${not}"`, pen: 'b', v: st === 2 ? r : '"？"', o: st ? 0.34 : 0.1 }], { alt: `全体の確率1を、${ev}と${not}に分けた帯` });
    b.start([eq(`"${ev}"`, s, '：')], { label: '分かっていること', desc: `「${ev}」か「${not}」か、かならずどちらかになる`, goal: `「${not}」は、何の反対かを考える`, fig: F(0) });
    b.add([ctr(`"（${ev}）"+"（${not}）"=1`)], { label: '2つの確率の和', goal: '2つの確率を合わせると、いくつかを考える', desc: '全部の場合を2つに分けているので、合わせると $1$', fig: F(1), fresh: true, why: why('なぜ、たすと 1 になるの？', '当てはまる場合と、当てはまらない場合を合わせると、**全部の場合** になるから。', [{ fig: F(1) }, ...(p.p.d > 1 && p.p.d <= 60 ? [{ lines: ctr(`[${p.p.n}/${p.p.d}]+[${p.p.d - p.p.n}/${p.p.d}]=[${p.p.d}/${p.p.d}]=1`) }] : [])], '合計は $100$ ではなく $1$。確率は $0$ 以上 $1$ 以下で表す。'), quiz: choose('2つの確率をたすと、いくつ？', '$1$', [['$100$', '確率では、「かならず起こる」を 1 で表すよ'], ['$0$', '0 は「決して起こらない」だよ'], ['$2$', '確率は、1 より大きくならないよ']]) });
    b.group({ label: '1 からひく', goal: `「${not}」確率を求める`, desc: `全体の $1$ から、「${ev}」の分をひく`, quiz: choose('求める式は、どれ？', `$1-${s}$`, [edge || 2 * p.p.n === p.p.d ? null : [`$${s}$`, 'それは、起こるほうの確率だよ'], [`$1+${s}$`, '確率は、1 より大きくならないよ'], p.p.n > 0 && p.p.d > 1 ? [`$1÷${s}$`, '全体から、いらない分をとりのぞこう'] : ['$[1/2]$', 'かならず半分になるわけではないよ']], undefined, (x) => p.p.n === 0 && x === '$1+0$') });
    b.step([eq(`"${not}"`, `1-${s}`, '：')], { label: '式をつくる', desc: `全体の $1$ から、「${ev}」の分をひく`, fresh: true, why: why('図では、どこの長さ？', '全体の帯から、青い分をとった **のこり** の長さ。', [{ fig: F(1) }]) });
    if (!p.dec && p.p.d > 1) b.step([eq(`"${not}"`, `[${p.p.d}/${p.p.d}]-[${p.p.n}/${p.p.d}]`, '：')], { label: '1 を分数にする', desc: `$1$ は $[${p.p.d}/${p.p.d}]$ と同じ` });
    b.step([eq(`"${not}"`, `#b{${r}}`, '：')], { label: 'ひき算をする', desc: p.dec || p.p.d === 1 ? `$1-${s}=${r}$` : `$${p.p.d}-${p.p.n}=${p.p.d - p.p.n}$ だから、$${r}$`, fig: F(2) });
    return b.done({ answer: `$${r}$`, check: `$${s}+${r}=1$。2つの確率をたすと $1$ になる。`, doneGoal: '起こらない確率が出た！' });
  },
});
export const XY = [xy, axb, tri, stick, area, inner, walk, hop];
export const NOT = [notp];
