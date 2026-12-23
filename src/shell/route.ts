/* どの画面を出すかを、URL（? より後ろ）と行き来する。画面には依存しない。どのステップでも同じ形。
 *
 *   （なし）          ホーム（レベルをえらぶ）
 *   ?s=input          問題を入力
 *   ?s=input&k=型      その型の欄をひらいて、上の形に置きかえる（ホームの「問題の型」から来たとき）
 *   ?q=コード          その問題を解く（入力した問題）
 *   ?q=コード&lv=2     その問題を解く（レベル2として出題された問題）
 *   ?lv=2             レベル2の問題を1問つくって、上の形に置きかえる
 *   …&m=t             「やってみる」で開く（次の1手を自分でえらぶ）
 *   …&m=p             「紙で解く」で開く（ノートに解いて、答え合わせをする）。m が無ければ「見て学ぶ」
 *   ?s=points         まとめ（要点）
 *   ?s=print          プリントをつくる
 *
 * 問題そのものが URL に入るので、リンクを送れば同じ問題・同じ途中式が開く。
 * lv は 1 〜 maxLv（ステップのレベルの数）。0 は「入力した問題」。 */

/** 学び方のうち、「見て学ぶ」いがい：try やってみる、paper 紙で解く */
export type How = 'try' | 'paper';
export type Route =
  | { name: 'home' }
  | { name: 'input'; k?: string }
  | { name: 'points' }
  | { name: 'print' }
  | { name: 'solve'; code: string; lv: number; how?: How }
  | { name: 'level'; lv: number; how?: How };
export type RouteName = Route['name'];

export function parseRoute(search: string, maxLv: number): Route {
  const q = new URLSearchParams(search);
  const code = q.get('q'),
    lvRaw = q.get('lv') ?? '';
  /* 1桁の数で、1 〜 maxLv のものだけ（'2x' や '02' は使わない） */
  const lv = /^[1-9]$/.test(lvRaw) && Number(lvRaw) <= maxLv ? Number(lvRaw) : 0;
  const m = q.get('m');
  const mode: { how?: How } = m === 't' ? { how: 'try' } : m === 'p' ? { how: 'paper' } : {};
  if (code) return { name: 'solve', code, lv, ...mode };
  if (lv) return { name: 'level', lv, ...mode };
  const k = q.get('k') ?? '';
  if (q.get('s') === 'input') return { name: 'input', ...(/^[a-z][a-z0-9]{0,19}$/i.test(k) ? { k } : {}) };
  if (q.get('s') === 'points') return { name: 'points' };
  if (q.get('s') === 'print') return { name: 'print' };
  return { name: 'home' };
}

const howQuery = (h: How | undefined): string => (h === 'try' ? '&m=t' : h === 'paper' ? '&m=p' : '');
/** その画面を表す「?…」の部分（ホームは空文字） */
export function routeQuery(r: Route): string {
  switch (r.name) {
    case 'home':
      return '';
    case 'input':
      return '?s=input' + (r.k ? '&k=' + r.k : '');
    case 'points':
      return '?s=points';
    case 'print':
      return '?s=print';
    case 'level':
      return '?lv=' + r.lv + howQuery(r.how);
    case 'solve':
      return '?q=' + encodeURIComponent(r.code) + (r.lv ? '&lv=' + r.lv : '') + howQuery(r.how);
  }
}

export function sameRoute(a: Route | null, b: Route): boolean {
  if (!a || a.name !== b.name) return false;
  if (a.name === 'solve' && b.name === 'solve') return a.code === b.code && a.lv === b.lv && a.how === b.how;
  if (a.name === 'level' && b.name === 'level') return a.lv === b.lv && a.how === b.how;
  if (a.name === 'input' && b.name === 'input') return a.k === b.k;
  return true;
}
