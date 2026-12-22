/* カタログと、単元のファイルが合っているか。
 * 単元の中身は、それぞれの tests/themes/<id>.test.ts で調べる（ファイルを分けると、並行して速く終わる）。 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { AREAS, MAKING, READY, THEMES } from '../src/catalog.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test('カタログ：id が重ならず、前提の単元があり、レベルが4つある', () => {
  const ids = THEMES.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, 'id が重なっている');
  for (const t of THEMES) {
    assert.match(t.id, /^[a-z][a-z0-9]*$/, `${t.id}：id は英小文字と数字だけ`);
    assert.ok(AREAS[t.area], `${t.id}：領域が無い`);
    assert.equal(t.levels.length, 4, `${t.id}：レベルは4つ`);
    for (const p of t.pre) assert.ok(ids.includes(p), `${t.id} の前提「${p}」が無い`);
    assert.ok([...t.desc].length <= 30, `${t.id}：一言が長い（${[...t.desc].length}字）`);
    assert.ok([...t.about].length <= 120, `${t.id}：説明が長い（${[...t.about].length}字）`);
    for (const l of t.levels) assert.ok([...l.name].length <= 14 && [...l.sub].length <= 20, `${t.id} の「${l.name}」「${l.sub}」が長い`);
  }
});

test('カタログの単元には、ファイルとテストがある', () => {
  for (const id of MAKING) assert.ok(THEMES.some((t) => t.id === id), `作っている途中の「${id}」が、カタログに無い`);
  for (const t of READY) {
    const dir = join(ROOT, 'src', 'steps', t.id);
    assert.ok(existsSync(join(dir, 'main.ts')), `${t.id}：main.ts が無い`);
    if (t.id === 'equation') continue;
    assert.ok(existsSync(join(dir, 'theme.ts')), `${t.id}：theme.ts が無い`);
    assert.ok(existsSync(join(ROOT, 'tests', 'themes', `${t.id}.test.ts`)), `${t.id}：tests/themes/${t.id}.test.ts が無い`);
  }
  for (const d of readdirSync(join(ROOT, 'src', 'steps'))) assert.ok(THEMES.some((t) => t.id === d), `src/steps/${d} が、カタログに無い`);
});

test('単元のソースに、画面に出してはいけない書き方が無い', () => {
  for (const t of READY) {
    if (t.id === 'equation') continue;
    const dir = join(ROOT, 'src', 'steps', t.id);
    for (const f of readdirSync(dir, { recursive: true }) as string[]) {
      if (!f.endsWith('.ts')) continue;
      const s = readFileSync(join(dir, f), 'utf8');
      assert.ok(!/塾|教科書準拠/.test(s), `${t.id}/${f}：「塾の代わり」「教科書準拠」とは書かない`);
      assert.ok(!/innerHTML|document\.|window\./.test(s), `${t.id}/${f}：画面にさわらない`);
    }
  }
});
