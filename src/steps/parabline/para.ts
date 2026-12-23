/* 放物線が出てくる手。言葉・色・動きを、どの型でもそろえる。
 *   cxOf 問題の図　yHand 放物線の上の点の y 座標　aHand 通る点から a を求める　crossHand 放物線と直線の交点
 *   splitHand たての線で三角形を2つに分けて面積を求める　solveQuad 二次方程式を1まとまりで　finish しめくくり */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import type { El, Pen, Scene } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { Quad, bMx, type QuadRoots } from '../../kit/quad.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { O, abMx, alt, areaQ, ask, askN, askP, askW, lnMx, lt, meetP, minus, nP, onP, pMxy, paMx, pair, qmax, qmin, rootsOf, side, sqCalc, su, suLin, suMx, suN, triN, yOn, type Ln, type Pt, type Su } from './base.ts';
import { Board, Cx, moving, type AnyP, type Part } from './board.ts';
import { HALF, sHalf } from './hands.ts';

/* ---- 問題の図 ---- */

export interface FigO {
  /** ほかに図に入れたい点 */
  see?: readonly AnyP[];
  h?: number;
  same?: boolean;
  later?: (b: Board) => Part[];
  /** 放物線の名前（式や ①） */
  name?: string;
}
/** 放物線 y＝ax² と、その上の点。点は、はじめは名前だけ（座標は、求めてから書く） */
export function cxOf(a: Rat, ps: readonly (readonly [n: string, x: Rat, a?: Rat])[], o: FigO = {}): Cx {
  const pts = ps.map(([, x, k]) => onP(k ?? a, x)),
    /* 放物線の両がわの枝が見えるように、反対がわも少し入れる */
    w = Math.max(...pts.map((p) => Math.abs(qnum(p[0]))), ...(o.see ?? []).map((p) => Math.abs(typeof p[0] === 'number' ? p[0] : qnum(p[0]))), 2) * 0.62,
    bd = new Board([O, ...pts, ...(o.see ?? []), [-w, 0], [w, 0]], { h: o.h, same: o.same, later: o.later });
  const cx = new Cx(bd).put('f', bd.para('f', a, { name: o.name }));
  ps.forEach(([n], i) => cx.put(`d${n}`, bd.dot(n, pts[i], { v: n })));
  return cx;
}
/** x 座標だけが分かっている点：x 軸の上に、だいだいの点で書く */
export function xMarks(cx: Cx, ps: readonly (readonly [string, Rat])[]): Part[] {
  return ps.filter(([, x]) => x.n).flatMap(([n, x]) => [...cx.bd.dot(`x${n}`, [x, Q0], { v: '', pen: 'b', hollow: true, r: 4.5 })]);
}
/** 名前だけの点を、座標つきにする */
export const known = (cx: Cx, n: string, p: Pt, pen?: Pen): Cx => cx.put(`d${n}`, cx.bd.dot(n, p, pen ? { pen } : {}));

/* ---- なぜ？ ---- */

