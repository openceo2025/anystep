/* いろいろな問題：投げ上げ・対角線・総当たり・規則性。
 *   対角線と総当たりは「1つから出る線を数える → 全部で数える → 2回ずつ数えているので 2 でわる」という同じ考え方。 */
import { Q, type Rat, qdiv, qmul } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, table } from '../../figure/chart.ts';
import { circ, dotp, seg, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { boxAt, sheet } from '../../figure/story.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { Quad } from '../../kit/quad.ts';
import { Story, name } from '../../kit/story.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { approx, askAns, askE, askQ, isInt, lab, nd, num, nx, path, r1, solvePick, stamp, td, whyPick, type Rt, type Word } from './word.ts';

/** 文の中の解。「$-5$ は」「$√3$（およそ 1.7）は」 */
const val = (r: Rt): string => `$${r.mx}$${approx(r.mx, r.v) || ' '}`;

/* ---- thr：投げ上げ ---- */

interface Thr {
  v: Rat;
  h: Rat;
  what: 'ground' | 'high';
}
/** tm は、いまの時刻（秒）。左の点線の上を動くのが本当のボール、右の曲線は「時間と高さ」 */
export function thrFig({ v, h, what }: Thr, st: number, tm: number, r?: Rt, ok: boolean = true, when: string = 't'): Scene {
  const T = num(v) / 5,
    top = num(v) ** 2 / 20,
    H = num(h),
    max = Math.max(top, H) * 1.04,
    X = 86,
    W = 196,
    Yb = 142,
    K = 118;
  const px = (t: number): number => X + (W * t) / T,
    py = (y: number): number => Yb - (K * y) / max,
    f = (t: number): number => num(v) * t - 5 * t * t,
    cl = Math.min(T, Math.max(0, tm));
  const y = f(cl);
  const pts = Array.from({ length: 41 }, (_, i): [number, number] => [px((T * i) / 40), py(f((T * i) / 40))]);
  const els: El[] = [
    seg('gd', at(12, Yb), at(300, Yb), { w: 2, enter: 'none' }),
    seg('ay', at(X, Yb), at(X, 10), { w: 1.5, ends: '>', enter: 'none' }),
    lab('ayn', X + 22, 13, '高さ', { size: 12, pen: 'g', enter: 'none' }),
    lab('axn', 304, Yb + 14, '時間', { size: 12, pen: 'g', enter: 'none' }),
    seg('tr', at(38, Yb), at(38, py(top)), { w: 1.4, dash: true, pen: 'g', enter: 'none' }),
    lab('trn', 38, Yb + 14, 'ボール', { size: 12, pen: 'g', enter: 'none' }),
    path('cv', pts, { open: true, pen: 'g', w: 2, enter: 'none' }),
  ];
  if (what === 'high') els.push(seg('hl', at(12, py(H)), at(300, py(H)), { pen: 'b', w: 1.8, dash: true, enter: 'none', ...(st === 2 ? { hot: true } : {}) }), lab('hn', 300, py(H) - 10, `${nd(h)}'m'`, { size: 13.5, pen: 'b', bold: true, anchor: 'r', enter: 'none' }));
  else els.push(lab('hn', 300, Yb - 11, `0'm'`, { size: 13.5, pen: 'b', bold: true, anchor: 'r', enter: 'none' }));
  els.push(seg('jn', at(38, py(y)), at(px(cl), py(y)), { pen: 'a', w: 1, dash: true, enter: 'none' }));
  els.push(circ('ball', at(38, py(y) - 0), 7, { pen: ok ? 'a' : 'e', fill: 0.9, enter: 'none' }), dotp('pt', at(px(cl), py(y)), { pen: ok ? 'a' : 'e', r: 5.5, enter: 'none' }));
  if (st >= 1) els.push(lab('tl', Math.min(270, Math.max(X + 26, px(cl))), Yb + 14, r ? `${/√/.test(r.mx) ? `"約"${r1(r.v)}` : r.mx}秒` : `${when}秒`, { size: 14, pen: ok ? 'a' : 'e', bold: true }));
  if (r) els.push(py(H) < 56 ? stamp(184, 116, ok) : stamp(270, 14, ok)); /* 点線の高さの文字と、重ならない所に */
  return sheet(`秒速${td(v)}mで真上に投げ上げたボール。左が本当の動き、右が時間と高さのグラフ${what === 'high' ? `。高さ${td(h)}mの所に点線` : ''}${st >= 1 && !r ? '。投げてから t 秒後' : ''}${r ? (ok ? '。解を入れると合う' : '。解を入れると合わない') : ''}`, [() => ({ els, h: Yb + 26 })]);
}
export const thr: Word<Thr> = {
  kind: {
    k: 'thr',
    name: '投げ上げ',
    group: 'いろいろな問題',
    sub: '高さが 40t−5t² のボール',
    form: '秒速 {0} m で真上に投げたボールの、\nt 秒後の高さは {0} t−5t² （m）。\n{a}のは、何秒後？\n高さ：{1} m'.replace('{0} t−5t²', '（速さ）×t−5t²'),
    f: [
      { name: '投げる速さ', ops: '.', size: 's' },
      { name: '高さ', ops: '.', size: 's' },
    ],
    o: [
      {
        name: 'きかれていること',
        items: [
          { v: 'high', t: '次の高さになる' },
          { v: 'ground', t: '地面に落ちる' },
        ],
      },
    ],
    ex: [vals('thr', [40, 60], ['high']), vals('thr', [30, ''], ['ground']), vals('thr', [20, 20], ['high'])],
    note: '「地面に落ちる」をえらんだときは、高さの欄は、空のままでよい',
  },
  make: (t) => {
    if (t.chance(0.25)) return vals('thr', [5 * t.ri(3, 9), ''], ['ground']);
    const a = t.ri(1, 4),
      b = t.ri(a + (t.chance(0.15) ? 0 : 1), 6);
    return vals('thr', [5 * (a + b), 5 * a * b], ['high']);
  },
  read: (v) => {
    const what = rOpt(v, 0, ['high', 'ground'] as const);
    if (what === 'high' && !v.f[1].length) throw new UserError('高さを入れてください');
    return { what, v: rNum(v.f[0], '投げる速さ', { pos: true, max: 1000 }), h: what === 'ground' ? Q(0) : rNum(v.f[1], '高さ', { pos: true, max: 100000 }) };
  },
  text: (p) => `秒速${td(p.v)}mの投げ上げ：${p.what === 'ground' ? '地面に落ちるのは何秒後' : `高さ${td(p.h)}mは何秒後`}`,
  ask: ({ v, h, what }) => `地上から、秒速 $${nd(v)}$ m でボールを真上に投げ上げると、$t$ 秒後の高さは、およそ $(${nx(v, 't')}-5t^2)$ m になる。${what === 'ground' ? 'ボールが地面に落ちてくるのは、投げ上げてから何秒後？' : `ボールの高さが $${nd(h)}$ m になるのは、投げ上げてから何秒後？`}`,
  start: ({ what }) => (what === 'ground' ? '地面に落ちるまでの時間を求める' : 'その高さになる時間を求める'),
  solve(p) {
    const { v, h, what } = p,
      s = new Story(),
      g = what === 'ground',
      T = num(v) / 5,
      /* 答えと重ならない時刻で止めて見せる */
      hAt = (k: number): number => 4 * k * (1 - k) * (num(v) ** 2 / 20),
      t0 = T * (g || Math.abs(hAt(0.3) - num(h)) > Math.abs(hAt(0.13) - num(h)) ? 0.3 : 0.13),
      e = `${nx(v, 't')}-5t^2`,
      F = (st: number, r?: Rt, ok?: boolean): Scene => thrFig(p, st, r ? r.v : t0, r, ok);
    s.draw(thrFig(p, 0, t0), { desc: '左の丸が、本当のボール。右の曲線は、時間がたつと高さがどう変わるか', tween: (u) => thrFig(p, 0, u < 0.72 ? (T * u) / 0.72 : T - ((T - t0) * (u - 0.72)) / 0.28), ms: 3600 });
    s.let('投げ上げてからの時間', '', {
      v: 't',
      line: '投げ上げてから $#a{t}$ 秒後とする',
      fig: F(1),
      quiz: choose('何を $t$ とする？', '投げ上げてからの時間', [
        ['ボールの高さ', g ? '地面の高さは $0$ m と分かっているよ' : `$${nd(h)}$ m と、もう分かっているよ`],
        ['投げ上げる速さ', `秒速 $${nd(v)}$ m と、もう分かっているよ`],
        ['ボールが止まる時間', 'ボールは、上がったり下がったりして動きつづけるよ'],
      ]),
      why: why('$-5t^2$ は、何のこと？', 'ボールは、地球に**下へ引っぱられる**。その分だけ、高さがへる。', [{ lines: ctr(`1"秒後"：${nd(v)}-5×1=${nd(num(v) - 5)}`.replace('：', '"："')), note: '引っぱられなければ、秒速のとおりに上がりつづける。実際には、時間がたつほど、大きくへっていく' }, { play: [0.1, 0.3, 0.5, 0.7, 0.9].map((k) => thrFig(p, 0, T * k)), note: 'だんだんおそくなって、いちばん上で止まり、落ちてくる' }]),
    });
    const R = g ? '0' : nd(h);
    s.equate(eq(e, R), {
      same: 'ボールの高さ',
      desc: g ? '地面に落ちたとき、高さは $0$ m' : `高さを表す式が、$${R}$ になるときをさがす`,
      fig: F(2),
      quiz: askQ(`${e}=${R}`, [
        g ? [`${e}=${nd(v)}`, `$${nd(v)}$ は、投げ上げる速さだよ。地面の高さは何 m かな？`] : [`${e}=0`, '高さが $0$ m になるのは、地面にいるときだよ'],
        [`${nx(v, 't')}=${R}`, '$5t^2$ の分も、わすれずに'],
        [`${nd(v)}-5t^2=${R}`, `$${nd(v)}$ には、$t$ がかかっているよ`],
      ]),
      why: why('式の、どこに何を入れるの？', `$${e}$ は、**高さを表す式**。だから、高さの数と ＝ でむすぶ。`, [{ text: `$t$ に時間を入れると高さが出る。いまは反対に、高さが分かっていて、時間 $t$ をさがす。` }, { fig: F(2), note: g ? '曲線が、地面の線と出会う所' : `曲線が、高さ $${R}$ m の点線と出会う所` }], '文字が何を表しているかを、取りちがえないように。'),
    });
    const Qd = new Quad(e, R, { v: 't' });
    const good = solvePick(s, Qd, {
      v: 't',
      what: '求める時間',
      judge: (r) => {
        const ok = r.v > 1e-9;
        const two = Qd.roots.nums.length === 2,
          when = !two ? 'いちばん高い所' : r.i === 0 ? '上がるとき' : '落ちてくるとき';
        return {
          ok,
          say: ok ? (g ? `$${r.mx}$ 秒後に、地面にもどってくる` : `$${r.mx}$ 秒後${approx(r.mx, r.v)}は、${when}。高さが $${R}$ m になる`) : '$0$ 秒後は、投げ上げた瞬間。まだ「落ちてきた」のではない',
          hint: 'その時刻に、ボールはどこで何をしているかな？ 図で見てみよう',
          fig: F(3, r, ok),
          ...(ok && r.rat ? { lines: [ctr(`${nd(v)}×${r.mx}-5×${r.mx}^2=${R}`)] } : {}),
        };
      },
      why: g
        ? why('t＝0 も解になるのは、なぜ？', '投げ上げた瞬間も、ボールの高さは **0 m** だから。', [{ play: [thrFig(p, 0, 0), thrFig(p, 0, T * 0.5), thrFig(p, 0, T)], note: '高さが $0$ m になるのは、はじめと終わりの2回' }], 'きかれているのは「落ちてくる」とき。$t=0$ は答えに入れない。')
        : why('答えが2つあっても、いいの？', 'ボールは、**上がるとき**と**落ちてくるとき**の2回、同じ高さを通る。', [{ play: [0.15, 0.4, 0.6, 0.85].map((k) => thrFig(p, 0, T * k)), note: '点線の高さを通るのは何回か、見てみよう' }], '小さいほうの解だけを答えるまちがいが多い。'),
      both: 'もう1つの解の時刻に、ボールがどこにあるか、図で見てみよう',
    });
    if (!good.length) return s.none(`ボールは、高さ${td(h)}m までとどかない`, { desc: '方程式の解が無いのは、その高さになる時刻が無いということ', check: `いちばん高くなるのは、落ちるまでの時間 $${nd(Q(v.n, v.d * 5))}$ 秒の半分のとき。そのときの高さは $${nd(qdiv(qmul(v, v), Q(20)))}$ m で、$${R}$ m にはとどかない。` });
    const sec = (r: Rt): string => `$${r.mx}$ 秒後${approx(r.mx, r.v, '秒後')}`,
      ans = good.map(sec).join(good.some((r) => /√/.test(r.mx)) ? '、\n' : ' と '),
      k = good[good.length - 1];
    s.answer(ans, {
      desc: good.length === 2 ? '上がるときと、落ちてくるときの2回ある' : g ? '地面に落ちてくる時間' : 'ちょうど、いちばん高い所にいる',
      quiz: askAns(ans.replace('\n', ''), [
        good.length === 2 ? [sec(good[0]), '落ちてくるときも、同じ高さを通るよ'] : g ? [`$0$ 秒後`, 'それは、投げ上げた瞬間だよ'] : [`$${R}$ 秒後`, 'それは、高さの数だよ'],
        good.length === 2 ? [sec(good[1]), '上がるときも、同じ高さを通るよ'] : [`$${nd(qdiv(v, Q(g ? 10 : 5)))}$ 秒後`, g ? 'それは、いちばん高い所にいる時間だよ' : 'それは、地面に落ちてくる時間だよ'],
      ]),
    });
    return s.done({ check: good.length === 2 ? `2つの時間の和を見る。どちらの高さも同じだから、いちばん高いときをはさんで、同じだけ前とあとになる。まん中は $${nd(qdiv(v, Q(10)))}$ 秒後で、落ちるまでの時間 $${nd(qdiv(v, Q(5)))}$ 秒の、ちょうど半分。` : g ? `いちばん高いのは、その半分の $${nd(qdiv(v, Q(10)))}$ 秒後。上がる時間と、落ちてくる時間が同じになっている。` : `$${k.mx}$ 秒後は、落ちるまでの時間 $${nd(qdiv(v, Q(5)))}$ 秒の、ちょうど半分。いちばん高い所なので、この高さになるのは1回だけ。` });
  },
};

/* ---- 点をまるくならべた図（対角線と総当たり） ---- */

interface Ring {
  M: number;
  /** 多角形の辺をかくか */
  edges: boolean;
  /** 0 線なし、1 1つの点からの線、2 ぜんぶの線 */
  lines: 0 | 1 | 2;
  names?: string;
  cap: string;
  side?: [string, Pen][];
  ok?: boolean;
  alt: string;
}
export function ringFig(o: Ring): Scene {
  const { M, edges } = o,
    cx = o.side ? 96 : 163,
    cy = 82,
    R = 66;
  const p = (i: number): readonly [number, number] => {
    const a = (-90 + (360 * i) / M) * (Math.PI / 180);
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
  };
  const P = Array.from({ length: M }, (_, i) => p(i));
  const els: El[] = [];
  if (edges) els.push(path('poly', P, { w: 2.4, fill: 0.03, enter: 'none' }));
  if (o.lines)
    for (let i = 0; i < M; i++)
      for (let j = i + 1; j < M; j++) {
        const near = j === i + 1 || (i === 0 && j === M - 1);
        if (edges && near) continue;
        if (i > 0 && o.lines === 1) continue;
        const cut = o.names && M <= 9 ? 11 / Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]) : 0,
          on = (k: number): readonly [number, number] => at(P[i][0] + (P[j][0] - P[i][0]) * k, P[i][1] + (P[j][1] - P[i][1]) * k);
        els.push(seg(`l${i}-${j}`, on(cut), on(1 - cut), { pen: i === 0 ? 'b' : 'c', w: i === 0 ? 2.6 : M > 9 ? 1.1 : 1.8, ...(i === 0 && o.lines === 1 ? { hot: true } : {}) }));
      }
  P.forEach((q, i) => {
    if (o.names) {
      els.push(circ(`n${i}`, at(q[0], q[1]), M > 9 ? 6 : 11, { pen: i ? 'a' : 'b', fill: M > 9 ? 0.95 : 0.22, enter: 'none' }));
      if (M <= 9) els.push(lab(`nt${i}`, q[0], q[1] + 0.5, o.names[i] ?? '', { size: 12, bold: true, box: false, enter: 'none' }));
    } else els.push(dotp(`n${i}`, at(q[0], q[1]), { pen: i ? 'a' : 'b', r: i ? 4 : 6, enter: 'none' }));
  });
  o.side?.forEach(([v, pen], i) => els.push(lab(`sd${i}`, 252, 44 + i * 30, v, { size: 15, pen, bold: true })));
  els.push(lab('cap', 163, 170, o.cap, { size: 13.5, pen: 'g', enter: 'none' }));
  if (o.ok !== undefined) els.push(stamp(284, 18, o.ok));
  return sheet(o.alt, [() => ({ els, h: 180 })]);
}
/** 合わない解：数の線の上で、0 より左にある・整数ではない */
function notCount(r: Rt, unit: string): Scene {
  const v = r.v,
    neg = v < 0.5;
  const els: El[] = [
    seg('tl', at(24, 92), at(306, 92), { w: 2, ends: '>', enter: 'none' }),
    seg('t0', at(170, 82), at(170, 102), { w: 2, enter: 'none' }),
    lab('t0t', 170, 118, `0${unit}`, { size: 13, enter: 'none' }),
    lab('t1t', 244, 74, '数えられる', { size: 13, pen: 'c', enter: 'none' }),
    dotp('tx', at(neg ? 92 : 244, 92), { pen: 'e', r: 6 }),
    lab('txt', neg ? 92 : 244, neg ? 68 : 118, `${/√/.test(r.mx) ? `"約"${r1(v)}` : r.mx}${unit}`, { size: 15, pen: 'e', bold: true }),
    lab('t2t', 92, 118, neg ? '0 より少ない？' : '', { size: 13, pen: 'e' }),
    lab('cap', 163, 156, neg ? '負の数は、数えられない' : '数えられるのは、1、2、3、…', { size: 14, bold: true, pen: 'e' }),
    stamp(284, 18, false),
  ].filter((e) => !(e.k === 'txt' && e.v === ''));
  return sheet(`解を数の線にのせた図。${neg ? '0 より左の、負の数' : '整数と整数の間の数'}になるので、合わない`, [() => ({ els, h: 180 })]);
}
const KAN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
/** 1〜99 を漢数字に（十二角形、二十角形） */
const kan = (n: number): string => (n < 10 ? KAN[n] : n < 100 ? `${n >= 20 ? KAN[Math.floor(n / 10)] : ''}十${KAN[n % 10]}` : String(n));

