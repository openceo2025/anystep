/* 平方根の意味：平方根を求める（sq）・√や2乗の値（sim）・正しい文か（jud）。 */
import { Q, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, say } from '../../kit/line.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { nodesStr, rExpr, rInt, rOpt, vals } from '../../kit/vals.ts';
import type { E } from '../../math/ast.ts';
import { plain, richText } from '../../math/m.ts';
import { toRad } from '../../math/radical.ts';
import { nMx, qnum } from '../../math/num.ts';
import { rootsFig, type Side } from './figs.ts';
import { decS, factorMx, flo, isqrt, numOf, qsq, qsqrt, readN, sqOf, sqPen, type N, type Part } from './part.ts';

/* ---- 小さな道具 ---- */

/** 平方根の大きさ（ちょうどなら 7、ちょうどでなければ √7） */
interface Rt {
  /** ちょうどの値（無ければ null） */
  r: Rat | null;
  /** 正のほうの記法 */
  s: string;
  /** 負のほうの記法 */
  m: string;
  v: number;
}
function rootOf(a: N): Rt {
  const r = qsqrt(a.q);
  const s = r ? nMx(r, a.dec) : `√{${a.s}}`;
  return { r, s, m: `-${s}`, v: Math.sqrt(qnum(a.q)) };
}
/** 負の数を2乗するとき、分数は読みにくいので、かけ算の形は短く */
const mul2 = (s: string): string => (s.startsWith('-') ? `(${s})×(${s})` : `${s}×${s}`);

/* ---- なぜ？（この3つの型で、使いまわす） ---- */

export function whyTwo(a: N, R: Rt): Why {
  const v = R.v;
  return why(
    'なぜ、平方根は2つあるの？',
    '負の数は、2乗すると正の数になる。だから、**正の数の平方根は、正と負の2つ**ある。',
    [
      {
        play: [
          rootsFig({ s: v, nb: !R.r, r: { side: R.s, area: a.s }, alt: `面積 ${plain(a.s)} の正方形` }),
          rootsFig({ s: v, nb: !R.r, r: { side: R.s, area: a.s }, l: { side: R.m, area: a.s, hot: true }, alt: `数直線の右と左に、面積 ${plain(a.s)} の正方形が1つずつ` }),
        ],
        note: `0 から右へ進んでも、左へ進んでも、2乗すると $${a.s}$`,
      },
      { lines: [ctr(`${sqPen(R.s, 'a')}=${a.s}`), ctr(`(#e{${R.m}})^2=${a.s}`)], note: 'マイナス × マイナスは、プラスになる' },
    ],
    `「$${a.s}$ の平方根は $${R.s}$」だけだと、負のほうを忘れているよ。`,
  );
}
export const whyNoNeg = (n: string): Why =>
  why(
    'なぜ、負の数の平方根は無いの？',
    'どんな数も、2乗すると **0 以上** になる。だから、2乗して負になる数は無い。',
    [
      { lines: [ctr('3^2=9'), ctr('0^2=0'), ctr('(-3)^2=9')], note: '正の数でも、0 でも、負の数でも、2乗は負にならない' },
      { fig: rootsFig({ s: 3, r: { side: '3', area: '9' }, l: { side: '-3', area: '9' }, alt: '3 と −3 の上に、どちらも面積 9 の正方形が立っている' }), note: '3 も $-3$ も、2乗すると 9。$-9$ にはならない' },
    ],
    `$${n}$ の前の $-$ だけを外に出して、$-√{…}$ とすることはできないよ。`,
  );
/** √49 は 7 だけ（±7 ではない）わけ */
export function whyPlus(a: N, R: Rt): Why {
  return why(
    `なぜ、$√{${a.s}}$ は ± にならないの？`,
    '√ の記号は、2つある平方根のうち、**正のほうだけ**を表す約束。負のほうは、$-√9$ のように書く。',
    [
      { fig: rootsFig({ s: R.v, r: { side: `√{${a.s}}`, area: a.s, hot: true }, l: { side: `-√{${a.s}}`, area: a.s }, alt: `右が √${plain(a.s)}、左が −√${plain(a.s)}` }), note: `右がわが $√{${a.s}}$、左がわが $-√{${a.s}}$。1つの記号で1つの場所を表す` },
      { text: `もし $√{${a.s}}$ が2つの数を表すと、計算のたびに、どちらの数か分からなくなって困るよ。` },
    ],
    `「$${a.s}$ の平方根」は $±${R.s}$。「$√{${a.s}}$」は $${R.s}$。言葉と記号で、答えがちがうよ。`,
  );
}
const whySame = (s: string): Why =>
  why(
    'なぜ、2乗すると √ が消えるの？',
    '$√a$ は「2乗すると $a$ になる数」のこと。だから、2乗すれば $a$ にもどる。',
    [
      { fig: rootsFig({ s: Math.sqrt(Math.max(0.0001, numFrom(s))), nb: true, r: { side: `√{${s}}`, area: s, cap: `(√{${s}})^2=${s}` }, alt: `1辺が √${plain(s)}、面積が ${plain(s)} の正方形` }), note: `面積 $${s}$ の正方形の1辺が $√{${s}}$。1辺を2乗すると、面積 $${s}$ にもどる` },
      { lines: [ctr('(√4)^2=2^2=4'), ctr('(√9)^2=3^2=9')], note: '√ がはずれる数で、たしかめても同じ' },
    ],
    '2乗を「2倍」とまちがえないように。',
  );
const numFrom = (s: string): number => {
  const m = /^\[(\d+)\/(\d+)\]$/.exec(s);
  return m ? Number(m[1]) / Number(m[2]) : Number(s);
};

/* ---- sq：平方根を求める ---- */

const EASY = [1, 4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144];
const NOSQ = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21, 23, 26, 29, 30];

/** 右と左の正方形 */
function pairFig(a: N, R: Rt, st: 'q' | 'r' | 'both'): ReturnType<typeof rootsFig> {
  const cap = (s: string): string => (mWidthOk(s) ? `${mul2(s)}=${a.s}` : '');
  const r: Side = { side: st === 'q' ? '？' : R.s, area: a.s, ...(st === 'q' ? {} : { cap: cap(R.s) }), hot: st === 'r' };
  const l: Side | null = st === 'both' ? { side: R.m, area: a.s, cap: cap(R.m), hot: true } : null;
  return rootsFig({ s: R.v, nb: st !== 'q' && !R.r, r, l, alt: st === 'both' ? `数直線の上に、1辺 ${plain(R.s)} の正方形が、右と左に1つずつ` : `数直線の上の、面積 ${plain(a.s)} の正方形` });
}
/** 上の式が、正方形の幅に入るか */
const mWidthOk = (s: string): boolean => plain(s).length <= 5 && !s.includes('[');

/** 平方根を求める数。pre は、√16 や (−3)² と打ったときの、もとの形（先に 4 や 9 になおしてから考える） */
interface Sq extends N {
  pre?: string;
}
/** 「√16＝4 だから、」。ふつうの数なら何も書かない */
const first = (a: Sq): string => (a.pre ? `$${a.pre}=${a.s}$ だから、` : '');
/** 数を読む。√16 や (−3)² の平方根は、テストのひっかけでよく出る */
function readSq(v: Parameters<typeof readN>[0]): Sq {
  const s = nodesStr(v);
  if (!/[√^]/.test(s)) return readN(v, '数', { min: -10000, max: 1000000 });
  const r = toRad(rExpr(v, '数', { root: true }));
  if (r.length > 1 || (r.length && r[0].n !== 1)) throw new UserError('√の入った数は、√16 のように、√がはずれるものを入れてください');
  const q = r.length ? r[0].c : Q(0);
  if (Math.abs(q.n) > 1000000 || q.d > 10000) throw new UserError('数が大きすぎます。もう少し小さい数にしてください');
  return { ...numOf(q, s.includes('.')), pre: s };
}

