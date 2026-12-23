/* 特別な直角三角形の型：1辺から残りの2辺（sp）・三角定規を組み合わせた図（std）・角のわかる三角形の面積と辺（ang）。 */
import { qadd } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { polar, type P2 } from '../../figure/geom.ts';
import type { Scene } from '../../figure/scene.ts';
import { quiz, steps, why, type Builder } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import { lenOf, sqOf, whySpecial, type Len, type Part } from '../../kit/pythag.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { radd, rmul, rroot, rsub, rnum, type Rad } from '../../math/radical.ts';
import { Fig, M, N, T, about, ap, calcG, cm, cm2, cut, near, rLen, ratio, tidy, tri, type Job, type Part1 } from './base.ts';
import { LF } from './basic.ts';
import { draw, tall, type Geo, type Look } from './fig.ts';

const R3 = Math.sqrt(3);
const G = '特別な三角形';

/* ---- sp：1辺から、ほかの2辺 ---- */

const SP = ['l45', 'h45', 's30', 'm30', 'h30'] as const;
type Sp = (typeof SP)[number];
function spJob(t: Sp, a: Len): Job {
  const is45 = t === 'l45' || t === 'h45';
  const P: Record<string, P2> = is45 ? { A: [0, 1], B: [1, 0], C: [0, 0] } : { A: [0, R3], B: [1, 0], C: [0, 0] };
  const g: Geo = { P, segs: ['AB', 'BC', 'CA'], h: 206 };
  /* 30：B が 60°、A が 30°。BC が 1、CA が √3、AB が 2 */
  const sides: [string, string, string] = ['BC', 'CA', 'AB'];
  const known = t === 'l45' || t === 's30' ? 'BC' : t === 'm30' ? 'CA' : 'AB';
  const rest = sides.filter((s) => s !== known);
  const angs = is45 ? [{ a: 'ACB', right: true }, { a: 'CAB', v: '45°' }, { a: 'ABC', v: '45°' }] : [{ a: 'ACB', right: true }, { a: 'CAB', v: '30°' }, { a: 'ABC', v: '60°' }];
  const base = (): Fig => new Fig(g, { angs, labs: { [known]: a.s, [rest[0]]: '?', [rest[1]]: '?' }, alt: `角 C が直角の三角形 ABC。角 A は ${is45 ? 45 : 30}度、角 B は ${is45 ? 45 : 60}度。${known} は ${T(a)}cm` });
  const nmK = known,
    [r1, r2] = rest;
  return {
    text: `${is45 ? '45°・45°・90°' : '30°・60°・90°'}の三角形で、${nmK}＝${T(a)}cm のときの2辺`,
    ask: { text: `$∠C=90°$、$∠A=${is45 ? 45 : 30}°$ の直角三角形 $ABC$ で、$${nmK}=${a.s}'cm'$ のとき、$${r1}$ と $${r2}$ の長さを求めよう。` },
    start: `$${r1}$ と $${r2}$ の長さを求める`,
    pic: () => base().at({}),
    solve() {
      const f = base(),
        b = steps();
      b.start([], { label: '問題の図', desc: `角がわかっている直角三角形。わかっている辺は、$${nmK}$ の1つだけ`, goal: `$${r1}$ と $${r2}$ の長さを求める`, fig: f.at({}) });
      const names3 = is45 ? { BC: '1', CA: '1', AB: '√{2}' } : { BC: '1', CA: '√{3}', AB: '2' };
      const okr = is45 ? '$BC:CA:AB=1:1:√{2}$' : '$BC:CA:AB=1:√{3}:2$';
      b.add(say(is45 ? '$BC:CA:AB=1:1:√{2}$' : '$BC:CA:AB=1:√{3}:2$'), {
        label: '3辺の比を書きこむ',
        goal: '角の大きさから、3辺の比を決める',
        desc: is45 ? '角 $45°$・$45°$・$90°$ なので、比は $1:1:√{2}$。斜辺が $√{2}$' : '角 $30°$・$60°$・$90°$ なので、比は $1:√{3}:2$。$30°$ の向かいが $1$、斜辺が $2$',
        why: whySpecial(is45 ? '45' : '30'),
        quiz: chooseVal('3辺の比は、どれ？', okr, is45 ? [['$BC:CA:AB=1:√{3}:2$', 'それは、$30°$・$60°$・$90°$ のときの比だよ'], ['$BC:CA:AB=1:1:2$', '斜辺が2辺の和と同じだと、三角形がつぶれてしまうよ'], ['$BC:CA:AB=√{2}:√{2}:1$', 'いちばん長いのは、斜辺 $AB$ だよ']] : [['$BC:CA:AB=1:2:√{3}$', '$√{3}$ はおよそ $1.73$。いちばん長い斜辺は、どちらかな'], ['$BC:CA:AB=1:1:√{2}$', 'それは、$45°$ の三角形の比だよ'], ['$BC:CA:AB=√{3}:1:2$', '小さい角の向かいの辺ほど、短いよ']]),
        fig: f.at({ tri: sides, pens: is45 ? ['a', 'a', 'b'] : ['a', 'c', 'b'], labs: names3 }),
      });
      const sp = (w: string): Len => ratio(b, f, { t: is45 ? '45' : '30', sides, known, v: a, want: w, label: `${w}を比で求める`, goal: `$${nmK}$ と $${w}$ の比を使って、$${w}$ を求める`, desc: is45 && nmK !== 'AB' && w !== 'AB' ? `比が $1:1$ なので、$${nmK}$ と同じ長さ` : `$${nmK}$ と $${w}$ の、比の数をならべて書く`, why: why('比を使うと、なぜ長さが出るの？', '角が同じ直角三角形は、どれも形が同じ（相似）。大きさがちがっても、辺の比は変わらない。', [{ fig: draw({ P: { ...Object.fromEntries(Object.entries(P).map(([k, p]) => [k, p])), D: [0, P.A[1] * 0.5], E: [0.5, 0] }, segs: ['AB', 'BC', 'CA', 'DE'], names: '-', h: 170 }, { more: [{ s: 'DE', pen: 'b' }], angs: [{ a: 'ACB', right: true }], alt: '大きさのちがう、同じ形の直角三角形が重なった図' }), note: '小さくしても、3辺の比は同じ' }], '**角の大きさがわかっているとき**だけ使える。見た目だけで、$1:2:√{3}$ と決めないこと。') });
      const x1 = sp(r1);
      const x2 = is45 && t === 'l45' && r1 === 'CA' ? sp(r2) : is45 && r2 === 'CA' ? ratio(b, f, { t: '45', sides, known: 'BC', v: x1, want: 'CA', label: 'CAは等しい辺', goal: '$CA$ の長さを求める', desc: '$45°$ の角が2つある二等辺三角形なので、$BC=CA$' }) : sp(r2);
      const L: Record<string, Len> = { [known]: a, [r1]: x1, [r2]: x2 };
      return b.done({
        answer: `$${r1}=${x1.s}'cm'$、$${r2}=${x2.s}'cm'$`,
        check: `三平方の定理でたしかめると、$BC^2+CA^2=${nMx(sqOf(L.BC))}+${nMx(sqOf(L.CA))}=${nMx(qadd(sqOf(L.BC), sqOf(L.CA)))}$、$AB^2=${nMx(sqOf(L.AB))}$ で、等しい。`,
        doneGoal: '残りの2辺がわかった！',
      });
    },
  };
}
const sp: Part1 = {
  kind: {
    k: 'sp',
    name: '1辺から2辺',
    group: G,
    sub: '45°・45°・90°と30°・60°・90°',
    form: '{a}\nの長さが {0} cm のとき、残りの2辺は？',
    f: [LF('わかっている辺')],
    o: [{ name: 'わかっている辺', items: [{ v: 'l45', t: '45°の三角形の、等しい辺' }, { v: 'h45', t: '45°の三角形の、斜辺' }, { v: 's30', t: '30°60°の三角形の、最短の辺' }, { v: 'm30', t: '30°60°の三角形の、60°の向かい' }, { v: 'h30', t: '30°60°の三角形の、斜辺' }] }],
    ex: [vals('sp', [4], ['l45']), vals('sp', [8], ['h30']), vals('sp', [6], ['h45']), vals('sp', [6], ['m30']), vals('sp', [5], ['s30'])],
    preview: (v) => sp.read(v).pic!(),
  },
  read: (v) => spJob(rOpt(v, 0, SP), okRoot(rLen(v, 0, 'わかっている辺', { max: 200 }))),
};
/** √2・√3 をかけても、式が長くなりすぎない長さだけを受ける */
function okRoot(l: Len): Len {
  if (l.v[0].n > 300 || (l.v[0].c.d > 1 && l.v[0].n > 1)) throw new UserError('長さは、6 や 4√3 や 2.5 のような、もう少し簡単な数にしてください');
  return l;
}

