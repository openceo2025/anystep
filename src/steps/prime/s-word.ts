/* 解き方（その3）：文章題（タイル・バス・くりかえし・分ける）と、最大公約数・最小公倍数・あまりから数を求める問題。 */
import { choose as choose0, steps, type Builder } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import type { Scene } from '../../figure/scene.ts';
import { vennFig, type VennOpt } from './figs.ts';
import { barFig, lineFig } from './figs3.ts';
import { pairsFig, rectFig, shareFig, tilesFig, timeFig, type Goods } from './figs2.ts';
import { andMx, divisors, facMx, factor, flat, gcdAll, lcmAll, listMx, pensFor, sameNum, type Pens } from './num.ts';
import { rungSteps } from './s-div.ts';
import { whyAgain, whyBigger, whyOverlap, whyPart, whyRows, whyShareOut, whyTimes } from './whys2.ts';
import { whyCoprime, whyGL, whyJoin, whyMeet, whyPairs, whyRemain, whyShare, whyShort, whyTile } from './whys.ts';

type NgList = Parameters<typeof choose0>[2];
/** まちがいの選択肢から、答えの数が同じになるものを除く */
const choose = (q: string, ok: string, ng: NgList, good?: string): Quiz[] => choose0(q, ok, ng, good, sameNum);
const GL = { g: '最大公約数', l: '最小公倍数' } as const;

/** 「どちらを使う？」の手。文章題は、ここがいちばん大切 */
export function decide(b: Builder, what: 'g' | 'l', o: { line: Line | Line[]; goal: string; desc: string; fig: Scene; why: Why; no: string; q?: string }): void {
  const other = what === 'g' ? 'l' : 'g';
  b.add(o.line, {
    label: `${GL[what]}だと気づく`,
    goal: o.goal,
    desc: o.desc,
    fig: o.fig,
    why: o.why,
    quiz: choose(o.q ?? 'どれを使えばよい？', GL[what], [
      [GL[other], o.no],
      ['2つの数の差', '差では、どちらもわりきれる（そろう）とは、かぎらないよ'],
    ]),
  });
}

/* ---- 長方形とタイル ---- */

