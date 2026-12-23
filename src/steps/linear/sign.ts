/* 目もりの無いグラフから、a と b の符号を読み取る（sign）。
 *   向き（右上がり・右下がり）→ a の符号。y 軸と交わる所（O より上・下）→ b の符号。
 *   テストでよく続けて聞かれる、2つのこともできる：
 *     e … ab や a−b のような式の符号
 *     g … a と b を入れかえた y＝bx＋a のグラフの形
 * 入力の画面は、欄が1つも無い型をあつかえない（コードを作るときに、空の欄が1つできてしまう）ので、式の欄はいつも置いておく。 */
import { Q, qadd, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Plane } from '../../figure/graph.ts';
import { dotp, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say, type Line } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rExpr, rOpt, vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { pMxs, pdeg, pscale, ptMx as termMx, pval, toPoly, type PT, type Poly } from '../../math/poly.ts';
import { alt, lin, linMx, nameLine, type Mod } from './core.ts';

type S = 1 | 0 | -1;
export interface Sign {
  k: 'sign';
  /** 傾きの符号・切片の符号 */
  a: 1 | -1;
  b: S;
  /** s = 符号だけ、e = 式の符号も、g = y＝bx＋a のグラフも */
  want: 's' | 'e' | 'g';
  e?: { p: Poly; s: string };
}
const word = (s: number): string => (s > 0 ? '正の数' : s < 0 ? '負の数' : '$0$');
const mark = (v: string, s: number, pen: 'c' | 'd'): string => `#${pen}{${v}}${s > 0 ? '>' : s < 0 ? '<' : '='}0`;
const dirOf = (s: number): string => (s > 0 ? '右上がり' : '右下がり');
const cross = (s: number): string => (s > 0 ? '原点 $O$ より上' : s < 0 ? '原点 $O$ より下' : '原点 $O$');
const crossAlt = (s: number): string => (s > 0 ? '原点より上' : s < 0 ? '原点より下' : '原点');

/* ---- 図（目もりは無い。向きと、y 軸のどこを通るかだけを見る） ---- */

const g = new Plane({ x: [-4.6, 4.6], y: [-3.4, 3.4], sx: 1, sy: 1, nx: 100, ny: 100, grid: false, h: 236 });
/* 直線の傾きの大きさと、切片の高さ。どの向きでも、直線が図の中におさまる */
const SL = 0.8,
  HT = 1.2;
