/**
 * 油壓迴路模擬。
 *
 * 每一組接在一起的油口是一個「節點」，節點裡的油有一點點可壓縮：流進來的比流出去的多，壓力就上升。
 * 每個元件依兩端的壓力算出流量（節流口、溢流閥、單向閥），缸依兩側壓力與負載算出速度。
 * 沒插油管的油口是封閉的（實習台的快速接頭拔開就自動封住）。
 *
 * 這是教學用的簡化模型：不算油溫、管路慣性與閥的動態細節，數值只用來說明原理。
 */
import { BAR, LPM, PORTS, ref, type Centre, type Circuit, type Comp, type Hose, type Load, type PortRef } from './types';

/** 計算的時間間隔（秒） */
export const H = 1e-4;
/** 每個油口附近的油與軟管的柔度（m³/Pa） */
const C_PORT = 1e-13;
/** 缸的油室多出來的柔度 */
const C_CHAMBER = 1e-13;
/** 壓力最低只能到接近真空：再低油就會拉出氣泡（氣穴） */
const P_MIN = -0.9 * BAR;
const CAV_MIN = 1e-6;
/** 動力單元的保護壓力：超過就跳脫 */
export const P_TRIP = 210 * BAR;
/** 壓差小於這個值時，節流口的流量改成和壓差成正比（層流），計算才穩定 */
const DP_LAM = 0.2 * BAR;

/** 各元件的大小。流量係數 K：Q = K·√Δp（m³/s、Pa） */
const K_DCV = 6e-7;
const K_THROTTLE = 1.5e-7;
const K_PCFLOW = 9.1e-8;
const DP_COMP = 4 * BAR;
const K_POCHECK = 2e-7;
/** 溢流閥、單向閥打開後，每多 1 Pa 多流多少 */
const G_RELIEF = 1e-9;
const G_CB = 1.2e-9;
const G_SEQ = 1.2e-9;
const G_CHECK = 5e-10;
const G_ACC = 2e-8;
/** 方向閥滑軸的內漏（每個相鄰油口之間） */
const G_LEAK = 3e-14;
/** 泵的內漏：壓力越高，送出的油越少 */
const G_PUMP = 2e-13;
/** 單向閥的開啟壓力 */
const P_CRACK = 0.5 * BAR;
/** 液控單向閥：先導面積是閥座的幾倍 */
const PILOT_RATIO = 3;
/** 配衡閥：外部先導面積與主閥座之先導比（3:1） */
const PILOT_RATIO_CB = 3;
/** 缸的黏性阻力（N·s/m）與油封摩擦（N） */
const B_CYL = 2000;
const F_SEAL = 40;
/** 滑軸從中位走到底要多久（秒） */
const T_SPOOL = 0.06;

export const DEFAULTS = { flow: 4, bore: 32, rod: 20, stroke: 200 };

export interface Fault {
  /** 超壓的節點上有哪些油口 */
  ports: PortRef[];
  bar: number;
}

interface El {
  c: Comp;
  /** 各油口所在的節點 */
  n: number[];
  /** 滑軸位置 -1…1、指令 */
  s: number;
  cmd: number;
  /** 缸：位置（m）、速度（m/s）、面積（m²）、行程（m） */
  x: number;
  v: number;
  A: number;
  a: number;
  L: number;
  load: Load;
  /** 目前通過的流量（m³/s），依元件不同代表主要流向 */
  q: number;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

export class Sim {
  t = 0;
  pumpOn = false;
  fault: Fault | null = null;
  readonly settings: Record<string, number>;
  private readonly els: El[] = [];
  private readonly byId = new Map<string, El>();
  /** 油口 → 節點 */
  private readonly node = new Map<PortRef, number>();
  private readonly portList: PortRef[] = [];
  private nNodes = 0;
  private p!: Float64Array;
  private Q!: Float64Array;
  private G!: Float64Array;
  private C!: Float64Array;
  private fixed!: Uint8Array;
  /** 氣穴留下的空洞體積，要先補滿壓力才會上升 */
  private hollow!: Float64Array;
  private cavAt!: Float64Array;
  /** 每個油口流進節點的流量（m³/s） */
  private portQ = new Map<PortRef, number>();
  private readonly hoses: Hose[];
  /** 每條油管的流量怎麼由油口流量加總而來 */
  private hosePlan: { sign: number; ports: PortRef[] }[] = [];
  /** 電氣油壓控制狀態（PB1/PB2 按鈕、K1 繼電器、Y1~Y4 線圈、LS1~LS4 極限開關、步驟與循環次數） */
  pb1 = false;
  pb2 = false;
  k1 = false;
  y1 = false;
  y2 = false;
  y3 = false;
  y4 = false;
  lsActive = false;
  ls2Active = false;
  ls3Active = false;
  ls4Active = false;
  lsTripped = false;
  cycles = 0;
  seqStep = 0;
  signalConflict = false;
  private cycleArmed = false;
  private pb1PulseUntil = -1;
  private readonly hasRelay: boolean;
  private readonly recip: boolean;
  private readonly seq2: boolean;
  private readonly hasLimit: boolean;
  private readonly hasLimit2: boolean;
  private readonly hasLimit3: boolean;
  private readonly hasLimit4: boolean;
  private readonly limitPos: number;
  private readonly limit2Pos: number;
  private readonly limit3Pos: number;
  private readonly limit4Pos: number;
  private readonly solValveId: string | null;
  private readonly solValve2Id: string | null;
  private readonly electroCylId: string | null;
  private readonly electroCyl2Id: string | null;

