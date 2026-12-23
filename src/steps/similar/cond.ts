/* 三角形の相似条件：2つの三角形をくらべる（cond）・あと1つ何が要るか（more）・3辺から相似な組をさがす（sel）・対応する辺が決まっていないとき（multi） */
import { UserError } from '../../core/step.ts';
import { polar, triAngles, triSSS, mul, type P2 } from '../../figure/geom.ts';
import { poly, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, type Builder } from '../../kit/build.ts';
import { ctr, left, say, type Line } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rList, rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { Twin, sheet, sideTag, turnOf, type AMk, type SLab } from './fig.ts';
import type { Job, Part } from './job.ts';
import { rLen } from './nest.ts';
import { Q, less, low, low3, nt, nv, qadd, qdiv, qmul, qnum, qsub, same, type Rat } from './num.ts';

export const G3 = '相似条件';
export const COND3 = {
  rrr: '3組の辺の比がすべて等しい',
  rar: '2組の辺の比とその間の角がそれぞれ等しい',
  aa: '2組の角がそれぞれ等しい',
} as const;
type C3 = keyof typeof COND3;
const N1 = ['A', 'B', 'C'],
  N2 = ['D', 'E', 'F'];
/** 辺 i は、頂点 i と i+1 の間。角 i は、頂点 i */
const sideOf = (n: readonly string[], i: number): string => n[i] + n[(i + 1) % 3];
const angOf = (n: readonly string[], i: number): string => n[(i + 2) % 3] + n[i] + n[(i + 1) % 3];
const sideAt = (u: number, v: number): number => ((u + 1) % 3 === v ? u : v);
const PERMS = [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [2, 1, 0], [1, 0, 2]];
/** 選択肢の「どの条件」。合同条件と混ざりやすいので、まちがいの候補に入れる */
function askWhich(c: C3): ReturnType<typeof choose> {
  const ng: Record<C3, [string, string][]> = {
    rrr: [[COND3.rar, '角の大きさは、分かっているかな？'], ['3組の辺がそれぞれ等しい', 'それは、合同条件だよ。等しいのは、長さではなくて **比** だね'], [COND3.aa, '角の大きさは、分かっているかな？']],
    rar: [[COND3.aa, '等しいと分かった角は、いくつかな？'], ['2組の辺とその間の角がそれぞれ等しい', 'それは、合同条件だよ。等しいのは、長さではなくて **比** だね'], [COND3.rrr, '比が分かっている辺は、何組かな？']],
    aa: [['1組の辺とその両端の角がそれぞれ等しい', 'それは、合同条件だよ。大きさがちがう三角形だね'], [COND3.rar, '辺の長さは、分かっているかな？'], ['3組の角がそれぞれ等しい', '2組が等しければ、残りも等しいと決まるよ。言うのは2組でよいね']],
  };
  return choose('どの相似条件に当てはまる？', COND3[c], ng[c]);
}
function whyCond(c: C3, tw: Twin, l: { labs?: readonly SLab[]; angs?: readonly AMk[] }): Why {
  const play = [tw.even({ alt: '向きをそろえた図', ...l }), tw.join({ alt: '重ねるとちゅう', ...l })(0.5), tw.one({ alt: '大きさをそろえて重ねた図' })];
  if (c === 'aa') return { title: 'なぜ、角2つだけで相似と言えるの？', rule: '三角形の内角の和は $180°$。2つの角が同じなら **残りの角も同じ** で、形が1つに決まる。', blocks: [{ play, note: '大きさをそろえると、ぴったり重なる' }], warn: '角だけでは、大きさは決まらない。だから「合同」ではなく「相似」。' };
  if (c === 'rar') return { title: 'なぜ、この3つで相似と言えるの？', rule: '間の角が同じまま、2つの辺を **同じ倍率** でのばすと、残りの辺も同じ倍率でのびる。', blocks: [{ play, note: '同じ倍率で大きくすると、ぴったり重なる' }], warn: '角は、比をくらべた2つの辺に **はさまれた角**。ほかの場所の角ではいけない。' };
  return { title: 'なぜ、辺の比だけで相似と言えるの？', rule: '3つの辺の長さを決めると、三角形は1つに決まる。3つとも **同じ倍率** でのばせば、形は変わらない。', blocks: [{ play, note: '同じ倍率で大きくすると、ぴったり重なる' }], warn: '長い辺どうし、短い辺どうしを組にしてくらべる。' };
}

/* ---- 2つの三角形をくらべる ---- */

interface Tri {
  s: (Rat | null)[];
  a: (number | null)[];
  /** 打った順のまま（問題文に） */
  list: { side: boolean; i: number }[];
}
const ITEMS = [N1, N2].map((n) => [...[0, 1, 2].map((i) => ({ v: `s${i}`, t: sideOf(n, i) })), ...[0, 1, 2].map((i) => ({ v: `a${i}`, t: `∠${n[i]}` }))]);
function readTri(v: Vals, k: 0 | 1): Tri {
  const n = [N1, N2][k],
    t: Tri = { s: [null, null, null], a: [null, null, null], list: [] };
  for (const j of [0, 1, 2]) {
    const o = rOpt(v, k * 3 + j, ['s0', 's1', 's2', 'a0', 'a1', 'a2', ...(j === 2 ? (['x0'] as const) : [])] as const);
    if (o === 'x0') continue;
    const i = Number(o[1]),
      side = o[0] === 's',
      name = side ? sideOf(n, i) : `∠${n[i]}`;
    if ((side ? t.s : t.a)[i] !== null) throw new UserError(`${name} が2回えらばれています。べつのものをえらんでください`);
    if (side) t.s[i] = rLen(v, k * 3 + j, name);
    else t.a[i] = rNum(v.f[k * 3 + j], name, { int: true, min: 5, max: 170 }).n;
    t.list.push({ side, i });
  }
  return t;
}
const angs3 = (t: Tri): number[] | null => {
  const k = t.a.filter((x): x is number => x !== null);
  if (k.length < 2) return null;
  const sum = k.reduce((x, y) => x + y, 0);
  return k.length === 3 ? k : (t.a.map((x) => x ?? 180 - sum) as number[]);
};
/** 分かっていることから、三角形をかく（できないときは断る） */
function shape(t: Tri, nm: string): P2[] {
  const bad = (m: string): never => {
    throw new UserError(`${nm} は、この長さや角ではかけません。${m}`);
  };
  const k = t.a.filter((x): x is number => x !== null),
    sum = k.reduce((x, y) => x + y, 0);
  if (k.length === 3 && sum !== 180) bad('3つの角の和が、180°になるようにしてください');
  if (k.length >= 2) {
    if (sum >= 180 && k.length === 2) bad('2つの角の和を、180°より小さくしてください');
    const [, B, C] = angs3(t)!;
    return [...triAngles(B, C, 10)];
  }
  const S = t.s.map((x) => (x ? qnum(x) : 0)),
    m = t.s.filter(Boolean).length;
  if (m === 3) {
    if (2 * Math.max(...S) >= S[0] + S[1] + S[2] - 1e-9) bad('いちばん長い辺が、ほかの2つの辺の和より短くなるようにしてください');
    return [...triSSS(S[1], S[2], S[0])];
  }
  if (m < 2 || !k.length) throw new UserError(`${nm} について、もう1つ、長さか角を入れてください（角だけなら、2つでよい）`);
  const v = t.a.findIndex((x) => x !== null),
    A = t.a[v]!;
  /* 角 v を原点に、辺 v（v→v+1）と、辺 v−1（v→v+2） */
  let p = S[v],
    q = S[(v + 2) % 3];
  const op = S[(v + 1) % 3],
    c = Math.cos((A * Math.PI) / 180);
  if (!p || !q) {
    const known = p || q,
      disc = op * op - known * known * (1 - c * c);
    const r = known * c + Math.sqrt(Math.max(0, disc));
    if (disc < -1e-9 || r <= 1e-6) bad(`角の向かいの辺 ${sideOf(nm.slice(1).split(''), (v + 1) % 3)} を、もっと長くしてください`);
    if (p) q = r;
    else p = r;
  }
  const out: P2[] = [];
  out[v] = [0, 0];
  out[(v + 1) % 3] = polar([0, 0], p, 0);
  out[(v + 2) % 3] = polar([0, 0], q, A);
  return out;
}
interface Judge {
  c: C3 | null;
  p: number[];
  /** 間の角の頂点（rar） */
  at: number;
}
function judge(x: Tri, y: Tri): Judge {
  const ax = angs3(x) ?? x.a,
    ay = angs3(y) ?? y.a;
  const eqR = (i: number, j: number, p: number[]): boolean => {
    const f = (k: number): Rat | null => {
      const s = x.s[k],
        t = y.s[sideAt(p[k], p[(k + 1) % 3])];
      return s && t ? qdiv(s, t) : null;
    };
    const [a, b] = [f(i), f(j)];
    return !!a && !!b && same(a, b);
  };
  for (const p of PERMS) if (eqR(0, 1, p) && eqR(1, 2, p)) return { c: 'rrr', p, at: 0 };
  for (const p of PERMS) for (const i of [0, 1, 2]) if (ax[i] !== null && ax[i] === ay[p[i]] && eqR(i, (i + 2) % 3, p)) return { c: 'rar', p, at: i };
  for (const p of PERMS) if ([0, 1, 2].every((i) => ax[i] !== null && ax[i] === ay[p[i]])) return { c: 'aa', p, at: 0 };
  return { c: null, p: PERMS[0], at: 0 };
}
const kindT = (t: Tri): 'sss' | 'aa' | 'sas' | 'ssa' => {
  if (angs3(t)) return 'aa';
  if (t.s.every(Boolean)) return 'sss';
  const v = t.a.findIndex((x) => x !== null);
  return t.s[v] && t.s[(v + 2) % 3] ? 'sas' : 'ssa';
};
const showT = (t: Tri, n: readonly string[]): string => t.list.map(({ side, i }) => (side ? `$${sideOf(n, i)}=${nv(t.s[i]!)}'cm'$` : `$∠${n[i]}=${t.a[i]}°$`)).join('、');
const labT = (t: Tri, n: readonly string[], o: Partial<SLab> = {}): SLab[] => t.s.flatMap((x, i) => (x ? [{ s: sideOf(n, i), v: nv(x), ...o }] : []));
const angT = (t: Tri, n: readonly string[], o: Partial<AMk> = {}): AMk[] => t.a.flatMap((x, i) => (x !== null ? [{ a: angOf(n, i), v: `${x}°`, pen: 'g' as Pen, ...(x === 90 ? { right: true } : {}), ...o }] : []));

