import { tr } from '../i18n';
import type { Finding, Step } from '../sim/check';
import { P_TRIP, type Fault } from '../sim/sim';
import { BAR, type Comp, type Hose, type Load, type PortRef } from '../sim/types';

export type UnitId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
export type RigKind = 'unit' | 'lift' | 'slide' | 'ram' | 'clampDrill';

/** 分步引導要看的東西 */
export interface GuideCtx {
  /** 兩個油口有沒有被油管接在一起 */
  joined(a: PortRef, b: PortRef): boolean;
  /** 元件目前的設定值 */
  setting(id: string): number;
  pumpOn: boolean;
  /** 自動檢查通過了沒 */
  passed: boolean;
}

export interface GuideStep {
  text: string;
  /** 為什麼要這樣做 */
  why?: string;
  /** 這一步要用到的油口，會在實習台上標出來 */
  focus?: PortRef[];
  done(c: GuideCtx): boolean;
}

export interface Lever {
  /** 手把推過去（+1）與拉回來（-1）各代表什麼動作 */
  plus: string;
  minus?: string;
}

export interface Exercise {
  id: string;
  unit: UnitId;
  title: string;
  /** 題庫卡片上的一句話 */
  brief: string;
  /** 情境說明 */
  story: string;
  /** 要做到的事 */
  goals: string[];
  /** 這一題學到的觀念 */
  notes: string[];
  /** 實習台的寬高 */
  size: [number, number];
  comps: Comp[];
  /** 已經接好、不能拆的油管 */
  fixed: Hose[];
  loads: Record<string, Load>;
  rig: { kind: RigKind; cyl?: string; cyl2?: string; variant?: string };
  /** 可以扳的閥 */
  levers: Record<string, Lever>;
  /** 可以調的元件 */
  knobs: string[];
  /** 自動檢查的腳本；每次檢查都重新產生 */
  steps: () => Step[];
  solution: { hoses: Hose[]; settings: Record<string, number> };
  guide: GuideStep[];
}

export const h = (a: PortRef, b: PortRef): Hose => ({ a, b });
export const need = (ok: boolean, good: string, bad: string): Finding => ({ ok, text: ok ? good : bad });
export const note = (text: string): Finding => ({ ok: true, text });
export const f0 = (v: number) => (Math.abs(v) < 0.5 ? '0' : v.toFixed(0));
export const f1 = (v: number) => v.toFixed(1);

export const faultText = (_f: Fault) =>
  tr('動力單元超壓跳脫：壓力衝過 {0} bar。泵送出的油沒有出路。泵的出口要接溢流閥，溢流閥的 T 要接回油箱。', P_TRIP / BAR);

/** 泵、溢流閥、壓力錶三樣：幾乎每一題都有 */
export const PU = (x: number, y: number): Comp => ({ id: 'PU', kind: 'power', x, y, name: tr('動力單元'), flow: 4 });
export const RV = (x: number, y: number, set: number): Comp => ({ id: 'RV', kind: 'relief', x, y, name: tr('溢流閥'), set, range: [10, 150] });
export const G1 = (x: number, y: number): Comp => ({ id: 'G1', kind: 'gauge', x, y, name: tr('壓力錶') });
export const TK = (x: number, y: number): Comp => ({ id: 'TK', kind: 'tank', x, y, name: tr('油箱') });
/** 溢流閥回到自己的油箱符號、壓力錶接在溢流閥進口：管路最短的畫法 */
export const SUPPLY_T: Hose[] = [h('PU.P', 'RV.P'), h('RV.T', 'TK.T'), h('G1.P', 'RV.P')];
export const SUPPLY: Hose[] = [h('PU.P', 'RV.P'), h('RV.T', 'PU.T'), h('G1.P', 'PU.P')];
/** 方向閥的進油與回油 */
export const FEED: Hose[] = [h('PU.P', 'V1.P'), h('V1.T', 'PU.T')];
export const CB = (x: number, y: number, set = 55, opt?: { rot?: number; flip?: boolean; label?: 'left' | 'right' | 'above' | 'below' }): Comp => ({
  id: 'CB',
  kind: 'counterbalance',
  x,
  y,
  name: tr('配衡閥'),
  set,
  range: [20, 100],
  ...opt,
});
export const SEQ = (x: number, y: number, set = 35, opt?: { rot?: number; flip?: boolean; label?: 'left' | 'right' | 'above' | 'below' }): Comp => ({
  id: 'SEQ',
  kind: 'sequence',
  x,
  y,
  name: tr('順序閥'),
  set,
  range: [15, 80],
  ...opt,
});
export const PR = (x: number, y: number, set = 25, opt?: { rot?: number; flip?: boolean; label?: 'left' | 'right' | 'above' | 'below' }): Comp => ({
  id: 'PR',
  kind: 'reducing',
  x,
  y,
  name: tr('減壓閥'),
  set,
  range: [10, 50],
  ...opt,
});
export const ACC = (x: number, y: number, set = 0, opt?: { rot?: number; flip?: boolean; label?: 'left' | 'right' | 'above' | 'below' }): Comp => ({
  id: 'ACC',
  kind: 'accumulator',
  x,
  y,
  name: tr('蓄壓器洩壓閥'),
  flow: 1.0,
  set,
  range: [0, 100],
  ...opt,
});
export const CK = (x: number, y: number, opt?: { rot?: number; flip?: boolean; label?: 'left' | 'right' | 'above' | 'below' }): Comp => ({
  id: 'CK',
  kind: 'check',
  x,
  y,
  name: tr('單向閥'),
  ...opt,
});
export const DSOL = (x: number, y: number, coil: 'single' | 'double' = 'single', opt?: { id?: string; name?: string; label?: 'left' | 'right' | 'above' | 'below' }): Comp => ({
  id: opt?.id ?? 'V1',
  kind: 'dcv42sol',
  x,
  y,
  coil,
  name: opt?.name ?? (coil === 'double' ? tr('4/2 雙電磁閥') : tr('4/2 單電磁閥')),
  label: opt?.label,
});
export const RELAY = (x: number, y: number, set = 0, opt?: { id?: string; name?: string; relayMode?: 'latch' | 'recip' | 'seq2' }): Comp => ({
  id: opt?.id ?? 'K1',
  kind: 'relay',
  x,
  y,
  name: opt?.name ?? tr('K1 自保持繼電器'),
  relayMode: opt?.relayMode ?? 'latch',
  set,
  range: [0, 1],
  label: 'below',
});
export const LS = (x: number, y: number, stroke = 180, set = 0, opt?: { id?: string; name?: string }): Comp => ({
  id: opt?.id ?? 'LS1',
  kind: 'limit',
  x,
  y,
  stroke,
  name: opt?.name ?? tr('極限開關 LS1'),
  set,
  range: [0, 1],
  label: 'above',
});
