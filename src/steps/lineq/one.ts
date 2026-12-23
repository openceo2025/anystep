/* 傾き・切片と、1つの点から直線の式を求める。
 *   sp  … 傾き（変化の割合）と1点
 *   ip  … 切片と1点
 *   par … 平行な直線と1点
 *   inc … 増え方（x が□増えると y が□増える）と、1組の x、y */
import { Q0, Q1, qabs, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx, qnum, sMx } from '../../math/num.ts';
import { Cvs, EQ, NUM, alt, eqMx, isOn, lnMx, pMxy, pPen, pt, rEqn, rPt, rQ, slopeAt, subLine, tPt, txtN, updn, vert, xy, yAt, type Eqn, type Ln, type Mod, type Pt } from './base.ts';
import { findA, findB, toY } from './hands.ts';
import { whyHoriz, whyPar, whySlope, whyVert } from './whys.ts';

/** 切片が、図にできない大きさになるときは断る */
export function okLn(l: Ln): void {
  if (l.h) return;
  if (l.b.d > 60 || l.a.d > 60) throw new UserError('答えの式が、こみいった分数になります。点や傾きの数を見直してください');
  if (Math.abs(qnum(l.b)) > 1000) throw new UserError('切片が 1000 をこえてしまいます。もう少し小さい数にしてください');
}
/** 傾きが分かっている問題の図 */
const cvsB = (l: Ln, p: Pt, more: Partial<ConstructorParameters<typeof Cvs>[0]> = {}): Cvs =>
  new Cvs({ pts: { P: { p }, ...(p[0].n ? { b0: { p: pt(0, l.b), pen: 'd' as const, v: nMx(l.b), soft: true } } : {}) }, lines: { f: l }, guides: ['P'], ...more });
/** 点を代入して、式が成り立つかを確かめる文 */
export const checkP = (l: Ln, p: Pt): string => `$x=${nMx(p[0])}$ を入れると、$y=${subLine(l, p[0])}$。点 $${pMxy(p)}$ を、ちゃんと通っている！`;

/** 傾きが 0 のとき */
function flat(b: Builder, C: Cvs, p: Pt): void {
  b.add(eq('y', `0×x+b`), {
    label: '傾き 0 の意味を考える',
    goal: '傾きが 0 の直線は、どんな直線かを考える',
    desc: '右へいくら進んでも、上がりも下がりもしない。$x$ 軸に平行な、平らな直線',
    fig: C.scene([...C.parallels(Q0, p[1]), ...C.dot('P')], '平らな直線が何本もある図'),
    why: whyHoriz(p[1]),
    fresh: true,
  });
  b.add(eq('y', nMx(p[1])), {
    label: '直線の式を書く',
    goal: 'どの高さの、平らな直線かを決める',
    desc: `点 $${pMxy(p)}$ を通るので、どこでも $y$ は $#c{${nMx(p[1])}}$`,
    fig: C.scene([...C.line('f', { name: `y=${nMx(p[1])}` }), ...C.dot('P')], `y＝${alt(nMx(p[1]))} の、平らな直線`),
    fresh: true,
    quiz: choose('この直線の式は、どれ？', `$y=${nMx(p[1])}$`, [
      [`$x=${nMx(p[0])}$`, 'それは、たての直線の式だよ'],
      !qeq(p[0], p[1]) && [`$y=${nMx(p[0])}$`, '高さを決めるのは、$y$ 座標のほうだよ'],
      [`$y=x${p[1].n ? sMx(p[1]) : '+1'}$`, '傾きが $0$ だと、$x$ の項はなくなるよ'],
    ]),
  });
}

/* ---- 傾きと1点（sp） ---- */

