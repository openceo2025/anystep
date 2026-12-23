/* 「なぜ？」の中身のうち、いくつかの型で使うもの。どれも、できるだけ、その問題の多角形で説明する。 */
import { angleScene, dirW, innerW, outerW, turnW, slideW } from '../../figure/anglefig.ts';
import { dirOf, polar } from '../../figure/geom.ts';
import type { P2, Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { tu, M, dg, gon, inOf, inSum, outOf, reg } from './base.ts';
import { EXACT, an, fan, frames, hub, outs, pencil, pencilFig, rayOf, regPts, ring, sidesOf } from './figs.ts';

/** 三角形の数が、なぜ n−2 なのか */
export function whyTwo(n: number): Why {
  return why(
    'なぜ、角の数より 2 少ないの？',
    '頂点 $A$ から見て、**となりの2つの頂点**には、対角線がひけない。三角形は、$A$ をふくまない辺1本につき1つできるから、辺の数より 2 少ない。',
    [
      { play: frames(fan(4, 2, { h: 160 }), fan(5, 2, { h: 160 }), fan(6, 2, { h: 160 }), fan(7, 2, { h: 160 })), note: '四角形は 2つ、五角形は 3つ、六角形は 4つ、七角形は 5つ' },
      { text: `$A$ から出る辺は 2本。この 2本は、三角形の「向かいの辺」になれない。${gon(n)}なら、${M(`${n}-2=${n - 2}`)}` },
    ],
    `${M(`${n}-2`)} は、対角線の数ではなくて、**三角形の数**。対角線は、もう1本少ない ${n - 3}本。`,
  );
}
/** なぜ、180° に三角形の数をかけてよいのか */
export function whyTimes(n: number): Why {
  return why(
    'なぜ、三角形の角をたすと、内角の和になるの？',
    '対角線で分けると、三角形の角は、ぜんぶ**多角形の頂点**に集まる。あまる角も、足りない角もない。',
    [
      { play: frames(fan(Math.min(n, 6), 2, { h: 160 }), fan(Math.min(n, 6), 3, { h: 160 })), note: '色のついた角を頂点ごとに合わせると、ちょうど多角形の内角になる' },
      { text: '三角形の内角の和は、どんな形でも $180°$。だから、三角形の数だけ $180°$ をたせばよい。' },
    ],
    '三角形の角が、**頂点でない所**にもできる分け方（中の点から分けるなど）では、その分をひく。',
  );
}
/** 中の点から分けたとき、なぜ 360° をひくのか */
export function whyHub(n: number): Why {
  return why('なぜ、360° をひくの？', '点 $P$ のまわりの角は、多角形の内角では**ない**から。$P$ のまわりは1周で $360°$。', [{ play: frames(hub(n, 2, { h: 176 }), hub(n, 3, { h: 176 })), note: '赤い角は、三角形の角にはなるが、多角形の頂点にはない' }], 'ひくのをわすれると、三角形の角をぜんぶたしただけになる。');
}
/** 外角の和が、いつも 360° のわけ（鉛筆） */
export function whyWalk(n: number, pre = ''): Why {
  const k = Math.min(n, 6),
    ps = ring(k, { x0: 90, y0: 44, x1: 262, y1: 160 }),
    h = 204;
  const at = (u: number): ReturnType<typeof pencilFig> => pencilFig(ps, u, { h, alt: `鉛筆が${gon(k)}の辺にそって進む図` });
  return why(
    'なぜ、いつも 360° になるの？',
    '多角形のまわりを1周すると、頂点で**外角の分だけ**向きを変える。1周して、はじめの向きにもどるから、合わせてちょうど**1回転**＝$360°$。',
    [
      { play: frames(...Array.from({ length: k }, (_, i) => [at(i), at(i + 1 - 1e-6)]).flat()), ms: 700, note: `${pre}鉛筆が向きを変えた角をたしていくと、もどってきたときに $360°$` },
      { play: frames(outs(k, 1, { h: 190 }), outs(k, 0.5, { h: 190 }), outs(k, 0, { h: 190, total: true })), note: '多角形をどんどん小さくしても、外角の大きさは変わらない。1点に集まって、1周になる' },
    ],
    '頂点がふえると、1つ1つの外角は小さくなる。和は $360°$ のまま、ふえない。',
  );
}
/** 内角と外角で 180° */
export function whyLine(n: number, i = 0): Why {
  const ps = ring(Math.min(n, 6), { x0: 90, y0: 30, x1: 252, y1: 140 }),
    k = Math.min(i, ps.length - 1);
  return why(
    'となりの内角と外角をたすと、なぜ 180° なの？',
    '外角は、辺を**まっすぐのばした線**と、となりの辺の間の角。内角と外角を合わせると、一直線になる。',
    [
      {
        fig: angleScene({
          h: 172,
          lines: [...sidesOf(ps), rayOf(ps, k, 54)],
          angs: [an('i', innerW(ps, k), '内角', 'a'), an('o', outerW(ps, k), '外角', 'c', { r: 26 })],
          alt: '多角形の1つの頂点に、内角と外角の印をつけた図。合わせて一直線',
        }),
        note: '青い角と緑の角で、一直線',
      },
    ],
    '外角は、$360°$ から内角をひいた角ではない。',
  );
}
/** 正多角形の1つの角は、なぜ、わり算で出るのか */
export function whyEach(n: number): Why {
  const m = Math.min(n, EXACT);
  const ps = regPts(m, { x0: 96, y0: 28, x1: 246, y1: 144 });
  return why(
    'なぜ、わり算でいいの？',
    `正多角形は、辺の長さも角の大きさも**ぜんぶ等しい**。だから、$360°$ を、角の数 $${n}$ で同じ大きさに分ければよい。`,
    [
      {
        fig: angleScene({
          h: 172,
          lines: [...sidesOf(ps), ...ps.map((_, i) => rayOf(ps, i, 24))],
          angs: ps.map((_, i) => an(`e${i}`, outerW(ps, i), '', 'c', { r: 18, fill: 0.45 })),
          alt: `${reg(m)}の外角がすべて等しい図`,
        }),
        note: n > m ? '図は、角の数を少なくした正多角形。外角は、どれも同じ大きさ' : `緑の外角は、${tu(n)}とも同じ大きさ`,
      },
    ],
    'わり算でよいのは、**正多角形のときだけ**。角の大きさがばらばらの多角形では、使えない。',
  );
}
/** 内角を求めるのに、なぜ外角から行くのか */
export function whyFast(n: number): Why {
  return why(
    'なぜ、外角から求めるの？',
    '外角の和は、いつも $360°$ だから、わり算1回ですむ。内角の和からでも、**同じ答え**になる。',
    [
      { lines: [calc0(`180°×(${n}-2)÷${n}`), calc(`${inSum(n)}°÷${n}`), calc(dg(inOf(n)))], note: '内角の和から求めるとき' },
      { lines: [calc0(`180°-360°÷${n}`), calc(`180°-${dg(outOf(n))}`), calc(dg(inOf(n)))], note: '外角から求めるとき。出てくる数が小さい' },
    ],
    '$360°÷n$ で出るのは**外角**。内角がほしいときは、$180°$ からひくのをわすれずに。',
  );
}
/** 角の数は、なぜ 360°÷外角 なのか */
export function whyCount(n: number, e: string): Why {
  const k = Math.max(3, Math.min(n, 10));
  const ps = regPts(k, { x0: 96, y0: 34, x1: 246, y1: 158 });
  const at = (u: number): ReturnType<typeof pencilFig> => pencilFig(ps, u, { h: 192, alt: `鉛筆が${reg(k)}のまわりを進む図` });
  return why(
    'なぜ、360° を外角でわると、角の数になるの？',
    `頂点を1つ通るたびに、向きが ${M(e)} ずつ変わる。$360°$ の中に ${M(e)} が**いくつ入るか**が、頂点の数。`,
    [{ play: frames(at(1 - 1e-6), at(2 - 1e-6), at(3 - 1e-6), at(k - 1e-6)), note: n === k ? `1周するまでに、${n}回曲がる` : '同じ角ずつ曲がって、1周する' }],
  );
}
/** 鉛筆を、三角形の頂点で内角の分だけ回していく図。1周すると、向きがちょうど反対になる */
function spin(): Scene[] {
  const T: P2[] = [
      [70, 30],
      [272, 30],
      [150, 138],
    ],
    ws = [0, 1, 2].map((i) => innerW(T, i)),
    size = ws.map((w) => w.a1 - w.a0);
  /* 辺の上の鉛筆の、まん中の場所 p と向き d。seen は、もう回した角の数 */
  const at = (p: P2, d: number, seen: number, last: string): Scene =>
    angleScene({
      h: 168,
      lines: sidesOf(T),
      angs: [1, 2, 0].slice(0, seen).map((k) => an(`w${k}`, ws[k], '', (['a', 'c', 'd'] as const)[k], { r: 26 })),
      els: pencil(polar(p, 20, d), d),
      alt: `三角形の辺の上で、鉛筆を回していく図。${last}`,
    });
  const m = (i: number, j: number): P2 => [(T[i][0] + T[j][0]) / 2, (T[i][1] + T[j][1]) / 2];
  const d1 = -size[1],
    d2 = d1 - size[2],
    d3 = d2 - size[0];
  return [at(m(0, 1), 0, 0, 'はじめは右向き'), at(m(1, 2), d1, 1, '1つめの角だけ回した'), at(m(2, 0), d2, 2, '2つめの角も回した'), at(m(0, 1), d3, 3, '3つめの角も回すと、左向き')];
}
/** 三角形の内角の和が 180° のわけ（前の単元の復習） */
export function whyTri(): Why {
  const A: P2 = [150, 128],
    B: P2 = [60, 34],
    C: P2 = [270, 34],
    ps = [B, C, A];
  const [wb, wc, wa] = [0, 1, 2].map((i) => innerW(ps, i));
  const lines = [...sidesOf(ps), { id: 'm', a: [40, 128] as P2, b: [300, 128] as P2, help: true, par: 1 }];
  const alt = '三角形の3つの角が、頂点を通る平行線の上で一直線にならぶ図';
  return why('三角形の内角の和は、なぜ 180° なの？', '頂点を通って底辺に平行な線をひくと、錯角が等しいから、3つの角が**一直線**にならぶ。', [
    {
      play: frames(
        { h: 160, lines, angs: [an('b', wb, '', 'a', { r: 24 }), an('c', wc, '', 'c', { r: 24 }), an('a', wa, '', 'd', { r: 24 })], alt },
        { h: 160, lines, angs: [an('b', turnW(slideW(wb, A), 180), '', 'a', { r: 24 }), an('c', turnW(slideW(wc, A), 180), '', 'c', { r: 24 }), an('a', wa, '', 'd', { r: 24 })], alt },
      ),
      note: '青と緑の角が、上の線の所に集まる',
    },
    { play: spin(), ms: 900, note: '鉛筆を、3つの頂点で内角の分だけ回していくと、もとの辺にもどったとき、**反対向き**（半回転 $180°$）になっている' },
  ]);
}
/** 三角形の外角 */
export function whyExt(a: string, c: string): Why {
  const A: P2 = [130, 136],
    B: P2 = [56, 34],
    C: P2 = [206, 34];
  const tb = dirOf(B, A),
    ta = dirOf(C, A);
  const wB = dirW(B, 0, tb),
    wA = dirW(A, 180 + tb, 180 + ta);
  const lines = [...sidesOf([A, B, C]), { id: 'x', a: C, b: [312, 34] as P2 }, { id: 'h', a: C, b: polar(C, 104, tb), help: true }];
  const alt = '三角形の外角の中に、となり合わない2つの内角がぴったり入る図';
  return why('三角形の外角は、なぜ、2つの内角の和なの？', '外角の頂点から、向かいの辺に平行な線をひくと、同位角と錯角で、2つの内角が**ぴったり入る**。', [
    {
      play: frames(
        { h: 168, lines, angs: [an('a', wA, a, 'a'), an('b', wB, c, 'c')], alt },
        { h: 168, lines, angs: [an('a', wA, a, 'a'), an('b', wB, c, 'c'), an('a2', turnW(slideW(wA, C), 180), a, 'a'), an('b2', slideW(wB, C), c, 'c')], alt },
      ),
    },
    { lines: [ctr(`"外角"=#a{${a}}+#c{${c}}`)] },
  ]);
}
/** 式の (n−2) の読み方 */
export const sumLine = (n: number): string => `180°×(${n}-2)`;
/** なぜ、文字の式で求めるのか */
export function whyBack(S: string): Why {
  return why('なぜ、180° でわるの？', '内角の和は、$180°$ の三角形がいくつ集まったものか、だから。いくつ分かを知りたいときは、**わり算**。', [
    { lines: [eq('三角形 1"つ"', '180°'), eq('三角形 2"つ"', '360°'), eq('三角形 3"つ"', '540°')], note: `${M(S)} の中に、$180°$ がいくつ入るかを調べる` },
  ], 'わった答えは**三角形の数**。角の数は、それより 2 多い。');
}
