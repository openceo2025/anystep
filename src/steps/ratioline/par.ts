/* 平行線と線分の比：3本・4本の平行線、台形。 */
import { qabs } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { lerpP, type P2 } from '../../figure/geom.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, say } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { Q, fL, fX, less, lenNg, nt, nv, oneX, opt, qadd, qdiv, qeq, qmul, qnum, qsub, rLen, rLenX, type Job, type Part, type Rat } from './base.ts';
import { Desk, Pic, slideLine, type Fill } from './fig.ts';
import { prop, t4 } from './prop.ts';
import { clamp } from './tri.ts';
import { solveTwo, type TwoLook } from './two.ts';
import { twoPart, type Ctx } from './twokind.ts';

export const G_PAR = '平行線と比';

/* ---- 3本の平行線 ---- */

/** よこの平行線。名前は右のはし */
function levels(ys: readonly number[], names: readonly string[]): { back: El[]; lines: [P2, P2][] } {
  return {
    back: ys.flatMap((y, i): El[] => [
      seg(`lv${i}`, [10, y], [318, y], { w: 2, enter: 'none' }),
      seg(`lp${i}`, [292, y], [308, y], { w: 2, par: 1, enter: 'none' }),
      txt(`ln${i}`, [330, y], names[i], { size: 16, enter: 'none' }),
    ]),
    lines: ys.map((y): [P2, P2] => [[10, y], [318, y]]),
  };
}
const TOP = 186,
  BOT = 30;
