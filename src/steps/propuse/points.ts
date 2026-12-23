/* まとめ。この単元の要点を11こ。うち6つは、つまみや指で動かして確かめる図。 */
import { Q, qdiv } from '../../core/rational.ts';
import type { Scene } from '../../figure/scene.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Lab, Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { footFig } from './area.ts';
import { Duo, F, N, T } from './base.ts';
import { Cv, hy, pm, pr, pTxt, type Pt } from './cross.ts';
import { dotPic } from './dot.ts';
import { gears, incense, pile } from './pics.ts';
import { Go } from './walk.ts';

/* ---- 比例：クリップの重さ ---- */
const DW = new Duo({ kind: 'prop', a: 2.5, mx: 60, my: 150, pic: pile(false) });
const weightLab: Lab = {
  params: [{ id: 'x', name: '個数', min: 2, max: 60, step: 2, init: 20, fmt: (v) => `${v}個` }],
  scene: ({ x }) => DW.scene({ x, xt: `${x}個`, yt: `${N(Q(x * 5, 2))}'g'`, curve: 'all', gx: `${x}`, gy: N(Q(x * 5, 2)), eq: 'y=2.5x' }, `クリップ ${x}個の重さは ${T(N(Q(x * 5, 2)))} g`),
  say: ({ x }) => `$#c{${N(Q(x * 5, 2))}}÷#b{${x}}=#d{2.5}$。1個の重さ $#d{2.5}$ g は、いつも同じ`,
  hint: '個数を変えても、「重さ÷個数」は変わらない。だから、1回はかれば、先の重さが予想できる',
};

/* ---- 変域：線香 ---- */
const DB = new Duo({ kind: 'prop', a: 3, mx: 40, my: 120, pic: incense });
const burnPlay = [0.5, 15, 30, 40].map((x) => DB.scene({ x, xt: `${N(Math.round(x))}分`, yt: x < 1 ? '' : `${N(Q(x * 3))}'mm'`, curve: 'part', gx: x === 40 ? '40' : '', gy: x === 40 ? '120' : '' }, `火をつけて ${Math.round(x)}分後の線香`));

/* ---- 歯車 ---- */
const gearLab: Lab = {
  params: [
    { id: 'b', name: 'B の歯の数', min: 12, max: 48, step: 4, init: 32, fmt: (v) => `${v}枚` },
    { id: 't', name: 'A を回す', min: 0, max: 2, step: 0.05, init: 0, fmt: (v) => `${N(Q(Math.round(v * 20), 20))}回転` },
  ],
  scene: ({ b, t }) => {
    const D = new Duo({ kind: 'inv', a: 240, mx: 48, my: 20, pic: gears(24, { t: '24枚', n: '10回転' }) });
    return D.scene({ x: b, xt: `${b}枚`, yt: `${N(Q(240, b))}回転`, curve: 'all', gx: `${b}`, gy: N(Q(240, b)), rect: '240', eq: 'y=[240/x]', turn: t }, `歯が24枚で10回転する歯車Aと、歯が${b}枚の歯車B`);
  },
  say: ({ b }) => `$#b{${b}}×#c{${N(Q(240, b))}}=#d{240}$。A の $24×10=240$ と、いつも同じ`,
  hint: 'B の歯をふやすと、B はゆっくり回る。長方形の面積（かみ合う歯の数）は変わらない。「A を回す」も動かしてみよう',
};

/* ---- 2人のグラフ ---- */
const G2 = new Go(
  [
    { c: 'A', n: 'A さん', v: Q(80), pen: 'a' },
    { c: 'B', n: 'B さん', v: Q(60), pen: 'd' },
  ],
  1200,
  { tu: '分', du: 'm', dm: "'m'", from: '家', to: '駅', y: '進んだ道のり', yn: '道のり', x: '時間', speed: (v) => v },
);
const at = (v: number, t: number): number => Math.min(1200, v * t);
const walkLab: Lab = {
  params: [{ id: 't', name: '時間', min: 0, max: 20, step: 0.5, init: 6, fmt: (v) => `${N(Q(Math.round(v * 2), 2))}分` }],
  scene: ({ t }) => {
    const d = at(80, t) - at(60, t);
    return G2.scene({ t, on: ['all', 'all'], ...(d ? { vd: `${d}'m'` } : {}), ...(t ? { gx: [[t, N(Q(Math.round(t * 2), 2))]] as const } : {}) }, `${t}分後の2人の位置。差は ${d} m`);
  },
  say: ({ t }) => `A は $${at(80, t)}$ m、B は $${at(60, t)}$ m の所。差は $#c{${at(80, t) - at(60, t)}}$ m${t > 15 ? '\nA はもう駅に着いて、止まっている。差は、ちぢまっていく' : t === 15 ? '\nちょうど A が駅に着いた。差が、いちばん大きい' : ''}`,
  hint: 'つまみを右へ動かすと、2人が進む。左の道でのはなれ方と、グラフのたての差が、いつも同じ',
};
const diffFig: Scene = G2.scene({ t: 9, on: ['all', 'all'], vd: '"道のりの差"', hd: { d: 1200, v: '"時間の差"' } }, 'たての差は道のりの差、よこの差は時間の差');

