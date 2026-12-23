/* 図の角と辺が、書いてある数と合っているかを調べる道具。
 *
 *   node scripts/figtrue.ts               できている単元を、ぜんぶ調べる
 *   node scripts/figtrue.ts similar,angle その単元だけ
 *   つけたし：-n 200（1レベルの問題数。省くと 60）、--all（1つの型につき1つではなく、ぜんぶ出す）
 *
 *   角：「62°」と書いてある角が、図で 62° にかいてあるか（4° より大きくちがうものを出す）
 *   辺：書いてある数は短いほうなのに、図では長い、という組が無いか
 *
 * 文字の重なりは lint で見つかるが、「62° と書いた角が、図では 28°」のようなまちがいは見つからない。それをさがすための道具。
 * 図の中の場所から「この数は、この角（辺）のもの」と見当をつけているので、当たっていないこともある。出てきたものは、写真で見て決める。
 * わざと形をそろえている図（とても細長い三角形など）は、直さなくてよい。 */
import { existsSync } from 'node:fs';
import { READY } from '../src/catalog.ts';
import { BASE_W, sceneHeight, transform, type El, type Scene } from '../src/figure/scene.ts';
import { encodeVals } from '../src/kit/codec.ts';
import { makeTools, seeded } from '../src/kit/rng.ts';
import type { Theme } from '../src/kit/theme.ts';
import { numOf } from '../src/kit/value.ts';
import { mx, plain } from '../src/math/m.ts';

type Hit = { kind: '角' | '辺'; say: string };
const norm = (a: number): number => ((a % 360) + 360) % 360;
const DEG = 180 / Math.PI;

function look(s: Scene): Hit[] {
  const T = transform(s, BASE_W, sceneHeight(s, BASE_W));
  if (Math.abs(T.sx - T.sy) > T.sx * 0.02) return [];
  const out: Hit[] = [];
  const on = (e: El): boolean => (e.o ?? 1) > 0.25;
  const tx = s.els.flatMap((e) => (e.k === 'txt' && on(e) && e.v ? [{ id: e.id, v: e.v, t: plain(mx(e.v)).replace(/\s/g, ''), x: T.x(e.p) + (e.dx ?? 0), y: T.y(e.p) + (e.dy ?? 0) }] : []));
  /* ---- 角 ---- */
  const angs = s.els.flatMap((e) => (e.k === 'ang' && !e.right && on(e) ? [{ id: e.id, x: T.x(e.c), y: T.y(e.c), a0: e.a0, w: Math.abs(e.a1 - e.a0), lo: Math.min(e.a0, e.a1), r: e.r ?? 20 }] : e.k === 'arc' && e.pie && on(e) ? [{ id: e.id, x: T.x(e.c), y: T.y(e.c), a0: e.a0, w: Math.abs(e.a1 - e.a0), lo: Math.min(e.a0, e.a1), r: 26 }] : []));
  for (const t of tx) {
    const m = /^(\d+(?:\.\d+)?)°$/.exec(t.t);
    /* 180° と 360° は、三角形や1周の和として書くことが多いので、見ない */
    if (!m || m[1] === '180' || m[1] === '360') continue;
    /* 印と同じ名前の文字（a と a-t、at）なら、その印の角とくらべる */
    const own = angs.find((a) => t.id === `${a.id}-t` || t.id === `${a.id}t`);
    if (own) {
      if (Math.abs(own.w - Number(m[1])) > 4) out.push({ kind: '角', say: `${t.id}「${t.t}」が、図では ${own.w.toFixed(0)}°（${own.id}）` });
      continue;
    }
    const near = angs
      .map((a) => {
        const d = Math.hypot(t.x - a.x, t.y - a.y),
          th = norm(Math.atan2(a.y - t.y, t.x - a.x) * DEG - a.lo),
          off = Math.abs(th - a.w / 2);
        return { a, d, off, inside: th <= a.w + 6 || th >= 354 };
      })
      .filter((c) => c.inside && c.d <= c.a.r + 34)
      .sort((p, q) => p.d - q.d || p.off - q.off);
    if (!near.length) continue;
    /* 同じ頂点に角がいくつもあるときは、まん中にいちばん近いもの */
    const c0 = near[0],
      same = near.filter((c) => Math.hypot(c.a.x - c0.a.x, c.a.y - c0.a.y) < 2).sort((p, q) => p.off - q.off);
    if (near.some((c) => Math.hypot(c.a.x - c0.a.x, c.a.y - c0.a.y) >= 2 && c.d < c0.d + 9)) continue;
    const n = Number(m[1]);
    if (same.some((c) => Math.abs(c.a.w - n) <= 4)) continue;
    out.push({ kind: '角', say: `${t.id}「${t.t}」が、図では ${same[0].a.w.toFixed(0)}°（${same[0].a.id}）` });
  }
  /* ---- 辺 ---- */
  const segs = s.els.flatMap((e) => (e.k === 'seg' && on(e) ? [{ id: e.id, ax: T.x(e.a), ay: T.y(e.a), bx: T.x(e.b), by: T.y(e.b) }] : []));
  const val = (v: string): number | null => {
    const n = numOf(v);
    return n && n > 0 ? n : null;
  };
  const L: { id: string; v: number; t: string; d: number; g?: string }[] = [];
  for (const e of s.els)
    if (e.k === 'dim' && on(e) && e.v) {
      const v = val(e.v);
      if (v !== null) L.push({ id: e.id, v, t: plain(mx(e.v)), d: Math.hypot(T.x(e.a) - T.x(e.b), T.y(e.a) - T.y(e.b)) });
    }
  for (const t of tx) {
    const v = val(t.v);
    /* 角・面積・体積・座標の目もり・番号は、長さではない */
    if (v === null || /[°²³]/.test(t.t) || /^(ax|x|y|n|i|no|tk)-?\d/.test(t.id)) continue;
    const c = segs
      .map((g) => {
        const dx = g.bx - g.ax,
          dy = g.by - g.ay,
          l = Math.hypot(dx, dy) || 1,
          u = ((t.x - g.ax) * dx + (t.y - g.ay) * dy) / l / l;
        return { id: g.id, l, u, d: Math.abs((t.x - g.ax) * dy - (t.y - g.ay) * dx) / l };
      })
      .filter((g) => g.u > 0.3 && g.u < 0.7 && g.d < 24 && g.l > 14)
      .sort((p, q) => p.d - q.d);
    if (!c.length || (c[1] && c[1].d < c[0].d + 7 && Math.abs(c[1].l - c[0].l) > 6)) continue;
    L.push({ id: t.id, v, t: t.t, d: c[0].l, g: c[0].id });
  }
  /* 1本の線に数が2つ以上あるときは、線の一部の長さなので、くらべない */
  const part = new Set(L.filter((p, i) => p.g && L.some((q, j) => j !== i && q.g === p.g)).map((p) => p.g));
  for (let i = L.length - 1; i >= 0; i--) if (part.has(L[i].g)) L.splice(i, 1);
  for (const p of L) for (const q of L) if (p.v < q.v * 0.93 && p.d > q.d * 1.07) out.push({ kind: '辺', say: `${p.t}（${p.d.toFixed(0)}px）が、${q.t}（${q.d.toFixed(0)}px）より長い` });
  return out;
}

