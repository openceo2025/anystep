/* 片側だけ決まった変域（hrng）。x ≧ 3 のとき、y の変域は？
 *   帯の片方には端が無いので、「端の点の y」と「そこから y がどちらへ動くか」の2つだけを調べる。
 *   a が負の数のとき、不等号の向きが変わるのを、点を歩かせて見せる。 */
import { Q, qadd, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { RangeFig } from '../../figure/funcfig.ts';
import type { El, Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { Given, alt, altLin, fOf, fitPlane, nOf, rLin, sOf, subLine, subRows, tallOn, yAt, type Mod, type Src } from './core.ts';

type Rel = 'ge' | 'le' | 'gt' | 'lt';
const REL: Record<Rel, string> = { ge: '≧', le: '≦', gt: '>', lt: '<' };
const PLAIN: Record<Rel, string> = { ge: '≧', le: '≦', gt: '＞', lt: '＜' };
const flip = (r: Rel): Rel => `${r[0] === 'g' ? 'l' : 'g'}${r[1]}` as Rel;
const strict = (r: Rel): Rel => `${r[0]}${r[1] === 'e' ? 't' : 'e'}` as Rel;

export interface Half {
  k: 'hrng';
  src: Src;
  x: Rat;
  r: Rel;
}
function solveHalf(p: Half): ReturnType<Mod<Half>['solve']> {
  const { l } = p.src,
    { x, r } = p,
    b = steps(),
    G = new Given(p.src);
  const N = (q: Rat): string => nMx(q, l.dec),
    neg = l.a.n < 0,
    f = fOf(l),
    X = qnum(x);
  const up = r[0] === 'g',
    inc = r[1] === 'e',
    y = yAt(l, x);
  /* a が負の数なら、y の不等号は x と逆の向きになる */
  const ry = neg ? flip(r) : r,
    yUp = ry[0] === 'g';
  /** 端から変域の中へ、k 歩（分数の傾きなら、分母の数だけ進むのを1歩とする） */
  const go = l.dec ? 1 : l.a.d;
  const into = (k: number): Rat => qadd(x, Q((up ? 1 : -1) * go * k));
  const far = into(go > 1 || Math.abs(qnum(l.a)) > 1.9 ? 2 : 3);
  const g = fitPlane([[X, qnum(y)], [qnum(far), f(qnum(far))], [0, qnum(l.b)]], { h: 252, least: 9, leastY: 8, tall: tallOn(N, [x], [y]) });
  const R = new RangeFig(g, { f, x: up ? [X, Infinity] : [-Infinity, X], inc: up ? [inc, true] : [true, inc], xt: [N(x), N(x)], yt: [N(y), N(y)] });
  const on: readonly [boolean, boolean] = [up, !up];
  const sc = (els: readonly El[], a: string, o: number = 0.35): Scene => g.scene([...g.line('f', qnum(l.a), qnum(l.b), { o }), ...els], a);
  const xd = `x${REL[r]}#b{${N(x)}}`,
    yd = `y${REL[ry]}#c{${N(y)}}`,
    ax = `x${PLAIN[r]}${alt(N(x))}`;
  const side = up ? '右' : '左',
    grow = up ? '大きく' : '小さく',
    move = yUp ? '大きく' : '小さく';

  b.start([G.line(), ctr(xd)], {
    label: '問題の式と、x の変域',
    goal: '$y$ の変域を求める',
    desc: `$x$ の変域に、端が**1つしかない**。$${N(x)}$ ${inc ? (up ? '以上' : '以下') : up ? 'より大きい数' : 'より小さい数'}なら、いくつでもよい`,
    fig: sc([], `${altLin(l)} のグラフ`, 0.9),
  });
  G.tidy(b);
  b.group({ label: '使う所だけを見る', goal: 'グラフのうち、$x$ の変域に入る所を見つける', desc: `帯は、$${N(x)}$ から${side}へ、どこまでも続く。グラフも、${side}へどこまでも使う` });
  b.step(ctr(xd), { label: 'x 軸に帯をかく', desc: `$${N(x)}$ から${side}へのびる帯。反対側に、端は無い`, fig: sc(R.at(1), `x 軸の上に、${ax} の帯。${side}へどこまでも続く`), fresh: true });
  b.step(say('グラフの**太い所**だけを使う'), {
    label: 'グラフにぶつける',
    desc: `直線は、図の外へも続いている。端は、$x=${N(x)}$ の点だけ`,
    fig: sc(R.at(2), `グラフのうち、${ax} の部分だけが太い`),
    fresh: true,
    why: why('端が1つしかないときは、どうするの？', '**端の点**と、そこから**どちらへ動くか**の2つを調べればよい。もう一方は、どこまでも続く。', [
      { play: [sc(R.at(1), 'x 軸の上の帯'), sc(R.at(2), '帯をグラフにぶつける'), sc(R.at(4), '帯が y 軸へはね返る')], note: `$x$ の帯が${side}へどこまでも続くので、$y$ の帯も${yUp ? '上' : '下'}へどこまでも続く`, ms: 1100 },
    ], '無い端を、図のふちの数で書かないこと。直線は、図の外へも続いているよ。'),
  });
  b.add(subRows(l, [x]), {
    label: '端の点の y を求める',
    goal: `端の $x=${N(x)}$ のときの、$y$ の値を計算する`,
    desc: `$x=${N(x)}$ を式に入れると、$y=${N(y)}$`,
    fig: sc(R.at(2, { yt: on, rays: on }), `端の点から、y 軸の ${alt(N(y))} へ`),
    fresh: true,
    quiz: choose(`$x=${N(x)}$ のとき、$y$ の値は？`, `$y=${N(y)}$`, [
      x.n !== 0 && [`$y=${N(qadd(qneg(qmul(l.a, x)), l.b))}$`, '負の数をかけるときの符号を、たしかめよう'],
      l.b.n !== 0 && [`$y=${N(qmul(l.a, x))}$`, `$${sOf(l, l.b)}$ を、わすれずに計算しよう`],
      [`$y=${N(qneg(y))}$`, '符号を、もう一度たしかめよう'],
      [`$y=${N(qadd(y, Q(1)))}$`, 'もう一度、ていねいに計算してみよう'],
    ]),
  });
  b.add(say(`$x$ が${grow}なると、$y$ は $#c{${N(y)}}$ から**${move}なっていく**`), {
    label: '点を動かして見る',
    goal: '端の点から、$y$ がどちらへ動くかを見る',
    desc: `$a$ が${neg ? '負' : '正'}の数なので、グラフは${neg ? '右下がり' : '右上がり'}。${side}へ進むと、${yUp ? '上がって' : '下がって'}いく`,
    fig: sc(R.walk(1, { yt: on }), `点が、端から${side}へ動いた。y 軸は ${alt(N(y))} から${yUp ? '上' : '下'}がぬられた`),
    tween: (t) => sc(R.walk(t, { yt: on }), '点がグラフの上を動く'),
    ms: 2000,
    fresh: true,
    quiz: choose(`$x$ が $${N(x)}$ から${grow}なっていくと、$y$ は？`, `${move}なっていく`, [
      [`${yUp ? '小さく' : '大きく'}なっていく`, `傾きの符号を見よう。${side}へ進むと、上がる？ 下がる？`],
      ['変わらない', '傾きが $0$ でなければ、$y$ も動くよ'],
      l.b.n !== 0 && !qeq(l.b, y) && [`$${N(l.b)}$ で止まる`, '直線は、どこまでも続いているよ'],
    ]),
  });
  b.add(ctr(yd), {
    label: '不等号で書く',
    goal: '$y$ の変域を、不等号で書く',
    desc: `$y$ は $${N(y)}$ ${inc ? (yUp ? '以上' : '以下') : yUp ? 'より大きい' : 'より小さい'}。${neg ? '$x$ のときと、**不等号の向きが逆**になる' : '不等号の向きは、$x$ のときと同じ'}`,
    fig: sc(R.at(4), `y の変域は y${PLAIN[ry]}${alt(N(y))}`),
    fresh: true,
    why: why(
      neg ? 'なぜ、不等号の向きが変わるの？' : '不等号の向きは、どう決めるの？',
      neg ? `$a=${N(l.a)}$ は負の数。$x$ が${grow}なるほど、$y$ は**反対に${move}**なる。だから、向きが逆になる。` : `$a=${N(l.a)}$ は正の数。$x$ が${grow}なるほど、$y$ も**同じように${move}**なる。だから、向きは同じ。`,
      [
        { lines: [0, 1, 2].map((k) => ctr(`x=#b{${N(into(k))}}→y=#c{${N(yAt(l, into(k)))}}`)), note: `$x$ を${grow}していくと、$y$ は $${N(y)}$ から、だんだん${move}なる` },
        { play: [0, 0.5, 1].map((t) => sc(R.walk(t), `点が、端から${side}へ動く（${Math.round(t * 100)}%）`)), note: `点が${side}へ進むと、$y$ 軸は $${N(y)}$ から**${yUp ? '上' : '下'}へ**ぬられていく`, ms: 1100 },
      ],
      neg ? `$x${REL[r]}${N(x)}$ の向きをそのまま写して、$y${REL[r]}${N(y)}$ としないこと。` : '$a$ が負の数のときは、向きが逆になる。いつもグラフで見ておくと安心。',
    ),
    quiz: choose('$y$ の変域は、どれ？', `$y${REL[ry]}${N(y)}$`, [
      [`$y${REL[flip(ry)]}${N(y)}$`, `$x$ が${grow}なると、$y$ はどちらへ動いたかな`],
      !qeq(x, y) && [`$y${REL[ry]}${N(x)}$`, 'それは $x$ の変域の数だよ'],
      [`$y${REL[strict(ry)]}${N(y)}$`, `$x=${N(x)}$ は、$x$ の変域にふくまれるかな`],
    ]),
  });
  const m = into(1);
  return b.done({
    answer: `$y${REL[ry]}${N(y)}$`,
    check: `変域の中の数 $x=${N(m)}$ を入れると、$y=${subLine(l, m, 'k', 'k')}$。ちゃんと $${N(y)}$ より${yUp ? '大きい' : '小さい'}！`,
    doneGoal: '$y$ の変域が分かった！',
  });
}

const ITEMS = (['ge', 'le', 'gt', 'lt'] as const).map((v) => ({ v, t: PLAIN[v] }));
export const hrngMod: Mod<Half> = {
  kind: {
    k: 'hrng',
    name: '片側だけの変域',
    group: '変域',
    sub: 'x ≧ 3 のとき、y は？',
    form: '$y=$ {0}\n$x$ の変域\n$x$ {a} {1}',
    f: [
      { name: '式', keys: ['x', 'frac', 'paren'], size: 'l' },
      { name: 'x の変域の数', keys: ['frac'], ops: '-.', size: 's' },
    ],
    o: [{ name: '不等号', items: ITEMS }],
    ex: [vals('hrng', ['-2x+1', '3'], ['ge']), vals('hrng', ['2x-3', '1'], ['ge']), vals('hrng', ['-x+4', '-1'], ['lt']), vals('hrng', ['[1/2]x+2', '-4'], ['gt'])],
    note: '≧ は「以上」、≦ は「以下」。＞ と ＜ は、その数をふくまない',
  },
  read: (v) => {
    const src = rLin(v.f[0]),
      x = rNum(v.f[1], 'x の変域の数', { max: 100 });
    if (x.d > 12 && 100 % x.d !== 0) throw new UserError('分母が大きすぎます。もう少し、きりのよい数にしてください');
    const y = yAt(src.l, x);
    if (Math.abs(qnum(y)) > 5000 || y.d > 60) throw new UserError('答えの数が、大きすぎるか、こまかい分数になります。もう少し小さい数にしてください');
    return { k: 'hrng', src, x, r: rOpt(v, 0, ['ge', 'le', 'gt', 'lt']) };
  },
  text: (p) => `y＝${alt(p.src.s)}（x${PLAIN[p.r]}${alt(nOf(p.src.l, p.x))}）の y の変域`,
  ask: (p) => ({ text: `次の一次関数で、$x$ の変域が $x${REL[p.r]}${nOf(p.src.l, p.x)}$ のとき、$y$ の**変域**を求めよう。`, lines: [eq('y', p.src.s)] }),
  start: () => '$y$ の変域を求める',
  solve: solveHalf,
};
