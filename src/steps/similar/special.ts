/* 相似の証明（pf）と、紙の形の比（paper：白銀比・黄金比） */
import { UserError } from '../../core/step.ts';
import { rot, type P2 } from '../../figure/geom.ts';
import { dim, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, type Builder } from '../../kit/build.ts';
import { ctr, eq, left, say } from '../../kit/line.ts';
import { ProofFig, ProofWriter, checkText, names, prepare, prodF, ratioF, simT, type Fact } from '../../kit/proof.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { DEFS, PACKS, def, type FigDef } from './defs.ts';
import { Twin, sheet, type Look } from './fig.ts';
import type { Job, Part } from './job.ts';
import { whyCross } from './len.ts';
import { rootMx, rootOf } from './num.ts';

/* ---- 相似の証明 ---- */

const PFS: FigDef[] = DEFS;
const GOALS = [
  { v: 'sim', t: '相似であること' },
  { v: 'ratio', t: '辺の比の式' },
  { v: 'prod', t: 'かけ算の式' },
];
const goalMx = (f: FigDef, g: string): string => (g === 'sim' ? `△${f.pair[0]}∽△${f.pair[1]}` : g === 'ratio' ? `${f.ratio[0]}:${f.ratio[1]}=${f.ratio[2]}:${f.ratio[3]}` : prodMx(f.prod!));
const prodMx = ([a, b, c, d]: readonly string[]): string => `${a === b ? `${a}^2` : `${a}×${b}`}=${c}×${d}`;
const readPf = (v: Vals): { f: FigDef; g: 'sim' | 'ratio' | 'prod' } => {
  const f = def(v.o[0]) ?? DEFS[0],
    g = rOpt(v, 1, ['sim', 'ratio', 'prod'] as const);
  if (g === 'prod' && !f.prod) throw new UserError('この図では、かけ算の式は用意していません。「相似であること」か「辺の比の式」をえらんでください');
  return { f, g };
};
const pfMemo = new Map<string, { q: NonNullable<ReturnType<typeof prepare>>; F: ProofFig }>();
/** 証明の中で見つかった比の式の、辺の名前をそろえる（EA:BA → AE:AB）。辺としては同じなので、証明の中身は変わらない */
function tidy(x: Fact): void {
  if (x.k !== 'ratio') return;
  const r = (s: string): string => names(s).reverse().join('');
  const back = (s: string | undefined): boolean => !!s && names(s)[0] > names(s)[1];
  const w = x as { a: string; b?: string; c?: string; d?: string };
  if (back(w.a) && back(w.b)) [w.a, w.b] = [r(w.a), r(w.b!)];
  if (back(w.c) && back(w.d)) [w.c, w.d] = [r(w.c!), r(w.d!)];
}
/** 証明をさがす（同じ図と結論なら、とっておいたものを使う） */
export function proofOf(f: FigDef, g: 'sim' | 'ratio' | 'prod'): { q: NonNullable<ReturnType<typeof prepare>>; F: ProofFig } {
  const key = `${f.v}.${g}`,
    old = pfMemo.get(key);
  if (old) return old;
  const q = prepare(f.src(), f.given, g === 'sim' ? simT(...f.pair) : g === 'ratio' ? ratioF(...f.ratio) : prodF(...f.prod!), PACKS);
  if (!q?.proof) throw new Error(`証明が見つからない：${key}`);
  if (g === 'prod')
    for (const m of q.proof.moves) {
      [m.f, ...m.from].forEach(tidy);
      if (m.f.k === 'ratio') m.math = `${m.f.a}:${m.f.b}=${m.f.c}:${m.f.d}`;
    }
  const out = { q, F: new ProofFig(q.d, { extra: f.extra?.(q.d) ?? [] }) };
  pfMemo.set(key, out);
  return out;
}
const pf: Part = {
  kind: {
    k: 'pf',
    name: '相似の証明',
    group: '相似の証明',
    sub: '図と、示したいことをえらぶ',
    form: '図：{a}\n示すこと：{b}',
    f: [],
    o: [
      { name: '図', items: PFS.map(({ v, t }) => ({ v, t })) },
      { name: '示すこと', items: GOALS },
    ],
    ex: [vals('pf', [], ['alt', 'prod']), vals('pf', [], ['perp2', 'sim']), vals('pf', [], ['anti', 'ratio']), vals('pf', [], ['eq60', 'sim'])],
    preview: (v) => proofOf(readPf(v).f, readPf(v).g).F.scene({ alt: readPf(v).f.alt }),
  },
  read(v): Job {
    v.f = [];
    const { f, g } = readPf(v);
    const goal = goalMx(f, g);
    return {
      text: `証明：${f.t}（${GOALS.find((x) => x.v === g)!.t}）`,
      ask: { text: `${f.intro}\nこのとき、$${goal}$ であることを証明しよう。` },
      start: g === 'sim' ? '等しい角や辺の比を集めて、相似を言う' : '相似な三角形を見つけて、辺の比を使う',
      solve() {
        const { q, F } = proofOf(f, g);
        const b = steps();
        const w0 = f.given(q.d).map((x) => x.t);
        const w = new ProofWriter(b, q.proof!, F, { alt: f.alt, overlap: f.overlap, ...(f.other ? { other: f.other } : {}) });
        b.start([say(`${w0.join('、')} **ならば** $${goal}$`)], { label: '問題を読む', goal: '何を証明するのかを、つかむ', desc: '「〜ならば…」の形の文。図には、まだ何の印もついていない', fig: F.scene(w.look([])) });
        w.all();
        return b.done({ answer: `$${goal}$ が証明できた`, check: checkText(q.proof!), doneGoal: '仮定から結論まで、つながった！' });
      },
    };
  },
};

