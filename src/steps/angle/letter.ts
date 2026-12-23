/* 角の大きさが、x の式で表されている問題。
 *   let   三角形（内角3つ／外角と、はなれた内角2つ）
 *   rat   三角形の内角の比（2：3：4）。2x°、3x°、4x° とおいて、let と同じ道すじで解く
 *   letp  平行線（同位角／錯角／同じ側の内側の角）
 * 流れはどれも同じ：角のきまりを式にする → 方程式を解く → x を入れて、角の大きさにもどす。
 * 式の中では ° を書かない（x° と書いたときの x は、数だから）。 */
import { Q, qadd, qdiv, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Board, angleScene, fitR, type AngSpec, type FigSpec, type LineSpec, type Move } from '../../figure/anglefig.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, quiz, steps, tsu, why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import type { Kind, Quiz, Why } from '../../kit/theme.ts';
import { rInt, rOpt, rPoly, vals, type Vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { coefOf, pMxs, pc, pv, type Poly } from '../../math/poly.ts';
import { M, MARK, col, dg, dt, num, sumQ, type Sub } from './base.ts';
import { an, paraFig, triFig, type Para, type Tri } from './figs.ts';
import { flat, quizExt, quizSum } from './hands.ts';
import { whyAlt, whyCor, whyExt, whyInn, whySum } from './whys.ts';

const PEN = ['a', 'c', 'd'] as const;
/** 図・文に書く形。(x+20)°、2x°、50° */
const am = (p: Poly): string => (p.length > 1 ? `(${pMxs(p)})°` : `${pMxs(p)}°`);
/** 式の中に書く形。2つ以上の項なら、かっこをつける */
const inEq = (p: Poly, alone = false): string => (p.length > 1 && !alone ? `(${pMxs(p)})` : pMxs(p));
const cx = (p: Poly): Rat => coefOf(p, 'x', 1);
const c0 = (p: Poly): Rat => coefOf(p, 'x', 0);
const at = (p: Poly, x: Rat): Rat => qadd(qmul(cx(p), x), c0(p));
const field = (name: string): Kind['f'][number] => ({ name, keys: ['x'], ops: '+-.', size: 'm' });
const S180: Poly = pc(180);
const NTH = ['1つめの角', '2つめの角', '3つめの角'] as const;

/** 角を1つ、x の式として読む */
function rAngP(v: Vals, i: number): Poly {
  const p = rPoly(v.f[i] ?? [], NTH[i], { vars: 'x', maxDeg: 1 });
  if (!p.length) throw new UserError(`${NTH[i]}が 0° になってしまいます。0° より大きい角にしてください`);
  return p;
}
/** L = R を x について解く（L・R は x の1次式の、係数と定数） */
function root(a: Rat, b: Rat, ps: readonly Poly[]): Rat {
  if (ps.every((p) => cx(p).n === 0)) throw new UserError('x をふくむ式を、1つは入れてください');
  if (a.n === 0) throw new UserError('この組み合わせでは、式から x が消えてしまい、x が1つに決まりません。式を変えてください');
  return qdiv(b, a);
}
function checkAng(ps: readonly Poly[], x: Rat): Rat[] {
  return ps.map((p, i) => {
    const q = at(p, x);
    if (num(q) <= 0) throw new UserError(`解くと x=${plain(nMx(x))} となり、${NTH[i]}が ${dt(q)} になってしまいます。角が 0° より大きくなるように、式を変えてください`);
    if (num(q) >= 180) throw new UserError(`解くと x=${plain(nMx(x))} となり、${NTH[i]}が 180° 以上になってしまいます。式を変えてください`);
    if (q.d > 20) throw new UserError(`解くと x=${plain(nMx(x))} となり、角の大きさが細かい分数になってしまいます。数を変えてください`);
    return q;
  });
}
/** 方程式を解く手を足して、問いをつける。L = R は、項のならび。まちがいは、途中の1か所だけをまちがえたときの答え */
function solveFor(b: Builder, L: readonly Poly[], R: readonly Poly[], text: readonly [string, string], x: Rat): void {
  /* はじめから x = 70 の形なら、もう解けている */
  if (text[0] === 'x' && R.length === 1 && cx(R[0]).n === 0) return;
  new LinEq(text[0], text[1]).solve(b, { fold: true, quiz: false, goal: '方程式を解いて、x の値を求める' });
  const la = sumQ(...L.map(cx)),
    ra = sumQ(...R.map(cx)),
    lb = sumQ(...L.map(c0)),
    rb = sumQ(...R.map(c0));
  const a = qsub(la, ra),
    c = qsub(rb, lb);
  /** 係数が 1 の x（2x+x の x など）の数 */
  const ones = [...L, ...R].filter((p) => cx(p).n === cx(p).d).length;
  const less = qsub(a, Q(ones));
  /** その計算まちがいをしたときの答え。minus なら、答えがマイナスになるときだけ */
  const wrong = (n: Rat, d: Rat, w: string, minus = false): [string, string] | null => {
    if (d.n === 0) return null;
    const q = qdiv(n, d);
    /* 移項をまちがえると、分母が 3 や 5 の分数になることが多い。それも、見おぼえのあるまちがいとして出す */
    return (minus ? q.n < 0 : q.n > 0) && q.d <= 9 ? [M(`x=${nMx(q, true)}`), w] : null;
  };
  const slips = (minus: boolean): ([string, string] | null | false)[] => [
    lb.n !== 0 && wrong(qadd(rb, lb), a, '数の項を移項すると、**符号が変わる**よ', minus),
    ra.n !== 0 && wrong(c, qadd(la, ra), '$x$ の項を移項するときも、**符号が変わる**よ', minus),
    ra.n === 0 && ones > 0 && L.length > 1 && wrong(c, less, '$x$ は、$1x$ のこと。$x$ の係数を、もう一度たしてみよう', minus),
    wrong(c, Q(1), `最後に、$x$ の係数 $${nMx(a, true)}$ で両辺をわるのをわすれずに`, minus),
  ];
  /* マイナスの答えは、角の問題ではすぐに「ちがう」と分かるので、うしろにまわす（ほかのまちがいが足りないときだけ出る） */
  b.ask(choose('この方程式の解は、どれ？', M(`x=${nMx(x, true)}`), [...slips(false), wrong(qadd(c, qmul(a, Q(10))), a, '数の項の計算を、もう一度ていねいにしてみよう'), ...slips(true)]));
}
/** x の値を入れて計算する式。2x+10 → 2×40°+10° */
function subst(p: Poly, x: Rat): string {
  const k = cx(p),
    d = c0(p);
  if (k.n === 0) return dg(d);
  const head = k.n === k.d ? dg(x) : k.n === -k.d ? `-${dg(x)}` : `${nMx(k, true)}×${dg(x)}`;
  if (d.n === 0) return head;
  return `${head}${d.n > 0 ? '+' : '-'}${dg(d.n > 0 ? d : qneg(d))}`;
}
/** 数を入れて、角の大きさにもどす手 */
function backTo(b: Builder, ps: readonly Poly[], as: readonly Rat[], x: Rat, show: (i: number) => object, rat = false): void {
  const its = ps.map((p, i) => ({ p, i })).filter((q) => cx(q.p).n !== 0);
  /* 問いにするのは、x そのものではない角 */
  const main = its.find((q) => q.p.length > 1) ?? its.find((q) => cx(q.p).n !== cx(q.p).d) ?? its[0];
  const a = as[main.i],
    k = cx(main.p),
    d = c0(main.p);
  b.group({
    label: '角の大きさにもどす',
    goal: rat ? '3つの角の大きさを求める' : 'x の値が、図に合うかを確かめる',
    desc: `$x$ は、${rat ? '比の1つ分。まだ答えではない' : '角そのものとはかぎらない'}。式に ${M(`x=${nMx(x, true)}`)} を入れて、角を出す`,
    quiz: choose(`$${am(main.p)}$ の角の大きさは？`, M(dg(a)), [
      num(a) !== num(x) && [M(dg(x)), '$x$ は、角そのものではないよ。式に入れて計算しよう'],
      d.n !== 0 && num(qsub(qmul(k, x), d)) > 0 && [M(dg(qsub(qmul(k, x), d))), '定数の項の符号を、もう一度見よう'],
      d.n !== 0 && num(qmul(k, x)) > 0 && [M(dg(qmul(k, x))), `$${pMxs(main.p)}$ の、うしろの数もわすれずに`],
      [M(dg(qadd(a, Q(10)))), '計算を、もう一度ていねいにしてみよう'],
    ]),
  });
  its.forEach(({ p, i }, n) => {
    const s = subst(p, x);
    const same = s === dg(as[i]);
    b.step(eq(col(PEN[i], am(p)), same ? s : `${s}=${dg(as[i])}`), {
      label: `${plain(am(p))} を求める`,
      desc: same ? `$x$ が、そのまま角の大きさ` : `$${pMxs(p)}$ の $x$ に、$${nMx(x, true)}$ を入れる`,
      /* 比の問題は答えが角になるので、「答えに ° はつけない」とは言わない */
      ...(n === 0 && !rat ? { why: whyNum(x) } : {}),
      ...(n === its.length - 1 ? show(i) : {}),
    });
  });
}
/** x° と書くときの x は数、という約束 */
const whyNum = (x: Rat): Why =>
  why('式の中に ° を書かないのは、なぜ？', '$x°$ と書いたとき、$x$ は**数**を表す。だから、式も数だけで書く。', [{ lines: [eq('x°', dg(x)), eq('x', nMx(x, true))], note: `答えも「$x=${nMx(x, true)}$」。$°$ はつけない` }]);

/* ======== 三角形 ======== */

interface Lt {
  k: 'in' | 'ext';
  ps: [Poly, Poly, Poly];
  x: Rat;
  /** それぞれの角の大きさ */
  as: Rat[];
  /** 角の比から始まる問題（rat）の、比の数。あるときは「比 → x の式」の手が入り、答えは3つの角になる */
  rat?: number[];
}
const ltri = (p: Lt): Tri =>
  p.k === 'in' ? triFig(num(p.as[0]), num(p.as[1]), num(p.as[2]), { ext: true, h: 204, least: 18 }) : triFig(num(p.as[1]), num(p.as[2]), 180 - num(p.as[0]), { ext: true, h: 204, least: 18 });
/** 角を C に集めた図で、数字ごとかこむ弧の大きさと、それに合わせてのばした底辺 */
function gather(t: Tri, as: readonly AngSpec[]): { r: number; toD: LineSpec } {
  const r = Math.min(108, 334 - t.C[0], Math.max(62, ...as.map((a) => fitR(a.w, a.v ?? '', 14.5) + 2)));
  return { r, toD: { ...t.toD, b: [Math.max(t.D[0], t.C[0] + r + 6), t.C[1]] } };
}
/** 写したあとの、もとの場所の角：うすい弧だけを残す（同じ文字が2つならばないように） */
const left = (a: AngSpec): AngSpec => ({ ...a, v: '', o: 0.35 });
/** 図の中の、3つの角の場所（入れた順） */
const lspots = (p: Lt, t: Tri): AngSpec['w'][] => (p.k === 'in' ? [t.wA, t.wB, t.wC] : [t.ext, t.wA, t.wB]);
function ltFig(p: Lt, blank = false): FigSpec {
  const t = ltri(p),
    w = lspots(p, t);
  const v = p.ps.map((q, i) => (blank ? MARK[i] : am(q)));
  return {
    h: t.h,
    lines: [...t.sides, ...(p.k === 'ext' ? [t.toD] : [])],
    names: [...t.names, ...(p.k === 'ext' ? [{ p: t.D, v: 'D' }] : [])],
    angs: w.map((q, i) => an(`a${i}`, q, v[i], PEN[i], { size: 14.5, ...(p.k === 'ext' && i === 0 ? { r: 30 } : {}) })),
    alt: p.k === 'in' ? `三角形の3つの内角が、${p.ps.map((q) => plain(am(q))).join('、')}` : `三角形の外角が ${plain(am(p.ps[0]))}、はなれた2つの内角が ${plain(am(p.ps[1]))} と ${plain(am(p.ps[2]))}`,
  };
}
const ABC = ['A', 'B', 'C'];
/** 角の大きさも式も書かない、はじめの図 */
const bare = (p: Lt): FigSpec => {
  const f = ltFig(p);
  return { ...f, angs: f.angs!.map((a) => ({ ...a, v: '' })), alt: '三角形 ABC。3つの内角に印がある' };
};
/** 角の比の問題の、はじめの2つの手。比 → x の式 */
function ratStart(b: Builder, bd: Board, p: Lt, r: readonly number[], s0: FigSpec): void {
  /* ∠A とちがう数の角を聞く（同じ数だと、まちがいの選択肢が正解と重なる） */
  const j = r[2] !== r[0] ? 2 : 1,
    all = r[0] + r[1] + r[2];
  b.start(ctr(`∠A:∠B:∠C=${r.join(':')}`), { label: '問題の図', goal: '比を、角の大きさになおす手がかりをさがす', desc: '比だけでは、角の大きさは決まらない。まず、3つの角を **同じ文字** で表してみよう', ...bd.show(bare(p)) });
  b.add([0, 1, 2].map((i) => eq(`∠${ABC[i]}`, col(PEN[i], am(p.ps[i])))), {
    label: 'x を使って表す',
    goal: '3つの角を、x の式で表す',
    desc: `比の**1つ分**を $x°$ とする。$∠A$ は${tsu(r[0])}分、$∠B$ は${tsu(r[1])}分、$∠C$ は${tsu(r[2])}分`,
    ...bd.show(s0),
    quiz: choose(`比の1つ分を $x°$ とすると、$∠${ABC[j]}$ は？`, M(am(p.ps[j])), [
      [`$(x+${r[j]})°$`, '比は「いくつ分か」を表すから、たし算ではないよ'],
      r[0] !== r[j] && [M(am(p.ps[0])), 'それは $∠A$。比のならぶ順を見よう'],
      /* 比の数の和が 180 のときは、比の数がそのまま角の大きさになるので、まちがいに入れない */
      all !== 180 && [`$${r[j]}°$`, '比の数は、角の大きさではないよ。「いくつ分か」を表す数だね'],
    ]),
    why: why('なぜ、1つ分を x とおくの？', '比は、同じ大きさのものが**いくつ分ずつあるか**を表す。その1つ分さえ分かれば、3つの角がぜんぶ分かる。', [
      { lines: [eq('60:90', '2:3'), eq('60', '2×30'), eq('90', '3×30')], note: 'たとえば $60°$ と $90°$ の比は $2:3$。1つ分は $30°$' },
      { text: `この問題では、3つの角を合わせると、1つ分が $${r.join('+')}=${all}$ 個ある。` },
    ]),
  });
}
export const letTri: Sub<Lt> = {
  kind: {
    k: 'let',
    name: '三角形と文字',
    group: '文字でおく',
    sub: '角が x の式で表されているとき',
    form: '三角形の {a}\nが、順に {0}° と {1}°\nと {2}° のとき、$x$ の値は？',
    f: [field('1つめの角'), field('2つめの角'), field('3つめの角')],
    o: [
      {
        name: '角の種類',
        items: [
          { v: 'in', t: '内角3つ' },
          { v: 'ext', t: '外角と内角2つ' },
        ],
      },
    ],
    ex: [vals('let', ['x', 'x+20', '2x'], ['in']), vals('let', ['3x', 'x+10', '50'], ['ext']), vals('let', ['x+15', '2x-5', '50'], ['in'])],
    note: '$x+20$ のような式も、$50$ のような数だけも入れられる',
  },
  read(v) {
    const k = rOpt(v, 0, ['in', 'ext']);
    const ps = [0, 1, 2].map((i) => rAngP(v, i)) as [Poly, Poly, Poly];
    const [e, p, q] = ps;
    const x = k === 'in' ? root(sumQ(...ps.map(cx)), qsub(Q(180), sumQ(...ps.map(c0))), ps) : root(qsub(cx(e), qadd(cx(p), cx(q))), qsub(qadd(c0(p), c0(q)), c0(e)), ps);
    const as = checkAng(ps, x);
    return { k, ps, x, as };
  },
  fig: (p, blank) => angleScene(ltFig(p, blank)),
  text: (p) => `${p.k === 'in' ? '三角形の内角' : '外角と内角2つ'}：${p.ps.map((q) => plain(am(q))).join('、')}`,
  ask: (p) => ({ text: p.k === 'in' ? `三角形の3つの内角が $${am(p.ps[0])}$、$${am(p.ps[1])}$、$${am(p.ps[2])}$ のとき、\n$x$ の値を求めよう。` : `三角形の外角が $${am(p.ps[0])}$。\nとなり合わない2つの内角が、\n$${am(p.ps[1])}$ と $${am(p.ps[2])}$ のとき、\n$x$ の値を求めよう。` }),
  start: () => 'x の値を求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      t = ltri(p),
      s0 = ltFig(p),
      as = s0.angs!;
    const [q0, q1, q2] = p.ps;
    const C = (i: number, alone = false): string => col(PEN[i], inEq(p.ps[i], alone));
    const endFig = (): object =>
      bd.show({ ...s0, angs: as.map((a, i) => ({ ...a, v: dg(p.as[i]), bold: true, size: 15 })), alt: `3つの角は ${p.as.map(dt).join('、')}` });
    if (p.rat) ratStart(b, bd, p, p.rat, s0);
    else b.start(eq('x', '"？"'), { label: '問題の図', goal: 'x の値を求める', desc: '角の大きさは分からない。でも、**角どうしの関係**から、式が作れそう', ...bd.show(s0) });
    if (p.k === 'in') {
      const c0 = { ...as[0], id: 'c0', w: t.A2 },
        c1 = { ...as[1], id: 'c1', w: t.B2 },
        z = gather(t, [as[2], c0, c1]);
      b.add(eq(`${C(0)}+${C(1)}+${C(2)}`, '180'), {
        label: '内角の和で式を作る',
        goal: '3つの角の関係を、x の式で表す',
        desc: '3つの内角を1か所に集めると、一直線。だから、**たすと** $180°$',
        ...bd.move(
          { ...s0, lines: [...t.sides, z.toD], angs: [left(as[0]), left(as[1]), as[2], c0, c1, flat('z', t.C, 0, z.r)], alt: '3つの内角を頂点 C に集めて、一直線になった図' },
          [
            { id: 'c0', from: 'a0', via: 'both', spin: -180, at: [0, 0.6] },
            { id: 'c1', from: 'a1', via: 'slide', at: [0.4, 1] },
          ],
          2400,
        ),
        quiz: quizSum(),
        why: whySum(num(p.as[0]), num(p.as[1]), num(p.as[2]), ['●', '▲', '■'], ['a', 'c', 'd']),
      });
      solveFor(b, p.ps, [S180], [`${inEq(q0)}+${inEq(q1)}+${inEq(q2)}`, '180'], p.x);
    } else {
      const c1 = { ...as[1], id: 'c1', w: t.A2 },
        c2 = { ...as[2], id: 'c2', w: t.B2 },
        z = gather(t, [c1, c2]);
      b.add(eq(C(0, true), `${C(1)}+${C(2)}`), {
        label: '外角のきまりで式を作る',
        goal: '外角と、2つの内角の関係を、x の式で表す',
        desc: '外角の中に、はなれた2つの内角が**ぴったり入る**',
        ...bd.move(
          { ...s0, lines: [...t.sides, z.toD], names: [...t.names, { p: z.toD.b, v: 'D' }], angs: [{ ...as[0], span: true, r: z.r }, left(as[1]), left(as[2]), c1, c2], alt: '外角の中に、2つの内角が入った図' },
          [
            { id: 'c1', from: 'a1', via: 'both', spin: -180, at: [0, 0.6] },
            { id: 'c2', from: 'a2', via: 'slide', at: [0.4, 1] },
          ],
          2400,
        ),
        quiz: quizExt(`外角 $${am(q0)}$`, `$${am(q1)}$`, `$${am(q2)}$`, '$∠C$', { v: [p.as[1], p.as[2]] }),
        why: whyExt(p.as[1], p.as[2], { v: ['●', '▲'] }),
      });
      solveFor(b, [q0], [q1, q2], [inEq(q0, true), `${inEq(q1)}+${inEq(q2)}`], p.x);
    }
    backTo(b, p.ps, p.as, p.x, endFig, !!p.rat);
    const sum = p.as.map(dg);
    return b.done({
      answer: p.rat ? sum.map((a, i) => M(`∠${ABC[i]}=${a}`)).join('、') : M(`x=${nMx(p.x, true)}`),
      check: p.k === 'in' ? `3つの内角をたすと、${M(`${sum.join('+')}=180°`)}` : `2つの内角をたすと、${M(`${sum[1]}+${sum[2]}=${sum[0]}`)}。外角と等しい`,
      doneGoal: p.rat ? '3つの角の大きさが分かった' : 'x の値が分かった',
    });
  },
  make: (t) =>
    until(() => {
      const k = t.pick(['in', 'in', 'ext'] as const);
      const x = t.chance(0.6) ? t.ri(4, 12) * 5 : t.ri(20, 62);
      /* 角を3つ。1つは数だけのこともある */
      const mk = (a: number, d: number): string => (a === 0 ? `${d}` : `${a === 1 ? '' : a}x${d > 0 ? `+${d}` : d < 0 ? `${d}` : ''}`);
      const cs = t.shuffle([1, t.pick([1, 2, 2, 3]), t.chance(0.35) ? 0 : t.pick([1, 2])]);
      const d1 = t.chance(0.5) ? 0 : t.ri(-4, 6) * 5,
        d2 = t.chance(0.3) ? 0 : t.ri(-4, 6) * 5;
      if (k === 'in') {
        const d3 = 180 - (cs[0] + cs[1] + cs[2]) * x - d1 - d2;
        const ds = [d1, d2, d3];
        const as = cs.map((c, i) => c * x + ds[i]);
        if (Math.abs(d3) > 45 && cs[2] !== 0) return null;
        if (cs.some((c, i) => c === 0 && ds[i] < 25) || as.some((a) => a < 26 || a > 118) || new Set(as).size < 3) return null;
        const s = cs.map((c, i) => mk(c, ds[i]));
        return new Set(s).size === 3 ? vals('let', s, ['in']) : null;
      }
      const e = t.pick([2, 3, 3, 4]);
      if (cs[1] + cs[2] === e) return null;
      const de = (cs[1] + cs[2] - e) * x + d1 + d2;
      const as = [e * x + de, cs[1] * x + d1, cs[2] * x + d2];
      if (Math.abs(de) > 40 || as[0] < 60 || as[0] > 150 || as[1] < 25 || as[2] < 25 || as[1] === as[2]) return null;
      if ((cs[1] === 0 && d1 <= 0) || (cs[2] === 0 && d2 <= 0)) return null;
      const s = [mk(e, de), mk(cs[1], d1), mk(cs[2], d2)];
      return new Set(s).size === 3 ? vals('let', s, ['ext']) : null;
    }),
};

