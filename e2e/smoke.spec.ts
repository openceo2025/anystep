/* ひととおりの流れを、ブラウザで自動で通す（PLAN.md 2. の「確かめたこと」の流れ）。
 * 「動きを減らす」設定にして、アニメーションを待たずに進める。動きの時間は motion.spec.ts で見る。 */
import { expect, test, type Page } from '@playwright/test';
import { advanceToEnd, watchErrors } from './util.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 375, height: 740 } });

let errs: string[] = [];
/** このサイトの外への通信（文字を Google から読む、など）。子どもの端末の情報を外へ出さないため、1つも無いことを確かめる。 */
let outside: string[] = [];
test.beforeEach(({ page, baseURL }) => {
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

/** シートを開くと履歴が1件ふえ、とじるともどる。もどり終わるのを待つ（続けて開くときに、前のもどりとまざらないように）。 */
async function sheetEntryGone(page: Page): Promise<void> {
  await expect.poll(() => page.evaluate(() => !!(history.state as { sheet?: boolean } | null)?.sheet)).toBe(false);
}

/** 「1つすすむ」を1回押して、動き終わるのを待つ */
async function stepOnce(page: Page): Promise<void> {
  await page.click('#c-next');
  await expect(page.locator('#c-play')).toBeEnabled();
}

test('ホーム → 初級を最後まで → 答えとたしかめ', async ({ page }) => {
  await page.goto('/equation/');
  await expect(page).toHaveTitle('方程式STEP');
  await expect(page.locator('#home h1')).toHaveText('方程式STEP');
  await page.click('#go-lv1');
  await expect(page).toHaveURL(/\/equation\/\?q=[0-9A-Za-z.-]+&lv=1$/);
  await expect(page).toHaveTitle(/ の解き方｜方程式STEP$/);
  await expect(page.locator('#sv-lv')).toHaveText('初級');
  await expect(page.locator('#steps')).toHaveText('「1つすすむ」をおすと、式が1つずつ動いていくよ');
  await advanceToEnd(page);
  await expect(page.locator('#sv-goal-t')).toHaveText('xだけになった！');
  await expect(page.locator('#done')).toContainText('答え x = ');
  await expect(page.locator('#done')).toContainText('→ 等しい！');
  await expect(page.locator('#c-next')).toBeDisabled();
});

test('なぜ？：とじるボタン・外側のタップ・Esc・端末のもどる、どれでもとじて、進み具合は残る', async ({ page }) => {
  await page.goto('/equation/?q=x-3E4&lv=1');
  await stepOnce(page);
  await stepOnce(page);
  const rows = page.locator('#steps .row');
  await expect(rows).toHaveCount(2);
  /* #sheet そのものは大きさが無い（中身が画面に固定されている）ので、中のダイアログで見る */
  const sheet = page.locator('#sheet [role="dialog"]');
  const openWhy = async (): Promise<void> => {
    await page.locator('#steps .row.cur button[data-act="why"]').click();
    await expect(sheet).toBeVisible();
    await expect(page.locator('#wt')).toHaveText('なぜ −3 の符号が変わるの？');
  };

  await openWhy();
  await page.click('#w-close');
  await expect(sheet).toBeHidden();
  await sheetEntryGone(page);

  await openWhy();
  await page.mouse.click(8, 8); // シートの外（画面の上のほう）
  await expect(sheet).toBeHidden();
  await sheetEntryGone(page);

  await openWhy();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await sheetEntryGone(page);

  await openWhy();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await sheetEntryGone(page);

  /* どのとじ方でも、問題と進み具合はそのまま */
  await expect(page).toHaveURL(/\?q=x-3E4&lv=1$/);
  await expect(rows).toHaveCount(2);
  await expect(page.locator('#steps .row.cur')).toHaveAttribute('data-i', '1');
});

test('なぜ？：開いているあいだ、Tab でうしろの画面へフォーカスが出ない。とじると開いたボタンへもどる', async ({ page }) => {
  await page.goto('/equation/?q=x-3E4&lv=1');
  await stepOnce(page);
  await stepOnce(page);
  const why = page.locator('#steps .row.cur button[data-act="why"]');
  await why.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#sheet [role="dialog"]')).toBeVisible();
  await expect(page.locator('#w-close')).toBeFocused();
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement?.closest('.app')), `Tab ${i + 1} 回目`).toBe(false);
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('#sheet [role="dialog"]')).toHaveCount(0);
  await expect(page.locator('.app')).not.toHaveAttribute('inert');
  await expect(page.locator('#steps .row.cur button[data-act="why"]')).toBeFocused();
});

