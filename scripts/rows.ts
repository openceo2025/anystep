/* 途中式の行を、書いてあるとおりに読んで値を出し、「＝」でつながる行の値が変わっていないかを見る部品。
 * scripts/chain.ts（全単元を調べる道具）、scripts/fuzz.ts（いろいろな入力）、tests/theme-kit.ts（毎回のテスト）が使う。
 *
 * 「6√2π＋8π」の次の行が「＝6√2＋8π」になっていても、答えだけを見るテストでは見つからない（答えは、べつの数から作っているため）。
 * ここでは、行の式そのものを読んで値を出し、すぐ前の行とくらべる。文字には、いつも同じ数を入れる。
 * 読めない行（ことば・±・≒ など）は、とばす。 */
import { lineText, type Line } from '../src/kit/line.ts';
import type { KitSolution } from '../src/kit/theme.ts';
import { mx, plain, row, type M } from '../src/math/m.ts';

/** となりの行と値がちがっていて、それで正しい型。わけも書く */
const FINE: Record<string, string> = {
  'proportion.chg': 'もとの x と、何倍かした x を、順に入れる',
  'proportion.tbl': '表の列ごとに、y の値を求める',
  'proportion.rback': '2つのはしの x を、順に求める',
  'proportion.rng': '2つのはしの y を、順に求める',
  'simul.one': '解の組を、順に数えあげる',
  'propuse.walk': '2人の式を、順に作る',
  'propuse.gap': '2人の式を、順に作る',
  'propuse.arrive': '2人の式を、順に作る',
  'propuse.wave': '2つの波の式を、順に作る',
  'linear.rate': 'べつの区間の変化の割合を、続けて求める',
  'parabola.race': '2つのものの式を、順に作る',
  'parabola.baton': '2人の式を、順に作る',
  'boxplot.back': 'x の場所ごとに、中央値を求める',
  'boxplot.claim': 'いちばん小さい平均値と、いちばん大きい平均値',
  'pythause.ropem': '展開図の開き方ごとに、長さを求める',
  'rearrange.circ': '文字に、π をふくむ数を入れる',
  'explain.pick': 'ア・イ・ウの式を、順に調べる',
  'calcuse.fastp': 'b＋c＝10 を使う',
  'calcuse.road': 'ℓ の式と aℓ の式を、順に書く',
  'calcuse.rroad': 'ℓ の式と aℓ の式を、順に書く',
  'calcuse.track': 'ℓ の式と aℓ の式を、順に書く',
  'calcuse.fan': 'ℓ の式と aℓ の式を、順に書く',
};

class Skip extends Error {}
type Tok = { n: number } | { o: string };
type Env = (name: string) => number;
/** 文字に入れる値を、一時的に決める（方程式の行に、答えを入れてみるとき） */
let fixed: Record<string, number> = {};

/** 文字 → 数。同じ文字には、いつも同じ数。√ の中が負にならないように、正の数だけ */
const env: Env = (v) => {
  if (v in fixed) return fixed[v];
  let h = 2166136261;
  for (const c of v) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return 0.7 + (((h ^ (h >>> 13)) >>> 0) / 4294967296) * 3.1;
};
const UNIT = /^(?:cm|mm|km|m|g|kg|mg|L|dL|mL|a|ha|分|秒|時間|円|個|人|枚|本|点|°)$/;

