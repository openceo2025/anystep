/* 水の問題（深さ・かたむけた容器・うつす・球をしずめる）と、円錐を転がす問題の途中式。
 *
 * 水の問題は、どれも「水の形も立体。入れ物が変わっても、水の体積は変わらない」で考える。
 * 深さ（上がる高さ）は x として、体積の式（方程式）を立ててから求める。 */
import { byLabel, cancel, choose, dbl, eq, half, per, pi, Q, qadd, qdiv, qeq, qmul, qnum, qsub, qt, seedOf, sq, tAdd, THIRD, tMul, type Builder, Fm, type Of, type Qt, type Rat } from './base.ts';
import type { Scene } from './figs.ts';
import { CompFig } from './fcomp.ts';
import { JoinFig, PourFig, RollFig, SinkFig, TankFig, TiltFig } from './fwater.ts';
import { ballV, mulV, volRows } from './sball.ts';
import { thirdRows, type Out } from './scone.ts';
import { why } from '../../kit/build.ts';
import type { Why } from '../../kit/theme.ts';
import { whyAng, whyArc, whyCircle, whyCube, whyPi, whyThird, whyTrap, whyTri } from './whys.ts';

const cm3 = (f: Fm, v: Rat | Qt): string => `$${f.u(v, 'cm3')}$`;
const cm = (f: Fm, v: Rat | Qt): string => `$${f.u(v, 'cm')}$`;
/** わり算（π どうしは消える） */
const over = (a: Qt, b: Qt): Qt => ({ c: qdiv(a.c, b.c), pi: a.pi && !b.pi });

