/* 二次方程式STEP（中3・二次方程式）の本体。
 * 核になる見方は「式の形を見て、3つの解き方（平方根の考え・因数分解・解の公式）からえらぶ。どの道でも、同じ解に着く」。
 *   core.ts    問題の形・打ったものの読みとり・タイトルと問題文
 *   basic.ts   方程式を解く・平方の形の空らん・代入して解をえらぶ・二次方程式をえらぶ・数の問題
 *   derive.ts  解の公式を、数の式とならべて導く
 *   coef.ts    係数を求める（2つの解から・1つの解から・ほかの方程式の解から）
 *   subval.ts  解の1つを a とする式の値
 *   make.ts    出題     points.ts  まとめ
 * 方程式を解く手と、その図・なぜ？ は、共通の部品 src/kit/quad.ts。 */
import { UserError } from '../../core/step.ts';
import { lineMinWidth } from '../../kit/line.ts';
import { mapFig, squareUpFig } from '../../kit/quad.ts';
import type { FnKey, KitSolution, Theme } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { solveChk, solveEq, solveIs, solveNum, solveSq } from './basic.ts';
import { solveAb, solveOne, solveTwo } from './coef.ts';
import { askP, readP, startP, textP, type P } from './core.ts';
import { solveDer } from './derive.ts';
import { make } from './make.ts';
import { points } from './points.ts';
import { solveSub } from './subval.ts';

const EQ: FnKey[] = ['x', 'sq', 'paren', 'frac'];
/** a だけの式 */
const VA: FnKey[] = ['a', 'sq', 'paren', 'frac'];
const EQA: FnKey[] = ['x', 'a', 'sq', 'paren', 'frac'];

function solveP(p: P): KitSolution {
  switch (p.k) {
    case 'eq':
      return solveEq(p);
    case 'sq':
      return solveSq(p);
    case 'chk':
      return solveChk(p);
    case 'is':
      return solveIs(p);
    case 'num':
      return solveNum(p);
    case 'der':
      return solveDer(p);
    case 'ab':
      return solveAb(p);
    case 'one':
      return solveOne(p);
    case 'sub':
      return solveSub(p);
    default:
      return solveTwo(p);
  }
}
/** 打ったものを読む。途中の式が画面に入らないほど長くなるものは、ここで断る */
function read(v: Vals): P {
  const p = readP(v);
  const sol = solveP(p);
  if (sol.S.length > 32) throw new UserError('手の数が多くなりすぎます。先に少し整理した式を入れてください');
  if (sol.S.some((s) => s.lines.some((l) => l.kind !== 'text' && lineMinWidth(l) > 23.5)) || askP(p).lines?.some((l) => l.kind !== 'text' && lineMinWidth(l) > 23.5)) throw new UserError('途中の式が長くなりすぎて、画面に入りません。数を小さくするか、項を少なくしてください');
  return p;
}

