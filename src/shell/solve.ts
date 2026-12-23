/* 解く画面：途中式を1行ずつ出して、動きで見せる。どのステップでも同じわくで、式の中身はステップ定義からもらう。
 *
 * 学び方は3つ。
 *   見て学ぶ   「1つすすむ」で1手ずつ進む。
 *   やってみる  次の1手を、選択肢から自分でえらぶ。正しくえらぶと、見て学ぶと同じ動きで次の行へ進む。
 *             まちがえたら、正解は見せずに一言を出して、もう一度えらんでもらう（PHASE1.md 6.2）。
 *   紙で解く   問題だけを出す。ノートに自分で解いてから、途中式と答えを見て、合っていたかを自分でえらぶ。
 *             テストと同じように、何も見ずに解けるかをためすため。つまったら、1手ずつ見られる。 */
import { TM, calm, hurry, playRange, wait } from '../core/anim.ts';
import { $, RM, showScreen, sleep, store } from '../core/dom.ts';
import { IC, paintIcons } from '../core/icons.ts';
import { track } from '../core/metrics.ts';
import { wrapText } from '../core/phrase.ts';
import { record } from '../core/rec.ts';
import type { QuizView, ShellSolution, ShellState, StepDef } from '../core/step.ts';
import { esc } from '../math/m.ts';
import type { How } from './route.ts';
import { createStage, type Stage } from './stage.ts';
import { fitBox, onRefit } from './view.ts';
import { closeWhy, openWhy } from './why.ts';