/** 「底面積 × x ＝ 体積」から、x（深さ・上がった高さ）を求めるまとまり */
function depthGroup(b: Builder, f: Fm, S: Qt, V: Qt, o: { what: string; first: { fig: Scene; tween?: (t: number) => Scene; ms?: number }; last: (v: string) => Scene; ng: ([string, string] | null)[]; why: Why; desc: string; goal: string }): Qt {
  const x = over(V, S);
  b.group({
    label: `${o.what}を x cm として解く`,
    goal: o.goal,
    desc: `$${f.q(S)}×x=${f.q(V)}$ から、${o.what}は ${cm(f, x)}`,
    quiz: choose(`${o.what}を $x$ cm とすると、どの式になる？`, `$${f.q(S)}×x=${f.q(V)}$`, [
      ...o.ng,
      [`$[1/3]×${f.q(S)}×x=${f.q(V)}$`, '水は柱の形になっているよ。$[1/3]$ をかけるのは、錐のとき'],
      [`$${f.q(S)}+x=${f.q(V)}$`, '体積は、底面積と高さをかけて求めるよ'],
    ]),
  });
  b.step(eq(`#b{${f.q(S)}}×#e{x}`, f.q(V)), { label: '式を立てる', desc: o.desc, fig: o.first.fig, ...(o.first.tween ? { tween: o.first.tween, ms: o.first.ms } : {}), why: o.why, fresh: true });
  b.step(eq('#e{x}', per(f.q(V), f.q(S))), {
    label: byLabel(f.pq(S)),
    desc: `$x$ だけにするために、両辺を $${f.q(S)}$ でわる`,
    why: why('なぜ、わり算で求められるの？', '「底面積×高さ＝体積」のうち、体積と底面積が分かっている。かけた数でわると、もう1つの数にもどる。', [{ lines: [eq(`${f.q(S)}×x`, f.q(V)), eq('x', `${f.q(V)}÷${f.q(S)}`), eq('x', f.q(x))], note: V.pi && S.pi ? '$π$ は、上と下の両方にあるので約分して消える' : '方程式を解くのと同じ' }], '体積を、容器の**底面積**でわる。高さや半径でわらないように。'),
  });
  b.step(eq('#e{x}', `#e{${f.u(x, 'cm')}}`), { label: '計算して単位をつける', desc: `$${f.n(V.c)}÷${f.n(S.c)}=${f.n(x.c)}$${V.pi && S.pi ? '。$π$ は約分で消える' : x.pi ? ` で、$π$ が残る。$π$ は約 3.14 だから、およそ ${Math.round(qnum(x.c) * 31.4159) / 10} cm` : ''}。長さだから、単位は cm`, fig: o.last(f.u(x, 'cm')) });
  return x;
}
/** 円の底面積を求める2行 */
function circleRows(b: Builder, f: Fm, r: Rat, L: string, o: { fig?: Scene; why?: Why | null } = {}): Qt {
  const S = pi(sq(r));
  b.step(eq(L, `π×${f.n(r)}^2`), { label: '円の面積の式を書く', desc: `半径 $${f.n(r)}$ cm の円`, ...(o.fig ? { fig: o.fig } : {}), ...(o.why === null ? {} : { why: o.why ?? whyCircle(f, r) }) });
  b.step(eq(L, `#b{${f.q(S)}}`), { label: '計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(S.c)}$` });
  return S;
}

/* ---- 水の深さ ---- */

const whyWater = (fig: Scene): Why =>
  why('水の体積も、底面積×高さでいいの？', '水は、入れ物の形になる。まっすぐ立った容器の中の水は、容器の底を#b{底面}、水の深さを#c{高さ}とする**柱**になっている。', [{ fig, note: '水も、底面と同じ形が、深さのぶんだけ積み重なったもの' }], '使うのは、容器の高さではなく、**水の深さ**。');

const whyX = (f: Fm, S: Qt, V: Qt): Why =>
  why('なぜ、深さを x とおくの？', '分からない長さを $x$ とおくと、「底面積×深さ＝体積」に、そのまま数を入れて式がつくれる。', [{ lines: [eq('#b{底面積}×#e{深さ}', '#a{水の体積}'), eq(`#b{${f.q(S)}}×#e{x}`, `#a{${f.q(V)}}`)], note: 'ことばの式と、数の式を見くらべてみよう' }], '何を $x$ とおいたのか、単位は何かを、はじめに決めておく。');

export function solveWater(b: Builder, p: Of<'water'>, f: Fm): Out {
  const box = p.s === 'box';
  const S = box ? qt(qmul(p.a, p.b!)) : pi(sq(p.a)),
    V = p.V,
    x = over(V, S);
  const fig = new TankFig(p.s, { a: qnum(p.a), b: p.b ? qnum(p.b) : qnum(p.a), d: qnum(x.c) }, { a: f.u(p.a), ...(p.b ? { b: f.u(p.b) } : {}), V: f.u(V, 'cm3') });
  b.start([], { label: '問題の図', desc: box ? `底面が $${f.n(p.a)}$ cm と $${f.n(p.b!)}$ cm の長方形の容器に、水が ${cm3(f, V)} 入っている` : `底面の半径が $${f.n(p.a)}$ cm の円柱の容器に、水が ${cm3(f, V)} 入っている`, goal: '水の深さを求める', fig: fig.start() });
  const pour = fig.pour(b.figure!);
  b.add(eq('#a{水の体積}', '#b{底面積}×#e{深さ}'), {
    label: '水の形を考える',
    goal: '水がどんな立体の形になっているかを見る',
    desc: `水は、容器の底を#b{底面}とする${box ? '四角柱' : '円柱'}の形になっている`,
    quiz: choose('容器の中の水は、どんな立体の形？', box ? '底が長方形の四角柱' : '底が円の円柱', [
      [box ? '四角錐' : '円錐', '上のほうも、下と同じ広さになっているよ'],
      ['水には、決まった形がない', '容器に入れると、容器の形になるよ。水面までの形を見よう'],
    ]),
    ...pour,
    why: whyWater(pour.fig),
  });
  b.group({
    label: '底面積を求める',
    goal: '容器の#b{底面積}を求める',
    desc: `底の${box ? '長方形' : '円'}の面積は $${f.u(S, 'cm2')}$`,
    quiz: box
      ? choose('#b{底面積}を求める式は、どれ？', `$${f.n(p.a)}×${f.n(p.b!)}$`, [[`$(${f.n(p.a)}+${f.n(p.b!)})×2$`, 'それは、底のまわりの長さだよ'], [`$${f.n(V.c)}÷2$`, '体積ではなく、底の長方形のたてと横を見よう']])
      : choose('#b{底面積}（円の面積）の式は、どれ？', `$π×${f.n(p.a)}^2$`, [[`$2π×${f.n(p.a)}$`, 'それは円周の式だよ'], [`$π×${f.n(dbl(p.a))}^2$`, '円の面積は、半径を使うよ'], [`$${f.n(p.a)}^2$`, '円の面積には、$π$ もかけるよ']]),
  });
  if (box) {
    b.step(eq('#b{底面積}', `${f.n(p.a)}×${f.n(p.b!)}`), { label: '底面積の式を書く', desc: '底の長方形の、たて×横' });
    b.step(eq('#b{底面積}', `#b{${f.n(S.c)}}`), { label: '底面積を計算する', desc: `$${f.n(p.a)}×${f.n(p.b!)}=${f.n(S.c)}$` });
  } else circleRows(b, f, p.a, '#b{底面積}');
  depthGroup(b, f, S, V, {
    what: '深さ',
    goal: '体積の式をつくって、水の#e{深さ}を求める',
    first: { fig: fig.start('x') },
    last: (v) => fig.done(v),
    desc: `底面積 $${f.q(S)}$、高さ $x$ の柱の体積が $${f.q(V)}$`,
    ng: [[`$${f.q(V)}×x=${f.q(S)}$`, '「底面積×深さ」が、水の体積だよ。右に書くのは、どちらの数かな']],
    why: whyX(f, S, V),
  });
  return { answer: `深さ ${cm(f, x)}`, check: `深さ ${cm(f, x)} の水の体積を計算してみる。$${f.q(S)}×${f.q(x)}=${f.q(V)}$ で、問題の量と同じになった`, doneGoal: '水の深さが求められた！' };
}

/* ---- かたむけた容器 ---- */

export function solveTilt(b: Builder, p: Of<'tilt'>, f: Fm): Out {
  const { s, a, b: B, h, x, w } = p;
  const fig = new TiltFig(s, { a: qnum(a), b: qnum(B), h: qnum(h), x: x ? qnum(x) : null }, { a: f.u(a), b: f.u(B), h: f.u(h), ...(x ? { x: f.u(x) } : {}) });
  const name = s === 'wedge' ? '三角柱' : s === 'trap' ? '四角柱' : '三角錐';
  const S = s === 'wedge' ? half(qmul(a, h)) : s === 'trap' ? half(qmul(qadd(h, x!), a)) : half(qmul(a, B));
  const V = s === 'tetra' ? qmul(qmul(S, h), THIRD) : qmul(S, B),
    G = qmul(a, B),
    all = qmul(G, h),
    d = qdiv(V, G);
  b.start([], { label: '問題の図', desc: `直方体の容器に、水がいっぱいに入っている。底面は $${f.n(a)}$ cm と $${f.n(B)}$ cm、高さは $${f.n(h)}$ cm`, goal: w === 'v' ? 'かたむけたあとに残る、水の体積を求める' : '容器をもどしたときの、水の深さを求める', fig: fig.upright() });
  const tip = fig.tip(b.figure!);
  const tet = s === 'tetra';
  b.add(eq('#a{水の体積}', tet ? '[1/3]×#b{底面積}×#c{高さ}' : '#b{底面積}×#c{高さ}'), {
    label: '残った水の形を見る',
    goal: 'かたむけて残った水が、どんな立体かを見つける',
    desc: tet ? '水面が3つの頂点を通っている。残った水は#a{三角錐}' : `手前の#b{${s === 'wedge' ? '直角三角形' : '台形'}}を底面とみると、#a{${name}}になっている`,
    quiz: choose('残った水は、どんな立体の形？', tet ? '三角錐' : s === 'wedge' ? '三角柱' : '底面が台形の四角柱', [
      tet ? ['三角柱', '水の形の、とがっている所を見よう。頂点に集まっているよ'] : ['三角錐', '手前の面と、おくの面を見よう。同じ形が平行に向かい合っているよ'],
      ['直方体', '水面が、底の面と平行ではないよ'],
      tet ? ['四角錐', '底になっている面は、何角形かな'] : null,
    ]),
    ...tip,
    why: tet
      ? why('どの面を、底面にするといい？', '直方体の角では、3つの辺がどれも垂直に集まっている。その2つの辺を底面の三角形に使えば、残りの1つが高さになる。', [{ fig: fig.body(), note: `水の形のまま、まっすぐに置いた図。底の三角形（$${f.n(a)}$ cm と $${f.n(B)}$ cm）を底面とみると、高さは容器の $${f.n(h)}$ cm` }], '水面の三角形を底面にすると、高さが分からなくて計算できない。')
      : why('たおれた形なのに、柱といえるの？', '柱は、合同で平行な2つの底面をもつ立体。手前の面とおくの面が、その2つの底面になっている。', [{ play: [tip.tween!(0.12), tip.tween!(0.45), tip.tween!(0.8), tip.fig], note: '水面はいつも水平。容器をかたむけると、あふれた分だけこぼれる' }], '「下にある面が底面」とはかぎらない。平行で合同な2つの面をさがそう。'),
  });
  const faceName = s === 'wedge' ? '直角三角形' : s === 'trap' ? '台形' : '直角三角形';
  b.group({
    label: '底面積を求める',
    goal: `底面とみる#b{${faceName}}の面積を求める`,
    desc: `${faceName}の面積は $${f.u(S, 'cm2')}$`,
    quiz:
      s === 'trap'
        ? choose('台形の面積の式は、どれ？', `$[1/2]×(${f.n(h)}+${f.n(x!)})×${f.n(a)}$`, [
            [`$(${f.n(h)}+${f.n(x!)})×${f.n(a)}$`, 'それは、台形2つ分の平行四辺形の面積だよ'],
            [`$[1/2]×(${f.n(h)}+${f.n(x!)})×${f.n(B)}$`, `$${f.n(B)}$ cm は、おくへの長さだよ。手前の面だけを見よう`],
            [`$${f.n(h)}×${f.n(a)}$`, 'それは、容器の面ぜんぶの面積だよ'],
          ])
        : choose(tet ? `$${f.n(h)}$ cm の辺を高さとみるときの、#b{底面積}の式は？` : '#b{底面積}を求める式は、どれ？', tet ? `$[1/2]×${f.n(a)}×${f.n(B)}$` : `$[1/2]×${f.n(a)}×${f.n(h)}$`, [
            [tet ? `$${f.n(a)}×${f.n(B)}$` : `$${f.n(a)}×${f.n(h)}$`, 'それは長方形の面積だよ。水の面は、その半分の三角形'],
            tet ? [`$[1/3]×${f.n(a)}×${f.n(B)}$`, '$[1/3]$ は、体積を求めるときにかけるよ'] : [`$[1/2]×${f.n(a)}×${f.n(B)}$`, `$${f.n(B)}$ cm は、おくへの長さだよ。手前の三角形だけを見よう`],
            [`$[1/2]×${f.n(B)}×${f.n(h)}$`, tet ? `$${f.n(h)}$ cm は、いま高さとみている辺だよ。底面は、のこりの2つの辺` : 'それは、横から見た長さだよ。手前の面を見よう'],
          ]),
  });
  if (s === 'trap') {
    b.step(eq('#b{底面積}', `[1/2]×(${f.n(h)}+${f.n(x!)})×${f.n(a)}`), { label: '台形の面積の式', desc: `平行な2つの辺は $${f.n(h)}$ cm と $${f.n(x!)}$ cm、そのあいだの長さが $${f.n(a)}$ cm`, fig: fig.body(), why: whyTrap(f, h, x!, a, { a: 5.6, c: Math.max(1.4, (5.6 * qnum(x!)) / qnum(h)), h: 3.4, x: 0 }) });
    b.step(eq('#b{底面積}', `[1/2]×${f.n(qadd(h, x!))}×${f.n(a)}`), { label: 'かっこの中を計算', desc: `$${f.n(h)}+${f.n(x!)}=${f.n(qadd(h, x!))}$` });
    b.step(eq('#b{底面積}', `#b{${f.n(S)}}`), { label: '底面積を計算する', desc: `$${f.n(qadd(h, x!))}×${f.n(a)}=${f.n(qmul(qadd(h, x!), a))}$ の半分`, fig: fig.body({ S: f.u(S, 'cm2') }) });
  } else {
    const y = tet ? B : h;
    b.step(eq('#b{底面積}', `[1/2]×${f.n(a)}×${f.n(y)}`), { label: '三角形の面積の式', desc: tet ? `水の形のまま、まっすぐに置いて考える。底は、$${f.n(a)}$ cm と $${f.n(y)}$ cm の辺が垂直な直角三角形` : `直角をはさむ2つの辺が $${f.n(a)}$ cm と $${f.n(y)}$ cm`, ...(tet ? fig.settle(b.figure!) : { fig: fig.body() }), why: whyTri(f, a, y, { a: 6, h: Math.max(3, Math.min(6, (6 * qnum(y)) / qnum(a))), x: 6 }) });
    b.step(eq('#b{底面積}', `#b{${f.n(S)}}`), { label: '底面積を計算する', desc: `$${f.n(a)}×${f.n(y)}=${f.n(qmul(a, y))}$ の半分で、$${f.n(S)}$`, fig: fig.body({ S: f.u(S, 'cm2') }) });
  }
  const H = tet ? h : B;
  const end = w === 'v' ? `#e{${f.u(V, 'cm3')}}` : `#a{${f.n(V)}}`;
  b.group({
    label: '水の体積を求める',
    goal: '残った#a{水の体積}を求める',
    desc: `$${tet ? '[1/3]×' : ''}${f.n(S)}×${f.n(H)}=${f.n(V)}$ で、${cm3(f, V)}`,
    quiz: choose('#a{水の体積}の式は、どれ？', `$${tet ? '[1/3]×' : ''}${f.n(S)}×${f.n(H)}$`, [
      tet ? [`$${f.n(S)}×${f.n(H)}$`, 'それは三角柱の体積だよ。先がとがっているときは？'] : [`$[1/3]×${f.n(S)}×${f.n(H)}$`, 'これは柱だから、$[1/3]$ はかけないよ'],
      tet ? null : qeq(h, B) ? null : [`$${f.n(S)}×${f.n(h)}$`, `$${f.n(h)}$ cm は、底面の中の長さだよ。2つの底面のあいだの長さは？`],
      [`$${f.n(all)}×[1/${tet ? 2 : 3}]$`, '見た目で決めずに、底面と高さから計算しよう'],
    ]),
  });
  if (tet) {
    b.step(eq('#a{水の体積}', `[1/3]×#b{${f.n(S)}}×#c{${f.n(H)}}`), { label: '数を入れる', desc: `三角錐だから、$[1/3]$ をかける`, why: whyThird('pyr', f.u(qmul(S, H), 'cm3')) });
    const rows = thirdRows(f, qt(S), H);
    rows.forEach((r, i) => b.step(eq('#a{水の体積}', i === rows.length - 1 ? end : r.m), { label: r.label, desc: r.desc, ...(i === rows.length - 1 && w === 'v' ? { fig: fig.body({ V: f.u(V, 'cm3') }) } : {}) }));
  } else {
    b.step(eq('#a{水の体積}', `#b{${f.n(S)}}×#c{${f.n(H)}}`), { label: '高さをかける', desc: `2つの底面のあいだの長さは、おく行きの $${f.n(H)}$ cm` });
    b.step(eq('#a{水の体積}', end), { label: '水の体積を計算する', desc: `$${f.n(S)}×${f.n(H)}=${f.n(V)}$`, ...(w === 'v' ? { fig: fig.body({ V: f.u(V, 'cm3') }) } : {}) });
  }
  const part = s === 'wedge' ? '$[1/2]$' : s === 'trap' ? '' : '$[1/6]$';
  const chk =
    s === 'trap'
      ? `水の深さの平均は $(${f.n(h)}+${f.n(x!)})÷2=${f.n(half(qadd(h, x!)))}$ cm。底面積をかけると、$${f.n(G)}×${f.n(half(qadd(h, x!)))}=${f.n(V)}$`
      : `残る水は、いっぱいのときのちょうど ${part} になる。容器の体積は $${f.n(a)}×${f.n(B)}×${f.n(h)}=${f.n(all)}$ だから、$${f.n(all)}×${s === 'wedge' ? '[1/2]' : '[1/6]'}=${f.n(V)}$`;
  if (w === 'v') return { answer: cm3(f, V), check: `${chk} で、同じになった`, doneGoal: '水の体積が求められた！' };
  b.group({ label: '容器の底面積', goal: '容器をもどして、底の面積を求める', desc: `$${f.n(a)}×${f.n(B)}=${f.n(G)}$` });
  const back = fig.back(b.figure!, 'x', f.u(V, 'cm3'));
  b.step(eq('#b{容器の底}', `${f.n(a)}×${f.n(B)}`), { label: '容器をまっすぐもどす', desc: '水の形は変わっても、水の体積は変わらない', ...back, why: why('かたむきをもどすと、水の量は変わる？', '変わらない。形が変わるだけで、体積は同じ。', [{ play: [back.tween!(0.12), back.tween!(0.5), back.fig], note: `どの向きでも、水は ${cm3(f, V)} のまま` }], '新しくこぼれたり、ふえたりしていないことを、問題文で確かめよう。'), fresh: true });
  b.step(eq('#b{容器の底}', `#b{${f.n(G)}}`), { label: '計算する', desc: `$${f.n(a)}×${f.n(B)}=${f.n(G)}$` });
  depthGroup(b, f, qt(G), qt(V), {
    what: '深さ',
    goal: '体積の式をつくって、水の#e{深さ}を求める',
    first: { fig: back.fig },
    last: (v) => fig.back(b.figure!, v, f.u(V, 'cm3')).fig,
    desc: `底面積 $${f.n(G)}$、高さ $x$ の直方体の体積が $${f.n(V)}$`,
    ng: [[`$${f.n(S)}×x=${f.n(V)}$`, `$${f.n(S)}$ は、かたむけていたときの底面積だよ。いまの底の面は？`]],
    why: whyWater(back.fig),
  });
  return { answer: `深さ ${cm(f, d)}`, check: s === 'trap' ? `かたむけたときの両はしの深さ $${f.n(h)}$ cm と $${f.n(x!)}$ cm の、ちょうど真ん中になる。$(${f.n(h)}+${f.n(x!)})÷2=${f.n(d)}$ で、同じになった` : `水は、いっぱいのときのちょうど ${part} だから、深さも容器の高さの ${part} になる。$${f.n(h)}×${s === 'wedge' ? '[1/2]' : '[1/6]'}=${f.n(d)}$ で、同じになった`, doneGoal: '水の深さが求められた！' };
}

/* ---- 別の容器にうつす ---- */

export function solvePour(b: Builder, p: Of<'pour'>, f: Fm): Out {
  const { r, h, R } = p,
    cube = p.t === 'cube';
  const cone = p.f === 'cone',
    cyl = p.f === 'cyl';
  const from = cone ? '円錐' : cyl ? '円柱' : '半球';
  const S1 = pi(sq(r));
  const V = cone ? tMul(tMul(S1, h!), THIRD) : cyl ? tMul(S1, h!) : tMul(ballV(r), Q(1, 2));
  const S2 = cube ? qt(sq(R)) : pi(sq(R)),
    x = over(V, S2);
  const fig = new PourFig(p.f, p.t, { r: qnum(r), h: h ? qnum(h) : qnum(r), R: qnum(R), d: 1 }, { r: f.u(r), ...(h ? { h: f.u(h) } : {}), R: f.u(R), end: f.u(x, 'cm') });
  const to = cube ? `底面が1辺 $${f.n(R)}$ cm の正方形の容器` : `底面の半径が $${f.n(R)}$ cm の円柱の容器`;
  b.start([], { label: '問題の図', desc: `${from}の容器いっぱいの水を、${to}にうつす`, goal: 'うつした水の深さを求める', fig: fig.start() });
  b.group({
    label: 'はじめの水の体積',
    goal: `${from}の容器に入っている#a{水の体積}を求める`,
    desc: `水の体積は ${cm3(f, V)}`,
    quiz: cone
      ? choose('円錐の容器の#a{水の体積}の式は、どれ？', `$[1/3]×π×${f.n(r)}^2×${f.n(h!)}$`, [
          [`$π×${f.n(r)}^2×${f.n(h!)}$`, 'それは円柱の体積だよ。円錐は、その何分の1だったかな'],
          [`$[1/2]×π×${f.n(r)}^2×${f.n(h!)}$`, '円錐は、円柱の何分の1だったかな。水をうつす実験を思い出そう'],
          [`$[1/3]×π×${f.n(R)}^2×${f.n(h!)}$`, `$${f.n(R)}$ cm は、うつしたあとの容器の長さだよ`],
        ])
      : cyl
        ? choose('円柱の容器の#a{水の体積}の式は、どれ？', `$π×${f.n(r)}^2×${f.n(h!)}$`, [
            [`$[1/3]×π×${f.n(r)}^2×${f.n(h!)}$`, '$[1/3]$ をかけるのは、円錐のときだよ'],
            [`$2π×${f.n(r)}×${f.n(h!)}$`, 'それは側面積の式だよ'],
            [`$π×${f.n(R)}^2×${f.n(h!)}$`, `$${f.n(R)}$ cm は、うつしたあとの容器の長さだよ`],
          ])
        : choose('半球の容器の#a{水の体積}の式は、どれ？', `$[4/3]π×${f.n(r)}^3×[1/2]$`, [
            [`$[4/3]π×${f.n(r)}^3$`, 'それは、球ぜんぶの体積だよ'],
            [`$4π×${f.n(r)}^2×[1/2]$`, 'それは表面積の式だよ。体積は、半径を3回かける'],
            [`$[1/3]×π×${f.n(r)}^3$`, 'それは円錐の体積だよ。球の公式を思い出そう'],
          ]),
  });
  const L = '#a{水の体積}';
  if (cone) {
    b.step(eq(L, `[1/3]×π×#b{${f.n(r)}^2}×#c{${f.n(h!)}}`), { label: '円錐の体積の式', desc: `底面の半径 $${f.n(r)}$ cm、高さ $${f.n(h!)}$ cm の円錐`, why: whyThird('cone', f.u(tMul(S1, h!), 'cm3')) });
    b.step(eq(L, `[1/3]×${f.q(S1)}×${f.n(h!)}`), { label: '2乗を計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(S1.c)}$` });
    const rows = thirdRows(f, S1, h!);
    rows.forEach((q, i) => b.step(eq(L, i === rows.length - 1 ? `#a{${f.q(V)}}` : q.m), { label: q.label, desc: q.desc }));
  } else if (cyl) {
    b.step(eq(L, `π×#b{${f.n(r)}^2}×#c{${f.n(h!)}}`), { label: '円柱の体積の式', desc: `底面の半径 $${f.n(r)}$ cm、高さ $${f.n(h!)}$ cm の円柱`, why: whyCircle(f, r) });
    b.step(eq(L, `${f.q(S1)}×${f.n(h!)}`), { label: '2乗を計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(S1.c)}$` });
    b.step(eq(L, `#a{${f.q(V)}}`), { label: '計算する', desc: `$${f.n(S1.c)}×${f.n(h!)}=${f.n(V.c)}$ だから、$${f.q(V)}$` });
  } else {
    const c = qmul(sq(r), r),
      k = cancel(3, [{ v: c }], f);
    b.step(eq(L, `[4/3]π×#b{${f.n(r)}^3}×[1/2]`), { label: '半球の体積の式', desc: '球の体積 $[4/3]πr^3$ の、ちょうど半分', why: whyCube(f, r) });
    b.step(eq(L, `[4/3]π×${f.n(c)}×[1/2]`), { label: '3乗を計算する', desc: `$${f.n(r)}×${f.n(r)}×${f.n(r)}=${f.n(c)}$` });
    b.step(eq(L, `[2/3]π×${f.n(c)}`), { label: '分数どうしをかける', desc: '$[4/3]×[1/2]=[2/3]$' });
    if (k && c.d === 1) b.step(eq(L, `[2/~{3}{1}]π×~{${c.n}}{${c.n / 3}}`), { label: '3 で約分する', desc: `$${c.n}÷3=${c.n / 3}$` });
    b.step(eq(L, `#a{${f.q(V)}}`), { label: '計算する', desc: k && c.d === 1 ? `$2×${c.n / 3}=${f.n(V.c)}$ だから、$${f.q(V)}$` : `$2×${f.n(c)}=${f.n(dbl(c))}$。それを 3 でわって、$${f.q(V)}$` });
  }
  const mv = fig.move(b.figure!);
  b.add(eq(L, '#b{底面積}×#e{深さ}'), {
    label: '水をうつす',
    goal: 'うつしたあとの、水の形を考える',
    desc: `水の体積は、うつしても変わらない。新しい水の形は、${cube ? '四角柱' : '円柱'}`,
    quiz: choose('水をうつすと、変わらないのはどれ？', '水の体積', [
      ['水の深さ', '入れ物の太さが変わると、深さも変わるよ'],
      ['水の底面積', '底の広さは、新しい容器の底と同じになるよ'],
    ]),
    ...mv,
    why: why('うつすと、何が変わって、何が変わらない？', '**体積**は変わらない。変わるのは、底面積と深さ。', [{ play: [mv.tween!(0.09), mv.tween!(0.35), mv.tween!(0.65), mv.fig], note: `左の ${cm3(f, V)} が、そのまま右へうつる` }], '底が広い容器にうつすほど、水は浅くなる。'),
    fresh: true,
  });
  b.group({
    label: '新しい容器の底面積',
    goal: 'うつしたあとの容器の、#b{底面積}を求める',
    desc: `底面積は $${f.u(S2, 'cm2')}$`,
    quiz: cube ? undefined : choose('新しい容器の#b{底面積}の式は、どれ？', `$π×${f.n(R)}^2$`, [[`$π×${f.n(r)}^2$`, 'それは、はじめの容器の円だよ'], [`$2π×${f.n(R)}$`, 'それは円周の式だよ']]),
  });
  if (cube) {
    b.step(eq('#b{底面積}', `${f.n(R)}×${f.n(R)}`), { label: '底面積の式を書く', desc: `1辺 $${f.n(R)}$ cm の正方形` });
    b.step(eq('#b{底面積}', `#b{${f.n(S2.c)}}`), { label: '計算する', desc: `$${f.n(R)}×${f.n(R)}=${f.n(S2.c)}$` });
  } else circleRows(b, f, R, '#b{底面積}', { why: null });
  depthGroup(b, f, S2, V, {
    what: '深さ',
    goal: '体積の式をつくって、水の#e{深さ}を求める',
    first: { fig: mv.fig },
    last: (v) => fig.done(v),
    desc: `底面積 $${f.q(S2)}$、高さ $x$ の柱の体積が $${f.q(V)}$`,
    ng: [qeq(r, R) && !cube ? null : [`$${f.q(S1)}×x=${f.q(V)}$`, `$${f.q(S1)}$ は、はじめの容器の円の面積だよ`]],
    why: whyWater(mv.fig),
  });
  return { answer: `深さ ${cm(f, x)}`, check: `深さ ${cm(f, x)} の水の体積を計算してみる。$${f.q(S2)}×${f.q(x)}=${f.q(V)}$ で、はじめの水の体積と同じになった`, doneGoal: '水の深さが求められた！' };
}

/* ---- 球をしずめる・球を入れた容器に水を入れる ---- */

/** 球の体積（n 個分）を求めるまとまり */
function ballGroup(b: Builder, f: Fm, r: Rat, n: number, fig?: Scene): Qt {
  const one = ballV(r),
    V = tMul(one, Q(n));
  b.group({
    label: n > 1 ? `球 ${n} 個分の体積` : '球の体積を求める',
    goal: n > 1 ? `#d{球}${n} 個分の体積を求める` : '#d{球}の体積を求める',
    desc: `#d{球}の体積は ${cm3(f, one)}${n > 1 ? `。${n} 個分で ${cm3(f, V)}` : ''}`,
    quiz: choose('#d{球}1個の体積の式は、どれ？', `$[4/3]π×${f.n(r)}^3$`, [
      [`$4π×${f.n(r)}^2$`, 'それは表面積の式だよ。体積は、半径を3回かける'],
      [`$[1/3]π×${f.n(r)}^3$`, 'それは円錐の公式とまざっているよ'],
      [`$[4/3]π×${f.n(r)}×3$`, `$${f.n(r)}^3$ は、$${f.n(r)}$ を3回かけることだよ`],
    ]),
  });
  b.step(eq('#d{球の体積}', `[4/3]π×${f.n(r)}^3`), { label: '球の体積の式を書く', desc: `半径 $${f.n(r)}$ cm の球`, ...(fig ? { fig } : {}), why: whyCube(f, r) });
  volRows(f, r).forEach((x) => b.step(eq('#d{球の体積}', x.m), { label: x.label, desc: x.desc }));
  b.step(eq('#d{球の体積}', n > 1 ? f.q(one) : `#d{${f.q(one)}}`), { label: '計算する', desc: mulV(f, r) });
  if (n > 1) {
    b.step(eq(`#d{${n} 個分}`, `${f.q(one)}×${n}`), { label: `${n} 個分の式を書く`, desc: `同じ球が ${n} 個ある`, fresh: true });
    b.step(eq(`#d{${n} 個分}`, `#d{${f.q(V)}}`), { label: `${n} 個分を計算する`, desc: `$${f.n(one.c)}×${n}=${f.n(V.c)}$ だから、$${f.q(V)}$` });
  }
  return V;
}
export function solveSink(b: Builder, p: Of<'sink'>, f: Fm): Out {
  const { R, r, n } = p;
  const S = pi(sq(R)),
    V = tMul(ballV(r), Q(n)),
    x = over(V, S);
  const fig = new SinkFig({ R: qnum(R), r: qnum(r), n }, { R: f.u(R), r: f.u(r) });
  b.start([], { label: '問題の図', desc: `底面の半径 $${f.n(R)}$ cm の円柱の容器に水が入っている。半径 $${f.n(r)}$ cm の鉄の球を${n > 1 ? ` ${n} 個` : ''}しずめる`, goal: '水面が何 cm 上がるかを求める', fig: fig.start() });
  const go = fig.sink(b.figure!);
  b.add(eq('#e{上がったぶんの体積}', '#d{球の体積}'), {
    label: '球をしずめる',
    goal: '水面が上がるわけを考える',
    desc: '水は、球におしのけられて上へ行く。上がったぶんの体積は、球の体積と同じ',
    quiz: choose('水面が上がったぶんの体積は、何と同じ？', '球の体積', [
      ['はじめに入っていた水の体積', 'はじめの水の量は、関係しないよ。何が新しく入ったかな'],
      ['球の表面積', '面積と体積は、くらべられないよ'],
      ['容器の体積', '容器ぜんぶがいっぱいになったわけではないよ'],
    ]),
    ...go,
    why: why('なぜ、球の体積と同じだけふえるの？', '球のあった所には、水は入れない。その場所の水が、上へおし上げられるから。', [{ play: [go.tween!(0.1), go.tween!(0.45), go.tween!(0.7), go.fig], note: '#e{赤い円柱}の体積 ＝ しずめた#d{球}の体積' }], 'おふろに入ると、お湯がふえたように見えるのと同じ。球が**ぜんぶ水の中**に入っているときの話。'),
  });
  ballGroup(b, f, r, n);
  b.group({
    label: '容器の底面積',
    goal: '円柱の容器の、#b{底面積}を求める',
    desc: `$π×${f.n(R)}^2=${f.q(S)}$`,
    quiz: choose('上がった水の部分は、どんな立体？', `底面の半径が $${f.n(R)}$ cm の円柱`, [
      [`底面の半径が $${f.n(r)}$ cm の円柱`, `$${f.n(r)}$ cm は球の半径だよ。水は、容器いっぱいに広がっているよ`],
      ['半球', '水面は、どこも平らだよ'],
    ]),
  });
  circleRows(b, f, R, '#b{底面積}');
  depthGroup(b, f, S, V, {
    what: '上がる高さ',
    goal: '上がったぶんを円柱とみて、#e{高さ}を求める',
    first: { fig: go.fig },
    last: (v) => fig.after(v, { hot: true }),
    desc: `上がったぶんは、底面積 $${f.q(S)}$、高さ $x$ の円柱。その体積が、球の体積 $${f.q(V)}$ と等しい`,
    ng: [[`$${f.pi(sq(r))}×x=${f.q(V)}$`, '水が上がるのは、容器の中ぜんぶ。底面の円は、容器の円だよ']],
    why: why('なぜ、容器の底面積でわるの？', '上がったぶんの水は、容器と同じ太さの、うすい円柱になっているから。', [{ fig: go.fig, note: `#e{赤い円柱}の底面は、容器と同じ半径 $${f.n(R)}$ cm の円` }], '球の体積をそのまま答えにしたり、球の半径の円でわったりしないように。'),
  });
  return { answer: `${cm(f, x)} 上がる`, check: `高さ ${cm(f, x)} の円柱の体積は $${f.q(S)}×${f.q(x)}=${f.q(V)}$ で、しずめた球の体積と同じになった`, doneGoal: '上がる高さが求められた！' };
}
export function solveFill(b: Builder, p: Of<'fill'>, f: Fm): Out {
  const { R, r, V: W } = p;
  const S = pi(sq(R)),
    B = ballV(r),
    T = tAdd(W, B),
    x = over(T, S);
  const fig = new SinkFig({ R: qnum(R), r: qnum(r), n: 1, h: qnum(x.c) }, { R: f.u(R), r: f.u(r) });
  b.start([], { label: '問題の図', desc: `底面の半径 $${f.n(R)}$ cm の円柱の容器に、半径 $${f.n(r)}$ cm の球が入っている。ここに水を ${cm3(f, W)} 入れる`, goal: '水面の高さを求める', fig: fig.before() });
  const go = fig.fill(b.figure!);
  b.add(eq('円柱', '#a{水}+#d{球}'), {
    label: '水を入れる',
    goal: '水面の下にあるものを、ぜんぶ合わせて考える',
    desc: '水と球を合わせると、水面までの高さの、1つの円柱になる',
    quiz: choose('水面の下の部分は、どんな立体になっている？', '#a{水}と#d{球}を合わせた、1つの円柱', [
      ['#a{水}だけの円柱', '水の中には、球も入っているよ。その分だけ、水面が高くなる'],
      ['#d{球}と同じ形', '水は、容器の形に広がるよ'],
    ]),
    ...go,
    why: why('なぜ、水と球をたすの？', '水面の下の円柱には、水と球の両方がつまっているから。', [{ play: [go.tween!(0.12), go.tween!(0.5), go.fig], note: '円柱の体積 ＝ 水の体積 ＋ 球の体積' }], '水の体積だけを底面積でわると、球の分だけ低い答えになってしまう。'),
  });
  ballGroup(b, f, r, 1);
  b.group({
    label: '水と球をたす',
    goal: '水面の下の、全体の体積を求める',
    desc: `$${f.q(W)}+${f.q(B)}=${f.q(T)}$`,
    quiz: choose('水面の下の円柱の体積は、どれ？', `$${f.q(W)}+${f.q(B)}$`, [
      [`$${f.q(W)}-${f.q(B)}$`, '球の分だけ水面は上がるよ。たすのかな、ひくのかな'],
      [`$${f.q(W)}$ だけ`, '円柱の中には、球も入っているよ'],
    ]),
  });
  b.step(eq('円柱', `#a{${f.q(W)}}+#d{${f.q(B)}}`), { label: '数を入れる', desc: '入れた水と、球の体積をたす', why: whyPi(f, W.c, B.c, '+'), fresh: true });
  b.step(eq('円柱', f.q(T)), { label: '計算する', desc: `$${f.n(W.c)}+${f.n(B.c)}=${f.n(T.c)}$` });
  b.group({ label: '容器の底面積', goal: '円柱の容器の、#b{底面積}を求める', desc: `$π×${f.n(R)}^2=${f.q(S)}$` });
  circleRows(b, f, R, '#b{底面積}');
  depthGroup(b, f, S, T, {
    what: '水面の高さ',
    goal: '体積の式をつくって、#e{水面の高さ}を求める',
    first: { fig: go.fig },
    last: (v) => fig.filled(v),
    desc: `底面積 $${f.q(S)}$、高さ $x$ の円柱の体積が $${f.q(T)}$`,
    ng: [[`$${f.q(S)}×x=${f.q(W)}$`, 'それだと、球の体積が入っていないよ']],
    why: whyWater(go.fig),
  });
  return { answer: cm(f, x), check: `高さ ${cm(f, x)} の円柱の体積は $${f.q(S)}×${f.q(x)}=${f.q(T)}$ になる。球の $${f.q(B)}$ をひくと、水は $${f.q(W)}$ で、問題と同じ。水面は、球のいちばん上${qeq(x.c, dbl(r)) ? 'と、ちょうど同じ高さ' : `（$${f.n(dbl(r))}$ cm）より高いから、球はぜんぶ水の中にある`}`, doneGoal: '水面の高さが求められた！' };
}

/* ---- 円錐・紙コップを転がす ---- */

export function solveRoll(b: Builder, p: Of<'roll'>, f: Fm): Out {
  const { r, r2 } = p,
    cup = p.s === 'cup',
    back = p.w === 'l';
  /* 紙コップは、円錐の上を切り取った形。もとの円錐の母線 x を先に求める */
  const big = cup ? qdiv(qmul(p.l, r), qsub(r, r2!)) : back ? qmul(p.l, r) : p.l;
  const n = qdiv(big, r);
  /* 回転の数は「2.5回転」のように、できるだけ小数で書く */
  const turn = new Fm(true).n,
    times = `${turn(n)}回転`;
  const fig = new RollFig({ l: qnum(big), r: qnum(r), c: cup ? qnum(qsub(big, p.l)) : 0 }, { l: back ? 'x' : f.u(p.l), r: f.u(r), ...(cup ? { big: 'x', r2: f.u(p.r2!) } : {}) });
  const seed = seedOf(p.l, r);
  const rim = cup ? '口の円' : '底面の円',
    rimC = cup ? '口の円周' : '底面の円周';
  b.start([], {
    label: '問題の図',
    desc: cup ? `口の円の半径 $${f.n(r)}$ cm、底の円の半径 $${f.n(r2!)}$ cm、側面のななめの長さ $${f.n(p.l)}$ cm の紙コップを転がす` : back ? `底面の半径 $${f.n(r)}$ cm の円錐を転がしたら、ちょうど $${f.n(p.l)}$ 回転してもとの場所にもどった` : `底面の半径 $${f.n(r)}$ cm、#d{母線} $${f.n(p.l)}$ cm の円錐を、頂点を中心にして転がす`,
    goal: back ? '円錐の母線の長さを求める' : 'もとの場所にもどるまでの、回転の数を求める',
    fig: fig.start(),
  });
  const go = fig.go(b.figure!, back ? `${turn(p.l)}回転` : '？回転');
  b.add(eq('転がったきょり', '大きい円の円周'), {
    label: '転がして1周させる',
    goal: '転がった道のりが、どんな線になるかを見る',
    desc: cup ? '側面をのばしていった先の点を中心に、大きい円をえがく' : '頂点は動かない。底面のふちは、#d{母線}を半径とする大きい円の上を通る',
    quiz: choose(cup ? '紙コップが転がってえがく円の、中心はどこ？' : '底面のふちが通る円の#d{半径}は、どの長さ？', cup ? '側面の線をのばして、交わった点' : '#d{母線}', [
      cup ? ['紙コップの底の中心', '底の円も、転がりながら動いているよ'] : ['円錐の#c{高さ}', '高さは、立体の中を通る長さだよ。床にくっついているのは、側面の線'],
      cup ? ['紙コップの口の中心', '口の円は、いちばん外がわを動いているよ'] : ['底面の半径', 'それは、転がっている円のほうの半径だよ'],
      cup ? null : ['底面の直径', '頂点から、床にくっついている線の先までの長さを見よう'],
    ]),
    ...go,
    why: why('なぜ、大きい円をえがくの？', cup ? '紙コップは、円錐の先を切り取った形。もとの円錐の頂点が動かずに、そのまわりをまわる。' : '床にくっついているのは、頂点から底面のふちまでの線（母線）。頂点が動かないから、その先は円をえがく。', [{ play: [0, 0.3, 0.6].map((t) => go.tween!(0.02 + t)).concat(go.fig), note: cup ? '大きい円の半径は、もとの円錐の頂点から、口のふちまでの長さ' : '大きい円の半径は、頂点から底面のふちまでの長さ' }], cup ? `大きい円の半径は、側面の長さ $${f.n(p.l)}$ cm ではない。切り取られた先の分だけ、もっと長い。` : '半径を、円錐の高さとまちがえやすい。床にそっているのは**母線**。'),
  });
  if (cup) {
    const L = p.l,
      A = r,
      a = r2!;
    const k = qsub(A, a);
    /* x の前の数。1 なら書かない */
    /** 半径と母線から、図の高さを出す */
    const up = (rr: Rat, l: Rat): number => Math.sqrt(Math.max(0.01, qnum(l) ** 2 - qnum(rr) ** 2));
    const co = (v: Rat): string => (qeq(v, Q(1)) ? '' : f.n(v));
    b.group({
      label: '大きい円の半径 x を求める',
      goal: '切り取る前の円錐の#e{母線 x} を求める',
      desc: `$x:(x-${f.n(L)})=${f.n(A)}:${f.n(a)}$ を解いて、$x=${f.n(big)}$`,
      quiz: choose(`もとの円錐の母線を $x$ cm とする。小さい円錐の母線は？`, `$(x-${f.n(L)})$ cm`, [
        [`$(x+${f.n(L)})$ cm`, '小さい円錐は、もとの円錐の先の部分。もとより短いよ'],
        [`$${f.n(L)}$ cm`, `$${f.n(L)}$ cm は、残っている紙コップの側面の長さだよ`],
      ]),
    });
    b.step(eq(`#e{x}:(#e{x}-${f.n(L)})`, `${f.n(A)}:${f.n(a)}`), {
      label: '比例式をつくる',
      desc: `小さい円錐は、もとの円錐の縮図。母線の比と、底面の半径の比が等しい`,
      why: why('なぜ、比が等しいといえるの？', '切り取った小さい円錐は、もとの円錐をそのまま小さくした形（縮図）。だから、どの長さも同じ割合で小さくなっている。', [{ fig: new CompFig('もとの円錐と、切り取られた小さい円錐', 'frus', { R: qnum(A), r: qnum(a), h: up(A, big), k: up(a, qsub(big, L)) }, { R: f.u(A), r: f.u(a), m: 'x', l: `x-${f.n(L)}` }).start(), note: `底面の半径が $${f.n(A)}$ cm から $${f.n(a)}$ cm になると、母線は $x$ cm から $(x-${f.n(L)})$ cm になる` }], `小さい円錐の母線は $x$ ではなく、$x-${f.n(L)}$。`),
    });
    b.step(eq(`${co(a)}#e{x}`, `${co(A)}(#e{x}-${f.n(L)})`), { label: '比例式の性質を使う', desc: '外がわどうし、内がわどうしをかけたものが等しい' });
    b.step(eq(`${co(a)}#e{x}`, `${co(A)}#e{x}-${f.n(qmul(A, L))}`), { label: 'かっこをはずす', desc: `$${f.n(A)}×x$ と $${f.n(A)}×${f.n(L)}$ に分ける` });
    b.step(eq(`${co(k)}#e{x}`, f.n(qmul(A, L))), { label: 'x を集める', desc: `$x$ の項を左、数を右に集めると、$${co(A)}x-${co(a)}x=${co(k)}x$` });
    if (!qeq(k, Q(1))) b.step(eq('#e{x}', `#e{${f.n(big)}}`), { label: 'x を求める', desc: `両辺を $${f.n(k)}$ でわる` });
  }
  /* 紙コップは、x が分かったので、図の大きい円の半径にも数を書く */
  const fig2 = cup ? new RollFig({ l: qnum(big), r: qnum(r), c: qnum(qsub(big, p.l)) }, { l: f.u(p.l), r: f.u(r), big: f.u(big), r2: f.u(p.r2!) }) : fig;
  const X = back ? '#d{x}' : `#d{${f.n(big)}}`;
  const c2 = pi(dbl(r));
  b.group({
    label: '2つの円周を書く',
    goal: `大きい円の円周と、${rimC}をくらべる`,
    desc: back ? `底面の円周は $${f.pi(c2.c)}$ cm` : `大きい円は $${f.pi(dbl(big))}$ cm、${rim}は $${f.pi(c2.c)}$ cm`,
    quiz: seed % 2 ? choose(`${rim}が**1回転**すると、どれだけ進む？`, `${rimC}と同じ長さ`, [[`${rim}の直径と同じ長さ`, 'タイヤが1回転するところを思いうかべよう。まわり1周分だけ進むよ'], [cup ? '紙コップの側面の長さ' : '#d{母線}と同じ長さ', cup ? '側面は、転がって進む向きとは、ちがう向きにのびているよ' : '母線は、大きい円の半径だよ']]) : undefined,
  });
  b.step(eq('大きい円の円周', `2π×${X}`), { label: '大きい円の円周', desc: cup ? `半径が $${f.n(big)}$ cm の円` : '半径が#d{母線}の長さの円', ...(cup ? { fig: fig2.done('？回転') } : {}), fresh: true });
  if (!back) b.step(eq('大きい円の円周', f.u(pi(dbl(big)))), { label: '計算する', desc: `$2×${f.n(big)}=${f.n(dbl(big))}$` });
  b.step(eq(`#b{${rimC}}`, `2π×${f.n(r)}`), { label: rimC, desc: `半径 $${f.n(r)}$ cm の円。1回転で、この長さだけ進む`, fresh: true });
  b.step(eq(`#b{${rimC}}`, f.u(c2)), { label: '円周を計算する', desc: `$2×${f.n(r)}=${f.n(c2.c)}$ だから、$${f.pi(c2.c)}$` });
  if (back) {
    b.group({
      label: '式をつくって x を求める',
      goal: '円周の式をつくって、母線 #d{x} を求める',
      desc: `$2πx=${f.pi(c2.c)}×${f.n(p.l)}$ から、$x=${f.n(big)}$`,
      quiz: choose('母線を $x$ cm とすると、どの式になる？', `$2πx=${f.pi(c2.c)}×${f.n(p.l)}$`, [
        [`$x=${f.pi(c2.c)}×${f.n(p.l)}$`, '左には、大きい円の円周が入るよ。円周は 2π×半径'],
        [`$2πx×${f.n(p.l)}=${f.pi(c2.c)}$`, `$${turn(p.l)}$ 回転するのは、小さい底面の円のほうだよ`],
      ]),
    });
    b.step(eq('2π#d{x}', `${f.pi(c2.c)}×${f.n(p.l)}`), { label: '式を立てる', desc: `$${turn(p.l)}$ 回転で進むきょりが、大きい円の円周と等しい`, fresh: true, why: whyTurn(cup) });
    b.step(eq('2π#d{x}', f.pi(qmul(c2.c, p.l))), { label: '右辺を計算する', desc: `$${f.n(c2.c)}×${f.n(p.l)}=${f.n(qmul(c2.c, p.l))}$` });
    b.step(eq('#d{x}', `#e{${f.u(big)}}`), { label: '両辺を 2π でわる', desc: `$π$ は約分で消えて、$${f.n(qmul(c2.c, p.l))}÷2=${f.n(big)}$`, fig: new RollFig({ l: qnum(big), r: qnum(r), c: 0 }, { l: f.u(big), r: f.u(r) }).done(`${turn(p.l)}回転`) });
    return { answer: cm(f, big), check: `母線÷底面の半径 が、回転の数になる。$${f.n(big)}÷${f.n(r)}=${turn(p.l)}$ で、問題と同じになった`, doneGoal: '母線の長さが求められた！' };
  }
  b.group({
    label: '何回転かを求める',
    goal: `大きい円の円周は、${rimC}の#e{何回分}かを求める`,
    desc: `$${f.pi(dbl(big))}÷${f.pi(c2.c)}=${f.n(n)}$`,
    quiz: choose('#e{回転の数}を求める式は、どれ？', `$${f.pi(dbl(big))}÷${f.pi(c2.c)}$`, [
      [`$${f.pi(c2.c)}÷${f.pi(dbl(big))}$`, `大きい円の円周の中に、${rimC}が何回分あるかを考えよう`],
      [`$${f.pi(dbl(big))}-${f.pi(c2.c)}$`, 'それは長さのちがいだよ。何回分かは、わり算で求める'],
      [`$${f.pi(dbl(big))}×${f.pi(c2.c)}$`, '何回分あるかを調べるときは、わり算だよ'],
    ]),
  });
  b.step(eq('回転の数', per(f.pi(dbl(big)), f.pi(c2.c))), { label: '円周どうしをわる', desc: '1回転で進む長さが、何回分あるか', fresh: true, why: whyTurn(cup) });
  b.step(eq('回転の数', `#e{${turn(n)}}`), { label: '計算する', desc: `$π$ は約分で消えて、$${f.n(dbl(big))}÷${f.n(c2.c)}=${turn(n)}$`, fig: fig2.done(times) });
  return { answer: `$${turn(n)}$ 回転`, check: `$2π$ はどちらの円周にもついているから、半径どうしをくらべてもよい。$${f.n(big)}÷${f.n(r)}=${turn(n)}$ で、同じになった`, doneGoal: '回転の数が求められた！' };
}
const whyTurn = (cup: boolean): Why =>
  why('なぜ、円周どうしをくらべるの？', '円が1回転すると、ちょうど**円周の長さ**だけ進むから。', [{ lines: [eq('進む長さ', `${cup ? '口の円周' : '底面の円周'}×回転の数`), eq('大きい円の円周', `${cup ? '口の円周' : '底面の円周'}×回転の数`)], note: '1周してもどるまでに進む長さは、大きい円の円周' }, { text: `どちらの円周にも $2π$ がついている。だから、回転の数は「${cup ? '大きい円の半径÷口の円の半径' : '母線÷底面の半径'}」だけで決まる。` }], '円の面積をくらべるのではない。転がるときに進むのは長さ。');

/* ---- 2つの円錐の側面を合わせて、1つの円にする ---- */

export function solveJoin(b: Builder, p: Of<'join'>, f: Fm): Out {
  const { r1, r2, w } = p,
    l = qadd(r1, r2);
  const fig = new JoinFig({ r1: qnum(r1), r2: qnum(r2) }, { r1: f.u(r1), r2: f.u(r2), l: f.u(l) });
  const c1 = pi(dbl(r1)),
    c2 = pi(dbl(r2)),
    C = tAdd(c1, c2);
  const arc = [f.u(c1), f.u(c2)];
  b.start([], { label: '問題の図', desc: `母線の長さが等しい2つの円錐。底面の半径は $${f.n(r1)}$ cm と $${f.n(r2)}$ cm。側面を合わせると、ちょうど1つの円になる`, goal: w === 'l' ? '2つの円錐の、母線の長さを求める' : '左の円錐の、側面の中心角を求める', fig: fig.start() });
  const net = fig.net(0.7, { arc });
  b.group({
    label: '2つの弧の長さを求める',
    goal: 'おうぎ形の#b{弧の長さ}を、2つとも求める',
    desc: `弧の長さは、それぞれの底面の円周と同じ`,
    quiz: choose('おうぎ形の#b{弧の長さ}は、何と同じ？', 'それぞれの底面の円周', [
      ['それぞれの母線の長さ', '母線は、おうぎ形の半径になるよ'],
      ['それぞれの底面の面積', '長さと面積は、くらべられないよ'],
    ]),
  });
  b.step(eq('#a{左}の弧', `2π×${f.n(r1)}`), { label: '左の弧の式を書く', desc: `底面の半径 $${f.n(r1)}$ cm の円周と同じ`, fig: fig.net(0.7), why: whyArc(f, r1, [fig.start(), fig.net(0.7)]) });
  b.step(eq('#a{左}の弧', `#b{${f.u(c1)}}`), { label: '左の弧の長さ', desc: `$2×${f.n(r1)}=${f.n(c1.c)}$ だから、$${f.pi(c1.c)}$`, fig: fig.net(0.7, { arc: [arc[0], ''] }) });
  b.step(eq('#d{右}の弧', `2π×${f.n(r2)}`), { label: '右の弧の式を書く', desc: `底面の半径 $${f.n(r2)}$ cm の円周と同じ`, fresh: true });
  b.step(eq('#d{右}の弧', `#b{${f.u(c2)}}`), { label: '右の弧の長さ', desc: `$2×${f.n(r2)}=${f.n(c2.c)}$ だから、$${f.pi(c2.c)}$`, fig: net });
  const one = fig.net(0, { arc, l: 'x' });
  const jn = fig.join(b.figure!, one);
  b.group({
    label: '母線を求める',
    goal: '合わせた円の円周から、母線 #e{x} を求める',
    desc: `$2πx=${f.q(C)}$ から、$x=${f.n(l)}$`,
    quiz: choose('合わせてできた円の円周は、どれ？', `$${f.q(c1)}+${f.q(c2)}$`, [
      [`$${f.q(c1)}×${f.q(c2)}$`, '2つの弧をつなげた長さだから、たし算だよ'],
      qeq(r1, r2) ? null : [`$${qnum(r1) < qnum(r2) ? `${f.q(c2)}-${f.q(c1)}` : `${f.q(c1)}-${f.q(c2)}`}$`, '2つの弧が、ぐるっとつながるよ'],
      [`$${f.q(c2)}$ だけ`, '左のおうぎ形の弧も、円周の一部になるよ'],
    ]),
  });
  b.step(eq('2π#e{x}', `${f.q(c1)}+${f.q(c2)}`), { label: '合わせて1つの円にする', desc: '母線はどちらも $x$ cm。だから、半径 $x$ cm の円になる', ...jn, fresh: true, why: why('なぜ、ちょうど1つの円になるの？', '2つのおうぎ形は、半径（母線）が同じ。弧の長さの合計が、その半径の円周と等しいとき、すきまも重なりもなく円になる。', [{ play: [net, fig.net(0.35, {}), one], note: '2つの弧が、大きい円のまわりをちょうど1周する' }], '母線の長さがちがう円錐では、1つの円にはならない。') });
  b.step(eq('2π#e{x}', f.q(C)), { label: '右辺を計算する', desc: `$${f.n(c1.c)}+${f.n(c2.c)}=${f.n(C.c)}$` });
  b.step(eq('#e{x}', w === 'l' ? `#e{${f.u(l)}}` : f.u(l)), { label: '両辺を 2π でわる', desc: `$π$ は約分で消えて、$${f.n(C.c)}÷2=${f.n(l)}$`, fig: fig.net(0, { arc, l: f.u(l) }) });
  const a1 = qdiv(qmul(Q(360), r1), l),
    a2 = qsub(Q(360), a1);
  if (w === 'l') return { answer: cm(f, l), check: `中心角で確かめる。$360×[${f.n(r1)}/${f.n(l)}]=${f.n(a1)}$ と $360×[${f.n(r2)}/${f.n(l)}]=${f.n(a2)}$ をたすと、ちょうど $360$ 度になる`, doneGoal: '母線の長さが求められた！' };
  b.group({
    label: '中心角を求める',
    goal: '#a{左の円錐}の、側面の中心角を求める',
    desc: `$360×[${f.n(r1)}/${f.n(l)}]=${f.n(a1)}$ 度`,
    quiz: choose('#a{左}のおうぎ形の中心角の式は、どれ？', `$360×${per(f.q(c1), f.q(C))}$`, [
      [`$360×${per(f.q(c2), f.q(C))}$`, 'それは、右のおうぎ形の中心角だよ'],
      [`$180×${per(f.q(c1), f.q(C))}$`, '円を1周すると、何度かな'],
      [`$360×${per(f.q(C), f.q(c1))}$`, '分母と分子が逆だよ。円周ぜんぶが、もとになる大きさ'],
    ]),
  });
  b.step(eq('中心角', `360×${per(f.q(c1), f.q(C))}`), { label: '中心角の式を書く', desc: '弧が円周の何倍かと、中心角が 360° の何倍かは同じ', fresh: true, why: whyAng(f, r1, l, a1) });
  b.step(eq('中心角', `360×${f.n(qdiv(r1, l))}`), { label: '約分する', desc: '$π$ どうしも約分できる' });
  b.step(eq('中心角', `#e{${f.n(a1)}°}`), { label: '計算する', desc: `$360×${f.n(qdiv(r1, l))}=${f.n(a1)}$`, fig: fig.net(0, { ang: [`${f.n(a1)}°`, `${f.n(a2)}°`] }) });
  return { answer: `$${f.n(a1)}°$`, check: `右のおうぎ形は $360×[${f.n(r2)}/${f.n(l)}]=${f.n(a2)}$ 度。たすと $${f.n(a1)}+${f.n(a2)}=360$ 度で、ちょうど1つの円になる`, doneGoal: '中心角が求められた！' };
}
