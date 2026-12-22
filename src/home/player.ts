/* ホームの実演（demo.ts）を、順番にくり返し動かす。
 *
 *   - 画面の外にあるときと、タブが裏にあるときは止める（電池と、読む人のじゃまをしないため）。
 *   - 「止める」ボタンで、いつでも止められる。
 *   - 「動きを減らす」設定の端末では、自動では動かさない（ボタンで1つずつ見られる）。 */
import { RM } from '../core/dom.ts';
import { rich } from '../math/m.ts';
import { createStage } from '../shell/stage.ts';
import type { Demo } from './demo.ts';

export function startDemo(root: HTMLElement, demos: readonly Demo[], linkOf: (id: string) => string | null): void {
  const stage = createStage(root.querySelector<HTMLElement>('.dm-fig')!);
  const say = root.querySelector<HTMLElement>('.dm-say')!,
    more = root.querySelector<HTMLAnchorElement>('.dm-more')!,
    toggle = root.querySelector<HTMLButtonElement>('.dm-stop')!;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[data-demo]')];
  let i = 0,
    k = 0,
    timer: number | undefined,
    seen = true,
    paused = RM;

  function mark(): void {
    tabs.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    const href = linkOf(demos[i].id);
    more.hidden = !href;
    if (href) more.href = href;
    toggle.classList.toggle('off', paused);
    toggle.setAttribute('aria-label', paused ? '動かす' : '止める');
  }
  const running = (): boolean => !paused && seen && !document.hidden;
  function next(ms: number): void {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (!running()) return;
      k++;
      if (k >= demos[i].steps.length) {
        i = (i + 1) % demos.length;
        k = 0;
      }
      play();
    }, ms);
  }
  function play(): void {
    clearTimeout(timer);
    const s = demos[i].steps[k];
    mark();
    say.innerHTML = rich(s.say);
    const go = k === 0 ? Promise.resolve(stage.show(s.scene)) : stage.to(s.scene, { ms: s.ms, tween: s.tween });
    void go.then(() => {
      if (demos[i].steps[k] === s) next(s.hold ?? 1200);
    });
  }
  /** 動きを減らす設定のとき：えらんだ実演の、最後の形を出す */
  function still(): void {
    k = demos[i].steps.length - 1;
    play();
  }
  tabs.forEach((b, n) =>
    b.addEventListener('click', () => {
      stage.finish();
      i = n;
      k = 0;
      if (paused) still();
      else play();
    }),
  );
  toggle.addEventListener('click', () => {
    paused = !paused;
    mark();
    if (paused) clearTimeout(timer);
    else next(200);
  });
  const wake = (): void => {
    if (running()) next(500);
    else clearTimeout(timer);
  };
  if (typeof IntersectionObserver === 'function')
    new IntersectionObserver(([e]) => {
      const was = seen;
      seen = e.isIntersecting;
      if (was !== seen) wake();
    }).observe(root);
  document.addEventListener('visibilitychange', wake);
  let rt: number | undefined;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = window.setTimeout(() => stage.refit(), 120);
  });
  if (paused) still();
  else play();
}
