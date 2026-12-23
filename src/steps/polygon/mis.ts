/* 分からない角を求める：内角（か外角）のならびから x、内角と外角がまざった図 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Board, angleScene, fitTo, innerW, outerW, type AngSpec, type FigSpec } from '../../figure/anglefig.ts';
import type { P2, Pen } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { steps, why } from '../../kit/build.ts';
import { eq } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { chooseVal } from '../../kit/value.ts';
import { nodesOf, nodesStr, rList, rOpt, rPoly, vals, type Vals } from '../../kit/vals.ts';
import { mWidth, mx } from '../../math/m.ts';
import { coefOf, pMxs, pvars, type Poly } from '../../math/poly.ts';
import { tu, CYC, M, X, checkAng, col, dg, dt, gon, inSum, minus, nMx, num, sumQ, type Part, type Sub } from './base.ts';
import { H, an, outs, rayOf, sidesOf, tanGon, triMarks } from './figs.ts';
import { whyLine, whyTimes, whyWalk } from './whys.ts';

const GOT = '∠x の大きさが分かった';
const ASK = '$∠x$ の大きさを求めよう。';
/** 外角の大きさ es から作った多角形を、紙に入れる。まわりに、外角の線と文字の場所をあける。内角だけの図（inn）では、その場所がいらないので、大きくかく */
const place = (es: readonly number[], inn = false): P2[] => fitTo(tanGon(es), inn ? { x0: 40, y0: 14, x1: 303, y1: H - 14 } : { x0: 66, y0: 38, x1: 277, y1: H - 38 }) as P2[];
/** 図がつぶれない角の大きさ */
const MIN = 20,
  MAX = 172;
const checkFig = (inner: number, name: string): void => {
  if (inner < MIN - 1e-9 || inner > MAX + 1e-9) throw new UserError(`${name}が、内角で ${dt(Math.round(inner * 100) / 100)} になります。図がつぶれないように、どの内角も ${MIN}° から ${MAX}° までにしてください`);
};

/* ======== 角のならび ======== */

