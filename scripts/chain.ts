/* 「＝」でつながる行の値が、途中で変わっていないかを調べる道具（中身は scripts/rows.ts）。
 *
 *   node scripts/chain.ts                    できている単元を、全部調べる
 *   node scripts/chain.ts pythause,sector    その単元だけ
 *   つけたし：-n 40（1レベルの問題数。省くと 40）、--all（同じ手の名前でも、全部出す）、--words（文の中の等式も見る）
 *
 *   ・「＝…」の行は、前の行と同じ値のはず。左辺が同じ「y＝…」の行がつづくときも、同じ
 *   ・代入する手（式の中の文字が変わる）は、見ない
 *   ・方程式を解く行には、求めた答えを入れて、どの行でも左右が等しいかを見る
 *   ・--words：説明・問い・「なぜ？」の文の中の「2x＋4＝2(x＋2)」のような等式も見る。両辺に同じ文字があって、
 *     いつも等しいわけではないもの（方程式の「2x＝x＋3」は、それでよい）を出すので、見て決める
 * 正しいのに出てくる型は、scripts/rows.ts の FINE に、わけといっしょに書く。 */
import { existsSync } from 'node:fs';
import { READY } from '../src/catalog.ts';
import { encodeVals } from '../src/kit/codec.ts';
import { makeTools, seeded } from '../src/kit/rng.ts';
import type { Theme } from '../src/kit/theme.ts';
import type { Vals } from '../src/kit/vals.ts';
import { brokenEqs, brokenRows, wrongIn } from './rows.ts';

const args = process.argv.slice(2);
const flag = (n: string): string | null => (args.includes(n) ? (args[args.indexOf(n) + 1] ?? '') : null);
const N = Number(flag('-n') ?? 40),
  all = args.includes('--all'),
  words = args.includes('--words'),
  want = args.filter((a, i) => !a.startsWith('-') && args[i - 1] !== '-n').flatMap((a) => a.split(','));
let total = 0;
for (const { id } of READY) {
  if (id === 'equation' || (want.length && !want.includes(id)) || !existsSync(new URL(`../src/steps/${id}/theme.ts`, import.meta.url))) continue;
  const { theme } = (await import(`../src/steps/${id}/theme.ts`)) as { theme: Theme<unknown> };
  const list: Vals[] = theme.kinds.flatMap((k) => k.ex);
  for (const lv of [1, 2, 3, 4]) for (let i = 0; i < N; i++) list.push(theme.make(lv, makeTools(seeded(`chain/${id}/${lv}/${i}`))));
  const seen = new Map<string, number>();
  let pairs = 0;
  for (const v of list) {
    const sol = theme.solve(theme.read(v));
    const report = (where: string, say: string): void => {
      const key = `${v.k}/${where.replace(/[0-9.]+/g, '#')}`,
        n = (seen.get(key) ?? 0) + 1;
      seen.set(key, n);
      if (n === 1 || all) console.log(`  ${id}.${v.k}　${where}：${say}　?q=${encodeVals(v)}`);
    };
    const r = brokenRows(sol, `${id}.${v.k}`);
    pairs += r.n;
    const e = brokenEqs(sol, `${id}.${v.k}`);
    pairs += e.n;
    for (const b of [...r.bad, ...e.bad]) report(b.where, b.say);
    if (!words) continue;
    const look = (where: string, ...ts: (string | undefined)[]): void => {
      for (const t of ts) for (const w of wrongIn(t)) report(where, w);
    };
    sol.S.forEach((s, i) => {
      look(`${i + 1}行目「${s.label}」の文`, s.desc, s.why?.rule, s.why?.warn);
      for (const b of s.why?.blocks ?? []) look(`なぜ「${s.why!.title}」の文`, 'text' in b ? b.text : b.note);
    });
    for (const g of sol.G) look(`まとまり「${g.label}」`, g.desc, ...(g.quiz ?? []).flatMap((q) => [q.ok, q.good, ...q.ng.map((n) => n.why)]));
    look('たしかめ', sol.check);
  }
  total += seen.size;
  console.log(`${id}：${list.length}問、${pairs}組をくらべて、ちがう所 ${seen.size}種類`);
}
console.log(total ? `ちがう所 ${total}種類` : '全部、＝でつながっている');
