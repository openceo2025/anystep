/* 直接はかれないきょりを、合同な三角形にうつしてはかる（レベル4）。
 *
 * 池・川・海の3つの場面。どれも「はかれない辺を、はかれる辺にうつす」。
 * 場面の言葉を仮定に直す → 証明する → はかった長さを答えにする、の順。
 * はかった長さは2つ出す。対応する辺をとりちがえると、まちがえるようにしてある。 */
import { UserError } from '../../core/step.ts';
import { centroid, dist, mid, type P2 } from '../../figure/geom.ts';
import { poly, sideTxt, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps } from '../../kit/build.ts';
import { eq, left, say } from '../../kit/line.ts';
import { Dia, ProofFig, ProofWriter, Prover, eqA, eqS, factMx, names, perpL, type Diagram, type Fact, type Given, type Mark } from '../../kit/proof.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { G_USE } from './compass.ts';
import type { Job, Part } from './job.ts';
import { plainText } from './pf.ts';

interface Place {
  v: string;
  t: string;
  /** 場面の説明（rich）。p、q は、はかった長さ */
  intro: (p: number, q: number) => string;
  /** 知りたいこと（rich） */
  ask: string;
  src: (p: number, q: number) => Diagram;
  /** 場面の言葉と、それを式に直したもの */
  hyps: { word: string; f: Fact }[];
  goal: Fact;
  /** はかれない辺・それと等しい辺・もう1つはかった辺 */
  want: string;
  got: string;
  near: string;
  /** はかれない辺の名前（「池の両はしのきょり」） */
  name: string;
  /** はじめの図の説明 */
  how: string;
  /** 色をつける所（水）と、その名前。u は、1px の大きさ。b は、わく */
  back: (d: Dia, u: number, b: ProofFig['box']) => El[];
  /** 頂点の外がわにとっておく場所（px）：上 */
  top: number;
  ng: [string, string][];
  other: [string, string][];
  check: string;
}
const RAD = Math.PI / 180;
/** 池の形（ゆがんだ丸） */
const blob = (c: P2, a: number, b: number): P2[] =>
  Array.from({ length: 36 }, (_, i) => {
    const t = i * 10 * RAD,
      r = 1 + 0.05 * Math.sin(3 * t + 0.6) + 0.03 * Math.cos(5 * t);
    return [c[0] + a * r * Math.cos(t), c[1] + b * r * Math.sin(t)];
  });
const water = (id: string, p: P2[]): El => poly(id, p, { pen: 'a', fill: 0.14, line: false, enter: 'none' });
const word = (id: string, p: P2, t: string, dx = 0, dy = 0): El => txt(id, p, `"${t}"`, { pen: 'a', size: 13, bold: true, dx, dy, enter: 'none' });