export const sq: Part<Sq> = {
  kind: {
    k: 'sq',
    name: '平方根を求める',
    group: '平方根の意味',
    sub: '49・7・0.09・4/25 など',
    form: '{0} の平方根は？',
    f: [{ name: '数', keys: ['frac', 'root', 'sq', 'paren'], ops: '.-', size: 'm' }],
    ex: [vals('sq', [49]), vals('sq', [7]), vals('sq', ['0.09']), vals('sq', ['[4/25]']), vals('sq', ['√{16}']), vals('sq', ['(-3)^2']), vals('sq', [0]), vals('sq', [-9])],
    note: '整数・小数・分数のほか、√16 や (−3)² も入る。負の数を入れると、どうなるかな',
    preview: (v) => {
      const a = readSq(v.f[0]);
      return a.q.n > 0 ? pairFig(a, rootOf(a), 'q') : null;
    },
  },
  make(t: Tools) {
    const r = t.rng();
    if (r < 0.4) return vals('sq', [t.pick(EASY)]);
    if (r < 0.56) return vals('sq', [t.pick(NOSQ)]);
    if (r < 0.62) return vals('sq', [t.chance(0.5) ? `√{${t.pick([16, 81, 25, 49])}}` : `(-${t.pick([2, 3, 5, 6, 7])})^2`]);
    if (r < 0.78) {
      const k = t.ri(1, 12);
      return vals('sq', [nMx(Q(k * k, 100), true)]);
    }
    if (r < 0.94) {
      const d = t.pick([2, 3, 4, 5, 6, 7, 8, 9, 10]);
      const n = t.pick([1, 2, 3, 4, 5, 7].filter((x) => x < d && gcd1(x, d)));
      return vals('sq', [Q(n * n, d * d)]);
    }
    return vals('sq', [r < 0.96 ? 0 : -t.pick([4, 9, 16, 25])]);
  },
  read: (v) => readSq(v.f[0]),
  text: (a) => `${plain(a.pre ?? a.s)} の平方根`,
  ask: (a) => ({ text: `次の数の平方根を求める。`, lines: [ctr(a.pre ?? a.s)] }),
  start: (a) => (a.pre ? `先に $${a.pre}$ を計算してから、その平方根をさがす` : `2乗すると $${a.s}$ になる数をさがす`),
  solve(a) {
    const b = steps();
    const S = a.s;
    if (a.q.n < 0) return solveNeg(a);
    if (a.q.n === 0) {
      const f0 = rootsFig({ s: 1, r: { side: '1', area: '1', dim: true }, l: { side: '-1', area: '1', dim: true }, alt: '1 と −1 の上に、面積 1 の正方形' });
      const f1 = rootsFig({ s: 0, alt: '数直線の 0 に、点が1つ' });
      b.start(say(`${first(a)}2乗すると $0$ になる数は？`), { label: '問題', desc: '「$0$ の平方根」は、2乗すると $0$ になる数のこと', goal: '2乗すると $0$ になる数をさがす', fig: f0 });
      b.add(ctr('0^2=0'), {
        label: '2乗して0になる数',
        goal: '2乗すると $0$ になる数をさがす',
        desc: '$1$ も $-1$ も、2乗すると $1$。$0$ になるのは、$0$ だけ',
        fig: f1,
        why: why('なぜ、0 の平方根は1つだけなの？', '0 には、正と負の区別が無い。$+0$ も $-0$ も、同じ $0$。', [{ lines: [ctr('0×0=0')], note: '0 でない数は、2乗すると、かならず 0 より大きくなる' }], '0 の平方根が「無い」のではないよ。$0$ という平方根が、1つある。'),
        quiz: choose('0 の平方根は、どれ？', '$0$ の1つだけ', [
          ['平方根は無い', '0 を2乗してみよう。どんな数になるかな'],
          ['$1$ と $-1$', '1 を2乗すると、いくつになるかな'],
        ]),
      });
      return b.done({ answer: '$0$', check: '$0×0=0$ だから、正しい。0 の平方根は、0 の1つだけ。', doneGoal: '0 の平方根は、0 だけ！' });
    }
    const R = rootOf(a);
    b.start(say(`${first(a)}2乗すると $${S}$ になる数は？`), { label: '問題', desc: `${a.pre ? `$${a.pre}$ を先に計算すると $${S}$。` : ''}「$${S}$ の平方根」は、**2乗すると** $${S}$ **になる数**のこと。面積 $${S}$ の正方形の1辺と考える`, goal: `2乗すると $${S}$ になる数をさがす`, fig: pairFig(a, R, 'q') });

    const half = nMx(Q(a.q.n, a.q.d * 2), a.dec);
    if (R.r) {
      const g = { label: '正のほうを見つける', goal: `2乗すると $${S}$ になる、正の数をさがす`, desc: `$${sqOf(R.s)}=${S}$ だから、1辺は $${R.s}$` };
      const qz = choose(`2乗すると $${S}$ になる正の数は？`, `$${R.s}$`, [
        a.pre ? [`$${S}$`, `$${S}$ は、$${a.pre}$ を計算した数。その平方根をさがすよ`] : null,
        a.q.d === 1 && a.q.n > 4 ? [`$${half}$`, `2倍ではなく、2乗だよ。$${half}×${half}$ を計算してみよう`] : null,
        a.dec && a.q.d > 1 ? [`$${nMx(Q(R.r.n, R.r.d * 10), true)}$`, '小数点の場所を見直そう。2乗すると、小数点より下のけたの数は2倍になるよ'] : null,
        a.dec && a.q.d > 1 ? [`$${nMx(Q(R.r.n * 10, R.r.d), true)}$`, `2乗すると、$${S}$ より大きくなるよ`] : null,
        !a.dec && a.q.d > 1 ? [`$[${a.q.n}/${R.r.d}]$`, '分子も、2乗すると何になるかを考えよう'] : null,
        !a.dec && a.q.d > 1 ? [`$[${R.r.n}/${a.q.d}]$`, '分母も、2乗すると何になるかを考えよう'] : null,
        [`$${nMx(Q(R.r.n + 1, R.r.d), a.dec)}$`, 'おしい。2乗して、たしかめてみよう'],
        [`$${nMx(qmul(a.q, a.q), a.dec)}$`, 'これは、もとの数を2乗した数。逆にさがすよ'],
      ]);
      if (a.q.d === 1 && R.r.n > 20) {
        /* 大きい数は、素因数分解して、同じ数の2つ組に分ける */
        b.group({ ...g, desc: `素因数分解すると、同じ数の2つ組に分けられる`, quiz: qz });
        b.step(ctr(`${S}=${factorMx(a.q.n)}`), { label: '素因数分解する', desc: '大きい数は、小さい素数で順にわっていくと、しくみが見える' });
        b.step(ctr(`${S}=${R.r.n}^2`), {
          label: '2つの同じ数に分ける',
          desc: `同じ素数を半分ずつに分けると、$${R.r.n}×${R.r.n}$ になる`,
          fig: pairFig(a, R, 'r'),
          why: why('なぜ、素因数分解で分かるの？', '2乗の数は、**同じ数を2つかけた数**。だから、どの素数も2つ組になっている。', [{ lines: [calc0(`${factorMx(a.q.n)}`), calc(`(${factorMx(R.r.n)})×(${factorMx(R.r.n)})`), calc(`${R.r.n}×${R.r.n}`)], note: '2つ組の片方ずつを集めると、1辺になる' }]),
        });
      } else
        b.add(ctr(`${sqPen(R.s, 'a')}=${S}`), {
          ...g,
          quiz: qz,
          fig: pairFig(a, R, 'r'),
          why:
            a.dec && a.q.d > 1
              ? why('小数の平方根は、どうさがすの？', '分数になおすと、分母と分子を別べつに考えられる。', [{ lines: [calc0(S), calc(`[${a.q.d % 100 === 0 || 100 % a.q.d ? a.q.n : (a.q.n * 100) / a.q.d}/${100 % a.q.d ? a.q.d : 100}]`), calc(`([${nMx(Q((R.r.n * (100 % a.q.d ? R.r.d : 10)) / R.r.d))}/${100 % a.q.d ? R.r.d : 10}])^2`), calc(sqOf(R.s))], note: '10 × 10 = 100 だから、小数第2位までの数の1辺は、小数第1位まで' }], '$0.3^2=0.9$ ではないよ。$0.3×0.3=0.09$。')
              : a.q.d > 1
                ? why('分数の平方根は、どうさがすの？', '分数の2乗は、**分母も分子も2乗**する。だから、分母と分子を別べつに考える。', [{ lines: [calc0(`[${R.r.n}/${R.r.d}]×[${R.r.n}/${R.r.d}]`), calc(`[${R.r.n}×${R.r.n}/${R.r.d}×${R.r.d}]`), calc(`[${a.q.n}/${a.q.d}]`)] }], '分母か分子の、片方だけにしないように。')
                : why('「2乗すると」と「2倍すると」は、どうちがうの？', '2乗は、**同じ数を2つかける**こと。2倍は、2をかけること。', [{ lines: [ctr(`${R.s}^2=${R.s}×${R.s}=${S}`), ctr(`${R.s}×2=${nMx(Q(R.r.n * 2, R.r.d))}`)] }, { fig: pairFig(a, R, 'r'), note: '正方形の面積は、1辺 × 1辺。だから、2乗と同じ' }], `$${S}$ を2でわるのではないよ。`),
        });
    } else {
      const lo = Math.floor(R.v),
        whole = a.q.d === 1;
      const f1 = rootsFig({ s: R.v, nb: true, r: { side: '？', area: S, hot: true }, alt: `面積 ${plain(S)} の正方形。1辺は、整数にならない` });
      b.group({ label: 'ちょうどの数をさがす', goal: `2乗すると $${S}$ になる、正の数をさがす`, desc: whole ? `$${lo}^2=${lo * lo}$、$${lo + 1}^2=${(lo + 1) ** 2}$。間にあって、整数では表せない` : `2乗してちょうど $${S}$ になる数は、整数や分数では表せない` });
      b.step(whole ? [ctr(`${lo}^2=${lo * lo}`), ctr(`${lo + 1}^2=${(lo + 1) ** 2}`)] : ctr(`x^2=${S}`), {
        label: 'ちょうどの数をさがす',
        desc: whole ? `$${S}$ は $${lo * lo}$ と $${(lo + 1) ** 2}$ の間。2乗して $${S}$ になる整数は無い` : `$${S}$ は、同じ数を2つかけた形（2乗の数）になっていない`,
        fig: f1,
        why: why(
          'ぴったりの数は、ほんとうに無いの？',
          `小数で近づけることはできる。でも、どこまで続けても、**ちょうど** $${S}$ **にはならない**。`,
          [
            { lines: [1, 2, 3].map((k) => { const w = Math.floor(R.v * 10 ** k) / 10 ** k; return ctr(`${flo(w)}^2=${flo(w * w)}`); }), note: `近づいていくけれど、$${S}$ ちょうどにはならない` },
            { text: '数が無いのではなく、いままでの書き方では書けないだけ。正方形の1辺として、長さはちゃんとあるよ。' },
          ],
        ),
      });
      b.add(ctr(`(#a{√{${S}}})^2=${S}`), {
        label: '√の記号で表す',
        goal: `1辺の長さを、記号で表す`,
        desc: `2乗すると $${S}$ になる正の数を、$√{${S}}$（ルート $${S}$）と書く`,
        fig: pairFig(a, R, 'r'),
        quiz: choose(`面積 $${S}$ の正方形の1辺は、どう書く？`, `$√{${S}}$`, [
          [`$${half}$`, `$${half}×${half}$ は、$${S}$ になるかな。2乗は、2倍とはちがうよ`],
          whole ? [`$${lo + 1}$`, `$${lo + 1}^2=${(lo + 1) ** 2}$。$${S}$ より大きくなるよ`] : null,
          [`$${S.includes('[') ? `(${S})^2` : `${S}^2`}$`, 'これは、もとの数を2乗した数。1辺は、2乗する前の数だよ'],
        ]),
        why: why('√ は、どんな記号？', `$√{${S}}$ は「**2乗すると** $${S}$ **になる正の数**」を表す記号。根号（こんごう）という。`, [{ fig: pairFig(a, R, 'r'), note: `面積が $${S}$ の正方形の、1辺の長さが $√{${S}}$` }, { text: `$√{${S}}$ の大きさは、約 $${flo(Math.floor(R.v * 1000) / 1000)}$。ちゃんと数直線の上にある、1つの数だよ。` }]),
      });
    }
    b.add(ctr(`(#e{${R.m}})^2=${S}`), {
      label: '負のほうも見つける',
      goal: `もう1つの平方根をさがす`,
      desc: `負の数は、2乗すると正になる。だから、$${R.m}$ も平方根`,
      fig: pairFig(a, R, 'both'),
      why: whyTwo(a, R),
      quiz: choose(`2乗すると $${S}$ になる数は、ほかにもある？`, `$${R.m}$`, [
        ['もう無い', `負の数も、2乗してみよう。$${R.m}$ を2乗すると？`],
        [`$-${S.includes('[') ? S : S}$`, `2乗してみよう。$${S}$ になるかな`],
      ]),
    });
    b.add(ctr(`±${R.s}`), {
      label: '2つをまとめて書く',
      goal: '2つの平方根を、1つの書き方にまとめる',
      desc: `$${R.s}$ と $${R.m}$ を、まとめて $±${R.s}$ と書く`,
      fresh: false,
      quiz: choose(`$${S}$ の平方根は、どれ？`, `$±${R.s}$`, [
        [`$${R.s}$`, `これは正のほうだけ。2乗すると $${S}$ になる負の数もあるよ`],
        [`$${R.m}$`, '正のほうも、わすれないように'],
        R.r ? (qnum(R.r) === 1 ? null : [`$±√{${R.s}}$`, `√ は、もうはずしたよ。$${R.s}$ を2乗すると、いくつになるかな`]) : [`$√{${S}}$`, '√ の記号は、正のほうだけを表すよ'],
      ]),
    });
    return b.done({ answer: `$±${R.s}$`, check: `$${sqOf(R.s)}=${S}$、$(${R.m})^2=${S}$。どちらも、2乗すると $${S}$ にもどる！`, doneGoal: '平方根が、2つ見つかった！' });
  },
};
const gcd1 = (a: number, b: number): boolean => {
  while (b) [a, b] = [b, a % b];
  return a === 1;
};
function solveNeg(a: Sq): ReturnType<Part<N>['solve']> {
  const b = steps();
  const S = a.s,
    P = numOf(qneg(a.q), a.dec),
    R = rootOf(P);
  const r: Side = { side: R.s, area: P.s, cap: mWidthOk(R.s) ? `${mul2(R.s)}=${P.s}` : '' },
    l: Side = { side: R.m, area: P.s, cap: mWidthOk(R.m) ? `${mul2(R.m)}=${P.s}` : '', hot: true };
  b.start(say(`${first(a)}2乗すると $${S}$ になる数は？`), { label: '問題', desc: `「$${S}$ の平方根」は、2乗すると $${S}$ になる数のこと。正の数、0、負の数の順に、ためしてみよう`, goal: `2乗すると $${S}$ になる数をさがす`, fig: rootsFig({ s: R.v, nb: !R.r, r: { ...r, cap: '', dim: true }, l: null, alt: '数直線の上の正方形' }) });
  b.add(ctr(`${sqOf(R.s)}=${P.s}`), { label: '正の数を2乗する', goal: '正の数で、2乗して負になるものがあるか調べる', desc: '正 × 正 = 正。正の数を2乗すると、正の数になる', fig: rootsFig({ s: R.v, nb: !R.r, r: { ...r, hot: true }, alt: `右の正方形の面積は ${plain(P.s)}` }) });
  b.add(ctr(`(${R.m})^2=${P.s}`), {
    label: '負の数を2乗する',
    goal: '負の数で、2乗して負になるものがあるか調べる',
    desc: '負 × 負 = 正。負の数を2乗しても、正の数になる',
    fig: rootsFig({ s: R.v, nb: !R.r, r, l, alt: `右も左も、面積は ${plain(P.s)}` }),
    quiz: choose(`$(${R.m})^2$ は、いくつ？`, `$${P.s}$`, [
      [`$${S}$`, 'マイナス × マイナスの符号を、思い出そう'],
      [`$${nMx(qneg(qmul(Q(2), R.r ?? P.q)), a.dec)}$`, '2乗は、同じ数を2つかけることだよ'],
    ]),
    why: whyNoNeg(S),
  });
  b.add(say(`2乗して負の数になる数は、**無い**。`), {
    label: '平方根は無い',
    goal: '調べたことから、結論を出す',
    desc: `$0$ を2乗しても $0$。どんな数を2乗しても、$${S}$ にはならない`,
    why: whyNoNeg(S),
    quiz: choose(`$${S}$ の平方根は、どうなる？`, '平方根は無い', [
      [`$${R.m}$`, `$${R.m}$ を2乗すると、正の数になるよ`],
      [`$±${R.s}$`, `これは $${P.s}$ の平方根だよ。2乗してたしかめよう`],
    ]),
  });
  return b.done({ answer: '平方根は無い', check: `どんな数も、2乗すると 0 以上になる。だから、負の数 $${S}$ の平方根は無い。`, doneGoal: '負の数の平方根は、無い！' });
}

