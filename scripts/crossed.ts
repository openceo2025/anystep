/* 図の文字のまん中を、線が横切っていないかを調べる道具（目で全部は見られないので、読みにくそうな所を、機械でさがす）。
 *
 *   node scripts/crossed.ts [単元,単元…] [-n 1レベルの問題数] [--top 出す数] [--pic 図を書き出すファイル.ts] [--per 1単元から出す数]
 *
 * 例：node scripts/crossed.ts circle,similar -n 30
 *     node scripts/crossed.ts -n 12 --pic test-results/tmp/crossed.ts && node scripts/figs.ts test-results/tmp/crossed.ts
 *
 * 文字の四角の、字のある所（上下と左右のすきまをのぞく）を、線が何 px 通るかをはかって、文字の大きさで割る。
 * 1 で「1文字ぶん」。0.5 より小さければ、たいてい気にならない。白い背景つきの文字（box）と、うすい線（方眼など）は、数えない。
 * lint には入れない。軸の目もりの線や、わざと線の上に置いた文字もあり、機械では決めきれないため。見て、決める。 */
import { existsSync, writeFileSync } from 'node:fs';
import { READY } from '../src/catalog.ts';
import { BASE_W, labelOf, labelRect, sceneHeight, transform, type El, type Scene, type Tr } from '../src/figure/scene.ts';
import { encodeVals } from '../src/kit/codec.ts';
import { makeTools, seeded } from '../src/kit/rng.ts';
import type { Theme } from '../src/kit/theme.ts';

type XY = readonly [number, number];
type Box = { x0: number; y0: number; x1: number; y1: number };
const RD = Math.PI / 180;

