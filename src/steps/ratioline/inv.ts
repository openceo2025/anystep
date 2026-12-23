/* 平行線を2回使う図（nest）と、長さから平行かどうかをたしかめる問題（定理の逆：inv・inv3）。 */
import { UserError } from '../../core/step.ts';
import { dist, lerpP, polar, type P2 } from '../../figure/geom.ts';
import { arc } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { Q, fL, isLow, less, low, nt, nv, opt, qadd, qeq, qnum, qsub, rLen, type Job, type Part, type Rat } from './base.ts';
import { Desk, Pic, ghost, place, triOf, triOk, type Fill, type Lab } from './fig.ts';
import { prop, t4 } from './prop.ts';
import { G_TRI, clamp, whyPyrPart } from './tri.ts';

/* ==== 平行線を2回使う ==== */

interface NestP {
  AD: Rat;
  DB: Rat;
  w: 'AF' | 'FD';
}
const readNest = (v: Vals): NestP => {
  const t = { AD: rLen(v, 0, 'AD'), DB: rLen(v, 1, 'DB'), w: rOpt(v, 0, ['af', 'fd'] as const).toUpperCase() as 'AF' | 'FD' };
  const r = qnum(t.AD) / qnum(t.DB);
  if (r > 20 || r < 0.05) throw new UserError('AD と DB の長さがちがいすぎて、図がかけません。もっと近い長さにしてください');
  return t;
};
function nestDesk(t: NestP): Desk {
  const k = clamp(qnum(t.AD) / qnum(qadd(t.AD, t.DB)), 0.34, 0.78);
  const A: P2 = [128, 202],
    B: P2 = [50, 28],
    C: P2 = [292, 28];
  const D = lerpP(A, B, k),
    E = lerpP(A, C, k),
    F = lerpP(A, D, k);
  const d = new Desk(new Pic({ P: { A, B, C, D, E, F }, h: 226, edges: ['AB', 'AC', 'BC', 'DE', 'DC', 'FE'], alt: '三角形 ABC で、DE と BC、FE と DC がそれぞれ平行な図。F は AD の上の点' }));
  d.put('AD', nv(t.AD));
  d.put('DB', nv(t.DB));
  d.put(t.w, 'x', 'e');
  d.par = [['DE', 1], ['BC', 1], ['FE', 2], ['DC', 2]];
  return d;
}
const nest: Part = {
  kind: {
    k: 'nest',
    name: '平行線を2回使う',
    group: G_TRI,
    sub: 'DE//BC と FE//DC',
    form: '△ABC で、D は AB 上、\nE は AC 上、F は AD 上の点\nDE // BC、FE // DC\nAD = {0} cm　DB = {1} cm\nこのとき、{a} は？',
    f: [fL('AD'), fL('DB')],
    o: [opt('求める線分', [['af', 'AF'], ['fd', 'FD']])],
    ex: [vals('nest', [6, 3], ['af']), vals('nest', [10, 15], ['fd']), vals('nest', [9, 3], ['fd'])],
    preview: (v) => nestDesk(readNest(v)).look(),
  },
  read(v): Job {
    const t = readNest(v);
    const g = `$AD=${nv(t.AD)}'cm'$、$DB=${nv(t.DB)}'cm'$`;
    return {
      text: `DE//BC、FE//DC AD=${nt(t.AD)} DB=${nt(t.DB)} → ${t.w}`,
      ask: { text: `$△ABC$ の辺 $AB$ 上に点 $D$、辺 $AC$ 上に点 $E$、線分 $AD$ 上に点 $F$ があり、$DE//BC$、$FE//DC$ である。\n${g} のとき、$${t.w}$ の長さ $x'cm'$ を求めよう。` },
      start: '2組の平行線で、比を順に渡していく',
      solve() {
        const b = steps(),
          d = nestDesk(t),
          seen = new Set<string>();
        const [m, n] = low(t.AD, t.DB);
        const F1: Fill[] = [
          { id: 'bg', t: 'ABC', pen: 'b', f: 0.13 },
          { id: 'sm', t: 'ADE', pen: 'a', f: 0.26 },
        ];
        const F2: Fill[] = [
          { id: 'bg', t: 'ADC', pen: 'b', f: 0.13 },
          { id: 'sm', t: 'AFE', pen: 'a', f: 0.26 },
        ];
        b.start(say(`${g}\n求めるのは $#e{x}=${t.w}$`), { label: '図に書きこむ', goal: '分かっている長さを、図に書く', desc: '平行な線が2組ある。印が1つの組と、2つの組を見分けよう', fig: d.look() });
        const p1: Lab[] = [{ s: 'AE', r: `${m}`, rpen: 'a' }, { s: 'EC', r: `${n}`, rpen: 'b' }];
        const f1 = d.look({ fill: F1 });
        b.group({
          label: '大きい三角形で見る',
          goal: 'DE//BC を使って、AE：EC を求める',
          desc: '$△ABC$ で $DE//BC$ だから、$AE:EC$ は $AD:DB$ と等しい',
          quiz: choose('$DE//BC$ から分かる、等しい比は？', '$AD:DB=AE:EC$', [['$AD:DB=DE:BC$', '$DE$ と $BC$ は三角形の辺。$DB$ とは対応しないよ'], ['$AD:AB=AE:EC$', '左は「一部と全体」、右は「上と下」。くらべる場所をそろえよう']]),
        });
        b.step(ctr('#a{AE}:#b{EC}=#a{AD}:#b{DB}'), { label: '比の式を書く', desc: '平行線 $DE$ が、$AB$ と $AC$ を同じ比に切り分ける', fig: f1, ...ghost(f1, d.pic.pts('ADE'), d.pic.pts('ABC'), 'a'), why: whyPyrPart(new Pic({ ...d.pic.o, edges: ['AB', 'AC', 'BC', 'DE'], P: { A: d.pic.P.A, B: d.pic.P.B, C: d.pic.P.C, D: d.pic.P.D, E: d.pic.P.E } }), 'G') });
        b.step(ctr(`#a{AE}:#b{EC}=#a{${nv(t.AD)}}:#b{${nv(t.DB)}}${isLow(t.AD, t.DB) ? '' : `=#a{${m}}:#b{${n}}`}`), { label: '長さを入れる', desc: `$AC$ は、$E$ で $${m}:${n}$ に分かれる`, fig: d.look({ fill: F1, hi: [{ s: 'AE', pen: 'a', hot: true }, { s: 'EC', pen: 'b', hot: true }], labs: p1 }) });
        const p2: Lab[] = [{ s: 'AF', r: `${m}`, rpen: 'a' }, { s: 'FD', r: `${n}`, rpen: 'b' }];
        const f2 = d.look({ fill: F2, labs: p1 });
        b.group({
          label: '小さい三角形で見る',
          goal: '同じ AE：EC を使って、AF：FD を求める',
          desc: '$△ADC$ で $FE//DC$ だから、$AF:FD$ も $AE:EC$ と等しい',
          quiz: choose('$FE//DC$ は、どの三角形の中の平行線？', '$△ADC$', [['$△ABC$', '$DC$ を1つの辺にもつ三角形をさがそう'], ['$△DBC$', '$FE$ が中に入っている三角形をさがそう']]),
        });
        b.step(ctr('#a{AF}:#b{FD}=#a{AE}:#b{EC}'), { label: '比の式を書く', desc: '$△ADC$ の中にも、ピラミッド形がある', fig: f2, ...ghost(f2, d.pic.pts('AFE'), d.pic.pts('ADC'), 'a'), why: why('$AE:EC$ を、2回使っていいの？', '$AE$ と $EC$ は、**2つのピラミッド形が両方とももつ辺**。だから、上で分かった比を、そのまま次に渡せる。', [{ play: [d.pic.scene({ fill: F1, hi: [{ s: 'AE', pen: 'a' }, { s: 'EC', pen: 'b' }] }), d.pic.scene({ fill: F2, hi: [{ s: 'AE', pen: 'a' }, { s: 'EC', pen: 'b' }] })], note: 'どちらの三角形でも、右の辺は $AC$' }]) });
        b.step(ctr(`#a{AF}:#b{FD}=#a{${m}}:#b{${n}}`), { label: '比を書きこむ', desc: `$AD$ も、$F$ で $${m}:${n}$ に分かれる`, fig: d.look({ fill: F2, hi: [{ s: 'AF', pen: 'a', hot: true }, { s: 'FD', pen: 'b', hot: true }], labs: [...p1, ...p2] }) });
        const k = t.w === 'AF' ? m : n,
          o = t.w === 'AF' ? n : m;
        const x = prop(b, d, [t4(t.w, null, t.w === 'AF' ? 'a' : 'b'), t4('AD', t.AD, 'd'), t4('', Q(k), t.w === 'AF' ? 'a' : 'b'), t4('', Q(m + n), 'd')], {
          x: 'x',
          label: '全体との比で表す',
          goal: `AD 全体をもとにして、${t.w} を求める式をつくる`,
          desc: `$AD$ 全体は $${m}+${n}=${m + n}$ にあたる。$${t.w}$ は $${k}$ にあたる`,
          look: { fill: F2.map((f) => ({ ...f, f: 0.1 })) },
          seen,
          quiz: choose(`$${t.w}:AD$ は、どれ？`, `$${k}:${m + n}$`, [[`$${m}:${n}$`, '$AD$ は全体の長さ。比の数も、全体の分にしよう'], [`$${m + n}:${k}$`, `$${t.w}$ のほうが、$AD$ より短いよ`], k !== o && [`$${o}:${m + n}$`, 'それは、もう1つの部分と全体の比だよ']]),
        });
        const r = qsub(t.AD, x);
        const [af, fd] = t.w === 'AF' ? [x, r] : [r, x];
        return b.done({ answer: `$x=${nv(x)}$`, check: `$AF=${nv(af)}$、$FD=${nv(fd)}$ なので、$AF:FD=${m}:${n}$。$AD:DB=${nv(t.AD)}:${nv(t.DB)}$ と同じ比になっている！`, doneGoal: '比を2回渡して、長さが求められた！' });
      },
    };
  },
};

/* ==== 平行かどうかをたしかめる ==== */

/** 「AD:AB=DE:BC だけでは平行と言えない」ことを、同じ長さの DE が2か所にとれる図で見せる。
 * n は、頂点・左下・右下・左の辺の点・右の辺の点の名前（ほかの頂点から見るときに、その問題の文字に合わせる） */
export function whyInv(n: string = 'ABCDE'): Why {
  const [a1, b1, c1, d1, e1] = [...n],
    de = d1 + e1,
    bc = b1 + c1;
  const a = 40,
    A0: P2 = [0, 0],
    B0 = polar(A0, 10, 219.5),
    C0 = polar(A0, 6.6, 219.5 + a);
  const D0 = lerpP(A0, B0, 0.6),
    E0 = lerpP(A0, C0, 0.6);
  const h = 6 * Math.cos((a * Math.PI) / 180),
    e2 = 2 * h - 0.6 * 6.6; // 垂線の足の反対がわ
  const G0 = lerpP(A0, C0, e2 / 6.6);
  const P: Record<string, P2> = place({ [a1]: A0, [b1]: B0, [c1]: C0, [d1]: D0, [e1]: E0, G: G0 }, { x0: 60, y0: 26, x1: 283, y1: 196 }, 0.01);
  const p = new Pic({ P, h: 220, edges: [a1 + b1, a1 + c1, bc], later: 'G', auxs: [de, d1 + 'G'], mute: 'G', alt: `三角形 ABC で、点 ${d1} から同じ長さの線分を、辺 ${a1 + c1} の2か所にひける図` });
  const r = dist(P[d1], P[e1]),
    dir = (q: P2): number => (Math.atan2(q[1] - P[d1][1], q[0] - P[d1][0]) * 180) / Math.PI;
  const [s, t] = [dir(P[e1]), dir(P.G)].sort((x, y) => x - y);
  const sweep = arc('rr', P[d1], r, s - 9, t + 9, { pen: 'g', dash: true, w: 2, enter: 'fade' });
  return why(
    `$${de}:${bc}$ が同じなら、平行と言える？`,
    `言えない。平行と決めるのは、**辺の上の分かれ方**（$${a1 + d1}:${d1 + b1}$ と $${a1 + e1}:${e1 + c1}$）が等しいとき。`,
    [
      {
        play: [p.scene({ hi: [{ s: de, pen: 'a' }], par: [[bc, 1]] }), p.scene({ hi: [{ s: de, pen: 'a', o: 0.35 }, { s: d1 + 'G', pen: 'e' }], pts: 'G', extra: [sweep] })],
        ms: 1600,
        note: `青と赤は、同じ長さ。でも、赤い線は $${bc}$ と平行ではない。長さの比だけでは、向きが決まらない`,
      },
    ],
    `$${a1 + d1}:${a1 + b1}=${de}:${bc}$ だけで、平行と決めないこと。`,
  );
}
/** 定理の逆が成り立つわけ：同じ比で分ける点は1つしかない */
function whyBack(p: Pic): Why {
  const { A, C } = p.P;
  const D = lerpP(A, p.P.B, 0.6);
  const at = (k: number): ReturnType<Pic['scene']> => new Pic({ ...p.o, P: { ...p.P, D, E: lerpP(A, C, k) } }).scene({ hi: [{ s: 'DE', pen: k === 0.6 ? 'a' : 'e' }], par: k === 0.6 ? [['DE', 1], ['BC', 1]] : [] });
  return why('比が等しいと、なぜ平行なの？', '$D$ から $BC$ に平行にひくと、$AC$ を同じ比に分ける点に着く。その比に分ける点は**1つだけ**だから、$DE$ がその平行線になる。', [{ play: [at(0.38), at(0.8), at(0.6)], note: '$E$ を動かすと、比がちょうど等しくなった所でだけ、平行になる' }]);
}
/** 比を1つ出す行。もう簡単になっていれば、書きなおさない */
const ratioLine = (a: string, c: string, x: Rat, y: Rat): string => `#a{${a}}:#b{${c}}=#a{${nv(x)}}:#b{${nv(y)}}${isLow(x, y) ? '' : `=#a{${low(x, y)[0]}}:#b{${low(x, y)[1]}}`}`;

interface Inv {
  AD: Rat;
  L: Rat;
  AE: Rat;
  R: Rat;
  l: 'DB' | 'AB';
  r: 'EC' | 'AC';
}
function readInv(v: Vals): Inv {
  const l = rOpt(v, 0, ['db', 'ab'] as const).toUpperCase() as Inv['l'],
    r = rOpt(v, 1, ['ec', 'ac'] as const).toUpperCase() as Inv['r'];
  const t: Inv = { AD: rLen(v, 0, 'AD'), L: rLen(v, 1, l), AE: rLen(v, 2, 'AE'), R: rLen(v, 3, r), l, r };
  if (l === 'AB' && !less(t.AD, t.L)) throw new UserError('AD は AB の一部です。AD を AB より短くしてください');
  if (r === 'AC' && !less(t.AE, t.R)) throw new UserError('AE は AC の一部です。AE を AC より短くしてください');
  return t;
}
function invDesk(t: Inv): Desk {
  const ab = t.l === 'AB' ? t.L : qadd(t.AD, t.L),
    ac = t.r === 'AC' ? t.R : qadd(t.AE, t.R);
  const x = qnum(ab),
    y = qnum(ac);
  /* 辺の長さがとてもちがうときも、三角形になるようにする */
  const s = place(triOf(Math.min(x, 1.8 * y), Math.min(y, 1.8 * x), null), { x0: 56, y0: 28, x1: 287, y1: 190 });
  const d = new Desk(new Pic({ P: { ...s, D: lerpP(s.A, s.B, clamp(qnum(t.AD) / x, 0.18, 0.82)), E: lerpP(s.A, s.C, clamp(qnum(t.AE) / y, 0.18, 0.82)) }, h: 214, edges: ['AB', 'AC', 'BC', 'DE'], alt: '三角形 ABC の辺 AB の上に点 D、辺 AC の上に点 E があり、D と E を結んだ図' }));
  d.put('AD', nv(t.AD));
  d.put(t.l, nv(t.L));
  d.put('AE', nv(t.AE));
  d.put(t.r, nv(t.R));
  return d;
}
/** 全体から一部をひいて、残りの部分を出す手 */
function rest(b: Builder, d: Desk, to: string, w: string, p: string, W: Rat, V: Rat): Rat {
  const r = qsub(W, V);
  b.group({
    label: `${to} の長さを出す`,
    goal: '左右の比の種類を、そろえる',
    desc: `片方は「部分と部分」、もう片方は「部分と全体」。$${to}$ を出して、「部分と部分」にそろえる`,
    quiz: choose(`$${to}$ の長さは、どうやって出す？`, `$${w}-${p}$`, [[`$${w}+${p}$`, `図で見ると、$${to}$ は $${w}$ の一部だよ`], [`$${w}÷${p}$`, `$${w}$ から $${p}$ の分を切り取った残りだよ`]]),
  });
  b.step(ctr(`${to}=#d{${w}}-#a{${p}}`), { label: '式を立てる', desc: `$${w}$ から $${p}$ をひくと $${to}$`, fig: d.look({ hi: [{ s: w, pen: 'd' }, { s: p, pen: 'a' }] }), why: why('種類をそろえるのは、なぜ？', '左が $AD:DB$（部分と部分）なら、右も $AE:EC$（部分と部分）でくらべる。**ちがう種類の比**をくらべても、平行かどうかは分からない。', [{ lines: [ctr('AD:DB"と"AE:EC'), ctr('AD:AB"と"AE:AC')], note: 'どちらの組でもよい。左右で同じ種類にする' }]) });
  d.put(to, nv(r), 'd');
  b.step(ctr(`${to}=${nv(W)}-${nv(V)}=${nv(r)}`), { label: '計算する', desc: `$${to}=${nv(r)}'cm'$。図に書きこむ`, fig: d.look({ hi: [{ s: to, pen: 'd', hot: true }] }) });
  return r;
}
const inv: Part = {
  kind: {
    k: 'inv',
    name: '平行かどうか',
    group: G_TRI,
    sub: '長さから DE//BC を調べる',
    form: '△ABC の辺 AB 上に D、\n辺 AC 上に E（単位は cm）\nAD = {0}　{a} = {1}\nAE = {2}　{b} = {3}\nこのとき、DE // BC といえるか',
    f: ['AD', 'DB か AB', 'AE', 'EC か AC'].map(fL),
    o: [opt('左の辺のもう1つ', [['db', 'DB'], ['ab', 'AB']]), opt('右の辺のもう1つ', [['ec', 'EC'], ['ac', 'AC']])],
    ex: [vals('inv', [6, 4, 9, 6], ['db', 'ec']), vals('inv', [6, 4, 8, 5], ['db', 'ec']), vals('inv', [4, 10, 6, 9], ['ab', 'ec']), vals('inv', [6, 9, 8, 12], ['ab', 'ac'])],
    preview: (v) => invDesk(readInv(v)).look(),
  },
  read(v): Job {
    const t = readInv(v);
    const g = `$AD=${nv(t.AD)}'cm'$、$${t.l}=${nv(t.L)}'cm'$、$AE=${nv(t.AE)}'cm'$、$${t.r}=${nv(t.R)}'cm'$`;
    return {
      text: `DE//BC か AD=${nt(t.AD)} ${t.l}=${nt(t.L)} AE=${nt(t.AE)} ${t.r}=${nt(t.R)}`,
      ask: { text: `$△ABC$ の辺 $AB$ 上に点 $D$、辺 $AC$ 上に点 $E$ がある。\n${g} のとき、$DE//BC$ といえるか調べよう。` },
      start: '2つの辺の分かれ方を、比でくらべる',
      solve() {
        const b = steps(),
          d = invDesk(t);
        b.start(say(g), { label: '図に書きこむ', goal: '分かっている長さを、図に書く', desc: '見た目では、平行かどうかは決められない。比を計算して調べる', fig: d.look() });
        let { L, R, l, r } = t as { L: Rat; R: Rat; l: string; r: string };
        if ((l === 'AB') !== (r === 'AC')) {
          if (l === 'AB') {
            L = rest(b, d, 'DB', 'AB', 'AD', L, t.AD);
            l = 'DB';
          } else {
            R = rest(b, d, 'EC', 'AC', 'AE', R, t.AE);
            r = 'EC';
          }
        }
        const [m, n] = low(t.AD, L),
          [p, q] = low(t.AE, R),
          ok = m === p && n === q;
        const ab = l === 'AB';
        const RL: Lab[] = [{ s: 'AD', r: `${m}`, rpen: 'a' }, { s: l, r: `${n}`, rpen: 'b' }],
          RR: Lab[] = [{ s: 'AE', r: `${p}`, rpen: 'a' }, { s: r, r: `${q}`, rpen: 'b' }];
        b.group({
          label: '左右の比を求める',
          goal: '左の辺と右の辺の、分かれ方を比で表す',
          desc: `左は $AD:${l}$、右は $AE:${r}$。どちらも、いちばん簡単な整数の比にする`,
          quiz: choose('$DE//BC$ かどうかは、何をくらべれば分かる？', `$AD:${l}$ と $AE:${r}$`, [[`$AD:AE$ と $DE:BC$`, '$DE$ と $BC$ の長さは、分かっていないよ。辺の上の分かれ方を見よう'], [`$AD:${l}$ と $${r}:AE$`, '右の比だけ、順が逆になっているよ']]),
        });
        const h = (x: string, y: string): { s: string; pen: 'a' | 'b' }[] => (ab ? [{ s: y, pen: 'b' }, { s: x, pen: 'a' }] : [{ s: x, pen: 'a' }, { s: y, pen: 'b' }]);
        b.step(ctr(ratioLine('AD', l, t.AD, L)), { label: '左の辺の比', desc: `$AB$ の上の分かれ方は $${m}:${n}$`, fig: d.look({ hi: h('AD', l), labs: RL }), why: whyInv() });
        b.step(ctr(ratioLine('AE', r, t.AE, R)), { label: '右の辺の比', desc: `$AC$ の上の分かれ方は $${p}:${q}$`, fig: d.look({ hi: [...h('AD', l), ...h('AE', r)], labs: [...RL, ...RR] }) });
        b.add(ctr(ok ? `AD:${l}=AE:${r}` : `AD:${l}≠AE:${r}`), {
          label: '比をくらべて決める',
          goal: '2つの比が等しいかどうかで、平行かを決める',
          desc: ok ? `どちらも $${m}:${n}$ で等しい。だから、$DE//BC$ と**いえる**` : `$${m}:${n}$ と $${p}:${q}$ は等しくない。だから、$DE//BC$ とは**いえない**`,
          quiz: choose('$DE//BC$ といえる？', ok ? 'いえる' : 'いえない', [[ok ? 'いえない' : 'いえる', ok ? `$${m}:${n}$ と $${p}:${q}$ をくらべよう。同じ比かな？` : `$${m}:${n}$ と $${p}:${q}$ は、同じ比かな？`]]),
          why: whyBack(new Pic({ ...d.pic.o })),
          fig: d.look({ fill: [{ id: 'bg', t: 'ABC', pen: 'b', f: 0.1 }, { id: 'sm', t: 'ADE', pen: ok ? 'a' : 'e', f: 0.2 }], hi: [{ s: 'DE', pen: ok ? 'a' : 'e', hot: true }], labs: [...RL, ...RR], ...(ok ? { par: [['DE', 1], ['BC', 1]] } : {}) }),
        });
        const A = (x: Rat, y: Rat): string => `${nv(x)}×${nv(y)}`;
        const X = Q(t.AD.n * R.n, t.AD.d * R.d),
          Y = Q(L.n * t.AE.n, L.d * t.AE.d);
        return b.done({ answer: ok ? '$DE//BC$ と**いえる**' : '$DE//BC$ とは**いえない**', check: `$AD×${r}=${A(t.AD, R)}=${nv(X)}$、$${l}×AE=${A(L, t.AE)}=${nv(Y)}$。外側と内側の積が${qeq(X, Y) ? '等しいので、比も等しい' : 'ちがうので、比もちがう'}！`, doneGoal: '長さから、平行かどうかが分かった！' });
      },
    };
  },
};

/* ==== 3つの線分から、平行なものを選ぶ ==== */

const F6 = ['AD', 'DB', 'BE', 'EC', 'CF', 'FA'];
/** 線分・平行な相手の辺・頂点・比べる2組 */
const TRY = [
  { s: 'DE', o: 'AC', v: 'B', l: ['DB', 'AD'], r: ['BE', 'EC'] },
  { s: 'EF', o: 'AB', v: 'C', l: ['EC', 'BE'], r: ['CF', 'FA'] },
  { s: 'FD', o: 'BC', v: 'A', l: ['FA', 'CF'], r: ['AD', 'DB'] },
] as const;
/** 頂点から順に書いた名前（BD:DA のように） */
const from = (v: string, s: string): string => (s.includes(v) ? v + s.replace(v, '') : s);
function readInv3(v: Vals): Record<string, Rat> {
  const L = Object.fromEntries(F6.map((n, i) => [n, rLen(v, i, n)]));
  const [ab, bc, ca] = [qadd(L.AD, L.DB), qadd(L.BE, L.EC), qadd(L.CF, L.FA)];
  if (!triOk(qnum(ab), qnum(bc), qnum(ca))) throw new UserError(`3辺が AB=${nt(ab)}、BC=${nt(bc)}、CA=${nt(ca)} となり、三角形ができません。1つの辺が、ほかの2つの和より短くなるようにしてください`);
  return L;
}
function inv3Desk(L: Record<string, Rat>): Desk {
  const [ab, bc, ca] = [qadd(L.AD, L.DB), qadd(L.BE, L.EC), qadd(L.CF, L.FA)].map(qnum);
  const s = place(triOf(ab, ca, bc), { x0: 50, y0: 28, x1: 293, y1: 200 });
  const k = (a: Rat, w: number): number => clamp(qnum(a) / w, 0.18, 0.82);
  const d = new Desk(new Pic({ P: { ...s, D: lerpP(s.A, s.B, k(L.AD, ab)), E: lerpP(s.B, s.C, k(L.BE, bc)), F: lerpP(s.C, s.A, k(L.CF, ca)) }, h: 226, edges: ['AB', 'BC', 'CA', 'DE', 'EF', 'FD'], alt: '三角形 ABC の辺 AB、BC、CA の上に、点 D、E、F をとって結んだ図' }));
  for (const n of F6) d.put(n, nv(L[n]));
  return d;
}
const inv3: Part = {
  kind: {
    k: 'inv3',
    name: '平行な線分を選ぶ',
    group: G_TRI,
    sub: 'DE・EF・FD を調べる',
    form: '△ABC の辺 AB、BC、CA 上に\nD、E、F がある（単位は cm）\nAD = {0}　DB = {1}　BE = {2}\nEC = {3}　CF = {4}　FA = {5}\nDE、EF、FD のうち、\n△ABC の辺に平行なものは？',
    f: F6.map(fL),
    ex: [vals('inv3', [6, 4, 6, 9, 8, 12]), vals('inv3', [6, 9, 6, 4, 5, 5]), vals('inv3', [5, 5, 6, 6, 4, 4])],
    preview: (v) => inv3Desk(readInv3(v)).look(),
  },
  read(v): Job {
    const L = readInv3(v);
    const g = F6.map((n) => `$${n}=${nv(L[n])}$`).join('、');
    return {
      text: `平行な線分を選ぶ ${F6.map((n) => `${n}=${nt(L[n])}`).join(' ')}`,
      ask: { text: `$△ABC$ の辺 $AB$、$BC$、$CA$ 上に、それぞれ点 $D$、$E$、$F$ がある。\n${g}（単位は cm）のとき、線分 $DE$、$EF$、$FD$ のうち、$△ABC$ の辺に平行なものをすべて答えよう。` },
      start: '3本の線分を、1本ずつ調べる',
      solve() {
        const b = steps(),
          d = inv3Desk(L);
        b.start(say(`${g}\n$DE$、$EF$、$FD$ を順に調べる`), { label: '図に書きこむ', goal: '分かっている長さを、図に書く', desc: '線分1本ごとに、頂点から見た2つの辺の比をくらべる', fig: d.look() });
        const ok: string[] = [];
        TRY.forEach((t, i) => {
          const [a1, a2] = t.l.map((x) => L[x]),
            [b1, b2] = t.r.map((x) => L[x]);
          const [m, n] = low(a1, a2),
            [p, q] = low(b1, b2),
            same = m === p && n === q;
          const nm = (x: string): string => from(t.v, x);
          const l2 = nm(t.l[0]),
            r2 = nm(t.r[0]);
          const s2 = t.l[1],
            u2 = t.r[1];
          const fill: Fill[] = [
            { id: 'bg', t: 'ABC', pen: 'b', f: 0.07 },
            { id: 'sm', t: t.v + t.s, pen: 'a', f: 0.24 },
          ];
          const R1: Lab[] = [{ s: t.l[0], r: `${m}`, rpen: 'a' }, { s: s2, r: `${n}`, rpen: 'b' }],
            R2: Lab[] = [{ s: t.r[0], r: `${p}`, rpen: 'a' }, { s: u2, r: `${q}`, rpen: 'b' }];
          const par = d.par;
          b.group({
            label: `${t.s} を調べる`,
            goal: `${t.s}//${t.o} といえるか、比をくらべる`,
            desc: `頂点 $${t.v}$ から見て、2つの辺の分かれ方をくらべる`,
            quiz: choose(`$${t.s}//${t.o}$ かを調べるには、どの比をくらべる？`, `$${l2}:${s2}$ と $${r2}:${u2}$`, [[`$${l2}:${s2}$ と $${u2}:${r2}$`, `どちらも、頂点 $${t.v}$ に近いほうから順にならべよう`], [`$${t.s}:${t.o}$ と $${l2}:${s2}$`, `$${t.s}$ と $${t.o}$ の長さは、分かっていないよ`]]),
          });
          const hi = [t.l[0], t.r[0]].map((x) => ({ s: x, pen: 'a' as const })).concat([s2, u2].map((x) => ({ s: x, pen: 'b' as never })));
          b.step([ctr(ratioLine(l2, s2, a1, a2)), ctr(ratioLine(r2, u2, b1, b2))], {
            label: '2つの比を求める',
            desc: `どちらも、頂点 $${t.v}$ に近いほうから順にならべて、簡単にする`,
            fig: d.look({ fill, hi, labs: [...R1, ...R2] }),
            ...(i === 0 ? { why: whyInv('BACDE') } : i === 1 ? { why: why('なぜ、頂点から順に書くの？', `$${t.s}$ がつくる三角形の頂点は $${t.v}$。2本とも**同じ頂点から**はかると、同じ場所どうしをくらべられる。`, [{ fig: d.pic.scene({ fill, hi }), note: '青どうし、だいだいどうしが対応する' }]) } : {}),
          });
          if (same) {
            ok.push(`${t.s}//${t.o}`);
            d.par = [...par, [t.s, i + 1], [t.o, i + 1]];
          }
          b.step(ctr(same ? `${t.s}//${t.o}` : `${t.s}"と"${t.o}"は平行でない"`), { label: '平行かを決める', desc: same ? '比が等しいので、平行といえる' : '比が等しくないので、平行とはいえない', fig: d.look({ fill, hi: [{ s: t.s, pen: same ? 'a' : 'e', hot: true }], labs: [...R1, ...R2] }) });
        });
        const say2 = ok.length ? ok.map((x) => `$${x}$`).join('、') : '平行なものは無い';
        const names = TRY.map((t) => t.s).filter((s) => ok.some((x) => x.startsWith(s)));
        const set = (a: string[]): string => (a.length ? a.map((x) => `$${x}$`).join('、') : '1本も無い');
        const alts = [['DE'], ['EF'], ['FD'], ['DE', 'EF'], ['EF', 'FD'], ['DE', 'FD'], ['DE', 'EF', 'FD'], []].filter((a) => a.join() !== names.join());
        /* 数が近いものから3つ */
        alts.sort((x, y) => Math.abs(x.length - names.length) - Math.abs(y.length - names.length));
        b.add(say(ok.length ? `辺に平行なのは ${say2}` : '辺に平行な線分は、1本も無い'), {
          label: '結果をまとめる',
          goal: '調べた結果から、平行なものをすべて選ぶ',
          desc: ok.length ? '比が等しかったものだけを選ぶ' : 'どれも、比が等しくならなかった',
          quiz: choose('辺に平行な線分は、どれ？', set(names), alts.slice(0, 3).map((a): [string, string] => [set(a), 'どの線分で比が等しくなったか、もう一度見よう'])),
          why: why('全部、調べないとだめ？', '1本が平行でも、**ほかの線分が平行かどうかは、べつの話**。3本とも、それぞれの頂点から比をくらべる。', [{ fig: d.pic.scene({ par: d.par, hi: names.map((s) => ({ s, pen: 'a' as const })), labs: [] }), note: '同じ印どうしが平行' }]),
          fig: d.look({ hi: names.map((s) => ({ s, pen: 'a' as const, hot: true })) }),
        });
        return b.done({ answer: say2, check: 'はじめの長さで、外側の積と内側の積をくらべると、' + TRY.map((t) => `$${t.s}$ は $${nv(Q(L[t.l[0]].n * L[t.r[1]].n, L[t.l[0]].d * L[t.r[1]].d))}$ と $${nv(Q(L[t.l[1]].n * L[t.r[0]].n, L[t.l[1]].d * L[t.r[0]].d))}$`).join('、') + '。等しいものだけが、平行！', doneGoal: '平行な線分を、比で見分けられた！' });
      },
    };
  },
};
export const INV: Part[] = [nest, inv, inv3];