  constructor(circuit: Circuit, carry?: Sim) {
    this.hoses = circuit.hoses;
    this.settings = { ...circuit.settings };
    // 油口編號，再把油管兩端併成同一個節點
    const parent: number[] = [];
    const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const index = new Map<PortRef, number>();
    for (const c of circuit.comps)
      for (const port of PORTS[c.kind]) {
        index.set(ref(c.id, port), parent.length);
        this.portList.push(ref(c.id, port));
        parent.push(parent.length);
      }
    for (const h of circuit.hoses) {
      const a = index.get(h.a);
      const b = index.get(h.b);
      if (a === undefined || b === undefined) continue;
      parent[find(a)] = find(b);
    }
    const dense = new Map<number, number>();
    for (const [r, i] of index) {
      const root = find(i);
      if (!dense.has(root)) dense.set(root, dense.size);
      this.node.set(r, dense.get(root)!);
    }
    const n = (this.nNodes = dense.size);
    this.p = new Float64Array(n);
    this.Q = new Float64Array(n);
    this.G = new Float64Array(n);
    this.C = new Float64Array(n);
    this.fixed = new Uint8Array(n);
    this.hollow = new Float64Array(n);
    this.cavAt = new Float64Array(n).fill(-1);
    for (const r of this.portList) this.C[this.node.get(r)!] += C_PORT;

    const relayComp = circuit.comps.find((c) => c.kind === 'relay');
    const limitComp = circuit.comps.find((c) => c.kind === 'limit' && c.id === 'LS1') ?? circuit.comps.find((c) => c.kind === 'limit');
    const limit2Comp = circuit.comps.find((c) => c.kind === 'limit' && c.id === 'LS2');
    const limit3Comp = circuit.comps.find((c) => c.kind === 'limit' && c.id === 'LS3');
    const limit4Comp = circuit.comps.find((c) => c.kind === 'limit' && c.id === 'LS4');
    const solComps = circuit.comps.filter((c) => c.kind === 'dcv42sol');
    const cylComps = circuit.comps.filter((c) => c.kind === 'cyl' || c.kind === 'cyl1');
    this.hasRelay = Boolean(relayComp);
    this.recip = relayComp?.relayMode === 'recip';
    this.seq2 = relayComp?.relayMode === 'seq2';
    this.hasLimit = Boolean(limitComp);
    this.hasLimit2 = Boolean(limit2Comp);
    this.hasLimit3 = Boolean(limit3Comp);
    this.hasLimit4 = Boolean(limit4Comp);
    this.limitPos = (limitComp?.stroke ?? (this.seq2 ? 8 : this.recip ? 10 : 180)) / 1000;
    this.limit2Pos = (limit2Comp?.stroke ?? (this.seq2 ? 92 : 180)) / 1000;
    this.limit3Pos = (limit3Comp?.stroke ?? 8) / 1000;
    this.limit4Pos = (limit4Comp?.stroke ?? 112) / 1000;
    this.solValveId = solComps[0]?.id ?? null;
    this.solValve2Id = solComps[1]?.id ?? null;
    this.electroCylId = cylComps[0]?.id ?? null;
    this.electroCyl2Id = cylComps[1]?.id ?? null;

    for (const c of circuit.comps) {
      const bore = (c.bore ?? DEFAULTS.bore) / 1000;
      const rod = (c.rod ?? DEFAULTS.rod) / 1000;
      const A = (Math.PI / 4) * bore * bore;
      const el: El = {
        c,
        n: PORTS[c.kind].map((port) => this.node.get(ref(c.id, port))!),
        s: c.kind === 'dcv43' ? 0 : -1,
        cmd: 0,
        x: (c.start ?? 0) / 1000,
        v: 0,
        A,
        a: A - (Math.PI / 4) * rod * rod,
        L: (c.stroke ?? DEFAULTS.stroke) / 1000,
        load: circuit.loads[c.id] ?? { force: 0 },
        q: 0,
      };
      if (c.kind === 'accumulator') {
        el.L = (c.flow ?? 1.0) * 1e-3;
        el.x = 0;
      }
      const old = carry?.byId.get(c.id);
      if (old && old.c.kind === c.kind) {
        el.x = clamp(old.x, 0, el.L);
        el.s = old.s;
        el.cmd = old.cmd;
      }
      if (c.kind === 'power' || c.kind === 'tank') this.fixed[this.node.get(ref(c.id, 'T'))!] = 1;
      if (c.kind === 'cyl' || c.kind === 'cyl1') for (const i of el.n) this.C[i] += C_CHAMBER;
      this.els.push(el);
      this.byId.set(c.id, el);
    }
    if (carry && carry.hasRelay && this.hasRelay && carry.recip === this.recip && carry.seq2 === this.seq2) {
      this.k1 = carry.k1;
      this.y1 = carry.y1;
      this.y2 = carry.y2;
      this.y3 = carry.y3;
      this.y4 = carry.y4;
      this.lsActive = carry.lsActive;
      this.ls2Active = carry.ls2Active;
      this.ls3Active = carry.ls3Active;
      this.ls4Active = carry.ls4Active;
      this.lsTripped = carry.lsTripped;
      this.cycles = carry.cycles;
      this.cycleArmed = carry.cycleArmed;
      this.seqStep = carry.seqStep;
      this.signalConflict = carry.signalConflict;
    }
    this.planHoses();
    this.settle();
    if (carry) this.t = carry.t;
  }

  /** 開始之前先讓壓力站穩：吊著或頂著負載的缸，油室裡本來就有壓力。位置不動，只留下壓力。 */
  private settle() {
    const x0 = this.els.map((el) => el.x);
    for (let i = 0; i < 3000; i++) this.sub(H);
    this.els.forEach((el, i) => {
      el.x = x0[i];
      el.v = 0;
    });
    this.hollow.fill(0);
    this.cavAt.fill(-1);
    this.fault = null;
    this.pb1PulseUntil = -1;
    this.lsTripped = false;
    this.cycles = 0;
    this.cycleArmed = false;
    this.seqStep = 0;
    this.signalConflict = false;
    this.t = 0;
  }