interface Sp {
  k: 'sp';
  a: Rat;
  p: Pt;
  w: 's' | 'r';
}
export const spMod: Mod<Sp> = {
  kind: {
    k: 'sp',
    name: '傾きと1点',
    group: '直線の式を求める',
    sub: '変化の割合と x、y の値も',
    form: '{a} が {0} で、\n点（{1}，{2}）を通る直線の式',
    f: [
      { name: '傾き', ...NUM },
      { name: '点の x 座標', ...NUM },
      { name: '点の y 座標', ...NUM },
    ],
    o: [
      {
        name: '分かっているもの',
        items: [
          { v: 's', t: '傾き' },
          { v: 'r', t: '変化の割合' },
        ],
      },
    ],
    ex: [vals('sp', [3, 2, 5], ['s']), vals('sp', ['-2', '-1', 7], ['r']), vals('sp', ['[2/3]', 6, 1], ['s']), vals('sp', ['-[1/2]', 4, 0], ['s'])],
    note: '分数も入れられる。小数は、分数になおして解く',
    preview: (v) => {
      const p = tryPt(v.f[1], v.f[2]);
      return p ? new Cvs({ pts: { P: { p } } }).scene(new Cvs({ pts: { P: { p } } }).dot('P'), `点 ${alt(pMxy(p))}`) : null;
    },
  },
  read(v) {
    const w = rOpt(v, 0, ['s', 'r'] as const);
    const zero = rQ(v.f[0], '傾き', 50);
    if (w === 'r' && !zero.n) throw new UserError('変化の割合が 0 だと、y が変わらないので、一次関数になりません。0 でない数にしてください');
    const q: Sp = { k: 'sp', a: rQ(v.f[0], w === 's' ? '傾き' : '変化の割合', 50), p: rPt(v, 1), w };
    okLn(slopeAt(q.a, q.p));
    return q;
  },
  text: (q) => `${q.w === 's' ? '傾き' : '変化の割合'} ${txtN(q.a)}、点${tPt(q.p)} を通る直線`,
  ask: (q) =>
    q.w === 's'
      ? { text: `傾きが $${nMx(q.a)}$ で、点 $${pMxy(q.p)}$ を通る直線の式を求めよう。` }
      : { text: `$y$ は $x$ の一次関数で、変化の割合が $${nMx(q.a)}$、$x=${nMx(q.p[0])}$ のとき $y=${nMx(q.p[1])}$ である。この一次関数の式を求めよう。` },
  start: () => '直線の式 y＝ax＋b を求める',
  solve(q) {
    const { a, p, w } = q,
      l = slopeAt(a, p),
      C = cvsB(l, p),
      b = steps(),
      word = w === 's' ? '傾き' : '変化の割合';
    const fig = C.scene(C.dot('P', { hot: true }), `座標平面と、点 ${alt(pMxy(p))}`);
    b.start(w === 's' ? [ctr(`"傾き"=#c{${nMx(a)}}`), ctr(`"点"${pPen(p)}"を通る"`)] : [ctr(`"変化の割合"=#c{${nMx(a)}}`), ctr(`x=#b{${nMx(p[0])}}" のとき "y=#c{${nMx(p[1])}}`)], {
      label: '分かっていること',
      goal: '直線の式 y＝ax＋b を求める',
      desc: w === 's' ? `傾きと、通る点が1つ分かっている。$y=ax+b$ の $a$ と $b$ を決めよう` : `変化の割合と、$x$、$y$ の1組が分かっている。これは、グラフが点 $${pMxy(p)}$ を通ることと同じ`,
      fig,
    });
    if (!a.n) flat(b, C, p);
    else findB(b, l, 'P', C, { word });
    return b.done({ answer: `$${lnMx(l)}$`, check: a.n ? checkP(l, p) : `$x$ が $${nMx(p[0])}$ のときも $y=${nMx(p[1])}$。点 $${pMxy(p)}$ を、ちゃんと通っている！`, doneGoal: '直線の式が求められた！' });
  },
};
/** 打っているとちゅうの点（読めなければ null） */
export function tryPt(x: Parameters<typeof rQ>[0], y: Parameters<typeof rQ>[0]): Pt | null {
  try {
    return [rQ(x, 'x'), rQ(y, 'y')];
  } catch {
    return null;
  }
}