interface FigOpt {
  /** 右へ1、上（下）への矢印 */
  arrow?: boolean;
  /** y 軸との交点 */
  dot?: boolean;
  /** 直線の名前を書かない */
  bare?: boolean;
  more?: readonly El[];
  alt?: string;
}
/** 直線の名前。ほかの文字や矢印（avoid）にかからない所をさがして書く */
const nameAt = (a: number, b: number, v: string, avoid: readonly El[]): El[] => nameLine(g, 'n', lin(Q(Math.round(a * 100), 100), Q(Math.round(b * 100), 100)), v, { avoid });
/** y 軸との交点と、その文字。直線の無い側に書く */
const crossEl = (a: number, b: number, v: string, pen: 'c' | 'd'): El[] => [
  dotp('b', [0, b], { pen, r: 6 }),
  txt('bt', [0, b], v, { bold: true, size: 15, box: true, anchor: a > 0 ? 'r' : 'l', dx: a > 0 ? -11 : 11, dy: b === 0 || a === 0 ? (b < 0 ? 15 : -15) : 0 }),
];
/** 点が歩く範囲（直線が図の外へ出ない所だけ） */
function walkEnds(a: number, b: number): [number, number] {
  const ends = [(-2.9 - b) / a, (2.9 - b) / a].sort((u, v) => u - v);
  return [Math.max(-3.4, ends[0]), Math.min(3.4, ends[1])];
}
function fig(p: Pick<Sign, 'a' | 'b'>, o: FigOpt = {}): Scene {
  const a = p.a * SL,
    b = p.b * HT;
  /* 階段は、y 軸との交点から離れた、図の中におさまる所に置く（出発点の話と、まざらないように） */
  const x0 = p.b === 0 ? 1.2 : p.a === p.b ? (p.a > 0 ? -3.7 : -3.3) : 2.5,
    w = 1.3;
  const arrow = g.stair('s', [x0, a * x0 + b], w, a * w, { tx: '"右へ"', ty: mark('a', p.a, 'c') }),
    dot = crossEl(a, b, mark('b', p.b, 'd'), 'd'),
    line = g.line('f', a, b);
  /* 名前の置き場所は、矢印や点が出る前から、それをよけて決めておく（手が進んでも動かないように）。歩く点の出発点と終点もよける */
  const ends = walkEnds(a, b).map((x, i) => dotp(`_w${i}`, [x, a * x + b]));
  return g.scene([...line, ...(o.arrow ? arrow : []), ...(o.dot ? dot : []), ...(o.bare ? [] : nameAt(a, b, 'y=ax+b', [...arrow, ...dot, ...ends])), ...(o.more ?? [])], o.alt ?? `${dirOf(p.a)}の直線 y＝ax＋b。y 軸とは、${crossAlt(p.b)}で交わる`);
}
/** 点が左から右へ歩いて、向きをたしかめる動き */
const walk =
  (p: Pick<Sign, 'a' | 'b'>) =>
  (t: number): Scene => {
    const a = p.a * SL,
      b = p.b * HT,
      [x0, x1] = walkEnds(a, b),
      x = x0 + (x1 - x0) * t;
    return fig(p, { more: [dotp('w', [x, a * x + b], { pen: 'a', r: 7, hot: true })], alt: `点が、左から右へ動く。${p.a > 0 ? '上がって' : '下がって'}いく` });
  };

/* ---- 式の符号 ---- */

const facs = (t: PT): string[] => Object.entries(t.m).flatMap(([v, n]) => Array.from({ length: n }, () => v));
const signOf = (v: string, p: Sign): S => (v === 'a' ? p.a : p.b);
const sgn = (n: number): S => (n > 0 ? 1 : n < 0 ? -1 : 0);
/** その項の符号 */
const termSign = (t: PT, p: Sign): S => sgn(facs(t).reduce<number>((s, v) => s * signOf(v, p), sgn(t.c.n)));
/** 「（正の数）＋（負の数）」のように、項の符号だけを書いたもの */
const sums = (ss: readonly S[]): string => ss.map((s) => `（${word(s)}）`).join('＋');
/** まちがいの選択肢を作るために、符号を反対にする（0 は、正の数にする） */
const flipS = (s: S, on: boolean): S => (on ? (s === 1 ? -1 : 1) : s);
/** その項の符号が決まるわけを、1文で */
function termSay(t: PT, p: Sign): string {
  const fs = facs(t),
    s = termSign(t, p),
    c = nMx(t.c),
    name = `$${termMx(t)}$`;
  if (!fs.length) return `${name} は**${word(s)}**`;
  if (fs.some((v) => !signOf(v, p))) return `${name} は、$b=0$ なので $0$`;
  const one = fs.length === 1;
  if (one && c === '1') return `${name} は**${word(s)}**`;
  if (one && c === '-1') return `${name} は、${word(-s)}の符号を変えたものだから**${word(s)}**`;
  const list = [...(c === '1' || c === '-1' ? [] : [`$${pMx(t.c)}$`]), ...fs.map((v) => `（${word(signOf(v, p))}）`)].join('×');
  return `${name} は、${c === '-1' ? '−' : ''}${list}だから**${word(s)}**`;
}
/** 符号だけは同じで、式の値の符号が反対になる2組の数（決まらないことを見せる） */
function twoWays(p: Sign, e: Poly): [Rat, Rat, Rat][] | null {
  const out: Partial<Record<'1' | '-1', [Rat, Rat, Rat]>> = {};
  for (const [i, j] of [[1, 3], [3, 1], [1, 2], [2, 1], [1, 4], [4, 1], [1, 5], [5, 1], [1, 1], [2, 5], [5, 2], [1, 9], [9, 1]]) {
    const a = Q(p.a * i),
      b = Q(p.b * j),
      v = pval(e, { a, b });
    if (v.n) out[String(sgn(v.n)) as '1' | '-1'] ??= [a, b, v];
  }
  return out['1'] && out['-1'] ? [out['1'], out['-1']] : null;
}
/** a×k＋b の形なら、その k（x＝k のときの y が、その式になる） */
function atX(e: Poly): number | null {
  if (e.length !== 2 || pdeg(e) !== 1) return null;
  const A = e.find((t) => t.m.a === 1),
    B = e.find((t) => t.m.b === 1);
  return A && B && B.c.n === 1 && B.c.d === 1 && A.c.d === 1 && Math.abs(A.c.n) <= 2 ? A.c.n : null;
}
/** x＝k の所の高さが、式の値になることを見せる図。sl は直線の急さ、ht は切片の高さ */
function atFig(p: Sign, k: number, s: string, sl: number = SL, ht: number = HT): Scene {
  const a = p.a * sl,
    b = p.b * ht,
    y = a * k + b,
    up = y > 0;
  return g.scene(
    [
      ...g.line('f', a, b),
      seg('kg', [k, 0], [k, y], { pen: 'e', w: 3.4, ends: '>' }),
      dotp('k', [k, y], { pen: 'e', r: 6 }),
      txt('kx', [k, 0], nMx(k), { bold: true, size: 14, box: true, dy: up ? 14 : -14 }),
      txt('kt', [k, y], s, { pen: 'e', bold: true, size: 15, box: true, anchor: k > 0 ? 'l' : 'r', dx: k > 0 ? 12 : -12, dy: p.a > 0 === k > 0 ? 10 : -10 }),
    ],
    `x＝${alt(nMx(k))} の所の直線の高さが ${alt(s)}。x 軸より${up ? '上' : '下'}`,
  );
}
/** 急さを変えて、また元にもどす動き。向きと、y 軸のどちら側を通るかは変わらない */
const sway =
  (p: Sign, k: number, s: string) =>
  (t: number): Scene => {
    const u = 0.5 - 0.5 * Math.cos(2 * Math.PI * t);
    return atFig(p, k, s, 0.45 + 1.75 * u, 2 - 0.9 * u);
  };
