/* 相似の利用：影（shad）・かべにかかる影（wall）・街灯（lamp）・川の幅（river）・縮図で高さと距離（map・pond）・縮尺（sca） */
import { UserError } from '../../core/step.ts';
import { centroid, lerpP, polar, type P2 } from '../../figure/geom.ts';
import { ang, angTxt, circ, dim, ease, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, type Builder } from '../../kit/build.ts';
import { ctr, left, say } from '../../kit/line.ts';
import { names } from '../../kit/proof.ts';
import type { Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { clamp } from './defs.ts';
import { Twin, keepX, key2, sheet, sideTag, wOf, type AMk, type Look } from './fig.ts';
import type { Job, Part } from './job.ts';
import { Len } from './len.ts';
import { rLen } from './nest.ts';
import { Q, nt, nv, qadd, qdiv, qmul, qnum, qsub, type Rat } from './num.ts';

const G5 = '影・縮図の利用';

/* ---- 景色の中の2つの三角形 ---- */

interface LandIn {
  h: number;
  alt: string;
  P: Record<string, P2>;
  /** 点の名前の、ずらし */
  tag: Record<string, readonly [number, number]>;
  back: El[];
  pair: readonly [string, string];
  /** 長さを、寸法線で書く辺（線からのはなれ） */
  dims?: Record<string, number>;
  /** 三角形の辺でない線（向き） */
  lines?: string[];
}
class Land {
  readonly o: LandIn;
  constructor(o: LandIn) {
    this.o = o;
  }
  poly(s: string): P2[] {
    return names(s).map((x) => this.o.P[x]);
  }
  /** tri：三角形をぬるか。u：線や三角形がのびるぐあい */
  scene(l: Look & { tri?: boolean; angs?: readonly AMk[] }): Scene {
    const { P, tag, back, pair, h, dims } = this.o;
    const els: El[] = [...back];
    const c = pair.map((t) => centroid(this.poly(t)));
    if (l.tri !== false) pair.forEach((t, i) => els.push(poly(`f${i}`, this.poly(t), { pen: i ? 'b' : 'a', fill: 0.2, line: false, enter: 'fade' }), poly(`t${i}`, this.poly(t), { pen: i ? 'b' : 'a', w: 2.8, enter: 'draw' })));
    for (const m of l.angs ?? []) {
      const [a, o, b] = names(m.a);
      els.push(ang(`N${m.a}`, P[a], P[o], P[b], { pen: m.pen ?? 'c', ...(m.right ? { right: true, r: 11 } : { n: m.n ?? 1, r: 20, fill: 0.25 }), ...(m.hot ? { hot: true } : {}) }));
      if (m.v) els.push(angTxt(`N${m.a}t`, P[a], P[o], P[b], m.v, { pen: m.pen ?? 'c', size: 13, d: 36, box: true }));
    }
    for (const m of l.labs ?? []) {
      const [x, y] = names(m.s),
        [A, B] = [P[x], P[y]];
      if (!A || !B) continue;
      const id = key2(m.s),
        pen: Pen = m.pen ?? 'k';
      if (m.pen && m.pen !== 'k') els.push(seg(`H${id}`, A, B, { pen, w: 5, enter: 'fade', ...(m.hot ? { hot: true } : {}) }));
      if (!m.v) continue;
      const v = `${m.v}${/x|？/.test(m.v) ? '' : "'m'"}`;
      const off = dims?.[id];
      if (off !== undefined) {
        const [p, q] = A[0] < B[0] || (A[0] === B[0] && A[1] < B[1]) ? [A, B] : [B, A];
        els.push(dim(`L${id}`, p, q, v, { off, pen }));
      } else {
        const k = pair.findIndex((t) => t.includes(x) && t.includes(y));
        els.push(keepX(sideTag(`L${id}`, A, B, v, c[Math.max(0, k)], { pen, size: 14 })));
      }
    }
    for (const [n, p] of Object.entries(P)) if (tag[n]) els.push(txt(`v${n}`, p, n, { dx: tag[n][0], dy: tag[n][1], size: 15, enter: 'none' }));
    els.push(...(l.extra ?? []));
    return sheet(h, l.alt, els);
  }
}
/** 棒を立てる場所。棒の長さが 12.75 のように長い数のときは、左に書く場所の分だけ、右へよせる */
const stickX = (a: Rat): number => Math.max(42, wOf(`${nv(a)}'m'`, 14) + 6);
/** 地面 */
const ground = (y: number): El[] => [seg('gr', [6, y], [337, y], { pen: 'g', w: 2.4, enter: 'none' })];
/** 木（x は根もとのまん中、w はよこ幅） */
const tree = (x: number, y: number, h: number, id: string = 'tr'): El[] => [
  poly(`${id}0`, [[x - 4, y], [x + 4, y], [x + 3, y + h * 0.45], [x - 3, y + h * 0.45]], { pen: 'g', fill: 0.5, line: false, enter: 'none' }),
  circ(`${id}1`, [x, y + h * 0.66], h * 0.3, { ry: h * 0.34, pen: 'c', fill: 0.22, line: false, enter: 'none' }),
];
/** 建物 */
const house = (x: number, y: number, w: number, h: number): El[] => [
  poly('bd', [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { pen: 'g', fill: 0.2, w: 1.6, enter: 'none' }),
  ...[0, 1, 2].flatMap((r) => [0, 1].map((c) => poly(`bw${r}${c}`, [[x + w * (0.18 + c * 0.4), y + h * (0.2 + r * 0.26)], [x + w * (0.4 + c * 0.4), y + h * (0.2 + r * 0.26)], [x + w * (0.4 + c * 0.4), y + h * (0.34 + r * 0.26)], [x + w * (0.18 + c * 0.4), y + h * (0.34 + r * 0.26)]], { pen: 'g', fill: 0.35, line: false, enter: 'none' }))),
];
const man = (x: number, y: number, h: number): El[] => [circ('mh', [x, y + h * 0.88], h * 0.12, { pen: 'k', fill: 0.4, w: 1.4, enter: 'none' }), seg('mb', [x, y + h * 0.76], [x, y + h * 0.36], { w: 3, enter: 'none' }), seg('m1', [x, y + h * 0.36], [x - 4, y], { w: 2.4, enter: 'none' }), seg('m2', [x, y + h * 0.36], [x + 4, y], { w: 2.4, enter: 'none' })];
const M = (r: Rat): string => `$${nv(r)}'m'$`;

/** 「2組の角」で相似を言う手 */
function simStep(b: Builder, L: Land, alt: string, angs: AMk[], first: { line: string; pair: [string, string]; why: Why; desc: string; label: string; ng: [string, string][]; fig?: { fig: Scene; tween?: (t: number) => Scene; ms?: number } }, right: { line: string; desc: string }): void {
  b.add([left(first.line, { tag: '①' })], {
    label: first.label,
    goal: '2つの三角形で、等しい角をさがす',
    desc: first.desc,
    fresh: true,
    ...(first.fig ?? { fig: L.scene({ alt, angs: angs.slice(0, 2) }) }),
    why: first.why,
    quiz: choose(`$∠${first.pair[0]}=∠${first.pair[1]}$ と言えるのは、なぜ？`, first.desc.includes('平行') ? '太陽の光は平行だから' : first.desc.includes('対頂角') ? '対頂角は等しいから' : '2つの三角形に共通な角だから', first.ng),
  });
  b.add([left(right.line, { tag: '②' }), say('①、②より、2組の角がそれぞれ等しいから、'), ctr(`#a{△${L.o.pair[0]}}∽#b{△${L.o.pair[1]}}`)], {
    label: '相似を言う',
    goal: 'もう1組の等しい角を見つけて、相似を言う',
    desc: right.desc,
    fresh: true,
    fig: L.scene({ alt, angs }),
    quiz: choose('使った相似条件は？', '2組の角がそれぞれ等しい', [['3組の辺の比がすべて等しい', '辺の長さは、まだ、ぜんぶは分かっていないよ'], ['2組の辺の比とその間の角がそれぞれ等しい', '等しいと分かったのは、角かな、辺の比かな？'], ['1組の辺とその両端の角がそれぞれ等しい', 'それは、合同条件だよ。大きさがちがう三角形だね']]),
    why: { title: 'なぜ、2組の角だけで言えるの？', rule: '三角形の内角の和は $180°$。2つの角が同じなら、**残りの角も同じ** になって、形が決まる。', blocks: [{ fig: L.scene({ alt, angs }), note: '同じ印の角が、2組そろった' }], warn: '「なんとなく似ている」ではなく、角や辺の比を理由にする。' },
  });
}
const whySun = (pic: Scene[]): Why => ({
  title: 'なぜ、影で高さが分かるの？',
  rule: '太陽は、とても遠くにある。だから、太陽の光は **平行** と考えてよい。光と地面の間の角が、どこでも同じになる。',
  blocks: [{ play: pic, note: '平行な光と地面でできる角は、同位角なので等しい' }],
  warn: '同じ時刻にはかること。時間がたつと、光の向きが変わってしまう。',
});
/** 平行な光の線。u は、のびたぐあい */
const rays = (list: readonly (readonly [P2, P2])[], u: number): El[] => list.map(([a, b], i) => seg(`ray${i}`, a, lerpP(a, b, u), { pen: 'e', w: 2.2, dash: true, enter: 'none' }));
/** 頂点 top を通る光の、空からの始まり */
const sky = (top: P2, end: P2, k: number = 0.5): readonly [P2, P2] => [[top[0] - (end[0] - top[0]) * k, top[1] - (end[1] - top[1]) * k], end];

/* ---- 影の長さから高さ ---- */

const THING = [
  { v: 'tree', t: '木' },
  { v: 'bld', t: '建物' },
  { v: 'pole', t: '電柱' },
];
interface Sh {
  a: Rat;
  s: Rat;
  w: Rat;
  k: string;
  t: string;
}
const readShad = (v: Vals): Sh => {
  const k = rOpt(v, 0, ['tree', 'bld', 'pole'] as const);
  const [a, s, w] = ['棒の長さ', '棒の影', `${THING.find((x) => x.v === k)!.t}の影`].map((n, i) => rLen(v, i, n));
  return { a, s, w, k, t: THING.find((x) => x.v === k)!.t };
};
function shadLand(o: Sh): Land {
  const g = 34,
    sl = clamp(qnum(o.a) / qnum(o.s), 0.62, 1.7);
  const H = Math.min(150, 150 * sl),
    W = H / sl,
    /* 影が短くても、長さの文字が B と C の名前の間に入る幅は、あけておく */
    need = Math.min(0.52, wOf(`${nv(o.s)}'m'`, 14) / W),
    r0 = Math.max(need, clamp(qnum(o.s) / qnum(o.w), 0.3, 0.52));
  const x1 = stickX(o.a),
    x2 = 343 - 30 - W,
    /* 右へよせたときも、棒の影の先が、木や建物にかからないようにする */
    r = x1 > 42 ? Math.min(r0, (x2 - 50 - x1) / W) : r0;
  const P: Record<string, P2> = { A: [x1, g + H * r], B: [x1, g], C: [x1 + W * r, g], D: [x2, g + H], E: [x2, g], F: [x2 + W, g] };
  const back = [...ground(g), seg('stick', P.B, P.A, { pen: 'g', w: 5, enter: 'none' }), ...(o.k === 'tree' ? tree(x2, g, H) : o.k === 'bld' ? house(x2 - 42, g, 42, H) : [seg('po', [x2, g], [x2, g + H], { pen: 'g', w: 6, enter: 'none' }), seg('po2', [x2 - 14, g + H * 0.9], [x2 + 14, g + H * 0.9], { pen: 'g', w: 3, enter: 'none' })])];
  return new Land({ h: Math.round(g + H + 24), alt: `地面に立てた棒と影でできる三角形 ABC と、${o.t}と影でできる三角形 DEF`, P, tag: { A: [0, -13], B: [-9, 13], C: [6, 13], D: [0, -13], E: [-9, 13], F: [6, 13] }, back, pair: ['ABC', 'DEF'] });
}
const rightTwin = (a: Rat, s: Rat, k: Rat, na: string, nb: string): Twin => {
  const p: P2[] = [[0, 10 * clamp(qnum(a) / qnum(s), 0.62, 1.7)], [0, 0], [10, 0]];
  const z = clamp(qnum(k), 0.55, 1.9);
  return new Twin({ p, q: p.map((x): P2 => [x[0] * z, x[1] * z]), na, nb, row: true });
};
const shad: Part = {
  kind: {
    k: 'shad',
    name: '影から高さを求める',
    group: G5,
    sub: '棒の影とくらべる',
    form: '棒の長さ {0} m、影 {1} m のとき、\n{a} の影は {2} m\n高さは？',
    f: ['棒の長さ', '棒の影', '3つめの影'].map((name) => ({ name, ops: '.', size: 's' as const })),
    o: [{ name: '高さを求めるもの', items: THING }],
    ex: [vals('shad', [1, '1.5', 12], ['tree']), vals('shad', ['1.5', 2, 16], ['bld']), vals('shad', [2, '1.6', 8], ['pole'])],
    preview: (v) => {
      const o = readShad(v),
        L = shadLand(o);
      return L.scene({ alt: L.o.alt, labs: [{ s: 'AB', v: nv(o.a) }, { s: 'BC', v: nv(o.s) }, { s: 'EF', v: nv(o.w) }] });
    },
  },
  read(v): Job {
    const o = readShad(v),
      L = shadLand(o),
      { alt, P } = L.o;
    const labs = [{ s: 'AB', v: nv(o.a) }, { s: 'BC', v: nv(o.s) }, { s: 'EF', v: nv(o.w) }, { s: 'DE', v: '#e{？}', pen: 'e' as Pen }];
    return {
      text: `棒 ${nt(o.a)}m・影 ${nt(o.s)}m、${o.t}の影 ${nt(o.w)}m → 高さ`,
      ask: { text: `地面に垂直に立てた長さ ${M(o.a)} の棒の影が、${M(o.s)} だった。同じ時刻に、${o.t}の影の長さは ${M(o.w)} だった。${o.t}の高さを求めよう。` },
      start: '光と影でできる、2つの三角形を見つける',
      solve() {
        const b = steps();
        b.start([left(`"棒："${nv(o.a)}'m'"、影："${nv(o.s)}'m'`), left(`"${o.t}の影："${nv(o.w)}'m'`)], { label: '図にかく', goal: '光と影でできる、2つの三角形を見つける', desc: `棒も${o.t}も、地面に垂直に立っている。先から影の先まで線をひくと、直角三角形ができる`, fig: L.scene({ alt, labs, tri: false }) });
        const R = [sky(P.A, P.C), sky(P.D, P.F, 0.12)] as const;
        const angs: AMk[] = [{ a: 'ACB', n: 1, pen: 'c' }, { a: 'DFE', n: 1, pen: 'c' }, { a: 'ABC', right: true, pen: 'd' }, { a: 'DEF', right: true, pen: 'd' }];
        const f1 = (u: number): Scene => L.scene({ alt, angs: u >= 1 ? angs.slice(0, 2) : [], extra: rays(R, u) });
        simStep(b, L, alt, angs, { label: '光の角をくらべる', line: '#c{∠C}=#c{∠F}', pair: ['C', 'F'], desc: '太陽の光は平行なので、光と地面の間の角は、同位角で等しい', why: whySun([f1(0.02), f1(0.5), f1(1)]), ng: [['影の長さが同じだから', '影の長さは、ちがっているよ'], ['対頂角は等しいから', '2本の直線が交わった所の、向かい合う角かな？'], [`棒と${o.t}の高さが同じだから`, '高さは、ちがっているよ']], fig: { fig: f1(1), tween: (t) => f1(ease(Math.max(0.02, Math.min(1, t / 0.9)))), ms: 1800 } }, { line: '#d{∠B}=#d{∠E}=90°', desc: `棒も${o.t}も、地面に垂直に立っている` });
        const S = new Len(b, { pair: ['ABC', 'DEF'], known: { AB: o.a, BC: o.s, EF: o.w }, unit: 'm', twin: rightTwin(o.a, o.s, qdiv(o.w, o.s), 'ABC', 'DEF'), base: { scene: (l) => L.scene(l), poly: (s) => L.poly(s) }, from: 'base', alt, angs });
        const r = S.solve('DE');
        return b.done({ answer: `$${r.mx}'m'$`, check: `棒の影は、棒の長さの $${nv(qdiv(o.s, o.a))}$ 倍。$${r.mx}×${nv(qdiv(o.s, o.a))}=${nv(o.w)}$ で、${o.t}の影の長さと同じ！`, doneGoal: `${o.t}の高さが求められた！` });
      },
    };
  },
};

/* ---- かべに影がかかる ---- */

interface Wa {
  a: Rat;
  s: Rat;
  d: Rat;
  w: Rat;
}
const readWall = (v: Vals): Wa => {
  const [a, s, d, w] = ['棒の長さ', '棒の影', '木からかべまで', 'かべの影'].map((n, i) => rLen(v, i, n));
  return { a, s, d, w };
};
function wallLand(o: Wa): Land {
  const g = 34,
    up = qdiv(qmul(o.a, o.d), o.s);
  const sl = clamp(qnum(o.a) / qnum(o.s), 0.55, 1.35);
  const share = clamp(qnum(o.w) / (qnum(o.w) + qnum(up)), 0.2, 0.5);
  const W = Math.min(150, (165 * (1 - share)) / sl),
    T = W * sl,
    H = T / (1 - share),
    c = H - T,
    r = 0.36;
  const xs = stickX(o.a),
    xt = 298 - W;
  const P: Record<string, P2> = { P: [xs, g + T * r], Q: [xs, g], R: [xs + W * r, g], A: [xt, g + H], B: [xt, g], C: [298, g], D: [298, g + c], H: [xt, g + c] };
  const back = [...ground(g), seg('stick', P.Q, P.P, { pen: 'g', w: 5, enter: 'none' }), ...tree(xt, g, H), poly('wall', [[298, g], [312, g], [312, g + H * 0.92], [298, g + H * 0.92]], { pen: 'g', fill: 0.45, w: 1.6, enter: 'none' })];
  return new Land({ h: Math.round(g + H + 24), alt: '棒と影の三角形 PQR と、木の影が地面からかべにかかっている図', P, tag: { P: [0, -13], Q: [-9, 13], R: [9, 13], A: [0, -13], B: [-9, 13], C: [-4, 13], D: [24, c < 50 ? -10 : 0], H: [-14, 0] }, back, pair: ['PQR', 'AHD'] });
}
const wall: Part = {
  kind: {
    k: 'wall',
    name: 'かべにかかる影',
    group: G5,
    sub: 'かべの影の高さをたす',
    form: '棒の長さ {0} m、影 {1} m のとき、\n木の影は、地面に {2} m、\nかべに {3} m\n木の高さは？',
    f: ['棒の長さ', '棒の影', '地面の影', 'かべの影'].map((name) => ({ name, ops: '.', size: 's' as const })),
    ex: [vals('wall', [1, '1.5', 6, 2]), vals('wall', [2, 3, 9, '1.5']), vals('wall', ['1.5', 2, 8, 3])],
    preview: (v) => {
      const o = readWall(v),
        L = wallLand(o);
      return L.scene({ alt: L.o.alt, tri: false, labs: [{ s: 'PQ', v: nv(o.a) }, { s: 'QR', v: nv(o.s) }, { s: 'BC', v: nv(o.d) }, { s: 'CD', v: nv(o.w) }] });
    },
  },
  read(v): Job {
    const o = readWall(v),
      L = wallLand(o),
      { alt, P } = L.o;
    const gl = [{ s: 'PQ', v: nv(o.a) }, { s: 'QR', v: nv(o.s) }];
    const wl = [{ s: 'BC', v: nv(o.d) }, { s: 'CD', v: nv(o.w), pen: 'd' as Pen }];
    return {
      text: `棒 ${nt(o.a)}m・影 ${nt(o.s)}m、木の影 地面${nt(o.d)}m・かべ${nt(o.w)}m`,
      ask: { text: `長さ ${M(o.a)} の棒の影が ${M(o.s)} のとき、同じ時刻に木の影をはかると、地面に ${M(o.d)}、そこに立つかべに ${M(o.w)} かかっていた。木の高さを求めよう。` },
      start: '影の先を通る水平な線で、木を2つに分ける',
      solve() {
        const b = steps();
        b.start([left(`"棒："${nv(o.a)}'m'"、影："${nv(o.s)}'m'`), left(`"木の影：地面"${nv(o.d)}'m'"、かべ"${nv(o.w)}'m'`)], { label: '図にかく', goal: '影の先を通る水平な線で、木を2つに分ける', desc: '影のとちゅうにかべがある。影の先 $D$ は、地面ではなく、かべの上にある', fig: L.scene({ alt, tri: false, labs: [...gl, ...wl], extra: rays([sky(P.P, P.R), [P.A, P.D]], 1) }) });
        const f0 = (u: number): Scene => L.scene({ alt, tri: false, labs: [...wl, ...(u >= 1 ? [{ s: 'BH', v: nv(o.w), pen: 'd' as Pen, hot: true }, { s: 'HD', v: nv(o.d) }] : [])], extra: [...rays([[P.A, P.D]], 1), seg('cut', P.D, lerpP(P.D, P.H, u), { pen: 'b', w: 2.8, enter: 'none' })] });
        b.add([left(`#d{HB=DC=${nv(o.w)}'m'}`), left(`HD=BC=${nv(o.d)}'m'`)], {
          label: '水平な線をひく',
          goal: 'かべの影と同じ高さで、木を上と下に分ける',
          desc: '$D$ から木まで、水平な線 $DH$ をひく。四角形 $HBCD$ は **長方形** なので、向かい合う辺が等しい',
          fresh: true,
          fig: f0(1),
          tween: (t) => f0(ease(Math.max(0.02, Math.min(1, t / 0.9)))),
          ms: 1700,
          quiz: choose('木の下の部分 $HB$ の長さは？', `$${nv(o.w)}'m'$`, [[`$${nv(o.d)}'m'$`, 'それは、地面の影の長さだよ。$HB$ と向かい合う辺は？'], [`$${nv(o.a)}'m'$`, 'それは、棒の長さだよ'], [`$${nv(qadd(o.d, o.w))}'m'$`, '四角形 $HBCD$ は長方形だよ。向かい合う辺は、どうなっているかな？']]),
          why: { title: 'なぜ、木を2つに分けるの？', rule: '影のうち、**かべの分** は、のびちぢみしないで、そのままの高さがうつっている。だから、下の部分は、かべの影と同じ高さ。', blocks: [{ play: [f0(0.02), f0(0.5), f0(1)], note: '上の部分だけが、地面の影をつくっている' }], warn: '地面の影とかべの影を、そのままたして、1つの影と考えないこと。' },
        });
        const angs: AMk[] = [{ a: 'PRQ', n: 1, pen: 'c' }, { a: 'ADH', n: 1, pen: 'c' }, { a: 'PQR', right: true, pen: 'd' }, { a: 'AHD', right: true, pen: 'd' }];
        const f1 = (u: number): Scene => L.scene({ alt, angs: u >= 1 ? angs.slice(0, 2) : [], extra: rays([sky(P.P, P.R), sky(P.A, P.D, 0.1)], u) });
        simStep(b, L, alt, angs, { label: '光の角をくらべる', line: '#c{∠R}=#c{∠ADH}', pair: ['R', 'ADH'], desc: '太陽の光は平行。地面と $DH$ も平行だから、光との間の角は等しい', why: whySun([f1(0.02), f1(0.5), f1(1)]), ng: [['対頂角は等しいから', '2本の直線が交わった所の、向かい合う角かな？'], ['棒と木の高さが同じだから', '高さは、ちがっているよ'], ['かべが垂直だから', 'いまくらべているのは、光と水平な線の間の角だよ']], fig: { fig: f1(1), tween: (t) => f1(ease(Math.max(0.02, Math.min(1, t / 0.9)))), ms: 1800 } }, { line: '#d{∠Q}=#d{∠AHD}=90°', desc: '棒も木も、水平な線に垂直に立っている' });
        const S = new Len(b, { pair: ['PQR', 'AHD'], known: { PQ: o.a, QR: o.s, HD: o.d }, unit: 'm', twin: rightTwin(o.a, o.s, qdiv(o.d, o.s), 'PQR', 'AHD'), base: { scene: (l) => L.scene(l), poly: (s) => L.poly(s) }, from: 'base', alt, angs });
        const r = S.solve('AH'),
          all = qadd(r.v, o.w);
        b.add([ctr(`AB=AH+HB=${nv(r.v)}+#d{${nv(o.w)}}=#e{${nv(all)}}`)], {
          label: 'かべの影の分をたす',
          goal: '上の部分と下の部分をたして、木の高さにする',
          desc: `$AH$ は、$H$ より上の部分だけ。下の部分 $${nv(o.w)}'m'$ をたすと、木ぜんたいの高さ`,
          fresh: true,
          fig: L.scene({ alt, labs: [{ s: 'AH', v: nv(r.v), pen: 'e' }, { s: 'HB', v: nv(o.w), pen: 'd', hot: true }] }),
          quiz: choose('木の高さは？', `$${nv(all)}'m'$`, [[`$${nv(r.v)}'m'$`, 'それは、$H$ より上の部分だけだよ。木は、地面から立っているね'], [`$${nv(qadd(r.v, o.d))}'m'$`, `$${nv(o.d)}'m'$ は、地面の影の長さだよ`], [`$${nv(o.w)}'m'$`, 'それは、かべにうつった影の高さだよ']]),
          why: { title: '相似の計算だけで、終わりではないの？', rule: '比の式の $x$ は、$△AHD$ の辺 $AH$。きかれているのは、木 **ぜんたい** の高さ $AB$。', blocks: [{ fig: L.scene({ alt, labs: [{ s: 'AH', v: nv(r.v), pen: 'e' }, { s: 'HB', v: nv(o.w), pen: 'd' }] }), note: '赤と紫を合わせた長さが、木の高さ' }], warn: '答える前に、「$x$ は、図のどこの長さか」を見なおす。' },
        });
        const full = qdiv(qmul(all, o.s), o.a);
        return b.done({ answer: `$${nv(all)}'m'$`, check: `もし、かべが無ければ、木の影は $${nv(all)}×${nv(qdiv(o.s, o.a))}=${nv(full)}'m'$。かべより先にのびる分は $${nv(full)}-${nv(o.d)}=${nv(qsub(full, o.d))}'m'$ で、高さ ${M(o.w)} のかべの影の分 $${nv(o.w)}×${nv(qdiv(o.s, o.a))}$ と同じ！`, doneGoal: '木の高さが求められた！' });
      },
    };
  },
};

/* ---- 街灯 ---- */

const readLamp = (v: Vals): Rat[] => ['身長', '街灯からの長さ', '影の長さ'].map((n, i) => rLen(v, i, n));
function lampLand([, d, s]: Rat[]): Land {
  const g = 62;
  const r = clamp(qnum(s) / (qnum(s) + qnum(d)), 0.26, 0.5),
    W = 260,
    x0 = 36,
    H = 160;
  const P: Record<string, P2> = { A: [x0, g + H], B: [x0, g], E: [x0 + W, g], D: [x0 + W * (1 - r), g], C: [x0 + W * (1 - r), g + H * r] };
  const back = [...ground(g), seg('lp', [x0, g], [x0, g + H], { pen: 'g', w: 6, enter: 'none' }), circ('lh', [x0, g + H + 3], 9, { pen: 'b', fill: 0.4, w: 1.6, enter: 'none' }), ...man(P.D[0], g, H * r)];
  return new Land({ h: g + H + 28, alt: '街灯 AB と人 CD。光が、街灯の先 A から人の頭 C を通って、影の先 E にとどいている図', P, tag: { A: [17, -8], B: [-10, 13], C: [6, -14], D: [0, 13], E: [8, 13] }, back, pair: ['CDE', 'ABE'], dims: { BD: -30, DE: -30, BE: -52 } });
}
const lamp: Part = {
  kind: {
    k: 'lamp',
    name: '街灯の高さ',
    group: G5,
    sub: '人の影の長さから求める',
    form: '身長 {0} m の人が、街灯の真下から\n{1} m はなれて立つと、\n影の長さが {2} m だった\n街灯の高さは？',
    f: ['身長', '街灯からの長さ', '影の長さ'].map((name) => ({ name, ops: '.', size: 's' as const })),
    ex: [vals('lamp', ['1.6', 6, 3]), vals('lamp', ['1.5', 4, 2]), vals('lamp', ['1.8', 5, '2.5'])],
    preview: (v) => {
      const o = readLamp(v),
        L = lampLand(o);
      return L.scene({ alt: L.o.alt, tri: false, labs: [{ s: 'CD', v: nv(o[0]) }, { s: 'BD', v: nv(o[1]) }, { s: 'DE', v: nv(o[2]) }], extra: rays([[L.o.P.A, L.o.P.E]], 1) });
    },
  },
  read(v): Job {
    const o = readLamp(v),
      [c, d, s] = o,
      L = lampLand(o),
      { alt, P } = L.o;
    const labs = [{ s: 'CD', v: nv(c) }, { s: 'BD', v: nv(d) }, { s: 'DE', v: nv(s) }];
    return {
      text: `街灯：身長 ${nt(c)}m、はなれ ${nt(d)}m、影 ${nt(s)}m → 高さ`,
      ask: { text: `身長 ${M(c)} の人が、街灯の真下から ${M(d)} はなれた所に立つと、影の長さが ${M(s)} になった。街灯の高さを求めよう。` },
      start: '光の線でできる、2つの三角形を見つける',
      solve() {
        const b = steps();
        const f0 = (u: number): Scene => L.scene({ alt, tri: false, labs, extra: rays([[P.A, P.E]], u) });
        b.start([left(`"身長："${nv(c)}'m'`), left(`"街灯から人まで："${nv(d)}'m'"、影："${nv(s)}'m'`)], { label: '図にかく', goal: '光の線でできる、2つの三角形を見つける', desc: '光は、街灯の先 $A$ から、人の頭 $C$ を通って、影の先 $E$ にとどく', fig: f0(1) });
        const angs: AMk[] = [{ a: 'CED', n: 1, pen: 'c' }, { a: 'CDE', right: true, pen: 'd' }, { a: 'ABE', right: true, pen: 'd' }];
        b.add([left('#c{∠E}"は共通"', { tag: '①' }), left('#d{∠CDE}=#d{∠ABE}=90°', { tag: '②' }), say('2組の角がそれぞれ等しいから、'), ctr('#a{△CDE}∽#b{△ABE}')], {
          label: '相似を言う',
          goal: '重なった2つの三角形の、相似を言う',
          desc: '人も街灯も、地面に垂直。小さい三角形と大きい三角形が、$E$ で重なっている',
          fresh: true,
          fig: L.scene({ alt, angs }),
          quiz: choose('$∠E$ が等しいと言えるのは、なぜ？', '2つの三角形に共通な角だから', [['太陽の光は平行だから', 'この光は、街灯から出ているよ。平行ではないね'], ['対頂角は等しいから', '2本の直線が交わった所の、向かい合う角かな？'], ['垂直だから', '垂直なのは、$D$ と $B$ の角だよ']]),
          why: { title: '太陽の影と、何がちがうの？', rule: '街灯の光は、**1つの点から広がる**。だから、場所によって光の向きが変わる。ここでは、重なった2つの三角形を見る。', blocks: [{ fig: L.scene({ alt, angs, extra: rays([[P.A, P.E]], 1) }), note: '光の線は1本。小さい三角形と大きい三角形が、$E$ の角をいっしょに使っている' }], warn: '「光は平行」を使えるのは、太陽のとき。' },
        });
        const k = qdiv(qadd(d, s), s);
        const p: P2[] = [[0, 7], [0, 0], [10, 0]],
          z = clamp(qnum(k), 1.3, 1.95);
        const S = new Len(b, { pair: ['CDE', 'ABE'], known: { CD: c, BD: d, DE: s }, rel: ['BDE'], unit: 'm', twin: new Twin({ p, q: p.map((x): P2 => [x[0] * z, x[1] * z]), na: 'CDE', nb: 'ABE', row: true }), base: { scene: (l) => L.scene(l), poly: (q) => L.poly(q) }, from: 'base', alt, angs: [...angs, { a: 'AEB', n: 1, pen: 'c' }] });
        const r = S.solve('AB');
        return b.done({ answer: `$${r.mx}'m'$`, check: `$BE$ は $DE$ の $${nv(qadd(d, s))}÷${nv(s)}=${nv(k)}$ 倍。街灯の高さも、身長の $${nv(c)}×${nv(k)}=${r.mx}$ で、同じ倍率になっている！`, doneGoal: '街灯の高さが求められた！' });
      },
    };
  },
};

/* ---- 川の幅 ---- */

const readRiver = (v: Vals): Rat[] => ['BC', 'CD', 'DE'].map((n, i) => rLen(v, i, n));
function riverLand([x, y, z]: Rat[]): Land {
  const s = clamp(qnum(qdiv(z, y)), 0.6, 1.6),
    r = clamp(qnum(qdiv(y, x)), 0.42, 1.1);
  const w = Math.min(230 / (1 + r), 150 / (s * (1 + r) * 0.9)),
    b0 = 46 + w * r * s;
  const x0 = (343 - w * (1 + r)) / 2;
  const P: Record<string, P2> = { A: [x0, b0 + w * s], B: [x0, b0], C: [x0 + w, b0], D: [x0 + w * (1 + r), b0], E: [x0 + w * (1 + r), b0 - w * r * s] };
  const top = b0 + w * s;
  const back: El[] = [poly('riv', [[4, b0 + 9], [339, b0 + 9], [339, top - 3], [4, top - 3]], { pen: 'a', fill: 0.13, line: false, enter: 'none' }), txt('rn', [306, (b0 + top) / 2 + 3], '川', { pen: 'a', size: 15, bold: true, enter: 'none' })];
  return new Land({ h: Math.round(top + 26), alt: '川の向こう岸の木 A と、こちらの岸の点 B、C、D。直角に進んだ点 E から見ると、C と A が重なって見える図', P, tag: { A: [0, -13], B: [-12, 4], C: [9, -11], D: [13, -3], E: [6, 13] }, back, pair: ['ABC', 'EDC'], dims: { BC: -15, CD: -15 } });
}
const river: Part = {
  kind: {
    k: 'river',
    name: '川の幅',
    group: G5,
    sub: 'わたらずに幅を求める',
    form: '向こう岸の木 A の正面 B から、岸にそって C、D へ進み、\nD で直角に曲がって、A と C が重なって見える E まで歩く\nBC = {0} m、CD = {1} m\nDE = {2} m のとき、川の幅 AB は？',
    f: ['BC', 'CD', 'DE'].map((name) => ({ name, ops: '.', size: 's' as const })),
    ex: [vals('river', [30, 15, 20]), vals('river', [24, 8, 9]), vals('river', [20, 10, '12.5'])],
    preview: (v) => {
      const o = readRiver(v),
        L = riverLand(o);
      return L.scene({ alt: L.o.alt, labs: [{ s: 'BC', v: nv(o[0]) }, { s: 'CD', v: nv(o[1]) }, { s: 'DE', v: nv(o[2]) }] });
    },
  },
  read(v): Job {
    const o = readRiver(v),
      [x, y, z] = o,
      L = riverLand(o),
      { alt } = L.o;
    const labs = [{ s: 'BC', v: nv(x) }, { s: 'CD', v: nv(y) }, { s: 'DE', v: nv(z) }, { s: 'AB', v: '#e{？}', pen: 'e' as Pen }];
    return {
      text: `川の幅：BC=${nt(x)}m CD=${nt(y)}m DE=${nt(z)}m → AB`,
      ask: { text: `川の向こう岸に木 $A$ がある。$A$ の正面の点 $B$ から、岸にそって $C$、$D$ へ進み、$D$ で岸と垂直な向きに曲がって、$A$ と $C$ が重なって見える点 $E$ まで歩いた。\n$BC=${nv(x)}'m'$、$CD=${nv(y)}'m'$、$DE=${nv(z)}'m'$ のとき、川の幅 $AB$ を求めよう。` },
      start: '歩いた道と、見る線でできる三角形を見つける',
      solve() {
        const b = steps();
        b.start([left(`BC=${nv(x)}'m'、CD=${nv(y)}'m'`), left(`DE=${nv(z)}'m'、AB=#e{？}`)], { label: '図にかく', goal: '歩いた道と、見る線でできる三角形を見つける', desc: '$E$ から見ると、$C$ と $A$ が重なる。つまり、$A$、$C$、$E$ は一直線にならんでいる', fig: L.scene({ alt, labs }) });
        const angs: AMk[] = [{ a: 'ACB', n: 1, pen: 'c' }, { a: 'ECD', n: 1, pen: 'c' }, { a: 'ABC', right: true, pen: 'd' }, { a: 'EDC', right: true, pen: 'd' }];
        simStep(b, L, alt, angs, { label: '交わった角を見る', line: '#c{∠ACB}=#c{∠ECD}', pair: ['ACB', 'ECD'], desc: '$AE$ と $BD$ が $C$ で交わっている。対頂角は等しい', why: { title: 'なぜ、川をわたらずにはかれるの？', rule: '歩ける側に、**同じ形の三角形** をつくったから。小さい三角形の長さが分かれば、比で、大きい三角形の長さも分かる。', blocks: [{ fig: L.scene({ alt, angs }), note: '青い三角形は川の上。だいだいの三角形は、歩いてはかれる' }], warn: '$D$ で **垂直に** 曲がること。角がずれると、同じ形にならない。' }, ng: [['2つの三角形に共通な角だから', '2つの角は、$C$ をはさんで向かい合っているよ'], ['太陽の光は平行だから', 'ここでは、影は使っていないよ'], ['川の岸が平行だから', '$C$ で交わっている2本の直線を見よう']] }, { line: '#d{∠B}=#d{∠D}=90°', desc: '$AB$ も $DE$ も、岸の線 $BD$ に垂直' });
        const p: P2[] = [[0, 10 * clamp(qnum(qdiv(z, y)), 0.6, 1.6)], [0, 0], [10, 0]],
          k = clamp(qnum(qdiv(y, x)), 0.52, 1.6);
        const S = new Len(b, { pair: ['ABC', 'EDC'], known: { BC: x, CD: y, DE: z }, unit: 'm', twin: new Twin({ p, q: p.map((q): P2 => [q[0] * k, q[1] * k]), na: 'ABC', nb: 'EDC', row: true }), base: { scene: (l) => L.scene(l), poly: (q) => L.poly(q) }, from: 'base', alt, angs });
        const r = S.solve('AB');
        return b.done({ answer: `$${r.mx}'m'$`, check: S.check('AB') || `$BC:CD$ と $AB:DE$ が、同じ比になっている。`, doneGoal: '川の幅が求められた！' });
      },
    };
  },
};

/* ---- 縮尺 ---- */

/** 実際の長さ（m）→ 縮図の長さ（cm） */
const toMap = (m: Rat, n: Rat): Rat => qdiv(qmul(m, Q(100)), n);
const house2 = (x: number, y: number, s: number): P2[] => ([[0, 0], [10, 0], [10, 6], [5, 9.4], [0, 6]] as P2[]).map((p): P2 => [x + p[0] * s, y + p[1] * s]);
function scaFig(a: string, b: string, hot: 0 | 1 | 2 = 0): Scene {
  const p = house2(46, 58, 6),
    q = house2(162, 44, 14.5);
  return sheet(212, '縮図の家と、実際の家。形は同じで、大きさがちがう', [
    poly('p', p, { pen: 'a', fill: 0.18, w: 2.6, enter: 'none' }),
    poly('q', q, { pen: 'b', fill: 0.18, w: 2.6, enter: 'none' }),
    seg('pb', p[0], p[1], { pen: 'c', w: 5, ...(hot === 1 ? { hot: true } : {}) }),
    seg('qb', q[0], q[1], { pen: 'c', w: 5, ...(hot === 2 ? { hot: true } : {}) }),
    sideTag('pt', p[0], p[1], a, p[3], { pen: hot === 1 ? 'e' : 'k' }),
    sideTag('qt', q[0], q[1], b, q[3], { pen: hot === 2 ? 'e' : 'k' }),
    txt('pn', [76, 152], '縮図', { pen: 'a', size: 14, bold: true }),
    txt('qn', [234, 198], '実際', { pen: 'b', size: 14, bold: true }),
  ]);
}
const readSca = (v: Vals): { n: Rat; x: Rat; map: boolean } => {
  const map = rOpt(v, 0, ['map', 'real'] as const) === 'map';
  const n = rNum(v.f[0], '縮尺の分母', { int: true, min: 2, max: 1000000 });
  const x = rLen(v, 1, map ? '縮図の長さ' : '実際の長さ', { max: 100000 });
  if (100 % toMap(map ? Q(1) : x, n).d && !map) throw new UserError('縮図の長さが、きりのよい数になりません。実際の長さは m で打ちます（2km なら 2000）。それでも出るときは、長さか縮尺を変えてください');
  return { n, x, map };
};
const sca: Part = {
  kind: {
    k: 'sca',
    name: '縮尺と長さ',
    group: G5,
    sub: '縮図と、実際の長さ',
    form: '縮尺が {0} 分の1の縮図で、\n{a} が {1} のとき、もう一方の長さは？',
    f: [{ name: '縮尺の分母', ops: '', size: 'm' }, { name: '長さ', ops: '.', size: 's' }],
    o: [{ name: '分かっている長さ', items: [{ v: 'map', t: '縮図の長さ（cm）' }, { v: 'real', t: '実際の長さ（m）' }] }],
    ex: [vals('sca', [500, 4], ['map']), vals('sca', [200, 15], ['real']), vals('sca', [25000, 6], ['map'])],
    note: '縮尺 1/500 なら「500」と入れる',
    preview: (v) => {
      const { x, map } = readSca(v);
      return map ? scaFig(`${nv(x)}'cm'`, '？') : scaFig('？', `${nv(x)}'m'`);
    },
  },
  read(v): Job {
    const { n, x, map } = readSca(v);
    const N = nv(n);
    return {
      text: `縮尺1/${N}：${map ? `縮図 ${nt(x)}cm → 実際` : `実際 ${nt(x)}m → 縮図`}`,
      ask: { text: map ? `縮尺 $[1/${N}]$ の縮図で、$${nv(x)}'cm'$ の長さは、実際には何 $'m'$ だろう。` : `実際の長さが $${nv(x)}'m'$ のとき、縮尺 $[1/${N}]$ の縮図では、何 $'cm'$ になるだろう。` },
      start: map ? '縮図の長さを、分母の数だけ何倍かする' : '単位をそろえてから、縮尺をかける',
      solve() {
        const b = steps();
        const f = map ? scaFig(`${nv(x)}'cm'`, '？', 2) : scaFig('？', `${nv(x)}'m'`, 1);
        b.start([ctr(`"縮図"："実際"=1:${N}`.replace('：', ':')), left(map ? `"縮図の長さ："${nv(x)}'cm'` : `"実際の長さ："${nv(x)}'m'`)], { label: '縮尺を読む', goal: map ? '縮図の長さを、分母の数だけ何倍かする' : '単位をそろえてから、縮尺をかける', desc: `縮図は、実際の図形と相似。縮尺 $[1/${N}]$ は、相似比が $1:${N}$ ということ`, fig: f });
        const whyUnit: Why = { title: 'なぜ、単位を直すの？', rule: `$1'm'=100'cm'$。$'cm'$ と $'m'$ のまま計算すると、100倍のちがいが出てしまう。`, blocks: [{ lines: map ? [ctr("100'cm'=1'm'"), ctr(`${nv(qmul(x, n))}'cm'=${nv(qdiv(qmul(x, n), Q(100)))}'m'`)] : [ctr("1'm'=100'cm'"), ctr(`${nv(x)}'m'=${nv(qmul(x, Q(100)))}'cm'`)] }], warn: "$'cm'$ から $'m'$ は100でわる。$'m'$ から $'cm'$ は100をかける。" };
        const whyN: Why = { title: '縮尺って、何？', rule: `実際の長さを、どれだけ縮めたかを表す割合。縮尺 $[1/${N}]$ なら、縮図の $1'cm'$ が、実際の $${N}'cm'$ にあたる。`, blocks: [{ fig: f, note: `実際は、縮図の $${N}$ 倍` }], warn: '長さが $1/500$ なら、縮図は実際より小さい。答えの大きさで、かけ算とわり算をたしかめよう。'.replace('$1/500$', `$[1/${N}]$`) };
        const cm = map ? qmul(x, n) : qmul(x, Q(100)),
          ans = map ? qdiv(cm, Q(100)) : toMap(x, n);
        if (map) {
          b.add([ctr(`${nv(x)}×${N}=${nv(cm)}'cm'`)], { label: '実際の長さにする', goal: `縮図の長さを ${N} 倍する`, desc: `実際の長さは、縮図の $${N}$ 倍。まだ、単位は $'cm'$`, fresh: true, fig: scaFig(`${nv(x)}'cm'`, `${nv(cm)}'cm'`, 2), why: whyN, quiz: choose('実際の長さを求める式は？', `$${nv(x)}×${N}$`, [[`$${nv(x)}÷${N}$`, '実際の長さは、縮図より長いかな、短いかな？'], [`$${nv(x)}+${N}$`, '割合だから、たし算ではないよ']]) });
          b.add([ctr(`${nv(cm)}'cm'=#e{${nv(ans)}'m'}`)], { label: '単位を直す', goal: 'cm を m に直す', desc: "$100'cm'$ が $1'm'$ なので、100でわる", fresh: true, fig: scaFig(`${nv(x)}'cm'`, `${nv(ans)}'m'`, 2), why: whyUnit, quiz: choose(`$${nv(cm)}'cm'$ は、何 $'m'$？`, `$${nv(ans)}'m'$`, [[`$${nv(qdiv(cm, Q(10)))}'m'$`, "$1'm'$ は、何 $'cm'$ だったかな？"], [`$${nv(qdiv(cm, Q(1000)))}'m'$`, "$1'm'$ は、何 $'cm'$ だったかな？"], [`$${nv(cm)}'m'$`, "$'cm'$ のままになっているよ"]]) });
          return b.done({ answer: `$${nv(ans)}'m'$`, check: `縮図の $1'cm'$ は、実際の $${N}'cm'=${nv(qdiv(n, Q(100)))}'m'$。$${nv(qdiv(n, Q(100)))}×${nv(x)}=${nv(ans)}$ で、同じ答え！`, doneGoal: '実際の長さが分かった！' });
        }
        b.add([ctr(`${nv(x)}'m'=${nv(cm)}'cm'`)], { label: '単位を直す', goal: 'm を cm に直す', desc: "縮図は $'cm'$ ではかる。先に、単位をそろえておく", fresh: true, fig: scaFig('？', `${nv(cm)}'cm'`, 1), why: whyUnit, quiz: choose(`$${nv(x)}'m'$ は、何 $'cm'$？`, `$${nv(cm)}'cm'$`, [[`$${nv(qmul(x, Q(10)))}'cm'$`, "$1'm'$ は、何 $'cm'$ だったかな？"], [`$${nv(qmul(x, Q(1000)))}'cm'$`, "$1'm'$ は、何 $'cm'$ だったかな？"], [`$${nv(x)}'cm'$`, "$'m'$ と $'cm'$ は、同じ長さかな？"]]) });
        b.add([ctr(`${nv(cm)}×[1/${N}]=#e{${nv(ans)}'cm'}`)], { label: '縮尺をかける', goal: `実際の長さを ${N} でわる`, desc: `縮図の長さは、実際の $[1/${N}]$。だから、$${N}$ でわる`, fresh: true, fig: scaFig(`${nv(ans)}'cm'`, `${nv(x)}'m'`, 1), why: whyN, quiz: choose('縮図の長さは？', `$${nv(ans)}'cm'$`, [[`$${nv(qdiv(x, n))}'cm'$`, "$'m'$ のまま、わっていないかな？"], [`$${nv(qmul(ans, Q(10)))}'cm'$`, 'わり算の位を、もう一度たしかめよう'], [`$${nv(qmul(cm, n))}'cm'$`, '縮図は、実際より大きいかな、小さいかな？']]) });
        return b.done({ answer: `$${nv(ans)}'cm'$`, check: `実際にもどすと、$${nv(ans)}×${N}=${nv(cm)}'cm'$、つまり $${nv(x)}'m'$。もとの長さと同じ！`, doneGoal: '縮図の長さが分かった！' });
      },
    };
  },
};

/* ---- 縮図をかいて高さをはかる ---- */

/** 縮図をはかった長さ（mm まで） */
const mm = (x: number): Rat => Q(Math.round(x * 10), 10);
const readScale = (v: Vals, i: number, long: Rat): Rat => {
  const n = rNum(v.f[i], '縮尺の分母', { int: true, min: 10, max: 100000 });
  const c = toMap(long, n);
  if (10 % c.d) throw new UserError('縮図の長さが、mm でかけない長さになります。縮尺か長さを変えてください');
  if (qnum(c) < 2 || qnum(c) > 20) throw new UserError(`この縮尺では、縮図の長さが ${nt(c)} cm になります。2 cm から 20 cm におさまる縮尺にしてください`);
  return n;
};
interface Mp {
  d: Rat;
  deg: number;
  eye: Rat;
  n: Rat;
}
const readMap = (v: Vals): Mp => {
  const d = rLen(v, 0, '校舎までの長さ'),
    deg = rNum(v.f[1], '見上げる角', { int: true, min: 10, max: 65 }).n,
    eye = rLen(v, 2, '目の高さ');
  return { d, deg, eye, n: readScale(v, 3, d) };
};
const MALT = '目の高さ D から、校舎の上の点 A を見上げた角をはかっている図';
function mapLand(o: Mp): Land {
  const g = 30,
    t = Math.tan((clamp(o.deg, 18, 50) * Math.PI) / 180);
  const W = Math.min(210, 150 / t),
    e = 30,
    x1 = 42 + (210 - W) * 0.5,
    x2 = x1 + W;
  const P: Record<string, P2> = { A: [x2, g + e + W * t], B: [x2, g + e], C: [x1, g + e], D: [x1, g], E: [x2, g] };
  return new Land({ h: Math.round(g + e + W * t + 24), alt: MALT, P, tag: { A: [-6, -13], B: [12, 0], C: [-12, -6], D: [-9, 13], E: [-3, 13] }, back: [...ground(g), ...house(x2, g, 40, e + W * t), ...man(x1, g, e + 4)], pair: ['ABC', 'ABC'] });
}
/** 縮図だけの図（三角形 A′B′C′） */
function mapFig(o: Mp, c: string, a: string, hot: 0 | 1 | 2 = 0): Scene {
  const t = Math.tan((clamp(o.deg, 18, 50) * Math.PI) / 180);
  const W = Math.min(190, 130 / t);
  const x = (343 - W) / 2 - 12,
    y = 40;
  const C: P2 = [x, y],
    B: P2 = [x + W, y],
    A: P2 = [x + W, y + W * t];
  return sheet(Math.round(y + W * t + 28), '縮図にかいた直角三角形 A′B′C′', [
    poly('t0', [A, B, C], { pen: 'b', fill: 0.18, w: 2.8 }),
    ang('r', A, B, C, { right: true, r: 11, pen: 'g' }),
    ang('c', B, C, A, { pen: 'c', r: 24, fill: 0.2 }),
    angTxt('ct', B, C, A, `${o.deg}°`, { pen: 'c', size: 13, d: 42 }),
    ...(hot ? [seg('h', ...(hot === 1 ? ([C, B] as const) : ([B, A] as const)), { pen: 'e', w: 5, hot: true })] : []),
    sideTag('b', C, B, c, A, { pen: hot === 1 ? 'e' : 'k' }),
    sideTag('a', B, A, a, C, { pen: hot === 2 ? 'e' : 'k' }),
    txt('va', A, 'A′', { dx: 0, dy: -13, pen: 'b', size: 15 }),
    txt('vb', B, 'B′', { dx: 11, dy: 12, pen: 'b', size: 15 }),
    txt('vc', C, 'C′', { dx: -14, dy: 6, pen: 'b', size: 15 }),
  ]);
}
const map: Part = {
  kind: {
    k: 'map',
    name: '縮図で校舎の高さ',
    group: G5,
    sub: '見上げた角と、目の高さ',
    form: '校舎から {0} m はなれる\n見上げる角は {1}°\n目の高さは {2} m\n縮尺は {3} 分の1\n校舎の高さは？',
    f: [{ name: '校舎までの長さ', ops: '.', size: 's' }, { name: '見上げる角', ops: '', size: 's' }, { name: '目の高さ', ops: '.', size: 's' }, { name: '縮尺の分母', ops: '', size: 'm' }],
    ex: [vals('map', [20, 35, '1.5', 500]), vals('map', [15, 40, '1.6', 200]), vals('map', [30, 25, '1.4', 500])],
    preview: (v) => {
      const o = readMap(v),
        L = mapLand(o);
      return L.scene({ alt: MALT, angs: [{ a: 'ACB', v: `${o.deg}°` }], labs: [{ s: 'BC', v: nv(o.d) }, { s: 'CD', v: nv(o.eye) }] });
    },
  },
  read(v): Job {
    const o = readMap(v),
      L = mapLand(o),
      N = nv(o.n);
    const labs = [{ s: 'BC', v: nv(o.d) }, { s: 'BE', v: nv(o.eye), pen: 'd' as Pen }];
    const angs: AMk[] = [{ a: 'ACB', v: `${o.deg}°`, pen: 'c' }];
    return {
      text: `校舎：${nt(o.d)}m・${o.deg}°・目の高さ${nt(o.eye)}m・縮尺1/${N}`,
      ask: { text: `校舎から ${M(o.d)} はなれた所から、校舎の上のはし $A$ を見上げると、水平な線との角が $${o.deg}°$ だった。目の高さは ${M(o.eye)}。縮尺 $[1/${N}]$ の縮図をかいて、校舎のおよその高さを求めよう。` },
      start: '相似な小さい三角形をかいて、はかる',
      solve() {
        const b = steps();
        const c = toMap(o.d, o.n),
          a = mm(qnum(c) * Math.tan((o.deg * Math.PI) / 180)),
          cm = qmul(a, o.n),
          m = qdiv(cm, Q(100)),
          all = qadd(m, o.eye);
        b.start([left(`BC=${nv(o.d)}'m'、∠C=${o.deg}°`), left(`"目の高さ："${nv(o.eye)}'m'`)], { label: '図にかく', goal: '相似な小さい三角形をかいて、はかる', desc: '校舎の高さは、直接はかれない。そこで、$△ABC$ と相似な、小さい三角形を紙にかく', fig: L.scene({ alt: MALT, labs, angs }) });
        b.add([ctr(`${nv(o.d)}'m'=${nv(qmul(o.d, Q(100)))}'cm'`), ctr(`B′C′=${nv(qmul(o.d, Q(100)))}×[1/${N}]=#e{${nv(c)}'cm'}`)], {
          label: '縮図の長さを出す',
          goal: '縮図にかく、底の辺の長さを決める',
          desc: "$'m'$ を $'cm'$ に直してから、縮尺をかける",
          fresh: true,
          fig: mapFig(o, `${nv(c)}'cm'`, '', 1),
          quiz: choose("$B′C′$ は、何 $'cm'$ にかく？", `$${nv(c)}'cm'$`, [[`$${nv(qdiv(o.d, o.n))}'cm'$`, "$'m'$ のまま、わっていないかな？"], [`$${nv(qmul(c, Q(10)))}'cm'$`, "$1'm'$ は、何 $'cm'$ だったかな？"], [`$${nv(o.d)}'cm'$`, `$[1/${N}]$ に縮めるよ`]]),
        });
        b.add([left(`B′C′=${nv(c)}'cm'、∠B′=90°、∠C′=${o.deg}°`), left(`"はかると、"A′B′"は約"#e{${nv(a)}'cm'}`)], {
          label: '縮図をかいてはかる',
          goal: '角を同じにして三角形をかき、高さをはかる',
          desc: `直角と $${o.deg}°$ を写してかく。できた図の $A′B′$ を、定規ではかる`,
          fresh: true,
          fig: mapFig(o, `${nv(c)}'cm'`, `${nv(a)}'cm'`, 2),
          why: { title: 'なぜ、小さい図ではかってよいの？', rule: '$∠B$ と $∠C$ が等しいので、2組の角がそれぞれ等しく、**実際の三角形と相似** になる。だから、辺の比も同じ。', blocks: [{ fig: mapFig(o, `${nv(c)}'cm'`, `${nv(a)}'cm'`) }], warn: '角は縮めない。縮めるのは、長さだけ。' },
          quiz: choose('縮図の $∠C′$ は、何度にかく？', `$${o.deg}°$`, [[`$${o.deg}°$ の $[1/${N}]$`, '相似な図形では、角の大きさは変わらないよ'], [`$${90 - o.deg}°$`, 'それは、$∠A′$ の大きさだよ']]),
        });
        b.add([ctr(`AB=${nv(a)}×${N}=${nv(cm)}'cm'=${nv(m)}'m'`)], {
          label: '実際の長さにもどす',
          goal: `はかった長さを ${N} 倍して、m に直す`,
          desc: `実際の長さは、縮図の $${N}$ 倍。$'cm'$ を $'m'$ に直すと、約 $${nv(m)}'m'$`,
          fresh: true,
          fig: L.scene({ alt: MALT, angs, labs: [{ s: 'BC', v: nv(o.d) }, { s: 'AB', v: nv(m), pen: 'e', hot: true }] }),
          quiz: choose('$AB$ は、実際には約何 $\'m\'$？', `$${nv(m)}'m'$`, [[`$${nv(cm)}'m'$`, "まだ $'cm'$ だよ。$'m'$ に直そう"], [`$${nv(qdiv(cm, Q(10)))}'m'$`, "$1'm'$ は、何 $'cm'$ だったかな？"], [`$${nv(a)}'m'$`, 'それは、縮図の長さだよ']]),
        });
        b.add([ctr(`${nv(m)}+#d{${nv(o.eye)}}=#e{${nv(all)}}`)], {
          label: '目の高さをたす',
          goal: '地面からの高さにする',
          desc: `$AB$ は、目の高さより上の部分。目の高さ $${nv(o.eye)}'m'$ をたすと、地面からの高さになる`,
          fresh: true,
          fig: L.scene({ alt: MALT, labs: [{ s: 'AB', v: nv(m), pen: 'e' }, { s: 'BE', v: nv(o.eye), pen: 'd', hot: true }] }),
          why: { title: 'なぜ、目の高さをたすの？', rule: '角は、**目の高さから** はかった。だから、三角形の底は、地面ではなくて、目の高さの所にある。', blocks: [{ fig: L.scene({ alt: MALT, labs: [{ s: 'AB', v: nv(m), pen: 'e' }, { s: 'BE', v: nv(o.eye), pen: 'd' }] }), note: '赤と紫を合わせた長さが、校舎の高さ' }], warn: '目の高さを、たし忘れることが、とても多い。' },
          quiz: choose('校舎の高さは、約何 $\'m\'$？', `$${nv(all)}'m'$`, [[`$${nv(m)}'m'$`, 'それは、目の高さより上の部分だけだよ'], [`$${nv(qsub(m, o.eye))}'m'$`, '目の高さは、たすのかな、ひくのかな？ 図を見よう'], [`$${nv(qadd(all, o.eye))}'m'$`, '目の高さを、2回たしていないかな？']]),
        });
        return b.done({ answer: `約 $${nv(all)}'m'$`, check: `縮図の辺の比 $${nv(c)}:${nv(a)}$ と、実際の辺の比 $${nv(o.d)}:${nv(m)}$ は同じ。はかった長さを使うので、答えは「約」をつける。`, doneGoal: '校舎の高さが求められた！' });
      },
    };
  },
};

/* ---- 池をはさむ2地点 ---- */

interface Po {
  a: Rat;
  b: Rat;
  deg: number;
  n: Rat;
}
const readPond = (v: Vals): Po => {
  const a = rLen(v, 0, 'CA'),
    b = rLen(v, 1, 'CB'),
    deg = rNum(v.f[2], '∠C', { int: true, min: 20, max: 150 }).n;
  const r = qnum(qdiv(a, b));
  if (r < 0.25 || r > 4) throw new UserError('CA と CB の長さが、ちがいすぎます。もう少し近い長さにしてください');
  readScale(v, 3, a);
  return { a, b, deg, n: readScale(v, 3, b) };
};
function pondFig(o: Po, k: 'real' | 'map', l: { ca?: string; cb?: string; ab?: string; hot?: 'ab' | 'c' }): Scene {
  const real = k === 'real';
  const A0 = polar([0, 0], qnum(o.a), 90 + o.deg / 2),
    B0 = polar([0, 0], qnum(o.b), 90 - o.deg / 2);
  const x0 = Math.min(A0[0], 0),
    w = Math.max(B0[0], 0) - x0,
    hh = Math.max(A0[1], B0[1]);
  const box = real ? [230, 150] : [165, 115];
  const s = Math.min(box[0] / w, box[1] / hh),
    H = Math.round(hh * s + 62);
  const f = (p: P2): P2 => [(343 - w * s) / 2 + (p[0] - x0) * s, 26 + p[1] * s];
  const [A, B, C] = [A0, B0, [0, 0] as P2].map(f);
  const m = lerpP(A, B, 0.5),
    len = Math.hypot(A[0] - B[0], A[1] - B[1]);
  const t = (x: string): string => (real ? x : `${x}′`);
  return sheet(H, real ? '池をはさむ2地点 A、B と、両方が見える地点 C を結んだ三角形' : '縮図にかいた三角形 A′B′C′', [
    real && circ('po', [m[0], Math.min(m[1], H - 26 - len * 0.13)], len * 0.38, { ry: Math.min(len * 0.2, 26), pen: 'a', fill: 0.2, w: 1.6, enter: 'none' }),
    real && txt('pt', [m[0], m[1] - 8], '池', { pen: 'a', size: 14 }),
    poly('t0', [A, B, C], { pen: real ? 'a' : 'b', fill: 0.14, w: 2.8 }),
    ang('c', A, C, B, { pen: 'c', r: 24, fill: 0.2, ...(l.hot === 'c' ? { hot: true } : {}) }),
    angTxt('ct', A, C, B, `${o.deg}°`, { pen: 'c', size: 13, d: 44 }),
    l.hot === 'ab' && seg('h', A, B, { pen: 'e', w: 5, hot: true }),
    l.ca ? sideTag('ca', C, A, l.ca, B) : null,
    l.cb ? sideTag('cb', C, B, l.cb, A) : null,
    l.ab ? sideTag('ab', A, B, l.ab, C, { pen: 'e' }) : null,
    txt('va', A, t('A'), { dx: -12, dy: -8, size: 15, pen: real ? 'k' : 'b' }),
    txt('vb', B, t('B'), { dx: 12, dy: -8, size: 15, pen: real ? 'k' : 'b' }),
    txt('vc', C, t('C'), { dx: 0, dy: 15, size: 15, pen: real ? 'k' : 'b' }),
  ]);
}
const pond: Part = {
  kind: {
    k: 'pond',
    name: '池をはさむ2地点',
    group: G5,
    sub: '縮図をかいてはかる',
    form: '池をはさむ A、B の両方が見える地点を C とする\nCA = {0} m、CB = {1} m\n∠C = {2}°\n縮尺は {3} 分の1\nAB の長さは？',
    f: [{ name: 'CA', ops: '.', size: 's' }, { name: 'CB', ops: '.', size: 's' }, { name: '∠C', ops: '', size: 's' }, { name: '縮尺の分母', ops: '', size: 'm' }],
    ex: [vals('pond', [40, 30, 90, 1000]), vals('pond', [25, 30, 60, 500]), vals('pond', [36, 48, 70, 1000])],
    preview: (v) => {
      const o = readPond(v);
      return pondFig(o, 'real', { ca: `${nv(o.a)}'m'`, cb: `${nv(o.b)}'m'` });
    },
  },
  read(v): Job {
    const o = readPond(v),
      N = nv(o.n);
    const L0 = { ca: `${nv(o.a)}'m'`, cb: `${nv(o.b)}'m'` };
    return {
      text: `池：CA=${nt(o.a)}m CB=${nt(o.b)}m ∠C=${o.deg}° 縮尺1/${N}`,
      ask: { text: `池をはさむ2地点 $A$、$B$ の長さを知りたい。両方が見える地点 $C$ をとってはかると、$CA=${nv(o.a)}'m'$、$CB=${nv(o.b)}'m'$、$∠C=${o.deg}°$ だった。縮尺 $[1/${N}]$ の縮図をかいて、$AB$ のおよその長さを求めよう。` },
      start: '相似な三角形を縮図にかいて、はかる',
      solve() {
        const b = steps();
        const [p, q] = [o.a, o.b].map((x) => toMap(x, o.n)),
          rad = (o.deg * Math.PI) / 180,
          r = mm(Math.sqrt(qnum(p) ** 2 + qnum(q) ** 2 - 2 * qnum(p) * qnum(q) * Math.cos(rad))),
          cm = qmul(r, o.n),
          m = qdiv(cm, Q(100));
        const L1 = { ca: `${nv(p)}'cm'`, cb: `${nv(q)}'cm'` };
        b.start([left(`CA=${nv(o.a)}'m'、CB=${nv(o.b)}'m'`), left(`∠C=${o.deg}°`)], { label: '図にかく', goal: '相似な三角形を縮図にかいて、はかる', desc: '$AB$ は、池があって、直接はかれない。分かるのは、$CA$、$CB$ と、その間の角', fig: pondFig(o, 'real', { ...L0, ab: '？', hot: 'ab' }) });
        b.add([left(`C′A′=${nv(qmul(o.a, Q(100)))}×[1/${N}]=${nv(p)}'cm'`), left(`C′B′=${nv(qmul(o.b, Q(100)))}×[1/${N}]=${nv(q)}'cm'`)], {
          label: '縮図の長さを出す',
          goal: '縮図にかく、2つの辺の長さを決める',
          desc: "$'m'$ を $'cm'$ に直してから、どちらにも同じ縮尺をかける",
          fresh: true,
          fig: pondFig(o, 'real', L0),
          quiz: choose("$C′A′$ は、何 $'cm'$ にかく？", `$${nv(p)}'cm'$`, [[`$${nv(qdiv(o.a, o.n))}'cm'$`, "$'m'$ のまま、わっていないかな？"], [`$${nv(qmul(p, Q(10)))}'cm'$`, "$1'm'$ は、何 $'cm'$ だったかな？"], [`$${nv(qdiv(p, Q(10)))}'cm'$`, 'わり算の位を、もう一度たしかめよう']]),
          why: { title: 'なぜ、cm に直してからかけるの？', rule: "縮図は $'cm'$ ではかる。先に単位をそろえておくと、縮尺をかけるだけでよい。", blocks: [{ lines: [ctr(`${nv(o.a)}'m'=${nv(qmul(o.a, Q(100)))}'cm'`), ctr(`${nv(qmul(o.a, Q(100)))}÷${N}=${nv(p)}`)] }], warn: "$1'm'=100'cm'$ を、忘れないこと。" },
        });
        b.add([left(`C′A′=${nv(p)}'cm'、C′B′=${nv(q)}'cm'、∠C′=${o.deg}°`), left(`"はかると、"A′B′"は約"#e{${nv(r)}'cm'}`)], {
          label: '縮図をかいてはかる',
          goal: '間の角を同じにして三角形をかき、はかる',
          desc: `角 $${o.deg}°$ を写して、2つの辺をとる。$A′$ と $B′$ を結んで、定規ではかる`,
          fresh: true,
          fig: pondFig(o, 'map', { ...L1, ab: `${nv(r)}'cm'`, hot: 'ab' }),
          why: { title: 'なぜ、この図は相似なの？', rule: '**2組の辺の比とその間の角がそれぞれ等しい** から。2つの辺を同じ縮尺で縮めて、間の角はそのままにした。', blocks: [{ fig: pondFig(o, 'map', { ...L1, hot: 'c' }), note: '$CA:C′A′$ と $CB:C′B′$ が同じ比で、$∠C=∠C′$' }], warn: '角は縮めない。縮めるのは、長さだけ。' },
          quiz: choose('この縮図が、実際の三角形と相似なのは、なぜ？', '2組の辺の比とその間の角がそれぞれ等しい', [['2組の角がそれぞれ等しい', 'はかった角は、いくつかな？'], ['3組の辺の比がすべて等しい', '$AB$ の長さは、まだ分かっていないよ'], ['2組の辺とその間の角がそれぞれ等しい', 'それは、合同条件だよ。長さは、縮めているね']]),
        });
        b.add([ctr(`AB=${nv(r)}×${N}=${nv(cm)}'cm'=#e{${nv(m)}'m'}`)], {
          label: '実際の長さにもどす',
          goal: `はかった長さを ${N} 倍して、m に直す`,
          desc: `実際の長さは、縮図の $${N}$ 倍。$'cm'$ を $'m'$ に直す`,
          fresh: true,
          fig: pondFig(o, 'real', { ...L0, ab: `${nv(m)}'m'`, hot: 'ab' }),
          quiz: choose('$AB$ は、実際には約何 $\'m\'$？', `$${nv(m)}'m'$`, [[`$${nv(cm)}'m'$`, "まだ $'cm'$ だよ。$'m'$ に直そう"], [`$${nv(qdiv(cm, Q(10)))}'m'$`, "$1'm'$ は、何 $'cm'$ だったかな？"], [`$${nv(r)}'m'$`, 'それは、縮図の長さだよ']]),
        });
        return b.done({ answer: `約 $${nv(m)}'m'$`, check: `$CA$ と $AB$ の比は、縮図で $${nv(p)}:${nv(r)}$、実際で $${nv(o.a)}:${nv(m)}$。縮図の長さは、どれも実際の $${N}$ 分の1なので、同じ比になる。はかった長さを使うので、「約」をつける。`, doneGoal: '池の向こうまでの長さが分かった！' });
      },
    };
  },
};

export const USES: Part[] = [sca, shad, wall, lamp, river, map, pond];
