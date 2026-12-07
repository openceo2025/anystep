/* 「問題を入力」の画面 */
import { $, showScreen, store } from '../../../core/dom.ts';
import { track } from '../../../core/metrics.ts';
import { MAX_DEPTH, MAX_LEN, decodeNodes, encodeNodes } from '../codec.ts';
import { createEditor, edBack, edChars, edFill, edInsert, edMove, edRenderSides, sanitizeNodes, type Side } from '../editor.ts';
import { parseEquation, UserError } from '../parse.ts';
import { solveSteps } from '../steps.ts';

export interface InputHandlers {
  /** 左上の「もどる」 */
  back(): void;
  /** 「この問題を解く」。code は式のコード（URL に入れる形）。 */
  solve(code: string): void;
}

const ED = createEditor();
let handlers: InputHandlers;

function edRender(): void {
  const v = edRenderSides(ED);
  for (const s of ['L', 'R'] as const) {
    const el = $('ed-' + s);
    el.innerHTML = v[s];
    el.classList.toggle('on', v.on === s);
    $('lbl-' + s).classList.toggle('on', v.on === s);
  }
  store.set('hs-draft', JSON.stringify({ L: ED.L, R: ED.R }));
}
function edTap(e: MouseEvent, side: Side): void {
  const t = e.target as HTMLElement;
  const ek = t.closest<HTMLElement>('.ek'),
    slot = t.closest<HTMLElement>('[data-slot]');
  if (ek) {
    const arr = ED.lists[Number(ek.dataset.l)],
      i = Number(ek.dataset.i);
    const r = ek.getBoundingClientRect();
    ED.cur = { arr, pos: e.clientX < r.left + r.width / 2 ? i : i + 1 };
  } else if (slot) {
    const arr = ED.lists[Number(slot.dataset.slot)];
    ED.cur = { arr, pos: arr.length };
  } else {
    const arr = ED[side];
    ED.cur = { arr, pos: arr.length };
  }
  edRender();
}
function setMsg(err?: string): void {
  const m = $('emsg');
  if (err) {
    m.className = 'emsg err';
    m.textContent = err;
    return;
  }
  m.className = 'emsg';
  m.innerHTML = '左辺・右辺をタップして入力　<button id="ex-fill">例を入れる</button>';
  $('ex-fill').onclick = () => {
    edFill(ED, [{ t: 'f', n: edChars('(2x+3)'), d: edChars('4') }], [...edChars('x-'), { t: 'f', n: edChars('1'), d: edChars('2') }]);
    edRender();
    setMsg();
  };
}
function keyPress(k: string): void {
  if (k === 'del') edBack(ED);
  else edInsert(ED, k);
  edRender();
  setMsg();
}
function goSolve(): void {
  try {
    /* ここで読みとりと途中式づくりを通して、解ける式だけを先へ進める */
    solveSteps(parseEquation(ED.L, ED.R));
    const code = encodeNodes(ED.L, ED.R);
    if (!decodeNodes(code)) {
      /* 共有リンクにできない式：長すぎるか、分数の中の分数が深すぎる */
      setMsg(code.length > MAX_LEN ? '式が長すぎます。もう少し短い式にしてください' : `分数の中に分数を入れるのは、${MAX_DEPTH}段までにしてください`);
      return;
    }
    handlers.solve(code);
  } catch (e) {
    if (e instanceof UserError) {
      setMsg(e.message);
      track('input_error', { msg: e.message });
    } else {
      setMsg('この式はまだあつかえません。式を確認してください');
      console.error(e);
      track('input_error', { msg: '(unexpected)' });
    }
  }
}

export function openInput(): void {
  showScreen('input');
  edRender();
  setMsg();
}

export function initInput(h: InputHandlers): void {
  handlers = h;
  $('in-back').onclick = () => handlers.back();
  $('mv-left').onclick = () => {
    edMove(ED, -1);
    edRender();
  };
  $('mv-right').onclick = () => {
    edMove(ED, 1);
    edRender();
  };
  $('kp').addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-k]');
    if (b) keyPress(b.dataset.k!);
  });
  $('k-go').onclick = goSolve;
  $('ed-L').addEventListener('click', (e) => edTap(e, 'L'));
  $('ed-R').addEventListener('click', (e) => edTap(e, 'R'));
  /* 前に入力していた式（下書き）をもどす */
  try {
    const d = JSON.parse(store.get('hs-draft') || 'null') as { L?: unknown; R?: unknown } | null;
    const L = d && sanitizeNodes(d.L),
      R = d && sanitizeNodes(d.R);
    if (L && R) edFill(ED, L, R);
  } catch {
    /* こわれた下書きは使わない */
  }
}

/** 入力画面でのキー操作（パソコンのキーボードでも打てるように） */
export function inputKey(e: KeyboardEvent): void {
  const map: Record<string, string> = { '*': '*', '/': 'frac', '(': 'paren', ')': 'right', x: 'x', X: 'x', '+': '+', '-': '-', '.': '.' };
  let k: string | null = null;
  if (/^[0-9]$/.test(e.key)) k = e.key;
  else if (Object.hasOwn(map, e.key)) k = map[e.key];
  if (k === 'right' || e.key === 'ArrowRight') {
    edMove(ED, 1);
    edRender();
    e.preventDefault();
    return;
  }
  if (e.key === 'ArrowLeft') {
    edMove(ED, -1);
    edRender();
    e.preventDefault();
    return;
  }
  if (e.key === '=') {
    ED.cur = { arr: ED.R, pos: ED.R.length };
    edRender();
    e.preventDefault();
    return;
  }
  if (e.key === 'Backspace') {
    keyPress('del');
    e.preventDefault();
    return;
  }
  if (e.key === 'Enter') {
    goSolve();
    e.preventDefault();
    return;
  }
  if (k) {
    keyPress(k);
    e.preventDefault();
  }
}
