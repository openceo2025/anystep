/* 途中式を順に組み立てる道具。画面には依存しない。
 *
 *   const b = steps();
 *   b.start([ctr('(-3)+(+5)')], { label: '…', desc: '…', goal: '…', fig });
 *   b.add([calc('+(5-3)')], { label, goal, desc, why, quiz, fig });       // まとまり1つ＝1手
 *   b.group({ label, goal, desc, quiz });                                 // いくつかの手を1まとまりに
 *   b.step([…], { label, desc, why });
 *   b.step([…], { label, desc, why });
 *   return b.done({ answer: '$2$', check: '…' });
 *
 * 前の行と同じ部品には、自動で同じ id がつき（linkM）、画面ではその部品がすべって動く。
 * まとまって1つになった所（8−14 → −6 など）も、自動で見つけて「まとまる動き」にする。 */
import { tidy, tidyTween, type Scene } from '../figure/scene.ts';
import type { Hint } from '../core/step.ts';
import { leafIds, linkM, richText, type M } from '../math/m.ts';
import { cloneLine, partsOf, type Line } from './line.ts';
import type { KitGroup, KitSolution, KitState, Quiz, Why } from './theme.ts';

export interface StepOpt {
  /** 「こまかく」の行の名前。まとまりに手が1つだけなら、まとまりの名前を使うので省ける */
  label?: string;
  desc?: string;
  why?: Why;
  /** この手のあとの図。省くと、前の図のまま */
  fig?: Scene;
  /** 前の図からの動きを自分で書くとき */
  tween?: (t: number) => Scene;
  ms?: number;
  /** ＝の上をこえて動く部品の id（移項：符号が変わる） */
  over?: string[];
  /** ＝の下をくぐって動く部品の id（係数でわる） */
  under?: string[];
  /** その場で浮いて、符号がひっくり返る部品の id（項の札 &x@id{…} など） */
  flip?: string[];
  /** まとまる部品を自分で決めるとき（できあがる id → もとの id） */
  merge?: Record<string, string[]>;
  /** 両辺の上に出す目印（「×6」など） */
  badge?: string;
  /** 前の行とつなげずに、新しい行として出す（前の行と関係のない式のとき） */
  fresh?: boolean;
  /** 動きの途中だけの状態（行にはしない） */
  mid?: boolean;
}
export interface StartOpt extends StepOpt {
  goal?: string;
}
export type GroupOpt = Omit<KitGroup, 'quiz'> & { quiz?: Quiz | Quiz[] };
export type AddOpt = GroupOpt & StepOpt;

const tidyWhy = (w: Why): Why => ({ ...w, blocks: w.blocks.map((b) => ('fig' in b && b.fig ? { ...b, fig: tidy(b.fig) } : 'play' in b && b.play ? { ...b, play: b.play.map(tidy) } : b)) });

export class Builder {
  private readonly S: KitState[] = [];
  private readonly G: KitGroup[] = [];
  /** つなげる相手：最後に出した式 */
  private last: M[] = [];
  private fig: Scene | undefined;

  /** はじめの行（問題の式・問題の図） */
  start(lines: Line | Line[], o: StartOpt = {}): this {
    if (this.S.length) throw new Error('start は最初に1回だけ');
    this.G.push({ label: o.label ?? '問題の式', goal: o.goal ?? '', desc: o.desc ?? '' });
    this.push(lines, { ...o, label: o.label ?? '問題の式' });
    return this;
  }
  /** 手のまとまりを始める（「ふつう」では、ここから次の group までが1行になる） */
  group(o: GroupOpt): this {
    if (!this.S.length) throw new Error('先に start を呼ぶ');
    const { quiz, ...g } = o;
    this.G.push({ label: g.label, goal: g.goal, desc: g.desc, ...(quiz ? { quiz: Array.isArray(quiz) ? quiz : [quiz] } : {}) });
    return this;
  }
  step(lines: Line | Line[], o: StepOpt = {}): this {
    if (this.G.length < 2) throw new Error('step の前に group を呼ぶ');
    this.push(lines, o);
    return this;
  }
  /** 手が1つだけのまとまり（group と step をいっぺんに） */
  add(lines: Line | Line[], o: AddOpt): this {
    const { label, goal, desc, quiz, ...rest } = o;
    this.group({ label, goal, desc, quiz });
    this.push(lines, { ...rest, label, desc });
    return this;
  }
  /** いまのまとまりに、やってみるの問いをつける（次の行を作ってから、問いを決めたいときに） */
  ask(q: Quiz | Quiz[] | null | undefined): this {
    const list = !q ? [] : Array.isArray(q) ? q : [q];
    if (list.length) this.G[this.G.length - 1].quiz = list;
    return this;
  }
  /** やってみるの問いが、もう1つでもついているか */
  get asked(): boolean {
    return this.G.some((g) => !!g.quiz?.length);
  }
  done(o: Omit<KitSolution, 'S' | 'G'>): KitSolution {
    /* めずらしい数で図の文字が重なったときは、ここで少しずらす（だいじょうぶな図は、そのまま） */
    const S = this.S.map((x) => ({
      ...x,
      ...(x.fig ? { fig: tidy(x.fig) } : {}),
      ...(x.fig && x.tween ? { tween: tidyTween(x.tween, x.fig) } : {}),
      ...(x.why ? { why: tidyWhy(x.why) } : {}),
    }));
    return { S, G: this.G, ...o };
  }
  /** いまの図（図を少しだけ変えたいときに） */
  get figure(): Scene | undefined {
    return this.fig;
  }