interface A1 {
  /** x をふくむ式か、数 */
  ps: Poly[];
  /** x の値と、それぞれの角の大きさ */
  x: Rat;
  qs: Rat[];
  ask: 'in' | 'out';
  /** 「x」が1つだけで、ほかはぜんぶ数か（ひき算だけで求められる） */
  plain: boolean;
}
/** 角の文字。数なら 110°、x だけなら x、式なら x+20 */
const lab = (p: Poly): string => (pvars(p).length ? pMxs(p, true) : dg(coefOf(p, 'x', 0)));
/** ぜんぶたした式 */
const joined = (ps: readonly Poly[]): string => ps.map((q, i) => (i && !pMxs(q, true).startsWith('-') ? '+' : '') + pMxs(q, true)).join('');
const isX = (p: Poly): boolean => pvars(p).length > 0;
/** 色：分かっている角は順に、x の角は赤 */
function pensOf(ps: readonly Poly[]): Pen[] {
  let k = 0;
  return ps.map((p) => (isX(p) ? 'e' : CYC[k++ % 4]));
}
function misFig(p: A1, o: { solved?: boolean; on?: (i: number) => boolean } = {}): FigSpec {
  const inn = p.ask === 'in',
    es = p.qs.map((q) => (inn ? 180 - num(q) : num(q))),
    ps = place(es, inn),
    pens = pensOf(p.ps),
    n = es.length;
  return {
    h: H,
    lines: [...sidesOf(ps), ...(inn ? [] : ps.map((_, i) => rayOf(ps, i, 32)))],
    angs: ps.map((_, i): AngSpec => an(`e${i}`, inn ? innerW(ps, i) : outerW(ps, i), o.solved ? dg(p.qs[i]) : lab(p.ps[i]), pens[i], { ...(isX(p.ps[i]) && o.solved ? { bold: true } : {}), ...(inn ? {} : { r: 24 }) })),
    alt: `${gon(n)}。${inn ? '内角' : '外角'}は、順に ${p.ps.map((q, i) => (o.solved ? dt(p.qs[i]) : isX(q) ? 'x をふくむ角' : dt(p.qs[i]))).join('、')}`,
  };
}
export const mis: Sub<A1> = {
  kind: {
    k: 'mis',
    name: '分からない角',
    group: '角を求める',
    sub: '角のならびから x を求める',
    form: '多角形の {a} が順に\n{0}（度）\nのとき、$x$ は？',
    f: [{ name: '角のならび', keys: ['x', ','], ops: '.+-', size: 'full' }],
    o: [
      {
        name: '角の種類',
        items: [
          { v: 'in', t: '内角' },
          { v: 'out', t: '外角' },
        ],
      },
    ],
    ex: [vals('mis', ['110,95,x,120,105'], ['in']), vals('mis', ['70,85,x,95'], ['out']), vals('mis', ['x,2x,x+20,110,90'], ['in']), vals('mis', ['90,x,130,115,140,125'], ['in'])],
    note: '角を「,」でくぎって、3つから8つまで。分からない角は $x$。$2x$ や $x+20$ も入れられる',
  },
  read(v) {
    const ask = rOpt(v, 0, ['in', 'out']),
      N = '角のならび';
    if (!v.f[0]?.length) throw new UserError('角のならびが空です。「110,95,x,120」のように、「,」でくぎって入れてください');
    const parts = nodesStr(v.f[0]).split(',');
    if (parts.length > 1 && !parts[parts.length - 1].trim()) parts.pop();
    if (parts.some((s) => !s.trim())) throw new UserError('「,」が続いています。間に、角の大きさを入れてください');
    if (parts.length < 3) throw new UserError('角は、3つ以上入れてください（「,」でくぎります）');
    if (parts.length > 8) throw new UserError('角は、8つまでにしてください（それより多いと、図に入りません）');
    const ps = parts.map((s, i) => rPoly(nodesOf(s), `${i + 1}つめの角`, { maxDeg: 1, vars: 'x' }));
    if (ps.some((p) => pvars(p).some((c) => c !== 'x'))) throw new UserError('分からない角に使える文字は、x だけです');
    if (!ps.some(isX)) throw new UserError(`${N}に x がありません。求めたい角を x にしてください`);
    ps.forEach((p, i) => !isX(p) && checkAng(coefOf(p, 'x', 0), `${i + 1}つめの角`));
    const n = ps.length,
      S = ask === 'in' ? inSum(n) : 360,
      c = sumQ(...ps.map((p) => coefOf(p, 'x', 1))),
      k = sumQ(...ps.map((p) => coefOf(p, 'x', 0)));
    if (c.n === 0) throw new UserError('x が消えてしまい、大きさが決まりません。x の数を見なおしてください');
    const x = qdiv(qsub(Q(S), k), c);
    const qs = ps.map((p) => qadd(qmul(coefOf(p, 'x', 1), x), coefOf(p, 'x', 0)));
    qs.forEach((q, i) => {
      if (num(q) <= 0)
        throw new UserError(isX(ps[i]) && ps.filter(isX).length === 1 ? `ほかの角の和が ${dt(k)} で、もう${ask === 'in' ? `${gon(n)}の内角の和 ${S}°` : '外角の和 360°'} 以上あります。角を小さくしてください` : `${i + 1}つめの角が、0° 以下になってしまいます。角を見なおしてください`);
      if (num(q) >= 180) throw new UserError(`${i + 1}つめの角が ${dt(q)} で、180° 以上になってしまいます。へこみのない多角形になるように、角を見なおしてください`);
      checkFig(ask === 'in' ? num(q) : 180 - num(q), `${i + 1}つめの角`);
    });
    const xs = ps.filter(isX);
    if (xs.length > 1 && mWidth(mx(joined(ps))) > 19) throw new UserError('式が長くなりすぎて、画面に入りません。x の式の角を、もう少し少なくしてください');
    return { ps, x, qs, ask, plain: xs.length === 1 && num(coefOf(xs[0], 'x', 1)) === 1 && coefOf(xs[0], 'x', 0).n === 0 };
  },
  fig: (p) => angleScene(misFig(p)),
  text: (p) => `${gon(p.ps.length)}の${p.ask === 'in' ? '内角' : '外角'}から x を求める`,
  ask: (p) => ({ text: p.plain ? `図の${gon(p.ps.length)}で、${ASK}` : `図の${gon(p.ps.length)}で、$x$ の値を求めよう。` }),
  start: (p) => (p.plain ? '∠x の大きさを求める' : 'x の値を求める'),
  solve(p) {
    const b = steps(),
      bd = new Board(),
      n = p.ps.length,
      inn = p.ask === 'in',
      S = inn ? inSum(n) : 360,
      W = inn ? '内角' : '外角',
      pens = pensOf(p.ps),
      f0 = misFig(p);
    const known: Part[] = p.ps.flatMap((q, i) => (isX(q) ? [] : [{ s: col(pens[i], dg(p.qs[i])), q: p.qs[i] }]));
    b.start(p.plain ? eq(X, '"？"') : eq('#e{x}', '"？"'), { label: '問題の図', goal: this.start(p), desc: `角が ${tu(n)}だから、${gon(n)}。印がついているのは **${W}**`, ...bd.show(f0) });
    if (inn) {
      b.group({
        label: '内角の和を求める',
        goal: `${gon(n)}の内角の和が、何度かを決める`,
        desc: `三角形に分けると ${tu(n - 2)}。${M(`180°×(${n}-2)=${S}°`)}`,
        quiz: chooseVal(`${gon(n)}の内角の和は？`, `$180°×(${n}-2)$`, [
          [`$180°×${n}$`, '1つの頂点から対角線をひくと、三角形はいくつできる？'],
          n > 3 && n !== 5 && [`$180°×(${n}-3)$`, '3 をひくと、対角線の数。三角形の数は、いくつだったかな？'],
          n !== 4 && ['$360°$', 'いつも $360°$ なのは、**外角**の和だよ'],
        ]),
      });
      /* 三角形に分ける手では、角の大きさの文字をしまって、三角形の数を数えられるようにする */
      const ps = place(p.qs.map((q) => 180 - num(q)), true);
      const ds: FigSpec['lines'] = Array.from({ length: n - 3 }, (_, i) => ({ id: `h${i}`, a: ps[n - 1], b: ps[i + 1], pen: 'b' as Pen, w: 2.2 }));
      const split: FigSpec = {
        ...f0,
        back: triMarks(Array.from({ length: n - 2 }, (_, i) => ({ p: ps[n - 1], a: ps[i], b: ps[i + 1] }))),
        lines: [...f0.lines, ...ds],
        angs: [],
        alt: n === 3 ? '三角形は、もとのままで 1つ' : `${gon(n)}を、1つの頂点からの対角線で ${tu(n - 2)}の三角形に分けた図`,
      };
      b.step(eq('内角の和', `180°×(${n}-2)`), { label: '三角形に分ける', desc: n === 3 ? '三角形は、もとのままで 1つ' : `1つの頂点から対角線をひくと、三角形が ${tu(n - 2)}`, ...bd.show(split), why: whyTimes(n) });
      b.step(eq('内角の和', `${S}°`), { label: '計算する', desc: M(`180°×${n - 2}=${S}°`), ...bd.show(f0) });
    } else {
      const ps = place(p.qs.map(num));
      b.add(eq('外角の和', '360°'), {
        label: '外角の和を使う',
        goal: '何角形でも決まっている、外角の和を使う',
        desc: '外角を1点に集めると、ちょうど1周。**何角形でも** $360°$',
        ...bd.show(outs(n, 0, { ps, pens, total: true })),
        ms: 2400,
        quiz: chooseVal(`${gon(n)}の外角の和は？`, '$360°$', [
          [`$${inSum(n) === 360 ? 540 : inSum(n)}°$`, inSum(n) === 360 ? '外角を1か所に集めると、何周になる？' : 'それは**内角**の和。外角の和は、いつも同じだよ'],
          ['$180°$', '外角を1か所に集めると、ちょうど1周になるよ'],
          [`$180°×${n}$`, 'それは、内角と外角を、ぜんぶたした角だよ'],
        ]),
        why: whyWalk(Math.max(3, n), n > 6 ? '六角形の例。' : ''),
      });
    }
    const T: Part = { s: `${S}°`, q: Q(S) };
    if (p.plain) {
      const sum = sumQ(...known.map((k) => k.q)),
        q360 = qsub(Q(inn ? 360 : inSum(n)), sum);
      minus(b, {
        lhs: X,
        from: T,
        parts: known,
        label: `${W}の和からひく`,
        goal: `${W}の和から、分かっている角をひく`,
        desc: `${W}の和 $${S}°$ から、分かっている角をぜんぶひいた残りが ${M(X)}`,
        ng: [num(q360) > 0 && num(q360) < 180 && num(q360) !== num(p.x) && [M(dg(q360)), inn ? `$360°$ は外角の和。${gon(n)}の内角の和からひこう` : '内角の和ではなくて、**外角**の和からひこう']],
        first: inn ? {} : bd.show(f0),
        end: bd.show(misFig(p, { solved: true })),
        why: why('なぜ、ひき算で出るの？', `${tu(n)}の${W}をぜんぶたすと $${S}°$。分かっている ${tu(n - 1)}をのぞけば、のこりは1つ分。`, [
          { lines: [eq(`#e{x}+${known.map((k) => k.s).join('+')}`, `${S}°`), eq(`#e{x}+${dg(sum)}`, `${S}°`)], note: 'たし算の式に書いてから、分かっている角を右へ移す、と考えてもよい' },
        ]),
      });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `ぜんぶたすと、${M(`${p.qs.map((q) => dg(q)).join('+')}`)} で、ちょうど ${M(`${S}°`)}`, doneGoal: GOT });
    }
    const join = joined(p.ps);
    /* 数だけの角は、先にたして1つにしておく（方程式の行が長くならず、どこを見ればよいかが分かる） */
    const nums = p.ps.filter((q) => !isX(q)),
      total = sumQ(...nums.map((q) => coefOf(q, 'x', 0)));
    const E = new LinEq([joined(p.ps.filter(isX)), ...(nums.length ? [nMx(total, true)] : [])].join('+'), `${S}`, { v: 'x' });
    b.add(eq(p.ps.map((q, i) => (i && !pMxs(q, true).startsWith('-') ? '+' : '') + col(pens[i], pMxs(q, true))).join(''), `${S}`), {
      label: '方程式を作る',
      goal: `${W}をぜんぶたした式を作る`,
      desc: `${tu(n)}の${W}をたすと $${S}°$（式では ° を省いて書く）`,
      ...bd.show(f0),
      quiz: chooseVal('どんな方程式ができる？', `$${join}=${S}$`, [
        [`$${join}=${S === 360 ? 540 : 360}$`, inn ? (S === 360 ? '四角形の内角の和を、もう一度たしかめよう' : 'いつも $360°$ なのは、外角の和だよ') : '外角の和は、何角形でも同じだったね'],
        [`$${join}=${S + 180}$`, `${W}の和を、もう一度たしかめよう`],
        [`$${join}=${n > 3 && inn && S - 180 !== 360 ? S - 180 : 180}$`, `角は ${tu(n)}あるよ。${W}の和は何度？`],
      ]),
      why: why('なぜ、式が作れるの？', `どの角も、数か $x$ の式で書けている。${W}の和が $${S}°$ と分かっているから、**ぜんぶたした式**が作れる。`, [{ lines: p.ps.map((q, i) => eq(`"${i + 1}つめ"`, `#${pens[i]}{${lab(q)}}`)) }]),
    });
    if (nums.length > 1) b.add(E.line(), { label: '数の角をたす', goal: '分かっている角を、先に1つにまとめる', desc: `数だけの角をたすと ${M(nMx(total, true))}` });
    E.solve(b, { fold: '方程式を解く', goal: 'x の値を求める', fig: (done) => (done ? bd.show(misFig(p, { solved: true })) : null) });
    return b.done({ answer: M(`x=${nMx(p.x, true)}`), check: `$x$ に入れると、角は ${p.qs.map((q) => M(dg(q))).join('、')}。たすと ${M(`${S}°`)} になる`, doneGoal: 'x の値が分かった' });
  },
  make(t, lv) {
    return until(() => {
      const ask: 'in' | 'out' = lv === 1 ? 'in' : lv === 2 ? 'out' : t.pick(['in', 'out'] as const);
      const n = ask === 'in' ? t.pick([4, 5, 5, 6]) : t.pick([3, 4, 5, 5, 6]);
      if (lv >= 3) return misEq(t, ask, n, lv);
      const S = ask === 'in' ? inSum(n) : 360,
        mean = S / n;
      const as = Array.from({ length: n - 1 }, () => Math.round((mean + t.ri(-28, 28)) / 5) * 5 + (t.chance(0.25) ? t.ri(-4, 4) : 0));
      const x = S - as.reduce((s, a) => s + a, 0);
      const ok = (a: number): boolean => (ask === 'in' ? a >= 55 && a <= 160 : a >= 28 && a <= 130);
      if (![...as, x].every(ok) || as.includes(x)) return null;
      const s: string[] = as.map(String);
      s.splice(t.ri(0, n - 1), 0, 'x');
      return vals('mis', [s.join(',')], [ask]);
    });
  },
};
/** x の式がまじる問題。レベル4では、x の角がいつも3つ */
function misEq(t: Tools, ask: 'in' | 'out', n: number, lv: number): Vals | null {
  const S = ask === 'in' ? inSum(Math.min(n, 5)) : 360,
    x = t.ri(4, 22) * 5;
  const forms = t.shuffle(['x', '2x', `x+${t.ri(1, 6) * 5}`, `x-${t.ri(1, 3) * 5}`, 'x']).slice(0, lv >= 4 ? 3 : 2);
  const val = (f: string): number => (f === '2x' ? 2 * x : f === 'x' ? x : x + Number(f.slice(1)));
  const m = Math.min(n, 5) - forms.length;
  if (m < 1) return null;
  const rest = S - forms.reduce((s, f) => s + val(f), 0);
  const as = Array.from({ length: m - 1 }, () => Math.round((rest / m + t.ri(-15, 15)) / 5) * 5);
  const last = rest - as.reduce((s, a) => s + a, 0);
  const all = [...forms.map(val), ...as, last];
  if (!all.every((a) => (ask === 'in' ? a >= 50 && a <= 160 : a >= 28 && a <= 130))) return null;
  return vals('mis', [t.shuffle([...forms, ...as.map(String), String(last)]).join(',')], [ask]);
}