function toks(m: M, out: Tok[]): void {
  switch (m.k) {
    case 'r':
      m.a.forEach((x) => toks(x, out));
      return;
    case 't':
      if (m.s < 0) out.push({ o: '-' });
      else if (out.length) out.push({ o: '+' });
      toks(m.a, out);
      return;
    case 'x':
      toks(m.a, out);
      return;
    case 'f':
      out.push({ n: val(m.n) / val(m.d) });
      return;
    case 'q':
      out.push({ n: Math.sqrt(val(m.a)) });
      return;
    case '(': {
      const v = val(m.a);
      out.push({ n: m.o === '|' ? Math.abs(v) : v });
      return;
    }
    case '^':
      out.push({ n: val(m.b) ** val(m.e) });
      return;
    case 's': {
      const v = m.v.trim();
      if (!v) return;
      if (m.f === 'n') {
        /* 27|09 のように、色を分けるために切ってある数は、1つの数 */
        const last = out.at(-1) as (Tok & { d?: string }) | undefined;
        if (last?.d) out[out.length - 1] = { n: Number(last.d + v), d: last.d + v } as Tok;
        else out.push({ n: Number(v), d: v } as Tok);
      }
      else if (m.f === 'i') out.push({ n: v === 'π' ? Math.PI : env(v) });
      else if (m.f === 'r') {
        /* 単位は 1 とみなす。点の名前（AB など）は、1つの文字 */
        if (UNIT.test(v)) return;
        if (!/^[A-Z]/.test(v)) throw new Skip(v);
        const last = out.at(-1) as (Tok & { nm?: string }) | undefined;
        if (last && 'nm' in last && last.nm) {
          const nm = last.nm + v;
          out[out.length - 1] = { n: env(nm), nm } as Tok;
        } else out.push({ n: env(v), nm: v } as Tok);
      } else if (m.f === 'o' || m.f === 'u') {
        const o = v === '−' ? '-' : v;
        if (!'+-×÷'.includes(o)) throw new Skip(o);
        out.push({ o });
      } else throw new Skip(v);
      return;
    }
    default:
      throw new Skip(m.k);
  }
}
/** 式 → 値。「a÷bc」は a÷(bc)（かけ算の記号をはぶいた所は、ひとまとまり） */
function val(m: M): number {
  const t: Tok[] = [];
  toks(m, t);
  let i = 0;
  const isN = (): boolean => i < t.length && 'n' in t[i];
  const op = (): string => (i < t.length && 'o' in t[i] ? (t[i] as { o: string }).o : '');
  const group = (): number => {
    let s = 1;
    while (op() === '-' || op() === '+') {
      if (op() === '-') s = -s;
      i++;
    }
    if (!isN()) throw new Skip('数が無い');
    while (isN()) s *= (t[i++] as { n: number }).n;
    return s;
  };
  const prod = (): number => {
    let v = group();
    while (op() === '×' || op() === '÷') {
      const o = op();
      i++;
      v = o === '×' ? v * group() : v / group();
    }
    return v;
  };
  let v = prod();
  while (i < t.length) {
    const o = op();
    i++;
    if (o === '+') v += prod();
    else if (o === '-') v -= prod();
    else throw new Skip('読めない');
  }
  if (!Number.isFinite(v)) throw new Skip('計算できない');
  return v;
}
const tryVal = (m: M): number | null => {
  try {
    return val(m);
  } catch (e) {
    if (e instanceof Skip) return null;
    throw e;
  }
};
/** 式に出てくる文字 */
const letters = (m: M): string => [...new Set(plain(m).match(/[a-zA-Z]/g) ?? [])].sort().join('');

