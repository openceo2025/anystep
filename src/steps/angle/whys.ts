/* 「なぜ？」の中身のうち、いくつかの型で使うもの。どれも、その問題の角の大きさで図をかいて説明する。 */
import type { Rat } from '../../core/rational.ts';
import { angleScene, dirW, packW, slideW, turnW, type AngSpec, type FigSpec, type LineSpec } from '../../figure/anglefig.ts';
import { dirOf, polar } from '../../figure/geom.ts';
import type { Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { eq, left } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { M, col, dg, num, rest, sumQ } from './base.ts';
import { an, crossFig, paraFig, triFig } from './figs.ts';

/** 図のならび。前の図の文字の場所を、なるべく受けつぐ */
export function frames(...ss: readonly FigSpec[]): Scene[] {
  const out: Scene[] = [];
  for (const s of ss) out.push(angleScene(s, out[out.length - 1]));
  return out;
}
const hot = (l: LineSpec): LineSpec => ({ ...l, hot: true });

/** 対頂角が等しいわけ。to は、求める角の文字（その問題の ∠x ではない角の話なら、○ などの印） */
export function whyOpp(v: Rat, to: string = 'x'): Why {
  const f = crossFig([num(v), 180 - num(v)], 152),
    [l1, l2] = f.lines;
  const a = an('a', f.w(0), dg(v), 'a'),
    x = an('x', f.w(2), to, 'e'),
    y = an('y', f.w(1), 'y', 'b');
  const alt = `2本の直線が交わる図。右の角が ${num(v)}°、左の角が ${to}、間の角が y`;
  return why(
    '向かいあう角は、なぜ等しい？',
    '**対頂角は等しい**。どちらも、$180°$ から同じ角をひいた大きさだから。',
    [
      {
        play: frames(
          { h: f.h, lines: f.lines, angs: [a, x], alt },
          { h: f.h, lines: [hot(l1), { ...l2, o: 0.4 }], angs: [a, y, { ...x, o: 0.3 }], alt: `${alt}。${num(v)}° と y で一直線` },
          { h: f.h, lines: [{ ...l1, o: 0.4 }, hot(l2)], angs: [{ ...a, o: 0.3 }, y, x], alt: `${alt}。${to} と y で一直線` },
          { h: f.h, lines: f.lines, angs: [a, { ...x, v: dg(v), pen: 'a' }, { ...y, o: 0.3 }], alt: `${alt}。${to} も ${num(v)}°` },
        ),
        note: '間の角を $∠y$ とする。青の角と $∠y$ で一直線、赤の角と $∠y$ でも一直線',
      },
      { lines: [eq(col('a', dg(v)), '180°-#b{∠y}'), eq(`#e{${/^[a-z]$/.test(to) ? `∠${to}` : inMx(to)}}`, '180°-#b{∠y}')], note: 'ひいた数が同じだから、のこりも同じ' },
    ],
    'となりの角とは、等しくない。となりの角とは、**たすと** $180°$ の関係。',
  );
}
/** 一直線が 180° のわけ */
export function whyLine(): Why {
  const O = [171, 26] as const;
  const line: LineSpec = { id: 'l', a: [40, 26], b: [302, 26] };
  const at = (d: number): FigSpec => ({
    h: 122,
    lines: [line, { id: 'r', a: O, b: [171 + 96 * Math.cos((d * Math.PI) / 180), 26 + 96 * Math.sin((d * Math.PI) / 180)], pen: 'a' }],
    angs: [{ id: 'w', w: { o: O, a0: 0, a1: d }, v: `${d}°`, pen: 'a', r: 40 }],
    alt: `線を ${d}° 回した図`,
  });
  return why('一直線の角は、なぜ 180° なの？', 'ぐるっと1まわりが $360°$。まっすぐ反対を向くのは、その**半分**だから $180°$。', [{ play: frames(at(30), at(90), at(150), at(180)), note: '線を回していくと、$180°$ で、まっすぐになる' }]);
}
/** 角に書く文字。大きさなら「65°」、● のような印ならそのまま */
const label = (v: Rat | string): string => (typeof v === 'string' ? v : dg(v));
/** 文の中での呼び方。h のような文字なら ∠h、● のような印ならそのまま */
const called = (to: string): string => (/^[a-z]$/.test(to) ? `$∠${to}$` : to);
/** 式の中での書き方 */
const inMx = (t: string): string => (/^[●○▲■]$/.test(t) ? `"${t}"` : t);

/* 下の3つに共通：
 *   th  n のかたむき（度）
 *   v   動かす角に書く文字（大きさか、● のような印）
 *   i   動かす角の番号。0〜3 が ℓ の交点（左上から、左まわりに a b c d）、4〜7 が m の交点（e f g h）
 *   to  重なる先の角の文字。その問題の ∠x の話でないときは、x にすると別の角とまちがえるので、○ などの印にする
 * その問題と同じ場所の角で見せる。ちがう場所の図だと、どの角の話か分からなくなるため。 */

/** 平行なとき、同位角が等しいわけ */
export function whyCor(th: number, v: Rat | string, i: number = 3, to: string = 'x'): Why {
  const f = paraFig(th, { h: 176 }),
    [l, m, n] = f.lines;
  /* 上の線を下へずらすか、下の線を上へずらすか */
  const down = i < 4;
  const [S, G] = down ? [f.P, f.Q] : [f.Q, f.P],
    [moved, stay] = down ? [l, m] : [m, l],
    [from, onto] = down ? ['ℓ', 'm'] : ['m', 'ℓ'];
  /* ずらす線は、交点を真ん中にして短めに（紙からはみ出さないように） */
  const half = Math.min(f.P[0], f.Q[0], 330 - f.P[0], 330 - f.Q[0]) - 8;
  const copy = ([x, y]: readonly [number, number]): LineSpec => ({ id: 'k', a: [x - half, y], b: [x + half, y], pen: 'b', w: 3, o: 0.75 });
  const mid = [(f.P[0] + f.Q[0]) / 2, (f.P[1] + f.Q[1]) / 2] as const;
  const w = f.w(i);
  const alt = `平行な2直線 ℓ・m と直線 n。${from} を n にそってずらすと、${onto} に重なる`;
  const x = an('x', f.w((i + 4) % 8), to, 'e');
  const base = { h: f.h, alt };
  const pale = [{ ...moved, o: 0.35 }, stay, n];
  return why(
    '平行だと、なぜ同位角が等しい？',
    `平行な2直線は、**同じ向き**。だから、$${from}$ を $n$ にそってずらすと、$${onto}$ にぴったり重なる。角も重なるから、等しい。`,
    [
      {
        play: frames(
          { ...base, lines: [l, m, n], angs: [an('a', w, label(v), 'a'), x] },
          { ...base, lines: [...pale, copy(S)], angs: [an('a', w, label(v), 'a'), x] },
          { ...base, lines: [...pale, copy(mid)], angs: [an('a', slideW(w, mid), label(v), 'a'), x] },
          { ...base, lines: [...pale, copy(G)], angs: [an('a', slideW(w, G), label(v), 'a')] },
        ),
        note: `だいだいの線は、$${from}$ をずらしたもの。向きを変えずに動かすと、青い角が ${called(to)} に重なる`,
      },
    ],
    '$ℓ$ と $m$ が平行でないと、ずらしても重ならない。だから、**平行のときだけ**等しい。',
  );
}
/** 平行なとき、錯角が等しいわけ */
export function whyAlt(th: number, v: Rat | string, i: number = 1, to: string = 'x'): Why {
  const f = paraFig(th, { h: 176 });
  const w = f.w(i),
    s = slideW(w, i < 4 ? f.Q : f.P);
  const far = ((i + 2) % 4) + (i < 4 ? 4 : 0);
  const alt = `平行な2直線 ℓ・m と直線 n。${i < 4 ? '上' : '下'}の角を n にそってずらし、半回転させると、錯角に重なる`;
  const x = an('x', f.w(far), to, 'e');
  const base = { h: f.h, lines: f.lines, alt };
  return why(
    '錯角は、なぜ等しい？',
    '同位角へずらしてから、対頂角へ半回転。どちらも大きさは変わらないから、**錯角も等しい**。',
    [
      {
        play: frames(
          { ...base, angs: [an('a', w, label(v), 'a'), x] },
          { ...base, angs: [an('a', s, label(v), 'a'), x] },
          { ...base, angs: [an('a', turnW(s, 90), label(v), 'a'), x] },
          { ...base, angs: [an('a', turnW(s, 180), label(v), 'a')] },
        ),
        note: `すべる（同位角）→ 半回転（対頂角）で、${called(to)} に重なる`,
      },
    ],
    '錯角は、2直線の**内がわ**で、$n$ をはさんで**反対がわ**にある2つの角。同じ側の角とまちがえやすい。',
  );
}
/** 同じ側の内側の2つの角をたすと 180° になるわけ。i は、1・2（ℓ の下がわ）か 4・7（m の上がわ） */
export function whyInn(th: number, v: Rat | string, i: number = 2, to: string = 'x'): Why {
  const f = paraFig(th, { h: 176 });
  const base = { h: f.h, lines: f.lines, alt: '平行な2直線の内がわで、同じ側にある2つの角' };
  const w = f.w(i),
    A = an('a', w, label(v), 'a'),
    x = an('x', f.w({ 1: 4, 2: 7, 4: 1, 7: 2 }[i] ?? 7), to, 'e');
  const side = typeof v === 'string' ? eq(`#a{${inMx(v)}}+#e{${inMx(to)}}`, '180°') : eq(`#e{∠${to}}`, `180°-${col('a', dg(v))}`);
  return why(
    '同じ側の内側の角は、等しくないの？',
    '等しくない。この2つは、**たすと** $180°$ になる。',
    [
      { play: frames({ ...base, angs: [A, x] }, { ...base, angs: [{ ...A, w: slideW(w, i < 4 ? f.Q : f.P) }, x] }), note: `同位角へずらすと、${called(to)} のとなりに来る。2つで一直線` },
      { lines: side },
    ],
    '「平行なら、どの角も等しい」ではない。等しいのは、同位角と錯角（と対頂角）。',
  );
}
/** 同位角（錯角）が等しければ平行、のわけ */
export function whyParallel(th: number, v: Rat): Why {
  const ok = paraFig(th, { h: 156 }),
    ng = paraFig(th, { h: 156, tilt: 14, par: false });
  const fr = (f: typeof ok, alt: string, w: string): Scene[] =>
    frames(
      { h: f.h, lines: f.lines.map((l) => ({ ...l, par: undefined })), angs: [an('a', f.w(3), dg(v), 'a')], alt },
      { h: f.h, lines: [...f.lines.map((l) => ({ ...l, par: undefined })), { id: 'k', a: [16, f.Q[1]], b: [316, f.Q[1]], pen: 'b', w: 3, o: 0.7 }], angs: [an('a', slideW(f.w(3), f.Q), w, 'a')], alt },
    );
  return why(
    '角が等しいと、なぜ平行といえる？',
    '$n$ から同じ角だけ開いた直線は、**同じ向き**になる。同じ向きの2直線は、どこまで行っても交わらない。',
    [
      { play: fr(ok, '同位角が等しい2直線。ずらした線が m に重なる', dg(v)), note: '等しいとき：ずらした線（だいだい）が、$m$ に重なる' },
      { play: fr(ng, '同位角が等しくない2直線。ずらした線は m に重ならない', dg(v)), note: '等しくないとき：$m$ に重ならない。のばすと、どこかで交わる' },
    ],
    '「平行だから、角が等しい」と「角が等しいから、平行」は、**逆の使い方**。いま分かっているのは、どちらかを見よう。',
  );
}

/** ∠A が C へうつる途中：AC の真ん中で、横を向いた形（錯角は、AC の真ん中を中心にした半回転で重なる） */
const half = (t: ReturnType<typeof triFig>): AngSpec['w'] => turnW(slideW(t.wA, [(t.A[0] + t.C[0]) / 2, (t.A[1] + t.C[1]) / 2]), -90);

/** 三角形の内角の和が 180° のわけ。a・b・c は角（度）、v は書く文字 */
export function whySum(a: number, b: number, c: number, v: readonly [string, string, string] = ['●', '▲', '■'], pens: readonly ['a' | 'c' | 'd' | 'e', 'a' | 'c' | 'd' | 'e', 'a' | 'c' | 'd' | 'e'] = ['a', 'c', 'd']): Why {
  const t = triFig(a, b, c, { ext: true, h: 178 });
  const base: Pick<FigSpec, 'h' | 'names'> = { h: t.h, names: t.names };
  const L: LineSpec[] = [...t.sides, t.toD, t.toE];
  const A = (w = t.wA): AngSpec => an('A', w, v[0], pens[0]),
    B = (w = t.wB): AngSpec => an('B', w, v[1], pens[1]),
    C = an('C', t.wC, v[2], pens[2]);
  const alt = '三角形の3つの角を、頂点 C に集めると、一直線になる';
  return why(
    '内角の和は、なぜ 180° なの？',
    '$C$ を通って、$AB$ に**平行な直線**をひく。錯角と同位角で、3つの角が $C$ に集まって**一直線**になる。',
    [
      {
        play: frames(
          { ...base, lines: t.sides, angs: [A(), B(), C], alt },
          { ...base, lines: L, angs: [A(), B(), C], alt },
          { ...base, lines: L, angs: [A(half(t)), B(), C], alt },
          { ...base, lines: L, angs: [A(t.A2), B(), C], alt },
          { ...base, lines: L, angs: [A(t.A2), B(t.B2), C], alt },
        ),
        note: '$∠A$ は**錯角**、$∠B$ は**同位角**として、$C$ にうつる',
        ms: 1100,
      },
    ],
    '角をはかったり、切ってならべたりするのは、その三角形で**確かめただけ**。平行線を使うと、どんな三角形でもいえる。',
  );
}
/** 外角とは、どの角のことか。1つの頂点に2つできるけれど、大きさは同じ。
 *  a・b は ∠A と ∠B の大きさ（図の形をその問題に合わせる）。to は、外角に書く文字 */
export function whyOuter(a: Rat, b: Rat, to: string): Why {
  const t = triFig(num(a), num(b), num(rest(a, b)), { ext: true, h: 202, low: 78 });
  /* AC を、C の先へのばした向き */
  const down = dirOf(t.A, t.C);
  const byD: LineSpec = { ...t.toD, help: true },
    byF: LineSpec = { id: 'cf', a: t.C, b: polar(t.C, 58, down), help: true };
  const c = (o?: number): AngSpec => an('c', t.wC, '∠C', 'g', o ? { o } : {});
  const x1 = an('x1', t.ext, to, 'e'),
    x2 = an('x2', dirW(t.C, 180, down), to, 'e');
  /* C のまわりは、内角と2つの外角でいっぱい。名前の C を書くと弧に重なるので、「∠C」の文字だけにする */
  const base = { h: t.h, names: t.names.filter((n) => n.v !== 'C') };
  return why(
    '外角は、どの角のこと？',
    '辺を**のばした線**と、となりの辺の間の角。のばし方は2通りあるけれど、どちらも**同じ大きさ**。',
    [
      {
        play: frames(
          { ...base, lines: t.sides, angs: [c()], alt: '三角形 ABC と、内角 ∠C' },
          { ...base, lines: [...t.sides, byD], angs: [c(0.45), x1], alt: '辺 BC を C の先へのばしてできる外角' },
          { ...base, lines: [...t.sides, byF], angs: [c(0.45), x2], alt: '辺 AC を C の先へのばしてできる外角' },
          { ...base, lines: [...t.sides, byD, byF], angs: [c(0.45), x1, x2], alt: '2つの外角は、対頂角の位置にあるので、同じ大きさ' },
        ),
        note: '$BC$ をのばしても、$AC$ をのばしてもよい。2つの外角は**対頂角**だから、等しい',
        ms: 1300,
      },
    ],
    '$∠C$ の外角は、2つのうちの**1つ分**。2つをたした大きさでも、$360°$ から $∠C$ をひいた大きさでもないよ。',
  );
}
/** 外角が、となり合わない2つの内角の和になるわけ。a・b は ∠A と ∠B の大きさ（図の形）。
 *   eg  その問題に無い数で例を出すとき（「たとえば」をつける）
 *   v   2つの角に書く文字。まだ分からない角は、大きさを書かずに x や ● にする（図から答えが分かってしまうため） */
export function whyExt(a: Rat, b: Rat, o: { eg?: boolean; v?: readonly [string, string] } = {}): Why {
  const [va, vb] = o.v ?? [dg(a), dg(b)];
  const sum = !o.v ? M(`${col('a', va)}+${col('c', vb)}=${dg(sumQ(a, b))}`) : /[●▲]/.test(va + vb) ? `${va} と ${vb} をたした大きさ` : M(`${col('a', va)}+${col('c', vb)}`);
  const c = rest(a, b),
    t = triFig(num(a), num(b), num(c), { ext: true, h: 178 });
  const base: Pick<FigSpec, 'h' | 'names'> = { h: t.h, names: [...t.names, { p: t.D, v: 'D' }] };
  const L: LineSpec[] = [...t.sides, t.toD, t.toE];
  const A = (w = t.wA): AngSpec => an('A', w, va, 'a'),
    B = (w = t.wB): AngSpec => an('B', w, vb, 'c');
  const alt = '三角形の外角に、となり合わない2つの内角がぴったり入る';
  return why(
    '外角は、なぜ2つの内角の和になる？',
    '外角 $∠ACD$ の中に、$AB$ に平行な線をひくと、$∠A$（錯角）と $∠B$（同位角）が**ぴったり入る**。',
    [
      {
        play: frames(
          { ...base, lines: [...t.sides, t.toD], angs: [A(), B()], alt },
          { ...base, lines: L, angs: [A(), B()], alt },
          { ...base, lines: L, angs: [A(half(t)), B()], alt },
          { ...base, lines: L, angs: [A(t.A2), B()], alt },
          { ...base, lines: L, angs: [A(t.A2), B(t.B2)], alt },
        ),
        note: `${o.eg ? `たとえば $∠A$ が ${M(dg(a))} なら、` : ''}$∠ACD$ は、${sum}`,
        ms: 1100,
      },
      {
        lines: [left(`∠ACD=180°-∠C`), left(`∠A+∠B=180°-∠C`)],
        note: '式で見ても、どちらも $180°$ から同じ $∠C$ をひいた大きさ',
      },
    ],
    '外角は、辺をのばした線と、となりの辺の間の角。$360°$ から内角をひいた大きさではないよ。',
  );
}
/** 角を1点に集めて、向き from からならべる図の角 */
export const pile = (o: readonly [number, number], from: number, as: readonly { id: string; w: AngSpec['w']; v: string; pen: AngSpec['pen'] }[]): AngSpec[] => {
  const ws = packW(
    o,
    from,
    as.map((x) => x.w),
  );
  return as.map((x, i) => ({ id: x.id, w: ws[i], v: x.v, pen: x.pen }));
};
