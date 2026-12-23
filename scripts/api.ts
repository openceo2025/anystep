/* 共通部品の「使い方だけ」を、短い文書にして書き出す道具。
 *
 *   node scripts/api.ts            test-results/api/ に書き出して、できたファイルの一覧を出す
 *
 * 単元を作る人は、部品のソース（ぜんぶで 1MB くらい）のかわりに、これを読む。
 *   core.txt               どの単元でも使うもの（Theme の形・Builder・記法・図の部品・数の計算）。はじめに1回読む
 *   kit.<名前>.txt など     そのほかの部品。使うものだけ読む
 * 中身は、ファイルの先頭の説明 ＋ 書き出している関数・型の形（tsc が作る .d.ts）。いつも今のソースから作るので、古くならない。 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..'),
  out = join(root, 'test-results', 'api'),
  tmp = join(tmpdir(), `anystep-api-${process.pid}`);

/** どの単元でも使うもの。読む順にならべる */
const CORE = ['kit/theme', 'kit/build', 'kit/line', 'math/m', 'math/num', 'kit/vals', 'kit/rng', 'core/rational', 'figure/scene', 'figure/chart', 'figure/geom', 'kit/arith', 'kit/algebra'];
/** ほかの部品の中で使うだけなので、書き出さないもの */
const SKIP = ['kit/lint', 'kit/codec', 'core/step'];

const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc');
try {
  execFileSync(process.execPath, [tsc, '-p', root, '--noEmit', 'false', '--declaration', '--emitDeclarationOnly', '--outDir', tmp], { stdio: 'pipe' });
} catch {
  /* 書きかけのファイルがあって、型のエラーが出ても、.d.ts は作られる */
}

/** ファイルの先頭の説明（はじめの 1つめのコメント） */
const head = (name: string): string => {
  const s = readFileSync(join(root, 'src', `${name}.ts`), 'utf8');
  return s.startsWith('/*') ? s.slice(0, s.indexOf('*/') + 2) : '';
};
/** .d.ts から、読むのにいらない所をけずる */
const body = (name: string): string => {
  const f = join(tmp, 'src', `${name}.d.ts`);
  if (!existsSync(f)) return '（まだ形を取り出せない。ソースを見る）';
  return readFileSync(f, 'utf8')
    .replace(/^import [^;]*;\n/gm, '')
    .replace(/^export \{\};\n/gm, '')
    /* 部品の中だけで使う名前。形の説明に出てくるので残すが、import できないことを書いておく */
    .replace(/^declare /gm, '/* 内部（import できない） */ ')
    .replace(/^export declare /gm, '')
    .replace(/^export (?=(interface|type|const|function|class) )/gm, '')
    .replace(/^    (private|protected) [^\n]*\n/gm, '');
};
const doc = (name: string): string => `\n━━━━ src/${name}.ts ━━━━\n${head(name)}\n${body(name)}`;

/** 読んでいる人がいても、書きかけの中身が見えないように、書いてから名前を変える */
const save = (name: string, s: string): void => {
  const f = join(out, name),
    t = `${f}.${process.pid}`;
  writeFileSync(t, s);
  renameSync(t, f);
  console.log(`${String(Math.round(Buffer.byteLength(s) / 1024)).padStart(4)}KB  test-results/api/${name}`);
};

mkdirSync(out, { recursive: true });
save('core.txt', CORE.map(doc).join('\n'));
for (const dir of ['kit', 'figure', 'math'])
  for (const f of readdirSync(join(root, 'src', dir)).sort()) {
    const name = `${dir}/${f.slice(0, -3)}`;
    if (!f.endsWith('.ts') || CORE.includes(name) || SKIP.includes(name)) continue;
    save(`${dir}.${f.slice(0, -3)}.txt`, doc(name));
  }
rmSync(tmp, { recursive: true, force: true });
