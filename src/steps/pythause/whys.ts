/* この単元の「なぜ？」。その問題の数や点の名前を受けとって、図といっしょに説明する。 */
import { why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { powMx } from '../../kit/pythag.ts';
import type { Why } from '../../kit/theme.ts';
import { prism, solidEls, view3, type Cam, type P3 } from '../../figure/solid.ts';
import { arc, ang } from '../../figure/scene.ts';
import { M } from './base.ts';
import { circ, clamp, dotp, Fig, planePane, poly, RAD, seg, solidPane, txt, W, type El, type P2, type Scene } from './fig.ts';

/** 小さな図（なぜ？の中に置く）の高さ */
const H = 158;
const still = (els: El[], alt: string, h: number = H): Scene => ({ view: { x0: 0, y0: 0, x1: W, y1: h }, pad: [0, 0, 0, 0], h, alt, els });

/** 面に垂直な辺は、面の上のどの線とも垂直。v は垂直な辺（足が foot）、to は面の上の線 */
export function whyPerp(v: string, foot: string, to: string): Why {
  const cam: Cam = { yaw: 0, pitch: 24 };
  const s = 50;
  const T = (p: P3): P2 => {
    const q = view3(p, cam);
    return [171 + q[0] * s, 40 + q[1] * s];
  };
  const O: P3 = [0, 0, 0];
  const pic = (deg: number, n: number): Scene => {
    const e: P3 = [1.9 * Math.cos(deg * RAD), 1.9 * Math.sin(deg * RAD), 0];
    const [o, a, b] = [T(O), T([0, 0, 1.9]), T(e)];
    return still(
      [
        poly('pl', [T([-2.5, -1.6, 0]), T([2.5, -1.6, 0]), T([2.5, 1.6, 0]), T([-2.5, 1.6, 0])], { pen: 'g', fill: 0.14, w: 1.6 }),
        circ('c', o, 1.9 * s, { ry: 1.9 * s * Math.sin(24 * RAD), pen: 'g', w: 1.2, dash: true }),
        seg('l', o, b, { pen: 'a', w: 3.2 }),
        seg('v', o, a, { pen: 'c', w: 3.6 }),
        ang('r', a, o, b, { right: true, r: 11, w: 1.8, pen: 'e' }),
        txt('t', [a[0] + 16, a[1] - 14], v, { size: 14, pen: 'c', bold: true }),
        txt('u', [b[0] + (b[0] >= o[0] ? 14 : -14), b[1] + (deg > 180 ? -10 : 10)], n === 0 ? to : '" "', { size: 14, pen: 'a', bold: true }),
      ],
      `面に垂直に立てた棒と、面の上の線。線をまわしても、角は直角のまま（${n + 1}枚目）`,
    );
  };
  return why(
    `なぜ、角 ${foot} は直角なの？`,
    `$${v}$ は、面に**垂直**に立っている。面に垂直な線は、足 $${foot}$ を通る**面の上のどの線とも垂直**になる。`,
    [
      { play: [pic(-20, 0), pic(-75, 1), pic(-140, 2), pic(-200, 3)], note: '面の上の線（青）をまわしても、立っている線（緑）との角は、いつも 90°', ms: 800 },
      { text: `$${to}$ も、その面の上の線。だから $${v}⊥${to}$。図ではななめに見えていても、本当の角は 90° だよ。` },
    ],
    '見取図の角は、本当の角とちがって見える。**見た目ではなく、面と線の関係**で直角を見つけよう。',
  );
}

/** 対角線のために、先に面の上の線 base を求めるわけ。fig は、2つの線を引いた図（式や、次に使う三角形は、ここでは見せない。すぐあとの問いの答えになるため） */
export function whyFirst(base: string, diag: string, face: string, fig: Scene): Why {
  return why(
    `なぜ、先に ${base} を求めるの？`,
    `$${diag}$ を辺にもつ直角三角形を作ると、まだ長さの分からない $${base}$ が入ってくる。だから、先に $${base}$ を求めておく。`,
    [
      { fig, note: `#a{青い線} が $${base}$ で、${face}の上にある。1つの面の上なら、長さの分かっている2辺で、直角三角形が作れる` },
      { text: '立体の中の長さは、**面の上の長さ → 立体の中の長さ** の順に、三平方の定理を2回使う。' },
    ],
    `1回目で出るのは、面の上の $${base}$。問題が聞いているのは $${diag}$ なので、そこで終わりにしないこと。`,
  );
}
/** 2回の計算を1つの式にまとめると、3つの辺の2乗の和になるわけ。a・b は1回目の2辺、c は2回目の、面に垂直な辺 */
export function whySum(a: string, b: string, c: string, base: string, diag: string): Why {
  return why(
    '1つの式でも、求められるの？',
    `2回目の式の $${base}^2$ の所に、1回目の式を入れると、**3つの長さの2乗の和**になる。`,
    [
      { lines: [ctr(`${base}^2=#a{${powMx(a)}}+#a{${powMx(b)}}`), ctr(`${diag}^2=${base}^2+#c{${powMx(c)}}`), ctr(`${diag}^2=#a{${powMx(a)}}+#a{${powMx(b)}}+#c{${powMx(c)}}`)], note: '1行目を2行目に入れたのが、3行目' },
      { text: 'だから、3つの辺が $a$・$b$・$c$ の直方体の対角線は、$√{a^2+b^2+c^2}$ と、1つの式でも書ける。' },
    ],
  );
}
/** 立方体の1辺を x とおくわけ */
export function whyX(): Why {
  return why('なぜ、x とおくの？', '分かっている長さは、対角線だけ。1辺を文字で表すと、対角線の長さを使って**方程式**が作れる。', [
    { lines: [ctr('"たて"="よこ"="高さ"=x')], note: '立方体の辺は、どれも同じ長さ。だから、文字は1つでたりる' },
    { text: '$x$ が分かっているつもりで、いつもと同じように、三平方の定理を2回使えばよい。' },
  ]);
}

/** 正四角錐の頂点から下ろした垂線が、底面の対角線の交点に来るわけ。n は底面の頂点の数、sq は底面が正方形か（ちがえば長方形） */
export function whyFoot(l: string, n: number = 4, sq: boolean = true): Why {
  const cam: Cam = { yaw: -24, pitch: 26 };
  const names = n === 4 ? 'ABCD' : 'BCD',
    top = n === 4 ? 'O' : 'A';
  const base: P3[] = Array.from({ length: n }, (_, i) => {
    const a = (n === 4 ? -135 + 90 * i : -150 + 120 * i) * RAD;
    return [Math.cos(a) * (sq ? 1.3 : 1.6), Math.sin(a) * (sq ? 1.3 : 1), 0];
  });
  const p: Record<string, P3> = { H: [0, 0, 0], [top]: [0, 0, 1.7] };
  base.forEach((q, i) => (p[names[i]] = q));
  const pic = (k: number): Scene => {
    const f = new Fig(solidPane(p, cam, [], `頂点 ${top} から底面に下ろした垂線と、底面の頂点をむすんだ直角三角形`), {}, { h: 176 });
    const nm = [...names].slice(0, k);
    return f.solo({
      fills: [{ id: 'b', p: names, pen: 'g', fill: 0.1, w: 1.8 }],
      lines: { [top + 'H']: { pen: 'c', w: 3.4 }, ...Object.fromEntries(nm.flatMap((x) => [[top + x, { pen: 'b' as const, w: 2.6 }], ['H' + x, { pen: 'a' as const, w: 3 }]])) },
      rights: nm.map((x) => `${top}H${x}`),
    });
  };
  const eqs = [...names].map((x) => `H${x}`).join('=');
  return why(
    'なぜ、垂線の足は真ん中に来るの？',
    `ほかの辺の長さがどれも等しいので、できる直角三角形が**ぜんぶ合同**になる。だから、足 $H$ は、底面のどの頂点からも同じきょりにある。`,
    [
      { play: Array.from({ length: n }, (_, i) => pic(i + 1)), note: `どれも、斜辺が ${M(l)}、高さ $${top}H$ が共通の直角三角形`, ms: 900 },
      { lines: [ctr(eqs)], note: n === 4 ? `${sq ? '正方形' : '長方形'}の4つの頂点から同じきょりの点は、対角線の交点` : '正三角形の3つの頂点から同じきょりの点は、ちょうど真ん中' },
    ],
  );
}

/** 立体の高さと、側面の三角形の高さのちがい */
export function whySlant(oh: string, om: string): Why {
  const f = new Fig(planePane('w', { O: [0, 2], H: [0, 0], M: [1.15, 0], N: [-1.15, 0] }, '正四角錐を、真ん中で切って、横から見た図', { out: 'O N M' }), {}, { h: H });
  return why(
    '立体の高さと、どうちがうの？',
    `$OH$ は**底面に垂直**な、立体の高さ。$OM$ は**側面の三角形の高さ**で、ななめにかたむいている。`,
    [
      { fig: f.solo({ names: 'O H M', lines: { OH: { pen: 'c', w: 3.2 }, OM: { pen: 'b', w: 3.4 } }, rights: ['OHM'], labs: { OH: { v: oh, pen: 'c' }, OM: { v: om, pen: 'b' } } }), note: '$OM$ は、直角三角形 $OHM$ の斜辺。だから $OH$ より長い' },
      { text: '**体積**には立体の高さ $OH$、**側面の三角形の面積**には $OM$ を使う。' },
    ],
    `$OA$ や $OB$ は、側面の三角形の「辺」。これも高さではないよ。`,
  );
}

/** 錐の体積に 1/3 がつくわけ：立方体を、同じ形の四角錐3つに分ける */
export function whyThird(): Why {
  const cam: Cam = { yaw: -24, pitch: 20 };
  const s = prism([[0, 0], [1, 0], [1, 1], [0, 1]], 1);
  const p: Record<string, P3> = Object.fromEntries([...'EFGHABCD'].map((n, i) => [n, s.v[i]]));
  /* D をとがった頂点とする3つの四角錐：底面は EFGH・ABFE・BCGF */
  const parts: [string, 'a' | 'b' | 'c'][] = [['EFGH', 'a'], ['ABFE', 'b'], ['BCGF', 'c']];
  const pic = (k: number): Scene =>
    new Fig(solidPane(p, cam, solidEls('s', s, { cam, fill: 0 }), '立方体の中の、同じ形の四角錐'), {}, { h: 170 }).solo({
      names: 'D',
      fills: parts.slice(0, k).map(([q, pen], i) => ({ id: `q${i}`, p: q, pen, fill: 0.3, line: false })),
      lines: k ? Object.fromEntries([...parts[k - 1][0]].map((x) => [`D${x}`, { pen: parts[k - 1][1], w: 2.4 }])) : {},
    });
  return why('なぜ、[1/3] をかけるの？'.replace('[1/3]', '3分の1'), '錐の体積は、底面と高さが同じ**柱の体積の、ちょうど3分の1**。', [
    { play: [pic(1), pic(2), pic(3)], note: '立方体は、奥の頂点 $D$ をとがった先とする、同じ形の四角錐3つに分けられる', ms: 900 },
    { lines: [ctr('\\V=[1/3]\\S#c{h}')], note: '$\\S$ は底面積、$h$ は高さ。3分の1を、わすれずにかけよう' },
  ]);
}

/** 展開図の直線がいちばん短いわけ */
export function whyStraight(): Why {
  const A: P2 = [50, 118],
    B: P2 = [293, 40];
  const pic = (y: number, n: number): Scene => {
    const P: P2 = [171, y];
    const st = n === 2;
    return still(
      [
        poly('l', [[36, 24], [171, 24], [171, 134], [36, 134]], { pen: 'a', fill: 0.1, w: 1.6 }),
        poly('r', [[171, 24], [307, 24], [307, 134], [171, 134]], { pen: 'c', fill: 0.1, w: 1.6 }),
        seg('s', A, B, { pen: 'e', w: st ? 3.6 : 1.8, dash: !st }),
        ...(st ? [] : [seg('p', A, P, { pen: 'b', w: 3 }), seg('q', P, B, { pen: 'b', w: 3 }), dotp('d', P, { pen: 'b' })]),
        dotp('a', A),
        dotp('b', B),
      ],
      st ? 'ひらいた2つの面の上の、まっすぐな線' : 'ひらいた2つの面の上の、曲がった道と、まっすぐな線',
    );
  };
  return why(
    'なぜ、開くといちばん短い道が分かるの？',
    '面を開いても、面の上の**長さは変わらない**。平らな面の上で、2点をむすぶいちばん短い線は**直線**。',
    [
      { play: [pic(122, 0), pic(50, 1), pic(79, 2)], note: '折れまがった道（だいだい）は、三角形の2辺の和。いつも、残りの1辺（赤）より長い', ms: 900 },
      { text: '開かずに見取図の上で線を引いても、本当の長さは分からない。**かならず展開図にする**。' },
    ],
  );
}

/** 側面のおうぎ形の、弧と底面の円周の関係。ang0 が中心角。find が r なら、中心角から半径を出すときの説明にする */
export function whyAngle(r: string, l: string, ang0: string, find: 'angle' | 'r' = 'angle'): Why {
  const c: P2 = [92, 30],
    R = 108;
  const f: Scene = still(
    [
      arc('full', c, R, 0, 90, { pie: true, pen: 'a', fill: 0.14, w: 2 }),
      arc('rim', c, R, 0, 90, { pen: 'e', w: 4 }),
      circ('b', [262, 84], 30, { pen: 'e', w: 4 }),
      seg('br', [262, 84], [292, 84], { w: 1.8 }),
      txt('l', [146, 18], l, { size: 14 }),
      txt('r', [277, 74], r, { size: 14 }),
      txt('eq', [206, 122], '="同じ長さ"', { size: 13, pen: 'e' }),
    ],
    '側面のおうぎ形の弧と、底面の円の円周が、同じ長さであることを示した図',
  );
  return why(
    find === 'r' ? 'なぜ、弧と円周は等しいの？' : 'なぜ、中心角がこの式で出るの？',
    `側面のおうぎ形の**弧の長さ**は、底面の**円周**と同じ。弧は、半径 $${l}$ の円のまわりの、一部分になっている。`,
    [
      { fig: f, note: '赤い2つは、組み立てるとぴったり重なる（図の角度は、この問題とは別）' },
      find === 'r'
        ? { lines: [ctr(`"弧"=2π×${l}×[${ang0}/360]`), ctr(`"円周"=2π×${r}`)], note: `弧は、半径 $${l}$ の円のまわりの $[${ang0}/360]$。この2つを等号で結ぶと、$${r}$ の方程式になる` }
        : { lines: [ctr(`[2π×${r}/2π×${l}]=[${r}/${l}]`), ctr(`360×[${r}/${l}]=${ang0}`)], note: '円周どうしの割合は、半径どうしの割合と同じ。1周の 360° に、この割合をかける' },
    ],
  );
}

/** 体積を2通りに表すと、高さが出るわけ */
export function whyTwoWays(): Why {
  const cam: Cam = { yaw: -24, pitch: 18 };
  const p1: Record<string, P3> = { A: [0, 0, 0], B: [1.5, 0, 0], D: [0, 1.5, 0], E: [0, 0, 1.4] };
  const f1 = new Fig(solidPane(p1, cam, [], '三角錐を、面 ABD を下にして見た図'), {}, { h: 160 });
  const a = f1.solo({ fills: [{ id: 'b', p: 'A B D', pen: 'a', fill: 0.36 }, { id: 's', p: 'B D E', pen: 'e', fill: 0.08 }], lines: { AE: { pen: 'c', w: 3.4 } }, rights: ['EAB', 'EAD'] });
  const p2: Record<string, P3> = { B: [0, 0, 0], D: [1.9, 0.5, 0], E: [0.7, 1.7, 0], A: [0.85, 0.75, 0.85], K: [0.85, 0.75, 0] };
  const f2 = new Fig(solidPane(p2, cam, [], '同じ三角錐を、面 BDE を下にして見た図'), {}, { h: 160 });
  const b2 = f2.solo({ names: 'A B D E', fills: [{ id: 's', p: 'B D E', pen: 'e', fill: 0.34 }], lines: { AB: {}, AD: {}, AE: {}, AK: { pen: 'c', w: 3.4 } } });
  return why(
    'なぜ、体積を2通りに表すの？',
    '同じ立体の体積は、**どの面を底面にしても同じ**。求めたいきょりは、$△BDE$ を底面にしたときの「高さ」になっている。',
    [
      { play: [a, b2], note: '1枚目：長さの分かっている面を底面に。2枚目：切り口を底面に。体積は変わらない', ms: 1000 },
      { lines: [ctr('[1/3]×#a{△ABD}×#c{AE}=[1/3]×#e{△BDE}×#c{h}')], note: '左は計算できる。右は $h$ だけが分からないので、方程式になる' },
    ],
    '$h$ は、$A$ から面 $BDE$ に**垂直**に下ろした線の長さ。$AB$ や $AE$ とはちがうよ。',
  );
}

/** 円の接線と半径が垂直 */
export function whyTangent(o: string, t: string, rule: string, title: string = `なぜ、角 ${t} は直角なの？`): Why {
  const c: P2 = [130, 72],
    R = 52;
  const pic = (d: number): Scene => {
    const k = R * d;
    const hl = Math.sqrt(Math.max(0, R * R - k * k));
    return still(
      [
        circ('c', c, R, { fill: 0.08, pen: 'a', w: 2.2 }),
        seg('t', [c[0] + k, 6], [c[0] + k, 150], { pen: 'e', w: 2.6 }),
        seg('r', c, [c[0] + k, c[1]], { pen: 'c', w: 3 }),
        ang('ra', c, [c[0] + k, c[1]], [c[0] + k, 150], { right: true, r: 10, pen: 'c' }),
        dotp('o', c),
        dotp('p1', [c[0] + k, c[1] + hl], { pen: 'e' }),
        dotp('p2', [c[0] + k, c[1] - hl], { pen: 'e' }),
        txt('n', [c[0] - 11, c[1] + 4], o, { size: 14 }),
      ],
      d < 1 ? '円と2点で交わる直線と、中心から引いた垂線' : '円に1点でふれる直線と、そこへ引いた半径',
    );
  };
  return why(title, rule, [
    { play: [pic(0.45), pic(0.8), pic(1)], note: '中心から弦に引いた垂線は、弦の真ん中を通る。直線を外へずらすと、2つの交点が近づき、最後に1点で重なる。直角はそのまま', ms: 900 },
  ]);
}
/** 0〜1 のつまみの文 */
export const pct = (t: number): string => `${Math.round(clamp(t, 0, 1) * 100)}%`;
