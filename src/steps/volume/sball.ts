/* 球・半球の体積と表面積、球がちょうど入る円柱とのくらべっこ。 */
import { cancel, choose, dbl, eq, gcdN, per, pi, Q, qmul, qnum, seedOf, sq, tAdd, tMul, tSub, type Builder, type Fm, type Of, type Qt, type Rat } from './base.ts';
import type { Scene } from './figs.ts';
import { BallFig, CylFig } from './fround.ts';
import type { Out } from './scone.ts';
import { circlePlan, goalOf } from './sprism.ts';
import { whyBallS, whyBallV, whyCircle, whyCube, whyDia, whyFlat, whyPi, whyRoll } from './whys.ts';
import { why } from '../../kit/build.ts';

const F43 = Q(4, 3);
export const ballV = (r: Rat): Qt => pi(qmul(F43, qmul(sq(r), r)));
const cube = (r: Rat): Rat => qmul(sq(r), r);
/** 3乗した数を、分数で書くとき（小数で入れても、けたが多いと分数になる） */
const fracCube = (f: Fm, c: Rat): boolean => c.d !== 1 && f.n(c).startsWith('[');

/** 体積の公式のわけに使う、円柱との図 */
const canPlay = (fig: BallFig, f: Fm, r: Rat): Scene[] => [fig.can({ hLab: f.u(dbl(r)) }), fig.can({ hLab: f.u(dbl(r)), lv: 2 / 3, ball: false, lab: '[2/3]' })];

/** 球の体積の行（[4/3]π×r^3 → 数）。half なら、半分にした形 */
export function volRows(f: Fm, r: Rat): { m: string; label: string; desc: string }[] {
  const c = cube(r),
    V = ballV(r);
  const k = cancel(3, [{ v: c }], f);
  const out = [{ m: `[4/3]π×${f.n(c)}`, label: '3乗を計算する', desc: `$${f.n(r)}×${f.n(r)}×${f.n(r)}=${f.n(c)}$` }];
  if (k && c.d === 1) out.push({ m: `[4/~{3}{1}]π×~{${c.n}}{${c.n / 3}}`, label: '3 で約分する', desc: `$${c.n}÷3=${c.n / 3}$` });
  else if (fracCube(f, c)) {
    /* 半径が分数のとき。分数の中に分数が入らないように、分子どうし・分母どうしのかけ算に書く */
    const g = gcdN(4, c.d),
      h = gcdN(c.n, 3);
    const mark = (n: number, by: number): string => (by > 1 ? `~{${n}}{${n / by}}` : String(n));
    const how = [...(g > 1 ? [`$4$ と $${c.d}$ を $${g}$ で`] : []), ...(h > 1 ? [`$${c.n}$ と $3$ を $3$ で`] : [])];
    out.push({ m: `[${mark(4, g)}×${mark(c.n, h)}/${mark(3, h)}×${mark(c.d, g)}]π`, label: how.length ? '約分する' : '1つの分数にまとめる', desc: how.length ? `${how.join('、')}わる` : '分子どうし、分母どうしをかける' });
  } else if (V.c.d !== 1 && !(f.dec && !f.n(V.c).startsWith('['))) out.push({ m: `[4×${f.n(c)}/3]π`, label: '分子をかける形に', desc: '3 では約分できない。分子どうしをかける' });
  return out;
}

/** 最後のかけ算を、数で言う */
export function mulV(f: Fm, r: Rat): string {
  const c = cube(r),
    V = ballV(r);
  if (fracCube(f, c)) {
    const g = gcdN(4, c.d),
      h = gcdN(c.n, 3);
    return `分子は $${4 / g}×${c.n / h}=${(4 / g) * (c.n / h)}$、分母は $${3 / h}×${c.d / g}=${(3 / h) * (c.d / g)}$`;
  }
  /* 小数のとき */
  if (c.d !== 1) return `$4×${f.n(c)}=${f.n(qmul(Q(4), c))}$、$${f.n(qmul(Q(4), c))}÷3=${f.n(V.c)}$ だから、$${f.q(V)}$`;
  return c.n % 3 ? `$4×${c.n}=${4 * c.n}$ だから、$${f.q(V)}$` : `$4×${c.n / 3}=${f.n(V.c)}$ だから、$${f.q(V)}$`;
}

