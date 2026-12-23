/* 平行線の間の折れ線：折れ目が1つ・2つ・3つ、正多角形と平行線。
 *
 * 折れ線の形は、線分1本ごとの「水平からの傾き」s[0], s[1], … だけで決まる。右下・左下・右下…と、ジグザグに下りる。
 *   はじめの角（ℓ と1本めの間）は s[0]、おわりの角（最後の1本と m の間）は s[最後]、折れ目の角は、となりあう2つの和。
 * 折れ目を通る平行線をひくと、折れ目の角が「上の部分」と「下の部分」に分かれ、錯角で上から下へ伝わっていく。 */
import { Q, qadd, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Board, angleScene, dirW, fitTo, sizeW, slideW, turnW, wedge, type AngSpec, type FigSpec, type LineSpec, type NameSpec, type Wedge } from '../../figure/anglefig.ts';
import { RAD, dist, polar } from '../../figure/geom.ts';
import { poly, type El, type P2, type Pen } from '../../figure/scene.ts';
import { choose, quiz, steps, why, type Builder } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { GIVEN, M, MARK, X, angField, col, dg, dt, niceAng, num, rAng, rest, sumQ, type Sub } from './base.ts';
import { an } from './figs.ts';
import { PART, dim, flat, hot, minus, quizExt, spanR, wrongs } from './hands.ts';
import { frames, whyAlt, whyExt, whyLine } from './whys.ts';

const ASK = '$∠x$ の大きさを求めよう。';
const GOT = '∠x の大きさが分かった';

/* ---- 折れ線の図 ---- */

export interface Bend {
  h: number;
  /** ℓ の上の A、折れ目（P・Q・R）、m の上の B */
  pts: P2[];
  lines: LineSpec[];
  names: NameSpec[];
  /** はじめの角（A の右下）・おわりの角 */
  wA: Wedge;
  wB: Wedge;
  /** 折れ目 i（1 から）の、全体・上の部分・下の部分 */
  at: (i: number) => { all: Wedge; up: Wedge; low: Wedge };
  /** 折れ目 i を通る平行線 */
  help: (i: number) => LineSpec;
}
/** 1本めの線分を m までのばした点。補助線「辺をのばす」で使う */
const reachM = (pts: readonly P2[], s0: number): P2 => {
  const A = pts[0],
    y = pts[pts.length - 1][1];
  return [A[0] + (A[1] - y) / Math.tan(s0 * RAD), y];
};
const PN = ['A', 'P', 'Q', 'R'] as const;
export function bendGeo(s: readonly number[], o: { reach?: boolean; h?: number; tall?: number } = {}): Bend {
  const n = s.length,
    h = o.h ?? (n > 3 ? 244 : n > 2 ? 230 : 206);
  const raw: P2[] = [[0, 0]];
  s.forEach((a, i) => {
    /* ねている線分は、短くなりすぎないように、すこし長くとる */
    const d = Math.max(0.42, Math.sin(a * RAD)),
      [x, y] = raw[i];
    raw.push([x + ((i % 2 ? -1 : 1) * d) / Math.tan(a * RAD), y - d]);
  });
  const fit = fitTo(o.reach ? [...raw, reachM(raw, s[0])] : raw, { x0: 56, y0: 34, x1: 282, y1: h - 34 }, (o.tall ?? 150) / -raw[n][1]);
  const pts = fit.slice(0, n + 1),
    A = pts[0],
    B = pts[n];
  const flatLine = (id: string, y: number, name?: string): LineSpec => ({ id, a: [16, y], b: [318, y], ...(name ? { name } : {}), par: 1, parAt: 0.93 });
  const last = s[n - 1];
  return {
    h,
    pts,
    lines: [flatLine('l', A[1], 'ℓ'), flatLine('m', B[1], 'm'), ...s.map((_, i): LineSpec => ({ id: `z${i}`, a: pts[i], b: pts[i + 1] }))],
    names: [...pts.slice(0, n).map((p, i): NameSpec => ({ p, v: PN[i] })), { p: B, v: 'B' }],
    wA: dirW(A, 360 - s[0], 360),
    wB: n % 2 ? dirW(B, 180 - last, 180) : dirW(B, 0, last),
    at(i) {
      const p = pts[i],
        [u, l] = [s[i - 1], s[i]];
      return i % 2 ? { all: dirW(p, 180 - u, 180 + l), up: dirW(p, 180 - u, 180), low: dirW(p, 180, 180 + l) } : { all: dirW(p, 360 - l, 360 + u), up: dirW(p, 0, u), low: dirW(p, 360 - l, 360) };
    },
    help: (i) => ({ id: `k${i}`, a: [16, pts[i][1]], b: [318, pts[i][1]], help: true, par: 1, parAt: 0.93 }),
  };
}

/** 折れ目 i の「全体」の弧の大きさ。両がわの線分からはみ出さないように */
const wideR = (g: Bend, i: number): number => {
  const a = g.at(i);
  return spanR([sizeW(a.up), sizeW(a.low)], 0.86 * Math.min(dist(g.pts[i], g.pts[i - 1]), dist(g.pts[i], g.pts[i + 1])));
};

/* ---- 補助線の話 ---- */

const quizAux = (which: 'par' | 'ext', p: string = 'P', plural: boolean = false): Quiz[] => [
  {
    q: 'このままでは、角がつながらない。どこに補助線をひく？',
    ok: which === 'par' ? `折れ目 $${p}$ を通る、$ℓ$ に平行な直線` : '$AP$ を、$m$ までのばした線',
    good: which === 'par' ? '平行な線をひくと、錯角で角をうつせるね。' : '辺をのばすと、三角形ができて、外角が使えるね。',
    ng: [
      { a: `折れ目 $${plural ? 'P' : p}$ を通る、$ℓ$ に垂直な直線`, why: '垂直な線をひいても、角がうつらない。同位角や錯角が使えるのは、どんな線のときかな' },
      { a: '$A$ と $B$ をむすぶ直線', why: '三角形はできるけれど、新しい角の大きさが、どれも分からないままだよ' },
    ],
  },
];
/** 補助線は、どう決めるか。2通りを、同じ折れ線で見せる */
function whyAux(s0: number, s1: number, which: 'par' | 'ext' | 'both' = 'both'): Why {
  const g = bendGeo([s0, s1], { reach: true, h: 176, tall: 112 }),
    C = reachM(g.pts, s0);
  const base = { h: g.h, names: g.names };
  const a = an('a', g.wA, '', 'a'),
    c = an('c', g.wB, '', 'c');
  const par = frames(
    { ...base, lines: g.lines, angs: [a, c], alt: '平行線の間の折れ線' },
    { ...base, lines: [...g.lines, g.help(1)], angs: [a, c], alt: '折れ目を通る平行線をひいた図' },
    { ...base, lines: [...g.lines, g.help(1)], angs: [an('a', g.at(1).up, '', 'a'), an('c', g.at(1).low, '', 'c')], alt: '2つの角が、錯角で折れ目に集まった図' },
  );
  const ext = frames(
    { ...base, lines: g.lines, angs: [a, c], alt: '平行線の間の折れ線' },
    { ...base, lines: [...g.lines, { id: 'e', a: g.pts[1], b: C, help: true }], angs: [a, c], alt: '辺を m までのばした図' },
    { ...base, lines: [...g.lines, { id: 'e', a: g.pts[1], b: C, help: true }], angs: [an('a', turnW(slideW(g.wA, C), 180), '', 'a'), c], alt: '角が錯角でうつり、三角形の2つの内角になった図' },
  );
  return why(
    '補助線は、どうやって決める？',
    '角がつながらないときの補助線は、**平行な線をひく**か、**辺をのばす**か。どちらも、錯角や外角が使えるようになる。',
    [...(which === 'ext' ? [] : [{ play: par, note: '平行な線：錯角で、2つの角が折れ目に集まる' }]), ...(which === 'par' ? [] : [{ play: ext, note: '辺をのばす：錯角で、2つの角が1つの三角形の中に入る' }])],
    '折れ目に線をひいても、**平行でない線**だと、錯角は等しくならない。',
  );
}