/* ---- std：三角定規を2枚組み合わせた図 ---- */

const STD = ['quad', 'tri60', 'tri30'] as const;
type Std = (typeof STD)[number];
function stdJob(t: Std, a: Len): Job {
  const b0 = N(a);
  if (t === 'quad') {
    const s = 1,
      d = Math.SQRT2;
    /* △ABC は ∠B=90°、AB=BC。△ACD は ∠ACD=90°、∠CAD=60° */
    const A: P2 = [0, s],
      B: P2 = [0, 0],
      C: P2 = [s, 0];
    const D: P2 = [C[0] + (d * R3) / Math.SQRT2, C[1] + (d * R3) / Math.SQRT2];
    const g: Geo = { P: { A, B, C, D }, segs: ['AB', 'BC', 'CD', 'DA', 'AC'], h: 224 };
    const base = (): Fig => new Fig(g, { labs: { AB: a.s, CD: '?', DA: '?' }, angs: [{ a: 'ABC', right: true }, { a: 'ACD', right: true }, { a: 'BAC', v: '45°' }, { a: 'CAD', v: '60°' }], alt: `直角二等辺三角形 ABC と、角 CAD が60度の直角三角形 ACD を、辺 AC でくっつけた四角形 ABCD。AB は ${T(a)}cm` });
    return {
      text: `三角定規2枚の四角形で、AB＝${T(a)}cm のときの AD と CD`,
      ask: { text: `1組の三角定規を、辺 $AC$ でぴったり合わせて、四角形 $ABCD$ を作った。$AB=BC=${a.s}'cm'$、$∠ABC=∠ACD=90°$、$∠CAD=60°$ のとき、$AD$ と $CD$ の長さを求めよう。` },
      start: '$AD$ と $CD$ の長さを求める',
      pic: () => base().at({}),
      solve() {
        const f = base(),
          b = steps();
        b.start([], { label: '問題の図', desc: '長さがわかっているのは、左下の三角形だけ', goal: '$AD$ と $CD$ の長さを求める', fig: f.at({}) });
        sharedStep(b, 'AC', '2枚の三角形に**共通な辺** $AC$ がわかれば、右の三角形も求められる', f.set({ more: [{ s: 'AC', pen: 'b', w: 3.6 }], fills: [{ p: 'ABC', pen: 'a' }, { p: 'ACD', pen: 'c' }] }), ['AD', 'CD']);
        f.look.fills = [];
        const ac = ratio(b, f, { t: '45', sides: ['AB', 'BC', 'AC'], known: 'AB', v: a, want: 'AC', label: '45°の三角形でAC', goal: '$△ABC$ の比を使って、$AC$ を求める' });
        const ad = ratio(b, f, { t: '30', sides: ['AC', 'CD', 'DA'], known: 'AC', v: ac, want: 'DA', name: { DA: 'AD' }, label: '30°60°の三角形でAD', goal: '$△ACD$ の比を使って、$AD$ を求める', desc: '$∠D=30°$。$30°$ の向かいの $AC$ が $1$、斜辺 $AD$ が $2$' });
        const cd = ratio(b, f, { t: '30', sides: ['AC', 'CD', 'DA'], known: 'AC', v: ac, want: 'CD', name: { DA: 'AD' }, label: '同じ三角形でCD', goal: '$△ACD$ の比を使って、$CD$ を求める', desc: '$60°$ の向かいの $CD$ が $√{3}$', why: whySpecial('30') });
        b.add([eq('AD', ad.s), eq('CD', cd.s)], { label: '答えをまとめる', goal: '求めた長さを、図でたしかめる', desc: '共通な辺 $AC$ を、橋わたしに使った', fig: f.set({}), fresh: true });
        return b.done({ answer: `$AD=${ad.s}'cm'$、$CD=${cd.s}'cm'$`, check: `$△ACD$ で、$AC^2+CD^2=${about(N(ac) ** 2)}+${about(N(cd) ** 2)}=${about(N(ad) ** 2)}$。$AD^2$ と等しいので、三平方の定理が成り立っている。`, doneGoal: '共通な辺を使って、長さがわかった！' });
      },
    };
  }
  /* △ABC：∠B＝45°、∠C＝60° か 30°。AB がわかっている */
  const c = t === 'tri60' ? 60 : 30;
  const H = 1,
    hc = c === 60 ? 1 / R3 : R3;
  const P: Record<string, P2> = { A: [0, H], B: [-H, 0], C: [hc, 0], H: [0, 0] };
  const g: Geo = { P, segs: ['AB', 'BC', 'CA'], names: 'ABC', h: 222, box: { y0: 62 } };
  const base = (): Fig => new Fig(g, { labs: { AB: a.s, CA: '?' }, angs: [{ a: 'ABC', v: '45°' }, { a: 'ACB', v: `${c}°` }], alt: `角 B が45度、角 C が${c}度の三角形 ABC。AB は ${T(a)}cm` });
  return {
    text: `∠B＝45°、∠C＝${c}°の三角形で、AB＝${T(a)}cm のとき`,
    ask: { text: `$∠B=45°$、$∠C=${c}°$、$AB=${a.s}'cm'$ の $△ABC$ がある。$AC$ と $BC$ の長さを求めよう。` },
    start: '$AC$ と $BC$ の長さを求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        b = steps();
      b.start([], { label: '問題の図', desc: `直角が無いので、このままでは比が使えない。$∠A=180°-45°-${c}°=${135 - c}°$`, goal: '$AC$ と $BC$ の長さを求める', fig: f.at({}) });
      f.set({ help: ['AH'], names: 'ABCH', angs: [{ a: 'AHB', right: true }, { a: 'AHC', right: true }] });
      b.add(say('頂点 $A$ から $BC$ に、垂線 $AH$ をひく'), {
        label: '垂線をひく',
        goal: '特別な直角三角形を、2つ作る',
        desc: `$45°$ の三角形と、$30°$・$60°$ の三角形に分かれる`,
        quiz: quiz('どんな線をひくと、比が使える？', '頂点 $A$ から $BC$ への垂線', [['$∠A$ の二等分線', `角が半分になるだけで、$45°$ や $${c}°$ の直角三角形はできないよ`], ['$BC$ の真ん中と $A$ を結ぶ線', '直角ができないよ'], ['頂点 $B$ から $AC$ への垂線', `直角はできるけれど、$∠B$ の $45°$ が、2つに分かれてしまうよ`]]),
        why: why('なぜ、Aから垂線をひくの？', `$45°$ と $${c}°$ の角を**そのまま残して**、直角を作れるから。`, [{ fig: f.at({ fills: [{ p: 'ABH', pen: 'a', fill: 0.24 }, { p: 'ACH', pen: 'c', fill: 0.24 }] }), note: '左は正方形の半分、右は正三角形の半分の形' }], '三角形の角がわかっているときは、わかっている角を分けないように垂線をひく。'),
        fig: f.at({ fills: [{ p: 'ABH', pen: 'a' }, { p: 'ACH', pen: 'c' }] }),
      });
      const h = ratio(b, f, { t: '45', sides: ['BH', 'AH', 'AB'], known: 'AB', v: a, want: 'AH', label: '45°の三角形でAH', goal: '左の $△ABH$ の比を使って、$AH$ を求める', desc: '$AB$ は斜辺。$AH$ は、直角をはさむ辺' });
      f.look = f.mix({ labs: { BH: h.s } });
      const sides: [string, string, string] = c === 60 ? ['HC', 'AH', 'CA'] : ['AH', 'HC', 'CA'];
      const ac = ratio(b, f, { t: '30', sides, known: 'AH', v: h, want: 'CA', name: { CA: 'AC' }, label: `${c}°の三角形でAC`, goal: '右の $△ACH$ の比を使って、$AC$ を求める', desc: c === 60 ? '$AH$ は $60°$ の向かいなので $√{3}$、$AC$ は斜辺なので $2$' : '$AH$ は $30°$ の向かいなので $1$、$AC$ は斜辺なので $2$' });
      const ch = ratio(b, f, { t: '30', sides, known: 'AH', v: h, want: 'HC', name: { CA: 'AC', HC: 'CH' }, label: '同じ三角形でCH', goal: '右の $△ACH$ の比を使って、$CH$ を求める', desc: c === 60 ? '$CH$ は $30°$ の向かいなので $1$' : '$CH$ は $60°$ の向かいなので $√{3}$', why: null });
      const bc = lenOf(radd(h.v, ch.v));
      b.add(eq('BC', `${h.s}+${ch.s}`), {
        label: 'BCはBH＋CH',
        goal: '2つに分けた長さをたして、$BC$ を求める',
        desc: `$45°$ の三角形では $BH=AH=${h.s}$。√ の中がちがうので、これ以上まとめられない`,
        why: why('√の和は、まとめられないの？', '√ の中の数がちがうときは、文字のちがう項と同じで、1つにまとめられない。', [{ text: `$${h.s}$ はおよそ $${cut(N(h))}$、$${ch.s}$ はおよそ $${cut(N(ch))}$。たすと、およそ $${tidy(cut(N(h)) + cut(N(ch)))}$。` }], '√ の中どうしをたさないこと。'),
        fig: f.set({ labs: { AH: h.s, BC: { v: bc.s, dim: 42, hot: true } } }),
        quiz: chooseVal('$BC$ の長さは、どれ？', M(bc.s), [[M(ch.s), '$BH$ もたそう。$BH=AH$ だよ'], [M(lenOf(rmul(h.v, rroot(4))).s), '$BH$ と $CH$ は、同じ長さではないよ'], [M(`${ac.s}+${h.s}`), '$BC$ は、$BH$ と $CH$ を合わせた長さだよ']]),
        fresh: true,
      });
      return b.done({ answer: `$AC=${ac.s}'cm'$、$BC=${/[+-]/.test(bc.s) ? `(${bc.s})` : bc.s}'cm'$`, check: `およその数にすると、$AB≒${about(b0)}$、$AC≒${about(N(ac))}$、$BC≒${about(N(bc))}$。大きい角の向かいほど長くなっている（$∠A=${135 - c}°$ の向かいの $BC$ がいちばん長い）。`, doneGoal: '2つの特別な三角形で、長さがわかった！' });
    },
  };
}
function sharedStep(b: Builder, s: string, d: string, fig: Scene, want: [string, string]): void {
  b.add(say(`2枚に共通な辺 #b{$${s}$} に注目する`), {
    label: '共通な辺に注目する',
    goal: 'わかっている三角形から、次の三角形へつなぐ',
    desc: d,
    quiz: quiz('先に、どの辺を求める？', `共通な辺 $${s}$`, [[`いきなり $${want[0]}$`, `$${want[0]}$ のある三角形は、まだ1辺もわかっていないよ`], [`いきなり $${want[1]}$`, `$${want[1]}$ のある三角形は、まだ1辺もわかっていないよ`]]),
    why: why('なぜ、共通な辺が大事なの？', `三角形の辺を求めるには、その三角形の辺が1つは必要。共通な辺は、**両方の三角形の辺**なので、橋わたしになる。`, [{ fig, note: `$${s}$ は、青い三角形の斜辺で、緑の三角形の、直角をはさむ辺` }]),
    fig,
  });
}
const std: Part1 = {
  kind: {
    k: 'std',
    name: '三角定規の図',
    group: G,
    sub: '2枚組み合わせた四角形・三角形',
    form: '{a} で、\nAB＝{0} cm のとき、残りの辺は？',
    f: [LF('AB')],
    o: [{ name: '図の形', items: [{ v: 'quad', t: '2枚を合わせた四角形ABCD' }, { v: 'tri60', t: '∠B＝45°、∠C＝60°の三角形' }, { v: 'tri30', t: '∠B＝45°、∠C＝30°の三角形' }] }],
    ex: [vals('std', [6], ['quad']), vals('std', [8], ['tri30']), vals('std', [6], ['tri60'])],
    preview: (v) => std.read(v).pic!(),
  },
  read: (v) => stdJob(rOpt(v, 0, STD), okRoot(rLen(v, 0, 'AB', { max: 200 }))),
};

