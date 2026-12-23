/* まとめ。つまみで動かす図は、どれも「方程式の解は、2つの量が等しくなる数」と「解は2つ出る。問題に合うほうをえらぶ」が、目で見えるようにしてある。 */
import { Q } from '../../core/rational.ts';
import { at } from '../../figure/chart.ts';
import { seg, type Scene } from '../../figure/scene.ts';
import { bars, boxAt, sheet } from '../../figure/story.ts';
import { name } from '../../kit/story.ts';
import type { Point } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { box } from './box.ts';
import { cons } from './cons.ts';
import { road } from './land.ts';
import { ringFig, stairFig, thrFig } from './misc.ts';
import { dotFig, lineFig } from './move.ts';
import { lab, side, type AnyWord } from './word.ts';

/** 1問の図を、はじめから順に（同じ図は1回だけ） */
function figs(w: AnyWord, v: Vals, pick?: (n: number) => number[]): Scene[] {
  const seen = new Set<Scene>();
  for (const s of w.solve(w.read(v)).S) if (s.fig) seen.add(s.fig);
  const all = [...seen];
  return pick ? pick(all.length).map((i) => all[i]) : all;
}
const roadVals = vals('road', [20, 30, 504], ['1', '1', 'rest']),
  boxVals = vals('box', [5, 3, 150]);

/* ---- x％ 上げて、x％ 下げる ---- */

/** 1000円を x％ 上げてから、x％ 下げる。ふえた分（青）より、へった分（赤）のほうが長いのが見える */
function rateLab(x: number): Scene {
  const k = x / 100,
    mid = 1000 * (1 + k),
    end = mid * (1 - k);
  return sheet(`1000円を${x}%上げると${mid}円、そこから${x}%下げると${end}円。3本の帯で値段をくらべる`, [
    (y) => {
      const B = bars(
        'b',
        [
          { name: 'はじめ', parts: [{ n: 1000, v: '1000"円"', pen: 'g' }] },
          { name: '値上げ後', parts: [{ n: 1000, v: `${mid}"円"`, pen: 'c' }, { n: 1000 * k, v: '', pen: 'a' }] },
          { name: '値下げ後', parts: [{ n: end, v: `${end}"円"`, pen: 'b', ...(end === 960 ? { hot: true } : {}) }, { n: mid - end, v: '', pen: 'e', dash: true }] },
        ],
        { y: y + 6, h: 34, gap: 14, nameW: 62, max: 1640 },
      );
      const gx = B.X(1, 0);
      return { els: [...B.els, seg('gl', at(gx, B.top(0) - 4), at(gx, B.top(2) + 38), { pen: 'g', w: 1.4, dash: true, enter: 'none' })], h: B.h + 10 };
    },
  ]);
}

/* ---- 道のはば ---- */

function landLab(x: number): Scene {
  const X = 68,
    Y = 26,
    k = 6.2,
    W = 30 * k,
    H = 20 * k,
    w = x * k,
    S = (20 - x) * (30 - x),
    hit = S === 504;
  return sheet(`たて20m、よこ30mの土地で、道のはばを${x}mにした図。のこりは${S}平方メートル`, [
    () => ({
      els: [
        boxAt('rest', X + w, Y + w, W - w, H - w, { pen: hit ? 'b' : 'c', fill: hit ? 0.4 : 0.26, line: false, enter: 'none' }),
        boxAt('rh', X, Y, W, w, { pen: 'a', fill: 0.3, line: false, enter: 'none' }),
        boxAt('rv', X, Y, w, H, { pen: 'a', fill: 0.3, line: false, enter: 'none' }),
        boxAt('land', X, Y, W, H, { w: 2, enter: 'none' }),
        side('da', 'l', [X, Y, W, H], `20'm'`, { enter: 'none' }),
        side('db', 't', [X, Y, W, H], `30'm'`, { enter: 'none' }),
        side('dp', 'r', [X + w, Y + w, W - w, H - w], `${20 - x}'m'`, { pen: 'c', off: 13, enter: 'none' }),
        side('dq', 'b', [X + w, Y + w, W - w, H - w], `${30 - x}'m'`, { pen: 'c', off: 12, enter: 'none' }),
        lab('S', X + w + (W - w) / 2, Y + w + (H - w) / 2, `${S}'m'^2`, { size: 16, bold: true, pen: hit ? 'b' : 'k', enter: 'none' }),
      ],
      h: Y + H + 26,
    }),
  ]);
}

/* ---- 動く点・投げ上げ ---- */

const DOT = { a: Q(12), b: Q(24), v1: Q(1), v2: Q(2) },
  THR = { v: Q(40), h: Q(60), what: 'high' as const };
const dotAt = (t: number): Scene => dotFig({ ...DOT, S: Q(t * (12 - t)) }, 3, t, undefined, String(t));
const LINE = { m: Q(-1), n: Q(8), S: Q(15), what: 'rect' as const };

/* ---- まとめ ---- */