export interface SolveHandlers {
  /** 左上の「もどる」 */
  back(lv: number): void;
  /** 「次の問題」「別の問題」（レベル出題）／「別の問題を入力」（入力した問題） */
  next(lv: number): void;
  /** 続けて解く問題が決まっているとき（まぜて練習）に、「もう1問」のかわりに出す文字 */
  more(): string | null;
  /** 「この問題を共有」 */
  share(): void;
  /** 同じ問題を、ほかの学び方で開く（省くと、見て学ぶ） */
  mode(how?: How): void;
  /** やってみる・紙で解くの結果が出た。clear：何も見ずにできた、miss：まちがえた。
   *  つづけて解く問題が決まっているときは、「もう1問」のかわりに出す文字を返す */
  graded(r: 'clear' | 'miss'): string | null;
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

/* シェルは、問題 P と状態 S の中を見ない。ここでは型を unknown にして持ち、ステップ定義に渡すだけにする。 */
type AnyDef = StepDef<unknown, ShellState, ShellSolution>;
let def: AnyDef;
/** レベルの番号 → タグの名前と色（0 は入力した問題） */
let LV: Record<number, { name: string; c: string }> = {};

const APP = {
  lv: 0,
  /* p と sol は openSolve が必ず先に入れる */
  p: null as unknown,
  sol: null as unknown as ShellSolution,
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
  /** やってみる か */
  tryIt: false,
  /** 紙で解く か。peek：とちゅうを見たか、self：答え合わせで、自分でえらんだ結果 */
  paper: false,
  peek: false,
  self: null as 'ok' | 'ng' | null,
  /** やってみる：問いの数、1回目で正しくえらべた数、まちがえたときの一言（同じものは1回だけ） */
  asked: 0,
  first: 0,
  misses: [] as string[],
  /** 「もう1問」のかわりに出す文字（まちがえた問題を続けて解いているとき） */
  nextText: null as string | null,
};
let handlers: SolveHandlers;
/** 図の舞台（図のある問題だけ使う） */
let stage: Stage;
/** いま図を出しているか */
let hasFig = false;
/** S の番号ごとの図。無ければ null */
const figOf = (si: number): ReturnType<NonNullable<AnyDef['figure']>> => def.figure?.(APP.sol, si) ?? null;
/** 動かさずに、その行の図にする */
function setFig(si: number | null): void {
  if (!hasFig) return;
  stage.show(si === null ? null : (figOf(si)?.scene ?? null));
}
/** 前の図から、その行の図へ動かす */
function moveFig(si: number): Promise<void> | undefined {
  if (!hasFig) return undefined;
  const f = figOf(si);
  return f ? stage.to(f.scene, { ms: f.ms, tween: f.tween }) : undefined;
}

const draw = (box: HTMLElement, s: ShellState): void => def.draw(box, s);
const hintOf = (s: ShellState): ShellState['hint'] => s.hint;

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
  return { label: ln.si === 0 ? def.first.label || s.label : isFine && !single ? s.label : g.label, desc: isFine || single ? s.desc : g.desc };
}
function rowHTML(ln: Line, i: number, cur: boolean): string {
  const inf = lineInfo(ln);
  let acts = '';
  if (cur) {
    if (whyList(ln).length) acts += '<button data-act="why"><i data-ic="q"></i>なぜ？</button>';
    /* やってみるでは、行の数が変わると問いの順とずれるので、「もっと細かく」は出さない */
    if (!APP.fine && !APP.tryIt && ln.g > 0 && fineCount(ln.g) > 1)
      acts += `<button data-act="more"><i data-ic="doc"></i>${APP.expanded.has(ln.g) ? 'まとめて見る' : 'もっと細かく'}</button>`;
    if (acts) acts = `<div class="acts">${acts}</div>`;
  }
  const legend = ln.si === 0 ? def.first.legend(APP.p) : '';
  return `<li class="row${ln.sub ? ' sub' : ''}${cur ? ' cur' : ''}" data-i="${i}" tabindex="0" title="タップでアニメーションをもう一度"><div class="rh"><div class="num">${i + 1}</div><span class="chip">${inf.label}</span></div><div class="eqbox"></div>${cur && inf.desc ? `<div class="desc">${inf.desc}</div>` : ''}${legend}${acts}</li>`;
}
function renderRows(animFrom?: number): void {
  const list = $('steps'),
    n = APP.k;
  list.classList.toggle('plainmode', APP.plain);
  if (n === 0) {
    /* やってみるでは、1行目がすぐに自動で出る */
    list.innerHTML = APP.tryIt
      ? ''
      : APP.paper
        ? '<li class="hint">ノートに、途中式も書いて解いてみよう。<br>できたら「答え合わせ」をおしてね</li>'
        : `<li class="hint">「1つすすむ」をおすと、${hasFig ? '図と式' : '式'}が1つずつ動いていくよ</li>`;
    setFig(0);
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
    def.draw(box, APP.sol.S[animFrom != null && i === n - 1 ? animFrom : APP.lines[i].si]);
  });
  setFig(animFrom ?? APP.lines[n - 1].si);
  updateUI();
}
const startGoal = (): string => (typeof def.goal.start === 'function' ? def.goal.start(APP.p) : def.goal.start);
/** 目的の文を出す。キットの単元では、文節の途中で行が変わらないようにする（方程式STEP の見た目は、もとのまま） */
function sayGoal(t: string): void {
  const el = $('sv-goal-t');
  if (document.body.classList.contains('kit')) el.innerHTML = wrapText(esc(t));
  else el.textContent = t;
}
/** 目的の欄の高さを、この問題でいちばん長い目的に合わせておく（図のある単元だけ）。
 *  1行の目的と2行の目的で高さが変わると、手が進むたびに下の図が上下に動いて、図のどこが変わったのかが分かりにくい */
