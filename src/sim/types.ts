/** 油壓迴路的資料型別：元件、油口、油管、負載。 */

export type Kind =
  | 'power' // 動力單元：馬達、泵、油箱
  | 'tank' // 另外一個回油箱接口
  | 'relief' // 溢流閥
  | 'gauge' // 壓力錶
  | 'dcv32' // 3/2 方向閥，彈簧復歸
  | 'dcv42' // 4/2 方向閥，彈簧復歸
  | 'dcv42sol' // 4/2 單電磁方向閥，彈簧復歸
  | 'dcv43' // 4/3 方向閥，手把有定位
  | 'cyl' // 雙動缸
  | 'cyl1' // 單動缸
  | 'check' // 單向閥
  | 'throttle' // 節流閥
  | 'flowctl' // 單向節流閥
  | 'pcflow' // 壓力補償調速閥
  | 'pocheck' // 液控單向閥
  | 'counterbalance' // 配衡閥（外部先導式，含單向閥旁路）
  | 'sequence' // 順序閥（內部先導式，含外洩口 T 與單向閥旁路）
  | 'reducing' // 減壓閥（常開型，內部先導感測二次側 B，含外洩口 T 與單向閥旁路）
  | 'accumulator'; // 蓄壓器（氣囊式，含手動洩壓閥）

/** 4/3 閥的中位：全閉、卸載（P 通 T）、全通、浮動（A、B 通 T） */
export type Centre = 'closed' | 'tandem' | 'open' | 'float';

/** 裝在缸行程上的極限開關標記 */
export interface CylLimitMark {
  id: string;
  /** 觸發位置（mm） */
  at: number;
  dir: 'high' | 'low';
}

export interface Comp {
  id: string;
  kind: Kind;
  /** 實習台上的位置（符號中心） */
  x: number;
  y: number;
  /** 顯示在符號旁的名稱 */
  name: string;
  centre?: Centre;
  /** 缸徑、桿徑、行程、起始位置（mm） */
  bore?: number;
  rod?: number;
  stroke?: number;
  start?: number;
  /** 缸上安裝的極限開關（用於符號繪製） */
  limits?: CylLimitMark[];
  /** 電磁線圈名稱（如 'Y1'） */
  solenoid?: string;
  /** 符號順時針轉幾度（0、90、180、270），以及要不要上下翻面（讓油口換到另一側） */
  rot?: number;
  flip?: boolean;
  /** 實習台上名稱放哪一側（不給就照元件種類決定） */
  label?: 'left' | 'right' | 'above' | 'below';
  /** 閥的通徑比例：1 是標準大小，越小壓降越大 */
  size?: number;
  /** 泵的流量（L/min） */
  flow?: number;
  /** 出廠設定：溢流閥是 bar，節流閥是開度 % */
  set?: number;
  /** 可以調的範圍 */
  range?: [number, number];
}

/** 油口，例如 'PU.P' */
export type PortRef = string;

export interface Hose {
  a: PortRef;
  b: PortRef;
}

/** 缸上的負載。force 為正表示頂著缸不讓它伸出，為負表示拉著缸往外（負向負載）。單位 N、m。 */
export interface Load {
  force: number;
  /** 靜摩擦與滑動摩擦（N） */
  friction?: number;
  /** 伸到這個位置（m）之後碰到工件，每多伸 1 m 多出 contactK 牛頓 */
  contactAt?: number;
  contactK?: number;
}

/** 電氣油壓極限開關定義 */
export interface ElectroLimit {
  id: string;
  cyl: string;
  /** 觸發位置（mm） */
  at: number;
  /** high：到達或超過 at-3mm 觸發；low：回到 at+3mm 以內觸發 */
  dir: 'high' | 'low';
}

/** 電氣油壓控制迴路設定 */
export interface ElectroConfig {
  /** latchReturn：單電磁自保持＋終點極限開關自動復歸 */
  kind: 'latchReturn';
  /** 受控的電磁方向閥 id */
  valve: string;
  /** 電磁線圈代號 */
  solenoid: string;
  /** 極限開關清單 */
  limits: ElectroLimit[];
  /** settings 鍵：0 = 未接自保持，1 = K1 NO 自保持並聯 START */
  latchKey: string;
  /** settings 鍵：0 = 未接 LS2，1 = NC 常閉串聯斷開（正確），2 = NO 常開（誤接） */
  limitKey: string;
}

export interface Circuit {
  comps: Comp[];
  hoses: Hose[];
  /** 學生調過的設定值，以元件 id 為鍵 */
  settings: Record<string, number>;
  loads: Record<string, Load>;
  /** 選用的 24V DC 電氣控制迴路設定 */
  electro?: ElectroConfig;
}

export const BAR = 1e5;
/** 1 L/min 換成 m³/s */
export const LPM = 1 / 60000;

/** 每一種元件有哪些油口（順序固定，模擬與畫面都照這個順序） */
export const PORTS: Record<Kind, readonly string[]> = {
  power: ['P', 'T'],
  tank: ['T'],
  relief: ['P', 'T'],
  gauge: ['P'],
  dcv32: ['P', 'T', 'A'],
  dcv42: ['P', 'T', 'A', 'B'],
  dcv42sol: ['P', 'T', 'A', 'B'],
  dcv43: ['P', 'T', 'A', 'B'],
  cyl: ['A', 'B'],
  cyl1: ['A'],
  check: ['A', 'B'],
  throttle: ['A', 'B'],
  flowctl: ['A', 'B'],
  pcflow: ['A', 'B'],
  pocheck: ['A', 'B', 'X'],
  counterbalance: ['A', 'B', 'X'],
  sequence: ['A', 'B', 'T'],
  reducing: ['A', 'B', 'T'],
  accumulator: ['P', 'T'],
};

export const ref = (comp: string, port: string): PortRef => `${comp}.${port}`;
export const split = (r: PortRef): [string, string] => {
  const i = r.lastIndexOf('.');
  return [r.slice(0, i), r.slice(i + 1)];
};
/** 兩條油管是不是同一條（不分方向） */
export const sameHose = (h: Hose, a: PortRef, b: PortRef) => (h.a === a && h.b === b) || (h.a === b && h.b === a);