export function whyOn(a: Rat, x: Rat, n: string): Why {
  const big = qmax(qabs(x), Q1),
    xs = [qneg(big), qneg(qmul(HALF, big)), qmul(HALF, big), big],
    bd = new Board([O, ...xs.map((k) => onP(a, k))], { h: 200 });
  const f = (k: Rat): Scene => {
    const p = onP(a, k);
    return bd.scene([...bd.para('f', a), bd.seg('g', [k, Q0], p, { pen: 'c', dash: true, w: 2.4 }), ...bd.dot('x', [k, Q0], { v: '', pen: 'b' }), ...bd.dot('m', p, { v: pMxy(p), pen: 'e' })], 'x 座標を決めると、放物線の上の点が1つに決まる');
  };
  return why(
    'なぜ、x を入れると y が分かるの？',
    `放物線は、**$${paMx(a)}$ に合う点を、ぜんぶ集めたもの**。だから、$x$ 座標を決めると、$y$ 座標も1つに決まる。`,
    [
      { play: xs.map(f), ms: 1000, note: '#b{だいだい}の点（$x$ 座標）から、放物線にぶつかるまで、たてに進む。その高さが $y$ 座標' },
      { lines: ctr(`${n}": "x=${nMx(x)}" → "y=${nMx(yOn(a, x))}`) },
    ],
    x.n < 0 ? `負の数の2乗は、正の数。$${bMx(x)}^2=${nMx(qmul(x, x))}$ で、$${nMx(qneg(qmul(x, x)))}$ ではないよ。` : `2乗は「同じ数を2回かける」。$${bMx(x)}^2$ は、$${nMx(x)}×2$ とはちがうよ。`,
  );
}
/** 直線の式の公式 y＝a(p＋q)x−apq。わけもつける */
export function whyShort(a: Rat, p: Rat, q: Rat, l: Ln): Why {
  const A = nMx(a),
    ak = qeq(a, Q1) ? '' : qeq(a, Q(-1)) ? '-' : A;
  return why(
    'もっと早く求める方法は、ないの？',
    `放物線 $y=ax^2$ の上の2点の $x$ 座標が $p$、$q$ のとき、直線の式は **$y=a(p+q)x-apq$**。`,
    [
      { lines: [eq('"傾き"', `[aq^2-ap^2/q-p]`), eq('', `[a(q+p)(q-p)/q-p]`), eq('', 'a(p+q)')], note: '$q^2-p^2=(q+p)(q-p)$ と因数分解できるので、$q-p$ が約分できる' },
      { lines: [eq('"切片"', 'ap^2-a(p+q)×p'), eq('', '-apq')], note: '$y=a(p+q)x+b$ に、点 $(p," "ap^2)$ を入れて、$b$ について解いた' },
      { lines: [eq('"傾き"', `${ak ? `${ak}${ak === '-' ? '' : '×'}(${nMx(p)}+${pMx(q)})` : `${nMx(p)}+${pMx(q)}`}=${nMx(l.a)}`), eq('"切片"', `-${ak.startsWith('-') ? `(${A})×` : ak ? `${A}×` : ''}${ak ? pMx(p) : bMx(p)}×${pMx(q)}=${nMx(l.b)}`)], note: 'この問題の数でも、同じ答えになる' },
    ],
    `傾きは $a(q-p)$ ではなく、**$a(p+q)$**。使えるのは、2つの点が**同じ放物線 $y=ax^2$ の上**にあるときだけ。`,
  );
}
/** 交点は、両方の式に合う */
export function whyBoth(a: Rat, l: Ln, xs: readonly number[], n: string): Why {
  const f = (x: number): readonly [number, number] => [x, qnum(l.a) * x + qnum(l.b)],
    ps = xs.map(f),
    bd = new Board([O, ...ps, [-2, 0], [2, 0]], { h: 200 });
  const s = (k: 0 | 1 | 2): Scene => bd.scene([...bd.para('f', a, { o: k === 1 ? 0.3 : 1 }), ...(k ? bd.line('l', l, { pen: 'd' }) : []), ...(k === 2 ? ps.flatMap((p, i) => bd.dot(n[i] ?? 'A', p, { v: n[i] ?? '', pen: 'e', hot: true })) : [])], k === 2 ? '放物線と直線の、どちらの上にもある点が交点' : 'グラフの上の点は、その式に合う');
  return why(
    'なぜ、2つの式を ＝ でつなぐの？',
    `交点は、放物線の上にも、直線の上にもある。だから、交点の $x$、$y$ は**両方の式に合う**。`,
    [
      { play: [s(0), s(1), s(2)], ms: 1200, note: '放物線の上の点は、放物線の式に合う。直線の上の点は、直線の式に合う。両方に合うのは、**交点だけ**' },
      { lines: [ctr(`y=#a{${coefMx(a, 'x^2')}}`), ctr(`y=#d{${abMx(l.a, l.b)}}`), ctr(`#a{${coefMx(a, 'x^2')}}=#d{${abMx(l.a, l.b)}}`)], note: '同じ点なので、$y$ は同じ数。だから、右辺どうしも等しい' },
    ],
    '$x$ が2つ出たら、交点も2つ。片方だけで終わらないように。',
  );
}
/** たての線で分けると、底辺が共通になる */
export function whySplit(t: SplitO): Why {
  const { A, B, V, D } = t,
    bd = new Board([A, B, V, D, O], { h: 210 }),
    inn = inside(t),
    s = side(t.nV, t.nD),
    ax = !V[0].n,
    line = ax ? '$y$ 軸' : `線分 $${s}$`;
  const base = [bd.seg('vd', V, D, { pen: 'c', w: 4.5 }), ...bd.dot(t.nA, A, { v: t.nA }), ...bd.dot(t.nB, B, { v: t.nB }), ...bd.dot(t.nV, V, { v: t.nV }), ...bd.dot(t.nD, D, { v: t.nD })];
  const h = (id: string, p: Pt): Part => bd.seg(id, p, [V[0], p[1]], { pen: 'b', w: 3, dash: true });
  const f = (k: 0 | 1 | 2 | 3): Scene =>
    bd.scene(
      [
        inn || k !== 2 ? bd.fill('t1', [V, A, D], { pen: 'a', fill: k === 2 ? 0.06 : 0.3, line: true, w: 1.8 }) : bd.fill('t1', [V, A, D], { pen: 'g', fill: 0.06, line: true, w: 1.4 }),
        bd.fill('t2', [V, B, D], { pen: 'e', fill: k === 1 ? 0.06 : 0.22, line: true, w: 1.8 }),
        k === 1 || k === 3 ? h('h1', A) : null,
        k === 2 || k === 3 ? h('h2', B) : null,
        ...base,
      ],
      `${s} を共通の底辺とみた、2つの三角形`,
    );
  return why(
    `${ax ? 'なぜ、y 軸で分けるの' : `なぜ、たての線 ${s} をひくの`}？`,
    `辺 $${side(t.nA, t.nB)}$ はななめなので、長さがすぐには分からない。${line}で見ると、**たての線 $${s}$ が、2つの三角形の共通の底辺**になる。`,
    [
      { play: [f(0), f(1), f(2), f(3)], ms: 1200, note: `底辺は、どちらも $${s}$（緑）。高さ（だいだい）は、${ax ? '$y$ 軸からのきょり' : `直線 $${s}$ からのきょり`}で、**$x$ 座標だけで分かる**` },
    ],
    ax ? `高さは、$x$ 座標の**絶対値**。$x$ 座標が負の数でも、長さは正の数だよ。` : `高さは、$x$ 座標の**差**。大きいほうから小さいほうをひこう。`,
  );
}
/** t＝0 は、答えにしない */
export function whyPlus(v: string, what: string): Why {
  return why(`なぜ、${v}＞0 だけを答えにするの？`, `二次方程式は、**式に合う数**をぜんぶ見つける。その中から、**問題に合う数**だけをえらぶのは、自分の仕事。`, [
    { lines: ctr(`${v}=0`), note: `$${v}=0$ だと、点がぜんぶ原点 $O$ に重なって、${what}ができない` },
    { text: '問題文の「$x$ 座標は正」のような条件も、ここで使う。解いたあとに、もう一度問題を読もう。' },
  ]);
}

