/* 比例を使う場面（重さ・ねだん・影・料理・ばね・線香・水の深さ・行列・地震・厚紙）。
 * ここには、読み方と、場面の言葉だけを書く。解き方は prop.ts。 */
import { Q, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, why } from '../../kit/build.ts';
import { eq } from '../../kit/line.ts';
import type { Kind } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { N, num, T, type Mod, type Pic } from './base.ts';
import { cook, fill, incense, pile, quake, queue, shadow, sheetShape, spring, two, wire } from './pics.ts';
import { solveProp, V, type Prop, type Qty } from './prop.ts';

export const G: Qty = { n: '重さ', u: "'g'", t: 'g' },
  YEN: Qty = { n: '代金', u: '円', t: '円', int: true };
const qty = (n: string, t: string, int = false): Qty => ({ n, u: /^[A-Za-z]/.test(t) ? `'${t.replace('²', '')}'${t.includes('²') ? '^2' : ''}` : t, t, int });

/** 正の数を読む。大きすぎる数・こまかすぎる数は、分かる文で断る */
export function rPos(v: Vals, i: number, k: Kind, o: { int?: boolean; max?: number } = {}): Rat {
  const name = k.f[i].name,
    q = rNum(v.f[i], name, { pos: true, noFrac: true, max: o.max ?? 99999, ...(o.int ? { int: true } : {}) });
  if (q.d > 1000 || 1000 % q.d) throw new UserError(`${name}は、小数第3位までの数にしてください`);
  return q;
}
/** 1つの Mod にまとめる（解き方は、どれも solveProp） */
const mod = (kind: Kind, read: (v: Vals) => Omit<Prop, 'k'>): Mod<Prop> => ({
  kind,
  read(v) {
    const p = { k: kind.k, ...read(v) };
    const nice = (q: Rat): boolean => Math.abs(q.n) < 1e6 && q.d < 1e5;
    if (!nice(Q(p.y0.n * p.x0.d, p.y0.d * p.x0.n))) throw new UserError('比例定数が、とても細かい数になります。けた数の少ない数にしてください');
    return p;
  },
  text: (p) => p.title,
  ask: (p) => ({ text: `${p.story}\n${p.q}` }),
  start: (p) => p.goal,
  solve: solveProp,
});
const S = 's' as const,
  num1 = (name: string): Kind['f'][number] => ({ name, ops: '.', size: S });

/* ---- 重さで、数や長さを予想する ---- */

const THINGS: { v: string; t: string; n: string; q: Qty; pic: Pic; one: string }[] = [
  { v: 'clip', t: 'クリップ（個）', n: 'クリップ', q: qty('個数', '個', true), pic: pile(false), one: 'クリップ1個の重さ' },
  { v: 'nail', t: 'くぎ（本）', n: 'くぎ', q: qty('本数', '本', true), pic: pile(false, '本'), one: 'くぎ1本の重さ' },
  { v: 'paper', t: 'コピー用紙（枚）', n: 'コピー用紙', q: qty('枚数', '枚', true), pic: pile(true, '枚'), one: '用紙1枚の重さ' },
  { v: 'bead', t: 'ビーズ（個）', n: 'ビーズ', q: qty('個数', '個', true), pic: pile(false), one: 'ビーズ1個の重さ' },
  { v: 'wire', t: '針金（m）', n: '針金', q: qty('長さ', 'm'), pic: wire, one: '針金1 m の重さ' },
];
const weightK: Kind = {
  k: 'weight',
  name: '重さで予想',
  group: '比例を使う',
  sub: '数えずに、重さから個数や枚数',
  form: '{a}\n{0}（個・本・枚・m）の\n重さが {1} g。\n{b} {2} のとき、もう一方は？',
  f: [num1('分かっている数'), num1('その重さ'), num1('知りたい所の数')],
  o: [
    { name: 'もの', items: THINGS.map(({ v, t }) => ({ v, t })) },
    { name: '分かる量', items: [{ v: 'g', t: '重さが' }, { v: 'n', t: '数（長さ）が' }] },
  ],
  ex: [vals('weight', [20, 50, 150], ['clip', 'g']), vals('weight', [50, 200, 1200], ['paper', 'g']), vals('weight', [3, 120, 7], ['wire', 'n']), vals('weight', [30, 84, 400], ['nail', 'g'])],
};
const weight = mod(weightK, (v) => {
  const th = THINGS.find((x) => x.v === rOpt(v, 0, THINGS.map((q) => q.v)))!,
    byG = rOpt(v, 1, ['g', 'n'] as const) === 'g',
    x0 = rPos(v, 0, weightK, { int: th.q.int }),
    y0 = rPos(v, 1, weightK),
    q = rPos(v, 2, weightK, { int: !byG && th.q.int });
  const X = th.q,
    how = X.t === 'm' ? '何 m' : `何${X.t}`;
  return {
    X, Y: G, x0, y0, v: q, ask: byG ? 'x' : 'y', pic: th.pic, per: th.one,
    story: `同じ${th.n}がたくさんある。$${V(x0, X)}$${X.t === 'm' ? 'の長さ' : ''}の重さをはかると、$${V(y0, G)}$ だった。`,
    q: byG ? `全部の重さが $${V(q, G)}$ のとき、${th.n}は${how}あると考えられるだろう。` : `この${th.n} $${V(q, X)}$ の重さは、何 g だろう。`,
    title: `${th.n} ${T(V(x0, X))}で ${T(V(y0, G))}、${byG ? `${T(V(q, G))}では${how}` : `${T(V(q, X))}の重さ`}`,
    goal: byG ? `重さから、${th.n}の${X.n}を求める` : `${th.n} $${V(q, X)}$ の重さを求める`,
    form: 'twice',
    why: { title: `なぜ、重さは${X.n}に比例するの？`, rule: `**どの${th.n}も、同じ重さ**と考えるから。${X.n}が2倍なら、同じ重さがもう1つ分のる。`, note: `$${V(x0, X)}$ をもう1組のせると、重さも $${N(y0)}$ g ふえて、ちょうど2倍`, warn: '大きさのちがうものがまざっていると、比例とはみなせない。' },
  };
});

