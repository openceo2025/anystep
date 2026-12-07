/* 解く画面：途中式を1行ずつ出して、動きで見せる */
import { TM, playRange } from '../../../core/anim.ts';
import { $, RM, showScreen, sleep, store } from '../../../core/dom.ts';
import { IC, paintIcons } from '../../../core/icons.ts';
import { track } from '../../../core/metrics.ts';
import { qeq, type Rat } from '../../../core/rational.ts';
import type { Level } from '../generate.ts';
import { clone, evalSum, type Equation } from '../model.ts';
import { MINUS } from '../render.ts';
import type { Solution, StepState } from '../steps.ts';
import { legendHTML, setEq } from './view.ts';
import { closeWhy, openWhy } from './why.ts';

export interface SolveHandlers {
  /** 左上の「もどる」 */
  back(lv: 0 | Level): void;
  /** 「次の問題」「別の問題」（レベル出題）／「別の問題を入力」（入力した問題） */
  next(lv: 0 | Level): void;
  /** 「この問題を共有」 */
  share(): void;
  /** 「なぜ？」シートを開いた／人がとじた */
  whyOpened(): void;
  whyDismissed(): void;
}

/** 行 = 途中式として書く状態 */
interface Line {
  /** S の番号 */
  si: number;
  /** まとまり（G の番号） */
  g: number;
  /** 「もっと細かく」でひらいた行か */
  sub: boolean;
}

const LV: Record<number, { name: string; c: string }> = {
  1: { name: '初級', c: '--lv1' },
  2: { name: '中級', c: '--lv2' },
  3: { name: '上級', c: '--lv3' },
  4: { name: '鬼', c: '--lv4' },
  0: { name: '入力した問題', c: '--lv5' },
};

const APP = {
  lv: 0 as 0 | Level,
  /* eq0 と sol は openSolve が必ず先に入れる */
  eq0: null as unknown as Equation,
  sol: null as unknown as Solution,
  fine: true,
  expanded: new Set<number>(),
  lines: [] as Line[],
  /** いま何行目まで出しているか */
  k: 0,
  busy: false,
  plain: false,
  /** 問題を開くたびに1ふえる。古い問題のアニメーションが、新しい問題の画面をさわらないようにする。 */
  run: 0,
  doneSent: false,
  /** 答え（完了カード）を出してよいか。最後の行の動きが終わってから true にする（答えが先に見えないように）。 */
  doneShown: false,
};
let handlers: SolveHandlers;

const draw = (box: HTMLElement, s: StepState): void => setEq(box, s.eq);
const hintOf = (s: StepState): StepState['hint'] => s.hint;

