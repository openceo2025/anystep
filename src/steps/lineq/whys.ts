/* 「なぜ？」の説明。いくつかの型で同じものを使う。どれも、その問題の数で説明する。 */
import { Q, qabs, qdiv, qneg, qsub, type Rat } from '../../core/rational.ts';
import { stairsOn } from '../../figure/funcfig.ts';
import { dotp, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { calc0, ctr, eq } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { Cvs, alt, axPen, axisHot, cross, ln, lnMx, pMxy, pPen, pt, slopeAt, xy, yAt, type Ln, type Pt } from './base.ts';

const H = 214;
const f = (l: Ln) => (x: number): number => qnum(l.a) * x + qnum(l.b);

/** 傾きだけでは、直線は1本に決まらない。だから b を残す */
export function whyForm(a: Rat, p: Pt, word: string = '傾き'): Why {
  const l = slopeAt(a, p),
    C = new Cvs({ pts: { P: { p } }, lines: { f: l }, h: H });
  const s1 = C.scene(C.parallels(a, l.b), `傾きが ${alt(nMx(a))} の、平行な直線が何本もある`),
    s2 = C.scene([...C.parallels(a, l.b), ...C.dot('P', { hot: true })], `平行な直線と、点 ${alt(pMxy(p))}`),
    s3 = C.scene([...C.parallels(a, l.b), ...C.line('f'), ...C.dot('P')], `点 ${alt(pMxy(p))} を通るのは、1本だけ`);
  return why(
    'なぜ、b を残しておくの？',
    `直線の式は、いつも $y=ax+b$ の形。${word === '傾き' ? '' : `一次関数では、${word}は $a$ と同じ数。`}$a$ は決まったけれど、**高さを決める** $b$ が、まだ分からない。`,
    [{ play: [s1, s2, s3], note: `傾きが $${nMx(a)}$ の直線は、何本もある。点 $${pMxy(p)}$ を通るのは、このうち1本だけ`, ms: 1100 }],
    p[0].n ? `$${nMx(p[1])}$ は、$x=${nMx(p[0])}$ のときの $y$。切片（$x=0$ のときの $y$）とは、ちがう数だよ。` : undefined,
  );
}
/** 点の座標を代入してよいわけ */
export function whySub(p: Pt): Why {
  const l = ln(2, 1),
    ps = [0, 1, 2].map((x) => pt(x, 2 * x + 1));
  const C = new Cvs({ pts: Object.fromEntries(ps.map((q, i) => [`p${i}`, { p: q, pen: 'e' as const }])), lines: { f: l }, h: H, leastY: 7 });
  const one = (i: number): Scene =>
    C.scene([...C.line('f', { name: 'y=2x+1' }), ...ps.flatMap((_, j) => (j <= i ? C.dot(`p${j}`, { hot: i === j }) : []))], `y＝2x＋1 の直線の上の点 ${alt(pMxy(ps[i]))}`);
  return why(
    'なぜ、点の座標を入れていいの？',
    '直線は、**式に合う点をぜんぶ集めたもの**。だから、直線が通る点の $x$ と $y$ は、かならず式に合う。',
    [
      { play: [one(0), one(1), one(2)], note: 'たとえば $y=2x+1$ の直線。どの点も $1=2×0+1$、$3=2×1+1$、$5=2×2+1$ と、式に合っている', ms: 1000 },
      { lines: [ctr(`"点"${pPen(p)}"を通る"`), ctr(`x=#b{${nMx(p[0])}}" のとき "y=#c{${nMx(p[1])}}`)], note: 'この2つは、同じ意味。だから、式の $x$ と $y$ に、そのまま入れられる' },
    ],
    '先に書いてあるのが $x$ 座標、あとが $y$ 座標。逆に入れないように。',
  );
}
/** 切片だけでは決まらない */
export function whyFan(b0: Rat, p: Pt, l: Ln): Why {
  const O = pt(0, b0),
    C = new Cvs({ pts: { B: { p: O, pen: 'd' }, P: { p } }, lines: { f: l }, h: H });
  return why(
    'なぜ、a を残しておくの？',
    `切片が $${nMx(b0)}$ だと、$y$ 軸の $${nMx(b0)}$ の所を通ることは分かる。でも、**かたむき** $a$ は、まだ分からない。`,
    [
      {
        play: [C.scene([...C.fan(O, l.a), ...C.dot('B')], `点 ${alt(pMxy(O))} を通る直線が何本もある`), C.scene([...C.fan(O, l.a), ...C.dot('B'), ...C.line('f'), ...C.dot('P', { hot: true })], `点 ${alt(pMxy(p))} も通るのは、1本だけ`)],
        note: `切片が $${nMx(b0)}$ の直線は、何本もある。点 $${pMxy(p)}$ も通るのは、1本だけ`,
        ms: 1100,
      },
    ],
    '切片は、$x$ の前ではなく、うしろの数。$a$ と $b$ の場所を、入れかえないように。',
  );
}
/** 傾き＝y の増加量 ÷ x の増加量 のわけ */
export function whySlope(p: Pt, q: Pt): Why {
  const l = slopeAt(qdiv(qsub(q[1], p[1]), qsub(q[0], p[0])), p),
    dx = qsub(q[0], p[0]),
    dy = qsub(q[1], p[1]);
  const n = dx.d === 1 && dx.n <= 8 && p[0].d === 1 ? dx.n : 0;
  const C = new Cvs({ pts: { A: { p }, B: { p: q } }, lines: { f: l }, stairs: { s: { from: p, to: q } }, h: H });
  const big = C.scene([...C.line('f', { o: 0.5 }), ...C.stair('s'), ...C.dot('A'), ...C.dot('B')], `右へ ${alt(nMx(dx))} 進むと、${dy.n < 0 ? '下' : '上'}へ ${alt(nMx(qabs(dy)))}`);
  const xs = Array.from({ length: n + 1 }, (_, i) => qnum(p[0]) + i);
  const small = n > 1 ? C.scene([...C.line('f', { o: 0.5 }), ...stairsOn(C.g, 'm', f(l), xs, { tx: () => undefined, ty: (i) => (i === n - 1 ? sMx(l.a) : undefined) }), ...C.dot('A', { t: false }), ...C.dot('B', { t: false })], `同じ所を、右へ 1 ずつの階段に分けた図。1段の高さは ${alt(nMx(l.a))}`) : null;
  return why(
    'なぜ、y の増加量が上なの？',
    '傾きは「$x$ が $1$ 増えると、$y$ がどれだけ増えるか」。だから、**$y$ の増加量を、$x$ の増加量でわる**。',
    [
      small ? { play: [big, small], note: `右へ $${nMx(dx)}$ 進む間に $${sMx(dy)}$。$${nMx(dx)}$ 等分すると、右へ $1$ のとき $${sMx(l.a)}$`, ms: 1300 } : { fig: big, note: `右へ $${nMx(dx)}$ 進む間に、$y$ は $${sMx(dy)}$ だけ変わる` },
      { lines: [calc0('"傾き"=[#c{yの増加量}/#b{xの増加量}]')], note: '1人分を求めるわり算と同じ考え方。「$x$ 1つ分の $y$」を求めている' },
    ],
    'ひく順番は、$x$ も $y$ も**同じ点から**。片方だけ逆にすると、符号が反対になる。',
  );
}
/** 平行なら傾きが同じわけ */
export function whyPar(m: Ln, p: Pt): Why {
  const l = slopeAt(m.a, p),
    d = Q(m.a.d),
    n = Q(m.a.n);
  const B0 = pt(0, m.b),
    B1: Pt = [d, yAt(m, d)],
    A1: Pt = [d, yAt(l, d)];
  const C = new Cvs({ see: [xy(B0), xy(B1), xy(pt(0, l.b)), xy(A1)], lines: { m, f: l }, stairs: { s: { from: B0, to: B1 }, t: { from: pt(0, l.b), to: A1 } }, h: H });
  /* 階段そのものを、上下にすべらせる（id を同じにする） */
  const moved = C.stair('t').map((e) => ({ ...e, id: e.id.replace(/^t/, 's') }));
  return why(
    'なぜ、平行だと傾きが同じなの？',
    '平行な直線は、**上下にずらすと、ぴったり重なる**。かたむきぐあいが同じだから、傾きも同じ。',
    [
      {
        play: [C.scene([...C.line('m', { pen: 'g' }), ...C.stair('s')], `${alt(lnMx(m))} の直線と、階段`), C.scene([...C.line('m', { pen: 'g' }), ...C.line('f'), ...moved], '階段をそのままずらすと、平行な直線にも、ぴったり合う')],
        note: `右へ $${nMx(d)}$ 進むと $${sMx(n)}$。同じ階段が、どちらの直線にも合う`,
        ms: 1500,
      },
    ],
    'ちがうのは、高さを決める切片だけ。切片まで同じにすると、同じ直線になってしまう。',
  );
}
/** 方程式のグラフが直線になるわけ。l は、その方程式を y＝… の形になおした直線 */
export function whyDots(s: string, l: Ln): Why {
  const st = l.a.d;
  const base = xy(pt(0, l.b));
  const C = new Cvs({ see: [base, [2 * st, f(l)(2 * st)], [-st, f(l)(-st)]], lines: { f: l }, h: H });
  const dots = (k: number): Scene => {
    const out: El[] = [];
    for (let i = Math.ceil(C.g.x0 * k); i <= C.g.x1 * k; i++) {
      const x = i / k,
        y = f(l)(x);
      if (y >= C.g.y0 && y <= C.g.y1) out.push(dotp(`d${i / k}`, [x, y], { pen: 'a', r: k === 1 ? 4.6 : 3.4 }));
    }
    return C.scene(out, `${alt(s)} に合う点を、x が ${k === 1 ? '1' : `${k}分の1`} ごとにとった図`);
  };
  return why(
    'なぜ、方程式のグラフが直線なの？',
    '方程式のグラフは、**式に合う $(x," "y)$ の点を、ぜんぶ集めたもの**。$y=ax+b$ の形になおせるので、一次関数と同じ直線になる。',
    [
      { play: [dots(1), dots(2), dots(4), C.scene(C.line('f'), `${alt(s)} のグラフの直線`)], note: `$${s}$ に合う点を、たくさんとっていくと、すきまがうまって1本の直線になる`, ms: 900 },
      { lines: [ctr(s), ctr(`y=${l.a.n ? axPen(l.a) : ''}${l.b.n ? `#d{${l.a.n ? sMx(l.b) : nMx(l.b)}}` : ''}`)], note: '書き方はちがっても、合う点は同じ。だから、グラフも同じ' },
    ],
  );
}
/** x＝h が、たての線になるわけ */
export function whyVert(h: Rat): Why {
  const ys = [-3, -1, 0, 2, 4],
    C = new Cvs({ pts: Object.fromEntries(ys.map((y, i) => [`p${i}`, { p: pt(h, y) }])), lines: { f: { a: Q(0), b: Q(0), h } }, h: H });
  const up = (n: number): El[] => ys.slice(0, n).flatMap((_, i) => C.dot(`p${i}`, { pen: 'e' }));
  return why(
    'なぜ、たての線になるの？',
    `$x=${nMx(h)}$ の式に、$y$ は出てこない。だから、**$y$ がどんな数でも**、$x$ が $${nMx(h)}$ なら式に合う。`,
    [
      { play: [C.scene(up(1), '点が1つ'), C.scene(up(3), '点が3つ'), C.scene(up(5), '点が5つ、たてにならぶ'), C.scene([...C.line('f'), ...up(5)], `x＝${alt(nMx(h))} の、たての直線`)], note: `$x$ 座標が $${nMx(h)}$ の点を集めると、たてにならぶ。これは、${h.n ? '**$y$ 軸に平行**な直線' : '**$y$ 軸と重なる**直線'}`, ms: 800 },
      { text: '1つの $x$ に、$y$ がいくつもあるので、$y$ は $x$ の関数ではない。傾きも、数で表せない。' },
    ],
    `「$x=$」だから $x$ 軸に平行、と思いやすい。点を2つとって、確かめよう。`,
  );
}
/** y＝k が、よこの線になるわけ */
export function whyHoriz(k: Rat): Why {
  const xs = [-4, -2, 0, 3, 5],
    C = new Cvs({ pts: Object.fromEntries(xs.map((x, i) => [`p${i}`, { p: pt(x, k) }])), lines: { f: ln(0, k) }, h: H, ...(qnum(k) > 8 ? { see: [[0, qnum(k) + 2]] } : {}) });
  const up = (n: number): El[] => xs.slice(0, n).flatMap((_, i) => C.dot(`p${i}`, { pen: 'e', t: i % 2 === 1 || i === 4 }));
  return why(
    'なぜ、よこの線になるの？',
    `$y=${nMx(k)}$ の式に、$x$ は出てこない。だから、**$x$ がどんな数でも**、$y$ が $${nMx(k)}$ なら式に合う。`,
    [
      { play: [C.scene(up(2), '点が2つ'), C.scene(up(5), '点が5つ、よこにならぶ'), C.scene([...C.line('f'), ...up(5)], `y＝${alt(nMx(k))} の、よこの直線`)], note: `$y$ 座標が $${nMx(k)}$ の点を集めると、よこにならぶ。これは、${k.n ? '**$x$ 軸に平行**な直線' : '**$x$ 軸と重なる**直線'}`, ms: 900 },
      { text: `$y=ax+b$ の傾き $a$ が $0$ のとき、と考えてもよい。右へ進んでも、上がりも下がりもしない。` },
    ],
    `「$y=$」だから $y$ 軸に平行、と思いやすい。点を2つとって、確かめよう。`,
  );
}
/** 2直線を1つの図に入れるときの、範囲をきめる点 */
export function seeOf(l: Ln, near: Pt | null): P2[] {
  const out: P2[] = [];
  const [cx, cy] = near ? xy(near) : [0, 0];
  const lim = 9 + Math.max(Math.abs(cx), Math.abs(cy));
  if (l.h) return [[qnum(l.h), 0]];
  for (const q of [xy(pt(0, l.b)), ...(l.a.n ? [xy([qneg(qdiv(l.b, l.a)), Q(0)])] : [])]) if (Math.abs(q[0]) <= lim && Math.abs(q[1]) <= lim) out.push(q);
  return out;
}
/** 交点が、連立方程式の解になるわけ */
export function whyCross(l: Ln, m: Ln, names: readonly [string, string] = ['①', '②']): Why {
  const X = cross(l, m)!;
  const step = (k: Ln, i: number): Pt => (k.h ? [k.h, qsub(X[1], Q(i))] : [qsub(X[0], Q(i * k.a.d)), yAt(k, qsub(X[0], Q(i * k.a.d)))]);
  const A = step(l, 1),
    B = step(m, -1);
  const C = new Cvs({ pts: { A: { p: A, pen: 'd', by: 'l', v: `${names[0]}"だけに合う"` }, B: { p: B, pen: 'e', by: 'm', v: `${names[1]}"だけに合う"` }, X: { p: X, pen: 'k', by: 'l', v: '"両方に合う"' } }, lines: { l, m }, h: H });
  const both = [...C.line('l', { pen: 'd', name: names[0] }), ...C.line('m', { pen: 'e', name: names[1] })];
  return why(
    'なぜ、交点が連立方程式の解なの？',
    `${names[0]}の直線の上の点は、${names[0]}の式に合う。${names[1]}の直線の上の点は、${names[1]}の式に合う。**交点は両方の上にある**から、どちらの式にも合う。`,
    [
      {
        play: [
          C.scene([...both, ...C.dot('A', { hot: true })], `${names[0]}の上の点`),
          C.scene([...both, ...C.dot('B', { hot: true })], `${names[1]}の上の点`),
          C.scene([...both, ...C.dot('X', { hot: true })], '2つの直線の交点'),
        ],
        note: '2つの式の両方に合う点は、交わった所の1つだけ。それが、連立方程式の解',
        ms: 1300,
      },
    ],
    '目もりの間で交わっていることも多い。目分量で読まずに、計算で求めよう。',
  );
}
/** 軸の上の点は、もう一方の座標が 0 */
export function whyAxis(w: 'x' | 'y'): Why {
  const ps: Pt[] = w === 'x' ? [pt(-4, 0), pt(1, 0), pt(4, 0)] : [pt(0, -3), pt(0, 1), pt(0, 3)];
  const C = new Cvs({ pts: Object.fromEntries(ps.map((p, i) => [`p${i}`, { p }])), h: 200, leastY: 8 });
  const o = w === 'x' ? 'y' : 'x';
  return why(
    `なぜ、${w} 軸の上では ${o}＝0 なの？`,
    w === 'x' ? '$x$ 軸の上の点は、原点と**同じ高さ**。上にも下にも動いていないので、$y$ 座標は $0$。' : '$y$ 軸の上の点は、原点の**真上か真下**。右にも左にも動いていないので、$x$ 座標は $0$。',
    [{ play: ps.map((p, i) => C.scene([axisHot(C.g, w), ...C.dot(`p${i}`, { hot: true })], `${w} 軸の上の点 ${alt(pMxy(p))}`)), note: `$${w}$ 軸の上なら、どこの点でも $${o}$ 座標は $0$`, ms: 900 }],
    `「$${w}$ 軸だから $${w}=0$」としてしまうまちがいが多い。$${w}$ 軸の上で $0$ になるのは、$${o}$ のほう。`,
  );
}
/** 方眼のかどの点を使うわけ */
export function whyCorner(l: Ln, p: Pt): Why {
  const C = new Cvs({ pts: { B: { p: pt(0, l.b), pen: 'd', v: '"？"' }, P: { p, pen: 'e' } }, lines: { f: l }, h: H });
  return why(
    'なぜ、目もりのかどの点を使うの？',
    '目もりの間にある点は、**目分量**でしか読めない。たての目もりとよこの目もりが交わる「かど」なら、座標が正しく読める。',
    [{ play: [C.scene([...C.line('f'), ...C.dot('B', { hot: true })], '切片は、目もりの間にある'), C.scene([...C.line('f'), ...C.dot('P', { hot: true })], `点 ${alt(pMxy(p))} は、方眼のかどにある`)], note: `$y$ 軸の所は、目もりの間。点 $${pMxy(p)}$ なら、ぴったり読める`, ms: 1200 }],
    '1目もりがいくつかも、はじめに確かめておこう。',
  );
}
/** 3直線が1点で交わる → 先に2本の交点を求めるわけ */
export function whyThree(l: Ln, m: Ln, k: Ln, names: readonly [string, string, string]): Why {
  const X = cross(l, m)!;
  const C = new Cvs({ pts: { X: { p: X, pen: 'k' } }, see: [...seeOf(l, X), ...seeOf(m, X)], lines: { l, m, k }, h: H });
  const two = [...C.line('l', { pen: 'd' }), ...C.line('m', { pen: 'e' })];
  /* 3本目が、ほかの所を通る例：少しずらした直線 */
  const off: Ln = k.h ? { ...k, h: qsub(k.h, Q(2)) } : { a: k.a, b: qsub(k.b, Q(3)) };
  return why(
    'なぜ、先に2本の交点を求めるの？',
    `$a$ のない2本は、もう**動かない**。だから、交点の場所も決まっている。3本目は、その点を通るように $a$ を決めればよい。`,
    [
      {
        play: [C.scene([...two, ...C.dot('X', { hot: true })], '2本の直線の交点'), C.scene([...two, ...C.line('k', { ln: off, dash: true }), ...C.dot('X')], '3本目が、交点を通っていない図'), C.scene([...two, ...C.line('k'), ...C.dot('X', { hot: true })], '3本目も、交点を通る図')],
        note: `${names[2]}が交点 $${pMxy(X)}$ を通るとき、3本が1つの点で交わる`,
        ms: 1200,
      },
    ],
    `$a$ のある式を先に使うと、文字が3つになって、解きにくくなる。`,
  );
}
/** 一直線にならぶ → 直線の式に合う */
export function whyLine3(p: Pt, q: Pt, r: Pt, names: readonly [string, string, string]): Why {
  const l = p[0].n === q[0].n && p[0].d === q[0].d ? { a: Q(0), b: Q(0), h: p[0] } : slopeAt(qdiv(qsub(q[1], p[1]), qsub(q[0], p[0])), p);
  const off: Pt = [r[0], qsub(r[1], Q(l.a.n > 0 ? 3 : -3))];
  const C = new Cvs({ pts: { P: { p, v: names[0] }, Q: { p: q, v: names[1] }, R: { p: r, v: names[2], pen: 'b' } }, see: [xy(off)], lines: { f: l }, h: H });
  const base = [...C.line('f'), ...C.dot('P'), ...C.dot('Q')];
  return why(
    '「一直線上にある」って、どういうこと？',
    `2点 ${names[0]}、${names[1]}を通る直線は、1本だけ。${names[2]}も**その直線の上**にあれば、3点は一直線上にある。`,
    [{ play: [C.scene([...base, dotp('R', xy(off), { pen: 'b', r: 5 }), txt('R-t', xy(off), names[2], { pen: 'b', size: 14, dx: 12, dy: 12, box: true })], `${names[2]}が、直線からはずれている`), C.scene([...base, ...C.dot('R', { hot: true })], `${names[2]}が、直線の上にある`)], note: `${names[2]}が直線の上に来るときの $a$ を求める`, ms: 1300 }],
    `$${names[0]}${names[1]}$ の傾きと $${names[1]}${names[2]}$ の傾きが等しい、と考えて求めてもよい。`,
  );
}
/** a と b の、2つがそろって答えになるわけ（連立方程式の部品の「なぜ？」は交点の話なので、直線の話におきかえる） */
export function whyBothAB(p: Pt, q: Pt, l: Ln): Why {
  const C = new Cvs({ pts: { A: { p }, B: { p: q }, ...(l.b.d === 1 && p[0].n && q[0].n ? { b0: { p: pt(0, l.b), pen: 'd' as const, v: nMx(l.b), soft: true } } : {}) }, lines: { f: l }, h: H });
  return why(
    'なぜ、a と b の両方がいるの？',
    '$a$ は傾き、$b$ は切片。**2つがそろって**、はじめて直線が1本に決まる。',
    [
      {
        play: [C.scene(C.parallels(l.a, l.b), `傾きが ${alt(nMx(l.a))} の直線は、何本もある`), C.scene([...C.parallels(l.a, l.b), ...C.line('f'), ...C.dot('A', { t: false }), ...C.dot('B', { t: false }), ...(C.o.pts!.b0 ? C.dot('b0', { hot: true }) : [])], `切片が ${alt(nMx(l.b))} の直線は、その中の1本`)],
        note: `傾きが $${nMx(l.a)}$ の直線は、何本もある。そのうち、切片が $${nMx(l.b)}$ のものは1本だけ`,
        ms: 1200,
      },
    ],
    '$a$ と $b$ の値を、逆に書かないように。$x$ の前に来るのが $a$ だよ。',
  );
}
/** 2つの式に代入して、a と b の連立方程式にするわけ */
export function whyAB(p: Pt, q: Pt, l: Ln): Why {
  const C = new Cvs({ pts: { A: { p }, B: { p: q } }, lines: { f: l }, h: H });
  return why(
    'なぜ、連立方程式になるの？',
    '分からない数は、$a$ と $b$ の**2つ**。点が1つあるごとに、$a$ と $b$ の式が1つできる。2点あれば式が2つできて、解ける。',
    [
      { play: [C.scene([...C.fan(p, l.a), ...C.dot('A', { hot: true })], '点が1つだと、直線は何本もある'), C.scene([...C.line('f'), ...C.dot('A'), ...C.dot('B', { hot: true })], '点が2つあると、直線は1本に決まる')], note: '点が1つでは、直線は何本もある。2つになると、1本に決まる', ms: 1200 },
      { lines: [eq(`#c{${nMx(p[1])}}`, `a×#b{${pMx(p[0])}}+b`), eq(`#c{${nMx(q[1])}}`, `a×#b{${pMx(q[0])}}+b`)], note: 'どちらの式にも合う $a$ と $b$ の組が、直線を決める' },
    ],
  );
}