function solveExpr(b: Builder, p: Sign): { answer: string; check: string } {
  const { p: e, s } = p.e!;
  const live = e.map((t) => termSign(t, p)).filter((x) => x),
    mixed = live.includes(1) && live.includes(-1),
    r: S = mixed ? 0 : (live[0] ?? 0),
    k = atX(e),
    res = `${s}${r > 0 ? '>' : r < 0 ? '<' : '='}0`,
    rows = e.map((t) => say(termSay(t, p))),
    many = e.length > 1,
    two = mixed ? twoWays(p, e)! : null;
  if (many)
    b.add(rows, {
      label: '項ごとに符号を見る',
      goal: `$${s}$ を項に分けて、1つずつ符号を考える`,
      desc: '$a$ と $b$ の符号を、それぞれの項にあてはめる',
      fresh: true,
      why: why('文字のままで、なぜ符号が分かるの？', '大きさは分からなくても、**正の数か負の数か**が分かれば、符号を考えることはできる。', [{ lines: [ctr('-(+2)=-2'), ctr('-(-2)=+2')], note: '前に − がつくと、符号が反対になる' }, { text: '「大きさはいくつか」と「正か負か」は、別のこと。いまは、正か負かだけを考える。' }], '「$-b$」を、見ただけで負の数と決めないこと。$b$ が負の数なら、$-b$ は正の数になる。'),
      quiz: choose(`$${s}$ は、どんな数のたし算といえる？`, sums(e.map((t) => termSign(t, p))), [
        ...e.map((_, i): [string, string] => [sums(e.map((t, j) => flipS(termSign(t, p), i === j))), `$${termMx(e[i])}$ の符号を、もう一度見てみよう`]),
        [sums(e.map((t) => flipS(termSign(t, p), true))), '$a$ と $b$ の符号を、もう一度見てみよう'],
      ]),
    });
  const ex = (v: [Rat, Rat, Rat]): Line => say(`$a=${nMx(v[0])}$、$b=${nMx(v[1])}$ なら $${s}=${nMx(v[2])}$（${word(v[2].n)}）`);
  b.add(two ? [ex(two[0]), ex(two[1])] : [...(many ? [say(live.length > 1 ? `**${word(r)}どうし**のたし算` : live.length ? `残るのは**${word(r)}**だけ` : 'どの項も $0$')] : rows), ctr(`#e{${res}}`)], {
    label: two ? '数を入れて確かめる' : many ? '合わせて考える' : '式の符号を考える',
    goal: `$${s}$ が、正の数か負の数かを決める`,
    desc: two ? `どちらの例も、$a$ は${word(p.a)}、$b$ は${word(p.b)}。それでも、大きさによって、答えの符号が変わる` : !many ? `$a$ と $b$ の符号を、$${s}$ にあてはめる` : live.length > 1 ? `${word(r)}どうしをたすと、かならず${word(r)}になる` : '$0$ をたしても、符号は変わらない',
    fresh: true,
    ...(k === null ? {} : two ? { fig: sway(p, k, s)(1), tween: sway(p, k, s), ms: 3400 } : { fig: atFig(p, k, s) }),
    why:
      k !== null
        ? why(
            `$${s}$ は、グラフのどこに見える？`,
            `$y=ax+b$ で $x=${nMx(k)}$ とすると、$y=${s}$。だから、$x=${nMx(k)}$ の所の、直線の**高さ**を見ればよい。`,
            two ? [{ play: [0, 0.5, 1].map(sway(p, k, s)), note: '向きも、$y$ 軸のどちら側を通るかも同じ。でも急さが変わると、$x$ 軸の上にも下にもなる', ms: 1300 }] : [{ fig: atFig(p, k, s), note: `$x=${nMx(k)}$ の所で、直線は $x$ 軸より${r > 0 ? '上' : '下'}にある。だから $${res}$` }],
            two ? '図に目もりや点があって、$x$ 軸の上か下かが見えるときは、符号を決められるよ。' : `$${s}$ は切片ではないよ。切片は、$x=0$ の所の高さ。`,
          )
        : many
          ? why('たすだけで、なぜ符号が決まるの？', '項の符号がぜんぶ同じなら、たしても**その符号のまま**。', [{ lines: [ctr(r < 0 ? '(-2)+(-3)=-5' : '(+2)+(+3)=+5')], note: `数直線で、${r < 0 ? '左' : '右'}へ進んだあと、また${r < 0 ? '左' : '右'}へ進むのと同じ。もどることはない` }], '正の数と負の数のたし算になったときは、これだけでは符号が決まらない。')
          : why('かけ算の符号は、どう決まるの？', '同じ符号の2つをかけると**正の数**、ちがう符号の2つをかけると**負の数**。', [{ lines: [ctr('(-2)×(-3)=+6'), ctr('(-2)×(+3)=-6')], note: '大きさを知らなくても、符号だけは先に決められる' }], '負の数が2つあると、正の数にもどるよ。'),
    quiz: two
      ? choose(`$${s}$ の符号は、どうなる？`, 'これだけでは決まらない', [
          [`正の数（$${s}>0$）`, '正の数と負の数のたし算。いつでも正になるかな'],
          [`負の数（$${s}<0$）`, '正の数と負の数のたし算。いつでも負になるかな'],
          [`$${s}=0$`, '絶対値が同じとは、どこにも書いていないよ'],
        ])
      : choose(`$${s}$ の符号は、どうなる？`, r > 0 ? `正の数（$${s}>0$）` : r < 0 ? `負の数（$${s}<0$）` : `$${s}=0$`, [
          r !== 1 && [`正の数（$${s}>0$）`, many ? '項ごとの符号を、もう一度見てみよう' : '符号を、1つずつあてはめてみよう'],
          r !== -1 && [`負の数（$${s}<0$）`, many ? '項ごとの符号を、もう一度見てみよう' : '符号を、1つずつあてはめてみよう'],
          ['これだけでは決まらない', '$a$ と $b$ に、ためしに数を入れてみよう'],
        ]),
  });
  const v = pval(e, { a: Q(2 * p.a), b: Q(3 * p.b) });
  return {
    answer: two ? `$${s}$ の符号は、**これだけでは決まらない**` : `$${res}$`,
    check: !two
      ? `たとえば $a=${nMx(2 * p.a)}$、$b=${nMx(3 * p.b)}$ とすると、$${s}$ は $${nMx(v)}$${v.n ? `。${word(v.n)}になって、ちゃんと合っている！` : ' になって、ちゃんと合っている！'}`
      : k !== null
        ? `$${s}$ は、$x=${nMx(k)}$ の所の直線の高さ。急な直線と、ゆるやかな直線とで、$x$ 軸の上にも下にもなる。だから、決まらない！`
        : `$${nMx(two[0][2])}$ と $${nMx(two[1][2])}$ のように、正の数にも負の数にもなった。だから、決まらない！`,
  };
}

