/* 動きの間合い（PLAN.md P0-3 c・P0-4 b）。アニメーションありで、1手が決まった時間の中で終わるか、目印が出るか。
 *
 * 決まった時間は src/core/anim.ts の TM から計算する。
 *   移項（＝の上をこえる）  ：上がる TM.rise ＋ 符号をひっくり返す TM.hold ＋ 下りる TM.desc
 *   係数でわる（＝の下をくぐる）：TM.uRise ＋ TM.uHold ＋ TM.uDesc
 *   両辺に同じ数をかける    ：目印「×3」が TM.base の 1.5 倍のあいだ出る
 * 短すぎれば動きが飛ばされている、長すぎれば何かが止まって、時間切れで終わっている。 */
import { expect, test, type Page } from '@playwright/test';
import { TM } from '../src/core/anim.ts';
import { advanceToEnd, fontsReady, measureBoxes, watchErrors } from './util.ts';

test.use({ contextOptions: { reducedMotion: 'no-preference' }, viewport: { width: 375, height: 740 } });

const OVER = TM.rise + TM.hold + TM.desc;
const UNDER = TM.uRise + TM.uHold + TM.uDesc;
const BADGE = TM.base * 1.5;
/** 決まった時間より、これだけ短くてもよい（タイマーの誤差） */
const EARLY = 100;
/** 決まった時間より、これだけ長くてもよい（1コマごとの待ちが積み重なる分） */
const LATE = 1000;

let errs: string[] = [];
test.beforeEach(({ page }) => {
  errs = watchErrors(page);
});
test.afterEach(() => {
  expect(errs, 'コンソールのエラー').toEqual([]);
});

/** 「1つすすむ」を押してから、動き終わる（再生ボタンがまた押せる）までの時間と、そのあいだに出た目印の文字 */
async function stepTimed(page: Page): Promise<{ ms: number; notes: string[] }> {
  return page.evaluate(async () => {
    const nx = document.getElementById('c-next') as HTMLButtonElement;
    const play = document.getElementById('c-play') as HTMLButtonElement;
    const notes = new Set<string>();
    const t0 = performance.now();
    nx.click();
    while (performance.now() - t0 < 20_000) {
      document.querySelectorAll('#steps .badge').forEach((b) => notes.add(b.textContent ?? ''));
      if (!play.disabled) break;
      await new Promise((r) => requestAnimationFrame(r));
    }
    return { ms: Math.round(performance.now() - t0), notes: [...notes] };
  });
}

/** 問題を開いて、はじめの式に色がつき終わるまで進める */
async function openAndColor(page: Page, path: string): Promise<{ ms: number; notes: string[] }> {
  await page.goto(path);
  await fontsReady(page);
  return stepTimed(page);
}

test('はじめの式に色をつける：項の数に合わせた時間で終わる', async ({ page }) => {
  const r = await openAndColor(page, '/equation/?q=x-3E4&lv=1');
  /* 500ms 待って、項（x、−3、4 の3つ）に順に色をつけ、700ms 待つ（solve.ts の colorIn） */
  const want = 500 + 3 * TM.color + 700;
  expect(r.ms).toBeGreaterThanOrEqual(want - EARLY);
  expect(r.ms).toBeLessThanOrEqual(want + LATE);
});

test('移項：「符号が反転！」が出て、決まった時間の中で終わる', async ({ page }) => {
  await openAndColor(page, '/equation/?q=x-3E4&lv=1');
  const r = await stepTimed(page);
  expect(r.notes).toContain('符号が反転！');
  expect(r.ms).toBeGreaterThanOrEqual(OVER - EARLY);
  expect(r.ms).toBeLessThanOrEqual(OVER + LATE);
  await expect(page.locator('#steps .row.cur .eqbox')).toHaveText(/x\s*=\s*4\s*\+\s*3/);
});

test('係数でわる：「符号はそのまま」が出て、決まった時間の中で終わる', async ({ page }) => {
  await openAndColor(page, '/equation/?q=3xE12&lv=1');
  const r = await stepTimed(page);
  expect(r.notes).toContain('符号はそのまま');
  expect(r.ms).toBeGreaterThanOrEqual(UNDER - EARLY);
  expect(r.ms).toBeLessThanOrEqual(UNDER + LATE);
});

test('両辺に同じ数をかける：両辺の上に「×3」が出て、決まった時間の中で終わる', async ({ page }) => {
  await openAndColor(page, '/equation/?q=FxV3ZP1E2&lv=3');
  const r = await stepTimed(page);
  expect(r.notes).toEqual(['×3']);
  expect(r.ms).toBeGreaterThanOrEqual(BADGE - EARLY);
  expect(r.ms).toBeLessThanOrEqual(BADGE + LATE);
});

test('「ふつう」で1行に2つの手があるとき：1つずつ順に動き、間に TM.gap をはさむ', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('hs-fine', '0'));
  await openAndColor(page, '/equation/?q=4x-4E16P8x&lv=1');
  const r = await stepTimed(page);
  /* −4 の移項、+8x の移項 の2手 */
  const want = 2 * OVER + TM.gap;
  expect(r.notes).toContain('符号が反転！');
  expect(r.ms).toBeGreaterThanOrEqual(want - EARLY);
  expect(r.ms).toBeLessThanOrEqual(want + 2 * LATE);
});

test('鬼レベルの長い式を、幅 320px・アニメーションありで最後まで：どの行もはみ出さない', async ({ page }) => {
  /* layout.spec.ts は「動きを減らす」設定で測る。ふだんの動きのあと（動きの間は文字の大きさを固定する）も、同じく収まるか */
  test.slow();
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/equation/?q=FxP6V3Z-0.8EF3V4ZOx-5CPF31V5Z&lv=4');
  await fontsReady(page);
  await advanceToEnd(page, 150_000);
  const m = await measureBoxes(page);
  expect(m.boxes.filter((b) => b.fs < 11 || b.over > 1 || b.outRight > 1)).toEqual([]);
  expect(m.docOver).toBeLessThanOrEqual(0);
});