/* ======== 平行線 ======== */

interface Lp {
  k: 'cor' | 'alt' | 'inn';
  p: Poly;
  q: Poly;
  x: Rat;
  as: Rat[];
}
const LK = { cor: '同位角', alt: '錯角', inn: '同じ側の内側の角' } as const;
const SPOT = { cor: [3, 7], alt: [1, 7], inn: [2, 7] } as const;
const lpGeo = (p: Lp): Para => paraFig(p.k === 'inn' ? num(p.as[1]) : num(p.as[0]), { h: 200 });
function lpFig(p: Lp, blank = false): FigSpec {
  const f = lpGeo(p),
    [i, j] = SPOT[p.k];
  return {
    h: f.h,
    lines: f.lines,
    angs: [an('a0', f.w(i), blank ? '①' : am(p.p), 'a', { size: 14.5 }), an('a1', f.w(j), blank ? '②' : am(p.q), 'c', { size: 14.5 })],
    alt: `平行な2直線 ℓ・m に直線 n が交わる図。${LK[p.k]}が ${plain(am(p.p))} と ${plain(am(p.q))}`,
  };
}
export const letPara: Sub<Lp> = {
  kind: {
    k: 'letp',
    name: '平行線と文字',
    group: '文字でおく',
    sub: '平行線の2つの角が x の式',
    form: '$ℓ//m$ で、{a}\nの角が {0}° と {1}°\nのとき、$x$ の値は？',
    f: [field('1つめの角'), field('2つめの角')],
    o: [
      {
        name: '2つの角の位置',
        items: [
          { v: 'cor', t: '同位角' },
          { v: 'alt', t: '錯角' },
          { v: 'inn', t: '内側の2つ' },
        ],
      },
    ],
    ex: [vals('letp', ['3x-10', 'x+50'], ['alt']), vals('letp', ['2x', 'x+35'], ['cor']), vals('letp', ['2x+10', '3x-5'], ['inn'])],
    note: '「内側の2つ」は、同じ側の内側の2つの角',
  },
  read(v) {
    const k = rOpt(v, 0, ['cor', 'alt', 'inn']);
    const p = rAngP(v, 0),
      q = rAngP(v, 1);
    const x = k === 'inn' ? root(qadd(cx(p), cx(q)), qsub(Q(180), qadd(c0(p), c0(q))), [p, q]) : root(qsub(cx(p), cx(q)), qsub(c0(q), c0(p)), [p, q]);
    const as = checkAng([p, q], x);
    if (as.some((a) => num(a) < 15 || num(a) > 165)) throw new UserError(`解くと、角が ${as.map(dt).join(' と ')} になります。図がつぶれてしまうので、15° から 165° までになるように、式を変えてください`);
    return { k, p, q, x, as };
  },
  fig: (p, blank) => angleScene(lpFig(p, blank)),
  text: (p) => `平行線の${p.k === 'inn' ? '内側の2つの角' : LK[p.k]}：${plain(am(p.p))} と ${plain(am(p.q))}`,
  ask: (p) => ({ text: `$ℓ//m$ で、${LK[p.k]}が $${am(p.p)}$ と $${am(p.q)}$ のとき、\n$x$ の値を求めよう。` }),
  start: () => 'x の値を求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      f = lpGeo(p),
      s0 = lpFig(p),
      [a, c] = s0.angs!,
      [i] = SPOT[p.k];
    const th = f.th,
      inn = p.k === 'inn';
    const L = (alone = true): string => col('a', inEq(p.p, alone)),
      R = (alone = true): string => col('c', inEq(p.q, alone));
    b.start(eq('x', '"？"'), { label: '問題の図', goal: 'x の値を求める', desc: '角の大きさは分からない。でも、**2つの角の関係**から、式が作れそう', ...bd.show(s0) });
    const via: Move = p.k === 'alt' ? { id: 'c', from: 'a0', via: 'slide-turn', spin: 180 } : { id: 'c', from: 'a0', via: 'slide' };
    /* うつした角は、相手の角と重なる（同位角・錯角）か、となりにならぶ（内側の2つ） */
    const w = p.k === 'inn' ? f.w(6) : f.w(7);
    const mv = inn
      ? bd.move({ ...s0, lines: s0.lines.map((l) => (l.id === 'n' ? { ...l, hot: true } : l)), angs: [left(a), c, { ...a, id: 'c', w }], alt: '同位角としてうつすと、となりにならんで一直線になる図' }, [via])
      : bd.move({ ...s0, angs: [left(a), { ...c, span: true, r: Math.min(112, Math.max(62, fitR(w, a.v ?? '', 14.5) + 2)) }, { ...a, id: 'c', w }], alt: `${LK[p.k]}が、ぴったり重なる図` }, [via]);
    const rel: Quiz = inn
      ? quiz('この2つの角の関係は？', 'たすと $180°$', [
          ['等しい（同位角だから）', '同位角は、交点から見て**同じ位置**にある2つの角。この2つは、どちらも内がわにあるね'],
          ['等しい（錯角だから）', '錯角は、直線 $n$ をはさんで**反対がわ**の角。この2つは、同じ側にあるね'],
        ])
      : quiz('この2つの角の関係は？', `等しい（${LK[p.k]}だから）`, [
          ['たすと $180°$（一直線だから）', '一直線になるのは、**となりどうし**の角。この2つは、頂点がちがうよ'],
          ['関係は決まらない', '$ℓ$ と $m$ は平行。平行なら、決まった関係があるよ'],
          p.k === 'cor' ? ['等しい（対頂角だから）', '対頂角は、1つの点で向かいあう角。この2つは、頂点がちがうよ'] : ['等しい（対頂角だから）', '対頂角は、1つの点で向かいあう角。この2つは、頂点がちがうよ'],
        ]);
    b.add(inn ? eq(`${L(false)}+${R(false)}`, '180') : eq(L(), R()), {
      label: inn ? 'たすと 180° の式を作る' : '等しいことを式にする',
      goal: '2つの角の関係を、x の式で表す',
      desc: inn ? '同位角としてうつすと、2つの角がとなりにならんで**一直線**になる' : `平行だから、${LK[p.k]}は**等しい**。動かすと、ぴったり重なる`,
      ...mv,
      quiz: rel,
      why: inn ? whyInn(th, '●', i, '○') : p.k === 'cor' ? whyCor(th, '●', i, '○') : whyAlt(th, '●', i, '○'),
    });
    if (inn) solveFor(b, [p.p, p.q], [S180], [`${inEq(p.p)}+${inEq(p.q)}`, '180'], p.x);
    else solveFor(b, [p.p], [p.q], [inEq(p.p, true), inEq(p.q, true)], p.x);
    backTo(b, [p.p, p.q], p.as, p.x, () => bd.show({ ...s0, angs: [{ ...a, v: dg(p.as[0]), bold: true, size: 15 }, { ...c, v: dg(p.as[1]), bold: true, size: 15 }], alt: `2つの角は ${dt(p.as[0])} と ${dt(p.as[1])}` }));
    return b.done({
      answer: M(`x=${nMx(p.x, true)}`),
      check: inn ? `2つの角をたすと、${M(`${dg(p.as[0])}+${dg(p.as[1])}=180°`)}` : `2つの角は、どちらも ${M(dg(p.as[0]))}。等しくなっている`,
      doneGoal: 'x の値が分かった',
    });
  },
  make: (t: Tools) =>
    until(() => {
      const k = t.pick(['cor', 'alt', 'inn'] as const),
        x = t.chance(0.5) ? t.ri(3, 11) * 5 : t.ri(14, 55);
      const a = t.pick([1, 2, 2, 3, 3, 4]),
        c = t.pick([1, 1, 2, 3]);
      const d = t.chance(0.35) ? 0 : t.ri(-5, 8) * 5;
      const mk = (m: number, n: number): string => `${m === 1 ? '' : m}x${n > 0 ? `+${n}` : n < 0 ? `${n}` : ''}`;
      const u = a * x + d;
      if (u < 35 || u > 145 || Math.abs(u - 90) < 4) return null;
      const e = (k === 'inn' ? 180 - u : u) - c * x;
      if (Math.abs(e) > 80 || (k !== 'inn' && a === c) || (d === 0 && e === 0)) return null;
      return vals('letp', [mk(a, d), mk(c, e)], [k]);
    }),
};

