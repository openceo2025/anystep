/* 数の分類：有理数と無理数に分ける（cls）。 */
import { type EdNode, UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import type { Quiz } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { setsFig, type Chip } from './figs2.ts';
import { listMx, qsqrt, readReal, splitComma, type Part } from './part.ts';
import { cycLong, readCyc } from './s-rep.ts';

interface Num {
  id: string;
  s: string;
  /** i 整数、d 有限小数、c 循環小数、f 分数、x 無理数 */
  t: 'i' | 'd' | 'c' | 'f' | 'x';
  /** √がついているか */
  root: boolean;
  /** √をはずした形（はずせるとき） */
  simp?: string;
  /** 分数で書いた形（有理数のとき） */
  fr?: string;
  v: number;
}
function readNum(a: readonly EdNode[], i: number): Num {
  const name = `${i + 1}つめの数`,
    id = String(i);
  const c = readCyc(a, name);
  if (c) return { id, s: cycLong(c), t: 'c', root: false, fr: nMx(c.q), v: c.q.n / c.q.d };
  const r = readReal(a, name, { pi: true });
  if (!r.sq) return { id, s: r.s, t: 'x', root: false, v: r.v };
  if (r.root) {
    const e = qsqrt(r.in!);
    if (!r.q && !e) return { id, s: r.s, t: 'x', root: true, v: r.v };
    const q = r.q!;
    return { id, s: r.s, t: q.d === 1 ? 'i' : r.dec ? 'd' : 'f', root: true, simp: nMx(q, r.dec), fr: q.d === 1 ? intFr(q.n) : nMx(q), v: r.v };
  }
  const q = r.q!;
  return { id, s: r.s, t: q.d === 1 ? 'i' : r.dec ? 'd' : 'f', root: false, fr: q.d === 1 ? intFr(q.n) : nMx(q), v: r.v };
}
const intFr = (n: number): string => (n < 0 ? `-[${-n}/1]` : `[${n}/1]`);

export const cls: Part<Num[]> = {
  kind: {
    k: 'cls',
    name: '有理数と無理数',
    group: '数の分類',
    sub: '√9 や 0.333… はどちら？',
    form: '次の数を、有理数と無理数に分ける。\n{0}',
    f: [{ name: '数のならび', keys: ['root', 'frac', ',', 'π'], ops: '-.', size: 'full' }],
    ex: [vals('cls', ['√5,√9,0.3,π']), vals('cls', ['-2,√{16},√7,[2/3],0.333...']), vals('cls', ['√{0.09},√{0.9},-√{25},π']), vals('cls', ['√{[4/9]},√{12},1.25,0'])],
    note: '「,」で区切って2〜8個。くり返す小数は 0.333... と打つ',
  },
  make(t) {
    const sq = t.pick([4, 9, 16, 25, 36, 49, 64, 81, 100]),
      ns = t.pick([2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15, 18, 20, 40, 90]);
    const must = [t.chance(0.35) ? `-√{${sq}}` : `√{${sq}}`, t.chance(0.25) ? `-√{${ns}}` : `√{${ns}}`];
    const pool = [
      'π',
      t.pick(['0.333...', '0.1212...', '0.666...', '0.2727...', '0.1666...']),
      t.pick(['[2/3]', '-[3/4]', '[5/7]', '[1/6]', '-[7/2]']),
      t.pick(['0.3', '-1.5', '2.25', '0.07', '3.14']),
      String(t.pick([0, -2, -5, 7, -1, 3])),
      t.pick(['√{0.09}', '√{0.25}', '√{1.44}', '√{0.4}', '√{0.9}', '√{2.5}']),
      t.pick(['√{[4/9]}', '√{[9/16]}', '√{[25/4]}', '√{[2/9]}']),
    ];
    return vals('cls', [t.shuffle([...must, ...t.sample(pool, t.ri(2, 4))]).join(',')]);
  },
  read(v) {
    const p = splitComma(v.f[0], '数のならび', 2, 8).map(readNum);
    if (mWidth(mx(listMx(p.map((x) => x.s)))) > 30) throw new UserError('数のならびが長すぎます。数をへらすか、短い数にしてください');
    return p;
  },
  text: (p) => {
    const s = p.map((x) => plain(x.s)).join('、');
    return s.length > 28 ? '数を有理数と無理数に分ける' : `${s} を分類する`;
  },
  ask: (p) => ({ text: '次の数を、**有理数**と**無理数**に分ける。', lines: lineUp(p.map((x) => x.s)) }),
  start: () => '分数で表せる数かどうかを調べる',
  solve(p) {
    const b = steps();
    const place = new Map<string, Chip['to']>(p.map((x) => [x.id, 'w']));
    let shown = false;
    const F = (hot: readonly string[] = []): ReturnType<typeof setsFig> =>
      setsFig(p.map((x) => ({ id: x.id, t: shown && x.simp ? `${x.s}=${x.simp}` : x.s, to: place.get(x.id)!, hot: hot.includes(x.id) })), `数の集まりの図。有理数の中に整数、別の所に無理数`);
    b.start(lineUp(p.map((x) => x.s)), { label: '分ける数', desc: '**分数で表せる数**が有理数、**分数で表せない数**が無理数', goal: '分数で表せる数かどうかを調べる', fig: F() });
    const roots = p.filter((x) => x.root),
      off = roots.filter((x) => x.simp),
      on = roots.filter((x) => !x.simp);
    if (roots.length) {
      shown = true;
      b.add(roots.map((x) => (x.simp ? ctr(`${x.s}=${x.simp}`) : ctr(`${x.s}" は、はずせない"`))), {
        label: '√をはずせるか調べる',
        goal: '√の数を、√を使わない数にできるか調べる',
        desc: off.length ? `${off.map((x) => `$${x.s}$`).join('、')} は、√がはずれる。√がついていても、無理数とはかぎらない` : '√の中が2乗の数ではないから、√ははずせない',
        fresh: true,
        fig: F(off.map((x) => x.id)),
        why: why('√がついていたら、無理数じゃないの？', '√の中が **2乗の数** なら、√がはずれて、ふつうの数になる。', [
          { lines: off.length ? off.slice(0, 2).map((x) => ctr(`${x.s}=${x.simp}=${x.fr}`)) : [ctr('√9=3=[3/1]'), ctr('√{0.09}=0.3=[3/10]')], note: '分数で表せたから、有理数' },
          ...(on.length ? [{ lines: ctr(`${on[0].s}=${on[0].v < 0 ? '-' : ''}${cut(Math.abs(on[0].v))}…`), note: 'こちらは、終わりもくり返しも無い小数になる' }] : []),
        ], '見た目ではなく、√をはずしてから考えよう。'),
        quiz: off.length
          ? choose(`$${off[0].s}$ は、有理数？ 無理数？`, '有理数', [['無理数', '√が、はずれないかな。2乗の数か、たしかめよう'], ['どちらでもない', '数は、かならずどちらか一方に入るよ']])
          : choose(`$${on[0].s}$ の √ は、はずせる？`, 'はずせない', [['はずせる', '2乗して、√の中の数になる整数や分数は、あるかな']]),
      });
    }
    const rat = p.filter((x) => x.t !== 'x'),
      irr = p.filter((x) => x.t === 'x'),
      ints = rat.filter((x) => x.t === 'i'),
      rest = rat.filter((x) => x.t !== 'i');
    if (rat.length) {
      const q: Quiz[] = [];
      const cy = rest.find((x) => x.t === 'c'),
        /* 分数で打った数は、もう分数。「分数で表すと？」とは、ききかえさない */
        fi = rest.find((x) => x.t === 'd');
      if (cy) q.push(...choose(`$${cy.s}$ は、有理数？ 無理数？`, '有理数', [['無理数', '終わりがなくても、同じならびがくり返す小数は、分数で表せるよ']]));
      else if (fi) q.push(...choose(`$${fi.simp ?? fi.s}$ を分数で表すと？`, `$${fi.fr}$`, [['分数では表せない', '小数第何位で終わるかを見て、分母を 10 や 100 にしてみよう'], [`$${ints.length ? intFr(Math.round(fi.v) || 1) : '[1/1]'}$`, '大きさが、同じになっているかな']]));
      else if (!ints.length) q.push(...choose(`$${rest[0].simp ?? rest[0].s}$ は、有理数？ 無理数？`, '有理数', [['無理数', '分数で表せる数を、何というかな']]));
      else q.push(...choose(`整数 $${ints[0].simp ?? ints[0].s}$ は、分数で表せる？`, `$${ints[0].fr}$ と表せる`, [['分数では表せない', '分母が 1 の分数を、考えてみよう']]));
      b.group({ label: '分数で表せる数をさがす', goal: '分数で表せる数を、有理数のなかまに入れる', desc: `有理数は、${rat.map((x) => `$${x.s}$`).join('、')}`, quiz: q });
      if (ints.length) {
        ints.forEach((x) => place.set(x.id, 'i'));
        b.step(ints.map((x) => ctr(`${x.simp ?? x.s}=${x.fr}`)), {
          label: '整数',
          desc: '整数は、分母が 1 の分数で表せる。だから、有理数',
          fresh: true,
          fig: F(),
          why: why('なぜ、整数も有理数なの？', '**整数 ÷ 整数（0 以外）** の形で書ける数が、有理数。整数は「÷ 1」と考えればよい。', [{ lines: [ctr('3=[3/1]'), ctr('0=[0/1]'), ctr('-2=-[2/1]')] }]),
        });
      }
      if (rest.length) {
        rest.forEach((x) => place.set(x.id, 'f'));
        const nm = [rest.some((x) => x.t === 'd') ? '終わりのある小数（有限小数）' : '', rest.some((x) => x.t === 'c') ? 'くり返す小数（循環小数）' : ''].filter((x) => x);
        const fr = rest.some((x) => x.t === 'f');
        b.step(rest.map((x) => (x.t === 'f' && !x.simp ? ctr(x.s) : ctr(`${x.simp ?? x.s}=${x.fr}`))), {
          label: '分数・小数',
          desc: nm.length ? `${fr ? '分数はもちろん、' : ''}${nm.join('も、')}も、分数で表せる。だから、有理数` : '分数は、そのまま有理数',
          fresh: true,
          fig: F(),
          why: cy
            ? why('なぜ、終わりのない小数が有理数なの？', '**同じならびをくり返す**小数（循環小数）は、分数になおせるから。', [{ lines: [ctr('x=0.333…'), ctr('10x=3.333…'), ctr('10x-x=3'), ctr('x=[3/9]=[1/3]')], note: '10倍してひくと、くり返しの部分が消える' }], '無理数になるのは、**くり返さず**、終わりもない小数だけ。')
            : why('小数は、いつも分数になるの？', '**終わりのある小数**は、分母を 10、100、1000… にすれば、分数になる。', [{ lines: [ctr('0.3=[3/10]'), ctr('1.25=[125/100]=[5/4]')] }]),
        });
      }
    }
    if (irr.length) {
      irr.forEach((x) => place.set(x.id, 'x'));
      const pi = irr.find((x) => !x.root),
        rt = irr.find((x) => x.root);
      b.add(irr.map((x) => ctr(`${x.s}=${x.v < 0 ? '-' : ''}${cut(Math.abs(x.v))}…`)), {
        label: '残りは無理数',
        goal: '分数で表せない数を、無理数のなかまに入れる',
        desc: `${irr.map((x) => `$${x.s}$`).join('、')} は、分数で表せない。小数にすると、終わりもくり返しも無い`,
        fresh: true,
        fig: F(),
        quiz: pi
          ? choose(`$${pi.s}$ は、有理数？ 無理数？`, '無理数', [['有理数', '3.14 は、π のおよその値。ちょうどの値ではないよ']])
          : choose('小数にすると、無理数はどうなる？', 'くり返さず、どこまでも続く', [['同じならびを、くり返す', 'くり返す小数は、分数になおせるよ'], ['とちゅうで終わる', '終わる小数は、分数になおせるよ']]),
        why: why(
          rt ? `$${rt.s}$ は、ほんとうに分数にならないの？` : 'π は 3.14 で、分数になるのでは？',
          rt ? '分数を2乗しても、√の中の数には、**どうしてもならない**。だから、小数にしても、くり返しにならない。' : '3.14 は、とちゅうで切った**およその値**。ほんとうの π は、終わりもくり返しも無い。',
          rt
            ? [{ lines: [ctr('([7/5])^2=[49/25]=1.96'), ctr('([17/12])^2=[289/144]≒2.007'), ctr('([99/70])^2=[9801/4900]≒2.0002')], note: '$√2$ に近い分数を2乗したもの。近づくけれど、ちょうど 2 にはならない' }, { text: 'もうこれ以上約分できない分数は、2乗しても約分できない。だから、整数の 2 にはならないんだ。' }]
            : [{ lines: ctr('π=3.14159265…') }],
          'およその値の $1.41$ や $3.14$ は有理数。でも、$√2$ や $π$ そのものは無理数。',
        ),
      });
    }
    const L = (a: readonly Num[]): string => (a.length ? a.map((x) => `$${x.s}$`).join('、') : 'なし');
    return b.done({ answer: `有理数：${L(rat)}\n無理数：${L(irr)}`, check: `有理数は、整数・分数・終わる小数・くり返す小数。${irr.length ? '残った数は、どれも分数で表せない。' : 'ぜんぶ、分数で表せた。'}`, doneGoal: 'ぜんぶの数を、分けられた！' });
  },
};
/** 小数第6位までで切る（四捨五入しない） */
const cut = (v: number): string => (Math.floor(v * 1e6) / 1e6).toFixed(6);
/** 1行に入らないときは、2行に分ける */
function lineUp(a: readonly string[]): ReturnType<typeof ctr>[] {
  if (a.length <= 4 && mWidth(mx(listMx(a))) < 17) return [ctr(listMx(a))];
  const k = Math.ceil(a.length / 2);
  return [ctr(listMx(a.slice(0, k))), ctr(listMx(a.slice(k)))];
}
