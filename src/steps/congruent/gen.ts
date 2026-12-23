/* 図を変えても、同じ証明が使えるか（レベル3）。
 *
 * 証明は、かいた図1つだけの話ではない。仮定が成り立っている図なら、どれにでも使える。
 * それを、図を動かして見せる。仮定を守ったまま変えるとき（len・ang・mir）、仮定が1つくずれるとき（off）、
 * はかって確かめただけのとき（mea）の5つ。 */
import { centroid, rot, type P2 } from '../../figure/geom.ts';
import { angTxt, sideTxt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps } from '../../kit/build.ts';
import { left, say } from '../../kit/line.ts';
import { COND, Dia, ProofFig, ProofWriter, answerOf, factKey, factMx, fine, marksOf, names, settle, sway, type Fact, type Look, type Mark, type Proof } from '../../kit/proof.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { figOf } from './figs.ts';
import { G_LOGIC } from './hyp.ts';
import type { Job, Part } from './job.ts';
import { plainText, setup, type Setup } from './pf.ts';

interface Base {
  v: string;
  t: string;
  f: string;
  h: string[];
  g: string;
  /** 「仮定をくずす」で、くずす仮定（h の番号）と、その言い方 */
  off: number;
  offT: string;
}
const BASES: Base[] = [
  { v: 'c', t: '交わる線分（AC＝BD）', f: 'cross', h: ['ao', 'co'], g: 'sd', off: 1, offT: '$CO$ と $DO$ の長さを、ちがう長さにした' },
  { v: 'k', t: 'たこ形（∠B＝∠D）', f: 'kite', h: ['ab', 'cb'], g: 'bd', off: 1, offT: '$CB$ と $CD$ の長さを、ちがう長さにした' },
  { v: 's', t: '共通の辺（∠A＝∠D）', f: 'share', h: ['ab', 'ac'], g: 'aa', off: 1, offT: '$AC$ と $DB$ の長さを、ちがう長さにした' },
  { v: 'b', t: '角の二等分線（PA＝PB）', f: 'bis', h: ['bi', 'oa'], g: 'pa', off: 1, offT: '$OA$ と $OB$ の長さを、ちがう長さにした' },
  { v: 'p', t: '線分の中点（PA＝PB）', f: 'perp', h: ['mi', 'pe'], g: 'pa', off: 1, offT: '$PM$ を、$AB$ に対してななめにした' },
  { v: 'd', t: '四角形（BC＝DA）', f: 'diag', h: ['ab', 'pb'], g: 'bc', off: 0, offT: '$AB$ と $CD$ の長さを、ちがう長さにした' },
];
type Way = 'len' | 'ang' | 'mir' | 'off' | 'mea';
const WAYS: { v: Way; t: string }[] = [
  { v: 'len', t: '辺の長さを変えた' },
  { v: 'off', t: '仮定の1つを、くずした' },
  { v: 'ang', t: '角の大きさを変えた' },
  { v: 'mea', t: 'いくつかの図をはかって確かめた' },
  { v: 'mir', t: '図を回して、裏返した' },
];

const mapP = (d: Dia, f: (p: P2) => P2): Record<string, P2> => Object.fromEntries(Object.entries(d.P).map(([k, p]) => [k, f(p)]));
/** 仮定を守ったまま、to の形に近づけていく（とちゅうの形も、仮定を守っている） */
function drift(d: Dia, facts: readonly Fact[], to: Readonly<Record<string, P2>>, n: number = 12): Dia[] {
  const out = [d];
  for (let i = 1; i <= n; i++) {
    const e = settle(d, facts, Object.fromEntries(Object.entries(d.P).map(([k, p]) => [k, [p[0] + ((to[k][0] - p[0]) * i) / n, p[1] + ((to[k][1] - p[1]) * i) / n] as P2])));
    if (!e) break;
    out.push(e);
  }
  return out;
}
/** のばす・ずらす。図がつぶれないように、変え方を少しずつ小さくしてためす */
function change(d: Dia, facts: readonly Fact[], sx: number, sy: number, shear: number): Dia[] {
  const g = centroid(Object.values(d.P));
  for (const q of [1, 0.8, 0.6, 0.4, 0.2]) {
    const D = drift(
      d,
      facts,
      mapP(d, ([x, y]) => [g[0] + (x - g[0]) * (1 + (sx - 1) * q) + (y - g[1]) * shear * q, g[1] + (y - g[1]) * (1 + (sy - 1) * q)]),
    );
    if (D.length === 13 && fine(D[12])) return D;
  }
  return [d, d];
}
/** 回しながら、裏返す（紙をめくるように、横はばが0になってから、反対がわへ開く） */
function flip(d: Dia): Dia[] {
  const g = centroid(Object.values(d.P));
  return Array.from({ length: 17 }, (_, i) => {
    const t = i / 16,
      c = Math.cos(Math.PI * t);
    return d.at(mapP(d, ([x, y]) => rot([g[0] + (x - g[0]) * (Math.abs(c) < 0.04 ? 0.04 : c), y], 28 * t, g)));
  });
}

