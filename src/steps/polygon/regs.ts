/* 正多角形と「何角形？」：1つの内角・外角、角から何角形かを求める、内角と外角の比・差、しきつめ */
import { Q, qadd, qint, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Board, angleScene, dirW, fitFn, type AngSpec, type FigSpec } from '../../figure/anglefig.ts';
import { polar } from '../../figure/geom.ts';
import { dotp, poly, type P2 } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { quiz, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { tu, CYC, M, angField, checkAng, dg, dt, gon, gonField, inOf, inSum, nMx, num, outOf, rGon, reg, type Sub } from './base.ts';
import { EXACT, H, an, corner, fan, regFig, rough } from './figs.ts';
import { whyBack, whyCount, whyEach, whyFast, whyLine, whyTwo, whyWalk } from './whys.ts';

const IN = '#a{"1つの内角"}',
  OUT = '#c{"1つの外角"}';
/** 割り切れない角の、およその大きさ */
const about = (q: Rat): string => (dg(q).includes('/') ? `（およそ ${M(`${nMx(Math.round(num(q) * 10) / 10, true)}°`)}）` : '');
/** 図：角が少なければ正多角形ぜんたい、多ければ1つの頂点のまわり */
const regOr = (n: number, v: { inV?: string; outV?: string }): FigSpec => (n <= EXACT ? regFig(n, v) : corner({ e: 360 / n, ...v, h: H, alt: `${reg(n)}の、1つの頂点のまわりの図` }));

/* ======== 正 n 角形の1つの角 ======== */

interface R1 {
  n: number;
  ask: 'in' | 'out';
}
export const reg1: Sub<R1> = {
  kind: {
    k: 'reg',
    name: '正多角形の角',
    group: '正多角形',
    sub: '1つの内角・外角を求める',
    form: '正 {0} 角形の\n1つの {a} の大きさは？',
    f: [gonField('角の数')],
    o: [
      {
        name: '求める角',
        items: [
          { v: 'in', t: '内角' },
          { v: 'out', t: '外角' },
        ],
      },
    ],
    ex: [vals('reg', [5], ['in']), vals('reg', [8], ['out']), vals('reg', [12], ['in']), vals('reg', [20], ['in'])],
    note: '3 から 100 までの整数',
  },
  read: (v) => ({ n: rGon(v, 0, '角の数'), ask: rOpt(v, 0, ['in', 'out']) }),
  fig: (p) => angleScene(regOr(p.n, p.ask === 'in' ? { inV: '"？"' } : { outV: '"？"' })),
  text: (p) => `${reg(p.n)}の1つの${p.ask === 'in' ? '内角' : '外角'}`,
  ask: (p) => ({ text: `**${reg(p.n)}** の、1つの${p.ask === 'in' ? '内角' : '外角'}の大きさを求めよう。` }),
  start: (p) => `1つの${p.ask === 'in' ? '内角' : '外角'}の大きさを求める`,
  solve(p) {
    const { n } = p,
      b = steps(),
      bd = new Board(),
      e = outOf(n),
      i = inOf(n),
      wantIn = p.ask === 'in';
    b.start(eq(wantIn ? IN : OUT, '"？"'), { label: '問題の図', goal: this.start(p), desc: `${reg(n)}は、辺の長さも角の大きさも、ぜんぶ等しい${n > EXACT ? '（図は、1つの頂点のまわりだけ）' : ''}${rough(360 / n)}`, ...bd.show(regOr(n, wantIn ? { inV: '"？"' } : { outV: '"？"' })) });
    if (wantIn)
      b.add(eq(IN, `180°-${OUT}`), {
        label: '外角に目をつける',
        goal: '求めやすい外角から考える',
        desc: '内角と外角を合わせると **一直線**。外角が分かれば、内角も分かる',
        ...bd.show(regOr(n, { inV: '"？"', outV: '' })),
        quiz: quiz('1つの頂点で、内角と外角の関係は？', '内角と外角をたすと $180°$', [
          ['内角と外角をたすと $360°$', '内角と外角を合わせると、まっすぐな線になるよ'],
          ['内角と外角は等しい', '等しいのは、どちらも $90°$ のときだけだよ'],
        ]),
        why: whyFast(n),
      });
    const line = wantIn ? (s: string) => eq(OUT, s) : (s: string) => eq(OUT, s);
    b.group({
      label: '外角の和を等しく分ける',
      goal: '1つの外角の大きさを出す',
      desc: `外角の和 $360°$ を、${tu(n)}に等しく分ける`,
      quiz: chooseVal('1つの外角を求める式は？', `$360°÷${n}$`, [
        [`$180°×(${n}-2)÷${n}$`, 'それは、1つの**内角**を求める式だよ'],
        [`$180°÷${n}$`, '外角の和は、何度だったかな？ 1周分だよ'],
        [`$360°÷(${n}-2)$`, `外角は、頂点の数だけある。${reg(n)}の頂点はいくつ？`],
      ]),
    });
    b.step(line(`360°÷${n}`), { label: '外角の和を分ける', desc: `外角は ${tu(n)}あって、どれも等しい。$360°$ を ${n} でわる`, ...(n <= EXACT ? bd.show(regFig(n, { all: 'out' })) : {}), ms: 1600, why: whyEach(n) });
    b.step(line(dg(e)), { label: 'わり算をする', desc: `${M(`360°÷${n}=${dg(e)}`)}${about(e)}`, ...bd.show(regOr(n, wantIn ? { inV: '"？"', outV: dg(e) } : { outV: dg(e) })) });
    if (!wantIn) {
      b.ask([
        ...chooseVal('1つの外角の大きさは？', M(dg(e)), [
          [M(dg(i)), 'それは、1つの**内角**の大きさだよ'],
          n !== 4 && [M('360°'), 'それは、外角**ぜんぶ**の和。1つ分にするには？'],
          [M(dg(outOf(n + 1))), `わる数は ${n}。もう一度、わり算をしてみよう`],
        ]),
      ]);
      b.add(eq(IN, `180°-${dg(e)}=${dg(i)}`), { label: '内角も出してみる', goal: '内角の大きさと見くらべて、たしかめる', desc: `となりの内角は ${M(dg(i))}。合わせて $180°$ になっている`, ...bd.show(regOr(n, { inV: dg(i), outV: dg(e) })), why: whyLine(n) });
      return b.done({ answer: M(dg(e)), check: `内角の和からも確かめられる。${M(`180°×(${n}-2)÷${n}=${dg(i)}`)} で、外角は ${M(`180°-${dg(i)}=${dg(e)}`)}`, doneGoal: '1つの外角が分かった' });
    }
    b.group({
      label: '180° からひく',
      goal: '外角から、となりの内角を求める',
      desc: `一直線の $180°$ から、外角 ${M(dg(e))} をひく`,
      quiz: chooseVal('1つの内角の大きさは？', M(dg(i)), [
        [M(dg(e)), 'それは**外角**。求めるのは、となりの内角だよ'],
        [M(dg(qsub(Q(360), e))), '内角と外角は、合わせて一直線。$360°$ ではないよ'],
        [M(dg(inSum(n))), 'それは、内角**ぜんぶ**の和だよ'],
        [M(dg(qadd(i, Q(10)))), 'ひき算を、もう一度ていねいにしてみよう'],
      ]),
    });
    b.step(eq(IN, `180°-${dg(e)}`), { label: '180° からひく', desc: `一直線の $180°$ から、外角 ${M(dg(e))} をひく`, why: whyLine(n) });
    b.step(eq(IN, dg(i)), { label: '計算する', desc: `${M(`180°-${dg(e)}=${dg(i)}`)}${about(i)}`, ...bd.show(regOr(n, { inV: dg(i), outV: dg(e) })) });
    return b.done({ answer: M(dg(i)), check: `内角の和から求めても、${M(`180°×(${n}-2)÷${n}=${dg(i)}`)} で同じ`, doneGoal: '1つの内角が分かった' });
  },
  make: (t, lv) => (lv <= 2 ? vals('reg', [t.pick([3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 20])], ['out']) : vals('reg', [t.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36])], [t.chance(0.75) ? 'in' : 'out'])),
};

