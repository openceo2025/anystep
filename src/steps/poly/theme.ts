/* 式の計算（中2）。同類項だけがまとまる。単項式の乗除は、数と文字に分けて約分する。
 *
 *   calc.ts   多項式の計算の手        tiles.ts  形のちがうタイルの図
 *   solve.ts  計算する型の解き方      cards.ts  数と文字のカードの図
 *   val.ts    式の値・比の条件        read.ts   項・係数・次数・同類項
 *   miss.ts   まちがえた計算から、正しい答えを出す
 *   whys.ts   「なぜ？」              make.ts   出題      points.ts  まとめ
 *   単項式の乗除の手は、共通の部品 src/kit/monocalc.ts */
import { Q, qneg } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { ctr } from '../../kit/line.ts';
import type { FnKey, Theme } from '../../kit/theme.ts';
import { nodesStr, rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { varsOf, type E } from '../../math/ast.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { nodes } from './calc.ts';
import { make } from './make.ts';
import { points } from './points.ts';
import { checkMiss, missText, solveMiss, type PMiss } from './miss.ts';
import { ASKS, askText, readDeg, solveDeg, type PDeg } from './read.ts';
import { checkAB, checkHole, holeMx, nameMx, readExpr, readMono, solveAB, solveCalc, solveHole, solveMono, type PAB, type PHole } from './solve.ts';
import { condMx, fitRows, readEqual, readRatio, readVal, solveRatio, solveVal, type PRatio, type PVal } from './val.ts';

export type P = { k: 'calc'; e: E; s: string } | { k: 'mono'; e: E; s: string } | { k: 'ab'; p: PAB; sa: string; sb: string } | { k: 'hole'; p: PHole } | { k: 'miss'; p: PMiss; sa: string; sw: string } | { k: 'deg'; p: PDeg } | { k: 'val'; p: PVal } | { k: 'ratio'; p: PRatio };

const ALL: readonly FnKey[] = ['frac', 'paren', 'sq', 'pow', 'x', 'y', 'a', 'b'];
const POLY: readonly FnKey[] = ['frac', 'paren', 'sq', 'x', 'y', 'a', 'b'];
const C = (s: string): Vals => vals('calc', [s]);
const X = (s: string): Vals => vals('mono', [s]);
const cut = (s: string, n: number): string => ([...s].length > n ? [...s].slice(0, n - 1).join('') + '…' : s);

export const theme: Theme<P> = {
  id: 'poly',
  kinds: [
    {
      k: 'calc',
      name: '多項式の計算',
      group: '計算する',
      sub: '同類項・かっこ・分数の式',
      form: '{0}',
      f: [{ name: '式', keys: [...ALL], size: 'full' }],
      ex: [C('3(2x-y)-2(x+4y)'), C('2x^2-3x-x^2+5x'), C('(5x-3y)-(2x-4y)'), C('[2x-y/3]-[x+3y/2]'), C('(6x-9y)÷3'), C('[2/3](6a-9b)+a'), C('(8x-6y)÷(-[2/3])'), C('7x-(2y-(3x-5y))'), C('[1/2]x-[2/3]y+[1/3]x'), C('4x-3y-4x+5y')],
      note: 'かけ算の × は、$2(x+3y)$ のように、はぶいてもよい',
    },
    {
      k: 'mono',
      name: '単項式の乗除',
      group: '計算する',
      sub: 'かけ算・わり算・累乗',
      form: '{0}',
      f: [{ name: '式', keys: [...ALL], size: 'full' }],
      ex: [X('(-3a)^2×2b'), X('3x×(-4y)'), X('12x^2y÷(-4x)×3y'), X('[2/3]ab^2÷[4/9]b'), X('8ab÷2a'), X('(-2x)^3÷4x^2'), X('6a÷(-9b)'), X('a^2×a^3')],
      note: '負の数や累乗は、$(-3a)^2$ のように、かっこに入れる',
    },
    {
      k: 'two',
      name: 'A と B の和と差',
      group: '計算する',
      sub: 'よこに書く・たてに書く',
      form: 'A＝{0}、\nB＝{1} のとき、\n{a} を {b} 計算する',
      f: [
        { name: 'A', keys: [...POLY], size: 'l' },
        { name: 'B', keys: [...POLY], size: 'l' },
      ],
      o: [
        {
          name: '計算するもの',
          items: [
            { v: 'add', t: 'A＋B' },
            { v: 'sub', t: 'A−B' },
            { v: 'rsub', t: 'B−A' },
          ],
        },
        {
          name: '書き方',
          items: [
            { v: 'col', t: 'たてに書いて' },
            { v: 'row', t: 'よこに書いて' },
          ],
        },
      ],
      ex: [vals('two', ['4x-3y', '2x+5y'], ['sub', 'col']), vals('two', ['3a+2b-5', 'a-4b+1'], ['add', 'col']), vals('two', ['5x-2y', '3x-6y'], ['rsub', 'row']), vals('two', ['x^2-4x', '3x-2'], ['sub', 'col'])],
      note: '「A−B」は、A の式から B の式をひくこと',
    },
    {
      k: 'ab',
      name: '2A−3B の計算',
      group: '計算する',
      sub: 'A、B に式を入れて計算',
      form: 'A＝{0}、\nB＝{1} のとき、\n{2} A {a} {3} B\nを計算する',
      f: [
        { name: 'A', keys: [...POLY], size: 'l' },
        { name: 'B', keys: [...POLY], size: 'l' },
        { name: 'A の前の数', keys: ['frac'], ops: '-', size: 's' },
        { name: 'B の前の数', keys: ['frac'], ops: '', size: 's' },
      ],
      o: [
        {
          name: '記号',
          items: [
            { v: 'sub', t: '−' },
            { v: 'add', t: '＋' },
          ],
        },
      ],
      ex: [vals('ab', ['2x-y', 'x+3y', 2, 3], ['sub']), vals('ab', ['a+2b', '3a-b', 3, 1], ['add']), vals('ab', ['3x-2y', 'x-4y', 1, 2], ['sub'])],
      note: '前の数が無いとき（A や B のまま）は、空のままでもよい',
    },
    {
      k: 'hole',
      name: '（　）に入る式',
      group: '計算する',
      sub: 'たした式・ひいた式',
      form: '{0} {a}（　）\n＝ {1}\nの（　）に入る式を求める',
      f: [
        { name: '左の式', keys: [...POLY], size: 'l' },
        { name: '右の式', keys: [...POLY], size: 'l' },
      ],
      o: [
        {
          name: '記号',
          items: [
            { v: 'add', t: '＋' },
            { v: 'sub', t: '−' },
          ],
        },
      ],
      ex: [vals('hole', ['2x-3y', '5x+y'], ['add']), vals('hole', ['4a+b', 'a-3b'], ['sub']), vals('hole', ['x^2-2x', '3x^2+x'], ['add'])],
      note: 'どんな式を入れると、＝ の右の式になるかを考える',
    },
    {
      k: 'miss',
      name: 'まちがえた計算から',
      group: '計算する',
      sub: 'ひくところを、たしてしまった',
      form: 'ある式と {0} の計算で、\n{a}。\n答えは {1} になった。\n正しい答えを求める',
      f: [
        { name: '計算する式', keys: [...POLY], size: 'l' },
        { name: '出た式', keys: [...POLY], size: 'l' },
      ],
      o: [
        {
          name: 'まちがい',
          items: [
            { v: 'sub', t: 'ひくところをたした' },
            { v: 'add', t: 'たすところをひいた' },
          ],
        },
      ],
      ex: [vals('miss', ['2a-4b', '5a+b'], ['sub']), vals('miss', ['3x-2y', 'x+5y'], ['add']), vals('miss', ['x^2-2x', '4x^2+x-3'], ['sub'])],
      note: '「出た式」は、まちがえた計算の答え',
    },
    {
      k: 'val2',
      name: '式の値（x と y）',
      group: '値を求める',
      sub: '簡単にしてから代入',
      form: 'x＝{0}、y＝{1} のとき、\n{2}\nの値を求める',
      f: [
        { name: 'x の値', keys: ['frac'], ops: '-.', size: 's' },
        { name: 'y の値', keys: ['frac'], ops: '-.', size: 's' },
        { name: '式', keys: ['frac', 'paren', 'sq', 'pow', 'x', 'y'], size: 'full' },
      ],
      ex: [vals('val2', [3, -2, '2(x+3y)-3(x-y)']), vals('val2', [-2, 3, '12x^2y÷(-4x)']), vals('val2', [-1, Q(1, 2), '3(x-2y)+2(x+y)']), vals('val2', [-2, 5, 'x^2-3y'])],
      note: '式には $x$ と $y$ を使う',
    },
    {
      k: 'valab',
      name: '式の値（a と b）',
      group: '値を求める',
      sub: '簡単にしてから代入',
      form: 'a＝{0}、b＝{1} のとき、\n{2}\nの値を求める',
      f: [
        { name: 'a の値', keys: ['frac'], ops: '-.', size: 's' },
        { name: 'b の値', keys: ['frac'], ops: '-.', size: 's' },
        { name: '式', keys: ['frac', 'paren', 'sq', 'pow', 'a', 'b'], size: 'full' },
      ],
      ex: [vals('valab', [-3, 2, '6a^2b÷2a']), vals('valab', [4, -1, '3(2a-b)-2(a+b)']), vals('valab', [2, -3, '(-2a)^2×b÷4a'])],
      note: '式には $a$ と $b$ を使う',
    },
    {
      k: 'ratio',
      name: '比が分かるとき',
      group: '値を求める',
      sub: 'a:b:c＝2:3:5 など',
      form: 'a：b（：c）＝{0} のとき、\n{1}\nの値を求める',
      f: [
        { name: '比', keys: [':'], ops: '', size: 'm' },
        { name: '式', keys: ['frac', 'paren', 'sq', 'a', 'b', 'c'], size: 'l' },
      ],
      ex: [vals('ratio', ['2:3:5', '[a+b/c]']), vals('ratio', ['3:2', '[a+2b/a-b]']), vals('ratio', ['1:2:3', '[ab/c^2]']), vals('ratio', ['2:3', 'a+b'])],
      note: '比は $2:3$ か $2:3:5$ のように入れる',
    },
    {
      k: 'equal',
      name: 'a/3＝b/4 のとき',
      group: '値を求める',
      sub: '等しい分数を k とおく',
      form: 'a/{0} ＝ b/{1} のとき、\n{2}\nの値を求める',
      f: [
        { name: 'a の分母', ops: '', size: 's' },
        { name: 'b の分母', ops: '', size: 's' },
        { name: '式', keys: ['frac', 'paren', 'sq', 'a', 'b'], size: 'l' },
      ],
      ex: [vals('equal', [3, 4, '[a+b/b]']), vals('equal', [2, 5, '[3a-b/a+b]']), vals('equal', [3, 2, '[a^2-b^2/ab]'])],
      note: '分数は、分母の数だけを入れる',
    },
    {
      k: 'deg',
      name: '項・係数・次数',
      group: '式を読む',
      sub: '何次式か・同類項はどれか',
      form: '{0}\nの {a} を答える',
      f: [{ name: '式', keys: ['frac', 'sq', 'pow', 'x', 'y', 'a', 'b'], size: 'full' }],
      o: [
        {
          name: '答えるもの',
          items: [
            { v: 'term', t: '項' },
            { v: 'coef', t: '係数' },
            { v: 'deg', t: '次数' },
            { v: 'name', t: '何次式か' },
            { v: 'mono', t: '単項式か多項式か' },
            { v: 'like', t: '同類項' },
          ],
        },
      ],
      ex: [vals('deg', ['3x^2-5x+2'], ['term']), vals('deg', ['-x+[y/3]-4'], ['coef']), vals('deg', ['-5x^2y'], ['deg']), vals('deg', ['4x^2y-3xy+5'], ['name']), vals('deg', ['[x/3]'], ['mono']), vals('deg', ['3x^2-2x+x^2+5x'], ['like'])],
      note: 'かっこの無い、項をならべた式を入れる',
    },
  ],
  make: (lv, t) => make(lv, t, (v) => !!theme.solve(theme.read(v)).S[0].fig),
  read(v): P {
    switch (v.k) {
      case 'mono': {
        const e = readExpr(v, 0, '式');
        readMono(e);
        const s = nodesStr(v.f[0]);
        if (/^[-+\d.()[\]/]+$/.test(s)) throw new UserError('数が1つだけで、計算する所がありません。3a×4b や 6ab÷2a のような式を入れてください');
        if (mWidth(mx(s)) > 19) throw new UserError('式が長すぎます。2つに分けて入れてください');
        return { k: 'mono', e, s };
      }
      case 'two':
      case 'ab': {
        const A = readExpr(v, 0, 'A', 14),
          B = readExpr(v, 1, 'B', 14);
        let p: PAB;
        if (v.k === 'two') {
          const o = rOpt(v, 0, ['add', 'sub', 'rsub']);
          p = { A, B, m: Q(1), n: Q(o === 'add' ? 1 : -1), col: rOpt(v, 1, ['col', 'row']) === 'col', swap: o === 'rsub' };
        } else {
          const o = rOpt(v, 0, ['add', 'sub']);
          const num = (i: number, name: string) => (v.f[i].length ? rNum(v.f[i], name, { nz: true, min: -20, max: 20 }) : Q(1));
          const n = num(3, 'B の前の数');
          p = { A, B, m: num(2, 'A の前の数'), n: o === 'add' ? n : qneg(n), col: false, swap: false };
        }
        checkAB(p);
        return { k: 'ab', p, sa: nodesStr(v.f[0]), sb: nodesStr(v.f[1]) };
      }
      case 'hole': {
        const p: PHole = { A: readExpr(v, 0, '左の式', 11), C: readExpr(v, 1, '右の式', 11), op: rOpt(v, 0, ['add', 'sub']) };
        checkHole(p);
        return { k: 'hole', p };
      }
      case 'miss': {
        const p: PMiss = { A: readExpr(v, 0, '計算する式', 11), W: readExpr(v, 1, '出た式', 11), op: rOpt(v, 0, ['sub', 'add']) };
        checkMiss(p);
        return { k: 'miss', p, sa: nodesStr(v.f[0]), sw: nodesStr(v.f[1]) };
      }
      case 'val2':
        return { k: 'val', p: readVal(v, ['x', 'y']) };
      case 'valab':
        return { k: 'val', p: readVal(v, ['a', 'b']) };
      case 'ratio':
        return { k: 'ratio', p: readRatio(v) };
      case 'equal':
        return { k: 'ratio', p: readEqual(v) };
      case 'deg':
        return { k: 'deg', p: readDeg(v, rOpt(v, 0, ASKS)) };
      default: {
        const e = readExpr(v, 0, '式'),
          s = nodesStr(v.f[0]);
        if (!varsOf(e).length) throw new UserError('文字の無い式です。x や y をふくむ式を入れてください');
        if (mWidth(mx(s)) > 21) throw new UserError('式が長すぎます。2つに分けて入れてください');
        const a = nodes(e);
        if (a.length === 1 && a[0].k === 't' && a[0].raw === undefined) throw new UserError('項が1つだけで、計算する所がありません。3x＋2y−x のように、いくつかの項を入れてください');
        return { k: 'calc', e, s };
      }
    }
  },
  text(p) {
    switch (p.k) {
      case 'calc':
      case 'mono':
        return cut(plain(p.s), 46);
      case 'ab':
        return cut(`A＝${plain(p.sa)}、B＝${plain(p.sb)}、${plain(nameMx(p.p))}`, 46);
      case 'hole':
        return cut(plain(holeMx(p.p)), 46);
      case 'miss':
        return cut(p.p.op === 'sub' ? `${plain(p.sa)} をひくのに、たして ${plain(p.sw)} になった` : `${plain(p.sa)} をたすのに、ひいて ${plain(p.sw)} になった`, 46);
      case 'val':
        return cut(`${plain(p.p.src)} の値（${usedVars(p.p).map((v) => `${v}＝${plain(nMx(p.p.env[v]))}`).join('、')}）`, 46);
      case 'ratio':
        return cut(`${plain(condMx(p.p))}、${plain(p.p.src)} の値`, 46);
      case 'deg':
        return cut(`${plain(p.p.src)} の${{ term: '項', coef: '係数', deg: '次数', name: '次数（何次式か）', mono: '種類（単項式か多項式か）', like: '同類項' }[p.p.ask]}`, 46);
    }
  },
  ask(p) {
    switch (p.k) {
      case 'calc':
      case 'mono':
        return { lines: [ctr(p.s)] };
      case 'ab':
        return { text: `$A=${p.sa}$、\n$B=${p.sb}$ のとき、$${nameMx(p.p)}$ を${p.p.col ? 'たてに書いて' : ''}計算しよう。` };
      case 'hole':
        return { text: '（　）に入る式を求めよう。', lines: [ctr(holeMx(p.p))] };
      case 'miss':
        return { text: missText(p.sa, p.sw, p.p.op) };
      case 'val':
        return { text: `${usedVars(p.p).map((v) => `$${v}=${nMx(p.p.env[v])}$`).join('、')} のとき、次の式の値を求めよう。`, lines: [ctr(p.p.src)] };
      case 'ratio':
        return { text: `$${condMx(p.p)}$ のとき、次の式の値を求めよう。`, lines: [ctr(p.p.src)] };
      case 'deg':
        return { text: `次の式の、${{ term: '項をすべて答えよう。', coef: '文字の項の係数を答えよう。', deg: '次数を答えよう。', name: '次数を調べて、何次式か答えよう。', mono: '種類を答えよう。単項式？ 多項式？', like: '同類項を見つけよう。' }[p.p.ask]}`, lines: [ctr(p.p.src)] };
    }
  },
  start: (p) =>
    p.k === 'calc' ? 'いちばん簡単な式にする' : p.k === 'mono' ? '1つの式にまとめる' : p.k === 'ab' ? 'A、B の式を入れて計算する' : p.k === 'hole' ? '（　）に入る式を求める' : p.k === 'miss' ? 'まちがえる前の式にもどして、正しく計算する' : p.k === 'deg' ? askText(p.p) : '式の値を求める',
  solve(p) {
    switch (p.k) {
      case 'calc':
        return solveCalc(p.e);
      case 'mono':
        return solveMono(readMono(p.e));
      case 'ab':
        return solveAB(p.p);
      case 'hole':
        return solveHole(p.p);
      case 'miss':
        return solveMiss(p.p);
      case 'val':
        return fitRows(solveVal(p.p));
      case 'ratio':
        return solveRatio(p.p);
      case 'deg':
        return solveDeg(p.p);
    }
  },
  points,
};
const usedVars = (p: PVal): string[] => p.names.filter((v) => varsOf(p.e).includes(v));
