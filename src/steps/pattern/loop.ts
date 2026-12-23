/* くり返し（loop）。1回分の数を打って、「□番目の数」と「□番目までの和」を求める。
 *   番号 ÷ 1回分の個数 ＝ 回数 あまり のこり、と見るのが中心。和は「1回分の和 × 回数 ＋ のこりの和」。 */
import { Q, qadd, qmul, type Rat } from '../../core/rational.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { at, boxAt as box, paper, PW } from '../../figure/chart.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { nMx, pMx } from '../../math/num.ts';
import { chooseVal, steps, thT } from './base.ts';
import { listMx, repeat, seqFig, valueAt, wideOf, type SeqP } from './seq.ts';

const D = (v: Rat | number): string => nMx(v, true);
const sumQ = (a: readonly Rat[]): Rat => a.reduce((s, x) => qadd(s, x), Q(0));
/** 3＋(−1)＋4 のような、たし算の式。負の数は（ ）に入れる */
const plus = (a: readonly Rat[]): string => a.map((v, i) => (i ? `+${pMx(v, true)}` : D(v))).join('');

interface BarOpt {
  /** 1回分の和（まだ分からないときは省く。? と出す） */
  one?: string;
  /** 何回分か・のこりが何個かを出すか */
  q?: boolean;
  rest?: string;
  /** 下に書く、まとめの文 */
  all?: string;
  hot?: 'one' | 'q' | 'rest';
}
/** まとまり q 回分と、のこり r 個を、横にならべた図 */
function barFig(k: number, n: number, o: BarOpt = {}): Scene {
  const q = Math.floor(n / k),
    r = n % k;
  const X0 = 10,
    /* 回数が多いときは、はじめの2つと、さいごの1つだけをかく */
    many = q > 3,
    show = many ? 3 : q,
    gap = many ? 26 : 0,
    rw = r && o.q ? 78 : 0,
    w = (PW - 20 - gap - rw) / show;
  const els: El[] = [];
  const x = (i: number): number => X0 + i * w + (many && i === 2 ? gap : 0);
  for (let i = 0; i < show; i++) {
    const id = many && i === 2 ? 'z' : `${i}`;
    els.push(
      box(`q${id}`, x(i) + 2, 30, w - 4, 36, { pen: 'a', fill: 0.14, w: 1.4, hot: o.hot === 'one' ? i === 0 : o.hot === 'q' }),
      txt(`p${id}`, at(x(i) + w / 2, 48), o.one ?? '"?"', { size: 16, bold: true, pen: 'a' }),
      txt(`k${id}`, at(x(i) + w / 2, 16), `${k}"個"`, { size: 13, pen: 'g' }),
    );
  }
  if (many) els.push(txt('dots', at(X0 + 2 * w + gap / 2, 48), '"…"', { size: 16 }));
  const end = X0 + show * w + gap;
  if (o.q) {
    els.push(seg('ql', at(X0 + 3, 74), at(end - 3, 74), { pen: 'a', w: 1.6 }), txt('qt', at((X0 + end) / 2, 88), `${q}"回分"`, { size: 15, pen: 'a', bold: true }));
    if (r)
      els.push(
        box('r', end + 2, 30, rw - 4, 36, { pen: 'b', fill: 0.18, w: 1.4, hot: o.hot === 'rest' }),
        txt('rt', at(end + rw / 2, 48), o.rest ?? '"?"', { size: 16, bold: true, pen: 'b' }),
        txt('rk', at(end + rw / 2, 16), `"のこり "${r}"個"`, { size: 13, pen: 'b' }),
      );
  }
  if (o.all) els.push(txt('all', at(PW / 2, 114), o.all, { size: 15, bold: true }));
  return paper(els, 126, `${k} 個のまとまりを、くり返しならべた図${o.q ? `。まとまりが ${q} 回分${r ? `と、のこりが ${r} 個` : ''}` : ''}`);
}