/** 線の部品を、短い線分の列にする（px） */
function strokes(e: El, T: Tr): XY[][] {
  const at = (p: XY): XY => [T.x(p), T.y(p)];
  if ((e.o ?? 1) < 0.45) return [];
  if (e.k === 'seg') return [[at(e.a), at(e.b)]];
  if (e.k === 'poly') {
    if (e.line === false) return [];
    const p = e.p.map(at);
    return [e.open ? p : [...p, p[0]]];
  }
  if (e.k === 'circ' || e.k === 'arc') {
    if (e.line === false) return [];
    const a0 = e.k === 'arc' ? e.a0 : 0,
      a1 = e.k === 'arc' ? e.a1 : 360,
      rx = e.r * T.sx,
      ry = (e.ry ?? e.r) * T.sy,
      c = at(e.c);
    const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 5));
    const p = Array.from({ length: n + 1 }, (_, i): XY => {
      const a = (a0 + ((a1 - a0) * i) / n) * RD;
      return [c[0] + rx * Math.cos(a), c[1] - ry * Math.sin(a)];
    });
    return [e.k === 'arc' && e.pie ? [c, ...p, c] : p];
  }
  if (e.k === 'ang') {
    const r = e.r ?? 18,
      c = at(e.c);
    const p = Array.from({ length: 9 }, (_, i): XY => {
      const a = (e.a0 + ((e.a1 - e.a0) * i) / 8) * RD;
      return [c[0] + r * Math.cos(a), c[1] - r * Math.sin(a)];
    });
    return e.right ? [] : [p];
  }
  return [];
}
/** 線分が、四角の中を通る長さ */
function inside(a: XY, b: XY, r: Box): number {
  let t0 = 0,
    t1 = 1;
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  for (const [p, q] of [
    [-dx, a[0] - r.x0],
    [dx, r.x1 - a[0]],
    [-dy, a[1] - r.y0],
    [dy, r.y1 - a[1]],
  ]) {
    if (p === 0) {
      if (q < 0) return 0;
    } else {
      const t = q / p;
      if (p < 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
    }
  }
  return t1 > t0 ? (t1 - t0) * Math.hypot(dx, dy) : 0;
}

export interface Cross {
  score: number;
  say: string;
}
export function crossed(s: Scene): Cross[] {
  const T = transform(s, BASE_W, sceneHeight(s, BASE_W));
  const out: Cross[] = [];
  const S = s.els.flatMap((e, i) => strokes(e, T).map((p) => ({ id: e.id, p, i })));
  s.els.forEach((e, i) => {
    const l = labelOf(e, T);
    if (!l || l.box || l.o < 0.4 || !l.text.trim()) return;
    const r = labelRect(l);
    /* 字のある所：行の高さの、まん中の6割。左右は少しだけけずる */
    const h = r.y1 - r.y0,
      w = r.x1 - r.x0;
    const core: Box = { x0: r.x0 + Math.min(2, w * 0.12), x1: r.x1 - Math.min(2, w * 0.12), y0: r.y0 + h * 0.22, y1: r.y1 - h * 0.22 };
    for (const st of S) {
      if (st.i === i) continue;
      let len = 0;
      for (let j = 1; j < st.p.length; j++) len += inside(st.p[j - 1], st.p[j], core);
      const k = len / l.size;
      if (k >= 0.45) out.push({ score: k, say: `${l.id}「${l.text}」を ${st.id} が横切る（${k.toFixed(2)}）` });
    }
  });
  return out;
}

const args = process.argv.slice(2);
const flag = (n: string, d: number): number => (args.includes(n) ? Number(args[args.indexOf(n) + 1]) : d);
const N = flag('-n', 20),
  TOP = flag('--top', 12),
  PER = flag('--per', 3);
const pic = args.includes('--pic') ? args[args.indexOf('--pic') + 1] : null;
const pick = args.find((a, i) => !a.startsWith('-') && !(args[i - 1] ?? '').startsWith('-'));
const ids = pick ? pick.split(',') : READY.map((t) => t.id).filter((id) => existsSync(new URL(`../src/steps/${id}/theme.ts`, import.meta.url)));
const pics: Record<string, Scene> = {};
for (const id of ids) {
  const { theme } = (await import(`../src/steps/${id}/theme.ts`)) as { theme: Theme };
  /* 同じ型・同じ手・同じ文字は、いちばんひどいものだけを残す */
  const best = new Map<string, { c: Cross; at: string; q: string; s: Scene; n: number }>();
  let figs = 0,
    bad = 0;
  for (const lv of [1, 2, 3, 4])
    for (let i = 0; i < N; i++) {
      const v = theme.make(lv, makeTools(seeded(`cr/${id}/${lv}/${i}`)));
      const sol = theme.solve(theme.read(v));
      const each = (s: Scene | undefined | null, at: string): void => {
        if (!s) return;
        figs++;
        const cs = crossed(s);
        if (cs.length) bad++;
        for (const c of cs) {
          const key = `${v.k}/${c.say.replace(/「.*」|（.*）|\d/g, '')}`;
          const b = best.get(key);
          if (!b || b.c.score < c.score) best.set(key, { c, at, q: encodeVals(v), s, n: (b?.n ?? 0) + 1 });
          else b.n++;
        }
      };
      sol.S.forEach((st, k) => {
        if (k === 0 || st.fig !== sol.S[k - 1].fig) each(st.fig, `${k}手め`);
        st.why?.blocks.forEach((b) => {
          if ('fig' in b && b.fig) each(b.fig as Scene, `なぜ「${st.why!.title}」`);
        });
      });
    }
  const list = [...best.entries()].sort((a, b) => b[1].c.score - a[1].c.score);
  console.log(`${id}：図 ${figs}、線がかかる図 ${bad}（${((bad / Math.max(1, figs)) * 100).toFixed(1)}%）、種類 ${list.length}`);
  for (const [k, b] of list.slice(0, TOP)) console.log(`  ${k.split('/')[0]}　${b.at}：${b.c.say} ×${b.n}　?q=${b.q}`);
  list.slice(0, PER).forEach(([k, b], i) => (pics[`${id}${i + 1} ${k.split('/')[0]} ${b.c.say.replace(/（.*/, '')}`] = b.s));
}
if (pic) writeFileSync(pic, `/* scripts/crossed.ts が書き出した図 */\nexport default ${JSON.stringify(pics)};\n`);
