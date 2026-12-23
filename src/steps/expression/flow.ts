/* 「□ にあてはまる式」「まちがえた計算をなおす」の図。箱と矢印で、式の流れを見せる。画面には依存しない。
 *
 * 行きの矢印を逆にたどると、たす ⇔ ひく が入れかわる。文を読まなくても、「もどるには、逆の計算」が目で分かるようにする。 */
import { PW, at, boxAt, paper } from '../../figure/chart.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { mHeight, mWidth, mx } from '../../math/m.ts';

/** 幅 w・高さ h に入る、文字の大きさ */
const fit = (v: string, w: number, max: number, h: number = 99): number => ((m) => Math.max(8, Math.min(max, (w - 8) / mWidth(m), (h - 6) / mHeight(m))))(mx(v));
const box = (id: string, x: number, y: number, w: number, h: number, v: string, pen: Pen, hot: boolean = false, size: number = 18): El[] => [
  boxAt(`${id}b`, x, y, w, h, { pen, fill: hot ? 0.26 : 0.12, w: hot ? 2.4 : 1.8, enter: 'none', ...(hot ? { hot: true } : {}) }),
  txt(`${id}t`, at(x + w / 2, y + h / 2), v, { size: fit(v, w, size, h), ...(hot ? { bold: true } : {}), ...(v === '？' ? { pen: 'g' as Pen } : {}) }),
];

export interface BackIn {
  /** 行きの計算：'+(2x-3)' */
  op: string;
  /** もどりの計算：'-(2x-3)' */
  inv: string;
  /** 右の式 */
  res: string;
}
/** □ →(op)→ 結果。stage 1 で、もどる矢印が出る。ans を書くと、□ がその式になる */
export function backFig(x: BackIn, stage: 0 | 1, ans?: string): Scene {
  const W1 = 98,
    W2 = 98,
    y = 34,
    h = 38,
    l = 4 + W1 + 6,
    r = PW - 4 - W2 - 6,
    gap = r - l;
  const els: El[] = [
    ...box('q', 4, y, W1, h, ans ?? '□', ans ? 'c' : 'd', !!ans, ans ? 18 : 24),
    ...box('r', PW - 4 - W2, y, W2, h, x.res, 'k'),
    seg('go', at(l, y + 10), at(r, y + 10), { pen: 'b', w: 2.4, ends: '>', enter: 'none' }),
    txt('op', at((l + r) / 2, y - 6), x.op, { size: fit(x.op, gap, 17), pen: 'b', bold: true, enter: 'none' }),
  ];
  if (stage)
    els.push(
      seg('bk', at(r, y + 28), at(l, y + 28), { pen: 'e', w: 2.4, ends: '>', enter: 'draw' }),
      txt('iv', at((l + r) / 2, y + 45), x.inv, { size: fit(x.inv, gap, 17), pen: 'e', bold: true, enter: 'fade' }),
    );
  return paper(els, 98, ans ? `□ は ${ans.replace(/-/g, '−')}` : `□ に ${x.op} をすると ${x.res} になる図`.replace(/-/g, '−'));
}

export interface ForkIn {
  /** まちがえてした計算、正しい計算：'-(3x-2)'、'+(3x-2)' */
  bad: string;
  good: string;
  /** まちがえた答え */
  wrong: string;
}
/** ある式から、まちがいの道と、正しい道に分かれる図。stage 0 はじめ、1 まちがいの道をもどる、2 正しい道へ */
export function forkFig(x: ForkIn, stage: 0 | 1 | 2, o: { q?: string; ans?: string } = {}): Scene {
  const W1 = 92,
    W2 = 92,
    h = 34,
    X2 = PW - 4 - W2,
    yq = 62,
    yt = 18,
    yb = 112;
  const l = 4 + W1 + 5,
    r = X2 - 5;
  const mid = (l + r) / 2;
  const els: El[] = [
    ...box('q', 4, yq, W1, h + 2, o.q ?? '□', o.q ? 'c' : 'd', !!o.q && stage < 2, o.q ? 17 : 24),
    ...box('w', X2, yt, W2, h, x.wrong, 'g'),
    ...box('g', X2, yb, W2, h, o.ans ?? '？', o.ans ? 'c' : 'd', !!o.ans, 17),
    txt('wn', at(X2 + W2 / 2, yt - 10), '"まちがい"', { size: 12.5, pen: 'g', enter: 'none' }),
    txt('gn', at(X2 + W2 / 2, yb + h + 11), '"正しい答え"', { size: 12.5, pen: 'd', enter: 'none' }),
    seg('ga', at(l, yq + 10), at(r, yt + h / 2 - 3), { pen: 'g', w: 2.2, ends: '>', enter: 'none' }),
    txt('go', at(mid - 8, yt + 9), x.bad, { size: fit(x.bad, 100, 16), pen: 'g', bold: true, enter: 'none' }),
    seg('ra', at(l, yq + 28), at(r, yb + h / 2), { pen: stage === 2 ? 'c' : 'b', w: stage === 2 ? 3 : 2.2, ends: '>', enter: 'none' }),
    txt('ro', at(mid - 8, yb + h / 2 + 7), x.good, { size: fit(x.good, 100, 16), pen: stage === 2 ? 'c' : 'b', bold: true, enter: 'none' }),
  ];
  if (stage >= 1)
    els.push(
      seg('bk', at(r, yt + h / 2 + 10), at(l, yq + 21), { pen: 'e', w: 2.4, ends: '>', enter: 'draw' }),
      txt('iv', at(mid + 24, yq + 13), x.good, { size: fit(x.good, 92, 15), pen: 'e', bold: true, enter: 'fade' }),
    );
  return paper(els, 166, `ある式から、まちがいの計算（${x.bad}）と、正しい計算（${x.good}）に分かれる図`.replace(/-/g, '−'));
}
