/* 因数分解STEP（中3・式の展開と因数分解「因数分解」）の本体。
 * 核になる見方は「展開の逆。ばらばらのタイルを、1つの長方形にならべかえる」。
 *   core.ts   問題の形・打ったものの読みとり・タイトルと問題文
 *   flow.ts   因数分解する・2つの数をさがす・タイル      hole.ts   穴うめ（和と積・2乗の形）
 *   think.ts  □ をぜんぶさがす・まちがいさがし          figs.ts   この単元だけの図
 *   make.ts   出題                                       points.ts まとめ
 * 1手ずつの流れと、和と積の表・タイルの図は src/kit/factors.ts（ほかの単元でも使う共通の部品）。 */
import { UserError } from '../../core/step.ts';
import { steps } from '../../kit/build.ts';
import { abFig, Factor, tileScene } from '../../kit/factors.ts';
import { lineMinWidth } from '../../kit/line.ts';
import type { FnKey, KitSolution, Theme } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import type { Scene } from '../../figure/scene.ts';
import { nMx } from '../../math/num.ts';
import { askP, readP, startP, textP, type P } from './core.ts';
import { solveFac, solvePq, solveTile } from './flow.ts';
import { solveHole, solveHsq } from './hole.ts';
import { holeFig, sqHoleFig } from './figs.ts';
import { make } from './make.ts';
import { points } from './points.ts';
import { solveChk, solveCnt } from './think.ts';

const EXP: FnKey[] = ['paren', 'sq', 'pow', 'frac', 'x', 'y', 'a', 'b', 'm'];

function solveP(p: P): KitSolution {
  switch (p.k) {
    case 'fac':
      return solveFac(p);
    case 'pq':
      return solvePq(p);
    case 'tile':
      return solveTile(p);
    case 'hole':
      return solveHole(p);
    case 'hsq':
      return solveHsq(p);
    case 'cnt':
      return solveCnt(p);
    case 'chk':
      return solveChk(p);
  }
}
/** 打ったものを読む。式を打つ型は、解いてみて、画面に入らないほど長くなるものを、ここで断る */
function read(v: Vals): P {
  const p = readP(v);
  if (p.k === 'fac' || p.k === 'chk') {
    const sol = solveP(p);
    if (sol.S.length > 32) throw new UserError('手の数が多くなりすぎます。もう少し短い式にしてください');
    if (sol.S.some((s) => s.lines.some((l) => lineMinWidth(l) > 23.5))) throw new UserError('途中の式が長くなりすぎて、画面に入りません。数を小さくするか、短い式にしてください');
  }
  return p;
}
/** 打っている間の図：問題の式を、図で見たもの（答えは出さない） */
function preview(v: Vals): Scene | null {
  const p = readP(v);
  switch (p.k) {
    case 'fac':
      return new Factor(steps(), p.its, { fig: true }).fig() ?? null;
    case 'pq':
      return abFig({ b: p.b, c: p.c }, { noFoot: true });
    case 'tile':
      return tileScene(p.b, p.c, 1, 1, 'loose');
    case 'hole':
      return holeFig(p.given === 'prod' ? { mid: '□', last: nMx(p.m), a: nMx(p.a), d: '△' } : { mid: nMx(p.s), last: '□', a: nMx(p.a), d: '△' });
    case 'hsq':
      return sqHoleFig({ t: [`${p.r === 1 ? '' : p.r * p.r}x^2`, p.given === 'mid' ? `${p.v > 0 ? '+' : ''}${p.v === 1 ? '' : p.v === -1 ? '-' : p.v}x` : '±□x', p.given === 'mid' ? '+□' : `+${p.v}`], X: '○', Y: '△' });
    default:
      return null;
  }
}

