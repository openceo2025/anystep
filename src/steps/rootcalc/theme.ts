/* √の計算（中3）。型ごとの中身は calc.ts などに分けてある。ここでは、それを1つの単元にまとめる。 */
import { UserError } from '../../core/step.ts';
import type { Tools } from '../../kit/rng.ts';
import { why } from '../../kit/build.ts';
import { calc as go, calc0 } from '../../kit/line.ts';
import type { KitSolution, Theme } from '../../kit/theme.ts';
import { calc, into, rat, simp } from './calc.ts';
import { apv } from './approx.ts';
import { rect, side, sum, times } from './area.ts';
import { cut, paper, quake } from './life.ts';
import { eqn, sim } from './equation.ts';
import type { AnyPart } from './part.ts';
import { points } from './points.ts';
import { val, val2 } from './value.ts';

/** 入力の画面にならぶ順番 */
const PARTS: AnyPart[] = [calc, simp, into, rat, apv, val, val2, eqn, sim, side, sum, times, rect, cut, paper, quake];
const BY = new Map(PARTS.map((x) => [x.kind.k, x]));

/** √の無い数を入れたとき（x＝15 など）は、√の説明がつかないので、「なぜ？」が少なくなる。
 * 説明の無いまとまりに、いつでも正しい「計算の順番」「1行に1つずつ」の説明をつける */
function enough(sol: KitSolution): KitSolution {
  const more = [
    why('計算の順番は、決まっているの？', '**かっこの中・2乗 → かけ算・わり算 → たし算・ひき算** の順。√のある式でも、ない式でも、同じ順番だよ。', [{ lines: [calc0('3×2^2-5'), go('3×4-5'), go('12-5'), go('7')], note: '2乗を先に計算してから、かける。ひき算は最後' }]),
    why('なぜ、1行に1つずつ計算するの？', '1行で変える所を1つだけにすると、**どこでまちがえたか**が、あとから見つけやすい。', [{ text: '答えが合わなかったら、上の行から順に「前の行と同じ数かな？」と見くらべてみよう。' }]),
  ];
  const gs = [...new Set(sol.S.map((s) => s.g))].filter((g) => g > 0);
  const bare = gs.filter((g) => !sol.S.some((s) => s.g === g && s.why));
  for (let need = bare.length - Math.floor(gs.length / 2); need > 0 && more.length; need--) {
    const g = bare.shift();
    sol.S.filter((s) => s.g === g)[0].why = more.shift();
  }
  return sol;
}

/** 読みとった問題。k は型の名前、p の形は型ごとにちがう */
export interface P {
  k: string;
  p: unknown;
}
const of = (k: string): AnyPart => {
  const x = BY.get(k);
  if (!x) throw new UserError('問題の種類を、えらびなおしてください');
  return x;
};

/** レベルごとに出す型と、出やすさ */
const LEVEL: Record<number, [AnyPart, number][]> = {
  /* かけ算・わり算／√の中を簡単に */
  1: [
    [calc, 46],
    [simp, 18],
    [into, 9],
    [side, 9],
    [sum, 6],
    [times, 7],
  ],
  /* 有理化・乗除／分母に√を残さない */
  2: [
    [rat, 30],
    [calc, 30],
    [apv, 9],
    [cut, 7],
    [paper, 6],
    [sum, 6],
    [times, 7],
    [eqn, 8],
    [quake, 5],
  ],
  /* 加法・減法／√が同じ項をまとめる */
  3: [
    [calc, 72],
    [apv, 7],
    [rect, 11],
    [eqn, 13],
  ],
  /* 展開と式の値／乗法公式を使う */
  4: [
    [calc, 48],
    [val, 21],
    [val2, 15],
    [rect, 8],
    [sim, 8],
  ],
};

export const theme: Theme<P> = {
  id: 'rootcalc',
  kinds: PARTS.map((x) => x.kind),
  make(lv, t: Tools) {
    const a = LEVEL[lv] ?? LEVEL[1];
    let x = t.rng() * a.reduce((s, [, w]) => s + w, 0);
    for (const [p, w] of a) if ((x -= w) < 0) return p.make(t, lv);
    return a[0][0].make(t, lv);
  },
  read: (v) => ({ k: v.k, p: of(v.k).read(v) }),
  text: ({ k, p }) => of(k).text(p),
  ask: ({ k, p }) => of(k).ask(p),
  start: ({ k, p }) => of(k).start(p),
  solve: ({ k, p }) => enough(of(k).solve(p)),
  points,
};
