/* 進むようすのグラフ（ダイヤグラム）。
 *   meet  … 向かい合って進んで、出会う        chase … あとから追いかけて、追いつく
 *   read  … 1人のグラフから、速さ・止まった時間を読む
 *   rest  … 1人のグラフの、とちゅうの時刻や場所を、式で求める
 *   bus   … 往復するバスと、歩く人              gap   … 2人の間の道のり
 * 上の道の絵と、下のグラフが、同じ時刻で動く。よこの道のりが、グラフではたての高さになる。 */
import { UserError } from '../../core/step.ts';
import { PW, at, Road, brace, wOf, type Mover, type PlaceDef } from '../../figure/story.ts';
import { stairsOn } from '../../figure/funcfig.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rList, rNum, rOpt, vals } from '../../kit/vals.ts';
import { qnum } from '../../math/num.ts';
import { Duo, N, Q, T, dom, le, lin, lt, minSec, mk, pcOf, pieceAt, qadd, qdiv, qeq, qmul, qneg, qsub, valAt, yAt, type Curve, type Look, type Mark, type Mod, type Pc, type Rat } from './core.ts';
import { checkFrom, lineThrough, solveX, useAt, useWhen, whyFlat, whySlope, type Ctx } from './moves.ts';

/** 単位の組。「分・m」と「時間・km」のどちらでも、同じ解き方が使える */
interface Unit {
  per: string;
  t: string;
  /** 時間の長さの言い方（10 分間・2 時間） */
  span: string;
  d: string;
  /** 乗り物の絵を変える速さ（歩く・自転車のさかい） */
  walk: number;
  bike: number;
  /** グラフに入れられる、いちばん短い時間と長い時間 */
  min: number;
  max: number;
  maxT: string;
}
const UNITS: Record<'m' | 'km', Unit> = {
  m: { per: '分速', t: '分', span: '分間', d: 'm', walk: 130, bike: 400, min: 0.5, max: 600, maxT: '10 時間' },
  km: { per: '時速', t: '時間', span: '時間', d: 'km', walk: 7, bike: 28, min: 0.1, max: 48, maxT: '2 日' },
};
type UK = keyof typeof UNITS;
/** いま組み立てている問題の単位。下の withUnit が、文や解説をつくる前にかならず決める */
let U: Unit = UNITS.m;
/** 問題ごとに単位を決めてから、文や解説をつくる */
function withUnit<P>(m: Mod<P>): Mod<P> {
  const set = (p: P): void => {
    U = UNITS[(p as { u?: UK }).u ?? 'm'];
  };
  return {
    ...m,
    text: (p) => (set(p), m.text(p)),
    ask: (p) => (set(p), m.ask(p)),
    start: (p) => (set(p), m.start(p)),
    solve: (p) => (set(p), m.solve(p)),
  };
}
const unitOpt = { name: '単位', items: [{ v: 'm', t: '分と m（分速）' }, { v: 'km', t: '時間と km（時速）' }] };
const rUnit = (v: { o: readonly string[] }, i: number): UK => {
  const u: UK = v.o[i] === 'km' ? 'km' : 'm';
  U = UNITS[u];
  return u;
};
/** 速さに合う乗り物 */
const byOf = (v: number): Mover => (v <= U.walk ? 'walk' : v <= U.bike ? 'bike' : 'car');
const mPer = (v: Rat): string => `${U.per} $${N(v)}$ ${U.d}`;
const mm = (q: Rat): string => `$${N(q)}$ ${U.d}`;
const mins = (q: Rat): string => `$${N(q)}$ ${U.t}`;
const whenM = (n: string): string => `${n} ${U.t}後`;
/** 分数の分のときだけ、秒のかっこをつける */
const secNote = (q: Rat): string => {
  const s = minSec(q);
  /* 時間のときは「1 時間 30 分」と言いかえる */
  return s ? `（${U.per === '時速' ? s.replace(/ 分/, ' 時間').replace(/ 秒/, ' 分') : s}）` : '';
};
const cap = (q: Rat, m: number): Rat => (qnum(q) > m ? Q(Math.round(m * 1000), 1000) : q);

/** 乗り物の、はばの半分と高さ（px）。story.ts の walker の絵に合わせてある */
const HALF: Record<string, number> = { walk: 6, bike: 13, car: 15 };
const TOP: Record<string, number> = { walk: 29, bike: 34, car: 20 };

/* ---- 道とグラフ ---- */

interface Who {
  id: string;
  name: string;
  pen: 'a' | 'd';
  by: Mover;
  pcs: readonly Pc[];
  lane: number;
}
interface RoadFig {
  D: Duo;
  look(t: number, o?: Partial<Look>): Look;
  X: number;
  R: Road;
}
function roadFig(o: { len: number; lanes: number; places: PlaceDef[]; who: Who[]; curves?: Curve[]; X: number; Y: number; yName?: string; wide: Rat[]; extra?: (t: number, R: Road, l: Partial<Look>) => El[] }): RoadFig {
  const R = new Road('r', { len: o.len, lanes: o.lanes, places: o.places, laneH: 40, /* 自転車の上の名前が、図の上のはしで切れないように下げる */ y: o.lanes === 1 && o.who.some((w) => w.by === 'bike') ? 12 : 0 });
  const H = R.h - (o.lanes > 1 ? 4 : 8);
  const D = new Duo({
    H,
    gh: o.lanes > 1 ? 108 : 122,
    X: o.X,
    Y: o.Y,
    xName: `時間"（${U.t}）"`,
    yName: o.yName ?? `道のり"（${U.d}）"`,
    curves: o.curves ?? o.who.map((w) => ({ id: w.id, pen: w.pen, pcs: w.pcs, ...(o.who.length > 1 ? { name: w.name } : {}) })),
    wide: o.wide.map(N),
  });
  const pos = (w: Who, t: number): number => valAt(w.pcs, Math.min(qnum(w.pcs[w.pcs.length - 1].x1), Math.max(t, qnum(w.pcs[0].x0))));
  /** 名前は、2人が近づいても重ならないように、左右に少し広げて置く */
  const names = (t: number): El[] => {
    const at0 = o.who.map((w) => {
      const half = (HALF[w.by] ?? 8) - 8;
      const x = Math.min(PW - 32 - half, Math.max(32 + half, R.X(pos(w, t))));
      return { w, x, y: R.Y(w.lane) - 1 - (TOP[w.by] ?? 29) - 8, hw: wOf(w.name, 12.5) / 2 + 2 };
    });
    if (at0.length === 2 && Math.abs(at0[0].y - at0[1].y) < 12) {
      const [l, r] = at0[0].x <= at0[1].x ? at0 : [at0[1], at0[0]],
        lack = l.hw + r.hw - (r.x - l.x);
      /* すれちがう時は、低いほうの名前が、となりの人の頭にかぶる。高いほうにそろえる */
      if (r.x - l.x < 30) l.y = r.y = Math.min(l.y, r.y);
      if (lack > 0) {
        l.x -= lack / 2;
        r.x += lack / 2;
      }
    }
    if (o.lanes > 1)
      return at0.map((u) => {
        const x = R.X(pos(u.w, t)),
          k = (HALF[u.w.by] ?? 8) + 5,
          right = x + k + u.hw * 2 < PW - 26;
        return txt(`nm${u.w.id}`, at(right ? x + k : x - k, R.Y(u.w.lane) - 21), u.w.name, { size: 12.5, pen: u.w.pen, bold: true, anchor: right ? 'l' : 'r', enter: 'fade' });
      });
    return at0.map((u) => txt(`nm${u.w.id}`, at(Math.min(PW - u.hw, Math.max(u.hw, u.x)), u.y), u.w.name, { size: 12.5, pen: u.w.pen, bold: true, enter: 'fade' }));
  };
  const look = (t: number, l: Partial<Look> = {}): Look => ({
    t,
    alt: `道の上の${o.who.map((w) => w.name).join('と')}と、時間と道のりのグラフ`,
    ...l,
    pic: [
      ...R.base(),
      ...names(t),
      ...o.who.flatMap((w) => {
        const p = w.pcs.find((q) => t <= qnum(q.x1) + 1e-9) ?? w.pcs[w.pcs.length - 1];
        const m = pos(w, t);
        const start = valAt(w.pcs, qnum(w.pcs[0].x0));
        return [...(o.who.length > 1 || w.pcs.length === 1 ? R.path(`p${w.id}`, start, m, w.lane, '', { pen: w.pen }) : []), ...R.walk(w.id, m, w.lane, { pen: w.pen, by: w.by, dir: p.a.n < 0 ? -1 : 1 })];
      }),
      ...(o.extra?.(t, R, l) ?? []),
      ...(l.pic ?? []),
    ],
  });
  return { D, look, X: o.X, R };
}
const ctxOf = (b: Builder, F: RoadFig, id: string, pcs: readonly Pc[], names: readonly string[], off: Record<string, number> = {}): Ctx => ({
  b,
  D: F.D,
  id,
  pcs,
  names,
  when: whenM,
  yn: '道のり',
  uy: U.d,
  look: (t, o = {}) => F.look(t, { ...o, upto: { ...off, ...o.upto } }),
});
/** 傾きが速さになるわけ */
const whySpeed = (c: Ctx, i: number, v: Rat, back = false, from = '家'): Why =>
  whySlope(c, i, {
    title: 'なぜ、傾きが速さになるの？',
    rule: `傾きは「1${U.t}で、道のりがどれだけ変わるか」。それは、${U.per}そのもの。`,
    note: (u, d) => `$${u}$ ${U.t}で $${d}$ ${U.d}。1${U.t}あたり $${N(v)}$ ${U.d}`,
    ...(back ? { warn: `${from}へもどるときは、${from}からの道のりがへるので、傾きは負の数になる。` } : { warn: '線が急なほど、速い。' }),
  });