export const points: Point[] = [
  {
    title: '文章題の、解き方の順番',
    text: '**1** 図に整理する\n**2** 何を $x$ とするか、きめる\n**3** ほかの量も、$x$ の式で表す\n**4** 等しい2つを ＝ でむすんで、方程式をつくる\n**5** 二次方程式を解く\n**6** 2つの解が、**どちらも問題に合うか**確かめて、答える',
    play: figs(road, roadVals),
    warn: '一次方程式の文章題とちがって、解がふつう**2つ**出る。$6$ をとばすと、おかしな答えを書いてしまう。',
    ex: roadVals,
  },
  {
    title: '問題に合う解を、えらぶ',
    text: '方程式の解は、「式に合う数」。それが**問題の場面に合うか**は、1つずつ確かめる。',
    lines: [name('長さ・時間', 'x>0'), name('人数・個数・何番目', '"自然数"'), name('道のはば', '"土地のたて・よこより短い"'), name('動く点', '"辺の上にいる時間"'), name('整数', '"負の数でもよい"')],
    warn: '「負の数だから、いつでも消す」のではない。「連続する2つの**整数**」や「ある数」なら、負の数も答えになる。\n√ のある解は、**およその数**に直して調べよう。',
    ex: vals('cons', [56], ['int', 'mul']),
  },
  {
    title: '数の問題：数を x で表す',
    text: '1つを $x$ とすれば、ほかの数も $x$ で書ける。',
    lines: [name('連続する2つの数', 'x、x+1'), name('連続する3つの数', 'x-1、x、x+1'), name('連続する2つの偶数', 'x、x+2'), name('和が 8 の2つの数', 'x、8-x'), name('カレンダーの真下の数', 'x+7'), name('2乗の和', 'x^2+(x+1)^2'), name('和の2乗', '(x+x+1)^2')],
    play: figs(cons, vals('cons', [85], ['nat', 'sq'])),
    warn: '「2乗の和」は、**2乗してから**たす。「和の2乗」は、**たしてから**2乗する。ちがう数になる。',
    ex: vals('cons', [85], ['nat', 'sq']),
  },
  {
    title: '道は、はしによせて考える',
    text: '道をはしによせても、道の面積も、のこりの面積も**変わらない**。のこりが1つの長方形になるので、かけ算1回で面積が書ける。',
    lab: {
      params: [{ id: 'x', name: '道のはば', min: 1, max: 12, step: 1, init: 5, fmt: (v) => `${v}m` }],
      scene: ({ x }) => landLab(x),
      say: ({ x }) => {
        const S = (20 - x) * (30 - x);
        return `のこりは $(20-${x})×(30-${x})=${S}$（m²）。${S === 504 ? '**ぴったり！** $(20-x)(30-x)=504$ の解は $2$' : S > 504 ? '504 m² より広い' : '504 m² よりせまい'}`;
      },
      hint: 'のこりが 504 m² になる、道のはばをさがしてみよう',
    },
    warn: '道の面積をひくやり方だと、2本の道が**重なった所**を2回ひいてしまう。\nもう1つの解の $48$ m は、土地より広い道になるので、合わない。',
    ex: vals('road', [18, 28, 384], ['1', '2', 'rest']),
  },
  {
    title: '箱は、切る長さを「2つ分」ひく',
    text: '四すみを切って折りあげると、**切った正方形の1辺が、箱の高さ**になる。底のたてとよこは、紙の長さから、両はしの**2つ分**をひく。',
    play: figs(box, boxVals),
    warn: 'ひくのを1つ分だけにするまちがいと、容積で**高さをかけわすれる**まちがいが多い。',
    ex: boxVals,
  },
  {
    title: '動く点：動いた長さと、のこりの長さ',
    text: '動いた長さは「速さ × 時間」。のこりの長さは「辺の長さ − 動いた長さ」。図は、**x 秒後で止めて**考える。',
    lab: {
      params: [{ id: 't', name: '時間', min: 0, max: 12, step: 1, init: 5, fmt: (v) => `${v}秒` }],
      scene: ({ t }) => dotAt(t),
      say: ({ t }) => {
        const S = t * (12 - t);
        return `BQ＝$${2 * t}$ cm、PB＝$${12 - t}$ cm。面積は $[1/2]×${2 * t}×${12 - t}=${S}$（cm²）${S === 20 ? '。**ぴったり 20 cm²！**' : ''}`;
      },
      hint: '面積が 20 cm² になるのは、何秒後？ 1回だけかな？ $[1/2]×2x×(12-x)=20$ の解と、くらべてみよう',
    },
    warn: '点が辺の上を動いている**時間の範囲**を、先に確かめる。範囲に2つとも入れば、2つとも答え。',
    ex: vals('dot', [12, 24, 1, 2, 20]),
  },
  {
    title: '直線の上の点の座標',
    text: '点 P の $x$ 座標を $a$ とすると、$y$ 座標は、直線の式の $x$ に $a$ を入れたもの。どちらも正の数なら、そのまま**長方形の辺の長さ**になる。',
    lines: [name('点 P の x 座標', 'a'), name('点 P の y 座標', '-a+8'), name('長方形の面積', 'a(-a+8)')],
    play: [2, 3, 4, 5, 6].map((x) => lineFig({ ...LINE, S: Q(x * (8 - x)) }, 0, x)),
    warn: '同じ面積になる点が、**2つ**あることも多い。1つ見つけて、やめないようにしよう。',
    ex: vals('line', [-1, 8, 15], ['rect']),
  },
  {
    title: '投げ上げ：同じ高さを、2回通る',
    text: '$t$ 秒後の高さが $(40t-5t^2)$ m。高さの数と ＝ でむすべば、時間が求められる。**上がるとき**と**落ちてくるとき**の、2回あることに注意。',
    lab: {
      params: [{ id: 't', name: '時間', min: 0, max: 8, step: 0.5, init: 1, fmt: (v) => `${v}秒` }],
      scene: ({ t }) => thrFig(THR, 1, t, undefined, true, String(t)),
      say: ({ t }) => {
        const h = 40 * t - 5 * t * t;
        return `高さは $40×${t}-5×${t}^2=${h}$（m）${h === 60 ? `。**60 m になった！**（${t === 2 ? '上がるとき' : '落ちてくるとき'}）` : h === 0 ? (t ? '。地面に落ちた' : '。投げ上げた瞬間') : h === 80 ? '。いちばん高い所' : ''}`;
      },
      hint: '高さが 60 m になる時間を、2つ見つけよう。$40t-5t^2=60$ の解になっている',
    },
    warn: '「地面に落ちる」は、高さが $0$ m になるとき。解の $t=0$ は**投げ上げた瞬間**なので、答えではない。',
    ex: vals('thr', [40, 60], ['high']),
  },
  {
    title: '2 でわるのは、2回ずつ数えたとき',
    text: '対角線も総当たりも、**1つの点から出る線の数 × 点の数**で数えると、同じ線を両はしから2回数えている。だから $2$ でわる。\n1から $n$ までの和は、同じ三角形を2つ合わせた長方形の、半分。',
    lines: [name('n 角形の対角線', '[n(n-3)/2]"本"'), name('n チームの総当たり', '[n(n-1)/2]"試合"'), name('1 から n までの和', '[n(n+1)/2]')],
    play: [
      ringFig({ M: 6, edges: true, lines: 1, cap: '1つの頂点から、対角線は 6−3＝3本', alt: '六角形の1つの頂点から、対角線が3本出ている' }),
      ringFig({ M: 6, edges: true, lines: 2, cap: '全部で 6×3÷2＝9本', alt: '六角形の対角線がぜんぶひいてある' }),
      ringFig({ M: 6, edges: false, lines: 2, names: 'ABCDEF', cap: '6チームの総当たりは 6×5÷2＝15試合', alt: '6つのチームの、全部の組に線がひいてある' }),
      stairFig(5, 0, { low: '5', cap: '1＋2＋3＋4＋5', alt: '石を三角形に5段ならべた図' }),
      stairFig(5, 2, { low: '5', cap: '2つ合わせて 5×6。その半分で 15', alt: '同じ三角形を2つ合わせて長方形にした図' }),
    ],
    warn: '式がふあんなときは、$n=3$ や $n=4$ で図をかいて、数が合うか試そう。',
    ex: vals('mat', [45], ['one']),
  },
  {
    title: '割合が2回続くときは、かけ算を2回',
    text: '$x$ % ふえると $(1+[x/100])$ 倍、$x$ % へると $(1-[x/100])$ 倍。2回めは、**1回めのあとの値段**にかける。',
    lines: [name('2回続けて x % 増し', 'p(1+[x/100])^2'), name('x % 増しのあと、x % 引き', 'p(1+[x/100])(1-[x/100])')],
    lab: {
      params: [{ id: 'x', name: '割合', min: 10, max: 60, step: 10, init: 50, fmt: (v) => `${v}%` }],
      scene: ({ x }) => rateLab(x),
      say: ({ x }) => {
        const up = 10 * x,
          mid = 1000 + up,
          dn = (mid * x) / 100;
        return `$${x}$ % 上げると、$${up}$ 円ふえて $${mid}$ 円。そこから $${x}$ % 下げると、$${dn}$ 円へって $${mid - dn}$ 円${mid - dn === 960 ? '。**ぴったり 960 円！**' : ''}`;
      },
      hint: 'さいごの値段が 960 円になるのは、何 % のとき？ ふえた額と、へった額も、くらべてみよう',
    },
    warn: '$20$ % 増しを2回で $40$ % 増し、とはならない（$1.2×1.2=1.44$ 倍）。\n$20$ % 上げて $20$ % 下げても、もとにはもどらない（$1.2×0.8=0.96$ 倍）。',
    ex: vals('ud', [1000, 960], ['pct', 'to']),
  },
];

