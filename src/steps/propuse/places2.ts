/* 反比例を使う場面（歯車・水そう・てんびん・電子レンジ・人数と日数・速さ・視力）と、
 * 「A＝B×C で1つを決めたとき」（abc）。解き方の本体は inv.ts。 */
import { Q, qdecPlaces, qdiv, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Kind, WhyBlock } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { paper } from '../../figure/chart.ts';
import { at } from '../../figure/chart.ts';
import { txt, type Scene } from '../../figure/scene.ts';
import { Duo, N, num, T, type Mod } from './base.ts';
import { solveInv, type Inv } from './inv.ts';
import { balance, drawn, gear, gears, oven, rectPic, ring, run, tank, two, work } from './pics.ts';
import { rPos } from './places1.ts';
import { ax, V, type Qty } from './prop.ts';

const qty = (n: string, t: string, u = /^[A-Za-z]/.test(t) ? `'${t}'` : t): Qty => ({ n, u, t });
const num1 = (name: string): Kind['f'][number] => ({ name, ops: '.', size: 's' });
const mod = (kind: Kind, read: (v: Vals) => Omit<Inv, 'k'>): Mod<Inv> => ({
  kind,
  read(v) {
    const p = { k: kind.k, ...read(v) };
    const a = qmul(p.x0, p.y0),
      r = qdiv(a, p.v);
    if (Math.abs(a.n) > 9_999_999 || a.d > 1000 || r.d > 10_000) throw new UserError('途中の数のけた数が多くなります。けた数の少ない数にしてください');
    return p;
  },
  text: (p) => p.title,
  ask: (p) => ({ text: `${p.story}\n${p.q}` }),
  start: (p) => p.goal,
  solve: solveInv,
});
const ceil = (q: Rat): number => Math.ceil(q.n / q.d - 1e-12);

/* ---- 歯車 ---- */

const TEETH: Qty = { ...qty('歯の数', '枚'), int: true },
  TURN: Qty = qty('1分間の回転数', '回転');
/** 歯が1つずつ送られていくようす。かみ合う所で、A も B も同じ数だけ動く */
export function toothFig(ta: number, tb: number, k: number): Scene {
  const [na, nb] = drawn(ta, tb),
    S = 118,
    ra = Math.max(22, Math.min(92, (S * ta) / (ta + tb))),
    rb = S - ra,
    xa = 44 + ra,
    xb = xa + S,
    y = 100;
  return paper(
    [
      ...gear('A', xa, y, ra, na, (-k * 360) / na, 'b'),
      ...gear('B', xb, y, rb, nb, 180 + 180 / nb + (k * 360) / nb, 'c'),
      txt('ka', at(70, 12), `"A が送った歯：${k}枚"`, { pen: 'b', size: 13.5, bold: true }),
      txt('kb', at(248, 12), `"B が動いた歯：${k}枚"`, { pen: 'c', size: 13.5, bold: true }),
    ],
    200,
    `歯車Aが歯を${k}枚送ると、歯車Bも歯が${k}枚動く`,
  );
}
const gearK: Kind = {
  k: 'gear',
  name: '歯車',
  group: '反比例を使う',
  sub: '歯の数と回転数',
  form: '歯の数 {0} の歯車A が、1分間に {1} 回転。\nかみ合う歯車B の{a} {2} のとき、\nもう一方は？',
  f: [{ name: 'A の歯の数', ops: '', size: 's' }, num1('A の回転数'), num1('歯車B の数')],
  o: [{ name: 'B の、分かるもの', items: [{ v: 't', t: '歯の数が' }, { v: 'r', t: '回転数が' }] }],
  ex: [vals('gear', [24, 15, 20], ['t']), vals('gear', [40, 6, 10], ['r']), vals('gear', [18, 20, 45], ['t'])],
};
const gearM = mod(gearK, (v) => {
  const t = rPos(v, 0, gearK, { int: true, max: 300 }),
    n = rPos(v, 1, gearK, { max: 9999 }),
    byT = rOpt(v, 0, ['t', 'r'] as const) === 't',
    q = rPos(v, 2, gearK, { int: byT, max: byT ? 300 : 9999 });
  if (num(t) < 5 || (byT && num(q) < 5)) throw new UserError('歯の数が少なすぎて、歯車がかみ合いません。5枚以上にしてください');
  return {
    X: TEETH, Y: TURN, x0: t, y0: n, v: q, ask: byT ? 'y' : 'x', form: 'same', lone: true,
    pic: gears(num(t), { t: V(t, TEETH), n: V(n, TURN) }),
    idle: (s) => s * Math.min(1.2, 24 / num(t)),
    act: (s) => s * Math.min(1.2, 24 / num(t)),
    total: 'かみ合う歯の数（1分間に送られる歯の数）',
    prod: '歯の数×回転数',
    story: `歯の数が $${V(t, TEETH)}$ の歯車A と、歯車B がかみ合って回っている。A は1分間に $${N(n)}$ 回転する。`,
    q: byT ? `B の歯の数が $${V(q, TEETH)}$ のとき、B は1分間に何回転するだろう。` : `B を1分間に $${N(q)}$ 回転させるには、B の歯の数を何枚にすればよいだろう。`,
    title: `歯${T(N(t))}枚・${T(N(n))}回転の歯車とかみ合う、${byT ? `歯${T(N(q))}枚の歯車` : `${T(N(q))}回転の歯車`}`,
    goal: byT ? '歯車B の、1分間の回転数を求める' : '歯車B の、歯の数を求める',
    why: {
      title: 'なぜ、歯の数×回転数が等しいの？',
      rule: '**A の歯が1枚進むと、B の歯も1枚進む**。だから、1分間に送られる歯の数は、A も B も同じ。',
      blocks: [
        { play: [0, 1, 2, 3, 4].map((k) => toothFig(num(t), byT ? num(q) : Math.max(5, Math.min(300, num(qdiv(qmul(t, n), q)))), k)), note: 'かみ合う所を見よう。歯は、すべらずに1枚ずつ送られる', ms: 1000 },
        { lines: ctr(`#b{"歯の数"}×#c{"回転数"}="送られる歯の数"`), note: `A は1回転で $${V(t, TEETH)}$。1分間に $${N(n)}$ 回転するので、$${N(t)}×${N(n)}$ 枚` },
      ],
      warn: '歯の多い大きな歯車ほど、ゆっくり回る。比例だと思いこまないように。',
    },
    fin: byT
      ? undefined
      : (b, r) => {
          if (r.d === 1) return `$${V(r, TEETH)}$`;
          return notInt(b, `$${N(r)}$ 枚の歯は作れない`, '歯の数は、整数でなければならない。この回転数にぴったり合う歯車は作れない', `$${N(r)}$ 枚。**歯の数が整数にならない**ので、作れない`);
        },
  };
});
/** 答えが、その場面ではありえない数のとき */
function notInt(b: Builder, line: string, desc: string, ans: string): string {
  b.add(say(line), { label: '場面にもどって考える', goal: '答えが、場面に合うかをたしかめる', desc, why: why('計算できたのに、なぜだめなの？', '式は、整数でない数も出してしまう。**場面に合うか**は、自分でたしかめる。', [{ text: '歯や人の数は、1つ、2つと数えるもの。小数や分数にはならない。' }]) });
  return ans;
}

