/* 「やってみる」の選択肢を、数や式の値にしてくらべ、正解と等しい「まちがい」や、たがいに等しい「まちがい」をさがす道具。
 *
 *   node scripts/samevals.ts            できている単元を、ぜんぶ調べる
 *   node scripts/samevals.ts prob,root  その単元だけ
 *   つけたし：-n 200（1レベルの問題数。省くと 60）、--all（1つの問いの文につき1つではなく、ぜんぶ出す）
 *
 * くらべ方は src/kit/value.ts。
 *   = 値が等しい（直す）   ~ 同じ意味の式（2x=6 と x=3 など。どちらも正しい行になりうるので、見て決める）
 *   ⇄ ならぶ順番だけがちがう（「小さい順に」「AとBの量は」のような、順番をきく問いなら、そのままでよい。解をぜんぶ答える問いなら chooseSet を使う） */
import { existsSync } from 'node:fs';
import { READY } from '../src/catalog.ts';
import { encodeVals } from '../src/kit/codec.ts';
import { makeTools, seeded } from '../src/kit/rng.ts';
import type { Theme } from '../src/kit/theme.ts';
import { sameSet, sameValue, unread } from '../src/kit/value.ts';

/* ---- 調べる ---- */
const args = process.argv.slice(2);
const N = args.includes('-n') ? Number(args[args.indexOf('-n') + 1]) : 60;
const all = args.includes('--all');
const pick = args.find((a, i) => !a.startsWith('-') && args[i - 1] !== '-n');
const ids = pick ? pick.split(',') : READY.map((t) => t.id).filter((id) => existsSync(new URL(`../src/steps/${id}/theme.ts`, import.meta.url)));
for (const id of ids) {
  const { theme } = (await import(`../src/steps/${id}/theme.ts`)) as { theme: Theme };
  const seen = new Map<string, number>();
  let quizzes = 0;
  const out: string[] = [];
  unread.n = 0;
  for (const lv of [1, 2, 3, 4])
    for (let i = 0; i < N; i++) {
      const v = theme.make(lv, makeTools(seeded(`sv/${id}/${lv}/${i}`)));
      const sol = theme.solve(theme.read(v));
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          quizzes++;
          const cs = [q.ok, ...q.ng.map((x) => x.a)];
          for (let a = 0; a < cs.length; a++)
            for (let b = a + 1; b < cs.length; b++) {
              const r = sameValue(cs[a], cs[b]) || (sameSet(cs[a], cs[b]) ? '⇄' : '');
              /* 「まちがい」どうしの「同じ意味の式」は、気にしない */
              if (!r || (r === '~' && a > 0)) continue;
              const key = `${r}${a ? 'ng' : 'ok'}${(q.q ?? '次の行').replace(/\$[^$]*\$/g, '$')}/${a ? '' : (q.ng[b - 1].why.replace(/\$[^$]*\$/g, '$'))}`;
              seen.set(key, (seen.get(key) ?? 0) + 1);
              if (all || seen.get(key) === 1) out.push(`${r} ${a ? 'まちがいどうし' : '正解とまちがい'}「${(q.q ?? '次の行は？').slice(0, 40)}」 ${cs[a]} ／ ${cs[b]}　（${a ? '' : q.ng[b - 1].why.slice(0, 50)}）　lv${lv} ?q=${encodeVals(v)}`);
            }
        }
    }
  console.log(`${id}：問い ${quizzes}、くらべられなかった組 ${unread.n}、見つかった種類 ${seen.size}`);
  for (const l of out.slice(0, all ? 500 : 40)) console.log('  ' + l);
}
