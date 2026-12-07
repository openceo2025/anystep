/* 式を画面に描く */
import type { Equation } from '../model.ts';
import { renderEq } from '../render.ts';

/** 文字をこれより小さくしない（子どもが読める大きさ） */
const MIN_FS = 11;

/** 幅に合わせて文字サイズを縮める。
 *
 * ふだんは、左辺と右辺に同じ幅をわりあてる。こうすると、＝の位置がどの行でもそろう。
 * ただ、片方の辺だけが長い式（例：20x = 45x − 225 + 372 − 120 + 48）は、短い辺の側があいているのに、
 * 11px まで縮めても長い辺が入らないことがある。そのときだけ、＝を中央からずらして長い辺に幅をゆずり
 * （.uneven）、もう一度大きい文字から合わせ直す。 */
export function fitBox(box: HTMLElement): void {
  if (!box.dataset.fs) box.dataset.fs = String(parseFloat(getComputedStyle(box).fontSize));
  let fs0 = +box.dataset.fs;
  if (box.dataset.lock) fs0 = Math.min(fs0, +box.dataset.lock);
  box.classList.remove('uneven');
  box.style.fontSize = fs0 + 'px';
  const eq = box.querySelector('.eq');
  if (!eq || box.clientWidth < 60) return;
  /* どちらかの辺の中身が、辺の枠か式の欄からはみ出しているか（1px まではよい） */
  const over = (): boolean => {
    const b = box.getBoundingClientRect();
    return [...eq.querySelectorAll(':scope>.side')].some((sd) => {
      const k = sd.children;
      if (!k.length) return false;
      const r = sd.getBoundingClientRect(),
        a = k[0].getBoundingClientRect(),
        z = k[k.length - 1].getBoundingClientRect();
      return a.left < Math.max(r.left, b.left) - 1 || z.right > Math.min(r.right, b.right) + 1;
    });
  };
  const shrink = (): void => {
    let fs = fs0;
    box.style.fontSize = fs + 'px';
    while (over() && fs > MIN_FS) {
      fs -= 1;
      box.style.fontSize = fs + 'px';
    }
  };
  shrink();
  if (over()) {
    box.classList.add('uneven');
    shrink();
  }
}

export function setEq(box: HTMLElement, eq: Equation): void {
  box.innerHTML = renderEq(eq);
  fitBox(box);
}

/** 画面にある式を、すべて幅に合わせ直す（画面の回転や、文字の読みこみが終わったとき） */
export function refitAll(): void {
  document.querySelectorAll<HTMLElement>('.eqbox').forEach((b) => {
    if (b.querySelector('.eq')) fitBox(b);
  });
}

/** 色の見分け方（はじめの式に、かっこや分数があるときは3つめも出す） */
export function legendHTML(eq0: Equation): string {
  const all = [...eq0.L, ...eq0.R];
  const comp = all.some((t) => t.k === 'p' || t.k === 'f');
  return `<div class="legend"><span><i style="background:var(--tx-bg);border-color:var(--tx-bd)"></i>xの項</span><span><i style="background:var(--tc-bg);border-color:var(--tc-bd)"></i>数の項</span>${comp ? '<span><i style="background:var(--tb-bg);border-color:var(--tb-bd)"></i>かっこ・分数のまとまり</span>' : ''}</div>`;
}
