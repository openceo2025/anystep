/* グラフ（放物線）。
 *   graph … 表をうめて、点をとり、なめらかにつなぐ
 *   which … 何本かの放物線と、式を組にする（a の符号 → a の絶対値）
 *   cmp   … 2つの放物線をくらべる（向き・開き方・x 軸について対称）
 *   mono  … x が増えると y は増えるか減るか。最大値・最小値
 *   sel   … 比例・反比例・一次関数・y＝ax² の中から、性質に合うものをえらぶ */
import { Q, Q1, qabs, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt, paper, table } from '../../figure/chart.ts';
import { Board, FuncFig } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { nameCurve } from '../../figure/planefit.ts';
import { curve, dotp, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import { seeded } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { nodesStr, rList, rNum, rOpt, rPoly, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, qnum, sMx } from '../../math/num.ts';
import { coefOf, pdeg } from '../../math/poly.ts';
import { GFig, alt, altSq, checkSize, ctr, decOf, eq, fOf, foldFigs, noPen, num, ptMx, rSq, sq, sqMx, sqPen, subLine, subMx, whySym, yAt, yNg, type Mod, type Sq } from './core.ts';
import { niceStep } from './movefig.ts';

/* ---- グラフをかく（graph） ---- */

interface GraphP {
  k: 'graph';
  q: Sq;
}
/** 表の x の間かくと、片がわの数。y がなるべく整数になるように決める */
function tableOf(q: Sq): { k: number; n: number } {
  let k = 1;
  if (!q.dec) for (let i = 1; i <= 6; i++) if (qmul(q.a, Q(i * i)).d === 1) { k = i; break; }
  const top = Math.abs(qnum(q.a)) * k * k;
  return { k, n: top * 9 <= 14 || Math.abs(qnum(q.a)) < 0.5 && k === 1 ? 3 : 2 };
}
/** 原点の近くの、こまかい点。点線の「とがった形」と見くらべる */
function nearFig(q: Sq): Scene[] {
  const a = Math.abs(qnum(q.a)),
    s = Math.sign(qnum(q.a)),
    g = new Plane({ x: [-1.3, 1.3], y: s > 0 ? [-0.25 * a, 1.35 * a] : [-1.35 * a, 0.25 * a], sx: 0.5, sy: niceStep(a, 3), nx: 0.5, ny: niceStep(a, 3), h: 210 });
  const f = fOf(q);
  const v = curve('v', [[-1, f(1)], [0, 0], [1, f(1)]], { pen: 'e', dash: true, w: 2, open: true });
  const pts = (xs: number[]): El[] => xs.map((x) => dotp(`n${Math.round((x + 1) * 100)}`, [x, f(x)], { pen: 'b', r: 4.5 }));
  return [g.scene([v, ...pts([-1, 0, 1])], '点を直線で結んだ、とがった形'), g.scene([v, ...pts([-1, -0.5, 0, 0.5, 1])], '間の点は、直線の上にない'), g.scene([v, g.parab('f', qnum(q.a), { pen: 'a' }), ...pts([-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1])], '点をふやすと、原点の近くは、まるくなめらかになる')];
}
function solveGraph(p: GraphP): ReturnType<Mod<GraphP>['solve']> {
  const { q } = p,
    N = num(q.dec),
    b = steps(),
    { k, n } = tableOf(q),
    up = q.a.n > 0;
  const xs = Array.from({ length: 2 * n + 1 }, (_, i) => Q((i - n) * k)),
    ys = xs.map((x) => yAt(q, x));
  const F = new FuncFig({ xs, ys, dec: q.dec, h: 256 });
  const right = xs.map((_, i) => i).filter((i) => i >= n),
    left = xs.map((_, i) => i).filter((i) => i < n);
  const big = 2 * n;
  b.start(eq('y', sqPen(q)), { label: '問題の式', goal: '$x$ と $y$ の表をつくる', desc: 'グラフは、式に合う点をたくさん集めたもの。まず、表をつくって点をさがす', fig: F.scene({ y: 'none', alt: '空の表と、座標平面' }) });
  b.group({ label: 'x が 0 以上の所をうめる', goal: '$x$ が $0$ 以上のときの、$y$ を求める', desc: `$x$ を2乗してから、$${N(q.a)}$ をかける`, quiz: chooseVal(`$x=${N(xs[big])}$ のとき、$y$ の値は？`, `$${N(ys[big])}$`, yNg(q, xs[big])) });
  right.forEach((i, m) => {
    b.step(eq('y', subLine(q, xs[i])), { label: `x＝${alt(N(xs[i]))} のとき`, desc: m === 0 ? '$x=0$ なら $y=0$。グラフは**原点**を通る' : `$x=#b{${N(xs[i])}}$ のとき $y=#c{${N(ys[i])}}$`, fig: F.scene({ y: right.slice(0, m + 1), dots: 'none', pick: { [i]: 'b' }, alt: `表の x が ${alt(N(xs[i]))} の列に、${alt(N(ys[i]))} が入った` }), fresh: true });
  });
  b.add(eq('y', `${noPen(subMx(q, xs[0]))}=#c{${N(ys[0])}}`), {
    label: 'x が負の所をうめる',
    goal: '$x$ が負の数のときの、$y$ を求める',
    desc: `$(-x)^2=x^2$ だから、$x$ が正のときと**同じ数**がならぶ`,
    fig: F.scene({ y: 'all', dots: 'none', pick: Object.fromEntries(left.map((i) => [i, 'c' as Pen])), alt: '表の左半分にも、右と同じ数が入った' }),
    fresh: true,
    why: whySym(q, k),
    quiz: chooseVal(`$x=${N(xs[0])}$ のとき、$y$ の値は？`, `$${N(ys[0])}$`, yNg(q, xs[0])),
  });
  b.add(say('表の $x$ と $y$ の組を、1つずつ**点**にする'), { label: '点をとる', goal: '表の数を、座標平面の点にする', desc: `$${ptMx(xs[big], ys[big], q.dec)}$ なら、横に $${N(xs[big])}$、たてに $${N(ys[big])}$ の所`, fig: F.scene({ y: 'all', dots: 'all', alt: '表の点が、グラフの上に落ちた' }), fresh: true });
  const f = fOf(q),
    fine: El[] = [];
  for (let x = -n * k; x <= n * k + 1e-9; x += k / 4) fine.push(dotp(`z${Math.round((x + n * k) * 8)}`, [x, f(x)], { pen: 'a', r: 2.6, o: 0.75 }));
  b.add(say('間の $x$ でも計算すると、点は**まるい線**の上にならぶ'), {
    label: '間の点をふやす',
    goal: '点と点の間が、どうなっているかを見る',
    desc: '原点の近くも、とがらずに、なめらかに曲がっている',
    fig: F.scene({ y: 'all', dots: 'all', on: fine, alt: '点の間に、小さい点をたくさんとった。まるく曲がった形にならぶ' }),
    fresh: true,
    why: why('原点の所は、とがらないの？', `$x$ を細かくすると分かる。$x=[1/2]$ のとき $x^2=[1/4]$ で、**まっすぐ結んだ線より${up ? '下' : '上'}**にくる。`, [{ play: nearFig(q), note: '赤い点線は、直線で結んだ形。本当の点は、その上にはない' }], 'じょうぎで結んだり、原点を V の字にしたりしないこと。'),
    quiz: choose('点と点の間は、どうつなぐ？', 'なめらかな曲線でつなぐ', [['じょうぎで、直線で結ぶ', '間の点は、直線の上にあるかな'], ['原点でとがらせて、V の字にする', '$x$ が $0$ に近い所の $y$ を計算してみよう']]),
  });
  b.add(say(`**なめらかな曲線**でつなぐ。はしは、さらに${up ? '上' : '下'}へのびていく`), { label: 'なめらかにつなぐ', goal: '点を通る、1本の曲線をかく', desc: 'この形の曲線を**放物線**という', fig: F.scene({ y: 'all', dots: 'all', on: [F.g.parab('f', qnum(q.a), { pen: 'a' })], alt: `${altSq(q)} のグラフ。原点を通るなめらかな曲線` }), fresh: true });
  b.add(say(`軸は $y$ 軸、頂点は**原点**、**${up ? '上' : '下'}に開く**`), {
    label: '形の特徴を見る',
    goal: '放物線の軸・頂点・開く向きを言う',
    desc: `$a=${N(q.a)}$ が${up ? '正' : '負'}の数だから、グラフは $x$ 軸の${up ? '上' : '下'}がわにあり、${up ? '上' : '下'}に開く`,
    fig: F.scene({ y: 'all', dots: [n], pick: { [n]: 'e' }, on: [F.g.parab('f', qnum(q.a), { pen: 'a' }), seg('axis', [0, F.g.y0], [0, F.g.y1], { pen: 'e', w: 3, o: 0.45 })], alt: `y 軸が放物線の軸、原点が頂点` }),
    fresh: true,
    why: whyOpen(q),
    quiz: choose('このグラフの特徴は、どれ？', `${up ? '上' : '下'}に開き、$y$ 軸について対称`, [[`${up ? '下' : '上'}に開き、$y$ 軸について対称`, '$a$ の符号を見よう'], [`${up ? '上' : '下'}に開き、$x$ 軸について対称`, 'どの線で折ると、重なるかな'], [`${up ? '右上がり' : '右下がり'}の直線`, '点は、まっすぐにならんでいたかな']]),
  });
  return b.done({ answer: `原点を頂点とし、**${up ? '上' : '下'}に開く**放物線。点 $${ptMx(xs[n + 1], ys[n + 1], q.dec)}$、$${ptMx(xs[n - 1], ys[n - 1], q.dec)}$ などを通る`, check: `$y$ 軸で折ると、左右の点がぴったり重なる。$x=0$ をのぞいて、$y$ はいつも${up ? '正' : '負'}の数になっている。`, doneGoal: '放物線がかけた！' });
}
/** a の符号と開く向き */
export const whyOpen = (q: Sq): Why => {
  const u = sq(qabs(q.a), q.dec),
    d = sq(qneg(qabs(q.a)), q.dec);
  const F = new GFig(u, [2], { extra: [[2, -fOf(u)(2)]] });
  const c = (s: Sq, id: string, pen: Pen): El => F.g.parab(id, qnum(s.a), { pen });
  return why('開く向きは、何で決まるの？', '$x^2$ は、いつも $0$ 以上。だから $y=ax^2$ の符号は、**$a$ の符号と同じ**になる。', [{ play: [F.scene([c(u, 'u', 'a')], `${altSq(u)}。上に開く`), F.scene([c(u, 'u', 'a'), c(d, 'd', 'e')], `${altSq(u)} と ${altSq(d)}。上と下に開く`)], note: `青が $y=${sqMx(u)}$、赤が $y=${sqMx(d)}$。$x$ 軸で折ると重なる` }], '$a$ が負だからといって、左に開いたり、右下がりになったりはしないよ。');
};
export const graphMod: Mod<GraphP> = {
  kind: {
    k: 'graph',
    name: 'グラフをかく',
    group: 'グラフ',
    sub: '表 → 点 → なめらかな曲線',
    form: '$y=$ {0} のグラフをかく',
    f: [{ name: '式', keys: ['x', 'sq', 'frac'], ops: '-.', size: 'l' }],
    ex: [vals('graph', ['x^2']), vals('graph', ['-2x^2']), vals('graph', ['[1/2]x^2']), vals('graph', ['-[1/4]x^2']), vals('graph', ['0.3x^2'])],
  },
  read: (v) => {
    const q = rSq(v.f[0]);
    if (Math.abs(qnum(q.a)) > 50) throw new UserError('x² の前の数が大きすぎて、グラフがとても細くなります。50 までの数にしてください');
    if (!q.dec && q.a.d > 20) throw new UserError('x² の前の数の分母が大きすぎます。20 までの分母にしてください');
    return { k: 'graph', q };
  },
  text: (p) => `${altSq(p.q)} のグラフ`,
  ask: (p) => ({ text: '次の関数のグラフをかこう。', lines: [eq('y', sqMx(p.q))] }),
  start: () => '表をつくって、グラフをかく',
  solve: solveGraph,
};

/* ---- 式とグラフを組にする（which） ---- */

const KANA = ['ア', 'イ', 'ウ', 'エ'];
interface WhichP {
  k: 'which';
  /** 打った順の式 */
  qs: Sq[];
  /** ア・イ・ウ… が、何番目の式か */
  ord: number[];
}
/** 何本かの放物線が、どれも見分けられる範囲 */
function manyPlane(qs: readonly Sq[], h: number = 246): Plane {
  const A = qs.map((q) => Math.abs(qnum(q.a))),
    hi = Math.max(...A),
    lo = Math.min(...A);
  const Y = Math.max(hi * 1.6, Math.min(8, hi * 6), lo * 4),
    X = Math.min(Math.sqrt((Y * 0.95) / lo), Math.sqrt(Y / hi) * 4.5);
  const pos = qs.some((q) => q.a.n > 0),
    neg = qs.some((q) => q.a.n < 0);
  const sx = niceStep(X, 4),
    sy = niceStep(Y, 4);
  return new Plane({ x: [-X * 1.08, X * 1.08], y: [neg ? -Y : -Y * 0.12, pos ? Y : Y * 0.12], sx, sy, nx: sx, ny: sy, h });
}
function solveWhich(p: WhichP): ReturnType<Mod<WhichP>['solve']> {
  const { qs, ord } = p,
    b = steps(),
    g = manyPlane(qs);
  const cur = ord.map((i, c) => ({ q: qs[i], c, name: KANA[c] }));
  const nameOf = (i: number): string => KANA[ord.indexOf(i)];
  const E = (q: Sq): string => `y=${sqMx(q)}`;
  const curves = cur.map(({ q, c }) => g.parab(`c${c}`, qnum(q.a), { pen: 'a' }));
  /* 名札は、はじめに1回だけ場所を決める */
  const tagAt: El[][] = [];
  for (const { q, c, name } of cur) tagAt.push(nameCurve(g, `n${c}`, curves[c], name, { pen: q.a.n > 0 ? 'a' : 'e', size: 17, avoid: [...curves.filter((_, i) => i !== c), ...tagAt.flat()] }));
  const done = new Set<number>();
  const fig = (a: string, o: { on?: (c: number) => boolean; dots?: boolean; col?: boolean } = {}): Scene =>
    g.scene(
      [
        ...cur.map(({ q, c }) => ({ ...curves[c], pen: o.col && q.a.n < 0 ? 'e' : 'a', o: !o.on || o.on(c) ? 1 : 0.22 }) as El),
        ...(o.dots ? [seg('x1', [1, o.on && cur.some(({ q, c }) => o.on!(c) && q.a.n < 0) ? g.y0 : 0], [1, o.on && cur.some(({ q, c }) => o.on!(c) && q.a.n > 0) ? g.y1 : 0], { pen: 'b', dash: true, w: 1.6 }), ...cur.filter(({ c }) => !o.on || o.on(c)).map(({ q, c }) => dotp(`d${c}`, [1, qnum(q.a)], { pen: 'c', r: 5 }))] : []),
        ...tagAt.flat().map((e) => (e.k === 'txt' ? ({ ...e, bold: true, pen: o.col ? e.pen : 'k' } as El) : e)),
      ],
      a,
    );
  const ups = cur.filter(({ q }) => q.a.n > 0),
    downs = cur.filter(({ q }) => q.a.n < 0);
  const ask = qs.map((q, i) => ({ q, i }));
  b.start(say(`${cur.map((c) => c.name).join('・')} と、${qs.length}つの式を組にする`), { label: 'グラフと式', goal: 'グラフの形から、$a$ の符号と大きさを読み取る', desc: `見る所は2つ。**開く向き**と、**開き方の大きさ**`, fig: fig(`${qs.length}本の放物線 ${cur.map((c) => c.name).join('・')}`) });
  const names = (l: typeof cur): string => l.map((c) => c.name).join('・');
  if (ups.length && downs.length) {
    const some = ask.filter(({ q }) => q.a.n > 0).map(({ q }) => `$${E(q)}$`),
      other = ask.filter(({ q }) => q.a.n < 0).map(({ q }) => `$${E(q)}$`);
    b.add(say(`上に開く：${names(ups)}　下に開く：${names(downs)}`), {
      label: '開く向きで分ける',
      goal: '$a$ の符号で、2つの組に分ける',
      desc: `$a>0$ の ${some.join('、')} は上に開く。$a<0$ の ${other.join('、')} は下に開く`,
      fig: fig('上に開く放物線と、下に開く放物線を、色で分けた図', { col: true }),
      fresh: true,
      why: whyOpen(ups[0].q),
      quiz: choose('下に開くグラフの式は、どれ？', other.join('、'), [[some.join('、'), '$x^2$ は 0 以上。$a$ が正なら、$y$ はどんな数になる？'], ['どの式でもない', '$a$ が負の数のものは、あるかな'], ['ぜんぶ', '$a$ の符号は、ぜんぶ同じかな']]),
    });
  }
  const one = (l: typeof cur, up: boolean): void => {
    if (!l.length) return;
    const s = [...l].sort((x, y) => Math.abs(qnum(y.q.a)) - Math.abs(qnum(x.q.a)));
    const on = (c: number): boolean => l.some((z) => z.c === c);
    const word = ups.length && downs.length ? `${up ? '上' : '下'}に開く組` : 'グラフ';
    if (l.length === 1) {
      b.add(ctr(`"${s[0].name}  は  "${E(s[0].q)}`), { label: `${s[0].name} の式を決める`, goal: `${word}の式を決める`, desc: `${up ? '上' : '下'}に開くのは1つだけ。だから、${s[0].name} の式は $${E(s[0].q)}$`, fig: fig(`${s[0].name} の放物線`, { on, col: true }), fresh: true });
      done.add(s[0].c);
      return;
    }
    b.add(say(`$x=1$ の所の高さが、そのまま $a$ の値になる`), {
      label: `x＝1 の所を見る（${up ? '上' : '下'}）`,
      goal: `${word}を、$x=1$ の高さでくらべる`,
      desc: `$x=1$ のとき $y=a×1^2=a$。原点からいちばん遠い点は **${s[0].name}**`,
      fig: fig('x が 1 の所に、たての点線と点', { on, dots: true, col: true }),
      fresh: true,
      why: whyWide(),
      quiz: choose(`$${E(s[0].q)}$ のグラフは、開き方がどうなる？`, `${word === 'グラフ' ? 'この中' : 'この組の中'}で、開き方がいちばん**小さい**（細い）`, [[`${word === 'グラフ' ? 'この中' : 'この組の中'}で、開き方がいちばん**大きい**`, '$x=1$ のときの $y$ が大きいと、グラフは急に上がる？ ゆっくり上がる？'], ['どれも同じ開き方', '$a$ の絶対値がちがうと、同じ $x$ での高さがちがうよ']]),
    });
    s.forEach((z) => done.add(z.c));
    b.add(
      s.map((z) => ctr(`"${z.name}  は  "${E(z.q)}`)),
      {
        label: `${up ? '上' : '下'}に開く式を決める`,
        goal: '$a$ の絶対値が大きい順に、細いグラフから決める',
        desc: `細い順に ${s.map((z) => z.name).join('、')}。$a$ の絶対値が大きい順は $${s.map((z) => E(z.q)).join('$、$')}$`,
        fig: fig(`${s.map((z) => z.name).join('、')} の順に、開き方が大きくなる`, { on, dots: true, col: true }),
        fresh: true,
        quiz: choose(`$${E(s[s.length - 1].q)}$ のグラフは、どれ？`, s[s.length - 1].name, cur.filter((z) => z !== s[s.length - 1]).sort((x, y) => (on(x.c) ? 0 : 1) - (on(y.c) ? 0 : 1)).map((z): [string, string] => [z.name, on(z.c) ? '$a$ の絶対値が小さいと、開き方はどうなる？' : '開く向きを、もう一度見よう'])),
      },
    );
  };
  one(ups, true);
  one(downs, false);
  const w = cur[0];
  return b.done({ answer: ask.map(({ q, i }) => `$${E(q)}$ は **${nameOf(i)}**`).join('、'), check: `たとえば ${w.name}：$x=1$ のときの高さが $${nMx(w.q.a, w.q.dec)}$ で、式の $a$ と同じになっている。`, doneGoal: 'グラフと式が、ぜんぶ組になった！' });
}
/** a の絶対値と開き方 */
export const whyWide = (): Why => {
  const g = new Plane({ x: [-3.4, 3.4], y: [-0.6, 6], sx: 1, sy: 1, nx: 1, ny: 2, h: 210 });
  const c = (a: number, id: string, pen: Pen, o: number = 1): El => g.parab(id, a, { pen, o });
  const pt = (a: number, id: string, pen: Pen): El => dotp(id, [1, a], { pen, r: 5 });
  const v = seg('v', [1, 0], [1, 6], { pen: 'g', dash: true, w: 1.6 });
  return why('a が大きいと、なぜ細くなるの？', '同じ $x$ での高さが、$a$ 倍になるから。$a$ の**絶対値が大きいほど**、すぐに $x$ 軸からはなれて、**開き方は小さく**なる。', [{ play: [g.scene([v, c(0.5, 'p', 'c'), pt(0.5, 'dp', 'c')], 'y＝1/2 x² のグラフ'), g.scene([v, c(0.5, 'p', 'c'), pt(0.5, 'dp', 'c'), c(1, 'q', 'a'), pt(1, 'dq', 'a')], 'y＝x² を重ねた図'), g.scene([v, c(0.5, 'p', 'c'), pt(0.5, 'dp', 'c'), c(1, 'q', 'a'), pt(1, 'dq', 'a'), c(3, 'r', 'e'), pt(3, 'dr', 'e')], 'y＝3x² を重ねた図。いちばん細い')], note: '緑 $y=[1/2]x^2$、青 $y=x^2$、赤 $y=3x^2$。$x=1$ の高さが、$a$ と同じ' }], '「$a$ が大きいほど、大きく開く」と思うまちがいが、とても多いよ。');
};
export const whichMod: Mod<WhichP> = {
  kind: {
    k: 'which',
    name: '式とグラフの組',
    group: 'グラフ',
    sub: '開く向きと開き方で見分ける',
    form: '$y=ax^2$ の $a$ の値が\n{0}\nのグラフを見分ける',
    f: [{ name: 'a の値のならび', keys: [',', 'frac'], ops: '-.', size: 'full' }],
    ex: [vals('which', ['2,[1/2],-1']), vals('which', ['1,3,-[1/3],-2']), vals('which', ['[1/4],1,2'])],
    note: '$a$ の値を「,」で区切って、2〜4つ',
    preview: (v) => {
      try {
        const p = whichMod.read(v) as WhichP;
        const g = manyPlane(p.qs, 200);
        return g.scene(p.qs.map((q, i) => g.parab(`c${i}`, qnum(q.a), { pen: q.a.n > 0 ? 'a' : 'e' })), `${p.qs.length}本の放物線`);
      } catch {
        return null;
      }
    },
  },
  read: (v) => {
    const as = rList(v.f[0], 'a の値のならび', { minLen: 2, maxLen: 4, max: 50, nz: true });
    if (as.some((a, i) => as.findIndex((z) => qeq(z, a)) !== i)) throw new UserError('同じ a が2つあります。ちがう数をならべてください');
    const A = as.map((a) => Math.abs(qnum(a)));
    if (Math.max(...A) / Math.min(...A) > 20) throw new UserError('a の大きさがちがいすぎて、1つの図に入りません。いちばん大きいものが、いちばん小さいものの 20倍までになるようにしてください');
    for (const s of [1, -1]) {
      const B = as.filter((a) => a.n * s > 0).map((a) => Math.abs(qnum(a))).sort((x, y) => x - y);
      if (B.some((x, i) => i > 0 && x / B[i - 1] < 1.3)) throw new UserError('a の値が近すぎて、図では見分けられません。もう少しはなれた数にしてください');
    }
    const dec = decOf(v, ...as);
    const r = seeded(`which/${as.map((a) => `${a.n}/${a.d}`).join()}`),
      ord = as.map((_, i) => i);
    for (let i = ord.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [ord[i], ord[j]] = [ord[j], ord[i]];
    }
    return { k: 'which', qs: as.map((a) => sq(a, dec)), ord };
  },
  text: (p) => `放物線を見分ける（a＝${p.qs.map((q) => alt(nMx(q.a, q.dec))).join('、')}）`,
  ask: (p) => ({ text: `下の図の ${p.qs.map((_, i) => KANA[i]).join('・')} は、次の関数のグラフである。それぞれ、どの式のグラフか。`, lines: p.qs.length > 2 ? [ctr(p.qs.slice(0, 2).map((q) => `y=${sqMx(q)}`).join('"   "')), ctr(p.qs.slice(2).map((q) => `y=${sqMx(q)}`).join('"   "'))] : [ctr(p.qs.map((q) => `y=${sqMx(q)}`).join('"   "'))] }),
  start: () => '開く向きと開き方で、グラフを見分ける',
  solve: solveWhich,
};

/* ---- 2つのグラフをくらべる（cmp） ---- */

interface CmpP {
  k: 'cmp';
  a: Sq;
  b: Sq;
}
function solveCmp(p: CmpP): ReturnType<Mod<CmpP>['solve']> {
  const { a: A, b: B } = p,
    b = steps(),
    g = manyPlane([A, B]);
  const [x, y] = [Math.abs(qnum(A.a)), Math.abs(qnum(B.a))];
  const same = A.a.n > 0 === B.a.n > 0,
    mirror = Math.abs(x - y) < 1e-12,
    thin = x > y ? A : B,
    fat = x > y ? B : A;
  const NA = num(A.dec),
    NB = num(B.dec);
  const cA = g.parab('p', qnum(A.a), { pen: 'a' }),
    cB = g.parab('q', qnum(B.a), { pen: 'e' });
  const tA = nameCurve(g, 'pn', cA, `y=${sqMx(A)}`, { pen: 'a', avoid: [cB] }),
    tB = nameCurve(g, 'qn', cB, `y=${sqMx(B)}`, { pen: 'e', avoid: [cA, ...tA] });
  const all = [cA, cB, ...tA, ...tB];
  const dots = (xs: number[]): El[] => xs.flatMap((v) => [seg(`s${v}`, [v, Math.min(0, qnum(A.a) * v * v, qnum(B.a) * v * v)], [v, Math.max(0, qnum(A.a) * v * v, qnum(B.a) * v * v)], { pen: 'g', dash: true, w: 1.6 }), dotp(`u${v}`, [v, qnum(A.a) * v * v], { pen: 'a', r: 5 }), dotp(`w${v}`, [v, qnum(B.a) * v * v], { pen: 'e', r: 5 })]);
  const D = (q: Sq): string => (q.a.n > 0 ? '上' : '下');
  b.start([eq('y', sqPen(A)), eq('y', `#e{${sqMx(B)}}`)], { label: '2つの式', goal: 'グラフの向きと、開き方をくらべる', desc: '見る所は、$a$ の**符号**と、$a$ の**絶対値**', fig: g.scene([], '何もかいていない座標平面') });
  b.add(say(same ? `どちらも**${D(A)}に開く**` : `$y=${sqMx(A)}$ は**${D(A)}**、$y=${sqMx(B)}$ は**${D(B)}**に開く`), {
    label: '開く向きをくらべる',
    goal: '$a$ の符号で、開く向きを決める',
    desc: `$a>0$ なら上、$a<0$ なら下に開く。${same ? `どちらの $a$ も${A.a.n > 0 ? '正' : '負'}の数` : '2つの $a$ は、符号がちがう'}`,
    fig: g.scene(all, `青は ${altSq(A)}、赤は ${altSq(B)} のグラフ`),
    fresh: true,
    why: whyOpen(A),
    quiz: choose('開く向きは、どうなる？', same ? `どちらも${D(A)}に開く` : `$y=${sqMx(A)}$ は${D(A)}、$y=${sqMx(B)}$ は${D(B)}`, same ? [[`どちらも${A.a.n > 0 ? '下' : '上'}に開く`, '$a$ の符号を見よう'], ['1つは上、1つは下に開く', '2つの $a$ の符号は、同じかな']] : [['どちらも上に開く', '$a$ が負の数のものは、どうなるかな'], ['どちらも下に開く', '$a$ が正の数のものは、どうなるかな'], [`$y=${sqMx(A)}$ は${D(B)}、$y=${sqMx(B)}$ は${D(A)}`, '$x=1$ を入れると、$y$ は正の数？ 負の数？']]),
  });
  b.add([ctr(`"x=1 のとき  "#a{y=${NA(A.a)}}"、"#e{y=${NB(B.a)}}`)], {
    label: '同じ x で高さをくらべる',
    goal: '$x=1$ のとき、$x$ 軸からどれだけはなれるかを見る',
    desc: mirror ? '$x$ 軸からの距離は同じで、上と下にある' : `$x$ 軸から遠いのは $y=${sqMx(thin)}$ のほう`,
    fig: g.scene([...all, ...dots([1])], 'x が 1 の所で、2つのグラフの高さをくらべた図'),
    fresh: true,
  });
  b.add(say(mirror ? '開き方は**同じ**。$x$ 軸で折ると、ぴったり重なる' : `$a$ の絶対値が大きい $y=${sqMx(thin)}$ のほうが、開き方が**小さい**`), {
    label: '開き方をくらべる',
    goal: '$a$ の絶対値で、開き方の大きさを決める',
    desc: mirror ? '$a$ の絶対値が等しくて、符号だけがちがう2つのグラフは、**$x$ 軸について対称**' : '$a$ の絶対値が大きいほど、すぐに $x$ 軸からはなれるので、細くなる',
    fig: g.scene([...all, ...(mirror ? [seg('mx', [g.x0, 0], [g.x1, 0], { pen: 'd', w: 3.4, o: 0.6 })] : dots([1]))], mirror ? '2つのグラフは、x 軸について対称' : '開き方のちがう2つの放物線'),
    fresh: true,
    why: mirror ? why('なぜ、x 軸で折ると重なるの？', `どの $x$ でも、2つの $y$ は**符号だけがちがう**。だから、$x$ 軸から同じだけはなれて、上と下にある。`, [{ lines: [ctr(`"x=2 のとき  "${NA(yAt(A, 2))}"  と  "${NB(yAt(B, 2))}`)], note: '絶対値が同じで、符号がちがう' }, { play: [g.scene([...all, ...dots([1])], 'x が 1 の点'), g.scene([...all, ...dots([1, ...(g.x1 > 2 && Math.abs(qnum(A.a)) * 4 < g.y1 ? [2] : [])])], 'ほかの x でも、上下に同じだけはなれている')] }], '「$y$ 軸について対称」は、1つの放物線の左と右のこと。まちがえないようにしよう。') : whyWide(),
    quiz: mirror ? choose('2つのグラフの関係は？', '$x$ 軸について対称', [['$y$ 軸について対称', 'どの線で折ると、もう1つのグラフに重なるかな'], ['原点を通る、同じグラフ', '$x=1$ のときの $y$ を、くらべてみよう']]) : choose('開き方が小さい（細い）のは、どちら？', `$y=${sqMx(thin)}$`, [[`$y=${sqMx(fat)}$`, '$a$ の**絶対値**をくらべよう。大きいほど、急に $x$ 軸からはなれるよ'], ['どちらも同じ', '$x=1$ のときの $y$ を、くらべてみよう']]),
  });
  return b.done({ answer: mirror ? `$y=${sqMx(A)}$ は${D(A)}、$y=${sqMx(B)}$ は${D(B)}に開く。開き方は同じで、**$x$ 軸について対称**` : `${same ? `どちらも${D(A)}に開く` : `$y=${sqMx(A)}$ は${D(A)}、$y=${sqMx(B)}$ は${D(B)}に開く`}。開き方は $y=${sqMx(thin)}$ のほうが**小さい**`, check: `$x=2$ でくらべても、$${NA(yAt(A, 2))}$ と $${NB(yAt(B, 2))}$。${mirror ? '絶対値が同じで、符号だけがちがう。' : `$y=${sqMx(thin)}$ のほうが、$x$ 軸から遠い。`}どちらも、頂点は原点、軸は $y$ 軸。`, doneGoal: '2つの放物線のちがいが分かった！' });
}
export const cmpMod: Mod<CmpP> = {
  kind: {
    k: 'cmp',
    name: '2つをくらべる',
    group: 'グラフ',
    sub: '向き・開き方・対称',
    form: '$y=$ {0} と\n$y=$ {1} のグラフ',
    f: [{ name: '1つめの式', keys: ['x', 'sq', 'frac'], ops: '-.', size: 'l' }, { name: '2つめの式', keys: ['x', 'sq', 'frac'], ops: '-.', size: 'l' }],
    ex: [vals('cmp', ['2x^2', '-2x^2']), vals('cmp', ['x^2', '3x^2']), vals('cmp', ['-2x^2', '[1/2]x^2']), vals('cmp', ['-[1/3]x^2', '-x^2'])],
  },
  read: (v) => {
    const a = rSq(v.f[0], '1つめの式'),
      b = rSq(v.f[1], '2つめの式');
    if (qeq(a.a, b.a)) throw new UserError('2つの式が同じです。ちがう式を入れてください');
    const r = Math.abs(qnum(a.a) / qnum(b.a));
    if (r > 20 || r < 1 / 20) throw new UserError('a の大きさがちがいすぎて、1つの図に入りません。大きいほうが、小さいほうの 20倍までになるようにしてください');
    return { k: 'cmp', a, b };
  },
  text: (p) => `${altSq(p.a)} と ${altSq(p.b)} をくらべる`,
  ask: (p) => ({ text: '次の2つの関数のグラフについて、開く向きと、開き方の大きさをくらべよう。', lines: [eq('y', sqMx(p.a)), eq('y', sqMx(p.b))] }),
  start: () => '2つの放物線をくらべる',
  solve: solveCmp,
};

/* ---- 増減と、最大・最小（mono） ---- */

interface MonoP {
  k: 'mono';
  q: Sq;
  side: 'n' | 'p';
}
function solveMono(p: MonoP): ReturnType<Mod<MonoP>['solve']> {
  const { q, side } = p,
    N = num(q.dec),
    b = steps(),
    up = q.a.n > 0,
    neg = side === 'n';
  const a = Math.abs(qnum(q.a)),
    X = a >= 3 ? 2 : a >= 0.5 ? 3 : a >= 0.2 ? 4 : 6;
  const F = new GFig(q, [X]);
  const inc = up !== neg;
  const half = (s: 'n' | 'p', o: number = 1): El => F.g.fn(s === 'n' ? 'hn' : 'hp', fOf(q), { pen: 'a', o, ...(s === 'n' ? { to: 0 } : { from: 0 }) });
  const [f0, f1] = neg ? [-X, -X / 8] : [X / 8, X];
  const ball = (x: number): El[] => {
    const P = F.p(x);
    return [seg('bx', [P[0], 0], P, { pen: 'b', dash: true, w: 1.6 }), seg('by', P, [0, P[1]], { pen: 'c', dash: true, w: 1.6 }), dotp('bb', P, { pen: 'e', r: 6.5, hot: true })];
  };
  const rng = neg ? 'x<0' : 'x>0';
  const xs = neg ? [-3, -2, -1] : [1, 2, 3];
  b.start(eq('y', sqPen(q)), { label: '問題の式', goal: `$${rng}$ の範囲で、$y$ が増えるか減るかを調べる`, desc: 'まず、グラフがどちらに開くかを見る', fig: F.scene([half('n'), half('p')], `${altSq(q)} のグラフ`) });
  b.add(say(`$${rng}$ の範囲は、$y$ 軸の**${neg ? '左' : '右'}がわ**`), {
    label: '見る範囲を決める',
    goal: `$${rng}$ の所だけを見る`,
    desc: `グラフの${neg ? '左' : '右'}半分だけを使う`,
    fig: F.scene([half('n', neg ? 1 : 0.2), half('p', neg ? 0.2 : 1)], `グラフの${neg ? '左' : '右'}半分だけがこい`),
    fresh: true,
    why: why('なぜ、x＝0 の前と後で分けるの？', '放物線は、**頂点（原点）で向きが変わる**から。左と右では、増え方が反対になる。', [{ play: [-X, 0, X].map((x) => F.scene([half('n'), half('p'), ...ball(x)], `点が x＝${x} の所にある`.replace('-', '−'))), note: `左から右へ進むと、${up ? '下がって、原点で止まり、また上がる' : '上がって、原点で止まり、また下がる'}` }], 'グラフ全体で「増加する」「減少する」とは言えないよ。'),
    quiz: choose(`$${rng}$ の範囲は、グラフのどこ？`, `$y$ 軸の${neg ? '左' : '右'}がわ`, [[`$y$ 軸の${neg ? '右' : '左'}がわ`, '$x$ 軸の目もりで、負の数と正の数の場所を見よう'], [`$x$ 軸の${up ? '下' : '上'}がわ`, 'それは $y$ の符号のこと。$x$ の範囲を見よう']]),
  });
  b.add(ctr(`y"："${xs.map((x) => `#c{${N(yAt(q, x))}}`).join('" → "')}`), {
    label: '点を右へ動かす',
    goal: '$x$ が増えるとき、$y$ がどう変わるかを見る',
    desc: `$x$ が $${xs.join('$、$')}$ と増えると、$y$ は**${inc ? '増える' : '減る'}**`,
    fig: F.scene([half('n', neg ? 1 : 0.2), half('p', neg ? 0.2 : 1), ...ball(f1)], `点が、グラフの上を右へ動いた。高さは${inc ? '上がった' : '下がった'}`),
    tween: (t) => F.scene([half('n', neg ? 1 : 0.2), half('p', neg ? 0.2 : 1), ...ball(f0 + (f1 - f0) * t)], '点が右へ動く'),
    ms: 2000,
    fresh: true,
    quiz: choose('$x$ が増えると、$y$ はどうなる？', inc ? '増加する' : '減少する', [[inc ? '減少する' : '増加する', 'グラフを、**左から右へ**なぞってみよう'], ['変わらない', '$x$ に2つの数を入れて、$y$ をくらべてみよう']]),
  });
  b.add(say(up ? '$x=0$ のとき、$y$ は**最小値 $0$**。最大値は**ない**' : '$x=0$ のとき、$y$ は**最大値 $0$**。最小値は**ない**'), {
    label: '最大値・最小値を見る',
    goal: '$y$ がいちばん大きい所・小さい所をさがす',
    desc: `頂点が、いちばん${up ? '低い' : '高い'}所。${up ? '上' : '下'}へは、どこまでも続く`,
    fig: F.scene([half('n'), half('p'), dotp('o', [0, 0], { pen: 'e', r: 7, hot: true })], `原点が、いちばん${up ? '低い' : '高い'}点`),
    fresh: true,
    why: why(`なぜ、最${up ? '大' : '小'}値はないの？`, `$x$ を大きくすれば、$y$ はどこまでも${up ? '大きく' : '小さく'}なる。「これがいちばん」という数が無い。`, [{ lines: [10, 100].map((x) => eq('y', subLine(q, x, 'k', 'k'))), note: `$x$ をもっと大きくすれば、もっと${up ? '大きい' : '小さい'}数になる` }], `$x$ の変域が決まっているときは、最${up ? '大' : '小'}値もあるよ。`),
    quiz: choose('$x$ がどんな数でもよいとき、正しいのは？', up ? '最小値は $0$、最大値はない' : '最大値は $0$、最小値はない', [[up ? '最大値は $0$、最小値はない' : '最小値は $0$、最大値はない', '原点は、グラフのいちばん高い所？ 低い所？'], ['最大値も最小値も $0$', '$x=1$ を入れたときの $y$ も、見てみよう'], ['最大値も最小値もない', '頂点の所を見てみよう']]),
  });
  return b.done({ answer: `$${rng}$ のとき、$x$ が増加すると $y$ は**${inc ? '増加' : '減少'}する**。最${up ? '小' : '大'}値は $0$（$x=0$）、最${up ? '大' : '小'}値はない`, check: `反対がわの $${neg ? 'x>0' : 'x<0'}$ では、$y$ は${inc ? '減少' : '増加'}する。左右の形が同じなので、増減は反対になる。`, doneGoal: '増えるか減るかが、グラフで分かった！' });
}
export const monoMod: Mod<MonoP> = {
  kind: {
    k: 'mono',
    name: '値の増減',
    group: 'グラフ',
    sub: '増える・減る、最大と最小',
    form: '$y=$ {0} で、{a} のとき',
    f: [{ name: '式', keys: ['x', 'sq', 'frac'], ops: '-.', size: 'l' }],
    o: [{ name: 'x の範囲', items: [{ v: 'n', t: 'x＜0' }, { v: 'p', t: 'x＞0' }] }],
    ex: [vals('mono', ['2x^2'], ['n']), vals('mono', ['-x^2'], ['p']), vals('mono', ['-[1/2]x^2'], ['n'])],
  },
  read: (v) => ({ k: 'mono', q: rSq(v.f[0]), side: rOpt(v, 0, ['n', 'p']) }),
  text: (p) => `${altSq(p.q)} の値の増減（x${p.side === 'n' ? '＜' : '＞'}0）`,
  ask: (p) => ({ text: `次の関数で、$x${p.side === 'n' ? '<' : '>'}0$ の範囲では、$x$ が増加すると $y$ は増加するか、減少するか。また、$y$ の最大値・最小値も答えよう。`, lines: [eq('y', sqMx(p.q))] }),
  start: () => '$y$ の増減と、最大・最小を調べる',
  solve: solveMono,
};

/* ---- 性質に合う関数をえらぶ（sel） ---- */

type Fam = 'pro' | 'lin' | 'inv' | 'sq';
interface Fn {
  fam: Fam;
  a: Rat;
  b: Rat;
  dec: boolean;
}
const FAM: Record<Fam, string> = { pro: '比例', lin: '一次関数', inv: '反比例', sq: '2乗に比例' };
const fnMx = (f: Fn): string => {
  if (f.fam === 'inv') return f.a.n < 0 ? `-[${nMx(qneg(f.a), f.dec)}/x]` : `[${nMx(f.a, f.dec)}/x]`;
  if (f.fam === 'sq') return coefMx(f.a, 'x^2', true, f.dec);
  return coefMx(f.a, 'x', true, f.dec) + (f.b.n ? sMx(f.b, f.dec) : '');
};
const fnVal = (f: Fn, x: number): number => {
  const a = qnum(f.a);
  return f.fam === 'inv' ? a / x : f.fam === 'sq' ? a * x * x : a * x + qnum(f.b);
};
interface Cond {
  v: string;
  t: string;
  /** 当てはまるか */
  ok: (f: Fn) => boolean;
  /** なぜそうなるか（関数ごとの一言） */
  say: (f: Fn) => string;
}
const CONDS: Cond[] = [
  { v: 'org', t: 'グラフが原点を通る', ok: (f) => f.fam === 'sq' || f.fam === 'pro', say: (f) => (f.fam === 'inv' ? '$x=0$ のときの $y$ が無い' : f.fam === 'lin' ? `$x=0$ のとき $y=${nMx(f.b, f.dec)}$` : '$x=0$ のとき $y=0$') },
  { v: 'sym', t: 'グラフがy軸について対称', ok: (f) => f.fam === 'sq', say: (f) => (f.fam === 'sq' ? '$x=1$ と $x=-1$ で、$y$ が同じ' : '$x=1$ と $x=-1$ で、$y$ がちがう') },
  { v: 'con', t: '変化の割合が一定', ok: (f) => f.fam === 'lin' || f.fam === 'pro', say: (f) => (f.fam === 'lin' || f.fam === 'pro' ? '直線なので、いつも同じ傾き' : '曲線なので、場所によって変わる') },
  { v: 'dec', t: 'x＞0 で、xが増えるとyは減る', ok: (f) => (f.fam === 'inv' ? f.a.n > 0 : f.a.n < 0), say: (f) => ((f.fam === 'inv' ? f.a.n > 0 : f.a.n < 0) ? '$y$ 軸の右がわで、下がっていく' : '$y$ 軸の右がわで、上がっていく') },
  { v: 'inc', t: 'x＞0 で、xが増えるとyも増える', ok: (f) => (f.fam === 'inv' ? f.a.n < 0 : f.a.n > 0), say: (f) => ((f.fam === 'inv' ? f.a.n < 0 : f.a.n > 0) ? '$y$ 軸の右がわで、上がっていく' : '$y$ 軸の右がわで、下がっていく') },
];
/** 性質の文を、式の記法をつけて書く（x＞0 → $x>0$） */
const condMx = (c: Cond): string => c.t.replace(/x＞0 |x|y/g, (s) => (s === 'x＞0 ' ? '$x>0$ ' : `$${s}$`)).replace(/([^、「])(\$[xy]\$)/g, '$1 $2').replace(/(\$[xy]\$)(?=[^ ])/g, '$1 ');
interface SelP {
  k: 'sel';
  fs: Fn[];
  c: Cond;
}
/** 小さなグラフを、2つずつならべる */
function selFig(fs: readonly Fn[], o: { show: boolean; judged: readonly (boolean | null)[]; hot?: number; right?: boolean }, a: string): Scene {
  const els: El[] = [],
    W = 152,
    H = 96;
  fs.forEach((f, i) => {
    const X = 4 + (i % 2) * 167,
      Y = 4 + Math.floor(i / 2) * (H + 8),
      j = o.judged[i];
    els.push(boxAt(`b${i}`, X, Y, W, H, { pen: j === true ? 'c' : 'g', fill: j === true ? 0.14 : 0.03, w: o.hot === i ? 3 : 1.4, hot: o.hot === i }));
    els.push(txt(`k${i}`, at(X + 16, Y + 16), KANA[i], { bold: true, size: 15 }));
    const A = Math.abs(qnum(f.a)),
      far = f.fam === 'inv' ? A : f.fam === 'sq' ? A * 4 : Math.max(A * 3, Math.abs(qnum(f.b)) * 1.6);
    const g = new Plane({ x: [-3, 3], y: [-far, far], noO: true });
    const B = new Board(g, { x: X + 28, y: Y + 26, w: W - 40, h: H - 32 }, `g${i}`);
    els.push(txt(`e${i}`, at(X + 84, Y + 14), `y=${fnMx(f)}`, { size: fnMx(f).includes('[') ? 11 : 14, o: j === false ? 0.5 : 1 }));
    if (o.show) {
      const line = f.fam === 'inv' ? g.hyper('f', qnum(f.a), { pen: 'a' }) : [g.fn('f', (x) => fnVal(f, x), { pen: 'a' })];
      els.push(...B.put([seg('x', [-3, 0], [3, 0], { pen: 'k', w: 1.3 }), seg('y', [0, -far], [0, far], { pen: 'k', w: 1.3 }), ...line.map((e) => ({ ...e, o: j === false ? 0.4 : 1 }) as El)]));
    }
    if (j !== null && j !== undefined) els.push(txt(`j${i}`, at(X + W - 16, Y + 18), j ? '"○"' : '"×"', { bold: true, size: 17, pen: j ? 'c' : 'e' }));
  });
  return paper(els, 4 + Math.ceil(fs.length / 2) * (H + 8), a);
}
/** 比例・一次関数・反比例・y＝ax² の見くらべ表 */
export function famTable(): Scene {
  const t = table('t', [['', '比例', '一次関数', { v: 'y=ax^2', pen: 'a' }], ['グラフ', '直線', '直線', { v: '放物線', pen: 'a' }], ['原点', '通る', '"通らない*"', { v: '頂点が原点', pen: 'a' }], ['x>0"で増減"', '"増加 か 減少"', '"増加 か 減少"', { v: '"増加 か 減少"', pen: 'a' }], ['変化の割合', { v: '一定', pen: 'c' }, { v: '一定', pen: 'c' }, { v: '変わる', pen: 'e', bold: true }]], { head: 'both', rowH: 32, size: 12, cols: [23, 24, 24, 29] });
  return paper([...t.els, txt('n', at(163, t.h + 14), '"* 一次関数 y=ax+b で、b が 0 でないとき"', { size: 11, pen: 'g' })], t.h + 26, '比例・一次関数・2乗に比例する関数の、グラフ・原点・増減・変化の割合の表');
}
function solveSel(p: SelP): ReturnType<Mod<SelP>['solve']> {
  const { fs, c } = p,
    b = steps(),
    n = fs.length,
    oks = fs.map((f) => c.ok(f)),
    none: (boolean | null)[] = fs.map(() => null);
  const names = (l: number[]): string => l.map((i) => KANA[i]).join('、');
  b.start(say(`「**${condMx(c)}**」`), { label: 'さがす性質', goal: 'どんな関数なら、この性質をもつかを考える', desc: '式の形から、グラフを思いうかべる', fig: selFig(fs, { show: false, judged: none }, `${n}つの関数の式`) });
  const kinds = [...new Set(fs.map((f) => f.fam))];
  b.add(kinds.map((k) => say(`${FAM[k]}：${names(fs.map((_, i) => i).filter((i) => fs[i].fam === k))}`)), {
    label: '式の形で仲間に分ける',
    goal: '式の形から、関数の種類とグラフの形を決める',
    desc: '$ax^2$ は放物線、$ax$ や $ax+b$ は直線、$[a/x]$ は双曲線',
    fig: selFig(fs, { show: true, judged: none }, 'それぞれの関数の、グラフのだいたいの形'),
    fresh: true,
    why: why('形を見るだけで、分かるの？', '関数の種類が分かれば、グラフの形と変わり方の**性質**も決まる。', [{ fig: famTable(), note: '$y=ax^2$ だけが、変化の割合が一定ではない（反比例も一定ではない）' }], '「変化の割合が一定」は、直線になる関数だけの性質だよ。'),
    quiz: choose(`${KANA[0]} の $y=${fnMx(fs[0])}$ のグラフは？`, fs[0].fam === 'sq' ? '放物線' : fs[0].fam === 'inv' ? '双曲線' : '直線', [fs[0].fam !== 'inv' && fs[0].fam !== 'pro' && fs[0].fam !== 'lin' ? ['直線', '$x$ の2乗があるね'] : ['放物線', '放物線になるのは、$x^2$ の式だよ'], fs[0].fam === 'inv' ? ['直線', '$x$ が分母にあるね'] : ['双曲線', '双曲線になるのは、$x$ が分母にある式だよ']]),
  });
  b.group({
    label: '1つずつ調べる',
    goal: `「${condMx(c)}」に合うかを、1つずつ見る`,
    desc: '図の ○ が、当てはまるもの',
    quiz: choose('当てはまるのは、どれ？', oks.some(Boolean) ? names(fs.map((_, i) => i).filter((i) => oks[i])) : '1つも無い', [
      ...(oks.some(Boolean) ? [[names(fs.map((_, i) => i).filter((i) => !oks[i])), '性質を、グラフの形でたしかめてみよう'] as [string, string]] : []),
      ...fs.map((_, i): [string, string] => { const s = oks.map((z, j) => (j === i ? !z : z)); const l = fs.map((_g, j) => j).filter((j) => s[j]); return [l.length ? names(l) : '1つも無い', `${KANA[i]} を、もう一度見てみよう`]; }),
    ].filter(([s]) => s)),
  });
  fs.forEach((f, i) => {
    const jd = fs.map((_, j) => (j <= i ? oks[j] : null));
    b.step(say(`${KANA[i]}：${c.say(f)}。${oks[i] ? '**当てはまる**' : '当てはまらない'}`), { label: `${KANA[i]} を調べる`, desc: `$y=${fnMx(f)}$ は${FAM[f.fam]}`, fig: selFig(fs, { show: true, judged: jd, hot: i }, `${KANA[i]} は${oks[i] ? '当てはまる' : '当てはまらない'}`), fresh: true, ...(i === 0 ? { why: selWhy(c) } : {}) });
  });
  const hit = fs.map((_, i) => i).filter((i) => oks[i]);
  const v = hit.length ? hit[0] : 0;
  return b.done({ answer: hit.length ? `**${names(hit)}**` : '当てはまるものは**無い**', check: `${KANA[v]} の $y=${fnMx(fs[v])}$ は${FAM[fs[v].fam]}。${c.say(fs[v])}。数を入れても、確かめられる。`, doneGoal: '関数の性質で、見分けられた！' });
}
function selWhy(c: Cond): Why {
  const F = new FuncFig({ xs: [-2, -1, 0, 1, 2], ys: (x) => qmul(x, x), h: 230 });
  const cv = F.g.parab('f', 1, { pen: 'a' });
  if (c.v === 'con') return why('なぜ、放物線は一定でないの？', '変化の割合は、2点を結ぶ直線の傾き。**曲がっている線**では、場所によって傾きがちがう。', [{ play: [[0, 1], [1, 2]].map(([p, q]) => F.scene({ y: 'all', on: [cv, curve('ch', [[p, p * p], [q, q * q]], { pen: 'e', w: 3, open: true })], alt: `x が ${p} から ${q} の間を結ぶ線` })), note: '$y=x^2$ では、$0$ から $1$ で $1$、$1$ から $2$ で $3$。傾きが変わっている' }], '「変化の割合が一定」を $y=ax^2$ にも使ってしまうまちがいが多いよ。');
  if (c.v === 'sym') return why('左右が同じ形になるのは、なぜ？', '$(-1)^2$ も $1^2$ も $1$。**2乗すると符号が消える**ので、左右の $y$ が同じになる。', [{ play: foldFigs(sq(Q1), 1), note: '$y$ 軸で折ると、ぴったり重なる' }]);
  if (c.v === 'org') return why('原点を通るかは、どう調べるの？', '原点は $x$ も $y$ も $0$ の点。**$x=0$ を入れて $y=0$ になるか**を見る。', [{ lines: [eq('y', '2×0^2=0'), eq('y', '2×0+3=3')], note: '$y=2x^2$ は通る。$y=2x+3$ は、$y$ 軸の $3$ を通る' }], '形だけで決めずに、$x=0$ の値で確かめよう。');
  return why('どうして、x＞0 だけを見るの？', '$y=ax^2$ は、$y$ 軸の左と右で**増減が反対**になる。だから、範囲を決めて考える。', [{ play: [F.scene({ y: [0, 1, 2], on: [cv], alt: 'y＝x² の左半分' }), F.scene({ y: 'all', on: [cv], alt: 'y＝x² の右半分も見る' })], note: '$y=x^2$ は、左では減り、右では増える' }], '$a$ が負の数なら、増減も反対になるよ。');
}
/** 1つの欄から、関数を1つ読む */
function readFn(v: Vals, i: number): Fn {
  const name = `${KANA[i]} の式`,
    s = nodesStr(v.f[i]);
  const m = /^(-?)\[(-?\d+(?:\.\d+)?)\/x\]$/.exec(s);
  const dec = s.includes('.');
  if (m) {
    const a = rNum(v.f[i].flatMap((n) => (n.t === 'f' ? n.n : [])), name, { max: 100, nz: true });
    return { fam: 'inv', a: m[1] ? qneg(a) : a, b: Q(0), dec };
  }
  const p = rPoly(v.f[i], name, { vars: 'x', maxDeg: 2 }),
    [A, B, C] = [coefOf(p, 'x', 2), coefOf(p, 'x', 1), coefOf(p, 'x', 0)];
  if (pdeg(p) < 1) throw new UserError(`${name}に x がありません。2x² や 3x＋1 のような式を入れてください`);
  if (A.n && (B.n || C.n)) throw new UserError(`${name}は、x² のほかの項があります。ここでは、ax²・ax＋b・a/x の形の式が使えます`);
  checkSize(name, A.n ? A : B, 100, 20);
  checkSize(name, C, 100, 20);
  return A.n ? { fam: 'sq', a: A, b: Q(0), dec } : { fam: C.n ? 'lin' : 'pro', a: B, b: C, dec };
}
export const selMod: Mod<SelP> = {
  kind: {
    k: 'sel',
    name: '性質でえらぶ',
    group: 'グラフ',
    sub: '比例・一次関数との見くらべ',
    form: '「{a}」もの\nア $y=$ {0}\nイ $y=$ {1}\nウ $y=$ {2}\nエ $y=$ {3}',
    f: KANA.map((k) => ({ name: `${k} の式`, keys: ['x' as const, 'sq' as const, 'frac' as const], ops: '+-.', size: 'l' as const })),
    o: [{ name: 'さがす性質', items: CONDS.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('sel', ['2x^2', '-3x', '2x+1', '-[1/2]x^2'], ['org']), vals('sel', ['-x^2', '4x-3', '3x^2', '-2x'], ['con']), vals('sel', ['-2x^2', '3x', '[6/x]', 'x^2'], ['dec']), vals('sel', ['x+2', '-3x^2', '5x', '[1/4]x^2'], ['sym'])],
    note: '$ax^2$・$ax+b$・$[a/x]$ の形の式が使える',
  },
  read: (v) => {
    const fs = KANA.map((_, i) => readFn(v, i)),
      ks = fs.map(fnMx);
    if (new Set(ks).size < 4) throw new UserError('同じ式が2つあります。4つとも、ちがう式を入れてください');
    if (fs.some((f) => plainLen(fnMx(f)) > 9)) throw new UserError('式が長すぎます。もう少し短い式にしてください');
    return { k: 'sel', fs, c: CONDS.find((c) => c.v === rOpt(v, 0, CONDS.map((z) => z.v)))! };
  },
  text: (p) => `「${p.c.t}」関数をえらぶ`,
  ask: (p) => ({ text: `次のア〜エの関数のうち、「${condMx(p.c)}」ものを、すべてえらぼう。`, lines: [ctr(`"ア  "y=${fnMx(p.fs[0])}"    イ  "y=${fnMx(p.fs[1])}`), ctr(`"ウ  "y=${fnMx(p.fs[2])}"    エ  "y=${fnMx(p.fs[3])}`)] }),
  start: () => '性質に合う関数を、ぜんぶえらぶ',
  solve: solveSel,
};
const plainLen = (s: string): number => alt(s).length;