function holdGoal(): void {
  const goal = $('sv-goal'),
    el = $('sv-goal-t'),
    now = el.innerHTML;
  goal.style.minHeight = '';
  if (!hasFig) return;
  let h = 0;
  for (const t of new Set([startGoal(), ...APP.sol.G.map((g) => g.goal), def.goal.done(APP.sol)])) {
    if (!t) continue;
    sayGoal(t);
    h = Math.max(h, goal.offsetHeight);
  }
  el.innerHTML = now;
  goal.style.minHeight = `${h}px`;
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
  const doneGoal = done ? def.goal.done(APP.sol) : null;
  if (doneGoal != null) {
    goal.classList.add('done');
    sayGoal(doneGoal);
  } else {
    goal.classList.remove('done');
    /* やってみるでは、これからえらぶ手の目的を出す（何をすればよいかの手がかりになる） */
    const at = APP.tryIt && !end && APP.k > 0 && !APP.busy ? APP.lines[APP.k] : ln;
    sayGoal((at && APP.sol.G[at.g].goal) || startGoal());
  }
  $<HTMLButtonElement>('c-first').disabled = APP.k < 1 || APP.busy;
  $<HTMLButtonElement>('c-prev').disabled = APP.k < 1 || APP.busy;
  $<HTMLButtonElement>('c-play').disabled = APP.k < 1 || APP.busy;
  /* 動いているあいだは「とばす」になる（おすと、すぐ最後の形になる） */
  const nx = $<HTMLButtonElement>('c-next'),
    skip = APP.busy && !RM;
  nx.disabled = skip ? false : end || APP.busy;
  nx.toggleAttribute('data-skip', skip);
  nx.querySelector('.lb')!.textContent = skip ? 'とばす' : '1つすすむ';
  nx.classList.toggle('nudge', APP.k === 0 && !APP.busy);
  $<HTMLButtonElement>('t-play').disabled = APP.k < 1 || APP.busy;
  $<HTMLButtonElement>('t-hint').disabled = !quizNow;
  $<HTMLButtonElement>('p-first').disabled = APP.k < 1 || APP.busy;
  /* 紙で解く：答えを出したあとは、答えのカードのボタンだけにする */
  $('ctrl-paper').hidden = !APP.paper || done;
  $('md-n').setAttribute('aria-pressed', String(!APP.fine));
  $('md-f').setAttribute('aria-pressed', String(APP.fine));
  renderDone(done);
}
/** 答えの中に、折り返せない長い式があると、せまい画面でカードからはみ出す。そのときだけ、入る大きさまで小さくする */
function fitAnswer(): void {
  const b = document.querySelector<HTMLElement>('#done .done-top b'),
    ans = b?.querySelector<HTMLElement>('.ans');
  if (!b || !ans) return;
  ans.style.fontSize = '';
  const room = b.closest('.done-card')!.getBoundingClientRect().right - 16;
  for (let k = 1; k > 0.72; k -= 0.04) {
    if ([...ans.querySelectorAll('.nw,.im')].every((x) => x.getBoundingClientRect().right <= room + 0.5)) return;
    ans.style.fontSize = `${(1.06 * (k - 0.04)).toFixed(3)}em`;
  }
}
function renderDone(end: boolean): void {
  const el = $('done');
  /* 中身が同じなら作り直さない（アニメーションの終わりに、押そうとしていたボタンが入れかわらないように） */
  const key = end ? `${APP.run}|${APP.plain}|${APP.self}` : '';
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  if (!end) {
    el.innerHTML = '';
    return;
  }
  const { top, check } = def.done(APP.p, APP.sol);
  const card = (body: string): string => `<div class="done-card"><div class="done-top"><span class="ck">${IC.check}</span><b>${top}</b></div>${body}</div>`;
  const share = `<button class="btn shr" id="d-share">${IC.share}この問題を共有</button>`;
  if (APP.paper) renderPaper(el, card, check, share);
  else if (APP.tryIt) {
    const all = APP.asked,
      ok = APP.first;
    const head = !all ? '' : ok === all ? 'ぜんぶ1回目で正解！' : `1回目で正解：${ok} / ${all}`;
    const miss = APP.misses.length ? `<div class="check miss"><b>気をつけるところ</b><ul>${APP.misses.slice(0, 4).map((m) => `<li>${m}</li>`).join('')}</ul></div>` : '';
    el.innerHTML = card(
      `${head ? `<div class="score${ok === all ? ' full' : ''}">${head}</div>` : ''}${check}${miss}<div class="btns"><button class="btn pri" id="d-next">${nextText()}</button><button class="btn" id="d-replay">もう一度やる</button><button class="btn" id="d-mode">見るで確かめる</button>${share}</div>`,
    );
    $('d-replay').onclick = restartTry;
  } else {
    const tryBtn = def.quiz ? `<button class="btn try" id="d-mode">${IC.hand}この問題を自分でやってみる</button>` : '';
    el.innerHTML = card(
      `${check}<div class="btns"><button class="btn" id="d-replay">最初にもどる</button><button class="btn" id="d-plain">${APP.plain ? '色つきにもどす' : '途中式だけ見る'}</button><button class="btn pri" id="d-next">${APP.lv ? '次の問題' : '別の問題を入力'}</button>${tryBtn}${share}</div>`,
    );
    $('d-replay').onclick = toFirst;
    $('d-plain').onclick = () => {
      APP.plain = !APP.plain;
      renderRows();
    };
  }
  fitAnswer();
  const on = (id: string, f: () => void): void => {
    const b = document.getElementById(id);
    if (b) b.onclick = f;
  };
  /* やってみるの「見るで確かめる」、見て学ぶの「自分でやってみる」、紙で解くの「やってみるで練習」 */
  on('d-mode', () => handlers.mode(APP.tryIt ? undefined : 'try'));
  on('d-see', () => handlers.mode());
  on('d-next', () => handlers.next(APP.lv));
  on('d-share', () => handlers.share());
  el.querySelectorAll<HTMLElement>('.eqbox').forEach(fitBox);
}