/* ---- ねだんと量 ---- */

const GOODS: { v: string; t: string; n: string; q: Qty; one: string }[] = [
  { v: 'meat', t: 'とり肉（g）', n: 'とり肉', q: qty('重さ', 'g'), one: 'とり肉1 g のねだん' },
  { v: 'ribbon', t: 'リボン（m）', n: 'リボン', q: qty('長さ', 'm'), one: 'リボン1 m のねだん' },
  { v: 'gas', t: '灯油（L）', n: '灯油', q: qty('量', 'L'), one: '灯油1 L のねだん' },
  { v: 'rice', t: '米（kg）', n: '米', q: qty('重さ', 'kg'), one: '米1 kg のねだん' },
];
const rateK: Kind = {
  k: 'rate',
  name: 'ねだんと量',
  group: '比例を使う',
  sub: '量り売り・長さで売るもの',
  form: '{a}が、{0} で {1} 円。\n{b} {2} のとき、もう一方は？',
  f: [num1('買う量'), num1('その代金'), num1('知りたい所の数')],
  o: [
    { name: 'もの', items: GOODS.map(({ v, t }) => ({ v, t })) },
    { name: '分かる量', items: [{ v: 'x', t: '量が' }, { v: 'y', t: '代金が' }] },
  ],
  ex: [vals('rate', [200, 300, 500], ['meat', 'x']), vals('rate', [3, 240, 5], ['ribbon', 'x']), vals('rate', [18, 1980, 1100], ['gas', 'y'])],
};
const rate = mod(rateK, (v) => {
  const g = GOODS.find((x) => x.v === rOpt(v, 0, GOODS.map((q) => q.v)))!,
    byX = rOpt(v, 1, ['x', 'y'] as const) === 'x',
    x0 = rPos(v, 0, rateK),
    y0 = rPos(v, 1, rateK, { int: true }),
    q = rPos(v, 2, rateK, { int: !byX }),
    X = g.q;
  return {
    X, Y: YEN, x0, y0, v: q, ask: byX ? 'y' : 'x', pic: two(X.n, '代金'), per: g.one, form: 'same',
    story: `${g.n}を $${V(x0, X)}$ 買うと、代金は $${V(y0, YEN)}$ だった。`,
    q: byX ? `同じ${g.n}を $${V(q, X)}$ 買うと、代金は何円だろう。` : `同じ${g.n}は、$${V(q, YEN)}$ で何 ${X.t} 買えるだろう。`,
    title: `${g.n} ${T(V(x0, X))}で ${T(V(y0, YEN))}、${byX ? `${T(V(q, X))}の代金` : `${T(V(q, YEN))}で買える量`}`,
    goal: byX ? `${g.n} $${V(q, X)}$ の代金を求める` : `$${V(q, YEN)}$ で買える${X.n}を求める`,
    why: { title: `なぜ、代金は${X.n}に比例するの？`, rule: `1 ${X.t} のねだんが**いつも同じ**だから。${X.n}が2倍なら、代金も2倍。`, note: `$${V(x0, X)}$ の${g.n}を2つ買うと考えると、代金は $${N(y0)}×2=${N(qmul(y0, Q(2)))}$ 円`, warn: '「まとめて買うと安くなる」売り方のときは、比例にならない。' },
  };
});

/* ---- 1つ分がいつも同じもの（燃料・紙の厚さ・印刷・ペンキ） ----
 * どれも教科書やワークの定番。重さでも、ねだんでもないので、別の型にまとめる。 */

