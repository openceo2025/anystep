/* 水そう。とちゅうで変わり方が変わる。
 *   tank  … 2つの管で水を入れる（とちゅうから2つ目も開く）
 *   empty … 水をぬく（とちゅうからぬく速さが変わる）
 *   wall  … しきりのある水そう（深さが、とちゅうで止まる）
 *   dan   … 段のある水そう（とちゅうで広さが変わり、深くなる速さが変わる） */
import { UserError } from '../../core/step.ts';
import { at, boxAt } from '../../figure/chart.ts';
import { curve, seg, txt, type El } from '../../figure/scene.ts';
import { beaker } from '../../figure/story.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { qnum } from '../../math/num.ts';
import { Duo, N, Q, T, dom, le, lin, lt, minSec, mk, pcOf, qadd, qdiv, qeq, qmul, qneg, qsub, readout, tick, valAt, yAt, type Look, type Mod, type Pc, type Rat } from './core.ts';
import { checkFrom, lineThrough, solveX, useAt, useWhen, whyFlat, whySlope, type Ctx } from './moves.ts';
import { LinEq } from '../../kit/algebra.ts';

const L$ = (q: Rat): string => `$${N(q)}$ L`;
const mins = (q: Rat): string => `$${N(q)}$ 分`;
const sec = (q: Rat): string => (minSec(q) ? `（${minSec(q)}）` : '');
const H = 90;

interface TankFig {
  D: Duo;
  look: Ctx['look'];
}
function tankFig(pcs: Pc[], o: { yn: string; yu: string; unit: string; wide: Rat[]; pic: (t: number, y: number, run: boolean) => El[] }): TankFig {
  const X = qnum(pcs[pcs.length - 1].x1);
  const top = Math.max(...pcs.flatMap((p) => [qnum(yAt(p, p.x0)), qnum(yAt(p, p.x1))]));
  const D = new Duo({ H, gh: 118, X, Y: top, xName: '時間"（分）"', yName: `${o.yn}"（${o.yu}）"`, curves: [{ id: 'f', pen: 'a', pcs }], wide: o.wide.map(N) });
  const u = D.g.sx;
  const look = (t: number, l: Partial<Look> = {}): Look => {
    const x = l.xv === undefined ? tick(t, u) : l.xv;
    return {
      t,
      alt: `水そうの絵と、時間と${o.yn}のグラフ`,
      ...l,
      pic: [...o.pic(t, valAt(pcs, t), t > 0), ...readout(x === null ? '？' : `${N(x)}"分"`, l.yv ? `${N(l.yv)}${o.unit}` : null, { nameX: '時間', nameY: o.yn, x: 190, w: 66, y: 26 }), ...(l.pic ?? [])],
    };
  };
  return { D, look };
}
const ctxOf = (b: Builder, F: TankFig, pcs: Pc[], names: string[], yn: string, uy: string): Ctx => ({ b, D: F.D, id: 'f', pcs, names, look: F.look, when: (n) => `${n} 分後`, yn, uy });

/** 水が流れる線。w は太さ */
const flow = (id: string, x: number, y0: number, y1: number, on: boolean, pen: 'a' | 'c' = 'a'): El => seg(id, at(x, y0), at(x, Math.max(y0 + 0.5, y1)), { pen, w: 5, o: on ? 0.55 : 0, enter: 'none' });
/** 蛇口 */
const tap = (id: string, x: number, name: string, on: boolean): El[] => [
  curve(`${id}t`, [at(x - 16, 8), at(x, 8), at(x, 16)], { pen: on ? 'a' : 'g', w: 5, enter: 'none' }),
  txt(`${id}n`, at(x - 25, 9), name, { size: 13, pen: on ? 'a' : 'g', bold: true, enter: 'none' }),
];

/** 1つ目の区間（はじめの量と、傾き）の式をつくる手 */
function first(c: Ctx, o: { rate: Rat; y0: Rat; desc: string; ng: [string, string][]; q: string; label: string; goal: string; why: Why }): void {
  const p = c.pcs[0];
  c.b.add([ctr(`y=#a{${lin(p.a, p.b)}}\u3000(${dom(p)})`)], {
    label: o.label,
    goal: o.goal,
    desc: o.desc,
    quiz: chooseVal(o.q, `$y=${lin(p.a, p.b)}$`, o.ng),
    why: o.why,
    ...c.D.run(0, qnum(p.x1), (t) => c.look(t, { upto: { f: t }, now: ['f'], marks: [mk(Q(0), p.b)] }), 1900),
  });
}

/* ---- tank ---- */