/* ---- 交点を動かす ---- */
const crossLab: Lab = {
  params: [
    { id: 'x', name: '$x$ 座標', min: 1, max: 6, step: 1, init: 2 },
    { id: 'y', name: '$y$ 座標', min: 1, max: 6, step: 1, init: 4 },
  ],
  scene: ({ x, y }) => {
    const A: Pt = [Q(x), Q(y)],
      B: Pt = [Q(-x), Q(-y)],
      C = new Cv([[7, 7], [-7, -7]]).line('l', y / x, 'a').hyper('h', x * y, 'd');
    return C.scene([...C.pt('A', A, `"A"${pm(A)}`, { hot: true }), ...C.pt('B', B, `"B"${pm(B)}`, { pen: 'k' })], `点A ${pTxt(A)} と点B ${pTxt(B)} で交わる直線と双曲線`);
  },
  say: ({ x, y }) => `比例：$#a{y=${pr(Q(y, x))}}$（$${y}÷${x}$）\n反比例：$#d{y=${hy(Q(x * y))}}$（$${x}×${y}$）`,
  drag: [{ id: 'A', move: (p) => ({ x: p[0], y: p[1] }) }],
  hint: '赤い点A を動かしてみよう。1つの交点から、2つの式が決まる。もう1つの交点は、いつも原点の反対がわ',
};

/* ---- 双曲線と面積 ---- */
const footLab: Lab = {
  params: [
    { id: 'x', name: '$x$ 座標', min: 2, max: 7, step: 0.5, init: 3, fmt: (v) => N(Q(Math.round(v * 2), 2)) },
    { id: 'a', name: '比例定数 $a$', min: 8, max: 16, step: 2, init: 12 },
  ],
  scene: ({ x, a }) => footFig(a, x, true, `${a}`, { names: `y=[${a}/x]`, alt: `y＝${a}/x の上の点Pと、面積 ${a} の長方形` }),
  say: ({ x, a }) => {
    const X = Q(Math.round(x * 2), 2);
    return `よこ $#b{${F(X)}}$、たて $#c{${F(qdiv(Q(a), X))}}$。面積は $#e{${a}}$ のまま。三角形 OQP は、その半分の $${F(Q(a, 2))}$`;
  },
  hint: 'P を動かしても、面積は変わらない。$a$ を変えると、面積が変わる',
};

