/* onp … 点 (a, 7) が直線の上にあるときの、a の値。
 * pass（式のほうに a がある）と、考え方は同じ「点の座標を式に入れる」。分からない数が、点のほうにあるだけ。
 * 図は、分かっている座標の線（x＝3 や y＝7）を先にひいて、直線とぶつかる所をさがす。 */
import { Q0, Q1, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { El } from '../../figure/scene.ts';
import { LinEq, type Item } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { rExpr, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { toPoly } from '../../math/poly.ts';
import { Cvs, EQ, alt, eqMx, isOn, ln, pMxy, pair, plug, rEqn, vert, yAt, type Eqn, type Mod, type Pt } from './base.ts';
import { countSteps, solveFig } from './hands.ts';

/** a の一次式 k·a＋c */
type Lin1 = readonly [k: Rat, c: Rat];
interface Onp {
  k: 'onp';
  e: Eqn;
  X: Lin1;
  Y: Lin1;
  a: Rat;
  p: Pt;
}
const mxOf = ([k, c]: Lin1): string => (k.n ? `${coefMx(k, 'a')}${c.n ? sMx(c) : ''}` : nMx(c)),
  at = ([k, c]: Lin1, a: Rat): Rat => qadd(qmul(k, a), c);
/** 式に入れるときの書き方。2つの項があるときや、負の数のときは、かっこをつける */
const inner = (u: Lin1): string => (!u[0].n ? pMx(u[1]) : u[1].n || !qeq(u[0], Q1) ? `(${mxOf(u)})` : 'a');
/** 式の片方に、点の座標を入れた記法（かけ算は、まだしない） */
function plugIn(its: readonly Item[], X: Lin1, Y: Lin1, pens: boolean): string {
  return its
    .map((t, i) => {
      const u = 'x' in t.m ? X : 'y' in t.m ? Y : null;
      if (!u) return i ? sMx(t.c) : nMx(t.c);
      const neg = t.c.n < 0,
        c = neg ? qneg(t.c) : t.c,
        one = qeq(c, Q1),
        /* 「a＝…」「−1＝…」のように、先頭にそのまま置くときは、かっこが要らない */
        body = one && !neg && !i ? mxOf(u) : inner(u),
        v = pens ? `#${u === X ? 'b' : 'c'}{${body}}` : body;
      return `${neg ? '-' : i ? '+' : ''}${one ? '' : `${nMx(c)}×`}${v}`;
    })
    .join('');
}
/** 計算したあとの、a の一次式 */
function evalIn(its: readonly Item[], X: Lin1, Y: Lin1): string {
  const out: string[] = [];
  const put = (v: Rat, s: string): void => {
    if (v.n) out.push(s ? coefMx(v, s, !out.length) : out.length ? sMx(v) : nMx(v));
  };
  for (const t of its) {
    const u = 'x' in t.m ? X : 'y' in t.m ? Y : ([Q0, Q1] as const);
    put(qmul(t.c, u[0]), 'a');
    put(qmul(t.c, u[1]), '');
  }
  return out.join('') || '0';
}
function readC(v: Vals, i: number, name: string): Lin1 {
  const f = toPoly(rExpr(v.f[i], name, { vars: 'a' }));
  let k = Q0,
    c = Q0;
  for (const t of f) {
    if ((t.m.a ?? 0) > 1) throw new UserError(`${name}に a の2乗などがあります。a や a＋1 のような形にしてください`);
    if (Math.abs(qnum(t.c)) > 100 || t.c.d > 12) throw new UserError(`${name}の数が大きすぎます。もう少し小さい数にしてください`);
    if (t.m.a) k = t.c;
    else c = t.c;
  }
  return [k, c];
}
const root = (e: Eqn, X: Lin1, Y: Lin1): Rat | null => {
  const k = qadd(qmul(e.A, X[0]), qmul(e.B, Y[0])),
    c = qadd(qmul(e.A, X[1]), qmul(e.B, Y[1]));
  return k.n ? qdiv(qsub(e.C, c), k) : null;
};

export const onpMod: Mod<Onp> = {
  kind: {
    k: 'onp',
    name: '直線の上の点の座標',
    group: '方程式のグラフと交点',
    sub: '点（a，7）が直線の上にある',
    form: '点（{1}，{2}）が\n直線 {0} の上に\nあるときの a の値',
    f: [
      { name: '直線の式', ...EQ },
      { name: '点の x 座標', keys: ['a', 'frac'], ops: '+-.', size: 's' },
      { name: '点の y 座標', keys: ['a', 'frac'], ops: '+-.', size: 's' },
    ],
    ex: [vals('onp', ['y=2x+1', 'a', 7]), vals('onp', ['y=-3x+4', 2, 'a']), vals('onp', ['2x+3y=12', 'a', 2])],
    note: '分からない座標を、$a$ と書く',
  },
  read(v) {
    const e = rEqn(v.f[0], '直線の式'),
      X = readC(v, 1, '点の x 座標'),
      Y = readC(v, 2, '点の y 座標');
    if (!X[0].n && !Y[0].n) throw new UserError('点の座標に a がありません。分からない座標を a にしてください。式のほうに a があるときは、「点を通るときの a」で解けます');
    const a = root(e, X, Y);
    if (!a) throw new UserError('点の座標を式に入れると、a が消えてしまいます。a の値は、1つに決まりません。式と座標を見直してください');
    const p: Pt = [at(X, a), at(Y, a)];
    if (a.d > 60 || p.some((q) => q.d > 60 || Math.abs(qnum(q)) > 200)) throw new UserError('答えが、大きすぎるか、こみいった分数になります。数を見直してください');
    return { k: 'onp', e, X, Y, a, p };
  },
  text: (q) => `点(${alt(mxOf(q.X))}, ${alt(mxOf(q.Y))}) が ${alt(eqMx(q.e))} の上にあるときの a`.replace(/(\d+)分の(\d*[xya]?)/g, '$2/$1'),
  ask: (q) => ({ text: `点 $${pair(mxOf(q.X), mxOf(q.Y))}$ が、直線 $${eqMx(q.e)}$ の上にある。$a$ の値を求めよう。` }),
  start: () => 'a の値を求める',
  solve({ e, X, Y, a, p }) {
    const b = steps(),
      C = new Cvs({ pts: { P: { p } }, lines: { f: e.ln }, guides: ['P'] }),
      P = pair(`#b{${mxOf(X)}}`, `#c{${mxOf(Y)}}`),
      Pm = pair(mxOf(X), mxOf(Y));
    /* 分かっている座標の線。どちらにも a があるときは、ひけない */
    const known: El[] = !X[0].n ? C.line('k', { ln: vert(X[1]), pen: 'g', w: 1.8, dash: true }) : !Y[0].n ? C.line('k', { ln: ln(Q0, Y[1]), pen: 'g', w: 1.8, dash: true }) : [];
    const say1 = !X[0].n ? `x 座標が ${alt(nMx(X[1]))} の点がならぶ、たての点線` : !Y[0].n ? `y 座標が ${alt(nMx(Y[1]))} の点がならぶ、よこの点線` : 'まだ場所の分からない点';
    b.start([ctr(eqMx(e)), ctr(`"点"${P}"が、この直線の上にある"`)], {
      label: '分かっていること',
      goal: 'a の値を求める',
      desc: known.length ? `点は、直線の上の、$${!X[0].n ? 'x' : 'y'}$ 座標が $${nMx(!X[0].n ? X[1] : Y[1])}$ の所にある。もう一方の座標を求めよう` : '点は、直線の上のどこかにある。式に合う所をさがそう',
      fig: C.scene([...C.line('f'), ...known], `直線 ${alt(eqMx(e))} と、${say1}`),
    });
    const ok = `$${plugIn(e.L, X, Y, false)}=${plugIn(e.R, X, Y, false)}$`,
      rev = root(e, Y, X),
      s1 = `${plugIn(e.L, X, Y, true)}=${plugIn(e.R, X, Y, true)}`,
      s2 = `${evalIn(e.L, X, Y)}=${evalIn(e.R, X, Y)}`,
      mk = (): LinEq => new LinEq(evalIn(e.L, X, Y), evalIn(e.R, X, Y), { v: 'a' }),
      fig = C.scene([...C.line('f'), ...C.guide('P'), ...C.dot('P', { hot: true })], `直線の上の点 ${alt(pMxy(p))}`),
      more = s1.replace(/#[bc]\{([^{}]*)\}/g, '$1') !== s2,
      over = !countSteps(mk());
    /** その式に入れた記法。a の値がたまたま同じになる式は、まちがいとは言えない */
    const wrong = (f: (its: readonly Item[]) => Item[], note: string): [string, string] | false => {
      const [L, R] = [f(e.L), f(e.R)],
        E = new LinEq(evalIn(L, X, Y), evalIn(R, X, Y), { v: 'a' });
      return (!E.root || !qeq(E.root, a)) && [`$${plugIn(L, X, Y, false)}=${plugIn(R, X, Y, false)}$`, note];
    };
    const noNum = (its: readonly Item[]): Item[] => its.filter((u) => Object.keys(u.m).length > 0),
      turnX = (its: readonly Item[]): Item[] => its.map((u) => ('x' in u.m ? { ...u, c: qneg(u.c) } : u));
    const desc = `$x$ に $#b{${mxOf(X)}}$、$y$ に $#c{${mxOf(Y)}}$ を入れる`;
    b.group({
      label: '点の座標を代入する',
      goal: '点が直線の上にあることを、式にする',
      desc: `${desc}。文字は $a$ だけになる`,
      quiz: choose('点の座標を代入した式は、どれ？', ok, [
        !(rev && qeq(rev, a)) && [`$${plugIn(e.L, Y, X, false)}=${plugIn(e.R, Y, X, false)}$`, '$x$ と $y$ が逆になっていないかな。先に書いてあるのが $x$ 座標だよ'],
        /* 数の項をわすれた式・x の項の符号をまちがえた式。答えがたまたま同じになるものは出さない */
        e.form === 'y' && e.ln.b.n !== 0 && e.ln.a.n !== 0 && wrong(noNum, `うしろの $${sMx(e.ln.b)}$ をわすれているよ`),
        !e.ln.h && e.ln.a.n !== 0 && wrong(turnX, '$x$ の項の符号を、たしかめよう'),
      ]),
    });
    b.step(ctr(s1), {
      label: '代入する',
      desc,
      ...(over && !more ? { fig } : {}),
      why: why(
        'なぜ、座標を式に入れていいの？',
        '直線は、**式に合う点をぜんぶ集めたもの**。直線の上にある点なら、$x$ と $y$ は、かならず式に合う。',
        [{ lines: [ctr(`"点"${P}`), ctr(`x=#b{${mxOf(X)}}"、"y=#c{${mxOf(Y)}}`), ctr(s1)], note: '$a$ がまだ分からない数でも、同じように入れられる' }],
        '先に書いてあるのが $x$ 座標、あとが $y$ 座標。逆に入れないように。',
      ),
      fresh: true,
    });
    if (more) b.step(mk().line(), over ? { label: '計算する', desc: 'かけ算をすると、$a$ の値が出る', fig } : { label: '計算する', desc: 'かけ算をして、$a$ の方程式にする' });
    if (!over) solveFig(b, mk(), mk, { label: 'a の値を求める', goal: '方程式を解いて、a の値を求める', fig });
    return b.done({
      answer: `$a=${nMx(a)}$`,
      check: `$a=${nMx(a)}$ のとき、点 $${Pm}$ は $${pMxy(p)}$。${e.form === 'y' ? `$x=${nMx(p[0])}$ を式に入れると $y=${nMx(yAt(e.ln, p[0]))}$ で、` : e.form === 'x' ? '' : `$${plug(e, p)}$ で、`}${isOn(e.ln, p) ? '直線の上にある！' : ''}`,
      doneGoal: 'a の値が分かった！',
    });
  },
};
