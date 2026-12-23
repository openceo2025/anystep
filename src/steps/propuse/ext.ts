/* 比例・反比例の、少しすすんだ関係。
 *   shift … y−2 が x＋1 に比例（反比例）する：かたまりを、1つの文字と同じに見る
 *   chain … y が x に比例し、z が y に反比例する、のような、つながった関係 */
import { qadd, qdiv, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt, paper, PW, table, type Cell } from '../../figure/chart.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Kind } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { pMx, sMx } from '../../math/num.ts';
import { F, T, num, type Mod } from './base.ts';
import { hy, pr } from './cross.ts';

const num1 = (name: string): Kind['f'][number] => ({ name, keys: ['frac'], ops: '-.', size: 's' });
const rd = (v: Vals, i: number, k: Kind, nz = false): Rat => {
  const q = rNum(v.f[i], k.f[i].name, { min: -200, max: 200, ...(nz ? { nz: true } : {}) });
  if (q.d > 20) throw new UserError(`${k.f[i].name}の分母が大きすぎます。20 までの数にしてください`);
  return q;
};
const simple = (...qs: Rat[]): void => {
  for (const q of qs) if (Math.abs(num(q)) > 2000 || q.d > 200) throw new UserError('答えが、こみいった数になります。もう少し小さい、きりのよい数にしてください');
};

