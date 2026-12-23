/* 動く図形：長方形・正三角形をころがす、円がまわりを1周する、つながれた犬が動ける広さ。
 * ころがる動きは、まっすぐには動かせないので、tween（回転）で書く。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { polar, rot, type P2 } from '../../figure/geom.ts';
import { arc, circ, curve, dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { steps, why } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { qnum } from '../../math/num.ts';
import { ask, askT, CM, CM2, dbl, decOf, Fm, LEN, no, qp, qpMx, qpNum, rLen, rOpt, sq, type Def, type Qp } from './base.ts';
import { two } from './combo.ts';
import { clamp } from './combo2.ts';
import { pic, W } from './figs.ts';
import { whyArea, whyKeep, whyLen, whyPi } from './whys.ts';

/* ---- roll：長方形をころがす ---- */

interface Roll {
  /** たて・よこ・対角線 */
  h: Rat;
  w: Rat;
  g: Rat;
  f: Fm;
}
/** n 回目まで終わって、つぎの回転が u（0〜1）まで進んだ図。trace で、頂点 A の通ったあとを残す */
const rollFig = (d: Roll, n: number, u = 0, o: { hot?: number; final?: boolean } = {}): Scene => {
  const k0 = clamp(qnum(d.h) / qnum(d.w), 0.55, 1.6);
  const w = 312 / (3 + 2 * k0),
    h = w * k0,
    x0 = (W - 312) / 2,
    y = 34;
  /* もとの長方形：A 左上、B 左下、C 右下、D 右上 */
  let ps: P2[] = [[x0, y + h], [x0, y], [x0 + w, y], [x0 + w, y + h]];
  const piv: P2[] = [[x0 + w, y], [x0 + w + h, y], [x0 + 2 * w + h, y], [x0 + 2 * w + 2 * h, y]];
  const rad = [Math.hypot(w, h), w, 0, h];
  const from = [180 - (Math.atan2(h, w) * 180) / Math.PI, 90, 0, 180];
  const els: (El | false)[] = [seg('gr', [8, y], [W - 8, y], { pen: 'g', w: 1.6 })];
  els.push(poly('g0', ps, { pen: 'g', w: 1.3, dash: true, o: n + u > 0 ? 0.8 : 0 }));
  const done = Math.min(4, n);
  for (let i = 0; i < 4; i++) {
    const t = i < done ? 1 : i === done ? u : 0;
    if (t > 0) {
      if (rad[i] > 0) els.push(arc(`t${i}`, piv[i], rad[i], from[i] - 90 * t, from[i], { pen: 'b', w: o.hot === i ? 4.6 : 3.2, hot: o.hot === i }));
      ps = ps.map((p) => rot(p, -90 * t, piv[i]));
    }
    if (o.hot === i && rad[i] > 0) els.push(arc(`f${i}`, piv[i], rad[i], from[i] - 90, from[i], { pie: true, pen: 'd', fill: 0.16, w: 1.2 }));
  }
  const cur = Math.min(3, u > 0 ? n : Math.max(0, n - 1));
  els.push(poly('r', ps, { pen: 'k', fill: 0.07, w: 2.2 }));
  if (n + u > 0 && !o.final && o.hot === undefined) els.push(dotp('pv', piv[cur], { pen: 'e', r: 5 }));
  els.push(dotp('A', ps[0], { pen: 'b', r: 5.5 }));
  const names = 'ABCD';
  ps.forEach((p, i) => {
    /* 名前は、長方形の内がわに置く（弧の線と、ぶつからないように）。対角線の点線にもかからないように、短い辺の向きへ多めにずらす */
    const [a, b] = [ps[(i + 1) % 4], ps[(i + 3) % 4]].map((q) => ({ x: q[0] - p[0], y: q[1] - p[1], l: Math.hypot(q[0] - p[0], q[1] - p[1]) || 1 }));
    const [da, db] = a.l <= b.l ? [15, 8] : [8, 15];
    els.push(txt(`n${i}`, [p[0] + (a.x / a.l) * da + (b.x / b.l) * db, p[1] + (a.y / a.l) * da + (b.y / b.l) * db], names[i], { size: 13, pen: i === 0 ? 'b' : 'k', bold: i === 0 }));
  });
  const H = Math.round(y + Math.max(Math.hypot(w, h), w, h) + 26);
  if (n + u === 0) {
    els.push(txt('i1', [x0 + w / 2, y], d.f.n(d.w) + CM, { pen: 'a', dy: 15, size: 14 }), txt('i0', [x0 + w, y + h / 2], d.f.n(d.h) + CM, { pen: 'a', anchor: 'l', dx: 8, size: 14 }), seg('dg', ps[0], ps[2], { pen: 'd', w: 1.8, dash: true }), txt('i2', [x0 + w / 2, y + h], `"対角線" ${d.f.n(d.g)}${CM}`, { pen: 'd', dy: -14, dx: 22, size: 13 }));
  }
  return pic(H, [els], `直線の上を、すべらずにころがる長方形ABCD。頂点Aの通ったあと`);
};
const sweep = (d: Roll, i: number): { fig: Scene; tween: (t: number) => Scene; ms: number } => ({ fig: rollFig(d, i + 1), tween: (t) => (t < 1 ? rollFig(d, i, t) : rollFig(d, i + 1)), ms: 1500 });
const whyTurn = (play: Scene[]): Why =>
  why('なぜ、弧をえがくの？', 'ころがるとき、下のかどの1点が**動かないで、中心になる**。ほかの点は、そこから同じきょりのまま動くので、弧になる。', [{ play, note: '赤い点が、回転の中心。コンパスのはりと同じ役目', ms: 900 }], '「まっすぐ動く」と思わないこと。すべらずにころがると、かならず回転になる。');
