/* 相似な平面図形：相似比と面積の比、面積の比から相似比、平行な線で切った三角形、フラクタル。 */
import { radd, rdiv, rMx, rmul, rq, rroot, type Rad } from '../../math/radical.ts';
import { rInt, rNum } from '../../kit/vals.ts';
import { backCheck, chooseR, chooseVal, ctr, easyStep, halfLow, LEN, nt, nv, nv2, powStep, Q, qdiv, qmul, qnum, R, ratioOf, rOpt, rRatios, Rt, rVal, steps, unitStep, UserError, vals, vt, vu, vv, why, type Builder, type Job, type Part, type Ratio, type Scene, type Val, type Vals } from './base.ts';
import { canTile, frame, foot, lerpP, mesh, nestFig, pairFig, type Flat, type Leg, type MeshO, type P2 } from './figs.ts';
import { poly, txt, type El } from '../../figure/scene.ts';
import { whyRest, whySq } from './whys.ts';

const FLATS: { v: Flat; t: string }[] = [
  { v: 'tri', t: '三角形' },
  { v: 'rect', t: '長方形' },
  { v: 'pent', t: '正五角形' },
  { v: 'circ', t: '円' },
];
const FT: Record<Flat, string> = { tri: '三角形', rect: '長方形', pent: '正五角形', circ: '円' };
const shapeOpt = (n: number = 4): { name: string; items: { v: string; t: string }[] } => ({ name: '図形', items: FLATS.slice(0, n) });
const G1 = '相似な図形の面積';
const LPQ = '"P の面積":"Q の面積"';
const same11 = (r: Ratio, what: string): void => {
  if (r.n[0] === r.n[1]) throw new UserError(`${what === '相似比' ? '相似比の2つの数' : `P と Q の${what.replace('対応する', '')}`}が同じだと、2つの図形は合同（形も大きさも同じ）になります。ちがう大きさにしてください`);
};
const safe = <T>(f: () => T): T | null => {
  try {
    return f();
  } catch (e) {
    if (e instanceof UserError) return null;
    throw e;
  }
};

/* ---- 相似比と、一方の面積 ---- */
function readArea(v: Vals): Job {
  const shape = rOpt(v, 0, ['tri', 'rect', 'pent', 'circ'] as const),
    who = rOpt(v, 1, ['p', 'q'] as const);
  const r = rRatios(v, [0, 1], '相似比'),
    val = rVal(v.f[2], '面積');
  same11(r, '相似比');
  const [a, b] = r.n,
    P = who === 'p';
  const [n1, n2] = P ? [a * a, b * b] : [b * b, a * a];
  const known = `$${vu(val, 'cm2')}$`,
    [w, x] = P ? ['P', 'Q'] : ['Q', 'P'];
  const V = (g?: string): [string, string] => (P ? [vu(val, 'cm2'), g ?? '"?"'] : [g ?? '"?"', vu(val, 'cm2')]);
  const fig = (o: Partial<Parameters<typeof pairFig>[0]>, g?: string): Scene => pairFig({ a, b, shape, side: [String(a), String(b)], val: V(g), ...o });
  return {
    text: `相似比${Rt(r.raw)}、${w}の面積${vt(val)}cm²→${x}の面積`,
    ask: { text: `相似な2つの${FT[shape]} P、Q があり、相似比は $${R(r.raw)}$。\n${w} の面積が ${known} のとき、${x} の面積を求めよう。` },
    start: `相似比から、${x} の面積を求める`,
    solve() {
      const b0 = steps();
      const first = pairFig({ a, b, shape, side: [R([r.raw[0]]), R([r.raw[1]])], val: V() });
      b0.start([ctr(`"P と Q の相似比"=${R(r.raw)}`)], { label: '問題の図', desc: `相似比は、対応する${shape === 'circ' ? '長さ（半径や直径）' : '辺'}の比。緑の数が、長さの比`, goal: `相似比から、${x} の面積を求める`, fig: first });
      easyStep(b0, r, { L: '"相似比"', name: '相似比', fig: fig({}) });
      powStep(b0, { L: LPQ, a, b, k: 2, what: '面積', figs: [fig({ glow: 'both', tile: true }), fig({ tile: true, tags: [a * a, b * b] })], why: whySq(a, b, shape), rule: canTile(a, b) && shape === 'tri' });
      const got = unitStep(b0, {
        from: { name: `${w} の面積`, n: n1, v: val },
        to: { name: `${x} の面積`, n: n2 },
        unit: 'cm2',
        what: '面積',
        label: `${x} の面積を求める`,
        ng: [[qmul(val.q, P ? Q(b, a) : Q(a, b)), '長さの比で計算しているよ。面積の比を使おう']],
        figs: (s, one, g) =>
          s === 'one'
            ? fig({ tile: true, one: true, tags: [a * a, b * b], top: `"比の1つ分は "${vu(one, 'cm2')}` })
            : fig({ tile: true, tags: [a * a, b * b], hot: P ? 1 : 0 }, vu(g, 'cm2')),
      });
      return b0.done({ answer: `$${vu(got, 'cm2')}$`, check: backCheck(...((P ? [val, got] : [got, val]) as [Val, Val]), [a * a, b * b]), doneGoal: `${x} の面積が求められた！` });
    },
  };
}

/* ---- 対応する辺の長さ → 周の比・面積の比 ---- */
function readSide(v: Vals): Job {
  const shape = rOpt(v, 0, ['tri', 'rect', 'pent'] as const);
  const r = rRatios(v, [0, 1], '辺の長さの比');
  same11(r, '対応する辺の長さ');
  const [a, b] = r.n,
    U = (q: number): string => `${nv(r.raw[q])}'cm'`;
  const fig = (o: Partial<Parameters<typeof pairFig>[0]>): Scene => pairFig({ a, b, shape, side: [U(0), U(1)], ...o });
  return {
    text: `辺が${nt(r.raw[0])}cmと${nt(r.raw[1])}cmの相似な${FT[shape]}の面積比`,
    ask: { text: `相似な2つの${FT[shape]} P、Q の対応する辺の長さは、P が $${U(0)}$、Q が $${U(1)}$。\n周の長さの比と、面積の比を求めよう。` },
    start: '周の長さの比と、面積の比を求める',
    solve() {
      const b0 = steps();
      b0.start([ctr(`"対応する辺："${U(0)}"と"${U(1)}`)], { label: '問題の図', desc: '緑の辺が、対応する辺。まず、相似比を求めよう', goal: '周の長さの比と、面積の比を求める', fig: fig({ glow: 'side' }) });
      b0.add([ctr(`"相似比"=${r.easy ? '' : `${R(r.raw)}=`}${R([a, b])}`)], {
        label: '相似比を求める',
        goal: '対応する辺の長さから、相似比を求める',
        desc: r.easy ? `相似比は、対応する辺の長さの比。$${a}:${b}$` : `相似比は、対応する辺の長さの比。$${R(r.raw)}$ を簡単にして $${a}:${b}$`,
        why: why('相似比って、何の比？', '相似な図形では、**対応する辺の長さの比が、どこも同じ**。その比を相似比という。', [{ fig: fig({ glow: 'side', side: [String(a), String(b)] }), note: `どの辺をくらべても $${a}:${b}$` }]),
        quiz: chooseR('相似比（P:Q）は、どれ？', [a, b], [[[a * a, b * b], '長さの比を、そのまま簡単にしよう。2乗するのは、まだ先だよ'], [[b, a], '順番が逆になっているよ。P、Q の順にならべよう'], halfLow(r), [[a, a + b], 'たさなくてよいよ。P と Q の辺を、そのままくらべよう']]),
        fig: fig({ glow: 'side', side: [String(a), String(b)] }),
      });
      b0.add([ctr(`"周の長さの比"=${a}:${b}`)], {
        label: '周の長さの比を求める',
        goal: '周の長さは、何の比になるかを調べる',
        desc: `周の長さも「長さ」。だから相似比と同じ $${a}:${b}$`,
        why: why('周の長さの比は、なぜ相似比と同じ？', 'どの辺も同じ倍率なら、**ぜんぶたした長さも、同じ倍率**になる。', [
          { lines: shape === 'tri' ? [ctr(`${a}x+${a}y+${a}z=${a}(x+y+z)`), ctr(`${b}x+${b}y+${b}z=${b}(x+y+z)`)] : [ctr(`${a}×(x+y+"…")`), ctr(`${b}×(x+y+"…")`)], note: `対応する辺を、それぞれ $${a}x$ と $${b}x$、$${a}y$ と $${b}y$、… とおくと、周の長さの比も $${a}:${b}$` },
        ]),
        quiz: chooseR('周の長さの比（P:Q）は、どれ？', [a, b], [[[a * a, b * b], 'それは面積の比。周の長さは「長さ」だよ'], [[b, a], '順番が逆になっているよ'], [[a * 2, b], '両方とも、同じように考えよう']]),
        fig: fig({ hot: 2, side: [String(a), String(b)] }),
      });
      powStep(b0, { L: LPQ, a, b, k: 2, what: '面積', figs: [fig({ glow: 'both', tile: true, side: [String(a), String(b)] }), fig({ tile: true, tags: [a * a, b * b], side: [String(a), String(b)] })], why: whySq(a, b, shape) });
      const big = a < b ? 'Q' : 'P',
        k = a < b ? Q(b, a) : Q(a, b);
      return b0.done({
        answer: `周の長さの比 $${a}:${b}$、面積の比 $${a * a}:${b * b}$`,
        check: `${big} の辺は、${big === 'Q' ? 'P' : 'Q'} の辺の $${nv2(k)}$ 倍。たても、よこも $${nv2(k)}$ 倍だから、面積は $${nv2(k)}×${nv2(k)}=${nv2(qmul(k, k))}$ 倍。面積の比と合っている！`,
        doneGoal: '2つの比が求められた！',
      });
    },
  };
}

