/* ステップのページを起動する（シェルの入口）。ステップは startStep(定義) を呼ぶだけでよい。
 *
 * 画面を組み立て、URL と画面をつなぎ、解く画面・入力の画面・なぜ？シートに、ステップ定義の中身を渡す。 */
import '../styles/fonts.ts';
import { $, showScreen, store, toast } from '../core/dom.ts';
import { paintIcons } from '../core/icons.ts';
import { initMetrics, track } from '../core/metrics.ts';
import { createNav } from '../core/nav.ts';
import { loadMix, mixEnd, mixHref, saveMix, type Mix, type MixItem } from '../core/mix.ts';
import { shareLink } from '../core/share.ts';
import { addMiss, dropMiss, loadMiss, loadRec, saveMiss, setLast, today, type Miss } from '../core/rec.ts';
import { isForm, type ShellSolution, type ShellState, type StepDef } from '../core/step.ts';
import { markUsed, usedOf } from '../core/used.ts';
import { decodeVals, encodeVals } from '../kit/codec.ts';
import { formKey, initForm, openForm, setForm, setKind } from './form.ts';
import { initInput, inputKey, openInput, type InputHandlers } from './input.ts';
import { pageHTML, recLine } from './markup.ts';
import { initPoints, openPoints } from './points.ts';
import { initPrint, openPrint } from './print.ts';
import { parseRoute, routeQuery, sameRoute, type How, type Route } from './route.ts';
import { initSolve, leaveSolve, openSolve, solveKey } from './solve.ts';
import { refitAll } from './view.ts';
import { closeWhy, dismissWhy, isWhyOpen } from './why.ts';

const HOME: Route = { name: 'home' };

