/* 立体を切る・紙を折る・面のまん中を結ぶ問題の途中式。
 *
 * どれも「切ったあとの立体を、向きを変えて置きなおす」と、底面と高さが見つかる。
 * 図では、切り取った立体をくるっと回して、直角三角形を下にして置いて見せる。 */
import { byLabel, choose, dbl, eq, half, pi, Q, qadd, qdiv, qeq, qmul, qnum, qsub, qt, seedOf, sq, THIRD, tMul, type Builder, type Fm, type Of, type Qt, type Rat } from './base.ts';
import { CutFig, FoldFig, OctaFig, SlantFig, WedgeFig } from './fcut.ts';
import { rhombHalf } from './fflat.ts';
import { still, type Scene } from './figs.ts';
import { thirdRows, type Out } from './scone.ts';
import { why } from '../../kit/build.ts';
import type { Why } from '../../kit/theme.ts';
import { thirdOf, whyCircle, whyReduce, whyTrap } from './whys.ts';

const cm3 = (f: Fm, v: Rat | Qt): string => `$${f.u(v, 'cm3')}$`;

/** 錐の体積の行（[1/3]×底面積×高さ → 約分 → 答え）。last は、さいごの行の書き方と図 */
function tipRows(b: Builder, f: Fm, L: string, S: Rat, h: Rat, o: { fig: Scene; last: Scene; ans: boolean; ng: ([string, string] | null)[]; title: string; pen: 'd' | 'e' }): Rat {
  const V = qmul(qmul(S, h), THIRD);
  b.group({
    label: `${o.title}の体積`,
    goal: `底面積と高さから、${o.title}の体積を求める`,
    desc: `$[1/3]×${f.n(S)}×${f.n(h)}=${f.n(V)}$`,
    quiz: choose(`${o.title}の体積の式は、どれ？`, `$[1/3]×${f.n(S)}×${f.n(h)}$`, [...o.ng, [`$${f.n(S)}×${f.n(h)}$`, 'それは柱の体積だよ。先がとがった立体は、その何分の1だったかな'], [`$[1/2]×${f.n(S)}×${f.n(h)}$`, '半分にするのは、三角形の面積のとき。錐の体積は？']]),
  });
  b.step(eq(L, `[1/3]×#b{${f.n(S)}}×#c{${f.n(h)}}`), { label: '数を入れる', desc: '錐の体積は、同じ底面・高さの柱の $[1/3]$', fig: o.fig, why: whyReduce(f.n(S), f.n(h), 3, thirdOf(f, S, h), f.n(V)) });
  const rows = thirdRows(f, qt(S), h);
  rows.forEach((r, i) => {
    const last = i === rows.length - 1;
    b.step(eq(L, last ? `#${o.pen}{${o.ans ? f.u(V, 'cm3') : f.n(V)}}` : r.m), { label: r.label, desc: last && o.ans ? `${r.desc}。単位は cm³` : r.desc, ...(last ? { fig: o.last } : {}) });
  });
  return V;
}

/** もとの立体から、切り取った分をひく */
function restRows(b: Builder, f: Fm, whole: string, cut: string, W: Rat, V: Rat, o: { rows: { m: string; label: string; desc: string; fig?: Scene; why?: Why }[]; fig: Scene; last: Scene; name?: string }): Rat {
  const R = qsub(W, V),
    nm = o.name ?? '残り',
    body = o.name ?? '残りの立体';
  b.group({ label: `もとの${whole}の体積`, goal: `切る前の#a{${whole}}の体積を求める`, desc: `もとの${whole}は ${cm3(f, W)}` });
  o.rows.forEach((r) => b.step(eq(`#a{${whole}}`, r.m), { label: r.label, desc: r.desc, ...(r.fig ? { fig: r.fig } : {}), ...(r.why ? { why: r.why } : {}) }));
  b.group({
    label: `${nm}の体積を求める`,
    goal: o.name ? `もとの${whole}から、下の${cut}をひく` : 'もとの体積から、切り取った分をひく',
    desc: `$${f.n(W)}-${f.n(V)}=${f.n(R)}$。単位は cm³`,
    quiz: choose(`${body}の体積は、どうやって求める？`, `$${f.n(W)}-${f.n(V)}$`, [
      [`$${f.n(W)}+${f.n(V)}$`, '切り取った分は、なくなっているよ'],
      [`$${f.n(V)}$ のまま`, `それは、切り取った${cut}のほうの体積だよ。きかれているのは${nm}`],
      [`$${f.n(W)}×[1/3]$`, '残った立体は、錐ではないよ。もとの立体から、なくなった分をひこう'],
    ]),
  });
  b.step(eq(nm, `#a{${f.n(W)}}-#d{${f.n(V)}}`), { label: '切り取った分をひく', desc: `もとの${whole}から、${cut}をひく`, fig: o.fig, why: why(`${body}を、直接求めなくていいの？`, 'いい。残りの形は、公式がない複雑な立体。もとの立体と、切り取った立体なら、どちらも公式で求められる。', [{ fig: o.fig, note: `もとの${whole} − 切り取った${cut} ＝ ${nm}` }], '「切り取ったほう」と「残ったほう」の、どちらをきかれているのか、問題文で確かめよう。'), fresh: true });
  b.step(eq(nm, `#e{${f.u(R, 'cm3')}}`), { label: '計算して単位をつける', desc: `$${f.n(W)}-${f.n(V)}=${f.n(R)}$。体積だから、単位は cm³`, fig: o.last });
  return R;
}

/* ---- 直方体・立方体の角を切る ---- */