const rollK: Def<Roll> = {
  kind: {
    k: 'roll',
    name: '長方形をころがす',
    group: '動く図形',
    sub: '頂点が動いた長さ',
    form: 'たて {0} cm、よこ {1} cm、\n対角線 {2} cm の長方形を、\nすべらずに1回転ころがす',
    f: [LEN('たて'), LEN('よこ'), LEN('対角線')],
    ex: [vals('roll', [3, 4, 5]), vals('roll', [6, 8, 10]), vals('roll', [5, 12, 13]), vals('roll', [8, 6, 10])],
    note: '求めるのは、左上の頂点 A が動いた長さ',
  },
  read: (v) => {
    const h = rLen(v, 0, 'たて'),
      w = rLen(v, 1, 'よこ'),
      g = rLen(v, 2, '対角線'),
      real = Math.hypot(qnum(h), qnum(w));
    if (Math.abs(real - qnum(g)) > 0.02 * real) throw no(`たてとよこがこの長さだと、対角線は、およそ ${Math.round(real * 10) / 10} cm です。3・4・5 や 6・8・10 のような組にしてください`);
    return { h, w, g, f: new Fm(decOf(v)) };
  },
  text: (d) => `長方形（${d.f.t(d.h)}、${d.f.t(d.w)}、対角線${d.f.t(d.g)}cm）をころがす`,
  ask: (d) => ({ text: `たて $${d.f.n(d.h)}$ cm、よこ $${d.f.n(d.w)}$ cm、対角線 $${d.f.n(d.g)}$ cm の長方形 ABCD を、直線の上ですべらないように右へころがす。辺 BC がまた直線の上にくるまでに、**頂点 A が動いた長さ**を求めよう。` }),
  start: () => '頂点 A が動いた長さを求める',
  fig: (d) => rollFig(d, 0),
  solve(d) {
    const { h, w, g, f } = d,
      b = steps(),
      n = f.n;
    const ls = [g, w, h].map((x) => qdiv(x, Q(2))),
      all = qadd(qadd(ls[0], ls[1]), ls[2]);
    b.start([], { label: '問題の図', desc: '頂点 #b{A} に注目する。右へ1回ころがすごとに、どこへ動くか見ていく', goal: '頂点 A が動いた長さを求める', fig: rollFig(d, 0) });
    b.add(eq('"半径"', `AC=#d{${n(g)}}`), { label: '1回目はCが中心', goal: '1回目の、中心と半径を見つける', desc: `右下の C を中心に、$90°$ まわる。A は、半径 AC（対角線）の弧をえがく`, ...sweep(d, 0), why: whyTurn([rollFig(d, 0), rollFig(d, 0, 0.35), rollFig(d, 0, 0.7), rollFig(d, 1)]), quiz: askT('1回目、A が動く弧の半径は？', '対角線 AC', [['辺 AB', '中心は、右下の C。C から A までの長さだよ'], ['辺 BC', '中心は、右下の C。C から A までの長さだよ']]) });
    b.add(eq('"半径"', `DA=#a{${n(w)}}`), { label: '2回目はDが中心', goal: '2回目の、中心と半径を見つける', desc: `こんどは D が中心。A は、半径 DA（よこの長さ）の弧をえがく`, fresh: true, ...sweep(d, 1), quiz: askT('2回目、中心になる頂点は？', '頂点 D', [['頂点 C', 'C は、もう左に残っているよ。右下のかどを見よう'], ['頂点 A', 'A が中心になるのは、次の回だよ']]) });
    b.add(say('A が中心だから、**A は動かない**'), { label: '3回目はAが中心', goal: '3回目に、A が動くかどうか考える', desc: 'A 自身が中心になる。だから、この回は A が動かない', fresh: true, ...sweep(d, 2), why: why('なぜ、A は動かないの？', '回転の中心は、その場から動かない点。コンパスのはりの先と同じ。', [{ play: [rollFig(d, 2), rollFig(d, 2, 0.5), rollFig(d, 3)], note: 'A をささえにして、長方形だけがまわる', ms: 900 }], '「4回ころがったから、弧も4つ」と数えないように。'), quiz: askT('3回目、A が動く長さは？', '動かない（0）', [['よこの長さの弧', '中心になっているのは、どの頂点かな？'], ['対角線の長さの弧', '中心になっているのは、どの頂点かな？']]) });
    b.add(eq('"半径"', `BA=#a{${n(h)}}`), { label: '4回目はBが中心', goal: '4回目の、中心と半径を見つける', desc: 'B が中心。A は、半径 BA（たての長さ）の弧をえがいて、もとの向きにもどる', fresh: true, ...sweep(d, 3), quiz: askT('4回目、A が動く弧の半径は？', '辺 BA（たて）', [['辺 AD（よこ）', '中心は B だよ。B から A までの長さを見よう'], ['対角線 AC', '中心は B だよ。B から A までの長さを見よう']]) });
    b.group({ label: '3つの弧の長さを求める', goal: 'どの弧も中心角 90°。円の4分の1', desc: `$2π×"半径"×[1/4]$ で、$${f.pi(ls[0])}$、$${f.pi(ls[1])}$、$${f.pi(ls[2])}$`, quiz: ask('1つ目の弧の長さを求める式は？', `2π×${n(g)}×[1/4]`, [[`π×${f.sq(g)}×[1/4]`, 'それは面積の式だよ'], [`2π×${n(g)}×[1/2]`, '1回にまわる角は 90° だよ'], [`2π×${n(h)}×[1/4]`, '1つ目の弧の半径は、対角線だよ']]) });
    b.step(eq('"1回目"', `2π×#d{${n(g)}}×[1/4]=#b{${f.pi(ls[0])}}`), { label: '1回目の弧', desc: '半径は対角線。中心角 $90°$ だから、円周の $[1/4]$', fresh: true, fig: rollFig(d, 4, 0, { hot: 0 }), why: whyLen(g, f) });
    b.step(eq('"2回目"', `2π×#a{${n(w)}}×[1/4]=#b{${f.pi(ls[1])}}`), { label: '2回目の弧', desc: '半径は、よこの長さ', fresh: true, fig: rollFig(d, 4, 0, { hot: 1 }) });
    b.step(eq('"4回目"', `2π×#a{${n(h)}}×[1/4]=#b{${f.pi(ls[2])}}`), { label: '4回目の弧', desc: '半径は、たての長さ', fresh: true, fig: rollFig(d, 4, 0, { hot: 3 }) });
    b.add(eq('"合わせて"', `${f.pi(ls[0])}+${f.pi(ls[1])}+${f.pi(ls[2])}=#b{${f.pi(all)}}`), { label: '全部をたす', goal: '3つの弧を合わせる', desc: `どれも π がついているので、まとめて $${f.pi(all)}$ cm`, fresh: true, fig: rollFig(d, 4, 0, { final: true }), why: whyPi(all, f), quiz: ask('A が動いた長さは、全部でどれ？', f.pi(all), [[f.pi(qadd(ls[0], ls[1])), '4回目の弧も、たそう'], [f.pi(dbl(all)), '1つの弧は、円の4分の1だよ'], [n(all), 'π をつけ忘れているよ']]) });
    return b.done({ answer: `$${f.pi(all)}${CM}$`, check: `3つの弧は、どれも円の $[1/4]$。半径をまとめて $2π×(${n(g)}+${n(w)}+${n(h)})×[1/4]=${f.pi(all)}$ としても、同じ答え！`, doneGoal: 'A が動いた長さが求められた！' });
  },
};