/* ======== 外角 → 正何角形 ======== */

const NONE = 'このような正多角形はない';
/** 1つの外角 e が分かってから、正何角形かを答えるまで。答えの角の数（できないときは null） */
function count(b: Builder, bd: Board, e: Rat, o: { inV: string; check: string }): KitSolution {
  const n = Q(360 * e.d, e.n),
    k = num(n),
    ok = qint(n) && k >= 3;
  const E = dg(e);
  /* 1周にとどかない数と、こえてしまう数（わり切れないときの説明に使う） */
  const low = Math.floor(360 / num(e) + 1e-9),
    tries = [low, low + 1];
  b.group({
    label: '360° を外角でわる',
    goal: '外角がいくつで 1周になるかを調べる',
    desc: `外角の和は $360°$。${M(E)} が、いくつ集まると $360°$ になるかを調べる`,
    quiz: [...chooseVal('角の数を求める式は？', `$360°÷${E}$`, [
      [`$180°÷${E}$`, '外角の和は $180°$ ではないよ。1周分だから？'],
      num(e) !== 90 && num(e) !== 60 && [`$360°÷${o.inV}$`, '$360°$ は**外角**の和。内角でわっても、角の数にはならないよ'],
      [`$180°×${E}$`, '「いくつ分か」を知りたいときは、どんな計算かな？'],
    ]), ...(ok ? [quiz('計算すると、正何角形だと分かる？', reg(k), [
      [reg(k + 2), 'わり算で出るのは、三角形の数ではなくて、外角の数。2 をたさなくていいよ'],
      ...(k > 3 ? ([[reg(k - 1), `$${E}×${k - 1}$ は、$360°$ になるかな？`]] as [string, string][]) : ([['正六角形', `$${E}×6$ は、$360°$ になるかな？`]] as [string, string][])),
    ])] : [])],
  });
  b.step(eq('角の数', `360°÷${E}`), { label: '360° を外角でわる', desc: `外角は、どれも ${M(E)}。$360°$ の中に、いくつ入るかを調べる`, why: ok ? whyCount(k, E) : why('なぜ、360° を外角でわるの？', `正多角形なら、頂点を1つ通るたびに、向きが ${M(E)} ずつ変わる。$360°$ を**ちょうど分けられる**ときだけ、1周してもとにもどる。`, [{ lines: tries.map((t) => eq(`${E}×${t}`, dg(qmul(e, Q(t))))), note: "$360°$ に、ちょうどならない" }]) });
  if (!ok) {
    b.step(eq('角の数', nMx(n, qint(Q(n.n * 100, n.d)))), { label: 'わり算をする', desc: qint(n) ? `${M(`${k}`)} になった。でも、角の数は 3 以上でないといけない` : '角の数が、整数にならない' });
    b.add(ctr(NONE), { label: '答えを決める', goal: '角の数として、よいかどうかを見る', desc: `角の数は **3 以上の整数**。だから、1つの外角が ${M(E)} の正多角形はない` });
    return b.done({ answer: NONE, check: qint(n) || k < 3 ? '外角がいちばん大きい正多角形は、正三角形。その外角は $120°$ だから、それより大きい外角はない' : `${M(`${E}×${Math.floor(k)}=${dg(Q(e.n * Math.floor(k), e.d))}`)}、${M(`${E}×${Math.floor(k) + 1}=${dg(Q(e.n * (Math.floor(k) + 1), e.d))}`)}。どちらも $360°$ にならない`, doneGoal: '角の数が、あわなかった' });
  }
  b.step(eq('角の数', `${k}`), { label: 'わり算をする', desc: `${M(`360°÷${E}=${k}`)}。角は ${tu(k)}`, ...bd.show(regOr(k, { inV: o.inV, outV: E })), ms: 1800 });
  b.add(eq('求める図形', `"${reg(k)}"`), {
    label: '正何角形かを答える',
    goal: '角の数を、図形の名前にする',
    desc: `角が ${tu(k)}の正多角形だから、${reg(k)}${k > EXACT ? '（図は、1つの頂点のまわりだけ）' : ''}`,
    ...(k <= EXACT ? bd.show(regFig(k, { all: 'out' })) : {}),
  });
  return b.done({ answer: reg(k), check: o.check, doneGoal: '正何角形かが分かった' });
}

