/* ホーム（テーマを選ぶページ）の HTML。scripts/pages.ts がページを作るときに使う（画面では動かない）。 */
import { THEMES } from '../catalog.ts';

export const HOME_NAME = '中学数学STEP';
export const HOME_ABOUT = '中1〜中3の数学を、式と図が1手ずつ動くアニメーションで学べます。自分の問題を入力すると、その問題の解き方が見られます。';

export const homeHTML = (): string => `<div class="app"><h1>${HOME_NAME}</h1><ul>${THEMES.map((t) => `<li><a href="./${t.id}/">${t.step}</a></li>`).join('')}</ul></div>`;