interface GenSet {
  bs: Base;
  way: Way;
  s: Setup;
  p: Proof;
  facts: Fact[];
}
function genOf(bv: string, wv: string): GenSet {
  const bs = BASES.find((x) => x.v === bv)!;
  const s = setup(figOf(bs.f), '', bs.h, bs.g);
  return { bs, way: wv as Way, s, p: s.proof!, facts: s.givens.flatMap((g) => g.f) };
}

export const GEN: Part = {
  kind: {
    k: 'gen',
    name: '図を変えても使える？',
    group: G_LOGIC,
    sub: '証明がいつでも成り立つわけ',
    form: '証明：{a}\n図：{b}\nこのとき、証明について\n言えることを考えよう。',
    f: [],
    o: [
      { name: 'どの証明か', items: BASES.map(({ v, t }) => ({ v, t })) },
      { name: '図をどうしたか', items: WAYS.map(({ v, t }) => ({ v, t })) },
    ],
    ex: [vals('gen', [], ['c', 'len']), vals('gen', [], ['p', 'off']), vals('gen', [], ['k', 'ang']), vals('gen', [], ['c', 'mea']), vals('gen', [], ['d', 'mir'])],
    note: '仮定が成り立つ図なら、どんな形でも使える',
    preview: (v) => {
      const { s, p } = genOf(v.o[0], v.o[1]);
      return new ProofFig(s.d).scene({ alt: plainText(s.shape.intro), marks: marksOf(p) });
    },
  },
  read(v) {
    v.f = [];
    const x = genOf(
      rOpt(v, 0, BASES.map((q) => q.v)),
      rOpt(v, 1, WAYS.map((q) => q.v)),
    );
    return x.way === 'mea' ? measured(x) : changed(x);
  },
};
const num = (n: number): string => (Math.round(n * 10) / 10).toFixed(1);
/** 図をはかった値（辺は長さ、角は大きさ） */
const vOf = (d: Dia, f: Fact, i: 0 | 1): string => (f.k === 'ang' ? `${Math.round(d.deg(i ? f.b! : f.a))}°` : num(d.len(i ? f.b! : f.a)));
/** 図に、はかった値を書く */
function scale(d: Dia, f: Fact): El[] {
  if (f.k !== 'seg' && f.k !== 'ang') return [];
  const g = centroid(Object.values(d.P));
  return ([0, 1] as const).map((i) => {
    const n = names(i ? f.b! : f.a).map((x) => d.P[x]);
    return f.k === 'seg' ? sideTxt(`val${i}`, n[0], n[1], vOf(d, f, i), g, { pen: 'e', size: 13.5, d: 19, box: true }) : angTxt(`val${i}`, n[0], n[1], n[2], vOf(d, f, i), { pen: 'e', size: 13.5, d: 40, box: true });
  });
}
const claim = (x: GenSet): string => `「${x.s.hyps.map((h) => h.g ?? `$${h.t.replace(/＝/g, '=').replace(/ \/\/ /g, '//')}$`).join('、')} ならば $${factMx(x.s.d, x.p.goal)}$」`;
const condOf = (p: Proof): string => COND[p.moves.find((m) => m.k === 'cong')!.cond!];