/* ======== 何角形？ ======== */

interface R2 {
  s: Rat;
  ask: 'sum' | 'in' | 'out';
}
export const find: Sub<R2> = {
  kind: {
    k: 'find',
    name: '何角形？',
    group: '何角形かを求める',
    sub: '内角の和・1つの角から',
    form: '{a} が\n{0}° の多角形は何角形？',
    f: [angField('角の大きさ')],
    o: [
      {
        name: '分かっているもの',
        items: [
          { v: 'sum', t: '内角の和' },
          { v: 'in', t: '正多角形の1つの内角' },
          { v: 'out', t: '正多角形の1つの外角' },
        ],
      },
    ],
    ex: [vals('find', [900], ['sum']), vals('find', [140], ['in']), vals('find', [24], ['out']), vals('find', [100], ['in'])],
    note: 'できない角度を入れると、なぜできないのかを説明する',
  },
  read(v) {
    const ask = rOpt(v, 0, ['sum', 'in', 'out']),
      s = rNum(v.f[0], ask === 'sum' ? '内角の和' : '角の大きさ', { noFrac: true });
    if (ask === 'sum') {
      if (num(s) <= 0) throw new UserError('内角の和は、0° より大きくしてください');
      if (num(s) > 17640) throw new UserError('内角の和は、17640° までにしてください（それより大きいと、100 をこえる角の数になります）');
      if (!qint(s)) throw new UserError('内角の和は、整数にしてください');
    } else {
      checkAng(s, ask === 'in' ? '1つの内角' : '1つの外角');
      const e = ask === 'in' ? 180 - num(s) : num(s);
      if (e < 3.6 - 1e-9) throw new UserError(ask === 'in' ? '1つの内角は、176.4° までにしてください（それより大きいと、100 をこえる角の数になります）' : '1つの外角は、3.6° からにしてください（それより小さいと、100 をこえる角の数になります）');
    }
    return { s, ask };
  },
  fig: (p) => (p.ask === 'sum' ? angleScene(fan(null, 0)) : angleScene(corner({ e: p.ask === 'in' ? 180 - num(p.s) : num(p.s), ...(p.ask === 'in' ? { inV: dg(p.s) } : { outV: dg(p.s) }), alt: `正多角形の1つの頂点のまわり。1つの${p.ask === 'in' ? '内角' : '外角'}が ${dt(p.s)}` }))),
  text: (p) => (p.ask === 'sum' ? `内角の和が ${dt(p.s)} の多角形` : `1つの${p.ask === 'in' ? '内角' : '外角'}が ${dt(p.s)} の正多角形`),
  ask: (p) => ({ text: p.ask === 'sum' ? `内角の和が ${M(dg(p.s))} の多角形は、何角形？` : `1つの${p.ask === 'in' ? '内角' : '外角'}が ${M(dg(p.s))} の正多角形は、正何角形？` }),
  start: (p) => (p.ask === 'sum' ? '何角形かを求める' : '正何角形かを求める'),
  solve(p) {
    const b = steps(),
      bd = new Board(),
      S = dg(p.s);
    if (p.ask === 'sum') {
      const m = Q(p.s.n, 180),
        ok = qint(m),
        n = num(m) + 2;
      b.start(eq('内角の和', S), { label: '問題の図', goal: '何角形かを求める', desc: '角の数は、まだ分からない（図は、とちゅうを「…」にしてある）', ...bd.show(fan(null, 0)) });
      b.add(eq('内角の和', '180°×三角形の数'), {
        label: '三角形に分けて考える',
        goal: '内角の和と、三角形の数をつなげる',
        desc: '何角形でも、対角線で三角形に分けられる。内角の和は、$180°$ が三角形の数だけ集まったもの',
        ...bd.show(fan(null, 2)),
        ms: 1800,
        quiz: quiz('内角の和は、何が集まったもの？', '三角形の内角の和 $180°$', [
          ['1周の $360°$', '1周になるのは、**外角**の和だよ'],
          ['直角の $90°$', '1つの頂点から対角線をひくと、どんな形に分かれるかな？'],
        ]),
        why: whyTwo(5),
      });
      b.group({
        label: '180° でわる',
        goal: '三角形がいくつ分かを調べる',
        desc: `${M(S)} の中に、$180°$ がいくつ入るかを調べる`,
        quiz: chooseVal('三角形の数を求める式は？', `$${S}÷180°$`, [
          [`$${S}÷360°$`, '三角形1つの内角の和は、何度かな？'],
          [`$${S}-180°$`, '「いくつ分か」を知りたいときは、どんな計算かな？'],
        ]),
      });
      b.step(eq('三角形の数', `${S}÷180°`), { label: '180° でわる', desc: `${M(S)} の中に、$180°$ がいくつ入るかを調べる`, why: whyBack(S) });
      b.step(eq('三角形の数', nMx(m, qint(Q(m.n * 100, m.d)))), { label: 'わり算をする', desc: ok ? `三角形が ${tu(num(m))}分` : 'わり切れない。三角形の数が、整数にならない' });
      if (!ok) {
        b.add(ctr('このような多角形はない'), { label: '答えを決める', goal: '三角形の数として、よいかどうかを見る', desc: '三角形の数は、1、2、3 … の整数。だから、このような多角形はない' });
        const lo = Math.floor(num(m));
        return b.done({ answer: 'このような多角形はない', check: lo < 1 ? '内角の和がいちばん小さいのは、三角形の $180°$。それより小さい和はない' : `${gon(lo + 2)}は ${M(`${180 * lo}°`)}、${gon(lo + 3)}は ${M(`${180 * (lo + 1)}°`)}。${M(S)} は、その間の数で、どの多角形にもならない`, doneGoal: 'わり切れなかった' });
      }
      b.add(eq('角の数', `${num(m)}+2=${n}`), {
        label: '2 をたす',
        goal: '三角形の数から、角の数にもどす',
        desc: `三角形の数は、角の数より 2 少なかった。もどすときは、2 をたす`,
        ...bd.show(fan(n, 2)),
        ms: 2000,
        quiz: chooseVal('何角形？', gon(n), [
          num(m) >= 3 && [gon(num(m)), `${num(m)} は、三角形の数。角の数は、それより多いよ`],
          num(m) >= 5 && [gon(num(m) - 2), '三角形の数は、角の数より 2 **少ない**。もどすときは、どうする？'],
          [gon(num(m) + 3), '3 ちがうのは、対角線の数。いま分かっているのは、三角形の数だよ'],
          [gon(num(m) + 1), '四角形を思い出そう。三角形は 2つ、角は 4つだね'],
        ]),
        why: whyTwo(n),
      });
      return b.done({ answer: gon(n), check: `${gon(n)}の内角の和は ${M(`180°×(${n}-2)=${S}`)}。問題と合っている`, doneGoal: '何角形かが分かった' });
    }
    const wantIn = p.ask === 'in',
      e = wantIn ? qsub(Q(180), p.s) : p.s,
      E = num(e);
    const f = (o: { inV?: string; outV?: string }): FigSpec => corner({ e: E, ...o, alt: `正多角形の1つの頂点のまわり。1つの${wantIn ? '内角' : '外角'}が ${dt(p.s)}` });
    b.start(eq(wantIn ? IN : OUT, S), { label: '問題の図', goal: '正何角形かを求める', desc: `角の数がまだ分からないから、1つの頂点のまわりだけをかいた${rough(E)}`, ...bd.show(f(wantIn ? { inV: S } : { outV: S })) });
    if (wantIn)
      b.add(eq(OUT, `180°-${S}=${dg(e)}`), {
        label: '外角になおす',
        goal: '和が決まっている、外角のほうを使う',
        desc: `内角のとなりの外角は ${M(`180°-${S}=${dg(e)}`)}`,
        ...bd.show(f({ inV: S, outV: dg(e) })),
        quiz: [
          quiz('内角と外角、どちらを使うと角の数が分かる？', '外角（和がいつも $360°$）', [
            ['内角（和がいつも $360°$）', '内角の和は、角の数によって変わるよ。いつも $360°$ なのは、どちら？'],
            ['どちらを使っても、$180°$ をわればよい', '1周分の角になるのは、どちらの和だったかな？'],
          ]),
          ...chooseVal('1つの外角の大きさは？', M(dg(e)), [
            [M(dg(qsub(Q(360), p.s))), '外角は、辺を**まっすぐ**のばしてできる角。内角と合わせて、一直線だよ'],
            [M(S), 'それは内角。外角は、そのとなりの角だよ'],
            [M(dg(qadd(e, Q(10)))), 'ひき算を、もう一度ていねいにしてみよう'],
          ]),
        ],
        why: whyLine(5),
      });
    else b.add(eq('外角の和', '360°'), { label: '外角の和を使う', goal: '何角形でも決まっている和を使う', desc: '正多角形の外角は、ぜんぶ等しい。そして、たすといつも $360°$', quiz: quiz('外角の和は、何度？', '$360°$', [['$180°$', '$180°$ は、三角形の**内角**の和だよ'], ['角の数で変わる', '内角の和は変わるけれど、外角の和はどうだったかな？']]), why: whyWalk(6, '六角形の例。') });
    const n = 360 / E;
    return count(b, bd, e, { inV: dg(qsub(Q(180), e)), check: Number.isInteger(n) ? `${reg(n)}の内角の和は ${M(`${inSum(n)}°`)}。${M(`${inSum(n)}°÷${n}=${dg(inOf(n))}`)} で、1つの内角は ${M(dg(inOf(n)))}、外角は ${M(dg(outOf(n)))}` : '' });
  },
  make(t) {
    const a = t.pick(['sum', 'in', 'out', 'in']);
    if (a === 'sum') return vals('find', [180 * t.ri(3, 14)], ['sum']);
    const n = t.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36]);
    return vals('find', [a === 'in' ? inOf(n) : outOf(n)], [a]);
  },
};

