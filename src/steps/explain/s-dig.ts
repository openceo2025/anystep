/* けたの数：位を入れかえた数（dig）、決まった作り方の数（made）、倍数の見分け方（div）。
 *
 * 見せ方：2けたは「10 の棒と 1 のタイル」。3けたは位の表と、文字ごとに集めた表。見分け方は、100 を 99 と 1 に分ける。 */
import { gcd } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { termsOf } from '../../kit/algebra.ts';
import { calc, calc0, say } from '../../kit/line.ts';
import { rInt, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import type { Pen, Scene } from '../../figure/scene.ts';
import { bits, bitsMx, multi, mulNg, mxOf, Shiki, sumBits, type Job, type Part } from './core.ts';
import { placeTiles, sticks } from './figs.ts';
import { tab, whyExample, whyPlace, whySheet } from './whys.ts';

const digs = (n: number): number[] => String(n).split('').map(Number);
const numOf = (d: readonly number[]): number => d.reduce((a, x) => a * 10 + x, 0);
const pn = (v: number): string => (v < 0 ? `(${v})` : `${v}`);

/* ---- 位を入れかえた数 ---- */

type DigId = 'swap2add' | 'swap2sub' | 'ds2' | 'swap3sub' | 'ds3' | 'rot3';
interface Dig {
  n: 2 | 3;
  op: '+' | '-';
  /** 2つめの数を作る */
  to: (d: number[]) => number;
  /** 2つめの数の名前と、文字の式 */
  name: string;
  e2: string;
  title: string;
  ask: string;
  ex: number[];
  ng: Ng[];
}
const DIG: Record<DigId, Dig> = {
  swap2add: { n: 2, op: '+', to: (d) => numOf([d[1], d[0]]), name: '入れかえた数', e2: '10b+a', title: '2けたの数と、位を入れかえた数の和', ask: '2けたの自然数と、その十の位の数と一の位の数を入れかえた数の和', ex: [35, 71, 48, 29], ng: [] },
  swap2sub: { n: 2, op: '-', to: (d) => numOf([d[1], d[0]]), name: '入れかえた数', e2: '10b+a', title: '2けたの数と、位を入れかえた数の差', ask: '2けたの自然数から、その十の位の数と一の位の数を入れかえた数をひいた差', ex: [53, 81, 94, 62], ng: [] },
  ds2: { n: 2, op: '-', to: (d) => d[0] + d[1], name: '各位の数の和', e2: 'a+b', title: '2けたの数から、各位の数の和をひいた差', ask: '2けたの自然数から、その各位の数の和をひいた差', ex: [42, 57, 83, 16], ng: [] },
  swap3sub: { n: 3, op: '-', to: (d) => numOf([d[2], d[1], d[0]]), name: '入れかえた数', e2: '100c+10b+a', title: '3けたの数と、百と一の位を入れかえた数の差', ask: '3けたの自然数から、その百の位の数と一の位の数を入れかえた数をひいた差', ex: [725, 643, 961, 832], ng: [] },
  ds3: { n: 3, op: '-', to: (d) => d[0] + d[1] + d[2], name: '各位の数の和', e2: 'a+b+c', title: '3けたの数から、各位の数の和をひいた差', ask: '3けたの自然数から、その各位の数の和をひいた差', ex: [352, 416, 728, 111], ng: [] },
  rot3: { n: 3, op: '-', to: (d) => numOf([d[1], d[2], d[0]]), name: '移した数', e2: '100b+10c+a', title: '3けたの数と、百の位を右はしに移した数の差', ask: '3けたの自然数から、その百の位の数を右はし（一の位）に移した数をひいた差', ex: [531, 742, 823, 612], ng: [] },
};
function digJob(id: DigId, v: number): Job {
  const D = DIG[id];
  const two = D.n === 2;
  const e1 = two ? '10a+b' : '100a+10b+c';
  const bs = bits([e1, D.e2], [1, D.op === '-' ? -1 : 1]);
  const p = sumBits(bs);
  const k = p.reduce((g, t) => gcd(g, Math.abs(t.c.n)), 0);
  const second = (x: number): number => D.to(digs(x));
  const res = (x: number): number => (D.op === '+' ? x + second(x) : x - second(x));
  /* 打った数と、あと2つ。3つの答えに共通する数が、ちょうど k になるように選ぶ */
  const rest = D.ex.filter((x) => x !== v);
  const pairs = rest.flatMap((x, i) => rest.slice(i + 1).map((y) => [x, y]));
  /* 同じ答えの例がならばないものを、先にさがす */
  const [x2, x3] = pairs.find(([x, y]) => new Set([v, x, y].map(res)).size === 3 && [v, x, y].map(res).reduce((a, b) => gcd(a, Math.abs(b)), 0) === k) ?? pairs.find(([x, y]) => [v, x, y].map(res).reduce((a, b) => gcd(a, Math.abs(b)), 0) === k) ?? pairs[0];
  const xs = [v, x2, x3],
    rs = xs.map(res);
  const d = digs(v);
  const ds = id === 'ds2' || id === 'ds3';
  const P: Pen[] = ['a', 'c', 'b'];
  const head3 = ['', '百の位', '十の位', '一の位'];
  const w2 = digs(second(v)).map(String);
  const pad = (a: string[]): (string | null)[] => [...Array.from({ length: 3 - a.length }, () => null), ...a];
  const inks = (a: (string | null)[], order: string[]): ({ v: string; pen: Pen; bold: boolean } | null)[] => a.map((s, i) => (s === null ? null : { v: s, pen: P['abc'.indexOf(order[i])] ?? 'k', bold: true }));
  const ord2 = id === 'swap3sub' ? ['c', 'b', 'a'] : ['b', 'c', 'a'];
  /* 図：はじめ（数）・文字・計算のあと */
  const figs: [Scene, Scene, Scene] = two
    ? [
        ds ? sticks(d[0], d[1], 'one', { ta: `10×${d[0]}`, tb: `${d[1]}` }) : sticks(d[0], d[1], 'two', { ta: `10×${d[0]}`, tb: `${d[1]}`, ta2: `10×${d[1]}`, tb2: `${d[0]}`, alt: `${v} と、位を入れかえた数を、10 の棒と 1 のタイルで表した図` }),
        ds ? sticks(d[0], d[1], 'one') : sticks(d[0], d[1], 'two', { alt: '10a＋b と 10b＋a を、10 の棒と 1 のタイルで表した図' }),
        ds ? sticks(d[0], d[1], 'ds', { alt: '10 の棒の1本ずつから 1 をとり、一の位のタイルもとって、9 の棒が残った図' }) : id === 'swap2add' ? sticks(d[0], d[1], 'sum', { alt: '10 の棒の上に 1 のタイルをのせて、11 の棒にした図' }) : sticks(d[0], d[1], 'dif', { alt: '9 の棒が a 本と b 本。同じ数ずつ消した図' }),
      ]
    : [
        ds
          ? tab([head3, ['もとの数', ...inks(d.map(String), ['a', 'b', 'c'])]], `${v} を位ごとに分けた表`, { rowH: 40, head: 'both' })
          : tab([head3, ['もとの数', ...inks(d.map(String), ['a', 'b', 'c'])], [D.name, ...inks(pad(w2), ord2.slice(3 - w2.length))]], `${v} と、${D.name}の、位の表`, { rowH: 36, head: 'both' }),
        ds
          ? tab([head3, ['もとの数', ...inks(['a', 'b', 'c'], ['a', 'b', 'c'])]], '位の数を文字にした表', { rowH: 40, head: 'both' })
          : tab([head3, ['もとの数', ...inks(['a', 'b', 'c'], ['a', 'b', 'c'])], [D.name, ...inks(ord2, ord2)]], '位の数を文字にした表', { rowH: 36, head: 'both' }),
        (() => {
          const co = (s: string): string[] => ['a', 'b', 'c'].map((q) => termsOf(s).find((t) => t.m[q])).map((t) => (t ? mxOf([{ c: t.c, m: t.m }]) : '0'));
          const pr = ['a', 'b', 'c'].map((q) => p.find((t) => t.m[q])).map((t) => (t ? mxOf([t]) : '0'));
          return tab([['', '"a の項"', '"b の項"', '"c の項"'], ['もとの数', ...inks(co(e1), ['a', 'b', 'c'])], ['ひく数', ...inks(co(D.e2), ['a', 'b', 'c'])], ['差', ...pr.map((s) => ({ v: s, bold: true, fill: 'd' as Pen }))]], '文字ごとに、上から下をひいた表', { rowH: 32, head: 'both' });
        })(),
      ];
  const on = D.op === '+' ? '和' : '差';
  const what = D.ask;
  const swapNg: Ng[] = two
    ? [[ds ? '$ab$、$a+b$' : '$ab$、$ba$', '文字をならべると、$a×b$ という意味になってしまうよ'], ds ? ['$10a+b$、$ab$', '「和」は、たした数だよ'] : ['$10a+b$、$a+b$', 'それは、位の数字をたした数だね。入れかえた数の、十の位は何？'], ds ? ['$10a+b$、$10b+a$', '入れかえた数ではなく、位の数字をたした数だよ'] : ['$a+b$、$b+a$', '十の位の数字には、何がかかっている？']]
    : [['$abc$、$' + (ds ? 'a+b+c' : ord2.join('')) + '$', '文字をならべると、$a×b×c$ という意味になってしまうよ'], ds ? ['$100a+10b+c$、$abc$', '「和」は、たした数だよ'] : ['$100a+10b+c$、$a+b+c$', 'それは、位の数字をたした数だね'], ds ? ['$100a+10b+c$、$100c+10b+a$', '入れかえた数ではなく、位の数字をたした数だよ'] : id === 'swap3sub' ? ['$100a+10b+c$、$100b+10a+c$', '入れかえるのは、百の位と一の位だよ'] : ['$100a+10b+c$、$100c+10b+a$', '百の位の $a$ を右はしに移すと、$b$ は何の位になる？']];
  return {
    text: D.title,
    ask: { text: `${what}は、どんな数になるか。\n文字を使って説明しよう。` },
    start: 'どんな数になるかを、文字で説明する',
    solve() {
      const b = steps(),
        S = new Shiki(b);
      const f = (x: number): string => (ds ? `${x}-(${digs(x).join('+')})` : `${x}${D.op}${second(x)}`);
      b.start(calc0(f(v)), { label: '問題を読む', goal: 'どんな数になるか、予想する', desc: two ? `たとえば $${v}$。青は十の位の数、緑は一の位の数` : `たとえば $${v}$。どの数字が、どの位にあるかを見よう`, fig: figs[0] });
      S.example(xs.map((x) => `${f(x)}=${res(x)}`), {
        desc: `${rs.map((r) => `$${r}=${k}×${pn(r / k)}$`).join('、')}。どれも${multi(k)}`,
        quiz: choose(`$${rs[0]}$、$${rs[1]}$、$${rs[2]}$ に、共通するのは？`, multi(k), [...mulNg(rs, k, [k === 11 ? 9 : k === 99 ? 100 : 2, 4, 10, k === 9 ? 6 : 8, 5]), ['共通することはない', `${k === 99 ? '9 や 11 で' : `${k} で`}わってみよう`]]),
        why: whyExample(),
      });
      S.letters(
        [two ? 'もとの数の十の位を $a$、一の位を $b$ とすると、' : 'もとの数の百の位を $a$、十の位を $b$、一の位を $c$ とすると、', `もとの数は $${e1}$、${D.name}は $${D.e2}$ と表せる。`],
        { goal: '位の数字を、文字で表す', desc: ds ? '各位の数の和は、位の数字をそのままたした数' : `${two ? '入れかえた数' : D.name}は、${two ? '十の位が $b$、一の位が $a$' : id === 'swap3sub' ? '百の位が $c$、一の位が $a$' : '百の位が $b$、十の位が $c$、一の位が $a$'}`, quiz: choose(`もとの数と、${D.name}を表すのは？`, `$${e1}$、$${D.e2}$`, swapNg), fig: figs[1], why: whyPlace(Math.max(1, two ? d[0] : 3), two ? d[1] : 5) },
      );
      S.setup(bs, {
        goal: `2つの数の${on}を、文字の式で表す`,
        desc: D.op === '-' ? 'ひく数を、かならずかっこに入れる' : 'それぞれの数を、かっこに入れてたす',
        head: `${ds ? 'もとの数から、各位の数の和をひくと、' : `この2つの数の${on}は、`}`,
        quiz: D.op === '-' ? choose('差を表す式は、どれ？', `$${bitsMx(bs)}$`, [[`$${e1}-${D.e2}$`, 'これだと、うしろの項がひかれないよ。ひく数全体を、どう書く？'], [`$(${e1})+(${D.e2})$`, '「差」は、たし算ではないよ']]) : undefined,
      });
      S.simplify(bs, {
        fig: figs[2],
        desc: id === 'swap2add' ? '10 の棒と 1 のタイルを組にすると、$11$ の棒になる' : id === 'ds2' ? '10 の棒1本ずつから、1 をひく。一の位の分は、全部なくなる' : id === 'swap2sub' ? '10 の棒から 1 をひくと、$9$ の棒になる' : id === 'swap3sub' ? '十の位の $10b$ は、ひくと消える' : `同じ文字どうしをひくと、$${mxOf(p)}$`,
      });
      const ins = S.factor(p, k, { why: id === 'ds2' ? null : undefined });
      S.conclude({ inner: ins, k, is: multi(k), what: `${what}`, ends: `${multi(k)}になる`, ...(ins === 'a' ? { full: '9a' } : {}) });
      S.sheet({ what: `この${on}`, ends: `${multi(k)}になる`, wrong: [[`$${ins}$ は、${multi(k)}になる`, `$${ins}$ は、ただの整数。${k} をかけた全体が、答えの数だよ`], ds || D.op === '+' ? [`もとの数は、${multi(k)}になる`, `${k}の倍数なのは、計算したあとの数だよ`] : [`入れかえた数は、${multi(k)}になる`, `${k}の倍数なのは、ひき算をしたあとの数だよ`]] });
      const t = (two ? [74, 85, 92, 63] : [954, 862, 753, 641]).find((x) => !xs.includes(x))!,
        u = res(t);
      return b.done({
        answer: `${multi(k)}になる`,
        check: `例に出ていない $${t}$ でも試そう。$${f(t)}=${u}=${k}×${u / k}$。たしかに${multi(k)}。${D.op === '-' && !ds && v < second(v) ? `\n$${v}$ のように、差が負の数になっても、${multi(k)}になっている。` : ''}`,
        doneGoal: '「いつでも」といえた！',
      });
    },
  };
}

/* ---- 決まった作り方の数 ---- */

type MadeId = 'mid' | 'same' | 'pal' | 'twice' | 'six';
interface Made {
  t: string;
  k: number;
  len: number;
  ok: (d: number[]) => boolean;
  bad: string;
  ex: number[];
  let: string;
  /** 文字の表のます・式 */
  cells: string[];
  form: string;
  open: string;
  ng: Ng[];
  desc: string;
}
const MADE: Record<MadeId, Made> = {
  mid: {
    t: '十の位が両どなりの和の3けたの数', k: 11, len: 3, ok: (d) => d[1] === d[0] + d[2], bad: '253 のように、十の位の数が「百の位の数＋一の位の数」になっている3けたの数を入れてください', ex: [253, 374, 891, 561],
    let: '百の位を $a$、一の位を $b$ とすると、十の位は $a+b$。', cells: ['a', 'a+b', 'b'], form: '100a+10(a+b)+b', open: '100a+10a+10b+b',
    ng: [['$100a+(a+b)+b$', '十の位の数字には、10 がかかっているよ'], ['$100a+10ab+b$', '十の位は、$a$ と $b$ の「和」だよ'], ['$a+(a+b)+b$', 'それは、位の数字をたした数だね']],
    desc: '十の位の数字が $a+b$ だから、$10×(a+b)$',
  },
  same: {
    t: '3つの位が同じ数字の3けたの数', k: 111, len: 3, ok: (d) => d[0] === d[1] && d[1] === d[2], bad: '777 のように、3つの位が同じ数字の3けたの数を入れてください', ex: [222, 555, 777, 888],
    let: 'どの位の数字も $a$ とする。', cells: ['a', 'a', 'a'], form: '100a+10a+a', open: '100a+10a+a',
    ng: [['$3a$', 'それは、位の数字をたした数だね'], ['$aaa$', '文字をならべると、$a×a×a$ という意味になるよ'], ['$100a+10b+c$', '3つの位は、同じ数字だよ。文字はいくつ使えばいい？']],
    desc: '同じ数字だから、同じ文字 $a$ を使ってよい',
  },
  pal: {
    t: '1331 のように左右が同じ4けたの数', k: 11, len: 4, ok: (d) => d[0] === d[3] && d[1] === d[2], bad: '2772 のように、右から読んでも左から読んでも同じ4けたの数を入れてください', ex: [2772, 1331, 5445, 9119],
    let: '千の位と一の位を $a$、百の位と十の位を $b$ とする。', cells: ['a', 'b', 'b', 'a'], form: '1000a+100b+10b+a', open: '1000a+100b+10b+a',
    ng: [['$1000a+100b+10a+b$', '十の位は、百の位と同じ数字だよ'], ['$2a+2b$', 'それは、位の数字をたした数だね'], ['$1000a+b+b+a$', '百の位と十の位には、何がかかっている？']],
    desc: '同じ数字の位には、同じ文字を使う',
  },
  twice: {
    t: '2けたの数を2回くり返した4けたの数', k: 101, len: 4, ok: (d) => d[0] === d[2] && d[1] === d[3], bad: '3838 のように、2けたの数を2回くり返した4けたの数を入れてください', ex: [3838, 1717, 5252, 9393],
    let: 'もとの2けたの数を $x$ とする。', cells: ['100x', 'x'], form: '100x+x', open: '100x+x',
    ng: [['$2x$', '「2回ならべる」のと「2倍する」のは、ちがうよ'], ['$x^2$', '2回かけるのではなくて、2回ならべるんだよ'], ['$10x+x$', '前の $x$ は、何けた左にずれている？']],
    desc: '前の $x$ は、2けた左にある。だから 100 倍',
  },
  six: {
    t: '3けたの数を2回くり返した6けたの数', k: 1001, len: 6, ok: (d) => d[0] === d[3] && d[1] === d[4] && d[2] === d[5], bad: '358358 のように、3けたの数を2回くり返した6けたの数を入れてください', ex: [358358, 271271, 604604, 125125],
    let: 'もとの3けたの数を $x$ とする。', cells: ['1000x', 'x'], form: '1000x+x', open: '1000x+x',
    ng: [['$2x$', '「2回ならべる」のと「2倍する」のは、ちがうよ'], ['$100x+x$', '前の $x$ は、何けた左にずれている？'], ['$x^2$', '2回かけるのではなくて、2回ならべるんだよ']],
    desc: '前の $x$ は、3けた左にある。だから 1000 倍',
  },
};
function madeJob(id: MadeId, v: number): Job {
  const D = MADE[id];
  const six = id === 'six';
  const d = digs(v);
  if (d.length !== D.len || !D.ok(d)) throw new UserError(D.bad);
  const NAMES = ['千の位', '百の位', '十の位', '一の位'];
  const half = id === 'twice' || six;
  const P: Pen[] = ['a', 'c'];
  const penAt = (c: string): Pen => (c.includes('+') ? 'd' : c.includes('b') ? 'c' : 'a');
  const cells = (row: string[]): { v: string; pen: Pen; bold: boolean }[] => row.map((s, i) => ({ v: s, pen: half ? P[i] : penAt(D.cells[i]), bold: true }));
  const heads = half ? [`"前の${D.len / 2}けた"`, `"うしろの${D.len / 2}けた"`] : NAMES.slice(4 - D.len);
  const numCells = half ? [String(v).slice(0, D.len / 2), String(v).slice(D.len / 2)] : d.map(String);
  const p = sumBits([{ s: 1, ts: termsOf(D.open) }]);
  const ex = [v, ...D.ex.filter((x) => x !== v)].slice(0, 3);
  const o = { rowH: 40, size: 18 };
  const f0 = tab([heads, cells(numCells)], `${v} を位ごとに分けた表`, o),
    f1 = tab([heads, cells(half ? ['x', 'x'] : D.cells)], '位の数を文字にした表', o),
    f2 = tab([heads, cells(half ? D.cells : D.cells.map((c, i) => { const w = 10 ** (D.len - 1 - i); return w === 1 ? c : c.length > 1 ? `${w}(${c})` : `${w}${c}`; }))], '位の大きさをかけた表', { rowH: 40, size: 16 });
  /* 計算に入ってからの表：同じ文字の項を、たてにそろえて集める → くくる形で書きなおす */
  const vsM = [...new Set(p.flatMap((t) => Object.keys(t.m)))];
  const col = (mul: boolean): Scene => {
    const pn2 = (x: string): Pen => (x === 'b' ? 'c' : 'a');
    const rowsN = half ? heads : NAMES.slice(4 - D.len);
    const parts = half ? D.cells.map((c) => [c]) : D.cells.map((c, i) => [...c].filter((ch) => vsM.includes(ch)).map((ch) => { const w = 10 ** (D.len - 1 - i); return w === 1 ? ch : `${w}${ch}`; }));
    const tot = vsM.map((x) => p.find((t) => t.m[x])!).map((t, i) => ({ v: mul ? `${D.k}×${t.c.n / D.k === 1 ? '' : t.c.n / D.k}${vsM[i]}` : mxOf([t]), pen: pn2(vsM[i]), bold: true, fill: (mul ? 'c' : 'd') as Pen }));
    return tab([['', ...vsM.map((x) => `"${x} の項"`)], ...parts.map((r, i) => [rowsN[i], ...vsM.map((x) => { const c = r.find((y) => y.endsWith(x)); return c ? { v: c, pen: pn2(x), bold: true } : null; })]), [mul ? `"${D.k} でくくる"` : '合計', ...tot]], mul ? `${D.k} をかけた形に書きなおした表` : '同じ文字の項を、たてに集めた表', { rowH: 27, head: 'both' });
  };
  const is = six ? '7 でも 11 でも 13 でもわりきれる数' : multi(D.k);
  const what = D.t.startsWith('1331') ? '左右が同じ4けたの数' : D.t;
  return {
    text: `${what}は、何の倍数？`,
    ask: { text: six ? `$${v}$ のように、${what}は、7 でも 11 でも 13 でもわりきれる。\nそのわけを、文字を使って説明しよう。` : `$${v}$ のように、${what}は、いつでもどんな数の倍数になるか。\n文字を使って説明しよう。` },
    start: six ? 'わりきれるわけを、文字で説明する' : '何の倍数になるかを、文字で説明する',
    solve() {
      const b = steps(),
        S = new Shiki(b);
      b.start(calc0(`${v}`), { label: '問題を読む', goal: '数の作り方を、つかむ', desc: id === 'mid' ? `$${d[0]}+${d[2]}=${d[1]}$ が、真ん中の位の数になっている` : id === 'same' ? `どの位の数字も $${d[0]}$` : half ? `$${numCells[0]}$ を、2回ならべた数` : `千の位と一の位が $${d[0]}$、百の位と十の位が $${d[1]}$`, fig: f0 });
      S.example(six ? [`${v}÷7=${v / 7}`, `${v}÷11=${v / 11}`, `${v}÷13=${v / 13}`] : ex.map((x) => `${x}=${D.k}×${x / D.k}`), {
        label: '例で調べる',
        desc: six ? '7 でも 11 でも 13 でも、わりきれた' : `どれも、${D.k} でわりきれる`,
        quiz: six
          ? chooseVal(`$${v}÷7$ は？`, `$${v / 7}$`, [[`$${v / 7 + 10}$`, '十の位を、計算しなおそう'], [`$${v / 7 - 100}$`, '百の位を、計算しなおそう']])
          : choose(`$${ex.join(', ')}$ に、共通するのは？`, multi(D.k), mulNg(ex, D.k, [2, 5, 9, 10, 4, 7])),
        why: whyExample(),
      });
      S.letters([D.let, `この数は、$${D.form}$ と表せる。`], { goal: '位の数字を、文字で表す', desc: D.desc, quiz: choose('この数を表す式は、どれ？', `$${D.form}$`, D.ng), fig: f1, why: half ? why(`なぜ、前の x は ${six ? 1000 : 100} 倍なの？`, `前の $x$ のうしろには、数字が${D.len / 2}つある。${D.len / 2}けた左にあるから、${six ? 1000 : 100} 倍の大きさになる。`, [{ lines: [calc0(`${v}=${numCells[0]}${'0'.repeat(D.len / 2)}+${numCells[1]}`), calc0(`${v}=${six ? 1000 : 100}×${numCells[0]}+${Number(numCells[1])}`)], note: '前とうしろに分けて、たし算で書く' }]) : whyPlace(3, 5) });
      if (id === 'mid') {
        b.add([say('この式を計算すると、'), calc0('&x{100a}+10(&x{a}+&y{b})+&y{b}'), calc('&x{100a}&x{+10a}&y{+10b}&y{+b}')], { label: 'かっこをはずす', goal: '分配法則で、かっこをはずす', desc: '10 を、$a$ にも $b$ にもかける', quiz: chooseVal('$10(a+b)$ のかっこをはずすと？', '$10a+10b$', [['$10a+b$', '10 は、うしろの $b$ にもかけよう'], ['$10ab$', '$a+b$ は、$ab$ とはちがうよ'], ['$10a×10b$', 'かっこの中は、たし算だよ']]), fig: f2, fresh: true });
        S.A.push(say('この式を計算すると、'), calc0(D.form), calc(D.open));
      } else {
        b.add([say('この式を計算すると、'), calc0(D.form)], { label: '式を書く', goal: '1つの式にまとめる準備をする', desc: '位の大きさをかけた数を、全部たす', fig: f2, fresh: true });
        S.A.push(say('この式を計算すると、'), calc0(D.form));
      }
      S.simplify([{ s: 1, ts: termsOf(D.open) }], { fig: col(false), desc: `同じ文字の項をまとめると、$${mxOf(p)}$`, why: p.length > 1 ? undefined : null, ng: p.length === 1 ? [[`$${D.k - 1}${id === 'same' ? 'a' : 'x'}$`, `$${id === 'same' ? 'a' : 'x'}$ は、1個分だよ。係数の 1 をわすれずにたそう`]] : [] });
      if (six) {
        b.add([calc0('1001=7×11×13'), calc0('1001x=7×11×13×x')], {
          label: '1001を分ける', goal: '1001 を、かけ算の形にする', desc: '$7×11=77$、$77×13=1001$。1001 は、3つの素数の積になっている',
          quiz: chooseVal('$1001$ を、素数のかけ算で表すと？', '$7×11×13$', [['$3×7×11×13$', '$7×11×13$ だけで、いくつになる？'], ['$7×11×11$', '計算して、1001 になるか、たしかめよう'], ['$9×11×13$', '9 は素数ではないよ。計算もたしかめよう']]),
          why: why('なぜ、1001 が大事なの？', '3けたの数を2回ならべると、いつでも「もとの数の 1001 倍」になる。だから、1001 をわりきる数で、かならずわりきれる。', [{ lines: [calc0(`${v}=1001×${v / 1001}`), calc0(`${v}=7×11×13×${v / 1001}`)], note: '7、11、13 で順にわると、もとの3けたの数にもどる' }]),
          fresh: true,
        });
        S.A.push(calc('7×11×13×x'));
        const l = [say('$x$ は整数だから、'), say('この数は、7 でも 11 でも 13 でもわりきれる。')];
        S.A.push(...l);
        b.add(l, { label: '結論を書く', goal: 'わりきれるわけを、言葉で書く', desc: '$7×$（整数）、$11×$（整数）、$13×$（整数）の、どの形にも書ける', quiz: choose('わりきれるといえるのは、なぜ？', '7×11×13×(整数) の形だから', [['358358 でためして、わりきれたから', '1つの例だけでは、ほかの数のことは分からないよ'], ['6けたの数だから', '6けたでも、7 でわりきれない数はたくさんあるよ']]), fresh: true });
        b.add(S.A, { label: '答案にまとめる', goal: 'テストに書く形に、つなげて書く', desc: '「文字で表す → 計算 → 理由 → 結論」の順', why: whySheet(), fresh: true });
        return b.done({ answer: '7 でも 11 でも 13 でもわりきれる', check: `$${v}$ を 7、11、13 で順にわると、$${v / 7}$ → $${v / 77}$ → $${v / 1001}$。もとの3けたの数にもどる！`, doneGoal: '数のふしぎを、説明できた！' });
      }
      const ins = S.factor(p, D.k, { figm: col(true), ng: p.length === 1 ? [] : undefined });
      S.conclude({ inner: ins, k: D.k, is, what, ends: `${is}になる`, ...(p.length === 1 ? { full: `${D.k}${ins}` } : {}) });
      S.sheet({ what, ends: `${is}になる`, wrong: [[`$${ins}$ は、${is}になる`, `$${ins}$ は、ただの整数だよ`], [`$${v}$ だけが、${is}になる`, '文字で表したから、ほかの数でも成り立つよ']] });
      const t = D.ex.find((x) => !ex.includes(x))!;
      return b.done({
        answer: `${is}になる`,
        check: `例に出ていない $${t}$ でも試すと、$${t}÷${D.k}=${t / D.k}$。たしかに、わりきれる。${id === 'same' ? '\n$111=3×37$ だから、3の倍数でも、37の倍数でもある。' : ''}`,
        doneGoal: '「いつでも」といえた！',
      });
    },
  };
}

/* ---- 倍数の見分け方 ---- */

function divJob(v: number, by: 3 | 9 | 4): Job {
  const d = digs(v),
    n = d.length;
  const W = d.map((_, i) => 10 ** (n - 1 - i));
  const s = d.reduce((a, b) => a + b, 0);
  const low = v % 100;
  const key = by === 4 ? low : s;
  const yes = v % by === 0;
  const L = ['a', 'b', 'c', 'd'].slice(0, n);
  const q1 = (x: number): string => (x === 1 ? '' : `${x}`);
  const alt = `${v} の、位ごとのタイル`;
  const f = (k: 0 | 1 | 2): Scene => placeTiles(d, k, by, alt);
  const sum = d.join('+');
  const kn = n === 3 ? '3けた' : '4けた';
  const e0 = L.map((x, i) => (W[i] === 1 ? x : `${W[i]}${x}`)).join('+');
  const inL = by === 4 ? L.slice(0, n - 2).map((x, i) => `${W[i] / 4}${x}`).join('+') : L.slice(0, n - 1).map((x, i) => ((W[i] - 1) / by === 1 ? x : `${(W[i] - 1) / by}${x}`)).join('+');
  const tailL = by === 4 ? `(10${L[n - 2]}+${L[n - 1]})` : `(${L.join('+')})`;
  const hi = d.slice(0, n - 1);
  const mulL = `${by}${/\+/.test(inL) ? `(${inL})` : `×${inL}`}`;
  return {
    text: `${v}は${by}の倍数？（見分け方）`,
    ask: { text: `$${v}$ が${by}の倍数かどうかを、${by === 4 ? '下2けた' : '各位の数の和'}で見分けよう。\nそれで見分けられるわけも、説明しよう。` },
    start: '見分け方と、そのわけを知る',
    solve() {
      const b = steps();
      b.start(calc0(`${v}`), { label: '問題を読む', goal: '数を、位ごとに分けて見る', desc: `タイルは、位の数字の数だけある`, fig: f(0) });
      const e1 = d.map((x, i) => (W[i] === 1 ? `${x}` : `${W[i]}×${x}`)).join('+');
      b.add(calc0(`${v}=${e1}`), { label: '位ごとに分ける', goal: '位の大きさ × 位の数字 で書く', desc: '100 が何個、10 が何個、と見る', quiz: chooseVal(`$${v}$ を、位ごとに分けると？`, `$${e1}$`, [[`$${sum}$`, 'それは、位の数字をたした数だね'], [`$${d.map((x, i) => (W[i] === 1 ? `${x}` : `${W[i] / 10}×${x}`)).join('+')}$`, '計算して、もとの数になるか、たしかめよう']]), why: whyPlace(3, 5), fresh: true });
      if (by === 4) {
        const up = d.slice(0, n - 2);
        b.add(calc0(`${v}=${up.map((x, i) => `#a{4×${W[i] / 4}×${x}}`).join('+')}+#b{${low}}`), {
          label: '100を4でくくる', goal: '4 でわりきれる部分を、さがす', desc: `$100=4×25$${n === 4 ? '、$1000=4×250$' : ''}。百の位から上は、いつでも4の倍数`,
          quiz: choose('$100$ は、4の倍数？', '4の倍数（$4×25$）', [['4の倍数ではない', '$100÷4$ を計算してみよう'], ['4の倍数のときと、そうでないときがある', '100 は、いつも同じ数だよ']]),
          why: why('なぜ、下2けただけでいいの？', '百の位から上は、100 のかたまり。100 は 4 でわりきれるから、わりきれるかどうかは、残った下2けたで決まる。', [{ lines: [calc0(`${v}=#a{${v - low}}+#b{${low}}`), calc0(`#a{${v - low}}=4×${(v - low) / 4}`)], note: `青い部分は、4 でわりきれる。だいだいの $${low}$ だけを調べればよい` }]), fig: f(1), fresh: true,
        });
      } else {
        const e2 = d.map((x, i) => (W[i] === 1 ? `${x}` : `(${W[i] - 1}+1)×${x}`)).join('+');
        b.add(n === 4 ? [calc0(`${v}=(999+1)×${d[0]}+(99+1)×${d[1]}`), calc0(`"　　　"+(9+1)×${d[2]}+${d[3]}`)] : calc0(`${v}=${e2}`), { label: '99と1に分ける', goal: `${by} でわりきれる部分を、とり出す`, desc: `${n === 4 ? '$1000=999+1$、' : ''}$100=99+1$、$10=9+1$ と見る。${n === 4 ? '999 や ' : ''}99 や 9 は、${by}の倍数`, quiz: choose(`$100$ に近くて、${by} でわりきれる数は？`, '$99$', [['$100$', `$100÷${by}$ は、わりきれるかな？`], ['$98$', `$98÷${by}$ は、わりきれるかな？`]]), why: why('なぜ、99 と 1 に分けるの？', `99 も 9 も、${by} でわりきれる。わりきれる部分を先に分けておけば、残りの小さい数だけを調べればよくなる。`, [{ lines: [calc0(`99=${by}×${99 / by}`), calc0(`9=${by}×${9 / by}`)], note: `99 や 9 が何個あっても、${by}の倍数` }]), fig: f(1), fresh: true });
        b.add([calc0(`${v}=#a{${hi.map((x, i) => `${W[i] - 1}×${x}`).join('+')}}`), calc0(`"　　　"+#b{(${sum})}`)], {
          label: '1だけを集める', goal: '残った 1 を、全部集める', desc: `1 のタイルは、位の数字と同じ数だけ残る。集めると $${sum}=${s}$`,
          quiz: chooseVal('1 のタイルを全部集めると、何個？', `$${sum}$`, [[`$${hi.join('+')}$`, '一の位のタイルも、わすれずに数えよう'], [`$${d.join('×')}$`, 'タイルを集めるから、たし算だよ'], [`$${v}$`, '99 や 9 の部分は、もう分けたよ']]),
          fig: f(2), fresh: true,
        });
      }
      const word = by === 4 ? '下2けた' : '各位の数の和';
      b.add(by === 4 ? calc0(`${low}${yes ? `=4×${low / 4}` : `÷4=${Math.floor(low / 4)} " 余り "${low % 4}`}`) : [calc0(`${sum}=${s}`), calc0(yes ? `${s}=${by}×${s / by}` : `${s}÷${by}=${Math.floor(s / by)} " 余り "${s % by}`)], {
        label: '残りを調べる', goal: `残った部分が、${by}の倍数か調べる`, desc: `${word}の $${key}$ は、${by} で${yes ? 'わりきれる' : `わりきれない。余りは $${key % by}$`}`,
        quiz: choose(`$${key}$ は、${by}の倍数？`, yes ? `${by}の倍数` : `${by}の倍数ではない`, [[yes ? `${by}の倍数ではない` : `${by}の倍数`, `$${key}÷${by}$ を、計算してみよう`]]),
        why: why('なぜ、残りだけで決まるの？', `${by}の倍数に、${by}の倍数をたすと、${by}の倍数。だから、残りが${by}の倍数なら、全体も${by}の倍数になる。`, [{ lines: [calc0(`${v}=#a{${v - key}}+#b{${key}}`), calc0(`#a{${v - key}}=${by}×${(v - key) / by}`)], note: yes ? `$${key}$ も${by}の倍数だから、全体も${by}の倍数` : `$${key}$ が ${by} でわりきれないから、全体もわりきれない` }]), fresh: true,
      });
      /* ここから、どんな数でも同じことがいえるのを、文字で示す。数のときと同じ分け方を、1手ずつ */
      const l1 = [say(`${kn}の自然数の各位の数を、上の位から $${L.join(', ')}$ とすると、この数は、`), calc0(e0)];
      const A = [...l1];
      b.add(l1, { label: '文字で表す', goal: 'どんな数でも使えることを、文字で示す', desc: '（位の大きさ）×（位の数字）を、全部たした式', fig: f(0), quiz: choose(`$${L.join(', ')}$ を使って、この数を表すと？`, `$${e0}$`, [[`$${L.join('+')}$`, 'それは、位の数字をたした数だね'], [`$${L.join('')}$`, `文字をならべると、$${L.join('×')}$ という意味になるよ`]]), fresh: true });
      b.group({
        label: '同じように分ける', goal: `${by} でわりきれる部分を、とり出す`, desc: `$${v}$ のときと同じ分け方で、${by}×(整数) の部分と、残りに分ける`,
        quiz: choose(`${by} でくくれないで残るのは、どれ？`, `$${tailL.slice(1, -1)}$`, [by === 4 ? [`$${L.join('+')}$`, '十の位の数字には、10 がかかっているよ'] : [`$${L[n - 1]}$`, '100 から 99 をとった残りの 1 も、数えよう'], [`$${inL}$`, `それは、${by} をかけてある部分だよ`]]),
      });
      if (by === 4) {
        b.step(calc(`${L.slice(0, n - 2).map((x, i) => `#a{4×${W[i] / 4}${x}}`).join('+')}+#b{${tailL}}`), { label: '100を4でくくる', desc: `$100=4×25$${n === 4 ? '、$1000=4×250$' : ''}。下2けたは、そのまま残す`, fig: f(1) });
        if (n === 4) b.step(calc(`#a{${mulL}}+#b{${tailL}}`), { label: '4でくくる', desc: '共通の $4$ を、かっこの外に出す' });
      } else {
        const ys = L.slice(0, n - 1);
        b.step(calc(`${ys.map((x, i) => `(${W[i] - 1}+1)${x}`).join('+')}+${L[n - 1]}`), { label: '99と1に分ける', desc: `${n === 4 ? '$1000=999+1$、' : ''}$100=99+1$、$10=9+1$`, fig: f(1) });
        b.step(calc(`#a{${ys.map((x, i) => `${W[i] - 1}${x}`).join('+')}}+#b{${tailL}}`), { label: '1の分を集める', desc: `かっこをはずすと、$${ys.join('$、$')}$ が1つずつ残る。一の位の $${L[n - 1]}$ と、いっしょに集める`, fig: f(2) });
        b.step(calc(`#a{${mulL}}+#b{${tailL}}`), { label: `${by}でくくる`, desc: `${ys.map((x, i) => `$${W[i] - 1}${x}=${by}×${q1((W[i] - 1) / by)}${x}$`).join('、')}` });
      }
      A.push(calc(`${mulL}+${tailL}`));
      const l2 = [say(`$${inL}$ は整数だから、$${mulL}$ は${by}の倍数。`), say(`したがって、${word}が${by}の倍数なら、もとの数も${by}の倍数になる。`)];
      A.push(...l2);
      b.add(l2, { label: '言葉で結ぶ', goal: '見分け方が正しいわけを、言葉で書く', desc: `残った部分が${by}の倍数でなければ、もとの数も${by}の倍数ではない`, quiz: choose(`もとの数が${by}の倍数になるのは、どんなとき？`, `${word}が${by}の倍数のとき`, [[`一の位の数が${by}の倍数のとき`, `$1${by}$ は、${by} でわりきれるかな？`], ['いつでも', `残った部分が、${by} でわりきれないときは？`]]), fresh: true });
      b.add(A, { label: '答案にまとめる', goal: 'テストに書く形に、つなげて書く', desc: '「文字で表す → 計算 → 理由 → 結論」の順', why: whySheet(), fresh: true });
      return b.done({ answer: `${by}の倍数${yes ? 'である' : 'ではない'}（${word}は $${key}$）`, check: `わり算でたしかめると、$${v}÷${by}=${Math.floor(v / by)}$${yes ? '。たしかに、わりきれる' : ` 余り $${v % by}$。${word}を ${by} でわった余りとも、同じになっている`}。`, doneGoal: '見分け方のわけまで、分かった！' });
    },
  };
}

const LEN = (v: Vals, i: number, n: number, name = '例の数'): number => {
  const x = rInt(v.f[i], name, { min: 0, max: 999999 });
  if (String(x).length !== n) throw new UserError(`${name}は、${n}けたの自然数にしてください`);
  return x;
};
export const DIGS: Part[] = [
  {
    kind: {
      k: 'dig',
      name: '位を入れかえた数',
      group: 'けたの数',
      sub: '35 と 53 の和は、何の倍数？',
      form: '{a}の自然数（例 {0}）と、\n{b}の\n{c}は、どんな数？',
      f: [{ name: '例の数', ops: '', size: 'm' }],
      o: [
        { name: 'けた数', items: [{ v: 'd2', t: '2けた' }, { v: 'd3', t: '3けた' }] },
        { name: 'もう1つの数', items: [{ v: 'swap', t: '両はしの位を入れかえた数' }, { v: 'dsum', t: '各位の数の和' }, { v: 'rot', t: '百の位を右はしに移した数' }] },
        { name: '計算', items: [{ v: 'add', t: '和' }, { v: 'sub', t: '差' }] },
      ],
      ex: [vals('dig', [35], ['d2', 'swap', 'add']), vals('dig', [72], ['d2', 'swap', 'sub']), vals('dig', [725], ['d3', 'swap', 'sub']), vals('dig', [46], ['d2', 'dsum', 'sub']), vals('dig', [352], ['d3', 'dsum', 'sub']), vals('dig', [531], ['d3', 'rot', 'sub'])],
      note: '差は、もとの数から、もう1つの数をひく',
    },
    read(v) {
      const three = rOpt(v, 0, ['d2', 'd3']) === 'd3',
        w = rOpt(v, 1, ['swap', 'dsum', 'rot']),
        add = rOpt(v, 2, ['add', 'sub']) === 'add';
      const x = LEN(v, 0, three ? 3 : 2);
      if (w === 'rot' && !three) throw new UserError('2けたの数には、百の位がありません。「3けた」にするか、「入れかえた数」をえらんでください');
      if (add && (three || w === 'dsum')) throw new UserError('この和には、いつでも成り立つ倍数がありません。「差」をえらんでください');
      return digJob(w === 'swap' ? (three ? 'swap3sub' : add ? 'swap2add' : 'swap2sub') : w === 'dsum' ? (three ? 'ds3' : 'ds2') : 'rot3', x);
    },
  },
  {
    kind: {
      k: 'made',
      name: '決まった作り方の数',
      group: 'けたの数',
      sub: '253、777、358358 など',
      form: '{a}\n（例 {0}）は、\nいつでも何の倍数？',
      f: [{ name: '例の数', ops: '', size: 'm' }],
      o: [{ name: '数の作り方', items: (Object.keys(MADE) as MadeId[]).map((v) => ({ v, t: MADE[v].t })) }],
      ex: [vals('made', [253], ['mid']), vals('made', [777], ['same']), vals('made', [358358], ['six']), vals('made', [2772], ['pal']), vals('made', [3838], ['twice'])],
    },
    read: (v) => madeJob(rOpt(v, 0, Object.keys(MADE) as MadeId[]), rInt(v.f[0], '例の数', { min: 100, max: 999999 })),
  },
  {
    kind: {
      k: 'div',
      name: '倍数の見分け方',
      group: 'けたの数',
      sub: '各位の数の和・下2けた',
      form: '{0} は、{a}の倍数？\n見分け方と、そのわけ',
      f: [{ name: '調べる数', ops: '', size: 'm' }],
      o: [{ name: '何の倍数', items: [{ v: 'n3', t: '3' }, { v: 'n9', t: '9' }, { v: 'n4', t: '4' }] }],
      ex: [vals('div', [582], ['n3']), vals('div', [4736], ['n9']), vals('div', [1936], ['n4'])],
      note: '3けたか4けたの数を入れる',
    },
    read(v) {
      const x = rInt(v.f[0], '調べる数', { min: 0, max: 999999 });
      if (x < 100 || x > 9999) throw new UserError('調べる数は、3けたか4けたの自然数にしてください');
      return divJob(x, ({ n3: 3, n9: 9, n4: 4 } as const)[rOpt(v, 0, ['n3', 'n9', 'n4'])]);
    },
  },
];
