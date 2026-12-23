/* 証明の問題（図ごとに1つの型）。仮定と結論をえらぶと、証明を書く。仮定が足りないときは、足りないわけと、足せばよいものを出す。 */
import { UserError } from '../../core/step.ts';
import { steps } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import { BASE, Dia, ProofFig, ProofWriter, altOf, checkText, factKey, factMx, prepare, writeShort, type Given, type Mark, type Proof } from '../../kit/proof.ts';
import type { KitSolution, Kind } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { FIGS, type FigDef, type Goal, type Hyp, type Shape } from './figs.ts';
import type { Job, Part } from './job.ts';

const NONE = 'x0';

/** 1問ぶんの材料 */
export interface Setup {
  f: FigDef;
  shape: Shape;
  hyps: Hyp[];
  goal: Goal;
  givens: Given[];
  /** 仮定に合わせた図 */
  d: Dia;
  /** 証明（この仮定だけでは言えないときは null） */
  proof: Proof | null;
}
export const asGiven = (h: Hyp): Given => ({ t: h.g ?? `$${mathOf(h.t)}$`, f: h.f, ...(h.why ? { why: h.why } : {}) });
/** 選択肢の文 → 式の記法 */
const mathOf = (t: string): string => t.replace(/＝/g, '=').replace(/ \/\/ /g, '//');

/** 図・仮定・結論から、1問を組み立てる（出題でも入力でも、ここを通る） */
export function setup(f: FigDef, shapeV: string, hs: readonly string[], g: string): Setup {
  const shape = f.shapes.find((s) => s.v === shapeV) ?? f.shapes[0];
  const hyps = hs.filter((v) => v !== NONE).map((v) => f.hyps.find((h) => h.v === v)!);
  const goal = f.goals.find((x) => x.v === g)!;
  if (new Set(hyps).size < hyps.length) throw new UserError('同じ仮定が2つあります。べつのものをえらんでください');
  const d0 = new Dia(shape.src);
  const givens = [...(f.base?.(d0) ?? []), ...hyps.map(asGiven)];
  const facts = givens.flatMap((x) => x.f);
  if (facts.some((x) => factKey(d0, x) === factKey(d0, goal.f)) || hyps.some((h) => h.v === g)) throw new UserError(`結論の「${goal.t}」が、仮定にも入っています。結論は、仮定とはちがうものをえらんでください`);
  const q = prepare(shape.src, givens, goal.f);
  if (!q) throw new UserError('この仮定では、図をかけません。仮定を1つ変えてください');
  return { f, shape, hyps, goal, givens, d: q.d, proof: q.proof };
}
const altBase = (s: Setup): string => plainText(s.shape.intro);
export const plainText = (t: string): string => t.replace(/\$([^$]*)\$/g, (_, m: string) => plain(m));

const condText = (s: Setup): string => s.hyps.map((h) => asGiven(h).t).join('、');