export function solveTile(H: number, W: number, how: 'cut' | 'join'): KitSolution {
  const b = steps();
  if (how === 'cut') {
    const g = gcdAll([H, W]),
      /* ためしに切ってみる大きさ。答えの1辺は、まだ見せない */
      part = [2, 3, 5, 7].map((p) => (g % p === 0 ? g / p : 0)).find((x) => x > 1),
      ny = H / g,
      nx = W / g;
    b.start([], { label: '図に書く', desc: `たて $${H}'cm'$、よこ $${W}'cm'$。すき間なく、同じ大きさの正方形に分ける`, goal: 'いちばん大きい正方形の1辺を求める', fig: rectFig(H, W) });
    decide(b, 'g', { line: eq('"1辺"', `${H}"と"${W}"の公約数"`), goal: '正方形の1辺が、どんな数かを考える', desc: `1辺の長さは、$${H}$ も $${W}$ もわりきる数。いちばん大きくしたいから、最大公約数`, fig: part ? rectFig(H, W, part, { side: true }) : rectFig(H, W), why: whyTile(H, W), no: 'それだと、タイルがもとの長方形より大きくなってしまうよ' });
    rungSteps(b, [H, W], 'g', { fold: true, goal: `${H} と ${W} の最大公約数を求める` });
    b.add(eq('"1辺"', `#c{${g}'cm'}`), {
      label: '正方形にもどす',
      goal: '求めた数が、何の長さかを たしかめる',
      desc: `1辺 $${g}'cm'$ の正方形なら、たてもよこも、ぴったり分けられる`,
      fig: rectFig(H, W, g, { side: true, hot: true }),
      quiz: choose(`$${g}$ は、何を表している？`, '正方形の1辺の長さ', [['正方形の枚数', `$${g}$ は、たてとよこの長さをわりきる数だったね`], ['正方形の面積', '面積は、1辺×1辺だよ']]),
    });
    b.add([eq('"たて"', `${H}÷${g}=${ny}"（枚）"`), eq('"よこ"', `${W}÷${g}=${nx}"（枚）"`), eq('"ぜんぶ"', `${ny}×${nx}=#c{${ny * nx}"（枚）"}`)], {
      label: '枚数を求める',
      goal: '正方形が何枚できるかを求める',
      desc: `たてに $${ny}$ 枚、よこに $${nx}$ 枚ならぶから、$${ny}×${nx}=${ny * nx}$（枚）`,
      why: whyRows(ny, nx),
      quiz: choose('正方形は、ぜんぶで何枚？', `$${ny}×${nx}=${ny * nx}$（枚）`, [[`$${ny}+${nx}=${ny + nx}$（枚）`, 'たてに何枚、よこに何枚ならぶかを考えて、かけよう'], ny * nx !== g ? [`$${g}$ 枚`, `$${g}$ は、1辺の長さだよ`] : null, [`$${H}×${W}÷${g}=${(H * W) / g}$（枚）`, `面積でわるなら、正方形の面積 $${g}×${g}$ でわるよ`]]),
    });
    return b.done({ answer: `1辺 $${g}'cm'$ の正方形が $${ny * nx}$ 枚`, check: `面積でたしかめると、$${H}×${W}=${H * W}$、$${g}×${g}×${ny * nx}=${g * g * ny * nx}$。同じになる。`, doneGoal: 'ぴったり分けられた！' });
  }
  const L = lcmAll([H, W]),
    ny = L / H,
    nx = L / W;
  b.start([], { label: '図に書く', desc: `たて $${H}'cm'$、よこ $${W}'cm'$ の紙を、同じ向きにならべて正方形を作る`, goal: 'いちばん小さい正方形の1辺を求める', fig: tilesFig(H, W, L, 1, 1) });
  decide(b, 'l', { line: eq('"1辺"', `${H}"と"${W}"の公倍数"`), goal: '正方形の1辺が、どんな数かを考える', desc: `たては $${H}$ の倍数、よこは $${W}$ の倍数。等しくなる、いちばん小さい長さだから、最小公倍数`, fig: tilesFig(H, W, L, Math.max(1, Math.min(2, nx - 1)), Math.max(1, Math.min(2, ny - 1))), why: whyJoin(H, W), no: 'ならべると、もとの紙より大きくなるはずだよ' });
  rungSteps(b, [H, W], 'l', { fold: true, goal: `${H} と ${W} の最小公倍数を求める` });
  b.add(eq('"1辺"', `#c{${L}'cm'}`), {
    label: '正方形にもどす',
    goal: '求めた数が、何の長さかを たしかめる',
    desc: `たてもよこも $${L}'cm'$ で、正方形になる`,
    fig: tilesFig(H, W, L, nx, ny, { done: true }),
    quiz: choose(`$${L}$ は、何を表している？`, 'できた正方形の1辺', [['ならべた枚数', '枚数は、このあとで求めるよ'], ['できた正方形の面積', '面積は、1辺×1辺だよ']]),
  });
  b.add([eq('"たて"', `${L}÷${H}=${ny}"（枚）"`), eq('"よこ"', `${L}÷${W}=${nx}"（枚）"`), eq('"ぜんぶ"', `${ny}×${nx}=#c{${ny * nx}"（枚）"}`)], {
    label: '枚数を求める',
    goal: '紙を何枚使ったかを求める',
    desc: `たてに $${ny}$ 枚、よこに $${nx}$ 枚ならぶから、$${ny}×${nx}=${ny * nx}$（枚）`,
    why: whyRows(ny, nx),
    quiz: choose('紙は、ぜんぶで何枚いる？', `$${ny}×${nx}=${ny * nx}$（枚）`, [[`$${ny}+${nx}=${ny + nx}$（枚）`, 'たてに何枚、よこに何枚ならぶかを考えて、かけよう'], [`$${L}$ 枚`, `$${L}$ は、正方形の1辺の長さだよ`], [`$${L}÷${H}=${ny}$（枚）`, 'それは、たてにならぶ枚数。よこにもならんでいるよ']]),
  });
  return b.done({ answer: `1辺 $${L}'cm'$ の正方形。紙は $${ny * nx}$ 枚`, check: `面積でたしかめると、$${L}×${L}=${L * L}$、$${H}×${W}×${ny * nx}=${H * W * ny * nx}$。同じになる。`, doneGoal: '正方形ができた！' });
}

/* ---- 次に同時になるとき ---- */

