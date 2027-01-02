import { describe, expect, it } from 'vitest';
import { EXERCISES, exerciseById } from '../exercises';
import { check, emptyWork, guideAt, guideCtx, type Work } from '../exercises/run';
import { passed } from '../sim/check';
import { PORTS, type Hose } from '../sim/types';

const report = (id: string, work: Work) =>
  check(exerciseById(id)!, work)
    .flatMap((r) => r.findings.map((f) => `${f.ok ? 'ok ' : 'NO '} [${r.name}] ${f.text}`))
    .join('\n');

describe('參考接法', () => {
  for (const ex of EXERCISES)
    it(`${ex.id} ${ex.title}：全部通過`, () => {
      const results = check(ex, ex.solution);
      expect(passed(results), report(ex.id, ex.solution)).toBe(true);
      // 每一段至少說一句話，學生才知道檢查了什麼
      expect(results.some((r) => r.findings.length > 0)).toBe(true);
    });
});

describe('題目資料', () => {
  for (const ex of EXERCISES) {
    it(`${ex.id}：油管都接在存在的油口上，沒有重複`, () => {
      const ports = new Set(ex.comps.flatMap((c) => PORTS[c.kind].map((p) => `${c.id}.${p}`)));
      const all = [...ex.fixed, ...ex.solution.hoses];
      for (const hose of all) {
        expect(ports.has(hose.a), hose.a).toBe(true);
        expect(ports.has(hose.b), hose.b).toBe(true);
        expect(hose.a).not.toBe(hose.b);
      }
      const keys = all.map((x) => [x.a, x.b].sort().join('|'));
      expect(new Set(keys).size).toBe(keys.length);
      expect(new Set(ex.comps.map((c) => c.id)).size).toBe(ex.comps.length);
      for (const id of [...Object.keys(ex.levers), ...ex.knobs]) expect(ex.comps.some((c) => c.id === id), id).toBe(true);
    });
    it(`${ex.id}：空的實習台過不了，也不會當掉`, () => {
      expect(passed(check(ex, emptyWork()))).toBe(false);
    });
    it(`${ex.id}：分步引導照參考接法一步一步走得完`, () => {
      const steps = ex.guide.length;
      expect(steps).toBeGreaterThan(2);
      expect(guideAt(ex, guideCtx(ex, emptyWork(), false, false))).toBeLessThan(steps);
      // 一條一條接上去，進度只會前進
      let at = 0;
      const hoses: Hose[] = [];
      for (const hose of ex.solution.hoses) {
        hoses.push(hose);
        const now = guideAt(ex, guideCtx(ex, { hoses: [...hoses], settings: {} }, false, false));
        expect(now).toBeGreaterThanOrEqual(at);
        at = now;
      }
      expect(guideAt(ex, guideCtx(ex, ex.solution, true, true))).toBe(steps);
      // 還沒通過檢查，最後一步不能算完成
      expect(guideAt(ex, guideCtx(ex, ex.solution, true, false))).toBe(steps - 1);
      for (const g of ex.guide) for (const r of g.focus ?? []) expect(ex.comps.some((c) => r.startsWith(`${c.id}.`)), r).toBe(true);
    });
  }
});

/** 典型的錯誤：每一個都要被擋下來，而且說得出錯在哪裡 */
const swap = (hoses: Hose[], from: string, to: string): Hose[] => hoses.map((x) => ({ a: x.a === from ? to : x.a === to ? from : x.a, b: x.b === from ? to : x.b === to ? from : x.b }));
const without = (hoses: Hose[], a: string, b: string): Hose[] => hoses.filter((x) => !((x.a === a && x.b === b) || (x.a === b && x.b === a)));
const sol = (id: string) => exerciseById(id)!.solution;
const H = (a: string, b: string): Hose => ({ a, b });