/* ---- 紙の形：切っても相似 ---- */

const CUTS = [
  { v: 'c2', t: '半分に切った1つ' },
  { v: 'c3', t: '3等分した1つ' },
  { v: 'c4', t: '4等分した1つ' },
  { v: 'sq', t: '正方形を切り取った残り' },
];
interface Pa {
  s: number;
  cut: string;
  t: string;
  n: number;
}
const readPaper = (v: Vals): Pa => {
  const cut = CUTS.find((c) => c.v === v.o[0]) ?? CUTS[0];
  return { s: rNum(v.f[0], '短い辺', { int: true, min: 1, max: 200 }).n, cut: cut.v, t: cut.t, n: cut.v === 'sq' ? 0 : Number(cut.v[1]) };
};
const PH = 1.618;
/** 紙の図。u は、切り取った紙が回るぐあい（0 は切る前） */
function paperFig(o: Pa, z: { cut?: boolean; labs?: 'x' | 'done'; ans?: string; u?: number; alt?: string }): Scene {
  const W = 236,
    r = o.n ? Math.sqrt(o.n) : PH,
    H = Math.min(150, W / r),
    w = H * r;
  const x = (343 - w) / 2,
    y = 46;
  const A: P2 = [x, y + H],
    B: P2 = [x, y],
    C: P2 = [x + w, y],
    D: P2 = [x + w, y + H];
  const cutX = o.n ? w / o.n : H;
  const els: El[] = [poly('big', [A, B, C, D], { pen: 'a', fill: 0.12, w: 2.8, enter: 'none' })];
  if (z.cut) {
    if (o.n) for (let i = 1; i < o.n; i++) els.push(seg(`c${i}`, [x + cutX * i, y + H], [x + cutX * i, y], { pen: 'g', dash: true, w: 2 }));
    else els.push(seg('c1', [x + H, y + H], [x + H, y], { pen: 'g', dash: true, w: 2 }));
    const [x0, x1] = o.n ? [x, x + cutX] : [x + H, x + w];
    els.push(poly('small', [[x0, y + H], [x0, y], [x1, y], [x1, y + H]], { pen: 'b', fill: 0.26, w: 2.8 }));
    const [e, f] = o.n ? [x1, x1] : [x0, x0];
    els.push(txt('vE', [e, y + H], 'E', { dy: -13, size: 15 }), txt('vF', [f, y], 'F', { dy: 13, size: 15 }));
  }
  els.push(txt('vA', A, 'A', { dx: -11, dy: -8, size: 15 }), txt('vB', B, 'B', { dx: -11, dy: 9, size: 15 }), txt('vC', C, 'C', { dx: 11, dy: 9, size: 15 }), txt('vD', D, 'D', { dx: 11, dy: -8, size: 15 }));
  els.push(dim('ds', B, A, z.labs === 'done' ? String(o.s) : '1', { off: 20, pen: 'c' }), dim('dl', B, C, z.labs === 'done' ? z.ans! : z.labs === 'x' ? '#e{x}' : '？', { off: -28, pen: 'e' }));
  return sheet(Math.round(y + H + 26), z.alt ?? `長方形の紙 ABCD と、${o.t}の長方形`, els);
}
const paper: Part = {
  kind: {
    k: 'paper',
    name: '切っても相似な紙',
    group: '相似の応用',
    sub: '白銀比・黄金比',
    form: '短い辺が {0} cm の長方形の紙がある\n{a} の長方形が、\nもとの紙と相似になるとき、長い辺は？',
    f: [{ name: '短い辺', ops: '', size: 's' }],
    o: [{ name: '切り方', items: CUTS.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('paper', [1], ['c2']), vals('paper', [1], ['sq']), vals('paper', [21], ['c2']), vals('paper', [10], ['c3'])],
    preview: (v) => paperFig(readPaper(v), { cut: true }),
  },
  read(v): Job {
    const o = readPaper(v);
    return {
      text: `紙：短い辺 ${o.s}cm、${o.t}が相似 → 長い辺`,
      ask: { text: `短い辺が $${o.s}'cm'$ の長方形の紙がある。${o.n ? `長い辺を ${o.n} 等分して切ると、できた長方形の1つが、もとの紙と相似になった。` : 'この紙から、短い辺を1辺とする正方形を切り取ると、残りの長方形が、もとの紙と相似になった。'}もとの紙の長い辺の長さを求めよう。` },
      start: '短い辺を 1 として、長い辺を x とおく',
      solve: () => solvePaper(o),
    };
  },
};
function solvePaper(o: Pa): ReturnType<Job['solve']> {
  const b = steps();
  const { n, s } = o;
  b.start([left('AB=#c{1}"（短い辺）"'), left('BC=#e{x}"（長い辺）"')], { label: '文字でおく', goal: '短い辺を 1 として、長い辺を x とおく', desc: `求めたいのは **辺の比**。短い辺を $1$ と考えると、計算が楽になる${s === 1 ? '' : `。$${s}$ 倍するのは、さいごでよい`}`, fig: paperFig(o, { labs: 'x' }) });
  /* 切ったあとの長方形の、短い辺と長い辺 */
  const sm = n ? 'EABF' : 'DEFC';
  const short = n ? `[x/${n}]` : 'x-1';
  b.add([left(n ? `EA=x÷${n}=#c{${short}}"（短い辺）"` : 'DE=AD-AE=#c{x-1}"（短い辺）"'), left(n ? 'AB=#d{1}"（長い辺）"' : 'EF=#d{1}"（長い辺）"')], {
    label: '切ったあとの辺を見る',
    goal: '小さい長方形の、短い辺と長い辺を表す',
    desc: n ? `長い辺 $x$ を $${n}$ 等分した。小さい紙では、$1$ の辺が **長い辺** になる` : '正方形の1辺は $1$ だから、残りは $x-1$。残った紙では、$1$ の辺が **長い辺** になる',
    fresh: true,
    fig: paperFig(o, { cut: true, labs: 'x' }),
    quiz: choose('切ったあとの長方形で、長い辺はどれ？', `もとの紙の短い辺（$1$ の辺）`, [[`$${short}$ の辺`, 'どちらが長いか、図でくらべてみよう'], ['$x$ の辺', '$x$ は、切る前の長い辺だよ']]),
    why: { title: 'たてと横が、入れかわるの？', rule: '小さい紙は、もとの紙を **$90°$ 回した向き** で相似になっている。だから、もとの短い辺が、小さい紙では長い辺になる。', blocks: [{ fig: paperFig(o, { cut: true, labs: 'x' }), note: 'だいだいの長方形を、回して見てみよう' }], warn: 'たてはたて、横は横、と見た目の向きだけで対応させないこと。' },
  });
  const r = n ? Math.sqrt(n) : PH;
  const P: P2[] = [[0, 1], [0, 0], [r, 0], [r, 1]];
  const twin = new Twin({ p: P, q: P.map((x) => rot([x[0] / r, x[1] / r], 0)), na: 'ABCD', nb: sm, turn: { deg: 90, flip: false }, row: true });
  const look: Look = { alt: '向きをそろえてならべた、もとの紙と、切ったあとの紙', labs: [{ s: 'AB', v: '1', pen: 'c', on: 'a' }, { s: 'BC', v: '#e{x}', pen: 'd', on: 'a' }, { s: n ? 'EA' : 'DE', v: short, pen: 'c', on: 'b' }, { s: n ? 'AB' : 'EF', v: '1', pen: 'd', on: 'b' }] };
  /* n 等分のとき、AB はどちらの長方形にも入っているので、図の印は片方ずつ分ける */
  const fig = (t: 'first' | 'even'): Scene => twin[t](look);
  const [q1, q2] = n ? ['EA', 'AB'] : ['DE', 'EF'];
  b.add([ctr(`"四角形"ABCD∽"四角形"${sm}`), ctr(`#c{AB}:#c{${q1}}=#d{BC}:#d{${q2}}`), ctr(`#c{1}:#c{${n ? short : '(x-1)'}}=#d{x}:#d{1}`)], {
    label: '比の式をつくる',
    goal: '短い辺どうし、長い辺どうしをくらべる',
    desc: '向きをそろえてならべた。短い辺の比と、長い辺の比が等しい',
    fresh: true,
    fig: fig('even'),
    quiz: choose('正しい比の式は、どれ？', `$1:${n ? short : '(x-1)'}=x:1$`, [[`$1:${n ? short : '(x-1)'}=1:x$`, '右も「もとの紙：小さい紙」の順にそろえよう。長い辺どうしは、どれとどれ？'], [n ? `$1:1=x:${short}$` : '$1:1=x:(x-1)$', 'それでは、たてはたて、横は横になっているよ。短い辺どうしをくらべよう']]),
    why: { title: '1 が2回出てくるのは、なぜ？', rule: `同じ $1$ の長さが、もとの紙では **短い辺**、小さい紙では **長い辺** として出てくるから。`, blocks: [{ play: [fig('first'), fig('even')], note: '回して向きをそろえると、対応する辺が分かる' }], warn: '短い辺と長い辺を、入れかえてくらべないこと。' },
  });
  if (n) {
    b.add([eq(`[x/${n}]×x`, '1×1')], { label: 'かけ算の式にする', goal: '比の式を、x² の式になおす', desc: '内側の積と、外側の積は等しい', fresh: true, why: whyCross('1', `[x/${n}]`, 'x', '1'), quiz: choose('かけ算の式にすると？', `$[x/${n}]×x=1×1$`, [[`$[x/${n}]×1=1×x$`, '内側どうし、外側どうしをかけよう'], [`$[x/${n}]+x=1+1$`, 'たし算ではなく、かけ算を使うよ']]) });
    const root = rootMx(n);
    b.group({ label: 'x を求める', goal: '2乗して、その数になる長さをさがす', desc: `両辺に $${n}$ をかけると $x^2=${n}$。長さは正の数だから $x=${root}$`, quiz: choose('$x$ の値は？', `$${root}$`, [[`$${n * n}$`, `2乗して $${n}$ になる数だよ`], n === 4 ? ['$4$', '$x^2=4$ だよ。2乗して 4 になる数は？'] : [`$${n}$`, `$x^2=${n}$ だよ。$x$ は、どんな数かな？`], [`$[${n}/2]$`, `2でわるのではなく、2乗して $${n}$ になる数をさがそう`]].filter((x) => x[0] !== `$${root}$` && !(n === 4 && x[0] === '$[4/2]$')) as [string, string][]) });
    b.step([eq('&x@px{x^2}', `&c@pn{${n}}`)], { label: `両辺を${n}倍する`, desc: `$[x/${n}]×x$ は $[x^2/${n}]$。分母をはらう`, badge: `×${n}` });
    b.step([eq('&x@px{x}', `&c@pn{${root}}`)], { label: '正の平方根をとる', desc: `長さなので、正のほうだけ。$1:${root}$ が、もとの紙の辺の比`, fig: paperFig(o, { cut: true, labs: 'x' }), why: silver(n) });
  } else golden(b, o);
  /* もとの長さにもどす */
  const [out, inn] = n ? rootOf(n) : [0, 0];
  const ans = n ? (inn === 1 ? String(s * out) : `${s * out === 1 ? '' : s * out}√{${inn}}`) : s === 1 ? '[1+√{5}/2]' : s % 2 === 0 ? `${s / 2 === 1 ? '' : s / 2 + '('}1+√{5}${s / 2 === 1 ? '' : ')'}` : `[${s}(1+√{5})/2]`;
  const num = s * r,
    about = Math.round(s * (n ? r : (1 + Math.sqrt(5)) / 2) * 10) / 10;
  if (s !== 1)
    b.add([ctr(`BC=${s}×${n ? rootMx(n) : '[1+√{5}/2]'}=#e{${ans}}`)], {
      label: 'もとの長さにもどす',
      goal: `短い辺が ${s} cm のときの長さにする`,
      desc: `$1$ と考えていた短い辺は、ほんとうは $${s}'cm'$。だから、長い辺も $${s}$ 倍`,
      fresh: true,
      fig: paperFig(o, { cut: true, labs: 'done', ans: /\[/.test(ans) ? '#e{x}' : `#e{${ans}}` }),
      quiz: choose('長い辺の長さは？', `$${ans}'cm'$`, [[`$${n ? rootMx(n) : '[1+√{5}/2]'}'cm'$`, '短い辺を 1 と考えたときの長さだよ'], [`$(${s}+${n ? rootMx(n) : '[1+√{5}/2]'})'cm'$`, 'たすのではなくて、何倍かするよ']]),
    });
  return b.done({ answer: `$${ans}'cm'$${Number.isInteger(num) && n ? '' : `（約 $${about}'cm'$）`}`, check: n ? `小さい紙の辺の比は $${n === 4 ? '[2/4]' : `[${rootMx(n)}/${n}]`}:1$。どちらも $${n === 4 ? '2' : rootMx(n)}$ 倍すると $1:${rootMx(n)}$ になり、もとの紙と同じ比！` : '$x≒1.618$ とすると、残りの短い辺は約 $0.618$。$1÷0.618≒1.618$ で、もとの紙と同じ比になっている！', doneGoal: '相似になる紙の、辺の長さが分かった！' });
}
const silver = (n: number): ReturnType<typeof whyCross> => ({
  title: n === 2 ? 'コピー用紙も、同じ比なの？' : 'ほかの分け方でも、できるの？',
  rule: n === 2 ? '$1:√{2}$ を **白銀比** という。コピー用紙（A4・B5 など）は、この比で作られている。' : `$n$ 等分して相似になる紙の辺の比は、$1:√{n}$ になる。$${n}$ 等分なら $1:${rootMx(n)}$。`,
  blocks: [{ text: n === 2 ? 'だから、A3 を半分に切ると A4、A4 を半分に切ると A5 になる。どれも形が同じなので、ぴったり拡大・縮小コピーができる。' : '2等分のときの $1:√{2}$ は、**白銀比** とよばれ、コピー用紙の形に使われている。' }],
  warn: 'どんな長方形でも、半分に切ると相似になるわけではない。',
});
function golden(b: Builder, o: Pa): void {
  b.add([eq('x(x-1)', '1')], { label: 'かけ算の式にする', goal: '比の式を、x の二次方程式になおす', desc: '内側の積 $(x-1)×x$ と、外側の積 $1×1$ は等しい', fresh: true, why: whyCross('1', '(x-1)', 'x', '1'), quiz: choose('かけ算の式にすると？', '$x(x-1)=1$', [['$x-1=x$', '内側どうし、外側どうしをかけよう'], ['$x+(x-1)=1$', 'たし算ではなく、かけ算を使うよ']]) });
  b.group({ label: '二次方程式を解く', goal: '解の公式で x を求める', desc: '因数分解できないので、解の公式を使う。長さは正の数だから、解は1つ', quiz: choose('$x$ の値は？', '$[1+√{5}/2]$', [['$[1-√{5}/2]$', '$√{5}$ は、2 より大きいよ。この数は、正かな、負かな？'], ['$[-1+√{5}/2]$', '解の公式の $-b$ は、いくつかな？ $b=-1$ だよ'], ['$[1+√{3}/2]$', '√の中は $b^2-4ac$。$c=-1$ に気をつけよう']]) });
  b.step([eq('x^2-x-1', '0')], { label: '右辺を0にする', desc: 'かっこをはずして、$1$ を左へうつす', fresh: true });
  b.step([eq('x', '[1±√{1+4}/2]')], { label: '解の公式を使う', desc: '$a=1$、$b=-1$、$c=-1$ を、解の公式に入れる', fresh: true });
  b.step([eq('x', '#e{[1+√{5}/2]}')], {
    label: '長さに合う解をえらぶ',
    desc: '$1-√{5}$ は負の数。長さは正だから、$+$ のほうだけ。およそ $1.618$',
    fresh: true,
    fig: paperFig(o, { cut: true, labs: 'x' }),
    why: { title: 'この比には、名前があるの？', rule: '$1:[1+√{5}/2]$（約 $1:1.618$）を **黄金比** という。美しく見える比として知られている。', blocks: [{ fig: paperFig(o, { cut: true, labs: 'x' }), note: '残った長方形から、また正方形を切り取っても、同じ形が出てくる' }], warn: '二次方程式の解は2つ。問題に合うほうだけを答える。' },
  });
}

export const SPECIAL: Part[] = [pf, paper];