export interface Tank {
  y0: Rat;
  r1: Rat;
  t: Rat;
  r2: Rat;
  v: Rat;
  askX: boolean;
}
export const tankMod: Mod<Tank> = {
  kind: {
    k: 'tank',
    name: '2つの管で入れる',
    group: '水そう',
    sub: 'とちゅうから2つ目も開く',
    form: '{0} L 入った水そうに、A 管で毎分 {1} L 入れる。\n{2} 分後から、B 管（毎分 {3} L）も開く。\n{a}\n時間（分）か水の量（L）：{4}',
    f: [
      { name: 'はじめの水の量', ops: '.', size: 's' },
      { name: 'A 管の1分の量', ops: '.', size: 's' },
      { name: 'B 管を開く時間', ops: '.', size: 's' },
      { name: 'B 管の1分の量', ops: '.', size: 's' },
      { name: '時間か水の量', ops: '.', size: 's' },
    ],
    o: [{ name: '求めるもの', items: [{ v: 'at', t: 'その時間の水の量' }, { v: 'when', t: '水の量がその値になる時' }] }],
    ex: [vals('tank', [0, 3, 6, 5, 10], ['at']), vals('tank', [10, 2, 5, 4, 50], ['when']), vals('tank', [0, 4, 5, 2, 12], ['when'])],
    note: 'はじめが空なら、0 L にする',
  },
  read(v) {
    const [y0, r1, t, r2] = [0, 1, 2, 3].map((i) => rNum(v.f[i], this.kind.f[i].name, { min: 0, max: 5000, ...(i ? { pos: true } : {}) })),
      askX = rOpt(v, 0, ['at', 'when'] as const) === 'when';
    const q = rNum(v.f[4], askX ? '水の量' : '時間', { min: 0, max: 100000 });
    if (askX && lt(q, y0)) throw new UserError(`はじめに ${T(y0)} L 入っています。それ以上の量にしてください`);
    const y1 = qadd(y0, qmul(r1, t));
    const x = !askX ? q : le(q, y1) ? qdiv(qsub(q, y0), r1) : qadd(t, qdiv(qsub(q, y1), qadd(r1, r2)));
    if (qnum(x) > qnum(t) * 25) throw new UserError('時間が長すぎて、グラフに入りません。数を見直してください');
    if (x.n === 0) throw new UserError('はじめのままです。0 より大きい時間（量）にしてください');
    return { y0, r1, t, r2, v: q, askX };
  },
  text: ({ y0, r1, t, r2 }) => `水そう：${T(y0)}Lから毎分${T(r1)}L、${T(t)}分後から毎分${T(r2)}Lの管も`,
  ask: ({ y0, r1, t, r2, v, askX }) => ({ text: `${y0.n ? `${L$(y0)} の水が入った` : '空の'}水そうに、A 管で毎分 ${L$(r1)} ずつ水を入れる。${mins(t)}後からは、毎分 ${L$(r2)} の B 管も開いて、2つの管で入れる。\n${askX ? `水が ${L$(v)} になるのは、入れはじめてから何分後？` : `入れはじめてから ${mins(v)}後の、水の量は？`}` }),
  start: () => 'とちゅうで変わる水の量を、式とグラフにする',
  solve({ y0, r1, t, r2, v, askX }) {
    const y1 = qadd(y0, qmul(r1, t)),
      R = qadd(r1, r2);
    const x = !askX ? v : le(v, y1) ? qdiv(qsub(v, y0), r1) : qadd(t, qdiv(qsub(v, y1), R));
    const e = Math.max(qnum(x) * 1.12, qnum(t) * 1.6),
      end = e < 5 ? Q(Math.ceil(e * 10), 10) : Q(Math.ceil(e));
    const pcs: Pc[] = [
      { a: r1, b: y0, x0: Q(0), x1: t },
      { a: R, b: qsub(y1, qmul(R, t)), x0: t, x1: end, open: true },
    ];
    const top = qnum(yAt(pcs[1], end)) * 1.05,
      tt = qnum(t);
    const F = tankFig(pcs, {
      yn: '水の量',
      yu: 'L',
      unit: "'L'",
      wide: [y1, askX ? v : le(x, t) ? qadd(y0, qmul(r1, x)) : qadd(y1, qmul(R, qsub(x, t)))],
      pic: (s, y, run) => {
        const surf = 28 + 56 * (1 - y / top);
        const b2 = s > tt + 1e-9;
        return [flow('fa', 66, 17, surf + 2, run), flow('fb', 128, 17, surf + 2, run && b2), ...tap('pa', 66, 'A', run), ...tap('pb', 128, 'B', run && b2), ...beaker('tk', { x: 36, y: 26, w: 112, h: 60, level: y / top, dark: 0.32 })];
      },
    });
    const b = steps(),
      c = ctxOf(b, F, pcs, ['A 管だけの間', 'A 管と B 管の間'], '水の量', 'L');
    b.start([], { label: '水の入れ方を見る', goal: '水のふえ方が、いつ変わるかを見る', desc: `はじめは A 管だけ。${mins(t)}後から、2つの管になる`, fig: F.D.at(F.look(0, { upto: { f: -1 }, xv: Q(0), yv: y0 })) });
    first(c, {
      rate: r1,
      y0,
      label: 'A 管だけの間の式',
      goal: `はじめの ${mins(t)}間の、水の量を式にする`,
      desc: `1分に ${L$(r1)} ずつふえる。${y0.n ? `はじめに ${L$(y0)} あるから、切片は $${N(y0)}$` : 'はじめは空だから、原点を通る'}`,
      q: `$${dom(pcs[0])}$ の間の式は、どれ？`,
      ng: [
        [`$y=${lin(R, y0)}$`, 'B 管は、まだ開いていないよ'],
        ...(y0.n ? ([[`$y=${lin(r1, Q(0))}$`, 'はじめに入っていた水を、わすれていないかな']] as [string, string][]) : []),
        [`$y=${lin(r2, y0)}$`, `それは B 管の量。はじめは A 管だけだよ`],
        [`$y=${lin(r1, y1)}$`, `$${N(y1)}$ L になるのは、$${N(t)}$ 分後だよ`],
      ],
      why: whySlope(c, 0, { title: '傾きは、何を表しているの？', rule: '傾きは「1分でふえる水の量」。入れる速さが、線のかたむきになる。', note: (u, d) => `$${u}$ 分で $${d}$ L。1分あたり $${N(r1)}$ L` }),
    });
    lineThrough(c, 1, {
      label: '2つの管の間の式',
      goal: `$${N(t)}$ 分後からの、水の量を式にする`,
      aDesc: `1分に $${N(r1)}+${N(r2)}=${N(R)}$ L ずつふえる。だから傾きは $${N(R)}$`,
      pDesc: `$${N(t)}$ 分後の水の量は $${y0.n ? `${N(y0)}+` : ''}${N(r1)}×${N(t)}=${N(y1)}$ L。点 $(${N(t)}, ${N(y1)})$ を通る`,
      q: '2つの管で入れている間の式は、どれ？',
      ng: [[`$y=${lin(r2, qsub(y1, qmul(r2, t)))}$`, 'A 管も、開いたままだよ。1分に入る量をたそう']],
      why: why('なぜ、ここで折れ曲がるの？', '1分に入る水の量が変わるから。折れ目は「変わり方が変わる時」。', [{ play: [0.6, 1, 1.3].map((k) => F.D.at(F.look(Math.min(tt * k, qnum(end)), { now: ['f'], marks: [mk(t, y1, { id: 'fd', yt: null })] }))), ms: 1100, note: `$${N(t)}$ 分までは1分に $${N(r1)}$ L。そのあとは1分に $${N(R)}$ L。だから、急になる` }]),
    });
    if (askX) {
      useWhen(c, v, { goal: `$y=${N(v)}$ となる $x$ を求める` });
      return b.done({ answer: `**$${N(x)}$ 分後**${sec(x)}`, check: checkFrom(c, x), doneGoal: 'とちゅうで変わる式が使えた！' });
    }
    const y = useAt(c, x, { goal: `$x=${N(x)}$ を入れて、水の量を求める` });
    return b.done({ answer: `**$${N(y)}$ L**`, check: checkFrom(c, x), doneGoal: 'とちゅうで変わる式が使えた！' });
  },
};

