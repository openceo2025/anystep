/* 回転移動と角度：回した角とはさむ角から、ほかの角を求める（ang・angb）、一直線になるまで回す（roll）。 */
import { UserError } from '../../core/step.ts';
import { centroid, dirOf, polar, triAngles, type P2 } from '../../figure/geom.ts';
import { seg, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { Sheet, dirT, edges, moving, shape, spot, turnBy, tw, type Nm, type Seg2, type Sub } from './base.ts';

const GROUP = '組み合わせ・応用';
const N = ['A', 'B', 'C'];
const FA = (name: string): { name: string; ops: string; size: 's' } => ({ name, ops: '', size: 's' });

/** 中心 o のまわりの角の印（a から c まで。向きは問わない）と、角の大きさ */
function wedgeEl(sh: Sheet, id: string, o: P2, a: number, c: number, r: number, v: string, pen: Pen, hot = false, avoid: readonly Seg2[] = []): El[] {
  const lo = Math.min(a, c),
    hi = Math.max(a, c),
    m = (lo + hi) / 2,
    half = (hi - lo) / 2;
  const at = (d: number, x = 0): P2 => {
    const q = polar([0, 0], d, m + x);
    return [q[0], -q[1]];
  };
  /* せまい角では、文字が辺にかからないように、遠くへ置く */
  const need = Math.max(r + 13, Math.min(60, 15 / Math.sin((Math.min(half, 80) * Math.PI) / 180)));
  /* 角のまん中が辺の上に来るときは、少し横にずらす */
  const offs = [0, 0.35, -0.35, 0.6, -0.6].flatMap((u) => [at(need, u * half), at(need + 7, u * half)]);
  return [{ k: 'ang', id, c: o, a0: lo, a1: hi, r, pen, w: 2.4, fill: 0.16, hot }, ...(v ? [sh.tag(`${id}t`, o, v, [...offs, at(need + 16), at(need + 24)], { pen, keep: true, avoid })] : [])];
}

/* ================ ∠BAE・∠CAD ================ */

interface AngP {
  /** ∠BAC・回した角 */
  a: number;
  t: number;
  cw: boolean;
  /** 求める角：'bae' か 'cad'。'th' は、回した角を求める（∠BAE か ∠CAD が分かっている） */
  q: 'bae' | 'cad' | 'th';
}
interface AK {
  sh: Sheet;
  A: P2;
  ps: P2[];
  im: P2[];
  /** 向き（度）：B・C・D・E */
  b: number;
  c: number;
  d: number;
  e: number;
  s: number;
}
function akit(p: AngP): AK {
  const s = p.cw ? -1 : 1,
    A: P2 = [0, 0];
  /* 向きの順は、時計回りに B → C。全体が、上のほうにまとまるように回しておく */
  const lo = Math.min(-p.a, s * p.t, s * p.t - p.a, 0),
    hi = Math.max(0, s * p.t);
  const b = 90 - (lo + hi) / 2,
    c = b - p.a,
    d = b + s * p.t,
    e = c + s * p.t;
  const ps: P2[] = [A, polar(A, 4.6, b), polar(A, 3.6, c)],
    im: P2[] = [A, polar(A, 4.6, d), polar(A, 3.6, e)];
  const sh = new Sheet([...ps, ...im, polar(A, 5.2, 90)], { grid: false, margin: 0.8, minH: 6 });
  const segs: Seg2[] = [...edges(ps), ...edges(im)];
  sh.place([{ id: 'A', p: A, v: 'A', from: [0, 3], gap: 3 }, { id: 'B', p: ps[1], v: 'B', from: A }, { id: 'C', p: ps[2], v: 'C', from: A }, { id: 'D', p: im[1], v: 'D', from: A }, { id: 'E', p: im[2], v: 'E', from: A }] as Nm[], segs);
  return { sh, A, ps, im, b, c, d, e, s };
}
/** 図。st：0 問題、1 回した角の印、2 答え */
function afig(p: AngP, st: number): Scene {
  const K = akit(p),
    { sh, A } = K;
  const bae = p.q === 'bae' || (p.q === 'th' && p.cw);
  const plus = bae === p.cw;
  const ansV = plus ? p.a + p.t : Math.abs(p.a - p.t);
  const [q0, q1] = bae ? [K.b, K.e] : [K.c, K.d];
  const mv: [number, number] = bae ? [K.c, K.e] : [K.b, K.d];
  const th = p.q === 'th';
  const els: El[] = [shape('org', K.ps, 'a', { fill: 0.12 }), shape('img', K.im, 'e', { fill: 0.12 }), ...sh.labs(N, { pen: 'a' }), ...sh.labs(['D', 'E'], { pen: 'e' }), spot('sA', A, 'b', { r: 5.5 })];
  /* 3つの角は、内がわから 青・緑・紫 の順に、弧の大きさを変えて重ねる。札も、弧ごとに別の高さに置く */
  const av = [...edges(K.ps), ...edges(K.im)];
  els.push(...wedgeEl(sh, 'wa', A, K.b, K.c, 24, `${p.a}°`, 'a', false, av));
  if (st >= 1) els.push(...wedgeEl(sh, 'wt', A, mv[0], mv[1], 66, th ? (st >= 2 ? `${p.t}°` : '') : `${p.t}°`, 'c', st === 1, av));
  const show = th ? `${ansV}°` : st >= 2 ? `${ansV}°` : '"？"';
  els.push(...wedgeEl(sh, 'wq', A, q0, q1, 92, show, 'd', st === 2 && !th, av));
  return sh.scene(els, `三角形 ABC を、点 A を中心に回して、三角形 ADE にした図`);
}
const whySame = (p: AngP): Why => {
  const K = akit(p),
    P = turnBy(K.A, K.s * p.t);
  const base = [shape('org', K.ps, 'a', { fill: 0.1 }), ...K.sh.labs(N, { pen: 'a' }), spot('sA', K.A, 'b', { r: 5.5 })];
  return why(
    '$∠BAD$ と $∠CAE$ は、なぜ等しいの？',
    'どちらも、**回した角**だから。辺 $AB$ も辺 $AC$ も、いっしょに同じだけ回っている。',
    [{ play: [0, 0.35, 0.7, 1].map((t) => K.sh.scene([...base, shape('w', K.ps.map((q) => P(q, t)), 'e', { fill: 0.1 }), ...(t ? [...wedgeEl(K.sh, 'x', K.A, K.b, K.b + K.s * p.t * t, 60, '', 'c'), ...wedgeEl(K.sh, 'y', K.A, K.c, K.c + K.s * p.t * t, 40, '', 'c')] : [])], '三角形が回るにつれて、2つの角が同じだけ開いていく図')), note: '#c{緑の2つの角}が、同じだけ開いていく' }],
    '回した角は、もとの点と、**その点が動いた先**とでつくる角。$B$ なら $D$、$C$ なら $E$。',
  );
};
function solveAng(p: AngP): KitSolution {
  const b = steps(),
    K = akit(p);
  const bae = p.q === 'bae' || (p.q === 'th' && p.cw),
    plus = bae === p.cw,
    th = p.q === 'th';
  const W = bae ? '∠BAE' : '∠CAD',
    ROT = bae ? '∠CAE' : '∠BAD',
    OTH = bae ? '∠BAD' : '∠CAE';
  const { a, t } = p,
    ans = plus ? a + t : Math.abs(a - t);
  const base = [shape('org', K.ps, 'a', { fill: 0.12 }), ...K.sh.labs(N, { pen: 'a' }), spot('sA', K.A, 'b', { r: 5.5 })];
  b.start([th ? ctr(`∠BAC=#a{${a}°},"  "${W}=#d{${ans}°}`) : ctr(`∠BAC=#a{${a}°},"  "回した角"=#c{${t}°}`.replace('回した角"', '"回した角"'))], {
    label: '問題の図',
    desc: `$△ABC$ を、点 $A$ を中心に回すと $△ADE$ になる。$B$ は $D$ へ、$C$ は $E$ へ動いた。`,
    goal: '回した角が、図のどこにあるかをさがす',
    fig: afig(p, 0),
  });
  b.add([ctr(th ? `∠BAD=∠CAE="回した角"` : `∠BAD=∠CAE=#c{${t}°}`)], {
    label: '回した角を見つける',
    goal: '対応する点から、回した角を見つける',
    desc: `$B→D$、$C→E$ と動いたから、$∠BAD$ と $∠CAE$ が回した角。${th ? 'この角を求めればよい。' : `どちらも $${t}°$。`}`,
    fig: afig(p, 1),
    ...tw(moving(K.sh, base, K.ps, turnBy(K.A, K.s * t), N, ['A', 'D', 'E'], '三角形が、点 A を中心に回る図', { id: 'img' }), 2000),
    quiz: choose('回した角と等しいのは、どの角？', `$${ROT}$`, [
      [`$${W}$`, `$${W[1]}$ が動いた先は、$${W[3]}$ かな`.replace('A', 'A')],
      ['$∠BAC$', 'それは、もとの三角形の中の角だよ'],
      ['$∠DAE$', 'それは、回したあとの三角形の中の角だよ'],
    ]),
    why: whySame(p),
  });
  const big = Math.max(a, t);
  if (th) {
    b.add([eq(W, `∠BAC+${ROT}`), eq(`#d{${ans}°}`, `#a{${a}°}+${ROT}`)], {
      label: '角のつながりを見る',
      goal: '分かっている角と、回した角をつなぐ',
      desc: `$${W}$ は、$∠BAC$ と $${ROT}$ を**合わせた角**。`,
      fig: afig(p, 1),
      quiz: choose(`$${W}$ は、どの2つの角を合わせたもの？`, `$∠BAC$ と $${ROT}$`, [
        [`$∠BAC$ と $${W}$`, `$${W}$ そのものは、入らないよ`],
        [`$∠BAD$ と $∠CAE$`, 'その2つは、重なっている所があるかもしれないよ。図の線を、順に見よう'],
      ]),
      why: why('角をたしてよいのは、どんなとき？', '2つの角が、**すきまなく、重ならずに**となり合っているとき。', [{ fig: afig(p, 1), note: '#a{青い角}と #c{緑の角}が、となり合って #d{紫の角}になる' }]),
    });
    b.group({ label: '回した角を計算する', goal: '回した角を求める', desc: `合わせた角から、$∠BAC$ をひいて $${t}°$。`, quiz: chooseVal('回した角は、何度？', `$${t}°$`, [[`$${ans + a}°$`, '合わせた角のほうが大きいよ。たすのではなく、ひこう'], [`$${ans}°$`, `それは、$${W}$ の大きさだよ`], [`$${a}°$`, 'それは、$∠BAC$ の大きさだよ']]) });
    b.step([eq(ROT, `#d{${ans}°}-#a{${a}°}`)], { label: '合わせた角からひく', desc: `$${ROT}$ は、$${W}$ から $∠BAC$ をひいたのこり。`, fig: afig(p, 1) });
    b.step([eq(ROT, `${t}°`)], { label: '計算する', desc: `$${ans}°-${a}°=${t}°$。`, fig: afig(p, 2) });
    return b.done({ answer: `**${dirT(p.cw)}に $${t}°$**`, check: `$${a}°+${t}°=${ans}°$ で、$${W}$ と合っている。`, doneGoal: '回した角が求められた！' });
  }
  const [big1, sm1] = t >= a ? [ROT_(bae), '∠BAC'] : ['∠BAC', ROT_(bae)];
  const f1 = plus ? `∠BAC+${ROT}` : `${big1}-${sm1}`;
  const c1 = (x: string): string => (x === '∠BAC' ? `#a{${a}°}` : `#c{${t}°}`);
  /* ひき算のときに使う回した角：∠CAD なら ∠BAD、∠BAE なら ∠CAE */
  b.add([eq(W, f1)], {
    label: plus ? 'たす角を見つける' : 'ひく角を見つける',
    goal: `${W} を、分かっている角で表す`,
    desc: plus ? `$${W}$ は、$∠BAC$ と $${ROT}$ を**合わせた角**。` : `$${W}$ は、$${big1}$ から $${sm1}$ を**のぞいた、のこりの角**。`,
    fig: afig(p, 1),
    quiz: choose(`$${W}$ は、どう表せる？`, `$${f1}$`, [
      plus ? [`$∠BAC-${ROT}$`, `$${W}$ は、$∠BAC$ より大きい？ 小さい？ 図で見よう`] : [`$∠BAC+${ROT_(bae)}$`, `$${W}$ は、$∠BAC$ と $${ROT_(bae)}$ が重なっていない所だよ`],
      plus ? [`$∠BAC+∠DAE$`, '回した角が、入っていないよ'] : [`$${big1}+${OTH}$`, '図の角を、順に指でなぞってみよう'],
    ]),
    why: plus ? why('たし算になるのは、なぜ？', `$${W}$ の中に、線 $${bae ? 'AC' : 'AB'}$ が入っている。その線で、**2つの角に分かれる**。`, [{ fig: afig(p, 1), note: '#a{青い角}と #c{緑の角}が、となり合っている' }]) : why('ひき算になるのは、なぜ？', `**大きい角の中に、小さい角がすっぽり入っている**から。のこりが $${W}$。`, [{ fig: afig(p, 1), note: `大きいほうは $${big}°$ の角。紫の弧が、のこりの角` }]),
  });
  b.group({
    label: '角を計算する',
    goal: `${W} の大きさを求める`,
    desc: `数を入れて計算すると、$${ans}°$。`,
    quiz: chooseVal(`$${W}$ は、何度？`, `$${ans}°$`, [
      [`$${plus ? Math.abs(a - t) : a + t}°$`, plus ? '合わせた角だから、たし算だよ' : 'のこりの角だから、ひき算だよ'],
      [`$${t}°$`, 'それは、回した角だよ'],
      [`$${a}°$`, 'それは、$∠BAC$ の大きさだよ'],
    ]),
  });
  b.step([eq(W, plus ? `#a{${a}°}+#c{${t}°}` : `${c1(big1)}-${c1(sm1)}`)], { label: '数を入れる', desc: '分かっている角の大きさを入れる。', fig: afig(p, 1) });
  b.step([eq(W, `${ans}°`)], { label: '計算する', desc: `$${plus ? `${a}°+${t}°` : `${big}°-${Math.min(a, t)}°`}=${ans}°$。`, fig: afig(p, 2) });
  const o2 = plus ? a + t : ans;
  return b.done({ answer: `$${W}=${ans}°$`, check: plus ? `$∠DAE$ も $${a}°$。$${OTH}+∠DAE=${t}°+${a}°=${o2}°$ と、別の角からも同じ答えになる。` : t > a ? `$∠DAE$ も $${a}°$。$${ans}°+${a}°=${t}°$ で、回した角と合っている。` : `$${ans}°+${t}°=${a}°$ で、$∠BAC$ と合っている。`, doneGoal: '角の大きさが求められた！' });
}
const ROT_ = (bae: boolean): string => (bae ? '∠CAE' : '∠BAD');

const lim = (a: number, t: number, q: AngP['q'], cw: boolean): AngP => {
  if (a < 15 || t < 15) throw new UserError('角が小さすぎて、図が重なってしまいます。どちらの角も、15° 以上にしてください');
  if (a >= 180) throw new UserError('三角形の角は、180° より小さくなります。∠BAC を小さくしてください');
  if (a + t > 180) throw new UserError('2つの角の和が 180° をこえると、図が重なって見えません。和が 180° までになるようにしてください');
  const p = { a, t, cw, q };
  if (((q === 'bae') !== cw || q === 'th') && q !== 'th' && Math.abs(a - t) < 10) throw new UserError(a === t ? '∠BAC と回す角が同じだと、2つの辺がぴったり重なって、求める角ができません。ちがう大きさにしてください' : '求める角が小さすぎて、図が見えにくくなります。2つの角の差を、10° 以上にしてください');
  return p;
};
const DIR = { name: '回す向き', items: [{ v: 'cw', t: '時計回り' }, { v: 'ccw', t: '反時計回り' }] };
const askAng = (p: AngP): string => {
  const w = p.q === 'th' ? (p.cw ? '∠BAE' : '∠CAD') : p.q === 'bae' ? '∠BAE' : '∠CAD';
  return p.q === 'th'
    ? `$△ABC$ を、#b{点 $A$} を中心に${dirT(p.cw)}に回して、$△ADE$ にした。$∠BAC=${p.a}°$、$${w}=${p.a + p.t}°$ のとき、**何度**回した？`
    : `$△ABC$ を、#b{点 $A$} を中心に${dirT(p.cw)}に $${p.t}°$ 回して、$△ADE$ にした。$∠BAC=${p.a}°$ のとき、**$${w}$** は何度？`;
};
const ang: Sub<AngP> = {
  kind: {
    k: 'ang',
    name: '回転と角度',
    group: GROUP,
    sub: '∠BAE・∠CAD を求める',
    form: '△ABC を点 A を中心に、{a}に {0} °\n回して △ADE にする。\n∠BAC＝{1} ° のとき、{b} は？',
    f: [FA('回す角'), FA('∠BAC')],
    o: [DIR, { name: '求める角', items: [{ v: 'bae', t: '∠BAE' }, { v: 'cad', t: '∠CAD' }] }],
    ex: [vals('ang', [50, 60], ['cw', 'bae']), vals('ang', [90, 35], ['cw', 'cad']), vals('ang', [40, 75], ['ccw', 'bae'])],
  },
  read: (v: Vals) => lim(rInt(v.f[1] ?? [], '∠BAC', { min: 0, max: 999 }), rInt(v.f[0] ?? [], '回す角', { min: 0, max: 999 }), rOpt(v, 1, ['bae', 'cad']), rOpt(v, 0, ['cw', 'ccw']) === 'cw'),
  fig: (p) => afig(p, 0),
  text: (p) => `${p.t}°回したときの、${p.q === 'bae' ? '∠BAE' : '∠CAD'} の大きさ`,
  ask: (p) => ({ text: askAng(p) }),
  start: (p) => `${p.q === 'bae' ? '∠BAE' : '∠CAD'} の大きさを求める`,
  solve: solveAng,
  make: (t) =>
    until(() => {
      const v = vals('ang', [t.ri(4, 20) * 5, t.ri(5, 16) * 5], [t.pick(['cw', 'ccw']), t.pick(['bae', 'cad'])]);
      try {
        const p = ang.read(v);
        return Math.abs(p.a - p.t) >= 15 && p.a + p.t <= 165 ? v : null;
      } catch {
        return null;
      }
    }),
};
const angb: Sub<AngP> = {
  kind: {
    k: 'angb',
    name: '回した角を求める',
    group: GROUP,
    sub: '角の大きさから逆に求める',
    form: '△ABC を点 A を中心に、{a}に回して\n△ADE にする。∠BAC＝{0} °、\n（∠BAE か ∠CAD の、大きいほう）＝{1} °',
    f: [FA('∠BAC'), FA('大きいほうの角')],
    o: [DIR],
    ex: [vals('angb', [40, 110], ['cw']), vals('angb', [65, 140], ['ccw']), vals('angb', [55, 90], ['cw'])],
    note: '時計回りなら ∠BAE、反時計回りなら ∠CAD が大きいほうになる',
  },
  read: (v: Vals) => {
    const a = rInt(v.f[0] ?? [], '∠BAC', { min: 0, max: 999 }),
      w = rInt(v.f[1] ?? [], '大きいほうの角', { min: 0, max: 999 });
    if (w <= a) throw new UserError('2つめの角は、∠BAC に回した角をたした大きさです。∠BAC より大きくしてください');
    if (w > 180) throw new UserError('2つめの角は、180° までにしてください');
    return lim(a, w - a, 'th', rOpt(v, 0, ['cw', 'ccw']) === 'cw');
  },
  fig: (p) => afig(p, 0),
  text: () => '点Aを中心に、何度回したかを求める',
  ask: (p) => ({ text: askAng(p) }),
  start: () => '回した角を求める',
  solve: solveAng,
  make: (t) =>
    until(() => {
      const a = t.ri(6, 16) * 5,
        r = t.ri(5, 20) * 5;
      return a + r <= 165 ? vals('angb', [a, a + r], [t.pick(['cw', 'ccw'])]) : null;
    }),
};

/* ================ 一直線になるまで回す ================ */

interface RollP {
  a: number;
  b: number;
}
function rollKit(p: RollP): { sh: Sheet; ps: P2[]; im: P2[]; C: P2; c: number; t: number } {
  const c = 180 - p.a - p.b,
    t = p.a + p.b;
  const raw = triAngles(p.b, c, 5);
  /* いちばん長い辺が、いつも同じくらいになる大きさに */
  const L = Math.max(...edges(raw).map(([x, y]) => Math.hypot(x[0] - y[0], x[1] - y[1]))),
    k = 5 / L;
  const C: P2 = [0, 0],
    ps = raw.map((q): P2 => [(q[0] - raw[2][0]) * k, q[1] * k]);
  const im = ps.map((q) => turnBy(C, -t)(q, 1));
  const way = [0.25, 0.5, 0.75].flatMap((u) => ps.map((q) => turnBy(C, -t)(q, u)));
  const sh = new Sheet([...ps, ...im, ...way], { grid: false, margin: 0.8, minH: 5 });
  sh.place([{ id: 'A', p: ps[0], v: 'A', from: centroid(ps) }, { id: 'B', p: ps[1], v: 'B', from: C }, { id: 'C', p: C, v: 'C', from: [0, 3] }, { id: 'D', p: im[0], v: 'D', from: C }, { id: 'E', p: im[1], v: 'E', from: C }], [...edges(ps), ...edges(im)]);
  return { sh, ps, im, C, c, t };
}
function rollFig(p: RollP, st: number): Scene {
  const K = rollKit(p),
    { sh, ps, im, C } = K;
  const A = ps[0],
    B = ps[1];
  const near = (x: number, y: number): number => y + ((((x - y + 540) % 360) + 360) % 360) - 180;
  const ang3 = (id: string, o: P2, u: P2, w: P2, v: string, pen: Pen, r = 15): El[] => {
    const d = dirOf(o, u);
    return wedgeEl(sh, id, o, d, near(dirOf(o, w), d), r, v, pen);
  };
  return sh.scene(
    [
      shape('org', ps, 'a', { fill: 0.12 }),
      shape('img', im, 'e', { fill: 0.12 }),
      seg('ln', [B[0], 0], [im[0][0], 0], { pen: 'k', w: 2 }),
      ...sh.labs(N, { pen: 'a' }),
      ...sh.labs(['D', 'E'], { pen: 'e' }),
      spot('sC', C, 'b', { r: 5.5 }),
      ...ang3('wA', A, B, C, `${p.a}°`, 'a'),
      ...ang3('wB', B, C, A, `${p.b}°`, 'a'),
      ...(st >= 1 ? wedgeEl(sh, 'wC', C, 180, 180 - K.c, 28, `${K.c}°`, 'd') : []),
      ...(st >= 2 ? wedgeEl(sh, 'wT', C, 180 - K.c, 0, 44, st >= 3 ? `${K.t}°` : '', 'c', st === 3) : []),
    ],
    '三角形 ABC を、点 C を中心に回して、B、C、D が一直線にならんだ図',
  );
}
const roll: Sub<RollP> = {
  kind: {
    k: 'roll',
    name: '一直線になるまで回す',
    group: GROUP,
    sub: 'B・C・D が一直線',
    form: '△ABC を点 C を中心に時計回りに回し、\nB・C・D を一直線にする（A は D へ）。\n∠A＝{0} °、∠B＝{1} °',
    f: [FA('∠A'), FA('∠B')],
    ex: [vals('roll', [60, 90]), vals('roll', [70, 50]), vals('roll', [90, 35])],
  },
  read: (v) => {
    const a = rInt(v.f[0] ?? [], '∠A', { min: 0, max: 999 }),
      b = rInt(v.f[1] ?? [], '∠B', { min: 0, max: 999 });
    if (a + b >= 180) throw new UserError('三角形の3つの角の和は 180° です。∠A と ∠B の和を、180° より小さくしてください');
    if (a < 15 || b < 15 || a + b > 165) throw new UserError('三角形が細長すぎて、図が見えにくくなります。3つの角が、どれも 15° 以上になるようにしてください');
    return { a, b };
  },
  fig: (p) => rollFig(p, 0),
  text: (p) => `一直線になるまで回した角（∠A＝${p.a}°、∠B＝${p.b}°）`.replace(/＝/g, 'が'),
  ask: (p) => ({ text: `$∠A=${p.a}°, ∠B=${p.b}°$ の $△ABC$ を、#b{点 $C$} を中心に時計回りに回して、$△DEC$ にした（$A$ は $D$ へ、$B$ は $E$ へ動いた）。3点 $B, C, D$ が**一直線**にならんだとき、何度回した？` }),
  start: () => '回した角を求める',
  solve(p): KitSolution {
    const K = rollKit(p),
      b = steps(),
      { c, t } = K;
    const base = [shape('org', K.ps, 'a', { fill: 0.12 }), ...K.sh.labs(N, { pen: 'a' }), spot('sC', K.C, 'b', { r: 5.5 }), seg('ln', [K.ps[1][0], 0], [K.im[0][0], 0], { pen: 'k', w: 2 })];
    b.start([], { label: '問題の図', desc: '$A$ が動いた先が $D$。だから、回した角は $∠ACD$。これを求めよう。', goal: 'もとの三角形の、∠ACB を求める', fig: rollFig(p, 0) });
    b.group({
      label: '三角形の角を求める',
      goal: '三角形の、のこりの角を求める',
      desc: `三角形の3つの角の和は $180°$ だから、$∠ACB=${c}°$。`,
      quiz: chooseVal('$∠ACB$ は、何度？', `$${c}°$`, [
        [`$${t}°$`, 'それは、$∠A$ と $∠B$ の和だよ'],
        [`$${180 - p.a}°$`, '$∠B$ も、ひこう'],
        [`$${180 - p.b}°$`, '$∠A$ も、ひこう'],
      ]),
    });
    b.step([eq('∠ACB', `180°-#a{${p.a}°}-#a{${p.b}°}`)], { label: '180° からひく', desc: '3つの角の和 $180°$ から、分かっている2つの角をひく。', fig: rollFig(p, 0), why: why('三角形の角の和は、180° だったよね？', '3つの角を切って1か所に集めると、**一直線**にならぶ。だから、合わせて $180°$。', [{ lines: [ctr(`#a{${p.a}°}+#a{${p.b}°}+#d{${c}°}=180°`)], note: 'この三角形でも、3つの角をたすと $180°$' }]) });
    b.step([eq('∠ACB', `#d{${c}°}`)], { label: '計算する', desc: `$180°-${p.a}°-${p.b}°=${c}°$。`, fig: rollFig(p, 1) });
    b.add([ctr('∠BCD=180°')], {
      label: '一直線の角を使う',
      goal: '一直線の角を使って、式をつくる',
      desc: '$B, C, D$ は一直線にならんでいる。だから、$∠BCD$ は $180°$。その中に、$∠ACB$ と $∠ACD$ がある。',
      fig: rollFig(p, 2),
      ...tw(moving(K.sh, base, K.ps, turnBy(K.C, -t), N, ['D', 'E', 'C'], '三角形が、点 C を中心に回る図', { id: 'img' }), 2200),
      quiz: choose('回した角と等しいのは、どの角？', '$∠ACD$', [
        ['$∠ACE$', '$A$ が動いた先は、$D$ だよ'],
        ['$∠BCD$', '$B$ が動いた先は、$E$ だよ'],
        ['$∠ACB$', 'それは、もとの三角形の中の角だよ'],
      ]),
      why: why('回した角は、なぜ ∠ACD なの？', '回した角は、**もとの点 → 中心 → 動いた先の点**でできる角。$A$ は $D$ へ動いた。', [{ play: [0, 0.35, 0.7, 1].map((x) => K.sh.scene([...base, shape('w', K.ps.map((q) => turnBy(K.C, -t)(q, x)), 'e', { fill: 0.1 }), seg('ca', K.C, turnBy(K.C, -t)(K.ps[0], x), { pen: 'c', w: 3 })], '辺 CA が、CD まで回る図')), note: '辺 $CA$ が回って、$CD$ に重なるまでの角' }]),
    });
    b.group({
      label: '回した角を計算する',
      goal: '回した角を求める',
      desc: `$180°$ から $∠ACB$ をひいて、$${t}°$。`,
      quiz: chooseVal('回した角は、何度？', `$${t}°$`, [
        [`$${c}°$`, 'それは、もとの三角形の角だよ'],
        ['$180°$', '$180°$ なのは、$∠BCD$ だよ。$∠ACB$ をのぞこう'],
        [`$${360 - c}°$`, '一直線の角は、$180°$ だよ'],
        [`$${180 + c}°$`, 'たすのではなく、のこりの角を求めよう'],
      ]),
    });
    b.step([eq('∠ACD', `180°-#d{${c}°}`)], { label: '180° からひく', desc: '一直線の $180°$ から、$∠ACB$ をひく。', fig: rollFig(p, 2) });
    b.step([eq('∠ACD', `${t}°`)], { label: '計算する', desc: `$180°-${c}°=${t}°$。`, fig: rollFig(p, 3), why: why('もっと早い求め方は、あるの？', `$∠ACB$ をひいて、また $180°$ からひいた。だから、答えは $∠A+∠B$ と**同じ**になる。`, [{ lines: [ctr(`∠A+∠B=${p.a}°+${p.b}°=${t}°`)], note: 'どちらの求め方でも、同じ答え' }]) });
    return b.done({ answer: `**時計回りに $${t}°$**`, check: `$∠A+∠B=${p.a}°+${p.b}°=${t}°$ とも等しい。$∠ACB$ とたすと、$${c}°+${t}°=180°$ で一直線になる。`, doneGoal: '回した角が求められた！' });
  },
  make: (t) =>
    until(() => {
      const [a, b] = t.chance(0.35) ? t.pick([[60, 90], [30, 90], [45, 90], [90, 30], [90, 60], [60, 60]]) : [t.ri(6, 18) * 5, t.ri(6, 18) * 5];
      return a + b <= 150 && a + b >= 70 ? vals('roll', [a, b]) : null;
    }),
};
export const ANGS = { ang, angb, roll };
