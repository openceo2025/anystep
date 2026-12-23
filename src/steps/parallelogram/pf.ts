/* 証明の問題（図ごとに1つの型）。仮定と結論をえらぶと、証明を書く。仮定が足りないときは、足りないわけと、足せばよいものを出す。
 * 証明を見つけるのも、途中式に書き出すのも、共通の部品（src/kit/proof.ts）がする。 */
import { UserError } from '../../core/step.ts';
import { say } from '../../kit/line.ts';
import { ProofFig, ProofWriter, altOf, checkText, factKey, factMx, prepare, writeShort, Dia, type Fact, type Given, type Mark, type Proof } from '../../kit/proof.ts';
import type { Scene } from '../../figure/scene.ts';
import type { KitSolution, Kind } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import type { Sub } from './base.ts';
import { FIGS, type FigDef, type Goal, type Hyp, type Shape } from './figs.ts';
import { steps } from './kitx.ts';

const NONE = 'x0';
/** これだけでは言えない例（まちがいやすい組み合わせ） */
export const SHORT = new Set(['pfc s1.p2>pg', 'pfs ac>rh']);
export interface Setup {
  f: FigDef;
  shape: Shape;
  hyps: Hyp[];
  goal: Goal;
  givens: Given[];
  d: Dia;
  /** この仮定だけでは言えないときは null */
  proof: Proof | null;
}
const asGiven = (h: Hyp): Given => ({ t: h.g, f: h.f, ...(h.why ? { why: h.why } : {}) });
export function setup(f: FigDef, shapeV: string, hs: readonly string[], g: string): Setup {
  const shape = f.shapes.find((s) => s.v === shapeV),
    hyps = hs.filter((v) => v !== NONE).map((v) => f.hyps.find((h) => h.v === v)!),
    goal = f.goals.find((x) => x.v === g);
  if (!shape || !goal || hyps.some((h) => !h)) throw new UserError('問題の形を確認してください');
  if (new Set(hyps).size < hyps.length) throw new UserError('同じ仮定が2つあります。べつのものをえらんでください');
  const d0 = new Dia(shape.src);
  const givens = [...(f.base?.(d0, shape.v) ?? []), ...hyps.map(asGiven)];
  if (givens.some((x) => x.f.some((y) => factKey(d0, y) === factKey(d0, goal.f)))) throw new UserError(`結論の「${goal.t}」が、仮定にも入っています。結論は、仮定とはちがうものをえらんでください`);
  const q = prepare(shape.src, givens, goal.f, f.packs);
  if (!q) throw new UserError('この仮定では、図をかけません。仮定を1つ変えてください');
  return { f, shape, hyps, goal, givens, d: q.d, proof: q.proof };
}
const plainText = (t: string): string => t.replace(/\*\*/g, '').replace(/\$([^$]*)\$/g, (_, m: string) => plain(m));
const altBase = (s: Setup): string => plainText(s.shape.intro.split('。使ってよい')[0]).replace(/。$/, '');
const condText = (s: Setup): string => s.hyps.map((h) => h.g).join('、');
const showOf = (g: Given): readonly Fact[] => g.show ?? g.f;
const marksAll = (s: Setup): Mark[] => s.givens.flatMap((g) => showOf(g).map((x): Mark => ({ f: x, role: 'given' })));
const isShape = (s: Setup): boolean => s.goal.f.k === 'is';
/** 結論の文。「四角形 EBFD は平行四辺形」は、式ではなく文で書く */
const goalText = (s: Setup): string => (isShape(s) ? `四角形 $${s.goal.f.a}$ は${s.goal.f.n}` : `$${factMx(s.d, s.goal.f)}$`);

/** 'x:ab.cd>pg' のような短い書き方 → Vals */
export function exOf(f: FigDef, e: string): Vals {
  const m = /^(?:(\w+):)?([\w.]*)>(\w+)$/.exec(e)!;
  const hs = m[2] ? m[2].split('.') : [];
  while (hs.length < f.n) hs.push(NONE);
  return vals(f.k, [], [...(f.shapes.length > 1 ? [m[1] ?? f.shapes[0].v] : []), ...hs, m[3]]);
}