  /** 把每條油管的流量寫成「某一側所有油口流量的總和」：同一個節點上的油管當成一棵樹來算 */
  private planHoses() {
    const adj = new Map<PortRef, { to: PortRef; i: number }[]>();
    this.hoses.forEach((h, i) => {
      if (!this.node.has(h.a) || !this.node.has(h.b)) return;
      (adj.get(h.a) ?? adj.set(h.a, []).get(h.a)!).push({ to: h.b, i });
      (adj.get(h.b) ?? adj.set(h.b, []).get(h.b)!).push({ to: h.a, i });
    });
    this.hosePlan = this.hoses.map(() => ({ sign: 0, ports: [] }));
    const seen = new Set<PortRef>();
    const walk = (at: PortRef, via: number): PortRef[] => {
      seen.add(at);
      const mine = [at];
      for (const e of adj.get(at) ?? []) {
        if (e.i === via || seen.has(e.to)) continue;
        const below = walk(e.to, e.i);
        // 子樹那一側流進節點的油，都要經過這條管流向這一側
        this.hosePlan[e.i] = { sign: this.hoses[e.i].a === e.to ? 1 : -1, ports: below };
        mine.push(...below);
      }
      return mine;
    };
    for (const start of adj.keys()) if (!seen.has(start)) walk(start, -1);
  }

  /* ---------- 操作 ---------- */