/** 2辺と、間にない角。角の向かいの辺が、もう1つの辺より長い（か同じ）なら、三角形は1つに決まる */
function sureSSA(t: Tri): boolean {
  if (kindT(t) !== 'ssa') return false;
  const v = t.a.findIndex((q) => q !== null),
    op = t.s[(v + 1) % 3]!,
    ad = (t.s[v] ?? t.s[(v + 2) % 3])!;
  return !less(op, ad);
}
interface Cd {
  x: Tri;
  y: Tri;
  j: Judge;
  tw: Twin;
}
function readCond(v: Vals): Cd {
  const x = readTri(v, 0),
    y = readTri(v, 1);
  const p = shape(x, '△ABC'),
    q0 = shape(y, '△DEF');
  const j = judge(x, y);
  if (!j.c && sureSSA(x) && sureSSA(y)) throw new UserError('この長さと角だと、間の角でなくても、三角形が1つに決まってしまいます。3つの相似条件では決められないので、角を「2つの辺の間の角」に変えてください');
  const nb = j.p.map((i) => N2[i]).join('');
  let q: P2[];
  if (j.c) {
    /* 相似なら、1つめを何倍かしたもの */
    let k = 1.45;
    for (const i of [0, 1, 2]) {
      const [s, t] = [x.s[i], y.s[sideAt(j.p[i], j.p[(i + 1) % 3])]];
      if (s && t) k = qnum(qdiv(t, s));
    }
    q = p.map((u) => mul(u, Math.abs(k - 1) < 0.02 ? 1 : k));
  } else {
    /* 長さが書いてない三角形は、大きさをそろえる */
    const m = (t: P2[]): number => Math.max(...t.map((u) => Math.max(...t.map((w) => Math.hypot(u[0] - w[0], u[1] - w[1])))));
    q = x.s.some(Boolean) && y.s.some(Boolean) && !angs3(x) && !angs3(y) ? q0 : q0.map((u) => mul(u, (1.3 * m(p)) / m(q0)));
  }
  return { x, y, j, tw: new Twin({ p, q, na: 'ABC', nb, turn: turnOf(v.o.join('') + showT(x, N1)) }) };
}
const CALT = '三角形 ABC と三角形 DEF。右の三角形は、向きがちがう';

