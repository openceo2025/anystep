/* 途中式を、文字で見る道具（画面を開かずに、解き方・問い・なぜ？を読んで確かめる）。
 *
 *   node scripts/trace.ts signed 2            レベル2の問題を1問
 *   node scripts/trace.ts signed 2 -n 5       5問
 *   node scripts/trace.ts signed 2 -s abc     種を決める（同じ問題が出る）
 *   node scripts/trace.ts signed -q calc_...  共有コードの問題
 *   node scripts/trace.ts signed -k calc '4-(-2)^2×3'         欄の中身（記法）で。選択は :a のように続ける
 *   node scripts/trace.ts signed -k calc      その型の例を、ぜんぶ解いて見せる（欄と選択の書き方も出る）
 *   node scripts/trace.ts signed 2 --short    行の式だけ
 *   node scripts/trace.ts signed --lint 300   各レベル300問を調べて、約束を守れていない所を出す
 *   node scripts/trace.ts signed --points     まとめを読む
 *   node scripts/trace.ts signed --kinds      入力の型の一覧（欄の順・えらぶものの値・例）を、1つ1行で */
import { UserError } from '../src/core/step.ts';
import { decodeVals } from '../src/kit/codec.ts';
import { lintTheme, lintVals } from '../src/kit/lint.ts';
import { lineText, type Line } from '../src/kit/line.ts';
import { makeTools, seeded } from '../src/kit/rng.ts';
import type { Theme, Why } from '../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../src/kit/vals.ts';
import { richText } from '../src/math/m.ts';

const args = process.argv.slice(2);
const id = args.shift();
if (!id) throw new Error('単元の名前を書いてください（例：node scripts/trace.ts signed 2）');
const { theme } = (await import(`../src/steps/${id}/theme.ts`)) as { theme: Theme };
const flag = (n: string): string | null => {
  const i = args.indexOf(n);
  return i < 0 ? null : (args[i + 1] ?? '');
};
const T = (s: string | undefined): string => (s ? richText(s) : '');
const L = (ls: Line | readonly Line[]): string => (Array.isArray(ls) ? ls : [ls as Line]).map(lineText).join(' ／ ');

function showWhy(w: Why): void {
  console.log(`      なぜ？ ${T(w.title)}`);
  console.log(`        きまり：${T(w.rule)}`);
  for (const b of w.blocks) {
    if ('text' in b) console.log(`        ・${T(b.text)}`);
    else if ('lines' in b) console.log(`        ・式 ${L(b.lines)}${b.note ? ` …… ${T(b.note)}` : ''}`);
    else if ('fig' in b) console.log(`        ・図［${b.fig.alt}］${T(b.note)}`);
    else console.log(`        ・動く図 ${b.play.length}枚［${b.play[b.play.length - 1].alt}］${T(b.note)}`);
  }
  if (w.warn) console.log(`        注意：${T(w.warn)}`);
}
function show(v: Vals): void {
  const { p, sol, problems, code } = lintVals(theme, v);
  const ask = theme.ask(p);
  console.log(`\n■ ${theme.text(p)}    ?q=${code}`);
  if (ask.text) console.log(`  問題文：${T(ask.text)}`);
  if (ask.lines?.length) console.log(`  問題の式：${L(ask.lines)}`);
  const short = args.includes('--short');
  let g = -1,
    n = 0;
  for (const s of sol.S) {
    if (s.g !== g) {
      g = s.g;
      const G = sol.G[g];
      if (!short) console.log(`  ── ${G.label}｜目的：${T(G.goal)}｜${T(G.desc)}`);
      if (!short)
        for (const q of G.quiz ?? []) {
          console.log(`     ？ ${T(q.q ?? '次の行は、どれ？')}`);
          console.log(`        ○ ${T(q.ok)}${q.good ? `（${T(q.good)}）` : ''}`);
          for (const x of q.ng) console.log(`        × ${T(x.a)} …… ${T(x.why)}`);
        }
    }
    if (s.mid) continue;
    n++;
    console.log(`  ${String(n).padStart(2)}. ${L(s.lines) || '（図だけ）'}${short ? '' : `    〔${s.label}〕${T(s.desc)}`}`);
    if (!short && s.fig && s.fig !== sol.S[sol.S.indexOf(s) - 1]?.fig) console.log(`      図：${s.fig.alt}`);
    if (!short && s.why) showWhy(s.why);
  }
  console.log(`  答え ${T(sol.answer)}`);
  if (!short) console.log(`  たしかめ：${T(sol.check)}｜終わり：${T(sol.doneGoal)}`);
  problems.forEach((x) => console.log(`  ★ ${x}`));
}