export function startStep<P, S extends ShellState, Sol extends ShellSolution<S>>(def: StepDef<P, S, Sol>): void {
  const NAME = def.name;
  const maxLv = Math.max(...def.levels.map((l) => l.lv));
  const form = isForm(def.input) ? def.input : null;
  /** ホームでえらんでいる学び方（無ければ、見て学ぶ） */
  let how: How | undefined = def.quiz ? ({ t: 'try', p: 'paper' } as const)[store.get('as-mode') ?? ''] : undefined;

  /** いま出ている画面 */
  let shown: Route | null = null;
  /** まちがえた問題を、続けて解いているところか */
  let redoing = false;
  /** まぜて練習（ホームで範囲をえらぶと、単元のページをまたいで続く）の問題を、これから開くところか */
  let mixNew = false;
  /** いま出ているのが、まぜて練習の問題なら、それを返す。端末の「もどる」で前の問題に帰ってきたときは、ふつうの問題としてあつかう */
  function mixing(): { m: Mix; it: MixItem } | null {
    const m = loadMix(),
      it = m?.list[m.i];
    return m && it && it.id === def.id && shown?.name === 'solve' && it.code === shown.code ? { m, it } : null;
  }
  const mixMore = ({ m }: { m: Mix }): string => (m.i + 1 < m.list.length ? `次の問題へ（${m.i + 2}/${m.list.length}問め）` : '結果を見る');
  /** いま解いている問題の文字（共有するときの文に使う） */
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
        paintHome();
        document.title = NAME;
        break;
      case 'input':
        if (r.k) {
          /* 型を決めて来たとき。型は入力の画面で変えられるので、URL には残さない */
          if (form) setKind(r.k);
          nav.replace({ name: 'input' });
          return;
        }
        if (form) openForm();
        else openInput();
        document.title = `問題を入力｜${NAME}`;
        break;
      case 'points':
        if (!def.points?.length) {
          nav.replace(HOME);
          return;
        }
        openPoints();
        document.title = `まとめ｜${NAME}`;
        break;
      case 'print':
        /* 印刷したときの、ファイルの名前にもなる */
        document.title = `プリント｜${NAME}`;
        openPrint();
        break;
      case 'level':
        /* レベルだけが指定されたリンク：1問つくって、その問題の URL に置きかえる */
        nav.replace(newProblem(r.lv, r.how));
        return;
      case 'solve': {
        try {
          const p = def.open(r.code);
          shownText = def.text(p);
          openSolve(r.lv, p, def.solve(p), r.how);
          setLast(def.id);
          markUsed(def.id, r.code);
          if (mixNew) {
            mixNew = false;
            const m = loadMix(),
              it = m?.list[m.i];
            if (m && it?.id === def.id) {
              it.code = r.code;
              saveMix(m);
              toast(`まぜて練習　${m.i + 1}/${m.list.length}問め`);
            }
          }
          document.title = `${shownText} の解き方｜${NAME}`;
          /* 「問題を入力」を開いたとき、同じ問題の数を変えてためせるように、型と数を入れておく */
          const v = form && !r.lv ? decodeVals(r.code) : null;
          if (v) setForm(v);
          track('start', { lv: r.lv });
        } catch (e) {
          /* こわれたリンク、まだあつかえない問題のリンク */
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

  /** そのレベルの問題を1問つくる（いま出ている問題とは別のものにする。さっき出した問題も、なるべくさける） */
  function newProblem(lv: number, as: How | undefined): Route {
    const now = shown && shown.name === 'solve' ? shown.code : '',
      used = usedOf(def.id);
    let code = '';
    for (let i = 0; i < 6; i++) {
      code = def.newCode(lv, used);
      if (code !== now && (i > 2 || !used.includes(code))) break;
    }
    return { name: 'solve', code, lv, ...(as && def.quiz ? { how: as } : {}) };
  }
  /** まちがえた問題（古い順）。いま出ている問題は除く */
  const missList = (): Miss[] => {
    const now = shown?.name === 'solve' ? shown.code : '';
    return (loadMiss()[def.id] ?? []).filter((m) => m[0] !== now && m[1] <= maxLv);
  };
  /** 次の、まちがえた問題へ。無ければ null */
  function nextMiss(): Route | null {
    const m = missList()[0];
    /* 見るだけでは、できるようになったか分からないので、「見て学ぶ」の人は「やってみる」で開く */
    return m ? { name: 'solve', code: m[0], lv: m[1], how: how ?? 'try' } : null;
  }
  function redo(): void {
    const to = nextMiss();
    if (!to) return;
    redoing = true;
    nav.push(to);
  }
  /** ホームの、学び方の切りかえと、レベルごとの記録 */
  function paintHome(): void {
    const rec = loadRec().t[def.id] ?? {};
    document.querySelectorAll<HTMLElement>('[data-rec]').forEach((el) => {
      el.innerHTML = recLine(rec[el.dataset.rec!]);
    });
    if (!def.quiz) return;
    redoing = false;
    const n = (loadMiss()[def.id] ?? []).length;
    $('go-miss').hidden = !n;
    $('miss-n').textContent = n ? `${n}問` : '';
    for (const m of ['see', 'try', 'paper']) $('mode-' + m).setAttribute('aria-pressed', String((how ?? 'see') === m));
  }

  const nav = createNav<Route>({ parse: (s) => parseRoute(s, maxLv), query: routeQuery, render });

  async function share(): Promise<void> {
    if (!shown || shown.name !== 'solve') return;
    const url = nav.href(shown);
    const res = await shareLink({ title: NAME, text: `${shownText} の解き方`, url });
    if (res === 'copied') toast('リンクをコピーしました');
    else if (res === 'failed') toast('コピーできませんでした。上のアドレスをコピーしてください');
    if (res === 'copied' || res === 'shared') track('share', { how: res });
  }

  /* 画面を組み立てる（ページの HTML には、空の .app だけがある） */
  document.querySelector<HTMLElement>('.app')!.innerHTML = pageHTML(def);
  paintIcons();
  initMetrics(def.id);

  document.querySelectorAll<HTMLElement>('[data-lv]').forEach((b) =>
    b.addEventListener('click', () => {
      nav.push(newProblem(Number(b.dataset.lv), how));
    }),
  );
  $('go-input').onclick = () => nav.push({ name: 'input' });
  if (def.quiz) $('go-miss').onclick = redo;
  if (def.quiz)
    for (const m of ['see', 'try', 'paper'] as const)
      $('mode-' + m).onclick = () => {
        how = m === 'see' ? undefined : m;
        store.set('as-mode', m[0]);
        paintHome();
      };

  const inputTo: InputHandlers = {
    back: () => nav.back(['home'], HOME),
    solve: (code) => nav.push({ name: 'solve', code, lv: 0 }),
  };
  if (isForm(def.input)) initForm(def.input, inputTo);
  else initInput(def.input, inputTo);
  if (def.points?.length) {
    $('go-points').onclick = () => nav.push({ name: 'points' });
    initPoints(def.points, {
      back: () => nav.back(['home'], HOME),
      example: (v) => nav.push({ name: 'solve', code: def.exampleCode?.(v) ?? encodeVals(v), lv: 0 }),
    });
  }
  $('go-print').onclick = () => nav.push({ name: 'print' });
  initPrint(def, { back: () => nav.back(['home'], HOME) });
  initSolve(def, {
    back: () => nav.back(['home', 'input', 'points', 'solve'], HOME),
    mode: (as) => {
      if (!shown || shown.name !== 'solve') return;
      nav.replace({ name: 'solve', code: shown.code, lv: shown.lv, ...(as ? { how: as } : {}) });
    },
    graded: (r) => {
      if (shown?.name !== 'solve' || !shown.lv) return null;
      const m = loadMiss();
      if (r === 'miss') saveMiss(addMiss(m, def.id, shown.code, shown.lv, today()));
      else if (m[def.id]) saveMiss(dropMiss(m, def.id, shown.code));
      const x = mixing();
      if (x) {
        x.it.r = r === 'miss' ? 'x' : 'o';
        saveMix(x.m);
        return mixMore(x);
      }
      const left = redoing ? missList().length : 0;
      return left ? `次のまちがえた問題（あと${left}問）` : null;
    },
    more: () => {
      const x = mixing();
      return x && mixMore(x);
    },
    next: (lv) => {
      const x = mixing();
      if (x) {
        x.it.r ??= '-';
        x.m.i++;
        saveMix(x.m);
        const to = x.m.list[x.m.i];
        location.href = `../${to ? mixHref(to) : mixEnd(x.m)}`;
        return;
      }
      const again = redoing ? nextMiss() : null;
      if (again) {
        nav.replace(again);
        return;
      }
      redoing = false;
      if (lv) nav.replace(newProblem(lv, shown?.name === 'solve' ? shown.how : undefined));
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
    if (!$('input').hidden) {
      if (form) formKey(e);
      else inputKey(e);
    }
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
  if (def.quiz && location.hash === '#mix') {
    mixNew = true;
    history.replaceState(history.state, '', location.pathname + location.search);
  }
  nav.start();
  /* 「すべての単元」のページの「まちがえた問題」から来たとき */
  if (def.quiz && location.hash === '#miss') {
    history.replaceState(history.state, '', location.pathname + location.search);
    redo();
  }
}