export function solveCut(b: Builder, p: Of<'cut'>, f: Fm): Out {
  const { a, b: B, h, x, y, z, w } = p;
  const cube = qeq(a, B) && qeq(B, h),
    full = qeq(x, a) && qeq(y, B) && qeq(z, h);
  const name = cube ? '立方体' : '直方体';
  const u = (v: Rat): string => f.u(v);
  const fig = new CutFig(name, { a: qnum(a), b: qnum(B), h: qnum(h), x: qnum(x), y: qnum(y), z: qnum(z) }, { a: u(a), b: u(B), h: u(h), x: u(x), y: u(y), z: u(z) });
  const S = half(qmul(x, y)),
    V = qmul(qmul(S, z), THIRD),
    W = qmul(qmul(a, B), h);
  b.start([], {
    label: '問題の図',
    desc: full ? `${name}を、3つの頂点を通る平面で切る。#e{赤い三角形}が切り口` : `1つの角から $${f.n(x)}$ cm・$${f.n(y)}$ cm・$${f.n(z)}$ cm の3つの点を通る平面で切る`,
    goal: w === 'cut' ? '切り取った三角錐の体積を求める' : '三角錐を切り取った、残りの体積を求める',
    fig: fig.start(),
  });
  if (w === 'rest')
    b.add(eq('残り', `#a{${name}}-#d{三角錐}`), {
      label: '求め方を決める',
      goal: '残りの立体の、求め方を決める',
      desc: `残りは、もとの${name}から、切り取った#d{三角錐}をのぞいた立体`,
      quiz: choose('残りの立体の体積は、どうやって求める？', `#a{${name}} − #d{三角錐}`, [
        ['残りの立体の、底面積×高さ', '残りは、柱の形ではないよ。もとの形から考えよう'],
        [`#a{${name}} ＋ #d{三角錐}`, '切り取った分だけ、小さくなっているよ'],
        [`#a{${name}} の半分`, '見た目で決めずに、切り取った分を計算しよう'],
      ]),
    });
  const tet = fig.tet;
  b.add(eq('三角錐', '[1/3]×#b{底面積}×#c{高さ}'), {
    label: '三角錐を置きなおす',
    goal: '切り取った立体の、底面と高さを見つける',
    desc: '直角三角形の面を下にして置くと、底面と高さが見つかる',
    quiz: choose('この三角錐の#b{底面}を、どの面にすると計算しやすい？', '直角三角形の面', [
      ['切り口の三角形', '切り口の三角形は、高さがどこにも書いていないよ。長さが分かる面をさがそう'],
      [`もとの${name}の底面`, '切り取った三角錐の面から、えらぼう'],
    ]),
    ...fig.take(b.figure!),
    why: why('底面と高さは、どうやってえらぶの？', '三角錐は、どの面を底面にしてもよい。3つの辺が**直角に集まっている角**を使うと、底面と高さがすぐ決まる。', [
      { fig: tet.stand(), note: `#b{直角三角形}を底面にすると、残りの1辺 $${f.n(z)}$ cm が、底面に垂直な#c{高さ}になる` },
      { lines: [eq('いまの底面', `[1/3]×([1/2]×${f.n(x)}×${f.n(y)})×${f.n(z)}=${f.n(V)}`), eq('別の底面', `[1/3]×([1/2]×${f.n(y)}×${f.n(z)})×${f.n(x)}=${f.n(V)}`)], note: 'どの直角三角形を底面にしても、同じ体積になる' },
    ], '切り口の三角形を底面にすると、高さが図に無くて計算できない。'),
  });
  b.group({
    label: '底面積を求める',
    goal: '#b{直角三角形}の面積を求める',
    desc: `$[1/2]×${f.n(x)}×${f.n(y)}=${f.n(S)}$ で、$${f.u(S, 'cm2')}$`,
    quiz: choose('#b{底面積}を求める式は、どれ？', `$[1/2]×${f.n(x)}×${f.n(y)}$`, [
      [`$${f.n(x)}×${f.n(y)}$`, 'それは長方形の面積だよ。底面は、直角三角形'],
      full ? null : [`$[1/2]×${f.n(a)}×${f.n(B)}$`, `それは、もとの${name}の辺の長さだよ。切り取った部分の長さを見よう`],
      [`$${f.n(x)}×${f.n(y)}×${f.n(z)}$`, 'それは直方体の体積だよ。いまは、面の広さを求める'],
      [`$[1/3]×${f.n(x)}×${f.n(y)}$`, '$[1/3]$ は、体積を求めるときにかけるよ'],
    ]),
  });
  b.step(eq('#b{底面積}', `[1/2]×${f.n(x)}×${f.n(y)}`), { label: '底面積の式を書く', desc: '直角をはさむ2つの辺が、底辺と高さになる', fig: tet.face() });
  b.step(eq('#b{底面積}', `#b{${f.n(S)}}`), { label: '底面積を計算する', desc: `$${f.n(x)}×${f.n(y)}=${f.n(qmul(x, y))}$ の半分で、$${f.n(S)}$`, fig: tet.face({ S: f.u(S, 'cm2') }) });
  tipRows(b, f, '三角錐', S, z, { fig: tet.stand({ S: f.u(S, 'cm2') }), last: tet.stand({ V: f.u(V, 'cm3') }), ans: w === 'cut', title: '三角錐', pen: w === 'cut' ? 'e' : 'd', ng: [] });
  const six = `3つの辺が $${f.n(x)}$ cm・$${f.n(y)}$ cm・$${f.n(z)}$ cm の直方体の、ちょうど $[1/6]$ になる。$${f.n(x)}×${f.n(y)}×${f.n(z)}×[1/6]=${f.n(V)}$`;
  if (w === 'cut') return { answer: cm3(f, V), check: `三角錐は、${six} で、同じになった`, doneGoal: '三角錐の体積が求められた！' };
  const R = restRows(b, f, name, '三角錐', W, V, {
    rows: [
      { m: `${f.n(a)}×${f.n(B)}×${f.n(h)}`, label: `${name}の体積の式`, desc: cube ? `1辺が $${f.n(a)}$ cm の立方体` : 'たて×横×高さ', fig: fig.start() },
      { m: `#a{${f.n(W)}}`, label: '計算する', desc: `$${f.n(a)}×${f.n(B)}×${f.n(h)}=${f.n(W)}$` },
    ],
    fig: fig.left(),
    last: fig.left(f.u(R0(W, V), 'cm3')),
  });
  return {
    answer: cm3(f, R),
    check: full ? `三角錐は、もとの${name}のちょうど $[1/6]$ だから、残りは $[5/6]$ になる。$${f.n(W)}×[5/6]=${f.n(R)}$ で、同じになった` : `三角錐は、${six} に、残りの $${f.n(R)}$ をたすと、もとの $${f.n(W)}$ にもどる`,
    doneGoal: '残りの体積が求められた！',
  };
}
const R0 = (a: Rat, b: Rat): Rat => qsub(a, b);

