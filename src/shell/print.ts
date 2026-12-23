/* プリントをつくる画面。レベルと問題の数をえらぶと、A4 の紙に、問題のページと答えのページができる。
 *
 * 画面では、A4 の紙と同じ幅（718px）で組んだものを、縮めて見せる。式の大きさ合わせ（fitBox）は、組んだ幅で行うので、
 * 印刷しても、見えているとおりに出る。答えには、その問題の動く解説がひらく QRコード をつける。 */
import { $, showScreen } from '../core/dom.ts';
import { track } from '../core/metrics.ts';
import { qrSVG } from '../core/qr.ts';
import type { ShellSolution, ShellState, StepDef } from '../core/step.ts';
import { sceneToHTML } from '../figure/scene.ts';
import { fitBox, onRefit } from './view.ts';

/** 紙の、印刷できる幅と高さ（A4 から、上下左右 10mm ずつを引いたもの。96dpi の px） */
const PW = 718,
  PH = 1040;
const COUNTS = [4, 6, 8, 10];

type AnyDef = StepDef<unknown, ShellState, ShellSolution>;
interface Item {
  code: string;
  lv: number;
  text: string;
  p: unknown;
  sol: ShellSolution;
}
let def: AnyDef;
let lvs = new Set([1]);
/** 問題の数。はじめは、1まいの紙に、ちょうどよく入る数にする */
let count = 0;
let items: Item[] = [];

/** 画面のわく（markup.ts が、ページにはめこむ） */
export const printHTML = (levels: readonly { lv: number; name: string; cls: string }[]): string => `  <h2 class="h2 np">プリントをつくる</h2>
  <div class="icard prbar np">
    <div class="prow"><b id="pr-l1">レベル</b><div class="prlv" role="group" aria-labelledby="pr-l1">${levels.map((l) => `<button class="${l.cls}" data-prlv="${l.lv}" aria-pressed="false">${l.name}</button>`).join('')}</div></div>
    <div class="prow"><b id="pr-l2">問題の数</b><div class="seg" role="group" aria-labelledby="pr-l2">${COUNTS.map((n) => `<button data-prn="${n}" aria-pressed="false">${n}問</button>`).join('')}</div></div>
    <button class="btn pri" id="pr-go"><i data-ic="print"></i>印刷する</button>
    <p class="prnote">最後のページは答え。QRコードを読むと、その問題の動く解説がひらきます</p>
  </div>
  <div id="pr-view" aria-label="プリントの見本"></div>`;

/** えらんだレベルから、同じ数ずつ（あまりは、やさしいほうから）、やさしい順にならべる */
export function spread(levels: readonly number[], n: number): number[] {
  const ls = [...levels].sort((a, b) => a - b);
  return ls.flatMap((lv, i) => Array<number>(Math.floor(n / ls.length) + (i < n % ls.length ? 1 : 0)).fill(lv));
}

function make(): void {
  const seen = new Set<string>(),
    used: string[] = [];
  items = spread([...lvs], count).map((lv) => {
    /* 同じ問題がならばないようにする（作れる問題が少ないレベルでは、あきらめる） */
    for (let i = 0; ; i++) {
      const code = def.newCode(lv, used),
        p = def.open(code),
        text = def.text(p);
      if (seen.has(text) && i < 20) continue;
      seen.add(text);
      used.push(code);
      return { code, lv, text, p, sol: def.solve(p) };
    }
  });
  paint();
}

function paint(): void {
  const names = def.levels.filter((l) => lvs.has(l.lv)).map((l) => l.name);
  const head = (t: string, right: string): string => `<header class="phead"><div><b>${def.name}</b><span>${names.join('・')}${t}</span></div>${right}</header>`;
  const rows = Math.ceil(count / 2);
  const view = $('pr-view');
  view.innerHTML = `<div class="ppage"><div class="psheet" style="--ph:${Math.floor((PH - 74) / rows)}px">${head('', '<div class="pname">名前<i></i></div>')}<ol class="plist">${items
    .map((it, i) => {
      const f = def.figure?.(it.sol, 0) ?? null;
      const tx = def.promptHTML?.(it.p) ?? '';
      return `<li><span class="pn">${i + 1}</span><div class="pb">${tx ? `<div class="ptext">${tx}</div>` : ''}<div class="eqbox plain" data-prob="${i}"></div>${f ? `<div class="pfig">${sceneToHTML(f.scene)}</div>` : ''}</div></li>`;
    })
    .join('')}</ol></div></div>
<div class="ppage"><div class="psheet">${head('　答え', `<div class="purl">${location.host}${location.pathname}</div>`)}<ol class="palist">${items
    .map((it, i) => {
      const url = `${location.origin}${location.pathname}?q=${encodeURIComponent(it.code)}&lv=${it.lv}`;
      return `<li><span class="pn">${i + 1}</span><div class="pans">${def.done(it.p, it.sol).top.replace(/^答え\s*/, '')}</div>${qrSVG(url)}</li>`;
    })
    .join('')}</ol></div></div>`;
  view.querySelectorAll<HTMLElement>('[data-prob]').forEach((el) => def.drawProblem(el, items[Number(el.dataset.prob)].p));
  fit();
}

/** 紙の幅で組んだものを、画面の幅に合わせて縮める */
function fit(): void {
  const view = document.getElementById('pr-view');
  if (!view || !view.clientWidth) return;
  const k = Math.min(1, view.clientWidth / (PW + 40));
  view.querySelectorAll<HTMLElement>('.ppage').forEach((pg) => {
    const s = pg.firstElementChild as HTMLElement;
    s.style.transform = `scale(${k})`;
    s.querySelectorAll<HTMLElement>('.eqbox').forEach(fitBox);
    pg.style.height = `${s.offsetHeight * k}px`;
  });
}

function sync(): void {
  document.querySelectorAll<HTMLElement>('[data-prlv]').forEach((b) => b.setAttribute('aria-pressed', String(lvs.has(Number(b.dataset.prlv)))));
  document.querySelectorAll<HTMLElement>('[data-prn]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.prn) === count)));
}

export function openPrint(): void {
  showScreen('print');
  if (count) make();
  else {
    count = 8;
    make();
    /* 図や長い文のある単元は、8問だと1まいに入らない */
    if ($('pr-view').querySelector<HTMLElement>('.psheet')!.offsetHeight > PH + 80) {
      count = 6;
      items = items.filter((_, i) => i < 6);
      paint();
    }
  }
  sync();
}

export function initPrint<P, S extends ShellState, Sol extends ShellSolution<S>>(d: StepDef<P, S, Sol>, h: { back(): void }): void {
  def = d as unknown as AnyDef;
  $('pr-back').onclick = () => h.back();
  $('pr-new').onclick = make;
  $('pr-go').onclick = () => {
    track('print', { n: count, lv: [...lvs].sort().join('') });
    window.print();
  };
  document.querySelectorAll<HTMLElement>('[data-prlv]').forEach((b) => {
    b.onclick = () => {
      const lv = Number(b.dataset.prlv);
      const next = new Set(lvs);
      if (!next.delete(lv)) next.add(lv);
      /* 1つも無いと、プリントができない */
      if (!next.size) return;
      lvs = next;
      sync();
      make();
    };
  });
  document.querySelectorAll<HTMLElement>('[data-prn]').forEach((b) => {
    b.onclick = () => {
      count = Number(b.dataset.prn);
      sync();
      make();
    };
  });
  onRefit(fit);
}
