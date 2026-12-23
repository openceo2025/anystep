/* まとめ：この単元の要点。動かせる図で、立体の中の直角三角形を見せる。 */
import { calc, calc0, ctr, eq } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { puller, vals } from './base.ts';
import { ballFig } from './ball.ts';
import { coneFig } from './cone.ts';
import { boxFig } from './diag.ts';
import { Fig, planePane, type Look, type Scene } from './fig.ts';
import { boxNet, coneNet } from './net.ts';
import { quadFig } from './pyr.ts';
import { whyTwoWays } from './whys.ts';

/** √n を、簡単な形で書く（記法） */
function root(n: number): string {
  let k = 1,
    m = n;
  for (let i = 2; i * i <= m; i++) while (m % (i * i) === 0) [m, k] = [m / (i * i), k * i];
  return m === 1 ? String(k) : `${k === 1 ? '' : k}√{${m}}`;
}
/** √n ＝ 簡単な形。もう簡単なら、そのまま */
const rootEq = (n: number): string => (root(n) === `√{${n}}` ? root(n) : `√{${n}}=${root(n)}`);
const near1 = (x: number): string => String(Math.round(x * 10) / 10);

/* 立体の中の三角形を、横に取り出す */
const outPlay = (): Scene[] => {
  const f = boxFig(4, 3, 3, { labs: { EG: { v: '5', pen: 'a' }, AE: { v: '3', pen: 'c' } }, lines: { AG: { pen: 'b', w: 2.6 }, EG: { pen: 'a', w: 2.4 } } });
  f.n = 1;
  const p = puller(f, { legs: ['EG', 'AE'], hyp: 'AG' }, 5, 3);
  return [f.solo(), p.find(), p.show({ EG: '5', AE: '3', AG: { v: '?', hot: true } })];
};
const boxLab = (a: number, d: number, h: number): Scene => {
  const f = boxFig(a, d, h, {
    names: 'AEFG',
    labs: { EF: { v: String(a), pen: 'k' }, FG: { v: String(d), pen: 'k' }, AE: { v: String(h), pen: 'c' } },
    fills: [{ id: 'lo', p: 'EFG', pen: 'a', fill: 0.2, line: false }, { id: 'up', p: 'AEG', pen: 'b', fill: 0.2, line: false }],
    lines: { EG: { pen: 'a', w: 2.8 }, AG: { pen: 'b', w: 3.2 }, AE: { pen: 'c', w: 2.8 } },
    rights: ['AEG'],
  });
  return f.solo();
};
const pyrLab = (h: number): Scene =>
  quadFig(6, 6, h, {
    names: 'OABCDHM',
    labs: { OH: { v: String(h), pen: 'c' } },
    lines: { OH: { pen: 'c', w: 3 }, AC: { pen: 'g', w: 1.6, dash: true }, BD: { pen: 'g', w: 1.6, dash: true }, HM: { pen: 'a', w: 2.6 }, OM: { pen: 'b', w: 2.8 }, OC: { pen: 'e', w: 2.8 } },
  }, '正四角錐').solo();
/** 開く（t）・まっすぐにする（u） */
const ropeLab = (t: number, u: number): Scene => {
  const look: Look = t === 0 || t === 100 ? { labs: { EF: '5', FG: '3', AE: '6' } } : { names: 'AG' };
  return new Fig(boxNet(5 / 6, 3 / 6, 1, 'bf')(t / 100, t === 100 ? u / 100 : 0), look).solo();
};
/** 糸の長さ（まっすぐさ u のとき） */
const ropeLen = (u: number): number => {
  const k = 0.285 + (0.625 - 0.285) * (u / 100);
  return Math.hypot(5, 6 * k) + Math.hypot(3, 6 * (1 - k));
};
const conePlay = (): Scene[] => {
  const n = coneNet(1 / 4, 1, 1);
  return [new Fig(n(0, 0), { labs: { OA: '8' } }).solo(), new Fig(n(1, 0), { labs: { OA: '8', 'OA′': '8' } }).solo(), new Fig(n(1, 1), { labs: { OA: '8', 'OA′': '8' }, angs: [{ a: 'AOA′', v: '90°', r: 20 }] }).solo()];
};
const cutFig = (): Scene => {
  const f = boxFig(1, 1, 1, { names: 'ABDE', fills: [{ id: 'cut', p: 'BDE', pen: 'e', fill: 0.24 }] }, undefined, '立方体');
  const s = Math.sqrt(3);
  return f.duo({ dim: true }, planePane('q', { B: [-1, 0], D: [1, 0], E: [0, s], M: [0, 0] }, '切り口の三角形を、正面から見た図'), { fills: [{ id: 'cut2', p: 'BDE', pen: 'e', fill: 0.24 }], lines: { EM: { pen: 'c', w: 2.6 } }, rights: ['EMB'] });
};
const ballLab = (d: number): Scene => {
  const p2 = 100 - d * d;
  return ballFig(d / 10, { labs: { OH: { v: String(d), pen: 'c' }, OP: { v: '10', pen: 'b' }, HP: { v: root(p2), pen: 'a' } } }).solo();
};
const earth = (): Scene => {
  const a = Math.PI / 4;
  const k = 1 / Math.cos(a);
  return new Fig(planePane('s', { O: [0, 0], P: [0, k], Q: [Math.sin(a), Math.cos(a)] }, '地球を円で表し、高い所 P から接線 PQ を引いた図', { body: [{ k: 'arc', id: 'e', c: [0, 0], r: 1, a0: 0, a1: 360, pen: 'a', fill: 0.12, w: 2.4 }], ext: [[-1, 0], [1, 0], [0, -1]] }), { dots: 'OPQ', lines: { OQ: { pen: 'a', w: 2.6 }, PQ: { pen: 'c', w: 2.8 }, OP: { pen: 'b', w: 2.4 } }, rights: ['OQP'] }, { mar: [42, 20, 42, 8] }).solo();
};

