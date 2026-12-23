/* 相似な立体：表面積の比（2乗）と体積の比（3乗）、比からもどす、相似かどうか。
 * 円錐・角錐を平行な平面で切る、円錐の容器の水。 */
import { rNum } from '../../kit/vals.ts';
import { radd, rdiv, rMx, rmul, rq, rroot } from '../../math/radical.ts';
import { backCheck, chooseR, chooseVal, ctr, easyStep, halfLow, LEN, nt, nv, nv2, powStep, Q, qdiv, qeq, qmul, R, ratioOf, rOpt, rRatios, Rt, rVal, steps, UNIT, unitStep, UserError, vals, vt, vu, why, type Builder, type Job, type Part, type Ratio, type Scene, type Unit, type Vals } from './base.ts';
import { AKEY, RKEY, low2, pv, pvQ, two } from './flat.ts';
import type { Leg } from './figs.ts';
import { BODY, TIP, canTile3, cutFig, pair3, watFig, type Body, type Pair3, type Tip } from './figs3.ts';
import { whyCu, whyRest3, whyRestSide, whySide, whySkin } from './whys.ts';

const G3 = '相似な立体';
const BODIES = ['cube', 'ball', 'cyl', 'cone', 'pyr'] as const;
const bodyOpt = { name: '立体', items: BODIES.map((b) => ({ v: b, t: BODY[b] })) };
const LS = '"P の表面積":"Q の表面積"',
  LV = '"P の体積":"Q の体積"';
const same11 = (r: Ratio): void => {
  if (r.n[0] === r.n[1]) throw new UserError('2つの大きさが等しいと、合同な立体になり、表面積も体積も同じです。ちがう大きさにしてください');
};

/* ---- 対応する長さ → 表面積の比・体積の比 ---- */
const PARTOF: Record<Body, string> = { cube: '1辺の長さ', ball: '半径', cyl: '底面の半径', cone: '底面の半径', pyr: '底面の1辺' };
function readSol(v: Vals): Job {
  const shape = rOpt(v, 0, BODIES),
    r = rRatios(v, [0, 1], '長さの比', 30);
  same11(r);
  const [a, b] = r.n,
    side = r.raw.map((x) => `${nv(x)}'cm'`) as [string, string],
    sm: [string, string] = [String(a), String(b)];
  const F = (o: Partial<Pair3>): Scene => pair3({ a, b, shape, side: sm, ...o });
  return {
    text: `相似な${BODY[shape]}（${nt(r.raw[0])}cmと${nt(r.raw[1])}cm）の表面積比と体積比`,
    ask: { text: `相似な2つの${BODY[shape]} P、Q がある。${PARTOF[shape]}は、P が $${side[0]}$、Q が $${side[1]}$。\n表面積の比と、体積の比を求めよう。` },
    start: '表面積の比と、体積の比を求める',
    solve() {
      const b0 = steps();
      b0.start([ctr(`"${PARTOF[shape]}："${side[0]}"と"${side[1]}`)], { label: '問題の図', desc: `緑の数は、${PARTOF[shape]}。対応する長さの比が、相似比になる`, goal: '表面積の比と、体積の比を求める', fig: F({ side }) });
      b0.add([ctr(`"相似比"=${r.easy ? '' : `${R(r.raw)}=`}${a}:${b}`)], {
        label: '相似比を求める',
        goal: '対応する長さから、相似比を求める',
        desc: `相似比は、対応する長さの比。$${a}:${b}$`,
        why: why('立体の相似比って、何の比？', '形が同じで、大きさだけがちがう立体を、**相似な立体**という。相似比は、**対応する長さの比**（辺・半径・高さなど）。', [{ fig: F({ hot: 2 }), note: '辺でも、半径でも、高さでも、同じ比になる' }]),
        quiz: chooseR('相似比（P:Q）は、どれ？', [a, b], [[[a * a, b * b], '長さの比を、そのまま簡単にしよう'], [[b, a], '順番が逆になっているよ。P、Q の順にならべよう'], halfLow(r), [[a, a + b], 'たさなくてよいよ。P と Q の長さを、そのままくらべよう']]),
        fig: F({}),
      });
      powStep(b0, { L: LS, a, b, k: 2, what: '表面積', figs: [F({ tile: true, skin: true }), F({ tile: true, skin: true, tags: [a * a, b * b] })], why: whySkin(a, b) });
      powStep(b0, { L: LV, a, b, k: 3, what: '体積', figs: [F({ tile: true, lit: canTile3(a, b) ? 'layer' : undefined, ...(canTile3(a, b) ? {} : { hot: 2 }) }), F({ tile: true, tags: [a ** 3, b ** 3] })], why: whyCu(a, b) });
      const k = a < b ? Q(b, a) : Q(a, b),
        big = a < b ? 'Q' : 'P';
      return b0.done({
        answer: `表面積の比 $${a * a}:${b * b}$、体積の比 $${a ** 3}:${b ** 3}$`,
        check:
          shape === 'cube'
            ? `立方体なら、直接計算できる。表面積は $6×${nv(r.raw[0])}^2$ と $6×${nv(r.raw[1])}^2$、体積は $${nv(r.raw[0])}^3$ と $${nv(r.raw[1])}^3$。比は、それぞれ2乗と3乗になっている！`
            : `${big} の長さは、${big === 'Q' ? 'P' : 'Q'} の $${nv2(k)}$ 倍。表面積は2つの方向で $${nv2(k)}×${nv2(k)}=${nv2(qmul(k, k))}$ 倍、体積は3つの方向で $${nv2(qmul(qmul(k, k), k))}$ 倍。求めた比と合っている！`,
        doneGoal: '2つの比が求められた！',
      });
    },
  };
}

/* ---- 相似比と、一方の表面積・体積 ---- */
function readVol(v: Vals): Job {
  const shape = rOpt(v, 0, BODIES),
    who = rOpt(v, 1, ['p', 'q'] as const),
    what = rOpt(v, 2, ['vol', 'surf'] as const),
    r = rRatios(v, [0, 1], '相似比', 30),
    val = rVal(v.f[2], what === 'vol' ? '体積' : '表面積');
  same11(r);
  const [a, b] = r.n,
    k = what === 'vol' ? 3 : 2,
    u: Unit = what === 'vol' ? 'cm3' : 'cm2',
    W = what === 'vol' ? '体積' : '表面積',
    P = who === 'p',
    [w, x] = P ? ['P', 'Q'] : ['Q', 'P'],
    N = [a ** k, b ** k],
    [n1, n2] = P ? N : [N[1], N[0]];
  const V = (g?: string): [string, string] => (P ? [vu(val, u), g ?? '"?"'] : [g ?? '"?"', vu(val, u)]);
  const F = (o: Partial<Pair3>, g?: string): Scene => pair3({ a, b, shape, side: [String(a), String(b)], val: V(g), ...o });
  return {
    text: `相似比${Rt(r.raw)}の${BODY[shape]}、${w}の${W}${vut2(vt(val), u)}→${x}`,
    ask: { text: `相似な2つの${BODY[shape]} P、Q があり、相似比は $${R(r.raw)}$。\n${w} の${W}が $${vu(val, u)}$ のとき、${x} の${W}を求めよう。` },
    start: `${x} の${W}を求める`,
    solve() {
      const b0 = steps();
      b0.start([ctr(`"P と Q の相似比"=${R(r.raw)}`)], { label: '問題の図', desc: `求めるのは${W}。長さの比から、${W}の比を考えよう`, goal: `${x} の${W}を求める`, fig: F({ side: r.raw.map(nv) as [string, string] }) });
      easyStep(b0, r, { L: '"相似比"', name: '相似比', fig: F({}) });
      if (k === 3) powStep(b0, { L: LV, a, b, k, what: W, rule: a + b < 6, figs: [F({ tile: true, lit: canTile3(a, b) ? 'layer' : undefined, ...(canTile3(a, b) && shape === 'cube' ? {} : { hot: 2 }) }), F({ tile: true, tags: [N[0], N[1]] })], why: whyCu(a, b) });
      else powStep(b0, { L: LS, a, b, k, what: W, rule: a + b < 6, figs: [F({ tile: true, skin: true }), F({ tile: true, skin: true, tags: [N[0], N[1]] })], why: whySkin(a, b) });
      const got = unitStep(b0, {
        from: { name: `${w} の${W}`, n: n1, v: val },
        to: { name: `${x} の${W}`, n: n2 },
        unit: u,
        what: W,
        label: `${x} の${W}を求める`,
        ng: [
          [qmul(val.q, P ? Q(b ** (5 - k), a ** (5 - k)) : Q(a ** (5 - k), b ** (5 - k))), k === 3 ? '2乗の比で計算しているよ。体積は、3つの方向にのびるね' : '3乗の比で計算しているよ。表面積は「面積」だね'],
          [qmul(val.q, P ? Q(b, a) : Q(a, b)), `長さの比で計算しているよ。${W}の比を使おう`],
        ],
        figs: (s, one, g) => (s === 'one' ? F({ tags: [N[0], N[1]], hot: P ? 0 : 1, top: `"比の1つ分は "${vu(one, u)}` }) : F({ tags: [N[0], N[1]], hot: P ? 1 : 0 }, vu(g, u))),
      });
      return b0.done({ answer: `$${vu(got, u)}$`, check: backCheck(P ? val : got, P ? got : val, N), doneGoal: `${x} の${W}が求められた！` });
    },
  };
}
const vut2 = (s: string, u: Unit): string => s + { cm2: 'cm²', cm3: 'cm³' }[u as 'cm2' | 'cm3'];

