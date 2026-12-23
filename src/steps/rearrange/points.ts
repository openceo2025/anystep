/* まとめ。動かして確かめる図は3つ：帯（移項とわり算）・まわりの長さ・面積が変わらない三角形。 */
import { at, boxAt as box, paper, PW } from '../../figure/chart.ts';
import { dotp, poly, seg, txt, type Scene } from '../../figure/scene.ts';
import { calc, ctr, eq } from '../../kit/line.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { Q } from '../../core/rational.ts';
import { sidesOf } from './forms.ts';
import { figFor } from './flow.ts';
import type { Stage } from './solve.ts';
import { trial } from './solve.ts';
import { triFig } from './shapes.ts';

/** 2x＋3y＝12 の帯。x を動かすと、y が変わる */
function barLab(x: number): Scene {
  const X0 = 20,
    k = (PW - 40) / 12,
    y = (12 - 2 * x) / 3;
  const b = (id: string, a: number, w: number, top: number, v: string, pen: 'a' | 'b'): ReturnType<typeof box>[] =>
    w <= 0.001 ? [] : [box(id, X0 + a * k + 1, top, w * k - 2, 32, { pen, fill: 0.24 }), ...(w * k > 14 ? [txt(`${id}t`, at(X0 + (a + w / 2) * k, top + 16), v, { pen, size: 15, bold: true })] : [])];
  return paper(
    [
      ...b('x1', 0, x, 16, 'x', 'b'),
      ...b('x2', x, x, 16, 'x', 'b'),
      ...[0, 1, 2].flatMap((i) => b(`y${i}`, 2 * x + i * y, y, 16, 'y', 'a')),
      ...b('c', 0, 12, 60, '12', 'b').map((e) => (e.k === 'poly' ? { ...e, pen: 'c' as const } : { ...e, pen: 'c' as const })),
      seg('l', at(X0, 8), at(X0, 100), { pen: 'g', w: 1.6 }),
      seg('r', at(X0 + 12 * k, 8), at(X0 + 12 * k, 100), { pen: 'e', w: 2, dash: true }),
    ],
    112,
    `x が2つと y が3つで、長さ 12 の帯。x＝${x} のとき y＝${Math.round(y * 100) / 100}`,
  );
}
/** 面積 12 の三角形。底辺 a を動かすと、高さ h が変わる */
function triLab(a: number): Scene {
  const h = 24 / a,
    k = 13,
    y0 = 172,
    x0 = 40;
  const top = x0 + a * k * 0.5;
  return paper(
    [
      poly('t', [at(x0, y0), at(x0 + a * k, y0), at(top, y0 - h * k)], { pen: 'c', fill: 0.22, w: 2 }),
      seg('a', at(x0, y0), at(x0 + a * k, y0), { pen: 'b', w: 4 }),
      seg('h', at(top, y0), at(top, y0 - h * k), { pen: 'a', w: 3 }),
      dotp('p', at(x0 + a * k, y0), { pen: 'b', r: 8 }),
      txt('ta', at(x0 + (a * k) / 2, y0 + 17), `a=${a}`, { pen: 'b', size: 16, bold: true }),
      txt('th', at(Math.max(top + 8, x0 + a * k * 0.75 + 14), y0 - Math.max(h * k * 0.6, 22) - 6), `h=${nMx(Q(24, a))}`, { pen: 'a', size: 16, bold: true, anchor: 'l' }),
      txt('ts', at(290, 20), '\\S=12', { pen: 'c', size: 16, bold: true }),
    ],
    204,
    `面積が 12 の三角形。底辺 ${a}、高さ ${Math.round(h * 100) / 100}`,
  );
}
/** まわりの長さが 24 の長方形 */
function periLab(b: number): Scene {
  const a = 12 - b,
    k = 14,
    x0 = 40,
    y0 = 14;
  return paper(
    [
      box('r', x0, y0, b * k, a * k, { pen: 'c', fill: 0.12, line: false }),
      seg('t', at(x0, y0), at(x0 + b * k, y0), { pen: 'b', w: 4 }),
      seg('u', at(x0, y0 + a * k), at(x0 + b * k, y0 + a * k), { pen: 'b', w: 4 }),
      seg('l', at(x0, y0), at(x0, y0 + a * k), { pen: 'a', w: 4 }),
      seg('s', at(x0 + b * k, y0), at(x0 + b * k, y0 + a * k), { pen: 'a', w: 4 }),
      txt('ta', at(x0 - 8, y0 + (a * k) / 2), 'a', { pen: 'a', size: 17, bold: true, anchor: 'r' }),
      txt('tb', at(x0 + (b * k) / 2, y0 + a * k + 16), 'b', { pen: 'b', size: 17, bold: true }),
      txt('tl', at(286, 20), 'ℓ=24', { pen: 'c', size: 16, bold: true }),
    ],
    194,
    `まわりの長さが 24 の長方形。よこ ${b}、たて ${a}`,
  );
}

