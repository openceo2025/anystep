/* まとめ。動かせる図は2つ：頂点を動かして性質を見る平行四辺形と、頂点が平行線の上をすべる三角形。 */
import { angleScene, wedge, type AngSpec } from '../../figure/anglefig.ts';
import { paper, table } from '../../figure/chart.ts';
import { dist } from '../../figure/geom.ts';
import { dotp, type Scene } from '../../figure/scene.ts';
import { eq, say } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { railFig } from './area.ts';
import { DIRS, mid, nameAll, polar, turnFrames, type P2, type Pg } from './base.ts';
import { FIVE, condFrames } from './cond.ts';
import { lenTxt } from './len.ts';
import { midTurn } from './spa.ts';
import { venn } from './spec.ts';
import { trans } from './trans.ts';

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const LB: P2 = [112, 34],
  LAB = 118;
const cmOf = (px: number): string => String(Math.round(px / 2) / 10);
function labPg(b: number, w: number): Pg {
  const A = polar(LB, LAB, b),
    C: P2 = [LB[0] + w, LB[1]];
  return { A, B: LB, C, D: [A[0] + w, A[1]], O: mid(A, C) };
}
/** 点 A と点 C を動かせる平行四辺形。b は ∠B、w は BC の長さ */
function pgLab(b: number, w: number): Scene {
  const g = labPg(b, w);
  /* 角の大きさは、図の下の文に同じ色で書く（図の中に書くと、対角線と重なって読めない） */
  const ang = (id: string, p: P2, o: P2, q: P2, pen: AngSpec['pen']): AngSpec => ({ id, w: wedge(p, o, q), pen });
  const L = (k: string, x: object = {}): { id: string; a: P2; b: P2 } => ({ id: k, a: g[DIRS[k][0]], b: g[DIRS[k][1]], ...x });
  return angleScene({
    h: 192,
    lines: [L('AB', { pen: 'a', w: 3.4 }), L('DC', { pen: 'a', w: 3.4 }), L('AD', { pen: 'c', w: 3.4 }), L('BC', { pen: 'c', w: 3.4 }), L('AO', { tick: 1, w: 1.8 }), L('CO', { tick: 1, w: 1.8 }), L('BO', { tick: 2, w: 1.8 }), L('DO', { tick: 2, w: 1.8 })],
    angs: [ang('a', g.B, g.A, g.D, 'd'), ang('b', g.A, g.B, g.C, 'b'), ang('c', g.B, g.C, g.D, 'd'), ang('d', g.C, g.D, g.A, 'b')],
    els: [dotp('dragA', g.A, { pen: 'e', r: 8 }), dotp('dragC', g.C, { pen: 'e', r: 8 }), lenTxt('ab', g.A, g.B, cmOf(LAB), g.O, 'a'), lenTxt('dc', g.D, g.C, cmOf(LAB), g.O, 'a'), lenTxt('bc', g.B, g.C, cmOf(w), g.O, 'c', 18), lenTxt('ad', g.A, g.D, cmOf(w), g.O, 'c', 18)],
    names: [...nameAll({ A: g.A, B: g.B, C: g.C, D: g.D }, g.O), { p: g.O, v: 'O' }],
    alt: `平行四辺形 ABCD。角 B と角 D が ${b} 度、角 A と角 C が ${180 - b} 度。向かい合う辺の長さはそれぞれ等しい`,
  });
}
const sayLab = (b: number, w: number): string => {
  const g = labPg(b, w),
    ac = Math.round(dist(g.A, g.C)),
    bd = Math.round(dist(g.B, g.D)),
    sq = w === LAB;
  const head = `$#d{∠A=∠C=${180 - b}°}$、$#b{∠B=∠D=${b}°}$。となり合う角の和は $180°$。`;
  if (b === 90 && sq) return `${head}角も辺もそろって、**正方形** になった。`;
  if (b === 90) return `${head}角がぜんぶ直角で、**長方形** になった。対角線の長さも等しい。`;
  if (sq) return `${head}辺がぜんぶ等しくて、**ひし形** になった。対角線は垂直に交わる。`;
  return `${head}対角線は、どちらもまん中で交わるが、長さは $AC=${cmOf(ac)}$、$BD=${cmOf(bd)}$ で **ちがう**。`;
};
const diaTable = (): Scene => {
  const t = table(
    'd',
    [
      ['', 'まん中で交わる', '長さが等しい', '垂直に交わる'],
      ['平行四辺形', '○', '', ''],
      ['長方形', '○', '○', ''],
      ['ひし形', '○', '', '○'],
      ['正方形', '○', '○', '○'],
    ],
    { head: 'both', rowH: 38, cols: [0.25, 0.27, 0.24, 0.24], size: 12.5 },
  );
  return paper(t.els, t.h, '対角線の性質の表。まん中で交わるのは4つとも。長さが等しいのは長方形と正方形。垂直に交わるのは、ひし形と正方形');
};
/** 途中式の図だけを、順に取り出す */
const transFrames = (): Scene[] => {
  const s = trans.solve(trans.read(vals('trans', [], ['q4', 's0'])));
  return s.S.map((r) => r.fig).filter((f, i, a): f is Scene => !!f && f !== a[i - 1]);
};