  setPump(on: boolean) {
    if (on && this.fault) return;
    this.pumpOn = on;
  }
  /** 方向閥手把：4/3 閥是 -1、0、1；彈簧復歸的閥是 0（放開）或 1（扳住） */
  setCmd(id: string, pos: number) {
    const el = this.byId.get(id);
    if (el) el.cmd = pos;
  }
  cmd(id: string): number {
    return this.byId.get(id)?.cmd ?? 0;
  }
  set(id: string, value: number) {
    this.settings[id] = value;
  }
  private setting(c: Comp): number {
    return this.settings[c.id] ?? c.set ?? (c.kind === 'accumulator' || c.kind === 'relay' || c.kind === 'limit' ? 0 : c.kind === 'relief' || c.kind === 'counterbalance' ? 50 : 100);
  }
  /** 是否有電氣繼電器控制迴路 */
  hasElectro(): boolean {
    return this.hasRelay;
  }
  latchEnabled(): boolean {
    const el = this.byId.get('K1') ?? this.byId.get('AUTO') ?? this.byId.get('MEM');
    return (this.settings[el?.c.id ?? 'K1'] ?? el?.c.set ?? 0) >= 0.5;
  }
  limitEnabled(): boolean {
    const el = this.byId.get('LS1');
    return (this.settings['LS1'] ?? el?.c.set ?? 0) >= 0.5;
  }
  limit2Enabled(): boolean {
    const el = this.byId.get('LS2');
    return (this.settings['LS2'] ?? el?.c.set ?? 0) >= 0.5;
  }
  limit3Enabled(): boolean {
    const el = this.byId.get('LS3');
    return (this.settings['LS3'] ?? el?.c.set ?? 0) >= 0.5;
  }
  limit4Enabled(): boolean {
    const el = this.byId.get('LS4');
    return (this.settings['LS4'] ?? el?.c.set ?? 0) >= 0.5;
  }
  /** 按下或放開 PB1（常開啟動按鈕） */
  setPB1(down: boolean) {
    this.pb1 = down;
    if (down) {
      this.pb1PulseUntil = -1;
      if (!this.recip && !this.seq2 && !this.lsActive) this.lsTripped = false;
    }
    if (this.hasRelay) this.updateElectro();
  }
  /** 點擊 PB1 啟動按鈕：維持一段短脈衝（模擬手指輕按後放開） */
  pulsePB1(dur = 0.35) {
    this.pb1 = true;
    this.pb1PulseUntil = this.t + dur;
    if (!this.recip && !this.seq2 && !this.lsActive) this.lsTripped = false;
    if (this.hasRelay) this.updateElectro();
  }
  /** 按下或放開 PB2（常閉停止按鈕） */
  setPB2(down: boolean) {
    this.pb2 = down;
    if (down) {
      this.pb1 = false;
      this.pb1PulseUntil = -1;
      this.k1 = false;
      this.y1 = false;
      if (!this.recip) this.y2 = false;
      if (this.seq2) {
        this.y3 = false;
        this.y4 = false;
        this.seqStep = 0;
        this.signalConflict = false;
      }
    }
    if (this.hasRelay) this.updateElectro();
  }
  electro() {
    return {
      pb1: this.pb1,
      pb2: this.pb2,
      k1: this.k1,
      y1: this.y1,
      y2: this.y2,
      y3: this.y3,
      y4: this.y4,
      lsActive: this.lsActive,
      ls2Active: this.ls2Active,
      ls3Active: this.ls3Active,
      ls4Active: this.ls4Active,
      lsTripped: this.lsTripped,
      latch: this.latchEnabled(),
      limit: this.limitEnabled(),
      limit2: this.limit2Enabled(),
      limit3: this.limit3Enabled(),
      limit4: this.limit4Enabled(),
      lsMm: this.limitPos * 1000,
      ls2Mm: this.limit2Pos * 1000,
      ls3Mm: this.limit3Pos * 1000,
      ls4Mm: this.limit4Pos * 1000,
      recip: this.recip,
      seq2: this.seq2,
      seqStep: this.seqStep,
      signalConflict: this.signalConflict,
      cycles: this.cycles,
    };
  }
  private updateElectro() {
    if (this.pb1PulseUntil >= 0 && this.t >= this.pb1PulseUntil) {
      this.pb1 = false;
      this.pb1PulseUntil = -1;
    }
    const cylEl = this.electroCylId ? this.byId.get(this.electroCylId) : undefined;
    const hyst = 0.004; // 4 mm 機械滾輪遲滯

    if (this.seq2) {
      // F-03 雙缸四步順序控制（A+ B+ B− A−）與訊號重疊消除（記憶繼電器 K1 分組）
      const cylA = cylEl;
      const cylB = this.electroCyl2Id ? this.byId.get(this.electroCyl2Id) : undefined;
      const h2 = 0.003;
      this.lsActive = cylA ? (this.lsActive ? cylA.x <= this.limitPos + h2 : cylA.x <= this.limitPos) : false; // a0
      this.ls2Active = cylA ? (this.ls2Active ? cylA.x >= this.limit2Pos - h2 : cylA.x >= this.limit2Pos) : false; // a1
      this.ls3Active = cylB ? (this.ls3Active ? cylB.x <= this.limit3Pos + h2 : cylB.x <= this.limit3Pos) : false; // b0
      this.ls4Active = cylB ? (this.ls4Active ? cylB.x >= this.limit4Pos - h2 : cylB.x >= this.limit4Pos) : false; // b1

      const a0 = this.lsActive;
      const a1 = this.ls2Active;
      const b0 = this.ls3Active;
      const b1 = this.ls4Active;
      const memOn = this.latchEnabled();
      const b0Wired = this.hasLimit3 ? this.limit3Enabled() : true;
      const b1Wired = this.hasLimit4 ? this.limit4Enabled() : true;

      if (this.pb2) {
        this.k1 = false;
        this.y1 = false;
        this.y2 = false;
        this.y3 = false;
        this.y4 = false;
        this.seqStep = 0;
        this.signalConflict = false;
      } else if (memOn) {
        // 記憶繼電器消重疊：Group 1 (K1=0) 負責 A+、B+；Group 2 (K1=1) 負責 B−、A−
        this.signalConflict = false;
        if (this.seqStep === 0) {
          this.k1 = false;
          this.y1 = false;
          this.y2 = false;
          this.y3 = false;
          this.y4 = false;
          if (this.pb1 && a0 && b0) {
            this.seqStep = 1;
            this.y1 = true;
          }
        } else if (this.seqStep === 1) {
          this.y1 = true;
          this.y2 = false;
          this.y3 = false;
          this.y4 = false;
          if (a1) {
            this.seqStep = 2;
            this.y1 = false;
            this.y3 = true;
          }
        } else if (this.seqStep === 2) {
          this.y1 = false;
          this.y2 = false;
          this.y3 = true;
          this.y4 = false;
          if (b1 && b1Wired) {
            this.lsTripped = true;
            this.k1 = true;
            this.seqStep = 3;
            this.y3 = false;
            this.y4 = true;
          }
        } else if (this.seqStep === 3) {
          this.k1 = true;
          this.y1 = false;
          this.y2 = false;
          this.y3 = false;
          this.y4 = true;
          if (b0 && b0Wired) {
            this.seqStep = 4;
            this.y4 = false;
            this.y2 = true;
          }
        } else if (this.seqStep === 4) {
          this.k1 = true;
          this.y1 = false;
          this.y2 = true;
          this.y3 = false;
          this.y4 = false;
          if (a0) {
            this.k1 = false;
            this.y2 = false;
            this.seqStep = 0;
            this.cycles += 1;
          }
        }
      } else {
        // 直連無記憶繼電器：抵達 b1 時 a1 仍導通，導致 Y3 與 Y4 同時激磁訊號重疊鎖死
        this.k1 = false;
        if (this.seqStep === 0) {
          this.y1 = false;
          this.y2 = false;
          this.y3 = false;
          this.y4 = false;
          this.signalConflict = false;
          if (this.pb1 && a0 && b0) {
            this.seqStep = 1;
            this.y1 = true;
          }
        } else if (this.seqStep === 1) {
          this.y1 = true;
          this.y2 = false;
          this.y3 = false;
          this.y4 = false;
          this.signalConflict = false;
          if (a1) {
            this.seqStep = 2;
            this.y1 = false;
            this.y3 = true;
          }
        } else if (this.seqStep === 2) {
          this.y1 = false;
          this.y2 = false;
          this.y3 = a1;
          this.y4 = b1 && b1Wired;
          if (this.y3 && this.y4) {
            this.lsTripped = true;
            this.signalConflict = true;
          }
        }
      }

      if (this.solValveId) {
        const v1 = this.byId.get(this.solValveId);
        if (v1 && v1.c.kind === 'dcv42sol') {
          if (this.y1 && !this.y2) v1.cmd = 1;
          else if (this.y2 && !this.y1) v1.cmd = -1;
          else v1.cmd = 0;
        }
      }
      if (this.solValve2Id) {
        const v2 = this.byId.get(this.solValve2Id);
        if (v2 && v2.c.kind === 'dcv42sol') {
          if (this.y3 && !this.y4) v2.cmd = 1;
          else if (this.y4 && !this.y3) v2.cmd = -1;
          else v2.cmd = 0;
        }
      }
      return;
    }

    if (this.recip) {
      // F-02 雙電磁閥單次循環與連續往復控制：LS1（原點 <= 10 mm）觸發 Y1，LS2（終點 >= 180 mm）觸發 Y2
      if (this.hasLimit && cylEl) {
        this.lsActive = this.lsActive ? cylEl.x <= this.limitPos + hyst : cylEl.x <= this.limitPos;
      } else {
        this.lsActive = false;
      }
      if (this.hasLimit2 && cylEl) {
        this.ls2Active = this.ls2Active ? cylEl.x >= this.limit2Pos - hyst : cylEl.x >= this.limit2Pos;
      } else {
        this.ls2Active = false;
      }

      const auto = this.latchEnabled();
      const ls1Wired = this.hasLimit && this.limitEnabled();
      const ls2Wired = this.hasLimit2 && this.limit2Enabled();
      const ls1Hit = ls1Wired && this.lsActive;
      const ls2Hit = ls2Wired && this.ls2Active;

      // 連續模式下按 PB1 自保持 K1；按 PB2 解除 K1（完成當前行程回原點後停止）
      if (this.pb2) {
        this.k1 = false;
      } else if (auto && (this.pb1 || this.k1)) {
        this.k1 = true;
      } else {
        this.k1 = false;
      }

      if (ls2Hit) {
        this.lsTripped = true;
        this.cycleArmed = true;
        this.y2 = true;
        this.y1 = false;
      } else {
        this.y2 = false;
        // 偵測返回 LS1：若剛剛抵達過 LS2，代表完成一次完整往復循環
        if (this.cycleArmed && this.lsActive) {
          this.cycles += 1;
          this.cycleArmed = false;
        }
        const reqExtend = !this.pb2 && (this.pb1 || (auto && this.k1));
        this.y1 = reqExtend && ls1Hit;
      }

      if (this.solValveId) {
        const vEl = this.byId.get(this.solValveId);
        if (vEl && vEl.c.kind === 'dcv42sol') {
          if (this.y2) vEl.cmd = -1;
          else if (this.y1) vEl.cmd = 1;
          else vEl.cmd = 0; // 雙電磁定位閥保持上一個位置
        }
      }
      return;
    }

    if (this.hasLimit && cylEl) {
      const hit = this.lsActive ? cylEl.x >= this.limitPos - hyst : cylEl.x >= this.limitPos;
      this.lsActive = hit;
      if (hit && (this.k1 || this.pb1)) this.lsTripped = true;
    } else {
      this.lsActive = false;
    }
    const lsOpen = this.hasLimit && this.limitEnabled() && this.lsActive;
    const held = this.k1 && this.latchEnabled();
    this.k1 = !this.pb2 && !lsOpen && (this.pb1 || held);
    this.y1 = this.k1;
    this.y2 = false;
    if (this.solValveId) {
      const vEl = this.byId.get(this.solValveId);
      if (vEl && vEl.c.kind === 'dcv42sol') vEl.cmd = this.y1 ? 1 : 0;
    }
  }