/* 行 = 途中式として書く状態（mid は動きの途中なので行にしない） */
const realIn = (gi: number): number[] => {
  const a: number[] = [];
  APP.sol.S.forEach((s, i) => {
    if (s.g === gi && !s.mid) a.push(i);
  });
  return a;
};
function computeLines(): void {
  const L: Line[] = [{ si: 0, g: 0, sub: false }];
  APP.sol.G.forEach((_g, gi) => {
    if (gi === 0) return;
    const fine = realIn(gi);
    if (!fine.length) return;
    if (APP.fine || APP.expanded.has(gi)) fine.forEach((i) => L.push({ si: i, g: gi, sub: fine.length > 1 && !APP.fine }));
    else L.push({ si: fine[fine.length - 1], g: gi, sub: false });
  });
  APP.lines = L;
}
const fineCount = (gi: number): number => realIn(gi).length;
function lineInfo(ln: Line): { label: string; desc: string } {
  const { S, G } = APP.sol,
    g = G[ln.g],
    s = S[ln.si];
  const single = fineCount(ln.g) <= 1,
    isFine = APP.fine || ln.sub;
  return { label: ln.si === 0 ? '項に色をつける' : isFine && !single ? s.label : g.label, desc: isFine || single ? s.desc : g.desc };
}
function rowHTML(ln: Line, i: number, cur: boolean): string {
  const inf = lineInfo(ln);
  let acts = '';
  if (cur) {
    acts = '<div class="acts"><button data-act="why"><i data-ic="q"></i>なぜ？</button>';
    if (!APP.fine && ln.g > 0 && fineCount(ln.g) > 1)
      acts += `<button data-act="more"><i data-ic="doc"></i>${APP.expanded.has(ln.g) ? 'まとめて見る' : 'もっと細かく'}</button>`;
    acts += '</div>';
  }
  const legend = ln.si === 0 ? legendHTML(APP.eq0) : '';
  return `<li class="row${ln.sub ? ' sub' : ''}${cur ? ' cur' : ''}" data-i="${i}" tabindex="0" title="タップでアニメーションをもう一度"><div class="rh"><div class="num">${i + 1}</div><span class="chip">${inf.label}</span></div><div class="eqbox"></div>${cur ? `<div class="desc">${inf.desc}</div>` : ''}${legend}${acts}</li>`;
}
function renderRows(animFrom?: number): void {
  const list = $('steps'),
    n = APP.k;
  list.classList.toggle('plainmode', APP.plain);
  if (n === 0) {
    list.innerHTML = '<li class="hint">「1つすすむ」をおすと、式が1つずつ動いていくよ</li>';
    updateUI();
    return;
  }
  list.innerHTML = APP.lines
    .slice(0, n)
    .map((ln, i) => rowHTML(ln, i, i === n - 1))
    .join('');
  paintIcons(list);
  list.querySelectorAll<HTMLElement>('.row').forEach((row, i) => {
    const box = row.querySelector<HTMLElement>('.eqbox')!;
    if (APP.plain) box.classList.add('plain');
    setEq(box, APP.sol.S[animFrom != null && i === n - 1 ? animFrom : APP.lines[i].si].eq);
  });
  updateUI();
}
function curRow(): HTMLElement | null {
  return $('steps').querySelector<HTMLElement>('.row.cur');
}
function updateUI(): void {
  const end = APP.k >= APP.lines.length,
    ln = APP.k > 0 ? APP.lines[APP.k - 1] : null;
  /* 最後の行より前にもどったら、答えはまた隠す（もう一度最後まで動いてから出す） */
  if (!end) APP.doneShown = false;
  const done = end && APP.doneShown;
  const goal = $('sv-goal');
  if (done && !APP.sol.res.none) {
    goal.classList.add('done');
    $('sv-goal-t').textContent = 'xだけになった！';
  } else {
    goal.classList.remove('done');
    $('sv-goal-t').textContent = ln ? APP.sol.G[ln.g].goal : 'x だけにする';
  }
  $<HTMLButtonElement>('c-first').disabled = APP.k < 1 || APP.busy;
  $<HTMLButtonElement>('c-prev').disabled = APP.k < 1 || APP.busy;
  $<HTMLButtonElement>('c-next').disabled = end || APP.busy;
  $<HTMLButtonElement>('c-play').disabled = APP.k < 1 || APP.busy;
  $('c-next').classList.toggle('nudge', APP.k === 0 && !APP.busy);
  $('md-n').setAttribute('aria-pressed', String(!APP.fine));
  $('md-f').setAttribute('aria-pressed', String(APP.fine));
  renderDone(done);
}
function vText(q: Rat): string {
  return q.d === 1 ? String(q.n).replace('-', MINUS) : `${q.n < 0 ? MINUS : ''}${Math.abs(q.n)}/${q.d}`;
}
function renderDone(end: boolean): void {
  const el = $('done');
  /* 中身が同じなら作り直さない（アニメーションの終わりに、押そうとしていたボタンが入れかわらないように） */
  const key = end ? `${APP.run}|${APP.plain}` : '';
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  if (!end) {
    el.innerHTML = '';
    return;
  }
  const r = APP.sol.res;
  let top: string,
    check = '';
  if (r.none) top = r.all ? 'xにどんな数を入れても成り立つ' : '解なし';
  else {
    top = `答え <span class="m" style="font-family:var(--math);font-size:22px">x = ${vText(r.x)}</span>`;
    const l = evalSum(APP.eq0.L, r.x),
      rr = evalSum(APP.eq0.R, r.x);
    check = `<div class="check"><b>たしかめ</b>　はじめの式に x = <span class="m">${vText(r.x)}</span> を入れると<br>左辺 = <span class="m">${vText(l)}</span>、右辺 = <span class="m">${vText(rr)}</span>　${qeq(l, rr) ? '→ 等しい！' : ''}</div>`;
  }
  el.innerHTML = `<div class="done-card"><div class="done-top"><span class="ck">${IC.check}</span><b>${top}</b></div>${check}<div class="btns"><button class="btn" id="d-replay">最初にもどる</button><button class="btn" id="d-plain">${APP.plain ? '色つきにもどす' : '途中式だけ見る'}</button><button class="btn pri" id="d-next">${APP.lv ? '次の問題' : '別の問題を入力'}</button><button class="btn shr" id="d-share">${IC.share}この問題を共有</button></div></div>`;
  $('d-replay').onclick = toFirst;
  $('d-plain').onclick = () => {
    APP.plain = !APP.plain;
    renderRows();
  };
  $('d-next').onclick = () => handlers.next(APP.lv);
  $('d-share').onclick = () => handlers.share();
}