const clock = (h: number, m: number): string => `${h}"時"${m ? `${m}"分"` : ''}`;
export function solveMeet(a: number, c: number, unit: string, o: { bus?: { h: number; m: number } } = {}): KitSolution {
  const L = lcmAll([a, c]);
  const bus = o.bus;
  const names: [string, string] = bus ? [`"A：${a}分おき"`, `"B：${c}分おき"`] : [`"A：${a}${unit}ごと"`, `"B：${c}${unit}ごと"`];
  const T = (upA: number, upB: number, meet: boolean = false): Scene => timeFig(a, c, L, { upA, upB, meet, names, unit });
  const b = steps();
  const what = bus ? 'バスが出る' : '起こる';
  b.start([], { label: '図に書く', desc: bus ? `$${clock(bus.h, bus.m)}$ を「はじめ」として、出る時刻に点をつける` : `いま同時に起きた時を「はじめ」として、起こる時に点をつける`, goal: `次に同時に${what}のは、いつかを求める`, fig: T(0, 0) });
  b.group({
    label: 'それぞれの時を調べる',
    goal: `それぞれ、いつ${what}かを考える`,
    desc: `A は $${a}$ の倍数、B は $${c}$ の倍数の時`,
    quiz: choose(`A が${bus ? '出る' : '起こる'}のは、はじめから何${unit}後？`, `$${a}$、$${2 * a}$、$${3 * a}$、…（$${a}$ の倍数）`, [
      [`${listMx(divisors(a).slice(-3))}（$${a}$ の約数）`, `$${a}$ ${unit}たつごとに、$${a}$ ずつ ふえていくよ`],
      [`$${a}$、$${a + 1}$、$${a + 2}$、…`, `次に${bus ? '出る' : '起こる'}のは、$${a}$ ${unit}後の、また $${a}$ ${unit}後だよ`],
    ]),
  });
  const mult = (x: number): string => [1, 2, 3, 4].map((k) => x * k).join('"、"');
  b.step(ctr(`"A："#a{${mult(a)}"、"…}`), { label: `A に点をつける`, desc: `$${a}$ ${unit}ごとだから、$${a}$ の倍数`, fig: T(L - 1, 0), why: whyTimes(a, unit) });
  b.step(ctr(`"B："#b{${mult(c)}"、"…}`), { label: `B に点をつける`, desc: `$${c}$ ${unit}ごとだから、$${c}$ の倍数`, fig: T(L - 1, L - 1) });
  decide(b, 'l', { line: eq('"同時"', `${a}"と"${c}"の公倍数"`), goal: '「次に同時」が、どんな数かを考える', desc: `同時になるのは、両方の倍数の時。いちばんはじめだから、最小公倍数`, fig: T(L - 1, L - 1), why: whyMeet(a, c, unit), no: `はじめより後で、$${Math.max(a, c)}$ ${unit}よりも前には、そろわないよ` });
  rungSteps(b, [a, c], 'l', { fold: true, goal: `${a} と ${c} の最小公倍数を求める` });
  b.add(eq('"次に同時"', `#c{${L}"${unit}後"}`), {
    label: '図にもどす',
    goal: 'はじめから、どれだけ後かを答える',
    desc: `$${L}$ ${unit}後に、はじめて点がそろう`,
    fig: T(L, L, true),
    why: whyAgain(a, c, unit),
    quiz: choose(`$${L}$ ${unit}後までに、A は何回 ${bus ? '出る' : '起こる'}？（はじめは数えない）`, `$${L}÷${a}=${L / a}$（回）`, [L / c !== L / a ? [`$${L}÷${c}=${L / c}$（回）`, 'それは、B の回数だよ'] : null, [`$${a}$ 回`, `$${a}$ は、間の時間だよ`], [`$${L / a + 1}$ 回`, 'はじめの1回を、数えないようにしよう']]),
  });
  const check = `$${L}÷${a}=${L / a}$、$${L}÷${c}=${L / c}$。どちらもわりきれるから、$${L}$ ${unit}後にそろう。`;
  if (!bus) return b.done({ answer: `$${L}$ ${unit}後`, check, doneGoal: '次に同時になる時が分かった！' });
  const t = bus.h * 60 + bus.m + L,
    day = Math.floor(t / 1440),
    h = Math.floor((t % 1440) / 60),
    m = t % 60;
  const dh = Math.floor(L / 60),
    dm = L % 60;
  const ans = `${day === 1 ? '次の日の ' : day > 1 ? `${day}日後の ` : ''}$${clock(h, m)}$`;
  const span = dh ? `${dh}"時間"${dm ? `${dm}"分"` : ''}` : `${dm}"分"`;
  b.add([...(dh ? [eq(`${L}"分"`, span)] : []), eq(`${clock(bus.h, bus.m)}"の "${span}"後"`, `#c{${clock(h, m)}}`, '→')], {
    label: '時刻になおす',
    goal: '何時何分かを答える',
    desc: `${dh ? `$60$ 分で $1$ 時間だから、$${L}$ 分は $${span}$。` : ''}$${clock(bus.h, bus.m)}$ から進めると、${ans}`,
    why: { title: '分が 60 をこえたら、どうするの？', rule: '$60$ 分で $1$ 時間。分の合計から $60$ をひいて、時に $1$ をたす。', blocks: [{ lines: ctr('8"時"50"分の "24"分後 → "8"時"74"分 → "9"時"14"分"') }, { text: `この問題では、$${clock(bus.h, bus.m)}$ に、${dh ? `$${dh}$ 時間${dm ? `と $${dm}$ 分` : ''}` : `$${dm}$ 分`}をたす。` }], warn: '時刻は $100$ ではなく、$60$ でくり上がるよ。' },
    quiz: choose(`$${clock(bus.h, bus.m)}$ の $${L}$ 分後は？`, ans, [
      dh ? [`$${clock((bus.h + Math.floor((bus.m + dm) / 60)) % 24, m)}$`, `$${L}$ 分は、$60$ 分をこえているよ。何時間何分かな`] : null,
      bus.m + dm >= 60 ? [`$${clock((bus.h + dh) % 24, m)}$`, '分が $60$ をこえたら、時が $1$ ふえるよ'] : null,
      [`$${clock((h + 1) % 24, m)}$`, '何時間すすむかを、もう一度見よう'],
      [`$${clock(h, (m + 10) % 60)}$`, '分のたし算を、もう一度見よう'],
    ].filter((x): x is [string, string] => !!x && x[0] !== `$${clock(h, m)}$`)),
  });
  return b.done({ answer: ans, check, doneGoal: '次に同時に出る時刻が分かった！' });
}