  /* ---------- 計算 ---------- */

  /** 前進 dt 秒 */
  step(dt: number) {
    const n = Math.max(1, Math.round(dt / H));
    for (let i = 0; i < n; i++) this.sub(H);
  }

  /** 節流口：a 流向 b。把流量與等效導納加到兩個節點上 */
  private orifice(K: number, a: number, b: number): number {
    if (K <= 0 || a === b) return 0;
    const dp = this.p[a] - this.p[b];
    const mag = Math.abs(dp);
    const g = mag < DP_LAM ? K / Math.sqrt(DP_LAM) : K / Math.sqrt(mag);
    const q = g * dp;
    this.Q[a] -= q;
    this.Q[b] += q;
    this.G[a] += g;
    this.G[b] += g;
    return q;
  }
  /** 線性的通道：q = g·Δp */
  private linear(g: number, a: number, b: number, offset = 0): number {
    if (a === b) return 0;
    const q = g * (this.p[a] - this.p[b] - offset);
    this.Q[a] -= q;
    this.Q[b] += q;
    this.G[a] += g;
    this.G[b] += g;
    return q;
  }
  /** 只能單向通過、超過開啟壓力才打開的閥座 */
  private seat(g: number, a: number, b: number, crack: number): number {
    return this.p[a] - this.p[b] > crack ? this.linear(g, a, b, crack) : 0;
  }

  private sub(h: number) {
    const { p, Q, G } = this;
    if (this.hasRelay) this.updateElectro();
    Q.fill(0);
    G.fill(0);
    for (const el of this.els) this.eval(el, h);
    for (let i = 0; i < this.nNodes; i++) {
      if (this.fixed[i]) {
        p[i] = 0;
        continue;
      }
      let pn = p[i] + (h * Q[i]) / (this.C[i] + h * G[i]);
      if (this.hollow[i] > 0 || pn < P_MIN) {
        this.hollow[i] = Math.max(0, this.hollow[i] - h * Q[i]);
        if (this.hollow[i] > 0) {
          pn = P_MIN;
          // 空洞大到 1 mL 以上才算氣穴；封閉油室被負載輕輕拉住的那一點點不算
          if (this.hollow[i] > CAV_MIN) this.cavAt[i] = this.t;
        } else if (pn < P_MIN) pn = P_MIN;
      }
      p[i] = pn;
      if (pn > P_TRIP && !this.fault) {
        this.fault = { ports: this.portList.filter((r) => this.node.get(r) === i), bar: pn / BAR };
        this.pumpOn = false;
      }
    }
    this.t += h;
  }

