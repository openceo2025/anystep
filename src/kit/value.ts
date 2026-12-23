/* 選択肢の式を、数にしてくらべる。画面には依存しない。
 *
 *   sameValue('$2x+3$', '$3+2x$')  → '='   いつも同じ値
 *   sameValue('$2x=6$', '$x=3$')   → '~'   同じ意味の等式（両辺の差が、いつも何倍かのちがいだけ）
 *   sameValue('$2x$', '$x^2$')     → ''    ちがう（か、読めない）
 *   chooseVal(問い, 正解, まちがい)          choose と同じ。ただし、値が正解と等しい「まちがい」と、まちがいどうしで値が等しいものを除く
 *   chooseSet(問い, 正解, まちがい)          chooseVal と同じ。ならんだ答えの順番だけがちがうもの（$x=2$、$x=3$ と $x=3$、$x=2$）も除く
 *
 * まちがいの式が、数のぐうぜんで正しい値になることがある（半径 2 の円では、円周の式 2π×2 と、面積の式 π×2² が等しい）。
 * それをえらんだ人に「ちがうよ」と言ってしまわないための部品。
 * 「値は同じだが、書き方がちがう」ことを聞く問い（12÷(−2) と 12÷−2 など）では、choose のほうを使う。
 * エンジン（src/math）は使わず、ここに書いた小さい計算で値を出す（検算にも使うので、同じまちがいを2回しないように）。 */
import { choose, type Ng } from './build.ts';
import type { Quiz } from './theme.ts';

/* ---- 記法を、計算できる形にする ---- */