/* はじめの式に、項ごとの色を順につける */
async function colorIn(box: HTMLElement): Promise<void> {
  box.classList.add('mono');
  const tms = [...box.querySelectorAll<HTMLElement>('.side>.tm, .tb .tm')];
  tms.forEach((t, i) => {
    t.style.transitionDelay = i * TM.color + 'ms';
  });
  await sleep(RM ? 0 : 500);
  box.classList.remove('mono');
  await sleep(RM ? 0 : tms.length * TM.color + 700);
  tms.forEach((t) => {
    t.style.transitionDelay = '';
  });
}
async function showFirst(box: HTMLElement): Promise<void> {
  box.classList.add('mono');
  setEq(box, APP.sol.S[0].eq);
  await colorIn(box);
}

async function advance(): Promise<boolean> {
  if (APP.busy || APP.k >= APP.lines.length) return false;
  const run = APP.run;
  const alive = (): boolean => run === APP.run;
  APP.busy = true;
  try {
    if (APP.k === 0) {
      APP.k = 1;
      renderRows();
      const row = curRow()!;
      row.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' });
      await showFirst(row.querySelector<HTMLElement>('.eqbox')!);
    } else {
      const from = APP.lines[APP.k - 1].si;
      APP.k++;
      renderRows(from);
      const row = curRow()!;
      row.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' });
      await playRange(row.querySelector<HTMLElement>('.eqbox')!, draw, APP.sol.S, from, APP.lines[APP.k - 1].si, hintOf, alive);
    }
  } finally {
    if (alive()) {
      /* 最後の行まで動き終わったので、ここで答えを出す */
      if (APP.k >= APP.lines.length) APP.doneShown = true;
      APP.busy = false;
      updateUI();
    }
  }
  if (!alive()) return false;
  if (APP.k >= APP.lines.length && !APP.doneSent) {
    APP.doneSent = true;
    track('done', { lv: APP.lv, lines: APP.lines.length, fine: APP.fine });
  }
  return true;
}
function stepBack(): void {
  if (APP.busy || APP.k < 1) return;
  APP.k--;
  renderRows();
  const r = curRow();
  if (r) r.scrollIntoView({ block: 'nearest' });
}
function toFirst(): void {
  if (APP.busy) return;
  APP.k = 0;
  renderRows();
  window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' });
}
/* その行のアニメーションをもう一度（再生ボタン・行のタップ） */
async function replayRow(i: number): Promise<void> {
  if (APP.busy || i < 0 || i >= APP.k) return;
  const row = $('steps').querySelectorAll<HTMLElement>('.row')[i];
  if (!row) return;
  const box = row.querySelector<HTMLElement>('.eqbox')!;
  const run = APP.run;
  const alive = (): boolean => run === APP.run;
  APP.busy = true;
  updateUI();
  try {
    if (i === 0) await showFirst(box);
    else await playRange(box, draw, APP.sol.S, APP.lines[i - 1].si, APP.lines[i].si, hintOf, alive);
  } finally {
    if (alive()) {
      APP.busy = false;
      updateUI();
    }
  }
}
const replayCurrent = (): void => {
  const r = curRow();
  if (r) r.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' });
  void replayRow(APP.k - 1);
};
function keepState(): void {
  if (APP.k === 0) {
    computeLines();
    return;
  }
  const cur = APP.lines[APP.k - 1].si;
  computeLines();
  let k = 1;
  APP.lines.forEach((l, i) => {
    if (l.si <= cur) k = i + 1;
  });
  APP.k = k;
}
function setFine(f: boolean): void {
  if (APP.busy || APP.fine === f) return;
  APP.fine = f;
  keepState();
  renderRows();
  store.set('hs-fine', f ? '1' : '0');
  track('mode', { fine: f });
}
async function toggleMore(gi: number): Promise<void> {
  if (APP.busy) return;
  if (APP.expanded.has(gi)) {
    APP.expanded.delete(gi);
    keepState();
    renderRows();
    return;
  }
  APP.expanded.add(gi);
  computeLines();
  const first = APP.lines.findIndex((l) => l.g === gi),
    last = APP.lines.map((l) => l.g).lastIndexOf(gi);
  APP.k = first;
  renderRows();
  const run = APP.run;
  while (APP.k <= last) {
    if (!(await advance())) break;
    if (APP.k <= last) await sleep(RM ? 0 : 600);
    if (run !== APP.run) break;
  }
}
function why(i: number): void {
  const ln = APP.lines[i];
  const list = APP.fine || ln.sub || ln.si === 0 ? [ln.si] : realIn(ln.g);
  openWhy(APP.sol, APP.eq0, list, handlers.whyDismissed);
  handlers.whyOpened();
  track('why', { kind: list.map((si) => APP.sol.S[si].w?.kind ?? 'none').join('+') });
}