/** 図を変えたとき */
function changed(x: GenSet): Job {
  const { bs, way, s, p, facts } = x;
  const goal = `$${factMx(s.d, p.goal)}$`;
  const off = way === 'off';
  const say1 = off ? bs.offT : way === 'len' ? '仮定はそのままで、辺の長さを変えた' : way === 'ang' ? '仮定はそのままで、角の大きさを変えた' : '図を回して、裏返した';
  return {
    text: `${bs.t}：${WAYS.find((w) => w.v === way)!.t}`,
    ask: { text: `${s.shape.intro}\n${claim(x)}を証明した。\nそのあと、**${off ? plainText(bs.offT) : say1}**。変えたあとの図にも、同じ証明は使える？` },
    start: '変えたあとの図に、同じ証明が使えるか考える',
    solve() {
      const d = s.d;
      const bh = s.givens[s.givens.length - s.hyps.length + bs.off];
      const rest = facts.filter((f) => !bh.f.some((q) => factKey(d, q) === factKey(d, f)));
      const D = off ? sway(d, rest, bh.f[0])! : way === 'len' ? change(d, facts, 1.35, 0.78, 0) : way === 'ang' ? change(d, facts, 0.92, 1.05, bs.f === 'cross' ? -0.5 : 0.42) : flip(d);
      const last = D[D.length - 1];
      const F = new ProofFig(d, { also: [last, D[Math.floor(D.length / 2)]] });
      const alt = plainText(s.shape.intro).replace(/。$/, '');
      const b = steps();
      const broken = (f: Fact): boolean => off && bh.f.some((q) => factKey(d, q) === factKey(d, f));
      const base = marksOf(p);
      const keep = base.filter((m) => !broken(m.f));
      const look = (marks: readonly Mark[], tail: string, e?: Dia): Look => ({ alt: `${alt}。${tail}`, marks, ...(e ? { d: e } : {}) });
      b.start(answerOf(p).map(say), {
        label: '元の証明を見る',
        goal: '変えたあとの図に、同じ証明が使えるか考える',
        desc: '証明の中に、長さや角の **数** が出てくるかどうかにも注目しよう',
        fig: F.scene(look([...marksOf(p, p.moves.length - 1, { hot: false }).map((m) => (m.role === 'goal' ? { ...m, equal: true } : m))], '証明に使った印をつけたところ')),
      });
      const mv = F.morph(D, () => look(keep, '形を変えているところ'));
      b.add([say(say1)], {
        label: '図を変える',
        goal: '図が変わると、何が変わるかを見る',
        desc: off ? `図を動かして、${bh.t} を **くずした**。ほかの仮定は、そのまま` : way === 'mir' ? '向きは変わっても、辺の長さも角の大きさも、変わらない' : '形は変わったけれど、緑の印（仮定）は **そのまま**',
        fig: F.scene(look(keep, '形を変えたあと', last)),
        tween: mv,
        ms: way === 'mir' ? 2400 : 2000,
        quiz: choose('同じ証明が使えるかは、どこで決まる？', '仮定が、変えたあとも成り立つか', [
          ['図の見た目が、にているか', '見た目がちがっても、使えることがあるよ。証明は、何から出発していたかな？'],
          ['辺の長さが、元と同じか', '証明の中に、長さの数は出てこないね'],
          ['図が、きれいにかけているか', '図は、考えるための助け。きれいかどうかは、関係ないよ'],
        ]),
      });
      /* 仮定を1つずつ */
      const G = s.givens;
      const v2 = (f: Fact, bad: boolean): string => (f.k !== 'seg' && f.k !== 'ang' ? '' : bad ? `（$${vOf(last, f, 0)}$ と $${vOf(last, f, 1)}$）` : `（どちらも $${vOf(last, f, 0)}$）`);
      const lineH = G.map((g) => {
        const bad = g.f.some(broken);
        return say(`$#${bad ? 'e' : 'c'}{${bad ? '×' : '○'}}$ ${g.t}${g.f.length === 1 ? v2(g.f[0], bad) : ''}`);
      });
      b.group({
        label: '仮定を確かめる',
        goal: '変えたあとの図で、仮定が成り立つか見る',
        desc: '変えたあとの図を見ながら、仮定を1つずつ確かめる',
        quiz: choose('変えたあとの図で、仮定は成り立っている？', off ? `${bh.t} が、くずれている` : 'ぜんぶ成り立っている', [
          ...(off ? ([['ぜんぶ成り立っている', '図のどこを動かしたか、思い出そう']] as [string, string][]) : ([['1つ、くずれている', '緑の印は、ぜんぶ残っているよ']] as [string, string][])),
          ...G.filter((g) => !g.f.some(broken)).map((g): [string, string] => [`${g.t} だけが、くずれている`, `${g.t} は、変えたあとも成り立っているよ。図の印を見よう`]),
          ['ぜんぶ、くずれている', '図の印を、1つずつ見よう。残っているものがあるよ'],
        ]),
      });
      G.forEach((g, i) => {
        const bad = g.f.some(broken);
        b.step(lineH.slice(0, i + 1), {
          label: `仮定 ${i + 1}つめ`,
          desc: bad ? `${g.t} は、もう成り立っていない` : `${g.t} は、変えたあとも成り立っている`,
          fig: F.scene(look([...keep.map((m) => (g.f.some((f) => factKey(d, f) === factKey(d, m.f)) ? { ...m, hot: true } : m)), ...(bad ? g.f.map((f): Mark => ({ f, role: 'goal', hot: true })) : [])], `${plainText(g.t)} を確かめるところ`, last)),
          ...(i === G.length - 1
            ? {
                why: {
                  title: '仮定だけを見れば、いいの？',
                  rule: '証明の **出発点** は、仮定だけ。仮定が成り立っていれば、あとは同じ道すじで、結論まで進める。',
                  blocks: [{ fig: F.scene(look(keep, '仮定の印だけをつけたところ', last)), note: off ? `${bh.t} の印が、なくなってしまった` : '緑の印が、ぜんぶ残っている' }],
                  warn: '図の向き・大きさ・見た目は、出発点ではない。ちがっていても、気にしなくてよい。',
                },
              }
            : {}),
        });
      });
      /* 証明の行 */
      const cg = p.moves.find((m) => m.k === 'cong')!;
      let dead = false;
      const rows: { t: string; ok: boolean }[] = [];
      p.moves.forEach((m) => {
        if (m.k === 'open') return;
        if (m.k === 'fact' && m.g >= 0 && broken(m.f)) dead = true;
        const uses = m.k === 'cong' || p.moves.indexOf(m) > p.moves.indexOf(cg);
        const ok = m.k === 'fact' && !uses ? !broken(m.f) : !dead;
        const t = m.k === 'cong' ? `${COND[m.cond!]} → $${m.math}$` : `${m.because}$${m.math}$${!uses && m.g < 0 && !/\/\/|⊥/.test(m.because) ? '（いつも）' : ''}`;
        rows.push({ t, ok });
      });
      const always = p.moves.find((m) => m.k === 'fact' && m.g < 0 && p.moves.indexOf(m) < p.moves.indexOf(cg));
      b.add(
        rows.map((r) => say(`$#${r.ok ? 'c' : 'e'}{${r.ok ? '○' : '×'}}$ ${r.t}`)),
        {
          label: '証明の行を見なおす',
          goal: '1行ずつ、変えたあとも言えるか見る',
          desc: off ? '仮定の行が1つ使えない。材料が足りないので、**合同も、結論も、言えなくなる**' : '仮定の行も、いつも正しいきまりの行も、そのまま。だから、結論まで **同じ文で** 言える',
          fig: F.scene(look([...keep, ...(always ? [{ f: always.f, role: 'found' as const }] : []), { f: p.goal, role: 'goal', hot: true, ...(off ? {} : { equal: true }) }], off ? '結論が、成り立たなくなったところ' : '結論も成り立っているところ', last)),
          quiz: off
            ? choose('証明の中で、はじめに使えなくなるのは、どの行？', `「仮定より、${bh.t}」の行`, [
                [always ? `「${always.because}…」の行` : '1行目', 'それは、どんな図でも成り立つきまりだよ'],
                ['どの行も使える', '仮定が1つ、くずれていたね。その仮定を使っている行は、あるかな？'],
                ['さいごの行だけ', 'さいごの行は、その前の行から言えることだよ。もっと前に、言えない行はないかな？'],
              ])
            : choose('元の証明で、書きなおす行は？', '1行もない', [
                ['仮定の行', '仮定は、変えたあとも成り立っていたよ'],
                ['合同条件の行', '等しいもの3つは、変わっていないよ。だから、合同条件も同じ'],
                ['ぜんぶの行', '証明の中に、変わってしまったものは出てくるかな？'],
              ]),
          why: off
            ? {
                title: '仮定が1つくずれると、なぜだめなの？',
                rule: '証明は、前の行を使って、次の行を言う。**1か所でも切れると**、その先は、つながらない。',
                blocks: [{ play: [0, 0.5, 1].map((t): Scene => F.morph(D, () => look([...keep, { f: p.goal, role: 'goal' }], '形を変えているところ'))(t)), note: `${bh.t} がくずれると、${goal} もくずれていく` }],
                warn: '「この証明が使えない」だけで、「ぜったいに等しくならない」とまでは言えない。',
              }
            : {
                title: '図が変わっても使えるのは、なぜ？',
                rule: '証明で使ったのは、**仮定** と、**いつも正しいきまり** だけ。図の長さや、見た目は使っていない。',
                blocks: [{ play: [0, way === 'mir' ? 0.3 : 0.5, 1].map((t): Scene => F.morph(D, () => look([...keep, { f: p.goal, role: 'goal', equal: true }], '形を変えているところ'))(t)), note: 'どの図でも、緑の印（仮定）と、赤の印（結論）が成り立っている' }],
                warn: '証明を1つ書けば、仮定に合う図 **ぜんぶ** について、言ったことになる。',
              },
        },
      );
      const both = p.goal;
      b.add([left(off ? `#e{${factMx(d, both).replace('=', '≠')}}　"（${vOf(last, both, 0)} と ${vOf(last, both, 1)}）"` : `#e{${factMx(d, both)}}　"（どちらも ${vOf(last, both, 0)}）"`)], {
        label: '図でも確かめる',
        goal: '変えたあとの図で、結論を見る',
        desc: off ? 'この図では、結論の2つの大きさが、ちがっている' : '図をはかってみても、結論どおりになっている。でも、理由は図ではなくて、**証明**',
        fig: F.scene({ ...look([...keep, { f: both, role: 'goal', hot: true, ...(off ? {} : { equal: true }) }], '結論の大きさを、はかったところ', last), extra: scale(last, both) }),
      });
      return b.done({
        answer: off ? `使えない。${goal} とは言えない` : `そのまま使える。${goal} と言える`,
        check: off ? `証明の中の「仮定より、${bh.t}」が言えないので、${condOf(p)}ことも言えない。` : `証明に出てくるのは「等しい」という関係だけ。長さや角の大きさの数は、1つも出てこない。`,
        doneGoal: off ? '仮定の大切さが、分かった！' : '証明の強さが、分かった！',
      });
    },
  };
}

