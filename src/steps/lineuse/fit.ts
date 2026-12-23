/* 一次関数とみなす。
 *   grow … はじめの値と、1あたりの変わり方が分かっている（いちばんはじめの型）
 *   two  … 2組の値から、直線とみなして予想する
 *   tab  … 実験の表（少しずれている点）から、直線とみなして予想する */
import { UserError } from '../../core/step.ts';
import { table } from '../../figure/chart.ts';
import { stairsOn } from '../../figure/funcfig.ts';
import type { El, Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rList, rNum, rOpt, vals } from '../../kit/vals.ts';
import { fixed, pMx, qnum } from '../../math/num.ts';
import { Duo, N, Q, S, T, le, lin, lt, mk, qadd, qdiv, qeq, qmul, qneg, qsub, readout, tick, yAt, type Look, type Mark, type Mod, type Pc, type Rat } from './core.ts';
import { checkFrom, useAt, useWhen, whySlope, withU, type Ctx } from './moves.ts';
import { PIC_H, PLACES, nu, picOf, placeOf, type Place } from './places.ts';

const placeOpt = { name: '場面', items: PLACES.map((p) => ({ v: p.v, t: p.t })) };
const pids = PLACES.map((p) => p.v);
const askOpt = { name: '求めるもの', items: [{ v: 'y', t: 'そのときの値' }, { v: 'x', t: 'いつ・どこでなるか' }] };
const m$ = (q: Rat): string => `$${N(q)}$`;
const inPlace = (p: Place, q: Rat, what: string): void => {
  if (!p.neg && q.n < 0) throw new UserError(`${what}は、0 以上の数にしてください`);
};
const axisName = (n: string, u: string): string => `${n}"（${u}）"`;

/** 直線の場面を、絵とグラフにする */
function setup(pl: Place, a: Rat, b: Rat, xs: Rat[], ys: Rat[], o: { pic?: () => El[]; H?: number } = {}): { D: Duo; pcs: Pc[]; look: Ctx['look']; X: number } {
  const far = Math.max(...xs.map(qnum));
  let end = far >= 5 ? Q(Math.ceil(far * 1.08)) : Q(Math.ceil(far * 11), 10);
  /* へって 0 になる場面では、線を 0 で止める */
  const root = a.n < 0 && !pl.neg ? qdiv(qneg(b), a) : null;
  if (root && lt(root, end) && xs.every((x) => le(x, root))) end = root;
  /* 気温も、問題が 0℃ 以上だけなら、0℃ までにする（グラフが見やすい） */
  if (pl.neg && a.n < 0 && b.n > 0 && ys.every((y) => y.n >= 0)) {
    const z = qdiv(qneg(b), a),
      f = xs.reduce((m, x) => (lt(m, x) ? x : m));
    if (lt(z, end)) end = lt(z, f) ? f : z;
  }
  const pcs: Pc[] = [{ a, b, x0: Q(0), x1: end }];
  const all = [...ys, b, yAt(pcs[0], end)].map(qnum);
  const D = new Duo({ H: o.H ?? PIC_H, X: qnum(end), Y: Math.max(...all), Y0: Math.min(0, ...all), xName: axisName(pl.xn, pl.ux), yName: axisName(pl.yn, pl.uy), curves: [{ id: 'f', pen: 'a', pcs }], wide: [...ys, b].map(N) });
  const hi = Math.max(...all),
    lo = Math.min(0, ...all);
  const look = (t: number, l: Partial<Look> = {}): Look => ({
    t,
    alt: `「${pl.t}」の絵と、${pl.xn}と${pl.yn}のグラフ`,
    ...l,
    pic: [...(o.pic ? o.pic() : picOf(pl, t, qnum(a) * t + qnum(b), { X: qnum(end), lo, hi })), ...(l.pic ?? [])],
  });
  return { D, pcs, look, X: qnum(end) };
}
const read = (pl: Place, x: Rat | string, y: Rat | null): El[] =>
  readout(typeof x === 'string' ? x : nu(x, pl.ux), y === null ? null : nu(y, pl.uy), { nameX: pl.xn, nameY: pl.yn, x: 184, w: 56, y: 26 });

/** 答えの文と、現実に合わないときの手 */
function finish(c: Ctx, pl: Place, x: Rat, y: Rat, askX: boolean, o: { about?: boolean; check?: string } = {}): KitSolution {
  const bad = pl.bad(x, y);
  const ab = (q: Rat): string => (o.about && 10 % q.d !== 0 ? fixed(q, 1) : N(q));
  if (bad) {
    c.b.add([say(`式の値は、${withU(askX ? x : y, askX ? pl.ux : pl.uy)}`)], {
      label: '現実に合うか確かめる',
      goal: '直線とみなしてよい範囲かどうかを見る',
      desc: `${bad}。この式が使えるのは、そこまで`,
      quiz: choose('この値を、そのまま答えにしていい？', 'いけない。式が使える範囲をこえている', [
        ['よい。計算が合っているから', `${pl.yn}が、ほんとうにその値になるか考えよう`],
        ['よい。グラフの線をのばせば読めるから', '線をのばせても、現実がそのとおりとはかぎらないよ'],
      ]),
      why: why('いつでも、直線とみなしていいの？', '直線とみなせるのは、同じ変わり方がつづく間だけ。', [{ text: `${bad}。だから、計算で出た値になることはない。` }], '予想を出したら、ありえる値かどうかを、かならず見直そう。'),
    });
    return c.b.done({ answer: `${bad}ので、**ならない**`, check: `式 $y=${lin(c.pcs[0].a, c.pcs[0].b)}$ の値は ${withU(y, pl.uy)} だけれど、現実にはありえない。`, doneGoal: '式が使える範囲も考えられた！' });
  }
  return c.b.done({
    answer: askX ? `**${pl.when(`${o.about ? 'およそ ' : ''}$${ab(x)}$`)}**（$x=${N(x)}$）` : `${o.about ? 'およそ ' : ''}**$${ab(y)}$ ${pl.uy}**（$y=${N(y)}$）`,
    check: o.check ?? checkFrom(c, x),
    doneGoal: '一次関数で予想できた！',
  });
}