/* ---- y＝bx＋a のグラフ ---- */

function swapFig(p: Sign, dot: boolean = false): Scene {
  const a = p.b * SL,
    b = p.a * HT;
  const old = g.line('old', p.a * SL, p.b * HT, { pen: 'g', dash: true, w: 2, o: 0.6 }),
    at = crossEl(a, b, mark('a', p.a, 'c'), 'c');
  return g.scene(
    [...old, ...(p.b ? g.line('new', a, b) : g.horiz('new', b)), ...(dot ? at : []), ...(p.b ? nameAt(a, b, 'y=bx+a', [...old, ...at]) : [txt('n', [3, b], 'y=a', { pen: 'a', bold: true, size: 15, box: true, dy: -15 })])],
    `灰色の点線は、もとの y＝ax＋b。青い線は y＝bx＋a。${p.b ? dirOf(p.b) : 'x 軸に平行'}で、y 軸とは${crossAlt(p.a)}で交わる`,
  );
}
function solveSwap(b: Builder, p: Sign): string {
  if (!p.b) {
    b.add([eq('y', '#d{b}x+#c{a}'), eq('y', '#d{0}×x+#c{a}'), eq('y', '#c{a}')], {
      label: '文字の役わりを見る',
      goal: '$y=bx+a$ の、傾きと切片を考える',
      desc: '$b=0$ なので、$x$ がいくつでも $y$ は $a$ のまま。$x$ 軸に**平行な直線**になる',
      fig: swapFig(p, true),
      fresh: true,
      why: why('$b=0$ だと、なぜ平らになるの？', '傾きが $0$ ということは、右へ進んでも、上にも下にも**動かない**ということ。', [{ lines: [eq('y', '0×1+a=a'), eq('y', '0×5+a=a')], note: '$x$ が何でも、$y$ は同じ $a$' }], '$y=a$ には $x$ の項が無いので、一次関数ではないよ。'),
      quiz: choose('$b=0$ のとき、$y=bx+a$ のグラフは？', '$x$ 軸に平行な直線', [
        ['原点を通る直線', '$x=0$ のとき、$y$ はいくつになるかな'],
        ['$y$ 軸に平行な直線', '$x$ が変わっても、$y$ は変わらないよ'],
        ['グラフはかけない', '$y$ が、いつも同じ数になるだけだよ'],
      ]),
    });
    return `$y=bx+a$ は $y=a$。$x$ 軸に平行で、${cross(p.a)}を通る直線`;
  }
  const shape = (s: number, c: number): string => `${dirOf(s)}で、${cross(c)}を通る`;
  b.group({
    label: '文字の役わりを見る',
    goal: '$y=bx+a$ の、傾きと切片はどれかを見る',
    desc: `傾きは $b$、切片は $a$。**役わりが入れかわる**`,
    quiz: choose('$y=bx+a$ のグラフは、どんな直線？', shape(p.b, p.a), [
      [shape(p.a, p.b), p.a === p.b ? '' : 'それは、もとの $y=ax+b$ と同じ。$x$ についている文字は、どっち？'],
      [shape(-p.b, p.a), '$x$ についている文字は $b$。その符号を見よう'],
      [shape(p.b, -p.a), '数の項は $a$。その符号を見よう'],
      [shape(-p.b, -p.a), '$a$ と $b$ の符号を、もう一度見てみよう'],
    ]),
  });
  b.step(eq('y', '#d{b}x+#c{a}'), { label: '傾きは b、切片は a', desc: '$x$ についている $b$ が傾き。$x$ のついていない $a$ が切片', fresh: true, fig: fig(p, { arrow: true, dot: true }) });
  b.step([say(`傾き $#d{b}$ は${word(p.b)} → **${dirOf(p.b)}**`), say(`切片 $#c{a}$ は${word(p.a)} → **${cross(p.a).replace(' $O$ ', '')}**を通る`)], {
    label: 'グラフの形を決める',
    desc: `${dirOf(p.b)}で、$y$ 軸とは${cross(p.a)}で交わる直線になる`,
    fig: swapFig(p, true),
    fresh: true,
    why: why('いつも $a$ が傾き、ではないの？', '傾きは、$x$ に**ついている**文字。切片は、$x$ に**ついていない**文字。名前ではなく、場所で見分けよう。', [{ lines: [eq('y', '#c{a}x+#d{b}'), eq('y', '#d{b}x+#c{a}')], note: '上は $a$ が傾き、下は $b$ が傾き' }, { play: [fig(p, { alt: 'もとの y＝ax＋b' }), swapFig(p)], note: '$a$ と $b$ を入れかえると、別の直線になる', ms: 1300 }], '「$a$ だから傾き」と決めつけないこと。式の形を見よう。'),
  });
  return `$y=bx+a$ は、${shape(p.b, p.a)}直線`;
}

