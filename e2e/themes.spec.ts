/* できている単元ぜんぶを、本物のブラウザで最後まで動かす。
 *
 * 数学の正しさは tests/ で見ている。ここで見るのは、画面にのせたときにこわれないか：
 *   - 4つのレベルの問題を、せまい画面（幅 320）とふつうのスマホ（390）で、答えまで進める
 *   - 入力の型ぜんぶの「例」を、入力の画面で入れて、解いて、答えまで進める
 *   - やってみるを、正しい選択肢をえらびながら、答えまで進める
 *   - まとめのつまみを、端から端まで動かす
 * どこでも、エラー・横スクロール・枠からはみ出した式や図の文字が無いこと。
 *
 * 1つの単元だけ見たいとき：npx playwright test themes -g "expand" */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { THEMES } from '../src/catalog.ts';
import { encodeVals } from '../src/kit/codec.ts';
import { makeTools, seeded } from '../src/kit/rng.ts';
import type { Theme } from '../src/kit/theme.ts';
import { advanceToEnd, fontsReady, watchErrors } from './util.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const STEPS = join(import.meta.dirname, '..', 'src', 'steps');
/** 方程式STEP は、ほかの spec で、もっとくわしく見ている */
const ids = THEMES.map((t) => t.id).filter((id) => id !== 'equation' && existsSync(join(STEPS, id, 'main.ts')));
const load = async (id: string): Promise<Theme> => ((await import(`../src/steps/${id}/theme.ts`)) as { theme: Theme }).theme;
const PER_LEVEL = 3;

/** いま見えている画面の、はみ出し。1〜2px は、文字の形の丸みなので気にしない */
async function spills(page: Page): Promise<string[]> {
  await fontsReady(page);
  return page.evaluate(() => {
    const out: string[] = [];
    const de = document.documentElement;
    if (de.scrollWidth > de.clientWidth) out.push(`横スクロール ${de.scrollWidth - de.clientWidth}px`);
    const short = (e: Element): string => (e.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
    /** 中身の、いちばん右と左のはし */
    const span = (e: Element): [number, number] => {
      let l = Infinity,
        r = -Infinity;
      const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.textContent!.trim()) continue;
        const g = document.createRange();
        g.selectNodeContents(n);
        const b = g.getBoundingClientRect();
        if (b.width) [l, r] = [Math.min(l, b.left), Math.max(r, b.right)];
      }
      return [l, r];
    };
    const inside = (e: Element, box: Element, what: string, tol: number): void => {
      const b = box.getBoundingClientRect(),
        [l, r] = span(e);
      if (l < b.left - tol || r > b.right + tol) out.push(`${what}が、${Math.round(Math.max(b.left - l, r - b.right))}px はみ出す：${short(e)}`);
    };
    document.querySelectorAll('#steps .row').forEach((row, i) => {
      const box = row.querySelector('.eqbox');
      if (box) inside(box, row, `${i + 1}行目の式`, 0);
    });
    const prob = document.querySelector('.pcard');
    if (prob && !(prob as HTMLElement).hidden) inside(prob, prob, '問題の欄', 0);
    const done = document.querySelector('#done .done-card');
    if (done) inside(done, done, '答えのカード', 0);
    const fig = document.querySelector<HTMLElement>('#sv-fig');
    if (fig && !fig.hidden) inside(fig, fig, '図の文字', 2);
    return out;
  });
}

for (const id of ids) {
  test(`${id}：4つのレベルを答えまで（幅 320・390）`, async ({ page }) => {
    const errs = watchErrors(page),
      bad: string[] = [];
    const theme = await load(id);
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 780 });
      for (const lv of [1, 2, 3, 4])
        for (let i = 0; i < PER_LEVEL; i++) {
          const code = encodeVals(theme.make(lv, makeTools(seeded(`e2e/${id}/${lv}/${i}`))));
          await page.goto(`/${id}/?q=${code}&lv=${lv}`);
          await advanceToEnd(page);
          for (const s of await spills(page)) bad.push(`幅${width} ?q=${code}&lv=${lv}：${s}`);
        }
    }
    expect(bad).toEqual([]);
    expect(errs).toEqual([]);
  });

  test(`${id}：入力の型ぜんぶの例を、入れて解く。やってみる・まとめ`, async ({ page }) => {
    const errs = watchErrors(page),
      bad: string[] = [];
    const theme = await load(id);
    await page.setViewportSize({ width: 360, height: 780 });

    for (let k = 0; k < theme.kinds.length; k++) {
      await page.goto(`/${id}/?s=input`);
      const list = page.locator('#fm-kinds button');
      if (theme.kinds.length > 1) {
        if (!(await list.first().isVisible())) await page.click('#fm-pick');
        await list.nth(k).click();
      }
      await page.click('#ex-fill');
      for (const s of await spills(page)) bad.push(`入力「${theme.kinds[k].name}」：${s}`);
      /* 「この問題を解く」 */
      await page.click('#k-go');
      await expect(page.locator('#solve'), `「${theme.kinds[k].name}」の例が解けない：${await page.locator('#emsg').textContent()}`).toBeVisible();
      await advanceToEnd(page);
      for (const s of await spills(page)) bad.push(`入力の例「${theme.kinds[k].name}」：${s}`);
    }

    for (const lv of [1, 2, 3, 4]) {
      const code = encodeVals(theme.make(lv, makeTools(seeded(`e2eq/${id}/${lv}`))));
      await page.goto(`/${id}/?q=${code}&lv=${lv}&m=t`);
      /* 上から順におしていけば、いつかは正しい選択肢に当たる。まちがえても、次の選択肢をえらべること */
      await page.evaluate(async () => {
        const t0 = performance.now();
        while (performance.now() - t0 < 30_000) {
          if (document.querySelector('#done .done-card')) return;
          const b = document.querySelector<HTMLButtonElement>('#quiz:not([hidden]) button[data-c]:not([disabled])');
          b?.click();
          await new Promise((r) => setTimeout(r, 10));
        }
        throw new Error('やってみるが、終わらなかった');
      });
      for (const s of await spills(page)) bad.push(`やってみる lv${lv} ?q=${code}：${s}`);
    }

    await page.goto(`/${id}/?s=points`);
    await expect(page.locator('#points')).toBeVisible();
    await page.evaluate(() => {
      for (const r of document.querySelectorAll<HTMLInputElement>('#points input[type="range"]'))
        for (const f of [0, 0.25, 0.5, 0.75, 1]) {
          r.value = String(Number(r.min) + (Number(r.max) - Number(r.min)) * f);
          r.dispatchEvent(new Event('input', { bubbles: true }));
        }
    });
    for (const s of await spills(page)) bad.push(`まとめ：${s}`);
    expect(bad).toEqual([]);
    expect(errs).toEqual([]);
  });
}