/* ---- grow ---- */

export interface Grow {
  pl: Place;
  b0: Rat;
  r: Rat;
  k: Rat;
  askX: boolean;
}
export const growMod: Mod<Grow> = {
  kind: {
    k: 'grow',
    name: '1つずつ変わる',
    group: '一次関数とみなす',
    sub: 'はじめの値と、変わり方が分かる',
    form: '場面：{a}\nはじめの値が {0}、1 ごとに {1} ずつ変わる。\n{b}\n求めるときの値：{2}',
    f: [
      { name: 'はじめの値', ops: '.', size: 's' },
      { name: '1 ごとに変わる量', ops: '.', size: 's' },
      { name: '時間や値', ops: '-.', size: 's' },
    ],
    o: [placeOpt, askOpt],
    ex: [vals('grow', [20, 5, 8], ['heat', 'y']), vals('grow', [10, 3, 40], ['pool', 'x']), vals('grow', [18, '0.5', 6], ['candle', 'x']), vals('grow', [10, '0.2', 30], ['spring', 'y']), vals('grow', [24, 6, 0], ['alt', 'x']), vals('grow', [20, 5, 18], ['heat', 'y'])],
    note: '水温・ばね・水そうは増える場面、ろうそく・ダム・気温・ガソリンはへる場面。へる場面でも、変わる量は正の数で入れる',
  },
  read(v) {
    const pl = placeOf(rOpt(v, 0, pids)),
      askX = rOpt(v, 1, ['y', 'x'] as const) === 'x';
    const b0 = rNum(v.f[0], 'はじめの値', { min: 0, max: pl.max[1] }),
      r = rNum(v.f[1], '1 ごとに変わる量', { pos: true, max: 100 }),
      k = rNum(v.f[2], '時間や値', { min: -100, max: 2000 });
    if (!askX && k.n < 0) throw new UserError(`${pl.xn}は、0 以上の数にしてください`);
    if (askX) {
      inPlace(pl, k, pl.yn);
      const d = pl.dir > 0 ? qsub(k, b0) : qsub(b0, k);
      if (d.n < 0) throw new UserError(pl.dir > 0 ? `${pl.yn}は増えていくので、はじめの値より大きい数にしてください` : `${pl.yn}はへっていくので、はじめの値より小さい数にしてください`);
      if (d.n === 0) throw new UserError('はじめの値と同じです。ちがう値を入れてください');
      if (qnum(qdiv(d, r)) > 5000) throw new UserError('変わり方が小さすぎて、図に入りません。変わる量を大きくしてください');
    } else {
      if (k.n === 0) throw new UserError(`${pl.xn}が 0 のときは、はじめの値のままです。0 より大きい数にしてください`);
      if (pl.v === 'alt' && qnum(k) > 11) throw new UserError('気温がこのように下がるのは、標高 11 km くらいまでです。11 以下の数にしてください');
    }
    return { pl, b0, r, k, askX };
  },
  text: ({ pl, b0, r }) => `${pl.t}（はじめ${T(b0)}${pl.uy}、1${pl.ux}に${T(r)}${pl.uy}）`,
  ask: ({ pl, b0, r, k, askX }) => ({ text: `${pl.grow(m$(b0), m$(r))}\n${askX ? pl.askX(m$(k)) : pl.askY(m$(k))}` }),
  start: ({ pl }) => `${pl.xn}と${pl.yn}の関係を、式とグラフにする`,
  solve({ pl, b0, r, k, askX }) {
    const a = pl.dir > 0 ? r : qneg(r);
    const x = askX ? qdiv(qsub(k, b0), a) : k,
      y = askX ? k : qadd(qmul(a, k), b0);
    const { D, pcs, look, X } = setup(pl, a, b0, [x], [y]);
    const b = steps();
    const u = D.g.sx;
    const start = mk(Q(0), b0);
    const c: Ctx = { b, D, id: 'f', pcs, names: ['この間'], when: pl.when, yn: pl.yn, uy: pl.uy, look: (t, o = {}) => look(t, { ...o, marks: [start, ...(o.marks ?? [])], pic: read(pl, o.xv === null ? '？' : (o.xv ?? tick(t, u)), o.yv ?? null) }) };
    b.start([], {
      label: '分かっていること',
      goal: '分かっていることを、絵とグラフで見る',
      desc: `${pl.b0}は ${withU(b0, pl.uy)}。そこから、${pl.rate(m$(r))}`,
      fig: D.at(look(0, { upto: { f: -1 }, marks: [start], pic: read(pl, Q(0), b0) })),
    });
    /* 点が一直線にならぶようす */
    const uq = Q(Math.round(u * 1000), 1000),
      n = Math.max(1, Math.min(4, Math.floor(qnum(pcs[0].x1) / u + 1e-9)));
    const dots = (t: number): Mark[] => Array.from({ length: n + 1 }, (_, i) => i).filter((i) => i && i * u <= t + 1e-6).map((i) => mk(qmul(uq, Q(i)), yAt(pcs[0], qmul(uq, Q(i))), { xt: null, yt: null, id: `p${i}`, pen: 'a' }));
    const per = u === 1 ? `${pl.xn}が 1 ${pl.ux}${/^[a-z]/.test(pl.ux) ? ' ' : ''}ふえるごとに、${pl.yn}は ${withU(r, pl.uy)} ずつ` : `${pl.xn}が $${N(uq)}$ ${pl.ux}${/^[a-z]/.test(pl.ux) ? ' ' : ''}ふえるごとに、${pl.yn}は ${withU(qmul(r, uq), pl.uy)} ずつ`;
    b.add([say(`$x$ が $1$ ふえると、$y$ は $${N(r)}$ ${pl.dir > 0 ? 'ふえる' : 'へる'}`)], {
      label: '変わり方を見る',
      goal: `${pl.xn}を $x$、${pl.yn}を $y$ として、変わり方を見る`,
      desc: `${per}${pl.dir > 0 ? 'ふえる' : 'へる'}。点が、まっすぐにならぶ`,
      quiz: choose(`$x$ が $1$ ふえると、$y$ はどうなる？`, `いつも $${N(r)}$ ${pl.dir > 0 ? 'ふえる' : 'へる'}`, [
        [`いつも $${N(r)}$ 倍になる`, '「ずつ」は、同じ数をたしたり、ひいたりするという意味だよ'],
        b0.n !== 0 && !qeq(b0, r) ? [`いつも $${N(b0)}$ ${pl.dir > 0 ? 'ふえる' : 'へる'}`, `$${N(b0)}$ は、はじめの値だよ`] : null,
        ['変わり方が、だんだん大きくなる', '1つごとの変わる量は、いつも同じだよ'],
      ]),
      why: why('点がまっすぐならぶのは、なぜ？', '同じだけ進むと、いつも同じだけ変わるから。階段の1段が、ぜんぶ同じ大きさになる。', [
        {
          play: Array.from({ length: n + 1 }, (_, j) =>
            D.at({ ...look(j * u, { upto: { f: -1 }, marks: [start, ...dots(j * u)], loose: true }), on: (B) => (j ? stairsOn(B.g, 's', (v) => qnum(a) * v + qnum(b0), Array.from({ length: j + 1 }, (_, i) => i * u), { ky: B.ky, ty: (i) => (i === j - 1 ? S(qmul(a, uq)) : undefined) }) : []), alt: '同じ大きさの段がならぶ' }),
          ),
          ms: 900,
          note: `よこに $${N(uq)}$ 進むたびに、たてに $${S(qmul(a, uq))}$`,
        },
      ]),
      ...D.run(0, n * u, (t) => ({ ...look(t, { upto: { f: -1 }, marks: [start, ...dots(t)], pic: read(pl, tick(t, u), yAt(pcs[0], tick(t, u))) }) }), 2200),
    });
    b.group({
      label: '式をつくる',
      goal: '$y=ax+b$ の、$a$ と $b$ にあたる数をさがす',
      desc: `1つ分の変化 $${N(a)}$ が傾き、はじめの値 $${N(b0)}$ が切片`,
      quiz: chooseVal('$x$ と $y$ の関係を表す式は、どれ？', `$y=${lin(a, b0)}$`, [
        b0.n !== 0 ? [`$y=${lin(b0, a)}$`, `$x$ にかけるのは、「1つごとに変わる量」だよ`] : null,
        b0.n !== 0 ? [`$y=${lin(a, Q(0))}$`, `はじめ（$x=0$）の値は、$${N(b0)}$ だよ`] : null,
        [`$y=${lin(qneg(a), b0)}$`, pl.dir > 0 ? 'ふえていくから、傾きは正の数だよ' : 'へっていくから、傾きは負の数だよ'],
        [`$y=${lin(a, qadd(b0, a))}$`, `$x=0$ を入れて、はじめの値になるか確かめよう`],
      ]),
    });
    b.step([ctr(`y=#a{${lin(a, Q(0))}}+b`)], { label: '傾きは1つ分の変化', desc: `$x$ が $1$ ふえると $${S(a)}$。これが傾き`, why: whySlope(c, 0, { title: '「1つ分の変化」が、なぜ傾きなの？', rule: '傾き（変化の割合）は、$x$ が $1$ 増えたときの $y$ の増加量。', note: (p, q) => `よこに $${p}$ で、たてに $${q}$。1 あたりにすると $${N(a)}$` }) });
    b.step([ctr(`y=${lin(a, b0)}`)], {
      label: '切片ははじめの値',
      desc: `$x=0$ のとき $y=${N(b0)}$。これが切片`,
      ...D.run(0, X, (t) => ({ ...look(t, { upto: { f: t }, marks: [start], pic: read(pl, askX ? '？' : tick(t, u), null), now: ['f'] }) })),
    });
    if (askX) useWhen(c, y, { goal: `$y=${N(y)}$ を入れて、$x$ を求める` });
    else useAt(c, x, { goal: `$x=${N(x)}$ を入れて、${pl.yn}を求める` });
    return finish(c, pl, x, y, askX);
  },
};

