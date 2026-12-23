/* 数量を文字で表す（2けた・3けたの整数、偶数・奇数、あまりのある整数、図形の長さと面積、円、ならべた棒）。画面には依存しない。 */
import { why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq } from './lines.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { boxAt, arc, circ, dotp, poly, seg, txt, type El, type P2, type Scene } from './el.ts';
import { at, brace, hue, PW, sheet, tile, type Block } from './figs.ts';
import { amt, letter, needLetter, solveQty, steps, twoLetters, type Amt, type Env, type Mod } from './flow.ts';
import { F, NOTE } from './qty1.ts';
import { Q, qdiv } from './rat.ts';
import { err } from './tree.ts';
import { nMx } from '../../math/num.ts';

/* ---- 位の数で表す ---- */

interface Digit {
  h: Amt | null;
  a: Amt;
  b: Amt;
  env: Env;
}
/** 100 の板・10 の棒・1 のつぶが、位の数だけある図 */
function placeFig(p: Digit, st: number): Scene {
  const cols = [...(p.h ? [{ id: 'h', v: 100, a: p.h, t: '百の位', w: 46, hh: 58, pen: 'd' as const }] : []), { id: 't', v: 10, a: p.a, t: '十の位', w: 15, hh: 58, pen: 'a' as const }, { id: 'o', v: 1, a: p.b, t: '一の位', w: 13, hh: 13, pen: 'b' as const }];
  const W = PW / cols.length;
  const block = (y: number): Block => {
    const els: El[] = [];
    cols.forEach((c, i) => {
      const cx = W * i + W / 2,
        big = c.v === 100;
      els.push(txt(`${c.id}n`, at(cx, y + 9), `${c.t}が ${hue(c.a.mx)}`, { size: 14, bold: true }));
      const xs = big ? [-28, 28] : [-26, -6, 34];
      xs.forEach((dx, j) => els.push(boxAt(`${c.id}${j}`, cx + dx - c.w / 2, y + 28 + (58 - c.hh), c.w, c.hh, { pen: c.pen, fill: 0.18, w: 1.6 })));
      els.push(txt(`${c.id}d`, at(big ? cx : cx + 14, y + 58), big ? '…' : '…', { size: 16, pen: 'g' }));
      els.push(txt(`${c.id}k`, at(cx, y + 101), st < 2 ? `${c.v}が ${hue(c.a.mx)}個` : c.v === 1 ? hue(c.a.mx) : `#b{${c.v}}×${hue(c.a.mx)}`, { size: 15, bold: st >= 2, pen: c.pen }));
      if (i) els.push(txt(`p${i}`, at(W * i, y + 58), '+', { size: 18, bold: true }));
    });
    return { els, h: y + 112 };
  };
  return sheet('位の数だけ、100・10・1 のかたまりがある図', [block]);
}
export const digit: Mod<Digit> = {
  kind: {
    k: 'digit',
    name: 'けたの多い整数',
    group: '整数',
    sub: '十の位が x、一の位が y の数',
    form: '百の位 {0}、十の位 {1}、一の位 {2} の整数',
    f: [F('百の位'), F('十の位'), F('一の位')],
    ex: [vals('digit', ['', 'x', 'y']), vals('digit', ['', 'a', '5']), vals('digit', ['a', 'b', 'c'])],
    note: '2けたの整数なら、百の位は空のままでよい',
  },
  make(t) {
    const [p, q] = twoLetters(t);
    return t.pick([() => vals('digit', ['', p, q]), () => vals('digit', ['', p, t.ri(1, 9)]), () => vals('digit', ['', t.ri(1, 9), p]), () => vals('digit', ['a', 'b', 'c']), () => vals('digit', [p, t.ri(0, 9), q])])();
  },
  read(v) {
    const env: Env = {};
    const o = { int: true, max: 9 };
    const h = v.f[0].length ? amt(v.f[0], '百の位', env, 4, o) : null,
      a = amt(v.f[1], '十の位', env, 7, { ...o, zero: !!h }),
      b = amt(v.f[2], '一の位', env, 3, { ...o, zero: true });
    const all = h ? [h, a, b] : [a, b];
    needLetter(all);
    if (all.some((x) => !x.q && x.mx.length > 1)) throw err('位の数は、文字1つか、0〜9 の数にしてください');
    return { h, a, b, env };
  },
  text: ({ h, a, b }) => `${h ? `百の位が${h.mx}、` : ''}十の位が${a.mx}、一の位が${b.mx}の整数`,
  ask: ({ h, a, b }) => `${h ? `百の位が ${h.t}、` : ''}十の位が ${a.t}、一の位が ${b.t} の、${h ? 3 : 2}けたの整数を、文字の式で表そう。`,
  start: ({ h }) => `${h ? 3 : 2}けたの整数を、文字の式で表す`,
  solve(p) {
    const { h, a, b, env } = p;
    const ex = h ? '473=100×4+10×7+3' : '73=10×7+3';
    const expr = `${h ? `100×${h.mx}+` : ''}10×${a.mx}+${b.mx}`.replace(/\+0$/, '').replace(/\+10×0/, '');
    const glue = `${h ? h.mx : ''}${a.mx}${b.mx}`;
    return solveQty({
      what: `${h ? 3 : 2}けたの整数`,
      env,
      unit: '',
      fig: (st) => placeFig(p, st),
      look: h ? '100 のかたまり、10 のかたまり、1 のつぶが、いくつずつあるかを見る' : '10 のかたまりと、1 のつぶが、いくつずつあるかを見る',
      words: h ? '100×百の位+10×十の位+一の位' : '10×十の位+一の位',
      wordsDesc: `位の数は「${h ? '100 や 10' : '10'} が何個あるか」を表している`,
      wordsNg: h ? [['百の位+十の位+一の位', '百の位の 1 は、100 を表しているよ'], ['100×百の位+十の位+一の位', '十の位の 1 は、10 を表しているよ'], ['百の位×十の位×一の位', 'かけ合わせても、もとの整数にはならないよ']] : [['十の位+一の位', '十の位の 1 は、10 を表しているよ'], ['十の位×一の位', 'かけ合わせても、もとの整数にはならないよ'], ['10×十の位×一の位', '一の位は、たし算でつけ加えるよ']],
      wordsWhy: why(`なぜ、${h ? 'abc' : 'xy'} と書いてはいけないの？`, '文字式では、くっつけて書くと、かけ算の意味になる。', [{ lines: [ctr(ex)], note: '数のときは、位に分けると、この形になっている' }, { lines: [calc0('x=7, "　" y=3'.replace(', "　" ', '" 、 "')), calc0('xy=7×3=21'), calc0('10x+y=70+3=73')], note: '$xy$ は 21 になってしまう。73 を表すのは $10x+y$ のほう' }], '十の位の数は、**10 倍**してからたすよ。'),
      expr,
      exprDesc: `${h ? `百の位は ${h.t}、` : ''}十の位は ${a.t}、一の位は ${b.t}`,
      exprNg: [...(/^[a-z]+$/.test(glue) ? ([[glue, 'くっつけて書くと、かけ算の意味になってしまうよ']] as [string, string][]) : []), [`${h ? `${h.mx}+` : ''}${a.mx}+${b.mx}`, 'どの位の数かによって、大きさがちがうよ'], [`${h ? `100×${h.mx}+` : ''}${b.mx}×10+${a.mx}`, '10 倍するのは、十の位の数だよ']],
      note: '',
    });
  },
};

