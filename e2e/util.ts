/* e2e テストで共通に使うもの */
import type { Page } from '@playwright/test';

/** コンソールのエラーと、ページの中で起きた例外を集める（あとで「1つも無い」ことを確かめる） */
export function watchErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errs.push(m.text());
  });
  page.on('pageerror', (e) => errs.push(String(e)));
  return errs;
}

/** 文字（フォント）の読みこみを待つ。式の幅は文字の形で変わるので、測る前に待つ。 */
export async function fontsReady(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
}

/** 「1つすすむ」を、答えが出るまで押しつづける。押した回数を返す。
 * 動いている間、このボタンは「とばす」になる（data-skip）。とばすと動きを確かめられないので、終わるのを待って押す。 */
export async function advanceToEnd(page: Page, limitMs = 30_000): Promise<number> {
  return page.evaluate(async (limit) => {
    const nx = document.getElementById('c-next') as HTMLButtonElement;
    const done = document.getElementById('done')!;
    const t0 = performance.now();
    let clicks = 0;
    while (performance.now() - t0 < limit) {
      if (done.textContent!.trim()) return clicks;
      if (!nx.disabled && !nx.hasAttribute('data-skip')) {
        nx.click();
        clicks++;
      }
      await new Promise((r) => setTimeout(r, 5));
    }
    throw new Error(`最後まで進めなかった（${clicks} 回押した）`);
  }, limitMs);
}

/** 1つの式の欄（.eqbox）を測った結果 */
export interface BoxFit {
  /** 何番目の欄か（0 = 問題の欄、1から = 途中式の行） */
  i: number;
  /** 文字の大きさ（px） */
  fs: number;
  /** 左辺・右辺の中身が、辺の枠からはみ出した幅（px）。0 なら収まっている */
  over: number;
  /** 欄の右の端が、画面の右の端をこえた幅（px） */
  outRight: number;
  text: string;
}

/** 問題の欄と、途中式のすべての行を測る。測り方は、画面の fitBox（src/steps/equation/ui/view.ts）と同じ。 */
export async function measureBoxes(page: Page): Promise<{ boxes: BoxFit[]; docOver: number }> {
  return page.evaluate(() => {
    const boxes = [document.getElementById('sv-prob')!, ...document.querySelectorAll<HTMLElement>('#steps .eqbox')];
    const out = boxes.map((box, i) => {
      let over = 0;
      box.querySelectorAll<HTMLElement>('.eq > .side').forEach((sd) => {
        const k = sd.children;
        if (!k.length) return;
        const r = sd.getBoundingClientRect(),
          a = k[0].getBoundingClientRect(),
          z = k[k.length - 1].getBoundingClientRect();
        over = Math.max(over, r.left - a.left, z.right - r.right);
      });
      return {
        i,
        fs: parseFloat(getComputedStyle(box).fontSize),
        over: Math.round(over * 10) / 10,
        outRight: Math.round((box.getBoundingClientRect().right - document.documentElement.clientWidth) * 10) / 10,
        text: (box.textContent ?? '').replace(/\s+/g, ' ').trim(),
      };
    });
    const de = document.documentElement;
    return { boxes: out, docOver: de.scrollWidth - de.clientWidth };
  });
}