/* ---- sim：√や2乗の値 ---- */

export interface SimP {
  s: string;
  /** 外の符号 */
  out: 1 | -1;
  /** r：√q、rs：√((±q)²)、s：(±√q)² */
  form: 'r' | 'rs' | 's';
  /** 中の符号（rs・s のとき） */
  sg: 1 | -1;
  /** q。rs では「2乗する前の数」（正の大きさ） */
  a: N;
}
/** √49・−√81・√((−3)²)・(−√7)² の形を読む */
export function readSim(e: E, s: string): SimP {
  const bad = (): never => {
    throw new UserError('√49、−√81、√((−3)²)、(−√7)² のような形で入れてください（√の計算は「√の計算STEP」で解けます）');
  };
  let out: 1 | -1 = 1;
  const strip = (x: E): E => {
    while (x.k === '(') x = x.e;
    return x;
  };
  const signed = (x: E): [1 | -1, E] => {
    x = strip(x);
    if (x.k === '+' && x.a.length === 1) {
      const [g, y] = signed(x.a[0].e);
      return [(x.a[0].s * g) as 1 | -1, y];
    }
    return [1, x];
  };
  const num = (x: E): N => {
    if (x.k !== 'n') return bad();
    return numOf(x.v, x.f === 'd');
  };
  /* 外の符号。(−√7)² のかっこの中の符号とはちがう */
  let x = strip(e);
  if (x.k === '+') {
    if (x.a.length !== 1) return bad();
    out = x.a[0].s;
    x = strip(x.a[0].e);
  }
  const two = (n: E): boolean => {
    const m = strip(n);
    return m.k === 'n' && m.v.n === 2 && m.v.d === 1;
  };
  if (x.k === '^') {
    if (!two(x.n)) return bad();
    const [g, y] = signed(x.b);
    if (y.k !== 'q') return bad();
    const [h, z] = signed(y.e);
    if (h < 0) throw new UserError('√の中が、負の数になっています。負の数の平方根は無いので、0 以上の数にしてください');
    return { s, out, form: 's', sg: g, a: num(z) };
  }
  if (x.k !== 'q') return bad();
  const inn = strip(x.e);
  if (inn.k === '^') {
    if (!two(inn.n)) return bad();
    const [g, y] = signed(inn.b);
    return { s, out, form: 'rs', sg: g, a: num(y) };
  }
  const [h, z] = signed(inn);
  if (h < 0) throw new UserError('√の中が、負の数になっています。2乗して負になる数は無いので、0 以上の数にしてください（√((−3)²) のときは、かっこを使います）');
  return { s, out, form: 'r', sg: 1, a: num(z) };
}
export const sim: Part<SimP> = {
  kind: {
    k: 'sim',
    name: '√や2乗の値',
    group: '平方根の意味',
    sub: '√49・√((−3)²)・(−√7)²',
    form: '{0}',
    f: [{ name: '式', keys: ['root', 'sq', 'paren', 'frac'], ops: '-.', size: 'full' }],
    ex: [vals('sim', ['√{49}']), vals('sim', ['-√{81}']), vals('sim', ['√{(-3)^2}']), vals('sim', ['(-√7)^2']), vals('sim', ['√{0.09}']), vals('sim', ['√{[9/16]}'])],
    note: '$√{49}$、$√{(-3)^2}$、$(-√7)^2$ のような形が入る',
  },
  make(t) {
    const r = t.rng();
    const o = t.chance(0.3) ? '-' : '';
    if (r < 0.36) {
      const k = t.ri(2, 13);
      return vals('sim', [`${o}√{${k * k}}`]);
    }
    if (r < 0.46) return vals('sim', [`${o}√{${nMx(Q(t.ri(1, 12) ** 2, 100), true)}}`]);
    if (r < 0.56) {
      const d = t.pick([3, 4, 5, 6, 7, 8, 9]),
        n = t.pick([1, 2, 3, 4, 5, 7].filter((x) => x < d && gcd1(x, d)));
      return vals('sim', [`${o}√{[${n * n}/${d * d}]}`]);
    }
    if (r < 0.78) {
      const k = t.ri(2, 15);
      return vals('sim', [t.chance(0.72) ? `${o}√{(-${k})^2}` : `${o}√{${k}^2}`]);
    }
    return vals('sim', [t.chance(0.65) ? `${o}(-√{${t.pick(NOSQ)}})^2` : `${o}(√{${t.pick(NOSQ)}})^2`]);
  },
  read(v) {
    const p = readSim(rExpr(v.f[0], '式', { root: true }), nodesStr(v.f[0]));
    if (qnum(p.a.q) > 100000 || p.a.q.d > 10000) throw new UserError('数が大きすぎます。もう少し小さい数にしてください');
    return p;
  },
  text: (p) => plain(p.s),
  ask: (p) => ({ text: p.form === 's' ? '次の値を求める。' : '√を使わずに表す。', lines: [ctr(p.s)] }),
  start: (p) => (p.form === 's' ? '2乗を計算して、1つの数にする' : '√を使わない数にする'),
  solve: solveSim,
};
function solveSim(p: SimP): ReturnType<Part<SimP>['solve']> {
  const b = steps();
  const { out, a } = p;
  const m = out < 0 ? '-' : '';
  if (a.q.n === 0) {
    const f = rootsFig({ s: 0, alt: '数直線の 0 に、点が1つ' });
    b.start(calc0(p.s), { label: '問題の式', desc: '√ の中が $0$ のときを考える', goal: '1つの数にする', fig: rootsFig({ s: 1, r: { side: '1', area: '1', dim: true }, alt: '面積 1 の正方形' }) });
    b.add(calc('0'), { label: '0 になる', goal: '2乗すると 0 になる数を考える', desc: '2乗して $0$ になる数は $0$ だけ。だから $√0=0$', fig: f, why: why('なぜ、√0 は 0 なの？', '面積が 0 の正方形は、1辺も 0。', [{ lines: ctr('0×0=0') }]), quiz: choose('値は、どれ？', '$0$', [['$1$', '1 を2乗すると、いくつかな'], ['値は無い', '0 は、2乗すると 0 になるよ']]) });
    return b.done({ answer: '$0$', check: '$0×0=0$ だから、$√0=0$。', doneGoal: '0 になった！' });
  }
  if (p.form === 'r') {
    const R = rootOf(a);
    const f = (st: 0 | 1 | 2): ReturnType<typeof rootsFig> => {
      const rt = st === 2 && R.r ? R.s : `√{${a.s}}`;
      return rootsFig({
        s: R.v,
        nb: st > 0 && !R.r,
        /* √(5/4) は、たてに長い。目もりの数字の下に書くので、図をはじめから少し高くしておく */
        tall: !R.r && a.s.includes('['),
        r: { side: rt, area: a.s, hot: out > 0 && st === 2, dim: out < 0 && st > 0, ...(st > 0 && R.r && mWidthOk(R.s) ? { cap: `${mul2(R.s)}=${a.s}` } : {}) },
        l: out < 0 && st > 0 ? { side: `-${rt}`, area: a.s, hot: st === 2 } : null,
        alt: `面積 ${plain(a.s)} の正方形。1辺が √${plain(a.s)}`,
      });
    };
    b.start(calc0(p.s), { label: '問題の式', desc: `$√{${a.s}}$ は、面積 $${a.s}$ の正方形の1辺。**2乗すると** $${a.s}$ **になる正の数**`, goal: '√を使わない数にする', fig: f(0) });
    if (!R.r) {
      const lo = Math.floor(R.v);
      b.add(calc(p.s), {
        label: '2乗の数か調べる',
        goal: `$${a.s}$ が、何かの2乗になっているか調べる`,
        desc: a.q.d === 1 ? `$${lo}^2=${lo * lo}$、$${lo + 1}^2=${(lo + 1) ** 2}$。$${a.s}$ は、整数の2乗ではない` : `$${a.s}$ は、整数や分数の2乗になっていない`,
        fig: f(1),
        why: why('√がはずせないときは、どうするの？', '√の中が **2乗の数** でないときは、√をつけたままで1つの数。それが答え。', [{ text: `$${p.s}$ の大きさは、約 $${flo(out * R.v, 3)}$。ちょうどの値を書くには、√が必要だよ。` }, { fig: rootsFig({ s: R.v, nb: true, r: { side: `√{${a.s}}`, area: a.s }, alt: `面積 ${plain(a.s)} の正方形` }) }]),
        quiz: choose(`$√{${a.s}}$ の √ は、はずせる？`, 'はずせない。√のまま', [
          [`$${nMx(Q(a.q.n, a.q.d * 2), a.dec)}$ になる`, '半分ではないよ。2乗してたしかめよう'],
          [a.q.d === 1 ? `$${lo}$ になる` : '$1$ になる', '2乗して、もとの数になるか、たしかめよう'],
        ]),
      });
      return b.done({ answer: `$${p.s}$（√は、はずせない）`, check: `2乗して $${a.s}$ になる整数や分数は無い。大きさは、約 $${flo(out * R.v, 3)}$。`, doneGoal: 'この形のままが、答え！' });
    }
    const big = a.q.d === 1 && R.r.n > 20;
    b.add(calc(`${m}√{${sqOf(R.s)}}`), {
      label: '2乗の形にする',
      goal: '√の中を、何かの2乗の形にする',
      desc: `${big ? `素因数分解すると $${a.s}=${factorMx(a.q.n)}$。` : ''}$${a.s}=${sqOf(R.s)}$ と書ける`,
      fig: f(1),
      why: why('なぜ、2乗の形をさがすの？', '√ は「2乗する前の数にもどす」記号。2乗の形が見えれば、もとの数が分かる。', [{ lines: [ctr(`${R.s}→${sqOf(R.s)}=${a.s}`), ctr(`${a.s}→√{${a.s}}=${R.s}`)], note: '2乗と √ は、行きと帰りの関係' }]),
      quiz: choose(`$${a.s}$ は、何の2乗？`, `$${R.s}$`, [
        a.q.d === 1 && a.q.n > 4 ? [`$${nMx(Q(a.q.n, 2), true)}$`, '半分ではないよ。同じ数を2つかけると？'] : null,
        a.dec && a.q.d > 1 ? [`$${nMx(Q(R.r.n, R.r.d * 10), true)}$`, '小数点の場所を、かけ算をしてたしかめよう'] : null,
        a.q.d > 1 && !a.dec ? [`$[${R.r.n}/${a.q.d}]$`, '分母も、何の2乗かを考えよう'] : null,
        [`$${nMx(Q(R.r.n + 1, R.r.d), a.dec)}$`, 'おしい。2乗して、たしかめよう'],
      ]),
    });
    b.add(calc(`${m}${R.s}`), {
      label: '√をはずす',
      goal: '2乗する前の数を答える',
      desc: `$√{${a.s}}$ は、正のほうの $${R.s}$${out < 0 ? `。前の $-$ は、そのままつける` : ''}`,
      fig: f(2),
      why: whyPlus(a, R),
      quiz: choose(`$${p.s}$ の値は？`, `$${m}${R.s}$`, [
        [`$±${R.s}$`, '√ の記号は、平方根のうち、1つだけを表すよ'],
        [`$${out < 0 ? '' : '-'}${R.s}$`, out < 0 ? '√ の前の − を、わすれていないかな' : '√ が表すのは、正のほう？ 負のほう？'],
        /* 1 と 0 は、√ をもう1回とっても同じ値なので出さない */
        !qeq(qsq(R.r), R.r) && [`$${m}√{${R.s}}$`, `√ を2回とることになるよ。$${R.s}$ を2乗すると？`],
      ]),
    });
    return b.done({ answer: `$${m}${R.s}$`, check: `$${R.s}$ を2乗すると $${sqOf(R.s)}=${a.s}$。${out < 0 ? '前に $-$ がついているから、負のほうの平方根。' : '√ は正のほうだから、答えは1つ。'}`, doneGoal: '√が、はずれた！' });
  }
  if (p.form === 'rs') {
    const A = numOf(qsq(a.q), a.dec),
      R: Rt = { r: a.q, s: a.s, m: `-${a.s}`, v: qnum(a.q) };
    const neg = p.sg < 0,
      inn = neg ? `(-${a.s})^2` : sqOf(a.s);
    const one = (side: string, hot: boolean, dim = false, cap = ''): Side => ({ side, area: A.s, hot, dim, ...(cap ? { cap } : {}) });
    const f = [
      rootsFig({ s: R.v, r: neg ? null : one(a.s, false), l: neg ? one(R.m, false) : null, alt: `数直線の ${neg ? '左' : '右'}がわの正方形` }),
      rootsFig({ s: R.v, r: neg ? null : one(a.s, true), l: neg ? one(R.m, true, false, mWidthOk(R.m) ? `${mul2(R.m)}=${A.s}` : '') : null, alt: `面積は ${plain(A.s)}` }),
      rootsFig({ s: R.v, r: one(a.s, true), l: neg ? one(R.m, false, true) : out < 0 ? one(R.m, true) : null, alt: `面積 ${plain(A.s)} の正方形の1辺は、正の数 ${plain(a.s)}` }),
    ];
    if (out < 0) f[2] = rootsFig({ s: R.v, r: one(a.s, false, true), l: one(R.m, true), alt: `負のほうの ${plain(R.m)}` });
    b.start(calc0(p.s), { label: '問題の式', desc: '√の中の2乗を、先に計算する。中から順に見ていこう', goal: '√を使わない数にする', fig: f[0] });
    b.add(calc(`${m}√{${A.s}}`), {
      label: '√の中を計算する',
      goal: '√の中の2乗を、1つの数にする',
      desc: neg ? `$(-${a.s})^2=${A.s}$。負の数の2乗は、正の数になる` : `$${sqOf(a.s)}=${A.s}$`,
      fig: f[1],
      why: neg
        ? why('なぜ、√の中が負の数なのに計算できるの？', '√の中は、$-$ のついた数ではなく、**それを2乗した数**。2乗すると正の数になる。', [{ lines: [calc0(`(-${a.s})^2`), calc(`(-${a.s})×(-${a.s})`), calc(A.s)] }], `$√{-${A.s}}$ のように、2乗したあとが負になるときは、値が無いよ。`)
        : why('なぜ、中を先に計算するの？', '√ は、かっこと同じはたらきもする。中を1つの数にしてから、√ を考える。', [{ lines: ctr(`√{${inn}}=√{${a.s}×${a.s}}=√{${A.s}}`) }]),
      quiz: choose('√の中を計算すると、どれ？', `$${m}√{${A.s}}$`, [
        neg ? [`$${m}√{-${A.s}}$`, `かっこの中ごと2乗するよ。$(-${a.s})×(-${a.s})$ の符号は？`] : null,
        [`$${m}√{${nMx(qmul(Q(2), a.q), a.dec)}}$`, '2乗は、2倍ではないよ'],
        [`$${m}${A.s}$`, '√ が、まだ残っているよ'],
      ], undefined, (x, y) => plain(x.replace(/\$/g, '')) === plain(y.replace(/\$/g, ''))),
    });
    b.add(calc(`${m}${a.s}`), {
      label: '√をはずす',
      goal: `面積 $${A.s}$ の正方形の、1辺を答える`,
      desc: `$√{${A.s}}$ は、2乗すると $${A.s}$ になる**正の数**だから $${a.s}$${out < 0 ? '。前の $-$ は、そのままつける' : ''}`,
      fig: f[2],
      why: neg
        ? why(`なぜ、$-${a.s}$ にもどらないの？`, '√ は、**正のほう**だけを表す約束。負の数を2乗してから √ をとると、正の数になる。', [{ play: [f[0], f[1], rootsFig({ s: R.v, r: one(a.s, true), l: one(R.m, false, true), alt: `右がわの ${plain(a.s)}` })], note: `左の $-${a.s}$ から出発しても、面積は $${A.s}$。√ が答えるのは、右の $${a.s}$` }], `$√{(-${a.s})^2}=-${a.s}$ とするまちがいが、とても多いよ。`)
        : whyPlus(A, R),
      quiz: choose(`$${m}√{${A.s}}$ の値は？`, `$${m}${a.s}$`, [
        [`$${out < 0 ? '' : '-'}${a.s}$`, out < 0 ? '√ の前の − を、わすれていないかな' : '√ が表すのは、正のほうの平方根だよ'],
        [`$±${a.s}$`, '√ の記号が表すのは、1つの数だけだよ'],
        [`$${m}${A.s}$`, `$${A.s}$ は面積。1辺は、いくつかな`],
      ]),
    });
    return b.done({ answer: `$${m}${a.s}$`, check: `√のついた数は、0 以上の数。${neg ? `だから、中が $(-${a.s})^2$ でも、$-${a.s}$ ではなく $${a.s}$ になる。` : `$${sqOf(a.s)}=${A.s}$ だから、$√{${A.s}}=${a.s}$。`}${out < 0 ? '前の $-$ をつけて、完成。' : ''}`, doneGoal: '√が、はずれた！' });
  }
  /* (±√q)² */
  const R = rootOf(a),
    neg = p.sg < 0,
    rt = `√{${a.s}}`,
    inn = neg ? `(-${rt})` : rt;
  const side = (hot: boolean, area: string): Side => ({ side: neg ? `-${rt}` : rt, area, hot });
  const fg = (hot: boolean, area: string): ReturnType<typeof rootsFig> => rootsFig({ s: R.v, nb: !R.r, r: neg ? null : side(hot, area), l: neg ? side(hot, area) : null, alt: `1辺が √${plain(a.s)} の正方形` });
  b.start(calc0(p.s), { label: '問題の式', desc: `$${neg ? `-${rt}` : rt}$ を、2回かけるという意味。1辺が $${rt}$ の正方形の面積を思いうかべよう`, goal: '2乗を計算して、1つの数にする', fig: fg(false, '？') });
  b.add(calc(out < 0 ? `-\\{${inn}×${inn}\\}` : `${inn}×${inn}`), {
    label: 'かけ算の形にする',
    goal: '2乗を、かけ算になおす',
    desc: `2乗は、同じ数を2つかけること${out < 0 ? '。前の $-$ は、2乗にふくまれない' : ''}`,
    fig: fg(true, '？'),
    ...(out < 0 ? { why: why('前の − は、どこまでかかるの？', '指数の 2 がついているのは、かっこの中だけ。外の $-$ は、最後につける。', [{ lines: [calc0('-(√4)^2'), calc('-(√4×√4)'), calc('-4')] }]) } : { why: why('2乗って、なに？', '同じ数を**2つかける**ことを、2乗という。', [{ lines: [ctr('5^2=5×5=25'), ctr('(-5)^2=(-5)×(-5)=25')] }]) }),
    quiz: choose('2乗を、かけ算で書くと？', `$${out < 0 ? `-\\{${inn}×${inn}\\}` : `${inn}×${inn}`}$`, [
      [`$${m}${inn}×2$`, '2乗は、2倍ではないよ'],
      [`$${m}${neg ? `(${inn}+${inn})` : `(${rt}+${rt})`}$`, '2乗は、たし算ではなく、かけ算だよ'],
    ]),
  });
  if (neg)
    b.add(calc(`${m}(${rt}×${rt})`), { label: '符号を決める', goal: '答えの符号を、先に決める', desc: '$-$ が2つだから、かけると $+$ になる', fig: fg(true, '？'), why: why('なぜ、プラスになるの？', '負の数を**偶数個**かけると、答えは正の数。', [{ lines: [ctr('(-2)×(-2)=+4'), ctr(`(-${rt})×(-${rt})=+(${rt}×${rt})`)] }], `$(-${rt})^2$ と $-(${rt})^2$ はちがう。かっこの中に $-$ があるかを見よう。`) });
  b.add(calc(`${m}${a.s}`), {
    label: '√を消す',
    goal: `$${rt}×${rt}$ を、1つの数にする`,
    desc: `$${rt}$ は「2乗すると $${a.s}$ になる数」だから、$${rt}×${rt}=${a.s}$`,
    fig: fg(true, a.s),
    why: whySame(a.s),
    quiz: choose('計算すると、どれ？', `$${m}${a.s}$`, [
      [`$${out < 0 ? '' : '-'}${a.s}$`, neg && out > 0 ? 'マイナス × マイナスの符号は？' : '外の − が、2乗にふくまれるかを見よう'],
      [`$${m}${nMx(qmul(a.q, a.q), a.dec)}$`, `$${rt}$ と $${a.s}$ を、取りちがえていないかな`],
      [`$${m}${nMx(qmul(Q(2), a.q), a.dec)}$`, '2乗は、2倍ではないよ'],
      [`$${m}√{${a.s}}$`, '2乗すると、√ は消えるよ'],
    ]),
  });
  const av = Math.round(R.v * 1000) / 1000;
  return b.done({ answer: `$${m}${a.s}$`, check: R.r ? `$${rt}=${R.s}$ だから、$${sqOf(R.s)}=${a.s}$。${out < 0 ? '前に $-$ をつけて、' : ''}合っている！` : `電卓で見ると、$${rt}≒${flo(av)}$。$${flo(av)}^2≒${flo(av * av, 4)}$ で、ほぼ $${a.s}$ になる。`, doneGoal: '√が消えて、もとの数にもどった！' });
}

