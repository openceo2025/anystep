/* 「なぜ？」シート（下から出てくる説明）のわく。中身はステップの why() からもらう。 */
import { $ } from '../core/dom.ts';
import { IC } from '../core/icons.ts';
import type { WhyPart } from '../core/step.ts';

let onDismiss: (() => void) | null = null;
let opener: HTMLElement | null = null;

/** シートのうしろの画面（.app）。シートを開いているあいだは inert にして、Tab でうしろへ出ないようにする。 */
const backdrop = (): HTMLElement | null => document.querySelector<HTMLElement>('.app');

/** 説明（1つ以上）のシートを開く。dismissed は、人がとじたときに呼ばれる。 */
export function openWhy(parts: WhyPart[], dismissed: () => void): void {
  let h = '<div class="sheet-bg" id="sbg"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="wt">';
  if (parts.length === 1) h += `<h3 id="wt">${IC.q}${parts[0].title}</h3>` + parts[0].html;
  else {
    h += `<h3 id="wt">${IC.q}この行でしていること</h3><p class="desc">この行では ${parts.length} つのことをしている。1つずつ見てみよう。</p>`;
    parts.forEach((W, j) => {
      h += `<section class="wsec"><h4><span class="wn">${j + 1}</span>${W.title}</h4>${W.html}</section>`;
    });
  }
  h += '<button class="btn pri" id="w-close">とじる</button></div></div>';
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const sh = $('sheet');
  sh.innerHTML = h;
  sh.hidden = false;
  /* 式の場所に、説明ごとに順に式を描く */
  const boxes = [...sh.querySelectorAll<HTMLElement>('[data-w]')];
  let bi = 0;
  parts.forEach((W) => {
    W.fill(boxes.slice(bi, bi + W.boxes));
    bi += W.boxes;
  });
  onDismiss = dismissed;
  $('w-close').onclick = dismissWhy;
  $('sbg').onclick = (e) => {
    if ((e.target as HTMLElement).id === 'sbg') dismissWhy();
  };
  /* うしろの画面を操作できなくする（Tab・読み上げ・クリック）。旧版は Tab でシートの外へ出られた */
  backdrop()?.setAttribute('inert', '');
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
  /* inert を外してから、開いたボタンにフォーカスをもどす（inert の中にはフォーカスできない） */
  backdrop()?.removeAttribute('inert');
  if (opener && opener.isConnected) opener.focus({ preventScroll: true });
  opener = null;
}

/** 人がとじた（とじるボタン・外がわのタップ・Esc） */
export function dismissWhy(): void {
  const cb = onDismiss;
  closeWhy();
  if (cb) cb();
}