/* ---- 水そう ---- */

const FLOW: Qty = qty('1分間の水の量', 'L'),
  MIN: Qty = qty('時間', '分');
const tankK: Kind = {
  k: 'tank',
  name: '水そうと時間',
  group: '反比例を使う',
  sub: '1分間に入れる・ぬく量と時間',
  form: '毎分 {0} L ずつ水を{a}と、{1} 分かかる。\n{b} {2} のとき、もう一方は？',
  f: [num1('1分間の水の量'), num1('かかる時間'), num1('知りたい所の数')],
  o: [
    { name: '入れる・ぬく', items: [{ v: 'in', t: '入れる' }, { v: 'out', t: 'ぬく' }] },
    { name: '分かる量', items: [{ v: 'x', t: '毎分の量（L）が' }, { v: 'y', t: '時間（分）が' }] },
  ],
  ex: [vals('tank', [6, 20, 8], ['in', 'x']), vals('tank', [4, 45, 30], ['in', 'y']), vals('tank', [15, 12, 9], ['out', 'x'])],
};
const tankM = mod(tankK, (v) => {
  const x0 = rPos(v, 0, tankK),
    y0 = rPos(v, 1, tankK),
    q = rPos(v, 2, tankK),
    out = rOpt(v, 0, ['in', 'out'] as const) === 'out',
    byX = rOpt(v, 1, ['x', 'y'] as const) === 'x',
    full = out ? '空' : 'いっぱい',
    does = out ? 'ぬく' : '入れる';
  return {
    X: FLOW, Y: MIN, x0, y0, v: q, ask: byX ? 'y' : 'x', form: 'twice', ...(byX ? {} : { head: '毎分' }), pic: tank(out),
    total: out ? '水そうに入っていた水の量' : '水そうに入る水の量',
    prod: '1分間の量×時間',
    story: out ? `いっぱいに水が入った水そうがある。毎分 $${V(x0, FLOW)}$ ずつ水をぬくと、$${V(y0, MIN)}$ で空になる。` : `空の水そうに、毎分 $${V(x0, FLOW)}$ ずつ水を入れると、$${V(y0, MIN)}$ でいっぱいになる。`,
    q: byX ? `毎分 $${V(q, FLOW)}$ ずつ${does}と、何分で${full}になるだろう。` : `$${V(q, MIN)}$ で${full}にするには、毎分何 L ずつ${out ? 'ぬけば' : '入れれば'}よいだろう。`,
    title: `毎分${T(N(x0))} L で${T(N(y0))}分の水そう、${byX ? `毎分${T(N(q))} L では何分` : `${T(N(q))}分なら毎分何 L`}`,
    goal: byX ? `${full}になるまでの時間を求める` : `1分間に${does}水の量を求める`,
    why: { title: 'なぜ、積がいつも同じなの？', rule: `**水そうの大きさは変わらない**から。1分間の量×時間は、いつも水そう1つ分の水の量になる。`, note: `1分間の量を2倍にすると、時間は半分ですむ。水の量は、どちらも $${N(x0)}×${N(y0)}=${N(qmul(x0, y0))}$ L`, warn: '「1分間の量がふえると、時間もふえる」ではない。早くすむので、時間はへる。' },
  };
});

/* ---- てんびん ---- */

const WT: Qty = qty('おもりの重さ', 'g'),
  DS: Qty = qty('支点からの距離', 'cm');
