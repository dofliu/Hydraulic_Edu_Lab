import { describe, expect, it } from 'vitest';
import { Sim } from '../sim/sim';
import { measure } from '../sim/check';
import type { Comp, Hose, Load } from '../sim/types';

const at = { x: 0, y: 0, name: '' };
const PU: Comp = { ...at, id: 'PU', kind: 'power', flow: 4 };
const RV: Comp = { ...at, id: 'RV', kind: 'relief', set: 50 };
const G1: Comp = { ...at, id: 'G1', kind: 'gauge' };
const CY: Comp = { ...at, id: 'CY', kind: 'cyl', bore: 32, rod: 20, stroke: 200 };
const hose = (...pairs: string[]): Hose[] => pairs.map((s) => ({ a: s.split('-')[0], b: s.split('-')[1] }));
const build = (comps: Comp[], hoses: Hose[], loads: Record<string, Load> = {}, settings: Record<string, number> = {}) =>
  new Sim({ comps, hoses, settings, loads });
const AREA = (Math.PI / 4) * 32 * 32; // mm²
const ROD = AREA - (Math.PI / 4) * 20 * 20;
const base = hose('PU.P-RV.P', 'RV.T-PU.T', 'G1.P-PU.P');

describe('動力單元與溢流閥', () => {
  it('泵的油沒地方去時，壓力停在溢流閥的設定值', () => {
    const sim = build([PU, RV, G1], base);
    sim.setPump(true);
    const m = measure(sim, 1);
    expect(m.fault).toBeNull();
    expect(m.p('G1.P').end).toBeGreaterThan(50);
    expect(m.p('G1.P').end).toBeLessThan(51.5);
    expect(sim.lpm('RV')).toBeGreaterThan(3.9);
    expect(sim.lpm('RV')).toBeLessThan(4);
    // 4 L/min × 50 bar ≈ 0.33 kW 全部變成熱
    expect(sim.heatKw()).toBeCloseTo(0.34, 1);
  });
  it('沒有溢流閥：壓力衝過保護值，動力單元跳脫', () => {
    const sim = build([PU, RV, G1], hose('G1.P-PU.P'));
    sim.setPump(true);
    const m = measure(sim, 1);
    expect(m.fault).not.toBeNull();
    expect(m.fault!.ports).toContain('PU.P');
    expect(sim.pumpOn).toBe(false);
  });
  it('溢流閥的 T 沒接回油箱一樣會跳脫', () => {
    const sim = build([PU, RV, G1], hose('PU.P-RV.P', 'G1.P-PU.P'));
    sim.setPump(true);
    expect(measure(sim, 1).fault).not.toBeNull();
  });
  it('調整設定值，壓力跟著變', () => {
    const sim = build([PU, RV, G1], base);
    sim.setPump(true);
    sim.set('RV', 120);
    expect(measure(sim, 1).p('G1.P').end).toBeCloseTo(120.7, 0);
  });
});

