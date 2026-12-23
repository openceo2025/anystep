/* えらぶ所（選択肢・頂点の名前など）の組み合わせを、全部ためす道具。欄の数は、型の例のものを使う。
 * でたらめ入力（fuzz.ts）では、めったに出ない組み合わせ（正四角錐の OA と OC など）を、のこさず見るため。
 *   node scripts/opts.ts <単元,…> [1つの型でためす上限]
 * 解けた・断った（UserError）以外は、こわれている。lint のおかしい所も数える */
import { UserError } from '../src/core/step.ts';
import { encodeVals } from '../src/kit/codec.ts';
import { lintVals } from '../src/kit/lint.ts';
import { seeded } from '../src/kit/rng.ts';
const [ids, capArg] = process.argv.slice(2);
const cap = Number(capArg ?? 4000);
let bad = 0;
for (const id of ids.split(',')) {
  const { theme } = await import(`../src/steps/${id}/theme.ts`);
  let n = 0, no = 0;
  const seen = new Map<string, { n: number; ex: string }>();
  for (const k of theme.kinds) {
    const lists: string[][] = (k.o ?? []).map((o: { items: readonly { v: string }[] }) => o.items.map((x) => x.v));
    const total = lists.reduce((a, l) => a * Math.max(1, l.length), 1);
    const rnd = seeded(`${id}.${k.k}`);
    const seenEx = new Set<string>();
    for (const ex of k.ex) {
      const fk = JSON.stringify(ex.f);
      if (seenEx.has(fk)) continue;
      seenEx.add(fk);
      const lim = Math.min(total, Math.max(60, Math.floor(cap / k.ex.length)));
      for (let i = 0; i < lim; i++) {
        /* 多すぎるときは、でたらめに選ぶ */
        let r = total <= lim ? i : Math.floor(rnd() * total);
        const o = lists.map((l) => { const x = l[r % l.length]; r = Math.floor(r / l.length); return x; });
        const v = { k: k.k, f: ex.f, o };
        try {
          const { problems } = lintVals(theme, v);
          n++;
          for (const p of problems) {
            const key = `${id}.${k.k}：${p.replace(/[0-9.]+/g, '#').slice(0, 90)}`;
            const s = seen.get(key) ?? { n: 0, ex: `${p.slice(0, 200)}　?q=${encodeVals(v)}` };
            s.n++; seen.set(key, s);
          }
        } catch (e) {
          if (e instanceof UserError) { no++; continue; }
          const key = `${id}.${k.k}：★落ちた ${String(e).slice(0, 80)}`;
          const s = seen.get(key) ?? { n: 0, ex: `?q=${encodeVals(v)}` };
          s.n++; seen.set(key, s);
        }
      }
    }
  }
  bad += seen.size;
  console.log(`${id}：解けた ${n}、断った ${no}、おかしい ${seen.size}種類`);
  for (const [k, s] of seen) console.log(`  ${s.n}回　${k}\n       ${s.ex}`);
}
process.exitCode = bad ? 1 : 0;