export function solveBall(b: Builder, p: Of<'ball'>, f: Fm): Out {
  const { r, w } = p;
  const fig = new BallFig(p.half, { r: f.u(r), ...(p.d ? { d: f.u(dbl(r)) } : {}) });
  const name = p.half ? '半球' : '球';
  b.start([], { label: '問題の図', desc: p.d ? `${name}の#b{直径}は $${f.n(dbl(r))}$ cm` : `${name}の#b{半径}は $${f.n(r)}$ cm`, goal: goalOf(w), fig: fig.start() });
  if (p.d) {
    b.group({
      label: '半径を求める',
      goal: '直径から、#b{半径}を求める',
      desc: `直径 $${f.n(dbl(r))}$ cm の半分で、半径は $${f.n(r)}$ cm`,
      quiz: choose(`この${name}の#b{半径}は、どれ？`, `$${f.u(r)}$`, [
        [`$${f.u(dbl(r))}$`, '図の線は、はしからはしまでの長さだよ'],
        [`$${f.u(dbl(dbl(r)))}$`, '半径は、直径より短いよ'],
      ]),
    });
    b.step(eq('#b{半径}', `${f.n(dbl(r))}÷2`), { label: '直径を半分にする', desc: '公式に入れるのは、中心からの長さ（半径）', why: whyDia(f, dbl(r), b.figure!) });
    b.step(eq('#b{半径}', `#b{${f.u(r)}}`), { label: '半径を計算する', desc: `$${f.n(dbl(r))}÷2=${f.n(r)}$`, fig: fig.start({ half: true }) });
  }
  return w === 'v' ? ballVolume(b, f, r, fig, { half: p.half }) : ballSurface(b, f, r, fig, { half: p.half });
}

