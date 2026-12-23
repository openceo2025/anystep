/* 平方根の大小：数を小さい順にならべる（cmp）。2乗した数でくらべる。 */
import { qeq } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, type Line } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import type { Pen } from '../../figure/scene.ts';
import { cardsFig, closeUp, nestFig, type Card } from './figs.ts';
import { decS, finite, flo, listMx, listTx, readReal, splitComma, type Part, type Real } from './part.ts';

interface It extends Real {
  id: string;
}
const same = (a: Real, b: Real): boolean => a.sg === b.sg && !!a.sq && !!b.sq && qeq(a.sq, b.sq);
/** 符号をとった記法 */
export const absS = (r: Real): string => (r.s.startsWith('-') ? r.s.slice(1) : r.s);
/** 2乗した数を1つの記法で（π は約の数） */
export const sqT = (r: Real): string => (r.sq ? (r.sq.d === 1 ? nMx(r.sq) : r.dec || !finite(r.sq) ? (finite(r.sq) ? decS(r.sq, 4) : nMx(r.sq)) : `${nMx(r.sq)}=${decS(r.sq, 4)}`) : '9.86');
/** 2乗の計算の行（符号はとった形） */
export function sqLine(r: Real): string {
  const a = absS(r);
  if (!r.sq) return 'π^2≒3.14^2≒9.86';
  if (r.root && qnum(r.c) !== 1) return `(${a})^2=${nMx(r.c)}^2×${r.dec ? decS(r.in!, 4) : nMx(r.in!)}=${sqT(r)}`;
  const p = /^\d+(\.\d+)?$/.test(a) ? `${a}^2` : `(${a})^2`;
  return `${p}=${sqT(r)}${r.sq.d > 1 && !finite(r.sq) ? `≒${qnum(r.sq).toFixed(2)}` : ''}`;
}
/** 大きさの順に、< か = でつなぐ */
export function chain(a: readonly Real[]): string {
  return a.map((x, i) => (i ? (same(a[i - 1], x) ? '=' : '<') : '') + x.s).join('');
}
export function whySquare(p: Real, q: Real): Why {
  const [a, b] = p.v <= q.v ? [p, q] : [q, p];
  const v = (r: Real): number => r.v * r.v;
  const t = (r: Real): string => (r.sq ? (finite(r.sq) ? decS(r.sq, 4) : nMx(r.sq)) : '9.86');
  return why(
    'なぜ、2乗してくらべていいの？',
    '正方形は、**面積が大きいほうが、1辺も長い**。だから、正の数どうしは、2乗した数の大小と同じ順になる。',
    [{ fig: nestFig({ v: v(a), t: t(a), s: absS(a) }, { v: v(b), t: t(b), s: absS(b) }), note: `面積をくらべれば、1辺の $${absS(a)}$ と $${absS(b)}$ の、どちらが長いか分かる` }, { lines: [ctr('a<b"  のとき  "√a<√b')], note: '$a$、$b$ は正の数' }],
    '√の中の数と、√の外の数を、そのままくらべないこと。$√{15}$ と $4$ で、15 のほうが大きいから…とは言えないよ。',
  );
}
const whyRev = (a: Real, b: Real): Why =>
  why(
    'なぜ、負の数では順番が逆になるの？',
    '負の数は、**0 から遠いほど小さい**。だから、2乗した数が大きいほうが、小さい数になる。',
    [
      {
        fig: cardsFig([a, b].map((r, i) => ({ id: String(i), t: r.s, v: r.v, pen: 'e' as Pen })), a.v < b.v ? ['0', '1'] : ['1', '0'], { line: true, alt: `数直線の上の ${plain(a.s)} と ${plain(b.s)}` }),
        note: '左にあるほど、小さい',
      },
      { lines: [ctr('3<5'), ctr('-3>-5')], note: '符号をつけると、大小が入れかわる' },
    ],
    '符号をとってくらべたあと、**逆にする**のをわすれないように。',
  );

