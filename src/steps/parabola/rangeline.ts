/* 一次関数と、y の変域が等しくなる問題（rlin）。入試の大問1・2によく出る。
 *   a     … 一次関数が分かっていて、y＝ax² の a を求める
 *   p・m  … y＝ax² が分かっていて、一次関数（傾きが正・負）の式を求める
 * 山場は「**一次関数は、両はしがそのまま y のはし。放物線は、0 をふくむと原点で折り返す**」のちがい。 */
import { Q, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Plane } from '../../figure/graph.ts';
import { fitPlane } from '../../figure/planefit.ts';
import { dotp, seg, type El, type P2, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rNum, rOpt, rPoly, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { coefOf } from '../../math/poly.ts';
import { alt, altSq, checkSize, ctr, decOf, eq, findA, num, okNum, ptMx, rSq, sq, sqMx, sqPen, subLine, writeEq, yAt, type Mod, type Sq } from './core.ts';
import { NUM } from './form.ts';
import { dom, yRange } from './range.ts';

const E2 = [true, true] as const;
interface RlP {
  k: 'rlin';
  /** 求めるもの：a か、一次関数（傾きが正 p・負 m） */
  ask: 'a' | 'p' | 'm';
  x: [Rat, Rat];
  q: Sq;
  m: Rat;
  n: Rat;
  /** 共通の y の変域 */
  y: [Rat, Rat];
}
const linMx = (m: Rat, n: Rat, dec: boolean): string => coefMx(m, 'x', true, dec) + (n.n ? sMx(n, dec) : '');
const mAt = (m: Rat, n: Rat, x: Rat): Rat => qsub(qmul(m, x), qneg(n));

function solve(p: RlP): ReturnType<Mod<RlP>['solve']> {
  const { q, x, y, m, n } = p,
    dec = q.dec,
    N = num(dec),
    b = steps(),
    wantA = p.ask === 'a',
    zero = x[0].n <= 0 && x[1].n >= 0,
    L = linMx(m, n, dec);
  const [e0, e1] = x.map((v) => mAt(m, n, v)) as [Rat, Rat];
  const far = Math.abs(qnum(x[0])) > Math.abs(qnum(x[1])) ? x[0] : x[1],
    yf = yAt(q, far);
  const P = (a: Rat, c: Rat): P2 => [qnum(a), qnum(c)];
  const g: Plane = fitPlane([P(x[0], e0), P(x[1], e1), P(far, yf), P(qneg(far), Q(0)), [0, 0]], { h: 250, least: 9, leastY: 7 });
  const xb = seg('xb', P(x[0], Q(0)), P(x[1], Q(0)), { pen: 'b', w: 6 }),
    yb = seg('yb', P(Q(0), y[0]), P(Q(0), y[1]), { pen: 'c', w: 6 });
  const para = (o: number = 1): El => g.parab('f', qnum(q.a), { pen: 'a', o }),
    paraOn = g.parab('t', qnum(q.a), { pen: 'a', from: qnum(x[0]), to: qnum(x[1]), w: 4 }),
    line = (o: number = 1): El[] => g.line('l', qnum(m), qnum(n), { pen: 'd', o }),
    lineOn = seg('ln', P(x[0], e0), P(x[1], e1), { pen: 'd', w: 4 });
  const drop = (id: string, a: Rat, c: Rat, pen: 'a' | 'd'): El[] => [
    ...(a.n && c.n ? [seg(`${id}v`, P(a, Q(0)), P(a, c), { pen: 'b', dash: true, w: 1.6 }), seg(`${id}h`, P(a, c), P(Q(0), c), { pen: 'c', dash: true, w: 1.6 })] : []),
    dotp(id, P(a, c), { pen, r: 6, hot: true }),
  ];
  const S = (els: readonly El[], a: string): Scene => g.scene(els, a);
  const xd = dom(N(x[0]), N(x[1]), E2, 'x', 'b'),
    yd = dom(N(y[0]), N(y[1]), E2, 'y', 'c');
  const known = wantA ? [...line()] : [para()];

  b.start([eq('y', wantA ? L : sqPen(q)), ctr(xd)], {
    label: '分かっている式と変域',
    goal: wantA ? '式の分かっている一次関数から、$y$ の変域を出す' : `$y=${sqMx(q)}$ のほうから、$y$ の変域を出す`,
    desc: `$y$ の変域が**同じ**になる。まず、式の分かっているほうで $y$ の変域を求める`,
    fig: S([...known, xb], '分かっている関数のグラフと、x 軸の帯'),
  });
  const sameWhy: Why = why('なぜ、一次関数は両はしだけでいいの？', '直線は、とちゅうで**折り返さない**。だから、$y$ のいちばん小さい所と大きい所は、かならず両はしになる。', [
    { fig: S([...line(0.4), lineOn, xb, ...(wantA ? [yb] : [])], '直線の、x の変域に入る部分'), note: '太い所を左から右へなぞると、ずっと上がるか、ずっと下がるかのどちらか' },
  ], '放物線はちがう。$x$ の変域に $0$ があると、原点で折り返す。');

  if (wantA) {
    b.group({
      label: '一次関数の y の変域',
      goal: '一次関数の、両はしの $y$ を計算する',
      desc: `直線は折り返さないので、両はしの $${N(e0)}$ と $${N(e1)}$ が、そのまま $y$ の変域のはし`,
      quiz: chooseVal(`$y=${L}$ で、$x=${N(x[0])}$ のとき $y$ は？`, `$${N(e0)}$`, [
        n.n !== 0 && [`$${N(qmul(m, x[0]))}$`, 'うしろの数も、たしたかな'],
        x[0].n < 0 && [`$${N(mAt(m, n, qneg(x[0])))}$`, '$x$ に入れる数の符号を、たしかめよう'],
        [`$${N(e1)}$`, `それは $x=${N(x[1])}$ のときの $y$ だよ`],
        [`$${N(qneg(e0))}$`, '符号を、もう一度たしかめよう'],
      ]),
    });
    const row = (v: Rat, r: Rat): string => `${qeq(m, Q(1)) ? '' : qeq(m, Q(-1)) ? '-' : `${N(m)}×`}${qeq(m, Q(1)) ? `#b{${N(v)}}` : `#b{${pMx(v, dec)}}`}${n.n ? sMx(n, dec) : ''}=#c{${N(r)}}`;
    b.step(eq('y', row(x[0], e0)), { label: '左のはしの y', desc: `$x=${N(x[0])}$ を、一次関数の式に入れる`, fig: S([...line(0.4), lineOn, xb, ...drop('d0', x[0], e0, 'd')], '左のはしの点'), fresh: true });
    b.step(eq('y', row(x[1], e1)), { label: '右のはしの y', desc: `$x=${N(x[1])}$ を、一次関数の式に入れる`, fig: S([...line(0.4), lineOn, xb, ...drop('d0', x[0], e0, 'd'), ...drop('d1', x[1], e1, 'd')], '右のはしの点'), fresh: true });
    b.step(ctr(yd), { label: 'y の変域を書く', desc: `これが、$y=ax^2$ の $y$ の変域にもなる`, fig: S([...line(0.4), lineOn, xb, yb], 'y 軸にうつした帯'), fresh: true, why: sameWhy });
    const up = y[1].n > 0;
    b.add([say(up ? '$y$ は $0$ 以上 → $a$ は**正**の数' : '$y$ は $0$ 以下 → $a$ は**負**の数'), ctr(`x=#b{${N(far)}}" のとき  "y=#c{${N(yf)}}`)], {
      label: '対応するはしを見つける',
      goal: `$y=ax^2$ で $y=${N(yf)}$ になるのは、どちらのはしかを考える`,
      desc: `放物線は、$x$ が $0$ から**遠いはし**ほど、$y$ も $0$ からはなれる。遠いのは $x=${N(far)}$`,
      fig: S([xb, yb, para(0.3), ...drop('p', far, yf, 'a')], `x が ${alt(N(far))}、y が ${alt(N(yf))} の点`),
      fresh: true,
      why: why('一次関数のはしと、同じはしではないの？', '同じとはかぎらない。放物線では「$0$ から遠いほう」、一次関数では「右上がりか右下がりか」で決まる。', [
        { fig: S([...line(0.4), lineOn, para(0.4), paraOn, xb, yb], '直線と放物線の、x の変域に入る部分'), note: `どちらも、$y$ は $${N(y[0])}$ から $${N(y[1])}$ まで動く` },
      ]),
      quiz: choose(`$y=ax^2$ で、$y=${N(yf)}$ になるのは $x$ がいくつのとき？`, qeq(far, qneg(x[0])) ? '左右どちらのはしでも' : `$x=${N(far)}$`, [
        qeq(far, qneg(x[0])) ? ['左のはしだけ', '左右は、同じ形だよ'] : [`$x=${N(qeq(far, x[0]) ? x[1] : x[0])}$`, '$0$ から遠いのは、どちらのはしかな'],
        zero && x[0].n !== 0 && x[1].n !== 0 && ['$x=0$', '$x=0$ のとき、$y$ はいつも $0$ だよ'],
      ]),
    });
    findA(b, { q, x: far, y: yf, end: S([para(), xb, yb, dotp('p', P(far, yf), { pen: 'a', r: 6 })], `${altSq(q)} のグラフ`) });
    writeEq(b, q, S([...line(0.35), lineOn, para(0.35), paraOn, xb, yb], '2つのグラフの y の変域が、同じになった図'));
    return b.done({
      answer: `$a=${N(q.a)}$`,
      check: `$y=${sqMx(q)}$ で、${zero ? '$x$ の変域に $0$ があるので、一方のはしは $y=0$。もう一方は ' : ''}$x=${N(far)}$ のとき $y=${N(yf)}$。$y$ の変域 $${dom(N(y[0]), N(y[1]), E2, 'y')}$ と合っている。`,
      doneGoal: '同じ変域から、$a$ が決まった！',
    });
  }

  /* 放物線が分かっていて、一次関数を求める */
  const up = q.a.n > 0,
    rise = m.n > 0;
  b.add([eq('"遠いはし  "y', subLine(q, far)), ctr(yd)], {
    label: '放物線の y の変域',
    goal: `$y=${sqMx(q)}$ の $y$ の変域を求める`,
    desc: zero ? `$x$ の変域に $0$ があるので、一方のはしは $y=0$。もう一方は、$0$ から遠い $x=${N(far)}$ のとき` : `$x$ の変域に $0$ はないので、両はしの $y$ をくらべる。$x=${N(far)}$ のとき $y=${N(yf)}$、もう一方は $y=${N(up ? y[0] : y[1])}$`,
    fig: S([para(0.4), paraOn, xb, yb, ...drop('p', far, yf, 'a')], '放物線の使う所と、y 軸の帯'),
    fresh: true,
    why: why('なぜ、遠いはしを見るの？', '放物線は、$x$ が $0$ から遠いほど、$y$ も $0$ からはなれる。$x$ の変域に $0$ があれば、原点の $y=0$ も通る。', [{ fig: S([para(0.4), paraOn, xb, yb], '放物線の使う所'), note: `$y$ は $${N(y[0])}$ から $${N(y[1])}$ まで` }], '両はしの $y$ だけを見て決めないように。'),
    quiz: choose('$y$ の変域は、どれ？', `$${dom(N(y[0]), N(y[1]), E2, 'y')}$`, [
      zero && x[0].n !== 0 && x[1].n !== 0 && !qeq(yAt(q, x[0]), yAt(q, x[1])) && [`$${qnum(yAt(q, x[0])) < qnum(yAt(q, x[1])) ? dom(N(yAt(q, x[0])), N(yAt(q, x[1])), E2, 'y') : dom(N(yAt(q, x[1])), N(yAt(q, x[0])), E2, 'y')}$`, '$x=0$ のときの $y$ も、忘れずに見よう'],
      [`$${dom(N(x[0]), N(x[1]), E2, 'y')}$`, 'それは $x$ の変域だよ。$y$ の値で書こう'],
      [`$${dom(N(qneg(y[1])), N(qneg(y[0])), E2, 'y')}$`, `$y=${sqMx(q)}$ のグラフは、${up ? '上' : '下'}に開くよ`],
    ]),
  });
  const show = [dotp('d0', P(x[0], e0), { pen: 'd', r: 6, hot: true }), dotp('d1', P(x[1], e1), { pen: 'd', r: 6, hot: true })];
  b.add([ctr(ptMx(x[0], e0, dec)), ctr(ptMx(x[1], e1, dec))], {
    label: '直線が通る2点を決める',
    goal: `傾きが${rise ? '正' : '負'}のとき、どの2点を通るかを考える`,
    desc: `直線は右${rise ? '上がり' : '下がり'}。左のはし $x=${N(x[0])}$ で $y$ は${rise ? 'いちばん小さく' : 'いちばん大きく'}、右のはしで${rise ? 'いちばん大きく' : 'いちばん小さく'}なる`,
    fig: S([para(0.3), xb, yb, ...show], '直線が通る2つの点'),
    fresh: true,
    why: why('なぜ、この2点だと分かるの？', '直線は、とちゅうで折り返さない。だから、$x$ の両はしが、$y$ の変域の両はしになる。', [{ fig: S([lineOn, xb, yb, ...show], '2点を結ぶ線分'), note: rise ? '傾きが正だから、左が下、右が上' : '傾きが負だから、左が上、右が下' }], '傾きの符号で、組み合わせが変わる。'),
    quiz: choose(`傾きが${rise ? '正' : '負'}の直線が通るのは、どの2点？`, `$${ptMx(x[0], e0, dec)}$ と $${ptMx(x[1], e1, dec)}$`, [
      [`$${ptMx(x[0], e1, dec)}$ と $${ptMx(x[1], e0, dec)}$`, `それだと、右${rise ? '下がり' : '上がり'}の直線になるよ`],
      !(x[0].n === 0 && e0.n === 0) && !(x[1].n === 0 && e1.n === 0) && [`$(0," "0)$ と $${ptMx(far, yf, dec)}$`, 'それは放物線が通る点。直線では、$x$ の両はしを見よう'],
    ]),
  });
  const dx = qsub(x[1], x[0]),
    dy = qsub(e1, e0),
    full = S([...line(), para(0.3), xb, yb, ...show], '求めた直線');
  b.add(eq('"傾き"', `[${N(e1)}-${pMx(e0, dec)}/${N(x[1])}-${pMx(x[0], dec)}]=[${N(dy)}/${N(dx)}]${qeq(dx, Q(1)) || (dy.d === 1 && dx.d === 1 && m.d === dx.n) ? (qeq(dx, Q(1)) ? `=${N(m)}` : '') : `=${N(m)}`}`), {
    label: '傾きを求める',
    goal: '2点を通る直線の、傾きを求める',
    desc: '（$y$ の増加量）÷（$x$ の増加量）',
    fig: S([lineOn, xb, yb, ...show], '2点を結ぶ線分'),
    fresh: true,
    quiz: chooseVal('傾きは、どれ？', `$${N(m)}$`, [[`$${N(qdiv(dx, dy))}$`, '$x$ の増加量で、わろう'], [`$${N(qneg(m))}$`, '右へ進むと、上がるかな、下がるかな'], [`$${N(dy)}$`, 'それは $y$ の増加量。$x$ の増加量でわろう']]),
  });
  const use = x[0].n === 0 ? 0 : x[1].n === 0 ? 1 : Math.abs(qnum(x[0])) < Math.abs(qnum(x[1])) ? 0 : 1;
  const ux = x[use],
    uy = use ? e1 : e0,
    mu = qmul(m, ux);
  b.group({ label: '切片を求める', goal: '通る点の座標を入れて、$b$ を求める', desc: `$b=${N(n)}$ になる`, quiz: chooseVal('直線の式は、どれ？', `$y=${linMx(m, n, dec)}$`, [n.n !== 0 && [`$y=${linMx(m, qneg(n), dec)}$`, `$x=${N(ux)}$ を入れて、$y=${N(uy)}$ になるか確かめよう`], n.n !== 0 && [`$y=${linMx(m, Q(0), dec)}$`, `$x=${N(ux)}$ を入れて、$y=${N(uy)}$ になるか確かめよう`], [`$y=${linMx(qneg(m), n, dec)}$`, '傾きの符号を、たしかめよう']]) });
  b.step(eq(`#c{${N(uy)}}`, `${qeq(m, Q(1)) ? N(ux) : `${qeq(m, Q(-1)) ? '-' : `${N(m)}×`}${pMx(ux, dec)}`}+b`), { label: '通る点を入れる', desc: `$y=${coefMx(m, 'x', true, dec)}+b$ に、$x=${N(ux)}$、$y=${N(uy)}$ を入れる`, fig: S([lineOn, xb, yb, ...show], '通る点を使う'), fresh: true });
  b.step(eq('b', N(n)), { label: 'b を求める', desc: mu.n ? `$x$ の項は $${N(mu)}$。移項して、$${N(uy)}${sMx(qneg(mu), dec)}=${N(n)}$` : '$x$ の項は $0$ なので、$b$ だけが残る', fresh: true });
  b.step(eq('y', linMx(m, n, dec)), { label: '式を書く', desc: `傾き $${N(m)}$、切片 $${N(n)}$`, fig: full, fresh: true });
  return b.done({
    answer: `$y=${linMx(m, n, dec)}$`,
    check: `$y=${linMx(m, n, dec)}$ に $x=${N(x[0])}$ を入れると $${N(e0)}$、$x=${N(x[1])}$ を入れると $${N(e1)}$。$y$ の変域は $${dom(N(y[0]), N(y[1]), E2, 'y')}$ で、放物線と同じ。`,
    doneGoal: '同じ変域になる直線が分かった！',
  });
}

const rangeText = (N: (r: Rat) => string, a: Rat, b: Rat): string => `${alt(N(a))} 以上 ${alt(N(b))} 以下`;
export const rlinMod: Mod<RlP> = {
  kind: {
    k: 'rlin',
    name: 'yの変域が等しい',
    group: '変域',
    sub: '一次関数と y＝ax² の変域が同じ',
    form: '$y=$ {0} と {a} で、\n$x$ の変域が {1} ≦ $x$ ≦ {2} のとき、\n$y$ の変域が等しい',
    f: [{ name: '分かっている式', keys: ['x', 'sq', 'frac'], ops: '+-.', size: 'l' }, { name: 'x の変域の左の数', ...NUM }, { name: 'x の変域の右の数', ...NUM }],
    o: [{ name: '求める式', items: [{ v: 'a', t: 'y＝ax²' }, { v: 'p', t: '傾きが正の一次関数' }, { v: 'm', t: '傾きが負の一次関数' }] }],
    ex: [vals('rlin', ['2x+4', -2, 1], ['a']), vals('rlin', ['3x^2', -1, 2], ['p']), vals('rlin', ['-x-2', -2, 4], ['a']), vals('rlin', ['[1/2]x^2', -2, 4], ['m'])],
    note: '$y=ax^2$ を求めるときは一次関数の式を、一次関数を求めるときは $2x^2$ のような式を入れる',
  },
  read: (v: Vals): RlP => {
    const ask = rOpt(v, 0, ['a', 'p', 'm'] as const);
    const x0 = rNum(v.f[1], 'x の変域の左の数', { max: 100 }),
      x1 = rNum(v.f[2], 'x の変域の右の数', { max: 100 }),
      x: [Rat, Rat] = [x0, x1];
    if (qnum(x0) >= qnum(x1)) throw new UserError('x の変域は、左に小さい数、右に大きい数を入れてください');
    if (x.some((t) => t.d > 12 && 100 % t.d !== 0)) throw new UserError('分母が大きすぎます。もう少し、きりのよい数にしてください');
    const N = (r: Rat): string => nMx(r, true);
    if (ask === 'a') {
      const l = rPoly(v.f[0], '分かっている式', { vars: 'x', maxDeg: 2 });
      if (coefOf(l, 'x', 2).n) throw new UserError('y＝ax² の a を求めるときは、2x＋4 のような一次関数の式を入れてください');
      const m = coefOf(l, 'x', 1),
        n = coefOf(l, 'x', 0);
      if (!m.n) throw new UserError('一次関数の式に x がありません。2x＋4 のような式を入れてください');
      checkSize('x の前の数', m, 200, 12);
      checkSize('うしろの数', n, 200, 12);
      const es = x.map((t) => mAt(m, n, t)),
        [lo, hi] = m.n > 0 ? es : [es[1], es[0]];
      if (lo.n < 0 && hi.n > 0) throw new UserError(`この一次関数の y の変域は ${rangeText(N, lo, hi)} で、正の数と負の数の両方が入ります。y＝ax² の y の変域とは等しくなりません。式か x の変域を見なおしてください`);
      const up = hi.n > 0,
        far = Math.abs(qnum(x0)) > Math.abs(qnum(x1)) ? x0 : x1,
        a = qdiv(up ? hi : lo, qmul(far, far)),
        Y = yRange(sq(a), x, E2);
      if (!qeq(Y.lo, lo) || !qeq(Y.hi, hi)) throw new UserError(`この一次関数の y の変域は ${rangeText(N, lo, hi)} です。${x0.n <= 0 && x1.n >= 0 ? 'x の変域に 0 があるとき、y＝ax² の y の変域は、一方のはしが 0 になります' : 'これと同じ変域になる y＝ax² はありません'}。式か x の変域を見なおしてください`);
      checkSize('a', a, 200, 400);
      const q = sq(a);
      q.dec = decOf(v, a, m, n, ...x, lo, hi);
      return { k: 'rlin', ask, x, q, m, n, y: [lo, hi] };
    }
    const l = rPoly(v.f[0], '分かっている式', { vars: 'x', maxDeg: 2 });
    if (!coefOf(l, 'x', 2).n) throw new UserError('一次関数を求めるときは、2x² のような y＝ax² の式を入れてください');
    const q = rSq(v.f[0]),
      Y = yRange(q, x, E2);
    if (qeq(Y.lo, Y.hi)) throw new UserError('y の変域のはしが同じ数になります。x の変域を見なおしてください');
    okNum(Y.lo, Y.hi);
    const s = ask === 'p' ? 1 : -1,
      [e0, e1] = s > 0 ? [Y.lo, Y.hi] : [Y.hi, Y.lo],
      m = qdiv(qsub(e1, e0), qsub(x1, x0)),
      n = qsub(e0, qmul(m, x0));
    checkSize('直線の傾き', m, 1000, 60);
    checkSize('直線の切片', n, 10000, 60);
    q.dec = decOf(v, q.a, m, n, ...x, Y.lo, Y.hi);
    return { k: 'rlin', ask, x, q, m, n, y: [Y.lo, Y.hi] };
  },
  text: (p) => {
    const N = num(p.q.dec),
      r = `${alt(N(p.x[0]))}≦x≦${alt(N(p.x[1]))}`;
    return p.ask === 'a' ? `y＝ax² と y＝${alt(linMx(p.m, p.n, p.q.dec))}（${r}）の y の変域が等しい` : `${altSq(p.q)}（${r}）と y の変域が等しい直線`;
  },
  ask: (p) => {
    const N = num(p.q.dec),
      r = `$x$ の変域が $${dom(N(p.x[0]), N(p.x[1]), E2, 'x')}$ のとき、$y$ の変域が等しくなる`;
    return p.ask === 'a'
      ? { text: `2つの関数 $y=ax^2$ と $y=${linMx(p.m, p.n, p.q.dec)}$ は、${r}。$a$ の値を求めよう。` }
      : { text: `関数 $y=${sqMx(p.q)}$ と、ある一次関数は、${r}。一次関数の**傾きが${p.ask === 'p' ? '正' : '負'}の数**のとき、その式を求めよう。` };
  },
  start: (p) => (p.ask === 'a' ? '$y$ の変域が等しくなる $a$ を求める' : '$y$ の変域が等しくなる直線の式を求める'),
  solve,
};