/* ---- 表面積の比 ⇄ 体積の比（相似比にもどす） ---- */
const cbrt = (n: number): number | null => {
  const c = Math.round(Math.cbrt(n));
  return c ** 3 === n ? c : null;
};
/** 面積・体積の比から、相似比にもどす「なぜ？」 */
const whyBackTo = (FW: string, k: number, whole: boolean, [sa, sb]: readonly [string, string], [A, B]: readonly [number, number]): ReturnType<typeof why> =>
  why(`${FW}の比から、どうもどすの？`, `${FW}の比は、相似比の**${k}乗**。だから、${k}乗する前の数をさがすと、相似比にもどる。`, [
    { lines: whole ? [ctr(`${sa}^${k}=${A}`), ctr(`${sb}^${k}=${B}`)] : [ctr(`(${sa})^2=${A}`), ctr(`(${sb})^2=${B}`)] },
    { lines: [ctr('"長さ" → "2乗" → "表面積"'), ctr('"長さ" → "3乗" → "体積"')], note: '長さの比（相似比）が、まん中のつなぎ役' },
  ]);

/* ---- 体積・表面積の比 → 相似比 → 高さ ----
 * 球や立方体は、体積だけで大きさが決まってしまう（長さを別にあたえると、つじつまが合わない）ので、入れない */
const TALLS = ['cyl', 'cone', 'pyr'] as const;
function readVLen(v: Vals): Job {
  const shape = rOpt(v, 0, TALLS),
    from = rOpt(v, 1, ['vol', 'surf'] as const),
    FW = from === 'vol' ? '体積' : '表面積',
    k = from === 'vol' ? 3 : 2,
    u: Unit = from === 'vol' ? 'cm3' : 'cm2';
  const x = rVal(v.f[0], `P の${FW}`),
    y = rVal(v.f[1], `Q の${FW}`),
    l = rNum(v.f[2], 'P の高さ', LEN);
  if (x.pi !== y.pi) throw new UserError('π は、両方につけるか、両方ともつけないでください');
  const r = ratioOf([x.q, y.q], `${FW}の比`, k === 3 ? 27000 : 900);
  same11(r);
  const [A, B] = r.n,
    a = k === 3 ? cbrt(A) : Math.sqrt(A),
    b = k === 3 ? cbrt(B) : Math.sqrt(B);
  if (a === null || b === null) throw new UserError(`体積の比を簡単にすると ${A}：${B} で、3乗する前の数が整数になりません。8 と 27、1 と 64 のように、3乗の数の比になる体積にしてください`);
  const whole = Number.isInteger(a) && Number.isInteger(b),
    sa = whole ? String(a) : rMx(rroot(A)),
    sb = whole ? String(b) : rMx(rroot(B));
  const F = (o: Partial<Pair3>, g = '"?"'): Scene => pair3({ a, b, shape, side: [`"高さ "${nv(l)}'cm'`, `"高さ "${g}`], val: [vu(x, u), vu(y, u)], ...o });
  const L = from === 'vol' ? LV : LS;
  return {
    text: `相似な${BODY[shape]}の${FW}${vt(x)}、${vut2(vt(y), u)}、Pの高さ${nt(l)}cm→Qの高さ`,
    ask: { text: `相似な2つの${BODY[shape]} P、Q の${FW}は、P が $${vu(x, u)}$、Q が $${vu(y, u)}$。\nP の高さが $${nv(l)}'cm'$ のとき、Q の高さを求めよう。` },
    start: 'Q の高さを求める',
    solve() {
      const b0 = steps();
      b0.start([ctr(`${L}=${vu(x, u).replace(UNIT[u], '')}:${vu(y, u).replace(UNIT[u], '')}`)], { label: '問題の図', desc: '緑の数は、高さ。長さを求めるには、長さの比（**相似比**）がいる', goal: 'Q の高さを求める', fig: F({}) });
      if (!r.easy || x.pi) easyStep(b0, { ...r, easy: false }, { pi: x.pi, L: `"${FW}の比"`, name: `${FW}の比`, goal: `${FW}の比を、簡単な整数の比にする`, fig: F({ tags: [A, B] }) });
      const br = whole ? ['', ''] : ['(', ')'];
      b0.add([ctr(`"相似比"=${sa}:${sb}`)], {
        label: '相似比にもどす',
        goal: `${k}乗する前の数にもどして、相似比を求める`,
        desc: `$${br[0]}${sa}${br[1]}^${k}=${A}$、$${br[0]}${sb}${br[1]}^${k}=${B}$ だから、相似比は $${sa}:${sb}$`,
        why: whyBackTo(FW, k, whole, [sa, sb], [A, B]),
        quiz: whole
          ? chooseR('相似比（P:Q）は、どれ？', [a, b], [[[A, B], `それは${FW}の比のまま。${k}乗する前の数にもどそう`], k === 3 && [[a * a, b * b], `$${a}×${a}=${a * a}$、$${b}×${b}=${b * b}$。まだ2乗の数だよ。体積は、同じ数を3回かけたもの`], [[b, a], '順番が逆になっているよ'], [[a, B], `両方とも、${k}乗する前の数にもどそう`]])
          : chooseVal('相似比（P:Q）は、どれ？', `$${sa}:${sb}$`, [[`$${A}:${B}$`, `それは${FW}の比のまま。2乗する前の数にもどそう`], [`$${A * A}:${B * B}$`, '2乗ではなく、平方根を考えよう'], [`$${sb}:${sa}$`, '順番が逆になっているよ']]),
        fig: F({ tags: [A, B], hot: 2, top: `"相似比 "${sa}:${sb}` }),
      });
      if (whole) {
        const got = unitStep(b0, {
          from: { name: 'P の高さ', n: a, v: { q: l, pi: false } },
          to: { name: 'Q の高さ', n: b },
          unit: 'cm',
          what: '長さ',
          label: 'Q の高さを求める',
          ng: [[qmul(l, Q(B, A)), `${FW}の比で計算しているよ。長さには、相似比を使おう`], k === 3 && [qmul(l, Q(b * b, a * a)), '2乗の比で計算しているよ。長さには、相似比をそのまま使おう']],
          figs: (s, one, g) => (s === 'one' ? F({ hot: 0, top: `"相似比の1つ分は "${vu(one, 'cm')}` }) : F({ hot: 1 }, vu(g, 'cm'))),
        });
        return b0.done({ answer: `$${vu(got, 'cm')}$`, check: `高さの比 $${nv(l)}:${nv(got.q)}$ を簡単にすると $${a}:${b}$。${k}乗すると $${A}:${B}$ で、${FW}の比と合っている！`, doneGoal: 'Q の高さが求められた！' });
      }
      const got = rMx(rmul(rq(l), rdiv(rroot(B), rroot(A))));
      b0.add([ctr(`${nv(l)}×[${sb}/${sa}]=${got}'cm'`)], {
        label: 'Q の高さを求める',
        goal: 'Q は P の何倍かを使って、高さを求める',
        desc: `Q の高さは、P の高さの $[${sb}/${sa}]$ 倍。計算して $${got}'cm'$`,
        why: why('なぜ、分数をかけるの？', `相似比が $${sa}:${sb}$ なら、Q は P の $[${sb}/${sa}]$ 倍の長さ。分母に √ があれば、有理化して整える。`, [{ lines: [ctr('"P が 2、Q が 3 なら、Q は P の "[3/2]" 倍"')] }]),
        quiz: chooseVal('Q の高さは、どれ？', `$${got}'cm'$`, [[`$${nv(qmul(l, Q(B, A)))}'cm'$`, '表面積の比で計算しているよ。長さには、相似比を使おう'], [`$${rMx(rmul(rq(l), rdiv(rroot(A), rroot(B))))}'cm'$`, '比が逆になっているよ。大きいのは、どちらかな？'], [`$${rMx(radd(rq(l), rq(1)))}'cm'$`, '何倍になるかを考えよう']]),
        fig: F({ hot: 1 }, `${got}'cm'`),
      });
      return b0.done({ answer: `$${got}'cm'$`, check: `だいたいの大きさは $${(Math.sqrt(B / A) * (l.n / l.d)).toFixed(2)}'cm'$。P の高さより${B > A ? '高く、Q のほうが大きい' : '低く、Q のほうが小さい'}ことと合っている`, doneGoal: 'Q の高さが求められた！' });
    },
  };
}
function readVrev(v: Vals): Job {
  const shape = rOpt(v, 0, BODIES),
    from = rOpt(v, 1, ['vol', 'surf'] as const);
  const x = rVal(v.f[0], from === 'vol' ? 'P の体積' : 'P の表面積'),
    y = rVal(v.f[1], from === 'vol' ? 'Q の体積' : 'Q の表面積');
  if (x.pi !== y.pi) throw new UserError('π は、両方につけるか、両方ともつけないでください');
  const FW = from === 'vol' ? '体積' : '表面積',
    TW = from === 'vol' ? '表面積' : '体積',
    k = from === 'vol' ? 3 : 2,
    u: Unit = from === 'vol' ? 'cm3' : 'cm2';
  const r = ratioOf([x.q, y.q], `${FW}の比`, from === 'vol' ? 27000 : 900);
  same11(r);
  const [A, B] = r.n;
  const root = (n: number): number | null => (k === 3 ? cbrt(n) : Number.isInteger(Math.sqrt(n)) ? Math.sqrt(n) : null);
  const a = root(A),
    b = root(B);
  if (k === 3 && (a === null || b === null)) throw new UserError(`体積の比を簡単にすると ${A}：${B} で、3乗する前の数が整数になりません。8 と 27、1 と 64 のように、3乗の数の比になる体積にしてください`);
  const whole = a !== null && b !== null,
    sa = whole ? String(a) : rMx(rroot(A)),
    sb = whole ? String(b) : rMx(rroot(B));
  const F = (o: Partial<Pair3>): Scene => pair3({ a: A ** (1 / k), b: B ** (1 / k), shape, val: [vu(x, u), vu(y, u)], ...o });
  const kk = (n: number): string => (/√/.test(sa + sb) ? `(${n ? sb : sa})` : n ? sb : sa);
  return {
    text: `相似な${BODY[shape]}の${FW}${vt(x)}、${vut2(vt(y), u)}→${TW}の比`,
    ask: { text: `相似な2つの${BODY[shape]} P、Q の${FW}は、P が $${vu(x, u)}$、Q が $${vu(y, u)}$。\n相似比と、${TW}の比を求めよう。` },
    start: `相似比と、${TW}の比を求める`,
    solve() {
      const b0 = steps(),
        LF = from === 'vol' ? LV : LS,
        LT = from === 'vol' ? LS : LV;
      b0.start([ctr(`${LF}=${R([x.q, y.q])}`)], { label: '問題の図', desc: `${FW}から${TW}へは、直接は行けない。いちど**相似比**にもどす`, goal: `相似比と、${TW}の比を求める`, fig: F({}) });
      if (!r.easy || x.pi) easyStep(b0, { ...r, easy: false }, { pi: x.pi, L: `"${FW}の比"`, name: `${FW}の比`, goal: `${FW}の比を、簡単な整数の比にする`, fig: F({ tags: [A, B] }) });
      const whyBack = whyBackTo(FW, k, whole, [sa, sb], [A, B]);
      b0.add([ctr(`"相似比"=${sa}:${sb}`)], {
        label: '相似比にもどす',
        goal: `${k}乗する前の数にもどして、相似比を求める`,
        desc: `$${kk(0)}^${k}=${A}$、$${kk(1)}^${k}=${B}$ だから、相似比は $${sa}:${sb}$`,
        why: whyBack,
        quiz: whole
          ? chooseR('相似比（P:Q）は、どれ？', [a!, b!], [[[A, B], `それは${FW}の比のまま。${k}乗する前の数にもどそう`], k === 3 && Number.isInteger(A / 3) && Number.isInteger(B / 3) ? [[A / 3, B / 3], '3でわるのではないよ'] : null, [[b!, a!], '順番が逆になっているよ'], [[a!, B], `両方とも、${k}乗する前の数にもどそう`], [[a! * a!, b! * b!], 'もう1回、もどせるよ']])
          : chooseVal('相似比（P:Q）は、どれ？', `$${sa}:${sb}$`, [[`$${A}:${B}$`, `それは${FW}の比のまま。2乗する前の数にもどそう`], [`$${A * A}:${B * B}$`, '2乗ではなく、平方根を考えよう'], [`$${sb}:${sa}$`, '順番が逆になっているよ']]),
        fig: F({ tags: [A, B], hot: 2, side: [sa, sb] }),
      });
      let ans: string;
      if (whole) {
        powStep(b0, { L: LT, a: a!, b: b!, k: from === 'vol' ? 2 : 3, what: TW, figs: [F({ side: [sa, sb], skin: from === 'vol', hot: 2 }), F({ side: [sa, sb], skin: from === 'vol', tags: from === 'vol' ? [a! ** 2, b! ** 2] : [a! ** 3, b! ** 3] })], why: from === 'vol' ? whySkin(a!, b!) : whyCu(a!, b!) });
        ans = from === 'vol' ? `${a! ** 2}:${b! ** 2}` : `${a! ** 3}:${b! ** 3}`;
      } else {
        /* (√A)³ = A√A */
        const ca = rMx(rroot(A, A)),
          cb = rMx(rroot(B, B));
        ans = `${ca}:${cb}`;
        b0.add([ctr(`${LT}=(${sa})^3:(${sb})^3`), ctr(`=${ans}`)], {
          label: '体積の比を求める',
          goal: '相似比を3乗して、体積の比にする',
          desc: `体積の比は、相似比の3乗の比。$(${sa})^3=${ca}$、$(${sb})^3=${cb}$`,
          why: whyCu(2, 3),
          quiz: chooseVal('体積の比（P:Q）は、どれ？', `$${ans}$`, [[`$${A}:${B}$`, 'それは表面積の比だよ'], [`$${sa}:${sb}$`, 'それは相似比だよ'], [`$${A ** 3}:${B ** 3}$`, '3乗するのは、表面積の比ではなく、相似比だよ']]),
          fig: F({ side: [sa, sb], hot: 2 }),
        });
      }
      return b0.done({ answer: `相似比 $${sa}:${sb}$、${TW}の比 $${ans}$`, check: `相似比を${k}乗してもどすと $${kk(0)}^${k}:${kk(1)}^${k}=${A}:${B}$。はじめの${FW}の比と合っている！`, doneGoal: '2つの比が求められた！' });
    },
  };
}