/** その問題を開く（1行目を出す前の状態から） */
export function openSolve(lv: 0 | Level, eq: Equation, sol: Solution): void {
  APP.run++;
  APP.lv = lv;
  APP.eq0 = clone(eq);
  APP.sol = sol;
  APP.expanded = new Set();
  APP.plain = false;
  APP.busy = false;
  APP.doneSent = false;
  APP.doneShown = false;
  APP.fine = store.get('hs-fine') !== '0';
  computeLines();
  APP.k = 0;
  const tag = $('sv-lv'),
    c = LV[lv];
  tag.textContent = c.name;
  tag.style.background = `var(${c.c}-soft)`;
  tag.style.color = `var(${c.c})`;
  $('sv-new').style.visibility = lv ? 'visible' : 'hidden';
  showScreen('solve');
  const pb = $('sv-prob');
  pb.classList.add('plain');
  setEq(pb, eq);
  renderRows();
}

/** 解く画面をはなれる（動いているアニメーションに、もう画面をさわらせない） */
export function leaveSolve(): void {
  APP.run++;
  APP.busy = false;
  closeWhy();
}

export function initSolve(h: SolveHandlers): void {
  handlers = h;
  $('sv-back').onclick = () => handlers.back(APP.lv);
  $('sv-new').onclick = () => {
    if (!APP.busy && APP.lv) handlers.next(APP.lv);
  };
  $('c-first').onclick = toFirst;
  $('c-prev').onclick = stepBack;
  $('c-next').onclick = () => void advance();
  $('c-play').onclick = replayCurrent;
  $('md-n').onclick = () => setFine(false);
  $('md-f').onclick = () => setFine(true);
  $('steps').addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const b = t.closest<HTMLElement>('button[data-act]');
    if (!b) {
      const row = t.closest<HTMLElement>('.row');
      if (row) void replayRow(Number(row.dataset.i));
      return;
    }
    const i = Number(b.closest<HTMLElement>('.row')!.dataset.i),
      ln = APP.lines[i];
    if (b.dataset.act === 'why') why(i);
    else void toggleMore(ln.g);
  });
}

/** 解く画面でのキー操作（→ すすむ ／ ← もどる ／ 行で Enter・スペース：もう一度） */
export function solveKey(e: KeyboardEvent): void {
  const t = e.target as HTMLElement | null;
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    void advance();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    stepBack();
  } else if ((e.key === 'Enter' || e.key === ' ') && t && t.classList && t.classList.contains('row')) {
    e.preventDefault();
    void replayRow(Number(t.dataset.i));
  }
}