/** 色ペン・札・わく・id を外し、中身だけにする。立体の文字やことばは、« » に入れておく */
function strip(s: string): string {
  let out = s.replace(/ℓ/g, 'l');
  for (let i = 0; i < 12; i++) {
    const next = out
      .replace(/(?:[#&$][a-z](?:@[^{}]*)?|!|@[A-Za-z0-9_-]+)\{((?:[^{}]|\{[^{}]*\})*)\}/g, (_, x: string) => `(${x})`)
      .replace(/~\{([^{}]*)\}\{([^{}]*)\}/g, (_, a: string) => a);
    if (next === out) break;
    out = next;
  }
  return out.replace(/"([^"]*)"|'([^']*)'/g, (_, a: string | undefined, b: string | undefined) => `«${a ?? b ?? ''}»`);
}

type Env = (v: string) => number;
class Bad extends Error {}
/** 記法 → 値。読めないものは Bad を投げる */
function evalMx(src: string, env: Env): number {
  let i = 0;
  const s = src.replace(/[\s\u2009\u00a0]/g, '').replace(/−/g, '-').replace(/\\/g, '');
  const peek = (): string => s[i] ?? '';
  const eat = (c: string): void => {
    if (s[i] !== c) throw new Bad(`${c} が無い：${src}`);
    i++;
  };
  const sum = (stop: string): number => {
    let v = 0,
      first = true;
    while (i < s.length && !stop.includes(peek())) {
      let sg = 1;
      if (peek() === '+' || peek() === '-') {
        sg = peek() === '-' ? -1 : 1;
        i++;
      } else if (!first) throw new Bad(`読めない：${src}`);
      first = false;
      v += sg * prod(stop);
    }
    if (first) throw new Bad(`空：${src}`);
    return v;
  };
  const prod = (stop: string): number => {
    let v = pow();
    for (;;) {
      const c = peek();
      if (!c || stop.includes(c) || c === '+' || c === '-') return v;
      if (c === '×' || c === '*') {
        i++;
        v *= pow();
      } else if (c === '÷') {
        i++;
        /* ÷ のすぐあとの「3x」は、ひとまとまり */
        let d = pow();
        while (peek() && !stop.includes(peek()) && !'+-×÷*'.includes(peek())) d *= pow();
        v /= d;
      } else v *= pow();
    }
  };
  const pow = (): number => {
    let sg = 1;
    while (peek() === '-' || peek() === '+') {
      if (peek() === '-') sg = -sg;
      i++;
    }
    const b = atom();
    if (peek() !== '^') return sg * b;
    i++;
    let n: number;
    if (peek() === '{') {
      i++;
      n = sum('}');
      eat('}');
    } else n = atom();
    return sg * Math.pow(b, n);
  };
  const atom = (): number => {
    const c = peek();
    if (/[0-9.]/.test(c)) {
      const m = /^[0-9,]*\.?[0-9]*/.exec(s.slice(i))![0];
      i += m.length;
      return Number(m.replace(/,/g, ''));
    }
    if (c === '(') {
      i++;
      const v = sum(')');
      eat(')');
      return v;
    }
    if (c === '[') {
      i++;
      const n = sum('/');
      eat('/');
      const d = sum(']');
      eat(']');
      return n / d;
    }
    if (c === '√') {
      i++;
      if (peek() === '{') {
        i++;
        const v = sum('}');
        eat('}');
        return Math.sqrt(v);
      }
      return Math.sqrt(atom());
    }
    if (c === 'π') {
      i++;
      return Math.PI;
    }
    if (/[a-zA-Z]/.test(c)) {
      i++;
      /* 大文字がならぶもの（AB・ABC）は、辺や図形の名前。1つの文字とみなす */
      let name = c;
      if (/[A-Z]/.test(c)) while (/[A-Z']/.test(peek())) name += s[i++];
      return env(name);
    }
    throw new Bad(`読めない字「${c}」：${src}`);
  };
  const v = sum('');
  if (i < s.length) throw new Bad(`のこり：${src}`);
  return v;
}

/** 選択肢 → くらべるための形。words は式いがいの部分（ここが同じものどうしだけを、くらべる） */
interface Form {
  words: string;
  parts: string[][];
}
const REL = /(≦|≧|≠|≒|≡|∽|⊥|\/\/|[=<>:、,])/;
function formOf(a: string): Form | null {
  const parts: string[][] = [];
  const words = a.replace(/\$([^$]*)\$/g, (_, m: string) => {
    const t = strip(m);
    const w: string[] = [];
    /* 単位の2乗（cm²）は、数の2乗ではなく、単位の一部 */
    const body = t.replace(/(?:«[^»]*»|°|㎝)(?:\^\{?[23]\}?)?/g, (x) => {
      w.push(x.replace(/[{}]/g, ''));
      return '';
    });
    const bits = body.split(REL);
    parts.push(bits.filter((_, i) => i % 2 === 0));
    /* 「72°+18°」と「180°−90°」のように、同じ単位が何回出るかだけのちがいは、気にしない */
    return `⟦${bits.filter((_, i) => i % 2).join('')}|${w.every((x) => x === w[0]) ? (w[0] ?? '') : w.join('')}⟧`;
  });
  return parts.length ? { words: words.replace(/\*\*/g, ''), parts } : null;
}
/** 文字に入れる数。同じ文字には、いつも同じ数。正の数だけにして、√ の中が負にならないようにする */
const POINTS = [1, 2, 3].map(
  (k): Env =>
    (v) => {
      let h = 2166136261 ^ (k * 40503);
      for (const c of `${v}|${k}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
      h = Math.imul(h ^ (h >>> 15), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return 0.7 + (((h ^ (h >>> 16)) >>> 0) / 4294967296) * 3.1;
    },
);
const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
/** くらべられなかった数（道具で見る） */
export const unread = { n: 0 };
/** 答えがいくつかならぶだけの形（「$x=2$、$x=3$」「$140$ 円と $160$ 円」）か。そのときは、順番がちがっても同じ答え */
const free = (words: string): boolean => {
  const t = words.match(/⟦[^⟧]*⟧/g) ?? [],
    rest = words.split(/⟦[^⟧]*⟧/).map((w) => w.replace(/[\s\u3000\u2009\u00a0]/g, ''));
  return t.length > 1 && t.every((x) => x === t[0]) && !rest[0] && rest.slice(1, -1).every((w) => w.replace(/(と|、|または|,|と、)$/, '') === rest.at(-1));
};
/** ならんだ答えを、値の小さい順にならべかえる */
const sorted = (v: number[][]): number[][] => [...v].sort((p, q) => p.reduce((r, n, i) => r || n - q[i], 0));

function compare(a: string, b: string, anyOrder: boolean): '=' | '~' | '' {
  const x = formOf(a),
    y = formOf(b);
  if (!x || !y || x.words !== y.words || x.parts.length !== y.parts.length || x.parts.some((p, i) => p.length !== y.parts[i].length)) return '';
  try {
    const list = anyOrder && free(x.words);
    const val = (f: Form, e: Env): number[][] => {
      const v = f.parts.map((p) => p.map((q) => evalMx(q, e)));
      return list ? sorted(v) : v;
    };
    const X = POINTS.map((e) => val(x, e)),
      Y = POINTS.map((e) => val(y, e));
    if (X.every((p, k) => p.every((q, i) => q.every((v, j) => close(v, Y[k][i][j]))))) return '=';
    /* 等式が1つだけのとき：両辺の差が、いつも同じ倍率なら、同じ意味の式 */
    if (x.parts.length === 1 && x.parts[0].length === 2 && x.words.includes('=')) {
      const r = X.map((p, k) => (p[0][0] - p[0][1]) / (Y[k][0][0] - Y[k][0][1]));
      if (r.every((v) => Number.isFinite(v) && Math.abs(v) > 1e-12 && Math.abs(v / r[0] - 1) < 1e-7)) return '~';
    }
    return '';
  } catch (e) {
    if (e instanceof Bad) {
      unread.n++;
      return '';
    }
    throw e;
  }
}

/** 記法の数（色・単位つきでもよい）を、数にする。「$#a{3√{2}}\"cm\"$」→ 4.24…。文字をふくむ・読めないものは null */
export function numOf(v: string): number | null {
  const f = formOf(v.includes('$') ? v : `$${v}$`);
  if (!f || f.parts.length !== 1 || f.parts[0].length !== 1) return null;
  try {
    return evalMx(f.parts[0][0], () => {
      throw new Bad('文字がある');
    });
  } catch (e) {
    if (e instanceof Bad) return null;
    throw e;
  }
}

/** '=' 値がぜんぶ等しい、'~' 同じ意味の等式、'' ちがう・くらべられない */
export const sameValue = (a: string, b: string): '=' | '~' | '' => compare(a, b, false);
/** ならんだ答えの、順番だけがちがうか（「$x=2$、$x=3$」と「$x=3$、$x=2$」） */
export const sameSet = (a: string, b: string): boolean => compare(a, b, true) === '=';

/** 選択肢を作る。値が正解と等しいまちがいと、同じ意味の等式になるまちがいを除く（choose と同じ使い方） */
export const chooseVal = (q: string, ok: string, ng: readonly (Ng | null | undefined | false)[], good?: string): Quiz[] => choose(q, ok, ng, good, (a, b) => !!sameValue(a, b), (a, b) => sameValue(a, b) === '=');
/** chooseVal と同じ。ただし、**順番がちがうだけの答え**（「$x=-3$、$x=3$」と「$x=3$、$x=-3$」）も、同じ答えとみなして除く。
 *  解をぜんぶ答える問いに使う。順番に意味がある問い（「小さい順に」「AとBの量は」）には使わない */
export const chooseSet = (q: string, ok: string, ng: readonly (Ng | null | undefined | false)[], good?: string): Quiz[] => choose(q, ok, ng, good, (a, b) => !!sameValue(a, b) || sameSet(a, b), sameSet);
