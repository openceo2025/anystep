/* 画面写真の比較（PHASE1.md 3.4）。
 * シェルの切り出し（P1-1）の前にとった写真と、いまの画面が同じかを見る。
 * 画面の作りを大きく動かしても、見た目が1ピクセルも変わっていないことを確かめるため。
 *
 * 見た目を意図して変えたときは、`npx playwright test e2e/screens.spec.ts --update-snapshots` で写真をとり直し、
 * とり直した理由をコミットに書く。写真はこの PC（Windows の Chromium）でとったもの。 */
import { expect, test, type Page } from '@playwright/test';
import { fontsReady, watchErrors } from './util.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 375, height: 740 } });

/** 分配法則・移項・係数でわる、がそろった問題（行が多く、なぜ？も中身がある） */
const Q = '/equation/?q=2O3x-1CE5xP7&lv=2';

let errs: string[] = [];
test.beforeEach(({ page }) => {
  errs = watchErrors(page);
});
test.afterEach(() => {
  expect(errs, 'コンソールのエラー').toEqual([]);
});

async function stepOnce(page: Page): Promise<void> {
  await page.click('#c-next');
  await expect(page.locator('#c-play')).toBeEnabled();
}

/* 画面の下に固定した操作ボタン（.ctrl）は、ページ全体の写真でも「いまのスクロール位置」に写る。
 * スクロール位置は文字の読みこみの早さでずれることがあるので、写す前にいちばん上へもどす。 */
async function shot(page: Page, name: string): Promise<void> {
  await fontsReady(page);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page).toHaveScreenshot(name, { fullPage: true });
}

test('写真：ホーム', async ({ page }) => {
  await page.goto('/equation/');
  await shot(page, 'home.png');
});

test('写真：問題を入力（例を入れたところ）', async ({ page }) => {
  await page.goto('/equation/?s=input');
  await page.click('#ex-fill');
  await shot(page, 'input.png');
});

test('写真：解く画面（はじめ・途中・最後）', async ({ page }) => {
  await page.goto(Q);
  await shot(page, 'solve-0.png');
  for (let i = 0; i < 3; i++) await stepOnce(page);
  await shot(page, 'solve-3.png');
  while (await page.locator('#c-next').isEnabled()) await stepOnce(page);
  await expect(page.locator('#done')).toContainText('答え');
  await shot(page, 'solve-end.png');
});

test('写真：なぜ？シート', async ({ page }) => {
  await page.goto(Q);
  for (let i = 0; i < 3; i++) await stepOnce(page);
  await page.locator('#steps .row.cur button[data-act="why"]').click();
  await expect(page.locator('#sheet [role="dialog"]')).toBeVisible();
  await fontsReady(page);
  /* うしろの画面はスクロール位置でずれるので、シートだけを写す */
  await expect(page.locator('#sheet .sheet')).toHaveScreenshot('why.png');
});