/** 錯角の相手をさがす：使う2本の平行線と線分だけを、こく残して見せる */
function whyBand(s: Pick<FigSpec, 'h' | 'lines' | 'names' | 'back'>, keep: readonly string[], x: Wedge, y: Wedge, seg: string, v: string): Why {
  const L = s.lines.map((l) => (keep.includes(l.id) ? { ...l, w: 3 } : { ...l, o: 0.22 }));
  const ax = an('x', x, 'x', 'e'),
    ay = an('y', y, v, 'b');
  return why(
    '∠x の錯角は、どこにある？',
    `錯角は、**2本の平行線と、1本の線分**でできる。$∠x$ は、$m$ と $${seg}$ の間の角。だから相手は、補助線と $${seg}$ の間の角。`,
    [
      {
        play: frames({ ...s, angs: [ax], alt: '∠x だけを書いた図' }, { ...s, lines: L, angs: [ax], alt: `m と補助線と線分 ${seg} だけを残した図` }, { ...s, lines: L, angs: [ax, ay], alt: '錯角の相手が見つかった図' }),
        note: `使う線だけを残すと、$${seg}$ をはさんだ、内がわの反対がわが見つかる`,
      },
    ],
    '折れ目の角の**全部**が錯角になるのではない。補助線から下の部分だけだよ。',
  );
}

/* ======== 折れ目が1つ ======== */

