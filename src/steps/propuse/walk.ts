/* 進むようすのグラフ。
 *   walk   … □分後の2人の差（たての差）　gap … 差が□m になる時間　arrive … 着く時間の差・残りの道のり・式と変域
 *   read   … グラフの通る点から読む　wave … P波とS波（よこの差＝初期微動継続時間）　alert … 緊急地震速報
 *
 * 図は1つ：左に「道」をたてに置き、右のグラフと高さをそろえる。2人が道をのぼると、同じ高さで、グラフの点も動く。
 * だから、2人のはなれている長さが、そのまま「たての差」に見える。
 * 色の約束：A＝a 青、B＝d 紫、よこの差（時間）＝b だいだい、たての差（道のり）＝c 緑。 */
import { Q, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt, paper } from '../../figure/chart.ts';
import { Board, clearScale, isScaleNum } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { circ, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say, type Line } from '../../kit/line.ts';
import type { Kind, KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { about, N, num, T, tick, type Mod } from './base.ts';
import { rPos } from './places1.ts';
import { ax } from './prop.ts';

const num1 = (name: string): Kind['f'][number] => ({ name, ops: '.', size: 's' });

/** 動くもの1つ */
interface Goer {
  /** こまに書く字 */
  c: string;
  /** 文の中の名前 */
  n: string;
  v: Rat;
  pen: Pen;
}
/** 言葉のちがい（人・地震の波） */
interface Words {
  /** 時間の単位・道のりの単位（記法と文字） */
  tu: string;
  du: string;
  dm: string;
  from: string;
  to: string;
  /** y の名前（はじめの行に書く） */
  y: string;
  /** 説明の中での、y の短い名前（人は「道のり」、地震は「距離」） */
  yn: string;
  x: string;
  speed: (v: string) => string;
}
const HUMAN: Words = { tu: '分', du: 'm', dm: "'m'", from: '家', to: '駅', y: '進んだ道のり', yn: '道のり', x: '出発してからの時間', speed: (v) => `分速 $${v}$ m` };
const WAVE: Words = { tu: '秒', du: 'km', dm: "'km'", from: '震源', to: '観測点', y: '波が進んだ距離', yn: '距離', x: '地震が起きてからの時間', speed: (v) => `秒速 $${v}$ km` };

interface GoState {
  /** こまと点の時刻。省くと、出発前 */
  t?: number;
  /** 線を、出す人（番号 → 出し方）。part は、その時刻まで */
  on?: readonly ('no' | 'part' | 'all')[];
  /** たての差（t の所）。文字は記法 */
  vd?: string;
  /** よこの差（道のり d の所） */
  hd?: { d: number; v: string; from?: number };
  /** 軸の数 [座標, 記法] */
  gx?: readonly (readonly [number, string])[];
  gy?: readonly (readonly [number, string])[];
  hot?: boolean;
  /** 速報の時刻の線 */
  bell?: { t: number; v: string };
}
const BX = { x: 112, y: 24, w: 204, h: 152 },
  HH = 214;

/** 道とグラフ */
export class Go {
  readonly B: Board;
  readonly L: number;
  readonly gs: readonly Goer[];
  readonly w: Words;
  readonly goal: boolean;
  /** goal：ゴール（駅）があるか。無ければ、線は先まで続く */
  constructor(gs: readonly Goer[], L: number, w: Words, o: { goal?: boolean; tmax?: number } = {}) {
    this.gs = gs;
    this.L = L;
    this.w = w;
    this.goal = o.goal !== false;
    const tm = o.tmax ?? Math.max(...gs.map((g) => L / num(g.v))),
      sx = tick(tm * 1.05, 6),
      sy = tick(L * 1.05, 5);
    this.B = new Board(new Plane({ x: [0, tm * 1.1], y: [0, L * 1.13], sx, sy, nx: sx, ny: sy }), BX);
  }
  pos(i: number, t: number): number {
    return Math.min(num(this.gs[i].v) * t, this.goal ? this.L : Infinity);
  }
  end(i: number): number {
    return this.L / num(this.gs[i].v);
  }
  scene(s: GoState, alt: string): Scene {
    const { B, gs, L, w } = this,
      g = B.g,
      t = s.t ?? 0,
      out: El[] = [],
      px = (d: number): number => -B.at([0, d])[1],
      lane = (i: number): number => (gs.length === 1 ? 38 : 24 + 28 * i);
    const y0 = px(0),
      y1 = px(L);
    /* 道 */
    gs.forEach((_, i) => out.push(boxAt(`road${i}`, lane(i) - 5, y1, 10, y0 - y1, { pen: 'g', fill: 0.12, line: false, enter: 'none' })));
    out.push(txt('from', at(38, y0 + 21), w.from, { pen: 'g', size: 13, bold: true }), txt('to', at(38, y1 - 18), w.to, { pen: 'g', size: 13, bold: true }));
    out.push(seg('goal', at(12, y1), at(BX.x + BX.w, y1), { pen: 'g', dash: true, w: 1.3, o: this.goal ? 0.9 : 0, enter: 'none' }));
    const on: El[] = [];
    gs.forEach((q, i) => {
      const st = s.on?.[i] ?? 'no',
        v = num(q.v),
        e = this.goal ? this.end(i) : Math.min(g.x1, g.y1 / v),
        d = Math.min(this.pos(i, t), g.y1),
        /* 図の外まで進んだもの。ふちに置くと、線からはなれた、うその点になるので、出さない */
        off = !this.goal && this.pos(i, t) > g.y1 * 1.0001;
      if (st !== 'no') {
        const to = st === 'all' ? e : Math.min(t, e);
        on.push(...(to > 0 ? g.line(`l${i}`, v, 0, { from: 0, to, pen: q.pen, w: 3 }) : []));
        /* 線の名前は、線の先に書く。2本の先が近いときは、左右に分ける */
        if (st === 'all') {
          const o = gs.length > 1 ? Math.min(g.x1, this.goal ? this.end(1 - i) : g.y1 / num(gs[1 - i].v)) : -99,
            near = Math.abs(o - e) * B.kx < 26,
            side = near ? (e < o ? -1 : e > o ? 1 : 0) : 0,
            /* 2本とも右のふちまで行くときは、高さでくらべて、上下に分ける */
            u = gs.length > 1 ? num(gs[1 - i].v) : 0,
            gap = e === o ? Math.abs(px(v * e) - px(u * e)) : 99,
            down = gap < 20 && v < u ? 20 - gap : 0;
          out.push(txt(`ln${i}`, at(B.at([e, 0])[0] + side * 9, px(Math.min(v * e, g.y1)) - 11 + down), `"${q.c}"`, { pen: q.pen, size: 14.5, bold: true }));
        }
        /* こまと点を、同じ高さの点線で結ぶ */
        if (t > 0 && !off) {
          out.push(seg(`cn${i}`, at(lane(i) + 10, px(d)), B.at([t, d]), { pen: q.pen, dash: true, w: 1.2, o: 0.7, enter: 'fade' }));
          on.push(...g.pt(`pt${i}`, [t, d], undefined, { pen: q.pen, r: 5 }));
        }
      }
      if (!off) out.push(circ(`tk${i}`, at(lane(i), px(d)), 10, { pen: q.pen, fill: 0.95, w: 1.5, enter: 'none' }), txt(`tn${i}`, at(lane(i), px(d)), `"${q.c}"`, { size: 12.5, bold: true, pen: 'k', box: true, enter: 'none' }));
    });
    if (s.vd !== undefined && gs.length > 1) {
      const a = this.pos(0, t),
        b = this.pos(1, t),
        far = B.at([t, 0])[0] > 262;
      on.push(seg('vd', [t, Math.min(a, b)], [t, Math.max(a, b)], { pen: 'c', w: 4.5, ...(s.hot ? { hot: true } : {}) }));
      /* 道の上でも、はなれている長さを同じ色で示す */
      const wide = Math.abs(px(a) - px(b)) > 20;
      if (!s.gy?.length) out.push(seg('vr', at(74, px(a)), at(74, px(b)), { pen: 'c', w: wide ? 3 : 5, ...(wide ? { ends: '<>' as const } : {}) }));
      if (s.vd) out.push(txt('vdt', at(B.at([t, 0])[0] + (far ? -8 : 8), px((a + b) / 2)), s.vd, { pen: 'c', size: 15, bold: true, anchor: far ? 'r' : 'l', box: true }));
    }
    if (s.hd) {
      const e = gs.map((q) => s.hd!.d / num(q.v)),
        [a, b] = s.hd.from !== undefined ? [s.hd.from, e[0]] : [Math.min(...e), Math.max(...e)];
      on.push(seg('hd', [a, s.hd.d], [b, s.hd.d], { pen: 'b', w: 4.5, ...(s.hot ? { hot: true } : {}) }));
      if (s.hd.v) out.push(txt('hdt', at((B.at([a, 0])[0] + B.at([b, 0])[0]) / 2, px(s.hd.d) + (px(s.hd.d) > y0 - 26 ? -14 : 15)), s.hd.v, { pen: 'b', size: 15, bold: true, box: true }));
    }
    if (s.bell) on.push(...g.vert('bell', s.bell.t, { pen: 'e', dash: true, w: 1.8 }), ...g.guide('bg', [s.bell.t, 0], { x: s.bell.v, px: 'e' }));
    (s.gx ?? []).forEach(([v, m], i) => on.push(...g.guide(`gx${i}`, [v, Math.min(L, Math.max(...gs.map((_, k) => this.pos(k, v))))], { x: m, px: 'b' })));
    /* 軸の数が近いときは、重ならないように上下にひろげる */
    const gy = (s.gy ?? []).map(([v, m], i) => ({ i, m, y: px(v) })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < gy.length; i++) {
      /* 分数は、2段で高いので、広めにはなす */
      const lack = ((gy[i].m + gy[i - 1].m).includes('[') ? 29 : 17) - (gy[i].y - gy[i - 1].y);
      if (lack > 0) {
        gy[i].y += lack / 2;
        gy[i - 1].y -= lack / 2;
      }
    }
    gy.forEach(({ i, m, y }) => out.push(txt(`gy${i}`, at(BX.x - 6, y), m, { pen: 'c', size: 13.5, bold: true, box: true, anchor: 'r' })));
    const base = B.base().map((e) => (e.k === 'txt' && e.id === 'axxn' ? { ...e, v: `x（${w.tu}）`, dx: 10, dy: 29, size: 13.5, anchor: 'r' as const } : e.k === 'txt' && e.id === 'axyn' ? { ...e, v: `y（${w.dm}）`, dx: 4, dy: -14, size: 13.5, anchor: 'c' as const } : e));
    return paper(clearScale([...base, ...B.put(on), ...out]), HH, alt, isScaleNum);
  }
}
const mul = (v: Rat, t: Rat): Rat => qmul(v, t);

/** たての差・よこの差の説明 */
export function whyDiff(G: Go, t: number, which: 'v' | 'h'): Why {
  const d = Math.min(G.L, Math.min(G.pos(0, t), G.pos(1, t))) || G.L / 2,
    on = ['all', 'all'] as const,
    { w } = G;
  return which === 'v'
    ? why('グラフの「たての差」は、何を表す？', `たては${w.yn}（${w.du}）。だから、**同じ時間での、2つの点の高さのちがい**が、はなれている${w.yn}。`, [
        { play: [0.35, 0.7, 1].map((k) => G.scene({ t: t * k, on, vd: '' }, '同じ時間に、道の上とグラフの上で、同じ長さだけはなれている')), note: '左の道でのはなれ方と、グラフのたての差は、いつも同じ長さ', ms: 1200 },
      ], `よこの差は「時間」の差。${w.yn}を聞かれたら、たてを見よう。`)
    : why('グラフの「よこの差」は、何を表す？', `よこは時間（${w.tu}）。だから、**同じ高さ（同じ場所）での、2つの点のはなれ方**が、着く時間の差。`, [
        { play: [0.4, 0.7, 1].map((k) => G.scene({ on, hd: { d: d * k, v: '' } }, '同じ場所に着く時間の差')), note: '高さをそろえて、左右に見くらべる。遠い場所ほど、差がひらく', ms: 1200 },
      ], `たての差は「${w.yn}」の差。時間を聞かれたら、よこを見よう。`);
}

/** はじめの行 */
function begin(b: Builder, G: Go, goal: string, desc: string, st: GoState = {}): void {
  const { w } = G;
  b.start([say(`$#b{x}$ … ${w.x}（${w.tu}）`), say(`$#c{y}$ … ${w.y}（${w.du}）`)], { label: '2つの量を見つける', goal, desc, fig: G.scene(st, st.on ? '2人の進むようすのグラフ' : `${w.from}から${w.to}への道と、まだ何も無いグラフ`) });
}
/** 1つずつ、式を作る */
function rules(b: Builder, G: Go): void {
  const { gs, w } = G;
  gs.forEach((q, i) => {
    const on = gs.map((_, k) => (k < i ? 'all' : k === i ? 'part' : 'no')) as ('no' | 'part' | 'all')[],
      full = gs.map((_, k) => (k <= i ? 'all' : 'no')) as ('no' | 'part' | 'all')[],
      e = G.goal ? G.end(i) : Math.min(G.B.g.x1, G.B.g.y1 / num(q.v)) * 0.94,
      v = N(q.v),
      other = gs[1 - i];
    b.group({
      label: `${q.c} の式をつくる`,
      goal: `${q.n}の、$x$ と $y$ の関係を式にする`,
      desc: `${q.n}は${w.speed(v)} だから、$y=${ax(q.v, 'x', false)}$`,
      quiz: chooseVal(`${q.n}の $y$ を、$x$ の式で表すと？`, `$y=${ax(q.v, 'x', false)}$`, [
        [`$y=[${v}/x]$`, `${w.yn}は「速さ×時間」。時間がたつほど、${w.yn}はふえるよ`],
        [`$y=[x/${v}]$`, `$x$ ${w.tu}間に進む${w.yn}は、1${w.tu}間に進む${w.yn}の $x$ 倍だよ`],
        [`$y=x+${v}$`, 'たし算ではなく、「速さ×時間」だよ'],
        ...(other ? [[`$y=${ax(other.v, 'x', false)}$`, `それは、${other.n}の速さだよ`] as [string, string]] : []),
      ]),
    });
    if (!i) b.step(ctr(`#c{"${w.yn}"}="速さ"×#b{"時間"}`), { label: 'ことばの式', desc: `${w.yn}は、速さ×時間で求められる`, fresh: true });
    b.step(eq('#c{y}', `#${q.pen}{${ax(q.v, 'x', false)}}`), {
      label: '数と文字を入れる',
      desc: `速さが $${v}$、時間が $x$。${q.n}のグラフは、原点を通る直線になる`,
      fresh: true,
      fig: G.scene({ t: e, on: full }, `${q.n}のグラフ。原点を通る直線`),
      tween: (t) => G.scene({ t: e * t, on: t === 1 ? full : on }, `${q.n}が進む`),
      ms: 2200,
      ...(i === 0
        ? {
            why: why('なぜ、直線のグラフになるの？', `**いつも同じ速さ**で進むから。1${w.tu}ごとに、$${v}$ ${w.du} ずつ高くなる。`, [
              { lines: [1, 2, 3].map((k) => ctr(`x=${k}" のとき "y=${v}×${k}=${N(mul(q.v, Q(k)))}`)), note: '$y=ax$ の形なので、比例。グラフは、原点を通る直線' },
            ]),
          }
        : {
            why: why('線のかたむきが急なのは、どちら？', '**速いほうの線が、急になる**。同じ時間で、高い所まで行くから。', [
              { fig: G.scene({ t: Math.min(...gs.map((_, k) => (G.goal ? G.end(k) : e))) * 0.6, on: ['all', 'all'], vd: '' }, '同じ時間で、速いほうが高い所にいる'), note: `同じ時間なら、${num(gs[0].v) > num(gs[1].v) ? gs[0].n : gs[1].n}のほうが高い所にいる` },
            ]),
          }),
    });
  });
}
const D2: ('no' | 'part' | 'all')[] = ['all', 'all'];
/** 時刻 t まで、2人が同時に進む動き */
const goTo = (G: Go, t: number, st: GoState, alt: string): { fig: Scene; tween: (k: number) => Scene; ms: number } => ({
  fig: G.scene({ ...st, t }, alt),
  tween: (k) => (k === 1 ? G.scene({ ...st, t }, alt) : G.scene({ t: t * k, on: D2 }, '2人が同時に進む')),
  ms: 2600,
});

interface W2 {
  k: string;
  A: Rat;
  B: Rat;
  L: Rat;
  q: Rat;
  o: string;
  /** read：グラフの通る点 */
  pts?: [[Rat, Rat], [Rat, Rat]];
}
const goers = (p: W2): Goer[] => [
  { c: 'A', n: 'A さん', v: p.A, pen: 'a' },
  { c: 'B', n: 'B さん', v: p.B, pen: 'd' },
];
const NG_SAME = '2人の速さが同じだと、いつもならんで進むので、差が出ません。ちがう速さにしてください';
function check2(A: Rat, B: Rat, L?: Rat): void {
  if (num(A) === num(B)) throw new UserError(NG_SAME);
  const k = num(A) / num(B);
  if (k > 12 || k < 1 / 12) throw new UserError('2人の速さのちがいが大きすぎて、1つのグラフにかけません。速さを近づけてください');
  if (L && (qdiv(L, A).d > 200 || qdiv(L, B).d > 200)) throw new UserError('着く時間が、とても細かい分数になります。道のりか速さを、きりのよい数にしてください');
}

/** 道のりの差：t 分後 */
function solveVd(b: Builder, p: W2, G: Go): { ans: Rat; check: string } {
  const { q: t, L } = p,
    gs = G.gs,
    tv = num(t),
    ends = gs.map((g) => qdiv(L, g.v)),
    done = gs.map((_, i) => G.goal && num(ends[i]) < tv),
    ys = gs.map((g, i) => (done[i] ? L : mul(g.v, t))),
    hi = num(ys[0]) >= num(ys[1]) ? 0 : 1,
    d = qsub(ys[hi], ys[1 - hi]),
    ts = N(t);
  b.add(say(`$x=${ts}$ の所の、**たての差**を見る`), {
    label: '差をグラフで見つける',
    goal: `$${ts}$ 分後の2人の差が、グラフのどこかを決める`,
    desc: `$x=${ts}$ で、2つの点の高さをくらべる。たては道のりだから、たての差が、2人のはなれている道のり`,
    fresh: true,
    ...goTo(G, tv, { on: D2, vd: '"？"', gx: [[tv, ts]], hot: true }, `${T(ts)}分後の2人の位置と、たての差`),
    why: whyDiff(G, tv, 'v'),
    quiz: choose(`$${ts}$ 分後の2人の差は、グラフのどこ？`, `$x=${ts}$ の所の、たての差`, [
      [`$y=${ts}$ の所の、よこの差`, `$${ts}$ 分は時間だから、$x$ の値だよ`],
      ['2つの線の、よこの差', 'よこ（$x$）は時間。道のりの差は、どちらの向きかな'],
      ['2つの線の、長さの差', '長さではなく、同じ時間での高さをくらべよう'],
    ]),
  });
  b.group({
    label: '2人の道のりを求める',
    goal: `$x=${ts}$ のときの、それぞれの $y$ を求める`,
    desc: `A さんは $${N(ys[0])}$ m、B さんは $${N(ys[1])}$ m の所にいる`,
  });
  gs.forEach((g, i) => {
    if (done[i]) {
      b.step(ctr(`#${g.pen}{"${g.c}"}："${G.w.to}に着いている"（y=${N(L)}）`), {
        label: `${g.c} は着いている`,
        desc: `${g.n}は $${N(ends[i])}$ 分で駅に着く。$x=${ts}$ は変域の外なので、式には入れられない`,
        fresh: true,
        why: why('式に入れてはいけないの？', `式に入れると $${N(g.v)}×${ts}=${N(mul(g.v, t))}$。駅までの $${N(L)}$ m をこえてしまう。`, [{ fig: G.scene({ t: tv, on: D2, gx: [[num(ends[i]), N(ends[i])]] }, `${g.n}の線は、駅に着いた所で終わる`), note: `${g.n}の式が使えるのは、$0≦x≦${N(ends[i])}$ だけ` }], 'グラフの線が終わった先を、式で読まないようにしよう。'),
      });
    } else b.step(eq(`#${g.pen}{y}`, `${N(g.v)}×${ts}=#${g.pen}{${N(ys[i])}}`), { label: `${g.c} の道のり`, desc: `${g.n}の式の $x$ に $${ts}$ を入れる`, fresh: true, fig: G.scene({ t: tv, on: D2, vd: '"？"', gx: [[tv, ts]], gy: gs.slice(0, i + 1).map((_, k) => [num(ys[k]), N(ys[k])] as const) }, `${g.n}は ${T(N(ys[i]))} m の所`) });
  });
  b.add(ctr(`#${gs[hi].pen}{${N(ys[hi])}}-#${gs[1 - hi].pen}{${N(ys[1 - hi])}}=#c{${N(d)}}`), {
    label: '差を求める',
    goal: 'たての差を計算する',
    desc: `大きいほうから、小さいほうをひく。2人の差は $${N(d)}$ m`,
    fresh: true,
    fig: G.scene({ t: tv, on: D2, vd: `${N(d)}'m'`, gx: [[tv, ts]], hot: true }, `たての差は ${T(N(d))} m`),
    quiz: chooseVal('2人の差は、何 m？', `$${N(d)}'m'$`, [
      done.some(Boolean) && [`$${N(absR(qsub(mul(p.A, t), mul(p.B, t))))}'m'$`, '先に駅に着いた人は、もう進まないよ'],
      [`$${N(qsub(mul(p.A, t), Q(0)))}'m'$`, 'それは、A さんが進んだ道のりだよ'],
      [`$${N(mul(p.B, t))}'m'$`, 'それは、B さんが進んだ道のりだよ'],
      [`$${N(absR(qsub(p.A, p.B)))}'m'$`, `それは、1分間にひらく差だよ。$${ts}$ 分では？`],
    ]),
    why: why('ひき算の順は、どうするの？', '**大きいほう − 小さいほう**。はなれている長さなので、負の数にはならない。', [{ lines: ctr(`${N(ys[hi])}-${N(ys[1 - hi])}=${N(d)}`), note: `${gs[hi].n}のほうが、先にいる` }]),
  });
  const s = absR(qsub(p.A, p.B));
  return { ans: d, check: done.some(Boolean) ? `あとの人の残りは $${N(L)}-${N(ys[1 - hi])}=${N(d)}$ m。先の人は駅にいるので、これが2人の差になる！` : `1分間に $${N(s)}$ m ずつ差がひらく。$${N(s)}×${ts}=${N(d)}$ m で、同じ答え！` };
}
const absR = (q: Rat): Rat => (q.n < 0 ? Q(-q.n, q.d) : q);

/** 時間の差：d m の所 */
function solveHd(b: Builder, G: Go, d: Rat, place: string, what: string): { ans: Rat; ts: Rat[]; check: string } {
  const gs = G.gs,
    { w } = G,
    ds = N(d),
    ts = gs.map((g) => qdiv(d, g.v)),
    late = num(ts[0]) >= num(ts[1]) ? 0 : 1,
    r = qsub(ts[late], ts[1 - late]);
  b.add(say(`$y=${ds}$ の高さの、**よこの差**を見る`), {
    label: '差をグラフで見つける',
    goal: `${what}が、グラフのどこかを決める`,
    desc: `${place}は $y=${ds}$。その高さで、2つの線を左右にくらべる。よこは時間だから、よこの差が時間の差`,
    fresh: true,
    fig: G.scene({ on: D2, hd: { d: num(d), v: '"？"' }, gy: [[num(d), ds]], hot: true }, `y＝${T(ds)} の高さでの、よこの差`),
    why: whyDiff(G, num(ts[1 - late]), 'h'),
    quiz: choose(`${what}は、グラフのどこ？`, `$y=${ds}$ の高さの、よこの差`, [
      [`$x=${ds}$ の所の、たての差`, `$${ds}$ ${w.du} は${w.yn}だから、$y$ の値だよ`],
      ['2つの線の、たての差', `たて（$y$）は${w.yn}。時間の差は、どちらの向きかな`],
      ['2つの線の、かたむきの差', '線のかたむきは、速さを表しているよ'],
    ]),
  });
  b.group({ label: 'それぞれの時間を求める', goal: `$y=${ds}$ になる $x$ を、それぞれ求める`, desc: `${gs[0].n}は $${N(ts[0])}$ ${w.tu}、${gs[1].n}は $${N(ts[1])}$ ${w.tu}`, quiz: chooseVal(`${gs[0].n}の時間を求める式は？`, `$${ds}=${ax(gs[0].v, 'x', false)}$`, [[`$y=${N(gs[0].v)}×${ds}$`, `$${ds}$ ${w.du} は${w.yn}だから、$y$ の所に入れるよ`], [`$${ds}=${ax(gs[1].v, 'x', false)}$`, `それは、${gs[1].n}の式だよ`]]) });
  gs.forEach((g, i) => {
    b.step(eq(`#c{${ds}}`, `#${g.pen}{${ax(g.v, 'x', false)}}`), { label: `${g.c} の式に代入する`, desc: `${g.n}の式の $y$ に $${ds}$ を入れる`, fresh: true });
    b.step(eq('#b{x}', `${ds}÷${N(g.v)}=#b{${N(ts[i])}}`), { label: `${g.c} の時間`, desc: `${g.n}は $${N(ts[i])}$ ${w.tu}後に、${place}に着く`, fig: G.scene({ on: D2, hd: { d: num(d), v: '"？"' }, gy: [[num(d), ds]], gx: gs.slice(0, i + 1).map((_, k) => [num(ts[k]), N(ts[k])] as const) }, `${g.n}は ${T(N(ts[i]))}${w.tu}`) });
  });
  b.add(ctr(`${N(ts[late])}-${N(ts[1 - late])}=#b{${N(r)}}`), {
    label: '差を求める',
    goal: 'よこの差を計算する',
    desc: `おそいほうの時間から、早いほうの時間をひく。差は $${N(r)}$ ${w.tu}`,
    fresh: true,
    fig: G.scene({ t: num(ts[late]), on: D2, hd: { d: num(d), v: `${N(r)}${w.tu}` }, gy: [[num(d), ds]], hot: true }, `よこの差は ${T(N(r))}${w.tu}`),
    quiz: chooseVal('時間の差は、いくつ？', `$${N(r)}${w.tu}$`, [
      [`$${N(ts[late])}${w.tu}$`, `それは、${gs[late].n}がかかる時間だよ`],
      [`$${N(ts[1 - late])}${w.tu}$`, `それは、${gs[1 - late].n}がかかる時間だよ`],
      [`$${N(qdiv(d, absR(qsub(gs[0].v, gs[1].v))))}${w.tu}$`, '速さの差でわっても、時間の差にはならないよ。それぞれの時間を求めよう'],
      [`$${N(qsub(ts[0], qmul(ts[1], Q(-1))))}${w.tu}$`, 'たすのではなく、おそいほうから早いほうをひくよ'],
    ]),
  });
  return { ans: r, ts, check: `${gs[late].n}が $${N(r)}$ ${w.tu}で進むのは $${N(gs[late].v)}×${N(r)}=${N(mul(gs[late].v, r))}$ ${w.du}。${gs[1 - late].n}が着いたときの残り $${ds}-${N(mul(gs[late].v, ts[1 - late]))}=${N(mul(gs[late].v, r))}$ ${w.du} と同じ！` };
}

const story = (p: W2): string => `$${N(p.L)}$ m はなれた駅へ、A さんは分速 $${N(p.A)}$ m、B さんは分速 $${N(p.B)}$ m で、家を同時に出発した。`;
const F3 = [num1('A の分速'), num1('B の分速'), num1('駅までの道のり')];
const r3 = (v: Vals, k: Kind): { A: Rat; B: Rat; L: Rat } => {
  const [A, B, L] = [rPos(v, 0, k, { max: 9999 }), rPos(v, 1, k, { max: 9999 }), rPos(v, 2, k)];
  check2(A, B, L);
  return { A, B, L };
};
const HEAD = '{2} m はなれた駅へ、同時に出発。\nA は分速 {0} m、B は分速 {1} m。\n';

/* ---- walk ---- */
const walkK: Kind = {
  k: 'walk',
  name: '2人の差',
  group: '進むようす',
  sub: '□分後に何 m はなれているか',
  form: `${HEAD}{3} 分後の、2人の差は何 m？`,
  f: [...F3, num1('出発してからの時間')],
  ex: [vals('walk', [80, 60, 1200, 9]), vals('walk', [200, 80, 1600, 5]), vals('walk', [75, 60, 900, 13])],
};
const walkM: Mod<W2> = {
  kind: walkK,
  read: (v) => ({ k: 'walk', ...r3(v, walkK), q: rPos(v, 3, walkK, { max: 9999 }), o: '' }),
  text: (p) => `分速${T(N(p.A))} m の A と ${T(N(p.B))} m の B、${T(N(p.q))}分後の差`,
  ask: (p) => ({ text: `${story(p)}\n出発して $${N(p.q)}$ 分後、2人は何 m はなれているだろう。` }),
  start: (p) => `$${N(p.q)}$ 分後の、2人の差を求める`,
  solve(p) {
    const b = steps(),
      G = new Go(goers(p), num(p.L), HUMAN, { tmax: Math.max(num(p.L) / Math.min(num(p.A), num(p.B)), Math.min(num(p.q), (1.6 * num(p.L)) / Math.min(num(p.A), num(p.B)))) });
    if (num(p.q) > (1.6 * num(p.L)) / Math.min(num(p.A), num(p.B)) || Math.min(num(p.A), num(p.B)) * num(p.q) >= num(p.L)) return bothDone(b, p, G);
    begin(b, G, `$${N(p.q)}$ 分後の、2人の差を求める`, '2人は同時に出発して、それぞれ同じ速さで進みつづける');
    rules(b, G);
    const r = solveVd(b, p, G);
    return b.done({ answer: `$${N(r.ans)}'m'$`, check: r.check, doneGoal: '2人の差が分かった！' });
  },
};
/** その時間には、2人とも着いている */
function bothDone(b: Builder, p: W2, G0: Go): KitSolution {
  const G = new Go(G0.gs, G0.L, HUMAN),
    ts = [qdiv(p.L, p.A), qdiv(p.L, p.B)],
    last = num(ts[0]) > num(ts[1]) ? ts[0] : ts[1],
    just = num(last) === num(p.q);
  begin(b, G, `$${N(p.q)}$ 分後の、2人の差を求める`, '2人は同時に出発して、それぞれ同じ速さで進みつづける');
  rules(b, G);
  b.add(ts.map((t, i) => ctr(`#${G.gs[i].pen}{"${G.gs[i].c}"}：${N(p.L)}÷${N(G.gs[i].v)}=${N(t)}"分"`)), {
    label: '着く時間をたしかめる',
    goal: '式が使える範囲（変域）を、たしかめる',
    desc: just ? `$${N(p.q)}$ 分後は、おそいほうの人が、ちょうど駅に着いた所` : `$${N(p.q)}$ 分後には、2人とも、もう駅に着いている`,
    fresh: true,
    fig: G.scene({ t: Math.max(num(ts[0]), num(ts[1])), on: D2, gx: ts.map((t) => [num(t), N(t)] as const) }, '2人とも駅に着いた'),
    why: why('なぜ、着く時間を見るの？', 'グラフは、駅に着いた所で終わり。その先の時間を式に入れると、**駅を通りすぎてしまう**。', [{ text: `A さんの式に入れると $${N(p.A)}×${N(p.q)}=${N(mul(p.A, p.q))}$ m。駅は $${N(p.L)}$ m の所なので、おかしい。` }]),
    quiz: choose(`$${N(p.q)}$ 分後、2人はどこにいる？`, '2人とも、駅に着いている', [['駅を通りすぎている', '駅に着いたら、そこで終わりだよ'], ['1人だけ、駅に着いている', 'おそいほうの人の、着く時間もたしかめよう']]),
  });
  return b.done({ answer: `$0'm'$（2人とも、駅に着いている）`, check: just ? `おそいほうが着くのが、ちょうど $${N(last)}$ 分後。2人とも駅にいるので、差は $0$！` : `おそいほうでも $${N(last)}$ 分で着く。$${N(p.q)}$ 分より前！`, doneGoal: '変域をたしかめられた！' });
}

/* ---- gap ---- */
const gapK: Kind = {
  k: 'gap',
  name: '差が□m になる時',
  group: '進むようす',
  sub: '2人の差から、時間を求める',
  form: `${HEAD}2人の差がはじめて {3} m になるのは\n何分後？`,
  f: [...F3, num1('2人の差')],
  ex: [vals('gap', [80, 60, 1200, 160]), vals('gap', [70, 100, 2100, 270]), vals('gap', [90, 60, 900, 400])],
};
const gapM: Mod<W2> = {
  kind: gapK,
  read(v) {
    const p = { k: 'gap', ...r3(v, gapK), q: rPos(v, 3, gapK), o: '' };
    if (num(p.q) > num(p.L)) throw new UserError('2人の差が、駅までの道のりより長くなっています。道のりより短い数にしてください');
    return p;
  },
  text: (p) => `分速${T(N(p.A))} m の A と ${T(N(p.B))} m の B、差が ${T(N(p.q))} m になる時間`,
  ask: (p) => ({ text: `${story(p)}\n2人の差が、はじめて $${N(p.q)}$ m になるのは、出発してから何分後だろう。` }),
  start: (p) => `差が $${N(p.q)}$ m になる時間を求める`,
  solve(p) {
    const b = steps(),
      G = new Go(goers(p), num(p.L), HUMAN),
      hi = num(p.A) > num(p.B) ? 0 : 1,
      [f, s] = [G.gs[hi], G.gs[1 - hi]],
      dv = qsub(f.v, s.v),
      tf = qdiv(p.L, f.v),
      top = qsub(p.L, mul(s.v, tf)),
      x = qdiv(p.q, dv),
      ok = num(p.q) <= num(top),
      g = N(p.q),
      t1 = num(tf);
    begin(b, G, `差が $${g}$ m になる時間を求める`, '同時に出発しても、速さがちがうので、差がだんだんひらいていく');
    rules(b, G);
    b.add(eq('#c{"たての差"}', `${ax(f.v, 'x', false)}-${ax(s.v, 'x', false)}`), {
      label: '差を式で表す',
      goal: '$x$ 分後の2人の差を、$x$ の式で表す',
      desc: `$x$ 分後のたての差は、速いほうの $y$ − おそいほうの $y$`,
      fresh: true,
      ...goTo(G, t1 * 0.55, { on: D2, vd: '' , hot: true }, '2人の差が、だんだんひらく'),
      why: whyDiff(G, t1 * 0.9, 'v'),
      quiz: chooseVal('$x$ 分後の2人の差を表す式は？', `$${ax(f.v, 'x', false)}-${ax(s.v, 'x', false)}$`, [
        [`$${ax(f.v, 'x', false)}+${ax(s.v, 'x', false)}$`, 'たすのは、反対の向きに進むとき。同じ向きだから、はなれている分は？'],
        [`$${ax(s.v, 'x', false)}-${ax(f.v, 'x', false)}$`, 'それだと負の数になるよ。先にいるのはどちら？'],
        [`$${N(f.v)}-${N(s.v)}$`, 'それは1分間にひらく差。$x$ 分間では？'],
      ]),
    });
    b.group({
      label: '方程式を解く',
      goal: `差が $${g}$ になる $x$ を求める`,
      desc: `1分間に $${N(dv)}$ m ずつひらくから、$${g}÷${N(dv)}=${N(x)}$`,
      quiz: chooseVal('1分間に、2人の差は何 m ひらく？', `$${N(dv)}'m'$`, [[`$${N(f.v)}'m'$`, 'おそいほうの人も、その間に進んでいるよ'], [`$${N(qsub(f.v, qmul(s.v, Q(-1))))}'m'$`, '同じ向きに進んでいるから、たすのではないよ'], [`$${g}'m'$`, 'それは、全部でひらいてほしい差だよ']]),
    });
    b.step(eq(`${ax(f.v, 'x', false)}-${ax(s.v, 'x', false)}`, `#c{${g}}`), { label: '式をつくる', desc: `差が $${g}$ m になるときを調べる`, fresh: true });
    b.step(eq(ax(dv, 'x', false), `#c{${g}}`), { label: '左辺をまとめる', desc: `$${N(f.v)}-${N(s.v)}=${N(dv)}$。差は、$x$ に比例してひらく` });
    b.step(eq('#b{x}', `${g}÷${N(dv)}`), { label: '両辺をわる', desc: `両辺を $${N(dv)}$ でわる` });
    b.step(eq('#b{x}', `#b{${N(x)}}`), {
      label: '計算する',
      desc: `式の上では、$${N(x)}$ 分後`,
      ...(ok ? goTo(G, num(x), { on: D2, vd: `${g}'m'`, gx: [[num(x), N(x)]], hot: true }, `${T(N(x))}分後に差が ${T(g)} m`) : {}),
      why: why('なぜ、わり算で出せるの？', `差は、**1分ごとに $${N(dv)}$ m ずつ**ひらくから。$${g}$ m が、その何回分かを数える。`, [{ lines: [1, 2, 3].map((k) => ctr(`x=${k}" のとき "${N(f.v)}×${k}-${N(s.v)}×${k}=${N(mul(dv, Q(k)))}`)), note: '差も、時間に比例している' }]),
    });
    b.add(ctr(ok ? `${N(x)}≦${N(tf)}` : `${N(x)}>${N(tf)}`), {
      label: '変域をたしかめる',
      goal: 'まだ2人とも進んでいる時間かを、たしかめる',
      desc: ok ? `速いほうの${f.n}が駅に着くのは $${N(tf)}$ 分後。それより前なので、この答えでよい` : `${f.n}は $${N(tf)}$ 分後に駅に着いて、止まる。そのときの差 $${N(top)}$ m が、いちばん大きい差`,
      fresh: true,
      ...(ok ? {} : { fig: G.scene({ t: t1, on: D2, vd: `${N(top)}'m'`, gx: [[t1, N(tf)]], hot: true }, `差がいちばん大きいのは ${T(N(tf))}分後で ${T(N(top))} m`) }),
      why: why('なぜ、着く時間をたしかめるの？', `速いほうが駅に着くと、そこから先は**差がちぢまっていく**。式は、$${N(tf)}$ 分までしか使えない。`, [{ play: [0.5, 1, (1 + G.end(1 - hi) / t1) / 2].map((k) => G.scene({ t: t1 * k, on: D2, vd: '' }, '差がひらいて、着いたあとは、ちぢまる')), note: `$${N(tf)}$ 分で、差がいちばん大きくなる`, ms: 1300 }]),
    });
    return ok
      ? b.done({ answer: `$${N(x)}分後$`, check: `$${N(x)}$ 分後、A さんは $${N(mul(p.A, x))}$ m、B さんは $${N(mul(p.B, x))}$ m。差は $${N(absR(qsub(mul(p.A, x), mul(p.B, x))))}$ m で、合っている！`, doneGoal: '時間が分かった！' })
      : b.done({ answer: `**差が $${g}$ m になることはない**（いちばん大きくて $${N(top)}$ m）`, check: `${f.n}が着く $${N(tf)}$ 分後に、${s.n}は $${N(mul(s.v, tf))}$ m の所。差は $${N(top)}$ m で、これより大きくはならない`, doneGoal: '変域をたしかめられた！' });
  },
};

/* ---- arrive ---- */
const arrK: Kind = {
  k: 'arrive',
  name: '着くときのようす',
  group: '進むようす',
  sub: '着く時間の差・残り・式と変域',
  form: `${HEAD}{a}`,
  f: F3,
  o: [{ name: '求めるもの', items: [{ v: 'diff', t: '着く時間の差は何分？' }, { v: 'rest', t: '1人が着いたとき、もう1人は残り何 m？' }, { v: 'rule', t: 'x 分後に y m として、式と変域は？' }] }],
  ex: [vals('arrive', [80, 60, 1200], ['diff']), vals('arrive', [100, 75, 1500], ['rest']), vals('arrive', [60, 90, 1800], ['rule'])],
};
const arrM: Mod<W2> = {
  kind: arrK,
  read: (v) => ({ k: 'arrive', ...r3(v, arrK), q: Q(1), o: rOpt(v, 0, ['diff', 'rest', 'rule'] as const) }),
  text: (p) => `${T(N(p.L))} m を分速${T(N(p.A))} m と${T(N(p.B))} m で進む2人の${p.o === 'diff' ? '着く時間の差' : p.o === 'rest' ? '残りの道のり' : '式と変域'}`,
  ask: (p) => ({
    text: `${story(p)}\n${p.o === 'diff' ? '2人が駅に着く時間は、何分ちがうだろう。' : p.o === 'rest' ? '速いほうの人が駅に着いたとき、もう1人は駅まであと何 m の所にいるだろう。' : '出発してから $x$ 分間に $y$ m 進むとして、それぞれ $y$ を $x$ の式で表し、$x$ の変域も求めよう。'}`,
  }),
  start: (p) => (p.o === 'diff' ? '駅に着く時間の差を求める' : p.o === 'rest' ? 'もう1人の、残りの道のりを求める' : '2人の式と、変域を求める'),
  solve(p) {
    const b = steps(),
      G = new Go(goers(p), num(p.L), HUMAN),
      ts = G.gs.map((g) => qdiv(p.L, g.v)),
      hi = num(p.A) > num(p.B) ? 0 : 1,
      Ls = N(p.L);
    begin(b, G, arrM.start(p), `駅は $${Ls}$ m の所。グラフでは、$y=${Ls}$ の高さになる`);
    rules(b, G);
    if (p.o === 'diff') {
      const r = solveHd(b, G, p.L, '駅', '着く時間の差');
      return b.done({ answer: `$${N(r.ans)}分$${about(r.ans, '分')}`, check: r.check, doneGoal: '着く時間の差が分かった！' });
    }
    if (p.o === 'rule') {
      G.gs.forEach((g, i) => {
        const r = `0≦x≦${N(ts[i])}`;
        b.group({
          label: `${g.c} の変域を求める`,
          goal: `${g.n}が進んでいる時間の範囲を決める`,
          desc: `${g.n}は $${N(ts[i])}$ 分で駅に着く。だから、$${r}$`,
          quiz: choose(`${g.n}の $x$ の変域は？`, `$${r}$`, [
            ['$x≧0$', '駅に着いたあとも、進みつづけるかな'],
            [`$0≦x≦${Ls}$`, `$${Ls}$ は道のり（$y$）だよ。$x$ は時間`],
            [`$0≦x≦${N(ts[1 - i])}$`, `それは、${G.gs[1 - i].n}が着く時間だよ`],
          ]),
        });
        b.step(eq(`${Ls}`, `#${g.pen}{${ax(g.v, 'x', false)}}`), { label: '着くときの式', desc: `駅に着くのは、$y=${Ls}$ になるとき`, fresh: true });
        b.step(eq('#b{x}', `${Ls}÷${N(g.v)}=#b{${N(ts[i])}}`), { label: '着く時間を求める', desc: `$${N(ts[i])}$ 分で駅に着く` });
        b.step(ctr(`0≦#b{x}≦#b{${N(ts[i])}}`), { label: '範囲を書く', desc: `出発の $0$ 分から、着く $${N(ts[i])}$ 分まで`, fresh: true, ...goTo(G, num(ts[i]), { on: D2, gx: [[num(ts[i]), N(ts[i])]] }, `${g.n}は ${T(N(ts[i]))}分で着く`), why: why('なぜ、変域を書くの？', `$y=${ax(g.v, 'x', false)}$ は、進んでいる間だけの式だから。**着いたあとの時間**には使えない。`, [{ lines: ctr(`x=${N(qmul(ts[i], Q(2)))}" のとき "y=${N(qmul(p.L, Q(2)))}`), note: `着く時間の2倍を入れると、駅の2倍も遠くへ行ってしまう。だから、$${N(ts[i])}$ 分まで` }]) });
      });
      const f = (i: number): string => `${G.gs[i].c}…$y=${ax(G.gs[i].v, 'x', false)}$（$0≦x≦${N(ts[i])}$）`;
      return b.done({ answer: `${f(0)}\n${f(1)}`, check: `A の式に $x=${N(ts[0])}$、B の式に $x=${N(ts[1])}$ を入れると、どちらも $y=${Ls}$。駅にぴったり着く！`, doneGoal: '式と変域が書けた！' });
    }
    /* rest */
    const f = G.gs[hi],
      s = G.gs[1 - hi],
      tf = ts[hi],
      y = mul(s.v, tf),
      r = qsub(p.L, y);
    b.group({
      label: '速いほうの着く時間',
      goal: '1人めが駅に着く時間を求める',
      desc: `${f.n}のほうが速い。$${Ls}÷${N(f.v)}=${N(tf)}$ 分で着く`,
      quiz: choose('先に駅に着くのは、どちら？', f.n, [[s.n, '速さをくらべよう。グラフの線が急なのは、どちらかな'], ['同時に着く', '出発は同時でも、速さがちがうよ']]),
    });
    b.step(eq(`${Ls}`, `#${f.pen}{${ax(f.v, 'x', false)}}`), { label: '着くときの式', desc: `駅に着くのは、$y=${Ls}$ になるとき`, fresh: true });
    b.step(eq('#b{x}', `${Ls}÷${N(f.v)}=#b{${N(tf)}}`), { label: '着く時間を求める', desc: `${f.n}は $${N(tf)}$ 分後に着く`, ...goTo(G, num(tf), { on: D2, gx: [[num(tf), N(tf)]] }, `${f.n}が駅に着いた`), why: whyDiff(G, num(tf), 'v') });
    b.add(eq(`#${s.pen}{y}`, `${N(s.v)}×${N(tf)}=#${s.pen}{${N(y)}}`), {
      label: 'もう1人の場所',
      goal: 'そのときの、もう1人の道のりを求める',
      desc: `${s.n}の式に、同じ時間 $x=${N(tf)}$ を入れる`,
      fresh: true,
      fig: G.scene({ t: num(tf), on: D2, gx: [[num(tf), N(tf)]], gy: [[num(y), N(y)]], vd: '"？"' }, `${s.n}は ${T(N(y))} m の所`),
      quiz: chooseVal(`${s.n}の場所を求めるとき、$x$ に入れるのは？`, `$${N(tf)}$`, [[`$${N(ts[1 - hi])}$`, `それは、${s.n}が駅に着く時間。いま知りたいのは、${f.n}が着いたとき`], [`$${Ls}$`, 'それは道のり。$x$ は時間だよ'], [`$${N(s.v)}$`, 'それは速さだよ']]),
      why: why('なぜ、同じxを入れるの？', '**同じ時こくの2人**をくらべたいから。グラフでは、たてに1本の線の上にならぶ。', [{ fig: G.scene({ t: num(tf), on: D2, vd: '' }, 'たてにならんだ2つの点'), note: `たての線 $x=${N(tf)}$ の上で、2人の高さをくらべる` }]),
    });
    b.add(ctr(`${Ls}-${N(y)}=#c{${N(r)}}`), {
      label: '残りを求める',
      goal: '駅までの、残りの道のりを求める',
      desc: `駅までの $${Ls}$ m から、進んだ $${N(y)}$ m をひく`,
      fresh: true,
      fig: G.scene({ t: num(tf), on: D2, gx: [[num(tf), N(tf)]], vd: `${N(r)}'m'`, hot: true }, `残りは ${T(N(r))} m`),
      quiz: chooseVal('残りの道のりは？', `$${N(r)}'m'$`, [[`$${N(y)}'m'$`, 'それは、もう進んだ道のりだよ'], [`$${N(absR(qsub(p.A, p.B)))}'m'$`, 'それは、1分間にひらく差だよ']]),
    });
    return b.done({ answer: `$${N(r)}'m'$`, check: `1分間に $${N(qsub(f.v, s.v))}$ m ずつひらくので、$${N(tf)}$ 分では $${N(qsub(f.v, s.v))}×${N(tf)}=${N(r)}$ m。同じ答え！`, doneGoal: '残りの道のりが分かった！' });
  },
};

/* ---- read ---- */
const readK: Kind = {
  k: 'read',
  name: 'グラフから読む',
  group: '進むようす',
  sub: '通る点から、差を求める',
  form: '2人の進むようすのグラフ。\nA は点（{0}，{1}）、B は点（{2}，{3}）を通る。\n{4} {a}',
  f: [num1('A の点の x（分）'), num1('A の点の y（m）'), num1('B の点の x（分）'), num1('B の点の y（m）'), num1('調べる数')],
  o: [{ name: '求めるもの', items: [{ v: 'v', t: '分後の、2人の差は何 m？' }, { v: 'h', t: 'm の所に着く時間の差は？' }] }],
  ex: [vals('read', [5, 400, 10, 600, 8], ['v']), vals('read', [4, 300, 6, 300, 600], ['h']), vals('read', [3, 210, 5, 500, 6], ['v'])],
  note: 'グラフの、目もりがちょうど読める点を入れる',
};
const readM: Mod<W2> = {
  kind: readK,
  read(v) {
    const n = [0, 1, 2, 3, 4].map((i) => rPos(v, i, readK)),
      A = qdiv(n[1], n[0]),
      B = qdiv(n[3], n[2]);
    if (num(A) === num(B)) throw new UserError('2つの点が、原点を通る同じ直線の上にあります。2人の速さが同じになるので、点を見直してください');
    check2(A, B);
    if (A.d > 60 || B.d > 60) throw new UserError('速さが、とても細かい分数になります。きりのよい点にしてください');
    return { k: 'read', A, B, L: Q(1), q: n[4], o: rOpt(v, 0, ['v', 'h'] as const), pts: [[n[0], n[1]], [n[2], n[3]]] };
  },
  text: (p) => `(${p.pts!.map((q) => q.map((x) => T(N(x))).join(', ')).join(') と (')}) を通る2人の、${T(N(p.q))}${p.o === 'v' ? '分後の差' : ' m に着く時間の差'}`,
  ask: (p) => ({
    text: `A さんと B さんが、同時に家を出発した。グラフは、$x$ 分後に家から $y$ m の所にいるようすを表す直線で、A は点 $(${N(p.pts![0][0])}","${N(p.pts![0][1])})$、B は点 $(${N(p.pts![1][0])}","${N(p.pts![1][1])})$ を通る。\n${p.o === 'v' ? `出発して $${N(p.q)}$ 分後、2人は何 m はなれているだろう。` : `家から $${N(p.q)}$ m の所に着く時間は、何分ちがうだろう。`}`,
  }),
  start: (p) => (p.o === 'v' ? `$${N(p.q)}$ 分後の、2人の差を求める` : `$${N(p.q)}$ m の所に着く時間の差を求める`),
  solve(p) {
    const b = steps(),
      gs = goers(p),
      pts = p.pts!,
      vmax = Math.max(num(p.A), num(p.B)),
      vmin = Math.min(num(p.A), num(p.B)),
      tm = Math.max(num(pts[0][0]), num(pts[1][0]), p.o === 'v' ? num(p.q) : num(p.q) / vmin) * 1.02,
      L = Math.max(num(pts[0][1]), num(pts[1][1]), p.o === 'v' ? vmax * num(p.q) : num(p.q)) * 1.02,
      G = new Go(gs, L, { ...HUMAN, to: '' }, { goal: false, tmax: tm });
    begin(b, G, readM.start(p), 'グラフのよこは時間、たては道のり。直線なので、2人とも同じ速さで進んでいる', { on: D2 });
    gs.forEach((g, i) => {
      const [t, d] = pts[i],
        other = pts[1 - i];
      b.group({
        label: `${g.c} の式をつくる`,
        goal: `グラフの点を読んで、${g.n}の式をつくる`,
        desc: `点 $(${N(t)}","${N(d)})$ を通るので、$a=${N(d)}÷${N(t)}=${N(g.v)}$`,
        quiz: chooseVal(`${g.n}の速さ（比例定数）を求める計算は？`, `$${N(d)}÷${N(t)}$`, [
          [`$${N(t)}÷${N(d)}$`, '速さは「道のり÷時間」。道のりは、どちらの数？'],
          [`$${N(d)}×${N(t)}$`, 'かけるのではなく、1分あたりに進む道のりを求めるよ'],
          [`$${N(other[1])}÷${N(other[0])}$`, `それは、${gs[1 - i].n}の点だよ`],
        ]),
      });
      b.step(ctr(`x=#b{${N(t)}}", "y=#c{${N(d)}}`), { label: '通る点を読む', desc: `$${N(t)}$ 分で $${N(d)}$ m 進んでいる`, fresh: true, fig: G.scene({ t: num(t), on: i ? D2 : ['all', 'no'], gx: [[num(t), N(t)]], gy: [[num(d), N(d)]] }, `${g.n}の線は、点 (${T(N(t))}, ${T(N(d))}) を通る`) });
      b.step(eq('#d{a}', `#c{${N(d)}}÷#b{${N(t)}}=#d{${N(g.v)}}`), { label: '比例定数を求める', desc: `1分間に $${N(g.v)}$ m 進む。これが ${g.n}の速さ`, fresh: true, ...(!i ? { why: why('なぜ、点を1つ読めばよいの？', 'グラフは**原点を通る直線**だから、比例。あと1つの点が分かれば、式が決まる。', [{ fig: G.scene({ t: num(t), on: ['all', 'no'] }, '原点と1つの点を通る直線'), note: `原点と $(${N(t)}","${N(d)})$ を結ぶ直線は、1本だけ` }], '目もりがちょうど読める点をえらぼう。') }
          : { why: why('比例定数は、何を表しているの？', '$x$ が1ふえると、$y$ がいくつふえるか。ここでは**1分間に進む道のり**、つまり**速さ**。', [{ lines: gs.map((h) => ctr(`#${h.pen}{"${h.c}"}"：1分間に "${N(h.v)}'m'`)), note: '比例定数が大きいほうが速く、線も急になる' }]) }) });
      b.step(eq('#c{y}', `#${g.pen}{${ax(g.v, 'x', false)}}`), { label: '式にする', desc: `${g.n}の式は $y=${ax(g.v, 'x', false)}$`, fresh: true, fig: G.scene({ on: D2 }, '2人のグラフ') });
    });
    const r = p.o === 'v' ? solveVd(b, p, G) : solveHd(b, G, p.q, `$${N(p.q)}$ m の所`, '着く時間の差');
    return b.done({ answer: p.o === 'v' ? `$${N(r.ans)}'m'$` : `$${N(r.ans)}分$${about(r.ans, '分')}`, check: r.check, doneGoal: 'グラフから、差を読めた！' });
  },
};

/* ---- wave ---- */
const waves = (P: Rat, S: Rat): Goer[] => [
  { c: 'P', n: 'P波', v: P, pen: 'a' },
  { c: 'S', n: 'S波', v: S, pen: 'd' },
];
interface Wave {
  k: string;
  P: Rat;
  S: Rat;
  q: Rat;
  o: string;
}
const waveK: Kind = {
  k: 'wave',
  name: '地震の波のグラフ',
  group: '進むようす',
  sub: 'P波とS波が着く時間の差',
  form: 'P波は秒速 {0} km、\nS波は秒速 {1} km。\n{a} {2} のとき、もう一方は？',
  f: [num1('P波の速さ'), num1('S波の速さ'), num1('分かっている数')],
  o: [{ name: '分かるもの', items: [{ v: 'd', t: '震源からの距離（km）が' }, { v: 't', t: '初期微動の時間（秒）が' }] }],
  ex: [vals('wave', [6, 3, 120], ['d']), vals('wave', [8, 4, 15], ['t']), vals('wave', [6, '3.6', 90], ['d'])],
  note: '初期微動継続時間＝S波が着く時間−P波が着く時間',
};
const waveM: Mod<Wave> = {
  kind: waveK,
  read(v) {
    const P = rPos(v, 0, waveK, { max: 99 }),
      S = rPos(v, 1, waveK, { max: 99 }),
      q = rPos(v, 2, waveK);
    if (num(P) <= num(S)) throw new UserError('P波のほうが速い波です。P波の速さを、S波の速さより大きくしてください');
    check2(P, S);
    return { k: 'wave', P, S, q, o: rOpt(v, 0, ['d', 't'] as const) };
  },
  text: (p) => `秒速${T(N(p.P))} km のP波と${T(N(p.S))} km のS波、${p.o === 'd' ? `${T(N(p.q))} km の所の時間の差` : `差が${T(N(p.q))}秒の所の距離`}`,
  ask: (p) => ({
    text: `地震が起きると、P波（秒速 $${N(p.P)}$ km）と S波（秒速 $${N(p.S)}$ km）が、震源を同時に出発する。P波が着いてからS波が着くまでの時間を、初期微動継続時間という。\n${p.o === 'd' ? `震源から $${N(p.q)}$ km の所の初期微動継続時間は、何秒だろう。` : `初期微動継続時間が $${N(p.q)}$ 秒の所は、震源から何 km だろう。`}`,
  }),
  start: (p) => (p.o === 'd' ? '初期微動継続時間を求める' : '震源からの距離を求める'),
  solve(p) {
    const b = steps(),
      gs = waves(p.P, p.S),
      /* 1 km あたりの時間の差 */
      one = qsub(qdiv(Q(1), p.S), qdiv(Q(1), p.P)),
      d = p.o === 'd' ? p.q : qdiv(p.q, one),
      G = new Go(gs, num(d), WAVE);
    begin(b, G, waveM.start(p), '2つの波は同時に出発する。速さがちがうので、着く時間に差が出る');
    rules(b, G);
    if (p.o === 'd') {
      const r = solveHd(b, G, p.q, '観測点', 'P波とS波が着く時間の差');
      return b.done({ answer: `$${N(r.ans)}秒$${about(r.ans, '秒')}`, check: r.check, doneGoal: '初期微動継続時間が分かった！' });
    }
    const qs = N(p.q);
    b.add(say(`**よこの差**が $${qs}$ 秒になる高さをさがす`), {
      label: '差をグラフで見つける',
      goal: '分かっている $${qs}$ 秒が、グラフのどこかを決める'.replace('${qs}', qs),
      desc: '初期微動継続時間は、P波とS波が着く時間の差。グラフでは、よこの差になる',
      fresh: true,
      fig: G.scene({ on: D2, hd: { d: num(d), v: `${qs}秒` }, gy: [[num(d), '"？"']], hot: true }, `よこの差が ${T(qs)}秒になる高さ`),
      why: whyDiff(G, num(d) / num(p.P), 'h'),
      quiz: choose('初期微動継続時間は、グラフのどこ？', '同じ高さでの、よこの差', [['同じ時間での、たての差', 'たては距離。時間は、よこの向きだよ'], ['S波の線の、右のはしの $x$', 'それは、地震が起きてからS波が着くまでの時間だよ']]),
    });
    const E = new LinEq(`[y/${N(p.S)}]-[y/${N(p.P)}]`.replace(/\[y\/([0-9]+)\.([0-9]+)\]/g, (_, i: string, f: string) => `[${10 ** f.length}y/${Number(i + f)}]`), qs, { v: 'y' });
    b.add(E.line(), {
      label: '方程式をつくる',
      goal: '震源からの距離を $y$ km として、式をつくる',
      desc: '「S波が着く時間」−「P波が着く時間」＝「初期微動継続時間」。時間は、距離÷速さ',
      fresh: true,
      quiz: [
        ...choose('$y$ km の所に、S波が着く時間は？', `$[y/${N(p.S)}]$ 秒`, [[`$${N(p.S)}y$ 秒`, '時間は、距離÷速さだよ'], [`$[y/${N(p.P)}]$ 秒`, 'それは、P波が着く時間だよ']]),
        ...choose('時間の差が $${qs}$ 秒になることを表す式は？'.replace('${qs}', qs), `$[y/${N(p.S)}]-[y/${N(p.P)}]=${qs}$`, [[`$[y/${N(p.P)}]-[y/${N(p.S)}]=${qs}$`, 'P波のほうが早く着くよ。この順にひくと、負の数になってしまう'], [`$${N(p.S)}y-${N(p.P)}y=${qs}$`, '時間は、距離÷速さ。かけ算ではないよ'], [`$[y/${N(p.S)}]+[y/${N(p.P)}]=${qs}$`, '知りたいのは、2つの時間の差だよ']]),
      ],
      why: why('なぜ、S波のほうからひくの？', 'S波のほうがおそく着くから。**おそいほうの時間 − 早いほうの時間**が、待っている時間になる。', [{ lines: ctr('"S波の時間"-"P波の時間"="初期微動"'), note: '小さいゆれが始まってから、大きいゆれが来るまで' }]),
    });
    E.solve(b, { quiz: false, fold: '方程式を解く', goal: '震源からの距離 $y$ を求める', fig: (done) => (done ? { fig: G.scene({ on: D2, hd: { d: num(d), v: `${qs}秒` }, gy: [[num(d), N(d)]], hot: true }, `震源から ${T(N(d))} km`) } : null) });
    return b.done({ answer: `$${N(d)}'km'$`, check: `S波は $${N(d)}÷${N(p.S)}=${N(qdiv(d, p.S))}$ 秒、P波は $${N(d)}÷${N(p.P)}=${N(qdiv(d, p.P))}$ 秒。差は $${qs}$ 秒で、合っている！`, doneGoal: '震源からの距離が分かった！' });
  },
};

/* ---- alert ---- */
const alertK: Kind = {
  k: 'alert',
  name: '緊急地震速報',
  group: '進むようす',
  sub: '速報からS波が来るまでの時間',
  form: '震源から {1} km の所。S波は秒速 {0} km。\n地震が起きて {2} 秒後に速報が出た。\nS波が来るまで、あと何秒？',
  f: [num1('S波の速さ'), num1('震源からの距離'), num1('速報が出た時間')],
  ex: [vals('alert', [4, 100, 8]), vals('alert', [3, 60, 5]), vals('alert', [4, 20, 9])],
};
const alertM: Mod<Wave> = {
  kind: alertK,
  read: (v) => {
    const S = rPos(v, 0, alertK, { max: 99 }),
      d = rPos(v, 1, alertK),
      q = rPos(v, 2, alertK);
    if (qdiv(d, S).d > 100) throw new UserError('S波が着く時間が、とても細かい分数になります。きりのよい数にしてください');
    return { k: 'alert', P: d, S, q, o: '' };
  },
  text: (p) => `震源から${T(N(p.P))} km、${T(N(p.q))}秒後に速報、秒速${T(N(p.S))} km のS波`,
  ask: (p) => ({ text: `震源から $${N(p.P)}$ km はなれた所にいる。地震が起きてから $${N(p.q)}$ 秒後に、緊急地震速報がとどいた。大きなゆれのS波は、秒速 $${N(p.S)}$ km で進む。\n速報がとどいてから、S波が来るまで、あと何秒あるだろう。` }),
  start: () => 'S波が来るまでの、あと何秒かを求める',
  solve(p) {
    const b = steps(),
      d = p.P,
      T1 = qdiv(d, p.S),
      left = qsub(T1, p.q),
      ok = left.n > 0,
      /* 速報とS波が、ちょうど同時 */
      same = left.n === 0,
      G = new Go([{ c: 'S', n: 'S波', v: p.S, pen: 'd' }], num(d), WAVE, { tmax: Math.max(num(T1), Math.min(num(p.q), num(T1) * 2)) }),
      ds = N(d),
      qs = N(p.q),
      bell = { t: Math.min(num(p.q), num(T1) * 2), v: qs };
    begin(b, G, alertM.start(p), 'S波は、同じ速さで進む。進んだ距離は、時間に比例する');
    rules(b, G);
    b.group({ label: 'S波が着く時間を求める', goal: `$y=${ds}$ になる $x$ を求める`, desc: `$${ds}÷${N(p.S)}=${N(T1)}$。地震が起きてから $${N(T1)}$ 秒後`, quiz: chooseVal('S波が着く時間を求める式は？', `$${ds}=${ax(p.S, 'x', false)}$`, [[`$y=${N(p.S)}×${ds}$`, `$${ds}$ km は距離だから、$y$ の所に入れるよ`], [`$${qs}=${ax(p.S, 'x', false)}$`, `$${qs}$ 秒は時間だよ。$y$ は距離`]]) });
    b.step(eq(`#c{${ds}}`, `#d{${ax(p.S, 'x', false)}}`), { label: 'yに代入する', desc: `距離が $${ds}$ km だから、$y$ に $${ds}$ を入れる`, fresh: true });
    b.step(eq('#b{x}', `${ds}÷${N(p.S)}=#b{${N(T1)}}`), {
      label: '計算する',
      desc: `地震が起きてから、$${N(T1)}$ 秒後にS波が着く`,
      fig: G.scene({ t: num(T1), on: ['all'], gx: [[num(T1), N(T1)]] }, `S波は ${T(N(T1))}秒後に着く`),
      why: why('この時間が、そのまま答え？', `ちがうよ。$${N(T1)}$ 秒は、**地震が起きてから**の時間。速報がとどいたときには、もう $${qs}$ 秒たっている。`, [{ lines: ctr(`"地震発生"→${qs}"秒後 速報"→${N(T1)}"秒後 S波"`) }], '何を $0$ 秒として数えているかに、気をつけよう。'),
    });
    b.add(ctr(ok ? `${N(T1)}-${qs}=#b{${N(left)}}` : same ? `"S波 "${N(T1)}"秒後"="速報 "${qs}"秒後"` : `${N(T1)}<${qs}`), {
      label: '速報からの時間にする',
      goal: '速報がとどいてからの時間になおす',
      desc: ok ? `すでに $${qs}$ 秒たっているので、ひく` : same ? `速報がとどくのも、S波が着くのも、$${qs}$ 秒後。同時になる` : `速報がとどいたときには、もうS波が着いている`,
      fresh: true,
      fig: G.scene({ t: Math.min(num(p.q), num(T1)), on: ['all'], bell, ...(ok ? { hd: { d: num(d), v: `${N(left)}秒`, from: num(p.q) }, gx: [[num(T1), N(T1)]] as const } : {}), hot: true }, ok ? `速報からS波まで ${T(N(left))}秒` : same ? '速報と同時に、S波が着く' : '速報の前に、S波が着いている'),
      quiz: ok
        ? chooseVal('速報から、S波が来るまでの時間は？', `$${N(left)}秒$`, [[`$${N(T1)}秒$`, 'それは、地震が起きてからの時間だよ'], [`$${N(qsub(T1, qmul(p.q, Q(-1))))}秒$`, 'たすのではなく、もうすぎた時間をひくよ']])
        : choose('S波が来る前に、速報はとどく？', same ? 'とどくのは、S波と同時' : 'とどかない（S波のほうが先）', [
            ['S波の前にとどく', `S波は $${N(T1)}$ 秒後、速報は $${qs}$ 秒後。くらべてみよう`],
            same ? ['S波が着いたあとにとどく', `S波は $${N(T1)}$ 秒後、速報も $${qs}$ 秒後だよ`] : ['S波と同時にとどく', `S波は $${N(T1)}$ 秒後、速報は $${qs}$ 秒後。同じ時間かな`],
          ]),
      why: why('グラフでは、どこに見える？', 'S波が着く高さでの、**速報の線からのよこの差**が、残された時間。', [{ fig: G.scene({ t: Math.min(num(p.q), num(T1)), on: ['all'], bell }, '赤い点線が速報の時間'), note: '赤い点線が、速報のとどいた時間。遠い所ほど、よこの差が長くなる' }]),
    });
    return b.done({
      answer: ok ? `$${N(left)}秒$${about(left, '秒')}` : same ? '**$0$ 秒**（速報と同時に、S波が着く）' : '**速報は間に合わない**（もうS波が着いている）',
      check: ok ? `速報のとき、S波は $${N(p.S)}×${qs}=${N(mul(p.S, p.q))}$ km の所。残り $${N(qsub(d, mul(p.S, p.q)))}$ km を進むのに $${N(qsub(d, mul(p.S, p.q)))}÷${N(p.S)}=${N(left)}$ 秒。同じ答え！` : same ? `速報のとき、S波は $${N(p.S)}×${qs}=${ds}$ km の所。ちょうど、いる所に着いている！` : `速報のときまでに、S波は $${N(p.S)}×${qs}=${N(mul(p.S, p.q))}$ km 進める。$${ds}$ km は、もう通りすぎた所。震源に近いと、速報は間に合わない`,
      doneGoal: ok ? '残された時間が分かった！' : same ? '同時に着くと分かった！' : '間に合わないことが分かった！',
    });
  },
};
export const WALKS: Mod[] = [walkM, gapM, arrM, readM, waveM, alertM];
export type { Line };