/* ---- 面積の比 → 相似比 ---- */
const whyRoot = (a: string, b: string, A: number, B: number): ReturnType<typeof why> =>
  why(
    'なぜ、平方根を使うの？',
    '相似比を**2乗**すると面積の比になる。だから、面積の比から相似比にもどすときは、**2乗する前の数**（平方根）をさがす。',
    [
      { lines: [ctr('"相似比 "2:3"  → 2乗 →  面積の比 "4:9'), ctr('"相似比 "2:3"  ← 平方根 ←  面積の比 "4:9')], note: '行きは2乗、帰りは平方根' },
      { text: `この問題では、2乗して $${A}$ になる正の数が $${a}$、2乗して $${B}$ になる正の数が $${b}$。` },
    ],
    '面積の比を、そのまま相似比にしたり、2でわったりしないようにしよう。',
  );
/** 面積の比 A:B から、相似比（√ をふくむこともある） */
function sideRad(A: number, B: number): [string, string, boolean] {
  const x = rMx(rroot(A)),
    y = rMx(rroot(B));
  return [x, y, !/√/.test(x + y)];
}
function rootStep(b: Builder, A: number, B: number, figs: [Scene, Scene], L = '"相似比"'): [string, string, boolean] {
  const [x, y, clean] = sideRad(A, B),
    big = (n: number): string => (n > 9 ? `√{${n}}` : `√${n}`);
  b.group({
    label: '相似比にもどす',
    goal: '2乗する前の数にもどして、相似比を求める',
    desc: `$${A}:${B}$ の平方根をとって、相似比は $${x}:${y}$`,
    quiz: clean
      ? chooseR('相似比（P:Q）は、どれ？', [Number(x), Number(y)], [[[A, B], 'それは面積の比のまま。2乗する前の数にもどそう'], [[A * A, B * B], '2乗するのは、相似比から面積の比を出すとき。今は逆だよ'], [[Number(y), Number(x)], '順番が逆になっているよ'], [[Number(x), B], '両方の平方根を考えよう']])
      : chooseVal('相似比（P:Q）は、どれ？', `$${x}:${y}$`, [[`$${A}:${B}$`, 'それは面積の比のまま。2乗する前の数にもどそう'], [`$${A * A}:${B * B}$`, '2乗ではなく、平方根を考えよう'], [`$${y}:${x}$`, '順番が逆になっているよ']]),
  });
  const plainRoot = big(A) === x && big(B) === y;
  if (!plainRoot) b.step([ctr(`${L}=${big(A)}:${big(B)}`)], { label: '平方根をとる', desc: '面積の比は、相似比の2乗の比。だから、相似比は**平方根の比**', why: whyRoot(x, y, A, B), fig: figs[0] });
  b.step([ctr(`${L}=${x}:${y}`)], { label: plainRoot ? '平方根をとる' : '√ をはずす', desc: clean ? `$${x}^2=${A}$、$${y}^2=${B}$ だから、相似比は $${x}:${y}$` : `きれいにはずれない √ は、そのまま残してよい。相似比は $${x}:${y}$`, ...(plainRoot ? { why: whyRoot(x, y, A, B) } : {}), fig: figs[1] });
  return [x, y, clean];
}
function readRev(v: Vals): Job {
  const shape = rOpt(v, 0, ['tri', 'rect', 'pent', 'circ'] as const),
    p = rVal(v.f[0], 'P の面積'),
    q = rVal(v.f[1], 'Q の面積');
  if (p.pi !== q.pi) throw new UserError('π は、両方の面積につけるか、両方ともつけないでください');
  const r = ratioOf([p.q, q.q], '面積の比', 3600);
  same11(r, '面積');
  const [A, B] = r.n,
    rootA = Math.sqrt(A),
    rootB = Math.sqrt(B);
  const fig = (o: Partial<Parameters<typeof pairFig>[0]>): Scene => pairFig({ a: rootA, b: rootB, shape, val: [vu(p, 'cm2'), vu(q, 'cm2')], ...o });
  const whole = Number.isInteger(rootA) && Number.isInteger(rootB);
  return {
    text: `面積が${vt(p)}cm²と${vt(q)}cm²の相似な図形の相似比`,
    ask: { text: `相似な2つの${FT[shape]} P、Q の面積は、P が $${vu(p, 'cm2')}$、Q が $${vu(q, 'cm2')}$。\nP と Q の相似比を求めよう。` },
    start: '面積から、相似比を求める',
    solve() {
      const b0 = steps();
      b0.start([ctr(`"P の面積":"Q の面積"=${vv(p)}:${vv(q)}`)], { label: '問題の図', desc: 'わかっているのは面積。求めるのは、長さの比', goal: '面積から、相似比を求める', fig: fig({}) });
      if (!r.easy || p.pi)
        easyStep(b0, { ...r, easy: false }, { pi: p.pi, L: '"面積の比"', name: '面積の比', goal: '面積の比を、簡単な整数の比にする', fig: fig({ tags: [A, B] }), ng: [[[rootA, rootB].every(Number.isInteger) ? [rootA, rootB] : [A, B], '平方根をとるのは、次の手。まず、面積の比を簡単にしよう']] });
      const [x, y] = rootStep(b0, A, B, [fig({ tags: [A, B], glow: 'side', side: ['"?"', '"?"'] }), fig({ tags: [A, B], tile: whole, side: [sideRad(A, B)[0], sideRad(A, B)[1]] })]);
      return b0.done({ answer: `$${x}:${y}$`, check: `相似比を2乗してもどすと $${/√/.test(x) ? `(${x})` : x}^2:${/√/.test(y) ? `(${y})` : y}^2=${A}:${B}$。面積の比にもどる！`, doneGoal: '相似比が求められた！' });
    },
  };
}
/* ---- 2つの面積と、1つの辺 → もう一方の辺 ---- */
function readRevLen(v: Vals): Job {
  const p = rVal(v.f[0], 'P の面積'),
    q = rVal(v.f[1], 'Q の面積'),
    l = rNum(v.f[2], 'P の辺の長さ', LEN);
  if (p.pi !== q.pi) throw new UserError('π は、両方の面積につけるか、両方ともつけないでください');
  const r = ratioOf([p.q, q.q], '面積の比', 3600);
  same11(r, '面積');
  const [A, B] = r.n,
    whole = Number.isInteger(Math.sqrt(A)) && Number.isInteger(Math.sqrt(B));
  const fig = (o: Partial<Parameters<typeof pairFig>[0]>, g = '"?"'): Scene => pairFig({ a: Math.sqrt(A), b: Math.sqrt(B), shape: 'tri', side: [`${nv(l)}'cm'`, g], val: [vu(p, 'cm2'), vu(q, 'cm2')], ...o });
  return {
    text: `面積${vt(p)}、${vt(q)}cm²、Pの辺${nt(l)}cm→Qの辺`,
    ask: { text: `相似な2つの三角形 P、Q の面積は、P が $${vu(p, 'cm2')}$、Q が $${vu(q, 'cm2')}$。\nP の1つの辺が $${nv(l)}'cm'$ のとき、対応する Q の辺の長さを求めよう。` },
    start: 'Q の、対応する辺の長さを求める',
    solve() {
      const b0 = steps();
      b0.start([ctr(`"P の面積":"Q の面積"=${vv(p)}:${vv(q)}`)], { label: '問題の図', desc: '長さを求めるには、長さの比（相似比）がいる', goal: 'Q の、対応する辺の長さを求める', fig: fig({}) });
      if (!r.easy || p.pi) easyStep(b0, { ...r, easy: false }, { pi: p.pi, L: '"面積の比"', name: '面積の比', goal: '面積の比を、簡単な整数の比にする', fig: fig({ tags: [A, B] }) });
      const [x, y] = rootStep(b0, A, B, [fig({ tags: [A, B] }), fig({ tags: [A, B], tile: whole, glow: 'side' })]);
      if (whole) {
        const [m, n] = [Number(x), Number(y)];
        const got = unitStep(b0, {
          from: { name: 'P の辺', n: m, v: { q: l, pi: false } },
          to: { name: '対応する Q の辺', n },
          unit: 'cm',
          what: '長さ',
          label: 'Q の辺の長さを求める',
          ng: [[qmul(l, Q(B, A)), '面積の比で計算しているよ。長さには、相似比を使おう']],
          figs: (s, one, g) => (s === 'one' ? fig({ tile: true, glow: 'side', top: `"相似比の1つ分は "${vu(one, 'cm')}` }) : fig({ tile: true, hot: 1 }, vu(g, 'cm'))),
        });
        return b0.done({ answer: `$${vu(got, 'cm')}$`, check: `辺の比 $${nv(l)}:${nv(got.q)}$ を簡単にすると $${m}:${n}$。2乗すると $${A}:${B}$ で、面積の比と合っている！`, doneGoal: 'Q の辺の長さが求められた！' });
      }
      const k: Rad = rdiv(rroot(B), rroot(A)),
        got = rMx(rmul(rq(l), k)),
        ap = Math.sqrt(B / A) * qnum(l);
      b0.add([ctr(`${nv(l)}×[${y}/${x}]=${got}'cm'`)], {
        label: 'Q の辺の長さを求める',
        goal: 'Q は P の何倍かを使って、長さを求める',
        desc: `Q の辺は、P の辺の $[${y}/${x}]$ 倍。計算して $${got}'cm'$`,
        why: why('なぜ、分数をかけるの？', `相似比が $${x}:${y}$ なら、Q は P の $[${y}/${x}]$ 倍の長さ。分母に √ があれば、有理化して整える。`, [{ lines: [ctr('"P が 2、Q が 3 なら、Q は P の "[3/2]" 倍"')] }]),
        quiz: chooseVal('対応する Q の辺の長さは、どれ？', `$${got}'cm'$`, [[`$${nv(qmul(l, Q(B, A)))}'cm'$`, '面積の比で計算しているよ。長さには、相似比を使おう'], [`$${rMx(rmul(rq(l), rdiv(rroot(A), rroot(B))))}'cm'$`, '比が逆になっているよ。大きいのは、どちらかな？'], [`$${rMx(radd(rq(l), rq(1)))}'cm'$`, '何倍になるかを考えよう']]),
        fig: fig({ tags: [A, B], hot: 1 }, `${got}'cm'`),
      });
      return b0.done({ answer: `$${got}'cm'$`, check: `だいたいの大きさは $${ap.toFixed(2)}'cm'$。${B > A ? 'P の辺より長く、Q のほうが大きいことと合っている' : 'P の辺より短く、Q のほうが小さいことと合っている'}`, doneGoal: 'Q の辺の長さが求められた！' });
    },
  };
}

