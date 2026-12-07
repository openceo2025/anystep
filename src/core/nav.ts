/* ブラウザの「もどる・すすむ」と、アプリの画面を合わせる。
 *
 * URL が正。画面を変えるときは、まず URL を変え、その URL から画面を作る。
 * だから、再読みこみしても、リンクを人に送っても、同じ画面が開く。
 *
 * 履歴の1件ごとに、次のことを覚えておく（history.state）。
 *   d     : このアプリの中で何歩目か（0 = 外から来た最初のページ）
 *   p     : 1つ前の画面の名前
 *   sheet : 上に重ねた表示（シート）のための1件か
 * d と p があるので、アプリの中の「もどる」ボタンで、アプリの外へ出てしまうことがない。
 * sheet があるので、端末の「もどる」でシートだけがとじる（問題の進み具合は消えない）。 */

interface NavState {
  d: number;
  p: string | null;
  sheet?: boolean;
}

export interface Nav<R extends { name: string }> {
  /** 最初の画面を出して、「もどる・すすむ」を聞きはじめる */
  start(): void;
  /** いまの URL が表す画面 */
  current(): R;
  /** 先へ進む（履歴に1件ふやす） */
  push(r: R): void;
  /** いまの1件を置きかえる（履歴はふやさない） */
  replace(r: R): void;
  /** names のどれかが1つ前の画面なら、そこへもどる。ちがえば fallback に置きかえる。 */
  back(names: string[], fallback: R): void;
  /** 1つ前の画面の名前（アプリの外から来たなら null） */
  prev(): string | null;
  /** その画面の、人に送れる URL */
  href(r: R): string;
  /** シートを開いた */
  sheetOpened(): void;
  /** シートを、人が画面の中のボタンなどでとじた */
  sheetDismissed(): void;
}

export function createNav<R extends { name: string }>(opt: {
  parse(search: string): R;
  query(r: R): string;
  /** その画面を出す。fresh が false（もどる・すすむ）のとき、いま出ている画面と同じなら作り直さなくてよい。 */
  render(r: R, fresh: boolean): void;
}): Nav<R> {
  const state = (): NavState => {
    const s = history.state as Partial<NavState> | null;
    return s && typeof s.d === 'number' ? { d: s.d, p: typeof s.p === 'string' ? s.p : null, sheet: !!s.sheet } : { d: 0, p: null };
  };
  const url = (r: R): string => location.pathname + opt.query(r);
  const current = (): R => opt.parse(location.search);
  let sheetOpen = false;
  /* 「もどる」を出してから実際にもどるまでの間。2度押しで、アプリの外まで出てしまわないようにする。 */
  let leaving = false;
  const goBack = (): void => {
    if (leaving) return;
    leaving = true;
    window.setTimeout(() => {
      leaving = false;
    }, 800);
    history.back();
  };

  const nav: Nav<R> = {
    start() {
      try {
        history.scrollRestoration = 'manual';
      } catch {
        /* 対応していないブラウザでは、そのまま */
      }
      const first = state();
      history.replaceState(first, '', location.href);
      window.addEventListener('popstate', () => {
        leaving = false;
        sheetOpen = false;
        /* シート用の1件へ「すすむ」で来た：シートは出さず、もとの1件へもどす */
        if (state().sheet) {
          history.back();
          return;
        }
        opt.render(current(), false);
      });
      opt.render(current(), true);
      /* シートを開いたまま再読みこみされた：シート用の1件は、もういらない */
      if (first.sheet) history.back();
    },
    current,
    push(r) {
      const st = state();
      history.pushState({ d: st.d + 1, p: current().name } satisfies NavState, '', url(r));
      opt.render(r, true);
    },
    replace(r) {
      const st = state();
      history.replaceState({ d: st.d, p: st.p } satisfies NavState, '', url(r));
      opt.render(r, true);
    },
    back(names, fallback) {
      const st = state();
      if (leaving) return;
      if (st.d > 0 && st.p !== null && names.includes(st.p)) goBack();
      else nav.replace(fallback);
    },
    prev() {
      const st = state();
      return st.d > 0 ? st.p : null;
    },
    href(r) {
      return new URL(url(r), location.href).href;
    },
    sheetOpened() {
      const st = state();
      sheetOpen = true;
      if (st.sheet) return;
      history.pushState({ d: st.d + 1, p: current().name, sheet: true } satisfies NavState, '', location.href);
    },
    sheetDismissed() {
      if (!sheetOpen) return;
      sheetOpen = false;
      if (state().sheet) goBack();
    },
  };
  return nav;
}