/** 出題に使う「n のとなり」の組 */
function makeCmp(t: Tools, lv: number): string {
  /* 入試でよく見る形：√2/3、2/√3、√(2/3)、2/3 をならべる */
  if (lv >= 4 && t.chance(0.45)) {
    const [p, q] = t.pick([[2, 3], [3, 5], [2, 5], [3, 7], [5, 6], [5, 7]]);
    const a = [`[${p}/${q}]`, `[√{${p}}/${q}]`, `[${p}/√{${q}}]`, `√{[${p}/${q}]}`];
    return (t.chance(0.6) ? t.shuffle(a) : t.shuffle(a).slice(0, 3)).join(',');
  }
  return until(() => {
    const k = t.ri(2, 9);
    const near = (): number => k * k + t.pick([-3, -2, -1, 1, 2, 3]);
    const r = lv >= 4 ? 0.5 + t.rng() * 0.5 : t.rng();
    const ok = (n: number): boolean => n > 1 && !Number.isInteger(Math.sqrt(n));
    let a: string[];
    if (r < 0.24) {
      const n = near();
      if (!ok(n)) return null;
      a = [String(k), `√{${n}}`];
      if (t.chance(0.5)) a = a.map((x) => `-${x}`);
    } else if (r < 0.5) {
      const n = near(),
        m = near();
      if (!ok(n) || !ok(m) || n === m) return null;
      a = [String(k), `√{${n}}`, `√{${m}}`];
      if (t.chance(0.35)) a = a.map((x) => `-${x}`);
    } else if (r < 0.7) {
      const n = near(),
        j = t.ri(2, 6),
        m = j * j + t.pick([-2, -1, 1, 2]);
      if (!ok(n) || !ok(m)) return null;
      a = [String(k), `√{${n}}`, `-${j}`, `-√{${m}}`];
    } else if (r < 0.86) {
      const h = t.pick([1.5, 2.5, 3.5]),
        n = Math.floor(h * h) + t.pick([-1, 0, 1, 2]);
      if (!ok(n)) return null;
      a = [t.chance(0.5) ? String(h) : `[${h * 2}/2]`, `√{${n}}`, String(Math.round(h + t.pick([-0.5, 0.5])))];
    } else {
      const c = t.ri(2, 4),
        n = t.pick([2, 3, 5, 6]),
        m = c * c * n + t.pick([-2, -1, 1, 2]);
      if (!ok(m) || (lv < 4 && c > 3)) return null;
      a = [`${c}√{${n}}`, `√{${m}}`, String(Math.round(Math.sqrt(m)))];
    }
    return t.shuffle(a).join(',');
  });
}