const same = (a: number, b: number, loose: boolean): boolean => Math.abs(a - b) <= (loose ? 0.02 : 1e-7) * Math.max(1, Math.abs(a), Math.abs(b));
/** 続く2行をくらべる。ちがえば、その2行を返す */
export function differ(p: Line, q: Line): string | null {
  if (p.kind === 'text' || q.kind === 'text') return null;
  const isEq = (l: Line): boolean => l.kind === 'eq' && plain(l.rel) === '=';
  if (q.kind === 'eq') {
    if (!isEq(p) || !isEq(q) || p.kind !== 'eq') return null;
    /* 左辺が1つの名前（S、AH²、y など）で、同じとき */
    if (plain(p.L) !== plain(q.L) || /[0-9+−×÷(]/.test(plain(p.L).replace(/^\d+(?=[a-z])/, ''))) return null;
  } else if (q.kind !== 'calc') return null;
  /* 文字に数や式を入れる手（代入）では、式の中の文字が変わる */
  if (letters(p.R) !== letters(q.R)) return null;
  if (p.kind === 'eq' && !isEq(p)) return null;
  const a = tryVal(p.R),
    b = tryVal(q.R);
  if (a === null || b === null) return null;
  const s = `${lineText(p)}　→　${lineText(q)}`;
  return same(a, b, /\d\.\d{2}/.test(s) && /√|π/.test(s)) ? null : s;
}

/** 文の中の等式（$A=B$）で、両辺に同じ文字があるのに、値がちがうもの */
export function* wrongIn(text: string | undefined): Generator<string> {
  for (const m of (text ?? '').replace(/\$\s*\$(?=\s*[-+×÷])/g, '').matchAll(/\$([^$]+)\$/g)) {
    if (!m[1].includes('=')) continue;
    let t: M;
    try {
      t = mx(m[1]);
    } catch {
      continue;
    }
    if (t.k !== 'r') continue;
    const side: M[][] = [[]];
    let ok = true;
    for (const x of t.a) {
      if (x.k === 's' && x.f === 'e') {
        if (x.v.trim() !== '=') ok = false;
        side.push([]);
      } else side[side.length - 1].push(x);
    }
    if (!ok) continue;
    for (let i = 1; i < side.length; i++) {
      const a: M = { k: 'r', a: side[i - 1] },
        b: M = { k: 'r', a: side[i] };
      /* 左辺が1つの文字や名前なら、おきかえ・求めた値。右辺も同じ */
      if (/^[-−]?[A-Za-z′]+$/.test(plain(a).replace(/\s/g, '')) || /^[-−]?[A-Za-z′]+$/.test(plain(b).replace(/\s/g, ''))) continue;
      if (!letters(a) || letters(a) !== letters(b)) continue;
      const p = tryVal(a),
        q = tryVal(b);
      if (p !== null && q !== null && !same(p, q, false)) yield plain(t);
    }
  }
}

/** 長くて2行に分けて書いた式（うしろの行が + や × で始まる）を、1行にもどす */
function joined(ls: readonly Line[]): Line[] {
  const out: Line[] = [];
  for (const l of ls) {
    const p = out.at(-1);
    if ((l.kind === 'left' || l.kind === 'calc0') && p && p.kind !== 'text' && /^[+−×÷]/.test(plain(l.R))) out[out.length - 1] = { ...p, R: row([p.R, l.R]) };
    else out.push(l);
  }
  return out;
}
/** 解き方の中で、＝でつながっていない所（行と、「なぜ？」にならべた式）。n は、くらべた組の数 */
export function brokenRows(sol: KitSolution, name: string): { bad: { where: string; say: string }[]; n: number } {
  const bad: { where: string; say: string }[] = [];
  let n = 0,
    prev: readonly Line[] = [];
  sol.S.forEach((s, i) => {
    const now = joined(s.lines);
    if (!(name in FINE))
      now.forEach((l, j) => {
        if (!prev[j] || prev.length !== now.length) return;
        n++;
        const d = differ(prev[j], l);
        if (d) bad.push({ where: `${i + 1}行目「${s.label}」`, say: d });
      });
    /* 図だけの手をはさんでも、式は続いている */
    if (now.length) prev = now;
    for (const b of s.why?.blocks ?? []) {
      if (!('lines' in b)) continue;
      const ls = joined(Array.isArray(b.lines) ? b.lines : [b.lines]);
      ls.forEach((l, j) => {
        if (!j || l.kind !== 'calc') return;
        n++;
        const d = differ(ls[j - 1], l);
        if (d) bad.push({ where: `なぜ「${s.why!.title}」`, say: d });
      });
    }
  });
  return { bad, n };
}

/** 方程式を解く行（7x−2＝12 → 7x＝14 → x＝2）が、求めた値を入れたときに、どの行でも成り立つか。
 *  「x＝数」の行から上へさかのぼって、同じ文字だけの等式がつづくあいだ、両辺に入れてくらべる */
export function brokenEqs(sol: KitSolution, name: string): { bad: { where: string; say: string }[]; n: number } {
  const bad: { where: string; say: string }[] = [];
  let n = 0;
  if (name in FINE) return { bad, n };
  const rows = sol.S.map((s) => joined(s.lines));
  const isEq = (l: Line | undefined): l is Extract<Line, { kind: 'eq' }> => !!l && l.kind === 'eq' && plain(l.rel) === '=';
  rows.forEach((ls, i) =>
    ls.forEach((l, k) => {
      if (!isEq(l)) return;
      const x = plain(l.L).trim();
      if (!/^[a-z]$/.test(x) || letters(l.R)) return;
      const v = tryVal(l.R);
      if (v === null) return;
      for (let j = i - 1; j >= 0; j--) {
        if (!rows[j].length) continue;
        const q = rows[j].length === ls.length ? rows[j][k] : undefined;
        if (!isEq(q) || [...new Set(letters(q.L) + letters(q.R))].join('') !== x) break;
        /* 前の答えの行まで来たら、そこから上は、べつの方程式 */
        if (plain(q.L).trim() === x && !letters(q.R)) {
          const w = tryVal(q.R);
          if (w === null || !same(w, v, false)) break;
          continue;
        }
        fixed = { [x]: v };
        const a = tryVal(q.L),
          b = tryVal(q.R);
        fixed = {};
        if (a === null || b === null) continue;
        n++;
        /* √ のついた答えは、けたの丸めで少しずれるので、ゆるく見る */
        if (Math.abs(a - b) > 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))) bad.push({ where: `${j + 1}行目「${sol.S[j].label}」`, say: `${lineText(q)}　に、求めた ${lineText(l)}　を入れると、左右がちがう` });
      }
    }),
  );
  return { bad, n };
}