/* ---- △ABC を DE//BC で切る ---- */
type Pc = 'ade' | 'dbce' | 'abc';
const PCN: Record<Pc, string> = { ade: '△ADE', dbce: '台形DBCE', abc: '△ABC' };
const PCT: Record<Pc, string> = { ade: '$△ADE$', dbce: '台形 $DBCE$', abc: '$△ABC$' };
const whySim = (): ReturnType<typeof why> =>
  why(
    'なぜ、△ADE と △ABC は相似なの？',
    '平行な線があると、**同位角が等しい**。2組の角がそれぞれ等しいので、相似といえる。',
    [
      { lines: [ctr('∠ADE=∠ABC'), ctr('∠A"は、どちらにもある角（共通）"')], note: '2組の角がそれぞれ等しい → 相似' },
      { fig: nestFig({ cuts: [1, 1], hot: 'tri', marks: false }) },
    ],
    '台形 $DBCE$ は、$△ABC$ と形がちがうので、相似ではないよ。',
  );
/** どの長さの比が分かっているか */
const CM = { db: 'AD:DB', ab: 'AD:AB', bc: 'DE:BC' } as const;
type Cm = keyof typeof CM;
const cmItems = (Object.keys(CM) as Cm[]).map((k) => ({ v: k, t: CM[k].replace(':', ' : ') }));
interface CutR {
  m: Cm;
  r: Ratio;
  a: number;
  c: number;
  n: number;
  /** この問題の数のつけ方でかく図。raw は、簡単にする前の数で書く */
  F: (o: Partial<Parameters<typeof nestFig>[0]>, raw?: boolean) => Scene;
}
function cutRatio(v: Vals, i: number): CutR {
  const m = rOpt(v, i, ['db', 'ab', 'bc'] as const),
    r = rRatios(v, [0, 1], `${CM[m]} の比`, 40),
    [x, y] = r.n;
  if (m !== 'db' && x >= y) throw new UserError(m === 'ab' ? 'D は辺 AB のとちゅうの点なので、AD は AB より短くなります。前の数を、あとの数より小さくしてください' : 'DE は △ABC の中にひいた線なので、BC より短くなります。前の数を、あとの数より小さくしてください');
  const [a, c] = m === 'db' ? [x, y] : [x, y - x];
  const F: CutR['F'] = (o, raw) => {
    const t = (raw ? r.raw.map(nv) : r.n.map(String)) as [string, string];
    return nestFig({ cuts: [a, c], ...(m === 'db' ? { marks: t } : m === 'ab' ? { abm: t } : { bcm: t }), ...o });
  };
  return { m, r, a, c, n: a + c, F };
}
function cutSteps(b: Builder, cr: CutR, legs: (known: Partial<Record<Pc, number>>, hot?: Pc) => (Leg | false)[], needRest: boolean): void {
  const { m, r, a, c, n, F } = cr;
  if (!r.easy) easyStep(b, r, { L: CM[m], name: `${CM[m]} の比`, fig: F({ legend: legs({}) }) });
  b.add([ctr('△ADE∽△ABC')], {
    label: '相似な三角形を見つける',
    goal: '面積をくらべる、相似な三角形を見つける',
    desc: '$DE//BC$ だから、$△ADE$ と $△ABC$ は相似',
    why: whySim(),
    quiz: [
      {
        q: '相似なのは、どれとどれ？',
        ok: '$△ADE$ と $△ABC$',
        ng: [
          { a: '$△ADE$ と 台形 $DBCE$', why: '三角形と台形では、形がちがうよ。重なっている三角形をさがそう' },
          { a: '台形 $DBCE$ と $△ABC$', why: '台形と三角形では、形がちがうよ' },
        ],
      },
    ],
    fig: F({ hot: 'tri', legend: legs({}) }),
  });
  if (m !== 'db')
    b.add([ctr(`"相似比"=${CM[m]}=${a}:${n}`)], {
      label: '相似比を読みとる',
      goal: '△ADE と △ABC の、対応する辺の比を見る',
      desc: m === 'bc' ? `$DE$ に対応する辺は $BC$。だから、$DE:BC=${a}:${n}$ が、そのまま相似比` : `$AD$ に対応する辺は $AB$。だから、$AD:AB=${a}:${n}$ が、そのまま相似比`,
      why: why(`なぜ、${CM[m]} が相似比なの？`, m === 'bc' ? '$△ADE$ を、頂点 $A$ を動かさずに大きくすると、$△ABC$ にぴったり重なる。このとき **$DE$ は $BC$ に重なる**ので、対応する辺。' : '$△ADE$ を、頂点 $A$ を動かさずに大きくすると、$△ABC$ にぴったり重なる。このとき **$AD$ は $AB$ に重なる**ので、対応する辺。', [{ play: [F({ glow: [{ s: m === 'bc' ? 'DE' : 'AD', pen: 'a' }], hot: 'tri' }), F({ glow: [{ s: m === 'bc' ? 'BC' : 'AB', pen: 'd' }], hot: 'all' })], note: `小さい三角形の辺が $${a}$、大きい三角形の辺が $${n}$` }], `$AD:DB$ が分かっているときは、そのままでは相似比にならない。$DB$ は、三角形の辺の一部だから。`),
      quiz: chooseR('$△ADE$ と $△ABC$ の相似比は、どれ？', [a, n], [[[a, c], 'ひかなくてよいよ。2つの三角形の、対応する辺をくらべよう'], [[n, a], '順番が逆になっているよ'], [[a * a, n * n], 'それは面積の比だよ。まずは長さから']]),
      fig: F({ glow: [{ s: m === 'bc' ? 'BC' : 'AB', pen: 'd' }], hot: 'all', legend: legs({}) }),
    });
  else b.add([ctr(`AD:AB=${a}:(${a}+${c})=${a}:${n}`)], {
    label: '相似比を求める',
    goal: '対応する辺 AD と AB の比を求める',
    desc: `$AB$ は $AD$ と $DB$ を合わせた長さ。$${a}+${c}=${n}$ だから、相似比は $${a}:${n}$`,
    why: why('なぜ、AD:DB ではいけないの？', '$△ABC$ の辺は $AB$。$DB$ は、辺の**一部**でしかない。くらべるのは、対応する**辺どうし**。', [{ play: [F({ glow: [{ s: 'AD', pen: 'a' }] }), F({ glow: [{ s: 'AB', pen: 'd' }], hot: 'all' })], note: `小さい三角形の辺 $AD$ は $${a}$、大きい三角形の辺 $AB$ は $${n}$` }], `$${a}:${c}$ は、相似比ではないよ。`),
    quiz: chooseR('$△ADE$ と $△ABC$ の相似比は、どれ？', [a, n], [[[a, c], '$DB$ は、三角形の辺の一部だよ。$△ABC$ の辺は、どこからどこまで？'], [[c, n], '$△ADE$ の辺は $AD$ だよ'], [[n, a], '順番が逆になっているよ']]),
    fig: F({ glow: [{ s: 'AB', pen: 'd' }], hot: 'all', legend: legs({}) }),
  });
  powStep(b, {
    L: '△ADE:△ABC',
    a,
    b: n,
    k: 2,
    what: '面積',
    q: '$△ADE$ と $△ABC$ の面積の比は、どれ？',
    goal: '2つの三角形の、面積の比を求める',
    figs: [F({ tile: true, hot: 'all', legend: legs({}) }), F({ tile: true, hot: 0, tags: [a * a], legend: legs({ ade: a * a, abc: n * n }, 'ade') })],
    why: whySq(a, n),
  });
  if (needRest)
    b.add([ctr(`"台形"DBCE=${n * n}-${a * a}=${n * n - a * a}`)], {
      label: '台形の部分を求める',
      goal: '全体から、上の三角形をひく',
      desc: `$△ABC$ を $${n * n}$ とみると、$△ADE$ は $${a * a}$。残りが台形で $${n * n - a * a}$`,
      why: whyRest(a, n),
      quiz: chooseVal(`$△ABC$ を $${n * n}$ とみると、台形 $DBCE$ は？`, `$${n * n - a * a}$`, [[`$${c * c}$`, '台形は、三角形と相似ではないよ。2乗の比は使えない'], [`$${n * n}$`, 'それは $△ABC$ 全体。上の三角形をのぞこう'], [`$${c}$`, 'それは長さの比。面積で考えよう'], [`$${n * n + a * a}$`, '台形は、全体より小さいよ']]),
      fig: F({ tile: true, hot: 1, tags: [a * a, n * n - a * a], legend: legs({ ade: a * a, abc: n * n, dbce: n * n - a * a }, 'dbce') }),
    });
}
/** 小さい三角形を、1だんずつ数えるたしかめ */
function countCheck(a: number, n: number): string {
  if (n > 6) return `上の三角形と台形を合わせると $${a * a}+${n * n - a * a}=${n * n}$。$△ABC$ 全体にもどる！`;
  const odd = Array.from({ length: n }, (_, i) => 2 * i + 1),
    j = (x: number[]): string => x.join('+');
  const up = a > 1 ? `$${j(odd.slice(0, a))}=${a * a}$` : '$1$',
    dn = n - a > 1 ? `$${j(odd.slice(a))}=${n * n - a * a}$` : `$${odd[n - 1]}$`;
  return `図の小さい三角形を、上のだんから数えると、$△ADE$ が ${up}（個）、台形が ${dn}（個）。ちゃんと合っている！`;
}
function readCut(v: Vals): Job {
  const cr = cutRatio(v, 0),
    { r, a, n, F } = cr,
    L = CM[cr.m];
  const legs = (k: Partial<Record<Pc, number>>, hot?: Pc): (Leg | false)[] => [
    k.ade !== undefined && { id: 'a', name: '△ADE', n: k.ade, pen: 'a', hot: hot === 'ade' },
    k.abc !== undefined && { id: 'c', name: '△ABC', n: k.abc, pen: 'd' },
    k.dbce !== undefined && { id: 'b', name: '台形DBCE', n: k.dbce, pen: 'b', hot: hot === 'dbce' },
  ];
  return {
    text: `DE∥BC、${L.replace(':', '：')}＝${Rt(r.raw)}→△ADEと台形の面積比`,
    ask: { text: `$△ABC$ の辺 $AB$、$AC$ の上に点 $D$、$E$ があり、$DE//BC$、$${L}=${R(r.raw)}$。\n$△ADE$ と 台形 $DBCE$ の面積の比を求めよう。` },
    start: '△ADE と台形 DBCE の面積の比を求める',
    solve() {
      const b = steps();
      b.start([ctr(`DE//BC,"  "${L}=${R(r.raw)}`)], { label: '問題の図', desc: '上の三角形と、下の台形に分かれている', goal: '△ADE と台形 DBCE の面積の比を求める', fig: F({}, true) });
      cutSteps(b, cr, legs, true);
      const last = F({ tile: true, tags: [a * a, n * n - a * a], legend: legs({ ade: a * a, abc: n * n, dbce: n * n - a * a }) });
      b.add([ctr(`△ADE:"台形"DBCE=${a * a}:${n * n - a * a}`)], { label: '面積の比を答える', goal: '求めた2つの数を、比にならべる', desc: `$△ADE$ が $${a * a}$、台形が $${n * n - a * a}$`, fig: last });
      return b.done({ answer: `$△ADE:"台形"DBCE=${a * a}:${n * n - a * a}$`, check: countCheck(a, n), doneGoal: '面積の比が求められた！' });
    },
  };
}
function readCutV(v: Vals): Job {
  const cr = cutRatio(v, 2),
    { r, a, c, n } = cr,
    LM = CM[cr.m],
    val = rVal(v.f[2], '面積');
  const ks = ['ade', 'dbce', 'abc'] as const,
    k1 = rOpt(v, 0, ks),
    k2 = rOpt(v, 1, ks);
  if (k1 === k2) throw new UserError('わかっている面積と、求める面積が同じです。ちがう図形をえらんでください');
  const N: Record<Pc, number> = { ade: a * a, abc: n * n, dbce: n * n - a * a };
  const pens = { ade: 'a', abc: 'd', dbce: 'b' } as const;
  const legsV = (got?: string) => (k: Partial<Record<Pc, number>>, hot?: Pc): (Leg | false)[] =>
    (['ade', 'abc', 'dbce'] as const).map((p) => (k[p] !== undefined || p === k1 || p === k2) && { id: p, name: PCN[p], n: k[p], pen: pens[p], hot: hot === p, ...(p === k1 ? { v: vu(val, 'cm2') } : p === k2 ? { v: got ?? '"?"' } : {}) });
  const rest = k1 === 'dbce' || k2 === 'dbce';
  const shown = rest ? N : { ade: N.ade, abc: N.abc };
  const hot = (p: Pc): number | 'all' => (p === 'ade' ? 0 : p === 'dbce' ? 1 : 'all');
  return {
    text: `DE∥BC、${LM.replace(':', '：')}＝${Rt(r.raw)}、${PCN[k1]}＝${vt(val)}cm²`,
    ask: { text: `$△ABC$ の辺 $AB$、$AC$ の上に点 $D$、$E$ があり、$DE//BC$、$${LM}=${R(r.raw)}$。\n${PCT[k1]} の面積が $${vu(val, 'cm2')}$ のとき、${PCT[k2]} の面積を求めよう。` },
    start: `${PCN[k2].replace('台形', '台形 ')} の面積を求める`,
    solve() {
      const b = steps();
      b.start([ctr(`DE//BC,"  "${LM}=${R(r.raw)}`)], { label: '問題の図', desc: `わかっているのは ${PCT[k1]} の面積。求めるのは ${PCT[k2]} の面積`, goal: `${PCN[k2].replace('台形', '台形 ')} の面積を求める`, fig: cr.F({ legend: legsV()({}) }, true) });
      cutSteps(b, cr, legsV(), rest);
      const F = (h: Pc, g?: string): Scene => cr.F({ tile: true, hot: hot(h), tags: [a * a, rest ? N.dbce : undefined], legend: legsV(g)(shown, h) });
      const got = unitStep(b, {
        from: { name: `${PCT[k1]} の面積`, n: N[k1], v: val },
        to: { name: `${PCT[k2]} の面積`, n: N[k2] },
        unit: 'cm2',
        what: '面積',
        ng: [
          k1 !== 'abc' && k2 !== 'abc' && [qdiv(qmul(val.q, Q(n * n)), Q(N[k1])), 'それは $△ABC$ 全体の面積だよ'],
          rest && [qmul(val.q, k1 === 'dbce' ? Q(k2 === 'ade' ? a * a : n * n, c * c) : Q(c * c, k1 === 'ade' ? a * a : n * n)), '台形は、三角形と相似ではないよ。全体からひいた数を使おう'],
          !rest && [qmul(val.q, k1 === 'ade' ? Q(n, a) : Q(a, n)), '長さの比で計算しているよ。面積の比を使おう'],
        ],
        figs: (s, _o, g) => (s === 'one' ? F(k1) : F(k2, vu(g, 'cm2'))),
      });
      const pair: [Val, Val] = [val, got];
      return b.done({ answer: `$${vu(got, 'cm2')}$`, check: backCheck(pair[0], pair[1], low2(N[k1], N[k2])), doneGoal: '面積が求められた！' });
    },
  };
}
const low2 = (a: number, b: number): number[] => {
  let [x, y] = [a, b];
  while (y) [x, y] = [y, x % y];
  return [a / x, b / x];
};

