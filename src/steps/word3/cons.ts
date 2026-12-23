/* 数の問題①：連続する2つの数・連続する3つの数。
 *   上の段に数のカード（x → x+1）、下の段に「2乗の和」なら正方形、「積」なら長方形、「積は和より…大きい」なら帯をかく。 */
import { UserError } from '../../core/step.ts';
import type { El, Pen, Scene } from '../../figure/scene.ts';
import { bars, boxAt, chain, sheet, type Block } from '../../figure/story.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import { Quad } from '../../kit/quad.ts';
import { Story, name } from '../../kit/story.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { pMx } from '../../math/num.ts';
import { approx, askAns, askE, askQ, isInt, lab, plus, side, solvePick, stamp, whyPick, type Rt, type Word } from './word.ts';

type Sort = 'nat' | 'int' | 'even' | 'odd';
const SORT: Record<Sort, { name: string; d: number }> = { nat: { name: '自然数', d: 1 }, int: { name: '整数', d: 1 }, even: { name: '正の偶数', d: 2 }, odd: { name: '正の奇数', d: 2 } };
type Cond2 = 'sq' | 'mul' | 'more';
type Cond3 = 'sq' | 'ends' | 'low' | 'py';
type Cond = Cond2 | Cond3;

interface Cons {
  n: 2 | 3;
  sort: Sort;
  cond: Cond;
  N: number;
}

/* ---- 図 ---- */

interface FigIn {
  p: Cons;
  /** 数のカードの中身（null は「？」） */
  cards: (string | null)[];
  /** 下の段の図の中身。null なら、まだ式が入っていない */
  parts: string[] | null;
  hot?: boolean;
  /** 解を入れてみたとき */
  ok?: boolean;
}
/** カードと正方形の色。x とおく数を、いつも青にする（3つのときは、まん中。条件が low のときだけ、いちばん小さい数を x とおく） */
const pens = (p: Cons): Pen[] => (p.n === 2 ? ['a', 'c'] : p.cond === 'low' ? ['a', 'c', 'd'] : ['c', 'a', 'd']);
/** 正方形をならべた図。2乗 ＝ 正方形の面積 */
function squares(y: number, p: Cons, parts: string[] | null, hot: boolean): Block {
  const S = p.n === 2 ? [82, 94] : [60, 69, 78],
    max = Math.max(...S),
    gap = 24,
    rhs = p.cond === 'py' ? '' : `=${p.N}`,
    all = S.reduce((a, b) => a + b, 0) + gap * (p.n - 1) + (rhs ? 58 : 0);
  let x = (327 - all) / 2;
  const els: El[] = [];
  S.forEach((s, i) => {
    els.push(boxAt(`q${i}`, x, y + max - s, s, s, { pen: pens(p)[i], fill: hot ? 0.26 : 0.14, enter: 'none', ...(hot ? { hot: true } : {}) }));
    els.push(lab(`qt${i}`, x + s / 2, y + max - s / 2, parts ? parts[i] : '？', { size: p.n === 2 ? 16 : 13.5, ...(parts ? {} : { pen: 'g' }) }));
    x += s;
    if (i < p.n - 1) els.push(lab(`qo${i}`, x + gap / 2, y + max - 32, p.cond === 'py' && i === 1 ? '=' : '+', { size: 18, bold: true }));
    x += i < p.n - 1 ? gap : 0;
  });
  if (rhs) els.push(lab('rhs', x + 8, y + max - 32, rhs, { size: 17, bold: true, pen: 'b', anchor: 'l' }));
  return { els, h: y + max + 4 };
}
/** 長方形の図。積 ＝ 長方形の面積 */
function rectBlock(y: number, p: Cons, cards: (string | null)[], parts: string[] | null, hot: boolean): Block {
  const box = [92, y + 20, 122, 78] as const;
  const last = cards.length - 1;
  return {
    els: [
      boxAt('q0', ...box, { pen: 'd', fill: hot ? 0.26 : 0.14, enter: 'none', ...(hot ? { hot: true } : {}) }),
      side('ql', 'l', box, cards[0] ?? '？', { pen: 'a', off: 12 }),
      side('qu', 't', box, cards[last] ?? '？', { pen: last === 2 ? 'd' : 'c', off: 12 }),
      lab('qt0', box[0] + box[2] / 2, box[1] + box[3] / 2, parts ? parts[0] : '？', { size: 15.5, ...(parts ? {} : { pen: 'g' }) }),
      lab('rhs', box[0] + box[2] + 14, box[1] + box[3] / 2, `=${p.N}`, { size: 17, bold: true, pen: 'b', anchor: 'l' }),
    ],
    h: y + 102,
  };
}
function fig({ p, cards, parts, hot = false, ok }: FigIn): Scene {
  const d = SORT[p.sort].d,
    known = cards.every((c) => c !== null);
  const alt = `連続する${p.n}つの${SORT[p.sort].name}のカード。となりの数は ${d} 大きい。${ok === undefined ? (known ? 'カードに x の式が入っている' : 'まだ分からないカードは ？') : ok ? '解を入れると、問題に合う' : '解を入れると、問題に合わない'}`;
  return sheet(
    alt,
    [
      () => {
        const c = chain(
          'c',
          cards.map((v, i) => ({ v, pen: ok === false ? 'e' : v === null ? 'g' : pens(p)[i], hot: ok !== undefined })),
          Array.from({ length: p.n - 1 }, () => `+${d}`),
          { y: 2, w: 74, h: 36, gap: 46 },
        );
        return ok === undefined ? c : { els: [...c.els, stamp(p.n === 2 ? 292 : 300, c.h + 10, ok, { size: 13.5 })], h: c.h };
      },
      (y) => {
        if (p.cond === 'sq' || p.cond === 'py') return squares(y + 12, p, parts, hot);
        if (p.cond === 'mul' || p.cond === 'ends') return rectBlock(y, p, cards, parts, hot);
        return bars(
          'b',
          [
            { name: '積', parts: [{ n: 100, v: parts ? parts[0] : '？', pen: 'd', ...(hot ? { hot: true } : {}) }] },
            { name: '和', parts: [{ n: 64, v: parts ? parts[1] : '？', pen: 'c' }, { n: 36, v: `${p.N}`, pen: 'b', dash: true }] },
          ],
          { y: y + 14, h: 34, gap: 14 },
        );
      },
    ],
    { min: 172 },
  );
}