/* ---- できるだけ多くの人に分ける ---- */

export interface Share {
  A: number;
  B: number;
  /** 正ならあまり、負ならたりない数 */
  r: number;
  s: number;
}
export function solveShare({ A, B, r, s }: Share): KitSolution {
  const a = A - r,
    c = B - s,
    g = gcdAll([a, c]);
  const gs: [Goods, Goods] = [
    { name: 'みかん', n: a, over: r, pen: 'b' },
    { name: 'りんご', n: c, over: s, pen: 'e' },
  ];
  const b = steps();
  const plain = !r && !s;
  const word = (v: number): string => (v > 0 ? `$${v}$ こあまる` : v < 0 ? `$${-v}$ こたりない` : 'ちょうど分けられる');
  b.start([], { label: '図に書く', desc: plain ? `みかん $${A}$ こと、りんご $${B}$ こ。どちらも、あまりなく分ける` : `みかんは ${word(r)}、りんごは ${word(s)}`, goal: 'できるだけ多い人数を求める', fig: shareFig(gs) });
  if (!plain) {
    const L = (nm: string, X: number, d: number, v: number): Line => eq(`"${nm}"`, d ? `${X}${d > 0 ? '-' : '+'}${Math.abs(d)}=${v}` : `${v}`);
    const W = r > 0 ? whyRemain(A, r) : r < 0 ? whyShort(A, -r) : s > 0 ? whyRemain(B, s) : whyShort(B, -s);
    const [X, d, nm] = r ? [A, r, 'みかん'] : [B, s, 'りんご'];
    b.add([L('みかん', A, r, a), L('りんご', B, s, c)], {
      label: 'ぴったり分けられる数に',
      goal: 'あまり・たりない分を直す',
      desc: 'あまる分はひき、たりない分はたす。すると、ぴったり分けられる数になる',
      fig: shareFig(gs, undefined, { cut: true }),
      why: W,
      quiz: choose(`${nm}が何こなら、ぴったり分けられる？`, `$${X}${d > 0 ? '-' : '+'}${Math.abs(d)}=${X - d}$（こ）`, [
        [`$${X}${d > 0 ? '+' : '-'}${Math.abs(d)}=${X + d}$（こ）`, d > 0 ? 'あまった分は、分けていないよ' : 'あと何こあれば、ぴったりになるかな'],
        [`$${X}$（こ）`, d > 0 ? '$1$ 人分にならずに、あまりが出ているよ' : 'このままでは、たりないよ'],
      ]),
    });
  }
  decide(b, 'g', { line: eq('"人数"', `${a}"と"${c}"の公約数"`), goal: '人数が、どんな数かを考える', desc: `人数は、$${a}$ も $${c}$ もわりきる数。できるだけ多くしたいから、最大公約数`, fig: shareFig(gs, undefined, { cut: true }), why: whyShare(a, c), no: '人数が、ものの数より多くなってしまうよ' });
  rungSteps(b, [a, c], 'g', { fold: true, goal: `${a} と ${c} の最大公約数を求める` });
  b.add([eq('"人数"', `#c{${g}"人"}`), eq('"みかん"', `${a}÷${g}=${a / g}"（こ）"`), eq('"りんご"', `${c}÷${g}=${c / g}"（こ）"`)], {
    label: '1人分を求める',
    goal: '1人が何こずつもらうかを求める',
    desc: `$${g}$ 人に、みかんを $${a / g}$ こずつ、りんごを $${c / g}$ こずつ分ける`,
    fig: shareFig(gs, g),
    why: whyShareOut(g, a, c),
    quiz: choose('1人がもらう みかんは、何こ？', `$${a}÷${g}=${a / g}$（こ）`, [[`$${g}$ こ`, `$${g}$ は、人数だよ`], [`$${c}÷${g}=${c / g}$（こ）`, 'それは、りんごの数だよ'], [`$${a}-${g}=${a - g}$（こ）`, '同じ数ずつ分けるから、わり算だよ'], [`$${a / g + 1}$ こ`, 'わり算を、もう一度見直そう']]),
  });
  const back = (X: number, v: number, d: number): string => (d ? `$${g}×${v / g}${d > 0 ? '+' : '-'}${Math.abs(d)}=${X}$` : `$${g}×${v / g}=${X}$`);
  return b.done({ answer: `$${g}$ 人（みかん $${a / g}$ こ、りんご $${c / g}$ こずつ）`, check: `もどしてみると、みかんは ${back(A, a, r)}、りんごは ${back(B, c, s)}。もとの数になる。`, doneGoal: 'いちばん多い人数が分かった！' });
}