/* ---- 3つの部分に切る ---- */
function readStrip(v: Vals): Job {
  const r = rRatios(v, [0, 1, 2], 'AD:DF:FB の比', 20);
  const [a, c, d] = r.n,
    [p, q, s] = [a, a + c, a + c + d];
  const S = [p * p, q * q - p * p, s * s - q * q];
  const F = (o: Partial<Parameters<typeof nestFig>[0]>): Scene => nestFig({ cuts: [a, c, d], ...o });
  const eqv = a === c && c === d;
  const legs = (k: number): (Leg | false)[] => [k > 0 && { id: 'a', name: '△ADE', n: p * p, pen: 'a' }, k > 0 && { id: 'b', name: '△AFG', n: q * q, pen: 'd' }, k > 0 && { id: 'c', name: '△ABC', n: s * s, pen: 'd' }];
  return {
    text: `AD：DF：FB＝${Rt(r.raw)}に平行線で切った面積比`,
    ask: { text: `$△ABC$ の辺 $AB$ の上に点 $D$、$F$ があり、$AD:DF:FB=${R(r.raw)}$。$D$、$F$ を通り $BC$ に平行な直線をひき、$△ABC$ を3つに分ける。\n上から順に、3つの部分の面積の比を求めよう。` },
    start: '3つの部分の面積の比を求める',
    solve() {
      const b = steps();
      b.start([ctr(`AD:DF:FB=${R(r.raw)}`)], { label: '問題の図', desc: `$DE$、$FG$、$BC$ は平行。${eqv ? '辺 $AB$ は3等分されている' : '三角形が3つ重なっていると見よう'}`, goal: '3つの部分の面積の比を求める', fig: F({ marks: r.raw.map(nv) }) });
      if (!r.easy) easyStep(b, r, { L: 'AD:DF:FB', name: 'AD:DF:FB の比', fig: F({}) , ng: [] });
      b.add([ctr(`AD:AF:AB=${p}:${q}:${s}`)], {
        label: '3つの三角形の相似比',
        goal: '重なった3つの三角形の、相似比を求める',
        desc: `$△ADE$、$△AFG$、$△ABC$ は相似。頂点 $A$ からの長さは $${p}$、$${a}+${c}=${q}$、$${q}+${d}=${s}$`,
        why: why('なぜ、A からの長さで考えるの？', '相似なのは、**頂点 A をもつ3つの三角形**。帯のような部分（台形）どうしは、相似ではない。', [{ play: [F({ hot: 0, marks: false }), F({ glow: [{ s: 'AF', pen: 'd' }], marks: false }), F({ glow: [{ s: 'AB', pen: 'd' }], hot: 'all', marks: false })], note: '小・中・大の3つの三角形が、$A$ の所で重なっている' }]),
        quiz: chooseR('$△ADE$、$△AFG$、$△ABC$ の相似比は？', [p, q, s], [[[a, c, d], 'それは、分けた部分の長さ。それぞれ、頂点 $A$ から測ろう'], [[p, q, q + d + 1], 'たし算を、もう一度たしかめよう'], [[s, q, p], '順番が逆になっているよ'], [[p * p, q * q, s * s], 'それは面積の比だよ。まずは長さから']]),
        fig: F({ hot: 'all', glow: [{ s: 'AB', pen: 'd' }] }),
      });
      b.group({
        label: '3つの三角形の面積の比',
        goal: '相似比を2乗して、面積の比にする',
        desc: `面積の比は2乗の比で $${p * p}:${q * q}:${s * s}$`,
        quiz: chooseR('3つの三角形の、面積の比は？', [p * p, q * q, s * s], [[[p, q, s], 'それは長さの比だよ'], [S, 'それぞれ、頂点 $A$ をもつ三角形ぜんぶの面積だよ']]),
      });
      b.step([ctr(`△ADE:△AFG:△ABC=${p}^2:${q}^2:${s}^2`)], { label: '相似比を2乗する', desc: '面積の比は、相似比の **2乗の比**', why: whySq(p, q), fig: F({ tile: true, hot: 'all' }) });
      b.step([ctr(`△ADE:△AFG:△ABC=${p * p}:${q * q}:${s * s}`)], { label: '2乗を計算する', desc: `上から順に、$${p * p}$、$${q * q}$、$${s * s}$`, fig: F({ tile: true, legend: legs(1) }) });
      b.group({
        label: '3つの部分に分ける',
        goal: '大きい三角形から、上の三角形をひく',
        desc: `真ん中は $${q * q}-${p * p}=${S[1]}$、下は $${s * s}-${q * q}=${S[2]}$`,
        quiz: chooseR('3つの部分の面積の比（上から順）は？', S, [[[p * p, q * q, s * s], 'それは、重なった三角形の比。上の三角形をひこう'], [[a * a, c * c, d * d].map((x, i) => (i ? x + (eqv ? i : 0) : x)), '帯の部分は、三角形と相似ではないよ。ひき算で求めよう'], [[a, c, d], 'それは長さの比だよ'], [[p * p, q * q - p * p, s * s - p * p], '下の部分は、$△AFG$ をひいた残りだよ']]),
      });
      b.step([ctr(`"真ん中："${q * q}-${p * p}=${S[1]}`)], { label: '真ん中の部分を求める', desc: `$△AFG$ から $△ADE$ をひいた残り。$${q * q}-${p * p}=${S[1]}$`, why: whyRest(p, q), fig: F({ tile: true, hot: 1, tags: [S[0], S[1]], legend: legs(1) }), fresh: true });
      b.step([ctr(`"下："${s * s}-${q * q}=${S[2]}`)], { label: '下の部分を求める', desc: `$△ABC$ から $△AFG$ をひいた残り。$${s * s}-${q * q}=${S[2]}$`, fig: F({ tile: true, hot: 2, tags: S, legend: legs(1) }), fresh: true });
      b.add([ctr(`"面積の比（上から）"=${R(S)}`)], { label: '面積の比を答える', goal: '3つの数を、上から順にならべる', desc: `上から順に $${R(S)}$`, fig: F({ tile: true, tags: S }), fresh: true });
      return b.done({ answer: `上から順に $${R(S)}$`, check: `3つをたすと $${S.join('+')}=${s * s}$。$△ABC$ 全体の $${s * s}$ と同じ！${eqv ? ' 小さい三角形の数で見ても、1個、3個、5個' : ''}`, doneGoal: '3つの部分の比が求められた！' });
    },
  };
}

