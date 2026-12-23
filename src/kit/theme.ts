/* 単元（テーマ）の定義の型。1つの単元は、この形のものを1つ書けば、
 * 「見て学ぶ・やってみる・問題を入力・まとめ」のすべての画面で動く。画面には依存しない。
 *
 * 書き方の手引きは docs/AUTHORING.md。画面とつなぐのは src/shell/kit.ts（Theme → StepDef）。 */
import type { P2, Scene } from '../figure/scene.ts';
import type { Hint } from '../core/step.ts';
import type { Line } from './line.ts';
import type { Tools } from './rng.ts';
import type { Vals } from './vals.ts';

/* ---- 途中式 ---- */

/** 「なぜ？」の中身のひとまとまり */
export type WhyBlock =
  /** 式（1行か、何行か）。note は下の小さな説明（rich） */
  | { lines: Line | Line[]; note?: string }
  /** 文章（rich） */
  | { text: string }
  /** 動かない図 */
  | { fig: Scene; note?: string }
  /** 順に動く図（開いたときに動き、タップでもう一度） */
  | { play: Scene[]; note?: string; ms?: number };
export interface Why {
  /** 「なぜ符号が変わるの？」のような問いの形 */
  title: string;
  /** きまり（rich。1〜2文） */
  rule: string;
  blocks: WhyBlock[];
  /** 気をつけること・よくあるまちがい（rich） */
  warn?: string;
}

/** やってみるの、1つの問い。選択肢はどれも rich の記法（式は $…$） */
export interface Quiz {
  /** 問いかけ。省くと「次の行は、どれ？」 */
  q?: string;
  ok: string;
  /** まちがい（1〜3つ）。why は、えらんだ人に出す短い一言（責めない言い方で、なぜちがうか・どう考えるか） */
  ng: { a: string; why: string }[];
  /** 正しくえらべたときの一言（省ける） */
  good?: string;
}

/** 途中式の1つの状態（「こまかく」の1行） */
export interface KitState {
  g: number;
  label: string;
  /** その行の説明（rich） */
  desc: string;
  hint: Hint;
  mid?: boolean;
  /** 式や文。空なら、図だけが変わる行 */
  lines: Line[];
  /** この手のあとの図（無ければ、図の無い問題） */
  fig?: Scene;
  /** 前の図からの動きを自分で書くとき（回転など）。t = 0〜1 */
  tween?: (t: number) => Scene;
  /** 図が動く時間（ミリ秒） */
  ms?: number;
  why?: Why;
}
/** 「ふつう」で1行にまとめる、手のまとまり */
export interface KitGroup {
  label: string;
  /** 「いまの目的」に出す文 */
  goal: string;
  desc: string;
  /** やってみるの問い。無ければ、その行は自動で動く */
  quiz?: Quiz[];
}
export interface KitSolution {
  S: KitState[];
  G: KitGroup[];
  /** 完了カードの答え（rich） */
  answer: string;
  /** たしかめ（rich）。別のやり方で確かめる・もとの式に入れてみる など */
  check?: string;
  /** 終わったときの「いまの目的」の文 */
  doneGoal?: string;
}

/** 問題の欄に出すもの */
export interface Ask {
  /** 問題文（rich）。式だけの問題では省ける */
  text?: string;
  lines?: Line[];
}

/* ---- 入力 ---- */

/** 上の行のキー。数字・小数点・+ − × ÷ は、いつも下にある（ops で使えるものをしぼれる） */
export type FnKey = 'frac' | 'paren' | 'sq' | 'pow' | 'root' | 'x' | 'y' | 'z' | 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'h' | 'k' | 'l' | 'm' | 'n' | 'p' | 'q' | 'r' | 's' | 't' | 'u' | 'v' | 'w' | 'π' | ',' | ':' | '=';
export interface FieldDef {
  /** 欄の名前（読み上げ・エラー文にも使う） */
  name: string;
  /** 上の行に出すキー */
  keys?: FnKey[];
  /** 使える記号。省くと「+ - * / .」のぜんぶ。整数だけの欄は ''、負の整数もよい欄は '-'、小数もよい欄は '.' のように書く */
  ops?: string;
  /** 欄の幅：s 数1〜3けた、m 数、l 式、full 1行ぜんぶ */
  size?: 's' | 'm' | 'l' | 'full';
}
export interface OptDef {
  /** えらぶものの名前（読み上げ用） */
  name: string;
  items: { v: string; t: string }[];
}
/** 入力の型（1つの単元に1つ以上）。form の文の中に、欄 {0} {1}… と、選択 {a} {b}… を書く。改行でくぎれる。
 *    例）form: '1個 {0} 円のりんごと、1個 {1} 円のみかんを、\n合わせて {2} 個買う' */
export interface Kind {
  k: string;
  /** 型をえらぶチップの文字 */
  name: string;
  /** 型が多い単元（6つ以上）で、似た型をまとめる見出し（例：'速さ'） */
  group?: string;
  /** 型をえらぶ一覧に出す、小さな説明（例：'池のまわりで出会う・追いつく'。20字くらいまで） */
  sub?: string;
  form: string;
  f: FieldDef[];
  o?: OptDef[];
  /** 「例を入れる」で入るもの（おすたびに次の例へ） */
  ex: Vals[];
  /** 入力欄の下の案内 */
  note?: string;
  /** 打っているあいだに見せる図（読めるときだけ） */
  preview?: (v: Vals) => Scene | null;
}

/* ---- まとめ（要点） ---- */

/** スライダーや指で動かして確かめる図 */
export interface Lab {
  params: { id: string; name: string; min: number; max: number; step: number; init: number; fmt?: (v: number) => string }[];
  scene: (v: Record<string, number>) => Scene;
  /** 図の下に出す文（rich）。値といっしょに変わる */
  say: (v: Record<string, number>) => string;
  /** 指で動かせる点（図の部品の id）。動かした先 p から、新しい値を返す */
  drag?: { id: string; move: (p: P2, v: Record<string, number>) => Record<string, number> }[];
  /** やってみてほしいこと（rich） */
  hint?: string;
}
export interface Point {
  title: string;
  /** 説明（rich） */
  text: string;
  lines?: Line[];
  fig?: Scene;
  /** 順に動く図 */
  play?: Scene[];
  lab?: Lab;
  /** よくあるまちがい（rich） */
  warn?: string;
  /** この要点を使う例題（「例題を動きで見る」） */
  ex?: Vals;
}

/* ---- 単元 ---- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Theme<P = any> {
  id: string;
  kinds: Kind[];
  /** そのレベルの問題を1問つくる。形は「人が打ったもの」と同じ（だから、どの問題も入力で解ける） */
  make: (lv: number, t: Tools) => Vals;
  /** 打ったもの → 問題。読めない・解けないものは UserError（文はそのまま画面に出る） */
  read: (v: Vals) => P;
  /** タイトルと共有の文（ただの文字。20字くらいまで） */
  text: (p: P) => string;
  /** 問題の欄 */
  ask: (p: P) => Ask;
  solve: (p: P) => KitSolution;
  /** 「いまの目的」のはじめの文（例：'x と y の値を求める'） */
  start: (p: P) => string;
  points: Point[];
}