export function pfSub(f: FigDef): Sub<Setup> {
  const o: NonNullable<Kind['o']> = [];
  const slot = (): string => `{${String.fromCharCode(97 + o.length)}}`;
  let form = f.head;
  if (f.shapes.length > 1) {
    if (!form.includes('{a}')) form += `\n${slot()}`;
    o.push({ name: '図の形', items: f.shapes.map(({ v, t }) => ({ v, t })) });
  }
  for (let i = 0; i < f.n; i++) {
    form += `\n${i ? '　　　' : '仮定：'}${slot()}`;
    const items = [...f.hyps.slice(i), ...f.hyps.slice(0, i)].map(({ v, t }) => ({ v, t }));
    o.push({ name: `仮定${i + 1}`, items: i ? [...items, { v: NONE, t: '（なし）' }] : items });
  }
  form += `\n結論：${slot()}`;
  o.push({ name: '結論', items: f.goals.map(({ v, t }) => ({ v, t })) });
  return {
    kind: {
      k: f.k,
      name: f.name,
      group: f.group,
      sub: f.sub,
      form,
      f: [],
      o,
      ex: f.ex.map((e) => exOf(f, e)),
      note: f.n ? '仮定をえらぶと、図に印がつく。足りないときは、何が足りないかも分かる' : '結論をえらぶと、図で光る',
    },
    read(v) {
      const a = [...v.o],
        sh = f.shapes.length > 1 ? a.shift()! : f.shapes[0].v,
        g = a.pop()!;
      return setup(f, sh, a, g);
    },
    fig: (s) => sideO(apartQ(new ProofFig(s.d).scene({ alt: altOf(s.d, altBase(s), marksAll(s)), marks: [...marksAll(s), { f: s.goal.f, role: 'goal', ask: true }] })), f.k === 'pfv'),
    text(s) {
      const c = plainText(condText(s)).replace(/ ([=＝]) /g, '$1'),
        g = plainText(goalText(s)).replace(/ ([=＝]) /g, '$1');
      const long = `${f.name}：${c ? `${c} ならば ` : ''}${g}`;
      return [...long].length > 46 ? [...`${c ? `${c} ならば ` : ''}${g}`].slice(0, 46).join('') : long;
    },
    ask: (s) => ({ text: `${s.shape.intro}\n${s.hyps.length ? `${condText(s)}${s.hyps[s.hyps.length - 1].why ? "である" : " の"}とき、` : 'このとき、'}${goalText(s)}${isShape(s) ? 'である' : ' である'}ことを証明しよう。` }),
    start: (s) => (isShape(s) ? `${s.goal.f.n}であることを証明する` : `${plainText(goalText(s))} を証明する`),
    solve: (s) => loose(s.proof ? sideO(apartQ(proved(s, s.proof)), f.k === 'pfv') : short(s)),
    /* 仮定が足りない例は、入力の例だけに出す（「証明しよう」という問題では、証明できるものを出す） */
    make: (t) => exOf(f, t.pick(f.ex.filter((e) => !SHORT.has(`${f.k} ${e}`)))),
  };
}

/** ひし形の対角線は、横とたて。O の右上・左上・右下には直角の印がつくので、O の名前は、あいている左下に置く */
function sideO<T>(x: T, on: boolean): T {
  if (!on || !x || typeof x !== 'object') return x;
  if (Array.isArray(x)) return x.map((e) => sideO(e, on)) as T;
  const o = x as unknown as Partial<Scene>;
  if (o.els && o.view) {
    /* 三角形だけをぬき出した図では、動かさない */
    if (!['vA', 'vB', 'vC', 'vD'].every((i) => o.els!.some((e) => e.id === i))) return x;
    return { ...x, els: o.els.map((e) => (e.id === 'vO' && e.k === 'txt' ? { ...e, dx: -10, dy: 10 } : e)) } as T;
  }
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, sideO(v, on)])) as T;
}