/* ---- 解き方 ---- */

/** 数が、その種類の数か */
const fits = (sort: Sort, v: number): boolean => sort === 'int' || (v >= 1 && (sort === 'nat' || Math.abs(v % 2) === (sort === 'odd' ? 1 : 0)));

function solve(p: Cons) {
  const { n, sort, cond, N } = p,
    { name: nm, d } = SORT[sort],
    s = new Story();
  /* 3つの数では、まん中を x にすると、x−1 と x＋1 の ± が打ち消し合って、計算が軽くなる */
  const mid = n === 3 && cond !== 'low',
    off = n === 2 ? [0, d] : mid ? [-d, 0, d] : [0, d, 2 * d];
  const E = off.map((o) => plus('x', o));
  const what = n === 2 ? '小さいほうの数' : mid ? 'まん中の数' : 'いちばん小さい数';
  const P = (e: string): string => (e === 'x' ? 'x' : `(${e})`);
  const sum = E.map(P).join('+').replace(/^\(([^()]*)\)/, '$1');
  const prod = P(E[0]) + P(E[1]);
  const T: Record<Cond, { L: string; R: string; parts: string[]; same: string; desc: string }> = {
    sq: { L: E.map((e) => `${P(e)}^2`).join('+'), R: `${N}`, parts: E.map((e) => `${P(e)}^2`), same: '2乗の和', desc: `それぞれを2乗してからたすと、$${N}$ になる` },
    py: { L: `${P(E[0])}^2+x^2`, R: `${P(E[2] ?? 'x')}^2`, parts: E.map((e) => `${P(e)}^2`), same: 'いちばん大きい数の2乗', desc: '小さい2つの2乗の和が、いちばん大きい数の2乗に等しい' },
    mul: { L: prod, R: `${N}`, parts: [prod], same: '2つの数の積', desc: `2つの数をかけると、$${N}$ になる` },
    ends: { L: `${P(E[0])}${P(E[2] ?? 'x')}`, R: `${N}`, parts: [`${P(E[0])}${P(E[2] ?? 'x')}`], same: 'いちばん小さい数と大きい数の積', desc: `両はしの2つをかけると、$${N}$ になる` },
    more: { L: prod, R: `${sum}+${N}`, parts: [prod, sum], same: '2つの数の積', desc: `積は、和より $${N}$ 大きい。和に $${N}$ をたすと、積と等しくなる` },
    low: { L: prod, R: `${sum}+${N}`, parts: [prod, sum], same: '小さいほうの2つの積', desc: `積は、3つの和より $${N}$ 大きい。和に $${N}$ をたすと、積と等しくなる` },
  };
  const t = T[cond],
    none = E.map(() => null),
    atX = off.map((o) => (o === 0 ? 'x' : null));
  s.draw(fig({ p, cards: none, parts: null }), { desc: `連続する${nm}は、となりどうしが $${d}$ ちがう。いまは、どの数も分からない` });
  s.let(what, '', {
    fig: fig({ p, cards: atX, parts: null }),
    ng: [
      cond === 'py' ? null : [n === 2 ? (cond === 'sq' ? '2つの数の2乗の和' : '2つの数の積') : '3つの数の和', cond === 'sq' && n === 2 ? `$${N}$ と、もう分かっているよ` : '連続する数の1つを x にすると、のこりの数も x で書けるよ'],
      [n === 2 ? '2つの数の差' : 'となりの数との差', `連続する${nm}だから、差は $${d}$ と分かっているよ`],
      ['いくつ連続しているか', `${n}つと、問題に書いてあるよ`],
    ],
    why: mid
      ? why('なぜ、まん中の数を x にするの？', '前とうしろが $x-1$ と $x+1$ になって、計算のとちゅうで**打ち消し合う**から。', [
          { lines: ctr('(x-1)^2+x^2+(x+1)^2=3x^2+2'), note: 'まん中を $x$ にすると、$-2x$ と $+2x$ が消える' },
          { lines: ctr('x^2+(x+1)^2+(x+2)^2=3x^2+6x+5'), note: 'いちばん小さい数を $x$ にすると、$x$ の項がのこる。答えは同じ' },
        ])
      : why('ほかの数を x にしてもいいの？', 'よい。何を $x$ としたかを、**さいごまで覚えておけば**、答えは同じになる。', [{ text: `ここでは、${what}を $x$ とした。のこりの数は「$x$ に $${d}$ をたす」だけで書ける。` }], '答えるときは、$x$ が何だったかを見なおそう。'),
  });
  if (n === 2)
    s.put(name('大きいほうの数', E[1]), {
      label: 'もう1つの数を x で表す',
      goal: '大きいほうの数を、x の式で書く',
      desc: `となりの${nm}は、$${d}$ 大きい`,
      fig: fig({ p, cards: E, parts: null }),
      quiz: askE('大きいほうの数は、どれ？', E[1], [
        [d === 2 ? 'x+1' : 'x+2', d === 2 ? '$6$ の次の偶数は $8$、$7$ の次の奇数は $9$。いくつ大きいかな？' : `${nm}は、$1$ ずつ大きくなるよ`],
        [`x-${d}`, 'それは、1つ前の数だよ'],
        ['2x', '「次の数」は、2倍ではなく、たし算で書くよ'],
      ]),
      why: why(`なぜ $${d}$ をたすの？`, d === 1 ? '連続する数は、**1 ずつ**大きくなるから。' : `${sort === 'even' ? '偶数' : '奇数'}は、**1つおき**にならぶから、次の数は $2$ 大きい。`, [{ lines: ctr(d === 1 ? '5、6' : sort === 'even' ? '6、8' : '7、9'), note: `どこをとっても、差は $${d}$` }]),
    });
  else
    s.put(ctr(E.join('、')), {
      label: 'のこりの2つを x で表す',
      goal: 'あとの2つの数を、x の式で書く',
      desc: mid ? '1つ前は $1$ をひいて $x-1$、1つあとは $1$ をたして $x+1$' : '$1$ ずつ大きくなるので、$x+1$ と $x+2$',
      fig: fig({ p, cards: E, parts: null }),
      quiz: askE('連続する3つの数は、どれ？', E.join('、'), [
        [mid ? 'x、x+1、x+2' : 'x-1、x、x+1', mid ? 'それだと、$x$ がいちばん小さい数になっているよ' : 'それだと、$x$ がまん中の数になっているよ'],
        ['x、2x、3x', '連続する数は、$1$ ずつ大きくなるよ。かけ算ではないね'],
        ['x-2、x、x+2', 'となりの数との差は、いくつかな？'],
      ]),
      why: why('3つとも x で書くのは、なぜ？', '文字が**1つだけ**なら、方程式1つで求められるから。', [{ lines: ctr(mid ? '4、5、6' : '5、6、7'), note: mid ? '$x=5$ なら、前が $5-1$、あとが $5+1$' : '$x=5$ なら、次が $5+1$、その次が $5+2$' }]),
    });
  const eqMx = `${t.L}=${t.R}`;
  const linSum = `${E.join('+')}=${N}`;
  const NG: Record<Cond, [string, string][]> = {
    sq: [
      [`(${E.join('+')})^2=${N}`, 'それは「和の2乗」。先に1つずつ2乗して、あとからたすよ'],
      [n === 2 ? `x^2+x+${d}^2=${N}` : `x^2-1+x^2+x^2+1=${N}`, `$${E[1] === 'x' ? E[2] : E[1]}$ の**全体**を2乗するから、かっこがいるよ`],
      [linSum, '2乗をわすれているよ'],
    ],
    py: [
      [`(x-1)^2+x^2+(x+1)^2=0`, '3つの和ではないよ。「いちばん大きい数の2乗」と等しいのは、どれとどれの和かな？'],
      ['(x-1)+x=(x+1)', '2乗をわすれているよ'],
      ['(x-1)^2+(x+1)^2=x^2', '$x$ は、まん中の数だよ。いちばん大きい数はどれかな？'],
    ],
    mul: [
      [linSum, '「積」は、かけ算の答えだよ'],
      [`x^2+${d}=${N}`, `$${E[1]}$ の**全体**をかけるから、かっこがいるよ`],
      [`x^2+(${E[1]})^2=${N}`, 'それは「2乗の和」だよ'],
    ],
    ends: [
      [`x(x+1)=${N}`, 'それは、まん中と大きい数の積。かけるのは、両はしの2つだよ'],
      [`(x-1)+(x+1)=${N}`, '「積」は、かけ算の答えだよ'],
      [`x^2+1=${N}`, '$(x-1)(x+1)$ を計算してみよう。符号はどうなるかな？'],
    ],
    more: [
      [`${prod}+${N}=${sum}`, '大きいのは、積のほうだよ。小さいほうにたすと等しくなるね'],
      [`${prod}=${N}`, `$${N}$ は積ではなく、積と和の「差」だよ`],
      [`${prod}=${sum}`, `このままだと、積のほうが $${N}$ 大きいよ`],
    ],
    low: [
      [`${prod}+${N}=${sum}`, '大きいのは、積のほうだよ。小さいほうにたすと等しくなるね'],
      [`${prod}=x+(x+1)+${N}`, '和は、3つの数ぜんぶの和だよ'],
      [`${prod}=${N}`, `$${N}$ は積ではなく、積と和の「差」だよ`],
    ],
  };
  const eqLine: Line = eq(t.L, t.R);
  s.equate(eqLine, {
    same: t.same,
    desc: t.desc,
    fig: fig({ p, cards: E, parts: t.parts, hot: true }),
    quiz: askQ(eqMx, NG[cond]),
    why:
      cond === 'sq' || cond === 'py'
        ? why('「2乗の和」と「和の2乗」は、どうちがうの？', '**先にすることが、先に書いてある**。2乗の和は、2乗してからたす。', [
            { lines: ctr('3^2+4^2=9+16=25'), note: '2乗の和。正方形を2つかいて、面積をたす' },
            { lines: ctr('(3+4)^2=7^2=49'), note: '和の2乗。たしてから、大きな正方形を1つかく' },
          ])
        : cond === 'more' || cond === 'low'
          ? why(`$${N}$ は、どちらにたすの？`, `「積は、和より $${N}$ 大きい」は、**積 ＝ 和 ＋ ${N}**。`, [{ fig: fig({ p, cards: E, parts: t.parts, hot: true }), note: `短いほうの帯に $${N}$ をつぎたすと、長さがそろう` }], '小さいほうにたすか、大きいほうからひくと、等しくなる。')
          : why('なぜ、かっこがいるの？', `$${E[0] === 'x' ? E[1] : E[0]}$ は、**まとめて1つの数**。その全体にかけるから。`, [{ lines: ctr('5×(5+1)=5×6=30'), note: 'かっこがあると、$5$ に $6$ をかける' }, { lines: ctr('5×5+1=26'), note: 'かっこが無いと、$1$ には $5$ がかからない' }]),
  });
  const vOf = (r: Rt): string[] => off.map((o) => r.lin(1, o));
  const nums = (r: Rt): number[] => off.map((o) => Math.round(r.v) + o);
  const c = (v: number): string => pMx(v);
  const test = (r: Rt): Line[] => {
    const a = nums(r);
    const total = (b: number[]): string => b.map((v, i) => (i ? c(v) : `${v}`)).join('+');
    if (cond === 'sq') return [ctr(`${a.map((v) => `${c(v)}^2`).join('+')}=${a.map((v) => v * v).join('+')}`), ctr(`=${N}`)];
    if (cond === 'py') return [ctr(`${c(a[0])}^2+${c(a[1])}^2=${a[0] ** 2 + a[1] ** 2}`), ctr(`${c(a[2])}^2=${a[2] ** 2}`)];
    if (cond === 'mul') return [ctr(`${a[0]}×${c(a[1])}=${N}`)];
    if (cond === 'ends') return [ctr(`${a[0]}×${c(a[2])}=${N}`)];
    return [ctr(`"積 "${a[0]}×${c(a[1])}=${a[0] * a[1]}`), ctr(`"和 "${total(a)}=${a.reduce((x, y) => x + y, 0)}`)];
  };
  const q = new Quad(t.L, t.R);
  const good = solvePick(s, q, {
    what,
    judge: (r) => {
      const shown = vOf(r);
      const parts = !isInt(r) ? null : cond === 'sq' || cond === 'py' ? nums(r).map((v) => `${v * v}`) : cond === 'mul' ? [`${nums(r)[0] * nums(r)[1]}`] : cond === 'ends' ? [`${nums(r)[0] * nums(r)[2]}`] : [`${nums(r)[0] * nums(r)[1]}`, `${nums(r).reduce((a, b) => a + b, 0)}`];
      const f = (ok: boolean): Scene => fig({ p, cards: shown, parts, ok });
      if (!isInt(r)) return { ok: false, say: `$${r.mx}$${approx(r.mx, r.v)}は、整数ではない`, hint: `${nm}になるかな？`, fig: f(false) };
      const a = nums(r),
        badOne = a.find((v) => !fits(sort, v));
      if (badOne === undefined) return { ok: true, say: `${n}つとも${nm}で、問題の文にも合う`, lines: test(r), fig: f(true) };
      const why1 = badOne < 1 ? (badOne < 0 ? `$${badOne}$ は負の数だから、${nm}ではない` : `$0$ は、${nm}ではない`) : `$${badOne}$ は${badOne % 2 ? '奇数' : '偶数'}だから、${nm}ではない`;
      return { ok: false, say: why1, hint: `問題は「連続する${n}つの${nm}」。${n}つの数を書き出して、${nm}かどうか見てみよう`, fig: f(false) };
    },
    why:
      sort === 'int'
        ? why('負の数も、答えにしていいの？', '問題に「**整数**」と書いてあるから、負の整数や $0$ もよい。', [{ lines: ctr('"… −3、−2、−1、0、1、2、3 …"'), note: '整数は、左右にずっとつづいている' }, { text: `「自然数」と書いてあれば、$1$ 以上の整数だけ。**問題の言葉**で、答えの数が変わる。` }], '「負の数は、いつも捨てる」と決めつけない。')
        : whyPick(`問題に「**${nm}**」と書いてあるから、その仲間の数だけが答えになる。`, [{ lines: ctr(sort === 'nat' ? '1、2、3、4、…' : sort === 'even' ? '2、4、6、8、…' : '1、3、5、7、…'), note: `${nm}は、この数たち。$0$ や負の数は入らない` }]),
    both: '整数には、負の数や $0$ も入るよ。もう1つの解も、入れてみよう',
  });
  const set = (r: Rt): string => vOf(r).map((v) => `$${v}$`).join(' と ').replace(/ と (?=.* と )/, '、');
  if (!good.length) {
    return s.none(`そのような${nm}は無い`, { desc: `どの解も、連続する${n}つの${nm}にならない`, check: noneCheck(p, off) });
  }
  const ans = good.map(set).join('、または\n');
  const x0 = good[good.length - 1],
    a = nums(x0);
  s.answer(ans, {
    desc: good.length === 2 ? `$x$ は${what}。1つの解から、${n}つの数が1組できる` : n === 2 ? `$x$ は${what}。大きいほうは $${plus(x0.mx, d)}=${a[1]}$` : `$x$ は${what}だった。のこりの2つも答える`,
    quiz: askAns(
      ans.replace('\n', ''),
      good.length === 2
        ? [
            [set(x0), 'もう1つの解からできる組も、問題に合ったよ'],
            [`$${good[0].mx}$ と $${x0.mx}$`, `それは $x$ の値。どちらの解からも、連続する${n}つの数ができるよ`],
            [set(good[0]), 'もう1つの解からできる組も、問題に合ったよ'],
          ]
        : [
            [`$${x0.mx}$`, `きかれているのは、連続する${n}つの数。のこりの数も答えよう`],
            [a.map((v) => `$${v + (mid ? d : -d)}$`).join(' と ').replace(/ と (?=.* と )/, '、'), `$x$ は${what}だよ`],
            [a.map((_, i) => `$${a[0] + (mid ? d : 0) + i * (d === 1 ? 2 : 1)}$`).join(' と ').replace(/ と (?=.* と )/, '、'), `となりどうしの差は、$${d}$ だよ`],
          ],
    ),
  });
  const r = x0.v;
  const chk: Record<Cond, string> = {
    sq: `だいたいの大きさでも見てみよう。$${N}÷${n}$ は、およそ $${Math.round(N / n)}$。2乗してそれに近い数は $${Math.abs(a[Math.floor(n / 2)])}$ くらい。答えと合う。`,
    py: a[1] === 0 ? '$(-1)^2+0^2=1$、$1^2=1$ で等しい。$3^2+4^2=25$、$5^2=25$ も等しい。' : '差でも見てみよう。$5^2-4^2=25-16=9$ で、のこりの数の2乗 $3^2$ と等しい。',
    mul: `$${Math.floor(Math.abs(r))}^2=${Math.floor(Math.abs(r)) ** 2}$ と $${Math.floor(Math.abs(r)) + d}^2=${(Math.floor(Math.abs(r)) + d) ** 2}$ の間に $${N}$ がある。だから、この2つの数でよい。`,
    ends: `まん中の数の2乗は $${pMx(a[1])}^2=${a[1] ** 2}$。両はしの積 $${N}$ は、それより $1$ 小さい。$(x-1)(x+1)=x^2-1$ と合う。`,
    more: `差を出してみる。$${a[0] * a[1]}-${pMx(a[0] + a[1])}=${N}$。問題の文と合う。`,
    low: `差を出してみる。$${a[0] * a[1]}-${pMx(a[0] + a[1] + a[2])}=${N}$。問題の文と合う。`,
  };
  return s.done({ check: chk[cond] });
}