test('なぜ？：開いたまま再読みこみしても、シートの1件は残らず、「すすむ」でもどってもはねかえる', async ({ page }) => {
  await page.goto('/equation/?q=x-3E4&lv=1');
  await stepOnce(page);
  await stepOnce(page);
  const sheet = page.locator('#sheet [role="dialog"]');
  await page.locator('#steps .row.cur button[data-act="why"]').click();
  await expect(sheet).toBeVisible();
  await page.reload();
  await expect(page.locator('#solve')).toBeVisible();
  await expect(sheet).toHaveCount(0);
  await sheetEntryGone(page);
  /* 先の履歴に残ったシートの1件へ「すすむ」で来ても、シートは出さずにもどる */
  await page.goForward();
  await sheetEntryGone(page);
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(/\?q=x-3E4&lv=1$/);
});

test('ふつう／こまかく・もっと細かく・途中式だけ見る', async ({ page }) => {
  await page.goto('/equation/?q=4x-4E16P8x&lv=1');
  await advanceToEnd(page);
  const rows = page.locator('#steps .row');
  const fine = await rows.count();
  await expect(page.locator('#md-f')).toHaveAttribute('aria-pressed', 'true');

  /* ふつう：まとめた行だけになる。最後まで来ているので、答えは出たまま */
  await page.click('#md-n');
  await expect(page.locator('#md-n')).toHaveAttribute('aria-pressed', 'true');
  const normal = await rows.count();
  expect(normal).toBeLessThan(fine);
  await expect(page.locator('#done')).toContainText('答え x = −5');

  /* もっと細かく：最初へもどり、2つの手をまとめた行まで進めて、ひらく */
  await page.click('#c-first');
  await stepOnce(page);
  await stepOnce(page);
  const more = page.locator('#steps .row.cur button[data-act="more"]');
  await expect(more).toHaveText('もっと細かく');
  await more.click();
  await expect(page.locator('#steps .row.sub')).toHaveCount(2);
  const less = page.locator('#steps .row.cur button[data-act="more"]');
  await expect(less).toHaveText('まとめて見る');
  await less.click();
  await expect(page.locator('#steps .row.sub')).toHaveCount(0);

  /* こまかく にもどす。この設定は端末に覚えておく */
  await page.click('#md-f');
  await expect(page.locator('#md-f')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('hs-fine'))).toBe('1');

  /* 途中式だけ見る（色なし）⇄ 色つきにもどす */
  await advanceToEnd(page);
  await expect(rows).toHaveCount(fine);
  await page.click('#d-plain');
  await expect(page.locator('#steps')).toHaveClass(/plainmode/);
  await expect(page.locator('#d-plain')).toHaveText('色つきにもどす');
  await page.click('#d-plain');
  await expect(page.locator('#steps')).not.toHaveClass(/plainmode/);
  await expect(page.locator('#d-plain')).toHaveText('途中式だけ見る');
});

test('共有：パソコンでは、この問題のリンクをコピーする', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/equation/?q=2OxP3CE10');
  await advanceToEnd(page);
  await page.click('#d-share');
  await expect(page.locator('#toast')).toHaveText('リンクをコピーしました');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(new URL('/equation/?q=2OxP3CE10', page.url()).href);
});

test('次の問題・別の問題：同じレベルの別の問題に置きかわり、もどる・すすむが合う', async ({ page }) => {
  await page.goto('/equation/');
  await page.click('#go-lv2');
  await expect(page).toHaveURL(/&lv=2$/);
  const first = page.url();
  await advanceToEnd(page);
  await page.click('#d-next');
  await expect(page).not.toHaveURL(first);
  await expect(page).toHaveURL(/&lv=2$/);
  await page.click('#sv-new');
  await expect(page).toHaveURL(/&lv=2$/);
  const third = page.url();
  /* 「次の問題」「別の問題」は置きかえなので、もどるとホーム */
  await page.goBack();
  await expect(page.locator('#home')).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(third);
  await expect(page.locator('#solve')).toBeVisible();
  /* アプリの中の「もどる」も、ホームへ */
  await page.click('#sv-back');
  await expect(page.locator('#home')).toBeVisible();
  await expect(page).toHaveURL(/\/equation\/$/);
});

test('別の問題を続けて出しても、さっき出した問題は出ない。読みこみ直しても覚えている', async ({ page }) => {
  /* 作れる問題が少ないレベル（道の面積の証明など）でためす */
  await page.goto('/calcuse/?lv=3');
  const code = async (): Promise<string> => {
    await expect(page.locator('#solve')).toBeVisible();
    return new URL(page.url()).searchParams.get('q')!;
  };
  const seen = [await code()];
  for (let i = 0; i < 24; i++) {
    if (i === 12) await page.reload();
    await page.evaluate(() => document.querySelector<HTMLElement>('#sv-new')!.click());
    await expect(page).not.toHaveURL(new RegExp(`q=${seen.at(-1)!.replace(/\./g, '\\.')}(&|$)`));
    seen.push(await code());
  }
  expect(new Set(seen).size, seen.join(' ')).toBe(seen.length);
});