/* ---- dia：対角線の本数 ---- */

interface Count {
  N: number;
}
export const dia: Word<Count> = {
  kind: {
    k: 'dia',
    name: '対角線の本数',
    group: 'いろいろな問題',
    sub: '対角線が20本の多角形',
    form: '対角線が、全部で {0} 本ある多角形は、\n何角形？',
    f: [{ name: '対角線の本数', ops: '', size: 'm' }],
    ex: [vals('dia', [20]), vals('dia', [9]), vals('dia', [54])],
  },
  make: (t) => {
    const n = t.ri(5, 16);
    return vals('dia', [(n * (n - 3)) / 2]);
  },
  read: (v) => ({ N: rInt(v.f[0], '対角線の本数', { min: 1, max: 1000000 }) }),
  text: (p) => `対角線が全部で${p.N}本ある多角形`,
  ask: ({ N }) => `対角線が、全部で $${N}$ 本ある多角形は、何角形？`,
  start: () => '何角形かを求める',
  solve({ N }) {
    const s = new Story(),
      Qd = new Quad('[n(n-3)/2]', String(N), { v: 'n' }),
      root = Qd.roots.nums.find((v) => v > 0) ?? 0,
      M = root === 6 ? 7 : 6,
      ex = `図は、${kan(M)}角形の場合`,
      base = `${kan(M)}角形の図`,
      F = (lines: 0 | 1 | 2, sd: [string, Pen][], alt: string): Scene => ringFig({ M, edges: true, lines, cap: ex, side: sd, alt: `${base}。${alt}` });
    s.draw(F(0, [[`全部で ${N} "本"`, 'd']], '何角形かは、まだ分からない'), { desc: `対角線は、となりどうしではない2つの頂点をむすぶ線。それが全部で $${N}$ 本` });
    s.let('頂点の数', '', {
      v: 'n',
      line: '$#a{n}$ 角形とする。頂点は $#a{n}$ 個',
      fig: F(0, [['頂点 n"個"', 'a']], '頂点の数を n とする'),
      quiz: choose('何を $n$ とする？', '頂点の数（何角形か）', [
        ['対角線の本数', `$${N}$ 本と、もう分かっているよ`],
        ['1本の対角線の長さ', '長さは、きかれていないよ'],
        ['多角形の角の大きさ', '角の大きさは、きかれていないよ'],
      ]),
    });
    s.put(name('1つの頂点から', 'n-3'), {
      label: '1つの頂点からの本数',
      goal: '1つの頂点から、対角線が何本出るか',
      desc: 'むすべないのは、**自分**と、**両どなり**の3つ',
      fig: F(1, [['1つの頂点から', 'b'], ['#b{n-3} "本"', 'b']], '1つの頂点から出る対角線がひいてある'),
      quiz: askE('1つの頂点から出る対角線は、何本？', 'n-3', [
        ['n-1', '両どなりの頂点とむすんだ線は、対角線ではなく「辺」だよ'],
        ['n-2', 'むすべない頂点は、いくつあるかな？ 自分も数えよう'],
        ['n', '自分自身とは、むすべないよ'],
      ]),
      why: why('なぜ、3 をひくの？', '**自分**と、**左どなり**、**右どなり**の3つには、対角線がひけないから。', [{ fig: F(1, [[`${M}-3=${M - 3} "本"`, 'b']], '1つの頂点から出る対角線がひいてある'), note: `${kan(M)}角形なら、だいだいの線が $${M}-3=${M - 3}$ 本` }], 'となりの頂点とむすんだ線は「辺」。対角線には数えない。'),
    });
    s.b.group({
      label: '全部の本数を n で表す',
      goal: 'n 個の頂点の分を合わせる',
      desc: '$n$ 個の頂点から $(n-3)$ 本ずつ。2回ずつ数えているので、$2$ でわる',
      quiz: askE('対角線は、全部で何本？', '[n(n-3)/2]', [
        ['n(n-3)', '1本の対角線を、両はしの頂点から2回数えていないかな？'],
        ['[n(n-1)/2]', '1つの頂点から出る対角線は、何本だったかな？'],
        ['[(n-3)/2]', '頂点は、$n$ 個あるよ'],
      ]),
    });
    s.b.step([name('のべの本数', 'n(n-3)')], {
      label: '頂点 n 個の分をかける',
      desc: '$n$ 個の頂点から、$(n-3)$ 本ずつ出ている。でも、このままだと多すぎる',
      fig: F(2, [['#a{n}×#b{(n-3)}', 'k']], '対角線がぜんぶひいてある'),
      why: why('なぜ、2 でわるの？', '1本の対角線を、**両はしの頂点から1回ずつ**、合わせて2回数えているから。', [{ play: [diagTwice(M, 0), diagTwice(M, 1)], note: '上の頂点から見ても、下の頂点から見ても、同じ1本の線' }, { lines: ctr(`${M}×${M - 3}÷2=${(M * (M - 3)) / 2}`), note: `${kan(M)}角形なら $${(M * (M - 3)) / 2}$ 本。図の線を数えて、確かめてみよう` }], '2でわるのをわすれると、答えが2倍になる。'),
    });
    s.b.step([name('対角線の本数', '[n(n-3)/2]')], { label: '2でわる', desc: 'どの線も2回ずつ数えているので、$2$ でわる', fig: F(2, [['#a{n}×#b{(n-3)}÷2', 'k']], '対角線がぜんぶひいてある') });
    s.equate(eq('[n(n-3)/2]', String(N)), {
      same: '対角線の本数',
      desc: `対角線は、全部で $${N}$ 本`,
      fig: F(2, [['[n(n-3)/2]', 'k'], [`=${N}`, 'd']], '対角線がぜんぶひいてある'),
      quiz: askQ(`[n(n-3)/2]=${N}`, [
        [`n(n-3)=${N}`, '2回ずつ数えているので、$2$ でわるよ'],
        [`n-3=${N}`, 'それは、1つの頂点から出る本数だよ'],
        [`[n(n-1)/2]=${N}`, 'となりの頂点とは、対角線がひけないよ'],
      ]),
      why: why('この式で、ほんとうに合っているの？', '**小さい数で試す**と分かる。', [{ lines: ctr('[4×(4-3)/2]=2'), note: '四角形の対角線は 2 本。合っている' }, { lines: ctr('[5×(5-3)/2]=5'), note: '五角形の対角線は 5 本。合っている' }]),
    });
    const good = solvePick(s, Qd, {
      v: 'n',
      what: '頂点の数',
      judge: (r) => {
        const ok = isInt(r) && r.v >= 3;
        const n = Math.round(r.v);
        return {
          ok,
          say: ok ? `頂点が $${n}$ 個。${kan(n)}角形になる` : r.v < 0 ? `${val(r)}は負の数。頂点が負の個数の多角形は無い` : `${val(r)}は整数ではない。頂点の数にはならない`,
          hint: 'その数の頂点がある多角形を、かけるかな？',
          fig: ok ? (n <= 16 ? ringFig({ M: n, edges: true, lines: 2, cap: `${kan(n)}角形の対角線は ${N}本`, ok: true, alt: `${kan(n)}角形に、対角線がぜんぶひいてある` }) : ringFig({ M, edges: true, lines: 2, cap: `頂点が ${n}個の多角形`, side: [[`n=${n}`, 'a']], ok: true, alt: '多角形の図。解を入れると合う' })) : notCount(r, '個'),
          ...(ok ? { lines: [ctr(`[${n}×${n - 3}/2]=${N}`)] } : {}),
        };
      },
      why: whyPick('頂点の数は、**3 以上の自然数**だから。', [{ text: `負の数どうしをかけると正の数になるので、式の上では、負の解も成り立ってしまう。` }]),
    });
    if (!good.length) {
      const k = Math.floor(root);
      return s.none(`対角線が${N}本の多角形は無い`, { desc: '頂点の数が、自然数にならない', check: `${kan(k)}角形の対角線は $${(k * (k - 3)) / 2}$ 本、${kan(k + 1)}角形は $${((k + 1) * (k - 2)) / 2}$ 本。$${N}$ 本は、その間にある。` });
    }
    const n = Math.round(good[0].v);
    s.answer(`${kan(n)}角形（$n=${n}$）`, {
      desc: '$n$ は、頂点の数だった',
      quiz: askAns(`${kan(n)}角形`, [
        [`${kan(n - 3)}角形`, `$${n - 3}$ は、1つの頂点から出る対角線の数だよ`],
        [`$${n}$ 本`, '$n$ は、線の本数ではなく、頂点の数だよ'],
        [`${kan(n + 3)}角形`, `もう一度、方程式の解を見てみよう`],
      ]),
    });
    return s.done({ check: `順に数えて確かめる。1つめの頂点から $${n - 3}$ 本、2つめからも $${n - 3}$ 本、3つめからは新しい線が $${n - 4}$ 本…と、かぶらないように数えても、合計は $${N}$ 本になる。` });
  },
};
/** 1本の対角線を、上の頂点から見たとき・下の頂点から見たとき */
function diagTwice(M: number, st: 0 | 1): Scene {
  const p = (i: number): [number, number] => {
    const a = (-90 + (360 * i) / M) * (Math.PI / 180);
    return [163 + 62 * Math.cos(a), 78 + 62 * Math.sin(a)];
  };
  const k = Math.floor(M / 2),
    [A, B] = [p(0), p(k)],
    [F, T] = st ? [B, A] : [A, B];
  const els: El[] = [path('poly', Array.from({ length: M }, (_, i) => p(i)), { w: 2.2, enter: 'none' })];
  els.push(seg('d', at(F[0], F[1]), at(T[0], T[1]), { pen: st ? 'a' : 'b', w: 3.2, ends: '>', enter: 'none' }), dotp('s', at(F[0], F[1]), { pen: st ? 'a' : 'b', r: 7, enter: 'none' }));
  els.push(lab('c', 163, 160, st ? '2回め：下の頂点から' : '1回め：上の頂点から', { size: 14, pen: st ? 'a' : 'b', bold: true, enter: 'none' }));
  return sheet(st ? '下の頂点から上の頂点への矢印' : '上の頂点から下の頂点への矢印。同じ線', [() => ({ els, h: 172 })]);
}

