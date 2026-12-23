/* 折り返し：テープ・長方形の紙・三角形の紙。
 * どれも、いちばん大事なのは1つだけ：「折り返した角は、もとの角と等しい」。等しい角に印をつけてから、平行線・一直線・直角を使う。
 * 図では、折る前の場所を点線で残し、角が折り目をまたいでパタンと重なる動きを見せる。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Board, angleScene, dirW, fitR, fitTo, flipW, foldP, sectorPts, wedge, type AngSpec, type FigSpec, type LineSpec, type NameSpec, type Wedge } from '../../figure/anglefig.ts';
import { RAD, centroid, lerpP, polar, reflect, rot } from '../../figure/geom.ts';
import { poly, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, quiz, steps, why } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { M, MARK, X, angField, col, dg, dt, num, rAng, rest, sumQ, type Sub } from './base.ts';
import { an } from './figs.ts';
import { dim, flat, minus, wrongs } from './hands.ts';
import { frames, whyAlt, whyLine, whySum } from './whys.ts';

const GOT = '∠x の大きさが分かった';
const ASK = '$∠x$ の大きさを求めよう。';
const half = (q: Rat): Rat => qdiv(q, Q(2));
const twice = (q: Rat): Rat => qmul(q, Q(2));

/** 折り返した角が等しいわけ。paper は折る前の紙の形、pq が折り目、w が折る前の角 */
function whyFold(s: Pick<FigSpec, 'h' | 'lines' | 'names' | 'back'>, paper: readonly P2[], pq: readonly [P2, P2], w: Wedge, v: string, pen: Pen): Why {
  const at = (t: number): Scene => {
    const back: El[] = [
      ...(s.back ?? []),
      poly('paper', paper.map((p) => foldP(p, pq[0], pq[1], t)), { fill: 0.2, pen: 'b' }),
      poly('w', sectorPts(w, 30).map((p) => foldP(p, pq[0], pq[1], t)), { fill: 0.45, pen }),
    ];
    const angs: AngSpec[] = t < 0.02 ? [an('t', w, v, pen, { bare: true })] : t > 0.98 ? [an('t', flipW(w, pq[0], pq[1]), v, pen, { bare: true })] : [];
    return angleScene({ h: s.h, lines: s.lines.map((l) => ({ ...l, o: 0.4 })), back, angs, alt: '折り目で紙を折り返すと、角がぴったり重なる図' });
  };
  return why(
    '折り返した角は、なぜ等しい？',
    '折る前と折ったあとでは、**同じ紙の、同じ角**が場所を変えただけ。紙の形は変わらないから、角の大きさも変わらない。',
    [{ play: [at(0), at(0.3), at(0.5), at(0.7), at(1)], note: '折り目をはさんで、もとの角と折った角が、ちょうど向かいあう', ms: 420 }],
    '折る問題は、まず**等しい角に、同じ印**をつけよう。ここをわすれると、分かる角が足りなくなる。',
  );
}
/** いくつかの角を、数字ごと外からかこむ弧の大きさ */
const wide = (...as: readonly AngSpec[]): number => Math.max(62, ...as.map((a) => fitR(a.w, a.v ?? '') + 2));
const quizFold = (ok: string, more: [string, string][]): Quiz => quiz('折り返しの問題で、はじめにすることは？', ok, more);
/** 三角形の紙：D の所にできる、一直線の式の問い。o1 は、D のすき間の角 */
const quizD = (o1: Rat): Quiz =>
  quiz(
    '$D$ の所で成り立つ式は？',
    `$2a+${dg(o1)}=180°$`,
    wrongs(
      [`$a+${dg(o1)}=180°$`, '折る前の $a$ と、折ったあとの $a$。$D$ には、$a$ が2つあるよ'],
      [`$2a=${dg(o1)}$`, '3つの角がならんで、まっすぐな辺 $AB$ になっているよ', num(o1) === 90],
      [`$2a+${dg(o1)}=360°$`, '辺 $AB$ の片がわだけだから、1まわりの半分だよ'],
    ),
  );

/* ======== テープ ======== */

