/* ビルドのときに scripts/pages.ts が作るモジュール */
declare module 'virtual:kinds' {
  export const KINDS: import('./home/kinds.ts').KindIndex;
}
