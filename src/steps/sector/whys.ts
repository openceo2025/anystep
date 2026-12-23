/* 「なぜ？」の説明。どれも、その問題の数で書く（数は、呼ぶ側から渡す）。 */
import { Q, qdiv, qint, type Rat } from '../../core/rational.ts';
import { polar } from '../../figure/geom.ts';
import { arc, circ, curve, dotp, poly, seg, txt, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { eq } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { qnum } from '../../math/num.ts';
import { about, CM, CM2, dbl, Fm, frMx, half, R360, sq } from './base.ts';
import { flat, onion, pic, rollLine, sec, slices, W } from './figs.ts';

/** 円周の公式 */
export const whyLen = (r: Rat, f: Fm): Why =>
  why(
    '円周は、なぜ 2πr なの？',
    '円周は、どんな円でも「直径の π 倍」。直径は半径の2つ分だから、$2×π×r$ になる。',
    [
      { play: [rollLine(0), rollLine(0.34), rollLine(0.67), rollLine(1)], note: '円を1回転させて、進んだ長さが円周。直径の3つ分より、少しだけ長い。この「3 と少し」が π', ms: 900 },
      { lines: [eq('"円周"', '"直径"×π'), eq('', `#a{${f.n(r)}}×2×π`), eq('', f.pi(dbl(r)))], note: '数を先に、π をうしろに書く' },
    ],
    '$2πr$ は長さ、$πr^2$ は面積。$r^2$ のように長さを2回かけるほうが、面積の式。',
  );

/** 円の面積の公式 */
export const whyArea = (r: Rat, f: Fm): Why =>
  why(
    '円の面積は、なぜ πr² なの？',
    '細いおうぎ形に切ってならべると、**たてが半径、よこが円周の半分**の長方形に近づく。',
    [
      { play: [slices(0, {}), slices(1, { top: '"円周の半分"', side: '"半径"' })], note: 'もっと細かく切ると、でこぼこが消えて、長方形になっていく', ms: 1600 },
      { lines: [eq('"面積"', `"半径"×"円周の半分"`), eq('', `#a{${f.n(r)}}×#b{${f.pi(r)}}`), eq('', f.pi(sq(r)))], note: `円周は $${f.pi(dbl(r))}$ だから、その半分は $${f.pi(r)}$` },
    ],
    '2乗するのは半径だけ。$π$ は2乗しない。',
  );

/** なぜ π のまま */
export const whyPi = (c: Rat, f: Fm): Why => {
  const v = qnum(c);
  return why(
    'なぜ、π のまま答えるの？',
    'π は 3.14159… と、どこまでも続く数。3.14 にすると、少しだけずれてしまう。π のままなら、**ぴったりの答え**になる。',
    [
      { lines: [eq('π', '3.1415926535"…"'), eq(f.pi(c), about(v * Math.PI), '≒')], note: 'だいたいの大きさを知りたいときだけ、3 と少し、とみる' },
      { text: '計算もらくになる。3.14 のかけ算をしなくてよい。文字式と同じに、数だけを計算して、うしろに π をつける。' },
    ],
    '最後に π をつけ忘れると、およそ3分の1の大きさになってしまう。',
  );
};

/** なぜ 360 でわる */
export const whyShare = (a: Rat, f: Fm): Why => {
  const s = qdiv(a, R360),
    d = s.d <= 24 ? s.d : undefined;
  const base = { a: qnum(a), al: `${f.n(a)}°`, R: 70 } as const;
  return why(
    'なぜ、360 でわるの？',
    '円の中心を1まわりすると **360°**。中心角がその何分のいくつかで、おうぎ形が円の何分のいくつかが決まる。',
    [
      { play: [sec({ ...base, whole: 'area' }), sec({ ...base, parts: d, hot: 's' })], note: d && d > 1 ? `円を ${d} 個に等しく分けると、1つ分の角は $${f.n(Q(360, d))}°$${s.n === 1 ? '' : `。その ${s.n} 個分で、$${f.n(a)}°$`}` : `$360°$ のうちの $${f.n(a)}°$` },
      { text: '弧の長さも、面積も、中心角に**比例**する。だから、同じ分数を円周にも、円の面積にもかけられる。' },
    ],
    '180° は半円の角。もとにするのは、1まわりの 360°。',
  );
};

/** 弧＝円周 × 割合 */
export const whyArc = (r: Rat, s: Rat, f: Fm): Why =>
  why(
    'なぜ、円周に分数をかけるの？',
    `おうぎ形の弧は、**円周の一部**。円の $${frMx(s)}$ なら、弧も円周の $${frMx(s)}$ になる。`,
    [
      { play: [sec({ a: 359.9, whole: 'len', R: 70 }), sec({ a: qnum(s) * 360, whole: 'dash', hot: 'b', R: 70, parts: s.d })], note: '円周のうち、色のついた所だけが弧', ms: 1300 },
      { lines: [eq('"円周"', f.pi(dbl(r)) + CM), eq('"弧"', `${f.pi(dbl(r))}×#e{${frMx(s)}}`)], note: '弧の長さを $ℓ$、中心角を $a°$ とすると、公式は $ℓ=2πr×[a/360]$' },
    ],
    '弧は長さだから、もとは $2πr$。面積の $πr^2$ とまちがえないように。',
  );
export const whySec = (r: Rat, s: Rat, f: Fm): Why =>
  why(
    'なぜ、円の面積に分数をかけるの？',
    `おうぎ形は、**円を切り分けたピース**。円の $${frMx(s)}$ なら、面積も円の $${frMx(s)}$ になる。`,
    [
      { play: [sec({ a: 359.9, whole: 'area', R: 70, hot: 's' }), sec({ a: qnum(s) * 360, whole: 'dash', hot: 's', R: 70, parts: s.d })], note: 'ピザを同じ大きさに切り分けるのと同じ', ms: 1300 },
      { lines: [eq('"円の面積"', f.pi(sq(r)) + CM2), eq('"おうぎ形"', `${f.pi(sq(r))}×#e{${frMx(s)}}`)], note: '面積を $\\S$、中心角を $a°$ とすると、公式は $\\S=πr^2×[a/360]$' },
    ],
  );

/** 周の長さ：なぜ半径2本を足すのか */
export const whyPer = (r: Rat, a: Rat, bl: string, f: Fm): Why => {
  const o = { a: qnum(a), per: true, lab: bl, labR: f.n(r) + CM };
  return why(
    'なぜ、半径を2本たすの？',
    '**周の長さ**は、図形のまわりを1周した長さ。おうぎ形のまわりには、弧のほかに、**まっすぐな所が2本**ある。',
    [
      { play: [flat(o, 0), flat(o, 0.5), flat(o, 1)], note: 'まわりをぐるっと切りひらくと、半径・弧・半径がならぶ', ms: 1000 },
      { text: '「弧の長さ」は曲がった所だけ。「周の長さ」は、まわり全部。問題の文を、よく見分けよう。' },
    ],
    '弧だけで答えてしまうのが、いちばん多いまちがい。指でまわりをなぞって、直線の所を数えよう。',
  );
};
/** π のつく数と、つかない数はまとめられない */
export const whyKeep = (p: string, k: string, sum: string, val: number): Why =>
  why(
    'なぜ、1つの数にまとめられないの？',
    'π のついた数と、ふつうの数は、文字の項と数の項のような、**ちがう種類**のもの。',
    [
      { lines: [eq(sum, about(val), '≒')], note: `$${p}$ は π の数を数えたもの、$${k}$ はそのままの数` },
      { text: '$2x+3$ を $5x$ にできないのと同じ。ならべて書いたまま、答えにしてよい。' },
    ],
  );

/** S = ½ℓr */
export const whyHalf = (l: Rat, r: Rat, a: number, f: Fm): Why =>
  why(
    'なぜ、弧と半径だけで面積が出るの？',
    '弧をまっすぐのばすと、おうぎ形は **底辺が弧、高さが半径の三角形** と同じ面積になる。',
    [
      { play: [onion(0, a), onion(0.4, a), onion(0.75, a), onion(1, a, f.pi(l) + CM, f.n(r) + CM)], note: 'たまねぎのように細い弧に分けて、1本ずつのばす。長さは変わらないので、面積も同じ', ms: 900 },
      { lines: [eq('\\S', '[1/2]×"底辺"×"高さ"'), eq('', `[1/2]×#b{${f.pi(l)}}×#a{${f.n(r)}}`)], note: '公式は $\\S=[1/2]ℓr$' },
    ],
    '$[1/2]$ をかけ忘れると、三角形ではなく長方形の面積になってしまう。',
  );

/** 弧の割合 ＝ 中心角の割合（比例式） */
export const whyRatio = (what: '弧の長さ' | '面積'): Why => {
  const f = new Fm(false);
  const s = (a: number, u: string): Scene => sec({ a, al: `${a}°`, bl: what === '弧の長さ' ? u : undefined, sl: what === '面積' ? u : undefined, hot: what === '弧の長さ' ? 'b' : 's', R: 66 });
  return why(
    'なぜ、比が等しくなるの？',
    `同じ円なら、中心角を2倍・3倍にすると、${what}も2倍・3倍になる（**比例**する）。`,
    [
      { play: [s(40, '"1つ分"'), s(80, '"2つ分"'), s(120, '"3つ分"')], note: `$40°$ のおうぎ形をならべると、角も${what}も、同じだけふえる`, ms: 900 },
      { lines: [eq('"中心角":360°', what === '弧の長さ' ? '"弧の長さ":"円周"' : '"面積":"円の面積"')], note: `1まわり分の $${f.n(360)}°$ には、円${what === '弧の長さ' ? '周' : 'の面積'}全体が対応する` },
    ],
    'くらべるのは、**同じ半径の円**。半径がちがう円とは、くらべられない。',
  );
};

/** 割合から、もとの円全体にもどす */
export const whyBack = (s: Rat, given: string, what: '円周' | '円の面積', f: Fm, c: Rat): Why => {
  const one = qdiv(c, Q(s.n));
  const a = qnum(s) * 360;
  const d = s.d <= 24 ? s.d : undefined;
  return why(
    `なぜ、これで${what}がわかるの？`,
    `おうぎ形が円の $${frMx(s)}$ だから、${what}は、**1つ分を ${s.d} 個集めた大きさ**になる。`,
    [
      { play: [sec({ a, R: 66, parts: d, hot: what === '円周' ? 'b' : 's' }), sec({ a: 359.9, R: 66, parts: d, whole: what === '円周' ? 'len' : 'area' })], note: s.n === 1 ? `$${given}$ が ${s.d} 個で、円1周分` : `$${given}$ が ${s.n} 個分だから、1個分は $${f.pi(one)}$。それを ${s.d} 個集める`, ms: 1300 },
      { lines: [eq(`"${what}"`, `${f.pi(c)}÷${frMx(s)}`), eq('', `${f.pi(c)}×${frMx(qdiv(Q(1), s))}`)], note: '分数でわるときは、逆数をかける' },
    ],
  );
};

/** 2乗から半径 */
export const whyRoot = (v: Rat, r: Rat, f: Fm): Why => {
  const n = Math.min(12, Math.round(qnum(r)));
  const S = 120,
    k = S / n,
    x = (W - S) / 2,
    y = 14;
  const es = [poly('sq', [[x, y], [x + S, y], [x + S, y + S], [x, y + S]], { pen: 'a', fill: 0.14 })];
  if (qint(r) && qnum(r) <= 12)
    for (let i = 1; i < n; i++) {
      es.push(seg(`v${i}`, [x + k * i, y], [x + k * i, y + S], { pen: 'a', w: 0.8, o: 0.6 }) as never, seg(`h${i}`, [x, y + k * i], [x + S, y + k * i], { pen: 'a', w: 0.8, o: 0.6 }) as never);
    }
  return why(
    '2乗から、どうやって半径を見つけるの？',
    `**同じ数を2回かけて** $${f.n(v)}$ になる数をさがす。1つずつ、ためせばよい。`,
    [
      { fig: pic(150, [es, txt('t', [x - 10, y + S / 2], f.n(r), { pen: 'a', anchor: 'r', size: 16 }), txt('s', [W / 2, y + S / 2], f.n(v), { pen: 'a', bold: true, size: 18, box: true })], `1辺が ${f.t(r)} の正方形。面積は ${f.t(v)}`), note: `正方形の面積が $${f.n(v)}$ のとき、1辺は $${f.n(r)}$` },
      { lines: [eq(`${f.n(r)}×${f.n(r)}`, f.n(v))], note: '半径は長さだから、正の数だけを考える' },
    ],
    `$${f.n(v)}÷2=${f.n(half(v))}$ としないように。2乗は「2倍」ではない。`,
  );
};

/** 接線と半径 */
const tanFig = (gap: number, right: boolean): Scene => {
  const R = 64,
    c = [W / 2, 104] as const,
    y = c[1] - R + gap;
  const h = Math.sqrt(Math.max(0, R * R - (R - gap) ** 2));
  return pic(
    196,
    [
      circ('C', c, R, {}),
      seg('t', [46, y], [W - 46, y], { pen: gap > 0.5 ? 'g' : 'b', w: 3, hot: gap <= 0.5 }),
      seg('r', c, [c[0], y], { pen: 'a', w: 2.6 }),
      dotp('O', c, { r: 3 }),
      txt('On', c, 'O', { dx: -13, dy: -4, size: 15 }),
      dotp('A', [c[0] - h, y], { pen: 'e', r: 4.5 }),
      dotp('B', [c[0] + h, y], { pen: 'e', r: 4.5 }),
      right && { k: 'ang' as const, id: 'q', c: [c[0], y] as const, a0: 0, a1: 90, right: true, pen: 'e' as const },
    ],
    gap > 0.5 ? '円と2点で交わる直線' : '円に1点でふれる直線。半径と垂直',
  );
};
export const whyTan = (): Why =>
  why(
    'なぜ、接線は半径に垂直なの？',
    '直線をずらしていくと、2つの交点が1つに重なる。左右がいつも同じ形のまま重なるので、**半径と 90°** になる。',
    [
      { play: [tanFig(44, true), tanFig(18, true), tanFig(0, true)], note: '中心から直線への垂線は、いつも2つの交点のまん中を通る。交点が1つになると、そこが接点', ms: 1000 },
      { text: '半径の先の点より内がわに入ると、2点で交わってしまう。ちょうどふれるのは、半径の先を垂直に通るときだけ。' },
    ],
    '見た目で「ふれていそう」な線をひかないで、かならず半径の先に**垂線**をかく。',
  );

/** 弦の垂直二等分線は中心を通る */
const foldFig = (u: number): Scene => {
  const R = 70,
    c = [W / 2, 98] as const,
    a = 40;
  const A = polar(c, R, 270 - a),
    B = polar(c, R, 270 + a);
  /* 右半分を、まん中の線で折り返す */
  const fx = (x: number): number => c[0] + (x - c[0]) * Math.cos(Math.PI * u);
  const hf = curve('hf', Array.from({ length: 25 }, (_, i) => {
    const p = polar(c, R, -90 + (180 * i) / 24);
    return [fx(p[0]), p[1]] as const;
  }), { pen: 'b', w: 3 });
  return pic(
    188,
    [
      arc('L', c, R, 90, 270, { w: 2 }),
      hf,
      seg('ab', A, [fx(B[0]), B[1]], { pen: 'c', w: 2.6 }),
      seg('ax', [c[0], 14], [c[0], 182], { pen: 'd', w: 2.4, dash: true }),
      seg('oa', c, A, { pen: 'a', w: 2 }),
      seg('ob', c, [fx(B[0]), B[1]], { pen: 'a', w: 2 }),
      dotp('O', c, { r: 4 }),
      txt('On', c, 'O', { dx: 12, dy: -10, size: 15 }),
      dotp('A', A, { pen: 'e' }),
      txt('An', A, 'A', { dx: -12, dy: 8 }),
      dotp('B', [fx(B[0]), B[1]], { pen: 'e' }),
      u < 0.5 && txt('Bn', [fx(B[0]), B[1]], 'B', { dx: 12, dy: 8 }),
    ],
    u < 0.5 ? '円と弦AB、弦の垂直二等分線' : '円を垂直二等分線で折ると、AとBが重なる',
  );
};
export const whyPerp = (): Why =>
  why(
    'なぜ、円の中心を通るの？',
    '中心 O から、A までも B までも、きょりは半径で**同じ**。2点から同じきょりにある点は、**垂直二等分線の上**にある。',
    [
      { play: [foldFig(0), foldFig(1)], note: '線で折ると、A と B がぴったり重なる。だから中心は、折り目の線の上にある', ms: 1500 },
      { text: '弦のかわりに、円の上の2点をえらんだだけでも同じ。弦は、どこにひいてもよい。' },
    ],
  );
