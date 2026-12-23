/* まぜて練習：いくつかの単元の問題を、まぜて続けて解く（テスト前の力だめし）。画面には依存しない。
 *
 * 単元ごとにページが分かれているので、「どの問題を、何問め、できたか」を sessionStorage に置いて、ページをまたぐ。
 * タブをとじると消える。できた・まちがえたの記録（星・まちがえた問題）は、いつもどおり rec.ts に残る。
 * 流れ：ホームで範囲をえらぶ → ./<単元>/?lv=…&m=t#mix → 解く → 次の単元のページへ → … → ホームの #mix で結果 */

/** o できた、x まちがえた、- とばした */
export type MixMark = 'o' | 'x' | '-';
export interface MixItem {
  id: string;
  lv: number;
  /** 開いた問題のコード（開くまでは無い） */
  code?: string;
  r?: MixMark;
}
export interface Mix {
  /** どの学年の画面から始めたか */
  g: number;
  /** えらんだ単元とレベル（「もう1回」で、同じ範囲から出すため） */
  ids: string[];
  lvs: number[];
  list: MixItem[];
  /** いま何問めか（0 から。list の長さと同じになったら、終わり） */
  i: number;
}

/** 出す単元とレベルの列を作る。どの単元もなるべく同じ回数、同じ単元は（できるだけ）続けない */
export function pickMix(ids: readonly string[], lvs: readonly number[], n: number, rnd: () => number = Math.random): MixItem[] {
  const out: MixItem[] = [];
  const shuffled = <T>(a: readonly T[]): T[] => {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  while (out.length < n && ids.length) {
    const round = shuffled(ids);
    /* 前の回の最後と、この回の最初が同じ単元なら、うしろへ回す */
    if (round.length > 1 && round[0] === out[out.length - 1]?.id) round.push(round.shift()!);
    for (const id of round) if (out.length < n) out.push({ id, lv: 0 });
  }
  /* レベルは、やさしいほうから少しずつ上がるように、半分ずつに分ける */
  out.forEach((x, i) => {
    x.lv = lvs[Math.min(lvs.length - 1, Math.floor((i * lvs.length) / out.length))];
  });
  return out;
}

const ID = /^[a-z0-9]+$/,
  CODE = /^[0-9A-Za-z.-]{1,400}$/;
/** 置いてあったものを、形を確かめながら読む（こわれていたら、無いのと同じ） */
export function parseMix(raw: string | null): Mix | null {
  try {
    const o = JSON.parse(raw || 'null') as Mix | null;
    if (!o || !Array.isArray(o.list) || !Array.isArray(o.ids) || !Array.isArray(o.lvs)) return null;
    const lv = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 1 && (x as number) <= 9;
    const list = o.list.filter((x) => x && typeof x.id === 'string' && ID.test(x.id) && lv(x.lv));
    if (!list.length || list.length !== o.list.length || !Number.isInteger(o.i) || o.i < 0 || o.i > list.length) return null;
    return {
      g: o.g === 2 || o.g === 3 ? o.g : 1,
      ids: o.ids.filter((x) => typeof x === 'string' && ID.test(x)),
      lvs: o.lvs.filter(lv),
      list: list.map((x) => ({
        id: x.id,
        lv: x.lv,
        ...(typeof x.code === 'string' && CODE.test(x.code) ? { code: x.code } : {}),
        ...(x.r === 'o' || x.r === 'x' || x.r === '-' ? { r: x.r } : {}),
      })),
      i: o.i,
    };
  } catch {
    return null;
  }
}

const KEY = 'as-mix-v1';
export function loadMix(): Mix | null {
  try {
    return parseMix(sessionStorage.getItem(KEY));
  } catch {
    /* sessionStorage が使えない環境では、まぜて練習だけが使えない */
    return null;
  }
}
/** 置けたかどうかを返す */
export function saveMix(m: Mix | null): boolean {
  try {
    if (m) sessionStorage.setItem(KEY, JSON.stringify(m));
    else sessionStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}

/** その問題を開くリンク（ホームのある場所から見て）。開くたびに、新しい問題になる */
export const mixHref = (x: MixItem): string => `${x.id}/?lv=${x.lv}&m=t#mix`;
/** 終わったあとの、結果を見るリンク */
export const mixEnd = (m: Mix): string => `${m.g === 1 ? '' : `?g=${m.g}`}#mix`;
/** できた問題の数 */
export const mixOk = (m: Mix): number => m.list.filter((x) => x.r === 'o').length;
