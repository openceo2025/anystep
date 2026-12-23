/* やってみる・まとめ・記録の流れを、方程式STEP で通して確かめる（PHASE1.md 6.7 の e2e）。
 * 画面のわくは、どの単元でも同じ。選択肢の中身が正しいことは、画面なしのテスト（tests/）で見ている。 */
import { expect, test, type Page } from '@playwright/test';
import { advanceToEnd, watchErrors } from './util.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 375, height: 740 } });

let errs: string[] = [];
test.beforeEach(({ page }) => {
  page.setDefaultTimeout(10_000);
  errs = watchErrors(page);
});
test.afterEach(() => {
  expect(errs, 'コンソールのエラーや、ページの中の例外').toEqual([]);
});

/** 5x − 8 = 2x + 4：移項・まとめる・わる の3問 */
const Q = '/equation/?q=5x-8E2xP4&lv=1&m=t';
const quiz = (page: Page, n: number) => page.locator(`#quiz[data-n="${n}"]`);
/** n 番めの問いで、その式の選択肢が、上から何番めか（ならびは問題ごとにちがうので、式をくらべてさがす） */
async function at(page: Page, n: number, eq: string): Promise<number> {
  await expect(quiz(page, n)).toBeVisible();
  const all = await quiz(page, n)
    .locator('.qc button .eqbox')
    .evaluateAll((bs) => bs.map((b) => (b.textContent ?? '').replace(/\s+/g, '')));
  const i = all.indexOf(eq.replace(/\s+/g, ''));
  expect(i, `${eq} が、選択肢に無い：${all.join(' / ')}`).toBeGreaterThanOrEqual(0);
  return i;
}
/** その選択肢をおして、その欄を返す */
async function pick(page: Page, n: number, eq: string): Promise<ReturnType<Page['locator']>> {
  const c = quiz(page, n).locator('.qc').nth(await at(page, n, eq));
  await c.locator('button').click();
  return c;
}

test('やってみる：まちがえる → 一言が出て、正解は見せない → えらび直す → 動く → さいごに、気をつけるところ', async ({ page }) => {
  await page.goto(Q);
  await expect(page.locator('#sv-lv')).toHaveText('やってみる・初級');
  await expect(quiz(page, 1)).toContainText('移項すると、どうなる？');

  /* まちがい：移項しても符号を変えない */
  const wrong = await pick(page, 1, '5x − 2x = 4 − 8');
  await expect(wrong.locator('button')).toBeDisabled();
  await expect(wrong.locator('.qw')).toContainText('符号が変わるよ');
  await expect(quiz(page, 1).locator('button.ok')).toHaveCount(0);
  await expect(page.locator('#steps .row')).toHaveCount(1);

  /* ヒントを見て、えらび直す */
  await page.click('#t-hint');
  await expect(quiz(page, 1).locator('.qh')).toContainText('＝ をこえた項は、符号が変わる');
  await pick(page, 1, '5x − 2x = 4 + 8');
  await expect(quiz(page, 1).locator('.qw.gd')).toBeVisible();
  await pick(page, 2, '3x = 12');
  await expect(page.locator('#steps .row')).toHaveCount(3);
  await pick(page, 3, 'x = 4');
  await expect(page.locator('#done')).toContainText('答え x = 4');
  await expect(page.locator('#done')).toContainText('1回目で正解：2 / 3');
  await expect(page.locator('#done .miss')).toContainText('符号が変わるよ');
});

test('やってみる：ぜんぶ1回目で正解すると、ホームに星がつく。キーボードの数字でもえらべる', async ({ page }) => {
  await page.goto('/equation/');
  await page.click('#mode-try');
  await expect(page.locator('#mode-try')).toHaveAttribute('aria-pressed', 'true');
  await page.click('#go-lv1');
  await expect(page).toHaveURL(/&lv=1&m=t$/);
  await page.goto(Q);
  for (const [i, t] of ['5x − 2x = 4 + 8', '3x = 12', 'x = 4'].entries()) {
    await page.keyboard.press(String((await at(page, i + 1, t)) + 1));
  }
  await expect(page.locator('#done')).toContainText('ぜんぶ1回目で正解！');
  /* 「見るで確かめる」：同じ問題を、見て学ぶで開く */
  await page.click('#d-mode');
  await expect(page).toHaveURL(/\?q=5x-8E2xP4&lv=1$/);
  await advanceToEnd(page);
  await page.click('#sv-back');
  await expect(page.locator('#go-lv1 .t3')).toContainText('クリア 1問');
  /* 学び方は、次に来たときもおぼえている */
  await page.reload();
  await expect(page.locator('#mode-try')).toHaveAttribute('aria-pressed', 'true');
});