export function solveLoop(p: SeqP, k: number, sum: boolean): KitSolution {
  const b = steps(),
    n = p.n!,
    one = p.xs.slice(0, k);
  b.start([ctr(listMx(p.xs, wideOf(p.xs)))], {
    label: '問題の列',
    goal: sum ? `1番目から${n}番目までの和を求める` : `${n}番目の数を求める`,
    desc: `$${k}$ 個のまとまりを、くり返している`,
    fig: sum ? barFig(k, n) : seqFig(p.xs, { cyc: k }),
  });
  if (!sum) return repeat(b, p, k, true);

  const q = Math.floor(n / k),
    r = n % k,
    S1 = sumQ(one),
    Sq = qmul(S1, Q(q)),
    tail = one.slice(0, r),
    Sr = sumQ(tail),
    all = qadd(Sq, Sr);
  const s1 = D(S1),
    sq = D(Sq);
  b.add([eq('"1回分の和"', `#a{${plus(one)}}`), eq('', `#a{${s1}}`)], {
    label: '1回分の和を求める',
    goal: 'まとまり1つ分を、先にたしておく',
    desc: `1回分の $${k}$ 個をたすと、#a{$${s1}$}。どのまとまりも、和は同じ`,
    fresh: true,
    fig: barFig(k, n, { one: s1, hot: 'one' }),
    quiz: chooseVal('1回分の和は、いくつ？', `$${s1}$`, [
      [`$${D(sumQ(one.slice(0, -1)))}$`, `1回分は、$${k}$ 個あるよ。さいごの数も、たしたかな`],
      [`$${D(sumQ(one.slice(1)))}$`, `1回分は、$${k}$ 個あるよ。はじめの数も、たしたかな`],
      [`$${D(qadd(S1, one[0]))}$`, '次のまとまりの、はじめの数まで、たしていないかな'],
    ]),
    why: why('なぜ、1つずつ全部たさないの？', '**同じまとまりのくり返し**だから。1回分の和が分かれば、あとは「何回分か」をかけるだけでよい。', [
      { lines: [eq(`"1回分（"${k}"番目まで）"`, s1), eq(`"2回分（"${2 * k}"番目まで）"`, `${s1}×2=${D(qmul(S1, Q(2)))}`)], note: 'まとまりが1回ふえるたびに、1回分の和が、1つずつふえていく' },
      { text: `$${n}$ 個を順にたすと、たし算が $${n - 1}$ 回もいる。まとまりで考えると、ずっと少ない計算ですむよ。` },
    ]),
  });
  b.add([ctr(`${n}÷${k}=#a{${q}}${r ? `"あまり"#b{${r}}` : ''}`)], {
    label: `${k} でわる`,
    goal: `${n}番目までに、まとまりが何回入るかを調べる`,
    desc: r ? `まとまりが #a{$${q}$ 回分}と、のこりが #b{$${r}$ 個}` : `ちょうど #a{$${q}$ 回分}。のこりは無い`,
    fresh: true,
    fig: barFig(k, n, { one: s1, q: true, hot: 'q' }),
    quiz: choose(`${thT(n)}までに、まとまりは何回分入る？`, r ? `$${q}$ 回分と、あと $${r}$ 個` : `ちょうど $${q}$ 回分`, [
      r ? [`ちょうど $${q + 1}$ 回分`, `$${k}×${q + 1}=${k * (q + 1)}$。$${n}$ 番目を、こえてしまうよ`] : [`$${q - 1}$ 回分と、あと $1$ 個`, `$${k}×${q}$ を計算してみよう`],
      r ? [`ちょうど $${q}$ 回分`, `$${k}×${q}=${k * q}$。$${n}$ 番目まで、まだあるよ`] : [`ちょうど $${q + 1}$ 回分`, `$${k}×${q + 1}$ を計算してみよう`],
      r && r !== q ? [`$${r}$ 回分と、あと $${q}$ 個`, 'わり算の答えと、あまり。まとまりの回数は、どちらかな'] : null,
    ]),
    why: why('わり算で、何が分かるの？', 'わり算の答え（商）は「まとまりが何回分か」、あまりは「まとまりになれなかった、のこりの個数」。', [
      { lines: [ctr(`${k}×${q}=${k * q}`)], note: `$${k * q}$ 番目で、まとまりがちょうど終わる${r ? `。のこりは $${n}-${k * q}=${r}$ で、$${r}$ 個` : ''}` },
    ], r ? 'あまりの分も、わすれずにたそう。' : undefined),
  });
  b.add([eq('"まとまりの分"', `#a{${s1}}×#a{${q}}`), eq('', sq)], {
    label: 'まとまりの分をたす',
    goal: `まとまり ${q} 回分の和を求める`,
    desc: `1回分の和が $${s1}$ で、それが $${q}$ 回分だから、$${sq}$`,
    fresh: true,
    fig: barFig(k, n, { one: s1, q: true, hot: 'q', all: `"まとまりの分は "${sq}` }),
    quiz: chooseVal(`まとまり $${q}$ 回分の和を求める式は？`, `$${s1}×${q}$`, [
      [`$${s1}×${n}$`, `$${n}$ は、数の個数だね。まとまりは何回分だった？`],
      [`$${s1}×${k}$`, `$${k}$ は、1回分の個数だね。まとまりは何回分だった？`],
      [`$${s1}+${q}$`, '同じ和が、何回もくり返されるよ。何算かな'],
    ]),
  });
  if (r) {
    const names = (a: readonly Rat[]): string => `$${a.map(D).join('$、$')}$`;
    b.add([eq('"のこりの分"', `#b{${plus(tail)}}${r > 1 ? `=${D(Sr)}` : ''}`)], {
      label: 'のこりの分をたす',
      goal: `まとまりに入らなかった ${r} 個の和を求める`,
      desc: `のこりは、まとまりのはじめから #b{$${r}$ 個}。${r > 1 ? `たすと $${D(Sr)}$` : `$${D(Sr)}$ だけ`}`,
      fresh: true,
      fig: barFig(k, n, { one: s1, q: true, rest: D(Sr), hot: 'rest', all: `"まとまりの分は "${sq}` }),
      quiz: choose(`のこりの $${r}$ 個は、どの数？`, names(tail), [
        [names(one.slice(k - r)), 'のこりは、新しいまとまりの、どこから始まるかな'],
        r + 1 < k ? [names(one.slice(0, r + 1)), `のこりは $${r}$ 個だよ`] : null,
        r > 1 ? [names(one.slice(0, r - 1)), `のこりは $${r}$ 個だよ`] : null,
        [names(one), `$${k}$ 個そろうなら、もう1回分になるね`],
      ]),
      why: why('のこりは、なぜ、はじめの数からなの？', 'まとまりが終わると、**また、はじめの数にもどる**から。', [
        { fig: seqFig(p.xs, { cyc: k }), note: `同じ色は、同じ数。$${k * q}$ 番目でまとまりが終わったので、$${k * q + 1}$ 番目は、はじめの $${D(one[0])}$` },
      ]),
    });
    b.add([eq('"全部の和"', `#a{${sq}}+#b{${pMx(Sr, true)}}`), eq('', D(all))], {
      label: '合わせる',
      goal: 'まとまりの分と、のこりの分をたす',
      desc: `$${sq}+${pMx(Sr, true)}=${D(all)}$`,
      fresh: true,
      fig: barFig(k, n, { one: s1, q: true, rest: D(Sr), all: `"全部で "${D(all)}` }),
      quiz: chooseVal('全部の和は？', `$${D(all)}$`, [
        [`$${sq}$`, `のこりの $${r}$ 個も、たそう`],
        [`$${D(qadd(Sq, S1))}$`, 'のこりは、1回分にたりないよ'],
        [`$${D(qadd(Sq, Q(r)))}$`, 'たすのは、のこりの「個数」ではなくて、のこりの数の「和」だよ'],
      ]),
    });
  }
  /* たしかめは、べつの道で：1回分多くそろえてから、まだ無い分をひく */
  const none = one.slice(r);
  return b.done({
    answer: `$${D(all)}$`,
    check: r
      ? `まとまりを $${q + 1}$ 回分そろえると、和は $${D(qmul(S1, Q(q + 1)))}$。そこから、まだ出ていない $${none.map(D).join('$、$')}$ の分をひくと、$${D(qmul(S1, Q(q + 1)))}-${pMx(sumQ(none), true)}=${D(all)}$。同じ！`
      : `${thT(n)}の数は $${D(valueAt(p.xs, p.rule, n))}$ で、まとまりのさいご。だから、のこりは無く、$${s1}$ の $${q}$ 回分でよい`,
    doneGoal: 'くり返しから、和がわかった！',
  });
}