const balK: Kind = {
  k: 'bal',
  name: 'てんびん',
  group: '反比例を使う',
  sub: 'つりあう重さと距離（モビールも）',
  form: '左は、支点から {1} cm に {0} g。\n右の{a} {2} のとき、\nつりあうには、もう一方は？',
  f: [num1('左の重さ'), num1('左の距離'), num1('右の数')],
  o: [{ name: '右の、分かるもの', items: [{ v: 'x', t: '重さ（g）が' }, { v: 'y', t: '距離（cm）が' }] }],
  ex: [vals('bal', [30, 20, 40], ['x']), vals('bal', [50, 12, 30], ['y']), vals('bal', [20, 18, 24], ['x'])],
};
const balM = mod(balK, (v) => {
  const w = rPos(v, 0, balK),
    d = rPos(v, 1, balK),
    q = rPos(v, 2, balK),
    byX = rOpt(v, 0, ['x', 'y'] as const) === 'x';
  return {
    X: WT, Y: DS, x0: w, y0: d, v: q, ask: byX ? 'y' : 'x', form: 'same', lone: true,
    pic: balance(num(w), num(d), V(w, WT), V(d, DS)),
    idle: () => -1,
    act: (s) => s - 1,
    total: '左がわの「重さ×距離」',
    prod: '重さ×距離',
    story: `まん中（支点）でささえたてんびんがある。左がわの、支点から $${V(d, DS)}$ の所に、$${V(w, WT)}$ のおもりをつるした。`,
    q: byX ? `右がわに $${V(q, WT)}$ のおもりをつるしてつりあわせるには、支点から何 cm の所につるせばよいだろう。` : `右がわの、支点から $${V(q, DS)}$ の所につるしてつりあわせるには、何 g のおもりがいるだろう。`,
    title: `左 ${T(N(w))} g・${T(N(d))} cm とつりあう、右 ${byX ? `${T(N(q))} g の距離` : `${T(N(q))} cm の重さ`}`,
    goal: byX ? '右のおもりを、どこにつるすかを求める' : '右につるすおもりの重さを求める',
    why: {
      title: 'なぜ、重さ×距離で考えるの？',
      rule: '支点から遠いほど、うでを下げるはたらきが大きい。**距離が2倍なら、重さは半分**でつりあう。',
      blocks: [balWhy(w, d)],
      warn: '重いおもりほど、支点の**近く**につるす。シーソーで、重い人が前にすわるのと同じ。',
    },
  };
});
function balWhy(w: Rat, d: Rat): WhyBlock {
  const D = new Duo({ kind: 'inv', a: num(qmul(w, d)), mx: num(w), my: num(d) * 2, pic: balance(num(w), num(d), V(w, WT), V(d, DS)) });
  return {
    play: [1, 2].map((k) => D.scene({ x: num(w) / k, xt: V(qdiv(w, Q(k)), WT), yt: V(qmul(d, Q(k)), DS), curve: 'all', rect: true, gx: N(qdiv(w, Q(k))), gy: N(qmul(d, Q(k))) }, `右の重さが${k === 1 ? '左と同じ' : '左の半分'}のとき`)),
    note: `右を半分の $${V(qdiv(w, Q(2)), WT)}$ にすると、距離は2倍の $${V(qmul(d, Q(2)), DS)}$ でつりあう`,
    ms: 1500,
  };
}

/* ---- 電子レンジ ---- */

const WAT: Qty = qty('出力', 'W'),
  SEC: Qty = qty('時間', '秒');
