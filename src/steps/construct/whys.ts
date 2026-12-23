/* 作図の「なぜ？」。どれも、図を順に動かして見せる。中1なので、合同の証明は使わず、
 * 「半径だから同じ長さ」「折ると、ぴったり重なる（線対称）」で説明する。
 * 図は、できるだけ、その問題の点をそのまま小さくして使う。 */
import { fitFn } from '../../figure/anglefig.ts';
import { circleCircle, dist, foot, lerpP, mid, polar, reflect, unit, type P2 } from '../../figure/geom.ts';
import { ctr, eq } from '../../kit/line.ts';
import { why } from '../../kit/build.ts';
import type { Why } from '../../kit/theme.ts';
import { nMx } from '../../math/num.ts';
import { an, arcIt, area, by, cir, eqs, ln, pt, ray, reel, still, type It } from './pad.ts';

const M = (s: string): string => `$${s}$`;
const H = 168;
const fit = (ps: readonly P2[], h: number = H, m: number = 26): ((p: P2) => P2) => fitFn(ps, { x0: 40, y0: m, x1: 303, y1: h - m }, 1.6);
/** 点 c を中心とする円の、点 ps のそばだけの弧 */
const bit = (id: string, c: P2, p: P2, pen: 'a' | 'b' | 'c' | 'd', wide: number = 15): It[] => {
  const r = dist(c, p),
    d = (Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI,
    w = ((wide / r) * 180) / Math.PI;
  return arcIt(id, c, r, d - w, d + w, { pen, role: 'mark' });
};

/** 幅は、なぜ半分より広く？ */
export function halfWidth(a: string, b: string): Why {
  const A: P2 = [86, 84],
    B: P2 = [257, 84],
    half = 85.5;
  const f = (r: number, note: string): { add: It[][]; hide: string[]; alt: string } => {
    const x = circleCircle(A, r, B, r);
    return {
      add: [
        cir('ca', A, r, { pen: 'a', role: 'mark' }),
        cir('cb', B, r, { pen: 'a', role: 'mark' }),
        ...(r > half + 1 ? [pt('', x[0], { id: 'x1', pen: 'e', r: 4.4 }), pt('', x[1], { id: 'x2', pen: 'e', r: 4.4 })] : r > half - 1 ? [pt('', mid(A, B), { id: 'x1', pen: 'e', r: 4.4 })] : []),
      ],
      hide: ['px1', 'px2'],
      alt: note,
    };
  };
  const first = [ln('AB', A, B), pt(a, A, { dir: 200 }), pt(b, B, { dir: 340 })];
  return why(
    'なぜ、半分より広い幅にするの？',
    `弧を **2か所で交わらせる** ため。幅が ${M(a + b)} の半分より広いときだけ、交わる点が2つできる。`,
    [
      {
        play: reel(H, first, [f(60, '幅がせまいと、2つの円は交わらない'), f(half, 'ちょうど半分だと、1点でくっつくだけ'), f(104, '半分より広いと、2か所で交わる')], '線分と、両はし'),
        note: 'せまい → とどかない。　ちょうど半分 → 1点だけ。　半分より広い → 2点で交わる',
        ms: 900,
      },
      { text: '直線は、**2点** が決まれば引ける。だから、交わる点が2つほしいんだ。' },
    ],
    '半分より広ければ、どんな幅でも、できる線は同じ。',
  );
}

/** 幅は、なぜ変えてはいけない？ */
export function sameWidth(a: string, b: string): Why {
  const A: P2 = [84, 84],
    B: P2 = [259, 84],
    m = mid(A, B);
  const g = (ra: number, rb: number, pen: 'c' | 'e', id: string): It[][] => {
    const [p, q] = circleCircle(A, ra, B, rb);
    return [bit(`${id}1`, A, p, 'a'), bit(`${id}2`, A, q, 'a'), bit(`${id}3`, B, p, 'b'), bit(`${id}4`, B, q, 'b'), ln(`${id}l`, lerpP(p, q, -0.12), lerpP(p, q, 1.12), { pen, w: 2.6, role: 'mark' })];
  };
  return why(
    'なぜ、同じ幅でかくの？',
    `交点を、${M(a)} からも ${M(b)} からも **同じきょり** にするため。コンパスは、同じ長さをうつす道具だよ。`,
    [
      {
        play: reel(
          H,
          [ln('AB', A, B), pt(a, A, { dir: 200 }), pt(b, B, { dir: 340 }), pt('', m, { id: 'm', pen: 'g', r: 3.2 })],
          [
            { add: g(118, 84, 'e', 'x'), alt: '幅をちがえると、線が片方にかたよる' },
            { hide: ['x*'], add: g(106, 106, 'c', 'y'), alt: '同じ幅なら、線はまん中を通る' },
          ],
          '線分と、そのまん中の点',
        ),
        note: '#e{赤}：ちがう幅でかいた線は、まん中を通らない。　#c{緑}：同じ幅なら、まん中を通る',
        ms: 1100,
      },
    ],
    'かいている間に、コンパスの足が動いて幅が変わらないように、頭のつまみを持って回そう。',
  );
}

/** 4つの同じ長さ → 折ると重なる → まん中で垂直 */
export function pbTrue(n: [string, string, string, string], A0: P2, B0: P2, P0: P2, title: string = 'なぜ、これで垂直二等分線になるの？'): Why {
  const [a, b, p, q] = n;
  const Q0 = reflect(P0, A0, B0),
    f = fit([A0, B0, P0, Q0]);
  const [A, B, P, Q] = [A0, B0, P0, Q0].map(f);
  const m = mid(A, B);
  return why(
    title,
    `4つの辺は、どれも同じ幅でかいた円の半径。だから、直線 ${M(p + q)} で **折ると、ぴったり重なる**（線対称）。`,
    [
      {
        play: reel(
          H,
          [ln('AB', A, B), pt(a, A), pt(b, B), pt(p, P), pt(q, Q)],
          [
            { add: [eqs('e1', A, P, 1, 'a'), eqs('e2', B, P, 1, 'a'), eqs('e3', A, Q, 1, 'a'), eqs('e4', B, Q, 1, 'a')], alt: '4つの辺の長さが等しい。ひし形' },
            { add: [ln('PQ', P, Q, { pen: 'e', w: 2.6, role: 'mark' }), area('half', [P, A, Q], 'a', { fill: 0.24 })], alt: '左の三角形に色をつける' },
            { add: [area('half', [P, B, Q], 'a', { fill: 0.24 })], alt: '直線で折ると、右の三角形にぴったり重なる' },
            { add: [an('r', B, m, P, { right: true, pen: 'e' }), eqs('m1', A, m, 2, 'c'), eqs('m2', m, B, 2, 'c')], alt: '重なるので、まん中を通り、垂直に交わる' },
          ],
          '線分と、2つの交点',
        ),
        note: `${M(`${a}${p}=${b}${p}=${a}${q}=${b}${q}`)}。折ると、${M(a)} が ${M(b)} に重なる`,
        ms: 1000,
      },
      { text: `${M(a)} と ${M(b)} が重なるから、${M(p + q)} は ${M(a + b)} の **まん中** を通る。両がわの角も重なるから、どちらも $180°÷2=90°$。` },
    ],
  );
}
/** 垂直二等分線の上の点は、どこでも両はしから同じきょり */
export function pbDist(A0: { n: string; p: P2 }, B0: { n: string; p: P2 }, P0: P2, Q0: P2): Why {
  const f = fit([A0.p, B0.p, P0, Q0]);
  const [A, B, P, Q] = [A0.p, B0.p, P0, Q0].map(f);
  const at = (t: number): { add: It[][]; alt: string } => {
    const x = lerpP(P, Q, t);
    return { add: [eqs('xa', A, x, 1, 'b'), eqs('xb', B, x, 1, 'b'), pt('', x, { id: 'x', pen: 'e', r: 5 })], alt: '線の上のどの点からも、両はしまでの長さが等しい' };
  };
  return why(
    'なぜ、垂直二等分線を使うの？',
    `**${M(A0.n)}、${M(B0.n)} から等しいきょりにある点** は、ぜんぶ、${M(A0.n + B0.n)} の垂直二等分線の上にあるから。`,
    [
      {
        play: reel(H, [ln('AB', A, B), pt(A0.n, A), pt(B0.n, B), ln('PQ', P, Q, { pen: 'a', w: 2.4 })], [at(0.02), at(0.3), at(0.75), at(0.98)], '線分と、その垂直二等分線'),
        note: '赤い点を、線の上のどこへ動かしても、2つの長さは等しいまま',
        ms: 800,
      },
      { text: `線で折ると、${M(A0.n)} と ${M(B0.n)} がぴったり重なる。だから、線の上の点から見たきょりは、いつも同じになる。` },
    ],
  );
}

/** はじめの弧で、2辺に同じ長さをとる */
export function abFirst(o: string, c: string, d: string, deg: number): Why {
  const O: P2 = [70, 34],
    t = Math.max(24, Math.min(deg, 100)) / 2;
  const base = Math.max(0, 40 - t);
  const A = polar(O, 190, base),
    B = polar(O, 190, base + t * 2),
    E = (r1: number, r2: number): P2 => circleCircle(polar(O, r1, base), 80, polar(O, r2, base + t * 2), 80).sort((p, q) => dist(O, q) - dist(O, p))[0];
  const cut = (id: string, r1: number, r2: number, pen: 'c' | 'e'): It[][] => {
    const e = E(r1, r2);
    return [pt('', polar(O, r1, base), { id: `${id}c`, pen }), pt('', polar(O, r2, base + t * 2), { id: `${id}d`, pen }), ln(`${id}l`, O, ray(O, e, H)[1], { pen, w: 2.6, role: 'mark' })];
  };
  return why(
    'なぜ、はじめに頂点から弧をかくの？',
    `2つの辺の上に、${M(o)} から **同じ長さ** の点をとるため。長さがちがうと、二等分線にならない。`,
    [
      {
        play: reel(
          H,
          [ln('OA', O, ray(O, A, H)[1]), ln('OB', O, ray(O, B, H)[1]), pt(o, O, { dir: 200 })],
          [
            { add: cut('x', 92, 50, 'e'), alt: 'ちがう長さをとると、線がかたよる' },
            { hide: ['x*', 'px*'], add: [arcIt('w', O, 72, base - 8, base + 2 * t + 8, { pen: 'a', role: 'mark' }), ...cut('y', 72, 72, 'c')], alt: '同じ長さをとると、まん中を通る' },
          ],
          '角と、その2つの辺',
        ),
        note: '#e{赤}：長さをちがえると、線がかたよる。　#c{緑}：1つの弧でとれば、かならず同じ長さ',
        ms: 1100,
      },
      ...(c ? [{ text: `1つの弧は、どこも ${M(o)} から同じきょり。だから ${M(`${o}${c}=${o}${d}`)} になる。` }] : []),
    ],
    '辺の長さは、紙の上でたまたまその長さにかいてあるだけ。辺のはしの点は使わないようにしよう。',
  );
}
/** たこ形 → 折ると重なる → 角が半分 */
export function abTrue(n: [string, string, string, string], O0: P2, C0: P2, D0: P2, E0: P2): Why {
  const [o, c, d, e] = n;
  const f = fit([O0, C0, D0, E0], H, 24);
  const [O, C, D, E] = [O0, C0, D0, E0].map(f);
  return why(
    'なぜ、これで角が半分になるの？',
    `${M(`${o}${c}=${o}${d}`)}、${M(`${c}${e}=${d}${e}`)} だから、直線 ${M(o + e)} で **折ると、ぴったり重なる**（線対称）。`,
    [
      {
        play: reel(
          H,
          [ln('oc', O, C), ln('od', O, D), pt(o, O), pt(c, C), pt(d, D), pt(e, E)],
          [
            { add: [eqs('e1', O, C, 1, 'a'), eqs('e2', O, D, 1, 'a'), eqs('e3', C, E, 2, 'b'), eqs('e4', D, E, 2, 'b')], alt: '同じ長さの辺が2組ある' },
            { add: [ln('oe', O, E, { pen: 'e', w: 2.6, role: 'mark' }), area('half', [O, C, E], 'a', { fill: 0.24 })], alt: '片方の三角形に色をつける' },
            { add: [area('half', [O, D, E], 'a', { fill: 0.24 })], alt: '線で折ると、もう片方にぴったり重なる' },
            { add: [an('p', C, O, E, { pen: 'c', r: 24 }), an('q', E, O, D, { pen: 'c', r: 24 })], alt: '重なるので、2つの角は等しい' },
          ],
          '作図でできた4つの点',
        ),
        note: `重なるから、${M(`∠${c}${o}${e}=∠${d}${o}${e}`)}`,
        ms: 1000,
      },
    ],
  );
}

/** 直線の上の点：左右に同じ長さ */
export function onLine(p: string, a: string, b: string): Why {
  const P: P2 = [171, 40];
  const g = (l: number, r: number, id: string, pen: 'c' | 'e'): It[][] => {
    const x = circleCircle([P[0] - l, 40], 96, [P[0] + r, 40], 96).sort((u, v) => v[1] - u[1])[0];
    return [pt('', [P[0] - l, 40], { id: `${id}a`, pen }), pt('', [P[0] + r, 40], { id: `${id}b`, pen }), ln(`${id}l`, [x[0], 24], [x[0], 150], { pen, w: 2.6, role: 'mark' })];
  };
  return why(
    `なぜ、はじめに ${p} から弧をかくの？`,
    `${M(p)} の左右に **同じ長さ** の点をとって、${M(p)} を **まん中** にするため。`,
    [
      {
        play: reel(
          H,
          [ln('l', [16, 40], [327, 40]), pt(p, P, { dir: 270, pen: 'k' })],
          [
            { add: g(78, 34, 'x', 'e'), alt: '左右の長さがちがうと、垂線が別の所にできる' },
            { hide: ['x*', 'px*'], add: g(58, 58, 'y', 'c'), alt: '左右が同じなら、垂線はちょうどその点を通る' },
          ],
          '直線と、その上の点',
        ),
        note: `#e{赤}：左右の長さがちがうと、線が ${M(p)} を通らない。　#c{緑}：同じなら、ちょうど通る`,
        ms: 1100,
      },
      ...(a ? [{ text: `あとは、${M(a + b)} の両はしから、同じきょりの点をさがせばいい。垂直二等分線と、同じ考え方だよ。` }] : []),
    ],
  );
}
/** 180° の角の二等分 */
export function on180(p: string, a: string, b: string, c: string, named: boolean = false): Why {
  const P: P2 = [171, 34];
  const f = (deg: number): { add: It[][]; alt: string } => {
    const g = (180 - deg) / 2;
    const A = polar(P, 128, 180 - g),
      B = polar(P, 128, g);
    return {
      add: [
        ln('pa', P, A),
        ln('pb', P, B),
        ln('pc', P, [171, 150], { pen: 'e', w: 2.6, role: 'mark' }),
        an('l', A, P, [171, 150], { pen: 'c', r: 30, v: `${nMx(deg / 2, true)}°` }),
        an('r', [171, 150], P, B, { pen: 'c', r: 30, v: `${nMx(deg / 2, true)}°` }),
      ],
      alt: `${deg}度の角を二等分すると、${deg / 2}度ずつ`,
    };
  };
  const s = (d: number): { add: It[][]; alt: string } => f(d);
  return why(
    'なぜ、これで垂直になるの？',
    `一直線は、**$180°$ の角** と考えられる。これは、$180°$ の角の二等分線。だから $180°÷2=90°$。`,
    [
      { play: reel(H, [pt('', P, { id: 'p' }), ...s(80).add], [s(120), s(150), s(180)], '80度の角の二等分線'), note: '角をひらいていくと、さいごは一直線になる。半分は、いつも等しい', ms: 900 },
      { text: `${named ? `直線の上の2点を ${M(a)}、${M(b)}、弧の交点を ${M(c)} とする。` : ''}${M(`${p}${a}=${p}${b}`)}、${M(`${a}${c}=${b}${c}`)} だから、${M(p + c)} で折ると左右がぴったり重なる。重なる2つの角は、どちらも $90°$ だよ。` },
    ],
  );
}
/** 直線の外の点：はじめの弧 */
export function outFirst(p: string, a: string, b: string): Why {
  const P: P2 = [171, 146];
  const A: P2 = [105, 44],
    B: P2 = [237, 44];
  return why(
    `なぜ、${p} から直線に弧をかくの？`,
    `${M(p)} から **同じきょり** の点を、直線の上に2つつくるため。すると ${M(p)} は、その2点から等しいきょりの点になる。`,
    [
      {
        play: reel(
          H,
          [ln('l', [16, 44], [327, 44]), pt(p, P, { dir: 0 })],
          [
            { add: [arcIt('w', P, dist(P, A), 228, 312, { pen: 'a', role: 'mark' }), pt(a, A, { dir: 250, pen: 'a', id: 'a' }), pt(b, B, { dir: 290, pen: 'a', id: 'b' })], alt: '弧が直線と2か所で交わる' },
            { add: [eqs('e1', P, A, 1, 'a'), eqs('e2', P, B, 1, 'a')], alt: '2つの点までの長さが等しい' },
            { add: [ln('h', [171, 160], [171, 14], { pen: 'c', w: 2.4, role: 'mark' }), an('r', B, [171, 44], P, { right: true, pen: 'c' })], alt: '2点の垂直二等分線は、もとの点を通り、直線に垂直' },
          ],
          '直線と、その外の点',
        ),
        note: `2点の垂直二等分線をかけば、かならず ${M(p)} を通る。しかも、直線と垂直`,
        ms: 1000,
      },
    ],
    '弧が直線にとどかないときは、コンパスの幅をもっと広げよう。',
  );
}
/** 直線の外の点：たこ形 */
/** named=true は、図に名前の無い点を、ここで名づけて説明するとき */
export function outTrue(n: [string, string, string, string], P0: P2, A0: P2, B0: P2, Q0: P2, named: boolean = false): Why {
  const [p, a, b, q] = n;
  const f = fit([P0, A0, B0, Q0], H, 24);
  const [P, A, B, Q] = [P0, A0, B0, Q0].map(f);
  const h = mid(A, B);
  return why(
    'なぜ、これで垂直になるの？',
    `${named ? `直線の上の2点を ${M(a)}、${M(b)}、弧の交点を ${M(q)} とする。` : ''}${M(`${p}${a}=${p}${b}`)}、${M(`${a}${q}=${b}${q}`)} だから、直線 ${M(p + q)} で **折ると、ぴったり重なる**（線対称）。`,
    [
      {
        play: reel(
          H,
          [ln('ab', lerpP(A, B, -0.2), lerpP(A, B, 1.2)), pt(p, P), pt(a, A), pt(b, B), pt(q, Q)],
          [
            { add: [eqs('e1', P, A, 1, 'a'), eqs('e2', P, B, 1, 'a'), eqs('e3', A, Q, 2, 'b'), eqs('e4', B, Q, 2, 'b')], alt: '同じ長さの辺が2組ある' },
            { add: [ln('pq', P, Q, { pen: 'e', w: 2.6, role: 'mark' }), area('half', [P, A, Q], 'a', { fill: 0.24 })], alt: '片方の三角形に色をつける' },
            { add: [area('half', [P, B, Q], 'a', { fill: 0.24 })], alt: '線で折ると、もう片方にぴったり重なる' },
            { add: [an('r', B, h, P, { right: true, pen: 'e' })], alt: '重なる2つの角は、どちらも90度' },
          ],
          '作図でできた4つの点',
        ),
        note: `${M(a)} が ${M(b)} に重なるから、直線の両がわの角は等しい。$180°÷2=90°$`,
        ms: 1000,
      },
    ],
  );
}
/** 垂線のもう1つのしかた：2つの円 */
export function out2True(p: string, a: string, b: string, q: string, P0: P2, A0: P2, B0: P2): Why {
  const Q0 = reflect(P0, A0, B0),
    f = fit([P0, A0, B0, Q0], H, 24);
  const [P, A, B, Q] = [P0, A0, B0, Q0].map(f);
  return why(
    'なぜ、2つの円で垂線がかけるの？',
    `${M(`${a}${p}=${a}${q}`)}、${M(`${b}${p}=${b}${q}`)}。図は、**直線 ${M(a + b)} で折ると重なる** 線対称な図形。`,
    [
      {
        play: reel(
          H,
          [ln('ab', lerpP(A, B, -0.15), lerpP(A, B, 1.15)), pt(p, P), pt(a, A), pt(b, B), pt(q, Q)],
          [
            { add: [eqs('e1', A, P, 1, 'a'), eqs('e2', A, Q, 1, 'a'), eqs('e3', B, P, 2, 'b'), eqs('e4', B, Q, 2, 'b')], alt: '同じ円の半径どうしは等しい' },
            { add: [area('half', [A, P, B], 'a', { fill: 0.24 })], alt: '上の三角形に色をつける' },
            { add: [area('half', [A, Q, B], 'a', { fill: 0.24 }), ln('pq', P, Q, { pen: 'e', w: 2.6, role: 'mark' }), an('r', B, foot(P, A, B), P, { right: true, pen: 'e' })], alt: '折ると下の三角形に重なる。2つの交点を結ぶ線は、直線と垂直' },
          ],
          '2つの円の中心と交点',
        ),
        note: `折ると ${M(p)} が ${M(q)} に重なる。だから、${M(p + q)} は折り目の直線と垂直`,
        ms: 1000,
      },
    ],
  );
}

/** 正三角形の 60° */
export function sixty(o: string, a: string, b: string, named: boolean = false): Why {
  const O: P2 = [104, 26],
    A: P2 = [239, 26],
    B = polar(O, 135, 60);
  return why(
    'なぜ、60° になるの？',
    `${named ? `弧でできた2つの点を ${M(a)}、${M(b)} とする。` : ''}3つの辺が、どれも **同じ幅** でうつした長さ。だから ${M(`△${o}${a}${b}`)} は正三角形で、1つの角は $60°$。`,
    [
      {
        play: reel(
          H,
          [ln('oa', O, A), pt(o, O, { dir: 200 }), pt(a, A, { dir: 340 })],
          [
            { add: [bit('w1', O, B, 'a'), bit('w2', A, B, 'a'), pt(b, B, { dir: 90 })], alt: '両はしから同じ幅の弧をかく' },
            { add: [eqs('e1', O, A, 1, 'a'), eqs('e2', O, B, 1, 'a'), eqs('e3', A, B, 1, 'a'), area('t', [O, A, B], 'a')], alt: '3つの辺が等しい' },
            { add: [an('p', A, O, B, { pen: 'e', v: '60°' }), an('q', O, A, B, { pen: 'e', v: '60°' }), an('r', O, B, A, { pen: 'e', v: '60°' })], alt: '3つの角は、どれも60度' },
          ],
          '1つの辺',
        ),
        note: '三角形の角の和は $180°$。正三角形は3つとも等しいから、$180°÷3=60°$',
        ms: 1000,
      },
    ],
    '分度器は使わなくても、コンパスだけで、ぴったり $60°$ がつくれる。',
  );
}
/** つくれる角の考え方 */
/** goal は、いまの問題の角。答えの組み合わせは、例に出さない */
export function plan(goal: number): Why {
  const O: P2 = [171, 22];
  const r = (d: number): P2 => polar(O, 126, d);
  const l = (d: number, pen: 'a' | 'b' | 'e'): It[] => ln(`r${d}`, O, r(d), { pen, w: 2.4, role: 'mark' });
  return why(
    `分度器なしで、どうやって ${goal}° をつくるの？`,
    '作図でつくれるもとの角は、**$60°$（正三角形）** と **$90°$（垂線）**。あとは、**二等分** と、たし算・ひき算で考える。',
    [
      {
        play: reel(
          H,
          [ln('base', [18, 22], [325, 22]), pt('', O, { id: 'o' })],
          [
            { add: [l(60, 'a'), an('a', r(0), O, r(60), { pen: 'a', v: '60°', r: 34 })], alt: '60度' },
            { hide: ['ga', 'ta'], add: [l(90, 'b'), an('b', r(0), O, r(90), { pen: 'b', v: '90°', r: 26 })], alt: '90度' },
            /* 30° が答えの問題では、45° のほうを例にする（答えを先に見せない） */
            goal === 30
              ? { hide: ['gb', 'tb', 'a', 'ga', 'ta', 'r60'], add: [l(45, 'e'), an('c', r(0), O, r(45), { pen: 'e', v: '45°', r: 52 }), an('d', r(45), O, r(90), { pen: 'e', v: '45°', r: 52 })], alt: '90度の半分は45度' }
              : { hide: ['gb', 'tb'], add: [l(30, 'e'), an('c', r(0), O, r(30), { pen: 'e', v: '30°', r: 58 }), an('d', r(60), O, r(90), { pen: 'e', v: '30°', r: 58 })], alt: '60度の半分は30度。90度と60度のちがいも30度' },
          ],
          '直線と、その上の点',
        ),
        ms: 1000,
      },
      {
        lines: (
          [
            [30, '30°=60°÷2'],
            [45, '45°=90°÷2'],
            [120, '120°=60°+60°'],
            [150, '150°=60°+90°'],
          ] as const
        )
          .filter((x) => x[0] !== goal)
          .slice(0, 3)
          .map((x) => ctr(x[1])),
        note: `${goal === 60 || goal === 90 ? 'この2つが、いろいろな角のもとになる' : `${M(`${goal}°`)} も、$60°$ と $90°$ と、その半分で表してみよう`}`,
      },
    ],
    '分度器ではかって、かいてはいけない。',
  );
}

/** 円の中心は、弦の垂直二等分線の上 */
export function chord(): Why {
  const O: P2 = [171, 84],
    r = 66;
  const f = (a: number, b: number): { add: It[][]; alt: string } => {
    const A = polar(O, r, a),
      B = polar(O, r, b),
      m = polar(O, 1, (a + b) / 2);
    const u = unit([m[0] - O[0], m[1] - O[1]]);
    return {
      add: [
        ln('c', A, B, { pen: 'a', w: 2.6, role: 'mark' }),
        eqs('oa', O, A, 1, 'b', { w: 2 }),
        eqs('ob', O, B, 1, 'b', { w: 2 }),
        ln('p', [O[0] - u[0] * 80, O[1] - u[1] * 80], [O[0] + u[0] * 80, O[1] + u[1] * 80], { pen: 'e', w: 2.2, role: 'mark' }),
      ],
      alt: '円の2点を結ぶ線分の垂直二等分線は、いつも中心を通る',
    };
  };
  return why(
    'なぜ、垂直二等分線が中心を通るの？',
    '中心は、円の上の **どの点からも同じきょり**。だから、円の上の2点を結んだ線分の、垂直二等分線の上にある。',
    [{ play: reel(H, [cir('o', O, r), pt('', O, { id: 'o', r: 4.4 }), ...f(150, 40).add], [f(170, 80), f(230, 120), f(300, 200)], '円と、円の上の2点'), note: '青い線分をどこにとっても、#e{赤い垂直二等分線} は、いつも中心を通る', ms: 900 }],
  );
}
/** 2本が交わると、3点から等しいきょり */
export function cross3(a: string, b: string, c: string, o: string): Why {
  return why(
    `なぜ、2本の交点が答えなの？`,
    `1本めの線の上なら ${M(`${o}${a}=${o}${b}`)}、2本めの線の上なら ${M(`${o}${b}=${o}${c}`)}。**両方の上** にある点なら、3つとも等しい。`,
    [
      { lines: [eq(`${o}${a}`, `${o}${b}`), eq(`${o}${b}`, `${o}${c}`), ctr(`${o}${a}=${o}${b}=${o}${c}`)], note: '交点は、2つの条件を同時にみたす、ただ1つの点' },
      { text: '3本めの垂直二等分線をかいても、同じ点を通る。だから、作図するのは **2本で十分** だよ。' },
    ],
  );
}

/** 接線は、なぜ半径に垂直？ */
export function tangent(): Why {
  const O: P2 = [118, 84],
    r = 62;
  const f = (d: number, last?: boolean): { add: It[][]; hide?: string[]; alt: string } => {
    const x = O[0] + d,
      k = Math.sqrt(Math.max(0, r * r - d * d));
    return {
      add: [
        ln('t', [x, 10], [x, 158], { pen: last ? 'e' : 'a', w: 2.6, role: 'mark' }),
        ln('m', O, [x, 84], { pen: 'b', w: 2.2, role: 'mark' }),
        an('s', [x, 150], [x, 84], O, { right: true, pen: 'b' }),
        ...(last ? [pt('', [x, 84], { id: 'p1', pen: 'e', r: 4.8 })] : [pt('', [x, 84 + k], { id: 'p1', pen: 'a' }), pt('', [x, 84 - k], { id: 'p2', pen: 'a' })]),
      ],
      ...(last ? { hide: ['pp2'] } : {}),
      alt: last ? '2つの交点が1つになった。円に接する直線' : '円と2点で交わる直線。中心からの垂線は、まん中を通る',
    };
  };
  return why(
    'なぜ、接線は半径に垂直なの？',
    '円と2点で交わる直線を、そのままずらしていくと、**交点が1つになった所** で接線になる。直角は、ずっと変わらない。',
    [
      { play: reel(H, [cir('c', O, r), pt('O', O, { dir: 180 }), ...f(18).add], [f(36), f(52), f(62, true)], '円と、2点で交わる直線'), note: '図は左右の線で折ると重なる（線対称）。だから、直角のまま、円のふちにくっつく', ms: 900 },
      { text: '円と1点だけでくっつくことを **接する**、その直線を **接線**、くっつく点を **接点** という。' },
    ],
    '目分量で「円にさわるような線」を引いてはいけない。半径に垂直な線として作図しよう。',
  );
}
/** 線をのばすわけ。p は垂線をかく点、o はもう1つのはし */
export function extend(p: string, o: string): Why {
  return why(
    'なぜ、線をのばすの？',
    `垂線の作図では、${M(p)} の **両がわ** に、同じ長さの点がいるから。${M(o + p)} だけでは、外がわに点がとれない。`,
    [
      {
        play: reel(
          120,
          [ln('r', [40, 60], [171, 60]), pt(o, [40, 60], { dir: 200 }), pt(p, [171, 60], { dir: 90 })],
          [
            { add: [ln('x', [171, 60], [310, 60], { dash: true, pen: 'g', role: 'mark' })], alt: '線を外へのばす' },
            { add: [pt('', [117, 60], { id: 'a', pen: 'a' }), pt('', [225, 60], { id: 'b', pen: 'a' }), arcIt('w1', [171, 60], 54, 165, 195, { pen: 'a', role: 'mark' }), arcIt('w2', [171, 60], 54, -15, 15, { pen: 'a', role: 'mark' })], alt: '両がわに同じ長さの点をとる' },
          ],
          '線分',
        ),
        note: '一直線の角 $180°$ ができるから、それを二等分して $90°$ がつくれる',
        ms: 900,
      },
    ],
  );
}
/** 点と直線のきょり＝垂線の長さ */
export function reach(): Why {
  const P: P2 = [171, 138];
  const f = (x: number, pen: 'g' | 'e'): { add: It[][]; hide?: string[]; alt: string } => ({
    add: [ln('d', P, [x, 34], { pen, w: 2.8, role: 'mark' }), pt('', [x, 34], { id: 'q', pen }), ...(pen === 'e' ? [an('r', [300, 34], [x, 34], P, { right: true, pen: 'e' })] : [])],
    alt: pen === 'e' ? '垂直なとき、いちばん短い' : 'ななめの線は長い',
  });
  return why(
    'なぜ、垂線を作図するの？',
    '点から直線までの **きょり** は、いちばん短い線、つまり **垂線** の長さだから。',
    [{ play: reel(H, [ln('l', [14, 34], [329, 34]), pt('', P, { id: 'P' }), ...f(60, 'g').add], [f(110, 'g'), f(285, 'g'), f(171, 'e')], '直線と点'), note: '直線にとどく線のうち、いちばん短いのは、垂直な線', ms: 900 }],
  );
}
/** 角の二等分線の上の点は、2辺から等しいきょり */
export function abDist(o: string): Why {
  const O: P2 = [44, 26],
    a = 62;
  const X = polar(O, 270, 0),
    Z = polar(O, 150, a),
    f = (d: number): { add: It[][]; alt: string } => {
      const P = polar(O, d, a / 2),
        h1 = foot(P, O, X),
        h2 = foot(P, O, Z);
      return {
        add: [eqs('d1', P, h1, 1, 'b'), eqs('d2', P, h2, 1, 'b'), an('s1', X, h1, P, { right: true, pen: 'b' }), an('s2', Z, h2, P, { right: true, pen: 'b' }), pt('', P, { id: 'P', pen: 'e', r: 5 })],
        alt: '二等分線の上の点から2つの辺までの長さは等しい',
      };
    };
  return why(
    'なぜ、角の二等分線を使うの？',
    '**角の2つの辺から等しいきょりにある点** は、ぜんぶ、その角の二等分線の上にあるから。',
    [
      { play: reel(H, [ln('x', O, X), ln('z', O, Z), pt(o, O, { dir: 200 }), ln('b', O, polar(O, 262, a / 2), { pen: 'a', w: 2.4 })], [f(90), f(150), f(200)], '角と、その二等分線'), note: '線で折ると、2つの辺が重なる。だから、2つの垂線の長さも等しい', ms: 900 },
    ],
    '「2点から等しい」→ 垂直二等分線。「2辺から等しい」→ 角の二等分線。使い分けよう。',
  );
}
/** 3辺から等しい */
export function in3(i: string): Why {
  return why(
    'なぜ、2本の交点が中心なの？',
    `1本めの線の上なら、2つの辺から等しいきょり。2本めの線も使うと、**3つの辺から** 等しいきょりの点が決まる。`,
    [
      { lines: [ctr(`"辺"BA"まで" = "辺"BC"まで"`), ctr(`"辺"CB"まで" = "辺"CA"まで"`)], note: `両方の線の上にある ${M(i)} からは、3つの辺までのきょりが、ぜんぶ等しい` },
      { text: 'そのきょりを半径にすれば、円は3つの辺にちょうど接する。' },
    ],
  );
}

/** 角や三角形がうつるわけ：3辺が同じ */
export function copy(): Why {
  const f = (x: number): P2[] => [
    [x, 30],
    [x + 104, 30],
    [x + 40, 118],
  ];
  const A = f(30),
    B = f(208);
  const e = (id: string, t: P2[]): It[][] => [eqs(`${id}1`, t[0], t[1], 1, 'a'), eqs(`${id}2`, t[0], t[2], 2, 'b'), eqs(`${id}3`, t[1], t[2], 3, 'c')];
  return why(
    'なぜ、これで同じ角になるの？',
    '**3つの辺の長さが同じ三角形** は、形も大きさも同じになる。だから、角の大きさも同じ。',
    [
      {
        play: reel(
          150,
          [area('t', A, 'g', { line: true })],
          [
            { add: e('p', A), alt: '3つの辺の長さを見る' },
            { add: e('q', B), alt: 'コンパスで、3つの長さをうつす' },
            { add: [an('x', A[1], A[0], A[2], { pen: 'e' }), an('y', B[1], B[0], B[2], { pen: 'e' })], alt: '角も同じ大きさになる' },
          ],
          '三角形',
        ),
        note: 'コンパスで、3つの長さをうつしただけ。分度器は使っていない',
        ms: 1000,
      },
    ],
  );
}
/** コンパスで長さをうつす */
export function carryLen(): Why {
  return why(
    'なぜ、定規の目もりではからないの？',
    '作図では、**定規は線を引くだけ**、**コンパスは円をかき、長さをうつすだけ** に使う、と決めているから。',
    [
      {
        play: reel(
          120,
          [ln('a', [60, 92], [190, 92], { pen: 'a', w: 2.6 }), ln('l', [30, 30], [316, 30]), pt('', [60, 30], { id: 'o' })],
          [
            { add: [pt('', [60, 92], { id: 'n', pen: 'a' }), pt('', [190, 92], { id: 'm', pen: 'a' })], alt: 'コンパスの幅を、線分に合わせる' },
            { add: [arcIt('w', [60, 30], 130, -7, 9, { pen: 'a', role: 'mark' }), eqs('c', [60, 30], [190, 30], 1, 'a')], alt: '同じ幅で、直線の上に印をつける' },
          ],
          '線分と、直線',
        ),
        note: '目もりで読むと、「だいたい 4.3 cm」のようなずれが出る。コンパスなら、そのままの長さをうつせる',
        ms: 1000,
      },
    ],
    'かくのに使った弧や線は、消さずに残そう。どうやってかいたかが、分かるようにするためだよ。',
  );
}
/** 円を6つに分ける */
export function six(): Why {
  const O: P2 = [171, 84],
    p = (i: number): P2 => polar(O, 66, 60 * i);
  return why(
    'なぜ、半径の幅で6つに分かれるの？',
    '半径と同じ長さで区切ると、中心のまわりに **正三角形** ができる。1つの角は $60°$ だから、$360°÷60°=6$（個）。',
    [
      {
        play: reel(
          H,
          [cir('c', O, 66), pt('', O, { id: 'o' })],
          [0, 1, 2, 3, 4, 5].map((i) => ({ add: [area(`t${i}`, [O, p(i), p(i + 1)], i % 2 ? 'b' : 'a', { fill: 0.22, line: true })], alt: `正三角形が${i + 1}つ` })),
          '円と中心',
        ),
        note: '正三角形が6つで、ちょうど1まわり。コンパスの幅を変えずに、ぴったり6回で、もとの点にもどる',
        ms: 500,
      },
    ],
  );
}
/** 高さは垂線 */
export function height(outside: boolean): Why {
  const B: P2 = [40, 34],
    C: P2 = [outside ? 170 : 300, 34],
    A: P2 = [outside ? 262 : 130, 138],
    h: P2 = [A[0], 34];
  return why(
    outside ? 'なぜ、辺をのばすの？' : '三角形の高さって、どこのこと？',
    outside ? '高さは、頂点から **底辺をふくむ直線** までのきょり。角が $90°$ より大きいと、垂線は三角形の外に出る。' : '頂点から底辺までの、**いちばん短いきょり**。ななめの辺の長さではないよ。',
    [
      {
        play: reel(
          H,
          [area('t', [A, B, C], 'g', { line: true }), pt('', A, { id: 'A' })],
          [
            ...(outside ? [{ add: [ln('e', C, [320, 34], { dash: true, pen: 'g', role: 'mark' })], alt: '底辺をのばす' }] : []),
            { add: [ln('h', A, h, { pen: 'e', w: 2.8, role: 'mark' }), an('r', outside ? C : C, h, A, { right: true, pen: 'e' }), by('h', A, h, '"高さ"', { pen: 'e' }), by('b', B, C, '"底辺"', { dir: 270 })], alt: '頂点から底辺に垂直な線が高さ' },
          ],
          '三角形',
        ),
        ms: 1000,
      },
    ],
    outside ? '三角形の中で、むりに垂線を引こうとしないようにしよう。' : undefined,
  );
}
/** 垂線を2回で平行 */
export function parallel(): Why {
  return why(
    'なぜ、垂線を2回かくと平行なの？',
    '1本の直線に **垂直な2本の直線** は、どこまでいっても間のきょりが同じ。だから平行になる。',
    [
      {
        play: reel(
          H,
          [ln('l', [20, 36], [323, 36])],
          [
            { add: [ln('v', [110, 20], [110, 156], { pen: 'a', w: 2.4, role: 'mark' }), an('r1', [300, 36], [110, 36], [110, 150], { right: true, pen: 'a' })], alt: '直線に垂直な線を引く' },
            { add: [ln('m', [20, 124], [323, 124], { pen: 'e', w: 2.8, role: 'mark' }), an('r2', [300, 124], [110, 124], [110, 150], { right: true, pen: 'e' })], alt: 'その線に垂直な線を引く' },
            { add: [eqs('d1', [190, 36], [190, 124], 1, 'b'), eqs('d2', [260, 36], [260, 124], 1, 'b')], alt: '2本の直線の間は、どこも同じ長さ' },
          ],
          '直線',
        ),
        ms: 1000,
      },
    ],
  );
}
/** ひし形の向かい合う辺は平行 */
export function rhomb(): Why {
  const A: P2 = [70, 34],
    B: P2 = [204, 34],
    P = polar(A, 134, 48),
    Q: P2 = [P[0] + 134, P[1]];
  return why(
    'なぜ、ひし形で平行線がかけるの？',
    '4つの辺が等しい四角形は **ひし形**。ひし形の **向かい合う辺は、平行** になっている。',
    [
      {
        play: reel(
          H,
          [ln('l', [16, 34], [327, 34]), pt('', P, { id: 'p' })],
          [
            { add: [eqs('e1', A, B, 1, 'a'), eqs('e2', A, P, 1, 'a'), eqs('e3', P, Q, 1, 'a'), eqs('e4', B, Q, 1, 'a'), area('t', [A, B, Q, P], 'a')], alt: '4つの辺が等しいひし形' },
            { add: [ln('m', [16, P[1]], [327, P[1]], { pen: 'e', w: 2.8, role: 'mark' })], alt: '上の辺をのばすと、下の直線と平行' },
          ],
          '直線と点',
        ),
        ms: 1000,
      },
    ],
  );
}
/** 円の交わりと線対称 */
export function twoCirc(a: string, b: string, same: boolean): Why {
  return why(
    'なぜ、左右がぴったり重なるの？',
    same ? '4つの辺は、どれも同じ大きさの円の半径。だから **ひし形** で、2本の対角線のどちらで折っても重なる。' : `${M(`${a}P=${a}Q`)}、${M(`${b}P=${b}Q`)}。同じ円の半径だから、直線 ${M(a + b)} で **折ると重なる**。`,
    [
      {
        play: ((): ReturnType<typeof reel> => {
          const A: P2 = [84, 84],
            B: P2 = [same ? 224 : 250, 84],
            [P, Q] = circleCircle(A, same ? 88 : 78, B, same ? 88 : 116);
          return reel(
            H,
            [ln('ab', A, B, { pen: 'g' }), pt(a, A, { dir: 180 }), pt(b, B, { dir: 0 }), pt('P', P, { dir: 90 }), pt('Q', Q, { dir: 270 })],
            [
              { add: [eqs('e1', A, P, 1, 'a'), eqs('e2', A, Q, 1, 'a'), eqs('e3', B, P, same ? 1 : 2, same ? 'a' : 'b'), eqs('e4', B, Q, same ? 1 : 2, same ? 'a' : 'b')], alt: '半径どうしは等しい' },
              { add: [area('t', [A, P, B], 'c', { fill: 0.25 })], alt: '上の三角形に色をつける' },
              { add: [area('t', [A, Q, B], 'c', { fill: 0.25 })], alt: '折ると、下の三角形に重なる' },
            ],
            '2つの円の中心と交点',
          );
        })(),
        note: '折り目の線を、**対称の軸** という',
        ms: 1000,
      },
    ],
    '点を中心に回して重なる「点対称」と、まちがえないようにしよう。',
  );
}
/** 折り目は、垂直二等分線 */
export function fold(a: string, b: string): Why {
  const A: P2 = [96, 84],
    B: P2 = [247, 84];
  const p: P2[] = [
    [171, 150],
    [70, 150],
    [70, 18],
    [171, 18],
  ];
  const q = p.map((x): P2 => [342 - x[0], x[1]]);
  return why(
    'なぜ、折り目が垂直二等分線なの？',
    `折って重なる点どうしは、折り目について **線対称**。だから、折り目は ${M(a)} と ${M(b)} から等しいきょりにある。`,
    [
      {
        play: reel(
          H,
          [area('r', q, 'g', { fill: 0.1, line: true }), area('l', p, 'a', { fill: 0.2, line: true }), pt(a, A, { dir: 180, pen: 'a' }), pt(b, B, { dir: 0 }), ln('f', [171, 158], [171, 10], { pen: 'e', w: 2.6, dash: true, role: 'mark' })],
          [
            { add: [eqs('d1', A, [171, 84], 1, 'c'), eqs('d2', [171, 84], B, 1, 'c'), an('r', B, [171, 84], [171, 150], { right: true, pen: 'e' })], alt: '2つの点は、折り目から同じきょり' },
            { add: [area('l', q, 'a', { fill: 0.24, line: true }), pt('', B, { id: a, pen: 'a', r: 5 })], alt: '折ると、2つの点が重なる' },
          ],
          '紙と、折り目の線',
        ),
        note: '折り目から左右の点までの長さは等しく、折り目と垂直',
        ms: 1200,
      },
    ],
  );
}
/** 辺を辺に重ねる折り目は、角の二等分線 */
export function foldSide(o: string): Why {
  const O: P2 = [60, 26],
    X: P2 = polar(O, 230, 0),
    Z = polar(O, 125, 78),
    E = polar(O, 190, 39);
  return why(
    'なぜ、折り目が角の二等分線なの？',
    `辺が辺に重なるとき、折り目の両がわの角も重なる。重なる角は等しいから、折り目は **角を半分** に分ける。`,
    [
      {
        play: reel(
          H,
          [ln('x', O, X, { w: 2.6 }), ln('z', O, Z, { pen: 'a', w: 2.6 }), pt(o, O, { dir: 200 }), ln('f', O, E, { pen: 'e', w: 2.6, dash: true, role: 'mark' }), area('t', [O, Z, E], 'a', { fill: 0.22 })],
          [
            { add: [an('p', Z, O, E, { pen: 'c', r: 30 }), an('q', E, O, X, { pen: 'c', r: 30 })], alt: '折り目の両がわの角' },
            { add: [area('t', [O, polar(O, 125, 0), E], 'a', { fill: 0.22 }), ln('z', O, polar(O, 125, 0), { pen: 'a', w: 3.4, role: 'mark' })], alt: '折ると、辺が辺に重なる' },
          ],
          '角と、折り目の線',
        ),
        ms: 1200,
      },
    ],
    '折り目を、向かいの辺の「まん中」を通る線だと思いこまないようにしよう。',
  );
}
/** 最短の道：折り返す */
export function mirror(a: string, b: string): Why {
  const l = 74,
    A: P2 = [58, 140],
    A2: P2 = [58, 8],
    B: P2 = [292, 118];
  const X = 58 + (234 * (l - 8)) / (118 - 8);
  const f = (x: number, last?: boolean): { add: It[][]; alt: string } => ({
    add: [ln('ap', A, [x, l], { pen: 'b', w: 2.6, role: 'mark' }), ln('mp', A2, [x, l], { pen: 'b', w: 2.6, dash: true, role: 'mark' }), ln('pb', [x, l], B, { pen: last ? 'e' : 'c', w: 2.6, role: 'mark' }), pt('', [x, l], { id: 'P', pen: 'e', r: 4.6 })],
    alt: last ? 'まっすぐになったとき、いちばん短い' : '折れまがっていると遠回り',
  });
  return why(
    'なぜ、折り返した点と結ぶの？',
    `${M(a)} を直線で折り返した ${M(`${a}′`)} をとると、${M(`${a}P=${a}′P`)}。**折れた道が、${M(`${a}′`)} から ${M(b)} への道** に変わる。`,
    [
      {
        play: reel(
          H,
          [ln('l', [12, l], [331, l]), pt(a, A, { dir: 90 }), pt(b, B, { dir: 90 }), pt(`${a}′`, A2, { dir: 0, id: 'A2', pen: 'b' }), ...f(90).add],
          [f(150), f(270), f(X, true)],
          '直線と、その上がわの2点。下に、折り返した点',
        ),
        note: `${M(`${a}′`)} から ${M(b)} まで、**まっすぐ** になったときが、いちばん短い`,
        ms: 1000,
      },
      { lines: [eq(`${a}P+P${b}`, `${a}′P+P${b}`), ctr(`"これがいちばん短いのは"`), ctr(`${a}′${b}" が一直線のとき"`)], note: '2点を結ぶ線のうち、いちばん短いのは、まっすぐな線分' },
    ],
    `${M(a)} と ${M(b)} の垂直二等分線を使うと、「2点から等しいきょり」の点になってしまう。いちばん短い道の点とは、かぎらないよ。`,
  );
}
/** 回転の中心 */
export function spin(): Why {
  const O: P2 = [171, 30],
    a = 150,
    b = 62;
  const A = (d: number): P2 => polar(O, 108, d);
  return why(
    'なぜ、垂直二等分線で中心が分かるの？',
    '回転の中心から見ると、もとの点と、移った点は **同じきょり**。だから中心は、その2点の垂直二等分線の上にある。',
    [
      {
        play: reel(
          H,
          [pt('O', O, { dir: 270 }), pt('A', A(a), { dir: 180, pen: 'a' }), eqs('oa', O, A(a), 1, 'b')],
          [
            { add: [arcIt('w', O, 108, b, a, { pen: 'g', dash: true, role: 'mark' }), pt('A′', A(b), { dir: 0, id: 'A2', pen: 'c' }), eqs('ob', O, A(b), 1, 'b')], alt: '中心のまわりに回る。きょりは変わらない' },
            { add: [ln('s', A(a), A(b), { pen: 'g', role: 'mark' }), ln('p', O, polar(O, 134, (a + b) / 2), { pen: 'e', w: 2.6, role: 'mark' })], alt: '2点を結ぶ線分の垂直二等分線は、中心を通る' },
          ],
          '回転の中心と点',
        ),
        ms: 1100,
      },
    ],
  );
}
/** 中心は、接点での垂線の上 */
export function onRadius(): Why {
  const P: P2 = [171, 24];
  const f = (r: number): { add: It[][]; alt: string } => ({
    add: [cir('c', [171, 24 + r], r, { pen: 'a', role: 'mark' }), ln('r', P, [171, 24 + r], { pen: 'b', w: 2.4, role: 'mark' }), pt('', [171, 24 + r], { id: 'o', pen: 'b' })],
    alt: '同じ点で直線に接する円の中心は、いつも垂線の上にある',
  });
  return why(
    'なぜ、接点で垂線をかくの？',
    '接線は、接点を通る半径に **垂直**。だから、円の中心は、**接点を通る垂線の上** のどこかにある。',
    [{ play: reel(H, [ln('l', [14, 24], [329, 24]), pt('P', P, { dir: 270 }), ln('v', [171, 10], [171, 158], { pen: 'g', dash: true }), ...f(22).add], [f(40), f(62)], '直線と、接点を通る垂線'), note: '点 $P$ で直線に接する円は、いくつもある。どの円の中心も、同じ垂線の上', ms: 900 }],
  );
}
/** 三角形の面積を半分に */
export function halfArea(): Why {
  const B: P2 = [40, 30],
    C: P2 = [300, 30],
    A: P2 = [120, 140],
    m = mid(B, C);
  return why(
    'なぜ、中点を通ると面積が半分なの？',
    '2つの三角形は、**底辺が同じ長さで、高さも同じ**。だから面積が等しい。',
    [
      {
        play: reel(
          H,
          [area('t', [A, B, C], 'g', { line: true }), pt('A', A, { dir: 90 })],
          [
            { add: [eqs('b1', B, m, 1, 'a'), eqs('b2', m, C, 1, 'a'), ln('m', A, m, { pen: 'e', w: 2.6, role: 'mark' })], alt: '底辺のまん中と頂点を結ぶ' },
            { add: [area('l', [A, B, m], 'a', { fill: 0.22 }), area('r', [A, m, C], 'b', { fill: 0.22 }), ln('h', A, [120, 30], { pen: 'c', dash: true, role: 'mark' }), by('h', A, [120, 30], '"高さ"', { pen: 'c' })], alt: '高さは共通で、底辺が等しい' },
          ],
          '三角形',
        ),
        ms: 1000,
      },
    ],
  );
}
export { still };

/* ---- どの作図にも使う、小さな「なぜ？」 ---- */

/** 円の上の点は、中心から同じきょり */
export function radius(c: string, title: string = 'なぜ、コンパスで弧をかくの？', tail?: string): Why {
  const O: P2 = [171, 84];
  const f = (d: number): { add: It[][]; alt: string } => ({ add: [ln('r', O, polar(O, 66, d), { pen: 'b', w: 2.6, role: 'mark' }), pt('', polar(O, 66, d), { id: 'x', pen: 'e', r: 4.6 })], alt: '円の上の点は、どこも中心から同じきょり' });
  return why(
    title,
    tail ? `1つの円の上の点は、どこも中心 ${M(c)} から **同じきょり**（半径）。${tail}` : `1つの弧の上の点は、どこも中心 ${M(c)} から **同じきょり**。だから、弧をかけば、同じ長さの所がぜんぶ見つかる。`,
    [{ play: reel(H, [cir('c', O, 66, { pen: 'a' }), pt(c, O, { dir: 230 }), ...f(20).add], [f(80), f(150), f(215)], '円と、その半径'), note: '赤い点をどこへ動かしても、だいだいの線の長さは変わらない', ms: 800 }],
  );
}
/** つづけて長さをとる */
export function chainLen(back: boolean): Why {
  const O: P2 = [40, 60],
    P: P2 = [200, 60],
    Q: P2 = [back ? 120 : 290, 60];
  return why(
    back ? 'なぜ、もどる向きにとるの？' : 'なぜ、できた点から続けてとるの？',
    back ? 'ひき算は、「長さを **けずる**」こと。だから、とった線分のはしから、もどる向きにとる。' : 'たし算は、「長さを **つなげる**」こと。すきまも重なりもなく、つづきにとる。',
    [
      {
        play: reel(
          120,
          [ln('l', [24, 60], [322, 60]), pt('O', O, { dir: 250 })],
          [
            { add: [eqs('a', O, P, 1, 'a'), pt('P', P, { dir: back ? 290 : 270 })], alt: '1つめの長さをとる' },
            { add: [eqs('b', P, Q, 2, 'b', back ? { w: 5 } : {}), pt('Q', Q, { dir: back ? 90 : 270 })], alt: back ? 'もどる向きに、2つめの長さをとる' : 'つづけて、2つめの長さをとる' },
            { add: [ln('s', [O[0], 80], [Q[0], 80], { pen: 'e', w: 3, role: 'mark' })], alt: back ? 'のこった長さ' : '合わせた長さ' },
          ],
          '直線と、はじめの点',
        ),
        note: back ? '#e{赤} が、ひいた残りの長さ' : '#e{赤} が、合わせた長さ',
        ms: 900,
      },
    ],
  );
}
/** 3つの長さが決まると、三角形は1つに決まる */
export function sss(): Why {
  const B: P2 = [90, 30],
    C: P2 = [250, 30],
    A = circleCircle(B, 120, C, 100)[0];
  return why(
    'なぜ、2つの弧の交点が頂点なの？',
    '1つめの弧の上なら、1つめの長さがぴったり。2つめの弧の上なら、2つめの長さもぴったり。**交点なら、両方** ぴったり。',
    [
      {
        play: reel(
          H,
          [ln('bc', B, C), pt('', B, { id: 'b' }), pt('', C, { id: 'c' })],
          [
            { add: [arcIt('w1', B, 120, 20, 88, { pen: 'b', role: 'mark' })], alt: '左の点から、1つめの長さの弧' },
            { add: [arcIt('w2', C, 100, 88, 160, { pen: 'c', role: 'mark' })], alt: '右の点から、2つめの長さの弧' },
            { add: [pt('', A, { id: 'a', pen: 'e', r: 5 }), eqs('e1', B, A, 2, 'b'), eqs('e2', C, A, 3, 'c')], alt: '交点は、両方の長さに合う' },
          ],
          '底辺',
        ),
        note: '3つの辺の長さが決まると、三角形の形は1つに決まる',
        ms: 900,
      },
    ],
  );
}
/** 90° を半分にして8等分 */
export function eight(): Why {
  const O: P2 = [171, 84],
    p = (d: number): P2 => polar(O, 66, d);
  return why(
    'なぜ、二等分をくり返すの？',
    '1まわりは $360°$。$90°$ が4つ、それを半分にした $45°$ なら8つで、ちょうど1まわりになる。',
    [
      {
        play: reel(
          H,
          [cir('c', O, 66), pt('', O, { id: 'o' })],
          [
            { add: [ln('a', p(0), p(180), { pen: 'a', role: 'mark' }), ln('b', p(90), p(270), { pen: 'a', role: 'mark' }), an('k', p(0), O, p(90), { v: '90°', pen: 'a' })], alt: '90度ずつ4つに分ける' },
            { hide: ['gk', 'tk'], add: [ln('d', p(45), p(225), { pen: 'b', role: 'mark' }), ln('e', p(135), p(315), { pen: 'b', role: 'mark' }), an('m', p(0), O, p(45), { v: '45°', pen: 'b' })], alt: '半分にして、45度ずつ8つに分ける' },
          ],
          '円と中心',
        ),
        ms: 1100,
      },
    ],
  );
}
/** 正方形になるわけ */
export function squareWhy(): Why {
  const A: P2 = [110, 30],
    s = 110,
    q = (k: number): P2[] => [A, [A[0] + s, A[1]], [A[0] + s + s * Math.cos(k), A[1] + s * Math.sin(k)], [A[0] + s * Math.cos(k), A[1] + s * Math.sin(k)]];
  const f = (deg: number, v?: string): { add: It[][]; alt: string } => {
    const p = q((deg * Math.PI) / 180);
    return { add: [area('t', p, deg === 90 ? 'e' : 'a', { line: true, fill: 0.16 }), an('k', p[1], A, p[3], deg === 90 ? { right: true, pen: 'e' } : { pen: 'a', v })], alt: deg === 90 ? '角が90度なら正方形' : '4つの辺が等しくても、角が90度でなければひし形' };
  };
  return why('なぜ、直角も作図するの？', '4つの辺が等しいだけだと、**つぶれたひし形** かもしれない。1つの角を $90°$ にすると、正方形に決まる。', [
    { play: reel(H, f(50, '50°').add, [f(70, '70°'), { hide: ['tk'], ...f(90) }], '4つの辺が等しい四角形'), note: '辺の長さは、ずっと同じ。角だけが変わっている', ms: 1000 },
  ]);
}
/** 2つの条件 → 2本の線の交点 */
export function bothLines(): Why {
  const X: P2 = [171, 84];
  return why(
    'なぜ、2本の線の交点なの？',
    '1つの条件に合う点は、**線の上にずらっと** ならぶ。両方の条件に合うのは、**2本の線が重なる所**、つまり交点だけ。',
    [
      {
        play: reel(
          H,
          [ln('a', [40, 30], [302, 138], { pen: 'a', w: 2.6 })],
          [
            { add: [pt('', [80, 46.5], { id: 'a1', pen: 'a' }), pt('', [125, 65], { id: 'a2', pen: 'a' }), pt('', [230, 108.3], { id: 'a3', pen: 'a' })], alt: '1つめの条件に合う点は、1本の線の上にたくさんある' },
            { add: [ln('b', [90, 150], [252, 18], { pen: 'c', w: 2.6, role: 'mark' }), pt('', [120, 125.6], { id: 'b1', pen: 'c' }), pt('', [215, 48.1], { id: 'b2', pen: 'c' })], alt: '2つめの条件に合う点も、べつの線の上にたくさんある' },
            { add: [pt('', X, { id: 'x', pen: 'e', r: 6 })], alt: '両方に合う点は、交点だけ' },
          ],
          '1つめの条件の線',
        ),
        note: '#a{青}：①に合う点。　#c{緑}：②に合う点。　#e{赤}：両方に合う点',
        ms: 900,
      },
    ],
    '片方の条件だけで、点を決めてしまわないようにしよう。',
  );
}
/** 2点を結ぶいちばん短い線 */
export function straight(): Why {
  const A: P2 = [50, 40],
    B: P2 = [290, 110];
  const f = (x: P2): { add: It[][]; alt: string } => ({ add: [ln('p', A, x, { pen: 'e', w: 2.8, role: 'mark' }), ln('q', x, B, { pen: 'e', w: 2.8, role: 'mark' }), pt('', x, { id: 'x', pen: 'e' })], alt: '2点を結ぶ道' });
  return why('なぜ、まっすぐ結ぶといちばん短いの？', '2点を結ぶ線は、いくらでもある。その中で、いちばん短いのは、**まっすぐな線分**。', [
    { play: reel(150, [pt('', A, { id: 'A' }), pt('', B, { id: 'B' }), ...f([120, 130]).add], [f([190, 24]), f([150, 100]), f([170, 75])], '折れまがった道'), note: '折れまがった道の角を、のばしていくと、道は短くなる。まっすぐになったときが最短', ms: 900 },
    { text: 'ひもの両はしを引っぱると、ぴんとまっすぐになる。それが、いちばん短い形だよ。' },
  ]);
}
/** 折り目の両がわ */
export function bothSides(): Why {
  const c: P2 = [171, 84];
  const f = (y: number): { add: It[][]; alt: string } => ({ add: [eqs('a', [80, y], [171, y], 1, 'c'), eqs('b', [171, y], [262, y], 1, 'c'), an('r', [262, y], [171, y], [171, 160], { right: true, pen: 'e' }), pt('', [80, y], { id: 'p', pen: 'a' }), pt('', [262, y], { id: 'q', pen: 'a' })], alt: '重なる2点は、折り目から同じきょり' });
  return why(
    '折り目と重なる点は、どんな関係？',
    '重なる2つの点を結ぶと、折り目と **垂直** に交わり、折り目までの長さは **同じ** になる。',
    [{ play: reel(H, [ln('f', [c[0], 160], [c[0], 8], { pen: 'e', w: 2.6, dash: true }), ...f(130).add], [f(84), f(36)], '折り目の線と、重なる2点'), note: '紙のどこにある点でも、同じことがいえる', ms: 900 }],
  );
}
/** 2本の接線の図は、折ると重なる */
export function tanFold(): Why {
  const O: P2 = [92, 84],
    r = 52,
    P: P2 = [262, 84],
    al = (Math.asin(r / 170) * 180) / Math.PI,
    A = polar(O, r, 90 - al),
    B = polar(O, r, al - 90);
  return why(
    'なぜ、角が半分ずつなの？',
    '$OA$ と $OB$ は半径で等しく、$A$、$B$ の角はどちらも $90°$。だから、直線 $OP$ で **折ると、ぴったり重なる**。',
    [
      {
        play: reel(
          H,
          [cir('c', O, r), ln('pa', P, A), ln('pb', P, B), ln('oa', O, A, { pen: 'b' }), ln('ob', O, B, { pen: 'b' }), ln('op', O, P, { pen: 'c' }), pt('O', O, { dir: 180 }), pt('P', P, { dir: 0 }), pt('A', A, { dir: 90 }), pt('B', B, { dir: 270 })],
          [
            { add: [area('t', [O, A, P], 'a', { fill: 0.25 })], alt: '上の三角形に色をつける' },
            { add: [area('t', [O, B, P], 'a', { fill: 0.25 })], alt: '折ると、下の三角形に重なる' },
          ],
          '円と2本の接線',
        ),
        note: '重なる角どうしは等しい。だから $PA=PB$ にもなる',
        ms: 1100,
      },
    ],
  );
}
/** 三角形・四角形の角の和 */
export function sum180(): Why {
  const A: P2 = [110, 140],
    B: P2 = [60, 34],
    C: P2 = [290, 34];
  return why('三角形の角の和は、何度だった？', '小学校で習ったとおり、三角形の3つの角をたすと **$180°$**。', [
    { fig: still(H, [area('t', [A, B, C], 'g', { line: true }), an('a', B, A, C, { pen: 'a' }), an('b', C, B, A, { pen: 'b' }), an('c', A, C, B, { pen: 'c' })], '三角形の3つの角'), note: '3つの角を切ってならべると、一直線（$180°$）になる' },
    { text: '1つの角が $90°$ なら、残りの2つの角の和は $180°-90°=90°$。' },
  ]);
}
export function sum360(): Why {
  const p: P2[] = [
    [60, 60],
    [120, 146],
    [290, 84],
    [150, 22],
  ];
  return why('四角形の角の和は、何度だった？', '四角形は、対角線で **2つの三角形** に分けられる。だから、角の和は $180°×2=360°$。', [
    { play: reel(H, [area('t', p, 'g', { line: true })], [{ add: [area('a', [p[0], p[1], p[2]], 'a', { fill: 0.22 }), area('b', [p[0], p[2], p[3]], 'b', { fill: 0.22 }), ln('d', p[0], p[2], { pen: 'e', role: 'mark' })], alt: '対角線で2つの三角形に分ける' }], '四角形'), ms: 1000 },
    { text: '$A$ と $B$ の角が $90°$ ずつだから、残りの2つの角の和は $360°-180°=180°$。' },
  ]);
}
/** 同じ角でも、つくり方は1つではない */
export function twoWays(): Why {
  const O: P2 = [171, 24];
  const r = (d: number): P2 => polar(O, 122, d);
  const l = (d: number, pen: 'a' | 'b' | 'e'): It[] => ln(`r${d}`, O, r(d), { pen, w: 2.4, role: 'mark' });
  return why('つくり方は、1つだけなの？', '同じ角でも、**いろいろなつくり方** がある。60° と 90° と二等分を、どう組み合わせても、正しく計算が合えばよい。', [
    {
      play: reel(
        H,
        [ln('base', [18, 24], [325, 24]), pt('', O, { id: 'o' })],
        [
          { add: [l(60, 'a'), an('a', r(0), O, r(60), { pen: 'a', v: '60°', r: 30 }), l(30, 'e')], alt: '30度は、60度の半分' },
          { hide: ['r60', 'ga', 'ta'], add: [l(90, 'b'), an('b', r(30), O, r(90), { pen: 'b', v: '60°', r: 30 })], alt: '30度は、90度から60度をひいてもできる' },
        ],
        '直線と、その上の点',
      ),
      note: '例：$30°$ は、$60°÷2$ でも、$90°-60°$ でもつくれる',
      ms: 1100,
    },
    { text: '手の数が少ないほうが、ずれにくくて、きれいにかける。' },
  ]);
}
/** 2等分を2回で、4等分 */
export function quarterWhy(): Why {
  const A: P2 = [51, 84],
    B: P2 = [291, 84];
  const at = (k: number): P2 => lerpP(A, B, k / 4);
  const cutAt = (k: number, pen: 'a' | 'e'): It[] => ln(`c${k}`, [at(k)[0], 66], [at(k)[0], 102], { pen, w: 2.6, role: 'mark' });
  return why('なぜ、半分を2回で4等分になるの？', '半分にすると2つ。その1つずつを、また半分にすると、$2×2=4$（つ）。どれも同じ長さになる。', [
    {
      play: reel(
        H,
        [ln('ab', A, B), pt('A', A, { dir: 180 }), pt('B', B, { dir: 0 })],
        [
          { add: [cutAt(2, 'a'), eqs('h1', at(0), at(2), 2, 'a'), eqs('h2', at(2), at(4), 2, 'a')], alt: '半分にすると、同じ長さが2つ' },
          { hide: ['h1', 'h2'], add: [cutAt(1, 'e'), cutAt(3, 'e'), ...[0, 1, 2, 3].map((k) => eqs(`q${k}`, at(k), at(k + 1), 1, 'e'))], alt: 'それぞれを半分にすると、同じ長さが4つ' },
        ],
        '線分AB',
      ),
      note: '1つ分は、もとの長さの4分の1',
      ms: 1000,
    },
    { text: 'もう1回くり返すと、8等分もできる。' },
  ]);
}
/** 重なる点が1組わかれば、軸は1つに決まる */
export function oneAxis(): Why {
  const A: P2 = [96, 74],
    B: P2 = [246, 74],
    m: P2 = [171, 74];
  const f = (c: P2, d: number, ok: boolean): { add: It[][]; hide?: string[]; alt: string } => {
    const p = polar(c, 66, d),
      q = polar(c, 66, d + 180),
      z = reflect(A, p, q);
    return { add: [ln('ax', p, q, { pen: ok ? 'e' : 'g', w: 2.6, dash: !ok, role: 'mark' }), ln('mv', A, z, { pen: ok ? 'c' : 'g', dash: true, role: 'mark' }), pt('', z, { id: 'z', pen: ok ? 'e' : 'b', r: 5 })], alt: ok ? 'まん中を通る垂直な線で折ると、A は A′ に重なる' : 'この線で折ると、A は A′ に重ならない' };
  };
  return why('なぜ、1組の点だけで軸が決まるの？', '$A$ が $A′$ に **ぴったり重なる** 折り方は、1つしかないから。その折り目が、線分 $AA′$ の垂直二等分線。', [
    {
      play: reel(H, [pt('A', A, { dir: 180 }), pt('A′', B, { dir: 0, id: 'A2' })], [f(m, 68, false), f([140, 74], 90, false), f(m, 90, true)], '点A と A′'),
      note: '灰色の線で折ると、$A$ は #b{だいだいの点} へ動く。**まん中を通る、垂直な線** のときだけ、$A′$ に重なる',
      ms: 1100,
    },
  ]);
}