/* ---- shift ---- */
interface Shift {
  k: 'shift';
  /** y−p、x＋q */
  p: Rat;
  q: Rat;
  inv: boolean;
  x0: Rat;
  y0: Rat;
  x1: Rat;
}
const box = (c: string, q: Rat): string => (q.n ? `${c}${sMx(q)}` : c);
const shiftK: Kind = {
  k: 'shift',
  name: 'y−2 が x＋1 に比例',
  group: 'すすんだ関係',
  sub: 'かたまりの比例・反比例',
  form: 'y－{0} が x＋{1} に{a}し、\nx＝{2} のとき y＝{3}。\nx＝{4} のときの y は？',
  f: [num1('y からひく数'), num1('x にたす数'), num1('分かっている組の x'), num1('分かっている組の y'), num1('知りたい所の x')],
  o: [{ name: '関係', items: [{ v: 'p', t: '比例' }, { v: 'h', t: '反比例' }] }],
  ex: [vals('shift', [2, 1, 2, 11, 4], ['p']), vals('shift', [0, '-1', 3, 6, 5], ['h']), vals('shift', ['-3', '-2', 5, 3, '-1'], ['p'])],
  note: '$y$ がそのままなら、1つめは $0$。$x-1$ のときは、2つめに $-1$ を入れる',
};
const shiftM: Mod<Shift> = {
  kind: shiftK,
  read(v) {
    const [p, q, x0, y0, x1] = [0, 1, 2, 3, 4].map((i) => rd(v, i, shiftK)),
      inv = rOpt(v, 0, ['p', 'h'] as const) === 'h',
      X = qadd(x0, q),
      Y = qsub(y0, p);
    if (!X.n) throw new UserError(`x＝${T(F(x0))} のとき、x の式が 0 になります。比例定数が決まらないので、x の値を変えてください`);
    if (!Y.n) throw new UserError(`y＝${T(F(y0))} のとき、y の式が 0 になります。比例定数が 0 になるので、y の値を変えてください`);
    if (inv && !qadd(x1, q).n) throw new UserError(`x＝${T(F(x1))} だと、0 でわることになります。知りたい所の x を変えてください`);
    const a = inv ? qmul(X, Y) : qdiv(Y, X),
      X1 = qadd(x1, q);
    simple(a, inv ? qdiv(a, X1) : qmul(a, X1));
    return { k: 'shift', p, q, inv, x0, y0, x1 };
  },
  text: (s) => `${T(box('y', qneg(s.p)))} が ${T(box('x', s.q))} に${s.inv ? '反比例' : '比例'}、x＝${T(F(s.x0))} のとき y＝${T(F(s.y0))}`,
  ask: (s) => ({ text: `$${box('y', qneg(s.p))}$ は $${box('x', s.q)}$ に${s.inv ? '反比例' : '比例'}し、$x=${F(s.x0)}$ のとき $y=${F(s.y0)}$ である。${s.inv ? '' : '$y$ を $x$ の式で表そう。また、'}$x=${F(s.x1)}$ のときの $y$ の値を求めよう。` }),
  start: (s) => (s.inv ? `$x=${F(s.x1)}$ のときの $y$ の値を求める` : '$y$ を $x$ の式で表す'),
  solve(s) {
    const { p, q, inv, x0, y0, x1 } = s,
      b = steps(),
      YB = box('y', qneg(p)),
      XB = box('x', q),
      X0 = qadd(x0, q),
      Y0 = qsub(y0, p),
      a = inv ? qmul(X0, Y0) : qdiv(Y0, X0),
      X1 = qadd(x1, q),
      Y1 = inv ? qdiv(a, X1) : qmul(a, X1),
      y1 = qadd(Y1, p),
      as = F(a),
      par = (m: string, z: Rat): string => (z.n ? `(${m})` : m);
    /* 表：x → かたまり → かたまり → y。lv は、どこまで見せるか */
    const fig = (lv: number, alt: string): Scene => {
      const C = (v: string, on: boolean, pen: 'b' | 'c' | 'k', hot = false): Cell => (on ? { v, pen, bold: true, ...(hot ? { hot: true } : {}) } : { v: '"？"', pen: 'g' });
      const rows: (string | Cell)[][] = [[{ v: 'x' }, C(F(x0), true, 'k'), C(F(x1), true, 'k')]];
      if (q.n) rows.push([{ v: XB, pen: 'b', fill: 'b' }, C(F(X0), lv >= 2, 'b'), C(F(X1), lv >= 4, 'b', lv === 4)]);
      if (p.n) rows.push([{ v: YB, pen: 'c', fill: 'c' }, C(F(Y0), lv >= 2, 'c'), C(F(Y1), lv >= 5, 'c', lv === 5)]);
      rows.push([{ v: 'y' }, C(F(y0), true, 'k'), C(F(y1), lv >= 6, 'k', lv === 6)]);
      const t = table('t', rows, { head: 'col', rowH: 32, w: 250, x: 38, y: 34, cols: [1.3, 1, 1] });
      const g = lv >= 3 ? (inv ? `${par(XB, q)}×${par(YB, p)}=${as}` : `${YB}=${a.n === 1 && a.d === 1 ? '' : as}${par(XB, q)}`) : inv ? '"かたまりどうしの積が一定"' : '"かたまりどうしの商が一定"';
      return paper([txt('g', at(PW / 2, 14), g, { size: 15, bold: true, pen: 'd' }), ...t.els], 34 + 32 * 4 + 6, alt);
    };
    const form = inv ? `${YB}=[a/${XB}]` : `${YB}=a${par(XB, q)}`;
    /* 色がついているのは、かたまりの行だけ。x や y がそのままのときは、行の名前で言う */
    const rowX = q.n ? 'だいだいの行' : '$x$ の行',
      rowY = p.n ? '緑の行' : '$y$ の行';
    b.start(say(`$#c{${YB}}$ は $#b{${XB}}$ に**${inv ? '反比例' : '比例'}**する`), { label: '関係を読む', goal: shiftM.start(s), desc: p.n && q.n ? `$${YB}$ と $${XB}$ を、それぞれ**1つのかたまり**と見る` : p.n ? `$${YB}$ を**1つのかたまり**と見る` : q.n ? `$${XB}$ を**1つのかたまり**と見る` : `$x$ と $y$ の関係を、式にしていく`, fig: fig(1, 'x と y と、2つのかたまりの表') });
    const plain = inv ? 'y=[a/x]' : 'y=ax';
    b.add(eq(`#c{${YB}}`, inv ? `[#d{a}/#b{${XB}}]` : `#d{a}#b{${par(XB, q)}}`), {
      label: 'かたまりで式をおく',
      goal: `$${plain}$ と同じ形に、式をおく`,
      desc: p.n && q.n ? `$${plain}$ の $y$ の所に $${YB}$、$x$ の所に $${XB}$ を入れる` : p.n ? `$${plain}$ の $y$ の所に、$${YB}$ を入れる` : q.n ? `$${plain}$ の $x$ の所に、$${XB}$ を入れる` : `$${plain}$ の形で書ける`,
      fresh: true,
      quiz: chooseVal('この関係を表す式は？', `$${form}$`, [
        p.n !== 0 && [inv ? `$y=[a/${XB}]$` : `$y=a${par(XB, q)}$`, `比例するのは $y$ ではなく、$${YB}$ だよ`.replace('比例', inv ? '反比例' : '比例')],
        q.n !== 0 && [inv ? `$${YB}=[a/x]$` : `$${YB}=ax$`, `$x$ ではなく、$${XB}$ に${inv ? '反比例' : '比例'}しているよ`],
        [inv ? `$${YB}=a${par(XB, q)}$` : `$${YB}=[a/${XB}]$`, inv ? 'それは、比例の形だよ' : 'それは、反比例の形だよ'],
        !p.n && !q.n ? [`$y=x+a$`, 'たし算の関係ではないよ'] : null,
      ]),
      why: why('なぜ、そのまま入れていいの？', `「○ は □ に${inv ? '反比例' : '比例'}する」は、いつも $${inv ? '"○"=[a/"□"]' : '"○"=a×"□"'}$ の形。○や□が、**式のかたまりでも同じ**。`, [{ lines: [ctr(inv ? '#c{"○"}=[a/#b{"□"}]' : '#c{"○"}=a×#b{"□"}'), eq(`#c{${YB}}`, inv ? `[a/#b{${XB}}]` : `a×#b{${par(XB, q)}}`)], note: `○が $${YB}$、□が $${XB}$` }], p.n ? '左辺を $y$ だけにしてしまうのが、よくあるまちがい。左辺もかたまりのまま書こう。' : '$x$ だけにしてしまうのが、よくあるまちがい。かたまりのまま書こう。'),
    });
    b.group({
      label: '比例定数を求める',
      goal: `$x=${F(x0)}$、$y=${F(y0)}$ を入れて、$a$ を求める`,
      desc: inv ? `$a=${F(X0)}×${pMx(Y0)}=${as}$` : `$a=${F(Y0)}÷${pMx(X0)}=${as}$`,
      quiz: chooseVal('比例定数 $a$ は？', `$${as}$`, [
        [`$${F(inv ? qmul(x0, y0) : x0.n ? qdiv(y0, x0) : qneg(a))}$`, '$x$ と $y$ のままではなく、かたまりの値で計算しよう'],
        [`$${F(inv ? qdiv(Y0, X0) : qmul(X0, Y0))}$`, inv ? '反比例では、かけた答えが一定だよ' : '比例では、わった答えが一定だよ'],
        [X0, Y0, x0, y0].some((t) => t.n < 0) && [`$${F(qneg(a))}$`, '符号を、もう一度たしかめよう'],
        [`$${F(qdiv(X0, Y0))}$`, inv ? 'わるのではなく、かけた答えが一定だよ' : 'わる数と、わられる数が逆だよ'],
      ]),
    });
    const put = (c: Rat, d: Rat): string => (d.n ? `${F(c)}${sMx(d)}` : F(c));
    b.step(eq(`#c{${put(y0, qneg(p))}}`, inv ? `[#d{a}/#b{${put(x0, q)}}]` : `#d{a}${q.n ? `(#b{${put(x0, q)}})` : `×#b{${pMx(x0)}}`}`), { label: 'xとyの値を入れる', desc: `$x$ に $${F(x0)}$、$y$ に $${F(y0)}$ を入れる`, fresh: true });
    if (p.n || q.n) b.step(eq(`#c{${F(Y0)}}`, inv ? `[#d{a}/#b{${F(X0)}}]` : `#d{a}×#b{${pMx(X0)}}`), { label: 'かたまりを計算する', desc: `かたまりの値は、$${F(X0)}$ と $${F(Y0)}$`, fig: fig(2, 'かたまりの値が入った') });
    b.step(eq('#d{a}', `${inv ? `${F(X0)}×${pMx(Y0)}` : `${F(Y0)}÷${pMx(X0)}`}=#d{${as}}`), { label: 'aを求める', desc: inv ? `両辺に $${F(X0)}$ をかける` : `両辺を $${F(X0)}$ でわる`, fig: fig(3, `比例定数は ${T(as)}`), why: why('表では、どう見える？', inv ? 'x と y の行ではなく、**かたまりの行どうしの積**が一定になる。' : 'x と y の行ではなく、**かたまりの行どうしの商**が一定になる。', [{ fig: fig(3, 'かたまりの表'), note: inv ? `${rowX}と${rowY}をかけると、いつも $${as}$` : `${rowY} ÷ ${rowX} が、いつも $${as}$` }]) });
    const c = qadd(qmul(a, q), p),
      f = `y=${pr(a)}${c.n ? sMx(c) : ''}`;
    if (!inv) {
      b.group({ label: 'yについての式にする', goal: '$y=…$ の形に整える', desc: `かっこをはずし、数を右辺に移して、$${f}$`, quiz: chooseVal('$y$ を $x$ の式で表すと？', `$${f}$`, [p.n !== 0 && [`$y=${pr(a)}${qmul(a, q).n ? sMx(qmul(a, q)) : ''}$`, `左辺の $${sMx(qneg(p))}$ を、右辺に移すのをわすれていないかな`], p.n !== 0 && [`$y=${pr(a)}${qsub(qmul(a, q), p).n ? sMx(qsub(qmul(a, q), p)) : ''}$`, '移項すると、符号が変わるよ'], q.n !== 0 && [`$y=${pr(a)}${qadd(q, p).n ? sMx(qadd(q, p)) : ''}$`, `かっこの中の $${sMx(q)}$ にも、$${as}$ をかけよう`], a.n < 0 && [`$y=${pr(qneg(a))}${c.n ? sMx(c) : ''}$`, '比例定数の符号を、見直そう'], [`$y=${hy(a)}$`, 'それは、反比例の式の形だよ']]) });
      b.step(eq(`#c{${YB}}`, `#d{${a.n === 1 && a.d === 1 ? '' : a.n === -1 && a.d === 1 ? '-' : as}}${par(XB, q)}`.replace('#d{}', '')), { label: 'aを入れる', desc: `$a$ の所に $${as}$ を入れる`, fresh: true });
      if (q.n) b.step(eq(YB, `${pr(a)}${sMx(qmul(a, q))}`), { label: 'かっこをはずす', desc: `$${as}$ を、$x$ と $${F(q)}$ の両方にかける` });
      if (p.n) {
        b.step(eq('y', `${pr(a)}${qmul(a, q).n ? sMx(qmul(a, q)) : ''}${sMx(p)}`), { label: '移項する', desc: `$${sMx(qneg(p))}$ を右辺に移す。符号が変わって $${sMx(p)}$` });
        if (q.n) b.step(eq('y', f.slice(2)), { label: '数をまとめる', desc: `$${sMx(qmul(a, q))}$ と $${sMx(p)}$ をまとめる` });
      }
      b.add(eq('y', `${as}×${pMx(x1)}${c.n ? sMx(c) : ''}=#e{${F(y1)}}`), { label: 'xの値を入れる', goal: `$x=${F(x1)}$ のときの $y$ を求める`, desc: `$${f}$ の $x$ に $${F(x1)}$ を入れる`, fresh: true, fig: fig(6, `x が ${T(F(x1))} のとき y は ${T(F(y1))}`), quiz: chooseVal(`$x=${F(x1)}$ のとき、$y$ は？`, `$${F(y1)}$`, [[`$${F(qmul(a, x1))}$`, `$${c.n ? sMx(c) : ''}$ をわすれていないかな`.replace('$$', '$+0$')], [`$${F(Y1)}$`, `それは、$${YB}$ の値だよ`], (a.n < 0 || x1.n < 0) && [`$${F(qadd(qneg(qmul(a, x1)), c))}$`, '符号を、もう一度たしかめよう'], [`$${F(qadd(qadd(a, x1), c))}$`, `$${pr(a)}$ は、$${F(a)}×x$ のこと。たすのではないよ`]]), why: why('yは、xに比例している？', c.n ? `$y=${pr(a)}${sMx(c)}$ は $y=ax$ の形ではないので、**$y$ は $x$ に比例しない**。比例するのは、かたまりどうし。` : '$y=ax$ の形になったので、$y$ は $x$ に比例している。', [{ lines: ctr(f) }]) });
      return b.done({ answer: `$${f}$、$x=${F(x1)}$ のとき $y=${F(y1)}$`, check: `$${f}$ に $x=${F(x0)}$ を入れると $y=${F(qadd(qmul(a, x0), c))}$。はじめの組と合っている！`, doneGoal: '式で表せた！' });
    }
    b.group({ label: 'xの値を入れる', goal: `$x=${F(x1)}$ のときの、かたまりの値を求める`, desc: `$${XB}=${F(X1)}$ だから、$${YB}=${F(a)}÷${pMx(X1)}=${F(Y1)}$`, quiz: chooseVal(`$x=${F(x1)}$ のとき、$${YB}$ の値は？`, `$${F(Y1)}$`, [q.n !== 0 && x1.n !== 0 && [`$${F(qdiv(a, x1))}$`, `$x$ ではなく、$${XB}$ の値でわるよ`], [`$${F(qmul(a, X1))}$`, '反比例だから、かけるのではなく、わるよ'], (a.n < 0 || X1.n < 0) && [`$${F(qneg(Y1))}$`, '符号を、もう一度たしかめよう'], [`$${F(qdiv(X1, a))}$`, 'わる数と、わられる数が逆だよ']]) });
    b.step(eq(`#c{${YB}}`, `[#d{${as}}/#b{${put(x1, q)}}]`), { label: '式に代入する', desc: `$a=${as}$ の式の $x$ に、$${F(x1)}$ を入れる`, fresh: true, fig: fig(4, 'かたまり x の値'), why: why('分数の下は、どう計算するの？', '**分母を先に計算**してから、わる。分母も1つのかたまり。', [{ lines: ctr(`[${as}/${put(x1, q)}]=${as}÷${q.n ? `(${put(x1, q)})` : pMx(x1)}`) }]) });
    b.step(eq(`#c{${YB}}`, `#c{${F(Y1)}}`), { label: '計算する', desc: `$${as}÷${pMx(X1)}=${F(Y1)}$`, fig: fig(p.n ? 5 : 6, 'かたまり y の値') });
    if (p.n) b.add(eq('y', `${F(Y1)}${sMx(p)}=#e{${F(y1)}}`), { label: 'yを求める', goal: 'かたまりの値から、$y$ にもどす', desc: `$${sMx(qneg(p))}$ を右辺に移して、$y=${F(y1)}$`, fresh: true, fig: fig(6, `y は ${T(F(y1))}`), why: why('なぜ、さいごに移項するの？', `求まったのは $${YB}$ の値。**$y$ だけ**の値にするには、$${sMx(qneg(p))}$ を右辺に移す。`, [{ lines: [eq(YB, F(Y1)), eq('y', `${F(Y1)}${sMx(p)}`)] }]) });
    return b.done({ answer: `$y=${F(y1)}$`, check: `かたまりの積をたしかめる。$${pMx(X1)}×${pMx(Y1)}=${F(qmul(X1, Y1))}$。はじめの組の $${pMx(X0)}×${pMx(Y0)}=${as}$ と同じ！`, doneGoal: '$y$ の値が分かった！' });
  },
};

/* ---- chain ---- */
interface Chain {
  k: 'chain';
  i1: boolean;
  i2: boolean;
  v: [Rat, Rat, Rat, Rat, Rat];
}
const PI = [{ v: 'p', t: '比例' }, { v: 'h', t: '反比例' }];
const chainK: Kind = {
  k: 'chain',
  name: 'つながった関係',
  group: 'すすんだ関係',
  sub: 'y は x に、z は y に…のとき',
  form: 'y は x に{a}し、z は y に{b}する。\nx＝{0} のとき y＝{1}、\ny＝{2} のとき z＝{3}。\nx＝{4} のときの z は？',
  f: ['はじめの x', 'そのときの y', '2つめの y', 'そのときの z', '知りたい所の x'].map(num1),
  o: [{ name: 'y と x の関係', items: PI }, { name: 'z と y の関係', items: PI }],
  ex: [vals('chain', [2, 6, 3, 8, 4], ['p', 'h']), vals('chain', [2, 6, 4, 9, 3], ['h', 'h']), vals('chain', [3, 6, 5, 15, 2], ['p', 'p'])],
};
const word = (i: boolean): string => (i ? '反比例' : '比例');
const chainM: Mod<Chain> = {
  kind: chainK,
  read(v) {
    const q = [0, 1, 2, 3, 4].map((i) => rd(v, i, chainK, true)) as Chain['v'],
      i1 = rOpt(v, 0, ['p', 'h'] as const) === 'h',
      i2 = rOpt(v, 1, ['p', 'h'] as const) === 'h';
    const a = i1 ? qmul(q[0], q[1]) : qdiv(q[1], q[0]),
      c = i2 ? qmul(q[2], q[3]) : qdiv(q[3], q[2]);
    simple(a, c, qdiv(c, a), qmul(c, a));
    return { k: 'chain', i1, i2, v: q };
  },
  text: (p) => `y は x に${word(p.i1)}、z は y に${word(p.i2)}するときの x と z`,
  ask: (p) => ({ text: `$y$ は $x$ に${word(p.i1)}し、$z$ は $y$ に${word(p.i2)}する。$x=${F(p.v[0])}$ のとき $y=${F(p.v[1])}$ で、$y=${F(p.v[2])}$ のとき $z=${F(p.v[3])}$ である。$z$ を $x$ の式で表そう。また、$x=${F(p.v[4])}$ のときの $z$ の値を求めよう。` }),
  start: () => '$z$ を $x$ の式で表す',
  solve({ i1, i2, v }) {
    const b = steps(),
      [x0, y0, y2, z2, x1] = v,
      a = i1 ? qmul(x0, y0) : qdiv(y0, x0),
      c = i2 ? qmul(y2, z2) : qdiv(z2, y2),
      inv = i1 !== i2,
      /* z＝kx または z＝k/x */
      k = inv ? (i1 ? qmul(c, a) : qdiv(c, a)) : i1 ? qdiv(c, a) : qmul(c, a),
      z1 = inv ? qdiv(k, x1) : qmul(k, x1),
      e1 = i1 ? hy(a) : pr(a),
      e2 = (i2 ? hy(c) : pr(c)).replace('x', 'y'),
      ez = inv ? hy(k) : pr(k);
    const y1 = i1 ? qdiv(a, x1) : qmul(a, x1);
    /* x → y → z の3つの箱。下の段で「2倍にすると」を見せる */
    const fig = (o: { f1?: string; f2?: string; n?: number; nums?: boolean; all?: boolean }, alt: string): Scene => {
      const W = 58,
        X = [18, 134, 250],
        els: El[] = [];
      ['x', 'y', 'z'].forEach((m, i) => {
        const pen = (['b', 'c', 'd'] as const)[i];
        els.push(boxAt(`b${i}`, X[i], 26, W, 54, { pen, fill: 0.16, w: 2 }), txt(`m${i}`, at(X[i] + W / 2, o.nums ? 37 : 53), m, { size: o.nums ? 14 : 19, bold: true, pen }));
        if (o.nums) els.push(txt(`u${i}`, at(X[i] + W / 2, 62), F([x1, y1, z1][i]), { size: 14.5, bold: true, pen }));
      });
      [o.f1, o.f2].forEach((f, i) => {
        els.push(seg(`ar${i}`, at(X[i] + W + 4, 53), at(X[i + 1] - 5, 53), { w: 2.4, ends: '>', pen: 'g' }), txt(`w${i}`, at((X[i] + W + X[i + 1]) / 2, 92), word(i ? i2 : i1), { size: 13, pen: 'g', bold: true }));
        if (f) els.push(txt(`f${i}`, at((X[i] + W + X[i + 1]) / 2, 13), f, { size: 14, bold: true }));
      });
      const r = ['2倍', i1 ? '[1/2]倍' : '2倍', inv ? '[1/2]倍' : '2倍'];
      for (let i = 0; i < 3; i++) els.push(txt(`r${i}`, at(X[i] + W / 2, 126), (o.n ?? 0) > i ? r[i] : '"…"', { size: 15.5, bold: true, pen: (o.n ?? 0) > i ? (['b', 'c', 'd'] as const)[i] : 'g' }));
      return paper(els, 150, alt);
    };
    b.start([say(`$y$ は $x$ に**${word(i1)}**、$z$ は $y$ に**${word(i2)}**`)], { label: '関係をならべる', goal: '$z$ を $x$ の式で表す', desc: '$x$ が決まると $y$ が決まり、$y$ が決まると $z$ が決まる。矢印でつながっている', fig: fig({}, 'x から y、y から z へ矢印でつながる図') });
    b.group({ label: 'yとxの式', goal: '$y$ を $x$ の式で表す', desc: `比例定数は $${F(a)}$ だから、$y=${e1}$`, quiz: chooseVal('$y$ を $x$ の式で表すと？', `$y=${e1}$`, [[`$y=${i1 ? pr(qdiv(y0, x0)) : hy(qmul(x0, y0))}$`, `$y$ は $x$ に${word(i1)}するよ。形をたしかめよう`], (!i1 || qdiv(y0, x0).d === 1) && [`$y=${i1 ? hy(qdiv(y0, x0)) : pr(qmul(x0, y0))}$`, i1 ? '反比例の比例定数は、$xy$ だよ' : '比例の比例定数は、$y÷x$ だよ'], (x0.n < 0 || y0.n < 0) && [`$y=${i1 ? hy(qneg(a)) : pr(qneg(a))}$`, '符号を、もう一度たしかめよう'], !i1 && [`$y=${pr(qdiv(x0, y0))}$`, '比例定数は、$y÷x$。わる数が逆だよ']]) });
    b.step(eq('a', `${i1 ? `${F(x0)}×${pMx(y0)}` : `${F(y0)}÷${pMx(x0)}`}=${F(a)}`), { label: '比例定数を求める', desc: `$x=${F(x0)}$、$y=${F(y0)}$ から求める。${i1 ? '反比例なので、かける' : '比例なので、わる'}`, fresh: true });
    b.step(eq('#c{y}', e1.replace('x', '#b{x}')), { label: '式にする', desc: `${i1 ? '反比例の式 $y=[a/x]$' : '比例の式 $y=ax$'} の $a$ に、$${F(a)}$ を入れる`, fresh: true, fig: fig({ f1: `y=${e1}`, n: 2 }, 'x が2倍のときの y'), why: why('まず、yの式を作るのはなぜ？', '$x$ と $z$ は、**$y$ をなかだち**にしてつながっている。だから、2つの式を順に作る。', [{ fig: fig({ f1: `y=${e1}` }, 'x、y、z のつながり'), note: '左の矢印の式が、$y$ と $x$ の式' }]) });
    b.group({ label: 'zとyの式', goal: '$z$ を $y$ の式で表す', desc: `比例定数は $${F(c)}$ だから、$z=${e2}$`, quiz: chooseVal('$z$ を $y$ の式で表すと？', `$z=${e2}$`, [[`$z=${(i2 ? pr(qdiv(z2, y2)) : hy(qmul(y2, z2))).replace('x', 'y')}$`, `$z$ は $y$ に${word(i2)}するよ。形をたしかめよう`], (!i2 || qdiv(z2, y2).d === 1) && [`$z=${(i2 ? hy(qdiv(z2, y2)) : pr(qmul(y2, z2))).replace('x', 'y')}$`, i2 ? '反比例の比例定数は、$yz$ だよ' : '比例の比例定数は、$z÷y$ だよ'], (y2.n < 0 || z2.n < 0) && [`$z=${(i2 ? hy(qneg(c)) : pr(qneg(c))).replace('x', 'y')}$`, '符号を、もう一度たしかめよう'], !i2 && [`$z=${pr(qdiv(y2, z2)).replace('x', 'y')}$`, '比例定数は、$z÷y$。わる数が逆だよ']]) });
    b.step(eq('b', `${i2 ? `${F(y2)}×${pMx(z2)}` : `${F(z2)}÷${pMx(y2)}`}=${F(c)}`), { label: '比例定数を求める', desc: `$y=${F(y2)}$、$z=${F(z2)}$ から求める。こちらの比例定数は、$b$ とする`, fresh: true });
    b.step(eq('#d{z}', e2.replace('y', '#c{y}')), { label: '式にする', desc: `${i2 ? '反比例の式 $z=[b/y]$' : '比例の式 $z=by$'} の $b$ に、$${F(c)}$ を入れる`, fresh: true, fig: fig({ f1: `y=${e1}`, f2: `z=${e2}`, n: 2 }, 'y から z への式も入った') });
    b.group({ label: 'zをxで表す', goal: '$z$ の式の $y$ に、$x$ の式を入れる', desc: `まとめると、$z=${ez}$`, quiz: choose('$x$ が2倍になると、$z$ は？', inv ? '$[1/2]$ 倍になる' : '2倍になる', [[inv ? '2倍になる' : '$[1/2]$ 倍になる', `まず $y$ が何倍になるか、次に $z$ が何倍になるかを、順に考えよう`], ['4倍になる', '「何倍」が、矢印ごとにどう伝わるか、順にたどろう'], ['変わらない', '$x$ が変わると、$y$ が変わる。そうすると $z$ は？']]) });
    const inner = i1 ? `${F(a)}÷x` : `${a.n < 0 ? `(${pr(a)})` : pr(a)}`;
    b.step(eq('z', i2 ? (i1 ? `${F(c)}÷(${inner})` : `[${F(c)}/${pr(a)}]`) : `${F(c)}×${i1 ? `[${F(a)}/x]` : inner}`), { label: 'yの所に入れる', desc: `$z=${e2}$ の $y$ の所に、$${i1 && i2 ? inner : e1}$ を入れる`, fresh: true });
    if (i1 && i2) b.step(eq('z', `${F(c)}×[x/${F(a)}]`), { label: '逆数をかける', desc: `$${F(a)}÷x$ は分数の $${hy(a)}$。分数でわるときは、逆数をかける` });
    b.step(eq('z', inv ? hy(k).replace('x', '#b{x}') : pr(k).replace('x', '#b{x}')), { label: '計算する', desc: `数の部分をまとめて $${F(k)}$。$z$ は $x$ に**${word(inv)}**する`, fig: fig({ f1: `y=${e1}`, f2: `z=${e2}`, n: 3 }, `x が2倍のとき、z は ${inv ? '2分の1倍' : '2倍'}`), why: why('比例か反比例かは、どう決まる？', i1 && i2 ? '反比例が**2回**つづくと、「逆の逆」になって、**比例**にもどる。' : inv ? '比例と反比例が1回ずつなら、全体は**反比例**。' : '比例が2回つづくと、全体も**比例**。', [{ play: [0, 1, 2, 3].map((n) => fig({ n }, `2倍が伝わるようす ${n}`)), note: '「2倍」が、左から右へどう伝わるかを見よう', ms: 900 }]) });
    b.add(eq('z', `${inv ? `${F(k)}÷${pMx(x1)}` : `${F(k)}×${pMx(x1)}`}=#e{${F(z1)}}`), { label: 'xの値を入れる', goal: `$x=${F(x1)}$ のときの $z$ を求める`, desc: `$z=${ez}$ の $x$ に $${F(x1)}$ を入れる`, fresh: true, fig: fig({ f1: `y=${e1}`, f2: `z=${e2}`, n: 3, nums: true }, `x が ${T(F(x1))} のとき、z は ${T(F(z1))}`), quiz: chooseVal(`$x=${F(x1)}$ のとき、$z$ は？`, `$${F(z1)}$`, [[`$${F(inv ? qmul(k, x1) : qdiv(k, x1))}$`, `$z$ は $x$ に${word(inv)}するよ。かける？ わる？`], [`$${F(y1)}$`, 'それは $y$ の値だよ'], (k.n < 0 || x1.n < 0) && [`$${F(qneg(z1))}$`, '符号を、もう一度たしかめよう'], [`$${F(inv ? qdiv(x1, k) : qadd(k, x1))}$`, inv ? 'わる数と、わられる数が逆だよ' : 'たすのではなく、かけるよ']]) });
    return b.done({ answer: `$z=${ez}$、$x=${F(x1)}$ のとき $z=${F(z1)}$`, check: `順にたどってもよい。$x=${F(x1)}$ のとき $y=${F(y1)}$、そのとき $z=${i2 ? `${F(c)}÷${pMx(y1)}` : `${F(c)}×${pMx(y1)}`}=${F(z1)}$。同じ答え！`, doneGoal: '$x$ と $z$ の関係が分かった！' });
  },
};
export const EXTS: Mod[] = [shiftM, chainM];