/** 秒 → 「2分30秒」 */
const minSec = (s: Rat): string => {
  const m = Math.floor(num(s) / 60),
    r = qmul(Q(1), Q(s.n - m * 60 * s.d, s.d));
  return `${m}分${r.n ? `${N(r)}秒` : ''}`;
};
const wattK: Kind = {
  k: 'watt',
  name: '電子レンジ',
  group: '反比例を使う',
  sub: 'W（ワット）と、あたためる時間',
  form: '{0} W で {1} {a} あたためる食品。\n{2} W では何秒？',
  f: [num1('はじめの出力'), num1('時間'), num1('変えた出力')],
  o: [{ name: '時間の単位', items: [{ v: 's', t: '秒' }, { v: 'm', t: '分' }] }],
  ex: [vals('watt', [500, 120, 600], ['s']), vals('watt', [600, 3, 500], ['m']), vals('watt', [500, 90, 1500], ['s'])],
};
const wattM = mod(wattK, (v) => {
  const w = rPos(v, 0, wattK),
    t = rPos(v, 1, wattK),
    q = rPos(v, 2, wattK),
    isM = rOpt(v, 0, ['s', 'm'] as const) === 'm',
    sec = isM ? qmul(t, Q(60)) : t;
  return {
    X: WAT, Y: SEC, x0: w, y0: sec, v: q, ask: 'y', form: 'same', pic: oven,
    total: 'あたためるのに必要な熱の量',
    prod: '出力×時間',
    story: `電子レンジであたためる食品がある。出力 $${V(w, WAT)}$ では、$${N(t)}${isM ? '分' : '秒'}$ と書いてある。`,
    q: `同じようにあたためるには、$${V(q, WAT)}$ では何秒にすればよいだろう。`,
    title: `${T(N(w))} W で${T(N(t))}${isM ? '分' : '秒'}の食品を、${T(N(q))} W であたためる時間`,
    goal: `$${V(q, WAT)}$ のときの、あたためる時間を求める`,
    why: { title: 'なぜ、出力×時間が同じなの？', rule: '同じ食品を同じ温かさにするには、**必要な熱の量が同じ**だから。1秒に出す熱が2倍なら、半分の時間でよい。', note: '波が太いほど、1秒に出す熱が多い。その分、時間は短くなる', warn: '時間の単位は、**秒にそろえて**計算しよう。1.5分は、1分50秒ではなく 90秒。' },
    ...(isM
      ? {
          pre: (b: Builder, D: Duo) =>
            void b.add(eq(`${N(t)}分`, `${N(t)}×60=#c{${N(sec)}秒}`), {
              label: '単位を秒にそろえる',
              goal: '時間を、秒で表す',
              desc: `1分は60秒。だから、$x=${N(w)}$ のとき $y=${N(sec)}$`,
              fresh: true,
              fig: D.scene({ x: num(w), xt: V(w, WAT), yt: V(sec, SEC), curve: 'no', gx: N(w), gy: N(sec), first: true }, `${T(V(w, WAT))} で ${T(V(sec, SEC))}`),
              why: why('なぜ、秒にそろえるの？', '答えが「2.5分」のようになると、分かりにくいから。はじめに秒にしておけば、そのまま使える。', [{ lines: [ctr(`1分=60秒`), ctr(`${N(t)}分=${N(sec)}秒`)] }]),
              quiz: chooseVal(`$${N(t)}$ 分は、何秒？`, `$${N(sec)}$ 秒`, [[`$${N(qmul(t, Q(100)))}$ 秒`, '1分は 100秒ではなく、60秒だよ'], [`$${N(qmul(t, Q(10)))}$ 秒`, '1分が何秒かを思い出そう'], [`$${N(qdiv(t, Q(60)))}$ 秒`, '分より小さい単位にするから、数は大きくなるよ']]),
            }),
        }
      : {}),
    fin: (b, r) => {
      const whole = r.d === 1 ? r : Q(ceil(r));
      if (r.d !== 1)
        b.add(ctr(`${N(r)}→"約"${N(whole)}"秒"`), { label: '答えの形にする', goal: '時間として、使いやすい数にする', desc: `電子レンジの時間は、整数の秒で合わせる。たりなくならないように、約 $${N(whole)}$ 秒とする`, why: why('答えが整数にならないときは？', '合わせられるのは、整数の秒だけ。**たりなくならない、いちばん小さい整数**にする。', [{ text: `$${N(r)}$ 秒ちょうどには、合わせられない。$${N(Q(whole.n - 1, 1))}$ 秒では少したりないので、切り上げて $${N(whole)}$ 秒にする。` }]) });
      const s = num(whole);
      if (s <= 60) return `$${r.d === 1 ? '' : '約'}${N(whole)}秒$`;
      b.add(ctr(`${N(whole)}秒=${minSec(whole)}`), { label: '分と秒になおす', goal: '時間を、分と秒で表す', desc: `$${N(whole)}÷60=${Math.floor(s / 60)}$${s % 60 ? ` あまり $${s % 60}$` : ''}。だから、${T(minSec(whole))}`, fresh: true, why: why('秒を、分と秒になおすには？', '1分＝60秒なので、60 がいくつ分あるかを見る。', [{ lines: ctr(s % 60 ? `${N(whole)}=60×${Math.floor(s / 60)}+${s % 60}` : `${N(whole)}=60×${Math.floor(s / 60)}`), note: '60 の何倍と、あまりに分ける' }]) });
      return `$${r.d === 1 ? '' : '約'}${N(whole)}秒$（${T(minSec(whole))}）`;
    },
  };
});

/* ---- 人数と日数 ---- */