export const theme: Theme<P> = {
  id: 'quadratic',
  kinds: [
    {
      k: 'eq',
      name: '方程式を解く',
      group: '解く',
      sub: 'どんな形でも。解き方もえらべる',
      form: '{0} ＝ {1}\nを、{a}で解く',
      f: [
        { name: '左辺', keys: EQ, size: 'l' },
        { name: '右辺', keys: EQ, size: 'l' },
      ],
      o: [
        {
          name: '解き方',
          items: [
            { v: 'auto', t: 'おまかせ' },
            { v: 'root', t: '平方根の考え' },
            { v: 'factor', t: '因数分解' },
            { v: 'formula', t: '解の公式' },
            { v: 'square', t: '平方の形' },
          ],
        },
      ],
      ex: [
        vals('eq', ['x^2-7x+12', '0'], ['auto']),
        vals('eq', ['(x+2)^2', '7'], ['auto']),
        vals('eq', ['2x^2-7x+4', '0'], ['formula']),
        vals('eq', ['x^2', '5x'], ['auto']),
        vals('eq', ['x^2+4x-7', '0'], ['square']),
        vals('eq', ['(x+1)(x-3)', '12'], ['auto']),
        vals('eq', ['(x-2)^2-3(x-2)-4', '0'], ['auto']),
        vals('eq', ['[1/6]x^2-[1/2]x', '[2/3]'], ['auto']),
        vals('eq', ['x^2+x+1', '0'], ['formula']),
      ],
      note: '例：$2(x-1)^2=18$、$x(x+3)=10$、$0.1x^2+0.3x=1$',
      preview: () => mapFig(0),
    },
    {
      k: 'num',
      name: '数の問題',
      group: '解く',
      sub: '式をつくって解く',
      form: '{b} x を2乗した数は、\nx を {0} 倍した数より {1} だけ{a}',
      f: [
        { name: '何倍', ops: '', size: 's' },
        { name: 'ちがい', ops: '', size: 's' },
      ],
      o: [
        {
          name: 'どちらが大きいか',
          items: [
            { v: 'more', t: '大きい' },
            { v: 'less', t: '小さい' },
          ],
        },
        {
          name: '数の条件',
          items: [
            { v: 'pos', t: 'ある正の数' },
            { v: 'any', t: 'ある数' },
          ],
        },
      ],
      ex: [vals('num', [3, 10], ['more', 'pos']), vals('num', [7, 12], ['less', 'pos']), vals('num', [2, 15], ['more', 'any'])],
    },
    {
      k: 'der',
      name: '公式の導き方',
      group: '解く',
      sub: '数の式とならべて、解の公式を作る',
      form: '{0} x² ＋ {1} x ＋ {2} ＝ 0\nとならべて、解の公式を導く',
      f: [
        { name: 'a', ops: '', size: 's' },
        { name: 'b', ops: '-', size: 's' },
        { name: 'c', ops: '-', size: 's' },
      ],
      ex: [vals('der', [2, 5, 1]), vals('der', [3, 7, 1]), vals('der', [2, -3, -4])],
      note: '$2x^2-3x-4$ のときは、$2$、$-3$、$-4$ と入れる',
    },
    {
      k: 'chk',
      name: '解はどれ',
      group: '見分ける',
      sub: '数を代入してえらぶ',
      form: '{0} のうち、\n{1} ＝ {2} の解はどれ',
      f: [
        { name: 'しらべる数', keys: [',', 'frac'], ops: '-.', size: 'l' },
        { name: '左辺', keys: EQ, size: 'l' },
        { name: '右辺', keys: EQ, size: 'm' },
      ],
      ex: [vals('chk', ['-2,1,3,5', 'x^2-3x-10', '0']), vals('chk', ['-3,0,2,4', 'x^2', 'x+12']), vals('chk', ['-1,1,2', '2x^2-3x', '2'])],
      note: 'しらべる数は、「,」でくぎって5つまで',
    },
    {
      k: 'is',
      name: '二次方程式はどれ',
      group: '見分ける',
      sub: '整理して、次数を見る',
      form: 'ア {0}\nイ {1}\nウ {2}\nの中から、二次方程式をえらぶ',
      f: ['ア', 'イ', 'ウ'].map((name) => ({ name, keys: ['x', 'sq', 'pow', 'paren', 'frac', '='] as FnKey[], size: 'full' as const })),
      ex: [vals('is', ['x^2=3x', 'x(x+2)=x^2+5', '2x^2-8=0']), vals('is', ['(x+1)^2=2x', '3x-1=8', 'x^3=x^2+1']), vals('is', ['x(x-1)=6', 'x^2+4=x^2-x', '5-x^2=0'])],
      note: 'どの式も、「=」を入れて書く',
    },
    {
      k: 'sq',
      name: '平方の形の空らん',
      group: '見分ける',
      sub: '半分の2乗をたす',
      form: 'x² ＋ {0} x ＋ □ ＝ (x ＋ ○)²\nの □ と ○',
      f: [{ name: 'x の係数', keys: ['frac'], ops: '-.', size: 's' }],
      ex: [vals('sq', [6]), vals('sq', [-8]), vals('sq', [5]), vals('sq', ['[2/3]'])],
      note: '$x^2-8x$ のときは、$-8$ と入れる',
      preview: (v) => {
        const p = readP(v);
        return p.k === 'sq' ? squareUpFig(p.b, 0).fig : null;
      },
    },
    {
      k: 'one',
      name: '1つの解から',
      group: '係数を求める',
      sub: 'a と、もう1つの解',
      form: '{0} ＝ {1}\nの1つの解が {2} のとき、\na と、もう1つの解',
      f: [
        { name: '左辺', keys: EQA, size: 'l' },
        { name: '右辺', keys: EQA, size: 'm' },
        { name: '1つの解', keys: ['root', 'frac'], ops: '+-.', size: 'm' },
      ],
      ex: [vals('one', ['x^2+ax-6', '0', 2]), vals('one', ['x^2-5x+a', '0', 3]), vals('one', ['x^2-4x+a', '0', '2+√3']), vals('one', ['x^2+ax+2a', '0', -1]), vals('one', ['ax^2-3x', '2', 2])],
    },
    {
      k: 'ab',
      name: '2つの解から',
      group: '係数を求める',
      sub: 'a と b の値',
      form: 'x² ＋ ax ＋ b ＝ 0\nの2つの解が {0} と {1} のとき、\na と b の値',
      f: [
        { name: '1つめの解', keys: ['frac'], ops: '-.', size: 's' },
        { name: '2つめの解', keys: ['frac'], ops: '-.', size: 's' },
      ],
      ex: [vals('ab', [-3, 5]), vals('ab', [2, 6]), vals('ab', [0, -4]), vals('ab', [3, 3]), vals('ab', ['[1/2]', -2])],
    },
    {
      k: 'two',
      name: '2つの方程式',
      group: '係数を求める',
      sub: '①の解が、②の解の1つ',
      form: '① {0} ＝ {1}\nの{a}ほうの解が、\n② {2} ＝ {3}\nの解の1つのとき、a と、②のもう1つの解',
      f: [
        { name: '①の左辺', keys: EQ, size: 'l' },
        { name: '①の右辺', keys: EQ, size: 'm' },
        { name: '②の左辺', keys: EQA, size: 'l' },
        { name: '②の右辺', keys: EQA, size: 'm' },
      ],
      o: [
        {
          name: 'どちらの解か',
          items: [
            { v: 'big', t: '大きい' },
            { v: 'small', t: '小さい' },
          ],
        },
      ],
      ex: [vals('two', ['x^2-5x+6', '0', 'x^2+ax-12', '0'], ['big']), vals('two', ['x^2+2x-8', '0', 'x^2-x+a', '0'], ['small']), vals('two', ['x^2', '9', 'x^2+ax+3', '0'], ['small'])],
    },
    {
      k: 'sub',
      name: '解を使った式の値',
      group: '係数を求める',
      sub: '解の1つを a とする',
      form: '{0} ＝ {1}\nの解の1つを a とするとき、\n{2} の値',
      f: [
        { name: '左辺', keys: EQ, size: 'l' },
        { name: '右辺', keys: EQ, size: 'm' },
        { name: '値を求める式', keys: VA, size: 'l' },
      ],
      ex: [vals('sub', ['x^2-5x+2', '0', 'a^2-5a']), vals('sub', ['x^2-3x-1', '0', '2a^2-6a+5']), vals('sub', ['x^2+4x', '7', '10-a^2-4a']), vals('sub', ['2x^2-6x-3', '0', 'a(a-3)'])],
      note: '$a^2$ と $a$ の係数が、方程式の $x^2$ と $x$ の係数と同じ割合の式',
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