/* ---- 放物線の上の点 ---- */

export interface OnO {
  n: string;
  x: Rat;
  /** その点がのっている放物線の a（省くと、はじめの放物線） */
  a?: Rat;
  pen?: Pen;
}
/** y 座標のまちがい */
export const quizY = (n: string, a: Rat, x: Rat): Quiz[] => {
  const y = yOn(a, x);
  return askN(`点 ${n} の $y$ 座標は、どれ？`, y, [
    x.n < 0 && [qneg(y), '負の数を2乗すると、正の数になるよ。符号を、もう一度見よう'],
    [qmul(a, qmul(Q(2), x)), '2乗は、同じ数を2回かけること。2倍とは、ちがうよ'],
    Math.abs(a.n) !== a.d && [qmul(qmul(a, x), qmul(a, x)), '2乗するのは、$x$ だけ。$a$ は、2乗したあとにかけよう'],
    !qeq(a, Q1) && [qmul(x, x), `$x^2$ に、$${nMx(a)}$ をかけるのを、わすれていないかな`],
    x.n > 0 && [qneg(y), 'グラフは、$x$ 軸の上がわかな、下がわかな'],
  ]);
};
/** 放物線の上の点の、y 座標を求める。点が、x 軸の上から、放物線まで動く */
export function yHand(b: Builder, cx: Cx, a: Rat, ps: readonly OnO[], o: { goal?: string; quiz?: boolean; why?: boolean; label?: string } = {}): Pt[] {
  const P = ps.map((p) => onP(p.a ?? a, p.x)),
    t = ps.find((p) => p.x.n < 0) ?? ps.find((p) => p.x.n) ?? ps[0],
    { bd } = cx;
  b.group({
    label: o.label ?? `${ps.map((p) => p.n).join('、')} の y 座標を求める`,
    goal: o.goal ?? '放物線の式に x 座標を入れて、y 座標を求める',
    desc: ps.map((p, i) => `$${nP(p.n, P[i])}$`).join('、'),
    ...(o.quiz === false ? {} : { quiz: quizY(t.n, t.a ?? a, t.x) }),
  });
  ps.forEach((p, i) => {
    const k = p.a ?? a,
      q = P[i],
      dot = { ...(p.pen ? { pen: p.pen } : {}) };
    cx.put(`d${p.n}`, bd.dot(p.n, q, dot));
    if (cx.has('xs')) cx.put('xs', cx.parts().filter((e) => e && /^px[A-Z]/.test(e.id) && e.id !== `px${p.n}`));
    const f = cx.fig(`x＝${alt(nMx(p.x))} の所の、放物線の上の点 ${alt(nP(p.n, q))}`, p.x.n ? [bd.seg('gy', [p.x, Q0], q, { pen: 'c', w: 2.4, dash: true }), ...bd.dot('xf', [p.x, Q0], { v: '', pen: 'b', r: 4.5 })] : [], bd.dot(p.n, q, { ...dot, hot: true }));
    const [x, y] = [qnum(q[0]), qnum(q[1])];
    const s1 = `y=${sqCalc(k, p.x)}`,
      s2 = nP(p.n, q);
    b.step((s1 + s2).replace(/#[a-g]|[{}[\]"]/g, '').length > 34 ? [ctr(s1), ctr(s2)] : ctr(`${s1}"、"${s2}`), {
      label: `${p.n} の y 座標`,
      desc: `$${paMx(k)}$ の $x$ に、$#b{${nMx(p.x)}}$ を入れる${p.x.n < 0 ? '。負の数は、かっこに入れて2乗する' : ''}`,
      fig: f,
      fresh: true,
      ...(p.x.n ? { ms: 900, tween: moving(f, (u) => ({ gy: { b: [x, y * u] }, [`p${p.n}`]: { p: [x, y * u] }, [`p${p.n}-t`]: { o: u < 0.75 ? 0 : (u - 0.75) * 4 } })) } : {}),
      ...(i === 0 && o.why !== false ? { why: whyOn(k, p.x, p.n) } : {}),
    });
  });
  cx.del('xs');
  return P;
}
/** 通る点の座標から、a を求める */
export function aHand(b: Builder, cx: Cx, p: Pt, n: string, goal: string = '通る点の座標から、放物線の a の値を求める'): Rat {
  const xx = qmul(p[0], p[0]),
    a = qdiv(p[1], xx),
    { bd } = cx;
  const wrong = (q: Rat, s: string): readonly [Rat, string] => [q, s];
  b.group({
    label: 'a の値を求める',
    goal,
    desc: `点 $${nP(n, p)}$ の座標を $y=ax^2$ に入れる。$a=${nMx(a)}$`,
    quiz: askN('$a$ の値は、どれ？', a, [
      wrong(qdiv(p[1], p[0]), `$x$ 座標を、2乗するのをわすれていないかな`),
      p[0].n < 0 && wrong(qneg(a), '負の数の2乗は、正の数になるよ'),
      wrong(qdiv(p[1], qmul(Q(2), p[0])), '2乗は、2倍とはちがうよ'),
      wrong(qdiv(xx, p[1]), 'わる数と、わられる数が逆になっていないかな'),
      wrong(qmul(p[1], xx), '$a$ にかかっている数で、両辺をわろう'),
    ]),
  });
  b.step(ctr(`#c{${nMx(p[1])}}=a×#b{${bMx(p[0])}}^2`), {
    label: '点の座標を入れる',
    desc: `$x$ に $#b{${nMx(p[0])}}$、$y$ に $#c{${nMx(p[1])}}$ を入れる`,
    fig: cx.fig(`点 ${alt(nP(n, p))} を通る`, [bd.seg('gy', [p[0], Q0], p, { pen: 'c', w: 2.4, dash: true }), ...bd.dot('xf', [p[0], Q0], { v: '', pen: 'b' })], bd.dot(n, p, { hot: true })),
    fresh: true,
    why: why('なぜ、座標を入れると a が決まるの？', `グラフが点 $${nP(n, p)}$ を通るのは、**その $x$、$y$ が式に合う**ということ。分からない文字は、$a$ の1つだけになる。`, [
      {
        play: [Q(1, 3), Q(2), Q1].map((k) => {
          const g = new Board([O, p, [qneg(p[0]), p[1]]], { h: 200 });
          return g.scene([...g.para('f', qmul(a, k)), ...g.dot(n, p, { pen: 'e', v: n })], 'a の値を変えると、放物線の開き方が変わる');
        }),
        ms: 1100,
        note: `$a$ を変えると、放物線の開き方が変わる。点 $${n}$ を通る開き方は、1つだけ`,
      },
    ]),
  });
  if (!qeq(xx, Q1)) b.step(ctr(`${coefMx(xx, 'a')}=${nMx(p[1])}`), { label: '2乗を計算する', desc: `$${bMx(p[0])}^2=${nMx(xx)}$。左右を入れかえて書く`, fresh: true });
  cx.put('f', bd.para('f', a));
  b.step(ctr(`a=${nMx(a)}"、"${paMx(a)}`), { label: 'a を求める', desc: qeq(xx, Q1) ? '$a$ の値が決まった。放物線がかける' : `両辺を $${nMx(xx)}$ でわる。放物線がかける`, fig: cx.fig(`放物線 ${alt(paMx(a))}`), fresh: true });
  return a;
}