const PLACES: Place[] = [
  {
    v: 'pond',
    t: '池の両はしのきょり',
    intro: (p, q) => `池の両はし $A$、$B$ の間は、水があって、はかれない。\nそこで、陸の点 $O$ をえらび、$AO$、$BO$ を、それぞれ **同じ長さだけ先へのばして**、$C$、$D$ をとった。\n$CD=${p}'m'$、$OC=${q}'m'$ だった。`,
    ask: '$AB$ は何 m？',
    src: (p, q) => {
      /* OC が長いときは、図がたてに長くならないように、C の角をせまくする */
      const g = (q <= 1.1 * p ? 75 : Math.max(42, 75 - ((q / p - 1.1) * 33) / 0.57)) * RAD;
      const D: P2 = [0, 0],
        C: P2 = [p, 0],
        O: P2 = [p - q * Math.cos(g), q * Math.sin(g)];
      return { pts: { O, A: [2 * O[0] - C[0], 2 * O[1]], B: [2 * O[0], 2 * O[1]], C, D }, lines: ['AOC', 'BOD'], segs: ['AC', 'BD', 'AB', 'CD'], tris: ['OAB', 'OCD'] };
    },
    hyps: [
      { word: '「$AO$ を、同じ長さだけ先へ」', f: eqS('OA', 'OC') },
      { word: '「$BO$ を、同じ長さだけ先へ」', f: eqS('OB', 'OD') },
    ],
    goal: eqS('AB', 'CD'),
    want: 'AB',
    got: 'CD',
    near: 'OC',
    name: '池の両はしのきょり',
    how: '$AB$ は水の上。でも、反対がわに **同じ三角形** をつくれば、陸の上ではかれそう',
    top: 26,
    back: (d, u) => {
      const [A, B, O] = [d.P.A, d.P.B, d.P.O];
      const m = mid(A, B),
        w = dist(A, B) / 2,
        /* 幅のせまい池でも、「池」の字が辺の印に重ならないだけの、深さをとる */
        h = Math.min((A[1] - O[1]) * 0.55, Math.max(w * 0.62, 24 * u));
      return [water('pond', blob(m, w * 1.02, h)), word('pondt', [m[0], m[1] - Math.max(h * 0.5, 15 * u)], '池')];
    },
    ng: [
      ['$AB=CD$', 'それは、これから示したいこと。場面の文に「そうした」と書いてあることをえらぼう'],
      ['$OA=OB$', 'どこにも書いていないよ。$A$ と $C$、$B$ と $D$ が組になっているね'],
    ],
    other: [
      ['OAB', 'OAD'],
      ['OAD', 'OCD'],
    ],
    check: '水に入らなくても、陸の上の $CD$ をはかるだけで、池の両はしのきょりが分かった。',
  },
  {
    v: 'river',
    t: '川の幅',
    intro: (p, q) => `向こう岸の木 $P$ の **真正面** に点 $A$ をとり、川の幅 $AP$ を知りたい。\n岸にそって **同じ長さずつ** 進み、$M$、$B$ とする。$B$ から、岸と **垂直に** 川からはなれ、$M$ と木 $P$ が重なって見えた所を $C$ とした。\n$BC=${p}'m'$、$BM=${q}'m'$ だった。`,
    ask: '川の幅 $AP$ は何 m？',
    src: (p, q) => ({ pts: { P: [0, p], A: [0, 0], M: [q, 0], B: [2 * q, 0], C: [2 * q, -p] }, lines: ['AMB', 'PMC'], segs: ['AB', 'PC', 'AP', 'BC'], tris: ['MAP', 'MBC'], dir: { P: 180, A: 225, B: 45, M: 250 } }),
    hyps: [
      { word: '「真正面」', f: perpL('AP', 'AB') },
      { word: '「同じ長さずつ」', f: eqS('AM', 'BM') },
      { word: '「岸と垂直に」', f: perpL('CB', 'AB') },
    ],
    goal: eqS('AP', 'BC'),
    want: 'AP',
    got: 'BC',
    near: 'BM',
    name: '川の幅',
    how: '$AP$ は川の上。でも、陸の側に **同じ三角形** をつくれば、歩いてはかれそう',
    top: 12,
    back: (d, u, b) => {
      const [A, P] = [d.P.A, d.P.P];
      const y = A[1] + 3 * u,
        t = P[1] - 3 * u;
      return [water('river', [[b.x0, y], [b.x1, y], [b.x1, t], [b.x0, t]]), word('rivert', [b.x1 - 26 * u, (y + t) / 2], '川'), word('tree', P, '木', 0, -14)];
    },
    ng: [
      ['$AP=BC$', 'それは、これから示したいこと。場面の文に「そうした」と書いてあることをえらぼう'],
      ['$PM=CM$', '図ではそう見えるけれど、文には書いていないよ'],
    ],
    other: [
      ['MAP', 'MCB'],
      ['PAB', 'CBA'],
    ],
    check: '川をわたらなくても、陸の上の $BC$ をはかるだけで、川の幅が分かった。',
  },
  {
    v: 'ship',
    t: '沖の船までのきょり',
    intro: (p, q) => `岸の点 $A$ から、沖の船 $P$ までのきょりを知りたい。\n岸の2点 $A$、$B$ で、船の見える向きと岸との角をはかった。それと **同じ角** を、それぞれ陸の側にとり、交わった点を $Q$ とした。\n$AQ=${p}'m'$、$BQ=${q}'m'$ だった。`,
    ask: '船までのきょり $AP$ は何 m？',
    src: (p, q) => {
      /* Q の角を 75° にして、AB をかく */
      const c = Math.sqrt(p * p + q * q - 2 * p * q * Math.cos(75 * RAD)),
        x = (p * p + c * c - q * q) / (2 * c),
        y = Math.sqrt(p * p - x * x);
      return { pts: { A: [0, 0], B: [c, 0], P: [x, y], Q: [x, -y] }, segs: ['AB', 'AP', 'BP', 'AQ', 'BQ'], tris: ['PAB', 'QAB'], dir: { P: 28 } };
    },
    hyps: [
      { word: '「$A$ で、同じ角をとった」', f: eqA('PAB', 'QAB') },
      { word: '「$B$ で、同じ角をとった」', f: eqA('PBA', 'QBA') },
    ],
    goal: eqS('AP', 'AQ'),
    want: 'AP',
    got: 'AQ',
    near: 'BQ',
    name: '船までのきょり',
    how: '$AP$ は海の上。でも、岸をはさんで **同じ三角形** をつくれば、陸の上ではかれそう',
    top: 12,
    back: (d, u, b) => [water('sea', [[b.x0, 2 * u], [b.x1, 2 * u], [b.x1, b.y1 + 12 * u], [b.x0, b.y1 + 12 * u]]), word('seat', [b.x1 - 26 * u, b.y1 * 0.6], '海'), word('shipt', d.P.P, '船', -5, -14)],
    ng: [
      ['$AP=AQ$', 'それは、これから示したいこと。場面の文に「そうした」と書いてあることをえらぼう'],
      ['$∠PAB=∠PBA$', '$A$ でとった角と、$B$ でとった角は、べつの大きさだよ'],
    ],
    other: [
      ['PAB', 'QBA'],
      ['PAQ', 'PBQ'],
    ],
    check: '海に出なくても、陸の上の $AQ$ をはかるだけで、船までのきょりが分かった。',
  },
];
/** 場面の図（色をつけた所と、長さの文字をのせる） */
interface Stage {
  d: Dia;
  F: ProofFig;
  /** 長さの文字。ok は、答えが分かったあと */
  tags: (ok: boolean) => El[];
}
function stageOf(pl: Place, p: number, q: number): Stage {
  const d = new Dia(pl.src(p, q));
  const X = Object.values(d.P);
  const w = Math.max(...X.map((x) => x[0])) - Math.min(...X.map((x) => x[0])),
    h = Math.max(...X.map((x) => x[1])) - Math.min(...X.map((x) => x[1]));
  /* 1px が、図の座標でどれだけか（およそ） */
  const u0 = Math.max(w / 240, h / 150);
  /* 辺の外がわに長さの文字を書くので、わくに、そのぶんの場所をとっておく */
  const lo = (i: 0 | 1): number => Math.min(...X.map((x) => x[i])),
    hi = (i: 0 | 1): number => Math.max(...X.map((x) => x[i]));
  const room: P2[] = [
    [lo(0) - 20 * u0, lo(1) - 20 * u0],
    [hi(0) + 20 * u0, hi(1) + pl.top * u0],
  ];
  const F0 = new ProofFig(d, { room });
  const F = new ProofFig(d, { room, back: pl.back(d, 1 / F0.k, F0.box) });
  const T = d.src.tris!.map((t) => centroid(d.poly(t)));
  const side = (id: string, s: string, t: string, from: P2, o: Partial<El> = {}): El => {
    const [a, b] = names(s);
    return sideTxt(id, d.P[a], d.P[b], t, from, { size: 14, d: 21, box: true, ...o } as Parameters<typeof sideTxt>[5]);
  };
  return {
    d,
    F,
    tags: (ok) => [side('lw', pl.want, ok ? `${p}'m'` : '？', T[0], { pen: 'e' }), side('lg', pl.got, `${p}'m'`, T[1], { pen: ok ? 'e' : 'k' }), side('ln', pl.near, `${q}'m'`, T[1])],
  };
}
const placeOf = (v: string): Place => PLACES.find((x) => x.v === v)!;