interface Each {
  v: string;
  t: string;
  X: Qty;
  Y: Qty;
  one: string;
  /** はじめの1組の文 */
  say: (x: string, y: string) => string;
  /** 聞く文。qx は x が分かるとき、qy は y が分かるとき */
  qx: (x: string) => string;
  qy: (y: string) => string;
  why: string;
  warn: string;
}
const EACH: Each[] = [
  { v: 'car', t: '車（ガソリン L → 道のり km）', X: qty('ガソリンの量', 'L'), Y: qty('道のり', 'km'), one: '1 L で走れる道のり', say: (x, y) => `ある自動車は、${x} のガソリンで ${y} 走った。`, qx: (x) => `同じように走るとすると、${x} のガソリンでは何 km 走れるだろう。`, qy: (y) => `同じように走るとすると、${y} 走るには、ガソリンが何 L 必要だろう。`, why: '1 L で走れる道のりを、**いつも同じ**と考えるから。ガソリンが2倍なら、道のりも2倍。', warn: '坂道やじゅうたいでは、1 L で走れる道のりが変わる。だから「比例とみなす」と言う。' },
  { v: 'thick', t: '紙の厚さ（枚 → mm）', X: qty('枚数', '枚', true), Y: qty('厚さ', 'mm'), one: '紙1枚の厚さ', say: (x, y) => `同じ紙を ${x} 重ねて厚さをはかると、${y} だった。`, qx: (x) => `この紙を ${x} 重ねると、厚さは何 mm になるだろう。`, qy: (y) => `この紙を重ねた厚さが ${y} のとき、紙は何枚あるだろう。`, why: '**どの紙も、同じ厚さ**だから。枚数が2倍なら、厚さも2倍。', warn: '紙の間にすきまがあると、比例とはみなせない。しっかり重ねてはかろう。' },
  { v: 'print', t: '印刷（分 → 枚）', X: qty('時間', '分'), Y: qty('枚数', '枚', true), one: '1分間に印刷できる枚数', say: (x, y) => `ある印刷機は、${x}間に ${y} 印刷できる。`, qx: (x) => `この印刷機は、${x}間に何枚印刷できるだろう。`, qy: (y) => `この印刷機で ${y} 印刷するには、何分かかるだろう。`, why: '**同じ速さで印刷する**と考えるから。時間が2倍なら、枚数も2倍。', warn: 'とちゅうで止まったり、速さが変わったりすると、比例とはみなせない。' },
  { v: 'paint', t: 'ペンキ（L → m²）', X: qty('ペンキの量', 'L'), Y: qty('面積', 'm²'), one: '1 L でぬれる面積', say: (x, y) => `あるペンキは、${x} で ${y} のかべをぬれる。`, qx: (x) => `同じようにぬると、${x} では何 $'m'^2$ ぬれるだろう。`, qy: (y) => `同じようにぬると、${y} をぬるには、ペンキが何 L 必要だろう。`, why: '**同じ厚さでぬる**と考えるから。ペンキが2倍なら、面積も2倍。', warn: '厚くぬったり、うすくぬったりすると、比例とはみなせない。' },
];
const eachK: Kind = {
  k: 'each',
  name: '1つ分がいつも同じ',
  group: '比例を使う',
  sub: 'ガソリン・紙の厚さ・印刷・ペンキ',
  form: '{a}\n{0} で {1} のとき、\n{b} {2} だと、もう一方は？',
  f: [num1('はじめの量'), num1('そのときの量'), num1('知りたい所の数')],
  o: [
    { name: '場面', items: EACH.map(({ v, t }) => ({ v, t })) },
    { name: '分かる量', items: [{ v: 'x', t: '前の量が' }, { v: 'y', t: 'あとの量が' }] },
  ],
  ex: [vals('each', [12, 180, 30], ['car', 'x']), vals('each', [100, 9, 360], ['thick', 'y']), vals('each', [3, 135, 8], ['print', 'x']), vals('each', [2, 15, 60], ['paint', 'y'])],
};
const each = mod(eachK, (v) => {
  const e = EACH.find((x) => x.v === rOpt(v, 0, EACH.map((q) => q.v)))!,
    byX = rOpt(v, 1, ['x', 'y'] as const) === 'x',
    { X, Y } = e;
  const x0 = rPos(v, 0, eachK, { int: X.int }),
    y0 = rPos(v, 1, eachK, { int: Y.int }),
    q = rPos(v, 2, eachK, { int: byX ? X.int : Y.int });
  const $ = (z: Rat, u: Qty): string => `$${V(z, u)}$`,
    twice = (z: Rat): string => N(qmul(z, Q(2)));
  return {
    X, Y, x0, y0, v: q, ask: byX ? 'y' : 'x', pic: two(X.n, Y.n), per: e.one, form: 'same',
    story: e.say($(x0, X), $(y0, Y)),
    q: byX ? e.qx($(q, X)) : e.qy($(q, Y)),
    title: `${T(V(x0, X))}で ${T(V(y0, Y))}、${byX ? `${T(V(q, X))}の${Y.n}` : `${T(V(q, Y))}の${X.n}`}`,
    goal: byX ? `$${V(q, X)}$ のときの${Y.n}を求める` : `$${V(q, Y)}$ のときの${X.n}を求める`,
    why: { title: `なぜ、${Y.n}は${X.n}に比例するの？`, rule: e.why, note: `$${V(x0, X)}$ で $${V(y0, Y)}$。もう $${V(x0, X)}$ ふえると、合わせて $${twice(x0)}$${X.t}で $${twice(y0)}$${Y.t}`, warn: e.warn },
  };
});