/* ---- jud：正しい文か ---- */

const JUD = ['only', 'pm', 'neg', 'sq', 'nega', 'abs', 'two', 'half'] as const;
type Jud = (typeof JUD)[number];
interface JudP {
  n: number;
  w: Jud;
}
/** 数を入れた文（rich） */
function claim({ n, w }: JudP): string {
  const r = isqrt(n);
  switch (w) {
    case 'only':
      return `$${n}$ の平方根は、$${r ?? `√{${n}}`}$ だけである`;
    case 'two':
      return `$${n}$ の平方根は、2つある`;
    case 'pm':
      return `$√{${n * n}}$ は、$±${n}$ である`;
    case 'neg':
      return `$√{(-${n})^2}$ は、$-${n}$ である`;
    case 'abs':
      return `$√{(-${n})^2}$ は、$${n}$ である`;
    case 'sq':
      return `$(-√{${n}})^2$ は、$-${n}$ である`;
    case 'nega':
      return `$-${n}$ の平方根は、$-${r ?? `√{${n}}`}$ である`;
    case 'half':
      return `$√{${n}}$ は、$${n}$ の半分の数である`;
  }
}
export const jud: Part<JudP> = {
  kind: {
    k: 'jud',
    name: '正しい文か',
    group: '平方根の意味',
    sub: 'まちがえやすい文を見ぬく',
    form: '正の整数 a = {0} のとき、\n「{a}」\nは正しい？',
    f: [{ name: '数 a', ops: '', size: 's' }],
    o: [
      {
        name: '文',
        items: [
          { v: 'only', t: 'a の平方根は、正の数1つだけ' },
          { v: 'two', t: 'a の平方根は、2つある' },
          { v: 'pm', t: '√(aの2乗) は、±a である' },
          { v: 'neg', t: '√((−a)の2乗) は、−a である' },
          { v: 'abs', t: '√((−a)の2乗) は、a である' },
          { v: 'sq', t: '(−√a) の2乗は、−a である' },
          { v: 'nega', t: '−a の平方根は、負の数である' },
          { v: 'half', t: '√a は、a の半分の数である' },
        ],
      },
    ],
    ex: [vals('jud', [9], ['only']), vals('jud', [5], ['pm']), vals('jud', [3], ['neg']), vals('jud', [7], ['sq']), vals('jud', [16], ['nega']), vals('jud', [36], ['half']), vals('jud', [5], ['two']), vals('jud', [6], ['abs'])],
  },
  make: (t) => {
    const w = t.pick(JUD);
    const sqn = t.pick([4, 9, 16, 25, 36, 49, 64, 81]);
    return vals('jud', [w === 'half' ? t.pick([16, 36, 64, 100, 10, 6, 12]) : ['only', 'two', 'nega'].includes(w) ? (t.chance(0.6) ? sqn : t.pick(NOSQ)) : w === 'sq' ? t.pick(NOSQ) : t.ri(2, 15)], [w]);
  },
  read: (v) => ({ n: rInt(v.f[0], '数 a', { min: 1, max: 100 }), w: rOpt(v, 0, JUD) }),
  text: (p) => `「${richText(claim(p))}」は正しい？`,
  ask: (p) => ({ text: `次の文は、正しい？\n「${claim(p)}」` }),
  start: () => '文が正しいかどうかを、たしかめる',
  solve(p) {
    const { n, w } = p;
    const b = steps();
    const a = numOf(Q(n)),
      R = rootOf(a),
      A = numOf(Q(n * n));
    const c = claim(p);
    /* どちらの平方根の話か：√n の大きさを見る文と、n の2乗を見る文 */
    const onN = ['only', 'two', 'sq', 'nega', 'half'].includes(w);
    const s = onN ? R.v : n,
      nb = onN && !R.r,
      ar = onN ? a.s : A.s,
      rs = onN ? R.s : String(n);
    const F = (o: { r?: 0 | 1 | 2; l?: 0 | 1 | 2; capR?: string; capL?: string }): ReturnType<typeof rootsFig> =>
      rootsFig({ s, nb, r: o.r ? { side: rs, area: ar, hot: o.r === 2, ...(o.capR ? { cap: o.capR } : {}) } : null, l: o.l ? { side: `-${rs}`, area: ar, hot: o.l === 2, ...(o.capL ? { cap: o.capL } : {}) } : null, alt: `数直線の上の、面積 ${plain(ar)} の正方形` });
    const capR = mWidthOk(rs) ? `${mul2(rs)}=${ar}` : '',
      capL = mWidthOk(`-${rs}`) ? `${mul2(`-${rs}`)}=${ar}` : '';
    const ok = w === 'two' || w === 'abs' || (w === 'half' && n === 4);
    const start = (desc: string, fig: ReturnType<typeof rootsFig>): void => {
      b.start(say(`「${c}」`), { label: '調べる文', desc, goal: '文が正しいかどうかを、たしかめる', fig });
    };
    const verdict = (right: string, wy: Why, fig: ReturnType<typeof rootsFig>, ngWhy: string): void => {
      b.add(say(`${ok ? '**正しい**' : '**正しくない**'}。${right}`), {
        label: ok ? '正しい' : '正しくない',
        goal: 'たしかめたことから、正しいかを決める',
        desc: ok ? 'たしかめた結果と、文が同じになっている' : `文を、正しくなおすと「${right}」`,
        fig,
        why: wy,
        quiz: choose('この文は、正しい？', ok ? '正しい' : '正しくない', [[ok ? '正しくない' : '正しい', ngWhy]]),
      });
    };
    if (w === 'only' || w === 'two') {
      start(`$${n}$ の平方根は、2乗すると $${n}$ になる数のこと`, F({ r: 1 }));
      b.add(ctr(`${sqPen(rs, 'a')}=${n}`), { label: '正の数で調べる', goal: `2乗すると $${n}$ になる数を、ぜんぶさがす`, desc: `$${rs}$ は、2乗すると $${n}$ になる`, fig: F({ r: 2, capR }) });
      b.add(ctr(`(#e{-${rs}})^2=${n}`), {
        label: '負の数で調べる',
        goal: '負の数にも、あてはまるものがないかを調べる',
        desc: `$-${rs}$ も、2乗すると $${n}$ になる`,
        fig: F({ r: 1, l: 2, capR, capL }),
        why: whyTwo(a, R),
        quiz: choose(`$(-${rs})^2$ は、いくつ？`, `$${n}$`, [[`$-${n}$`, 'マイナス × マイナスの符号は？'], [`$${R.r ? 2 * R.r.n : 2 * n}$`, '2乗は、2倍ではないよ']], undefined, (x, y) => x === y),
      });
      verdict(`$${n}$ の平方根は、$${rs}$ と $-${rs}$ の2つ。`, whyTwo(a, R), F({ r: 1, l: 1, capR, capL }), '負の数も、2乗すると正の数になったね');
      return b.done({ answer: `${ok ? '正しい' : '正しくない'}（$${n}$ の平方根は $±${rs}$）`, check: `$${sqOf(rs)}=${n}$、$(-${rs})^2=${n}$。2乗すると $${n}$ になる数は、2つある。`, doneGoal: 'たしかめられた！' });
    }
    if (w === 'pm') {
      start(`$√{${A.s}}$ という**記号**が、どの数を表すかを考える`, F({ r: 1, l: 1 }));
      b.add([ctr(`${sqPen(String(n), 'a')}=${A.s}`), ctr(`(#e{-${n}})^2=${A.s}`)], { label: '平方根をならべる', goal: `$${A.s}$ の平方根を、ぜんぶ見つける`, desc: `$${A.s}$ の平方根は、$${n}$ と $-${n}$ の2つ`, fig: F({ r: 1, l: 1, capR, capL }), why: whyTwo(A, { r: Q(n), s: String(n), m: `-${n}`, v: n }) });
      b.add(ctr(`√{${A.s}}=${n}`), { label: '√の意味を思い出す', goal: '√ が、どちらを表すかを決める', desc: '√ は、平方根のうち**正のほうだけ**を表す', fig: F({ r: 2 }), why: whyPlus(A, { r: Q(n), s: String(n), m: `-${n}`, v: n }), quiz: choose(`$√{${A.s}}$ が表すのは？`, '正のほうだけ', [['正と負の両方', '負のほうは、別の書き方（$-√9$ など）があるよ'], ['負のほうだけ', '√ の前に、− はついていないね']]) });
      verdict(`$√{${A.s}}=${n}$。`, whyPlus(A, { r: Q(n), s: String(n), m: `-${n}`, v: n }), F({ r: 2 }), '「平方根」と「√」のちがいを、もう一度見よう');
      return b.done({ answer: `正しくない（$√{${A.s}}=${n}$）`, check: `「$${A.s}$ の平方根」なら $±${n}$。「$√{${A.s}}$」なら $${n}$。`, doneGoal: 'たしかめられた！' });
    }
    if (w === 'neg' || w === 'abs') {
      start('√の中から、順に計算してみよう', F({ l: 1 }));
      b.add(ctr(`√{(-${n})^2}=√{${A.s}}`), { label: '√の中を計算する', goal: '√の中を、1つの数にする', desc: `$(-${n})^2=${A.s}$`, fig: F({ l: 2, capL }), quiz: choose(`$(-${n})^2$ は、いくつ？`, `$${A.s}$`, [[`$-${A.s}$`, 'かっこの中ごと2乗するよ'], [`$-${2 * n}$`, '2乗は、2倍ではないよ']]) });
      b.add(ctr(`√{${A.s}}=${n}`), { label: '√をはずす', goal: `$√{${A.s}}$ の値を求める`, desc: `√ は正のほうを表すから、$${n}$`, fig: F({ r: 2 }), why: why('なぜ、もとの負の数にもどらないの？', '√ は、いつも **0 以上の数**を表す。負の数を2乗してから √ をとると、符号が $+$ になる。', [{ play: [F({ l: 1 }), F({ l: 2, capL }), F({ r: 2 })], note: `$-${n}$ から出発して、面積は $${A.s}$。√ が答えるのは $${n}$` }]) });
      verdict(`$√{(-${n})^2}=${n}$。`, whyPlus(A, { r: Q(n), s: String(n), m: `-${n}`, v: n }), F({ r: 2 }), '√ の値は、0 以上の数だったね');
      return b.done({ answer: `${ok ? '正しい' : '正しくない'}（$√{(-${n})^2}=${n}$）`, check: `$√{(-${n})^2}=√{${A.s}}=${n}$。√ の値は、負の数にならない。`, doneGoal: 'たしかめられた！' });
    }
    if (w === 'sq') {
      start(`$-√{${n}}$ を、2回かけるとどうなるかを考える`, F({ l: 1 }));
      b.add(ctr(`(-√{${n}})×(-√{${n}})`), { label: 'かけ算の形にする', goal: '2乗を、かけ算になおす', desc: '2乗は、同じ数を2つかけること', fig: F({ l: 1 }) });
      b.add(ctr(`+(√{${n}}×√{${n}})=${n}`), { label: '計算する', goal: '符号と数を決める', desc: `$-$ が2つで $+$。$√{${n}}×√{${n}}=${n}$`, fig: F({ l: 2 }), why: whySame(a.s), quiz: choose('計算すると、どれ？', `$${n}$`, [[`$-${n}$`, 'マイナス × マイナスの符号は？'], [`$${n * n}$`, `$√{${n}}$ と $${n}$ を、取りちがえていないかな`]]) });
      verdict(`$(-√{${n}})^2=${n}$。`, whySame(a.s), F({ l: 2 }), '負の数を2乗すると、符号はどうなったかな');
      return b.done({ answer: `正しくない（$(-√{${n}})^2=${n}$）`, check: `どんな数も、2乗すると 0 以上になる。だから $-${n}$ にはならない。`, doneGoal: 'たしかめられた！' });
    }
    if (w === 'nega') {
      start(`もし平方根なら、2乗すると $-${n}$ になるはず`, F({ l: 1 }));
      b.add(ctr(`(-${rs})^2=${n}`), { label: '2乗してたしかめる', goal: `$-${rs}$ を2乗してみる`, desc: `$${n}$ になった。$-${n}$ にはならない`, fig: F({ l: 2, capL }), why: whyNoNeg(`-${n}`), quiz: choose(`$-${rs}$ を2乗すると？`, `$${n}$`, [[`$-${n}$`, 'マイナス × マイナスの符号は？'], [`$-${2 * n}$`, '2乗は、2倍ではないよ']]) });
      verdict(`$-${n}$ の平方根は無い。`, whyNoNeg(`-${n}`), F({ r: 1, l: 1, capR, capL }), `2乗すると、$-${n}$ になったかな`);
      return b.done({ answer: `正しくない（$-${n}$ の平方根は無い）`, check: '正の数も、負の数も、2乗すると正の数。2乗して負になる数は無い。', doneGoal: 'たしかめられた！' });
    }
    /* half */
    const h = Q(n, 2),
      hs = nMx(h, true);
    start(`$√{${n}}$ は、2乗すると $${n}$ になる数。「半分」が、そうなるかを調べる`, F({ r: 1 }));
    b.add(ctr(`${n}÷2=${hs}`), { label: '半分の数を求める', goal: `$${n}$ の半分を計算する`, desc: `$${n}$ の半分は $${hs}$` });
    b.add(ctr(`${hs}^2=${nMx(qsq(h), true)}`), { label: '2乗してたしかめる', goal: `$${hs}$ を2乗して、$${n}$ になるか見る`, desc: ok ? `ちょうど $${n}$ になった` : `$${nMx(qsq(h), true)}$ になった。$${n}$ とはちがう`, fig: F({ r: 2, capR }), why: why('2乗と2倍は、どうちがうの？', '2倍は「2をかける」、2乗は「同じ数をかける」。同じになるのは、$0$ と $2$ だけ。', [{ lines: [ctr('2×2=4、2^2=4'.replace('、', '"、"')), ctr('3×2=6"、"3^2=9'), ctr('5×2=10"、"5^2=25')] }]), quiz: choose(`$${hs}^2$ は、$${n}$ になる？`, ok ? 'なる' : 'ならない', [[ok ? 'ならない' : 'なる', `$${hs}×${hs}$ を計算してみよう`]]) });
    verdict(ok ? '$√4=2$ は、たまたま $4$ の半分。' : `$√{${n}}${R.r ? `=${R.s}` : `≒${flo(R.v, 2)}`}$ で、半分の $${hs}$ とはちがう。`, why('半分になるのは、いつ？', '√ が半分と同じになるのは、$√4=2$ のときだけ（$0$ をのぞく）。', [{ lines: [ctr('√4=2'), ctr('√9=3"、"9÷2=4.5'), ctr('√{16}=4"、"16÷2=8')] }]), F({ r: 1, capR }), '2乗した結果を、もう一度見よう');
    return b.done({ answer: ok ? '正しい（$4$ のときだけ、たまたま半分になる）' : `正しくない（$√{${n}}${R.r ? `=${R.s}` : `≒${flo(R.v, 2)}`}$）`, check: `$√{${n}}$ は、2乗すると $${n}$ になる数。半分にするのは、$2$ をかけて $${n}$ になる数をさがすときだよ。`, doneGoal: 'たしかめられた！' });
  },
};
export { decS };