  private eval(el: El, h: number) {
    const { p } = this;
    const n = el.n;
    switch (el.c.kind) {
      case 'power': {
        // 定量泵：運轉時從油箱吸油送到 P；停機時無主動送油，若未裝單向閥油液會經由內部間隙回洩油箱
        if (this.pumpOn) {
          const q = Math.max(0, (el.c.flow ?? DEFAULTS.flow) * LPM - G_PUMP * p[n[0]]);
          this.Q[n[0]] += q;
          this.G[n[0]] += G_PUMP;
          el.q = q;
        } else {
          el.q = -this.seat(G_CHECK * 2, n[0], n[1], 0);
        }
        break;
      }
      case 'relief':
        el.q = this.seat(G_RELIEF, n[0], n[1], this.setting(el.c) * BAR);
        break;
      case 'check':
        el.q = this.seat(G_CHECK, n[0], n[1], P_CRACK);
        break;
      case 'throttle':
      case 'flowctl': {
        const u = clamp(this.setting(el.c) / 100, 0, 1);
        el.q = this.orifice(K_THROTTLE * u * u, n[0], n[1]);
        // 單向節流閥：B 往 A 另外有一顆單向閥可以自由通過
        if (el.c.kind === 'flowctl') el.q -= this.seat(G_CHECK, n[1], n[0], P_CRACK);
        break;
      }
      case 'pcflow': {
        // 壓力補償調速閥：A 往 B 經過減壓補償閥芯與調速節流口；B 往 A 走旁通單向閥
        const u = clamp(this.setting(el.c) / 100, 0, 1);
        const dp = p[n[0]] - p[n[1]];
        if (dp > 0 && u > 0) {
          const dpEff = Math.min(dp, DP_COMP);
          const mag = Math.max(dpEff, DP_LAM);
          const qComp = K_PCFLOW * u * Math.sqrt(mag);
          const gComp = dp < DP_COMP ? (0.5 * qComp) / mag : (0.05 * qComp) / Math.max(dp, DP_COMP);
          this.Q[n[0]] -= qComp;
          this.Q[n[1]] += qComp;
          this.G[n[0]] += gComp;
          this.G[n[1]] += gComp;
          el.q = qComp;
        } else {
          el.q = 0;
        }
        // 單向閥旁路：B 往 A 自由通過
        el.q -= this.seat(G_CHECK, n[1], n[0], P_CRACK);
        break;
      }
      case 'pocheck': {
        // A 往 B 自由通過；B 往 A 要靠先導口 X 的壓力把閥座頂開
        const free = this.seat(G_CHECK, n[0], n[1], P_CRACK);
        const push = PILOT_RATIO * p[n[2]] - (p[n[1]] - p[n[0]]) - P_CRACK;
        // 開度隨先導壓力慢慢增加（30 bar 才全開），放下負載時才會穩穩地節流而不是一開一關
        const u = clamp(push / (30 * BAR), 0, 1);
        const back = p[n[1]] > p[n[0]] ? this.orifice(K_POCHECK * u, n[1], n[0]) : 0;
        el.q = free - back;
        el.s = u;
        break;
      }
      case 'counterbalance': {
        // 配衡閥：A 往 B 為受外部先導控制的背壓溢流閥座；B 往 A 為自由回流的單向閥
        // 外部先導口 X 降低開啟所需的 A 口壓力：P_crack_eff = max(0, P_set - PILOT_RATIO_CB * (p[X] - p[B]))
        const pSet = this.setting(el.c) * BAR;
        const dpPilot = Math.max(0, p[n[2]] - p[n[1]]);
        const pCrackEff = Math.max(0, pSet - PILOT_RATIO_CB * dpPilot);
        const forward = this.seat(G_CB, n[0], n[1], pCrackEff);
        // 單向閥旁路：B 往 A 自由通過
        const reverse = this.seat(G_CHECK, n[1], n[0], P_CRACK);
        el.q = forward - reverse;
        el.s = clamp((p[n[0]] - p[n[1]] - pCrackEff) / (5 * BAR), 0, 1);
        break;
      }
      case 'sequence': {
        // 順序閥：內部先導感測一次側 A 口壓力；A 往 B 為受設定壓力與外洩口控制之常閉閥座；B 往 A 為自由回流單向閥
        // 外洩口 T 必須接回油箱（fixed[n[2]] === 1）；若未接回油箱，彈簧腔液壓閉鎖阻礙閥芯開啟
        const drained = this.fixed[n[2]] === 1;
        const pSet = this.setting(el.c) * BAR;
        const pCrackEff = drained ? pSet + p[n[2]] : P_TRIP;
        const forward = this.seat(G_SEQ, n[0], n[1], pCrackEff);
        // 單向閥旁路：B 往 A 自由通過
        const reverse = this.seat(G_CHECK, n[1], n[0], P_CRACK);
        el.q = forward - reverse;
        el.s = clamp((p[n[0]] - pCrackEff) / (5 * BAR), 0, 1);
        if (drained) this.linear(G_LEAK, n[0], n[2]);
        break;
      }
      case 'reducing': {
        // 減壓閥：常開型，內部先導感測二次側 B 口壓力；A 往 B 限制二次側最高壓力；B 往 A 為自由回流單向閥
        // 外洩口 T 必須接回油箱（fixed[n[2]] === 1）；若未接回油箱，彈簧腔液壓閉鎖使閥芯維持全開失控
        const drained = this.fixed[n[2]] === 1;
        const pSet = this.setting(el.c) * BAR;
        const pCrackEff = drained ? pSet + p[n[2]] : P_TRIP;
        const u = clamp((pCrackEff - p[n[1]]) / (2 * BAR), 0, 1);
        const forward = p[n[0]] > p[n[1]] ? this.orifice(K_DCV * u, n[0], n[1]) : 0;
        // 單向閥旁路：B 往 A 自由通過
        const reverse = this.seat(G_CHECK, n[1], n[0], P_CRACK);
        el.q = forward - reverse;
        el.s = u;
        if (drained) this.linear(G_LEAK, n[1], n[2]);
        break;
      }
      case 'accumulator': {
        // 氣囊式蓄壓器：V0 總容積（預設 1.0 L），p0 充氮預壓（20 bar）
        // 氣體等溫壓縮：pGas = p0 * V0 / Vgas
        // P 口充放油；T 口為內建手動洩壓閥之回油箱接口（開度 0~100%）
        const V0 = el.L;
        const p0 = 20 * BAR;
        const Voil = el.x;
        const Vgas = Math.max(0.05 * V0, V0 - Voil);
        const pGas = p0 * (V0 / Vgas);
        const pP = p[n[0]];

        let qAcc = 0;
        let gAcc = 0;
        if (pP > pGas || Voil > 0) {
          qAcc = G_ACC * (pP - pGas);
          if (Voil <= 0 && qAcc < 0) qAcc = 0;
          else gAcc = G_ACC;
        }

        this.Q[n[0]] -= qAcc;
        this.G[n[0]] += gAcc;
        el.x = clamp(Voil + qAcc * h, 0, 0.95 * V0);
        el.s = el.x / V0; // 充液比例 0..1
        el.q = qAcc;

        // 手動安全洩壓閥（設定值 0..100%）
        const uBleed = clamp(this.setting(el.c) / 100, 0, 1);
        if (uBleed > 0) {
          this.orifice(K_THROTTLE * uBleed * uBleed, n[0], n[1]);
        }
        break;
      }
      case 'dcv32':
      case 'dcv42':
      case 'dcv43':
      case 'dcv42sol':
        this.valve(el, h);
        break;
      case 'cyl':
      case 'cyl1': {
        const two = el.c.kind === 'cyl';
        const ld = el.load;
        let ext = ld.force;
        if (ld.contactAt !== undefined && el.x > ld.contactAt) ext += (ld.contactK ?? 0) * (el.x - ld.contactAt);
        const F = p[n[0]] * el.A - (two ? p[n[1]] * el.a : 0) - ext;
        const fc = F_SEAL + (ld.friction ?? 0);
        let v = Math.abs(F) <= fc ? 0 : (F - Math.sign(F) * fc) / B_CYL;
        if ((el.x <= 0 && v < 0) || (el.x >= el.L && v > 0)) v = 0;
        el.v = v;
        el.x = clamp(el.x + v * h, 0, el.L);
        this.Q[n[0]] -= el.A * v;
        this.G[n[0]] += (el.A * el.A) / B_CYL;
        if (two) {
          this.Q[n[1]] += el.a * v;
          this.G[n[1]] += (el.a * el.a) / B_CYL;
        }
        el.q = el.A * v;
        break;
      }
      default:
        break;
    }
  }

