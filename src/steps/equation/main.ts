/* 方程式STEP：起動と、画面どうしのつなぎ */
import '../../styles/fonts.ts';
import { $, showScreen, toast } from '../../core/dom.ts';
import { paintIcons } from '../../core/icons.ts';
import { initMetrics, track } from '../../core/metrics.ts';
import { createNav } from '../../core/nav.ts';
import { shareLink } from '../../core/share.ts';
import { decodeNodes, encodeEquation } from './codec.ts';
import { generate, type Level } from './generate.ts';
import { parseEquation } from './parse.ts';
import { eqText } from './render.ts';
import { parseRoute, routeQuery, sameRoute, type Route } from './route.ts';
import { solveSteps } from './steps.ts';
import { initInput, inputKey, openInput } from './ui/input.ts';
import { initSolve, leaveSolve, openSolve, solveKey } from './ui/solve.ts';
import { refitAll } from './ui/view.ts';
import { closeWhy, dismissWhy, isWhyOpen } from './ui/why.ts';

const NAME = '方程式STEP';
const HOME: Route = { name: 'home' };

/** いま出ている画面 */
let shown: Route | null = null;
/** いま解いている式（共有するときの文に使う） */
let shownText = '';

function render(r: Route, fresh: boolean): void {
  /* 「もどる」でシートだけをとじたとき：同じ問題なので、進み具合はそのままにする */
  if (!fresh && sameRoute(shown, r)) {
    closeWhy();
    return;
  }
  leaveSolve();
  switch (r.name) {
    case 'home':
      showScreen('home');
      document.title = NAME;
      break;
    case 'input':
      openInput();
      document.title = `問題を入力｜${NAME}`;
      break;
    case 'level':
      /* レベルだけが指定されたリンク：1問つくって、その問題の URL に置きかえる */
      nav.replace(newProblem(r.lv));
      return;
    case 'solve': {
      const nodes = decodeNodes(r.code);
      try {
        if (!nodes) throw new Error('読めないコード');
        const eq = parseEquation(nodes.L, nodes.R);
        shownText = eqText(eq);
        openSolve(r.lv, eq, solveSteps(eq));
        document.title = `${shownText} の解き方｜${NAME}`;
        track('start', { lv: r.lv });
      } catch (e) {
        /* こわれたリンク、まだあつかえない式のリンク */
        console.warn('問題を開けませんでした', e);
        toast('この問題のリンクは開けませんでした');
        track('bad_link');
        nav.replace(HOME);
        return;
      }
      break;
    }
  }
  shown = r;
}

/** そのレベルの問題を1問つくる（いま出ている問題とは別のものにする） */
function newProblem(lv: Level): Route {
  const now = shown && shown.name === 'solve' ? shown.code : '';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code = encodeEquation(generate(lv).eq);
    if (code !== now) break;
  }
  return { name: 'solve', code, lv };
}

const nav = createNav<Route>({ parse: parseRoute, query: routeQuery, render });

async function share(): Promise<void> {
  if (!shown || shown.name !== 'solve') return;
  const url = nav.href(shown);
  const res = await shareLink({ title: NAME, text: `${shownText} の解き方`, url });
  if (res === 'copied') toast('リンクをコピーしました');
  else if (res === 'failed') toast('コピーできませんでした。上のアドレスをコピーしてください');
  if (res === 'copied' || res === 'shared') track('share', { how: res });
}

function boot(): void {
  paintIcons();
  initMetrics('equation');

  document.querySelectorAll<HTMLElement>('[data-lv]').forEach((b) =>
    b.addEventListener('click', () => {
      nav.push(newProblem(Number(b.dataset.lv) as Level));
    }),
  );
  $('go-input').onclick = () => nav.push({ name: 'input' });

  initInput({
    back: () => nav.back(['home'], HOME),
    solve: (code) => nav.push({ name: 'solve', code, lv: 0 }),
  });
  initSolve({
    back: () => nav.back(['home', 'input'], HOME),
    next: (lv) => {
      if (lv) nav.replace(newProblem(lv));
      else if (nav.prev() === 'input') nav.back(['input'], { name: 'input' });
      else nav.push({ name: 'input' });
    },
    share: () => void share(),
    whyOpened: () => nav.sheetOpened(),
    whyDismissed: () => nav.sheetDismissed(),
  });

  document.addEventListener('keydown', (e) => {
    if (isWhyOpen()) {
      if (e.key === 'Escape') dismissWhy();
      return;
    }
    /* Ctrl や Alt との組み合わせは、ブラウザの操作（拡大・もどる など）にまかせる */
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!$('input').hidden) inputKey(e);
    else if (!$('solve').hidden) solveKey(e);
  });

  /* 画面の幅が変わったとき・文字（フォント）の読みこみが終わったときに、式の大きさを合わせ直す */
  let rt: number | undefined;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = window.setTimeout(refitAll, 150);
  });
  if (document.fonts && document.fonts.ready) {
    void document.fonts.ready.then(refitAll);
    /* 文字は、使うときにはじめて読みこまれる（式の文字は、はじめて式を出したとき）。
     * そのたびに合わせ直さないと、代わりの文字で測った大きさのままになり、はみ出すことがある。 */
    document.fonts.addEventListener('loadingdone', () => refitAll());
  }

  track('visit', { from: nav.current().name });
  nav.start();
}

boot();