describe('缸與方向閥', () => {
  const V43: Comp = { ...at, id: 'V', kind: 'dcv43', centre: 'closed' };
  const full = [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-CY.A', 'V.B-CY.B')];
  it('伸出速度是流量除以面積，縮回因為面積小所以比較快', () => {
    const sim = build([PU, RV, G1, V43, CY], full);
    sim.setPump(true);
    sim.setCmd('V', 1);
    const out = measure(sim, 1).cyl('CY');
    expect(out.speed).toBeGreaterThan(0);
    expect(Math.abs(out.speed - ((4 / 60) * 1e6) / AREA)).toBeLessThan(2.5); // 約 83 mm/s
    measure(sim, 3);
    expect(sim.mm('CY')).toBeCloseTo(200, 3);
    sim.setCmd('V', -1);
    const back = measure(sim, 1).cyl('CY');
    expect(Math.abs(-back.speed - ((4 / 60) * 1e6) / ROD)).toBeLessThan(4); // 約 136 mm/s
  });
  it('壓力由負載決定：p = F / A', () => {
    const sim = build([PU, RV, G1, V43, CY], full, { CY: { force: 2000 } });
    sim.setPump(true);
    sim.setCmd('V', 1);
    const m = measure(sim, 1);
    const want = (2000 / AREA) * 10; // N/mm² → bar
    expect(m.p('CY.A').end).toBeGreaterThan(want);
    expect(m.p('CY.A').end).toBeLessThan(want + 5);
  });
  it('負載壓力比溢流閥設定高就推不動', () => {
    const sim = build([PU, RV, G1, V43, CY], full, { CY: { force: 6000 } });
    sim.setPump(true);
    sim.setCmd('V', 1);
    const m = measure(sim, 1.5);
    expect(m.cyl('CY').to).toBeLessThan(1);
    expect(m.p('G1.P').end).toBeCloseTo(50.7, 0);
  });
  it('中位全閉：停在半路，泵的油全走溢流閥', () => {
    const sim = build([PU, RV, G1, V43, CY], full, { CY: { force: 1500 } });
    sim.setPump(true);
    sim.setCmd('V', 1);
    measure(sim, 1);
    sim.setCmd('V', 0);
    measure(sim, 0.3);
    const m = measure(sim, 5);
    expect(Math.abs(m.cyl('CY').to - m.cyl('CY').from)).toBeLessThan(2);
    expect(m.p('G1.P').avg).toBeGreaterThan(49);
    expect(m.heat).toBeGreaterThan(0.3);
  });
  it('中位卸載：停在半路，泵幾乎沒有壓力', () => {
    const tandem = { ...V43, centre: 'tandem' as const };
    const sim = build([PU, RV, G1, tandem, CY], full, { CY: { force: 1500 } });
    sim.setPump(true);
    sim.setCmd('V', 1);
    measure(sim, 1);
    sim.setCmd('V', 0);
    measure(sim, 0.3);
    const m = measure(sim, 5);
    expect(Math.abs(m.cyl('CY').to - m.cyl('CY').from)).toBeLessThan(2);
    expect(m.p('G1.P').avg).toBeLessThan(5);
    expect(m.heat).toBeLessThan(0.02);
  });
  it('中位浮動：負載會把缸壓回去', () => {
    const float = { ...V43, centre: 'float' as const };
    const sim = build([PU, RV, G1, float, CY], full, { CY: { force: 1500 } });
    sim.setPump(true);
    sim.setCmd('V', 1);
    measure(sim, 1);
    sim.setCmd('V', 0);
    const m = measure(sim, 3);
    expect(m.cyl('CY').to).toBeLessThan(1);
  });
  it('滑軸有內漏：停久了負載會慢慢下滑', () => {
    const tandem = { ...V43, centre: 'tandem' as const };
    const sim = build([PU, RV, G1, tandem, CY], full, { CY: { force: 4000 } }, { RV: 80 });
    sim.setPump(true);
    sim.setCmd('V', 1);
    measure(sim, 1.5);
    sim.setCmd('V', 0);
    measure(sim, 0.3);
    const m = measure(sim, 30);
    const drop = m.cyl('CY').from - m.cyl('CY').to;
    expect(drop).toBeGreaterThan(3);
    expect(drop).toBeLessThan(20);
  });
  it('4/2 閥：放開就縮回', () => {
    const v42: Comp = { ...at, id: 'V', kind: 'dcv42' };
    const sim = build([PU, RV, G1, v42, CY], full);
    sim.setPump(true);
    sim.setCmd('V', 1);
    measure(sim, 3);
    expect(sim.mm('CY')).toBeCloseTo(200, 3);
    sim.setCmd('V', 0);
    measure(sim, 2.5);
    expect(sim.mm('CY')).toBeCloseTo(0, 3);
  });
  it('單動缸配 3/2 閥：扳住上升，放開靠負載下降', () => {
    const v32: Comp = { ...at, id: 'V', kind: 'dcv32' };
    const c1: Comp = { ...at, id: 'CY', kind: 'cyl1', bore: 40, stroke: 150 };
    const sim = build([PU, RV, G1, v32, c1], [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-CY.A')], { CY: { force: 3000 } });
    sim.setPump(true);
    sim.setCmd('V', 1);
    const up = measure(sim, 1);
    expect(Math.abs(up.cyl('CY').speed - ((4 / 60) * 1e6) / ((Math.PI / 4) * 1600))).toBeLessThan(2);
    expect(up.p('CY.A').end).toBeGreaterThan((3000 / ((Math.PI / 4) * 1600)) * 10);
    expect(up.p('CY.A').end).toBeLessThan((3000 / ((Math.PI / 4) * 1600)) * 10 + 2);
    measure(sim, 3);
    expect(sim.mm('CY')).toBeCloseTo(150, 3);
    sim.setCmd('V', 0);
    measure(sim, 3);
    expect(sim.mm('CY')).toBeCloseTo(0, 3);
  });
});

describe('速度控制', () => {
  const V43: Comp = { ...at, id: 'V', kind: 'dcv43', centre: 'closed' };
  const FC: Comp = { ...at, id: 'FC', kind: 'flowctl', set: 15 };
  it('入口節流：伸出變慢，多的油走溢流閥；縮回走單向閥不受影響', () => {
    const hoses = [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-FC.A', 'FC.B-CY.A', 'V.B-CY.B')];
    const sim = build([PU, RV, G1, V43, FC, CY], hoses, { CY: { force: 800 } });
    sim.setPump(true);
    sim.setCmd('V', 1);
    const out = measure(sim, 1.5);
    expect(out.cyl('CY').speed).toBeGreaterThan(5);
    expect(out.cyl('CY').speed).toBeLessThan(60);
    expect(out.p('G1.P').end).toBeCloseTo(50.7, 0);
    measure(sim, 40);
    expect(sim.mm('CY')).toBeCloseTo(200, 3);
    sim.setCmd('V', -1);
    const back = measure(sim, 1);
    expect(-back.cyl('CY').speed).toBeGreaterThan(120);
  });
  it('負向負載用入口節流會失控並產生氣穴；出口節流才控制得住', () => {
    const pull = { CY: { force: -1500 } };
    const inlet = [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-FC.A', 'FC.B-CY.A', 'V.B-CY.B')];
    const a = build([PU, RV, G1, V43, FC, CY], inlet, pull);
    a.setPump(true);
    a.setCmd('V', 1);
    const bad = measure(a, 0.5);
    expect(bad.cyl('CY').cav).toBe(true);
    expect(bad.cyl('CY').speed).toBeGreaterThan(150);

    // 出口節流：節流方向是「缸的 B → 閥的 B」
    const outlet = [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-CY.A', 'CY.B-FC.A', 'FC.B-V.B')];
    const b = build([PU, RV, G1, V43, FC, CY], outlet, pull);
    b.setPump(true);
    b.setCmd('V', 1);
    const good = measure(b, 1.5);
    expect(good.cyl('CY').cav).toBe(false);
    expect(good.cyl('CY').speed).toBeLessThan(60);
    expect(good.cyl('CY').speed).toBeGreaterThan(5);
  });
  it('調速閥：負載從 800 N 增加到 2800 N，進給速度維持穩定', () => {
    const PC: Comp = { ...at, id: 'PC', kind: 'pcflow', set: 35 };
    const hoses = [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-PC.A', 'PC.B-CY.A', 'V.B-CY.B')];

    // 1. 輕載 800 N
    const simLight = build([PU, RV, G1, V43, PC, CY], hoses, { CY: { force: 800 } });
    simLight.setPump(true);
    simLight.setCmd('V', 1);
    const mLight = measure(simLight, 1.5);
    const vLight = mLight.cyl('CY').speed;
    expect(vLight).toBeGreaterThan(20);
    expect(vLight).toBeLessThan(30);

    // 2. 重載 2800 N
    const simHeavy = build([PU, RV, G1, V43, PC, CY], hoses, { CY: { force: 2800 } });
    simHeavy.setPump(true);
    simHeavy.setCmd('V', 1);
    const mHeavy = measure(simHeavy, 1.5);
    const vHeavy = mHeavy.cyl('CY').speed;
    expect(vHeavy).toBeGreaterThan(20);
    expect(vHeavy).toBeLessThan(30);

    // 速度變化極小（小於 10%）
    expect(Math.abs(vHeavy - vLight) / vLight).toBeLessThan(0.1);

    // 縮回時走單向閥全速回程
    simLight.setCmd('V', -1);
    const mBack = measure(simLight, 1);
    expect(-mBack.cyl('CY').speed).toBeGreaterThan(90);
  });
  it('差動迴路：伸出速度大幅提升至流量除以活塞桿面積，遇到過大負載推力受限停滯', () => {
    const v32: Comp = { ...at, id: 'V', kind: 'dcv32' };
    const diffHoses = [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-CY.A', 'PU.P-CY.B')];

    // 1. 輕載 200 N 快速前進
    const sim = build([PU, RV, G1, v32, CY], diffHoses, { CY: { force: 200 } }, { RV: 70 });
    sim.setPump(true);
    sim.setCmd('V', 1);
    const mFast = measure(sim, 0.5);
    const vFast = mFast.cyl('CY').speed;
    // 預期速度 Q_p / A_rod = (4/60 * 1e6) / (pi/4 * 400) ≈ 212.2 mm/s (相較一般 82.9 mm/s 快 2.5 倍)
    expect(vFast).toBeGreaterThan(190);
    expect(vFast).toBeLessThan(230);

    // 2. 遇到 2500 N 重載（超過差動最大推力 70 bar * 3.14 cm² ≈ 2200 N）
    const simHeavy = build([PU, RV, G1, v32, CY], diffHoses, { CY: { force: 2500 } }, { RV: 70 });
    simHeavy.setPump(true);
    simHeavy.setCmd('V', 1);
    const mStall = measure(simHeavy, 0.5);
    expect(mStall.cyl('CY').speed).toBeLessThan(5);
    expect(mStall.p('G1.P').end).toBeGreaterThan(68); // 溢流閥開啟

    // 3. 放開手把縮回：A 接 T，B 接 P，以 Q_p / a 速度快速縮回
    sim.setCmd('V', 0);
    const mRet = measure(sim, 0.5);
    const vRet = -mRet.cyl('CY').speed;
    // 預期縮回速度 Q_p / a = (4/60 * 1e6) / (pi/4 * (1024 - 400)) ≈ 136.0 mm/s
    expect(vRet).toBeGreaterThan(120);
    expect(vRet).toBeLessThan(150);
  });
});

describe('液控單向閥', () => {
  const float: Comp = { ...at, id: 'V', kind: 'dcv43', centre: 'float' };
  const PC: Comp = { ...at, id: 'PC', kind: 'pocheck' };
  const hoses = [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-PC.A', 'PC.B-CY.A', 'V.B-CY.B', 'PC.X-V.B')];
  it('鎖住負載一分鐘不下滑，反向時靠先導壓力打開', () => {
    const sim = build([PU, RV, G1, float, PC, CY], hoses, { CY: { force: 4000 } }, { RV: 80 });
    sim.setPump(true);
    sim.setCmd('V', 1);
    measure(sim, 2);
    expect(sim.mm('CY')).toBeGreaterThan(100);
    sim.setCmd('V', 0);
    measure(sim, 0.5);
    const hold = measure(sim, 60);
    expect(Math.abs(hold.cyl('CY').from - hold.cyl('CY').to)).toBeLessThan(0.3);
    sim.setCmd('V', -1);
    const down = measure(sim, 3);
    expect(down.cyl('CY').to).toBeLessThan(1);
    expect(down.fault).toBeNull();
  });
  it('先導口沒接：缸放不下來', () => {
    const sim = build([PU, RV, G1, float, PC, CY], hoses.slice(0, -1), { CY: { force: 4000 } }, { RV: 80 });
    sim.setPump(true);
    sim.setCmd('V', 1);
    measure(sim, 1.5);
    const top = sim.mm('CY');
    sim.setCmd('V', -1);
    measure(sim, 2);
    expect(sim.mm('CY')).toBeGreaterThan(top - 2);
  });
});

describe('配衡閥', () => {
  const V43: Comp = { ...at, id: 'V', kind: 'dcv43', centre: 'tandem' };
  const CB: Comp = { ...at, id: 'CB', kind: 'counterbalance', set: 55 };
  const pull = { CY: { force: -2000, friction: 60 } };
  // 標準配衡接法：A 接缸 A，缸 B 接 CB.A，CB.B 接閥 B，先導口 X 接缸 A
  const hoses = [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-CY.A', 'CY.B-CB.A', 'CB.B-V.B', 'CB.X-CY.A')];

  it('中位時穩穩托住重負載不下滑（下滑小於 0.5 mm）', () => {
    const sim = build([PU, RV, G1, V43, CB, CY], hoses, pull, { RV: 70, CB: 55 });
    sim.setPump(true);
    // 初始伸出一點點並置於中位
    sim.setCmd('V', 0);
    measure(sim, 0.5);
    const hold = measure(sim, 5);
    expect(Math.abs(hold.cyl('CY').from - hold.cyl('CY').to)).toBeLessThan(0.5);
    expect(hold.p('CY.B').avg).toBeGreaterThan(35);
    expect(hold.p('CY.B').avg).toBeLessThan(44);
  });

  it('先導口協助平穩下降：無氣穴，速度受進油流量控制（約 80 mm/s）', () => {
    const sim = build([PU, RV, G1, V43, CB, CY], hoses, pull, { RV: 70, CB: 55 });
    sim.setPump(true);
    sim.setCmd('V', 1);
    const down = measure(sim, 1.5);
    expect(down.cyl('CY').cav).toBe(false);
    expect(down.cyl('CY').speed).toBeGreaterThan(70);
    expect(down.cyl('CY').speed).toBeLessThan(95);
    // 進油側無桿腔壓力維持正壓且低壓（約 3~8 bar），無氣穴且省能
    expect(down.p('CY.A').avg).toBeGreaterThan(1);
    expect(down.p('CY.A').avg).toBeLessThan(10);
  });

  it('無配衡閥時重負載失控下拉產生嚴重氣穴', () => {
    const noCB = [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-CY.A', 'CY.B-V.B')];
    const sim = build([PU, RV, G1, V43, CY], noCB, pull, { RV: 70 });
    sim.setPump(true);
    sim.setCmd('V', 1);
    const bad = measure(sim, 0.5);
    expect(bad.cyl('CY').cav).toBe(true);
    expect(bad.cyl('CY').speed).toBeGreaterThan(150);
  });

  it('先導口未接時：泵必須施加顯著更高壓力克服全背壓才能推進', () => {
    const noPilot = [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-CY.A', 'CY.B-CB.A', 'CB.B-V.B')];
    const sim = build([PU, RV, G1, V43, CB, CY], noPilot, pull, { RV: 70, CB: 55 });
    sim.setPump(true);
    sim.setCmd('V', 1);
    const m = measure(sim, 1.0);
    // 沒有先導比折減，泵壓高達約 12 bar（有先導時僅 ~4 bar）
    expect(m.p('PU.P').avg).toBeGreaterThan(10);
  });

  it('反向縮回時走單向閥旁路快速順暢回程（速度大於 120 mm/s）', () => {
    const sim = build([PU, RV, G1, V43, CB, CY], hoses, pull, { RV: 70, CB: 55 });
    sim.setPump(true);
    // 先推到伸出一段
    sim.setCmd('V', 1);
    measure(sim, 1.5);
    // 再切到縮回
    sim.setCmd('V', -1);
    const ret = measure(sim, 1.0);
    expect(-ret.cyl('CY').speed).toBeGreaterThan(120);
  });
});

describe('順序閥（Sequence Valve）物理特性', () => {
  const V43: Comp = { ...at, id: 'V', kind: 'dcv43', centre: 'closed' };
  const SEQ: Comp = { ...at, id: 'SEQ', kind: 'sequence', set: 35 };
  const C1: Comp = { ...at, id: 'C1', kind: 'cyl', stroke: 100 };
  const C2: Comp = { ...at, id: 'C2', kind: 'cyl', stroke: 150 };
  const TK: Comp = { ...at, id: 'TK', kind: 'tank' };
  const seqHoses = [
    ...base,
    ...hose(
      'PU.P-V.P',
      'V.T-PU.T',
      'V.A-C1.A',
      'C1.A-SEQ.A',
      'SEQ.B-C2.A',
      'SEQ.T-TK.T',
      'V.B-C1.B',
      'V.B-C2.B',
    ),
  ];

  it('未達設定壓力（C1 前進中）順序閥關閉；C1 夾緊受阻升壓後順序閥開啟讓 C2 前進', () => {
    // C1 碰工件在 50 mm 處產生大阻力（夾緊）
    const loads = {
      C1: { force: 50, contactAt: 0.05, contactK: 2000000 },
      C2: { force: 100 },
    };
    const sim = build([PU, RV, G1, V43, C1, C2, SEQ, TK], seqHoses, loads, { RV: 50, SEQ: 35 });
    sim.setPump(true);
    sim.setCmd('V', 1);

    // 0.3 秒：C1 正在前進（輕載，壓力約 2~5 bar < 35 bar），C2 應完全靜止
    const phase1 = measure(sim, 0.3);
    expect(phase1.cyl('C1').speed).toBeGreaterThan(40);
    expect(phase1.cyl('C2').speed).toBeLessThan(1);
    expect(phase1.p('SEQ.A').avg).toBeLessThan(15);

    // 1.5 秒：C1 已抵達 50 mm 夾緊工件，壓力衝過 35 bar，SEQ 開啟，C2 開始伸出
    const phase2 = measure(sim, 1.5);
    expect(phase2.cyl('C1').to).toBeGreaterThan(49);
    expect(phase2.cyl('C1').to).toBeLessThan(53);
    expect(phase2.cyl('C2').speed).toBeGreaterThan(30);
    expect(phase2.p('SEQ.A').end).toBeGreaterThan(35);
  });

  it('外洩口 T 若未接回油箱，內漏背壓累積阻止順序閥開啟', () => {
    // 拿掉 SEQ.T-TK.T 油管
    const noDrainHoses = seqHoses.filter((h) => !(h.a === 'SEQ.T' || h.b === 'SEQ.T'));
    const loads = {
      C1: { force: 50, contactAt: 0.05, contactK: 2000000 },
      C2: { force: 100 },
    };
    const sim = build([PU, RV, G1, V43, C1, C2, SEQ, TK], noDrainHoses, loads, { RV: 50, SEQ: 35 });
    sim.setPump(true);
    sim.setCmd('V', 1);
    const m = measure(sim, 1.5);
    // C1 到底後，因為 SEQ.T 封死，背壓使 SEQ 閥座無法開啟，C2 完全不動作
    expect(m.cyl('C1').to).toBeGreaterThan(49);
    expect(m.cyl('C2').speed).toBeLessThan(1);
  });

  it('縮回時反向流量走單向閥旁路順暢回程', () => {
    const loads = { C1: { force: 50 }, C2: { force: 50 } };
    const sim = build([PU, RV, G1, V43, C1, C2, SEQ, TK], seqHoses, loads, { RV: 50, SEQ: 35 });
    sim.setPump(true);
    // 先伸出一段
    sim.setCmd('V', 1);
    measure(sim, 2.0);
    // 再換向縮回
    sim.setCmd('V', -1);
    const ret = measure(sim, 0.8);
    // 兩缸皆順暢縮回（流量由兩缸分流，各約 40~50 mm/s；C2 走 SEQ 旁通單向閥）
    expect(-ret.cyl('C1').speed).toBeGreaterThan(35);
    expect(-ret.cyl('C2').speed).toBeGreaterThan(35);
  });
});

describe('壓力控制：減壓閥', () => {
  const V43: Comp = { ...at, id: 'V', kind: 'dcv43', centre: 'closed' };
  const PR: Comp = { ...at, id: 'PR', kind: 'reducing', set: 25 };
  const G2: Comp = { ...at, id: 'G2', kind: 'gauge' };
  const redHoses = [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-PR.A', 'PR.B-CY.A', 'PR.B-G2.P', 'PR.T-PU.T', 'V.B-CY.B')];

  it('主迴路維持 60 bar 高壓，夾緊支路二次側穩定限制在 25 bar', () => {
    // 缸伸出到 50 mm 碰到工件（大接觸剛性）
    const loads = { CY: { force: 50, contactAt: 0.05, contactK: 2000000 } };
    const sim = build([PU, RV, G1, V43, CY, PR, G2], redHoses, loads, { RV: 60, PR: 25 });
    sim.setPump(true);
    sim.setCmd('V', 1);

    // 0.3 秒：缸正在前進（輕載，二次側壓力約 2~5 bar < 25 bar）
    const phase1 = measure(sim, 0.3);
    expect(phase1.cyl('CY').speed).toBeGreaterThan(60);
    expect(phase1.p('G2.P').avg).toBeLessThan(15);

    // 1.5 秒：缸碰到工件停住，主系統壓力攀升至溢流閥 60 bar，而二次側 G2 穩定在 25 bar
    const phase2 = measure(sim, 1.5);
    expect(phase2.cyl('CY').to).toBeGreaterThan(49);
    expect(phase2.cyl('CY').to).toBeLessThan(53);
    expect(phase2.p('G1.P').end).toBeGreaterThan(59);
    expect(phase2.p('G1.P').end).toBeLessThan(62);
    expect(phase2.p('G2.P').end).toBeGreaterThan(24);
    expect(phase2.p('G2.P').end).toBeLessThan(26.5);
  });

  it('外洩口 T 若未接回油箱，背壓使減壓閥無法控壓，二次側飆升至主系統壓力', () => {
    // 移除 PR.T 外洩管路
    const noDrainHoses = redHoses.filter((h) => !(h.a === 'PR.T' || h.b === 'PR.T'));
    const loads = { CY: { force: 50, contactAt: 0.05, contactK: 2000000 } };
    const sim = build([PU, RV, G1, V43, CY, PR, G2], noDrainHoses, loads, { RV: 60, PR: 25 });
    sim.setPump(true);
    sim.setCmd('V', 1);
    const m = measure(sim, 1.5);
    // 碰到工件後，因為外洩口閉鎖，減壓閥無法節流，二次側 G2 衝高超過 35 bar（飆至 60 bar 主系統壓）
    expect(m.p('G2.P').end).toBeGreaterThan(50);
  });

  it('縮回時反向流量走單向閥旁路順暢回程', () => {
    const loads = { CY: { force: 50 } };
    const sim = build([PU, RV, G1, V43, CY, PR, G2], redHoses, loads, { RV: 60, PR: 25 });
    sim.setPump(true);
    // 先伸出
    sim.setCmd('V', 1);
    measure(sim, 1.5);
    // 換向縮回
    sim.setCmd('V', -1);
    const ret = measure(sim, 0.8);
    expect(-ret.cyl('CY').speed).toBeGreaterThan(90);
  });
});

describe('蓄壓器：充油保壓、緊急動力與手動洩壓', () => {
  const CK: Comp = { ...at, id: 'CK', kind: 'check' };
  const ACC: Comp = { ...at, id: 'ACC', kind: 'accumulator', flow: 1.0, set: 0 };
  const TK2: Comp = { ...at, id: 'TK2', kind: 'tank' };
  const G2: Comp = { ...at, id: 'G2', kind: 'gauge' };
  const V43: Comp = { ...at, id: 'V', kind: 'dcv43', centre: 'closed' };
  const CY100: Comp = { ...at, id: 'CY', kind: 'cyl', bore: 32, rod: 20, stroke: 100 };

  const accHoses = [
    ...base, // PU.P-RV.P, RV.T-PU.T, G1.P-PU.P
    ...hose(
      'PU.P-CK.A',
      'CK.B-ACC.P',
      'ACC.P-G2.P',
      'ACC.P-V.P',
      'V.T-PU.T',
      'ACC.T-TK2.T',
      'V.A-CY.A',
      'V.B-CY.B'
    ),
  ];

  it('泵啟動時充油至 50 bar，停泵後單向閥保壓', () => {
    const sim = build([PU, RV, G1, CK, ACC, TK2, G2, V43, CY100], accHoses, {}, { RV: 50 });
    sim.setPump(true);
    // 充油 10 秒使蓄壓器充飽至 50 bar
    sim.step(10);
    expect(sim.accOil('ACC')).toBeCloseTo(0.6, 1);
    expect(sim.bar('ACC.P')).toBeGreaterThan(49);
    expect(sim.bar('ACC.P')).toBeLessThan(51.5);

    // 停泵：單向閥阻止倒流，蓄壓器迴路仍維持 50 bar
    sim.setPump(false);
    sim.step(1.0);
    expect(sim.bar('PU.P')).toBeLessThan(1); // 泵端壓力洩去
    expect(sim.bar('ACC.P')).toBeGreaterThan(49); // 蓄壓器保壓成功
  });

  it('停泵狀態下，蓄壓器能提供緊急動力推動重載缸走完全程', () => {
    const loads = { CY: { force: 1500 } };
    const sim = build([PU, RV, G1, CK, ACC, TK2, G2, V43, CY100], accHoses, loads, { RV: 50 });
    sim.setPump(true);
    sim.step(10); // 充飽
    sim.setPump(false); // 模擬斷電/停機

    // 操作方向閥伸出：泵未運轉，全靠蓄壓器油液釋放能量
    sim.setCmd('V', 1);
    const m = measure(sim, 2.0);
    // 缸伸到底 100 mm
    expect(m.cyl('CY').to).toBeGreaterThan(98);
    // 釋放約 80 mL 油，氣體膨脹，壓力仍有 40 bar 以上
    expect(sim.accOil('ACC')).toBeLessThan(0.53);
    expect(sim.bar('ACC.P')).toBeGreaterThan(40);
  });

  it('打開手動洩壓閥（設定 100%），安全排放蓄壓器存油與壓力至 0 bar', () => {
    const sim = build([PU, RV, G1, CK, ACC, TK2, G2, V43, CY100], accHoses, {}, { RV: 50 });
    sim.setPump(true);
    sim.step(10);
    sim.setPump(false);

    // 開啟手動洩壓閥 100%
    sim.set('ACC', 100);
    sim.step(3.5);
    expect(sim.bar('ACC.P')).toBeLessThan(1.0);
    expect(sim.accOil('ACC')).toBeLessThan(0.01);
  });

  it('若未裝單向閥，停泵時蓄壓器油液由泵內部間隙倒流洩光', () => {
    // 移除單向閥，直接把 PU.P 接到 ACC.P
    const noCheckHoses = accHoses
      .filter((h) => !(h.a.includes('CK') || h.b.includes('CK')))
      .concat({ a: 'PU.P', b: 'ACC.P' });
    const sim = build([PU, RV, G1, ACC, TK2, G2, V43, CY100], noCheckHoses, {}, { RV: 50 });
    sim.setPump(true);
    sim.step(10);
    expect(sim.bar('ACC.P')).toBeGreaterThan(49);

    // 停泵：沒有單向閥阻擋，油液倒流洩光
    sim.setPump(false);
    sim.step(4.0);
    expect(sim.bar('ACC.P')).toBeLessThan(2.0);
    expect(sim.accOil('ACC')).toBeLessThan(0.05);
  });
});

describe('電氣油壓：電磁閥、繼電器自保持與極限開關', () => {
  const V_SOL: Comp = { ...at, id: 'V1', kind: 'dcv42sol', coil: 'single' };
  const K1: Comp = { ...at, id: 'K1', kind: 'relay', set: 1 };
  const LS1: Comp = { ...at, id: 'LS1', kind: 'limit', stroke: 180, set: 1 };
  const solHoses = [...base, ...hose('PU.P-V1.P', 'V1.T-PU.T', 'V1.A-CY.A', 'V1.B-CY.B')];

  it('K1 自保持 + LS1 常閉接點：點按 PB1 放開後自動伸到 180 mm 再彈簧復歸', () => {
    const sim = build([PU, RV, G1, V_SOL, K1, LS1, CY], solHoses, { CY: { force: 1200, friction: 100 } }, { RV: 60, K1: 1, LS1: 1 });
    sim.setPump(true);
    sim.setPB1(true);
    measure(sim, 0.35);
    sim.setPB1(false);
    const mid = measure(sim, 1.0);
    expect(sim.k1).toBe(true);
    expect(sim.y1).toBe(true);
    expect(mid.cyl('CY').to).toBeGreaterThan(60);

    const cycle = measure(sim, 3.5);
    expect(cycle.cyl('CY').max).toBeGreaterThanOrEqual(178);
    expect(sim.lsTripped).toBe(true);
    expect(cycle.cyl('CY').to).toBeLessThan(2);
    expect(sim.k1).toBe(false);
    expect(sim.y1).toBe(false);
  });

  it('未接 K1 自保持（寸動模式）：放開 PB1 後立刻斷電退回', () => {
    const sim = build([PU, RV, G1, V_SOL, K1, LS1, CY], solHoses, { CY: { force: 1200, friction: 100 } }, { RV: 60, K1: 0, LS1: 1 });
    sim.setPump(true);
    sim.setPB1(true);
    measure(sim, 0.35);
    sim.setPB1(false);
    const ret = measure(sim, 1.0);
    expect(sim.k1).toBe(false);
    expect(sim.y1).toBe(false);
    expect(ret.cyl('CY').to).toBeLessThan(2);
  });

  it('LS1 極限開關旁路：撞到 200 mm 行程終點並頂在 60 bar 溢流閥發熱', () => {
    const sim = build([PU, RV, G1, V_SOL, K1, LS1, CY], solHoses, { CY: { force: 1200, friction: 100 } }, { RV: 60, K1: 1, LS1: 0 });
    sim.setPump(true);
    sim.setPB1(true);
    measure(sim, 0.35);
    sim.setPB1(false);
    const stall = measure(sim, 4.0);
    expect(stall.cyl('CY').to).toBeGreaterThan(198);
    expect(stall.p('PU.P').end).toBeGreaterThan(59);
    expect(sim.heatKw()).toBeGreaterThan(0.35);
  });

  it('PB2 常閉停止按鈕可於行程中立刻解除自保持並復歸', () => {
    const sim = build([PU, RV, G1, V_SOL, K1, LS1, CY], solHoses, { CY: { force: 1200, friction: 100 } }, { RV: 60, K1: 1, LS1: 1 });
    sim.setPump(true);
    sim.pulsePB1(0.35);
    measure(sim, 1.2);
    expect(sim.mm('CY')).toBeGreaterThan(60);
    sim.setPB2(true);
    measure(sim, 0.1);
    sim.setPB2(false);
    expect(sim.k1).toBe(false);
    const ret = measure(sim, 1.5);
    expect(ret.cyl('CY').to).toBeLessThan(2);
  });

  it('雙電磁 4/2 閥具記憶保持特性：斷電後維持原閥位直到反向線圈激磁', () => {
    const dbl: Comp = { ...at, id: 'V1', kind: 'dcv42sol', coil: 'double' };
    const sim = build([PU, RV, G1, dbl, CY], solHoses, {}, { RV: 60 });
    sim.setPump(true);
    sim.setCmd('V1', 1);
    measure(sim, 0.3);
    sim.setCmd('V1', 0); // 線圈斷電後仍維持伸出閥位
    const ext = measure(sim, 2.5);
    expect(ext.cyl('CY').to).toBeGreaterThan(195);
    sim.setCmd('V1', -1);
    measure(sim, 0.3);
    sim.setCmd('V1', 0); // 斷電後仍維持縮回閥位
    const ret = measure(sim, 2.0);
    expect(ret.cyl('CY').to).toBeLessThan(2);
  });
});

describe('油管流量', () => {
  it('兩端各只有一條管時，管裡的流量就是泵送出的流量', () => {
    const sim = build([PU, RV, G1], base);
    sim.setPump(true);
    measure(sim, 1);
    const [toRelief, toTank, toGauge] = sim.hoseFlows();
    expect(toRelief).toBeCloseTo(sim.lpm('PU'), 2);
    expect(toTank).toBeCloseTo(sim.lpm('PU'), 2);
    expect(Math.abs(toGauge)).toBeLessThan(0.01);
  });
});

describe('雙電磁閥單次循環與連續往復（F-02）', () => {
  const V: Comp = { ...at, id: 'V1', kind: 'dcv42sol', coil: 'double' };
  const LS1: Comp = { ...at, id: 'LS1', kind: 'limit', stroke: 10, set: 1 };
  const LS2: Comp = { ...at, id: 'LS2', kind: 'limit', stroke: 180, set: 1 };
  const AUTO: Comp = { ...at, id: 'AUTO', kind: 'relay', relayMode: 'recip', set: 0 };
  const hoses = [...base, ...hose('PU.P-V1.P', 'V1.T-PU.T', 'V1.A-CY.A', 'V1.B-CY.B')];

  it('單次循環模式：輕按 PB1 後自動伸出觸發 LS2、Y2 縮回並停在原點（cycles=1）', () => {
    const sim = build([PU, RV, G1, V, CY, LS1, LS2, AUTO], hoses, { CY: { force: 0, friction: 800 } }, { RV: 60, LS1: 1, LS2: 1, AUTO: 0 });
    sim.setPump(true);
    sim.setPB1(true);
    measure(sim, 0.35);
    expect(sim.mm('CY')).toBeGreaterThan(10);
    // 放開 PB1：雙電磁定位閥保持伸出位置
    sim.setPB1(false);
    const run = measure(sim, 4.0);
    expect(run.cyl('CY').max).toBeGreaterThan(176);
    expect(run.cyl('CY').to).toBeLessThan(2);
    expect(sim.electro().cycles).toBe(1);
    expect(sim.electro().k1).toBe(false);
    // 繼續等 3 秒仍停在原點，不會重複動作
    const idle = measure(sim, 3.0);
    expect(idle.cyl('CY').max).toBeLessThan(2);
    expect(sim.electro().cycles).toBe(1);
  });

  it('連續往復模式：完成至少 2 次自動循環，按 PB2 後完成當趟回原點停止', () => {
    const sim = build([PU, RV, G1, V, CY, LS1, LS2, AUTO], hoses, { CY: { force: 0, friction: 800 } }, { RV: 60, LS1: 1, LS2: 1, AUTO: 1 });
    sim.setPump(true);
    sim.setPB1(true);
    measure(sim, 0.35);
    sim.setPB1(false);
    measure(sim, 7.6);
    expect(sim.electro().cycles).toBeGreaterThanOrEqual(2);
    expect(sim.electro().k1).toBe(true);
    // 按 PB2 停止：解除 K1 自保持，完成當前回原點後停止
    sim.setPB2(true);
    measure(sim, 0.2);
    sim.setPB2(false);
    const stop = measure(sim, 4.0);
    expect(stop.cyl('CY').to).toBeLessThan(2);
    expect(sim.electro().k1).toBe(false);
    const heldCycles = sim.electro().cycles;
    measure(sim, 3.0);
    expect(sim.electro().cycles).toBe(heldCycles);
  });

  it('LS1 斷開：即使按 PB1 也無法確認原點啟動伸出', () => {
    const sim = build([PU, RV, G1, V, CY, LS1, LS2, AUTO], hoses, { CY: { force: 0, friction: 800 } }, { RV: 60, LS1: 0, LS2: 1, AUTO: 1 });
    sim.setPump(true);
    sim.setPB1(true);
    const m = measure(sim, 0.8);
    expect(m.cyl('CY').max).toBeLessThan(2);
  });

  it('LS2 斷開：滑台伸到底撞缸並頂著 60 bar 溢流閥發熱，無法自動縮回', () => {
    const sim = build([PU, RV, G1, V, CY, LS1, LS2, AUTO], hoses, { CY: { force: 0, friction: 800 } }, { RV: 60, LS1: 1, LS2: 0, AUTO: 1 });
    sim.setPump(true);
    sim.setPB1(true);
    measure(sim, 0.35);
    sim.setPB1(false);
    const m = measure(sim, 3.5);
    expect(m.cyl('CY').to).toBeGreaterThan(198);
    expect(m.p('PU.P').end).toBeGreaterThan(55);
    expect(sim.heatKw()).toBeGreaterThan(0.35);
  });
});

describe('F-03 兩支缸順序動作與訊號重疊消除', () => {
  const V1: Comp = { ...at, id: 'V1', kind: 'dcv42sol', coil: 'double' };
  const V2: Comp = { ...at, id: 'V2', kind: 'dcv42sol', coil: 'double' };
  const CA: Comp = { ...at, id: 'CA', kind: 'cyl', bore: 32, rod: 20, stroke: 100 };
  const CB: Comp = { ...at, id: 'CB', kind: 'cyl', bore: 32, rod: 20, stroke: 120 };
  const LS1: Comp = { ...at, id: 'LS1', kind: 'limit', stroke: 8, set: 1 };
  const LS2: Comp = { ...at, id: 'LS2', kind: 'limit', stroke: 92, set: 1 };
  const LS3: Comp = { ...at, id: 'LS3', kind: 'limit', stroke: 8, set: 0 };
  const LS4: Comp = { ...at, id: 'LS4', kind: 'limit', stroke: 112, set: 0 };
  const MEM: Comp = { ...at, id: 'MEM', kind: 'relay', relayMode: 'seq2', set: 0 };
  const hoses = [
    ...base,
    ...hose('PU.P-V1.P', 'V1.T-PU.T', 'V1.A-CA.A', 'V1.B-CA.B', 'PU.P-V2.P', 'V2.T-PU.T', 'V2.A-CB.A', 'V2.B-CB.B'),
  ];
  const loads = { CA: { force: 0, friction: 600 }, CB: { force: 0, friction: 600 } };

  it('記憶繼電器啟用：完整依序執行 A+ → B+ → B− → A− 並回到原點', () => {
    const sim = build([PU, RV, G1, V1, V2, CA, CB, LS1, LS2, LS3, LS4, MEM], hoses, loads, { RV: 60, MEM: 1, LS3: 1, LS4: 1 });
    sim.setPump(true);
    sim.setPB1(true);
    const s1 = measure(sim, 0.35);
    expect(s1.cyl('CA').to).toBeGreaterThan(10);
    expect(s1.cyl('CB').to).toBeLessThan(2);
    sim.setPB1(false);

    // 等待 B+ 觸發與退刀完成
    const s2 = measure(sim, 2.8);
    expect(s2.cyl('CA').max).toBeGreaterThanOrEqual(92);
    expect(s2.cyl('CB').max).toBeGreaterThanOrEqual(112);
    expect(sim.electro().signalConflict).toBe(false);

    const s3 = measure(sim, 3.0);
    expect(s3.cyl('CB').to).toBeLessThan(2);
    expect(s3.cyl('CA').to).toBeLessThan(2);
    expect(sim.electro().cycles).toBe(1);
    expect(sim.electro().seqStep).toBe(0);
    expect(sim.electro().k1).toBe(false);
  });

  it('直連模式（MEM=0）：抵達 b1 時 a1 與 b1 訊號重疊，Y3/Y4 同時激磁鎖死', () => {
    const sim = build([PU, RV, G1, V1, V2, CA, CB, LS1, LS2, LS3, LS4, MEM], hoses, loads, { RV: 60, MEM: 0, LS3: 1, LS4: 1 });
    sim.setPump(true);
    sim.setPB1(true);
    measure(sim, 0.35);
    sim.setPB1(false);
    measure(sim, 3.5);
    const el = sim.electro();
    expect(el.signalConflict).toBe(true);
    expect(el.y3).toBe(true);
    expect(el.y4).toBe(true);
    expect(sim.mm('CB')).toBeGreaterThan(115);
    expect(sim.mm('CA')).toBeGreaterThan(95);
    expect(sim.bar('PU.P')).toBeGreaterThan(55);
  });

  it('b1（LS4）斷開：B 缸撞底停在 120 mm 並溢流發熱，無法切換 B−', () => {
    const sim = build([PU, RV, G1, V1, V2, CA, CB, LS1, LS2, LS3, LS4, MEM], hoses, loads, { RV: 60, MEM: 1, LS3: 1, LS4: 0 });
    sim.setPump(true);
    sim.setPB1(true);
    measure(sim, 0.35);
    sim.setPB1(false);
    measure(sim, 4.0);
    expect(sim.mm('CB')).toBeGreaterThan(118);
    expect(sim.electro().seqStep).toBe(2);
    expect(sim.heatKw()).toBeGreaterThan(0.35);
  });

  it('b0（LS3）斷開：B 缸縮回後 A 缸停在 100 mm，無法執行 A−', () => {
    const sim = build([PU, RV, G1, V1, V2, CA, CB, LS1, LS2, LS3, LS4, MEM], hoses, loads, { RV: 60, MEM: 1, LS3: 0, LS4: 1 });
    sim.setPump(true);
    sim.setPB1(true);
    measure(sim, 0.35);
    sim.setPB1(false);
    measure(sim, 5.0);
    expect(sim.mm('CB')).toBeLessThan(2);
    expect(sim.mm('CA')).toBeGreaterThan(95);
    expect(sim.electro().seqStep).toBe(3);
  });

  it('按停止鈕 PB2 可清除線圈與步驟狀態', () => {
    const sim = build([PU, RV, G1, V1, V2, CA, CB, LS1, LS2, LS3, LS4, MEM], hoses, loads, { RV: 60, MEM: 1, LS3: 1, LS4: 1 });
    sim.setPump(true);
    sim.setPB1(true);
    measure(sim, 0.35);
    sim.setPB1(false);
    sim.setPB2(true);
    measure(sim, 0.1);
    const el = sim.electro();
    expect(el.k1).toBe(false);
    expect(el.y1 || el.y2 || el.y3 || el.y4).toBe(false);
    expect(el.seqStep).toBe(0);
  });
});

describe('數值穩定', () => {
  it('穩定狀態下壓力不會自己抖動', () => {
    const V43: Comp = { ...at, id: 'V', kind: 'dcv43', centre: 'closed' };
    const FC: Comp = { ...at, id: 'FC', kind: 'flowctl', set: 25 };
    const PC: Comp = { ...at, id: 'PC', kind: 'pocheck' };
    const cases: [Comp[], Hose[], Record<string, Load>, number][] = [
      [[PU, RV, G1], base, {}, 0],
      [[PU, RV, G1, V43, FC, CY], [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-FC.A', 'FC.B-CY.A', 'V.B-CY.B')], { CY: { force: 1000 } }, 1],
      [[PU, RV, G1, V43, FC, CY], [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-CY.A', 'CY.B-FC.A', 'FC.B-V.B')], { CY: { force: -1500 } }, 1],
      [[PU, RV, G1, V43, PC, CY], [...base, ...hose('PU.P-V.P', 'V.T-PU.T', 'V.A-PC.A', 'PC.B-CY.A', 'V.B-CY.B', 'PC.X-V.B')], { CY: { force: 3000, friction: 0 } }, -1],
    ];
    for (const [comps, hoses, loads, cmd] of cases) {
      const sim = build(comps, hoses, loads, { RV: 60 });
      sim.setPump(true);
      if (cmd < 0) {
        sim.setCmd('V', 1);
        measure(sim, 2);
      }
      sim.setCmd('V', cmd);
      // 壓力要一點時間才站穩（節流口小，油室像一顆小彈簧）
      measure(sim, cmd < 0 ? 0.5 : 1.2);
      const m = measure(sim, 0.3);
      for (const port of ['PU.P', 'CY.A', 'CY.B'])
        if (sim.has(port)) expect(m.p(port).max - m.p(port).min, `${port} ${hoses.length}`).toBeLessThan(0.3);
    }
  });
});