if (args.includes('--kinds')) {
  for (const k of theme.kinds) {
    const fs = k.f.map((d, i) => `'${i + 1}:${richText(d.name ?? '')}'`).join(' '),
      os = (k.o ?? []).map((o) => `:${o.items.map((x) => x.v).join('|')}（${o.name}）`).join(' ');
    const e = k.ex[0];
    console.log(`${k.k}｜${richText(k.name)}${k.sub ? `（${richText(k.sub)}）` : ''}｜${[fs, os].filter(Boolean).join(' ')}${e ? `｜例 ${[...e.f.map((n) => `'${nodesStr(n)}'`), ...(e.o ?? []).map((x) => `:${x}`)].join(' ')}` : ''}`);
  }
} else if (args.includes('--points')) {
  theme.points.forEach((p, i) => {
    console.log(`\n${i + 1}. ${T(p.title)}\n   ${T(p.text)}`);
    if (p.lines) console.log(`   式：${L(p.lines)}`);
    if (p.fig) console.log(`   図：${p.fig.alt}`);
    if (p.play) console.log(`   動く図：${p.play.map((s) => s.alt).join(' → ')}`);
    if (p.lab) console.log(`   動かす図：${p.lab.params.map((q) => `${T(q.name)} ${q.min}〜${q.max}`).join('、')}｜${T(p.lab.say(Object.fromEntries(p.lab.params.map((q) => [q.id, q.init]))))}｜${T(p.lab.hint)}`);
    if (p.warn) console.log(`   注意：${T(p.warn)}`);
  });
  lintTheme(theme).forEach((x) => console.log(`★ ${x}`));
} else if (flag('--lint') !== null) {
  const N = Number(flag('--lint')) || 200;
  const bad = new Map<string, { n: number; ex: string }>();
  lintTheme(theme).forEach((x) => bad.set(x, { n: 1, ex: '' }));
  const levels = [1, 2, 3, 4];
  for (const lv of levels) {
    const codes = new Set<string>();
    let rows = 0,
      most = 0;
    for (let i = 0; i < N; i++) {
      const v = theme.make(lv, makeTools(seeded(`${id}/${lv}/${i}`)));
      try {
        const r = lintVals(theme, v);
        codes.add(r.code);
        const k = r.sol.S.filter((s) => !s.mid).length;
        rows += k;
        most = Math.max(most, k);
        for (const x of r.problems) {
          /* 数字だけがちがうものは、1つにまとめて数える */
          const key = `Lv${lv} ${x}`.replace(/[0-9.]+/g, '#');
          const o = bad.get(key);
          if (o) o.n++;
          else bad.set(key, { n: 1, ex: `${x}  ?q=${r.code}` });
        }
      } catch (e) {
        const key = `Lv${lv} 例外 ${(e as Error).message}`;
        const o = bad.get(key);
        if (o) o.n++;
        else bad.set(key, { n: 1, ex: `${JSON.stringify(v)}\n${(e as Error).stack?.split('\n').slice(0, 5).join('\n')}` });
      }
    }
    console.log(`Lv${lv}：${N}問（ちがう問題 ${codes.size}）、行の数 平均 ${(rows / N).toFixed(1)}・最大 ${most}`);
  }
  [...bad].sort((a, b) => b[1].n - a[1].n).slice(0, 60).forEach(([k, o]) => console.log(`★ ${o.n}回  ${o.ex || k}`));
  console.log(bad.size ? `\n見つかった問題：${bad.size}種類` : '\n問題なし');
} else if (flag('-q') !== null) {
  const v = decodeVals(flag('-q')!);
  if (!v) throw new Error('読めないコードです');
  show(v);
} else if (flag('-k') !== null) {
  const i = args.indexOf('-k');
  const kd = theme.kinds.find((k) => k.k === args[i + 1]);
  if (!kd) throw new Error(`型「${args[i + 1]}」はありません。使える型：${theme.kinds.map((k) => `${k.k}（${k.name}）`).join('、')}`);
  const rest = args.slice(i + 2).filter((a) => !a.startsWith('--'));
  const fs = rest.filter((a) => !a.startsWith(':')),
    os = rest.filter((a) => a.startsWith(':')).map((a) => a.slice(1));
  const how = `欄 ${kd.f.length}こ（${kd.f.map((f) => f.name).join('、')}）${kd.o?.length ? `、選択 ${kd.o.length}こ（${kd.o.map((o) => `${o.name}＝${o.items.map((x) => ':' + x.v).join(' ')}`).join('、')}）` : ''}`;
  /* 欄も選択も書かなければ、その型の例を、ぜんぶ解いて見せる */
  if (!rest.length && (kd.f.length || kd.o?.length)) {
    console.log(`型「${kd.k}」${kd.name}：${kd.form}\n  ${how}`);
    kd.ex.forEach(show);
  } else {
    if (fs.length !== kd.f.length || os.length !== (kd.o?.length ?? 0)) throw new Error(`書いたものの数が合いません。型「${kd.k}」は、${how}`);
    try {
      /* 分数は [1/2] と書く。1/2 と打たれたら、読みかえる */
      show(vals(kd.k, fs.map((f) => (/^-?\d+\/\d+$/.test(f) ? f.replace(/(\d+\/\d+)/, '[$1]') : f)), os));
    } catch (e) {
      if (!(e instanceof UserError)) throw e;
      console.log(`■ 断る文（画面に、このまま出る）：${e.message}`);
    }
  }
} else {
  const lv = Number(args.find((a) => /^[1-4]$/.test(a)) ?? 1);
  const n = Number(flag('-n') ?? 1),
    seed = flag('-s') ?? String(Date.now());
  for (let i = 0; i < n; i++) show(theme.make(lv, makeTools(seeded(`${seed}/${i}`))));
}
