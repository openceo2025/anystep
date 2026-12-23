/* 写真の道具（shot.ts・figs.ts）が使う、自分だけの開発サーバー。
 *
 * いつもの開発サーバー（8123）を使うと、写真をとっている間に、だれかがファイルを直すたびにページが読みなおされて、
 * とちゅうで落ちる。そこで、道具ごとに、見張りも読みなおしもしないサーバーを、あいているポートで動かす。
 * BASE（環境変数）を書けば、そのサーバーを使う。 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

export async function serve(): Promise<{ base: string; close: () => Promise<void> }> {
  if (process.env.BASE) return { base: process.env.BASE, close: async () => undefined };
  const cacheDir = mkdtempSync(join(tmpdir(), 'anystep-vite-'));
  const s = await createServer({
    root: join(import.meta.dirname, '..'),
    logLevel: 'error',
    cacheDir,
    optimizeDeps: { noDiscovery: true, include: [] },
    /* 20000番台から、あいている所をさがす（同時にいくつも動かせるように） */
    server: { port: 20000 + Math.floor(Math.random() * 20000), strictPort: false, hmr: false, ws: false, watch: null },
  });
  await s.listen();
  const at = s.httpServer!.address();
  const port = typeof at === 'object' && at ? at.port : 0;
  return {
    base: `http://localhost:${port}`,
    close: async () => {
      await s.close();
      rmSync(cacheDir, { recursive: true, force: true });
    },
  };
}