/* ---- empty ---- */

export interface Empty {
  y0: Rat;
  r1: Rat;
  t: Rat;
  r2: Rat;
}
export const emptyMod: Mod<Empty> = {
  kind: {
    k: 'empty',
    name: '水をぬく',
    group: '水そう',
    sub: 'ぬく速さが、とちゅうで変わる',
    form: '{0} L の水を、毎分 {1} L ずつぬく。\n{2} 分後からは、毎分 {3} L ずつぬく。\n空になるのは何分後？',
    f: [
      { name: 'はじめの水の量', ops: '.', size: 's' },
      { name: 'はじめの、1分にぬく量', ops: '.', size: 's' },
      { name: 'ぬく速さが変わる時間', ops: '.', size: 's' },
      { name: 'あとの、1分にぬく量', ops: '.', size: 's' },
    ],
    ex: [vals('empty', [60, 3, 8, 6]), vals('empty', [90, 10, 5, 4]), vals('empty', [48, 2, 9, 5])],
  },
  read(v) {
    const [y0, r1, t, r2] = v.f.map((f, i) => rNum(f, this.kind.f[i].name, { pos: true, max: 5000 }));
    const y1 = qsub(y0, qmul(r1, t));
    if (y1.n <= 0) throw new UserError(`${T(qdiv(y0, r1))} 分で空になるので、ぬく速さを変える前に終わってしまいます。変える時間を短くしてください`);
    if (qeq(r1, r2)) throw new UserError('はじめとあとで、ぬく速さが同じです。ちがう数にしてください');
    if (qnum(qdiv(y1, r2)) > qnum(t) * 25) throw new UserError('空になるまでが長すぎて、グラフに入りません。ぬく量を大きくしてください');
    return { y0, r1, t, r2 };
  },
  text: ({ y0, r1, t, r2 }) => `水をぬく：${T(y0)}Lから毎分${T(r1)}L、${T(t)}分後から毎分${T(r2)}L`,
  ask: ({ y0, r1, t, r2 }) => ({ text: `${L$(y0)} の水が入った水そうから、毎分 ${L$(r1)} ずつ水をぬく。${mins(t)}後からは、毎分 ${L$(r2)} ずつぬく。\n水そうが空になるのは、ぬきはじめてから何分後？` }),
  start: () => '残りの水の量を、式とグラフにする',
  solve({ y0, r1, t, r2 }) {
    const y1 = qsub(y0, qmul(r1, t)),
      x = qadd(t, qdiv(y1, r2)),
      tt = qnum(t);
    const pcs: Pc[] = [pcOf(Q(0), y0, t, y1), pcOf(t, y1, x, Q(0))];
    const F = tankFig(pcs, {
      yn: '残りの量',
      yu: 'L',
      unit: "'L'",
      wide: [y0, y1],
      pic: (s, y, run) => {
        const fast = s >= tt - 1e-9 && s > 0,
          r = fast ? r2 : r1;
        return [
          ...beaker('tk', { x: 26, y: 10, w: 104, h: 62, level: (y / qnum(y0)) * 0.92, dark: 0.32 }),
          seg('dr', at(130, 66), at(146, 66), { pen: 'g', w: 5, enter: 'none' }),
          seg('df', at(146, 67), at(146, 86), { pen: 'a', w: lt(r1, r2) === fast ? 6 : 3.5, o: run && y > 0.001 ? 0.6 : 0, enter: 'none' }),
          txt('dt', at(153, 78), `"毎分 ${T(r)} L"`, { size: 12, pen: 'a', bold: true, anchor: 'l', enter: 'none' }),
        ];
      },
    });
    const b = steps(),
      c = ctxOf(b, F, pcs, ['はじめのぬき方の間', 'ぬき方が変わったあと'], '残りの量', 'L');
    b.start([], { label: '水のぬき方を見る', goal: '水のへり方が、いつ変わるかを見る', desc: `はじめは ${L$(y0)}。${mins(t)}後に、ぬく速さが変わる`, fig: F.D.at(F.look(0, { upto: { f: -1 }, xv: Q(0), yv: y0 })) });
    first(c, {
      rate: r1,
      y0,
      label: 'はじめのぬき方の式',
      goal: `はじめの ${mins(t)}間の、残りの量を式にする`,
      desc: `$${N(y0)}$ L から、1分に ${L$(r1)} ずつへる。傾きは $${N(qneg(r1))}$`,
      q: `$${dom(pcs[0])}$ の間の式は、どれ？`,
      ng: [
        [`$y=${lin(r1, y0)}$`, '水はへっていくから、傾きは負の数だよ'],
        [`$y=${lin(r1, Q(0))}$`, 'それは「ぬいた量」。$y$ は「残りの量」だよ'],
        [`$y=${lin(qneg(r2), y0)}$`, `その速さでぬくのは、$${N(t)}$ 分後からだよ`],
      ],
      why: whySlope(c, 0, { title: 'へっていくとき、傾きはどうなるの？', rule: '$x$ が $1$ 増えると $y$ がへるので、傾きは負の数になる。', note: (u, d) => `$${u}$ 分で $${d}$ L。1分あたり $${N(qneg(r1))}$ L` }),
    });
    lineThrough(c, 1, {
      label: 'ぬき方が変わったあと',
      goal: `$${N(t)}$ 分後からの、残りの量を式にする`,
      aDesc: `1分に ${L$(r2)} ずつへるから、傾きは $${N(qneg(r2))}$`,
      pDesc: `$${N(t)}$ 分後の残りは $${N(y0)}-${N(r1)}×${N(t)}=${N(y1)}$ L。点 $(${N(t)}, ${N(y1)})$ を通る`,
      q: 'ぬき方が変わったあとの式は、どれ？',
      why: why('なぜ、ここで折れ曲がるの？', '1分にぬく量が変わるから。折れ目は「変わり方が変わる時」。', [{ play: [0.6, 1, 1 + Math.min(0.5, (qnum(x) - tt) / tt)].map((k) => F.D.at(F.look(tt * k, { now: ['f'], marks: [mk(t, y1, { id: 'fd', yt: null })] }))), ms: 1100, note: `$${N(t)}$ 分までは1分に $${N(r1)}$ L、そのあとは1分に $${N(r2)}$ L` }]),
      noDom: true,
      run: [tt, qnum(x)],
    });
    const p = pcs[1],
      E = new LinEq(lin(p.a, p.b), '0');
    b.add(E.line(), {
      label: '空になる時を式にする',
      goal: '空になるのは、残りの量 $y$ が $0$ の時',
      desc: `$y=${lin(p.a, p.b)}$ の $y$ に $0$ を入れる`,
      quiz: choose('水そうが空になるのは、グラフのどこ？', '線が $x$ 軸とぶつかる点', [
        ['線が $y$ 軸とぶつかる点', 'そこは、ぬきはじめる前（$x=0$）だよ'],
        ['線が折れ曲がる点', 'そこは、ぬく速さが変わった時だよ'],
        ['線のまん中', '残りの量 $y$ が $0$ になる所をさがそう'],
      ]),
      why: why('空になる時は、なぜ y＝0 なの？', '$y$ は「残りの量」。残りが $0$ L になった時が、空になった時。', [{ fig: F.D.at(F.look(qnum(x), { xv: null, yv: Q(0), marks: [mk(x, Q(0), { xt: '"？"', yt: null, hot: true })] })), note: 'グラフが $x$ 軸に着いた所の、$x$ の値を読めばよい' }], '1つ目の式に $0$ を入れないように。そのころには、もう速さが変わっている。'),
      fig: F.D.at(F.look(qnum(x), { xv: null, yv: Q(0), hot: ['f1'], marks: [mk(x, Q(0), { xt: '"？"', yt: null, hot: true })] })),
      fresh: true,
    });
    solveX(b, E, { label: '空になる時間を求める', goal: '方程式を解いて、$x$ を求める', done: F.D.at(F.look(qnum(x), { xv: x, yv: Q(0), marks: [mk(x, Q(0), { yt: null, hot: true })] })) });
    return b.done({ answer: `**$${N(x)}$ 分後**${sec(x)}`, check: `はじめの $${N(t)}$ 分で $${N(qmul(r1, t))}$ L、あとの $${N(qsub(x, t))}$ 分で $${N(r2)}×${N(qsub(x, t))}=${N(y1)}$ L ぬける。合わせて $${N(y0)}$ L！`, doneGoal: 'とちゅうで変わる式が使えた！' });
  },
};