const nextText = (): string => (!APP.lv ? '別の問題を入力' : (APP.nextText ?? handlers.more() ?? 'もう1問'));

/* ---- 紙で解く：答え合わせ ---- */

function renderPaper(el: HTMLElement, card: (body: string) => string, check: string, share: string): void {
  const next = (pri: boolean): string => `<button class="btn${pri ? ' pri' : ''}" id="d-next">${nextText()}</button>`;
  const see = (pri: boolean): string => `<button class="btn${pri ? ' pri' : ''}" id="d-see">1手ずつ動きで見る</button>`;
  if (!APP.self) {
    el.innerHTML = card(`${check}<div class="selfq"><b>自分の答えは、どうだった？</b><div><button id="d-ok" class="ok">${IC.check}合っていた</button><button id="d-ng" class="ng">${IC.cross}ちがった</button></div></div>`);
    $('d-ok').onclick = () => gradeSelf('ok');
    $('d-ng').onclick = () => gradeSelf('ng');
    return;
  }
  const good = APP.self === 'ok';
  const msg = !good ? 'どこでちがったかな？ 途中式を、上から1行ずつくらべてみよう' : APP.peek ? '合っていたね。次は、とちゅうを見ずに解けるかな？' : 'よくできました！';
  el.innerHTML = card(
    `<div class="score${good && !APP.peek ? ' full' : ''}">${msg}</div>${check}<div class="btns">${good ? next(true) : see(true)}${good ? see(false) : '<button class="btn" id="d-mode">やってみるで練習</button>'}${good ? '<button class="btn" id="d-replay">もう一度解く</button>' : next(false)}${share}</div>`,
  );
  const r = document.getElementById('d-replay');
  if (r) r.onclick = () => openSolve(APP.lv, APP.p, APP.sol, 'paper');
}
/** 合っていたかどうかを、自分でえらぶ。とちゅうを見ずに合っていたら、クリア */
function gradeSelf(self: 'ok' | 'ng'): void {
  APP.self = self;
  record(def.id, APP.lv, 'try');
  if (self === 'ok' && !APP.peek) record(def.id, APP.lv, 'clear');
  if (self === 'ng' || !APP.peek) APP.nextText = handlers.graded(self === 'ng' ? 'miss' : 'clear');
  track('paper_done', { lv: APP.lv, ok: self === 'ok', peek: APP.peek });
  updateUI();
}
/** つまったときに、次の1手だけを見る */
function peek(): void {
  if (APP.busy) {
    skipMove();
    return;
  }
  if (APP.k >= APP.lines.length) return;
  APP.peek = true;
  /* 1行目は問題の式なので、とばして、はじめの1手から見せる */
  if (APP.k === 0 && APP.lines.length > 1) {
    APP.k = 1;
    renderRows();
  }
  void advance();
}
/** 途中式と答えを、ぜんぶ出す */
async function showAnswer(): Promise<void> {
  const run = APP.run;
  if (APP.busy) skipMove();
  while (APP.busy) {
    await sleep(20);
    if (run !== APP.run) return;
  }
  APP.k = APP.lines.length;
  APP.doneShown = true;
  renderRows();
  $('done').scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' });
}

/* ---- やってみる：次の1手をえらぶ ---- */