/* ---- 棒と影 ---- */

const M: Qty = qty('高さ', 'm'),
  SH: Qty = qty('影の長さ', 'm');
const shadowK: Kind = {
  k: 'shadow',
  name: '棒と影の長さ',
  group: '比例を使う',
  sub: 'はかれない木の高さを求める',
  form: '高さ {0} m の棒の影が {1} m。\n同じ時こくに、木の{a}が {2} m のとき、もう一方は？',
  f: [num1('棒の高さ'), num1('棒の影の長さ'), num1('木の長さ')],
  o: [{ name: '木の、分かる長さ', items: [{ v: 'sh', t: '影' }, { v: 'h', t: '高さ' }] }],
  ex: [vals('shadow', [1, '1.5', 12], ['sh']), vals('shadow', ['1.2', '0.8', 6], ['sh']), vals('shadow', [2, 3, 8], ['h'])],
  note: '長さは、ぜんぶ m にそろえて入れる（80 cm は 0.8 m）',
};
const shadowM = mod(shadowK, (v) => {
  const y0 = rPos(v, 0, shadowK, { max: 999 }),
    x0 = rPos(v, 1, shadowK, { max: 999 }),
    q = rPos(v, 2, shadowK, { max: 9999 }),
    bySh = rOpt(v, 0, ['sh', 'h'] as const) === 'sh';
  return {
    X: SH, Y: M, x0, y0, v: q, ask: bySh ? 'y' : 'x', pic: shadow, per: '影が1 m のものの高さ', form: 'same',
    story: `高さ $${V(y0, M)}$ の棒を地面にまっすぐ立てると、影の長さが $${V(x0, SH)}$ だった。`,
    q: bySh ? `同じ時こくに、木の影が $${V(q, SH)}$ だった。木の高さは何 m だろう。` : `同じ時こくに、高さ $${V(q, M)}$ の木の影の長さは、何 m になるだろう。`,
    title: `${T(N(y0))} m の棒の影が ${T(N(x0))} m、木の${bySh ? `影が ${T(N(q))} m` : `高さが ${T(N(q))} m`}`,
    goal: bySh ? '影の長さから、木の高さを求める' : '木の高さから、影の長さを求める',
    why: { title: 'なぜ、高さは影の長さに比例するの？', rule: '同じ時こくなら、**日光のさす向きが同じ**。棒と日光と影でできる三角形は、大きさがちがうだけで、同じ形になる。', note: '高さを2倍にすると、三角形がそのまま大きくなって、影も2倍になる', warn: '時こくがちがうと、日光の向きが変わるので、同じ式は使えない。' },
  };
});

/* ---- 料理 ---- */