/* ---- 相似かどうか ---- */
function readSimq(v: Vals): Job {
  const shape = rOpt(v, 0, ['cyl', 'cone'] as const);
  const [r1, h1, r2, h2] = ['P の半径', 'P の高さ', 'Q の半径', 'Q の高さ'].map((n, i) => rNum(v.f[i], n, LEN));
  const rr = ratioOf([r1, r2], '半径の比'),
    hh = ratioOf([h1, h2], '高さの比'),
    ok = rr.n[0] === hh.n[0] && rr.n[1] === hh.n[1];
  const T = (h: { n: number; d: number }, x: { n: number; d: number }): number => Math.min(4.2, Math.max(0.7, h.n / h.d / (x.n / x.d)));
  const F = (o: Partial<Pair3>): Scene => pair3({ a: r1.n / r1.d, b: r2.n / r2.d, shape, tall: [T(h1, r1), T(h2, r2)], side: [`"半径 "${nv(r1)}'cm'`, `"半径 "${nv(r2)}'cm'`], val: [`"高さ "${nv(h1)}'cm'`, `"高さ "${nv(h2)}'cm'`], ...o });
  const both = R(rr.n) === R(hh.n);
  return {
    text: `${BODY[shape]}（${nt(r1)}、${nt(h1)}）と（${nt(r2)}、${nt(h2)}）は相似？`,
    ask: { text: `2つの${BODY[shape]} P、Q がある。\nP は、底面の半径 $${nv(r1)}'cm'$、高さ $${nv(h1)}'cm'$。\nQ は、底面の半径 $${nv(r2)}'cm'$、高さ $${nv(h2)}'cm'$。\nP と Q は、相似といえる？` },
    start: '2つの立体が、相似かどうかを調べる',
    solve() {
      const b = steps();
      const line = (n: string, r: Ratio): string => `"${n}の比"=${R(r.raw)}${r.easy ? '' : `=${R(r.n)}`}`;
      b.start([ctr('"P と Q は、相似？"')], { label: '問題の図', desc: '相似なら、**対応する長さの比が、ぜんぶ同じ**になるはず', goal: '2つの立体が、相似かどうかを調べる', fig: F({}) });
      b.add([ctr(line('半径', rr))], {
        label: '半径の比を求める',
        goal: '対応する長さを、1つずつくらべる',
        desc: `底面の半径の比は $${R(rr.n)}$`,
        quiz: [{ q: '相似かどうかは、何をくらべれば分かる？', ok: '半径の比と、高さの比の両方', ng: [{ a: '高さの比だけ', why: '高さだけ2倍にのばした立体は、同じ形かな？ 太さも見よう' }, { a: '体積の比だけ', why: '体積が分かっても、形が同じかどうかは分からないよ' }] }],
        why: why('なぜ、高さだけではだめなの？', '高さだけを2倍にすると、**細長い形**になって、形が変わってしまう。太さ（半径）も同じ倍率でないと、相似ではない。', [{ fig: pair3({ a: 1, b: 1, shape, tall: [1.6, 3.2], side: ['"半径は同じ"', '"半径は同じ"'], val: ['"高さ 1"', '"高さ 2"'] }), note: '高さだけを2倍にした図。形がちがう' }]),
        fig: F({ val: [undefined, undefined], hot: 2 }),
      });
      b.add([ctr(line('半径', rr)), ctr(line('高さ', hh))], {
        label: '高さの比を求める',
        goal: '高さの比も、同じように求める',
        desc: `高さの比は $${R(hh.n)}$`,
        quiz: hh.n[0] === hh.n[1] ? [] : chooseR('高さの比（P:Q）を簡単にすると？', hh.n, [[[hh.n[1], hh.n[0]], '順番が逆になっているよ'], [[hh.n[0] ** 2, hh.n[1] ** 2], '長さの比だから、2乗はしないよ'], !both && [rr.n, 'それは半径の比だよ'], [[hh.n[0], hh.n[1] + 1], '両方を、同じ数でわって考えよう']]),
        fig: F({}),
      });
      b.add([ctr(ok ? `${R(rr.n)}"と"${R(hh.n)}"は、等しい"` : `${R(rr.n)}"と"${R(hh.n)}"は、等しくない"`)], {
        label: ok ? '相似といえる' : '相似とはいえない',
        goal: '2つの比を見くらべて、答えを決める',
        desc: ok ? '半径の比と高さの比が同じ。どこも同じ倍率なので、P と Q は相似' : '半径の比と高さの比がちがう。倍率がそろっていないので、相似ではない',
        quiz: [ok ? { q: 'P と Q は、相似といえる？', ok: 'いえる', ng: [{ a: 'いえない', why: '半径の比と、高さの比を、もう一度見くらべよう' }] } : { q: 'P と Q は、相似といえる？', ok: 'いえない', ng: [{ a: 'いえる', why: '半径の比と、高さの比を、もう一度見くらべよう' }] }],
        why: ok
          ? why('母線や、円周は調べなくていいの？', '半径と高さが決まると、その立体の形は**ただ1つに決まる**。だから、この2つの比が等しければ、ほかの長さの比も等しくなる。', [{ lines: [ctr(`2π×"半径"`), ctr('"半径が k 倍なら、円周も k 倍"')] }])
          : why('どうすれば、相似になるの？', `半径の比と同じ $${R(rr.n)}$ になるように、高さを変えればよい。`, [{ lines: [ctr(`${nv(h1)}×${rat(Q(rr.n[1], rr.n[0]))}=${nv(qmul(h1, Q(rr.n[1], rr.n[0])))}`)], note: `Q の高さが $${nv(qmul(h1, Q(rr.n[1], rr.n[0])))}'cm'$ なら、P と相似になる` }]),
        fig: F({ hot: 2 }),
        fresh: true,
      });
      return b.done({
        answer: ok ? `相似といえる（相似比 $${R(rr.n)}$）` : '相似とはいえない',
        check: `1つの立体の中で、（高さ）÷（半径）をくらべてもよい。P は $${nv(h1)}÷${nv(r1)}=${nv(qdiv(h1, r1))}$、Q は $${nv(h2)}÷${nv(r2)}=${nv(qdiv(h2, r2))}$。${qeq(qdiv(h1, r1), qdiv(h2, r2)) ? '同じだから、同じ形！' : 'ちがうから、形もちがう！'}`,
        doneGoal: '相似かどうかが分かった！',
      });
    },
  };
}
const rat = (q: { n: number; d: number }): string => (q.d === 1 ? String(q.n) : `[${q.n}/${q.d}]`);

