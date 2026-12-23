/* 展開STEP（中3・式の展開と因数分解「式の展開」）の本体。
 * 核になる見方は「かけ算は、長方形の面積。分けて、たし合わせる」。
 *   core.ts    問題の形・打ったものの読みとり・タイトルと問題文
 *   flow.ts    式の展開・わり算・公式に入れる・長方形の面積   hole.ts  穴うめ
 *   hissan.ts  筆算                                         hunt.ts  係数だけを求める・合っているかをたしかめる
 *   make.ts    出題                                         points.ts まとめ
 * 1手ずつの流れは src/kit/multi.ts、面積の図は src/figure/areafig.ts（どちらも、ほかの単元でも使う共通の部品）。 */
import { UserError } from '../../core/step.ts';
import { steps } from '../../kit/build.ts';
import { lineMinWidth } from '../../kit/line.ts';
import { Multi } from '../../kit/multi.ts';
import type { FnKey, KitSolution, Theme } from '../../kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../kit/vals.ts';
import type { Scene } from '../../figure/scene.ts';
import { mWidth, mx } from '../../math/m.ts';
import { askP, readP, startP, textP, type P } from './core.ts';
import { solveEx, solveFx, solveRect } from './flow.ts';
import { solveCol } from './hissan.ts';
import { solveHole, solveHsq } from './hole.ts';
import { solveChk, solveCoef } from './hunt.ts';
import { make } from './make.ts';
import { points } from './points.ts';

const EXP: FnKey[] = ['paren', 'sq', 'pow', 'frac', 'x', 'y', 'a', 'b', 'c'];
const POLY: FnKey[] = ['sq', 'pow', 'frac', 'x', 'y', 'a', 'b'];
const NUM: FnKey[] = ['frac'];

