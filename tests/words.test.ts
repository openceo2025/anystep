/* 言葉の書き方が、単元によってゆれていないか。
 * 「全部」と「ぜんぶ」、「外側」と「外がわ」のようにばらばらだと、同じことを言っているのか、読む子がまよう。
 * たくさんの単元を書くと、かならずゆれるので、機械で見る。そろえ方の一覧は docs/AUTHORING.md の「4. 式と文の書き方」。
 * 方程式STEP（src/steps/equation）は、旧版と1文字まで同じにしているので、見ない。 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

const SRC = join(import.meta.dirname, '..', 'src');
const files = readdirSync(SRC, { recursive: true })
  .map((f) => String(f).replaceAll('\\', '/'))
  /* 検索のための言いかえの表（読みがななど）は、ひらがなの言葉を持っているので、見ない */
  .filter((f) => f.endsWith('.ts') && !f.startsWith('steps/equation/') && f !== 'home/yomi.ts' && f !== 'home/kinds.ts');

const NG: readonly { use: string; re: RegExp }[] = [
  { use: '分かる', re: /わか(?=[るりっれら])/ },
  { use: '最後', re: /さいご/ },
  { use: '途中', re: /とちゅう/ },
  { use: '全部', re: /ぜんぶ/ },
  { use: '全体', re: /ぜんたい/ },
  { use: 'まん中', re: /真ん中|まんなか/ },
  { use: '距離', re: /きょり/ },
  { use: '散らばり', re: /ちらば[らりるっれ]/ },
  { use: '向かい合う', re: /(?:むか|向か)いあ[いうっわ]|向い合/ },
  { use: '調べる', re: /しらべ/ },
  /* 見出しの「たしかめ」（名詞）は、ひらがなのままでよい */
  { use: '確かめる', re: /たしかめ[るてたよられ]/ },
  { use: '直す（見直す・やり直す）', re: /(?:見|やり|書き|考え|読み|えらび)なお[しすそせさ]|[にを]なお[すそ]/ },
  { use: '外側・内側・両側（〜側）', re: /(?:[外内両左右上下片反対裏表]|向こう)がわ(?![かりるれけっ])/ },
  { use: '残り・残る・残す', re: /のこ(?:り|る|っ[てた])/ },
  { use: '当てはまる', re: /あては[めま]/ },
  { use: 'くらべる', re: /比べ/ },
  { use: 'ならべる', re: /並べ/ },
  { use: '個（1個分・何個）', re: /[0-9何]こ(?=[、。分がをはにでもず])/ },
  { use: 'マス（方眼。動詞の「〜ます」とまぎれるので、カタカナ）', re: /[0-9$}何の]ます(?=目|分|[、。のはがをにで`'」]|だけ|ずつ)/ },
];

test('同じ言葉は、どの単元でも同じ書き方にする', () => {
  const bad: string[] = [];
  for (const f of files) {
    /* 注釈（わけを書いた文）は、画面に出ないので見ない */
    const s = readFileSync(join(SRC, f), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
      .replace(/^\s*\/\/.*$/gm, '')
      /* 検索の言葉（カタログの words） */
      .replace(/^\s*words: \[.*$/gm, '');
    for (const { use, re } of NG) {
      const m = re.exec(s);
      if (m) bad.push(`${f}:${s.slice(0, m.index).split('\n').length}　「${m[0]}」→ ${use}`);
    }
  }
  assert.deepEqual(bad, []);
});
