/* ステップ定義：シェル（src/shell/）と、各ステップ（src/steps/）のあいだの約束。
 *
 * シェルは「解く画面」「入力の画面」「なぜ？シート」「ホーム」のわくを持ち、中身はステップ定義からもらう。
 * こうしておくと、正負の数や文字式を足すときに、ステップは定義を1つ書くだけで同じ画面で動く（PHASE1.md 3.）。
 *
 * このファイルは画面に依存しない（Node のテストからも読める）。エンジンが使う型（Hint・UserError）もここに置き、
 * エンジンが画面のファイル（anim.ts など）を読まなくてすむようにする。 */

import type { Scene } from '../figure/scene.ts';
import type { Kind, Point } from '../kit/theme.ts';
import type { Vals } from '../kit/vals.ts';

/** その1手を、どう動かして見せるか（動かすのは src/core/anim.ts） */
export interface Hint {
  /** 浮いて動く要素（data-id → 動き方）。over ＝の上をこえて符号が反転（移項）、under ＝の下をくぐる（係数でわる）、
   *  flip その場で浮いて符号が反転（ひき算をたし算に） */
  paths?: Record<string, 'over' | 'under' | 'flip'>;
  /** 1つにまとまる要素（できあがる data-id → もとの data-id たち） */
  merges?: Record<string, string[]>;
  /** 両辺の上に出す目印（例：「×6」） */
  badge?: string;
}

/** 入力した人に見せるエラー（文言をそのまま画面に出してよい） */
export class UserError extends Error {
  readonly user = true;
}

/** 途中式の1つの状態。シェルが見るのはここに書いたものだけで、式の中身はステップの draw にまかせる。 */
export interface ShellState {
  /** どのまとまり（G の番号）に属するか */
  g: number;
  label: string;
  desc: string;
  hint: Hint;
  /** 動きの途中の状態（行にはしない） */
  mid?: boolean;
}
/** 「ふつう」で1行にまとめる手のまとまり */
export interface ShellGroup {
  label: string;
  /** 「いまの目的」に出す文 */
  goal: string;
  desc: string;
}
export interface ShellSolution<S extends ShellState = ShellState> {
  S: S[];
  G: ShellGroup[];
}

/** ホームのレベルのカード */
export interface LevelDef {
  lv: number;
  name: string;
  /** 名前の下の小さな説明 */
  sub: string;
  /** アイコンの名前（src/core/icons.ts） */
  icon: string;
  /** 色の名前（CSS 変数。例：'--lv1'。カードは c1 〜 c5 のクラスで色がつく） */
  color: string;
  cls: string;
}

/** 「なぜ？」シートの1つの説明 */
export interface WhyPart {
  title: string;
  /** 本文。式を描く場所は <div class="eqbox" data-w="1"> にしておく */
  html: string;
  /** html の中の式の場所の数 */
  boxes: number;
  /** シートに入れたあとで、式の場所（boxes 個）に式を描く */
  fill(boxes: HTMLElement[]): void;
}

/** 入力エディタのノード。
 *   c 1文字、f 分数（分子の列・分母の列）、p 累乗の指数（すぐ左の数・文字・かっこにつく）、r 根号（√ の中の列）
 * 方程式STEP が使うのは c と f だけ。p と r は、累乗や平方根のある単元で使う。 */
export type EdNode = { t: 'c'; v: string } | { t: 'f'; n: EdNode[]; d: EdNode[] } | { t: 'p'; e: EdNode[] } | { t: 'r'; a: EdNode[] };

/** 「問題を入力」の画面のうち、ステップによってちがうもの */
export interface InputDef {
  /** 入力欄の名前（左辺・右辺） */
  sides: [string, string];
  /** 入力欄の下の案内（例：「左辺・右辺をタップして入力」） */
  hint: string;
  /** キーパッドのいちばん上の行（分数・かっこ・文字 など）の HTML */
  fnKeys: string;
  /** 「例を入れる」で入る式 */
  example: [EdNode[], EdNode[]];
  /** 下書きを端末に保存するときの名前 */
  draftKey: string;
  /** 入力した式を確かめて、URL に入れるコードを返す。
   * 解けない式は UserError（計測に送る）。共有リンクにできない式は { error }（計測には送らない）。 */
  check(L: EdNode[], R: EdNode[]): string | { error: string };
}