/* ---- 二次方程式 ---- */

type Later = { label: string; fig: Scene; tween?: (t: number) => Scene; ms?: number };
const LATER = new WeakMap<Cx, Later[]>();
/** 二次方程式を、1まとまりで解く。解が出た行に、図をつける（途中の行の図は、前のまま） */
export function solveQuad(b: Builder, cx: Cx, L: string, R: string, o: { v?: string; fig?: (r: QuadRoots) => Scene; label?: string; goal?: string; skip?: boolean } = {}): QuadRoots {
  const q = new Quad(L, R, { v: o.v ?? 'x' }),
    label = o.label ?? '二次方程式を解く',
    r = q.solve(b, { fold: label, goal: o.goal ?? `二次方程式を解いて、${o.v ?? 'x'} の値を求める` });
  /* 解けたので、目もりの数を出して、図でもたしかめられるようにする */
  cx.bd.quiet = false;
  if (o.fig) LATER.set(cx, [...(LATER.get(cx) ?? []), { label, fig: o.fig(r) }]);
  return r;
}
/** 一次方程式も、同じように */
export function solveLin(b: Builder, L: string, R: string, v: string, o: { fold?: string; goal?: string; fig?: Scene } = {}): Rat {
  const E = new LinEq(L, R, { v });
  return E.solve(b, { fold: o.fold ?? '方程式を解く', goal: o.goal ?? `${v} の値を求める`, ...(o.fig ? { fig: (done: boolean) => (done ? { fig: o.fig! } : null) } : {}) })!;
}
export function finish(b: Builder, cx: Cx, o: Omit<KitSolution, 'S' | 'G'>): KitSolution {
  const sol = b.done(o);
  for (const x of LATER.get(cx) ?? []) {
    const g = sol.G.findIndex((k) => k.label === x.label),
      rows = sol.S.filter((s) => s.g === g && !s.mid);
    if (rows.length) rows[rows.length - 1].fig = x.fig;
  }
  return sol;
}
/** x の値の所に、たての点線をひいた図 */
export const xLines = (cx: Cx, xs: readonly number[], text: string, more: Part[] = []): Scene =>
  cx.fig(text, xs.filter((x) => x > cx.bd.g.x0 && x < cx.bd.g.x1).flatMap((x, i) => cx.bd.g.vert(`rx${i}`, x, { pen: 'b', dash: true, w: 1.8 }) as El[]), more);