/* ---- 切片と1点（ip） ---- */

interface Ip {
  k: 'ip';
  c: Rat;
  p: Pt;
}
export const ipMod: Mod<Ip> = {
  kind: {
    k: 'ip',
    name: '切片と1点',
    group: '直線の式を求める',
    sub: 'y 軸と交わる所が分かる',
    form: '切片が {0} で、\n点（{1}，{2}）を通る直線の式',
    f: [
      { name: '切片', ...NUM },
      { name: '点の x 座標', ...NUM },
      { name: '点の y 座標', ...NUM },
    ],
    ex: [vals('ip', [4, 3, 10]), vals('ip', ['-1', 2, '-7']), vals('ip', [3, 4, 5])],
    preview: (v) => {
      const p = tryPt(v.f[1], v.f[2]);
      if (!p) return null;
      const C = new Cvs({ pts: { P: { p } } });
      return C.scene(C.dot('P'), `点 ${alt(pMxy(p))}`);
    },
  },
  read(v) {
    const c = rQ(v.f[0], '切片'),
      p = rPt(v, 1);
    if (!p[0].n) throw new UserError(qeq(c, p[1]) ? 'この点は y 軸の上にあって、切片と同じ場所です。直線が1本に決まらないので、x 座標が 0 でない点にしてください' : `x 座標が 0 の点は y 軸の上にあるので、切片が ${txtN(p[1])} になってしまいます。x 座標が 0 でない点にしてください`);
    const l: Ln = { a: qdiv({ n: p[1].n * c.d - c.n * p[1].d, d: p[1].d * c.d }, p[0]), b: c };
    okLn(l);
    return { k: 'ip', c, p };
  },
  text: (q) => `切片 ${txtN(q.c)}、点${tPt(q.p)} を通る直線`,
  ask: (q) => ({ text: `切片が $${nMx(q.c)}$ で、点 $${pMxy(q.p)}$ を通る直線の式を求めよう。` }),
  start: () => '直線の式 y＝ax＋b を求める',
  solve({ c, p }) {
    const O = pt(0, c),
      l: Ln = { a: qdiv({ n: p[1].n * c.d - c.n * p[1].d, d: p[1].d * c.d }, p[0]), b: c };
    const neg = p[0].n < 0;
    const C = new Cvs({ pts: { P: { p }, b0: { p: O, pen: 'd', v: nMx(c) } }, lines: { f: l }, stairs: { s: neg ? { from: p, to: O } : { from: O, to: p } }, guides: ['P'] });
    const b = steps();
    b.start([ctr(`"切片"=#d{${nMx(c)}}`), ctr(`"点"${pPen(p)}"を通る"`)], {
      label: '分かっていること',
      goal: '直線の式 y＝ax＋b を求める',
      desc: `切片は、直線が $y$ 軸と交わる所の $y$ 座標。$y=ax+b$ の $b$ が、もう分かっている`,
      fig: C.scene([...C.dot('b0', { hot: true }), ...C.dot('P')], `y 軸の上の ${alt(nMx(c))} と、点 ${alt(pMxy(p))}`),
    });
    findA(b, l, 'P', C);
    const dx = neg ? qneg(p[0]) : p[0],
      dy = qmul(l.a, dx);
    return b.done({
      answer: `$${lnMx(l)}$`,
      check: `図で見ると、${neg ? '点から切片まで' : '切片から点まで'}、右へ $${nMx(dx)}$、${dy.n ? updn(dy) : '高さは同じ'}。傾きは $[${nMx(dy)}/${nMx(dx)}]${dx.d === 1 && dy.d === 1 && l.a.d === dx.n && l.a.n === dy.n ? '' : `=${nMx(l.a)}`}$ で、合っている！`,
      doneGoal: '直線の式が求められた！',
    });
  },
};

/* ---- 平行な直線と1点（par） ---- */