test('問題を入力：キーパッド・キーボード・エラー・例を入れる・下書き', async ({ page }) => {
  await page.goto('/equation/');
  await page.click('#go-input');
  await expect(page).toHaveURL(/\?s=input$/);
  await expect(page).toHaveTitle('問題を入力｜方程式STEP');

  /* 何も入れずに解く → エラー */
  await page.click('#k-go');
  await expect(page.locator('#emsg')).toHaveText('左辺が空です');

  /* キーパッドで 2x+3 = 7 */
  for (const k of ['2', 'x', '+', '3']) await page.click(`#kp button[data-k="${k}"]`);
  await page.click('#ed-R');
  await page.click('#kp button[data-k="7"]');
  await expect(page.locator('#ed-L')).toHaveText('2x+3');
  await expect(page.locator('#ed-R')).toHaveText('7');
  await page.click('#k-go');
  await expect(page).toHaveURL(/\?q=2xP3E7$/);
  await expect(page).toHaveTitle('2x + 3 = 7 の解き方｜方程式STEP');
  await expect(page.locator('#sv-lv')).toHaveText('入力した問題');
  await expect(page.locator('#sv-new')).toBeHidden();

  /* もどると、入力した式が下書きとして残っている */
  await page.click('#sv-back');
  await expect(page.locator('#input')).toBeVisible();
  await expect(page.locator('#ed-L')).toHaveText('2x+3');

  /* キーボードで打ち直す：全部消して 3=3（x が無い → エラー）、さらに 5x-1=9。
   * 消すときは、→ で右辺の最後へ行ってから、削除をくり返す（右辺の先頭で削除すると、左辺の最後へ移る）。 */
  const clear = async (): Promise<void> => {
    for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowRight');
    for (let i = 0; i < 20; i++) await page.keyboard.press('Backspace');
    await expect(page.locator('#ed-L')).toHaveText('');
    await expect(page.locator('#ed-R')).toHaveText('');
  };
  await clear();
  await page.keyboard.type('3=3');
  await page.keyboard.press('Enter');
  await expect(page.locator('#emsg')).toHaveText('x が入っていません');
  await clear();
  await page.keyboard.type('5x-1=9');
  await page.keyboard.press('Enter');
  await expect(page).toHaveTitle('5x − 1 = 9 の解き方｜方程式STEP');

  /* 例を入れる → そのまま解ける */
  await page.click('#sv-back');
  await page.click('#ex-fill');
  await expect(page.locator('#ed-L')).toHaveText('(2x+3)4');
  await expect(page.locator('#ed-R')).toHaveText('x−12');
  await page.click('#k-go');
  await expect(page).toHaveURL(/\?q=FO2xP3CV4ZEx-F1V2Z$/);
  await expect(page).toHaveTitle('(2x + 3)/4 = x − 1/2 の解き方｜方程式STEP');
});

test('?lv=3 のリンク：問題を1つ作って、その問題の URL に置きかえる', async ({ page }) => {
  await page.goto('/equation/?lv=3');
  await expect(page).toHaveURL(/\?q=[0-9A-Za-z.-]+&lv=3$/);
  await expect(page.locator('#sv-lv')).toHaveText('上級');
  await expect(page).toHaveTitle(/ の解き方｜方程式STEP$/);
});

test('こわれたリンク：お知らせを出して、ホームを出す', async ({ page }) => {
  await page.goto('/equation/?q=ZZZ&lv=2');
  await expect(page.locator('#toast')).toHaveText('この問題のリンクは開けませんでした');
  await expect(page.locator('#home')).toBeVisible();
  await expect(page).toHaveURL(/\/equation\/$/);
});

test('入力した式の共有リンク：同じ式が開き、下書きは上書きしない', async ({ page }) => {
  /* 書きかけの下書きを置いておく */
  await page.goto('/equation/?s=input');
  for (const k of ['9', 'x']) await page.click(`#kp button[data-k="${k}"]`);
  await page.goto('/equation/?q=F2xP3V4ZEx-F1V2Z');
  await expect(page).toHaveTitle('(2x + 3)/4 = x − 1/2 の解き方｜方程式STEP');
  await expect(page.locator('#sv-lv')).toHaveText('入力した問題');
  await advanceToEnd(page);
  await expect(page.locator('#d-next')).toHaveText('別の問題を入力');
  await page.click('#d-next');
  await expect(page.locator('#input')).toBeVisible();
  await expect(page.locator('#ed-L')).toHaveText('9x');
});

test.describe('ダークモード・パソコンの幅', () => {
  test.use({ colorScheme: 'dark', viewport: { width: 1280, height: 800 } });
  test('鬼レベルを最後まで進める', async ({ page }) => {
    await page.goto('/equation/?lv=4');
    await expect(page).toHaveURL(/&lv=4$/);
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(14, 22, 38)');
    await advanceToEnd(page);
    await expect(page.locator('#sv-goal-t')).toHaveText('xだけになった！');
  });
});
