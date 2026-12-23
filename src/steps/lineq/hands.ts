/* いくつもの型で使う、共通の手。どの型でも、同じ言葉・同じ動きで見せるために、ここにまとめる。
 *   findB    傾きが分かっている → 点を代入して、切片を求める
 *   findA    切片が分かっている → 点を代入して、傾きを求める
 *   findSlope 2点から傾きを求める
 *   toY      方程式を y＝ax＋b の形になおす
 *   drawIt   傾きと切片から、グラフをかく
 *   quickLn  2点を通る直線の式を、1まとまりで求める（応用問題の中で使う） */
import { Q, Q0, Q1, lcm, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import type { El, Scene } from '../../figure/scene.ts';
import { cards, expandAll, LinEq, lookOf, plainMx, sumLike, type Item, type Term } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { Cvs, abMx, abPen, along, alt, axAt, axPen, eqMx, lnMx, pMxy, pt, updn, yAt, type Eqn, type Ln, type Pt } from './base.ts';
import { whyFan, whyForm, whyHoriz, whySlope, whySub, whyVert } from './whys.ts';

/** 1文字の方程式を、1まとまりで解く。さいごの行で、図を fig に変える。mk は、同じ方程式をもう1つ作る関数（何手かかるかを、先に数えるため） */
/** その方程式を解くのに、手がいくつあるか（もう「a＝数」の形なら 0） */
export function countSteps(E: LinEq): number {
  const count = steps().start(ctr('0'));
  const from = count.done({ answer: '' }).S.length;
  E.solve(count, { fold: true });
  return count.done({ answer: '' }).S.length - from;
}
export function solveFig(b: Builder, E: LinEq, mk: () => LinEq, o: { label: string; goal: string; fig?: Scene; quiz?: Quiz[] }): Rat {
  const n = countSteps(mk());
  if (!n) {
    /* 計算する所が無い。まとまりだけを作ると、行の無い手になってしまう */
    b.add(E.line(), { label: o.label, goal: o.goal, desc: '代入しただけで、もう値が出ている', ...(o.fig ? { fig: o.fig } : {}), ...(o.quiz ? { quiz: o.quiz } : {}) });
    return E.root!;
  }
  let i = 0;
  const tap: Builder = Object.create(b) as Builder;
  tap.step = (lines, s = {}) => {
    i++;
    b.step(lines, i === n && o.fig ? { ...s, fig: o.fig } : s);
    return tap;
  };
  /* 求める文字の係数が 1 か −1 なら、「係数でわる」まちがいは起きないので、選択肢から外す。
   * o.quiz があれば、問いをまるごと差しかえる */
  const cf = (its: LinEq['L']): Rat => its.reduce((r, t) => (Object.keys(t.m).length ? qadd(r, t.c) : r), Q0),
    k = qsub(cf(E.L), cf(E.R)),
    one = k.d === 1 && Math.abs(k.n) === 1;
  tap.group = (g) => {
    const q = o.quiz ?? (one && g.quiz ? [g.quiz].flat().map((z) => ({ ...z, ng: z.ng.filter((w) => !w.why.includes('係数で、両辺をわる')) })) : g.quiz);
    b.group({ ...g, ...(q ? { quiz: q } : {}) });
    return tap;
  };
  const x = E.solve(tap, { fold: o.label, goal: o.goal })!;
  return x;
}
/** 分数の記法。分母 D にそろえたまま書く（約分しない）。first でなければ、かならず符号を書く */
const over = (n: number, D: number, first = true): string => `${n < 0 ? '-' : first ? '' : '+'}[${Math.abs(n)}/${D}]`;
/** P＝K＋b（P か K が分数）を解く。b の前に数が無いので、両辺を何倍かするより、移項して通分するほうが早い。
 *  はじめの行（P＝K＋b）は、この行の札で出しておくこと */
const bRow = (P: Rat, K: Rat): Line => eq(`&c@bp{${nMx(P)}}`, `&c@bk{${nMx(K)}}&x@bb{+b}`);
function solveB(b: Builder, P: Rat, K: Rat, fig: Scene): void {
  const x = qsub(P, K),
    D = lcm(P.d, K.d),
    u = (P.n * D) / P.d,
    v = (K.n * D) / K.d,
    n = u - v,
    rest = `&c@bk{${sMx(qneg(K))}}`;
  b.group({
    label: '切片 b を求める',
    goal: '方程式を解いて、切片 b の値を求める',
    desc: `$b=${nMx(x)}$`,
    quiz: choose('この方程式の解は、どれ？', `$b=${nMx(x)}$`, [
      [`$b=${nMx(qadd(P, K))}$`, '移項したら、符号が変わるよ'],
      x.n !== 0 && [`$b=${nMx(qneg(x))}$`, 'どちらから、どちらをひくのかな'],
      P.d !== K.d && P.n !== 0 && u - K.n !== n && [`$b=${nMx(Q(P.n - K.n, D))}$`, '通分すると、分子の数も変わるよ'],
    ]),
  });
  b.step(eq(`&c@bk{${nMx(K)}}&x@bb{+b}`, `&c@bp{${nMx(P)}}`), {
    label: '左右を入れかえる',
    desc: '等式は、左右を入れかえても成り立つ',
    why: why('左右を入れかえてもいいの？', '$A=B$ なら $B=A$。等しいものは、どちらから見ても等しい。', [{ lines: [eq(nMx(P), `${nMx(K)}+b`), eq(`${nMx(K)}+b`, nMx(P))] }]),
  });
  b.step(eq('&x@bb{b}', P.n ? `&c@bp{${nMx(P)}}${rest}` : `&c@bk{${nMx(qneg(K))}}`), {
    label: '移項する',
    desc: `$${nMx(K)}$ を右辺へ。＝ をこえると、符号が変わる`,
    over: ['bk'],
    why: why('移項すると、なぜ符号が変わるの？', '両辺から同じものをひいても、等しいまま。左辺から消えた項が、右辺に符号を変えて出てくる。', [{ lines: [eq(`${nMx(K)}+b`, nMx(P)), eq('b', P.n ? `${nMx(P)}${sMx(qneg(K))}` : nMx(qneg(K)))], note: `両辺から $${nMx(K)}$ をひいたのと同じ` }]),
    ...(P.n ? {} : { fig }),
  });
  if (!P.n) return;
  if (P.d !== K.d)
    b.step(eq('&x@bb{b}', `&c@bp{${over(u, D)}}&c@bk{${over(-v, D, false)}}`), {
      label: '通分する',
      desc: `分母を $${D}$ にそろえる。${[P, K].filter((q) => q.d !== D).map((q) => `$${nMx(q)}=${over((q.n * D) / q.d, D)}$`).join('、')}`,
      why: why('なぜ、分母をそろえるの？', '分母が同じ分数は、**分子どうし**をたしたり、ひいたりできる。', [{ lines: [ctr([P, K].map((q) => `${nMx(q)}=${over((q.n * D) / q.d, D)}`).join('"、"'))], note: `どちらも「$[1/${D}]$ がいくつ分か」で表せた` }], '分母だけを変えないこと。分子にも、同じ数をかける。'),
    });
  const raw = over(n, D),
    neat = nMx(x);
  b.step(eq('&x@bb{b}', raw === neat || x.d === D || !n ? neat : raw), {
    label: '分子どうしを計算する',
    desc: `$${u}${sMx(Q(-v))}=${n}$。分母は、そのまま`,
    ...(raw === neat || x.d === D || !n ? { fig } : {}),
  });
  if (!(raw === neat || x.d === D || !n)) b.step(eq('&x@bb{b}', neat), { label: '約分する', desc: `$${raw}=${neat}$`, fig });
}
/** 「y＝3x＋b」の式で、点を代入した問い */
const subQuiz = (ok: string, ng: Parameters<typeof choose>[2]): Quiz[] => choose('点の座標を代入した式は、どれ？', `$${ok}$`, ng);

/* ---- 傾きと1点 → 切片 ---- */

export interface FindOpt {
  /** いつも図に出しておく部品（もとの直線など） */
  base?: () => El[];
  /** 傾き・変化の割合（問題での言い方） */
  word?: string;
  /** y＝3x＋b とおく手のまとまりで、問いを出すか */
  askForm?: boolean;
  /** さいごの行の図に足す部品 */
  after?: () => El[];
  /** はじめの式（y＝3x＋b）につける「なぜ？」 */
  whyForm?: Why;
  /** 直線がもう図に出ているので、平行な直線のならびを出さない */
  seen?: boolean;
}
/** 傾きが分かっているとき。C には、点 key・切片 b0・直線 f を登録しておく */
export function findB(b: Builder, l: Ln, key: string, C: Cvs, o: FindOpt = {}): void {
  const p = C.o.pts![key].p,
    base = o.base ?? (() => []),
    word = o.word ?? '傾き',
    A = nMx(l.a),
    pars = o.seen ? [] : C.parallels(l.a, l.b);
  const px = nMx(p[0]),
    py = nMx(p[1]);
  const form = `${axPen(l.a)}+#d{b}`;
  b.add(eq('y', form), {
    label: '式を y＝ax＋b とおく',
    goal: `分かっている${word}を、式に入れる`,
    desc: `${word}が $#c{${A}}$ なので、$y=ax+b$ の $a$ は $#c{${A}}$。$b$ は、まだ分からない`,
    fig: C.scene([...base(), ...pars, ...C.dot(key)], o.seen ? `傾き ${alt(A)} の直線` : `傾きが ${alt(A)} の平行な直線が何本もある。点 ${alt(pMxy(p))} を通るのは、どれか`),
    why: o.whyForm ?? whyForm(l.a, p, word),
    fresh: true,
    ...(o.askForm === false
      ? {}
      : {
          quiz: choose(`${word}が $${A}$ の直線の式は、どれ？`, `$y=${axPen(l.a).replace('#c', '#k')}+b$`, [
            [`$y=ax${sMx(l.a)}$`, `${word}は、$x$ の前の数だよ`],
            p[1].n !== 0 && [`$y=${axPen(l.a).replace('#c', '#k')}${sMx(p[1])}$`, `$${py}$ は、$x=${px}$ のときの $y$。切片とはかぎらないよ`],
            [`$y=${axPen(qneg(l.a)).replace('#c', '#k')}+b$`, '符号も、そのまま入れよう'],
          ]),
        }),
  });
  if (!p[0].n) {
    /* 点が y 軸の上にあるときは、その y 座標が、そのまま切片 */
    b.add(eq('#d{b}', py), {
      label: '切片を読む',
      goal: '切片 b の値を求める',
      desc: `点 $${pMxy(p)}$ は $y$ 軸の上にある。だから、切片は $#d{${py}}$`,
      fig: C.scene([...base(), ...C.line('f'), ...C.dot(key, { hot: true, pen: 'd' })], `点 ${alt(pMxy(p))} は y 軸の上にある`),
      why: why('なぜ、すぐ切片と分かるの？', '切片は、直線が $y$ 軸と交わる所の $y$ 座標。$x$ 座標が $0$ の点は、$y$ 軸の上にある。', [{ lines: [eq(`#c{${py}}`, `${axAt(l.a, Q0)}+b`), eq('b', py)], note: '代入しても、同じ答えになる' }]),
      quiz: choose('この直線の切片は、いくつ？', `$${py}$`, [[`$0$`, 'それは $x$ 座標。$y$ 軸のどの高さを通るかな'], [`$${A}$`, `それは${word}だよ`], [`$${nMx(qneg(p[1]))}$`, '符号を、もう一度見よう']]),
      fresh: true,
    });
  } else {
    const ax = qmul(l.a, p[0]);
    const s1 = eq(`#c{${py}}`, `${axAt(l.a, p[0])}+#d{b}`);
    const mk = (): LinEq => new LinEq(py, `${nMx(ax)}+b`, { v: 'b' });
    const E = mk();
    const k = (s: string): string => s.replace(/#b/g, '#k');
    b.group({
      label: '点の座標を代入する',
      goal: `点 $${pMxy(p)}$ を通ることを使う`,
      desc: `$x$ に $#b{${px}}$、$y$ に $#c{${py}}$ を入れる`,
      quiz: subQuiz(`${py}=${k(axAt(l.a, p[0]))}+b`, [
        !qeq(p[0], p[1]) && !qeq(l.a, Q(-1)) && [`$${px}=${k(axAt(l.a, p[1]))}+b$`, '$x$ と $y$ が逆になっていないかな。先に書いてあるのが $x$ 座標'],
        [`$${py}=${coefMx(l.a, 'x')}${sMx(p[0])}$`, `$${px}$ は $x$ の値。$b$ の場所ではないよ`],
        !qeq(l.a, Q1) && !qeq(l.a, Q(-1)) && !qeq(qadd(l.a, p[0]), ax) && [`$${py}=${nMx(l.a)}${sMx(p[0])}+b$`, `$${axPen(l.a).replace('#c', '#k')}$ は、$${pMx(l.a)}×x$ のことだよ`],
        [`$${nMx(qneg(p[1]))}=${k(axAt(l.a, p[0]))}+b$`, '$y$ 座標の符号を、たしかめよう'],
      ]),
    });
    const fig = C.scene([...base(), ...pars, ...C.guide(key), ...C.dot(key, { hot: true })], `点 ${alt(pMxy(p))}。x は ${alt(px)}、y は ${alt(py)}`);
    const plain = qeq(l.a, Q1) || (qeq(l.a, Q(-1)) && p[0].n > 0);
    const broken = ax.d > 1 || p[1].d > 1,
      row = (): Line => (broken ? bRow(p[1], ax) : E.line());
    b.step(plain ? row() : s1, { label: '代入する', desc: `$x$ に $#b{${px}}$、$y$ に $#c{${py}}$ を入れる`, fig, why: whySub(p) });
    if (!plain) b.step(row(), { label: 'かけ算をする', desc: `$${k(axAt(l.a, p[0]))}=${nMx(ax)}$` });
    const end = C.scene([...base(), ...C.line('f'), ...C.dot(key), ...C.dot('b0', { hot: true })], `点 ${alt(pMxy(p))} を通る直線。y 軸とは ${alt(nMx(l.b))} で交わる`);
    if (broken) solveB(b, p[1], ax, end);
    else {
      /* P＝K＋b：移項の符号、ひく順番、K を忘れる、の3つが多い */
      const z = qsub(p[1], ax),
        quiz = choose('この方程式の解は、どれ？', `$b=${nMx(z)}$`, [
          [`$b=${nMx(qadd(p[1], ax))}$`, '移項したら、符号が変わるよ'],
          z.n !== 0 && [`$b=${nMx(qneg(z))}$`, 'どちらから、どちらをひくのかな'],
          [`$b=${nMx(p[1])}$`, `右辺の $${nMx(ax)}$ を、忘れていないかな`],
        ]);
      solveFig(b, E, mk, { label: '切片 b を求める', goal: '方程式を解いて、切片 b の値を求める', fig: end, ...(quiz ? { quiz: [quiz].flat() } : {}) });
    }
  }
  writeLn(b, l, C.scene([...base(), ...C.line('f', { name: `y=${abPen(l)}` }), ...C.dot(key), ...(p[0].n ? C.dot('b0', { t: false }) : []), ...(o.after?.() ?? [])], `${alt(lnMx(l))} の直線`), p);
}
/** 傾きと切片を、式に書く */
export function writeLn(b: Builder, l: Ln, fig: Scene, p?: Pt): void {
  const A = nMx(l.a),
    B = nMx(l.b);
  const zero = !l.a.n;
  b.add(eq('y', abPen(l)), {
    label: '直線の式を書く',
    goal: '傾きと切片を、式にまとめる',
    desc: zero ? `傾きが $0$ なので、$y=${B}$。$x$ 軸に平行な直線になる` : `傾き $#c{${A}}$、切片 $#d{${B}}$ を、$y=ax+b$ に入れる${l.b.n ? '' : '。切片が $0$ なので、うしろは書かない'}`,
    fig,
    fresh: true,
    quiz: choose(`傾き $${A}$、切片 $${B}$ の直線の式は？`, `$y=${abMx(l)}$`, [
      l.b.n !== 0 && !zero && [`$y=${abMx({ a: l.b, b: l.a })}$`, '$x$ の前に書くのは、傾きだよ'],
      l.b.n !== 0 && [`$y=${abMx({ a: l.a, b: qneg(l.b) })}$`, '切片の符号を、たしかめよう'],
      [`$y=${abMx({ a: qneg(l.a), b: l.b })}$`, '傾きの符号を、たしかめよう'],
      !!p && [`$y=${abMx({ a: l.a, b: p[1] })}$`, `$${p ? nMx(p[1]) : ''}$ は、点の $y$ 座標。切片は、いま求めた $b$ だよ`],
      l.b.n === 0 && [`$y=${abMx({ a: l.a, b: Q1 })}$`, '切片は $0$ だよ'],
    ]),
  });
}

/* ---- 切片と1点 → 傾き ---- */

/** 切片が分かっているとき。C には、点 key・切片 b0・直線 f・階段 s を登録しておく */
export function findA(b: Builder, l: Ln, key: string, C: Cvs): void {
  const p = C.o.pts![key].p,
    B = nMx(l.b),
    px = nMx(p[0]),
    py = nMx(p[1]),
    bs = l.b.n ? sMx(l.b) : '';
  const O = pt(0, l.b);
  b.add(eq('y', `#c{a}x${l.b.n ? `#d{${bs}}` : ''}`), {
    label: '式を y＝ax＋b とおく',
    goal: '分かっている切片を、式に入れる',
    desc: `切片が $#d{${B}}$ なので、$y=ax+b$ の $b$ は $#d{${B}}$。傾き $a$ は、まだ分からない`,
    fig: C.scene([...C.fan(O, l.a), ...C.dot(key), ...C.dot('b0', { hot: true })], `y 軸の ${alt(B)} を通る直線が何本もある。点 ${alt(pMxy(p))} を通るのは、どれか`),
    why: whyFan(l.b, p, l),
    fresh: true,
    quiz: choose(`切片が $${B}$ の直線の式は、どれ？`, `$y=ax${bs}$`, [
      l.b.n !== 0 && [`$y=${coefMx(l.b, 'x')}+b$`, '$x$ の前の数は、傾き。切片は、うしろの数だよ'],
      l.b.n !== 0 && [`$y=ax${sMx(qneg(l.b))}$`, '切片の符号を、そのまま書こう'],
      l.b.n === 0 && ['$y=x+b$', '切片が $0$ なら、$b$ の所が $0$ になるよ'],
      [`$y=ax${sMx(p[1])}$`, `$${py}$ は、$x=${px}$ のときの $y$ だよ`],
    ]),
  });
  const mk = (): LinEq => new LinEq(py, `${nMx(p[0]) === '1' ? '' : nMx(p[0]) === '-1' ? '-' : nMx(p[0])}a${bs}`, { v: 'a' });
  const E = mk();
  b.group({
    label: '点の座標を代入する',
    goal: `点 $${pMxy(p)}$ を通ることを使う`,
    desc: `$x$ に $#b{${px}}$、$y$ に $#c{${py}}$ を入れる`,
    quiz: subQuiz(`${py}=a×${pMx(p[0])}${bs}`, [
      /* 解がたまたま同じになるものは、まちがいとは言えないので出さない */
      !qeq(p[0], p[1]) && !qeq(qadd(qmul(l.a, p[1]), l.b), p[0]) && [`$${px}=a×${pMx(p[1])}${bs}$`, '$x$ と $y$ が逆になっていないかな。先に書いてあるのが $x$ 座標'],
      !qeq(qadd(l.a, p[0]), qmul(l.a, p[0])) && [`$${py}=a${sMx(p[0])}${bs}$`, '$ax$ は、$a×x$ のことだよ'],
      [`$${py}=${coefMx(p[0], 'x')}${bs}$`, `$${px}$ は $x$ の値。傾きではないよ`],
    ]),
  });
  b.step(eq(`#c{${py}}`, `a×#b{${pMx(p[0])}}${l.b.n ? `#d{${bs}}` : ''}`), {
    label: '代入する',
    desc: `$x$ に $#b{${px}}$、$y$ に $#c{${py}}$ を入れる`,
    fig: C.scene([...C.fan(O, l.a), ...C.guide(key), ...C.dot('b0', { t: false }), ...C.dot(key, { hot: true })], `点 ${alt(pMxy(p))}。x は ${alt(px)}、y は ${alt(py)}`),
    why: whySub(p),
  });
  b.step(E.line(), { label: '文字の前に数を書く', desc: `$a×${pMx(p[0])}$ は、数を前にして書く` });
  solveFig(b, E, mk, {
    label: '傾き a を求める',
    goal: '方程式を解いて、傾き a の値を求める',
    fig: C.scene([...C.line('f'), ...C.stair('s'), ...C.dot('b0'), ...C.dot(key, { hot: true })], `切片から点 ${alt(pMxy(p))} まで、直線がのびた`),
  });
  writeLn(b, l, C.scene([...C.line('f', { name: `y=${abPen(l)}` }), ...C.stair('s', { faint: true }), ...C.dot('b0', { t: false }), ...C.dot(key)], `${alt(lnMx(l))} の直線`), p);
}

/* ---- 2点 → 傾き ---- */

/** ひき算の記法 7-(-2) */
export const subt = (u: Rat, v: Rat): string => `${nMx(u)}-${pMx(v)}`;
/** 2点から傾きを求める。C には、点 A・B（x の小さい順）・階段 s を登録しておく */
export function findSlope(b: Builder, C: Cvs, o: { A?: string; B?: string; st?: string; base?: () => El[]; whole?: Why } = {}): Rat {
  const A = o.A ?? 'A',
    B = o.B ?? 'B',
    st = o.st ?? 's',
    p = C.o.pts![A].p,
    q = C.o.pts![B].p,
    base = o.base ?? (() => []);
  const dx = qsub(q[0], p[0]),
    dy = qsub(q[1], p[1]),
    a = qdiv(dy, dx);
  const up = subt(q[1], p[1]),
    lo = subt(q[0], p[0]),
    ok = `$[${up}/${lo}]$`;
  b.group({
    label: '傾きを求める',
    goal: '2点の間の増え方から、傾きを求める',
    desc: `$x$ が $#b{${nMx(dx)}}$ 増えると、$y$ は $#c{${sMx(dy)}}$。傾きは $#c{${nMx(a)}}$`,
    quiz: choose('傾きを求める式は、どれ？', ok, [
      Math.abs(qnum(a)) !== 1 && dy.n !== 0 && [`$[${lo}/${up}]$`, '上と下が逆だよ。$x$ が $1$ 増えたときの $y$ の変化を求めるので、わるのは $x$ の増加量'],
      dy.n !== 0 && [`$[${up}/${subt(p[0], q[0])}]$`, 'ひく順番を、上と下でそろえよう'],
      (q[1].n < 0 || p[1].n < 0) && dy.n !== 0 && !qeq(qneg(a), qdiv(qadd(q[1], p[1]), dx)) && !qeq(a, qdiv(qadd(q[1], p[1]), dx)) && [`$[${nMx(q[1])}${sMx(p[1])}/${lo}]$`, '増加量は「あとの数 − はじめの数」。ひき算になっているかな'],
      !qeq(q[1], q[0]) && !qeq(qdiv(q[1], q[0].n ? q[0] : Q1), a) && [`$[${nMx(q[1])}/${nMx(q[0].n ? q[0] : Q(1))}]$`, '1つの点の座標だけでは、増え方は分からないよ'],
    ]),
  });
  b.step([eq('xの増加量', `${lo}=#b{${nMx(dx)}}`), eq('yの増加量', `${up}=#c{${nMx(dy)}}`)], {
    label: '増加量を求める',
    desc: `左の点から右の点まで、右へ $#b{${nMx(dx)}}$、${updn(dy).replace('$', '$#c{').replace(/\$$/, '}$')}`,
    fig: C.scene([...base(), ...C.stair(st), ...C.dot(A), ...C.dot(B)], `左の点から、右へ ${alt(nMx(dx))}、たてへ ${alt(sMx(dy))} の階段`),
    fresh: true,
  });
  b.step(eq('#c{a}', `[#c{${nMx(dy)}}/#b{${nMx(dx)}}]${dx.d === 1 && dy.d === 1 && a.n === dy.n && a.d === dx.n && a.d > 1 && a.n > 0 ? '' : `=#c{${nMx(a)}}`}`), {
    label: '傾きを計算する',
    desc: `$y$ の増加量を、$x$ の増加量でわる。傾き $a$ は $#c{${nMx(a)}}$`,
    fig: C.scene([...base(), ...C.line('f', { o: 0.45 }), ...C.stair(st), ...C.dot(A, { t: false }), ...C.dot(B, { t: false })], `傾き ${alt(nMx(a))} の直線`),
    why: o.whole ?? whySlope(p, q),
    fresh: true,
  });
  return a;
}
/** 計算しやすいほうの点（負の数・分数・大きい数をさける） */
export function easier(ps: readonly (readonly [string, Pt])[], a: Rat): string {
  const cost = (p: Pt): number => (p[0].n ? 0 : -50) + Math.abs(qnum(p[0])) + Math.abs(qnum(p[1])) * 0.3 + (p[0].n < 0 ? 4 : 0) + (p[1].n < 0 ? 2 : 0) + (p[0].d > 1 ? 9 : 0) + (qmul(a, p[0]).d > 1 ? 9 : 0);
  return [...ps].sort((u, v) => cost(u[1]) - cost(v[1]))[0][0];
}

/* ---- y について解く ---- */

const look = lookOf(['x', 'y']);
const flip = (t: Term): Term => ({ ...t, c: qneg(t.c) });
const isY = (t: Item): boolean => 'y' in t.m;
export interface ToYOpt {
  label?: string;
  goal?: string;
  tag?: string;
  fig?: Scene;
  quiz?: boolean;
}
/** 方程式を、y＝ax＋b の形になおす。もうその形なら、何もしない。y の項が無い式は渡さない */
export function toY(b: Builder, e: Eqn, o: ToYOpt = {}): void {
  if (e.form === 'y') return;
  const l = e.ln,
    tag = o.tag ? { tag: o.tag } : {};
  const label = o.label ?? 'y について解く';
  if (!e.A.n) {
    const mk = (): LinEq => new LinEq(plainMx(e.L), plainMx(e.R), { v: 'y', ...tag });
    solveFig(b, mk(), mk, { label, goal: o.goal ?? '方程式を解いて、y の値を求める', ...(o.fig ? { fig: o.fig } : {}) });
    return;
  }
  let L = expandAll(e.L),
    R = expandAll(e.R);
  const line = (): Line => eq(cards(L, look), cards(R, look), '=', tag);
  const txt = (): string => `${plainMx(L)}=${plainMx(R)}`;
  const Bs = (): Rat => L.reduce((s, t) => (isY(t) ? qadd(s, t.c) : s), Q0);
  const ok = `$y=${abMx(l)}$`;
  const B = e.B;
  b.group({
    label,
    goal: o.goal ?? '$y=ax+b$ の形にして、傾きと切片が読めるようにする',
    desc: `$y=${abMx(l)}$ になる`,
    ...(o.quiz === false
      ? {}
      : {
          quiz: choose(`$${eqMx(e)}$ を $y$ について解くと？`, ok, [
            !qeq(B, Q1) && !qeq(B, Q(-1)) && l.b.n !== 0 && [`$y=${abMx({ a: l.a, b: qmul(l.b, B.n < 0 ? qneg(B) : B) })}$`, `$x$ の項だけでなく、数の項も $${nMx(B.n < 0 ? qneg(B) : B)}$ でわろう`],
            [`$y=${abMx({ a: qneg(l.a), b: l.b })}$`, B.n < 0 ? '$y$ の前が − のときは、両辺のすべての符号が変わるよ' : '$x$ の項を移項したら、符号が変わるよ'],
            !qeq(B, Q1) && !qeq(B, Q(-1)) && [`$y=${abMx({ a: qmul(l.a, B), b: l.b })}$`, `$x$ の項も $${nMx(B)}$ でわろう`],
            l.b.n !== 0 && [`$y=${abMx({ a: l.a, b: qneg(l.b) })}$`, '数の項の符号を、たしかめよう'],
            l.b.n === 0 && [`$y=${abMx({ a: qdiv(Q1, l.a), b: Q0 })}$`, 'どの数で、どの数をわるのかな'],
          ]),
        }),
  });
  let n = 0;
  const put = (lab: string, desc: string, s: Parameters<Builder['step']>[1], last = false): void => {
    n++;
    b.step(line(), { label: lab, desc, ...s, ...(last && o.fig ? { fig: o.fig } : {}) });
  };
  /* 分数・小数の係数をなくす。y＝… の右辺だけに分数があるときは、そのままでよい */
  const loneY = L.length === 1 && isY(L[0]) && qeq(L[0].c, Q1) && !R.some(isY);
  const M = [...L, ...R].reduce((m, t) => lcm(m, t.c.d), 1);
  if (M > 1 && !loneY) {
    const p = txt();
    const up = (t: Term): Term => ({ ...t, c: qmul(t.c, Q(M)), over: false, dec: false });
    L = L.map(up);
    R = R.map(up);
    put(`両辺に${M}をかける`, `すべての項に $${M}$ をかけて、分数や小数をなくす`, {
      badge: `×${M}`,
      why: why(`なぜ、${M} をかけるの？`, `両辺に同じ数をかけても、等しいまま。$${M}$ をかけると、**整数だけの式**になって、計算しやすい。`, [{ lines: [ctr(p), ctr(txt())] }], '右辺の数にも、かけわすれないように。'),
    });
  }
  /* y の項だけを左辺に残す */
  const out = L.filter((t) => !isY(t) && t.c.n),
    inn = R.filter(isY);
  if (out.length || inn.length) {
    const p = txt();
    if (out.length === 0 && !L.some(isY) && inn.length) {
      /* 3x＋2＝y のように、y が右辺だけにあるとき */
      [L, R] = [R, L];
      put('左右を入れかえる', '等式は、左右を入れかえても成り立つ', { why: why('左右を入れかえてもいいの？', '$A=B$ なら $B=A$。等しいものは、どちらから見ても等しい。', [{ lines: [ctr(p), ctr(txt())] }]) }, true);
    } else {
      L = [...L.filter(isY), ...inn.map(flip)];
      R = [...R.filter((t) => !isY(t) && t.c.n), ...out.map(flip)].sort((u, v) => Number('x' in v.m) - Number('x' in u.m));
      const mv = [...out, ...inn];
      put(
        '移項する',
        `${mv.map((t) => `$${plainMx([t])}$`).join(' と ')} を移項する。＝ をこえると、符号が変わる`,
        {
          over: mv.map((t) => t.id),
          why: why('移項すると、なぜ符号が変わるの？', '両辺から同じものをひいても、等しいまま。左辺から消えた項が、右辺に符号を変えて出てくる。', [{ lines: [ctr(p), ctr(txt())], note: `両辺から $${plainMx([mv[0]])}$ をひいたのと同じ` }], '右辺は、$x$ の項を先に書いておくと、あとで傾きが読みやすい。'),
        },
        Bs().n === 1 && Bs().d === 1 && L.length === 1 && R.length <= 2,
      );
    }
  }
  /* 同じ文字の項をまとめる */
  const sl = sumLike(L),
    sr = sumLike(R);
  if (sl.ts.length < L.length || sr.ts.length < R.length) {
    const p = txt();
    L = sl.ts;
    R = sr.ts.filter((t) => t.c.n || sr.ts.length === 1);
    put('同じ文字の項をまとめる', '左辺の中、右辺の中で、それぞれ計算する', { merge: { ...sl.merge, ...sr.merge }, why: why('ここは、何をしているの？', '同じ文字の項どうしは、係数をたして1つにできる。', [{ lines: [ctr(p), ctr(txt())] }]) }, qeq(Bs(), Q1));
  }
  /* y の係数でわる */
  const k = Bs();
  if (!qeq(k, Q1)) {
    const p = txt();
    const neg = qeq(k, Q(-1));
    if (!neg) {
      const over = (t: Term): string => `${t.c.n < 0 ? '-' : '+'}[${Math.abs(t.c.n) === 1 && 'x' in t.m ? 'x' : `${Math.abs(t.c.n)}${'x' in t.m ? 'x' : ''}`}/${nMx(k)}]`;
      const rs = R.map(over).join('').replace(/^\+/, '');
      b.step(eq(`[${nMx(k)}y/${nMx(k)}]`, rs, '=', tag), { label: `両辺を${k.n < 0 ? `−${-k.n}` : k.n}でわる`, desc: `$x$ の項も、数の項も、**どちらも** $${nMx(k)}$ でわる`, why: why(`なぜ、どの項も ${k.n < 0 ? `−${-k.n}` : k.n} でわるの？`, `両辺を同じ数でわっても、等しいまま。右辺の**ぜんぶ**をわるので、どの項も $${nMx(k)}$ でわる。`, [{ lines: [ctr(p), eq('y', `[${plainMx(R)}/${nMx(k)}]`)], note: '右辺の全体が、分数の上にのっている' }], '$x$ の項だけをわって、数の項をそのままにするまちがいが多い。') });
    }
    L = [{ ...L[0], c: Q1 }];
    R = R.map((t) => ({ ...t, c: qdiv(t.c, k), over: false }));
    if (neg) put('両辺に−1をかける', '両辺の、すべての項の符号を変える', { why: why('なぜ、符号がぜんぶ変わるの？', '$-y$ ではなく $y$ を知りたい。両辺に $-1$ をかけると、**すべての項**の符号が変わる。', [{ lines: [ctr(p), ctr(txt())] }], '$x$ の項だけ変えて、数の項をそのままにしないこと。') }, true);
    else put('約分して整理する', `傾きは $#c{${nMx(l.a)}}$、切片は $#d{${nMx(l.b)}}$`, {}, true);
  }
  /* y＝3−2x のように、数が先に書いてあるとき */
  if (R.length > 1 && !('x' in R[0].m)) {
    const p = txt();
    R = [...R].reverse();
    put('項をならべかえる', '$x$ の項を前に書く。符号もいっしょに動かす', { why: why('項の順番を変えてもいいの？', '式は「項」のたし算。**ならべる順番を変えても**、値は同じ。', [{ lines: [ctr(p), ctr(txt())] }], '前についている符号も、項の一部だよ。') }, true);
  }
  /* もう y＝ax＋b の形だが、係数の書き方だけがちがうとき */
  if (!n) put('見やすい形に書く', '$x$ の前の数が、はっきり見える形にする', { why: why('なぜ、形をそろえるの？', '$y=ax+b$ の形にすると、傾きと切片が、そのまま読める。', [{ lines: ctr(`y=${abPen(l)}`) }]) }, true);
}

/* ---- グラフをかく ---- */

/** グラフをかきはじめる点：切片が整数なら切片。そうでなければ、x も y も整数になる、いちばん近い点（無ければ切片） */
export function firstPt(l: Ln): Pt {
  if (l.b.d === 1) return pt(0, l.b);
  for (let i = 1; i <= Math.max(l.a.d, 1) * 2; i++) for (const x of [i, -i]) if (yAt(l, x).d === 1) return pt(x, yAt(l, x));
  return pt(0, l.b);
}
/** はじめの点から、傾きの分だけ進んだ点 */
export const nextPt = (l: Ln, p: Pt): Pt => pt(qadd(p[0], Q(l.a.d)), qadd(p[1], Q(l.a.n)));

/* ---- 2点を通る直線の式を、1まとまりで ---- */

export interface QuickOpt {
  /** 直線の名前（直線AB など。label と文に使う） */
  who: string;
  /** その点の名前（C に登録した名前）。x の小さい順 */
  A: string;
  B: string;
  f: string;
  st: string;
  tag?: string;
  pen?: 'a' | 'd' | 'e';
  base?: () => El[];
  goal?: string;
}
/** 2点を通る直線の式を、1まとまり（3〜4手）で求める */
export function quickLn(b: Builder, l: Ln, C: Cvs, o: QuickOpt): void {
  const p = C.o.pts![o.A].p,
    q = C.o.pts![o.B].p,
    pen = o.pen ?? 'a',
    base = o.base ?? (() => []),
    tag = o.tag ? { tag: o.tag } : {};
  const ok = `$${lnMx(l)}$`;
  const dots = (): El[] => [...C.dot(o.A), ...C.dot(o.B)];
  const last = (): Scene => C.scene([...base(), ...C.line(o.f, { pen }), ...C.dot(o.A, { t: false }), ...C.dot(o.B, { t: false })], `${o.who}は ${alt(lnMx(l))}`);
  b.group({
    label: `${o.who}の式を求める`,
    goal: o.goal ?? `${o.who}の式を求める`,
    desc: `$${lnMx(l)}$`,
    quiz: choose(`${o.who}の式は、どれ？`, ok, [
      !l.h && l.a.n !== 0 && [`$${lnMx({ a: qneg(l.a), b: l.b })}$`, '右上がりか、右下がりか、図で見てみよう'],
      !l.h && l.a.n !== 0 && Math.abs(l.a.n) !== l.a.d && [`$${lnMx({ a: qdiv(Q1, l.a), b: l.b })}$`, '傾きは、$y$ の増加量 ÷ $x$ の増加量 だよ'],
      !l.h && l.b.n !== 0 && [`$${lnMx({ a: l.a, b: qneg(l.b) })}$`, '切片の符号を、たしかめよう'],
      !!l.h && [`$y=${nMx(l.h ?? Q0)}$`, '$x$ 座標が、どちらの点も同じだよ'],
      !l.h && !l.a.n && [`$x=${nMx(l.b)}$`, '$y$ 座標が、どちらの点も同じだよ'],
    ]),
  });
  if (l.h || !l.a.n) {
    b.step(eq(l.h ? 'x' : 'y', nMx(l.h ?? l.b), '=', tag), { label: l.h ? 'x 座標が同じ' : 'y 座標が同じ', why: l.h ? whyVert(l.h) : whyHoriz(l.b), desc: l.h ? `どちらの点も $x$ 座標が $${nMx(l.h)}$。${along('y', l.h)}` : `どちらの点も $y$ 座標が $${nMx(l.b)}$。${along('x', l.b)}`, fig: last(), fresh: true });
    return;
  }
  const dx = qsub(q[0], p[0]),
    dy = qsub(q[1], p[1]);
  const isB = !p[0].n || !q[0].n;
  const short = dx.d === 1 && dy.d === 1 && l.a.n === dy.n && l.a.d === dx.n;
  b.step(ctr(`"傾き"=[#c{${subt(q[1], p[1])}}/#b{${subt(q[0], p[0])}}]=${short ? '' : `[#c{${nMx(dy)}}/#b{${nMx(dx)}}]=`}#c{${nMx(l.a)}}`), {
    label: '傾きを求める',
    desc: `右へ $#b{${nMx(dx)}}$ 進むと、$y$ は $#c{${sMx(dy)}}$`,
    fig: C.scene([...base(), ...C.line(o.f, { pen, o: 0.45 }), ...C.stair(o.st), ...dots()], `${o.who}の傾きは ${alt(nMx(l.a))}`),
    fresh: true,
    why: whySlope(p, q),
  });
  if (!isB) {
    const k = easier([[o.A, p], [o.B, q]], l.a),
      r = k === o.A ? p : q;
    b.step(eq(`#c{${nMx(r[1])}}`, `${axAt(l.a, r[0])}+#d{b}`), { label: '点の座標を代入する', desc: `$y=${axPen(l.a)}+b$ に、点 $${pMxy(r)}$ を入れる`, fig: C.scene([...base(), ...C.line(o.f, { pen, o: 0.45 }), ...C.dot(k, { hot: true }), ...C.dot(k === o.A ? o.B : o.A, { t: false })], `点 ${alt(pMxy(r))} を使う`), fresh: true });
    b.step(eq('#d{b}', `${nMx(r[1])}-${pMx(qmul(l.a, r[0]))}=#d{${nMx(l.b)}}`), { label: '切片を求める', desc: `切片 $b$ は $#d{${nMx(l.b)}}$` });
  }
  b.step(eq('y', abPen(l), '=', tag), { label: '式を書く', desc: isB ? `$y$ 軸の $#d{${nMx(l.b)}}$ を通るので、切片は $#d{${nMx(l.b)}}$` : `傾き $#c{${nMx(l.a)}}$、切片 $#d{${nMx(l.b)}}$`, fig: last(), fresh: true });
}