/* ---- 解き方 ---- */

const whyA = (p: Sign): Why =>
  why(
    '向きだけで、なぜ $a$ の符号が分かるの？',
    '$a$ は、右へ $1$ 進んだときに**上がる高さ**。上がれば正の数、下がれば負の数。',
    [
      { play: [fig({ a: 1, b: p.b }, { arrow: true, bare: true }), fig({ a: -1, b: p.b }, { arrow: true, bare: true })], note: '右上がりなら $a>0$、右下がりなら $a<0$', ms: 1400 },
      { text: 'いつも、**左から右へ**見よう。右から左へ見ると、反対に見えてしまう。' },
    ],
    '直線が $O$ より下を通っていても、右上がりなら $a$ は正の数。',
  );
const whyBSign = (p: Sign): Why =>
  why(
    '$b$ の符号は、なぜ $y$ 軸で分かるの？',
    '$y$ 軸の上は、$x=0$ の所。$y=a×0+b$ なので、$y$ 軸と交わる高さが、そのまま $b$ になる。',
    [{ play: ([1, 0, -1] as const).map((b) => fig({ a: p.a, b }, { dot: true, bare: true })), note: '上で交われば $b>0$、原点なら $b=0$、下で交われば $b<0$', ms: 1200 }],
    '$x$ 軸と交わる所を見ないこと。そこは $y=0$ の所で、切片ではないよ。',
  );
