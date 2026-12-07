/* リンクを人に送る。スマホでは端末の共有メニュー、パソコンではリンクのコピー。 */

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* 古いブラウザや、許可のない場面：下の昔ながらの方法をためす */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export async function shareLink(data: { title: string; text: string; url: string }): Promise<ShareResult> {
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && typeof navigator.share === 'function') {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      /* 共有メニューが使えなかった：コピーに切りかえる */
    }
  }
  return (await copyText(data.url)) ? 'copied' : 'failed';
}
