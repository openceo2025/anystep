/* ホームの「問題の型でさがす」（src/home/kinds.ts）に使う、型の一覧を作る。
 *
 * 各単元の theme.ts を Node でそのまま読んで、型の名前と説明と、問題文に出てくる言葉だけを取り出す。
 * ビルドのたびに作るので、単元の型をふやしたときに、一覧を直しわすれることがない（scripts/pages.ts が virtual:kinds として渡す）。 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { READY, type ThemeInfo } from '../src/catalog.ts';
import type { KindIndex, KindRow } from '../src/home/kinds.ts';
import type { Kind, Theme } from '../src/kit/theme.ts';
import { richText } from '../src/math/m.ts';

const STEPS = fileURLToPath(new URL('../src/steps/', import.meta.url));

/** 問題文から、欄の印と、式だけの所と、記号をとって、言葉だけにする */
function wordsOf(k: Kind): string {
  const say = richText(k.form.replace(/\$[^$]*\$/g, ' ').replace(/\{(\d+|[a-z])\}/g, ' '));
  const opts = (k.o ?? []).flatMap((o) => o.items.map((x) => x.t));
  const all = [say, ...opts].join(' ').split(/[^ぁ-んァ-ヶー一-龠々]+/);
  /* 1字だけの切れはし（「の」「を」など）と、同じ言葉は、いらない */
  return [...new Set(all.filter((w) => w.length > 1 || /[一-龠]/.test(w)))].join(' ');
}
const rowOf = (k: Kind): KindRow => [k.k, richText(k.name), k.group ?? '', richText(k.sub ?? ''), wordsOf(k)];

export async function kindIndex(list: readonly ThemeInfo[] = READY): Promise<KindIndex> {
  const rows = await Promise.all(
    list.map(async (t): Promise<[string, KindRow[]]> => {
      /* 方程式STEP は、左辺と右辺を打つ画面が1つだけ（キットを使っていない） */
      if (t.id === 'equation') return [t.id, [['', '一次方程式を解く', '', '左辺と右辺を打つ', 'かっこ 分数 小数 等式']]];
      const f = resolve(STEPS, t.id, 'theme.ts');
      if (!existsSync(f)) return [t.id, []];
      const { theme } = (await import(pathToFileURL(f).href)) as { theme: Theme };
      const ks = theme.kinds.map(rowOf);
      return [t.id, ks.length > 1 ? ks : ks.map(([, , ...r]) => ['', `${t.name}の問題を入れる`, ...r] as const)];
    }),
  );
  return Object.fromEntries(rows.filter(([, r]) => r.length));
}