/* ---- 放物線と直線の交点 ---- */

export interface CrossO {
  a: Rat;
  l: Ln;
  /** 交点の名前。小さい x から順に。'' は、もう分かっている点（とばす） */
  names: readonly string[];
  /** もう分かっている交点についての説明（「x＝0 は原点 O」など） */
  skip?: string;
  nl: string;
  goal: string;
  label?: string;
  quiz?: boolean;
  why?: boolean;
  pen?: Pen;
}
/** 交点の x をまちがえて出す式 */
function quizEq(a: Rat, l: Ln): Quiz[] {
  return ask('交点の $x$ 座標を求める式は、どれ？', `$${coefMx(a, 'x^2')}=${abMx(l.a, l.b)}$`, [
    [`$${coefMx(a, 'x')}=${abMx(l.a, l.b)}$`, '放物線の式には、2乗があるよ'],
    [`$${coefMx(a, 'x^2')}+${l.a.n < 0 || (!l.a.n && l.b.n < 0) ? `(${abMx(l.a, l.b)})` : abMx(l.a, l.b)}=0$`, '$y$ が「等しい」ことを使おう。たして 0 になるわけではないよ'],
    l.b.n !== 0 && l.a.n !== 0 && [`$${coefMx(a, 'x^2')}=${coefMx(l.a, 'x')}$`, `直線の式の、$${sMx(l.b)}$ はどこへ行ったかな`],
  ]);
}
/** 放物線と直線の交点を、連立方程式（二次方程式）で求める。分かった点を返す */
export function crossHand(b: Builder, cx: Cx, o: CrossO): Su[][] {
  const { a, l } = o,
    { bd } = cx,
    ms = meetP(a, l);
  const R = abMx(l.a, l.b);
  /* 二次方程式を作る前の図では、答えの場所に印をつけない（グラフの交わる所は、図で見えている） */
  b.add(ctr(`#a{${coefMx(a, 'x^2')}}=#d{${R}}`), {
    label: 'y を等しいとおく',
    goal: o.goal,
    desc: `交点では、放物線と${o.nl}の $y$ が等しい。だから、2つの式の右辺を ＝ でつなぐ`,
    fig: cx.fig('放物線と直線が交わる所をさがす', bd.para('f', a, { hot: true, w: 2.8 })),
    fresh: true,
    ...(o.why === false ? {} : { why: whyBoth(a, l, ms.k === 'root' || ms.k === 'none' ? [] : ms.xs.map(qnum), o.names.join('') || 'P') }),
    ...(o.quiz === false ? {} : { quiz: quizEq(a, l) }),
  });
  /* x²＝−3 の形なら、もう計算することがない。解がないわけは、つぎの行で言う */
  if (ms.k === 'none' && !l.a.n && qeq(a, Q1)) return [];
  const label = o.label ?? '二次方程式を解く';
  const r = solveQuad(b, cx, coefMx(a, 'x^2'), R, { label, goal: '交点の x 座標を求める', fig: (q) => xLines(cx, q.nums, q.nums.length ? '交点の x 座標が分かった' : '放物線と直線は交わらない') });
  const xs = rootsOf(r);
  const out = xs.map((x): Su[] => [x, suLin(l.a, x, l.b)]);
  const left = out.map((p, i) => ({ p, n: o.names[i] ?? '' })).filter((z) => z.n);
  if (!left.length) return out;
  const last = left[left.length - 1],
    rat = last.p.every((s) => s.n === 1);
  b.group({
    label: `${left.map((z) => z.n).join('、')} の座標を求める`,
    goal: `x の値を直線の式に入れて、y 座標を求める`,
    desc: `${o.skip ? `${o.skip}。` : ''}$y$ 座標は、直線の式で計算すると早い`,
    ...(o.quiz === false || !rat
      ? {}
      : {
          quiz: askP(`点 ${last.n} の座標は、どれ？`, [last.p[0].p, last.p[1].p], [
            [[last.p[0].p, qmul(l.a, last.p[0].p)], '直線の式の、数の項もたそう'],
            left.length > 1 && [[last.p[0].p, left[0].p[1].p], '同じ点の $x$ と $y$ を、組にしよう'],
          ]),
        }),
  });
  for (const z of left) {
    const [x, y] = z.p,
      q: AnyP = z.p.every((s) => s.n === 1) ? [x.p, y.p] : [suN(x), suN(y)];
    const pen = o.pen ? { pen: o.pen } : {};
    const v = x.n === 1 && y.n === 1 ? undefined : z.n;
    cx.put(`d${z.n}`, bd.dot(z.n, q, { ...pen, ...(v ? { v } : {}) }));
    const X = suMx(x),
      sub = !l.a.n ? nMx(l.b) : `${qeq(l.a, Q1) ? X : qeq(l.a, Q(-1)) ? `-${x.c.n || x.p.n < 0 ? `(${X})` : X}` : `${nMx(l.a)}×${x.c.n || x.p.n < 0 ? `(${X})` : X}`}${l.b.n ? sMx(l.b) : ''}`,
      ys = suMx(y);
    const lines = x.c.n ? [ctr(`y=${sub}${sub === ys ? '' : `=${ys}`}`), ctr(`${z.n}${pair(X, ys)}`)] : ctr(`y=${sub}${sub === ys ? '' : `=${ys}`}"、"${z.n}${pair(X, ys)}`);
    b.step(lines, {
      label: `点 ${z.n} の y 座標`,
      desc: l.a.n ? `$x=${X}$ を $${lnMx(l)}$ に入れる` : `直線の上の点は、$y$ 座標がいつも $${nMx(l.b)}$`,
      fig: cx.fig(`交点 ${z.n}`, bd.dot(z.n, q, { ...pen, hot: true, ...(v ? { v } : {}) })),
      fresh: true,
    });
  }
  return out;
}
export const suPt = (s: readonly Su[]): Pt => [s[0].p, s[1].p];
export const suP = (n: string, s: readonly Su[]): string => `${n}${pair(suMx(s[0]), suMx(s[1]))}`;
export const suSame = (a: Rat, b: Rat): Su => su(qadd(a, b));

