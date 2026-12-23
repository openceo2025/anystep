/* 証明の問題（図ごとに1つの型）。仮定と結論をえらぶと、証明を書く。仮定が足りないときは、足りないわけと、足せばよいものを出す。
 * 2つの三角形の合同を言う証明と、「等しい角 → 二等辺三角形」だけで言える証明の、どちらも同じ道具（src/kit/proof.ts）で書く。 */
import { UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import { Dia, ISO, ProofFig, ProofWriter, altOf, checkText, factKey, factMx, prepare, writeShort, type Given, type Mark, type Proof } from '../../kit/proof.ts';
import type { KitSolution, Kind, Why } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import type { Sub } from './base.ts';
import { FIGS, type FigDef, type Goal, type Hyp, type Shape } from './figs.ts';

const NONE = 'x0';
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
/** 証明の文を、読みやすく直す。
 *  ・「一直線の 180° からひく」の行で、底角の名前を、前の行（∠ABC＝∠ACB）と同じ書き方にそろえる
 *  ・「90° − 同じ角」の行に、なぜ 90° からひけるのか（一直線・内角の和）を書きたす */
function polish(p: Proof): Proof {
  const flip = (k: string): string => [...k].reverse().join('');
  return {
    ...p,
    moves: p.moves.map((m) => {
      if (m.r === 'outer') {
        const seen = p.moves.filter((x) => x.r === 'iso').flatMap((x) => [x.f.a, x.f.b!]);
        return { ...m, more: m.more.map((x) => seen.reduce((s, k) => s.replace(`∠${flip(k)}`, `∠${k}`), x)) };
      }
      return m.r === 'comp' ? { ...m, because: `一直線の角と、三角形の内角の和は $180°$。${m.because}` } : m;
    }),
  };
}
/** 「90° − 同じ角」の2行が、それぞれ何の和から出てくるか。同じ頂点の角どうしなら一直線、そうでなければ三角形の内角の和 */
function compWhy(m: Proof['moves'][number]): { desc: string; why: Why } {
  const rows = m.more.map((x) => {
    const [, k, s] = /∠(\w+)=90°-∠(\w+)/.exec(x)!;
    return { k, s, line: k[1] === s[1] };
  });
  const said = rows.map((r) => (r.line ? `$∠${r.k}$ と $∠${r.s}$ は、直角をはさんで一直線にならぶ` : `$∠${r.k}$ と $∠${r.s}$ は、直角三角形の2つの鋭角`));
  return {
    desc: `${said.join('。')}。だから、たすとどちらも $90°$`,
    why: why('なぜ、90° からひいた残りになるの？', '$180°$ から直角の $90°$ をとると、残りの2つの角の和は、いつも $90°$ になる。', [
      ...rows.map((r) => ({ lines: [eq(`∠${r.k}+90°+∠${r.s}`, '180°'), eq(`∠${r.k}`, `90°-∠${r.s}`)], note: r.line ? '一直線の角は $180°$' : '三角形の内角の和は $180°$' })),
      { text: `どちらも、$90°$ から **同じ角**（$∠${rows[0].s}$）をひいている。だから、$∠${rows[0].k}=∠${rows[1].k}$。` },
    ], '「$90°$ だから等しい」だけでは足りない。**何度から、どの角をひいたのか** を、2行に分けて書こう。'),
  };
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
  return { f, shape, hyps, goal, givens, d: q.d, proof: q.proof && polish(q.proof) };
}
export const plainText = (t: string): string => t.replace(/\$([^$]*)\$/g, (_, m: string) => plain(m));
const altBase = (s: Setup): string => plainText(s.shape.intro);
const condText = (s: Setup): string => s.hyps.map((h) => h.g).join('、');
const marksAll = (s: Setup): Mark[] => s.givens.flatMap((g) => (g.show ?? g.f).map((x): Mark => ({ f: x, role: 'given' })));
/** 問題文に出す仮定（図の説明に、もう書いてあるものは、くり返さない） */
const goalMx = (s: Setup): string => factMx(s.d, s.goal.f);
/** 結論の文。「△ABC は二等辺三角形」は、式ではなく文で書く */
const goalText = (s: Setup): string => (s.goal.f.k === 'is' ? `$△${s.goal.f.a}$ は${s.goal.f.n}` : `$${goalMx(s)}$`);

/** 'in:bd>ad' のような短い書き方 → Vals */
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
    if (!form.includes('{a}')) form += slot();
    o.push({ name: '図の形', items: f.shapes.map(({ v, t }) => ({ v, t })) });
  }
  for (let i = 0; i < f.n; i++) {
    form += `\n${i ? '　　　' : '仮定：'}${slot()}`;
    const items = [...f.hyps.slice(i), ...f.hyps.slice(0, i)].map(({ v, t }) => ({ v, t }));
    o.push({ name: `仮定${i + 1}`, items: i ? [...items, { v: NONE, t: '（なし）' }] : items });
  }
  form += `\n結論：${slot()}`;
  o.push({ name: '結論', items: f.goals.map(({ v, t }) => ({ v, t })) });
  const read = (v: Vals): Setup => {
    const a = [...v.o],
      sh = f.shapes.length > 1 ? a.shift()! : f.shapes[0].v,
      g = a.pop()!;
    return setup(f, sh, a, g);
  };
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
    read,
    fig: (s) => new ProofFig(s.d, { extra: f.extra?.(s.d) }).scene({ alt: altOf(s.d, altBase(s), marksAll(s)), marks: [...marksAll(s), { f: s.goal.f, role: 'goal', ask: true }] }),
    text(s) {
      const c = plainText(condText(s)),
        g = plainText(goalText(s)).replace(/ ([=＝]) /g, '$1');
      const long = `${f.name}：${c ? `${c.replace(/ = /g, '=')} ならば ` : ''}${g}`;
      return [...long].length > 46 ? long.slice(f.name.length + 1) : long;
    },
    ask: (s) => ({ text: `${s.shape.intro}\n${s.hyps.length ? `${condText(s)} のとき、` : 'このとき、'}${goalText(s)}${s.goal.f.k === 'is' ? 'である' : ' である'}ことを証明しよう。` }),
    start: (s) => `${plainText(goalText(s))}${s.goal.f.k === 'is' ? 'だと' : ' を'}証明する`,
    solve: (s) => (s.proof ? proved(s, s.proof) : short(s)),
    make: (t) => exOf(f, t.pick(f.ex)),
  };
}