/* ---- rollt：正三角形をころがす ---- */

interface RollT {
  a: Rat;
  f: Fm;
}
const triFig = (d: RollT, n: number, u = 0, o: { hot?: number } = {}): Scene => {
  const s = 96,
    x0 = (W - 3 * s) / 2,
    y = 36;
  let ps: P2[] = [[x0, y], [x0 + s, y], [x0 + s / 2, y + (s * Math.sqrt(3)) / 2]];
  const piv: P2[] = [[x0 + s, y], [x0 + 2 * s, y]],
    from = [180, 120];
  const els: (El | false)[] = [seg('gr', [10, y], [W - 10, y], { pen: 'g', w: 1.6 }), poly('g0', ps, { pen: 'g', w: 1.3, dash: true, o: n + u > 0 ? 0.8 : 0 })];
  for (let i = 0; i < 2; i++) {
    const t = i < n ? 1 : i === n ? u : 0;
    if (o.hot === i) els.push(arc(`f${i}`, piv[i], s, from[i] - 120, from[i], { pie: true, pen: 'd', fill: 0.16, w: 1.2 }), txt(`fa${i}`, polar(piv[i], 32, from[i] - 60), '120°', { pen: 'e', size: 14, box: true }));
    if (t > 0) {
      els.push(arc(`t${i}`, piv[i], s, from[i] - 120 * t, from[i], { pen: 'b', w: o.hot === i ? 4.6 : 3.2, hot: o.hot === i }));
      ps = ps.map((p) => rot(p, -120 * t, piv[i]));
    }
  }
  els.push(poly('r', ps, { fill: 0.07, w: 2.2 }));
  const cur = u > 0 ? n : n - 1;
  if (cur >= 0 && cur < 2) els.push(dotp('pv', piv[cur], { pen: 'e', r: 5 }));
  const c: P2 = [(ps[0][0] + ps[1][0] + ps[2][0]) / 3, (ps[0][1] + ps[1][1] + ps[2][1]) / 3];
  ps.forEach((p, i) => els.push(txt(`n${i}`, [p[0] + (c[0] - p[0]) * 0.3, p[1] + (c[1] - p[1]) * 0.3], 'ABC'[i], { size: 13, pen: i === 0 ? 'b' : 'k', bold: i === 0, o: o.hot !== undefined ? 0 : 1 })));
  els.push(dotp('A', ps[0], { pen: 'b', r: 5.5 }));
  els.push(txt('i0', [x0 + s / 2, y], d.f.n(d.a) + CM, { pen: 'a', dy: 16, size: 15 }));
  return pic(164, [els], '直線の上を、すべらずにころがる正三角形ABC。頂点Aの通ったあと');
};
const rolltK: Def<RollT> = {
  kind: {
    k: 'rollt',
    name: '正三角形をころがす',
    group: '動く図形',
    sub: '頂点が動いた長さ',
    form: '1辺 {0} cm の正三角形を、\nすべらずに1回転ころがす',
    f: [LEN('1辺')],
    ex: [vals('rollt', [6]), vals('rollt', [9]), vals('rollt', [5])],
    note: '求めるのは、左下の頂点 A が動いた長さ',
  },
  read: (v) => ({ a: rLen(v, 0, '1辺'), f: new Fm(decOf(v)) }),
  text: (d) => `1辺${d.f.t(d.a)}cmの正三角形をころがす`,
  ask: (d) => ({ text: `1辺 $${d.f.n(d.a)}$ cm の正三角形 ABC を、直線の上ですべらないように右へころがす。頂点 A が、次に直線の上にくるまでに、**A が動いた長さ**を求めよう。` }),
  start: () => '頂点 A が動いた長さを求める',
  fig: (d) => triFig(d, 0),
  solve(d) {
    const { a, f } = d,
      b = steps(),
      n = f.n(a),
      l = qdiv(dbl(a), Q(3)),
      all = dbl(l);
    b.start([], { label: '問題の図', desc: '頂点 #b{A} に注目する。右へころがすと、どこへ動くか見ていく', goal: '頂点 A が動いた長さを求める', fig: triFig(d, 0) });
    b.add(eq('"半径"', `BA=#a{${n}}`), { label: '1回目はBが中心', goal: '1回目の、中心と半径を見つける', desc: `右下の B を中心にまわる。A は、半径 BA（1辺の長さ）の弧をえがく`, fig: triFig(d, 1), tween: (t) => (t < 1 ? triFig(d, 0, t) : triFig(d, 1)), ms: 1600, why: whyTurn([triFig(d, 0), triFig(d, 0, 0.35), triFig(d, 0, 0.7), triFig(d, 1)]), quiz: askT('1回目、回転の中心になる頂点は？', '頂点 B', [['頂点 A', 'A は動いているよ。その場から動かない点をさがそう'], ['頂点 C', '直線にふれていて、動かない点をさがそう']]) });
    b.add(eq('"半径"', `CA=#a{${n}}`), { label: '2回目はCが中心', goal: '2回目の、中心と半径を見つける', desc: `こんどは C が中心。A は、半径 CA の弧をえがいて、直線の上におりる`, fresh: true, fig: triFig(d, 2), tween: (t) => (t < 1 ? triFig(d, 1, t) : triFig(d, 2)), ms: 1600, quiz: askT('2回目、A が動く弧の半径は？', '1辺の長さ', [['1辺の半分', '中心の C から A まで、の長さだよ'], ['正三角形の高さ', '中心の C から A まで、の長さだよ']]) });
    b.add(eq('"中心角"', '180°-60°=#e{120°}'), { label: '1回にまわる角を求める', goal: '弧の中心角を求める', desc: '直線の角 $180°$ から、正三角形の角 $60°$ をひいた分だけまわる', fresh: true, fig: triFig(d, 2, 0, { hot: 0 }), why: why('なぜ、60° ではないの？', 'まわるのは、**次の辺が直線に重なるまで**。三角形の外がわの角の分だけ、まわることになる。', [{ play: [triFig(d, 0), triFig(d, 0, 0.5), triFig(d, 1)], note: '辺 BC が直線に重なるまで、120° まわる', ms: 1100 }], '正三角形の角 60° と、まわった角 120° をとりちがえやすい。'), quiz: ask('1回にまわる角は、何度？', '120°', [['60°', 'それは正三角形の角。まわった角は、外がわの角だよ'], ['90°', 'それは、長方形をころがしたときだよ'], ['180°', '直線の角から、三角形の角をひこう']]) });
    two(b, { L: '"弧1つ"', ex: `2π×#a{${n}}×[1/3]`, val: `#b{${f.pi(l)}}`, label: '弧1つの長さを求める', goal: '半径と中心角から、弧の長さを求める', desc: `半径 $${n}$ cm、中心角 $120°$。$${f.pi(l)}$ cm`, d1: '$[120/360]=[1/3]$ だから、円周の $[1/3]$', d2: `$2×${n}÷3=${f.n(l)}$`, fig: triFig(d, 2, 0, { hot: 1 }), why: whyLen(a, f), quiz: ask('弧1つの長さを求める式は？', `2π×${n}×[1/3]`, [[`2π×${n}×[1/6]`, 'それは中心角が 60° のときだよ'], [`π×${f.sq(a)}×[1/3]`, 'それは面積の式だよ'], [`2π×${n}×[2/3]`, '120° は、360° の何分のいくつかな？']]) });
    b.add(eq('"合わせて"', `#b{${f.pi(l)}}×2=#b{${f.pi(all)}}`), { label: '2つ分にする', goal: '2回分の弧を合わせる', desc: `同じ弧が2つだから、2倍して $${f.pi(all)}$ cm`, fresh: true, fig: triFig(d, 2), why: whyPi(all, f), quiz: ask('A が動いた長さは、どれ？', f.pi(all), [[f.pi(l), 'それは1回分だよ'], [f.pi(qmul(l, Q(3))), '3回目は、A が中心になるので、動かないよ'], [f.n(all), 'π をつけ忘れているよ']]) });
    return b.done({ answer: `$${f.pi(all)}${CM}$`, check: `2つの弧の中心角は、合わせて $240°$。$2π×${n}×[240/360]=${f.pi(all)}$ としても、同じ答え！`, doneGoal: 'A が動いた長さが求められた！' });
  },
};

