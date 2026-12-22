/* 単元の一覧（カタログ）。ホーム（/）、各単元のページ、scripts/gen-pages.ts が、ここを見る。
 *
 * 単元の中身（エンジン）は読みこまない。ホームを軽く保つため、ここには名前と説明だけを書く。
 * 並びは、教科書で習う順。 */

export type Area = 'num' | 'func' | 'geo' | 'data';
export interface LevelInfo {
  name: string;
  /** 名前の下の小さな説明（例題のような短い言葉） */
  sub: string;
  /** アイコン（src/core/icons.ts）。省くと、レベルの順に 芽・棒・星・火 */
  icon?: string;
}
export interface ThemeInfo {
  /** ページのパス（/signed/）と、計測・記録の名前。公開したあとは変えない */
  id: string;
  /** 単元の名前（一覧に出す） */
  name: string;
  /** 画面の名前（〇〇STEP）。長いものは短くしてよい */
  step: string;
  grade: 1 | 2 | 3;
  area: Area;
  /** 教科書の章の名前 */
  unit: string;
  /** 一覧のカードに出す一言（30字くらいまで） */
  desc: string;
  /** 検索や、リンクを送ったときに出る説明（80字くらい） */
  about: string;
  /** さがすときの言葉（名前や説明に無いもの） */
  words: string[];
  /** 学校で習う時期の目安 */
  when: string;
  /** 先に知っておくとよい単元 */
  pre: string[];
  levels: LevelInfo[];
}

export const AREAS: Record<Area, { name: string; color: string }> = {
  num: { name: '数と式', color: '--ar-num' },
  func: { name: '関数', color: '--ar-func' },
  geo: { name: '図形', color: '--ar-geo' },
  data: { name: 'データの活用', color: '--ar-data' },
};

export const THEMES: ThemeInfo[] = [
  {
    id: 'signed',
    name: '正負の数の計算',
    step: '正負の数STEP',
    grade: 1,
    area: 'num',
    unit: '正の数・負の数',
    desc: '符号を決めて、1つの数にする',
    about: '正の数・負の数のたし算・ひき算・かけ算・わり算・累乗を、数直線と式が1手ずつ動くアニメーションで学べます。自分の式を入れても解けます。',
    words: ['プラス', 'マイナス', '加法', '減法', '乗法', '除法', '四則', '累乗', '指数', '絶対値', '符号', '数直線', '逆数'],
    when: '4〜5月',
    pre: [],
    levels: [
      { name: '加法・減法', sub: '2つの数のたし算・ひき算' },
      { name: '加減の混じった計算', sub: '項をならべて、まとめる' },
      { name: '乗法・除法・累乗', sub: '符号は、負の数の個数で' },
      { name: '四則の混じった計算', sub: '計算の順番を守る' },
    ],
  },
  {
    id: 'equation',
    name: '一次方程式',
    step: '方程式STEP',
    grade: 1,
    area: 'num',
    unit: '方程式',
    desc: '移項して、x だけにする',
    about: '一次方程式の解き方を、式が1行ずつ動くアニメーションで見て学べます。「なぜそうしていいの？」も、その場でたしかめられます。',
    words: ['方程式', '移項', '等式の性質', '解', '分配法則', '係数', '分母をはらう'],
    when: '9〜10月',
    pre: ['expression'],
    levels: [
      { name: '初級', sub: '移項・係数' },
      { name: '中級', sub: '分配法則' },
      { name: '上級', sub: '小数・分数' },
      { name: '鬼', sub: '総合' },
    ],
  },
];

export const themeOf = (id: string): ThemeInfo | undefined => THEMES.find((t) => t.id === id);
/** 1つ前・1つあとの単元（習う順） */
export function around(id: string): { prev?: ThemeInfo; next?: ThemeInfo } {
  const i = THEMES.findIndex((t) => t.id === id);
  return i < 0 ? {} : { prev: THEMES[i - 1], next: THEMES[i + 1] };
}
/** レベルの番号 → アイコンと色の名前（どの単元でも同じ） */
export const LEVEL_LOOK = [
  { icon: 'sprout', color: '--lv1', cls: 'c1' },
  { icon: 'bars', color: '--lv2', cls: 'c2' },
  { icon: 'star', color: '--lv3', cls: 'c3' },
  { icon: 'flame', color: '--lv4', cls: 'c4' },
] as const;