/* ---- 偶数・奇数・倍数・連続する整数 ---- */

type NK = 'even' | 'odd' | 'm3' | 'm4' | 'm5' | 'm6' | 'm7' | 'm8' | 'm9' | 'seq' | 'mid';
interface Sort {
  n: string;
  c: NK;
}
const SORT: Record<NK, string> = { even: '偶数', odd: '奇数', m3: '3 の倍数', m4: '4 の倍数', m5: '5 の倍数', m6: '6 の倍数', m7: '7 の倍数', m8: '8 の倍数', m9: '9 の倍数', seq: '連続する3つの整数', mid: '連続する3つの整数（まん中が文字）' };
/** 2個ずつの組と、あまりの1個 */
function pairFig(k: number, rest: number, n: string, st: number): Scene {
  const show = (y: number): Block => {
    const els: El[] = [];
    const w = 58,
      xs = [6, 70, 176],
      h = k > 4 ? 62 : 46;
    xs.forEach((x, i) => {
      els.push(boxAt(`g${i}`, x, y + 26, w, h, { pen: 'a', fill: 0.08, w: 1.6 }));
      if (k > 4) els.push(txt(`gt${i}`, at(x + w / 2, y + 26 + h / 2), `${k}個`, { size: 15, bold: true }));
      else for (let j = 0; j < k; j++) els.push(dotp(`g${i}d${j}`, at(x + w / 2 + (k === 2 ? (j ? 11 : -11) : k === 3 ? (j - 1) * 16 : (j % 2 ? 11 : -11)), y + 26 + h / 2 + (k === 4 ? (j > 1 ? 10 : -10) : 0)), { pen: 'a', r: 6 }));
    });
    els.push(txt('dd', at(152, y + 26 + h / 2), '…', { size: 20, pen: 'g', bold: true }));
    els.push(...brace('bb', 6, 234, y + 23, `${k}個の組が ${hue(n)}組`, { size: 14, pen: 'g' }));
    if (rest) {
      for (let j = 0; j < Math.min(rest, 8); j++) els.push(dotp(`r${j}`, at(262 + (j % 4) * 15, y + 26 + h / 2 + (j > 3 ? 8 : rest > 4 ? -8 : 0)), { pen: 'e', r: 6, hot: st >= 1 }));
      els.push(txt('rt', at(284, y + 26 + h + 13), rest === 1 ? '1個あまる' : `あまり ${rest}`, { size: 13, pen: 'e', bold: true }));
    }
    if (st >= 2) els.push(txt('tt', at(120, y + 26 + h + 15), `#b{${k}}×${hue(n)}`, { size: 16, bold: true }));
    return { els, h: y + 26 + h + 26 };
  };
  return sheet(`${k}個ずつの組が${n}組${rest ? `と、あまり${rest}` : ''}の図`, [show]);
}
/** となりあう3つの整数を、数直線に */
function seqFig(ls: [string, string, string], st: number): Scene {
  /* 1手めで求めるのは、まん中が文字なら左、はしが文字ならまん中。残りの1つは、問いが終わるまで「？」 */
  const first = ls[0].length === 1 ? 1 : 0;
  return sheet('数直線の上で、となりどうしの3つの整数', [
    (y) => {
      const Y = y + 62,
        xs = [74, 164, 254],
        els: El[] = [seg('ax', at(10, Y), at(PW - 8, Y), { w: 1.8, ends: '>' })];
      xs.forEach((x, i) => {
        els.push(seg(`k${i}`, at(x, Y - 6), at(x, Y + 6), { w: 1.8 }), dotp(`p${i}`, at(x, Y), { pen: i === 1 ? 'b' : 'a', r: 6 }));
        els.push(txt(`t${i}`, at(x, Y + 24), ls[i].length === 1 || st >= 2 || (st === 1 && i === first) ? hue(ls[i]) : '？', { size: 17, bold: true }));
        if (i) {
          els.push(...brace(`j${i}`, xs[i - 1] + 3, x - 3, Y - 12, '1 大きい', { size: 13, pen: 'g' }));
        }
      });
      return { els, h: Y + 38 };
    },
  ]);
}
export const sort: Mod<Sort> = {
  kind: {
    k: 'sort',
    name: '偶数・奇数・倍数',
    group: '整数',
    sub: 'n を整数として表す',
    form: '{0} を整数として、{a} を表す',
    f: [{ name: '文字', keys: ['n', 'm', 'x', 'a', 'k'], ops: '', size: 's' }],
    o: [{ name: 'どんな整数か', items: (Object.keys(SORT) as NK[]).map((v) => ({ v, t: SORT[v] })) }],
    ex: [vals('sort', ['n'], ['odd']), vals('sort', ['n'], ['m3']), vals('sort', ['n'], ['seq'])],
    note: '整数を表す文字を、1つ入れる',
  },
  make: (t) => vals('sort', [t.pick(['n', 'n', 'm', 'a'])], [t.pick(['even', 'odd', 'odd', 'm3', 'm5', 'm7', 'seq', 'mid'])]),
  read(v) {
    const c = rOpt(v, 0, Object.keys(SORT) as NK[]);
    if (!v.f[0].length) throw err('文字が空です。n のように、文字を1つ入れてください');
    const x = v.f[0][0];
    if (v.f[0].length !== 1 || x.t !== 'c' || !/^[a-z]$/.test(x.v)) throw err('整数を表す文字を、1つだけ入れてください（例：n）');
    return { n: x.v, c };
  },
  text: ({ n, c }) => `${n}を整数として、${SORT[c].replace(/ /g, '')}を表す`,
  ask: ({ n, c }) => (c === 'seq' ? `連続する3つの整数がある。いちばん小さい整数を $${n}$ として、3つの整数を文字の式で表そう。` : c === 'mid' ? `連続する3つの整数がある。まん中の整数を $${n}$ として、3つの整数を文字の式で表そう。` : `$${n}$ を整数とするとき、${SORT[c]}を、文字の式で表そう。`),
  start: ({ c }) => `${c === 'seq' || c === 'mid' ? '連続する3つの整数' : SORT[c]}を、文字の式で表す`,
  solve({ n, c }) {
    const env: Env = { [n]: Q(4) };
    if (c === 'seq' || c === 'mid') return solveSeq(n, c);
    const k = c === 'even' || c === 'odd' ? 2 : Number(c.slice(1)),
      odd = c === 'odd',
      nm = SORT[c];
    return solveQty({
      what: nm,
      env,
      unit: '',
      fig: (st) => pairFig(k, odd ? 1 : 0, n, st),
      look: odd ? '奇数は、2個ずつ組にすると、1個あまる数' : `${nm}は、${k}個ずつ組にすると、あまりなく分けられる数`,
      words: odd ? '2×整数+1' : `${k}×整数`,
      wordsQ: `${nm}は、どんな形の数？`,
      wordsDesc: odd ? '2個の組がいくつかと、あまりの1' : `${k}個の組が、いくつか`,
      wordsNg: odd ? [['整数+1', '整数に1をたすだけだと、偶数になることもあるよ'], ['2×整数', 'それは偶数。1個あまるはずだよ'], ['3×整数', '3 の倍数には、6 のような偶数もあるよ']] : [[`整数+${k}`, 'たし算では、倍数になるとはかぎらないよ'], [`整数÷${k}`, `${k}でわるのではなく、${k}個の組がいくつあるかを考えよう`], [`${k}×整数+1`, 'あまりは出ないはずだよ']],
      wordsWhy: why(
        odd ? '奇数は、なぜ 2n＋1 なの？' : `${nm.replace(/ /g, '')}は、なぜ ${k}n なの？`,
        odd ? '$2n$ はいつも偶数。それに 1 をたすと、いつも奇数になる。' : `${k} の倍数は、${k} に整数をかけてできる数。`,
        [
          { lines: [0, 1, 2, 3].map((x) => eq(`n=${x}`, `${k}×${x}${odd ? '+1' : ''}=${k * x + (odd ? 1 : 0)}`, '"→"')), note: `$n$ に整数を順に入れると、${nm}がならぶ` },
          { text: odd ? '$2n-1$ と書いてもよい。$n=1$ なら 1、$n=2$ なら 3 と、これも奇数がならぶ。' : `$n$ に入れるのは、**整数**。だから、問題の文に「$n$ を整数とするとき」と書いてある。` },
        ],
        odd ? '$n+1$ は、$n=3$ のとき 4 で偶数。いつも奇数になる形を考えよう。' : '0 も倍数。$n=0$ のとき 0 になるよ。',
      ),
      expr: odd ? `2×${n}+1` : `${k}×${n}`,
      exprDesc: `組の数を $${n}$ とする`,
      exprNg: odd ? [[`${n}+1`, `$${n}$ が 3 のとき 4。奇数にならないことがあるよ`], [`2×${n}`, '1個あまる分を、わすれないように'], [`2×(${n}+1)`, '組にできるので、これは偶数だよ']] : [[`${n}+${k}`, `$${n}$ が 1 のとき ${1 + k}。${nm}にならないことがあるよ`], [`${n}÷${k}`, `${k}個の組が $${n}$ 組、を式にしよう`], [`${k}×${n}+1`, 'これでは、1 あまってしまうよ']],
      note: odd ? `$2${n}-1$ と書いてもよい。` : '',
    });
  },
};
function solveSeq(n: string, c: 'seq' | 'mid') {
  const b = steps(),
    mid = c === 'mid';
  const L: [string, string, string] = mid ? [`${n}-1`, n, `${n}+1`] : [n, `${n}+1`, `${n}+2`];
  const w = why('連続する整数って、何？', '1 ずつふえて、となりあっている整数のこと。', [{ lines: [ctr(mid ? '4, "　" 5, "　" 6'.replace(/, "　" /g, '"、"') : '5"、"6"、"7')], note: mid ? 'まん中が 5 なら、前は $5-1$、次は $5+1$' : 'はじめが 5 なら、次は $5+1$、その次は $5+2$' }], `$${n}$、$2${n}$、$3${n}$ は、連続する整数ではないよ。$${n}$ が 5 なら、5、10、15 になってしまう。`);
  b.start([], { label: '図に整理する', desc: `連続する整数は、1 ずつふえていく。${mid ? 'まん中' : 'いちばん小さい数'}を $${n}$ とする`, goal: 'となりどうしの数の、ちがいを見る', fig: seqFig(L, 0) });
  const one = mid ? '前の整数' : '次の整数';
  b.add(eq(one, mid ? `#a{${n}}-1` : `#a{${n}}+1`), { label: `${one}を表す`, goal: `$${n}$ と、いくつちがうかを考える`.replace(/\$/g, ''), desc: mid ? `$${n}$ より 1 小さい` : `$${n}$ より 1 大きい`, why: w, fig: seqFig(L, 1), quiz: [{ q: `$${n}$ の、すぐ${mid ? '前' : '次'}の整数は？`, ok: mid ? `$${n}-1$` : `$${n}+1$`, ng: [{ a: `$2${n}$`, why: `$2${n}$ は、$${n}$ の 2 倍。となりの数ではないよ` }, { a: mid ? `$1-${n}$` : `$1${n}$`, why: '「1 ちがう」は、たし算やひき算で表すよ' }] }] });
  const two = mid ? '次の整数' : 'その次の整数';
  b.add([eq(one, mid ? `#a{${n}}-1` : `#a{${n}}+1`), eq(two, mid ? `#a{${n}}+1` : `#a{${n}}+2`)], { label: `${two}を表す`, goal: '残りの1つも、文字の式で表す', desc: mid ? `$${n}$ より 1 大きい` : `$${n}$ より 2 大きい。$${n}+1$ に、もう 1 たした数`, why: why('3つの和は、どうなる？', '連続する3つの整数の和は、まん中の数の 3 倍になる。', [{ lines: [calc0('5+6+7'), calc('18'), calc('6×3')], note: '小さい数の足りない 1 を、大きい数の多い 1 でうめると、3つとも同じになる' }]), quiz: [{ q: `${two}は、どれ？`, ok: mid ? `$${n}+1$` : `$${n}+2$`, ng: [{ a: mid ? `$${n}+2$` : `$${n}+3$`, why: '図で、いくつ右へ進むかを数えよう' }, { a: `$${mid ? 2 : 3}${n}$`, why: `$${n}$ の何倍かではなく、いくつ大きいかで考えよう` }] }], fig: seqFig(L, 2) });
  b.add(ctr(L.map((x) => x.replace(n, `#a{${n}}`)).join('"、 "')), { label: '3つをならべて答える', goal: '小さい順に、3つをならべる', desc: '1 ずつふえているので、連続する3つの整数', fig: seqFig(L, 2) });
  return b.done({ answer: L.map((x) => `$${x}$`).join('、'), check: `$${n}=5$ を入れると、${(mid ? [4, 5, 6] : [5, 6, 7]).join('、')}。たしかに連続する整数になる。`, doneGoal: '3つの整数を、文字の式で表せた！' });
}