/* ---- 2点から直線の式（two と tab で使う） ---- */

/** はじめにとった点は、あとの図にもずっと残す（いま注目している点があれば、そちらを使う） */
const keepDots = (base: Mark[], on: Look['marks']): Mark[] => {
  const now = (on ?? []).filter((m): m is Mark => !!m);
  return [...base.filter((p) => !now.some((m) => qeq(m.x, p.x) && qeq(m.y, p.y))).map((p) => ({ ...p, xt: null, yt: null })), ...now];
};
function lineByTwo(c: Ctx, p: [Rat, Rat], q: [Rat, Rat], keep: Mark[], pic: (y: boolean) => El[]): void {
  const { b, D } = c;
  const f = c.pcs[0],
    a = f.a;
  const dx = qsub(q[0], p[0]),
    dy = qsub(q[1], p[1]);
  const A = mk(p[0], p[1], { id: 'A' }),
    B = mk(q[0], q[1], { id: 'B' });
  const st = (k: 0 | 1): Scene =>
    D.at({
      ...c.look(qnum(q[0]), { marks: [...keep, A, B], pic: pic(false), loose: true }),
      on: (bd) => stairsOn(bd.g, 's', (v) => qnum(a) * v + qnum(f.b), [qnum(p[0]), qnum(q[0])], { ky: bd.ky, ...(k ? { tx: () => S(dx), ty: () => S(dy) } : {}) }),
    });
  const inv = dy.n !== 0 ? qdiv(dx, dy) : null;
  b.group({
    label: '傾きを求める',
    goal: '2つの点から、$x$ が $1$ 増えたときの変化を出す',
    desc: `$x$ が $${N(dx)}$ ふえる間に、$y$ は $${S(dy)}$。傾きは $${N(a)}$`,
    quiz: chooseVal('この直線の傾きは、どれ？', `$${N(a)}$`, [
      inv ? [`$${N(inv)}$`, '「$y$ の増加量」÷「$x$ の増加量」の順だよ'] : null,
      [`$${N(dy)}$`, `それは $x$ が $${N(dx)}$ ふえたときの変化。$1$ あたりになおそう`],
      [`$${N(qneg(a))}$`, a.n > 0 ? '右上がりの直線だから、傾きは正だよ' : '右下がりの直線だから、傾きは負だよ'],
      p[0].n !== 0 ? [`$${N(qdiv(p[1], p[0]))}$`, '原点を通るとはかぎらないよ。2つの点の「差」でくらべよう'] : null,
    ]),
  });
  b.step([eq('a', `[${N(q[1])}-${pMx(p[1], true)}/${N(q[0])}-${N(p[0])}]`)], { label: '増えた量でわる', desc: `$[y"の増加量"/x"の増加量"]$ にあてはめる`, fig: st(0), why: whySlope(c, 0, { title: '傾きは、何を表しているの？', rule: '傾きは、$x$ が $1$ 増えたときに $y$ がどれだけ変わるか。', note: (u, d) => `よこに $${u}$ で、たてに $${d}$。だから、1 あたり $${N(a)}$` }), fresh: true });
  b.step([eq('a', N(a))], { label: '傾きが出た', desc: `$${N(dy)}÷${N(dx)}=${N(a)}$。1つごとに $${S(a)}$`, fig: st(1) });
  if (p[0].n === 0) {
    b.add([ctr(`y=${lin(a, f.b)}`)], {
      label: '式をつくる',
      goal: '切片を読んで、式を完成させる',
      desc: `$x=0$ のとき $y=${N(p[1])}$ だから、切片は $${N(p[1])}$`,
      quiz: chooseVal('この直線の式は、どれ？', `$y=${lin(a, f.b)}$`, [
        [`$y=${lin(a, q[1])}$`, `切片は、$x=0$ のときの $y$ の値だよ`],
        f.b.n !== 0 ? [`$y=${lin(a, Q(0))}$`, `$x=0$ のとき、$y$ は $0$ ではないよ`] : null,
        f.b.n !== 0 ? [`$y=${lin(f.b, a)}$`, '$x$ にかけるのは、傾きだよ'] : null,
        [`$y=${lin(qneg(a), f.b)}$`, '傾きの符号を、たしかめよう'],
      ]),
      why: why('切片は、どこを見ればいいの？', '切片は、$x=0$ のときの $y$ の値。グラフが $y$ 軸とぶつかる所。', [{ fig: D.at({ ...c.look(0, { marks: [mk(p[0], p[1], { hot: true })], pic: [] }) }), note: `$x=0$ のとき、$y=${N(p[1])}$` }]),
      fig: D.at({ ...c.look(0, { marks: [...keep, mk(p[0], p[1], { hot: true, id: 'A' })], xv: p[0], yv: p[1] }) }),
      fresh: true,
    });
    return;
  }
  const m = qmul(a, p[0]);
  b.group({
    label: '切片を求める',
    goal: '通る点を式に入れて、$b$ の値を出す',
    desc: `$x=${N(p[0])}$、$y=${N(p[1])}$ を入れると、$b=${N(f.b)}$`,
    quiz: chooseVal('この直線の式は、どれ？', `$y=${lin(a, f.b)}$`, [
      !qeq(p[1], f.b) ? [`$y=${lin(a, p[1])}$`, `$${N(p[1])}$ は $x=${N(p[0])}$ のときの値。切片は $x=0$ のときの値だよ`] : null,
      f.b.n !== 0 ? [`$y=${lin(a, qneg(f.b))}$`, `$x=${N(p[0])}$ を入れて、$${N(p[1])}$ になるか確かめよう`] : null,
      f.b.n !== 0 ? [`$y=${lin(a, Q(0))}$`, `$x=${N(p[0])}$ を入れて、$${N(p[1])}$ になるか確かめよう`] : null,
      [`$y=${lin(a, qadd(p[1], m))}$`, `$b$ を求めるときの、移項の符号をたしかめよう`],
    ]),
  });
  b.step([eq(`${pMx(a, true)}×#b{${N(p[0])}}+b`, `#c{${N(p[1])}}`)], { label: '通る点を入れる', desc: `$y=${lin(a, Q(0))}+b$ に、$x=${N(p[0])}$、$y=${N(p[1])}$ を入れる`, fig: D.at({ ...c.look(qnum(p[0]), { marks: [...keep, mk(p[0], p[1], { hot: true, id: 'A' })], xv: p[0], yv: p[1] }) }), fresh: true, why: why('どちらの点を入れてもいいの？', 'どちらも同じ直線の上の点だから、どちらを入れても、同じ $b$ になる。', [{ lines: [eq(`${pMx(a, true)}×${N(p[0])}+b`, N(p[1])), eq(`${pMx(a, true)}×${N(q[0])}+b`, N(q[1]))], note: `どちらからも $b=${N(f.b)}$。計算しやすいほうを使おう` }]) });
  b.step([eq(`${N(m)}+b`, N(p[1]))], { label: 'かけ算をする', desc: `$${pMx(a, true)}×${N(p[0])}=${N(m)}$` });
  b.step([eq('b', N(f.b))], { label: 'b を求める', desc: `$${N(p[1])}${m.n > 0 ? '-' : '+'}${N(Q(Math.abs(m.n), m.d))}=${N(f.b)}$` });
  b.step([ctr(`y=${lin(a, f.b)}`)], { label: '式ができた', desc: `傾き $${N(a)}$、切片 $${N(f.b)}$ の一次関数` });
}
const whyLinear = (pl: Place, figs: Scene[]): Why =>
  why('なぜ、直線とみなしていいの？', `${pl.yn}が、いつも同じくらいずつ変わるときは、グラフの点がほぼ一直線にならぶから。`, [{ play: figs, note: '点の間も、点の先も、同じ変わり方がつづくと考える。これが「一次関数とみなす」', ms: 1000 }, { text: 'みなせば、調べていない所の値も、式で予想できる。' }], '折れ線でつなぐと、先の予想ができない。測ったときの小さなずれは、気にしなくてよい。');