interface B1 {
  a: Rat;
  b: Rat;
  /** f1 内がわの角2つ　f2 はしの角と折れ目の角　f3 上の角だけ外がわ　f4 上も下も外がわ */
  k: 'f1' | 'f2' | 'f3' | 'f4';
  how: 'par' | 'ext';
  /** 傾き（はじめの角・おわりの角） */
  s0: Rat;
  s1: Rat;
  x: Rat;
}
const b1geo = (p: B1): Bend => bendGeo([num(p.s0), num(p.s1)], { reach: p.how === 'ext', tall: 132 });
function b1fig(p: B1, blank = false): FigSpec {
  const g = b1geo(p),
    [v1, v2] = blank ? MARK : [dg(p.a), dg(p.b)],
    P = g.at(1).all;
  const angs =
    p.k === 'f1'
      ? [an('a', g.wA, v1, 'a'), an('b', g.wB, v2, 'c'), an('x', P, 'x', 'e')]
      : p.k === 'f2'
        ? [an('a', g.wA, v1, 'a'), an('b', P, v2, 'c'), an('x', g.wB, 'x', 'e')]
        : [an('a', dirW(g.pts[0], 180, 360 - num(p.s0)), v1, 'a'), an('b', p.k === 'f4' ? dirW(g.pts[2], num(p.s1), 180) : g.wB, v2, 'c'), an('x', P, 'x', 'e')];
  return {
    h: g.h,
    lines: g.lines,
    names: g.names,
    angs,
    alt: `平行な2直線 ℓ・m の間の折れ線 APB。${p.k === 'f2' ? `A の角が ${dt(p.a)}、折れ目 P の角が ${dt(p.b)}、B の角が x` : `A の${p.k === 'f1' ? '' : '左がわの'}角が ${dt(p.a)}、B の${p.k === 'f4' ? '左がわの' : ''}角が ${dt(p.b)}、折れ目 P の角が x`}`,
  };
}
export const bend1: Sub<B1> = {
  kind: {
    k: 'bend1',
    name: '折れ目が1つ',
    group: '折れ線',
    sub: '平行線の間で、1回折れる線',
    form: '$ℓ//m$（図 {a}）。\n①の角 {0}°、②の角 {1}°\nのとき、$∠x$ の大きさは？\n補助線は {b}',
    f: [angField('①の角'), angField('②の角')],
    o: [
      {
        name: '図',
        items: [
          { v: 'f1', t: 'あ' },
          { v: 'f2', t: 'い' },
          { v: 'f3', t: 'う' },
          { v: 'f4', t: 'え' },
        ],
      },
      {
        name: '補助線',
        items: [
          { v: 'par', t: '平行な線' },
          { v: 'ext', t: '辺をのばす' },
        ],
      },
    ],
    ex: [vals('bend1', [40, 55], ['f1', 'par']), vals('bend1', [40, 55], ['f1', 'ext']), vals('bend1', [35, 95], ['f2', 'par']), vals('bend1', [130, 45], ['f3', 'par']), vals('bend1', [130, 145], ['f4', 'par'])],
    note: '図と、補助線のひき方をえらべる',
  },
  read(v) {
    const a = rAng(v, 0, '①の角', 12, 165),
      b = rAng(v, 1, '②の角', 12, 168),
      k = rOpt(v, 0, ['f1', 'f2', 'f3', 'f4']),
      how = rOpt(v, 1, ['par', 'ext']);
    if (k === 'f2') {
      const x = qsub(b, a);
      if (num(x) < 12) throw new UserError('図「い」では、折れ目の角②の中に、①と同じ角が入ります。②を、①より 12° 以上大きくしてください' + (num(a) > 90 ? `（①が外がわの角なら、180° からひいた ${dt(rest(a))} を入れてください）` : ''));
      return { a, b, k, how, s0: a, s1: x, x };
    }
    const s0 = k === 'f1' ? a : rest(a),
      s1 = k === 'f4' ? rest(b) : b,
      x = sumQ(s0, s1);
    if (num(x) > 168)
      throw new UserError(k === 'f4' ? '折れ目の角が大きすぎて、折れ線に見えません。①か②を、大きくしてください' : k === 'f3' ? '折れ目の角が大きすぎて、折れ線に見えません。①を大きくするか、②を小さくしてください' : '①と②の和が大きすぎて、折れ線に見えません。和を 168° 以下にしてください');
    return { a, b, k, how, s0, s1, x };
  },
  fig: (p, blank) => angleScene(b1fig(p, blank)),
  text: (p) => `平行線の間の折れ線：${dt(p.a)}、${dt(p.b)} と x`,
  ask: () => ({ text: `$ℓ//m$ のとき、${ASK}` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = b1geo(p),
      s0 = b1fig(p),
      [A, B, x] = s0.angs!,
      V = col('a', dg(p.a)),
      outA = p.k === 'f3' || p.k === 'f4',
      outB = p.k === 'f4';
    /* A3・B3 は、折れ線の内がわの角。はじめから内がわの角が分かっているときは、もとの角のまま */
    const A3 = outA ? an('a3', g.wA, dg(p.s0), 'b') : A,
      T = outA ? col('b', dg(p.s0)) : V,
      penT: Pen = outA ? 'b' : 'a';
    const B3 = outB ? an('b3', g.wB, dg(p.s1), 'd') : B,
      W = outB ? col('d', dg(p.s1)) : col('c', dg(p.b)),
      penW: Pen = outB ? 'd' : 'c';
    const keep = [...(outA ? [dim(A, 0.35)] : []), ...(outB ? [dim(B, 0.35)] : [])];
    const at = g.at(1);
    /* 2つの角が同じ大きさのとき、選択肢には「A の」「B の」もつける（大きさだけでは、どちらか分からないので） */
    const side = p.k !== 'f2' && num(p.s0) === num(p.s1) ? ['$A$ の ', '$B$ の '] : ['', ''];
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `$ℓ//m$ だけれど、$A$ と $B$ は**1本の線でつながっていない**。このままでは、錯角が使えない`, ...bd.show(s0) });
    /* 図う・え：外がわの角を、内がわの角になおす */
    if (outA)
      minus(b, {
        lhs: col('b', '∠a'),
        parts: [{ s: V, q: p.a }],
        label: 'となりの角を求める',
        goal: '折れ線の内がわの角を、先に求める',
        desc: `${M(V)} のとなりの角を $∠a$ とする。2つで一直線だから、$180°$ からひく`,
        q: '$∠a$ の大きさは？',
        first: bd.show({ ...s0, angs: [flat('z', g.pts[0], 180, 52), A, an('a3', g.wA, 'a', 'b'), B, x], alt: 'A の、となりの角を a とした図' }),
        end: bd.show({ ...s0, angs: [dim(A, 0.35), A3, B, x], alt: `A のとなりの角は ${dt(p.s0)}` }),
        why: whyLine(),
      });
    if (outB)
      minus(b, {
        lhs: col('d', '∠b'),
        parts: [{ s: col('c', dg(p.b)), q: p.b }],
        label: '下の角も、となりへ',
        goal: '下の角も、折れ線の内がわの角になおす',
        desc: `${M(col('c', dg(p.b)))} のとなりの角を $∠b$ とする。こちらも、2つで一直線`,
        q: '$∠b$ の大きさは？',
        first: bd.show({ ...s0, angs: [dim(A, 0.35), dim(A3, 0.4), flat('z2', g.pts[2], 0, 52), B, an('b3', g.wB, 'b', 'd'), x], alt: 'B の、となりの角を b とした図' }),
        end: bd.show({ ...s0, angs: [...keep, A3, B3, x], alt: `B のとなりの角は ${dt(p.s1)}` }),
      });
    const fig = (lines: LineSpec[], angs: AngSpec[], alt: string, more: Partial<FigSpec> = {}): FigSpec => ({ ...s0, lines: [...s0.lines, ...lines], angs: [...keep, ...angs], alt, ...more });
    const right = `${M(`${dg(p.s0)}+${dg(p.s1)}`)}`;
    const check = p.k === 'f2' ? `折れ目の角は、上の部分と下の部分の和。${M(`${dg(p.a)}+${dg(p.x)}=${dg(p.b)}`)} で合う` : p.how === 'par' ? `辺 $AP$ をのばすやり方でも、三角形の外角が ${right} になって、同じ答えになる` : `折れ目 $P$ を通る平行線をひくやり方でも、上と下の部分の和が ${right} になって、同じ答えになる`;

    if (p.how === 'par') {
      const K = [g.help(1)];
      const up = an('u', at.up, dg(p.s0), penT, PART),
        low = an('w', at.low, p.k === 'f2' ? 'a' : dg(p.s1), p.k === 'f2' ? 'b' : penW, PART);
      const whole: AngSpec = { ...(p.k === 'f2' ? B : x), span: true, r: wideR(g, 1) };
      b.add(say('折れ目 $P$ を通って、$ℓ$ と $m$ に平行な直線をひく'), {
        label: '補助線をひく',
        goal: 'はなれている角どうしを、つなげる',
        desc: `だいだいの点線が、**補助線**。折れ目の角が、**上の部分**と**下の部分**に分かれた`,
        ...bd.show(fig(K, [A3, B3, x], '折れ目 P を通る平行線をひいた図')),
        quiz: quizAux('par'),
        why: whyAux(num(p.s0), num(p.s1)),
      });
      if (p.k !== 'f2') {
        b.group({
          label: '錯角で、角をうつす',
          goal: '分かっている角を、折れ目に集める',
          desc: `錯角は等しいから、上の部分は ${M(T)}、下の部分は ${M(W)}`,
          quiz: quiz('$∠x$ の**上の部分**と等しい角は？', `${side[0]}$${dg(p.s0)}$ の角（錯角）`, [
            [`${side[1]}$${dg(p.s1)}$ の角（錯角）`, '下の角は、$m$ と補助線の間でつながっているよ。上の部分は、$ℓ$ と補助線の間を見よう'],
            ['下の部分の角（対頂角）', '上の部分と下の部分は、となりどうし。いつも等しいわけではないよ'],
          ]),
        });
        b.step(say(`上の部分は、錯角で ${M(T)}`), { label: '上の角をうつす', desc: `$ℓ$ と補助線は平行。${M(T)} の角が、すべって半回転して、上の部分に重なる`, ...bd.move(fig(K, [dim(A3, 0.4), B3, up, whole], '上の角を折れ目にうつした図'), [{ id: 'u', from: A3.id, via: 'slide-turn', spin: 180 }]), why: whyAlt(180 - num(p.s0), p.s0, 2, '○') });
        b.step(say(`下の部分は、錯角で ${M(W)}`), { label: '下の角をうつす', desc: `$m$ と補助線も平行。${M(W)} の角が、下の部分に重なる`, ...bd.move(fig(K, [dim(A3, 0.4), dim(B3, 0.4), up, low, whole], '下の角も折れ目にうつした図'), [{ id: 'w', from: B3.id, via: 'slide-turn', spin: 180 }]) });
        b.group({
          label: '2つの部分をたす',
          goal: '集めた角をたして、∠x を求める',
          desc: `${M(X)} は、上の部分と下の部分を合わせた角`,
          quiz: sumQuiz(p),
        });
        b.step(eq(X, `${T}+${W}`), { label: 'たし算の式にする', desc: `上の部分 ${M(T)} と、下の部分 ${M(W)} をたす` });
        b.step(eq(X, dg(p.x)), { label: '計算する', desc: M(`${T}+${W}=${dg(p.x)}`), ...bd.show(fig(K, [A3, B3, an('x', at.all, dg(p.x), 'e', { bold: true })], `x は ${dt(p.x)}`)) });
        return b.done({ answer: M(`∠x=${dg(p.x)}`), check, doneGoal: GOT });
      }
      /* 図い：折れ目の角から、上の部分をひく */
      b.add(say(`$P$ の上の部分は、錯角で ${M(V)}`), {
        label: '錯角で、上の角をうつす',
        goal: '折れ目の角の、上の部分を決める',
        desc: `$ℓ$ と補助線は平行だから、錯角は等しい。${M(V)} の角が、上の部分に重なる`,
        ...bd.move(fig(K, [dim(A, 0.4), whole, up, x], '上の角を折れ目にうつした図'), [{ id: 'u', from: 'a', via: 'slide-turn', spin: 180 }]),
        quiz: quiz(
          '折れ目の角の**上の部分**と等しい角は？',
          `$${dg(p.a)}$ の角（錯角）`,
          wrongs(
            ['$∠x$（錯角）', '$∠x$ は、$m$ と補助線の間でつながっているよ。上の部分は、$ℓ$ と補助線の間を見よう'],
            [`$${dg(p.b)}$ の半分`, '補助線は、折れ目の角を半分にする線ではないよ。平行な線だね', num(p.b) === num(p.a) * 2],
          ),
        ),
        why: whyAlt(180 - num(p.s0), p.s0, 2, '○'),
      });
      minus(b, {
        lhs: col('b', '∠a'),
        from: { s: W, q: p.b },
        parts: [{ s: V, q: p.a }],
        label: '下の部分を求める',
        goal: '折れ目の角から、上の部分をひく',
        desc: `下の部分を $∠a$ とする。全体 ${M(W)} から、上の部分 ${M(V)} をひく`,
        q: '下の部分 $∠a$ の大きさは？',
        ng: [
          [M(dg(p.b)), 'それは、上と下を合わせた、折れ目の角ぜんぶだよ'],
          [M(dg(sumQ(p.a, p.b))), '上の部分は、折れ目の角の**中**にある。たすと、全体より大きくなってしまうよ'],
        ],
        first: bd.show(fig(K, [dim(A, 0.4), whole, up, low, x], '下の部分を a とした図')),
        end: bd.show(fig(K, [dim(A, 0.4), whole, up, an('w', at.low, dg(p.x), 'b', PART), x], `下の部分は ${dt(p.x)}`)),
      });
      b.add(eq(X, col('b', dg(p.x))), {
        label: '錯角で、∠x へうつす',
        goal: '下の部分と等しい ∠x を決める',
        desc: `$m$ と補助線も平行。下の部分の錯角が ${M(X)} だから、同じ大きさ`,
        ...bd.move(fig(K, [A, dim(whole, 0.4), dim(up, 0.4), dim(an('w', at.low, dg(p.x), 'b', PART), 0.4), an('x2', g.wB, dg(p.x), 'b', { bold: true })], `x は ${dt(p.x)}`), [{ id: 'x2', from: 'w', via: 'slide-turn', spin: 180 }]),
        quiz: quiz('$∠x$ と等しいのは、どの角？', '折れ目の**下の部分**（錯角）', [
          ['折れ目の**上の部分**（錯角）', '上の部分は、$ℓ$ のほうの角の錯角。$∠x$ は、$m$ のほうにあるよ'],
          ['折れ目の角ぜんぶ（錯角）', '折れ目の角は、補助線で2つに分かれている。$m$ と補助線の間にあるのは、どちらかな'],
        ]),
        why: whyBand({ ...s0, lines: [...s0.lines, ...K] }, ['m', 'k1', 'z1'], g.wB, at.low, 'PB', dg(p.x)),
      });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check, doneGoal: GOT });
    }

    /* 辺をのばす */
    const C = reachM(g.pts, num(p.s0)),
      P = g.pts[1];
    const K: LineSpec[] = [{ id: 'e', a: P, b: C, help: true }],
      names = [...g.names, { p: C, v: 'C' }];
    const inC = an('c', turnW(slideW(g.wA, C), 180), dg(p.s0), penT);
    const back = [poly('tr', [P, g.pts[2], C], { fill: 0.1, pen: 'b', line: false })] as El[];
    b.add(say('$AP$ を、$m$ までのばす。交点を $C$ とする'), {
      label: '補助線をひく',
      goal: 'はなれている角どうしを、つなげる',
      desc: `だいだいの点線が、**補助線**。下に、三角形 $PBC$ ができた`,
      ...bd.show(fig(K, [A3, B3, x], 'AP を m までのばした図', { names, back })),
      quiz: quizAux('ext'),
      why: whyAux(num(p.s0), num(p.s1)),
    });
    b.add(eq(col(penT, '∠C'), T), {
      label: '錯角で、角をうつす',
      goal: '分かっている角を、三角形の中に入れる',
      desc: `$ℓ//m$ で、$AC$ は1本の直線。錯角は等しいから、${M(T)} の角が $∠C$ にうつる`,
      ...bd.move(fig(K, [dim(A3, 0.4), B3, x, inC], `∠C は ${dt(p.s0)}`, { names, back }), [{ id: 'c', from: A3.id, via: 'slide-turn', spin: 180 }]),
      quiz: quiz(`$∠C$ と等しい角は？`, `${side[0]}$${dg(p.s0)}$ の角（錯角）`, [
        [`${side[1]}$${dg(p.k === 'f2' ? p.b : p.s1)}$ の角（同位角）`, `$∠C$ は、のばした直線 $AC$ と $m$ の間の角。$AC$ が $ℓ$ と交わる所を見よう`],
        ['$∠APB$（対頂角）', '$∠APB$ は $P$ の角。$∠C$ とは、頂点がちがうよ'],
      ]),
      why: whyAlt(180 - num(p.s0), p.s0, 2, '○'),
    });
    /* P の外がわの角に、∠B と ∠C が入る */
    const inUp = an('u', at.up, dg(p.s0), penT, PART),
      inLow = an('w', at.low, p.k === 'f2' ? 'x' : dg(p.s1), p.k === 'f2' ? 'e' : penW, PART);
    if (p.k !== 'f2') {
      b.group({
        label: '外角のきまりを使う',
        goal: '∠x が、三角形 PBC の外角だと気づく',
        desc: `${M(X)} は、三角形 $PBC$ の**外角**。となり合わない2つの内角 ${M(T)} と ${M(W)} の和`,
        quiz: quizExt('$∠x$', '$∠B$', '$∠C$', '$∠BPC$', { v: [p.s1, p.s0] }),
      });
      b.step(eq(X, `${T}+${W}`), {
        label: '外角の式にする',
        desc: `外角 ${M(X)} の中に、$∠C$ と $∠B$ がぴったり入る`,
        ...bd.move(fig(K, [dim(A3, 0.4), dim(B3, 0.4), dim(inC, 0.4), { ...x, span: true, r: wideR(g, 1) }, inUp, inLow], '∠x の中に、∠C と ∠B が入った図', { names, back }), [
          { id: 'u', from: 'c', via: 'slide', at: [0, 0.6] },
          { id: 'w', from: B3.id, via: 'both', spin: 180, at: [0.4, 1] },
        ], 2400),
        why: whyExt(p.s0, p.s1),
      });
      b.step(eq(X, dg(p.x)), { label: '計算する', desc: M(`${T}+${W}=${dg(p.x)}`), ...bd.show(fig(K, [A3, B3, inC, an('x', at.all, dg(p.x), 'e', { bold: true })], `x は ${dt(p.x)}`, { names })) });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check, doneGoal: GOT });
    }
    b.add(eq(`${V}+${X}`, W), {
      label: '外角のきまりを使う',
      goal: '折れ目の角が、三角形 PBC の外角だと気づく',
      desc: `${M(W)} は、三角形 $PBC$ の**外角**。となり合わない2つの内角 ${M(V)} と ${M(X)} の和`,
      ...bd.move(fig(K, [dim(A, 0.4), dim(x, 0.4), dim(inC, 0.4), { ...B, span: true, r: wideR(g, 1) }, inUp, inLow], '折れ目の外角の中に、∠C と ∠x が入った図', { names, back }), [
        { id: 'u', from: 'c', via: 'slide', at: [0, 0.6] },
        { id: 'w', from: 'x', via: 'both', spin: 180, at: [0.4, 1] },
      ], 2400),
      quiz: quizExt(`$${dg(p.b)}$ の外角`, '$∠x$', '$∠C$', '$∠BPC$', { v: [p.s1, p.s0] }),
      why: whyExt(p.s0, p.s1, { v: [dg(p.s0), 'x'] }),
    });
    minus(b, {
      lhs: X,
      from: { s: W, q: p.b },
      parts: [{ s: V, q: p.a }],
      label: '外角からひく',
      goal: '外角から、分かっている内角をひく',
      desc: `外角 ${M(W)} から、${M(V)} をひいた残りが ${M(X)}`,
      ng: [
        [M(dg(rest(p.b))), 'それは、三角形の中の $∠BPC$ の大きさだよ'],
        [M(dg(sumQ(p.a, p.b))), `$${dg(p.b)}$ は外角で、2つの内角の**和**。もう和になっているよ`],
      ],
      end: bd.show(fig(K, [A, B, inC, an('x', g.wB, dg(p.x), 'e', { bold: true })], `x は ${dt(p.x)}`, { names })),
    });
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check, doneGoal: GOT });
  },
  make(t) {
    return until(() => {
      const k = t.pick(['f1', 'f1', 'f2', 'f3', 'f4'] as const),
        how = t.pick(['par', 'par', 'ext'] as const);
      const [s0, s1] = [niceAng(t, 28, 72), niceAng(t, 28, 72)];
      const a = k === 'f3' || k === 'f4' ? 180 - s0 : s0,
        b = k === 'f2' ? s0 + s1 : k === 'f4' ? 180 - s1 : s1;
      return s0 !== s1 && s0 + s1 >= 65 && s0 + s1 <= 135 && a !== b && vals('bend1', [a, b], [k, how]);
    });
  },
};
const sumQuiz = (p: B1): Quiz[] =>
  choose('$∠x$ の大きさは？', M(dg(p.x)), [
    [M(dg(rest(p.x))), '$180°$ からひくのは、一直線や三角形のとき。$∠x$ は、2つの部分を合わせた角だよ'],
    [M(dg(num(p.s0) > num(p.s1) ? qsub(p.s0, p.s1) : qsub(p.s1, p.s0))), '上の部分と下の部分は、重なっていない。合わせると、大きくなるはずだよ'],
    p.k === 'f3' && [M(dg(sumQ(p.a, p.b))), `$${dg(p.a)}$ は、折れ線の外がわの角。となりの角になおしてから、たそう`],
    p.k === 'f4' && [M(dg(sumQ(p.a, p.b))), '分かっていたのは、折れ線の外がわの角。となりの角になおしてから、たそう'],
    [M(dg(qadd(p.x, Q(10)))), 'たし算を、もう一度ていねいにしてみよう'],
  ]);