/* ================ 底面に平行な平面で切る ================ */
const TIPS = ['cone', 'tri', 'quad'] as const;
const tipOpt = { name: '立体', items: TIPS.map((t) => ({ v: t, t: TIP[t] })) };
type Ck = 'top' | 'bot' | 'all';
const CP: Record<Ck, 'a' | 'b' | 'd'> = { top: 'a', bot: 'b', all: 'd' };
/** 切った立体の共通の手。上の立体と全体の体積の比、必要なら下の立体まで */
function sliceSteps(b: Builder, kind: Tip, r: Ratio, L: (s?: Partial<Record<Ck, number>>) => (Leg | false)[], needBot: boolean, p: 2 | 3 = 3): void {
  const [a, c] = r.n,
    n = a + c,
    nm = TIP[kind],
    W = p === 3 ? '体積' : '側面積',
    [A, N] = [a ** p, n ** p];
  const F = (o: Partial<Parameters<typeof cutFig>[0]>): Scene => cutFig({ kind, cuts: [a, c], legend: L(), ...o });
  if (!r.easy) easyStep(b, r, { L: '"高さの比"', name: '高さの比', fig: F({}) });
  b.add([ctr(`"上の${nm}"∽"もとの${nm}"`)], {
    label: '相似な立体を見つける',
    goal: `${W}をくらべる、相似な立体を見つける`,
    desc: `底面に平行に切ったので、上の小さい${nm}は、もとの${nm}全体と相似`,
    why: why('なぜ、上の部分は全体と相似なの？', `頂点を中心に、もとの${nm}をそのまま縮めた形だから。**どの長さも、同じ割合**で小さくなる。`, [{ play: [F({ hot: 'all', legend: [] }), F({ gap: 1, hot: 0, legend: [] })] }], `下の部分は、上に平らな面がある。${nm}ではないので、相似ではない。`),
    quiz: [{ q: `上の${nm}と相似なのは、どれ？`, ok: `もとの${nm}全体`, ng: [{ a: '切ったあとの、下の立体', why: `下の立体は、上がとがっていないよ。形が同じかな？` }, { a: '相似な立体はない', why: `上の${nm}を、頂点を動かさずに大きくしていくと、何と重なるかな？` }] }],
    fig: F({ gap: 1, hot: 0 }),
  });
  b.add([ctr(`"相似比"=${a}:(${a}+${c})=${a}:${n}`)], {
    label: '相似比を求める',
    goal: '頂点からの高さをくらべて、相似比を求める',
    desc: `上の${nm}の高さが $${a}$、もとの${nm}の高さは $${a}+${c}=${n}$`,
    why: why(`なぜ、${a}:${c} ではいけないの？`, `$${c}$ は、**下の立体**の高さ。相似なのは、上の${nm}と**もとの${nm}全体**なので、全体の高さとくらべる。`, [{ fig: F({ hot: 'all', legend: [] }), note: `全体の高さは $${a}+${c}=${n}$` }]),
    quiz: chooseR(`上の${nm}と、もとの${nm}の相似比は？`, [a, n], [[[a, c], '下の立体の高さとくらべているよ。相似なのは、もとの全体'], [[n, a], '順番が逆になっているよ'], [[A, N], `それは${W}の比だよ。まずは長さから`], [[c, n], `上の${nm}の高さは、どちらかな？`]]),
    fig: F({ hot: 'all' }),
  });
  powStep(b, { L: p === 3 ? `"上の${nm}":"全体"` : '"上の側面":"全体の側面"', a, b: n, k: p, what: W, q: `上の${nm}と、もとの${nm}全体の${W}の比は？`, goal: `相似な2つの立体の、${W}の比を求める`, figs: [F({ hot: 'all' }), F({ gap: 1, hot: 0, tags: [A, undefined], legend: L({ top: A, all: N }) })], why: p === 3 ? whyCu(a, n) : whySide(kind, a, n) });
  if (needBot)
    b.add([ctr(`"${p === 3 ? '下の立体' : '下の側面'}"=${N}-${A}=${N - A}`)], {
      label: p === 3 ? '下の立体を求める' : '下の側面を求める',
      goal: `全体から、上の${nm}${p === 3 ? '' : 'の側面'}をひく`,
      desc: `全体を $${N}$ とみると、上は $${A}$。残りが、下の${p === 3 ? '立体' : '側面'}で $${N - A}$`,
      why: p === 3 ? whyRest3(kind, a, n, nm) : whyRestSide(kind, a, n, nm),
      quiz: chooseVal(`全体を $${N}$ とみると、下の${p === 3 ? '立体' : '側面'}は？`, `$${N - A}$`, [[`$${N}$`, `それは、もとの${nm}全体。上の部分をのぞこう`], [`$${c ** p}$`, `下の立体は、相似ではないよ。${p}乗の比は使えない`], p === 3 ? [`$${n * n - a * a}$`, 'それは2乗の数。体積は3乗だよ'] : [`$${n ** 3 - a ** 3}$`, 'それは3乗の数。側面積は「面積」だから、2乗だよ'], [`$${N + A}$`, '下の立体は、全体より小さいよ']]),
      fig: F({ gap: 1, hot: 1, tags: [A, N - A], legend: L({ top: A, all: N, bot: N - A }) }),
      fresh: true,
    });
}
const CT = (kind: Tip): Record<Ck, string> => ({ top: `上の${TIP[kind]}`, bot: '下の立体', all: 'もとの立体' });
function readCone(v: Vals): Job {
  const kind = rOpt(v, 0, TIPS),
    p = rOpt(v, 1, ['vol', 'side'] as const) === 'vol' ? 3 : 2,
    W = p === 3 ? '体積' : '側面積',
    r = rRatios(v, [0, 1], '高さの比', 12),
    [a, c] = r.n,
    n = a + c,
    A = a ** p,
    B = n ** p - A;
  /* たしかめ：長さを決めて、公式で計算する */
  const f3 = (x: number): string => (kind === 'cone' ? `底面の半径 $${x}'cm'$・高さ $${3 * x}'cm'$ で $[1/3]π×${x}^2×${3 * x}=${x === 1 ? '' : x ** 3}π$` : `底面積 $${x * x}'cm'^2$・高さ $${3 * x}'cm'$ で $[1/3]×${x * x}×${3 * x}=${x ** 3}$`),
    f2 = (x: number): string => (kind === 'cone' ? `底面の半径 $${x}'cm'$・母線 $${2 * x}'cm'$ で $π×${x}×${2 * x}=${2 * x * x}π$` : `側面の三角形の底辺 $${x}'cm'$・高さ $${2 * x}'cm'$ で、1つが $${x * x}'cm'^2$`);
  const f = p === 3 ? f3 : f2,
    u = kind === 'cone' ? 'π' : '',
    m = p === 2 && kind === 'cone' ? 2 : 1;
  const L = (s: Partial<Record<Ck, number>> = {}): (Leg | false)[] => (['top', 'all', 'bot'] as const).map((k) => s[k] !== undefined && { id: k, name: (p === 3 ? CT(kind) : { top: '上の側面', all: '全体の側面', bot: '下の側面' })[k], n: s[k], pen: CP[k] });
  return {
    text: `${TIP[kind]}の高さを${Rt(r.raw)}に分けて切った${W}比`,
    ask: { text: `${TIP[kind]}を、高さを頂点から順に $${R(r.raw)}$ に分ける点を通り、底面に平行な平面で切る。\n上の${TIP[kind]}と、下の立体の${W}の比を求めよう。${p === 3 ? '' : '（切り口と底面は、入れない）'}` },
    start: `上と下の立体の、${W}の比を求める`,
    solve() {
      const b = steps();
      b.start([ctr(`"高さの比（上から）"=${R(r.raw)}`)], { label: '問題の図', desc: p === 3 ? '緑の数は、高さを分けた比' : '緑の数は、高さを分けた比。くらべるのは、まわりの側面の広さ', goal: `上と下の立体の、${W}の比を求める`, fig: cutFig({ kind, cuts: [a, c], marks: r.raw.map(nv) }) });
      sliceSteps(b, kind, r, L, true, p);
      b.add([ctr(`"上の${p === 3 ? TIP[kind] : '側面'}":"下の${p === 3 ? '立体' : '側面'}"=${A}:${B}`)], { label: `${W}の比を答える`, goal: '求めた2つの数を、比にならべる', desc: `上が $${A}$、下が $${B}$`, fig: cutFig({ kind, cuts: [a, c], gap: 1, tags: [A, B], legend: L({ top: A, bot: B, all: A + B }) }) });
      return b.done({ answer: `$${A}:${B}$`, check: `長さを決めて、公式でたしかめる。全体は、${f(n)}。上は、${f(a)}。下は、ひいて $${m * B}${u}$。${m === 1 && !u ? '上と下は' : '簡単にすると'} $${A}:${B}$ で、合っている！`.replace('$1π$', '$π$'), doneGoal: `${W}の比が求められた！` });
    },
  };
}
function readConeV(v: Vals): Job {
  const kind = rOpt(v, 0, TIPS),
    ks = ['all', 'top', 'bot'] as const,
    k1 = rOpt(v, 1, ks),
    k2 = rOpt(v, 2, ks),
    r = rRatios(v, [0, 1], '高さの比', 12),
    val = rVal(v.f[2], '体積');
  if (k1 === k2) throw new UserError('わかっている体積と、求める体積が同じです。ちがう立体をえらんでください');
  const [a, c] = r.n,
    n = a + c,
    N: Record<Ck, number> = { top: a ** 3, all: n ** 3, bot: n ** 3 - a ** 3 },
    nm = CT(kind),
    bot = k1 === 'bot' || k2 === 'bot';
  const L =
    (g?: string) =>
    (s: Partial<Record<Ck, number>> = {}): (Leg | false)[] =>
      (['top', 'all', 'bot'] as const).map((k) => (s[k] !== undefined || k === k1 || k === k2) && { id: k, name: nm[k], n: s[k], pen: CP[k], ...(k === k1 ? { v: vu(val, 'cm3') } : k === k2 ? { v: g ?? '"?"' } : {}) });
  const S = bot ? N : { top: N.top, all: N.all };
  const hot = (k: Ck): number | 'all' => (k === 'top' ? 0 : k === 'bot' ? 1 : 'all');
  return {
    text: `${TIP[kind]}を高さ${Rt(r.raw)}で切る、${nm[k1]}${vt(val)}cm³→${nm[k2]}`,
    ask: { text: `${TIP[kind]}を、高さを頂点から順に $${R(r.raw)}$ に分ける点を通り、底面に平行な平面で切る。\n${nm[k1]}の体積が $${vu(val, 'cm3')}$ のとき、${nm[k2]}の体積を求めよう。` },
    start: `${nm[k2]}の体積を求める`,
    solve() {
      const b = steps();
      b.start([ctr(`"高さの比（上から）"=${R(r.raw)}`)], { label: '問題の図', desc: `わかっているのは、${nm[k1]}の体積。求めるのは、${nm[k2]}の体積`, goal: `${nm[k2]}の体積を求める`, fig: cutFig({ kind, cuts: [a, c], marks: r.raw.map(nv), legend: L()() }) });
      sliceSteps(b, kind, r, L(), bot);
      const got = unitStep(b, {
        from: { name: `${nm[k1]}の体積`, n: N[k1], v: val },
        to: { name: `${nm[k2]}の体積`, n: N[k2] },
        unit: 'cm3',
        what: '体積',
        ng: [
          k1 === 'all' && k2 === 'bot' && [qdiv(qmul(val.q, Q(a ** 3)), Q(n ** 3)), `それは、上の${TIP[kind]}の体積だよ`],
          k1 === 'top' && k2 === 'bot' && [qdiv(qmul(val.q, Q(n ** 3)), Q(a ** 3)), 'それは、もとの立体全体の体積だよ'],
          [qmul(val.q, Q(k2 === 'bot' ? c : k2 === 'top' ? a : n, k1 === 'bot' ? c : k1 === 'top' ? a : n)), '高さの比で計算しているよ。体積の比を使おう'],
        ],
        figs: (s, _o, g) => cutFig({ kind, cuts: [a, c], gap: 1, hot: hot(s === 'one' ? k1 : k2), tags: [N.top, bot ? N.bot : undefined], legend: L(s === 'got' ? vu(g, 'cm3') : undefined)(S) }),
      });
      return b.done({ answer: `$${vu(got, 'cm3')}$`, check: backCheck(val, got, low2(N[k1], N[k2])), doneGoal: '体積が求められた！' });
    },
  };
}
/* ---- 2つの平面で3つに切る ---- */
function readCone3(v: Vals): Job {
  const kind = rOpt(v, 0, TIPS),
    r = rRatios(v, [0, 1, 2], '高さの比', 9),
    [x, y, z] = r.n,
    [p, q, s] = [x, x + y, x + y + z],
    T = [p ** 3, q ** 3, s ** 3],
    S = [T[0], T[1] - T[0], T[2] - T[1]],
    nm = TIP[kind];
  const F = (o: Partial<Parameters<typeof cutFig>[0]>): Scene => cutFig({ kind, cuts: r.n, ...o });
  const L = (k: number): (Leg | false)[] => [k > 0 && { id: '1', name: `小さい${nm}`, n: T[0], pen: 'a' }, k > 0 && { id: '2', name: `中の${nm}`, n: T[1], pen: 'd' }, k > 0 && { id: '3', name: '全体', n: T[2], pen: 'd' }];
  return {
    text: `${nm}の高さを${Rt(r.raw)}に分けて3つに切った体積比`,
    ask: { text: `${nm}を、高さを頂点から順に $${R(r.raw)}$ に分ける2つの点を通り、底面に平行な平面で3つに切る。\n上から順に、3つの立体の体積の比を求めよう。` },
    start: '3つの立体の体積の比を求める',
    solve() {
      const b = steps();
      b.start([ctr(`"高さの比（上から）"=${R(r.raw)}`)], { label: '問題の図', desc: '大・中・小の3つの立体が、頂点の所で重なっていると見る', goal: '3つの立体の体積の比を求める', fig: F({ marks: r.raw.map(nv) }) });
      if (!r.easy) easyStep(b, r, { L: '"高さの比"', name: '高さの比', fig: F({}) });
      b.add([ctr(`"相似比（小：中：大）"=${p}:${q}:${s}`)], {
        label: '3つの相似比を求める',
        goal: `頂点をふくむ3つの${nm}の、相似比を求める`,
        desc: `頂点からの高さは、$${p}$、$${x}+${y}=${q}$、$${q}+${z}=${s}$`,
        why: why('なぜ、頂点からの高さで考えるの？', `相似なのは、**頂点をふくむ3つの${nm}**。真ん中と下の立体は、とがっていないので相似ではない。`, [{ play: [F({ hot: 0 }), F({ hot: 'all' })], note: '小さい立体を、頂点を動かさずに大きくすると、中・大になる' }]),
        quiz: chooseR(`小・中・大の${nm}の相似比は？`, [p, q, s], [[[x, y, z], 'それは、分けた部分の高さ。どれも、頂点から測ろう'], [[s, q, p], '順番が逆になっているよ'], [T, 'それは体積の比だよ。まずは長さから'], [[p, q, s + 1], 'たし算を、もう一度たしかめよう']]),
        fig: F({ hot: 'all' }),
      });
      b.group({
        label: '3つの体積の比を求める',
        goal: '相似比を3乗して、体積の比にする',
        desc: `体積の比は3乗の比で $${R(T)}$`,
        quiz: chooseR('小・中・大の体積の比は？', T, [[[p * p, q * q, s * s], 'それは2乗の比。体積は、3つの方向にのびるよ'], [S, 'それは、切ったあとの立体の比。まずは、重なった3つの立体から'], [[p, q, s], 'それは長さの比だよ']]),
      });
      b.step([ctr(`"小：中：大"=${p}^3:${q}^3:${s}^3`)], { label: '相似比を3乗する', desc: '体積の比は、相似比の **3乗の比**', why: whyCu(p, q), fig: F({ hot: 'all' }) });
      b.step([ctr(`"小：中：大"=${R(T)}`)], { label: '3乗を計算する', desc: `小さいほうから $${T.join('$、$')}$`, fig: F({ legend: L(1) }) });
      b.group({
        label: '3つの立体に分ける',
        goal: `大きい${nm}から、上の部分をひく`,
        desc: `真ん中は $${T[1]}-${T[0]}=${S[1]}$、下は $${T[2]}-${T[1]}=${S[2]}$`,
        quiz: chooseR('3つの立体の体積の比（上から順）は？', S, [[T, `それは、重なった${nm}の比。上の部分をひこう`], [[p ** 3, q ** 3 - p ** 3, s ** 3 - p ** 3], '下の立体は、「中」をひいた残りだよ'], [[p * p, q * q - p * p, s * s - q * q], 'それは2乗で計算したときの比だよ'], [r.n, 'それは高さの比だよ']]),
      });
      b.step([ctr(`"真ん中："${T[1]}-${T[0]}=${S[1]}`)], { label: '真ん中の立体を求める', desc: `「中」から「小」をひいた残り。$${T[1]}-${T[0]}=${S[1]}$`, why: whyRest3(kind, p, q, nm), fig: F({ gap: 1, hot: 1, tags: [S[0], S[1]], legend: L(1) }), fresh: true });
      b.step([ctr(`"下："${T[2]}-${T[1]}=${S[2]}`)], { label: '下の立体を求める', desc: `全体から「中」をひいた残り。$${T[2]}-${T[1]}=${S[2]}$`, fig: F({ gap: 1, hot: 2, tags: S, legend: L(1) }), fresh: true });
      b.add([ctr(`"体積の比（上から）"=${R(S)}`)], { label: '体積の比を答える', goal: '3つの数を、上から順にならべる', desc: `上から順に $${R(S)}$`, fig: F({ gap: 1, tags: S }), fresh: true });
      return b.done({ answer: `上から順に $${R(S)}$`, check: `3つをたすと $${S.join('+')}=${T[2]}$。全体の $${s}^3=${T[2]}$ と同じ！`, doneGoal: '3つの体積の比が求められた！' });
    },
  };
}