/** 出発点から進む人の式（y＝vx） */
function fromHome(c: Ctx, w: Who, v: Rat, F: RoadFig, off: Record<string, number>): void {
  c.b.add([ctr(`y=#${w.pen}{${lin(v, Q(0))}}`)], {
    label: `${w.name}の式をつくる`,
    goal: `時間を $x$ ${U.t}、家からの道のりを $y$ ${U.d} として、式にする`,
    desc: `${mPer(v)} で $x$ ${U.t}進むと、$${lin(v, Q(0))}$ ${U.d}。グラフは原点を通る直線`,
    quiz: chooseVal(`家を出た ${w.name}の式は、どれ？`, `$y=${lin(v, Q(0))}$`, [
      [`$y=[x/${N(v)}]$`, '道のり ＝ 速さ × 時間 だよ'],
      [`$y=x+${N(v)}$`, `1${U.t}ごとに $${N(v)}$ ${U.d} ずつ増えるから、かけ算になるよ`],
      [`$y=${lin(qneg(v), Q(0))}$`, '家からはなれていくから、道のりは増えるよ'],
    ]),
    why: whySpeed(c, 0, v),
    ...F.D.run(0, qnum(c.pcs[0].x1), (t) => F.look(t, { upto: { ...off, [w.id]: t }, now: [w.id] }), 1900),
  });
}
/** 交点が、出会う・追いつく時になるわけ */
function whyMeet(F: RoadFig, x: Rat, y: Rat, word: string): Why {
  const X = qnum(x);
  return why(`交点が、なぜ「${word}」時なの？`, '交点では、時刻（$x$）も、いる場所（$y$）も同じ。同じ時に同じ所にいるのだから、2人は並んでいる。', [
    { play: [X * 0.5, X * 0.8, X].map((t) => F.D.at(F.look(t, { now: ['A', 'B'], marks: t === X ? [mk(x, y, { xt: null, yt: null, hot: true })] : [], alt: '2人の場所と、グラフの2つの点が近づいていく' }))), ms: 1200, note: '道の上の2人が近づくと、グラフの2つの点も近づく' },
  ], '交点の $x$ 座標が「時刻」、$y$ 座標が「場所」。きかれているのは、どちらかな。');
}
/** 2人の式から、交点を求める手。y も出す */
function crossing(b: Builder, F: RoadFig, A: Pc, B: Pc, x: Rat, y: Rat, word: string): void {
  const ex = lin(A.a, A.b),
    ey = lin(B.a, B.b);
  const E = new LinEq(ex, ey);
  b.add([eq(`#a{${ex}}`, `#d{${ey}}`)], {
    label: `${word}時を式にする`,
    goal: '2人の道のり $y$ が等しくなる時を、方程式にする',
    desc: `${word}のは、2本の線が交わる点。2人の $y$ が等しい`,
    quiz: [
      ...choose(`2人が${word}のは、グラフのどこ？`, '2本の線が交わる点', [
        ['線が、右のはしに着いた点', 'そこは、進み終わった時だよ。2人の場所は同じかな'],
        ['線が、$x$ 軸とぶつかる点', `$x$ 軸の上は、家（道のり 0 ${U.d}）だよ`],
        ['2人の線の、傾きが同じになる所', '傾きは速さ。場所が同じかどうかを見よう'],
      ]),
      ...chooseVal('方程式は、どれ？', `$${ex}=${ey}$`, [
        [`$${ex}=${lin(B.a, Q(0))}$`, '2人の式を、そのまま ＝ でむすぼう。切片もわすれずに'],
        [`$${ex}=${lin(qneg(B.a), B.b)}$`, 'B さんの傾きの符号を、たしかめよう'],
        [`$${ex}=${lin(B.a, qneg(B.b))}$`, 'B さんの切片の符号を、たしかめよう'],
        [`$${lin(qadd(A.a, B.a), B.b)}=${lin(qmul(B.b, Q(2)), Q(0))}$`, 'たすのではなく、2人の $y$ を ＝ でむすぼう'],
      ]),
    ],
    why: whyMeet(F, x, y, word),
    ...F.D.run(0, qnum(x), (t) => F.look(t, { now: ['A', 'B'], marks: t === qnum(x) ? [mk(x, y, { xt: '"？"', yt: '"？"', noDot: true })] : [] }), 2200),
    fresh: true,
  });
  solveX(b, E, { label: `${word}時刻を求める`, goal: '方程式を解いて、$x$（時刻）を求める', done: F.D.at(F.look(qnum(x), { marks: [mk(x, y, { yt: '"？"', hot: true })] })) });
  const [p, nm] = A.b.n === 0 ? [A, 'A さん'] : [B, 'B さん'];
  b.group({
    label: `${word}場所を求める`,
    goal: `$x=${N(x)}$ を式に入れて、$y$（場所）を求める`,
    desc: `$y=${N(y)}$。家から ${mm(y)} の所`,
    quiz: chooseVal('家からの道のりを求める式は、どれ？', `$${N(p.a)}×${N(x)}$`, [
      [`$[${N(x)}/${N(p.a)}]$`, '道のり ＝ 速さ × 時間 だよ'],
      [`$${N(p.a)}+${N(x)}$`, '速さと時間は、かけるんだよ'],
      qnum(B.a) !== 0 && !qeq(B.a, p.a) ? [`$${N(Q(Math.abs(B.a.n), B.a.d))}×${N(x)}$`, 'それは、B さんの速さだけをかけた数。家からの道のりとはちがうよ'] : null,
    ]),
  });
  b.step([ctr(`y=${N(p.a)}×#b{${N(x)}}`)], { label: '式に入れる', desc: `計算しやすい ${nm}の式 $y=${lin(p.a, p.b)}$ に入れる`, fresh: true, why: why('時刻が分かると、なぜ場所も分かるの？', '交点は、A さんの線の上の点。A さんの式に $x$ を入れれば、その時の場所が出る。', [{ fig: F.D.at(F.look(qnum(x), { marks: [mk(x, y, { yt: '"？"', hot: true })] })), note: 'よこの軸で時刻、たての軸で場所を読む' }]) });
  b.step([ctr(`y=#c{${N(y)}}`)], { label: '場所が分かった', desc: `家から ${mm(y)} の所`, fig: F.D.at(F.look(qnum(x), { marks: [mk(x, y, { hot: true })] })) });
}

/* ---- meet ---- */

export interface Meet {
  u?: UK;
  d: Rat;
  va: Rat;
  vb: Rat;
  t: Rat;
}
const speedF = (n: string) => ({ name: n, ops: '.', size: 's' as const });
const rSpeed = (f: any, n: string): Rat => rNum(f, n, { pos: true, max: 3000 });
const home: PlaceDef[] = [{ name: '家', icon: 'house' }, { name: '駅', icon: 'bldg' }];
const meetBase: Mod<Meet> = {
  kind: {
    k: 'meet',
    name: '出会う',
    group: '速さとグラフ',
    sub: '向かい合って進む2人',
    form: '単位：{a}\n家と駅の間の道のり {0}\nA は家から駅へ、速さ {1}\nB は駅から家へ、速さ {2}\nB の出発は、A より {3} あと',
    f: [{ name: '家と駅の道のり', ops: '.', size: 'm' }, speedF('A の速さ'), speedF('B の速さ'), { name: '出発のずれ', ops: '.', size: 's' }],
    o: [unitOpt],
    ex: [vals('meet', [3000, 60, 90, 0], ['m']), vals('meet', [2400, 80, 240, 10], ['m']), vals('meet', [32, 4, 12, 0], ['km']), vals('meet', [1500, 70, 80, 0], ['m'])],
    note: '速さは、分速何 m か、時速何 km で入れる。同時に出発するときは、最後の数を 0 にする',
  },
  read(v) {
    const u = rUnit(v, 0);
    const d = rNum(v.f[0], '家と駅の道のり', { pos: true, max: 100000 }),
      va = rSpeed(v.f[1], 'A の速さ'),
      vb = rSpeed(v.f[2], 'B の速さ'),
      t = rNum(v.f[3], '出発のずれ', { min: 0, max: 600 });
    if (qnum(d) / Math.max(qnum(va), qnum(vb)) < U.min) throw new UserError('道のりが短すぎて、すぐに着いてしまいます。道のりを長くするか、速さをおそくしてください');
    if (qnum(d) / Math.min(qnum(va), qnum(vb)) > U.max) throw new UserError(`進むのに ${U.maxT}以上かかります。道のりを短くするか、速くしてください`);
    return { d, va, vb, t, u };
  },
  text: ({ d, va, vb, t }) => `${T(d)}${U.d}の道で出会う（${U.per}${T(va)}${U.d}と${T(vb)}${U.d}${t.n ? `、${T(t)}${U.t}後に出発` : ''}）`,
  ask: ({ d, va, vb, t }) => ({ text: `家と駅の間は ${mm(d)}。A さんは家から駅へ${mPer(va)} で、B さんは、${t.n ? `A さんの ${mins(t)}後に` : 'A さんと同時に'}駅から家へ${mPer(vb)} で進む。\n2人が出会うのは、A さんが出発してから何${U.t}後？ また、家から何 ${U.d} の所？` }),
  start: () => '2人が出会う時刻と場所を求める',
  solve({ d, va, vb, t }) {
    const ta = qdiv(d, va),
      tb = qadd(t, qdiv(d, vb));
    const none = !lt(t, ta);
    const x = qdiv(qadd(d, qmul(vb, t)), qadd(va, vb)),
      y = qmul(va, x);
    const lim = none ? Math.max(qnum(tb), qnum(ta)) : Math.max(qnum(x) * 1.5, qnum(t) * 1.3);
    const pa: Pc = { a: va, b: Q(0), x0: Q(0), x1: cap(ta, lim) };
    const pb: Pc = { a: qneg(vb), b: qadd(d, qmul(vb, t)), x0: t, x1: cap(tb, lim) };
    const A: Who = { id: 'A', name: 'A', pen: 'a', by: byOf(qnum(va)), pcs: [pa], lane: 0 },
      B: Who = { id: 'B', name: 'B', pen: 'd', by: byOf(qnum(vb)), pcs: [pb], lane: 0 };
    const F = roadFig({ len: qnum(d), lanes: 1, places: home, who: [A, B], X: Math.max(qnum(pa.x1), qnum(pb.x1)), Y: qnum(d), wide: [d, y] });
    const b = steps();
    const D0 = mk(t, d, { id: 'st', pen: 'd' });
    b.start([], { label: '動きをたしかめる', goal: '2人がどこから、どちらへ進むかを見る', desc: `A さんは家（$y=0$）から、B さんは駅（$y=${N(d)}$）から進む`, fig: F.D.at(F.look(0, { upto: { A: -1, B: -1 }, marks: [mk(Q(0), Q(0), { id: 'sa', pen: 'a', yt: null }), D0] })) });
    fromHome(ctxOf(b, F, 'A', [pa], ['A']), { ...A, name: 'A さん' }, va, F, { B: -1 });
    const cb = ctxOf(b, F, 'B', [pb], ['B']);
    const whyDown = why('なぜ、B さんの線は右下がりなの？', '$y$ は「家からの道のり」。家へ近づくと、$y$ は小さくなっていくから。', [
      { play: [0, 0.5, 1].map((k) => F.D.at(F.look(qnum(t) + (qnum(pb.x1) - qnum(t)) * k, { upto: { A: -1 }, now: ['B'], hot: ['B0'], marks: [D0] }))), ms: 1000, note: `B さんが1${U.t}進むと、家からの道のりは $${N(vb)}$ ${U.d} ずつへる` },
    ], 'グラフの線は、道の形ではないよ。坂を下っているのではなく、家に近づいている。');
    if (t.n === 0)
      b.add([ctr(`y=#d{${lin(pb.a, pb.b)}}`)], {
        label: 'B さんの式をつくる',
        goal: 'B さんも「家からの道のり」で式にする',
        desc: `はじめは家から ${mm(d)}。そこから1${U.t}に $${N(vb)}$ ${U.d} ずつ、家に近づく`,
        quiz: chooseVal('駅を出た B さんの式は、どれ？', `$y=${lin(pb.a, pb.b)}$`, [
          [`$y=${lin(vb, Q(0))}$`, 'B さんは、家ではなく駅から出発するよ'],
          [`$y=${lin(vb, d)}$`, '家に近づくから、$y$ はへっていくよ'],
          [`$y=${lin(qneg(vb), Q(0))}$`, `はじめ（$x=0$）は、家から $${N(d)}$ ${U.d} の所だよ`],
        ]),
        why: whyDown,
        ...F.D.run(0, qnum(pb.x1), (u) => F.look(u, { upto: { B: u }, now: ['B'], marks: [D0] }), 1900),
        fresh: true,
      });
    else
      lineThrough(cb, 0, {
        label: 'B さんの式をつくる',
        goal: 'B さんも「家からの道のり」で式にする',
        aDesc: `B さんは家に近づくので、$y$ は1${U.t}に $${N(vb)}$ ${U.d} ずつへる。傾きは $${N(pb.a)}$`,
        pDesc: `${mins(t)}後に、駅（$y=${N(d)}$）を出発する。点 $(${N(t)}, ${N(d)})$ を通る`,
        q: `${N(t)} ${U.t}後に駅を出た B さんの式は？`.replace(N(t), `$${N(t)}$`),
        ng: [[`$y=${lin(vb, pb.b)}$`, '家に近づくから、$y$ はへっていくよ']],
        why: whyDown,
        noDom: true,
      });
    if (none) {
      const same = qeq(t, ta);
      b.add([say(`A さんは ${mins(ta)}後に駅に着く`)], {
        label: '2本の線をくらべる',
        goal: '2本の線が、とちゅうで交わるかを見る',
        desc: same ? 'A さんが駅に着いた時に、ちょうど B さんが出発する' : 'B さんが出発する前に、A さんはもう駅に着いている',
        quiz: choose('2人は、道のとちゅうで出会う？', '出会わない', [['出会う', '2本の線が、道のとちゅうで交わっているかな']]),
        why: why('線が交わらないと、どうなるの？', '同じ時刻に、同じ場所にいることがない。だから、道のとちゅうでは出会わない。', [{ play: [0, 0.5, 1].map((k) => F.D.at(F.look(F.X * k, { now: ['A', 'B'] }))), ms: 1100, note: '時刻を進めて、2人の場所を見てみよう' }]),
        ...F.D.run(0, F.X, (u) => F.look(u, { now: ['A', 'B'] }), 2200),
        fresh: true,
      });
      return b.done({ answer: same ? `道のとちゅうでは**出会わない**（$${N(ta)}$ ${U.t}後に、駅で会う）` : '**出会わない**（B さんが出発する前に、A さんが駅に着く）', check: `A さんは $${N(d)}÷${N(va)}=${N(ta)}$（${U.t}）で駅に着く。B さんの出発は ${mins(t)}後。`, doneGoal: 'グラフから読み取れた！' });
    }
    crossing(b, F, pa, pb, x, y, '出会う');
    const bGo = qmul(vb, qsub(x, t));
    return b.done({ answer: `**$${N(x)}$ ${U.t}後**${secNote(x)}、家から **$${N(y)}$ ${U.d}** の所`, check: `B さんが進んだのは $${N(vb)}×${N(qsub(x, t))}=${N(bGo)}$ ${U.d}。2人の合計は $${N(y)}+${N(bGo)}=${N(d)}$ ${U.d} で、家と駅の道のりと同じ！`, doneGoal: '出会う時刻と場所が分かった！' });
  },
};
export const meetMod = withUnit(meetBase);