const args = process.argv.slice(2);
const N = args.includes('-n') ? Number(args[args.indexOf('-n') + 1]) : 60;
const all = args.includes('--all');
const pick = args.find((a, i) => !a.startsWith('-') && args[i - 1] !== '-n');
const ids = pick ? pick.split(',') : READY.map((t) => t.id).filter((id) => existsSync(new URL(`../src/steps/${id}/theme.ts`, import.meta.url)));
for (const id of ids) {
  const { theme } = (await import(`../src/steps/${id}/theme.ts`)) as { theme: Theme };
  const seen = new Map<string, number>(),
    out: string[] = [];
  let figs = 0;
  for (const lv of [1, 2, 3, 4])
    for (let i = 0; i < N; i++) {
      const v = theme.make(lv, makeTools(seeded(`ft/${id}/${lv}/${i}`)));
      const sol = theme.solve(theme.read(v));
      const each = (s: Scene | undefined, at: string): void => {
        if (!s) return;
        figs++;
        for (const h of look(s)) {
          const key = `${h.kind}/${v.k}/${at.replace(/\d+/g, '')}`;
          seen.set(key, (seen.get(key) ?? 0) + 1);
          if (all || seen.get(key) === 1) out.push(`${h.kind}　${v.k}　${at}：${h.say}　?q=${encodeVals(v)}`);
        }
      };
      sol.S.forEach((st, k) => each(st.fig, `${k}手め「${st.label ?? ''}」`));
      for (const g of sol.S) {
        const w = g.why;
        w?.blocks.forEach((b) => {
          if ('fig' in b && b.fig) each(b.fig as Scene, `なぜ「${w.title}」`);
          if ('play' in b && b.play) (b.play as Scene[]).forEach((f) => each(f, `なぜ（動）「${w.title}」`));
        });
      }
    }
  console.log(`${id}：図 ${figs}、見つかった種類 ${seen.size}`);
  for (const l of out.slice(0, all ? 500 : 40)) console.log('  ' + l);
}
