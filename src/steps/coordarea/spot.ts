/* 点の位置を求める。
 *   sq  2直線と x 軸の間の正方形・長方形　vs たての線分の長さが決まった点
 *   par 平行四辺形の4つ目の頂点　min 折れ線がいちばん短くなる点 */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { P2, Scene } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { steps, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { EQF, NUM, O, XAX, YAX, abMx, alt, divBy, ask, askP, askW, cross, eqMx, isOn, isPar, lnMx, lt, midQ, minus, nP, near, noTwin, pMxy, padd, pair, psb, ptF, qmax, qmin, rEqn, rPts, same, side, subLine, tLn, tPt, through, twice, yAt, type Eqn, type Ln, type Mod, type Pt } from './base.ts';
import { Board, Cx, type Part } from './board.ts';
import { axisHand, lineHand, toY } from './hands.ts';
import { whyT } from './whys.ts';

/** t の一次式 at＋b */
interface Tt {
  a: Rat;
  b: Rat;
}
const tMx = (e: Tt): string => abMx(e.a, e.b, 't');
const atT = (e: Tt, t: Rat): Rat => qadd(qmul(e.a, t), e.b);
const tsub = (p: Tt, q: Tt): Tt => ({ a: qsub(p.a, q.a), b: qsub(p.b, q.b) });
const par0 = (s: string): string => (/[+-]/.test(s.slice(1)) || s.startsWith('-') ? `(${s})` : s);
/** 係数だけ見て、「t に入れた計算」を書く */
const tCalc = (e: Tt, t: Rat): string => subLine({ a: e.a, b: e.b }, t);

/* ---- sq ---- */

type SqKind = 'sq' | 'yoko' | 'tate';
interface SqP {
  k: 'sq';
  e: [Eqn, Eqn];
  what: SqKind;
}
interface SqS {
  A: Pt;
  B: Pt;
  C: Pt;
  /** y 座標の符号（x 軸より下にできるときは −1）と、②が右にあるか */
  up: boolean;
  right: boolean;
  tate: Tt;
  /** S の x 座標 */
  sx: Tt;
  yoko: Tt;
  t: Rat;
  P: Pt;
}
/** よこ＝k×たて */
const KK: Record<SqKind, Rat> = { sq: Q(1), yoko: Q(2), tate: Q(1, 2) };
function sqSolve(t: SqP): SqS {
  const [l, m] = t.e.map((e) => e.ln);
  const A = cross(l, m)!,
    B = cross(l, XAX)!,
    C = cross(m, XAX)!,
    up = A[1].n > 0,
    right = lt(B[0], C[0]);
  const f: Tt = { a: l.a, b: l.b },
    tate = up ? f : { a: qneg(l.a), b: qneg(l.b) };
  const sx: Tt = m.h ? { a: Q0, b: m.h } : { a: qdiv(l.a, m.a), b: qdiv(qsub(l.b, m.b), m.a) },
    me: Tt = { a: Q1, b: Q0 },
    yoko = right ? tsub(sx, me) : tsub(me, sx);
  /* よこ＝k×たて を解く */
  const k = KK[t.what],
    v = qdiv(qsub(qmul(k, tate.b), yoko.b), qsub(yoko.a, qmul(k, tate.a)));
  return { A, B, C, up, right, tate, sx, yoko, t: v, P: [v, yAt(l, v)] };
}
const SQN: Record<SqKind, string> = { sq: '正方形', yoko: 'よこがたての2倍の長方形', tate: 'たてがよこの2倍の長方形' };
/** x 座標が v のときの長方形 P・Q・R・S */
const rectAt = (s: SqS, l: Ln, v: Rat): [Pt, Pt, Pt, Pt] => {
  const y = yAt(l, v),
    r = atT(s.sx, v);
  return [[v, y], [v, Q0], [r, Q0], [r, y]];
};
/** はじめに見せる、答えではない場所（答えの場所が、図から読めないように） */
const guess = (s: SqS): Rat => {
  const c = qadd(s.t, qmul(Q(2, 5), qsub(s.B[0], s.t)));
  return qeq(c, s.t) ? qadd(s.t, Q(1, 3)) : c;
};
const sqParts = (bd: Board, r: readonly Pt[], o: { names?: boolean; bars?: boolean; vt?: string; vy?: string; hot?: boolean; coord?: string } = {}): Part[] => [
  bd.fill('sq', r, { pen: 'a', fill: 0.22, line: true, w: 2 }),
  ...(o.bars ? [...bd.bar('tt', r[0], r[1], o.vt ?? null, { pen: 'c', w: 4.4, hot: o.hot }), ...bd.bar('yy', r[0], r[3], o.vy ?? null, { pen: 'b', w: 4.4, hot: o.hot })] : []),
  ...'PQRS'.split('').flatMap((n, i) => bd.dot(n, r[i], { v: n === 'P' && o.coord ? o.coord : n, pen: n === 'P' ? 'a' : 'k', r: 4 })),
];
const sqCx = (t: SqP): Cx => {
  const s = sqSolve(t),
    bd = new Board([s.A, s.B, s.C, O]);
  return new Cx(bd).put('tri', bd.fill('tri', [s.A, s.B, s.C], { pen: 'g', fill: 0.1 })).put('ls', t.e.flatMap((e, i) => bd.line(`l${i + 1}`, e.ln, { pen: i ? 'e' : 'd', name: i ? '②' : '①' })));
};
function whySq(t: SqP, s: SqS): Why {
  const [l, m] = t.e.map((e) => e.ln),
    bd = new Board([s.A, s.B, s.C, O], { h: 210 });
  const f = (k: Rat): Scene => bd.scene([...bd.line('l1', l, { pen: 'd' }), ...bd.line('l2', m, { pen: 'e' }), ...sqParts(bd, rectAt(s, l, k), { bars: true })], '点 P を動かすと、長方形の形が変わる');
  const w = (u: Pt, r: Rat): Rat => qadd(s.t, qmul(r, qsub(u[0], s.t)));
  return why(
    t.what === 'sq' ? 'なぜ、たて＝よこ の式をつくるの？' : 'なぜ、たてとよこの式をつくるの？',
    t.what === 'sq' ? '四角形 $PQRS$ は、いつも**長方形**。その中で、**たてとよこの長さが等しくなったとき**だけ、正方形になる。' : `四角形 $PQRS$ は、いつも**長方形**。$P$ が動くと形が変わるので、**${SQN[t.what].replace('の長方形', '')}になるとき**を、式で表す。`,
    [{ play: [f(w(s.B, Q(3, 5))), f(w(s.B, Q(1, 5))), f(w(s.A, Q(1, 4))), f(w(s.A, Q(3, 5)))], ms: 1100, note: `$P$ が①の上を、三角形の頂点のほうへ動くと、たて（緑）は${'長く'}なり、よこ（だいだい）は短くなる。${t.what === 'sq' ? '同じ長さになる所が、途中に1か所ある' : '条件に合う所が、途中に1か所ある'}` }],
    '図の見た目で「正方形になっている」と決めないこと。式で確かめよう。',
  );
}
/** 長方形が、三角形の中にすっぽり入るか（2直線が同じ向きにかたむくと、x 軸の上の辺が、三角形の外に出る） */
function inTri(t: SqP): boolean {
  const { A, B, C } = sqSolve(t);
  return !lt(A[0], qmin(B[0], C[0])) && !lt(qmax(B[0], C[0]), A[0]);
}
const LONG = (s: Tt): boolean => s.a.d > 1 || s.b.d > 1;
export const sqMod: Mod<SqP> = {
  kind: {
    k: 'sq',
    name: '正方形になる点',
    group: '点の位置を求める',
    sub: '直線とx軸の間の正方形・長方形',
    form: '直線 {0} の上に点P、\n直線 {1} の上に点S、\nx軸の上に点Q、Rをとる\n四角形PQRSが {a}\nになるときの点P',
    f: [
      { name: '点 P のある直線', ...EQF },
      { name: '点 S のある直線', ...EQF },
    ],
    o: [
      {
        name: '四角形の形',
        items: [
          { v: 'sq', t: '正方形' },
          { v: 'yoko', t: 'よこがたての2倍' },
          { v: 'tate', t: 'たてがよこの2倍' },
        ],
      },
    ],
    ex: [vals('sq', ['y=2x', 'y=-x+15'], ['sq']), vals('sq', ['y=-x+6', 'x=0'], ['sq']), vals('sq', ['y=x+2', 'y=-2x+14'], ['yoko'])],
    note: '辺は、軸に平行。$y$ 軸を使うときは、2つめの直線を $x=0$ と入れる',
  },
  read(v: Vals): SqP {
    const e: [Eqn, Eqn] = [rEqn(v.f[0], '1つめの直線'), rEqn(v.f[1], '2つめの直線')],
      [l, m] = e.map((q) => q.ln),
      t: SqP = { k: 'sq', e, what: rOpt(v, 0, ['sq', 'yoko', 'tate']) };
    if (l.h) throw new UserError(m.h ? '2つの直線が、どちらもたての線です。ななめの直線を1つ入れてください' : '1つめの直線は、ななめの直線にしてください。たての線（x＝○）は、2つめの直線に入れてください');
    if (!l.a.n || (!m.h && !m.a.n)) throw new UserError('x 軸に平行な直線があります。x 軸と交わる直線にしてください');
    noTwin(l, m);
    if (isPar(l, m)) throw new UserError('2つの直線が平行です。x 軸といっしょに三角形をつくる、傾きのちがう直線にしてください');
    const s = sqSolve(t);
    if (!s.A[1].n) throw new UserError('2つの直線が、x 軸の上で交わっています。x 軸との間に三角形ができる直線にしてください');
    near([s.A, s.B, s.C, s.P], '図の点');
    return t;
  },
  text: (t) => `直線 ${t.e.map((e) => tLn(e.ln)).join('、')} とx軸の間の${t.what === 'sq' ? '正方形' : '長方形'}`,
  ask: (t) => ({
    text: `${inTri(t) ? '直線①、②と $x$ 軸で囲まれた三角形の中に、四角形 $PQRS$ がある。' : '四角形 $PQRS$ が、直線①、②の交点と $x$ 軸の間の高さにある。'}$P$ は①、$S$ は${qeq(t.e[1].ln.h ?? Q1, Q0) ? '②（$y$ 軸）' : '②'}、$Q$ と $R$ は $x$ 軸の上の点で、$PQ$ は $y$ 軸に平行、$PS$ は $x$ 軸に平行である。$PQRS$ が${t.what === 'sq' ? '正方形' : t.what === 'yoko' ? '、$PS=2PQ$ の長方形' : '、$PQ=2PS$ の長方形'}になるとき、$P$ の座標を求めよう。`,
    lines: t.e.map((e, i) => ctr(eqMx(e), { tag: i ? '②' : '①' })),
  }),
  start: (t) => `${t.what === 'sq' ? '正方形' : '長方形'}になるときの、点 P の座標を求める`,
  fig0: (t) => {
    const s = sqSolve(t),
      cx = sqCx(t);
    return cx.fig('直線①、②と x 軸の間にある四角形 PQRS', sqParts(cx.bd, rectAt(s, t.e[0].ln, guess(s))));
  },
  solve(t): KitSolution {
    const b = steps(),
      s = sqSolve(t),
      cx = sqCx(t),
      { bd } = cx,
      [l, m] = t.e.map((e) => e.ln),
      g = guess(s),
      R0 = rectAt(s, l, g);
    const now = (o: Parameters<typeof sqParts>[2]): Part[] => sqParts(bd, R0, o);
    b.start(this.ask(t).lines!, { label: '図を見る', goal: this.start(t), desc: '$P$ が①の上を動くと、四角形 $PQRS$ の形も変わる。図は、途中の1つの場面', fig: this.fig0(t) });
    toY(b, t.e[0], '①', 'l1', 'd', cx);
    toY(b, t.e[1], '②', 'l2', 'e', cx);
    const pT = `P${pair('t', tMx({ a: l.a, b: l.b }))}`;
    b.add(ctr(pT), {
      label: 'P の座標を文字でおく',
      goal: '分からない点 P の場所を、文字 t で表す',
      desc: `$P$ の $x$ 座標を $t$ とおく。$P$ は①の上にあるので、$y$ 座標は $${tMx({ a: l.a, b: l.b })}$`,
      fig: cx.fig('点 P の x 座標を t とおく', now({ coord: pT }), [bd.seg('gx', R0[0], R0[1], { pen: 'c', dash: true, w: 1.6 })]),
      why: whyT(l, niceXs(l, s)),
      fresh: true,
      quiz: ask('P の x 座標を t とおくと、y 座標は？', `$${tMx({ a: l.a, b: l.b })}$`, [
        ['$t$', '$x$ 座標と $y$ 座標が、いつも同じとはかぎらないよ。①の式を使おう'],
        !m.h && [`$${tMx({ a: m.a, b: m.b })}$`, '$P$ は、①と②のどちらの上にあるかな'],
        [`$${tMx({ a: l.a, b: qneg(l.b) })}$`, '①の式の $x$ を、そのまま $t$ に変えよう'],
        [`$${tMx({ a: qneg(l.a), b: l.b })}$`, '①の式の $x$ を、そのまま $t$ に変えよう'],
      ]),
    });
    b.add(eq('PQ', s.up ? `#c{${tMx(s.tate)}}` : `0-(${tMx({ a: l.a, b: l.b })})=#c{${tMx(s.tate)}}`), {
      label: 'たての長さを表す',
      goal: 'たての辺 PQ の長さを、t の式で表す',
      desc: s.up ? '$Q$ は $x$ 軸の上なので、$y$ 座標は $0$。たての長さは、$P$ の $y$ 座標と同じ' : '$P$ は $x$ 軸より下にある。たての長さは、上の $0$ から、下の $y$ 座標をひく',
      fig: cx.fig('たての長さ PQ', now({}), bd.bar('tt', R0[0], R0[1], tMx(s.tate), { pen: 'c', hot: true })),
      why: why('長さは、どう表すの？', '**たての長さ＝上の $y$ 座標−下の $y$ 座標**。文字が入っていても、同じように計算できる。', [{ lines: ctr(s.up ? `PQ=(${tMx({ a: l.a, b: l.b })})-0` : `PQ=0-(${tMx({ a: l.a, b: l.b })})`), note: s.up ? '上が $P$、下が $x$ 軸（$y=0$）' : '上が $x$ 軸（$y=0$）、下が $P$' }], s.up ? undefined : '$P$ の $y$ 座標は負の数。そのまま長さにすると、負の数になってしまう。'),
      fresh: true,
    });
    const sP = `S${pair(tMx(s.sx), tMx({ a: l.a, b: l.b }))}`;
    if (m.h) {
      b.add(ctr(sP), { label: 'S の座標を表す', goal: 'S の x 座標を求める', desc: `$S$ は②の上なので、$x$ 座標はいつも $${nMx(m.h)}$。$y$ 座標は $P$ と同じ`, fig: cx.fig('点 S', now({}), bd.dot('S', R0[3], { v: 'S', hot: true, pen: 'e' })), fresh: true });
    } else {
      b.group({
        label: 'S の x 座標を表す',
        goal: 'S の x 座標も、t の式で表す',
        desc: `$S$ の $y$ 座標は $P$ と同じ。②の式に入れると、$x=${tMx(s.sx)}$`,
        quiz: ask('S の y 座標は、どう表せる？', `$${tMx({ a: l.a, b: l.b })}$`, [
          [`$${tMx({ a: m.a, b: m.b })}$`, '$S$ の $x$ 座標は、$t$ ではないよ。$PS$ がよこの線であることを使おう'],
          ['$t$', '$t$ は、$P$ の $x$ 座標だよ'],
          [`$${tMx({ a: l.a, b: qadd(l.b, Q1) })}$`, '$P$ と $S$ の高さをくらべてみよう'],
        ]),
      });
      const fS = cx.fig('S は P と同じ高さにある', now({}), [bd.seg('yy', R0[0], R0[3], { pen: 'b', w: 3 })], bd.dot('S', R0[3], { v: 'S', hot: true, pen: 'e' }));
      b.step(ctr(`${tMx({ a: l.a, b: l.b })}=${abMx(m.a, m.b)}`), { label: '②の式に入れる', desc: '$PS$ は $x$ 軸に平行なので、$S$ と $P$ は $y$ 座標が同じ。②の $y$ に入れる', fig: fS, fresh: true, why: why('なぜ、y 座標が同じなの？', '$PS$ は $x$ 軸に平行。**よこの線の上では、高さ（$y$ 座標）が変わらない**。', [{ fig: fS, note: '$P$ と $S$ は、同じ高さ' }]) });
      if (!qeq(m.a, Q1)) b.step(ctr(`${coefMx(m.a, 'x')}=${tMx({ a: l.a, b: qsub(l.b, m.b) })}`), { label: '移項する', desc: '$x$ をふくむ項を左辺に、ほかを右辺に集める', fresh: true });
      b.step(ctr(`x=${tMx(s.sx)}`), { label: 'x について解く', desc: qeq(m.a, Q1) ? `数の項を移項する` : divBy(m.a), fresh: true });
    }
    const [big, sm] = s.right ? [tMx(s.sx), 't'] : ['t', tMx(s.sx)];
    b.group({
      label: 'よこの長さを表す',
      goal: 'よこの辺 PS の長さを、t の式で表す',
      desc: `右の $x$ 座標から、左の $x$ 座標をひく。$PS=${tMx(s.yoko)}$`,
      quiz: ask('PS の長さを表す式は、どれ？', `$${par0(big).replace(/^\((.*)\)$/, s.right ? '($1)' : '$1')}-${par0(sm)}$`, [
        [`$${sm}-${par0(big)}$`, `右にあるのは、$P$ と $S$ のどちらかな。大きいほうからひこう`],
        s.sx.a.n || s.sx.b.n ? [`$${par0(big)}+${par0(sm)}$`, '間の長さは、ひき算で求めるよ'] : null,
        [`$${tMx(s.sx)}$`, s.sx.a.n || s.sx.b.n ? 'それは $S$ の $x$ 座標。長さは、$P$ との差だよ' : '$y$ 軸からの距離を考えよう'],
      ]),
    });
    const fY = cx.fig('よこの長さ PS', now({}), bd.bar('yy', R0[0], R0[3], null, { pen: 'b', hot: true }));
    b.step(eq('PS', `${par0(big).replace(/^\((.*)\)$/, s.right ? '($1)' : '$1')}-${par0(sm)}`), { label: '右から左をひく', desc: s.right ? '$S$ のほうが右にある。$S$ の $x$ 座標から、$P$ の $x$ 座標をひく' : '$P$ のほうが右にある。$P$ の $x$ 座標から、$S$ の $x$ 座標をひく', fig: fY, fresh: true });
    if (!(s.sx.a.n === 0 && s.sx.b.n === 0)) b.step(eq('PS', `#b{${tMx(s.yoko)}}`), { label: 'まとめる', desc: '同じ種類の項をまとめる', fig: cx.fig('よこの長さ PS', now({}), bd.bar('yy', R0[0], R0[3], tMx(s.yoko), { pen: 'b' })) });
    else {
      /* P が y 軸より左にあるとき、t は負の数。長さは −t になる */
      const w = tMx(s.yoko);
      b.step(eq('PS', `#b{${w}}`), { label: 'まとめる', desc: w === 't' ? '$y$ 軸からの距離なので、$t$ がそのまま、よこの長さ' : '$P$ は $y$ 軸より左なので、$t$ は負の数。長さは正の数だから、符号を変えた $-t$', fig: cx.fig('よこの長さ PS', now({}), bd.bar('yy', R0[0], R0[3], w, { pen: 'b' })) });
    }
    const [T, Y] = [tMx(s.tate), tMx(s.yoko)];
    const [L, R] = t.what === 'sq' ? [T, Y] : t.what === 'yoko' ? [Y, `2${par0(T).startsWith('(') ? par0(T) : `(${T})`}`] : [T, `2(${Y})`];
    const plainT = (x: string): string => x.replace(/^2\((-?\d*t)\)$/, (_, u: string) => (u === 't' ? '2t' : `2×(${u})`)).replace(/^2×\((\d+)t\)$/, (_, n: string) => `${2 * Number(n)}t`);
    const E = new LinEq(L, plainT(R), { v: 't' });
    const both = now({ bars: true, vt: LONG(s.tate) ? undefined : T, vy: LONG(s.yoko) ? undefined : Y });
    b.add(E.line(), {
      label: '長さの式をつくる',
      goal: `${SQN[t.what]}になる条件を、式で表す`,
      desc: t.what === 'sq' ? '正方形は、たてとよこの長さが等しい。$PQ=PS$' : t.what === 'yoko' ? 'よこがたての2倍。$PS=2×PQ$' : 'たてがよこの2倍。$PQ=2×PS$',
      fig: cx.fig('たてとよこの長さをくらべる', both),
      why: whySq(t, s),
      fresh: true,
      quiz: ask(`${t.what === 'sq' ? '正方形になる' : t.what === 'yoko' ? 'よこがたての2倍になる' : 'たてがよこの2倍になる'}条件は、どれ？`, `$${L}=${plainT(R)}$`, [
        t.what === 'yoko' && [`$2(${Y})=${T}$`, '2倍するのは、短いほうの辺だよ'],
        t.what === 'tate' && [`$2(${T})=${Y}$`, '2倍するのは、短いほうの辺だよ'],
        [`$${T}=${tMx(s.sx)}$`, s.sx.a.n || s.sx.b.n ? '右辺は $S$ の $x$ 座標。よこの長さになっているかな' : 'よこの長さが $0$ になってしまうよ'],
        [`$${T}+${par0(Y)}=0$`, '長さをたして $0$ になることはないよ'],
        t.what !== 'sq' && [`$${T}=${Y}$`, 'それだと、正方形になるよ'],
        [`$${T}=t$`, s.yoko.a.n === 1 && !s.yoko.b.n ? '' : 'よこの長さは、$t$ だけでは表せないよ'],
      ]),
    });
    E.solve(b, { fold: true, goal: 't の値を求める' });
    const Rf = rectAt(s, l, s.t),
      n = (q: Rat): string => nMx(q);
    const lt2 = [atT(s.tate, s.t), atT(s.yoko, s.t)];
    const end = cx.fig(`${t.what === 'sq' ? '正方形' : '長方形'}になったときの点 ${alt(nP('P', s.P))}`, sqParts(bd, Rf, { bars: true, vt: n(lt2[0]), vy: n(lt2[1]), coord: nP('P', s.P) }));
    b.add(ctr(`y=${tCalc({ a: l.a, b: l.b }, s.t)}"、"${nP('P', s.P)}`), {
      label: 'P の座標を答える',
      goal: 't の値から、P の座標を求める',
      desc: `$x$ 座標は $t=${n(s.t)}$。①の式に入れて、$y$ 座標は $${n(s.P[1])}$`,
      fig: end,
      tween: (u) => (u >= 0.999 ? end : cx.fig('点 P が①の上を動いて、条件に合う所で止まる', sqParts(bd, rectNum(s, l, qnum(g) + (qnum(s.t) - qnum(g)) * u) as unknown as Pt[], { bars: true }))),
      ms: 1500,
      fresh: true,
      quiz: askP('点 P の座標は、どれ？', s.P, [[[s.t, Q0], 'それは $Q$ の座標。$P$ は①の上にあるよ'], [Rf[3], 'それは $S$ の座標だよ']]),
    });
    return b.done({
      answer: `$${nP('P', s.P)}$`,
      check: `$t=${n(s.t)}$ のとき、たては $${n(lt2[0])}$、よこは $${n(lt2[1])}$。${t.what === 'sq' ? '同じ長さなので、たしかに正方形！' : t.what === 'yoko' ? 'よこがたての2倍になっている！' : 'たてがよこの2倍になっている！'}`,
      doneGoal: '条件に合う点 P が求められた！',
    });
  },
};
/** 動いている途中の長方形（ふつうの数で計算する） */
function rectNum(s: SqS, l: Ln, v: number): P2[] {
  const y = qnum(l.a) * v + qnum(l.b),
    r = qnum(s.sx.a) * v + qnum(s.sx.b);
  return [[v, y], [v, 0], [r, 0], [r, y]];
}
/** 「文字でおくわけ」で例に使う、辺の上の x 座標（できれば整数で、答えではない所） */
const niceXs = (l: Ln, s: SqS): Rat[] => {
  const [u, v] = [qnum(s.B[0]), qnum(s.A[0])],
    lo = Math.min(u, v),
    out: Rat[] = [];
  for (let x = Math.ceil(lo); x <= Math.max(u, v); x++) if (!qeq(Q(x), s.t) && yAt(l, Q(x)).n) out.push(Q(x));
  return out.length > 3 ? [out[0], out[out.length >> 1], out[out.length - 1]] : out.length > 1 ? out : [s.A[0], midQ(s.A, s.B)[0]];
};

/* ---- vs ---- */

interface VsP {
  k: 'vs';
  e: [Eqn, Eqn];
  L: Rat;
  at: 'r' | 'l';
}
function vsSolve(t: VsP): { X: Pt; top: 0 | 1; len: Tt; t: Rat; P: Pt; Q: Pt } {
  const [l, m] = t.e.map((e) => e.ln),
    X = cross(l, m)!;
  /* 交点の右では、傾きの大きいほうが上 */
  const top = lt(m.a, l.a) === (t.at === 'r') ? 0 : 1;
  const f: Tt[] = [l, m].map((k) => ({ a: k.a, b: k.b })),
    len = tsub(f[top], f[1 - top]),
    v = qdiv(qsub(t.L, len.b), len.a);
  return { X, top, len, t: v, P: [v, yAt(l, v)], Q: [v, yAt(m, v)] };
}
const vsCx = (t: VsP): Cx => {
  const s = vsSolve(t),
    bd = new Board([s.X, s.P, s.Q, O]);
  return new Cx(bd).put('ls', t.e.flatMap((e, i) => bd.line(`l${i + 1}`, e.ln, { pen: i ? 'e' : 'd', name: i ? '②' : '①' })));
};
const vsGuess = (t: VsP): Rat => {
  const s = vsSolve(t);
  return qadd(s.X[0], qmul(Q(3, 5), qsub(s.t, s.X[0])));
};
export const vsMod: Mod<VsP> = {
  kind: {
    k: 'vs',
    name: 'たての線分の長さ',
    group: '点の位置を求める',
    sub: '2直線の間の長さが決まった点',
    form: '直線 {0} の上に点P、\n直線 {1} の上に点Qをとる\nPQが y軸に平行で、長さが {2} の\nときの点P\n2直線の交点の {a} の点',
    f: [
      { name: '点 P のある直線', ...EQF },
      { name: '点 Q のある直線', ...EQF },
      { name: 'PQ の長さ', keys: NUM.keys, ops: '.', size: 's' },
    ],
    o: [
      {
        name: '交点のどちらがわか',
        items: [
          { v: 'r', t: '右側' },
          { v: 'l', t: '左側' },
        ],
      },
    ],
    ex: [vals('vs', ['y=2x+1', 'y=-x+4', 6], ['r']), vals('vs', ['y=-x+5', 'y=[1/2]x-1', 9], ['l']), vals('vs', ['y=x+3', 'y=0', 5], ['r'])],
    note: '点 $Q$ が $x$ 軸の上のときは、2つめの直線を $y=0$ と入れる',
  },
  read(v: Vals): VsP {
    const e: [Eqn, Eqn] = [rEqn(v.f[0], '1つめの直線'), rEqn(v.f[1], '2つめの直線')],
      L = rNum(v.f[2], 'PQ の長さ', { pos: true, max: 60 });
    if (e.some((q) => q.ln.h)) throw new UserError('y 軸に平行な直線があります。PQ がその直線に重なってしまうので、ななめの直線にしてください');
    noTwin(e[0].ln, e[1].ln);
    if (isPar(e[0].ln, e[1].ln)) throw new UserError('2つの直線が平行なので、PQ の長さはどこでも同じです。傾きがちがう直線にしてください');
    if (L.d > 12) throw new UserError('PQ の長さの分母が大きすぎます。12 までの分母にしてください');
    const t: VsP = { k: 'vs', e, L, at: rOpt(v, 0, ['r', 'l']) },
      s = vsSolve(t);
    near([s.X, s.P, s.Q], '図の点');
    return t;
  },
  text: (t) => `直線 ${t.e.map((e) => tLn(e.ln)).join('、')} でPQ=${tPt([t.L, Q0]).slice(1).split(',')[0]}の点P`,
  ask: (t) => ({
    text: `直線①の上に点 $P$、${t.e[1].ln.a.n || t.e[1].ln.b.n ? '直線②' : '②（$x$ 軸）'}の上に点 $Q$ がある。$PQ$ は $y$ 軸に平行で、2つの直線の交点より${t.at === 'r' ? '右' : '左'}にある。$PQ=${nMx(t.L)}$ のとき、点 $P$ の座標を求めよう。`,
    lines: t.e.map((e, i) => ctr(eqMx(e), { tag: i ? '②' : '①' })),
  }),
  start: () => '線分の長さが決まった数になる点 P を求める',
  fig0: (t) => {
    const cx = vsCx(t),
      { bd } = cx,
      g = vsGuess(t),
      [p, q] = t.e.map((e): Pt => [g, yAt(e.ln, g)]);
    return cx.fig('2つの直線の間の、たての線分 PQ', [bd.seg('pq', p, q, { pen: 'c', w: 3.4 })], bd.dot('P', p, { v: 'P', pen: 'a' }), bd.dot('Q', q, { v: 'Q' }));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = vsCx(t),
      { bd } = cx,
      s = vsSolve(t),
      [l, m] = t.e.map((e) => e.ln),
      g = vsGuess(t),
      at = (v: Rat): [Pt, Pt] => [[v, yAt(l, v)], [v, yAt(m, v)]],
      [p0, q0] = at(g),
      f = [l, m].map((k): Tt => ({ a: k.a, b: k.b })),
      nm = ['P', 'Q'];
    const dots = (p: Pt, q: Pt, vp = 'P', vq = 'Q'): Part[] => [...bd.dot('P', p, { v: vp, pen: 'a' }), ...bd.dot('Q', q, { v: vq })];
    b.start(this.ask(t).lines!, { label: '図を見る', goal: this.start(t), desc: '$P$ と $Q$ は、$x$ 座標が同じ。左右に動くと、$PQ$ の長さが変わる', fig: this.fig0(t) });
    toY(b, t.e[0], '①', 'l1', 'd', cx);
    toY(b, t.e[1], '②', 'l2', 'e', cx);
    const [cp, cq] = [`P${pair('t', tMx(f[0]))}`, `Q${pair('t', tMx(f[1]))}`];
    b.add([ctr(cp), ctr(cq)], {
      label: 'P と Q を文字でおく',
      goal: '分からない点の場所を、文字 t で表す',
      desc: `$x$ 座標はどちらも $t$。$y$ 座標は、$P$ は①、$Q$ は②の式に $t$ を入れたもの`,
      fig: cx.fig('P と Q の x 座標を t とおく', [bd.seg('pq', p0, q0, { pen: 'c', w: 3 })], dots(p0, q0, cp, cq)),
      why: whyT(l, [Q(0), Q(1), Q(2)].map((q) => qadd(q, Q(Math.round(qnum(s.X[0])))))),
      fresh: true,
      quiz: ask('Q の y 座標は、t を使うと？', `$${tMx(f[1])}$`, [[`$${tMx(f[0])}$`, '$Q$ は、①と②のどちらの上にあるかな'], ['$t$', '$t$ は $x$ 座標。$y$ 座標は、直線の式で求めるよ'], [`$${tMx({ a: qneg(f[1].a), b: f[1].b })}$`, '②の式の $x$ を、そのまま $t$ に変えよう'], [`$${tMx({ a: f[1].a, b: qadd(f[1].b, Q1) })}$`, '②の式の $x$ を、そのまま $t$ に変えよう']]),
    });
    const [U, D] = [f[s.top], f[1 - s.top]],
      sub = `${par0(tMx(U)).replace(/^\(([^-].*)\)$/, '($1)')}-${par0(tMx(D))}`;
    b.group({
      label: 'PQ の長さを表す',
      goal: 'たての長さ PQ を、t の式で表す',
      desc: `交点の${t.at === 'r' ? '右' : '左'}では、$${nm[s.top]}$ のほうが上。上の $y$ 座標から、下の $y$ 座標をひく`,
      quiz: ask('PQ の長さを表す式は、どれ？', `$${sub}$`, [
        [`$${par0(tMx(D))}-${par0(tMx(U))}$`, '上にあるのは、どちらの点かな。上から下をひこう'],
        [`$${par0(tMx(U))}+${par0(tMx(D))}$`, '間の長さは、ひき算で求めるよ'],
        D.a.n !== 0 && D.b.n !== 0 && [`$${tMx(U)}-${tMx(D).replace(/^-/, '')}$`, 'ひく式は、かっこでつつもう。どの項の符号も変わるよ'],
        ['$t$', '$t$ は、$P$ と $Q$ の $x$ 座標だよ。たての長さは、どの座標のひき算かな'],
        ['$2t$', 'たての長さは、上と下の $y$ 座標をひいて求めよう'],
      ]),
    });
    b.step(eq('PQ', sub), {
      label: '上から下をひく',
      desc: `上が $${nm[s.top]}$、下が $${nm[1 - s.top]}$。${par0(tMx(D)).startsWith('(') ? 'ひく式には、かっこをつける' : 'ひくのは、下の点の $y$ 座標'}`,
      fig: cx.fig('たての線分 PQ', bd.bar('pq', p0, q0, null, { pen: 'c', hot: true }), dots(p0, q0)),
      why: why('なぜ、上から下をひくの？', '**たての長さ＝上の $y$ 座標−下の $y$ 座標**。上の点のほうが $y$ 座標が大きいので、かならず正の数になる。', [
        { fig: cx.fig('上の点と下の点の y 座標', [bd.seg('gu', p0, [Q0, p0[1]], { pen: 'g', dash: true, w: 1.6 }), bd.seg('gd', q0, [Q0, q0[1]], { pen: 'g', dash: true, w: 1.6 }), bd.seg('pq', p0, q0, { pen: 'c', w: 4 })], dots(p0, q0)), note: `図では、$${nm[s.top]}$ が上、$${nm[1 - s.top]}$ が下にある` },
      ], '下から上をひくと、負の数になる。どちらが上かを、図で確かめてからひこう。'),
      fresh: true,
    });
    b.step(eq('PQ', `#c{${tMx(s.len)}}`), { label: 'まとめる', desc: '$t$ の項どうし、数の項どうしをまとめる', fig: cx.fig('PQ の長さ', bd.bar('pq', p0, q0, tMx(s.len), { pen: 'c' }), dots(p0, q0)) });
    const E = new LinEq(tMx(s.len), nMx(t.L), { v: 't' });
    b.add(E.line(), {
      label: '長さの式をつくる',
      goal: `PQ＝${alt(nMx(t.L))} になる条件を、式で表す`,
      desc: `$PQ$ の長さ $${tMx(s.len)}$ が、$${nMx(t.L)}$ に等しい`,
      fig: cx.fig(`PQ の長さが ${alt(nMx(t.L))} になる所をさがす`, bd.bar('pq', p0, q0, tMx(s.len), { pen: 'c', hot: true }), dots(p0, q0)),
      fresh: true,
      quiz: ask('t を求める方程式は、どれ？', `$${tMx(s.len)}=${nMx(t.L)}$`, [[`$${tMx(U)}=${nMx(t.L)}$`, `それだと、$${nm[s.top]}$ の $y$ 座標が $${nMx(t.L)}$ という意味になるよ`], [`$${tMx(s.len)}=0$`, '長さが $0$ になるのは、2つの直線の交点だよ'], [`$${tMx({ a: qneg(s.len.a), b: qneg(s.len.b) })}=${nMx(t.L)}$`, '下から上をひいていないかな']]),
    });
    /* PQ＝t のときは、もう t＝○ の形になっている */
    if (!qeq(s.len.a, Q1) || s.len.b.n) E.solve(b, { fold: true, goal: 't の値を求める' });
    const bar = (k: Rat, v: string | null): Part[] => bd.bar('pq', ...at(k), v, { pen: 'c' });
    const end = cx.fig(`PQ の長さが ${alt(nMx(t.L))} になった点 ${alt(nP('P', s.P))}`, bar(s.t, nMx(t.L)), dots(s.P, s.Q, nP('P', s.P)));
    b.add(ctr(`y=${tCalc(f[0], s.t)}"、"${nP('P', s.P)}`), {
      label: 'P の座標を答える',
      goal: 't の値から、P の座標を求める',
      desc: `$t=${nMx(s.t)}$ を①の式に入れて、$y$ 座標を求める`,
      fig: end,
      fresh: true,
      quiz: askP('点 P の座標は、どれ？', s.P, [[s.Q, 'それは $Q$ の座標。$P$ は①の上の点だよ']]),
    });
    return b.done({ answer: `$${nP('P', s.P)}$`, check: `$t=${nMx(s.t)}$ のとき、$P$ の $y$ 座標は $${nMx(s.P[1])}$、$Q$ の $y$ 座標は $${nMx(s.Q[1])}$。長さは $${s.top === 0 ? minus(s.P[1], s.Q[1]) : minus(s.Q[1], s.P[1])}=${nMx(t.L)}$ で合っている！`, doneGoal: '長さの条件に合う点が求められた！' });
  },
};

/* ---- par ---- */

interface ParP {
  k: 'par';
  ps: Pt[];
  what: 'abcd' | 'all';
}
const N3 = 'ABC';
const line3 = (ps: readonly Pt[]): string => ps.map((p, i) => nP(N3[i], p)).join('"、"');
/** 4つ目の頂点の3通り。[四角形の名前, 出発の点, 動きのもと（から・まで）, 対角線になる辺] */
const PARS = [
  { q: 'ABCD', s: 0, f: 1, t: 2, dg: 'AC' },
  { q: 'ADBC', s: 0, f: 2, t: 1, dg: 'AB' },
  { q: 'ABDC', s: 1, f: 0, t: 2, dg: 'BC' },
] as const;
const dOf = (ps: readonly Pt[], k: number): Pt => padd(ps[PARS[k].s], psb(ps[PARS[k].t], ps[PARS[k].f]));
const quadOf = (ps: readonly Pt[], k: number): Pt[] => [...PARS[k].q].map((n) => (n === 'D' ? dOf(ps, k) : ps[N3.indexOf(n)]));
const parCx = (t: ParP, all: boolean): Cx => {
  const ds = t.what === 'all' ? [0, 1, 2].map((k) => dOf(t.ps, k)) : [dOf(t.ps, 0)],
    bd = new Board(all ? [...t.ps, ...ds] : t.ps);
  return new Cx(bd).put('pts', t.ps.flatMap((p, i) => bd.dot(N3[i], p)));
};
function whyShift(ps: readonly Pt[], k: number): Why {
  const { s, f, t, q } = PARS[k],
    D = dOf(ps, k),
    bd = new Board([...ps, D], { h: 200 });
  const st = (id: string, a: Pt, c: Pt): Part[] => {
    const m: Pt = [c[0], a[1]];
    return [qeq(a[0], c[0]) ? null : bd.seg(`${id}x`, a, m, { pen: 'b', w: 3, ends: '>' }), qeq(a[1], c[1]) ? null : bd.seg(`${id}y`, m, c, { pen: 'c', w: 3, ends: '>' })];
  };
  const names = [...ps.flatMap((p, i) => bd.dot(N3[i], p, { v: N3[i] })), ...bd.dot('D', D, { v: 'D', pen: 'a' })];
  return why('なぜ、同じだけ動かせばいいの？', '平行四辺形は、向かい合う辺が**平行で、長さも等しい**。だから、よことたての動き方も、まったく同じになる。', [
    { play: [bd.scene([bd.fill('q', quadOf(ps, k), { fill: 0.12, line: true }), ...st('u', ps[f], ps[t]), ...names], `${N3[f]} から ${N3[t]} への動き`), bd.scene([bd.fill('q', quadOf(ps, k), { fill: 0.12, line: true }), ...st('u', ps[f], ps[t]), ...st('v', ps[s], D), ...names], `${N3[s]} から D への動きも同じ`)], ms: 1200, note: `四角形 $${q}$ の、向かい合う2つの辺。階段の形が、ぴったり同じ` },
  ]);
}
export const parMod: Mod<ParP> = {
  kind: {
    k: 'par',
    name: '平行四辺形の頂点',
    group: '点の位置を求める',
    sub: '3点から4つ目の頂点を求める',
    form: 'A（{0}，{1}）\nB（{2}，{3}）\nC（{4}，{5}）と点Dで\n平行四辺形をつくる\n求める点D：{a}',
    f: [...ptF('A'), ...ptF('B'), ...ptF('C')],
    o: [
      {
        name: '頂点の順',
        items: [
          { v: 'abcd', t: '平行四辺形ABCD になる D' },
          { v: 'all', t: '頂点の順を決めず、全部' },
        ],
      },
    ],
    ex: [vals('par', [1, 5, -1, 1, 4, 2], ['abcd']), vals('par', [0, 4, -2, 0, 3, 0], ['abcd']), vals('par', [1, 4, 0, 1, 4, 2], ['all'])],
  },
  read(v: Vals): ParP {
    const ps = rPts(v, N3);
    if (!twice(ps[0], ps[1], ps[2]).n) throw new UserError('3点が一直線にならんでいるので、平行四辺形ができません。1つの点を動かしてください');
    return { k: 'par', ps, what: rOpt(v, 0, ['abcd', 'all']) };
  },
  text: (t) => `${t.ps.map(tPt).join('')}と平行四辺形をつくる点D`,
  ask: (t) => ({ text: t.what === 'abcd' ? `3点 $${line3(t.ps)}$ がある。四角形 $ABCD$ が平行四辺形になるような、点 $D$ の座標を求めよう。` : `3点 $${line3(t.ps)}$ がある。4点 $A$、$B$、$C$、$D$ を頂点とする四角形が平行四辺形になるような点 $D$ の座標を、全部求めよう。` }),
  start: () => '平行四辺形の、4つ目の頂点を求める',
  fig0: (t) => parCx(t, false).fig('3点 A、B、C'),
  solve(t): KitSolution {
    const b = steps(),
      cx = parCx(t, true),
      { bd } = cx,
      { ps } = t,
      ks = t.what === 'all' ? [0, 1, 2] : [0];
    b.start(ctr(line3(ps)), { label: '点を図にする', goal: '平行四辺形の、4つ目の頂点を求める', desc: t.what === 'abcd' ? '頂点は $A→B→C→D$ の順にならぶ。どの辺とどの辺が向かい合うかを、まず見よう' : '頂点の順が決まっていない。どの2点が向かい合うかで、場合を分ける', fig: cx.fig('3点 A、B、C') });
    if (t.what === 'all')
      b.add([ctr('"対角線は AC・AB・BC の"'), ctr('"どれか1つ"')], {
        label: '場合を分ける',
        goal: 'D の場所が、何通りあるかを考える',
        desc: '$A$、$B$、$C$ の3点のうち、2点が対角線の両はしになる。えらび方は3通りなので、$D$ も3つ',
        fig: cx.fig('3点を結んだ三角形', [bd.fill('t', ps, { fill: 0.12, line: true })]),
        why: why('なぜ、3通りあるの？', '平行四辺形は、同じ三角形を2つくっつけた形。**どの辺でくっつけるか**で、できる形がちがう。辺は3本なので、3通り。', [{ play: ks.map((k) => bd.scene([bd.fill('t', ps, { fill: 0.24, line: true }), bd.fill('q', quadOf(ps, k), { pen: 'd', fill: 0.14, line: true }), ...ps.flatMap((p, i) => bd.dot(N3[i], p, { v: N3[i] }))], `対角線が ${PARS[k].dg} の平行四辺形`)), ms: 1300, note: 'くっつけた辺が、平行四辺形の対角線になる' }]),
        fresh: true,
        quiz: askW('点 D は、いくつある？', '3つ', [['1つ', '頂点の順が決まっていないよ。向かい合う点の組を、全部考えよう'], ['2つ', '対角線になる辺は、$AB$、$BC$、$AC$ のどれでもいいね'], ['4つ', '同じ場所を、2回数えていないかな。対角線になる辺で考えよう']]),
      });
    const found: Pt[] = [];
    ks.forEach((k, idx) => {
      const { s, f, t: to, q, dg } = PARS[k],
        d = psb(ps[to], ps[f]),
        D = dOf(ps, k),
        [nS, nF, nT] = [N3[s], N3[f], N3[to]];
      const m1: Pt = [ps[to][0], ps[f][1]],
        m2: Pt = [D[0], ps[s][1]];
      const mv = (id: string, a: Pt, m: Pt, c: Pt, v: boolean): Part[] => [...(d[0].n ? bd.bar(`${id}x`, a, m, v ? sMx(d[0]) : null, { pen: 'b', w: 3 }) : []), ...(d[1].n ? bd.bar(`${id}y`, m, c, v ? sMx(d[1]) : null, { pen: 'c', w: 3 }) : [])];
      const base = [bd.seg('e1', ps[f], ps[to], { pen: 'd', w: 3, ends: '>' })];
      const nD = t.what === 'all' ? `D${idx + 1}` : 'D';
      const others = [0, 1, 2].filter((j) => j !== k);
      const quiz = askP(`${t.what === 'all' ? `四角形 ${q} の` : '点'} D の座標は、どれ？`, D, [
        ...others.map((j) => [dOf(ps, j), `それだと、四角形 $${PARS[j].q}$ の順になるよ。頂点の順を、図で確かめよう`] as const),
        [psb(ps[s], d), `$${nF}$ から $${nT}$ と、同じ向きに動かせているかな`],
      ]);
      const label = t.what === 'all' ? `対角線が ${dg} のとき` : 'D の座標を求める';
      if (t.what === 'abcd') {
        b.add(ctr(`${nF}"→"${nT}" : "${moveMx(d)}`), {
          label: `${nF} から ${nT} への動きを見る`,
          goal: '向かい合う辺の、よことたての動きを調べる',
          desc: `$${nF}$ から $${nT}$ まで、${rightLeft(d)}`,
          fig: cx.fig(`${nF} から ${nT} への動き`, base, mv('u', ps[f], m1, ps[to], true)),
          why: whyShift(ps, k),
          fresh: true,
          quiz: askW('$BC$ と向かい合う辺は、どれ？', '$AD$', [['$AB$', '$AB$ は、$BC$ のとなりの辺だよ'], ['$CD$', '$CD$ は、$BC$ のとなりの辺だよ']]),
        });
        cx.put('e1', base);
      }
      b.group({ label, goal: t.what === 'all' ? `四角形 ${q} が平行四辺形になる D を求める` : `A から同じだけ動かして、D を求める`, desc: `$${nS}$ から、$${nF}→${nT}$ と同じだけ動いた点が $D$。$D${pMxy(D)}$`, quiz });
      const fD = cx.fig(`${nS} から同じだけ動く`, base, mv('u', ps[f], m1, ps[to], false), mv('v', ps[s], m2, D, true));
      if (t.what === 'all') b.step(ctr(`${nF}"→"${nT}" : "${moveMx(d)}`), { label: `${nF} から ${nT} への動き`, desc: `四角形 $${q}$ では、$${side(nF, nT)}$ と $${side(nS, 'D')}$ が向かい合う辺。$${nF}$ から $${nT}$ まで、${rightLeft(d)}`, fig: cx.fig(`${nF} から ${nT} への動き`, base, mv('u', ps[f], m1, ps[to], true)), fresh: true, ...(idx === 0 ? { why: whyShift(ps, k) } : {}) });
      b.step([eq('x', `${nMx(ps[s][0])}+#b{${pMx(d[0])}}=${nMx(D[0])}`), eq('y', `${nMx(ps[s][1])}+#c{${pMx(d[1])}}=${nMx(D[1])}`)], { label: '同じだけ動かす', desc: `$${nP(nS, ps[s])}$ から、同じだけ動かす`, fig: fD, fresh: true });
      const shape = bd.fill(`q${k}`, quadOf(ps, k), { pen: idx === 1 ? 'd' : idx === 2 ? 'c' : 'a', fill: 0.16, line: true, w: 1.8 });
      cx.put(`q${k}`, shape).put(`dD${k}`, bd.dot(nD, D, { v: `D${pMxy(D)}`, pen: 'a' }));
      b.step(ctr(`D${pMxy(D)}`), { label: '座標で答える', desc: `四角形 $${q}$ が、平行四辺形になる`, fig: cx.fig(`平行四辺形 ${q}`), fresh: true });
      found.push(D);
    });
    const M = [midQ(ps[0], ps[2]), midQ(ps[1], found[0])];
    return b.done({
      answer: `$D${found.map((p) => pMxy(p)).join('$、$')}$`,
      check: `平行四辺形の対角線は、それぞれのまん中で交わる。四角形 $ABCD$ では、$AC$ の中点は $${pMxy(M[0])}$、$BD$ の中点も $${pMxy(M[1])}$。${same(M[0], M[1]) ? '同じ点になった！' : ''}`,
      doneGoal: '平行四辺形の頂点が求められた！',
    });
  },
};
/** よこ・たての動き（+6，−2）。動かないときは 0 */
const moveMx = (d: Pt): string => pair(`#b{${d[0].n ? sMx(d[0]) : '0'}}`, `#c{${d[1].n ? sMx(d[1]) : '0'}}`);
const rightLeft = (d: Pt): string => `${d[0].n ? `${d[0].n < 0 ? '左' : '右'}へ $#b{${nMx(qabs(d[0]))}}$` : '左右には動かず'}、${d[1].n ? `${d[1].n < 0 ? '下' : '上'}へ $#c{${nMx(qabs(d[1]))}}$` : '上下には動かない'}`;

/* ---- min ---- */

interface MinP {
  k: 'min';
  A: Pt;
  B: Pt;
  ax: 'x' | 'y';
}
const flip = (p: Pt, ax: 'x' | 'y'): Pt => (ax === 'x' ? [p[0], qneg(p[1])] : [qneg(p[0]), p[1]]);
function minSolve(t: MinP): { opp: boolean; A2: Pt; P: Pt } {
  const i = t.ax === 'x' ? 1 : 0,
    opp = t.A[i].n > 0 !== t.B[i].n > 0,
    A2 = opp ? t.A : flip(t.A, t.ax);
  return { opp, A2, P: cross(through(A2, t.B), t.ax === 'x' ? XAX : YAX)! };
}
const minCx = (t: MinP): Cx => {
  const s = minSolve(t),
    bd = new Board([t.A, t.B, s.A2, O]);
  return new Cx(bd).put('pts', [...bd.dot('A', t.A), ...bd.dot('B', t.B)]);
};
/** 軸の上の、答えではない点（はじめの図で、折れ線を見せるため） */
const minGuess = (t: MinP): Pt => {
  const s = minSolve(t),
    i = t.ax === 'x' ? 0 : 1,
    far = Math.abs(qnum(qsub(t.A[i], s.P[i]))) > Math.abs(qnum(qsub(t.B[i], s.P[i]))) ? t.A : t.B;
  const v = qeq(far[i], s.P[i]) ? qadd(s.P[i], Q(2)) : qadd(s.P[i], qmul(Q(3, 5), qsub(far[i], s.P[i])));
  return i === 0 ? [v, Q0] : [Q0, v];
};
export function foldParts(bd: Board, A: Pt | P2, B: Pt | P2, P: Pt | P2, o: { v?: string; hot?: boolean } = {}): Part[] {
  return [bd.seg('f1', A, P, { pen: 'd', w: 2.8, hot: o.hot }), bd.seg('f2', P, B, { pen: 'e', w: 2.8, hot: o.hot }), ...bd.dot('P', P as Pt, { v: o.v ?? 'P', pen: 'a' })];
}
function whyFold(t: MinP, s: ReturnType<typeof minSolve>): Why {
  const bd = new Board([t.A, t.B, s.A2, O], { h: 220 }),
    g = minGuess(t);
  const f = (P: Pt, two: boolean): Scene => bd.scene([...foldParts(bd, t.A, t.B, P), ...(two ? [bd.seg('f3', s.A2, P, { pen: 'd', w: 2.8, dash: true }), ...bd.dot('A′', s.A2, { v: 'A′', pen: 'd' })] : []), ...bd.dot('A', t.A, { v: 'A' }), ...bd.dot('B', t.B, { v: 'B' })], two ? 'A の対称な点 A′ から P までの長さは、AP と同じ' : '折れ線 A から P、P から B');
  return why('なぜ、折り返すの？', `$${t.ax}$ 軸を折り目にして $A$ を折り返すと、**$AP$ と $A′P$ は同じ長さ**。折れ線 $AP+PB$ を、$A′P+PB$ におきかえられる。`, [{ play: [f(g, false), f(g, true), f(s.P, true)], ms: 1400, note: '$A′$、$P$、$B$ が**一直線にならんだとき**、いちばん短い。曲がっていると、遠回りになる' }], '$A$ と $B$ をそのまま結んだ線は、軸と交わる所が $P$ とはかぎらない。まず折り返そう。');
}
export const minMod: Mod<MinP> = {
  kind: {
    k: 'min',
    name: 'いちばん短い道',
    group: '点の位置を求める',
    sub: '折れ線の長さが最短になる点',
    form: 'A（{0}，{1}）\nB（{2}，{3}）と、\n{a} の上の点Pで、\nAP＋PB がいちばん短くなる点P',
    f: [...ptF('A'), ...ptF('B')],
    o: [
      {
        name: '点 P のある軸',
        items: [
          { v: 'x', t: 'x軸' },
          { v: 'y', t: 'y軸' },
        ],
      },
    ],
    ex: [vals('min', [1, 2, 7, 4], ['x']), vals('min', [2, 7, 4, 1], ['y']), vals('min', [-3, 2, 5, 6], ['x']), vals('min', [1, 3, 5, -1], ['x'])],
  },
  read(v: Vals): MinP {
    const [A, B] = rPts(v, 'AB'),
      ax = rOpt(v, 0, ['x', 'y']),
      i = ax === 'x' ? 1 : 0;
    for (const [n, p] of [['A', A], ['B', B]] as const) if (!p[i].n) throw new UserError(`点 ${n} が、もう ${ax} 軸の上にあります。P を ${n} と同じ点にすれば、いちばん短くなります。軸の上にない点を入れてください`);
    const t: MinP = { k: 'min', A, B, ax };
    near([minSolve(t).P], '点 P');
    return t;
  },
  text: (t) => `A${tPt(t.A)}、B${tPt(t.B)}で、AP＋PBが最短の${t.ax}軸上の点P`,
  ask: (t) => ({ text: `2点 $${nP('A', t.A)}$、$${nP('B', t.B)}$ がある。$${t.ax}$ 軸の上に点 $P$ をとる。$AP+PB$ の長さがいちばん短くなるときの、点 $P$ の座標を求めよう。` }),
  start: () => 'AP＋PB がいちばん短くなる点 P を求める',
  fig0: (t) => {
    const cx = minCx(t);
    return cx.fig(`点 A から ${t.ax} 軸の上の点 P を通って、B へ行く折れ線`, foldParts(cx.bd, t.A, t.B, minGuess(t)));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = minCx(t),
      { bd } = cx,
      s = minSolve(t),
      g = minGuess(t),
      nA = s.opp ? 'A' : 'A′';
    b.start(ctr(`${nP('A', t.A)}"、"${nP('B', t.B)}`), { label: '点を図にする', goal: this.start(t), desc: `$A$ から $${t.ax}$ 軸の上の $P$ を通って、$B$ へ行く。$P$ の場所で、道のりが変わる`, fig: this.fig0(t) });
    /* 特別な場所の2点では、ふつうはまちがいの考えが、たまたま正しくなる。そのときは選択肢に出さない */
    const [al, ac] = t.ax === 'x' ? [0, 1] : [1, 0],
      level = qeq(qabs(t.A[ac]), qabs(t.B[ac])),
      stand = qeq(t.A[al], t.B[al]),
      atO = !s.P[al].n;
    if (!s.opp) {
      b.add(ctr(`${nP('A', t.A)}"→"${nP('A′', s.A2)}`), {
        label: 'A を折り返す',
        goal: '折れ線を、まっすぐな線におきかえる準備をする',
        desc: `$${t.ax}$ 軸について $A$ と対称な点を $A′$ とする。$${t.ax}$ 軸で折り返すと、$${t.ax === 'x' ? 'y' : 'x'}$ 座標の符号だけが変わる`,
        fig: cx.fig('A と対称な点 A′', foldParts(bd, t.A, t.B, g), [bd.seg('f3', s.A2, g, { pen: 'd', w: 2.4, dash: true }), bd.seg('rf', t.A, s.A2, { pen: 'g', dash: true, w: 1.6, tick: 0 })], bd.dot('A′', s.A2, { pen: 'd', hot: true })),
        why: whyFold(t, s),
        fresh: true,
        quiz: [
          ...askW('いちばん短い道を見つけるには、どうする？', `$${t.ax}$ 軸について、$A$ と対称な点をとる`, [['$A$ と $B$ を、そのまま線で結ぶ', `$A$ と $B$ は、$${t.ax}$ 軸の同じがわにあるよ。その線の上に、$${t.ax}$ 軸の点はあるかな`], !stand && [`$A$ から $${t.ax}$ 軸に、垂直な線をひく`, '$AP$ は短くなるけれど、$PB$ が長くなってしまうよ'], !level && ['$P$ を、$A$ と $B$ のまん中あたりにとる', '「あたり」では決まらないよ。まっすぐな線を使って考えよう'], !atO && ['原点を $P$ にする', '$A$ と $B$ の場所によって、$P$ の場所も変わるよ']]),
          ...askP('A と対称な点 A′ の座標は、どれ？', s.A2, [[flip(t.A, t.ax === 'x' ? 'y' : 'x'), `$${t.ax}$ 軸で折り返すと、変わるのはどちらの座標かな`], [[qneg(t.A[0]), qneg(t.A[1])], '両方の符号を変えると、原点について対称な点になるよ']]),
        ],
      });
      cx.put('dA2', bd.dot('A′', s.A2, { pen: 'd' }));
    }
    b.add(ctr(s.opp ? 'AP+PB≧AB' : 'AP+PB=A′P+PB≧A′B'), {
      label: 'まっすぐに結ぶ',
      goal: 'いちばん短くなるときの、P の場所を決める',
      desc: s.opp ? `$A$ と $B$ は、$${t.ax}$ 軸の反対側にある。だから、そのまままっすぐ結べば、途中で $${t.ax}$ 軸を通る` : `$A′$、$P$、$B$ が一直線にならぶとき、いちばん短い。直線 $A′B$ と $${t.ax}$ 軸の交点が $P$`,
      fig: cx.fig(`${nA} と B をまっすぐ結ぶ`, s.opp ? [] : [bd.seg('f3', s.A2, s.P, { pen: 'd', w: 2.8, dash: true })], foldParts(bd, t.A, t.B, s.P)),
      why: why('なぜ、まっすぐがいちばん短いの？', '2つの点を結ぶ線のうち、**いちばん短いのは、まっすぐな線分**。途中で曲がると、かならず遠回りになる。', [
        { play: [g, midQ(g, s.P), s.P].map((P) => bd.scene([bd.seg('st', s.A2, t.B, { pen: 'g', w: 1.6, dash: true }), bd.seg('u1', s.A2, P, { pen: 'd', w: 3 }), bd.seg('u2', P, t.B, { pen: 'e', w: 3 }), ...bd.dot(nA, s.A2, { v: nA, pen: 'd' }), ...bd.dot('B', t.B, { v: 'B' }), ...bd.dot('P', P, { v: 'P', pen: 'a' })], `${nA} から P、P から B の折れ線が、まっすぐに近づく`)), ms: 1200, note: `$P$ が、点線（$${nA}B$）に近づくほど、道が短くなる。一直線になったときが、いちばん短い` },
      ]),
      fresh: true,
      quiz: askW('AP＋PB がいちばん短くなるのは、いつ？', `$${nA}$、$P$、$B$ が一直線にならぶとき`, [!level && [`$AP=PB$ になるとき`, '長さが等しくても、曲がっていれば遠回りだよ'], !atO && [`$P$ が原点にあるとき`, '$A$ と $B$ の場所によって、$P$ の場所も変わるよ'], !stand && [`$AP$ が $${t.ax}$ 軸に垂直なとき`, '$PB$ の長さも、いっしょに考えよう'], ['$P$ がどこにあっても、長さは同じ', '$P$ を遠くに動かした図を、思いうかべてみよう']]),
    });
    cx.put('fold', [...(s.opp ? [] : [bd.seg('f3', s.A2, s.P, { pen: 'd', w: 2, dash: true, o: 0.6 })]), ...foldParts(bd, t.A, t.B, s.P)]);
    const l = lineHand(b, cx, { P: s.A2, Q: t.B, nP: nA, nQ: 'B', name: `直線 ${nA}B`, id: 'ln', pen: 'g', w: 1.8, more: s.opp ? [] : [[through(t.A, t.B), 'それは、折り返す前の $A$ を通る直線だよ']] });
    axisHand(b, cx, { l, tag: `直線 ${nA}B `.trim(), ax: t.ax, n: 'P', pen: 'a', goal: `直線 ${nA}B と ${t.ax} 軸の交点 P を求める` });
    const B2 = flip(t.B, t.ax),
      l2 = through(t.A, B2);
    return b.done({
      answer: `$${nP('P', s.P)}$`,
      check: s.opp ? `直線 $AB$ の式 $${lnMx(l)}$ に${t.ax === 'x' ? ` $x=${nMx(s.P[0])}$ を入れると、$y=0$` : ` $x=0$ を入れると、$y=${nMx(s.P[1])}$`}。$P$ はたしかに、$${t.ax}$ 軸の上にある！` : `$A$ のかわりに $B$ を折り返しても、$B′${pMxy(B2)}$ で、直線 $AB′$ は $${lnMx(l2)}$。${isOn(l2, s.P) ? `$${t.ax}$ 軸との交点は、同じ $${pMxy(s.P)}$ になる！` : ''}`,
      doneGoal: 'いちばん短くなる点 P が求められた！',
    });
  },
};
