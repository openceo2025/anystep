/* 「つづきから」と「そろそろ復習」をえらぶ。画面には依存しない。
 *
 * 一度できた問題も、日がたつと忘れる。忘れかけたころにもう一度やると、長く覚えていられる。
 * そこで、クリアしてから7日以上たったレベルを、古い順にすすめる。 */
import { stars, type MissRec, type Rec } from '../core/rec.ts';

export const REVIEW_DAYS = 7;
export interface Due {
  id: string;
  lv: number;
  /** さいごにやってから何日か */
  days: number;
}
/** has：いまある単元か（id が変わったり、無くなったりした記録は使わない） */
export function due(r: Rec, today: number, has: (id: string) => boolean, max: number = 2): Due[] {
  const out: Due[] = [];
  for (const [id, lvs] of Object.entries(r.t)) {
    if (!has(id)) continue;
    /* 1つの単元からは、いちばん上のレベルだけ（下のレベルは、それに含まれることが多い） */
    let best: Due | null = null;
    for (const [lv, a] of Object.entries(lvs)) if (Number(lv) > 0 && stars(a) > 0 && today - a[3] >= REVIEW_DAYS && (!best || Number(lv) > best.lv)) best = { id, lv: Number(lv), days: today - a[3] };
    /* その単元を、この7日のあいだにやっていれば、すすめない */
    const fresh = Object.values(lvs).some((a) => today - a[3] < REVIEW_DAYS);
    if (best && !fresh) out.push(best);
  }
  return out.sort((a, b) => b.days - a.days).slice(0, max);
}
/** まちがえた問題が残っている単元のうち、いちばん前からあるもの */
export function missed(r: MissRec, has: (id: string) => boolean): { id: string; n: number } | null {
  let best: { id: string; n: number; day: number } | null = null;
  for (const [id, list] of Object.entries(r)) if (has(id) && list.length && (!best || list[0][2] < best.day)) best = { id, n: list.length, day: list[0][2] };
  return best && { id: best.id, n: best.n };
}
/** この7日間に、やってみるで解いた数と、きょうの数 */
export function recent(r: Rec, today: number): { today: number; week: number } {
  let week = 0;
  for (const [d, n] of Object.entries(r.d)) if (today - Number(d) >= 0 && today - Number(d) < 7) week += n;
  return { today: r.d[today] ?? 0, week };
}