/** 球・半球の体積 */
export function ballVolume(b: Builder, f: Fm, r: Rat, fig: BallFig, o: { half: boolean }): Out {
  const V = ballV(r),
    H = tMul(V, Q(1, 2)),
    seed = seedOf(r, o.half ? 1 : 2);
  b.add(eq(o.half ? '球の体積' : '体積', '[4/3]π×#b{半径}^3'), {
    label: o.half ? 'まず球の体積を考える' : '球の体積の公式',
    goal: o.half ? '半球の体積の、求め方を決める' : '球の体積の公式を書く',
    desc: o.half ? '半球は、球のちょうど半分。まず、球ぜんぶの体積を求める' : '球の体積は $[4/3]πr^3$。$r$ は半径',
    quiz: choose('球の#e{体積}の公式は、どれ？', '$[4/3]πr^3$', [
      ['$4πr^2$', 'それは表面積の公式だよ。体積は、半径を3回かける'],
      ['$[1/3]πr^3$', '円錐の公式とまざっているよ。球は、円錐よりずっと大きい'],
      ['$πr^2$', 'それは円の面積だよ'],
    ]),
    fig: fig.whole(),
    why: whyBallV(f, r, canPlay(fig, f, r)),
  });
  const rows = volRows(f, r);
  b.group({
    label: '数を入れて計算する',
    goal: '半径を入れて、計算する',
    desc: `$[4/3]π×${f.n(cube(r))}=${f.q(V)}$`,
    quiz: seed % 2 && qnum(r) !== 3
      ? choose(`$${f.n(r)}^3$ は、いくつ？`, `$${f.n(cube(r))}$`, [
          [`$${f.n(qmul(r, Q(3)))}$`, `$${f.n(r)}×3$ ではなく、$${f.n(r)}$ を3回かけるよ`],
          [`$${f.n(sq(r))}$`, 'それは2乗だよ。もう1回かけよう'],
          [`$${f.n(qmul(cube(r), r))}$`, '1回、かけすぎているよ'],
        ])
      : choose('次の行は、どれ？', `$[4/3]π×${f.n(cube(r))}$`, [
          [`$[4/3]π×${f.n(qmul(r, Q(3)))}$`, `$${f.n(r)}^3$ は $${f.n(r)}×3$ ではないよ。$${f.n(r)}$ を3回かけよう`],
          [`$[4/3]π×${f.n(sq(r))}$`, 'それは2乗だよ。3乗は、もう1回かける'],
          [`$[4/3]×${f.n(cube(r))}$`, '$π$ が消えてしまっているよ'],
        ]),
  });
  b.step(eq(o.half ? '球の体積' : '体積', `[4/3]π×#b{${f.n(r)}^3}`), { label: '半径を入れる', desc: `公式の $r$ に、半径の $${f.n(r)}$ を入れる` });
  rows.forEach((x, i) => b.step(eq(o.half ? '球の体積' : '体積', x.m), { label: x.label, desc: x.desc, ...(i === 0 ? { why: whyCube(f, r) } : {}) }));
  if (!o.half) {
    b.step(eq('体積', `#e{${f.u(V, 'cm3')}}`), { label: '計算して単位をつける', desc: `${mulV(f, r)}。体積だから、単位は cm³`, fig: fig.total(f.u(V, 'cm3')) });
    const can = pi(qmul(sq(r), dbl(r)));
    return { answer: `$${f.u(V, 'cm3')}$`, check: `球がぴったり入る円柱の体積は $π×${f.n(r)}^2×${f.n(dbl(r))}=${f.q(can)}$ になる。その $[2/3]$ は $${f.q(V)}$ で、同じになった`, doneGoal: '体積が求められた！' };
  }
  b.step(eq('球の体積', f.q(V)), { label: '球の体積を計算する', desc: `${mulV(f, r)}。これが球ぜんぶの体積` });
  b.group({
    label: '半分にする',
    goal: '球の体積を半分にして、半球の体積を求める',
    desc: `$${f.q(V)}÷2=${f.q(H)}$`,
    quiz: choose('半球の体積は、球の体積の何倍？', '$[1/2]$ 倍', [
      ['$[1/3]$ 倍', '球をまん中で切ると、同じ形が何個できるかな'],
      ['$[2/3]$ 倍', '$[2/3]$ は、球と円柱をくらべたときの数だよ'],
    ]),
  });
  b.step(eq('体積', `${f.q(V)}×[1/2]`), { label: '2分の1をかける', desc: '球をまん中で切ると、同じ大きさの半球が2つできる', fig: fig.whole(), why: why('半球の体積は、ちょうど半分でいいの？', 'いい。球を中心を通る平面で切ると、合同な2つの立体になるから。', [{ fig: fig.whole(), note: '下のうすい半球と、上の半球は同じ形' }], '体積はちょうど半分になるけれど、**表面積は半分にならない**。平らな面がふえるから。') });
  b.step(eq('体積', `#e{${f.u(H, 'cm3')}}`), { label: '計算して単位をつける', desc: `$${f.n(V.c)}÷2=${f.n(H.c)}$ だから、$${f.q(H)}$`, fig: fig.total(f.u(H, 'cm3')) });
  const can = pi(cube(r));
  return { answer: `$${f.u(H, 'cm3')}$`, check: `半球がぴったり入る円柱は、高さも $${f.n(r)}$ cm で、体積は $π×${f.n(r)}^2×${f.n(r)}=${f.q(can)}$ になる。その $[2/3]$ は $${f.q(H)}$ で、同じになった`, doneGoal: '体積が求められた！' };
}