function solveSign(p: Sign): ReturnType<Mod<Sign>['solve']> {
  const b = steps();
  const A = ctr(mark('a', p.a, 'c')),
    B = ctr(mark('b', p.b, 'd'));
  b.start(ctr('y=ax+b'), {
    label: '問題のグラフ',
    goal: 'グラフから、$a$ と $b$ の符号を読み取る',
    desc: '目もりが無くても、**向き**と、$y$ 軸の**どこを通るか**を見れば、符号は分かる',
    fig: fig(p),
  });
  b.group({
    label: '向きから a を決める',
    goal: '右上がりか、右下がりかを見る',
    desc: `${dirOf(p.a)}の直線なので、傾き $a$ は**${word(p.a)}**`,
    quiz: choose('$a$ の符号は、どうなる？', p.a > 0 ? '正の数（$a>0$）' : '負の数（$a<0$）', [
      [p.a > 0 ? '負の数（$a<0$）' : '正の数（$a>0$）', '左から右へ見ると、上がっている？ 下がっている？'],
      ['$a=0$', '傾きが $0$ なら、平らな直線になるよ'],
      ['目もりが無いので、分からない', '大きさは分からないけれど、向きは見えるよ'],
    ]),
  });
  b.step(say(`左から右へ進むと、**${p.a > 0 ? '上がる' : '下がる'}** → **${dirOf(p.a)}**`), { label: '左から右へたどる', desc: '直線の上を、左から右へ歩いてみる', fig: walk(p)(1), tween: walk(p), ms: 1800, fresh: true });
  b.step(A, { label: 'a の符号を決める', desc: `右へ進むと${p.a > 0 ? '上がる' : '下がる'}ので、傾き $a$ は**${word(p.a)}**`, fig: fig(p, { arrow: true }), fresh: true, why: whyA(p) });
  b.add([A, B], {
    label: 'y 軸との交点から b を決める',
    goal: '$y$ 軸の、どこを通っているかを見る',
    desc: p.b ? `$y$ 軸とは、${cross(p.b)}で交わる。だから、切片 $b$ は**${word(p.b)}**` : '原点を通るので、切片 $b$ は $0$。$y=ax$ の、**比例**の形になる',
    fig: fig(p, { arrow: true, dot: true }),
    why: whyBSign(p),
    quiz: [
      ...choose('$b$ の符号は、グラフのどこを見る？', '$y$ 軸と交わる所', [
        ['$x$ 軸と交わる所', '$b$ は、$x=0$ のときの $y$ の値だよ'],
        ['直線の向き', 'それで分かるのは、$a$ の符号だよ'],
        ['直線の右のはし', '直線は、どこまでも続いているよ'],
      ]),
      ...choose('$b$ の符号は、どうなる？', p.b > 0 ? '正の数（$b>0$）' : p.b < 0 ? '負の数（$b<0$）' : '$b=0$', [
        p.b !== 1 && ['正の数（$b>0$）', '$y$ 軸と交わる所は、$O$ より上かな。下かな'],
        p.b !== -1 && ['負の数（$b<0$）', '$y$ 軸と交わる所は、$O$ より上かな。下かな'],
        p.b !== 0 && ['$b=0$', '$b=0$ なら、原点を通るはずだよ'],
      ]),
    ],
  });
  const ab = `$${mark('a', p.a, 'c')}$、$${mark('b', p.b, 'd')}$`,
    a = Q(2 * p.a),
    c = Q(3 * p.b);
  if (p.want === 'e') {
    const r = solveExpr(b, p);
    return b.done({ answer: `${ab}\n${r.answer}`, check: r.check, doneGoal: '式の符号まで分かった！' });
  }
  if (p.want === 'g') {
    const r = solveSwap(b, p);
    return b.done({
      answer: `${ab}\n${r}`,
      check: `たとえば $a=${nMx(a)}$、$b=${nMx(c)}$ なら $y=${p.b ? linMx(lin(c, a)) : nMx(a)}$。$x=0$ で $${nMx(a)}$、$x=1$ で $${nMx(qadd(a, c))}$ なので、${p.b ? `${dirOf(p.b)}で` : '平らで'}、${cross(p.a)}を通っている！`,
      doneGoal: 'グラフの形が分かった！',
    });
  }
  return b.done({
    answer: ab,
    check: `たとえば $a=${nMx(a)}$、$b=${nMx(c)}$ なら $y=${linMx(lin(a, c))}$。$x=0$ で $${nMx(c)}$、$x=1$ で $${nMx(qadd(a, c))}$ なので、${dirOf(p.a)}で、${cross(p.b)}を通る。図の形と合っている！`,
    doneGoal: '符号が分かった！',
  });
}