function solveP(p: P): KitSolution {
  switch (p.k) {
    case 'ex':
      return solveEx(p);
    case 'fx':
      return solveFx(p);
    case 'rect':
      return solveRect(p);
    case 'hole':
      return solveHole(p);
    case 'hsq':
      return solveHsq(p);
    case 'chk':
      return solveChk(p);
    case 'coef':
      return solveCoef(p);
    default:
      return solveCol(p);
  }
}
/** 打ったものを読む。途中式が画面の幅に入らないほど長いものは、ここで断る */
function read(v: Vals): P {
  const p = readP(v);
  const long = p.k === 'ex' || p.k === 'fx' || p.k === 'chk' ? mWidth(mx(p.s)) > 12 || /\d{3}|\.|\[/.test(p.s) : JSON.stringify(v.f).length > 330 || v.f.some((a) => /\d{4}/.test(nodesStr(a)));
  if (long) {
    const sol = solveP(p);
    if (sol.S.length > 32) throw new UserError('手の数が多くなりすぎます。2つの式に分けて入れてください');
    /* 途中の行だけでなく、「なぜ？」の中の式も、画面に入るかを見る */
    const rows = sol.S.flatMap((s) => [...s.lines, ...(s.why?.blocks ?? []).flatMap((b) => ('lines' in b ? b.lines : []))]);
    if (rows.some((l) => lineMinWidth(l) > 23.5)) throw new UserError('途中の式が長くなりすぎて、画面に入りません。数を小さくするか、2つの式に分けてください');
  }
  return p;
}
/** 打っている間の図：問題の式を、図で見たもの（答えは出さない） */
function preview(v: Vals): Scene | null {
  const p = readP(v);
  if (p.k !== 'ex' && p.k !== 'fx') return null;
  return new Multi(steps(), p.its, { fig: true, dist: p.k === 'ex' && p.dist }).fig() ?? null;
}

export const theme: Theme<P> = {
  id: 'expand',
  kinds: [
    {
      k: 'ex',
      name: '式を展開する',
      group: '展開する',
      sub: '公式・おきかえ・式の計算',
      form: '次の式を、{a}展開する\n{0}',
      f: [{ name: '式', keys: EXP, size: 'full' }],
      o: [
        {
          name: '展開のしかた',
          items: [
            { v: 'auto', t: '公式も使って' },
            { v: 'each', t: '1つずつかけて' },
          ],
        },
      ],
      ex: [
        vals('ex', ['(x+3)(x+5)'], ['auto']),
        vals('ex', ['-3x(2x-4y+1)'], ['auto']),
        vals('ex', ['(2x-3y)^2'], ['auto']),
        vals('ex', ['(2x-1)(x+4)'], ['each']),
        vals('ex', ['(x+y+3)(x+y-2)'], ['auto']),
        vals('ex', ['2(x+1)^2-(x-3)(x+2)'], ['auto']),
        vals('ex', ['(a-2b)(a+b-3)'], ['auto']),
        vals('ex', ['(x+y-3)(x-y+3)'], ['auto']),
      ],
      note: '例：$(x+3)^2$、$2x(x-5)$、$(x-3)^2-(x+4)(x-4)$',
      preview,
    },
    {
      k: 'div',
      name: 'わり算',
      group: '展開する',
      sub: '多項式 ÷ 単項式',
      form: '({0}) ÷ {1}',
      f: [
        { name: 'わられる式', keys: POLY, size: 'l' },
        { name: 'わる式', keys: ['paren', 'frac', 'sq', 'x', 'y', 'a', 'b'], size: 'm' },
      ],
      ex: [vals('div', ['4x^2+6x', '2x']), vals('div', ['6a^2b-9ab', '(-3ab)']), vals('div', ['4x^2-6xy', '[2/3]x']), vals('div', ['6x^2y-9xy', '3xy'])],
      preview,
    },
    {
      k: 'col',
      name: '筆算',
      group: '展開する',
      sub: 'たてにそろえて書く',
      form: '({0}) × ({1})\nを、筆算で展開する',
      f: [
        { name: '上の式', keys: POLY, size: 'l' },
        { name: '下の式', keys: POLY, size: 'l' },
      ],
      ex: [vals('col', ['2x+3', 'x-4']), vals('col', ['x^2+2x-3', '3x+4']), vals('col', ['2x+3y', 'x-y']), vals('col', ['x^2+4', 'x-2'])],
    },
    {
      k: 'fab',
      name: '(x+a)(x+b)',
      group: '公式を使う',
      sub: '和と積の公式に数を入れる',
      form: '(x + {0})(x + {1})\nを展開する',
      f: [
        { name: '1つめの数', keys: NUM, ops: '-.', size: 's' },
        { name: '2つめの数', keys: NUM, ops: '-.', size: 's' },
      ],
      ex: [vals('fab', [2, 5]), vals('fab', [-3, 7]), vals('fab', [-4, -6]), vals('fab', ['[1/2]', '[3/2]'])],
      note: '$x-3$ のときは、$-3$ と入れる',
      preview: (v) => {
        const p = readP(v);
        return p.k === 'ex' ? (new Multi(steps(), p.its, { fig: true }).fig() ?? null) : null;
      },
    },
    {
      k: 'fx',
      name: '平方・和と差',
      group: '公式を使う',
      sub: '○ と △ に式を入れる',
      form: '{a} の公式で、\n○ に {0}、△ に {1} を入れて展開する',
      f: [
        { name: '○ に入れるもの', keys: ['frac', 'x', 'y', 'a', 'b'], ops: '.', size: 'm' },
        { name: '△ に入れるもの', keys: ['frac', 'x', 'y', 'a', 'b'], ops: '.', size: 'm' },
      ],
      o: [
        {
          name: '使う公式',
          items: [
            { v: 'sq', t: '(○+△)²' },
            { v: 'sqm', t: '(○−△)²' },
            { v: 'pm', t: '(○+△)(○−△)' },
          ],
        },
      ],
      ex: [vals('fx', ['x', '5'], ['sq']), vals('fx', ['2x', '3y'], ['sqm']), vals('fx', ['3a', '2b'], ['pm']), vals('fx', ['5', 'x'], ['pm'])],
      preview,
    },
    {
      k: 'rect',
      name: '長方形の面積',
      group: '考える問題',
      sub: '正方形のたて・よこを変える',
      form: '1辺が x cm の正方形の、\nたてを {0} cm {a}して、\nよこを {1} cm {b}した長方形の面積',
      f: [
        { name: 'たての変える長さ', keys: NUM, ops: '.', size: 's' },
        { name: 'よこの変える長さ', keys: NUM, ops: '.', size: 's' },
      ],
      o: [
        {
          name: 'たてを',
          items: [
            { v: 'up', t: '長く' },
            { v: 'down', t: '短く' },
          ],
        },
        {
          name: 'よこを',
          items: [
            { v: 'up', t: '長く' },
            { v: 'down', t: '短く' },
          ],
        },
      ],
      ex: [vals('rect', [3, 2], ['up', 'down']), vals('rect', [4, 1], ['up', 'up']), vals('rect', [5, 5], ['up', 'down']), vals('rect', [2, 6], ['down', 'down'])],
    },
    {
      k: 'hole',
      name: '穴うめ',
      group: '考える問題',
      sub: '□ と、残りの数を求める',
      form: '(x + {0})(x + □) = x² + △x + ○\nで、{a} が {1} のとき',
      f: [
        { name: '1つめの数', keys: NUM, ops: '-', size: 's' },
        { name: '分かっている数', keys: NUM, ops: '-', size: 's' },
      ],
      o: [
        {
          name: '分かっている所',
          items: [
            { v: 'prod', t: '○' },
            { v: 'sum', t: '△' },
          ],
        },
      ],
      ex: [vals('hole', [3, 12], ['prod']), vals('hole', [2, 7], ['sum']), vals('hole', [-4, -20], ['prod']), vals('hole', [5, -1], ['sum'])],
      note: '$x-4$ や $-20$ のように、引かれている所は、負の数で入れる',
    },
    {
      k: 'hsq',
      name: '穴うめ（2乗）',
      group: '考える問題',
      sub: '2乗の形で、残りを求める',
      form: '{a} で、\n{b} が {0} のとき',
      f: [{ name: '分かっている数', keys: NUM, ops: '', size: 's' }],
      o: [
        {
          name: '式の形',
          items: [
            { v: 'sum', t: '(x+□)²=x²+△x+○' },
            { v: 'diff', t: '(x−□)²=x²−△x+○' },
          ],
        },
        {
          name: '分かっている所',
          items: [
            { v: 'last', t: '○' },
            { v: 'mid', t: '△' },
          ],
        },
      ],
      ex: [vals('hsq', [49], ['sum', 'last']), vals('hsq', [10], ['sum', 'mid']), vals('hsq', [36], ['diff', 'last']), vals('hsq', [5], ['diff', 'mid'])],
    },
    {
      k: 'chk',
      name: 'まちがいさがし',
      group: '考える問題',
      sub: '展開が合っているか調べる',
      form: '{0} を展開したら、\n{1} になった。合っている？',
      f: [
        { name: 'もとの式', keys: EXP, size: 'l' },
        { name: '展開した式', keys: POLY, size: 'l' },
      ],
      ex: [vals('chk', ['(x+3)^2', 'x^2+9']), vals('chk', ['(x-4)(x-6)', 'x^2-10x-24']), vals('chk', ['(x-3)^2-(x+4)(x-4)', '-6x-7']), vals('chk', ['(3x-2)^2', '9x^2-12x+4'])],
    },
    {
      k: 'coef',
      name: '係数だけを求める',
      group: '考える問題',
      sub: '決まった項の係数',
      form: '({0})({1})\nを展開したときの、{2} の係数',
      f: [
        { name: '1つめの式', keys: POLY, size: 'l' },
        { name: '2つめの式', keys: POLY, size: 'l' },
        { name: '係数を求める項', keys: ['sq', 'pow', 'x', 'y', 'a', 'b'], ops: '', size: 's' },
      ],
      ex: [vals('coef', ['x^2+2x-3', '3x^2-x+4', 'x^2']), vals('coef', ['2x-5', 'x^2+4x-1', 'x']), vals('coef', ['x+2y-1', '3x-y+4', 'xy'])],
      note: '求める項は、$x^2$ や $xy$ のように、数をつけずに入れる',
    },
  ],
  make,
  read,
  text: textP,
  ask: askP,
  start: startP,
  solve: solveP,
  points,
};
