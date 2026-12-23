/* 組み合わせの図：くっつけた正多角形、正多角形の対角線の角、四角形の二等分線、三角形の3等分線、穴のあいた多角形 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Board, angleScene, dirW, fitFn, innerW, partW, wedge, type AngSpec, type FigSpec, type LineSpec, type NameSpec } from '../../figure/anglefig.ts';
import { centroid, dirOf, meet, polar, triAngles } from '../../figure/geom.ts';
import { poly, txt, type P2 } from '../../figure/scene.ts';
import { quiz, steps, why, type Builder } from '../../kit/build.ts';
import { eq } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { tu, M, X, angField, col, dg, dt, gon, gonField, inOf, inSum, minus, num, outOf, rAng, rGon, reg, sumQ, type Sub } from './base.ts';
import { H, an, regPts, ring, sidesOf, tanGon } from './figs.ts';
import { whyFast, whyTimes, whyTri } from './whys.ts';

const GOT = '∠x の大きさが分かった';
const HALF = Q(1, 2);
/** 正 n 角形の1つの内角の行 */
const inLine = (n: number, name: string): ReturnType<typeof eq> => eq(name, `180°-360°÷${n}=${dg(inOf(n))}`);
/** 二等辺三角形の2つの角が等しいこと */
const whyIso = (s: string): Why => {
  const ps: P2[] = [
    [96, 26],
    [246, 26],
    [171, 128],
  ];
  return why('なぜ、2つの角が等しいの？', `${s}。2つの辺が等しい三角形（二等辺三角形）は、まん中で折ると**ぴったり重なる**。だから、2つの角も等しい。`, [
    {
      fig: angleScene({
        h: 160,
        lines: [
          { id: 'a', a: ps[2], b: ps[0], tick: 1 },
          { id: 'b', a: ps[2], b: ps[1], tick: 1 },
          { id: 'c', a: ps[0], b: ps[1] },
          { id: 'h', a: ps[2], b: [171, 26], help: true },
        ],
        angs: [an('p', innerW(ps, 0), '', 'a', { r: 26 }), an('q', innerW(ps, 1), '', 'a', { r: 26 })],
        alt: '二等辺三角形を、まん中の線で折る図。左右の角が等しい',
      }),
      note: '点線で折ると、青い角どうしが重なる',
    },
  ]);
};

/* ======== 正多角形をくっつける ======== */