/** 球・半球の表面積 */
export function ballSurface(b: Builder, f: Fm, r: Rat, fig: BallFig, o: { half: boolean }): Out {
  const S = pi(qmul(Q(4), sq(r))),
    whole = new BallFig(false, { r: f.u(r) });
  const cm2 = (q: Qt): string => f.u(q, 'cm2');
  if (!o.half) {
    b.add(eq('表面積', '4π×#b{半径}^2'), {
      label: '球の表面積の公式',
      goal: '球の表面積の公式を書く',
      desc: '球の表面積は $4πr^2$。同じ半径の円の、4つ分',
      quiz: choose('球の#e{表面積}の公式は、どれ？', '$4πr^2$', [
        ['$[4/3]πr^3$', 'それは体積の公式だよ。面積は、半径を2回かける'],
        ['$πr^2$', 'それは、円1つの面積だよ。球のまわりは、もっと広い'],
        ['$2πr$', 'それは円周だよ。長さではなく、広さを求めよう'],
      ]),
      fig: fig.whole(),
      why: whyBallS(f, r, whole.can({ side: true, hLab: f.u(dbl(r)) })),
    });
    b.group({
      label: '数を入れて計算する',
      goal: '半径を入れて、計算する',
      desc: `$4π×${f.n(sq(r))}=${f.q(S)}$`,
      quiz: choose('次の行は、どれ？', `$4π×${f.n(sq(r))}$`, [
        [`$4π×${f.n(dbl(r))}$`, `$${f.n(r)}^2$ は $${f.n(r)}×2$ ではないよ。$${f.n(r)}$ を2回かけよう`],
        [`$4×${f.n(sq(r))}$`, '$π$ が消えてしまっているよ'],
        [`$${f.n(sq(qmul(r, Q(4))))}π$`, '2乗するのは、半径だけだよ。4 は、あとからかける'],
      ]),
    });
    b.step(eq('表面積', `4π×#b{${f.n(r)}^2}`), { label: '半径を入れる', desc: `公式の $r$ に、半径の $${f.n(r)}$ を入れる`, why: why('どこまでが2乗なの？', '$r^2$ の「2」がついているのは、$r$ だけ。先に2乗を計算して、それから 4 をかける。', [{ lines: [eq('正しい', `4π×${f.n(r)}^2=4π×${f.n(sq(r))}`), eq('まちがい', `(4π×${f.n(r)})^2`)], note: 'かっこがないときは、すぐ左の数だけを2乗する' }], '$4$ と半径を、先にかけないように。') });
    b.step(eq('表面積', `4π×${f.n(sq(r))}`), { label: '2乗を計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(sq(r))}$` });
    b.step(eq('表面積', `#e{${cm2(S)}}`), { label: '計算して単位をつける', desc: `$4×${f.n(sq(r))}=${f.n(S.c)}$ だから、$${f.q(S)}$。面積の単位は cm²`, fig: fig.total(cm2(S)) });
    return { answer: `$${cm2(S)}$`, check: `球がぴったり入る円柱の側面は、たて $${f.n(dbl(r))}$ cm、横 $${f.pi(dbl(r))}$ cm。面積は $${f.n(dbl(r))}×${f.pi(dbl(r))}=${f.q(S)}$ で、同じになった`, doneGoal: '表面積が求められた！' };
  }
  const A = tMul(S, Q(1, 2)),
    D = pi(sq(r)),
    T = tAdd(A, D);
  const both = fig.start({ half: true });
  const paint = (o2: { side?: boolean; flat?: boolean }): Scene => ({ ...both, els: [...fig.body(o2), ...fig.labels({ half: true })] });
  b.add(eq('表面積', '#a{丸い面}+#b{平らな円}'), {
    label: '面を見つける',
    goal: '半球の、外から見える面をさがす',
    desc: '#a{丸い面}と、下の#b{平らな円}の、2つの面がある',
    quiz: choose('半球の表面積は、どうやって求める？', '球の表面積の半分 ＋ #b{平らな円}の面積', [
      ['球の表面積の半分', '下から見てみよう。切り口の円も、外から見える面だよ'],
      ['球の表面積 ＋ #b{平らな円}の面積', '丸い面は、球の半分しかないよ'],
      ['球の体積の半分', '体積ではなく、面の広さを求めるよ'],
    ]),
    fig: paint({ side: true, flat: true }),
    why: whyFlat(paint({ flat: true })),
  });
  b.group({
    label: '丸い面の面積',
    goal: '球の表面積の半分で、#a{丸い面}の面積を求める',
    desc: `$4π×${f.n(sq(r))}$ の半分で、$${f.q(A)}$`,
    quiz: choose('#a{丸い面}の面積の式は、どれ？', `$4π×${f.n(r)}^2×[1/2]$`, [
      [`$[4/3]π×${f.n(r)}^3×[1/2]$`, 'それは体積の式だよ。面積は、半径を2回かける'],
      [`$4π×${f.n(r)}^2$`, 'それは、球ぜんぶの表面積だよ'],
      [`$π×${f.n(r)}^2×[1/2]$`, '球の表面積は、円4つ分だよ'],
    ]),
  });
  b.step(eq('#a{丸い面}', `4π×#b{${f.n(r)}^2}×[1/2]`), { label: '丸い面の式を書く', desc: '球の表面積 $4πr^2$ の、ちょうど半分', fig: paint({ side: true }), why: whyBallS(f, r, whole.can({ side: true, hLab: f.u(dbl(r)) })) });
  b.step(eq('#a{丸い面}', `4π×${f.n(sq(r))}×[1/2]`), { label: '2乗を計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(sq(r))}$` });
  b.step(eq('#a{丸い面}', `${f.q(S)}×[1/2]`), { label: '球の表面積を計算', desc: `$4×${f.n(sq(r))}=${f.n(S.c)}$ だから、球ぜんぶなら $${f.q(S)}$` });
  b.step(eq('#a{丸い面}', `#a{${f.q(A)}}`), { label: '半分にする', desc: `$${f.n(S.c)}÷2=${f.n(A.c)}$` });
  const plan = circlePlan(f, r);
  b.group({ label: '平らな円の面積', goal: '#b{平らな円}の面積を求める', desc: `半径 $${f.n(r)}$ cm の円だから、$${f.q(D)}$` });
  b.step(eq('#b{平らな円}', plan.rows[0].m), { label: '円の面積の式を書く', desc: `切り口は、球と同じ半径 $${f.n(r)}$ cm の円`, fig: paint({ flat: true }), why: whyCircle(f, r) });
  b.step(eq('#b{平らな円}', `#b{${f.q(D)}}`), { label: '円の面積を計算する', desc: plan.rows[1].desc });
  b.group({
    label: 'ぜんぶの面をたす',
    goal: '2つの面をたして、表面積を求める',
    desc: `$${f.q(A)}+${f.q(D)}=${f.q(T)}$`,
    quiz: choose('$π$ のついた数を計算すると、どれ？', `$${f.q(T)}$`, [
      [`$${f.n(T.c)}$`, '$π$ が消えてしまっているよ'],
      [`$${f.n(T.c)}π^2$`, 'たし算では、$π$ は $π$ のまま。$x+x$ が $x^2$ にならないのと同じ'],
      [`$${f.q(A)}$`, '平らな円の分を、たしわすれているよ'],
    ]),
  });
  b.step(eq('表面積', `#a{${f.q(A)}}+#b{${f.q(D)}}`), { label: '数を入れる', desc: '丸い面と、平らな円をたす', fig: paint({ side: true, flat: true }), why: whyPi(f, A.c, D.c, '+') });
  b.step(eq('表面積', `#e{${cm2(T)}}`), { label: 'たして単位をつける', desc: `$${f.n(A.c)}+${f.n(D.c)}=${f.n(T.c)}$ だから、$${f.q(T)}$`, fig: fig.total(cm2(T), { flat: true }) });
  return { answer: `$${cm2(T)}$`, check: `円の面積 $${f.q(D)}$ をもとに考える。丸い面は円2つ分、平らな面は円1つ分。合わせて円3つ分で、$${f.q(D)}×3=${f.q(T)}$`, doneGoal: '表面積が求められた！' };
}

/* ---- 球が、ちょうど入る円柱 ---- */

export function solveFit(b: Builder, p: Of<'fit'>, f: Fm): Out {
  const { r, w } = p,
    h = dbl(r);
  const fig = new BallFig(false, { r: f.u(r) });
  const V = ballV(r),
    C = pi(qmul(sq(r), h)),
    S = pi(qmul(Q(4), sq(r)));
  const goal = w === 'gap' ? '円柱と球のあいだの、すきまの体積を求める' : w === 'v' ? '球の体積が、円柱の何倍かを求める' : '球の表面積と、円柱の側面積をくらべる';
  b.start([], { label: '問題の図', desc: `半径 $${f.n(r)}$ cm の球が、円柱の中にちょうど入っている`, goal, fig: fig.can({}) });
  b.group({
    label: '円柱の高さを見つける',
    goal: '円柱の底面の半径と#c{高さ}を見つける',
    desc: `球が上下にぴったりついているから、高さは球の直径 $${f.n(h)}$ cm`,
    quiz: choose('円柱の#c{高さ}は、どの長さと同じ？', '球の直径', [
      ['球の半径', '球は、円柱の上の面にも下の面にも、くっついているよ'],
      ['球のまわりの長さ', '図を見よう。球の上のはしから下のはしまでは、まっすぐはかるよ'],
    ]),
  });
  b.step(eq('#c{円柱の高さ}', `#b{${f.n(r)}}×2`), { label: '高さは直径と同じ', desc: '球の上のはしから、下のはしまで。球の直径と同じ長さ', why: why('「ちょうど入る」って、どういうこと？', '球が、円柱の側面にも、上の面・下の面にも、くっついているということ。', [{ fig: fig.can({ hLab: f.u(h) }), note: `底面の半径は球の半径と同じ $${f.n(r)}$ cm、高さは球の直径と同じ $${f.n(h)}$ cm` }], '高さを、半径の長さとまちがえないように。') });
  b.step(eq('#c{円柱の高さ}', `#c{${f.u(h)}}`), { label: '高さを計算する', desc: `$${f.n(r)}×2=${f.n(h)}$`, fig: fig.can({ hLab: f.u(h) }) });
  if (w === 's') {
    b.group({
      label: '円柱の側面積',
      goal: '#c{円柱の側面積}を求める',
      desc: `$${f.n(h)}×${f.pi(dbl(r))}=${f.q(S)}$`,
      quiz: choose('#c{円柱の側面積}の式は、どれ？', `$${f.n(h)}×(2π×${f.n(r)})$`, [
        [`$π×${f.n(r)}^2×${f.n(h)}$`, 'それは円柱の体積だよ'],
        [`$${f.n(r)}×(2π×${f.n(r)})$`, '円柱の高さは、球の直径と同じだったね'],
        [`$${f.n(h)}×π×${f.n(r)}^2$`, '側面をひらいた長方形の横は、円の面積ではなく円周だよ'],
      ]),
    });
    b.step(eq('#c{円柱の側面積}', `${f.n(h)}×(2π×${f.n(r)})`), { label: '側面積の式を書く', desc: '側面をひらくと、たてが高さ、横が円周の長方形', fig: fig.can({ hLab: f.u(h), side: true }), why: whyRoll(f, r, new CylFig(r, h, { r: f.u(r), h: f.u(h) }).rolls([0, 0.35, 0.7, 1], f.u(pi(dbl(r))))) });
    b.step(eq('#c{円柱の側面積}', `${f.n(h)}×${f.pi(dbl(r))}`), { label: '円周を計算する', desc: `$2×${f.n(r)}=${f.n(dbl(r))}$ だから、$${f.pi(dbl(r))}$` });
    b.step(eq('#c{円柱の側面積}', `#c{${f.u(S, 'cm2')}}`), { label: '側面積を計算する', desc: `$${f.n(h)}×${f.pi(dbl(r))}=${f.q(S)}$` });
    b.group({
      label: '球の表面積',
      goal: '#a{球の表面積}を求める',
      desc: `$4π×${f.n(r)}^2=${f.q(S)}$`,
      quiz: choose('#a{球の表面積}の式は、どれ？', `$4π×${f.n(r)}^2$`, [
        [`$[4/3]π×${f.n(r)}^3$`, 'それは体積の公式だよ'],
        [`$4π×${f.n(h)}^2$`, `$${f.n(h)}$ cm は直径だよ。公式に入れるのは半径`],
        [`$π×${f.n(r)}^2$`, 'それは円1つの面積だよ'],
      ]),
    });
    b.step(eq('#a{球の表面積}', `4π×${f.n(r)}^2`), { label: '公式に数を入れる', desc: `球の表面積は $4πr^2$`, fig: fig.whole(), why: whyBallS(f, r, fig.can({ side: true, hLab: f.u(h) })), fresh: true });
    b.step(eq('#a{球の表面積}', `4π×${f.n(sq(r))}`), { label: '2乗を計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(sq(r))}$` });
    b.step(eq('#a{球の表面積}', `#a{${f.u(S, 'cm2')}}`), { label: '表面積を計算する', desc: `$4×${f.n(sq(r))}=${f.n(S.c)}$` });
    b.add(eq('#a{球の表面積}', '#c{円柱の側面積}'), { label: 'くらべる', goal: '2つの面積をくらべる', desc: `どちらも $${f.u(S, 'cm2')}$ で、ちょうど等しい`, fig: fig.can({ hLab: f.u(h), side: true, v: f.u(S, 'cm2') }), why: why('いつも等しくなるの？', '半径がどんな長さでも、球の表面積と、ちょうど入る円柱の側面積は等しくなる。', [{ lines: [eq('円柱の側面積', '2r×2πr=4πr^2'), eq('球の表面積', '4πr^2')], note: '半径を $r$ として計算しても、同じ式になる' }], '等しいのは**側面積**だけ。円柱の表面積は、上と下の円の分だけ大きい。') });
    return { answer: `等しい（どちらも $${f.u(S, 'cm2')}$）`, check: `円の面積 $${f.pi(sq(r))}$ で考えても、球の表面積は円4つ分で $${f.pi(sq(r))}×4=${f.q(S)}$ で、同じになった`, doneGoal: '面積をくらべられた！' };
  }
  b.group({
    label: '円柱の体積を求める',
    goal: '#c{円柱の体積}を求める',
    desc: `$π×${f.n(r)}^2×${f.n(h)}=${f.q(C)}$`,
    quiz: choose('#c{円柱の体積}の式は、どれ？', `$π×${f.n(r)}^2×${f.n(h)}$`, [
      [`$π×${f.n(r)}^2×${f.n(r)}$`, '円柱の高さは、球の直径と同じだったね'],
      [`$2π×${f.n(r)}×${f.n(h)}$`, 'それは側面積だよ。底面の円の面積に、高さをかけよう'],
      [`$π×${f.n(h)}^2×${f.n(h)}$`, `$${f.n(h)}$ cm は直径だよ。円の面積は半径で計算する`],
    ]),
  });
  b.step(eq('#c{円柱の体積}', `π×${f.n(r)}^2×${f.n(h)}`), { label: '円柱の式を書く', desc: '底面積×高さ', fig: fig.can({ hLab: f.u(h), side: true }), why: whyCircle(f, r) });
  b.step(eq('#c{円柱の体積}', `${f.pi(sq(r))}×${f.n(h)}`), { label: '2乗を計算する', desc: `$${f.n(r)}×${f.n(r)}=${f.n(sq(r))}$` });
  b.step(eq('#c{円柱の体積}', `#c{${f.q(C)}}`), { label: '円柱を計算する', desc: `$${f.n(sq(r))}×${f.n(h)}=${f.n(C.c)}$` });
  b.group({
    label: '球の体積を求める',
    goal: '#a{球の体積}を求める',
    desc: `$[4/3]π×${f.n(r)}^3=${f.q(V)}$`,
    quiz: choose('#a{球の体積}の式は、どれ？', `$[4/3]π×${f.n(r)}^3$`, [
      [`$4π×${f.n(r)}^2$`, 'それは表面積の公式だよ'],
      [`$[4/3]π×${f.n(h)}^3$`, `$${f.n(h)}$ cm は直径だよ。公式に入れるのは半径`],
      [`$[1/3]π×${f.n(r)}^3$`, '球は、円柱よりは小さいけれど、そこまで小さくはないよ'],
    ]),
  });
  b.step(eq('#a{球の体積}', `[4/3]π×${f.n(r)}^3`), { label: '公式に数を入れる', desc: '球の体積は $[4/3]πr^3$', fig: fig.whole(), why: whyCube(f, r), fresh: true });
  volRows(f, r).forEach((x) => b.step(eq('#a{球の体積}', x.m), { label: x.label, desc: x.desc }));
  b.step(eq('#a{球の体積}', `#a{${f.q(V)}}`), { label: '球を計算する', desc: mulV(f, r) });
  if (w === 'gap') {
    const G = tSub(C, V);
    b.group({
      label: 'すきまの体積を求める',
      goal: '円柱から球をひいて、すきまの体積を求める',
      desc: `$${f.q(C)}-${f.q(V)}=${f.q(G)}$`,
      quiz: choose('すきまの体積は、どうやって求める？', '#c{円柱} − #a{球}', [
        ['#c{円柱} ＋ #a{球}', '球の分だけ、円柱の中がうまっているよ'],
        ['#a{球} − #c{円柱}', '大きいほうから、小さいほうをひこう'],
      ]),
    });
    b.step(eq('すきま', `#c{${f.q(C)}}-#a{${f.q(V)}}`), { label: '円柱から球をひく', desc: '円柱の中で、球が入っていない所の体積', fig: fig.can({ hLab: f.u(h) }), why: whyPi(f, C.c, V.c, '-'), fresh: true });
    b.step(eq('すきま', `#e{${f.u(G, 'cm3')}}`), { label: '計算して単位をつける', desc: `$${f.n(C.c)}-${f.n(V.c)}=${f.n(G.c)}$ だから、$${f.q(G)}$` });
    return { answer: `$${f.u(G, 'cm3')}$`, check: `球は円柱の $[2/3]$ だから、すきまは円柱の $[1/3]$ になる。$${f.q(C)}×[1/3]=${f.q(G)}$ で、同じになった`, doneGoal: 'すきまの体積が求められた！' };
  }
  b.group({
    label: '何倍かを求める',
    goal: '球の体積が、円柱の体積の何倍かを求める',
    desc: `$${f.q(V)}÷${f.q(C)}=[2/3]$`,
    quiz: choose('「球の体積は、円柱の何倍」の式は、どれ？', `$${per(f.q(V), f.q(C))}$`, [
      [`$${per(f.q(C), f.q(V))}$`, '「円柱の何倍」だから、円柱がもとになる大きさ。もとになるほうで、わろう'],
      [`$${f.q(C)}-${f.q(V)}$`, 'それは、ちがいの大きさだよ。何倍かは、わり算で求める'],
    ]),
  });
  b.step(eq('球÷円柱', per(`#a{${f.q(V)}}`, `#c{${f.q(C)}}`)), { label: '球を円柱でわる', desc: 'もとになる大きさ（円柱）でわる', fig: fig.can({ hLab: f.u(h) }), fresh: true, why: whyBallV(f, r, canPlay(fig, f, r)) });
  /* 球の体積が分数のとき：÷250 を、分母の ×250 に書きかえてから約分する */
  const down = V.c.d !== 1 && C.c.d === 1 && V.c.n % C.c.n === 0;
  if (down) b.step(eq('球÷円柱', `[${V.c.n}/${V.c.d}×${C.c.n}]`), { label: '1つの分数にまとめる', desc: `$π$ は約分で消える。$÷${C.c.n}$ は、分母に $${C.c.n}$ をかけるのと同じ` });
  b.step(eq('球÷円柱', '#e{[2/3]}'), { label: '約分する', desc: down ? `$${V.c.n}÷${C.c.n}=${V.c.n / C.c.n}$ だから、$[2/3]$` : `$π$ どうしも約分できる。$${f.n(V.c)}÷${f.n(C.c)}=[2/3]$`, fig: fig.can({ hLab: f.u(h), lv: 2 / 3, ball: false, lab: '[2/3]' }) });
  return { answer: '$[2/3]$ 倍', check: `円柱の体積の $[2/3]$ を計算すると、$${f.q(C)}×[2/3]=${f.q(V)}$ で、球の体積と同じになった`, doneGoal: '何倍かが求められた！' };
}