  private push(src: Line | Line[], o: StepOpt): void {
    const g = this.G.length - 1;
    const lines = (Array.isArray(src) ? src : [src]).map(cloneLine);
    const next = lines.flatMap(partsOf);
    const hint: Hint = {};
    if (next.length) {
      const prev = o.fresh ? null : this.last;
      const auto = linkM(prev, next);
      const merges = { ...(o.merge ?? auto) };
      if (Object.keys(merges).length) hint.merges = merges;
      const ids = new Set(leafIds(next));
      const paths: NonNullable<Hint['paths']> = {};
      for (const id of o.over ?? []) paths[id] = 'over';
      for (const id of o.under ?? []) paths[id] = 'under';
      for (const id of o.flip ?? []) paths[id] = 'flip';
      for (const id of Object.keys(paths)) if (!ids.has(id)) throw new Error(`over / under / flip の id が、その行に無い：${id}`);
      if (Object.keys(paths).length) hint.paths = paths;
      this.last = next;
    }
    if (o.badge) hint.badge = o.badge;
    if (o.fig) this.fig = o.fig;
    const G = this.G[g];
    this.S.push({
      g,
      label: o.label ?? G.label,
      desc: o.desc ?? G.desc,
      hint,
      ...(o.mid ? { mid: true } : {}),
      lines,
      ...(this.fig ? { fig: this.fig } : {}),
      ...(o.tween ? { tween: o.tween } : {}),
      ...(o.ms ? { ms: o.ms } : {}),
      ...(o.why ? { why: o.why } : {}),
    });
  }
}
export const steps = (): Builder => new Builder();

export type Ng = [a: string, why: string];
/** やってみるの問いを作る。まちがいの候補から、正解と同じもの・かぶるもの・null を除いて、はじめの3つを使う。
 *  1つも残らなければ、問いは出さない（[]）。候補は「子どもがやりがちなもの」から順にならべる。
 *  same を渡すと、「見た目はちがうが値が同じ」ものも、正解と同じとみなして除ける。
 *  dup を渡すと、まちがいどうしで値が同じものも、あとのほうを除く。 */
export function choose(q: string, ok: string, ng: readonly (Ng | null | undefined | false)[], good?: string, same: (a: string, b: string) => boolean = () => false, dup: (a: string, b: string) => boolean = () => false): Quiz[] {
  const seen = new Set([richText(ok)]);
  const out: Quiz['ng'] = [];
  for (const c of ng) {
    if (!c || out.length >= 3) continue;
    const t = richText(c[0]);
    if (seen.has(t) || same(c[0], ok) || out.some((n) => dup(c[0], n.a))) continue;
    seen.add(t);
    out.push({ a: c[0], why: c[1] });
  }
  return out.length ? [{ q, ok, ng: out, ...(good ? { good } : {}) }] : [];
}

/** ものを数えることば：9 までは「3つ」、10 からと、整数でない数は「12個」。「つ分」のように、うしろにことばを続けてよい */
export const tsu = (n: number | string): string => (/^[1-9]$/.test(String(n)) ? `${n}つ` : `${n}個`);
/** 「なぜ？」を短く書く */
export const why = (title: string, rule: string, blocks: Why['blocks'] = [], warn?: string): Why => ({ title, rule, blocks, ...(warn ? { warn } : {}) });
/** やってみるの問いを短く書く。ng は [まちがいの選択肢, 一言] のならび */
export const quiz = (q: string, ok: string, ng: [string, string][], good?: string): Quiz => ({ q, ok, ng: ng.map(([a, w]) => ({ a, why: w })), ...(good ? { good } : {}) });
