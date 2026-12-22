/* ホームのいちばん上で、自動でくり返す小さな実演（データだけ。動かすのは player.ts）。
 *
 * 「1手ずつ動く」がどういうことかを、説明を読まなくても、見れば分かるようにする。
 * どの実演も、その単元で本当に出てくる見せ方と同じ（同じ図の部品を使っている）。 */
import { openCyl, netView } from '../figure/solid.ts';
import { arc, curve, poly, seg, txt, type El, type Scene } from '../figure/scene.ts';
import type { P2 } from '../figure/geom.ts';

export interface DemoStep {
  /** いま何をしているか（rich の記法） */
  say: string;
  scene: Scene;
  /** 動きを自分で書くとき */
  tween?: (t: number) => Scene;
  ms?: number;
  /** 動いたあと、次へ行くまで待つ時間（ミリ秒） */
  hold?: number;
}
export interface Demo {
  /** つながる単元 */
  id: string;
  /** 切りかえのボタンの名前 */
  tab: string;
  steps: DemoStep[];
}

/** 高さをそろえる（切りかえても、下の部品が動かないように） */
export const DEMO_H = 172;
const W = 343;

/* ---- 式：3x + 5 = 20 ---- */
const EY = 86;
const eqs = (alt: string, els: El[]): Scene => ({ view: { x0: 0, y0: 0, x1: W, y1: DEMO_H }, els, alt, h: DEMO_H, pad: [0, 0, 0, 0] });
const T = (id: string, x: number, v: string, o: { y?: number; o?: number } = {}): El => txt(id, [x, o.y ?? EY], v, { size: 30, ...(o.o === undefined ? {} : { o: o.o }) });
const eq0 = eqs('3x + 5 = 20', [T('x', 92, '&x{3x}'), T('p', 158, '&c{+5}'), T('e', 212, '='), T('r', 256, '&c{20}')]);
const eq1 = eqs('3x = 20 − 5', [T('x', 98, '&x{3x}'), T('p', 254, '&c{-5}'), T('e', 146, '='), T('r', 192, '&c{20}')]);
const eq2 = eqs('3x = 15', [T('x', 126, '&x{3x}'), T('e', 174, '='), T('r', 220, '&c{15}')]);
const eq3 = eqs('x = 5', [T('x', 136, '&x{x}'), T('e', 174, '='), T('r', 210, '&c{5}')]);
/** +5 が ＝ の上をこえて、−5 になる */
const hop = (t: number): Scene => {
  const at = (a: number, b: number): number => a + (b - a) * t;
  return eqs(eq1.alt, [T('x', at(92, 98), '&x{3x}'), T('p', at(158, 254), t < 0.5 ? '&c{+5}' : '&c{-5}', { y: EY + 50 * Math.sin(Math.PI * t) }), T('e', at(212, 146), '='), T('r', at(256, 192), '&c{20}')]);
};

/* ---- 図形：三角形の3つの角 ---- */
const B: P2 = [40, 24],
  C: P2 = [292, 24],
  A: P2 = [134, 128];
const deg = (o: P2, p: P2): number => (((Math.atan2(p[1] - o[1], p[0] - o[0]) * 180) / Math.PI) % 360 + 360) % 360;
const bA = deg(B, A),
  cA = deg(C, A);
const R = 34;
const tri = (alt: string, els: El[]): Scene => eqs(alt, [poly('tri', [A, B, C], { w: 2.4, fill: 0.05 }), ...els]);
const pie = (id: string, c: P2, a0: number, a1: number, pen: 'a' | 'b' | 'c'): El => arc(id, c, R, a0, a1, { pie: true, fill: 0.34, pen });
const tri0 = tri('三角形の3つの角に、色がついている', [pie('b', B, 0, bA, 'a'), pie('c', C, cA, 180, 'b'), pie('a', A, 180 + bA, 180 + cA, 'c')]);
const tri1 = tri('三角形の頂点に、3つの角がならんで、一直線になっている', [
  seg('l', [30, 128], [313, 128], { pen: 'g', dash: true }),
  pie('b', A, 180, 180 + bA, 'a'),
  pie('c', A, 180 + cA, 360, 'b'),
  pie('a', A, 180 + bA, 180 + cA, 'c'),
]);
const tri2 = tri(tri1.alt, [...tri1.els.filter((e) => e.id !== 'tri' && e.id !== 'l'), seg('l', [30, 128], [313, 128], { pen: 'e', w: 2.6 }), txt('t', [134, 128], '#e{180°}', { dy: -17, size: 21, bold: true })]);