const HITO: Qty = { ...qty('人数', '人'), int: true };
const WORKS: { v: string; t: string; unit: string; say: string; do: string }[] = [
  { v: 'day', t: '日', unit: '日', say: 'ある仕事', do: 'この仕事' },
  { v: 'hour', t: '時間', unit: '時間', say: '校庭の草取り', do: '同じ草取り' },
  { v: 'min', t: '分', unit: '分', say: 'いすならべ', do: '同じいすならべ' },
];
const workK: Kind = {
  k: 'work',
  name: '人数と日数',
  group: '反比例を使う',
  sub: '仕事を何人で何日',
  form: '{0} 人で {1} {a} かかる仕事。\n{b} {2} のとき、もう一方は？',
  f: [{ name: '人数', ops: '', size: 's' }, num1('かかる日数（時間）'), num1('知りたい所の数')],
  o: [
    { name: '単位', items: WORKS.map(({ v, t }) => ({ v, t })) },
    { name: '分かる量', items: [{ v: 'x', t: '人数が' }, { v: 'y', t: '日数（時間）が' }] },
  ],
  ex: [vals('work', [6, 10, 12], ['day', 'x']), vals('work', [8, 6, 4], ['hour', 'y']), vals('work', [4, 15, 10], ['min', 'x'])],
};
const workM = mod(workK, (v) => {
  const x0 = rPos(v, 0, workK, { int: true }),
    y0 = rPos(v, 1, workK),
    W = WORKS.find((w) => w.v === rOpt(v, 0, WORKS.map((x) => x.v)))!,
    byX = rOpt(v, 1, ['x', 'y'] as const) === 'x',
    q = rPos(v, 2, workK, { int: byX }),
    Y: Qty = qty(W.v === 'day' ? '日数' : '時間', W.unit);
  return {
    X: HITO, Y, x0, y0, v: q, ask: byX ? 'y' : 'x', form: 'twice', pic: work(W.v === 'day' ? '終わるまでの日数' : '終わるまでの時間'),
    total: `仕事の全体の量（1人ですると $${N(qmul(x0, y0))}$ ${W.unit}かかる量）`,
    prod: `人数×${Y.n}`,
    story: `${W.say}を、$${V(x0, HITO)}$ ですると $${V(y0, Y)}$ かかる。どの人も、同じ速さで進めるとする。`,
    q: byX ? `${W.do}を $${V(q, HITO)}$ ですると、何${W.unit}かかるだろう。` : `${W.do}を $${V(q, Y)}$ で終わらせるには、何人いればよいだろう。`,
    title: `${T(N(x0))}人で${T(N(y0))}${W.unit}の仕事、${byX ? `${T(N(q))}人では何${W.unit}` : `${T(N(q))}${W.unit}で終えるには何人`}`,
    goal: byX ? `かかる${Y.n}を求める` : '必要な人数を求める',
    why: { title: `なぜ、人数×${Y.n}が同じなの？`, rule: `**仕事の全体の量は変わらない**から。人数が2倍なら、同じ時間に進む量も2倍になり、${Y.n}は半分ですむ。`, note: `$${N(qmul(x0, Q(2)))}$ 人にふやすと、$${N(y0)}$ ${W.unit}の半分で終わる`, warn: `人数をふやすと、${Y.n}もふえる、とかんちがいしやすい。手つだう人がふえれば、早く終わる。` },
    /* 切り上げたときは、「1人少ないと足りない」ことまで見る */
    chk: (r) => {
      if (byX || r.d === 1) return null;
      const k = ceil(r);
      return `$${k}$ 人なら $${k}×${N(q)}=${N(qmul(Q(k), q))}$ で足りる。$${k - 1}$ 人だと $${k - 1}×${N(q)}=${N(qmul(Q(k - 1), q))}$ で、$${N(qmul(x0, y0))}$ に足りない！`;
    },
    fin: byX
      ? undefined
      : (b, r) => {
          if (r.d === 1) return `$${V(r, HITO)}$`;
          const k = ceil(r);
          b.add(ctr(`${N(r)}→${k}人`), { label: '人数を整数にする', goal: '人数として、ふさわしい数にする', desc: `$${k - 1}$ 人では間に合わない。だから、切り上げて $${k}$ 人`, why: why('なぜ、切り上げるの？', `少ないほうの $${k - 1}$ 人だと、$${N(q)}$ ${W.unit}では終わらないから。`, [{ text: `$${k - 1}$ 人では $${N(qmul(x0, y0))}÷${k - 1}$ で、$${N(q)}$ ${W.unit}より長くかかる。$${k}$ 人なら、$${N(q)}$ ${W.unit}までに終わる。` }]) });
          return `$${k}人$`;
        },
  };
});

/* ---- 速さと時間 ---- */

const RUNS: { v: string; t: string; by: 'walk' | 'bike' | 'car'; X: Qty; Y: Qty; D: string; every: string; per: string }[] = [
  { v: 'walk', t: '分速 m・分', by: 'walk', X: qty('分速', 'm'), Y: qty('かかる時間', '分'), D: 'm', every: '分速', per: '家から駅まで' },
  { v: 'car', t: '時速 km・時間', by: 'car', X: qty('時速', 'km'), Y: qty('かかる時間', '時間'), D: 'km', every: '時速', per: 'A 町から B 町まで' },
];
const speedK: Kind = {
  k: 'speed',
  name: '速さと時間',
  group: '反比例を使う',
  sub: '同じ道のりを、ちがう速さで',
  form: '{a}\n速さ {0} で、{1} かかる道のり。\n{b} {2} のとき、もう一方は？',
  f: [num1('はじめの速さ'), num1('かかる時間'), num1('知りたい所の数')],
  o: [
    { name: '単位', items: RUNS.map(({ v, t }) => ({ v, t })) },
    { name: '分かる量', items: [{ v: 'x', t: '速さが' }, { v: 'y', t: '時間が' }] },
  ],
  ex: [vals('speed', [60, 20, 80], ['walk', 'x']), vals('speed', [40, 3, 60], ['car', 'x']), vals('speed', [75, 16, 6], ['walk', 'y'])],
};
const speedM = mod(speedK, (v) => {
  const R = RUNS.find((r) => r.v === rOpt(v, 0, RUNS.map((x) => x.v)))!,
    byX = rOpt(v, 1, ['x', 'y'] as const) === 'x',
    x0 = rPos(v, 0, speedK),
    y0 = rPos(v, 1, speedK),
    q = rPos(v, 2, speedK),
    a = qmul(x0, y0),
    by = R.by === 'walk' && num(x0) >= 130 ? 'bike' : R.by;
  return {
    X: R.X, Y: R.Y, x0, y0, v: q, ask: byX ? 'y' : 'x', form: 'same', ...(byX ? {} : { head: R.every }), pic: run(by, '"道のりは同じ"'),
    total: '進む道のり',
    prod: '速さ×時間',
    story: `${R.per}、${R.every} $${V(x0, R.X)}$ で進むと、$${V(y0, R.Y)}$ かかる。`,
    q: byX ? `同じ道を${R.every} $${V(q, R.X)}$ で進むと、何${R.Y.t}かかるだろう。` : `同じ道を $${V(q, R.Y)}$ で進むには、${R.every}何 ${R.X.t} で進めばよいだろう。`,
    title: `${R.every}${T(N(x0))} ${R.X.t} で${T(N(y0))}${R.Y.t}の道、${byX ? `${R.every}${T(N(q))} ${R.X.t} では` : `${T(N(q))}${R.Y.t}で進む速さ`}`,
    goal: byX ? 'かかる時間を求める' : '速さを求める',
    why: { title: 'なぜ、速さ×時間が同じなの？', rule: '**同じ道のりを進む**から。速さ×時間は、いつも道のりになる。', note: `2倍の速さなら、半分の時間で着く。どちらも、道のりは $${N(a)}$ ${R.D}` },
  };
});