/** 答えが無いときの確かめ：1つずつ大きくしていくと、どことどこの間を通りすぎるかを、数で見せる */
function noneCheck({ sort, cond, N }: Cons, off: number[]): string {
  if (sort === 'int' || cond === 'py') return `いろいろな整数を入れてみても、ちょうど合う所が無い。${sort === 'int' ? '$0$ や、負の数でも同じ。' : ''}`;
  const base = off[0],
    set = (a: number): number[] => off.map((o) => a + o - base),
    val = (a: number): number => {
      const v = set(a);
      return cond === 'sq' ? v.reduce((t, x) => t + x * x, 0) : cond === 'mul' ? v[0] * v[1] : cond === 'ends' ? v[0] * v[2] : v[0] * v[1] - v.reduce((t, x) => t + x, 0);
    },
    show = (a: number): string => set(a).map((x) => `$${x}$`).join('、'),
    step = sort === 'nat' ? 1 : 2,
    what = cond === 'sq' ? '2乗の和' : cond === 'mul' || cond === 'ends' ? '積' : '積と和の差';
  let a = sort === 'even' ? 2 : 1;
  if (val(a) > N) return `いちばん小さい ${show(a)} でも、${what}は $${val(a)}$。$${N}$ は、それより小さい。`;
  while (val(a + step) <= N) a += step;
  return `${show(a)} なら${what}は $${val(a)}$、${show(a + step)} なら $${val(a + step)}$。$${N}$ は、その間にある。`;
}

