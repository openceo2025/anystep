/* 「なぜ？」シート（下から出てくる説明） */
import { $ } from '../../../core/dom.ts';
import { IC } from '../../../core/icons.ts';
import type { Equation } from '../model.ts';
import { renderExpr } from '../render.ts';
import type { Solution } from '../steps.ts';
import { buildWhy, numlineSVG, type WhyView } from '../why.ts';
import { fitBox, legendHTML, setEq } from './view.ts';

let onDismiss: (() => void) | null = null;
let opener: HTMLElement | null = null;

function whyBody(W: WhyView, eq0: Equation): string {
  let h = `<div class="rule">${W.rule}</div>`;
  W.blocks.forEach((b, i) => {
    if ('html' in b) h += b.html;
    else h += `<div class="wl"><div class="eqbox" data-w="1"></div>${b.note ? `<div class="nt">${b.note}</div>` : ''}</div>`;
    if (i < W.blocks.length - 1) h += '<div class="arr">↓</div>';
  });
  if (W.numline) h += numlineSVG(W.numline);
  if (W.legend) h += legendHTML(eq0);
  if (W.warn) h += `<div class="warnbox">${W.warn}</div>`;
  return h;
}

/** list の手（S の番号）を説明するシートを開く。dismissed は、人がとじたときに呼ばれる。 */
export function openWhy(sol: Solution, eq0: Equation, list: number[], dismissed: () => void): void {
  const Ws = list.map((si) => buildWhy(sol, si));
  let h = '<div class="sheet-bg" id="sbg"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="wt">';
  if (Ws.length === 1) h += `<h3 id="wt">${IC.q}${Ws[0].title}</h3>` + whyBody(Ws[0], eq0);
  else {
    h += `<h3 id="wt">${IC.q}この行でしていること</h3><p class="desc">この行では ${Ws.length} つのことをしている。1つずつ見てみよう。</p>`;
    Ws.forEach((W, j) => {
      h += `<section class="wsec"><h4><span class="wn">${j + 1}</span>${W.title}</h4>${whyBody(W, eq0)}</section>`;
    });
  }
  h += '<button class="btn pri" id="w-close">とじる</button></div></div>';
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const sh = $('sheet');
  sh.innerHTML = h;
  sh.hidden = false;
  const boxes = [...sh.querySelectorAll<HTMLElement>('[data-w]')];
  let bi = 0;
  Ws.forEach((W) =>
    W.blocks.forEach((b) => {
      if ('html' in b) return;
      const box = boxes[bi++];
      if ('expr' in b) {
        box.innerHTML = renderExpr(b.expr);
        fitBox(box);
      } else setEq(box, b.eq);
    }),
  );
  onDismiss = dismissed;
  $('w-close').onclick = dismissWhy;
  $('sbg').onclick = (e) => {
    if ((e.target as HTMLElement).id === 'sbg') dismissWhy();
  };
  $('w-close').focus({ preventScroll: true });
  sh.querySelector('.sheet')!.scrollTop = 0;
}

export const isWhyOpen = (): boolean => !$('sheet').hidden;

/** シートを消す（画面を切りかえるときなど。dismissed は呼ばない） */
export function closeWhy(): void {
  const sh = $('sheet');
  if (sh.hidden) return;
  sh.hidden = true;
  sh.innerHTML = '';
  onDismiss = null;
  if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  opener = null;
}

/** 人がとじた（とじるボタン・外がわのタップ・Esc） */
export function dismissWhy(): void {
  const cb = onDismiss;
  closeWhy();
  if (cb) cb();
}