const FOODS: { v: string; t: string; X: Qty; Y: Qty; nx: string; ny: string; water: boolean; one: string; say: (x: string, y: string) => string; to: (x: string, byX: boolean) => string; why: string }[] = [
  { v: 'cake', t: 'ホットケーキの粉（g）と牛乳（mL）', X: qty('粉の量', 'g'), Y: qty('牛乳の量', 'mL'), nx: '粉', ny: '牛乳', water: true, one: '粉1 g に入れる牛乳の量', say: (x, y) => `ホットケーキを作るとき、粉 $${x}$ に、牛乳 $${y}$ を入れる。`, to: (x, k) => (k ? `粉が $${x}$ のとき、牛乳は何 mL 入れるとよいだろう。` : `牛乳が $${x}$ あるとき、粉は何 g まぜるとよいだろう。`), why: '同じ濃さの生地にするから。粉を2倍にしたら、牛乳も2倍にしないと、味やかたさが変わってしまう。' },
  { v: 'rice', t: '米（合）と水（mL）', X: qty('米の量', '合'), Y: qty('水の量', 'mL'), nx: '米', ny: '水', water: true, one: '米1合に入れる水の量', say: (x, y) => `米 $${x}$ をたくとき、水を $${y}$ 入れる。`, to: (x, k) => (k ? `米を $${x}$ たくとき、水は何 mL 入れるとよいだろう。` : `水を $${x}$ 入れるのは、米が何合のときだろう。`), why: '同じかたさのごはんにするから。米が2倍なら、すいこむ水も2倍になる。' },
  { v: 'curry', t: 'カレーの人数（人分）と肉（g）', X: qty('人数', '人分', true), Y: qty('肉の量', 'g'), nx: '人数', ny: '肉', water: false, one: '1人分の肉の量', say: (x, y) => `カレー $${x}$ を作るのに、肉を $${y}$ 使う。`, to: (x, k) => (k ? `$${x}$ 作るには、肉は何 g いるだろう。` : `肉が $${x}$ あると、何人分作れるだろう。`), why: '1人分の肉の量を同じにするから。人数が2倍なら、肉も2倍いる。' },
  { v: 'jam', t: 'ジャムのいちご（g）と砂糖（g）', X: qty('いちごの量', 'g'), Y: qty('砂糖の量', 'g'), nx: 'いちご', ny: '砂糖', water: false, one: 'いちご1 g に入れる砂糖の量', say: (x, y) => `ジャムを作るとき、いちご $${x}$ に、砂糖 $${y}$ を入れる。`, to: (x, k) => (k ? `いちごが $${x}$ のとき、砂糖は何 g 入れるとよいだろう。` : `砂糖が $${x}$ あるとき、いちごは何 g 使えるだろう。`), why: '同じ甘さにするから。いちごを2倍にしたら、砂糖も2倍にする。' },
];
const cookK: Kind = {
  k: 'cook',
  name: '料理の量',
  group: '比例を使う',
  sub: '材料をふやしたときの量',
  form: '{a}\n前の量が {0}、あとの量が {1}。\n{b} {2} のとき、もう一方は？',
  f: [num1('前の量'), num1('あとの量'), num1('知りたい所の数')],
  o: [
    { name: '料理', items: FOODS.map(({ v, t }) => ({ v, t })) },
    { name: '分かる量', items: [{ v: 'x', t: '前の量が' }, { v: 'y', t: 'あとの量が' }] },
  ],
  ex: [vals('cook', [200, 150, 320], ['cake', 'x']), vals('cook', [2, 400, 5], ['rice', 'x']), vals('cook', [4, 300, 750], ['curry', 'y']), vals('cook', [500, 200, 750], ['jam', 'x'])],
};
const cookM = mod(cookK, (v) => {
  const f = FOODS.find((x) => x.v === rOpt(v, 0, FOODS.map((q) => q.v)))!,
    byX = rOpt(v, 1, ['x', 'y'] as const) === 'x',
    { X, Y } = f,
    x0 = rPos(v, 0, cookK, { int: X.int }),
    y0 = rPos(v, 1, cookK),
    q = rPos(v, 2, cookK, { int: byX && X.int });
  return {
    X, Y, x0, y0, v: q, ask: byX ? 'y' : 'x', pic: cook(f.nx, f.ny, f.water), per: f.one, form: 'twice',
    story: f.say(V(x0, X), V(y0, Y)),
    q: f.to(V(q, byX ? X : Y), byX),
    title: `${f.nx} ${T(V(x0, X))}に${f.ny} ${T(V(y0, Y))}、${byX ? `${f.nx} ${T(V(q, X))}` : `${f.ny} ${T(V(q, Y))}`}では？`,
    goal: byX ? `$${V(q, X)}$ のときの${Y.n}を求める` : `$${V(q, Y)}$ のときの${X.n}を求める`,
    why: { title: `なぜ、${Y.n}は${X.n}に比例するの？`, rule: f.why, note: `同じものを2回分作ると考えると、${X.n}も${Y.n}も2倍` },
  };
});

/* ---- ばね ---- */

const LOAD: Qty = { ...G, n: 'おもりの重さ' },
  EXT: Qty = qty('のびた長さ', 'cm');
const springK: Kind = {
  k: 'spring',
  name: 'ばねののび',
  group: '比例を使う',
  sub: '使える重さの範囲も考える',
  form: '{0} g のおもりで {1} cm のびるばね。\nつるせるのは {2} g まで。\n{a} {3} のとき、もう一方は？',
  f: [num1('おもりの重さ'), num1('ばねののび'), num1('つるせる重さの上限'), num1('知りたい所の数')],
  o: [{ name: '分かる量', items: [{ v: 'x', t: '重さ（g）が' }, { v: 'y', t: 'のび（cm）が' }] }],
  ex: [vals('spring', [20, 4, 100, 70], ['x']), vals('spring', [30, 2, 150, 8], ['y']), vals('spring', [50, 5, 200, 300], ['x'])],
};
const springM = mod(springK, (v) => {
  const x0 = rPos(v, 0, springK),
    y0 = rPos(v, 1, springK),
    L = rPos(v, 2, springK),
    q = rPos(v, 3, springK),
    byX = rOpt(v, 0, ['x', 'y'] as const) === 'x';
  if (num(L) < num(x0)) throw new UserError('つるせる重さの上限が、はじめのおもりより軽くなっています。上限は、はじめのおもりの重さより大きい数にしてください');
  return {
    X: LOAD, Y: EXT, x0, y0, v: q, ask: byX ? 'y' : 'x', pic: spring, per: 'おもり1 g でのびる長さ', form: 'twice',
    lim: { x: L, over: `おもりが重すぎると、ばねはのびきって、もとにもどらなくなる。このばねは $${V(L, LOAD)}$ まで` },
    story: `ばねに $${V(x0, LOAD)}$ のおもりをつるすと、$${V(y0, EXT)}$ のびた。このばねには、$${V(L, LOAD)}$ までのおもりをつるせる。`,
    q: byX ? `$${V(q, LOAD)}$ のおもりをつるすと、何 cm のびるだろう。` : `$${V(q, EXT)}$ のびるのは、何 g のおもりをつるしたときだろう。`,
    title: `${T(N(x0))} g で ${T(N(y0))} cm のびるばね、${byX ? `${T(N(q))} g のときののび` : `${T(N(q))} cm のびる重さ`}`,
    goal: byX ? 'ばねが何 cm のびるかを求める' : 'おもりの重さを求める',
    why: { title: 'なぜ、のびは重さに比例するの？', rule: '同じおもりを1つふやすたびに、**同じ長さだけ**のびるから。', note: `$${V(x0, LOAD)}$ のおもりを2つつるすと、のびも $${N(y0)}×2=${N(qmul(y0, Q(2)))}$ cm`, warn: '比例するのは、ばねの「のびた長さ」。ばね全体の長さは、比例しない。' },
  };
});