const cond: Part = {
  kind: {
    k: 'cond',
    name: '相似といえる？',
    group: G3,
    sub: '2つの三角形をくらべる',
    form: '△ABC：{a} = {0}、{b} = {1}、{c} = {2}\n△DEF：{d} = {3}、{e} = {4}、{f} = {5}\nこの2つは、相似といえる？',
    f: ['△ABC の1つめ', '△ABC の2つめ', '△ABC の3つめ', '△DEF の1つめ', '△DEF の2つめ', '△DEF の3つめ'].map((name) => ({ name, ops: '.', size: 's' as const })),
    o: [0, 1, 2, 3, 4, 5].map((j) => {
      const it = ITEMS[j < 3 ? 0 : 1],
        k = j % 3;
      return { name: `${j < 3 ? '△ABC' : '△DEF'} の${k + 1}つめ`, items: [...it.slice(k), ...it.slice(0, k), ...(k === 2 ? [{ v: 'x0', t: '（なし）' }] : [])] };
    }),
    ex: [
      vals('cond', [6, 8, 50, 12, 9, 50], ['s0', 's2', 'a0', 's0', 's1', 'a1']),
      vals('cond', [4, 6, 8, 9, 12, 6], ['s0', 's1', 's2', 's0', 's1', 's2']),
      vals('cond', [70, 50, '', 60, 50, ''], ['a0', 'a1', 'x0', 'a0', 'a1', 'x0']),
      vals('cond', [6, 5, 40, 12, 10, 40], ['s0', 's1', 'a0', 's0', 's1', 'a0']),
    ],
    note: '長さは cm、角は度。角だけなら、2つでよい（3つめを「なし」に）',
    preview: (v) => {
      const o = readCond(v);
      return o.tw.first({ alt: CALT, labs: [...labT(o.x, N1), ...labT(o.y, N2)], angs: [...angT(o.x, N1), ...angT(o.y, N2)] });
    },
  },
  read(v): Job {
    const o = readCond(v),
      { x, y } = o;
    const short = (t: Tri, n: readonly string[]): string => t.list.map(({ side, i }) => (side ? `${sideOf(n, i)}${nt(t.s[i]!)}` : `∠${n[i]}${t.a[i]}°`)).join(' ');
    const title = `${short(x, N1)} と ${short(y, N2)}`;
    return {
      text: title.length <= 40 ? `相似？ ${title}` : '2つの三角形は、相似といえる？',
      ask: { text: `$△ABC$ は、${showT(x, N1)}。\n$△DEF$ は、${showT(y, N2)}。\nこの2つの三角形は、相似といえるだろうか。いえるなら、使った相似条件も答えよう。` },
      start: '3つの相似条件のどれかに、当てはまるか調べる',
      solve: () => solveCond(o),
    };
  },
};
/** 辺の比の行：AB:DE＝6:9＝2:3 */
const rateLine = (a: string, b: string, s: Rat, t: Rat, pen: Pen, tag = ''): Line => {
  const [m, n] = low(s, t),
    small = nv(s) === `${m}` && nv(t) === `${n}`;
  return left(`#${pen}{${a}}:#${pen}{${b}}=${nv(s)}:${nv(t)}${small ? '' : `=${m}:${n}`}`, tag ? { tag } : {});
};
const PEN3: Pen[] = ['c', 'd', 'e'];
function solveCond(o: Cd): KitSolution {
  const { x, y, j, tw } = o;
  const b = steps();
  const labs = [...labT(x, N1), ...labT(y, N2)],
    angs = [...angT(x, N1), ...angT(y, N2)];
  const nb = j.p.map((i) => N2[i]);
  b.start([left(`#a{△ABC}："${''}"`.replace('：""', '')), say(showT(x, N1)), left('#b{△DEF}'), say(showT(y, N2))], { label: '分かっていることを見る', goal: '3つの相似条件のどれかに、当てはまるか調べる', desc: '分かっていることを、図に書きこんだ。右の三角形は、向きを変えてかいてある', fig: tw.first({ alt: CALT, labs, angs }) });
  const kx = kindT(x),
    ky = kindT(y);
  const use = j.c ?? (kx === 'aa' && ky === 'aa' ? 'aa' : kx === 'sss' && ky === 'sss' ? 'rrr' : kx === 'ssa' || ky === 'ssa' || (kx === 'sas' && ky === 'sas') ? 'rar' : null);
  /* 1. 何が分かっているかから、使えそうな条件をえらぶ */
  const word: Record<C3, string> = { aa: '2つずつの角', rrr: '3つの辺', rar: '2つの辺と、1つの角' };
  b.add([say(use ? `分かっているのは、${word[use]}` : '分かっていることの種類が、そろっていない'), say(use ? `→ **${use === 'aa' ? '角' : use === 'rrr' ? '辺の比' : '辺の比と、間の角'}** をくらべる` : '→ くらべられるものをさがす')], {
    label: 'くらべるものを決める',
    goal: '分かっていることから、使えそうな条件をえらぶ',
    desc: use ? `相似条件は3つ。${word[use]}が分かっているので、「${COND3[use]}」に合うかを調べる` : '片方は角、もう片方は辺、のように、種類がちがうと、くらべられない',
    fresh: true,
    fig: tw.first({ alt: CALT, labs: labs.map((l) => ({ ...l, pen: 'c' as Pen })), angs: angs.map((l) => ({ ...l, pen: 'd' as Pen, hot: true })) }),
    why: { title: '相似条件は、どんなもの？', rule: '三角形は、次の3つの **どれか1つ** に当てはまれば、相似と言える。', blocks: [{ lines: [say(`1．${COND3.rrr}`), say(`2．${COND3.rar}`), say(`3．${COND3.aa}`)] }, { text: '合同条件とくらべると、「辺」が **「辺の比」** に変わっている。3つめは、角が2組だけでよい。' }], warn: '四角形では使えない。三角形だけのきまり。' },
    quiz: choose('この2つの三角形で、まずくらべるのは？', use === 'aa' ? '角の大きさ' : use === 'rrr' ? '3組の辺の比' : use ? '2組の辺の比と、その間の角' : '辺と角の、両方をさがす', [
      ['見た目の向き', '向きがちがっても、相似なことがあるよ'],
      use === 'aa' ? ['3組の辺の比', '辺の長さは、分かっているかな？'] : ['角の大きさだけ', '角は、2つずつ分かっているかな？'],
      ['面積', '相似条件に、面積は出てこないよ'],
    ]),
  });
  if (j.c === 'aa') aaSteps(b, o);
  else if (j.c === 'rrr') rrrSteps(b, o, true);
  else if (j.c === 'rar') rarSteps(b, o);
  else return noSteps(b, o, use);
  const l = { labs, angs };
  b.add([say(`**${COND3[j.c]}** から、`), ctr(`#a{△ABC}∽#b{△${nb.join('')}}`)], {
    label: '相似を式で書く',
    goal: '相似条件を言って、対応する順に書く',
    desc: `向きをそろえて重ねると、$A$ と $${nb[0]}$、$B$ と $${nb[1]}$、$C$ と $${nb[2]}$ が重なる。この順に書く`,
    fresh: true,
    fig: tw.one({ alt: '大きさをそろえて重ねた図' }),
    tween: tw.join({ alt: CALT, ...l }),
    ms: 1900,
    why: whyCond(j.c, tw, l),
    quiz: [...askWhich(j.c), ...choose('$∽$ を使って表すと？', `$△ABC∽△${nb.join('')}$`, PERMS.map((p) => p.map((i) => N2[i]).join('')).filter((s) => s !== nb.join('') && !symmetric(o, s)).slice(0, 3).map((s): [string, string] => [`$△ABC∽△${s}$`, '等しい角、同じ比の辺が、同じ順番の場所にあるかな？']))],
  });
  return b.done({ answer: `相似といえる。$△ABC∽△${nb.join('')}$（${COND3[j.c]}）`, check: j.c === 'aa' ? `残りの角もくらべると、$∠A=∠${nb[0]}$、$∠B=∠${nb[1]}$、$∠C=∠${nb[2]}$。3つの角が、ぜんぶ同じになっている。` : `くらべた辺の比は、どれも同じ。$△ABC$ を同じ倍率で大きく（小さく）すると、$△${nb.join('')}$ に重なる。`, doneGoal: '相似条件に当てはまった！' });
}
/** 二等辺三角形などで、べつの対応でも正しいか */
function symmetric(o: Cd, s: string): boolean {
  const p = s.split('').map((c) => N2.indexOf(c));
  const ax = angs3(o.x),
    ay = angs3(o.y);
  if (ax && ay) return ax.every((a, i) => a === ay[p[i]]);
  const { A } = o.tw,
    B = o.tw.B,
    q = p.map((i) => o.j.p.indexOf(i)).map((i) => B[i]);
  const d = (g: readonly P2[], i: number): number => Math.hypot(g[i][0] - g[(i + 1) % 3][0], g[i][1] - g[(i + 1) % 3][1]);
  const r = [0, 1, 2].map((i) => d(A, i) / d(q, i));
  return Math.max(...r) / Math.min(...r) < 1.004;
}
/** 残りの角を出す行（要るときだけ） */
function restAngles(b: Builder, o: Cd, need: boolean): void {
  if (!need) return;
  const { x, y, tw } = o;
  const ax = angs3(x)!,
    ay = angs3(y)!;
  const line = (t: Tri, n: readonly string[], a: number[]): Line[] => {
    const i = t.a.findIndex((q) => q === null);
    if (i < 0) return [];
    const [p, q] = [0, 1, 2].filter((k) => k !== i).map((k) => a[k]);
    return [left(`#e{∠${n[i]}}=180°-(${p}°+${q}°)=#e{${a[i]}°}`)];
  };
  const L = [...line(x, N1, ax), ...line(y, N2, ay)];
  if (!L.length) return;
  const i = x.a.findIndex((q) => q === null),
    k = i >= 0 ? i : y.a.findIndex((q) => q === null),
    [n, a] = i >= 0 ? [N1, ax] : [N2, ay];
  b.add(L, {
    label: '残りの角を求める',
    goal: 'くらべるために、3つめの角も出しておく',
    desc: '三角形の内角の和は $180°$。分かっている2つの角をひくと、残りの角が分かる',
    fresh: true,
    fig: tw.first({ alt: CALT, angs: [...ax.map((v, q): AMk => ({ a: angOf(N1, q), v: `${v}°`, pen: x.a[q] === null ? 'e' : 'g', hot: x.a[q] === null })), ...ay.map((v, q): AMk => ({ a: angOf(N2, q), v: `${v}°`, pen: y.a[q] === null ? 'e' : 'g', hot: y.a[q] === null }))] }),
    why: { title: 'なぜ、残りの角も求めるの？', rule: '書いてある角だけを見ると、**ちがう角ばかり** に見えることがある。残りの角の中に、同じ大きさの角がかくれている。', blocks: [{ lines: L }], warn: '「書いてある角がちがうから、相似ではない」と、すぐに決めないこと。' },
    quiz: choose(`$∠${n[k]}$ の大きさは？`, `$${a[k]}°$`, [[`$${180 - a[k]}°$`, 'それは、残りの2つの角の和だよ。$180°$ からひこう'], [`$${Math.abs(a[(k + 1) % 3] - a[(k + 2) % 3])}°$`, '内角の和は、何度だったかな？'], [`$${a[(k + 1) % 3]}°$`, '計算を、もう一度たしかめよう']]),
  });
}
function aaSteps(b: Builder, o: Cd): void {
  const { x, y, j, tw } = o;
  const ax = angs3(x)!,
    ay = angs3(y)!,
    nb = j.p.map((i) => N2[i]);
  const direct = [0, 1, 2].filter((i) => x.a[i] !== null && y.a[j.p[i]] !== null);
  restAngles(b, o, direct.length < 2);
  const use = (direct.length >= 2 ? direct : [0, 1, 2]).slice(0, 2);
  const mk = (i: number, k: number): AMk[] => [{ a: angOf(N1, i), v: `${ax[i]}°`, pen: PEN3[k], hot: true }, { a: angOf(N2, j.p[i]), v: `${ay[j.p[i]]}°`, pen: PEN3[k], hot: true }];
  b.add(use.map((i, k) => left(`#${PEN3[k]}{∠${N1[i]}}=#${PEN3[k]}{∠${nb[i]}}=${ax[i]}°`, { tag: '①②'[k] })), {
    label: '等しい角を見つける',
    goal: '同じ大きさの角を、2組さがす',
    desc: `$∠${N1[use[0]]}$ と $∠${nb[use[0]]}$、$∠${N1[use[1]]}$ と $∠${nb[use[1]]}$ が等しい。向きをそろえると、同じ場所に来る`,
    fresh: true,
    fig: tw.even({ alt: CALT, angs: use.flatMap((i, k) => mk(i, k)) }),
    tween: tw.align({ alt: CALT, angs: use.flatMap((i, k) => mk(i, k)) }),
    ms: 1900,
    quiz: choose(`$∠${N1[use[0]]}$ と等しい角は？`, `$∠${nb[use[0]]}$`, [0, 1, 2].filter((i) => ay[j.p[i]] !== ax[use[0]]).map((i): [string, string] => [`$∠${nb[i]}$`, `$∠${N1[use[0]]}$ は $${ax[use[0]]}°$。同じ大きさの角をさがそう`])),
  });
}
/** 3辺の比。ok なら、ぜんぶ等しい */
function rrrSteps(b: Builder, o: Cd, ok: boolean): boolean {
  const { x, y, tw } = o;
  const ord = (t: Tri): number[] => [0, 1, 2].sort((p, q) => qnum(t.s[p]!) - qnum(t.s[q]!));
  const [ox, oy] = [ord(x), ord(y)];
  const l0 = { alt: CALT, labs: [0, 1, 2].flatMap((k): SLab[] => [{ s: sideOf(N1, ox[k]), v: nv(x.s[ox[k]]!), pen: PEN3[k], hot: true }, { s: sideOf(N2, oy[k]), v: nv(y.s[oy[k]]!), pen: PEN3[k], hot: true }]) };
  const rowOf = (n: readonly string[], z: number[]): string => z.map((i, k) => `#${PEN3[k]}{${sideOf(n, i)}}`).join('<');
  b.add([left(`${rowOf(N1, ox)}`), left(`${rowOf(N2, oy)}`)], {
    label: '短い順にならべる',
    goal: '対応しそうな辺を、組にする',
    desc: '短い辺どうし、まん中の辺どうし、長い辺どうしを組にする。同じ色が、組になる辺',
    fresh: true,
    fig: tw.first(l0),
    quiz: choose(`$${sideOf(N1, ox[0])}$（$△ABC$ でいちばん短い辺）と組にするのは？`, `$${sideOf(N2, oy[0])}$`, [[`$${sideOf(N2, oy[1])}$`, 'もう1つの三角形でも、いちばん短い辺をさがそう'], [`$${sideOf(N2, oy[2])}$`, 'もう1つの三角形でも、いちばん短い辺をさがそう']]),
    why: { title: 'なぜ、短い順にならべるの？', rule: '相似なら、**いちばん短い辺は、いちばん短い辺** に対応する。大きくしても、長さの順番は変わらない。', blocks: [{ fig: tw.first(l0), note: '同じ色どうしをくらべる' }], warn: '書いてある順（$AB$ と $DE$ など）で、そのままくらべないこと。' },
  });
  const r = [0, 1, 2].map((k) => low(x.s[ox[k]]!, y.s[oy[k]]!).join(':'));
  b.add([0, 1, 2].map((k) => rateLine(sideOf(N1, ox[k]), sideOf(N2, oy[k]), x.s[ox[k]]!, y.s[oy[k]]!, PEN3[k])), {
    label: '辺の比をくらべる',
    goal: '3組の辺の比が、ぜんぶ同じか調べる',
    desc: ok ? `3組とも $${r[0]}$。比が、すべて等しい` : `比が、そろわない。1組でもちがえば、相似ではない`,
    fresh: true,
    fig: ok ? tw.even(l0) : tw.first(l0),
    ...(ok ? { tween: tw.align(l0), ms: 1900 } : {}),
    quiz: choose(`$${sideOf(N1, ox[2])}:${sideOf(N2, oy[2])}$ を、いちばん簡単な整数の比になおすと？`, `$${r[2]}$`, [
      r[2].split(':')[0] !== r[2].split(':')[1] && [`$${r[2].split(':').reverse().join(':')}$`, '$△ABC$ のほうを、先に書こう'],
      [`$${low(x.s[ox[2]]!, y.s[oy[0]]!).join(':')}$`, 'いちばん長い辺どうしで、くらべているかな？'],
      [`$${low(x.s[ox[2]]!, y.s[oy[1]]!).join(':')}$`, 'いちばん長い辺どうしで、くらべているかな？'],
    ]),
    why: { title: '「すべて等しい」って、どういうこと？', rule: '3組の比が、**1つ残らず同じ** になること。同じなら、どの辺も同じ倍率になっている。', blocks: [{ lines: [0, 1, 2].map((k) => ctr(`[${nv(y.s[oy[k]]!)}/${nv(x.s[ox[k]]!)}]${ok ? `=${nv(qdiv(y.s[oy[k]]!, x.s[ox[k]]!))}` : `≒${(qnum(y.s[oy[k]]!) / qnum(x.s[ox[k]]!)).toFixed(2)}`}`)), note: ok ? '「何倍になっているか」で見ても、ぜんぶ同じ' : '「何倍になっているか」で見ると、ちがっている' }], warn: '2組だけ同じでも、「3組の辺の比」の条件には当てはまらない。' },
  });
  return ok;
}
function rarSteps(b: Builder, o: Cd): void {
  const { x, y, j, tw } = o;
  const i = j.at,
    h = (i + 2) % 3,
    ax = angs3(x) ?? x.a;
  const nb = j.p.map((k) => N2[k]);
  const sb = (k: number): number => sideAt(j.p[k], j.p[(k + 1) % 3]);
  const mark: AMk[] = [{ a: angOf(N1, i), v: `${ax[i]}°`, pen: 'e', hot: true }, { a: angOf(N2, j.p[i]), v: `${ax[i]}°`, pen: 'e', hot: true }];
  const L: SLab[] = [i, h].flatMap((k, n): SLab[] => [{ s: sideOf(N1, k), v: nv(x.s[k]!), pen: PEN3[n] }, { s: sideOf(N2, sb(k)), v: nv(y.s[sb(k)]!), pen: PEN3[n] }]);
  b.add([left(`#e{∠${N1[i]}}=#e{∠${nb[i]}}=${ax[i]}°`, { tag: '①' })], {
    label: '等しい角を見つける',
    goal: '同じ大きさの角を、そろえる',
    desc: `$∠${N1[i]}$ は、$${sideOf(N1, i)}$ と $${sideOf(N1, h)}$ に **はさまれた角**。$∠${nb[i]}$ も、2つの辺にはさまれている`,
    fresh: true,
    fig: tw.even({ alt: CALT, labs: L.map(({ s, v }) => ({ s, v })), angs: mark }),
    tween: tw.align({ alt: CALT, labs: L.map(({ s, v }) => ({ s, v })), angs: mark }),
    ms: 1900,
    quiz: choose(`$∠${N1[i]}$ は、どの2つの辺の間の角？`, `$${sideOf(N1, i)}$ と $${sideOf(N1, h)}$`, [[`$${sideOf(N1, i)}$ と $${sideOf(N1, (i + 1) % 3)}$`, `$∠${N1[i]}$ の頂点 $${N1[i]}$ から出ている辺は、どれとどれ？`], [`$${sideOf(N1, (i + 1) % 3)}$ と $${sideOf(N1, h)}$`, `$∠${N1[i]}$ の頂点 $${N1[i]}$ から出ている辺は、どれとどれ？`]]),
  });
  const [m, n] = low(x.s[i]!, y.s[sb(i)]!);
  b.add([i, h].map((k, q) => rateLine(sideOf(N1, k), sideOf(N2, sb(k)), x.s[k]!, y.s[sb(k)]!, PEN3[q], '②③'[q])), {
    label: '辺の比をくらべる',
    goal: '角をはさむ2組の辺の比が、同じか調べる',
    desc: `角をはさむ辺どうしをくらべると、どちらも $${m}:${n}$`,
    fresh: true,
    fig: tw.even({ alt: CALT, labs: L.map((l) => ({ ...l, hot: true })), angs: mark }),
    quiz: choose(`$${sideOf(N1, i)}$ とくらべる辺は？`, `$${sideOf(N2, sb(i))}$`, [[`$${sideOf(N2, sb(h))}$`, '比をつくって、もう1組の比と同じになるか、たしかめよう'], [`$${sideOf(N2, sb((i + 1) % 3))}$`, `$∠${nb[i]}$ の頂点から出ている辺を見よう`]]),
    why: { title: 'どの辺どうしをくらべるの？', rule: '**等しい角をはさんでいる辺** を、短いほうどうし、長いほうどうしで組にする。', blocks: [{ fig: tw.even({ alt: CALT, labs: L, angs: mark }), note: '同じ色が、組になる辺' }], warn: '比の順は、いつも「$△ABC$：$△DEF$」にそろえる。' },
  });
}
/** 相似とはいえないとき */
function noSteps(b: Builder, o: Cd, use: C3 | null): KitSolution {
  const { x, y, tw } = o;
  const kx = kindT(x),
    ky = kindT(y);
  const ax = angs3(x),
    ay = angs3(y);
  let reason: string, tip: string, why: Why;
  const labs = [...labT(x, N1), ...labT(y, N2)],
    angs = [...angT(x, N1), ...angT(y, N2)];
  if (ax && ay) {
    restAngles(b, o, true);
    const s = (a: number[]): string => [...a].sort((p, q) => p - q).map((v) => `${v}°`).join('、');
    b.add([left(`#a{△ABC}："${s(ax)}"`), left(`#b{△DEF}："${s(ay)}"`)], {
      label: '角をくらべる',
      goal: '同じ大きさの角が、2組あるか調べる',
      desc: `3つの角を小さい順にならべた。同じ角は ${ax.filter((v) => ay.includes(v)).length ? '1組だけ' : '1組も無い'}`,
      fresh: true,
      fig: tw.first({ alt: CALT, angs: [...ax.map((v, i): AMk => ({ a: angOf(N1, i), v: `${v}°`, pen: ay.includes(v) ? 'c' : 'e' })), ...ay.map((v, i): AMk => ({ a: angOf(N2, i), v: `${v}°`, pen: ax.includes(v) ? 'c' : 'e' }))] }),
      quiz: choose('2つの三角形で、同じ大きさの角は、何組？', ax.filter((v) => ay.includes(v)).length ? '1組だけ' : '1組も無い', [['2組', '3つの角を、小さい順にならべて、くらべよう'], ['3組', '3つの角を、小さい順にならべて、くらべよう']]),
    });
    reason = '等しい角が2組そろわない。角がちがえば、形もちがう';
    tip = '3つの角がぜんぶ分かっていて、同じにならないので、この2つは相似ではない。';
    why = { title: '角が1組だけ同じでは、だめなの？', rule: '1つの角が同じでも、残りの2つの角の分け方は、**いくらでも変えられる**。', blocks: [{ fig: tw.even({ alt: CALT, angs }), note: '向きをそろえても、形がちがう' }], warn: '「2組の角」がそろって、はじめて形が決まる。' };
  } else if (kx === 'sss' && ky === 'sss') {
    rrrSteps(b, o, false);
    reason = '3組の辺の比が、すべて等しいとは言えない';
    tip = '3つの辺がぜんぶ分かっていて、比がそろわないので、この2つは相似ではない。';
    why = { title: '1組だけちがっても、だめなの？', rule: '1つの辺だけ、ちがう倍率でのばすと、**形がゆがむ**。もとの形とは、ちがう三角形になる。', blocks: [{ fig: tw.even({ alt: CALT, labs }), note: '向きをそろえても、形がちがう' }], warn: '合同条件の「辺が等しい」とちがって、くらべるのは比。長さの **差** が同じでも、相似ではない。' };
  } else if (use === 'rar') {
    const vx = x.a.findIndex((v) => v !== null),
      vy = y.a.findIndex((v) => v !== null);
    const out = kx === 'ssa' || ky === 'ssa';
    const n = kx === 'ssa' ? N1 : N2,
      t = kx === 'ssa' ? x : y,
      v = kx === 'ssa' ? vx : vy;
    const sameA = x.a[vx] === y.a[vy];
    const two = t.s.flatMap((q, i) => (q ? [sideOf(n, i)] : []));
    b.add(out ? [left(`"くらべる辺："#c{${two[0]}}と#c{${two[1]}}`), left(`"分かっている角："#e{∠${n[v]}}`)] : [left(`#e{∠${N1[vx]}}=${x.a[vx]}°、#e{∠${N2[vy]}}=${y.a[vy]}°`), ...(sameA ? pairRates(x, y, vx, vy) : [])], {
      label: out ? '角の場所を見る' : sameA ? '辺の比をくらべる' : '間の角をくらべる',
      goal: out ? '角が、2つの辺の間にあるか調べる' : '間の角と、辺の比が、そろっているか調べる',
      desc: out ? `$∠${n[v]}$ は、$${two[0]}$ と $${two[1]}$ に **はさまれていない**。間の角は $∠${two[0].split('').find((c) => two[1].includes(c))}$` : sameA ? '間の角は同じ。でも、角をはさむ2組の辺の比が、そろわない' : '2つの辺にはさまれた角の大きさが、ちがっている',
      fresh: true,
      fig: tw.first({ alt: CALT, labs: labs.map((l) => ({ ...l, pen: 'c' as Pen, hot: !out && sameA })), angs: angs.map((a) => ({ ...a, pen: 'e' as Pen, hot: true })) }),
      quiz: out
        ? choose(`$${two[0]}$ と $${two[1]}$ の、間の角は？`, `$∠${two[0].split('').find((c) => two[1].includes(c))}$`, [[`$∠${n[v]}$`, '2つの辺の、両方に入っている頂点をさがそう'], [`$∠${n.find((c) => c !== n[v] && !(two[0].includes(c) && two[1].includes(c)))}$`, '2つの辺の、両方に入っている頂点をさがそう']])
        : choose('相似と言うのに、たりないのは？', sameA ? '辺の比が、そろっていない' : '間の角が、等しくない', [[sameA ? '間の角が、等しくない' : '角の印が無い', '図の数を、もう一度くらべてみよう'], ['向きが、そろっていない', '向きがちがっても、相似なことがあるよ']]),
    });
    reason = out ? '角が、くらべた2つの辺の間にない' : sameA ? '2組の辺の比が、等しくない' : '間の角が、等しくない';
    tip = out ? `$∠${n[v]}$ のかわりに、間の角 $∠${two[0].split('').find((c) => two[1].includes(c))}$ が分かれば、調べられる。` : '分かっている辺と角を、どう組にしても、相似条件に当てはまらない。';
    why = out ? whySSA(n[v], two[0].split('').find((c) => two[1].includes(c))!) : { title: 'なぜ、両方そろわないといけないの？', rule: '間の角がちがうと、**開きぐあい** がちがう。辺の比がちがうと、**細長さ** がちがう。どちらも、形を変える。', blocks: [{ fig: tw.even({ alt: CALT, labs, angs }), note: '向きをそろえても、形がちがう' }], warn: '「2組の辺の比」と「間の角」の、両方をたしかめる。' };
  } else {
    b.add([left(`#a{△ABC}："${kx === 'aa' ? '角' : '辺が中心'}"`), left(`#b{△DEF}："${ky === 'aa' ? '角' : '辺が中心'}"`)], {
      label: 'くらべるものをさがす',
      goal: '両方で分かっているものを、さがす',
      desc: '同じ種類のもの（角と角、辺と辺）が、相似条件に必要な数だけ、そろっていない',
      fresh: true,
      fig: tw.first({ alt: CALT, labs, angs }),
      quiz: choose('この2つについて、いま言えることは？', '相似条件に使う材料が、そろっていない', [['見た目が似ているから、相似', '見た目は、理由にならないよ'], ['1つでも角が同じなら、相似', '角は、何組そろえばよかったかな？']]),
    });
    reason = '角と角、辺と辺の組が、相似条件に必要な数だけそろっていない';
    tip = '同じ種類の材料が分かれば、もう一度調べられる。';
    why = { title: '材料がそろわないと、どうなるの？', rule: '3つの相似条件の **どれにも当てはまらない** うちは、「相似である」とは言えない。', blocks: [{ lines: [say(`1．${COND3.rrr}`), say(`2．${COND3.rar}`), say(`3．${COND3.aa}`)] }], warn: '図の見た目で決めないこと。' };
  }
  b.add([say(`${reason}。`), ctr('#e{"相似とはいえない"}')], {
    label: '相似条件に当てはめる',
    goal: '3つの相似条件の、どれかに当てはまるか決める',
    desc: 'どの相似条件にも当てはまらないので、相似とはいえない',
    fresh: true,
    fig: tw.even({ alt: CALT, labs, angs }),
    tween: tw.align({ alt: CALT, labs, angs }),
    ms: 1900,
    why,
    quiz: choose('この2つの三角形は？', '相似とはいえない', [['相似といえる', '3つの相似条件の、どれに当てはまるかな？']]),
  });
  return b.done({ answer: '相似とはいえない', check: `${reason}。${tip}`, doneGoal: '相似条件に当てはまらないと分かった！' });
}
/** 間の角が同じで、辺の比がちがうとき：短いほうどうし、長いほうどうしの比 */
function pairRates(x: Tri, y: Tri, vx: number, vy: number): Line[] {
  const s = (t: Tri, v: number, n: readonly string[]): [string, Rat][] => [v, (v + 2) % 3].map((i): [string, Rat] => [sideOf(n, i), t.s[i]!]).sort((p, q) => qnum(p[1]) - qnum(q[1]));
  const [a, b] = [s(x, vx, N1), s(y, vy, N2)];
  return [0, 1].map((i) => rateLine(a[i][0], b[i][0], a[i][1], b[i][1], PEN3[i]));
}
/** 2辺と、間にない角：同じ材料から、2つの形ができる */
/** an は分かっている角の頂点、bn は2つの辺が出会う頂点。その問題の文字で説明する */
export function whySSA(an: string, bn: string): Why {
  const T = N1.includes(an) ? N1 : N2,
    cn = T.find((c) => c !== an && c !== bn)!;
  const s = (p: string, q: string): string => sideOf(T, sideAt(T.indexOf(p), T.indexOf(q)));
  const A: P2 = [60, 40],
    B: P2 = [172, 134];
  const C1: P2 = [150, 40],
    C2: P2 = [194, 40];
  const pic = (k: 0 | 1): Scene =>
    sheet(160, k ? '同じ角と同じ長さで、もう1つの三角形ができた図' : `角 ${an} と、${s(an, bn)} と ${s(bn, cn)} の長さを決めてかいた三角形`, [
      poly('t', [A, B, k ? C2 : C1], { pen: k ? 'b' : 'a', fill: 0.18, w: 2.8 }),
      sideTag('l1', A, B, '6', [200, 0], { pen: 'c' }),
      sideTag('l2', B, k ? C2 : C1, '4', A, { pen: 'c' }),
      txt('va', A, an, { dx: -12, dy: 6 }),
      txt('vb', B, bn, { dy: -13 }),
      txt('vc', k ? C2 : C1, cn, { dx: 6, dy: 14 }),
      txt('ang', A, '40°', { dx: 34, dy: -11, pen: 'e', size: 13 }),
    ] as El[]);
  return { title: '角が間にないと、なぜだめなの？', rule: '2つの辺と、**間にない角** を決めても、三角形は1つに決まらないことがあるから。', blocks: [{ play: [pic(0), pic(1), pic(0)], note: `$∠${an}$、$${s(an, bn)}$、$${s(bn, cn)}$ が同じでも、形のちがう三角形が2つできる` }], warn: '「間の角」は、くらべた2つの辺が **出会う頂点** の角。' };
}