export function pfPart(f: FigDef): Part {
  const o: NonNullable<Kind['o']> = [];
  const slot = (): string => `{${String.fromCharCode(97 + o.length)}}`;
  let form = f.head;
  if (f.shapes.length > 1) {
    form += slot();
    o.push({ name: '図の形', items: f.shapes.map(({ v, t }) => ({ v, t })) });
  }
  for (let i = 0; i < f.n; i++) {
    form += `\n${i ? '　　　' : '仮定：'}${slot()}`;
    /* はじめに出るものが、選択ごとにちがうように、ならびをずらす */
    const items = [...f.hyps.slice(i), ...f.hyps.slice(0, i)].map(({ v, t }) => ({ v, t }));
    o.push({ name: `仮定${i + 1}`, items: i ? [...items, { v: NONE, t: '（なし）' }] : items });
  }
  form += `\n結論：${slot()}`;
  o.push({ name: '結論', items: f.goals.map(({ v, t }) => ({ v, t })) });
  const of = (v: Vals): Setup => {
    const a = [...v.o];
    const sh = f.shapes.length > 1 ? a.shift()! : f.shapes[0].v;
    const g = a.pop()!;
    return setup(f, sh, a, g);
  };
  const kind: Kind = {
    k: f.k,
    name: f.name,
    group: f.group,
    sub: f.sub,
    form,
    f: [],
    o,
    ex: f.ex.map((e) => exOf(f, e)),
    note: f.n ? '仮定をえらぶと、図に印がつく。足りないときは、何が足りないかも分かる' : '結論をえらぶと、図で光る',
    preview: (v) => {
      const s = of(v);
      return new ProofFig(s.d, { extra: s.f.extra?.(s.d) }).scene({
        alt: altOf(s.d, altBase(s), marksAll(s)),
        marks: [...marksAll(s), { f: s.goal.f, role: 'goal', ask: true }],
      });
    },
  };
  return {
    kind,
    read(v) {
      /* 数の欄が無い型。画面からは空の欄が1つ来るので、そろえておく（共有リンクが開けなくなるため） */
      v.f = [];
      return jobOf(of(v));
    },
  };
}
/** 'ao.co>sd'・'turn:>ae' のような短い書き方 → Vals */
export function exOf(f: FigDef, e: string): Vals {
  const m = /^(?:(\w+):)?([\w.]*)>(\w+)$/.exec(e)!;
  const hs = m[2] ? m[2].split('.') : [];
  while (hs.length < f.n) hs.push(NONE);
  return vals(f.k, [], [...(f.shapes.length > 1 ? [m[1] ?? f.shapes[0].v] : []), ...hs, m[3]]);
}
const marksAll = (s: Setup): Mark[] => s.givens.flatMap((g) => (g.show ?? g.f).map((x): Mark => ({ f: x, role: 'given' })));

function jobOf(s: Setup): Job {
  const goal = factMx(s.d, s.goal.f);
  const cond = condText(s);
  /* タイトルが長くなりすぎるときは、図の名前と、記号のまわりのすきまをはぶく */
  const long = `${s.f.name}：${cond ? `${plainText(cond)} ならば ` : ''}${plain(goal)}`;
  const title = long.length > 46 ? long.slice(s.f.name.length + 1).replace(/ (=|⊥) /g, '$1') : long;
  return {
    text: title,
    ask: {
      text: `${s.shape.intro}${cond ? `\n${cond} のとき、` : 'このとき、'}$${goal}$ であることを証明しよう。`,
    },
    start: `${plain(goal)} を証明する`,
    solve: () => (s.proof ? proved(s, s.proof) : short(s)),
  };
}

/* ---- 証明できるとき ---- */

function proved(s: Setup, p: Proof): KitSolution {
  const b = steps();
  const F = new ProofFig(s.d, { extra: s.f.extra?.(s.d) });
  const goal = factMx(s.d, p.goal);
  const W = new ProofWriter(b, p, F, { alt: altBase(s), other: s.f.other, overlap: s.f.overlap });
  b.start([say(sentence(s))], {
    label: '問題を読む',
    goal: '何を証明するのかを、つかむ',
    desc: '「〜ならば…」の形の文。図には、まだ何の印もついていない',
    fig: F.scene(W.look([])),
  });
  W.all();
  const idle = p.unused.filter((i) => i >= s.givens.length - s.hyps.length).map((i) => s.givens[i].t);
  return b.done({
    answer: `$${goal}$ が証明できた`,
    check: checkText(p) + (idle.length ? `なお、${idle.join('、')} は、使わなくても証明できた。` : ''),
    doneGoal: '仮定から結論まで、つながった！',
  });
}
/** 「〜ならば…」の1文 */
function sentence(s: Setup): string {
  const goal = `$${factMx(s.d, s.goal.f)}$`;
  const c = s.hyps.length ? condText(s) : s.givens.map((g) => g.t).join('、');
  return `${c} **ならば** ${goal}`;
}

/* ---- 仮定が足りないとき ---- */

function short(s: Setup): KitSolution {
  const { d, givens } = s;
  const b = steps();
  const cand = s.f.hyps.filter((h) => !s.hyps.includes(h) && h.v !== s.goal.v).map(asGiven);
  const r = writeShort(b, { d, givens, goal: s.goal.f, proof: null, packs: [BASE] }, { alt: altBase(s), sentence: sentence(s), cand, extra: s.f.extra?.(d) });
  return b.done({ ...r, doneGoal: '何が足りないか、分かった！' });
}

export const PF: Part[] = FIGS.map(pfPart);