/** 「〜ならば…」の1文 */
const sentence = (s: Setup): string => `${s.givens.map((g) => g.t).join('、')} **ならば** ${goalText(s)}`;

/** 「△ADE は二等辺三角形である」を、とちゅうで折り返せる文に直す（式のままだと、せまい画面で、右がカードの外へ出る） */
const TRI = /\$(△[A-Z]{3})"は([^"]+)"\$/g;
function loose<T>(x: T): T {
  if (typeof x === 'string') return x.replace(/結論の (\$△[A-Z]{3}"は[^"]+"\$) は、/g, '結論の「$1」は、').replace(TRI, '$$$1$$ は$2') as T;
  if (Array.isArray(x)) return x.map(loose) as T;
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, loose(v)])) as T;
  return x;
}
function proved(s: Setup, p: Proof): KitSolution {
  const b = steps(),
    F = new ProofFig(s.d, { extra: s.f.extra?.(s.d) });
  const W = new ProofWriter(b, p, F, { alt: altBase(s), other: s.f.other, overlap: s.f.overlap && p.moves.some((m) => m.k === 'cong') });
  b.start([say(sentence(s))], { label: '問題を読む', goal: '何を証明するのかを、つかむ', desc: '「〜ならば…」の形の文。わかっていることと、示すことが、どちらも書いてある', fig: F.scene(W.look([])) });
  W.splitGiven();
  const comp = p.moves.find((m) => m.r === 'comp');
  if (p.moves.some((m) => m.k === 'cong')) W.plan();
  else if (comp) {
    /* 2つの角を「90° − 同じ角」の形にする証明（直角二等辺三角形と2本の垂線） */
    const [x, y] = comp.more.map((q) => /∠\w+/.exec(q)![0]);
    b.add([say(`$${x}=${y}$ を言うには`), say('どちらも **90° − 同じ角** と書ければよい')], {
      label: '方針を立てる',
      goal: '結論から、さかのぼって考える',
      desc: '図の直角をさがす。直角のとなりには、**たすと 90°** になる2つの角がある',
      fig: F.scene(W.look([...marksAll(s), { f: s.goal.f, role: 'goal', ask: true }])),
      quiz: choose('どうすれば、2つの角が等しいと言える？', '同じ大きさから、同じ角をひいた形にする', [
        ['二等辺三角形の底角だから、と言う', `$${x}$ と $${y}$ は、1つの三角形の2つの底角になっているかな？`],
        ['どちらも 45° だから、と言う', '45° なのは、直角二等辺三角形の底角。この2つの角は、直線の傾きで変わるよ'],
        ['見た目で、等しいと言う', '図の見た目は、証明の理由にはならないよ'],
      ]),
      why: compWhy(comp).why,
    });
  } else {
    /* 合同を使わない証明：等しい角を2つ見つければ、二等辺三角形と言える */
    const t = s.goal.f,
      last = [...p.moves].reverse().find((m) => m.r === 'toiso'),
      an = last ? factMx(s.d, last.from[0]) : factMx(s.d, t);
    /* 仮定に等しい辺があって、底角も使う証明（2本の垂線の △PBC） */
    const sides = p.moves.some((m) => m.r === 'iso');
    b.add([say(`${goalText(s)}${t.k === 'is' ? 'だと' : ' を'}言うには`), ...(last ? [eq(...(an.split('=') as [string, string]))] : []), say('を示せばよい')], {
      label: '方針を立てる',
      goal: '結論から、さかのぼって考える',
      desc: last ? '**2つの角が等しい三角形は、二等辺三角形**。だから、角が等しいことを目ざす' : '等しい角を、順につないでいく',
      fig: F.scene(W.look([...marksAll(s), ...(last ? [{ f: last.from[0], role: 'goal' as const, ask: true, hot: true }] : [{ f: t, role: 'goal' as const, ask: true }])])),
      quiz: choose('この図では、何を手がかりにする？', '等しい角を2つ見つけて、二等辺三角形と言う', [
        ...(sides
          ? ([[`${goalText(s).split(' は')[0]} の「底角は等しい」を使う`, 'この三角形が二等辺三角形だと言えるのは、これから。まだ「底角」という言葉は使えないよ']] as [string, string][])
          : ([
              ['合同な三角形を見つける', '等しい辺が、仮定に1つも無いね。使えそうなのは、平行線や二等分線から分かる角だよ'],
              ['「底角は等しい」を使う', '二等辺三角形だと言えるのは、これから。まだ「底角」という言葉は使えないよ'],
            ] as [string, string][])),
        ['3つの角が、ぜんぶ等しいと言う', '3つの角がぜんぶ等しいのは、正三角形だよ。二等辺三角形なら、いくつ等しければよいかな？'],
        ['見た目で、辺が等しいと言う', '図の見た目は、証明の理由にはならないよ'],
      ]),
      why: why('なぜ、角から考えるの？', `${sides ? '直角や底角から分かるのは' : '平行線や二等分線、折り返しから分かるのは'}、**角が等しいこと**。それを「辺が等しい」に変えるのが、二等辺三角形になる条件。`, [{ lines: [eq('"2つの辺が等しい"', '"底角が等しい"', '→'), eq('"2つの角が等しい"', '"2つの辺が等しい"', '→')], note: '上が性質、下が「二等辺三角形になる条件」。ここで使うのは下' }], '性質と条件は、向きが反対。まだ二等辺三角形と言えていないときは、上のきまりは使えない。'),
    });
  }
  W.body();
  W.whole();
  const byAngle = p.moves.some((m) => m.r === 'iso') && !p.moves.some((m) => m.k === 'cong');
  const idle = p.unused.filter((i) => i >= s.givens.length - s.hyps.length).map((i) => s.givens[i].t);
  const sol = b.done({
    answer: s.goal.f.k === 'is' ? `${goalText(s)}だと証明できた` : `${goalText(s)} が証明できた`,
    check: checkText(p) + (byAngle ? '$△EBC≡△DCB$（直角三角形の斜辺と1つの鋭角）を示して、対応する角から言ってもよい。' : '') + (s.f.after ?? '') + (idle.length ? `なお、${idle.join('、')} は、使わなくても証明できた。` : ''),
    doneGoal: '仮定から結論まで、つながった！',
  });
  if (comp) {
    const c = compWhy(comp);
    for (const x of [...sol.S, ...sol.G]) if (x.label === '残りの角をくらべる') Object.assign(x, 'lines' in x ? c : { desc: c.desc });
  }
  for (const x of [...sol.S, ...sol.G]) if (x.desc) x.desc = loose(x.desc);
  for (const g of sol.G) if (g.quiz) g.quiz = loose(g.quiz);
  return { ...sol, check: loose(sol.check) };
}
function short(s: Setup): KitSolution {
  const { d, givens } = s,
    b = steps();
  const cand = s.f.hyps.filter((h) => !s.hyps.includes(h) && h.v !== s.goal.v).map(asGiven);
  const tr = s.shape.src.tris!;
  /* 「底角は等しい」などの定理を使えば言えるとき。いまは、その定理をこれから証明する所なので、そのことを伝える */
  const known = !!prepare(s.shape.src, givens, s.goal.f, [...s.f.packs, ISO])?.proof;
  const r = writeShort(b, { d, givens, goal: s.goal.f, proof: null, packs: s.f.packs }, { alt: altBase(s), sentence: sentence(s), cand, extra: s.f.extra?.(d), ...(tr.length > 1 ? { pair: [tr[0], tr[1]] as const } : {}) });
  return b.done({
    ...r,
    answer: r.answer.replace('3つの合同条件だけでは', 'この材料だけでは'),
    ...(known ? { check: `「底角は等しい」や、その逆の定理を使ってよいなら、${goalText(s)} と言える。ここでは、**その定理を証明する** 所なので、まだ使えない。${s.goal.f.k === 'is' ? '' : '仮定をえらびなおして、もう一度やってみよう。'}` } : {}),
    doneGoal: '何が足りないか、分かった！',
  });
}
export const PF: Sub<Setup>[] = FIGS.map(pfSub);