/* ================ 円錐の容器の水 ================ */
const WU = { cm3: { t: 'cm³', u: 'cm3' }, ml: { t: 'mL', u: 'mL' }, cup: { t: '杯', u: 'cup' }, min: { t: '分間', u: 'min' } } as const;
type Wk = keyof typeof WU;
function water(full: { n: number; d: number }, deep: { n: number; d: number }): Ratio {
  if (deep.n * full.d >= full.n * deep.d) throw new UserError('水の深さは、容器の深さより小さい数にしてください');
  return ratioOf([deep, full], '深さの比', 30);
}
function watSteps(b: Builder, o: { r: Ratio; L: (s?: { w?: number; a?: number; r?: number }) => (Leg | false)[]; needRest: boolean; fig: (x: Partial<Parameters<typeof watFig>[0]>) => Scene }): void {
  const [d, f] = o.r.n,
    { fig: F, L } = o;
  b.add([ctr('"水の形"∽"容器の形"')], {
    label: '相似な立体を見つける',
    goal: '水の形と、容器の形をくらべる',
    desc: '水の部分も、頂点を下にした円錐。容器と形が同じなので、相似',
    why: why('なぜ、水の形は容器と相似なの？', '水面は水平で、容器のふち（底面）と**平行**。円錐を底面に平行に切ると、とがったほうは、もとの円錐と**相似**になる。', [{ play: [F({ hot: 'all' }), F({ hot: 'water' })], note: '小さい円錐（水）と、大きい円錐（容器）' }]),
    quiz: [{ q: '水の部分と、容器の形の関係は？', ok: '相似な円錐', ng: [{ a: '合同な円錐', why: '大きさは同じかな？' }, { a: '形がちがう立体', why: '水面は、容器のふちと平行だよ。とがったほうの形を見よう' }] }],
    fig: F({ hot: 'water', legend: L() }),
  });
  b.add([ctr(`"相似比（水:容器）"=${o.r.easy ? '' : `${R(o.r.raw)}=`}${d}:${f}`)], {
    label: '深さの比から相似比',
    goal: '深さをくらべて、相似比を求める',
    desc: `深さの比が、そのまま相似比になる。$${d}:${f}$`,
    quiz: chooseR('水と容器の相似比は、どれ？', [d, f], [[[d, f - d], 'くらべるのは、容器全体の深さだよ'], [[f, d], '順番が逆になっているよ。水、容器の順にならべよう'], [[d ** 3, f ** 3], 'それは体積の比だよ。まずは長さから']]),
    fig: F({ hot: 'all', marks: [String(f), String(d)], legend: L() }),
  });
  powStep(b, { L: '"水":"容器いっぱい"', a: d, b: f, k: 3, what: '体積', q: '水と、容器いっぱいの体積の比は？', goal: '相似比から、体積の比を求める', figs: [F({ hot: 'water', marks: [String(f), String(d)], legend: L() }), F({ hot: 'all', marks: [String(f), String(d)], tags: [d ** 3, undefined], legend: L({ w: d ** 3, a: f ** 3 }) })], why: whyCu(d, f) });
  if (o.needRest)
    b.add([ctr(`"残り"=${f ** 3}-${d ** 3}=${f ** 3 - d ** 3}`)], {
      label: '残りの部分を求める',
      goal: 'あと、比のいくつ分入るかを求める',
      desc: `いっぱいを $${f ** 3}$ とみると、もう入っているのは $${d ** 3}$。残りは $${f ** 3 - d ** 3}$`,
      why: why(`深さが ${rat(Q(d, f))} なのに、量はなぜ ${rat(Q(d, f))} より少ないの？`.replace(/\[(\d+)\/(\d+)\]/g, '$1/$2'), '円錐の容器は、**下のほうが細い**。だから、同じ深さでも、下のほうには少ししか入らない。', [{ play: [F({ hot: 'water', tags: [d ** 3, undefined] }), F({ rest: true, hot: 'rest', tags: [d ** 3, f ** 3 - d ** 3] })], note: `水は $${d ** 3}$、残りは $${f ** 3 - d ** 3}$` }], '「深さが半分だから、量も半分」と考えるのは、よくあるまちがい。'),
      quiz: chooseVal(`いっぱいを $${f ** 3}$ とみると、残りは？`, `$${f ** 3 - d ** 3}$`, [[`$${f ** 3}$`, 'もう入っている分を、のぞこう'], [`$${(f - d) ** 3}$`, '残りの部分は、円錐の形ではないよ'], [`$${f - d}$`, 'それは深さの比。体積で考えよう'], [`$${f * f - d * d}$`, 'それは2乗の数。体積は3乗だよ']]),
      fig: F({ rest: true, hot: 'rest', marks: [String(f), String(d)], tags: [d ** 3, f ** 3 - d ** 3], legend: L({ w: d ** 3, a: f ** 3, r: f ** 3 - d ** 3 }) }),
      fresh: true,
    });
}
function readWat(v: Vals): Job {
  const full = rNum(v.f[0], '容器の深さ', LEN),
    val = rVal(v.f[1], '水の量'),
    deep = rNum(v.f[2], '水の深さ', LEN),
    wk = rOpt(v, 0, ['cm3', 'ml', 'cup', 'min'] as const) as Wk,
    k = rOpt(v, 1, ['rest', 'all'] as const),
    r = water(full, deep),
    u = WU[wk].u;
  const [d, f] = r.n,
    rest = k === 'rest',
    N = rest ? f ** 3 - d ** 3 : f ** 3;
  const amount = wk === 'cup' ? `カップ$${vu(val, u)}$の水` : wk === 'min' ? `一定の割合で $${vu(val, u)}$間、水` : `$${vu(val, u)}$ の水`;
  const L =
    (g?: string) =>
    (s: { w?: number; a?: number; r?: number } = {}): (Leg | false)[] => [
      { id: 'w', name: '水', pen: 'a', n: s.w, v: vu(val, u) },
      (!rest || s.a !== undefined) && { id: 'a', name: 'いっぱい', pen: 'k', n: s.a, ...(rest ? {} : { v: g ?? '"?"' }) },
      rest && { id: 'r', name: 'あと', pen: 'b', n: s.r, v: g ?? '"?"' },
    ];
  const F = (x: Partial<Parameters<typeof watFig>[0]>): Scene => watFig({ full: f, deep: d, marks: [`${nv(full)}'cm'`, `${nv(deep)}'cm'`], ...x });
  const goal = rest ? (wk === 'min' ? 'いっぱいになるまで、あと何分かを求める' : wk === 'cup' ? 'いっぱいにするには、あと何杯かを求める' : 'いっぱいにするのに必要な水の量を求める') : wk === 'min' ? 'いっぱいになるまでの時間を求める' : '容器いっぱいの水の量を求める';
  const ask = rest ? (wk === 'min' ? 'いっぱいになるまで、あと何分かかる？' : wk === 'cup' ? 'いっぱいにするには、あと何杯入れればよい？' : `いっぱいにするには、あと何 $${UNIT[u]}$ 入れればよい？`) : wk === 'min' ? '空の状態から入れ始めて、いっぱいになるまでに何分かかる？' : wk === 'cup' ? '容器いっぱいでは、カップ何杯分になる？' : `容器いっぱいでは、何 $${UNIT[u]}$ になる？`;
  return {
    text: `深さ${nt(full)}cmの円錐の容器に${nt(deep)}cmまで水、${rest ? 'あとどれだけ' : 'いっぱいの量'}`,
    ask: { text: `深さ $${nv(full)}'cm'$ の、円錐の形の容器がある。頂点を下にして${amount}を入れると、深さが $${nv(deep)}'cm'$ になった。\n${ask}` },
    start: goal,
    solve() {
      const b = steps();
      b.start([ctr(`"水の深さ "${nv(deep)}'cm'","  "容器の深さ "${nv(full)}'cm'`)], { label: '問題の図', desc: '量をくらべるには、深さの比から、体積の比を考える', goal, fig: F({ legend: L()() }) });
      watSteps(b, { r, L: L(), needRest: rest, fig: F });
      const S = { w: d ** 3, a: f ** 3, r: rest ? N : undefined };
      const got = unitStep(b, {
        from: { name: wk === 'min' ? 'いままでの時間' : 'いまの水の量', n: d ** 3, v: val },
        to: { name: rest ? (wk === 'min' ? 'あとの時間' : 'あとの水の量') : wk === 'min' ? 'いっぱいまでの時間' : 'いっぱいの水の量', n: N },
        unit: u,
        what: wk === 'min' ? '時間' : '量',
        label: wk === 'min' ? '時間を求める' : '水の量を求める',
        ng: [rest && [qmul(val.q, Q(f ** 3, d ** 3)), 'それは、はじめからの合計。もう入れた分をのぞこう'], [qmul(val.q, Q(rest ? f - d : f, d)), '深さの比で計算しているよ。体積の比を使おう'], [qmul(val.q, Q(rest ? f * f - d * d : f * f, d * d)), 'それは2乗の比。体積は3乗だよ']],
        figs: (s, _o, g) => F({ rest: s === 'got', hot: s === 'one' ? 'water' : rest ? 'rest' : 'all', tags: [d ** 3, rest ? N : undefined], legend: L(s === 'got' ? vu(g, u) : undefined)(S) }),
      });
      return b.done({
        answer: `${rest ? 'あと ' : ''}$${vu(got, u)}$`,
        check: rest ? `合わせると $${nv(val.q)}+${nv(got.q)}=${nv(qmul(val.q, Q(f ** 3, d ** 3)))}$ で、はじめの $${rat(Q(f ** 3, d ** 3))}$ 倍。深さが $${rat(Q(f, d))}$ 倍だから、$${pwq(f, d)}$ 倍で合っている！`.replace(/\$\$/g, '$') : backCheck(val, got, [d ** 3, f ** 3]),
        doneGoal: '答えが求められた！',
      });
    },
  };
}
const pwq = (f: number, d: number): string => (d === 1 ? `${f}^3` : `([${f}/${d}])^3`);
function readWatR(v: Vals): Job {
  const full = rNum(v.f[0], '容器の深さ', LEN),
    val = rVal(v.f[1], '容器いっぱいの量'),
    deep = rNum(v.f[2], '水の深さ', LEN),
    r = water(full, deep),
    [d, f] = r.n;
  const L =
    (g?: string) =>
    (s: { w?: number; a?: number; r?: number } = {}): (Leg | false)[] => [
      { id: 'a', name: 'いっぱい', pen: 'k', n: s.a, v: vu(val, 'cm3') },
      { id: 'w', name: '水', pen: 'a', n: s.w, v: g ?? '"?"' },
    ];
  const F = (x: Partial<Parameters<typeof watFig>[0]>): Scene => watFig({ full: f, deep: d, marks: [`${nv(full)}'cm'`, `${nv(deep)}'cm'`], ...x });
  return {
    text: `深さ${nt(full)}cmで${vt(val)}cm³の円錐の容器、${nt(deep)}cmまでの水`,
    ask: { text: `深さ $${nv(full)}'cm'$ の、円錐の形の容器がある。いっぱいに入れると $${vu(val, 'cm3')}$ 入る。\n頂点を下にして、$${nv(deep)}'cm'$ の深さまで水を入れた。水の体積は、何 $'cm'^3$？` },
    start: '入っている水の体積を求める',
    solve() {
      const b = steps();
      b.start([ctr(`"水の深さ "${nv(deep)}'cm'","  "容器の深さ "${nv(full)}'cm'`)], { label: '問題の図', desc: 'わかっているのは、いっぱいのときの体積。深さの比から考えよう', goal: '入っている水の体積を求める', fig: F({ legend: L()() }) });
      watSteps(b, { r, L: L(), needRest: false, fig: F });
      const got = unitStep(b, {
        from: { name: '容器いっぱいの体積', n: f ** 3, v: val },
        to: { name: '水の体積', n: d ** 3 },
        unit: 'cm3',
        what: '体積',
        label: '水の体積を求める',
        ng: [[qmul(val.q, Q(d, f)), '深さの比で計算しているよ。体積の比を使おう'], [qmul(val.q, Q(d * d, f * f)), 'それは2乗の比。体積は3乗だよ'], [qmul(val.q, Q(f ** 3 - d ** 3, f ** 3)), 'それは、水の入っていない部分の体積だよ']],
        figs: (s, _o, g) => F({ hot: s === 'one' ? 'all' : 'water', tags: [d ** 3, undefined], legend: L(s === 'got' ? vu(g, 'cm3') : undefined)({ w: d ** 3, a: f ** 3 }) }),
      });
      return b.done({ answer: `$${vu(got, 'cm3')}$`, check: backCheck(got, val, [d ** 3, f ** 3]), doneGoal: '水の体積が求められた！' });
    },
  };
}