/* ---- two ---- */

export interface Two {
  pl: Place;
  p: [Rat, Rat];
  q: [Rat, Rat];
  k: Rat;
  askX: boolean;
}
function fitCheck(pl: Place, p: [Rat, Rat], q: [Rat, Rat], k: Rat, askX: boolean): { a: Rat; b: Rat; x: Rat; y: Rat } {
  if (qeq(p[1], q[1])) throw new UserError(`${pl.yn}が変わっていません。ちがう値にしてください`);
  const a = qdiv(qsub(q[1], p[1]), qsub(q[0], p[0]));
  if (a.n * pl.dir < 0) throw new UserError(pl.dir > 0 ? `「${pl.t}」は、${pl.yn}がふえる場面です。あとの値を大きくしてください` : `「${pl.t}」は、${pl.yn}がへる場面です。あとの値を小さくしてください`);
  const b = qsub(p[1], qmul(a, p[0]));
  if (!pl.neg && b.n < 0) throw new UserError(`この2組だと、はじめの${pl.yn}が 0 より小さくなってしまいます。値を見直してください`);
  const x = askX ? qdiv(qsub(k, b), a) : k;
  if (x.n < 0) throw new UserError(`${pl.xn}が 0 より小さくなってしまいます。求めるときの値を見直してください`);
  if (qnum(x) > 5000) throw new UserError('答えが大きすぎて、図に入りません。値を見直してください');
  return { a, b, x, y: askX ? k : yAt({ a, b, x0: Q(0), x1: Q(1) }, k) };
}
export const twoMod: Mod<Two> = {
  kind: {
    k: 'two',
    name: '2組の値から',
    group: '一次関数とみなす',
    sub: '直線とみなして予想する',
    form: '場面：{a}\n{0} のとき {1}、{2} のとき {3}\n{b}\n求めるときの値：{4}',
    f: [
      { name: '1つめの時間など', ops: '.', size: 's' },
      { name: '1つめの値', ops: '-.', size: 's' },
      { name: '2つめの時間など', ops: '.', size: 's' },
      { name: '2つめの値', ops: '-.', size: 's' },
      { name: '予想する所', ops: '-.', size: 's' },
    ],
    o: [placeOpt, askOpt],
    ex: [vals('two', [2, 30, 5, 45, 10], ['heat', 'y']), vals('two', [20, 14, 50, 20, 26], ['spring', 'x']), vals('two', [5, 16, 15, 12, 0], ['candle', 'x']), vals('two', [20, 38, 100, 30, 0], ['fuel', 'x']), vals('two', [0, 48, 6, 45, 20], ['dam', 'y']), vals('two', [1, 16, 3, 4, '2.5'], ['alt', 'y'])],
    note: '時間・重さ・標高などが $x$、水温・長さなどが $y$。「2 のとき 30」のように、組で入れる',
  },
  read(v) {
    const pl = placeOf(rOpt(v, 0, pids)),
      askX = rOpt(v, 1, ['y', 'x'] as const) === 'x';
    const [x0, y0, x1, y1, k] = v.f.map((f, i) => rNum(f, this.kind.f[i].name, { min: i === 0 || i === 2 ? 0 : -100, max: 2000 }));
    if (qeq(x0, x1)) throw new UserError(`2つの${pl.xn}が同じです。ちがう${pl.xn}にしてください`);
    const [p, q]: [Rat, Rat][] = lt(x0, x1) ? [[x0, y0], [x1, y1]] : [[x1, y1], [x0, y0]];
    inPlace(pl, y0, pl.yn);
    inPlace(pl, y1, pl.yn);
    if (askX) inPlace(pl, k, pl.yn);
    else if (k.n < 0) throw new UserError(`${pl.xn}は、0 以上の数にしてください`);
    fitCheck(pl, p, q, k, askX);
    return { pl, p, q, k, askX };
  },
  text: ({ pl, p, q }) => `${pl.t}：${T(p[0])}${pl.ux}で${T(p[1])}${pl.uy}、${T(q[0])}${pl.ux}で${T(q[1])}${pl.uy}`,
  ask: ({ pl, p, q, k, askX }) => ({ text: `${pl.pair(m$(p[0]), m$(p[1]), m$(q[0]), m$(q[1]))}\n${pl.yn}を${pl.xn}の一次関数とみなすと、${askX ? pl.askX(m$(k)) : pl.askY(m$(k))}` }),
  start: ({ pl }) => `2組の値から、${pl.yn}を予想する`,
  solve({ pl, p, q, k, askX }) {
    const { a, b: b0, x, y } = fitCheck(pl, p, q, k, askX);
    const { D, pcs, look, X } = setup(pl, a, b0, [p[0], q[0], x], [p[1], q[1], y]);
    const b = steps(),
      u = D.g.sx;
    const A = mk(p[0], p[1], { id: 'A' }),
      B = mk(q[0], q[1], { id: 'B' });
    const c: Ctx = { b, D, id: 'f', pcs, names: ['この間'], when: pl.when, yn: pl.yn, uy: pl.uy, look: (t, o = {}) => look(t, { ...o, marks: keepDots([A, B], o.marks), pic: o.pic ? [...o.pic] : read(pl, o.xv === null ? '？' : (o.xv ?? tick(t, u)), o.yv ?? null) }) };
    const at0 = (t: Rat, ms: Mark[], y1: Rat | null, up = -1): Look => look(qnum(t), { upto: { f: up }, marks: ms, pic: read(pl, t, y1) });
    b.start([], { label: '分かっていること', goal: '分かっていることを、絵とグラフで見る', desc: `${pl.when(m$(p[0]))}は ${withU(p[1], pl.uy)}`, fig: D.at(at0(p[0], [A], p[1])) });
    b.add([ctr(`(${N(p[0])}, ${N(p[1])})\u3000(${N(q[0])}, ${N(q[1])})`)], {
      label: '2つの点をとる',
      goal: `${pl.xn}を $x$、${pl.yn}を $y$ として、グラフに点をとる`,
      desc: `$x=${N(p[0])}$ のとき $y=${N(p[1])}$、$x=${N(q[0])}$ のとき $y=${N(q[1])}$`,
      quiz: choose(`「${pl.when(m$(q[0]))}に ${withU(q[1], pl.uy)}」を表す点は、どれ？`, `$(${N(q[0])}, ${N(q[1])})$`, [
        [`$(${N(q[1])}, ${N(q[0])})$`, `$x$ は${pl.xn}、$y$ は${pl.yn}。先に $x$ を書くよ`],
        [`$(${N(q[0])}, ${N(p[1])})$`, '2組の値が、まざっているよ'],
        [`$(${N(p[0])}, ${N(q[1])})$`, '2組の値が、まざっているよ'],
      ]),
      ...D.run(qnum(p[0]), qnum(q[0]), (t) => ({ ...look(t, { upto: { f: -1 }, marks: t >= qnum(q[0]) - 1e-9 ? [A, B] : [A], pic: read(pl, tick(t, u).n === 0 || t >= qnum(q[0]) - 1e-9 ? q[0] : tick(t, u), t >= qnum(q[0]) - 1e-9 ? q[1] : null) }) })),
      why: why('なぜ、点にするの？', '2つの量の組を点にすると、「どう変わっていくか」が、線の向きとして見えるから。', [{ fig: D.at({ ...look(qnum(q[0]), { upto: { f: -1 }, marks: [A, B] }), alt: '2つの点' }), note: `点が${pl.dir > 0 ? '右上' : '右下'}へ動いている。${pl.yn}は、${pl.dir > 0 ? 'ふえて' : 'へって'}いる` }]),
    });
    b.add([say('2つの点を通る**直線**とみなす')], {
      label: '一次関数とみなす',
      goal: '調べていない所も予想できるように、直線とみなす',
      desc: `${pl.yn}は、いつも同じくらいずつ${pl.dir > 0 ? 'ふえる' : 'へる'}と考えて、直線をひく`,
      quiz: choose('ほかの所の値を予想するには、どう考える？', '2つの点を通る直線を、先までのばす', [
        ['2つの点の値をたす', 'たしても、変わり方は分からないよ'],
        ['原点と、2つめの点を直線でむすぶ', `$x=0$ のときの${pl.yn}が $0$ とはかぎらないよ`],
        [`2つめの点からあとは、変わらないと考える`, '同じ変わり方が、つづくと考えよう'],
      ]),
      why: whyLinear(pl, [0, 1, 2].map((i) => D.at({ ...look(i === 2 ? X : qnum(q[0]), { upto: { f: i === 0 ? -1 : i === 1 ? qnum(q[0]) : X }, marks: [A, B] }), alt: '2つの点を通る直線' }))),
      ...D.run(0, X, (t) => ({ ...look(t, { upto: { f: t }, marks: [A, B], pic: read(pl, askX ? '？' : tick(t, u), null), now: ['f'] }) })),
    });
    lineByTwo(c, p, q, [], () => read(pl, tick(qnum(q[0]), u), null));
    if (askX) useWhen(c, y, { goal: `$y=${N(y)}$ を入れて、$x$ を求める` });
    else useAt(c, x, { goal: `$x=${N(x)}$ を入れて、${pl.yn}を予想する` });
    const d = qsub(x, q[0]);
    return finish(c, pl, x, y, askX, {
      check: d.n === 0 || qeq(x, p[0]) ? checkFrom(c, x) : `$x=${N(q[0])}$ のときの $${N(q[1])}$ から数えると、$${N(q[1])}+${pMx(a, true)}×${pMx(d, true)}=${N(y)}$。同じになる！`,
    });
  },
};