/* ---- mat：総当たり・握手・カード ---- */

type Way = 'one' | 'two' | 'hand' | 'card';
const WAY: Record<Way, { who: string; what: string; u: string; half: boolean }> = {
  one: { who: 'チーム', what: '試合', u: '試合', half: true },
  two: { who: 'チーム', what: '試合', u: '試合', half: false },
  hand: { who: '人', what: '握手', u: '回', half: true },
  card: { who: '人', what: 'カード', u: '枚', half: false },
};
interface Mat {
  N: number;
  way: Way;
}
export const mat: Word<Mat> = {
  kind: {
    k: 'mat',
    name: '総当たり・握手',
    group: 'いろいろな問題',
    sub: '全部で45試合。何チーム？',
    form: '{a}すると、\n全部で {0} {b}あった。\n何チーム（何人）？'.replace(' {b}', ' 回（枚）'),
    f: [{ name: '全部の数', ops: '', size: 'm' }],
    o: [
      {
        name: 'していること',
        items: [
          { v: 'one', t: 'どのチームとも1回ずつ試合' },
          { v: 'two', t: 'どのチームとも2回ずつ試合' },
          { v: 'hand', t: '全員が、1回ずつ握手' },
          { v: 'card', t: '全員に、カードを1枚ずつ送り合う' },
        ],
      },
    ],
    ex: [vals('mat', [45], ['one']), vals('mat', [28], ['hand']), vals('mat', [90], ['card']), vals('mat', [56], ['two'])],
  },
  make: (t) => {
    const way = t.pick(['one', 'one', 'hand', 'two', 'card'] as const),
      n = t.ri(4, way === 'card' ? 14 : 16);
    return vals('mat', [WAY[way].half ? (n * (n - 1)) / 2 : n * (n - 1)], [way]);
  },
  read: (v) => ({ way: rOpt(v, 0, ['one', 'two', 'hand', 'card'] as const), N: rInt(v.f[0], '全部の数', { min: 1, max: 1000000 }) }),
  text: ({ N, way }) => ({ one: `総当たりで全部で${N}試合`, two: `2回ずつの総当たりで全部で${N}試合`, hand: `全員が1回ずつ握手して、全部で${N}回`, card: `カードを送り合って、全部で${N}枚` })[way],
  ask: ({ N, way }) =>
    ({
      one: `どのチームも、ほかのすべてのチームと1回ずつ試合をした。試合は、全部で $${N}$ 試合あった。チームの数を求めよう。`,
      two: `どのチームも、ほかのすべてのチームと2回ずつ試合をした。試合は、全部で $${N}$ 試合あった。チームの数を求めよう。`,
      hand: `集まった人の全員が、ほかのすべての人と1回ずつ握手をした。握手は、全部で $${N}$ 回あった。集まった人の数を求めよう。`,
      card: `あるグループの全員が、自分以外の全員に、カードを1枚ずつ送った。カードは、全部で $${N}$ 枚あった。グループの人数を求めよう。`,
    })[way],
  start: ({ way }) => `${way === 'one' || way === 'two' ? 'チームの数' : '人数'}を求める`,
  solve({ N, way }) {
    const s = new Story(),
      { who, what, u, half } = WAY[way],
      cnt = who === '人' ? '人数' : 'チームの数',
      L = half ? '[n(n-1)/2]' : 'n(n-1)',
      Qd = new Quad(L, String(N), { v: 'n' }),
      root = Qd.roots.nums.find((v) => v > 0) ?? 0,
      M = Math.round(root) === 5 ? 6 : 5,
      U = who === '人' ? '人' : 'チーム',
      F = (lines: 0 | 1 | 2, sd: [string, Pen][], alt: string): Scene => ringFig({ M, edges: false, lines, names: 'ABCDEFGHI', cap: `図は、${M}${U}の場合`, side: sd, alt: `${M}${U}を丸でかいた図。${alt}` });
    /** 星取表：同じ組が、ななめの線をはさんで2回出てくる */
    const tab = (hot: boolean): Scene => {
      const nm = 'ABCDE'.slice(0, 5).split('');
      const T = table('t', [['', ...nm], ...nm.map((a, i) => [a, ...nm.map((_, j) => (i === j ? { v: '-', pen: 'g' as Pen } : { v: '○', pen: (j > i ? 'b' : 'c') as Pen, ...(hot && j < i ? { fill: 'c' as Pen } : {}) }))])], { head: 'both', rowH: 26, w: 230, x: 48 });
      return sheet('5つのチームの対戦表。ななめの線をはさんで、同じ組が2回ずつ出てくる', [() => ({ els: T.els, h: T.h + 2 })]);
    };
    const arrows = way === 'card' ? 'カードを1枚ずつ送る' : way === 'two' ? '2回ずつ試合をする' : `1回ずつ${what}をする`;
    s.draw(F(0, [[`全部で ${N}${u}`, 'd']], `${cnt}は、まだ分からない`), { desc: `丸1つが、1${who === '人' ? '人' : 'チーム'}。自分以外の全部と、${arrows}` });
    s.let(cnt, '', {
      v: 'n',
      line: `$#a{n}$ ${U}とする`,
      fig: F(0, [[`n${U}`, 'a']], `${cnt}を n とする`),
      quiz: choose('何を $n$ とする？', cnt, [
        [what === 'カード' ? 'カードの枚数' : `${what}の数`, `全部で $${N}$ ${u}と、もう分かっているよ`],
        [`1${U}が${what === 'カード' ? '送る枚数' : 'する回数'}`, `${cnt}を x や n にすれば、それも式で書けるよ`.replace('x や n', 'n')],
        ['かかった時間', '時間は、きかれていないよ'],
      ]),
    });
    s.put(name(`1${U}あたり`, 'n-1'), {
      label: `1${U}あたりの数`,
      goal: `まず、1${who === '人' ? '人' : 'チーム'}の分だけ数える`,
      desc: `相手は、自分をのぞいた $(n-1)$ ${U}`,
      fig: F(1, [[`A の相手は`, 'b'], [`n-1${U}`, 'b']], 'A から、ほかの全部へ線がひいてある'),
      quiz: askE(`A の相手は、何${U}？`, 'n-1', [
        ['n', '自分自身は、相手にならないよ'],
        ['n-2', '相手にならないのは、自分だけだよ'],
        ['n-3', 'それは、多角形の対角線のとき。ここでは、となりも相手になるよ'],
      ]),
      why: why('なぜ、1 をひくの？', `**自分自身とは**、${what === 'カード' ? '送り合わない' : `${what}をしない`}から。`, [{ fig: F(1, [[`${M}-1=${M - 1}`, 'b']], 'A から、ほかの全部へ線がひいてある'), note: `$${M}$ ${U}なら、A の相手は $${M}-1=${M - 1}$ ${U}` }], '対角線の問題では「自分と両どなり」の3つをひいた。ここでは、となりも相手になる。'),
    });
    if (half) {
      s.b.group({
        label: '全部の数を n で表す',
        goal: `n ${U}の分を合わせる`,
        desc: `$n$ ${U}に $(n-1)$ ずつ。2回ずつ数えているので、$2$ でわる`,
        quiz: askE(`${what}は、全部でいくつ？`, L, [
          ['n(n-1)', 'A と B の組を、A からと B からの、2回数えていないかな？'],
          ['[(n-1)/2]', `$n$ ${U}ぜんぶの分を合わせよう`],
          ['n^2', '自分自身とは、しないよ'],
        ]),
      });
      s.b.step([name('のべの数', 'n(n-1)')], {
        label: `${U}の数をかける`,
        desc: `$n$ ${U}が、$(n-1)$ ずつ。でも、このままだと多すぎる`,
        fig: F(2, [['#a{n}×#b{(n-1)}', 'k']], '全部の組に線がひいてある'),
        why: why('なぜ、2 でわるの？', `「A と B」と「B と A」は、**同じ1${u}**だから。`, [{ play: [tab(false), tab(true)], note: 'たてとよこに名前をならべた表。ななめの線の下（緑）は、上（だいだい）と同じ組のくり返し' }, { lines: ctr('5×4÷2=10'), note: `$5$ ${U}なら $10$ ${u}` }], '2でわるのをわすれると、答えが合わなくなる。'),
      });
      s.b.step([name(`${what}の数`, L)], { label: '2でわる', desc: 'どの組も2回ずつ数えているので、$2$ でわる', fig: F(2, [['#a{n}×#b{(n-1)}÷2', 'k']], '全部の組に線がひいてある') });
    } else
      s.put(name(`${what}の数`, L), {
        label: '全部の数を n で表す',
        goal: `n ${U}の分を合わせる`,
        desc: way === 'card' ? '$n$ 人が、$(n-1)$ 枚ずつ送る' : '1回ずつなら $[n(n-1)/2]$ 試合。2回ずつなので、その2倍の $n(n-1)$ 試合',
        fig: F(2, [['#a{n}×#b{(n-1)}', 'k']], '全部の組に線がひいてある'),
        quiz: askE(`${what}は、全部でいくつ？`, L, [
          ['[n(n-1)/2]', way === 'card' ? 'A から B へのカードと、B から A へのカードは、べつの1枚だよ' : 'それは、1回ずつ試合をするときの数だよ'],
          ['n^2', '自分自身とは、しないよ'],
          ['2n(n-1)', way === 'card' ? '1人が送るのは、相手1人に1枚だよ' : '2回ずつの分は、もう数えてあるよ'],
        ]),
        why: way === 'card' ? why('握手のように、2 でわらないの？', '「A が B に送る」と「B が A に送る」は、**べつのカード**だから。', [{ text: '握手は、2人で1回。カードは、2人の間で2枚になる。だから、2でわらない。' }]) : why('なぜ、2 でわらないの？', 'どの組も**2回ずつ試合をする**から、2回数えて、ちょうどよい。', [{ play: [tab(false), tab(true)], note: '表のますの1つ1つが、1試合になる' }]),
      });
    s.equate(eq(L, String(N)), {
      same: `${what}の数`,
      desc: `全部で $${N}$ ${u}`,
      fig: F(2, [[L, 'k'], [`=${N}`, 'd']], '全部の組に線がひいてある'),
      quiz: askQ(`${L}=${N}`, [
        half ? [`n(n-1)=${N}`, '2回ずつ数えているので、$2$ でわるよ'] : [`[n(n-1)/2]=${N}`, way === 'card' ? '送る・送られるは、べつのカード。2でわらないよ' : '2回ずつ試合をするから、2でわらないよ'],
        [`n-1=${N}`, `それは、1${U}あたりの数だよ`],
        [`${half ? '[n^2/2]' : 'n^2'}=${N}`, '自分自身とは、しないよ'],
      ]),
      why: why('この式で、ほんとうに合っているの？', '**小さい数で試す**と分かる。', [{ lines: ctr(half ? '[3×(3-1)/2]=3' : '3×(3-1)=6'), note: half ? `$3$ ${U}なら、A と B、A と C、B と C の 3 組` : way === 'card' ? '$3$ 人なら、1人が2枚ずつで 6 枚' : '$3$ チームなら、3組が2回ずつで 6 試合' }]),
    });
    const good = solvePick(s, Qd, {
      v: 'n',
      what: cnt,
      judge: (r) => {
        const ok = isInt(r) && r.v >= 2,
          n = Math.round(r.v);
        return {
          ok,
          say: ok ? `$${n}$ ${U}。自然数だから、${cnt}として合う` : r.v < 0 ? `${val(r)}は負の数。${cnt}にはならない` : `${val(r)}は整数ではない。${cnt}にはならない`,
          hint: `${cnt}に、その数はありえるかな？`,
          fig: ok ? (n <= 16 ? ringFig({ M: n, edges: false, lines: 2, names: 'ABCDEFGHI', cap: `${n}${U}の場合。全部で ${N}${u}`, ok: true, alt: `${n}${U}の、全部の組に線がひいてある` }) : ringFig({ M, edges: false, lines: 2, names: 'ABCDEFGHI', cap: `${n}${U}の場合`, side: [[`n=${n}`, 'a']], ok: true, alt: '解を入れると合う' })) : notCount(r, U),
          ...(ok ? { lines: [ctr(half ? `[${n}×${n - 1}/2]=${N}` : `${n}×${n - 1}=${N}`)] } : {}),
        };
      },
      why: whyPick(`${cnt}は、**自然数**だから。`, [{ text: '負の数どうしをかけると正の数になるので、式の上では、負の解も成り立ってしまう。' }]),
    });
    if (!good.length) {
      const k = Math.floor(root),
        c = (n: number): number => (half ? (n * (n - 1)) / 2 : n * (n - 1));
      return s.none(`ちょうど${N}${u}になる${cnt}は無い`, { desc: `${cnt}が、自然数にならない`, check: `$${k}$ ${U}なら $${c(k)}$ ${u}、$${k + 1}$ ${U}なら $${c(k + 1)}$ ${u}。$${N}$ ${u}は、その間にある。` });
    }
    const n = Math.round(good[0].v);
    s.answer(`$${n}$ ${U}`, {
      desc: `$n$ は、${cnt}だった`,
      quiz: askAns(`$${n}$ ${U}`, [
        [`$${n - 1}$ ${U}`, `それは、A の相手の数だよ。A 自身も入れよう`],
        [`$${n}$ ${u}`, `$n$ は、${what}の数ではなく、${cnt}だよ`],
        [`$${2 * n}$ ${U}`, '2倍にはしないよ。$n$ が、そのまま答えだね'],
      ]).filter(() => u !== U),
    });
    return s.done({ check: half ? `かぶらないように、順に数えて確かめる。A は $${n - 1}$ ${u}、B は A の分をのぞいて $${n - 2}$ ${u}…。$${n - 1}+${n - 2}+"…"+1=${N}$ で、合っている。` : `1${U}あたり $${n - 1}$ ${u}。それが $${n}$ ${U}分で $${n - 1}×${n}=${N}$ ${u}。問題の数と合う。` });
  },
};