test('紙で解く：問題だけを出し、答え合わせは自分でえらぶ。とちゅうを見たらクリアにしない', async ({ page }) => {
  await page.goto('/equation/');
  await page.click('#mode-paper');
  await expect(page.locator('#mode-paper')).toHaveAttribute('aria-pressed', 'true');
  await page.click('#go-lv1');
  await expect(page).toHaveURL(/&lv=1&m=p$/);
  await page.goto(Q.replace('m=t', 'm=p'));
  await expect(page.locator('#steps .row')).toHaveCount(0);
  await expect(page.locator('#steps')).toContainText('ノートに、途中式も書いて解いてみよう');

  /* 1手だけ見てから、答え合わせ。合っていても、クリアにはしない */
  await page.click('#p-peek');
  await expect(page.locator('#steps .row')).toHaveCount(2);
  await page.click('#p-ans');
  await expect(page.locator('#done')).toContainText('答え x = 4');
  await expect(page.locator('#ctrl-paper')).toBeHidden();
  await page.click('#d-ok');
  await expect(page.locator('#done .score')).toContainText('とちゅうを見ずに解けるかな');

  /* もう一度、何も見ずに解いて、合っていた → クリア */
  await page.click('#d-replay');
  await expect(page.locator('#steps .row')).toHaveCount(0);
  await page.click('#p-ans');
  await page.click('#d-ok');
  await expect(page.locator('#done .score')).toContainText('よくできました');

  /* ちがったときは、動きで見る・やってみるへ進める */
  await page.click('#d-replay');
  await page.click('#p-ans');
  await page.click('#d-ng');
  await expect(page.locator('#done .score')).toContainText('どこでちがったかな');
  await page.click('#d-mode');
  await expect(page).toHaveURL(/&m=t$/);
  await page.click('#sv-back');
  await expect(page.locator('#go-lv1 .t3')).toContainText('クリア 1問');
});

test('まちがえた問題：取っておいて、もう一度解いて、できたら消える', async ({ page }) => {
  await page.goto('/equation/');
  await expect(page.locator('#go-miss')).toBeHidden();
  /* 1問めをまちがえる */
  await page.goto(Q);
  await pick(page, 1, '5x − 2x = 4 − 8');
  for (const [i, t] of ['5x − 2x = 4 + 8', '3x = 12', 'x = 4'].entries()) await pick(page, i + 1, t);
  await expect(page.locator('#done')).toContainText('1回目で正解：2 / 3');
  await expect(page.locator('#d-next')).toHaveText('もう1問');
  await page.click('#sv-back');
  await expect(page.locator('#go-miss')).toContainText('1問');

  /* 「すべての単元」のページからも、その問題へ行ける。まちがえた問題は、同じ問題がそのまま出る */
  await page.click('.allbtn');
  await page.locator('.ag.miss').click();
  await expect(page).toHaveURL(/\/equation\/\?q=5x-8E2xP4&lv=1&m=t$/);
  for (const [i, t] of ['5x − 2x = 4 + 8', '3x = 12', 'x = 4'].entries()) await pick(page, i + 1, t);
  await expect(page.locator('#done')).toContainText('ぜんぶ1回目で正解！');
  await page.click('#sv-back');
  await expect(page.locator('#go-miss')).toBeHidden();
});

test('プリント：レベルと数をえらぶと、問題と答え（QRコードつき）がならぶ', async ({ page }) => {
  await page.goto('/equation/');
  await page.click('#go-print');
  await expect(page).toHaveURL(/\?s=print$/);
  await expect(page.locator('.plist li')).toHaveCount(8);
  await page.locator('[data-prn="4"]').click();
  await expect(page.locator('.plist li')).toHaveCount(4);
  await page.locator('[data-prlv="4"]').click();
  await expect(page.locator('.phead').first()).toContainText('初級・鬼');
  await expect(page.locator('.palist li')).toHaveCount(4);
  await expect(page.locator('.palist svg.qr')).toHaveCount(4);
  await expect(page.locator('.pans').first()).toContainText('x = ');
  /* レベルは、1つは残る */
  await page.locator('[data-prlv="1"]').click();
  await page.locator('[data-prlv="4"]').click();
  await expect(page.locator('[data-prlv="4"]')).toHaveAttribute('aria-pressed', 'true');
  await page.click('#pr-back');
  await expect(page.locator('#home')).toBeVisible();
});

test('まとめ：動かせるてんびんと、例題', async ({ page }) => {
  await page.goto('/equation/');
  await page.click('#go-points');
  await expect(page).toHaveURL(/\?s=points$/);
  const lab = page.locator('.ptcard').first();
  await expect(lab.locator('.labsay')).toContainText('まだ、右のほうが重い');
  await lab.locator('.labp button[data-d="1"]').click();
  await lab.locator('.labp button[data-d="1"]').click();
  await expect(lab.locator('.labsay')).toContainText('つりあった！');
  await page
    .locator('.ptcard')
    .filter({ has: page.locator('h3', { hasText: /移項$/ }) })
    .locator('.exbtn')
    .click();
  await expect(page).toHaveURL(/\?q=5x-8E2xP4$/);
  await advanceToEnd(page);
  await expect(page.locator('#done')).toContainText('答え x = 4');
  /* まとめから来たときは、まとめへもどる */
  await page.click('#sv-back');
  await expect(page.locator('#points')).toBeVisible();
});
