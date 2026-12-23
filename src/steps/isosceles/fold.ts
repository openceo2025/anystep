/* 折り紙で正三角形・正六角形をつくる（ori）。折り目が「どんな線か」（垂直二等分線・角の二等分線）を手がかりに、わけを説明する。 */
import { angleScene, foldP, wedge, type AngSpec, type LineSpec } from '../../figure/anglefig.ts';
import { lerpP, mid, type P2 } from '../../figure/geom.ts';
import { poly, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { G_LOG, type Sub } from './base.ts';

type Want = 'eq' | 'q' | 'd' | 'w' | 'hex';
const s = 160,
  x0 = 92,
  y0 = 24,
  H = 210;
const A: P2 = [x0, y0 + s],
  B: P2 = [x0, y0],
  C: P2 = [x0 + s, y0],
  D: P2 = [x0 + s, y0 + s],
  M1: P2 = mid(A, D),
  N: P2 = mid(B, C),
  P: P2 = [x0 + s / 2, y0 + (s * Math.sqrt(3)) / 2],
  Qp: P2 = [x0 + s * Math.tan(Math.PI / 12), y0 + s];
const PT: Record<string, P2> = { A, B, C, D, M: M1, N, P, Q: Qp };
interface F {
  /** 半分に折る割合（0〜1）。A・B のほうの半分が、右へ重なる */
  half?: number;
  /** 折り目 MN */
  mn?: boolean;
  /** 角を折る割合（0〜1） */
  k?: number;
  /** 折り目 BQ と点 P */
  bq?: boolean;
  /** 正三角形をぬる */
  tri?: boolean;
  /** 太く見せる線分 */
  on?: string[];
  tick?: string[];
  angs?: [string, string, AngSpec['pen'], boolean?][];
  more?: [string, string][];
  alt?: string;
}
function fig(o: F): Scene {
  const k = o.k ?? 0,
    h = o.half ?? 0;
  const L: LineSpec[] = [];
  const back = [];
  const put = (id: string, a: P2, b: P2, x: Partial<LineSpec> = {}): void => {
    const on = o.on?.includes(id),
      tk = o.tick?.includes(id);
    L.push({ id, a, b, ...x, ...(on ? { pen: 'b', w: 4, hot: true } : {}), ...(tk ? { tick: 1, pen: 'b', w: 3.4, ...(on ? { hot: true, w: 4.4 } : {}) } : {}) });
  };
  if (h) {
    /* 左の半分を、右へ重ねる */
    const f = [A, B, N, M1].map((p) => foldP(p, M1, N, h));
    back.push(poly('p', [M1, N, C, D], { pen: 'g', fill: 0.08, line: false }), poly('flap', f, { pen: 'b', fill: 0.2, line: false }));
    put('ad', M1, D);
    put('dc', D, C);
    put('bc', N, C);
    L.push({ id: 'fa', a: f[3], b: f[0] }, { id: 'fb', a: f[0], b: f[1] }, { id: 'fc', a: f[1], b: f[2] });
  } else {
    const fa = foldP(A, B, Qp, k);
    back.push(poly('p', k ? [B, C, D, Qp] : [A, B, C, D], { pen: 'g', fill: 0.08, line: false }));
    if (k) back.push(poly('flap', [fa, B, Qp], { pen: 'b', fill: 0.22, line: false }));
    if (k) {
      L.push({ id: 'g1', a: A, b: B, dash: true, pen: 'g' }, { id: 'g2', a: A, b: Qp, dash: true, pen: 'g' });
      put('ad', Qp, D);
    } else {
      put('ab', A, B);
      put('ad', A, D);
    }
    put('bc', B, C);
    put('dc', D, C);
    if (k) {
      put('bp', B, fa);
      L.push({ id: 'qp', a: Qp, b: fa });
    }
  }
  if (o.mn) L.push({ id: 'mn', a: M1, b: N, help: true });
  if (o.bq) L.push({ id: 'bq', a: B, b: Qp, ...(k ? { pen: 'd', w: 3 } : { help: true }) });
  if (o.tri) back.push(poly('tri', [P, B, C], { pen: 'c', fill: 0.18, line: false }));
  for (const [a, b] of o.more ?? []) if (!L.some((l) => l.id === `${a}${b}`.toLowerCase())) put(`${a}${b}`.toLowerCase(), PT[a], PT[b]);
  const shown = [...(h ? ['C', 'D'] : ['A', 'B', 'C', 'D']), ...(o.mn ? ['M', 'N'] : []), ...(o.bq ? ['Q'] : []), ...(o.bq && k >= 1 ? ['P'] : [])];
  return angleScene({
    h: H,
    lines: L,
    back,
    angs: (o.angs ?? []).map(([key, v, pen, hot]): AngSpec => ({ id: `w${key}`, w: wedge(PT[key[0]], PT[key[1]], PT[key[2]]), v, pen, ...(hot ? { hot: true } : {}) })),
    names: shown.map((n) => ({ p: PT[n], v: n, ...(n === 'P' ? { dot: true } : { from: [x0 + s / 2, y0 + s / 2] as P2 }) })),
    alt: o.alt ?? `正方形の折り紙 ABCD${o.mn ? '。まん中の折り目 MN' : ''}${o.bq ? '。B を通る折り目 BQ と、A が来た点 P' : ''}`,
  });
}

/* ---- 正六角形 ---- */
const HT: Record<string, P2> = (() => {
  const t = 178,
    lx = 171 - t / 2,
    a: P2 = [171, 22 + (t * Math.sqrt(3)) / 2],
    b: P2 = [lx, 22],
    c: P2 = [lx + t, 22];
  const o: P2 = [171, 22 + (t * Math.sqrt(3)) / 6];
  return { A: a, B: b, C: c, O: o, P: lerpP(a, b, 1 / 3), Q: lerpP(a, b, 2 / 3), R: lerpP(b, c, 1 / 3), S: lerpP(b, c, 2 / 3), T: lerpP(c, a, 1 / 3), U: lerpP(c, a, 2 / 3) };
})();
interface HF {
  /** 角 A・B・C を折った割合 */
  k?: [number, number, number];
  on?: string[];
  tick?: string[];
  angs?: [string, string, AngSpec['pen'], boolean?][];
  six?: boolean;
  /** O と結ぶ線 */
  spoke?: string[];
  /** 紙を広げて、折り目だけを見せる */
  crease?: boolean;
}
function hfig(o: HF): Scene {
  const k = o.k ?? [0, 0, 0],
    g = HT;
  const corner = [
    { v: 'A', a: g.P, b: g.U, k: k[0] },
    { v: 'B', a: g.Q, b: g.R, k: k[1] },
    { v: 'C', a: g.S, b: g.T, k: k[2] },
  ];
  const out: P2[] = [...(k[0] ? [g.U, g.P] : [g.A]), ...(k[1] ? [g.Q, g.R] : [g.B]), ...(k[2] ? [g.S, g.T] : [g.C])];
  const L: LineSpec[] = [];
  const S = (id: string, a: string, b: string, x: Partial<LineSpec> = {}): void => {
    const on = o.on?.includes(id),
      tk = o.tick?.includes(id);
    L.push({ id, a: g[a], b: g[b], ...x, ...(tk ? { tick: 1, pen: 'b', w: 3.4 } : {}), ...(on ? { pen: 'b', w: 4.2, hot: true } : {}) });
  };
  S('pq', 'P', 'Q');
  S('rs', 'R', 'S');
  S('tu', 'T', 'U');
  const back = [poly('p', out, { pen: o.six ? 'c' : 'g', fill: o.six ? 0.2 : 0.08, line: false })];
  corner.forEach((c, i) => {
    const [e1, e2] = [['pa', 'ua'], ['qb', 'rb'], ['sc', 'tc']][i],
      tip = c.k ? foldP(g[c.v], c.a, c.b, c.k) : g[c.v];
    if (c.k) back.push(poly(`f${i}`, [c.a, tip, c.b], { pen: 'b', fill: 0.22, line: false }));
    const tk = (id: string): Partial<LineSpec> => ({ ...(o.tick?.includes(id) ? { tick: 1, pen: 'b', w: 3.4 } : {}), ...(o.on?.includes(id) ? { pen: 'b', w: 4.2, hot: true } : {}) });
    L.push({ id: e1, a: c.a, b: tip, ...tk(e1) }, { id: e2, a: c.b, b: tip, ...tk(e2) });
    const cr = ['pu', 'qr', 'st'][i];
    if (c.k || o.crease) L.push({ id: cr, a: c.a, b: c.b, ...(c.k ? { w: 3, pen: 'd' } : { help: true }), ...tk(cr) });
  });
  for (const n of o.spoke ?? []) L.push({ id: `o${n}`, a: g.O, b: g[n], ...(o.tick?.includes(`o${n}`) ? { tick: 1, pen: 'b', w: 3.4 } : { help: true }) });
  const shown = ['O', ...(!k[0] ? ['A'] : []), ...(!k[1] ? ['B'] : []), ...(!k[2] ? ['C'] : []), ...(k[0] || o.crease ? ['P', 'U'] : []), ...(k[1] || o.crease ? ['Q', 'R'] : []), ...(k[2] || o.crease ? ['S', 'T'] : [])];
  return angleScene({
    h: 200,
    lines: L,
    back,
    angs: (o.angs ?? []).map(([key, v, pen, hot]): AngSpec => ({ id: `w${key}`, w: wedge(g[key[0]], g[key[1]], g[key[2]]), v, pen, ...(hot ? { hot: true } : {}) })),
    names: shown.map((n) => ({ p: g[n], v: n, ...(n === 'O' ? { dot: true } : { from: g.O }) })),
    alt: `正三角形の紙 ABC と、まん中の点 O${k.some(Boolean) ? '。角を O に合わせて折った図' : ''}`,
  });
}
function solveHex(): ReturnType<Sub<{ w: Want }>['solve']> {
  const b = steps();
  b.start(ctr('△ABC" は正三角形"'), { label: '問題の図', goal: '正六角形になるわけを説明する', desc: '点 $O$ は、3つの頂点から同じ長さの所にある、まん中の点', fig: hfig({}) });
  const f1 = hfig({ k: [1, 0, 0] });
  b.add(say('$A$ を $O$ に合わせて折る。折り目は $PU$'), { label: '角 A を折る', goal: '折り方を、順に見る', desc: '折り目 $PU$ をはさんで、$A$ と $O$ が重なる', fig: f1, tween: (t) => (t >= 1 ? f1 : hfig({ k: [Math.max(0.001, t), 0, 0] })), ms: 1500 });
  const f2 = hfig({ k: [1, 1, 1] });
  b.add(say('$B$、$C$ も、同じように折る'), { label: '残りの角も折る', goal: '折ったあとの形を見る', desc: '折り目が3本。まわりは六角形になる', fig: f2, tween: (t) => (t >= 1 ? f2 : hfig({ k: [1, Math.max(0.001, Math.min(1, t * 2)), Math.max(0, Math.min(1, t * 2 - 1))] })), ms: 2200, quiz: choose('折ってできた六角形が「正六角形」だと言うには、何を示す？', '6つの辺が等しいことと、6つの角が等しいこと', [['見た目が正六角形なこと', '見た目では、決められないよ。長さと角で、わけを言おう'], ['6つの辺が等しいことだけ', '辺が等しくても、つぶれた六角形になることがあるよ。角も調べよう']]), why: why('正六角形って、どんな形？', '**6つの辺が等しく、6つの角も等しい** 六角形。辺だけ、角だけでは足りない。', [{ fig: f2, note: 'まわりの6つの辺と、6つの角を調べる' }]) });
  b.group({ label: '角を調べる', goal: '六角形の1つの角を求める', desc: '紙を広げて、折り目のそばの角を見る', quiz: choose('$∠OPQ$ は、何度？', '$60°$', [['$30°$', '$∠PAO$ と $∠POA$ は、どちらも $30°$。外角は、その2つの和だよ'], ['$90°$', '折り目と辺は、垂直になっているかな？ $△POA$ の外角として考えよう']]) });
  b.step(eq('OP', 'AP'), { label: '重なる辺は等しい', desc: '$A$ と $O$ が重なるように折ったから、$OP=AP$', fig: hfig({ crease: true, spoke: ['P', 'A'], tick: ['pa', 'oP'] }) });
  b.step(eq('∠OPQ', '30°+30°=60°'), {
    label: '外角で求める',
    desc: '$OA$ は $∠A$ を半分に分けるから、$∠PAO=30°$。$△POA$ の外角は $30°+30°$',
    fig: hfig({ crease: true, spoke: ['P', 'A'], tick: ['pa', 'oP'], angs: [['PAO', '30°', 'a'], ['POA', '30°', 'a'], ['OPQ', '60°', 'c', true]] }),
    why: why('なぜ、30° が2つ出てくるの？', '$OP=AP$ だから、$△POA$ は二等辺三角形。底角の $∠PAO$ と $∠POA$ が等しい。', [{ fig: hfig({ crease: true, spoke: ['P', 'A'], tick: ['pa', 'oP'], angs: [['PAO', '30°', 'a'], ['POA', '30°', 'a']] }), note: '$60°$ の半分が $30°$' }]),
  });
  b.add([say('$∠OPQ=∠OQP=60°$ だから、$△OPQ$ は **正三角形**'), eq('AP=PQ', 'QB')], {
    label: '辺を調べる',
    goal: 'P、Q が辺 AB をどう分けるか見る',
    desc: '$B$ のほうも同じ。$OP=PQ=OQ$ だから、$AP=PQ=QB$。辺が **3等分** される',
    fig: hfig({ crease: true, spoke: ['P', 'Q'], tick: ['pa', 'oP', 'pq', 'oQ', 'qb'], angs: [['OPQ', '60°', 'c'], ['PQO', '60°', 'c']] }),
    quiz: choose('$△OPQ$ は、どんな三角形？', '正三角形', [['直角三角形', '$∠OPQ$ も $∠OQP$ も $60°$。残りの角は？'], ['二等辺三角形だけれど、正三角形ではない', '残りの角 $∠POQ$ も求めてみよう。$180°-60°-60°$ は？']]),
    why: why('なぜ、角から正三角形と言えるの？', '2つの角が $60°$ なら、残りも $60°$。**3つの角が等しい三角形は、正三角形**。', [{ lines: [eq('∠POQ', '180°-60°-60°=60°')] }]),
  });
  b.add([eq('PU', '"1辺の "[1/3]'), eq('∠UPQ', '180°-60°=120°')], {
    label: '六角形をまとめる',
    goal: '6つの辺と、6つの角をくらべる',
    desc: '角の小さな三角形も、$60°$ と2つの等しい辺をもつ正三角形。だから折り目も同じ長さ。角は、どれも $120°$',
    fig: hfig({ k: [1, 1, 1], six: true, tick: ['pq', 'qr', 'rs', 'st', 'tu', 'pu'], angs: [['UPQ', '120°', 'e', true]] }),
    why: why('なぜ、角が 120° になるの？', '折り目の外がわの小さな三角形は、3つの角が $60°$ の正三角形。$∠UPQ$ は、その **外角**。', [{ fig: hfig({ crease: true, tick: ['pa', 'ua', 'pu'], angs: [['APU', '60°', 'a'], ['UPQ', '120°', 'e']] }), note: '$180°-60°=120°$' }]),
  });
  return b.done({ answer: '6つの辺は、どれも正三角形の1辺の3分の1。6つの角は、どれも $120°$。だから正六角形', check: '六角形の内角の和は $180°×(6-2)=720°$。$720°÷6=120°$ で、合っている', doneGoal: '正六角形になるわけを、説明できた' });
}

const NAME: Record<Want, string> = { eq: '△PBC が正三角形になるわけ', q: '∠QBP の大きさ', d: '∠PQD の大きさ', w: '∠APD の大きさ', hex: '正三角形の紙を折った正六角形' };
export const ori: Sub<{ w: Want }> = {
  kind: {
    k: 'ori',
    name: '折り紙と正三角形',
    group: G_LOG,
    sub: '折り目の線から、わけを考える',
    form: '折り紙を折ってできる形で、\n{a}\nを考える。',
    f: [],
    o: [{ name: '考えること', items: (Object.keys(NAME) as Want[]).map((v) => ({ v, t: NAME[v] })) }],
    ex: (['eq', 'q', 'hex', 'w', 'd'] as Want[]).map((v) => vals('ori', [], [v])),
  },
  read: (v) => ({ w: rOpt(v, 0, ['eq', 'q', 'd', 'w', 'hex'] as const) }),
  fig: ({ w }) => (w === 'hex' ? hfig({}) : fig({ mn: true, bq: true, k: 1, ...(w === 'eq' ? {} : { angs: [[{ q: 'QBP', d: 'PQD', w: 'APD' }[w], 'x', 'e']] as F['angs'], ...(w === 'w' ? { more: [['A', 'P'], ['P', 'D'], ['A', 'B']] as F['more'] } : {}) }) })),
  text: ({ w }) => `折り紙：${NAME[w]}`,
  ask: ({ w }) =>
    w === 'hex'
      ? { text: '正三角形の紙 $ABC$ の3つの頂点を、まん中の点 $O$ に合わせて折る。\nできた六角形が **正六角形** になるわけを説明しよう。' }
      : { text: `正方形の折り紙 $ABCD$ を、半分に折って折り目 $MN$ をつける。次に、$B$ を通る線で折って、$A$ が $MN$ の上に来るようにし、その点を $P$、折り目を $BQ$ とする。\n${w === 'eq' ? '$△PBC$ が **正三角形** になるわけを説明しよう。' : `$∠x$（$${{ q: '∠QBP', d: '∠PQD', w: '∠APD' }[w]}$）の大きさを求めよう。`}` },
  start: ({ w }) => (w === 'eq' ? '正三角形になるわけを説明する' : w === 'hex' ? '正六角形になるわけを説明する' : '∠x の大きさを求める'),
  solve({ w }) {
    if (w === 'hex') return solveHex();
    const b = steps();
    b.start(say('正方形の折り紙 $ABCD$'), { label: '紙を用意する', goal: w === 'eq' ? '正三角形になるわけを説明する' : '∠x の大きさを求める', desc: '4つの辺が等しく、4つの角が $90°$', fig: fig({}) });
    const f1 = fig({ mn: true });
    b.add(say('半分に折って、折り目 $MN$ をつける'), {
      label: '半分に折る',
      goal: '折り目が、どんな線かを見る',
      desc: '$B$ が $C$ に重なる。だから $MN$ は、$BC$ の **垂直二等分線**',
      fig: f1,
      tween: (t) => {
        if (t >= 1) return f1;
        const k = t < 0.45 ? t / 0.45 : t < 0.6 ? 1 : (1 - t) / 0.4;
        return fig({ half: Math.max(0.001, k), mn: t > 0.5 });
      },
      ms: 2600,
      quiz: choose('折り目 $MN$ は、線分 $BC$ の何になる？', '垂直二等分線', [
        ['角の二等分線', '重なったのは、2つの **点** $B$ と $C$。角ではなく、線分をまん中で分けているよ'],
        ['平行な線', '$MN$ と $BC$ は、交わっているよ。どんな角度で交わるかな？'],
      ]),
      why: why('なぜ、垂直二等分線になるの？', '折ると $B$ が $C$ に重なるから、$BN=CN$。$N$ のところの2つの角も重なるから、どちらも $90°$。', [{ play: [fig({}), fig({ half: 1 }), f1], note: '2つの点を重ねて折ると、折り目は垂直二等分線' }]),
    });
    const f2 = fig({ mn: true, bq: true, k: 1 });
    b.add(eq('BP', 'BA'), {
      label: 'A を MN の上に折る',
      goal: 'もう1回折って、点 P を決める',
      desc: '$B$ を通る線で折る。辺 $BA$ が $BP$ に重なるから、長さは等しい',
      fig: f2,
      tween: (t) => (t >= 1 ? f2 : fig({ mn: true, bq: true, k: Math.max(0.001, Math.min(1, t * 1.15)) })),
      ms: 2200,
      quiz: choose('折ったとき、$BP$ と等しい長さは？', '$BA$', [
        ['$BN$', '$BP$ に重なっていたのは、どの辺かな？ 折る前の場所を見よう'],
        ['$PN$', '$P$ は、折る前は $A$ だったよ。$B$ からの長さをくらべよう'],
      ]),
      why: why('なぜ、折り目 BQ は角の二等分線なの？', '$BA$ が $BP$ に重なるから、折り目 $BQ$ の両がわの角 $∠ABQ$ と $∠PBQ$ は等しい。', [{ fig: fig({ mn: true, bq: true, k: 1, more: [['A', 'B']], angs: [['ABQ', '', 'd'], ['QBP', '', 'd']] }), note: '2つの **辺** を重ねて折ると、折り目は角の二等分線' }], '点と点を重ねる折り目は垂直二等分線、辺と辺を重ねる折り目は角の二等分線。'),
    });
    b.group({ label: '3つの辺をくらべる', goal: '△PBC の3辺が等しいことを示す', desc: '折り目の性質と、正方形の辺を使う', quiz: choose('$PB=PC$ と言えるのは、なぜ？', '$P$ が $BC$ の垂直二等分線の上にあるから', [['図で、同じくらいに見えるから', '見た目だけで正三角形と決めないで、わけを言おう'], ['正方形の辺だから', '$PC$ は、正方形の辺ではないよ。$P$ が、どの線の上にあるか見よう']]) });
    b.step(eq('PB', 'BC'), { label: '正方形の辺とくらべる', desc: '$PB=BA$ で、正方形だから $BA=BC$。だから $PB=BC$', fig: fig({ mn: true, bq: true, k: 1, tick: ['bp', 'bc'], on: ['bp', 'bc'] }) });
    b.step(eq('PB', 'PC'), {
      label: '折り目 MN を使う',
      desc: '$P$ は、$BC$ の垂直二等分線の上の点。だから、$B$ までと $C$ までの長さが等しい',
      fig: fig({ mn: true, bq: true, k: 1, tick: ['bp', 'bc', 'pc'], on: ['bp', 'pc'], more: [['P', 'C']] }),
      why: why('なぜ、B までと C までが等しいの？', '$△PBN$ と $△PCN$ は、$BN=CN$、$PN$ が共通、間の角が $90°$ で **合同** だから。', [{ fig: fig({ mn: true, bq: true, k: 1, more: [['P', 'C']], tick: ['bp', 'pc'], angs: [['PNC', '90°', 'd']] }), note: '$MN$ で折ると、$PB$ と $PC$ が重なる' }]),
    });
    b.add(say('$PB=BC=PC$ だから、$△PBC$ は **正三角形**'), {
      label: '正三角形だと言う',
      goal: '3つの辺が等しいことをまとめる',
      desc: '3つの辺が等しい三角形が、正三角形（定義）',
      fig: fig({ mn: true, bq: true, k: 1, tri: true, tick: ['bp', 'bc', 'pc'], more: [['P', 'C']] }),
      ...(w === 'eq'
        ? { quiz: choose('正三角形だと言える理由は？', '3つの辺が等しいから', [['きれいな形に見えるから', '見た目だけでは、正三角形とは言えないよ'], ['正方形から作ったから', '正方形から作れば、いつも正三角形になるかな？ 辺の長さをくらべよう']]) }
        : {}),
    });
    const T: F = { mn: true, bq: true, k: 1, tri: true, more: [['P', 'C'], ['A', 'B']] };
    if (w === 'eq') {
      b.add(eq('∠PBC', '60°'), { label: '角も調べる', goal: '折り紙で、60° も作れたことを見る', desc: '正三角形の角だから $60°$。定規も分度器も使わずに、$60°$ と $30°$ が作れた', fig: fig({ ...T, angs: [['PBC', '60°', 'c', true], ['ABP', '30°', 'a']] }), why: why('なぜ、30° も作れたの？', '正方形の角 $90°$ から、$60°$ をひいた残りだから。', [{ lines: [eq('∠ABP', '90°-60°=30°')] }]) });
      return b.done({ answer: '$PB=BC$（折った辺）と $PB=PC$（垂直二等分線の上の点）から、3つの辺が等しいので、正三角形', check: '使ったのは、折り目が **どんな線か** ということだけ。はかった長さや見た目は使っていない。紙の大きさが変わっても、同じように成り立つ', doneGoal: '正三角形になるわけを、説明できた' });
    }
    b.add([eq('∠PBC', '60°'), eq('∠ABP', '90°-60°=30°')], { label: 'B の角を分ける', goal: 'B に集まる角を求める', desc: '正三角形の角は $60°$。正方形の角 $90°$ から、ひく', fig: fig({ ...T, angs: [['PBC', '60°', 'c'], ['ABP', '30°', 'a', true]] }), quiz: choose('$∠ABP$ は、何度？', '$30°$', [['$45°$', '$BP$ は、正方形の角をちょうど半分に分けているかな？ $∠PBC$ から考えよう'], ['$60°$', '$60°$ は $∠PBC$ のほう。$∠ABP$ は、直角から $60°$ をひいた残りだよ']]), why: why('なぜ、∠PBC は 60° なの？', '正三角形の3つの角は等しく、和が $180°$ だから。', [{ lines: [eq('180°÷3', '60°')] }]) });
    if (w === 'w') {
      b.add(eq('∠APB', '(180°-30°)÷2=75°'), { label: '△BAP の底角を求める', goal: '二等辺三角形を見つけて、底角を出す', desc: '$BA=BP$ だから、$△BAP$ は二等辺三角形。頂角は $30°$', fig: fig({ ...T, more: [...T.more!, ['A', 'P'], ['P', 'D']], tick: ['ab', 'bp'], angs: [['ABP', '30°', 'a'], ['APB', '75°', 'd', true], ['APD', 'x', 'e']] }), quiz: choose('$△BAP$ は、どんな三角形？', '$BA=BP$ の二等辺三角形', [['正三角形', '頂角は $30°$ だよ。$60°$ ではないね'], ['$AB=AP$ の二等辺三角形', '折って重なったのは、どの辺とどの辺だったかな？']]), why: why('なぜ、2でわるの？', '2つの底角は等しいから。$180°-30°=150°$ を、2つに分ける。', [{ lines: [eq('150°÷2', '75°')] }]) });
      b.add(eq('∠DPC', '75°'), { label: '反対がわも同じ', goal: '△CDP でも同じことを言う', desc: '図は $MN$ について左右が同じ形。$CD=CP$、頂角 $30°$ の二等辺三角形だから', fig: fig({ ...T, more: [...T.more!, ['A', 'P'], ['P', 'D']], tick: ['dc', 'pc'], angs: [['APB', '75°', 'd'], ['CPD', '75°', 'd', true], ['APD', 'x', 'e']] }) });
      b.add(eq('#e{∠x}', '360°-75°-60°-75°=150°'), { label: 'P のまわりの角をひく', goal: 'P のまわりの 360° から求める', desc: '点 $P$ のまわりの角の和は $360°$。わかっている3つをひく', fig: fig({ ...T, more: [...T.more!, ['A', 'P'], ['P', 'D']], angs: [['APB', '75°', 'd'], ['CPD', '75°', 'd'], ['BPC', '60°', 'c'], ['APD', '150°', 'e', true]] }), quiz: choose('$∠x$ を求める式は？', '$360°-75°-60°-75°$', [['$180°-75°$', '一直線の角ではなく、$P$ の **まわり** ぜんぶを見よう'], ['$360°-75°-75°$', '正三角形の角 $∠BPC$ も、$P$ のまわりにあるよ']]), why: why('なぜ、360° なの？', '点のまわりを1周すると $360°$。$P$ には、4つの角が集まっている。', [{ lines: [eq('x+75°+60°+75°', '360°')] }]) });
      return b.done({ answer: '$∠x=150°$', check: '$△PAD$ は $PA=PD$ の二等辺三角形。底角は $90°-75°=15°$ だから、$180°-15°×2=150°$ で合っている', doneGoal: '∠x の大きさが分かった' });
    }
    b.add(eq(w === 'q' ? '#e{∠x}' : '∠QBP', '30°÷2=15°'), { label: '折り目で2等分する', goal: '折り目 BQ の両がわの角を求める', desc: '$BA$ が $BP$ に重なるから、$BQ$ は $∠ABP$ の **二等分線**', fig: fig({ ...T, angs: [['PBC', '60°', 'c'], ['QBP', '15°', w === 'q' ? 'e' : 'd', true], ['ABQ', '15°', 'd']] }), quiz: choose('$∠QBP$ を求める式は？', '$30°÷2$', [['$60°÷2$', '$BQ$ が半分に分けているのは、$∠PBC$ ではなく、どの角かな？'], ['$90°÷2$', '折り目が分けているのは、$∠ABP$ だよ']]), why: why('なぜ、半分になるの？', '折って重なる角は、同じ大きさ。$∠ABQ$ と $∠PBQ$ が重なる。', [{ play: [fig({ ...T, k: 0 }), f2], note: '折り目の両がわが、ぴったり重なる' }]) });
    if (w === 'q') return b.done({ answer: '$∠x=15°$', check: '$B$ の角をぜんぶたすと、$15°+15°+60°=90°$。正方形の角に合う', doneGoal: '∠x の大きさが分かった' });
    b.add([eq('∠BQP', '180°-90°-15°'), eq('', '75°')], { label: '△BPQ の角を求める', goal: 'Q に集まる角を求める', desc: '$∠BPQ$ は、正方形の角 $∠A$ が重なった所だから $90°$', fig: fig({ ...T, angs: [['QBP', '15°', 'd'], ['BPQ', '90°', 'a'], ['BQP', '75°', 'd', true], ['PQD', 'x', 'e']] }), quiz: choose('$∠BPQ$ は、何度？', '$90°$', [['$60°$', '$∠BPC$ とまちがえていないかな？ 折る前は、$∠A$ だった角だよ'], ['$75°$', '折る前の $∠BAQ$ と重なる角だよ。正方形の角は？']]), why: why('なぜ、∠BPQ は 90° なの？', '折る前は、正方形の角 $∠A$。折っても、角の大きさは変わらない。', [{ play: [fig({ ...T, k: 0, bq: true }), f2], note: '$∠BAQ$ が $∠BPQ$ に重なる' }]) });
    b.add(eq('#e{∠x}', '180°-75°-75°=30°'), { label: '一直線からひく', goal: 'Q での一直線の角から求める', desc: '$∠BQA$ も $75°$。$A$、$Q$、$D$ は一直線だから、$180°$ から2つをひく', fig: fig({ ...T, angs: [['AQB', '75°', 'd'], ['BQP', '75°', 'd'], ['PQD', '30°', 'e', true]] }), quiz: choose('$∠x$ を求める式は？', '$180°-75°-75°$', [['$180°-75°$', '折り目の反対がわにも、同じ $75°$ の角があるよ'], ['$90°-75°$', '$Q$ の所は直角ではなく、一直線だよ']]), why: why('なぜ、75° が2つあるの？', '折り目 $BQ$ の両がわの角だから。$∠AQB$ と $∠PQB$ は、折ると重なる。', [{ text: '$A$、$Q$、$D$ は正方形の1つの辺の上。だから $Q$ の所の角の和は $180°$。' }]) });
    return b.done({ answer: '$∠x=30°$', check: '四角形 $PQDC$ の角の和は $360°$。$30°+90°+30°+210°=360°$ で合っている（$P$ の所は、へこんだ角）', doneGoal: '∠x の大きさが分かった' });
  },
  make: (t) => vals('ori', [], [t.pick(['eq', 'eq', 'q', 'd', 'w', 'hex'])]),
};