interface Par {
  k: 'par';
  e: Eqn;
  p: Pt;
}
export const parMod: Mod<Par> = {
  kind: {
    k: 'par',
    name: '平行な直線と1点',
    group: '直線の式を求める',
    sub: '平行なら、傾きが同じ',
    form: '直線 {0} に平行で、\n点（{1}，{2}）を通る直線の式',
    f: [
      { name: '直線の式', ...EQ },
      { name: '点の x 座標', ...NUM },
      { name: '点の y 座標', ...NUM },
    ],
    ex: [vals('par', ['y=2x+3', 1, '-4']), vals('par', ['y=-3x+1', 2, '-1']), vals('par', ['2x+3y=6', 3, 1])],
    note: '式は $y=2x+3$ や $2x+3y=6$ のように、「＝」のある形で入れる',
  },
  read(v) {
    const e = rEqn(v.f[0], '直線の式'),
      p = rPt(v, 1);
    if (isOn(e.ln, p)) throw new UserError(`点 ${tPt(p)} は、もとの直線の上にあります。平行な別の直線にならないので、ちがう点にしてください`);
    if (!e.ln.h) okLn(slopeAt(e.ln.a, p));
    return { k: 'par', e, p };
  },
  text: (q) => `${alt(eqMx(q.e))} に平行で、点${tPt(q.p)} を通る直線`.replace(/(\d+)分の(\d+)/g, '$2/$1'),
  ask: (q) => ({ text: `直線 $${eqMx(q.e)}$ に平行で、点 $${pMxy(q.p)}$ を通る直線の式を求めよう。` }),
  start: () => '平行な直線の式を求める',
  solve({ e, p }) {
    const m = e.ln,
      b = steps();
    const l: Ln = m.h ? vert(p[0]) : slopeAt(m.a, p);
    const C = new Cvs({ pts: { P: { p }, ...(p[0].n && !m.h && m.a.n ? { b0: { p: pt(0, l.b), pen: 'd' as const, v: nMx(l.b), soft: true } } : {}) }, lines: { f: l, m }, guides: ['P'], see: [m.h ? xy([m.h, Q0]) : xy(pt(0, m.b))] });
    const base = (): ReturnType<Cvs['line']> => C.line('m', { pen: 'g', w: 2.2, name: '"もとの直線"', low: true });
    b.start([ctr(`"直線 "${eqMx(e)}" に平行"`), ctr(`"点"${pPen(p)}"を通る"`)], {
      label: '分かっていること',
      goal: '平行な直線の式を求める',
      desc: '灰色が、もとの直線。これに平行で、赤い点を通る直線をさがす',
      fig: C.scene([...base(), ...C.dot('P', { hot: true })], `${alt(eqMx(e))} の直線と、点 ${alt(pMxy(p))}`),
    });
    if (m.h || !m.a.n) {
      const k = m.h ? nMx(p[0]) : nMx(p[1]);
      b.add(say(m.h ? 'もとの直線は、$y$ 軸に平行（たての直線）' : 'もとの直線は、$x$ 軸に平行（よこの直線）'), {
        label: 'もとの直線の向きを見る',
        goal: 'もとの直線が、どんな向きかを見る',
        desc: m.h ? `$${eqMx(e)}$ は、$x$ がいつも同じ数。だから、平行な直線も、たての直線` : `$${eqMx(e)}$ は、$y$ がいつも同じ数。だから、平行な直線も、よこの直線`,
        why: m.h ? whyVert(m.h) : whyHoriz(m.b),
        fresh: true,
      });
      b.add(eq(m.h ? '#b{x}' : '#c{y}', k), {
        label: '直線の式を書く',
        goal: '点を通る直線の式を書く',
        desc: `点 $${pMxy(p)}$ を通るので、どこでも $${m.h ? 'x' : 'y'}=${k}$`,
        fig: C.scene([...base(), ...C.line('f', { name: lnMx(l) }), ...C.dot('P')], `${alt(lnMx(l))} の直線`),
        fresh: true,
        quiz: choose('この直線の式は、どれ？', `$${lnMx(l)}$`, [
          [m.h ? `$y=${nMx(p[1])}$` : `$x=${nMx(p[0])}$`, m.h ? 'それは、よこの直線だよ' : 'それは、たての直線だよ'],
          !qeq(p[0], p[1]) && [m.h ? `$x=${nMx(p[1])}$` : `$y=${nMx(p[0])}$`, '点の、どちらの座標を使うかな'],
        ]),
      });
      return b.done({ answer: `$${lnMx(l)}$`, check: `点 $${pMxy(p)}$ の $${m.h ? 'x' : 'y'}$ 座標は $${k}$。式に合っている！`, doneGoal: '平行な直線の式が求められた！' });
    }
    toY(b, e, { goal: 'もとの直線の傾きを読むために、y＝ax＋b にする' });
    b.add(ctr(`"傾き"=#c{${nMx(m.a)}}`), {
      label: '傾きを読む',
      goal: '平行な直線の傾きを決める',
      desc: `平行な直線は、傾きが等しい。もとの直線の傾きが $#c{${nMx(m.a)}}$ なので、求める直線も $#c{${nMx(m.a)}}$`,
      why: whyPar(m, p),
      fresh: true,
      quiz: choose('求める直線の傾きは、いくつ？', `$${nMx(m.a)}$`, [
        m.b.n !== 0 && [`$${nMx(m.b)}$`, 'それは切片。平行のとき同じになるのは、$x$ の前の数だよ'],
        [`$${nMx(qneg(m.a))}$`, '符号も同じ。向きが同じ直線だよ'],
        Math.abs(m.a.n) !== m.a.d && [`$${nMx(qdiv(Q1, m.a))}$`, 'もとの直線の、$x$ の前の数を見よう'],
        ['この問題だけでは分からない', '「平行」が、大事なヒントだよ'],
      ]),
    });
    findB(b, l, 'P', C, { base, askForm: false, whyForm: why('切片は、もとの直線と同じではないの？', `平行な直線は、傾きは同じでも、**高さがちがう**。だから、切片は $${nMx(m.b)}$ とは別の数になる。`, [{ fig: C.scene([...C.line('m', { pen: 'g' }), ...C.line('f'), ...C.dot('P')], '上下にずれた、平行な2本の直線'), note: '切片まで同じなら、同じ直線になってしまう' }]) });
    return b.done({ answer: `$${lnMx(l)}$`, check: `傾きは、もとの直線と同じ $${nMx(m.a)}$。${checkP(l, p)}`, doneGoal: '平行な直線の式が求められた！' });
  },
};