/** まん中で交わる2本の対角線に「？」をつけると、同じ所で重なる。1つずつ、上のほうへずらす（図の中の図も、ぜんぶ直す） */
function apartQ<T>(x: T): T {
  if (Array.isArray(x)) return x.map(apartQ) as T;
  if (!x || typeof x !== 'object') return x;
  const o = x as unknown as Partial<Scene>;
  if (o.els && o.view) {
    const q = o.els.filter((e) => e.k === 'txt' && e.id.startsWith('mseg') && e.id.endsWith('q'));
    const p = q.map((e) => (e as { p: readonly [number, number] }).p);
    if (q.length !== 2 || Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) > 1e-6) return x;
    const [k0, k1] = q.map((e) => e.id);
    /* 長方形の対角線の、上から4分の1の所 */
    const ys = o.els.flatMap((e) => (e.k === 'seg' ? [e.a, e.b] : [])),
      w = (Math.max(...ys.map((v) => v[0])) - Math.min(...ys.map((v) => v[0]))) / 4,
      h = (Math.max(...ys.map((v) => v[1])) - Math.min(...ys.map((v) => v[1]))) / 4;
    return { ...x, els: o.els.map((e) => (e.id === k0 && e.k === 'txt' ? { ...e, p: [e.p[0] - w, e.p[1] + h] } : e.id === k1 && e.k === 'txt' ? { ...e, p: [e.p[0] + w, e.p[1] + h] } : e)) } as T;
  }
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, apartQ(v)])) as T;
}

/** 「四角形EFGHは平行四辺形である」が1つの長い式になっていると、せまい画面で折り返せず、はみ出す。文の中では、名前だけを式にする */
const QUAD = /\$(#[a-z]\{)?"四角形"([A-Z]{4})"は([^"]+)"\}?\$/g;
/** 「…である」のあとに、部品が続きの言葉をつけたときの、つなぎ方 */
const WORDS: Record<string, string> = { 'である に見える': 'に見える', 'である ではなくなる': 'ではなくなる', 'である は証明できない': 'だとは証明できない', 'である と言': 'であると言' };
const TAIL = new RegExp(Object.keys(WORDS).join('|'), 'g');
function loose<T>(x: T): T {
  if (typeof x === 'string') return x.replace(QUAD, (_, pen: string | undefined, q: string, n: string) => `四角形 $${pen ? `${pen}${q}}` : q}$ は${n}`).replace(TAIL, (m) => WORDS[m] ?? m).replace(/である、(?=[①-⑳])/g, 'であり、').replace(/結論の (四角形 \$[A-Z]{4}\$ は[^ ]+である) は、/g, '結論の「$1」は、') as T;
  /* 「は…である」＋「ではない」と、2つの字のかたまりがならぶ式は、「である」をとってつなぐ */
  const v = (e: unknown): string => (e as { v?: string } | null)?.v ?? '';
  if (Array.isArray(x)) return x.map((e: unknown, i) => (v(x[i + 1]) === 'ではない' ? { ...(e as object), v: v(e).replace(/である$/, '') } : loose(e))) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, loose(v)])) as T;
  return x;
}

/** 「〜ならば…」の1文 */
const sentence = (s: Setup): string => `${s.givens.map((g) => g.t).join('、')} **ならば** ${goalText(s)}`;

function proved(s: Setup, p: Proof): KitSolution {
  const b = steps(),
    F = new ProofFig(s.d);
  const W = new ProofWriter(b, p, F, { alt: altBase(s), other: s.f.other, overlap: s.f.overlap && p.moves.some((m) => m.k === 'cong') });
  b.start([say(sentence(s))], { label: '問題を読む', goal: '何を証明するのかを、つかむ', desc: '「〜ならば…」の形の文。わかっていることと、示すことが、どちらも書いてある', fig: F.scene(W.look([])) });
  W.all();
  const idle = p.unused.filter((i) => i >= s.givens.length - s.hyps.length).map((i) => s.givens[i].t);
  return b.done({
    answer: isShape(s) ? `${goalText(s)}だと証明できた` : `${goalText(s)} が証明できた`,
    check: checkText(p) + (s.f.after ?? '') + (idle.length ? `なお、${idle.join('、')} は、使わなくても証明できた。` : ''),
    doneGoal: '仮定から結論まで、つながった！',
  });
}
function short(s: Setup): KitSolution {
  const { d, givens } = s,
    b = steps();
  const cand = s.f.hyps.filter((h) => !s.hyps.includes(h) && h.v !== s.goal.v).map(asGiven);
  const tr = s.shape.src.tris!;
  const r = writeShort(b, { d, givens, goal: s.goal.f, proof: null, packs: s.f.packs }, { alt: altBase(s), sentence: sentence(s), cand, ...(tr.length > 1 ? { pair: [tr[0], tr[1]] as const } : {}) });
  return b.done({ ...r, doneGoal: '何が足りないか、分かった！' });
}
export const PF: Sub<Setup>[] = FIGS.map(pfSub);