/* ---- ang：2辺と間の角 → 面積・残りの辺 ---- */

const ANGS = [30, 45, 60, 120, 135, 150] as const;
function angJob(c: Len, a: Len, deg: number, want: 'area' | 'side'): Job {
  const obt = deg > 90,
    t = obt ? 180 - deg : deg;
  const x = N(c),
    y = N(a);
  const r = Math.max(x, y) / Math.min(x, y);
  if (r > 4.5) throw new UserError('2辺の長さがちがいすぎて、図にかけません。もう少し近い長さにしてください');
  const A = polar([0, 0], x, deg);
  const partB: Part = t === 30 ? '√3' : '1';
  const co = (p: Part): Rad => (t === 45 ? rroot(2, { n: 1, d: 2 }) : p === '√3' ? rroot(3, { n: 1, d: 2 }) : rroot(1, { n: 1, d: 2 }));
  const bh = lenOf(rmul(c.v, co(partB)));
  const hcR = obt ? radd(a.v, bh.v) : rsub(a.v, bh.v);
  const hc0 = near(rnum(hcR), 0),
    past = rnum(hcR) < -1e-9;
  const hc = lenOf(past ? rsub(bh.v, a.v) : hcR);
  if (want === 'side' && hc.v.length > 1) throw new UserError(`この数だと、垂線の足から C までの長さが ${T(hc)} となり、中学で習う形の答えになりません。${t === 45 ? 'AB を 3√2 のように √2 のつく数に' : t === 30 ? 'AB を 4√3 のように √3 のつく数に' : 'AB を √ の無い数に'}してみてください`);
  const P: Record<string, P2> = { A, B: [0, 0], C: [y, 0], H: [A[0], 0] };
  const room = Math.max(tall(a.s), obt && want === 'side' ? tall(hc.s) : 0);
  const g: Geo = { P, segs: ['AB', 'BC', 'CA'], names: 'ABC', h: 214 + room, box: { y0: 46 + room } };
  const base = (): Fig => new Fig(g, { labs: { AB: c.s, BC: { v: a.s, dim: 32 }, ...(want === 'side' ? { CA: '?' } : {}) }, angs: [{ a: 'ABC', v: `${deg}°` }], alt: `AB が ${T(c)}cm、BC が ${T(a)}cm、角 B が ${deg}度の三角形 ABC` });
  return {
    text: `2辺が ${T(c)}cm、${T(a)}cm、その間の角が ${deg}°の三角形の${want === 'area' ? '面積' : '残りの辺'}`,
    ask: { text: `$AB=${c.s}'cm'$、$BC=${a.s}'cm'$、$∠B=${deg}°$ の $△ABC$ の${want === 'area' ? '面積' : '、辺 $AC$ の長さ'}を求めよう。` },
    start: want === 'area' ? '$△ABC$ の面積を求める' : '$AC$ の長さを求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        b = steps();
      b.start([], { label: '問題の図', desc: want === 'area' ? '底辺を $BC$ と見ると、高さがわからない' : '直角が無いので、このままでは三平方の定理を使えない', goal: want === 'area' ? '$△ABC$ の面積を求める' : '$AC$ の長さを求める', fig: f.at({}) });
      const more = obt ? [{ s: 'BH', dash: true, pen: 'b' as const, w: 2 }] : past ? [{ s: 'CH', dash: true, pen: 'b' as const, w: 2 }] : [];
      f.look = f.mix({ help: hc0 ? [] : ['AH'], names: hc0 ? 'ABC' : 'ABCH', more, angs: [{ a: hc0 ? 'ACB' : 'AHB', right: true }, ...(obt ? [{ a: 'ABH', v: `${t}°`, pen: 'b' as const }] : [])] });
      if (hc0) {
        /* 垂線の足が C と重なる：はじめから、C が直角の特別な三角形 */
        f.look = f.mix({ labs: { BC: a.s } });
      }
      const Hn = hc0 ? 'C' : 'H';
      const HL = hc0 ? 'CA' : 'AH';
      b.add(say(hc0 ? '垂線の足は、ちょうど点 $C$ と重なる。$∠C=90°$' : `頂点 $A$ から${obt || past ? '、$BC$ をのばした直線' : ' $BC$ '}に、垂線 $AH$ をひく`), {
        label: '高さをひく',
        goal: `$${deg}°$ の角を使って、特別な直角三角形を作る`,
        desc: hc0 ? `$BC$ が、$AB$ のちょうど比の分の長さになっている` : obt ? `三角形の外に高さが来る。外がわの角 $∠ABH$ は $180°-${deg}°=${t}°$` : `$△ABH$ は、$${t}°$ の角をもつ直角三角形になる`,
        quiz: quiz('まず、どんな線をひく？', obt || past ? '$A$ から、$BC$ をのばした直線への垂線' : '$A$ から $BC$ への垂線', [['$BC$ の真ん中と $A$ を結ぶ線', '直角ができるとはかぎらないよ'], ['$∠B$ の二等分線', `$${deg}°$ の角が分かれてしまうよ`], obt ? ['$B$ から $AC$ への垂線', `$${deg}°$ の角が、2つに分かれてしまうよ`] : ['$C$ から、$BC$ に垂直な線', '頂点 $A$ を通る高さが、必要だよ']]),
        why: why('なぜ、垂線をひくの？', '特別な直角三角形の比や三平方の定理は、**直角三角形**にしか使えない。直角を、自分で作る。', [{ fig: f.at({ tri: ['B' + Hn, HL, 'AB'] }), note: obt ? `$∠B$ が $90°$ より大きいので、高さは三角形の外。外がわの角は $${t}°$` : `$${t}°$ の角が、そのまま使える` }], obt ? '高さは、三角形の中にあるとはかぎらない。底辺をのばして考えよう。' : '見た目が直角に見えても、直角の印が無ければ、直角と決めつけない。'),
        fig: f.at({ fills: [{ p: 'AB' + Hn, pen: 'b' }] }),
      });
      const S: [string, string, string] = t === 45 ? ['B' + Hn, HL, 'AB'] : t === 60 ? ['B' + Hn, HL, 'AB'] : [HL, 'B' + Hn, 'AB'];
      const nmH: Record<string, string> = hc0 ? { CA: 'AC' } : {};
      const d1 = t === 45 ? '$AB$ が斜辺で $√{2}$、直角をはさむ辺が $1$' : t === 60 ? `$${hc0 ? 'AC' : 'AH'}$ は $60°$ の向かいで $√{3}$、斜辺 $AB$ が $2$` : `$${hc0 ? 'AC' : 'AH'}$ は $30°$ の向かいで $1$、斜辺 $AB$ が $2$`;
      const h = ratio(b, f, { t: t === 45 ? '45' : '30', sides: S, known: 'AB', v: c, want: HL, name: nmH, label: hc0 ? '比でACを求める' : '比で高さを求める', goal: `$${t}°$ の直角三角形の比で、$${hc0 ? 'AC' : 'AH'}$ を求める`, desc: d1 });
      if (want === 'area') {
        const src = `[1/2]×${a.s}×${h.s}`;
        const s = calcG(b, src, {
          label: '面積を求める',
          goal: '底辺×高さ÷2 で、面積を求める',
          first: `底辺は $BC=${a.s}$、高さは $${hc0 ? 'AC' : 'AH'}=${h.s}$`,
          q: '面積を求める式は、どれ？',
          asForm: true,
          ng: [[`[1/2]×${a.s}×${c.s}`, '$AB$ はななめの辺。高さは、底辺に垂直な $' + (hc0 ? 'AC' : 'AH') + '$ だよ'], near(2 * N(h), N(c)) ? (near(N(bh), N(a)) ? null : [`[1/2]×${bh.s}×${h.s}`, 'それは、$△AB' + (hc0 ? 'C' : 'H') + '$ の面積だよ。底辺は $BC$']) : [`${a.s}×${h.s}`, '三角形なので、半分にするのをわすれないで'], obt && !near(N(bh), N(a)) ? [`[1/2]×(${a.s}+${bh.s})×${h.s}`, '底辺は $BC$。のばした部分は、三角形の外だよ'] : null],
          fig: f.set({ fills: [{ p: 'ABC', pen: 'b', fill: 0.2 }] }),
          why: why('底辺と高さは、どれ？', '高さは、底辺と**垂直**な長さ。ななめの辺 $AB$ は、高さではない。', [{ fig: f.at({ more: [{ s: 'BC', pen: 'a', w: 3.6 }, { s: HL, pen: 'c', w: 3.6, dash: false }] }), note: '青が底辺、緑が高さ' }]),
        });
        return b.done({ answer: cm2(s.s), check: `${near(N(h), Math.round(N(h))) ? '' : `およその数でたしかめる。高さは${ap(N(h))}、面積は $${about(y)}×${about(N(h))}÷2$ で、およそ $${tidy((Number(about(y)) * Number(about(N(h)))) / 2)}'cm'^2$。`}もし $∠B$ が $90°$ なら $${about((x * y) / 2)}'cm'^2$ なので、それより小さい。`, doneGoal: '面積がわかった！' });
      }
      if (hc0) return b.done({ answer: `$AC=${h.s}'cm'$`, check: `$BC^2+AC^2=${about(y * y)}+${about(N(h) ** 2)}=${about(x * x)}$ で、$AB^2$ と等しい。$∠C=90°$ になっている。`, doneGoal: '残りの辺がわかった！' });
      const BH = ratio(b, f, { t: t === 45 ? '45' : '30', sides: S, known: 'AB', v: c, want: 'BH', label: '比でBHも求める', goal: `同じ三角形で、$BH$ を求める`, desc: t === 45 ? '$BH$ も、直角をはさむ辺なので $1$' : t === 60 ? '$BH$ は $30°$ の向かいで $1$、斜辺が $2$' : '$BH$ は $60°$ の向かいで $√{3}$、斜辺が $2$', why: null });
      const src = obt ? `${BH.s}+${a.s}` : past ? `${BH.s}-${a.s}` : `${a.s}-${BH.s}`;
      f.look = f.mix({ labs: { HC: { v: hc.s, ...(obt ? { dim: 36 } : {}) }, ...(obt ? { BC: a.s } : {}) } });
      b.add(eq('CH', `${src}=${hc.s}`), {
        label: 'CHの長さを求める',
        goal: '右の直角三角形の、もう1辺を求める',
        desc: obt ? '$H$ は $BC$ をのばした所にあるので、$BH$ と $BC$ をたす' : past ? '$H$ は $C$ より先にあるので、$BH$ から $BC$ をひく' : '$BC$ から $BH$ をひいた残り',
        fig: f.at({ more: [{ s: 'HC', pen: 'a', w: 3.6 }] }),
        fresh: true,
        quiz: chooseVal('$CH$ を求める式は、どれ？', M(src), [[M(obt ? `${a.s}-${BH.s}` : `${a.s}+${BH.s}`), '点 $H$ が、$B$ から見てどちらにあるかを、図でたしかめよう'], [M(`${a.s}÷2`), '垂線が、底辺を真ん中で分けるとはかぎらないよ']]),
        why: why('たすの？ ひくの？', obt ? '$∠B$ が $90°$ より大きいので、$H$ は $B$ の外がわ。$H$ から $C$ までは、$BH$ と $BC$ がつながった長さ。' : '図の上で、$H$ がどこにあるかを見て決める。', [{ fig: f.at({ more: [{ s: 'HC', pen: 'a', w: 3.6 }] }), note: `$CH=${hc.s}$` }], '公式としておぼえるより、**図に長さを書きこむ**ほうが、まちがえない。'),
      });
      f.look = f.mix({ labs: { BC: null, HC: { v: hc.s, dim: undefined } } });
      const ac = tri(b, f, { legs: ['HC', 'AH'], hyp: 'CA', v: { HC: hc, AH: h }, name: { CA: 'AC', HC: 'CH' }, label: '三平方の定理でAC', goal: '直角三角形 $ACH$ で、斜辺 $AC$ を求める' });
      const big = obt ? 'より長い' : 'より短い';
      return b.done({ answer: `$AC=${ac.s}'cm'$`, check: `もし $∠B=90°$ なら、$AC$ はおよそ $${about(Math.hypot(x, y))}'cm'$。$∠B=${deg}°$ なので、それ${big}およそ $${about(N(ac))}'cm'$ で合っている。`, doneGoal: '残りの辺がわかった！' });
    },
  };
}
const ang: Part1 = {
  kind: {
    k: 'ang',
    name: '2辺と間の角',
    group: G,
    sub: '60°・120°などの面積、残りの辺',
    form: 'AB＝{0} cm、BC＝{1} cm、\n∠B＝{a} の三角形の {b}',
    f: [LF('AB'), LF('BC')],
    o: [{ name: '角の大きさ', items: ANGS.map((d) => ({ v: `${d}`, t: `${d}°` })) }, { name: '求めるもの', items: [{ v: 'area', t: '面積' }, { v: 'side', t: 'ACの長さ' }] }],
    ex: [vals('ang', [8, 10], ['60', 'area']), vals('ang', [6, 5], ['120', 'area']), vals('ang', [6, 8], ['60', 'side']), vals('ang', ['3√{2}', 7], ['135', 'side'])],
    preview: (v) => ang.read(v).pic!(),
  },
  read(v) {
    const d = Number(rOpt(v, 0, ANGS.map(String)));
    return angJob(okRoot(rLen(v, 0, 'AB', { max: 200 })), okRoot(rLen(v, 1, 'BC', { max: 200 })), d, rOpt(v, 1, ['area', 'side']));
  },
};

export const SPEC: Part1[] = [sp, std, ang];
export type { Look };
export { cm };
