/* 正負の数の計算（中1）。計算そのものは src/kit/arith.ts。ここには、出題・入力・まとめを書く。 */
import { Q, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { arrowsFig, Arith, WHY_ORDER } from '../../kit/arith.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import type { Point, Theme, Why } from '../../kit/theme.ts';
import { nodesStr, rExpr, vals, type Vals } from '../../kit/vals.ts';
import { axis, lineFrame, lineRange } from '../../figure/numline.ts';
import { dim, dotp, txt, type Scene } from '../../figure/scene.ts';
import { evalQ, type E } from '../../math/ast.ts';
import { mWidth, mx, plain, richText } from '../../math/m.ts';
import { nMx, qnum, sMx } from '../../math/num.ts';
import { KUFU, makeBun, makeInv, readBun, readInv, solveBun, solveInv, type BunP, type InvP } from './kufu.ts';

interface CalcP {
  k: 'calc';
  /** 打ったとおりの式（記法） */
  s: string;
  e: E;
}
export type P = CalcP | BunP | InvP;

/* ---- 出題 ---- */

/** かっこつきの数。(+3) のように + も書く */
const pp = (v: Rat | number): string => `(${sMx(v, true)})`;
/** 式の途中に置く数。正ならそのまま、負ならかっこ */
const inn = (v: Rat | number): string => (qnum(typeof v === 'number' ? Q(v) : v) < 0 ? `(${nMx(v, true)})` : nMx(v, true));

const small = (t: Tools, m: number): Rat => {
  /* 整数が中心。ときどき小数・分数 */
  const r = t.rng();
  if (r < 0.72) return Q(t.nz(-m, m));
  if (r < 0.86) return Q(t.nz(-49, 49), 10);
  const d = t.pick([2, 3, 4, 5, 6]);
  return Q(t.nz(-2 * d + 1, 2 * d - 1), d);
};
const kindOf = (q: Rat): 'i' | 'd' | 'f' => (q.d === 1 ? 'i' : 10 % q.d === 0 && q.d !== 2 && q.d !== 5 ? 'd' : q.d === 10 ? 'd' : 'f');

function lv1(t: Tools): string {
  return until(() => {
    const a = small(t, 12);
    let b = small(t, 12);
    /* 小数は小数どうし、分数は分数どうし（整数はどちらともよい） */
    if (a.d !== 1 && b.d !== 1) b = a.d === 10 || a.d === 100 ? Q(t.nz(-49, 49), 10) : Q(t.nz(-9, 9), t.pick([a.d, a.d, 2, 3, 6]));
    if (kindOf(a) !== kindOf(b) && a.d !== 1 && b.d !== 1) return null;
    if (a.n > 0 && b.n > 0 && t.chance(0.6)) return null;
    const f = (q: Rat, lead: boolean): string => {
      const m = q.d === 1 || q.d === 10 ? nMx(q, true) : nMx(q);
      return lead ? m : m;
    };
    const s = (q: Rat): string => (q.n < 0 ? '' : '+') + f(q, true);
    const op = t.chance(0.5) ? '+' : '-';
    const v = op === '+' ? qnum(a) + qnum(b) : qnum(a) - qnum(b);
    if (Math.abs(v) > 20) return null;
    /* 3つの形：(−7)−(−2)、−7−(−2)、3−8 */
    const r = t.rng();
    if (r < 0.6) return `(${s(a)})${op}(${s(b)})`;
    if (r < 0.8 && b.n < 0) return `${f(a, true)}${op}(${f(b, true)})`;
    if (b.n > 0 && (a.n < 0 || op === '-')) return `${f(a, true)}${op}${f(b, true)}`;
    return null;
  });
}
function lv2(t: Tools): string {
  return until(() => {
    const n = t.pick([3, 3, 4, 4, 5]);
    const frac = t.chance(0.14);
    const d = t.pick([4, 6, 8, 12]);
    const a = Array.from({ length: n }, () => (frac ? Q(t.nz(-7, 7), t.pick([2, 3, 4, d].filter((k) => d % k === 0))) : Q(t.nz(-13, 13))));
    let s = '',
      par = 0,
      v = 0;
    a.forEach((q, i) => {
      const op = i === 0 ? '' : t.chance(0.5) ? '+' : '-';
      const m = nMx(q);
      v += (op === '-' ? -1 : 1) * qnum(q);
      if (q.n < 0) {
        s += i === 0 ? (t.chance(0.5) ? `(${m})` : m) : `${op}(${m})`;
        if (i) par++;
      } else if (i && t.chance(0.25)) {
        s += `${op}(+${m})`;
        par++;
      } else s += op + m;
    });
    if (!par && t.chance(0.6)) return null;
    if (Math.abs(v) > 25 || a.every((q) => q.n > 0)) return null;
    return s;
  });
}
function lv3(t: Tools): string {
  return until(() => {
    const r = t.rng();
    if (r < 0.2) {
      /* 累乗だけ */
      const b = t.pick([2, 3, 4, 5, 6, 7, 8, 9, 10]),
        n = b <= 3 ? t.pick([2, 3, 3, 4]) : b <= 5 ? t.pick([2, 3]) : 2;
      const f = t.pick(['p', 'n', 'x']);
      if (f === 'p') return `(-${b})^${n}`;
      if (f === 'n') return `-${b}^${n}`;
      const k = t.nz(-5, 5);
      return `${inn(k)}×(-${Math.min(b, 5)})^${Math.min(n, 3)}`;
    }
    if (r < 0.42) {
      /* 2つの数の、かけ算・わり算 */
      const x = t.nz(-12, 12),
        y = t.nz(-12, 12);
      if (x > 0 && y > 0) return null;
      if (Math.abs(x) < 2 || Math.abs(y) < 2) return null;
      return t.chance(0.5) ? `${pp(x)}×${pp(y)}` : `${pp(x * y)}÷${pp(y)}`;
    }
    if (r < 0.55) {
      /* 分数・小数 */
      const p = t.pick([2, 3, 4, 5]),
        q = t.pick([3, 4, 5, 6, 7, 8]);
      const a = Q(t.nz(-7, 7), p),
        b = Q(t.nz(-9, 9), q);
      if (a.d === 1 || (a.n > 0 && b.n > 0)) return null;
      return `${inn(a)}${t.pick(['×', '÷'])}${inn(b)}`;
    }
    /* 3つか4つの数 */
    const n = t.pick([3, 3, 4]);
    let s = '',
      v = Q(1),
      neg = 0,
      div = 0;
    for (let i = 0; i < n; i++) {
      const k = t.pick([2, 3, 4, 5, 6, 8, 9, 12, 15]) * (t.chance(0.55) ? -1 : 1);
      const o = i === 0 ? '' : t.chance(0.45) ? '÷' : '×';
      if (k < 0) neg++;
      if (o === '÷') div++;
      v = qmul(v, o === '÷' ? Q(1, k) : Q(k));
      s += o + inn(k);
    }
    if (!neg || !div || v.d > 6 || Math.abs(v.n) > 90) return null;
    return s;
  });
}
function lv4(t: Tools): string {
  return until(() => {
    const k = (m: number): number => t.nz(-m, m);
    const sq = (): string => {
      const b = t.ri(2, 5);
      return t.pick([`(-${b})^2`, `(-${b})^2`, `${b}^2`, `(-2)^3`]);
    };
    const f = t.ri(0, 8);
    let s = '';
    if (f === 0) s = `${nMx(k(9))}-${sq()}×${inn(k(5))}`;
    else if (f === 1) s = `-${t.ri(2, 5)}^2+${inn(k(6))}×${inn(k(6))}`;
    else if (f === 2) {
      const d = t.nz(-6, 6);
      s = `${nMx(k(9))}${t.pick(['+', '-'])}${inn(d * k(6))}÷${inn(d)}`;
    } else if (f === 3) s = `${inn(k(6))}×${inn(k(6))}-${inn(k(7))}×${inn(k(6))}`;
    else if (f === 4) s = `${inn(k(5))}×(${nMx(k(8))}${t.pick(['+', '-'])}${t.ri(2, 9)})${t.pick(['+', '-'])}${inn(k(9))}`;
    else if (f === 5) {
      const b = t.ri(2, 4),
        d = t.pick([2, 3, 4, 6]);
      s = `${nMx(k(9))}-(${nMx(k(4) * d)}+(-${b})^2)÷${inn(t.chance(0.5) ? d : -d)}`;
    } else if (f === 6) {
      const p = t.pick([
        [2, 6],
        [3, 6],
        [2, 4],
        [3, 4],
      ]);
      s = `-${t.ri(2, 3)}^2+${inn(-t.pick([3, 6, 12]))}×([1/${p[0]}]-[${t.pick([1, 3, 5].filter((x) => x < p[1]))}/${p[1]}])`;
    } else if (f === 7) s = `${sq()}÷${inn(t.pick([-2, 2, -4, 4]))}-${inn(k(6))}×${inn(k(4))}`;
    else s = `${inn(k(4))}×{${nMx(k(6))}-(${nMx(k(5))}-${t.ri(2, 8)})}`.replace(/[{}]/g, (c) => (c === '{' ? '(' : ')'));
    /* 3乗をかけ算で書いた行が、1行に入らなくなる組み合わせは出さない */
    if (s.includes('^3') && s.length > 20) return null;
    const e = rExpr(vals('calc', [s]).f[0], '式');
    let v: Rat;
    try {
      v = evalQ(e);
    } catch {
      return null;
    }
    if (v.d > 6 || Math.abs(v.n) > 80) return null;
    /* 途中の数が大きくなりすぎるもの・分数がつづくものは出さない */
    return s;
  });
}

/* ---- まとめ ---- */

/** 1つの数の、数直線での場所と絶対値 */
function absFig(v: number): Scene {
  return {
    ...lineFrame(-8.6, 9, 1.7, 46),
    els: [
      ...axis({ min: -8.6, max: 9, major: 1, minor: 1 }),
      ...(v ? [dim('d', v < 0 ? [v, 0] : [0, 0], v < 0 ? [0, 0] : [v, 0], `${Math.abs(v)}`, { off: 22, pen: 'c', size: 16 })] : []),
      dotp('p', [v, 0], { pen: v < 0 ? 'e' : v > 0 ? 'a' : 'k', r: 7 }),
      dotp('m', [-v, 0], { pen: 'g', r: 4.5, hollow: true }),
      ...(v ? [txt('t', [v, 0], sMx(v), { pen: v < 0 ? 'e' : 'a', dy: 33, size: 15, bold: true, box: true })] : []),
    ],
    alt: `数直線の上の ${String(v).replace('-', '−')} と、0 からのきょり ${Math.abs(v)}`,
  };
}
const sumRange = lineRange([-16, 16]);
const points: Point[] = [
  {
    title: '符号と絶対値',
    text: '0 より大きい数が **正の数**、0 より小さい数が **負の数**。\n数直線で、**0 からのきょり**を **絶対値** という。符号をとった数と同じ。',
    lab: {
      params: [{ id: 'v', name: '数', min: -8, max: 8, step: 1, init: -5, fmt: (v) => (v > 0 ? '+' : '') + v }],
      scene: ({ v }) => absFig(v),
      say: ({ v }) => (v === 0 ? '$0$ の絶対値は $0$。0 は、正の数でも負の数でもない' : `$${sMx(v)}$ の絶対値は $${Math.abs(v)}$。反対の符号の $${sMx(-v)}$ も、絶対値は同じ`),
      drag: [{ id: 'p', move: (p) => ({ v: p[0] }) }],
      hint: '点を指で動かしてみよう。負の数は、絶対値が大きいほど小さい（左にある）',
    },
    warn: '$-5$ と $-3$ では、絶対値は $-5$ のほうが大きいけれど、数としては $-5$ のほうが**小さい**。',
  },
  {
    title: 'たし算（加法）',
    text: '数直線で、正の数をたすときは右へ、負の数をたすときは左へ進む。\n**同じ符号**：共通の符号をつけて、絶対値の**和**。\n**ちがう符号**：絶対値の大きいほうの符号をつけて、絶対値の**差**。',
    lab: {
      params: [
        { id: 'a', name: '1つめ', min: -8, max: 8, step: 1, init: 3, fmt: (v) => (v > 0 ? '+' : '') + v },
        { id: 'b', name: '2つめ', min: -8, max: 8, step: 1, init: -7, fmt: (v) => (v > 0 ? '+' : '') + v },
      ],
      scene: ({ a, b }) =>
        arrowsFig(
          [
            { id: 'a', v: a, t: sMx(a) },
            { id: 'b', v: b, t: sMx(b) },
          ],
          { ...sumRange, rows: 2, total: nMx(a + b) },
        ),
      say: ({ a, b }) => `$(${sMx(a)})+(${sMx(b)})=${nMx(a + b)}$`,
      hint: 'つまみを動かして、矢印の着く所を予想してみよう',
    },
    ex: vals('calc', ['(+3)+(-7)']),
  },
  {
    title: 'ひき算（減法）',
    text: 'ひく数の **符号を変えて、たす**。',
    lines: [calc0('(-7)-(-2)'), calc('(-7)+(#e{+}2)'), calc('-5')],
    warn: '符号を変えるのは、ひく数だけ。前の数はそのまま。',
    ex: vals('calc', ['(-7)-(-2)']),
  },
  {
    title: '項をならべて計算する',
    text: 'たし算だけの式にしたときの、1つ1つの数を **項** という。かっことたし算の ＋ を省くと、**項をならべた式**になる。\n正の項どうし、負の項どうしを先にまとめると、計算がらくになる。',
    lines: [calc0('5-(-3)+(-8)-6'), calc('#a{5+3}#e{-8-6}'), calc('#a{8}#e{-14}'), calc('-6')],
    ex: vals('calc', ['5-(-3)+(-8)-6']),
  },
  {
    title: 'かけ算・わり算の符号',
    text: '**負の数の個数**を数える。**偶数個なら ＋、奇数個なら −**。\nかけて 1 になる数を **逆数** という（$-6$ の逆数は $-[1/6]$）。わり算は、わる数を逆数にして、かけ算になおせる。',
    lines: [calc0('(#e{-2})×(+3)÷(#e{-6})'), calc('(#e{-2})×(+3)×(#e{-[1/6]})'), calc('#a{+}(2×3×[1/6])'), calc('1')],
    ex: vals('calc', ['(-2)×(+3)÷(-6)']),
  },
  {
    title: '累乗と、かっこ',
    text: '同じ数をいくつかかけたものを **累乗** といい、右上の小さい数を **指数** という。\n指数は、**すぐ左にあるものだけ**についている。',
    lines: [calc0('(-3)^2=(-3)×(-3)=9'), calc0('-3^2=-(3×3)=-9')],
    warn: '$3^2$ は $3×3=9$。$3×2=6$ ではないよ。',
    ex: vals('calc', ['-3^2']),
  },
  {
    title: '計算の順番',
    text: '**累乗・かっこの中 → かけ算・わり算 → たし算・ひき算**。\nまず、＋ と − の所で **項に分けて** 見る。',
    lines: [calc0('4-(-2)^2×3'), calc('4-#b{4}×3'), calc('4-#b{12}'), calc('-8')],
    ex: vals('calc', ['4-(-2)^2×3']),
  },
  {
    title: '分配法則で、くふうする',
    text: 'かっこの外の数を、中の**どの数にも**かけてよい。これを **分配法則** という。\n逆に、同じ数がかけてあれば、まとめられる。$17×(-9)+3×(-9)=(17+3)×(-9)$',
    lines: [calc0('(-12)×([1/2]-[2/3])'), calc('(-12)×[1/2]+(-12)×(-[2/3])'), calc('-6+8'), calc('2')],
    warn: 'うしろの数にかけるのを、わすれないように。',
    ex: vals('bun', ['(-12)×([1/2]-[2/3])']),
  },
];

/* ---- 単元 ---- */

const LEVELS = [lv1, lv2, lv3, lv4];

export const theme: Theme<P> = {
  id: 'signed',
  kinds: [
    {
      k: 'calc',
      name: '計算',
      form: '{0}',
      f: [{ name: '式', keys: ['frac', 'paren', 'sq', 'pow'], size: 'full' }],
      ex: [vals('calc', ['(-6)+(+9)']), vals('calc', ['4-(-2)^2×3']), vals('calc', ['5-(-3)+(-8)-6']), vals('calc', ['(-[3/4])÷[5/8]']), vals('calc', ['-2^2+(-3)×([1/2]-[5/6])'])],
      note: '負の数は $(-3)$ のように、かっこに入れる',
    },
    ...KUFU,
  ],
  make: (lv, t) => {
    /* 逆数はわり算の準備なので3に、くふうする計算は4にまぜる */
    if (lv === 3 && t.chance(0.08)) return makeInv(t);
    if (lv === 4 && t.chance(0.25)) return makeBun(t);
    return vals('calc', [LEVELS[lv - 1](t)]);
  },
  read(v: Vals): P {
    const e = rExpr(v.f[0], '式');
    const s = nodesStr(v.f[0]);
    if (v.k === 'inv') return readInv(s, e);
    if (alone(e)) throw new UserError('数が1つだけです。−7＋3 のように、計算する式を入れてください');
    if (mWidth(mx(s)) > 21) throw new UserError('式が長すぎます。2つに分けて入れてください');
    evalQ(e);
    return v.k === 'bun' ? readBun(s, e) : { k: 'calc', s, e };
  },
  text: (p) => (p.k === 'inv' ? `${plain(p.s)} の逆数` : plain(p.s)),
  ask: (p) => (p.k === 'inv' ? { text: `$${p.s}$ の逆数を求めましょう。` } : { ...(p.k === 'bun' ? { text: 'くふうして計算しましょう。' } : {}), lines: [ctr(p.s)] }),
  start: (p) => (p.k === 'inv' ? 'かけて 1 になる数を求める' : p.k === 'bun' ? 'くふうして、らくに計算する' : '計算して、1つの数にする'),
  solve(p) {
    if (p.k === 'bun') return solveBun(p);
    if (p.k === 'inv') return solveInv(p);
    const b = steps();
    const a = new Arith(b, p.e, { fig: true, quiz: true });
    b.start(a.line(), {
      label: '問題の式',
      desc: a.sumOnly
        ? '#a{青}は正の数、#e{赤}は負の数。符号といっしょに見よう'
        : a.prodOnly
          ? '#e{赤}は負の数。かけ算・わり算だけの式は、まず負の数の個数を数える'
          : '累乗・かっこの中 → かけ算・わり算 → たし算・ひき算 の順に計算する',
      goal: '計算して、1つの数にする',
      ...(a.sumOnly || a.prodOnly ? {} : { why: WHY_ORDER }),
      fig: a.fig(1),
    });
    const v = a.run();
    const dec = !!a.last && a.last.f === 'd';
    const s = nMx(v, dec);
    /* かっこの中が 0 になる式などで、問いが1つも作れなかったときは、答えをたずねる */
    if (!b.asked)
      b.ask(
        choose('計算すると、どれ？', `$${s}$`, [
          v.n !== 0 ? [`$${nMx(qneg(v), dec)}$`, '符号を、もう一度たしかめよう'] : ['$1$', '0 に何をかけても、0 になるよ'],
          ['$-1$', 'かっこの中から、順に計算してみよう'],
        ]),
      );
    const sol = b.done({
      answer: `$${s}$`,
      check: checkText(p, v, s, a),
      doneGoal: '1つの数になった！',
    });
    /* (+6)×(+5) のように負の数が無い式や、(−8)¹ では、はじめの行のほかに「なぜ？」が1つもつかない */
    if (!sol.S.some((x, i) => i && x.why)) sol.S[sol.S.length - 1].why = /\^\{?1(?!\d)/.test(p.s) ? WHY_ONE : WHY_PLUS;
    return sol;
  },
  points,
};
/** 計算する所の無い、数が1つだけの式か（−1、(+3) など）。−(−3) は、かっこをはずす計算なので、ふくめない */
function alone(x: E, signed: boolean = false): boolean {
  if (x.k === '(') return alone(x.e, signed);
  if (x.k === '+') return x.a.length === 1 && !signed && alone(x.a[0].e, true);
  return x.k === 'n';
}
const WHY_ONE: Why = why('1乗って、どういう意味？', '右上の小さい数は、**何個かけるか**を表す。1乗は、かける数が1個だけ。だから、もとの数と同じ。', [
  { lines: [ctr('(-8)^1=-8'), ctr('(-8)^2=(-8)×(-8)')], note: '1乗は、ふつうは書かないではぶく' },
]);
const WHY_PLUS: Why = why(
  '答えの符号は、どう決まるの？',
  'かけ算・わり算の答えの符号は、**負の数の個数**で決まる。負の数が1つも無いので、答えは**正の数**。',
  [
    { lines: [ctr('(+2)×(+3)=#a{+6}'), ctr('(-2)×(+3)=#e{-6}'), ctr('(-2)×(-3)=#a{+6}')], note: '負の数を1個かけるたびに、符号が1回ひっくり返る' },
    { text: '正の数の $+$ は、はぶいて書いてよい。$(+6)$ は、$6$ と同じ数だよ。' },
  ],
);

/** たしかめ：逆の計算でもどる・順にたす・計算した順番 */
function checkText(p: CalcP, v: Rat, s: string, a: Arith): string {
  const e = p.e;
  const num = (x: E): Rat | null => {
    try {
      return evalQ(x);
    } catch {
      return null;
    }
  };
  if (a.sumOnly && e.k === '+' && e.a.length === 2) {
    const b = num(e.a[1].e)!;
    const dec = s.includes('.') || richText(`$${p.s}$`).includes('.');
    const back = e.a[1].s < 0 ? '+' : '-';
    return `逆の計算でもどしてみると、$${s}${back}${b.n < 0 ? `(${nMx(b, dec)})` : nMx(b, dec)}=${nMx(num(e.a[0].e)!.n * e.a[0].s === 0 ? Q(0) : Q(num(e.a[0].e)!.n * e.a[0].s, num(e.a[0].e)!.d), dec)}$。もとの数にもどる！`;
  }
  if (a.sumOnly && e.k === '+') {
    let r = Q(0);
    const mid: string[] = [];
    e.a.forEach((t, i) => {
      const x = num(t.e)!;
      r = Q(r.n * x.d + t.s * x.n * r.d, r.d * x.d);
      if (i) mid.push(nMx(r));
    });
    return `左から順に計算しても、$${mid.join('$ → $')}$ となって、同じ答え！`;
  }
  if (a.prodOnly && e.k === '*' && e.a.length === 2) {
    const x = num(e.a[0].e)!,
      y = num(e.a[1].e)!;
    const w = (q: Rat): string => (q.n < 0 ? `(${nMx(q, true)})` : nMx(q, true));
    const nice = [x, y, v].every((q) => q.d === 1);
    if (nice && y.n !== 0) return `逆の計算でもどしてみると、$${w(v)}${e.a[1].o === '/' ? '×' : '÷'}${w(y)}=${nMx(x)}$。もとの数にもどる！`;
  }
  return a.order ? `計算した順番：${a.order}` : '符号と、数の部分を、もう一度見直そう';
}