/** はかって確かめただけのとき */
function measured(x: GenSet): Job {
  const { bs, s, p, facts } = x;
  const goal = `$${factMx(s.d, p.goal)}$`;
  return {
    text: `${bs.t}：はかって確かめた`,
    ask: { text: `${s.shape.intro}\n${claim(x)}が正しいかどうかを、図を3つかいて、**はかって確かめた**。\n3つとも、${goal} だった。これで、証明したことになる？` },
    start: 'はかって確かめることと、証明のちがいを考える',
    solve() {
      const d = s.d;
      const D1 = change(d, facts, 1.3, 0.8, 0),
        D2 = change(d, facts, 0.95, 1.05, bs.f === 'cross' ? -0.5 : 0.42);
      const A = D1[D1.length - 1],
        B = D2[D2.length - 1];
      const mid = drift(A, facts, B.P);
      const F = new ProofFig(d, { also: [A, B, mid[Math.floor(mid.length / 2)]] });
      const alt = plainText(s.shape.intro).replace(/。$/, '');
      const b = steps();
      const G = marksOf(p);
      const g = p.goal;
      const look = (tail: string, e: Dia, hot = true): Look => ({ alt: `${alt}。${tail}`, marks: [...G, { f: g, role: 'goal', hot }], d: e, extra: scale(e, g) });
      const [n1, n2] = [0, 1].map((i) => (g.k === 'ang' ? d.angName(i ? g.b! : g.a) : i ? g.b! : g.a));
      const lineOf = (i: number, e: Dia) => left(`"図${i}："${n1}=${vOf(e, g, 0)}"、"${n2}=${vOf(e, g, 1)}`);
      b.start([say(`${claim(x)}は、いつも正しいかな？`)], {
        label: '問題を読む',
        goal: 'はかって確かめることと、証明のちがいを考える',
        desc: '図をいくつかかいて、はかってみる',
        fig: F.scene({ alt, marks: [...G, { f: g, role: 'goal', ask: true }] }),
      });
      b.group({ label: 'はかった結果を見る', goal: '3つの図で、はかった値を見る', desc: '形のちがう図を3つかいて、結論の所をはかる' });
      b.step([lineOf(1, d)], { label: '1つめの図', desc: '2つとも、同じ値になった', fig: F.scene(look('1つめの図をはかったところ', d)) });
      b.step([lineOf(1, d), lineOf(2, A)], { label: '2つめの図', desc: '辺の長さを変えても、やはり同じ値', fig: F.scene(look('2つめの図をはかったところ', A)), tween: F.morph(D1, (e) => look('形を変えているところ', e)), ms: 1800 });
      b.step([lineOf(1, d), lineOf(2, A), lineOf(3, B)], { label: '3つめの図', desc: '角の大きさを変えても、やはり同じ値。いつも正しい気がしてくる', fig: F.scene(look('3つめの図をはかったところ', B)), tween: F.morph(mid.length === 13 ? mid : [A, B], (e) => look('形を変えているところ', e)), ms: 1800 });
      const back = drift(B, facts, d.P);
      b.add([say('3つの図では、正しかった'), say('でも、**ためしていない図** が、まだいくらでもある')], {
        label: '足りないことを見つける',
        goal: 'これで証明と言えるか、考える',
        desc: 'それに、はかった値には、かならず小さなずれがある。「ぴったり同じ」とは、はかっただけでは言えない',
        fig: F.scene({ alt: `${alt}。形を、つぎつぎに変えているところ`, marks: [...G, { f: g, role: 'goal', ask: true }] }),
        tween: F.morph(back.length === 13 ? [...back, ...[...D2].slice(1), ...[...D2].reverse().slice(1)] : [B, d], () => ({ alt: `${alt}。形を、つぎつぎに変えているところ`, marks: [...G, { f: g, role: 'goal', ask: true }] })),
        ms: 3000,
        quiz: choose('3つの図で確かめた。証明したことになる？', 'ならない', [
          ['なる。3つとも等しかったから', '4つめの図でも等しいと、言い切れるかな？ 図は、いくらでもかけるよ'],
          ['なる。ちがう形でためしたから', 'まだためしていない形が、いくらでもあるね'],
          ['100こ、ためせばなる', '100こでも、101こめが同じになるとは、言い切れないよ'],
        ]),
        why: {
          title: 'はかることには、意味がないの？',
          rule: '**見当をつける** のに役に立つ。「正しそうだ」と思ったら、そのわけを証明する。',
          blocks: [{ text: 'はかる：1つの図について、「だいたい等しい」と分かる。\n証明する：仮定に合う図 **ぜんぶ** について、「かならず等しい」と言える。' }],
          warn: '反対に、成り立たない図が **1つ** 見つかれば、「正しくない」と言い切れる。',
        },
      });
      const W = new ProofWriter(b, p, F, { alt });
      W.whole();
      return b.done({
        answer: '証明したことにはならない',
        check: `証明なら、図を1つもはからずに、仮定に合う図ぜんぶで ${goal} と言える。上の証明には、長さや角の数が、1つも出てこない。`,
        doneGoal: 'はかることと、証明のちがいが分かった！',
      });
    },
  };
}