  private valve(el: El, h: number) {
    const n = el.n;
    const three = el.c.kind === 'dcv43';
    const dblSol = el.c.kind === 'dcv42sol' && el.c.coil === 'double';
    const target = three ? clamp(el.cmd, -1, 1) : dblSol ? (el.cmd > 0 ? 1 : el.cmd < 0 ? -1 : el.s >= 0 ? 1 : -1) : el.cmd > 0 ? 1 : -1;
    const ds = h / T_SPOOL;
    el.s = el.s < target ? Math.min(target, el.s + ds) : Math.max(target, el.s - ds);
    const size = K_DCV * (el.c.size ?? 1);
    const pos = size * clamp((el.s - 0.25) / 0.6, 0, 1);
    const neg = size * clamp((-el.s - 0.25) / 0.6, 0, 1);
    const [P, T, A] = n;
    if (el.c.kind === 'dcv32') {
      // 放開：A 通 T。扳住：P 通 A。
      this.orifice(pos, P, A);
      this.orifice(neg, A, T);
      this.linear(G_LEAK, P, A);
      this.linear(G_LEAK, A, T);
      return;
    }
    const B = n[3];
    // 正向：P→A、B→T。反向：P→B、A→T。
    el.q = this.orifice(pos, P, A) - this.orifice(neg, A, T);
    this.orifice(pos, B, T);
    this.orifice(neg, P, B);
    if (three) {
      const mid = clamp((0.35 - Math.abs(el.s)) / 0.3, 0, 1);
      const centre: Centre = el.c.centre ?? 'closed';
      if (mid > 0 && centre !== 'closed') {
        const K = size * mid;
        if (centre === 'tandem' || centre === 'open') this.orifice(K, P, T);
        if (centre === 'float' || centre === 'open') {
          this.orifice(K, A, T);
          this.orifice(K, B, T);
        }
        if (centre === 'open') {
          this.orifice(K, P, A);
          this.orifice(K, P, B);
        }
      }
    }
    this.linear(G_LEAK, P, A);
    this.linear(G_LEAK, P, B);
    this.linear(G_LEAK, A, T);
    this.linear(G_LEAK, B, T);
  }

  /* ---------- 讀值 ---------- */

