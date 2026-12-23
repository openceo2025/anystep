/* 「なぜ？」の説明。どれも、その問題の数と図を使って話す（一般の話だけにしない）。
 *
 * 図は順に動くもの（play）を中心にする。文を読まなくても、動きで「そうなるわけ」が伝わるように。 */
import { why } from '../../kit/build.ts';
import type { Why } from '../../kit/theme.ts';
import { calc, calc0, dbl, eq, half, pi, qadd, qdiv, qmul, Q, qnum, sq, tMul, Fm, type Qt, type Rat } from './base.ts';
import { circleToRect, fanToRect, fourDisks, sectorPart, threeCups, threePyr, triHalf, trapTwo, twoDisks, unitCubes } from './fflat.ts';
import type { Scene } from './figs.ts';

const int = (v: Rat): boolean => v.d === 1;

/* ---- 柱 ---- */

/** 柱は、底面が積み重なったもの */
export function whyLayers(f: Fm, S: Qt, h: Rat, play: Scene[], round: boolean = false): Why {
  const V = tMul(S, h);
  return why(
    'なぜ、底面積×高さで体積が出るの？',
    '柱は、#b{底面}と同じ形が、#c{高さ}のぶんだけ積み重なった立体。だから、1だん分に高さをかければいい。',
    [
      {
        play,
        note: int(h)
          ? `高さ 1 cm の1だん分は、$${f.q(S)}×1=${f.u(S, 'cm3')}$。それが ${h.n} だんで、$${f.q(S)}×${h.n}=${f.u(V, 'cm3')}$`
          : `高さ 1 cm の1だん分は、$${f.q(S)}×1=${f.u(S, 'cm3')}$。高さはその $${f.n(h)}$ 倍だから、$${f.q(S)}×${f.n(h)}=${f.u(V, 'cm3')}$`,
      },
    ],
    round ? '高さは、2つの底面のあいだの長さ。底面に**垂直**にはかる。' : '柱の#c{高さ}は、2つの底面のあいだの長さ。底面の図形の中にある高さとは、べつのもの。',
  );
}
/** 体積の単位 */
export function whyCm3(box: [Rat, Rat, Rat] | null): Why {
  const own = box && box.every((v) => int(v) && v.n <= 9);
  const [a, b, h] = own ? box.map((v) => v.n) : [4, 3, 2];
  return why(
    '体積の単位は、なぜ cm³ なの？',
    '1 cm³ は、1辺 1 cm の立方体の大きさ。体積は、その立方体が**何個分か**を表す数。',
    [
      { play: h > 1 ? unitCubes(a, b, h, 3) : [...unitCubes(a, b, 1, 1), ...unitCubes(a, b, 1, 1)], note: `${own ? '' : 'たとえば、この図の直方体なら、'}1だんに $${a}×${b}=${a * b}$ 個、それが ${h} だんで $${a * b * h}$ 個。だから $${a * b * h}'cm'^3$` },
      { text: "面積の cm² に、高さの cm をかけるから cm³。$'cm'×'cm'×'cm'$ で、cm を3回かけた形になっている。" },
    ],
    '長さは cm、面積は cm²、体積は cm³。どれを求めたのかを考えて、単位を書こう。',
  );
}
/** 三角形の面積 */
export function whyTri(f: Fm, a: Rat, h: Rat, d: { a: number; h: number; x: number }): Why {
  const T = qmul(a, h);
  return why(
    'なぜ、三角形の面積は半分にするの？',
    '三角形は、底辺と高さが同じ長方形の、ちょうど半分だから。',
    [{ play: triHalf(d.a, d.h, d.x, f.u(a), f.u(h)), note: `長方形なら $${f.n(a)}×${f.n(h)}=${f.n(T)}$。三角形はその半分で、$${f.u(half(T), 'cm2')}$` }],
    '底辺と高さは、**垂直**に交わる2つの長さ。ななめの辺の長さは使わない。',
  );
}
/** 台形の面積 */
export function whyTrap(f: Fm, a: Rat, c: Rat, h: Rat, d: { a: number; c: number; h: number; x: number }): Why {
  const s = Q(a.n * c.d + c.n * a.d, a.d * c.d);
  return why(
    'なぜ、台形は（上底＋下底）をたすの？',
    '同じ台形をさかさにしてくっつけると、平行四辺形になる。台形はその半分。',
    [{ play: trapTwo(d.a, d.c, d.h, d.x, f.u(a), f.u(c), f.u(h)), note: `平行四辺形の底辺は $${f.n(a)}+${f.n(c)}=${f.n(s)}$ cm。面積は $${f.n(s)}×${f.n(h)}=${f.n(qmul(s, h))}$、その半分で $${f.u(half(qmul(s, h)), 'cm2')}$` }],
    '最後に $×[1/2]$ をわすれないように。',
  );
}
/** 円の面積 */
export function whyCircle(f: Fm, r: Rat): Why {
  return why(
    'なぜ、円の面積は π×半径×半径なの？',
    '円を細く切ってならべかえると、長方形に近づくから。',
    [
      { play: circleToRect(3, { r: f.u(r), w: f.u(pi(r)) }), ms: 700, note: `たては半径で $${f.n(r)}$ cm。横は円周の半分で、$2π×${f.n(r)}÷2=${f.pi(r)}$ cm` },
      { lines: [calc0(`${f.n(r)}×${f.pi(r)}`), calc(`π×${f.n(r)}^2`), calc(f.u(pi(sq(r)), 'cm2'))], note: 'たて×横 が、円の面積' },
    ],
    qnum(r) === 2 ? '「半径×半径」であって、「直径×直径」ではないよ。直径しか書いていないときは、先に半分にしよう。' : `$${f.n(r)}^2$ は $${f.n(r)}×${f.n(r)}=${f.n(sq(r))}$。$${f.n(r)}×2$ ではないよ。`,
  );
}
/** 直径 → 半径 */
export const whyDia = (f: Fm, d: Rat, fig: Scene): Why =>
  why(
    'なぜ、直径のままではいけないの？',
    '円の面積や円周の式に出てくるのは、**中心から**円までの長さ、つまり半径だから。',
    [
      { fig, note: `直径 $${f.n(d)}$ cm は、円のはしからはしまで。中心からは、その半分` },
      { lines: [eq('正しい', `π×${f.n(half(d))}^2=${f.pi(sq(half(d)))}`), eq('直径のまま', `π×${f.n(d)}^2=${f.pi(sq(d))}`)], note: '直径のまま計算すると、面積が4倍になってしまう' },
    ],
    '問題の図の線が、中心から出ているか、はしからはしまでか、かならず確かめよう。',
  );