/* ---- 直角三角形の、直角の頂点からの垂線 ---- */
function readPerp(v: Vals): Job {
  const r = rRatios(v, [0, 1], 'AB:AC の比', 40);
  const [a, c] = r.n;
  const B: P2 = [44, 32],
    C: P2 = [218, 32];
  const k = Math.min(3.2, Math.max(1 / 3.2, a / c)),
    t = (k * k) / (1 + k * k),
    w = C[0] - B[0];
  const A: P2 = [B[0] + w * t, B[1] + w * Math.sqrt(t * (1 - t))];
  const pts = { A, B, C, D: foot(A, B, C) };
  const F = (hot: 0 | 1 | 2 | 3, tags?: boolean, extra?: MeshO['glow']): Scene =>
    mesh({
      pts,
      segs: ['AB', 'BC', 'AC'],
      high: [{ from: 'A', to: 'BC', id: 'sAD' }],
      fills: [
        { p: 'ABD', pen: 'a', fill: hot === 2 ? 0.08 : 0.24, hot: hot === 1 },
        { p: 'ADC', pen: 'b', fill: hot === 1 ? 0.08 : 0.24, hot: hot === 2 },
      ],
      glow: extra,
      marks: [
        { s: 'AB', v: `${nv(r.raw[0])}'cm'`, from: 'C', pen: 'c', d: 20 },
        { s: 'AC', v: `${nv(r.raw[1])}'cm'`, from: 'B', pen: 'c', d: 20 },
      ],
      tags: tags ? [{ at: 'ABD', n: a * a, pen: 'a' }, { at: 'ADC', n: c * c, pen: 'b' }] : [],
      legend: tags ? [{ id: 'a', name: '△ABD', n: a * a, pen: 'a' }, { id: 'b', name: '△CAD', n: c * c, pen: 'b' }] : [],
      legX: 236,
      h: Math.max(130, A[1] + 26),
      alt: '角 A が直角の三角形 ABC で、頂点 A から辺 BC に垂線 AD をひいた図',
    });
  return {
    text: `∠A＝90°、AB${nt(r.raw[0])}cm、AC${nt(r.raw[1])}cm、垂線AD→面積比`,
    ask: { text: `$∠A=90°$ の直角三角形 $ABC$ で、$AB=${nv(r.raw[0])}'cm'$、$AC=${nv(r.raw[1])}'cm'$。頂点 $A$ から辺 $BC$ に垂線 $AD$ をひく。\n$△ABD$ と $△CAD$ の面積の比を求めよう。` },
    start: '△ABD と △CAD の面積の比を求める',
    solve() {
      const b = steps();
      b.start([ctr(`∠A=90°,"  "AD⊥BC`)], { label: '問題の図', desc: '垂線で、三角形が2つに分かれている', goal: '△ABD と △CAD の面積の比を求める', fig: F(0) });
      b.add([ctr('△ABD∽△CAD')], {
        label: '相似な三角形を見つける',
        goal: '2つの三角形が、相似かどうかを調べる',
        desc: '$∠ADB=∠CDA=90°$、$∠ABD=∠CAD$。2組の角がそれぞれ等しいので、相似',
        why: why('なぜ、∠ABD と ∠CAD は等しいの？', 'どちらも、$∠C$ と合わせると $90°$ になる角だから。', [{ lines: [ctr('∠ABD+∠C=90°'), ctr('∠CAD+∠C=90°')], note: '上は $△ABC$、下は $△CAD$ の角。どちらも直角三角形の、直角でない2つの角' }]),
        quiz: [{ q: '$△ABD$ と相似な三角形は、どれ？（対応する順に）', ok: '$△CAD$', ng: [{ a: '$△ACD$', why: '同じ三角形だけれど、頂点の順がちがうよ。$∠B$ と等しい角は、どこかな？' }, { a: '$△DAC$', why: '直角の頂点 $D$ は、$△ABD$ では3番目にあるよ' }] }],
        fig: F(1),
      });
      b.add([ctr(`AB:CA=${r.easy ? '' : `${R(r.raw)}=`}${a}:${c}`)], {
        label: '相似比を求める',
        goal: '対応する辺の比を求める',
        desc: `直角と向かい合う辺どうし、$AB$ と $CA$ が対応する。相似比は $${a}:${c}$`,
        why: why('対応する辺は、どう見つけるの？', '**等しい角と向かい合う辺**が、対応する辺。直角と向かい合う辺（斜辺）は、すぐに見つかる。', [{ fig: F(0, false, [{ s: 'AB', pen: 'a' }, { s: 'AC', pen: 'b' }]), note: '$△ABD$ の斜辺は $AB$、$△CAD$ の斜辺は $CA$' }]),
        quiz: [{ q: '$AB$ に対応する $△CAD$ の辺は？', ok: '$CA$', ng: [{ a: '$AD$', why: '直角と向かい合う辺（斜辺）どうしが、対応するよ' }, { a: '$CD$', why: '$AB$ は $△ABD$ の斜辺。$△CAD$ の斜辺は、どれかな？' }] }],
        fig: F(0, false, [{ s: 'AB', pen: 'a' }, { s: 'AC', pen: 'b' }]),
      });
      powStep(b, { L: '△ABD:△CAD', a, b: c, k: 2, what: '面積', q: '$△ABD$ と $△CAD$ の面積の比は、どれ？', figs: [F(3), F(3, true)], why: whySq(a, c) });
      return b.done({ answer: `$△ABD:△CAD=${a * a}:${c * c}$`, check: `$BD:AD=${a}:${c}$、$AD:CD=${a}:${c}$ だから、底辺の比 $BD:CD$ は $${a * a}:${c * c}$。高さ $AD$ が同じなので、面積の比も同じになる！`, doneGoal: '面積の比が求められた！' });
    },
  };
}

