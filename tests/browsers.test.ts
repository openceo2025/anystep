/* 古めのスマホでも動くか。中学生は、おさがりの iPhone（iOS 15 で止まるものもある）を使っていることが多い。
 * 1か所でも読めない書き方があると、その端末ではページ全体が動かなくなる。書いた人は気づけないので、機械で見つける。
 * 目安は Safari 15.6（iOS 15 の最後）。Vite は新しい「文」は直してくれるが、正規表現と、新しい関数は直さない。 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const SRC = join(import.meta.dirname, '..', 'src');
const files = readdirSync(SRC, { recursive: true })
  .map(String)
  .filter((f) => /\.(ts|css)$/.test(f));
/** 注釈を消す（わけを書いた文の中に、その書き方が出てくるため） */
const code = (f: string): string =>
  readFileSync(join(SRC, f), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/^\s*\/\/.*$/gm, '');
const NG: readonly { name: string; re: RegExp; css?: boolean }[] = [
  { name: '正規表現の後読み（Safari 16.4 から）', re: /\(\?<[=!]/ },
  { name: '正規表現の v（Safari 17 から）', re: /\/[dgimsuy]*v[dgimsuy]*[;,.)\s]/ },
  { name: 'toSorted・toReversed・toSpliced（Safari 16 から）', re: /\.(?:toSorted|toReversed|toSpliced)\(/ },
  { name: 'groupBy・fromAsync・withResolvers（Safari 17.4 から）', re: /\b(?:Object|Map)\.groupBy\(|Array\.fromAsync\(|Promise\.withResolvers\(/ },
  { name: 'Set の集合の計算（Safari 17 から）', re: /\.(?:symmetricDifference|isSubsetOf|isSupersetOf|isDisjointFrom)\(/ },
  { name: 'くり返しの道具（iterator helpers。Safari 18.4 から）', re: /\.(?:values|keys|entries)\(\)\s*\.(?:map|filter|some|every|find|reduce|toArray|take|drop|flatMap|forEach)\(|matchAll\([^)]*\)\s*\.(?:map|filter|toArray|some)\(/ },
  { name: 'クラスの static {…}（Safari 16.4 から）', re: /\bstatic\s*\{/ },
  { name: 'requestIdleCallback・checkVisibility・startViewTransition', re: /\b(?:requestIdleCallback|checkVisibility|startViewTransition)\(/ },
  { name: 'CSS の入れ子（Safari 16.5 から）', re: /^\s*&/m, css: true },
  { name: '@media (width >= …) の形（Safari 16.4 から）', re: /@media[^{]*[<>]=?/, css: true },
  { name: 'cqw・lh などの単位（Safari 16・16.4 から）', re: /[0-9.](?:cq[whib]|cqmin|cqmax|r?lh)\b/, css: true },
];

test('古めのスマホ（Safari 15.6）で読めない書き方が、どこにも無い', () => {
  const bad: string[] = [];
  for (const f of files) {
    const s = code(f);
    for (const { name, re, css } of NG) {
      if (!!css !== f.endsWith('.css')) continue;
      const m = re.exec(s);
      if (m) bad.push(`${f}:${s.slice(0, m.index).split('\n').length}　${name}：${m[0].trim()}`);
    }
    /* var() を入れた color-mix は、使えないブラウザで、前に書いた色まで消す。@supports の中だけで使う */
    if (f.endsWith('.css') && /color-mix/.test(s.replace(/@supports[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, ''))) bad.push(`${f}　color-mix は @supports の中だけで使う`);
  }
  assert.deepEqual(bad, []);
});