/* ---- 動く点 ---- */
const DD = new Duo({ kind: 'prop', a: 6, mx: 5, my: 30, pic: dotPic(6, 10, 2, false, { h: "6'cm'", w: "10'cm'" }) });
const dotLab: Lab = {
  params: [{ id: 'x', name: '時間', min: 0, max: 5, step: 0.25, init: 2, fmt: (v) => `${N(Q(Math.round(v * 4), 4))}秒` }],
  scene: ({ x }) => {
    const X = Q(Math.round(x * 4), 4);
    return DD.scene({ x, xt: x ? `${N(Q(X.n * 2, X.d))}'cm'` : '', yt: `${N(Q(X.n * 6, X.d))}'cm'^2`, curve: 'all', lim: { x: 5, t: '5', y: '30' }, eq: 'y=6x' }, `${T(N(X))}秒後の点Pと、三角形ABP`);
  },
  say: ({ x }) => {
    const X = Q(Math.round(x * 4), 4),
      bp = Q(X.n * 2, X.d);
    return `BP＝$#b{${N(bp)}}$ cm、AB＝$#d{6}$ cm\n面積は $[1/2]×${N(bp)}×6=#c{${N(Q(X.n * 6, X.d))}}$ cm²${x === 5 ? '。P が C に着いた！' : ''}`;
  },
  hint: 'P が C に着くと、グラフも終わり。$x$ の変域は $0≦x≦5$',
};
const latFig = ((): Scene => {
  const C = new Cv([[6, 6], [-6, -6]]).hyper('h', 6, 'd');
  return C.scene([1, 2, 3, 6].flatMap((x) => [...C.pt(`p${x}`, [Q(x), Q(6, x)], ''), ...C.pt(`q${x}`, [Q(-x), Q(-6, x)], '', { pen: 'b' })]), 'y＝6/x の上の、座標が整数の8個の点', { names: { h: 'y=[6/x]' } });
})();
export const points: Point[] = [
  { title: '比例を使って予想する', text: '「1つ分がいつも同じ」なら、**比例とみなせる**。1組をはかれば、式 $y=ax$ が作れて、はかっていないことも予想できる。', lines: [say('20個で 50 g のクリップが 150 g ある。何個？'), eq('50', 'a×20" → "a=2.5"　→　"y=2.5x'), eq('150', '2.5x" → "x=60"（個）"')], lab: weightLab, warn: '形や大きさがばらばらなものは、比例とはみなせない。', ex: vals('weight', [20, 50, 150], ['clip', 'g']) },
  { title: 'どこまで使えるか（変域）', text: '式は、いつまでも使えるとはかぎらない。線香は**燃えつきたら終わり**、水そうは**いっぱいになったら終わり**、ばねは**重すぎるとのびきる**。場面から、$x$ の変域を考えよう。', play: burnPlay, lines: [eq('y', '3x'), ctr('0≦x≦40')], warn: '式だけ書いて、変域をわすれないように。', ex: vals('burn', [120, 5, 15], ['rule']) },
  { title: '反比例を使う', text: '**かけた答えがいつも同じ**なら、反比例。歯車では、かみ合う歯の数（歯の数×回転数）が、A と B で同じになる。', lines: [say('24枚の歯車が 10回転。32枚の歯車は？'), eq('a', '24×10=240'), eq('y', '240÷32=7.5"（回転）"')], lab: gearLab, ex: vals('gear', [24, 10, 32], ['t']) },
  { title: '比例か、反比例か', text: '一定なのが**商なら比例**、**積なら反比例**。\n歯車・水そう・てんびん・電子レンジ・人数と日数・視力は、どれも積が一定。', lines: [ctr('"比例："y÷x=a'), ctr('"反比例："x×y=a')], warn: '「ふえる・へる」だけで決めない。単位（分と秒など）も、そろえてから計算しよう。', ex: vals('abc', [1200], ['dist', 'a']) },
  { title: '進むようすのグラフ', text: '同じ速さで進むと、グラフは**原点を通る直線**。速いほど、急になる。', lab: walkLab, warn: '駅に着いたら、グラフはそこで終わり。その先の時間を、式に入れないようにしよう。', ex: vals('walk', [80, 60, 1200, 9]) },
  { title: 'たての差と、よこの差', text: '#c{たての差}は、同じ時間での**道のりの差**。\n#b{よこの差}は、同じ場所に着く**時間の差**。', fig: diffFig, warn: '何を聞かれているかを見て、たてかよこかを決めよう。', ex: vals('arrive', [80, 60, 1200], ['diff']) },
  { title: '2つのグラフの交点', text: '交点の座標は、**どちらの式にも合う**。座標を入れれば、比例は商、反比例は積で、比例定数が分かる。', lab: crossLab, ex: vals('crossp', [2, 6]) },
  { title: 'グラフと図形の面積', text: '**軸に重なる辺や、軸に平行な辺**を底辺にすると、長さが座標から分かる。双曲線の上の点からできる長方形の面積は、いつも比例定数と同じ。', lab: footLab, warn: '座標が負の数のときは、符号をとって長さにする。長さは、いつも正の数。', ex: vals('tri', [12, 3, 5], ['x', 'oab']) },
  { title: '座標が整数の点', text: '$x$ 座標も $y$ 座標も整数になるのは、$x$ が**比例定数の約数**のとき。$y=[6/x]$ なら、約数は $1$、$2$、$3$、$6$ の4個で、負のほうにも4個。合わせて**8個**。', fig: latFig, warn: '$1$ とその数自身、それから、**負の数**をわすれやすい。', ex: vals('lat', [6], ['all']) },
  { title: '動く点と面積', text: '変わる長さを $x$ で表して、面積の公式に入れる。P が動ける所までが、$x$ の変域。', lab: dotLab, warn: '底辺と高さは、垂直な2つの長さをえらぶ。', ex: vals('dot', [6, 10, 2], ['rect']) },
  { title: 'かたまりの比例', text: '「$y-2$ が $x+1$ に比例」は、**かたまりを1つの文字と同じに見る**。左辺もかたまりのまま書こう。', lines: [ctr('#c{y-2}=a#b{(x+1)}'), ctr('#c{11-2}=a#b{(2+1)}" より "a=3'), ctr('y=3x+5')], warn: '$y=a(x+1)$ としてしまうのが、よくあるまちがい。', ex: vals('shift', [2, 1, 2, 11, 4], ['p']) },
];
