/* 方程式を画面に描く（大きさ合わせはシェルの fitBox） */
import { fitBox } from '../../../shell/view.ts';
import type { Equation } from '../model.ts';
import { renderEq } from '../render.ts';

export function setEq(box: HTMLElement, eq: Equation): void {
  box.innerHTML = renderEq(eq);
  fitBox(box);
}

/** 色の見分け方（はじめの式に、かっこや分数があるときは3つめも出す） */
export function legendHTML(eq0: Equation): string {
  const all = [...eq0.L, ...eq0.R];
  const comp = all.some((t) => t.k === 'p' || t.k === 'f');
  return `<div class="legend"><span><i style="background:var(--tx-bg);border-color:var(--tx-bd)"></i>xの項</span><span><i style="background:var(--tc-bg);border-color:var(--tc-bd)"></i>数の項</span>${comp ? '<span><i style="background:var(--tb-bg);border-color:var(--tb-bd)"></i>かっこ・分数のまとまり</span>' : ''}</div>`;
}
