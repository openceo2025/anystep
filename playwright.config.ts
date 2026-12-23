import { defineConfig } from '@playwright/test';

/* ブラウザで動かして確かめるテスト（e2e）。
 * ビルドしたもの（dist/）を開く。公開するのはビルドしたものなので、それをそのまま確かめたい。
 * ポートは 8125。開発サーバー（8123）や、いつもの preview（8124）を動かしたままでも、ぶつからないように。 */
const PORT = 8125;

export default defineConfig({
  testDir: 'e2e',
  /* Playwright は、はじめにこのフォルダを空にする。scripts/shot.ts などの写真（test-results/shots/）を消さないように分ける */
  outputDir: 'test-results/e2e',
  /* はみ出しのテストは1本で50問を開くので、長めにする */
  timeout: 180_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'ja-JP',
    /* 失敗したときだけ、あとで見られる記録を残す */
    trace: 'retain-on-failure',
  },
  webServer: {
    /* Vite は、同じフォルダで preview を2つ動かすのを止める。いつもの preview（8124）が動いていても e2e を回せるよう、--bypass-lock をつける。 */
    command: `npm run build && npx vite preview --port ${PORT} --strictPort --bypass-lock`,
    url: `http://localhost:${PORT}/equation/`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