/** いま出している問い（無ければ null） */
let quizNow: { v: QuizView; pick(i: number): void } | null = null;
function hideQuiz(): void {
  quizNow = null;
  const el = $('quiz');
  el.hidden = true;
  el.innerHTML = '';
}
/** 問いを1つ出し、正しくえらばれるまで待つ */
function askQuiz(v: QuizView, alive: () => boolean): Promise<void> {
  const el = $('quiz');
  el.innerHTML = `<div class="qz"><div class="qq"><span class="qn">${IC.hand}</span><span>${v.q}</span></div><div class="qh" hidden></div><div class="qcs">${v.choices
    .map((c, i) => `<div class="qc"><button data-c="${i}"${c.line ? ' class="ln"' : ''}><span class="mk">${i + 1}</span>${c.html}</button><div class="qw" hidden></div></div>`)
    .join('')}</div></div>`;
  el.hidden = false;
  el.querySelectorAll<HTMLElement>('.eqbox').forEach(fitBox);
  let clean = true;
  APP.asked++;
  /* 何番目の問いか（テストや画面写真の道具が、次の問いに変わったことを見分けられるように） */
  el.dataset.n = String(APP.asked);
  return new Promise((resolve) => {
    const pick = (i: number): void => {
      const c = v.choices[i],
        b = el.querySelector<HTMLButtonElement>(`button[data-c="${i}"]`);
      if (!c || !b || b.disabled || !quizNow) return;
      const mk = b.querySelector<HTMLElement>('.mk')!;
      if (!c.ok) {
        if (clean) clean = false;
        if (!APP.misses.includes(c.why)) APP.misses.push(c.why);
        b.disabled = true;
        b.classList.add('ng');
        mk.innerHTML = IC.cross;
        const w = b.parentElement!.querySelector<HTMLElement>('.qw')!;
        w.innerHTML = c.why;
        w.hidden = false;
        w.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' });
        return;
      }
      if (clean) APP.first++;
      quizNow = null;
      b.classList.add('ok');
      mk.innerHTML = IC.check;
      /* 正しくえらべたときの一言。読めるだけの間をおいてから、次へ進む（動きを減らす設定の人にも） */
      let ms = RM ? 0 : 650;
      if (v.good) {
        const w = b.parentElement!.querySelector<HTMLElement>('.qw')!;
        w.innerHTML = v.good;
        w.classList.add('gd');
        w.hidden = false;
        ms = Math.min(2600, 700 + (w.textContent ?? '').length * 50);
      }
      el.querySelectorAll('button').forEach((x) => {
        x.disabled = true;
      });
      updateUI();
      void sleep(ms).then(() => {
        if (!alive()) return;
        hideQuiz();
        resolve();
      });
    };
    quizNow = { v, pick };
    el.querySelectorAll<HTMLElement>('button[data-c]').forEach((b) => {
      b.onclick = () => pick(Number(b.dataset.c));
    });
    updateUI();
    el.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' });
  });
}
function showHint(): void {
  if (!quizNow) return;
  const h = $('quiz').querySelector<HTMLElement>('.qh')!;
  h.innerHTML = `<b>ヒント</b>　${quizNow.v.hint}`;
  h.hidden = false;
  h.scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' });
}
/** やってみるを、はじめの行から順に進める（問い → 動き → 問い …） */
async function runTry(): Promise<void> {
  const run = APP.run;
  const alive = (): boolean => run === APP.run;
  /* 画面が切りかわってすぐ動くと、どこが動いたか分からないので、少し待つ */
  await sleep(RM ? 0 : 450);
  if (!alive()) return;
  track('try_start', { lv: APP.lv });
  if (!(await advance())) return;
  while (alive() && APP.k < APP.lines.length) {
    const qs = def.quiz?.(APP.p, APP.sol, APP.lines[APP.k].g) ?? [];
    for (const q of qs) {
      await askQuiz(q, alive);
      if (!alive()) return;
    }
    if (!qs.length) await sleep(RM ? 0 : 700);
    /* 人が行をタップして「もう一度」を見ているあいだは、終わるまで待つ */
    while (alive() && APP.busy) await sleep(60);
    if (!alive() || !(await advance())) return;
  }
}
function restartTry(): void {
  openSolve(APP.lv, APP.p, APP.sol, 'try');
}