/* ---- 入力と出題 ---- */

const TOP = 1000000;
const sentence = ({ n, cond, N }: Cons): string =>
  ({
    sq: `${n === 2 ? 'それぞれの2乗の和' : '3つの数の2乗の和'}は $${N}$。`,
    mul: `2つの数の積は $${N}$。`,
    more: `2つの数の積は、2つの数の和より $${N}$ 大きい。`,
    ends: `いちばん小さい数と、いちばん大きい数の積は $${N}$。`,
    low: `小さいほうの2つの数の積は、3つの数の和より $${N}$ 大きい。`,
    py: 'いちばん大きい数の2乗は、のこりの2つの数の2乗の和に等しい。',
  })[cond];
const title = ({ n, sort, cond, N }: Cons): string => `連続する${n}つの${SORT[sort].name}：${{ sq: `2乗の和が${N}`, mul: `積が${N}`, more: `積が和より${N}大きい`, ends: `両はしの積が${N}`, low: `小さい2つの積が和より${N}大きい`, py: '大きい数の2乗が、のこりの2乗の和' }[cond]}`;

/** 答えになる数の組から、問題の数を作る */
const numOf = (cond: Cond, a: number[]): number => {
  const sum = a.reduce((x, y) => x + y, 0);
  return cond === 'sq' ? a.reduce((x, y) => x + y * y, 0) : cond === 'mul' ? a[0] * a[1] : cond === 'ends' ? a[0] * a[2] : a[0] * a[1] - sum;
};