/* ======== 折れ目が2つ・3つ ======== */

interface Bn {
  /** 打った角（上から順に） */
  g: Rat[];
  /** 傾き */
  s: Rat[];
  /** end：おわりの角が x　mid：最後の折れ目の角が x */
  ask: 'end' | 'mid';
  x: Rat;
}
const ORD = ['1つめ', '2つめ', '3つめ'] as const;
function bnAngs(p: Bn, g: Bend, blank: boolean): AngSpec[] {
  const n = p.s.length,
    v = p.g.map((q, i) => (blank ? MARK[i] : dg(q)));
  const out: AngSpec[] = [an('a0', g.wA, v[0], GIVEN[0])];
  for (let i = 1; i < n; i++) {
    const isX = p.ask === 'mid' && i === n - 1;
    out.push(an(`a${i}`, g.at(i).all, isX ? 'x' : v[i], isX ? 'e' : GIVEN[i]));
  }
  out.push(p.ask === 'mid' ? an(`a${n}`, g.wB, v[n - 1], GIVEN[n - 1]) : an(`a${n}`, g.wB, 'x', 'e'));
  return out;
}
const bnGeo = (p: Bn): Bend => bendGeo(p.s.map(num), { tall: 180 });
const BEND_NAMES = ['P', 'Q', 'R'];
const bnFig = (p: Bn, blank = false): FigSpec => {
  const g = bnGeo(p),
    n = p.s.length;
  return { h: g.h, lines: g.lines, names: g.names, angs: bnAngs(p, g, blank), alt: `平行な2直線の間で、${n - 1}回折れる線。上から順に、角が ${p.g.map(dt).join('、')}${p.ask === 'mid' ? '（折れ目 Q の角が x）' : '、いちばん下の角が x'}` };
};
/** 折れ目の角が、となりの角より小さいとき */
const tooSmall = (i: number): UserError => new UserError(`${MARK[i]}の角が小さすぎて、折れ線がつながりません。${MARK[i]}は、上からうつってくる角より大きくしてください`);
function readBend(gs: Rat[], ask: 'end' | 'mid'): Bn {
  const s: Rat[] = [gs[0]];
  const bends = ask === 'mid' ? gs.slice(1, -1) : gs.slice(1);
  bends.forEach((q, i) => {
    const r = qsub(q, s[i]);
    if (num(r) < 10) throw tooSmall(i + 1);
    s.push(r);
  });
  if (ask === 'end') {
    const x = s[s.length - 1];
    return { g: gs, s, ask, x };
  }
  const e = gs[gs.length - 1],
    x = sumQ(s[s.length - 1], e);
  if (num(x) > 168) throw new UserError('折れ目の角 x が大きすぎて、折れ線に見えません。角を小さくしてください');
  s.push(e);
  return { g: gs, s, ask, x };
}
function solveBend(p: Bn): ReturnType<Builder['done']> {
  const b = steps(),
    bd = new Board(),
    g = bnGeo(p),
    s0 = bnFig(p),
    n = p.s.length,
    base = s0.angs!;
  const V = p.g.map((q, i) => col(GIVEN[i], dg(q)));
  const K = Array.from({ length: n - 1 }, (_, i) => g.help(i + 1)),
    ns = BEND_NAMES.slice(0, n - 1),
    all = ns.map((x) => `$${x}$`).join('、');
  /* いま見ている折れ目 cur の全体は、うすい弧にして、中に部分を書く。もう使った角はうすくする。
   * 前の折れ目に書いた部分は消す（書きのこすと、図が数字だらけになって、どこを見ればよいか分からなくなる） */
  const now = (cur: number, parts: AngSpec[], used: number = cur): AngSpec[] => [...base.map((a, i) => (i === cur ? { ...a, span: true, r: wideR(g, i) } : i < used || i > n ? dim(a, 0.3) : a)), ...parts];
  const fig = (alt: string, angs: readonly AngSpec[]): FigSpec => ({ ...s0, lines: [...s0.lines, ...K], angs, alt });
  const last = p.ask === 'mid' ? n - 1 : n;

  b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `折れ目が${n - 1}つある。上から順に、角を**うつしながら**下りていこう`, ...bd.show(s0) });
  b.add(say(`折れ目 ${all} を通って、$ℓ$ に平行な直線をひく`), {
    label: '補助線をひく',
    goal: 'はなれている角どうしを、つなげる',
    desc: `折れ目が${n - 1}つだから、平行な線も${n - 1}本。どの折れ目の角も、**上の部分**と**下の部分**に分かれる`,
    ...bd.show(fig('折れ目を通る平行線をひいた図', base)),
    quiz: quiz('補助線は、何本ひく？', `${n - 1}本。どの折れ目にも、$ℓ$ に平行な線をひく`, [
      ['1本。まん中に、$ℓ$ に平行な線をひく', '折れ目を通らないと、角がうつらないよ。線が折れている所を見よう'],
      ['1本。$A$ と $B$ をむすぶ線をひく', '$AB$ は $ℓ$ に平行ではないから、錯角が等しくならないよ'],
    ]),
    why: whyAux(num(p.s[0]), num(p.s[1]), 'par'),
  });
  let cur: { s: string; q: Rat; id: string; pen: Pen } = { s: V[0], q: p.s[0], id: 'a0', pen: GIVEN[0] };
  const LET2 = ['a', 'b', 'c'];
  for (let i = 1; i < n; i++) {
    const at = g.at(i),
      nm = ns[i - 1],
      isX = p.ask === 'mid' && i === n - 1;
    if (isX) break;
    const up = an(`u${i}`, at.up, dg(cur.q), cur.pen, PART);
    const low = dg(p.s[i]),
      name = col('b', `∠${LET2[i - 1]}`);
    b.group({
      label: `${nm} の下の部分を求める`,
      goal: `折れ目 ${nm} の角を、2つに分ける`,
      desc: `上の部分は、錯角で ${M(cur.s)}。${M(V[i])} からひいた残りが、下の部分 ${M(name)}`,
      quiz: choose(`折れ目 $${nm}$ の**下の部分**は、何度？`, M(low), [
        [M(dg(p.g[i])), `それは、折れ目 $${nm}$ の角ぜんぶ。上の部分をひこう`],
        [M(dg(cur.q)), 'それは、上の部分。錯角でうつってきた角だよ'],
        [M(dg(sumQ(p.g[i], cur.q))), '上の部分は、折れ目の角の**中**にある。たすと、全体より大きくなってしまうよ'],
        [M(dg(rest(p.g[i]))), '折れ目の角は、一直線ではないよ。上の部分の残りを考えよう'],
      ]),
    });
    b.step(say(`$${nm}$ の上の部分は、錯角で ${M(cur.s)}`), {
      label: '錯角でうつす',
      desc: i === 1 ? `$ℓ$ と補助線は平行。${M(cur.s)} の角が、$${nm}$ の上の部分に重なる` : `平行な線どうしだから、${M(cur.s)} の角が、$${nm}$ の上の部分に重なる`,
      ...bd.move(fig(`折れ目 ${nm} の上の部分が ${dt(cur.q)}`, now(i, [up])), [{ id: `u${i}`, from: cur.id, via: 'slide-turn', spin: i % 2 ? 180 : -180 }]),
      why: i === 1 ? whyAlt(180 - num(cur.q), cur.q, 2, '○') : whyZig(p),
    });
    b.step(eq(name, `${V[i]}-${cur.s}=${low}`), { label: '全体からひく', desc: `${M(V[i])} から、上の部分 ${M(cur.s)} をひいて、下の部分は ${M(low)}`, ...bd.show(fig(`折れ目 ${nm} の下の部分が ${dt(p.s[i])}`, now(i, [up, an(`w${i}`, at.low, low, 'b', PART)]))) });
    cur = { s: col('b', low), q: p.s[i], id: `w${i}`, pen: 'b' };
  }
  const R = p.g.filter((_, i) => i % 2 === 0),
    L = p.g.filter((_, i) => i % 2 === 1);
  const plus = (qs: readonly Rat[], x: boolean): string => [...qs.map(dg), ...(x ? [dg(p.x)] : [])].join('+');
  /* x の開く向き：おわりの角なら折れ目の数で決まり、折れ目の角なら Q だから右 */
  const xRight = p.ask === 'mid' ? true : n % 2 === 0;
  const RR = p.ask === 'mid' ? [p.g[0]] : R,
    LL = p.ask === 'mid' ? [p.g[1], p.g[2]] : L;
  const check = `右に開いた角の和は ${M(`${plus(RR, xRight)}=${dg(sumQ(...RR, ...(xRight ? [p.x] : [])))}`)}、左に開いた角の和は ${M(`${plus(LL, !xRight)}=${dg(sumQ(...LL, ...(xRight ? [] : [p.x])))}`)}。いつも等しくなる`;
  if (p.ask === 'end') {
    const goalAng = an('fin', g.wB, dg(p.x), 'b', { bold: true });
    b.add(eq(X, cur.s), {
      label: '錯角で、∠x へうつす',
      goal: '最後の部分と等しい ∠x を決める',
      desc: `$m$ と補助線も平行。$${ns[n - 2]}$ の下の部分の錯角が ${M(X)} だから、同じ大きさ`,
      ...bd.move(fig(`x は ${dt(p.x)}`, [...base.slice(0, n), goalAng]), [{ id: 'fin', from: cur.id, via: 'slide-turn', spin: 180 }]),
      quiz: choose('$∠x$ の大きさは？', M(dg(p.x)), [
        [M(dg(p.g[n - 1])), `それは、折れ目 $${ns[n - 2]}$ の角ぜんぶ。$m$ とつながっているのは、下の部分だけだよ`],
        [M(dg(rest(p.x))), '錯角は**等しい**角。$180°$ からひく必要はないよ'],
        [M(dg(p.s[n - 2])), `それは、$${ns[n - 2]}$ の上の部分。$∠x$ の錯角は、下の部分だよ`],
      ]),
      why: whyBand({ ...s0, lines: [...s0.lines, ...K] }, ['m', `k${n - 1}`, `z${n - 1}`], g.wB, g.at(n - 1).low, `${ns[n - 2]}B`, dg(p.x)),
    });
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check, doneGoal: GOT });
  }
  /* 折れ目 Q の角：上から来た角と、下から来た角の和 */
  const at = g.at(n - 1),
    nm = ns[n - 2],
    e = p.s[n - 1],
    E = V[n - 1];
  const up9 = an('u9', at.up, dg(cur.q), 'b', PART),
    low9 = an('w9', at.low, dg(e), GIVEN[n - 1], PART);
  b.group({
    label: `${nm} に、上と下から集める`,
    goal: '∠x の上の部分と下の部分を、それぞれ決める',
    desc: `上の部分は、$P$ からの錯角で ${M(cur.s)}。下の部分は、$B$ からの錯角で ${M(E)}`,
    quiz: quiz('$∠x$ の**下の部分**と等しい角は？', `$B$ の $${dg(e)}$ の角（錯角）`, [
      [`$P$ の下の部分 $${dg(cur.q)}$（錯角）`, 'それは、$∠x$ の**上の部分**と等しい角だよ。$m$ と補助線の間を見よう'],
      [`$P$ の角ぜんぶ $${dg(p.g[1])}$（錯角）`, '$P$ の角は、補助線で2つに分かれている。全部がうつるわけではないよ'],
    ]),
  });
  b.step(say(`上の部分は、錯角で ${M(cur.s)}`), { label: '上の角をうつす', desc: `$P$ の下の部分が、$${nm}$ の上の部分に重なる`, ...bd.move(fig(`折れ目 ${nm} の上の部分が ${dt(cur.q)}`, now(n - 1, [up9])), [{ id: 'u9', from: cur.id, via: 'slide-turn', spin: -180 }]), why: whyZig(p) });
  b.step(say(`下の部分は、錯角で ${M(E)}`), { label: '下の角をうつす', desc: `$B$ の ${M(E)} の角が、$${nm}$ の下の部分に重なる`, ...bd.move(fig(`折れ目 ${nm} の下の部分が ${dt(e)}`, now(n - 1, [up9, low9], n + 1)), [{ id: 'w9', from: `a${n}`, via: 'slide-turn', spin: 180 }]) });
  b.group({
    label: '2つの部分をたす',
    goal: '集めた角をたして、∠x を求める',
    desc: `${M(X)} は、上の部分と下の部分を合わせた角`,
    quiz: choose('$∠x$ の大きさは？', M(dg(p.x)), [
      [M(dg(sumQ(p.g[1], e))), `$P$ の角 $${dg(p.g[1])}$ は、全部はうつらない。下の部分だけだよ`],
      [M(dg(rest(p.x))), '$180°$ からひくのは、一直線や三角形のとき。$∠x$ は、2つの部分を合わせた角だよ'],
      [M(dg(num(cur.q) > num(e) ? qsub(cur.q, e) : qsub(e, cur.q))), '上の部分と下の部分は、重なっていない。合わせると、大きくなるはずだよ'],
    ]),
  });
  b.step(eq(X, `${cur.s}+${E}`), { label: 'たし算の式にする', desc: `上の部分 ${M(cur.s)} と、下の部分 ${M(E)} をたす` });
  b.step(eq(X, dg(p.x)), { label: '計算する', desc: M(`${cur.s}+${E}=${dg(p.x)}`), ...bd.show(fig(`x は ${dt(p.x)}`, base.map((a, i) => (i === last ? { ...a, v: dg(p.x), bold: true } : a)))) });
  return b.done({ answer: M(`∠x=${dg(p.x)}`), check, doneGoal: GOT });
}
/** ジグザグに伝わるようす */
function whyZig(p: Bn): Why {
  const g = bnGeo(p),
    n = p.s.length;
  const K = Array.from({ length: n - 1 }, (_, i) => g.help(i + 1));
  const pens: Pen[] = ['a', 'c', 'd', 'e'];
  const w: AngSpec[][] = p.s.map((q, i) => {
    const v = dg(q),
      pen = pens[i];
    const top = i === 0 ? g.wA : g.at(i).low,
      bot = i === n - 1 ? g.wB : g.at(i + 1).up;
    return [an(`t${i}`, top, v, pen), an(`b${i}`, bot, v, pen)];
  });
  const base = { h: g.h, lines: [...g.lines, ...K], names: g.names };
  return why(
    'なぜ、上から順にうつせるの？',
    '補助線で、図が**平行線の帯**に分かれる。1つの帯の中では、線分は1本だけ。だから、その上と下の角が**錯角で等しい**。',
    [
      {
        play: frames(...w.map((_, i) => ({ ...base, angs: w.slice(0, i + 1).flat(), alt: `上から${ORD[i] ?? '4つめ'}の帯で、同じ大きさの角が2つ` }))),
        note: '同じ色どうしが、錯角。上の帯から順に決まっていく',
      },
    ],
    '折れ目の角ぜんぶが、次の折れ目にうつるのではない。うつるのは、**同じ帯の中の部分**だけ。',
  );
}
export const bend2: Sub<Bn> = {
  kind: {
    k: 'bend2',
    name: '折れ目が2つ',
    group: '折れ線',
    sub: '平行線の間で、2回折れる線',
    form: '$ℓ//m$。{a} が $x$ で、\nほかの角は、上から順に\n{0}°、{1}°、{2}°\n$∠x$ の大きさは？',
    f: [angField('①の角'), angField('②の角'), angField('③の角')],
    o: [
      {
        name: '求める角',
        items: [
          { v: 'end', t: '下のはし' },
          { v: 'mid', t: '折れ目' },
        ],
      },
    ],
    ex: [vals('bend2', [30, 80, 90], ['end']), vals('bend2', [25, 70, 40], ['mid']), vals('bend2', [42, 95, 88], ['end'])],
    note: '図の①②③を、上から順に入れる',
  },
  read(v) {
    const ask = rOpt(v, 0, ['end', 'mid']);
    return readBend([rAng(v, 0, '①の角', 10, 90), rAng(v, 1, '②の角', 20, 165), rAng(v, 2, '③の角', ask === 'mid' ? 10 : 20, ask === 'mid' ? 90 : 165)], ask);
  },
  fig: (p, blank) => angleScene(bnFig(p, blank)),
  text: (p) => `2回折れる線の角：${p.g.map(dt).join('、')} と x`,
  ask: () => ({ text: `$ℓ//m$ のとき、${ASK}` }),
  start: () => '∠x の大きさを求める',
  solve: solveBend,
  make(t) {
    return until(() => {
      const s = [niceAng(t, 25, 60), niceAng(t, 28, 62), niceAng(t, 25, 60)],
        ask = t.pick(['end', 'end', 'mid'] as const);
      if (new Set(s).size < 3) return null;
      return vals('bend2', ask === 'end' ? [s[0], s[0] + s[1], s[1] + s[2]] : [s[0], s[0] + s[1], s[2]], [ask]);
    });
  },
};
export const bend3: Sub<Bn> = {
  kind: {
    k: 'bend3',
    name: '折れ目が3つ',
    group: '折れ線',
    sub: '平行線の間で、3回折れる線',
    form: '$ℓ//m$。折れ線の角が、上から順に\n{0}°、{1}°、\n{2}°、{3}° のとき、\nいちばん下の $∠x$ の大きさは？',
    f: [angField('①の角'), angField('②の角'), angField('③の角'), angField('④の角')],
    ex: [vals('bend3', [30, 75, 85, 75]), vals('bend3', [25, 65, 80, 90]), vals('bend3', [38, 80, 77, 70])],
    note: '図の①②③④を、上から順に入れる',
  },
  read: (v) => readBend([rAng(v, 0, '①の角', 10, 90), rAng(v, 1, '②の角', 20, 165), rAng(v, 2, '③の角', 20, 165), rAng(v, 3, '④の角', 20, 165)], 'end'),
  fig: (p, blank) => angleScene(bnFig(p, blank)),
  text: (p) => `3回折れる線の角：${p.g.map(dt).join('、')} と x`,
  ask: () => ({ text: `$ℓ//m$ のとき、${ASK}` }),
  start: () => '∠x の大きさを求める',
  solve: solveBend,
  make(t) {
    return until(() => {
      /* 線分が4本で短いので、数字が入るように、ねすぎない線にする */
      const s = [niceAng(t, 30, 55), niceAng(t, 32, 55), niceAng(t, 32, 55), niceAng(t, 30, 55)];
      return new Set(s).size === 4 && vals('bend3', [s[0], s[0] + s[1], s[1] + s[2], s[2] + s[3]]);
    });
  },
};

