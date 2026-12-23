/* 直角三角形を2回使う型：2つの直角三角形（two）・正六角形の面積（hexa）。
 * two は、教科書やワークの「次の図で x の長さを求めなさい」によく出る。先に、2つに共通な辺を求めるのが考え方のかなめ。 */
import { UserError } from '../../core/step.ts';
import type { P2 } from '../../figure/geom.ts';
import { quiz, steps, why } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import { chooseVal } from '../../kit/value.ts';
import { hypOf, legOf, sqOf, whySpecial, type Len } from '../../kit/pythag.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { Fig, M, N, T, ap, calcG, clamp, cm, fin, rLen, ratio, tri, type Job, type Part1 } from './base.ts';
import { LF } from './basic.ts';
import { tall, type Geo } from './fig.ts';

const G = '平面図形';
type Two = 'ht' | 'quad' | 'in';

/** 図の形ごとの、点・分かっている辺・共通な辺 */
interface Shape {
  geo: Geo;
  /** 問題の図の、直角の印 */
  angs: { a: string; right: true }[];
  more: string[];
  /** はじめに求める、共通な辺と、それをふくむ2つの三角形 */
  mid: string;
  t1: string;
  t2: string;
  ask: string;
  want: string;
  text: string;
  alt: string;
}
function twoJob(t: Two, a: Len, b: Len, c: Len): Job {
  const [x, y, z] = [N(a), N(b), N(c)];
  let m: Len, s: Shape, l1: { legs: [string, string]; hyp: string; v: Record<string, Len> };
  if (t === 'ht') {
    if (x <= y + 1e-9) throw new UserError('AB は、直角三角形 ABH の斜辺です。AB を、BH より長くしてください');
    m = legOf(a, b);
    const w = y + z,
      h = clamp(N(m) / w, 0.28, 1.3),
      hx = clamp(y / w, 0.14, 0.86);
    s = {
      geo: { P: { A: [hx, h], B: [0, 0], C: [1, 0], H: [hx, 0] }, segs: ['AB', 'BC', 'CA'], names: 'ABCH', h: 216 + Math.max(tall(b.s), tall(c.s)), box: { x0: 40, x1: 303 } },
      angs: [{ a: 'AHB', right: true }],
      more: ['AH'],
      mid: 'AH', t1: 'ABH', t2: 'ACH', want: 'AC',
      ask: `$△ABC$ の頂点 $A$ から辺 $BC$ に、垂線 $AH$ をひいた。$AB=${a.s}'cm'$、$BH=${b.s}'cm'$、$CH=${c.s}'cm'$ のとき、$AC$ の長さを求めよう。`,
      text: `高さAHの三角形で、AB＝${T(a)}、BH＝${T(b)}、CH＝${T(c)}のときのAC`,
      alt: `三角形 ABC と高さ AH。AB は ${T(a)}cm、BH は ${T(b)}cm、CH は ${T(c)}cm`,
    };
    l1 = { legs: ['BH', 'AH'], hyp: 'AB', v: { BH: b, AB: a } };
  } else if (t === 'quad') {
    m = hypOf(a, b);
    if (N(m) <= z + 1e-9) throw new UserError(`CD が長すぎて、四角形ができません。CD を、対角線 AC（${ap(N(m), z).replace(/\$/g, '')}）より短くしてください`);
    /* AC を直径と見た円の上に B と D がある。AC を横にして、上下に三角形をつける */
    const f = (p: number): P2 => { const k = clamp(p, 0.12, 0.88); return [k, Math.sqrt(k * (1 - k))]; };
    const B = f(x ** 2 / N(m) ** 2),
      D = f(1 - z ** 2 / N(m) ** 2);
    s = {
      geo: { P: { A: [0, 0], C: [1, 0], B: [B[0], -B[1]], D }, segs: ['AB', 'BC', 'CD', 'DA'], names: 'ABCD', h: 250, box: { x0: 40, x1: 303 } },
      angs: [{ a: 'ABC', right: true }, { a: 'CDA', right: true }],
      more: [],
      mid: 'AC', t1: 'ABC', t2: 'ACD', want: 'AD',
      ask: `$∠B=∠D=90°$ の四角形 $ABCD$ がある。$AB=${a.s}'cm'$、$BC=${b.s}'cm'$、$CD=${c.s}'cm'$ のとき、$AD$ の長さを求めよう。`,
      text: `∠B＝∠D＝90°、AB＝${T(a)}、BC＝${T(b)}、CD＝${T(c)}のときのAD`,
      alt: `角 B と角 D が直角の四角形 ABCD。AB は ${T(a)}cm、BC は ${T(b)}cm、CD は ${T(c)}cm`,
    };
    l1 = { legs: ['AB', 'BC'], hyp: 'AC', v: { AB: a, BC: b } };
  } else {
    if (y <= z + 1e-9) throw new UserError('AD は、直角三角形 ADC の斜辺です。AD を、CD より長くしてください');
    if (x <= y + 1e-9) throw new UserError('D は辺 BC の上の点なので、AB は AD より長くなります。AB を、AD より長くしてください');
    m = legOf(b, c);
    const w = N(legOf(a, m)),
      h = clamp(N(m) / w, 0.3, 1.2),
      d = clamp(z / w, 0.18, 0.8);
    s = {
      geo: { P: { A: [1, h], B: [0, 0], C: [1, 0], D: [1 - d, 0] }, segs: ['AB', 'BC', 'CA'], names: 'ABCD', h: 220 + tall(c.s), box: { x0: 40, x1: 303 } },
      angs: [{ a: 'ACB', right: true }],
      more: ['AD'],
      mid: 'AC', t1: 'ADC', t2: 'ABC', want: 'BC',
      ask: `$∠C=90°$ の直角三角形 $ABC$ の、辺 $BC$ の上に点 $D$ がある。$AB=${a.s}'cm'$、$AD=${b.s}'cm'$、$CD=${c.s}'cm'$ のとき、$BD$ の長さを求めよう。`,
      text: `∠C＝90°、AB＝${T(a)}、AD＝${T(b)}、CD＝${T(c)}のときのBD`,
      alt: `角 C が直角の三角形 ABC と、辺 BC の上の点 D。AB は ${T(a)}cm、AD は ${T(b)}cm、CD は ${T(c)}cm`,
    };
    l1 = { legs: ['CD', 'AC'], hyp: 'AD', v: { CD: c, AD: b } };
  }
  const goal = t === 'in' ? 'BD' : s.want;
  const labs = t === 'ht' ? { AB: a.s, BH: b.s, HC: c.s } : t === 'quad' ? { AB: a.s, BC: b.s, CD: c.s } : { AB: a.s, AD: b.s, DC: c.s };
  const base = (): Fig => new Fig(s.geo, { labs, angs: s.angs, more: s.more.map((q) => ({ s: q, w: 2.4 })), alt: s.alt });
  const START = `$${goal}$ の長さを求める`;
  return {
    text: s.text,
    ask: { text: s.ask },
    start: START,
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: `$${goal}$ をふくむ直角三角形では、長さの分かる辺が1つしかない`, goal: START, fig: f.at({}) });
      if (t === 'quad') f.look = f.mix({ help: ['AC'] });
      const both = f.at({ fills: [{ p: s.t1, pen: 'a', fill: 0.22 }, { p: s.t2, pen: 'c', fill: 0.18 }], more: [{ s: s.mid, pen: 'b', w: 3.6, dash: false }] });
      const ng: [string, string][] = t === 'ht' ? [['$BC$', '$BC$ は $BH+CH$ で、すぐに出る。$AC$ をふくむ直角三角形の、もう1辺をさがそう']] : t === 'quad' ? [['$BD$', '$BD$ をひいても、直角三角形はできないよ。直角の角を切らずに残そう']] : [['$BD$', '$BD$ をふくむ $△ABD$ には、直角が無いよ']];
      o.add(say(`$△${s.t1}$ と $△${s.t2}$ に共通な辺 #b{$${s.mid}$}`), {
        label: '共通な辺を見つける',
        goal: '2つの直角三角形をつなぐ辺をさがす',
        desc: `$△${s.t1}$ は2辺が分かっている。まず $${s.mid}$ を求めて、$△${s.t2}$ で使う`,
        quiz: quiz('先に、どの長さを求めればよい？', `$${s.mid}$`, [...ng, [`どれも求められない`, '2辺が分かっている直角三角形が、1つあるよ']]),
        why: why(`なぜ、先に $${s.mid}$ を求めるの？`, '三平方の定理は、**2辺が分かっている直角三角形**で使える。', [{ fig: both, note: `青の三角形は、2辺が分かっている。$${s.mid}$ が出れば、緑の三角形も2辺が分かる` }], '図の辺を、見た目でそのままたしたりひいたりしない。どの直角三角形の話かを、はっきりさせよう。'),
        fig: both,
      });
      const m1 = tri(o, f, { ...l1, label: `先に${s.mid}を求める`, goal: `直角三角形 $${s.t1}$ で、$${s.mid}$ を求める`, name: { [s.mid]: s.mid } });
      const legs2: [string, string] = t === 'ht' ? ['CH', 'AH'] : t === 'quad' ? ['CD', 'AD'] : ['BC', 'AC'];
      const hyp2 = t === 'in' ? 'AB' : 'AC';
      const v2: Record<string, Len> = t === 'ht' ? { CH: c, AH: m1 } : t === 'quad' ? { CD: c, AC: m1 } : { AC: m1, AB: a };
      const r = tri(o, f, { legs: legs2, hyp: hyp2, v: v2, label: `次に${s.want}を求める`, goal: `直角三角形 $${s.t2}$ で、$${s.want}$ を求める`, name: { [s.want]: s.want }, why: null });
      if (t !== 'in') {
        const chk = t === 'ht'
          ? `$AC^2-CH^2=${nMx(sqOf(r))}-${nMx(sqOf(c))}=${nMx(sqOf(m1))}$、$AB^2-BH^2=${nMx(sqOf(a))}-${nMx(sqOf(b))}=${nMx(sqOf(m1))}$。どちらも $AH^2$ で、同じになる。`
          : `$AD^2+CD^2=${nMx(sqOf(r))}+${nMx(sqOf(c))}=${nMx(sqOf(m1))}$、$AB^2+BC^2=${nMx(sqOf(a))}+${nMx(sqOf(b))}=${nMx(sqOf(m1))}$。どちらも $AC^2$ で、同じになる。`;
        return o.done({ answer: `$${s.want}=${r.s}'cm'$`, check: chk, doneGoal: `$${s.want}$ の長さが分かった！` });
      }
      const bd = fin(`${r.s}-${c.s}`);
      o.add(eq('BD', bd.s === `${r.s}-${c.s}` ? bd.s : `${r.s}-${c.s}=${bd.s}`), {
        label: 'CDをひく',
        goal: `$BC$ から $CD$ をひいて、$BD$ を求める`,
        desc: `$D$ は $BC$ の上の点なので、$BD=BC-CD$`,
        quiz: chooseVal('$BD$ の長さは、どれ？', M(bd.s), [[M(r.s), 'それは $BC$ 全体の長さだよ'], [M(fin(`${r.s}+${c.s}`).s), '$BD$ は、$BC$ の一部。$BC$ より短いはずだよ']]),
        fig: f.at({ labs: { BC: null, BD: { v: bd.s, hot: true } }, more: [{ s: 'BD', pen: 'e', w: 3.6 }] }),
        fresh: true,
      });
      return o.done({
        answer: `$BD=${/[+-]/.test(bd.s) ? `(${bd.s})` : bd.s}'cm'$`,
        check: `$AB^2-BC^2=${nMx(sqOf(a))}-${nMx(sqOf(r))}=${nMx(sqOf(m1))}$、$AD^2-CD^2=${nMx(sqOf(b))}-${nMx(sqOf(c))}=${nMx(sqOf(m1))}$。どちらも $AC^2$ で、同じになる。`,
        doneGoal: '$BD$ の長さが分かった！',
      });
    },
  };
}
const two: Part1 = {
  kind: {
    k: 'two',
    name: '2つの直角三角形',
    group: G,
    sub: '共通な辺を、先に求める',
    form: '{a} で\n3つの長さが {0} cm、{1} cm、{2} cm のとき',
    f: [LF('1つめの長さ'), LF('2つめの長さ'), LF('3つめの長さ')],
    o: [{ name: '図の形', items: [{ v: 'ht', t: '高さAHの三角形（AB、BH、CH→AC）' }, { v: 'quad', t: '直角が2つの四角形（AB、BC、CD→AD）' }, { v: 'in', t: 'BCの上に点D（AB、AD、CD→BD）' }] }],
    ex: [vals('two', [13, 5, 9], ['ht']), vals('two', [7, 4, 1], ['quad']), vals('two', [17, 10, 6], ['in']), vals('two', [6, 4, 3], ['ht'])],
    note: '「図の形」の（ ）に書いてある順に、長さを入れる。A、B、C、D、H の場所は、下の図のとおり',
    preview: (v) => two.read(v).pic!(),
  },
  read: (v) => {
    const t = rOpt(v, 0, ['ht', 'quad', 'in']);
    const n = { ht: ['AB', 'BH', 'CH'], quad: ['AB', 'BC', 'CD'], in: ['AB', 'AD', 'CD'] }[t];
    return twoJob(t, rLen(v, 0, n[0]), rLen(v, 1, n[1]), rLen(v, 2, n[2]));
  },
};

