/* 文言の棚卸し：旧版の画面に出ていた日本語が、新しいソースのどこかに残っているかを確かめる。
 * 移植のときに、ボタンの文字や説明の一部を落としていないかを見つけるための試験。
 * 意図して変えた文言は、下の CHANGED に理由つきで書く。 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { stepPage } from '../scripts/pages.ts';
import { themeOf } from '../src/catalog.ts';
import { legacySource } from './helpers.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** 旧版にあって、新しいソースから意図して消した文言（→ 理由） */
const CHANGED: Record<string, string> = {
  方程式ステップ: 'ブランド名を「〇〇STEP」にした（2026-12-08 ユーザーの決定）。いまは「方程式STEP」',
};

/** かな・漢字が2文字以上つづく所（記号やスペースで区切る） */
const RUNS = /[ぁ-ゖァ-ヺー々一-鿿]{2,}/g;

function listFiles(dir: string, ext: RegExp): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    if (d.isDirectory()) return listFiles(p, ext);
    return ext.test(d.name) ? [p] : [];
  });
}

/** 旧版の、画面に出る文字が入っている部分（<script> と、</style> から <script> までのマークアップ）。
 * 旧版は <html> や <body> の無い断片なので、<style> のあとをマークアップとみなす。コメントは除く。 */
function legacyTexts(): Set<string> {
  const src = legacySource();
  const script = src.match(/<script>([\s\S]*?)<\/script>/)![1];
  const body = src.match(/<\/style>([\s\S]*?)<script>/)![1];
  const code = script.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\'"`])\/\/.*$/gm, '$1');
  const html = body.replace(/<!--[\s\S]*?-->/g, '');
  return new Set([...(code + '\n' + html).matchAll(RUNS)].map((m) => m[0]));
}

/** 新しいソース（src の .ts と、ページの HTML）を1つの文字列にしたもの */
function newSource(): string {
  const files = listFiles(join(ROOT, 'src'), /\.ts$/);
  return [...files.map((f) => readFileSync(f, 'utf8')), stepPage(themeOf('equation')!)].join('\n').replace(/<wbr>/g, '');
}

test('文言の棚卸し：旧版の文言は、新しいソースのどこかにある（変えたものは CHANGED に理由つき）', () => {
  const now = newSource();
  const old = legacyTexts();
  assert.ok(old.size > 100, `旧版から取り出せた文言が少なすぎる (${old.size})`);
  const missing = [...old].filter((s) => !now.includes(s) && !(s in CHANGED));
  assert.deepEqual(missing, [], '新しいソースに見つからない旧版の文言（移植もれか、意図した変更なら CHANGED に書く）');
  const stale = Object.keys(CHANGED).filter((s) => now.includes(s) || !old.has(s));
  assert.deepEqual(stale, [], 'CHANGED に書いてあるのに、もう当てはまらないもの');
});