const WRONG: [string, string, () => Work, string][] = [
  ['A-01', '沒接溢流閥', () => ({ hoses: [H('G1.P', 'PU.P')], settings: { RV: 50 } }), '超壓跳脫'],
  ['A-01', '溢流閥沒回油箱', () => ({ hoses: without(sol('A-01').hoses, 'RV.T', 'PU.T'), settings: { RV: 50 } }), '超壓跳脫'],
  ['A-01', '沒調壓力', () => ({ hoses: sol('A-01').hoses, settings: {} }), '目標是 50 bar'],
  ['A-01', '壓力錶沒接', () => ({ hoses: without(sol('A-01').hoses, 'G1.P', 'PU.P'), settings: { RV: 50 } }), '壓力錶沒有接在泵的出口'],
  ['A-02', '溢流閥太低', () => ({ hoses: sol('A-02').hoses, settings: {} }), '推不動 3000 N'],
  ['A-02', '溢流閥太高', () => ({ hoses: sol('A-02').hoses, settings: { RV: 100 } }), '設太高了'],
  ['A-02', '閥的 T 沒接', () => ({ hoses: without(sol('A-02').hoses, 'V1.T', 'PU.T'), settings: { RV: 35 } }), '沒有降下來'],
  ['A-02', '缸沒接', () => ({ hoses: without(sol('A-02').hoses, 'V1.A', 'CY.A'), settings: { RV: 35 } }), '平台沒有上升'],
  ['B-01', 'A、B 接反', () => ({ hoses: swap(sol('B-01').hoses, 'CY.A', 'CY.B'), settings: {} }), '接反了'],
  ['B-01', '少接 B', () => ({ hoses: without(sol('B-01').hoses, 'V1.B', 'CY.B'), settings: {} }), '沒有'],
  ['B-01', '閥沒接泵', () => ({ hoses: without(sol('B-01').hoses, 'PU.P', 'V1.P'), settings: {} }), '沒有伸出'],
  ['B-02', 'A、B 接反', () => ({ hoses: swap(sol('B-02').hoses, 'CY.A', 'CY.B'), settings: {} }), '沒有伸出'],
  ['B-02', '閥的 T 沒接', () => ({ hoses: without(sol('B-02').hoses, 'V1.T', 'PU.T'), settings: {} }), '沒有'],
  ['B-03', '用了中位全閉的閥', () => ({ hoses: sol('B-03').hoses.map((x) => H(x.a.replace('V2', 'V1'), x.b.replace('V2', 'V1'))), settings: {} }), '換成中位 P 通 T'],
  ['C-01', '開度沒調', () => ({ hoses: sol('C-01').hoses, settings: {} }), '幾乎是全速'],
  ['C-01', '節流閥方向反了', () => ({ hoses: swap(sol('C-01').hoses, 'FC.A', 'FC.B'), settings: sol('C-01').settings }), '幾乎是全速'],
  ['C-01', '裝成出口節流', () => ({ hoses: [H('V1.A', 'CY.A'), H('CY.B', 'FC.A'), H('FC.B', 'V1.B')], settings: { FC: 17 } }), '出口節流'],
  ['C-01', '開度關太小', () => ({ hoses: sol('C-01').hoses, settings: { FC: 20 } }), '開大一點'],
  ['C-01', '開度全關', () => ({ hoses: sol('C-01').hoses, settings: { FC: 0 } }), '缸沒有伸出'],
  ['C-02', '用入口節流', () => ({ hoses: [H('V1.A', 'FC.A'), H('FC.B', 'CY.A'), H('V1.B', 'CY.B')], settings: { FC: 30 } }), '進油側被抽成真空'],
  ['C-02', '沒裝節流閥', () => ({ hoses: [H('V1.A', 'CY.A'), H('V1.B', 'CY.B')], settings: {} }), '進油側被抽成真空'],
  ['C-02', '節流閥方向反了', () => ({ hoses: swap(sol('C-02').hoses, 'FC.A', 'FC.B'), settings: sol('C-02').settings }), '進油側被抽成真空'],
  ['C-02', '開度太大', () => ({ hoses: sol('C-02').hoses, settings: { FC: 40 } }), '關小一點'],
  ['C-03', '開度沒調（0%）', () => ({ hoses: sol('C-03').hoses, settings: {} }), '幾乎是全速'],
  ['C-03', '誤接成串聯入口節流', () => ({ hoses: [H('V1.A', 'TH.A'), H('TH.B', 'CY.A'), H('V1.B', 'CY.B')], settings: { TH: 25 } }), '不要把節流閥串聯'],
  ['C-03', '旁通沒接油箱', () => ({ hoses: without(sol('C-03').hoses, 'TH.B', 'TK2.T'), settings: { TH: 46 } }), '幾乎是全速'],
  ['C-03', '開度太小（太快）', () => ({ hoses: sol('C-03').hoses, settings: { TH: 30 } }), '開大一點'],
  ['C-03', '開度太大（太慢）', () => ({ hoses: sol('C-03').hoses, settings: { TH: 55 } }), '關小一點'],
  ['C-04', '開度全關（0%）', () => ({ hoses: sol('C-04').hoses, settings: { PC: 0 } }), '開度如果是 0% 請調大'],
  ['C-04', '調速閥裝反', () => ({ hoses: swap(sol('C-04').hoses, 'PC.A', 'PC.B'), settings: sol('C-04').settings }), '油走單向閥全速前進'],
  ['C-04', '開度太大（太快）', () => ({ hoses: sol('C-04').hoses, settings: { PC: 55 } }), '開度再關小一點'],
  ['C-04', '開度太小（太慢）', () => ({ hoses: sol('C-04').hoses, settings: { PC: 15 } }), '開度再開大一點'],
  ['C-04', '缸 B 口未接回', () => ({ hoses: without(sol('C-04').hoses, 'V1.B', 'CY.B'), settings: sol('C-04').settings }), '滑台未到達切削位置'],
  ['C-05', '缸 B 接回油箱（接成普通迴路）', () => ({ hoses: [H('V1.A', 'CY.A'), H('PU.T', 'CY.B')], settings: { RV: 70 } }), '這是一般伸出速度'],
  ['C-05', 'A、B 接反', () => ({ hoses: [H('V1.A', 'CY.B'), H('PU.P', 'CY.A')], settings: { RV: 70 } }), '滑台未順利縮回原點'],
  ['C-05', '沒接缸 A', () => ({ hoses: [H('PU.P', 'CY.B')], settings: { RV: 70 } }), '滑台沒有前進'],
  ['C-05', '沒接缸 B（無差動且桿側閉鎖）', () => ({ hoses: [H('V1.A', 'CY.A')], settings: { RV: 70 } }), '滑台沒有前進'],
  ['C-05', '溢流閥太低（15 bar）', () => ({ hoses: sol('C-05').hoses, settings: { RV: 15 } }), '滑台未到達重載位置'],
  ['D-01', '沒裝液控單向閥', () => ({ hoses: [H('V1.A', 'CY.A'), H('V1.B', 'CY.B')], settings: {} }), '掉回底部'],
  ['D-01', '單向閥裝反', () => ({ hoses: swap(sol('D-01').hoses, 'PC.A', 'PC.B'), settings: {} }), '升不上去'],
  ['D-01', '先導口沒接', () => ({ hoses: without(sol('D-01').hoses, 'PC.X', 'CY.B'), settings: {} }), '放不下來'],
  ['D-01', '先導口接到 A 管', () => ({ hoses: [...without(sol('D-01').hoses, 'PC.X', 'CY.B'), H('PC.X', 'V1.A')], settings: {} }), '放不下來'],
  ['E-01', '沒裝配衡閥（直連）', () => ({ hoses: [H('V1.A', 'CY.A'), H('V1.B', 'CY.B')], settings: { RV: 70 } }), '氣蝕'],
  ['E-01', '配衡閥裝反（A/B 接反）', () => ({ hoses: swap(sol('E-01').hoses, 'CB.A', 'CB.B'), settings: { CB: 55, RV: 70 } }), '無法抬升'],
  ['E-01', '先導口沒接', () => ({ hoses: without(sol('E-01').hoses, 'CB.X', 'CY.A'), settings: { CB: 55, RV: 70 } }), '先導口 X 未接'],
  ['E-01', '配衡閥設定太低（25 bar）', () => ({ hoses: sol('E-01').hoses, settings: { CB: 25, RV: 70 } }), '氣蝕'],
  ['E-01', '先導口誤接有桿腔（CY.B）', () => ({ hoses: [...without(sol('E-01').hoses, 'CB.X', 'CY.A'), H('CB.X', 'CY.B')], settings: { CB: 55, RV: 70 } }), '氣蝕'],
  ['E-02', '沒裝順序閥（直聯雙缸）', () => ({ hoses: [H('V1.A', 'C1.A'), H('V1.A', 'C2.A'), H('V1.B', 'C1.B'), H('C1.B', 'C2.B')], settings: { RV: 55, SEQ: 35 } }), '鑽孔缸提早前進'],
  ['E-02', '順序閥 A、B 口接反', () => ({ hoses: swap(sol('E-02').hoses, 'SEQ.A', 'SEQ.B'), settings: { RV: 55, SEQ: 35 } }), '檢查順序閥單向閥旁通方向'],
  ['E-02', '外洩口 T 未接回油箱（液壓鎖死）', () => ({ hoses: without(sol('E-02').hoses, 'SEQ.T', 'TK2.T'), settings: { RV: 55, SEQ: 35 } }), '外洩口 T 是否接回油箱'],
  ['E-02', '順序閥設定不符（15 bar）', () => ({ hoses: sol('E-02').hoses, settings: { RV: 55, SEQ: 15 } }), '目標 35 bar'],
  ['E-02', '溢流閥設定低於順序閥（30 bar）', () => ({ hoses: sol('E-02').hoses, settings: { RV: 30, SEQ: 35 } }), '必須高於順序閥'],
  ['E-03', '沒裝減壓閥（直連夾緊缸）', () => ({ hoses: [H('V1.A', 'C1.A'), H('V1.B', 'C1.B'), H('C1.A', 'G2.P')], settings: { RV: 60, PR: 25 } }), '工件夾碎'],
  ['E-03', '減壓閥 A、B 口接反', () => ({ hoses: swap(sol('E-03').hoses, 'PR.A', 'PR.B'), settings: { RV: 60, PR: 25 } }), '工件夾碎'],
  ['E-03', '外洩口 T 未接回油箱（先導鎖死）', () => ({ hoses: without(sol('E-03').hoses, 'PR.T', 'TK2.T'), settings: { RV: 60, PR: 25 } }), '工件夾碎'],
  ['E-03', '減壓閥設定過高（45 bar）', () => ({ hoses: sol('E-03').hoses, settings: { RV: 60, PR: 45 } }), '目標 25 bar'],
  ['E-03', '主溢流閥設定過低（30 bar）', () => ({ hoses: sol('E-03').hoses, settings: { RV: 30, PR: 25 } }), '必須高於減壓閥'],
  ['E-04', '未裝單向閥（停泵倒流洩光）', () => ({ hoses: [H('PU.P', 'ACC.P'), ...without(sol('E-04').hoses, 'PU.P', 'CK.A').filter(h => !(h.a.includes('CK') || h.b.includes('CK')))], settings: { RV: 50, ACC: 0 } }), '檢查泵出口是否有裝單向閥防止逆流'],
  ['E-04', '手動洩壓閥未關（設定 100%）', () => ({ hoses: sol('E-04').hoses, settings: { RV: 50, ACC: 100 } }), '手動洩壓閥未全關'],
  ['E-04', '洩壓口 ACC.T 未接回油箱', () => ({ hoses: without(sol('E-04').hoses, 'ACC.T', 'TK2.T'), settings: { RV: 50, ACC: 0 } }), 'T 口已接回油箱'],
  ['E-04', '單向閥裝反（CK 接反）', () => ({ hoses: swap(sol('E-04').hoses, 'CK.A', 'CK.B'), settings: { RV: 50, ACC: 0 } }), '蓄壓器充壓不足'],
  ['E-04', '主溢流閥設定過低（20 bar）', () => ({ hoses: sol('E-04').hoses, settings: { RV: 20, ACC: 0 } }), '目標 50 bar'],
  ['F-01', 'A、B 油管接反', () => ({ hoses: swap(sol('F-01').hoses, 'CY.A', 'CY.B'), settings: { K1: 1, LS1: 1 } }), '接反了'],
  ['F-01', '少接回油管（V1.T）', () => ({ hoses: without(sol('F-01').hoses, 'V1.T', 'PU.T'), settings: { K1: 1, LS1: 1 } }), '沒有伸出'],
  ['F-01', '少接進油管（PU.P）', () => ({ hoses: without(sol('F-01').hoses, 'PU.P', 'V1.P'), settings: { K1: 1, LS1: 1 } }), '沒有伸出'],
  ['F-01', '少接桿側油管（CY.B）', () => ({ hoses: without(sol('F-01').hoses, 'V1.B', 'CY.B'), settings: { K1: 1, LS1: 1 } }), '沒有伸出'],
  ['F-01', '未接通 K1 自保持（只能寸動）', () => ({ hoses: sol('F-01').hoses, settings: { K1: 0, LS1: 1 } }), 'K1 自保持接點'],
  ['F-01', 'LS1 極限開關旁路（撞底溢流）', () => ({ hoses: sol('F-01').hoses, settings: { K1: 1, LS1: 0 } }), 'LS1 極限開關處於旁路狀態'],
  ['F-02', 'A、B 油管接反', () => ({ hoses: swap(sol('F-02').hoses, 'CY.A', 'CY.B'), settings: { LS1: 1, LS2: 1, AUTO: 1 } }), '接反了'],
  ['F-02', '少接回油管（V1.T）', () => ({ hoses: without(sol('F-02').hoses, 'V1.T', 'PU.T'), settings: { LS1: 1, LS2: 1, AUTO: 1 } }), '沒有伸出'],
  ['F-02', '少接進油管（PU.P）', () => ({ hoses: without(sol('F-02').hoses, 'PU.P', 'V1.P'), settings: { LS1: 1, LS2: 1, AUTO: 1 } }), '沒有伸出'],
  ['F-02', 'LS1 原點開關未接通', () => ({ hoses: sol('F-02').hoses, settings: { LS1: 0, LS2: 1, AUTO: 1 } }), 'LS1 原點開關'],
  ['F-02', 'LS2 終點開關未接通（撞底溢流）', () => ({ hoses: sol('F-02').hoses, settings: { LS1: 1, LS2: 0, AUTO: 1 } }), 'LS2 終點極限開關未接通'],
  ['F-02', '停在單次模式（未切連續往復）', () => ({ hoses: sol('F-02').hoses, settings: { LS1: 1, LS2: 1, AUTO: 0 } }), '單次循環'],
  ['F-03', '記憶繼電器未啟用（a1/b1 訊號重疊衝突）', () => ({ hoses: sol('F-03').hoses, settings: { MEM: 0, LS3: 1, LS4: 1 } }), '訊號重疊衝突'],
  ['F-03', 'b1 極限開關未接通（B 缸撞底溢流）', () => ({ hoses: sol('F-03').hoses, settings: { MEM: 1, LS3: 1, LS4: 0 } }), 'b1 極限開關未接通'],
  ['F-03', 'b0 極限開關未接通（A 缸無法退回）', () => ({ hoses: sol('F-03').hoses, settings: { MEM: 1, LS3: 0, LS4: 1 } }), 'b0 極限開關未接通'],
  ['F-03', 'V1 的 A、B 油管接反', () => ({ hoses: swap(sol('F-03').hoses, 'CA.A', 'CA.B'), settings: { MEM: 1, LS3: 1, LS4: 1 } }), 'V1 的 A、B'],
  ['F-03', 'V2 的 A、B 油管接反', () => ({ hoses: swap(sol('F-03').hoses, 'CB.A', 'CB.B'), settings: { MEM: 1, LS3: 1, LS4: 1 } }), 'V2 的 A、B'],
  ['F-03', 'V2.T 回油管未接', () => ({ hoses: without(sol('F-03').hoses, 'V2.T', 'PU.T'), settings: { MEM: 1, LS3: 1, LS4: 1 } }), 'B 缸沒有伸出'],
];

describe('典型錯誤', () => {
  for (const [id, name, make, want] of WRONG)
    it(`${id} ${name} → 「${want}」`, () => {
      const work = make();
      const results = check(exerciseById(id)!, work);
      expect(passed(results)).toBe(false);
      const fails = results.flatMap((r) => r.findings.filter((f) => !f.ok).map((f) => f.text));
      expect(fails.some((t) => t.includes(want)), report(id, work)).toBe(true);
    });
});