/* ---- あまりのある整数 ---- */

interface Rem {
  d: Amt;
  q: Amt;
  r: Amt;
  env: Env;
}
export const remain: Mod<Rem> = {
  kind: {
    k: 'remain',
    name: 'あまりのある整数',
    group: '整数',
    sub: '3でわると商が a、あまり 2',
    form: '{0} でわると、商が {1} で、あまりが {2} になる整数',
    f: [F('わる数'), F('商'), F('あまり')],
    ex: [vals('remain', ['3', 'a', '2']), vals('remain', ['5', 'n', '1']), vals('remain', ['7', 'x', 'y'])],
    note: NOTE,
  },
  make(t) {
    const [p, q] = twoLetters(t);
    const d = t.ri(3, 9);
    return t.chance(0.75) ? vals('remain', [d, t.pick(['a', 'n', 'x']), t.ri(1, d - 1)]) : vals('remain', [d, p, q]);
  },
  read(v) {
    const env: Env = {};
    const d = amt(v.f[0], 'わる数', env, 7, { int: true, max: 999 }),
      q = amt(v.f[1], '商', env, 4, { int: true, max: 9999 }),
      r = amt(v.f[2], 'あまり', env, 2, { int: true, zero: true, max: 999 });
    needLetter([d, q, r]);
    if (d.n !== null && r.n !== null && r.n >= d.n) throw err('あまりは、わる数より小さい数にしてください');
    if (d.n === 1) throw err('わる数は、2 以上にしてください');
    if (r.n === 0) throw err('あまりが 0 のときは、倍数です。「偶数・奇数・倍数」の型で入れてください');
    return { d, q, r, env };
  },
  text: ({ d, q, r }) => `${d.mx}でわると商が${q.mx}、あまりが${r.mx}の整数`,
  ask: ({ d, q, r }) => `${d.t} でわると、商が ${q.t} で、あまりが ${r.t} になる整数を、文字の式で表そう。`,
  start: () => 'もとの整数を、文字の式で表す',
  solve({ d, q, r, env }) {
    const k = d.n ?? 3;
    return solveQty({
      what: 'もとの整数',
      env,
      unit: '',
      fig: (st) => (d.n !== null && r.n !== null ? pairFig(k, r.n, q.mx, st) : sheet('同じ大きさの組と、あまりの図', [(y) => ({ els: [...[0, 1].flatMap((i) => tile(`g${i}`, 4 + i * 66, y + 26, 62, 38, hue(d.mx), { size: 16 })), txt('dd', at(158, y + 45), '…', { size: 20, pen: 'g', bold: true }), ...tile('gz', 178, y + 26, 62, 38, hue(d.mx), { size: 16 }), ...brace('bb', 4, 240, y + 23, `${hue(q.mx)}組`, { size: 14 }), ...tile('rr', 256, y + 26, 60, 38, hue(r.mx), { size: 16, pen: 'e', hot: st >= 1 }), txt('rt', at(286, y + 78), 'あまり', { size: 13, pen: 'e', bold: true })], h: y + 90 })])),
      look: `${d.t} 個ずつの組が ${q.t} 組できて、${r.t} 個あまる`,
      words: 'わる数×商+あまり',
      wordsDesc: '組にした分に、あまりをたすと、もとの整数にもどる',
      wordsNg: [['わる数×商', 'あまりの分を、わすれないように'], ['わる数×商-あまり', 'あまりは、組の外に残っている分。ひくのではないよ'], ['わる数+商+あまり', '「何個ずつ」が「何組」だから、かけ算だよ']],
      wordsWhy: why('なぜ、かけてから、あまりをたすの？', '「もとの整数 ＝ わる数 × 商 ＋ あまり」。わり算のたしかめと同じ式。', [{ lines: [calc0('17÷3=5 "あまり" 2'), calc0('3×5+2=17')], note: '3 個の組が 5 組と、あまりが 2 個。合わせて 17' }], 'あまりは、わる数より小さい。3 でわったあまりは、0・1・2 のどれかだよ。'),
      expr: `${d.mx}×${q.mx}+${r.mx}`,
      exprDesc: `わる数は ${d.t}、商は ${q.t}、あまりは ${r.t}`,
      exprNg: [[`${d.mx}×${q.mx}-${r.mx}`, 'あまりは、たすよ'], [`${d.mx}×(${q.mx}+${r.mx})`, 'あまりは、組の中に入らないよ'], [`${q.mx}÷${d.mx}+${r.mx}`, '組にした分は、わる数 × 商 だよ']],
    });
  },
};