/* ---- 三角形を、たての線で分ける ---- */

export interface SplitO {
  A: Pt;
  B: Pt;
  nA: string;
  nB: string;
  /** 分ける線が通る頂点と、向かいの辺（をのばした線）との交点 */
  V: Pt;
  nV: string;
  D: Pt;
  nD: string;
  goal?: string;
  /** 底辺と高さを1行ずつ読む手を、はぶく */
  short?: boolean;
  why?: boolean;
  quiz?: boolean;
}
/** V が、A と B の間にあるか（無ければ、大きい三角形から小さい三角形をひく） */
export const inside = (t: SplitO): boolean => lt(qmin(t.A[0], t.B[0]), t.V[0]) && lt(t.V[0], qmax(t.A[0], t.B[0]));
/** たての線 VD を底辺とみて、△VAB の面積を求める */
export function splitHand(b: Builder, cx: Cx, t: SplitO): { S: Rat; SA: Rat; SB: Rat } {
  const { A, B, V, D } = t,
    { bd } = cx,
    inn = inside(t),
    ax = !V[0].n,
    s = side(t.nV, t.nD),
    all = triN(t.nV, t.nA, t.nB),
    [tA, tB] = [triN(t.nV, t.nA, t.nD), triN(t.nV, t.nB, t.nD)],
    hA = qabs(qsub(A[0], V[0])),
    hB = qabs(qsub(B[0], V[0])),
    [lo, hi] = lt(V[1], D[1]) ? [V[1], D[1]] : [D[1], V[1]],
    L = qsub(hi, lo),
    SA = sHalf(L, hA),
    SB = sHalf(L, hB),
    S = inn ? qadd(SA, SB) : qabs(qsub(SA, SB)),
    big = lt(hB, hA) ? 'A' : 'B';
  const f1 = bd.fill('t1', [V, A, D], { pen: 'a', fill: 0.28, line: true, w: 1.8 }),
    f2 = bd.fill('t2', [V, B, D], { pen: 'e', fill: 0.2, line: true, w: 1.8 });
  const sum = inn ? `${tA}+${tB}` : big === 'A' ? `${tA}-${tB}` : `${tB}-${tA}`;
  cx.del('tri');
  cx.put('t1', f1).put('t2', f2);
  const line = ax ? '$y$ 軸' : `線分 $${s}$`;
  b.add(ctr(`${all}=${sum}`), {
    label: ax ? (inn ? 'y 軸で2つに分ける' : 'y 軸にそった底辺で見る') : inn ? 'たての線で2つに分ける' : 'たての線を底辺にする',
    goal: t.goal ?? `${all} を、長さが分かる三角形で考える`,
    desc: inn ? `${line}で、左右の2つの三角形に分ける。どちらも、$${s}$ が底辺になる` : `$${s}$ を底辺とみると、大きい三角形から小さい三角形をひいた形になる`,
    fig: cx.fig(`${line.replace(/\$/g, '')} で分けた2つの三角形`, [bd.seg('vd', V, D, { pen: 'c', w: 4.5, hot: true })]),
    fresh: true,
    ...(t.why === false ? {} : { why: whySplit(t) }),
    ...(t.quiz === false
      ? {}
      : {
          quiz: askW(`$${all}$ の面積は、どう考えるとよい？`, inn ? `${line}で、2つの三角形に分ける` : `${line}を底辺とみて、大きい三角形から小さい三角形をひく`, [
            [`$${side(t.nA, t.nB)}$ を底辺にして、長さをはかる`, `$${side(t.nA, t.nB)}$ はななめ。方眼のます目では、長さが数えられないよ`],
            inn ? [`$${s}$ と、$${side(t.nA, t.nB)}$ をかける`, `$${s}$ と $${side(t.nA, t.nB)}$ は、垂直とはかぎらないよ`] : [`${line}を底辺とみて、2つの三角形をたす`, `$${t.nA}$ と $${t.nB}$ は、${line}の同じがわにあるよ。たすと、はみ出してしまう`],
          ]),
        }),
  });
  cx.put('vd', bd.bar('vd', V, D, nMx(L), { pen: 'c', w: 4.5 }));
  const hh = (p: Pt, k: string, v: string | null, hot = false): Part[] => bd.bar(k, [V[0], p[1]], p, v, { pen: 'b', dash: true, hot });
  if (!t.short) {
    b.group({
      label: '底辺と高さを読む',
      goal: `共通の底辺 ${s} と、2つの高さを求める`,
      desc: `底辺 $${s}=#c{${nMx(L)}}$。高さは、$#b{${nMx(hA)}}$ と $#b{${nMx(hB)}}$`,
      ...(t.quiz === false
        ? {}
        : {
            quiz: askN(`$${big === 'A' ? tA : tB}$ で、$${s}$ を底辺としたときの高さは？`, big === 'A' ? hA : hB, [
              (big === 'A' ? A : B)[0].n < 0 && ax && [(big === 'A' ? A : B)[0], '長さは、いつも正の数だよ'],
              [(big === 'A' ? A : B)[1].n < 0 ? qneg((big === 'A' ? A : B)[1]) : (big === 'A' ? A : B)[1], `それは $y$ 座標の大きさ。$${s}$ はたての線なので、高さは**よこ**にはかるよ`],
              [L, `それは、底辺 $${s}$ の長さだよ`],
              !ax && [qabs((big === 'A' ? A : B)[0]), `$y$ 軸からではなく、$${s}$ からのきょりを考えよう`],
              [big === 'A' ? hB : hA, `それは、もう1つの三角形の高さだよ`],
            ]),
          }),
    });
    b.step(eq(s, `${lo.n ? `${minus(hi, lo, 'c')}=` : ''}#c{${nMx(L)}}`), { label: `底辺 ${s} の長さ`, desc: lo.n ? `上の $y$ 座標から、下の $y$ 座標をひく` : `$${t.nD}$ の $y$ 座標が、そのまま $${s}$ の長さになる`, fig: cx.fig(`底辺 ${s} の長さは ${alt(nMx(L))}`), fresh: true });
    for (const [p, k, nm, h] of [
      [A, 'h1', tA, hA],
      [B, 'h2', tB, hB],
    ] as const) {
      cx.put(k, hh(p, k, nMx(h)));
      b.step(eq(`${nm}"の高さ"`, `${ax && p[0].n > 0 ? '' : ax ? `0-${pMx(p[0])}=` : `${minus(qmax(p[0], V[0]), qmin(p[0], V[0]), 'b')}=`}#b{${nMx(h)}}`), {
        label: `${nm} の高さ`,
        desc: ax ? (p[0].n < 0 ? `$${p === A ? t.nA : t.nB}$ の $x$ 座標は $${nMx(p[0])}$。長さなので、符号をとって $${nMx(h)}$` : `$${p === A ? t.nA : t.nB}$ の $x$ 座標が、そのまま高さになる`) : `$${p === A ? t.nA : t.nB}$ と、たての線 $${s}$ の、$x$ 座標の差`,
        fig: cx.fig(`${nm} の高さは ${alt(nMx(h))}`, hh(p, k, nMx(h), true)),
        fresh: true,
      });
    }
  } else cx.put('h1', hh(A, 'h1', nMx(hA))).put('h2', hh(B, 'h2', nMx(hB)));
  b.group({
    label: `${all} の面積を求める`,
    goal: inn ? '2つの三角形の面積を求めて、たす' : '大きい三角形から、小さい三角形をひく',
    desc: `$${all}=${nMx(S)}$`,
    ...(t.quiz === false
      ? {}
      : {
          quiz: ask(`$${all}$ の面積を求める式は、どれ？`, `$[1/2]×${nMx(L)}×(${nMx(big === 'A' && !inn ? hA : inn ? hA : hB)}${inn ? '+' : '-'}${nMx(big === 'A' && !inn ? hB : inn ? hB : hA)})$`, [
            [`$${nMx(L)}×(${inn ? `${nMx(hA)}+${nMx(hB)}` : `${nMx(qmax(hA, hB))}-${nMx(qmin(hA, hB))}`})$`, '三角形の面積は、底辺×高さの半分だよ'],
            !(inn && qeq(hA, hB)) && [`$[1/2]×${nMx(L)}×(${nMx(qmax(hA, hB))}${inn ? '-' : '+'}${nMx(qmin(hA, hB))})$`, inn ? '2つの三角形は、となりあっている。合わせた面積を求めたいよ' : '2つの三角形は、重なっているよ。どちらをのぞけばいいかな'],
            [`$[1/2]×${nMx(L)}×${nMx(qmax(hA, hB))}$`, 'それは、片方の三角形だけの面積だよ'],
          ]),
        }),
  });
  const one = (h: Rat, v: Rat): string => `[1/2]×#c{${nMx(L)}}×#b{${nMx(h)}}=${nMx(v)}`;
  b.step(eq(tA, one(hA, SA)), { label: `${tA} の面積`, desc: `底辺 $${nMx(L)}$、高さ $${nMx(hA)}$`, fig: cx.fig(`${tA} の面積は ${alt(nMx(SA))}`, [bd.fill('t1', [V, A, D], { pen: 'a', fill: 0.42, line: true, hot: true })]), fresh: true });
  b.step(eq(tB, one(hB, SB)), { label: `${tB} の面積`, desc: `底辺 $${nMx(L)}$、高さ $${nMx(hB)}$`, fig: cx.fig(`${tB} の面積は ${alt(nMx(SB))}`, [bd.fill('t2', [V, B, D], { pen: 'e', fill: 0.36, line: true, hot: true })]), fresh: true });
  const tot = inn ? `${nMx(SA)}+${nMx(SB)}` : `${nMx(qmax(SA, SB))}-${nMx(qmin(SA, SB))}`;
  cx.put('tri', bd.fill('tri', [V, A, B], { fill: 0.1, line: true, w: 2.2 }));
  b.step(eq(all, `${tot}=${nMx(S)}`), { label: inn ? '2つをたす' : '小さいほうをひく', desc: inn ? '左右の三角形を合わせると、もとの三角形' : '重なっている小さい三角形を、とりのぞく', fig: cx.fig(`${all} の面積は ${alt(nMx(S))}`, [bd.fill('tri', [V, A, B], { fill: 0.22, line: true, hot: true, w: 2.6 })]), fresh: true });
  return { S, SA, SB };
}
/** 面積のたしかめ：x 軸に下ろした台形から、まわりの直角三角形をひく（y 座標の符号がそろっているとき） */
export function boxCheck(A: Pt, B: Pt, nA: string, nB: string): string {
  const S = areaQ(O, A, B),
    [L, R, nL, nR] = lt(A[0], B[0]) ? [A, B, nA, nB] : [B, A, nB, nA],
    y = (p: Pt): Rat => qabs(p[1]),
    T = qmul(HALF, qmul(qadd(y(L), y(R)), qsub(R[0], L[0]))),
    tL = sHalf(y(L), qabs(L[0])),
    tR = sHalf(y(R), qabs(R[0]));
  if (A[1].n * B[1].n < 0) return `$${nA}$、$${nB}$ を通る長方形で囲んで、まわりの三角形をひいても、$${nMx(S)}$ になる。`;
  if (L[0].n < 0 && R[0].n > 0) return `別の方法でも求めてみる。$${nL}$ と $${nR}$ から $x$ 軸に垂線を下ろしてできる台形は $${nMx(T)}$。左右の直角三角形をひくと、$${nMx(T)}-${nMx(tL)}-${nMx(tR)}=${nMx(S)}$。同じ面積になった！`;
  const [bg, sm] = lt(tL, tR) ? [tR, tL] : [tL, tR];
  return `別の方法でも求めてみる。$x$ 軸に垂線を下ろすと、大きい直角三角形 $${nMx(bg)}$ から、小さい直角三角形 $${nMx(sm)}$ と台形 $${nMx(T)}$ をひいた形。$${nMx(bg)}-${nMx(sm)}-${nMx(T)}=${nMx(S)}$。同じ面積になった！`;
}
