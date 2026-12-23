/* 「なぜ？」の説明。どれも、その問題の点と数をそのまま使った図で見せる。 */
import { qabs, qadd, qmul, qneg, qsub, Q, type Rat } from '../../core/rational.ts';
import type { Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { calc0, ctr, eq } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { abMx, axAt, lnMx, lt, midQ, minus, nP, pMxy, padd, parallel, psb, qmax, qmin, side, subLine, through, xy, yAt, type Ln, type Pt } from './base.ts';
import { Board, type Part } from './board.ts';

/** 底辺 BC（軸に平行）と、頂点 A の三角形。n は A・B・C の名前 */
export interface Tri {
  A: Pt;
  B: Pt;
  C: Pt;
  n: readonly [string, string, string];
}
export const flat = (B: Pt, C: Pt): boolean => B[1].n * C[1].d === C[1].n * B[1].d;
/** A から底辺（をのばした線）に下ろした垂線の足 */
export const footOf = (t: Tri): Pt => (flat(t.B, t.C) ? [t.A[0], t.B[1]] : [t.B[0], t.A[1]]);
/** 垂線の足が、底辺の外にあるか */
export function outside(t: Tri): boolean {
  const F = footOf(t),
    i = flat(t.B, t.C) ? 0 : 1;
  return lt(F[i], qmin(t.B[i], t.C[i])) || lt(qmax(t.B[i], t.C[i]), F[i]);
}
/** 高さの線と、直角の印と、底辺をのばした点線 */
export function heightParts(bd: Board, t: Tri, v: string | null, hot = false): Part[] {
  const F = footOf(t),
    h = flat(t.B, t.C),
    i = h ? 0 : 1,
    /* 直角の印は、底辺のあるほうへ向ける */
    end = Math.abs(qnum(qsub(t.B[i], F[i]))) > Math.abs(qnum(qsub(t.C[i], F[i]))) ? t.B : t.C,
    near = end === t.B ? t.C : t.B;
  return [outside(t) ? bd.seg('ext', near, F, { pen: 'g', dash: true, w: 1.6 }) : null, ...bd.bar('hh', t.A, F, v, { pen: h ? 'c' : 'b', dash: true, hot }), bd.right('hr', t.A, F, end)];
}
const triOf = (bd: Board, t: Tri): Part[] => [bd.fill('tri', [t.A, t.B, t.C], { line: true, w: 2 })];
const names = (bd: Board, t: Tri): Part[] => [...bd.dot(t.n[0], t.A, { v: t.n[0] }), ...bd.dot(t.n[1], t.B, { v: t.n[1] }), ...bd.dot(t.n[2], t.C, { v: t.n[2] })];

export function whyBase(t: Tri): Why {
  const bd = new Board([t.A, t.B, t.C], { h: 200 }),
    h = flat(t.B, t.C),
    s = side(t.n[1], t.n[2]),
    sl = side(t.n[0], t.n[1]);
  const L = qabs(h ? qsub(t.B[0], t.C[0]) : qsub(t.B[1], t.C[1]));
  const slant = !flat(t.A, t.B) && qnum(qsub(t.A[0], t.B[0])) !== 0;
  return why(
    'なぜ、この辺を底辺にするの？',
    `**軸に平行な辺**は、長さが座標のひき算で出る。だから、面積も座標だけで計算できる。`,
    [
      {
        play: [
          bd.scene([...triOf(bd, t), ...(slant ? bd.bar('s', t.A, t.B, '"？"', { pen: 'e' }) : []), ...names(bd, t)], `ななめの辺 ${sl} は、方眼にそっていないので長さが読めない`),
          bd.scene([...triOf(bd, t), ...bd.bar('s', t.B, t.C, nMx(L), { pen: h ? 'b' : 'c', hot: true }), ...names(bd, t)], `辺 ${s} は方眼にそっているので、長さは ${nMx(L)} と分かる`),
        ],
        ms: 1300,
        note: slant ? `ななめの $${sl}$ は、方眼のます目で長さを数えられない。$${s}$ なら、数えて $${nMx(L)}$` : `$${s}$ は方眼の線にそっているので、数えて $${nMx(L)}$`,
      },
    ],
    'どの辺を底辺にしても、面積は同じ。だから、**長さがすぐ分かる辺**をえらべばいい。',
  );
}
export function whyLen(P: Pt, C: Pt, n: string): Why {
  const h = flat(P, C),
    i = h ? 0 : 1,
    lo = lt(P[i], C[i]) ? P : C,
    hi = lo === P ? C : P,
    a = lo[i],
    c = hi[i],
    L = qsub(c, a),
    w = h ? 'x' : 'y';
  const bd = new Board([P, C], { h: 180 }),
    pen = h ? 'b' : 'c';
  const O: Pt = h ? [Q(0), lo[1]] : [lo[0], Q(0)],
    over = a.n < 0 && c.n > 0;
  const f1 = over
    ? bd.scene([...bd.bar('l', lo, O, nMx(qneg(a)), { pen: 'e' }), ...bd.bar('r', O, hi, nMx(c), { pen }), ...bd.dot('1', lo, { v: '' }), ...bd.dot('2', hi, { v: '' })], `0 をはさんで、${nMx(qneg(a))} と ${nMx(c)} に分かれる`.replace(/[[\]]/g, ''))
    : bd.scene([...bd.bar('l', lo, hi, nMx(L), { pen }), ...bd.dot('1', lo, { v: '' }), ...bd.dot('2', hi, { v: '' })], `線分 ${n} を、方眼で数える`);
  return why(
    `なぜ、大きいほうから小さいほうをひくの？`,
    `長さは「どれだけはなれているか」。**大きい $${w}$ 座標 − 小さい $${w}$ 座標** で、いつも正の数になる。`,
    [
      { fig: f1, note: over ? `$0$ までが $${nMx(qneg(a))}$、$0$ から先が $${nMx(c)}$。合わせて $${nMx(L)}$` : `方眼のます目を数えても、$${nMx(L)}$` },
      { lines: calc0(`${minus(c, a)}=${nMx(L)}`), note: over ? '負の数をひくと、たし算になる。だから、合わせた長さと同じ' : 'ひき算でも、同じ数になる' },
    ],
    a.n < 0 ? `$${nMx(a)}$ の $-$ を落として、$${nMx(c)}-${nMx(qneg(a))}$ としないように。` : '小さいほうから大きいほうをひくと、負の数になる。長さは、かならず正の数。',
  );
}
export function whyHeight(t: Tri): Why {
  const h = flat(t.B, t.C),
    at = (p: Pt): Tri => ({ ...t, A: h ? [p[0], t.A[1]] : [t.A[0], p[1]] });
  const bd = new Board([t.A, t.B, t.C], { h: 200 }),
    H = nMx(qabs(h ? qsub(t.A[1], t.B[1]) : qsub(t.A[0], t.B[0])));
  const f = (q: Tri): Scene => bd.scene([...triOf(bd, q), bd.seg('b', q.B, q.C, { pen: h ? 'b' : 'c', w: 4 }), ...heightParts(bd, q, H), ...names(bd, q)], `頂点 ${t.n[0]} から、底辺に垂直にはかった高さ`);
  return why(
    '高さは、どこの長さ？',
    `高さは、頂点から底辺（をのばした線）に**垂直に**はかった長さ。底辺が${h ? 'よこ' : 'たて'}なら、高さは${h ? 'たて' : 'よこ'}。`,
    [
      { play: [f(t), f(at(t.B)), f(at(t.C)), f(t)], ms: 1100, note: `頂点 $${t.n[0]}$ が${h ? '左右' : '上下'}に動いても、高さは $${H}$ のまま。だから、$${h ? 'y' : 'x'}$ 座標だけを見ればいい` },
    ],
    `ななめの辺 $${side(t.n[0], t.n[1])}$ の長さは、高さではないよ。${outside(t) ? '垂直に下ろした点が底辺の外に出ても、高さの考え方は同じ。' : ''}`,
  );
}
export function whyHalf(t: Tri, base: Rat, H: Rat): Why {
  /* 同じ三角形を、辺 AC のまん中で 180°回してくっつけると、平行四辺形になる */
  const D = psb(padd(t.A, t.C), t.B),
    bd = new Board([t.A, t.B, t.C, D], { h: 200 });
  const copy = (ps: Pt[], o: number): Part => bd.fill('cp', ps, { pen: 'b', fill: 0.16 * o, line: true, w: 1.6, o });
  const f1 = bd.scene([...triOf(bd, t), ...names(bd, t)], '三角形が1つ'),
    f2 = bd.scene([copy([t.C, D, t.A], 1), ...triOf(bd, t), ...names(bd, t)], '同じ三角形を2つ合わせると、平行四辺形になる');
  return why(
    'なぜ、2分の1をかけるの？',
    '同じ三角形を2つ合わせると、**平行四辺形**になる。三角形は、その半分。',
    [
      { play: [f1, f2], ms: 1200, note: `平行四辺形の面積は、底辺×高さ＝$${nMx(base)}×${nMx(H)}=${nMx(qmul(base, H))}$` },
      { lines: calc0(`${nMx(qmul(base, H))}×[1/2]=${nMx(qmul(Q(1, 2), qmul(base, H)))}`), note: '三角形は、その半分' },
    ],
  );
}
/** x 軸の上は y＝0、y 軸の上は x＝0 */
export function whyAxis(ax: 'x' | 'y', l: Ln, P: Pt): Why {
  const bd = new Board([P, [Q(0), Q(0)]], { h: 190 }),
    s = [-3, -1, 2, 4].map((k): Pt => (ax === 'x' ? [Q(k), Q(0)] : [Q(0), Q(k)])).filter((q) => qnum(q[0]) > bd.g.x0 && qnum(q[0]) < bd.g.x1 && qnum(q[1]) > bd.g.y0 && qnum(q[1]) < bd.g.y1);
  const o = ax === 'x' ? 'y' : 'x';
  return why(
    `なぜ、${o} に 0 を入れるの？`,
    `$${ax}$ 軸の上の点は、どこでも $${o}$ 座標が **0**。直線の式で $${o}=0$ とすると、$${ax}$ 軸と交わる所が分かる。`,
    [{ play: [bd.scene([bd.seg('ax', ax === 'x' ? [bd.g.x0, 0] : [0, bd.g.y0], ax === 'x' ? [bd.g.x1, 0] : [0, bd.g.y1], { pen: 'b', w: 3.4 }), ...s.flatMap((q, i) => bd.dot(`q${i}`, q, { v: i % 2 ? '' : pMxy(q), pen: 'b' }))], `${ax} 軸の上の点は、どれも ${o} 座標が 0`), bd.scene([bd.seg('ax', ax === 'x' ? [bd.g.x0, 0] : [0, bd.g.y0], ax === 'x' ? [bd.g.x1, 0] : [0, bd.g.y1], { pen: 'b', w: 3.4 }), ...bd.line('l', l, { pen: 'd' }), ...bd.dot('X', P, { v: pMxy(P), pen: 'e', hot: true })], `直線が ${ax} 軸と交わる点`)], ms: 1400, note: `$${ax}$ 軸の上の点は、$${o}$ 座標がぜんぶ $0$。直線 $${lnMx(l)}$ とは $${pMxy(P)}$ で交わる` }],
    ax === 'x' ? '**切片**は、$y$ 軸と交わる所の $y$ 座標。$x$ 軸と交わる点とは、とりちがえないように。' : undefined,
  );
}
export function whyMeet(l: Ln, m: Ln, X: Pt, tags: readonly [string, string], n: string): Why {
  const bd = new Board([X, [Q(0), Q(0)]], { h: 190 });
  return why(
    'なぜ、連立方程式で交点が分かるの？',
    `交点 $${n}$ は、${tags[0]}と${tags[1]}の**両方の直線の上**にある。だから、$x$ と $y$ は、両方の式に合う。`,
    [
      { play: [bd.scene([...bd.line('l', l, { pen: 'd', name: tags[0] })], `直線${tags[0]}`), bd.scene([...bd.line('l', l, { pen: 'd', name: tags[0] }), ...bd.line('m', m, { pen: 'e', name: tags[1] }), ...bd.dot('X', X, { v: n, pen: 'a', hot: true })], `2つの直線が ${n} で交わる`)], ms: 1200, note: `${tags[0]}の上の点は${tags[0]}の式に合う。${tags[1]}の上の点は${tags[1]}の式に合う。両方に合うのは、交点だけ` },
    ],
  );
}
/** 2点を通る直線の式の求め方 */
export function whyThrough(l: Ln, U: Pt, nU: string): Why {
  return why(
    'なぜ、点の座標を式に入れるの？',
    `直線が通る点の $x$ と $y$ は、**その直線の式に合う**。点 $${nU}$ を通るので、座標を入れると $b$ が決まる。`,
    [
      { lines: [ctr(`y=${abMx(l.a, Q(0))}+b`), ctr(`${nU}${pMxy(U)}`)], note: `傾きは分かった。分からないのは $b$ だけ` },
      { lines: ctr(`#c{${nMx(U[1])}}=${axAt(l.a, U[0])}+b`), note: `$x$ に $${nMx(U[0])}$、$y$ に $${nMx(U[1])}$ を入れた。文字は $b$ だけなので、解ける` },
    ],
    '先に書いてあるのが $x$ 座標。$x$ と $y$ を逆に入れないように。',
  );
}
export function whyMid(P: Pt, C: Pt, nQ: string, nC: string): Why {
  const M = midQ(P, C),
    bd = new Board([P, C], { h: 200 }),
    [L, R] = lt(C[0], P[0]) ? [C, P] : [P, C];
  const step = (id: string, a: Pt, c: Pt): Part[] => {
    const k: Pt = [c[0], a[1]];
    return [a[0].n * c[0].d === c[0].n * a[0].d ? null : bd.seg(`${id}x`, a, k, { pen: 'b', w: 3 }), a[1].n * c[1].d === c[1].n * a[1].d ? null : bd.seg(`${id}y`, k, c, { pen: 'c', w: 3 })];
  };
  const base = [bd.seg('s', P, C, { pen: 'k' }), ...bd.dot(nQ, P, { v: nQ }), ...bd.dot(nC, C, { v: nC })];
  return why(
    'なぜ、たして2でわると、まん中になるの？',
    'まん中の点は、よこにも、たてにも、ちょうど半分だけ進んだ所。**2つの数のまん中は、たして2でわった数**（平均）。',
    [
      { play: [bd.scene(base, `線分 ${nQ}${nC}`), bd.scene([...base, ...step('u', L, M), ...step('v', M, R), ...bd.dot('M', M, { v: 'M', pen: 'a', hot: true })], 'まん中の点 M までの階段と、M からの階段は、同じ大きさ')], ms: 1300, note: '2つの階段は同じ大きさ。だから、$M$ はちょうどまん中' },
      { lines: calc0(`[${nMx(P[0])}+${pMx(C[0])}/2]=${nMx(M[0])}`), note: `$x$ 座標：$${nMx(P[0])}$ と $${nMx(C[0])}$ の、ちょうど間の数` },
    ],
    'ひいて2でわるのは「長さの半分」。中点の座標は、**たして**2でわる。',
  );
}
/** 頂点 A と、向かいの辺の中点を通る直線が、面積を2等分するわけ */
export function whyMedian(A: Pt, B: Pt, C: Pt, n: readonly [string, string, string]): Why {
  const M = midQ(B, C),
    bd = new Board([A, B, C], { h: 210 });
  const s = side(n[1], n[2]);
  const dots = [...bd.dot(n[0], A, { v: n[0] }), ...bd.dot(n[1], B, { v: n[1] }), ...bd.dot(n[2], C, { v: n[2] })];
  /* A から BC に下ろした垂線の足 */
  const [a, c, p] = [xy(B), xy(C), xy(A)],
    d = [c[0] - a[0], c[1] - a[1]],
    k = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]),
    F = [a[0] + d[0] * k, a[1] + d[1] * k] as const;
  const part = (hot: 0 | 1 | 2): Scene =>
    bd.scene([bd.fill('t1', [A, B, M], { pen: 'a', fill: hot === 2 ? 0.06 : 0.24, line: true, w: 1.8 }), bd.fill('t2', [A, M, C], { pen: 'd', fill: hot === 1 ? 0.06 : 0.24, line: true, w: 1.8 }), bd.seg('m1', B, M, { pen: 'b', w: 3.4, tick: 1 }), bd.seg('m2', M, C, { pen: 'b', w: 3.4, tick: 1 }), hot ? bd.seg('hh', A, F, { pen: 'c', dash: true, w: 2.4 }) : null, hot && (k < 0 || k > 1) ? bd.seg('ex', k < 0 ? B : C, F, { pen: 'g', dash: true, w: 1.5 }) : null, ...dots, ...bd.dot('M', M, { v: 'M', pen: 'e' })], '中点 M で分けた2つの三角形。底辺が等しく、高さが共通');
  return why(
    'なぜ、中点を通ると2等分になるの？',
    `$${side(n[1], 'M')}$ と $${side(n[2], 'M')}$ は**同じ長さ**。頂点 $${n[0]}$ からの**高さは共通**。底辺も高さも同じだから、面積も同じ。`,
    [{ play: [part(0), part(1), part(2), part(0)], ms: 1200, note: `底辺（だいだい）が同じ。高さ（緑の点線）は、$${n[0]}$ から $${s}$ までの1本で、どちらの三角形にも使う` }],
    `**角**を2等分する線とは、かぎらないよ。長さが等しいのは、向かい合う辺 $${s}$ の上の2つの部分。`,
  );
}
/** 底辺に平行に動かしても、面積が変わらないわけ */
export function whySlide(A: Pt, B: Pt, C: Pt, n: readonly [string, string, string], T: Pt): Why {
  const bd = new Board([A, B, C, T], { h: 210 }),
    ab = through(A, B),
    k = parallel(ab, C),
    s = side(n[0], n[1]);
  const [a, c] = [xy(A), xy(B)],
    d = [c[0] - a[0], c[1] - a[1]];
  const F = (q: Pt): [number, number] => {
    const p = xy(q),
      t = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]);
    return [a[0] + d[0] * t, a[1] + d[1] * t];
  };
  const f = (q: Pt): Scene =>
    bd.scene([...bd.line('ab', ab, { pen: 'g', w: 1.6 }), ...bd.line('k', k, { pen: 'd', dash: true, w: 2 }), bd.fill('t', [A, B, q], { fill: 0.2, line: true, w: 2 }), bd.seg('bs', A, B, { pen: 'b', w: 4 }), bd.seg('hh', q, F(q), { pen: 'c', w: 2.6, dash: true }), ...bd.dot(n[0], A, { v: n[0] }), ...bd.dot(n[1], B, { v: n[1] }), ...bd.dot('mv', q, { v: '', pen: 'e', r: 6 })], '頂点が、底辺に平行な線の上を動く。高さは変わらない');
  return why(
    'なぜ、平行に動かすと面積が同じなの？',
    `平行な2本の直線の間の幅は、どこでも同じ。だから、頂点が平行線の上を動いても、**高さは変わらない**。`,
    [{ play: [f(C), f(midQ(C, T)), f(T)], ms: 1300, note: `底辺 $${s}$（だいだい）はそのまま。高さ（緑）の長さも、ずっと同じ。だから、面積も同じ` }],
    `動かすのは、**底辺 $${s}$ に平行**な線の上。軸に平行な線とはかぎらないよ。`,
  );
}
/** 平行な直線は、傾きが等しい */
export function whyPar(l: Ln, P: Pt, n: string): Why {
  const m = parallel(l, P);
  if (l.h || !l.a.n)
    return why(l.h ? 'なぜ、x＝○ の形になるの？' : 'なぜ、y＝○ の形になるの？', l.h ? 'たての直線の上では、**$x$ 座標がずっと同じ**。だから、通る点の $x$ 座標を見ればいい。' : 'よこの直線の上では、**$y$ 座標がずっと同じ**。だから、通る点の $y$ 座標を見ればいい。', [{ lines: ctr(`${nP(n, P)}" を通る → "${lnMx(m)}`) }]);
  const bd = new Board([P, [Q(0), l.b]], { h: 190 }),
    st = (id: string, q: Pt): Part[] => bd.g.stair(id, xy(q), l.a.d, l.a.n, {});
  return why(
    '平行だと、なぜ傾きが同じなの？',
    '傾きは「右へ 1 進むと、どれだけ上がるか」。向きが同じ直線は、上がり方も同じ。',
    [{ fig: bd.scene([...bd.line('l', l, { pen: 'g' }), ...bd.line('m', m, { pen: 'a' }), ...st('s', [Q(0), l.b]), ...st('u', P), ...bd.dot(n, P, { v: n, pen: 'e' })], '平行な2つの直線。同じ大きさの階段がかける'), note: `どちらも、右へ $${l.a.d}$ 進むと、${l.a.n < 0 ? '下' : '上'}へ $${Math.abs(l.a.n)}$。傾きは $${nMx(l.a)}$` }],
  );
}
/** 傾き＝たて÷よこ のわけ */
export function whySlope(P: Pt, C: Pt): Why {
  const [L, R] = lt(C[0], P[0]) ? [C, P] : [P, C],
    l = through(P, C),
    dx = qsub(R[0], L[0]),
    dy = qsub(R[1], L[1]),
    k: Pt = [R[0], L[1]],
    bd = new Board([L, R], { h: 200 });
  const one: Pt = [qadd(L[0], Q(1)), qadd(L[1], l.a)],
    k1: Pt = [one[0], L[1]],
    up = l.a.n < 0 ? '下がる' : '上がる',
    abs = nMx(qabs(l.a));
  const base = [...bd.line('l', l, { pen: 'g', w: 2 }), ...bd.dot('1', L, { v: '', pen: 'd' }), ...bd.dot('2', R, { v: '', pen: 'd' })];
  return why(
    '傾きは、なぜ「たて÷よこ」なの？',
    '傾きは、**右へ 1 進むと、どれだけ上がるか**。たての増え方を、よこに進んだ分でわると、1 あたりになる。',
    [
      { play: [bd.scene([...base, ...bd.bar('x', L, k, nMx(dx), { pen: 'b', w: 3 }), ...bd.bar('y', k, R, sMx(dy), { pen: 'c', w: 3 })], `右へ ${nMx(dx)} 進む間の、たての増え方`), bd.scene([...base, ...bd.bar('x', L, k1, '1', { pen: 'b', w: 3 }), ...bd.bar('y', k1, one, sMx(l.a), { pen: 'c', w: 3 })], '右へ 1 進む間の、たての増え方')], ms: 1300, note: `右へ $${nMx(dx)}$ 進むと、$${nMx(qabs(dy))}$ だけ${up}。右へ $1$ なら、$${abs}$ だけ${up}` },
    ],
    '$x$ と $y$ の、ひく順番をそろえよう。どちらも「右の点 − 左の点」。',
  );
}
/** ½×底辺×h＝面積 から、高さが分かるわけ */
export function whyBack(base: Rat, S: Rat, h: Rat): Why {
  return why('高さは、なぜ逆に求められるの？', '面積の式の中で、**分からないのは高さだけ**。文字が1つの方程式なので、解けば求められる。', [
    { lines: [ctr(`[1/2]×${nMx(base)}×h=${nMx(S)}`), ctr(`${nMx(qmul(Q(1, 2), base))}×h=${nMx(S)}`), ctr(`h=${nMx(h)}`)], note: `$[1/2]×${nMx(base)}$ を先に計算して考えてもいい` },
    { lines: calc0(`[1/2]×${nMx(base)}×${nMx(h)}=${nMx(S)}`), note: '高さを入れてみると、面積がもとの数にもどる' },
  ]);
}
/** y＝ax＋b の形に直すわけ */
export function whyToY(l: Ln, tag: string): Why {
  const bd = new Board([[Q(0), l.b], [Q(l.a.d), yAt(l, Q(l.a.d))], [Q(0), Q(0)]], { h: 190 });
  return why('なぜ、y＝ の形に直すの？', '$y=ax+b$ の形なら、**傾き $a$ と切片 $b$** が、式を見ただけで分かる。図とくらべやすく、計算にも使いやすい。', [
    { fig: bd.scene([...bd.line('l', l, { pen: 'd', name: tag }), ...bd.dot('b', [Q(0), l.b], { v: pMxy([Q(0), l.b]), pen: 'e' }), ...bd.g.stair('s', [0, qnum(l.b)], l.a.d, l.a.n, {})], '傾きと切片が分かれば、直線がかける'), note: `傾き $${nMx(l.a)}$、切片 $${nMx(l.b)}$ の直線` },
  ], '形を変えただけなので、直線は同じ。');
}
/** 点を文字でおくわけ */
export function whyT(l: Ln, xs: readonly Rat[], n: string = 'P'): Why {
  const ps = xs.map((x): Pt => [x, yAt(l, x)]),
    bd = new Board([...ps, [Q(0), Q(0)]], { h: 200 });
  const f = (p: Pt): Scene => bd.scene([...bd.line('l', l, { pen: 'd' }), bd.seg('gx', p, [p[0], Q(0)], { pen: 'c', dash: true, w: 1.8 }), ...bd.dot(n, p, { pen: 'a' })], `点 ${n} が、直線の上を動く`);
  return why(
    'なぜ、文字でおくの？',
    `点 $${n}$ の場所は、まだ分からない。でも、**$x$ 座標を $t$ とおけば、$y$ 座標は式で書ける**。分からない数が、$t$ の1つだけになる。`,
    [
      { play: ps.map(f), ms: 1100, note: '直線の上を動いている間、$y$ 座標はいつも、式に $x$ 座標を入れた数' },
      { lines: [...ps.slice(0, 2).map((p) => ctr(`x=${nMx(p[0])}" のとき "y=${subLine(l, p[0])}`)), ctr(`x=t" のとき "y=${abMx(l.a, l.b, 't')}`)] },
    ],
    `$x$ 座標も $y$ 座標も別の文字にすると、分からない数が2つになってしまう。`,
  );
}
/** 面積を、まわりからひいて求めるわけ */
export function whyBox(ps: readonly Pt[], x0: Rat, x1: Rat, y0: Rat, y1: Rat, what: string): Why {
  const bd = new Board(ps, { h: 200 }),
    box: Pt[] = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ];
  return why(
    'なぜ、長方形で囲むの？',
    `${what}の辺がななめだと、底辺や高さが読めない。**軸に平行な辺の図形**だけにすれば、ひき算で長さが分かる。`,
    [{ play: [bd.scene([bd.fill('t', ps, { fill: 0.24, line: true })], what), bd.scene([bd.fill('b', box, { pen: 'g', fill: 0.16, line: true }), bd.fill('t', ps, { fill: 0.24, line: true })], '長方形で囲む'), bd.scene([bd.fill('b', box, { pen: 'g', fill: 0.3, line: true }), bd.fill('t', ps, { fill: 0, line: true })], 'まわりの部分をひく')], ms: 1100, note: '長方形も、まわりの直角三角形も、辺が軸に平行。長方形から、灰色のまわりをひけば、残りが求める面積' }],
  );
}
export { eq };
