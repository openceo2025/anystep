/* 解を使った式の値（sub）。「x²−5x+2＝0 の解の1つを a とするとき、2a²−10a+7 の値」。
 * 核になる見方は「解は、入れると等号が成り立つ数。だから、a の値を求めなくても、a²−5a の値は分かる」。 */
import { Q, qadd, qdiv, qeq, qint, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq } from '../../kit/line.ts';
import { Quad } from '../../kit/quad.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { plain } from '../../math/m.ts';
import { nMx, pMx, sMx } from '../../math/num.ts';
import { coefOf, padd, pMxs, psub, pv, toPoly, type Poly } from '../../math/poly.ts';
import { eqL, type P, type Side } from './core.ts';

type Sub = Extract<P, { k: 'sub' }>;

/** 式が k(Aa²＋Ba)＋m の形に書けるかを見る。書けないときは、わけを言って断る */
export function planSub(L: Side, R: Side, V: Side): { A: Rat; B: Rat; C: Rat; k: Rat; m: Rat } {
  if (/\(/.test(L.s + R.s)) throw new UserError('方程式は、かっこをはずして整理した形で入れてください（例：x²-5x+2＝0）');
  const D = psub(toPoly(L.e), toPoly(R.e));
  const [A, B, C] = [coefOf(D, 'x', 2), coefOf(D, 'x', 1), coefOf(D, 'x', 0)];
  if (!A.n) throw new UserError('x² のある方程式を入れてください（例：x²-5x+2＝0）');
  const kind = new Quad(L.e, R.e).roots.kind;
  if (kind !== 'two' && kind !== 'one') throw new UserError('この方程式には解がありません。解のある式にしてください');
  const E = toPoly(V.e);
  const [e2, e1, m] = [coefOf(E, 'a', 2), coefOf(E, 'a', 1), coefOf(E, 'a', 0)];
  if (!e2.n) throw new UserError('値を求める式には、a² の項を入れてください（例：a²-5a+1）');
  const k = qdiv(e2, A);
  if (!qeq(e1, qmul(k, B))) throw new UserError(`この式は、方程式から値が分かる形になっていません。a² と a の係数を、方程式の x² と x の係数と同じ割合にしてください（この方程式なら、${plain(pMxs(headOf(A, B)))} など）`);
  return { A, B, C, k, m };
}
/** Aa²＋Ba */
const headOf = (A: Rat, B: Rat): Poly => padd(pv('a', 2, A), pv('a', 1, B));

export function solveSub(p: Sub): KitSolution {
  const { A, B, C, k, m } = planSub(p.L, p.R, p.V);
  const b = steps();
  const PL = toPoly(p.L.e),
    PR = toPoly(p.R.e);
  /* 方程式にはかっこが無い（planSub で断っている）ので、x を a に書きかえるだけでよい */
  const la = p.L.s.replace(/x/g, 'a'),
    ra = p.R.s.replace(/x/g, 'a');
  const head = pMxs(headOf(A, B)),
    val = qneg(C),
    vs = nMx(val);
  const one = qeq(k, Q(1)),
    res = qadd(qmul(k, val), m);
  /* 文字の項が左、数が右にそろっていれば、移項はいらない */
  const ready = !coefOf(PL, 'x', 0).n && !coefOf(PR, 'x', 1).n && !coefOf(PR, 'x', 2).n;

  b.start([eqL(p.L, p.R), ctr(p.V.s)], {
    label: '問題の式',
    goal: 'a を求めないで、式の値を求める',
    desc: '上が方程式。その解の1つが $a$。下の式の値を求める',
  });
  b.add(eq(la, ra), {
    label: '解を代入する',
    goal: 'a が解だということを、式にする',
    desc: '$a$ は解だから、$x$ に $a$ を入れると、等号が成り立つ',
    fresh: true,
    quiz: choose('「$a$ は解の1つ」から、何がいえる？', `$${la}=${ra}$`, [
      ['$a=0$', '解とは、$x$ に入れると等号が成り立つ数のこと。$0$ とはかぎらないよ'],
      [`$${la}=a$`, '右辺は、方程式のとおりに書こう'],
      ['まだ何もいえない', '解の意味を思い出そう。$x$ に入れると、どうなる数だった？'],
    ]),
    why: why('なぜ、a を入れていいの？', '解とは、**$x$ に入れると等号が成り立つ数**。文字 $a$ で書いてあっても、同じことがいえる。', [
      { lines: [ctr('x^2-5x+6=0'), ctr('2^2-5×2+6=0'), ctr('3^2-5×3+6=0')], note: '$2$ と $3$ が解の方程式で、たしかめた。どちらを入れても、$0$ になる' },
      { text: `だから、この問題の $${la}=${ra}$ も、かならず正しい式だよ。` },
    ]),
  });
  if (!ready)
    b.add(eq(head, vs), {
      label: '移項する',
      goal: '文字の項を左、数を右に分ける',
      desc: `$${head}$ のかたまりの値が、$${vs}$ だと分かる`,
      fresh: true,
      quiz: choose(`$${head}$ の値は？`, `$${vs}$`, [
        !qeq(val, C) && [`$${nMx(C)}$`, '移項すると、符号はどうなる？'],
        ['$a$ が分からないので、求められない', '$a$ の値は分からなくても、数を右辺に移すと…'],
        val.n !== 0 && ['$0$', '$0$ になるのは、数の項もふくめた左辺の全部だよ'],
      ]),
      why: why('a が分からないのに、値が分かるの？', '1つ1つの数は分からなくても、**合わせた値だけ**が分かることがある。', [
        { lines: [ctr('x^2-5x+6=0'), ctr('x^2-5x=-6')], note: '$2$ と $3$ が解の方程式の場合' },
        { lines: [ctr('2^2-5×2=4-10=-6'), ctr('3^2-5×3=9-15=-6')], note: 'どちらの解を入れても、同じ $-6$ になった' },
      ]),
    });
  const E = toPoly(p.V.e);
  const flat = pMxs(E);
  const paren = /\(/.test(p.V.s);
  /* 項の数が変わる式（a²+a²−10a など）も、先にまとめてから見せる */
  const tidy = paren || p.V.s.split(/[+-]/).filter(Boolean).length !== E.length;
  if (tidy)
    b.add([calc0(p.V.s), calc(flat)], {
      label: paren ? '式を展開する' : '同類項をまとめる',
      goal: paren ? '値を求める式の、かっこをはずす' : '値を求める式を、短くする',
      desc: `${paren ? '展開して' : ''}まとめると、$${flat}$`,
      fresh: true,
    });
  const kMx = k.n === k.d ? '' : k.n === -k.d ? '-' : nMx(k);
  /* 1つの項だけ（a²）のときは、かっこをつけない */
  const hp = B.n || !one ? `(${head})` : head;
  const kh = one ? hp : `${kMx}${hp}`;
  const tail = m.n ? sMx(m) : '';
  /* a²＝5 のように、1つの項の値が分かったときは、もう式の中に a² が見えているので、かたまりを作る手はいらない */
  if (!(one && !m.n) && (B.n || A.n !== A.d))
    b.add([...(one ? [] : [calc0(flat)]), (one ? calc0 : calc)(`${kMx}#c{${hp}}${tail}`)], {
      label: '同じ形を見つける',
      goal: '値の分かっているかたまりを、式の中に作る',
      desc: one ? `$${flat}$ の中に、値の分かっている $#c{${head}}$ がある` : `文字の項を $${kMx === '-' ? '-1' : kMx}$ でくくると、$#c{${head}}$ が出てくる`,
      fresh: true,
      quiz: chooseVal(`$${flat}$ を、$${head}$ を使って書くと？`, `$${kh}${tail}$`, [
        !one && [`$(${head})${tail}$`, '文字の項を、何でくくったかな'],
        !one && m.n !== 0 && qint(qdiv(m, k)) && [`$${kMx}(${head}${sMx(m)})$`, '数の項まで、かっこに入っていないかな。展開してたしかめよう'],
        !one && [`$${nMx(qneg(k)) === '1' ? '' : nMx(qneg(k)) === '-1' ? '-' : nMx(qneg(k))}(${head})${tail}$`, '展開して、もとの式にもどるか、たしかめよう'],
        one && m.n !== 0 && [`$(${head})${sMx(qneg(m))}$`, '数の項の符号を、たしかめよう'],
        one && [`$2(${head})${tail}$`, '展開して、もとの式にもどるか、たしかめよう'],
      ]),
      why: why('なぜ、かたまりを作るの？', `値が分かっているのは、$${head}$ という**かたまり**だけ。$a$ や $a^2$ の値は、1つずつでは分からない。`, [
        { lines: [ctr(`${head}=${vs}`), ctr(`${kh}${tail}`)], note: `かたまりの所を、$${vs}$ と入れかえられる形になった` },
      ]),
    });
  /* 求める式が、かたまりそのもののときは、もう値が出ている。同じことを2回聞かない */
  if (one && !m.n) {
    if (tidy) b.add(calc(nMx(res)), { label: '値を入れる', goal: '分かっている値を入れる', desc: `$${head}=${vs}$ だから、式の値も $${vs}$` });
    return finish();
  }
  const put = `${one ? vs : kMx === '-' ? `-${pMx(val)}` : `${kMx}×${pMx(val)}`}${tail}`;
  b.group({
    label: '値を入れる',
    goal: 'かたまりの所に、分かっている値を入れる',
    desc: `$${head}=${vs}$ を入れると、$${nMx(res)}$`,
    quiz: chooseVal('式の値は、いくつ？', `$${nMx(res)}$`, [
      [`$${nMx(qadd(qmul(k, C), m))}$`, `$${head}$ の値は、$${vs}$ だったね。符号を見なおそう`],
      [`$${nMx(qadd(val, m))}$`, 'かたまりの前の数を、かけたかな'],
      [`$${nMx(qmul(k, val))}$`, 'うしろの数の項を、わすれていないかな'],
      [`$${nMx(m)}$`, `$0$ になるのは、方程式の左辺の全部。$${head}$ の値は、いくつだった？`],
      [`$${nMx(qadd(res, Q(1)))}$`, 'もう一度、ていねいに計算しよう'],
    ]),
  });
  /* −5 → −5 のように、入れただけで終わるときは、同じ行を2回出さない */
  if (put !== nMx(res)) b.step(calc0(put), { label: '値を入れる', desc: `$#c{${head}}$ の所に、$${vs}$ が入る`, fresh: true });
  b.step(calc(nMx(res)), { label: put === nMx(res) ? '値を入れる' : '計算する', desc: `式の値は $${nMx(res)}$` });
  return finish();

  /* たしかめは、本当に方程式を解いてから入れる。√ の解は、およその数で見る */
  function finish(): KitSolution {
  const q = new Quad(p.L.e, p.R.e).roots;
  const x0 = q.nums[q.nums.length - 1];
  const f = (x: number): number => (E.reduce((s, t) => s + (t.c.n / t.c.d) * x ** (t.m.a ?? 0), 0));
  const near = (x: number): string => `${Math.round(x * 100) / 100}`;
  const x1 = Math.round(x0 * 1000) / 1000;
  const check =
    q.n === 1
      ? `方程式を解くと、${q.xs.map((x) => `$x=${x}$`).join('、')}。${q.xs.length > 1 ? 'どちらを' : 'これを'} $a$ に入れても、式の値は $${nMx(res)}$ になる。`
      : `方程式を本当に解くと、解の1つは $x=${q.xs[q.xs.length - 1]}$ で、およそ $${x1}$。これを $a$ に入れて計算すると、およそ $${near(f(x1))}$ で、合っている。`;
  return b.done({ answer: `$${nMx(res)}$`, check, doneGoal: 'a を求めずに、値が分かった！' });
  }
}