/* ---- 錐 ---- */

export function whyThird(kind: 'cone' | 'pyr', col: string): Why {
  const cups = { play: threeCups(3, 4), ms: 700, note: '円錐の容器いっぱいの水を、底面も高さも同じ円柱の容器にうつすと、ちょうど **3杯** でいっぱいになる' };
  const cube = { play: threePyr(), note: '立方体は、形も大きさも同じ **3つの四角錐** に分けられる。1つ分は、立方体の $[1/3]$' };
  return why(
    'なぜ、柱の3分の1になるの？',
    '錐の体積は、底面も高さも同じ柱の、ちょうど $[1/3]$。円錐でも角錐でも同じ。',
    kind === 'cone' ? [cups, cube] : [cube, cups],
    `見た目で「半分くらい」と思いやすいけれど、$[1/2]$ ではなく $[1/3]$。わすれると、柱の体積 $${col}$ のままになってしまう。`,
  );
}
/** 高さと母線（側面の三角形の高さ） */
export function whyHeight(f: Fm, h: Rat, l: Rat | null, fig: Scene, pyr: boolean = false): Why {
  const L = pyr ? '側面の三角形の高さ' : '母線';
  return why(
    `${pyr ? '錐の高さと、' : '高さと'}${L}は、どうちがうの？`,
    `#c{高さ}は、頂点から底面へ**まっすぐ下に**はかった長さ。体積で使うのは、こちらだけ。`,
    [
      { fig, note: l ? `$${f.n(h)}$ cm が#c{高さ}、$${f.n(l)}$ cm が#d{${L}}` : '頂点から底面へ、垂直に下ろした点線が高さ' },
      { text: `柱に積み重ねるときの厚さは、まっすぐ上にはかる。ななめの面にそった#d{${L}}は、高さよりも長い。` },
    ],
    `#d{${L}}は、側面積を求めるときに使う。`,
  );
}
/** 3 で約分したあとの、かけ算の形。どちらも 3 でわれないときは、分子だけを先にかけた形。p は、底面積につく π */
export const thirdOf = (f: Fm, S: Rat, h: Rat, p: string = ''): string =>
  S.d === 1 && S.n % 3 === 0 ? `${f.n(qdiv(S, Q(3)))}${p}×${f.n(h)}` : h.d === 1 && h.n % 3 === 0 ? `${f.n(S)}${p}×${f.n(qdiv(h, Q(3)))}` : qmul(S, h).d === 1 ? `[${f.n(qmul(S, h))}${p}/3]` : '';