/* ---- 真ん中をぬくことをくり返す（フラクタル） ---- */
type Tri = readonly [P2, P2, P2];
const cutTri = ([A, B, C]: Tri): Tri[] => {
  const [p, q, r] = [lerpP(A, B, 0.5), lerpP(B, C, 0.5), lerpP(C, A, 0.5)];
  return [[A, p, r], [p, B, q], [r, q, C]];
};
export function fracFig(n: number, o: { hot?: boolean; note?: string } = {}): Scene {
  const base: Tri = [[W2, 178], [W2 - 92, 19], [W2 + 92, 19]];
  let ts: Tri[] = [base];
  for (let i = 0; i < Math.min(n, 4); i++) ts = ts.flatMap(cutTri);
  const els: El[] = [poly('out', base, { pen: 'g', w: 1.4, fill: 0.05 }), ...ts.map((t, i) => poly(`k${i}`, t, { pen: 'a', fill: 0.42, line: n < 4, w: 1.4, ...(o.hot && i < 1 ? { hot: true } : {}) }))];
  if (o.note) els.push(txt('nt', [W2, 6], o.note, { size: 14, pen: 'a', bold: true }));
  return frame(els, 184, n ? `正三角形の真ん中をぬくことを、${n}回くり返した図${n > 4 ? '（4回めまでをかいてある）' : ''}` : '正三角形');
}
const W2 = 327 / 2;
function readFrac(v: Vals): Job {
  const n = rInt(v.f[0], 'くり返す回数', { min: 1, max: 5 });
  return {
    text: `正三角形の真ん中をぬくことを${n}回くり返す`,
    ask: { text: `正三角形の各辺の中点を結び、真ん中の三角形をぬく。残った三角形にも、同じことをくり返す。\n${n}回くり返すと、残った部分の面積は、はじめの何倍になる？ また、残った三角形は何個？` },
    start: `${n}回くり返したあとの、面積と個数を求める`,
    solve() {
      const b = steps();
      b.start([ctr('"はじめの面積を "1" とする"')], { label: 'はじめの正三角形', desc: '自分と似た形が、何度もくり返してできる図形を、**フラクタル** という', goal: `${n}回くり返したあとの、面積と個数を求める`, fig: fracFig(0) });
      b.add([ctr('"小さい三角形の面積"=([1/2])^2=[1/4]')], {
        label: '小さい三角形の面積',
        goal: '小さい三角形が、もとの何倍かを求める',
        desc: '中点を結ぶので、小さい三角形の1辺は、もとの $[1/2]$。面積は、2乗して $[1/4]$',
        why: whySq(1, 2),
        quiz: chooseVal('小さい三角形1つの面積は、もとの何倍？', '$[1/4]$', [['$[1/2]$', '$[1/2]$ なのは、辺の長さ。面積は、どうなるかな？'], ['$[1/8]$', '3乗は、体積のときだよ'], ['$[1/3]$', '三角形は、ぬいた所もふくめて何個に分かれているかな？']]),
        fig: fracFig(1, { hot: true }),
      });
      for (let i = 1; i <= n; i++) {
        const [N, D] = [3 ** i, 4 ** i];
        b.group({
          label: `${i}回めのあと`,
          goal: i === 1 ? '1回ぬいたあとの、面積と個数を求める' : `${i}回ぬいたあとの、面積と個数を求める`,
          desc: i === 1 ? '同じ大きさの4つに分かれて、3つ残る。面積は $[3/4]$、三角形は3つ' : `残っている三角形のどれからも、また $[1/4]$ がぬける。面積は $[3/4]$ 倍、個数は3倍`,
          quiz:
            i === 1
              ? chooseVal('1回めのあと、残った面積は、はじめの何倍？', '$[3/4]$', [['$[1/4]$', 'それは、ぬいた部分。残ったのは、いくつ分かな？'], ['$[1/2]$', '同じ大きさの4つのうち、いくつ残ったかな？'], ['$[2/3]$', '4つに分かれて、そのうち1つをぬいたよ']])
              : chooseVal(`${i}回めのあと、残った面積は、はじめの何倍？`, `$[${N}/${D}]$`, [[`$[${3 * i}/${4 * i}]$`, `$[3/4]$ のままだよ。もう1回ぬくと、さらに $[3/4]$ 倍`], [`$[${3 ** (i - 1)}/${D}]$`, '残っている三角形は、どれも3つずつに分かれるよ'], [`$[${D - N}/${D}]$`, 'それは、ぬいた部分をぜんぶ合わせた大きさ']]),
        });
        b.step([ctr(i === 1 ? '"面積"=1-[1/4]=[3/4]' : `"面積"=[${N / 3}/${D / 4}]×[3/4]=[${N}/${D}]`)], {
          label: '残った面積を求める',
          desc: i === 1 ? '真ん中の1つ（$[1/4]$）をぬくので、$1-[1/4]=[3/4]$' : `前の $[${N / 3}/${D / 4}]$ が、また $[3/4]$ 倍になる`,
          why:
            i === 1
              ? why('なぜ、4つに分かれるの？', '中点を結ぶと、**合同な正三角形が4つ**できる。どれも、1辺が半分で、面積は $[1/4]$。', [{ fig: nestFig({ cuts: [1, 1], tile: true, marks: false }), note: '上の $1$ と下の $3$ で、合わせて4つ' }])
              : why('なぜ、また 3/4 倍になるの？', '残った三角形の**どれも**、同じように真ん中の $[1/4]$ をぬかれる。だから、全体の面積も $[3/4]$ 倍になる。', [{ play: [fracFig(i - 1), fracFig(i)], note: '形は小さくなっても、することは同じ' }]),
          fig: fracFig(i),
          fresh: true,
        });
        b.step([ctr(i === 1 ? '"個数"=3' : `"個数"=${N / 3}×3=${N}`)], { label: '残った個数を求める', desc: i === 1 ? '4つのうち1つをぬいて、残りは3つ' : `1つの三角形が3つに分かれるので、個数は3倍`, fig: fracFig(i, { hot: true, note: `"残った三角形は "${N}"個"` }), fresh: true });
      }
      const [N, D] = [3 ** n, 4 ** n];
      return b.done({ answer: `面積は $[${N}/${D}]$ 倍、三角形は $${N}$個`, check: `三角形1つの1辺は $[1/${2 ** n}]$ 倍だから、面積は $[1/${D}]$ 倍。それが $${N}$個あるので $[1/${D}]×${N}=[${N}/${D}]$。同じ答え！`, doneGoal: '面積と個数が求められた！' });
    },
  };
}