/* ---- hexa：正六角形の面積 ---- */
function hexaJob(a: Len): Job {
  const h = Math.sqrt(3) / 2;
  /* A を左上にして、左まわりに。O が中心、H は下の辺 CD のまん中 */
  const P: Record<string, P2> = { A: [-0.5, h], B: [-1, 0], C: [-0.5, -h], D: [0.5, -h], E: [1, 0], F: [0.5, h], O: [0, 0], H: [0, -h] };
  const g: Geo = { P, segs: ['AB', 'BC', 'CD', 'DE', 'EF', 'FA'], names: 'ABCDEF', h: 240 + tall(a.s), box: { y0: 52 + tall(a.s) } };
  const base = (): Fig => new Fig(g, { labs: { CD: { v: a.s, dim: 34 } }, alt: `1辺が ${T(a)}cm の正六角形 ABCDEF` });
  const START = '正六角形の面積を求める';
  return {
    text: `1辺${T(a)}cmの正六角形の面積`,
    ask: { text: `1辺 ${cm(a.s)} の正六角形 $ABCDEF$ の面積を求めよう。` },
    start: START,
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: 'このままでは、面積を求める公式が使えない。分け方を考える', goal: START, fig: f.at({}) });
      f.look = f.mix({ help: ['AD', 'BE', 'CF'], names: 'ABCDEFO' });
      const cutUp = f.at({ fills: [{ p: 'OCD', pen: 'a', fill: 0.26 }], angs: [{ a: 'COD', v: '60°' }] });
      o.add(say('中心 $O$ と頂点を結ぶと、合同な**正三角形が6つ**'), {
        label: '6つに分ける',
        goal: '面積を求められる図形に分ける',
        desc: '$360°÷6=60°$ で $OC=OD$ なので、$△OCD$ は1辺が正六角形と同じ長さの正三角形',
        quiz: quiz('中心と頂点を結ぶと、どんな三角形に分かれる？', '正三角形が6つ', [['直角三角形が6つ', '中心のまわりは $360°$。6つに分けると、1つは何度？'], ['二等辺三角形で、正三角形ではない', '頂点の角は $360°÷6$。残りの2つの角は等しいよ']]),
        why: why('なぜ、正三角形になるの？', '中心のまわりの $360°$ を6つに等しく分けるので、1つの角は $60°$。', [{ fig: cutUp, note: '$OC=OD$ なので、残りの角は $(180°-60°)÷2=60°$。3つの角がどれも $60°$' }]),
        fig: cutUp,
      });
      f.look = f.mix({ help: ['OH'], angs: [{ a: 'OHC', right: true }], names: 'ABCDEFOH', labs: { CD: null, OC: a.s } });
      const oh = ratio(o, f, { t: '30', sides: ['CH', 'OH', 'OC'], known: 'OC', v: a, want: 'OH', name: { OH: 'OH' }, label: '正三角形の高さを求める', goal: '$△OCD$ の高さ $OH$ を、比で求める', desc: '高さ $OH$ をひくと、$△OCH$ は $30°$・$60°$・$90°$ の三角形', why: whySpecial('30') });
      f.look = f.mix({ labs: { OC: null, CD: { v: a.s, dim: 34 } } });
      const s1 = calcG(o, `[1/2]×${a.s}×${oh.s}`, {
        label: '正三角形1つの面積', goal: '$△OCD$ の面積を求める', first: `底辺 $CD=${a.s}$、高さ $OH=${oh.s}$`, q: '$△OCD$ の面積は、どれ？',
        ng: [[`${a.s}×${oh.s}`, '三角形なので、「÷2」がいるよ'], [`[1/2]×${a.s}×${a.s}`, '高さは、1辺の長さとはちがうよ']],
        fig: f.at({ fills: [{ p: 'OCD', pen: 'a', fill: 0.26 }] }),
      });
      const s = calcG(o, `${s1.s}×6`, {
        label: '6倍する', goal: '正三角形6つ分の面積を求める', first: '同じ正三角形が6つある', q: '正六角形の面積は、どれ？',
        ng: [[`${s1.s}×3`, '正三角形は、いくつあるかな'], [`${s1.s}×5`, '正三角形は、いくつあるかな']],
        fig: f.set({ fills: [{ p: 'ABCDEF', pen: 'b', fill: 0.2 }] }),
      });
      return o.done({ answer: `$${s.s}'cm'^2$`, check: `正六角形は、たて $${fin(`2×${oh.s}`).s}$、よこ $${fin(`2×${a.s}`).s}$ の長方形にちょうど入る。長方形の面積は${ap(4 * N(oh) * N(a), N(s))}、正六角形は${ap(N(s), 4 * N(oh) * N(a))}。その $[3/4]$ で、図の見た目とも合う。`, doneGoal: '正六角形の面積が分かった！' });
    },
  };
}
const hexa: Part1 = {
  kind: { k: 'hexa', name: '正六角形', group: G, sub: '正三角形6つに分けて面積', form: '1辺 {0} cm の正六角形の\n面積は？', f: [LF('1辺')], ex: [vals('hexa', [6]), vals('hexa', [4]), vals('hexa', [5])], preview: (v) => hexa.read(v).pic!() },
  read: (v) => hexaJob(rLen(v, 0, '1辺', { max: 300 })),
};

export const TWO: Part1[] = [two, hexa];
