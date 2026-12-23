/* 一次関数の意味。
 *   isl   … 式を見て、一次関数かどうかを調べる（表の増え方 → 式の形）
 *   shape … 図形の周の長さ・面積を式にして、一次関数かどうかを調べる
 * 核になる見方：「x が 1 増えると、y はいつも同じだけ増える」のが一次関数。 */
import { Q, qadd, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt, paper } from '../../figure/chart.ts';
import { FuncFig, HOP, HOP_TALL, hopsAll } from '../../figure/funcfig.ts';
import { poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { cards, collect, expand, itemsE, plainMx, type Item } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc0, ctr, eq, say, type Line } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { nodesStr, rExpr, rNum, rOpt, vals } from '../../kit/vals.ts';
import { evalQ, varsOf, type E } from '../../math/ast.ts';
import { mWidth, mx } from '../../math/m.ts';
import { nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { coefOf, pdeg, toPoly } from '../../math/poly.ts';
import { Given, alt, checkSize, gainMx, linMx, linPen, nOf, sOf, smallInt, stairsFig, subLine, xBelow, yRows, type Lin, type Mod, type Src } from './core.ts';

/* ---- 式の x に、数を入れる ---- */

/** x に数を入れた式の記法。2x → 2×3、x^2 → 3^2 のように、省いた × を書く */
function putX(e: E, v: string): string {
  const x = `#b{${v}}`;
  const isNumEnd = (t: E): boolean => t.k === 'n' || t.k === 'v' || t.k === '^';
  switch (e.k) {
    case 'v':
      return x;
    case '+':
      return e.a.map((t, i) => (t.s < 0 ? '-' : i || t.plus ? '+' : '') + putX(t.e, v)).join('');
    case '*':
      return e.a
        .map((t, i) => {
          const s = putX(t.e, v);
          if (t.o === '*') return `×${s}`;
          if (t.o === '/') return `÷${s}`;
          /* 省いた ×：数と数がならぶ所にだけ書く（かっこの前は、そのまま） */
          return i && isNumEnd(t.e) ? `×${s}` : s;
        })
        .join('');
    case '^':
      return `${putX(e.b, v)}^{${putX(e.n, v)}}`;
    case '(':
      return `(${putX(e.e, v)})`;
    case '/':
      return `[${putX(e.n, v)}/${putX(e.d, v)}]`;
    case 'q':
      return `√{${putX(e.e, v)}}`;
    case 'n':
      return e.s;
  }
}
const paren = (v: number): string => (v < 0 ? `(${v})` : String(v));

/* ---- 一次関数かどうか（isl） ---- */

type IslType = 'lin' | 'prop' | 'const' | 'deg' | 'below';
export interface Isl {
  k: 'isl';
  e: E;
  s: string;
  type: IslType;
  /** 一次関数のとき */
  src?: Src;
  /** 反比例 y＝k/x のとき、k */
  inv?: Rat;
  /** まとめたあとの次数 */
  deg: number;
  xs: number[];
  ys: (Rat | null)[];
}
function readIsl(v: Parameters<Mod<Isl>['read']>[0]): Isl {
  const e = rExpr(v.f[0], '式', { vars: 'x' }),
    s = nodesStr(v.f[0]);
  if (mWidth(mx(s)) > 15) throw new UserError('式が長すぎます。もう少し短い式にしてください');
  const val = (x: number): Rat | null => {
    try {
      return evalQ(e, { x: Q(x) });
    } catch {
      return null;
    }
  };
  let type: IslType, src: Src | undefined, deg = 0;
  if (xBelow(e)) type = 'below';
  else {
    const p = toPoly(e);
    deg = pdeg(p);
    if (deg > 3) throw new UserError('x の右上の数（指数）は、3 までにしてください');
    if (deg > 1) type = 'deg';
    else {
      const a = coefOf(p, 'x', 1),
        b = coefOf(p, 'x', 0);
      checkSize('x の前の数', a);
      checkSize('うしろの数', b, 10000);
      if (!varsOf(e).length && e.k !== 'n' && !(e.k === '+' && e.a.length === 1)) throw new UserError('式に x がありません。y＝2x＋3 のように、x のある式を入れてください');
      type = !a.n ? 'const' : b.n ? 'lin' : 'prop';
      const l: Lin = { a, b, dec: s.includes('.') && [a, b].every((q) => 1000 % q.d === 0) };
      src = { l, e, s, std: s === (a.n ? linMx(l) : nMx(b, l.dec)) };
    }
  }
  const xs = type === 'below' ? [1, 2, 3, 4] : [0, 1, 2, 3, 4];
  const ys = xs.map(val);
  if (ys.filter(Boolean).length < 3) throw new UserError('この式は、x にいろいろな数を入れて調べることができません。別の式にしてください');
  if (ys.some((y) => y && (Math.abs(qnum(y)) > 9999 || y.d > 100))) throw new UserError('y の値が、大きすぎるか、こまかい分数になります。もう少し小さい数の式にしてください');
  /* x×y がいつも同じ数なら、反比例。12/x＋1 のように、そうでないものもある */
  const k = type === 'below' && ys[0] ? qmul(ys[0], Q(xs[0])) : null,
    inv = k && ys.every((y, i) => !!y && qeq(qmul(y, Q(xs[i])), k)) ? k : null;
  return { k: 'isl', e, s, type, ...(src ? { src } : {}), ...(inv ? { inv } : {}), deg, xs, ys };
}
/** 増え方（となりどうしの差）。値の無い所は null */
const diffs = (ys: readonly (Rat | null)[]): (Rat | null)[] => ys.slice(1).map((y, i) => (y && ys[i] ? qsub(y, ys[i]!) : null));

/** はじめの b（紫）に、a（緑）が 1つずつつみ重なる図 */
export function towersFig(l: Lin, show: number, n: number = 3): Scene {
  const a = l.a.n,
    b = l.b.n,
    H = 206,
    base = H - 24,
    k = Math.min(26, (base - 20) / (b + a * n));
  const els: El[] = [seg('g', at(18, base), at(309, base), { pen: 'g', w: 1.6 })];
  for (let i = 0; i <= n; i++) {
    const w = 46,
      x = 28 + (i * (291 - w)) / n,
      on = i <= show;
    els.push(txt(`x${i}`, at(x + w / 2, base + 13), `#b{x=${i}}`, { size: 14, enter: 'none' }));
    if (!on) continue;
    if (b) els.push(boxAt(`b${i}`, x, base - b * k, w, b * k, { pen: 'd', fill: 0.26 }));
    if (b && b * k > 13) els.push(txt(`bt${i}`, at(x + w / 2, base - (b * k) / 2), `${b}`, { pen: 'd', size: 13.5, bold: true }));
    for (let j = 0; j < i; j++) {
      const top = base - (b + a * (j + 1)) * k,
        last = i === show && j === i - 1;
      els.push(boxAt(`a${i}-${j}`, x, top, w, a * k, { pen: 'c', fill: last ? 0.42 : 0.2, ...(last ? { hot: true } : {}) }));
      if (a * k > 13) els.push(txt(`at${i}-${j}`, at(x + w / 2, top + (a * k) / 2), `${a}`, { pen: 'c', size: 13.5, bold: true }));
    }
    els.push(txt(`y${i}`, at(x + w / 2, base - (b + a * i) * k - 10), `y=${b + a * i}`, { size: 14, bold: true }));
  }
  return paper(els, H, `x が 0 から ${show} まで。紫の ${b} の上に、緑の ${a} が x 個つみ重なっている`);
}
/** x が 1 増えると、いつも a だけ増えるわけ */
function whyStep(l: Lin): Why {
  const a = nOf(l, l.a),
    neg = l.a.n < 0;
  return why(
    neg ? 'なぜ、いつも同じだけ減るの？' : 'なぜ、いつも同じだけ増えるの？',
    `$${linMx({ ...l, b: Q(0) })}$ は「$${a}$ が $x$ 個分」。$x$ が 1 増えると、$${a}$ が**1つ増える**だけ。${l.b.n ? `$${sOf(l, l.b)}$ は、ずっとそのまま。` : ''}`,
    [
      ...(smallInt(l)
        ? [{ play: [0, 1, 2, 3].map((k) => towersFig(l, k)), note: `$x$ が 1 増えるたびに、緑の $${a}$ が 1つ、上にのる`, ms: 800 }]
        : [{ play: [1, 2, 3].map((k) => stairsFig(l, { show: k })), note: `右へ $1$ 進むたびに、$${a}$ ずつ変わる` }]),
      { lines: [calc0(subLine(l, 1, 'b', 'k')), calc0(subLine(l, 2, 'b', 'k'))], note: `$x=1$ と $x=2$ をくらべると、ちがいは $${a}$ が 1つ分だけ` },
    ],
    l.b.n ? `増え方を決めるのは $${a}$ のほう。$${sOf(l, l.b)}$ は、増え方には関係しないよ。` : undefined,
  );
}
const whyProp = (l: Lin): Why =>
  why(
    '比例も、一次関数に入るの？',
    '比例 $y=ax$ は、一次関数 $y=ax+b$ の $b$ が $0$ のとき。だから、比例は一次関数の仲間。',
    [
      { lines: [eq('y', '#c{a}x#d{+b}'), eq('y', `${linPen(l)}#d{+0}`), eq('y', linPen(l))], note: '$+0$ は、たしても変わらないので書かない' },
      { play: [stairsFig(l, { show: 1 }), stairsFig(l, { show: 2 }), stairsFig(l)], note: '出発点が原点なだけで、増え方のきまりは同じ' },
    ],
    '「比例は一次関数ではない」と思いやすいけれど、ちゃんと入っているよ。',
  );
const whyMeaning = (l: Lin): Why =>
  why(
    '一次関数って、どういう意味？',
    '$y$ が $x$ の**一次式**で表されるとき、$y$ は $x$ の一次関数という。$a$、$b$ は**定数**（決まった数）で、$a$ は $0$ でない。',
    [
      { lines: [eq('y', '#c{a}x#d{+b}'), eq('y', linPen(l))], note: `$#c{a}x$ は $x$ に比例する部分、$#d{b}$ はいつも変わらない部分` },
      { text: `$x$ が 1 増えると $y$ は $#c{${nOf(l, l.a)}}$ ${l.a.n < 0 ? '変わる（減る）' : '増える'}。$x=0$ のとき、$y$ は $#d{${nOf(l, l.b)}}$。` },
    ],
    '$x$ の2乗や、分母の $x$ があったら、一次関数ではないよ。',
  );
/** 一次関数でないものの、わけ */
function whyNot(p: Isl): Why {
  const d = diffs(p.ys);
  if (p.type === 'const')
    return why(
      'なぜ、一次関数といえないの？',
      '$x$ がどう変わっても、$y$ は $'.concat(nMx(p.ys[0]!), '$ のまま。$a=0$ なので、$x$ の**一次式ではない**。'),
      [{ lines: [eq('y', '#c{a}x#d{+b}'), eq('y', `#c{0}x#d{${sMx(p.ys[0]!)}}`), eq('y', `#d{${nMx(p.ys[0]!)}}`)], note: '$x$ の項が消えて、数だけが残る' }, { text: '一次関数のグラフはななめの直線。これは $x$ 軸に平行な、よこの直線になる。' }],
      '一次関数というときは、$a$ は $0$ でない数。',
    );
  if (p.type === 'below') {
    const f = (i: number): string => `x=${p.xs[i]}→y=${nMx(p.ys[i]!)}`;
    return why(
      p.inv ? '反比例は、なぜ一次関数ではないの？' : '分母に $x$ があると、なぜだめなの？',
      '$x$ が分母にあると、$x$ が大きくなるほど、**変わり方が小さく**なっていく。「いつも同じだけ」にならない。',
      [
        { lines: [ctr(f(0)), ctr(f(1)), ctr(f(2))], note: `$y$ の変わり方は $${d[0] ? sMx(d[0]) : '×'}$、$${d[1] ? sMx(d[1]) : '×'}$。同じではない` },
        { text: '一次関数の「一次」は、$x$ が分母に無くて、2乗などもついていない、ということ。' },
      ],
      '「$x$ が増えると $y$ が減る」だけでは、一次関数とはいえないよ。減り方が、いつも同じかを見よう。',
    );
  }
  return why(
    '2乗があると、なぜちがうの？',
    '$x^{2}$ は $x×x$。$x$ が大きくなるほど、**増え方もどんどん変わって**いく。',
    [{ play: [1, 2, 3].map((k) => squaresFig(k)), note: '$x^{2}$ は、1辺が $x$ の正方形の面積。まわりにふえるますの数は $+3$、$+5$、$+7$ …と変わる' }],
    '$x$ が入っていれば何でも一次関数、ではないよ。$x$ の右上の数（指数）を見よう。',
  );
}
/** 1辺 k の正方形と、つぎにふえるます */
function squaresFig(k: number): Scene {
  const c = 30,
    x0 = 104,
    H = 146,
    y0 = H - 14;
  const els: El[] = [];
  for (let i = 0; i <= k; i++)
    for (let j = 0; j <= k; j++) {
      const add = i === k || j === k;
      els.push(boxAt(`c${i}-${j}`, x0 + i * c, y0 - (j + 1) * c, c, c, { pen: add ? 'c' : 'a', fill: add ? 0.4 : 0.14, w: 1.2 }));
    }
  els.push(txt('n', at(x0 + (k + 1) * c + 12, y0 - (k + 1) * c * 0.5), `#a{${k * k}}→${(k + 1) ** 2}`, { anchor: 'l', size: 15, bold: true }), txt('p', at(x0 + (k + 1) * c + 12, y0 - (k + 1) * c * 0.5 + 20), `#c{+${2 * k + 1}}`, { anchor: 'l', size: 16, bold: true }));
  return paper(els, H, `1辺 ${k} の正方形が 1辺 ${k + 1} になると、ますが ${2 * k + 1} こふえる`);
}

function islFig(p: Isl): FuncFig {
  const ts = [...p.ys, ...diffs(p.ys)].some((y) => y && y.d !== 1 && !(p.src?.l.dec && 1000 % y.d === 0));
  return new FuncFig({ xs: p.xs, ys: p.ys, top: HOP, bottom: ts ? HOP_TALL : HOP, dec: !!p.src?.l.dec, extra: [[0, 0]] });
}
function solveIsl(p: Isl): ReturnType<Mod<Isl>['solve']> {
  const b = steps(),
    F = islFig(p),
    l = p.src?.l;
  const ok = p.type === 'lin' || p.type === 'prop';
  const dec = !!l?.dec;
  const N = (v: Rat): string => nMx(v, dec);
  const its: Item[] | null = p.type === 'below' ? null : itemsE(p.e);
  const given = ok ? new Given(p.src!) : null;
  b.start(given ? given.line() : eq('y', p.type === 'below' || p.s === plainMx(its!) || p.type === 'const' ? p.s : cards(its!)), {
    label: '問題の式',
    goal: '一次関数といえるかを調べる',
    desc: '$x$ の値を1つ決めると、$y$ の値も1つに決まる。だから $y$ は $x$ の関数。その中でも一次関数といえるかを見る',
    fig: F.scene({ y: 'none', alt: `x が ${p.xs[0]} から ${p.xs[p.xs.length - 1]} までの表。y はまだ空いている。下は何も書いていないグラフ` }),
  });
  /* かっこをはずす・まとめる */
  if (given) given.tidy(b);
  else if (its && p.s !== plainMx(its)) {
    const line = (m: string): Line => eq('y', m);
    collect(b, expand(b, its, { line }), { line });
  } else if (its) collect(b, expand(b, its, { line: (m) => eq('y', m) }), { line: (m) => eq('y', m) });

  /* 表 */
  const x0 = p.xs[0];
  const D = diffs(p.ys),
    d0 = D.find((d): d is Rat => !!d)!;
  const src: E = ok ? linE(l!) : p.e;
  const put = (x: number): string => {
    const y = p.ys[p.xs.indexOf(x)];
    return y ? `${ok ? subLine(l!, x).replace(/=#c\{[^{}]*(\{[^{}]*\})*[^{}]*\}$/, '') : putX(src, paren(x))}=#c{${N(y)}}` : '×';
  };
  const usable = p.xs.filter((_, i) => p.ys[i]);
  const askX = usable[Math.min(usable.length - 1, 3)],
    askY = p.ys[p.xs.indexOf(askX)]!;
  b.group({
    label: '表をつくる',
    goal: '$x$ に数を入れて、$y$ の値を調べる',
    desc: `$x$ が $${p.xs[0]}$、$${p.xs[1]}$、$${p.xs[2]}$ …のときの $y$ を、表に書いた`,
    quiz: tableQuiz(p, askX, askY),
  });
  if (p.type === 'const') {
    b.step(eq('y', `#c{${N(p.ys[0]!)}}`), { label: 'x が何でも同じ', desc: `式に $x$ が無いので、$x$ がいくつでも $y=${N(p.ys[0]!)}$`, fig: F.scene({ alt: `表の y は、ぜんぶ ${alt(N(p.ys[0]!))}` }), fresh: true });
  } else {
    b.step(yRows([put(x0)]), {
      label: `x に ${x0} を入れる`,
      desc: `$x$ のかわりに $${x0}$ を書いて、計算する`,
      fig: F.scene({ y: [0], pick: { 0: 'b' }, alt: `x＝${x0} のとき y＝${alt(p.ys[0] ? N(p.ys[0]) : 'なし')}` }),
      fresh: true,
    });
    b.step(yRows([put(p.xs[1]), put(p.xs[2])]), {
      label: 'ほかの数も入れる',
      desc: `$x=${p.xs[1]}$、$x=${p.xs[2]}$ …も、同じように計算して表に書く`,
      fig: F.scene({ alt: `表。${p.xs.map((x, i) => `x＝${x} のとき y＝${p.ys[i] ? alt(N(p.ys[i]!)) : 'なし'}`).join('、')}` }),
      fresh: true,
    });
  }
  /* 増え方 */
  const hops = [...hopsAll('x', p.xs.length, '+1'), ...hopsAll('y', p.xs.length, (i) => (D[i] ? gainMx(D[i]!, dec) : '×'))];
  const list = D.map((d) => (d ? `$#c{${gainMx(d, dec)}}$` : '×')).join('、');
  b.add(say(ok ? `$x$ が $#b{1}$ 増えると、$y$ は**いつも** $#c{${sMx(l!.a, dec)}}$` : p.type === 'const' ? `$x$ が $#b{1}$ 増えても、$y$ は**変わらない**` : `$y$ の増え方は ${list}`), {
    label: '増え方をくらべる',
    goal: '$x$ が 1 増えるごとに、$y$ がどう変わるかを見る',
    desc: ok
      ? `表の下の矢印は、どこも $${sMx(l!.a, dec)}$。${l!.a.n < 0 ? 'いつも同じだけ減っている' : 'いつも同じだけ増えている'}`
      : p.type === 'const'
        ? '表の下の矢印は、どこも $0$。$y$ は動かない'
        : '表の下の矢印の数が、1つずつちがう。いつも同じではない',
    fig: F.scene({ hops, alt: `表の矢印。x は 1 ずつ増え、y の変わり方は ${D.map((d) => (d ? alt(gainMx(d, dec)) : 'なし')).join('、')}` }),
    why: ok ? whyStep(l!) : whyNot(p),
    quiz: stepQuiz(p, d0),
    fresh: true,
  });
  /* 式の形 */
  const curve: (El | false)[] =
    ok || p.type === 'const'
      ? F.g.line('f', qnum(l!.a), qnum(l!.b))
      : [F.g.fn('f', (x) => {
          try {
            return p.type === 'below' && x <= 0 ? NaN : qnumOf(p.e, x);
          } catch {
            return NaN;
          }
        }, p.type === 'below' ? { from: 0.05 } : {})];
  b.add([eq('y', '#c{a}x#d{+b}'), eq('y', ok ? (l!.b.n ? linPen(l!) : `${linPen(l!)}#d{+0}`) : p.type === 'const' ? `#c{0}x#d{${sMx(p.ys[0]!, dec)}}` : p.s)], {
    label: '式の形を見る',
    goal: '$y=ax+b$ の形かどうかを見る',
    desc:
      p.type === 'lin'
        ? `$a=#c{${N(l!.a)}}$、$b=#d{${N(l!.b)}}$。$y=ax+b$ の形なので、一次関数。グラフは直線になる`
        : p.type === 'prop'
          ? '$b=0$ と考えると、$y=ax+b$ の形。だから、比例も一次関数。グラフは原点を通る直線'
          : p.type === 'const'
            ? '$x$ の項が無い（$a=0$）。だから、一次関数とはいえない。グラフは、よこにまっすぐ'
            : p.type === 'below'
              ? '$x$ が分母にあるので、$y=ax+b$ の形ではない。グラフも直線にならない'
              : `$x^{${p.deg}}$ の項があるので、$y=ax+b$ の形ではない。グラフも直線にならない`,
    fig: F.scene({ hops, on: curve, alt: ok ? '点が一直線にならび、グラフは直線' : p.type === 'const' ? '点がよこ一列にならぶ、よこの直線' : '点をつなぐと、まがった線になる' }),
    why: p.type === 'prop' ? whyProp(l!) : ok ? whyMeaning(l!) : p.type === 'const' ? whyConstLine() : whyForm(p),
    quiz: formQuiz(p),
    fresh: true,
  });
  /* 遠い所でも確かめる */
  const v = (x: number): Rat | null => {
    try {
      return evalQ(p.e, { x: Q(x) });
    } catch {
      return null;
    }
  };
  const y10 = v(10),
    y11 = v(11);
  const far = y10 && y11 ? `$x=10$ のとき $y=${N(y10)}$、$x=11$ のとき $y=${N(y11)}$。` : '';
  return b.done({
    answer:
      p.type === 'lin' ? `一次関数と**いえる**\n（$a=${N(l!.a)}$、$b=${N(l!.b)}$）` : p.type === 'prop' ? `一次関数と**いえる**\n（比例。$a=${N(l!.a)}$、$b=0$）` : `一次関数と**いえない**\n${p.inv ? '（反比例）' : p.type === 'below' ? '（$x$ が分母にある）' : p.type === 'const' ? '（$x$ の項が無い）' : `（$x^{${p.deg}}$ の項がある）`}`,
    check: ok
      ? `はなれた所でも見てみよう。${far}ここでも $${sMx(l!.a, dec)}$。どこでも、同じだけ${l!.a.n < 0 ? '減って' : '増えて'}いる！`
      : p.type === 'const'
        ? `はなれた所でも見てみよう。${far}やっぱり変わらない。`
        : p.inv
          ? `かけ算で見てみよう。${p.xs.slice(0, 3).map((x, i) => `$${x}×${pMx(p.ys[i]!)}$`).join('、')} は、どれも $${nMx(p.inv)}$。いつも同じなのは、増え方ではなく $x×y$。だから**反比例**！`
          : `はなれた所でも見てみよう。${far}変わり方は $${y10 && y11 ? sMx(qsub(y11, y10)) : ''}$。はじめの $${gainMx(d0)}$ とは、ちがっている！`,
    doneGoal: '一次関数かどうか、分かった！',
  });
}
const qnumOf = (e: E, x: number): number => {
  const f = (t: E): number => {
    switch (t.k) {
      case 'n':
        return qnum(t.v);
      case 'v':
        return x;
      case '+':
        return t.a.reduce((s, u) => s + u.s * f(u.e), 0);
      case '*':
        return t.a.reduce((s, u) => (u.o === '/' ? s / f(u.e) : s * f(u.e)), 1);
      case '^':
        return f(t.b) ** f(t.n);
      case '(':
      case 'q':
        return f(t.e);
      case '/':
        return f(t.n) / f(t.d);
    }
  };
  return f(e);
};
/** ax＋b を、式の木にもどす（代入の行を作るため） */
const linE = (l: Lin): E => rExpr(vals('x', [linMx(l)]).f[0], '式', { vars: 'x' });

const whyConstLine = (): Why =>
  why('$a$ が $0$ だと、なぜだめなの？', '$a=0$ だと $x$ の項が消えて、$x$ がいくつでも $y$ が変わらない。「$x$ の一次式」と言えなくなる。', [{ text: '$x$ が $1$ でも $100$ でも、$y$ は同じ。$x$ を決める意味が無くなってしまう。だから、一次関数の $a$ は $0$ でない数と決めている。' }, { lines: [eq('y', '#c{0}×x#d{+b}'), eq('y', '#d{b}')], note: '$0$ に何をかけても $0$' }]);
const whyForm = (p: Isl): Why =>
  why(
    '「一次」って、何のこと？',
    '$x$ が**1つだけ**かけられている項を、一次の項という。$2x$ は一次、$x^{2}$ は二次。',
    [
      { lines: p.type === 'below' ? [eq('y', '2x+3', '='), eq('y', p.s)] : [eq('y', '2x+3'), eq('y', p.s)], note: p.type === 'below' ? '上は一次関数。下は、$x$ で**わって**いるので、一次の項ではない' : `上は一次関数。下には、$x^{${p.deg}}$ がある` },
      { text: 'グラフで見ると、上は**まっすぐな線**、下は**まがった線**になる。' },
    ],
    '$x$ があるかどうかだけで決めないこと。$x$ が「どこに」「どんな形で」あるかを見よう。',
  );

function tableQuiz(p: Isl, x: number, y: Rat): Quiz[] {
  const l = p.src?.l,
    dec = !!l?.dec,
    m = (q: Rat): string => `$y=${nMx(q, dec)}$`;
  const ng: ([string, string] | null | false)[] = [];
  if (p.type === 'const') ng.push([m(qadd(y, Q(x))), '式に $x$ が無いことに注目しよう'], [m(Q(x)), '式のどこにも $x$ が無いよ'], [m(Q(0)), '$x$ が何であっても、$y$ の値は式の通り']);
  else if (l) {
    const ax = qmul(l.a, Q(x));
    ng.push(l.b.n !== 0 && [m(ax), `$${sOf(l, l.b)}$ を、わすれずに計算しよう`], [m(qadd(qadd(l.a, Q(x)), l.b)), `$${linMx({ ...l, b: Q(0) })}$ は、$${nOf(l, l.a)}×x$ のことだよ`], l.a.n < 0 && [m(qadd(qneg(ax), l.b)), '負の数をかけるときの符号を、たしかめよう'], [m(qneg(y)), '符号を、もう一度たしかめよう'], [m(qadd(y, l.a)), `$x=${x}$ を入れているか、たしかめよう`]);
  } else if (p.type === 'below') ng.push([m(qmul(y, Q(x * x))), '分数の線は、わり算の意味だよ'], [m(qneg(y)), '符号を、もう一度たしかめよう'], [m(qadd(y, Q(1))), 'わり算を、もう一度してみよう']);
  else {
    const twice = coefOf(toPoly(p.e), 'x', p.deg);
    ng.push([m(qadd(qsub(y, qmul(twice, Q(x ** p.deg))), qmul(twice, Q(x * p.deg)))), `$x^{${p.deg}}$ は、$x$ を $${p.deg}$ 回かけるよ。$x×${p.deg}$ ではない`], [m(qneg(y)), '符号を、もう一度たしかめよう'], [m(qadd(y, Q(x))), '計算の順番は、累乗 → かけ算 → たし算 だよ']);
  }
  return choose(`$x=${x}$ のとき、$y$ の値は？`, m(y), ng);
}
function stepQuiz(p: Isl, d0: Rat): Quiz[] {
  const l = p.src?.l,
    dec = !!l?.dec,
    q = '$x$ が $1$ 増えると、$y$ はどう変わる？';
  const by = (v: Rat): string => (v.n < 0 ? `いつも $${nMx(qneg(v), dec)}$ 減る` : `いつも $${nMx(v, dec)}$ 増える`);
  if (p.type === 'const') return choose(q, '変わらない', [[by(p.ys[0]!), `$${nMx(p.ys[0]!)}$ は、$y$ の値そのものだよ`], ['いつも $1$ 増える', '表の $y$ の段を、左から見てみよう']]);
  if (l)
    return choose(q, by(l.a), [
      l.b.n !== 0 && [by(l.b), `$${nOf(l, l.b)}$ は、$x=0$ のときの $y$ の値だよ`],
      [by(qneg(l.a)), 'あとの値から、前の値をひいてみよう'],
      ['そのたびに、変わり方がちがう', '表のとなりどうしの差を、もう1か所でも計算してみよう'],
    ]);
  return choose(q, 'そのたびに、変わり方がちがう', [
    [by(d0), 'そのとなりの差も、計算してみよう'],
    ['変わらない', '表の $y$ の段を、左から見てみよう'],
  ]);
}
function formQuiz(p: Isl): Quiz[] {
  const q = '$y$ は $x$ の一次関数といえる？';
  const l = p.src?.l;
  if (p.type === 'lin')
    return choose(q, 'いえる。$y=ax+b$ の形だから', [
      l!.a.n < 0 && ['いえない。$y$ が減っていくから', '減っていくときも、$a$ が負の数なだけで、形は同じだよ'],
      ['いえない。比例ではないから', '比例は一次関数の仲間の1つ。$+b$ がついていても一次関数だよ'],
      [`いえない。$x=0$ のとき $y=${nOf(l!, l!.b)}$ だから`, '$x=0$ のときの値は、$0$ でなくてもよいよ'],
    ]);
  if (p.type === 'prop')
    return choose(q, 'いえる。$b=0$ の一次関数', [
      ['いえない。比例だから', '$y=ax+b$ の $b$ に $0$ を入れると、どんな形になるかな'],
      ['いえない。$b$ が無いから', '$b=0$ のときは、書かないだけだよ'],
    ]);
  if (p.type === 'const')
    return choose(q, 'いえない。$x$ の項が無いから', [
      [`いえる。$b=${nMx(p.ys[0]!)}$ だから`, '$a$ はいくつになるかな。$x$ が変わっても、$y$ は変わらないよ'],
      ['いえる。グラフが直線だから', 'よこの直線では、$x$ が増えても $y$ が増えないよ'],
    ]);
  if (p.type === 'below')
    return choose(q, 'いえない。$x$ が分母にあるから', [
      ['いえる。$x$ が入っているから', '$x$ が、どこに入っているかを見よう'],
      ['いえる。$y$ が変わっていくから', '変わり方は、いつも同じだったかな'],
    ]);
  return choose(q, `いえない。$x^{${p.deg}}$ があるから`, [
    ['いえる。$x$ が入っているから', '$x$ の右上の小さい数を見よう'],
    ['いえる。$x$ が増えると $y$ も変わるから', '変わり方は、いつも同じだったかな'],
  ]);
}

export const islMod: Mod<Isl> = {
  kind: {
    k: 'isl',
    name: '一次関数かどうか',
    group: '一次関数の式',
    sub: '式を見て、見分ける',
    form: '$y=$ {0}',
    f: [{ name: '式', keys: ['x', 'frac', 'paren', 'sq'], size: 'l' }],
    ex: [vals('isl', ['2x+3']), vals('isl', ['-5x']), vals('isl', ['[12/x]']), vals('isl', ['x^2']), vals('isl', ['4-3x']), vals('isl', ['2(x+1)-5']), vals('isl', ['[x/2]']), vals('isl', ['7'])],
    note: '$[12/x]$ や $x^{2}$ のような式も調べられる',
  },
  read: readIsl,
  text: (p) => `y＝${alt(p.s).replace(/=/g, '＝')} は一次関数？`,
  ask: (p) => ({ text: '$y$ が次の式で表されるとき、$y$ は $x$ の**一次関数**といえるかな？', lines: [eq('y', p.s)] }),
  start: () => '一次関数といえるかを調べる',
  solve: solveIsl,
};

/* ---- 図形（shape） ---- */

type ShapeV = 'sqp' | 'sqa' | 'rcp' | 'rca' | 'rci' | 'tri';
interface ShapeDef {
  v: ShapeV;
  t: string;
  /** 決まっている長さ（面積）の名前。無ければ使わない */
  c?: string;
  ask: (c: string) => string;
  /** y は何か、その単位（rich） */
  y: string;
  uy: string;
  f: (x: number, c: Rat) => Rat;
}
const SHAPES: ShapeDef[] = [
  { v: 'sqp', t: '正方形の周の長さ', ask: () => '1辺が $x$ cm の正方形の、周の長さを $y$ cm とする。', y: '周の長さ', uy: 'cm', f: (x) => Q(4 * x) },
  { v: 'sqa', t: '正方形の面積', ask: () => '1辺が $x$ cm の正方形の、面積を $y$ cm² とする。', y: '面積', uy: 'cm²', f: (x) => Q(x * x) },
  { v: 'rcp', t: '長方形の周の長さ', c: 'たて', ask: (c) => `たてが $${c}$ cm、よこが $x$ cm の長方形の、周の長さを $y$ cm とする。`, y: '周の長さ', uy: 'cm', f: (x, c) => qmul(Q(2), qadd(c, Q(x))) },
  { v: 'rca', t: '長方形の面積', c: 'たて', ask: (c) => `たてが $${c}$ cm、よこが $x$ cm の長方形の、面積を $y$ cm² とする。`, y: '面積', uy: 'cm²', f: (x, c) => qmul(c, Q(x)) },
  { v: 'rci', t: '面積が決まった長方形', c: '面積', ask: (c) => `面積が $${c}$ cm² の長方形の、よこを $x$ cm、たてを $y$ cm とする。`, y: 'たての長さ', uy: 'cm', f: (x, c) => qmul(c, Q(1, x)) },
  { v: 'tri', t: '三角形の面積', c: '底辺', ask: (c) => `底辺が $${c}$ cm、高さが $x$ cm の三角形の、面積を $y$ cm² とする。`, y: '面積', uy: 'cm²', f: (x, c) => qmul(qmul(Q(1, 2), c), Q(x)) },
];
export interface Shape {
  k: 'shape';
  d: ShapeDef;
  c: Rat;
  cs: string;
  /** 一次関数になるとき */
  l?: Lin;
}
function readShape(v: Parameters<Mod<Shape>['read']>[0]): Shape {
  const d = SHAPES.find((s) => s.v === rOpt(v, 0, SHAPES.map((x) => x.v)))!;
  let c = Q(1),
    cs = '';
  if (d.c) {
    if (!v.f[0].length) throw new UserError(`${d.c}を入れてください`);
    c = rNum(v.f[0], d.c, { pos: true, max: 100 });
    if (c.d > 10) throw new UserError(`${d.c}は、もう少しきりのよい数にしてください`);
    cs = nodesStr(v.f[0]);
  }
  const dec = cs.includes('.');
  const l: Lin | undefined = d.v === 'sqp' ? { a: Q(4), b: Q(0), dec } : d.v === 'rcp' ? { a: Q(2), b: qmul(Q(2), c), dec } : d.v === 'rca' ? { a: c, b: Q(0), dec } : d.v === 'tri' ? { a: qmul(c, Q(1, 2)), b: Q(0), dec } : undefined;
  return { k: 'shape', d, c, cs, ...(l ? { l } : {}) };
}
const XS = [1, 2, 3, 4];
/** 表の列の真下に、x＝1, 2, 3, 4 のときの図形をならべる図 */
class ShapeFig {
  readonly F: FuncFig;
  readonly ys: Rat[];
  private readonly p: Shape;
  private readonly bottom: number;

  constructor(p: Shape) {
    this.p = p;
    this.ys = XS.map((x) => p.d.f(x, p.c));
    const tall = [...this.ys, ...diffs(this.ys)].some((q) => q && q.d !== 1 && !p.cs.includes('.') && !(10 % q.d === 0));
    this.bottom = tall ? HOP_TALL : HOP;
    this.F = new FuncFig({ xs: XS, ys: this.ys, names: ['x"（cm）"', p.d.uy === 'cm' ? 'y"（cm）"' : 'y"（cm²）"'], top: HOP, bottom: this.bottom, plane: false, dec: !tall, h: 238, size: 14 });
  }
  /** k 番目までの図形。diff なら、1つ前からふえた所に色をつける */
  private shapes(k: number, diff: boolean): El[] {
    const { p } = this,
      v = p.d.v,
      out: El[] = [];
    const base = 222,
      top = HOP + 52 + this.bottom + 8,
      H = base - top;
    const c = qnum(p.c);
    for (let i = 0; i < k; i++) {
      const x = XS[i],
        cx = this.F.cell(1, i)[0];
      const id = `s${i}`;
      if (v !== 'tri') out.push(txt(`${id}x`, at(cx, base + 9), `#b{${x}}`, { size: 12.5, bold: true }));
      const main: { pen: Pen; fill: number; w: number } = { pen: 'a', fill: 0.14, w: 1.8 };
      if (v === 'sqp' || v === 'sqa') {
        const q = Math.min(15.5, H / 4),
          w = x * q,
          x0 = cx - w / 2,
          y0 = base - w;
        out.push(boxAt(id, x0, y0, w, w, main));
        if (v === 'sqa') {
          for (let j = 1; j < x; j++) out.push(seg(`${id}v${j}`, at(x0 + j * q, y0), at(x0 + j * q, base), { pen: 'a', w: 0.9, o: 0.6 }), seg(`${id}h${j}`, at(x0, y0 + j * q), at(x0 + w, y0 + j * q), { pen: 'a', w: 0.9, o: 0.6 }));
          if (diff && i) out.push(poly(`${id}n`, [at(x0 + w - q, base), at(x0 + w, base), at(x0 + w, y0), at(x0, y0), at(x0, y0 + q), at(x0 + w - q, y0 + q)], { pen: 'c', fill: 0.42, w: 1.6, enter: 'fade' }));
        } else if (diff && i) {
          const s = { pen: 'c' as const, w: 5 };
          out.push(seg(`${id}n1`, at(x0 + w - q, base), at(x0 + w, base), s), seg(`${id}n2`, at(x0 + w, y0 + q), at(x0 + w, y0), s), seg(`${id}n3`, at(x0 + w, y0), at(x0 + w - q, y0), s), seg(`${id}n4`, at(x0, y0 + q), at(x0, y0), s));
        }
      } else if (v === 'rcp' || v === 'rca') {
        const q = 15.5,
          h = Math.min(H - 4, Math.max(26, c * q)),
          w = x * q,
          x0 = cx - w / 2,
          y0 = base - h;
        out.push(boxAt(id, x0, y0, w, h, main));
        if (v === 'rca') {
          for (let j = 1; j < x; j++) out.push(seg(`${id}v${j}`, at(x0 + j * q, y0), at(x0 + j * q, base), { pen: 'a', w: 0.9, o: 0.6 }));
          if (diff && i) out.push(boxAt(`${id}n`, x0 + w - q, y0, q, h, { pen: 'c', fill: 0.42, w: 1.6 }));
        } else if (diff && i) out.push(seg(`${id}n1`, at(x0 + w - q, base), at(x0 + w, base), { pen: 'c', w: 5 }), seg(`${id}n2`, at(x0 + w - q, y0), at(x0 + w, y0), { pen: 'c', w: 5 }));
        if (i === 0) out.push(txt('ct', at(x0 - 5, y0 + h / 2), p.cs, { anchor: 'r', size: 13, pen: 'd', bold: true }));
      } else if (v === 'rci') {
        const q = Math.min(15.5, H / c),
          w = x * q,
          h = (c / x) * q,
          x0 = cx - w / 2;
        out.push(boxAt(id, x0, base - h, w, h, main));
      } else {
        const w = 58,
          h = x * Math.min(24, H / 4),
          pre = (x - 1) * Math.min(24, H / 4);
        out.push(poly(id, [at(cx - w / 2, base), at(cx + w / 2, base), at(cx + 6, base - h)], { ...main, enter: 'fade' }));
        if (diff && i) out.push(poly(`${id}n`, [at(cx - w / 2, base), at(cx + 6, base - pre), at(cx + w / 2, base), at(cx + 6, base - h)], { pen: 'c', fill: 0.42, w: 1.4, enter: 'fade' }));
        if (i === 0) out.push(txt('ct', at(cx, base + 9), p.cs, { size: 12.5, pen: 'd', bold: true }));
      }
    }
    return out;
  }
  show(k: number, o: { hops?: boolean; diff?: boolean; y?: number } = {}): Scene {
    const { F, ys } = this,
      D = diffs(ys),
      dec = this.p.cs.includes('.') || ys.every((y) => 10 % y.d === 0);
    return F.scene({
      y: Array.from({ length: o.y ?? k }, (_, i) => i),
      ...(o.hops ? { hops: [...hopsAll('x', 4, '+1'), ...hopsAll('y', 4, (i) => sMx(D[i]!, dec))] } : {}),
      over: this.shapes(k, !!o.diff),
      alt: `x＝1${k > 1 ? `〜${k}` : ''} のときの${this.p.d.t}の図${o.y === 0 ? '' : `。y は ${ys.slice(0, k).map((y) => alt(nMx(y, dec))).join('、')}`}${o.diff ? '。1つ前からふえた所に、色がついている' : ''}`,
    });
  }
}
function solveShape(p: Shape): ReturnType<Mod<Shape>['solve']> {
  const b = steps(),
    G = new ShapeFig(p),
    { d, l, cs } = p,
    v = d.v;
  const dec = cs.includes('.') || G.ys.every((y) => 10 % y.d === 0),
    N = (q: Rat): string => nMx(q, dec);
  const ok = !!l;
  /** x の値での計算の書き方 */
  const how = (x: string): string => ({ sqp: `${x}×4`, sqa: `${x}×${x}`, rcp: `(${cs}+${x})×2`, rca: `${cs}×${x}`, rci: `${cs}÷${x}`, tri: `[1/2]×${cs}×${x}` })[v];
  const D = diffs(G.ys) as Rat[];
  b.start(say(d.ask(cs)), {
    label: '図で見る',
    goal: `${d.y}を $x$ の式で表す`,
    desc: v === 'rci' ? 'よこを長くすると、たては短くなる。面積は変わらない' : '$x$ が $1$、$2$、$3$、$4$ と大きくなるときの図をならべてみる',
    fig: G.show(4, { y: 0 }),
  });
  const wrong: Record<ShapeV, [string, string][]> = {
    sqp: [['$9$', '周の長さは、4つの辺をぜんぶたしたものだよ'], ['$6$', '辺は 2本だけではないよ'], ['$7$', '$3$ の 4本分だよ']],
    sqa: [['$12$', 'それは周の長さ。面積は、たて×よこだよ'], ['$6$', '$3×2$ ではなく、$3×3$ だよ'], ['$16$', '$x=3$ の図を見よう']],
    rcp: [[`$${N(qadd(p.c, Q(3)))}$`, 'たてとよこは、2本ずつあるよ'], [`$${N(qmul(p.c, Q(3)))}$`, 'それは面積。周の長さは、4つの辺をたしたもの'], [`$${N(qadd(qmul(Q(2), p.c), Q(3)))}$`, 'よこも 2本あるよ']],
    rca: [[`$${N(qmul(Q(2), qadd(p.c, Q(3))))}$`, 'それは周の長さ。面積は、たて×よこだよ'], [`$${N(qadd(p.c, Q(3)))}$`, 'たすのではなく、かけるよ'], [`$${N(qmul(p.c, Q(2)))}$`, '$x=3$ の図を見よう']],
    rci: [[`$${N(qmul(p.c, Q(3)))}$`, '面積をよこでわると、たてが出るよ'], [`$${N(qsub(p.c, Q(3)))}$`, 'たて×よこ＝面積、から考えよう'], [`$${N(G.ys[1])}$`, '$x=3$ のときを計算しよう']],
    tri: [[`$${N(qmul(p.c, Q(3)))}$`, '三角形の面積は、底辺×高さの半分だよ'], [`$${N(qadd(p.c, Q(3)))}$`, 'たすのではなく、かけるよ'], [`$${N(G.ys[1])}$`, '$x=3$ のときを計算しよう']],
  };
  b.group({
    label: '表をつくる',
    goal: `$x$ が 1、2、3、4 のときの${d.y}を求める`,
    desc: `${d.y}は $${how('x')}$ で求められる`,
    quiz: choose(`$x=3$ のときの${d.y}は？`, `$${N(G.ys[2])}$`, wrong[v]),
  });
  b.step(eq('y', `${how('#b{1}')}=#c{${N(G.ys[0])}}`), { label: 'x＝1 のとき', desc: `図の、いちばん左。${d.y}は $${N(G.ys[0])}$ ${d.uy}`, fig: G.show(1), fresh: true });
  b.step([2, 3, 4].map((x) => eq('y', `${how(`#b{${x}}`)}=#c{${N(G.ys[x - 1])}}`)), { label: 'x＝2, 3, 4 のとき', desc: '同じ計算を、$x$ の値だけ変えてくり返す', fig: G.show(4), fresh: true });
  const list = D.map((q) => `$#c{${sMx(q, dec)}}$`).join('、');
  b.add(say(ok ? `$x$ が $#b{1}$ 増えると、$y$ は**いつも** $#c{${sMx(D[0], dec)}}$` : `$y$ の変わり方は ${list}`), {
    label: '増え方を見る',
    goal: `$x$ が 1 増えるごとに、$y$ がどう変わるかを見る`,
    desc: { sqp: '1辺が 1 cm のびると、4つの辺が 1 cm ずつのびる。だから、いつも $+4$', sqa: 'ふえるますの数が、$3$、$5$、$7$ と、だんだん多くなる', rcp: 'よこの辺は、上と下の 2本。1 cm ずつのびて、いつも $+2$', rca: `よこが 1 cm のびると、たて $${cs}$ cm の列が 1つふえる`, rci: 'よこを長くしていくと、たての減り方は、だんだん小さくなる', tri: `高さが 1 cm 高くなると、面積は $[1/2]×${cs}$ ずつふえる` }[v],
    fig: G.show(4, { hops: true, diff: true }),
    why: shapeWhy(p, G),
    quiz: choose('$x$ が $1$ 増えると、$y$ はどう変わる？', ok ? `いつも $${N(D[0])}$ 増える` : 'そのたびに、変わり方がちがう', ok ? [
      ['そのたびに、変わり方がちがう', '図の、緑の所をくらべてみよう'],
      v === 'rcp' && [`いつも $${N(qmul(Q(2), p.c))}$ 増える`, 'たての辺は、のびていないよ'],
      v === 'sqp' && ['いつも $1$ 増える', '辺は、いくつあるかな'],
      v !== 'sqp' && ['いつも $1$ 増える', '$x$ の増え方ではなく、$y$ の増え方を見よう'],
      [`いつも $${N(qmul(D[0], Q(2)))}$ 増える`, '表の、となりどうしの差を計算してみよう'],
    ] : [
      [D[0].n < 0 ? `いつも $${N(qneg(D[0]))}$ 減る` : `いつも $${N(D[0])}$ 増える`, 'そのとなりの差も、計算してみよう'],
      ['変わらない', '表の $y$ の段を、左から見てみよう'],
    ]),
    fresh: true,
  });
  /* 式にする */
  const res = l ? `y=${linMx(l)}` : v === 'sqa' ? 'y=x^{2}' : `y=[${cs}/x]`;
  /* 面積が 1 だと、1x や x/1 が、ふつうの x と同じになる */
  const one = qeq(p.c, Q(1));
  const ngF: Record<ShapeV, [string, string][]> = {
    sqp: [['$y=x^{2}$', 'それは面積の式だよ'], ['$y=x+4$', '4本分だから、かけるよ'], ['$y=2x$', '辺は 4つあるよ']],
    sqa: [['$y=4x$', 'それは周の長さの式だよ'], ['$y=2x$', '$x×2$ ではなく、$x×x$ だよ']],
    rcp: [[`$y=${cs}x$`, 'それは面積の式だよ'], [`$y=x+${cs}$`, 'たてもよこも、2本ずつあるよ'], [`$y=2x+${cs}$`, 'たても 2本あるよ']],
    rca: [[`$y=2x+${N(qmul(Q(2), p.c))}$`, 'それは周の長さの式だよ'], [`$y=x+${cs}$`, 'たすのではなく、かけるよ']],
    rci: [[`$y=${one ? '' : cs}x$`, 'たて×よこ＝面積。$y$ を求めるには、面積をよこでわるよ'], [`$y=${cs}-x$`, 'ひくのではなく、わるよ'], ...(one ? [] : [[`$y=[x/${cs}]$`, 'わられるのは、面積のほうだよ'] as [string, string]])],
    tri: [[`$y=${cs}x$`, 'それは平行四辺形の面積。三角形は、その半分だよ'], [`$y=x+${cs}$`, 'たすのではなく、かけるよ']],
  };
  b.group({ label: '式にする', goal: '$x$ を使って、$y$ を表す', desc: `$${res}$`, quiz: choose('$y$ を $x$ の式で表すと、どれ？', `$${res}$`, ngF[v]) });
  if (v === 'rci') {
    b.step(eq('x×y', cs), { label: '面積の式を書く', desc: 'よこ × たて ＝ 面積', fresh: true });
    b.step(eq('y', `[${cs}/x]`), { label: 'y＝の形にする', desc: '両辺を $x$ でわる', why: why('なぜ、$x$ でわるの？', 'たて × よこ ＝ 面積。たてを知りたいときは、**面積 ÷ よこ**。', [{ lines: [eq('x×y', cs), eq('[x×y/x]', `[${cs}/x]`), eq('y', `[${cs}/x]`)], note: '左辺の $x$ が消えて、$y$ だけになる' }]) });
  } else {
    const W: Partial<Record<ShapeV, string>> = { sqp: '#a{"1辺"}×4', sqa: '#a{"1辺"}×#a{"1辺"}', rcp: '(#d{"たて"}+#a{"よこ"})×2', rca: '#d{"たて"}×#a{"よこ"}', tri: '[1/2]×#d{"底辺"}×#a{"高さ"}' };
    b.step(eq(`"${d.y}"`, W[v]!), { label: '公式を思い出す', desc: { sqp: '正方形は、4つの辺の長さが等しい', sqa: '正方形の面積の公式', rcp: 'たてとよこが、2本ずつある', rca: '長方形の面積の公式', rci: '', tri: '三角形の面積の公式' }[v], fresh: true });
    b.step(eq('y', v === 'sqa' ? 'x×x' : v === 'rcp' ? `2(x+${cs})` : how('x').replace(/x×4/, 'x×4')), { label: 'x と数を入れる', desc: `変わる長さを $x$ と書く`, fresh: true });
    b.step(eq('y', res.slice(2)), {
      label: '式を整理する',
      desc: v === 'rcp' ? `かっこの外の $2$ を、どちらにもかける。$2×${cs}=${N(qmul(Q(2), p.c))}$` : v === 'sqa' ? '$x×x$ は $x^{2}$ と書く' : '数を前に書いて、× を省く',
      why:
        v === 'rcp'
          ? why('$+$ の数は、図のどこにあるの？', `よこ $x$ をちぢめて $0$ にしても、**たての 2本は残る**。それが $${sMx(qmul(Q(2), p.c), dec)}$。`, [{ lines: [eq('y', `#c{2}x#d{+${N(qmul(Q(2), p.c))}}`)], note: `$#c{2}x$ は上と下の辺、$#d{${N(qmul(Q(2), p.c))}}$ はたての 2本分` }, { fig: G.show(4, { hops: true, diff: true }), note: 'のびるのは、上と下の辺だけ' }])
          : why('文字の式の、書き方のきまり', '数は文字の**前**に書き、× は省く。同じ文字の積は、累乗で書く。', [{ lines: [ctr('x×4=4x'), ctr('x×x=x^{2}')], note: '$4x$ と $x^{2}$ は、まったくちがう式' }]),
    });
  }
  b.add([eq('y', '#c{a}x#d{+b}'), eq('y', l ? (l.b.n ? linPen(l) : `${linPen(l)}#d{+0}`) : res.slice(2))], {
    label: '一次関数か確かめる',
    goal: '$y=ax+b$ の形かどうかを見る',
    desc: l ? (l.b.n ? '$y=ax+b$ の形なので、一次関数' : '$b=0$ と考えると、$y=ax+b$ の形。比例も一次関数の仲間') : v === 'sqa' ? '$x^{2}$ があるので、$y=ax+b$ の形ではない' : '$x$ が分母にあるので、$y=ax+b$ の形ではない（反比例）',
    fig: G.show(4, { hops: true }),
    why: l
      ? l.b.n
        ? whyMeaning(l)
        : whyProp(l)
      : why('「増える・減る」だけでは、だめなの？', '一次関数は、増え方（減り方）が**いつも同じ**もの。変わり方がちがえば、一次関数ではない。', [{ lines: D.slice(0, 3).map((q, i) => ctr(`x:${i + 1}→${i + 2}、y:#c{${sMx(q, dec)}}`)), note: '変わり方が、1つずつちがう' }], '式の形（$y=ax+b$）と、増え方（いつも同じ）の、どちらで見ても答えは同じになるよ。'),
    quiz: choose('$y$ は $x$ の一次関数といえる？', l ? (l.b.n ? 'いえる。$y=ax+b$ の形だから' : 'いえる。$b=0$ の一次関数') : v === 'sqa' ? 'いえない。$x^{2}$ があるから' : 'いえない。$x$ が分母にあるから', [
      l && !l.b.n && ['いえない。比例だから', '$y=ax+b$ の $b$ に $0$ を入れると、どんな形になるかな'],
      l && ['いえない。図形の問題だから', '場面が何であっても、式の形で決まるよ'],
      l && ['いえない。増え方が変わるから', '表の下の矢印を、もう一度見よう'],
      !l && ['いえる。$x$ が入っているから', '$x$ が、どんな形で入っているかを見よう'],
      !l && ['いえる。$x$ が増えると $y$ も変わるから', '変わり方は、いつも同じだったかな'],
    ]),
    fresh: true,
  });
  const y10 = d.f(10, p.c);
  return b.done({
    answer: `$${res}$\n一次関数と**${ok ? 'いえる' : 'いえない'}**`,
    check: l ? `$x=10$ のときは、図で考えると $${how('10')}=${N(y10)}$。式で計算しても $${l.b.n ? `${N(l.a)}×10${sMx(l.b, dec)}` : `${N(l.a)}×10`}=${N(y10)}$。合っている！` : `表の変わり方は ${D.map((q) => `$${sMx(q, dec)}$`).join('、')}。同じではないので、一次関数ではない。式の形で見た答えと合っている！`,
    doneGoal: '式と、一次関数かどうかが分かった！',
  });
}
function shapeWhy(p: Shape, G: ShapeFig): Why {
  const v = p.d.v;
  const play = { play: [G.show(2, { diff: true }), G.show(3, { diff: true }), G.show(4, { diff: true })], note: '緑の所が、1つ前の図からふえた分' };
  if (v === 'rci')
    return why('なぜ、減り方が小さくなるの？', '面積が同じまま、よこを 1 cm ずつ長くする。**よこが長いほど、たてを少しけずるだけ**で足りる。', [{ fig: G.show(4), note: `どの長方形も、面積は $${p.cs}$ cm²` }, { lines: XS.slice(0, 3).map((x, i) => ctr(`${x}×${nMx(G.ys[i], p.cs.includes('.'))}=${p.cs}`)), note: 'かけると、いつも同じ' }]);
  if (v === 'sqa') return why('なぜ、増え方が変わるの？', '正方形が大きいほど、まわりに足すマス目の数も**多く**なる。だから、増え方が同じにならない。', [play, { text: '$1→4→9→16$。ふえた分は $+3$、$+5$、$+7$。' }], '「周の長さ」はいつも $+4$、「面積」はそうならない。同じ正方形でもちがうよ。');
  return why(
    'なぜ、いつも同じだけ増えるの？',
    { sqp: '正方形の辺は 4つ。$x$ が 1 増えると、**4つの辺が 1 ずつ**のびる。', rcp: 'のびるのは、上と下の辺だけ。$x$ が 1 増えると、**2本が 1 ずつ**のびる。', rca: `$x$ が 1 増えると、たて $${p.cs}$ cm の**同じ形の列**が、1つふえる。`, tri: `$x$ が 1 増えると、底辺 $${p.cs}$ cm で高さ $1$ cm の三角形と、**同じ面積**がふえる。`, sqa: '', rci: '' }[v],
    [play],
    { sqp: '面積のほうは、同じだけ増えるとは限らないよ。', rcp: `たての $${p.cs}$ cm は、$x$ が変わっても変わらない。`, rca: undefined, tri: undefined, sqa: undefined, rci: undefined }[v],
  );
}
export const shapeMod: Mod<Shape> = {
  kind: {
    k: 'shape',
    name: '図形を式にする',
    group: '一次関数の式',
    sub: '周の長さ・面積など',
    form: '{a}\n決まっている長さ・面積 {0}',
    f: [{ name: '決まっている長さ', keys: ['frac'], ops: '.', size: 'm' }],
    o: [{ name: '図形', items: SHAPES.map((s) => ({ v: s.v, t: s.t })) }],
    ex: [vals('shape', ['5'], ['rcp']), vals('shape', [''], ['sqp']), vals('shape', [''], ['sqa']), vals('shape', ['12'], ['rci']), vals('shape', ['6'], ['tri']), vals('shape', ['4'], ['rca'])],
    note: '正方形をえらんだときは、長さの欄は空のままでよい',
  },
  read: readShape,
  text: (p) => `${p.d.t}${p.d.c ? `（${p.d.c} ${alt(p.cs)}）` : ''}を式に`,
  ask: (p) => ({ text: `${p.d.ask(p.cs)}\n$y$ を $x$ の式で表そう。$y$ は $x$ の一次関数といえる？` }),
  start: () => '$y$ を $x$ の式で表す',
  solve: solveShape,
};
