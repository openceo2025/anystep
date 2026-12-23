/* 2回の移動：平行な2本の軸で2回折り返す（twopar）、交わる2本の軸で2回折り返す（twocross）、
 * 平行移動と180°の回転・180°の回転を2回（twomix）。1回の移動でいうと、何になるかを考える。 */
import { UserError } from '../../core/step.ts';
import { centroid, dirOf, mid, polar, rot, sub, type P2 } from '../../figure/geom.ts';
import { seg, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import type { Rat } from '../../core/rational.ts';
import { Q, qmul, qdiv } from '../../core/rational.ts';
import { nMx, qnum } from '../../math/num.ts';
import { Sheet, add2, edges, foldOver, link, moving, pr, shape, slideBy, spot, tw, turnBy, wayP, wayT, type Nm, type Path, type Seg2, type Sub } from './base.ts';

const GROUP = '組み合わせ・応用';
const N = ['A', 'B', 'C'],
  M = N.map((n) => pr(n)),
  L = N.map((n) => pr(n, 2));

interface Kit {
  sh: Sheet;
  p0: P2[];
  p1: P2[];
  p2: P2[];
  g1: Path;
  g2: Path;
  /** いつも出しておくもの（軸・中心） */
  keep: El[];
}
const s0 = (K: Kit, o?: number): El[] => [shape('p0', K.p0, 'a', o ? { o } : {}), ...K.sh.labs(N, { pen: 'a' })];
const s1 = (K: Kit, o?: number): El[] => [shape('p1', K.p1, 'd', o ? { o } : {}), ...K.sh.labs(M, { pen: 'd' })];
const s2 = (K: Kit, o?: number): El[] => [shape('p2', K.p2, 'e', o ? { o } : {}), ...K.sh.labs(L, { pen: 'e' })];
const names = (ps: P2[], ids: string[], vs: string[]): Nm[] => ps.map((q, i) => ({ id: ids[i], p: q, v: vs[i], from: centroid(ps) }));

/** はじめの2つの手：1回目・2回目の移動 */
function first(b: ReturnType<typeof steps>, K: Kit, t1: string, t2: string, d1: string, d2: string, al: string): void {
  b.add([say(`1回目：${t1}`)], { label: '1回目の移動', goal: '1回目に動かした図形をかく', desc: d1, fig: K.sh.scene([...K.keep, ...s0(K), ...s1(K)], `1回目の移動のあと。${al}`), ...tw(moving(K.sh, [...K.keep, ...s0(K)], K.p0, K.g1, N, M, '1回目の移動のようす', { pen: 'd', id: 'p1' }), 2000) });
  b.add([say(`2回目：${t2}`)], { label: '2回目の移動', goal: '2回目に動かした図形をかく', desc: d2, fig: K.sh.scene([...K.keep, ...s0(K), ...s1(K, 0.5), ...s2(K)], `2回目の移動のあと。${al}`), ...tw(moving(K.sh, [...K.keep, ...s0(K), ...s1(K, 0.5)], K.p1, K.g2, M, L, '2回目の移動のようす', { id: 'p2' }), 2000) });
}

/* ================ 平行な2本の軸 ================ */

interface ParP {
  d: Rat;
  /** ℓ → m の順か */
  lm: boolean;
}
function parKit(p: ParP): Kit & { x1: number; x2: number; ax: Seg2[]; sg: 1 | -1 } {
  const sg = p.lm ? 1 : -1,
    d = Math.min(4.4, Math.max(2.9, qnum(p.d) * 0.75));
  const p0: P2[] = ([[-1.2, 3.4], [-2.4, 0.5], [-0.5, 1.3]] as P2[]).map((q) => [q[0] * sg, q[1]]);
  const x2 = d * sg;
  const g1 = foldOver([0, 0], [0, 1], [0, 2]),
    g2 = foldOver([x2, 0], [x2, 1], [x2, 2]);
  const p1 = p0.map((q) => g1(q, 1)),
    p2 = p1.map((q) => g2(q, 1));
  const sh = new Sheet([...p0, ...p2, [0, -0.3], [0, 4.6]], { grid: false, margin: 0.8, minH: 6 });
  const ax: Seg2[] = [sh.line([0, 0], [0, 1]), sh.line([x2, 0], [0, 1])];
  const nm = p.lm ? ['ℓ', 'm'] : ['m', 'ℓ'];
  sh.place([{ id: 'x1', p: ax[0][1], v: nm[0], from: ax[0][0] }, { id: 'x2', p: ax[1][1], v: nm[1], from: ax[1][0] }, ...names(p0, N, N), ...names(p1, M, M), ...names(p2, L, L)], [...ax, ...edges(p0), ...edges(p1), ...edges(p2), ...p0.map((q, i) => [q, p2[i]] as const)]);
  const keep = [seg('ax1', ...ax[0], { pen: 'b', w: 2.6 }), seg('ax2', ...ax[1], { pen: 'b', w: 2.6 }), sh.lab('x1', { pen: 'b' }), sh.lab('x2', { pen: 'b' })];
  return { sh, p0, p1, p2, g1, g2, keep, x1: 0, x2, ax, sg };
}
/** 点 A の道を、a・a・b・b の4つに分けた図 */
function parABs(K: ReturnType<typeof parKit>, st: number, d: string): El[] {
  const A = K.p0[0],
    A1 = K.p1[0],
    A2 = K.p2[0],
    y = A[1],
    F: P2 = [K.x1, y],
    G: P2 = [K.x2, y];
  const t = (id: string, a: P2, c: P2, v: string, pen: 'c' | 'd'): El[] => [seg(id, a, c, { pen, w: 3 }), K.sh.tag(`${id}t`, mid(a, c), v, [[0, 13], [0, -13]], { pen, size: 16 })];
  const yb = K.ax[0][0][1] + 0.55;
  return [
    ...t('a1', A, F, 'a', 'c'),
    ...t('a2', F, A1, 'a', 'c'),
    ...(st > 0 ? [...t('b1', A1, G, 'b', 'd'), ...t('b2', G, A2, 'b', 'd')] : []),
    ...(st > 1 ? [seg('dd', [K.x1, yb], [K.x2, yb], { pen: 'b', w: 2, ends: '<>' }), K.sh.tag('ddt', [(K.x1 + K.x2) / 2, yb], d, [[0, 0]], { pen: 'b' })] : []),
  ];
}
const twopar: Sub<ParP> = {
  kind: {
    k: 'twopar',
    name: '平行な軸で2回',
    group: GROUP,
    sub: '2回折り返すと平行移動',
    form: 'きょりが {0} cm の平行な2直線 ℓ、m。\n{a} の順に、2回対称移動する',
    f: [{ name: '2直線のきょり', ops: '.', size: 's' }],
    o: [{ name: '折り返す順', items: [{ v: 'lm', t: 'ℓ → m' }, { v: 'ml', t: 'm → ℓ' }] }],
    ex: [vals('twopar', [5], ['lm']), vals('twopar', [4], ['ml']), vals('twopar', ['3.5'], ['lm'])],
  },
  read: (v) => {
    const d = rNum(v.f[0] ?? [], '2直線のきょり', { min: 0, max: 999, noFrac: true });
    if (d.n <= 0) throw new UserError('2直線のきょりは、0 より大きい数にしてください（0 だと、2本が重なってしまいます）');
    return { d, lm: rOpt(v, 0, ['lm', 'ml']) === 'lm' };
  },
  fig: (p) => {
    const K = parKit(p);
    return K.sh.scene([...K.keep, ...s0(K)], '三角形 ABC と、平行な2直線 ℓ、m');
  },
  text: (p) => `平行な2本の軸（${nMx(p.d, true)}cm）で、2回対称移動`,
  ask: (p) => {
    const [x, y] = p.lm ? ['ℓ', 'm'] : ['m', 'ℓ'];
    return { text: `直線 #b{$ℓ, m$} は平行で、きょりは $${nMx(p.d, true)}'cm'$。$△ABC$ を、$${x}$ を軸として対称移動し、つづけて $${y}$ を軸として対称移動した。これは、**1回の移動**でいうと、どんな移動？` };
  },
  start: () => '2回の移動を、1回の移動で言いかえる',
  solve(p): KitSolution {
    const b = steps(),
      K = parKit(p),
      [x, y] = p.lm ? ['ℓ', 'm'] : ['m', 'ℓ'],
      d = nMx(p.d, true),
      a2 = nMx(qmul(p.d, Q(2)), true),
      way = p.lm ? '右' : '左';
    b.start([], { label: '問題の図', desc: `まず $${x}$、つぎに $${y}$ で折り返す。順番に動かして、さいごの図形と、はじめの図形をくらべよう。`, goal: '1回ずつ、順に動かしてみる', fig: K.sh.scene([...K.keep, ...s0(K)], '三角形 ABC と、平行な2直線 ℓ、m') });
    first(b, K, `$${x}$ を軸に対称移動`, `$${y}$ を軸に対称移動`, `$${x}$ を折り目にして折り返す。#d{$△A′B′C′$} は、**裏返し**になった。`, `こんどは $${y}$ を折り目にして折り返す。もう一度、裏返しになる。`, '');
    const mid3 = K.sh.scene([...K.keep, ...s0(K), ...s1(K, 0.25), ...s2(K), ...K.p0.map((q, i) => link(`k${i}`, q, K.p2[i], { dash: true }))], 'はじめの三角形と、さいごの三角形が、同じ向きでならんでいる図');
    b.add([say('1回の **平行移動** と同じ')], {
      label: '向きをくらべる',
      goal: '1回の移動でいうと、どれになるかを決める',
      desc: '2回裏返すと、もとの向きにもどる。#a{$△ABC$} と #e{$△A′′B′′C′′$} は、同じ向き。だから **平行移動**。',
      fig: mid3,
      quiz: choose('$△ABC$ を $△A′′B′′C′′$ に重ねる、1回の移動は？', '平行移動', [
        ['対称移動', '2つの三角形は、裏返しの関係かな。向きを見くらべよう'],
        ['回転移動', '2つの三角形の向きは、同じだよ。回す必要はあるかな'],
      ]),
      why: why('2回折り返すと、なぜ平行移動になるの？', '1回折ると裏返し、もう1回折ると、**裏の裏で、もとの向き**にもどる。', [
        { play: [K.sh.scene([...K.keep, ...s0(K)], 'はじめ'), K.sh.scene([...K.keep, ...s0(K, 0.4), ...s1(K)], '1回目のあと'), K.sh.scene([...K.keep, ...s0(K, 0.4), ...s1(K, 0.3), ...s2(K)], '2回目のあと')], note: '$A→B→C$ と回る向きは、反対 → もとどおり、と変わる' },
        { text: `軸が平行だから、どちらの折り返しでも、点は**軸に垂直な、同じ直線の上**を進む。だから、まっすぐずれるだけ。` },
      ]),
    });
    const f = (st: number, al: string): Scene => K.sh.scene([...K.keep, ...s0(K, 0.5), ...s1(K, 0.25), ...s2(K, 0.5), ...parABs(K, st, `${d}'cm'`)], al);
    b.group({
      label: 'ずれた長さを調べる',
      goal: 'ずれた長さを求める',
      desc: `ずれた長さは、$ℓ$ と $m$ のきょりの**2倍**。$${d}×2=${a2}'cm'$。`,
      quiz: chooseVal('$A$ から $A′′$ までの長さは？', `$${a2}'cm'$`, [
        [`$${d}'cm'$`, 'それは、$ℓ$ と $m$ の間の長さだよ'],
        ['$A$ の場所によって変わる', '$A$ が1本目の軸から遠いほど、1回目は長く進むね。では、2回目はどうなるかな'],
        [`$${nMx(qdiv(p.d, Q(2)), true)}'cm'$`, '$A$ から $A′′$ までは、$ℓ$ から $m$ までより長いよ'],
      ]),
    });
    b.step([say(`$A$ から $${x}$ までと、$${x}$ から $A′$ までは等しい（$#c{a}$ とする）`)], { label: '1回目に進んだ長さ', desc: '対称移動では、軸からのきょりが両がわで等しい。', fig: f(0, 'A から軸、軸から A′ が、どちらも a') });
    b.step([say(`$A′$ から $${y}$ までと、$${y}$ から $A′′$ までも等しい（$#d{b}$ とする）`)], { label: '2回目に進んだ長さ', desc: '2回目も同じ。軸の両がわで、きょりが等しい。', fig: f(1, 'A′ から軸、軸から A″ が、どちらも b') });
    b.step([ctr(`#c{a}+#d{b}=${d}'cm'`), eq('AA′′', '#c{a}+#c{a}+#d{b}+#d{b}')], { label: 'a と b を図で見る', desc: `$ℓ$ から $m$ までが、ちょうど $a+b$。$AA′′$ には、$a$ と $b$ が2つずつある。`, fig: f(2, 'ℓ と m の間が a+b になっている図'), why: why('なぜ、ちょうど2倍になるの？', '$ℓ$ と $m$ の間には、$a$ と $b$ が**1つずつ**。$A$ から $A′′$ までには、$a$ と $b$ が**2つずつ**。', [{ fig: f(2, 'a と b がならんだ図'), note: '#c{緑の $a$} と #d{紫の $b$} の数を、数えてみよう' }, { text: '$A$ がどこにあっても、$a+b$ は、いつも $ℓ$ と $m$ のきょり。だから、ずれる長さは、どの点も同じ。' }]) });
    b.step([eq('AA′′', `${d}×2`), eq('', `${a2}'cm'`)], { label: '2倍する', desc: `$a+b$ が2つ分だから、$${d}×2=${a2}'cm'$。`, fig: mid3 });
    return b.done({
      answer: `$ℓ$ に垂直に、**${way}へ $${a2}'cm'$** の**平行移動**`,
      check: `$B$ から $B′′$ まで、$C$ から $C′′$ までも、同じ長さで平行。平行移動のきまりに合っている。`,
      doneGoal: '1回の移動で言いかえられた！',
    });
  },
  make: (t) => vals('twopar', [t.ri(3, 9)], [t.pick(['lm', 'ml'])]),
};

/* ================ 交わる2本の軸 ================ */

interface CroP {
  a: number;
  lm: boolean;
}
function croKit(p: CroP): Kit & { sg: 1 | -1; f1: number; f2: number } {
  /* ℓ → m が反時計回りになるように、ℓ・m を置く。m → ℓ のときは、時計回りに進む */
  const sg = p.lm ? 1 : -1,
    a = p.a,
    f1 = 90 - sg * 0.55 * a,
    f2 = f1 + sg * a;
  const O: P2 = [0, 0];
  const at = (r: number, k: number): P2 => polar(O, r, f1 - sg * a * k);
  /* 角 a と b が、どちらもせまくなりすぎない所に A を置く（文字が線にかからないように） */
  const kA = Math.min(0.44, 27 / a);
  /* せまい角では、B を外がわに置いて、軸の両がわの B′ と B″ の名前がぶつからないようにする */
  const p0 = a < 40 ? [at(3.5, 0.4), at(4.2, 0.73), at(2.4, 0.5)] : [at(4.1, kA), at(3.6, kA + 0.38), at(2.4, kA + 0.08)];
  const g1 = foldOver(O, polar(O, 1, f1)),
    g2 = foldOver(O, polar(O, 1, f2));
  const p1 = p0.map((q) => g1(q, 1)),
    p2 = p1.map((q) => g2(q, 1));
  const E1 = polar(O, 5, f1),
    E2 = polar(O, 5, f2);
  const sh = new Sheet([...p0, ...p1, ...p2, O, E1, E2], { grid: false, margin: 0.7, minH: 6 });
  const ax: Seg2[] = [[polar(O, -0.5, f1), E1], [polar(O, -0.5, f2), E2]];
  const nm = p.lm ? ['ℓ', 'm'] : ['m', 'ℓ'];
  sh.place(
    [{ id: 'x1', p: E1, v: nm[0], from: O }, { id: 'x2', p: E2, v: nm[1], from: O }, { id: 'O', p: O, v: 'O', from: [0, 3], gap: 3 }, ...names(p0, N, N), ...names(p1, M, M), ...names(p2, L, L)],
    [...ax, ...edges(p0), ...edges(p1), ...edges(p2), [O, p0[0]], [O, p1[0]], [O, p2[0]]],
  );
  const keep = [seg('ax1', ...ax[0], { pen: 'b', w: 2.6 }), seg('ax2', ...ax[1], { pen: 'b', w: 2.6 }), sh.lab('x1', { pen: 'b' }), sh.lab('x2', { pen: 'b' }), spot('sO', O, 'b', { r: 5 }), sh.lab('O', { pen: 'b' })];
  return { sh, p0, p1, p2, g1, g2, keep, sg, f1, f2 };
}
/** 中心のまわりの角の印。a0 から a1 まで（向きは問わない）。文字つき */
function sect(sh: Sheet, id: string, a: number, c: number, r: number, v: string, pen: 'b' | 'c' | 'd' | 'e', avoid: Seg2[]): El[] {
  const lo = Math.min(a, c),
    hi = Math.max(a, c),
    m = (lo + hi) / 2;
  const at = (d: number, x = 0): P2 => {
    const q = polar([0, 0], d, m + x);
    return [q[0], -q[1]];
  };
  return [{ k: 'ang', id, c: [0, 0], a0: lo, a1: hi, r, pen, w: 2.4, fill: 0.16 }, ...(v ? [sh.tag(`${id}t`, [0, 0], v, [at(r + 11), at(r + 15), at(r + 20), at(r + 28), at(r + 38), at(r + 28, -(hi - lo) / 4), at(r + 28, (hi - lo) / 4), at(r + 42, -(hi - lo) / 4), at(r + 42, (hi - lo) / 4)], { pen, avoid })] : [])];
}
function croABs(K: ReturnType<typeof croKit>, st: number, a: string): El[] {
  const O: P2 = [0, 0],
    d0 = dirOf(O, K.p0[0]),
    near = (x: number, y: number): number => y + ((((x - y + 540) % 360) + 360) % 360) - 180;
  const D0 = near(d0, K.f1),
    D1 = near(dirOf(O, K.p1[0]), K.f1),
    D2 = near(dirOf(O, K.p2[0]), K.f2);
  const w = Math.abs(K.f2 - K.f1);
  const r = w < 45 ? 74 : 40;
  const av: Seg2[] = [K.p0[0], K.p1[0], K.p2[0], polar(O, 5, K.f1), polar(O, 5, K.f2)].map((q) => [O, q] as const);
  return [
    ...[K.p0[0], K.p1[0], ...(st > 0 ? [K.p2[0]] : [])].map((q, i) => seg(`oa${i}`, O, q, { pen: 'k', w: 1.5, o: 0.6 })),
    ...(st < 2 ? [...sect(K.sh, 'a1', D0, K.f1, r, 'a', 'c', av), ...sect(K.sh, 'a2', K.f1, D1, r, 'a', 'c', av)] : []),
    ...(st === 1 ? [...sect(K.sh, 'b1', D1, K.f2, r, 'b', 'd', av), ...sect(K.sh, 'b2', K.f2, D2, r, 'b', 'd', av)] : []),
    ...(st === 2 ? [...sect(K.sh, 'c1', K.f1, K.f2, 34, a, 'b', av)] : []),
    ...(st === 3 ? [...sect(K.sh, 'c2', D0, D2, 34, a, 'c', av)] : []),
  ];
}
const twocross: Sub<CroP> = {
  kind: {
    k: 'twocross',
    name: '交わる軸で2回',
    group: GROUP,
    sub: '2回折り返すと回転移動',
    form: '点 O で {0} ° の角をつくる2直線 ℓ、m。\n{a} の順に、2回対称移動する',
    f: [{ name: '2直線がつくる角', ops: '', size: 's' }],
    o: [{ name: '折り返す順', items: [{ v: 'lm', t: 'ℓ → m' }, { v: 'ml', t: 'm → ℓ' }] }],
    ex: [vals('twocross', [45], ['lm']), vals('twocross', [60], ['ml']), vals('twocross', [90], ['lm']), vals('twocross', [30], ['lm'])],
    note: '2直線がつくる角は、小さいほう（90° まで）で答える',
  },
  read: (v) => {
    const a = rInt(v.f[0] ?? [], '2直線がつくる角', { min: 0, max: 999 });
    if (a > 90) throw new UserError('2直線がつくる角は、小さいほうの角（90° まで）を入れてください');
    if (a < 30) throw new UserError('角が小さすぎて、図が重なってしまいます。30° から 90° までにしてください');
    return { a, lm: rOpt(v, 0, ['lm', 'ml']) === 'lm' };
  },
  fig: (p) => {
    const K = croKit(p);
    return K.sh.scene([...K.keep, ...s0(K)], '三角形 ABC と、点 O で交わる2直線 ℓ、m');
  },
  text: (p) => `${p.a}°で交わる2本の軸で、2回対称移動`,
  ask: (p) => {
    const [x, y] = p.lm ? ['ℓ', 'm'] : ['m', 'ℓ'];
    return { text: `直線 #b{$ℓ, m$} は点 $O$ で交わり、その角は $${p.a}°$。$△ABC$ を、$${x}$ を軸として対称移動し、つづけて $${y}$ を軸として対称移動した。これは、**1回の移動**でいうと、どんな移動？` };
  },
  start: () => '2回の移動を、1回の移動で言いかえる',
  solve(p): KitSolution {
    const b = steps(),
      K = croKit(p),
      [x, y] = p.lm ? ['ℓ', 'm'] : ['m', 'ℓ'],
      a = p.a,
      way = p.lm ? '反時計回り' : '時計回り',
      half = a === 90;
    b.start([], { label: '問題の図', desc: `まず $${x}$、つぎに $${y}$ で折り返す。順番に動かして、さいごの図形と、はじめの図形をくらべよう。`, goal: '1回ずつ、順に動かしてみる', fig: K.sh.scene([...K.keep, ...s0(K)], '三角形 ABC と、点 O で交わる2直線 ℓ、m') });
    first(b, K, `$${x}$ を軸に対称移動`, `$${y}$ を軸に対称移動`, `$${x}$ を折り目にして折り返す。#d{$△A′B′C′$} は、**裏返し**になった。`, `こんどは $${y}$ を折り目にして折り返す。もう一度、裏返しになる。`, '');
    const cmp = K.sh.scene([...K.keep, ...s0(K), ...s1(K, 0.25), ...s2(K), seg('oa0', [0, 0], K.p0[0], { pen: 'c', w: 2 }), seg('oa2', [0, 0], K.p2[0], { pen: 'c', w: 2 })], 'はじめの三角形と、さいごの三角形を、点 O と結んだ図');
    b.add([say('1回の **回転移動** と同じ')], {
      label: '向きをくらべる',
      goal: '1回の移動でいうと、どれになるかを決める',
      desc: '2回裏返したので、裏返しではない。でも、向きは変わっている。点 $O$ のまわりを**回った**形。',
      fig: cmp,
      quiz: choose('$△ABC$ を $△A′′B′′C′′$ に重ねる、1回の移動は？', '回転移動', [
        ['平行移動', '2つの三角形の向きは、同じかな。辺のかたむきを見よう'],
        ['対称移動', '2回裏返すと、もう裏返しではなくなるよ'],
      ]),
      why: why('なぜ、点 O が中心になるの？', '点 $O$ は、2本の軸の**両方の上**にある。だから、2回折り返しても、1度も動かない。', [
        { play: [K.sh.scene([...K.keep, ...s0(K)], 'はじめ'), K.sh.scene([...K.keep, ...s0(K, 0.4), ...s1(K)], '1回目のあと'), K.sh.scene([...K.keep, ...s0(K, 0.4), ...s1(K, 0.3), ...s2(K)], '2回目のあと')], note: '点 $O$ は、ずっと同じ場所' },
        { text: '折り返しても、$O$ からのきょりは変わらない。**動かない点があって、そこからのきょりが同じ**。これは回転移動。' },
      ]),
    });
    const f = (st: number, al: string, v = `${a}°`): Scene => K.sh.scene([...K.keep, shape('p0', K.p0, 'a', { o: 0.45 }), shape('p1', K.p1, 'd', { o: st === 3 ? 0.15 : 0.3 }), shape('p2', K.p2, 'e', { o: 0.45 }), K.sh.lab('A', { pen: 'a' }), K.sh.lab(M[0], { pen: 'd' }), K.sh.lab(L[0], { pen: 'e' }), ...croABs(K, st, v)], al);
    b.group({
      label: '回った角を調べる',
      goal: '回った角の大きさを求める',
      desc: `回った角は、$ℓ$ と $m$ がつくる角の**2倍**。$${a}°×2=${2 * a}°$。`,
      quiz: chooseVal('$∠AOA′′$ は、何度？', `$${2 * a}°$`, [
        [`$${a}°$`, 'それは、$ℓ$ と $m$ がつくる角だよ'],
        ['$A$ の場所によって変わる', '$OA$ が1本目の軸からはなれるほど、1回目は大きく回るね。では、2回目はどうなるかな'],
        [`$${180 - a}°$`, '$180°$ からひくきまりは、ここでは使わないよ'],
      ]),
    });
    b.step([say(`$OA$ と $${x}$ の角、$${x}$ と $OA′$ の角は等しい（$#c{a}$ とする）`)], { label: '1回目に回った角', desc: '折ると重なるから、軸の両がわの角は等しい。', fig: f(0, 'OA と軸、軸と OA′ の角が、どちらも a') });
    b.step([say(`$OA′$ と $${y}$ の角、$${y}$ と $OA′′$ の角も等しい（$#d{b}$ とする）`)], { label: '2回目に回った角', desc: '2回目も同じ。軸の両がわで、角が等しい。', fig: f(1, 'OA′ と軸、軸と OA″ の角が、どちらも b') });
    b.step([ctr(`#c{a}+#d{b}=${a}°`), eq('∠AOA′′', '#c{a}+#c{a}+#d{b}+#d{b}')], { label: 'a と b を図で見る', desc: `$ℓ$ と $m$ がつくる角が、ちょうど $a+b$。$∠AOA′′$ には、$a$ と $b$ が2つずつある。`, fig: f(2, 'ℓ と m の間の角が a+b になっている図'), why: why('なぜ、ちょうど2倍になるの？', '$ℓ$ と $m$ の間には、$a$ と $b$ が**1つずつ**。$OA$ から $OA′′$ までには、$a$ と $b$ が**2つずつ**。', [{ fig: f(1, 'a と b がならんだ図'), note: '#c{緑の $a$} と #d{紫の $b$} の数を、数えてみよう' }]) });
    b.step([eq('∠AOA′′', `${a}°×2`), eq('', `${2 * a}°`)], { label: '2倍する', desc: `$a+b$ が2つ分だから、$${a}°×2=${2 * a}°$。`, fig: f(3, '∠AOA″ の大きさをかいた図', `${2 * a}°`) });
    return b.done({
      answer: half ? '点 $O$ を中心とする、**$180°$** の**回転移動**（点対称移動）' : `点 $O$ を中心とする、**${way}に $${2 * a}°$** の**回転移動**`,
      check: `$OA$ と $OA′′$ の長さは同じ。$∠BOB′′$ をはかっても $${2 * a}°$ で、回転移動のきまりに合っている。`,
      doneGoal: '1回の移動で言いかえられた！',
    });
  },
  make: (t) => vals('twocross', [t.pick([30, 35, 40, 45, 45, 50, 60, 60, 70, 90])], [t.pick(['lm', 'ml'])]),
};

/* ================ 平行移動と180°・180°を2回 ================ */

interface MixP {
  k: 'sr' | 'rr';
  v: P2;
}
const T1: P2[] = [[1, 3], [0, 0], [3, 1]];
interface MixK extends Kit {
  O: P2;
  P: P2;
  /** 1回の180°回転の中心（sr のとき） */
  X: P2;
}
function mixKit(p: MixP): MixK {
  const p0 = T1,
    v = p.v;
  const O: P2 = p.k === 'sr' ? [v[0] + (v[0] < -1 ? -1 : 4), v[1]] : v[0] < 0 ? [-1, 0] : [4, 0];
  const P = add2(O, v);
  const g1 = p.k === 'sr' ? slideBy(v) : turnBy(O, 180),
    g2 = turnBy(p.k === 'sr' ? O : P, 180);
  const rd = (q: P2): P2 => [Math.round(q[0]) + 0, Math.round(q[1]) + 0];
  const p1 = p0.map((q) => rd(g1(q, 1))),
    p2 = p1.map((q) => rd(g2(q, 1)));
  const X: P2 = [O[0] - v[0] / 2, O[1] - v[1] / 2];
  const way = [0, 30, 60, 90, 120, 150].flatMap((d) => [...(p.k === 'sr' ? p1 : p0).map((q) => rot(q, d, O)), ...(p.k === 'rr' ? p1.map((q) => rot(q, d, P)) : [])]).map((q): P2 => [q[0] * 0.95 + O[0] * 0.05, q[1] * 0.95 + O[1] * 0.05]);
  const sh = new Sheet([...p0, ...p1, ...p2, O, ...(p.k === 'rr' ? [P] : []), ...way], { margin: 0.8 });
  sh.place(
    [{ id: 'O', p: O, v: 'O', gap: 3 }, ...(p.k === 'rr' ? [{ id: 'P', p: P, v: 'P', gap: 3 }] : [{ id: 'X', p: X, v: 'X', gap: 3 }]), ...names(p0, N, N), ...names(p1, M, M), ...names(p2, L, L)],
    [...edges(p0), ...edges(p1), ...edges(p2), ...p0.map((q, i) => [q, p2[i]] as const)],
  );
  const keep = [spot('sO', O, 'b', { r: 5 }), sh.lab('O', { pen: 'b' }), ...(p.k === 'rr' ? [spot('sP', P, 'b', { r: 5 }), sh.lab('P', { pen: 'b' })] : [])];
  return { sh, p0, p1, p2, g1, g2, keep, O, P, X };
}
const twomix: Sub<MixP> = {
  kind: {
    k: 'twomix',
    name: 'ずらす・180°回す',
    group: GROUP,
    sub: '組み合わせを1回で言う',
    form: '{a}\n（{b}へ {0} ます、{c}へ {1} ます）',
    f: [
      { name: '左右のますの数', ops: '', size: 's' },
      { name: '上下のますの数', ops: '', size: 's' },
    ],
    o: [
      { name: '組み合わせ', items: [{ v: 'sr', t: '平行移動 → 点 O で 180° 回転' }, { v: 'rr', t: '点 O で 180° → 点 P で 180°' }] },
      { name: '左右', items: [{ v: 'r', t: '右' }, { v: 'l', t: '左' }] },
      { name: '上下', items: [{ v: 'u', t: '上' }, { v: 'd', t: '下' }] },
    ],
    ex: [vals('twomix', [2, 2], ['sr', 'r', 'd']), vals('twomix', [5, 1], ['rr', 'r', 'u']), vals('twomix', [4, 0], ['sr', 'r', 'u'])],
    note: '上の組み合わせでは平行移動の長さ、下の組み合わせでは O から P までの長さ',
  },
  read: (v) => {
    const k = rOpt(v, 0, ['sr', 'rr']);
    const x = rInt(v.f[0] ?? [], '左右のますの数', { min: 0, max: 99 }),
      y = rInt(v.f[1] ?? [], '上下のますの数', { min: 0, max: 99 });
    if (!x && !y) throw new UserError(k === 'sr' ? '0ますでは、図形が動きません。どちらかを、1以上の数にしてください' : 'O と P が同じ点だと、2回回して、もとの場所にもどります。どちらかを、1以上の数にしてください');
    const p: MixP = { k, v: [(rOpt(v, 1, ['r', 'l']) === 'r' ? x : -x) + 0, (rOpt(v, 2, ['u', 'd']) === 'u' ? y : -y) + 0] };
    if (x > 9 || y > 9) throw new UserError('図が大きすぎて、方眼に入りきりません。ますの数を、小さくしてください');
    mixKit(p);
    return p;
  },
  fig: (p) => {
    const K = mixKit(p);
    return K.sh.scene([...K.keep, ...s0(K)], `三角形 ABC と、回転の中心 ${p.k === 'sr' ? 'O' : 'O、P'}`);
  },
  text: (p) => (p.k === 'sr' ? `${wayP(p.v)} 平行移動して、180°回転` : `点Oで180°、点Pで180°の回転`),
  ask: (p) => ({
    text:
      p.k === 'sr'
        ? `方眼の上の $△ABC$ を、まず **${wayT(p.v)}** 平行移動し、つぎに #b{点 $O$} を中心に **$180°$** 回転移動した。これは、**1回の移動**でいうと、どんな移動？`
        : `方眼の上の $△ABC$ を、#b{点 $O$} を中心に **$180°$** 回転移動し、つぎに #b{点 $P$} を中心に **$180°$** 回転移動した。$P$ は、$O$ から ${wayT(p.v)}の点。**1回の移動**でいうと、どんな移動？`,
  }),
  start: () => '2回の移動を、1回の移動で言いかえる',
  solve(p): KitSolution {
    const b = steps(),
      K = mixKit(p),
      sr = p.k === 'sr',
      v2: P2 = [p.v[0] * 2, p.v[1] * 2];
    b.start([], { label: '問題の図', desc: '1回ずつ、順に動かしていこう。さいごに、はじめの図形と、さいごの図形をくらべる。', goal: '1回ずつ、順に動かしてみる', fig: K.sh.scene([...K.keep, ...s0(K)], `三角形 ABC と、回転の中心 ${sr ? 'O' : 'O、P'}`) });
    first(b, K, sr ? `${wayT(p.v)} 平行移動` : '点 $O$ を中心に $180°$ 回転', sr ? '点 $O$ を中心に $180°$ 回転' : '点 $P$ を中心に $180°$ 回転', sr ? `どの頂点も、${wayT(p.v)} だけずらす。向きは変わらない。` : '点 $O$ を中心に $180°$ 回す。図形は、**逆さま**になった。', sr ? '点 $O$ を中心に $180°$ 回す。図形は、**逆さま**になった。' : 'こんどは、点 $P$ を中心に $180°$ 回す。もう一度、逆さまになる。', '');
    const con = (o: Partial<{ dash: boolean }> = {}): El[] => K.p0.map((q, i) => link(`k${i}`, q, K.p2[i], { w: 2, ...o }));
    if (sr) {
      const base = [...K.keep, ...s0(K), ...s1(K, 0.2), ...s2(K)];
      b.add([say('1回の **$180°$ の回転移動** と同じ')], {
        label: '向きをくらべる',
        goal: '1回の移動でいうと、どれになるかを決める',
        desc: '#a{$△ABC$} と #e{$△A′′B′′C′′$} は、上下も左右も逆さま。だから、$180°$ の回転（点対称移動）。',
        fig: K.sh.scene(base, 'はじめの三角形と、さいごの三角形が、逆さまの関係になっている図'),
        quiz: choose('$△ABC$ を $△A′′B′′C′′$ に重ねる、1回の移動は？', '$180°$ の回転移動', [
          ['平行移動', '2つの三角形の向きは、同じかな'],
          ['対称移動', '裏返しにはなっていないよ。$A→B→C$ と回る向きを見よう'],
          ['$90°$ の回転移動', '上のほうの頂点が、どこに来たかを見よう'],
        ]),
        why: why('平行移動をしても、向きは変わらないの？', '**ずらすだけなら、向きは同じ**。この問題で向きが変わるのは、2回目に $180°$ 回したとき。', [{ play: [K.sh.scene([...K.keep, ...s0(K)], 'はじめ'), K.sh.scene([...K.keep, ...s0(K, 0.4), ...s1(K)], 'ずらしたあと'), K.sh.scene([...K.keep, ...s0(K, 0.4), ...s1(K, 0.3), ...s2(K)], '回したあと')], note: '同じ向き → 逆さま' }]),
      });
      const cr = [...con(), spot('sX', K.X, 'c', { r: 5.5 }), K.sh.lab('X', { pen: 'c' })];
      const off = sub(K.X, K.O);
      b.add([say('3本の線分は、1つの点 $X$ で交わる')], {
        label: '新しい中心をさがす',
        goal: '1回で回すときの、中心を見つける',
        desc: `$AA′′, BB′′, CC′′$ を引くと、どれも #c{点 $X$} を通る。$X$ は、$O$ から ${wayT(off)}の点。`,
        fig: K.sh.scene([...base, ...cr], '対応する点を結ぶ3本の線分が、1つの点 X で交わる図'),
        quiz: choose('$180°$ の回転の中心は、どうやって見つける？', '対応する点を結んだ線分の、真ん中', [
          ['点 $O$ と同じ点', '$OA$ と $OA′′$ の長さは、等しいかな'],
          ['対応する点を結んだ線分の、はし', '中心は、対応する2点から同じきょりにあるよ'],
        ]),
        why: why('なぜ、真ん中が中心なの？', '$180°$ 回すと、点・中心・対応する点は**一直線**。中心からのきょりも等しいから、中心は真ん中。', [{ play: [0, 0.35, 0.7, 1].map((t) => K.sh.scene([spot('sX', K.X, 'c', { r: 5.5 }), K.sh.lab('X', { pen: 'c' }), ...s0(K, 0.5), shape('w', K.p0.map((q) => rot(q, 180 * t, K.X)), 'e')], '点 X を中心に、三角形が半回転する図')), note: '$X$ を中心に、1回だけ $180°$ 回してみたようす' }], '2回目の中心 $O$ とは、ちがう点になる。'),
      });
      return b.done({ answer: `点 $X$（$O$ から ${wayT(off)}）を中心とする、**$180°$** の**回転移動**`, check: `$AX=A′′X$、$BX=B′′X$、$CX=C′′X$。どの頂点でも、$X$ が真ん中になっている。`, doneGoal: '1回の移動で言いかえられた！' });
    }
    const base = [...K.keep, ...s0(K), ...s1(K, 0.2), ...s2(K)];
    b.add([say('1回の **平行移動** と同じ')], {
      label: '向きをくらべる',
      goal: '1回の移動でいうと、どれになるかを決める',
      desc: '$180°+180°=360°$ で、向きはもとにもどる。#a{$△ABC$} と #e{$△A′′B′′C′′$} は、同じ向き。だから **平行移動**。',
      fig: K.sh.scene(base, 'はじめの三角形と、さいごの三角形が、同じ向きでならんでいる図'),
      quiz: choose('$△ABC$ を $△A′′B′′C′′$ に重ねる、1回の移動は？', '平行移動', [
        ['$180°$ の回転移動', '逆さまの逆さまは、どんな向きになるかな'],
        ['対称移動', '裏返しにはなっていないよ'],
      ]),
      why: why('180° を2回で、もとにもどらないの？', '**向き**はもとにもどる。でも、回す中心がちがうので、**場所**はずれる。', [{ play: [K.sh.scene([...K.keep, ...s0(K)], 'はじめ'), K.sh.scene([...K.keep, ...s0(K, 0.4), ...s1(K)], '1回目のあと'), K.sh.scene([...K.keep, ...s0(K, 0.4), ...s1(K, 0.3), ...s2(K)], '2回目のあと')], note: '逆さま → もとの向き' }, { text: 'もし、同じ点を中心に2回とも $180°$ 回したら、もとの場所にぴったりもどる。' }]),
    });
    b.add([say(`$O$ から $P$：${wayT(p.v, 'b')}`), say(`$A$ から $A′′$：${wayT(v2, 'c')}`)], {
      label: 'ずれた長さを数える',
      goal: 'どの向きに、どれだけずれたかを調べる',
      desc: `$A$ から $A′′$ までを数えると、${wayT(v2)}。$O$ から $P$ までの、ちょうど**2倍**。`,
      fig: K.sh.scene([...base, seg('op', K.O, K.P, { pen: 'b', w: 2.8, ends: '>' }), ...K.p0.map((q, i) => link(`k${i}`, q, K.p2[i], { w: 2 }))], 'O から P への矢印と、対応する点を結ぶ線分が、平行になっている図'),
      quiz: choose('$A$ から $A′′$ までは、どれだけずれている？', wayT(v2), [
        [wayT(p.v), 'それは、$O$ から $P$ まで。$A$ から $A′′$ までを数えよう'],
        [wayT([-v2[0], -v2[1]]), '向きが反対だよ。青から赤へ進む向きで答えよう'],
        [wayT([p.v[0] * 3, p.v[1] * 3]), 'ますの数を、もう一度数えよう'],
      ]),
      why: why('なぜ、OP の2倍になるの？', '$O$ は $AA′$ の真ん中、$P$ は $A′A′′$ の真ん中。行きと帰りで、**差が2回分**たまる。', [
        { fig: K.sh.scene([...K.keep, spot('q0', K.p0[0], 'a'), K.sh.lab('A', { pen: 'a' }), spot('q1', K.p1[0], 'd'), K.sh.lab(M[0], { pen: 'd' }), spot('q2', K.p2[0], 'e'), K.sh.lab(L[0], { pen: 'e' }), seg('z0', K.p0[0], K.O, { pen: 'g', tick: 1 }), seg('z1', K.O, K.p1[0], { pen: 'g', tick: 1 }), seg('z2', K.p1[0], K.P, { pen: 'd', tick: 2 }), seg('z3', K.P, K.p2[0], { pen: 'd', tick: 2 }), seg('op', K.O, K.P, { pen: 'b', w: 2.8, ends: '>' }), link('k0', K.p0[0], K.p2[0], { w: 2.6 })], 'A から O を通って A′ へ、A′ から P を通って A″ へ進む図'), note: '#c{緑の $AA′′$} は、#b{だいだいの $OP$} と平行で、長さは2倍' },
        { text: 'もし $P$ が $O$ と同じ点なら、ずれは 0。$P$ を1ます動かすと、$A′′$ は、いつも2ます動く。' },
      ]),
    });
    return b.done({ answer: `**${wayT(v2)}** の**平行移動**`, check: `$B$ から $B′′$、$C$ から $C′′$ までも、${wayT(v2)}。どの点も同じだけずれている。`, doneGoal: '1回の移動で言いかえられた！' });
  },
  make: (t) =>
    until(() => {
      const k = t.pick(['sr', 'rr']);
      const v = k === 'sr' ? vals('twomix', [t.ri(1, 3) * 2, t.ri(0, 2)], ['sr', 'r', t.pick(['u', 'd'])]) : vals('twomix', [t.ri(4, 6), t.ri(0, 2)], ['rr', t.pick(['r', 'l']), t.pick(['u', 'd'])]);
      try {
        const p = twomix.read(v);
        return mixKit(p).sh.k >= 18.5 ? v : null;
      } catch (e) {
        if (e instanceof UserError) return null;
        throw e;
      }
    }, 200),
};
export const TWOS = { twopar, twocross, twomix };