/* ---- 視力 ---- */

const GAP: Qty = qty('すき間', 'mm'),
  EYE: Qty = { n: '視力', u: '', t: '数だけ' };
const sightK: Kind = {
  k: 'sight',
  name: '視力の検査',
  group: '反比例を使う',
  sub: 'ランドルト環のすき間と視力',
  form: 'すき間 {0} mm の輪（ランドルト環）が\n見分けられると、視力 {1}。\n{a} {2} のとき、もう一方は？',
  f: [num1('すき間'), num1('視力'), num1('知りたい所の数')],
  o: [{ name: '分かる量', items: [{ v: 'x', t: 'すき間（mm）が' }, { v: 'y', t: '視力が' }] }],
  ex: [vals('sight', ['1.5', '1.0', 3], ['x']), vals('sight', ['1.5', 1, '1.5'], ['y']), vals('sight', [15, '0.1', '0.3'], ['y'])],
};
const sightM = mod(sightK, (v) => {
  const x0 = rPos(v, 0, sightK, { max: 999 }),
    y0 = rPos(v, 1, sightK, { max: 99 }),
    q = rPos(v, 2, sightK, { max: 999 }),
    byX = rOpt(v, 0, ['x', 'y'] as const) === 'x';
  return {
    X: GAP, Y: EYE, x0, y0, v: q, ask: byX ? 'y' : 'x', form: 'twice', pic: ring,
    total: 'すき間×視力の値（どの輪でも同じ）',
    prod: 'すき間×視力',
    story: `視力検査で使う「C」の形の輪を、ランドルト環という。5 m はなれて、すき間が $${V(x0, GAP)}$ の輪まで見分けられる人の視力は $${N(y0)}$ である。視力は、すき間の長さに反比例する。`,
    q: byX ? `すき間が $${V(q, GAP)}$ の輪まで見分けられる人の視力は、いくつだろう。` : `視力 $${N(q)}$ を調べる輪の、すき間は何 mm だろう。`,
    title: `すき間${T(N(x0))} mm で視力${T(N(y0))}、${byX ? `${T(N(q))} mm のときの視力` : `視力${T(N(q))}のすき間`}`,
    goal: byX ? '見分けられる人の視力を求める' : '輪のすき間の長さを求める',
    why: { title: 'すき間が大きいほうが、視力がよいの？', rule: '逆だよ。大きいすき間しか見分けられない人は、**視力が低い**。すき間が半分の輪まで見分けられたら、視力は2倍と決めてある。', note: 'すき間が2倍に大きくなると、視力の数は半分になる', warn: '「すき間が大きいほど、視力もよい」と考えてしまうことが多い。' },
  };
});

/* ---- A＝B×C で、1つを決める ---- */