/* ======== 正多角形と平行線 ======== */

type Shape = 'tri' | 'sq' | 'pen';
interface Rg {
  a: Rat;
  sh: Shape;
  side: 'r' | 'l';
  /** B の下の部分（m と CB の間の角） */
  y: Rat;
  x: Rat;
}
const SH: Record<Shape, { name: string; n: number; deg: number }> = { tri: { name: '正三角形', n: 3, deg: 60 }, sq: { name: '正方形', n: 4, deg: 90 }, pen: { name: '正五角形', n: 5, deg: 108 } };
interface RgFig {
  h: number;
  ps: P2[];
  lines: LineSpec[];
  names: NameSpec[];
  wA: Wedge;
  wB: Wedge;
  up: Wedge;
  low: Wedge;
  wC: Wedge;
  wCl: Wedge;
  wCin: Wedge;
  help: LineSpec;
}
/** A が ℓ の上、C が m の上、B が右の折れ目。ほかの頂点は、B の反対がわ（左）にできる */
function rgGeo(p: Rg): RgFig {
  const { n, deg } = SH[p.sh],
    a = num(p.a),
    y = num(p.y),
    h = 212;
  const B: P2 = [0, 0],
    A = polar(B, 1, 180 - a),
    C = polar(B, 1, 180 + y);
  const raw: P2[] = [A, B, C];
  let d = 180 + y;
  for (let i = 3; i < n; i++) {
    /* C → D → E。まわる向きは B → C と同じ */
    d -= 180 - deg;
    raw.push(polar(raw[i - 1], 1, d));
  }
  const ps = fitTo(raw, { x0: 60, y0: 36, x1: 262, y1: h - 36 });
  const [pa, pb, pc] = ps;
  const L = (id: string, yy: number, name: string): LineSpec => ({ id, a: [16, yy], b: [318, yy], name, par: 1, parAt: 0.93 });
  const g: P2 = [ps.reduce((s, q) => s + q[0], 0) / n, ps.reduce((s, q) => s + q[1], 0) / n];
  return {
    h,
    ps,
    lines: [L('l', pa[1], 'ℓ'), L('m', pc[1], 'm'), ...ps.map((q, i): LineSpec => ({ id: `s${i}`, a: q, b: ps[(i + 1) % n] }))],
    names: ps.map((q, i) => ({ p: q, v: 'ABCDE'[i], from: g })),
    wA: dirW(pa, 360 - a, 360),
    wB: dirW(pb, 180 - a, 180 + y),
    up: dirW(pb, 180 - a, 180),
    low: dirW(pb, 180, 180 + y),
    wC: dirW(pc, 0, y),
    wCl: dirW(pc, y + deg, 180),
    wCin: wedge(pb, pc, ps[3 % n]),
    help: { id: 'k', a: [16, pb[1]], b: [318, pb[1]], help: true, par: 1, parAt: 0.93 },
  };
}
const rgFig = (p: Rg, blank = false): FigSpec => {
  const g = rgGeo(p);
  return {
    h: g.h,
    lines: g.lines,
    names: g.names,
    back: [poly('body', g.ps, { fill: 0.08, pen: 'c', line: false })] as El[],
    angs: [an('a', g.wA, blank ? '①' : dg(p.a), 'a'), an('x', p.side === 'r' ? g.wC : g.wCl, 'x', 'e')],
    alt: `平行な2直線の間に、${SH[p.sh].name}がある図。頂点 A が ℓ、頂点 C が m の上。A の右がわの角が ${dt(p.a)}、C の${p.side === 'r' ? '右' : '左'}がわの角が x`,
  };
};
export const reg: Sub<Rg> = {
  kind: {
    k: 'reg',
    name: '正多角形と平行線',
    group: '折れ線',
    sub: '正三角形・正方形・正五角形',
    form: '$ℓ//m$ の間に、{a} がある。\n①の角が {0}° のとき、\n頂点 $C$ の {b} の $∠x$ は？',
    f: [angField('①の角')],
    o: [
      {
        name: '図形',
        items: [
          { v: 'tri', t: '正三角形' },
          { v: 'sq', t: '正方形' },
          { v: 'pen', t: '正五角形' },
        ],
      },
      {
        name: '求める所',
        items: [
          { v: 'r', t: '右がわ' },
          { v: 'l', t: '左がわ' },
        ],
      },
    ],
    ex: [vals('reg', [25], ['tri', 'r']), vals('reg', [38], ['sq', 'r']), vals('reg', [50], ['pen', 'r']), vals('reg', [20], ['tri', 'l'])],
    note: '頂点 $A$ が $ℓ$、頂点 $C$ が $m$ の上にある図',
  },
  read(v) {
    const sh = rOpt(v, 0, ['tri', 'sq', 'pen']),
      side = rOpt(v, 1, ['r', 'l']);
    const [lo, hi] = sh === 'tri' ? [10, 50] : sh === 'sq' ? [12, 78] : [side === 'l' ? 48 : 40, 68];
    const q = rAng(v, 0, '①の角', 5, 170);
    if (num(q) < lo || num(q) > hi) throw new UserError(`${SH[sh].name}では、①の角は ${lo}° から ${hi}° までにしてください（それ以外だと、図形が ℓ と m の間におさまりません）`);
    const y = qsub(Q(SH[sh].deg), q);
    return { a: q, sh, side, y, x: side === 'r' ? y : rest(Q(SH[sh].deg), y) };
  },
  fig: (p, blank) => angleScene(rgFig(p, blank)),
  text: (p) => `平行線と${SH[p.sh].name}：${dt(p.a)} と x`,
  ask: (p) => ({ text: `$ℓ//m$ で、${p.sh === 'pen' ? '五角形 $ABCDE$' : p.sh === 'sq' ? '四角形 $ABCD$' : '三角形 $ABC$'} は${SH[p.sh].name}。\n${ASK}` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = rgGeo(p),
      s0 = rgFig(p),
      [A, x] = s0.angs!,
      sh = SH[p.sh],
      V = col('a', dg(p.a)),
      F = `#c{${sh.deg}°}`,
      Y = col('b', dg(p.y));
    const B = an('b', g.wB, `${sh.deg}°`, 'c'),
      span: AngSpec = { ...B, span: true, r: spanR([num(p.a), num(p.y)]) },
      up = an('u', g.up, dg(p.a), 'a', PART),
      low = an('w', g.low, dg(p.y), 'b', PART);
    const fig = (angs: AngSpec[], alt: string, help = true): FigSpec => ({ ...s0, lines: help ? [...s0.lines, g.help] : s0.lines, angs, alt });
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `書いてある角は ${M(V)} だけ。でも、**${sh.name}の角**は、決まった大きさだよ`, ...bd.show(s0) });
    const inner = p.sh === 'tri' ? '180°÷3' : p.sh === 'sq' ? '360°÷4' : '540°÷5';
    b.add(eq('#c{∠B}', `${inner}=${F}`), {
      label: `${sh.name}の角を書く`,
      goal: '分かる角を、図に書きこむ',
      desc: `${sh.name}は、どの角も等しい。1つの角は ${M(F)}`,
      ...bd.show(fig([A, hot(B), x], `∠B は ${sh.deg}°`, false)),
      quiz: choose(`${sh.name}の1つの角は？`, M(`${sh.deg}°`), [
        p.sh !== 'tri' && [M('60°'), 'それは、正三角形の角だよ'],
        p.sh !== 'sq' && [M('90°'), 'それは、正方形の角だよ'],
        p.sh === 'pen' && [M('72°'), '$360°÷5$ は、外角の大きさ。内角は、$180°$ から外角をひいた角だよ'],
        p.sh === 'pen' && [M('120°'), 'それは、正六角形の角だよ'],
        p.sh !== 'pen' && [M('108°'), 'それは、正五角形の角だよ'],
      ]),
      why: why(`${sh.name}の1つの角は、なぜ ${sh.deg}°？`, p.sh === 'tri' ? '三角形の内角の和は $180°$。正三角形は、3つの角がみんな等しいから、3でわる。' : p.sh === 'sq' ? '四角形は、三角形2つに分けられる。内角の和は $360°$。4つの角が等しいから、4でわる。' : '五角形は、1つの頂点から線をひくと、**三角形3つ**に分けられる。内角の和は $540°$。5つの角が等しいから、5でわる。', [
        p.sh === 'tri' ? { lines: [eq('180°÷3', '60°')] } : p.sh === 'sq' ? { lines: [eq('180°×2', '360°'), eq('360°÷4', '90°')] } : { lines: [eq('180°×3', '540°'), eq('540°÷5', '108°')] },
        ...(p.sh === 'tri' ? [] : [{ fig: splitFig(p, g), note: `三角形${sh.n - 2}つに分けた図` }]),
      ]),
    });
    b.add(say('頂点 $B$ を通って、$ℓ$ と $m$ に平行な直線をひく'), {
      label: '補助線をひく',
      goal: 'はなれている角どうしを、つなげる',
      desc: `$A$、$B$、$C$ を通る**折れ線**だと思うと、$B$ が折れ目。$∠B$ が、上の部分と下の部分に分かれる`,
      ...bd.show(fig([A, B, x], '頂点 B を通る平行線をひいた図')),
      quiz: quiz('どこに補助線をひく？', '頂点 $B$ を通る、$ℓ$ に平行な直線', [
        ['頂点 $B$ を通る、$ℓ$ に垂直な直線', '垂直な線をひいても、角がうつらない。錯角が使えるのは、どんな線のときかな'],
        ['$A$ と $C$ をむすぶ直線', p.sh === 'tri' ? '$AC$ は、もう三角形の辺になっているよ。$ℓ$ と $m$ につながる、新しい線を考えよう' : 'それでも解けるけれど、新しい角が増えてしまう。$∠B$ をそのまま使える線を考えよう'],
      ]),
      why: whyAux(num(p.a), num(p.y), 'par'),
    });
    b.add(say(`$∠B$ の上の部分は、錯角で ${M(V)}`), {
      label: '錯角で、角をうつす',
      goal: '∠B の上の部分を決める',
      desc: `$ℓ$ と補助線は平行。${M(V)} の角が、$∠B$ の上の部分に重なる`,
      ...bd.move(fig([dim(A, 0.4), span, up, x], '上の部分にうつした図'), [{ id: 'u', from: 'a', via: 'slide-turn', spin: 180 }]),
      quiz: quiz(
        '$∠B$ の**上の部分**と等しい角は？',
        `$${dg(p.a)}$ の角（錯角）`,
        wrongs(
          ['$∠B$ の半分', '補助線は、$∠B$ を半分にする線ではないよ。平行な線だね', sh.deg === num(p.a) * 2],
          ['$∠x$（錯角）', '$∠x$ は $m$ のほうの角。上の部分は、$ℓ$ と補助線の間を見よう'],
        ),
      ),
      why: whyAlt(180 - num(p.a), p.a, 2, '○'),
    });
    minus(b, {
      lhs: '#b{∠a}',
      from: { s: F, q: Q(sh.deg) },
      parts: [{ s: V, q: p.a }],
      label: '下の部分を求める',
      goal: '∠B から、上の部分をひく',
      desc: `下の部分を $∠a$ とする。$∠B$ の ${M(F)} から、上の部分 ${M(V)} をひく`,
      q: '下の部分 $∠a$ の大きさは？',
      ng: [[M(dg(rest(p.a))), `ひかれる数は、$∠B$ の $${sh.deg}°$ だよ。一直線の $180°$ ではないね`]],
      first: bd.show(fig([dim(A, 0.4), span, up, an('w', g.low, 'a', 'b', PART), x], '下の部分を a とした図')),
      end: bd.show(fig([dim(A, 0.4), span, up, low, x], `下の部分は ${dt(p.y)}`)),
    });
    if (p.side === 'r') {
      b.add(eq(X, Y), {
        label: '錯角で、∠x へうつす',
        goal: '下の部分と等しい ∠x を決める',
        desc: `$m$ と補助線も平行。下の部分の錯角が ${M(X)} だから、同じ大きさ`,
        ...bd.move(fig([A, dim(span, 0.4), dim(up, 0.4), dim(low, 0.4), an('x2', g.wC, dg(p.x), 'b', { bold: true })], `x は ${dt(p.x)}`), [{ id: 'x2', from: 'w', via: 'slide-turn', spin: 180 }]),
        quiz: quiz('$∠x$ と等しいのは、どの角？', '$∠B$ の**下の部分**（錯角）', [
          ['$∠B$ の**上の部分**（錯角）', '上の部分は、$ℓ$ のほうの角の錯角。$∠x$ は、$m$ のほうにあるよ'],
          ['$∠B$ ぜんぶ（錯角）', '$∠B$ は、補助線で2つに分かれている。$m$ と補助線の間にあるのは、どちらかな'],
        ]),
        why: whyBand({ ...s0, lines: [...s0.lines, g.help] }, ['m', 'k', 's1'], g.wC, g.low, 'BC', dg(p.y)),
      });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `$∠B$ は、上の部分と下の部分の和。${M(`${dg(p.a)}+${dg(p.x)}=${sh.deg}°`)} で合う`, doneGoal: GOT });
    }
    const right = an('w2', g.wC, dg(p.y), 'b'),
      inC = an('c', g.wCin, `${sh.deg}°`, 'c');
    b.add(say(`$C$ の右がわの角は、錯角で ${M(Y)}`), {
      label: '錯角で、C へうつす',
      goal: '∠x と同じ頂点 C に、角を集める',
      desc: `$m$ と補助線も平行。下の部分の錯角は、$C$ の**右がわ**にある`,
      ...bd.move(fig([A, dim(span, 0.4), dim(up, 0.4), dim(low, 0.4), right, x], 'C の右がわにうつした図'), [{ id: 'w2', from: 'w', via: 'slide-turn', spin: 180 }]),
      quiz: quiz('下の部分の**錯角**は、どこにある？', '$C$ の右がわ（$BC$ と $m$ の間）', [
        ['$C$ の左がわ（$∠x$）', '錯角は、線分 $BC$ をはさんで反対がわ。$∠x$ と線分 $BC$ の間には、図形の角が入っているよ'],
        ['$A$ の右がわ', 'それは、上の部分の錯角だよ'],
      ]),
      why: whyBand({ ...s0, lines: [...s0.lines, g.help] }, ['m', 'k', 's1'], g.wC, g.low, 'BC', dg(p.y)),
    });
    b.add(eq(`${X}+${F}+${Y}`, '180°'), {
      label: '一直線を見つける',
      goal: 'C に集まった3つの角の関係を見る',
      desc: `$C$ には、${M(X)}・${sh.name}の角 ${M(F)}・${M(Y)} がならんで、**一直線**になっている`,
      ...bd.show(fig([flat('z', g.ps[2], 0, 54), A, right, inC, x], 'C で3つの角が一直線')),
      quiz: quiz('$C$ にならんだ3つの角の関係は？', 'たすと $180°$（一直線）', [
        [`たすと $${sh.deg}°$`, `$${sh.deg}°$ は、${sh.name}の角1つだけ。ならんだ3つを、ぜんぶ見よう`],
        ['たすと $360°$（1まわり）', '$m$ の上がわだけだから、1まわりの半分だよ'],
      ]),
      why: whyLine(),
    });
    minus(b, {
      lhs: X,
      parts: [
        { s: F, q: Q(sh.deg) },
        { s: Y, q: p.y },
      ],
      goal: '一直線の角から、分かっている2つの角をひく',
      desc: '$180°$ から、2つの角の和をひく',
      end: bd.show(fig([A, right, inC, an('x', g.wCl, dg(p.x), 'e', { bold: true })], `x は ${dt(p.x)}`)),
    });
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `$C$ の3つの角をたすと、${M(`${dg(p.x)}+${sh.deg}°+${dg(p.y)}=180°`)}`, doneGoal: GOT });
  },
  make(t, lv) {
    return until(() => {
      const sh = t.pick(['tri', 'sq', 'pen'] as const),
        side = lv >= 4 || t.chance(0.35) ? 'l' : 'r';
      const a = sh === 'tri' ? niceAng(t, 15, 45) : sh === 'sq' ? niceAng(t, 22, 68) : niceAng(t, side === 'l' ? 52 : 42, 66);
      const y = SH[sh].deg - a,
        x = side === 'r' ? y : 180 - SH[sh].deg - y;
      return x !== a && y !== a && x >= 14 && vals('reg', [a], [sh, side]);
    });
  },
};
/** 正方形・正五角形を、三角形に分けた図 */
function splitFig(p: Rg, g: RgFig): ReturnType<typeof angleScene> {
  const ps = fitTo(g.ps, { x0: 110, y0: 26, x1: 232, y1: 128 });
  const n = ps.length;
  return angleScene({
    h: 150,
    lines: [...ps.map((q, i): LineSpec => ({ id: `s${i}`, a: q, b: ps[(i + 1) % n] })), ...Array.from({ length: n - 3 }, (_, i): LineSpec => ({ id: `d${i}`, a: ps[0], b: ps[i + 2], help: true }))],
    names: ps.map((q, i) => ({ p: q, v: 'ABCDE'[i], from: [171, 77] })),
    alt: `${SH[p.sh].name}を、頂点 A からひいた線で、三角形${n - 2}つに分けた図`,
  });
}
