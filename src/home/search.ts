/* 単元をさがす。画面には依存しない（テストは tests/home.test.ts）。
 *
 * 名前だけでなく、用語（「移項」「円周角」など）でも、読みがな（「いこう」）でも見つかるようにする。
 * スマホでは、漢字に変える前のひらがなのうちから入力の知らせが来るので、読みがなで引けると、打っている途中から答えが出る。 */
import { AREAS, READY, type ThemeInfo } from '../catalog.ts';
import { YOMI } from './yomi.ts';

export interface Hit {
  t: ThemeInfo;
  /** 用語で見つかったとき、その用語 */
  word?: string;
}

/** 書き方のちがい（全角・半角、カタカナ・ひらがな、大文字・小文字、すきま）をならす */
export const norm = (s: string): string =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s・、。,.「」『』（）()〜~\-−‐ー]/g, '');

interface Key {
  s: string;
  /** 1 名前、2 用語、3 そのほか（説明・レベルの名前・章・領域） */
  rank: 1 | 2 | 3;
  word?: string;
}
/** ことばを、書いたとおりと読みがなの2つで引けるようにする */
const both = (w: string, rank: Key['rank'], word?: string): Key[] => {
  const y = YOMI[w];
  return [w, ...(y ? y.split(' ') : [])].map((s) => ({ s: norm(s), rank, ...(word ? { word } : {}) }));
};
const keysOf = (t: ThemeInfo): Key[] => [
  ...both(t.name, 1),
  { s: norm(t.step), rank: 1 },
  ...t.words.flatMap((w) => both(w, 2, w)),
  ...both(t.unit, 3),
  ...[t.desc, AREAS[t.area].name, `中${t.grade}`, `中学${t.grade}年`, ...t.levels.flatMap((l) => [l.name, l.sub])].map((s): Key => ({ s: norm(s), rank: 3 })),
];

export function makeFind(list: readonly ThemeInfo[] = READY): (q: string) => Hit[] {
  const all = list.map((t) => ({ t, keys: keysOf(t) }));
  /** 1つのことばの点数。はじめから合うものを、途中で合うものより上にする */
  const one = (keys: readonly Key[], q: string): { p: number; word?: string } => {
    let best: { p: number; word?: string } = { p: 0 };
    for (const k of keys) {
      const i = k.s.indexOf(q);
      if (i < 0) continue;
/* ぴったり同じ ＞ 先頭から合う ＞ 途中で合う。
       * ひらがな2〜3字が途中で合うのは、たいてい偶然（「いこう」が「へいこう」に合うなど）なので、下げる */
      const same = k.s === q,
        head = i === 0,
        luck = !same && !head && q.length <= 3 && /^[ぁ-ん]+$/.test(q);
      const p = (4 - k.rank) * 100 + (same ? 230 : head ? 60 : 0) - (luck ? 170 : 0) - Math.min(20, k.s.length - q.length) + 200;
      if (p > best.p) best = { p, ...(k.word ? { word: k.word } : {}) };
    }
    return best;
  };
  return (q) => {
    const parts = q.split(/[\s　]+/).map(norm).filter(Boolean);
    if (!parts.length) return [];
    return all
      .map(({ t, keys }) => {
        const r = parts.map((x) => one(keys, x));
        return { t, r, p: r.some((x) => !x.p) ? 0 : r.reduce((s, x) => s + x.p, 0) };
      })
      .filter((x) => x.p > 0)
      .sort((a, b) => b.p - a.p)
      .map(({ t, r }): Hit => {
        const w = r.find((x) => x.word)?.word;
        return w && !norm(t.name).includes(norm(w)) ? { t, word: w } : { t };
      });
  };
}