export const theme: Theme<P> = {
  id: 'factor',
  kinds: [
    {
      k: 'fac',
      name: '式を因数分解する',
      group: '因数分解する',
      sub: '共通因数・公式・おきかえ',
      form: '次の式を、因数分解する\n{0}',
      f: [{ name: '式', keys: EXP, ops: '+-', size: 'full' }],
      ex: [
        vals('fac', ['x^2+7x+10']),
        vals('fac', ['6x^2y-9xy^2']),
        vals('fac', ['4x^2-12x+9']),
        vals('fac', ['2x^2-8']),
        vals('fac', ['x^2+5xy+6y^2']),
        vals('fac', ['(x+y)^2-3(x+y)-10']),
        vals('fac', ['(x-3)(x+4)-8']),
        vals('fac', ['xy-x-y+1']),
        vals('fac', ['x^2-y^2+2y-1']),
        vals('fac', ['x^2+9']),
      ],
      note: '例：$ax^2-9a$、$9x^2-25y^2$、$x^2+2x+1-y^2$',
      preview,
    },
    {
      k: 'fx',
      name: 'x²+○x+△',
      group: '因数分解する',
      sub: '数だけを入れる（和と積）',
      form: 'x² + {0} x + {1}\nを因数分解する',
      f: [
        { name: 'x の係数', ops: '-', size: 's' },
        { name: '数の項', ops: '-', size: 's' },
      ],
      ex: [vals('fx', [8, 15]), vals('fx', [-5, 6]), vals('fx', [2, -15]), vals('fx', [-1, -12]), vals('fx', [3, 4])],
      note: '$x^2-5x+6$ のときは、$-5$ と $6$ を入れる',
      preview,
    },
    {
      k: 'pq',
      name: '2つの数さがし',
      group: '公式の練習',
      sub: 'かけて○、たして△',
      form: 'かけて {0}、\nたして {1} になる2つの整数',
      f: [
        { name: 'かけた数', ops: '-', size: 's' },
        { name: 'たした数', ops: '-', size: 's' },
      ],
      ex: [vals('pq', [12, 7]), vals('pq', [18, -9]), vals('pq', [-20, 1]), vals('pq', [-24, -5]), vals('pq', [12, 9])],
      preview,
    },
    {
      k: 'tile',
      name: 'タイルで長方形',
      group: '公式の練習',
      sub: '面積の図で考える',
      form: '面積 x² のタイル1まい、\n面積 x のタイル {0} まい、\n面積 1 のタイル {1} まい\nで長方形を作る',
      f: [
        { name: 'x のタイルのまい数', ops: '', size: 's' },
        { name: '1 のタイルのまい数', ops: '', size: 's' },
      ],
      ex: [vals('tile', [5, 6]), vals('tile', [6, 9]), vals('tile', [8, 12]), vals('tile', [4, 5])],
      preview,
    },
    {
      k: 'hole',
      name: '穴うめ（和と積）',
      group: '考える問題',
      sub: '□ と △ の数を求める',
      form: 'x² + ○x + ● = (x + {0})(x + △)\nで、{a} が {1} のとき',
      f: [
        { name: 'かっこの中の数', keys: ['frac'], ops: '-', size: 's' },
        { name: '分かっている数', keys: ['frac'], ops: '-', size: 's' },
      ],
      o: [
        {
          name: '分かっている所',
          items: [
            { v: 'prod', t: '●（数の項）' },
            { v: 'sum', t: '○（x の係数）' },
          ],
        },
      ],
      ex: [vals('hole', [3, 12], ['prod']), vals('hole', [-2, 10], ['prod']), vals('hole', [4, -3], ['sum']), vals('hole', [-6, -30], ['prod'])],
      note: '$x-2$ や $-30$ のように、引かれている所は、負の数で入れる',
      preview,
    },
    {
      k: 'hsq',
      name: '穴うめ（2乗）',
      group: '考える問題',
      sub: '2乗の形になる □',
      form: 'x² の係数が {0}、{a} が {1} の式が\n2乗の形になるときの、残りの数',
      f: [
        { name: 'x² の係数', ops: '', size: 's' },
        { name: '分かっている数', ops: '-', size: 's' },
      ],
      o: [
        {
          name: '分かっている所',
          items: [
            { v: 'mid', t: 'x の係数' },
            { v: 'last', t: '数の項' },
          ],
        },
      ],
      ex: [vals('hsq', [1, 10], ['mid']), vals('hsq', [1, 36], ['last']), vals('hsq', [4, -12], ['mid']), vals('hsq', [9, 16], ['last']), vals('hsq', [1, 5], ['mid'])],
      note: '$x^2+10x+□$ なら、$1$ と $10$ を入れる',
      preview,
    },
    {
      k: 'cnt',
      name: '□ をぜんぶ',
      group: '考える問題',
      sub: '因数分解できる整数 □',
      form: 'x² + □x + {0}\nが因数分解できる整数 □ をすべて',
      f: [{ name: '数の項', ops: '-', size: 's' }],
      ex: [vals('cnt', [12]), vals('cnt', [-6]), vals('cnt', [16]), vals('cnt', [-9])],
    },
    {
      k: 'chk',
      name: 'まちがいさがし',
      group: '考える問題',
      sub: '答えが合っているか調べる',
      form: '{0} を因数分解したら、\n{1} になった。合っている？',
      f: [
        { name: 'もとの式', keys: EXP, ops: '+-', size: 'l' },
        { name: '出した答え', keys: EXP, ops: '+-', size: 'l' },
      ],
      ex: [vals('chk', ['x^2-4', '(x-2)^2']), vals('chk', ['2x^2-18', '2(x^2-9)']), vals('chk', ['2x^2-8x-10', '(x-5)(x+1)']), vals('chk', ['x^2-2x-15', '(x+3)(x-5)']), vals('chk', ['x^2+7x+10', 'x(x+7)+10'])],
      note: '自分の答えを入れて、たしかめてみよう',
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
