/** 把題目與學生的接法組成迴路，並執行自動檢查。 */
import { runScript, type StepResult } from '../sim/check';
import { joiner } from '../sim/net';
import type { Circuit, Hose } from '../sim/types';
import { faultText, type Exercise, type GuideCtx } from './types';

/** 學生在一題裡做的事：接了哪些油管、調了哪些設定 */
export interface Work {
  hoses: Hose[];
  settings: Record<string, number>;
}

export const emptyWork = (): Work => ({ hoses: [], settings: {} });

export const circuitFor = (ex: Exercise, work: Work): Circuit => ({
  comps: ex.comps,
  hoses: [...ex.fixed, ...work.hoses],
  settings: work.settings,
  loads: ex.loads,
  electro: ex.electro,
});

export const check = (ex: Exercise, work: Work): StepResult[] => runScript(circuitFor(ex, work), ex.steps(), faultText);

/** 元件目前的設定值：學生調過就用學生的，否則是出廠值 */
export const settingOf = (ex: Exercise, work: Work, id: string): number => work.settings[id] ?? ex.comps.find((c) => c.id === id)?.set ?? 0;

export const guideCtx = (ex: Exercise, work: Work, pumpOn: boolean, passed: boolean): GuideCtx => ({
  joined: joiner(
    [...ex.fixed, ...work.hoses],
    ex.comps.filter((c) => c.kind === 'power' || c.kind === 'tank').map((c) => `${c.id}.T`)
  ),
  setting: (id) => settingOf(ex, work, id),
  pumpOn,
  passed,
});

/** 分步引導目前走到第幾步（前面每一步都完成才算） */
export function guideAt(ex: Exercise, ctx: GuideCtx): number {
  let i = 0;
  while (i < ex.guide.length && ex.guide[i].done(ctx)) i++;
  return i;
}
