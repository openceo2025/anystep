/* 「問題の型」をさがす。画面には依存しない（テストは tests/home.test.ts）。
 *
 * 宿題の問題を解きたい人は、それが何の単元かを知らないことが多い。「食塩水」「円錐の展開図」のような、
 * 問題に出てくる言葉から、数を入れる画面（/<単元>/?s=input&k=型）へ、まっすぐ行けるようにする。
 *
 * 型の一覧は、各単元の theme.ts から scripts/kinds.ts が作る。ホームは単元の中身を読みこまないので、
 * 名前と説明だけの軽い一覧にして、さがしはじめたときに読む（virtual:kinds）。 */
import { THEMES, type ThemeInfo } from '../catalog.ts';
import { norm } from './search.ts';
import { YOMI } from './yomi.ts';

/** 1つの型：[k, 名前, 似た型の見出し, 説明, 問題文の言葉]。k が空のものは、型が1つだけの単元 */
export type KindRow = readonly [k: string, name: string, group: string, sub: string, words: string];
/** 単元の id → 型の一覧 */
export type KindIndex = Readonly<Record<string, readonly KindRow[]>>;

export interface KindHit {
  t: ThemeInfo;
  k: string;
  name: string;
  sub: string;
}

/* 型の名前や問題文によく出る言葉のうち、単元の用語（yomi.ts）に無いものの読み */
const MORE: Record<string, string> = {
  代金: 'だいきん', 値段: 'ねだん', 貯金: 'ちょきん', 残り: 'のこり', 追い: 'おい', 出会: 'であ', 池: 'いけ', 往復: 'おうふく', 平均: 'へいきん',
  行き: 'いき', 帰り: 'かえり', 歩: 'ある', 走: 'はし', 時計: 'とけい', 針: 'はり', 水: 'みず', 深さ: 'ふかさ', 仕事: 'しごと', 人数: 'にんずう', 年齢: 'ねんれい',
  長方形: 'ちょうほうけい', 正方形: 'せいほうけい', 台形: 'だいけい', 図形: 'ずけい', 長さ: 'ながさ', 高さ: 'たかさ', 重さ: 'おもさ', 円: 'えん', 点: 'てん', 動く: 'うごく',
  折: 'お', 紙: 'かみ', 式: 'しき', 数: 'かず', 解く: 'とく', 求める: 'もとめる', 計算: 'けいさん', 答え: 'こたえ', 問題: 'もんだい', 表: 'ひょう', 図: 'ず',
  連続: 'れんぞく', 角: 'かく', 辺: 'へん', 位: 'くらい', 入れ: 'いれ', 出す: 'だす', 二等分: 'にとうぶん', 最短: 'さいたん', 影: 'かげ', 木: 'き', 山: 'やま', 船: 'ふね', 列車: 'れっしゃ', 電車: 'でんしゃ', 橋: 'はし',
};
const DICT: Record<string, string> = { ...Object.fromEntries(Object.entries(YOMI).map(([w, y]) => [w, y.split(' ')[0]])), ...MORE };
/* 長い言葉から先に置きかえる（「二等辺三角形」を「三角形」より先に） */
const WORDS = new RegExp(
  Object.keys(DICT)
    .filter((w) => /[一-龠]/.test(w))
    .sort((a, b) => b.length - a.length)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|'),
  'g',
);
/** 知っている漢字の言葉を、ひらがなにする（スマホでは、変換する前のひらがなで、入力の知らせが来るため） */
export const kana = (s: string): string => s.replace(WORDS, (w) => DICT[w]);

interface Key {
  s: string;
  /** 名前、見出しと説明、問題文の順に、点を高くする */
  p: number;
}
const keys = (s: string, p: number): Key[] => {
  const a = norm(s),
    b = norm(kana(s));
  return a === b ? [{ s: a, p }] : [{ s: a, p }, { s: b, p }];
};

export function makeKindFind(index: KindIndex, list: readonly ThemeInfo[] = THEMES): (q: string) => KindHit[] {
  const all = list.flatMap((t, i) =>
    (index[t.id] ?? []).map(([k, name, group, sub, words], j) => ({
      hit: { t, k, name, sub: sub || group },
      n: i * 100 + j,
      keys: [...keys(name, 300), ...keys(sub, 200), ...keys(group, 180), ...keys(words, 100), ...keys(t.name, 60)],
    })),
  );
  const one = (ks: readonly Key[], q: string): number => {
    let best = 0;
    for (const k of ks) {
      const at = k.s.indexOf(q);
      if (at < 0) continue;
      /* ひらがな1〜2字が途中で合うのは、たいてい偶然なので、数えない */
      if (at > 0 && q.length <= 2 && /^[ぁ-ん]+$/.test(q)) continue;
      best = Math.max(best, k.p + (k.s === q ? 60 : at === 0 ? 30 : 0));
    }
    return best;
  };
  return (q) => {
    const parts = q.split(/[\s　]+/).map(norm).filter(Boolean);
    if (!parts.length) return [];
    return all
      .map((x) => {
        const ps = parts.map((w) => one(x.keys, w));
        return { x, p: ps.some((v) => !v) ? 0 : ps.reduce((a, b) => a + b, 0) };
      })
      /* 単元の名前だけで合うものは、単元のほうに出るので、ここには出さない */
      .filter(({ p }) => p > 60 * parts.length + 60)
      .sort((a, b) => b.p - a.p || a.x.n - b.x.n)
      .map(({ x }) => x.hit);
  };
}
