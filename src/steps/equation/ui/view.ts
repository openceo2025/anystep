/* 式を画面に描く */
import type { Equation } from '../model.ts';
import { renderEq } from '../render.ts';

/** 幅に合わせて文字サイズを縮める */
export function fitBox(box: HTMLElement): void {
  if (!box.dataset.fs) box.dataset.fs = String(parseFloat(getComputedStyle(box).fontSize));
  let fs = +box.dataset.fs;
  if (box.dataset.lock) fs = Math.min(fs, +box.dataset.lock);
  box.style.fontSize = fs + 'px';
  const eq = box.querySelector('.eq');
  if (!eq || box.clientWidth < 60) return;
  const over = (): boolean =>
    [...eq.querySelectorAll(':scope>.side')].some((sd) => {
      const k = sd.children;
      if (!k.length) return false;
      const r = sd.getBoundingClientRect(),
        a = k[0].getBoundingClientRect(),
        z = k[k.length - 1].getBoundingClientRect();
      return a.left < r.left - 1 || z.right > r.right + 1;
    });
  while (over() && fs > 11) {
    fs -= 1;
    box.style.fontSize = fs + 'px';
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