  has(r: PortRef): boolean {
    return this.node.has(r);
  }
  /** 油口的壓力（bar） */
  bar(r: PortRef): number {
    const i = this.node.get(r);
    return i === undefined ? 0 : this.p[i] / BAR;
  }
  /** 兩個油口是不是接在一起 */
  joined(a: PortRef, b: PortRef): boolean {
    const i = this.node.get(a);
    return i !== undefined && i === this.node.get(b);
  }
  /** 這個油口有沒有通到油箱 */
  toTank(r: PortRef): boolean {
    const i = this.node.get(r);
    return i !== undefined && this.fixed[i] === 1;
  }
  /** 缸的位置（mm）與速度（mm/s） */
  mm(id: string): number {
    return (this.byId.get(id)?.x ?? 0) * 1000;
  }
  mmps(id: string): number {
    return (this.byId.get(id)?.v ?? 0) * 1000;
  }
  strokeMm(id: string): number {
    return (this.byId.get(id)?.L ?? 0) * 1000;
  }
  /** 缸兩側的面積（cm²） */
  areas(id: string): [number, number] {
    const el = this.byId.get(id);
    return el ? [el.A * 1e4, el.a * 1e4] : [0, 0];
  }
  /** 滑軸位置：4/3 閥是 -1…1，彈簧復歸的閥是 -1（放開）…1（扳住）；液控單向閥是開度 0…1 */
  spool(id: string): number {
    return this.byId.get(id)?.s ?? 0;
  }
  /** 元件目前通過的流量（L/min）：泵是送出的油，溢流閥是洩回油箱的油，缸是進入 A 側的油 */
  lpm(id: string): number {
    return (this.byId.get(id)?.q ?? 0) / LPM;
  }
  /** 蓄壓器目前的儲油量（L） */
  accOil(id: string): number {
    const el = this.byId.get(id);
    return el && el.c.kind === 'accumulator' ? el.x * 1000 : 0;
  }
  /** 蓄壓器內部的氣體壓力（bar） */
  accBar(id: string): number {
    const el = this.byId.get(id);
    if (!el || el.c.kind !== 'accumulator') return 0;
    const V0 = el.L;
    const p0 = 20 * BAR;
    const Vgas = Math.max(0.05 * V0, V0 - el.x);
    return (p0 * (V0 / Vgas)) / BAR;
  }
  /** 節點編號與各節點的壓力（Pa），給量測用 */
  nodeOf(r: PortRef): number {
    return this.node.get(r) ?? -1;
  }
  pressures(): Float64Array {
    return this.p;
  }
  cylinders(): string[] {
    return this.els.filter((el) => el.c.kind === 'cyl' || el.c.kind === 'cyl1').map((el) => el.c.id);
  }
  /** 這個油口最近有沒有發生氣穴（秒數以內） */
  cavitated(r: PortRef, within = 0.2): boolean {
    const i = this.node.get(r);
    return i !== undefined && this.cavAt[i] >= 0 && this.t - this.cavAt[i] <= within;
  }
  /** 溢流閥把油洩回油箱時變成熱的功率（kW） */
  heatKw(): number {
    let w = 0;
    for (const el of this.els) if (el.c.kind === 'relief') w += el.q * (this.p[el.n[0]] - this.p[el.n[1]]);
    return w / 1000;
  }
  /** 每條油管的流量（L/min），正值表示從 a 端流向 b 端 */
  hoseFlows(): number[] {
    // 各油口流進節點的流量，要用目前的壓力重算一次
    const inflow = this.portInflow();
    return this.hosePlan.map((plan) => {
      let sum = 0;
      for (const r of plan.ports) sum += inflow.get(r) ?? 0;
      return (plan.sign * sum) / LPM;
    });
  }

  private portInflow(): Map<PortRef, number> {
    const out = this.portQ;
    out.clear();
    const { p } = this;
    const flow = (K: number, a: number, b: number) => {
      if (K <= 0 || a === b) return 0;
      const dp = p[a] - p[b];
      const mag = Math.abs(dp);
      return (mag < DP_LAM ? K / Math.sqrt(DP_LAM) : K / Math.sqrt(mag)) * dp;
    };
    for (const el of this.els) {
      const { c, n } = el;
      const add = (port: string, q: number) => out.set(ref(c.id, port), (out.get(ref(c.id, port)) ?? 0) + q);
      const through = (a: string, b: string, q: number) => {
        add(a, -q);
        add(b, q);
      };
      switch (c.kind) {
        case 'power':
          add('P', el.q);
          add('T', -el.q);
          break;
        case 'relief':
          through('P', 'T', el.q);
          break;
        case 'check':
        case 'throttle':
        case 'flowctl':
        case 'pcflow':
        case 'pocheck':
        case 'counterbalance':
        case 'sequence':
          through('A', 'B', el.q);
          break;
        case 'accumulator': {
          add('P', -el.q);
          const uBleed = clamp(this.setting(el.c) / 100, 0, 1);
          if (uBleed > 0) {
            through('P', 'T', flow(K_THROTTLE * uBleed * uBleed, n[0], n[1]));
          }
          break;
        }
        case 'cyl':
          add('A', -el.A * el.v);
          add('B', el.a * el.v);
          break;
        case 'cyl1':
          add('A', -el.A * el.v);
          break;
        case 'dcv32': {
          const size = K_DCV * (c.size ?? 1);
          through('P', 'A', flow(size * clamp((el.s - 0.25) / 0.6, 0, 1), n[0], n[2]));
          through('A', 'T', flow(size * clamp((-el.s - 0.25) / 0.6, 0, 1), n[2], n[1]));
          break;
        }
        case 'dcv42':
        case 'dcv43':
        case 'dcv42sol': {
          const size = K_DCV * (c.size ?? 1);
          const pos = size * clamp((el.s - 0.25) / 0.6, 0, 1);
          const neg = size * clamp((-el.s - 0.25) / 0.6, 0, 1);
          const [P, T, A, B] = n;
          through('P', 'A', flow(pos, P, A));
          through('B', 'T', flow(pos, B, T));
          through('P', 'B', flow(neg, P, B));
          through('A', 'T', flow(neg, A, T));
          if (c.kind === 'dcv43') {
            const K = size * clamp((0.35 - Math.abs(el.s)) / 0.3, 0, 1);
            const centre = c.centre ?? 'closed';
            if (centre === 'tandem' || centre === 'open') through('P', 'T', flow(K, P, T));
            if (centre === 'float' || centre === 'open') {
              through('A', 'T', flow(K, A, T));
              through('B', 'T', flow(K, B, T));
            }
            if (centre === 'open') {
              through('P', 'A', flow(K, P, A));
              through('P', 'B', flow(K, P, B));
            }
          }
          break;
        }
        default:
          break;
      }
    }
    return out;
  }
}

/** 由實習台上的元件、油管與設定組成一個迴路 */
export const circuitOf = (comps: Comp[], hoses: Hose[], settings: Record<string, number>, loads: Record<string, Load> = {}): Circuit => ({
  comps,
  hoses,
  settings,
  loads,
});