export const cmp: Part<It[]> = {
  kind: {
    k: 'cmp',
    name: '小さい順にならべる',
    group: '大小',
    sub: '4 と √15、−3 と −√10 など',
    form: '次の数を、小さい順にならべる。\n{0}',
    f: [{ name: '数のならび', keys: ['root', 'frac', ',', 'π'], ops: '-.', size: 'full' }],
    ex: [vals('cmp', ['4,√{15}']), vals('cmp', ['-3,-√{10}']), vals('cmp', ['√{10},3,√8']), vals('cmp', ['4,√{15},-3,-√{10}']), vals('cmp', ['[5/2],√6,2.4']), vals('cmp', ['2√3,√{11},π']), vals('cmp', ['[√2/3],[2/√3],√{[2/3]},[2/3]'])],
    note: '数は「,」で区切って、2〜6個',
  },
  make: (t, lv) => vals('cmp', [makeCmp(t, lv)]),
  read(v) {
    const parts = splitComma(v.f[0], '数のならび', 2, 6);
    const its = parts.map((p, i) => ({ ...readReal(p, parts.length === 1 ? '数' : `${i + 1}つめの数`, { pi: true }), id: String(i) }));
    if (its.filter((x) => !x.sq).length > 1) throw new UserError('π は、1つだけにしてください');
    if (its.every((x) => Math.abs(x.v) < 0.05)) throw new UserError('0.05 より大きい数を、1つは入れてください');
    if (mWidth(mx(chain([...its]))) > 21) throw new UserError('数のならびが長すぎます。数をへらすか、短い数にしてください');
    return its;
  },
  text: (p) => {
    const s = p.map((x) => plain(x.s)).join('、');
    return s.length > 34 ? '数を小さい順にならべる' : `${s} の大小`;
  },
  ask: (p) => ({ text: p.length === 2 ? '次の2つの数の大小を、不等号を使って表す。' : '次の数を、小さい順にならべる。', lines: [ctr(listMx(p.map((x) => x.s)))] }),
  start: () => '2乗してくらべて、小さい順にならべる',
  solve(p) {
    const b = steps();
    const pen = (x: Real): Pen => (x.sg < 0 ? 'e' : x.sg > 0 ? 'a' : 'g');
    const cards: Card[] = p.map((x) => ({ id: x.id, t: x.s, v: x.v, sq: sqT(x), pen: pen(x) }));
    const ids = (a: readonly It[]): string[] => a.map((x) => x.id);
    const neg = p.filter((x) => x.sg < 0),
      zero = p.filter((x) => x.sg === 0),
      pos = p.filter((x) => x.sg > 0);
    const sorted = [...p].sort((x, y) => x.v - y.v);
    const nS = sorted.filter((x) => x.sg < 0),
      pS = sorted.filter((x) => x.sg > 0);
    const mixed = [neg.length, zero.length, pos.length].filter((x) => x).length > 1;
    b.start(ctr(listMx(p.map((x) => x.s))), { label: '問題の数', desc: '#a{青}は正の数、#e{赤}は負の数。√の数は、このままだと大きさが分かりにくい', goal: '2乗してくらべて、小さい順にならべる', fig: cardsFig(cards, ids(p), { alt: 'ならべる前の数のカード' }) });
    let base = ids(p);
    const cut = mixed ? neg.length : 0;
    if (mixed) {
      base = ids([...neg, ...zero, ...pos]);
      const g = [neg.length ? '"負の数"' : '', zero.length ? '0' : '', pos.length ? '"正の数"' : ''].filter((x) => x).join('<');
      b.add(ctr(g), {
        label: '負の数と正の数に分ける',
        goal: 'まず、負の数と正の数に分ける',
        desc: `負の数は 0 より小さく、正の数は 0 より大きい。だから、${neg.length ? '負の数が左' : '0 が左'}`,
        fig: cardsFig(cards, base, { cut, alt: '左に負の数、右に正の数を集めたカード' }),
        why: why('なぜ、先に分けるの？', '負の数は、どんな正の数よりも小さい。先に分ければ、くらべる数が少なくてすむ。', [{ fig: cardsFig(cards, base, { cut, line: true, alt: '数直線の、0 の左がわと右がわ' }), note: '0 より左が負の数、右が正の数' }], '符号を見ないで2乗すると、負の数も正の数になって、順番が分からなくなるよ。'),
        quiz: neg.length
          ? choose('負の数と正の数、小さいのは？', '負の数', [['正の数', '数直線で、0 より左にあるのは？'], ['2乗してみないと分からない', '符号を見るだけで分かるよ']])
          : choose('0 と正の数、小さいのは？', '0', [['正の数', '数直線で、0 の右にあるのは？']]),
      });
    }
    /** 1つのなかま（正だけ・負だけ）を、2乗してくらべる */
    const part = (a: It[], s: It[], minus: boolean): void => {
      if (a.length < 2) return;
      const other = ids(p.filter((x) => !a.includes(x)));
      const who = mixed ? (minus ? '負の数どうし' : '正の数どうし') : '';
      const lines: Line[] = a.map((x) => ctr(sqLine(x)));
      b.add(lines, {
        label: minus ? '符号をとって2乗する' : '2乗する',
        goal: `${who ? `${who}を、` : ''}√の無い数にして、くらべやすくする`,
        desc: `${minus ? '0 からの遠さ（絶対値）で考える。' : ''}2乗すると、${listTx(a.map((x) => (x.sq ? sqT(x) : '9.86')))}`,
        fresh: true,
        fig: cardsFig(cards, base, { sq: ids(a), cut, dim: other, alt: '2乗した数を、カードの下に書いた図' }),
        why: whySquare(a[0], a[1]),
        quiz: quizHow(a, minus),
      });
      const up = [...a].sort((x, y) => Math.abs(x.v) - Math.abs(y.v));
      const naive = [...a].sort((x, y) => naiveOf(x) - naiveOf(y));
      const rest = base.map((id) => (a.some((x) => x.id === id) ? null : id));
      let k = 0;
      const next = rest.map((id) => id ?? s[k++].id);
      if (minus) {
        b.group({
          label: '順番を決める',
          goal: '負の数だから、大小を逆にする',
          desc: `2乗した数が大きいほど、0 から遠くて小さい。${chain(s).includes('=') ? '' : `いちばん小さいのは $${s[0].s}$`}`,
          quiz: choose('負の数の大小は、どうなる？', `$${chain(s)}$`, [
            [`$${chain([...s].reverse()).replace(/=/g, '=')}$`, '負の数は、0 から遠いほど小さいよ'],
            [`$${s.map((x) => x.s).join('>')}$`, '不等号の向きを、数直線でたしかめよう'],
          ]),
        });
        b.step(ctr(up.map((x, i) => (i ? (same(up[i - 1], x) ? '=' : '<') : '') + absS(x)).join('')), { label: '符号をとった大小', desc: `2乗した数の順だから、0 からの遠さは $${up.map((x) => absS(x)).join('$、$')}$ の順` });
        b.step(ctr(chain(s)), { label: '符号をつけて逆にする', desc: '負の数は、0 から遠いほど小さい', fresh: false, fig: cardsFig(cards, next, { sq: ids(a), cut, dim: other, alt: '負の数を、小さい順にならべかえた図' }), why: whyRev(s[0], s[s.length - 1]) });
      } else
        b.add(ctr(chain(s)), {
          label: '2乗した数の順にする',
          goal: '2乗した数の小さい順に、ならべかえる',
          desc: `2乗した数の順は、もとの数の順と同じ`,
          fig: cardsFig(cards, next, { sq: ids(a), cut, dim: other, hot: ids(a), alt: '正の数を、小さい順にならべかえた図' }),
          quiz: choose(a.length > 2 ? '小さい順は、どれ？' : '大小は、どうなる？', `$${chain(s)}$`, [
            [`$${chain2(naive)}$`, '√の中の数と、√の無い数を、そのままくらべていないかな'],
            [`$${chain2([...s].reverse())}$`, '2乗した数の小さい順に、ならべよう'],
            a.length > 2 ? [`$${chain2([s[1], s[0], ...s.slice(2)])}$`, `$${s[0].s}$ と $${s[1].s}$ の、2乗した数を見くらべよう`] : [`$${s[0].s}=${s[1].s}$`, '2乗した数は、同じだったかな'],
          ], undefined, (x, y) => x.replace(/[<=]/g, '|') === y.replace(/[<=]/g, '|') && s.some((q, i) => i > 0 && same(s[i - 1], q))),
          why: whyPosEnd(s),
        });
      base = next;
    };
    part(pos as It[], pS as It[], false);
    part(neg as It[], nS as It[], true);
    b.add(ctr(chain(sorted)), {
      label: '数直線でたしかめる',
      goal: '数直線にならべて、小さい順をたしかめる',
      desc: closeUp(p) ? 'この近くを拡大した数直線。左にあるほど小さい' : '数直線では、左にあるほど小さい',
      fig: cardsFig(cards, ids(sorted), { line: true, alt: `数直線の上の、${p.length}つの数` }),
      ...(b.asked && !mixed ? {} : { quiz: choose('小さい順は、どれ？', `$${chain(sorted)}$`, [[`$${chain2([...sorted].reverse())}$`, '数直線で、左にあるほうが小さいよ'], [`$${chain2([...sorted].sort((x, y) => Math.abs(x.v) - Math.abs(y.v)))}$`, '負の数は、0 から遠いほど小さいよ']]) }),
      why: why('√の数の場所は、どうして分かるの？', '√の数も、数直線の上の1つの点。およその値が分かれば、場所が分かる。', [{ lines: sorted.filter((x) => x.root || !x.sq).slice(0, 3).map((x) => ctr(`${x.s}≒${flo(x.v, 2)}`)).concat(sorted.some((x) => x.root || !x.sq) ? [] : [ctr(chain(sorted))]) }]),
    });
    return b.done({ answer: mWidth(mx(chain(sorted))) > 11 ? `$${chain(sorted).replace(/([<=])/g, '$1$$$$')}$` : `$${chain(sorted)}$`, check: `およその値は、${listTx(about(sorted))}。たしかに、小さい順になっている！`, doneGoal: '小さい順に、ならんだ！' });
  },
};
/** およその値。ちがう数が同じに見えないように、けたをふやす（3.14 と π など） */
function about(s: readonly It[]): string[] {
  const w = (k: number): string[] => s.map((x) => (x.root || !x.sq || (x.q && !finite(x.q)) ? flo(x.v, k) : decS(x.q!, 4)));
  for (let k = 2; k < 6; k++) {
    const a = w(k);
    if (a.every((t, i) => !i || t !== a[i - 1] || same(s[i - 1], s[i]))) return a;
  }
  return w(6);
}
/** 不等号だけでつなぐ（まちがいの選択肢） */
const chain2 = (a: readonly Real[]): string => a.map((x) => x.s).join('<');
/** √の中と外を区別しないで見た大きさ（よくあるまちがい） */
const naiveOf = (x: Real): number => (x.nv !== undefined ? x.nv : x.root ? qnum(x.c) * qnum(x.in!) : Math.abs(x.v));
/** √5 のような、√と中の数だけの形か */
const bare = (x: Real): boolean => x.root && x.nv === undefined && qnum(x.c) === 1;
/** 1つめとくらべる相手。√のつき方がちがうものを、先にえらぶ */
const pair = (a: readonly It[]): It => a.slice(1).find((x) => bare(x) !== bare(a[0])) ?? a[1];
const quizHow = (a: readonly It[], minus: boolean): Quiz[] =>
  choose(`$${absS(a[0])}$ と $${absS(pair(a))}$ は、どうくらべる？`, '2乗してくらべる', [
    /* √5 と √7 のように、どちらも「√と数だけ」なら、中の数を見るのは正しい。まちがいには入れない */
    bare(a[0]) && bare(pair(a)) ? ['√の数は、くらべられない', '1辺が √ の正方形を、思いうかべよう。面積はくらべられるかな'] : ['√の中の数だけを見る', '√の外の数や、√の無い数とは、そのままではくらべられないよ'],
    ['2倍してくらべる', '√ が消えるのは、2倍ではなく…？'],
    minus ? ['符号だけを見る', 'どちらも負の数だから、符号だけでは決まらないよ'] : null,
  ]);
const whyPosEnd = (s: readonly It[]): Why => why('どうして、2乗した順でいいの？', '$a$、$b$ が正の数のとき、$a^2<b^2$ なら $a<b$。', [{ fig: nestOf(s[0], s[s.length - 1]), note: `面積の小さい正方形は、大きい正方形の中にすっぽり入る` }], 'この順でよいのは、**正の数どうし**のとき。負の数では逆になるよ。');
const nestOf = (a: Real, b: Real): ReturnType<typeof nestFig> => {
  const t = (r: Real): string => (r.sq ? (finite(r.sq) ? decS(r.sq, 4) : nMx(r.sq)) : '9.86');
  return nestFig({ v: a.v * a.v, t: t(a), s: absS(a) }, { v: b.v * b.v, t: t(b), s: absS(b) });
};