/* ======== 内角と外角の比 ======== */

/** 図に書く「4つ分」「12個分」 */
const parts = (n: number): string => `${n}"${tu(n).slice(`${n}`.length)}分"`;
export const ratio: Sub<{ a: number; b: number }> = {
  kind: {
    k: 'ratio',
    name: '内角と外角の比',
    group: '何角形かを求める',
    sub: '1つの内角と外角の比から',
    form: '1つの内角と外角の比が\n{0} : {1} の正多角形は？',
    f: [gonField('内角の比'), gonField('外角の比')],
    ex: [vals('ratio', [4, 1]), vals('ratio', [3, 2]), vals('ratio', [7, 2])],
    note: '「内角が外角の 4 倍」なら、4 : 1 と入れる',
  },
  read(v) {
    const a = rInt(v.f[0], '内角の比', { pos: true, max: 200 }),
      b = rInt(v.f[1], '外角の比', { pos: true, max: 200 });
    if ((2 * (a + b)) / b > 100) throw new UserError('この比だと、100 をこえる角の数になります。内角の比を、もっと小さくしてください');
    return { a, b };
  },
  fig: ({ a, b }) => angleScene(corner({ e: (180 * b) / (a + b), inV: parts(a), outV: parts(b), alt: `正多角形の1つの頂点のまわり。内角と外角の比が ${a}対${b}` })),
  text: ({ a, b }) => `内角と外角の比が ${a}：${b} の正多角形`,
  ask: ({ a, b }) => ({ text: `1つの内角と外角の大きさの比が ${M(`${a}:${b}`)} である正多角形は、正何角形？` }),
  start: () => '正何角形かを求める',
  solve({ a, b: c }) {
    const b = steps(),
      bd = new Board(),
      one = Q(180, a + c),
      e = Q(180 * c, a + c),
      E = num(e);
    const f = (inV: string, outV: string): FigSpec => corner({ e: E, inV, outV, alt: `正多角形の1つの頂点のまわり。内角と外角の比が ${a}対${c}` });
    b.start(eq(`${IN}:${OUT}`, `#a{${a}}:#c{${c}}`), { label: '問題の図', goal: '正何角形かを求める', desc: `内角を ${tu(a)}分、外角を ${tu(c)}分と見る${rough(E)}`, ...bd.show(f(parts(a), parts(c))) });
    b.group({
      label: '1つ分を求める',
      goal: '一直線の 180° を、比で分ける',
      desc: `内角と外角で一直線。$180°$ は、${tu(a + c)}分`,
      quiz: chooseVal('1つ分の角を求める式は？', `$180°÷(${a}+${c})$`, [
        [`$360°÷(${a}+${c})$`, '1つの頂点の内角と外角は、合わせて何度かな？'],
        a !== c && [`$180°÷${Math.max(a, c)}$`, '内角と外角の**両方**で一直線。合わせて、いくつ分になる？'],
        a - c > 1 && a !== 3 * c && [`$180°÷(${a}-${c})$`, '合わせていくつ分か、だから、たすのかな、ひくのかな？'],
      ]),
    });
    b.step(eq('"1つ分"', `180°÷(${a}+${c})`), { label: '合わせていくつ分か', desc: `一直線の $180°$ が、${tu(a + c)}分`, why: whyLine(5) });
    b.step(eq('"1つ分"', dg(one)), { label: 'わり算をする', desc: M(`180°÷${a + c}=${dg(one)}`) });
    b.add(eq(OUT, c === 1 ? dg(e) : `${dg(one)}×${c}=${dg(e)}`), {
      label: '外角を求める',
      goal: '1つの外角の大きさを出す',
      desc: c === 1 ? `外角は 1つ分だから、${M(dg(e))}` : `外角は ${tu(c)}分だから、${M(`${dg(one)}×${c}=${dg(e)}`)}`,
      ...bd.show(f(dg(qsub(Q(180), e)), dg(e))),
      quiz: chooseVal('1つの外角の大きさは？', M(dg(e)), [
        [M(dg(qsub(Q(180), e))), `それは、${tu(a)}分の**内角**のほうだよ`],
        c > 1 && [M(dg(one)), `それは 1つ分。外角は ${tu(c)}分だよ`],
        [M(dg(Q(360 * c, a + c))), '$180°$ を分けた 1つ分から考えよう'],
        [M(dg(qadd(e, Q(10)))), '1つ分の大きさを、もう一度たしかめよう'],
      ]),
    });
    const n = 360 / E;
    return count(b, bd, e, { inV: dg(qsub(Q(180), e)), check: Number.isInteger(n) ? `${reg(n)}の1つの内角は ${M(dg(inOf(n)))}、外角は ${M(dg(outOf(n)))}。比は ${M(`${dg(inOf(n))}:${dg(outOf(n))}=${a}:${c}`)}` : '' });
  },
  make(t) {
    /* 内角：外角 ＝ (n−2)：2 */
    const n = t.pick([5, 6, 7, 8, 9, 10, 12, 14, 15, 16, 18, 20]);
    return n % 2 ? vals('ratio', [n - 2, 2]) : vals('ratio', [(n - 2) / 2, 1]);
  },
};