export const cons: Word<Cons> = {
  kind: {
    k: 'cons',
    name: '連続する2つの数',
    group: '数の問題',
    sub: '2乗の和や、積が分かっている',
    form: '連続する2つの{a}がある。\n{b} {0} 。\n2つの数は？',
    f: [{ name: '分かっている数', ops: '', size: 'm' }],
    o: [
      /* 4つをならべると、はばのせまいスマホでカードからはみ出す。例をつけて長くし、選択メニューで出す */
      { name: '数の種類', items: (['nat', 'int', 'even', 'odd'] as const).map((v) => ({ v, t: SORT[v].name + { nat: '', int: '', even: '（2、4、6…）', odd: '（1、3、5…）' }[v] })) },
      {
        name: '分かっていること',
        items: [
          { v: 'sq', t: '2乗の和は' },
          { v: 'mul', t: '積は' },
          { v: 'more', t: '積から和をひくと' },
        ],
      },
    ],
    ex: [vals('cons', [85], ['nat', 'sq']), vals('cons', [56], ['int', 'mul']), vals('cons', [19], ['nat', 'more']), vals('cons', [100], ['even', 'sq'])],
  },
  make: (t) => {
    const cond = t.pick(['sq', 'sq', 'mul', 'more'] as const),
      sort = t.pick(cond === 'mul' ? (['nat', 'int', 'even', 'odd'] as const) : (['nat', 'nat', 'int'] as const)),
      d = SORT[sort].d;
    const x = sort === 'even' ? 2 * t.ri(2, 6) : sort === 'odd' ? 2 * t.ri(1, 6) + 1 : t.ri(cond === 'more' ? 4 : 3, 11);
    return vals('cons', [numOf(cond, [x, x + d])], [sort, cond]);
  },
  read: (v) => ({ n: 2, sort: rOpt(v, 0, ['nat', 'int', 'even', 'odd'] as const), cond: rOpt(v, 1, ['sq', 'mul', 'more'] as const), N: rInt(v.f[0], '分かっている数', { min: 0, max: TOP }) }),
  text: title,
  ask: (p) => `連続する2つの${SORT[p.sort].name}がある。${sentence(p)}この2つの数を求めよう。`,
  start: (p) => `連続する2つの${SORT[p.sort].name}を求める`,
  solve,
};

