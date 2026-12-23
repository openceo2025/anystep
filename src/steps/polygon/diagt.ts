/* 対角線の「全部の本数」から、何角形かを求める。
 * n(n−3)＝（本数の2倍）になる。中2では2次方程式をまだ習っていないので、n に数を順に入れてさがす。 */
import { Board, angleScene } from '../../figure/anglefig.ts';
import { steps, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { chooseVal } from '../../kit/value.ts';
import { rInt, vals } from '../../kit/vals.ts';
import { M, gon, type Sub } from './base.ts';
import { allFig } from './diag.ts';
import { fan } from './figs.ts';

interface Dt {
  d: number;
  /** 対角線が d 本をこえない、いちばん大きい角の数 */
  n: number;
}
const all = (n: number): number => (n * (n - 3)) / 2;
/** 対角線が、ちょうど d 本になるか */
const hit = (p: Dt): boolean => all(p.n) === p.d;

export const diagt: Sub<Dt> = {
  kind: {
    k: 'diagt',
    name: '全部の本数から求める',
    group: '対角線',
    sub: '対角線が全部で何本か → 何角形か',
    form: '対角線が、全部で {0} 本ある多角形は、\n何角形？',
    f: [{ name: '対角線の全部の本数', ops: '', size: 's' }],
    ex: [vals('diagt', [9]), vals('diagt', [20]), vals('diagt', [35])],
    note: '1 から 4850 までの整数',
  },
  read: (v) => {
    const d = rInt(v.f[0], '対角線の全部の本数', { min: 1, max: all(100) });
    let n = 3;
    while (all(n + 1) <= d) n++;
    return { d, n };
  },
  fig: () => angleScene(fan(null, 1)),
  text: (p) => `対角線が全部で ${p.d}本ある多角形は、何角形？`,
  ask: (p) => ({ text: `対角線が、**全部で** ${M(`${p.d}`)} 本ある多角形は、何角形？` }),
  start: () => '何角形かを求める',
  solve(p) {
    const { d, n } = p,
      ok = hit(p),
      /* 例の図形が、この問題の答えと同じにならないようにする */
      eg = [4, 5, 6].filter((k) => k !== n).slice(0, 2),
      b = steps(),
      bd = new Board();
    b.start(eq('全部で', `${d}"本"`), { label: '問題の図', goal: '何角形かを求める', desc: '角の数は、まだ分からない（図は、頂点 $A$ からの対角線だけ。とちゅうは「…」にしてある）', ...bd.show(fan(null, 1)) });
    b.add(eq('全部で', 'n(n-3)÷2'), {
      label: 'n の式で表す',
      goal: '角の数を n として、全部の本数を式にする',
      desc: '1つの頂点から $n-3$ 本。頂点は $n$ 個。同じ線を2回ずつ数えるので、2 でわる',
      quiz: chooseVal('$n$ 角形の対角線は、全部で何本？', '$n(n-3)÷2$', [
        ['$n(n-3)$', '$A$ から $C$ への線と、$C$ から $A$ への線。同じ線を、2回数えていないかな？'],
        ['$n(n-2)÷2$', '$n-2$ は、三角形の数だよ。1つの頂点からひける対角線は、何本だったかな？'],
        ['$n-3$', 'それは、1つの頂点からひける本数だよ'],
      ]),
      why: why('なぜ、この式になるの？', '頂点 $A$ から対角線がひけないのは、$A$ 自身と両どなりの **3つ**。だから、1つの頂点から $n-3$ 本。どの線も、両はしから2回数えるので、**2 でわる**。', [
        { lines: eg.map((k) => eq(`${k}(${k}-3)÷2`, `${all(k)}`)), note: `小さい数で確かめよう。${eg.map((k) => `${gon(k)}は ${all(k)}本`).join('、')}` },
      ]),
    });
    b.add(eq('n(n-3)', `${d}×2=${2 * d}`), {
      label: '2 をかける',
      goal: '2 でわる前の数にもどす',
      desc: `2 でわると ${d} になるのだから、わる前は、その2倍の ${2 * d}`,
      quiz: chooseVal('$n(n-3)$ は、いくつ？', `$${2 * d}$`, [
        [`$${d}$`, `$${d}$ は、2 でわったあとの数だよ`],
        d % 2 === 0 && [`$${d / 2}$`, 'もう一度 2 でわると、もっと小さくなってしまうよ。わる前にもどそう'],
        [`$${2 * d - 3}$`, '$n-3$ の 3 は、$n$ からひく数だよ。右がわは、2倍するだけでよい'],
      ]),
    });
    /* 答えの2つ手前から、答えまで。無いときは、2倍の数をはさむ2つ */
    const from = ok ? Math.max(4, n - 2) : Math.max(3, n),
      to = ok ? n : n + 1;
    b.add(
      Array.from({ length: to - from + 1 }, (_, i) => from + i).map((k) => ctr(`${k}×(${k}-3)=${ok && k === n ? `#e{${2 * d}}` : k * (k - 3)}`)),
      {
        label: 'n に数を入れてさがす',
        goal: `n(n−3) が ${2 * d} になる n をさがす`,
        desc: ok ? `$n$ に、順に数を入れる。**ちがいが 3 の2つの数**をかけて ${2 * d} になるのは、$${n}×${n - 3}$` : `$n$ に、順に数を入れる。${n * (n - 3)} の次は ${(n + 1) * (n - 2)} で、${2 * d} を**とびこしてしまう**`,
        quiz: ok
          ? chooseVal(`$n(n-3)=${2 * d}$ になる $n$ は？`, `$${n}$`, [
              n - 3 >= 3 && [`$${n - 3}$`, `それは $n-3$ のほう。かける2つの数のうち、大きいほうが $n$ だよ`],
              [`$${n + 1}$`, `入れてみると、$${n + 1}×${n - 2}=${(n + 1) * (n - 2)}$ だよ`],
              n - 1 >= 4 && [`$${n - 1}$`, `入れてみると、$${n - 1}×${n - 4}=${(n - 1) * (n - 4)}$ だよ`],
            ])
          : [],
        why: why('方程式のように、解けないの？', '$n(n-3)$ を計算すると、$n$ を2回かけたものが出てくる。この形の方程式は、**中3で習う**。', [{ text: `でも、$n$ は 3 より大きい整数だけ。大きくすると $n(n-3)$ も大きくなるから、順に入れれば、かならず見つかる（見つからなければ、無いと分かる）。` }]),
      },
    );
    if (!ok) {
      b.add(ctr('このような多角形はない'), { label: '答えを決める', goal: '見つからなかったわけを、答えにする', desc: '$n$ は整数なので、間の数にはならない。だから、このような多角形はない' });
      return b.done({ answer: 'このような多角形はない', check: `${gon(n)}の対角線は ${all(n)}本、${gon(n + 1)}は ${all(n + 1)}本。${d}本は、その間の数`, doneGoal: 'ないことが分かった' });
    }
    b.add(eq('角の数', `${n}`), { label: '何角形かを答える', goal: '角の数から、図形の名前を答える', desc: `$n$ は角の数。だから、${gon(n)}`, ...bd.show(allFig(n)) });
    return b.done({ answer: gon(n), check: `${gon(n)}の対角線は ${M(`${n}×(${n}-3)÷2=${n * (n - 3)}÷2=${d}`)} 本。問題と合っている`, doneGoal: '何角形かが分かった' });
  },
  make: (t) => vals('diagt', [all(t.ri(6, 12))]),
};
