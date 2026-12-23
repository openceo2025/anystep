/* ホーム（テーマを選ぶページ）を、ブラウザで通して確かめる。画面なしで確かめられる部分は tests/home.test.ts。 */
import { expect, test } from '@playwright/test';
import { watchErrors } from './util.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 375, height: 740 } });

let errs: string[] = [];
let outside: string[] = [];
test.beforeEach(({ page, baseURL }) => {
  page.setDefaultTimeout(10_000);
  errs = watchErrors(page);
  outside = [];
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(baseURL!) && !u.startsWith('data:') && u !== 'about:blank') outside.push(u);
  });
});
test.afterEach(() => {
  expect(errs, 'コンソールのエラーや、ページの中の例外').toEqual([]);
  expect(outside, 'このサイトの外への通信').toEqual([]);
});

test('学年の切りかえ：URL に残り、読みなおしても、もう一度来ても、同じ学年が出る', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('中学数学STEP');
  await expect(page.locator('#g1')).toBeVisible();
  await expect(page.locator('#g3')).toBeHidden();
  await page.click('[data-grade="3"]');
  await expect(page.locator('#g3')).toBeVisible();
  await expect(page.locator('#g1')).toBeHidden();
  await expect(page).toHaveURL(/\/\?g=3$/);
  await page.reload();
  await expect(page.locator('#g3')).toBeVisible();
  await page.goto('/');
  await expect(page.locator('#g3')).toBeVisible();
});

test('さがす：ひらがなで打っている途中から見つかり、Enter で開く。見つからないときは、そう言う', async ({ page }) => {
  await page.goto('/');
  await page.fill('#q', 'いこう');
  await expect(page.locator('.hit').first()).toContainText('一次方程式');
  await expect(page.locator('.hit').first()).toContainText('移項');
  /* 結果がすぐ見えるように、上の説明はたたむ */
  await expect(page.locator('.hero')).toBeHidden();
  await page.fill('#q', '<b>ぞうさん');
  await expect(page.locator('#hits')).toContainText('「<b>ぞうさん」は見つかりませんでした');
  await page.click('#q-x');
  await expect(page.locator('.hero')).toBeVisible();
  await page.fill('#q', '移項');
  await page.press('#q', 'Enter');
  await expect(page).toHaveURL(/\/equation\/$/);
});

test('自分の問題を解く：単元をえらぶと、その単元の入力の画面が開く', async ({ page }) => {
  await page.goto('/');
  await page.click('#ask');
  await expect(page.locator('#asking')).toBeVisible();
  await page.click('#t-signed');
  await expect(page).toHaveURL(/\/signed\/\?s=input$/);
  await expect(page.locator('#input')).toBeVisible();
});

test('問題の型をさがす：問題に出てくる言葉から、その型の欄が、すぐに開く', async ({ page }) => {
  await page.goto('/');
  await page.click('#ask');
  await page.fill('#q', 'ゆうりか');
  const row = page.locator('.hit.kd').first();
  await expect(row).toContainText('分母の有理化');
  await row.click();
  await expect(page).toHaveURL(/\/rootcalc\/\?s=input$/);
  await expect(page.locator('#fm-now')).toHaveText('分母の有理化');
  /* 型の一覧は、とじている */
  await expect(page.locator('#fm-kinds')).toBeHidden();
  await expect(page.locator('#fm-body .fld').first()).toBeVisible();
  /* 解いて、もどっても、えらんだ型のまま */
  await page.click('#ex-fill');
  await page.click('#k-go');
  await expect(page.locator('#solve')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#fm-now')).toHaveText('分母の有理化');
});

test('すべての単元へ：もどってきた単元のカードが見える', async ({ page }) => {
  await page.goto('/signed/');
  await page.click('.allbtn');
  const card = page.locator('#t-signed');
  await expect(card).toHaveClass(/here/);
  await expect(card).toBeInViewport();
  await expect(page).toHaveURL(/\/$/);
});

test('つづきから・記録を消す', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#again')).toBeHidden();
  await expect(page.locator('#how')).toBeVisible();
  await page.goto('/signed/?lv=1');
  await expect(page.locator('#solve')).toBeVisible();
  await page.goto('/');
  await expect(page.locator('#again')).toContainText('つづきから');
  await expect(page.locator('#again')).toContainText('正負の数の計算');
  await expect(page.locator('#how')).toBeHidden();
  page.once('dialog', (d) => void d.accept());
  await page.click('#wipe');
  await expect(page.locator('#again')).toBeHidden();
  await expect(page.locator('#wipe')).toBeHidden();
});

test('はじめのころに配ったリンク（/?q=…）は、方程式STEP で開く', async ({ page }) => {
  await page.goto('/?q=x-3E4&lv=1');
  await expect(page).toHaveURL(/\/equation\/\?q=x-3E4&lv=1$/);
  await expect(page.locator('#solve')).toBeVisible();
});

for (const width of [320, 375, 768, 1280])
  for (const colorScheme of ['light', 'dark'] as const)
    test(`はみ出さない：よこ ${width}px・${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      for (const g of [1, 2, 3]) {
        await page.click(`[data-grade="${g}"]`);
        /* ページ全体と、カードの中の文字が、わくからはみ出していないこと */
        const bad = await page.evaluate(() => {
          const out: string[] = [];
          if (document.documentElement.scrollWidth > innerWidth) out.push(`ページが よこに ${document.documentElement.scrollWidth - innerWidth}px`);
          document.querySelectorAll<HTMLElement>('.grade:not([hidden]) .tcard').forEach((c) => {
            const r = c.getBoundingClientRect();
            c.querySelectorAll<HTMLElement>('.w').forEach((w) => {
              const q = w.getBoundingClientRect();
              if (q.right > r.right + 0.5 || q.left < r.left - 0.5) out.push(`${c.dataset.id}：${w.textContent}`);
            });
          });
          return out;
        });
        expect(bad).toEqual([]);
      }
    });