interface Tp {
  /** r：重なりの三角形の、上の角（∠PRQ）が分かっている　q：折った所の角（∠PQR）が分かっている */
  give: 'r' | 'q';
  v: Rat;
  /** 折り目の角（∠PQR） */
  phi: Rat;
  x: Rat;
}
interface TpFig {
  h: number;
  P: P2;
  Q: P2;
  R: P2;
  back: El[];
  lines: LineSpec[];
  names: NameSpec[];
  /** 折る前の、右がわの紙 */
  ghost: P2[];
  flap: P2[];
  wR: Wedge;
  wQ: Wedge;
  /** Q の角の、折る前の場所・Q の左の角 */
  wQ0: Wedge;
  wL: Wedge;
  /** 一直線の弧の大きさ（角がせまいほど、文字が遠くなるので大きく） */
  rz: number;
}
function tpGeo(p: Tp): TpFig {
  /* 折り目がねているときは、すこし細いテープにして、紙の中に入れる */
  const f = num(p.phi),
    H = Math.max(72, Math.min(86, 86 - (32 - f) * 1.2)),
    cot = 1 / Math.tan(f * RAD),
    s2 = Math.sin(2 * f * RAD),
    c2 = Math.cos(2 * f * RAD);
  const reach = H / s2,
    more = Math.min(44, 160 / Math.max(0.3, s2) - reach);
  const tEnd = Math.max(reach + Math.max(18, more), H * cot + 24);
  const top = Math.max(tEnd * s2, H + (tEnd - H * cot) * s2),
    h = Math.max(190, Math.min(232, top + 58));
  const y0 = Math.max(28, (h - Math.max(top, H)) / 2 - 2);
  /* Q を (0, 0) として、いちばん左といちばん右を出してから、まん中によせる */
  const xs = [0, H * cot, H * (c2 / s2), tEnd * c2, H * cot + (tEnd - H * cot) * c2];
  const lo = Math.min(...xs),
    hi = Math.max(...xs);
  const ox = Math.min(Math.max(172 - (lo + hi) / 2, 24 - lo), 316 - hi);
  const Qp: P2 = [ox, y0],
    P: P2 = [ox + H * cot, y0 + H],
    R: P2 = [ox + (H * c2) / s2, y0 + H];
  const L = 14,
    Rr = 330;
  const flap: P2[] = [P, Qp, polar(Qp, tEnd, 2 * f), polar(P, tEnd - H * cot, 2 * f)];
  const ghost: P2[] = flap.map((q) => reflect(q, P, Qp));
  const gh: P2[] = [P, Qp, [Math.min(Rr, ghost[2][0]), y0], [Math.min(Rr, ghost[3][0]), y0 + H]];
  const side = (id: string, a: P2, b: P2, o: Partial<LineSpec> = {}): LineSpec => ({ id, a, b, ...o });
  return {
    h,
    P,
    Q: Qp,
    R,
    ghost: gh,
    flap,
    back: [poly('tape', [[L, y0], Qp, P, [L, y0 + H]], { fill: 0.1, pen: 'g', line: false }), poly('flap', flap, { fill: 0.16, pen: 'b', line: false })],
    lines: [side('top', [L, y0 + H], P), side('bot', [L, y0], Qp), side('pq', P, Qp), side('f1', Qp, flap[2]), side('f2', flap[2], flap[3]), side('f3', flap[3], P), side('g1', Qp, gh[2], { dash: true, o: 0.45, pen: 'g' }), side('g2', gh[2], gh[3], { dash: true, o: 0.45, pen: 'g' }), side('g3', gh[3], P, { dash: true, o: 0.45, pen: 'g' })],
    names: [
      { p: P, v: 'P' },
      { p: Qp, v: 'Q' },
      { p: R, v: 'R' },
    ],
    wR: dirW(R, 2 * f + 180, 360),
    wQ: dirW(Qp, f, 2 * f),
    wQ0: dirW(Qp, 0, f),
    wL: dirW(Qp, 2 * f, 180),
    rz: Math.min(ox - 4, Math.max(56, Math.min(H - 4, Math.max(...[0, f].map((d) => fitR(dirW(Qp, d, d + f), p.give === 'r' ? 'x' : dg(p.v))))))),
  };
}
const tpFig = (p: Tp, blank = false): FigSpec => {
  const g = tpGeo(p),
    v = blank ? '①' : dg(p.v);
  return {
    h: g.h,
    lines: g.lines,
    names: g.names,
    back: g.back,
    angs: p.give === 'r' ? [an('r', g.wR, v, 'a'), an('q', g.wQ, 'x', 'e')] : [an('r', g.wR, 'x', 'e'), an('q', g.wQ, v, 'a')],
    alt: `細長いテープを、線分 PQ で折り返した図。${p.give === 'r' ? `重なった三角形の角 R が ${dt(p.v)}、角 Q が x` : `重なった三角形の角 Q が ${dt(p.v)}、角 R が x`}`,
  };
};
export const tape: Sub<Tp> = {
  kind: {
    k: 'tape',
    name: 'テープを折る',
    group: '二等分線・折り返し',
    sub: '細長い紙の、重なった所の角',
    form: 'まっすぐなテープを、線分 $PQ$ で折った。\n重なった三角形 $PQR$ の\n{a} が {0}° のとき、\n$∠x$ の大きさは？',
    f: [angField('①の角')],
    o: [
      {
        name: '分かっている角',
        items: [
          { v: 'r', t: '∠R' },
          { v: 'q', t: '∠Q' },
        ],
      },
    ],
    ex: [vals('tape', [50], ['r']), vals('tape', [68], ['q']), vals('tape', [84], ['r'])],
    note: '重なってできる三角形の角を、1つ入れる',
  },
  read(v) {
    const give = rOpt(v, 0, ['r', 'q']);
    if (give === 'r') {
      const q = rAng(v, 0, '∠R', 24, 130);
      const f = half(rest(q));
      return { give, v: q, phi: f, x: f };
    }
    const q = rAng(v, 0, '∠Q', 5, 175);
    if (num(q) >= 90) throw new UserError('∠Q が 90° 以上だと、テープが重なりません。25° から 78° までにしてください');
    if (num(q) < 25 || num(q) > 78) throw new UserError('∠Q は、25° から 78° までにしてください（図がつぶれて、見えなくなるため）');
    return { give, v: q, phi: q, x: rest(twice(q)) };
  },
  fig: (p, blank) => angleScene(tpFig(p, blank)),
  text: (p) => `テープを折った角：${p.give === 'r' ? '∠R' : '∠Q'}＝${dt(p.v)}`,
  ask: () => ({ text: `まっすぐなテープを、線分 $PQ$ を折り目にして折った。\n${ASK}` }),
  start: () => '重なった所の角の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = tpGeo(p),
      s0 = tpFig(p),
      [r, q] = s0.angs!,
      V = col('a', dg(p.v));
    const ghost = poly('gh', g.ghost, { fill: 0.1, pen: 'b', line: false, o: 0.8 });
    const fig = (angs: AngSpec[], alt: string): FigSpec => ({ ...s0, back: [...g.back, ghost], angs, alt });
    const q0 = an('q0', g.wQ0, p.give === 'r' ? 'x' : dg(p.v), p.give === 'r' ? 'e' : 'a');
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '重なった所の角の大きさを求める', desc: '点線は、**折る前**のテープ。折ると、だいだいの所が左に重なる', ...bd.show(s0) });
    b.add(say(`$∠PQR$ は、折る前の角（点線の所）と等しい`), {
      label: '等しい角に印をつける',
      goal: '折る前と折ったあとで、等しい角を見つける',
      desc: `折り目 $PQ$ をはさんで、向かいあう角。どちらも ${M(p.give === 'r' ? X : V)}`,
      ...bd.move(
        { ...fig([r, q, q0], '折る前の場所に、同じ大きさの角を書いた図') },
        [{ id: 'q0', from: 'q', fold: [g.P, g.Q] }],
        1500,
      ),
      quiz: quizFold('折る前の角を考えて、等しい角に同じ印をつける', [
        ['$∠R$ と $∠Q$ を、等しいとする', '図では、そう見えることもある。でも、いつも等しいとはいえないよ'],
        ['三角形 $PQR$ の3つの角を、$60°$ とする', '正三角形になるとは、かぎらないよ。折って等しくなる角をさがそう'],
      ]),
      why: whyFold({ h: g.h, lines: g.lines, names: g.names, back: [g.back[0]] }, g.ghost, [g.P, g.Q], g.wQ0, p.give === 'r' ? 'x' : dg(p.v), p.give === 'r' ? 'e' : 'a'),
    });
    if (p.give === 'r') {
      const l = an('l', g.wL, dg(p.v), 'a');
      b.add(say(`$Q$ の左の角は、錯角で ${M(V)}`), {
        label: '錯角で、角をうつす',
        goal: '分かっている角を、Q のまわりに集める',
        desc: `テープの上と下のふちは**平行**。だから、$∠R$ の錯角は等しい`,
        ...bd.move(fig([dim(r, 0.4), q, q0, l], 'Q の左に、錯角をうつした図'), [{ id: 'l', from: 'r', via: 'turn-slide', spin: 180 }]),
        quiz: quiz('テープのふちが平行だから、$∠R$ と等しい角は？', '$Q$ の左の角（錯角）', [
          ['$Q$ の右の角（同位角）', '線分 $QR$ が、上のふちと下のふちに交わる所を見よう。右の角は、線分 $PQ$ のほうの角だよ'],
          ['$∠P$（対頂角）', '対頂角は、同じ点で向かいあう角。頂点がちがうよ'],
        ]),
        why: whyAlt(num(p.v), p.v, 1, '○'),
      });
      b.add(eq(`${V}+${X}+${X}`, '180°'), {
        label: '一直線を見つける',
        goal: 'Q に集まった3つの角の関係を見る',
        desc: `下のふちは、まっすぐな線。$Q$ の3つの角で**一直線**（$180°$）`,
        ...bd.show(fig([flat('z', g.Q, 0, g.rz), dim(r, 0.4), l, q, q0], 'Q の3つの角で一直線')),
        quiz: quiz('$Q$ にならんだ3つの角の関係は？', 'たすと $180°$（一直線）', [
          ['たすと $90°$（直角）', '直角の印は、どこにもないよ。3つの角がならんだ形を見よう'],
          ['たすと $360°$（1まわり）', 'ふちの上がわだけだから、1まわりの半分だよ'],
        ]),
        why: whyLine(),
      });
      const s = rest(p.v);
      b.group({
        label: '式を計算する',
        goal: '∠x が2つ分の大きさから、1つ分を出す',
        desc: `$180°$ から ${M(V)} をひいて、2でわる`,
        quiz: choose('$∠x$ の大きさは？', M(dg(p.x)), [
          [M(dg(s)), 'それは、$∠x$ が**2つ分**の大きさ。1つ分は、その半分だよ'],
          [M(dg(p.v)), '$∠R$ と $∠x$ が等しいとは、かぎらないよ。一直線の式から求めよう'],
          [M(dg(half(p.v))), '半分にするのは、$180°$ からひいたあとだよ'],
          [M(dg(qadd(p.x, Q(10)))), 'ひき算と、わり算を、もう一度ていねいにしてみよう'],
        ]),
      });
      b.step(eq('#e{∠x}×2', `180°-${V}=${dg(s)}`), { label: '180° からひく', desc: `$∠x$ が2つ分で、${M(dg(s))}` });
      b.step(eq(X, `${dg(s)}÷2=${dg(p.x)}`), { label: '2でわる', desc: `1つ分は、その半分の ${M(dg(p.x))}`, ...bd.show(fig([r, an('q', g.wQ, dg(p.x), 'e', { bold: true }), { ...q0, v: dg(p.x), o: 0.6 }, dim(l, 0.5)], `x は ${dt(p.x)}`)) });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `$Q$ の3つの角をたすと、${M(`${dg(p.v)}+${dg(p.x)}+${dg(p.x)}=180°`)}`, doneGoal: GOT });
    }
    const l = an('l', g.wL, 'y', 'b'),
      l1 = an('l', g.wL, dg(p.x), 'b');
    b.add(eq(`#b{∠y}+${V}+${V}`, '180°'), {
      label: '一直線を見つける',
      goal: 'Q に集まった3つの角の関係を見る',
      desc: `$Q$ の左の角を ${M('#b{∠y}')} とする。下のふちはまっすぐだから、3つの角で**一直線**（$180°$）`,
      ...bd.show(fig([flat('z', g.Q, 0, g.rz), r, l, q, q0], 'Q の3つの角で一直線')),
      quiz: quiz('$Q$ にならんだ3つの角の関係は？', 'たすと $180°$（一直線）', [
        ['たすと $90°$（直角）', '直角の印は、どこにもないよ。3つの角がならんだ形を見よう'],
        ['たすと $360°$（1まわり）', 'ふちの上がわだけだから、1まわりの半分だよ'],
      ]),
      why: whyLine(),
    });
    minus(b, {
      lhs: '#b{∠y}',
      parts: [
        { s: V, q: p.v },
        { s: V, q: p.v },
      ],
      goal: '一直線の角から、2つ分をひく',
      desc: `${M(V)} は**2つ**ある。$180°$ から、2つともひく`,
      q: '$∠y$ の大きさは？',
      ng: [[M(dg(rest(p.v))), '折る前の角も、わすれずにひこう。同じ角が2つあるよ']],
      end: bd.show(fig([r, l1, dim(q, 0.6), dim(q0, 0.6)], `Q の左の角は ${dt(p.x)}`)),
    });
    b.add(eq(X, `#b{${dg(p.x)}}`), {
      label: '錯角で、∠x へうつす',
      goal: '平行なふちを使って、∠R を決める',
      desc: `テープの上と下のふちは**平行**。$Q$ の左の角の錯角が ${M(X)} だから、同じ大きさ`,
      ...bd.move(fig([an('x2', g.wR, dg(p.x), 'b', { bold: true }), dim(l1, 0.4), q, dim(q0, 0.6)], `x は ${dt(p.x)}`), [{ id: 'x2', from: 'l', via: 'slide-turn', spin: 180 }]),
      quiz: quiz('$∠x$ と等しい角は？', '$Q$ の左の角（錯角）', [
        [`$${dg(p.v)}$ の角（折った角）`, '折って等しくなるのは、折り目 $PQ$ をはさんだ角だけ。$R$ の角は、ちがう場所だよ'],
        ['$∠P$（対頂角）', '対頂角は、同じ点で向かいあう角。頂点がちがうよ'],
      ]),
      why: whyAlt(num(p.x), p.x, 1),
    });
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `三角形 $PQR$ は、残りの $∠P$ も ${M(dg(p.v))}（折る前の角の錯角）。${M(`${dg(p.x)}+${dg(p.v)}+${dg(p.v)}=180°`)} で合う`, doneGoal: GOT });
  },
  make(t) {
    return until(() => {
      const give = t.pick(['r', 'r', 'q'] as const);
      const v = give === 'r' ? t.ri(20, 62) * 2 : t.ri(32, 74);
      return v !== 60 && v !== 90 && vals('tape', [v], [give]);
    });
  },
};

