/* 三角形の角の二等分線と比（bis）と、二等分線を2回使う内心の問題（inc）。 */
import { UserError } from '../../core/step.ts';
import { add, dist, lerpP, mul, sub, unit, type P2 } from '../../figure/geom.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { Q, fL, isLow, low, nt, nv, qnum, qeq, qsub, rLen, type Job, type Part, type Rat } from './base.ts';
import { key, Desk, Pic, place, roomy, triOf, triOk, type Fill, type Lab } from './fig.ts';
import { prop, t4 } from './prop.ts';
import { twoPart, type Ctx } from './twokind.ts';

export const G_BIS = '二等分線';
const num = (c: Ctx, n: string): number | null => (c.all.has(n) ? qnum(c.all.get(n)!) : null);
/* 角の等しさが目で見えるように、たて・よこの割合は変えない（least をほとんど 0 にする） */
/** 下がわは、BC 全体の長さを点 D の名前の下に書けるように、広めにあける */
const BOX = { x0: 44, y0: 28, x1: 299, y1: 184 };
/** 印の数が1つの、等しい2つの角 */
const EQ = [
  { a: 'BAD', n: 1, pen: 'c' as const },
  { a: 'CAD', n: 1, pen: 'c' as const },
];
export function bisPic(ab: number | null, ac: number | null, bc: number | null): Pic {
  const s = place(triOf(ab, ac, bc), BOX, 0.01);
  const k = dist(s.A, s.B) / (dist(s.A, s.B) + dist(s.A, s.C));
  return new Pic({ P: { ...s, D: lerpP(s.B, s.C, k) }, h: 230, edges: ['AB', 'AC', 'BC', 'AD'], alt: '三角形 ABC で、角 A の二等分線と辺 BC の交点を D とした図' });
}
/** C を通り DA に平行な線をひくと、二等辺三角形とピラミッド形ができる */
export function whyBis(p: Pic): Why {
  const { A, B, C, D } = p.P;
  const E0 = add(A, mul(unit(sub(A, B)), dist(A, C)));
  const P = place({ A, B, C, D, E: E0 }, { x0: 40, y0: 28, x1: 303, y1: 216 }, 0.01);
  const q = new Pic({ P, h: 240, edges: ['AB', 'AC', 'BC', 'AD'], later: 'E', auxs: ['AE', 'CE'], alt: '辺 BA の延長と、C を通り DA に平行な線との交点を E とした図' });
  const on = { aux: ['AE', 'CE'], pts: 'E' };
  const tri: Fill = { id: 'iso', t: 'ACE', pen: 'c', f: 0.22 };
  return why(
    '二等分線で、なぜ辺の比になるの？',
    '$C$ を通り $DA$ に平行な線をひき、$BA$ の延長との交点を $E$ とする。平行線の角から、$△ACE$ は**二等辺三角形**になり、$AE=AC$。',
    [
      {
        play: [
          q.scene({ angs: EQ }),
          q.scene({ ...on, angs: EQ, par: [['AD', 1], ['CE', 1]] }),
          q.scene({ ...on, fill: [tri], angs: [...EQ, { a: 'ACE', pen: 'c' }, { a: 'AEC', pen: 'c' }], hi: [{ s: 'AE', pen: 'b' }, { s: 'AC', pen: 'b' }] }),
          q.scene({ ...on, angs: [...EQ, { a: 'ACE', pen: 'c' }, { a: 'AEC', pen: 'c' }], fill: [{ id: 'bg', t: 'BEC', pen: 'b', f: 0.12 }, { id: 'sm', t: 'BAD', pen: 'a', f: 0.26 }], hi: [{ s: 'AB', pen: 'a' }, { s: 'AE', pen: 'b' }, { s: 'BD', pen: 'a' }, { s: 'DC', pen: 'b' }] }),
        ],
        ms: 1500,
        note: '緑の4つの角はみんな等しい。だから $AE$ と $AC$ は同じ長さ',
      },
      { lines: [ctr('#a{BA}:#b{AE}=#a{BD}:#b{DC}'), ctr('#a{AB}:#b{AC}=#a{BD}:#b{DC}')], note: 'ピラミッド形の比の、$AE$ を $AC$ に置きかえた' },
    ],
  );
}
const bis = twoPart({
  k: 'bis',
  name: '角の二等分線',
  group: G_BIS,
  sub: 'AB:AC=BD:DC',
  form: '△ABC で、∠A の二等分線と\n辺 BC の交点が D（単位は cm）\nAB = {0}　AC = {1}\nBD = {2}　DC = {3}　BC = {4}',
  f: ['AB', 'AC', 'BD', 'DC', 'BC'],
  ex: [[{ AB: 8, AC: 6, BD: 4, DC: 'x' }], [{ AB: 9, AC: 6, BC: 10, BD: 'x' }], [{ AB: 'x', AC: 10, BD: 6, DC: 5 }], [{ AB: 12, AC: 'x', BC: 14, BD: 8, DC: 'y' }]],
  two: () => ({
    rows: [
      { u: 'AB', l: 'AC', w: '' },
      { u: 'BD', l: 'DC', w: 'BC' },
    ],
  }),
  bad: 'AD が角の二等分線になりません',
  intro: () => '$△ABC$ で、$∠A$ の二等分線と辺 $BC$ の交点を $D$ とする。',
  title: () => '角の二等分線',
  check(c) {
    const v = ['AB', 'AC', 'BC'].map((n) => num(c, n));
    if (v.every((x): x is number => x !== null) && !triOk(v[0], v[1], v[2])) throw new UserError(`この長さだと、AB=${nt(c.all.get('AB')!)}、AC=${nt(c.all.get('AC')!)}、BC=${nt(c.all.get('BC')!)} となり、三角形ができません。1つの辺が、ほかの2つの和より短くなるようにしてください`);
  },
  pic: (c) => bisPic(num(c, 'AB') ?? c.r * 10, num(c, 'AC') ?? (1 - c.r) * 10, num(c, 'BC')),
  setup: (d) => (d.angs = EQ),
  start: (c) => `同じ印の角が等しい。$AD$ が角 $A$ を2等分している。赤い文字の長さ（${c.xs.map((x) => `$${x[0]}$`).join('、')}）を求める`,
  open(b, d, c, seen) {
    /* BC を使わないときは、すぐに AB:AC=BD:DC の式を立てるので、同じ式を2回出さない */
    if (!c.given.has('BC') && !c.xs.some((x) => x[0] === 'BC')) return;
    const [ab, ac, bc] = ['AB', 'AC', 'BC'].map((n) => num(c, n)),
      eq2 = ab !== null && ab === ac;
    const w = whyBis(d.pic);
    seen.add(w.title);
    b.add(ctr('#a{AB}:#b{AC}=#a{BD}:#b{DC}'), {
      label: '等しい比を見つける',
      goal: '角の二等分線から、等しい比を見つける',
      desc: '角 $A$ をはさむ**2辺の比**が、そのまま $BC$ の**分かれ方**になる',
      quiz: choose('角 $A$ の二等分線 $AD$ があるとき、等しい比は？', '$AB:AC=BD:DC$', [
        !eq2 && ['$AB:AC=DC:BD$', '$AB$ のがわにあるのは、$BD$ と $DC$ のどちらかな？ 図で見よう'],
        (ac === null || ac !== bc) && ['$AB:BC=BD:DC$', '使うのは、二等分した角 $A$ をはさむ2つの辺だよ'],
        !eq2 && ['$BD=DC$', '$D$ は、いつも $BC$ のまん中とはかぎらないよ。長いほうの辺のがわが長くなる'],
        ['$AB:AC=BD:BC$', '$BC$ は全体の長さ。$AC$ のがわにあるのは、どの部分かな？'],
      ]),
      why: w,
      fig: d.look({ hi: [{ s: 'AB', pen: 'a' }, { s: 'BD', pen: 'a' }, { s: 'AC', pen: 'b' }, { s: 'DC', pen: 'b' }] }),
    });
  },
  look: (d) => ({
    why: (_d, _s, pair) =>
      pair.includes('w')
        ? why('$AB:AC$ のまま使うと、だめ？', '$AB:AC$ と等しいのは、部分どうしの $BD:DC$。全体の $BC$ を使うときは、比の数も**合計**にする。', [{ lines: [ctr('#a{BD}:#d{BC}=#a{AB}:#d{(AB+AC)}')], note: '$BC$ は、$BD$ の分と $DC$ の分を合わせたもの' }], '$BC$ を、$AB:AC$ のどちらか1つの数だけで分けないこと。')
        : whyBis(d.pic),
    desc: (_d, _s, pair) => (pair.includes('w') ? '全体 $BC$ をもとにして、比の式をつくる' : '角 $A$ をはさむ**2辺の比**が、$BC$ の**分かれ方**になる。左のがわと右のがわで組にする'),
    bad: (_d, _s, [x, y, z, w]) => [
      [x, y, w, z, '右の比だけ、順が逆になっているよ。左のがわどうしが、同じ場所に来るかな？'],
      [x, w, y, z, '辺 $AB$ と $BD$ は、同じがわにある。組を図でたしかめよう'],
      ['AB', 'BC', 'BD', 'DC', '使うのは、角 $A$ をはさむ2辺だよ'],
    ],
  }),
  done: '',
});

