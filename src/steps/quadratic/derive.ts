/* 解の公式を導く（der）。上に文字の式、下に数の式をならべて、同じ手を1つずつ進める。
 * 文字だけだとむずかしく見えるけれど、「数でやることと、まったく同じ」と分かるようにするため。 */
import { Q, qdiv, qmul, qneg, type Rat } from '../../core/rational.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { eq, type Line } from '../../kit/line.ts';
import { abcFig, bMx, FORMULA, oneMx, pmMx, quadOf, solFig, squareUpFig, whySquareUp } from '../../kit/quad.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { coefMx, nMx, sMx } from '../../math/num.ts';
import type { P } from './core.ts';

const HB = '[b/2a]',
  RD = '√{b^2-4ac}';

export function solveDer(p: Extract<P, { k: 'der' }>): KitSolution {
  const b = steps();
  const { a, b: b1, c } = p;
  const r = quadOf(a, b1, c);
  const B = Q(b1, a),
    C = Q(c, a),
    h = qdiv(B, Q(2)),
    h2 = qmul(h, h),
    K = Q(b1 * b1 - 4 * a * c, 4 * a * a);
  const tail = (x: Rat): string => (x.n ? sMx(x) : '');
  const xs = r.xs.map((x) => `$x=${x}$`).join('、');
  /* 上が文字、下が数 */
  const two = (l: string, r1: string, nl: string, nr: string): Line[] => [eq(l, r1), eq(nl, nr)];
  const Lb = 'x^2+[b/a]x',
    Nb = `x^2${coefMx(B, 'x', false)}`,
    Ls = `(x+${HB})^2`,
    Ns = `(x${sMx(h)})^2`,
    root = oneMx(Q(0), r.c, r.n, 1);
  b.start(two('ax^2+bx+c', '0', `${coefMx(a, 'x^2')}${coefMx(b1, 'x', false)}${c ? sMx(c) : ''}`, '0'), {
    label: '2つの式をならべる',
    goal: '数の式と同じ手順で、文字の式を x＝ の形にする',
    desc: `上が文字の式、下が数の式。$a=${nMx(a)}$、$b=${nMx(b1)}$、$c=${nMx(c)}$ のとき`,
    fig: abcFig(a, b1, c, 1),
    why: why('なぜ、文字のまま解くの？', '一度だけ文字で解いておけば、あとは $a$、$b$、$c$ に**数を入れるだけ**で、どの式の解も出せる。', [{ fig: abcFig(a, b1, c, 1), note: 'この3つの数が決まれば、解も決まる' }]),
  });
  b.add(two(`${Lb}+[c/a]`, '0', `${Nb}${tail(C)}`, '0'), {
    label: '両辺を a でわる',
    goal: '2乗の項の係数を 1 にする',
    desc: a === 1 ? '下の式は $a=1$ なので、見た目は変わらない' : `上は $a$ で、下は $${a}$ でわる。右辺は 0 のまま`,
    fresh: true,
    why: why('なぜ、先に a でわるの？', '$(x+m)^2$ を展開すると、はじめの項は $x^2$。この形にしたいので、$x^2$ の係数を 1 にそろえる。', [{ lines: [eq('(x+m)^2', 'x^2+2mx+m^2')] }], '$a$ は 0 ではないので、わることができる。$a=0$ なら、二次方程式ではないね。'),
    quiz: choose('はじめに、何をする？', '両辺を $a$ でわる', [['両辺に $a$ をかける', '$x^2$ の係数を 1 にしたいよ'], ['両辺を $x$ でわる', '$x$ は 0 かもしれないので、わることはできないよ']]),
  });
  b.add(two(Lb, '-[c/a]', Nb, C.n ? nMx(qneg(C)) : '0'), {
    label: '数の項を右辺へ移す',
    goal: '左辺を、x のある項だけにする',
    desc: '＝ をこえると、符号が変わる',
    fresh: true,
    ...squareUpFig(B, 0),
    why: why('なぜ、数の項をどかすの？', '左辺に**ちょうどよい数**をたして、（　）の2乗に作りなおすため。', [{ fig: squareUpFig(B, 0).fig, note: 'のこった左辺は、正方形と長方形。これを正方形に作りかえる' }]),
    quiz: choose('上の式は、どうなる？', `$${Lb}=-[c/a]$`, [[`$${Lb}=[c/a]$`, '＝ をこえた項は、符号が変わるよ']]),
  });
  b.group({
    label: '半分の2乗をたす',
    goal: '左辺が、ちょうど正方形になるようにする',
    desc: `$x$ の係数 $[b/a]$ の半分は $${HB}$。その2乗を、両辺にたす`,
    quiz: choose('両辺に、何をたす？', `$(${HB})^2$`, [
      ['$([b/a])^2$', '$x$ の係数を、先に半分にするよ'],
      [`$${HB}$`, '半分にしたあと、2乗するよ'],
      ['$[c/a]$', 'それでは、もとの式にもどってしまうよ'],
    ]),
  });
  b.step([], { label: '半分ずつに分ける', desc: `下の式の図。$${nMx(B)}$ の半分は $${nMx(h)}$`, ...squareUpFig(B, 1) });
  b.step(two(`${Lb}#b{+(${HB})^2}`, `-[c/a]#b{+(${HB})^2}`, `${Nb}#b{+${bMx(h)}^2}`, `${C.n ? nMx(qneg(C)) : '0'}#b{+${bMx(h)}^2}`), {
    label: '両辺にたす',
    desc: `上は $(${HB})^2$、下は $${bMx(h)}^2=${nMx(h2)}$ をたす`,
    ...squareUpFig(B, 2),
    why: whySquareUp(B),
  });
  b.group({
    label: '平方の形にする',
    goal: '（　）の2乗＝数 の形にする',
    desc: '左辺は（　）の2乗、右辺は1つの分数になる',
    quiz: choose('上の右辺を、1つの分数にすると？', '$[b^2-4ac/4a^2]$', [
      ['$[b^2-c/4a^2]$', '$[c/a]$ の分母を $4a^2$ にそろえるには、分子にも同じ数をかけるよ'],
      ['$[b^2+4ac/4a^2]$', '$[c/a]$ の前の符号を、見なおそう'],
      ['$[b^2-4ac/2a]$', '$2a$ を2乗すると、どうなるかな？'],
    ]),
  });
  b.step(two(Ls, `-[c/a]+[b^2/4a^2]`, Ns, `${C.n ? nMx(qneg(C)) : '0'}+${nMx(h2)}`), {
    label: '左辺を2乗の形に',
    desc: `右辺の $(${HB})^2$ は、計算して $[b^2/4a^2]$`,
    fresh: true,
  });
  b.step(two(Ls, '[b^2-4ac/4a^2]', Ns, nMx(K)), {
    label: '右辺を通分する',
    desc: '$[c/a]$ の分母と分子に $4a$ をかけると、$[4ac/4a^2]$',
    why: why('4ac は、どこから出てくるの？', '右辺の2つの分数を、同じ分母 $4a^2$ にそろえるから。', [{ lines: [eq('[c/a]', '[c×4a/a×4a]'), eq('', '[4ac/4a^2]')], note: '分母と分子に、同じ $4a$ をかけた' }, { lines: [eq('-[4ac/4a^2]+[b^2/4a^2]', '[b^2-4ac/4a^2]')], note: 'この $b^2-4ac$ が、公式の √の中になる' }]),
  });
  b.add(two(`x+${HB}`, `±[${RD}/2a]`, `x${sMx(h)}`, `±${root}`), {
    label: '2乗をはずす',
    goal: '平方根の考えで、2乗をなくす',
    desc: `分母は $√{4a^2}=2a$。下は $${nMx(K)}$ の平方根`,
    fresh: true,
    why: why('分母は、なぜ 2a になるの？', '$2a$ を2乗すると $4a^2$ になるから。$a$ が負の数でも、前に ± があるので、2つの値は同じになる。', [{ lines: [eq('(2a)^2', '4a^2')] }], '分子の $b^2-4ac$ は、まとめて √の中へ。1つずつ √をはずすことはできない。'),
    quiz: choose('2乗をはずすと、どうなる？', `$x+${HB}=±[${RD}/2a]$`, [
      [`$x+${HB}=[${RD}/2a]$`, '2乗して同じになる数は、正と負の2つあるよ'],
      [`$x+${HB}=±[b^2-4ac/2a]$`, '分子にも、√をつけるよ'],
    ]),
  });
  b.group({
    label: 'x＝ の形にする',
    goal: '左辺を x だけにして、公式を完成させる',
    desc: `$${HB}$ を右辺へ移して、1つの分数にまとめる`,
    quiz: choose('公式は、どれ？', `$x=[-b±${RD}/2a]$`, [
      [`$x=[b±${RD}/2a]$`, `$${HB}$ を移項したら、符号が変わるよ`],
      [`$x=-b±[${RD}/2a]$`, '$b$ のほうにも、分母 $2a$ があるよ'],
      [`$x=[-b±${RD}/4a^2]$`, '√をはずしたあとの分母を、見なおそう'],
    ]),
  });
  b.step(two('x', `-${HB}±[${RD}/2a]`, 'x', `${nMx(qneg(h))}±${root}`), { label: '移項する', desc: '左辺の数を右辺へ。± はそのまま', fresh: true });
  b.step(r.n === 1 ? [eq('x', FORMULA), ...r.xs.map((x) => eq('x', x))] : two('x', FORMULA, 'x', pmMx(r.p, r.c, r.n)), {
    label: '1つの分数にまとめる',
    desc: r.n === 1 ? '上は**解の公式**。下は √が無いので、2つの数に分けて計算する' : '分母が同じなので、1つにまとめられる。上が**解の公式**',
    fig: solFig(r, { arrows: true }),
    why: why('公式ができると、何がいいの？', '平方の形に直す手順を、毎回くり返さなくてよくなる。', [{ fig: abcFig(a, b1, c, 2), note: '読みとった数から、この3つを計算して、公式に入れるだけ' }], '分数の線は、いちばん左の $-b$ の下までのびているよ。'),
  });
  const D = b1 * b1 - 4 * a * c;
  return b.done({
    answer: `解の公式 $x=[-b±${RD}/2a]$、数の式の解は ${r.n === 1 ? xs : `$x=${pmMx(r.p, r.c, r.n)}$`}`,
    check: `できた公式に $a=${nMx(a)}$、$b=${nMx(b1)}$、$c=${nMx(c)}$ を入れると、$x=[${nMx(-b1)}±√{${D}}/${2 * a}]$。整理すると、数の式の解と同じになる！`,
    doneGoal: '解の公式ができた！',
  });
}