/** 2本の直線の、よこのずれ。長さの比（L1:L2）に合わせて、かたむきを決める */
function slants(L1: number, L2: number, least: number, most: number): [number, number] {
  const H = TOP - BOT,
    s = (H * Math.hypot(1, least / H)) / Math.min(L1, L2);
  const dx = (L: number): number => clamp(Math.sqrt(Math.max(0, (L * s) ** 2 - H * H)), least, most);
  return [dx(L1), dx(L2)];
}
function threePic(c: Ctx): Pic {
  const x = c.opts[0] === 'x';
  const r = clamp(c.r, 0.2, 0.8),
    g = (n: string): number => (c.all.has(n) ? qnum(c.all.get(n)!) : 1);
  const y = [TOP, TOP - (TOP - BOT) * r, BOT];
  const [d1, d2] = slants(g('AC'), g('DF'), x ? 84 : 26, x ? 120 : 104);
  let P: Record<string, P2>;
  if (x) {
    /* 交わる所は、広いほうの段のまん中あたりにする（まん中の平行線の上だと、点の名前が重なる） */
    const t = r > 0.5 ? r * 0.45 : 1 - (1 - r) * 0.45;
    const A = -d1 * t,
      D = d2 * t;
    P = { A: [A, y[0]], B: [A + d1 * r, y[1]], C: [A + d1, y[2]], D: [D, y[0]], E: [D - d2 * r, y[1]], F: [D - d2, y[2]] };
  } else P = { A: [d1, y[0]], B: [d1 * (1 - r), y[1]], C: [0, y[2]], D: [d1 + 74, y[0]], E: [d1 + 74 + d2 * r, y[1]], F: [d1 + 74 + d2, y[2]] };
  const by: P2 = [P.A[0] - P.D[0], 0];
  P.G = [P.E[0] + by[0], y[1]];
  P.H = [P.F[0] + by[0], y[2]];
  const xs = Object.values(P).map((p) => p[0]),
    lo = Math.min(...xs),
    hi = Math.max(...xs),
    k = Math.min(1, 226 / (hi - lo)),
    ox = 46 + (226 - k * (hi - lo)) / 2;
  P = Object.fromEntries(Object.entries(P).map(([n, p]) => [n, [ox + (p[0] - lo) * k, p[1]] as P2]));
  const lv = levels(y, ['ℓ', 'm', 'n']);
  return new Pic({ P, h: 214, edges: ['AC', 'DF'], later: 'GH', auxs: ['AH'], ...lv, alt: x ? '平行な3直線に、とちゅうで交わる2直線がひかれた図' : '平行な3直線に、2直線がひかれた図' });
}
const whySlide = (p: Pic): Why => {
  const f = (k: number): Scene => {
    const s = p.scene({ fill: k === 1 ? [{ id: 'bg', t: 'ACH', pen: 'b', f: 0.13 }, { id: 'sm', t: 'ABG', pen: 'a', f: 0.26 }] : [] });
    const by = (p.P.A[0] - p.P.D[0]) * k;
    return { ...s, els: [...s.els, seg('gl', [p.P.D[0] + by, p.P.D[1]], [p.P.F[0] + by, p.P.F[1]], { pen: 'c', w: 4, enter: 'none' })] };
  };
  return why('平行にずらしても、いいの？', '平行にずらすと、できる四角形は**平行四辺形**。向かい合う辺は等しいから、$AG=DE$、$GH=EF$ で、長さは変わらない。', [{ play: [f(0), f(0.5), f(1)], note: 'ずらすと、頂点 A のピラミッド形があらわれる。だから、三角形と比の定理が使える' }], '平行線が何本あっても、2直線がどんなかたむきでも、同じように言えるよ。');
};
const three = twoPart({
  k: 'three',
  name: '3本の平行線',
  group: G_PAR,
  sub: '2直線が交わる図も',
  form: '平行な3直線と、2本の線\n（単位は cm）\n2本の線は {a}\n1本めの線\nAB = {0}　BC = {1}　AC = {2}\n2本めの線\nDE = {3}　EF = {4}　DF = {5}',
  f: ['AB', 'BC', 'AC', 'DE', 'EF', 'DF'],
  o: [opt('2直線のようす', [['sep', '交わらない'], ['x', '間で交わる']])],
  ex: [[{ AB: 6, BC: 9, DE: 8, EF: 'x' }, ['sep']], [{ AB: 4, BC: 6, DE: 'x', EF: 9 }, ['x']], [{ AB: 6, AC: 15, DE: 'x', DF: 20 }, ['sep']], [{ AB: 5, BC: 'x', DE: 4, DF: 12 }, ['sep']]],
  two: () => ({
    rows: [
      { u: 'AB', l: 'BC', w: 'AC' },
      { u: 'DE', l: 'EF', w: 'DF' },
    ],
  }),
  bad: '3直線が平行になりません',
  intro: (c) => `平行な3直線 $ℓ$、$m$、$n$ に、1本の直線が点 $A$、$B$、$C$ で、もう1本の直線が点 $D$、$E$、$F$ で交わっている。${c.opts[0] === 'x' ? '（2直線は、とちゅうで交わる）' : ''}`,
  title: (c) => (c.opts[0] === 'x' ? '平行線（交わる）' : '平行線3本'),
  pic: threePic,
  start: () => '上から順に、$ℓ$、$m$、$n$ にはさまれた線分の長さを見る',
  open(b, d, _c, seen) {
    d.aux = ['AH'];
    d.pts = 'GH';
    const f1 = d.look();
    const by: P2 = [d.pic.P.A[0] - d.pic.P.D[0], 0];
    b.group({
      label: '平行にずらす',
      goal: '平行線の図を、見なれた三角形の形にする',
      desc: '直線 $DF$ を、点 $D$ が点 $A$ に重なるまで平行にずらす',
      quiz: choose('三角形の形をつくるには、どうする？', '直線 $DF$ を、$D$ が $A$ に重なるまで平行にずらす', [
        ['直線 $DF$ を、$D$ のまわりに回す', '回すと、線の向きが変わってしまう。長さと向きを変えずに動かそう'],
        ['直線 $m$ だけを、下にずらす', '$m$ を動かすと、切り分けられた長さが変わってしまうよ'],
      ]),
    });
    seen.add('slide');
    b.step([ctr('AG=DE'), ctr('GH=EF')], { label: '長さを写す', desc: 'ずらした線は $AH$。向かい合う辺だから、長さは変わらない', fig: f1, ...slideLine(f1, d.pic.pts('DEF'), by, 'c'), why: whySlide(d.pic) });
    b.step(ctr('#a{△ABG}∽#b{△ACH}'), { label: 'ピラミッド形が見える', desc: '$BG//CH$ なので、頂点 $A$ のピラミッド形ができた。$AB:BC=AG:GH$ が言える', fig: d.look({ fill: [{ id: 'bg', t: 'ACH', pen: 'b', f: 0.13 }, { id: 'sm', t: 'ABG', pen: 'a', f: 0.26 }] }) });
  },
  look: (d) => ({
    look: () => ({ fill: [{ id: 'bg', t: 'ACH', pen: 'b', f: 0.07 }, { id: 'sm', t: 'ABG', pen: 'a', f: 0.12 }] }),
    why: () => {
      const s = d.pic.scene({ hi: [{ s: 'AB', pen: 'a' }, { s: 'DE', pen: 'a' }, { s: 'BC', pen: 'b' }, { s: 'EF', pen: 'b' }] });
      return why('どの線分と、どの線分が対応するの？', '**同じ2本の平行線にはさまれた線分**どうしが対応する。上の段は上の段、下の段は下の段。', [{ fig: s, note: '青は $ℓ$ と $m$ の間、だいだいは $m$ と $n$ の間' }], '平行線そのものの長さ（$AD$ や $BE$）は、この比とは関係がないよ。');
    },
    desc: (_a, _b, pair) => (pair.join('') === 'ul' ? '平行線は、2本の直線を同じ比に切り分ける' : '「一部と全体」の比も、2本の直線で等しい'),
    bad: (_a, _b, [x, y, z, w]) => [
      [x, y, w, z, '左は「上：下」の順かな？ 右も、同じ段の順にそろえよう'],
      ['AB', 'BC', 'AD', 'BE', '$AD$ や $BE$ は、平行線の上の長さ。切り分けられた線分を見よう'],
      /* 左と右の片方だけを、全体の長さ（か、全体でない長さ）に取りかえた式 */
      w === 'DF' || w === 'AC' ? [x, y, z, w === 'DF' ? (z === 'DE' ? 'EF' : 'DE') : z === 'AB' ? 'BC' : 'AB', '左は「一部と全体」。右も、全体の長さとくらべよう'] : [x, y, z, w === 'DE' || w === 'EF' ? 'DF' : 'AC', '片方だけが、全体の長さになっているよ'],
      [x, w, z, y, '同じ段にある線分どうしが、対応するよ'],
    ],
  }),
  done: '',
});

/* ---- 4本の平行線 ---- */

