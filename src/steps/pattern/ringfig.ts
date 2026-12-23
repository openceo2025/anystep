/* 正多角形の周りに、碁石をならべた図。数え方ごとに、わくのかこみ方を変える。 */
import { at, paper, PW } from '../../figure/chart.ts';
import { dotp, txt, type El, type Scene } from '../../figure/scene.ts';
import type { Pen } from '../../math/m.ts';
import { capsule, type XY } from './figs.ts';

/** かどの場所（px）。左下から、反時計まわり */
function corners(k: number, m: number): { v: XY[]; h: number; step: number } {
  if (k === 4) {
    const a = 124,
      x = (PW - a) / 2;
    return { v: [[x, 30 + a], [x + a, 30 + a], [x + a, 30], [x, 30]], h: a + 60, step: a / (m - 1) };
  }
  if (k === 3) {
    const a = 156,
      x = (PW - a) / 2,
      t = (a * Math.sqrt(3)) / 2;
    return { v: [[x, 22 + t], [x + a, 22 + t], [PW / 2, 22]], h: t + 52, step: a / (m - 1) };
  }
  const R = k === 5 ? 76 : 78;
  const v: XY[] = [];
  const base = k === 5 ? 234 : 240;
  for (let i = 0; i < k; i++) {
    const t = ((base + (360 / k) * i) * Math.PI) / 180;
    v.push([PW / 2 + R * Math.cos(t), 104 - R * Math.sin(t)]);
  }
  const ys = v.map((p) => p[1]),
    d = 28 - Math.min(...ys);
  return { v: v.map((p) => [p[0], p[1] + d] as XY), h: Math.max(...ys) + d + 30, step: (2 * R * Math.sin(Math.PI / k)) / (m - 1) };
}
export type RingMode = 'plain' | 'both' | 'corner' | 'pin' | 'inner' | 'pair';
/** 周りの図。m は1辺にかく石の数。t.side は、わくに書く個数。t.foc は、2つに分けた数え方の、どちらだけを目立たせるか（式の意味を考える問題で使う） */
export function ringFig(k: number, m: number, mode: RingMode, t: { side?: string; dots?: boolean; foc?: 0 | 1 } = {}): Scene {
  const { v, h, step } = corners(k, m);
  const r = Math.min(8, step * 0.34);
  const els: El[] = [];
  const c: XY = [v.reduce((a, p) => a + p[0], 0) / k, v.reduce((a, p) => a + p[1], 0) / k];
  const P = (j: number, i: number): XY => {
    const a = v[j],
      b = v[(j + 1) % k];
    return [a[0] + ((b[0] - a[0]) * i) / (m - 1), a[1] + ((b[1] - a[1]) * i) / (m - 1)];
  };
  for (let j = 0; j < k; j++) {
    const flat = k === 4 && j % 2 === 0;
    const range: [number, number] | null = mode === 'both' || mode === 'corner' ? [0, m - 1] : mode === 'pin' ? [0, m - 2] : mode === 'inner' ? [1, m - 2] : mode === 'pair' ? (flat ? [0, m - 1] : [1, m - 2]) : null;
    const pen: Pen = mode === 'pin' ? 'b' : mode === 'pair' && !flat ? 'b' : mode === 'inner' ? 'b' : 'c';
    const off = t.foc !== undefined && ((mode === 'pin' && t.foc === 0 && j > 0) || (mode === 'inner' && t.foc === 1) || (mode === 'pair' && flat === (t.foc === 1)));
    if (range && !off) els.push(capsule(`cap${j}`, P(j, range[0]), P(j, range[1]), r + (mode === 'both' || mode === 'corner' ? 5 : 4), pen));
    const show = mode !== 'plain' || j === 0;
    const lab = t.side ? (mode === 'pin' ? '(n-1)' : mode === 'inner' ? '(n-2)' : mode === 'pair' && !flat ? '(n-2)' : t.side) : '';
    if (show && lab) {
      const a = P(j, 0),
        b = P(j, m - 1);
      const M: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const L = Math.hypot(M[0] - c[0], M[1] - c[1]);
      const u: XY = [(M[0] - c[0]) / L, (M[1] - c[1]) / L];
      const d = r + 5 + (Math.abs(u[0]) > 0.4 ? 10 + 4.4 * lab.replace(/["'{}]/g, '').length : 12);
      els.push(txt(`s${j}`, at(M[0] + u[0] * d, M[1] + u[1] * d), lab, { size: 15, bold: true, ...(range ? { pen } : {}) }));
    }
  }
  for (let j = 0; j < k; j++)
    for (let i = 0; i < m - 1; i++) {
      const p = P(j, i),
        cor = i === 0;
      const mid = t.dots && i === Math.floor((m - 1) / 2);
      const f = t.foc;
      const plain = (f === 0 && ((mode === 'pin' && j > 0) || (mode === 'both' && cor) || (mode === 'inner' && cor))) || (f === 1 && mode === 'inner' && !cor);
      const pen: Pen | undefined = plain ? undefined : cor && (mode === 'corner' || mode === 'both') ? 'e' : cor && mode === 'inner' ? 'a' : mode === 'pin' || mode === 'inner' ? 'b' : undefined;
      if (mid) {
        const q = P(j, i + 1);
        for (const z of [-1, 0, 1]) els.push(dotp(`e${j}-${z}`, at(p[0] + (q[0] - p[0]) * 0.3 * z, p[1] + (q[1] - p[1]) * 0.3 * z), { r: 1.7, ...(pen ? { pen } : {}) }));
        continue;
      }
      els.push(dotp(`d${j}-${i}`, at(p[0], p[1]), { r, ...(pen ? { pen } : {}), ...(cor && (mode === 'corner' || (mode === 'inner' && f === 1)) ? { hot: true } : {}), ...(plain && mode !== 'both' ? { o: 0.3 } : {}) }));
    }
  const what = { plain: '', both: `1辺ずつを、わくでかこんである${t.foc === 0 ? '' : '。かどの石は2つのわくに入っている'}`, corner: '2回数えている、かどの石が赤い', pin: 'かどを1つずつ入れて、重ならないように分けてある', inner: 'かどの石と、辺の中の石に分けてある', pair: '上下の辺と、左右の中の石に分けてある' }[mode];
  return paper(els, h, `碁石を正${['', '', '', '三', '四', '五', '六'][k]}角形の周りにならべた図。${what}`.replace('正四角形', '正方形'));
}