interface Abc {
  k: 'abc';
  s: (typeof SETS)[number];
  fix: 'a' | 'b' | 'c';
  n: Rat;
}
const SETS = [
  { v: 'rect', t: '長方形の面積＝よこ×たて', A: { ...qty('面積', 'cm²'), u: "'cm'^2" }, B: qty('よこ', 'cm'), C: qty('たて', 'cm') },
  { v: 'dist', t: '道のり＝速さ×時間', A: qty('道のり', 'm'), B: qty('分速', 'm'), C: qty('時間', '分') },
  { v: 'cost', t: '代金＝1個のねだん×個数', A: qty('代金', '円'), B: qty('1個のねだん', '円'), C: qty('個数', '個') },
];
const abcK: Kind = {
  k: 'abc',
  name: '比例？ 反比例？',
  group: '反比例を使う',
  sub: 'A＝B×C で1つを決めると',
  form: '{a}\nで、{b} {0} に決める。\n残り2つの関係は？',
  f: [num1('決める数')],
  o: [
    { name: '量の関係', items: SETS.map(({ v, t }) => ({ v, t })) },
    { name: '決めるもの', items: [{ v: 'a', t: '左辺（面積など）を' }, { v: 'b', t: '×の前の量を' }, { v: 'c', t: '×のあとの量を' }] },
  ],
  ex: [vals('abc', [24], ['rect', 'a']), vals('abc', [60], ['dist', 'b']), vals('abc', [1200], ['dist', 'a']), vals('abc', [5], ['cost', 'c'])],
};
const abcM: Mod<Abc> = {
  kind: abcK,
  read: (v) => ({ k: 'abc', s: SETS.find((s) => s.v === rOpt(v, 0, SETS.map((x) => x.v)))!, fix: rOpt(v, 1, ['a', 'b', 'c'] as const), n: rPos(v, 0, abcK) }),
  text: (p) => `${p.s.t}で、${({ a: p.s.A, b: p.s.B, c: p.s.C })[p.fix].n}を${T(V(p.n, { a: p.s.A, b: p.s.B, c: p.s.C }[p.fix]))}に決める`,
  ask: (p) => {
    const f = { a: p.s.A, b: p.s.B, c: p.s.C }[p.fix],
      [X, Y] = xyOf(p);
    return { text: `「${p.s.t}」の関係で、${f.n}を $${V(p.n, f)}$ に決める。${X.n}を $x$ ${X.t}、${Y.n}を $y$ ${Y.t}${/[a-z²]$/i.test(Y.t) ? ' ' : ''}として、$y$ を $x$ の式で表そう。$y$ は $x$ に比例する？ 反比例する？` };
  },
  start: () => '残りの2つの量の関係を見つける',
  solve(p) {
    const { s, n, fix } = p,
      [X, Y] = xyOf(p),
      isInv = fix === 'a',
      f = { a: s.A, b: s.B, c: s.C }[fix],
      b = steps(),
      a = num(n),
      [Bn, Cn] = [s.B.n, s.C.n];
    /* 図の中の、はじめの x。反比例は、点がかどに寄らないように、√ に近い整数（分速は、人が歩く 60 m くらい）。
     * x でも、その2倍でもわりきれる数を先にえらぶ（120/7 分のような、読みにくい例にしない） */
    const goal = s.v === 'dist' && a >= 300 ? 60 : Math.sqrt(a),
      cost = (x: number): number => Math.abs(Math.log(x / goal)) + [x, 2 * x].reduce((t, k) => t + [0, 0.35, 0.9][Math.min(2, Math.max(0, qdecPlaces(qdiv(n, Q(k))) < 0 ? 2 : qdecPlaces(qdiv(n, Q(k)))))], 0);
    let best = 1;
    for (let x = 2; isInv && x <= Math.min(2000, goal * 4); x++) if (cost(x) < cost(best)) best = x;
    const xm = isInv ? best : 4,
      mx = isInv ? xm * 2 : 4;
    const D = new Duo({ kind: isInv ? 'inv' : 'prop', a, mx, my: isInv ? a / (xm * 0.6) : a * 4, pic: isInv ? rectPic(V(n, f)) : two(X.n, Y.n) });
    const word = (o: Partial<Record<'a' | 'b' | 'c', string>>): string => `${o.a ?? `"${s.A.n}"`}=${o.b ?? `"${Bn}"`}×${o.c ?? `"${Cn}"`}`;
    const xy = isInv ? { b: '#b{x}', c: '#c{y}' } : fix === 'b' ? { a: '#c{y}', c: '#b{x}' } : { a: '#c{y}', b: '#b{x}' };
    const ans = isInv ? `y=[${N(n)}/x]` : `y=${ax(n, 'x', false)}`;
    const x0 = isInv ? xm : 1,
      x1 = isInv ? xm * 2 : 4;
    const lab = (x: number): { xt: string; yt: string; gx: string; gy: string } => {
      const y = isInv ? qdiv(n, Q(x)) : qmul(n, Q(x));
      return { xt: V(x, X), yt: V(y, Y), gx: `${x}`, gy: N(y) };
    };
    b.start(ctr(word({})), { label: 'ことばの式', goal: '残りの2つの量の関係を見つける', desc: `3つの量のうち、**${f.n}**だけを決める。残りの2つが $x$ と $y$ になる`, fig: D.scene({ x: x0, curve: 'no', noDot: true }, `${X.n}と${Y.n}の絵と、まだ何も無いグラフ`) });
    b.add(ctr(word({ [fix]: `#d{${N(n)}}` })), {
      label: '決めた数を入れる',
      goal: '変わらない数と、変わる量を分ける',
      desc: `${f.n}は、いつも $${N(n)}$。これが**定数**（決まった数）になる`,
      quiz: choose('$x$ や $y$ にするのは、どれとどれ？', `${X.n}と${Y.n}`, [
        [`${f.n}と${X.n}`, `${f.n}は、いつも同じ数だから、文字にしなくてよいよ`],
        [`${f.n}と${Y.n}`, `${f.n}は、もう決めた数だよ`],
      ]),
      why: why('なぜ、1つを決めるの？', '3つとも動くと、何が原因で変わったのか分からない。**1つをとめると、残り2つの関係が見える**。', [{ lines: [ctr(word({})), ctr(word({ [fix]: `!{#d{${N(n)}}}` }))], note: `紫の数は動かない。動くのは、${X.n}と${Y.n}だけ` }]),
    });
    b.add(ctr(word({ ...xy, [fix]: `#d{${N(n)}}` })), {
      label: 'xとyを入れる',
      goal: 'ことばの所を、文字にする',
      desc: `${X.n}を $x$、${Y.n}を $y$ にする`,
      fig: D.scene({ x: x0, ...lab(x0), curve: 'no', ...(isInv ? { rect: true as const } : {}) }, `${X.n}が ${x0} のとき`),
    });
    b.add(eq('#c{y}', isInv ? `[#d{${N(n)}}/#b{x}]` : ax(n, '#b{x}')), {
      label: 'yについての形にする',
      goal: '$y=…$ の形にして、式の形を見る',
      desc: isInv ? '両辺を $x$ でわると、$y=[a/x]$ の形になる' : '× を省いて、数を文字の前に書く。$y=ax$ の形になる',
      fresh: true,
      fig: D.scene({ x: x0, ...lab(x0), curve: 'all', eq: ans, ...(isInv ? { rect: true as const } : {}) }, `${T(ans)} のグラフ`),
      quiz: chooseVal('$y$ を $x$ の式で表すと？', `$${ans}$`, [
        [isInv ? `$y=${ax(n, 'x', false)}$` : `$y=[${N(n)}/x]$`, isInv ? `$${N(n)}=xy$ だから、$x$ をかけるのではなく、$x$ で…？` : `ことばの式で、${X.n}は、かける数？ わる数？`],
        isInv ? [`$y=[x/${N(n)}]$`, '分母と分子が、逆になっていないかな'] : [`$y=[x/${N(n)}]$`, 'わり算ではないよ。ことばの式を、もう一度見よう'],
        isInv ? [`$y=${N(n)}-x$`, 'かけ算の逆は、ひき算ではなくわり算だよ'] : [`$y=x+${N(n)}$`, '×の関係だから、たし算にはならないよ'],
      ]),
      why: isInv
        ? why('なぜ、反比例になるの？', `**かけて $${N(n)}$ になる**2つの数は、一方が2倍なら、もう一方は半分になる。`, [{ play: [xm, 2 * xm].map((x) => D.scene({ x, ...lab(x), curve: 'all', rect: true }, `${X.n}が ${x} のとき`)), note: '長方形の面積は変わらず、形だけが変わる', ms: 1400 }])
        : why('なぜ、比例になるの？', `いつも**同じ数 $${N(n)}$ をかける**から。$x$ が2倍なら、$y$ も2倍になる。`, [{ play: [1, 2, 4].map((x) => D.scene({ x, ...lab(x), curve: 'part' }, `${X.n}が ${x} のとき`)), note: '2本の帯が、同じ割合でのびる', ms: 1200 }]),
    });
    b.add(say(isInv ? '$y=[a/x]$ の形 → $y$ は $x$ に**反比例する**' : '$y=ax$ の形 → $y$ は $x$ に**比例する**'), {
      label: '比例か反比例か決める',
      goal: '式の形で、比例か反比例かを決める',
      desc: isInv ? `一定なのは、$x$ と $y$ の**積**。$xy=${N(n)}$` : `一定なのは、$y÷x$ の**商**。いつも $${N(n)}$`,
      fresh: true,
      fig: D.scene({ x: x1, ...lab(x1), curve: 'all', eq: ans, hot: true, ref: { x: x0 }, ...(isInv ? { rect: true as const } : {}) }, `${X.n}が ${x1} のとき`),
      tween: (t) => D.scene({ x: x0 + (x1 - x0) * t, ...(t === 1 ? lab(x1) : {}), curve: 'all', eq: ans, hot: true, ref: { x: x0 }, ...(isInv ? { rect: true as const } : {}) }, '点がグラフの上を動く'),
      ms: 1900,
      quiz: choose(`$${ans}$ は、どちら？`, isInv ? '反比例' : '比例', [
        [isInv ? '比例' : '反比例', '$x$ が分母にあるか、$x$ に数をかけた形かを見よう'],
        ['どちらでもない', '$y=ax$ か $y=[a/x]$ の形に、あてはまるものがあるよ'],
      ]),
      why: why('比例と反比例は、どう見分けるの？', '**商**（$y÷x$）が一定なら比例、**積**（$x×y$）が一定なら反比例。', [
        { lines: isInv ? [ctr(`${x0}×${N(qdiv(n, Q(x0)))}=${N(n)}`), ctr(`${x1}×${N(qdiv(n, Q(x1)))}=${N(n)}`)] : [ctr(`${N(n)}÷1=${N(n)}`), ctr(`${N(qmul(n, Q(4)))}÷4=${N(n)}`)], note: isInv ? 'かけた答えが、いつも同じ' : 'わった答えが、いつも同じ' },
      ], '「一方がふえると、もう一方もふえる」だけでは、比例とは決められない。'),
    });
    return b.done({ answer: `$${ans}$ で、$y$ は $x$ に**${isInv ? '反比例' : '比例'}**する`, check: `$x=${x1}$ を入れると $y=${lab(x1).gy}$。ことばの式にもどすと、$${isInv ? `${x1}×${lab(x1).gy}=${N(n)}` : fix === 'b' ? `${N(n)}×${x1}=${lab(x1).gy}` : `${x1}×${N(n)}=${lab(x1).gy}`}$ で合っている！`, doneGoal: '2つの量の関係が分かった！' });
  },
};
/** 決めた量のほかの2つを、x と y にする */
function xyOf(p: Abc): [Qty, Qty] {
  return p.fix === 'a' ? [p.s.B, p.s.C] : p.fix === 'b' ? [p.s.C, p.s.A] : [p.s.B, p.s.A];
}

export const INVS: Mod[] = [gearM, tankM, speedM, workM, balM, wattM, sightM, abcM];