/* ---- chase ---- */

export interface Chase {
  u?: UK;
  va: Rat;
  t: Rat;
  vb: Rat;
  d: Rat;
}
const chaseBase: Mod<Chase> = {
  kind: {
    k: 'chase',
    name: '追いつく',
    group: '速さとグラフ',
    sub: 'あとから追いかける',
    form: '単位：{a}\nA は、速さ {0} で家を出発。\nB は {1} あとに、速さ {2} で追いかける。\n行き先の駅まで {3}',
    f: [speedF('A の速さ'), { name: '出発のずれ', ops: '.', size: 's' }, speedF('B の速さ'), { name: '駅までの道のり', ops: '.', size: 'm' }],
    o: [unitOpt],
    ex: [vals('chase', [60, 10, 160, 3000], ['m']), vals('chase', [80, 9, 200, 2000], ['m']), vals('chase', [4, 2, 12, 20], ['km']), vals('chase', [70, 12, 210, 1000], ['m'])],
  },
  read(v) {
    const u = rUnit(v, 0);
    const va = rSpeed(v.f[0], 'A の速さ'),
      t = rNum(v.f[1], '出発のずれ', { pos: true, max: 600 }),
      vb = rSpeed(v.f[2], 'B の速さ'),
      d = rNum(v.f[3], '駅までの道のり', { pos: true, max: 200000 });
    if (!lt(qmul(va, t), d)) throw new UserError('B が出発する前に、A は駅に着いてしまいます。駅までの道のりを長くするか、ずれを短くしてください');
    if (qnum(d) / Math.min(qnum(va), qnum(vb)) > U.max) throw new UserError(`進むのに ${U.maxT}以上かかります。道のりを短くするか、速くしてください`);
    return { va, t, vb, d, u };
  },
  text: ({ va, t, vb }) => `${T(t)}${U.t}先に出た${U.per}${T(va)}${U.d}の人を、${U.per}${T(vb)}${U.d}で追う`,
  ask: ({ va, t, vb, d }) => ({ text: `A さんは家を出て、${mPer(va)} で ${mm(d)} はなれた駅へ向かった。その ${mins(t)}後に、B さんが${mPer(vb)} で同じ道を追いかけた。\nB さんは、A さんが出発してから何${U.t}後に、家から何 ${U.d} の所で追いつく？` }),
  start: () => '追いつく時刻と場所を求める',
  solve({ va, t, vb, d }) {
    const ta = qdiv(d, va),
      tb = qadd(t, qdiv(d, vb));
    const x = lt(va, vb) ? qdiv(qmul(vb, t), qsub(vb, va)) : null,
      y = x ? qmul(va, x) : Q(0);
    const ok = !!x && le(y, d);
    const lim = ok ? Math.min(Math.max(qnum(ta), qnum(tb)), qnum(x!) * 1.45) : Math.max(qnum(ta), qnum(tb));
    const pa: Pc = { a: va, b: Q(0), x0: Q(0), x1: cap(ta, lim) },
      pb: Pc = { a: vb, b: qneg(qmul(vb, t)), x0: t, x1: cap(tb, lim) };
    const A: Who = { id: 'A', name: 'A', pen: 'a', by: byOf(qnum(va)), pcs: [pa], lane: 0 },
      B: Who = { id: 'B', name: 'B', pen: 'd', by: byOf(qnum(vb)), pcs: [pb], lane: 1 };
    const F = roadFig({ len: qnum(d), lanes: 2, places: home, who: [A, B], X: Math.max(qnum(pa.x1), qnum(pb.x1)), Y: ok ? Math.max(qnum(yAt(pa, pa.x1)), qnum(yAt(pb, pb.x1))) : qnum(d), wide: [d, y] });
    const b = steps();
    b.start([], { label: '動きをたしかめる', goal: '2人が、いつ・どこから進むかを見る', desc: `どちらも家から駅へ。B さんは ${mins(t)}おくれて出発する`, fig: F.D.at(F.look(0, { upto: { A: -1, B: -1 }, marks: [mk(Q(0), Q(0), { id: 'sa', pen: 'a', yt: null })] })) });
    fromHome(ctxOf(b, F, 'A', [pa], ['A']), { ...A, name: 'A さん' }, va, F, { B: -1 });
    lineThrough(ctxOf(b, F, 'B', [pb], ['B']), 0, {
      label: 'B さんの式をつくる',
      goal: 'おくれて出発する B さんの動きも、式にする',
      aDesc: `${mPer(vb)} だから、傾きは $${N(vb)}$`,
      pDesc: `${mins(t)}後に、家（$y=0$）を出発する。点 $(${N(t)}, 0)$ を通る`,
      q: 'あとから家を出た B さんの式は、どれ？',
      ng: [
        [`$y=${lin(vb, Q(0))}$`, `それだと、$x=0$ に出発したことになるよ。B さんは ${mins(t)}後だよ`],
        [`$y=${lin(vb, qneg(t))}$`, `$x=${N(t)}$ を入れて、$y=0$ になるか確かめよう`],
        [`$y=${lin(vb, qmul(vb, t))}$`, `$x=${N(t)}$ を入れて、$y=0$ になるか確かめよう`],
      ],
      why: why('おくれて出発すると、グラフはどうなるの？', `$x$ は A さんが出発してからの時間。B さんは $x=${N(t)}$ のとき、まだ家にいる。`, [
        { play: [0, qnum(t), qnum(t) + (qnum(pb.x1) - qnum(t)) * 0.5].map((u) => F.D.at(F.look(u, { now: ['A', ...(u >= qnum(t) ? ['B'] : [])], upto: { B: u } }))), ms: 1200, note: `線は、$x$ 軸の $${N(t)}$ の所から始まる` },
      ], '「出発がおくれる」は、線が右へずれること。上や下へずれるのではないよ。'),
      noDom: true,
    });
    if (!x) {
      const para = qeq(va, vb);
      b.add([say(`傾き：A さん $${N(va)}$、B さん $${N(vb)}$`)], {
        label: '傾きをくらべる',
        goal: '2本の線が、先で交わるかを見る',
        desc: para ? '速さが同じだから、2本の線は平行。間の道のりは、ずっとちぢまらない' : 'B さんのほうがおそいので、間はひらいていく',
        quiz: choose('B さんは、A さんに追いつける？', '追いつけない', [['追いつける', '傾き（速さ）の大きいのは、どちらかな。線は近づいているかな']]),
        why: why('なぜ、追いつけないの？', '追いつくには、前の人より速くないといけない。グラフなら、傾きがもっと急でないといけない。', [{ play: [0.4, 0.7, 1].map((k) => F.D.at(F.look(F.X * k, { now: ['A', 'B'] }))), ms: 1100, note: '2つの点の間は、ちぢまっていない' }]),
        ...F.D.run(0, F.X, (u) => F.look(u, { now: ['A', 'B'] }), 2200),
        fresh: true,
      });
      return b.done({ answer: '**追いつけない**', check: `1${U.t}ごとに進む道のりは、A さんが $${N(va)}$ ${U.d}、B さんが $${N(vb)}$ ${U.d}。`, doneGoal: 'グラフから読み取れた！' });
    }
    if (!ok) {
      b.add([ctr(`"A "${N(ta)}"${U.t}、B "${N(tb)}"${U.t}"`)], {
        label: '駅に着く時をくらべる',
        goal: '駅までに、線が交わるかを見る',
        desc: `A さんは ${mins(ta)}後、B さんは ${mins(tb)}後に駅に着く。A さんのほうが先`,
        quiz: choose('駅に着くまでに、2本の線は交わる？', '交わらない。A さんが先に着く', [['交わる', 'グラフの右のはしまで、見てみよう'], ['ちょうど駅で交わる', '着く時刻が、ちがっているよ']]),
        why: why('速いのに、なぜ追いつけないの？', '間はちぢまっているけれど、その前に A さんが駅に着いてしまうから。', [{ lines: [eq('"A："'.replace(/"/g, '"') + `${N(d)}÷${N(va)}`, N(ta)), eq(`"B："${N(t)}+${N(d)}÷${N(vb)}`, N(tb))], note: `もし道がもっと長ければ、${mm(y)} の所で追いつく` }]),
        ...F.D.run(0, F.X, (u) => F.look(u, { now: ['A', 'B'] }), 2200),
        fresh: true,
      });
      return b.done({ answer: '駅に着くまでに**追いつけない**', check: `追いつくのは、道がつづいていれば家から ${mm(y)} の所。駅は ${mm(d)} だから、その前に着いてしまう。`, doneGoal: 'グラフから読み取れた！' });
    }
    crossing(b, F, pa, pb, x, y, '追いつく');
    return b.done({ answer: `**$${N(x)}$ ${U.t}後**${secNote(x)}、家から **$${N(y)}$ ${U.d}** の所`, check: `B さんが進んだ時間は $${N(x)}-${N(t)}=${N(qsub(x, t))}$ ${U.t}。$${N(vb)}×${N(qsub(x, t))}=${N(y)}$ ${U.d} で、A さんと同じ場所！`, doneGoal: '追いつく時刻と場所が分かった！' });
  },
};
export const chaseMod = withUnit(chaseBase);

/* ---- 1人のグラフ（read・rest） ---- */

interface Trip {
  ts: Rat[];
  ds: Rat[];
  pcs: Pc[];
  u?: UK;
}
const tripF = [
  { name: '時間のならび', keys: [',' as const], ops: '.', size: 'full' as const },
  { name: '道のりのならび', keys: [',' as const], ops: '.', size: 'full' as const },
];
function readTrip(v: { f: any[] }): Trip {
  const ts = rList(v.f[0], '時間のならび', { minLen: 3, maxLen: 6, min: 0, max: 1000 }),
    ds = rList(v.f[1], '道のりのならび', { minLen: 3, maxLen: 6, min: 0, max: 100000 });
  if (ts.length !== ds.length) throw new UserError(`時間は ${ts.length} こ、道のりは ${ds.length} こです。同じ数だけ入れてください`);
  if (ts[0].n !== 0) throw new UserError('時間は、0 から始めてください');
  if (ts.some((x, i) => i > 0 && le(x, ts[i - 1]))) throw new UserError('時間は、小さい順に、ちがう数を入れてください');
  const end = qnum(ts[ts.length - 1]);
  if (ts.some((x, i) => i > 0 && qnum(qsub(x, ts[i - 1])) < end / 30)) throw new UserError('短すぎる区間があって、グラフで見分けられません。時間の間をあけてください');
  if (ds.every((x) => qeq(x, ds[0]))) throw new UserError('道のりがずっと同じです。進んだようすを入れてください');
  const pcs = ts.slice(1).map((x, i) => pcOf(ts[i], ds[i], x, ds[i + 1]));
  pcs.forEach((p, i) => {
    if (i && qeq(p.a, pcs[i - 1].a)) throw new UserError(`${T(p.x0)} ${U.t}の所では、進み方が変わっていません。その組をはぶいてください`);
  });
  return { ts, ds, pcs };
}
const absQ = (q: Rat): Rat => Q(Math.abs(q.n), q.d);
function tripFig(p: Trip, more: Rat[] = []): RoadFig {
  const vmax = Math.max(...p.pcs.map((q) => Math.abs(qnum(q.a))));
  const top = Math.max(...p.ds.map(qnum));
  const W: Who = { id: 'f', name: 'A さん', pen: 'a', by: byOf(vmax), pcs: p.pcs, lane: 0 };
  return roadFig({ len: top, lanes: 1, places: [{ name: '家', icon: 'house' }, { name: '目的地', icon: 'flag' }], who: [W], X: qnum(p.ts[p.ts.length - 1]), Y: top, wide: [...p.ds, ...more] });
}
/** 折れ目の点（同じ時刻・道のりの文字は、1回だけ出る） */
const corners = (p: Trip): Mark[] => p.ts.map((x, i) => mk(x, p.ds[i], { id: `c${i}`, pen: 'a' }));
function tripNames(p: Trip): string[] {
  return p.pcs.map((q) => `$${N(q.x0)}$ ${U.t}から $${N(q.x1)}$ ${U.t}`);
}
const tripAsk = (p: Trip): string => `A さんが家を出てからの時間と、家からの道のりのグラフ。折れ目の点は、${p.ts.map((x, i) => `$(${N(x)}, ${N(p.ds[i])})$`).join('、')}。`;
/** はじめの2手：グラフを出して、動きを読む */
function tripStart(b: Builder, F: RoadFig, p: Trip, c: Ctx): void {
  const flat = p.pcs.findIndex((q) => q.a.n === 0),
    back = p.pcs.findIndex((q) => q.a.n < 0);
  b.start([], { label: '問題のグラフ', goal: 'たてとよこが、何を表しているかを見る', desc: `よこが時間（${U.t}）、たてが家からの道のり（${U.d}）`, fig: F.D.at(F.look(0, { marks: corners(p) })) });
  const run = F.D.run(0, F.X, (t) => F.look(t, { now: ['f'], marks: corners(p) }), 3600);
  const read = p.pcs.map((q) => (q.a.n === 0 ? '止まる' : q.a.n > 0 ? '進む' : 'もどる')).join(' → ');
  const base = { label: 'グラフの動きを読む', goal: '時間を進めて、A さんがどう動いたかを見る', desc: `右上がりは進む${flat >= 0 ? '、水平は止まる' : ''}${back >= 0 ? '、右下がりはもどる' : ''}`, ...run };
  if (flat >= 0)
    b.add([say(`動き：${read}`)], {
      ...base,
      quiz: choose('グラフが水平な間、A さんはどうしている？', '止まっている', [
        ['平らな道を進んでいる', 'たては「家からの道のり」。変わらないなら、どうしているかな'],
        ['家に向かってもどっている', 'もどると、家からの道のりは小さくなるよ'],
        ['同じ速さで進んでいる', '進むと、家からの道のりは増えるはずだよ'],
      ]),
      why: whyFlat(c, flat, '時間は進んでいるのに、道の上の A さんは動いていない'),
    });
  else
    b.add([say(`動き：${read}`)], {
      ...base,
      quiz:
        back >= 0
          ? choose('グラフが右下がりの間、A さんはどうしている？', '家に向かってもどっている', [
              ['坂を下っている', 'グラフの線は、道の形ではないよ。たては「家からの道のり」'],
              ['だんだんおそくなっている', '速さは、線のかたむきぐあい。まっすぐな線なら、速さは同じだよ'],
              ['止まっている', '止まっている間は、水平になるよ'],
            ])
          : choose('線のかたむきが急な所は、どんな所？', '速く進んでいる所', [
              ['坂が急な所', 'グラフの線は、道の形ではないよ'],
              ['おそく進んでいる所', '同じ時間で、たくさん進むのはどちらかな'],
            ]),
      why: whySpeed(c, 0, absQ(p.pcs[0].a)),
    });
}
/** 速さを読む手（わり算の式 → 答え） */
function speedStep(b: Builder, F: RoadFig, p: Trip, c: Ctx, i: number, goal: string, ask = true): Rat {
  const q = p.pcs[i],
    dx = qsub(q.x1, q.x0),
    dy = qsub(p.ds[i + 1], p.ds[i]),
    v = absQ(q.a);
  const stair = (B: { g: any; ky: number }): El[] => stairsOn(B.g, 's', (x) => qnum(q.a) * x + qnum(q.b), [qnum(q.x0), qnum(q.x1)], { ky: B.ky });
  const fig = F.D.at({ ...F.look(qnum(q.x1), { hot: [`f${i}`], dim: p.pcs.map((_, j) => `f${j}`).filter((_, j) => j !== i), marks: [mk(q.x0, p.ds[i], { id: `c${i}` }), mk(q.x1, p.ds[i + 1], { id: `c${i + 1}` })] }), on: stair });
  b.group({
    label: `${T(q.x0)}〜${T(q.x1)}${U.t}の速さ`,
    goal,
    desc: `$${N(dx)}$ ${U.t}で $${N(absQ(dy))}$ ${U.d} 進んだ。${mPer(v)}`,
    ...(ask
      ? {
          quiz: chooseVal('この区間の速さを求める式は、どれ？', `$[${N(absQ(dy))}/${N(dx)}]$`, [
            [`$[${N(dx)}/${N(absQ(dy))}]$`, '速さ ＝ 道のり ÷ 時間 だよ'],
            [`$${N(absQ(dy))}×${N(dx)}$`, '道のりを、時間でわろう。かけるのは、道のりを求めるときだよ'],
            [`$[${N(p.ds[i + 1])}/${N(q.x1)}]$`, `それだと、はじめからの全部でわっているよ。この区間だけの「増えた分」を見よう`],
            [`$[${N(absQ(dy))}/${N(q.x1)}]$`, `かかった時間は、$${N(q.x0)}$ ${U.t}から $${N(q.x1)}$ ${U.t}までだよ`],
            [`$[${N(p.ds[i + 1])}/${N(dx)}]$`, `進んだ道のりは、$${N(p.ds[i])}$ ${U.d} からの差だよ`],
          ]),
        }
      : {}),
  });
  b.step([ctr(`[${N(p.ds[i].n > p.ds[i + 1].n || lt(p.ds[i + 1], p.ds[i]) ? p.ds[i] : p.ds[i + 1])}-${N(lt(p.ds[i + 1], p.ds[i]) ? p.ds[i + 1] : p.ds[i])}/${N(q.x1)}-${N(q.x0)}]`)], { label: '道のり÷時間', desc: 'たての変化が道のり、よこの変化が時間', fig, fresh: true, why: whySpeed(c, i, q.a, q.a.n < 0) });
  b.step([ctr(`"${U.per} "${N(v)}'${U.d}'`)], { label: '速さが分かった', desc: `$${N(absQ(dy))}÷${N(dx)}=${N(v)}$${q.a.n < 0 ? `。傾きは $${N(q.a)}$ で、− は「家へもどる」という意味` : ''}` });
  return v;
}
export interface ReadP extends Trip {
  q: 'stop' | 'first' | 'last' | 'fast';
}
const readBase: Mod<ReadP> = {
  kind: {
    k: 'read',
    name: 'グラフを読む',
    group: '速さとグラフ',
    sub: '速さ・止まっていた時間',
    form: '折れ目の点の、単位は {b}\n時間 {0}\n家からの道のり {1}\n{a}',
    f: tripF,
    o: [{ name: '求めるもの', items: [{ v: 'stop', t: '止まっていた時間' }, { v: 'first', t: 'はじめの速さ' }, { v: 'last', t: 'さいごの速さ' }, { v: 'fast', t: 'いちばん速い所' }] }, unitOpt],
    ex: [vals('read', ['0,10,15,25', '0,600,600,1400'], ['stop', 'm']), vals('read', ['0,15,25,40', '0,900,900,0'], ['last', 'm']), vals('read', ['0,12,20,30', '0,720,720,1920'], ['fast', 'm']), vals('read', ['0,2,3,4.5', '0,8,8,26'], ['last', 'km'])],
    note: '時間と道のりを、同じ数だけ「,」で区切ってならべる。時間は 0 から始める',
  },
  read(v) {
    const u = rUnit(v, 1);
    const t = readTrip(v),
      q = rOpt(v, 0, ['stop', 'first', 'last', 'fast'] as const);
    if (q === 'stop' && !t.pcs.some((p) => p.a.n === 0)) throw new UserError('このグラフには、止まっている所（同じ道のりがつづく所）がありません。道のりを見直すか、ほかの問いを選んでください');
    if (q === 'first' && t.pcs[0].a.n === 0) throw new UserError('はじめの区間は、止まっています。ほかの問いを選んでください');
    if (q === 'last' && t.pcs[t.pcs.length - 1].a.n === 0) throw new UserError('さいごの区間は、止まっています。ほかの問いを選んでください');
    return { ...t, q, u };
  },
  text: ({ ts, ds, q }) => `${{ stop: '止まっていた時間', first: 'はじめの速さ', last: 'さいごの速さ', fast: 'いちばん速い所' }[q]}を読む（${T(ts[ts.length - 1])}${U.t}で${T(ds[ds.length - 1])}${U.d}の所）`,
  ask: (p) => ({ text: `${tripAsk(p)}\n${{ stop: `A さんが止まっていたのは、何${U.span}？`, first: `はじめの区間の速さは、${U.per}何 ${U.d}？`, last: `さいごの区間の速さは、${U.per}何 ${U.d}？`, fast: 'いちばん速く進んだのは、いつ？ その速さは？' }[p.q]}` }),
  start: () => 'グラフから、動きを読み取る',
  solve(p) {
    const F = tripFig(p),
      b = steps(),
      names = tripNames(p),
      c = ctxOf(b, F, 'f', p.pcs, names);
    tripStart(b, F, p, c);
    if (p.q === 'stop') {
      const fs = p.pcs.map((q, i) => ({ q, i })).filter((u) => u.q.a.n === 0);
      const tot = fs.reduce((s, u) => qadd(s, qsub(u.q.x1, u.q.x0)), Q(0));
      const f0 = fs[0].q;
      b.add([ctr(fs.map((u) => (fs.length > 1 ? `(${N(u.q.x1)}-${N(u.q.x0)})` : `${N(u.q.x1)}-${N(u.q.x0)}`)).join('+') + `=${N(tot)}`)], {
        label: '水平な所の長さを読む',
        goal: '水平な線の、よこの長さ（時間）を求める',
        desc: fs.length > 1 ? `止まったのは ${fs.length} 回。時間をたすと ${mins(tot)}` : `$${N(f0.x0)}$ ${U.t}から $${N(f0.x1)}$ ${U.t}まで、${mins(tot)}の間`,
        quiz: chooseVal(`止まっていた時間は、何${U.t}？`, `$${N(tot)}$ ${U.t}`, [
          [`$${N(f0.x1)}$ ${U.t}`, `それは、動きはじめた時刻。止まった時刻をひこう`],
          [`$${N(f0.x0)}$ ${U.t}`, 'それは、止まった時刻だよ'],
          fs.length > 1 ? [`$${N(qsub(f0.x1, f0.x0))}$ ${U.t}`, '水平な所は、ほかにもあるよ'] : null,
          [`$${N(f0.b)}$ ${U.t}`, 'それは道のり。たての数だよ'],
        ]),
        why: why('時間は、どこの長さで読むの？', 'よこの軸が時間だから、水平な線の、よこの長さが、止まっていた時間になる。', [{ fig: F.D.at(F.look(qnum(f0.x1), { hot: [`f${fs[0].i}`], marks: [mk(f0.x0, f0.b, { yt: null }), mk(f0.x1, f0.b, { yt: null })] })), note: `$${N(f0.x0)}$ ${U.t}に止まって、$${N(f0.x1)}$ ${U.t}にまた動きだした` }]),
        fig: F.D.at(F.look(qnum(f0.x1), { hot: fs.map((u) => `f${u.i}`), marks: fs.flatMap((u, k) => [mk(u.q.x0, u.q.b, { id: `u${k}` }), mk(u.q.x1, u.q.b, { id: `w${k}` })]) })),
        fresh: true,
      });
      const mv = p.pcs.filter((q) => q.a.n !== 0).reduce((s, q) => qadd(s, qsub(q.x1, q.x0)), Q(0));
      return b.done({ answer: `**$${N(tot)}$ ${U.span}**`, check: `動いていた時間は合わせて $${N(mv)}$ ${U.t}。$${N(mv)}+${N(tot)}=${N(p.ts[p.ts.length - 1])}$ で、全部の時間と合う！`, doneGoal: 'グラフから動きが読めた！' });
    }
    if (p.q === 'fast') {
      const ix = p.pcs.map((_, i) => i).filter((i) => p.pcs[i].a.n !== 0);
      const best = ix.reduce((m, i) => (lt(absQ(p.pcs[m].a), absQ(p.pcs[i].a)) ? i : m), ix[0]);
      const ties = ix.filter((i) => qeq(absQ(p.pcs[i].a), absQ(p.pcs[best].a)));
      b.add([say('傾きが**急**なほど、速い')], {
        label: '線のかたむきを見くらべる',
        goal: 'いちばん急な線を見つける',
        desc: ties.length > 1 ? `かたむきぐあいが同じ区間が ${ties.length} つある` : `いちばん急なのは、${names[best]}の線`,
        quiz: choose('いちばん速い区間は、どう見つける？', '線のかたむきが、いちばん急な所', [
          ['線の位置が、いちばん高い所', '高さは「家からの道のり」。速さではないよ'],
          ['線が、いちばん長い所', '長い時間かかっているだけかもしれないよ'],
          ['右のはしに、いちばん近い所', 'よこは時間。あとの時刻というだけだよ'],
        ]),
        why: whySpeed(c, best, p.pcs[best].a, p.pcs[best].a.n < 0),
        fig: F.D.at(F.look(qnum(p.pcs[best].x1), { hot: ties.map((i) => `f${i}`), marks: corners(p) })),
        fresh: true,
      });
      ix.slice(0, 3).forEach((i, k) => speedStep(b, F, p, c, i, '区間ごとの速さを計算して、くらべる', k === 0));
      const v = absQ(p.pcs[best].a);
      if (ix.length > 3 && !ix.slice(0, 3).includes(best)) speedStep(b, F, p, c, best, 'いちばん急な区間の速さを計算する', false);
      return b.done({ answer: `**${ties.map((i) => names[i]).join('**と**')}**、${mPer(v)}`, check: `ほかの区間は、${ix.filter((i) => !ties.includes(i)).map((i) => mPer(absQ(p.pcs[i].a))).join('、') || '同じ速さ'}。${ties.length === ix.length ? '' : `$${N(v)}$ がいちばん大きい！`}`, doneGoal: 'グラフから速さが読めた！' });
    }
    const i = p.q === 'first' ? 0 : p.pcs.length - 1;
    const v = speedStep(b, F, p, c, i, `${p.q === 'first' ? 'はじめ' : 'さいご'}の線の傾きから、速さを求める`);
    const q = p.pcs[i];
    return b.done({ answer: `**${U.per} $${N(v)}$ ${U.d}**${q.a.n < 0 ? '（家のほうへもどっている）' : ''}`, check: `${mPer(v)} で $${N(qsub(q.x1, q.x0))}$ ${U.t}進むと、$${N(v)}×${N(qsub(q.x1, q.x0))}=${N(qmul(v, qsub(q.x1, q.x0)))}$ ${U.d}。グラフのたての変化と合う！`, doneGoal: 'グラフから速さが読めた！' });
  },
};
export const readMod = withUnit(readBase);

export interface RestP extends Trip {
  v: Rat;
  askX: boolean;
}
const restBase: Mod<RestP> = {
  kind: {
    k: 'rest',
    name: '休む・往復する',
    group: '速さとグラフ',
    sub: 'とちゅうの時刻や場所を式で',
    form: '折れ目の点の、単位は {b}\n時間 {0}\n家からの道のり {1}\n{a}\nその時間か、道のり：{2}',
    f: [...tripF, { name: '時間か道のり', ops: '.', size: 's' }],
    o: [{ name: '求めるもの', items: [{ v: 'at', t: 'その時間にいる場所' }, { v: 'when', t: 'その道のりの所にいる時' }] }, unitOpt],
    ex: [vals('rest', ['0,10,15,25', '0,600,600,1400', 20], ['at', 'm']), vals('rest', ['0,15,25,40', '0,900,900,0', 300], ['when', 'm']), vals('rest', ['0,8,20', '0,640,1360', 1000], ['when', 'm']), vals('rest', ['0,2,3,5', '0,24,24,0', 6], ['when', 'km'])],
    note: '往復のときは、道のりの最後を $0$ にする',
  },
  read(v) {
    const u = rUnit(v, 1);
    const t = readTrip(v),
      askX = rOpt(v, 0, ['at', 'when'] as const) === 'when';
    const q = rNum(v.f[2], askX ? '道のり' : '時間', { min: 0, max: 100000 });
    const top = t.ds.reduce((a, b) => (lt(a, b) ? b : a)),
      low = t.ds.reduce((a, b) => (lt(b, a) ? b : a)),
      end = t.ts[t.ts.length - 1];
    if (askX && lt(top, q)) throw new UserError(`家から ${T(top)} ${U.d} までしか進んでいません。${T(top)} 以下の数にしてください`);
    /* 家から始まらないグラフもある。いちばん近い所より近い道のりには、一度も来ない */
    if (askX && lt(q, low)) throw new UserError(`家から ${T(low)} ${U.d} の所より近くには来ません。${T(low)} 以上の数にしてください`);
    if (!askX && lt(end, q)) throw new UserError(`グラフは ${T(end)} ${U.t}までです。${T(end)} 以下の数にしてください`);
    return { ...t, v: q, askX, u };
  },
  text: ({ ts, ds, v, askX }) => `${T(ts[ts.length - 1])}${U.span}の動きのグラフ：${askX ? `${T(v)}${U.d}の所にいる時` : `${T(v)}${U.t}後にいる場所`}（最高${T(ds.reduce((a, b) => (lt(a, b) ? b : a)))}${U.d}）`,
  ask: (p) => ({ text: `${tripAsk(p)}\n${p.askX ? `家から ${mm(p.v)} の所にいるのは、出発してから何${U.t}後？ すべて答えよう。` : `出発してから ${mins(p.v)}後に、A さんは家から何 ${U.d} の所にいる？`}` }),
  start: ({ askX }) => (askX ? 'その場所にいる時を、ぜんぶ求める' : 'その時刻にいる場所を求める'),
  solve(p) {
    const F = tripFig(p, p.askX ? [p.v] : [yAt(p.pcs[pieceAt(p.pcs, p.v)], p.v)]),
      b = steps(),
      names = tripNames(p),
      c = ctxOf(b, F, 'f', p.pcs, names);
    tripStart(b, F, p, c);
    const build = (i: number): void => {
      const q = p.pcs[i],
        dx = qsub(q.x1, q.x0),
        dy = qsub(p.ds[i + 1], p.ds[i]);
      if (i === 0 && q.b.n === 0) {
        b.add([ctr(`y=${lin(q.a, Q(0))}\u3000(${dom(q)})`)], {
          label: 'はじめの区間の式',
          goal: '線の傾きから、その区間の式をつくる',
          desc: `$${N(dx)}$ ${U.t}で $${N(dy)}$ ${U.d} 進むから、傾きは $${N(dy)}÷${N(dx)}=${N(q.a)}$。原点を通る`,
          quiz: chooseVal('はじめの区間の式は、どれ？', `$y=${lin(q.a, Q(0))}$`, [
            [`$y=${lin(dy, Q(0))}$`, `$${N(dy)}$ ${U.d} は、$${N(dx)}$ ${U.t}で進んだ道のりだよ`],
            [`$y=${lin(q.a, dy)}$`, '原点を通っているから、切片は $0$ だよ'],
            [`$y=${lin(qdiv(dx, dy), Q(0))}$`, '傾き ＝ たての変化 ÷ よこの変化 だよ'],
          ]),
          why: whySpeed(c, i, q.a),
          fig: F.D.at(F.look(qnum(q.x1), { hot: ['f0'], marks: [mk(q.x1, p.ds[1])] })),
          fresh: true,
        });
        return;
      }
      lineThrough(c, i, {
        label: `${T(q.x0)}〜${T(q.x1)}${U.t}の式`,
        goal: 'グラフの2点から、その区間の式をつくる',
        full: true,
        slope: { line: eq('a', `[${N(p.ds[i + 1])}-${N(p.ds[i])}/${N(q.x1)}-${N(q.x0)}]`), desc: `点 $(${N(q.x0)}, ${N(p.ds[i])})$ と $(${N(q.x1)}, ${N(p.ds[i + 1])})$ を使う` },
        aDesc: `$${N(dy)}÷${N(dx)}=${N(q.a)}$。${q.a.n < 0 ? 'もどっているので、傾きは負' : `${mPer(q.a)} で進んでいる`}`,
        pDesc: `点 $(${N(q.x0)}, ${N(p.ds[i])})$ を通る`,
        why: whySpeed(c, i, q.a, q.a.n < 0),
      });
    };
    if (p.askX) {
      const h = useWhen(c, p.v, { goal: `$y=${N(p.v)}$ となる $x$ を求める`, build });
      const parts = [...h.xs.map((x) => ({ x, t: `**$${N(x)}$ ${U.t}後**${secNote(x)}` })), ...(h.flat ? [{ x: h.flat.x0, t: `**$${N(h.flat.x0)}$ ${U.t}後から $${N(h.flat.x1)}$ ${U.t}後まで**` }] : [])].sort((s, t) => qnum(s.x) - qnum(t.x));
      const xs = h.xs;
      return b.done({ answer: parts.map((u) => u.t).join('と、'), check: xs.length ? checkFrom(c, xs[xs.length - 1]) : `その間は止まっているので、ずっと家から ${mm(p.v)} の所にいる。`, doneGoal: 'グラフの式が使えた！' });
    }
    const y = useAt(c, p.v, { goal: `$x=${N(p.v)}$ を入れて、場所を求める`, build });
    return b.done({ answer: `家から **$${N(y)}$ ${U.d}** の所`, check: checkFrom(c, p.v), doneGoal: 'グラフの式が使えた！' });
  },
};
export const restMod = withUnit(restBase);

/* ---- bus ---- */

export interface Bus {
  d: Rat;
  T: Rat;
  s: Rat;
  v: Rat;
  over: boolean;
}
const busBase: Mod<Bus> = {
  kind: {
    k: 'bus',
    name: '往復するバス',
    group: '速さとグラフ',
    sub: 'ダイヤグラムで、すれちがう',
    form: '駅と公園の間は {0} m。\nバスは片道 {1} 分、着くと {2} 分止まって往復。\n同時に駅を出て、分速 {3} m で公園へ歩く人が\n{a}',
    f: [{ name: '駅と公園の道のり', ops: '', size: 'm' }, { name: 'バスの片道の時間', ops: '.', size: 's' }, { name: 'バスが止まる時間', ops: '.', size: 's' }, speedF('歩く人の分速')],
    o: [{ name: '求めるもの', items: [{ v: 'back', t: 'もどるバスと出会う時' }, { v: 'over', t: '次のバスに追いこされる時' }] }],
    ex: [vals('bus', [1500, 5, 2, 60], ['back']), vals('bus', [3000, 5, 4, 60], ['over']), vals('bus', [1600, 4, 2, 100], ['back'])],
  },
  read(v) {
    const d = rNum(v.f[0], '駅と公園の道のり', { pos: true, max: 100000 }),
      tt = rNum(v.f[1], 'バスの片道の時間', { pos: true, max: 300 }),
      s = rNum(v.f[2], 'バスが止まる時間', { pos: true, max: 300 }),
      w = rSpeed(v.f[3], '歩く人の分速'),
      over = rOpt(v, 0, ['back', 'over'] as const) === 'over';
    if (!lt(w, qdiv(d, tt))) throw new UserError('歩く人のほうが、バスより速くなっています。バスの時間を短くするか、歩く速さをおそくしてください');
    if (qnum(d) / qnum(w) > 12 * (qnum(tt) + qnum(s))) throw new UserError('歩く時間が長すぎて、グラフに入りません。道のりを短くするか、速くしてください');
    if (qnum(s) > qnum(tt) * 6 || qnum(tt) > qnum(s) * 30) throw new UserError('片道の時間と、止まる時間が、ちがいすぎます。グラフで見分けられる数にしてください');
    return { d, T: tt, s, v: w, over };
  },
  text: ({ d, T: tt, v, over }) => `${T(d)}mを片道${T(tt)}分のバスと、分速${T(v)}mの人（${over ? '追いこされる' : '出会う'}）`,
  ask: ({ d, T: tt, s, v, over }) => ({ text: `駅と公園の間は ${mm(d)}。バスは片道 ${mins(tt)}で、着くと ${mins(s)}止まって、往復している。A さんは、バスと同時に駅を出て、${mPer(v)} で公園へ歩いた。\n${over ? 'もう一度駅を出たバスに、A さんが追いこされるのは何分後？' : '公園からもどってくるバスと、A さんが出会うのは何分後？'}` }),
  start: () => 'ダイヤグラムで、バスと人の線をくらべる',
  solve({ d, T: tt, s, v, over }) {
    const w = qdiv(d, tt),
      ta = qdiv(d, v),
      per = qadd(tt, s);
    /* バスの線：行き・止まる・帰り・止まる・行き … */
    const seg = (k: number): Pc => {
      const t0 = qadd(qmul(per, Q(Math.floor(k / 2))), k % 2 ? tt : Q(0)),
        t1 = k % 2 ? qadd(t0, s) : qadd(t0, tt),
        up = k % 4;
      return up === 0 ? pcOf(t0, Q(0), t1, d) : up === 1 ? pcOf(t0, d, t1, d) : up === 2 ? pcOf(t0, d, t1, Q(0)) : pcOf(t0, Q(0), t1, Q(0));
    };
    const target = over ? 4 : 2;
    const pt = seg(target);
    const x = qdiv(pt.b, qsub(v, pt.a)),
      y = qmul(v, x);
    const ok = le(x, ta) && le(pt.x0, x) && le(x, pt.x1);
    /* グラフは、バスが着く所か、止まっている間で終わらせる（とちゅうで切れた短い線を残さない） */
    const need = Math.max(qnum(pt.x1), Math.min(qnum(ta), qnum(pt.x1) + qnum(s) * 0.8));
    const pcs: Pc[] = [];
    for (let k = 0; k < 9 && qnum(seg(k).x0) < need - 1e-9; k++) {
      const q = seg(k);
      pcs.push(qnum(q.x1) > need + 1e-9 ? { ...q, x1: Q(Math.round(need * 1000), 1000) } : q);
    }
    const pa: Pc = { a: v, b: Q(0), x0: Q(0), x1: cap(ta, need) };
    const names = pcs.map((_, i) => ['1回目の行き', '公園で止まる', '帰り', '駅で止まる', '2回目の行き', '公園で止まる', '2回目の帰り', '駅で止まる', '3回目の行き'][i]);
    const B: Who = { id: 'B', name: 'バス', pen: 'd', by: 'car', pcs, lane: 0 },
      A: Who = { id: 'A', name: 'A さん', pen: 'a', by: byOf(qnum(v)), pcs: [pa], lane: 1 };
    const F = roadFig({ len: qnum(d), lanes: 2, places: [{ name: '駅', icon: 'bldg' }, { name: '公園', icon: 'flag' }], who: [A, B], X: need, Y: qnum(d), wide: [d, y] });
    const b = steps();
    const cB = ctxOf(b, F, 'B', pcs, names),
      off = { A: -1 };
    const bend = (n: number): Mark[] => pcs.slice(0, n).map((q, i) => mk(q.x1, yAt(q, q.x1), { id: `k${i}`, pen: 'd', ...(qnum(yAt(q, q.x1)) < 1e-6 ? { yt: null } : {}) })).filter((_, i) => i < pcs.length - 1 || pcs[i].a.n !== 0);
    b.start([], { label: 'グラフの見方', goal: 'たてとよこが、何を表しているかを見る', desc: `よこが時間、たてが駅からの道のり。公園は $${N(d)}$ m の高さ`, fig: F.D.at(F.look(0, { upto: { A: -1, B: -1 } })) });
    b.add([say('行き → **止まる** → 帰り → …')], {
      label: 'バスのグラフをかく',
      goal: 'バスの動きを、線にする（ダイヤグラム）',
      desc: `${mins(tt)}で公園に着き、${mins(s)}止まって、${mins(per)}後に折り返す`,
      quiz: choose('バスが公園で止まっている間、グラフはどうなる？', '高い所で、水平になる', [
        ['$0$ m の所で、水平になる', '公園は、駅からはなれた所だよ'],
        ['線がとぎれて、なくなる', '止まっていても、時間は進んでいるよ'],
        ['右下がりになる', '右下がりは、駅へもどっているときだよ'],
      ]),
      why: whyFlat(cB, 1, '時間は進むけれど、道の上のバスは動いていない'),
      ...F.D.run(0, F.X, (t) => F.look(t, { upto: { ...off, B: t }, now: ['B'], marks: bend(3).filter((m) => qnum(m.x) <= t + 1e-9) }), 3400),
    });
    b.add([ctr(`y=#a{${lin(v, Q(0))}}`)], {
      label: 'A さんの線をかき加える',
      goal: 'A さんの動きも、同じグラフにかく',
      desc: `${mPer(v)} で駅を出るから、原点を通って、傾き $${N(v)}$ の直線`,
      quiz: chooseVal('歩く A さんの式は、どれ？', `$y=${lin(v, Q(0))}$`, [
        [`$y=${lin(w, Q(0))}$`, 'それは、バスの速さだよ'],
        [`$y=${lin(v, d)}$`, 'A さんは、駅（$y=0$）から出発するよ'],
        [`$y=${lin(qneg(v), d)}$`, 'それは、公園から駅へ歩くときの式だよ'],
      ]),
      why: whySpeed(ctxOf(b, F, 'A', [pa], ['A さん']), 0, v),
      ...F.D.run(0, qnum(pa.x1), (t) => F.look(t, { upto: { A: t }, now: ['A'] }), 2000),
      fresh: true,
    });
    const word = over ? '追いこされる' : '出会う';
    if (!ok) {
      b.add([say(`A さんは ${mins(ta)}後に公園に着く`)], {
        label: '線が交わるかを見る',
        goal: `「${names[target]}」の線と交わるかを、たしかめる`,
        desc: `バスの「${names[target]}」が A さんの所へ来る前に、A さんは公園に着いている`,
        quiz: choose(`A さんは、とちゅうで${over ? '次のバスに追いこされる' : 'もどるバスと出会う'}？`, `${word}ことはない`, [[`${word}`, '2本の線が交わっているかを、グラフで見よう']]),
        why: why('線が交わらないと、どうなるの？', '同じ時刻に、同じ場所にいることがない。', [{ play: [0.3, 0.7, 1].map((k) => F.D.at(F.look(F.X * k, { now: ['A', 'B'] }))), ms: 1100, note: '時刻を進めて、場所を見くらべよう' }]),
        ...F.D.run(0, F.X, (t) => F.look(t, { now: ['A', 'B'] }), 2600),
        fresh: true,
      });
      return b.done({ answer: `**${word}ことはない**（その前に公園に着く）`, check: `A さんが着くのは $${N(d)}÷${N(v)}=${N(ta)}$ 分後。バスの「${names[target]}」は $${N(pt.x0)}$ 分後に始まる。`, doneGoal: 'ダイヤグラムが読めた！' });
    }
    const M = mk(x, y, { xt: null, yt: null, hot: true, id: 'ans' });
    b.add([say(`「**${names[target]}**」の線と交わる点をさがす`)], {
      label: 'どの交点かを見つける',
      goal: `${word}のは、バスのどの線と交わる時かを考える`,
      desc: over ? '後ろから来たバスに並ばれる点。右上がりの線どうしが交わる' : 'もどるバスは右下がり。A さんの右上がりの線と交わる',
      quiz: choose(over ? '次のバスに追いこされるのは、どの線と交わる点？' : 'もどってくるバスと出会うのは、どの線と交わる点？', over ? '2回目の、右上がりの線' : '右下がりの線', [
        over ? ['右下がりの線', '右下がりは、公園からもどってくるバスだよ'] : ['右上がりの線', '右上がりは、公園へ向かうバスだよ'],
        ['水平な線', '水平な所では、バスは止まっているよ'],
        over ? ['1回目の、右上がりの線', 'はじめのバスは、同時に出て、先に行ってしまったよ'] : null,
      ]),
      why: whyMeet(F, x, y, word),
      ...F.D.run(0, qnum(x), (t) => F.look(t, { now: ['A', 'B'], marks: t === qnum(x) ? [M] : [], hot: t === qnum(x) ? [`B${target}`] : [] }), 2600),
      fresh: true,
    });
    lineThrough(cB, target, {
      label: over ? 'バスの2回目の行きの式' : 'バスの帰りの式',
      goal: '交わる線の式をつくる',
      full: true,
      aDesc: `$${N(tt)}$ 分で $${N(d)}$ m 進むから、分速 $${N(w)}$ m。${over ? `傾きは $${N(w)}$` : `駅へもどるので、傾きは $${N(pt.a)}$`}`,
      pDesc: over ? `駅を出るのは $${N(pt.x0)}$ 分後。点 $(${N(pt.x0)}, 0)$ を通る` : `公園を出るのは $${N(tt)}+${N(s)}=${N(pt.x0)}$ 分後。点 $(${N(pt.x0)}, ${N(d)})$ を通る`,
      q: over ? '2回目に駅を出たバスの式は、どれ？' : '帰りのバスの式は、どれ？',
      ng: [over ? [`$y=${lin(w, Q(0))}$`, 'それは、1回目のバスの式だよ'] : [`$y=${lin(pt.a, d)}$`, `公園を出るのは $x=0$ ではなく、$${N(pt.x0)}$ 分後だよ`]],
      why: whySpeed(cB, target, pt.a, !over, '駅'),
      keep: { marks: [] },
      noDom: true,
    });
    const E = new LinEq(lin(v, Q(0)), lin(pt.a, pt.b));
    b.add([eq(`#a{${lin(v, Q(0))}}`, `#d{${lin(pt.a, pt.b)}}`)], {
      label: '交点を式にする',
      goal: 'A さんとバスの $y$ が、等しくなる時を求める',
      desc: `${word}時は、2つの $y$ が同じ`,
      quiz: chooseVal('方程式は、どれ？', `$${lin(v, Q(0))}=${lin(pt.a, pt.b)}$`, [
        [`$${lin(v, Q(0))}=${N(d)}$`, 'それは、A さんが公園に着く時の式だよ'],
        [`$${lin(v, Q(0))}=${lin(w, Q(0))}$`, 'それは、1回目のバスと並ぶ時の式だよ'],
        [`$${lin(pt.a, pt.b)}=0$`, 'それは、バスが駅にいる時の式だよ'],
      ]),
      why: why('なぜ、＝ でむすぶの？', '$y$ は「駅からの道のり」。同じ時刻に $y$ が等しければ、同じ場所にいる。', [{ fig: F.D.at(F.look(qnum(x), { now: ['A', 'B'], marks: [M] })), note: '交点では、A さんとバスの高さが同じ' }]),
      fig: F.D.at(F.look(qnum(x), { marks: [mk(x, y, { xt: '"？"', yt: null, hot: true, id: 'ans' })] })),
      fresh: true,
    });
    solveX(b, E, { label: `${word}時刻を求める`, goal: '方程式を解いて、$x$（時刻）を求める', done: F.D.at(F.look(qnum(x), { marks: [mk(x, y, { hot: true, id: 'ans' })] })) });
    const tr = qsub(x, pt.x0);
    return b.done({
      answer: `**$${N(x)}$ 分後**${secNote(x)}（駅から $${N(y)}$ m の所）`,
      check: over ? `バスは $${N(tr)}$ 分走って $${N(w)}×${N(tr)}=${N(y)}$ m。A さんは $${N(v)}×${N(x)}=${N(y)}$ m。同じ場所！` : `折り返したバスは $${N(tr)}$ 分走って、駅から $${N(d)}-${N(w)}×${N(tr)}=${N(y)}$ m。A さんは $${N(v)}×${N(x)}=${N(y)}$ m。同じ場所！`,
      doneGoal: 'ダイヤグラムが読めた！',
    });
  },
};
export const busMod = withUnit(busBase);

/* ---- gap ---- */

export interface Gap {
  va: Rat;
  t: Rat;
  vb: Rat;
  q: Rat;
  askX: boolean;
}
const gapBase: Mod<Gap> = {
  kind: {
    k: 'gap',
    name: '2人の間の道のり',
    group: '速さとグラフ',
    sub: 'はなれて、ちぢまるグラフ',
    form: 'A は家を分速 {0} m で出発。\nB は {1} 分後に、分速 {2} m で追いかける。\n{a}\n時間（分）か道のり（m）：{3}',
    f: [speedF('A の分速'), { name: '出発のずれ', ops: '.', size: 's' }, speedF('B の分速'), { name: '時間か道のり', ops: '.', size: 's' }],
    o: [{ name: '求めるもの', items: [{ v: 'at', t: 'その時間の、2人の間の道のり' }, { v: 'when', t: '間がその道のりになる時' }] }],
    ex: [vals('gap', [60, 10, 160, 12], ['at']), vals('gap', [80, 6, 200, 240], ['when']), vals('gap', [50, 12, 150, 600], ['when'])],
  },
  read(v) {
    const va = rSpeed(v.f[0], 'A の分速'),
      t = rNum(v.f[1], '出発のずれ', { pos: true, max: 300 }),
      vb = rSpeed(v.f[2], 'B の分速'),
      askX = rOpt(v, 0, ['at', 'when'] as const) === 'when';
    if (!lt(va, vb)) throw new UserError('B が A より速くないと、間はちぢまりません。B の分速を大きくしてください');
    const end = qdiv(qmul(vb, t), qsub(vb, va));
    if (qnum(end) > qnum(t) * 25) throw new UserError('追いつくまでが長すぎて、グラフに入りません。B の分速を大きくしてください');
    const top = qmul(va, t);
    const q = rNum(v.f[3], askX ? '間の道のり' : '時間', { min: 0, max: 100000 });
    if (askX && lt(top, q)) throw new UserError(`2人の間は、いちばん広がっても ${T(top)} m です。${T(top)} 以下の数にしてください`);
    if (!askX && lt(end, q)) throw new UserError(`B が A に追いつくまで（${T(end)} 分後まで）の時間にしてください`);
    return { va, t, vb, q, askX };
  },
  text: ({ va, t, vb }) => `2人の間：分速${T(va)}mを、${T(t)}分後に分速${T(vb)}mで追う`,
  ask: ({ va, t, vb, q, askX }) => ({ text: `A さんは家を出て、${mPer(va)} で進んだ。その ${mins(t)}後に、B さんが${mPer(vb)} で同じ道を追いかけた。B さんが追いつくまでの、A さんが出発してから $x$ 分後の**2人の間の道のり**を $y$ m とする。\n${askX ? `間が ${mm(q)} になるのは何分後？ すべて答えよう。` : `${mins(q)}後の、2人の間の道のりは？`}` }),
  start: () => '2人の間の道のりを、式とグラフにする',
  solve({ va, t, vb, q, askX }) {
    const end = qdiv(qmul(vb, t), qsub(vb, va)),
      top = qmul(va, t),
      far = qmul(va, end);
    const pcs = [pcOf(Q(0), Q(0), t, top), pcOf(t, top, end, Q(0))];
    const wa: Pc = { a: va, b: Q(0), x0: Q(0), x1: end },
      wb: Pc = { a: vb, b: qneg(qmul(vb, t)), x0: t, x1: end };
    const A: Who = { id: 'A', name: 'A', pen: 'a', by: byOf(qnum(va)), pcs: [wa], lane: 0 },
      B: Who = { id: 'B', name: 'B', pen: 'd', by: byOf(qnum(vb)), pcs: [wb], lane: 1 };
    const F = roadFig({
      len: qnum(far) * 1.08,
      lanes: 2,
      places: [{ name: '家', icon: 'house' }],
      who: [A, B],
      curves: [{ id: 'f', pen: 'c', pcs }],
      X: qnum(end),
      Y: qnum(top),
      yName: '2人の間"（m）"',
      wide: [top, askX ? q : yAt(pcs[pieceAt(pcs, q)], q)],
      /* 2人の間を、2つの道の間の波かっこで見せる */
      extra: (u, R) => {
        const a = qnum(va) * u,
          bb = Math.max(0, qnum(vb) * (u - qnum(t)));
        return R.X(a) - R.X(bb) > 10 ? brace('gp', R.X(bb), R.X(a), R.Y(0) + 5, '', { down: true, pen: 'c' }) : [];
      },
    });
    const b = steps();
    const c: Ctx = { ...ctxOf(b, F, 'f', pcs, ['A さんだけが進む間', 'B さんが追いかける間']), yn: '2人の間の道のり' };
    b.start([], { label: '動きをたしかめる', goal: '何を $y$ とするのかを、たしかめる', desc: '緑のしるしが、2人の間の道のり。これを $y$ とする', fig: F.D.at(F.look(qnum(t) * 0.6, { upto: { f: -1 } })) });
    const pr = (u: number, up: Record<string, number>): Look => F.look(u, { upto: up, now: ['f'] });
    b.add([ctr(`y=${lin(va, Q(0))}\u3000(${dom(pcs[0])})`)], {
      label: 'A さんだけが進む間の式',
      goal: 'B さんが出発するまでの、間の道のりを式にする',
      desc: `B さんは、まだ家にいる。間は1分に $${N(va)}$ m ずつ広がる`,
      quiz: chooseVal(`$${dom(pcs[0])}$ の間、$y$ を表す式は？`, `$y=${lin(va, Q(0))}$`, [
        [`$y=${lin(qsub(vb, va), Q(0))}$`, 'B さんは、まだ動いていないよ'],
        [`$y=${lin(vb, Q(0))}$`, 'それは B さんの速さ。B さんは、まだ家にいるよ'],
        [`$y=${N(top)}$`, 'A さんは進んでいるから、間は変わっていくよ'],
      ]),
      why: whySlope(c, 0, { title: 'この傾きは、何を表しているの？', rule: '傾きは「1分で、2人の間がどれだけ変わるか」。いまは、A さんの速さと同じ。', note: (u, d) => `$${u}$ 分で $${d}$ m。1分あたり $${N(va)}$ m ずつ広がる`, warn: 'いつでも「傾き＝速さ」ではないよ。$y$ が何を表しているかを見よう。' }),
      ...F.D.run(0, qnum(t), (u) => pr(u, { f: u }), 1900),
    });
    const dv = qsub(vb, va);
    lineThrough(c, 1, {
      label: '追いかける間の式',
      goal: 'B さんが追いかける間の、2人の間を式にする',
      aDesc: `B さんのほうが速いので、間は1分に $${N(vb)}-${N(va)}=${N(dv)}$ m ずつちぢまる。傾きは $${N(pcs[1].a)}$`,
      pDesc: `B さんが出発する $${N(t)}$ 分後に、間は $${N(va)}×${N(t)}=${N(top)}$ m。いちばん広がっている`,
      q: 'B さんが追いかける間の式は、どれ？',
      ng: [[`$y=${lin(qneg(vb), qadd(top, qmul(vb, t)))}$`, 'A さんも進んでいるよ。1分に、いくつずつちぢまるかな']],
      why: why('なぜ、速さの差でちぢまるの？', '1分たつと、B さんも A さんも進む。ちぢまるのは、その差だけ。', [
        { play: [0, 0.4, 0.8].map((k) => F.D.at(pr(qnum(t) + (qnum(end) - qnum(t)) * k, {}))), ms: 1200, note: `B さんは $${N(vb)}$ m 進むけれど、A さんも $${N(va)}$ m 進む。差は $${N(dv)}$ m` },
      ], '折れ目は、B さんが出発した時。ここから、変わり方が変わる。'),
    });
    if (askX) {
      const h = useWhen(c, q, { goal: `$y=${N(q)}$ となる $x$ を求める` });
      const xs = h.xs;
      return b.done({
        answer: xs.map((x) => `**$${N(x)}$ 分後**${secNote(x)}`).join('と、'),
        check: xs
          .map((x) => (le(x, t) ? `$${N(x)}$ 分後は、A さんだけが $${N(qmul(va, x))}$ m 進んだ所` : `$${N(x)}$ 分後は、A さん $${N(qmul(va, x))}$ m、B さん $${N(qmul(vb, qsub(x, t)))}$ m で、差は $${N(q)}$ m`))
          .join('。') + '。',
        doneGoal: '間の道のりが読めた！',
      });
    }
    const y = useAt(c, q, { goal: `$x=${N(q)}$ を入れて、間の道のりを求める` });
    const i = pieceAt(pcs, q);
    return b.done({
      answer: `**$${N(y)}$ m**`,
      check: i === 0 ? checkFrom(c, q) : `$${N(q)}$ 分後、A さんは $${N(va)}×${N(q)}=${N(qmul(va, q))}$ m、B さんは $${N(vb)}×${N(qsub(q, t))}=${N(qmul(vb, qsub(q, t)))}$ m の所。差は $${N(y)}$ m！`,
      doneGoal: '間の道のりが読めた！',
    });
  },
};
export const gapMod = withUnit(gapBase);

/* ---- まとめの動かす図 ---- */

/** 15分歩いて休み、もどってくる人。時刻 t の図 */
export function tripLab(): { scene(t: number): Scene; say(t: number): string } {
  const ts = [0, 10, 15, 25].map((x) => Q(x)),
    ds = [0, 600, 600, 0].map((x) => Q(x));
  const p: Trip = { ts, ds, pcs: ts.slice(1).map((x, i) => pcOf(ts[i], ds[i], x, ds[i + 1])) };
  const F = tripFig(p);
  return {
    scene: (t) => F.D.at(F.look(t, { now: ['f'], hot: [`f${t < 10 ? 0 : t < 15 ? 1 : 2}`] })),
    say: (t) => `$${N(Q(t))}$ 分後、家から $${N(Q(Math.round(valAt(p.pcs, t))))}$ m。${t < 10 ? '線は右上がり。分速 $60$ m で、家からはなれている' : t < 15 ? '線は水平。時間だけが進んで、場所は変わらない（止まっている）' : t < 25 ? '線は右下がり。分速 $60$ m で、家へもどっている' : '家に着いた'}`,
  };
}
/** 追いつく図（まとめの「順に動く図」） */
export function chasePlay(): Scene[] {
  const A: Who = { id: 'A', name: 'A', pen: 'a', by: 'walk', pcs: [{ a: Q(60), b: Q(0), x0: Q(0), x1: Q(22) }], lane: 0 },
    B: Who = { id: 'B', name: 'B', pen: 'd', by: 'bike', pcs: [{ a: Q(160), b: Q(-1600), x0: Q(10), x1: Q(22) }], lane: 1 };
  const F = roadFig({ len: 2400, lanes: 2, places: home, who: [A, B], X: 22, Y: 1920, wide: [Q(2400)] });
  return [5, 10, 13, 16].map((t) => F.D.at(F.look(t, { now: ['A', ...(t > 10 ? ['B'] : [])], marks: t === 16 ? [mk(Q(16), Q(960), { hot: true })] : [], alt: '2人の場所と、グラフの2つの点が近づいて、重なる' })));
}
