/* どの画面を出すかを、URL（? より後ろ）と行き来する。画面には依存しない。
 *
 *   （なし）          ホーム（レベルをえらぶ）
 *   ?s=input          問題を入力
 *   ?q=コード          その式を解く（入力した問題）
 *   ?q=コード&lv=2     その式を解く（中級として出題された問題）
 *   ?lv=2             中級の問題を1問つくって、上の形に置きかえる
 *
 * 式そのものが URL に入るので、リンクを送れば同じ問題・同じ途中式が開く。 */
import type { Level } from './generate.ts';

export type Route = { name: 'home' } | { name: 'input' } | { name: 'solve'; code: string; lv: 0 | Level } | { name: 'level'; lv: Level };
export type RouteName = Route['name'];

export function parseRoute(search: string): Route {
  const q = new URLSearchParams(search);
  const code = q.get('q'),
    lvRaw = q.get('lv') ?? '';
  const lv = (/^[1-4]$/.test(lvRaw) ? Number(lvRaw) : 0) as 0 | Level;
  if (code) return { name: 'solve', code, lv };
  if (lv) return { name: 'level', lv };
  if (q.get('s') === 'input') return { name: 'input' };
  return { name: 'home' };
}

/** その画面を表す「?…」の部分（ホームは空文字） */
export function routeQuery(r: Route): string {
  switch (r.name) {
    case 'home':
      return '';
    case 'input':
      return '?s=input';
    case 'level':
      return '?lv=' + r.lv;
    case 'solve':
      return '?q=' + encodeURIComponent(r.code) + (r.lv ? '&lv=' + r.lv : '');
  }
}

export function sameRoute(a: Route | null, b: Route): boolean {
  if (!a || a.name !== b.name) return false;
  if (a.name === 'solve' && b.name === 'solve') return a.code === b.code && a.lv === b.lv;
  if (a.name === 'level' && b.name === 'level') return a.lv === b.lv;
  return true;
}