export const points: Point[] = [
  {
    title: '立体の中の長さの求め方',
    text: '求めたい長さを辺にもつ **直角三角形** を、立体の中からさがす。\n見つけたら、**平面の図として取り出して** かく。あとは三平方の定理。',
    play: outPlay(),
    warn: '見取図では、直角がななめに見える。見た目で決めずに「垂直な辺はどれか」で考える。',
    ex: vals('in', [4, 6, 6], ['mn']),
  },
  {
    title: '直方体の対角線',
    text: '直方体の、向かい合う頂点を結び、中を通る線を **対角線** という。\nまず底の面の #a{$EG$}、次に #b{$AG$}。三平方の定理を2回使う。',
    lines: [eq('AG^2', 'EG^2+AE^2'), ctr('"対角線" = √{"たて"^2+"よこ"^2+"高さ"^2}')],
    lab: {
      params: [
        { id: 'a', name: 'よこ', min: 1, max: 12, step: 1, init: 6 },
        { id: 'd', name: 'たて', min: 1, max: 12, step: 1, init: 3 },
        { id: 'h', name: '高さ', min: 1, max: 12, step: 1, init: 6 },
      ],
      scene: ({ a, d, h }) => boxLab(a, d, h),
      say: ({ a, d, h }) => `#a{$EG^2=${a}^2+${d}^2=${a * a + d * d}$}。$AG^2=${a * a + d * d}+${h}^2=${a * a + d * d + h * h}$ だから、#b{$AG=${rootEq(a * a + d * d + h * h)}$}`,
      hint: '高さだけを変えると、$EG$ は変わらず、$AG$ だけが変わる',
    },
    warn: '底の面の対角線 $EG$ で、答えにしてしまわない。立体の対角線は、もう1回。',
    ex: vals('box', [2, 3, 6]),
  },
  {
    title: '正四角錐の、3つの「高さ」',
    text: '頂点 $O$ の真下は、底面の **対角線の交点** $H$。\n#c{立体の高さ $OH$}、#b{側面の高さ $OM$}、#e{ほかの辺 $OC$} は、どれもちがう長さ。',
    lines: [eq('OC^2', 'OH^2+HC^2'), eq('OM^2', 'OH^2+HM^2')],
    lab: {
      params: [{ id: 'h', name: '高さ OH', min: 2, max: 10, step: 1, init: 5 }],
      scene: ({ h }) => pyrLab(h),
      say: ({ h }) => `底面の1辺は $6$。$HM=3$、$HC=3√{2}$。\n#b{$OM=${rootEq(h * h + 9)}$}、#e{$OC=${rootEq(h * h + 18)}$}`,
      hint: '高さを変えても、いつも $OH$ がいちばん短く、$OC$ がいちばん長い',
    },
    warn: '体積には **立体の高さ** $OH$、側面積には **側面の高さ** $OM$ を使う。',
    ex: vals('pyr', [6, 9], ['edge', 'v']),
  },
  {
    title: '円錐の高さと母線',
    text: '頂点から底面のふちまでの線が **母線**。\n半径・高さ・母線は、**母線が斜辺** の直角三角形になる。',
    lines: [eq('#b{"母線"^2}', '#a{"半径"^2}+#c{"高さ"^2}')],
    fig: coneFig(3, 4, { labs: { AH: { v: '3', pen: 'a' }, OH: { v: '4', pen: 'c' }, OA: { v: '5', pen: 'b' } }, lines: { AH: { pen: 'a', w: 2.8 }, OH: { pen: 'c', w: 2.8 }, OA: { pen: 'b', w: 2.8 } }, rights: ['OHA'] }).solo(),
    warn: '母線を高さとして使わない。直径が書いてあるときは、先に半分にして半径にする。',
    ex: vals('cone', [8, 6], ['dl', 'v']),
  },
  {
    title: '錐の体積と表面積',
    text: '**体積**は、底面積×高さの $[1/3]$。**表面積**は、展開図の面積。\n円錐の側面積は $π×$母線$×$半径。',
    lines: [eq('"体積"', '[1/3]×"底面積"×"高さ"'), eq('"表面積"', '"側面積"+"底面積"')],
    warn: '体積で $[1/3]$ をわすれない。投影図では、平面図が底面の形、立面図の三角形の高さが立体の高さ。',
    ex: vals('proj', [6, 5], ['quad']),
  },
  {
    title: '最短の道は、開いて直線',
    text: '立体の表面を通る、いちばん短い道は、**展開図の上の線分**。\n通る辺が決まっていないときは、**開き方をくらべる**。',
    lab: {
      params: [
        { id: 't', name: '面を開く', min: 0, max: 100, step: 5, init: 0, fmt: (v) => `${v}%` },
        { id: 'u', name: '糸をのばす', min: 0, max: 100, step: 5, init: 0, fmt: (v) => `${v}%` },
      ],
      scene: ({ t, u }) => ropeLab(t, u),
      say: ({ t, u }) => (t < 100 ? '面を開いても、面の上の #e{赤い糸} の長さは変わらない' : u < 100 ? `開き終わった。糸はおよそ $${near1(ropeLen(u))}$ cm。まだ折れている` : 'まっすぐになった。$√{(5+3)^2+6^2}=10$ cm。これがいちばん短い'),
      hint: 'まず「面を開く」を右はしまで動かす。次に「糸をのばす」を動かそう',
    },
    warn: '見取図のまま長さを考えない。かならず展開図をかいてから。',
    ex: vals('ropem', [2, 4, 3]),
  },
  {
    title: '円錐に1周まく糸',
    text: '側面を開くと **おうぎ形**。\n先に **中心角** を求めると、糸をふくむ三角形の形が分かる。',
    lines: [eq('"中心角"', '360°×["半径"/"母線"]')],
    play: conePlay(),
    warn: '中心角を求めずに「直角だろう」と決めない。$60°$ なら正三角形、$90°$ なら直角二等辺三角形、$120°$ なら半分に分けて考える。',
    ex: vals('cone2', [2, 8], ['all']),
  },
  {
    title: '切り口の面積ときょり',
    text: '切り口の辺は、**立体の面の上の線**。面ごとに三平方の定理で長さを出し、切り口を **平面の図にかきなおす**。',
    fig: cutFig(),
    warn: '切り口の三角形を、見た目で直角三角形と決めない。3辺の長さを出してから考える。',
    ex: vals('sec', [4, 4], ['tri']),
  },
  {
    title: '体積を2通りに表す',
    text: '三角錐は、**どの面を底面にしても体積は同じ**。\n点と平面のきょりは、その平面を底面にしたときの「高さ」。\n三角形の **面積** も同じ。対角線に下ろした垂線は、面積を2通りに表して求める。',
    lines: [ctr('[1/3]×"切り口の面積"×h="体積"'), ctr('[1/2]×"対角線"×"垂線"="三角形の面積"')],
    play: whyTwoWays().blocks.flatMap((x) => ('play' in x && x.play ? x.play : 'fig' in x && x.fig ? [x.fig] : [])),
    warn: '求めるきょりは、平面に **垂直** な線の長さ。立体の辺の長さではない。',
    ex: vals('dst', [6, 6]),
  },
  {
    title: '球の切り口',
    text: '球を平面で切ると、切り口は **円**。\n#b{球の半径}・#c{中心からのきょり}・#a{切り口の半径} で、直角三角形ができる。',
    lab: {
      params: [{ id: 'd', name: '中心からのきょり', min: 3, max: 8, step: 1, init: 6 }],
      scene: ({ d }) => ballLab(d),
      say: ({ d }) => `球の半径は $10$。$HP=√{10^2-${d}^2}=${root(100 - d * d)}$`,
      hint: '中心から遠い平面で切るほど、切り口は小さくなる',
    },
    warn: '球の中の立方体では、球の直径は **立方体の対角線**。面の対角線ではない。',
    ex: vals('ball', [5, 3], ['s']),
  },
  {
    title: '身のまわりの問題',
    text: 'まず、**直角がどこにあるか** をさがして、図をかく。\n壁と地面、水平なきょりと高さの差、接線と半径。',
    fig: earth(),
    lines: [calc0('PQ^2=OP^2-OQ^2'), calc('(OP+OQ)×(OP-OQ)')],
    warn: '**単位をそろえる**（m と km、cm と m）。見わたせるきょりでは、地球の半径に高さをたしたものが斜辺。',
    ex: vals('see', [634], ['6378']),
  },
];