/* ---- 線香 ---- */

const MIN: Qty = qty('時間', '分'),
  BURN: Qty = qty('燃えた長さ', 'mm');
const burnK: Kind = {
  k: 'burn',
  name: '線香が燃える長さ',
  group: '比例を使う',
  sub: '燃えつきる時間・式と変域',
  form: '長さ {0} mm の線香が、\n{1} 分で {2} mm 燃えた。\n{a}',
  f: [num1('線香の長さ'), num1('時間'), num1('燃えた長さ')],
  o: [{ name: '求めるもの', items: [{ v: 'end', t: '燃えつきるまでの時間' }, { v: 'rule', t: 'x 分後に y mm 燃えた式と変域' }] }],
  ex: [vals('burn', [120, 5, 15], ['end']), vals('burn', [140, 10, 35], ['rule']), vals('burn', [75, 4, 10], ['rule'])],
};
const burn = mod(burnK, (v) => {
  const L = rPos(v, 0, burnK),
    x0 = rPos(v, 1, burnK),
    y0 = rPos(v, 2, burnK),
    rule = rOpt(v, 0, ['end', 'rule'] as const) === 'rule';
  if (num(y0) > num(L)) throw new UserError('燃えた長さが、線香の長さより長くなっています。燃えた長さを、線香の長さより短くしてください');
  return {
    X: MIN, Y: BURN, x0, y0, v: L, ask: rule ? 'rule' : 'x', pic: incense,
    end: { why: '線香が燃えつきたら、それより先は無い', alt: '線香が燃えていく図', over: '燃えつきたあとも、まだ燃えつづけるかな', mix: '線香の長さ', before: '火をつける前' },
    per: '1分間に燃える長さ', form: 'twice',
    story: `長さ $${V(L, BURN)}$ の線香に火をつけると、$${V(x0, MIN)}$ で $${V(y0, BURN)}$ 燃えた。`,
    q: rule ? '火をつけてから $x$ 分間に $y$ mm 燃えるとして、$y$ を $x$ の式で表し、$x$ の変域も求めよう。' : 'この線香が燃えつきるのは、火をつけてから何分後だろう。',
    title: `${T(N(L))} mm の線香が ${T(N(x0))} 分で ${T(N(y0))} mm 燃える、${rule ? '式と変域' : '燃えつきる時間'}`,
    goal: rule ? '式と、$x$ の変域を求める' : '燃えつきるまでの時間を求める',
    why: { title: 'なぜ、燃えた長さは時間に比例するの？', rule: '線香は太さがどこも同じなので、**いつも同じ速さ**で燃えていくから。', note: `$${V(x0, MIN)}$ ごとに、$${V(y0, BURN)}$ ずつ燃えていく`, warn: '比例するのは「燃えた長さ」。「残りの長さ」はへっていくので、比例ではない。' },
  };
});

/* ---- 水の深さ ---- */