/* ---- 入力の型 ---- */
const VKEY = AKEY;
const cks = (kind: string): { v: Ck; t: string }[] => [
  { v: 'all', t: 'もとの立体' },
  { v: 'top', t: kind },
  { v: 'bot', t: '下の立体' },
];
const pvBody = (v: Vals): Scene | null => pv(() => pair3({ a: two(v).n[0], b: two(v).n[1], shape: v.o[0] as Body, side: two(v).raw.map(nv) as [string, string] }));
const pvCut = (v: Vals): Scene | null => pv(() => cutFig({ kind: v.o[0] as Tip, cuts: two(v).n, marks: two(v).raw.map(nv) }));
const pvWat = (v: Vals): Scene | null => pv(() => watFig({ full: rNum(v.f[0], 'x', LEN).n / rNum(v.f[0], 'x', LEN).d, deep: water(rNum(v.f[0], 'x', LEN), rNum(v.f[2], 'y', LEN)) && rNum(v.f[2], 'y', LEN).n / rNum(v.f[2], 'y', LEN).d, marks: [`${nv(rNum(v.f[0], 'x', LEN))}'cm'`, `${nv(rNum(v.f[2], 'y', LEN))}'cm'`] }));
export const SOLID: Part[] = [
  {
    kind: {
      k: 'sol',
      name: '長さから体積比',
      group: G3,
      sub: '表面積の比と、体積の比',
      form: '相似な2つの {a} P、Q\n対応する長さ（1辺・半径など）は、\nP が {0} cm、Q が {1} cm\n表面積の比と、体積の比は？',
      f: [{ name: 'P の長さ', ...RKEY }, { name: 'Q の長さ', ...RKEY }],
      o: [bodyOpt],
      ex: [vals('sol', [1, 2], ['cube']), vals('sol', [6, 9], ['ball']), vals('sol', [10, 6], ['cyl'])],
      preview: (v) => pv(() => pair3({ a: two(v).n[0], b: two(v).n[1], shape: v.o[0] as Body, side: two(v).raw.map((x) => `${nv(x)}'cm'`) as [string, string] })),
    },
    read: readSol,
  },
  {
    kind: {
      k: 'vol',
      name: '相似比と体積',
      group: G3,
      sub: '一方の体積・表面積から、もう一方',
      form: '相似な2つの {a} P、Q\n相似比は {0} : {1}\n{b} の {c} が {2} のとき、\nもう一方は？',
      f: [{ name: 'P の比', ...RKEY }, { name: 'Q の比', ...RKEY }, { name: '体積や表面積', ...VKEY }],
      o: [bodyOpt, { name: 'わかっているほう', items: [{ v: 'p', t: 'P' }, { v: 'q', t: 'Q' }] }, { name: 'わかっている量', items: [{ v: 'vol', t: '体積（cm³）' }, { v: 'surf', t: '表面積（cm²）' }] }],
      ex: [vals('vol', [2, 3, 40], ['cyl', 'p', 'vol']), vals('vol', [2, 3, 54], ['cone', 'q', 'surf']), vals('vol', [1, 2, '36π'], ['ball', 'p', 'vol'])],
      preview: pvBody,
    },
    read: readVol,
  },
  {
    kind: {
      k: 'vrev',
      name: '体積から表面積比',
      group: G3,
      sub: '相似比にもどしてから考える',
      form: '相似な2つの {a} P、Q\n{b} は、P が {0}、Q が {1}\n相似比と、\nもう一方の量の比は？',
      f: [{ name: 'P の量', ...VKEY }, { name: 'Q の量', ...VKEY }],
      o: [bodyOpt, { name: 'わかっている量', items: [{ v: 'vol', t: '体積（cm³）' }, { v: 'surf', t: '表面積（cm²）' }] }],
      ex: [vals('vrev', [16, 54], ['cyl', 'vol']), vals('vrev', [36, 100], ['pyr', 'surf']), vals('vrev', ['36π', '288π'], ['ball', 'vol'])],
      note: '「体積の比が 8:27」のときは、8 と 27 を入れる',
      preview: pvQ(readVrev),
    },
    read: readVrev,
  },
  {
    kind: {
      k: 'vlen',
      name: '体積から高さ',
      group: G3,
      sub: '体積の比 → 相似比 → 長さ',
      form: '相似な2つの {a} P、Q\n{b} は、P が {0}、Q が {1}\nP の高さが {2} cm のとき、\nQ の高さは？',
      f: [{ name: 'P の量', ...VKEY }, { name: 'Q の量', ...VKEY }, { name: 'P の高さ', ...RKEY }],
      o: [{ name: '立体', items: TALLS.map((b) => ({ v: b, t: BODY[b] })) }, { name: 'わかっている量', items: [{ v: 'vol', t: '体積（cm³）' }, { v: 'surf', t: '表面積（cm²）' }] }],
      ex: [vals('vlen', [40, 135, 6], ['cyl', 'vol']), vals('vlen', [128, 50, 12], ['cone', 'surf']), vals('vlen', ['81π', '24π', 9], ['cone', 'vol'])],
      note: '底面の半径や母線の長さも、同じように求められる（高さのかわりに入れる）',
      preview: pvQ(readVLen),
    },
    read: readVLen,
  },
  {
    kind: {
      k: 'simq',
      name: '相似かどうか',
      group: G3,
      sub: '円柱・円錐の半径と高さから',
      form: '2つの {a} P、Q\nP：半径 {0} cm、高さ {1} cm\nQ：半径 {2} cm、高さ {3} cm\nP と Q は相似？',
      f: [{ name: 'P の半径', ...RKEY }, { name: 'P の高さ', ...RKEY }, { name: 'Q の半径', ...RKEY }, { name: 'Q の高さ', ...RKEY }],
      o: [{ name: '立体', items: [{ v: 'cyl', t: '円柱' }, { v: 'cone', t: '円錐' }] }],
      ex: [vals('simq', [4, 6, 6, 9], ['cyl']), vals('simq', [3, 5, 6, 8], ['cone']), vals('simq', [2, 6, 3, 9], ['cone'])],
      preview: pvQ(readSimq),
    },
    read: readSimq,
  },
  {
    kind: {
      k: 'cone',
      name: '切った立体の比',
      group: G3,
      sub: '上と下の、体積の比・側面積の比',
      form: '{a} の高さを、頂点から順に\n{0} : {1} に分ける点を通り、\n底面に平行な平面で切る\n上と下の {b} の比は？',
      f: [{ name: '上の高さ', ...RKEY }, { name: '下の高さ', ...RKEY }],
      o: [tipOpt, { name: 'くらべる量', items: [{ v: 'vol', t: '体積' }, { v: 'side', t: '側面積' }] }],
      ex: [vals('cone', [1, 1], ['cone', 'vol']), vals('cone', [2, 1], ['tri', 'vol']), vals('cone', [1, 1], ['cone', 'side']), vals('cone', [4, 6], ['quad', 'vol'])],
      note: '「まん中で切る」ときは、1 と 1 を入れる',
      preview: pvCut,
    },
    read: readCone,
  },
  {
    kind: {
      k: 'conev',
      name: '切った立体の体積',
      group: G3,
      sub: '1つの体積から、ほかの体積',
      form: '{a} の高さを、頂点から順に\n{0} : {1} に分ける点を通り、\n底面に平行な平面で切る\n{b} の体積が {2} cm³ のとき、\n{c} の体積は？',
      f: [{ name: '上の高さ', ...RKEY }, { name: '下の高さ', ...RKEY }, { name: '体積', ...VKEY }],
      o: [tipOpt, { name: 'わかっている立体', items: cks('上の立体') }, { name: '求める立体', items: [...cks('上の立体')].reverse() }],
      ex: [vals('conev', [1, 1, '96π'], ['cone', 'all', 'bot']), vals('conev', [2, 1, 16], ['quad', 'top', 'bot']), vals('conev', [1, 2, 52], ['tri', 'bot', 'all'])],
      preview: pvCut,
    },
    read: readConeV,
  },
  {
    kind: {
      k: 'cone3',
      name: '立体を3つに切る',
      group: G3,
      sub: '高さを3等分して切るとき など',
      form: '{a} の高さを、頂点から順に\n{0} : {1} : {2} に分けて、\n底面に平行な2つの平面で切る\n3つの立体の体積の比は？',
      f: [{ name: '上の高さ', ...RKEY }, { name: '真ん中の高さ', ...RKEY }, { name: '下の高さ', ...RKEY }],
      o: [tipOpt],
      ex: [vals('cone3', [1, 1, 1], ['cone']), vals('cone3', [2, 1, 1], ['quad']), vals('cone3', [1, 2, 1], ['tri'])],
      preview: (v) => pv(() => cutFig({ kind: v.o[0] as Tip, cuts: rRatios(v, [0, 1, 2], '比', 9).n, marks: rRatios(v, [0, 1, 2], '比', 9).raw.map(nv) })),
    },
    read: readCone3,
  },
  {
    kind: {
      k: 'wat',
      name: '円錐の容器と水',
      group: G3,
      sub: 'いっぱいまで、あとどれだけ',
      form: '深さ {0} cm の円錐の容器に\n水を {1} {a} 入れると、\n深さが {2} cm になった\n{b} は？',
      f: [{ name: '容器の深さ', ...RKEY }, { name: '入れた量', ...VKEY }, { name: '水の深さ', ...RKEY }],
      o: [{ name: '単位', items: (['cm3', 'ml', 'cup', 'min'] as const).map((x) => ({ v: x, t: WU[x].t })) }, { name: '求めるもの', items: [{ v: 'rest', t: 'いっぱいまで、あと' }, { v: 'all', t: 'いっぱいの量' }] }],
      ex: [vals('wat', [12, 20, 6], ['cm3', 'rest']), vals('wat', [15, 8, 10], ['cup', 'rest']), vals('wat', [18, 3, 6], ['min', 'rest']), vals('wat', [20, 270, 15], ['ml', 'all'])],
      preview: pvWat,
    },
    read: readWat,
  },
  {
    kind: {
      k: 'watr',
      name: '入っている水の量',
      group: G3,
      sub: '容器いっぱいの量と深さから',
      form: '深さ {0} cm の円錐の容器は、\nいっぱいで {1} cm³ 入る\n{2} cm の深さまで入れた\n水の体積は？',
      f: [{ name: '容器の深さ', ...RKEY }, { name: 'いっぱいの量', ...VKEY }, { name: '水の深さ', ...RKEY }],
      ex: [vals('watr', [12, 480, 6]), vals('watr', [15, 270, 10]), vals('watr', [9, '108π', 3])],
      preview: pvWat,
    },
    read: readWatR,
  },
];