/* ---- 長方形・三角形 ---- */

interface Rect {
  a: Amt;
  b: Amt;
  c: string;
  env: Env;
}
export const xyFig = (els: El[], h: number, alt: string): Scene => sheet(alt, [() => ({ els, h })]);
export const pts = (a: [number, number][]): P2[] => a.map(([x, y]) => at(x, y));
export const rect: Mod<Rect> = {
  kind: {
    k: 'rect',
    name: '長方形',
    group: '図形',
    sub: '面積と、まわりの長さ',
    form: 'たて {0} cm、よこ {1} cm の長方形の {a}',
    f: [F('たて'), F('よこ')],
    o: [{ name: '求めるもの', items: [{ v: 'area', t: '面積' }, { v: 'peri', t: 'まわりの長さ' }] }],
    ex: [vals('rect', ['a', 'b'], ['peri']), vals('rect', ['5', 'x'], ['area']), vals('rect', ['x', 'x'], ['area'])],
    note: '正方形なら、たてとよこに同じ文字を入れる',
  },
  make(t) {
    const r = t.ri(0, 3),
      l = letter(t);
    return vals('rect', r === 0 ? [l, l] : r === 1 ? [t.ri(3, 9), l] : twoLetters(t), [t.pick(['area', 'peri', 'peri'])]);
  },
  read(v) {
    const env: Env = {},
      c = rOpt(v, 0, ['area', 'peri'] as const);
    const a = amt(v.f[0], 'たて', env, 3, { max: 9999 }),
      b = amt(v.f[1], 'よこ', env, 5, { max: 9999 });
    needLetter([a, b]);
    return { a, b, c, env };
  },
  text: ({ a, b, c }) => (a.mx === b.mx ? `1辺${a.mx}cmの正方形の${c === 'area' ? '面積' : 'まわりの長さ'}` : `たて${a.mx}cm、よこ${b.mx}cmの長方形の${c === 'area' ? '面積' : 'まわり'}`),
  ask: ({ a, b, c }) => (a.mx === b.mx ? `1辺が $${a.mx}'cm'$ の正方形がある。` : `たて $${a.mx}'cm'$、よこ $${b.mx}'cm'$ の長方形がある。`) + `${c === 'area' ? '面積' : 'まわりの長さ'}を、文字の式で表そう。`,
  start: ({ c }) => `${c === 'area' ? '面積' : 'まわりの長さ'}を、文字の式で表す`,
  solve({ a, b, c, env }) {
    const sq = a.mx === b.mx,
      area = c === 'area',
      A = a.mx;
    const W = sq ? 96 : 156,
      H = 96,
      x = (PW - W) / 2,
      y = 26;
    const fig = (st: number): Scene => {
      const on = st >= 1;
      const els: El[] = [boxAt('r', x, y, W, H, { pen: 'a', fill: area && on ? 0.2 : 0.02, line: false })];
      const s = (id: string, p: [number, number], q: [number, number], pen: 'a' | 'c'): El => seg(id, at(...p), at(...q), { pen, w: area ? 2.2 : 3.4, ...(!area && st === 1 ? { hot: true } : {}) });
      els.push(s('s1', [x, y], [x + W, y], 'c'), s('s2', [x + W, y], [x + W, y + H], 'a'), s('s3', [x + W, y + H], [x, y + H], 'c'), s('s4', [x, y + H], [x, y], 'a'));
      els.push(txt('l1', at(x - 26, y + H / 2), `${hue(a.mx)}'cm'`, { size: 15.5, pen: 'a', bold: true }), txt('l2', at(x + W / 2, y - 13), `${hue(b.mx)}'cm'`, { size: 15.5, pen: 'c', bold: true }));
      if (!area && on) els.push(txt('l3', at(x + W + 26, y + H / 2), `${hue(a.mx)}'cm'`, { size: 15.5, pen: 'a', bold: true }), txt('l4', at(x + W / 2, y + H + 14), `${hue(b.mx)}'cm'`, { size: 15.5, pen: 'c', bold: true }));
      if (area) els.push(txt('m', at(x + W / 2, y + H / 2), st < 2 ? '面積 ？' : hue(`${a.mx}×${b.mx}`), { size: 17, bold: true }));
      return xyFig(els, y + H + 26, `たて${a.mx}cm、よこ${b.mx}cmの四角形`);
    };
    return solveQty({
      what: area ? '面積' : 'まわりの長さ',
      env,
      unit: area ? "'cm'^2" : "'cm'",
      fig,
      look: sq ? '正方形は、4つの辺の長さが、ぜんぶ同じ' : area ? '長方形の面積は、たてとよこの長さで決まる' : '長方形は、向かい合う辺の長さが同じ。たてが2本、よこが2本',
      words: area ? (sq ? '1辺×1辺' : 'たて×よこ') : sq ? '1辺×4' : '(たて+よこ)×2',
      wordsDesc: area ? (sq ? '正方形の面積の公式' : '長方形の面積の公式') : sq ? '同じ長さの辺が、4本' : '「たて ＋ よこ」が、2組ある',
      wordsNg: area ? [[sq ? '1辺×4' : '(たて+よこ)×2', 'それは、まわりの長さだよ'], [sq ? '1辺+1辺' : 'たて+よこ', '面積は、かけ算で求めるよ']] : [[sq ? '1辺×1辺' : 'たて×よこ', 'それは面積。まわりの長さは、辺を全部たした長さだよ'], [sq ? '1辺×2' : 'たて+よこ', '辺は4本あるよ。図を1周してみよう'], [sq ? '1辺+4' : 'たて+よこ×2', 'たても、2本あるよ']],
      wordsWhy: area
        ? why('面積は、なぜたて × よこなの？', '1 cm² の正方形が、いくつならぶかを数えている。', [{ lines: [calc0('3×5'), calc('15')], note: 'たてに 3 個、よこに 5 列ならぶと、全部で 15 個' }], '面積の単位は $\'cm\'^2$、長さの単位は $\'cm\'$。まちがえないようにしよう。')
        : why('まわりの長さは、ほかの書き方もある？', '辺を1本ずつたしても、同じ長さになる。', [{ lines: sq ? [calc0(`${A}+${A}+${A}+${A}`), calc(`${A}×4`)] : [calc0(`${a.mx}+${b.mx}+${a.mx}+${b.mx}`), calc(`${a.mx}×2+${b.mx}×2`)], note: sq ? '同じ長さが4つ分' : `$(${a.mx}+${b.mx})×2$ と、同じ長さになる。どちらの形で答えてもよい` }], 'まわりの長さの単位は $\'cm\'$。$\'cm\'^2$ は、面積の単位だよ。'),
      expr: area ? `${a.mx}×${b.mx}` : sq ? `${a.mx}×4` : `(${a.mx}+${b.mx})×2`,
      exprDesc: sq ? `1辺の長さは ${a.t}` : `たては ${a.t}、よこは ${b.t}`,
      exprNg: area ? [[`(${a.mx}+${b.mx})×2`, 'それは、まわりの長さだよ'], [`${a.mx}+${b.mx}`, '面積は、かけ算で求めるよ']] : [[`${a.mx}×${b.mx}`, 'それは面積だよ'], [`${a.mx}+${b.mx}`, '辺は4本あるよ'], [`${a.mx}+${b.mx}×2`, '（ ）で先にたしてから、2 倍しよう']],
      note: !area && !sq ? '1本ずつたして $2×$たて $+2×$よこ の形で書いても、正しい。' : '',
    });
  },
};
const TRI: Record<string, string> = { tri: '三角形', para: '平行四辺形', rhom: 'ひし形' };
export const tri: Mod<Rect> = {
  kind: {
    k: 'tri',
    name: '三角形など',
    group: '図形',
    sub: '三角形・平行四辺形の面積',
    form: '底辺 {0} cm、高さ {1} cm の {a} の面積',
    f: [F('底辺'), F('高さ')],
    o: [{ name: '図形', items: [{ v: 'tri', t: '三角形' }, { v: 'para', t: '平行四辺形' }] }],
    ex: [vals('tri', ['a', 'h'], ['tri']), vals('tri', ['x', '6'], ['tri']), vals('tri', ['8', 'x'], ['para'])],
    note: NOTE,
  },
  make: (t) => (t.chance(0.5) ? vals('tri', [letter(t), t.ri(3, 9)], [t.pick(['tri', 'tri', 'para'])]) : vals('tri', ['a', 'h'], [t.pick(['tri', 'para'])])),
  read(v) {
    const env: Env = {},
      c = rOpt(v, 0, ['tri', 'para'] as const);
    const a = amt(v.f[0], '底辺', env, 6, { max: 9999 }),
      b = amt(v.f[1], '高さ', env, 4, { max: 9999 });
    needLetter([a, b]);
    return { a, b, c, env };
  },
  text: ({ a, b, c }) => `底辺${a.mx}cm、高さ${b.mx}cmの${TRI[c]}の面積`,
  ask: ({ a, b, c }) => `底辺 $${a.mx}'cm'$、高さ $${b.mx}'cm'$ の${TRI[c]}がある。面積を、文字の式で表そう。`,
  start: ({ c }) => `${TRI[c]}の面積を、文字の式で表す`,
  solve({ a, b, c, env }) {
    const T = c === 'tri';
    const fig = (st: number): Scene => {
      const x = 74,
        w = 150,
        y = 14,
        h = 96,
        k = 46;
      const els: El[] = [];
      const box: [number, number][] = [[x + k, y], [x + k + w, y], [x + w, y + h], [x, y + h]];
      els.push(poly('f', T ? pts([box[0], box[2], box[3]]) : pts(box), { pen: 'a', fill: st >= 1 ? 0.2 : 0.1, w: 2.4 }));
      if (T && st >= 1) els.push(poly('g', pts([box[0], box[1], box[2]]), { pen: 'g', fill: 0.05, dash: true, w: 1.5 }));
      els.push(seg('hh', at(x + k, y), at(x + k, y + h), { pen: 'c', w: 2, dash: true }), txt('ht', at(x + k + 26, y + h * 0.62), `${hue(b.mx)}'cm'`, { size: 15.5, pen: 'c', bold: true, box: true }), seg('bs', at(x, y + h), at(x + w, y + h), { pen: 'b', w: 3 }), txt('bt', at(x + w / 2, y + h + 15), `${hue(a.mx)}'cm'`, { size: 15.5, bold: true }));
      if (st >= 2) els.push(txt('ar', at(268, y + h + 15), hue(`${a.mx}×${b.mx}${T ? '÷2' : ''}`), { size: 16, bold: true, pen: 'a' }));
      return xyFig(els, y + h + 28, `底辺${a.mx}cm、高さ${b.mx}cmの${TRI[c]}`);
    };
    return solveQty({
      what: '面積',
      env,
      unit: "'cm'^2",
      fig,
      look: T ? '底辺と、高さに注目する。高さは、底辺に垂直な長さ' : '底辺と、高さに注目する。ななめの辺ではない',
      words: T ? '底辺×高さ÷2' : '底辺×高さ',
      wordsDesc: `${TRI[c]}の面積の公式`,
      wordsNg: [[T ? '底辺×高さ' : '底辺×高さ÷2', T ? 'それは、平行四辺形の面積だよ。三角形は、その半分' : '÷2 をするのは、三角形のとき'], ['(底辺+高さ)×2', '面積は、かけ算で求めるよ'], ['底辺+高さ', '面積は、かけ算で求めるよ']],
      wordsWhy: T
        ? why('三角形は、なぜ ÷2 をするの？', '同じ三角形を2つ合わせると、平行四辺形になる。だから、面積はその半分。', [{ fig: fig(1), note: 'うすい三角形と合わせると、平行四辺形' }, { lines: [calc0('6×4÷2'), calc('12')], note: '底辺 6 cm、高さ 4 cm なら 12 cm²' }], '÷2 をわすれやすい。図で「半分」を思い出そう。')
        : why('平行四辺形は、なぜ底辺 × 高さなの？', 'はしの三角形を切って動かすと、長方形になる。', [{ lines: [calc0('6×4'), calc('24')], note: '底辺 6 cm、高さ 4 cm の平行四辺形は、たて 4 cm、よこ 6 cm の長方形と同じ面積' }], 'ななめの辺の長さは、使わないよ。'),
      expr: `${a.mx}×${b.mx}${T ? '÷2' : ''}`,
      exprDesc: `底辺は ${a.t}、高さは ${b.t}`,
      exprNg: [[`${a.mx}×${b.mx}${T ? '' : '÷2'}`, T ? '三角形は、その半分だよ' : '÷2 をするのは、三角形のとき'], [`(${a.mx}+${b.mx})÷2`, '底辺と高さは、かけるよ'], [`${a.mx}×${b.mx}×2`, 'ことばの式と、見くらべてみよう']],
      note: T ? '$[1/2]$ を前に出して $[1/2]×$底辺 $×$高さ の形で書いてもよい。' : '',
    });
  },
};

