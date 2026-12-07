/* 画面まわりの小さな道具（どのステップでも使う） */

/** id で要素を取る。無ければすぐ気づけるように例外にする。 */
export function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} が見つかりません`);
  return el as T;
}

export const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** 「動きを減らす」設定の端末では、アニメーションをしない */
export const RM: boolean = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 画面（.scr）を1つだけ表示する */
export function showScreen(name: string): void {
  document.querySelectorAll<HTMLElement>('.scr').forEach((s) => {
    s.hidden = s.id !== name;
  });
  window.scrollTo(0, 0);
}

let toastTimer: number | undefined;
/** 画面の下に、短いお知らせを数秒だけ出す */
export function toast(text: string, ms: number = 2800): void {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('on'), ms);
}

/** localStorage は使えない環境（プライベートブラウズなど）があるので、失敗しても止まらないようにする */
export const store = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* 保存できなくても、そのまま使える */
    }
  },
};