/* ---- グラフ：y = ax² ---- */
const O: P2 = [171.5, 50];
/** a をかえた放物線。同じ番号の点どうしが動くので、開き方がなめらかに変わる */
function para(a: number, up: number): P2[] {
  const top = a > 0 ? up : 44;
  const u = 20;
  const xm = Math.min(150, Math.sqrt(top / u / Math.abs(a)) * u);
  return Array.from({ length: 41 }, (_, i) => {
    const x = (-1 + i / 20) * xm;
    return [O[0] + x, O[1] + ((a * x * x) / u)] as P2;
  });
}
const graph = (alt: string, a: number, v: string): Scene =>
  eqs(alt, [
    seg('ax', [20, O[1]], [323, O[1]], { pen: 'g', w: 1.5, ends: '>' }),
    seg('ay', [O[0], 6], [O[0], 166], { pen: 'g', w: 1.5, ends: '>' }),
    txt('ox', [323, O[1]], 'x', { dy: 12, dx: -4, size: 15, pen: 'g' }),
    txt('oy', [O[0], 166], 'y', { dx: 12, dy: 5, size: 15, pen: 'g' }),
    curve('g', para(a, 108), { pen: 'd', w: 3 }),
    txt('f', [a > 0 ? 288 : 252, a > 0 ? 112 : 22], v, { size: 21, pen: 'd' }),
  ]);

/* ---- 立体：円柱をひらく ---- */
const CR = 1,
  CH = 1.75;
const v0 = openCyl('n', CR, CH, 0).view,
  v1 = netView(v0, openCyl('n', CR, CH, 1).view);
/** はじめは円柱を大きく見せて、ひらくにつれて、全体が入るように引いていく */
const cyl = (t: number, more: (at: Record<string, P2>) => El[] = () => []): Scene => {
  const n = openCyl('n', CR, CH, t);
  const at = (a: number, b: number): number => a + (b - a) * Math.min(1, t * 1.25);
  const view = { x0: at(v0.x0, v1.x0), x1: at(v0.x1, v1.x1), y0: at(v0.y0, v1.y0), y1: at(v0.y1, v1.y1) };
  return { view, els: [...n.els, ...more(n.at)], alt: t < 0.5 ? '円柱' : '円柱の展開図。側面は長方形、底面は2つの円', h: DEMO_H, pad: [6, 20, 6, 20] };
};
/** 底面の円周を、切って、まっすぐにのばす。t = 1 で、長方形のよこにぴったり重なる */
const roll = (t: number): Scene =>
  cyl(1, (at) => {
    const [mx, my] = [(at.s0[0] + at.s1[0]) / 2, at.s0[1]];
    const k = (1 - t) / CR;
    const ps = Array.from({ length: 61 }, (_, i): P2 => {
      const s = (-1 + i / 30) * Math.PI * CR;
      return k < 1e-4 ? [mx + s, my] : [mx + Math.sin(s * k) / k, my - (1 - Math.cos(s * k)) / k];
    });
    return [curve('ro', ps, { pen: 'e', w: 3.4 })];
  });

export const DEMOS: Demo[] = [
  {
    id: 'equation',
    tab: '式',
    steps: [
      { say: '$3x+5=20$ を解こう', scene: eq0, hold: 1300 },
      { say: '$+5$ を ＝ の向こうへ。符号が変わる', scene: eq1, tween: hop, ms: 1300, hold: 1300 },
      { say: '右がわを計算する', scene: eq2, ms: 800, hold: 1100 },
      { say: '両辺を $3$ でわる。$x=5$', scene: eq3, ms: 800, hold: 1900 },
    ],
  },
  {
    id: 'polygon',
    tab: '図形',
    steps: [
      { say: '三角形の3つの角を、1か所に集めると', scene: tri0, hold: 1300 },
      { say: '頂点に、ぴったりならんで', scene: tri1, ms: 1700, hold: 900 },
      { say: '一直線になる。だから、合わせて $180°$', scene: tri2, ms: 700, hold: 2300 },
    ],
  },
  {
    id: 'parabola',
    tab: 'グラフ',
    steps: [
      { say: '$y=ax^2$ の $a$ を大きくすると', scene: graph('y = 1/2 x² のグラフ。ゆるやかに上に開いた放物線', 0.5, 'y=[1/2]x^2'), hold: 1300 },
      { say: 'グラフの開き方は、せまくなる', scene: graph('y = 2x² のグラフ。せまく上に開いた放物線', 2, 'y=2x^2'), ms: 1500, hold: 1400 },
      { say: '$a$ が負の数なら、下に開く', scene: graph('y = −x² のグラフ。下に開いた放物線', -1, 'y=-x^2'), ms: 1500, hold: 2000 },
    ],
  },
  {
    id: 'volume',
    tab: '立体',
    steps: [
      { say: '円柱を切りひらくと', scene: cyl(0), hold: 1100 },
      { say: '側面は、長方形になる', scene: cyl(1), tween: (t) => cyl(t), ms: 2100, hold: 1100 },
      { say: '円周をのばすと、長方形のよこになる', scene: roll(1), tween: roll, ms: 2000, hold: 2300 },
    ],
  },
];