/* ---- 円 ---- */

interface Circ {
  r: Amt;
  d: 'r' | 'd';
  sh: 'full' | 'half';
  c: 'len' | 'area';
  env: Env;
}
const wPi: Why = why(
  'π って、どんな数？',
  '円のまわりの長さは、どんな円でも、直径の約 3.14 倍。この決まった数を **π（パイ）** と書く。',
  [
    { lines: [ctr('π=3.14159…')], note: '小数にすると、どこまでも続く。だから、文字 $π$ で書く' },
    { lines: [eq('円周', '直径×π=2πr'), eq('面積', '半径×半径×π=πr^2')], note: '$r$ は半径。小学校の「× 3.14」の所が $π$ になっただけ' },
  ],
  '$2πr$ は長さ、$πr^2$ は面積。面積は、長さと長さをかけるので、$r$ が2回出てくるよ。',
);
export const circle: Mod<Circ> = {
  kind: {
    k: 'circle',
    name: '円',
    group: '図形',
    sub: '円周・面積・半円（π を使う）',
    form: '{a} {0} cm の {b} の {c}',
    f: [F('長さ', 's', ['r', 'x', 'a', 'd'])],
    o: [
      { name: '半径か直径か', items: [{ v: 'r', t: '半径' }, { v: 'd', t: '直径' }] },
      { name: '形', items: [{ v: 'full', t: '円' }, { v: 'half', t: '半円' }] },
      { name: '求めるもの', items: [{ v: 'len', t: 'まわりの長さ' }, { v: 'area', t: '面積' }] },
    ],
    ex: [vals('circle', ['r'], ['r', 'full', 'len']), vals('circle', ['10'], ['d', 'full', 'area']), vals('circle', ['r'], ['r', 'half', 'len'])],
    note: '円周率は $π$ で表す。長さは、数でも文字でもよい',
  },
  make: (t) => vals('circle', [t.pick(['r', 'r', 'a', 'x', String(t.ri(2, 9)), String(t.ri(2, 8) * 2)])], [t.pick(['r', 'r', 'd']), t.pick(['full', 'full', 'full', 'half']), t.pick(['len', 'area'])]),
  read(v) {
    const env: Env = {},
      d = rOpt(v, 0, ['r', 'd'] as const),
      sh = rOpt(v, 1, ['full', 'half'] as const),
      c = rOpt(v, 2, ['len', 'area'] as const);
    const r = amt(v.f[0], '長さ', env, 6, { max: 999 });
    /* たしかめで式に入れる、およその値（3.14） */
    env['π'] = Q(157, 50);
    return { r, d, sh, c, env };
  },
  text: ({ r, d, sh, c }) => `${d === 'r' ? '半径' : '直径'}${r.mx}cmの${sh === 'full' ? '円' : '半円'}の${c === 'len' ? 'まわりの長さ' : '面積'}`,
  ask: ({ r, d, sh, c }) => `${d === 'r' ? '半径' : '直径'} $${r.mx}'cm'$ の${sh === 'full' ? '円' : '半円'}がある。${c === 'len' ? 'まわりの長さ' : '面積'}を、$π$ を使って表そう。`,
  start: ({ c }) => `${c === 'len' ? 'まわりの長さ' : '面積'}を、π を使って表す`,
  solve({ r, d, sh, c, env }) {
    const half = sh === 'half',
      len = c === 'len',
      dia = d === 'd',
      U = len ? "'cm'" : "'cm'^2";
    const R = dia && !len ? (r.q ? nMx(qdiv(r.q, Q(2)), true) : null) : r.mx;
    const rm = R ?? `[${r.mx}/2]`;
    let expr = '',
      words = '';
    const fig = (st: number): Scene => {
      const cx = PW / 2,
        cy = half ? 104 : 78,
        k = half ? 88 : 66;
      const P = at(cx, cy);
      const els: El[] = [];
      const on = st >= 1;
      if (half) els.push(arc('c', P, k, 0, 180, { pen: 'a', w: len ? 3.4 : 2.4, ...(len && on ? { hot: true } : {}) }), poly('cf', [...Array.from({ length: 25 }, (_, i): P2 => [P[0] + k * Math.cos((i * Math.PI) / 24), P[1] + k * Math.sin((i * Math.PI) / 24)])], { pen: 'a', fill: len ? 0.06 : on ? 0.24 : 0.1, line: false }), seg('dm', at(cx - k, cy), at(cx + k, cy), { pen: 'b', w: len ? 3.4 : 2.2, ...(len && on ? { hot: true } : {}) }));
      else els.push(circ('c', P, k, { pen: 'a', fill: len ? 0.05 : on ? 0.24 : 0.1, w: len ? 3.4 : 2.4, ...(len && on ? { hot: true } : {}) }));
      els.push(dotp('o', P, { r: 3.5 }));
      if (dia && !half) els.push(seg('dm', at(cx - k, cy), at(cx + k, cy), { pen: 'b', w: 2.4 }));
      if (!dia) els.push(seg('rd', P, at(cx + k, cy), { pen: 'b', w: 3 }));
      /* 手が進むと、曲がった線・まっすぐな線・中の広さが、式のどこにあたるかを書きこむ */
      const [e1, e2] = expr.split('+');
      if (st >= 1) els.push(txt('ex', at(cx, half ? cy - 40 : cy - 28), st < 2 ? (len ? (half ? '円周の半分' : '円周 ？') : '面積 ？') : hue(e1), { size: 15, bold: true, pen: 'a' }));
      if (half && len && st >= 1) els.push(txt('ed', at(cx - 46, cy - 13), st < 2 || !e2 ? '直径' : hue(e2), { size: 14, bold: true, pen: 'b' }));
      /* 円のときは、字が円の線にかからないように、少し左へよせる */
      els.push(txt('rt', at(dia ? cx : cx + k / 2 - (half ? 0 : 8), cy + 15), `${dia ? '直径' : '半径'}${hue(r.mx)}'cm'`, { size: 14, bold: true, box: true }));
      return xyFig(els, half ? 132 : 150, `${dia ? '直径' : '半径'}${r.mx}cmの${half ? '半円' : '円'}`);
    };
    if (len && !half) [words, expr] = dia ? ['直径×π', `${r.mx}×π`] : ['半径×2×π', `${r.mx}×2×π`];
    else if (!len && !half) [words, expr] = ['半径×半径×π', `${rm}×${rm}×π`];
    else if (!len) [words, expr] = ['半径×半径×π÷2', `${rm}×${rm}×π÷2`];
    else [words, expr] = dia ? ['直径×π÷2+直径', `${r.mx}×π÷2+${r.mx}`] : ['直径×π÷2+直径', `${r.mx}×2×π÷2+${r.mx}×2`];
    const swap = len ? '半径×半径×π' : '半径×2×π';
    return solveQty({
      what: len ? (half ? 'まわりの長さ' : '円周') : '面積',
      env,
      unit: U,
      fig,
      pre:
        dia && !len
          ? [
              {
                lines: [eq('半径', '直径÷2'), eq('半径', hue(rm))],
                label: '半径を求める',
                goal: '面積の公式に使う、半径を出す',
                desc: `直径の半分が、半径。${r.t} の半分`,
                why: why('半径と直径は、どうちがう？', '半径は、中心から円までの長さ。直径は、中心を通って、円のはしからはしまで。', [{ lines: [eq('直径', '半径×2'), eq('半径', '直径÷2')] }], '面積の公式で使うのは、**半径**。直径のまま計算しないようにしよう。'),
                quiz: [{ q: '半径を表すのは、どれ？', ok: `$${rm}$`, ng: [{ a: `$${r.mx}$`, why: 'それは直径だよ。半径は、その半分' }, { a: `$${r.q ? nMx(Q(r.q.n * 2, r.q.d), true) : `2${r.mx}`}$`, why: '半径は、直径より短いよ' }] }],
              },
            ]
          : [],
      look: half && len ? '半円のまわりは、曲がった線（弧）と、まっすぐな直径からできている' : len ? '円のまわりの長さは、直径で決まる' : '円の面積は、半径で決まる',
      words,
      wordsDesc: half && len ? '円周の半分に、直径の分をたす' : half ? '円の面積を求めてから、半分にする' : len ? '円周 ＝ 直径 × 円周率' : '円の面積 ＝ 半径 × 半径 × 円周率',
      wordsNg: half && len ? [['直径×π÷2', 'まっすぐな直径の部分も、まわりの長さに入るよ'], ['直径×π', 'それは、円ぜんぶのまわりの長さだよ'], ['半径×半径×π÷2', 'それは、面積だよ']] : [[swap, len ? 'それは、面積の公式だよ' : 'それは、円周の公式だよ'], [len ? '半径×π' : '直径×直径×π', len ? '円周は、「直径」の約 3.14 倍だよ' : '面積に使うのは、半径だよ'], ...(half ? ([['半径×半径×π', '半円だから、円の半分だよ']] as [string, string][]) : ([[len ? '直径+π' : '半径×π', '公式を、もう一度たしかめよう']] as [string, string][]))],
      wordsWhy: wPi,
      expr,
      exprDesc: dia && !len ? `半径は $${rm}$、円周率は $π$` : `${dia ? '直径' : '半径'}は ${r.t}、円周率は $π$`,
      exprNg: [[len ? `${r.mx}×${r.mx}×π` : `${rm}×2×π`, len ? 'それは、面積の式だよ' : 'それは、円周の式だよ'], [expr.replace(/π/g, '3.14'), '$3.14$ ではなく、文字 $π$ を使うよ'], [half && len ? expr.split('+')[0] : dia ? (len ? `${r.mx}×2×π` : `${r.mx}×${r.mx}×π`) : len ? `${r.mx}×π` : `${r.mx}×${r.mx}`, half && len ? '直径の部分を、わすれているよ' : '半径と直径、$π$ を、見なおそう']],
      note: '',
    });
  },
};