/* ---- tab ---- */

export interface Tab {
  pl: Place;
  xs: Rat[];
  ys: Rat[];
  k: Rat;
  askX: boolean;
}
/** 直線をひくときに通す、2つの点。ほかの点とのずれがいちばん小さく、はなれている組をえらぶ */
export function bestPair(xs: Rat[], ys: Rat[]): { i: number; j: number; dev: number } {
  const X = xs.map(qnum),
    Y = ys.map(qnum),
    w = X[X.length - 1] - X[0];
  const span = Math.max(...Y) - Math.min(...Y) || 1;
  let best = { i: 0, j: X.length - 1, dev: Infinity },
    cost = Infinity;
  for (let i = 0; i < X.length; i++)
    for (let j = i + 1; j < X.length; j++) {
      if (X[j] - X[i] < w * 0.45) continue;
      const a = (Y[j] - Y[i]) / (X[j] - X[i]);
      const dev = Math.max(...X.map((x, k) => Math.abs(Y[k] - Y[i] - a * (x - X[i])))) / span;
      const c = dev - 0.04 * ((X[j] - X[i]) / w);
      if (c < cost - 1e-9) {
        cost = c;
        best = { i, j, dev };
      }
    }
  return best;
}
export const tabMod: Mod<Tab> = {
  kind: {
    k: 'tab',
    name: '実験の表から',
    group: '一次関数とみなす',
    sub: '点のならびを直線とみなす',
    form: '場面：{a}\n時間・重さなど {0}\nその値 {1}\n{b}\n求めるときの値：{2}',
    f: [
      { name: '表の上の段', keys: [','], ops: '.', size: 'full' },
      { name: '表の下の段', keys: [','], ops: '-.', size: 'full' },
      { name: '予想する所', ops: '-.', size: 's' },
    ],
    o: [placeOpt, askOpt],
    ex: [vals('tab', ['0,2,4,6,8', '20,31,40,51,60', 12], ['heat', 'y']), vals('tab', ['10,20,30,40,50', '12,14.1,16,17.9,20', 70], ['spring', 'y']), vals('tab', ['0,5,10,15,20', '15,14,12.9,12,11', 5], ['candle', 'x'])],
    note: '表の上の段は、小さい順に。$0, 2, 4$ のように「,」で区切る。3〜6組まで',
  },
  read(v) {
    const pl = placeOf(rOpt(v, 0, pids)),
      askX = rOpt(v, 1, ['y', 'x'] as const) === 'x';
    const xs = rList(v.f[0], '表の上の段', { minLen: 3, maxLen: 6, min: 0, max: 2000 }),
      ys = rList(v.f[1], '表の下の段', { minLen: 3, maxLen: 6, min: pl.neg ? -100 : 0, max: 2000 }),
      k = rNum(v.f[2], '予想する所', { min: -100, max: 2000 });
    if (xs.length !== ys.length) throw new UserError(`表の上の段は ${xs.length} こ、下の段は ${ys.length} こです。同じ数だけ入れてください`);
    if (xs.some((x, i) => i > 0 && le(x, xs[i - 1]))) throw new UserError('表の上の段は、小さい順に、ちがう数を入れてください');
    if (askX) inPlace(pl, k, pl.yn);
    else if (k.n < 0) throw new UserError(`${pl.xn}は、0 以上の数にしてください`);
    const { i, j, dev } = bestPair(xs, ys);
    if (dev > 0.13) throw new UserError('この表の点は、一直線の近くにならばないので、一次関数とはみなせません。値を見直してください');
    fitCheck(pl, [xs[i], ys[i]], [xs[j], ys[j]], k, askX);
    return { pl, xs, ys, k, askX };
  },
  text: ({ pl, xs, ys }) => `${pl.t}（表：${T(xs[0])}で${T(ys[0])} 〜 ${T(xs[xs.length - 1])}で${T(ys[ys.length - 1])}）`,
  ask: ({ pl, xs, ys, k, askX }) => ({ text: `${pl.tab}\n${pl.xn}（${pl.ux}）：$${xs.map(N).join(', ')}$\n${pl.yn}（${pl.uy}）：$${ys.map(N).join(', ')}$\n一次関数とみなすと、${askX ? pl.askX(m$(k)) : pl.askY(m$(k))}` }),
  start: ({ pl }) => `表の値から、${pl.yn}を予想する`,
  solve({ pl, xs, ys, k, askX }) {
    const { i, j } = bestPair(xs, ys);
    const p: [Rat, Rat] = [xs[i], ys[i]],
      q: [Rat, Rat] = [xs[j], ys[j]];
    const { a, b: b0, x, y } = fitCheck(pl, p, q, k, askX);
    /* 上に表、下にグラフ。いま見ている列に色をつける */
    const tab = (on: number[]): El[] =>
      table('t', [[`${pl.xn}`, ...xs.map((v, n) => ({ v: N(v), ...(on.includes(n) ? { fill: 'b' as const, bold: true } : {}) }))], [`${pl.yn}`, ...ys.map((v, n) => ({ v: N(v), ...(on.includes(n) ? { fill: 'c' as const, bold: true } : {}) }))]], { head: 'col', rowH: 27 }).els;
    const { D, pcs, look, X } = setup(pl, a, b0, [...xs, x], [...ys, y], { pic: () => [], H: 58 });
    const b = steps();
    const pts = (n: number): Mark[] => xs.slice(0, n).map((v, t) => mk(v, ys[t], { xt: null, yt: null, id: `p${t}`, pen: 'k' }));
    const all = pts(xs.length);
    const { dev } = bestPair(xs, ys);
    /* 時間などの間が同じなら「差」、ちがうなら「1あたり」でくらべる */
    const dxs = xs.slice(1).map((v, k) => qsub(v, xs[k])),
      even = dxs.every((d) => qeq(d, dxs[0]));
    const rates = ys.slice(1, 5).map((v, k) => qdiv(qsub(v, ys[k]), dxs[k]));
    const c: Ctx = { b, D, id: 'f', pcs, names: ['この間'], when: pl.when, yn: pl.yn, uy: pl.uy, look: (t, o = {}) => look(t, { ...o, marks: keepDots(all, o.marks), pic: tab([i, j]) }) };
    const v0 = (n: number, on: number[], up = -1): Look => ({ ...look(0, { upto: { f: up }, marks: pts(n), pic: tab(on) }), t: undefined });
    b.start([], { label: '実験の表', goal: '調べた結果を、表とグラフで見る', desc: `$x$ が${pl.xn}、$y$ が${pl.yn}`, fig: D.at(v0(0, [])) });
    b.add([say('表の組を、**点**にする')], {
      label: 'グラフに点をとる',
      goal: '変わり方を見るために、表の組を点にする',
      desc: '点は、ほぼ一直線の上にならんでいる',
      quiz: choose('表の組を点にすると、どうならぶ？', 'ほぼ一直線にならぶ', [
        ['ぴったり一直線の上に、ぜんぶならぶ', '測った値には、少しずれがあることが多いよ'],
        ['ばらばらで、きまりがない', `${pl.xn}がふえるときの、${pl.yn}の変わり方を見よう`],
        ['大きく曲がった線の上にならぶ', '変わる量を、となりどうしでくらべてみよう'],
      ].filter((_, m) => m !== 0 || bestPair(xs, ys).dev > 1e-9) as Ng[]),
      ...D.run(0, xs.length, (t) => v0(Math.floor(t + 1e-6), t < xs.length ? [Math.min(xs.length - 1, Math.floor(t))] : []), 2200),
      why: why(dev > 1e-9 ? 'なぜ、少しずれるの？' : '一直線にならぶと、なぜ分かるの？', dev > 1e-9 ? '実験では、目もりの読み方や、まわりのようすで、小さなずれが出る。' : `${pl.xn}が同じだけふえるとき、${pl.yn}も同じだけ変わっているから。`, [{ lines: xs.slice(1, 5).map((_v, k) => (even ? eq(`${N(ys[k + 1])}-${pMx(ys[k], true)}`, N(qsub(ys[k + 1], ys[k]))) : eq(`[${N(ys[k + 1])}-${pMx(ys[k], true)}/${N(xs[k + 1])}-${N(xs[k])}]`, 1000 % rates[k].d === 0 ? N(rates[k]) : fixed(rates[k], 2), 1000 % rates[k].d === 0 ? '=' : '≒'))), note: even ? `となりとの差は、どこも${dev > 1e-9 ? 'だいたい' : ''}同じ` : `1 あたりの変化は、どこも${dev > 1e-9 ? 'だいたい' : ''}同じ` }]),
    });
    b.add([say('点の近くを通る**直線**をひく')], {
      label: '一次関数とみなす',
      goal: '先の値も予想できるように、直線とみなす',
      desc: `点 $(${N(p[0])}, ${N(p[1])})$ と $(${N(q[0])}, ${N(q[1])})$ を通る直線は、ほかの点のすぐ近くも通る`,
      quiz: choose('このあと、線はどうひく？', 'なるべく多くの点の近くを通る、1本の直線', [
        ['となりの点どうしを、折れ線でつなぐ', '折れ線だと、先の値が予想できないよ。小さなずれは気にしない'],
        ['はじめの2つの点だけを通る直線', '近い2点だけだと、少しのずれで向きが大きく変わるよ'],
        ['原点と、さいごの点を通る直線', 'ほかの点の近くを通るか、見てみよう'],
      ]),
      why: whyLinear(pl, [-1, qnum(q[0]), X].map((u) => D.at({ ...v0(xs.length, [i, j], u) }))),
      ...D.run(0, X, (t) => ({ ...v0(xs.length, [i, j], t) })),
    });
    lineByTwo(c, p, q, [], () => []);
    if (askX) useWhen(c, y, { goal: `$y=${N(y)}$ を入れて、$x$ を求める` });
    else useAt(c, x, { goal: `$x=${N(x)}$ を入れて、${pl.yn}を予想する` });
    const what = askX ? `$y=${N(y)}$ を入れる` : `$x=${N(x)}$ を入れる`;
    b.add([say(`**説明**：2点 $(${N(p[0])}, ${N(p[1])})$、$(${N(q[0])}, ${N(q[1])})$ を通る直線の式を求めて、${what}`)], {
      label: '求め方を説明する',
      goal: 'だれが読んでも、同じ答えが出せるように書く',
      desc: '「何を使って」「どうするか」の2つを書く',
      quiz: choose('求め方の説明として、足りているのはどれ？', `2点を通る直線の式を求めて、${what}`, [
        ['グラフを使って求める', 'グラフの「何を読むか」まで書こう'],
        ['一次関数の式を使って求める', '式に「何を入れるか」まで書こう'],
        [`表を見て、だいたいの見当をつける`, 'ほかの人が、同じ答えを出せるかな'],
      ]),
      why: why('説明には、何を書けばいいの？', '**使うもの**（式・グラフ）と、**使い方**（何を入れる・どこを読む）の2つ。', [{ text: `式なら：直線の式を求めて、${what}。` }, { text: askX ? `グラフなら：直線をひいて、$y$ が $${N(y)}$ のときの $x$ の値を読む。` : `グラフなら：直線をのばして、$x$ が $${N(x)}$ のときの $y$ の値を読む。` }], '「グラフを使う」だけでは、何をすればよいか伝わらない。'),
      fresh: true,
    });
    return finish(c, pl, x, y, askX, { about: true, check: `$x=${N(q[0])}$ のときの $${N(q[1])}$ から数えると、$${N(q[1])}+${pMx(a, true)}×${pMx(qsub(x, q[0]), true)}=${N(y)}$。測った値にはずれがあるので、答えは「およそ」。` });
  },
};
