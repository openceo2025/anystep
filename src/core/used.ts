/* さっき出した問題のコード。「もう1問」で、同じ問題がすぐにまた出ないようにするために覚えておく。
 * sessionStorage に置く（「まぜて練習」でページをまたいでも効く。タブをとじると消える）。画面には依存しない。 */

/** 1つの単元で、いくつ覚えておくか。作れる問題が少ないレベルもあるので、多くしすぎない */
export const KEEP = 60;
const key = (id: string): string => `anystep.used.${id}`;

/** 前に出した問題（古い順） */
export function usedOf(id: string): string[] {
  try {
    return (sessionStorage.getItem(key(id)) ?? '').split(' ').filter(Boolean);
  } catch {
    /* sessionStorage が使えない環境では、覚えないだけ */
    return [];
  }
}
/** 出した問題を、いちばん新しいものとして足した並び */
export const addUsed = (list: readonly string[], code: string): string[] => [...list.filter((c) => c !== code), code].slice(-KEEP);
export function markUsed(id: string, code: string): void {
  try {
    sessionStorage.setItem(key(id), addUsed(usedOf(id), code).join(' '));
  } catch {
    /* 上と同じ */
  }
}