const DEEP: Qty = qty('水の深さ', 'cm');
const depthK: Kind = {
  k: 'depth',
  name: '水の深さ',
  group: '比例を使う',
  sub: 'いっぱいになる時間・式と変域',
  form: '深さ {0} cm の空の水そうに、\n一定の割合で水を入れる。\n{1} 分で、水の深さが {2} cm になった。\n{a}',
  f: [num1('水そうの深さ'), num1('時間'), num1('水の深さ')],
  o: [{ name: '求めるもの', items: [{ v: 'end', t: 'いっぱいになるまでの時間' }, { v: 'rule', t: 'x 分後の深さ y cm の式と変域' }] }],
  ex: [vals('depth', [30, 4, 6], ['end']), vals('depth', [40, 5, 10], ['rule']), vals('depth', [36, 3, '4.5'], ['rule'])],
};
const depth = mod(depthK, (v) => {
  const L = rPos(v, 0, depthK),
    x0 = rPos(v, 1, depthK),
    y0 = rPos(v, 2, depthK),
    rule = rOpt(v, 0, ['end', 'rule'] as const) === 'rule';
  if (num(y0) > num(L)) throw new UserError('水の深さが、水そうの深さをこえています。水の深さを、水そうの深さより小さくしてください');
  return {
    X: MIN, Y: DEEP, x0, y0, v: L, ask: rule ? 'rule' : 'x', pic: fill, per: '1分間に上がる水面の高さ', form: 'twice',
    end: { why: '水そうがいっぱいになったら、それより深くはならない', alt: '水がたまっていく図', over: 'いっぱいになったあとも、まだ深くなるかな', mix: '水そうの深さ', before: '水を入れる前' },
    story: `深さ $${V(L, DEEP)}$ の直方体の空の水そうに、一定の割合で水を入れると、$${V(x0, MIN)}$ で水の深さが $${V(y0, DEEP)}$ になった。`,
    q: rule ? '入れはじめてから $x$ 分後の水の深さを $y$ cm として、$y$ を $x$ の式で表し、$x$ の変域も求めよう。' : 'この水そうがいっぱいになるのは、入れはじめてから何分後だろう。',
    title: `深さ ${T(N(L))} cm の水そうに ${T(N(x0))} 分で ${T(N(y0))} cm 水がたまる、${rule ? '式と変域' : 'いっぱいになる時間'}`,
    goal: rule ? '式と、$x$ の変域を求める' : 'いっぱいになるまでの時間を求める',
    why: { title: 'なぜ、水の深さは時間に比例するの？', rule: '直方体の水そうは、底の広さがどの高さでも同じ。だから、1分間に入る水が同じなら、水面も**いつも同じ高さずつ**上がる。', note: `$${V(x0, MIN)}$ ごとに、$${V(y0, DEEP)}$ ずつ深くなる`, warn: '上のほうが広い水そうでは、だんだん上がり方がおそくなるので、比例しない。' },
  };
});

/* ---- 行列の待ち時間 ---- */

const HITO: Qty = qty('人数', '人', true),
  WAIT: Qty = { ...MIN, n: '待つ時間' };
const waitK: Kind = {
  k: 'wait',
  name: '行列の待ち時間',
  group: '比例を使う',
  sub: '進み方から、あと何分かを予想',
  form: '行列で {0} 人進むのに {1} 分かかった。\n自分の前に {2} 人いるとき、\nあと何分待つ？',
  f: [num1('進んだ人数'), num1('かかった時間'), num1('前にいる人数')],
  ex: [vals('wait', [12, 4, 60]), vals('wait', [20, 5, 70]), vals('wait', [15, 6, 50])],
};
const wait = mod(waitK, (v) => {
  const x0 = rPos(v, 0, waitK, { int: true }),
    y0 = rPos(v, 1, waitK),
    q = rPos(v, 2, waitK, { int: true });
  return {
    X: HITO, Y: WAIT, x0, y0, v: q, ask: 'y', pic: queue, per: '1人進むのにかかる時間', form: 'twice',
    story: `遊園地の行列にならんでいる。$${V(y0, WAIT)}間$に、$${V(x0, HITO)}$ が中に入った。いま、自分の前には $${V(q, HITO)}$ いる。`,
    q: '同じ調子で進むとすると、あと何分待つと考えられるだろう。',
    title: `${T(N(x0))}人進むのに${T(N(y0))}分、前に${T(N(q))}人いるときの待ち時間`,
    goal: 'あと何分待つかを予想する',
    why: { title: 'なぜ、待つ時間は人数に比例するの？', rule: '**同じ調子で進む**と考えるから。人数が2倍なら、同じだけの時間がもう1回分かかる。', note: `$${V(x0, HITO)}$ 進むのに $${V(y0, WAIT)}$。もう $${V(x0, HITO)}$ 進むのに、また $${V(y0, WAIT)}$`, warn: '進む調子が変わると、予想ははずれる。「比例とみなす」は、だいたいの予想をするための考え方。' },
  };
});

/* ---- 地震 ---- */

const PS: Qty = qty('初期微動の時間', '秒'),
  KM: Qty = qty('震源からの距離', 'km');
