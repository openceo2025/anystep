/* 新しい単元の共有コード（URL の ?q=）。画面には依存しない。方程式STEP のコードは steps/equation/codec.ts（形がちがう）。
 *
 *   型の名前[.えらんだもの]*  のあとに、欄ごとに  E欄の中身
 *   例）calcEOPOCP…   word.aE120E80E10
 * 使う文字は英数字と「-」「.」だけ（LINE やメールでリンクが切れないように）。
 *   0-9 . a-z そのまま    P +   - −   T ×   D ÷   O (   C )
 *   F 分子 V 分母 Z 分数   W 指数 Y 累乗   R 中身 X 根号
 *   Q =   K ,   J :   I π   L <   G >   M ≦   N ≧
 * 公開したあとは、この対応を変えない（配ったリンクが開けなくなるため）。 */
import type { EdNode } from '../core/step.ts';
import type { Vals } from './vals.ts';

/** コードの長さの上限 */
export const MAX_CODE = 420;
const MAX_DEPTH = 4;

const TO: Record<string, string> = { '+': 'P', '-': '-', '*': 'T', '/': 'D', '(': 'O', ')': 'C', '.': '.', '=': 'Q', ',': 'K', ':': 'J', π: 'I', '<': 'L', '>': 'G', '≦': 'M', '≧': 'N' };
const FROM: Record<string, string> = Object.fromEntries(Object.entries(TO).map(([k, v]) => [v, k]));
const plainCh = (ch: string): boolean => /^[0-9a-z]$/.test(ch);

function enc(a: readonly EdNode[]): string {
  return a
    .map((n) => {
      if (n.t === 'f') return `F${enc(n.n)}V${enc(n.d)}Z`;
      if (n.t === 'p') return `W${enc(n.e)}Y`;
      if (n.t === 'r') return `R${enc(n.a)}X`;
      if (plainCh(n.v)) return n.v;
      const c = TO[n.v];
      if (!c) throw new Error('コードにできない文字: ' + n.v);
      return c;
    })
    .join('');
}

export function encodeVals(v: Vals): string {
  const head = [v.k, ...v.o];
  if (head.some((h) => !/^[a-z0-9]+$/.test(h))) throw new Error(`型や選択肢の名前は、小文字と数字だけ：${head.join(' ')}`);
  return head.join('.') + v.f.map((f) => 'E' + enc(f)).join('');
}

/** 読めないコードは null（例外は投げない） */
export function decodeVals(code: string): Vals | null {
  if (typeof code !== 'string' || !code.length || code.length > MAX_CODE) return null;
  const at = code.indexOf('E');
  const head = (at < 0 ? code : code.slice(0, at)).split('.');
  if (head.some((h) => !/^[a-z0-9]+$/.test(h))) return null;
  const f: EdNode[][] = [];
  if (at >= 0)
    for (const part of code.slice(at + 1).split('E')) {
      const n = dec(part);
      if (!n) return null;
      f.push(n);
    }
  return { k: head[0], f, o: head.slice(1) };
}
function dec(s: string): EdNode[] | null {
  let i = 0,
    ok = true;
  const list = (stop: string, depth: number): EdNode[] => {
    const out: EdNode[] = [];
    while (ok && i < s.length && s[i] !== stop) {
      const ch = s[i++];
      if (plainCh(ch)) out.push({ t: 'c', v: ch });
      else if ('FWR'.includes(ch)) {
        if (depth >= MAX_DEPTH) ok = false;
        else if (ch === 'F') {
          const n = list('V', depth + 1);
          if (s[i++] !== 'V') ok = false;
          const d = list('Z', depth + 1);
          if (s[i++] !== 'Z') ok = false;
          out.push({ t: 'f', n, d });
        } else {
          const end = ch === 'W' ? 'Y' : 'X';
          const x = list(end, depth + 1);
          if (s[i++] !== end) ok = false;
          out.push(ch === 'W' ? { t: 'p', e: x } : { t: 'r', a: x });
        }
      } else if (FROM[ch]) out.push({ t: 'c', v: FROM[ch] });
      else ok = false;
    }
    return out;
  };
  const r = list('', 0);
  return ok && i === s.length ? r : null;
}
