/* 出荷条件「はみ出し」（PLAN.md P0-4 b）：スマホの幅で、式が枠からはみ出さないか。
 *
 * 各レベルで 2,000 問を作り、辺がいちばん長くなる問題から 50 問を選ぶ。
 * 幅 320 / 375 / 768 で最後まで進め、問題の欄と途中式のすべての行について、
 *   - 左辺・右辺の中身が、辺の枠からはみ出さない（画面の fitBox と同じく 1px まではよい）
 *   - 文字が 11px より小さくならない
 *   - ページに横スクロールが出ない
 * を確かめる。色つきの表示と「途中式だけ見る」の両方で測る。 */
import { expect, test } from '@playwright/test';
import { encodeEquation } from '../src/steps/equation/codec.ts';
import { makeGenerator, type Level, type Problem } from '../src/steps/equation/generate.ts';
import { psum } from '../src/steps/equation/render.ts';
import { makeRng } from '../tests/helpers.ts';
import { advanceToEnd, fontsReady, measureBoxes, watchErrors } from './util.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });
/* 1本で50問を開く。ほかのテストと並んで動くと、鬼レベルは3分をこえることがある（2026-12-15、24並列で約3.3分。1本だけなら約1.5分） */
test.setTimeout(360_000);

const PER_LEVEL = 2000;
const TAKE = 50;
const WIDTHS = [320, 375, 768];
/** 文字をこれより小さくしない（画面の fitBox と同じ） */
const MIN_FS = 11;
/** はみ出しを許す幅（fitBox と同じく 1px まで） */
const TOL = 1;

/** 前に見つかった、はみ出す問題（P0-3 c）。毎回かならず入れる。 */
const KNOWN: Partial<Record<Level, string[]>> = {
  4: ['0.75O4x-5CPF2V5ZxE-F2xP4V3ZP1.65'],
};

/** その問題のどの行でも、長いほうの辺の文字数。画面では左辺と右辺が同じ幅をもらうので、長いほうの辺で決まる。 */
const widest = (p: Problem): number => Math.max(...p.sol.S.map((s) => Math.max(psum(s.eq.L).length, psum(s.eq.R).length)));

const picked = new Map<Level, string[]>();
/** そのレベルで、辺が長い問題を選ぶ（種を決めた乱数で作るので、毎回同じ問題になる） */
function pick(lv: Level): string[] {
  const got = picked.get(lv);
  if (got) return got;
  const g = makeGenerator(makeRng(20261208 + lv));
  const w = new Map<string, number>();
  for (let i = 0; i < PER_LEVEL; i++) {
    const p = g.generate(lv);
    w.set(encodeEquation(p.eq), widest(p));
  }
  const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, TAKE).map(([c]) => c);
  const list = [...new Set([...(KNOWN[lv] ?? []), ...top])];
  picked.set(lv, list);
  return list;
}

for (const lv of [1, 2, 3, 4] as Level[]) {
  for (const width of WIDTHS) {
    test(`はみ出し：Lv${lv}・幅 ${width}px`, async ({ page }) => {
      const errs = watchErrors(page);
      await page.setViewportSize({ width, height: 800 });
      const bad: string[] = [];
      let fontChecked = false;
      for (const code of pick(lv)) {
        await page.goto(`/equation/?q=${code}&lv=${lv}`);
        await fontsReady(page);
        if (!fontChecked) {
          /* 式の文字（Noto Serif）が本当に読みこまれていること。代わりの文字で測っても意味がない。 */
          const loaded = await page.evaluate(() => [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Noto Serif' && f.status === 'loaded'));
          expect(loaded, '式の文字（Noto Serif）が読みこまれていない').toBe(true);
          fontChecked = true;
        }
        await advanceToEnd(page);
        for (const mode of ['色つき', '途中式だけ']) {
          if (mode === '途中式だけ') await page.click('#d-plain');
          const m = await measureBoxes(page);
          for (const b of m.boxes) {
            if (b.fs < MIN_FS || b.over > TOL || b.outRight > TOL)
              bad.push(`${code}（${mode}）${b.i === 0 ? '問題の欄' : b.i + '行目'}：文字 ${b.fs}px、はみ出し ${b.over}px、画面の外 ${b.outRight}px「${b.text}」`);
          }
          if (m.docOver > 0) bad.push(`${code}（${mode}）横スクロール ${m.docOver}px`);
        }
      }
      expect(bad, `はみ出した式（${bad.length} か所）`).toEqual([]);
      expect(errs, 'コンソールのエラー').toEqual([]);
    });
  }
}