const quakeK: Kind = {
  k: 'quake',
  name: '地震のゆれと距離',
  group: '比例を使う',
  sub: '初期微動の時間 → 震源までの距離',
  form: '初期微動が {0} 秒つづいた所は、\n震源から {1} km。\n{a} {2} のとき、もう一方は？',
  f: [num1('初期微動継続時間'), num1('震源からの距離'), num1('知りたい所の数')],
  o: [{ name: '分かる量', items: [{ v: 'x', t: '初期微動（秒）が' }, { v: 'y', t: '距離（km）が' }] }],
  ex: [vals('quake', [5, 40, 12], ['x']), vals('quake', [10, 75, 16], ['x']), vals('quake', [15, 120, 200], ['y'])],
  note: '小さいゆれ（初期微動）がつづいた時間を、初期微動継続時間という',
};
const quakeM = mod(quakeK, (v) => {
  const x0 = rPos(v, 0, quakeK, { max: 999 }),
    y0 = rPos(v, 1, quakeK),
    q = rPos(v, 2, quakeK),
    byX = rOpt(v, 0, ['x', 'y'] as const) === 'x';
  return {
    X: PS, Y: KM, x0, y0, v: q, ask: byX ? 'y' : 'x', pic: quake, per: '初期微動1秒あたりの距離', form: 'same',
    story: `地震のとき、はじめの小さいゆれ（初期微動）がつづく時間を、初期微動継続時間という。震源から $${V(y0, KM)}$ の所では、$${V(x0, PS)}$ だった。初期微動継続時間は、震源からの距離に比例する。`,
    q: byX ? `初期微動が $${V(q, PS)}$ つづいた所は、震源から何 km だろう。` : `震源から $${V(q, KM)}$ の所では、初期微動は何秒つづくだろう。`,
    title: `初期微動 ${T(N(x0))} 秒で震源から ${T(N(y0))} km、${byX ? `${T(N(q))} 秒では` : `${T(N(q))} km では`}`,
    goal: byX ? '震源からの距離を求める' : '初期微動がつづく時間を求める',
    why: { title: 'なぜ、遠いほど初期微動が長いの？', rule: 'はやいP波とおそいS波が、同時に出発するから。**道のりが2倍になると、着く時間の差も2倍**にひらく。', note: '小さいゆれはP波、大きいゆれはS波が着いたしるし。遠いほど、S波がおくれる', warn: '$x$ は「地震が起きてからの時間」ではない。小さいゆれが始まってから、大きいゆれが来るまでの時間。' },
  };
});

/* ---- 厚紙の重さと面積 ---- */

const CM2: Qty = { n: '面積', u: "'cm'^2", t: 'cm²' };
const areaK: Kind = {
  k: 'sheet',
  name: '厚紙の重さと面積',
  group: '比例を使う',
  sub: '複雑な形の面積を、重さで求める',
  form: '1辺 {0} cm の正方形の厚紙が {1} g。\n同じ厚紙を切った形が {2} g の\nとき、その形の面積は？',
  f: [num1('正方形の1辺'), num1('正方形の重さ'), num1('切った形の重さ')],
  ex: [vals('sheet', [10, 8, 20]), vals('sheet', [20, 16, 21]), vals('sheet', [10, 5, '7.2'])],
};
const areaM = mod(areaK, (v) => {
  const s = rPos(v, 0, areaK, { max: 300 }),
    x0 = rPos(v, 1, areaK),
    q = rPos(v, 2, areaK),
    y0 = qmul(s, s);
  return {
    X: { ...G }, Y: CM2, x0, y0, v: q, ask: 'y', pic: sheetShape(num(y0)), per: '厚紙1 g 分の面積', form: 'twice',
    story: `厚紙を、1辺 $${N(s)}'cm'$ の正方形に切って重さをはかると、$${V(x0, G)}$ だった。同じ厚紙を、地図の島の形に切ると、$${V(q, G)}$ だった。`,
    q: 'この島の形の面積は、何 cm² だろう。',
    title: `1辺 ${T(N(s))} cm の厚紙が ${T(N(x0))} g、${T(N(q))} g の形の面積`,
    goal: '重さを使って、形の面積を求める',
    why: { title: 'なぜ、面積は重さに比例するの？', rule: '厚紙の**厚さがどこも同じ**だから。重さが2倍なら、2枚分の広さがある。', note: '長さや形がはかりにくくても、重さなら、はかりで分かる' },
    pre: (b, D) => {
      b.add(eq('#c{y}', `${N(s)}×${N(s)}=#c{${N(y0)}}`), {
        label: '正方形の面積',
        goal: '面積が分かる形で、1組の数をつくる',
        desc: `正方形の面積は、1辺×1辺。だから、$x=${N(x0)}$ のとき $y=${N(y0)}$`,
        fig: D.scene({ x: num(x0), xt: V(x0, G), yt: V(y0, CM2), curve: 'no', gx: N(x0), gy: N(y0), first: true }, `正方形の厚紙 ${T(V(x0, G))}、面積は ${T(N(y0))} cm²`),
        fresh: true,
        quiz: choose('重さ $x$ と、何を組にするとよい？', '面積', [
          ['1辺の長さ', '1辺を2倍にすると、重さは2倍になるかな。4枚分になるよ'],
          ['まわりの長さ', '重さは、まわりの長さではなく、広さで決まるよ'],
        ]),
        why: why('なぜ、はじめに正方形を使うの？', '正方形なら、**面積が計算ですぐ出る**から。重さと面積の1組が分かれば、比例の式が作れる。', [{ lines: eq('"面積"', `${N(s)}×${N(s)}=${N(y0)}`), note: `この厚紙は、$${V(x0, G)}$ で $${V(y0, CM2)}$` }]),
      });
    },
  };
});

export const PROPS: Mod<Prop>[] = [weight, rate, each, shadowM, cookM, springM, burn, depth, wait, quakeM, areaM];