/* ---- 最大公約数・最小公倍数から、もとの数を求める ---- */

export function solveGl(G: number, L: number, A: number): KitSolution {
  const B = (G * L) / A,
    x = A / G,
    y = L / A;
  const fx = factor(x),
    fy = factor(y),
    fg = factor(G);
  const pens = pensFor([...new Set([...fx, ...fy, ...fg].map((q) => q[0]))].sort((p, q) => p - q));
  const Z = { L: flat(fx), M: flat(fg), R: flat(fy) };
  const F = (o: Partial<VennOpt>): Scene => vennFig({ ...Z, names: [`${A}`, 'もう一方'], ...o }, pens);
  const b = steps();
  b.start([eq('"最大公約数"', `${G}`), eq('"最小公倍数"', `${L}`)], { label: '図に書く', desc: `一方の数 $${A}$ を左の輪、もう一方を右の輪に入れて考える`, goal: 'もう一方の数を求める', fig: F({ ask: { L: '？', M: '？', R: '？' } }) });
  b.add(eq('"重なり"', `${G}${G > 1 && facMx(fg) !== `${G}` ? `=${facMx(fg, pens)}` : ''}`), {
    label: '重なりに書く',
    goal: '最大公約数を、図に入れる',
    desc: `輪の重なりは、共通な素数。かけると、最大公約数の $${G}$`,
    fig: F({ ask: { L: '？', R: '？' }, vals: { M: `${G}` }, hot: 'mid' }),
    why: whyOverlap('g'),
    quiz: choose(`最大公約数の $${G}$ は、どこに入る？`, '輪の重なり', [['左の輪の、重ならない所', `そこは、$${A}$ だけがもつ素数の場所だよ`], ['2つの輪の ぜんぶ', 'ぜんぶをかけると、最小公倍数だよ']]),
  });
  b.add(eq('"左だけ"', `${A}÷${G}=${x}`), {
    label: '左だけの部分を求める',
    goal: `${A} の、重なりでない部分を求める`,
    desc: `左の輪ぜんぶで $${A}$。重なりの $${G}$ でわると、左だけの部分は $${x}$`,
    fig: F({ ask: { R: '？' }, vals: { M: `${G}`, L: `${x}` }, hot: 'left' }),
    why: whyPart(G, A),
    quiz: choose(`左だけの部分は、いくつ？`, `$${A}÷${G}=${x}$`, [[`$${A}-${G}=${A - G}$`, '輪の中の数は、たし算ではなく、かけ算でつながっているよ'], [`$${A}$`, `$${A}$ は、重なりも入れた、左の輪ぜんぶだよ`], [`$${L}÷${G}=${L / G}$`, 'それは、右だけの部分も入っているよ']]),
  });
  b.add(eq('"右だけ"', `${L}÷${A}=${y}`), {
    label: '右だけの部分を求める',
    goal: '最小公倍数から、右だけの部分を求める',
    desc: `ぜんぶをかけると最小公倍数の $${L}$。左の輪の $${A}$ でわると、右だけの部分は $${y}$`,
    fig: F({ vals: { M: `${G}`, L: `${x}`, R: `${y}` }, hot: 'all' }),
    why: whyOverlap('l'),
    quiz: choose(`右だけの部分は、いくつ？`, `$${L}÷${A}=${y}$`, [[`$${L}÷${G}=${L / G}$`, '左だけの部分も、まだ入っているよ'], [`$${L}-${A}=${L - A}$`, '輪の中の数は、かけ算でつながっているよ'], [`$${y + 1}$`, 'わり算を、もう一度見直そう']]),
  });
  b.add(eq('"もう一方"', `${G}×${y}=#c{${B}}`), {
    label: '重なりと右をかける',
    goal: 'もう一方の数を求める',
    desc: `右の輪は、重なりの $${G}$ と、右だけの $${y}$。かけて $${B}$`,
    fig: F({ vals: { M: `${G}`, L: `${x}`, R: `${y}` }, hot: 'right', names: [`${A}`, `${B}`] }),
    why: whyGL(G, L, A),
    quiz: choose('もう一方の数は？', `$${G}×${y}=${B}$`, [[`$${y}$`, '右の輪には、重なりの部分も入っているよ'], [`$${x}×${y}=${x * y}$`, '右の輪に入っているのは、重なりと右だけの部分だよ'], [`$${L}-${A}=${L - A}$`, 'かけ算でつながっているよ'], [`$${B + G}$`, 'もう一度、右の輪の中をかけてみよう']]),
  });
  return b.done({ answer: `$${B}$`, check: `2つの数の積は $${A}×${B}=${A * B}$、最大公約数×最小公倍数は $${G}×${L}=${G * L}$。同じになる。`, doneGoal: 'もう一方の数が分かった！' });
}
/** 最大公約数 G、最小公倍数 L になる2つの数の組（小さいほうが先） */
export const pairsGl = (G: number, L: number): [number, number][] =>
  divisors(L / G)
    .filter((x) => x * x <= L / G && gcdAll([x, L / G / x]) === 1)
    .map((x) => [G * x, L / x] as [number, number]);