/* ======== 長方形の紙 ======== */

type FK = 'f1' | 'f2' | 'f3';
interface Fr {
  k: FK;
  a: Rat;
  x: Rat;
}
interface FrFig {
  h: number;
  A: P2;
  B: P2;
  C: P2;
  D: P2;
  /** 折り目のはし・折った頂点・（f1 では）交点 */
  E: P2;
  T: P2;
  crease: readonly [P2, P2];
  paper: P2[];
  back: El[];
  lines: LineSpec[];
  names: NameSpec[];
  a: Wedge;
  x: Wedge;
}
function frGeo(p: Fr): FrFig {
  const t = num(p.a),
    T1 = Math.tan(t * RAD),
    S2 = Math.sin(2 * t * RAD);
  const L = (id: string, a: P2, b: P2, o: Partial<LineSpec> = {}): LineSpec => ({ id, a, b, ...o }),
    ghost = { dash: true, o: 0.5, pen: 'g' as Pen };
  if (p.k === 'f1') {
    /* 対角線 BD で折る。C が T へ。BT と AD の交点が E */
    const top = Math.max(T1, S2),
      W = Math.min(214, 158 / top),
      H = W * T1;
    const h = Math.max(176, W * top + 66),
      x0 = (343 - W) / 2,
      y0 = 32;
    const [A, B, C, D]: P2[] = [[x0, y0 + H], [x0, y0], [x0 + W, y0], [x0 + W, y0 + H]];
    const T = reflect(C, B, D),
      E: P2 = [B[0] + H / Math.tan(2 * t * RAD), y0 + H];
    return {
      h,
      A,
      B,
      C,
      D,
      E,
      T,
      crease: [B, D],
      paper: [B, C, D],
      back: [poly('base', [A, B, D], { fill: 0.1, pen: 'g', line: false }), poly('flap', [B, T, D], { fill: 0.16, pen: 'b', line: false })],
      lines: [L('ab', A, B), L('ad', A, D), L('bd', B, D), L('bt', B, T), L('td', T, D), L('bc', B, C, ghost), L('cd', C, D, ghost)],
      names: [{ p: A, v: 'A', from: C }, { p: B, v: 'B', from: D }, { p: C, v: 'C', from: A }, { p: D, v: 'D', from: B }, { p: E, v: 'E', from: [E[0] + 10, E[1] - 30] }],
      a: wedge(C, B, D),
      x: wedge(A, E, B),
    };
  }
  if (p.k === 'f2') {
    /* AE で折る。B が T へ */
    const H = 146,
      W = Math.max(H * 1.42, H * S2 + 60);
    const x0 = (343 - W) / 2,
      y0 = 30,
      h = 206;
    const [A, B, C, D]: P2[] = [[x0, y0 + H], [x0, y0], [x0 + W, y0], [x0 + W, y0 + H]];
    const E: P2 = [x0 + H * T1, y0],
      T = reflect(B, A, E);
    return {
      h,
      A,
      B,
      C,
      D,
      E,
      T,
      crease: [A, E],
      paper: [A, B, E],
      back: [poly('base', [A, E, C, D], { fill: 0.1, pen: 'g', line: false }), poly('flap', [A, T, E], { fill: 0.16, pen: 'b', line: false })],
      lines: [L('ad', A, D), L('ec', E, C), L('cd', C, D), L('ae', A, E), L('at', A, T), L('te', T, E), L('ab', A, B, ghost), L('be', B, E, ghost)],
      names: [{ p: A, v: 'A', from: C }, { p: B, v: 'B', from: D }, { p: C, v: 'C', from: A }, { p: D, v: 'D', from: B }, { p: E, v: 'E', from: [E[0], E[1] + 20] }, { p: T, v: 'F', from: A }],
      a: wedge(B, A, E),
      x: wedge(T, A, D),
    };
  }
  /* CE で折ると、B が辺 AD の上の点 T に来る（紙のたての長さが、角で決まる） */
  const W = Math.min(232, 142 / S2),
    H = W * S2;
  /* 上には、角がすべってくる場所をあけておく */
  const x0 = (343 - W) / 2,
    y0 = 30,
    h = H + 84;
  const [A, B, C, D]: P2[] = [[x0, y0 + H], [x0, y0], [x0 + W, y0], [x0 + W, y0 + H]];
  const E: P2 = [x0, y0 + W * T1],
    T = reflect(B, C, E);
  return {
    h,
    A,
    B,
    C,
    D,
    E,
    T,
    crease: [C, E],
    paper: [C, B, E],
    back: [poly('base', [A, E, C, D], { fill: 0.1, pen: 'g', line: false }), poly('flap', [C, T, E], { fill: 0.16, pen: 'b', line: false })],
    lines: [L('ad', A, D), L('cd', C, D), L('ae', A, E), L('ce', C, E), L('ct', C, T), L('te', T, E), L('be', B, E, ghost), L('bc', B, C, ghost)],
    names: [{ p: A, v: 'A', from: [A[0] + 5, A[1] - 20] }, { p: B, v: 'B', from: D }, { p: C, v: 'C', from: A }, { p: D, v: 'D', from: B }, { p: E, v: 'E', from: [E[0] + 20, E[1]] }, { p: T, v: 'F', from: [T[0], T[1] - 20] }],
    a: wedge(B, C, E),
    x: wedge(A, T, E),
  };
}
const FD: Record<FK, string> = { f1: '長方形 ABCD を対角線 BD で折った図。もとの角 ∠DBC が', f2: '長方形 ABCD を線分 AE で折り、頂点 B が点 F に来た図。もとの角 ∠BAE が', f3: '長方形 ABCD を線分 CE で折り、頂点 B が辺 AD の上の点 F に来た図。もとの角 ∠BCE が' };
const FX: Record<FK, string> = { f1: '∠AEB が x', f2: '∠DAF が x', f3: '∠AFE が x' };
const frFig = (p: Fr, blank = false): FigSpec => {
  const g = frGeo(p);
  return { h: g.h, lines: g.lines, names: g.names, back: g.back, angs: [an('a', g.a, blank ? '①' : dg(p.a), 'a'), an('x', g.x, 'x', 'e')], alt: `${FD[p.k]} ${dt(p.a)}、${FX[p.k]}` };
};
export const fold: Sub<Fr> = {
  kind: {
    k: 'fold',
    name: '長方形の紙を折る',
    group: '二等分線・折り返し',
    sub: '折り返した角は、もとの角と等しい',
    form: '長方形の紙 $ABCD$ を折った。\n折り目は {a}\n①の角が {0}° のとき、\n$∠x$ の大きさは？',
    f: [angField('①の角')],
    o: [
      {
        name: '折り目',
        items: [
          { v: 'f1', t: '対角線BD' },
          { v: 'f2', t: '線分AE' },
          { v: 'f3', t: '線分CE' },
        ],
      },
    ],
    ex: [vals('fold', [28], ['f1']), vals('fold', [25], ['f2']), vals('fold', [32], ['f3'])],
    note: '①は、折る前の角（点線の所）。$45°$ より小さく',
  },
  read(v) {
    const k = rOpt(v, 0, ['f1', 'f2', 'f3']),
      a = rAng(v, 0, '①の角', 5, 175);
    if (num(a) >= 45) throw new UserError(`この折り方では、①の角は 45° より小さくなります。${k === 'f1' ? '14° から 42°' : '16° から 40°'} までにしてください`);
    const [lo, hi] = k === 'f1' ? [14, 42] : [16, 40];
    if (num(a) < lo || num(a) > hi) throw new UserError(`①の角は、${lo}° から ${hi}° までにしてください（図がつぶれて、見えなくなるため）`);
    return { k, a, x: k === 'f1' ? twice(a) : qsub(Q(90), twice(a)) };
  },
  fig: (p, blank) => angleScene(frFig(p, blank)),
  text: (p) => `長方形の紙を折った角：${dt(p.a)} と x`,
  ask: (p) => ({ text: `長方形の紙 $ABCD$ を、${{ f1: '対角線 $BD$ を折り目にして折った', f2: '線分 $AE$ を折り目にして折ると、頂点 $B$ が点 $F$ に来た', f3: '線分 $CE$ を折り目にして折ると、頂点 $B$ が辺 $AD$ の上の点 $F$ に来た' }[p.k]}。\n${ASK}` }),
  start: () => '折ってできた角の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = frGeo(p),
      s0 = frFig(p),
      [A, x] = s0.angs!,
      V = col('a', dg(p.a)),
      d2 = twice(p.a);
    const [P, Qq] = g.crease;
    const a2 = an('a2', flipW(g.a, P, Qq), dg(p.a), 'a');
    const fig = (angs: AngSpec[], alt: string): FigSpec => ({ ...s0, angs, alt });
    const name = { f1: ['∠DBC', '∠DBE'], f2: ['∠BAE', '∠FAE'], f3: ['∠BCE', '∠FCE'] }[p.k];
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '折ってできた角の大きさを求める', desc: '点線は、**折る前**の紙。だいだいの所が、折って重なった部分', ...bd.show(s0) });
    b.add(eq(`#a{${name[1]}}`, V), {
      label: '等しい角に印をつける',
      goal: '折る前と折ったあとで、等しい角を見つける',
      desc: `折り目をまたいで、${M(V)} の角がパタンと重なる。**折り返した角は、もとの角と等しい**`,
      ...bd.move(fig([A, a2, x], `折った先の角も ${dt(p.a)}`), [{ id: 'a2', from: 'a', fold: [P, Qq] }], 1500),
      quiz: quizFold('折る前の角を考えて、等しい角に同じ印をつける', [
        ['長方形の角 $90°$ を、3等分する', '折り目が、角を等しく分けるとはかぎらないよ。折って重なるのは、どの角かな'],
        ['$∠x$ を、$' + dg(p.a) + '$ と等しいとする', '$∠x$ は、折り目をはさんだ角ではないよ。折って重なるのは、どの角かな'],
      ]),
      why: whyFold({ h: g.h, lines: g.lines, names: g.names, back: [g.back[0]] }, g.paper, g.crease, g.a, dg(p.a), 'a'),
    });
    if (p.k === 'f1') {
      const both = an('e', wedge(g.C, g.B, g.E), dg(d2), 'b', { span: true, r: Math.min(110, wide(A, a2)) });
      b.add(eq('#b{∠EBC}', `${V}+${V}=${dg(d2)}`), {
        label: '2つの角をたす',
        goal: '錯角が使える角を作る',
        desc: `$∠EBC$ は、もとの角と、折った角を合わせた角`,
        ...bd.show(fig([both, A, a2, x], `∠EBC は ${dt(d2)}`)),
        quiz: choose('$∠EBC$ の大きさは？', M(dg(d2)), [
          [M(dg(p.a)), '$∠EBC$ の中には、同じ大きさの角が2つ入っているよ'],
          [M(dg(qsub(Q(90), p.a))), '$90°$ は、$∠ABC$ ぜんぶ。$∠EBC$ は、その一部だよ'],
          [M('90°'), '$∠ABC$ は $90°$ だけれど、$∠EBC$ はそれより小さいよ'],
        ]),
      });
      b.add(eq(X, `#b{${dg(d2)}}`), {
        label: '錯角で、∠x へうつす',
        goal: '長方形の、平行な辺を使う',
        desc: `長方形の辺 $AD$ と $BC$ は**平行**。$∠EBC$ の錯角が ${M(X)} だから、等しい`,
        ...bd.move(fig([dim(both, 0.5), dim(A, 0.5), dim(a2, 0.5), an('x2', g.x, dg(p.x), 'b', { bold: true })], `x は ${dt(p.x)}`), [{ id: 'x2', from: 'e', via: 'slide-turn', spin: 180 }]),
        quiz: quiz('$∠x$ と等しい角は？ その理由は？', '$∠EBC$（$AD//BC$ の錯角）', [
          ['$∠EBD$（折り返した角）', '$∠x$ の頂点は $E$。折り目 $BD$ をはさんだ角ではないよ'],
          ['$∠BED$（対頂角）', '$∠BED$ は、$∠x$ の**となり**の角。たすと $180°$ だよ'],
        ]),
        why: whyAlt(num(d2), d2, 1),
      });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `三角形 $EBD$ で見ると、$∠EDB$ も錯角で ${M(dg(p.a))}。外角は ${M(`${dg(p.a)}+${dg(p.a)}=${dg(d2)}`)} で、同じになる`, doneGoal: GOT });
    }
    if (p.k === 'f2') {
      const sq: AngSpec = an('sq', wedge(g.B, g.A, g.D), '90°', 'b', { span: true, r: Math.min(118, wide(A, a2)) });
      b.add(eq(`${V}+${V}+${X}`, '90°'), {
        label: '長方形の角を使う',
        goal: 'A に集まった3つの角の関係を見る',
        desc: '長方形の角 $∠BAD$ は $90°$。その中に、3つの角がならんでいる',
        ...bd.show(fig([sq, A, a2, x], '∠BAD の 90° の中に、3つの角がならぶ')),
        quiz: quiz(
          '$A$ にならんだ3つの角の関係は？',
          'たすと $90°$（長方形の角）',
          wrongs(
            ['たすと $180°$（一直線）', '$AB$ と $AD$ は、一直線ではなくて、直角に交わっているよ'],
            ['3つとも等しい', '等しいのは、折り目をはさんだ2つだけだよ', num(p.a) === num(p.x)],
          ),
        ),
        why: why('折っても、∠A は 90° のまま？', '折る前の紙は、長方形。だから、点線の $AB$ と $AD$ の間の角は $90°$。', [{ lines: [eq('∠BAD', '90°')], note: '折ると $AB$ は $AF$ にうつるけれど、もとの $AB$ の場所（点線）を使って考えられる' }]),
      });
      minus(b, {
        lhs: X,
        from: { s: '90°', q: Q(90) },
        parts: [
          { s: V, q: p.a },
          { s: V, q: p.a },
        ],
        label: '90° からひく',
        goal: '直角から、2つ分をひく',
        desc: `${M(V)} は**2つ**ある。$90°$ から、2つともひく`,
        ng: [
          [M(dg(qsub(Q(90), p.a))), '折った角も、わすれずにひこう。同じ角が2つあるよ'],
          [M(dg(rest(d2))), 'もとになるのは、長方形の角の $90°$ だよ'],
        ],
        end: bd.show(fig([A, a2, an('x', g.x, dg(p.x), 'e', { bold: true })], `x は ${dt(p.x)}`)),
      });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `3つの角をたすと、${M(`${dg(p.a)}+${dg(p.a)}+${dg(p.x)}=90°`)}。長方形の角とぴったり合う`, doneGoal: GOT });
    }
    /* f3 */
    const both = an('e', wedge(g.B, g.C, g.T), dg(d2), 'b', { span: true, r: Math.min(116, wide(A, a2)) });
    b.add(eq('#b{∠BCF}', `${V}+${V}=${dg(d2)}`), {
      label: '2つの角をたす',
      goal: '錯角が使える角を作る',
      desc: `$∠BCF$ は、もとの角と、折った角を合わせた角`,
      ...bd.show(fig([both, A, a2, x], `∠BCF は ${dt(d2)}`)),
      quiz: choose('$∠BCF$ の大きさは？', M(dg(d2)), [
        [M(dg(p.a)), '$∠BCF$ の中には、同じ大きさの角が2つ入っているよ'],
        [M(dg(qsub(Q(90), p.a))), '$90°$ は、$∠BCD$ ぜんぶ。$∠BCF$ は、その一部だよ'],
        [M('90°'), '$∠BCD$ は $90°$ だけれど、$∠BCF$ はそれより小さいよ'],
      ]),
    });
    const at = an('t', wedge(g.C, g.T, g.D), dg(d2), 'b');
    b.add(eq('#b{∠CFD}', `#b{${dg(d2)}}`), {
      label: '錯角で、F へうつす',
      goal: '∠x と同じ頂点 F に、角を集める',
      desc: `長方形の辺 $AD$ と $BC$ は**平行**。$∠BCF$ の錯角が $∠CFD$ だから、等しい`,
      ...bd.move(fig([dim(both, 0.4), dim(A, 0.4), dim(a2, 0.4), at, x], `∠CFD は ${dt(d2)}`), [{ id: 't', from: 'e', via: 'slide-turn', spin: 180 }]),
      quiz: quiz('$AD//BC$ だから、$∠BCF$ と等しい角は？', '$∠CFD$（錯角）', [
        ['$∠x$（錯角）', '錯角は、線分 $CF$ をはさんで反対がわ。$∠x$ と $CF$ の間には、折った角 $∠EFC$ があるよ'],
        ['$∠FCD$（同位角）', '$∠FCD$ は、同じ頂点 $C$ の、となりの角だよ'],
      ]),
      why: whyAlt(180 - num(d2), d2, 4, '○'),
    });
    const sq: AngSpec = { id: 'sq', w: wedge(g.E, g.T, g.C), right: true, pen: 'b', r: 12, hot: true },
      sq0: AngSpec = { id: 'sq0', w: wedge(g.E, g.B, g.C), right: true, pen: 'b', r: 12 };
    b.add(eq('∠EFC', '∠B=90°'), {
      label: '折った直角をさがす',
      goal: '折っても変わらない角を、もう1つ見つける',
      desc: `長方形の角 $∠B$ が、折って $F$ に来た。だから、$∠EFC$ も $90°$`,
      ...bd.show(fig([dim(A, 0.4), dim(a2, 0.4), at, x, sq0, sq], '∠EFC は 90°')),
      quiz: choose('$∠EFC$ の大きさは？', M('90°'), [
        [M(dg(d2)), 'それは、となりの $∠CFD$ の大きさ。$F$ には、もとの紙のどの頂点が来たかな'],
        [M(dg(rest(d2))), '$∠x$ も合わせた大きさになってしまうよ。もとの紙の角を思い出そう'],
        [M('60°'), '図だけで決めずに、折る前の紙の角を考えよう'],
      ]),
    });
    b.add(eq(`${X}+90°+#b{${dg(d2)}}`, '180°'), {
      label: '一直線を見つける',
      goal: 'F に集まった3つの角の関係を見る',
      desc: `辺 $AD$ の上に、3つの角がならんでいる。たすと**一直線**（$180°$）`,
      ...bd.show(fig([flat('z', g.T, 180, 64), dim(A, 0.3), dim(a2, 0.3), at, x, { ...sq, hot: false }], 'F の3つの角で一直線')),
      quiz: quiz('$F$ にならんだ3つの角の関係は？', 'たすと $180°$（一直線）', [
        ['たすと $90°$（直角）', '$∠EFC$ だけで、もう $90°$ あるよ'],
        ['たすと $360°$（1まわり）', '辺 $AD$ の下がわだけだから、1まわりの半分だよ'],
      ]),
      why: whyLine(),
    });
    minus(b, {
      lhs: X,
      parts: [
        { s: '90°', q: Q(90) },
        { s: `#b{${dg(d2)}}`, q: d2 },
      ],
      goal: '一直線の角から、分かっている2つの角をひく',
      desc: '$180°$ から、2つの角の和をひく',
      end: bd.show(fig([A, a2, at, { ...sq, hot: false }, an('x', g.x, dg(p.x), 'e', { bold: true })], `x は ${dt(p.x)}`)),
    });
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `$F$ の3つの角をたすと、${M(`${dg(p.x)}+90°+${dg(d2)}=180°`)}`, doneGoal: GOT });
  },
  make(t) {
    return until(() => {
      const k = t.pick(['f1', 'f2', 'f3'] as const),
        a = t.ri(k === 'f1' ? 18 : 21, k === 'f1' ? 38 : 37);
      return a !== 30 && vals('fold', [a], [k]);
    });
  },
};