/** 2x＋3y＝12 を y について解く、帯の動き */
function stripPlay(): Scene[] {
  const [L, R] = sidesOf('2x+3y', '12');
  const fig = figFor(L, R, 'y')!;
  const { log } = trial(L, R, 'y');
  const first: Stage = { ph: 'start', L, R };
  return [first, ...log.filter((s) => ['move', 'divA', 'div'].includes(s.ph))].map((s) => fig(s).fig!);
}

export const points: Point[] = [
  {
    title: '「y について解く」とは',
    text: '等式を **$y=…$ の形**に変えること。右辺に $y$ が残っていてはいけない。\n$x$ について解くなら $x=…$、$h$ について解くなら $h=…$ の形にする。',
    lines: [eq('2x+3#a{y}', '12'), eq('#a{y}', '[12-2x/3]')],
    warn: '$3y=12-2x$ は、まだとちゅう。左辺が $y$ だけになるまで、つづけよう。',
    ex: vals('for', ['2x+3y=12'], ['y']),
  },
  {
    title: 'ほかの文字は、数だと思う',
    text: '求める文字**いがいの文字は、ただの数**。だから、一次方程式と**同じ手順**で解ける。\n分母をなくす → かっこ → 移項 → 係数でわる',
    lines: [ctr('"数の式　"3#a{x}+5=11"　　文字の式　"a#a{x}+b=c'), ctr('3#a{x}=11-5"　　　　　"a#a{x}=c-b'), ctr('#a{x}=[11-5/3]"　　　　　"#a{x}=[c-b/a]')],
    play: stripPlay(),
    ex: vals('for', ['ax+b=c'], ['x']),
  },
  {
    title: 'x が決まると、y が決まる',
    text: '$2x+3y=12$ では、$x$ が2つ分と $y$ が3つ分を合わせた長さが、いつも $12$。\n変形した $y=[12-2x/3]$ に $x$ を入れると、$y$ がすぐに出る。',
    lab: {
      params: [{ id: 'x', name: 'x', min: 0, max: 6, step: 0.5, init: 3 }],
      scene: ({ x }) => barLab(x),
      say: ({ x }) => `$x=${nMx(Q(Math.round(x * 2), 2), true)}$ のとき、$y=[12-2×${nMx(Q(Math.round(x * 2), 2), true)}/3]=${nMx(Q(12 - Math.round(x * 2), 3))}$`,
      hint: '$x$ を大きくすると、$y$ はどうなるかな',
    },
    ex: vals('val', ['2x+3y=12', '3'], []),
  },
  {
    title: '係数でわるときは、全部の項を',
    text: '$3y=12-2x$ の両辺を $3$ でわるときは、右辺の**どの項も**わる。長い分数の線を引くと、わすれない。\n$[12-3y/2]$ は、項ごとに分けて $6-[3/2]y$ と書いても同じ。',
    lines: [eq('y', '[12-2x/3]'), eq('y', '4-[2/3]x')],
    warn: '$[12-3y/3]$ は $4-y$。$12-y$ や $4-3y$ ではない。片方だけを約分しないように。',
    ex: vals('for', ['6x+3y=12'], ['y']),
  },
  {
    title: '分数があれば、先に分母をなくす',
    text: '両辺に、**分母と同じ数**をかける。右辺にも、分数でない項にも、わすれずにかける。',
    lines: [eq('m', '[a+b/2]'), eq('2m', 'a+b'), eq('a', '2m-b')],
    warn: '$[1/2]ah=\\S$ の左辺だけを $2$ 倍して $ah=\\S$ としてはいけない。正しくは $ah=2\\S$。',
    ex: vals('for', ['m=[a+b/2]'], ['a']),
  },
  {
    title: 'かっこは、1つのまとまり',
    text: '求める文字がかっこの中だけにあるときは、**かっこごと1つの数**と思い、かっこの前の数や文字で両辺をわる。\n下の図は、$ℓ=2(a+b)$ で $ℓ=24$ のとき。',
    lines: [eq('2(a+b)', 'ℓ'), eq('a+b', '[ℓ/2]'), eq('a', '[ℓ/2]-b')],
    lab: {
      params: [{ id: 'b', name: 'よこ b', min: 2, max: 10, step: 1, init: 7 }],
      scene: ({ b }) => periLab(b),
      say: ({ b }) => `$a=[24/2]-${b}=${12 - b}$。$a$ と $b$ の和は、いつも $12$`,
      hint: 'よこを長くすると、たてはどうなるかな',
    },
    warn: '$2(a+b)=ℓ$ から、$b$ だけを移項して $2a=ℓ-b$ とするのは、まちがい。',
    ex: vals('peri', ['', '', ''], ['a']),
  },
  {
    title: '文字も、まとめてわれる',
    text: '$πr^2h=\\V$ なら、$h$ にかかっている $πr^2$ を**まるごと**使って、両辺をわる。\n答えは、÷ を使わずに**分数の形**で書く。文字でわるときは、その文字が $0$ でないことが約束。',
    lines: [eq('πr^2h', '\\V'), eq('h', '[\\V/πr^2]')],
    warn: '$πr^2$ のうち、$π$ だけでわって終わりにしないように。',
    ex: vals('cyl', ['', '', ''], []),
  },
  {
    title: '公式を、使いやすい形に変える',
    text: '三角形の面積 $\\S=[1/2]ah$ を $h$ について解くと、**高さを求める式**になる。\n下の図では、面積は $12$ のまま。底辺を動かすと、高さが変わる。',
    lines: [eq('h', '[2\\S/a]')],
    lab: {
      params: [{ id: 'a', name: '底辺 a', min: 2, max: 12, step: 1, init: 6 }],
      scene: ({ a }) => triLab(a),
      say: ({ a }) => `$h=[2×12/${a}]=${nMx(Q(24, a))}$`,
      drag: [{ id: 'p', move: (p) => ({ a: Math.max(2, Math.min(12, Math.round((p[0] - 40) / 13))) }) }],
      hint: 'だいだいの点を動かして、底辺を $2$ 倍にしてみよう。高さはどうなるかな',
    },
    fig: triFig({ ph: 'mul', t: 'h', lab: (x) => x }).fig,
    ex: vals('tri', ['24', '6', ''], ['h']),
  },
  {
    title: '求める文字が、2か所にあるとき',
    text: '求める文字の項を**左辺に集めて、くくる**。$x$ が1か所になれば、あとは、わるだけ。\n分母に文字があるときは、その文字を両辺にかけて、分数をなくす。',
    lines: [eq('ax+b', 'cx+d'), eq('ax-cx', 'd-b'), eq('(a-c)x', 'd-b'), eq('x', '[d-b/a-c]')],
    warn: '$[1/a]+[1/b]=[1/c]$ から $a+b=c$ としてはいけない。両辺に $abc$ をかけると $bc+ac=ab$ になる。',
    ex: vals('for', ['ax+b=cx+d'], ['x']),
  },
];
export { calc };