export function solveGl2(G: number, L: number): KitSolution {
  const K = L / G,
    ps = pairsGl(G, L),
    all = divisors(K).filter((x) => x * x <= K);
  const pens: Pens = pensFor([...new Set([...factor(K), ...factor(G)].map((q) => q[0]))].sort((p, q) => p - q));
  const F = (o: Partial<VennOpt>): Scene => vennFig({ L: [], M: flat(factor(G)), R: [], names: ['1つめ', '2つめ'], ...o }, pens);
  const bad = all.filter((x) => gcdAll([x, K / x]) > 1);
  const b = steps();
  b.start([eq('"最大公約数"', `${G}`), eq('"最小公倍数"', `${L}`)], { label: '図に書く', desc: '2つの数を、2つの輪に入れて考える', goal: '2つの数の組を ぜんぶ求める', fig: F({ ask: { L: '？', M: '？', R: '？' } }) });
  b.add([eq('"1つめ"', `${G}×□`), eq('"2つめ"', `${G}×○`)], {
    label: '□ と ○ でおく',
    goal: '2つの数を、最大公約数を使って表す',
    desc: `重なりは $${G}$。左だけの部分を □、右だけの部分を ○ とする`,
    fig: F({ ask: { L: '□', R: '○' }, vals: { M: `${G}` }, hot: 'mid' }),
    why: whyOverlap('g'),
    quiz: choose('重なりに入る数は？', `最大公約数の $${G}$`, [[`最小公倍数の $${L}$`, 'それは、2つの輪のぜんぶをかけた数だよ'], [`$${L}÷${G}=${K}$`, 'それは、重なりでない部分だよ']]),
  });
  b.add(eq('□×○', `${L}÷${G}=${K}`), {
    label: '□×○ を求める',
    goal: '最小公倍数から、□ と ○ の積を求める',
    desc: `ぜんぶをかけると、$${G}×□×○=${L}$。だから $□×○=${K}$`,
    fig: F({ ask: { L: '□', R: '○' }, vals: { M: `${G}` }, hot: 'all' }),
    why: whyOverlap('l'),
    quiz: choose('$□×○$ は、いくつ？', `$${L}÷${G}=${K}$`, [[`$${L}$`, `重なりの $${G}$ も、かけてあるよ`], [`$${L}-${G}=${L - G}$`, '輪の中の数は、かけ算でつながっているよ'], [`$${G}×${L}=${G * L}$`, 'それは、2つの数の積だよ']]),
  });
  const [p1] = ps;
  b.add(ps.map(([u, v]) => ctr(`□=${u / G}"、"○=${v / G}`)).slice(0, 8), {
    label: '□ と ○ の組をさがす',
    goal: `かけて ${K} になる組をさがす`,
    desc: bad.length ? `$${bad[0]}×${K / bad[0]}$ は、共通の約数 $${gcdAll([bad[0], K / bad[0]])}$ があるので使えない` : `かけて $${K}$ になる、共通の約数が $1$ だけの組`,
    fig: pairsFig(K, divisors(K)),
    why: whyCoprime(G, p1[0] / G, p1[1] / G),
    quiz: choose(`□ と ○ の組は、何とおり？`, `$${ps.length}$ とおり`, [
      bad.length ? [`$${all.length}$ とおり`, `$${bad[0]}$ と $${K / bad[0]}$ には、共通の約数があるよ。それも重なりに入るはず`] : null,
      K > 1 && ps.length > 1 ? [`$${ps.length - 1}$ とおり`, `$1×${K}$ も、わすれずに`] : null,
      [`$${ps.length + 1}$ とおり`, `かけて $${K}$ になる組を、もう一度書き出してみよう`],
    ]),
  });
  b.add(ps.map(([u, v]) => ctr(`${G}×${u / G}=${u}"、"${G}×${v / G}=${v}`)), {
    label: 'もとの数にもどす',
    goal: `最大公約数の ${G} をかける`,
    desc: `□ と ○ に、それぞれ $${G}$ をかける`,
    fig: F({ L: flat(factor(ps[ps.length - 1][0] / G)), R: flat(factor(ps[ps.length - 1][1] / G)), vals: { M: `${G}` }, names: [`${ps[ps.length - 1][0]}`, `${ps[ps.length - 1][1]}`] }),
    quiz: choose(`□ が $${ps[ps.length - 1][0] / G}$、○ が $${ps[ps.length - 1][1] / G}$ のとき、2つの数は？`, andMx(ps[ps.length - 1]), [
      [andMx(ps[ps.length - 1].map((v) => v / G)), `それは □ と ○。重なりの $${G}$ もかけよう`],
      [andMx(ps[ps.length - 1].map((v) => v / G + G)), 'たすのではなく、かけるよ'],
      [andMx([ps[ps.length - 1][0] / G, ps[ps.length - 1][1]]), `$${G}$ は、両方にかけるよ`],
    ]),
  });
  return b.done({ answer: ps.map(andMx).join('、または '), check: ps.map(([u, v]) => `$${u}×${v}=${u * v}$`).slice(0, 4).join('、') + `。どれも $${G}×${L}$ と等しい。`, doneGoal: '2つの数の組が求められた！' });
}

