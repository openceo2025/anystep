/* 共有リンクのコードを、いまの形で固定する道具。
 *
 *   node scripts/freeze.ts          まだ表に無い型の例を、足す（前からある行は、変えない・消さない）
 *   node scripts/freeze.ts --dry    足す数を見るだけ
 *
 * LINE などで人に送ったリンクは、いつまでも同じ問題に開かなければいけない。型の欄の順番を入れかえたり、名前を変えたりすると、
 * 前のリンクが、別の問題に開いたり、開かなくなったりする。そうなっていないかを、単元ごとのテスト（tests/theme-kit.ts の checkTheme）が、この表で確かめる。
 * 型を足したら動かす。方程式STEP のコードは、べつの表（tests/data/frozen-codes.ts）にある。 */
import { writeFileSync } from 'node:fs';
import { READY } from '../src/catalog.ts';
import { encodeVals } from '../src/kit/codec.ts';
import type { Theme } from '../src/kit/theme.ts';
import { FROZEN, FROZEN_FILE, gist, type Frozen } from '../tests/frozen-gist.ts';

let add = 0;
const out: Frozen = { ...FROZEN };
for (const { id } of READY) {
  if (id === 'equation') continue;
  const { theme } = (await import(`../src/steps/${id}/theme.ts`)) as { theme: Theme<unknown> };
  const row = { ...(FROZEN[id] ?? {}) };
  for (const k of theme.kinds)
    for (const ex of k.ex) {
      const code = encodeVals(ex);
      if (code in row) continue;
      row[code] = gist(theme, ex);
      add++;
    }
  out[id] = row;
}
if (!process.argv.includes('--dry')) writeFileSync(FROZEN_FILE, `${JSON.stringify(out, null, 1)}\n`);
console.log(`足したコード ${add}、全部で ${Object.values(out).reduce((s, r) => s + Object.keys(r).length, 0)}`);