/* ---- around：円が、長方形のまわりを1周 ---- */

interface Around {
  r: Rat;
  h: Rat;
  w: Rat;
  m: 'len' | 'area';
  f: Fm;
}
interface AG {
  r: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const geo = (d: Around): AG => {
  const [r, h, w] = [qnum(d.r), qnum(d.h), qnum(d.w)];
  const k = Math.min(280 / (w + 4 * r), 172 / (h + 4 * r));
  const pr = clamp(r * k, 12, 28);
  const pw = clamp(w * k, 76, 300 - 4 * pr),
    ph = clamp(h * k, 44, 184 - 4 * pr);
  return { r: pr, x0: (W - pw) / 2, x1: (W + pw) / 2, y0: 106 - ph / 2, y1: 106 + ph / 2 };
};
/** 中心の通り道の、u（0〜1）の所。左上のかどの上から、右まわり */
const walk = (g: AG, u: number, q: number): P2 => {
  const w = g.x1 - g.x0,
    h = g.y1 - g.y0,
    c = (Math.PI * q) / 2;
  const L = 2 * (w + h) + 4 * c;
  let s = (((u % 1) + 1) % 1) * L;
  const cor: [P2, number][] = [[[g.x1, g.y1], 90], [[g.x1, g.y0], 0], [[g.x0, g.y0], -90], [[g.x0, g.y1], -180]];
  const side = [w, h, w, h];
  const st: P2[] = [[g.x0, g.y1 + q], [g.x1 + q, g.y1], [g.x1, g.y0 - q], [g.x0 - q, g.y0]];
  const dr: P2[] = [[1, 0], [0, -1], [-1, 0], [0, 1]];
  for (let i = 0; i < 4; i++) {
    if (s <= side[i]) return [st[i][0] + dr[i][0] * s, st[i][1] + dr[i][1] * s];
    s -= side[i];
    if (s <= c) return polar(cor[i][0], q, cor[i][1] - (90 * s) / c);
    s -= c;
  }
  return st[0];
};
const arFig = (d: Around, o: { u?: number; st?: number; gather?: number } = {}): Scene => {
  const g = geo(d),
    st = o.st ?? 0,
    u = o.u ?? 0,
    v = o.gather ?? 0,
    q = d.m === 'len' ? g.r : 2 * g.r;
  const els: (El | false)[] = [];
  const w = g.x1 - g.x0;
  const C: [P2, number][] = [[[g.x0, g.y1], 90], [[g.x1, g.y1], 0], [[g.x1, g.y0], -90], [[g.x0, g.y0], 180]];
  const m: P2 = [W / 2, 106];
  if (d.m === 'area' && st >= 1) {
    const bx: [string, P2, P2][] = [['t', [g.x0, g.y1], [g.x1, g.y1 + q]], ['b', [g.x0, g.y0 - q], [g.x1, g.y0]], ['l', [g.x0 - q, g.y0], [g.x0, g.y1]], ['r', [g.x1, g.y0], [g.x1 + q, g.y1]]];
    for (const [n, a, b] of bx) els.push(poly(`b${n}`, [a, [b[0], a[1]], b, [a[0], b[1]]], { pen: 'a', fill: st === 2 ? 0.36 : 0.18, w: 1.6, hot: st === 2, o: v > 0.5 ? 0.35 : 1 }));
  }
  els.push(poly('sq', [[g.x0, g.y0], [g.x1, g.y0], [g.x1, g.y1], [g.x0, g.y1]], { w: 2.4, fill: 0.08, o: v > 0.5 ? 0.35 : 1 }));
  if (st >= 1)
    C.forEach(([c, a0], i) => {
      const p: P2 = [c[0] + (m[0] - c[0]) * v, c[1] + (m[1] - c[1]) * v];
      els.push(arc(`c${i}`, p, q, a0, a0 + 90, { pie: d.m === 'area', pen: 'b', w: d.m === 'area' ? 1.8 : 4.2, fill: d.m === 'area' ? (st === 3 ? 0.4 : 0.24) : 0, hot: st === 3 }));
    });
  if (d.m === 'len' && st >= 1) {
    const S: [string, P2, P2][] = [['t', [g.x0, g.y1 + q], [g.x1, g.y1 + q]], ['b', [g.x0, g.y0 - q], [g.x1, g.y0 - q]], ['l', [g.x0 - q, g.y0], [g.x0 - q, g.y1]], ['r', [g.x1 + q, g.y0], [g.x1 + q, g.y1]]];
    for (const [n, a, b] of S) els.push(seg(`s${n}`, a, b, { pen: 'a', w: 4, hot: st === 2, o: v > 0.5 ? 0.35 : 1 }));
  }
  if (st === 0 && u > 0) els.push(curve('path', Array.from({ length: 121 }, (_, i) => walk(g, (u * i) / 120, g.r)), { pen: 'b', w: 2.6 }));
  if (v < 0.5) {
    const c = walk(g, u, g.r);
    els.push(circ('ci', c, g.r, { pen: 'd', w: 2, fill: 0.14 }), dotp('O', c, { pen: 'd', r: 3 }));
    els.push(txt('i2', [W / 2, g.y0], d.f.n(d.w) + CM, { dy: -13, size: 14 }), txt('i1', [g.x0, 106], d.f.n(d.h) + CM, { anchor: 'l', dx: 6, dy: 2, size: 14, o: w > 70 ? 1 : 0 }));
    if (st === 0) els.push(txt('i0', [W - 6, 200], `"半径" ${d.f.n(d.r)}${CM}`, { pen: 'd', anchor: 'r', size: 13 }));
  }
  return pic(212, [els], `長方形の外がわを、半径${d.f.t(d.r)}cmの円がころがって1周する図`);
};
const aroundK: Def<Around> = {
  kind: {
    k: 'around',
    name: '円が1周する',
    group: '動く図形',
    sub: '長方形のまわりをころがる',
    form: '半径 {0} cm の円が、たて {1} cm、\nよこ {2} cm の長方形の外がわを1周。\n{a}',
    f: [LEN('円の半径'), LEN('たて'), LEN('よこ')],
    o: [{ name: '求めるもの', items: [{ v: 'len', t: '中心が動いた長さ' }, { v: 'area', t: '円が通った部分の面積' }] }],
    ex: [vals('around', [1, 4, 6], ['len']), vals('around', [2, 8, 10], ['area']), vals('around', [3, 9, 12], ['len'])],
  },
  read: (v) => ({ r: rLen(v, 0, '円の半径'), h: rLen(v, 1, 'たて'), w: rLen(v, 2, 'よこ'), m: rOpt(v, 0, ['len', 'area']), f: new Fm(decOf(v)) }),
  text: (d) => `半径${d.f.t(d.r)}cmの円が長方形を1周：${d.m === 'len' ? '中心が動いた長さ' : '通った面積'}`,
  ask: (d) => ({ text: `たて $${d.f.n(d.h)}$ cm、よこ $${d.f.n(d.w)}$ cm の長方形の外がわを、半径 $${d.f.n(d.r)}$ cm の円が、辺にふれながら1周する。**${d.m === 'len' ? '円の中心が動いた長さ' : '円が通った部分の面積'}**を求めよう。` }),
  start: (d) => (d.m === 'len' ? '円の中心が動いた長さを求める' : '円が通った部分の面積を求める'),
  fig: (d) => arFig(d),
  solve(d) {
    const { r, h, w, m, f } = d,
      b = steps(),
      n = f.n,
      P = dbl(qadd(h, w)),
      len = m === 'len',
      R = len ? r : dbl(r);
    b.start([], { label: '問題の図', desc: `円が、長方形の外がわを、ふれながら進む。${len ? '中心の点の道すじを、追いかける' : '円の通ったあとの広さを、考える'}`, goal: aroundK.start(d), fig: arFig(d) });
    b.add(say(len ? '中心の道 = **まっすぐな線** と **かどの弧**' : '通った部分 = **長方形** と **かどのおうぎ形**'), {
      label: '1周させてみる',
      goal: '通ったあとの形を、部分に分ける',
      desc: len ? '辺の上では、中心もまっすぐ進む。かどでは、かどの点を中心にまわる' : `辺の所には、はば $${n(R)}$ cm（円の直径）の長方形。かどには、おうぎ形ができる`,
      fig: arFig(d, { st: 1 }),
      tween: (t) => (t < 1 ? arFig(d, { u: t * 0.999 }) : arFig(d, { st: 1 })),
      ms: 3000,
      why: why('なぜ、かどでは弧になるの？', '円がかどを曲がるとき、かどの点から円の中心までは、いつも**半径と同じきょり**。だから、中心は弧をえがく。', [{ play: [arFig(d, { u: 0.12 }), arFig(d, { u: 0.45 }), arFig(d, { u: 0.75 }), arFig(d, { u: 0.999 })], note: '中心の道は、かどがとがらず、まるくなる', ms: 900 }], '「長方形を大きくした形」と思って、かどを直角にしないこと。'),
      quiz: askT(len ? 'かどを曲がるとき、中心の道はどんな形？' : 'かどの所にできるのは、どんな形？', len ? '弧' : 'おうぎ形', [[len ? '直角に折れた線' : '正方形', 'かどの点から、円の中心までのきょりは、いつも同じだよ'], [len ? '1つの点' : '三角形', '円は、かどの点のまわりをまわるよ']]),
    });
    if (len) {
      const v: Qp = { p: dbl(r), k: P },
        s = qpMx(v, f);
      b.add(eq('#a{"まっすぐ"}', `(${n(h)}+${n(w)})×2=#a{${n(P)}}`), { label: 'まっすぐな所を求める', goal: '4つの辺にそった長さを合わせる', desc: `長方形の4つの辺と、同じ長さ。合わせて $${n(P)}$ cm`, fresh: true, fig: arFig(d, { st: 2 }), why: why('なぜ、辺と同じ長さなの？', '円が辺の上をころがる間、中心は辺と**平行**に、同じだけ進む。', [{ fig: arFig(d, { st: 2 }), note: '青い線は、それぞれ向かいの辺と同じ長さ' }]), quiz: ask('まっすぐな所の長さの合計は？', n(P), [[n(qadd(h, w)), '同じ長さの辺が、2つずつあるよ'], [n(qmul(h, w)), 'それは面積。まわりの長さを考えよう']]) });
      b.add(eq('#b{"弧 4本"}', '"円周1つ分"'), { label: 'かどの弧を集める', goal: '4つのかどの弧を、1つにまとめる', desc: `弧1本の中心角は $90°$。4本集めると、半径 $${n(r)}$ cm の**円1周分**`, fresh: true, fig: arFig(d, { st: 3, gather: 1 }), tween: (t) => arFig(d, { st: 3, gather: t }), ms: 1800, why: why('なぜ、中心角は 90° なの？', 'かどの点のまわりは $360°$。長方形の角が $90°$、両どなりの直角が2つで、残りも $90°$。', [{ lines: [eq('360°-90°-90°-90°', '90°')], note: '辺と、円の半径は、いつも垂直' }]), quiz: askT('かどの弧4本を集めると？', '円周1つ分', [['半円の弧1つ分', '90° が4つで、何度かな？'], ['円周4つ分', '1本は、円の4分の1だよ']]) });
      two(b, { L: '"弧"', ex: `2π×#d{${n(r)}}`, val: `#b{${f.pi(dbl(r))}}`, label: '円周を求める', goal: '曲がった所の長さを求める', desc: `半径 $${n(r)}$ cm の円周。$${f.pi(dbl(r))}$ cm`, d1: 'かどの点から中心までが、弧の半径', d2: `$2×${n(r)}=${n(dbl(r))}$`, why: whyLen(r, f), quiz: ask('曲がった所の長さは？', f.pi(dbl(r)), [[f.pi(sq(r)), '面積ではなく、円周だよ'], [f.pi(r), '円周は「直径 × π」だよ']]) });
      b.add(eq('"合わせて"', `#b{${f.pi(dbl(r))}}+#a{${n(P)}}`), { label: '合わせる', goal: '曲がった所と、まっすぐな所をたす', desc: `$${f.pi(dbl(r))}$ と $${n(P)}$ は、これ以上まとめられない`, fresh: true, fig: arFig(d, { st: 1 }), why: whyKeep(f.pi(dbl(r)), n(P), s, qpNum(v)), quiz: ask('中心が動いた長さは、どれ？', s, [[n(P), 'かどの弧も、たそう'], [f.pi(qadd(dbl(r), P)), 'π のつく数と、つかない数は、まとめられないよ'], [n(qadd(P, qmul(r, Q(8)))), 'かどは直角ではなく、まるいよ']]) });
      return b.done({ answer: `$(${s})${CM}$`, check: `長方形のまわりの長さ $${n(P)}$ cm より、円1周分だけ長い。長方形の外がわを通るから、長くなるのは正しい！`, doneGoal: '中心が動いた長さが求められた！' });
    }
    const rect = qmul(P, R),
      c = sq(R),
      v: Qp = { p: c, k: rect },
      s = qpMx(v, f);
    b.add(eq('"はば"', `#d{${n(r)}}×2=${n(R)}`), { label: '通る道のはばを求める', goal: '円が通る道の、はばを求める', desc: `円は、直径の分だけの場所を通る。はばは $${n(R)}$ cm`, fresh: true, why: why('なぜ、はばは直径なの？', '円は、辺にふれながら進む。辺から、いちばん遠い所までが、ちょうど**直径**の長さ。', [{ fig: arFig(d, { st: 1 }), note: '色の部分のはばは、どこも円の直径と同じ' }]), quiz: ask('円が通る道のはばは、何 cm？', n(R), [[n(r), 'それは半径。円の、はしからはしまでを考えよう'], [n(dbl(R)), '円の、はしからはしまでだよ']]) });
    b.add(eq('#a{"長方形"}', `(${n(h)}+${n(w)})×2×${n(R)}=#a{${n(rect)}}`), { label: '長方形4つの面積', goal: '辺にそった、4つの長方形を合わせる', desc: `まわりの長さ $${n(P)}$ cm に、はば $${n(R)}$ cm をかける`, fresh: true, fig: arFig(d, { st: 2 }), quiz: ask('長方形4つの面積の合計は？', n(rect), [[n(qmul(P, r)), 'はばは、半径ではなく直径だよ'], [n(qdiv(rect, Q(2))), '長方形は、4つあるよ'], [n(qmul(h, w)), 'それは、まん中の長方形の面積だよ']]) });
    b.add(eq('#b{"おうぎ形 4つ"}', '"円1つ"'), { label: 'かどのおうぎ形を集める', goal: '4つのかどを、1つにまとめる', desc: `中心角 $90°$ が4つ。半径 $${n(R)}$ cm の**円1つ分**になる`, fresh: true, fig: arFig(d, { st: 3, gather: 1 }), tween: (t) => arFig(d, { st: 3, gather: t }), ms: 1800, why: why('なぜ、中心角は 90° なの？', 'かどの点のまわりは $360°$。長方形の角が $90°$、両どなりの長方形の角が2つで、残りも $90°$。', [{ lines: [eq('360°-90°-90°-90°', '90°')], note: '4つ集めると、ちょうど1まわり' }]), quiz: askT('かどのおうぎ形4つを集めると？', '円1つ', [['半円1つ', '90° が4つで、何度かな？'], ['円4つ', '1つは、円の4分の1だよ']]) });
    two(b, { L: '"円"', ex: `π×${f.sq(R)}`, val: `#b{${f.pi(c)}}`, label: '円の面積を求める', goal: 'かどの部分の面積を求める', desc: `半径は、道のはばと同じ $${n(R)}$ cm。$${f.pi(c)}$`, d1: `おうぎ形の半径は、円の直径の $${n(R)}$ cm`, d2: `$${n(R)}×${n(R)}=${n(c)}$`, why: whyArea(R, f), quiz: ask('かどの部分の面積は？', f.pi(c), [[f.pi(sq(r)), 'かどのおうぎ形の半径は、円の直径だよ'], [f.pi(dbl(R)), '半径を2回かけるよ'], [f.pi(qmul(c, Q(4))), '4つ合わせて、円1つ分だよ']]) });
    b.add(eq('"合わせて"', `#b{${f.pi(c)}}+#a{${n(rect)}}`), { label: '合わせる', goal: '全部の部分をたす', desc: `$${f.pi(c)}$ と $${n(rect)}$ は、これ以上まとめられない`, fresh: true, fig: arFig(d, { st: 1 }), why: whyKeep(f.pi(c), n(rect), s, qpNum(v)), quiz: ask('円が通った部分の面積は、どれ？', s, [[n(rect), 'かどのおうぎ形も、たそう'], [f.pi(qadd(c, rect)), 'π のつく数と、つかない数は、まとめられないよ'], [n(qadd(rect, qmul(c, Q(4)))), 'かどは正方形ではなく、おうぎ形だよ']]) });
    return b.done({ answer: `$(${s})${CM2}$`, check: `中心が動いた長さ $(${qpMx(qp(dbl(r), P), f)})${CM}$ に、はば $${n(R)}$ cm をかけても、$${s}$。同じ答えになる！`, doneGoal: '通った部分の面積が求められた！' });
  },
};

/* ---- rope：小屋につながれた犬 ---- */

interface Rope {
  h: Rat;
  w: Rat;
  L: Rat;
  f: Fm;
}
const MT = "'m'",
  M2 = "'m'^2";
const ropeFig = (d: Rope, st = 0): Scene => {
  const L = 88,
    k = L / qnum(d.L);
  const w = clamp(qnum(d.w) * k, 22, 110),
    h = clamp(qnum(d.h) * k, 22, 84);
  const P: P2 = [W / 2 + 8, 98];
  const Qc: P2 = [P[0] - w, P[1]],
    T: P2 = [P[0], P[1] + h];
  const rw = Math.max(0, L - w),
    rh = Math.max(0, L - h);
  const bigIn = st >= 1,
    q1 = qnum(d.L) > qnum(d.w) && (st === 2 || st >= 4),
    q2 = qnum(d.L) > qnum(d.h) && (st === 3 || st >= 4);
  return pic(212, [
    bigIn && arc('big', P, L, -180, 90, { pie: true, pen: 'c', fill: st === 1 ? 0.34 : 0.2, w: 2, hot: st === 1 }),
    q1 && arc('q1', Qc, rw, 90, 180, { pie: true, pen: 'b', fill: st === 2 ? 0.44 : 0.28, w: 2, hot: st === 2 }),
    q2 && arc('q2', T, rh, 90, 180, { pie: true, pen: 'd', fill: st === 3 ? 0.44 : 0.28, w: 2, hot: st === 3 }),
    poly('ho', [P, Qc, [Qc[0], T[1]], T], { pen: 'k', fill: 0.16, w: 2.4 }),
    txt('hn', [P[0] - w / 2, P[1] + h / 2], w > 40 && h > 30 ? '"小屋"' : '', { size: 14 }),
    seg('rp', P, polar(P, L, -40), { pen: 'a', w: 3 }),
    txt('i2', polar(P, L * 0.55, -40), d.f.n(d.L) + MT, { pen: 'a', dx: 16, dy: -10, size: 15 }),
    dotp('P', P, { pen: 'e', r: 5 }),
    txt('Pn', P, 'P', { dx: 12, dy: -10, pen: 'e', size: 15 }),
    dotp('dog', polar(P, L, -40), { pen: 'a', r: 5 }),
    txt('i1', [P[0] - w / 2, P[1]], d.f.n(d.w) + MT, { dy: 13, size: 13 }),
    txt('i0', [P[0], P[1] + Math.max(h / 2, 28)], d.f.n(d.h) + MT, { anchor: 'l', dx: 6, dy: -4, size: 13 }),
  ], `長方形の小屋のかどPに、長さ${d.f.t(d.L)}mのロープでつながれた犬が動ける範囲`);
};
const ropeK: Def<Rope> = {
  kind: {
    k: 'rope',
    name: 'つながれた犬',
    group: '動く図形',
    sub: '小屋のまわりで動ける広さ',
    form: '小屋のたて {0} m、よこ {1} m。\nかどに {2} m のロープで\nつないだ犬が、動ける広さ',
    f: [LEN('小屋のたて'), LEN('小屋のよこ'), LEN('ロープ')],
    ex: [vals('rope', [4, 6, 8]), vals('rope', [3, 5, 4]), vals('rope', [6, 8, 10])],
    note: 'ロープは、たてとよこの和より短くする',
  },
  read: (v) => {
    const h = rLen(v, 0, '小屋のたて'),
      w = rLen(v, 1, '小屋のよこ'),
      L = rLen(v, 2, 'ロープ');
    if (qnum(L) > qnum(h) + qnum(w)) throw no('ロープが長すぎて、小屋のうらがわで重なってしまいます。たてとよこの和より、短くしてください');
    return { h, w, L, f: new Fm(decOf(v)) };
  },
  text: (d) => `小屋（${d.f.t(d.h)}m×${d.f.t(d.w)}m）と${d.f.t(d.L)}mのロープの犬`,
  ask: (d) => ({ text: `たて $${d.f.n(d.h)}$ m、よこ $${d.f.n(d.w)}$ m の長方形の小屋がある。かど P の外がわに、長さ $${d.f.n(d.L)}$ m のロープで犬をつないだ。犬が**動ける部分の面積**を求めよう。犬は小屋の中に入れない。` }),
  start: () => '犬が動ける部分の面積を求める',
  fig: (d) => ropeFig(d),
  solve(d) {
    const { h, w, L, f } = d,
      b = steps(),
      n = f.n;
    const g1 = qsub(L, w),
      g2 = qsub(L, h),
      has1 = g1.n > 0,
      has2 = g2.n > 0;
    const v0 = qmul(sq(L), Q(3, 4)),
      v1 = has1 ? qdiv(sq(g1), Q(4)) : Q(0),
      v2 = has2 ? qdiv(sq(g2), Q(4)) : Q(0),
      all = qadd(qadd(v0, v1), v2);
    b.start([], { label: '問題の図', desc: '犬は、かど #e{P} につながれている。ロープをぴんと張ったとき、どこまで行けるか考える', goal: '犬が動ける部分の面積を求める', fig: ropeFig(d) });
    b.add(eq('"中心角"', '360°-90°=#e{270°}'), { label: '大きいおうぎ形を見つける', goal: 'ロープがまっすぐのとき、動ける形を見つける', desc: `小屋の角 $90°$ をのぞいた、中心角 $270°$、半径 $${n(L)}$ m のおうぎ形`, fig: ropeFig(d, 1), ms: 1400, why: why('なぜ、おうぎ形になるの？', 'ロープを張ったまま歩くと、P からのきょりは**いつもロープの長さ**。P を中心とする弧をえがく。', [{ play: [ropeFig(d, 0), ropeFig(d, 1)], note: '小屋のある所には入れないので、円から 90° 分をのぞく', ms: 1300 }]), quiz: ask('大きいおうぎ形の中心角は？', '270°', [['360°', '小屋の中には、入れないよ'], ['90°', 'それは、小屋のある所の角だよ'], ['180°', '小屋の角は 90°。1まわりからひこう']]) });
    two(b, { L: '"大きいほう"', ex: `π×#a{${f.sq(L)}}×[3/4]`, val: `#c{${f.pi(v0)}}`, label: '大きいおうぎ形の面積', goal: '半径と中心角から、面積を求める', desc: `円の $[3/4]$ で、$${f.pi(v0)}$`, d1: '$[270/360]=[3/4]$ だから、円の $[3/4]$', d2: `$${n(sq(L))}×[3/4]=${n(v0)}$`, why: whyArea(L, f), quiz: ask('面積を求める式は？', `π×${f.sq(L)}×[3/4]`, [[`π×${f.sq(L)}×[1/4]`, '中心角は 270° だよ'], [`2π×${n(L)}×[3/4]`, 'それは弧の長さだよ'], [`π×${f.sq(L)}`, '小屋の分をのぞこう']]) });
    const corner = (nm: string, side: Rat, g: Rat, vv: Rat, st: number, pen: string): void => {
      two(b, {
        L: `"${nm}の面積"`,
        L1: '"残りの長さ"',
        ex: `${n(L)}-${n(side)}=${n(g)}`,
        val: `π×${f.sq(g)}×[1/4]=#${pen}{${f.pi(vv)}}`,
        label: `${nm}のかどを回る`,
        goal: 'ロープが小屋に引っかかったあとの、動ける形',
        desc: `残りのロープは $${n(g)}$ m。半径 $${n(g)}$ m、中心角 $90°$ のおうぎ形で $${f.pi(vv)}$`,
        l1: '残りのロープを求める',
        d1: `ロープが壁にそうと、$${n(side)}$ m 分が使われる。残りは $${n(g)}$ m`,
        d2: `次のかどを中心に、壁まで $90°$ だけ動ける。$${f.pi(vv)}$`,
        fig: ropeFig(d, st),
        why: why('なぜ、小さいおうぎ形ができるの？', 'ロープが小屋の**かどに引っかかる**と、そこが新しい中心になる。残った長さが、新しい半径。', [{ play: [ropeFig(d, 1), ropeFig(d, st)], note: `壁の長さ $${n(side)}$ m を使って、残りは $${n(g)}$ m`, ms: 1200 }], '新しい半径は、ロープ全部の長さではない。'),
        quiz: ask(`${nm}のかどを回るときの、半径は？`, n(g), [[n(L), '壁にそっている分だけ、短くなるよ'], [n(side), 'それは、壁にそっている分。残りを求めよう'], [n(qadd(L, side)), 'ロープは、短くなるはずだよ']]),
      });
    };
    if (has1) corner('左', w, g1, v1, 2, 'b');
    if (has2) corner('上', h, g2, v2, 3, 'd');
    const parts = [v0, ...(has1 ? [v1] : []), ...(has2 ? [v2] : [])];
    if (parts.length > 1) b.add(eq('"合わせて"', `${parts.map(f.pi).join('+')}=${f.pi(all)}`), { label: '全部をたす', goal: '動ける部分を、全部合わせる', desc: `どれも π がついているので、まとめて $${f.pi(all)}$`, fresh: true, fig: ropeFig(d, 4), why: whyPi(all, f), quiz: ask('動ける部分の面積は、どれ？', f.pi(all), [[f.pi(v0), 'かどを回った先の分も、たそう'], [f.pi(sq(L)), 'それは円1つ分。小屋の分をのぞこう'], [n(all), 'π をつけ忘れているよ']]) });
    return b.done({
      answer: `$${f.pi(all)}${M2}$`,
      check: parts.length > 1 ? `円1つ分は $${f.pi(sq(L))}$、その $[3/4]$ が $${f.pi(v0)}$。かどを回った分をたした $${f.pi(all)}$ は、${qnum(all) < qnum(sq(L)) ? '円1つ分より小さく、合っている！' : 'それより大きく、合っている！'}` : `ロープは小屋のどちらの辺よりも短いから、かどを回ることはない。大きいおうぎ形だけで、$${f.pi(all)}$ になる！`,
      doneGoal: '動ける広さが求められた！',
    });
  },
};
export const ROLL: Def[] = [rollK, rolltK, aroundK, ropeK];