/* ---- あまりから、わる数を求める ---- */

export function solveRem(M: number, r: number, N: number, s: number, what: 'max' | 'all'): KitSolution {
  const a = M - r,
    c = N - s,
    g = gcdAll([a, c]),
    lim = Math.max(r, s),
    ok = divisors(g).filter((d) => d > lim);
  const b = steps(),
    bars = [{ name: `${M}`, unit: '□', rest: r, pen: 'a' as const }, { name: `${N}`, unit: '□', rest: s, pen: 'b' as const }];
  b.start([ctr(`${M}÷□=…" あまり "${r}`), ctr(`${N}÷□=…" あまり "${s}`)], { label: '式に書く', desc: '□ にあてはまる自然数を求める', goal: 'わる数 □ を求める', fig: barFig(bars) });
  b.add([ctr(r ? `${M}-${r}=${a}` : `${M}"はそのまま"`), ctr(s ? `${N}-${s}=${c}` : `${N}"はそのまま"`)], {
    label: 'あまりをひく',
    goal: '□ で わりきれる数にする',
    desc: `あまりをひけば、$${a}$ も $${c}$ も □ でわりきれる`,
    fig: barFig([{ ...bars[0], name: `${a}` }, { ...bars[1], name: `${c}` }], true),
    why: whyRemain(r ? M : N, r || s),
    quiz: choose('□ でわりきれるのは、どの2つ？', andMx([a, c]), [[andMx([M, N]), 'そのままだと、あまりが出るよ'], [andMx([M + r, N + s]), 'あまった分を、たすのかな、ひくのかな']]),
  });
  rungSteps(b, [a, c], 'g', { goal: `□ は ${a} と ${c} の公約数` });
  b.add(ctr(what === 'max' ? `#c{${g}}` : `#c{${ok.join('"、"')}}`), {
    label: 'あまりより大きい数',
    goal: 'わる数は、あまりより大きいことをたしかめる',
    desc: what === 'max' ? `最大公約数の $${g}$ は、あまりの $${lim}$ より大きい。これが、いちばん大きい □` : `公約数は、最大公約数 $${g}$ の約数。${listMx(divisors(g))} のうち、あまりの $${lim}$ より大きいもの`,
    why: whyBigger(r >= s ? M : N, lim, divisors(g).filter((q) => q <= lim).pop() ?? 1),
    quiz:
      what === 'max'
        ? choose('□ にあてはまる、いちばん大きい数は？', `$${g}$`, [[`$${lcmAll([a, c])}$`, `$${Math.max(a, c)}$ より大きい数では、わりきれないよ`], [`$${lim + 1}$`, g % (lim + 1) ? '両方を、わりきれるかな' : 'これでもわりきれるけれど、もっと大きい数があるよ'], [`$${g * 2}$`, 'もう一度、最大公約数を見よう']])
        : choose('□ にあてはまる数は、どれ？', listMx(ok), [divisors(g).length > ok.length ? [listMx(divisors(g)), `わる数は、あまりの $${lim}$ より大きいはずだよ`] : null, ok.length > 1 ? [`$${g}$ だけ`, `$${g}$ の約数も、公約数だよ`] : [`$${g * 2}$`, '両方をわりきれるかな'], [listMx([...ok, g * 2]), `$${g * 2}$ では、わりきれないよ`]]),
  });
  const d = ok[ok.length - 1];
  return b.done({ answer: what === 'max' ? `$${g}$` : listMx(ok), check: `$${d}$ でためすと、$${M}÷${d}=${Math.floor(M / d)}$ あまり $${r}$、$${N}÷${d}=${Math.floor(N / d)}$ あまり $${s}$。あっている。`, doneGoal: 'わる数が求められた！' });
}
/** a でわっても c でわっても r あまる、min 以上でいちばん小さい数 */
export const lremAns = (a: number, c: number, r: number, min: number): number => {
  const L = lcmAll([a, c]);
  return r + L * Math.max(0, Math.ceil((min - r) / L));
};
export function solveLrem(a: number, c: number, r: number, min: number): KitSolution {
  const L = lcmAll([a, c]),
    v = lremAns(a, c, r, min),
    k = (v - r) / L;
  const b = steps();
  const bars = [{ name: '□', unit: `${a}`, rest: r, pen: 'a' as const }, { name: '□', unit: `${c}`, rest: r, pen: 'b' as const }];
  /* なぜ？で使う公倍数は、答えに出てくる最小公倍数とはちがうものにする */
  const M = a * c === L ? 2 * L : a * c;
  b.start([ctr(`□÷${a}=…" あまり "${r}`), ctr(`□÷${c}=…" あまり "${r}`)], { label: '式に書く', desc: `□ は $${min}$ 以上の、いちばん小さい自然数`, goal: '□ にあてはまる数を求める', fig: barFig(bars) });
  b.add(eq(`□-${r}`, `${a}"と"${c}"の公倍数"`), {
    label: 'あまりをひいて考える',
    goal: `${a} でも ${c} でも わりきれる数にする`,
    desc: `あまりの $${r}$ をひくと、$${a}$ でも $${c}$ でもわりきれる。だから公倍数`,
    fig: barFig(bars.map((x) => ({ ...x, name: `□-${r}` })), true),
    why: {
      title: 'なぜ、公倍数＋あまりになるの？',
      rule: `公倍数なら、$${a}$ でも $${c}$ でも、ぴったりわりきれる。そこに $${r}$ をたすと、**どちらも**あまりが $${r}$ になる。`,
      blocks: [{ lines: [ctr(`${M}÷${a}=${M / a}`), ctr(`(${M}+${r})÷${a}=${M / a}" あまり "${r}`), ctr(`(${M}+${r})÷${c}=${M / c}" あまり "${r}`)] }, { text: `たとえば $${M}$ は、$${a}$ と $${c}$ の公倍数。$${r}$ をたすと、どちらもあまりが $${r}$ になっている。` }],
      warn: '先に数をさがしはじめるより、公倍数を考えるほうが早いよ。',
    },
    quiz: choose(`□ から $${r}$ をひいた数は、どんな数？`, `$${a}$ と $${c}$ の公倍数`, [[`$${a}$ と $${c}$ の公約数`, `□ は、$${a}$ や $${c}$ でわられる数だよ`], [`$${a}$ でわると $${r}$ あまる数`, 'あまりの分をひいたあとは、あまりはどうなるかな']]),
  });
  rungSteps(b, [a, c], 'l', { goal: `${a} と ${c} の最小公倍数を求める` });
  b.group({
    label: `${min} 以上になる数をさがす`,
    goal: '公倍数にあまりをたして、条件に合わせる',
    desc: `$${L}×□+${r}$ の形の数を、小さい順に見る。$${min}$ 以上で、はじめての数は $${v}$`,
    quiz: choose(`$${min}$ 以上で、いちばん小さいのは？`, `$${v}$`, [
      [`$${v - r}$`, 'それは公倍数。あまりをたすのを、わすれていないかな'],
      v - L >= 0 && v - L !== v ? [`$${v - L}$`, `$${min}$ 以上になっているかな`] : null,
      [`$${v + L}$`, 'もっと小さい数がないか、見直そう'],
    ]),
  });
  if (k > 0) b.step(ctr(`${L}×${k - 1}+${r}=${v - L}${v - L < min ? `<${min}` : ''}`), { label: '1つ前の数を見る', desc: `$${v - L}$ は、$${min}$ より小さい。まだたりない`, fig: lineFig(L, r, min, k, 1), why: { title: '公倍数は、どうならんでいる？', rule: `公倍数は、**最小公倍数の倍数**。$${L}$、$${L * 2}$、$${L * 3}$、… と、$${L}$ ずつふえる。`, blocks: [{ lines: [0, 1, 2, 3].map((i) => ctr(`${L}×${i}+${r}=${L * i + r}`)), note: `だから、答えになりうる数も $${L}$ ずつふえる` }] } });
  b.step(ctr(`${L}×${k}+${r}=#c{${v}}`), { label: 'あまりをたす', fig: lineFig(L, r, min, k, 2), desc: k ? `$${v}$ は $${min}$ 以上。これが答え` : `$${v}$ は、$${a}$ よりも $${c}$ よりも小さい。商が $0$ で、あまりが $${r}$` });
  return b.done({ answer: `$${v}$`, check: `$${v}÷${a}=${Math.floor(v / a)}$ あまり $${r}$、$${v}÷${c}=${Math.floor(v / c)}$ あまり $${r}$。あっている。`, doneGoal: '条件に合う数が求められた！' });
}
export { whyPairs };
