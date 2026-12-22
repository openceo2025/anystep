/* 「習う時期の目安」の文字を読む（「9〜10月」→ 9月と10月）。「いまごろ」の印に使う。 */
export function monthsOf(when: string): number[] {
  const m = /(\d+)(?:〜(\d+))?月/.exec(when);
  if (!m) return [];
  const a = Number(m[1]),
    b = Number(m[2] ?? m[1]);
  const out: number[] = [];
  /* 12〜1月のように、年をまたぐことがある */
  for (let i = a; ; i = (i % 12) + 1) {
    out.push(i);
    if (i === b || out.length > 11) return out;
  }
}