export const points: Point[] = [
  {
    title: '平行四辺形の定義と性質',
    text: '**2組の向かい合う辺が、それぞれ平行な四角形** を、平行四辺形という（定義）。平行四辺形 $ABCD$ は、記号で $▱ABCD$ と書く。対角線の交点 $O$ のまわりに半回転させると、自分にぴったり重なる。',
    play: turnFrames(62, 'side'),
    lines: [say('・2組の向かい合う **辺** は、それぞれ等しい'), say('・2組の向かい合う **角** は、それぞれ等しい'), say('・**対角線** は、それぞれの中点で交わる')],
    warn: '「平行」は言葉の約束（定義）。「・」の3つは、そこから証明できる **性質**。',
    ex: vals('ang', [110], ['a', 'c']),
  },
  {
    title: '形を変えても成り立つこと',
    text: 'かたむきや長さを変えても、向かい合う辺・角は等しいまま。**となり合う角の和は、いつも $180°$**。',
    lab: {
      params: [
        { id: 'b', name: '∠B', min: 50, max: 130, step: 2, init: 64, fmt: (v) => `${v}°` },
        { id: 'w', name: 'BC', min: 88, max: 138, step: 2, init: 136, fmt: (v) => `${cmOf(v)}cm` },
      ],
      scene: (v) => pgLab(v.b, v.w),
      say: (v) => sayLab(v.b, v.w),
      drag: [
        { id: 'dragA', move: (p) => ({ b: clamp(Math.round((Math.atan2(p[1] - LB[1], p[0] - LB[0]) * 180) / Math.PI / 2) * 2, 50, 130) }) },
        { id: 'dragC', move: (p) => ({ w: clamp(Math.round((p[0] - LB[0]) / 2) * 2, 88, 138) }) },
      ],
      hint: '$∠B$ を $90°$ にしたり、$BC$ を $5.9$ cm にしたりしてみよう',
    },
    warn: '対角線の **長さ** は、等しいとはかぎらない。',
    ex: vals('adg', [70, 65], ['cad']),
  },
  {
    title: '平行四辺形になるための条件',
    text: '次の5つの **どれか1つ** に当てはまる四角形は、いつも平行四辺形になる。',
    lines: FIVE.map((x, i) => say(`${i + 1}．${x.t}`)),
    warn: '5つめは、**同じ1組の辺** が、平行で、長さも等しいこと。道具箱や折りたたみの台が、いつも平行に動くのも、この条件のおかげ。',
    ex: vals('cond', [], ['p1', 's1']),
  },
  {
    title: '似ているけれど、ならない例',
    text: '「1組が平行で、**もう1組** が等しい」だけでは、平行四辺形とはかぎらない。同じ印のまま、台形がかける。**反例** が1つあれば、「いつも」とは言えない。',
    play: condFrames('p2', 's1'),
    warn: '図の見た目で決めない。分かっている印だけで考えよう。',
    ex: vals('cond', [], ['p2', 's1']),
  },
  {
    title: '長方形・ひし形・正方形',
    text: '4つの **角** がすべて等しい四角形が長方形、4つの **辺** がすべて等しい四角形がひし形、**両方** なら正方形。どれも、平行四辺形の仲間。',
    fig: venn(),
    warn: '「正方形は長方形である」は正しい。「長方形は正方形である」とは、かぎらない。',
    ex: vals('kin', [], ['sq', 're']),
  },
  {
    title: '対角線の性質',
    text: '**長さが等しい** のが長方形、**垂直に交わる** のがひし形。逆に、平行四辺形の対角線の長さが等しければ長方形に、垂直に交われば、ひし形になる。',
    fig: diaTable(),
    warn: '対角線が等しい **だけ** の四角形は、台形のこともある。「平行四辺形である」ことが先に要る。',
    ex: vals('spec', [], ['pa', 'dl', 'x0']),
  },
  {
    title: '直角三角形の斜辺の中点',
    text: '直角三角形の **斜辺の中点** から、3つの頂点までの長さは、どれも等しい。半回転させて **長方形** にすると、対角線の半分どうしだと分かる。',
    play: [0, 0.25, 0.5, 0.75, 1].map((t) => midTurn(35, t, t === 1)),
    lines: [eq('AM', 'BM=CM')],
    warn: '使えるのは、**直角三角形** のときだけ。',
    ex: vals('mid', [10, 35], ['am']),
  },
  {
    title: '平行線と面積',
    text: '底辺が共通で、頂点が **底辺に平行な線の上** にあれば、三角形の面積は等しい。高さが、平行線の間のきょりで同じだから。',
    lab: {
      params: [{ id: 'x', name: '頂点 A の場所', min: 40, max: 302, step: 2, init: 120, fmt: (v) => String(Math.round((v - 40) / 2.62)) }],
      scene: (v) => railFig(v.x, { h: "6'cm'", b: "7'cm'", drag: dotp('drag', [v.x, 156], { pen: 'a', r: 8 }) }),
      say: () => "底辺 $#c{7'cm'}$、高さ $#e{6'cm'}$ は変わらない。面積は、いつも $7×6÷2=21'cm'^2$。",
      drag: [{ id: 'drag', move: (p) => ({ x: clamp(Math.round(p[0] / 2) * 2, 40, 302) }) }],
      hint: '頂点を、平行線の上で左右に動かしてみよう。形は変わっても、面積は同じ',
    },
    warn: '$△ABC=△DBC$ は、**面積** が等しいこと。合同（$≡$）とは、かぎらない。',
    ex: vals('eqa', [], ['tr1', 's0']),
  },
  {
    title: '等積変形',
    text: '頂点を、**底辺に平行な線の上** で動かすと、面積を変えずに形が変わる。四角形は三角形に、折れた境界線はまっすぐにできる。',
    play: transFrames(),
    warn: '平行にひくのは、動かさない2点を結ぶ **対角線**。交点は、残したい辺の **延長の上** にとる。',
    ex: vals('trans', [], ['bd', 's0']),
  },
];