/* はじめの式に、項ごとの色を順につける */
async function colorIn(box: HTMLElement): Promise<void> {
  box.classList.add('mono');
  const tms = [...box.querySelectorAll<HTMLElement>('.side>.tm, .tb .tm, .mx .tm')];
  tms.forEach((t, i) => {
    t.style.transitionDelay = i * TM.color + 'ms';
  });
  await wait(RM ? 0 : 500);
  box.classList.remove('mono');
  /* 項の色がひとつも無い式（図だけの行など）は、待たない */
  await wait(RM || !tms.length ? 0 : tms.length * TM.color + 700);
  tms.forEach((t) => {
    t.style.transitionDelay = '';
  });
}
async function showFirst(box: HTMLElement): Promise<void> {
  box.classList.add('mono');
  def.draw(box, APP.sol.S[0]);
  /* 図は、問題を開いたときからもう出ている。1行目に動きがあれば（書きこみなど）見せる */
  await Promise.all([colorIn(box), figOf(0)?.tween ? moveFig(0) : undefined]);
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
      await playRange(row.querySelector<HTMLElement>('.eqbox')!, draw, APP.sol.S, from, APP.lines[APP.k - 1].si, hintOf, alive, moveFig);
    }
  } finally {
    calm();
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
    if (APP.tryIt) {
      const miss = APP.asked - APP.first;
      track('try_done', { lv: APP.lv, miss: miss === 0 ? '0' : miss === 1 ? '1' : miss <= 3 ? '2-3' : '4+' });
      record(def.id, APP.lv, 'try');
      if (APP.asked && !miss) record(def.id, APP.lv, 'clear');
      if (APP.asked) {
        APP.nextText = handlers.graded(miss ? 'miss' : 'clear');
        const b = document.getElementById('d-next');
        if (b) b.textContent = nextText();
      }
    } else if (!APP.paper) {
      track('done', { lv: APP.lv, lines: APP.lines.length, fine: APP.fine });
      record(def.id, APP.lv, 'see');
    }
    $('done').scrollIntoView({ block: 'nearest', behavior: RM ? 'auto' : 'smooth' });
  }
  return true;
}
/** 動いている途中なら、すぐ最後の形にする */
function skipMove(): void {
  hurry($('steps'));
  stage.finish();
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
    if (i === 0) {
      setFig(0);
      await showFirst(box);
    } else {
      setFig(APP.lines[i - 1].si);
      await playRange(box, draw, APP.sol.S, APP.lines[i - 1].si, APP.lines[i].si, hintOf, alive, moveFig);
    }
    /* 前のほうの行を見なおしたあとは、図をいまの行にもどす */
    if (alive() && i !== APP.k - 1) {
      await sleep(RM ? 0 : 900);
      if (alive()) setFig(APP.lines[APP.k - 1].si);
    }
  } finally {
    calm();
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
/** その行の「なぜ？」に出す手（S の番号）。無ければ空 */
function whyList(ln: Line): number[] {
  const list = APP.fine || ln.sub || ln.si === 0 ? [ln.si] : realIn(ln.g);
  return def.hasWhy ? list.filter((si) => def.hasWhy!(APP.sol, si)) : list;
}
function why(i: number): void {
  const list = whyList(APP.lines[i]);
  if (!list.length) return;
  openWhy(
    list.map((si) => def.why(APP.p, APP.sol, si)),
    handlers.whyDismissed,
  );
  handlers.whyOpened();
  track('why', { kind: list.map((si) => def.whyKind(APP.sol.S[si])).join('+') });
}

/** その問題を開く（1行目を出す前の状態から）。how は学び方（省くと、見て学ぶ） */
export function openSolve(lv: number, p: unknown, sol: ShellSolution, how?: How): void {
  APP.run++;
  APP.tryIt = how === 'try' && !!def.quiz;
  APP.paper = how === 'paper';
  APP.peek = false;
  APP.self = null;
  APP.asked = 0;
  APP.first = 0;
  APP.misses = [];
  APP.nextText = null;
  APP.lv = lv;
  APP.p = p;
  APP.sol = sol;
  APP.expanded = new Set();
  APP.plain = false;
  APP.busy = false;
  APP.doneSent = false;
  APP.doneShown = false;
  /* やってみるは、いつも「ふつう」のまとまりで進む。紙で解くも、ノートに書く途中式と同じくらいのこまかさで見せる */
  APP.fine = !APP.tryIt && !APP.paper && store.get('hs-fine') !== '0';
  computeLines();
  APP.k = 0;
  hasFig = !!figOf(0);
  hideQuiz();
  $('ctrl-see').hidden = APP.tryIt || APP.paper;
  $('ctrl-try').hidden = !APP.tryIt;
  $('sv-seg').hidden = APP.tryIt || APP.paper;
  $('sv-fig').hidden = !hasFig;
  const tag = $('sv-lv'),
    c = LV[lv];
  tag.textContent = APP.tryIt ? `やってみる・${c.name}` : APP.paper ? `紙で解く・${c.name}` : c.name;
  tag.style.background = `var(${c.c}-soft)`;
  tag.style.color = `var(${c.c})`;
  $('sv-new').style.visibility = lv ? 'visible' : 'hidden';
  showScreen('solve');
  const tx = $('sv-text'),
    html = def.promptHTML?.(p) ?? '';
  tx.innerHTML = html;
  tx.hidden = !html;
  const pb = $('sv-prob');
  pb.classList.add('plain');
  def.drawProblem(pb, p);
  holdGoal();
  /* はりついた図のぶんだけ、行が下に止まるようにする（図のうしろにかくれないように） */
  renderRows();
  figRoom();
  if (APP.tryIt) void runTry();
}
/** 上にはりつく図の高さを、CSS に伝える */
function figRoom(): void {
  $('solve').style.setProperty('--figh', hasFig ? `${$('sv-fig').offsetHeight + 8}px` : '0px');
}

/** 解く画面をはなれる（動いているアニメーションに、もう画面をさわらせない） */
export function leaveSolve(): void {
  APP.run++;
  APP.busy = false;
  calm();
  stage.finish();
  hideQuiz();
  closeWhy();
}

export function initSolve<P, S extends ShellState, Sol extends ShellSolution<S>>(d: StepDef<P, S, Sol>, h: SolveHandlers): void {
  def = d as unknown as AnyDef;
  LV = { 0: { name: d.inputTag.name, c: d.inputTag.color } };
  d.levels.forEach((l) => {
    LV[l.lv] = { name: l.name, c: l.color };
  });
  handlers = h;
  /* 高さの足りない画面（小さいスマホ・横向き）では、図を小さくして、式の行が見えるようにする */
  stage = createStage($('sv-fig'), { maxH: () => Math.max(130, window.innerHeight * 0.37) });
  onRefit(() => {
    stage.refit();
    fitAnswer();
    if (APP.sol) holdGoal();
    figRoom();
  });
  $('sv-back').onclick = () => handlers.back(APP.lv);
  $('sv-new').onclick = () => {
    if ((!APP.busy || APP.tryIt) && APP.lv) handlers.next(APP.lv);
  };
  $('c-first').onclick = toFirst;
  $('c-prev').onclick = stepBack;
  $('c-next').onclick = goNext;
  $('c-play').onclick = replayCurrent;
  $('t-again').onclick = restartTry;
  $('t-play').onclick = replayCurrent;
  $('t-hint').onclick = showHint;
  $('t-see').onclick = () => handlers.mode();
  $('p-first').onclick = toFirst;
  $('p-peek').onclick = peek;
  $('p-ans').onclick = () => void showAnswer();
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

/** 「1つすすむ」。動いている途中なら「とばす」 */
function goNext(): void {
  if (APP.busy) skipMove();
  else void advance();
}

/** 解く画面でのキー操作（→ すすむ ／ ← もどる ／ 行で Enter・スペース：もう一度 ／ やってみるは 1〜4 でえらぶ） */
export function solveKey(e: KeyboardEvent): void {
  const t = e.target as HTMLElement | null;
  if (APP.tryIt) {
    if (/^[1-4]$/.test(e.key) && quizNow) {
      e.preventDefault();
      quizNow.pick(Number(e.key) - 1);
    }
    return;
  }
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    if (APP.paper) peek();
    else goNext();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    stepBack();
  } else if ((e.key === 'Enter' || e.key === ' ') && t && t.classList && t.classList.contains('row')) {
    e.preventDefault();
    void replayRow(Number(t.dataset.i));
  }
}