/* ---- pat：規則性（1から n までの和・ならべた石・タイル） ---- */

type Shape = 'sum' | 'tri' | 'rect' | 'wrap';
interface Pat {
  N: number;
  sh: Shape;
}
/** 三角形にならべた石。st：0 三角形だけ、1 同じ三角形を、さかさにしてとなりに、2 くっつけて長方形、3 半分を見る */
export function stairFig(m: number, st: 0 | 1 | 2 | 3, o: { low?: string; side?: string; cap: string; ok?: boolean; alt: string }): Scene {
  const g = Math.min(24, 122 / m),
    r = g * 0.4,
    X = st >= 1 ? 72 : 118,
    Y = 24,
    gap = st === 1 ? 46 : 0;
  const els: El[] = [];
  for (let i = 1; i <= m; i++) {
    for (let j = 0; j < i; j++) els.push(circ(`a${i}-${j}`, at(X + g * (j + 0.5), Y + g * (i - 0.5)), r, { pen: 'a', fill: 0.75, line: false, enter: 'none' }));
    if (st >= 1) for (let j = i; j <= m; j++) els.push(circ(`b${i}-${j}`, at(X + gap + g * (j + 0.5), Y + g * (i - 0.5)), r, { pen: 'b', fill: st === 3 ? 0.2 : 0.6, line: false, enter: 'fade' }));
  }
  const H = g * m;
  if (st >= 2) {
    const w = g * (m + 1);
    els.push(boxAt('fr', X - 2, Y - 2, w + 4, H + 4, { pen: 'c', w: 1.8, enter: 'fade' }));
    els.push(lab('wt', X + w / 2, Y - 13, o.low ? `${o.low}+1` : '', { size: 14, pen: 'c', bold: true }), lab('ht', X - 18, Y + H / 2, o.low ?? '', { size: 14, pen: 'a', bold: true }));
  } else if (o.low) els.push(lab('lt', X + (g * m) / 2, Y + H + 11, `${o.low} "個"`, { size: 13.5, pen: 'a', bold: true }));
  if (o.side) els.push(lab('sd', 274, Y + H / 2, o.side, { size: 15, bold: true }));
  els.push(lab('cap', 163, 172, o.cap, { size: 13.5, pen: 'g', enter: 'none' }));
  if (o.ok !== undefined) els.push(stamp(284, 14, o.ok));
  return sheet(o.alt, [() => ({ els: els.filter((e) => !(e.k === 'txt' && e.v === '')), h: 182 })]);
}
/** 大きい数の答えの図。石を1つずつかけないので、「半分の三角形」を、数を書いて見せる */
function halfFig(n: number, cap: string, alt: string): Scene {
  const X = 96,
    Y = 30,
    W = 138,
    H = 112,
    m = 8;
  /* 階段の形：1段ごとに、1つずつ長くなる */
  const st: [number, number][] = [[X, Y]];
  for (let i = 1; i <= m; i++) st.push([X + (W * i) / (m + 1), Y + (H * (i - 1)) / m], [X + (W * i) / (m + 1), Y + (H * i) / m]);
  const els: El[] = [
    boxAt('fr', X, Y, W, H, { pen: 'g', fill: 0.05, w: 1.5, dash: true, enter: 'none' }),
    path('tr', [...st, [X, Y + H]], { pen: 'a', fill: 0.34, w: 1.8, enter: 'none' }),
    lab('ht', X - 22, Y + H / 2, String(n), { size: 16, pen: 'a', bold: true }),
    lab('wt', X + W / 2, Y - 12, `${n}+1`, { size: 14.5, pen: 'c', bold: true }),
    lab('md', X + W * 0.34, Y + H * 0.72, '半分', { size: 15, bold: true }),
    lab('cap', 163, 166, cap, { size: 14, bold: true, pen: 'd', enter: 'none' }),
    stamp(290, 14, true),
  ];
  return sheet(alt, [() => ({ els, h: 182 })]);
}
/** 1番目・2番目・3番目…の図形をならべる。n 番目の形は、数を書いて見せる */
function seriesFig(sh: 'rect' | 'wrap', st: number, o: { n?: number; cap: string; ok?: boolean; N: number }): Scene {
  const els: El[] = [];
  const one = (id: string, k: number, x: number, y: number, g: number): number => {
    const cols = sh === 'rect' ? k + 1 : k + 2,
      rows = sh === 'rect' ? k : k + 2;
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++) {
        if (sh === 'rect') els.push(circ(`${id}-${i}-${j}`, at(x + g * (j + 0.5), y + g * (i + 0.5)), g * 0.38, { pen: 'a', fill: 0.7, line: false, enter: 'none' }));
        else {
          const edge = i === 0 || j === 0 || i === rows - 1 || j === cols - 1,
            corner = (i === 0 || i === rows - 1) && (j === 0 || j === cols - 1);
          if (!corner) els.push(boxAt(`${id}-${i}-${j}`, x + g * j + 0.6, y + g * i + 0.6, g - 1.2, g - 1.2, { pen: edge ? 'b' : 'a', fill: edge ? 0.3 : 0.7, w: 1, enter: 'none' }));
        }
      }
    return cols * g;
  };
  if (o.n !== undefined) {
    const k = Math.min(o.n, 12),
      g = Math.min(20, 128 / (k + 2)),
      w = (sh === 'rect' ? k + 1 : k + 2) * g;
    if (o.n <= 12) one('n', k, 163 - w / 2, 20, g);
    else if (sh === 'wrap') {
      /* 数が大きいときは、1まいずつかかずに、まとまりごとに数を書く */
      const b = 24,
        M = 84,
        X = 163 - M / 2,
        Y = 46;
      ([[X, Y - b, M, b], [X, Y + M, M, b], [X - b, Y, b, M], [X + M, Y, b, M]] as const).forEach((q, i) => els.push(boxAt(`e${i}`, q[0], q[1], q[2], q[3], { pen: 'b', fill: 0.3, enter: 'none' }), lab(`et${i}`, q[0] + q[2] / 2, q[1] + q[3] / 2, String(o.n), { size: o.n! > 999 ? 10 : 13 })));
      els.push(boxAt('mid', X, Y, M, M, { pen: 'a', fill: 0.45, enter: 'none' }), lab('mt', 163, Y + M / 2, `${o.n}^2`, { size: 17, bold: true }));
    } else {
      els.push(boxAt('mid', 96, 28, 134, 104, { pen: 'a', fill: 0.3, enter: 'none' }), lab('mh', 74, 80, String(o.n), { size: 16, pen: 'a', bold: true }), lab('mw', 163, 146, `${o.n}+1`, { size: 15, pen: 'c', bold: true }), lab('mt', 163, 80, `${o.n}×${o.n + 1}`, { size: 16, bold: true }));
    }
  } else {
    const g = 15;
    let x = 8;
    for (const k of [1, 2, 3]) {
      const w = one(`k${k}`, k, x, 24, g);
      els.push(lab(`kt${k}`, x + w / 2, 14, `${k}番目`, { size: 12, pen: 'g', enter: 'none' }));
      x += w + 13;
    }
    /* n 番目：数を書いた長方形 */
    const X = 236,
      Y = 34,
      W = sh === 'rect' ? 66 : 48,
      H = sh === 'rect' ? 52 : 48;
    els.push(lab('nt', X + W / 2, 14, 'n番目', { size: 12.5, pen: 'a', bold: true, enter: 'none' }));
    if (sh === 'wrap') {
      const b = 13;
      ([[X, Y, W, b], [X, Y + b + H, W, b], [X - b, Y + b, b, H], [X + W, Y + b, b, H]] as const).forEach((q, i) => els.push(boxAt(`e${i}`, q[0], q[1], q[2], q[3], { pen: 'b', fill: st === 3 ? 0.45 : 0.25, enter: 'none' }), lab(`et${i}`, q[0] + q[2] / 2, q[1] + q[3] / 2, st >= 1 ? 'n' : '', { size: 11.5 })));
      els.push(boxAt('mid', X, Y + b, W, H, { pen: 'a', fill: st === 2 ? 0.7 : 0.45, enter: 'none' }), lab('mt', X + W / 2, Y + b + H / 2, st >= 2 ? 'n^2' : st >= 1 ? 'n' : '？', { size: 14, bold: true }));
    } else {
      els.push(boxAt('mid', X, Y, W, H, { pen: 'a', fill: 0.3, enter: 'none' }));
      if (st >= 1) els.push(lab('mh', X - 9, Y + H / 2, 'n', { size: 14, pen: 'a', bold: true }));
      els.push(lab('mw', X + W / 2, Y + H + 12, st >= 2 ? 'n+1' : '？', { size: 14, pen: 'c', bold: true }));
      els.push(lab('mt', X + W / 2, Y + H / 2, st >= 3 ? 'n(n+1)' : '', { size: 13, bold: true }));
    }
  }
  els.push(lab('cap', 163, o.n !== undefined ? 172 : 134, o.cap, { size: 14, bold: true, pen: 'd', enter: 'none' }));
  if (o.ok !== undefined) els.push(stamp(290, 14, o.ok));
  return sheet(sh === 'rect' ? `石を長方形にならべた図。1番目、2番目、3番目と大きくなる。n番目の石は${o.N}個` : `青いタイルの正方形のまわりに、だいだいのタイルをならべた図。1番目、2番目、3番目と大きくなる。n番目のタイルは${o.N}枚`, [() => ({ els: els.filter((e) => !(e.k === 'txt' && e.v === '')), h: o.n !== undefined ? 182 : 148 })], { min: 182 });
}
export const pat: Word<Pat> = {
  kind: {
    k: 'pat',
    name: '規則性',
    group: 'いろいろな問題',
    sub: '1から n までの和・石・タイル',
    form: '{a}が {0} になるのは、\nn がいくつのとき？',
    f: [{ name: '全部の数', ops: '', size: 'm' }],
    o: [
      {
        name: '数えるもの',
        items: [
          { v: 'sum', t: '1からnまでの自然数の和' },
          { v: 'tri', t: '三角形にn段ならべた石の数' },
          { v: 'rect', t: 'たてn個、よこn＋1個の石の数' },
          { v: 'wrap', t: '1辺n枚の正方形とまわりのタイル' },
        ],
      },
    ],
    ex: [vals('pat', [55], ['sum']), vals('pat', [36], ['tri']), vals('pat', [72], ['rect']), vals('pat', [60], ['wrap'])],
    note: '「まわりのタイル」は、4つの辺のそばに n 枚ずつならべたもの（四すみには置かない）',
  },
  make: (t) => {
    const sh = t.pick(['sum', 'tri', 'rect', 'wrap'] as const),
      n = t.ri(5, 16);
    return vals('pat', [sh === 'rect' ? n * (n + 1) : sh === 'wrap' ? n * n + 4 * n : (n * (n + 1)) / 2], [sh]);
  },
  read: (v) => ({ sh: rOpt(v, 0, ['sum', 'tri', 'rect', 'wrap'] as const), N: rInt(v.f[0], '全部の数', { min: 1, max: 1000000 }) }),
  text: ({ N, sh }) => ({ sum: `1からnまでの自然数の和が${N}`, tri: `三角形に石をならべて、全部で${N}個`, rect: `たてn個、よこ(n＋1)個の石が${N}個`, wrap: `正方形とまわりのタイルが、合わせて${N}枚` })[sh],
  ask: ({ N, sh }) =>
    ({
      sum: `$1$ から $n$ までの自然数の和は $${N}$ である。$n$ の値を求めよう。`,
      tri: `上から1段目に $1$ 個、2段目に $2$ 個、3段目に $3$ 個…と、三角形の形に石をならべる。石が全部で $${N}$ 個のとき、何段ならんでいる？`,
      rect: `石を長方形の形にならべる。$1$ 番目はたて $1$ 個・よこ $2$ 個、$2$ 番目はたて $2$ 個・よこ $3$ 個…と、同じきまりで大きくする。石が $${N}$ 個になるのは、何番目？`,
      wrap: `$n$ 番目の図形は、青いタイルを1辺 $n$ 枚の正方形にならべ、その4つの辺のそばに、だいだいのタイルを $n$ 枚ずつならべたもの。タイルが全部で $${N}$ 枚になるのは、何番目？`,
    })[sh],
  start: ({ sh }) => ({ sum: 'n の値を求める', tri: '何段かを求める', rect: '何番目かを求める', wrap: '何番目かを求める' })[sh],
  solve({ N, sh }) {
    const s = new Story(),
      half = sh === 'sum' || sh === 'tri',
      L = half ? '[n(n+1)/2]' : sh === 'rect' ? 'n(n+1)' : 'n^2+4n',
      what = sh === 'sum' ? 'n の値' : sh === 'tri' ? '段の数' : '何番目かの数',
      Qd = new Quad(L, String(N), { v: 'n' }),
      root = Qd.roots.nums.find((v) => v > 0) ?? 0,
      M = root === 5 ? 4 : 5,
      u = sh === 'wrap' ? '枚' : sh === 'sum' ? '' : '個';
    const alt = `石を三角形に${M}段ならべた図`;
    const T = (st: 0 | 1 | 2 | 3, low?: string, sd?: string): Scene => stairFig(M, st, { ...(low ? { low } : {}), ...(sd ? { side: sd } : {}), cap: `図は、n＝${M} の場合`, alt: `${alt}${['', '。同じ三角形を、さかさにしてとなりに置いた', '。2つを合わせると長方形になる', '。長方形の半分がもとの三角形'][st]}` });
    const ser = (st: number): Scene => seriesFig(sh === 'rect' ? 'rect' : 'wrap', st, { cap: `全部で ${N}${u}`, N });
    s.draw(half ? T(0) : ser(0), { desc: half ? (sh === 'sum' ? `$1+2+3+…$ を、石の数で表す。上から $1$ 個、$2$ 個、$3$ 個…` : '上から $1$ 個、$2$ 個、$3$ 個…と、1段ごとに1個ずつふえる') : sh === 'rect' ? '1番目、2番目、3番目と、たてもよこも1個ずつふえる' : '青は正方形にならび、だいだいは4つの辺のそばにならぶ' });
    s.let(what, '', {
      v: 'n',
      line: sh === 'sum' ? '$1$ から $#a{n}$ までたすとする' : sh === 'tri' ? '$#a{n}$ 段ならんでいるとする' : '$#a{n}$ 番目とする',
      fig: half ? T(0, 'n') : ser(1),
      quiz: choose('何を $n$ とする？', sh === 'sum' ? 'さいごにたす数' : sh === 'tri' ? '段の数' : '何番目か', [
        [sh === 'sum' ? '全部の和' : sh === 'wrap' ? 'タイルの全部の枚数' : '石の全部の個数', `$${N}$ ${u}と、もう分かっているよ`.replace(' と', 'と')],
        [sh === 'sum' ? 'はじめにたす数' : '1番目の数', half ? '$1$ と、もう分かっているよ' : '図を見れば分かるよ'],
        ['ふえ方のきまり', '図のきまりは、もう分かっているよ'],
      ]),
    });
    if (half) {
      s.b.group({
        label: '全部の数を n で表す',
        goal: '1つずつたさずに、かけ算で数える',
        desc: '同じ三角形を2つ合わせると、たて $n$ 個、よこ $(n+1)$ 個の長方形。その半分',
        quiz: askE(sh === 'sum' ? '$1$ から $n$ までの和は、どれ？' : '石は、全部で何個？', L, [
          ['n(n+1)', 'それは、三角形2つ分の数だよ'],
          ['[n^2/2]', '2つ合わせた長方形の、よこの数を見てみよう'],
          ['n+(n+1)', '長方形の数は、かけ算で出るよ'],
        ]),
      });
      s.b.step([], { label: '同じ三角形をもう1つ', desc: '同じ三角形（だいだい）を、さかさにしてとなりに置く', fig: T(1), ms: 900 });
      s.b.step([name('2つ分', 'n(n+1)')], {
        label: '合わせて長方形に',
        desc: 'たてが $n$ 個、よこが $(n+1)$ 個の長方形になる',
        fig: T(2, 'n'),
        ms: 1300,
        why: why('なぜ、よこは n＋1 個なの？', `どの段も、青とだいだいを合わせると、**同じ数**になるから。`, [{ lines: ctr(`1+${M}=2+${M - 1}=3+${M - 2}=${M + 1}`), note: `$n=${M}$ なら、どの段も $${M + 1}$ 個。つまり $n+1$ 個` }, { play: [T(0), T(1), T(2)], note: '1段目は青1個とだいだい' + ` ${M} 個` }], '$n×n$ の正方形にはならない。'),
      });
      s.b.step([name(sh === 'sum' ? '1からnまでの和' : '石の数', L)], { label: '2でわる', desc: 'もとの三角形は、長方形のちょうど半分', fig: T(3, 'n') });
    } else if (sh === 'rect') {
      s.put(name('よこの個数', 'n+1'), {
        label: 'よこの個数を n で表す',
        goal: 'たてとよこの関係を、図から見つける',
        desc: 'よこは、いつもたてより $1$ 個多い',
        fig: ser(2),
        quiz: askE('$n$ 番目の、よこの個数は？', 'n+1', [
          ['2n', '1番目は $2$ 個だけれど、2番目は $3$ 個だよ'],
          ['n', 'たてとよこは、同じ個数かな？'],
          ['n+2', '1番目の、たてとよこを数えてみよう'],
        ]),
        why: why('きまりは、どうやって見つけるの？', '**何番目か**の数と、図の中の数を、ならべてくらべる。', [{ lines: ctr('2=1+1、3=2+1、4=3+1'), note: 'よこの個数は、番目の数に $1$ をたした数' }], '1番目だけで決めないで、2番目、3番目でも確かめよう。'),
      });
      s.put(name('石の数', L), { label: '全部の石の数を表す', goal: 'たて×よこ で、石の数を書く', desc: 'たて $n$ 個、よこ $(n+1)$ 個の長方形', fig: ser(3), quiz: askE('$n$ 番目の石は、全部で何個？', L, [['n+(n+1)', '長方形にならんだ数は、かけ算で出るよ'], ['n^2', 'よこの個数は、たてより多いよ'], ['[n(n+1)/2]', '長方形だから、半分にしないよ']]) });
    } else {
      s.put(name('青いタイル', 'n^2'), {
        label: '青いタイルを n で表す',
        goal: 'まん中の正方形の枚数を書く',
        desc: '1辺が $n$ 枚の正方形だから、$n×n$',
        fig: ser(2),
        quiz: askE('青いタイルは、何枚？', 'n^2', [
          ['4n', 'それは、まわりのだいだいの枚数だよ'],
          ['2n', '2番目は $2×2$、3番目は $3×3$。2乗になっているね'],
          ['n', 'それは、1辺の枚数だよ'],
        ]),
      });
      s.put([name('青いタイル', 'n^2'), name('だいだいのタイル', '4n')], {
        label: 'まわりのタイルを表す',
        goal: 'まわりのタイルの枚数を書く',
        desc: '4つの辺のそばに、$n$ 枚ずつならんでいる',
        fig: ser(3),
        quiz: askE('だいだいのタイルは、何枚？', '4n', [
          ['4n+4', '四すみには、置いていないよ'],
          ['4', '1番目は $4$ 枚だけれど、2番目は $8$ 枚だよ'],
          ['4n-4', '1番目で確かめてみよう。まわりは $4$ 枚あるよ'],
        ]),
        why: why('四すみは、数えないの？', '図を見ると、**四すみにはタイルが無い**から。', [{ lines: ctr('4×1=4、4×2=8、4×3=12'), note: '1番目、2番目、3番目のだいだいの枚数。図で数えて確かめよう' }]),
      });
    }
    const NG: [string, string][] = half
      ? [
          [`n(n+1)=${N}`, 'それは、三角形2つ分の数だよ。2でわるのをわすれずに'],
          [`n+1=${N}`, 'それは、長方形のよこの個数だよ'],
          [`[n^2/2]=${N}`, '2つ合わせた長方形の、よこの数を見てみよう'],
        ]
      : sh === 'rect'
        ? [
            [`n+(n+1)=${N}`, '長方形にならんだ数は、かけ算で出るよ'],
            [`n^2=${N}`, 'よこの個数は、たてより多いよ'],
            [`n^2+1=${N}`, 'かっこをわすれているよ。$n+1$ の全体をかけよう'],
          ]
        : [
            [`n^2=${N}`, 'まわりのだいだいのタイルも、合わせるよ'],
            [`4n=${N}`, 'まん中の青いタイルも、合わせるよ'],
            [`n^2+4=${N}`, 'まわりのタイルは、$n$ が大きくなるとふえるよ'],
          ];
    s.equate(eq(L, String(N)), {
      same: '全部の数',
      desc: sh === 'wrap' ? `青とだいだいを合わせて $${N}$ 枚` : `全部で $${N}$ ${u}`.trimEnd(),
      fig: half ? T(3, 'n', `=${N}`) : ser(4),
      quiz: askQ(`${L}=${N}`, NG),
      why: why('この式で、ほんとうに合っているの？', '**小さい数で試す**と分かる。', [half ? { lines: ctr('[4×(4+1)/2]=10'), note: '$1+2+3+4=10$ と同じ。合っている' } : sh === 'rect' ? { lines: ctr('3×(3+1)=12'), note: '3番目の石を数えると、$12$ 個。合っている' } : { lines: ctr('3^2+4×3=9+12=21'), note: '3番目のタイルを数えると、$21$ 枚。合っている' }], '式を作ったら、$n=1$、$n=2$ で試すくせをつけよう。'),
    });
    const good = solvePick(s, Qd, {
      v: 'n',
      what: sh === 'sum' ? '$n$ の値' : what,
      judge: (r) => {
        const ok = isInt(r) && r.v >= 1,
          n = Math.round(r.v);
        const nm = sh === 'sum' ? '$n$ ' : what;
        return {
          ok,
          say: ok ? `$${n}$ は自然数だから、${nm}として合う` : r.v < 1 ? `${val(r)}は${r.v < 0 ? '負の数' : '$1$ より小さい数'}。${nm}は自然数だから、合わない` : `${val(r)}は整数ではない。${nm}にはならない`,
          hint: sh === 'sum' ? '「$1$ から $n$ までの自然数」の $n$ は、どんな数かな？' : `${what}に、その数はありえるかな？`,
          fig: ok
            ? half
              ? n <= 12
                ? stairFig(n, 0, { low: String(n), cap: `全部で ${N}${u}`, ok: true, alt: `石を三角形に${n}段ならべた図` })
                : halfFig(n, `全部で ${N}${u}`, `たて${n}、よこ${n + 1}の長方形の半分。全部で${N}${u}で、問題に合う`)
              : seriesFig(sh === 'rect' ? 'rect' : 'wrap', 4, { n, cap: `全部で ${N}${u}`, ok: true, N })
            : notCount(r, sh === 'tri' ? '段' : sh === 'sum' ? '' : '番目'),
          ...(ok ? { lines: [ctr(half ? `[${n}×${n + 1}/2]=${N}` : sh === 'rect' ? `${n}×${n + 1}=${N}` : `${n}^2+4×${n}=${N}`)] } : {}),
        };
      },
      why: whyPick(sh === 'sum' ? '「$1$ から $n$ までの自然数」だから、$n$ も**自然数**。' : `${what}は、**自然数**だから。`, [{ text: '式の上では負の解も成り立つけれど、図にすることはできない。' }]),
    });
    if (!good.length) {
      const k = Math.floor(root + 1e-9),
        c = (n: number): number => (half ? (n * (n + 1)) / 2 : sh === 'rect' ? n * (n + 1) : n * n + 4 * n);
      return s.none(sh === 'sum' ? `和がちょうど${N}になる自然数 n は無い` : `ちょうど${N}${u}になることはない`, { desc: `${sh === 'sum' ? '$n$' : what}が、自然数にならない`, check: k < 1 ? `いちばん小さい $n=1$ のときでも、$${c(1)}$ ${u}ある。$${N}$ は、それより小さい。` : `$n=${k}$ なら $${c(k)}$、$n=${k + 1}$ なら $${c(k + 1)}$。$${N}$ は、その間にある。` });
    }
    const n = Math.round(good[0].v),
      ans = sh === 'sum' ? `$n=${n}$` : sh === 'tri' ? `$${n}$ 段` : `$${n}$ 番目`;
    s.answer(ans, {
      desc: sh === 'sum' ? `$1$ から $${n}$ までたすと、$${N}$` : `$n$ は、${what}だった`,
      quiz: askAns(ans, [
        [ans.replace(String(n), String(n + 1)), half || sh === 'rect' ? '$n+1$ は、よこの個数だよ' : '方程式の解を、もう一度見てみよう'],
        [ans.replace(String(n), String(2 * n)), '2倍にはしないよ'],
        [ans.replace(String(n), String(N)), 'それは、全部の数だよ'],
        /* n＝1 のときは、上の3つがほとんど同じ数になるので、合わなかったほうの解も出す */
        n === 1 && [ans.replace(String(n), `-${sh === 'wrap' ? n + 4 : n + 1}`), '負の数は、問題に合わなかったね'],
      ]),
    });
    /* 組にする確かめ。n が奇数のときは、まん中の数が1つのこる（「7.5 組」とは言わない） */
    const pair = Math.floor(n / 2),
      mid = (n + 1) / 2,
      byPair =
        n < 4
          ? `じっさいにたして確かめる。$${Array.from({ length: n }, (_, i) => i + 1).join('+')}${n > 1 ? `=${N}` : ''}$ で、合っている。`
          : `はしから組にして確かめる。$1+${n}=${n + 1}$、$2+${n - 1}=${n + 1}$ のように組にすると、和が $${n + 1}$ の組が $${pair}$ 組${n % 2 ? `できて、まん中の $${mid}$ がのこる。$${n + 1}×${pair}+${mid}=${N}$` : `。$${n + 1}×${pair}=${N}$`}。`;
    return s.done({ check: half ? byPair : sh === 'rect' ? `わり算で確かめる。$${N}÷${n}=${n + 1}$ で、よこは、たてより $1$ 個多い。` : `べつの数え方：四すみもうめると、1辺 $${n + 2}$ 枚の正方形で $${(n + 2) ** 2}$ 枚。四すみの $4$ 枚をひくと $${N}$ 枚。` });
  },
};