/* ======== 内角と外角の差 ======== */

export const diff: Sub<{ d: Rat }> = {
  kind: {
    k: 'diff',
    name: '内角と外角の差',
    group: '何角形かを求める',
    sub: '外角を x とおいて方程式で',
    form: '1つの内角が、1つの外角より\n{0}° 大きい正多角形は？',
    f: [angField('差')],
    ex: [vals('diff', [100]), vals('diff', [60]), vals('diff', [132])],
    note: '外角を $x°$ として、方程式を作る',
  },
  read(v) {
    const d = rNum(v.f[0], '差', { noFrac: true });
    if (num(d) < 0) throw new UserError('差は、0° 以上の角にしてください（内角のほうが小さいのは、正三角形だけです）');
    if (num(d) >= 180) throw new UserError('差は、180° より小さくしてください（内角も外角も、180° より小さいため）');
    if (num(d) > 172.8) throw new UserError('差は、172.8° までにしてください（それより大きいと、100 をこえる角の数になります）');
    if (10 % d.d) throw new UserError('差は、小数第1位までにしてください');
    return { d };
  },
  fig: ({ d }) => angleScene(corner({ e: (180 - num(d)) / 2, inV: num(d) ? `x+${nMx(d, true)}` : 'x', outV: 'x', alt: `正多角形の1つの頂点のまわり。内角は外角より ${dt(d)} 大きい` })),
  text: ({ d }) => `内角が外角より ${dt(d)} 大きい正多角形`,
  ask: ({ d }) => ({ text: num(d) ? `1つの内角が、1つの外角より ${M(dg(d))} 大きい正多角形は、正何角形？` : '1つの内角と、1つの外角が等しい正多角形は、正何角形？' }),
  start: () => '正何角形かを求める',
  solve({ d }) {
    const b = steps(),
      bd = new Board(),
      e = Q(180 * d.d - d.n, 2 * d.d),
      D = nMx(d, true);
    const f = (inV: string, outV: string): FigSpec => corner({ e: num(e), inV, outV, alt: `正多角形の1つの頂点のまわり。内角は外角より ${dt(d)} 大きい` });
    const inX = num(d) ? `x+${D}` : 'x';
    b.start(eq(OUT, '#c{x°}'), { label: '文字でおく', goal: '正何角形かを求める', desc: `1つの外角を $x°$ とすると、内角は ${M(num(d) ? `(${inX})°` : 'x°')}${rough(num(e))}`, ...bd.show(f(inX, 'x')) });
    const E = new LinEq(num(d) ? `x+x+${D}` : 'x+x', '180');
    b.add(E.line(), {
      label: '方程式を作る',
      goal: '内角と外角の関係を、式にする',
      desc: '内角と外角を合わせると、一直線で $180°$（式では ° を省いて書く）',
      quiz: chooseVal('どんな方程式ができる？', `$x+${num(d) ? `(${inX})` : 'x'}=180$`, [
        [`$x+${num(d) ? `(${inX})` : 'x'}=360$`, '1つの頂点の、内角と外角の和だよ。合わせると、どんな形？'],
        num(d) > 0 && [`$x+${D}=180$`, `${M(inX)} は内角だけ。外角の $x$ も、たそう`],
        [`$${num(d) ? `(${inX})` : '2x'}-x=180$`, '合わせて一直線になるから、たすのかな、ひくのかな？'],
      ]),
      why: whyLine(5),
    });
    E.solve(b, { fold: '方程式を解く', goal: '外角 x の大きさを求める', fig: (done) => (done ? bd.show(f(dg(qsub(Q(180), e)), dg(e))) : null) });
    const n = 360 / num(e);
    return count(b, bd, e, { inV: dg(qsub(Q(180), e)), check: Number.isInteger(n) ? `${reg(n)}の1つの内角は ${M(dg(inOf(n)))}、外角は ${M(dg(outOf(n)))}。差は ${M(`${dg(inOf(n))}-${dg(outOf(n))}=${dg(d)}`)}` : '' });
  },
  /* 正 n 角形では、内角 − 外角 ＝ 180° − 720°÷n */
  make: (t) => vals('diff', [180 - 720 / t.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36])]),
};