/* ---- ならべた棒 ---- */

interface Stick {
  n: Amt;
  c: 'sq' | 'tr';
  env: Env;
}
/** k 個つなげた棒の図。1本めだけ色を変え、あとは同じ数ずつの組にする */
export function stickFig(c: 'sq' | 'tr', n: string, st: number, k: number = 3): Scene {
  const s = c === 'sq' ? 52 : 60,
    h = c === 'sq' ? 52 : 52,
    x0 = 16,
    y0 = 26;
  const els: El[] = [];
  const L = (id: string, p: [number, number], q: [number, number], pen: 'a' | 'b' | 'c' | 'd' | 'k', hot: boolean = false): void => void els.push(seg(id, at(...p), at(...q), { pen, w: 4.2, ...(hot ? { hot: true } : {}) }));
  const col = (i: number): 'a' | 'c' | 'k' => (st < 1 ? 'k' : i % 2 ? 'c' : 'a');
  const step = c === 'sq' ? s : s / 2;
  if (c === 'sq') {
    L('f', [x0, y0], [x0, y0 + h], st < 1 ? 'k' : 'b', st === 1);
    for (let i = 0; i < k; i++) {
      const x = x0 + i * s;
      L(`u${i}`, [x + 3, y0], [x + s - 3, y0], col(i));
      L(`d${i}`, [x + 3, y0 + h], [x + s - 3, y0 + h], col(i));
      L(`r${i}`, [x + s, y0], [x + s, y0 + h], col(i));
    }
  } else {
    /* 上下が交互にならぶ正三角形。1つふえるごとに、2本ふえる */
    const P = (j: number): [number, number] => [x0 + j * step, j % 2 ? y0 : y0 + h];
    L('f', P(0), P(1), st < 1 ? 'k' : 'b', st === 1);
    for (let i = 0; i < k; i++) {
      L(`u${i}`, P(i), P(i + 2), col(i));
      L(`r${i}`, P(i + 1), P(i + 2), col(i));
    }
  }
  const end = x0 + (c === 'sq' ? k * s : (k + 1) * step);
  const add = c === 'sq' ? 3 : 2;
  els.push(txt('dt', at(end + 24, y0 + h / 2), '…', { size: 24, pen: 'g', bold: true }));
  els.push(txt('nn', at(PW - 60, y0 + h / 2 - 12), `${hue(n)}個`, { size: 17, bold: true }));
  if (st >= 1) els.push(txt('n1', at(PW - 62, y0 + h / 2 + 16), `#b{はじめの1本}`, { size: 13, bold: true }), txt('n2', at(x0 + 84, y0 + h + 20), st >= 2 ? `#a{${add}本ずつが} ${hue(n)}組` : `#a{1個ふえると、${add}本ふえる}`, { size: 14, bold: true }));
  return xyFig(els, y0 + h + 32, `${c === 'sq' ? '正方形' : '正三角形'}を、横につなげてならべた棒の図`);
}
export const stick: Mod<Stick> = {
  kind: {
    k: 'stick',
    name: 'ならべた棒の本数',
    group: '図形',
    sub: '正方形・三角形をつなげる',
    form: '棒で {a} を {0} 個、横につなげるときの棒の本数',
    f: [{ name: '個数', keys: ['n', 'x', 'a'], ops: '', size: 's' }],
    o: [{ name: '形', items: [{ v: 'sq', t: '正方形' }, { v: 'tr', t: '正三角形' }] }],
    ex: [vals('stick', ['n'], ['sq']), vals('stick', ['x'], ['tr']), vals('stick', ['a'], ['sq'])],
    note: '個数は、文字で入れる',
  },
  make: (t) => vals('stick', [t.pick(['n', 'x', 'a', 'n'])], [t.pick(['sq', 'tr'])]),
  read(v) {
    const env: Env = {},
      c = rOpt(v, 0, ['sq', 'tr'] as const);
    const n = amt(v.f[0], '個数', env, 5, { int: true, max: 999 });
    needLetter([n]);
    if (n.mx.length > 1) throw err('個数は、文字1つで入れてください（例：n）');
    return { n, c, env };
  },
  text: ({ n, c }) => `棒で${c === 'sq' ? '正方形' : '正三角形'}を${n.mx}個つなげる本数`,
  ask: ({ n, c }) => `同じ長さの棒で、${c === 'sq' ? '正方形' : '正三角形'}を横につなげて、${n.t} 個つくる。棒は全部で何本いるか、文字の式で表そう。`,
  start: () => '棒の本数を、文字の式で表す',
  solve({ n, c, env }) {
    const k = c === 'sq' ? 3 : 2,
      S = c === 'sq' ? '正方形' : '正三角形';
    return solveQty({
      what: '棒の本数',
      env,
      unit: '本',
      fig: (st) => stickFig(c, n.mx, st),
      look: `となりの${S}と、棒を1本いっしょに使っている`,
      words: `1+${k}×個数`,
      wordsDesc: `はじめに1本おくと、あとは1個につき ${k} 本ずつふえる`,
      wordsNg: [[`${k + 1}×個数`, 'となりと、いっしょに使っている棒があるよ'], [`${k}×個数`, 'はじめの1本を、わすれないように'], [`${k + 1}+個数`, '1個ふえるごとに、何本ふえるかな']],
      wordsWhy: why('なぜ、この数え方でいいの？', `はじめの 1 本に、「${k} 本の組」を足していくと、${S}が 1 個ずつふえる。`, [{ lines: [1, 2, 3].map((i) => eq(`${i}個`, `1+${k}×${i}=${1 + k * i}本`, '"→"')), note: '図の棒を、1本ずつ数えてたしかめてみよう' }], `${S} 1 個は ${k + 1} 本。でも、2 個めからは ${k} 本ですむよ。`),
      expr: `1+${k}×${n.mx}`,
      exprDesc: `個数は ${n.t}。${k} 本の組が ${n.t} 組と、はじめの 1 本`,
      exprNg: [[`${k + 1}×${n.mx}`, 'となりと、いっしょに使っている棒があるよ'], [`1+${k}+${n.mx}`, `${k} 本の組が ${n.t} 組だから、かけ算だよ`], [`(1+${k})×${n.mx}`, 'はじめの 1 本は、1回だけだよ']],
      note: `$${k}${n.mx}+1$ と書いても同じ。`,
    });
  },
};
export const QTY2 = [digit, sort, remain, rect, tri, circle, stick];
export { calc };
