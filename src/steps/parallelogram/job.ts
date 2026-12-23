/* 身のまわり：2本のテープが重なる部分（tape）、いつも平行に動く道具（tool）。 */
import { angleScene, wedge, type AngSpec } from '../../figure/anglefig.ts';
import { foot } from '../../figure/geom.ts';
import { circ, dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { eq, say, type Line } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { CIRC, G_COND, G_SPEC, M, cm, dg, half, mid, nameAll, num, numField, rAng, rLen, tx, type P2, type Rat, type Sub } from './base.ts';
import { FIVE, whyFive } from './cond.ts';
import { choose, steps, why } from './kitx.ts';
import { venn } from './spec.ts';

/* ================= 2本のテープ ================= */

interface TapeP {
  a: Rat;
  b: Rat;
  g: Rat;
}
const kindT = (p: TapeP): 'pa' | 're' | 'rh' | 'sq' => (num(p.a) === num(p.b) ? (num(p.g) === 90 ? 'sq' : 'rh') : num(p.g) === 90 ? 're' : 'pa');
const TN = { pa: '平行四辺形', re: '長方形', rh: 'ひし形', sq: '正方形' } as const;
interface TG {
  A: P2;
  B: P2;
  C: P2;
  D: P2;
  E: P2;
  F: P2;
  k: number;
  ux: P2;
}
function tapeGeo(p: TapeP): TG {
  const th = (num(p.g) * Math.PI) / 180;
  /* 幅の比が大きいときは、見やすい形にとどめる */
  const a0 = num(p.a),
    b0 = num(p.b),
    r = Math.min(1.9, Math.max(0.55, b0 / a0)),
    k = 74 / Math.max(1, r);
  const a = k,
    b = k * r;
  const ux: P2 = [Math.cos(th), Math.sin(th)],
    s = Math.sin(th);
  const O: P2 = [171, 108];
  const bc = b / s,
    ab = a / s;
  const B: P2 = [O[0] - (bc + ab * ux[0]) / 2, O[1] - a / 2];
  const C: P2 = [B[0] + bc, B[1]],
    A: P2 = [B[0] + ab * ux[0], B[1] + a],
    D: P2 = [A[0] + bc, A[1]];
  return { A, B, C, D, E: foot(A, B, C), F: foot(A, C, D), k, ux };
}
function tapeFig(p: TapeP, st: 0 | 1 | 2 | 3, prev?: Scene | null, blank?: boolean): Scene {
  const g = tapeGeo(p),
    { A, B, C, D, E, F, ux } = g;
  const cut = (q: P2): [P2, P2] => {
    /* ななめのテープのふちを、紙の中だけに切る */
    const t0 = (10 - q[1]) / ux[1],
      t1 = (206 - q[1]) / ux[1];
    return [[q[0] + ux[0] * t0, 10], [q[0] + ux[0] * t1, 206]];
  };
  const [l0, l1] = cut(B),
    [r0, r1] = cut(C);
  const same = num(p.a) === num(p.b);
  const angs: AngSpec[] = [];
  if (st === 0) angs.push({ id: 'g', w: wedge([C[0] + 20, C[1]], C, D), v: blank ? CIRC[2] : dg(p.g), pen: 'd' });
  if (st >= 2) angs.push({ id: 'e', w: wedge(A, E, Math.abs(E[0] - C[0]) > 6 ? C : B), right: true, pen: 'g' }, { id: 'f', w: wedge(A, F, Math.hypot(F[0] - C[0], F[1] - C[1]) > 6 ? C : D), right: true, pen: 'g' });
  return angleScene(
    {
      h: 216,
      back: [
        poly('t1', [[8, B[1]], [335, B[1]], [335, A[1]], [8, A[1]]], { pen: 'a', fill: st ? 0.07 : 0.14, line: false }),
        poly('t2', [l0, r0, r1, l1], { pen: 'c', fill: st ? 0.07 : 0.14, line: false }),
        ...(st >= 1 ? [poly('q', [A, B, C, D], { pen: 'b', fill: 0.22, w: 3 })] : []),
      ],
      lines: [
        { id: 'h1', a: [8, A[1]], b: [335, A[1]], pen: 'a', ...(st === 1 ? { par: 1, parAt: 0.93 } : {}) },
        { id: 'h2', a: [8, B[1]], b: [335, B[1]], pen: 'a', ...(st === 1 ? { par: 1, parAt: 0.93 } : {}) },
        { id: 's1', a: l0, b: l1, pen: 'c', ...(st === 1 ? { par: 2, parAt: 0.93 } : {}) },
        { id: 's2', a: r0, b: r1, pen: 'c', ...(st === 1 ? { par: 2, parAt: 0.93 } : {}) },
        ...(st >= 2 ? [{ id: 'ae', a: A, b: E, pen: 'a' as const, w: 3.4, dash: true, ...(same ? { tick: 1 } : {}) }, { id: 'af', a: A, b: F, pen: 'c' as const, w: 3.4, dash: true, ...(same ? { tick: 1 } : {}) }] : []),
        ...(st >= 3 && same ? [{ id: 'xab', a: A, b: B, pen: 'e' as const, w: 4.5 }, { id: 'xad', a: A, b: D, pen: 'e' as const, w: 4.5 }] : []),
      ],
      angs,
      names: [...nameAll({ A, B, C, D }, mid(A, C)), ...(st >= 2 && num(p.g) !== 90 ? [{ p: E, v: 'E', from: A }, { p: F, v: 'F', from: A }] : [])],
      els: [txt('te', [40, (A[1] + B[1]) / 2], blank ? CIRC[0] : cm(p.a), { size: 15, bold: true, pen: 'a' }), txt('tf', [(l1[0] + r1[0]) / 2, 194], blank ? CIRC[1] : cm(p.b), { size: 15, bold: true, pen: 'c' })],
      alt: `幅 ${tx(p.a)} cm の横のテープと、幅 ${tx(p.b)} cm のななめのテープが、${tx(p.g)} 度で重なっている図。重なった部分が四角形 ABCD`,
    },
    prev,
  );
}
export const tape: Sub<TapeP> = {
  kind: {
    k: 'tape',
    name: '重なったテープ',
    group: G_SPEC,
    sub: '重なる部分は、どんな四角形？',
    form: '幅 {0} cm のテープと、幅 {1} cm のテープが、\n{2}° の角で重なっている。\n重なった部分は、どんな四角形？',
    f: [numField('1本めの幅'), numField('2本めの幅'), numField('重なる角')],
    ex: [vals('tape', [3, 3, 60]), vals('tape', [3, 4, 65]), vals('tape', [3, 5, 90]), vals('tape', [4, 4, 90])],
    note: 'テープの両がわのふちは、平行になっている',
  },
  read: (v) => ({ a: rLen(v, 0, '1本めの幅'), b: rLen(v, 1, '2本めの幅'), g: rAng(v, 2, '重なる角', 40, 90, 'せまい角だと、重なりが長くなって図に入らないため。広い角は、180° からひいた角で考えよう') }),
  fig: (p, blank) => tapeFig(p, 0, null, blank),
  text: (p) => `重なったテープ：幅 ${tx(p.a)}cm と ${tx(p.b)}cm、角 ${tx(p.g)}°`,
  ask: (p) => ({ text: `幅 $${cm(p.a)}$ のテープと、幅 $${cm(p.b)}$ のテープが、$${dg(p.g)}$ の角で重なっている。重なった部分の四角形 $ABCD$ は、どんな四角形？` }),
  start: () => '重なった部分の形を調べる',
  solve(p) {
    const b = steps(),
      k = kindT(p),
      same = num(p.a) === num(p.b),
      right = num(p.g) === 90;
    let last = tapeFig(p, 0);
    b.start(say(`幅 $#a{${cm(p.a)}}$ と、幅 $#c{${cm(p.b)}}$ のテープ`), { label: '重なったテープ', goal: '重なった部分の形を調べる', desc: 'テープのふちは、**まっすぐで平行**。これが手がかりになる', fig: last });
    last = tapeFig(p, 1, last);
    b.add([eq('AD', 'BC', '//'), eq('AB', 'DC', '//')], { label: '平行な辺を見つける', goal: 'テープのふちを、四角形の辺とみる', desc: '1本のテープの **両がわのふちは平行**。だから、2組の向かい合う辺がそれぞれ平行', fig: last, quiz: choose('テープのふちから、すぐに言えるのは？', '2組の向かい合う辺が、それぞれ平行', [['4つの辺が、すべて等しい', 'テープのふちは、どこまでも同じ向き。長さのことは、まだ分からないよ'], ['4つの角が、すべて直角', 'ななめに重ねたときも、直角になるかな？']]), why: why('なぜ、平行だと分かるの？', 'テープは、**どこではかっても幅が同じ**。両がわのふちが、ずっと同じだけはなれている。', [{ fig: tapeFig(p, 1), note: '2直線のきょりが、いつも同じ → 平行' }], '四角形の辺が、テープの **どのふち** なのかを、色で見分けよう。') });
    b.add(say('四角形 $ABCD$ は **平行四辺形**'), { label: 'まず平行四辺形', goal: '平行四辺形になることを言う', desc: '2組の向かい合う辺がそれぞれ平行だから、平行四辺形。幅がちがっても、ここまでは同じ', fig: last, quiz: choose('ここまでで、まちがいなく言える名前は？', '平行四辺形', [['ひし形', '辺の長さは、まだ調べていないよ'], ['台形', '平行な辺は、1組だけかな？']]) });
    last = tapeFig(p, 2, last);
    const area = `$#a{${tx(p.a)}}×BC=#c{${tx(p.b)}}×CD$`;
    b.add([say(`$BC$ を底辺にした高さ：$#a{${cm(p.a)}}$`), say(`$CD$ を底辺にした高さ：$#c{${cm(p.b)}}$`), say(`面積は同じだから、${area}`)], { label: '幅を高さとみる', goal: 'テープの幅を、辺の長さにつなげる', desc: '平行四辺形の面積は **底辺×高さ**。どちらの辺を底辺にしても、面積は同じ', fig: last, quiz: choose('テープの幅は、平行四辺形の何にあたる？', '高さ', [['辺の長さ', '幅は、ふちに **垂直に** はかった長さだよ'], ['対角線の長さ', '幅は、向かい合う2つのふちの間のきょりだよ']]), why: why('なぜ、面積で考えるの？', '同じ四角形の面積を **2通りの式** で書くと、2つの辺の長さがくらべられる。', [{ lines: [eq('"面積"', `BC×${tx(p.a)}`), eq('"面積"', `CD×${tx(p.b)}`)], note: same ? 'かける数が同じだから、$BC$ と $CD$ も同じ' : 'かける数がちがうから、$BC$ と $CD$ の長さはちがう' }], '証明では、高さをひいて、$△ABE≡△ADF$ を示してもよい。') });
    last = tapeFig(p, 3, last);
    b.add(eq('BC', 'CD', same ? '=' : '≠'), { label: 'となり合う辺をくらべる', goal: '4つの辺が等しいかを調べる', desc: same ? '幅が同じだから、$BC=CD$。向かい合う辺も等しいので、**4つの辺がすべて等しい**' : `幅が $${cm(p.a)}$ と $${cm(p.b)}$ でちがうから、$BC$ と $CD$ の長さも **ちがう**`, fig: last, quiz: choose('$BC$ と $CD$ の長さは、どうなる？', same ? '等しい' : 'ちがう', [[same ? 'ちがう' : '等しい', same ? '2つの高さは、同じだったね。面積の式を、もう一度見よう' : '高さがちがうのに、面積が同じになるには？']]) });
    const d = { pa: '辺の長さも、角も、特別ではない。だから、平行四辺形のまま', re: '直角に重なっているので、角がすべて $90°$', rh: '4つの辺がすべて等しい。角は直角ではない', sq: '4つの辺がすべて等しく、角もすべて $90°$' }[k];
    b.add(say(`**${TN[k]}**`), { label: '名前を決める', goal: '辺と角から、四角形の名前を決める', desc: d, quiz: choose('重なった部分の四角形は、どれ？', TN[k], (['rh', 'pa', 're', 'sq'] as const).filter((x) => x !== k).map((x): [string, string] => [TN[x], x === 'pa' ? '平行四辺形でもあるけれど、もっとくわしい名前で言えるよ' : x === 'rh' ? (same ? 'ひし形でもあるけれど、角も見ると、もっとくわしい名前で言えるよ' : '幅がちがうテープでは、となり合う辺の長さは等しくなるかな？') : x === 're' ? (right ? '長方形でもあるけれど、辺も見ると、もっとくわしい名前で言えるよ' : `重なる角は $${dg(p.g)}$。直角かな？`) : '正方形には、「幅が同じ」と「直角」の **両方** がいるよ'])), why: why('どんなときに、何になるの？', '**幅が同じ** なら、辺がすべて等しい。**直角に重ねる** と、角がすべて等しい。', [{ fig: venn({ hot: [k] }) }], '幅がちがうテープを、どんな角度で重ねても、ひし形にはならない。') });
    return b.done({ answer: `**${TN[k]}** になる`, check: same ? 'テープを回して角度を変えても、幅が同じなら、4つの辺はいつも等しいまま。' : right ? `たてと横が $${cm(p.a)}$ と $${cm(p.b)}$ の長方形。幅がそのまま、辺の長さになっている。` : `$BC$ と $CD$ の比は、$${tx(p.b)}:${tx(p.a)}$。幅の広いテープが切りとる辺のほうが長い。`, doneGoal: '重なった形が分かった' });
  },
  make: (t) => until(() => { const a = t.ri(2, 6), b = t.chance(0.55) ? a : t.ri(2, 6); return b <= 1.9 * a && a <= 1.8 * b && vals('tape', [a, b, t.pick([90, 55, 60, 65, 70, 75, 80])]); }),
};

/* ================= いつも平行に動く道具 ================= */

type Tk = 'box' | 'desk' | 'wheel' | 'ruler';
interface ToolP {
  k: Tk;
  a: Rat;
  b: Rat;
}
const TT: Record<Tk, { t: string; name: string; intro: (p: ToolP) => string; ask: string; cond: 'tops' | 'topm'; facts: (p: ToolP) => [string, string]; want: string; wt: string }> = {
  box: { t: '2段の道具箱', name: '2段の道具箱', intro: (p) => `上の箱と下の箱を、長さ $${cm(p.a)}$ の2本の棒でつなぐ。つなぐ点の間は、上も下も $${cm(p.b)}$。`, ask: '開くとき、上の箱がかたむかない（$AD//BC$）わけは？', cond: 'tops', facts: () => ['AB=DC', 'AD=BC'], want: 'AD//BC', wt: '上の箱は、いつも下の箱と **平行**' },
  ruler: { t: '平行線をひく定規', name: '平行線をひく定規', intro: (p) => `2本の定規を、長さ $${cm(p.a)}$ の2本の板でつなぐ。とめる点の間は、どちらの定規も $${cm(p.b)}$。`, ask: '定規を動かしても、いつも平行な線がひける（$AD//BC$）わけは？', cond: 'tops', facts: () => ['AB=DC', 'AD=BC'], want: 'AD//BC', wt: '2本の定規は、いつも **平行**' },
  desk: { t: '折りたたみの台', name: '折りたたみの台', intro: (p) => `長さ $${cm(p.a)}$ と $${cm(p.b)}$ の2本のあしを、**それぞれのまん中** $O$ でとめてある。`, ask: '高さを変えても、台の板が床と平行（$AD//BC$）なわけは？', cond: 'topm', facts: () => ['OA=OC', 'OB=OD'], want: 'AD//BC', wt: '台の板は、いつも床と **平行**' },
  wheel: { t: '遊園地の乗り物', name: '遊園地の乗り物', intro: (p) => `乗り物の床 $AD$ を、長さ $${cm(p.a)}$ の2本のうで $AB$、$DC$ で支える。$AD$ も $BC$ も $${cm(p.b)}$。$BC$ は、地面と平行にとめてある。`, ask: 'うでが回っても、床が水平なまま（$AD//BC$）なわけは？', cond: 'tops', facts: () => ['AB=DC', 'AD=BC'], want: 'AD//BC', wt: '床は、いつも地面と **平行**' },
};
/** 動く道具の図。t は 0〜1 の動き */
function toolFig(p: ToolP, t: number, st: 0 | 1 | 2 | 3): Scene {
  const cross = p.k === 'desk';
  const r = Math.min(1.5, Math.max(0.6, num(p.b) / num(p.a)));
  let A: P2, B: P2, C: P2, D: P2;
  const els: El[] = [],
    back: El[] = [];
  const O0: P2 = [171, 102];
  if (cross) {
    /* 2本のあしの角度を変える。O はまん中 */
    const L = 88,
      a1 = (24 + 22 * t) * (Math.PI / 180);
    const la = L / Math.max(1, r),
      lb = la * r;
    /* AC と BD の長さがちがっても、AD と BC が水平になるように角を決める */
    const y = Math.min(la, lb) * Math.sin(a1),
      xa = Math.sqrt(la * la - y * y),
      xb = Math.sqrt(lb * lb - y * y);
    A = [O0[0] - xa, O0[1] + y];
    C = [O0[0] + xa, O0[1] - y];
    B = [O0[0] - xb, O0[1] - y];
    D = [O0[0] + xb, O0[1] + y];
    back.push(poly('top', [[Math.min(A[0], 90) - 8, A[1]], [Math.max(D[0], 252) + 8, A[1]], [Math.max(D[0], 252) + 8, A[1] + 12], [Math.min(A[0], 90) - 8, A[1] + 12]], { pen: 'g', fill: 0.3, w: 1.6 }), seg('floor', [20, B[1]], [322, B[1]], { pen: 'g', w: 2 }));
  } else {
    const ab = 96 / Math.max(1, r / 1.35),
      bc = ab * r,
      th = p.k === 'wheel' ? 130 - 80 * t : p.k === 'ruler' ? 118 - 62 * t : 128 - 76 * t;
    const R = (th * Math.PI) / 180;
    B = [171 - bc / 2, 46];
    C = [171 + bc / 2, 46];
    A = [B[0] + ab * Math.cos(R), B[1] + ab * Math.sin(R)];
    D = [A[0] + bc, A[1]];
    if (p.k === 'box') back.push(poly('low', [[B[0] - 26, B[1] - 8], [C[0] + 26, B[1] - 8], [C[0] + 26, B[1] - 30], [B[0] - 26, B[1] - 30]], { pen: 'g', fill: 0.22, w: 1.8 }), poly('up', [[A[0] - 20, A[1] + 8], [D[0] + 20, A[1] + 8], [D[0] + 20, A[1] + 30], [A[0] - 20, A[1] + 30]], { pen: 'g', fill: 0.3, w: 1.8 }));
    if (p.k === 'ruler') back.push(poly('low', [[B[0] - 34, B[1] + 0], [C[0] + 34, B[1]], [C[0] + 34, B[1] - 20], [B[0] - 34, B[1] - 20]], { pen: 'g', fill: 0.22, w: 1.8 }), poly('up', [[A[0] - 34, A[1]], [D[0] + 34, A[1]], [D[0] + 34, A[1] + 20], [A[0] - 34, A[1] + 20]], { pen: 'g', fill: 0.3, w: 1.8 }));
    if (p.k === 'wheel') back.push(seg('floor', [20, 28], [322, 28], { pen: 'g', w: 2 }), poly('low', [[B[0] - 14, 28], [C[0] + 14, 28], [C[0] + 14, B[1]], [B[0] - 14, B[1]]], { pen: 'g', fill: 0.14, w: 1.6 }), poly('up', [[A[0] - 8, A[1]], [D[0] + 8, A[1]], [D[0] + 8, A[1] + 9], [A[0] - 8, A[1] + 9]], { pen: 'g', fill: 0.35, w: 1.6 }), ...[0.28, 0.72].map((k, i) => circ(`h${i}`, [A[0] + (D[0] - A[0]) * k, A[1] + 22], 8, { pen: 'g', fill: 0.3, w: 1.6 })));
  }
  const on = st >= 1;
  for (const [k, q] of Object.entries({ A, B, C, D })) els.push(dotp(`d${k}`, q, { r: 4.5 }));
  if (cross) els.push(dotp('dO', O0, { r: 4.5 }));
  return angleScene({
    h: 206,
    back: [...back, ...(st >= 2 ? [poly('q', [A, B, C, D], { pen: 'b', fill: 0.16, line: false })] : [])],
    lines: cross
      ? [
          { id: 'ao', a: A, b: O0, w: 5, pen: on ? 'a' : 'k', ...(on ? { tick: 1 } : {}) },
          { id: 'oc', a: O0, b: C, w: 5, pen: on ? 'a' : 'k', ...(on ? { tick: 1 } : {}) },
          { id: 'bo', a: B, b: O0, w: 5, pen: on ? 'c' : 'k', ...(on ? { tick: 2 } : {}) },
          { id: 'od', a: O0, b: D, w: 5, pen: on ? 'c' : 'k', ...(on ? { tick: 2 } : {}) },
          ...(st >= 2 ? [{ id: 'ad', a: A, b: D, pen: 'e' as const, w: 3, ...(st >= 3 ? { par: 1 } : {}) }, { id: 'bc', a: B, b: C, pen: 'e' as const, w: 3, ...(st >= 3 ? { par: 1 } : {}) }, { id: 'ab', a: B, b: A, dash: true, pen: 'b' as const }, { id: 'dc', a: C, b: D, dash: true, pen: 'b' as const }] : []),
        ]
      : [
          { id: 'ab', a: B, b: A, w: 5, pen: on ? 'a' : 'k', ...(on ? { tick: 1 } : {}) },
          { id: 'dc', a: C, b: D, w: 5, pen: on ? 'a' : 'k', ...(on ? { tick: 1 } : {}) },
          { id: 'ad', a: A, b: D, w: 3, pen: st >= 3 ? 'e' : on ? 'c' : 'k', ...(st >= 3 ? { par: 1 } : on ? { tick: 2 } : {}) },
          { id: 'bc', a: B, b: C, w: 3, pen: st >= 3 ? 'e' : on ? 'c' : 'k', ...(st >= 3 ? { par: 1 } : on ? { tick: 2 } : {}) },
        ],
    names: [...nameAll({ A, B, C, D }, mid(A, C)), ...(cross ? [{ p: O0, v: 'O' }] : [])],
    els,
    alt: `${TT[p.k].name}の図。${cross ? '2本のあしが、点 O で交わっている' : '四角形 ABCD の形に、棒がつながっている'}`,
  });
}
const wave = (t: number): number => (1 - Math.cos(2 * Math.PI * t)) / 2;
export const tool: Sub<ToolP> = {
  kind: {
    k: 'tool',
    name: '平行に動く道具',
    group: G_COND,
    sub: '道具箱・台・乗り物のしくみ',
    form: '{a}\n棒（あし）の長さ：{0} cm\nもう1つの長さ：{1} cm\nいつも平行なのは、なぜ？',
    f: [numField('棒の長さ'), numField('もう1つの長さ')],
    o: [{ name: '道具', items: (['box', 'desk', 'wheel', 'ruler'] as const).map((k) => ({ v: k, t: TT[k].t })) }],
    ex: [vals('tool', [12, 18], ['box']), vals('tool', [80, 80], ['desk']), vals('tool', [15, 20], ['ruler']), vals('tool', [90, 120], ['wheel'])],
  },
  read: (v) => ({ k: rOpt(v, 0, ['box', 'desk', 'wheel', 'ruler'] as const), a: rLen(v, 0, '棒の長さ', 500), b: rLen(v, 1, 'もう1つの長さ', 500) }),
  fig: (p) => toolFig(p, 0.7, 0),
  text: (p) => `${TT[p.k].name}：長さ ${tx(p.a)}cm と ${tx(p.b)}cm、いつも平行なわけ`,
  ask: (p) => ({ text: `${TT[p.k].name}。${TT[p.k].intro(p)}\n${TT[p.k].ask}` }),
  start: () => 'いつも平行になるわけを説明する',
  solve(p) {
    const b = steps(),
      T = TT[p.k],
      F = T.facts(p),
      c = FIVE.find((x) => x.k === T.cond)!;
    b.start(say(`${T.name}を、四角形 $ABCD$ とみる`), { label: '道具を図形にする', goal: '動く道具の中に、四角形を見つける', desc: `動かしても、棒の **長さ** は変わらない。${T.cond === 'topm' ? 'とめた点 $O$ の場所も変わらない' : '変わるのは、かたむきだけ'}`, fig: toolFig(p, 0.7, 0) });
    b.add(F.map((f, i): Line => say(`$#${i ? 'c' : 'a'}{${f}}$`)), {
      label: '場面を式で書く',
      goal: '「同じ長さ」「まん中」を、辺の関係に直す',
      desc: T.cond === 'topm' ? `「まん中でとめる」は、$O$ が $AC$ と $BD$ の **中点** ということ。$OA=OC=${cm(half(p.a))}$、$OB=OD=${cm(half(p.b))}$` : `棒が2本とも $${cm(p.a)}$、とめる点の間が2つとも $${cm(p.b)}$ だから`,
      fig: toolFig(p, 0.7, 1),
      quiz: choose('道具のつくりから分かることを、式で書くと？', `$${F[0]}$、$${F[1]}$`, T.cond === 'topm' ? [['$OA=OB$、$OC=OD$', '**1本のあし** の、まん中でとめているよ。$A$ と同じあしにあるのは、どの点？'], ['$AC⊥BD$', 'あしの交わる角は、動かすと変わるよ']] : [['$AB=AD$、$DC=BC$', '同じ長さなのは、**向かい合う** 棒どうしだよ'], ['$∠A=90°$', '角の大きさは、動かすと変わるよ']]),
      why: why('なぜ、式に直すの？', '道具の話を **辺の関係** に直すと、平行四辺形のきまりが使えるようになる。', [{ lines: F.map((f) => say(`$${f}$`)), note: '動いているあいだも、この2つは **変わらない**' }], '「見た目が平行だから」では、わけの説明にならない。'),
    });
    b.add(say(`四角形 $ABCD$ は **平行四辺形**`), { label: '平行四辺形と言う', goal: '5つの条件のどれに当てはまるかを見る', desc: `**${c.t}** から、平行四辺形になる`, fig: toolFig(p, 0.7, 2), quiz: choose('どの条件が使える？', c.t, FIVE.filter((x) => x.k !== c.k && x.k !== 'topa').slice(0, 3).map((x): [string, string] => [x.t, x.k === 'topp' ? '平行は、これから言いたいこと。まだ使えないよ' : 'その条件の材料は、式で書いた2つの中にあるかな？'])), why: whyFive(c.k) as Why });
    b.add([eq('AD', 'BC', '//'), say(T.wt)], { label: '平行だと言える', goal: '平行四辺形の性質から、結論を言う', desc: '平行四辺形の **向かい合う辺は平行**。どれだけ動かしても、長さは変わらないので、いつも平行四辺形のまま', fig: toolFig(p, 0.7, 3), tween: (t) => toolFig(p, 0.7 + (t < 0.5 ? -0.7 * wave(t * 2) / 1 : 0.3 * wave((t - 0.5) * 2)), 3), ms: 3600, quiz: choose('$AD//BC$ と言えるのは、なぜ？', '平行四辺形の向かい合う辺は平行だから', [['$AD=BC$ だから', '長さが等しいだけでは、平行とは言えないよ'], ['$AB$ と $DC$ が動くから', '動くことではなく、どんな形のまま動いているかが大切だよ']]), why: why('なぜ、「いつも」と言えるの？', '条件に使ったのは、**動いても変わらない長さ** だけだから。', [{ play: [toolFig(p, 0.7, 3), toolFig(p, 0, 3), toolFig(p, 1, 3)], note: 'かたむきが変わっても、平行四辺形のまま' }], T.cond === 'topm' ? 'とめる点が、まん中からずれると、板はかたむいてしまう。' : '棒の長さが1本だけちがうと、平行ではなくなる。') });
    return b.done({ answer: `${c.t}ので、四角形 $ABCD$ は、いつも平行四辺形。だから $AD//BC$`, check: T.cond === 'topm' ? '2本のあしの長さがちがっても、まん中でとめてあれば、平行になる。長さより、**とめる場所** が大切。' : `$AD$ と $BC$ がどちらも ${M(cm(p.b))}、$AB$ と $DC$ がどちらも ${M(cm(p.a))}。どの位置で止めても、この長さは同じ。`, doneGoal: 'しくみを説明できた' });
  },
  make(t) {
    const k = t.pick(['box', 'desk', 'wheel', 'ruler'] as const);
    if (k === 'desk') {
      const a = t.ri(6, 11) * 10;
      return vals('tool', [a, t.chance(0.7) ? a : a + 10], [k]);
    }
    return k === 'wheel' ? vals('tool', [t.ri(8, 15) * 10, t.ri(8, 14) * 10], [k]) : vals('tool', [t.ri(10, 18), t.ri(14, 24)], [k]);
  },
};