const F4 = ['AB', 'BC', 'CD', 'EF', 'FG', 'GH'];
const PEN4 = ['a', 'b', 'd'] as const;
function read4(v: Vals): { L: (Rat | string)[]; full: Rat[]; xs: number[] } {
  const L = F4.map((n, i) => rLenX(v, i, n));
  L.forEach((x, i) => {
    if (!x) throw new UserError(`${F4[i]} が空です。数か、求める長さの x、y を入れてください`);
  });
  const xs = [0, 1, 2, 3, 4, 5].filter((i) => typeof L[i] === 'string');
  if (!xs.length || !L.includes('x')) throw new UserError('求めたい長さの欄に x を入れてください');
  if (xs.length > 2 || new Set(xs.map((i) => L[i])).size < xs.length) throw new UserError('求められるのは x と y の1つずつです。ほかの欄には、数を入れてください');
  const full = L.map((x) => (typeof x === 'string' ? null : x));
  const both = [0, 1, 2].filter((i) => full[i] && full[i + 3]);
  if (!both.length) throw new UserError('上下の線で、同じ段の長さが両方とも分かっている所が1つ要ります。x と y の場所を変えてください');
  const lost = [0, 1, 2].find((i) => !full[i] && !full[i + 3]);
  if (lost !== undefined) throw new UserError(`${F4[lost]} と ${F4[lost + 3]} の両方が分からないと、求められません。どちらか片方には数を入れてください`);
  const [p, q] = [full[both[0]]!, full[both[0] + 3]!];
  for (const i of both) if (!qeq(qmul(full[i]!, q), qmul(full[i + 3]!, p))) throw new UserError(`${F4[both[0]]}：${F4[both[0] + 3]} と ${F4[i]}：${F4[i + 3]} が等しくないので、4直線が平行になりません。長さを見なおしてください`);
  for (const i of [0, 1, 2]) {
    if (!full[i]) full[i] = qdiv(qmul(full[i + 3]!, p), q);
    if (!full[i + 3]) full[i + 3] = qdiv(qmul(full[i]!, q), p);
  }
  if (full.some((x) => qnum(x!) > 999)) throw new UserError('長さがとても長くなってしまいます。もっと近い長さにしてください');
  xs.sort((a, b) => String(L[a]).localeCompare(String(L[b])));
  return { L: L as (Rat | string)[], full: full as Rat[], xs };
}
function pic4(full: Rat[]): Pic {
  const a = full.slice(0, 3).map(qnum),
    s0 = a.reduce((x, y) => x + y, 0),
    w0 = a.map((x) => Math.max(0.24, x / s0)),
    s1 = w0.reduce((x, y) => x + y, 0),
    w = w0.map((x) => x / s1);
  const H = 176,
    y = [0, w[0], w[0] + w[1], 1].map((t) => 204 - H * t);
  const s2 = full.slice(3).map(qnum).reduce((x, z) => x + z, 0);
  const k = Math.hypot(H, 24) / Math.min(s0, s2);
  const dx = (L: number): number => clamp(Math.sqrt(Math.max(0, (L * k) ** 2 - H * H)), 24, 96);
  const d1 = dx(s0),
    d2 = dx(s2),
    x0 = 60 + (190 - d1 - d2) / 2;
  const at = (i: number): number => (204 - y[i]) / H;
  const P: Record<string, P2> = {};
  [...'ABCD'].forEach((n, i) => (P[n] = [x0 + d1 * (1 - at(i)), y[i]]));
  [...'EFGH'].forEach((n, i) => (P[n] = [x0 + d1 + 48 + d2 * at(i), y[i]]));
  return new Pic({ P, h: 230, edges: ['AD', 'EH'], ...levels(y, ['ℓ', 'm', 'n', 'p']), alt: '平行な4直線に、2直線がひかれた図' });
}
const desk4 = (r: ReturnType<typeof read4>): Desk => {
  const d = new Desk(pic4(r.full));
  F4.forEach((n, i) => {
    const x = r.L[i];
    if (typeof x === 'string') d.put(n, x, 'e');
    else d.put(n, nv(x));
  });
  return d;
};
const four: Part = {
  kind: {
    k: 'four',
    name: '4本の平行線',
    group: G_PAR,
    sub: '3つの段に切り分ける',
    form: '平行な4直線と、2本の線\n（単位は cm）\n1本めの線\nAB = {0}　BC = {1}　CD = {2}\n2本めの線\nEF = {3}　FG = {4}　GH = {5}',
    f: F4.map(fX),
    ex: [vals('four', [4, 6, 'x', 6, 'y', 12]), vals('four', [3, 'x', 6, 4, 8, 'y']), vals('four', ['x', 6, 9, 5, 'y', 15])],
    note: '上の段から順に入れる。求める長さに x、y を入れる',
    preview: (v) => desk4(read4(v)).look(),
  },
  read(v): Job {
    const r = read4(v);
    const g = F4.map((n, i) => (typeof r.L[i] === 'string' ? '' : `$${n}=${nv(r.L[i] as Rat)}'cm'$`)).filter(Boolean).join('、');
    const xs = r.xs.map((i) => `$${F4[i]}=${r.L[i] as string}'cm'$`).join('、');
    return {
      text: `平行線4本 ${F4.map((_, i) => (typeof r.L[i] === 'string' ? (r.L[i] as string) : nt(r.L[i] as Rat))).slice(0, 3).join('・')} と ${F4.map((_, i) => (typeof r.L[i] === 'string' ? (r.L[i] as string) : nt(r.L[i] as Rat))).slice(3).join('・')}`,
      ask: { text: `平行な4直線 $ℓ$、$m$、$n$、$p$ に、1本の直線が点 $A$、$B$、$C$、$D$ で、もう1本の直線が点 $E$、$F$、$G$、$H$ で交わっている。\n${g}、\n${xs} のとき、${r.xs.map((i) => `$${r.L[i] as string}$`).join('、')} の値を求めよう。` },
      start: '等しい比を見つけて、長さを求める',
      solve() {
        const b = steps(),
          d = desk4(r),
          seen = new Set<string>();
        b.start(say(`${g}\n求めるのは ${r.xs.map((i) => `$#e{${r.L[i] as string}}=${F4[i]}$`).join('、')}`), { label: '図に書きこむ', goal: '分かっている長さを、図に書く', desc: '平行線が4本なので、段は3つある', fig: d.look() });
        const all3 = [0, 1, 2].flatMap((i) => [{ s: F4[i], pen: PEN4[i] }, { s: F4[i + 3], pen: PEN4[i] }]);
        const base = [0, 1, 2].find((i) => typeof r.L[i] !== 'string' && typeof r.L[i + 3] !== 'string')!;
        b.add(ctr('#a{AB}:#b{BC}:#d{CD}=#a{EF}:#b{FG}:#d{GH}'), {
          label: '同じ段を組にする',
          goal: '平行線の同じ段にある線分を、組にする',
          desc: '平行線が何本あっても、2本の直線は同じ比に切り分けられる',
          why: why('4本でも、同じ比になるの？', '線を1本ずつ見れば、どの**となり合う3本**でも「3本の平行線」の図。だから、つないで1つの比にできる。', [
            { play: [d.pic.scene({ hi: all3.slice(0, 4) }), d.pic.scene({ hi: all3.slice(2) }), d.pic.scene({ hi: all3 })], note: '上の3本 → 下の3本 → 全体。まん中の段が、2つの比をつないでいる' },
          ]),
          quiz: choose('長さが2つとも分かっている段は、どれ？', `$${F4[base]}$ と $${F4[base + 3]}$`, [0, 1, 2].filter((i) => i !== base && (typeof r.L[i] === 'string' || typeof r.L[i + 3] === 'string')).map((i): [string, string] => [`$${F4[i]}$ と $${F4[i + 3]}$`, '図をよく見よう。その段には、まだ分からない長さがあるよ'])),
          fig: d.look({ hi: all3 }),
        });
        for (const i of r.xs) {
          const k = i % 3,
            up = i < 3;
          const [p, q] = k < base ? [k, base] : [base, k];
          const row = (o: number): string[] => [F4[p + o], F4[q + o]];
          const known = up ? row(3) : row(0),
            mine = up ? row(0) : row(3);
          const T = (n: string, j: number): ReturnType<typeof t4> => t4(n, F4.indexOf(n) === i ? null : r.full[F4.indexOf(n)], PEN4[j]);
          const x = r.L[i] as string;
          const bad = [
            [known[0], known[1], mine[1], mine[0], '左は上から順かな？ 右も、同じ段の順にそろえよう'],
            [known[0], mine[1], mine[0], known[1], '同じ段にある線分どうしが、対応するよ'],
            [known[0], F4[3 - p - q + (up ? 3 : 0)], mine[0], mine[1], '比べる段が、左と右でちがっているよ'],
          ];
          const val = (n: string): number => qnum(r.full[F4.indexOf(n)]);
          const ng = bad.filter((z) => Math.abs(val(z[0]) * val(z[3]) - val(z[1]) * val(z[2])) > 1e-9).map((z): [string, string] => [`$${z[0]}:${z[1]}=${z[2]}:${z[3]}$`, z[4]]);
          prop(b, d, [T(known[0], p), T(known[1], q), T(mine[0], p), T(mine[1], q)], {
            x,
            desc: `$${x}$ の段と、両方の長さが分かっている段を使う`,
            seen,
            quiz: choose(`$${x}$ を求める式は、どれ？`, `$${known[0]}:${known[1]}=${mine[0]}:${mine[1]}$`, ng),
            why: seen.has('pick')
              ? null
              : why('どの段を使えばいいの？', '比の式で、分からない長さは**1つだけ**にする。だから、2つとも長さが分かっている段を、相手にえらぶ。', [
                  { fig: d.look({ hi: [{ s: F4[base], pen: 'c' }, { s: F4[base + 3], pen: 'c' }] }), note: '緑の段は、両方の長さが分かっている' },
                ]),
          });
          seen.add('pick');
        }
        const tot = (o: number): Rat => qadd(qadd(r.full[o], r.full[o + 1]), r.full[o + 2]);
        return b.done({
          answer: r.xs.map((i) => `$${r.L[i] as string}=${nv(r.full[i])}$`).join('、'),
          check: `左の線は $${r.full.slice(0, 3).map(nv).join(', ')}$、右の線は $${r.full.slice(3).map(nv).join(', ')}$。どの段も、右は左の $${nv(qdiv(tot(3), tot(0)))}$ 倍になっている！`,
          doneGoal: '等しい比から、長さが求められた！',
        });
      },
    };
  },
};

/* ---- 台形 ---- */

/** ピラミッド形で、小さい底辺と大きい底辺を比べるときの言葉（台形の中の三角形で使う） */
export function baseLook(sm: string, bg: string, u: string, l: string, w: string, p: string, q: string): TwoLook {
  return {
    slip: true,
    look: () => ({ fill: [{ id: 'bg', t: bg, pen: 'b', f: 0.13 }, { id: 'sm', t: sm, pen: 'a', f: 0.24 }] }),
    why: () => why(`$${u}$ と $${w}$ を比べるのは、なぜ？`, `$${p}//${q}$ だから、$△${sm}$ と $△${bg}$ は相似。$${p}$ と $${q}$ に対応するのは、三角形の辺の $${u}$ と $${w}$。`, [{ lines: [ctr(`△#a{${sm}}∽△#d{${bg}}`), ctr(`#a{${u}}:#d{${w}}=#a{${p}}:#d{${q}}`)], note: '対応する頂点の順に書くと、辺の組が見える' }], `$${l}$ は、どちらの三角形の辺でもないよ。`),
    desc: () => `$${p}//${q}$ なので、$△${sm}∽△${bg}$。三角形の辺どうしで比べる`,
    bad: (_d, _s, [a, c, e, f]) => [
      [u, l, p, q, `$${l}$ は、どちらの三角形の辺でもないよ。大きい三角形の辺は、どこからどこまで？`],
      [a, c, f, e, '左の比と右の比で、小さい三角形と大きい三角形の順をそろえよう'],
      [l, w, p, q, `$${p}$ のある三角形の辺は、$${u}$ と $${l}$ のどちらかな？`],
    ],
  };
}
interface Trap {
  AD: Rat;
  BC: Rat;
  EF: Rat;
  AE: Rat;
  EB: Rat;
  x: 'AD' | 'EF' | 'BC';
  m: 'par' | 'dia';
}
function readTrap(v: Vals): Trap {
  const names = ['AD', 'BC', 'EF'];
  const L = names.map((n, i) => rLenX(v, i, n));
  const i = oneX(L, names, 'AD、BC、EF のうち2つ');
  const AE = rLen(v, 3, 'AE'),
    EB = rLen(v, 4, 'EB');
  const m0 = rOpt(v, 0, ['par', 'dia'] as const);
  const AB = qadd(AE, EB);
  const AD = i === 0 ? qdiv(qsub(qmul(L[2] as Rat, AB), qmul(L[1] as Rat, AE)), EB) : (L[0] as Rat);
  if (AD.n <= 0) throw new UserError('この長さでは、AD が 0 以下になってしまいます。EF を、もっと長くしてください');
  const EF = i === 2 ? qdiv(qadd(qmul(AD, EB), qmul(L[1] as Rat, AE)), AB) : (L[2] as Rat);
  const BC = i === 1 ? qadd(AD, qdiv(qmul(qsub(EF, AD), AB), AE)) : (L[1] as Rat);
  if (qeq(AD, BC)) throw new UserError('AD と BC が同じ長さだと、平行四辺形になります。ちがう長さにしてください');
  if (BC.n <= 0) throw new UserError('この長さでは、BC が 0 以下になってしまいます。EF を、もっと長くしてください');
  if (AD.d > 60 || EF.d > 60 || BC.d > 60) throw new UserError('答えが、とても細かい分数になってしまいます。もっと簡単な長さにしてください');
  if (qnum(AD) > 999) throw new UserError('AD がとても長くなってしまいます。EF を、BC にもっと近い長さにしてください');
  if (qnum(BC) > 999) throw new UserError('BC がとても長くなってしまいます。EF を、AD にもっと近い長さにしてください');
  /* A から DC に平行な線は、BC のほうが長いときだけ、台形の中に入る。AD を求めるときは、その線では長さを写せないので、対角線で解く */
  return { AD, BC, EF, AE, EB, x: (['AD', 'BC', 'EF'] as const)[i], m: i === 0 || less(BC, AD) ? 'dia' : m0 };
}
/** 台形の図。r = AE ÷ AB。G は補助線と EF の交点 */
export function trapPic(ad: number, bc: number, r: number, m: 'par' | 'dia' | 'both', h: number = 228): Pic {
  const s = 236 / Math.max(ad, bc),
    a = Math.max(ad * s, 56),
    c = Math.max(bc * s, 56),
    k = clamp(r, 0.2, 0.8);
  const y1 = h - 26,
    y0 = 38,
    l = a < c ? [52 + (c - a) * 0.36, 52] : [52, 52 + (a - c) * 0.36];
  const A: P2 = [l[0], y1],
    D: P2 = [l[0] + a, y1],
    B: P2 = [l[1], y0],
    C: P2 = [l[1] + c, y0];
  const E = lerpP(A, B, k),
    F = lerpP(D, C, k);
  const P: Record<string, P2> = { A, B, C, D, E, F };
  if (m === 'par') {
    P.H = [C[0] - a, y0];
    P.G = [F[0] - a, F[1]];
  } else P.G = lerpP(A, C, k);
  return new Pic({ P, h, edges: ['AB', 'BC', 'CD', 'AD', 'EF'], later: 'GH', auxs: [m === 'par' ? 'AH' : 'AC'], alt: '台形 ABCD の辺 AB の上の点 E から、BC に平行な線 EF をひいた図' });
}
const trapDesk = (t: Trap): Desk => {
  const d = new Desk(trapPic(qnum(t.AD), qnum(t.BC), qnum(t.AE) / qnum(qadd(t.AE, t.EB)), t.m));
  for (const n of ['AD', 'BC', 'EF', 'AE', 'EB'] as const) d.put(n, n === t.x ? 'x' : nv(t[n]), n === t.x ? 'e' : undefined);
  d.par = [['AD', 1], ['EF', 1], ['BC', 1]];
  return d;
};
/** 「長さは？」の問い（2つの長さをたす・ひくところで使う） */
export const valueQ = (t: string, r: Rat, va: Rat, vb: Rat, a: string, b: string): Quiz[] => {
  const plus = qeq(qadd(va, vb), r);
  return chooseVal(`$${t}$ の長さは？`, `$${nv(r)}'cm'$`, lenNg(r, [[plus ? qabs(qsub(va, vb)) : qadd(va, vb), plus ? `図で見ると、$${a}$ と $${b}$ はつながっているよ` : `図で見ると、$${b}$ は $${a}$ に重なっているよ`], [va, `それは $${a}$ だけの長さだよ`], [vb, `それは $${b}$ だけの長さだよ`]], undefined, [qadd(r, Q(1)), '計算を、もう一度たしかめよう']));
};
/** 2つの長さを、たす・ひく手。図に答えを書きこむ。
 * どうたすかが、もう前の手の式に出ているときは、quiz を 'value' にして、長さのほうを問う */
export function plusStep(b: Builder, d: Desk, o: { t: string; a: string; b: string; op: '+' | '-'; va: Rat; vb: Rat; label: string; goal: string; desc: string; pens?: [string, string]; final?: string; why?: Why; quiz?: 'value'; fill?: Fill[] }): Rat {
  const r = o.op === '+' ? qadd(o.va, o.vb) : qsub(o.va, o.vb);
  const [p, q] = o.pens ?? (o.op === '+' ? ['a', 'b'] : ['d', 'b']);
  b.group({
    label: o.label,
    goal: o.goal,
    desc: o.desc,
    ...(o.quiz === 'value'
      ? { quiz: valueQ(o.t, r, o.va, o.vb, o.a, o.b) }
      : { quiz: choose(`$${o.t}$ の長さは、どうやって出す？`, `$${o.a}${o.op}${o.b}$`, [[o.op === '+' ? `$${o.a}-${o.b}$` : `$${o.a}+${o.b}$`, o.op === '+' ? `図で見ると、$${o.t}$ は $${o.a}$ より長いよ` : `図で見ると、$${o.t}$ は $${o.a}$ より短いよ`], [`$[(${o.a}+${o.b})/2]$`, 'まん中とはかぎらないよ。図のつながりを見よう']]) }),
  });
  b.step(ctr(`${o.t}=#${p}{${o.a}}${o.op}#${q}{${o.b}}`), { label: '式を立てる', desc: o.desc, fig: d.look({ ...(o.fill ? { fill: o.fill } : {}), hi: [{ s: o.a, pen: p as 'a' }, { s: o.b, pen: q as 'b', hot: true }] }), ...(o.why ? { why: o.why } : {}) });
  d.put(o.t, nv(r), o.final ? 'e' : 'd');
  b.step(ctr(`${o.final ? `#e{${o.final}}` : o.t}=${nv(o.va)}${o.op}${nv(o.vb)}=${nv(r)}`), { label: '計算する', desc: `$${o.t}=${nv(r)}'cm'$。図に書きこむ`, fig: d.look({ hi: [{ s: o.t, pen: o.final ? 'e' : 'd', hot: true }] }) });
  return r;
}
const trap: Part = {
  kind: {
    k: 'trap',
    name: '台形と平行な線分',
    group: G_PAR,
    sub: 'AD//EF//BC のときの長さ',
    form: '台形 ABCD で、AD // EF // BC\nE は辺 AB 上、F は辺 DC 上\n（単位は cm）\nAD = {0}　BC = {1}　EF = {2}\nAE = {3}　EB = {4}\n補助線：{a}',
    f: [fX('AD'), fX('BC'), fX('EF'), fL('AE'), fL('EB')],
    o: [opt('補助線', [['par', 'DC に平行な線'], ['dia', '対角線 AC']])],
    ex: [vals('trap', [5, 11, 'x', 4, 2], ['par']), vals('trap', [6, 12, 'x', 3, 6], ['dia']), vals('trap', [4, 'x', 8, 4, 3], ['par']), vals('trap', ['x', 12, 10, 2, 1], ['dia'])],
    note: '求める長さ（AD、BC、EF のどれか）に x を入れる。AD を求めるときは、対角線をひいて解く',
    preview: (v) => trapDesk(readTrap(v)).look(),
  },
  read(v): Job {
    const t = readTrap(v);
    const names = (['AD', 'BC', 'EF', 'AE', 'EB'] as const).filter((n) => n !== t.x);
    const g = names.map((n) => `$${n}=${nv(t[n])}'cm'$`).join('、');
    return {
      text: `台形 AD//EF//BC ${names.map((n) => `${n}=${nt(t[n])}`).join(' ')} → ${t.x}`,
      ask: { text: `$AD//BC$ の台形 $ABCD$ で、辺 $AB$ 上に点 $E$、辺 $DC$ 上に点 $F$ があり、$AD//EF//BC$ である。\n${g} のとき、$${t.x}$ の長さを求めよう。` },
      start: `補助線をひいて、${t.x} の長さを求める`,
      solve: () => solveTrap(t, g),
    };
  },
};
function solveTrap(t: Trap, g: string): ReturnType<Job['solve']> {
  const b = steps(),
    d = trapDesk(t),
    seen = new Set<string>();
  const AB = qadd(t.AE, t.EB);
  const K = new Map([['AE', t.AE], ['EB', t.EB]]);
  b.start(say(`${g}\n求めるのは $#e{x}=${t.x}$`), { label: '図に書きこむ', goal: '分かっている長さを、図に書く', desc: '台形のままでは、相似な三角形が見えない。線を1本たしてみよう', fig: d.look() });
  const q = (ok: string): ReturnType<typeof choose> => choose('どんな線をひくと、三角形ができる？', ok, [['$E$ を通って、$AD$ に垂直な線', '高さを表す線になる。いま分かっているのは、平行な線分の長さだよ'], ['$EF$ をのばした線', '三角形はできないね。平行線にはさまれた三角形をつくろう']]);
  if (t.m === 'par') {
    d.aux = ['AH'];
    d.pts = 'GH';
    const para: Fill[] = [{ id: 'pg', t: 'AHCD', pen: 'c', f: 0.18 }];
    b.add(ctr('AH//DC'), {
      label: '補助線をひく',
      goal: '台形を、三角形と平行四辺形に分ける',
      desc: '$A$ を通って $DC$ に平行な線をひき、$EF$、$BC$ との交点を $G$、$H$ とする',
      quiz: q('$A$ を通って、$DC$ に平行な線'),
      fig: d.look(),
      ...slideLine(d.look(), [d.pic.P.D, d.pic.P.C], [d.pic.P.A[0] - d.pic.P.D[0], 0], 'c'),
      why: why('なぜ、平行な線をひくの？', '比が使えるのは**三角形**の図。平行な線をひくと、台形が「平行四辺形」と「ピラミッド形」に分かれる。', [{ play: [d.pic.scene(), d.pic.scene({ aux: ['AH'], pts: 'GH', fill: para }), d.pic.scene({ aux: ['AH'], pts: 'GH', fill: [...para, { id: 'bg', t: 'ABH', pen: 'b', f: 0.16 }, { id: 'sm', t: 'AEG', pen: 'a', f: 0.26 }] })], note: '緑は平行四辺形。左に、頂点 A のピラミッド形があらわれる' }], '対角線をひくやり方でも、同じ答えになるよ。'),
    });
    d.put('GF', nv(t.AD), 'c');
    d.put('HC', nv(t.AD), 'c');
    b.add(ctr(`GF=HC=AD=${nv(t.AD)}`), {
      label: '平行四辺形を使う',
      goal: '平行四辺形の辺から、長さを写す',
      desc: '平行四辺形の向かい合う辺は等しいので、$GF$ も $HC$ も $AD$ と同じ長さ',
      quiz: choose('$AD$ と同じ長さの線分は、どれ？', '$GF$ と $HC$', [['$EG$ と $BH$', '左の三角形のほうだね。平行四辺形の、向かい合う辺をさがそう'], ['$AG$ と $GH$', '$AD$ と平行な線分をさがそう']]),
      why: why('$GF$ と $HC$ が $AD$ と等しいのは、なぜ？', '四角形 $AGFD$ も $AHCD$ も、**2組の向かい合う辺が平行**なので平行四辺形。向かい合う辺は等しい。', [{ fig: d.pic.scene({ aux: ['AH'], pts: 'GH', fill: para, tick: [['AD', 2], ['GF', 2], ['HC', 2]] }), note: '同じ印のところが、同じ長さ' }]),
      fig: d.look({ fill: para, hi: [{ s: 'AD', pen: 'c' }, { s: 'GF', pen: 'c' }, { s: 'HC', pen: 'c' }] }),
    });
    const two = { rows: [{ u: 'AE', l: 'EB', w: 'AB' }, { u: 'AG', l: 'GH', w: 'AH' }] as [{ u: string; l: string; w: string }, { u: string; l: string; w: string }], base: { u: 'EG', w: 'BH' } };
    const L = baseLook('AEG', 'ABH', 'AE', 'EB', 'AB', 'EG', 'BH');
    if (t.x === 'EF') {
      const BH = plusStep(b, d, { t: 'BH', a: 'BC', b: 'HC', op: '-', va: t.BC, vb: t.AD, label: 'BH の長さを出す', goal: '左の三角形の、底辺の長さを求める', desc: '$BH$ は、$BC$ から $HC$ をのぞいた長さ', pens: ['d', 'c'] });
      const v = solveTwo(b, d, two, new Map([...K, ['BH', BH]]), [['EG', 'EG']], L, seen);
      plusStep(b, d, { t: 'EF', a: 'EG', b: 'GF', op: '+', va: v.get('EG')!, vb: t.AD, label: 'EF の長さを出す', goal: '2つの部分をつないで、EF を求める', desc: '$EF$ は、$EG$ と $GF$ をつないだ長さ', final: 'x', pens: ['a', 'c'] });
    } else {
      const EG = plusStep(b, d, { t: 'EG', a: 'EF', b: 'GF', op: '-', va: t.EF, vb: t.AD, label: 'EG の長さを出す', goal: '左の三角形の、小さい底辺を求める', desc: '$EG$ は、$EF$ から $GF$ をのぞいた長さ', pens: ['d', 'c'] });
      const v = solveTwo(b, d, two, new Map([...K, ['EG', EG]]), [['BH', 'BH']], L, seen);
      plusStep(b, d, { t: 'BC', a: 'BH', b: 'HC', op: '+', va: v.get('BH')!, vb: t.AD, label: 'BC の長さを出す', goal: '2つの部分をつないで、BC を求める', desc: '$BC$ は、$BH$ と $HC$ をつないだ長さ', final: 'x', pens: ['a', 'c'] });
    }
  } else {
    d.aux = ['AC'];
    d.pts = 'G';
    b.add(ctr('EF=#a{EG}+#c{GF}'), {
      label: '対角線をひく',
      goal: '台形を、2つの三角形に分ける',
      desc: '対角線 $AC$ をひき、$EF$ との交点を $G$ とする。$EF$ を $EG$ と $GF$ に分けて考える',
      quiz: q('対角線 $AC$'),
      fig: d.look({ hi: [{ s: 'EG', pen: 'a' }, { s: 'GF', pen: 'c' }] }),
      why: why('対角線をひくと、何が見えるの？', '台形が**2つの三角形**に分かれる。どちらにも、平行線でできたピラミッド形がある。', [{ play: [d.pic.scene({ aux: ['AC'], pts: 'G' }), d.pic.scene({ aux: ['AC'], pts: 'G', fill: [{ id: 'bg', t: 'ABC', pen: 'b', f: 0.15 }, { id: 'sm', t: 'AEG', pen: 'a', f: 0.26 }] }), d.pic.scene({ aux: ['AC'], pts: 'G', fill: [{ id: 'b2', t: 'CDA', pen: 'd', f: 0.15 }, { id: 's2', t: 'CFG', pen: 'c', f: 0.26 }] })], note: '左の三角形は頂点 A、右の三角形は頂点 C のピラミッド形' }]),
    });
    const left = { rows: [{ u: 'AE', l: 'EB', w: 'AB' }, { u: 'AG', l: 'GC', w: 'AC' }] as [{ u: string; l: string; w: string }, { u: string; l: string; w: string }], base: { u: 'EG', w: 'BC' } };
    const right = { rows: [{ u: 'EB', l: 'AE', w: 'AB' }, { u: 'CG', l: 'GA', w: 'CA' }] as [{ u: string; l: string; w: string }, { u: string; l: string; w: string }], base: { u: 'GF', w: 'AD' } };
    const LL = baseLook('AEG', 'ABC', 'AE', 'EB', 'AB', 'EG', 'BC');
    const LR: TwoLook = {
      look: () => ({ fill: [{ id: 'b2', t: 'CDA', pen: 'b', f: 0.13 }, { id: 's2', t: 'CFG', pen: 'a', f: 0.24 }] }),
      desc: () => '右の三角形では $GF//AD$。$CF:CD$ は、平行線で切られているので $BE:BA$ と同じ比',
      why: () => why('左の辺の比を、右でも使えるの？', '$AD//EF//BC$ なので、$AB$ と $DC$ は**同じ比に切り分けられる**。だから $CF:CD=BE:BA$。', [{ fig: d.pic.scene({ hi: [{ s: 'AB', pen: 'd' }, { s: 'CD', pen: 'd' }, { s: 'EB', pen: 'a' }, { s: 'CF', pen: 'a' }] }), note: '青の部分どうし、辺の全体どうしが対応する' }], '右の三角形は頂点が $C$（下）。だから、下の部分 $EB$ を使うよ。'),
      bad: (_d, _s, [a, c, e, f]) => [
        ['AE', c, e, f, '右の三角形の頂点は $C$。$C$ からはかった部分は、上と下のどちらかな？'],
        [a, 'AE', e, f, '大きい三角形の辺は、全体の長さだよ'],
        [a, c, f, e, '小さい三角形と大きい三角形の順を、左と右でそろえよう'],
      ],
    };
    const doR = (): Rat => solveTwo(b, d, right, new Map([...K, ['AB', AB], ['AD', t.AD]]), [['GF', 'GF']], LR, seen).get('GF')!;
    if (t.x === 'EF') {
      const EG = solveTwo(b, d, left, new Map([...K, ['BC', t.BC]]), [['EG', 'EG']], LL, seen).get('EG')!;
      const GF = doR();
      plusStep(b, d, { t: 'EF', a: 'EG', b: 'GF', op: '+', va: EG, vb: GF, label: 'EF の長さを出す', goal: '2つの部分をつないで、EF を求める', desc: '$EF$ は、$EG$ と $GF$ をつないだ長さ', final: 'x', pens: ['a', 'c'], quiz: 'value' });
    } else if (t.x === 'AD') {
      const EG = solveTwo(b, d, left, new Map([...K, ['BC', t.BC]]), [['EG', 'EG']], LL, seen).get('EG')!;
      const GF = plusStep(b, d, { t: 'GF', a: 'EF', b: 'EG', op: '-', va: t.EF, vb: EG, label: 'GF の長さを出す', goal: '右の三角形の、小さい底辺を求める', desc: '$GF$ は、$EF$ から $EG$ をのぞいた長さ', pens: ['d', 'a'] });
      solveTwo(b, d, right, new Map([...K, ['AB', AB], ['GF', GF]]), [['AD', 'x']], LR, seen);
    } else {
      plusStep(b, d, { t: 'AB', a: 'AE', b: 'EB', op: '+', va: t.AE, vb: t.EB, label: 'AB の長さを出す', goal: '比の式に使う AB の長さを、先に求める', desc: '$AB$ は、$AE$ と $EB$ を合わせた長さ' });
      const GF = doR();
      const EG = plusStep(b, d, { t: 'EG', a: 'EF', b: 'GF', op: '-', va: t.EF, vb: GF, label: 'EG の長さを出す', goal: '左の三角形の、小さい底辺を求める', desc: '$EG$ は、$EF$ から $GF$ をのぞいた長さ', pens: ['d', 'c'] });
      solveTwo(b, d, left, new Map([...K, ['AB', AB], ['EG', EG]]), [['BC', 'x']], LL, seen);
    }
  }
  const lo = less(t.AD, t.BC) ? t.AD : t.BC,
    hi = less(t.AD, t.BC) ? t.BC : t.AD;
  const e1 = qabs(qdiv(qsub(t.EF, t.AD), t.AE)),
    e2 = qabs(qdiv(qsub(t.BC, t.EF), t.EB));
  return b.done({
    answer: `$${t.x}=${nv(t[t.x])}'cm'$`,
    check: `$EF=${nv(t.EF)}$ は、上底と下底の $${nv(lo)}$ と $${nv(hi)}$ の間にある。$AB$ にそって $1'cm'$ 進むごとの変わり方も、上の段が $${nv(e1)}'cm'$、下の段が $${nv(e2)}'cm'$ で同じ！`,
    doneGoal: '補助線で、長さが求められた！',
  });
}
export const PAR: Part[] = [three, four, trap];