/** 先に約分 */
export function whyReduce(a: string, b: string, k: number, mid: string, done: string): Why {
  return why('なぜ、先に約分していいの？', 'かけ算は、どこから計算しても答えが同じ。先に約分すると、数が小さいまま計算できる。', [
    { lines: [calc0(`[1/${k}]×${a}×${b}`), ...(/\[/.test(a + b) ? [] : [calc(`[${a}×${b}/${k}]`)]), ...(mid === done || !mid ? [] : [calc(mid)]), calc(done)], note: `$[1/${k}]$ をかけるのは、${k} でわるのと同じ` },
  ]);
}

/* ---- 表面積 ---- */

export const whySurface = (play: Scene[], faces: string, warn: string): Why =>
  why('表面積って、どこの面積のこと？', '表面積は、立体の外がわの面を**ぜんぶ**合わせた面積。展開図にひらくと、どの面も1回ずつ見える。', [{ play, note: faces }, { text: '体積は「中にどれだけ入るか」、表面積は「まわりをぴったり包む紙の広さ」。' }], warn);
/** 角柱の側面の横 */
export const whyEdge = (play: Scene[], sum: string, n: number): Why =>
  why('側面は、なぜ1つの長方形になるの？', '側面の長方形をならべると、たての長さがどれも柱の高さで同じ。だから、ぜんぶつながって大きな1つの長方形になる。', [
    { play, note: `まきもどすと、横の辺が、底面の ${n} つの辺を1周する。だから横の長さは、底面のまわりの長さで $${sum}$ cm` },
  ], '面を1つずつ計算してたしても、同じ答えになる。まとめて計算するほうが、まちがいが少ない。');
/** へこんだ形のまわり */
export const whyDent = (figs: Scene[], f: Fm, W: Rat, T: Rat): Why =>
  why('へこんでいるのに、まわりは同じなの？', 'へこんだ所の辺を外がわへ動かすと、大きい長方形のまわりの長さと同じになる。', [{ play: figs, note: `だから、まわりの長さは $(${f.n(W)}+${f.n(T)})×2$` }], '辺を1つずつたしても同じ。数え落としに気をつけよう。');
/** 円柱の側面の横 */
export const whyRoll = (f: Fm, r: Rat, play: Scene[]): Why =>
  why('側面の横の長さは、なぜ底面の円周なの？', '長方形をくるっと巻いて筒にすると、横の辺が、底面の円のまわりにぴったり重なるから。', [
    { play, note: `円のまわりをまっすぐにのばすと、長方形の横の辺と同じ長さ。円周は $2π×${f.n(r)}=${f.pi(dbl(r))}$ cm` },
  ], `横の長さを、半径の $${f.n(r)}$ cm や、直径の $${f.n(dbl(r))}$ cm にしないように。`);
/** 円錐の側面積 */
export function whyFan(f: Fm, r: Rat, l: Rat): Why {
  const sw = Math.min(300, Math.max(50, (360 * qnum(r)) / qnum(l)));
  return why(
    '側面積は、なぜ π×母線×半径なの？',
    '側面のおうぎ形を細く切ってならべかえると、長方形に近づくから。',
    [
      { play: fanToRect(5, sw, { l: f.u(l), arc: f.u(pi(dbl(r))), w: f.u(pi(r)) }), ms: 700, note: `たては#d{母線}で $${f.n(l)}$ cm。横は弧の半分で、$${f.pi(dbl(r))}÷2=${f.pi(r)}$ cm` },
      { lines: [calc0(`${f.n(l)}×${f.pi(r)}`), calc(f.u(pi(qmul(l, r)), 'cm2'))], note: 'たて×横。だから、π×母線×半径 と同じになる' },
    ],
    'かけるのは、#d{母線}と、#b{底面の円}の半径。高さは使わない。',
  );
}
/** おうぎ形の弧 ＝ 底面の円周 */
export const whyArc = (f: Fm, r: Rat, play: Scene[]): Why =>
  why('弧の長さは、なぜ底面の円周と同じなの？', '組み立てるとき、おうぎ形の弧が、底面の円のまわりにぴったりくっつくから。', [{ play, note: `底面の円周は $2π×${f.n(r)}=${f.pi(dbl(r))}$ cm。だから弧の長さも $${f.pi(dbl(r))}$ cm` }], 'おうぎ形の**半径は母線**、**弧は底面の円周**。この2つを取りちがえないように。');
/** 円錐の側面がおうぎ形になるわけ */
export const whyOpen = (f: Fm, l: Rat, play: Scene[]): Why =>
  why('円錐の側面は、なぜおうぎ形になるの？', '頂点から底面のふちまでの長さは、どこも母線と同じ。だから、平らにひらくと、円の一部になる。', [{ play, note: `おうぎ形の半径は、#d{母線}と同じ $${f.n(l)}$ cm` }], '半径が2つ出てくる。**おうぎ形の半径**は母線、**底面の半径**は下の円の半径。');
/** 中心角から、弧の長さを出す */
export function whyPart(f: Fm, r: Rat, l: Rat, ang: Rat): Why {
  const k = `[${f.n(ang)}/360]`,
    q = f.n(qdiv(ang, Q(360)));
  return why(
    '弧の長さは、なぜ円周の一部になるの？',
    'おうぎ形は、円を中心角の分だけ切り取った形。弧の長さも、円周の同じ割合になる。',
    [
      { fig: sectorPart(f.u(l), Math.min(340, Math.max(24, qnum(ang))), `${f.n(ang)}°`, f.u(pi(dbl(r)))), note: `点線の円をぜんぶまわると 360° で、長さは $2π×${f.n(l)}=${f.pi(dbl(l))}$ cm` },
      { lines: q === k ? [calc0(`${f.pi(dbl(l))}×${k}`), calc(f.pi(dbl(r)))] : [calc0(`${f.pi(dbl(l))}×${k}`), calc(`${f.pi(dbl(l))}×${q}`), calc(f.pi(dbl(r)))], note: `弧は、360° のうちの $${f.n(ang)}°$ の分だけ` },
    ],
    '分母は、いつも 360。円ぜんぶの中心角が 360° だから。',
  );
}
/** 底面がおうぎ形の柱で、底面積を出すところ */
export function whyPie(f: Fm, r: Rat, ang: Rat): Why {
  const k = `[${f.n(ang)}/360]`,
    part = `[${ang.n}/${360 * ang.d}]`,
    all = pi(sq(r)),
    q = qdiv(ang, Q(360));
  return why(
    'なぜ、中心角を 360 でわった数をかけるの？',
    'おうぎ形は、円を中心で切り分けた1切れだから。1周 360° のうちの、中心角の分だけの広さになる。',
    [
      { fig: sectorPart(f.u(r), Math.min(340, Math.max(24, qnum(ang))), `${f.n(ang)}°`, ''), note: `点線の円ぜんぶの面積は $${f.u(all, 'cm2')}$。中心角が $${f.n(ang)}°$ だから、その $${ang.d === 1 ? k : part}$ だけ` },
      { text: 'たとえば 90° なら、円を4つに切った1つ分。$[90/360]=[1/4]$ で、たしかに4分の1になる。' },
      { lines: [calc0(`${f.pi(all.c)}×${new Fm(false).n(q)}`), calc(f.u(tMul(all, q), 'cm2'))] },
    ],
    '180 ではなく、360 でわる。円ぜんぶの中心角が 360° だから。',
  );
}
/** 中心角 */
export function whyAng(f: Fm, r: Rat, l: Rat, ang: Rat): Why {
  return why(
    '中心角は、どうやって決まるの？',
    '同じ半径なら、おうぎ形の弧の長さは中心角に比例する。弧が円周の何倍かが分かれば、中心角も分かる。',
    [
      { fig: sectorPart(f.u(l), Math.min(340, Math.max(24, qnum(ang))), `${f.n(ang)}°`, f.u(pi(dbl(r)))), note: `点線の円をぜんぶまわると、$2π×${f.n(l)}=${f.pi(dbl(l))}$ cm` },
      { lines: [calc0(`[${f.pi(dbl(r))}/${f.pi(dbl(l))}]`), calc(f.n(qdiv(r, l)))], note: `弧は、円周の $${f.n(qdiv(r, l))}$ 倍。だから中心角も、360° の $${f.n(qdiv(r, l))}$ 倍` },
    ],
    '中心角は、底面の半径と母線だけで決まる。高さは関係しない。',
  );
}

/* ---- 球 ---- */

export const whyBallV = (f: Fm, r: Rat, play: Scene[]): Why =>
  why('球の体積は、どこからくるの？', '球の体積は、球がぴったり入る円柱の $[2/3]$ になることが分かっている。', [
    { play, note: `円柱の体積は $π×${f.n(r)}^2×${f.n(dbl(r))}=${f.pi(qmul(sq(r), dbl(r)))}$。その $[2/3]$ で、$${f.u(pi(qmul(Q(4, 3), qmul(sq(r), r))), 'cm3')}$` },
    { lines: [calc0('π×r^2×2r×[2/3]'), calc('[4/3]πr^3')], note: '半径を $r$ として書くと、公式と同じ形になる' },
  ], '体積は半径を**3回**かける。表面積は**2回**。単位の cm³・cm² の数と同じ、とおぼえておこう。');
export const whyBallS = (f: Fm, r: Rat, fig: Scene): Why =>
  why('球の表面積は、なぜ円4つ分なの？', '球の表面積は、球がぴったり入る円柱の**側面積**と同じになることが分かっている。', [
    { fig, note: `円柱の側面は、たて $${f.n(dbl(r))}$ cm、横 $2π×${f.n(r)}=${f.pi(dbl(r))}$ cm。面積は $${f.n(dbl(r))}×${f.pi(dbl(r))}=${f.u(pi(qmul(Q(4), sq(r))), 'cm2')}$` },
    { play: fourDisks(f.u(r)), ms: 600, note: `半径 $${f.n(r)}$ cm の円の面積 $${f.pi(sq(r))}$ の、ちょうど4つ分` },
  ], '体積の式 $[4/3]πr^3$ と、取りちがえないように。面積は $r$ を2回かけた $r^2$。');
export const whyFlat = (fig: Scene): Why =>
  why('半球の平らな面も、表面積に入れるの？', '入れる。表面積は、外がわに出ている面をぜんぶ合わせたもの。球を切ると、切り口の#b{円}が外に出てくる。', [
    { fig, note: '丸い面は、球の表面積の半分。それに、平らな#b{円}の面が1つふえる' },
  ], '「球の表面積の半分」だけで止まらないように。りんごを半分に切ると、切り口の分だけ、見える面がふえるのと同じ。');
/** 3乗 */
export const whyCube = (f: Fm, r: Rat): Why =>
  why('3乗は、どうやって計算するの？', '$r^3$ は、同じ数を**3回**かけたもの。', [
    { lines: [calc0(`${f.n(r)}^3`), calc(`${f.n(r)}×${f.n(r)}×${f.n(r)}`), calc(`${f.n(sq(r))}×${f.n(r)}`), calc(f.n(qmul(sq(r), r)))], note: '前から順に、2つずつ計算していく' },
  ], `$${f.n(r)}×3=${f.n(qmul(r, Q(3)))}$ としないように。`);

/* ---- 組み合わせ・くりぬき ---- */

export const whyPi = (f: Fm, a: Rat, b: Rat, op: '+' | '-', more: readonly Rat[] = []): Why => {
  /* 3つ以上のたし算は、ぜんぶ書く（はじめの2つだけだと、その問題の答えにならない） */
  if (more.length) {
    const all = [a, b, ...more],
      sum = all.reduce((x, y) => qadd(x, y), Q(0));
    return why('π がついた数は、どうやって計算するの？', '$π$ は、$x$ と同じように考えればいい。前についている数どうしを計算する。', [
      { lines: [calc0(all.map((v) => f.pi(v)).join('+')), calc(`(${all.map((v) => f.n(v)).join('+')})π`), calc(f.pi(sum))], note: `$${all.map((v) => `${f.n(v)}x`).join('+')}=${f.n(sum)}x$ と同じ` },
    ], '$π$ は 3.14… と、どこまでも続く数。答えには $π$ のまま書く。');
  }
  const c = op === '+' ? Q(a.n * b.d + b.n * a.d, a.d * b.d) : Q(a.n * b.d - b.n * a.d, a.d * b.d);
  return why('π がついた数は、どうやって計算するの？', '$π$ は、$x$ と同じように考えればいい。前についている数どうしを計算する。', [
    { lines: [calc0(`${f.pi(a)}${op}${f.pi(b)}`), calc(`(${f.n(a)}${op}${f.n(b)})π`), calc(f.pi(c))], note: `$${f.n(a)}x${op}${f.n(b)}x=${f.n(c)}x$ と同じ` },
  ], '$π$ は 3.14… と、どこまでも続く数。答えには $π$ のまま書く。');
};
/** how：円錐の上は「切り取る」、中の穴は「くりぬく」 */
export const whySplit = (play: Scene[], hole: boolean, a: string, b: string, how: '切り取' | 'くりぬ' = 'くりぬ'): Why =>
  hole
    ? why('なぜ、ひき算で体積が出るの？', `もとの${a}から、${b}の分だけ中身がなくなる。だから、その体積をひけばいい。`, [{ play, note: `${b}を${how === '切り取' ? '切り取る' : 'くりぬく'}と、その体積の分だけ、もとの${a}より小さくなる` }], `${how === '切り取' ? '切り取った' : 'くりぬいた'}分をひくのを、わすれないように。残っているほうの体積を求めるのが目的。`)
    : why('なぜ、分けて計算していいの？', '体積は、立体を分けても、くっつけても、合計が変わらない。', [{ play, note: `${a}と${b}に分けると、どちらも公式が使える形になる` }], '体積では、くっついている面のことは気にしなくてよい。表面積のときは、注意がいる。');
export const whyJoin = (fig: Scene, where: string): Why =>
  why('くっついている面は、なぜ入れないの？', '表面積は、**外からさわれる面**だけの合計。くっついている面は、中にかくれている。', [{ fig, note: `#e{赤い円}が、くっついている面。${where}` }], '1つずつの立体の表面積を求めてからたすと、この面を2回よけいに数えてしまう。');
export const whySpin = (play: Scene[], r: string): Why =>
  why('まわすと、なぜこの立体になるの？', '図形の点は、軸からのきょりを変えずにまわる。だから、どの点も**円**をえがく。', [{ play, note: `軸からのきょりが、そのまま円の半径になる${r}` }], '軸にくっついている辺は、まわっても動かない。軸からはなれている図形をまわすと、まん中に穴があく。');

/* ---- 逆に求める ---- */

export const whyBack = (lines: string[], note: string, warn: string = 'π どうしも約分できる。両方に π があれば、消える。'): Why => why('なぜ、わり算で求められるの？', 'かけ算でできた数は、かけた数でわると、もとの数にもどる。', [{ lines: lines.map((m) => { const [l, r] = m.split('='); return eq(l, r); }), note }], warn);

/* ---- くらべる ---- */

export function whyTimes(f: Fm, k: Rat, r1: Rat, r2: Rat): Why {
  return why('半径が変わると、底面積は何倍になる？', `底面積は「半径×半径」。半径が $${f.n(k)}$ 倍なら、底面積は $${f.n(k)}×${f.n(k)}=${f.n(sq(k))}$ 倍になる。`, [
    { play: twoDisks(qnum(k), f.u(r1), f.u(r2)), note: `面積は、$${f.pi(sq(r1))}$ と $${f.pi(sq(r2))}$。$${f.n(sq(k))}$ 倍になっている` },
  ], `半径が $${f.n(k)}$ 倍だから面積も $${f.n(k)}$ 倍、とはならない。`);
}

/** 半径 × 円周率などを読みやすくした、ただの数 */
export const near = (a: Qt): string => {
  const v = qnum(a.c) * (a.pi ? 3.14 : 1);
  return v >= 100 ? String(Math.round(v)) : String(Math.round(v * 10) / 10);
};
