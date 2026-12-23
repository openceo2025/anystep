/* テスト用の道具：種つき乱数、旧版（legacy/equation-step.html）の読みこみ、ランダムな入力式 */
import { readFileSync } from 'node:fs';
import type { EdNode } from '../src/steps/equation/parse.ts';

export interface SeededRng {
  (): number;
  seed(s: number): void;
}

/** 種を入れ直せる乱数（mulberry32） */
export function makeRng(seed: number = 1): SeededRng {
  let a = seed >>> 0;
  const rng = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(rng, {
    seed(s: number): void {
      a = s >>> 0;
    },
  });
}

/** JSON を通してくらべる（キーの順番や -0 のちがいを無視する） */
export const J = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;

/** `npm run test:full` のときだけ、回数をふやす。
 * npm は、実行中のスクリプトの名前を環境変数 npm_lifecycle_event に入れる（Windows でも同じ）。
 * 「FULL=1 node …」の書き方は Windows の npm では動かないので、こちらで見分ける。 */
export const FULL = process.env.npm_lifecycle_event === 'test:full';

export const legacySource = (): string => readFileSync(new URL('../legacy/equation-step.html', import.meta.url), 'utf8');

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Legacy {
  generate(lv: number): any;
  solveSteps(eq: any): any;
  buildWhy(sol: any, si: number): any;
  renderEq(eq: any): string;
  renderExpr(items: any): string;
  psum(items: any): string;
  numlineSVG(n: any): string;
  solveLin(eq: any): any;
  edFill(L: any, R: any): void;
  edParse(): any;
  /* 入力エディタ（画面にさわる edRender・edTap は呼ばない） */
  ED: { L: any[]; R: any[]; cur: { arr: any[]; pos: number }; lists: any[][] };
  edInsert(k: string): void;
  edBack(): void;
  edMove(dir: number): void;
  edPositions(): { arr: any[]; pos: number }[];
  edIndex(ps: { arr: any[]; pos: number }[]): number;
  edRenderList(arr: any[]): string;
  edSideOf(arr: any[]): 'L' | 'R';
}

/** 旧版の <script> をそのまま動かして、中の関数を取り出す。Math.random だけ種つき乱数に差しかえる。 */
export function loadLegacy(rng: () => number): Legacy {
  let src = legacySource().match(/<script>([\s\S]*?)<\/script>/)![1];
  src = src.replace(/\nboot\(\);\s*$/, '\n');
  const math = Object.create(Math, { random: { value: () => rng() } });
  const fn = new Function(
    'matchMedia',
    'localStorage',
    'document',
    'Math',
    src +
      '\nreturn {generate,solveSteps,buildWhy,renderEq,renderExpr,psum,numlineSVG,solveLin,edFill,edParse,' +
      'ED,edInsert,edBack,edMove,edPositions,edIndex,edRenderList,edSideOf};',
  );
  return fn(() => ({ matches: false }), { getItem: () => null, setItem() {} }, {}, math) as Legacy;
}

/* ---- ランダムな入力式（入力エディタのノード列）---- */
export const chars = (s: string): EdNode[] => [...s].filter((ch) => ch !== ' ').map((v) => ({ t: 'c', v }));
export const frac = (n: string | EdNode[], d: string | EdNode[]): EdNode => ({
  t: 'f',
  n: typeof n === 'string' ? chars(n) : n,
  d: typeof d === 'string' ? chars(d) : d,
});

export function makeInputFuzzer(rng: () => number): { side: () => EdNode[]; mutate: (a: EdNode[]) => EdNode[] } {
  const ri = (a: number, b: number): number => a + Math.floor(rng() * (b - a + 1));
  const pick = <T>(a: T[]): T => a[ri(0, a.length - 1)];
  const num = (): string => pick([String(ri(1, 12)), String(ri(1, 12)), pick(['0.5', '1.2', '0.25', '0.3', '2.5'])]);
  const xt = (): string => pick(['', '', String(ri(2, 9)), pick(['0.5', '1.5', '0.2'])]) + 'x';
  const lin1 = (): string => xt() + pick(['+', '-']) + num();
  function term(): EdNode[] {
    switch (ri(0, 9)) {
      case 0:
      case 1:
        return chars(num());
      case 2:
      case 3:
        return chars(xt());
      case 4:
        return chars(pick(['', String(ri(2, 6)), '0.5']) + '(' + lin1() + ')');
      case 5:
        return [frac(lin1(), String(ri(2, 6)))];
      case 6:
        return [frac(pick([String(ri(1, 5)), xt()]), String(ri(2, 6)))];
      case 7:
        return chars(pick(['', String(ri(2, 4))]) + '(' + pick(['', String(ri(2, 3))]) + '(' + lin1() + ')' + pick(['+', '-']) + num() + ')');
      case 8:
        return [frac(String(ri(1, 5)), String(ri(2, 6))), ...chars(pick(['x', '(' + lin1() + ')']))];
      default:
        return chars(num() + pick(['*', '/']) + pick([num(), xt(), '(' + lin1() + ')']));
    }
  }
  function side(): EdNode[] {
    let out: EdNode[] = ri(0, 4) === 0 ? chars('-') : [];
    const n = ri(1, 3);
    for (let i = 0; i < n; i++) {
      if (i) out = out.concat(chars(pick(['+', '-'])));
      out = out.concat(term());
    }
    return out;
  }
  /** わざと式をこわす（エラー文言が旧版と同じかを見るため） */
  function mutate(a: EdNode[]): EdNode[] {
    const out = a.slice();
    switch (ri(0, 6)) {
      case 0:
        if (out.length) out.splice(ri(0, out.length - 1), 1);
        break;
      case 1:
        out.splice(ri(0, out.length), 0, ...chars(pick(['+', '-', '*', '/', '(', ')', '.', 'x'])));
        break;
      case 2:
        out.push(...chars(pick(['+', '-', '*', '/'])));
        break;
      case 3:
        return [];
      case 4:
        out.splice(ri(0, out.length), 0, { t: 'f', n: pick([[], chars('1')]), d: pick([[], chars('0'), chars('x')]) });
        break;
      case 5:
        out.splice(ri(0, out.length), 0, ...chars(pick(['x', '0', '1.5.2', '((', '))'])));
        break;
      default:
        break;
    }
    return out;
  }
  return { side, mutate };
}