/* ---- 三角柱を、3つの点を通る平面で切る ---- */

export function solveWedge(b: Builder, p: Of<'wedge'>, f: Fm): Out {
  const { a, b: B, H, p: P, q: K, w } = p;
  const u = (v: Rat): string => f.u(v);
  const fig = new WedgeFig({ a: qnum(a), b: qnum(B), H: qnum(H), p: qnum(P), q: qnum(K) }, { a: u(a), b: u(B), H: u(H), p: u(P), q: u(K) });
  const rect = qeq(P, K),
    full = fig.full;
  const S = rect ? qmul(B, P) : half(qmul(qadd(P, K), B)),
    V = qmul(qmul(S, a), THIRD),
    T = half(qmul(a, B)),
    W = qmul(T, H);
  const pts = full ? 'A・E・F' : 'A・P・Q',
    base = full ? 'BCFE' : 'BCQP',
    kind = rect ? (qeq(B, P) ? '正方形' : '長方形') : '台形';
  b.start([], {
    label: '問題の図',
    desc: `角 B が直角の三角柱を、3つの点 ${pts} を通る平面で切る`,
    goal: w === 'cut' ? '切り分けた、下の四角錐の体積を求める' : '切り分けた、上の立体の体積を求める',
    fig: fig.start(),
  });
  if (w === 'rest')
    b.add(eq('上の立体', '#a{三角柱}-#d{四角錐}'), {
      label: '求め方を決める',
      goal: '上の立体の、求め方を決める',
      desc: '下の#d{四角錐}の体積を求めて、もとの#a{三角柱}からひく',
      quiz: choose('上の立体の体積は、どうやって求める？', '#a{三角柱} − #d{下の四角錐}', [
        ['三角柱の半分', '見た目で決めずに、下の立体の体積を計算しよう'],
        ['#a{三角柱} ＋ #d{下の四角錐}', '切り分けると、もとの立体より小さくなるよ'],
        ['#d{下の四角錐} の3倍', '四角錐の3倍になるのは、同じ底面・高さの四角柱だよ'],
      ]),
    });
  b.add(eq('四角錐', '[1/3]×#b{底面積}×#c{高さ}'), {
    label: '四角錐とみる',
    goal: '切り取った下の立体の、底面と高さを見つける',
    desc: `頂点が A、底面が#b{${kind} ${base}} の四角錐。高さは#c{辺 AB}`,
    quiz: choose(`#b{面 ${base}} を底面とみると、#c{高さ}はどの辺？`, '辺 AB', [
      [full ? '辺 BE' : '辺 BE の長さ', 'BE は、三角柱の高さだよ。いまの底面は右がわに立っている面。それに垂直な辺をさがそう'],
      ['辺 AC', 'AC は、底面にななめにつながっているよ。垂直な辺は？'],
      ['辺 BC', 'BC は、底面の中にある辺だよ'],
    ]),
    ...fig.take(b.figure!),
    why: why('立っている面を、底面にしていいの？', 'いい。底面は「下にある面」のことではない。頂点と向かい合った面なら、どの向きでも底面になる。', [
      { fig: fig.low3(), note: `面 ${base} を底面とみると、頂点は A。AB は底面に垂直だから、#c{高さ}は AB の $${f.n(a)}$ cm` },
      { text: '角柱の側面は、底面に垂直。角 B が直角だから、AB は、面の上の BC にも BE にも垂直になっている。' },
    ], '三角柱の高さと、四角錐の高さはちがう。どの面を底面にしたかで、高さが決まる。'),
  });
  b.group({
    label: '底面積を求める',
    goal: `#b{${kind} ${base}} の面積を求める`,
    desc: `底面の${kind}の面積は $${f.u(S, 'cm2')}$`,
    quiz: rect
      ? choose('#b{底面積}を求める式は、どれ？', `$${f.n(B)}×${f.n(P)}$`, [
          [`$[1/2]×${f.n(a)}×${f.n(B)}$`, 'それは、三角形 ABC の面積だよ。いまの底面は、立っている四角形'],
          [`$[1/2]×${f.n(B)}×${f.n(P)}$`, `面 ${base} は四角形だから、半分にはしないよ`],
          [`$${f.n(a)}×${f.n(P)}$`, `$${f.n(a)}$ cm は、四角錐の高さになる辺だよ`],
        ])
      : choose('#b{底面積}（台形）の式は、どれ？', `$[1/2]×(${f.n(P)}+${f.n(K)})×${f.n(B)}$`, [
          [`$(${f.n(P)}+${f.n(K)})×${f.n(B)}$`, 'それは、台形2つ分の平行四辺形の面積だよ'],
          [`$[1/2]×${f.n(a)}×${f.n(B)}$`, 'それは、三角形 ABC の面積だよ。いまの底面は、立っている台形'],
          [`$${f.n(P)}×${f.n(K)}$`, 'BP と CQ は、平行な2つの辺だよ。台形の公式を思い出そう'],
        ]),
  });
  if (rect) b.step(eq('#b{底面積}', `${f.n(B)}×${f.n(P)}`), { label: '底面積の式を書く', desc: `たて $${f.n(P)}$ cm、横 $${f.n(B)}$ cm の${kind}`, fig: fig.low3() });
  else {
    b.step(eq('#b{底面積}', `[1/2]×(${f.n(P)}+${f.n(K)})×${f.n(B)}`), { label: '底面積の式を書く', desc: 'BP と CQ が平行な2つの辺、BC が台形の高さ', fig: fig.low3(), why: whyTrap(f, P, K, B, { a: 5.4, c: Math.max(2, Math.min(6, (5.4 * qnum(K)) / qnum(P))), h: 3.4, x: 0 }) });
    b.step(eq('#b{底面積}', `[1/2]×${f.n(qadd(P, K))}×${f.n(B)}`), { label: 'かっこの中を計算', desc: `$${f.n(P)}+${f.n(K)}=${f.n(qadd(P, K))}$` });
  }
  b.step(eq('#b{底面積}', `#b{${f.n(S)}}`), { label: '底面積を計算する', desc: rect ? `$${f.n(B)}×${f.n(P)}=${f.n(S)}$` : `$${f.n(qadd(P, K))}×${f.n(B)}=${f.n(qmul(qadd(P, K), B))}$ の半分で、$${f.n(S)}$`, fig: fig.low3({ S: f.u(S, 'cm2') }) });
  tipRows(b, f, '四角錐', S, a, { fig: fig.low3({ S: f.u(S, 'cm2') }), last: fig.low3({ V: f.u(V, 'cm3') }), ans: w === 'cut', title: '四角錐', pen: w === 'cut' ? 'e' : 'd', ng: qeq(a, H) ? [] : [[`$[1/3]×${f.n(S)}×${f.n(H)}$`, `$${f.n(H)}$ cm は、三角柱の高さだよ。いまの底面に垂直な辺は？`]] });
  const mean = qdiv(qadd(P, K), Q(3));
  const chk = full
    ? `三角柱の体積は $[1/2]×${f.n(a)}×${f.n(B)}×${f.n(H)}=${f.n(W)}$ になる。上の三角錐は、底面も高さも三角柱と同じだから、その $[1/3]$ で $${f.n(qmul(W, THIRD))}$ になる。下は残りの $[2/3]$ だから $${f.n(V)}$`
    : `ななめに切った三角柱は「底面積×3つの高さの平均」でも求められる。高さは $0$・$${f.n(P)}$・$${f.n(K)}$ cm で、平均は $${f.n(mean)}$ cm。$${f.n(T)}×${f.n(mean)}=${f.n(V)}$`;
  if (w === 'cut') return { answer: cm3(f, V), check: `${chk} で、同じになった`, doneGoal: '四角錐の体積が求められた！' };
  const R = restRows(b, f, '三角柱', '四角錐', W, V, {
    rows: [
      { m: `[1/2]×${f.n(a)}×${f.n(B)}×${f.n(H)}`, label: '三角柱の体積の式', desc: `底面は直角三角形 ABC、高さは $${f.n(H)}$ cm`, fig: fig.start() },
      { m: `${f.n(T)}×${f.n(H)}`, label: '底面積を計算する', desc: `$${f.n(a)}×${f.n(B)}=${f.n(qmul(a, B))}$ の半分で、$${f.n(T)}$` },
      { m: `#a{${f.n(W)}}`, label: '計算する', desc: `$${f.n(T)}×${f.n(H)}=${f.n(W)}$` },
    ],
    fig: fig.up3(),
    last: fig.up3(f.u(R0(W, V), 'cm3')),
    name: '上の立体',
  });
  return { answer: cm3(f, R), check: full ? `上の立体は、三角形 DEF を底面とする三角錐。底面も高さも三角柱と同じだから、$${f.n(W)}×[1/3]=${f.n(R)}$ で、同じになった` : `下の四角錐を別の方法で確かめる。${chk}。三角柱からひいて、残りは $${f.n(R)}$`, doneGoal: '上の立体の体積が求められた！' };
}