/* ---- あと1つ、何が要る？ ---- */

const FACTS = [
  { v: 'a', t: '∠A ＝ ∠D', m: '∠A=∠D' },
  { v: 'b', t: '∠B ＝ ∠E', m: '∠B=∠E' },
  { v: 'c', t: '∠C ＝ ∠F', m: '∠C=∠F' },
  { v: 'ab', t: 'AB：DE ＝ BC：EF', m: 'AB:DE=BC:EF' },
  { v: 'bc', t: 'BC：EF ＝ CA：FD', m: 'BC:EF=CA:FD' },
  { v: 'ca', t: 'CA：FD ＝ AB：DE', m: 'CA:FD=AB:DE' },
];
/** 比の式に出てくる2つの辺（番号）と、その間の角（頂点の番号） */
const RAT2: Record<string, [number, number, number]> = { ab: [0, 1, 1], bc: [1, 2, 2], ca: [2, 0, 0] };
const more: Part = {
  kind: {
    k: 'more',
    name: 'あと1つ、何が要る？',
    group: G3,
    sub: '相似になるための条件',
    form: '△ABC と △DEF で、\n{a} がわかっている。\nさらに {b} がわかれば、\n相似といえる？',
    f: [],
    o: [
      { name: 'わかっていること', items: FACTS.map(({ v, t }) => ({ v, t })) },
      { name: 'さらに足すこと', items: [...FACTS.slice(1), FACTS[0]].map(({ v, t }) => ({ v, t })) },
    ],
    ex: [vals('more', [], ['a', 'b']), vals('more', [], ['a', 'ca']), vals('more', [], ['a', 'ab']), vals('more', [], ['ab', 'bc'])],
    preview: (v) => {
      const p = readMore(v);
      return MTW.first({ alt: MALT, ...marks([p.f, p.g]) });
    },
  },
  read(v): Job {
    v.f = [];
    const { f, g, c } = readMore(v);
    const M = marks([f, g]),
      l = { alt: MALT, ...M };
    const F = (x: string): string => FACTS.find((q) => q.v === x)!.m;
    return {
      text: `${FACTS.find((q) => q.v === f)!.t.replace(/ ＝ /, '=')} と ${FACTS.find((q) => q.v === g)!.t.replace(/ ＝ /, '=')} で相似？`,
      ask: { text: `$△ABC$ と $△DEF$ で、$${F(f)}$ が分かっている。さらに $${F(g)}$ が分かれば、$△ABC∽△DEF$ といえるだろうか。` },
      start: '相似条件に当てはまるか調べる',
      solve() {
        const b = steps();
        b.start([left(F(f), { tag: '①' })], { label: '分かっていることを書く', goal: '相似条件に当てはまるか調べる', desc: '図に印をつけた。同じ色どうしが、対応する辺や角', fig: MTW.first({ alt: MALT, ...marks([f]) }) });
        b.add([left(F(f), { tag: '①' }), left(F(g), { tag: '②' })], {
          label: 'もう1つを書き足す',
          goal: '足すと、材料が何になるか見る',
          desc: `${c === 'aa' ? '角が2組' : c === 'rrr' ? '①と②を合わせると、3組の辺の比がぜんぶ等しい' : '2組の辺の比と、角が1つ'}になった`,
          fig: MTW.even(l),
          tween: MTW.align(l),
          ms: 1800,
          quiz: choose('①と②を合わせると、材料は？', c === 'aa' ? '2組の角' : c === 'rrr' ? '3組の辺の比' : '2組の辺の比と、1組の角', [['3組の角', '角の印は、いくつついているかな？'], c === 'aa' ? ['2組の辺の比と、1組の角', '辺の印は、ついているかな？'] : ['2組の角', '角の印は、いくつついているかな？'], c === 'rrr' ? ['2組の辺の比と、1組の角', '角の印は、ついているかな？'] : ['3組の辺の比', '比が分かっている辺は、何組かな？']]),
          why: { title: '材料は、どう数えるの？', rule: '図の印を数える。比の式 $1$ つには、**2組の辺** が入っている。', blocks: [{ fig: MTW.even(l), note: '同じ色の辺や角が、1組' }], warn: '「あと何が分かれば条件に合うか」を考えるときは、条件の文をそのまま思い出そう。' },
        });
        if (c === 'no') {
          const [i, j, mid] = RAT2[f.length === 2 ? f : g],
            a = 'abc'.indexOf(f.length === 1 ? f : g);
          b.add([left(`"くらべた辺："#c{${sideOf(N1, i)}}と#d{${sideOf(N1, j)}}`), left(`"間の角："∠${N1[mid]}"　分かっている角："#e{∠${N1[a]}}`)], {
            label: '角の場所を見る',
            goal: '角が、2つの辺の間にあるか調べる',
            desc: `$${sideOf(N1, i)}$ と $${sideOf(N1, j)}$ の間の角は $∠${N1[mid]}$。$∠${N1[a]}$ は、間の角ではない`,
            fresh: true,
            fig: MTW.even({ alt: MALT, labs: M.labs, angs: M.angs!.map((x) => ({ ...x, hot: true })) }),
            quiz: choose(`$${sideOf(N1, i)}$ と $${sideOf(N1, j)}$ の、間の角は？`, `$∠${N1[mid]}$`, N1.filter((_, k) => k !== mid).map((n): [string, string] => [`$∠${n}$`, '2つの辺の、両方に入っている頂点をさがそう'])),
            why: whySSA(N1[a], N1[mid]),
          });
          b.add([ctr('#e{"相似とはいえない"}')], { label: '条件に当てはめる', goal: '相似条件に当てはまるか決める', desc: `「${COND3.rar}」に当てはまらない。足すなら $∠${N1[mid]}=∠${N2[mid]}$ など`, fresh: true, quiz: choose('どれに変えれば、相似といえる？', `$∠${N1[mid]}=∠${N2[mid]}$`, [[`$∠${N1[a]}=∠${N2[a]}$`, 'それは、いま調べた角だよ。間の角は、どれかな？'], ['$BC=EF$', '相似条件に出てくるのは、辺の長さではなくて **比** だよ']]) });
          return b.done({ answer: '相似とはいえない（角が、2組の辺の間にない）', check: `$${F(f.length === 2 ? f : g)}$ のときに足すなら、間の角の $∠${N1[mid]}=∠${N2[mid]}$ か、もう1組の辺の比が等しいこと。`, doneGoal: '足りないものが分かった！' });
        }
        b.add([say(`**${COND3[c]}** から、`), ctr('#a{△ABC}∽#b{△DEF}')], { label: '条件に当てはめる', goal: '相似条件に当てはまるか決める', desc: c === 'rar' ? `$∠${N1[RAT2[f.length === 2 ? f : g][2]]}$ は、比をくらべた2つの辺の **間の角** になっている` : c === 'aa' ? '角が2組等しければ、残りの角も等しくなって、形が決まる' : '3組とも同じ倍率だから、形が決まる', fresh: true, fig: MTW.one({ alt: '大きさをそろえて重ねた図' }), tween: MTW.join(l), ms: 1800, quiz: askWhich(c), why: whyCond(c, MTW, M) });
        return b.done({ answer: `相似といえる（${COND3[c]}）`, check: '材料が、相似条件の文のとおりにそろっている。角だけなら2組、辺の比だけなら3組、まぜるなら「2組の辺の比と間の角」。', doneGoal: '相似条件に当てはまった！' });
      },
    };
  },
};
const MTRI = triAngles(58, 47, 10);
const MTW = new Twin({ p: MTRI, q: MTRI.map((x) => mul(x, 1.45)), na: 'ABC', nb: 'DEF', turn: { deg: 90, flip: false } });
const MALT = '三角形 ABC と三角形 DEF。分かっている辺や角に、同じ色の印がついている';
function marks(fs: string[]): { labs: SLab[]; angs: AMk[] } {
  const labs = new Map<number, Pen>(),
    angs: AMk[] = [];
  let n = 0;
  for (const f of fs)
    if (f.length === 1) {
      n++;
      const i = 'abc'.indexOf(f);
      angs.push({ a: angOf(N1, i), n, pen: 'e' }, { a: angOf(N2, i), n, pen: 'e' });
    } else for (const i of RAT2[f].slice(0, 2)) if (!labs.has(i)) labs.set(i, PEN3[labs.size] === 'e' ? 'b' : PEN3[labs.size]);
  return { labs: [...labs].flatMap(([i, pen]): SLab[] => [{ s: sideOf(N1, i), v: '', pen }, { s: sideOf(N2, i), v: '', pen }]), angs };
}
function readMore(v: Vals): { f: string; g: string; c: C3 | 'no' } {
  const ok = ['a', 'b', 'c', 'ab', 'bc', 'ca'] as const;
  const f = rOpt(v, 0, ok),
    g = rOpt(v, 1, ok);
  if (f === g) throw new UserError('同じものが2つあります。べつのものをえらんでください');
  if (f.length === 1 && g.length === 1) return { f, g, c: 'aa' };
  if (f.length === 2 && g.length === 2) return { f, g, c: 'rrr' };
  const r = f.length === 2 ? f : g,
    a = f.length === 1 ? f : g;
  return { f, g, c: RAT2[r][2] === 'abc'.indexOf(a) ? 'rar' : 'no' };
}