/* ======== しきつめ ======== */

/** 点 O のまわりに、正 n 角形を k こならべた図。gap は、すきま（か重なり）の角に印をつける */
export function tileFig(n: number, k: number, o: { gap?: string; ang?: string; h?: number } = {}): FigSpec {
  const h = o.h ?? 226,
    a = num(inOf(n)),
    full = Math.floor(360 / a + 1e-9);
  /* 図の大きさは、ならべられるだけならべたときに合わせる（ならべている間に、大きさが変わらないように） */
  const from = n === 4 ? 0 : n === 6 ? 30 : -90 + ((360 - full * a) % 360) / 2;
  const one = (i: number): P2[] => {
    let p: P2 = [0, 0],
      d = from + a * i;
    return Array.from({ length: n }, () => {
      const q = p;
      p = polar(p, 1, d);
      d += 360 / n;
      return q;
    });
  };
  const f = fitFn(Array.from({ length: full }, (_, i) => one(i)).flat(), { x0: 26, y0: 12, x1: 317, y1: h - 12 }, 74);
  const O = f([0, 0]),
    side = f([1, 0])[0] - O[0];
  const r = Math.max(15, Math.min(24, side * 0.42));
  return {
    h,
    back: Array.from({ length: k }, (_, i) => poly(`g${i}`, one(i).map(f), { pen: CYC[i % 4], fill: 0.2, w: 2 })),
    lines: [],
    angs: [
      ...Array.from({ length: k }, (_, i): AngSpec => an(`a${i}`, dirW(O, from + a * i, from + a * (i + 1)), i === 0 || k <= 3 ? (o.ang ?? '') : '', CYC[i % 4], { r, fill: 0.5 })),
      ...(o.gap !== undefined ? [an('gap', dirW(O, from + a * full, from + 360), o.gap, 'e', { r: r + 14, hot: true, fill: 0.35 })] : []),
    ],
    els: [dotp('O', O, { pen: 'k', r: 4.5 })],
    alt: `1つの点のまわりに、${reg(n)}を ${tu(k)}ならべた図${o.gap !== undefined ? '。すきまがある' : ''}`,
  };
}
const whyRound = (): ReturnType<typeof why> =>
  why(
    'なぜ、360° になればよいの？',
    '1つの頂点のまわりは、1周で $360°$。角をならべて**ちょうど** $360°$ になれば、すきまも重なりもなく、しきつめられる。',
    [
      { play: [6, 4, 3].map((n) => angleScene(tileFig(n, Math.round(360 / num(inOf(n))), { ang: dg(inOf(n)), h: 176 }))), note: '正六角形は 3つ、正方形は 4つ、正三角形は 6つで、ちょうど1周' },
      { text: 'しきつめられる正多角形は、この**3種類だけ**。はちの巣は、正六角形がならんだ形。すきまがなく、少ない材料で広い部屋が作れる。' },
    ],
    '正五角形は、1つの内角が $108°$。3つで $324°$、4つで $432°$。ちょうど $360°$ にはならない。',
  );