export const FAR: Part = {
  kind: {
    k: 'far',
    name: 'はかれないきょり',
    group: G_USE,
    sub: '池・川・海のきょりを求める',
    form: '場面：{a}\nはかった長さ {0} m と、\nもう1つの長さ {1} m から\nきょりを求めよう。',
    f: [
      { name: 'はかった長さ', ops: '', size: 's' },
      { name: 'もう1つの長さ', ops: '', size: 's' },
    ],
    o: [{ name: '場面', items: PLACES.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('far', ['30', '20'], ['pond']), vals('far', ['18', '15'], ['river']), vals('far', ['120', '150'], ['ship']), vals('far', ['45', '32'], ['pond'])],
    note: 'はかれない所を、合同な三角形で、はかれる所にうつす',
    preview: (v) => {
      const { pl, p, q } = readFar(v);
      const s = stageOf(pl, p, q);
      return s.F.scene({ alt: `${pl.t}を求める図`, extra: s.tags(false) });
    },
  },
  read(v) {
    const { pl, p, q } = readFar(v);
    return farJob(pl, p, q);
  },
};
function readFar(v: Parameters<Part['read']>[0]): { pl: Place; p: number; q: number } {
  const pl = placeOf(rOpt(v, 0, PLACES.map((x) => x.v)));
  const p = rInt(v.f[0], 'はかった長さ', { min: 1, max: 999 }),
    q = rInt(v.f[1], 'もう1つの長さ', { min: 1, max: 999 });
  if (p / q > 2.6 || q / p > 1.7) throw new UserError('2つの長さのちがいが大きすぎて、図をかけません。近い長さにしてください');
  return { pl, p, q };
}

function farJob(pl: Place, p: number, q: number): Job {
  return {
    text: `${pl.t}：はかった長さ ${p} m と ${q} m`,
    ask: { text: `${pl.intro(p, q)}\n${pl.ask}` },
    start: `はかれる長さから、${pl.name}を求める`,
    solve() {
      const b = steps();
      const { d, F, tags } = stageOf(pl, p, q);
      const alt = `${pl.t}を求める図`;
      const givens: Given[] = pl.hyps.map((h) => ({ t: `$${factMx(d, h.f)}$`, f: [h.f] }));
      const pf = new Prover(d, givens).prove(pl.goal)!;
      const goal = `$${factMx(d, pl.goal)}$`;
      const plainGoal = plainText(goal);
      const M = givens.flatMap((g) => g.f.map((f): Mark => ({ f, role: 'given' })));
      const first = F.scene({ alt: `${alt}。はかれない所に「？」`, extra: tags(false) });
      b.start([left(`#e{${pl.want}}="？"`)], {
        label: '場面を読む',
        goal: `はかれる長さから、${pl.name}を求める`,
        desc: pl.how,
        fig: first,
      });
      b.group({
        label: '仮定を読みとる',
        goal: '場面の言葉を、式に直す',
        desc: '「こうした」と書いてあることが、**仮定** になる。式に直して、図に印をつける',
        quiz: choose('場面の文から、仮定になるのは、どれ？', givens.map((g) => g.t).join('、'), pl.ng),
      });
      const lines = pl.hyps.map((h) => say(`${h.word} → $#c{${factMx(d, h.f)}}$`));
      pl.hyps.forEach((h, i) =>
        b.step(lines.slice(0, i + 1), {
          label: `仮定 ${i + 1}つめ`,
          desc: `${h.word}は、${givens[i].t} のこと`,
          fig: F.scene({ alt: `${alt}。${plainText(givens[i].t)} に印をつけたところ`, marks: M.slice(0, i + 1).map((m, j) => (j === i ? { ...m, hot: true } : m)), extra: tags(false) }),
          ...(i === pl.hyps.length - 1
            ? {
                why: {
                  title: '場面の言葉が、なぜ仮定になるの？',
                  rule: '「同じ長さにした」「同じ角にした」「垂直にした」は、**自分でそうなるようにした** こと。だから、等しいと言ってよい。',
                  blocks: [{ fig: F.scene({ alt, marks: M, extra: tags(false) }), note: '緑の印が、自分でそろえた所' }],
                  warn: `知りたい ${goal} は、まだ仮定ではない。これから証明する。`,
                },
              }
            : {}),
        }),
      );
      b.add([left(`#e{${pl.want}}`), say('と等しくて、はかれる辺は？'), left(`#e{${pl.want}=${pl.got}}`), say('が言えればよい')], {
        label: '何を示すか決める',
        goal: 'かわりに、はかれる辺を見つける',
        desc: `$${pl.want}$ と $${pl.got}$ を、対応する辺にもつ三角形が2つある。それが合同なら、${goal}`,
        fig: F.scene({ alt: `${alt}。${plainGoal} を示したい`, marks: [...M, { f: pl.goal, role: 'goal', hot: true }], extra: tags(false) }),
        quiz: choose(`$${pl.want}$ の長さを知るには、何を示せばよい？`, goal, [
          [`$${pl.want}=${pl.near}$`, `$${pl.near}$ は、どの辺に対応しているかな？ 図の三角形を重ねてみよう`],
          [givens.find((g) => g.f[0].k === 'seg' || g.f[0].k === 'ang')!.t, 'それは仮定。もう分かっていることだよ'],
          [`$${pl.want}>${pl.got}$`, '大きさをくらべるだけでは、長さは分からないね'],
        ]),
        why: {
          title: 'なぜ、べつの三角形をつくるの？',
          rule: 'はかれない所を直接はかるかわりに、**ぴったり同じ三角形** を、はかれる所につくる。合同なら、対応する辺の長さは同じ。',
          blocks: [{ play: [F.scene({ alt, marks: M, tri: pf.moves[pf.moves.length - 2].pair ?? undefined }), F.apart(pf.moves[0].f.a, pf.moves[0].f.b!, { alt: `${alt}。2つの三角形を取り出したところ`, marks: M })], note: '水の上の三角形（青）と、陸の上の三角形（だいだい）' }],
          warn: '「同じに見えるから」では、はかった長さを信じられない。合同を証明してから、長さを使う。',
        },
      });
      const W = new ProofWriter(b, pf, F, { alt, other: pl.other, skipGiven: true, skipWhole: true });
      W.plan();
      W.body();
      const end: Scene = F.scene({ alt: `${alt}。${plainGoal} だから、${p} m`, marks: [{ f: pl.goal, role: 'goal', hot: true, equal: true }], extra: tags(true) });
      b.add([eq(`#e{${pl.want}}`, `#e{${pl.got}}`), eq('', `${p}'m'`)], {
        label: '長さを答える',
        goal: '対応する辺の長さを、答えにする',
        desc: `対応する辺は $${pl.got}$。はかった長さ ${p} m が、そのまま${pl.name}になる`,
        fig: end,
        quiz: choose(pl.ask, `${p} m`, [
          [`${q} m`, `$${pl.near}$ は、$${pl.want}$ に対応する辺ではないよ。合同の式の順を見よう`],
          [`${p + q} m`, 'たす理由はないよ。対応する辺は、1つだけ'],
          [`${2 * p} m`, '2倍にする理由はないよ。等しいのだから、同じ長さ'],
        ]),
        why: {
          title: 'もう1つの長さは、なぜ使わないの？',
          rule: `$${pl.near}=${q}'m'$ は、$${pl.want}$ に **対応していない** 辺。合同で等しいのは、対応する辺どうしだけ。`,
          blocks: [{ fig: end, note: `$${pl.want}$ に対応するのは、$${pl.got}$` }],
          warn: '問題に出てくる数を、ぜんぶ使うとはかぎらない。どの辺の長さなのかを、図で確かめよう。',
        },
      });
      return b.done({ answer: `${p} m`, check: pl.check, doneGoal: 'はかれないきょりが、分かった！' });
    },
  };
}