/* ---- 3辺から、相似な組をさがす ---- */

const KANA = ['ア', 'イ', 'ウ'];
const PEN2: Pen[] = ['a', 'b', 'c'];
function readSel(v: Vals): Rat[][] {
  return KANA.map((k, i) => {
    const a = rList(v.f[i], k, { pos: true, max: 999, noFrac: true, minLen: 3, maxLen: 3 });
    const s = [...a].sort((p, q) => qnum(p) - qnum(q));
    if (!less(s[2], qadd(s[0], s[1]))) throw new UserError(`${k} の3つの長さでは、三角形ができません。いちばん長い辺が、ほかの2つの和より短くなるようにしてください`);
    if (a.some((x) => 100 % x.d !== 0)) throw new UserError(`${k} の小数は、小数第2位までにしてください`);
    return a;
  });
}
function selFig(T: Rat[][], o: { hot?: number[]; sorted?: boolean; note?: string[] } = {}): Scene {
  const H = 176;
  const els: El[] = [];
  const big = Math.max(...T.flat().map(qnum));
  T.forEach((t, k) => {
    /* いちばん長い辺を下に置く */
    const s = [...t].sort((p, q) => qnum(q) - qnum(p));
    const L = 62 * Math.min(1, Math.max(0.62, qnum(s[0]) / big)) + 12;
    const kk = L / qnum(s[0]);
    const [A, B, C] = triSSS(...(s.map((x) => qnum(x) * kk) as [number, number, number]));
    const dx = 14 + k * 113 + (90 - L) / 2 + 2,
      dy = 58;
    const p = [A, B, C].map((x): P2 => [x[0] + dx, x[1] + dy]);
    const on = !o.hot || o.hot.includes(k);
    const g: P2 = [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3];
    const op = on ? {} : { o: 0.35 };
    els.push(poly(`t${k}`, p, { pen: on && o.hot ? 'c' : PEN2[k], fill: 0.17, w: 2.6, ...op, ...(on && o.hot ? { hot: true } : {}) }));
    ([[1, 2, 0], [0, 2, 1], [0, 1, 2]] as const).forEach(([a, b, i]) => els.push(sideTag(`l${k}${i}`, p[a], p[b], nv(s[i]), g, { size: 13, ...op })));
    els.push(txt(`n${k}`, [58 + k * 113, 160], KANA[k], { size: 15, bold: true, pen: PEN2[k], ...op }));
    if (o.note?.[k]) els.push(txt(`r${k}`, [58 + k * 113, 16], o.note[k], { size: 15, bold: true, pen: on && o.hot ? 'c' : 'k', ...op }));
  });
  return sheet(H, `3つの三角形${T.map((t, k) => `、${KANA[k]} は3辺が ${t.map(nt).join('、')}`).join('')}`, els);
}
const sel: Part = {
  kind: {
    k: 'sel',
    name: '相似な組をさがす',
    group: G3,
    sub: '3辺の長さをくらべる',
    form: '3辺が、次の長さ（cm）の三角形がある\nア：{0}\nイ：{1}\nウ：{2}\n相似なのは、どれとどれ？',
    f: KANA.map((k) => ({ name: k, keys: [','] as const, ops: '.', size: 'l' as const })).map((x) => ({ ...x, keys: [...x.keys] })),
    ex: [vals('sel', ['4,5,6', '12,8,10', '6,8,9']), vals('sel', ['3,4,5', '6,8,12', '9,15,12']), vals('sel', ['2,3,4', '4,5,6', '6,7,8'])],
    note: '3つの長さを「,」でくぎる',
    preview: (v) => selFig(readSel(v)),
  },
  read(v): Job {
    const T = readSel(v);
    return {
      text: `相似な組は？ ${T.map((t, i) => `${KANA[i]} ${t.map(nt).join(',')}`).join('　')}`.slice(0, 46),
      ask: { text: `3つの辺が、次の長さの三角形がある。\n${T.map((t, i) => `${KANA[i]}：${t.map((x) => `$${nv(x)}'cm'$`).join('、')}`).join('\n')}\n相似な三角形は、どれとどれだろうか。` },
      start: '3つの辺の比を、くらべる',
      solve() {
        const b = steps();
        const S = T.map((t) => [...t].sort((p, q) => qnum(p) - qnum(q))),
          R = S.map((s) => low3(s).join(':'));
        b.start(T.map((t, i) => left(`"${KANA[i]}："${t.map(nv).join('、')}`)), { label: '3辺を見る', goal: '3つの辺の比を、くらべる', desc: '分かっているのは、辺の長さだけ。だから「3組の辺の比」をくらべる', fig: selFig(T) });
        b.add(S.map((t, i) => left(`"${KANA[i]}："${t.map(nv).join(':')}`)), { label: '短い順にならべる', goal: '対応しそうな辺を、同じ順番にそろえる', desc: 'どの三角形も「短い辺：まん中の辺：長い辺」の順に書きなおす', fresh: true, quiz: choose('辺の長さを、くらべやすくするには？', '短い順にならべる', [['書いてある順のまま、くらべる', '書いてある順は、三角形ごとにばらばらだよ'], ['3つの長さをたす', 'まわりの長さだけでは、形は分からないよ']]), why: { title: 'なぜ、短い順にならべるの？', rule: '相似なら、**短い辺は短い辺** に、**長い辺は長い辺** に対応するから。', blocks: [{ fig: selFig(T), note: '図では、いちばん長い辺を下にそろえてある' }], warn: '書いてある順のままくらべると、相似を見のがす。' } });
        b.group({ label: '簡単な比になおす', goal: 'それぞれを、いちばん簡単な整数の比にする', desc: '3つの数を、同じ数でわって、いちばん簡単な整数の比にする', quiz: choose(`${KANA[1]} の3辺の比を、いちばん簡単な整数の比になおすと？`, `$${R[1]}$`, [[`$${R[1].split(':').reverse().join(':')}$`, '短い順にならべているかな？'], [`$${S[1].map((x) => nv(qmul(x, Q(2)))).join(':')}$`, '2倍ではなく、わって小さくできないか考えよう'], [`$${low3(S[1].map((x) => qadd(x, Q(1)))).join(':')}$`, '3つとも同じ数でわれるか、たしかめよう']].filter((x) => x[0] !== `$${R[1]}$` && !(x[0] === `$${S[1].map((q) => nv(qmul(q, Q(2)))).join(':')}$` && R[1] === S[1].map(nv).join(':') && false)) as [string, string][]) });
        S.forEach((t, i) =>
          b.step([left(`"${KANA[i]}："${t.map(nv).join(':')}${R[i] === t.map(nv).join(':') ? '' : `=${R[i]}`}`)], {
            label: `${KANA[i]} の比を出す`,
            desc: R[i] === t.map(nv).join(':') ? 'これ以上、簡単にならない' : `3つとも、同じ数でわると $${R[i]}$`,
            fresh: true,
            fig: selFig(T, { note: R.map((r, k) => (k <= i ? r : '')) }),
            ...(i === 0 ? { why: { title: 'なぜ、3つの辺の比で分かるの？', rule: '「短い：まん中：長い」の比が同じなら、どの辺も **同じ倍率** になっている。', blocks: [{ lines: [ctr('2:3:4'), ctr('4:6:8')], note: 'たとえば、この2つは、どの辺も2倍になっている' }], warn: '**たして** 同じだけ長くしても（$2,3,4$ と $3,4,5$ など）、比は変わってしまう。' } } : {}),
          }),
        );
        const pairs = [[0, 1], [0, 2], [1, 2]].filter(([p, q]) => R[p] === R[q]);
        const all = pairs.length === 3;
        const say1 = all ? 'アとイとウ' : pairs.length ? `${KANA[pairs[0][0]]}と${KANA[pairs[0][1]]}` : '';
        const names3 = ['アとイ', 'アとウ', 'イとウ'];
        b.add([say(pairs.length ? `**${COND3.rrr}** から、` : '同じ比になる組が、無い'), ctr(pairs.length ? `"相似なのは、${say1}"` : '#e{"相似な組は無い"}')], {
          label: '同じ比をさがす',
          goal: '比が同じ組を見つけて、相似条件を言う',
          desc: pairs.length ? `${say1} は、どちらも $${R[pairs[0][0]]}$。3組の辺の比が、すべて等しい` : '3つの比が、どれもちがう。だから、相似な組は無い',
          fresh: true,
          fig: selFig(T, { note: R, hot: all ? [0, 1, 2] : pairs.length ? pairs[0] : [] }),
          quiz: choose('相似なのは、どれ？', pairs.length ? say1 : '相似な組は無い', [...names3.filter((x) => x !== say1 && !all).map((x): [string, string] => [x, '簡単にした比が、同じかどうかを見よう']), [pairs.length ? '相似な組は無い' : 'ぜんぶ相似', '簡単にした比を、1つずつくらべよう']]),
          why: { title: '長さの差が同じでも、だめなの？', rule: '相似は **かけ算** の関係。どの辺も同じ数だけ **長く** しても、形は変わってしまう。', blocks: [{ lines: [ctr('2:3:4'), ctr('4:5:6=(2+2):(3+2):(4+2)')], note: '2 ずつ長くしても、比は同じにならない' }], warn: '「差」ではなく「比」をくらべる。' },
        });
        const [p, q] = pairs[0] ?? [0, 1];
        return b.done({ answer: pairs.length ? `${say1}（${COND3.rrr}）` : '相似な組は無い', check: pairs.length ? `${KANA[p]} と ${KANA[q]} の対応する辺の比は、$${nv(S[p][0])}:${nv(S[q][0])}$、$${nv(S[p][1])}:${nv(S[q][1])}$、$${nv(S[p][2])}:${nv(S[q][2])}$。どれも $${low(S[p][0], S[q][0]).join(':')}$。` : `3つの比 $${R[0]}$、$${R[1]}$、$${R[2]}$ が、どれもちがう。`, doneGoal: pairs.length ? '相似な組が見つかった！' : '相似な組が無いと分かった！' });
      },
    };
  },
};