/* ---- 入力の型 ---- */
const RKEY = { ops: '/.', keys: ['frac'] as ('frac' | 'π')[], size: 's' as const };
const AKEY = { ops: '/.', keys: ['frac', 'π'] as ('frac' | 'π')[], size: 'm' as const };
const pcs = [
  { v: 'ade', t: '△ADE' },
  { v: 'dbce', t: '台形DBCE' },
  { v: 'abc', t: '△ABC' },
];
const pv = (f: () => Scene): Scene | null => safe(f);
/** 入力の見本の図：入れた数で解いて、はじめの「問題の図」を出す */
export const pvQ = (read: (v: Vals) => Job) => (v: Vals): Scene | null => safe(() => read(v).solve().S[0].fig ?? null);
const two = (v: Vals): Ratio => rRatios(v, [0, 1], '比', 60);
export { AKEY, RKEY, low2, pv, safe, two };

export const FLAT: Part[] = [
  {
    kind: {
      k: 'area',
      name: '相似比と面積',
      group: G1,
      sub: '一方の面積から、もう一方の面積',
      form: '相似な2つの {a} P、Q\n相似比は {0} : {1}\n{b} の面積が {2} cm² のとき、\nもう一方の面積は？',
      f: [{ name: 'P の比', ...RKEY }, { name: 'Q の比', ...RKEY }, { name: '面積', ...AKEY }],
      o: [shapeOpt(), { name: '面積がわかっているほう', items: [{ v: 'p', t: 'P' }, { v: 'q', t: 'Q' }] }],
      ex: [vals('area', [2, 3, 12], ['tri', 'p']), vals('area', [3, 5, 100], ['rect', 'q']), vals('area', [6, 9, '8π'], ['circ', 'p'])],
      preview: (v) => pv(() => pairFig({ a: two(v).n[0], b: two(v).n[1], shape: v.o[0] as Flat, side: [nv(two(v).raw[0]), nv(two(v).raw[1])] })),
    },
    read: readArea,
  },
  {
    kind: {
      k: 'side',
      name: '辺の長さと面積比',
      group: G1,
      sub: '相似比・周の比・面積の比',
      form: '相似な2つの {a} P、Q\n対応する辺の長さは、\nP が {0} cm、Q が {1} cm\n周の長さの比と、面積の比は？',
      f: [{ name: 'P の辺', ...RKEY }, { name: 'Q の辺', ...RKEY }],
      o: [shapeOpt(3)],
      ex: [vals('side', [6, 9], ['tri']), vals('side', [10, 4], ['rect']), vals('side', ['1.5', 2], ['pent'])],
      preview: (v) => pv(() => pairFig({ a: two(v).n[0], b: two(v).n[1], shape: v.o[0] as Flat, side: [`${nv(two(v).raw[0])}'cm'`, `${nv(two(v).raw[1])}'cm'`] })),
    },
    read: readSide,
  },
  {
    kind: {
      k: 'rev',
      name: '面積から相似比',
      group: G1,
      sub: '2つの面積から、長さの比にもどす',
      form: '相似な2つの {a} P、Q\n面積は、P が {0} cm²、\nQ が {1} cm²\n相似比は？',
      f: [{ name: 'P の面積', ...AKEY }, { name: 'Q の面積', ...AKEY }],
      o: [shapeOpt()],
      ex: [vals('rev', [18, 50], ['tri']), vals('rev', ['16π', '9π'], ['circ']), vals('rev', [10, 20], ['rect'])],
      note: '「面積の比が 9:25」のときは、9 と 25 を入れる',
      preview: (v) => pv(() => pairFig({ a: Math.sqrt(qnum(rVal(v.f[0], 'P').q)), b: Math.sqrt(qnum(rVal(v.f[1], 'Q').q)), shape: v.o[0] as Flat, val: [vu(rVal(v.f[0], 'P'), 'cm2'), vu(rVal(v.f[1], 'Q'), 'cm2')] })),
    },
    read: readRev,
  },
  {
    kind: {
      k: 'revlen',
      name: '面積から辺の長さ',
      group: G1,
      sub: '面積の比 → 相似比 → 長さ',
      form: '相似な2つの三角形 P、Q\n面積は、P が {0} cm²、\nQ が {1} cm²\nP の1つの辺が {2} cm のとき、\n対応する Q の辺は？',
      f: [{ name: 'P の面積', ...AKEY }, { name: 'Q の面積', ...AKEY }, { name: 'P の辺の長さ', ...RKEY }],
      ex: [vals('revlen', [12, 27, 8]), vals('revlen', [75, 48, 10]), vals('revlen', [5, 10, 6])],
      preview: (v) => pv(() => pairFig({ a: Math.sqrt(qnum(rVal(v.f[0], 'P').q)), b: Math.sqrt(qnum(rVal(v.f[1], 'Q').q)), shape: 'tri', side: [`${nv(rNum(v.f[2], 'P', LEN))}'cm'`, '"?"'], val: [vu(rVal(v.f[0], 'P'), 'cm2'), vu(rVal(v.f[1], 'Q'), 'cm2')] })),
    },
    read: readRevLen,
  },
  {
    kind: {
      k: 'cut',
      name: '三角形と台形の比',
      group: G1,
      sub: 'DE∥BC で切ったときの面積の比',
      form: '△ABC で、DE // BC\n{a} = {0} : {1}\n△ADE と台形 DBCE の\n面積の比は？',
      f: [{ name: '前の数', ...RKEY }, { name: 'あとの数', ...RKEY }],
      o: [{ name: 'わかっている比', items: cmItems }],
      ex: [vals('cut', [1, 1], ['db']), vals('cut', [2, 1], ['db']), vals('cut', [6, 9], ['bc']), vals('cut', [3, 5], ['ab'])],
      preview: (v) => pv(() => cutRatio(v, 0).F({}, true)),
    },
    read: readCut,
  },
  {
    kind: {
      k: 'cutv',
      name: '三角形と台形の面積',
      group: G1,
      sub: '1つの面積から、ほかの面積',
      form: '△ABC で、DE // BC\n{c} = {0} : {1}\n{a} の面積が {2} cm² のとき、\n{b} の面積は？',
      f: [{ name: '前の数', ...RKEY }, { name: 'あとの数', ...RKEY }, { name: '面積', ...AKEY }],
      o: [{ name: 'わかっている図形', items: pcs }, { name: '求める図形', items: pcs }, { name: 'わかっている比', items: cmItems }],
      ex: [vals('cutv', [1, 2, 5], ['ade', 'dbce', 'db']), vals('cutv', [2, 1, 45], ['abc', 'dbce', 'db']), vals('cutv', [6, 9, 40], ['dbce', 'ade', 'bc']), vals('cutv', [3, 5, 50], ['abc', 'ade', 'ab'])],
      preview: (v) => pv(() => cutRatio(v, 2).F({}, true)),
    },
    read: readCutV,
  },
  {
    kind: {
      k: 'strip',
      name: '平行線で3つに切る',
      group: G1,
      sub: '3等分した点を通る平行線など',
      form: '△ABC の辺 AB を、\nAD : DF : FB = {0} : {1} : {2}\nに分け、D、F を通って\nBC に平行な線で切る\n3つの部分の面積の比は？',
      f: [{ name: 'AD', ...RKEY }, { name: 'DF', ...RKEY }, { name: 'FB', ...RKEY }],
      ex: [vals('strip', [1, 1, 1]), vals('strip', [2, 1, 1]), vals('strip', [1, 2, 3])],
      preview: (v) => pv(() => nestFig({ cuts: rRatios(v, [0, 1, 2], '比', 20).n, marks: rRatios(v, [0, 1, 2], '比', 20).raw.map(nv) })),
    },
    read: readStrip,
  },
  {
    kind: {
      k: 'perp',
      name: '直角からの垂線',
      group: G1,
      sub: '直角三角形を2つに分けたとき',
      form: '∠A = 90°の △ABC で、\nA から BC に垂線 AD をひく\nAB = {0} cm、AC = {1} cm\n△ABD と △CAD の\n面積の比は？',
      f: [{ name: 'AB', ...RKEY }, { name: 'AC', ...RKEY }],
      ex: [vals('perp', [6, 8]), vals('perp', [4, 6]), vals('perp', [9, 6])],
      preview: pvQ(readPerp),
    },
    read: readPerp,
  },
  {
    kind: {
      k: 'frac',
      name: 'フラクタル',
      group: G1,
      sub: '真ん中をぬくことをくり返す図形',
      form: '正三角形の真ん中をぬくことを、\n{0} 回くり返す\n残った面積と、三角形の個数は？',
      f: [{ name: 'くり返す回数', ops: '', size: 's' }],
      ex: [vals('frac', [2]), vals('frac', [3]), vals('frac', [4])],
      preview: (v) => pv(() => fracFig(rInt(v.f[0], '回数', { min: 1, max: 5 }))),
    },
    read: readFrac,
  },
];