export const signMod: Mod<Sign> = {
  kind: {
    k: 'sign',
    name: 'グラフから符号を読む',
    group: 'グラフ',
    sub: 'a と b は、正？ 負？',
    form: '直線 $y=ax+b$ は\n{a} で、$y$ 軸と\n{b} で交わる。\n求めるもの {c}\n調べる式 {0}',
    f: [{ name: '調べる式', keys: ['a', 'b', 'sq'], ops: '+-', size: 'm' }],
    o: [
      { name: '直線の向き', items: [{ v: 'u', t: '右上がり' }, { v: 'd', t: '右下がり' }] },
      { name: 'y 軸と交わる所', items: [{ v: 'p', t: 'Oより上' }, { v: 'n', t: 'Oより下' }, { v: 'z', t: '原点O' }] },
      { name: '求めるもの', items: [{ v: 's', t: 'a と b の符号' }, { v: 'e', t: '下の式の符号' }, { v: 'g', t: 'y＝bx＋a のグラフの形' }] },
    ],
    ex: [vals('sign', [''], ['d', 'p', 's']), vals('sign', [''], ['u', 'n', 's']), vals('sign', ['ab'], ['d', 'n', 'e']), vals('sign', ['a-b'], ['d', 'p', 'e']), vals('sign', ['a+b'], ['d', 'p', 'e']), vals('sign', [''], ['d', 'p', 'g']), vals('sign', [''], ['u', 'z', 's'])],
    note: '「調べる式」は、$ab$ や $a-b$ の符号を聞かれたときだけ入れる',
  },
  read: (v) => {
    const a = rOpt(v, 0, ['u', 'd']) === 'u' ? 1 : -1,
      b = ({ p: 1, n: -1, z: 0 } as const)[rOpt(v, 1, ['p', 'n', 'z'])],
      want = rOpt(v, 2, ['s', 'e', 'g']);
    const p: Sign = { k: 'sign', a, b, want };
    if (want !== 'e') return p;
    if (!v.f[0].length) throw new UserError('「調べる式」に、ab や a−b のような式を入れてください');
    const raw = rExpr(v.f[0], '調べる式', { vars: 'ab' }),
      sum = toPoly(raw);
    /* 打った順番のまま、項をならべる（b−a を −a＋b と書きかえない）。同じ文字の項があるときは、まとめる */
    const each = raw.k === '+' ? raw.a.map((t) => pscale(toPoly(t.e), t.s)) : [sum],
      e: Poly = each.every((t) => t.length === 1) && each.length === sum.length ? each.flat() : sum;
    if (!e.some((t) => facs(t).length)) throw new UserError('「調べる式」に、a か b のある式を入れてください');
    if (e.length > 3 || pdeg(e) > 3) throw new UserError('調べる式が長すぎます。ab や a−b のような、短い式にしてください');
    if (e.some((t) => Math.abs(qnum(t.c)) > 20 || t.c.d > 12)) throw new UserError('調べる式の数が大きすぎます。もう少し小さい数にしてください');
    const ss = e.map((t) => termSign(t, p));
    if (ss.includes(1) && ss.includes(-1) && !twoWays(p, e)) throw new UserError('この式の符号は、項の符号だけでは説明できません。ab や a−b のような式にしてください');
    return { ...p, e: { p: e, s: pMxs(e) } };
  },
  text: (p) => (p.want === 'g' ? `${dirOf(p.a)}の y＝ax＋b と、y＝bx＋a のグラフ` : `${dirOf(p.a)}のグラフと、${p.want === 'e' ? `${alt(p.e!.s).replace(/\^2/g, '²').replace(/\^3/g, '³')} の符号` : 'a、b の符号'}`),
  ask: (p) => ({
    text: `下の図は、一次関数 $y=ax+b$ のグラフ。目もりは無いけれど、${p.want === 's' ? '$a$ と $b$ の**符号**は分かる。それぞれ、正の数かな、負の数かな。' : p.want === 'e' ? `$a$ と $b$ の符号は分かる。$${p.e!.s}$ の**符号**を答えよう。` : '$a$ と $b$ の符号は分かる。$y=bx+a$ のグラフは、**どんな直線**になるかな。'}`,
  }),
  start: () => 'グラフから、$a$ と $b$ の符号を読み取る',
  solve: solveSign,
};
