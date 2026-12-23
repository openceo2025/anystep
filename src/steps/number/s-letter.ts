/* 応用その2：魔方陣、文字の符号、一の位の規則性。 */
import { Q, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { paper, table } from '../../figure/chart.ts';
import { dotp, txt, type Scene } from '../../figure/scene.ts';
import { steps, why } from '../../kit/build.ts';
import { ctr, type Line } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { nMx, pMx } from '../../math/num.ts';
import { choose, dMx, fine, listT, M, rN, sg, T, weigh, type Sub } from './base.ts';
import { NLine } from './figs.ts';
import { cardsFig, magicFig, ringFig } from './figs2.ts';
import { chooseVal } from '../../kit/value.ts';

/* ================ 魔方陣 ================ */

const GR = 'きまりを使う';
export const LINES: readonly (readonly [number, number, number])[] = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const LNAME = ['上の行', 'まん中の行', '下の行', '左の列', 'まん中の列', '右の列', 'ななめ', 'ななめ'];
const PNAME = ['左上', '上のまん中', '右上', '左のまん中', 'まん中', '右のまん中', '左下', '下のまん中', '右下'];
type Cells = (Rat | null)[];

export type Move =
  /** そろった列から、1列の和を出す */
  | { t: 'sum'; line: number }
  /** まん中の数から、1列の和を出す */
  | { t: 'sum3'; }
  /** 1列の和から、まん中の数を出す */
  | { t: 'mid' }
  /** 2つ分かっている列から、残りの1つを出す */
  | { t: 'fill'; line: number; at: number }
  /** 同じますを通る2つの列をくらべる */
  | { t: 'cross'; l1: number; l2: number; x: number; at: number }
  /** まん中の数は、向かい合う2つの数の平均 */
  | { t: 'avg'; at: number; e1: number; e2: number }
  /** すみの数は、向かいがわの2つの辺の数の平均 */
  | { t: 'corner'; at: number; e1: number; e2: number };
/** 次にできる手を1つえらぶ。やさしい手から順に見る */
export function nextMove(g: Cells, S: Rat | null): Move | null {
  if (!S) {
    const l = LINES.findIndex((L) => L.every((i) => g[i]));
    if (l >= 0) return { t: 'sum', line: l };
    if (g[4]) return { t: 'sum3' };
  } else {
    for (let l = 0; l < 8; l++) {
      const un = LINES[l].filter((i) => !g[i]);
      if (un.length === 1) return { t: 'fill', line: l, at: un[0] };
    }
    if (!g[4]) return { t: 'mid' };
  }
  if (!g[4]) for (const i of [0, 1, 2, 3]) if (g[i] && g[8 - i]) return { t: 'avg', at: 4, e1: i, e2: 8 - i };
  for (let a = 0; a < 8; a++)
    for (let b = a + 1; b < 8; b++) {
      const x = LINES[a].find((i) => LINES[b].includes(i));
      if (x === undefined) continue;
      const others = [...LINES[a], ...LINES[b]].filter((i) => i !== x);
      const un = others.filter((i) => !g[i]);
      if (un.length === 1) return { t: 'cross', l1: a, l2: b, x, at: un[0] };
    }
  const C: [number, number, number][] = [[0, 5, 7], [2, 3, 7], [6, 1, 5], [8, 1, 3]];
  for (const [c, p, q] of C) if (!g[c] && g[p] && g[q]) return { t: 'corner', at: c, e1: p, e2: q };
  return null;
}
/** 手を1つ進める */
export function doMove(g: Cells, S: Rat | null, m: Move): { g: Cells; S: Rat | null } {
  const h = [...g];
  const add = (is: readonly number[]): Rat => is.reduce((s, i) => qadd(s, g[i]!), Q(0));
  if (m.t === 'sum') return { g: h, S: add(LINES[m.line]) };
  if (m.t === 'sum3') return { g: h, S: qmul(g[4]!, Q(3)) };
  if (m.t === 'mid') h[4] = qdiv(S!, Q(3));
  if (m.t === 'fill') h[m.at] = qsub(S!, add(LINES[m.line].filter((i) => i !== m.at)));
  if (m.t === 'cross') {
    const [A, B] = [LINES[m.l1], LINES[m.l2]].map((L) => L.filter((i) => i !== m.x));
    const [me, ot] = A.includes(m.at) ? [A, B] : [B, A];
    h[m.at] = qsub(add(ot), add(me.filter((i) => i !== m.at)));
  }
  if (m.t === 'corner' || m.t === 'avg') h[m.at] = qdiv(qadd(g[m.e1]!, g[m.e2]!), Q(2));
  return { g: h, S };
}
/** どの魔方陣も、まん中 c と、2つのずれ p・q だけで、9つのますが決まる。
 *  それぞれのますは c・p・q のたし引きになるので、入れた数がどれも合う c・p・q があるかを、式をひき合って調べる */
const FORM: readonly (readonly [number, number, number])[] = [[1, 1, 0], [1, -1, -1], [1, 0, 1], [1, -1, 1], [1, 0, 0], [1, 1, -1], [1, 0, -1], [1, 1, 1], [1, -1, 0]];
export function canBe(g: Cells): boolean {
  const rows: Rat[][] = g.flatMap((x, i) => (x ? [[...FORM[i].map((k) => Q(k)), x]] : []));
  let r = 0;
  for (let c = 0; c < 3; c++) {
    const at = rows.findIndex((w, i) => i >= r && w[c].n !== 0);
    if (at < 0) continue;
    [rows[r], rows[at]] = [rows[at], rows[r]];
    for (let i = r + 1; i < rows.length; i++) {
      const k = qdiv(rows[i][c], rows[r][c]);
      rows[i] = rows[i].map((x, j) => qsub(x, qmul(k, rows[r][j])));
    }
    r++;
  }
  return rows.slice(r).every((w) => w[3].n === 0);
}
const good = (g: Cells, S: Rat): boolean => LINES.every((L) => qeq(L.reduce((s, i) => qadd(s, g[i]!), Q(0)), S));

interface Magic {
  g: Cells;
  s: (string | null)[];
}
export const magic: Sub<Magic> = {
  kind: {
    k: 'magic',
    name: '魔方陣',
    group: GR,
    sub: 'たて・よこ・ななめの和が同じ',
    form: '{0}{1}{2}\n{3}{4}{5}\n{6}{7}{8}',
    f: PNAME.map((name) => ({ name, ops: '-.', size: 's' as const })),
    ex: [vals('magic', [2, '', 4, '', 3, '', '', '', '']), vals('magic', [3, '', '', -4, 0, '', '', '', '']), vals('magic', ['', -3, 2, '', '', '', 0, '', -2])],
    note: 'たて・よこ・ななめの3つの数の和が、どれも同じになる。分かっている数だけ入れて、あとは空のまま',
  },
  read(v) {
    const s = v.f.map((f, i) => (f.length ? rN(f, PNAME[i], { noFrac: true, min: -999, max: 999 }) : null));
    const n = s.filter((x) => x).length;
    fine(s.filter((x) => x !== null), '数', 10);
    if (n === 9) throw new UserError('もう、ぜんぶうまっています。求めたいますを、空にしてください');
    if (n < 3) throw new UserError('分かっている数を、3つ以上入れてください（4つ以上あると、とけることが多いです）');
    const g0: Cells = s.map((x) => x?.q ?? null);
    const NO = 'この数では、たて・よこ・ななめの和が、どれも同じにはなりません。入れた数を見直してください';
    if (!canBe(g0)) throw new UserError(NO);
    let g = g0,
      S: Rat | null = null;
    for (let i = 0; i < 20; i++) {
      const m = nextMove(g, S);
      if (!m) break;
      ({ g, S } = doMove(g, S, m));
    }
    if (g.some((x) => !x) || !S) throw new UserError('この数だけでは、残りのますが1通りに決まりません。分かっている数を、もう1つ入れてください');
    if (!good(g, S)) throw new UserError(NO);
    return { g: g0, s: s.map((x) => x?.s ?? null) };
  },
  text: ({ s }) => `魔方陣：${[0, 3, 6].map((r) => s.slice(r, r + 3).map((x) => (x ? T(x) : '□')).join(' ')).join('／')}`,
  /* ますは図で見せる（文字だけでならべると、数のはばがちがって、たての列がそろわない） */
  ask: () => ({ text: '図のますで、たて・よこ・ななめの、どの3つの数をたしても、和が等しくなるように、空いたますをうめよう。' }),
  start: () => '同じ和になるように、空いたますをうめる',
  make: (t) =>
    until(() => {
      const c = t.ri(-3, 4),
        p = t.nz(-4, 4),
        q = t.nz(-4, 4);
      const v = [c + p, c - p - q, c + q, c - p + q, c, c + p - q, c - q, c + p + q, c - p];
      if (new Set(v).size < 9 || Math.max(...v.map(Math.abs)) > 12 || !v.some((x) => x < 0)) return null;
      const line = t.pick(LINES);
      const show = new Set<number>(t.chance(0.6) ? [...line, ...t.sample([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !line.includes(i)), t.pick([1, 1, 2]))] : t.sample([0, 1, 2, 3, 4, 5, 6, 7, 8], t.pick([4, 4, 5])));
      let g: Cells = v.map((x, i) => (show.has(i) ? Q(x) : null)),
        S: Rat | null = null;
      for (let i = 0; i < 20; i++) {
        const m = nextMove(g, S);
        if (!m) break;
        if (m.t === 'corner' || (m.t === 'avg' && t.chance(0.4)) || (m.t === 'cross' && t.chance(0.6))) return null;
        ({ g, S } = doMove(g, S, m));
      }
      return S && g.every((x) => x) && vals('magic', v.map((x, i) => (show.has(i) ? x : '')));
    }),
  solve({ g: g0, s }) {
    const b = steps();
    const given = g0.map((x) => !!x);
    let g = g0,
      S: Rat | null = null;
    const str = (h: Cells): (string | null)[] => h.map((x, i) => (x ? (s[i] ?? dMx(x)) : null));
    const alt = (h: Cells): string => `3×3 の魔方陣。${[0, 3, 6].map((r) => str(h).slice(r, r + 3).map((x) => (x ? T(x) : '空')).join('、')).join('／')}`;
    const fig = (h: Cells, o: { line?: readonly number[]; line2?: readonly number[]; hot?: number; mark?: Record<number, string> } = {}, sum: Rat | null = S): Scene => magicFig(str(h), { given, note: sum ? `"1列の和"=${dMx(sum)}` : '"1列の和は？"', ...o }, alt(h));
    const plus = (is: readonly number[]): string => is.map((i, k) => (k ? '+' : '') + (k ? pMx(g[i]!, true) : dMx(g[i]!))).join('');
    b.start(ctr('"たて＝よこ＝ななめ"'), { label: '問題', ...(/^sum/.test(nextMove(g, S)?.t ?? '') ? { desc: 'どの列も、3つの数の和が同じになる。まず、その和を見つけよう', goal: '1列の和が、いくつになるかを調べる' } : { desc: 'どの列も、3つの数の和が同じになる。このきまりから、うめられるますをさがそう', goal: 'はじめにうめられるますをさがす' }), fig: fig(g) });
    let last = '';
    for (let step = 0; step < 20; step++) {
      const m = nextMove(g, S);
      if (!m) break;
      const r = doMove(g, S, m);
      if (m.t === 'sum' || m.t === 'sum3') {
        const L = m.t === 'sum' ? LINES[m.line] : [4];
        b.add(ctr(m.t === 'sum' ? `${plus(L)}=#b{${dMx(r.S!)}}` : `${dMx(g[4]!)}×3=#b{${dMx(r.S!)}}`), {
          label: '1列の和を求める',
          goal: '1列の和が、いくつになるかを調べる',
          desc: m.t === 'sum' ? `${LNAME[m.line]}は、3つともそろっている。和は $${dMx(r.S!)}$` : `まん中の数を3倍すると、1列の和になる。$${dMx(r.S!)}$`,
          why:
            m.t === 'sum'
              ? why('なぜ、そろった列から始めるの？', 'どの列の和も同じなので、**1つの列の和が分かれば、ぜんぶの列の和が分かる**。', [{ fig: fig(g, { line: L }, r.S), note: '3つともそろった列は、すぐに和が出せる' }])
              : why('なぜ、まん中の数の3倍になるの？', 'まん中を通る4つの列をたすと、**まん中だけを4回、ほかを1回ずつ**たすことになる。', [
                  { fig: fig(g, { line: [3, 4, 5], line2: [1, 4, 7] }, r.S), note: 'まん中を通る列は、たて・よこ・ななめ2つの、4つ' },
                  { lines: [ctr('"4列分"="9つの数の和"+"まん中"×3'), ctr('"9つの数の和"="3列分"')], note: 'だから、残りの1列分が「まん中 × 3」と等しくなる' },
                ]),
          quiz: chooseVal(m.t === 'sum' ? 'はじめに調べるとよいのは？' : 'まん中の数から、何が分かる？', m.t === 'sum' ? `3つともそろっている${LNAME[m.line]}` : `1列の和は $${dMx(g[4]!)}×3$`, m.t === 'sum' ? [['数が1つしかない列', '和を出すには、3つの数がいるよ'], ['好きな数を、空いたますに入れる', '入れてみる前に、分かることをさがそう']] : [[`1列の和は $${dMx(g[4]!)}×2$`, 'まん中を通る列が、いくつあるかを数えてみよう'], [`1列の和は $${dMx(g[4]!)}$`, 'まん中の数は、1列の3つの数の平均になっているよ']]),
          fig: fig(g, { line: L }, r.S),
        });
      } else {
        const v = r.g[m.t === 'mid' ? 4 : m.at]!;
        const at = m.t === 'mid' ? 4 : m.at;
        const L = m.t === 'fill' ? LINES[m.line] : m.t === 'cross' ? LINES[m.l1] : [at];
        const others = L.filter((i) => i !== at);
        if (last !== m.t) {
          const desc = { fill: '2つ分かっている列は、和から2つをひけば、残りが出る', mid: 'まん中の数は、1列の和を3でわった数', cross: '同じますを通る2つの列は、残りの2つの和も等しい', avg: '向かい合う2つの数の、ちょうどまん中（平均）が、まん中の数になる', corner: 'すみの数は、向かいがわの2つの辺の数の、ちょうどまん中' }[m.t];
          const wr = m.t === 'fill' ? qsub(qadd(...(others.map((i) => g[i]!) as [Rat, Rat])), S!) : null;
          const w: Why =
            m.t === 'fill'
              ? why('どの列から、うめればいいの？', '**2つの数が分かっている列**をさがす。残りの1つは、ひき算で決まる。', [{ lines: ctr(`#b{${dMx(S!)}}-(${plus(others)})=${dMx(v)}`), note: '1列の和から、分かっている2つの数の和をひく' }, { text: '1つうまると、また新しく「2つ分かっている列」ができる。順にうめていける。' }])
              : m.t === 'mid'
                ? why('なぜ、3でわるとまん中になるの？', '1列の和は、**まん中の数の3倍**になっているから。', [{ text: 'まん中を通る4つの列をぜんぶたすと、9つの数の和（3列分）に、まん中をもう3回たしたものになる。だから、まん中の3つ分が、1列の和と等しい。' }, { lines: ctr(`${dMx(S!)}÷3=${dMx(v)}`) }])
                : m.t === 'cross'
                  ? why('和が分からないのに、なぜ求められるの？', '2つの列に**共通のます**があるとき、そこを除いた残りどうしの和も等しい。', [{ fig: fig(g, { line: LINES[m.l1], line2: LINES[m.l2], mark: { [m.x]: '○', [at]: '□' } }), note: '○ のますは、どちらの列にも入っている。だから、○ を除いてくらべられる' }])
                  : m.t === 'avg'
                    ? why('なぜ、2つの数の平均になるの？', '1列の和は、**まん中の数の3倍**。だから、まん中をのぞいた2つの和は、まん中の2倍になる。', [{ fig: fig(g, { line: [m.e1, m.e2], mark: { [at]: '□' } }), note: '向かい合う2つの和 ＝ □ × 2。だから、2でわれば □ が出る' }, { text: '1列の和がまん中の3倍になるのは、まん中を通る4つの列をたすと、9つの数の和（3列分）に、まん中をもう3回たしたものになるから。' }])
                    : why('なぜ、すみの数が平均になるの？', '**すみの数の2倍**は、そのすみととなり合わない2つの辺の数の和になる。', [...cornerWhy(m.t === 'corner' ? m : null, given), { lines: ctr(`(${plus([(m as { e1: number }).e1, (m as { e2: number }).e2])})÷2=${dMx(v)}`) }]);
          b.group({
            label: { fill: '2つ分かる列をうめる', mid: 'まん中の数を求める', cross: '2つの列をくらべる', avg: 'まん中の数を求める', corner: 'すみの数を求める' }[m.t],
            goal: { fill: '2つの数が分かっている列をさがす', mid: '1列の和から、まん中の数を出す', cross: '同じますを通る列どうしをくらべる', avg: '向かい合う2つの数から、まん中を出す', corner: '辺の数から、すみの数を出す' }[m.t],
            desc,
            quiz: choose(`${PNAME[at]}に入る数は、どれ？`, M(dMx(v)), [
              wr ? [M(dMx(wr)), 'ひく順が、反対になっていないかな。1列の和からひこう'] : null,
              m.t === 'fill' ? [M(dMx(qadd(...(others.map((i) => g[i]!) as [Rat, Rat])))), 'それは、分かっている2つの数の和。1列の和には、いくつ足りないかな'] : null,
              m.t === 'mid' ? [M(dMx(S!)), 'それは、1列の和だよ'] : null,
              [M(dMx(qadd(v, Q(1)))), '和が合うかを、たして確かめよう'],
              [M(dMx(Q(-v.n, v.d))), '符号を、もう一度たしかめよう'],
            ]),
          });
          b.step(moveLine(m, g, S, v, plus), { label: `${PNAME[at]}をうめる`, desc: stepDesc(m, v, S), why: w, fig: { ...fig(r.g, { line: m.t === 'cross' ? LINES[m.l1] : m.t === 'corner' || m.t === 'avg' ? [m.e1, m.e2] : L, ...(m.t === 'cross' ? { line2: LINES[m.l2] } : {}), hot: at }) } });
        } else b.step(moveLine(m, g, S, v, plus), { label: `${PNAME[at]}をうめる`, desc: stepDesc(m, v, S), fig: fig(r.g, { line: m.t === 'cross' ? LINES[m.l1] : L, ...(m.t === 'cross' ? { line2: LINES[m.l2] } : {}), hot: at }) });
      }
      last = m.t;
      ({ g, S } = r);
    }
    b.add(ctr(`"たて"="よこ"="ななめ"=#b{${dMx(S!)}}`), { label: 'ぜんぶの列で確かめる', goal: 'たて・よこ・ななめの和を確かめる', desc: `8つの列の和が、どれも $${dMx(S!)}$ になっている`, why: why('なぜ、ぜんぶの列を確かめるの？', 'とちゅうで1つまちがえると、**ほかの列の和が合わなくなる**。使わなかった列で確かめると、まちがいに気づける。', [{ lines: [ctr(`${plus(LINES[6])}=${dMx(S!)}`), ctr(`${plus(LINES[7])}=${dMx(S!)}`)], note: 'ななめの2つの列' }]), fig: fig(g, { line: LINES[6], line2: LINES[7] }) });
    return b.done({ answer: [0, 3, 6].map((r) => str(g).slice(r, r + 3).map((x) => M(x!)).join('、')).join('\n'), check: `上の行は $${plus(LINES[0])}=${dMx(S!)}$、右の列は $${plus(LINES[5])}=${dMx(S!)}$。どの列も同じ和になる`, doneGoal: 'ぜんぶのますがうまった！' });
  },
};
/** すみの数のきまりを、列の和から順に示す。1列の和は、まん中の3倍 */
function cornerWhy(m: { at: number; e1: number; e2: number } | null, given: readonly boolean[]): NonNullable<Why['blocks']> {
  if (!m) return [];
  /* 向かいのすみ（8 − at）を通る、たてとよこの2列に、2つの辺の数が入っている */
  const op = 8 - m.at,
    ls = LINES.slice(0, 6).filter((L) => L.includes(op)),
    side = ls.flat().filter((i) => i !== op && i !== m.e1 && i !== m.e2);
  return [
    { fig: magicFig(Array<null>(9).fill(null), { given, line: ls[0], line2: ls[1], mark: { [m.at]: '□', [m.e1]: '○', [m.e2]: '○', [side[0]]: '●', [side[1]]: '●', [op]: '△' } }, '向かいのすみを通る、たてとよこの2列に色をぬった図'), note: '色のついた2列の和は、まん中 6 つ分。● 2つの和は、まん中 2 つ分' },
    { lines: [ctr('○+○+△×2="まん中"×4'), ctr('□×2+△×2="まん中"×4')], note: '□ と △ は向かい合うので、合わせてまん中 2 つ分。くらべると、$○+○=□×2$ になる' },
  ];
}
function moveLine(m: Move, g: Cells, S: Rat | null, v: Rat, plus: (is: readonly number[]) => string): Line {
  const c = `#c{${dMx(v)}}`;
  if (m.t === 'mid') return ctr(`#b{${dMx(S!)}}÷3=${c}`);
  if (m.t === 'fill') return ctr(`#b{${dMx(S!)}}-(${plus(LINES[m.line].filter((i) => i !== m.at))})=${c}`);
  if (m.t === 'cross') {
    const [A, B] = [LINES[m.l1], LINES[m.l2]].map((L) => L.filter((i) => i !== m.x));
    const [me, ot] = A.includes(m.at) ? [A, B] : [B, A];
    const k = me.find((i) => i !== m.at)!;
    return ctr(`(${plus(ot)})-${pMx(g[k]!, true)}=${c}`);
  }
  if (m.t === 'corner' || m.t === 'avg') return ctr(`(${plus([m.e1, m.e2])})÷2=${c}`);
  return ctr(c);
}
function stepDesc(m: Move, v: Rat, S: Rat | null): string {
  if (m.t === 'mid') return `1列の和 $${dMx(S!)}$ を 3 でわって、まん中は $${dMx(v)}$`;
  if (m.t === 'fill') return `${LNAME[m.line]}は2つ分かっている。残りは $${dMx(v)}$`;
  if (m.t === 'cross') return `${LNAME[m.l1]}と${LNAME[m.l2]}は、${PNAME[m.x]}のますが共通。残りの2つの和をくらべて $${dMx(v)}$`;
  if (m.t === 'corner' || m.t === 'avg') return `${PNAME[m.e1]}と${PNAME[m.e2]}の平均で $${dMx(v)}$`;
  return '';
}

/* ================ 文字の符号 ================ */

const GL = '文字の符号';
type Sg = 1 | -1;
/** 式：かけ算の形（文字のならび。1 は −1 をかけること）か、たし算の形（p + q。それぞれ符号と文字） */
interface Expr {
  k: string;
  mx: string;
  /** かけ合わせるもの（'a'、'b'、'-'） */
  fs?: ('a' | 'b' | '-')[];
  sum?: [[Sg, 'a' | 'b'], [Sg, 'a' | 'b']];
  sq?: boolean;
  f: (a: number, b: number) => number;
}
export const EXPRS: Expr[] = [
  { k: 'ab', mx: 'ab', fs: ['a', 'b'], f: (a, b) => a * b },
  { k: 'adb', mx: 'a÷b', fs: ['a', 'b'], f: (a, b) => a / b },
  { k: 'apb', mx: 'a+b', sum: [[1, 'a'], [1, 'b']], f: (a, b) => a + b },
  { k: 'amb', mx: 'a-b', sum: [[1, 'a'], [-1, 'b']], f: (a, b) => a - b },
  { k: 'bma', mx: 'b-a', sum: [[1, 'b'], [-1, 'a']], f: (a, b) => b - a },
  { k: 'ab2', mx: 'ab^2', fs: ['a', 'b', 'b'], f: (a, b) => a * b * b },
  { k: 'a2b', mx: 'a^2b', fs: ['a', 'a', 'b'], f: (a, b) => a * a * b },
  { k: 'ma', mx: '-a', fs: ['-', 'a'], f: (a) => -a },
  { k: 'mab', mx: '-ab', fs: ['-', 'a', 'b'], f: (a, b) => -a * b },
  { k: 'mb2', mx: '-b^2', fs: ['-', 'b', 'b'], f: (_a, b) => -b * b },
];
const sgW = (s: number): string => (s > 0 ? '正の数' : '負の数');
const sgM = (s: number): string => (s > 0 ? '#a{+}' : '#e{-}');
const SGS = [
  { v: 'p', t: '＞' },
  { v: 'm', t: '＜' },
];
const rel = (s: Sg): string => (s > 0 ? '>' : '<');
/** 符号（決まらなければ 0）。big は、絶対値の大きいほう */
export function signOf(e: Expr, a: Sg, b: Sg, big: 'n' | 'a' | 'b'): number {
  if (e.fs) return e.fs.reduce((s: number, f) => s * (f === 'a' ? a : f === 'b' ? b : -1), 1);
  const [[s1, x1], [s2, x2]] = e.sum!;
  const v = (x: 'a' | 'b'): Sg => (x === 'a' ? a : b);
  const p = s1 * v(x1),
    q = s2 * v(x2);
  if (p === q) return p;
  return big === 'n' ? 0 : big === x1 ? p : q;
}
/** ためしに使う数。a と b の大きさを変えて2組 */
const trial = (a: Sg, b: Sg, big: 'n' | 'a' | 'b'): [number, number][] => (big === 'a' ? [[3 * a, 2 * b], [5 * a, b]] : big === 'b' ? [[2 * a, 3 * b], [a, 4 * b]] : [[3 * a, 2 * b], [2 * a, 5 * b]]);
const put = (e: Expr, a: number, b: number): string => {
  const P = (v: number): string => (v < 0 ? `(${v})` : String(v));
  switch (e.k) {
    case 'ab':
      return `${P(a)}×${P(b)}`;
    case 'adb':
      return `${P(a)}÷${P(b)}`;
    case 'ab2':
      return `${P(a)}×${P(b)}^2`;
    case 'a2b':
      return `${P(a)}^2×${P(b)}`;
    case 'ma':
      return `-${P(a)}`;
    case 'mab':
      return `-${P(a)}×${P(b)}`;
    case 'mb2':
      return `-${P(b)}^2`;
    default: {
      const [[, x], [s, y]] = e.sum!;
      const v = (c: 'a' | 'b'): number => (c === 'a' ? a : b);
      return `${dMx(v(x))}${s > 0 ? '+' : '-'}${P(v(y))}`;
    }
  }
};
const valS = (e: Expr, a: number, b: number): string => {
  return e.k === 'adb' ? nMx(Q(a * Math.sign(b), Math.abs(b))) : dMx(e.f(a, b));
};
const WHY_MUL: Why = why(
  'なぜ、負の数の個数で決まるの？',
  '負の数を1回かけるたびに、**符号がひっくり返る**。2回で、もとにもどる。',
  [
    { lines: [ctr('(#a{+})×(#e{-})→#e{-}'), ctr('(#e{-})×(#e{-})→#a{+}'), ctr('(#e{-})×(#e{-})×(#e{-})→#e{-}')], note: '負の数が偶数個なら ＋、奇数個なら −' },
  ],
  'わり算の符号も、かけ算と同じ決まり方をする。',
);
interface LSign {
  a: Sg;
  b: Sg;
  e: Expr;
  big: 'n' | 'a' | 'b';
}
export const lsign: Sub<LSign> = {
  kind: {
    k: 'lsign',
    name: '式の符号を決める',
    group: GL,
    sub: 'a＞0、b＜0 のときの符号',
    form: 'a {a} 0、b {b} 0\n{c}とき、{d} の符号は？',
    f: [],
    o: [
      { name: 'a の符号', items: SGS },
      { name: 'b の符号', items: [...SGS].reverse() },
      { name: '絶対値の条件', items: [{ v: 'n', t: '（絶対値の条件なし）の' }, { v: 'a', t: '絶対値は a が大きい' }, { v: 'b', t: '絶対値は b が大きい' }] },
      { name: '式', items: EXPRS.map((e) => ({ v: e.k, t: T(e.mx) })) },
    ],
    ex: [vals('lsign', [], ['p', 'm', 'n', 'ab']), vals('lsign', [], ['p', 'm', 'n', 'amb']), vals('lsign', [], ['m', 'm', 'n', 'ab2']), vals('lsign', [], ['p', 'm', 'n', 'apb']), vals('lsign', [], ['p', 'm', 'b', 'apb'])],
  },
  read: (v) => ({ a: rOpt(v, 0, ['p', 'm']) === 'p' ? 1 : -1, b: rOpt(v, 1, ['p', 'm']) === 'p' ? 1 : -1, big: rOpt(v, 2, ['n', 'a', 'b']), e: EXPRS.find((x) => x.k === rOpt(v, 3, EXPRS.map((y) => y.k)))! }),
  text: ({ a, b, e, big }) => `a${a > 0 ? '＞' : '＜'}0、b${b > 0 ? '＞' : '＜'}0${big === 'n' ? '' : `（絶対値は ${big} が大きい）`} のとき ${T(e.mx)} の符号`,
  ask: ({ a, b, e, big }) => ({ text: `$a${rel(a)}0$、$b${rel(b)}0$${big === 'n' ? ' の' : ` で、絶対値は $${big}$ のほうが大きい`}とき、次の式の値は、正の数、負の数のどちらになるかな。`, lines: [ctr(e.mx)] }),
  start: () => '文字の符号から、式の符号を考える',
  make: (t) =>
    until(() => {
      const a = t.pick(['p', 'm']),
        b = t.pick(['p', 'm', 'm']);
      if (a === 'p' && b === 'p') return null;
      const e = weigh(t, [[1.5, 'ab'], [1, 'adb'], [2, 'apb'], [2.5, 'amb'], [1.2, 'bma'], [1.5, 'ab2'], [1.5, 'a2b'], [1.2, 'ma'], [0.8, 'mab'], [0.8, 'mb2']]);
      const E = EXPRS.find((x) => x.k === e)!;
      const mixed = E.sum && signOf(E, a === 'p' ? 1 : -1, b === 'p' ? 1 : -1, 'n') === 0;
      return vals('lsign', [], [a, b, mixed && t.chance(0.6) ? t.pick(['a', 'b']) : 'n', e]);
    }),
  solve({ a, b: bb, e, big }) {
    const b = steps();
    const r = signOf(e, a, bb, big);
    const sv = (x: 'a' | 'b'): Sg => (x === 'a' ? a : bb);
    const cond = `a${rel(a)}0、b${rel(bb)}0`;
    const [t1, t2] = trial(a, bb, big);
    const ans = r === 0 ? 'これだけでは決まらない' : sgW(r);
    const known = `$a$ は${sgW(a)}、$b$ は${sgW(bb)}`;
    const useB = !e.fs || e.fs.includes('b');
    if (e.fs) {
      const names = e.fs.map((f) => (f === '-' ? '-1' : f));
      const fig = (k: number): Scene => (!k && e.k !== 'adb') ? cardsFig([{ s: e.mx, neg: null }], null, `${T(e.mx)} のカード`) : cardsFig(names.map((s, i) => ({ s, neg: k >= 2 ? (e.fs![i] === '-' ? true : sv(e.fs![i] as 'a' | 'b') < 0) : e.fs![i] === '-' ? true : null })), k >= 3 ? { s: `"${sgW(r)}"`, neg: r < 0 } : null, `${names.map(T).join('、')} のカード${k >= 2 ? `。負の数は ${e.fs!.filter((f) => f === '-' || sv(f) < 0).length} 枚` : ''}`);
      const nNeg = e.fs.filter((f) => f === '-' || sv(f) < 0).length;
      b.start([ctr(cond), ctr(e.mx)], { label: '問題', desc: `${known}。数は分からなくても、符号だけで考えられる`, goal: '式を、かけ算の形で見る', fig: fig(0) });
      const spread = e.k === 'adb' ? 'a÷b' : names.map((s) => (s === '-1' ? '(-1)' : s)).join('×');
      b.add(ctr(e.k === 'adb' ? 'a÷b' : `${e.mx}=${spread}`), {
        label: e.k === 'adb' ? 'かけ算と同じに見る' : 'かけ算にばらす',
        goal: 'いくつの数がかけられているかを見る',
        desc: e.k === 'adb' ? 'わり算の符号は、かけ算と同じきまりで決まる' : e.fs.includes('-') ? '前の − は、$-1$ をかけることと同じ' : e.mx.includes('^') ? '2乗は、同じ数を2回かけること' : `$${e.mx}$ は、$${spread}$ のこと`,
        why: e.k === 'adb' ? why('わり算の符号も、同じでいいの？', 'わり算は、**逆数のかけ算**に直せる。逆数にしても、符号は変わらない。', [{ lines: ctr('a÷b=a×[1/b]'), note: '$b$ が負の数なら、$[1/b]$ も負の数' }]) : e.fs.includes('-') ? why('「$-a$」は、負の数ではないの？', '$-a$ は「$a$** の符号を反対にした数**」。$a$ が負の数なら、$-a$ は正の数になる。', [{ lines: [ctr('a=3→-a=-3'), ctr('a=-3→-a=3')], note: '$a=-3$ なら、$-a=-(-3)=3$ で、正の数' }], '文字の前に − があるだけで、負の数と決めつけないように。') : e.mx.includes('^') ? why('2乗は、どの文字につくの？', '小さく書いた 2（指数）は、**すぐ左の文字だけ**につく。', [{ lines: ctr(e.k === 'ab2' ? 'ab^2=a×b×b' : 'a^2b=a×a×b') }], e.k === 'ab2' ? '$ab^2$ の $a$ は、2乗しない。' : undefined) : why('かけ算の × は、どこへ行ったの？', '文字の式では、**かけ算の × を省いて**書く。$ab$ は $a×b$ のこと。', [{ lines: ctr('3×a→3a、a×b→ab') }]),
        quiz: e.k === 'adb' ? [] : choose(`$${e.mx}$ を、かけ算で表すと？`, M(spread), [e.k === 'ab2' ? ['$a×a×b×b$', '2乗がつくのは、すぐ左の $b$ だけだよ'] : null, e.k === 'a2b' ? ['$a×b×b$', '2乗がついているのは、どの文字かな'] : null, e.k === 'mb2' ? ['$(-b)×(-b)$', '2乗がつくのは $b$ だけ。前の − は、かけたあとにつくよ'] : null, ['$a+b$', '文字がならんでいるのは、たし算ではないよ'], e.k === 'ma' ? ['$a×a$', '前の − は、何をかけることと同じかな'] : null]),
        fig: fig(1),
      });
      b.add(ctr(e.fs.map((f) => `(${sgM(f === '-' ? -1 : sv(f))})`).join(e.k === 'adb' ? '÷' : '×')), {
        label: '符号だけを入れる',
        goal: '1つ1つの符号を見る',
        desc: `${useB ? known : `$a$ は${sgW(a)}`}。#e{−} は ${nNeg} 個`,
        why: why('数が分からないのに、いいの？', 'かけ算の答えの**符号は、数の大きさには関係しない**。符号だけを見れば決まる。', [{ lines: [ctr(`${put(e, t1[0], t1[1])}=${valS(e, t1[0], t1[1])}`), ctr(`${put(e, t2[0], t2[1])}=${valS(e, t2[0], t2[1])}`)], note: '大きさを変えても、答えの符号は同じ' }]),
        quiz: choose('負の数は、いくつかけられている？', `$${nNeg}$ 個`, [[`$${nNeg + 1}$ 個`, '1つずつ、符号を見よう'], nNeg ? [`$${nNeg - 1}$ 個`, '同じ文字が2回かけられていることもあるよ'] : ['$2$ 個', '$0$ より大きい文字は、正の数だよ']]),
        fig: fig(2),
      });
      b.add(ctr(`"− が "${nNeg}"個"→${r > 0 ? '#a{"正の数"}' : '#e{"負の数"}'}`), {
        label: '符号を決める',
        goal: '負の数の個数で、符号を決める',
        desc: `負の数が ${nNeg} 個（${nNeg % 2 ? '奇数' : '偶数'}個）なので、答えは${sgW(r)}`,
        why: WHY_MUL,
        quiz: choose(`$${e.mx}$ の符号は？`, sgW(r), [[sgW(-r), '負の数が偶数個なら ＋、奇数個なら − だよ'], ['決まらない', 'かけ算やわり算の符号は、大きさに関係なく決まるよ']]),
        fig: fig(3),
      });
      return b.done({ answer: `$${e.mx}$ は${sgW(r)}`, check: `じっさいに $a=${t1[0]}$${useB ? `、$b=${t1[1]}$` : ''} を入れると、$${put(e, t1[0], t1[1])}=${valS(e, t1[0], t1[1])}$。たしかに${sgW(r)}`, doneGoal: '式の符号が決まった！' });
    }
    /* たし算・ひき算の形 */
    const [[s1, x1], [s2, x2]] = e.sum!;
    const p = (s1 * sv(x1)) as Sg,
      q = (s2 * sv(x2)) as Sg;
    const sizeA = big === 'a' ? 4.6 : big === 'b' ? 2.4 : 3.6,
      sizeB = big === 'b' ? 4.6 : big === 'a' ? 2.4 : 3;
    const size = (x: 'a' | 'b'): number => (x === 'a' ? sizeA : sizeB);
    const y2 = s2 > 0 ? x2 : `-${x2}`;
    const pos = (x: 'a' | 'b'): number => sv(x) * size(x);
    const e1 = p * size(x1),
      e2 = e1 + q * size(x2);
    /** ためす数を入れたときの、1本めと2本めの矢印の先 */
    const ends = ([va, vb]: [number, number]): [number, number] => {
      const v = (x: 'a' | 'b'): number => (x === 'a' ? va : vb);
      return [s1 * v(x1), s1 * v(x1) + s2 * v(x2)];
    };
    /* 点と矢印が、どの手でもぜんぶ入る広さにする */
    const L = new NLine([pos('a'), pos('b'), -pos(x2) * (s2 < 0 ? 1 : 0), e1, e2, -1.5, 1.5, ...(r ? [] : [...ends(t1), ...ends(t2)])], { rows: 2.5, below: 46, major: 1, label: (v) => (v === 0 ? '0' : null) });
    const fig = (k: number): Scene =>
      L.scene(
        [
          ...(k <= 1 ? [dotp('pa', [pos('a'), 0], { pen: a > 0 ? 'a' : 'e', r: 6 }), dotp('pb', [pos('b'), 0], { pen: bb > 0 ? 'a' : 'e', r: 6 }), L.under('ta', pos('a'), 'a', a > 0 ? 'a' : 'e'), L.under('tb', pos('b'), 'b', bb > 0 ? 'a' : 'e')] : []),
          k === 1 && s2 < 0 ? dotp('pm', [-pos(x2), 0], { pen: q > 0 ? 'a' : 'e', r: 6, hollow: true, hot: true }) : null,
          k === 1 && s2 < 0 ? txt('tm', [-pos(x2), 0.75], `-${x2}`, { pen: q > 0 ? 'a' : 'e', size: 16, bold: true }) : null,
          ...(k >= 2 ? [...L.arrow('m1', 0, e1, 0, x1, p > 0 ? 'a' : 'e'), L.drop('d1', e1, 1, 0), ...L.arrow('m2', e1, e2, 1, y2, q > 0 ? 'a' : 'e')] : []),
          ...(k >= 3 && r ? [L.drop('d2', e2, 1), dotp('ans', [e2, 0], { pen: 'c', r: 7, hot: true }), L.under('at', e2, `${e.mx}`, 'c')] : []),
          dotp('o', [0, 0], { r: 4 }),
        ],
        k <= 1 ? `数直線。a は 0 の${a > 0 ? '右' : '左'}、b は 0 の${bb > 0 ? '右' : '左'}` : `0 から ${T(x1)} の矢印（${p > 0 ? '右' : '左'}）、つづけて ${T(y2)} の矢印（${q > 0 ? '右' : '左'}）`,
      );
    /** 数を1組入れたときの図 */
    const figT = (u: [number, number]): Scene => {
      const [a1, a2] = ends(u);
      return L.scene([...L.arrow('m1', 0, a1, 0, dMx(a1), a1 > 0 ? 'a' : 'e'), L.drop('d1', a1, 1, 0), ...L.arrow('m2', a1, a2, 1, sg(a2 - a1), a2 > a1 ? 'a' : 'e'), L.drop('d2', a2, 1), dotp('ans', [a2, 0], { pen: 'c', r: 7, hot: true }), L.under('at', a2, dMx(a2), 'c'), dotp('o', [0, 0], { r: 4 })], `0 から ${T(dMx(a1))} 、つづけて ${T(sg(a2 - a1))} の矢印。着く所は ${T(dMx(a2))}`);
    };
    b.start([ctr(cond), ctr(e.mx)], { label: '問題', desc: `${known}。数直線の上の、だいたいの場所で考える`, goal: 'たし算の形で、2つの数の向きを見る', fig: fig(0) });
    if (s2 < 0)
      b.add(ctr(`${e.mx}=${x1}+(-${x2})`), {
        label: 'ひき算をたし算に直す',
        goal: 'ひく数の符号を変えて、たし算にする',
        desc: `$${x2}$ は${sgW(sv(x2))}なので、符号を変えた $-${x2}$ は${sgW(q)}`,
        why: why(`$-${x2}$ は、いつも負の数？`, `**そうとはかぎらない**。$-${x2}$ は「$${x2}$ の符号を反対にした数」。`, [{ lines: [ctr(`${x2}=2→-${x2}=-2`), ctr(`${x2}=-2→-${x2}=2`)], note: `いまは $${x2}${rel(sv(x2))}0$ だから、$-${x2}$ は${sgW(q)}` }], '見た目の − だけで、負の数と決めつけないように。'),
        quiz: choose(`$${x2}${rel(sv(x2))}0$ のとき、$-${x2}$ の符号は？`, sgW(q), [[sgW(-q), `$${x2}=${2 * sv(x2)}$ として、$-${x2}$ を考えてみよう`], ['決まらない', `$${x2}$ の符号が分かっているので、その反対も分かるよ`]]),
        fig: fig(1),
      });
    b.add(ctr(`(${sgM(p)})+(${sgM(q)})`), {
      label: '2つの向きを見る',
      goal: '同じ向きか、反対の向きかを見る',
      desc: p === q ? `どちらも${p > 0 ? '正の向き（右）' : '負の向き（左）'}。同じ向きに進む` : `$${x1}$ は${p > 0 ? '右' : '左'}へ、$${y2}$ は${q > 0 ? '右' : '左'}へ。反対の向きに進む`,
      why: why('たし算の符号は、かけ算とちがうの？', 'たし算は、数直線の上で**つづけて進む**こと。かけ算のように「負の数の個数」では決まらない。', [{ lines: [ctr('(-2)+(-3)=-5'), ctr('(-2)×(-3)=6')], note: '同じ2つの数でも、たし算とかけ算では、答えの符号がちがう' }], 'かけ算の符号のきまりを、たし算に使わないように。'),
      quiz: choose('2つの数は、どちら向き？', p === q ? `どちらも${p > 0 ? '正' : '負'}の向き` : '反対の向き', [[p === q ? '反対の向き' : 'どちらも同じ向き', '符号を、1つずつ確かめよう']]),
      fig: fig(2),
    });
    const f = (u: [number, number]): string => `${put(e, u[0], u[1])}=${valS(e, u[0], u[1])}`;
    const whyMix: Why = why('なぜ、決まらないの？', '反対の向きに進むので、**どちらの絶対値が大きいか**で、着く所が変わる。', [{ play: [figT(t1), figT(t2)], note: '長いほうの矢印の向きに、差の分だけ残る。どちらが長いかは、この条件だけでは分からない' }], '1つの例だけで決めてしまうと、まちがえる。大きさを変えて、2つ以上ためそう。');
    if (p === q)
      b.add(ctr(`${e.mx}→${r > 0 ? '#a{"正の数"}' : '#e{"負の数"}'}`), { label: '符号を決める', goal: '着く所が、0 のどちらがわかを見る', desc: `同じ向きに進むので、かならず $0$ の${r > 0 ? '右' : '左'}に着く`, why: why('大きさが分からなくても、いいの？', `どちらも${r > 0 ? '右' : '左'}へ進むなら、**どれだけ進んでも **$0$** の${r > 0 ? '右' : '左'}がわ**。`, [{ lines: [ctr(f(t1)), ctr(f(t2))], note: '数を変えても、答えの符号は同じ' }]), quiz: choose(`$${e.mx}$ の符号は？`, sgW(r), [[sgW(-r), '矢印が着く所は、$0$ のどちらがわかな'], ['決まらない', '2つの矢印は、同じ向きだよ']]), fig: fig(3) });
    else if (r)
      b.add([ctr(`${big}"の絶対値">${big === 'a' ? 'b' : 'a'}"の絶対値"`), ctr(`${e.mx}→${r > 0 ? '#a{"正の数"}' : '#e{"負の数"}'}`)], { label: '長さをくらべる', goal: '長く進んだほうの向きを見る', desc: `絶対値は $${big}$ のほうが大きい。${r > 0 ? '右' : '左'}へ進む分のほうが長い`, why: why('なぜ、絶対値の大きいほうで決まるの？', '反対の向きに進むと、打ち消し合う。**長く進んだほう**の向きに、差の分だけ残る。', [{ lines: [ctr(f(t1)), ctr(f(t2))], note: `どちらの例でも、絶対値は $${big}$ のほうが大きい。答えの符号は同じ` }]), quiz: choose(`$${e.mx}$ の符号は？`, sgW(r), [[sgW(-r), '長い矢印は、どちらの向きかな'], ['決まらない', '絶対値の大きいほうが、分かっているよ']]), fig: fig(3) });
    else {
      b.group({ label: '数を入れてみる', goal: '数を変えると、符号が変わるかを調べる', desc: '入れる数によって、正の数にも負の数にもなる', quiz: choose(`$${e.mx}$ の符号は？`, 'これだけでは決まらない', [['正の数', '絶対値の大小を変えて、もう1つ例を考えてみよう'], ['負の数', '絶対値の大小を変えて、もう1つ例を考えてみよう']]) });
      const say = (u: [number, number]): string => `$a=${u[0]}$、$b=${u[1]}$ なら、${e.f(u[0], u[1]) > 0 ? '#a{正の数}' : '#e{負の数}'}になる`;
      b.step(ctr(f(t1)), { label: '1つめの例', desc: say(t1), fig: figT(t1) });
      b.step([ctr(f(t1)), ctr(f(t2))], { label: '大きさを変えた例', desc: say(t2), why: whyMix, fig: figT(t2) });
    }
    return b.done({ answer: r ? `$${e.mx}$ は${ans}` : ans, check: r ? `じっさいに $a=${t1[0]}$、$b=${t1[1]}$ を入れると、$${f(t1)}$。たしかに${sgW(r)}` : `$${f(t1)}$、$${f(t2)}$ のように、正にも負にもなる`, doneGoal: '式の符号が分かった！' });
  },
};

/* ---- lpick：いつも正（負）になる式をえらぶ ---- */

interface LPick {
  a: Sg;
  b: Sg;
  w: Sg;
}
const PK = ['ab', 'adb', 'apb', 'amb'].map((k) => EXPRS.find((e) => e.k === k)!);
const word3 = (s: number): string => (s > 0 ? '正' : s < 0 ? '負' : '決まらない');
export const lpick: Sub<LPick> = {
  kind: {
    k: 'lpick',
    name: 'いつも正になる式',
    group: GL,
    sub: '4つの式からえらぶ',
    form: 'a {a} 0、b {b} 0 のとき、\nab、a÷b、a+b、a−b の中で、\nいつも{c}になる式',
    f: [],
    o: [{ name: 'a の符号', items: SGS }, { name: 'b の符号', items: SGS }, { name: '符号', items: [{ v: 'p', t: '正の数' }, { v: 'm', t: '負の数' }] }],
    ex: [vals('lpick', [], ['p', 'm', 'p']), vals('lpick', [], ['m', 'm', 'p']), vals('lpick', [], ['m', 'p', 'm'])],
  },
  read(v) {
    const g = (i: number): Sg => (rOpt(v, i, ['p', 'm']) === 'p' ? 1 : -1);
    return { a: g(0), b: g(1), w: g(2) };
  },
  text: ({ a, b, w }) => `a${a > 0 ? '＞' : '＜'}0、b${b > 0 ? '＞' : '＜'}0 のとき、いつも${sgW(w)}になる式`,
  ask: ({ a, b, w }) => ({ text: `$a${rel(a)}0$、$b${rel(b)}0$ のとき、次の式の中で、値が**いつも${sgW(w)}**になるものを、すべてえらぼう。`, lines: [ctr('ab、a÷b、a+b、a-b')] }),
  start: () => '4つの式の符号を、1つずつ調べる',
  make: (t) => vals('lpick', [], t.pick([['p', 'm', 'p'], ['p', 'm', 'm'], ['m', 'm', 'p'], ['m', 'm', 'm'], ['m', 'p', 'm'], ['m', 'p', 'p']])),
  solve({ a, b: bb, w }) {
    const b = steps();
    const rs = PK.map((e) => signOf(e, a, bb, 'n'));
    const [t1, t2] = trial(a, bb, 'n');
    const fig = (k: number, pick = false): Scene => {
      const rows = PK.map((e, i) => {
        const on = i < k,
          hit = pick && rs[i] === w;
        const pen: Pen = rs[i] > 0 ? 'a' : rs[i] < 0 ? 'e' : 'g';
        const f = (u: [number, number]): string => `${put(e, u[0], u[1])}=${valS(e, u[0], u[1])}`;
        const fl = hit ? { fill: 'c' as Pen } : {};
        return [{ v: e.mx, bold: true, ...fl }, on ? { v: f(t1), ...fl } : null, on ? { v: `"${word3(rs[i])}"`, pen, bold: true, ...fl } : null];
      });
      const t = table('t', [['式', `a=${t1[0]}、b=${t1[1]}`, '符号'], ...rows], { head: 'row', rowH: 33, size: 15, cols: [1, 2.2, 1.5] });
      return paper(t.els, t.h, `4つの式の符号を調べる表。${PK.slice(0, k).map((e, i) => `${T(e.mx)} は${word3(rs[i])}`).join('、')}`);
    };
    b.start(ctr(`a${rel(a)}0、b${rel(bb)}0`), { label: '問題', desc: `$a$ は${sgW(a)}、$b$ は${sgW(bb)}。4つの式を、順に調べて表にする`, goal: 'まず、かけ算とわり算の符号を調べる', fig: fig(0) });
    b.add([ctr(`ab→(${sgM(a)})×(${sgM(bb)})→${sgM(rs[0])}`), ctr(`a÷b→(${sgM(a)})÷(${sgM(bb)})→${sgM(rs[1])}`)], { label: '積と商の符号を見る', goal: 'かけ算とわり算の符号を決める', desc: `2つの符号が${a === bb ? '同じなので、積も商も正' : 'ちがうので、積も商も負'}`, why: WHY_MUL, quiz: choose('$ab$ の符号は？', sgW(rs[0]), [[sgW(-rs[0]), '負の数が、いくつかけられているかを数えよう'], ['決まらない', 'かけ算の符号は、大きさに関係なく決まるよ']]), fig: fig(2) });
    const [ps, ms] = [rs[2], rs[3]];
    const undec = ps === 0 ? 'a+b' : 'a-b',
      ui = ps === 0 ? 2 : 3;
    const g = (i: number, u: [number, number]): string => `${put(PK[i], u[0], u[1])}=${valS(PK[i], u[0], u[1])}`;
    b.group({ label: '和と差の符号を見る', goal: '数直線で、着く向きを考える', desc: `$${ps === 0 ? 'a-b' : 'a+b'}$ は${sgW(ps || ms)}に決まる。$${undec}$ は、大きさによって変わる`, quiz: choose(`$${undec}$ の符号は？`, '決まらない', [['正', `$a=${t1[0]}$、$b=${t1[1]}$ と $a=${t2[0]}$、$b=${t2[1]}$ の、両方でためしてみよう`], ['負', `$a=${t1[0]}$、$b=${t1[1]}$ と $a=${t2[0]}$、$b=${t2[1]}$ の、両方でためしてみよう`]]) });
    const sumRow = (i: number): Line[] => {
      const r = rs[i];
      const q = (i === 2 ? bb : -bb) as Sg;
      return r ? [ctr(`${PK[i].mx}→(${sgM(a)})+(${sgM(q)})→${sgM(r)}`)] : [ctr(g(i, t1)), ctr(g(i, t2))];
    };
    b.step(sumRow(2), { label: 'a＋b を調べる', desc: ps ? `どちらも${ps > 0 ? '右' : '左'}へ進むので、${sgW(ps)}` : '反対の向きに進むので、絶対値の大きさによって、正にも負にもなる', why: why('たし算の符号は、いつ決まるの？', '2つの数が**同じ符号なら決まる**。ちがう符号なら、絶対値の大きいほうで変わる。', [{ lines: ui === 2 ? [ctr(g(2, t1)), ctr(g(2, t2))] : [ctr(g(2, t1)), ctr(g(2, t2))], note: ps ? 'どちらの例でも、同じ符号になる' : '例によって、符号がちがう' }], '1つの例だけで決めないように。'), fig: fig(3) });
    b.step(sumRow(3), { label: 'a−b を調べる', desc: ms ? `$a-b=a+(-b)$。$-b$ は${sgW(-bb)}なので、同じ向き。${sgW(ms)}になる` : `$a-b=a+(-b)$。$-b$ は${sgW(-bb)}なので、反対の向き。大きさによって変わる`, why: why('$a-b$ は、いつも同じ考え方でいい？', '$a+(-b)$** に直してから**考える。$-b$ は、$b$ の符号を反対にした数。', [{ lines: [ctr(g(3, t1)), ctr(g(3, t2))], note: ms ? 'どちらの例でも、同じ符号になる' : '例によって、符号がちがう' }], '「$a$ も $b$ も負なら $a-b$ も負」とは、かぎらない。'), fig: fig(4) });
    const hit = PK.filter((_, i) => rs[i] === w);
    const list = (es: readonly Expr[]): string => (es.length ? listT(es.map((e) => e.mx)) : 'ない');
    b.add(ctr(hit.length ? hit.map((e) => `#c{${e.mx}}`).join('、') : '#c{"ない"}'), { label: 'あてはまる式をえらぶ', goal: `「いつも${w > 0 ? '正' : '負'}」の式をえらぶ`, desc: hit.length ? `表の符号が「${word3(w)}」になっている式をえらぶ` : `「いつも${sgW(w)}」になる式は、この中にはない`, quiz: choose(`いつも${sgW(w)}になるのは？`, list(hit), [[list(PK.filter((_, i) => rs[i] === w || rs[i] === 0)), `$${undec}$ は、いつもそうなるかな`], [list(PK.filter((_, i) => rs[i] === -w)), 'どちらの符号をさがしているかな'], [list(hit.slice(0, 1)), 'ほかにもないかな'], [list(PK), '符号が決まらない式もあったね']]), why: why('「いつも」と言えるのは、どんなとき？', 'どんな数を入れても、**符号が変わらない**とき。', [{ text: `$${undec}$ は、入れる数で符号が変わる。だから、「いつも正」にも「いつも負」にも入らない。` }]), fig: fig(4, true) });
    return b.done({ answer: list(hit), check: `$a=${t2[0]}$、$b=${t2[1]}$ でもためすと、順に ${listT(PK.map((e) => valS(e, t2[0], t2[1])))}（$ab$、$a÷b$、$a+b$、$a-b$）。${hit.length ? 'えらんだ式の符号は変わらない' : 'さがしている符号に決まる式はない'}`, doneGoal: 'あてはまる式がえらべた！' });
  },
};

/* ---- lback：条件から a、b の符号を決める ---- */

type C2 = 'agb' | 'alb' | 'sp' | 'sm';
const C2M: Record<C2, string> = { agb: 'a>b', alb: 'a<b', sp: 'a+b>0', sm: 'a+b<0' };
export const lback: Sub<{ pr: Sg; c: C2 }> = {
  kind: {
    k: 'lback',
    name: '条件から符号を決める',
    group: GL,
    sub: 'ab＜0、a＜b のときの a と b',
    form: 'ab {a} 0、{b} のとき、\na と b の符号は？',
    f: [],
    o: [{ name: 'ab の符号', items: [...SGS].reverse() }, { name: 'もう1つの条件', items: [{ v: 'alb', t: 'a＜b' }, { v: 'agb', t: 'a＞b' }, { v: 'sp', t: 'a+b＞0' }, { v: 'sm', t: 'a+b＜0' }] }],
    ex: [vals('lback', [], ['m', 'alb']), vals('lback', [], ['m', 'agb']), vals('lback', [], ['p', 'sm'])],
  },
  read: (v) => ({ pr: rOpt(v, 0, ['p', 'm']) === 'p' ? 1 : -1, c: rOpt(v, 1, ['alb', 'agb', 'sp', 'sm']) }),
  text: ({ pr, c }) => `ab${pr > 0 ? '＞' : '＜'}0、${T(C2M[c])} のときの a、b の符号`,
  ask: ({ pr, c }) => ({ text: `$ab${rel(pr)}0$、$${C2M[c]}$ のとき、$a$ と $b$ の符号を、それぞれ答えよう。` }),
  start: () => '積の符号から、2通りにしぼる',
  make: (t) => vals('lback', [], t.pick([['m', 'alb'], ['m', 'agb'], ['p', 'sp'], ['p', 'sm']])),
  solve({ pr, c }) {
    const b = steps();
    const cs: [Sg, Sg][] = pr > 0 ? [[1, 1], [-1, -1]] : [[1, -1], [-1, 1]];
    /** 条件2に、いつも合う 1／合わない −1／どちらもある 0 */
    const fit = ([x, y]: [Sg, Sg]): number => {
      const ts = [[3, 2], [2, 5]].map(([p, q]) => [p * x, q * y]);
      const ok = ts.map(([p, q]) => (c === 'agb' ? p > q : c === 'alb' ? p < q : c === 'sp' ? p + q > 0 : p + q < 0));
      return ok.every((o) => o) ? 1 : ok.some((o) => o) ? 0 : -1;
    };
    const fs = cs.map(fit);
    const hit = fs.findIndex((f) => f === 1);
    const w = ([x, y]: [Sg, Sg]): string => `$a$ は${x > 0 ? '正' : '負'}、$b$ は${y > 0 ? '正' : '負'}`;
    const cm = ([x, y]: [Sg, Sg]): string => `a${rel(x)}0、b${rel(y)}0`;
    const fig = (k: number): Scene => {
      const rows = cs.map((s, i) => {
        const fl = k >= 2 && i === hit ? { fill: 'c' as Pen } : {};
        return [{ v: k >= 1 ? `"${i + 1}通りめ"` : '', ...fl }, k >= 1 ? { v: `a"が"${sgM(s[0])}、b"が"${sgM(s[1])}`, bold: true, ...fl } : null, k >= 2 ? { v: fs[i] === 1 ? '"合う"' : fs[i] < 0 ? '"合わない"' : '"場合による"', pen: (fs[i] === 1 ? 'c' : 'g') as Pen, bold: true, ...fl } : null];
      });
      const t = table('t', [['', `ab${rel(pr)}0"から"`, C2M[c]], ...rows], { head: 'row', rowH: 38, size: 15, cols: [1.1, 2, 1.5] });
      return paper(t.els, t.h, `a と b の符号の表。${k >= 1 ? cs.map((s, i) => `${i + 1}通りめ ${s[0] > 0 ? 'a は正' : 'a は負'}、${s[1] > 0 ? 'b は正' : 'b は負'}`).join('。') : 'まだ空'}`);
    };
    b.start(ctr(`ab${rel(pr)}0、${C2M[c]}`), { label: '問題', desc: '2つの条件を、1つずつ使ってしぼっていく', goal: '積の符号から、考えられる場合を出す', fig: fig(0) });
    b.add([ctr(`"①"${cm(cs[0])}`), ctr(`"②"${cm(cs[1])}`)], { label: '積の符号でしぼる', goal: 'ab の符号から、2通りにしぼる', desc: pr > 0 ? '積が正なので、$a$ と $b$ は**同じ符号**' : '積が負なので、$a$ と $b$ は**ちがう符号**', why: why('なぜ、2通りになるの？', pr > 0 ? '積が正になるのは、**正 × 正** か **負 × 負** のとき。' : '積が負になるのは、**正 × 負** か **負 × 正** のとき。', [{ lines: pr > 0 ? [ctr('(#a{+})×(#a{+})→#a{+}'), ctr('(#e{-})×(#e{-})→#a{+}')] : [ctr('(#a{+})×(#e{-})→#e{-}'), ctr('(#e{-})×(#a{+})→#e{-}')] }], pr > 0 ? '「積が正だから、どちらも正」と決めつけない。どちらも負のときもある。' : undefined), quiz: choose(`$ab${rel(pr)}0$ から、何が分かる？`, pr > 0 ? '$a$ と $b$ は同じ符号' : '$a$ と $b$ はちがう符号', [[pr > 0 ? '$a$ と $b$ はちがう符号' : '$a$ と $b$ は同じ符号', `積が${pr > 0 ? '正' : '負'}になる、かけ算の例を考えよう`], [pr > 0 ? '$a$ も $b$ も正' : '$a$ も $b$ も負', pr > 0 ? '負の数どうしの積は、どうなるかな' : '負の数どうしの積は、どうなるかな']]), fig: fig(1) });
    const reason = hit >= 0 ? (c === 'agb' || c === 'alb' ? '正の数は、いつも負の数より大きい' : `同じ符号の和は、その符号と同じになる`) : c === 'agb' || c === 'alb' ? '同じ符号どうしの大小は、絶対値によって変わる' : 'ちがう符号の和は、絶対値の大きいほうの符号になる';
    if (hit >= 0)
      b.add(ctr(`#c{${cm(cs[hit])}}`), { label: 'もう1つの条件でしぼる', goal: `${T(C2M[c])} に合うほうをえらぶ`, desc: `${reason}。$${C2M[c]}$ に合うのは、${w(cs[hit])}のとき`, why: why('どうやって、1つに決めたの？', reason + '。', [{ lines: cs.map(([x, y]) => ctr(`a=${3 * x}、b=${2 * y}→${c === 'agb' || c === 'alb' ? `${3 * x}${3 * x > 2 * y ? '>' : '<'}${2 * y}` : `a+b=${3 * x + 2 * y}`}`)), note: `$${C2M[c]}$ に合うのは、${hit ? '下' : '上'}のほうだけ` }]), quiz: choose(`$${C2M[c]}$ に合うのは、どっち？`, w(cs[hit]), [[w(cs[1 - hit]), 'じっさいに数を入れて、たしかめよう'], ['どちらも合う', '1つずつ、数を入れてみよう']]), fig: fig(2) });
    else
      b.add([ctr(`"①も②も、ありうる"`)], { label: 'もう1つの条件を見る', goal: `${T(C2M[c])} に合うかを調べる`, desc: `${reason}。だから、1つには決まらない`, why: why('なぜ、決まらないの？', reason + '。', [{ lines: cs.map(([x, y]) => { const u = [[3 * x, 2 * y], [2 * x, 5 * y]].find(([p, q]) => (c === 'agb' ? p > q : c === 'alb' ? p < q : c === 'sp' ? p + q > 0 : p + q < 0))!; return ctr(`a=${u[0]}、b=${u[1]}→${c === 'agb' || c === 'alb' ? `${u[0]}${u[0] > u[1] ? '>' : '<'}${u[1]}` : `a+b=${u[0] + u[1]}`}`); }), note: 'どちらの場合にも、条件に合う例がある' }]), quiz: choose('符号は、1つに決まる？', '決まらない', [['①に決まる', '②に合う例がないか、数を入れてさがそう'], ['②に決まる', '①に合う例がないか、数を入れてさがそう']]), fig: fig(2) });
    return b.done({ answer: hit >= 0 ? w(cs[hit]) : `これだけでは決まらない`, check: hit >= 0 ? `$a=${3 * cs[hit][0]}$、$b=${2 * cs[hit][1]}$ とすると、$ab=${6 * pr}$ で $ab${rel(pr)}0$、$${C2M[c]}$ にも合う` : 'どちらの場合にも、2つの条件に合う数が見つかる', doneGoal: hit >= 0 ? '符号が1つに決まった！' : '調べ終わった！' });
  },
};

/* ================ 一の位の規則性 ================ */

export const cyc: Sub<{ n: number; k: number }> = {
  kind: {
    k: 'cyc',
    name: '一の位のきまり',
    group: GR,
    sub: '同じ数を何回もかけた数',
    form: '{0} を {1} 回かけた数の、一の位',
    f: [{ name: 'かける数', ops: '', size: 's' }, { name: '回数', ops: '', size: 's' }],
    ex: [vals('cyc', [3, 50]), vals('cyc', [7, 100]), vals('cyc', [2, 23]), vals('cyc', [14, 35])],
    note: '3 を 4 回かけた数は、3×3×3×3 のこと',
  },
  read: (v) => ({ n: rN(v.f[0], 'かける数', { int: true, min: 2, max: 999 }).v, k: rN(v.f[1], '回数', { int: true, min: 2, max: 100000 }).v }),
  text: ({ n, k }) => `${n} を ${k} 回かけた数の一の位`,
  ask: ({ n, k }) => ({ text: `$${n}^2=${n * n}$、$${n}^3=${n * n * n}$、… のように、$${n}$ を何回もかけていく。$${n}$ を $${k}$ 回かけた数 $${n}^{${k}}$ の、一の位の数を求めよう。` }),
  start: () => '一の位だけを見て、きまりを見つける',
  make: (t) => vals('cyc', [t.pick([2, 3, 3, 7, 7, 8, 4, 9, 12, 13, 17]), t.ri(15, 100)]),
  solve({ n, k }) {
    const b = steps();
    const d = n % 10;
    const ds = [d];
    while (ds.length < 5 && (ds[ds.length - 1] * d) % 10 !== d) ds.push((ds[ds.length - 1] * d) % 10);
    const L = ds.length,
      r = k % L,
      pos = r === 0 ? L - 1 : r - 1,
      ans = ds[pos];
    const times = (i: number): string => `"${i + 1}回、${i + 1 + L}回…"`;
    const seen = (m: number): string => ds.slice(0, m).map((x, i) => `${i + 1}回で ${x}`).join('、');
    const F = (o: Parameters<typeof ringFig>[1], a: string): Scene => ringFig(ds, o, a);
    const seq = (m: number): string => Array.from({ length: m }, (_, i) => String(ds[i % L])).join('→');
    b.start(ctr(`${n}^{${k}}"の一の位"`), { label: '問題', desc: `$${k}$ 回もかけると、とても大きな数になる。**一の位だけ**を調べよう`, goal: '一の位が、どう変わるかを調べる', fig: F({ shown: 1, times: ['"1回"'] }, `一の位は、1回で ${d}`) });
    b.group({
      label: '一の位だけをかける',
      goal: `一の位に ${d} をかけて、次の一の位を出す`,
      desc: `次の一の位は、「いまの一の位 × ${d}」の一の位`,
      quiz: choose(`2回かけた数の、一の位は？`, M(String((d * d) % 10)), [[M(String((d * 2) % 10)), `$${d}×2$ ではなくて、$${d}×${d}$ だよ`], d * d >= 10 ? [M(String(Math.floor((d * d) / 10))), '十の位ではなくて、一の位を見よう'] : null, [M(String((d * d + 1) % 10)), `$${d}×${d}$ を計算してみよう`]]),
    });
    for (let i = 1; i <= L; i++) {
      const p = ds[i - 1] * d,
        now = p % 10;
      const back = i === L;
      b.step(ctr(`${ds[i - 1]}×${d}=${p >= 10 ? `${Math.floor(p / 10)}!{#d{${now}}}` : `!{#d{${now}}}`}`), {
        label: `${i + 1}回めの一の位`,
        desc: back ? `$${now}$ にもどった！ ここから、同じならび方がくり返す` : `${i + 1}回かけた数の一の位は $${now}$`,
        fig: F({ shown: back ? L + 1 : i + 1, times: ds.map((_, j) => (back ? times(j) : `"${j + 1}回"`)), ...(back ? {} : { hot: i }) }, back ? `一の位が ${seq(L)} とくり返す輪` : `一の位は、${seen(i + 1)}`),
        ...(i === 1 ? { why: why('なぜ、一の位だけでいいの？', '十の位から上の数に何をかけても、答えは10の倍数。**一の位には、えいきょうしない**。', [{ lines: ctr(`2${d}×${d}=20×${d}+${d}×${d}`), note: `$20×${d}=${20 * d}$ の一の位は $0$。一の位を決めるのは $${d}×${d}$ だけ` }]) } : back && L > 1 ? { why: why('なぜ、かならずくり返すの？', `同じ一の位にもどれば、**次にかける数も同じ**。だから、同じ順番がまた始まる。`, [{ lines: ctr(`${seq(L * 2 > 6 ? L + 2 : L * 2)}→…`), note: '一の位は $0$ から $9$ までしかないので、いつか同じ数が出てくる' }]) } : {}),
      });
    }
    const Fh = (hot?: number): Scene => F({ shown: L + 1, times: ds.map((_, j) => times(j)), ...(hot !== undefined ? { hot } : {}), ...(L > 1 ? { mid: `"${L}回で1周"` } : {}) }, `一の位が ${seq(L)} とくり返す輪${hot !== undefined ? `。${ds[hot]} を光らせている` : ''}`);
    if (L === 1) {
      b.add(ctr(`"いつも"#c{${d}}`), { label: 'きまりを見つける', goal: '一の位の変わり方を、ことばにする', desc: `何回かけても、一の位は $${d}$ のまま`, why: why('ずっと変わらないのは、なぜ？', `$${d}×${d}=${d * d}$ の一の位が、また $${d}$ になるから。`, [{ text: `一の位が $0$、$1$、$5$、$6$ の数は、何回かけても、一の位が変わらない。` }]), quiz: choose(`$${k}$ 回かけると、一の位は？`, M(String(d)), [['$0$', `$${d}×${d}$ の一の位を見よう`], [M(String((d * k) % 10 === d ? (d + 1) % 10 : (d * k) % 10)), 'かけ算をくり返すんだよ。回数をかけるのではないよ']]), fig: Fh(0) });
      return b.done({ answer: M(String(d)), check: `$${n}^2=${n * n}$、$${n}^3=${n ** 3}$。どれも、一の位は $${d}$`, doneGoal: '一の位が分かった！' });
    }
    const q = Math.floor(k / L);
    b.add(ctr(`${k}÷${L}=${q}${r ? `"あまり"#d{${r}}` : `"（わりきれる）"`}`), {
      label: `${L}つごとに分ける`,
      goal: 'くり返しの、何番めになるかを調べる',
      desc: `${L}つで1周するので、回数を ${L} でわる。${r ? `あまりは ${r}` : 'わりきれる'}`,
      why: why('なぜ、わり算をするの？', `${L}回かけるたびに、輪を**ちょうど1周**して、もとにもどるから。`, [{ text: `$${k}$ 回は、輪を ${q} 周して、${r ? `そこからさらに ${r} つ進んだ所。` : 'ぴったり終わった所。'}` }]),
      quiz: choose(`$${k}$ 回めを調べるには、どうする？`, `$${k}÷${L}$ のあまりを見る`, [[`$${k}÷10$ のあまりを見る`, `一の位は、いくつごとにくり返していたかな`], [`$${d}×${k}$ を計算する`, `$${d}$ を ${k} 回**かける**のと、$${d}$ に ${k} をかけるのは、ちがうよ`], L === 4 ? [`$${k}÷5$ のあまりを見る`, 'もどった数は、次の1周のはじまり。1周に入れて数えないよ'] : null]),
      fig: Fh(),
    });
    b.add(ctr(r ? `"あまり"${r}→"${r}番め"→#c{${ans}}` : `"わりきれる"→"さいごの"${L}"番め"→#c{${ans}}`), {
      label: '何番めかを見る',
      goal: 'あまりから、一の位を読む',
      desc: r ? `あまりが ${r} なので、くり返しの ${r} 番め。一の位は $${ans}$` : `わりきれるので、1周のさいごの ${L} 番め。一の位は $${ans}$`,
      why: why(r ? 'あまりと番号は、なぜ同じ？' : 'わりきれるときは、どこ？', r ? `1回めが1番め。${L} の倍数の回で1周が終わるので、**あまりがそのまま、次の周の何番めか**を表す。` : `${L}回めで、1周が終わる。だから **${L} の倍数の回は、いつも1周のさいご**。`, [{ fig: Fh(pos), note: `$${k}$ 回めは、緑の所` }], r ? undefined : 'あまりが $0$ のとき、「はじめの数」と答えないように。'),
      quiz: choose('一の位の数は、どれ？', M(String(ans)), [r === 0 ? [M(String(ds[0])), `わりきれるときは、1周のさいごだよ`] : null, [M(String(ds[(pos + 1) % L])), 'くり返しの何番めか、輪で数えてみよう'], [M(String(ds[(pos + L - 1) % L])), 'くり返しの何番めか、輪で数えてみよう'], [M(String(r)), 'それは、あまりの数だよ。その番号の一の位を答えよう']]),
      fig: Fh(pos),
    });
    const sm = r || L,
      small = Math.pow(n, sm);
    return b.done({ answer: M(String(ans)), check: `小さい回数で確かめると、$${n}^{${sm}}=${small}$ の一の位は $${small % 10}$。$${k}$ 回めも、輪の同じ場所になる`, doneGoal: '一の位が分かった！' });
  },
};
