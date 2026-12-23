/* import の向きを確かめる（PHASE1.md 3.3）。
 *
 *   - シェル（src/shell/）は、ステップ（src/steps/）を読まない。ステップをふやしても、シェルを直さずにすむように。
 *   - エンジン（各ステップの ui/ と main.ts 以外のファイル、src/math/・src/figure/・src/kit/）は、画面のファイルを読まない。
 *     Node のテストでそのまま動かすため（画面のファイルは document などにさわる）。
 *   - ステップどうしは読まない。共通に使うものは src/core/・src/math/・src/figure/・src/kit/ に置く。
 *   - ホーム（src/home/）は、ステップを読まない（どの単元の中身も読みこまず、軽くしておくため）。 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SRC = join(ROOT, 'src');

/** 画面にさわる src/core/ のファイル（エンジンからは読まない） */
const CORE_UI = ['dom', 'anim', 'nav', 'share', 'icons', 'metrics'].map((n) => `core/${n}.ts`);

function listTs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    if (d.isDirectory()) return listTs(p);
    return d.name.endsWith('.ts') ? [p] : [];
  });
}

/** src からの相対パス（/ 区切り） */
const rel = (p: string): string => relative(SRC, p).split('\\').join('/');

/** そのファイルが import しているファイル（src からの相対パス）。型だけの import もふくめる */
function importsOf(file: string): string[] {
  const src = readFileSync(file, 'utf8');
  const out: string[] = [];
  for (const m of src.matchAll(/^\s*(?:import|export)\b[^'"]*?from\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm)) {
    const spec = m[1] ?? m[2];
    if (!spec.startsWith('.')) continue;
    const target = resolve(dirname(file), spec);
    assert.ok(existsSync(target), `${rel(file)} の import 先が無い：${spec}`);
    out.push(rel(target));
  }
  return out;
}

/** エンジンのファイルか（画面のファイルでないか）。図のデータ（figure/）と単元のキット（kit/）も、画面なしで動く */
const isEngine = (f: string): boolean => /^(math|figure|kit)\//.test(f) || (/^steps\/[^/]+\//.test(f) && !/^steps\/[^/]+\/(ui\/|main\.ts$)/.test(f));
const stepOf = (f: string): string | null => f.match(/^steps\/([^/]+)\//)?.[1] ?? null;

test('import の向き：シェルはステップを読まない、エンジンは画面を読まない、ステップどうしは読まない', () => {
  const bad: string[] = [];
  const files = listTs(SRC);
  assert.ok(files.length > 20, 'ソースが見つからない');
  for (const file of files) {
    const f = rel(file);
    for (const to of importsOf(file)) {
      if (/^(shell|home)\//.test(f) && to.startsWith('steps/')) bad.push(`${f} → ${to}（シェルやホームがステップを読んでいる）`);
      if (isEngine(f) && (to.startsWith('shell/') || CORE_UI.includes(to) || /^steps\/[^/]+\/ui\//.test(to)))
        bad.push(`${f} → ${to}（エンジンが画面のファイルを読んでいる）`);
      const a = stepOf(f),
        b = stepOf(to);
      if (a && b && a !== b) bad.push(`${f} → ${to}（ステップどうし）`);
    }
  }
  assert.deepEqual(bad, []);
});

/* Windows では、con.ts や aux.ts のような名前のファイルを、git が取り出せない（装置の名前としてとってあるため） */
test('Windows で使えない名前のファイルが無い', () => {
  const bad = ['src', 'tests', 'scripts', 'e2e', 'docs']
    .filter((d) => existsSync(join(ROOT, d)))
    .flatMap((d) => (readdirSync(join(ROOT, d), { recursive: true }) as string[]).map((p) => d + '/' + p.split('\\').join('/')))
    .filter((p) => /(^|\/)(con|prn|aux|nul|com\d|lpt\d)(\.[^/]*)?$/i.test(p));
  assert.deepEqual(bad, []);
});