/* ======== 三角形の角の比 ======== */

const RN = ['∠A の比', '∠B の比', '∠C の比'];
export const letRat: Sub<Lt> = {
  kind: {
    k: 'rat',
    name: '三角形の角の比',
    group: '文字でおく',
    sub: '角の比から、3つの角を求める',
    form: '三角形ABC の内角の比が\n∠A：∠B：∠C ＝ {0}：{1}：{2}',
    f: RN.map((name) => ({ name, ops: '', size: 's' as const })),
    ex: [vals('rat', [2, 3, 4]), vals('rat', [1, 2, 3]), vals('rat', [3, 4, 5])],
  },
  read(v) {
    const rat = RN.map((name, i) => rInt(v.f[i] ?? [], name, { min: 1, max: 999 }));
    const ps = rat.map((n) => pv('x', 1, n)) as [Poly, Poly, Poly],
      x = qdiv(Q(180), sumQ(...ps.map(cx)));
    if (rat.some((n) => n * num(x) < 5)) throw new UserError('比の数がちがいすぎて、とてもせまい角ができ、図がかけません。比の数を、もう少し近い数にしてください');
    if (x.d > 20) throw new UserError('比の1つ分が、とても細かい分数になってしまいます。比の数を、もう一度確かめてください');
    return { k: 'in', ps, x, as: checkAng(ps, x), rat };
  },
  fig: (p) => angleScene(bare(p)),
  text: (p) => `三角形の内角の比 ${p.rat!.join('：')} から、3つの角を求める`,
  ask: (p) => ({ text: `三角形 $ABC$ で、\n$∠A:∠B:∠C=${p.rat!.join(':')}$ のとき、\n3つの角の大きさを求めよう。` }),
  start: () => '3つの角の大きさを求める',
  solve: (p) => letTri.solve(p),
  make: (t) =>
    until(() => {
      const r = [t.ri(1, 6), t.ri(1, 6), t.ri(1, 6)],
        n = r[0] + r[1] + r[2],
        one = 180 / n;
      /* 約分できる比（2:4:6 など）や、せますぎる角は出さない */
      const low = [2, 3, 5].every((d) => r.some((q) => q % d));
      return low && 180 % n === 0 && new Set(r).size > 1 && Math.min(...r) * one >= 25 && Math.max(...r) * one <= 120 ? vals('rat', r) : null;
    }),
};