interface C1 {
  n: number;
  m: number;
  pos: 'out' | 'in';
  ask: 'gap' | 'base';
  g: Rat;
}
/** O から向き d で始まる、1辺 1 の正 n 角形（左まわり） */
function gonAt(o: P2, d: number, n: number): P2[] {
  let p = o,
    a = d;
  return Array.from({ length: n }, () => {
    const q = p;
    p = polar(p, 1, a);
    a += 360 / n;
    return q;
  });
}
function combGeo(p: C1): { A: P2[]; B: P2[]; O: P2; L: P2; K: P2 } {
  const { n, m } = p,
    O: P2 = [0, 0];
  /* 外：たての辺をいっしょに使い、左に正 n 角形、右に正 m 角形。内：下の辺をいっしょに使って重ねる */
  const a = p.pos === 'out' ? gonAt([0, -1], 90, n) : gonAt(O, 0, n),
    b = p.pos === 'out' ? gonAt(O, -90, m) : gonAt(O, 0, m);
  /* すきまの角が 180° より大きいと、印が図の上にはみ出すので、上をあける */
  const f = fitFn([...a, ...b], { x0: 30, y0: 26, x1: 313, y1: H - (p.pos === 'out' && num(p.g) > 180 ? 56 : 22) });
  const A = a.map(f),
    B = b.map(f);
  return { A, B, O: f(O), L: p.pos === 'out' ? A[2 % n] : A[n - 1], K: B[m - 1] };
}
function combFig(p: C1, o: { an?: boolean | 1; gap?: string; x?: string; link?: boolean } = {}): FigSpec {
  const { A, B, O, L, K } = combGeo(p);
  const link = o.link || p.ask === 'base';
  const gw = p.pos === 'out' ? dirW(O, dirOf(O, K), dirOf(O, K) + num(p.g)) : wedge(K, O, L);
  const ia = A.findIndex((q) => Math.hypot(q[0] - O[0], q[1] - O[1]) < 0.01);
  const angs: AngSpec[] = [];
  if (o.an) {
    /* 内がわに重ねるときは、2つの角が重なるので、大きさ（弧の大きさ）を変えて見分ける */
    angs.push(an('a', innerW(A, ia), dg(inOf(p.n)), 'a', p.pos === 'in' ? { r: Math.min(62, Math.hypot(K[0] - O[0], K[1] - O[1])), span: true } : {}));
    if (o.an !== 1) angs.push(an('b', innerW(B, 0), dg(inOf(p.m)), 'c', p.pos === 'in' ? { r: 24 } : {}));
  }
  const gv = o.gap ?? (p.ask === 'gap' ? 'x' : undefined);
  if (gv !== undefined) angs.push(an('g', gw, gv, p.ask === 'gap' ? 'e' : 'b', { r: 28 }));
  if (p.ask === 'base') angs.push(an('x', wedge(O, L, K), o.x ?? 'x', 'e', { r: Math.min(26, Math.hypot(O[0] - L[0], O[1] - L[1]) * 0.36) }));
  return {
    h: H,
    back: [poly('fa', A, { pen: 'a', fill: 0.1, line: false }), poly('fb', B, { pen: 'c', fill: 0.14, line: false })],
    lines: [...sidesOf(A, {}, 'a'), ...sidesOf(B, {}, 'b'), ...(link ? [{ id: 'k', a: L, b: K, pen: 'b', w: 2.2 } as LineSpec] : [])],
    angs,
    alt: `${reg(p.n)}と${reg(p.m)}が1つの辺をいっしょに使って、${p.pos === 'out' ? 'となりあっている' : '重なっている'}図。${p.ask === 'gap' ? 'すきまの角' : '頂点を結んでできる三角形の角'}が x`,
  };
}
export const comb: Sub<C1> = {
  kind: {
    k: 'comb',
    name: 'くっつけた形',
    group: '組み合わせ',
    sub: '正多角形が1つの辺をいっしょに使う図',
    form: '正 {0} 角形の {a} に、\n1つの辺をいっしょに使う正 {1} 角形をかいた。\n{b} の大きさは？',
    f: [gonField('1つめの角の数'), gonField('2つめの角の数')],
    o: [
      {
        name: 'かく場所',
        items: [
          { v: 'out', t: '外がわ' },
          { v: 'in', t: '内がわ' },
        ],
      },
      {
        name: '求める角',
        items: [
          { v: 'gap', t: 'すきまの角' },
          { v: 'base', t: '頂点を結んだ三角形の角' },
        ],
      },
    ],
    ex: [vals('comb', [5, 4], ['out', 'gap']), vals('comb', [5, 3], ['in', 'base']), vals('comb', [5, 6], ['out', 'gap']), vals('comb', [6, 5], ['out', 'base'])],
    note: '3 から 10 まで。内がわにかくときは、2つめの角の数を少なくする',
  },
  read(v) {
    const n = rGon(v, 0, '1つめの角の数', 10),
      m = rGon(v, 1, '2つめの角の数', 10),
      pos = rOpt(v, 0, ['out', 'in']),
      ask = rOpt(v, 1, ['gap', 'base']);
    if (pos === 'in' && m >= n) throw new UserError(m === n ? '同じ正多角形だと、ぴったり重なって、すきまができません。2つめの角の数を少なくしてください' : `${reg(m)}は、${reg(n)}の内がわに入りません。2つめの角の数を、${n} より少なくしてください`);
    const g = pos === 'out' ? qsub(Q(360), qadd(inOf(n), inOf(m))) : qsub(inOf(n), inOf(m));
    if (ask === 'base' && num(g) >= 180 - 1e-9) throw new UserError(`すきまの角が ${dt(g)} で、頂点を結んでも、すきまに三角形ができません。角の数を多くするか、「すきまの角」をえらんでください`);
    return { n, m, pos, ask, g };
  },
  fig: (p) => angleScene(combFig(p)),
  text: (p) => `${reg(p.n)}の${p.pos === 'out' ? '外' : '内'}がわに${reg(p.m)}をかいた図の角`,
  ask: (p) => ({ text: `#a{${reg(p.n)}}の${p.pos === 'out' ? '外' : '内'}がわに、1つの辺をいっしょに使って #c{${reg(p.m)}}をかいた。図の $∠x$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      a = inOf(p.n),
      c = inOf(p.m),
      out = p.pos === 'out',
      base = p.ask === 'base';
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `1つの辺をいっしょに使っているから、2つの正多角形の**辺の長さは、ぜんぶ等しい**`, ...bd.show(combFig(p)) });
    const same = p.n === p.m;
    b.group({
      label: '1つの内角を求める',
      goal: 'それぞれの正多角形の、1つの内角を出す',
      desc: same ? `${reg(p.n)}の1つの内角は ${M(dg(a))}` : `${reg(p.n)}は ${M(col('a', dg(a)))}、${reg(p.m)}は ${M(col('c', dg(c)))}`,
      quiz: chooseVal(`${reg(p.n)}の1つの内角は？`, M(dg(a)), [
        [M(dg(outOf(p.n))), 'それは**外角**。$180°$ からひくと、内角になるよ'],
        [M(dg(inSum(p.n))), 'それは、内角**ぜんぶ**の和だよ'],
        [M(dg(inOf(p.n + 1))), `それは${reg(p.n + 1)}の内角。角の数を、もう一度たしかめよう`],
      ]),
    });
    b.step(inLine(p.n, `#a{${reg(p.n)}の内角}`), { label: `${reg(p.n)}の内角`, desc: `外角 ${M(`360°÷${p.n}=${dg(outOf(p.n))}`)} を、$180°$ からひく`, ...bd.show(combFig(p, { an: same ? true : 1 })), why: whyFast(p.n) });
    if (!same) b.step(inLine(p.m, `#c{${reg(p.m)}の内角}`), { label: `${reg(p.m)}の内角`, desc: `外角 ${M(`360°÷${p.m}=${dg(outOf(p.m))}`)} を、$180°$ からひく`, ...bd.show(combFig(p, { an: true })) });
    const lhs = base ? '#b{"すきまの角"}' : X;
    minus(b, {
      lhs,
      from: out ? { s: '360°', q: Q(360) } : { s: col('a', dg(a)), q: a },
      parts: out
        ? [
            { s: col('a', dg(a)), q: a },
            { s: col('c', dg(c)), q: c },
          ]
        : [{ s: col('c', dg(c)), q: c }],
      label: out ? '1周からひく' : '内角のちがいを見る',
      goal: out ? '1つの頂点のまわり 360° から、2つの内角をひく' : '大きい内角から、小さい内角をひく',
      desc: out ? '1つの頂点のまわりは1周で $360°$。2つの内角をひいた残りが、すきまの角' : '頂点が重なっているから、すきまの角は、2つの内角の**ちがい**',
      q: base ? 'すきまの角は？' : '$∠x$ の大きさは？',
      ng: [out && num(p.g) !== 180 && num(p.g) - 180 > 0 && [M(dg(qsub(p.g, Q(180)))), '頂点のまわりは、一直線ではなくて1周だよ'], out ? [M(dg(qsub(Q(360), a))), `${reg(p.m)}の内角も、ひくのをわすれずに`] : num(qsub(Q(180), a)) !== num(p.g) && [M(dg(qsub(Q(180), a))), `それは${reg(p.n)}の外角。いまほしいのは、2つの内角のちがいだよ`]],
      end: bd.show(combFig(p, { an: !base, gap: dg(p.g) })),
      why: out
        ? why('なぜ、360° からひくの？', '1つの点のまわりを、ぐるっと1周すると $360°$。角が3つなら、2つが分かれば、のこりも分かる。', [{ fig: angleScene(combFig(p, { an: true })), note: 'いっしょに使っている辺の、上のはしに、角が3つ集まっている' }], `すきまの角は、2つの**外角の和**とも等しい。${M(`${dg(outOf(p.n))}+${dg(outOf(p.m))}=${dg(p.g)}`)}`)
        : why('なぜ、ひき算でいいの？', '2つの内角は、頂点と下の辺が重なっている。重なっている分をとると、すきまだけがのこる。', [{ fig: angleScene(combFig(p, { an: true })), note: '大きい弧が、外がわの正多角形の内角' }]),
    });
    if (!base) return b.done({ answer: M(`∠x=${dg(p.g)}`), check: out ? `すきまの角は、2つの外角の和でも出せる。${M(`${dg(outOf(p.n))}+${dg(outOf(p.m))}=${dg(p.g)}`)} で、同じ` : `外角のちがいでも出せる。${M(`${dg(outOf(p.m))}-${dg(outOf(p.n))}=${dg(p.g)}`)} で、同じ`, doneGoal: GOT });
    const x = qmul(qsub(Q(180), p.g), HALF);
    half(b, bd, combFig(p, { gap: dg(p.g) }), combFig(p, { gap: dg(p.g), x: dg(x) }), p.g, x, 'すきまの角をはさむ2つの辺は、どちらも正多角形の辺で、長さが等しい');
    return b.done({ answer: M(`∠x=${dg(x)}`), check: `三角形の3つの角をたすと、${M(`${dg(x)}+${dg(x)}+${dg(p.g)}=180°`)}`, doneGoal: GOT });
  },
  make: (t) => {
    const ask = t.pick(['gap', 'base', 'base']);
    if (t.chance(0.5)) {
      const [n, m] = t.pick([[4, 3], [5, 3], [5, 4], [6, 3], [6, 4], [6, 5], [8, 3], [8, 4], [8, 6], [9, 4], [10, 5], [9, 3], [10, 8], [9, 6]]);
      return vals('comb', [n, m], ['in', ask]);
    }
    const n = t.pick([5, 5, 6, 8, 9, 10]),
      m = t.pick(n === 6 ? [4, 5, 8] : [4, 5, 6, 3, 8]); // 正六角形と正三角形は、すきまがちょうど 180° で、見ただけで分かってしまう
    return vals('comb', [n, m], ['out', num(outOf(n)) + num(outOf(m)) >= 180 ? 'gap' : ask]);
  },
};
/** 二等辺三角形の、残りの2つの等しい角（180° − 頂角）÷2 */
function half(b: Builder, bd: Board, f0: FigSpec, f1: FigSpec, top: Rat, x: Rat, reason: string, lhs = X, name = '$∠x$'): void {
  b.group({
    label: '二等辺三角形を使う',
    goal: 'のこりの2つの角が等しいことを使う',
    desc: `2つの辺が等しいから、のこりの2つの角も等しい。$180°$ から ${M(dg(top))} をひいて、2 でわる`,
    quiz: chooseVal(`${name} を求める式は？`, `$(180°-${dg(top)})÷2$`, [
      [`$180°-${dg(top)}$`, 'それは、のこりの角**2つ分**だよ。1つ分にするには？'],
      [`$180°-${dg(top)}÷2$`, '先に $180°$ からひいて、のこりを2つに分けよう'],
      num(top) !== 120 && [`$${dg(top)}÷2$`, `${M(dg(top))} は、等しい2つの角とは**べつの角**。のこりは何度かな？`],
    ]),
  });
  b.step(eq(lhs, `(180°-${dg(top)})÷2`), { label: '2つに分ける', desc: `${reason}。のこりの角を、2つに等しく分ける`, ...bd.show(f0), why: whyIso(reason) });
  b.step(eq(lhs, dg(x)), { label: '計算する', desc: `${M(`180°-${dg(top)}=${dg(qsub(Q(180), top))}`)}。2 でわって ${M(dg(x))}`, ...bd.show(f1) });
}

/* ======== 正多角形の対角線 ======== */

interface C2 {
  n: number;
  ask: 'c' | 'b' | 'p';
}
interface PG {
  ps: P2[];
  A: P2;
  B: P2;
  C: P2;
  D: P2;
  P: P2;
  h: number;
  /** A から D のまわりだけを、大きくかいているか */
  cut: boolean;
}
/** 角が多いと、AC と BD のまわりがせまくて見えないので、そこだけを大きくかく */
const CUT = 7;
function pdGeo(n: number): PG {
  const cut = n >= CUT,
    h = cut ? 178 : H;
  const raw = regPts(n, { x0: 60, y0: 30, x1: 283, y1: H - 26 });
  const f = cut ? fitFn([raw[n - 2], raw[n - 1], raw[0], raw[1]], { x0: 56, y0: 34, x1: 287, y1: h - 40 }) : (p: P2): P2 => p;
  const v = raw.map(f);
  const [A, B, C, D] = [v[n - 2], v[n - 1], v[0], v[1]];
  return { ps: v, A, B, C, D, P: meet(A, C, B, D)!, h, cut };
}
function pdFig(p: C2, o: { hi?: boolean; c?: string; x?: string; db?: string; tri?: 'abc' | 'pbc' } = {}): FigSpec {
  const g = pdGeo(p.n),
    { ps, A, B, C, D, P } = g,
    n = p.n;
  const nm = ps.map((q, i): NameSpec => ({ p: q, v: 'ABCDEFGHIJ'[(i + 2) % n], from: centroid(ps) })).filter((_, i) => !g.cut || (i + 2) % n < 4);
  /* A と D の先の辺は、はじめだけを点線でかく（まだ続いていることが分かるように） */
  const stub = (id: string, a: P2, b: P2): LineSpec => ({ id, a, b: polar(a, 34, dirOf(a, b)), dash: true, o: 0.5 });
  const sides: LineSpec[] = g.cut ? [...sidesOf(ps).filter((_, i) => (i + 2) % n < 3), stub('za', A, ps[n - 3]), stub('zd', D, ps[2])] : sidesOf(ps);
  const xw = p.ask === 'c' ? wedge(A, C, B) : p.ask === 'b' ? wedge(A, B, D) : wedge(A, P, B);
  return {
    h: g.h,
    back: [...(o.tri === 'abc' ? [poly('tr', [A, B, C], { pen: 'a', fill: 0.16, line: false })] : o.tri === 'pbc' ? [poly('tr', [P, B, C], { pen: 'b', fill: 0.18, line: false })] : [])],
    lines: [...sides, { id: 'ac', a: A, b: C, pen: 'b', w: 2.2 }, ...(p.ask !== 'c' ? [{ id: 'bd', a: B, b: D, pen: 'b', w: 2.2 } as LineSpec] : [])],
    names: [...nm, ...(p.ask === 'p' ? [{ p: P, v: 'P' }] : [])],
    angs: [
      ...(o.hi ? [an('in', wedge(A, B, C), dg(inOf(n)), 'a', p.ask === 'b' ? { r: 56, span: true } : { r: 20 })] : []),
      ...(o.c !== undefined && p.ask !== 'c' ? [an('c', wedge(A, C, B), o.c, 'c', { r: 30 })] : []),
      ...(o.db !== undefined ? [an('db', wedge(D, B, C), o.db, 'c', { r: 30 })] : []),
      an('x', xw, o.x ?? 'x', 'e', p.ask === 'p' ? { r: 18 } : { r: 28 }),
    ],
    alt: `${reg(n)} ${'ABCDEFGHIJ'.slice(0, n)} に、対角線 AC${p.ask !== 'c' ? ' と BD' : ''} をひいた図${g.cut ? '（A から D のまわりだけ）' : ''}。${p.ask === 'c' ? '∠ACB' : p.ask === 'b' ? '∠ABD' : 'AC と BD の交点 P の、∠APB'} が x`,
  };
}
const PQ: Record<C2['ask'], string> = { c: '∠ACB', b: '∠ABD', p: '∠APB' };
export const pdiag: Sub<C2> = {
  kind: {
    k: 'pdiag',
    name: '対角線の角',
    group: '組み合わせ',
    sub: '正多角形の対角線がつくる角',
    form: '正 {0} 角形 ABCD… の\n対角線 AC、BD がつくる角\n{a} の大きさは？',
    f: [gonField('角の数')],
    o: [
      {
        name: '求める角',
        items: [
          { v: 'c', t: '∠ACB' },
          { v: 'b', t: '∠ABD' },
          { v: 'p', t: '∠APB（交点 P）' },
        ],
      },
    ],
    ex: [vals('pdiag', [5], ['c']), vals('pdiag', [6], ['b']), vals('pdiag', [5], ['p'])],
    note: '4 から 10 まで。$A$、$B$、$C$、$D$ は、となりあう4つの頂点',
  },
  read(v) {
    const n = rGon(v, 0, '角の数', 10);
    if (n === 3) throw new UserError('正三角形には、対角線がありません。4 以上にしてください');
    return { n, ask: rOpt(v, 0, ['c', 'b', 'p']) };
  },
  fig: (p) => angleScene(pdFig(p)),
  text: (p) => `${reg(p.n)}の対角線がつくる角 ${PQ[p.ask]}`,
  ask: (p) => ({ text: `図の${reg(p.n)}で、${p.ask === 'c' ? '対角線 $AC$ をひいた' : `対角線 $AC$ と $BD$ をひいた${p.ask === 'p' ? '。その交点を $P$ とする' : ''}`}。\n$∠x$（${M(PQ[p.ask])}）の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const { n } = p,
      b = steps(),
      bd = new Board(),
      i = inOf(n),
      c = Q(180, n);
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `${reg(n)}だから、辺の長さも、内角の大きさも、ぜんぶ等しい${n >= CUT ? '（図は、$A$ から $D$ のまわりだけ）' : ''}`, ...bd.show(pdFig(p)) });
    b.add(inLine(n, '#a{∠ABC}'), {
      label: '1つの内角を求める',
      goal: `まず、${reg(n)}の1つの内角を出す`,
      desc: `外角 ${M(`360°÷${n}=${dg(outOf(n))}`)} を、$180°$ からひく`,
      ...bd.show(pdFig(p, { hi: true })),
      quiz: chooseVal(`${reg(n)}の1つの内角は？`, M(dg(i)), [
        [M(dg(outOf(n))), 'それは**外角**。$180°$ からひくと、内角になるよ'],
        [M(dg(inSum(n))), 'それは、内角**ぜんぶ**の和だよ'],
        [M(dg(inOf(n + 1))), `それは${reg(n + 1)}の内角。角の数を、もう一度たしかめよう`],
      ]),
      why: whyFast(n),
    });
    const isC = p.ask === 'c';
    half(b, bd, pdFig(p, { hi: true, tri: 'abc' }), pdFig(p, { hi: true, tri: 'abc', c: dg(c), ...(isC ? { x: dg(c) } : {}) }), i, c, '三角形 $ABC$ で、$AB$ と $BC$ は正多角形の辺だから、長さが等しい', isC ? X : '#c{∠ACB}', isC ? '$∠x$' : '$∠ACB$');
    if (isC) return b.done({ answer: M(`∠x=${dg(c)}`), check: `三角形 $ABC$ の角をたすと、${M(`${dg(i)}+${dg(c)}+${dg(c)}=180°`)}`, doneGoal: GOT });
    b.add(eq('#c{∠DBC}', dg(c)), {
      label: '同じ形の三角形を見る',
      goal: '対角線 BD がつくる三角形も調べる',
      desc: '三角形 $BCD$ は、三角形 $ABC$ と**同じ形・同じ大きさ**。だから、$∠DBC$ も同じ',
      ...bd.show(pdFig(p, { hi: p.ask === 'b', c: dg(c), db: dg(c) })),
      why: why('なぜ、同じ形なの？', '正多角形は、1つ分まわすと、ぴったり重なる。三角形 $ABC$ をまわすと、三角形 $BCD$ に重なる。', [{ fig: angleScene({ ...pdFig(p), back: [poly('u', [pdGeo(n).A, pdGeo(n).B, pdGeo(n).C], { pen: 'a', fill: 0.2, line: false }), poly('v', [pdGeo(n).B, pdGeo(n).C, pdGeo(n).D], { pen: 'c', fill: 0.2, line: false })], angs: [] }), note: '青の三角形と、緑の三角形' }]),
    });
    if (p.ask === 'b') {
      const x = qsub(i, c);
      minus(b, {
        lhs: X,
        from: { s: col('a', dg(i)), q: i },
        parts: [{ s: col('c', dg(c)), q: c }],
        label: '内角からひく',
        goal: '内角 ∠ABC から、∠DBC をひく',
        desc: '$∠ABC$ を、$BD$ が2つに分けている。$∠DBC$ をひいた残りが $#e{∠x}$',
        ng: [[M(dg(i)), 'それは $∠ABC$ ぜんぶ。$∠x$ は、そのうちの $BD$ から $BA$ までだよ']],
        end: bd.show(pdFig(p, { db: dg(c), x: dg(x) })),
      });
      return b.done({ answer: M(`∠x=${dg(x)}`), check: `$∠x$ と $∠DBC$ をたすと、${M(`${dg(x)}+${dg(c)}=${dg(i)}`)}。1つの内角にもどる`, doneGoal: GOT });
    }
    const x = qmul(c, Q(2));
    b.group({
      label: '外角のきまりを使う',
      goal: '三角形 PBC の外角として求める',
      desc: '$∠APB$ は、三角形 $PBC$ の **外角**。となり合わない2つの内角の和になる',
      quiz: quiz('$∠APB$ は、三角形 $PBC$ の何にあたる？', '外角', [
        ['内角', '三角形 $PBC$ の中の角は、$∠BPC$ のほうだよ'],
        ['対頂角', '対頂角は、向かいあう角。$∠APB$ は、$∠BPC$ の**となり**にあるよ'],
      ]),
    });
    b.step(eq(X, `#c{∠PBC}+#c{∠PCB}`), { label: '外角のきまりを使う', desc: '$∠x$ は、三角形 $PBC$ の外角。はなれた2つの内角の和', ...bd.show(pdFig(p, { c: dg(c), db: dg(c), tri: 'pbc' })), why: why('ほかの求め方はあるの？', '三角形 $PBC$ の内角の和からでも求められる。', [{ lines: [eq('∠BPC', `180°-${dg(c)}×2=${dg(i)}`), eq(X, `180°-${dg(i)}=${dg(x)}`)], note: '外角のきまりを使うと、たし算1回ですむ' }]) });
    b.step(eq(X, `${dg(c)}+${dg(c)}=${dg(x)}`), { label: '計算する', desc: M(`${dg(c)}+${dg(c)}=${dg(x)}`), ...bd.show(pdFig(p, { c: dg(c), db: dg(c), x: dg(x), tri: 'pbc' })) });
    return b.done({ answer: M(`∠x=${dg(x)}`), check: `となりの $∠BPC$ は、三角形 $PBC$ から ${M(`180°-${dg(c)}-${dg(c)}=${dg(i)}`)}。たすと一直線で、${M(`${dg(x)}+${dg(i)}=180°`)}`, doneGoal: GOT });
  },
  make: (t) => vals('pdiag', [t.pick([5, 5, 6, 6, 8, 9, 10])], [t.pick(['c', 'b', 'p'])]),
};

/* ======== 四角形と、2つの角の二等分線 ======== */

interface C3 {
  a: Rat;
  d: Rat;
}
function bisGeo(p: C3): { ps: P2[]; P: P2; s: number } {
  const s = 360 - num(p.a) - num(p.d),
    k = Math.min(9, s / 2 - 30, 150 - s / 2);
  /* 順に C（右下）、D（右上）、A（左上）、B（左下）。どの辺も1つの円にさわる形なので、二等分線は、その円の中心で交わる */
  const raw = tanGon([180 - (s / 2 - k), 180 - num(p.d), 180 - num(p.a), 180 - (s / 2 + k)]);
  const f = fitFn(raw, { x0: 50, y0: 28, x1: 293, y1: H - 26 });
  return { ps: raw.map(f), P: f([0, 0]), s };
}
function bisFig(p: C3, o: { x?: string; tri?: boolean; all?: string; pale?: boolean } = {}): FigSpec {
  const { ps, P } = bisGeo(p),
    [C, , , B] = ps,
    g = centroid(ps);
  const wb = innerW(ps, 3),
    wc = innerW(ps, 0);
  const dimmed = o.pale ? { o: 0.35 } : {};
  return {
    h: H,
    back: o.tri ? [poly('tr', [P, B, C], { pen: 'b', fill: 0.16, line: false })] : [],
    lines: [...sidesOf(ps), { id: 'pb', a: B, b: P, pen: 'b', w: 2.2 }, { id: 'pc', a: C, b: P, pen: 'b', w: 2.2 }],
    names: [...ps.map((q, i): NameSpec => ({ p: q, v: 'CDAB'[i], from: g })), { p: P, v: 'P', from: [P[0], P[1] - 20] }],
    angs: [
      an('a', innerW(ps, 2), dg(p.a), 'a', dimmed),
      an('d', innerW(ps, 1), dg(p.d), 'c', dimmed),
      an('b1', partW(wb, 0, 0.5), '○', 'd', { r: 26 }),
      an('b2', partW(wb, 0.5, 1), '○', 'd', { r: 26, ...(o.tri ? { o: 0.35 } : {}) }),
      an('c1', partW(wc, 0.5, 1), '●', 'b', { r: 26 }),
      an('c2', partW(wc, 0, 0.5), '●', 'b', { r: 26, ...(o.tri ? { o: 0.35 } : {}) }),
      an('x', wedge(B, P, C), o.x ?? 'x', 'e', { r: 22 }),
    ],
    alt: `四角形 ABCD。∠A が ${dt(p.a)}、∠D が ${dt(p.d)}。∠B と ∠C の二等分線が点 P で交わり、∠BPC が x`,
  };
}
export const bisq: Sub<C3> = {
  kind: {
    k: 'bisq',
    name: '四角形と二等分線',
    group: '組み合わせ',
    sub: '2つの角の二等分線がつくる角',
    form: '四角形 ABCD で、\n∠A＝ {0}°、∠D＝ {1}°。\n∠B と ∠C の二等分線の交点を P とするとき、∠BPC は？',
    f: [angField('∠A'), angField('∠D')],
    ex: [vals('bisq', [110, 90]), vals('bisq', [120, 100]), vals('bisq', [85, 125])],
    note: '○ が2つで ∠B、● が2つで ∠C。○ と ● は、べつべつには分からない',
  },
  read(v) {
    const a = rAng(v, 0, '∠A', 40, 160),
      d = rAng(v, 1, '∠D', 40, 160),
      s = num(sumQ(a, d));
    if (s > 290) throw new UserError(`∠A と ∠D の和が ${dt(sumQ(a, d))} で、のこりの2つの角が小さくなりすぎます。和を 290° までにしてください`);
    if (s < 80) throw new UserError('∠A と ∠D の和が小さくて、図がつぶれてしまいます。和を 80° からにしてください');
    return { a, d };
  },
  fig: (p) => angleScene(bisFig(p)),
  text: (p) => `四角形の二等分線の角：∠A＝${dt(p.a)}、∠D＝${dt(p.d)}`,
  ask: (p) => ({ text: `四角形 $ABCD$ で、${M(`∠A=${dg(p.a)}`)}、${M(`∠D=${dg(p.d)}`)}。\n$∠B$ と $∠C$ の二等分線の交点を $P$ とするとき、$∠x$（$∠BPC$）の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      A = col('a', dg(p.a)),
      D = col('c', dg(p.d)),
      ad = sumQ(p.a, p.d),
      bc = qsub(Q(360), ad),
      h = qmul(bc, HALF),
      x = qsub(Q(180), h);
    const O = '#d{"○"}',
      K = '#b{"●"}';
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `二等分線だから、${M(O)} どうし、${M(K)} どうしが等しい。${M(O)} と ${M(K)} の**和**が分かればよい`, ...bd.show(bisFig(p)) });
    minus(b, {
      lhs: '∠B+∠C',
      from: { s: '360°', q: Q(360) },
      parts: [
        { s: A, q: p.a },
        { s: D, q: p.d },
      ],
      label: '四角形の和からひく',
      goal: '∠B と ∠C の和を求める',
      desc: '四角形の内角の和は $360°$。$∠B$ と $∠C$ は、合わせた大きさなら分かる',
      q: '$∠B+∠C$ は？',
      ng: [num(ad) < 180 && [M(dg(qsub(Q(180), ad))), '$180°$ は、三角形の内角の和。四角形では？']],
      why: whyTimes(4),
    });
    b.group({
      label: '半分にする',
      goal: '○ と ● 1つずつの和を求める',
      desc: `${M(O)} 2つと ${M(K)} 2つで ${M(dg(bc))}。1つずつの和は、その半分`,
      quiz: chooseVal('$"○"+"●"$ は？', M(dg(h)), [
        [M(dg(bc)), `それは、${M(O)} が2つ、${M(K)} が2つの和だよ`],
        [M(dg(Q(bc.n, bc.d * 4))), `${M(O)} 1つと ${M(K)} 1つの**組**が、いくつ分あるかな？`],
      ]),
    });
    b.step(eq(`${O}+${K}`, `${dg(bc)}÷2`), { label: '2 でわる', desc: `${M(O)} 2つと ${M(K)} 2つで ${M(dg(bc))}。だから、2 でわる`, ...bd.show(bisFig(p, { pale: true })), why: why('○ や ● の大きさは、分からなくていいの？', 'べつべつの大きさは、決まらない。でも、三角形 $PBC$ で使うのは**和だけ**だから、だいじょうぶ。', [{ lines: [eq('"○"×2+"●"×2', dg(bc)), eq('("○"+"●")×2', dg(bc)), eq('"○"+"●"', dg(h))], note: '○ と ● を、1つずつの組にして考える' }]) });
    b.step(eq(`${O}+${K}`, dg(h)), { label: '計算する', desc: M(`${dg(bc)}÷2=${dg(h)}`) });
    minus(b, {
      lhs: X,
      from: { s: '180°', q: Q(180) },
      parts: [{ s: `(${O}+${K})`, q: h }],
      label: '三角形 PBC を見る',
      goal: '三角形 PBC の内角の和からひく',
      desc: `三角形 $PBC$ の角は、${M(O)} と ${M(K)} と ${M(X)}。和は $180°$`,
      ng: [[M(dg(h)), `それは、${M(O)} と ${M(K)} の和。三角形の、のこりの角は？`], num(qsub(Q(360), h)) < 180 && [M(dg(qsub(Q(360), h))), '三角形の内角の和は、何度だったかな？']],
      first: bd.show(bisFig(p, { tri: true, pale: true })),
      end: bd.show(bisFig(p, { tri: true, pale: true, x: dg(x) })),
      why: whyTri(),
    });
    return b.done({ answer: M(`∠x=${dg(x)}`), check: `この図の $∠x$ は、いつも $∠A$ と $∠D$ の和の半分になる。${M(`(${dg(p.a)}+${dg(p.d)})÷2=${dg(x)}`)} で合っている`, doneGoal: GOT });
  },
  make: (t) => {
    const a = t.ri(14, 26) * 5;
    return vals('bisq', [a, t.ri(Math.max(12, 29 - a / 5), Math.min(27, 50 - a / 5)) * 5]);
  },
};

/* ======== 三角形の3等分線 ======== */

interface C4 {
  a: Rat;
  k: 1 | 2;
}
/** ∠A がこれより小さいと、下の辺が短くて ○ と ● が入らない。図だけ、∠A を少し大きくかく */
const THIN = 46;
function triGeo(p: C4): { ps: P2[]; P: P2; Qf: P2 } {
  const s = 180 - Math.max(THIN, num(p.a)),
    B = s / 2 + 6,
    C = s / 2 - 6;
  const raw = triAngles(B, C, 10) as P2[];
  const f = fitFn(raw, { x0: 36, y0: 26, x1: 307, y1: H - 26 });
  const [A, B1, C1] = raw.map(f);
  const at = (t: number): P2 => meet(B1, polar(B1, 10, B * t), C1, polar(C1, 10, 180 - C * t))!;
  return { ps: [A, B1, C1], P: at(1 / 3), Qf: at(2 / 3) };
}
function tri3Fig(p: C4, o: { x?: string; tri?: boolean; pale?: boolean } = {}): FigSpec {
  const { ps, P, Qf } = triGeo(p),
    [A, B, C] = ps,
    T = p.k === 1 ? P : Qf,
    U = p.k === 1 ? Qf : P;
  const wb = innerW(ps, 1),
    wc = innerW(ps, 2);
  /* ○ と ● は、かならず自分の角の中に書く（外に出ると、べつの角に見える）。せまい角ほど、頂点からはなす */
  const base = Math.hypot(B[0] - C[0], B[1] - C[1]);
  const part = (id: string, w: typeof wb, i: number, s: string, pen: 'd' | 'b', used: boolean): AngSpec => an(id, partW(w, i / 3, (i + 1) / 3), s, pen, { r: 24, at: { d: Math.min(base * 0.4, Math.max(36, 8.5 / Math.tan(((w.a1 - w.a0) * Math.PI) / 1080))) }, fill: 0.35, ...(o.tri && !used ? { o: 0.35 } : {}) });
  return {
    h: H,
    back: o.tri ? [poly('tr', [T, B, C], { pen: 'b', fill: 0.16, line: false })] : [],
    lines: [...sidesOf(ps), { id: 'pb', a: B, b: T, pen: 'b', w: 2.4 }, { id: 'pc', a: C, b: T, pen: 'b', w: 2.4 }, { id: 'qb', a: B, b: U, pen: 'g', w: 1.6, o: 0.7 }, { id: 'qc', a: C, b: U, pen: 'g', w: 1.6, o: 0.7 }],
    names: [
      { p: A, v: 'A', from: centroid(ps) },
      { p: B, v: 'B', from: centroid(ps) },
      { p: C, v: 'C', from: centroid(ps) },
      { p: T, v: 'P', from: [T[0], T[1] - 20] },
    ],
    angs: [
      an('a', innerW(ps, 0), dg(p.a), 'a', o.pale ? { o: 0.4 } : {}),
      /* B は、右の辺 BC から数えて 0、1、2。C は、BC が最後なので、反対から数える */
      ...[0, 1, 2].map((i) => part(`b${i}`, wb, i, '○', 'd', i < p.k)),
      ...[0, 1, 2].map((i) => part(`c${i}`, wc, 2 - i, '●', 'b', i < p.k)),
      an('x', wedge(B, T, C), o.x ?? 'x', 'e', { r: 20 }),
    ],
    alt: `三角形 ABC。∠A が ${dt(p.a)}。∠B と ∠C をそれぞれ3等分した線の、BC に${p.k === 1 ? '近い' : '遠い'}ほうどうしが点 P で交わり、∠BPC が x`,
  };
}
export const tri3: Sub<C4> = {
  kind: {
    k: 'tri3',
    name: '3等分した線',
    group: '組み合わせ',
    sub: '三角形の角を3等分した線の角',
    form: '三角形 ABC で、∠A＝ {0}°。\n∠B、∠C をそれぞれ3等分した線のうち、\nBC に {a} どうしの交点を P とするとき、∠BPC は？',
    f: [angField('∠A')],
    o: [
      {
        name: '使う線',
        items: [
          { v: 'near', t: '近いほう' },
          { v: 'far', t: '遠いほう' },
        ],
      },
    ],
    ex: [vals('tri3', [60], ['near']), vals('tri3', [75], ['far']), vals('tri3', [48], ['far'])],
    note: '○ が3つで ∠B、● が3つで ∠C',
  },
  read: (v) => ({ a: rAng(v, 0, '∠A', 20, 120), k: rOpt(v, 0, ['near', 'far']) === 'near' ? 1 : 2 }),
  fig: (p) => angleScene(tri3Fig(p)),
  text: (p) => `三角形の3等分線の角：∠A＝${dt(p.a)}（${p.k === 1 ? '近い' : '遠い'}ほう）`,
  ask: (p) => ({ text: `三角形 $ABC$ で、${M(`∠A=${dg(p.a)}`)}。$∠B$ と $∠C$ を、それぞれ3等分した線をひき、$BC$ に${p.k === 1 ? '**近い**' : '**遠い**'}ほうどうしの交点を $P$ とする。$∠x$（$∠BPC$）の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      A = col('a', dg(p.a)),
      bc = qsub(Q(180), p.a),
      one = qdiv(bc, Q(3)),
      use = qmul(one, Q(p.k)),
      x = qsub(Q(180), use);
    const S1 = '#d{"○"}+#b{"●"}',
      two = p.k === 2,
      SU = two ? `(${S1})×2` : S1;
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `${M('#d{"○"}')} が3つで $∠B$、${M('#b{"●"}')} が3つで $∠C$。べつべつの大きさは分からないから、**和**で考える${num(p.a) < THIN ? '（図は、見やすいように少し広くかいてある）' : ''}`, ...bd.show(tri3Fig(p)) });
    minus(b, {
      lhs: '∠B+∠C',
      from: { s: '180°', q: Q(180) },
      parts: [{ s: A, q: p.a }],
      label: '∠B と ∠C の和を出す',
      goal: '三角形 ABC の内角の和から、∠A をひく',
      desc: '三角形 $ABC$ の内角の和は $180°$。$∠A$ をひくと、$∠B$ と $∠C$ の和',
      q: '$∠B+∠C$ は？',
      ng: [[M(dg(p.a)), 'それは $∠A$。のこりの2つの和を求めよう']],
      why: whyTri(),
    });
    b.group({
      label: '3 でわる',
      goal: '○ と ● 1つずつの和を求める',
      desc: `${M('#d{"○"}')} 3つと ${M('#b{"●"}')} 3つで ${M(dg(bc))}。1つずつの和は、それを 3 でわる`,
      quiz: chooseVal('$"○"+"●"$ は？', M(dg(one)), [
        [M(dg(bc)), 'それは、○ が3つ、● が3つの和だよ'],
        [M(dg(qmul(bc, HALF))), '**3**等分だよ。いくつの組に分かれる？'],
        [M(dg(qmul(bc, Q(1, 6)))), '○ 1つと ● 1つの**組**が、いくつ分あるかな？'],
      ]),
    });
    b.step(eq(S1, `${dg(bc)}÷3`), { label: '3 でわる', desc: `${M('#d{"○"}')} と ${M('#b{"●"}')} の組が、3つ分ある`, ...bd.show(tri3Fig(p, { pale: true })), why: why('なぜ、3 でわるの？', '○ が3つ、● が3つを、「○ と ● 1つずつ」の組にすると、ちょうど**3組**になる。', [{ lines: [eq('"○"×3+"●"×3', dg(bc)), eq('("○"+"●")×3', dg(bc)), eq('"○"+"●"', dg(one))] }]) });
    b.step(eq(S1, dg(one)), { label: '計算する', desc: M(`${dg(bc)}÷3=${dg(one)}`) });
    if (two)
      b.add(eq(SU, `${dg(one)}×2=${dg(use)}`), {
        label: '2つ分にする',
        goal: '三角形 PBC に入っている分をたす',
        desc: '遠いほうの線だから、三角形 $PBC$ の中には、○ が2つ、● が2つ入っている',
        ...bd.show(tri3Fig(p, { tri: true, pale: true })),
        quiz: quiz('三角形 $PBC$ の中に、○ と ● はいくつずつある？', '2つずつ', [
          ['1つずつ', 'それは、$BC$ に**近い**ほうの線のとき。色のついた三角形を見てみよう'],
          ['3つずつ', '3つずつなら、三角形 $ABC$ ぜんぶの $∠B$ と $∠C$ だよ'],
        ]),
      });
    minus(b, {
      lhs: X,
      from: { s: '180°', q: Q(180) },
      parts: [{ s: two ? dg(use) : `(${S1})`, q: use }],
      label: '三角形 PBC を見る',
      goal: '三角形 PBC の内角の和からひく',
      desc: `三角形 $PBC$ の、下の2つの角の和は ${M(dg(use))}`,
      ng: [two && [M(dg(qsub(Q(180), one))), '三角形 $PBC$ の中には、○ も ● も2つずつあるよ'], [M(dg(use)), 'それは、下の2つの角の和。のこりの角は？'], !two && [M(dg(qsub(Q(180), qmul(one, Q(2))))), 'それは、$BC$ に遠いほうの線のとき。○ と ● は、1つずつだよ']],
      first: bd.show(tri3Fig(p, { tri: true, pale: true })),
      end: bd.show(tri3Fig(p, { tri: true, pale: true, x: dg(x) })),
    });
    return b.done({ answer: M(`∠x=${dg(x)}`), check: `たとえば $∠B$ と $∠C$ が等しいとすると、どちらも ${M(dg(qmul(bc, HALF)))}。その3分の${p.k}は ${M(dg(qmul(use, HALF)))} で、${M(`180°-${dg(qmul(use, HALF))}×2=${dg(x)}`)}`, doneGoal: GOT });
  },
  make: (t) => vals('tri3', [t.ri(10, 34) * 3], [t.pick(['near', 'far'])]),
};

/* ======== 穴のあいた多角形 ======== */

interface C5 {
  n: number;
  m: number;
}
function holeFig(p: C5, o: { st?: 0 | 1 | 2 } = {}): FigSpec {
  const h = 226,
    P = ring(p.n, { x0: 34, y0: 14, x1: 309, y1: h - 14 }),
    c = centroid(P),
    I = ring(p.m, { x0: c[0] - 52, y0: c[1] - 36, x1: c[0] + 52, y1: c[1] + 36 });
  const st = o.st ?? 0;
  const outer = P.map((_, i) => an(`o${i}`, innerW(P, i), '', 'a', { r: 22, fill: 0.45, ...(st === 2 ? { o: 0.35 } : {}) }));
  const inner = I.map((q, i) => {
    const w = innerW(I, i);
    return an(`i${i}`, dirW(q, w.a1, w.a0 + 360), '', 'c', { r: 15, fill: 0.45, ...(st === 1 ? { o: 0.35 } : {}) });
  });
  return {
    h,
    back: [poly('pa', P, { pen: 'a', fill: 0.1, line: false }), poly('ho', I, { pen: 'g', fill: 0.35, line: false })],
    lines: [...sidesOf(P), ...sidesOf(I, {}, 'h')],
    angs: [...outer, ...inner],
    els: [txt('hole', centroid(I), '"穴"', { pen: 'k', size: 15 })],
    alt: `${gon(p.n)}の中に、${gon(p.m)}の穴があいた図。色のついた所の角に印`,
  };
}
export const hole: Sub<C5> = {
  kind: {
    k: 'hole',
    name: '穴のあいた形',
    group: '組み合わせ',
    sub: '穴のまわりの角もふくめた和',
    form: '{0} 角形に、{1} 角形の穴があいている。\n色のついた所の角の和は？',
    f: [gonField('外の角の数'), gonField('穴の角の数')],
    ex: [vals('hole', [5, 3]), vals('hole', [4, 4]), vals('hole', [6, 4])],
    note: '外は 3 から 10 まで、穴は 3 から 6 まで。穴のまわりの角は、色のついた所の側の角',
  },
  read: (v) => ({ n: rGon(v, 0, '外の角の数', 10), m: rGon(v, 1, '穴の角の数', 6, '穴の角の数は、6 までにしてください（それより多いと、図の印が重なって見えません）') }),
  fig: (p) => angleScene(holeFig(p)),
  text: (p) => `${gon(p.m)}の穴があいた${gon(p.n)}の、角の和`,
  ask: (p) => ({ text: `${gon(p.n)}に、${gon(p.m)}の**穴**があいている。色のついた所の、印をつけた角の和を求めよう。` }),
  start: () => '印をつけた角の和を求める',
  solve(p) {
    const { n, m } = p,
      b = steps(),
      bd = new Board();
    const O = '#a{"外の角"}',
      I = '#c{"穴のまわりの角"}',
      so = inSum(n),
      full = 360 * m,
      si = full - inSum(m),
      all = so + si;
    b.start(eq('角の和', '"？"'), { label: '問題の図', goal: '印をつけた角の和を求める', desc: `${M('#a{"青"}')} は外の${gon(n)}の内角、${M('#c{"緑"}')} は穴のまわりの、**穴でないほう**の角`, ...bd.show(holeFig(p)) });
    b.add(eq(O, `180°×(${n}-2)=${so}°`), {
      label: '外の角をたす',
      goal: `外がわの${gon(n)}の内角の和を求める`,
      desc: `青い角は、${gon(n)}の内角。和は ${M(`${so}°`)}`,
      ...bd.show(holeFig(p, { st: 1 })),
      quiz: chooseVal('青い角の和は？', `$180°×(${n}-2)$`, [
        [`$180°×${n}$`, `${gon(n)}は、対角線でいくつの三角形に分かれる？`],
        [`$180°×(${n}+2)$`, '三角形の数は、角の数より多い？ 少ない？'],
      ]),
      why: whyTimes(n),
    });
    b.group({
      label: '穴のまわりの角をたす',
      goal: '1周から、穴の内角をひく',
      desc: `穴の頂点のまわりは、どれも1周で $360°$。そこから、穴の${gon(m)}の内角をひく`,
      quiz: chooseVal('緑の角の和を求める式は？', `$360°×${m}-180°×(${m}-2)$`, [
        [`$180°×(${m}-2)$`, `それは、穴の**内がわ**の角の和。色のついた所の角は、どちら側？`],
        [`$360°×${m}$`, 'そこには、穴の内がわの角もふくまれているよ'],
        [`$180°×${m}-180°×(${m}-2)$`, '1つの頂点のまわりは、一直線ではなくて、ぐるっと1周だよ'],
      ]),
    });
    b.step(eq(I, `360°×${m}-180°×(${m}-2)`), {
      label: '1周からひく',
      desc: `1周が ${tu(m)}分から、穴の${gon(m)}の内角の和をひく`,
      ...bd.show(holeFig(p, { st: 2 })),
      why: why('なぜ、360° からひくの？', '穴の1つの頂点に集まる角は、**穴の内がわの角**と、**色のついた所の角**の2つ。合わせると1周になる。', [
        {
          fig: angleScene({
            h: 150,
            back: [poly('z', [[171, 60], [236, 120], [106, 120]], { pen: 'g', fill: 0.3, line: false })],
            lines: [
              { id: 'p', a: [171, 60], b: [236, 120] },
              { id: 'q', a: [171, 60], b: [106, 120] },
            ],
            angs: [an('in', wedge([236, 120], [171, 60], [106, 120]), '穴', 'g', { r: 24 }), an('ou', dirW([171, 60], dirOf([171, 60], [106, 120]), dirOf([171, 60], [236, 120]) + 360), '', 'c', { r: 30 })],
            alt: '穴の1つの頂点。穴の内がわの角と、外がわの角で1周',
          }),
          note: '灰色が穴。緑の角は、$360°$ から、穴の内がわの角をひいた大きさ',
        },
      ], '穴の**内がわ**の角をたしてしまわないように。'),
    });
    b.step(eq(I, `${si}°`), { label: '計算する', desc: M(`${full}°-${inSum(m)}°=${si}°`) });
    b.add(eq('角の和', `#a{${so}°}+#c{${si}°}=${all}°`), {
      label: '2つの和をたす',
      goal: '青い角と緑の角を合わせる',
      desc: `合わせて ${M(`${all}°`)}`,
      ...bd.show(holeFig(p)),
      quiz: chooseVal('印をつけた角の和は？', `$${all}°$`, [
        [`$${so + inSum(m)}°$`, '穴の内がわの角ではなくて、色のついた所の角をたそう'],
        [`$${so}°$`, 'それは、外の角だけ。穴のまわりの角もあるよ'],
        [`$${all - 360}°$`, 'たし算を、もう一度ていねいにしてみよう'],
      ]),
      why: why('なぜ、穴があると和が大きくなるの？', '穴のまわりの角は、どれも $180°$ より大きい。穴が1つあくと、その分だけ、たす角がふえる。', [{ lines: [eq(O, `180°×${n - 2}`), eq(I, `180°×${m + 2}`), eq('角の和', `180°×${n + m}`)], note: `$180°$ のいくつ分かで見ると、${M(`${n - 2}+${m + 2}=${n + m}`)}` }]),
    });
    return b.done({ answer: `$${all}°$`, check: `外の頂点と穴の頂点を結んで、色のついた所を三角形に分けると、ちょうど ${tu(n + m)}（${M(`${n}+${m}`)}）できる。${M(`180°×${n + m}=${all}°`)} で、同じ`, doneGoal: '角の和が分かった' });
  },
  make: (t) => vals('hole', [t.ri(4, 8), t.ri(3, 5)]),
};