export const tile: Sub<{ n: number }> = {
  kind: {
    k: 'tile',
    name: 'しきつめ',
    group: '正多角形',
    sub: 'すきまなくならべられるか',
    form: '正 {0} 角形だけで、すきまなく\nしきつめられる？',
    f: [gonField('角の数')],
    ex: [vals('tile', [6]), vals('tile', [5]), vals('tile', [3]), vals('tile', [8])],
    note: '同じ大きさの正多角形を、頂点どうしが集まるようにならべる。3 から 12 まで',
  },
  read: (v) => ({ n: rGon(v, 0, '角の数', 12, '角の数は、12 までにしてください（正六角形より角が多いと、どれも同じわけで、しきつめられません）') }),
  fig: ({ n }) => angleScene(tileFig(n, 1)),
  text: ({ n }) => `${reg(n)}で、しきつめられる？`,
  ask: ({ n }) => ({ text: `同じ大きさの **${reg(n)}** だけをならべて、平らな面を**すきまなく、重ならないように**しきつめられる？` }),
  start: () => '1つの点のまわりに、すきまなく集まるかを調べる',
  solve({ n }) {
    const b = steps(),
      bd = new Board(),
      i = inOf(n),
      e = outOf(n),
      q = Q(360 * i.d, i.n),
      ok = qint(q),
      full = Math.floor(num(q) + 1e-9),
      used = Q(i.n * full, i.d);
    const Ok = 'しきつめられる',
      Ng = 'しきつめられない';
    b.start(eq('頂点に集まる角', '"？"'), { label: '問題の図', goal: '1つの点のまわりを調べる', desc: `${reg(n)}の頂点を、点（●）に集めていく`, ...bd.show(tileFig(n, 1)) });
    b.group({ label: '1つの内角を求める', goal: `${reg(n)}の1つの内角を出す`, desc: `外角は ${M(`360°÷${n}=${dg(e)}`)}。内角は ${M(`180°-${dg(e)}=${dg(i)}`)}` });
    b.step(eq(OUT, `360°÷${n}=${dg(e)}`), { label: '1つの外角', desc: `外角の和 $360°$ を、${tu(n)}に等しく分ける`, why: whyEach(n) });
    b.step(eq(IN, `180°-${dg(e)}=${dg(i)}`), { label: '1つの内角', desc: `となりの外角と合わせて、一直線${about(i)}`, ...bd.show(tileFig(n, 1, { ang: dg(i) })), why: whyFast(n) });
    b.ask(
      chooseVal(`${reg(n)}の1つの内角は？`, M(dg(i)), [
        [M(dg(e)), 'それは**外角**のほうだよ'],
        [M(dg(inSum(n))), 'それは、内角ぜんぶの和だよ'],
        [M(dg(qsub(i, Q(10)))), '外角を求めてから、$180°$ からひいてみよう'],
      ]),
    );
    b.add(eq('ならべる数', `360°÷${dg(i)}${ok ? `=${full}` : `=${nMx(q, true)}`}`), {
      label: '1周にいくつ入るか',
      goal: '360° が、内角でわり切れるかを調べる',
      desc: ok ? `わり切れて ${M(`${full}`)}。1つの点に、ちょうど ${tu(full)}集まる` : `整数にならない。${tu(full)}ならべると ${M(dg(used))} で、すきまが ${M(`#e{${dg(qsub(Q(360), used))}}`)} できる`,
      ...bd.show(tileFig(n, full, { ang: dg(i), ...(ok ? {} : { gap: dg(qsub(Q(360), used)) }) })),
      ms: 2400,
      quiz: quiz('しきつめられるかどうかは、何で決まる？', '1つの内角で、$360°$ がわり切れるか', [
        ['1つの外角で、$360°$ がわり切れるか', '正多角形の外角なら、いつもわり切れる。点のまわりに集まるのは、内角と外角のどちら？'],
        ['内角の和が、$360°$ より大きいか', '1つの点に集まるのは、1つの図形の角ぜんぶではなくて、となりあう図形の角**1つずつ**だよ'],
      ]),
      why: whyRound(),
    });
    b.add(ctr(ok ? Ok : Ng), {
      label: '答えを決める',
      goal: 'すきまも重なりもないかで、答えを決める',
      desc: ok ? `${tu(full)}の角で、ちょうど $360°$。すきまも重なりもない` : `${tu(full)}では、すきまができる。${tu(full + 1)}では、重なってしまう`,
      quiz: quiz(`${reg(n)}だけで、しきつめられる？`, ok ? Ok : Ng, [ok ? [Ng, `${M(`${dg(i)}×${full}`)} は、何度になる？`] : [Ok, `${M(dg(i))} の角をいくつならべても、ちょうど $360°$ にならないよ`]]),
    });
    return b.done({ answer: ok ? `${Ok}（1つの点に ${tu(full)}ずつ集まる）` : Ng, check: ok ? `${M(`${dg(i)}×${full}=360°`)}。ちょうど1周` : `${M(`${dg(i)}×${full}=${dg(used)}`)}、${M(`${dg(i)}×${full + 1}=${dg(Q(i.n * (full + 1), i.d))}`)}。どちらも $360°$ にならない`, doneGoal: '1つの点のまわりを調べた' });
  },
  make: (t) => vals('tile', [t.pick([3, 4, 5, 5, 6, 6, 8, 9, 10, 12])]),
};
