/* 式の欄（.eqbox）の大きさ合わせ。どのステップの式も、.eq > .side の形の HTML で描く約束なので、ここで共通に合わせる。 */

/** 文字をこれより小さくしない（子どもが読める大きさ） */
const MIN_FS = 11;

/** 幅に合わせて文字サイズを縮める。
 *
 * ふだんは、左辺と右辺に同じ幅をわりあてる。こうすると、＝の位置がどの行でもそろう。
 * ただ、片方の辺だけが長い式（例：20x = 45x − 225 + 372 − 120 + 48）は、短い辺の側があいているのに、
 * 11px まで縮めても長い辺が入らないことがある。そのときだけ、＝を中央からずらして長い辺に幅をゆずり
 * （.uneven）、もう一度大きい文字から合わせ直す。 */
export function fitBox(box: HTMLElement): void {
  if (!box.dataset.fs) box.dataset.fs = String(parseFloat(getComputedStyle(box).fontSize));
  let fs0 = +box.dataset.fs;
  if (box.dataset.lock) fs0 = Math.min(fs0, +box.dataset.lock);
  box.classList.remove('uneven');
  box.style.fontSize = fs0 + 'px';
  /* 1つの欄に、式が何行かあることもある（連立方程式など）。どの行も同じ大きさにそろえる */
  const eqs = [...box.querySelectorAll('.eq')];
  if (!eqs.length || box.clientWidth < 60) return;
  /* どちらかの辺の中身が、辺の枠か式の欄からはみ出しているか（1px まではよい） */
  const over = (): boolean => {
    const b = box.getBoundingClientRect();
    return eqs.some((eq) =>
      /* 式の番号（①など）は、辺の外がわにある。両辺が枠いっぱいだと、番号だけが外へおし出されるので、いっしょに見る */
      (eq.querySelector(':scope>.ltag')?.getBoundingClientRect().right ?? 0) > b.right + 1 ||
      [...eq.querySelectorAll(':scope>.side')].some((sd) => {
        const k = sd.children;
        if (!k.length) return false;
        const r = sd.getBoundingClientRect(),
          a = k[0].getBoundingClientRect(),
          z = k[k.length - 1].getBoundingClientRect();
        return a.left < Math.max(r.left, b.left) - 1 || z.right > Math.min(r.right, b.right) + 1;
      }),
    );
  };
  const shrink = (): void => {
    let fs = fs0;
    box.style.fontSize = fs + 'px';
    while (over() && fs > MIN_FS) {
      fs -= 1;
      box.style.fontSize = fs + 'px';
    }
  };
  shrink();
  if (over()) {
    box.classList.add('uneven');
    shrink();
  }
}

/** 画面にある式を、すべて幅に合わせ直す（画面の回転や、文字の読みこみが終わったとき） */
export function refitAll(): void {
  document.querySelectorAll<HTMLElement>('.eqbox').forEach((b) => {
    if (b.querySelector('.eq')) fitBox(b);
  });
  refits.forEach((f) => f());
}
/** 式のほかに、幅に合わせ直すもの（図の舞台） */
const refits = new Set<() => void>();
export function onRefit(f: () => void): () => void {
  refits.add(f);
  return () => {
    refits.delete(f);
  };
}