export const cons3: Word<Cons> = {
  kind: {
    k: 'cons3',
    name: '連続する3つの数',
    group: '数の問題',
    sub: 'まん中の数を x にする',
    form: '連続する3つの{a}がある。\n{b} {0} 。\n3つの数は？',
    f: [{ name: '分かっている数', ops: '', size: 'm' }],
    o: [
      { name: '数の種類', items: (['nat', 'int'] as const).map((v) => ({ v, t: SORT[v].name })) },
      {
        name: '分かっていること',
        items: [
          { v: 'sq', t: '2乗の和は' },
          { v: 'ends', t: 'いちばん小さい数と大きい数の積は' },
          { v: 'low', t: '小さい2つの積から、3つの和をひくと' },
          { v: 'py', t: '最大の数の2乗が、のこりの2乗の和に等しい' },
        ],
      },
    ],
    ex: [vals('cons3', [50], ['nat', 'sq']), vals('cons3', [48], ['int', 'ends']), vals('cons3', [21], ['nat', 'low']), vals('cons3', [''], ['int', 'py'])],
    note: '「最大の数の2乗が…」をえらんだときは、数の欄は、空のままでよい',
  },
  make: (t) => {
    const cond = t.pick(['sq', 'sq', 'sq', 'ends', 'ends', 'low', 'low', 'py'] as const),
      sort = t.pick(['nat', 'int'] as const);
    if (cond === 'py') return vals('cons3', [''], [sort, cond]);
    const x = t.ri(cond === 'low' ? 5 : 2, 10);
    return vals('cons3', [numOf(cond, [x, x + 1, x + 2])], [sort, cond]);
  },
  read: (v) => {
    const sort = rOpt(v, 0, ['nat', 'int'] as const),
      cond = rOpt(v, 1, ['sq', 'ends', 'low', 'py'] as const);
    if (cond !== 'py' && !v.f[0].length) throw new UserError('分かっている数を入れてください');
    return { n: 3, sort, cond, N: cond === 'py' ? 0 : rInt(v.f[0], '分かっている数', { min: 0, max: TOP }) };
  },
  text: title,
  ask: (p) => `連続する3つの${SORT[p.sort].name}がある。${sentence(p)}この3つの数を求めよう。`,
  start: (p) => `連続する3つの${SORT[p.sort].name}を求める`,
  solve,
};