/* ---- ななめに切った円柱 ---- */

export function solveSlant(b: Builder, p: Of<'slant'>, f: Fm): Out {
  const { r, a, b: B } = p;
  const ab = qadd(a, B),
    S = pi(sq(r)),
    D = tMul(S, ab),
    V = tMul(D, Q(1, 2));
  const fig = new SlantFig({ r: qnum(r), a: qnum(a), b: qnum(B) }, { r: f.u(r), a: f.u(a), b: f.u(B), ab: f.u(ab) });
  b.start([], { label: '問題の図', desc: `底面の半径 $${f.n(r)}$ cm の円柱を、ななめに切った立体。高さは、低い所が $${f.n(a)}$ cm、高い所が $${f.n(B)}$ cm`, goal: 'ななめに切った円柱の体積を求める', fig: fig.start() });
  const two = fig.pair(b.figure!);
  b.add(eq('#c{2つ分の高さ}', `${f.n(a)}+${f.n(B)}=#c{${f.n(ab)}}`), {
    label: '同じ立体を2つ合わせる',
    goal: '同じ立体をもう1つ重ねて、円柱の形にする',
    desc: `さかさにして重ねると、低い所と高い所が合わさって、高さはどこも $${f.n(ab)}$ cm になる`,
    quiz: choose('同じ立体を、さかさにして上に重ねると、どんな立体になる？', `高さ $${f.n(ab)}$ cm の円柱`, [
      [`高さ $${f.n(dbl(B))}$ cm の円柱`, '高い所の上に重なるのは、低い所だよ'],
      [`高さ $${f.n(dbl(a))}$ cm の円柱`, '低い所の上に重なるのは、高い所だよ'],
      ['円錐', '切り口どうしが、ぴったり合わさるよ。上の面はどうなるかな'],
    ]),
    ...two,
    why: why('なぜ、2つ合わせるといいの？', 'ななめに切った立体には、公式がない。でも、同じものを2つ合わせると、公式が使える円柱になる。', [{ play: [0.12, 0.3, 0.38, 0.46, 0.54, 0.63, 0.8].map((q) => still(two.tween, q)).concat(two.fig), note: `どこではかっても、高さの合計は $${f.n(a)}+${f.n(B)}=${f.n(ab)}$ cm` }], '三角形の面積を、2つ合わせて平行四辺形にして考えたのと同じ。さいごに**半分にする**のをわすれないように。'),
  });
  b.group({
    label: '底面積を求める',
    goal: '#b{底面}の円の面積を求める',
    desc: `半径 $${f.n(r)}$ cm の円だから、$${f.u(S, 'cm2')}$`,
    quiz: choose('#b{底面積}（円の面積）の式は、どれ？', `$π×${f.n(r)}^2$`, [
      [`$2π×${f.n(r)}$`, 'それは円周の式だよ'],
      [`$π×${f.n(dbl(r))}^2$`, '円の面積は、直径ではなく半径を使うよ'],
      [`$${f.n(r)}^2$`, '円の面積には、$π$ もかけるよ'],
    ]),
  });
  b.step(eq('#b{底面積}', `π×${f.n(r)}^2`), { label: '底面積の式を書く', desc: '下の面は、もとの円柱と同じ円', why: whyCircle(f, r) });
  b.step(eq('#b{底面積}', `#b{${f.q(S)}}`), { label: '底面積を計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(S.c)}$` });
  b.group({ label: '2つ分の体積', goal: '合わせてできた円柱の体積を求める', desc: `$${f.q(S)}×${f.n(ab)}=${f.q(D)}$` });
  b.step(eq('2つ分', `#b{${f.q(S)}}×#c{${f.n(ab)}}`), { label: '底面積×高さ', desc: `高さ $${f.n(ab)}$ cm の円柱とみる` });
  b.step(eq('2つ分', f.q(D)), { label: '計算する', desc: `$${f.n(S.c)}×${f.n(ab)}=${f.n(D.c)}$ だから、$${f.q(D)}$`, fig: fig.total(f.u(D, 'cm3'), false) });
  b.group({
    label: '半分にする',
    goal: '2つ分を半分にして、もとの立体の体積を求める',
    desc: `$${f.q(D)}÷2=${f.q(V)}$。単位は cm³`,
    quiz: choose('もとの立体の体積は、2つ分の何倍？', '$[1/2]$ 倍', [
      ['$[1/3]$ 倍', '$[1/3]$ は、錐の体積のとき。いまは、同じ立体が2つだよ'],
      ['$2$ 倍', '合わせたほうが大きいよ。求めたいのは1つ分'],
      ['同じ', '2つ合わせた分になっているよ'],
    ]),
  });
  b.step(eq('体積', `${f.q(D)}×[1/2]`), { label: '2分の1をかける', desc: '同じ立体が2つあるから、1つ分は半分', fresh: true });
  b.step(eq('体積', `#e{${f.u(V, 'cm3')}}`), { label: '計算して単位をつける', desc: `$${f.n(D.c)}÷2=${f.n(V.c)}$ だから、$${f.q(V)}$`, fig: fig.total(f.u(V, 'cm3'), true) });
  const lo = tMul(S, a),
    hi = tMul(S, B);
  return { answer: cm3(f, V), check: `円柱の体積は、高さ $${f.n(a)}$ cm なら $${f.q(lo)}$ で、高さ $${f.n(B)}$ cm なら $${f.q(hi)}$ になる。答えの $${f.q(V)}$ は、そのちょうど真ん中になっている`, doneGoal: '体積が求められた！' };
}

/* ---- 正方形の紙を折って、三角錐をつくる ---- */

export function solveFold(b: Builder, p: Of<'fold'>, f: Fm): Out {
  const { a, w } = p,
    m = half(a);
  const fig = new FoldFig({ a: f.u(a), m: f.u(m) }),
    tet = fig.tet;
  const S = half(sq(m)),
    V = qmul(qmul(S, a), THIRD),
    F = sq(a);
  b.start([], { label: '問題の図', desc: `1辺 $${f.n(a)}$ cm の正方形の紙。E・F は、辺 BC・CD の真ん中の点`, goal: w === 'v' ? '折ってできる三角錐の体積を求める' : w === 's' ? '折ってできる三角錐の表面積を求める' : '三角形 AEF を底面としたときの高さを求める', fig: fig.start() });
  const fold = fig.fold(b.figure!);
  const whyFold: Why = why('どの辺が、高さになるの？', '正方形の角はどれも直角。折ると、B・C・D の3つの直角が、1つの点に集まる。', [
    { play: [fig.start(), ...[0.17, 0.27, 0.45, 0.62, 0.75].map((q) => still(fold.tween, q)), fold.fig], note: `集まった点から出る3つの辺は、$${f.n(m)}$ cm・$${f.n(m)}$ cm・$${f.n(a)}$ cm。どれも、たがいに垂直` },
  ], '折っても、紙の辺の長さは変わらない。AB と AD は重なって、1つの辺になる。');
  if (w === 's') {
    b.add(eq('表面積', '折る前の#a{正方形}の面積'), {
      label: '紙を折る',
      goal: '折ってできる三角錐の、面を考える',
      desc: '紙はどこも重ならず、すきまもない。だから、面の広さの合計は変わらない',
      quiz: choose('三角錐の表面積は、何の面積と同じ？', '折る前の正方形', [
        ['三角形 AEF', 'それは4つの面のうちの、1つだけだよ'],
        ['正方形の半分', '折った紙が、重なっている所はないよ'],
      ]),
      fig: fold.fig,
      tween: fold.tween,
      ms: fold.ms,
      why: why('面を1つずつ計算しなくていいの？', '三角錐の面をひらくと、もとの正方形にもどる。だから、正方形の面積を求めればいい。', [
        { play: [...[0.45, 0.27, 0.17].map((q) => still(fold.tween, q)), fig.start()], note: '4つの面が、すきまなく正方形にもどる' },
        { lines: [eq('三角形 ABE', `[1/2]×${f.n(a)}×${f.n(m)}=${f.n(half(qmul(a, m)))}`), eq('三角形 ADF', `[1/2]×${f.n(a)}×${f.n(m)}=${f.n(half(qmul(a, m)))}`), eq('三角形 CEF', `[1/2]×${f.n(m)}×${f.n(m)}=${f.n(S)}`), eq('三角形 AEF', f.n(qsub(F, qadd(qmul(a, m), S))))], note: `ぜんぶたすと $${f.n(F)}$` },
      ], '体積と表面積は、別の量。折っても表面積（紙の広さ）は変わらない。'),
    });
    b.group({ label: '面積を計算する', goal: '正方形の面積を求める', desc: `$${f.n(a)}×${f.n(a)}=${f.n(F)}$。単位は cm²`, quiz: choose('表面積は、どれ？', `$${f.u(F, 'cm2')}$`, [[`$${f.u(F, 'cm3')}$`, 'cm³ は体積の単位だよ'], [`$${f.u(qmul(a, Q(4)), 'cm2')}$`, 'それは、正方形のまわりの長さの計算だよ'], [`$${f.u(half(F), 'cm2')}$`, '紙は、重なっていないよ']]) });
    b.step(eq('表面積', `${f.n(a)}×${f.n(a)}`), { label: '数を入れる', desc: `1辺 $${f.n(a)}$ cm の正方形` });
    b.step(eq('表面積', `#e{${f.u(F, 'cm2')}}`), { label: '計算して単位をつける', desc: `$${f.n(a)}×${f.n(a)}=${f.n(F)}$。面積だから、単位は cm²`, fig: fig.start({ S: f.u(F, 'cm2') }) });
    const t1 = half(qmul(a, m)),
      t3 = qsub(F, qadd(qmul(a, m), S));
    return { answer: `$${f.u(F, 'cm2')}$`, check: `4つの面を1つずつたしてみる。$${f.n(t1)}+${f.n(t1)}+${f.n(S)}+${f.n(t3)}=${f.n(F)}$ で、同じになった`, doneGoal: '表面積が求められた！' };
  }
  b.add(eq('体積', '[1/3]×#b{底面積}×#c{高さ}'), {
    label: '紙を折る',
    goal: '折ってできる三角錐の、底面と高さを見つける',
    desc: `B・C・D が1つの点に集まる。直角三角形を#b{底面}にすると、#c{高さ}は紙の1辺の $${f.n(a)}$ cm`,
    quiz: choose('折ると、点 B・C・D はどうなる？', '1つの点に集まる', [
      ['三角形の頂点になって、はなれている', 'BE と CE は同じ長さ。E で折ると、B と C はどうなるかな'],
      ['A と重なる', 'A からのきょりは、折っても変わらないよ'],
    ]),
    ...fold,
    why: whyFold,
  });
  b.group({
    label: '底面積を求める',
    goal: '#b{直角三角形}の面積を求める',
    desc: `$[1/2]×${f.n(m)}×${f.n(m)}=${f.n(S)}$ で、$${f.u(S, 'cm2')}$`,
    quiz: choose('#b{底面積}を求める式は、どれ？', `$[1/2]×${f.n(m)}×${f.n(m)}$`, [
      [`$[1/2]×${f.n(a)}×${f.n(m)}$`, 'それは三角形 ABE の面積だよ。いま下になっている面の、2つの辺を見よう'],
      [`$${f.n(m)}×${f.n(m)}$`, 'それは正方形の面積だよ。三角形は、その半分'],
      [`$[1/2]×${f.n(a)}×${f.n(a)}$`, `E・F は真ん中の点だから、辺の長さは $${f.n(a)}$ cm の半分だよ`],
    ]),
  });
  b.step(eq('#b{底面積}', `[1/2]×${f.n(m)}×${f.n(m)}`), { label: '底面積の式を書く', desc: `辺の真ん中で折るから、直角をはさむ2辺は $${f.n(a)}÷2=${f.n(m)}$ cm`, fig: tet.face() });
  b.step(eq('#b{底面積}', `#b{${f.n(S)}}`), { label: '底面積を計算する', desc: `$${f.n(m)}×${f.n(m)}=${f.n(sq(m))}$ の半分で、$${f.n(S)}$`, fig: tet.face({ S: f.u(S, 'cm2') }) });
  tipRows(b, f, '体積', S, a, { fig: tet.stand({ S: f.u(S, 'cm2') }), last: tet.stand({ V: f.u(V, 'cm3') }), ans: true, title: '三角錐', pen: w === 'v' ? 'e' : 'd', ng: [[`$[1/3]×${f.n(S)}×${f.n(m)}$`, `底面に垂直な辺は、紙の1辺がそのまま立ったものだよ`]] });
  if (w === 'v') return { answer: cm3(f, V), check: `たて $${f.n(m)}$ cm、横 $${f.n(m)}$ cm、高さ $${f.n(a)}$ cm の直方体の、ちょうど $[1/6]$ になる。$${f.n(m)}×${f.n(m)}×${f.n(a)}×[1/6]=${f.n(V)}$ で、同じになった`, doneGoal: '三角錐の体積が求められた！' };
  /* 別の面（三角形 AEF）を底面としたときの高さ */
  const t = half(qmul(a, m)),
    G = qsub(F, qadd(qadd(t, t), S)),
    x = qdiv(qmul(V, Q(3)), G);
  b.group({
    label: '三角形 AEF の面積',
    goal: '新しい底面になる、#c{三角形 AEF} の面積を求める',
    desc: `正方形から3つの直角三角形をひいて、$${f.u(G, 'cm2')}$`,
    quiz: choose('#c{三角形 AEF} の面積は、どうやって求める？', '正方形から、まわりの3つの三角形をひく', [
      ['正方形の半分', 'まん中の三角形は、半分より小さいよ。まわりの三角形から考えよう'],
      ['3つの直角三角形をたす', 'それは、まわりの部分の面積だよ'],
    ]),
  });
  b.step(eq('#c{三角形 AEF}', `${f.n(F)}-${f.n(t)}-${f.n(t)}-${f.n(S)}`), { label: '正方形からひく', desc: `$${f.n(a)}×${f.n(a)}=${f.n(F)}$ から、$${f.n(t)}$ が2つと $${f.n(S)}$ をひく`, fig: fig.start(), why: why('なぜ、ひき算で求めるの？', '三角形 AEF は、底辺も高さもすぐには分からない。まわりの直角三角形なら、すぐに面積が出る。', [{ fig: fig.start(), note: `三角形 ABE と ADF は $[1/2]×${f.n(a)}×${f.n(m)}=${f.n(t)}$、三角形 CEF は $[1/2]×${f.n(m)}×${f.n(m)}=${f.n(S)}$` }], '分からない形は、分かる形をひいて求める。L字の形の面積と同じ考え方。'), fresh: true });
  b.step(eq('#c{三角形 AEF}', `#c{${f.n(G)}}`), { label: '計算する', desc: `$${f.n(F)}-${f.n(t)}-${f.n(t)}-${f.n(S)}=${f.n(G)}$` });
  b.group({
    label: '高さを x cm として式をつくる',
    goal: '体積はどの面を底面にしても同じ。高さ #e{x} を求める',
    desc: `$[1/3]×${f.n(G)}×x=${f.n(V)}$ から、$x=${f.n(x)}$`,
    quiz: choose('高さを $x$ cm とすると、どの式になる？', `$[1/3]×${f.n(G)}×x=${f.n(V)}$`, [
      [`$${f.n(G)}×x=${f.n(V)}$`, 'この立体は錐だよ。$[1/3]$ をわすれていないかな'],
      [`$[1/3]×${f.n(S)}×x=${f.n(V)}$`, `$${f.n(S)}$ は、さっきの底面の面積だよ。いまの底面は三角形 AEF`],
      [`$[1/3]×${f.n(G)}×x=${f.n(F)}$`, '右には、体積が入るよ'],
    ]),
  });
  const k = qdiv(G, Q(3));
  b.step(eq(`[1/3]×#c{${f.n(G)}}×#e{x}`, f.n(V)), { label: '体積の式を書く', desc: '同じ三角錐だから、置き方を変えても体積は変わらない', fig: fig.lay({ S: f.u(G, 'cm2'), x: 'x' }), why: why('置き方を変えると、体積も変わる？', '変わらない。底面と高さの組が変わるだけで、答えの体積は同じ。', [{ lines: [eq('直角三角形が底面', `[1/3]×${f.n(S)}×${f.n(a)}=${f.n(V)}`), eq('三角形 AEF が底面', `[1/3]×${f.n(G)}×x=${f.n(V)}`)], note: 'だから、体積から高さを逆に求められる' }], '高さは、いつも**いまの底面**に垂直な長さ。'), fresh: true });
  b.step(eq(`${f.n(k)}#e{x}`, f.n(V)), { label: '左辺を計算する', desc: `$[1/3]×${f.n(G)}=${f.n(k)}$` });
  /* x の前が分数になったら、先に分母をはらう */
  const up = k.d !== 1 && !f.dec,
    k2 = up ? Q(k.n) : k,
    V2 = up ? qmul(V, Q(k.d)) : V;
  if (up) b.step(eq(`${f.n(k2)}#e{x}`, f.n(V2)), { label: `両辺を ${k.d} 倍する`, desc: `分母の ${k.d} をなくすため。右辺は $${f.n(V)}×${k.d}=${f.n(V2)}$` });
  b.step(eq('#e{x}', `#e{${f.u(x)}}`), { label: byLabel(f.p(k2)), desc: `$${f.n(V2)}÷${f.n(k2)}=${f.n(x)}$。求めるのは長さだから、単位は cm`, fig: fig.lay({ S: f.u(G, 'cm2'), x: f.u(x) }) });
  return { answer: `$${f.u(x)}$`, check: `三角形 AEF を底面として、体積を計算してみる。$[1/3]×${f.n(G)}×${f.n(x)}=${f.n(V)}$ で、はじめの体積と同じになった`, doneGoal: '高さが求められた！' };
}

/* ---- 立方体の面のまん中を結んだ、正八面体 ---- */

export function solveOcta(b: Builder, p: Of<'octa'>, f: Fm): Out {
  const { a } = p,
    m = half(a),
    S = half(sq(a)),
    One = qmul(qmul(S, m), THIRD),
    V = dbl(One),
    C = qmul(sq(a), a);
  const fig = new OctaFig({ a: f.u(a), m: f.u(m) });
  const seed = seedOf(a);
  b.start([], { label: '問題の図', desc: `1辺 $${f.n(a)}$ cm の立方体の、6つの面のまん中の点を結んだ立体（正八面体）`, goal: '正八面体の体積を求める', fig: fig.start() });
  const split = fig.split(b.figure!);
  b.add(eq('体積', '#d{四角錐}×2'), {
    label: '2つの四角錐に分ける',
    goal: '公式が使える立体に分けて、求め方を決める',
    desc: 'まん中の#b{正方形}で切ると、同じ大きさの正四角錐が、上と下に2つできる',
    quiz: choose('この立体は、どんな立体に分けられる？', '同じ大きさの正四角錐 2 つ', [
      ['同じ大きさの三角柱 2 つ', '上も下も、先がとがっているよ'],
      ['同じ大きさの立方体 2 つ', 'まん中の正方形で、上下に分けてみよう'],
    ]),
    ...split,
    why: why('なぜ、2つに分けるの？', '正八面体には、すぐ使える公式がない。まん中で切ると、公式が使える正四角錐になる。', [{ play: [split.tween!(0.2), split.fig], note: '上と下は、同じ形・同じ大きさ' }], '「2つ分」にするのを、さいごにわすれないように。'),
  });
  b.group({
    label: '底面積を求める',
    goal: '#b{まん中の正方形}の面積を求める',
    desc: `対角線が $${f.n(a)}$ cm の正方形だから、$${f.u(S, 'cm2')}$`,
    quiz: choose('まん中の#b{正方形}の面積の式は、どれ？', `$[1/2]×${f.n(a)}×${f.n(a)}$`, [
      [`$${f.n(a)}×${f.n(a)}$`, 'それは、立方体の面の面積だよ。真上から見て、くらべてみよう'],
      [`$${f.n(m)}×${f.n(m)}$`, `$${f.n(m)}$ cm は、正方形の1辺ではないよ。分かっているのは、対角線の長さ`],
      [`$[1/2]×${f.n(m)}×${f.n(m)}$`, `対角線は、立方体の向かい合う面のあいだの長さだよ`],
    ]),
  });
  b.step(eq('#b{底面積}', `[1/2]×${f.n(a)}×${f.n(a)}`), { label: '底面積の式を書く', desc: `真上から見ると、正方形の#b{対角線}が、立方体の1辺と同じ $${f.n(a)}$ cm`, ...fig.toFace(b.figure!), why: why('正方形なのに、なぜ半分にするの？', '1辺の長さではなく、**対角線**の長さが分かっているから。正方形はひし形のなかまなので「対角線×対角線」の半分で求められる。', [{ play: rhombHalf(5, 5, f.u(a), f.u(a)), note: `外の正方形は $${f.n(a)}×${f.n(a)}=${f.n(sq(a))}$。まん中の正方形は、その半分で $${f.u(S, 'cm2')}$` }], '1辺×1辺 で求めようとすると、1辺の長さが分からなくて止まってしまう。') });
  b.step(eq('#b{底面積}', `#b{${f.n(S)}}`), { label: '底面積を計算する', desc: `$${f.n(a)}×${f.n(a)}=${f.n(sq(a))}$ の半分で、$${f.n(S)}$`, fig: fig.face({ S: f.u(S, 'cm2') }) });
  b.add(eq('#c{高さ}', `${f.n(a)}÷2=#c{${f.n(m)}}`), {
    label: '四角錐の高さを求める',
    goal: '四角錐1つの#c{高さ}を求める',
    desc: `上の面からまん中までだから、立方体の1辺の半分で $${f.n(m)}$ cm`,
    quiz: choose('四角錐1つの#c{高さ}は、どれ？', `$${f.u(m)}$`, [
      [`$${f.u(a)}$`, 'それは、上のはしから下のはしまでの長さだよ。1つ分は、その半分'],
      [`$${f.u(qmul(a, THIRD))}$`, 'まん中の正方形は、上と下のちょうど真ん中にあるよ'],
    ]),
    fig: fig.half(),
  });
  const rows = thirdRows(f, qt(S), m);
  b.group({
    label: '四角錐1つの体積',
    goal: '#d{四角錐}1つの体積を求める',
    desc: `$[1/3]×${f.n(S)}×${f.n(m)}=${f.n(One)}$`,
    quiz: seed % 2
      ? choose('四角錐1つの体積の式は、どれ？', `$[1/3]×${f.n(S)}×${f.n(m)}$`, [
          [`$${f.n(S)}×${f.n(m)}$`, 'それは四角柱の体積だよ。先がとがっているときは？'],
          [`$[1/3]×${f.n(S)}×${f.n(a)}$`, '四角錐1つの高さは、立方体の1辺の半分だったね'],
        ])
      : undefined,
  });
  b.step(eq('#d{四角錐}', `[1/3]×#b{${f.n(S)}}×#c{${f.n(m)}}`), { label: '数を入れる', desc: '錐の体積は、$[1/3]×$底面積$×$高さ', why: whyReduce(f.n(S), f.n(m), 3, thirdOf(f, S, m), f.n(One)), fresh: true });
  rows.forEach((r, i) => {
    const last = i === rows.length - 1;
    b.step(eq('#d{四角錐}', last ? `#d{${f.n(One)}}` : r.m), { label: r.label, desc: r.desc, ...(last ? { fig: fig.half({ V: f.u(One, 'cm3') }) } : {}) });
  });
  b.group({ label: '2つ分にする', goal: '四角錐2つ分で、正八面体の体積を求める', desc: `$${f.n(One)}×2=${f.n(V)}$。単位は cm³`, quiz: choose('正八面体の体積は、どれ？', cm3(f, V), [[cm3(f, One), 'それは、上の四角錐1つ分だけだよ'], [`$${f.u(V, 'cm2')}$`, 'cm² は面積の単位だよ']]) });
  b.step(eq('体積', `#d{${f.n(One)}}×2`), { label: '2倍する', desc: '下にも、同じ大きさの四角錐がある' });
  b.step(eq('体積', `#e{${f.u(V, 'cm3')}}`), { label: '計算して単位をつける', desc: `$${f.n(One)}×2=${f.n(V)}$`, fig: fig.total(f.u(V, 'cm3')) });
  return { answer: cm3(f, V), check: `面のまん中を結んだ正八面体は、立方体のちょうど $[1/6]$ になることが分かっている。立方体は $${f.n(C)}$ だから、$${f.n(C)}×[1/6]=${f.n(V)}$ で、同じになった`, doneGoal: '正八面体の体積が求められた！' };
}