/* ---- wall ---- */

export interface Wall {
  s1: Rat;
  s2: Rat;
  h: Rat;
  r: Rat;
  v: Rat;
  askX: boolean;
}
const cm3 = "'cm'^3";
export const wallMod: Mod<Wall> = {
  kind: {
    k: 'wall',
    name: 'しきりのある水そう',
    group: '水そう',
    sub: '深さが、とちゅうで止まる',
    form: '底面積（cm²）：左 {0}、右 {1}\nしきりの高さは {2} cm。\n左へ入れる水（毎分 cm³）：{3}\n{a}\n時間（分）か深さ（cm）：{4}',
    f: [
      { name: '左の底面積', ops: '', size: 's' },
      { name: '右の底面積', ops: '', size: 's' },
      { name: 'しきりの高さ', ops: '.', size: 's' },
      { name: '1分に入れる水', ops: '', size: 'm' },
      { name: '時間か深さ', ops: '.', size: 's' },
    ],
    o: [{ name: '求めるもの', items: [{ v: 'at', t: 'その時間の、左の深さ' }, { v: 'when', t: '左の深さがその値になる時' }] }],
    ex: [vals('wall', [200, 300, 12, 600, 14], ['at']), vals('wall', [300, 200, 10, 500, 15], ['when']), vals('wall', [200, 200, 15, 500, 9], ['at'])],
    note: '水そうは、じゅうぶんに深いものとする',
  },
  read(v) {
    const [s1, s2, h, r] = [0, 1, 2, 3].map((i) => rNum(v.f[i], this.kind.f[i].name, { pos: true, max: 1000000 })),
      askX = rOpt(v, 0, ['at', 'when'] as const) === 'when';
    const q = rNum(v.f[4], askX ? '深さ' : '時間', { pos: true, max: 100000 });
    if (qnum(s1) > qnum(s2) * 12 || qnum(s2) > qnum(s1) * 12) throw new UserError('左と右の底面積が、ちがいすぎます。グラフで見分けられる数にしてください');
    const t2 = qdiv(qmul(qadd(s1, s2), h), r),
      x = askX ? qdiv(qmul(qadd(s1, s2), q), r) : q;
    if (qnum(x) > qnum(t2) * 8) throw new UserError('時間（深さ）が大きすぎて、グラフに入りません。小さい数にしてください');
    if (qnum(t2) > 5000) throw new UserError('水がたまるまでが長すぎます。1分に入れる水を多くしてください');
    if (qnum(t2) < 0.1) throw new UserError('すぐにいっぱいになって、グラフで見分けられません。1分に入れる水を少なくしてください');
    return { s1, s2, h, r, v: q, askX };
  },
  text: ({ s1, s2, h, r }) => `しきり${T(h)}cmの水そう（左${T(s1)}・右${T(s2)}cm²、毎分${T(r)}cm³）`,
  ask: ({ s1, s2, h, r, v, askX }) => ({ text: `高さ $${N(h)}$ cm のしきりで、左右に分けられた水そうがある。底面積は、左が $${N(s1)}'cm'^2$、右が $${N(s2)}'cm'^2$。左がわに、毎分 $${N(r)}${cm3}$ ずつ水を入れる。\n${askX ? `左の水の深さが $${N(v)}$ cm になるのは、何分後？` : `${mins(v)}後の、左の水の深さは何 cm？`}` }),
  start: () => '左の水の深さの変わり方を、式とグラフにする',
  solve({ s1, s2, h, r, v, askX }) {
    const all = qadd(s1, s2),
      t1 = qdiv(qmul(s1, h), r),
      t2 = qdiv(qmul(all, h), r);
    const x = !askX ? v : lt(v, h) ? qdiv(qmul(s1, v), r) : qeq(v, h) ? t1 : qdiv(qmul(all, v), r);
    const e = Math.max(qnum(x) * 1.1, qnum(t2) * 1.3),
      end = e < 5 ? Q(Math.ceil(e * 10), 10) : Q(Math.ceil(e));
    const pcs: Pc[] = [
      { a: qdiv(r, s1), b: Q(0), x0: Q(0), x1: t1 },
      { a: Q(0), b: h, x0: t1, x1: t2 },
      { a: qdiv(r, all), b: Q(0), x0: t2, x1: end, open: true },
    ];
    const top = qnum(yAt(pcs[2], end));
    const T1 = qnum(t1),
      T2 = qnum(t2);
    const W = 134,
      X0 = 18,
      w1 = Math.max(26, Math.min(W - 26, (W * qnum(s1)) / qnum(all))),
      bot = 80,
      kh = 56 / Math.max(top, qnum(h) * 1.25);
    const F = tankFig(pcs, {
      yn: '左の深さ',
      yu: 'cm',
      unit: "'cm'",
      wide: [h, askX ? v : le(x, t1) ? qmul(pcs[0].a, x) : le(x, t2) ? h : qmul(pcs[2].a, x)],
      pic: (s, y, run) => {
        const right = s <= T1 ? 0 : s >= T2 ? y : (qnum(h) * (s - T1)) / (T2 - T1);
        const hl = y * kh,
          hr = right * kh,
          wt = bot - qnum(h) * kh;
        return [
          flow('fa', X0 + 8, 8, bot - hl, run),
          curve('pt', [at(X0 - 8, 4), at(X0 + 8, 4), at(X0 + 8, 9)], { pen: run ? 'a' : 'g', w: 5, enter: 'none' }),
          boxAt('wl', X0, bot - hl, w1, Math.max(0.01, hl), { pen: 'a', fill: 0.34, line: false, enter: 'none' }),
          boxAt('wr', X0 + w1, bot - hr, W - w1, Math.max(0.01, hr), { pen: 'a', fill: 0.34, line: false, enter: 'none' }),
          seg('ov', at(X0 + w1 + 5, wt), at(X0 + w1 + 5, bot - hr), { pen: 'a', w: 4, o: s > T1 + 1e-9 && s < T2 - 1e-9 ? 0.55 : 0, enter: 'none' }),
          curve('gl', [at(X0, 16), at(X0, bot), at(X0 + W, bot), at(X0 + W, 16)], { pen: 'g', w: 2.4, enter: 'none' }),
          seg('sk', at(X0 + w1, bot), at(X0 + w1, wt), { pen: 'k', w: 4, enter: 'none' }),
          txt('sl', at(X0 + w1 / 2 + 3, bot - 9), '左', { size: 12.5, pen: 'k', enter: 'none' }),
          txt('sr', at(X0 + w1 + (W - w1) / 2 + 2, bot - 9), '右', { size: 12.5, pen: 'g', enter: 'none' }),
          txt('sh', at(X0 + w1, wt - 9), `${N(h)}'cm'`, { size: 12, enter: 'none', box: true }),
        ];
      },
    });
    const b = steps(),
      c = ctxOf(b, F, pcs, ['左だけにたまる間', '右にたまる間', '全体が深くなる間'], '左の深さ', 'cm');
    b.start([], { label: '水のたまり方を見る', goal: '左の深さが、どう変わるかを予想する', desc: '左がしきりの高さになると、水は右へこぼれる', fig: F.D.at(F.look(0, { upto: { f: -1 }, xv: Q(0), yv: Q(0) })) });
    b.add([say('左がたまる → **右がたまる** → 全体が深くなる')], {
      label: '3つの場面に分ける',
      goal: '変わり方が変わる所で、場面を分ける',
      desc: '右にたまっている間は、左の深さが変わらない',
      quiz: choose('左がしきりの高さまでたまったあと、左の深さはどうなる？', 'しばらく変わらない', [
        ['そのまま同じ速さで深くなる', 'あふれた水は、右がわへ流れるよ'],
        ['だんだん浅くなる', '左の水は、しきりの高さのまま。へることはないよ'],
        ['ずっと、しきりの高さのまま', '右もしきりの高さまでたまると、そのあとはどうなるかな'],
      ]),
      why: whyFlat(c, 1, '水は、しきりをこえて右へ流れている。左は、しきりの高さのまま'),
      ...F.D.run(0, qnum(end), (s) => F.look(s, { upto: { f: -1 } }), 3400),
    });
    b.group({
      label: '折れ目の時間を求める',
      goal: '場面が変わるのが、何分後かを計算する',
      desc: `$${N(t1)}$ 分後に左が、$${N(t2)}$ 分後に右がしきりの高さになる`,
      quiz: chooseVal('左がしきりの高さになるのは、何分後？', `$${N(t1)}$ 分後`, [
        [`$${N(t2)}$ 分後`, 'それは、右もたまった時だよ。左だけの体積で考えよう'],
        [`$${N(qdiv(qmul(s2, h), r))}$ 分後`, 'それは、右にたまるのにかかる時間だよ'],
        [`$${N(qdiv(r, s1))}$ 分後`, 'しきりの高さまでの、水の体積を考えよう'],
      ]),
    });
    b.step([ctr(`${N(s1)}×${N(h)}÷${N(r)}=#b{${N(t1)}}`)], { label: '左がいっぱいになる時', desc: `左の体積 $${N(s1)}×${N(h)}=${N(qmul(s1, h))}${cm3}$ を、1分に入る $${N(r)}${cm3}$ でわる`, fig: F.D.at(F.look(T1, { upto: { f: -1 }, xv: t1, yv: h, marks: [mk(t1, h)] })), fresh: true, why: why('時間は、どうやって出すの？', '時間 ＝ 水の体積 ÷ 1分に入る量。体積は、底面積 × 高さ。', [{ lines: [eq('"体積"', `${N(s1)}×${N(h)}=${N(qmul(s1, h))}`), eq('"時間"', `${N(qmul(s1, h))}÷${N(r)}=${N(t1)}`)], note: `$${N(r)}${cm3}$ ずつ入れて、$${N(qmul(s1, h))}${cm3}$ になるまでの時間` }]) });
    b.step([ctr(`(${N(s1)}+${N(s2)})×${N(h)}÷${N(r)}=#b{${N(t2)}}`)], { label: '右もいっぱいになる時', desc: `左と右を合わせた体積が、しきりの高さまでたまる時間`, fig: F.D.at(F.look(T2, { upto: { f: -1 }, xv: t2, yv: h, marks: [mk(t1, h), mk(t2, h, { id: 'm9' })] })), fresh: true });
    const p0 = pcs[0],
      p2 = pcs[2];
    b.add([ctr(`y=#a{${lin(p0.a, Q(0))}}\u3000(${dom(p0)})`), ctr(`y=${N(h)}\u3000(${dom(pcs[1])})`)], {
      label: 'はじめの2つの式',
      goal: '左だけの間と、右にたまる間を式にする',
      desc: `左だけなら、1分に $${N(r)}÷${N(s1)}=${N(p0.a)}$ cm ずつ深くなる。そのあとは $${N(h)}$ cm のまま`,
      quiz: chooseVal(`左だけにたまる間（$${dom(p0)}$）の式は、どれ？`, `$y=${lin(p0.a, Q(0))}$`, [
        [`$y=${lin(p2.a, Q(0))}$`, 'それは、左と右の両方に広がったときの速さだよ'],
        [`$y=${lin(qdiv(r, s2), Q(0))}$`, '左の底面積でわろう'],
        [`$y=${lin(p0.a, h)}$`, 'はじめは、水が入っていないよ'],
        [`$y=${lin(r, Q(0))}$`, `$${N(r)}$ は体積。深さは、底面積でわると出るよ`],
      ]),
      why: whySlope(c, 0, { title: '傾きは、何を表しているの？', rule: '傾きは「1分で深くなる長さ」。入れる水の量 ÷ 底面積 で決まる。', note: (u, d) => `$${u}$ 分で $${d}$ cm。1分あたり $${N(p0.a)}$ cm`, warn: '底面積が広いほど、深くなるのはゆっくり。' }),
      ...F.D.run(0, T2, (s) => F.look(s, { upto: { f: s }, now: ['f'], marks: s >= T2 - 1e-9 ? [mk(t1, h), mk(t2, h, { id: 'm9' })] : [] }), 2600),
      fresh: true,
    });
    lineThrough(c, 2, {
      label: '全体が深くなる間の式',
      goal: '左と右の、全体にたまる間の式をつくる',
      aDesc: `底面積は $${N(s1)}+${N(s2)}=${N(all)}$。1分に $${N(r)}÷${N(all)}=${N(p2.a)}$ cm ずつ深くなる`,
      pDesc: `$${N(t2)}$ 分後に、深さは $${N(h)}$ cm。点 $(${N(t2)}, ${N(h)})$ を通る`,
      q: '全体が深くなる間の式は、どれ？',
      ng: [[`$y=${lin(p0.a, qsub(h, qmul(p0.a, t2)))}$`, '水は、左と右の両方に広がっているよ。底面積が変わっている']],
      why: why('なぜ、はじめよりゆるやかになるの？', '同じ量の水が、広い底に広がるから。深くなるのが、ゆっくりになる。', [{ play: [T1 * 0.7, (T1 + T2) / 2, (T2 + qnum(end)) / 2].map((s) => F.D.at(F.look(s, { now: ['f'] }))), ms: 1200, note: `左だけなら1分に $${N(p0.a)}$ cm、全体なら1分に $${N(p2.a)}$ cm` }]),
    });
    const chk = `水の体積でたしかめる。`;
    if (askX) {
      const u = useWhen(c, v, { goal: `$y=${N(v)}$ となる $x$ を求める` });
      if (u.flat) return b.done({ answer: `**$${N(t1)}$ 分後から $${N(t2)}$ 分後まで**の間、ずっと $${N(h)}$ cm`, check: `$${N(h)}$ cm は、しきりの高さ。右にたまっている間は、左の深さが変わらない。`, doneGoal: 'とちゅうで変わる式が使えた！' });
      const S = lt(v, h) ? s1 : all;
      return b.done({ answer: `**$${N(x)}$ 分後**${sec(x)}`, check: `${chk}$${N(S)}×${N(v)}=${N(qmul(S, v))}${cm3}$ で、$${N(r)}×${N(x)}=${N(qmul(r, x))}${cm3}$ と同じ！`, doneGoal: 'とちゅうで変わる式が使えた！' });
    }
    const y = useAt(c, x, { goal: `$x=${N(x)}$ を入れて、深さを求める` });
    const S = le(x, t1) ? s1 : all;
    return b.done({ answer: `**$${N(y)}$ cm**`, check: lt(t1, x) && lt(x, t2) ? `入れた水は $${N(r)}×${N(x)}=${N(qmul(r, x))}${cm3}$。左の $${N(qmul(s1, h))}${cm3}$ をこえた分は、右にたまっている。` : `${chk}入れた水は $${N(r)}×${N(x)}=${N(qmul(r, x))}${cm3}$。$${N(S)}×${N(y)}=${N(qmul(S, y))}${cm3}$ と同じ！`, doneGoal: 'とちゅうで変わる式が使えた！' });
  },
};