/** 「問題を入力」の画面（いろいろな型の欄をもつもの）。キットで作る単元は、こちらを使う。 */
export interface FormDef {
  kinds: Kind[];
  draftKey: string;
  /** 打ったものを確かめて、URL に入れるコードを返す（InputDef の check と同じ約束） */
  check(v: Vals): string | { error: string };
  /** その問題のはじめの図。見本の図（Kind の preview）を書いていない型で、打っているあいだに見せる */
  first?(v: Vals): Scene | null;
}
export const isForm = (i: InputDef | FormDef): i is FormDef => 'kinds' in i;

/** ある状態での図と、前の図からの動き */
export interface FigureView {
  scene: Scene;
  tween?: (t: number) => Scene;
  ms?: number;
}
/** やってみるの1つの問い（文字はどれも HTML。選択肢のならびは決まっている） */
export interface QuizView {
  q: string;
  /** line は「式だけの選択肢」（幅に合わせて文字の大きさを変える） */
  choices: { html: string; line: boolean; ok: boolean; why: string }[];
  good: string;
  /** ヒント（その手のきまり） */
  hint: string;
}

/** 1つのステップ（方程式STEP など）の定義。P は問題、S は途中式の状態、Sol は途中式全部。 */
export interface StepDef<P, S extends ShellState = ShellState, Sol extends ShellSolution<S> = ShellSolution<S>> {
  /** 計測の step と、ページのパス（/equation/）に使う */
  id: string;
  /** '方程式STEP' */
  name: string;
  levels: LevelDef[];
  /** 入力した問題のタグ */
  inputTag: { name: string; color: string };
  /** ホームの下の一言 */
  homeFoot: string;
  /** そのレベルの問題を1問つくり、URL に入れるコードにする。
   *  used は、さっき出した問題（古い順）。なるべく、この中に無いものを作る */
  newCode(lv: number, used?: readonly string[]): string;
  /** URL のコードから問題を作る。読めなければ例外 */
  open(code: string): P;
  /** タイトルと共有の文に使う式の文字 */
  text(p: P): string;
  solve(p: P): Sol;
  /** 途中式の1つの状態を描く */
  draw(box: HTMLElement, s: S): void;
  /** 問題の欄に、問題の式を描く */
  drawProblem(box: HTMLElement, p: P): void;
  /** 1行目（はじめの式に色をつける行）。label が空なら、その状態の名前（S[0].label）を使う */
  first: { label: string; legend(p: P): string };
  /** 「いまの目的」のはじめの文と、終わったときの文（出さないときは null） */
  goal: { start: string | ((p: P) => string); done(sol: Sol): string | null };
  /** 完了カードの答えの行と、たしかめの HTML */
  done(p: P, sol: Sol): { top: string; check: string };
  /** その手（S の番号）の「なぜ？」 */
  why(p: P, sol: Sol, si: number): WhyPart;
  /** 計測に送る「なぜ？」の種類 */
  whyKind(s: S): string;
  input: InputDef | FormDef;

  /* ---- ここから下は、あるステップだけ ---- */

  /** 問題文（式の上に出す文。HTML） */
  promptHTML?(p: P): string;
  /** 途中式の、その状態での図 */
  figure?(sol: Sol, si: number): FigureView | null;
  /** その行に「なぜ？」があるか。省くと、どの行にもある */
  hasWhy?(sol: Sol, si: number): boolean;
  /** やってみる：gi のまとまりへ進む前に出す問い。無い行は自動で進む */
  quiz?(p: P, sol: Sol, gi: number): QuizView[];
  /** まとめ（要点） */
  points?: Point[];
  /** まとめの例題 → URL のコード。省くと、キットの共有コード（方程式STEP だけ、形がちがう） */
  exampleCode?(v: Vals): string;
}
