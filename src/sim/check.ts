/** 自動檢查：照腳本操作迴路，量出每一段的壓力、位置與速度，再交給題目判斷。 */
import { BAR, type Circuit, type PortRef } from './types';
import { Sim, type Fault } from './sim';

export interface Act {
  pump?: boolean;
  /** 方向閥手把 */
  cmd?: Record<string, number>;
  /** 調整設定值 */
  set?: Record<string, number>;
  /** 電氣油壓按鈕輸入（PB1 啟動、PB2 停止） */
  pb?: { start?: boolean; stop?: boolean };
}

export interface PortStat {
  end: number;
  max: number;
  min: number;
  avg: number;
}
export interface CylStat {
  /** 這一段開始與結束的位置（mm） */
  from: number;
  to: number;
  /** 這一段到達的最大與最小位置（mm） */
  max: number;
  min: number;
  /** 有在動的時候的速度（mm/s，取中位數，不受剛起步那一下影響），伸出為正；整段沒動就是 0 */
  speed: number;
  /** 這一段裡動了多久（秒） */
  moving: number;
  /** 有沒有發生氣穴 */
  cav: boolean;
}

/** 一段動作量到的東西 */
export interface Seg {
  seconds: number;
  fault: Fault | null;
  /** 油口的壓力（bar） */
  p(port: PortRef): PortStat;
  cyl(id: string): CylStat;
  /** 溢流閥平均把多少功率變成熱（kW） */
  heat: number;
  /** 這一段結束時的迴路，可以直接讀值 */
  sim: Sim;
}

export interface Finding {
  ok: boolean;
  text: string;
}

export interface Step {
  /** 這一段在做什麼，顯示在檢查結果裡 */
  name: string;
  act?: Act;
  /** 跑幾秒 */
  run: number;
  expect?: (m: Seg) => Finding[];
}

export interface StepResult {
  name: string;
  findings: Finding[];
  ok: boolean;
}

const SAMPLE = 1e-3;

export function apply(sim: Sim, act?: Act) {
  if (!act) return;
  if (act.set) for (const [id, v] of Object.entries(act.set)) sim.set(id, v);
  if (act.cmd) for (const [id, v] of Object.entries(act.cmd)) sim.setCmd(id, v);
  if (act.pb) {
    if (act.pb.stop !== undefined) sim.setPbStop(act.pb.stop);
    if (act.pb.start !== undefined) sim.setPbStart(act.pb.start);
  }
  if (act.pump !== undefined) sim.setPump(act.pump);
}

/** 跑一段並量測 */
export function measure(sim: Sim, seconds: number): Seg {
  const p = sim.pressures();
  const n = p.length;
  const max = new Float64Array(n).fill(-Infinity);
  const min = new Float64Array(n).fill(Infinity);
  const sum = new Float64Array(n);
  const ids = sim.cylinders();
  const from = ids.map((id) => sim.mm(id));
  const cMax = ids.map((id) => sim.mm(id));
  const cMin = ids.map((id) => sim.mm(id));
  const speeds: number[][] = ids.map(() => []);
  const moving = ids.map(() => 0);
  const cav = ids.map(() => false);
  let heat = 0;
  const samples = Math.max(1, Math.round(seconds / SAMPLE));
  for (let k = 0; k < samples; k++) {
    sim.step(SAMPLE);
    for (let i = 0; i < n; i++) {
      const v = p[i];
      if (v > max[i]) max[i] = v;
      if (v < min[i]) min[i] = v;
      sum[i] += v;
    }
    ids.forEach((id, j) => {
      const pos = sim.mm(id);
      if (pos > cMax[j]) cMax[j] = pos;
      if (pos < cMin[j]) cMin[j] = pos;
      const v = sim.mmps(id);
      if (Math.abs(v) > 2) {
        speeds[j].push(v);
        moving[j] += SAMPLE;
      }
      if (!cav[j] && (sim.cavitated(`${id}.A`, SAMPLE * 2) || sim.cavitated(`${id}.B`, SAMPLE * 2))) cav[j] = true;
    });
    heat += sim.heatKw();
  }
  return {
    seconds,
    fault: sim.fault,
    heat: heat / samples,
    sim,
    p(port) {
      const i = sim.nodeOf(port);
      if (i < 0) return { end: 0, max: 0, min: 0, avg: 0 };
      return { end: p[i] / BAR, max: max[i] / BAR, min: min[i] / BAR, avg: sum[i] / samples / BAR };
    },
    cyl(id) {
      const j = ids.indexOf(id);
      if (j < 0) return { from: 0, to: 0, max: 0, min: 0, speed: 0, moving: 0, cav: false };
      const sorted = [...speeds[j]].sort((a, b) => a - b);
      const speed = sorted.length ? sorted[sorted.length >> 1] : 0;
      return { from: from[j], to: sim.mm(id), max: cMax[j], min: cMin[j], speed, moving: moving[j], cav: cav[j] };
    },
  };
}

/** 從頭跑完整份腳本。faultText 是超壓跳脫時要顯示的說明。 */
export function runScript(circuit: Circuit, steps: Step[], faultText: (f: Fault) => string): StepResult[] {
  const sim = new Sim(circuit);
  const out: StepResult[] = [];
  for (const step of steps) {
    apply(sim, step.act);
    const seg = measure(sim, step.run);
    const findings = step.expect?.(seg) ?? [];
    if (seg.fault && !out.some((r) => r.findings.some((f) => f.text === faultText(seg.fault!))))
      findings.unshift({ ok: false, text: faultText(seg.fault) });
    out.push({ name: step.name, findings, ok: findings.every((f) => f.ok) });
  }
  return out;
}

export const passed = (results: StepResult[]) => results.length > 0 && results.every((r) => r.ok);
