/* 組み合わせた図形（長さが2つ以上）：半円3つ、半円をまわす、トラック、バウムクーヘンの形、円をしばるひも。 */
import { Q, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { add as vadd, mul, polar, sub, unit, type P2 } from '../../figure/geom.ts';
import { arc, circ, dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { calc, calc0, eq, lineMinWidth, type Line } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rNum, vals, type Vals } from '../../kit/vals.ts';
import { qnum } from '../../math/num.ts';
import { about, ask, askT, CM, CM2, dbl, decOf, Fm, frMx, half, LEN, no, qp, qpMx, qpNum, R360, rDeg, rLen, rOpt, sq, type Def, type Qp } from './base.ts';
import { MO, pts, two, type M } from './combo.ts';
import { pic, W } from './figs.ts';
import { whyArea, whyKeep, whyLen, whyPi, whySec } from './whys.ts';

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const G = 0.32;
const nameOf = (m: M): string => (m === 'area' ? '面積' : '周の長さ');

/* ---- semi：半円3つ ---- */

interface Semi {
  p: Rat;
  q: Rat;
  m: M;
  f: Fm;
}
const semiFig = (d: Semi, st = 0): Scene => {
  const L = 236,
    x0 = (W - L) / 2,
    y = 48,
    k = clamp(qnum(d.p) / (qnum(d.p) + qnum(d.q)), 0.27, 0.73);
  const xa = x0,
    xc = x0 + L * k,
    xb = x0 + L;
  const big: P2 = [(xa + xb) / 2, y],
    l: P2 = [(xa + xc) / 2, y],
    r: P2 = [(xc + xb) / 2, y];
  const rl = (xc - xa) / 2,
    rr = (xb - xc) / 2,
    per = d.m === 'per';
  return pic(190, [
    st === 1 && arc('Bf', big, L / 2, 0, 180, { pie: true, pen: 'd', fill: 0.2, line: false }),
    poly('R', [...pts(big, L / 2, 0, 180, 48), ...pts(l, rl, 180, 0), ...pts(r, rr, 180, 0)], { pen: 'c', fill: st === 1 ? 0 : st === 2 || st === 3 ? 0.14 : G, line: false }),
    st >= 2 && st < 9 && arc('Lf', l, rl, 0, 180, { pie: true, pen: 'g', fill: 0.36, line: false }),
    st >= 3 && st < 9 && arc('Rf', r, rr, 0, 180, { pie: true, pen: 'g', fill: 0.36, line: false }),
    arc('a1', big, L / 2, 0, 180, { pen: per ? 'b' : 'k', w: per ? 3.6 : 2.2, hot: st === 1 }),
    arc('a2', l, rl, 0, 180, { pen: per ? 'd' : 'k', w: per ? 3.6 : 2.2, hot: st === 2 }),
    arc('a3', r, rr, 0, 180, { pen: per ? 'd' : 'k', w: per ? 3.6 : 2.2, hot: st === 3 }),
    seg('ab', [xa, y], [xb, y], { pen: 'g', w: 1.4, dash: true }),
    dotp('A', [xa, y]),
    dotp('C', [xc, y]),
    dotp('B', [xb, y]),
    txt('An', [xa, y], 'A', { dx: -13 }),
    txt('Cn', [xc, y], 'C', { dy: 14 }),
    txt('Bn', [xb, y], 'B', { dx: 13 }),
    txt('i0', [l[0], y], d.f.n(d.p) + CM, { pen: 'a', dy: 17, size: 15 }),
    txt('i1', [r[0], y], d.f.n(d.q) + CM, { pen: 'a', dy: 17, size: 15 }),
  ], `直径ABの半円から、直径AC ${d.f.t(d.p)}cmと直径CB ${d.f.t(d.q)}cmの半円をとった形`);
};
/** 左辺＝右辺。けたが多くて1行に入らないときは、2行に分ける */
const fitEq = (l: string, r: string): Line[] => (lineMinWidth(eq(l, r)) > 23 ? [calc0(l), calc(r)] : [eq(l, r)]);
const semiK: Def<Semi> = {
  kind: {
    k: 'semi',
    name: '半円3つ',
    group: '組み合わせた図形',
    sub: '大きい半円から小さい半円',
    form: 'AC={0} cm、CB={1} cm。\nAB の半円から、AC と CB の\n半円をとった形の{a}',
    f: [LEN('AC'), LEN('CB')],
    o: [MO],
    ex: [vals('semi', [4, 8], ['area']), vals('semi', [6, 10], ['per']), vals('semi', [6, 6], ['area'])],
  },
  read: (v) => ({ p: rLen(v, 0, 'AC'), q: rLen(v, 1, 'CB'), m: rOpt(v, 0, ['area', 'per']), f: new Fm(decOf(v)) }),
  text: (d) => `半円3つの形（AC=${d.f.t(d.p)}cm、CB=${d.f.t(d.q)}cm）の${nameOf(d.m)}`,
  ask: (d) => ({ text: `線分 AB の上に点 C があり、$AC=${d.f.n(d.p)}$ cm、$CB=${d.f.n(d.q)}$ cm。AB を直径とする半円から、AC、CB を直径とする半円をとった。**色の部分**の**${nameOf(d.m)}**を求めよう。` }),
  start: (d) => `色の部分の${nameOf(d.m)}を求める`,
  fig: (d) => semiFig(d),
  solve(d) {
    const { p, q, m, f } = d,
      b = steps(),
      t = qadd(p, q),
      [R, r1, r2] = [half(t), half(p), half(q)];
    const n = f.n;
    b.start([], { label: '問題の図', desc: m === 'area' ? '大きい半円から、小さい半円2つをとった残りが、#c{色の部分}' : '求めるのは、#c{色の部分}のまわりを**1周した長さ**。どんな線でできているか、指でなぞってみよう', goal: semiK.start(d), fig: semiFig(d) });
    b.group({ label: '3つの半径を求める', goal: '直径から、それぞれの半径を求める', desc: `大きい半円は $${n(R)}$ cm、小さい半円は $${n(r1)}$ cm と $${n(r2)}$ cm`, quiz: ask('大きい半円の半径は、何 cm？', n(R), [[n(t), 'それは直径 AB。半分にしよう'], [n(half(R)), '半分にするのは、1回だけだよ'], [n(t.n === 0 ? t : qadd(r1, q)), 'AC だけでなく、AB 全体を半分にしよう']]) });
    b.step(eq('"大"', `(#a{${n(p)}}+#a{${n(q)}})÷2=${n(R)}`), { label: '大きい半円の半径', desc: `直径 AB は $${n(p)}+${n(q)}=${n(t)}$。半径はその半分`, fig: semiFig(d, 1), why: why('なぜ、はじめに半径を求めるの？', '図に書いてあるのは**直径**。公式の $r$ は**半径**なので、先に半分にしておくと、まちがえにくい。', [{ lines: [eq('AB', `${n(p)}+${n(q)}=${n(t)}`), eq('"半径"', `${n(t)}÷2=${n(R)}`)] }], '半円の半径は、直径の半分。AC や CB の長さを、そのまま $r$ に入れない。') });
    b.step(eq('"小"', `#a{${n(p)}}÷2=${n(r1)}"、 "#a{${n(q)}}÷2=${n(r2)}`), { label: '小さい半円の半径', desc: 'AC と CB も直径。それぞれ半分にする', fresh: true, fig: semiFig(d, 3) });
    if (m === 'per') {
      const l = [R, r1, r2];
      b.group({ label: '3本の弧を求める', goal: '半円の弧の長さは、円周の半分', desc: `それぞれ $2πr×[1/2]$。$${f.pi(R)}$、$${f.pi(r1)}$、$${f.pi(r2)}$`, quiz: ask('大きい弧の長さは？', f.pi(R), [[f.pi(t), 'それは円1周分。半円だよ'], [f.pi(half(sq(R))), 'それは面積だよ。弧は長さ'], [f.pi(half(R)), '円周は $2πr$。その半分だよ']]) });
      b.step(eq('"大きい弧"', `2π×${n(l[0])}×[1/2]=#b{${f.pi(R)}}`), { label: '大きい弧', desc: '半径 × 2 × π の、半分', fresh: true, fig: semiFig(d, 1), why: whyLen(R, f) });
      b.step(eq('"左の弧"', `2π×${n(l[1])}×[1/2]=#d{${f.pi(r1)}}`), { label: '左の小さい弧', desc: '同じように、円周の半分', fresh: true, fig: semiFig(d, 2) });
      b.step(eq('"右の弧"', `2π×${n(l[2])}×[1/2]=#d{${f.pi(r2)}}`), { label: '右の小さい弧', desc: '同じように、円周の半分', fresh: true, fig: semiFig(d, 3) });
      b.add(eq('"周の長さ"', `#b{${f.pi(R)}}+#d{${f.pi(r1)}}+#d{${f.pi(r2)}}=${f.pi(t)}`), { label: '3本をたす', goal: '弧3本を合わせて、1周分にする', desc: `どれも π がついているから、前の数をたせる。$${f.pi(t)}$ cm`, fresh: true, fig: semiFig(d, 9), why: whyPi(t, f), quiz: ask('周の長さは、どれ？', f.pi(t), [[f.pi(R), '小さい弧2本も、まわりに入るよ'], [qpMx(qp(t, t), f), 'AB は、まわりに入っていないよ'], [f.pi(qadd(R, r1)), '小さい弧は、2本あるよ']]) });
      return b.done({ answer: `$${f.pi(t)}${CM}$`, check: `小さい弧2本の和は $${f.pi(r1)}+${f.pi(r2)}=${f.pi(R)}$ で、大きい弧と同じ。C がどこにあっても、周の長さは「AB × π」になる！`, doneGoal: '周の長さが求められた！' });
    }
    const [s0, s1, s2] = [half(sq(R)), half(sq(r1)), half(sq(r2))];
    const v = qsub(qsub(s0, s1), s2);
    b.add(eq('#c{"色の部分"}', '#d{"大"}-#g{"左"}-#g{"右"}'), { label: 'ひき算で表す', goal: '3つの半円だけで表す', desc: '大きい半円から、左と右の小さい半円をひく', fresh: true, fig: semiFig(d, 3), quiz: askT('色の部分は、どうやって表せる？', '大きい半円 − 小さい半円2つ', [['大きい半円 − 小さい半円1つ', 'とりのぞいた所は、左と右の2つだよ'], ['大きい半円 + 小さい半円2つ', '小さい半円は、大きい半円の中に入っているよ']]) });
    b.group({ label: '3つの面積を求める', goal: '半円の面積は、円の面積の半分', desc: `それぞれ $πr^2×[1/2]$。$${f.pi(s0)}$、$${f.pi(s1)}$、$${f.pi(s2)}$`, quiz: ask('大きい半円の面積は？', f.pi(s0), [[f.pi(sq(R)), 'それは円1つ分。半円だよ'], [f.pi(R), 'それは弧の長さだよ'], [f.pi(half(sq(t))), 'AB は直径。半径は、その半分だよ']]) });
    b.step(eq('"大"', `π×${f.sq(R)}×[1/2]=#d{${f.pi(s0)}}`), { label: '大きい半円の面積', desc: '半径 × 半径 × π の、半分', fresh: true, fig: semiFig(d, 1), why: whyArea(R, f) });
    b.step(eq('"左"', `π×${f.sq(r1)}×[1/2]=#g{${f.pi(s1)}}`), { label: '左の半円の面積', desc: '同じように、円の面積の半分', fresh: true, fig: semiFig(d, 2) });
    b.step(eq('"右"', `π×${f.sq(r2)}×[1/2]=#g{${f.pi(s2)}}`), { label: '右の半円の面積', desc: '同じように、円の面積の半分', fresh: true, fig: semiFig(d, 3) });
    b.add(eq('"色の部分"', `#d{${f.pi(s0)}}-#g{${f.pi(s1)}}-#g{${f.pi(s2)}}`), { label: '大きい半円からひく', goal: '残りの面積を出す式をつくる', desc: 'どれも π がついているので、前の数だけで計算できる', fresh: true, fig: semiFig(d, 9), why: why('なぜ、今度は1つにまとめられるの？', 'どの項にも π がついている。$5x-x-2x$ のように、**同じ文字の項**と同じにまとめられる。', [{ lines: fitEq(`${f.pi(s0)}-${f.pi(s1)}-${f.pi(s2)}`, `(${n(s0)}-${n(s1)}-${n(s2)})π`) }]) });
    b.add(eq('"色の部分"', `#c{${f.pi(v)}}`), { label: '計算する', goal: 'π の前の数を計算する', desc: `$${n(s0)}-${n(s1)}-${n(s2)}=${n(v)}$ だから、$${f.pi(v)}$`, quiz: ask('面積は、どれ？', f.pi(v), [[f.pi(qsub(s0, s1)), '右の半円も、ひこう'], [n(v), 'π をつけ忘れているよ'], [f.pi(qadd(qadd(s0, s1), s2)), 'とりのぞくのだから、ひき算だよ']]) });
    return b.done({ answer: `$${f.pi(v)}${CM2}$`, check: `およそ $${about(qnum(v) * Math.PI)}${CM2}$。大きい半円（およそ $${about(qnum(s0) * Math.PI)}${CM2}$）より小さく、図の見た目とも合っている！`, doneGoal: '色の部分の面積が求められた！' });
  },
};

/* ---- turn：半円を、はしの点のまわりにまわす ---- */

interface Turn {
  a: Rat;
  t: Rat;
  m: M;
  f: Fm;
}
const turnFig = (d: Turn, o: { st?: number; u?: number } = {}): Scene => {
  const L = 146,
    A: P2 = [112, 34],
    th = clamp(qnum(d.t), 14, 90),
    st = o.st ?? 0,
    u = o.u ?? 0;
  const B: P2 = [A[0] + L, A[1]],
    Mb: P2 = [A[0] + L / 2, A[1]],
    Bb = polar(A, L, th),
    Mt = polar(A, L / 2, th);
  const upper = pts(Mb, L / 2, 0, 180, 30);
  const turned = pts(Mt, L / 2, 180 + th, th, 30);
  const uu = th * (1 - u);
  const per = d.m === 'per';
  const H = Math.round(34 + Math.max((L / 2) * (1 + Math.sin((th * Math.PI) / 180)), L * Math.sin((th * Math.PI) / 180) + 12) + 22);
  return pic(H, [
    st === 0 && poly('R', [...turned, ...pts(A, L, th, 0, 20), ...upper], { pen: 'c', fill: G, line: false }),
    st >= 1 && arc('Sec', A, L, 0, th, { pie: true, pen: 'c', fill: st === 3 ? 0.4 : 0.22, w: st === 3 ? 2.8 : 1.6, hot: st === 3 }),
    st >= 1 && st < 3 && poly('H', pts(polar(A, L / 2, uu), L / 2, uu, 180 + uu, 30), { pen: 'b', fill: 0.26, w: 2.2, hot: st === 1 }),
    poly('H0', upper, { pen: per ? 'd' : 'k', w: per ? 3.4 : 2, open: true, dash: st === 3 && !per }),
    st !== 3 && poly('H1', turned, { pen: per ? 'd' : 'k', w: per ? 3.4 : 2, open: true, o: u > 0.02 ? 0.3 : 1 }),
    seg('ab', A, B, { pen: 'k', w: 1.8, dash: st === 0 }),
    seg('ab2', A, Bb, { pen: 'k', w: 1.8, dash: st === 0 }),
    arc('bb', A, L, 0, th, { pen: 'b', w: per ? 3.8 : 2.4, hot: st === 12 }),
    { k: 'ang', id: 'g', c: A, a0: 0, a1: th, r: 24, pen: 'e', fill: 0.22 },
    txt('i1', polar(A, th < 34 ? 58 : 44, th / 2), `${d.f.n(d.t)}°`, { pen: 'e', size: 14, box: true }),
    dotp('A', A),
    dotp('B', B),
    dotp('Bt', Bb),
    txt('An', A, 'A', { dx: -12, dy: 9 }),
    txt('Bn', B, 'B', { dx: 13, dy: 4 }),
    txt('Cn', Bb, 'C', { dx: 13, dy: -9 }),
    txt('i0', Mb, d.f.n(d.a) + CM, { pen: 'a', dy: 17, size: 15 }),
  ], `直径AB ${d.f.t(d.a)}cmの半円を、Aを中心に${d.f.t(d.t)}°まわした図`);
};
const turnK: Def<Turn> = {
  kind: {
    k: 'turn',
    name: '半円をまわす',
    group: '組み合わせた図形',
    sub: 'はしの点を中心に回転',
    form: '直径 {0} cm の半円を、\nはしの点を中心に {1}° まわす。\n色の部分の{a}',
    f: [LEN('直径'), { name: 'まわす角', ops: '.', size: 's' }],
    o: [MO],
    ex: [vals('turn', [12, 30], ['area']), vals('turn', [6, 60], ['per']), vals('turn', [8, 45], ['area'])],
    note: 'まわす角は 90° まで',
  },
  read: (v) => {
    const t = rDeg(v, 1, 'まわす角');
    if (qnum(t) > 90) throw no('まわす角は、90° までにしてください');
    return { a: rLen(v, 0, '直径'), t, m: rOpt(v, 0, ['area', 'per']), f: new Fm(decOf(v)) };
  },
  text: (d) => `直径${d.f.t(d.a)}cmの半円を${d.f.t(d.t)}°まわした形の${nameOf(d.m)}`,
  ask: (d) => ({ text: `AB を直径とする半円を、A を中心に $${d.f.n(d.t)}°$ まわすと、B は C に移った。$AB=${d.f.n(d.a)}$ cm のとき、**色の部分**の**${nameOf(d.m)}**を求めよう。` }),
  start: (d) => `色の部分の${nameOf(d.m)}を求める`,
  fig: (d) => turnFig(d),
  solve(d) {
    const { a, t, m, f } = d,
      b = steps(),
      s = qdiv(t, R360),
      n = f.n(a),
      T = f.n(t),
      S = frMx(s);
    b.start([], { label: '問題の図', desc: `半円が、A を中心に $${T}°$ だけまわった。#c{色の部分}は、もとの半円の外がわ`, goal: turnK.start(d), fig: turnFig(d) });
    if (m === 'area') {
      const v = qmul(sq(a), s);
      b.add(eq('"全体"', '#b{"半円"}+"おうぎ形 "ABC'), { label: '全体を2つに分ける', goal: '図の全体を、知っている形に分ける', desc: '図の全体は、まわしたあとの #b{半円} と、**おうぎ形 ABC** でできている', fig: turnFig(d, { st: 1 }), why: why('なぜ、おうぎ形ができるの？', 'A を中心にまわすと、B は A から**同じきょりのまま**動く。だから、B の通ったあとは、A を中心とする弧になる。', [{ fig: turnFig(d, { st: 1 }), note: `半径 $${n}$ cm、中心角 $${T}°$ のおうぎ形` }]), quiz: askT('図の全体は、どんな形でできている？', '半円とおうぎ形', [['半円が2つ', 'B が動いたあとの、弧 BC に注目しよう'], ['半円と三角形', 'B は、まっすぐ動いたのかな？']]) });
      b.add(eq('#c{"色の部分"}', '#b{"半円"}+"おうぎ形"-"半円"'), { label: 'ひき算で表す', goal: '全体から、もとの半円をひく', desc: 'もとの半円には、色がついていない。全体から、もとの半円をひく', fresh: true, fig: turnFig(d, { st: 2 }) });
      b.add(eq('#c{"色の部分"}', '"おうぎ形"'), { label: '半円どうしを消す', goal: '式をかんたんにする', desc: 'たした #b{半円} と、ひいた半円は同じ大きさ。打ち消し合って、おうぎ形だけが残る', fig: turnFig(d, { st: 2, u: 1 }), tween: (x) => turnFig(d, { st: 2, u: x }), ms: 1900, why: why('なぜ、半円を消していいの？', 'まわしても、半円の**大きさは変わらない**。同じ大きさをたしてひくと、$0$ になる。', [{ play: [turnFig(d, { st: 2, u: 0 }), turnFig(d, { st: 2, u: 1 }), turnFig(d, { st: 3 })], note: '半円をもとの場所にもどすと、ひく半円とぴったり重なる', ms: 1100 }]), quiz: askT('式をかんたんにすると、残るのは？', 'おうぎ形だけ', [['半円だけ', 'たした半円と、ひいた半円の大きさは同じだよ'], ['半円とおうぎ形', 'ひく半円のことも、考えよう']]) });
      two(b, { L: '"面積"', ex: `π×#a{${f.sq(a)}}×#e{${S}}`, val: `#c{${f.pi(v)}}`, label: 'おうぎ形の面積を求める', goal: '半径と中心角から、面積を求める', desc: `半径 $${n}$ cm、中心角 $${T}°$。$${f.pi(v)}$`, d1: `半径は AB で $${n}$ cm。$${T}°$ は、円の $${S}$`, d2: `$${f.n(sq(a))}×${S}=${f.n(v)}$ だから、$${f.pi(v)}$`, fig: turnFig(d, { st: 3 }), why: whySec(a, s, f), quiz: ask('面積を求める式は？', `π×${f.sq(a)}×${S}`, [[`π×${f.sq(half(a))}×${S}`, 'おうぎ形の半径は、AB そのものだよ'], [`2π×${n}×${S}`, 'それは弧の長さだよ'], [`π×${f.sq(a)}×[1/2]`, `中心角は $${T}°$ だよ`]]) });
      return b.done({ answer: `$${f.pi(v)}${CM2}$`, check: `半円の面積を計算して確かめてみる。半円は $${f.pi(half(sq(half(a))))}$、おうぎ形は $${f.pi(v)}$。たしてから半円をひくと、$${f.pi(v)}$ だけが残る！`, doneGoal: '色の部分の面積が求められた！' });
    }
    const h = half(a),
      l2 = qmul(dbl(a), s),
      v = qadd(a, l2);
    b.add(eq('"周の長さ"', '#d{"半円の弧"}×2+#b{"弧 BC"}'), { label: 'まわりをなぞる', goal: 'まわりが、どんな線でできているか調べる', desc: 'まわりは、#d{半円の弧}が2本と、#b{弧 BC} が1本', fig: turnFig(d), why: why('AB や AC は、入らないの？', '色の部分のふちだけを、なぞっていく。線分 AB と AC は、もとの半円や図形の**中**を通っている。', [{ fig: turnFig(d), note: 'A から外の弧、弧 CB、もとの半円の弧、と1周する' }]), quiz: askT('まわりは、何でできている？', '半円の弧2本と、弧 BC', [['半円の弧2本と、線分 AB', '線分 AB は、色の部分のふちではないよ'], ['半円の弧1本と、弧 BC', 'もとの半円の弧も、まわりに入るよ']]) });
    two(b, { L: '"半円の弧2本"', ex: `2π×#a{${f.n(h)}}×[1/2]×2`, val: `#d{${f.pi(a)}}`, label: '半円の弧2本を求める', goal: '半円の弧2本で、円1周分になる', desc: `直径 $${n}$ cm の円1周分と同じ。$${f.pi(a)}$ cm`, d1: `半円の半径は $${n}÷2=${f.n(h)}$ cm。半円が2つ`, d2: `円1周分で、$${f.pi(a)}$ cm`, why: whyLen(h, f), quiz: ask('半円の弧2本の長さは？', f.pi(a), [[f.pi(h), 'それは弧1本分だよ'], [f.pi(dbl(a)), 'AB は、半円の直径だよ']]) });
    two(b, { L: '"弧 BC"', ex: `2π×#a{${n}}×#e{${S}}`, val: `#b{${f.pi(l2)}}`, label: '弧BCの長さを求める', goal: 'B が動いた弧の長さを求める', desc: `A を中心にした、半径 $${n}$ cm、中心角 $${T}°$ の弧。$${f.pi(l2)}$ cm`, d1: `こんどの半径は AB の $${n}$ cm。中心角は $${T}°$`, d2: `$2×${n}×${S}=${f.n(l2)}$`, fig: turnFig(d, { st: 12 }), quiz: ask('弧 BC の長さを求める式は？', `2π×${n}×${S}`, [[`2π×${f.n(h)}×${S}`, '弧 BC の中心は A。半径は AB だよ'], [`π×${f.sq(a)}×${S}`, 'それは面積の式だよ']]) });
    b.add(eq('"周の長さ"', `#d{${f.pi(a)}}+#b{${f.pi(l2)}}=${f.pi(v)}`), { label: '全部をたす', goal: '弧を全部合わせる', desc: `どちらも π がついているので、まとめて $${f.pi(v)}$ cm`, fresh: true, fig: turnFig(d), why: whyPi(v, f), quiz: ask('周の長さは、どれ？', f.pi(v), [[f.pi(qadd(h, l2)), '半円の弧は、2本あるよ'], [f.pi(a), '弧 BC も、まわりに入るよ'], [qpMx(qp(v, a), f), '線分 AB は、まわりに入らないよ']]) });
    return b.done({ answer: `$${f.pi(v)}${CM}$`, check: `およそ ${about(qnum(v) * Math.PI)} cm。半円の弧2本（およそ ${about(qnum(a) * Math.PI)} cm）より、弧 BC の分だけ長い。3本とも入っている！`, doneGoal: '周の長さが求められた！' });
  },
};

/* ---- track：長方形の両はしに半円 ---- */

interface Track {
  h: Rat;
  w: Rat;
  m: M;
  f: Fm;
}
const trackFig = (d: Track, u = 0, st = 0): Scene => {
  const H = 96,
    w = clamp((H * qnum(d.w)) / qnum(d.h), 70, 190),
    r = H / 2,
    y = 100;
  const xl = W / 2 - w / 2,
    xr = W / 2 + w / 2;
  const cl: P2 = [xl + (W / 2 - xl) * u, y],
    cr: P2 = [xr + (W / 2 - xr) * u, y];
  const per = d.m === 'per';
  return pic(188, [
    u < 0.5 && poly('box', [[xl, y - r], [xr, y - r], [xr, y + r], [xl, y + r]], { pen: st === 1 ? 'd' : 'c', fill: st === 1 ? 0.34 : u > 0 ? 0.08 : 0.24, line: false }),
    arc('hl', cl, r, 90, 270, { pie: true, pen: st === 2 ? 'b' : 'c', fill: st === 2 ? 0.34 : 0.24, line: false }),
    arc('hr', cr, r, -90, 90, { pie: true, pen: st === 2 ? 'b' : 'c', fill: st === 2 ? 0.34 : 0.24, line: false }),
    arc('al', cl, r, 90, 270, { pen: 'b', w: per ? 3.8 : 2.4, hot: st === 2 }),
    arc('ar', cr, r, -90, 90, { pen: 'b', w: per ? 3.8 : 2.4, hot: st === 2 }),
    seg('t', [xl, y + r], [xr, y + r], { pen: per ? 'a' : 'k', w: per ? 3.8 : 2.2, o: u > 0 ? 0.3 : 1, hot: per && st === 1 }),
    seg('b', [xl, y - r], [xr, y - r], { pen: per ? 'a' : 'k', w: per ? 3.8 : 2.2, o: u > 0 ? 0.3 : 1, hot: per && st === 1 }),
    seg('v1', [xl, y - r], [xl, y + r], { pen: 'g', w: 1.4, dash: true, o: u > 0 ? 0.3 : 1 }),
    seg('v2', [xr, y - r], [xr, y + r], { pen: 'g', w: 1.4, dash: true, o: u > 0 ? 0.3 : 1 }),
    txt('i0', u > 0.5 ? [W / 2, y] : [xl, y], d.f.n(d.h) + CM, { pen: 'd', dx: u > 0.5 ? 0 : 7, anchor: u > 0.5 ? 'c' : 'l', size: 15 }),
    txt('i1', [W / 2, y - r], d.f.n(d.w) + CM, { pen: 'a', dy: 16, size: 15, o: u > 0.5 ? 0.35 : 1 }),
  ], `たて${d.f.t(d.h)}cm、よこ${d.f.t(d.w)}cmの長方形の左右に、半円をつけた形`);
};
const trackK: Def<Track> = {
  kind: {
    k: 'track',
    name: '長方形と半円2つ',
    group: '組み合わせた図形',
    sub: '運動場のトラックの形',
    form: 'たて {0} cm、よこ {1} cm の\n長方形の左右に、半円を\nつけた形の{a}',
    f: [LEN('たて'), LEN('よこ')],
    o: [MO],
    ex: [vals('track', [6, 10], ['per']), vals('track', [8, 12], ['area']), vals('track', [10, 7], ['per'])],
  },
  read: (v) => ({ h: rLen(v, 0, 'たて'), w: rLen(v, 1, 'よこ'), m: rOpt(v, 0, ['area', 'per']), f: new Fm(decOf(v)) }),
  text: (d) => `長方形${d.f.t(d.h)}cm×${d.f.t(d.w)}cmの左右に半円の${nameOf(d.m)}`,
  ask: (d) => ({ text: `たて $${d.f.n(d.h)}$ cm、よこ $${d.f.n(d.w)}$ cm の長方形の左右に、たての辺を直径とする半円を1つずつつけた。この図形の**${nameOf(d.m)}**を求めよう。` }),
  start: (d) => `図形全体の${nameOf(d.m)}を求める`,
  fig: (d) => trackFig(d),
  solve(d) {
    const { h, w, m, f } = d,
      b = steps(),
      r = half(h),
      n = f.n,
      area = m === 'area';
    b.start([], { label: '問題の図', desc: area ? '長方形の左右に、半円が1つずつ。全部の広さを合わせる' : '求めるのは、まわりを**1周した長さ**。指でなぞってみよう。点線は、中の線', goal: trackK.start(d), fig: trackFig(d) });
    b.add(eq(area ? '"半円2つ"' : '"弧2本"', area ? '"円1つ"' : '"円周1つ分"'), { label: '半円を合わせる', goal: '左右の半円を、1つにまとめる', desc: `左右の半円を合わせると、直径 $${n(h)}$ cm の**円1つ**になる`, fig: trackFig(d, 1, 2), tween: (x) => trackFig(d, x, 2), ms: 1700, why: why('なぜ、合わせていいの？', '左右の半円は、直径がどちらも**たての辺**で、同じ大きさ。半円2つで、ちょうど円1つになる。', [{ play: [trackFig(d, 0, 2), trackFig(d, 1, 2)], note: '別々に計算してたしても、同じ答えになる', ms: 1500 }]), quiz: askT('左右の半円を合わせると？', '円1つ', [['半円1つ', '半円が2つあるよ'], ['円2つ', '半円は、円の半分だよ']]) });
    b.add(eq('"半径"', `#d{${n(h)}}÷2=${n(r)}`), { label: '半径を求める', goal: '円の公式に使う、半径を求める', desc: `直径がたての辺の $${n(h)}$ cm だから、半径は $${n(r)}$ cm`, fresh: true, quiz: ask('円の半径は、何 cm？', n(r), [[n(h), 'それは直径だよ'], [n(half(w)), '直径になっているのは、よこではなく、たての辺だよ']]) });
    if (area) {
      const c = sq(r),
        q = qmul(h, w),
        v: Qp = { p: c, k: q },
        s = qpMx(v, f);
      two(b, { L: '"円"', ex: `π×${f.sq(r)}`, val: `#b{${f.pi(c)}}`, label: '円の面積を求める', goal: '半円2つ分の面積を求める', desc: `半径 $${n(r)}$ cm の円1つ分。$${f.pi(c)}$`, d1: '円の面積の公式 $πr^2$ に、半径を入れる', d2: `$${n(r)}×${n(r)}=${n(c)}$`, why: whyArea(r, f), quiz: ask('半円2つ分の面積を求める式は？', `π×${f.sq(r)}`, [[`π×${f.sq(h)}`, 'たての辺は直径。半径にしよう'], [`2π×${n(r)}`, 'それは円周の長さだよ'], [`π×${f.sq(r)}×[1/2]`, '半円は、2つあるよ']]) });
      b.add(eq('"長方形"', `#d{${n(h)}}×#a{${n(w)}}=#d{${n(q)}}`), { label: '長方形の面積を求める', goal: 'まん中の、長方形の面積を求める', desc: `たて × よこ で $${n(q)}$`, fresh: true, fig: trackFig(d, 0, 1) });
      b.add(eq('"全体"', `#b{${f.pi(c)}}+#d{${n(q)}}`), { label: '面積をたす', goal: '円と長方形を合わせる', desc: `$${f.pi(c)}$ と $${n(q)}$ は、これ以上まとめられない`, fresh: true, fig: trackFig(d), why: whyKeep(f.pi(c), n(q), s, qpNum(v)), quiz: ask('全体の面積は、どれ？', s, [[f.pi(qadd(c, q)), 'π のつく数と、つかない数は、まとめられないよ'], [qpMx(qp(half(c), q), f), '半円は、2つあるよ'], [f.pi(c), '長方形の分も、たそう']]) });
      return b.done({ answer: `$(${s})${CM2}$`, check: `およそ $${about(qpNum(v))}${CM2}$。図形をすっぽり囲む長方形（よこ $${n(qadd(w, h))}$ cm）の面積 $${n(qmul(h, qadd(w, h)))}${CM2}$ より、少し小さい。合っている！`, doneGoal: '全体の面積が求められた！' });
    }
    const v: Qp = { p: h, k: dbl(w) },
      s = qpMx(v, f);
    two(b, { L: '"円周"', ex: `2π×${n(r)}`, val: `#b{${f.pi(h)}}`, label: '円周を求める', goal: '弧2本分の長さを求める', desc: `半径 $${n(r)}$ cm の円1周分。$${f.pi(h)}$ cm`, d1: '円周の公式 $2πr$ に、半径を入れる', d2: `$2×${n(r)}=${n(h)}$`, why: whyLen(r, f), quiz: ask('弧2本分の長さを求める式は？', `2π×${n(r)}`, [[`2π×${n(h)}`, 'たての辺は直径。半径にしよう'], [`π×${f.sq(r)}`, 'それは面積の式だよ'], [`2π×${n(r)}×[1/2]`, '半円の弧は、2本あるよ']]) });
    b.group({ label: 'まっすぐな所をたす', goal: '弧と、まっすぐな所を合わせる', desc: `まっすぐな所は、上と下の2本。$${n(w)}×2=${n(dbl(w))}$`, quiz: ask('周の長さは、どれ？', s, [[qpMx(qp(h, qmul(qadd(h, w), Q(2))), f), 'たての点線は、図形の中の線。まわりには入らないよ'], [qpMx(qp(h, w), f), 'まっすぐな所は、上と下に2本あるよ'], [f.pi(h), 'まっすぐな所も、まわりに入るよ']]) });
    b.step(eq('"周の長さ"', `#b{${f.pi(h)}}+#a{${n(w)}×2}`), { label: 'たし算の式にする', desc: '円1周分と、上下のまっすぐな2本をたす', fresh: true, fig: trackFig(d, 0, 1), why: why('なぜ、たての辺は入らないの？', '周の長さは、**外がわのふち**だけ。たての辺は、長方形と半円がくっついている所で、図形の中にある。', [{ fig: trackFig(d), note: '指でなぞると、上の辺 → 弧 → 下の辺 → 弧 で1周する' }], '長方形のまわりを全部たしてしまうまちがいが、とても多い。') });
    b.step(eq('"周の長さ"', `#b{${f.pi(h)}}+#a{${n(dbl(w))}}`), { label: '計算する', desc: `これ以上はまとめられない。$${s}$ cm`, fig: trackFig(d) });
    return b.done({ answer: `$(${s})${CM}$`, check: `およそ ${about(qpNum(v))} cm。まわりを指でなぞると、まっすぐな所が2本、弧が2本。4つとも入っている！`, doneGoal: '周の長さが求められた！' });
  },
};

/* ---- ring：同じ中心の、2つのおうぎ形の間 ---- */

interface Ring {
  R: Rat;
  r: Rat;
  t: Rat;
  m: M;
  f: Fm;
}
/** 中心角 360°：2つの円の間（ドーナツの形）。おうぎ形の図では、はしの線が残ってしまうので、べつにかく */
const donutFig = (d: Ring, st = 0): Scene => {
  const c: P2 = [W / 2, 104],
    R = 86,
    r = R * clamp(qnum(d.r) / qnum(d.R), 0.36, 0.78),
    per = d.m === 'per';
  return pic(212, [
    poly('Z', [...pts(c, R, 0, 360, 90), ...pts(c, r, 360, 0, 90)], { pen: 'c', fill: st === 1 ? 0.12 : st === 2 ? 0.18 : G, line: false }),
    st === 1 && circ('Bf', c, R, { pen: 'd', w: 2, fill: 0.2, hot: true }),
    st === 2 && circ('Sf', c, r, { pen: 'g', w: 2, fill: 0.4, hot: true }),
    circ('aR', c, R, { pen: per ? 'b' : 'k', w: per ? 3.8 : 2.2, hot: st === 11 }),
    circ('ar', c, r, { pen: per ? 'd' : 'k', w: per ? 3.8 : 2.2, hot: st === 12 }),
    seg('rR', c, polar(c, R, -38), { pen: 'a', w: 2 }),
    seg('rr', c, polar(c, r, 180), { pen: 'd', w: 2 }),
    dotp('O', c, { r: 3 }),
    txt('Rt', [W - 40, 128], '"外の半径"', { pen: 'a', size: 11 }),
    txt('i0', [W - 40, 112], d.f.n(d.R) + CM, { pen: 'a', size: 15 }),
    txt('rt', [40, 128], '"内の半径"', { pen: 'd', size: 11 }),
    txt('i1', [40, 112], d.f.n(d.r) + CM, { pen: 'd', size: 15 }),
  ], `半径${d.f.t(d.R)}cmの円から、同じ中心で半径${d.f.t(d.r)}cmの円をとった、ドーナツの形`);
};
function solveDonut(d: Ring, b: Builder): KitSolution {
  const { R, r, m, f } = d,
    n = f.n,
    w = qsub(R, r);
  b.start([], { label: '問題の図', desc: m === 'area' ? '大きい円から、同じ中心の小さい円をとった残りが、#c{色の部分}。ドーナツの形' : '求めるのは、#c{色の部分}の**ふちの長さ**。ふちは、どんな線でできているかな', goal: ringK.start(d), fig: donutFig(d) });
  if (m === 'area') {
    const a1 = sq(R),
      a2 = sq(r),
      v = qsub(a1, a2);
    two(b, { L: '"大きい円"', ex: `π×#a{${f.sq(R)}}`, val: `#d{${f.pi(a1)}}`, label: '大きい円の面積を求める', goal: '外がわの、円の面積を求める', desc: `半径 $${n(R)}$ cm の円。$${f.pi(a1)}$`, d1: `$πr^2$ に、半径 $${n(R)}$ を入れる`, d2: `$${f.sq(R)}=${n(a1)}$ だから、$${f.pi(a1)}$`, fig: donutFig(d, 1), why: whyArea(R, f), quiz: ask('大きい円の面積を求める式は？', `π×${f.sq(R)}`, [[`2π×${n(R)}`, 'それは円周の長さだよ'], [`π×${f.sq(w)}`, '半径は、中心から外の円までだよ'], [`π×${n(R)}`, '半径は、2回かけるよ']]) });
    two(b, { L: '"小さい円"', ex: `π×#d{${f.sq(r)}}`, val: `#g{${f.pi(a2)}}`, label: '小さい円の面積を求める', goal: 'とりのぞいた、円の面積を求める', desc: `半径 $${n(r)}$ cm の円。$${f.pi(a2)}$`, d1: '同じように、公式に半径を入れる', d2: `$${f.sq(r)}=${n(a2)}$ だから、$${f.pi(a2)}$`, fig: donutFig(d, 2) });
    b.add(eq('"色の部分"', `#d{${f.pi(a1)}}-#g{${f.pi(a2)}}=#c{${f.pi(v)}}`), { label: 'ひいて求める', goal: '大きい円から、小さい円をひく', desc: `どちらも π がついているので、まとめて $${f.pi(v)}$`, fresh: true, fig: donutFig(d), why: why('半径をひいてから、計算してはだめ？', `$${n(R)}-${n(r)}=${n(w)}$ を半径にすると、**ちがう円**の面積になってしまう。`, [{ lines: [eq('"正しい"', `${f.pi(a1)}-${f.pi(a2)}=${f.pi(v)}`), eq('"まちがい"', `π×${f.sq(w)}=${f.pi(sq(w))}`)], note: '2乗してからひくのと、ひいてから2乗するのは、ちがう' }], '面積どうしをひくこと。'), quiz: ask('色の部分の面積は、どれ？', f.pi(v), [[f.pi(sq(w)), '半径をひいてから2乗するのは、ちがう円の面積だよ'], [f.pi(qadd(a1, a2)), 'とりのぞくのだから、ひき算だよ'], [n(v), 'π をつけ忘れているよ']]) });
    return b.done({ answer: `$${f.pi(v)}${CM2}$`, check: `小さい円 $${f.pi(a2)}$ と色の部分 $${f.pi(v)}$ をたすと、$${f.pi(a1)}$。大きい円の面積にもどる！`, doneGoal: '色の部分の面積が求められた！' });
  }
  const l1 = dbl(R),
    l2 = dbl(r),
    v = qadd(l1, l2);
  two(b, { L: '"外の円周"', ex: `2π×#a{${n(R)}}`, val: `#b{${f.pi(l1)}}`, label: '外の円周を求める', goal: '外がわの、円周の長さを求める', desc: `半径 $${n(R)}$ cm の円周。$${f.pi(l1)}$ cm`, d1: `$2πr$ に、半径 $${n(R)}$ を入れる`, d2: `$2×${n(R)}=${n(l1)}$ だから、$${f.pi(l1)}$ cm`, fig: donutFig(d, 11), why: whyLen(R, f), quiz: ask('外の円周を求める式は？', `2π×${n(R)}`, [[`π×${f.sq(R)}`, 'それは面積の式だよ'], [`π×${n(R)}`, '円周は「直径 × π」。直径は、半径の2倍だよ'], [`2π×${n(w)}`, '半径は、中心から外の円までだよ']]) });
  two(b, { L: '"内の円周"', ex: `2π×#d{${n(r)}}`, val: `#d{${f.pi(l2)}}`, label: '内の円周を求める', goal: '内がわの、円周の長さを求める', desc: `半径 $${n(r)}$ cm の円周。$${f.pi(l2)}$ cm`, d1: '同じように、公式に半径を入れる', d2: `$2×${n(r)}=${n(l2)}$ だから、$${f.pi(l2)}$ cm`, fig: donutFig(d, 12) });
  b.add(eq('"周の長さ"', `#b{${f.pi(l1)}}+#d{${f.pi(l2)}}=${f.pi(v)}`), { label: '2つの円周をたす', goal: '外のふちと、内のふちを合わせる', desc: `ふちは、外と内の2本。合わせて $${f.pi(v)}$ cm`, fresh: true, fig: donutFig(d), why: why('なぜ、内の円周もたすの？', '周の長さは、色の部分の**ふち全部**。ドーナツの形には、外がわと、あなのまわりの、2つのふちがある。', [{ fig: donutFig(d), note: '#b{だいだい}の線と、#d{紫}の線の、両方をたす' }]), quiz: ask('周の長さは、どれ？', f.pi(v), [[f.pi(l1), 'あなのまわりも、色の部分のふちだよ'], [f.pi(qsub(l1, l2)), '面積とちがって、ふちはたし算だよ'], [n(v), 'π をつけ忘れているよ']]) });
  return b.done({ answer: `$${f.pi(v)}${CM}$`, check: `直径どうしをたすと $${n(l1)}+${n(l2)}=${n(v)}$。「直径の合計 × π」で、$${f.pi(v)}$ cm。同じ答え！`, doneGoal: '周の長さが求められた！' });
}
const ringFig = (d: Ring, st = 0): Scene => {
  if (qeq(d.t, R360)) return donutFig(d, st);
  const t = qnum(d.t),
    low = t <= 180,
    R = low ? 112 : 82,
    c: P2 = low ? [t <= 90 ? W / 2 - R / 2 : W / 2, 66] : [W / 2, 104],
    r = R * clamp(qnum(d.r) / qnum(d.R), 0.36, 0.78),
    per = d.m === 'per';
  const len = (id: string, v: string, name: string, to: number, dy: number, pen: 'a' | 'd'): El[] => [seg(`${id}w`, [c[0], c[1] - dy], [c[0] + to, c[1] - dy], { pen, w: 1.6, ends: '<>' }), txt(id, [c[0] + to, c[1] - dy], v, { pen, size: 15, anchor: 'l', dx: 7 }), txt(`${id}n`, [c[0], c[1] - dy], `"${name}"`, { pen, size: 11, anchor: 'r', dx: -7 })];
  return pic(low ? 66 + R + 16 : 212, [
    st === 1 && arc('Bf', c, R, 0, t, { pie: true, pen: 'd', fill: 0.2, w: 2, hot: true }),
    poly('Z', [...pts(c, R, 0, t, 60), ...pts(c, r, t, 0, 60)], { pen: 'c', fill: st === 1 ? 0.1 : st === 2 ? 0.18 : G, line: false }),
    st === 2 && arc('Sf', c, r, 0, t, { pie: true, pen: 'g', fill: 0.4, w: 2, hot: true }),
    seg('i1l', c, polar(c, r, 0), { pen: 'g', w: 1.4, dash: true }),
    seg('i2l', c, polar(c, r, t), { pen: 'g', w: 1.4, dash: true }),
    seg('e1', polar(c, r, 0), polar(c, R, 0), { pen: per ? 'a' : 'k', w: per ? 4 : 2.2, hot: st === 13 }),
    seg('e2', polar(c, r, t), polar(c, R, t), { pen: per ? 'a' : 'k', w: per ? 4 : 2.2, hot: st === 13 }),
    arc('aR', c, R, 0, t, { pen: per ? 'b' : 'k', w: per ? 3.8 : 2.2, hot: st === 11 }),
    arc('ar', c, r, 0, t, { pen: per ? 'd' : 'k', w: per ? 3.8 : 2.2, hot: st === 12 }),
    { k: 'ang', id: 'g', c, a0: 0, a1: t, r: 14, pen: 'e', fill: 0.22 },
    low ? txt('i2', t <= 90 ? [c[0], c[1] + 9] : polar(c, 27, t / 2), `${d.f.n(d.t)}°`, { pen: 'e', size: 15, ...(t <= 90 ? { anchor: 'r' as const, dx: -9 } : {}) }) : [txt('i2', [W - 40, 178], `${d.f.n(d.t)}°`, { pen: 'e', size: 15 }), txt('anl', [W - 40, 194], '"中心角"', { pen: 'e', size: 11 })],
    dotp('O', c, { r: 3 }),
    ...(low
      ? [...len('i1', d.f.n(d.r) + CM, '内の半径', r, 19, 'd'), ...len('i0', d.f.n(d.R) + CM, '外の半径', R, 43, 'a')]
      : [
          txt('Rt', [W - 40, 128], '"外の半径"', { pen: 'a', size: 11 }),
          txt('i0', [W - 40, 112], d.f.n(d.R) + CM, { pen: 'a', size: 15 }),
          txt('rt', [40, 128], '"内の半径"', { pen: 'd', size: 11 }),
          txt('i1', [40, 112], d.f.n(d.r) + CM, { pen: 'd', size: 15 }),
        ]),
  ], `半径${d.f.t(d.R)}cmのおうぎ形から、同じ中心で半径${d.f.t(d.r)}cmのおうぎ形をとった形。中心角${d.f.t(d.t)}°`);
};
/** この型だけは 360° も受ける（2つの円の間は、よく出る形なので） */
const ringDeg = (v: Vals): Rat => {
  const a = rNum(v.f[2], '中心角', { pos: true });
  return qeq(a, R360) ? a : rDeg(v, 2);
};
const ringK: Def<Ring> = {
  kind: {
    k: 'ring',
    name: 'おうぎ形の間',
    group: '組み合わせた図形',
    sub: '同じ中心の2つのおうぎ形',
    form: '半径 {0} cm のおうぎ形から、\n半径 {1} cm のおうぎ形をとった形。\n中心角 {2}° のときの{a}',
    f: [LEN('外の半径'), LEN('内の半径'), { name: '中心角', ops: '.', size: 's' }],
    o: [MO],
    ex: [vals('ring', [9, 3, 120], ['area']), vals('ring', [8, 4, 90], ['per']), vals('ring', [10, 5, 72], ['area']), vals('ring', [5, 3, 360], ['area'])],
    note: '中心も中心角も同じ。円と円の間（ドーナツの形）は、中心角を $360°$ にする',
  },
  read: (v) => {
    const R = rLen(v, 0, '外の半径'),
      r = rLen(v, 1, '内の半径');
    if (qnum(r) >= qnum(R)) throw no('内の半径は、外の半径より短くしてください');
    return { R, r, t: ringDeg(v), m: rOpt(v, 0, ['area', 'per']), f: new Fm(decOf(v)) };
  },
  text: (d) => qeq(d.t, R360) ? `半径${d.f.t(d.R)}cmと${d.f.t(d.r)}cmの円の間の${nameOf(d.m)}` : `半径${d.f.t(d.R)}cmと${d.f.t(d.r)}cm、中心角${d.f.t(d.t)}°の間の${nameOf(d.m)}`,
  ask: (d) => ({ text: qeq(d.t, R360) ? `半径 $${d.f.n(d.R)}$ cm の円から、同じ中心の、半径 $${d.f.n(d.r)}$ cm の円をとりのぞいた。残った部分の**${nameOf(d.m)}**を求めよう。` : `半径 $${d.f.n(d.R)}$ cm、中心角 $${d.f.n(d.t)}°$ のおうぎ形から、同じ中心の、半径 $${d.f.n(d.r)}$ cm のおうぎ形をとりのぞいた。残った部分の**${nameOf(d.m)}**を求めよう。` }),
  start: (d) => `色の部分の${nameOf(d.m)}を求める`,
  fig: (d) => ringFig(d),
  solve(d) {
    if (qeq(d.t, R360)) return solveDonut(d, steps());
    const { R, r, t, m, f } = d,
      b = steps(),
      s = qdiv(t, R360),
      S = frMx(s),
      n = f.n,
      T = n(t);
    b.start([], { label: '問題の図', desc: m === 'area' ? '大きいおうぎ形から、同じ中心の小さいおうぎ形をとった残りが、#c{色の部分}' : '求めるのは、#c{色の部分}のまわりを**1周した長さ**。どんな線でできているか、指でなぞってみよう', goal: ringK.start(d), fig: ringFig(d) });
    b.add(eq('"割合"', `[#e{${T}}/360]=#e{${S}}`), { label: '円の何分のいくつか調べる', goal: '2つのおうぎ形の、中心角の割合を出す', desc: `中心角は、どちらも $${T}°$。円の $${S}$`, why: why('なぜ、割合は1つでいいの？', '大きいほうも小さいほうも、**中心角が同じ**。だから、どちらも円の同じ割合になる。', [{ fig: ringFig(d), note: '半径がちがっても、中心角が同じなら、円に対する割合は同じ' }]), quiz: ask('おうぎ形は、円の何分のいくつ？', S, [[frMx(qdiv(t, Q(180))), 'もとにするのは、1まわりの 360° だよ'], [frMx(qsub(Q(1), s)), 'それは、残りのほうだよ']]) });
    if (m === 'area') {
      const a1 = qmul(sq(R), s),
        a2 = qmul(sq(r), s),
        v = qsub(a1, a2);
      two(b, { L: '"大きいほう"', ex: `π×#a{${f.sq(R)}}×#e{${S}}`, val: `#d{${f.pi(a1)}}`, label: '大きいおうぎ形を求める', goal: '外がわの、おうぎ形の面積を求める', desc: `半径 $${n(R)}$ cm の円の $${S}$。$${f.pi(a1)}$`, d1: '円の面積 $πr^2$ に、割合をかける', d2: `$${n(sq(R))}×${S}=${n(a1)}$`, fig: ringFig(d, 1), why: whySec(R, s, f), quiz: ask('大きいおうぎ形の面積を求める式は？', `π×${f.sq(R)}×${S}`, [[`2π×${n(R)}×${S}`, 'それは弧の長さだよ'], [`π×${f.sq(R)}`, '割合を、かけ忘れているよ'], [`π×${f.sq(qsub(R, r))}×${S}`, '半径は、中心から外の弧までだよ']]) });
      two(b, { L: '"小さいほう"', ex: `π×#d{${f.sq(r)}}×#e{${S}}`, val: `#g{${f.pi(a2)}}`, label: '小さいおうぎ形を求める', goal: 'とりのぞいた、おうぎ形の面積を求める', desc: `半径 $${n(r)}$ cm の円の $${S}$。$${f.pi(a2)}$`, d1: '同じように、割合をかける', d2: `$${n(sq(r))}×${S}=${n(a2)}$`, fig: ringFig(d, 2) });
      b.add(eq('"色の部分"', `#d{${f.pi(a1)}}-#g{${f.pi(a2)}}=#c{${f.pi(v)}}`), { label: 'ひいて求める', goal: '大きいほうから、小さいほうをひく', desc: `どちらも π がついているので、まとめて $${f.pi(v)}$`, fresh: true, fig: ringFig(d), why: why('半径をひいてから、計算してはだめ？', `$${n(R)}-${n(r)}=${n(qsub(R, r))}$ を半径にすると、**ちがう形**の面積になってしまう。`, [{ lines: [eq('"正しい"', `${f.pi(a1)}-${f.pi(a2)}=${f.pi(v)}`), eq('"まちがい"', `π×${f.sq(qsub(R, r))}×${S}=${f.pi(qmul(sq(qsub(R, r)), s))}`)], note: '2乗してからひくのと、ひいてから2乗するのは、ちがう' }], '面積どうしをひくこと。'), quiz: ask('色の部分の面積は、どれ？', f.pi(v), [[f.pi(qmul(sq(qsub(R, r)), s)), '半径をひいてから2乗するのは、ちがう形の面積だよ'], [f.pi(qadd(a1, a2)), 'とりのぞくのだから、ひき算だよ'], [n(v), 'π をつけ忘れているよ']]) });
      return b.done({ answer: `$${f.pi(v)}${CM2}$`, check: `円どうしの差を先に求めてもよい。$(${f.pi(sq(R))}-${f.pi(sq(r))})×${S}=${f.pi(qsub(sq(R), sq(r)))}×${S}=${f.pi(v)}$。同じ答え！`, doneGoal: '色の部分の面積が求められた！' });
    }
    const l1 = qmul(dbl(R), s),
      l2 = qmul(dbl(r), s),
      w = qsub(R, r),
      l = qadd(l1, l2),
      v: Qp = { p: l, k: dbl(w) },
      sum = qpMx(v, f);
    two(b, { L: '"外の弧"', ex: `2π×#a{${n(R)}}×#e{${S}}`, val: `#b{${f.pi(l1)}}`, label: '外の弧の長さを求める', goal: '外がわの、弧の長さを求める', desc: `半径 $${n(R)}$ cm の円周の $${S}$。$${f.pi(l1)}$ cm`, d1: '円周 $2πr$ に、割合をかける', d2: `$2×${n(R)}×${S}=${n(l1)}$`, fig: ringFig(d, 11), why: whyLen(R, f), quiz: ask('外の弧の長さを求める式は？', `2π×${n(R)}×${S}`, [[`π×${f.sq(R)}×${S}`, 'それは面積の式だよ'], [`2π×${n(w)}×${S}`, '半径は、中心から外の弧までだよ'], [`2π×${n(R)}`, 'それは円1周分だよ']]) });
    two(b, { L: '"内の弧"', ex: `2π×#d{${n(r)}}×#e{${S}}`, val: `#d{${f.pi(l2)}}`, label: '内の弧の長さを求める', goal: '内がわの、弧の長さを求める', desc: `半径 $${n(r)}$ cm の円周の $${S}$。$${f.pi(l2)}$ cm`, d1: '同じように、割合をかける', d2: `$2×${n(r)}×${S}=${n(l2)}$`, fig: ringFig(d, 12) });
    b.add(eq('"まっすぐな所"', `(#a{${n(R)}}-#d{${n(r)}})×2=#a{${n(dbl(w))}}`), { label: 'まっすぐな所を求める', goal: '外の弧と内の弧をつなぐ、2本の長さを出す', desc: `1本は、半径の差の $${n(w)}$ cm。2本で $${n(dbl(w))}$ cm`, fresh: true, fig: ringFig(d, 13), why: why('なぜ、半径の差になるの？', '中心から外の弧までが外の半径。そのうち、中心から内の弧までは、とりのぞかれている。', [{ lines: [eq('"1本"', `#a{${n(R)}}-#d{${n(r)}}=${n(w)}`)], note: '残っている所だけが、まわりになる' }]), quiz: ask('まっすぐな所1本の長さは？', n(w), [[n(R), '内がわは、とりのぞかれているよ'], [n(r), '図の #a{まっすぐな所} を、もう一度見てみよう'.replace('#a{まっすぐな所}', 'まっすぐな所')], [n(qadd(R, r)), '外の半径と、内の半径の差だよ']]) });
    b.add(eq('"周の長さ"', `#b{${f.pi(l1)}}+#d{${f.pi(l2)}}+#a{${n(dbl(w))}}=${sum}`), { label: '全部をたす', goal: '弧2本と、まっすぐな所2本を合わせる', desc: `π のつく数どうしは、まとめられる。$${sum}$ cm`, fresh: true, fig: ringFig(d), why: whyKeep(f.pi(l), n(dbl(w)), sum, qpNum(v)), quiz: ask('周の長さは、どれ？', sum, [[f.pi(l), 'まっすぐな所も、まわりに入るよ'], [qpMx(qp(l1, dbl(w)), f), '内の弧も、まわりに入るよ'], [qpMx(qp(l, dbl(R)), f), 'まっすぐな所の長さは、半径の差だよ']]) });
    return b.done({ answer: `$(${sum})${CM}$`, check: `およそ ${about(qpNum(v))} cm。まわりを指でなぞると、外の弧 → まっすぐ → 内の弧 → まっすぐ で1周。4つとも入っている！`, doneGoal: '周の長さが求められた！' });
  },
};

/* ---- belt：円をしばるひも ---- */

interface Belt {
  r: Rat;
  n: 2 | 3 | 4;
  f: Fm;
}
const beltFig = (d: Belt, u = 0, st = 0): Scene => {
  const n = d.n,
    r = 41;
  const cs: P2[] = n === 2 ? [[W / 2 - r, 76], [W / 2 + r, 76]] : n === 3 ? [[W / 2 - r, 66], [W / 2 + r, 66], [W / 2, 66 + r * Math.sqrt(3)]] : [[W / 2 - r, 65], [W / 2 + r, 65], [W / 2 + r, 65 + 2 * r], [W / 2 - r, 65 + 2 * r]];
  const mid: P2 = [W / 2, n === 2 ? 76 : 104];
  const nor = cs.map((c, i): P2 => {
    const e = unit(sub(cs[(i + 1) % n], c));
    return [e[1], -e[0]];
  });
  const els: (El | false)[] = [];
  cs.forEach((c, i) => els.push(circ(`c${i}`, c, r, { pen: 'g', w: 1.6, fill: 0.08, o: u > 0.5 ? 0.35 : 1 })));
  if (st >= 1)
    cs.forEach((c, i) => {
      const p = cs[(i + n - 1) % n];
      const a = mul(nor[(i + n - 1) % n], r),
        z = mul(nor[i], r);
      void p;
      if (u < 0.5) els.push(seg(`s${i}a`, c, vadd(c, a), { pen: 'g', w: 1.3, dash: true }), seg(`s${i}b`, c, vadd(c, z), { pen: 'g', w: 1.3, dash: true }));
    });
  cs.forEach((c, i) => {
    const o = mul(nor[i], r);
    els.push(seg(`l${i}`, vadd(c, o), vadd(cs[(i + 1) % n], o), { pen: 'a', w: 4, hot: st === 1, o: u > 0.5 ? 0.35 : 1 }));
  });
  cs.forEach((c, i) => {
    const m = nor[(i + n - 1) % n];
    const a0 = (Math.atan2(m[1], m[0]) * 180) / Math.PI;
    const q: P2 = [c[0] + (mid[0] - c[0]) * u, c[1] + (mid[1] - c[1]) * u];
    els.push(arc(`a${i}`, q, r, a0, a0 + 360 / n, { pen: 'b', w: 4.4, hot: st === 2 }));
  });
  if (u < 0.5) {
    els.push(seg('rr', cs[1], polar(cs[1], r, 20), { pen: 'd', w: 2.4 }), txt('i0', polar(cs[1], r, 0), d.f.n(d.r) + CM, { pen: 'd', dx: 12, anchor: 'l', size: 15 }));
    if (st === 1) els.push(txt('ll', [W / 2, cs[0][1] - r], d.f.n(dbl(d.r)) + CM, { pen: 'a', dy: 13, size: 14, bold: true }));
  }
  return pic(n === 2 ? 150 : 212, [els], `半径${d.f.t(d.r)}cmの円${n}つを、ひもでぴったりしばった図`);
};
const beltK: Def<Belt> = {
  kind: {
    k: 'belt',
    name: '円をしばるひも',
    group: '組み合わせた図形',
    sub: '缶や丸太をひもでしばる',
    form: '半径 {0} cm の円\n{a}を、\nぴったりしばるひもの長さ',
    f: [LEN('半径')],
    o: [{ name: '円の数', items: [{ v: 'n3', t: '3つ' }, { v: 'n2', t: '2つ' }, { v: 'n4', t: '4つ' }] }],
    ex: [vals('belt', [5], ['n3']), vals('belt', [4], ['n2']), vals('belt', [6], ['n4'])],
    note: 'ひもの太さや、結び目は考えない',
  },
  read: (v) => ({ r: rLen(v, 0, '半径'), n: Number(rOpt(v, 0, ['n3', 'n2', 'n4']).slice(1)) as 2 | 3 | 4, f: new Fm(decOf(v)) }),
  text: (d) => `半径${d.f.t(d.r)}cmの円${d.n}つをしばるひもの長さ`,
  ask: (d) => ({ text: `底面の半径が $${d.f.n(d.r)}$ cm の缶を ${d.n} つ、たがいにくっつけてならべ、まわりをひもでぴったりしばった。真上から見た図で、**ひもの長さ**を求めよう。結び目は考えない。` }),
  start: () => 'ひもの長さを求める',
  fig: (d) => beltFig(d),
  solve(d) {
    const { r, n, f } = d,
      b = steps(),
      D = dbl(r),
      st = qmul(D, Q(n)),
      ang = 360 / n,
      v: Qp = { p: D, k: st },
      s = qpMx(v, f);
    b.start([], { label: '問題の図', desc: '円の外がわに、ひもをぴんとかけて1周させた。ひもの長さを、どう分けて考えるかな？', goal: 'ひもの長さを求める', fig: beltFig(d) });
    b.add(eq('"ひも"', `#a{"直線 ${n}本"}+#b{"弧 ${n}本"}`), { label: '直線と弧に分ける', goal: 'ひもを、2種類の部分に分ける', desc: `#a{まっすぐな所}が ${n} 本、#b{曲がった所}が ${n} 本`, fig: beltFig(d, 0, 3), why: why('どこで、直線と弧に分かれるの？', 'まっすぐなひもは、円の**接線**。中心から接点への半径と**垂直**になる所が、分かれ目。', [{ play: [beltFig(d), beltFig(d, 0, 3)], note: '点線の半径と、まっすぐなひもは、垂直に交わっている', ms: 1100 }]), quiz: askT('ひもは、どんな部分に分けられる？', `直線 ${n} 本と、弧 ${n} 本`, [['直線だけ', '円にそって、曲がっている所もあるよ'], ['弧だけ', '円と円の間は、まっすぐだよ'], [`円周 ${n} つ分`, 'ひもは、円の内がわを通っていないよ']]) });
    two(b, { L: '"直線"', ex: `#a{${f.n(D)}}×${n}`, val: `#a{${f.n(st)}}`, label: '直線の部分を求める', goal: 'まっすぐな所の長さを求める', desc: `1本は、半径2つ分の $${f.n(D)}$ cm。${n} 本で $${f.n(st)}$ cm`, d1: `直線1本は、中心と中心のきょりと同じ。半径2つ分で $${f.n(r)}×2=${f.n(D)}$`, d2: `$${f.n(D)}×${n}=${f.n(st)}$`, l1: '1本の長さを見る', fig: beltFig(d, 0, 1), why: why('なぜ、直線1本は半径2つ分なの？', 'まっすぐなひもと、中心どうしを結ぶ線、2本の半径で、**長方形**ができる。向かい合う辺は、長さが同じ。', [{ fig: beltFig(d, 0, 1), note: '中心と中心のきょりは、くっついた円の半径2つ分' }]), quiz: ask('まっすぐな所1本の長さは？', f.n(D), [[f.n(r), '中心から中心まで。半径のいくつ分かな？'], [f.n(dbl(D)), '中心から中心まで、と同じ長さだよ']]) });
    b.add(eq(`"弧 ${n}本"`, '"円周1つ分"'), { label: '弧を集める', goal: '曲がった所を、1つにまとめる', desc: `弧1本の中心角は $${ang}°$。${n} 本集めると $360°$ で、**円1周分**`, fresh: true, fig: beltFig(d, 1, 2), tween: (x) => beltFig(d, x, 2), ms: 1900, why: why('なぜ、ちょうど1周分になるの？', 'ひもをたどって1まわりすると、向きも **360°** 変わる。向きが変わるのは曲がった所だけだから、弧の中心角の和は 360°。', [{ play: [beltFig(d, 0, 2), beltFig(d, 1, 2)], note: `$${ang}°×${n}=360°$`, ms: 1600 }]), quiz: askT(`${n}本の弧を集めると、何になる？`, '円周1つ分', [['半円の弧1つ分', `弧1本の中心角は $${ang}°$。${n} 本で何度かな？`], [`円周 ${n} つ分`, `弧1本は、円の $[1/${n}]$ だよ`]]) });
    two(b, { L: '"弧"', ex: `2π×#d{${f.n(r)}}`, val: `#b{${f.pi(D)}}`, label: '円周を求める', goal: '曲がった所の長さを求める', desc: `半径 $${f.n(r)}$ cm の円周。$${f.pi(D)}$ cm`, d1: '円周の公式 $2πr$ に、半径を入れる', d2: `$2×${f.n(r)}=${f.n(D)}$`, why: whyLen(r, f) });
    b.add(eq('"ひも"', `#b{${f.pi(D)}}+#a{${f.n(st)}}`), { label: '合わせる', goal: '曲がった所と、まっすぐな所をたす', desc: `$${f.pi(D)}$ と $${f.n(st)}$ は、これ以上まとめられない`, fresh: true, fig: beltFig(d, 0, 3), why: whyKeep(f.pi(D), f.n(st), s, qpNum(v)), quiz: ask('ひもの長さは、どれ？', s, [[f.pi(qadd(D, st)), 'π のつく数と、つかない数は、まとめられないよ'], [qpMx(qp(qmul(D, Q(n)), st), f), '弧は、全部で円1周分だよ'], [f.pi(D), 'まっすぐな所も、たそう']]) });
    return b.done({ answer: `$(${s})${CM}$`, check: `およそ ${about(qpNum(v))} cm。円1つの円周（およそ ${about(qnum(D) * Math.PI)} cm）に、直線 ${n} 本分の $${f.n(st)}$ cm をたした長さになっている！`, doneGoal: 'ひもの長さが求められた！' });
  },
};
export const COMBO2: Def[] = [semiK, turnK, trackK, ringK, beltK];
export { clamp };