/* ---- dan ---- */

export interface Dan {
  /** 下の段と、上の段の底面積 */
  s1: Rat;
  s2: Rat;
  /** 段の高さ */
  h: Rat;
  r: Rat;
  v: Rat;
  askX: boolean;
}
const cm2v = (q: Rat): string => `$${N(q)}'cm'^2$`;
export const danMod: Mod<Dan> = {
  kind: {
    k: 'dan',
    name: '段のある水そう',
    group: '水そう',
    sub: 'とちゅうで、広さが変わる',
    form: '下の段：底面積 {0}、高さ {1} cm\n上の段：底面積 {2}\n1分に入れる水：{3}\n{a}\n時間（分）か深さ（cm）：{4}',
    f: [
      { name: '下の段の底面積', ops: '', size: 's' },
      { name: '下の段の高さ', ops: '.', size: 's' },
      { name: '上の段の底面積', ops: '', size: 's' },
      { name: '1分に入れる水', ops: '', size: 'm' },
      { name: '時間か深さ', ops: '.', size: 's' },
    ],
    o: [{ name: '求めるもの', items: [{ v: 'at', t: 'その時間の深さ' }, { v: 'when', t: '深さがその値になる時' }] }],
    ex: [vals('dan', [200, 12, 600, 600, 10], ['at']), vals('dan', [300, 10, 500, 500, 15], ['when']), vals('dan', [600, 5, 200, 500, 10], ['at'])],
    note: '底面積は cm²、入れる水は cm³。上の段の底面積は、水が広がる所ぜんぶの広さ',
  },
  read(v) {
    const [s1, h, s2, r] = [0, 1, 2, 3].map((i) => rNum(v.f[i], this.kind.f[i].name, { pos: true, max: 1000000 })),
      askX = rOpt(v, 0, ['at', 'when'] as const) === 'when';
    const q = rNum(v.f[4], askX ? '深さ' : '時間', { pos: true, max: 100000 });
    if (qeq(s1, s2)) throw new UserError('上と下の底面積が同じなので、段になりません。ちがう数にしてください');
    if (qnum(s1) > qnum(s2) * 12 || qnum(s2) > qnum(s1) * 12) throw new UserError('上と下の底面積が、ちがいすぎます。グラフで見分けられる数にしてください');
    const t1 = qdiv(qmul(s1, h), r),
      x = !askX ? q : le(q, h) ? qdiv(qmul(s1, q), r) : qadd(t1, qdiv(qmul(s2, qsub(q, h)), r));
    if (qnum(t1) > 5000) throw new UserError('水がたまるまでが長すぎます。1分に入れる水を多くしてください');
    if (qnum(t1) < 0.1) throw new UserError('下の段が、すぐにいっぱいになります。1分に入れる水を少なくしてください');
    if (qnum(x) > qnum(t1) * 12) throw new UserError('時間（深さ）が大きすぎて、グラフに入りません。小さい数にしてください');
    return { s1, s2, h, r, v: q, askX };
  },
  text: ({ s1, s2, h, r }) => `段のある水そう（下${T(s1)}cm²で高さ${T(h)}cm、上${T(s2)}cm²、毎分${T(r)}cm³）`,
  ask: ({ s1, s2, h, r, v, askX }) => ({ text: `とちゅうに段のある水そうがある。底からの高さが $${N(h)}$ cm までは底面積が ${cm2v(s1)}、それより上は ${cm2v(s2)}。空の水そうに、毎分 $${N(r)}${cm3}$ ずつ水を入れる。\n${askX ? `水の深さが $${N(v)}$ cm になるのは、何分後？` : `${mins(v)}後の、水の深さは何 cm？`}` }),
  start: () => '水の深さの変わり方を、式とグラフにする',
  solve({ s1, s2, h, r, v, askX }) {
    const t1 = qdiv(qmul(s1, h), r),
      a1 = qdiv(r, s1),
      a2 = qdiv(r, s2),
      x = !askX ? v : le(v, h) ? qdiv(qmul(s1, v), r) : qadd(t1, qdiv(qmul(s2, qsub(v, h)), r));
    const wide = lt(s1, s2);
    const e = Math.max(qnum(x) * 1.12, qnum(t1) * 1.9),
      end = e < 5 ? Q(Math.ceil(e * 10), 10) : Q(Math.ceil(e));
    const pcs: Pc[] = [
      { a: a1, b: Q(0), x0: Q(0), x1: t1 },
      { a: a2, b: qsub(h, qmul(a2, t1)), x0: t1, x1: end, open: true },
    ];
    const top = qnum(yAt(pcs[1], end)),
      T1 = qnum(t1),
      E = qnum(end);
    const y = askX ? v : yAt(pcs[le(x, t1) ? 0 : 1], x);
    /* 図のはばは、底面積の比に合わせる（細すぎる段は、見えるはばにする） */
    const X0 = 18,
      W = 134,
      big = Math.max(qnum(s1), qnum(s2)),
      w1 = Math.max(44, (W * qnum(s1)) / big),
      w2 = Math.max(44, (W * qnum(s2)) / big),
      bot = 80,
      kh = 56 / Math.max(top, qnum(h) * 1.4),
      hy = bot - qnum(h) * kh;
    const F = tankFig(pcs, {
      yn: '深さ',
      yu: 'cm',
      unit: "'cm'",
      wide: [h, y],
      pic: (s, d, run) => {
        const lo = Math.min(d, qnum(h)) * kh,
          up = Math.max(0, d - qnum(h)) * kh;
        return [
          flow('fa', X0 + 8, 8, bot - lo - up, run),
          curve('pt', [at(X0 - 8, 4), at(X0 + 8, 4), at(X0 + 8, 9)], { pen: run ? 'a' : 'g', w: 5, enter: 'none' }),
          boxAt('wl', X0, bot - lo, w1, Math.max(0.01, lo), { pen: 'a', fill: 0.34, line: false, enter: 'none' }),
          boxAt('wu', X0, hy - up, w2, Math.max(0.01, up), { pen: 'a', fill: 0.34, line: false, enter: 'none' }),
          curve('gl', [at(X0, 14), at(X0, bot), at(X0 + w1, bot), at(X0 + w1, hy), at(X0 + w2, hy), at(X0 + w2, 14)], { pen: 'g', w: 2.6, enter: 'none' }),
          seg('sk', at(X0, hy), at(X0 + Math.min(w1, w2), hy), { pen: s >= T1 - 1e-9 ? 'k' : 'g', w: 1.4, dash: true, enter: 'none' }),
          /* 段が低いときも、名前が線にかからないように、段のまん中に小さめに置く */
          txt('sl', at(X0 + w1 / 2 + 4, (bot + hy) / 2), '下', { size: 11.5, o: bot - hy < 13 ? 0 : 1, pen: s <= T1 + 1e-9 ? 'k' : 'g', enter: 'none' }),
          txt('su', at(X0 + w2 / 2 + 4, hy - 10), '上', { size: 12.5, pen: s > T1 + 1e-9 ? 'k' : 'g', enter: 'none' }),
          txt('sh', at(X0 + w1 + 20, (bot + hy) / 2), `${N(h)}'cm'`, { size: 12, enter: 'none' }),
        ];
      },
    });
    const b = steps(),
      c = ctxOf(b, F, pcs, ['下の段にたまる間', '上の段にたまる間'], '深さ', 'cm');
    b.start([], { label: '水のたまり方を見る', goal: '水の深さが、どう変わるかを予想する', desc: `$${N(h)}$ cm の高さで、水の広がる所が${wide ? '広く' : 'せまく'}なる`, fig: F.D.at(F.look(0, { upto: { f: -1 }, xv: Q(0), yv: Q(0) })) });
    b.add([say('下の段がたまる → **上の段がたまる**')], {
      label: '2つの場面に分ける',
      goal: '広さが変わる所で、場面を分ける',
      desc: `上の段は${wide ? '広い' : 'せまい'}から、深くなるのが${wide ? 'おそい' : '速い'}`,
      quiz: choose('上の段に入ると、深くなる速さはどうなる？', wide ? 'おそくなる' : '速くなる', [
        [wide ? '速くなる' : 'おそくなる', `同じ量の水が、${wide ? '広い' : 'せまい'}所に入るよ`],
        ['変わらない', '入れる水の量は同じでも、広さがちがうよ'],
        ['深くならなくなる', '水は入りつづけているよ'],
      ]),
      why: why('なぜ、深くなる速さが変わるの？', `1分に入る水の量は同じ。${wide ? '広い所では、うすく広がる' : 'せまい所では、その分だけ高くたまる'}から。`, [{ play: [T1 * 0.5, T1, (T1 + E) / 2, E * 0.95].map((s) => F.D.at(F.look(s, { upto: { f: -1 } }))), ms: 1100, note: `深さは「水の体積 ÷ 底面積」。底面積が${wide ? '大きい' : '小さい'}ほど、1分でふえる深さは${wide ? '小さい' : '大きい'}` }]),
      ...F.D.run(0, E, (s) => F.look(s, { upto: { f: -1 } }), 3000),
    });
    b.add([ctr(`${N(s1)}×${N(h)}÷${N(r)}=#b{${N(t1)}}`)], {
      label: '折れ目の時間を求める',
      goal: '下の段がいっぱいになる時を計算する',
      desc: `下の段の体積 $${N(s1)}×${N(h)}=${N(qmul(s1, h))}${cm3}$ を、1分に入る $${N(r)}${cm3}$ でわる`,
      quiz: chooseVal('下の段がいっぱいになるのは、何分後？', `$${N(t1)}$ 分後`, [
        [`$${N(qdiv(qmul(s2, h), r))}$ 分後`, 'それは、上の段の底面積で計算しているよ'],
        [`$${N(qdiv(r, s1))}$ 分後`, 'それは、1分で深くなる長さ。段の高さまでの体積を考えよう'],
        [`$${N(qdiv(s1, r))}$ 分後`, '底面積だけでなく、高さもかけて体積にしよう'],
      ]),
      why: why('時間は、どうやって出すの？', '時間 ＝ 水の体積 ÷ 1分に入る量。体積は、底面積 × 高さ。', [{ lines: [eq('"体積"', `${N(s1)}×${N(h)}=${N(qmul(s1, h))}`), eq('"時間"', `${N(qmul(s1, h))}÷${N(r)}=${N(t1)}`)], note: `$${N(r)}${cm3}$ ずつ入れて、$${N(t1)}$ 分でちょうど $${N(qmul(s1, h))}${cm3}$` }]),
      fig: F.D.at(F.look(T1, { upto: { f: -1 }, xv: t1, yv: h, marks: [mk(t1, h)] })),
      fresh: true,
    });
    first(c, {
      rate: a1,
      y0: Q(0),
      label: '下の段の式',
      goal: '下の段にたまる間の、時間と深さの式をつくる',
      desc: `1分に $${N(r)}÷${N(s1)}=${N(a1)}$ cm ずつ深くなる`,
      q: `下の段にたまる間（$${dom(pcs[0])}$）の式は、どれ？`,
      ng: [
        [`$y=${lin(a2, Q(0))}$`, 'それは、上の段の底面積でわっているよ'],
        [`$y=${lin(r, Q(0))}$`, `$${N(r)}$ は体積。深さは、底面積でわると出るよ`],
        [`$y=${lin(a1, h)}$`, 'はじめは、水が入っていないよ'],
      ],
      why: whySlope(c, 0, { title: '傾きは、何を表しているの？', rule: '傾きは「1分で深くなる長さ」。入れる水の量 ÷ 底面積 で決まる。', note: (u, d) => `$${u}$ 分で $${d}$ cm。1分あたり $${N(a1)}$ cm`, warn: '底面積が広いほど、深くなるのはゆっくり。' }),
    });
    lineThrough(c, 1, {
      label: '上の段の式',
      goal: '上の段にたまる間の式をつくる',
      aDesc: `底面積は $${N(s2)}'cm'^2$。1分に $${N(r)}÷${N(s2)}=${N(a2)}$ cm ずつ深くなる`,
      pDesc: `$${N(t1)}$ 分後に、深さは $${N(h)}$ cm。点 $(${N(t1)}, ${N(h)})$ を通る`,
      q: '上の段にたまる間の式は、どれ？',
      ng: [[`$y=${lin(a2, Q(0))}$`, `$x=${N(t1)}$ のとき、$y=${N(h)}$ になるかな`]],
      why: why(`なぜ、線の傾きが${wide ? 'ゆるやかに' : '急に'}なるの？`, `同じ量の水が、${wide ? '広い' : 'せまい'}所に入るから。1分でふえる深さが${wide ? '小さく' : '大きく'}なる。`, [{ play: [T1 * 0.6, (T1 + E) / 2].map((s) => F.D.at(F.look(s, { now: ['f'] }))), ms: 1300, note: `下の段は1分に $${N(a1)}$ cm、上の段は1分に $${N(a2)}$ cm` }]),
    });
    /* 答えの深さを、入れた水の体積で確かめる */
    const vol = qmul(r, x),
      low = le(x, t1);
    const chk = low
      ? `入れた水は $${N(r)}×${N(x)}=${N(vol)}${cm3}$。$${N(s1)}×${N(y)}=${N(qmul(s1, y))}${cm3}$ と同じ！`
      : `入れた水は $${N(r)}×${N(x)}=${N(vol)}${cm3}$。下の段 $${N(qmul(s1, h))}$ と、上の段 $${N(s2)}×${N(qsub(y, h))}=${N(qmul(s2, qsub(y, h)))}$ の合計と同じ！`;
    if (askX) {
      useWhen(c, v, { goal: `$y=${N(v)}$ となる $x$ を求める` });
      return b.done({ answer: `**$${N(x)}$ 分後**${sec(x)}`, check: chk, doneGoal: 'とちゅうで変わる式が使えた！' });
    }
    useAt(c, x, { goal: `$x=${N(x)}$ を入れて、深さを求める` });
    return b.done({ answer: `**$${N(y)}$ cm**`, check: chk, doneGoal: 'とちゅうで変わる式が使えた！' });
  },
};