/* ==== 内心 ==== */

type T3 = Record<'AB' | 'BC' | 'CA', Rat>;
function readInc(v: Vals): T3 {
  const [AB, BC, CA] = ['AB', 'BC', 'CA'].map((n, i) => rLen(v, i, n));
  if (!triOk(qnum(AB), qnum(BC), qnum(CA))) throw new UserError('この3辺では三角形ができません。1つの辺が、ほかの2つの和より短くなるようにしてください');
  const t = { AB, BC, CA };
  roomy(incPic(t), 24);
  return t;
}
function incPic(t: T3): Pic {
  const s = place(triOf(qnum(t.AB), qnum(t.CA), qnum(t.BC)), BOX, 0.01);
  const [a, b, c] = [dist(s.B, s.C), dist(s.C, s.A), dist(s.A, s.B)],
    p = a + b + c;
  const I: P2 = [(a * s.A[0] + b * s.B[0] + c * s.C[0]) / p, (a * s.A[1] + b * s.B[1] + c * s.C[1]) / p];
  return new Pic({ P: { ...s, D: lerpP(s.B, s.C, c / (b + c)), I }, h: 230, edges: ['AB', 'AC', 'BC', 'AD', 'BI'], alt: '三角形 ABC で、角 A の二等分線 AD と、角 B の二等分線が、点 I で交わる図' });
}
function incDesk(t: T3): Desk {
  const d = new Desk(incPic(t));
  d.put('AB', nv(t.AB));
  d.put('BC', nv(t.BC));
  d.put('CA', nv(t.CA));
  d.angs = [...EQ, { a: 'ABI', n: 2, pen: 'd' }, { a: 'DBI', n: 2, pen: 'd' }];
  return d;
}
const inc: Part = {
  kind: {
    k: 'inc',
    name: '二等分線を2回',
    group: G_BIS,
    sub: '2本の二等分線の交点 I',
    form: '△ABC で（単位は cm）\nAB = {0}　BC = {1}　CA = {2}\n∠A の二等分線と BC の交点が D\n∠B の二等分線と AD の交点が I\nBD の長さと、AI : ID は？',
    f: ['AB', 'BC', 'CA'].map(fL),
    ex: [vals('inc', [8, 7, 6]), vals('inc', [9, 10, 6]), vals('inc', [6, 8, 10])],
    preview: (v) => incDesk(readInc(v)).look(),
  },
  read(v): Job {
    const t = readInc(v);
    const g = `$AB=${nv(t.AB)}'cm'$、$BC=${nv(t.BC)}'cm'$、$CA=${nv(t.CA)}'cm'$`;
    return {
      text: `二等分線を2回 AB=${nt(t.AB)} BC=${nt(t.BC)} CA=${nt(t.CA)} → BD、AI:ID`,
      ask: { text: `${g} の $△ABC$ で、$∠A$ の二等分線と辺 $BC$ の交点を $D$、$∠B$ の二等分線と $AD$ の交点を $I$ とする。\n(1) $BD$ の長さを求めよう。\n(2) $AI:ID$ を、いちばん簡単な整数の比で求めよう。` },
      start: 'まず角 A の二等分線で、BD を求める',
      solve() {
        const b = steps(),
          d = incDesk(t),
          seen = new Set<string>();
        b.start(say(`${g}\n求めるのは $BD$ と $AI:ID$`), { label: '図に書きこむ', goal: '分かっている長さを、図に書く', desc: '角 $A$ と角 $B$ が、それぞれ2等分されている', fig: d.look() });
        const [m, n] = low(t.AB, t.CA);
        const rg: Lab[] = [{ s: 'BD', r: `${m}`, rpen: 'a' }, { s: 'DC', r: `${n}`, rpen: 'b' }];
        const A2 = { angs: EQ };
        b.group({
          label: 'BD：DC を求める',
          goal: '角 A の二等分線から、BC の分かれ方を求める',
          desc: '角 $A$ をはさむ2辺の比が、$BD:DC$ になる',
          quiz: choose('$BD:DC$ は、どの比と等しい？', '$AB:AC$', [!qeq(t.AB, t.CA) && ['$AC:AB$', '$BD$ があるのは、$AB$ のがわだよ'], !qeq(t.BC, t.CA) && ['$AB:BC$', '二等分した角 $A$ をはさむ2辺は、どれとどれ？'], ['$BD:BC$', '$BC$ は全体の長さ。二等分した角をはさむ辺をさがそう']]),
        });
        b.step(ctr('#a{BD}:#b{DC}=#a{AB}:#b{AC}'), { label: '比の式を書く', desc: '左のがわと右のがわで、組にする', fig: d.look({ ...A2, hi: [{ s: 'AB', pen: 'a' }, { s: 'BD', pen: 'a' }, { s: 'CA', pen: 'b' }, { s: 'DC', pen: 'b' }] }), why: whyBis(new Pic({ ...d.pic.o, P: { A: d.pic.P.A, B: d.pic.P.B, C: d.pic.P.C, D: d.pic.P.D }, edges: ['AB', 'AC', 'BC', 'AD'] })) });
        b.step(ctr(`#a{BD}:#b{DC}=#a{${nv(t.AB)}}:#b{${nv(t.CA)}}${isLow(t.AB, t.CA) ? '' : `=#a{${m}}:#b{${n}}`}`), { label: '長さを入れる', desc: `$BC$ は、$D$ で $${m}:${n}$ に分かれる`, fig: d.look({ ...A2, hi: [{ s: 'BD', pen: 'a', hot: true }, { s: 'DC', pen: 'b', hot: true }], labs: rg }) });
        const BD = prop(b, d, [t4('BD', null, 'a'), t4('BC', t.BC, 'd'), t4('', Q(m), 'a'), t4('', Q(m + n), 'd')], {
          x: 'BD',
          label: 'BC 全体との比で表す',
          goal: '全体 BC から、BD を求める式をつくる',
          desc: `$BC$ 全体は $${m}+${n}=${m + n}$、$BD$ は $${m}$ にあたる`,
          look: A2,
          seen,
          pen: 'a',
          quiz: choose('$BD:BC$ は、どれ？', `$${m}:${m + n}$`, [[`$${m}:${n}$`, '$BC$ は全体の長さ。比の数も、合計にしよう'], m !== n && [`$${n}:${m + n}$`, 'それは $DC$ と全体の比だよ'], [`$${m + n}:${m}$`, '$BD$ は $BC$ より短いよ']]),
        });
        /* ここからは △ABD だけを見る。BC 全体の長さは、もう使わないので消す（図の線も見やすくなる） */
        d.labs.delete(key('BC'));
        const [p, q] = low(t.AB, BD);
        const F: Fill[] = [{ id: 'sm', t: 'ABD', pen: 'd', f: 0.16 }];
        const B2 = { fill: F, angs: [{ a: 'ABI', n: 2, pen: 'd' as const }, { a: 'DBI', n: 2, pen: 'd' as const }] };
        b.group({
          label: 'AI：ID を求める',
          goal: '△ABD で、角 B の二等分線を使う',
          desc: '$△ABD$ だけを見ると、$BI$ は角 $B$ の二等分線。$AI:ID=BA:BD$',
          quiz: choose('$AI:ID$ と等しい比は？', '$BA:BD$', [['$BA:BC$', '見る三角形は $△ABD$。角 $B$ をはさむ2辺は、どれとどれ？'], !qeq(t.AB, BD) && ['$BD:BA$', '$AI$ があるのは、$A$ のがわ。$BA$ が先に来るよ'], !qeq(t.CA, BD) && ['$AB:AC$', 'それは、角 $A$ の二等分線で使った比だよ']]),
        });
        b.step(ctr('#a{AI}:#b{ID}=#a{BA}:#b{BD}'), {
          label: '比の式を書く',
          desc: '頂点が $B$ の三角形 $ABD$ で、同じ定理を使う',
          fig: d.look({ ...B2, hi: [{ s: 'AB', pen: 'a' }, { s: 'AI', pen: 'a' }, { s: 'BD', pen: 'b' }, { s: 'ID', pen: 'b' }] }),
          why: why('なぜ、$△ABC$ ではなく $△ABD$ なの？', '$I$ は**線分 $AD$ の上の点**。$AD$ を1つの辺にもち、$∠B$ が2等分されている三角形は、$△ABD$。', [{ fig: d.pic.scene({ ...B2, hi: [{ s: 'AD', pen: 'e' }] }), note: '図を横に見ると、頂点 $B$、向かい合う辺が $AD$ の三角形' }]),
        });
        b.step(ctr(`#a{AI}:#b{ID}=#a{${nv(t.AB)}}:#b{${nv(BD)}}${isLow(t.AB, BD) ? '' : `=#a{${p}}:#b{${q}}`}`), { label: '長さを入れる', desc: 'いちばん簡単な整数の比にする', fig: d.look({ ...B2, hi: [{ s: 'AI', pen: 'a', hot: true }, { s: 'ID', pen: 'b', hot: true }], labs: [{ s: 'AI', r: `${p}`, rpen: 'a' }, { s: 'ID', r: `${q}`, rpen: 'b' }] }) });
        /* たしかめ：△ADC で、角 C の二等分線からも同じ比が出る */
        const DC = qsub(t.BC, BD);
        return b.done({ answer: `$BD=${nv(BD)}'cm'$、$AI:ID=${p}:${q}$`, check: `$DC=${nv(DC)}$ なので、反対がわの $△ADC$ でも $CA:CD=${nv(t.CA)}:${nv(DC)}=${low(t.CA, DC).join(':')}$。同じ比になった！`, doneGoal: '二等分線を2回使って、比が求められた！' });
      },
    };
  },
};
export const BIS: Part[] = [bis, inc];