/* ======== 三角形の紙 ======== */

interface F3 {
  /** in：頂点 A が三角形の中に来る　out：外に出る */
  k: 'in' | 'out';
  /** oo：①と②が分かっている　ao：∠A と①が分かっている */
  give: 'oo' | 'ao';
  /** ∠A・①・② */
  A: Rat;
  o1: Rat;
  o2: Rat;
  /** ∠ADE・∠AED */
  a: Rat;
  b: Rat;
  x: Rat;
}
interface F3Fig {
  h: number;
  A: P2;
  B: P2;
  C: P2;
  D: P2;
  E: P2;
  T: P2;
  back: El[];
  lines: LineSpec[];
  names: NameSpec[];
  wA: Wedge;
  w1: Wedge;
  w2: Wedge;
  a0: Wedge;
  b0: Wedge;
}
function f3Geo(p: F3): F3Fig {
  const [A0, a, b] = [p.A, p.a, p.b].map(num),
    S = (x: number): number => Math.sin(x * RAD);
  const O: P2 = [0, 0],
    d = S(b) / S(A0),
    e = S(a) / S(A0);
  const D0 = polar(O, d, 180),
    E0 = polar(O, e, 180 + A0);
  const T0 = reflect(O, D0, E0);
  /* 辺 BC の場所は、問題に出てこない。折った三角形がいちばん大きく見えるように、BC のかたむきをえらぶ
   * （頂点 F が、BC より上に来ること。角 B・C が、とがりすぎないこと） */
  const h = 232,
    box = { x0: 30, y0: 16, x1: 313, y1: h - 16 };
  let raw: P2[] = [],
    top = -1;
  for (let tb = 34; tb <= 100; tb += 3) {
    const tc = 180 - A0 - tb;
    if (tc < 34 || tc > 100) continue;
    /* BC を水平にする向きに回す。A からの高さで、D・E・F の低さをくらべる */
    const [d1, e1, t1] = [D0, E0, T0].map((q) => rot(q, tb));
    const low = Math.min(d1[1], e1[1], t1[1]),
      H = -low + Math.max(0.12 * -low, t1[1] > Math.min(d1[1], e1[1]) - 0.02 ? 0.2 * -low : 0);
    const B1 = polar(O, H / S(tb), 180 + tb),
      C1 = polar(O, H / S(tc), -tc);
    const ps = [O, B1, C1, d1, e1, t1];
    const fit = fitTo(ps, box);
    const size = Math.hypot(fit[3][0] - fit[4][0], fit[3][1] - fit[4][1]) - Math.abs(tb - tc) * 0.12;
    if (size > top) [raw, top] = [ps, size];
  }
  const [A, B, C, D, E, T] = fitTo(raw, box) as P2[];
  const g = centroid([A, B, C]);
  const L = (id: string, u: P2, v: P2, o: Partial<LineSpec> = {}): LineSpec => ({ id, a: u, b: v, ...o }),
    ghost = { dash: true, o: 0.5, pen: 'g' as Pen };
  return {
    h,
    A,
    B,
    C,
    D,
    E,
    T,
    back: [poly('base', [D, B, C, E], { fill: 0.1, pen: 'g', line: false }), poly('flap', [D, T, E], { fill: 0.16, pen: 'b', line: false })],
    lines: [L('db', D, B), L('bc', B, C), L('ce', C, E), L('de', D, E), L('dt', D, T), L('te', T, E), L('ad', A, D, ghost), L('ae', A, E, ghost)],
    /* 紙の上と下がせまいので、A・B・C の名前は、よこに置く */
    names: [{ p: A, v: 'A', from: [A[0] + (A[0] > g[0] ? -20 : 20), A[1]] }, { p: B, v: 'B', from: [B[0] + 20, B[1] + 2] }, { p: C, v: 'C', from: [C[0] - 20, C[1] + 2] }, { p: D, v: 'D', from: lerpP(D, E, 0.5) }, { p: E, v: 'E', from: lerpP(D, E, 0.5) }, { p: T, v: 'F', from: lerpP(D, E, 0.5) }],
    wA: wedge(D, A, E),
    w1: wedge(B, D, T),
    w2: wedge(C, E, T),
    a0: wedge(A, D, E),
    b0: wedge(A, E, D),
  };
}
const f3Fig = (p: F3, blank = false): FigSpec => {
  const g = f3Geo(p);
  const [v1, v2] = blank ? MARK : [dg(p.give === 'oo' ? p.o1 : p.A), dg(p.give === 'oo' ? p.o2 : p.o1)];
  return {
    h: g.h,
    lines: g.lines,
    names: g.names,
    back: g.back,
    angs: p.give === 'oo' ? [an('A', g.wA, 'x', 'e'), an('o1', g.w1, v1, 'a'), an('o2', g.w2, v2, 'c')] : [an('A', g.wA, v1, 'a'), an('o1', g.w1, v2, 'c'), an('o2', g.w2, 'x', 'e')],
    /* F が中に来るとき：①②の大きさを、折った紙（三角形 DEF）の中に書かない。折った紙の角の大きさに見えてしまうため */
    avoid: p.k === 'in' ? [0.12, 0.35, 0.6].map((t) => [lerpP(g.D, g.T, t), lerpP(g.E, g.T, t)] as const) : [],
    alt: `三角形 ABC の紙を、線分 DE で折って、頂点 A が三角形の${p.k === 'in' ? '中' : '外'}の点 F に来た図。${p.give === 'oo' ? `∠BDF が ${dt(p.o1)}、∠CEF が ${dt(p.o2)}、∠A が x` : `∠A が ${dt(p.A)}、∠BDF が ${dt(p.o1)}、∠CEF が x`}`,
  };
};
export const fold3: Sub<F3> = {
  kind: {
    k: 'fold3',
    name: '三角形の紙を折る',
    group: '二等分線・折り返し',
    sub: '折った頂点が、中・外に来るとき',
    form: '三角形の紙を $DE$ で折ると、\n頂点 $A$ は、三角形の {a} に来た。\n{b} が、順に {0}° と {1}° のとき、\n$∠x$ の大きさは？',
    f: [angField('1つめの角'), angField('2つめの角')],
    o: [
      {
        name: '頂点 A が来た所',
        items: [
          { v: 'in', t: '中' },
          { v: 'out', t: '外' },
        ],
      },
      {
        name: '分かっている角',
        items: [
          { v: 'oo', t: '図の①と②' },
          { v: 'ao', t: '∠A と∠BDF' },
        ],
      },
    ],
    ex: [vals('fold3', [40, 70], ['in', 'oo']), vals('fold3', [50, 36], ['in', 'ao']), vals('fold3', [110, 30], ['out', 'oo'])],
    note: '①が $D$ のところ、②が $E$ のところの角',
  },
  read(v) {
    const k = rOpt(v, 0, ['in', 'out']),
      give = rOpt(v, 1, ['oo', 'ao']);
    let A: Rat, o1: Rat, o2: Rat;
    if (give === 'oo') {
      o1 = rAng(v, 0, '①の角', 8, 160);
      o2 = rAng(v, 1, '②の角', 8, 150);
      if (k === 'out' && num(qsub(o1, o2)) < 40) throw new UserError('外に出るとき、①と②の差が ∠A の2倍になります。①を、②より 40° 以上大きくしてください');
      A = half(k === 'in' ? sumQ(o1, o2) : qsub(o1, o2));
    } else {
      A = rAng(v, 0, '∠A', 20, 80);
      o1 = rAng(v, 1, '∠BDF', 8, 160);
      o2 = k === 'in' ? qsub(twice(A), o1) : qsub(o1, twice(A));
      if (num(o2) < 8) throw new UserError(k === 'in' ? 'この角だと、A が三角形の中に来ません。∠BDF を、∠A の2倍より小さくしてください' : 'この角だと、A が三角形の外に出ません。∠BDF を、∠A の2倍より大きくしてください');
    }
    if (num(A) < 20 || num(A) > 80) throw new UserError('∠A が 20° から 80° までになるように、角を決めてください（図がつぶれて、見えなくなるため）');
    const a = half(rest(o1)),
      b = k === 'in' ? half(rest(o2)) : half(sumQ(Q(180), o2));
    if (num(a) < 12 || num(b) < 12 || num(b) > 140) throw new UserError('折り目がななめになりすぎて、図がつぶれてしまいます。2つの角を、もう少し近い大きさにしてください');
    return { k, give, A, o1, o2, a, b, x: give === 'oo' ? A : o2 };
  },
  fig: (p, blank) => angleScene(f3Fig(p, blank)),
  text: (p) => `三角形の紙を折った角：${p.give === 'oo' ? `${dt(p.o1)}、${dt(p.o2)}` : `∠A＝${dt(p.A)}、${dt(p.o1)}`}`,
  ask: () => ({ text: `三角形 $ABC$ の紙を、線分 $DE$ を折り目にして折ると、頂点 $A$ が点 $F$ に来た。\n${ASK}` }),
  start: () => '折ってできた角の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      g = f3Geo(p),
      s0 = f3Fig(p),
      inn = p.k === 'in';
    const a = '#b{a}',
      c = '#d{b}',
      a2 = '#b{2a}',
      c2 = '#d{2b}';
    const O1 = p.give === 'oo' ? col('a', dg(p.o1)) : col('c', dg(p.o1)),
      O2 = p.give === 'oo' ? col('c', dg(p.o2)) : X,
      A0 = p.give === 'oo' ? X : col('a', dg(p.A));
    const aa = an('a0', g.a0, 'a', 'b', { n: 1, r: 17, size: 16 }),
      ab = an('a1', flipW(g.a0, g.D, g.E), 'a', 'b', { n: 1, r: 17, size: 16 }),
      ba = an('b0', g.b0, 'b', 'd', { n: 2, r: 18, size: 16 }),
      bb = an('b1', flipW(g.b0, g.D, g.E), 'b', 'd', { n: 2, r: 18, size: 16 });
    const [wA, w1, w2] = s0.angs!;
    /* 折った先にも a・b を書いたあとは、折った紙の中に文字が要る */
    const fig = (angs: AngSpec[], alt: string): FigSpec => ({ ...s0, avoid: angs.some((x) => x.id === 'a1' || x.id === 'b1') ? [] : s0.avoid, angs, alt });
    const S = sumQ(p.a, p.b),
      S2 = twice(S);
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '折ってできた角の大きさを求める', desc: '点線は、**折る前**の紙。頂点 $A$ が、点 $F$ に来ている', ...bd.show(s0) });
    b.group({
      label: '等しい角に文字をつける',
      goal: '折る前と折ったあとで、等しい角を見つける',
      desc: `$∠ADE$ を ${M(a)}、$∠AED$ を ${M(c)} とする。**折り返した角は、もとの角と等しい**`,
      quiz: quizFold('折る前の角を考えて、等しい角に同じ文字をつける', [
        ['4つの角に、ちがう文字をつける', '文字が4つもあると、式が足りなくなるよ。折って重なる角は、等しいね'],
        ['$∠ADE$ と $∠AED$ に、同じ文字をつける', '$D$ の角と $E$ の角は、折って重なる角ではないよ'],
      ]),
    });
    b.step(say(`$∠ADE$ を ${M(a)}、$∠AED$ を ${M(c)} とする`), { label: 'もとの角に文字をつける', desc: '点線の三角形 $ADE$ の、$D$ と $E$ の角。まだ大きさは分からない', ...bd.show(fig([wA, w1, w2, aa, ba], '∠ADE を a、∠AED を b とした図')) });
    b.step(say(`折ったあとの $∠FDE$ も ${M(a)}、$∠FED$ も ${M(c)}`), {
      label: '折った角にも同じ文字',
      desc: '折り目 $DE$ をまたいで、パタンと重なる',
      ...bd.move(fig([wA, w1, w2, aa, ba, ab, bb], '折った先にも、同じ a と b を書いた図'), [{ id: 'a1', from: 'a0', fold: [g.D, g.E] }, { id: 'b1', from: 'b0', fold: [g.D, g.E] }], 1500),
      why: whyFold({ h: g.h, lines: g.lines, names: g.names, back: [g.back[0]] }, [g.D, g.A, g.E], [g.D, g.E], g.a0, 'a', 'b'),
    });
    /* 三角形 ADE の和 → 一直線の順番は、どちらが分かっているかで変わる */
    const angsAll = [wA, w1, w2, aa, ba, ab, bb];
    /* 使う角だけに文字を書く。ほかは、うすい弧だけ */
    const only = (ids: readonly string[]): AngSpec[] => angsAll.map((x) => (ids.includes(x.id) ? x : { ...x, v: '', o: 0.22 }));
    const DE = ['a0', 'a1', 'o1', 'b0', 'b1', 'o2'];
    const lineD = (): void => {
      b.step(eq(`${a2}+${O1}`, '180°'), { label: 'D で、一直線', desc: `辺 $AB$ はまっすぐ。$D$ には、${M(a)} が2つと ${M(O1)} がならんでいる`, ...bd.show(fig(only(['a0', 'a1', 'o1']), 'D に集まった3つの角に注目した図')), why: whyLine() });
    };
    const E2 = inn ? `${c2}+${O2}` : `${c2}-${O2}`;
    const lineE = (): void => {
      b.step(eq(E2, '180°'), {
        label: 'E で、一直線',
        desc: inn ? `辺 $AC$ もまっすぐ。$E$ には、${M(c)} が2つと ${M(O2)} がならんでいる` : `辺 $AC$ もまっすぐ。$E$ では、${M(c)} が2つで、一直線を ${M(O2)} だけ**こえている**`,
        ...bd.show(fig(only(['b0', 'b1', 'o2']), 'E に集まった角に注目した図')),
        ...(inn ? {} : { why: whyOver(p) }),
      });
    };
    const sumO = inn ? sumQ(p.o1, p.o2) : qsub(p.o1, p.o2);
    if (p.give === 'oo') {
      b.group({
        label: '一直線の式を2つ書く',
        goal: 'a と b を、分かっている角とつなげる',
        desc: '$D$ と $E$ の所で、それぞれ一直線の式を作る',
        quiz: quizD(p.o1),
      });
      lineD();
      lineE();
      b.group({
        label: 'a＋b を求める',
        goal: '2つの式をたして、a と b の和を出す',
        desc: '2つの式を、左どうし・右どうしでたす',
        quiz: choose('$a+b$ の大きさは？', M(dg(S)), [
          [M(dg(S2)), 'それは $2a+2b$ の大きさ。$a$ と $b$ が2つずつあるよ'],
          [M(dg(rest(S))), 'それは、三角形 $ADE$ の残りの角。$a+b$ を先に出そう'],
          [M(dg(half(sumO))), '$360°$ からひくのを、わすれずに'],
          [M(dg(qadd(S, Q(10)))), 'ひき算と、わり算を、もう一度ていねいにしてみよう'],
        ]),
      });
      b.step(eq(`${a2}+${c2}`, inn ? `360°-(${O1}+${O2})` : `360°-${O1}+${O2}`), { label: '2つの式をたす', desc: inn ? `$180°$ が2つで $360°$。そこから、${M(O1)} と ${M(O2)} をひく` : `$D$ の式からは ${M(O1)} をひき、$E$ の式からは ${M(O2)} をたす`, ...bd.show(fig(only(DE), 'D と E に集まった角に注目した図')) });
      b.step(eq(`${a2}+${c2}`, dg(S2)), { label: '計算する', desc: inn ? `${M(`${dg(p.o1)}+${dg(p.o2)}=${dg(sumO)}`)}。${M(`360°-${dg(sumO)}=${dg(S2)}`)}` : `${M(`360°-${dg(p.o1)}=${dg(qsub(Q(360), p.o1))}`)}。${M(`${dg(qsub(Q(360), p.o1))}+${dg(p.o2)}=${dg(S2)}`)}` });
      b.step(eq(`${a}+${c}`, dg(S)), { label: '2でわる', desc: `$2a+2b$ は、$a+b$ の2つ分。半分にする`, why: why('a と b は、1つずつ求めなくていいの？', 'このあと使うのは、三角形 $ADE$ の「残りの角」。**和が分かれば、それで足りる**。', [{ lines: [eq('∠A', '180°-(#b{a}+#d{b})')], note: '$a$ と $b$ は、いつも $a+b$ の形で出てくる' }]) });
      b.group({
        label: '三角形 ADE で考える',
        goal: '∠x（∠A）を求める',
        desc: `点線の三角形 $ADE$ の内角は、${M(X)} と ${M(a)} と ${M(c)}`,
        quiz: choose('$∠x$ の大きさは？', M(dg(p.x)), [
          [M(dg(S)), 'それは $a+b$ の大きさ。$∠x$ は、$180°$ の残りだよ'],
          [M(dg(sumO)), '$∠x$ は、その半分になるはず。三角形 $ADE$ の内角の和を使おう'],
          [M(dg(qsub(Q(90), p.x).n > 0 ? qsub(Q(90), p.x) : qadd(p.x, Q(20)))), '三角形の内角の和は、$180°$ だよ'],
        ]),
      });
      b.step(eq(X, `180°-#b{${dg(S)}}`), { label: '内角の和からひく', desc: `$180°$ から、$a+b$ の ${M(dg(S))} をひく`, ...bd.show(fig(only(['A', 'a0', 'b0']), '三角形 ADE の3つの内角に注目した図')), why: whySum(num(p.A), num(p.a), num(p.b), ['x', 'a', 'b'], ['e', 'c', 'd']) });
      b.step(eq(X, dg(p.x)), { label: '計算する', desc: M(`180°-${dg(S)}=${dg(p.x)}`), ...bd.show(fig([an('A', g.wA, dg(p.x), 'e', { bold: true }), w1, w2, aa, ba, ab, bb], `x は ${dt(p.x)}`)) });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `$∠BDF$ と $∠CEF$ の${inn ? '和' : '差'}は、いつも $∠A$ の2倍になる。${M(`${dg(p.o1)}${inn ? '+' : '-'}${dg(p.o2)}=${dg(p.A)}×2`)} で合う`, doneGoal: GOT });
    }
    b.group({
      label: 'a＋b を求める',
      goal: '三角形 ADE で、a と b の和を出す',
      desc: `点線の三角形 $ADE$ の内角は、${M(A0)} と ${M(a)} と ${M(c)}`,
      quiz: choose('$a+b$ の大きさは？', M(dg(S)), [
        [M(dg(half(S))), '半分にしなくてよいよ。三角形 $ADE$ には、$a$ と $b$ が1つずつだね'],
        [M(dg(S2)), 'それは $2a+2b$。三角形 $ADE$ には、$a$ と $b$ が1つずつだよ'],
        [M(dg(qsub(Q(360), p.A))), '三角形の内角の和は、$180°$ だよ'],
      ]),
    });
    b.step(eq(`${a}+${c}`, `180°-${A0}=${dg(S)}`), { label: '内角の和から求める', desc: `$180°$ から、$∠A$ の ${M(A0)} をひく`, ...bd.show(fig(only(['A', 'a0', 'b0']), '三角形 ADE の3つの内角に注目した図')), why: whySum(num(p.A), num(p.a), num(p.b), [dg(p.A), 'a', 'b'], ['a', 'c', 'd']) });
    b.group({
      label: '一直線の式を2つ書く',
      goal: '∠x を、a と b につなげる',
      desc: '$D$ と $E$ の所で、それぞれ一直線の式を作る',
      quiz: quizD(p.o1),
    });
    lineD();
    lineE();
    b.group({
      label: '2つの式をたす',
      goal: '分かっている a＋b を使って、∠x を求める',
      desc: '左どうし・右どうしをたして、$2a+2b$ に数を入れる',
      quiz: choose('$∠x$ の大きさは？', M(dg(p.x)), [
        [M(dg(sumO)), inn ? `$${dg(p.o1)}$ も、わすれずにひこう` : `$${dg(p.o1)}$ との差を考えよう`],
        [M(dg(num(qsub(p.o1, p.A)) > 0 ? qsub(p.o1, p.A) : qsub(p.A, p.o1))), '$a$ と $b$ は、2つずつある。$2a+2b$ の大きさを使おう'],
        [M(dg(p.A)), '$∠A$ と等しいとは、かぎらないよ。式から求めよう'],
        [M(dg(qadd(p.x, Q(10)))), '計算を、もう一度ていねいにしてみよう'],
      ]),
    });
    b.step(eq(inn ? `#b{2(a+b)}+${O1}+${X}` : `#b{2(a+b)}+${O1}-${X}`, '360°'), { label: '左どうし・右どうしをたす', desc: '$180°$ が2つで $360°$。$2a+2b$ は、$a+b$ の2つ分', ...bd.show(fig(only(DE), 'D と E に集まった角に注目した図')) });
    b.step(eq(inn ? `#b{${dg(S2)}}+${O1}+${X}` : `#b{${dg(S2)}}+${O1}-${X}`, '360°'), { label: 'a＋b に数を入れる', desc: `$a+b$ は ${M(dg(S))}。その2つ分だから ${M(dg(S2))}` });
    b.step(eq(X, inn ? `360°-(${dg(S2)}+${O1})` : `${dg(S2)}+${O1}-360°`), { label: '∠x だけにする', desc: inn ? '$360°$ から、分かっている角をひく' : '$360°$ をこえた分が、$∠x$' });
    b.step(eq(X, dg(p.x)), { label: '計算する', desc: `${M(`${dg(S2)}+${dg(p.o1)}=${dg(qadd(S2, p.o1))}`)}。${M(inn ? `360°-${dg(qadd(S2, p.o1))}=${dg(p.x)}` : `${dg(qadd(S2, p.o1))}-360°=${dg(p.x)}`)}`, ...bd.show(fig([wA, w1, an('o2', g.w2, dg(p.x), 'e', { bold: true }), aa, ba, ab, bb], `x は ${dt(p.x)}`)) });
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `$∠BDF$ と $∠CEF$ の${inn ? '和' : '差'}は、いつも $∠A$ の2倍になる。${M(`${dg(p.o1)}${inn ? '+' : '-'}${dg(p.x)}=${dg(p.A)}×2`)} で合う`, doneGoal: GOT });
  },
  make(t) {
    return until(() => {
      const k = t.pick(['in', 'in', 'out'] as const),
        give = t.pick(['oo', 'oo', 'ao'] as const);
      const A = t.ri(17, 34) * 2;
      const o1 = k === 'in' ? t.ri(8, A - 8) * 2 : t.ri(A + 7, Math.min(72, A + 28)) * 2;
      const o2 = k === 'in' ? 2 * A - o1 : o1 - 2 * A;
      if (o1 === o2 || o2 < 14 || o1 < 16 || A === o1 || A === o2 || A === 60) return null;
      return vals('fold3', give === 'oo' ? [o1, o2] : [A, o1], [k, give]);
    });
  },
};
/** 外に出たとき、E の所で 2b が 180° をこえるようす */
function whyOver(p: F3): Why {
  const g = f3Geo(p);
  const base = { h: g.h, lines: g.lines, names: g.names, back: g.back };
  const bb = flipW(g.b0, g.D, g.E);
  /* こえた分の角：問題の図と同じ文字・同じ色 */
  const [o2, pen] = p.give === 'oo' ? ([dg(p.o2), 'c'] as const) : (['x', 'e'] as const);
  return why(
    'E では、なぜ「ひく」になるの？',
    `$E$ のまわりで、$b$ を2つならべると、まっすぐな $AC$ を**こえて**しまう。こえた分の $#${pen}{${o2}}$ をひくと、$180°$ にもどる。`,
    [
      {
        play: frames(
          { ...base, angs: [an('b0', g.b0, 'b', 'd', { n: 2 })], alt: 'E に b を1つ書いた図' },
          { ...base, angs: [an('b0', g.b0, 'b', 'd', { n: 2 }), an('b1', bb, 'b', 'd', { n: 2 })], alt: 'E に b を2つならべた図' },
          { ...base, angs: [an('b0', g.b0, 'b', 'd', { n: 2, o: 0.4 }), an('b1', bb, 'b', 'd', { n: 2, o: 0.4 }), an('o2', g.w2, o2, pen, { hot: true })], alt: `b を2つならべると、辺 AC を ${p.give === 'oo' ? dt(p.o2) : 'x'} だけこえる図` },
        ),
        note: `$b$ が2つで、辺 $EC$ を通りすぎる。通りすぎた分が $#${pen}{${o2}}$`,
      },
    ],
    '頂点が三角形の中に来るときは、たし算になる。図をかいて、どちらかを確かめよう。',
  );
}