/* ---- 増え方と、1組の x、y（inc） ---- */

interface Inc {
  k: 'inc';
  dx: Rat;
  dy: Rat;
  p: Pt;
}
/** 教科書の問題文と同じように、「−6 増加」ではなく「6 減少」と書く */
const moved = (q: Rat): string => `$${nMx(qabs(q))}$ ${q.n < 0 ? '減少' : '増加'}`;
export const incMod: Mod<Inc> = {
  kind: {
    k: 'inc',
    name: '増え方と1組の値',
    group: '直線の式を求める',
    sub: 'x が□増えると y が□増える',
    form: 'x が {0} 増加すると\ny は {1} 増加し、\nx＝{2} のとき y＝{3} の一次関数',
    f: [
      { name: 'x の増加量', ...NUM },
      { name: 'y の増加量', ...NUM },
      { name: 'x の値', ...NUM },
      { name: 'y の値', ...NUM },
    ],
    ex: [vals('inc', [2, 6, 1, 5]), vals('inc', [3, '-6', 2, 1]), vals('inc', [4, 2, 2, 3])],
    note: '減少するときは、$-6$ のように負の数で入れる',
  },
  read(v) {
    const dx = rQ(v.f[0], 'x の増加量'),
      dy = rQ(v.f[1], 'y の増加量');
    if (!dx.n) throw new UserError('x の増加量は、0 でない数にしてください');
    if (!dy.n) throw new UserError('y の増加量が 0 だと、y が変わらないので、一次関数になりません。0 でない数にしてください');
    const p = rPt(v, 2, '');
    okLn(slopeAt(qdiv(dy, dx), p));
    return { k: 'inc', dx, dy, p };
  },
  text: (q) => `xが${txtN(qabs(q.dx))}${q.dx.n < 0 ? '減る' : '増える'}とyが${txtN(qabs(q.dy))}${q.dy.n < 0 ? '減り' : '増え'}、点${tPt(q.p)} を通る`,
  ask: (q) => ({ text: `$y$ は $x$ の一次関数で、$x$ が ${moved(q.dx)}すると $y$ は ${moved(q.dy)}し、$x=${nMx(q.p[0])}$ のとき $y=${nMx(q.p[1])}$ である。この一次関数の式を求めよう。` }),
  start: () => '一次関数の式 y＝ax＋b を求める',
  solve({ dx, dy, p }) {
    const a = qdiv(dy, dx),
      l = slopeAt(a, p),
      to: Pt = [{ ...p[0] }, { ...p[1] }];
    /* 階段は、いつも右へ進む向きにかく */
    const r = dx.n < 0 ? ([qneg(dx), qneg(dy)] as const) : ([dx, dy] as const);
    const end: Pt = [addQ(to[0], r[0]), addQ(to[1], r[1])];
    const C = cvsB(l, p, { stairs: { s: { from: p, to: end } } });
    const b = steps();
    b.start([ctr(`x"が "#b{${nMx(dx)}}" 増える → "y"が "#c{${nMx(dy)}}" 増える"`), ctr(`x=#b{${nMx(p[0])}}" のとき "y=#c{${nMx(p[1])}}`)], {
      label: '分かっていること',
      goal: '一次関数の式 y＝ax＋b を求める',
      desc: `${dy.n < 0 ? `「$${nMx(qabs(dy))}$ 減る」は「$${nMx(dy)}$ 増える」と同じ` : '増え方と、$x$、$y$ の1組が分かっている'}。グラフでは、点 $${pMxy(p)}$ を通ることになる`,
      fig: C.scene(C.dot('P', { hot: true }), `座標平面と、点 ${alt(pMxy(p))}`),
    });
    const easy = dx.d === 1 && dy.d === 1 && a.n === dy.n && a.d === dx.n;
    b.add(eq('#c{a}', `[#c{${nMx(dy)}}/#b{${nMx(dx)}}]${easy ? '' : `=#c{${nMx(a)}}`}`), {
      label: '変化の割合を求める',
      goal: '増え方から、a の値を求める',
      desc: `変化の割合は、$y$ の増加量 ÷ $x$ の増加量。これが $a$ になる`,
      fig: C.scene([...C.stair('s'), ...C.dot('P')], `点から、右へ ${alt(nMx(r[0]))}、たてへ ${alt(sMx(r[1]))} の階段`),
      why: whySlope(p, end),
      fresh: true,
      quiz: choose('$y=ax+b$ の $a$ は、いくつ？', `$${nMx(a)}$`, [
        Math.abs(a.n) !== a.d && [`$${nMx(qdiv(dx, dy))}$`, 'わる順番が逆だよ。$x$ の増加量のほうでわろう'],
        [`$${nMx(dy)}$`, `それは、$x$ が $${nMx(dx)}$ 増えたときの分。$x$ が $1$ 増えたときの分にしよう`],
        [`$${nMx(qneg(a))}$`, '増えているのか減っているのか、符号を見よう'],
        [`$${nMx(p[1])}$`, `それは、$x=${nMx(p[0])}$ のときの $y$ の値だよ`],
      ]),
    });
    findB(b, l, 'P', C, { word: '変化の割合', askForm: false });
    return b.done({ answer: `$${lnMx(l)}$`, check: checkP(l, p), doneGoal: '一次関数の式が求められた！' });
  },
};
const addQ = (u: Rat, v: Rat): Rat => yAt({ a: Q1, b: v }, u);