/* ======== 内角と外角がまざった図 ======== */

interface A2 {
  /** 図のならびの順の角。t は、内角・外角のどちらの印か。q が null なら x */
  as: { q: Rat; x: boolean; t: 'in' | 'out' }[];
  ask: 'in' | 'out';
}
const outerOf = (a: { q: Rat; t: 'in' | 'out' }): Rat => (a.t === 'out' ? a.q : qsub(Q(180), a.q));
function mixFig(p: A2, o: { conv?: number; solved?: boolean; xo?: string } = {}): FigSpec {
  const ps = place(p.as.map((a) => num(outerOf(a))));
  let k = 0;
  const angs: AngSpec[] = [];
  /* conv は、外角になおしおわった内角の数（1手で1つずつ、なおしていく） */
  const inner = p.as.filter((a) => a.t === 'in' && !a.x);
  const conv = p.as.map((a) => a.t === 'in' && (a.x ? o.xo !== undefined : inner.indexOf(a) < (o.conv ?? 0)));
  const rays = p.as.flatMap((a, i) => (a.t === 'out' || conv[i] ? [rayOf(ps, i, 34)] : []));
  p.as.forEach((a, i) => {
    const pen: Pen = a.x ? 'e' : CYC[k++ % 4];
    const v = a.x ? (o.solved ? dg(a.q) : 'x') : dg(a.q);
    angs.push(an(`e${i}`, a.t === 'in' ? innerW(ps, i) : outerW(ps, i), v, pen, { ...(a.t === 'out' ? { r: 24 } : {}), ...(conv[i] && !a.x ? { o: 0.35 } : {}), ...(o.solved && a.x ? { bold: true } : {}) }));
    if (conv[i]) angs.push(an(`f${i}`, outerW(ps, i), a.x ? (o.xo ?? '') : dg(outerOf(a)), a.x ? 'g' : pen, { r: 24 }));
  });
  return { h: H, lines: [...sidesOf(ps), ...rays], angs, alt: `${gon(p.as.length)}。${p.as.map((a) => `${a.t === 'in' ? '内角' : '外角'}が ${a.x && !o.solved ? 'x' : dt(a.q)}`).join('、')}` };
}
export const mix: Sub<A2> = {
  kind: {
    k: 'mix',
    name: '内角と外角',
    group: '角を求める',
    sub: '内角と外角がまざった図',
    form: '多角形の内角 {0}（度）、\n外角 {1}（度）が分かっている。\nのこりの1つの {a} の大きさは？',
    f: [
      { name: '内角', keys: [','], ops: '.', size: 'l' },
      { name: '外角', keys: [','], ops: '.', size: 'l' },
    ],
    o: [
      {
        name: 'のこりの角',
        items: [
          { v: 'in', t: '内角' },
          { v: 'out', t: '外角' },
        ],
      },
    ],
    ex: [vals('mix', ['110', '60,95'], ['in']), vals('mix', ['120,105', '70,80'], ['out']), vals('mix', ['100,130,115', '65'], ['in'])],
    note: '角がいくつもあるときは「,」でくぎる。角の数は、合わせて 7つまで',
  },
  read(v) {
    const ask = rOpt(v, 0, ['in', 'out']);
    const ins = rList(v.f[0], '内角', { noFrac: true }),
      os = rList(v.f[1], '外角', { noFrac: true });
    ins.forEach((q) => checkAng(q, `内角 ${dt(q)} `.trim()));
    os.forEach((q) => checkAng(q, `外角 ${dt(q)} `.trim()));
    const m = ins.length + os.length;
    if (m > 7) throw new UserError('角の数は、内角と外角を合わせて 7つまでにしてください（それより多いと、図に入りません）');
    ins.forEach((q) => checkFig(num(q), `内角 ${dt(q)}`));
    os.forEach((q) => checkFig(180 - num(q), `外角 ${dt(q)}`));
    /* 図では、内角と外角を、かわるがわるにならべる */
    const list: A2['as'] = [];
    for (let i = 0; i < Math.max(ins.length, os.length); i++) {
      if (os[i]) list.push({ q: os[i], x: false, t: 'out' });
      if (ins[i]) list.push({ q: ins[i], x: false, t: 'in' });
    }
    const xo = qsub(Q(360), sumQ(...list.map(outerOf)));
    if (num(xo) <= 0) throw new UserError(`分かっている角を外角になおしてたすと ${dt(qsub(Q(360), xo))} で、もう 360° 以上あります。外角を小さくするか、内角を大きくしてください`);
    if (num(xo) >= 180) throw new UserError(`のこりの外角が ${dt(xo)} で、180° 以上になってしまいます。角の数をふやすか、外角を大きくしてください`);
    checkFig(180 - num(xo), 'のこりの角');
    list.splice(Math.floor((m + 1) / 2), 0, { q: ask === 'out' ? xo : qsub(Q(180), xo), x: true, t: ask });
    return { as: list, ask };
  },
  fig: (p) => angleScene(mixFig(p)),
  text: (p) => `${gon(p.as.length)}の内角と外角から x を求める`,
  ask: (p) => ({ text: `図の${gon(p.as.length)}で、${ASK}` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      n = p.as.length,
      x = p.as.find((a) => a.x)!,
      xo = outerOf(x);
    let k = 0;
    const list = p.as.filter((a) => !a.x).map((a) => ({ ...a, pen: CYC[k++ % 4] }));
    const ins = list.filter((a) => a.t === 'in');
    b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `${gon(n)}。形の**中**の角が内角、辺をのばした**外**の角が外角`, ...bd.show(mixFig(p)) });
    const f = ins[0],
      fo = outerOf(f);
    b.group({
      label: '外角にそろえる',
      goal: '内角を、となりの外角になおす',
      desc: '内角と外角がまざったままでは、たせない。和がいつも $360°$ の**外角**にそろえる',
      quiz: chooseVal(`内角 $${dg(f.q)}$ の、となりの外角は？`, M(dg(fo)), [
        [M(dg(f.q)), '等しくなるのは、$90°$ のときだけ。合わせて一直線になるよ'],
        [M(dg(qsub(Q(360), f.q))), '内角と外角を合わせると、1周ではなくて、一直線だよ'],
        num(fo) > 10 && [M(dg(qsub(fo, Q(10)))), 'ひき算を、もう一度ていねいにしてみよう'],
        [M(dg(qadd(fo, Q(10)))), 'ひき算を、もう一度ていねいにしてみよう'],
      ]),
    });
    ins.forEach((a, i) => {
      const s = `#${a.pen}{${dg(a.q)}}`;
      b.step(eq(`${s}の"となり"`, `180°-${s}=${dg(outerOf(a))}`), { label: ins.length > 1 ? `内角をなおす（${i + 1}つめ）` : '内角をなおす', desc: `内角 ${M(s)} の、となりの外角は ${M(dg(outerOf(a)))}`, ...bd.show(mixFig(p, { conv: i + 1 })), ...(i === 0 ? { why: whyLine(n, 1) } : {}) });
    });
    const lhs = x.t === 'out' ? X : '#g{∠x"の外角"}';
    minus(b, {
      lhs,
      from: { s: '360°', q: Q(360) },
      parts: list.map((a) => ({ s: `#${a.pen}{${dg(outerOf(a))}}`, q: outerOf(a) })),
      label: '360° からひく',
      goal: '外角の和 360° から、分かっている外角をひく',
      desc: '外角の和は、何角形でも $360°$。分かっている外角を、ぜんぶひく',
      q: x.t === 'out' ? '$∠x$ の大きさは？' : '$∠x$ の、となりの外角は？',
      ng: [x.t === 'in' && [M(dg(x.q)), 'それは内角のほうの大きさ。まず、外角を求めているよ']],
      why: whyWalk(n, n > 6 ? '六角形の例。' : ''),
      ...(x.t === 'in' ? { first: bd.show(mixFig(p, { conv: 9, xo: '' })), end: bd.show(mixFig(p, { conv: 9, xo: dg(xo) })) } : { end: bd.show(mixFig(p, { conv: 9, solved: true })) }),
    });
    if (x.t === 'in')
      b.add(eq(X, `180°-${dg(xo)}=${dg(x.q)}`), {
        label: '内角にもどす',
        goal: '求めるのは内角だから、もどす',
        desc: `となりの外角が ${M(dg(xo))} だから、${M(`∠x=180°-${dg(xo)}=${dg(x.q)}`)}`,
        ...bd.show(mixFig(p, { solved: true })),
        quiz: chooseVal('$∠x$ の大きさは？', M(dg(x.q)), [
          [M(dg(xo)), 'それは**外角**。図の $x$ は、形の中の角だよ'],
          [M(dg(qsub(Q(360), xo))), '内角と外角を合わせると、一直線だよ'],
          [M(dg(qsub(x.q, Q(10)))), 'ひき算を、もう一度ていねいにしてみよう'],
        ]),
      });
    const inAll = p.as.map((a) => qsub(Q(180), outerOf(a)));
    return b.done({ answer: M(`∠x=${dg(x.q)}`), check: `内角にそろえてたしても、${M(inAll.map((q) => dg(q)).join('+'))} で ${M(`${inSum(n)}°`)}。${gon(n)}の内角の和と合っている`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const n = t.pick([4, 5, 5, 6]),
        k = t.ri(1, n - 2);
      const es = Array.from({ length: n - 1 }, () => Math.round((360 / n + t.ri(-22, 22)) / 5) * 5);
      const last = 360 - es.reduce((s, e) => s + e, 0);
      if (![...es, last].every((e) => e >= 28 && e <= 125)) return null;
      return vals('mix', [es.slice(0, k).map((e) => 180 - e).join(','), es.slice(k).join(',')], [t.pick(['in', 'out'])]);
    }),
};