/* ---- 対応する辺が決まっていないとき ---- */

const multi: Part = {
  kind: {
    k: 'multi',
    name: '何通りできる？',
    group: G3,
    sub: '対応する辺が決まっていない',
    form: '3辺が {0}、{1}、{2}（cm）の\n三角形と相似で、\n1つの辺が {3} cm の三角形は？\n（ぜんぶ考える）',
    f: ['1つめの辺', '2つめの辺', '3つめの辺', '分かっている1辺'].map((name) => ({ name, ops: '.', size: 's' as const })),
    ex: [vals('multi', [2, 3, 4, 12]), vals('multi', [3, 4, 6, 12]), vals('multi', [4, 4, 6, 12])],
  },
  read(v): Job {
    const T = [0, 1, 2].map((i) => rLen(v, i, ['1つめの辺', '2つめの辺', '3つめの辺'][i])),
      w = rLen(v, 3, '分かっている1辺');
    const S = [...T].sort((p, q) => qnum(p) - qnum(q));
    if (!less(S[2], qadd(S[0], S[1]))) throw new UserError('この3辺では、三角形ができません。いちばん長い辺が、ほかの2つの和より短くなるようにしてください');
    /* どの辺が w に当たるか（同じ長さの辺は、まとめて1回） */
    const C = [0, 1, 2].filter((i) => i === 0 || !same(S[i], S[i - 1]));
    const nm = ['いちばん短い辺', 'まん中の長さの辺', 'いちばん長い辺'];
    const nameOf = (i: number): string => (C.length === 1 ? 'どの辺' : C.length === 2 ? (same(S[i], S[(i + 1) % 3]) || same(S[i], S[(i + 2) % 3]) ? '等しい2つの辺の1つ' : '残りの1つの辺') : nm[i]);
    const p = [...triSSS(qnum(S[2]), qnum(S[1]), qnum(S[0]))]; /* BC がいちばん長い。AB が短い辺、CA がまん中 */
    const side = ['AB', 'CA', 'BC'],
      side2 = ['DE', 'FD', 'EF'];
    const tw = (k: number): Twin => new Twin({ p, q: p.map((x) => mul(x, k)), na: 'ABC', nb: 'DEF', h: 186 });
    const alt = '左がもとの三角形、右が相似な三角形。';
    const l1 = S.map((x, i): SLab => ({ s: side[i], v: nv(x) }));
    return {
      text: `${T.map(nt).join('、')} と相似で、1辺が ${nt(w)} の三角形`,
      ask: { text: `3つの辺が $${nv(T[0])}'cm'$、$${nv(T[1])}'cm'$、$${nv(T[2])}'cm'$ の三角形がある。これと相似で、1つの辺が $${nv(w)}'cm'$ の三角形を、すべて考えて、まわりの長さを求めよう。` },
      start: `${nt(w)} cm が、どの辺に対応するかで分ける`,
      solve() {
        const b = steps();
        b.start([left(`"もとの三角形："${S.map(nv).join('、')}`), left(`"相似な三角形の1辺："#e{${nv(w)}}`)], { label: '分かっていることを見る', goal: `${nt(w)} cm が、どの辺に対応するかで分ける`, desc: `$${nv(w)}'cm'$ が、**どの辺に対応するか** は書いていない`, fig: tw(1.5).even({ alt, labs: [...l1, ...side2.map((s): SLab => ({ s, v: '？', pen: 'k' }))] }) });
        b.add(C.map((i, k) => left(`"${'①②③'[k]} ${nameOf(i)}："${nv(S[i])}⇔#e{${nv(w)}}`.replace('⇔', '→'))), {
          label: '場合を分ける',
          goal: '対応する辺の候補を、ぜんぶ書き出す',
          desc: `$${nv(w)}'cm'$ に対応する辺の候補は、$${C.length}$ 通り。1つずつ調べる`,
          fresh: true,
          quiz: choose(`$${nv(w)}'cm'$ に対応する辺の候補は、何通り？`, `$${C.length}$ 通り`, [['$1$ 通り', 'いちばん長い辺とは、書いていないよ。ほかの辺でもよいね'], C.length !== 3 ? ['$3$ 通り', '同じ長さの辺があるよ。同じものを、2回数えていないかな？'] : ['$2$ 通り', '3つの辺の、どれに対応してもよいよ']]),
          why: C.length < 2 ? { title: 'どの辺に対応しても、同じなの？', rule: `3つの辺が、どれも $${nv(S[0])}'cm'$ で同じ。だから、**どの辺に対応しても、できる三角形は同じ**。`, blocks: [{ fig: tw(qnum(qdiv(w, S[0]))).even({ alt, labs: [...l1, { s: side2[0], v: nv(w), pen: 'e' }] }), note: '3つの辺の長さがちがう三角形なら、3通りになるよ' }], warn: '同じ長さの辺があるときは、同じものを2回数えないようにしよう。' } : { title: 'なぜ、1通りではないの？', rule: `$${nv(w)}'cm'$ の辺が、**短い辺かもしれないし、長い辺かもしれない** から。どれに対応するかで、大きさが変わる。`, blocks: [{ play: C.map((i) => tw(qnum(qdiv(w, S[i]))).even({ alt, labs: [...l1, { s: side2[i], v: nv(w), pen: 'e' }] })), note: '同じ $'.concat(`${nv(w)}'cm'$ でも、三角形の大きさがちがう`) }], warn: '1通り見つけて、安心しないこと。' },
        });
        const sum = S.reduce((x, y) => qadd(x, y));
        const out = C.map((i, k) => {
          const r = qdiv(w, S[i]),
            U = S.map((x) => qmul(x, r)),
            per = qmul(sum, r);
          b.group({ label: `${'①②③'[k]}の場合`, goal: `${nt(S[i])} cm の辺が ${nt(w)} cm になる場合を調べる`, desc: `倍率は $${nv(w)}÷${nv(S[i])}=${nv(r)}$。まわりの長さは $${nv(per)}'cm'$`, quiz: choose(`$${nv(S[i])}'cm'$ の辺が $${nv(w)}'cm'$ になるとき、ほかの辺も何倍？`, `$${nv(r)}$ 倍`, [[`$${nv(qdiv(S[i], w))}$ 倍`, 'もとの長さの何倍になったかな？ わる順をたしかめよう'], [`$${nv(qmul(r, Q(2)))}$ 倍`, `$${nv(S[i])}$ に何をかけると $${nv(w)}$ になるかな？`], less(S[i], w) && [`$${nv(qsub(w, S[i]))}$ 倍`, 'ひき算ではなくて、「何倍か」を考えよう']]) });
          b.step([ctr(`"倍率："${nv(w)}÷${nv(S[i])}=#c{${nv(r)}}`)], { label: `${'①②③'[k]} 倍率を出す`, desc: `$${nv(S[i])}'cm'$ が $${nv(w)}'cm'$ になるので、$${nv(r)}$ 倍`, fresh: true, fig: tw(qnum(r)).even({ alt, labs: [...l1.map((l, q) => (q === i ? { ...l, pen: 'e' as Pen, hot: true } : l)), { s: side2[i], v: nv(w), pen: 'e', hot: true }] }), ...(k === 0 ? { why: { title: 'なぜ、ほかの辺も同じ倍率なの？', rule: '相似な図形は、どの辺も **同じ倍率** で大きく（小さく）した形だから。', blocks: [{ lines: S.map((x, q) => ctr(`${nv(x)}×${nv(r)}=${nv(U[q])}`)) }], warn: '倍率は「分かっている辺 ÷ もとの対応する辺」。' } } : {}) });
          b.step([ctr(`"3辺："${U.map((x, q) => (q === i ? `#e{${nv(x)}}` : nv(x))).join('、')}`), ctr(`"まわり："${U.map(nv).join('+')}=${nv(per)}`)], { label: `${'①②③'[k]} 3辺を出す`, desc: `3つの辺をぜんぶ $${nv(r)}$ 倍して、たす${same(r, Q(1)) ? '。相似比 $1:1$ なので、これはもとの三角形と合同' : ''}`, fresh: true, fig: tw(qnum(r)).even({ alt, labs: [...l1, ...U.map((x, q): SLab => ({ s: side2[q], v: nv(x), ...(q === i ? { pen: 'e' as Pen } : {}) }))] }) });
          return { U, per };
        });
        return b.done({ answer: `$${C.length}$ 通り。まわりの長さは ${out.map((x) => `$${nv(x.per)}'cm'$`).join('、')}`, check: `もとのまわりの長さは $${nv(sum)}'cm'$。まわりの長さも、それぞれの倍率をかけたものになっている。`, doneGoal: 'ぜんぶの場合を調べられた！' });
      },
    };
  },
};

export const CONDS: Part[] = [cond, more, sel, multi];
