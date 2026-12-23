/* 比例のグラフ。
 *   graph … y＝ax のグラフをかく（表 → 点 → 直線 → 特徴 → 2点だけでかく）
 *   onp   … グラフが、ある点を通るかどうかを、式で確かめる
 *   match … いくつかの式とグラフを、組にする（右上がり・右下がり → 通る点で見分ける） */
import { Q, Q1, qdecPlaces, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { FuncFig } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { dotp, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { makeTools, seeded } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rList, rNum, vals } from '../../kit/vals.ts';
import { nMx, pMx, qnum } from '../../math/num.ts';
import { alt, altPro, around, checkSize, fitPlane, flat, flatPro, isDec, labelAt, nameLine, neat, nOf, offAxis, pro, proMx, proPen, ptMx, px, rCoef, scaleOf, sOf, spotAt, stairsFig, subLine, whyDown, whyStraight, yAt, type Mod, type Pro } from './core.ts';

/** 小数の比例定数は、分数になおしたときの分母だけ進むと、整数の点に来る */
const stepOf = (l: Pro): number => l.a.d;

/* ================ graph ================ */

interface Gr {
  k: 'graph';
  l: Pro;
}
const whyStep = (l: Pro): Why => {
  const d = stepOf(l);
  return why(
    `なぜ、xを${d}ずつ進めるの？`,
    `$x$ が $${d}$ の倍数なら、$${nMx(l.a)}×x$ の分母が約分されて、$y$ が**整数**になる。点が、ちょうど方眼の交点に来る。`,
    [{ lines: [ctr(`x=1" なら "y=${nMx(l.a)}`), ctr(`x=${d}" なら "y=${nMx(l.a)}×${d}=${nMx(qmul(l.a, Q(d)))}`)], note: '分数のままの点は、方眼の間に来るので、正確にとりにくい' }],
    `$[${Math.abs(l.a.n)}/${d}]$ は「右へ $${d}$、${l.a.n < 0 ? '下' : '上'}へ $${Math.abs(l.a.n)}$」。横とたてを逆にしないように。`,
  );
};
function solveGraph(p: Gr): ReturnType<Mod<Gr>['solve']> {
  const { l } = p,
    b = steps(),
    d = stepOf(l),
    neg = l.a.n < 0,
    N = (q: Rat | number): string => nOf(l, q);
  const xs = [-2, -1, 0, 1, 2].map((k) => Q(k * d)),
    ys = xs.map((x) => yAt(l, x));
  const F = new FuncFig({ xs, ys: (x) => yAt(l, x), dec: l.dec, h: 268 }),
    g = F.g;
  const line = g.line('f', qnum(l.a), 0),
    y1 = ys[3];
  b.start(eq('y', proPen(l)), {
    label: '問題の式',
    goal: `$y=${proMx(l)}$ のグラフをかく`,
    desc: '表をつくって、点をとり、線で結ぶ',
    fig: F.scene({ y: 'none', alt: 'x だけが入った表と、座標平面' }),
  });
  const back = ys[1];
  b.group({
    label: '表をつくる',
    goal: 'いくつかの $x$ で、$y$ を計算する',
    desc: `$x$ に $${N(xs[0])}$、$${N(xs[1])}$、$0$、$${N(xs[3])}$、$${N(xs[4])}$ を入れて、$y$ を計算する`,
    quiz: choose(`$x=${N(xs[1])}$ のとき、$y$ の値は？`, `$y=${N(back)}$`, [
      [`$y=${N(qneg(back))}$`, '符号のきまりを思い出そう。負の数をかけると、符号が変わるよ'],
      [`$y=${nMx(Q(l.a.n - d * l.a.d, l.a.d), l.dec)}$`, 'たすのではなく、かけるよ'],
      [`$y=${N(ys[0])}$`, `それは $x=${N(xs[0])}$ のときだよ`],
    ]),
  });
  b.step([3, 4].map((i) => eq('y', subLine(l, xs[i]))), { label: 'xが正の数のとき', desc: `$x=${N(xs[3])}$、$x=${N(xs[4])}$ を入れる`, fig: F.scene({ y: [3, 4], dots: 'none', pick: { 3: 'c', 4: 'c' }, alt: '表の右の2つの列がうまった' }), fresh: true, ...(d > 1 ? { why: whyStep(l) } : {}) });
  b.step(eq('y', `#d{${qeq(l.a, Q1) ? '1' : qeq(l.a, Q(-1)) ? '-1' : N(l.a)}}×#b{0}=#c{0}`), { label: 'xが 0 のとき', desc: 'どんな数に $0$ をかけても $0$', fig: F.scene({ y: [2, 3, 4], dots: 'none', pick: { 2: 'c' }, alt: 'x＝0 のとき y＝0' }), fresh: true });
  b.step([1, 0].map((i) => eq('y', subLine(l, xs[i]))), { label: 'xが負の数のとき', desc: `$x=${N(xs[1])}$、$x=${N(xs[0])}$ を入れる。符号に気をつける`, fig: F.scene({ y: 'all', dots: 'none', pick: { 0: 'c', 1: 'c' }, alt: '表がぜんぶうまった' }), fresh: true });
  b.add(ctr(xs.slice(0, 3).map((x, i) => ptMx(x, ys[i], l.dec, true)).join('"　"')), {
    label: '点をとる',
    goal: '表の列を、1つずつ点にする',
    desc: `上の段が $x$ 座標、下の段が $y$ 座標。右の2つは $${ptMx(xs[3], ys[3], l.dec)}$ と $${ptMx(xs[4], ys[4], l.dec)}$`,
    fig: F.scene({ y: 'all', drops: [0, 1, 2, 3, 4], alt: '表の5つの列が、点になってグラフに落ちた' }),
    fresh: true,
    quiz: choose(`表の $x=${N(xs[3])}$ の列は、どの点になる？`, `$${ptMx(xs[3], y1, l.dec)}$`, [
      [`$${ptMx(y1, xs[3], l.dec)}$`, '左が $x$ 座標、右が $y$ 座標だよ'],
      [`$${ptMx(xs[3], qneg(y1), l.dec)}$`, '$y$ の符号を、表で見直そう'],
      [`$${ptMx(qneg(xs[3]), y1, l.dec)}$`, '$x$ の符号を、表で見直そう'],
    ]),
  });
  b.add(say('点は、**原点を通る直線**の上にならんでいる'), {
    label: '直線をひく',
    goal: '点を通る線をひく',
    desc: '点の先まで、まっすぐのばしてひく',
    fig: F.scene({ y: 'all', on: line, eq: `y=${proPen(l)}`, alt: `${altPro(l)} の直線` }),
    fresh: true,
    why: whyStraight(l),
    quiz: choose('5つの点を、どうつなぐ？', '点を通る直線を、はしまでひく', [
      ['両はしの点で、線をとめる', '$x$ は、もっと大きい数や小さい数にもなれるよ'],
      ['点と点を、曲線でつなぐ', '点のならび方を、ものさしを当てるつもりで見てみよう'],
      ['点だけでよい。線はひかない', '間の $x$（$0.5$ など）にも、$y$ はあるよ'],
    ]),
  });
  const sc = scaleOfBoard(F);
  const stair = offAxis(g.stair('s', [0, 0], d, qnum(y1), { tx: `+${d}`, ty: sOf(l, y1), py: 'c' }), sc);
  const feature = (els: El[]): Scene => F.scene({ y: 'all', on: [...line, ...els], alt: `右へ ${d} 進むと、${neg ? '下' : '上'}へ ${alt(N(Q(Math.abs(y1.n), y1.d)))}` });
  b.add(say(`右へ $#b{${d}}$ 進むと、${neg ? '下' : '上'}へ $#c{${N(Q(Math.abs(y1.n), y1.d))}}$ → **${neg ? '右下がり' : '右上がり'}**`), {
    label: 'グラフの向きを見る',
    goal: '$x$ が増えると $y$ がどうなるかを、グラフで見る',
    desc: `比例定数 $#d{${N(l.a)}}$ が${neg ? '負の数' : '正の数'}なので、$x$ が増えると $y$ は${neg ? '減る' : '増える'}`,
    fig: feature(neat(stair, feature)),
    fresh: true,
    why: whyDown(l),
    quiz: choose(`$y=${proMx(l)}$ のグラフは、どんな向き？`, neg ? '右下がりの直線' : '右上がりの直線', [
      [neg ? '右上がりの直線' : '右下がりの直線', '比例定数の符号を見よう'],
      neg && ['右下がりなので、比例のグラフではない', '比例定数が負の数でも、比例だよ'],
      ['原点を通らない直線', '$x=0$ のとき、$y$ はいくつだったかな'],
    ]),
  });
  const short = F.scene({ y: [2, 3], dots: [2, 3], pick: { 3: 'e' }, on: line, eq: `y=${proPen(l)}`, alt: `原点と点 (${d}, ${alt(N(y1))}) だけを使って、直線をひく` });
  b.add(ctr(`"O"(0," "0)"　と　"${ptMx(d, y1, l.dec, true)}`), {
    label: 'はやくかく方法',
    goal: '点が2つだけでも、かけることを知る',
    desc: `**原点**と、**もう1つの点** $${ptMx(d, y1, l.dec)}$ を通る直線をひけばよい`,
    fig: short,
    fresh: true,
    why: why('なぜ、点は2つでよいの？', '2つの点を通る直線は、**1本しかない**。比例のグラフは、かならず原点を通るから、あと1つでよい。', [{ play: [F.scene({ y: [2], alt: '原点だけ' }), F.scene({ y: [2, 3], pick: { 3: 'e' }, alt: 'もう1つの点' }), short], note: '原点 → もう1つの点 → 直線', ms: 900 }], 'もう1つの点は、原点から少しはなれた、方眼の交点を選ぶとずれにくい。'),
    quiz: choose('はやくかくには、原点とどの点を結ぶ？', `$${ptMx(d, y1, l.dec)}$`, [
      [`$${ptMx(y1, d, l.dec)}$`, `$x=${d}$ のとき、$y$ はいくつ？`],
      [`$${ptMx(d, qneg(y1), l.dec)}$`, '符号に気をつけよう'],
      d > 1 ? [`$${ptMx(1, y1, l.dec)}$`, `$x=1$ のとき、$y$ は $${N(l.a)}$ だよ`] : [`$${ptMx(0, y1, l.dec)}$`, '$x=0$ のとき、$y$ は $0$ だよ'],
    ]),
  });
  const x3 = 3 * d;
  return b.done({
    answer: `原点と点 $${ptMx(d, y1, l.dec)}$ を通る、${neg ? '**右下がり**' : '**右上がり**'}の直線`,
    check: `かいた直線をのばすと、$x=${x3}$ の所は $y=${N(yAt(l, x3))}$。式に入れても $y=${subLine(l, x3)}$ で、合っている！`,
    doneGoal: 'グラフがかけた！',
  });
}
const scaleOfBoard = (F: FuncFig): { kx: number; ky: number } => (F.board ? { kx: F.board.kx, ky: F.board.ky } : scaleOf(F.g));
export const graphMod: Mod<Gr> = {
  kind: {
    k: 'graph',
    name: 'グラフをかく',
    group: 'グラフ',
    sub: '表から点をとって、直線に',
    form: '$y=$ {0} $x$ のグラフ',
    f: [{ name: '比例定数', keys: ['frac'], ops: '-.', size: 'm' }],
    ex: [vals('graph', [2]), vals('graph', [-1]), vals('graph', ['[2/3]']), vals('graph', ['-[3/2]']), vals('graph', ['0.5'])],
    note: '$y=x$ なら $1$、$y=-x$ なら $-1$ を入れる',
    preview: (v) => {
      const l = rCoef(v.f[0], 'x の前の数'),
        d = stepOf(l),
        g = fitPlane([[2 * d, 2 * d * qnum(l.a)], [-2 * d, -2 * d * qnum(l.a)]], { h: 230, least: 9, leastY: 8 });
      return g.scene([...g.line('f', qnum(l.a), 0), ...nameLine(g, 'nm', l, `y=${proPen(l)}`)], `${altPro(l)} のグラフ`);
    },
  },
  read: (v) => ({ k: 'graph', l: rCoef(v.f[0], 'x の前の数') }),
  text: (p) => `${flatPro(p.l)} のグラフをかく`,
  ask: (p) => ({ text: '次の比例のグラフをかこう。', lines: [ctr(`y=${proMx(p.l)}`)] }),
  start: (p) => `$y=${proMx(p.l)}$ のグラフをかく`,
  solve: solveGraph,
};

/* ================ onp：点を通るか ================ */

interface Onp {
  k: 'onp';
  l: Pro;
  x: Rat;
  y: Rat;
}
function solveOnp(p: Onp): ReturnType<Mod<Onp>['solve']> {
  const { l, x, y } = p,
    b = steps(),
    N = (q: Rat | number): string => nOf(l, q),
    r = yAt(l, x),
    yes = qeq(r, y);
  const P: P2 = [qnum(x), qnum(y)],
    R: P2 = [qnum(x), qnum(r)];
  const g = fitPlane([P, R], { h: 250, least: 9, leastY: 8 });
  const line = g.line('f', qnum(l.a), 0),
    pt = ptMx(x, y, l.dec);
  const nP = (avoid: readonly El[]): El[] => [dotp('P', P, { pen: 'e', r: 6.4 }), txt('P-n', P, `"P"${pt}`, { ...spotAt(g, P, `"P"${pt}`, around(l), avoid), size: 14, bold: true, pen: 'e', box: true })];
  const nPl = nP([...line, dotp('_', R)]);
  const nm = nameLine(g, 'nm', l, `y=${proPen(l)}`, { avoid: [...nPl, dotp('_', R)] });
  const goal = `グラフが点 $${pt}$ を通るかを調べる`;
  b.start([eq('y', proPen(l)), ctr(`"P"${ptMx(x, y, l.dec, true)}`)], { label: '問題の式と点', goal: 'グラフが点 P を通るかを調べる', desc: goal, fig: g.scene(nP([]), `座標平面の上に点 P(${alt(N(x))}, ${alt(N(y))})`) });
  b.add(eq('y', subLine(l, x)), {
    label: '点のx座標を入れる',
    goal: 'グラフの上では、$y$ がいくつになるかを求める',
    desc: `$x=#b{${N(x)}}$ のとき、グラフの上の点は $y=#c{${N(r)}}$`,
    fig: g.scene([...line, ...nm, dotp('R', R, { pen: 'a', r: 6 }), ...nPl], `x＝${alt(N(x))} のとき、グラフの上の点の y 座標は ${alt(N(r))}`),
    fresh: true,
    why: why('なぜ、式に入れると分かるの？', 'グラフは、$y=ax$ を成り立たせる点 $(x," "y)$ の**集まり**。だから、式が成り立つ点だけが、グラフの上にある。', [{ fig: stairsFig(l, { dx: l.a.d, x0: 0, n: 3 }), note: 'グラフの上のどの点も、$y÷x$ が比例定数と同じ' }]),
    quiz: choose(`$x=${N(x)}$ のとき、$y$ の値は？`, `$y=${N(r)}$`, [
      r.n !== 0 && [`$y=${N(qneg(r))}$`, '符号のきまりを、たしかめよう'],
      !yes && [`$y=${N(y)}$`, 'それは点 P の $y$ 座標。グラフの上の $y$ を、式で計算しよう'],
      [`$y=${nMx(Q(l.a.n * x.d + x.n * l.a.d, l.a.d * x.d), l.dec)}$`, 'たすのではなく、かけるよ'],
    ]),
  });
  b.add(ctr(`#c{${N(r)}}${yes ? '=' : '≠'}#e{${N(y)}}`), {
    label: '点のy座標とくらべる',
    goal: '計算した $y$ と、点 P の $y$ 座標が同じかを見る',
    desc: yes ? '同じだから、点 P はグラフの上にある' : `点 P の $y$ 座標は $${N(y)}$。ちがうので、点 P はグラフの上に無い`,
    fresh: true,
    fig: g.scene([...line, ...nm, ...(yes ? [] : [dotp('R', R, { pen: 'a', r: 6 })]), ...nPl], yes ? '点 P は、直線の上にある' : '点 P は、直線からはずれている'),
    why: why('目で見て決めては、だめ？', '手でかいたグラフは、少しずれることがある。**式で計算すれば**、ぴったりかどうかがはっきり分かる。', [{ lines: ctr(`#d{${N(l.a)}}×#b{${pMx(x, l.dec)}}=#c{${N(r)}}`), note: yes ? `点 P の $y$ 座標 $${N(y)}$ と同じ` : `点 P の $y$ 座標 $${N(y)}$ とはちがう` }]),
    quiz: choose(`グラフは、点 $${pt}$ を通る？`, yes ? '通る' : '通らない', [
      [yes ? '通らない' : '通る', `計算した $y$ と、点 P の $y$ 座標をくらべよう`],
      ['この式だけでは、分からない', '$x$ を入れれば、グラフの上の $y$ が分かるよ'],
    ]),
  });
  return b.done({
    answer: yes ? `点 $${pt}$ を**通る**` : `点 $${pt}$ を**通らない**`,
    check: x.n
      ? `点 P の $y÷x$ は $${N(y)}÷${x.n < 0 ? `(${N(x)})` : N(x)}=${nMx(Q(y.n * x.d, y.d * x.n), l.dec && qdecPlaces(Q(y.n * x.d, y.d * x.n)) >= 0)}$。比例定数 $${N(l.a)}$ と${yes ? '同じ' : 'ちがう'}。だから${yes ? '通る' : '通らない'}！`
      : `$x=0$ のとき、比例のグラフはかならず原点を通る。だから${yes ? '通る' : '通らない'}！`,
    doneGoal: '通るかどうかが分かった！',
  });
}
export const onpMod: Mod<Onp> = {
  kind: {
    k: 'onp',
    name: '点を通るか',
    group: 'グラフ',
    sub: '式に入れて確かめる',
    form: '$y=$ {0} $x$ のグラフは、\n点（ {1} , {2} ）を通る？',
    f: [
      { name: '比例定数', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'x 座標', keys: ['frac'], ops: '-.', size: 's' },
      { name: 'y 座標', keys: ['frac'], ops: '-.', size: 's' },
    ],
    ex: [vals('onp', [-2, 3, -6]), vals('onp', [3, -2, 6]), vals('onp', ['[1/2]', 4, 2])],
  },
  read(v) {
    const l = rCoef(v.f[0], 'x の前の数', 30),
      x = rNum(v.f[1], 'x 座標'),
      y = rNum(v.f[2], 'y 座標');
    checkSize('x 座標', x, 30, 6);
    checkSize('y 座標', y, 300, 6);
    return { k: 'onp', l: { ...l, dec: isDec(...v.f) && [l.a, x, y, yAt(l, x)].every((q) => qdecPlaces(q) >= 0) }, x, y };
  },
  text: (p) => `${flatPro(p.l)} は、点 (${flat(nOf(p.l, p.x))}, ${flat(nOf(p.l, p.y))}) を通る？`,
  ask: (p) => ({ text: `$y=${proMx(p.l)}$ のグラフは、点 P$${ptMx(p.x, p.y, p.l.dec)}$ を通るかな。` }),
  start: () => 'グラフが点 P を通るかを調べる',
  solve: solveOnp,
};

/* ================ match：グラフと式を組に ================ */

const KANA = ['ア', 'イ', 'ウ', 'エ'];
interface Match {
  k: 'match';
  ls: Pro[];
  /** 式 i のグラフの名前（ア・イ…の番号） */
  who: number[];
}
const mg = new Plane({ x: [-6, 6], y: [-4.3, 4.3], sx: 1, sy: 1, nx: 2, ny: 2, h: 252 });
/** 名前（ア・イ…）を書く所：直線の先の、すぐ横。直線の上に書くと線が切れて見えるので、よこへずらす。
 *  先は2つ（右・左）、ずらす向きも2つ（線の両がわ）あるので、ほかの線・ほかの名前・軸から、いちばんはなれる組み合わせをえらぶ */
function letters(ls: readonly Pro[], who: readonly number[]): El[] {
  const T = px(mg),
    O: P2 = [T.x([0, 0]), T.y([0, 0])];
  /* 直線の向き（画面の px で、長さ 1） */
  const dir = ls.map((l): P2 => {
    const v: P2 = [T.x([1, 0]) - O[0], T.y([0, qnum(l.a)]) - O[1]],
      r = Math.hypot(...v);
    return [v[0] / r, v[1] / r];
  });
  const OFF = 15;
  /* あとで「通る点」と、その座標を書く所 */
  const spots = ls.map((l): P2 => [T.x([l.a.d, l.a.n]), T.y([l.a.d, l.a.n])]);
  const cand = ls.map((l, k) => {
    const a = qnum(l.a),
      x = Math.min(5.4, 3.7 / Math.abs(a));
    /* 先のほうが見分けやすい。じゃまな物があるときだけ、少し内がわ（0.6 の所）に書く */
    return [1, -1, 0.6, -0.6].flatMap((e) =>
      [1, -1].map((s) => {
        const p: P2 = [e * x, e * a * x],
          d: P2 = [-dir[k][1] * OFF * s, dir[k][0] * OFF * s],
          q: P2 = [T.x(p) + d[0], T.y(p) + d[1]];
        /* 自分より近い線があると、どの線の名前か分からない。軸の目もりにも、かからないように */
        const near = Math.min(...dir.filter((_, m) => m !== k).map((u) => Math.abs((q[0] - O[0]) * u[1] - (q[1] - O[1]) * u[0])), Math.abs(q[0] - O[0]) - 8, Math.abs(q[1] - O[1]) - 10);
        const out = q[0] < 14 || q[0] > 329 || q[1] < 14 || q[1] > 240;
        const pts = spots.reduce((s, u) => s + (Math.abs(u[0] - q[0]) < 66 && Math.abs(u[1] - q[1]) < 30 ? 60 : 0), 0);
        return { p, d, q, cost: (out ? 200 : 0) + (Math.abs(e) < 1 ? 8 : 0) + Math.max(0, 30 - near) + pts };
      }),
    );
  });
  let best: number[] = [],
    low = Infinity;
  const go = (k: number, sum: number, got: number[]): void => {
    if (sum >= low) return;
    if (k === ls.length) {
      [low, best] = [sum, got];
      return;
    }
    cand[k].forEach((c, n) => {
      const hit = got.reduce((s, m, h) => s + Math.max(0, 34 - Math.hypot(cand[h][m].q[0] - c.q[0], cand[h][m].q[1] - c.q[1])) * 3, 0);
      go(k + 1, sum + c.cost + hit, [...got, n]);
    });
  };
  go(0, 0, []);
  return ls.map((_, k) => {
    const c = cand[k][best[k]];
    return txt(`k${k}`, c.p, KANA[who[k]], { size: 16, bold: true, box: true, dx: c.d[0], dy: c.d[1] });
  });
}
function matchFig(p: Match, o: { pens?: (Pen | null)[]; at?: number; eqs?: boolean } = {}): Scene {
  const els: El[] = [];
  p.ls.forEach((l, i) => {
    const on = o.at === undefined || o.at === i;
    els.push(...mg.line(`f${i}`, qnum(l.a), 0, { pen: o.pens?.[i] ?? 'k', o: on ? 1 : 0.28, w: on && o.at !== undefined ? 3.6 : 2.6 }));
  });
  const ks = letters(p.ls, p.who);
  if (o.at !== undefined) {
    const l = p.ls[o.at],
      q: P2 = [l.a.d, l.a.n];
    els.push(...mg.guide('gd', q, { x: '', y: '', px: 'b', py: 'c' }), dotp('pt', q, { pen: 'e', r: 6.4, hot: true }));
    const v = ptMx(q[0], q[1]);
    els.push(txt('ptn', q, v, { ...labelAt(mg, l, q, v, ks), size: 14, bold: true, pen: 'e', box: true }));
  }
  els.push(...ks);
  return mg.scene(els, o.at === undefined ? `原点を通る ${p.ls.length} 本の直線。${p.who.map((_, j) => `${KANA[j]}は${qnum(p.ls[p.who.indexOf(j)].a) > 0 ? '右上がり' : '右下がり'}`).join('、')}` : `直線${KANA[p.who[o.at]]}は、点 (${p.ls[o.at].a.d}, ${alt(nMx(p.ls[o.at].a.n))}) を通る`);
}
function solveMatch(p: Match): ReturnType<Mod<Match>['solve']> {
  const { ls, who } = p,
    b = steps(),
    n = ls.length;
  const pos = ls.map((_, i) => i).filter((i) => ls[i].a.n > 0),
    neg = ls.map((_, i) => i).filter((i) => ls[i].a.n < 0),
    pens = ls.map((l): Pen => (l.a.n > 0 ? 'a' : 'e'));
  const form = (i: number): string => `y=${proMx(ls[i])}`;
  const all = ls.map((_, i) => `${form(i)}`);
  b.start(n > 3 ? [ctr(all.slice(0, 2).join('"　　"')), ctr(all.slice(2).join('"　　"'))] : ctr(all.join('"　　"')), { label: '式とグラフ', goal: '式とグラフを、組にする', desc: 'どのグラフも原点を通る。向きと、通る点で見分ける', fig: matchFig(p) });
  if (pos.length && neg.length)
    b.add([say(`#a{右上がり} ${pos.map((i) => KANA[who[i]]).sort().join('・')} ← ${pos.map((i) => `$${form(i)}$`).join('、')}`), say(`#e{右下がり} ${neg.map((i) => KANA[who[i]]).sort().join('・')} ← ${neg.map((i) => `$${form(i)}$`).join('、')}`)], {
      label: '向きで、2つに分ける',
      goal: '比例定数の符号で、グラフを分ける',
      desc: '比例定数が正の数なら右上がり、負の数なら右下がり',
      fig: matchFig(p, { pens }),
      fresh: true,
      why: whyDown(ls[neg[0]]),
      quiz: choose('グラフが**右下がり**になる式は、どれ？', neg.map((i) => `$${form(i)}$`).join('、'), [[pos.map((i) => `$${form(i)}$`).join('、'), '比例定数の符号を見よう'], [ls.map((_, i) => i).filter((i) => i !== neg[0]).map((i) => `$${form(i)}$`).join('、'), '1つずつ、比例定数の符号をたしかめよう'], ls.some((l) => l.a.d > 1) && [ls.map((l, i) => (l.a.d > 1 ? `$${form(i)}$` : '')).filter(Boolean).join('、'), '分数かどうかは、向きに関係ないよ']]),
    });
  const order = [...pos, ...neg];
  order.forEach((i, j) => {
    const l = ls[i],
      d = l.a.d,
      others = [...(l.a.n > 0 ? pos : neg), ...(l.a.n > 0 ? neg : pos)].filter((q) => q !== i);
    b.add(say(`$${form(i)}$ は、$x=#b{${d}}$ のとき $y=#c{${nMx(l.a.n)}}$ → **${KANA[who[i]]}**`), {
      label: `通る点で見分ける（${j + 1}つめ）`,
      goal: '式から通る点を求めて、グラフをさがす',
      desc: `点 $${ptMx(d, l.a.n)}$ を通るのは、グラフ **${KANA[who[i]]}**`,
      fig: matchFig(p, { pens, at: i }),
      fresh: true,
      why:
        j === 0
          ? why('通る点は、どうやって決めるの？', d > 1 ? `分母の $${d}$ を $x$ に入れると、$y$ が整数になる。方眼の交点なので、読みやすい。` : '$x=1$ を入れると、$y$ は比例定数と同じ数になる。いちばんかんたんに見つかる点。', [{ fig: stairsFig(l, { dx: d, n: 2 }), note: `右へ $${d}$、${l.a.n < 0 ? '下' : '上'}へ $${Math.abs(l.a.n)}$ 進んだ所` }])
          : j === 1
            ? why('比例定数が大きいと、どうなる？', '符号をとった大きさが大きいほど、右へ $1$ 進んだときに大きく動く。だから、グラフは**急**になる。', [{ play: [Q(1, 2), Q(1), Q(2), Q(3)].map((q) => mg.scene([...mg.line('f', qnum(q), 0), ...mg.stair('s', [0, 0], 1, qnum(q), {})], `比例定数 ${alt(nMx(q))} の直線`)), note: '$[1/2]$、$1$、$2$、$3$ と大きくすると、だんだん急になる', ms: 800 }])
            : whyStraight(l),
      ...(j < order.length - 1 || order.length < 3
        ? { quiz: choose(`$${form(i)}$ のグラフは、どれ？`, KANA[who[i]], others.map((q) => [KANA[who[q]], ls[q].a.n * l.a.n < 0 ? '比例定数の符号と、グラフの向きをくらべよう' : `$x=${d}$ のとき、$y$ はいくつ？ その点を通るグラフをさがそう`] as [string, string])) }
        : {}),
    });
  });
  const inOrder = KANA.slice(0, n).map((k, j) => `${k} … $${form(who.indexOf(j))}$`);
  const c = order[order.length - 1];
  return b.done({
    answer: inOrder.join('\n'),
    check: `$${form(c)}$ に $x=${-ls[c].a.d}$ を入れると $y=${nMx(-ls[c].a.n)}$。グラフ${KANA[who[c]]}は、点 $${ptMx(-ls[c].a.d, -ls[c].a.n)}$ も通っている！`,
    doneGoal: '式とグラフが組になった！',
  });
}
export const matchMod: Mod<Match> = {
  kind: {
    k: 'match',
    name: 'グラフと式を組に',
    group: 'グラフ',
    sub: '向きと、通る点で見分ける',
    form: '$y=ax$ の $a$ が {0} の\nグラフは、それぞれどれ？',
    f: [{ name: 'a の値', keys: [',', 'frac'], ops: '-', size: 'l' }],
    ex: [vals('match', ['2,-1,[1/2]']), vals('match', ['3,-[2/3],1']), vals('match', ['-3,-[1/2]'])],
    note: '比例定数を「,」でくぎって、2〜4つ入れる',
  },
  read(v) {
    const qs = rList(v.f[0], 'a の値', { minLen: 2, maxLen: 4 });
    qs.forEach((q) => {
      if (!q.n) throw new UserError('a が 0 だと、比例になりません。0 でない数にしてください');
      if (Math.abs(q.n) > 4 || q.d > 5) throw new UserError('方眼の中で見分けられるように、分子は 4 まで、分母は 5 までの数にしてください');
    });
    const ang = qs.map((q) => (Math.atan(qnum(q)) * 180) / Math.PI);
    qs.forEach((q, i) =>
      qs.slice(i + 1).forEach((r, j) => {
        const t = Math.abs(ang[i] - ang[i + 1 + j]);
        if (qeq(q, r)) throw new UserError('同じ数が2回あります。ちがう数をならべてください');
        if (Math.min(t, 180 - t) < 7) throw new UserError(`${flat(nMx(q))} と ${flat(nMx(r))} のグラフは、近すぎて見分けにくいです。もう少しはなれた数にしてください`);
      }),
    );
    const key = qs.map((q) => `${q.n}/${q.d}`).join();
    const who = makeTools(seeded(`match/${key}`)).shuffle(qs.map((_, i) => i));
    return { k: 'match', ls: qs.map((q) => pro(q)), who };
  },
  text: (p) => `${p.ls.map((l) => flatPro(l)).join('、')} のグラフ`,
  ask: (p) => ({ text: `下の図の直線 ${KANA.slice(0, p.ls.length).join('、')} は、次の比例のグラフ。式とグラフを組にしよう。`, lines: p.ls.length > 3 ? [ctr(p.ls.slice(0, 2).map((l) => `y=${proMx(l)}`).join('"　　"')), ctr(p.ls.slice(2).map((l) => `y=${proMx(l)}`).join('"　　"'))] : [ctr(p.ls.map((l) => `y=${proMx(l)}`).join('"　　"'))] }),
  start: () => '式とグラフを、組にする',
  solve: solveMatch,
};
