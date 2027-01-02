/** 題庫。每一題：實習台上有什麼、要做到什麼、怎麼檢查、參考接法與分步引導。 */
import { tr } from '../i18n';
import type { Step } from '../sim/check';
import type { Comp } from '../sim/types';
import { ACC, CB, CK, DSOL, FEED, G1, LS, PR, PU, RELAY, RV, SEQ, SUPPLY, SUPPLY_T, TK, f0, f1, h, need, note, type Exercise, type UnitId } from './types';

export const UNITS: { id: UnitId; title: string; text: string }[] = [
  { id: 'A', title: tr('動力與壓力'), text: tr('泵只負責送油，壓力是負載頂出來的。先學會用溢流閥把壓力關在安全範圍裡。') },
  { id: 'B', title: tr('方向控制'), text: tr('用方向閥決定油往哪邊走：伸出、縮回、停在半路，還有停下來時泵要不要休息。') },
  { id: 'C', title: tr('速度控制'), text: tr('速度由流量決定。節流閥裝在進油還是回油，遇到會自己往下掉的負載差很多。') },
  { id: 'D', title: tr('負載保持'), text: tr('滑軸閥一定會內漏。要讓負載長時間停住不下滑，得靠閥座式的閥。') },
  { id: 'E', title: tr('壓力控制'), text: tr('用壓力閥調配各支路的壓力：配衡防墜、順序動作、減壓夾緊與蓄壓保壓。') },
  { id: 'F', title: tr('電氣油壓'), text: tr('用按鈕、繼電器與極限開關控制電磁方向閥，讓油壓缸自動完成動作循環。') },
];

/** 之後要做的單元，先列在首頁讓老師與學生知道課程的全貌 */
export const PLANNED: { title: string; items: string[] }[] = [
  { title: tr('電氣油壓'), items: [tr('用 PLC 控制油壓')] },
  { title: tr('故障診斷'), items: [tr('壓力上不去'), tr('缸不動或太慢'), tr('負載下滑'), tr('油溫過高')] },
  { title: tr('綜合案例'), items: [tr('油壓沖床'), tr('堆高機升降'), tr('夾緊與鑽孔'), tr('風力機的油壓變槳與煞車')] },
];

/** 泵在方向閥正下方；壓力錶、溢流閥、油箱在左邊排成一直行 */
const base = (set: number): Comp[] => [PU(430, 520), { ...RV(210, 480, set), label: 'left' }, G1(210, 350), TK(210, 566)];

const cyl = (x: number, y: number, more: Partial<Comp> = {}): Comp => ({
  id: 'CY',
  kind: 'cyl',
  x,
  y,
  name: tr('油壓缸'),
  bore: 32,
  rod: 20,
  stroke: 200,
  ...more,
});

/* 常用的油口說明 */
const supplyGuide = [
  {
    text: tr('泵的出口 P 接到溢流閥的 P'),
    why: tr('泵是定量的：只要馬達在轉就一直送油。油沒有地方去，壓力會一路往上衝，所以第一件事永遠是裝溢流閥。'),
    focus: ['PU.P', 'RV.P'],
    done: (c: { joined(a: string, b: string): boolean }) => c.joined('PU.P', 'RV.P'),
  },
  {
    text: tr('溢流閥的 T 接回油箱（動力單元的 T）'),
    why: tr('溢流閥打開後，多出來的油要有路回油箱。'),
    focus: ['RV.T', 'PU.T'],
    done: (c: { joined(a: string, b: string): boolean }) => c.joined('RV.T', 'PU.T'),
  },
  {
    text: tr('壓力錶接到泵的出口'),
    why: tr('壓力錶量的是它接的那一點的壓力，接在泵的出口才看得到系統壓力。'),
    focus: ['G1.P', 'PU.P'],
    done: (c: { joined(a: string, b: string): boolean }) => c.joined('G1.P', 'PU.P'),
  },
];
/** 實習台上另外放了油箱符號的題目：回油接最近的那一個 */
const supplyGuideT = [
  supplyGuide[0],
  {
    ...supplyGuide[1],
    text: tr('溢流閥的 T 接回油箱：接到它下面的油箱符號'),
    why: tr('油箱符號可以畫很多個，指的都是同一個油箱。回油管接到最近的那一個，管路最短。'),
    focus: ['RV.T', 'TK.T'],
  },
  { ...supplyGuide[2], focus: ['G1.P', 'RV.P'] },
];
const checkStep = { text: tr('按「檢查」，讓系統照步驟操作一次'), done: (c: { passed: boolean }) => c.passed };

/* ------------------------------------------------------------------ */

const A01: Exercise = {
  id: 'A-01',
  unit: 'A',
  title: tr('第一件事：先裝溢流閥'),
  brief: tr('泵的出口接上溢流閥與壓力錶，把系統壓力調到 50 bar。'),
  story: tr(
    '實習台上有一台動力單元（馬達、泵與油箱）、一顆溢流閥、一支壓力錶。泵一啟動就會不停送油，油沒有出路時壓力會衝到把油管撐破，所以任何油壓迴路的第一步都是裝溢流閥。'
  ),
  goals: [tr('泵的出口接溢流閥，溢流閥回油箱'), tr('壓力錶接在泵的出口'), tr('啟動泵，把系統壓力調到 50 bar')],
  notes: [
    tr('定量泵送出的是「流量」，不是壓力。壓力是油被擋住時才頂出來的。'),
    tr('溢流閥設定多少，系統壓力最高就到多少；多的油從 T 回油箱。'),
    tr('從溢流閥回油箱的油沒有做功，壓力 × 流量全部變成熱：50 bar × 4 L/min ≈ 0.33 kW。'),
  ],
  size: [600, 480],
  comps: [PU(170, 380), RV(400, 240, 30), G1(170, 150)],
  fixed: [],
  loads: {},
  rig: { kind: 'unit' },
  levers: {},
  knobs: ['RV'],
  steps: () => [
    {
      name: tr('啟動泵，等壓力穩定'),
      act: { pump: true },
      run: 1.5,
      expect: (m) => {
        const p = m.p('PU.P').end;
        return [
          need(m.sim.joined('G1.P', 'PU.P'), tr('壓力錶接在泵的出口'), tr('壓力錶沒有接在泵的出口，讀不到系統壓力')),
          need(
            !m.fault && p > 47 && p < 53,
            tr('系統壓力 {0} bar，在目標 50 bar 附近', f0(p)),
            m.fault ? tr('壓力沒有被溢流閥限制住') : tr('系統壓力是 {0} bar，目標是 50 bar：調整溢流閥的設定', f0(p))
          ),
        ];
      },
    },
    {
      name: tr('看油往哪裡去'),
      run: 0.5,
      expect: (m) => [
        need(m.sim.lpm('RV') > 3.5, tr('泵送出的 {0} L/min 全部從溢流閥回油箱，變成 {1} kW 的熱', f1(m.sim.lpm('RV')), m.heat.toFixed(2)), tr('油沒有從溢流閥回油箱')),
      ],
    },
  ],
  solution: { hoses: [...SUPPLY], settings: { RV: 50 } },
  guide: [
    ...supplyGuide,
    { text: tr('按「啟動」讓泵轉起來，看壓力錶'), done: (c) => c.pumpOn || c.passed },
    {
      text: tr('把溢流閥調到 50 bar'),
      why: tr('轉溢流閥的調整鈕就是在改彈簧的力量：壓力要高過彈簧，閥才會打開。'),
      done: (c) => Math.abs(c.setting('RV') - 50) <= 2,
    },
    checkStep,
  ],
};

const A02: Exercise = {
  id: 'A-02',
  unit: 'A',
  title: tr('壓力由負載決定'),
  brief: tr('用單動缸把 3000 N 的重物頂起來，看壓力錶驗證 p = F ÷ A。'),
  story: tr(
    '一支單動缸（缸徑 40 mm，活塞面積 12.6 cm²）要把 3000 N 的重物頂高 150 mm。3/2 方向閥扳住時油進缸、放開時缸裡的油回油箱，重物靠自己的重量降下來。溢流閥現在只設 15 bar。'
  ),
  goals: [tr('扳住手把，平台升到頂'), tr('放開手把，平台降回底部'), tr('溢流閥調到 30～45 bar：頂得動，又不會高得離譜')],
  notes: [
    tr('帕斯卡原理：p = F ÷ A。3000 N ÷ 12.6 cm² ≈ 23.9 bar，上升時壓力錶就停在這附近，和溢流閥設多少無關。'),
    tr('溢流閥設得比負載壓力低，油全部從溢流閥跑掉，缸一動也不動。'),
    tr('缸到頂之後油沒地方去，壓力才會升到溢流閥的設定值。設定只要比負載壓力高三到八成就夠。'),
  ],
  size: [760, 620],
  comps: [
    PU(430, 520),
    { ...RV(210, 480, 15), label: 'left' },
    G1(210, 350),
    TK(210, 566),
    { id: 'V1', kind: 'dcv32', x: 430, y: 390, name: tr('3/2 方向閥'), size: 0.25 },
    { id: 'CY', kind: 'cyl1', x: 650, y: 270, name: tr('單動缸'), bore: 40, stroke: 150, rot: 270, flip: true, label: 'right' },
  ],
  fixed: [],
  loads: { CY: { force: 3000 } },
  rig: { kind: 'lift', cyl: 'CY', variant: 'single' },
  levers: { V1: { plus: tr('扳住手把（上升）') } },
  knobs: ['RV'],
  steps: () => [
    {
      name: tr('扳住手把，平台上升'),
      act: { pump: true, cmd: { V1: 1 } },
      run: 1.5,
      expect: (m) => {
        const c = m.cyl('CY');
        const p = m.p('PU.P').end;
        if (c.to > 40) return [note(tr('平台在上升，壓力 {0} bar：3000 N ÷ 12.6 cm² ≈ 23.9 bar，再加上一點摩擦與管路阻力', f0(m.p('CY.A').end)))];
        const stuck = m.sim.joined('V1.A', 'CY.A') && m.sim.joined('PU.P', 'V1.P') && p < 27 && !m.fault;
        return [
          need(
            false,
            '',
            stuck
              ? tr('壓力只有 {0} bar，推不動 3000 N 的重物（至少要 23.9 bar）：油都從溢流閥跑掉了，把溢流閥調高', f0(p))
              : tr('平台沒有上升：檢查泵 P → 方向閥 P、方向閥 A → 缸的 A 口這兩條管')
          ),
        ];
      },
    },
    {
      name: tr('升到頂之後'),
      run: 2.8,
      expect: (m) => {
        const p = m.p('PU.P').end;
        const top = m.cyl('CY').to > 149;
        return [
          need(top, tr('平台升到頂（150 mm）'), tr('平台沒有升到頂')),
          ...(top
            ? [
                need(
                  p >= 29.5 && p <= 46,
                  tr('到頂後油沒地方去，壓力升到溢流閥的設定 {0} bar', f0(p)),
                  p > 46
                    ? tr('到頂後壓力衝到 {0} bar：溢流閥設太高了，調到 30～45 bar 就夠', f0(p))
                    : tr('溢流閥設定 {0} bar 離負載壓力太近，阻力稍微大一點就頂不動：調到 30～45 bar', f0(p))
                ),
              ]
            : []),
        ];
      },
    },
    {
      name: tr('放開手把，平台下降'),
      act: { cmd: { V1: 0 } },
      run: 2.5,
      expect: (m) => [need(m.cyl('CY').to < 1, tr('重物把缸裡的油壓回油箱，平台降到底'), tr('放開手把後平台沒有降下來：方向閥的 T 要接回油箱'))],
    },
  ],
  solution: { hoses: [...SUPPLY_T, h('PU.P', 'V1.P'), h('V1.T', 'PU.T'), h('V1.A', 'CY.A')], settings: { RV: 35 } },
  guide: [
    ...supplyGuideT,
    { text: tr('泵的出口 P 也接到方向閥的 P'), why: tr('同一個油口可以插好幾條管，等於裝了三通。'), focus: ['PU.P', 'V1.P'], done: (c) => c.joined('PU.P', 'V1.P') },
    { text: tr('方向閥的 T 接回油箱'), focus: ['V1.T', 'PU.T'], done: (c) => c.joined('V1.T', 'PU.T') },
    { text: tr('方向閥的 A 接到缸的 A 口'), focus: ['V1.A', 'CY.A'], done: (c) => c.joined('V1.A', 'CY.A') },
    {
      text: tr('啟動泵、扳住手把試試看：頂不動。算一下需要多少壓力，把溢流閥調到 30～45 bar'),
      why: tr('p = F ÷ A = 3000 N ÷ 12.6 cm² ≈ 23.9 bar。溢流閥要比這個高，但不用高太多。'),
      done: (c) => c.setting('RV') >= 30 && c.setting('RV') <= 45,
    },
    checkStep,
  ],
};

const B01: Exercise = {
  id: 'B-01',
  unit: 'B',
  title: tr('雙動缸：伸出與縮回'),
  brief: tr('用 4/2 方向閥讓雙動缸伸出、縮回，比較兩個方向的速度。'),
  story: tr(
    '送料台用一支雙動缸（缸徑 32 mm、桿徑 20 mm、行程 200 mm）把工件推出去。4/2 方向閥有彈簧：放開手把時 P 通 B、A 通 T；扳住手把時 P 通 A、B 通 T。泵、溢流閥與壓力錶已經接好。'
  ),
  goals: [tr('放開手把時缸停在縮回位置'), tr('扳住手把，缸伸出到底'), tr('放開手把，缸自己縮回')],
  notes: [
    tr('速度 = 流量 ÷ 面積。泵的流量固定是 4 L/min。'),
    tr('伸出時油推的是整個活塞（8.04 cm²），縮回時扣掉活塞桿只剩 4.90 cm²，所以縮回比較快，但推力比較小。'),
    tr('看方向閥的符號：每一格是一個位置，格子裡的箭頭就是油走的路。'),
  ],
  size: [760, 620],
  comps: [...base(60), { id: 'V1', kind: 'dcv42', x: 430, y: 390, name: tr('4/2 方向閥') }, cyl(440, 130)],
  fixed: [...SUPPLY_T],
  loads: { CY: { force: 0, friction: 300 } },
  rig: { kind: 'slide', cyl: 'CY' },
  levers: { V1: { plus: tr('扳住手把（伸出）') } },
  knobs: [],
  steps: () => {
    // 伸出與縮回的速度要跨步驟比較
    const v = { out: 0, back: 0 };
    const steps: Step[] = [
      {
        name: tr('啟動泵，手把放開'),
        act: { pump: true },
        run: 1,
        expect: (m) => [
          need(m.cyl('CY').to < 2, tr('缸停在縮回位置'), tr('手把還沒扳，缸就自己伸出去了：A、B 兩條管接反了。放開時 P 通 B，B 要接到缸有活塞桿的那一側')),
        ],
      },
      {
        name: tr('扳住手把'),
        act: { cmd: { V1: 1 } },
        run: 3.2,
        expect: (m) => {
          v.out = m.cyl('CY').speed;
          return [
            need(
              m.cyl('CY').to > 199,
              tr('缸伸出到底，速度 {0} mm/s', f0(v.out)),
              m.cyl('CY').to < 20
                ? tr('扳住手把後缸沒有伸出：檢查方向閥 P 有沒有接泵、A 有沒有接到缸的 A 口，缸的 B 口有沒有經過方向閥回油箱')
                : tr('缸只伸出到 {0} mm', f0(m.cyl('CY').to))
            ),
          ];
        },
      },
      {
        name: tr('放開手把'),
        act: { cmd: { V1: 0 } },
        run: 2.5,
        expect: (m) => {
          v.back = -m.cyl('CY').speed;
          const home = m.cyl('CY').to < 1;
          return [
            need(home, tr('缸縮回到底，速度 {0} mm/s', f0(v.back)), tr('放開手把後缸沒有縮回：方向閥的 B 要接到缸的 B 口')),
            ...(home && v.out > 0 ? [note(tr('縮回（{0} mm/s）比伸出（{1} mm/s）快：流量一樣，桿側的面積比較小', f0(v.back), f0(v.out)))] : []),
          ];
        },
      },
    ];
    return steps;
  },
  solution: { hoses: [...FEED, h('V1.A', 'CY.A'), h('V1.B', 'CY.B')], settings: {} },
  guide: [
    { text: tr('泵的出口 P 接到方向閥的 P'), focus: ['PU.P', 'V1.P'], done: (c) => c.joined('PU.P', 'V1.P') },
    { text: tr('方向閥的 T 接回油箱'), focus: ['V1.T', 'PU.T'], done: (c) => c.joined('V1.T', 'PU.T') },
    { text: tr('方向閥的 A 接到缸的 A 口（沒有活塞桿的那一側）'), focus: ['V1.A', 'CY.A'], done: (c) => c.joined('V1.A', 'CY.A') },
    {
      text: tr('方向閥的 B 接到缸的 B 口（有活塞桿的那一側）'),
      why: tr('雙動缸兩邊都要接：一邊進油，另一邊的油要有路回油箱，缸才會動。'),
      focus: ['V1.B', 'CY.B'],
      done: (c) => c.joined('V1.B', 'CY.B'),
    },
    { text: tr('啟動泵，扳住手把再放開，看缸怎麼動'), done: (c) => c.pumpOn || c.passed },
    checkStep,
  ],
};

const holdSteps = (valves: string[], wantUnload: boolean): Step[] => {
  const all = (pos: number) => Object.fromEntries(valves.map((id) => [id, pos]));
  return [
    {
      name: tr('手把推到「伸出」'),
      act: { pump: true, cmd: all(1) },
      run: 1.2,
      expect: (m) => [
        need(m.cyl('CY').to > 50, tr('缸在伸出'), tr('手把推到「伸出」時缸沒有伸出：這個位置 P 通 A，A 要接到缸的 A 口，B 接缸的 B 口')),
      ],
    },
    { name: tr('手把回到中位'), act: { cmd: all(0) }, run: 0.4 },
    {
      name: tr('在中位停 4 秒'),
      run: 4,
      expect: (m) => {
        const c = m.cyl('CY');
        const p = m.p('PU.P').avg;
        const still = Math.abs(c.to - c.from) < 2 && c.to > 20 && c.to < 199;
        const out = [need(still, tr('缸停在 {0} mm 不動', f0(c.to)), tr('缸沒有停住：4 秒內從 {0} mm 跑到 {1} mm', f0(c.from), f0(c.to)))];
        if (!wantUnload) out.push(note(tr('注意：停住的時候泵出口還有 {0} bar，油全部從溢流閥回油箱，{1} kW 變成熱。下一題解決這件事。', f0(p), m.heat.toFixed(2))));
        else
          out.push(
            need(
              p < 8,
              tr('停住時泵出口只有 {0} bar，泵幾乎不出力', f1(p)),
              tr('停住時泵出口還有 {0} bar，油全部從溢流閥回油箱，{1} kW 變成熱：換成中位 P 通 T 的那顆閥', f0(p), m.heat.toFixed(2))
            )
          );
        return out;
      },
    },
    {
      name: tr('手把拉到「縮回」'),
      act: { cmd: all(-1) },
      run: 2.2,
      expect: (m) => [need(m.cyl('CY').to < 1, tr('缸縮回到底'), tr('手把拉到「縮回」時缸沒有回到底'))],
    },
  ];
};

const fourWayGuide = (valve: string) => [
  { text: tr('泵的出口 P 接到方向閥的 P'), focus: ['PU.P', `${valve}.P`], done: (c: { joined(a: string, b: string): boolean }) => c.joined('PU.P', `${valve}.P`) },
  { text: tr('方向閥的 T 接回油箱'), focus: [`${valve}.T`, 'PU.T'], done: (c: { joined(a: string, b: string): boolean }) => c.joined(`${valve}.T`, 'PU.T') },
  { text: tr('方向閥的 A 接缸的 A 口，B 接缸的 B 口'), focus: [`${valve}.A`, 'CY.A', `${valve}.B`, 'CY.B'], done: (c: { joined(a: string, b: string): boolean }) => c.joined(`${valve}.A`, 'CY.A') && c.joined(`${valve}.B`, 'CY.B') },
];

const B02: Exercise = {
  id: 'B-02',
  unit: 'B',
  title: tr('4/3 閥：停在半路'),
  brief: tr('用三位置的方向閥，讓缸可以停在行程中間的任何位置。'),
  story: tr(
    '滑台要能停在任何位置對準工件。4/2 閥只有兩個位置，缸不是伸到底就是縮到底。換成 4/3 閥：多了一個中位，這一顆的中位四個油口全部封住（中位全閉），缸兩邊的油被關住，就停在原地。'
  ),
  goals: [tr('手把推到「伸出」，缸伸出'), tr('手把回中位，缸停在半路不動'), tr('手把拉到「縮回」，缸縮回到底')],
  notes: [
    tr('4/3 的意思是 4 個油口、3 個位置。中間那一格畫的是中位時油口怎麼通。'),
    tr('中位全閉：P、T、A、B 都封住。缸停得住，但泵的油無路可走，只能頂開溢流閥。'),
    tr('泵在最高壓力下把全部的油擠過溢流閥，是最耗電、最會發熱的狀態。'),
  ],
  size: [760, 620],
  comps: [...base(60), { id: 'V1', kind: 'dcv43', centre: 'closed', x: 430, y: 390, name: tr('4/3 閥（中位全閉）') }, cyl(440, 130)],
  fixed: [...SUPPLY_T],
  loads: { CY: { force: 0, friction: 300 } },
  rig: { kind: 'slide', cyl: 'CY' },
  levers: { V1: { plus: tr('伸出'), minus: tr('縮回') } },
  knobs: [],
  steps: () => holdSteps(['V1'], false),
  solution: { hoses: [...FEED, h('V1.A', 'CY.A'), h('V1.B', 'CY.B')], settings: {} },
  guide: [...fourWayGuide('V1'), { text: tr('啟動泵，把手把推到「伸出」，走到一半回中位'), done: (c) => c.pumpOn || c.passed }, checkStep],
};

const B03: Exercise = {
  id: 'B-03',
  unit: 'B',
  title: tr('中位卸載：停住時讓泵休息'),
  brief: tr('兩顆 4/3 閥中位不同。選對的那一顆，缸停住時泵的壓力要降到 8 bar 以下。'),
  story: tr(
    '上一題缸停住的時候，泵還頂著 60 bar 把油擠過溢流閥，機台一停就在燒電、加熱油箱。實習台上現在有兩顆 4/3 閥：一顆中位全閉，一顆中位 P 通 T（中位卸載）。只用其中一顆。'
  ),
  goals: [tr('缸可以伸出、縮回，回中位時停在半路'), tr('停住的時候，泵出口的壓力低於 8 bar')],
  notes: [
    tr('中位卸載（P 通 T，A、B 封住）：缸一樣被關住，泵的油直接回油箱，壓力只剩管路阻力。'),
    tr('功率 = 壓力 × 流量。同樣 4 L/min，60 bar 是 0.4 kW，1 bar 不到 0.01 kW。'),
    tr('選方向閥時先問：停下來的時候，缸要鎖住還是放鬆？泵要保持壓力還是卸載？'),
  ],
  size: [900, 650],
  comps: [
    PU(460, 560),
    { ...RV(210, 495, 60), label: 'left' },
    { ...G1(210, 400), label: 'left' },
    TK(210, 585),
    { id: 'V1', kind: 'dcv43', centre: 'closed', x: 320, y: 320, name: tr('4/3 閥（中位全閉）'), label: 'left' },
    { id: 'V2', kind: 'dcv43', centre: 'tandem', x: 600, y: 320, name: tr('4/3 閥（中位 P 通 T）') },
    cyl(465, 130),
  ],
  fixed: [...SUPPLY_T],
  loads: { CY: { force: 0, friction: 300 } },
  rig: { kind: 'slide', cyl: 'CY' },
  levers: { V1: { plus: tr('伸出'), minus: tr('縮回') }, V2: { plus: tr('伸出'), minus: tr('縮回') } },
  knobs: [],
  steps: () => holdSteps(['V1', 'V2'], true),
  solution: { hoses: [h('PU.P', 'V2.P'), h('V2.T', 'PU.T'), h('V2.A', 'CY.A'), h('V2.B', 'CY.B')], settings: {} },
  guide: [
    {
      text: tr('看兩顆閥中間那一格：哪一顆在中位時 P 和 T 是通的？'),
      why: tr('中位全閉的那一格畫四個封住的短橫線；中位卸載的那一格，P 和 T 之間畫了一條通路。'),
      done: (c) => c.joined('PU.P', 'V2.P') || c.joined('PU.P', 'V1.P'),
    },
    ...fourWayGuide('V2'),
    { text: tr('啟動泵，讓缸停在半路，看壓力錶是不是掉到接近 0'), done: (c) => c.pumpOn || c.passed },
    checkStep,
  ],
};

const FC = (x: number, y: number, more: Partial<Comp> = {}): Comp => ({ id: 'FC', kind: 'flowctl', x, y, name: tr('單向節流閥'), set: 100, range: [0, 100], ...more });
const PC = (x: number, y: number, more: Partial<Comp> = {}): Comp => ({ id: 'PC', kind: 'pcflow', x, y, name: tr('調速閥'), set: 35, range: [0, 100], ...more });
const V43 = (x: number, y: number): Comp => ({ id: 'V1', kind: 'dcv43', centre: 'closed', x, y, name: tr('4/3 閥（中位全閉）') });

const C01: Exercise = {
  id: 'C-01',
  unit: 'C',
  title: tr('入口節流：慢慢進給'),
  brief: tr('在進油路裝單向節流閥，把伸出速度調到 20～30 mm/s，縮回照樣全速。'),
  story: tr(
    '鑽孔進給要慢、退刀要快。缸伸出時頂著 1000 N 的切削阻力。把單向節流閥裝在缸的進油口：伸出時油被節流口限制，縮回時油走旁邊的單向閥，不受限制。方向閥的進油與回油已經接好。'
  ),
  goals: [tr('伸出速度調到 20～30 mm/s'), tr('縮回速度維持在 100 mm/s 以上'), tr('節流閥裝在進油這一側（入口節流）')],
  notes: [
    tr('單向節流閥的符號裡有一個節流口和一顆單向閥。A → B 只能走節流口，B → A 單向閥會打開。'),
    tr('泵還是送 4 L/min，缸只吃得下一部分，多的油只能頂開溢流閥回油箱，所以進給時泵壓等於溢流閥設定。'),
    tr('節流口流過多少油，看開度也看兩端的壓差。負載變重，壓差變小，速度就會變慢。'),
  ],
  size: [760, 620],
  comps: [...base(60), V43(430, 390), FC(350, 262, { rot: 270, label: 'left' }), cyl(440, 130)],
  fixed: [...SUPPLY_T, ...FEED],
  loads: { CY: { force: 1000, friction: 100 } },
  rig: { kind: 'slide', cyl: 'CY', variant: 'drill' },
  levers: { V1: { plus: tr('伸出（進給）'), minus: tr('縮回（退刀）') } },
  knobs: ['FC'],
  steps: () => [
    {
      name: tr('手把推到「伸出」，量進給速度'),
      act: { pump: true, cmd: { V1: 1 } },
      run: 3,
      expect: (m) => {
        const v = m.cyl('CY').speed;
        const back = m.p('CY.B').avg;
        if (m.cyl('CY').to < 2) return [need(false, '', tr('缸沒有伸出：方向閥 A → 節流閥 → 缸的 A 口，以及方向閥 B → 缸的 B 口，都要接起來。節流閥開度是 0 的話油也過不去'))];
        return [
          need(
            v >= 20 && v <= 30,
            tr('進給速度 {0} mm/s，在 20～30 mm/s 之內', f0(v)),
            v > 70
              ? tr('進給速度 {0} mm/s，幾乎是全速：節流口沒有擋到進油。檢查方向（A → B 才會節流）和開度', f0(v))
              : v > 30
                ? tr('進給速度 {0} mm/s，目標 20～30 mm/s：開度再關小一點', f0(v))
                : tr('進給速度 {0} mm/s，目標 20～30 mm/s：開度再開大一點', f0(v))
          ),
          need(
            back < 15,
            tr('泵壓 {0} bar：缸吃不下的油從溢流閥回油箱', f0(m.p('PU.P').avg)),
            tr('桿側壓力升到 {0} bar：現在節流的是回油（出口節流）。這一題要把節流閥裝在缸的 A 口這一側', f0(back))
          ),
        ];
      },
    },
    { name: tr('繼續伸到底'), run: 9 },
    {
      name: tr('手把拉到「縮回」，量退刀速度'),
      act: { cmd: { V1: -1 } },
      run: 2.2,
      expect: (m) => {
        const v = -m.cyl('CY').speed;
        return [
          need(
            v > 100 && m.cyl('CY').to < 1,
            tr('退刀速度 {0} mm/s，油走單向閥全速回來', f0(v)),
            tr('退刀只有 {0} mm/s：回程應該走單向閥。單向節流閥的方向反了，或是裝到不該節流的那條管', f0(v))
          ),
        ];
      },
    },
  ],
  solution: { hoses: [h('V1.A', 'FC.A'), h('FC.B', 'CY.A'), h('V1.B', 'CY.B')], settings: { FC: 25 } },
  guide: [
    {
      text: tr('方向閥的 A 接到單向節流閥的 A'),
      why: tr('油從 A 進去、B 出來的方向會被節流。'),
      focus: ['V1.A', 'FC.A'],
      done: (c) => c.joined('V1.A', 'FC.A'),
    },
    { text: tr('單向節流閥的 B 接到缸的 A 口'), focus: ['FC.B', 'CY.A'], done: (c) => c.joined('FC.B', 'CY.A') },
    { text: tr('方向閥的 B 直接接到缸的 B 口'), focus: ['V1.B', 'CY.B'], done: (c) => c.joined('V1.B', 'CY.B') },
    {
      text: tr('啟動泵、推到「伸出」，一邊看速度一邊調節流閥的開度，調到 20～30 mm/s'),
      why: tr('現場也是這樣調：先全開，讓缸動起來，再慢慢關小。'),
      done: (c) => c.setting('FC') < 100 && c.pumpOn,
    },
    checkStep,
  ],
};

const C02: Exercise = {
  id: 'C-02',
  unit: 'C',
  title: tr('出口節流：管住會往下掉的負載'),
  brief: tr('缸朝下吊著重物。節流閥要裝在回油側，下降速度才控制得住。'),
  story: tr(
    '壓床的滑塊吊在缸的下面，連模具重 1500 N。要它慢慢往下走（缸伸出），重物卻會自己拖著缸往下掉。用上一題的入口節流試試看就知道：進油被限制了，缸還是被重物拉著跑，進油那一側被抽成真空。這一題把節流閥改裝在回油側。'
  ),
  goals: [tr('下降（缸伸出）速度調到 20～30 mm/s，而且不能被負載拖著跑'), tr('回中位時停得住'), tr('上升（缸縮回）速度在 100 mm/s 以上')],
  notes: [
    tr('負載的方向和運動方向相同，叫負向負載。這時候要擋的是「出去的油」，所以節流閥裝在回油側。'),
    tr('入口節流擋不住負向負載：缸跑得比進油快，進油側壓力掉到真空，油裡的空氣被拉出來，這就是氣穴。'),
    tr('出口節流時桿側壓力會比泵壓還高：泵從上面推、重物也往下拉，全部壓在面積比較小的桿側。選油管與缸的耐壓時要算進去。'),
  ],
  size: [800, 620],
  comps: [...base(60), V43(430, 390), FC(540, 272, { rot: 180 }), cyl(660, 150, { rot: 90, label: 'right' })],
  fixed: [...SUPPLY_T, ...FEED],
  loads: { CY: { force: -1500, friction: 60 } },
  rig: { kind: 'ram', cyl: 'CY' },
  levers: { V1: { plus: tr('下降（伸出）'), minus: tr('上升（縮回）') } },
  knobs: ['FC'],
  steps: () => [
    {
      name: tr('手把推到「下降」，量速度'),
      act: { pump: true, cmd: { V1: 1 } },
      run: 3,
      expect: (m) => {
        const c = m.cyl('CY');
        if (c.to < 2) return [need(false, '', tr('滑塊沒有往下走：方向閥 A 要接缸的 A 口，缸的 B 口要經過節流閥回到方向閥的 B。節流閥開度是 0 的話油出不來'))];
        if (c.cav)
          return [
            need(
              false,
              '',
              tr('重物拖著缸往下衝（{0} mm/s），進油側被抽成真空：節流閥沒有擋住缸 B 口出來的油。出口節流的接法是「缸的 B → 節流閥的 A，節流閥的 B → 方向閥的 B」', f0(c.speed))
            ),
          ];
        return [
          need(
            c.speed >= 20 && c.speed <= 30,
            tr('下降速度 {0} mm/s，在 20～30 mm/s 之內，沒有被負載拖著跑', f0(c.speed)),
            c.speed > 30 ? tr('下降速度 {0} mm/s，目標 20～30 mm/s：開度再關小一點', f0(c.speed)) : tr('下降速度 {0} mm/s，目標 20～30 mm/s：開度再開大一點', f0(c.speed))
          ),
          note(tr('桿側壓力 {0} bar，比泵壓 {1} bar 還高：這就是出口節流的增壓', f0(m.p('CY.B').avg), f0(m.p('PU.P').avg))),
        ];
      },
    },
    { name: tr('手把回到中位'), act: { cmd: { V1: 0 } }, run: 0.4 },
    {
      name: tr('在中位停 3 秒'),
      run: 3,
      expect: (m) => {
        const c = m.cyl('CY');
        return [need(Math.abs(c.to - c.from) < 2 && c.to < 199, tr('滑塊停在 {0} mm', f0(c.to)), tr('滑塊沒有停住：3 秒內從 {0} mm 跑到 {1} mm', f0(c.from), f0(c.to)))];
      },
    },
    {
      name: tr('手把拉到「上升」'),
      act: { cmd: { V1: -1 } },
      run: 2.5,
      expect: (m) => {
        const v = -m.cyl('CY').speed;
        return [need(v > 100 && m.cyl('CY').to < 1, tr('上升速度 {0} mm/s，油走單向閥全速進缸', f0(v)), tr('上升只有 {0} mm/s：往上時油應該走單向閥。單向節流閥的方向反了', f0(v)))];
      },
    },
  ],
  solution: { hoses: [h('V1.A', 'CY.A'), h('CY.B', 'FC.A'), h('FC.B', 'V1.B')], settings: { FC: 15 } },
  guide: [
    { text: tr('方向閥的 A 直接接到缸的 A 口（上面那一側）'), focus: ['V1.A', 'CY.A'], done: (c) => c.joined('V1.A', 'CY.A') },
    {
      text: tr('缸的 B 口接到單向節流閥的 A'),
      why: tr('下降時油從缸的 B 口出來。讓它走 A → B 的方向，才會被節流。'),
      focus: ['CY.B', 'FC.A'],
      done: (c) => c.joined('CY.B', 'FC.A'),
    },
    { text: tr('單向節流閥的 B 接到方向閥的 B'), focus: ['FC.B', 'V1.B'], done: (c) => c.joined('FC.B', 'V1.B') },
    { text: tr('啟動泵、推到「下降」，把開度調到速度落在 20～30 mm/s'), done: (c) => c.setting('FC') < 100 && c.pumpOn },
    checkStep,
  ],
};

const C03: Exercise = {
  id: 'C-03',
  unit: 'C',
  title: tr('旁通節流：不靠溢流閥降速'),
  brief: tr('把節流閥並聯在主油路與油箱之間，讓多的油在負載壓力直接回油箱，省電又少發熱。'),
  story: tr(
    '入口節流時泵壓一直頂在 60 bar，多的油全從溢流閥白白變成熱。換個接法：讓方向閥直通油壓缸，另拉一條分支經過節流閥回油箱（旁通節流）。滑台前半段頂著 1200 N 前進，走到 110 mm 碰到工件後阻力越來越大，觀察壓力與速度的變化。'
  ),
  goals: [
    tr('前半段進給速度調到 25～35 mm/s'),
    tr('進給時溢流閥保持關閉，泵壓低於 35 bar（不靠溢流閥分油）'),
    tr('碰到工件負載變重時，觀察到速度明顯變慢（旁通節流的限制）'),
  ],
  notes: [
    tr('旁通節流把節流閥並聯在主油路與油箱之間：多的油在負載壓力（約 20 bar）直接回油箱，不用頂開 60 bar 的溢流閥，效率較高、發熱較小。'),
    tr('調整方向和入口節流相反：節流閥開度越大，旁通洩掉的油越多，缸就走得越慢。'),
    tr('代價是速度受負載影響很大：負載一加重、油壓一升高，從旁通跑掉的油變多，缸的速度就掉下來。要穩住速度得靠下一題的調速閥。'),
  ],
  size: [860, 620],
  comps: [
    PU(540, 520),
    { ...RV(175, 480, 60), label: 'left' },
    G1(175, 350),
    TK(175, 566),
    { id: 'TH', kind: 'throttle', x: 340, y: 465, name: tr('節流閥'), set: 0, range: [0, 100], rot: 90, label: 'left' },
    { ...TK(340, 566), id: 'TK2' },
    V43(540, 360),
    cyl(540, 130),
  ],
  fixed: [...SUPPLY_T, ...FEED],
  loads: { CY: { force: 1200, friction: 80, contactAt: 0.11, contactK: 25000 } },
  rig: { kind: 'slide', cyl: 'CY', variant: 'drill' },
  levers: { V1: { plus: tr('伸出（進給）'), minus: tr('縮回（退刀）') } },
  knobs: ['TH'],
  steps: () => {
    const v = { light: 0 };
    return [
      {
        name: tr('手把推到「伸出」，量輕載進給速度與泵壓'),
        act: { pump: true, cmd: { V1: 1 } },
        run: 2.5,
        expect: (m) => {
          const c = m.cyl('CY');
          const p = m.p('PU.P').avg;
          if (c.to < 2)
            return [
              need(
                false,
                '',
                tr('缸沒有伸出：方向閥 A → 缸的 A 口、方向閥 B → 缸的 B 口要接好；如果節流閥開太大把油全洩光了，開度要關小一點')
              ),
            ];
          if (p > 45 || m.sim.lpm('RV') > 0.3)
            return [
              need(
                false,
                '',
                tr('泵壓升到 {0} bar、溢流閥打開了：不要把節流閥串聯在進油管裡。旁通節流要把方向閥直通油壓缸，節流閥並聯在泵出口與油箱之間', f0(p))
              ),
            ];
          v.light = c.speed;
          return [
            need(
              v.light >= 25 && v.light <= 35,
              tr('輕載進給速度 {0} mm/s，泵壓只有 {1} bar，溢流閥保持關閉', f0(v.light), f0(p)),
              v.light > 70
                ? tr('進給速度 {0} mm/s，幾乎是全速：節流閥沒有把多餘的油旁通回油箱。檢查泵出口 → 節流閥 → 油箱，並把開度調大', f0(v.light))
                : v.light > 35
                  ? tr('進給速度 {0} mm/s，目標 25～35 mm/s：旁通節流閥開度再開大一點，讓多一點油分流回油箱', f0(v.light))
                  : tr('進給速度 {0} mm/s，目標 25～35 mm/s：旁通節流閥開度再關小一點，留多一點油給油壓缸', f0(v.light))
            ),
          ];
        },
      },
      { name: tr('滑台前進直到碰到工件'), run: 1.8 },
      {
        name: tr('重載切削段：觀察壓力上升與速度下降'),
        run: 2.5,
        expect: (m) => {
          const vHeavy = m.cyl('CY').speed;
          const pHeavy = m.p('PU.P').avg;
          return [
            need(
              v.light >= 25 && vHeavy > 2 && vHeavy < v.light - 5,
              tr('碰到工件後壓力升到 {0} bar，速度掉到 {1} mm/s：這就是旁通節流受負載影響大的特性', f0(pHeavy), f0(vHeavy)),
              tr('沒有測到重載減速的效果：確認節流閥接在旁通分支，並把輕載速度調在 25～35 mm/s')
            ),
            need(
              m.sim.lpm('RV') < 0.2,
              tr('即使重載，溢流閥仍未開啟（溢流發熱 0.00 kW）'),
              tr('溢流閥開啟了（{0} L/min）：檢查節流閥是否誤接在主路串聯', f1(m.sim.lpm('RV')))
            ),
          ];
        },
      },
      {
        name: tr('手把拉到「縮回」，退回起點'),
        act: { cmd: { V1: -1 } },
        run: 2.8,
        expect: (m) => [
          need(
            m.cyl('CY').to < 1,
            tr('滑台順利縮回到底（退刀速度 {0} mm/s）', f0(-m.cyl('CY').speed)),
            tr('滑台沒有縮回到底：檢查方向閥 B → 缸 B 口與節流閥開度')
          ),
        ],
      },
    ];
  },
  solution: { hoses: [h('V1.A', 'CY.A'), h('V1.B', 'CY.B'), h('PU.P', 'TH.A'), h('TH.B', 'TK2.T')], settings: { TH: 46 } },
  guide: [
    { text: tr('方向閥的 A 直接接到缸的 A 口'), focus: ['V1.A', 'CY.A'], done: (c) => c.joined('V1.A', 'CY.A') },
    {
      text: tr('方向閥的 B 直接接到缸的 B 口'),
      why: tr('旁通節流不把節流閥串在缸的前後，主油路直通油壓缸。'),
      focus: ['V1.B', 'CY.B'],
      done: (c) => c.joined('V1.B', 'CY.B'),
    },
    {
      text: tr('泵的出口 P 拉一條分支接到節流閥的 A'),
      why: tr('從高壓進油路分出一條旁路，讓多餘的油在負載壓力下先洩走。'),
      focus: ['PU.P', 'TH.A'],
      done: (c) => c.joined('PU.P', 'TH.A') || c.joined('PU.P', 'TH.B'),
    },
    {
      text: tr('節流閥的 B 接回下面的油箱'),
      focus: ['TH.B', 'TK2.T'],
      done: (c) =>
        c.joined('TH.B', 'TK2.T') ||
        c.joined('TH.B', 'PU.T') ||
        c.joined('TH.B', 'TK.T') ||
        c.joined('TH.A', 'TK2.T') ||
        c.joined('TH.A', 'PU.T') ||
        c.joined('TH.A', 'TK.T'),
    },
    {
      text: tr('啟動泵、推到「伸出」，慢慢把節流閥開度調大，讓前半段速度落在 25～35 mm/s'),
      why: tr('旁通開得越大，洩回油箱的油越多，缸就走得越慢；看壓力錶會停在 20 bar 左右，溢流閥完全沒開。'),
      done: (c) => c.setting('TH') > 0 && c.pumpOn,
    },
    checkStep,
  ],
};

const C04: Exercise = {
  id: 'C-04',
  unit: 'C',
  title: tr('調速閥：負載變了速度不變'),
  brief: tr('鑽孔滑台碰到工件時切削阻力暴增。換上壓力補償調速閥，不管負載怎麼變，進給速度都維持穩定。'),
  story: tr(
    '鑽孔加工時，滑台頂著 800 N 輕載前進，走到 100 mm 碰到工件後切削阻力暴增到 2800 N。上一題的普通節流閥在負載增加時速度會大幅掉下來，導致刀具加工表面粗糙甚至卡死。這一題在進油路換裝「壓力補償調速閥」：內建壓力補償器自動感測負載，把節流口前後壓差鎖定在 4 bar，無論空載或重載切削，進給速度都始終如一。'
  ),
  goals: [
    tr('輕載進給速度調到 20～28 mm/s'),
    tr('碰到工件重載後，進給速度依然維持在 18～26 mm/s（速度降幅小於 15%）'),
    tr('退刀（缸縮回）時油走單向閥快速回程（大於 90 mm/s）'),
  ],
  notes: [
    tr('普通節流閥流量 Q = K·√Δp，當負載壓力升高時，節流口前後壓差 Δp 變小，進給速度大幅下滑。'),
    tr('壓力補償調速閥在節流口前串聯減壓補償閥芯，透過先導通道偵測節流口後方的負載壓力，自動維持節流口前後壓差恆定（約 4 bar），因此流量與負載壓力無關。'),
    tr('調速閥內部並聯一顆單向閥：A → B 進入調速與補償，B → A 則自由倒流，確保鑽孔後能全速退刀。'),
  ],
  size: [760, 620],
  comps: [...base(60), V43(430, 390), PC(350, 262, { rot: 270, label: 'left' }), cyl(440, 130)],
  fixed: [...SUPPLY_T, ...FEED],
  loads: { CY: { force: 800, friction: 100, contactAt: 0.1, contactK: 20000 } },
  rig: { kind: 'slide', cyl: 'CY', variant: 'drill' },
  levers: { V1: { plus: tr('伸出（進給）'), minus: tr('縮回（退刀）') } },
  knobs: ['PC'],
  steps: () => {
    const v = { light: 0, heavy: 0 };
    return [
      {
        name: tr('手把推到「伸出」，量輕載進給速度'),
        act: { pump: true, cmd: { V1: 1 } },
        run: 2.5,
        expect: (m) => {
          const c = m.cyl('CY');
          if (c.to < 2)
            return [
              need(
                false,
                '',
                tr('滑台沒有伸出：方向閥 A 要接調速閥的 A 口，調速閥的 B 口接缸的 A 口；開度如果是 0% 請調大')
              ),
            ];
          if (c.speed > 50)
            return [
              need(
                false,
                '',
                tr('進給速度高達 {0} mm/s，油走單向閥全速前進：調速閥方向裝反了。A 口接方向閥 A，B 口接缸 A', f0(c.speed))
              ),
            ];
          v.light = c.speed;
          return [
            need(
              v.light >= 20 && v.light <= 28,
              tr('輕載進給速度 {0} mm/s，在目標 20～28 mm/s 範圍內', f0(v.light)),
              v.light > 28
                ? tr('進給速度 {0} mm/s，目標 20～28 mm/s：調速閥開度再關小一點', f0(v.light))
                : tr('進給速度 {0} mm/s，目標 20～28 mm/s：調速閥開度再開大一點', f0(v.light))
            ),
          ];
        },
      },
      {
        name: tr('繼續伸出碰到工件，量重載進給速度'),
        run: 3.5,
        expect: (m) => {
          const c = m.cyl('CY');
          v.heavy = c.speed;
          const drop = v.light > 0 ? (v.light - v.heavy) / v.light : 0;
          return [
            need(
              c.to > 105,
              tr('滑台伸展至 {0} mm，已接觸工件進行重載切削', f0(c.to)),
              tr('滑台未到達切削位置：請確認進給路徑')
            ),
            need(
              v.heavy >= 18 && v.heavy <= 26 && drop < 0.15,
              tr('重載進給速度 {0} mm/s（降幅僅 {1}%）：壓力補償維持速度穩定！', f0(v.heavy), f0(drop * 100)),
              tr('重載速度掉到 {0} mm/s（降幅 {1}%）：檢查是否誤用普通節流閥或迴路洩漏', f0(v.heavy), f0(drop * 100))
            ),
          ];
        },
      },
      {
        name: tr('手把拉到「縮回」，量退刀速度'),
        act: { cmd: { V1: -1 } },
        run: 2.2,
        expect: (m) => {
          const backSpeed = -m.cyl('CY').speed;
          return [
            need(
              m.cyl('CY').to < 2 && backSpeed > 90,
              tr('退刀速度 {0} mm/s，油走旁通單向閥全速縮回到底', f0(backSpeed)),
              tr('退刀速度只有 {0} mm/s：退刀時油應該走單向閥自由回流。檢查方向閥 B → 缸 B 是否接妥', f0(backSpeed))
            ),
          ];
        },
      },
    ];
  },
  solution: { hoses: [h('V1.A', 'PC.A'), h('PC.B', 'CY.A'), h('V1.B', 'CY.B')], settings: { PC: 35 } },
  guide: [
    { text: tr('方向閥的 A 接到調速閥的 A 口'), focus: ['V1.A', 'PC.A'], done: (c) => c.joined('V1.A', 'PC.A') },
    {
      text: tr('調速閥的 B 口接到缸的 A 口'),
      why: tr('伸出時油從 A 流入調速閥，經過壓力補償器與節流口從 B 口出來。'),
      focus: ['PC.B', 'CY.A'],
      done: (c) => c.joined('PC.B', 'CY.A'),
    },
    { text: tr('方向閥的 B 接到缸的 B 口'), focus: ['V1.B', 'CY.B'], done: (c) => c.joined('V1.B', 'CY.B') },
    {
      text: tr('啟動泵、推到「伸出」，把調速閥開度調到 35% 左右（速度落在 20～28 mm/s）'),
      done: (c) => c.setting('PC') > 0 && c.pumpOn,
    },
    checkStep,
  ],
};

const C05: Exercise = {
  id: 'C-05',
  unit: 'C',
  title: tr('差動迴路：快速前進'),
  brief: tr('把油壓缸桿側的回油導回進油端，流量相加讓伸出速度加倍，但推力跟著變小。'),
  story: tr(
    '工具機滑台在尚未碰到工件前，需要以極快的速度走完空行程（快速前進），以縮短加工週期。如果選用大排量泵，不但耗能而且體積龐大。差動迴路巧妙地利用雙動單桿缸無桿腔與有桿腔的面積差：將有桿腔（桿側 B 口）的回油直接導回無桿腔（頭側 A 口）的進油管，泵流量與排出流量匯合，使活塞以超過普通進給兩倍的超高速快速前進。但由於兩端同時承受系統壓力，有效受力面積縮減為活塞桿截面積，遇到重載阻力便會停滯。'
  ),
  goals: [
    tr('差動快速伸出速度達到 190～230 mm/s（比一般伸出快兩倍以上）'),
    tr('了解推力受限：遇到 2500 N 重載時差動推力不足而停滯，溢流閥打開'),
    tr('放開手把快速縮回，縮回速度達到 120～150 mm/s'),
  ],
  notes: [
    tr('普通伸出速度 v = Q / A（約 83 mm/s），縮回速度 v = Q / a（約 136 mm/s）。'),
    tr('差動連接時，桿側排出的油 Q_rod = v·a 重新注入頭側：Q_total = Q_p + Q_rod = v·A，推導得出 v_diff = Q_p / (A - a) = Q_p / A_rod（約 212 mm/s），速度暴增 2.5 倍！'),
    tr('推力代價：頭側推力 F_A = p·A，桿側阻力 F_B = p·a，淨推力僅為 F_net = p·(A - a) = p·A_rod。溢流閥設在 70 bar 時，最大差動推力僅約 2200 N，因此無法推動 2500 N 重載。'),
    tr('差動迴路是典型的「以力量換取速度」應用，適合用於空行程快速接近工件，接觸工件後再切換為一般高推力迴路。'),
  ],
  size: [760, 620],
  comps: [
    ...base(70),
    { id: 'V1', kind: 'dcv32', x: 430, y: 390, name: tr('3/2 方向閥') },
    cyl(440, 130),
  ],
  fixed: [...SUPPLY_T, ...FEED],
  loads: { CY: { force: 200, friction: 50, contactAt: 0.1, contactK: 60000 } },
  rig: { kind: 'slide', cyl: 'CY' },
  levers: { V1: { plus: tr('扳住（差動快速前進）') } },
  knobs: ['RV'],
  steps: () => {
    let fastSpeed = 0;
    return [
      {
        name: tr('扳住手把「差動快速前進」，量空載快速前進速度'),
        act: { pump: true, cmd: { V1: 1 } },
        run: 0.45,
        expect: (m) => {
          const c = m.cyl('CY');
          fastSpeed = c.speed;
          if (c.to < 5) {
            return [
              need(
                false,
                '',
                tr('滑台沒有前進：檢查方向閥 A 是否接缸 A，缸 B 是否接到泵壓力線（PU.P）')
              ),
            ];
          }
          if (fastSpeed < 120) {
            return [
              need(
                false,
                '',
                tr('伸出速度只有 {0} mm/s，這是一般伸出速度：請確認缸 B 口有確實接回泵壓力線形成差動', f0(fastSpeed))
              ),
            ];
          }
          return [
            need(
              fastSpeed >= 190 && fastSpeed <= 230,
              tr('差動快速伸出速度高達 {0} mm/s（一般速度的 2.5 倍！），符合目標 190～230 mm/s', f0(fastSpeed)),
              tr('差動速度為 {0} mm/s，未在 190～230 mm/s 範圍：請檢查管路與溢流閥設定', f0(fastSpeed))
            ),
          ];
        },
      },
      {
        name: tr('繼續推進接觸重載，觀察差動推力不足而停滯'),
        run: 0.8,
        expect: (m) => {
          const c = m.cyl('CY');
          const p = m.p('PU.P').end;
          return [
            need(
              c.to > 120 && c.to < 150,
              tr('滑台接觸重載後停在 {0} mm 停滯：驗證差動推力 F = p·A_rod 受限！', f0(c.to)),
              c.to >= 150
                ? tr('滑台衝過了重載位置（目前在 {0} mm）：請確認負載設定', f0(c.to))
                : tr('滑台未到達重載位置：目前在 {0} mm，請確認管路接法', f0(c.to))
            ),
            need(
              p >= 68,
              tr('系統壓力升至 {0} bar（溢流閥全開釋放）：差動淨推力不足以推動重載', f0(p)),
              tr('系統壓力為 {0} bar：溢流閥應保持在 70 bar 附近', f0(p))
            ),
          ];
        },
      },
      {
        name: tr('放開手把，量快速縮回速度'),
        act: { cmd: { V1: 0 } },
        run: 1.2,
        expect: (m) => {
          const c = m.cyl('CY');
          const backSpeed = -c.speed;
          return [
            need(
              c.to < 2,
              tr('手把放開後滑台順利縮回原點（0 mm）'),
              tr('滑台未順利縮回原點：目前在 {0} mm，請確認方向閥 T 口已接回油箱', f0(c.to))
            ),
            need(
              backSpeed >= 120 && backSpeed <= 150,
              tr('縮回速度為 {0} mm/s，符合目標 120～150 mm/s', f0(backSpeed)),
              tr('縮回速度為 {0} mm/s：請確認管路通暢', f0(backSpeed))
            ),
          ];
        },
      },
    ];
  },
  solution: { hoses: [h('V1.A', 'CY.A'), h('PU.P', 'CY.B')], settings: { RV: 70 } },
  guide: [
    {
      text: tr('方向閥的 A 接到缸的 A 口（頭側無桿腔）'),
      why: tr('扳住方向閥時，泵的壓力油經由 A 口注入缸的頭側。'),
      focus: ['V1.A', 'CY.A'],
      done: (c) => c.joined('V1.A', 'CY.A'),
    },
    {
      text: tr('泵的出口 P 接到缸的 B 口（桿側有桿腔）'),
      why: tr('這是差動迴路最關鍵的一條管！將桿側直接連至泵壓力線，前進時桿側回油匯入進油端，縮回時則提供回程動力。'),
      focus: ['PU.P', 'CY.B'],
      done: (c) => c.joined('PU.P', 'CY.B') || c.joined('V1.P', 'CY.B'),
    },
    {
      text: tr('啟動泵，扳住手把觀察超高速前進與重載停滯，放開手把縮回'),
      why: tr('差動前進速度達到 210 mm/s（一般伸出僅 83 mm/s），但在 100 mm 遇到重載阻力時推力不足停滯。'),
      done: (c) => c.pumpOn || c.passed,
    },
    checkStep,
  ],
};

const D01: Exercise = {
  id: 'D-01',
  unit: 'D',
  title: tr('液控單向閥：鎖住負載'),
  brief: tr('升降台頂著 4000 N 要停一分鐘不下滑。在缸和方向閥之間裝液控單向閥。'),
  story: tr(
    '升降台頂著 4000 N 的重物，升到定位後要停著等人上下料。方向閥的滑軸和閥體之間有間隙，油會一點一點漏過去，重物就慢慢往下沉。液控單向閥是閥座式的，關上就不漏；要放下來的時候，用另一條管的壓力（先導口 X）把它頂開。'
  ),
  goals: [tr('升降台升得上去'), tr('手把回中位後撐住 60 秒，下滑不到 0.5 mm'), tr('手把拉到「下降」時放得下來')],
  notes: [
    tr('液控單向閥：A → B 自由通過；B → A 平常不通，先導口 X 有壓力才會被頂開。'),
    tr('先導口接到缸的另一側：下降時那一條管有壓力，剛好用來開閥。'),
    tr('搭配的方向閥中位要讓 A、B 通油箱（中位浮動）。如果中位把油關住，先導口的壓力洩不掉，單向閥就關不緊。'),
    tr('很重的負載用液控單向閥放下來容易一頓一頓，實際上會再加節流閥或改用配衡閥。'),
  ],
  size: [800, 620],
  comps: [
    PU(380, 520),
    { ...RV(190, 480, 80), label: 'left' },
    G1(190, 350),
    TK(190, 566),
    { id: 'V1', kind: 'dcv43', centre: 'float', x: 380, y: 390, name: tr('4/3 閥（中位浮動）') },
    { id: 'PC', kind: 'pocheck', x: 520, y: 298, name: tr('液控單向閥'), flip: true, label: 'below' },
    cyl(670, 270, { rot: 270, flip: true, label: 'right' }),
  ],
  fixed: [...SUPPLY_T, ...FEED],
  loads: { CY: { force: 4000 } },
  rig: { kind: 'lift', cyl: 'CY', variant: 'double' },
  levers: { V1: { plus: tr('上升'), minus: tr('下降') } },
  knobs: [],
  steps: () => [
    {
      name: tr('手把推到「上升」'),
      act: { pump: true, cmd: { V1: 1 } },
      run: 1.5,
      expect: (m) => [
        need(m.cyl('CY').to > 80, tr('升降台在上升，壓力 {0} bar', f0(m.p('CY.A').end)), tr('升降台升不上去：液控單向閥自由通過的方向是 A → B，B 要朝向缸的 A 口；方向閥的 B 接缸的 B 口')),
      ],
    },
    { name: tr('手把回到中位'), act: { cmd: { V1: 0 } }, run: 0.5 },
    {
      name: tr('撐住 60 秒'),
      run: 60,
      expect: (m) => {
        const c = m.cyl('CY');
        const drop = c.from - c.to;
        return [
          need(
            drop < 0.5 && c.from > 50,
            tr('60 秒後還在 {0} mm，沒有下滑', f0(c.to)),
            c.to < 1
              ? tr('重物掉回底部了：這顆方向閥中位是 A、B 通油箱，要靠液控單向閥擋在缸的 A 口前面')
              : tr('60 秒下滑了 {0} mm：缸的 A 口和方向閥之間要隔著液控單向閥，而且先導口不能留著壓力', f1(drop))
          ),
        ];
      },
    },
    {
      name: tr('手把拉到「下降」'),
      act: { cmd: { V1: -1 } },
      run: 3,
      expect: (m) => [
        need(
          m.cyl('CY').to < 1,
          tr('先導壓力把單向閥頂開，升降台降到底'),
          tr('放不下來：液控單向閥要靠先導口 X 的壓力才會反向打開。X 要接到下降時有壓力的那條管（方向閥 B 到缸 B 口）')
        ),
      ],
    },
  ],
  solution: { hoses: [h('V1.A', 'PC.A'), h('PC.B', 'CY.A'), h('V1.B', 'CY.B'), h('PC.X', 'CY.B')], settings: {} },
  guide: [
    { text: tr('方向閥的 A 接到液控單向閥的 A'), focus: ['V1.A', 'PC.A'], done: (c) => c.joined('V1.A', 'PC.A') },
    {
      text: tr('液控單向閥的 B 接到缸的 A 口'),
      why: tr('上升時油從 A 往 B 自由通過；停下來時缸裡的油想從 B 往 A 回去，被閥座擋住。'),
      focus: ['PC.B', 'CY.A'],
      done: (c) => c.joined('PC.B', 'CY.A'),
    },
    { text: tr('方向閥的 B 接到缸的 B 口'), focus: ['V1.B', 'CY.B'], done: (c) => c.joined('V1.B', 'CY.B') },
    {
      text: tr('先導口 X 也接到方向閥 B 這條管'),
      why: tr('下降時這條管有壓力，壓力經過 X 把單向閥頂開，缸裡的油才出得來。'),
      focus: ['PC.X', 'V1.B'],
      done: (c) => c.joined('PC.X', 'V1.B'),
    },
    { text: tr('啟動泵，升到一半回中位，再放下來'), done: (c) => c.pumpOn || c.passed },
    checkStep,
  ],
};

const E01: Exercise = {
  id: 'E-01',
  unit: 'E',
  title: tr('配衡閥：穩穩放下重物'),
  brief: tr('立式壓床吊著 2000 N 重物下壓，用先導式配衡閥建立背壓防墜與消除氣蝕。'),
  story: tr(
    '立式壓床或吊臂的滑塊極重（2000 N 下壓負載）。下行時負載自重會拉著活塞往前衝，如果沒有配衡閥在回油路建立背壓，進油追不上活塞速度會產生嚴重的氣蝕（真空負壓），更會失控墜落。利用先導式配衡閥設定 55 bar 背壓穩穩托住負載，並以 3:1 先導比引導平穩下行，縮回時則經由內建單向閥快速抬升。'
  ),
  goals: [
    tr('下行受控平穩（速度 70～95 mm/s，無氣蝕失速）'),
    tr('方向閥回中位可靠托住負載，下滑小於 0.5 mm'),
    tr('縮回時油流經單向閥自由快速抬升（速度 > 120 mm/s）'),
  ],
  notes: [
    tr('超打負載（Overrunning Load）：外力方向與活塞運動方向相同時，必須在回油路上建立背壓以防失控。'),
    tr('配衡閥設定壓力通常為負載誘發壓力的 1.3 倍（本例負載壓約 38 bar，設定 55 bar），確保中位穩固托住。'),
    tr('先導比（Pilot Ratio 3:1）：下行時泵只需在無桿腔建立約 4～6 bar 的先導壓力，即可頂開配衡閥，節能且平順。'),
    tr('內建反向單向閥：活塞上升縮回時，液壓油經單向閥自由旁通，不產生額外背壓。'),
  ],
  size: [800, 620],
  comps: [
    PU(380, 520),
    { ...RV(190, 480, 70), label: 'left' },
    G1(190, 350),
    TK(190, 566),
    { id: 'V1', kind: 'dcv43', centre: 'tandem', x: 380, y: 390, name: tr('4/3 閥'), label: 'left' },
    CB(530, 300, 55, { rot: 180, label: 'below' }),
    cyl(680, 230, { rot: 90, label: 'right' }),
  ],
  fixed: [...SUPPLY_T, ...FEED],
  loads: { CY: { force: -2000, friction: 60 } },
  rig: { kind: 'ram', cyl: 'CY' },
  levers: { V1: { plus: tr('下行'), minus: tr('抬升') } },
  knobs: ['CB', 'RV'],
  steps: () => [
    {
      name: tr('手把推到「下行」'),
      act: { pump: true, cmd: { V1: 1 } },
      run: 1.5,
      expect: (m) => {
        const c = m.cyl('CY');
        const pA = m.p('CY.A').end;
        return [
          need(!m.fault, tr('系統壓力正常受控'), tr('系統超壓跳脫：配衡閥可能反接或先導口未接')),
          need(c.to > 80, tr('壓床滑塊平穩下行（目前位置 {0} mm）', f0(c.to)), tr('滑塊沒有正常下行')),
          need(
            !c.cav && c.speed > 65 && c.speed < 110,
            tr('下行速度 {0} mm/s，先導口引導受控平穩，無氣蝕失速', f0(c.speed)),
            c.cav
              ? tr('下行發生氣蝕（進油追不上負載）：回油路必須加裝配衡閥產生背壓')
              : tr('下行速度異常（{0} mm/s）：檢查配衡閥先導口 X 是否接到進油管', f0(c.speed))
          ),
          need(pA > 0.5, tr('進油腔壓力為正（{0} bar），油膜飽滿', f1(pA)), tr('進油腔出現真空負壓')),
          need(
            pA < 8.0,
            tr('下行先導進油壓力僅 {0} bar，平順節能', f1(pA)),
            tr('下行進油壓力高達 {0} bar：先導口 X 未接或壓力不足，需泵高壓硬頂', f1(pA))
          ),
        ];
      },
    },
    { name: tr('手把回到中位'), act: { cmd: { V1: 0 } }, run: 0.5 },
    {
      name: tr('中位可靠支撐 3 秒'),
      run: 3.0,
      expect: (m) => {
        const c = m.cyl('CY');
        const drop = Math.abs(c.to - c.from);
        const pB = m.p('CY.B').end;
        return [
          need(
            drop < 0.5,
            tr('3 秒後下滑僅 {0} mm，配衡閥完全閉鎖托住重載', f1(drop)),
            tr('中位下滑過大（{0} mm）：配衡閥設定壓力可能低於負載壓力（38 bar）或閥門反接', f1(drop))
          ),
          need(pB > 32, tr('有桿腔保持背壓 {0} bar 支撐負載', f0(pB)), tr('支撐壓力不足')),
        ];
      },
    },
    {
      name: tr('手把拉到「抬升」'),
      act: { cmd: { V1: -1 } },
      run: 1.5,
      expect: (m) => {
        const c = m.cyl('CY');
        const v = Math.abs(c.speed);
        return [
          need(c.to < 30, tr('滑塊順利抬升復位（目前位置 {0} mm）', f0(c.to)), tr('滑塊無法抬升')),
          need(v > 110, tr('油流經單向閥自由旁通，抬升速度達 {0} mm/s', f0(v)), tr('抬升速度偏慢：檢查單向閥旁通方向')),
        ];
      },
    },
  ],
  solution: {
    hoses: [h('V1.A', 'CY.A'), h('CY.B', 'CB.A'), h('CB.B', 'V1.B'), h('CB.X', 'CY.A')],
    settings: { CB: 55, RV: 70 },
  },
  guide: [
    {
      text: tr('方向閥的 A 口接到油壓缸的 A 口（無桿腔）'),
      why: tr('下行推動滑塊的主進油路。'),
      focus: ['V1.A', 'CY.A'],
      done: (c) => c.joined('V1.A', 'CY.A'),
    },
    {
      text: tr('油壓缸的 B 口（有桿腔）接到配衡閥的 A 口'),
      why: tr('負載重力誘發的油壓進入配衡閥 A 口，平常被錐閥閥座牢牢擋住。'),
      focus: ['CY.B', 'CB.A'],
      done: (c) => c.joined('CY.B', 'CB.A'),
    },
    {
      text: tr('配衡閥的 B 口接到方向閥的 B 口'),
      why: tr('下行時開啟的背壓油流回方向閥 T 回油箱；抬升時進油則由此進入經單向閥自由旁通。'),
      focus: ['CB.B', 'V1.B'],
      done: (c) => c.joined('CB.B', 'V1.B'),
    },
    {
      text: tr('配衡閥的先導口 X 接到下行進油管（CY.A）'),
      why: tr('下行時利用進油壓力以 3:1 先導比協助頂開配衡閥，實現節能平順受控。'),
      focus: ['CB.X', 'CY.A'],
      done: (c) => c.joined('CB.X', 'CY.A') || c.joined('CB.X', 'V1.A'),
    },
    {
      text: tr('設定配衡閥 55 bar（負載壓約 38 bar 的 1.3 倍）'),
      why: tr('設定過低會下滑失控，過高則需要極大先導壓力。'),
      done: (c) => c.setting('CB') >= 50 && c.setting('CB') <= 65,
    },
    {
      text: tr('啟動泵，測試下行、中位可靠支撐與抬升'),
      done: (c) => c.pumpOn || c.passed,
    },
    checkStep,
  ],
};

const E02: Exercise = {
  id: 'E-02',
  unit: 'E',
  title: tr('順序閥：先夾緊再加工'),
  brief: tr('雙缸系統以順序閥設定開啟壓力，夾緊達到壓力後加工缸才伸出。'),
  story: tr(
    '自動化夾具與鑽孔加工站中，工件必須先被夾緊缸（C1）牢牢夾持達到設定夾緊力（壓力攀升至 35 bar 以上），鑽孔進給缸（C2）才能前進加工，避免工件在未夾緊時被旋轉刀具打飛。加工完畢後，換向閥切換縮回，兩缸需藉由順序閥內部單向閥旁通，迅速退回原點。'
  ),
  goals: [
    tr('主進油路同時接夾緊缸 C1.A 與順序閥進口 SEQ.A'),
    tr('順序閥出口 SEQ.B 接鑽孔進給缸 C2.A，外洩口 SEQ.T 必須接回油箱'),
    tr('方向閥 B 口接回兩缸有桿腔（C1.B 與 C2.B）'),
    tr('設定溢流閥 55 bar、順序閥 35 bar'),
    tr('手把切至「進給」：夾緊缸先伸出夾住工件，壓力達到 35 bar 後鑽孔缸才開始伸出'),
    tr('手把切至「縮回」：兩缸順利退回原點'),
  ],
  notes: [
    tr('順序閥是壓力控制閥的一種，進口先導感知壓力，達到調定值時閥芯打開，讓次級支路通油。'),
    tr('順序閥出口接有執行元件（C2），出口壓力可能很高，因此先導彈簧腔必須由獨立的外洩口（T 口）直接接回油箱，若未接或堵塞會造成液壓鎖死無法開啟。'),
    tr('反向油流藉由並聯的單向閥自由旁通，使鑽孔缸縮回時不需克服順序閥彈簧阻力。'),
    tr('系統主溢流閥設定（55 bar）必須高於順序閥設定（35 bar），否則順序閥永遠無法穩定開啟。'),
  ],
  size: [860, 620],
  comps: [
    PU(240, 520),
    { ...RV(100, 480, 55), label: 'left' },
    G1(100, 350),
    TK(100, 566),
    { id: 'V1', kind: 'dcv43', centre: 'closed', x: 240, y: 390, name: tr('4/3 閥'), label: 'left' },
    { id: 'C1', kind: 'cyl', x: 470, y: 150, name: tr('夾緊缸 C1'), bore: 32, rod: 20, stroke: 100, label: 'above' },
    { ...SEQ(470, 310, 35), label: 'left' },
    { id: 'TK2', kind: 'tank', x: 470, y: 440, name: tr('油箱') },
    { id: 'G2', kind: 'gauge', x: 650, y: 310, name: tr('鑽孔壓力錶') },
    { id: 'C2', kind: 'cyl', x: 720, y: 150, name: tr('鑽孔缸 C2'), bore: 32, rod: 20, stroke: 150, label: 'above' },
  ],
  fixed: [...SUPPLY_T, ...FEED],
  loads: {
    C1: { force: 80, contactAt: 0.05, contactK: 2000000, friction: 30 },
    C2: { force: 150, friction: 50 },
  },
  rig: { kind: 'clampDrill', cyl: 'C1', cyl2: 'C2' },
  levers: { V1: { plus: tr('進給（夾緊＋鑽孔）'), minus: tr('縮回原點') } },
  knobs: ['SEQ', 'RV'],
  steps: () => [
    {
      name: tr('確認溢流閥 55 bar 與順序閥 35 bar'),
      run: 0.5,
      expect: (m) => {
        const setRV = m.sim.settings['RV'] ?? 55;
        const setSEQ = m.sim.settings['SEQ'] ?? 35;
        return [
          need(!m.fault, tr('系統無超壓'), tr('系統超壓跳脫')),
          need(setRV >= 50 && setRV <= 60, tr('主溢流閥設定 55 bar 正常'), tr('主溢流閥設定不符（目標 55 bar，目前 {0} bar）', f0(setRV))),
          need(setSEQ >= 30 && setSEQ <= 40, tr('順序閥設定 35 bar 正常'), tr('順序閥設定不符（目標 35 bar，目前 {0} bar）', f0(setSEQ))),
          need(setRV > setSEQ + 10, tr('溢流閥壓力高於順序閥，壓差充裕'), tr('溢流閥設定過低，必須高於順序閥 10 bar 以上')),
        ];
      },
    },
    {
      name: tr('手把推到「進給」：夾緊缸先動作並接觸工件'),
      act: { pump: true, cmd: { V1: 1 } },
      run: 0.7,
      expect: (m) => {
        const c1 = m.cyl('C1');
        const c2 = m.cyl('C2');
        const p1A = m.p('C1.A').end;
        return [
          need(!m.fault, tr('系統壓力正常'), tr('系統超壓跳脫：檢查順序閥或管路')),
          need(c1.to >= 48, tr('夾緊缸 C1 先伸出接觸工件（目前 {0} mm）', f0(c1.to)), tr('夾緊缸 C1 未能順利伸出')),
          need(
            c2.to < 10,
            tr('順序閥有效阻斷：鑽孔缸 C2 尚未動作（目前 {0} mm）', f0(c2.to)),
            tr('鑽孔缸提早前進（{0} mm）：工件未夾緊就開始加工，可能發生工件飛出危險！檢查順序閥是否未接或設定過低', f0(c2.to))
          ),
          need(p1A >= 30, tr('夾緊缸接觸工件建立夾持壓力（{0} bar）', f0(p1A)), tr('夾緊缸腔壓不足（{0} bar）', f0(p1A))),
        ];
      },
    },
    {
      name: tr('持續進給：順序閥開啟，鑽孔缸前進加工到位'),
      run: 2.2,
      expect: (m) => {
        const c1 = m.cyl('C1');
        const c2 = m.cyl('C2');
        const p2A = m.p('C2.A').end;
        return [
          need(c1.to >= 49 && c1.to <= 54, tr('夾緊缸持續穩固夾持工件（位置 {0} mm）', f0(c1.to)), tr('夾緊缸夾持位置異常')),
          need(
            c2.to >= 140,
            tr('鑽孔缸 C2 順利伸出鑽孔到位（位置 {0} mm）', f0(c2.to)),
            tr('鑽孔缸 C2 未能伸出到位（目前 {0} mm）：檢查順序閥是否開啟或外洩口 T 是否接回油箱', f0(c2.to))
          ),
          need(p2A > 3.0, tr('鑽孔缸進油壓力正常（{0} bar）', f0(p2A)), tr('鑽孔缸進油壓力不足')),
        ];
      },
    },
    {
      name: tr('手把拉到「縮回」：兩缸順利退回原點'),
      act: { cmd: { V1: -1 } },
      run: 2.0,
      expect: (m) => {
        const c1 = m.cyl('C1');
        const c2 = m.cyl('C2');
        return [
          need(c1.to <= 5, tr('夾緊缸 C1 順利縮回原點（位置 {0} mm）', f0(c1.to)), tr('夾緊缸未能縮回原點')),
          need(c2.to <= 5, tr('鑽孔缸 C2 經單向閥旁通順利縮回原點（位置 {0} mm）', f0(c2.to)), tr('鑽孔缸未能縮回：檢查順序閥單向閥旁通方向')),
        ];
      },
    },
  ],
  solution: {
    hoses: [
      h('V1.A', 'C1.A'),
      h('C1.A', 'SEQ.A'),
      h('SEQ.B', 'C2.A'),
      h('SEQ.B', 'G2.P'),
      h('SEQ.T', 'TK2.T'),
      h('V1.B', 'C1.B'),
      h('C1.B', 'C2.B'),
    ],
    settings: { RV: 55, SEQ: 35 },
  },
  guide: [
    {
      text: tr('方向閥 A 口接到夾緊缸 C1 的 A 口'),
      why: tr('主進油路推動夾緊缸伸出夾持工件。'),
      focus: ['V1.A', 'C1.A'],
      done: (c) => c.joined('V1.A', 'C1.A'),
    },
    {
      text: tr('夾緊缸 C1.A 分接一條油管到順序閥進口 SEQ.A'),
      why: tr('順序閥內部先導感知進口壓力；當夾緊缸頂住工件、壓力升高時，順序閥才會開啟。'),
      focus: ['C1.A', 'SEQ.A'],
      done: (c) => c.joined('C1.A', 'SEQ.A') || c.joined('V1.A', 'SEQ.A'),
    },
    {
      text: tr('順序閥出口 SEQ.B 接到鑽孔缸 C2 的 A 口'),
      why: tr('順序閥開啟後，壓力油由此流向鑽孔缸推動進給。'),
      focus: ['SEQ.B', 'C2.A'],
      done: (c) => c.joined('SEQ.B', 'C2.A'),
    },
    {
      text: tr('鑽孔壓力錶 G2 接到順序閥出口 SEQ.B'),
      why: tr('監測鑽孔缸進油壓力與順序閥開啟狀態。'),
      focus: ['G2.P', 'SEQ.B'],
      done: (c) => c.joined('G2.P', 'SEQ.B') || c.joined('G2.P', 'C2.A'),
    },
    {
      text: tr('順序閥外洩口 SEQ.T 接回油箱（TK2.T）'),
      why: tr('順序閥二次側有負載壓力，彈簧腔必須接獨立外洩油管回油箱，否則背壓會導致閥芯液壓鎖死無法開啟！'),
      focus: ['SEQ.T', 'TK2.T'],
      done: (c) => c.joined('SEQ.T', 'TK2.T') || c.joined('SEQ.T', 'TK.T') || c.joined('SEQ.T', 'PU.T'),
    },
    {
      text: tr('方向閥 B 口接至兩缸有桿腔（C1.B 與 C2.B）'),
      why: tr('縮回時壓力油同時送入兩缸有桿腔；C2 的無桿腔回油可經順序閥內部單向閥自由旁通回方向閥 T。'),
      focus: ['V1.B', 'C1.B'],
      done: (c) => (c.joined('V1.B', 'C1.B') || c.joined('V1.B', 'C2.B')) && c.joined('C1.B', 'C2.B'),
    },
    {
      text: tr('設定溢流閥 55 bar、順序閥 35 bar'),
      why: tr('夾緊負載壓力達到 35 bar 順序閥開啟，主系統限壓 55 bar 確保足夠壓差。'),
      done: (c) => c.setting('RV') >= 50 && c.setting('RV') <= 60 && c.setting('SEQ') >= 30 && c.setting('SEQ') <= 40,
    },
    {
      text: tr('啟動泵，依序測試夾緊、鑽孔與縮回'),
      done: (c) => c.pumpOn || c.passed,
    },
    checkStep,
  ],
};

const E03: Exercise = {
  id: 'E-03',
  unit: 'E',
  title: tr('減壓閥：一個泵兩種壓力'),
  brief: tr('主系統 60 bar 高壓下，利用減壓閥將夾緊支路降為 25 bar，保護易碎薄壁工件。'),
  story: tr(
    '工廠液壓站的主系統壓力設定在 60 bar，以供應重載工作台或大噸位沖孔。但加工站上的薄壁鋁合金工件非常脆弱，夾緊力過大會直接被壓凹壓裂（極限承壓 35 bar）。為了避免為了夾緊專門多配一顆泵，工程師在夾緊缸迴路上加裝「定差/定壓減壓閥（Pressure Reducing Valve）」，將二次側壓力恆定限制在 25 bar。退回時，藉由減壓閥內部的單向閥旁通，讓油液快速反向回流。'
  ),
  goals: [
    tr('方向閥 A 口接至減壓閥進口 PR.A'),
    tr('減壓閥出口 PR.B 接至夾緊缸無桿腔 C1.A 與二次側壓力錶 G2.P'),
    tr('減壓閥外洩口 PR.T 必須獨立接回油箱（TK2.T）'),
    tr('方向閥 B 口接回夾緊缸有桿腔 C1.B'),
    tr('設定主溢流閥 60 bar、減壓閥 25 bar'),
    tr('手把切至「進給夾緊」：主系統升至 60 bar，夾緊缸夾住工件且壓力穩定維持在 25 bar，工件完好無損'),
    tr('手把切至「縮回」：油液經由減壓閥單向閥旁通，夾緊缸快速縮回原點'),
  ],
  notes: [
    tr('減壓閥是「常開型（Normally Open）」壓力控制閥，先導油引自出口（二次側 B 口）。出口壓力未達調定值時閥口全開；達到 25 bar 時閥芯關小節流，維持出口壓力恆定。'),
    tr('減壓閥出口若無流量（例如夾緊缸頂死停住），先導微量洩油會經由外洩口 T 流回油箱。若 T 口未接或堵塞，彈簧腔壓力升高會導致閥口無法關閉，二次側壓力會直接飆升至主系統的 60 bar，壓毀工件！'),
    tr('減壓閥並聯有一顆反向單向閥，使油壓缸縮回時油液不必反向通過減壓閥口，能以最小阻力順利退回。'),
    tr('主系統溢流閥設定值（60 bar）必須高於減壓閥調定值（25 bar）至少 10~15 bar 以上，否則減壓閥無足夠壓差進行穩定調壓。'),
  ],
  size: [840, 620],
  comps: [
    PU(360, 520),
    { ...RV(180, 480, 60), label: 'left' },
    G1(180, 350),
    TK(180, 566),
    { id: 'V1', kind: 'dcv43', centre: 'closed', x: 360, y: 390, name: tr('4/3 閥'), label: 'left' },
    { ...PR(530, 310, 25), label: 'left' },
    { id: 'TK2', kind: 'tank', x: 530, y: 440, name: tr('油箱') },
    { id: 'G2', kind: 'gauge', x: 700, y: 310, name: tr('夾緊壓力錶') },
    { id: 'C1', kind: 'cyl', x: 700, y: 150, name: tr('夾緊缸 C1'), bore: 32, rod: 20, stroke: 100, label: 'above' },
  ],
  fixed: [...SUPPLY_T, ...FEED],
  loads: {
    C1: { force: 60, contactAt: 0.05, contactK: 2000000, friction: 30 },
  },
  rig: { kind: 'clampDrill', cyl: 'C1', variant: 'reducing' },
  levers: { V1: { plus: tr('進給夾緊'), minus: tr('縮回原點') } },
  knobs: ['PR', 'RV'],
  steps: () => [
    {
      name: tr('確認主溢流閥 60 bar 與減壓閥 25 bar'),
      run: 0.5,
      expect: (m) => {
        const setRV = m.sim.settings['RV'] ?? 60;
        const setPR = m.sim.settings['PR'] ?? 25;
        return [
          need(!m.fault, tr('系統無超壓'), tr('系統超壓跳脫')),
          need(setRV >= 55 && setRV <= 65, tr('主溢流閥設定 60 bar 正常'), tr('主溢流閥設定不符（目標 60 bar，目前 {0} bar）', f0(setRV))),
          need(setPR >= 20 && setPR <= 30, tr('減壓閥設定 25 bar 正常'), tr('減壓閥設定不符（目標 25 bar，目前 {0} bar）', f0(setPR))),
          need(setRV >= setPR + 15, tr('主溢流閥高於減壓閥，壓差充裕'), tr('主溢流閥設定過低，必須高於減壓閥 15 bar 以上')),
        ];
      },
    },
    {
      name: tr('手把推到「進給夾緊」：夾緊缸伸出並穩壓夾持工件'),
      act: { pump: true, cmd: { V1: 1 } },
      run: 1.5,
      expect: (m) => {
        const c1 = m.cyl('C1');
        const p1A = m.p('C1.A').end;
        const pMain = m.p('PU.P').end;
        return [
          need(!m.fault, tr('系統壓力正常'), tr('系統超壓跳脫：檢查管路或減壓閥')),
          need(c1.to >= 48, tr('夾緊缸 C1 順利伸出接觸工件（目前 {0} mm）', f0(c1.to)), tr('夾緊缸 C1 未能順利伸出')),
          need(
            p1A <= 32,
            tr('減壓閥成功減壓控壓（二次側 {0} bar <= 32 bar），工件完好無損', f0(p1A)),
            tr('工件夾碎！夾緊壓力過高（{0} bar > 35 bar）：超過工件承受極限，請檢查減壓閥設定或外洩口 T 是否阻塞', f0(p1A))
          ),
          need(p1A >= 20, tr('夾緊缸建立有效夾持壓力（{0} bar）', f0(p1A)), tr('夾緊缸夾持壓力不足（{0} bar）', f0(p1A))),
          need(pMain >= 55, tr('主系統維持充足高壓（{0} bar）', f0(pMain)), tr('主系統壓力不足（{0} bar）', f0(pMain))),
        ];
      },
    },
    {
      name: tr('手把拉到「縮回」：夾緊缸經單向閥旁通迅速退回'),
      act: { cmd: { V1: -1 } },
      run: 1.5,
      expect: (m) => {
        const c1 = m.cyl('C1');
        return [
          need(c1.to <= 5, tr('夾緊缸 C1 經單向閥旁通順利縮回原點（位置 {0} mm）', f0(c1.to)), tr('夾緊缸未能縮回：檢查減壓閥旁通單向閥方向或管路')),
        ];
      },
    },
  ],
  solution: {
    hoses: [
      h('V1.A', 'PR.A'),
      h('PR.B', 'C1.A'),
      h('PR.B', 'G2.P'),
      h('PR.T', 'TK2.T'),
      h('V1.B', 'C1.B'),
    ],
    settings: { RV: 60, PR: 25 },
  },
  guide: [
    {
      text: tr('方向閥 A 口接到減壓閥進口 PR.A'),
      why: tr('主進油路將高壓油送至減壓閥初級側。'),
      focus: ['V1.A', 'PR.A'],
      done: (c) => c.joined('V1.A', 'PR.A'),
    },
    {
      text: tr('減壓閥出口 PR.B 接到夾緊缸無桿腔 C1.A'),
      why: tr('減壓閥出口二次側輸出恆定 25 bar 低壓，推動夾緊缸伸出夾持。'),
      focus: ['PR.B', 'C1.A'],
      done: (c) => c.joined('PR.B', 'C1.A'),
    },
    {
      text: tr('夾緊壓力錶 G2 接到減壓閥出口 PR.B'),
      why: tr('監控減壓閥二次側夾緊壓力，確認壓力不超過 25 bar 安全限制。'),
      focus: ['G2.P', 'PR.B'],
      done: (c) => c.joined('G2.P', 'PR.B') || c.joined('G2.P', 'C1.A'),
    },
    {
      text: tr('減壓閥外洩口 PR.T 接回油箱（TK2.T）'),
      why: tr('減壓閥彈簧腔的先導洩油必須獨立無壓引回油箱；若未接外洩管，背壓會使閥芯無法關閉，二次側壓力將直衝 60 bar 壓毀工件！'),
      focus: ['PR.T', 'TK2.T'],
      done: (c) => c.joined('PR.T', 'TK2.T') || c.joined('PR.T', 'TK.T') || c.joined('PR.T', 'PU.T'),
    },
    {
      text: tr('方向閥 B 口接到夾緊缸有桿腔 C1.B'),
      why: tr('縮回時壓力油送入有桿腔；無桿腔排油經由減壓閥內部單向閥旁通自由退回。'),
      focus: ['V1.B', 'C1.B'],
      done: (c) => c.joined('V1.B', 'C1.B'),
    },
    {
      text: tr('設定主溢流閥 60 bar、減壓閥 25 bar'),
      why: tr('主系統維持 60 bar 充裕動力，夾緊支路限制在 25 bar 安全夾持。'),
      done: (c) => c.setting('RV') >= 55 && c.setting('RV') <= 65 && c.setting('PR') >= 20 && c.setting('PR') <= 30,
    },
    {
      text: tr('啟動泵，依序測試進給夾緊與縮回'),
      done: (c) => c.pumpOn || c.passed,
    },
    checkStep,
  ],
};

const E04: Exercise = {
  id: 'E-04',
  unit: 'E',
  title: tr('蓄壓器：保壓與緊急動力'),
  brief: tr('利用蓄壓器吸收壓力波動、停泵保壓，並在斷電停機時釋放緊急液壓動力推動負載。'),
  story: tr(
    '自動化沖壓與滑台產線中，若突然遭遇外部斷電或主油泵故障跳脫，重載滑台若卡在行程中途可能導致昂貴模具損毀或工件卡死。為了保障設備與人員安全，工程師在主油路並聯了一組「氣囊式蓄壓器組（Accumulator）」，並在泵出口配置「防倒流單向閥」。平時油泵將蓄壓器充至 50 bar 飽和儲能；當泵停機時，單向閥牢牢鎖住壓力，蓄壓器仍能獨立提供儲備液壓動力推動滑台走完全程！最後，在檢修前必須開啟內建的手動洩壓閥，將蓄壓器內部殘存的危險高壓安全排放至 0 bar。'
  ),
  goals: [
    tr('泵出口 P 接至單向閥 CK.A，溢流閥設定 50 bar'),
    tr('單向閥出口 CK.B 接至蓄壓器 ACC.P、壓力錶 G2.P 與方向閥 V1.P'),
    tr('蓄壓器洩壓口 ACC.T 接回油箱（TK2.T）'),
    tr('方向閥 A、B 口接至滑台缸 CY.A、CY.B，V1.T 回油箱'),
    tr('啟動泵，蓄壓器充油飽和至 50 bar（存油達 0.60 L）'),
    tr('停止油泵（模擬停電），驗證單向閥保壓：系統仍維持 50 bar 高壓'),
    tr('手把推向「緊急推出」：在停泵狀態下，蓄壓器釋放儲能推動 1500 N 負載走完 100 mm 行程'),
    tr('手把打回中位，將手動洩壓閥開度調至 100%：確認蓄壓器安全洩壓至 0 bar，消除危險殘壓'),
  ],
  notes: [
    tr('波以耳定律（Boyle\'s Law）：氣囊式蓄壓器利用封閉氮氣的可壓縮性儲存壓力能（p · V = 常數）。充氮預壓設定為 20 bar，當油壓升至 50 bar 時，氣體被壓縮至原體積的 40%，儲存 600 mL 壓力油。'),
    tr('單向閥的關鍵防線：蓄壓器儲能迴路必須在油泵出口加裝單向閥。否則一旦停泵，蓄壓器高壓油會經由泵內部間隙倒灌回油箱，導致保壓失敗並可能使油泵反轉受損！'),
    tr('緊急動力儲備：油泵停轉後，蓄壓器膨脹釋放 80 mL 壓力油推動缸走完 100 mm 行程，壓力僅由 50 bar 降至約 41.7 bar，依然遠高於推動 1500 N 負載所需之 19.2 bar。'),
    tr('殘壓危害與零能量狀態（LOTO）：蓄壓器即使斷電停機仍蓄積極大高壓能量。維修前若未手動開啟洩壓閥排放壓力，貿然拆卸油管將噴出致命高壓油柱！'),
  ],
  size: [840, 620],
  comps: [
    PU(360, 520),
    { ...RV(180, 480, 50), label: 'left' },
    { ...G1(180, 350), label: 'below' },
    TK(180, 566),
    { ...CK(360, 420, { rot: 270 }), label: 'left' },
    { id: 'V1', kind: 'dcv43', centre: 'closed', x: 360, y: 300, name: tr('4/3 閥'), label: 'left' },
    { ...ACC(530, 360, 0), label: 'left' },
    { id: 'TK2', kind: 'tank', x: 530, y: 490, name: tr('油箱') },
    { id: 'G2', kind: 'gauge', x: 530, y: 240, name: tr('蓄壓器壓力錶') },
    { id: 'CY', kind: 'cyl', x: 700, y: 150, name: tr('滑台缸'), stroke: 100, bore: 32, rod: 20, label: 'above' },
  ],
  fixed: SUPPLY_T,
  loads: {
    CY: { force: 1500, friction: 30 },
  },
  rig: { kind: 'slide', cyl: 'CY', variant: 'accumulator' },
  levers: { V1: { plus: tr('緊急推出'), minus: tr('縮回') } },
  knobs: ['RV', 'ACC'],
  steps: () => [
    {
      name: tr('確認主溢流閥 50 bar 與手動洩壓閥 0% (全關)'),
      run: 0.5,
      expect: (m) => {
        const setRV = m.sim.settings['RV'] ?? 50;
        const setACC = m.sim.settings['ACC'] ?? 0;
        return [
          need(!m.fault, tr('系統無超壓'), tr('系統超壓跳脫')),
          need(setRV >= 45 && setRV <= 55, tr('主溢流閥設定 50 bar 正常'), tr('主溢流閥設定不符（目標 50 bar，目前 {0} bar）', f0(setRV))),
          need(setACC === 0, tr('手動洩壓閥處於 0% 全關狀態'), tr('手動洩壓閥未全關（目前開度 {0}%），油液將直接洩回油箱無法蓄能', f0(setACC))),
        ];
      },
    },
    {
      name: tr('啟動泵：蓄壓器充油飽和至 50 bar（儲存 600 mL 壓力油）'),
      act: { pump: true },
      run: 10.0,
      expect: (m) => {
        const accP = m.sim.bar('ACC.P');
        const accOil = m.sim.accOil('ACC');
        const mainP = m.p('PU.P').end;
        return [
          need(!m.fault, tr('系統壓力正常'), tr('系統超壓跳脫：請檢查管路與溢流閥')),
          need(mainP >= 48, tr('泵出口建立足夠充壓壓力（{0} bar）', f0(mainP)), tr('泵出口壓力不足（{0} bar）', f0(mainP))),
          need(accP >= 48, tr('蓄壓器成功充壓至 {0} bar', f0(accP)), tr('蓄壓器充壓不足（{0} bar），請檢查單向閥或洩壓閥', f0(accP))),
          need(accOil >= 0.55, tr('蓄壓器儲能充足（存油 {0} L）', f1(accOil)), tr('蓄壓器存油不足（{0} L）', f1(accOil))),
        ];
      },
    },
    {
      name: tr('關閉油泵（模擬停電）：驗證單向閥保壓效果'),
      act: { pump: false },
      run: 1.5,
      expect: (m) => {
        const accP = m.sim.bar('ACC.P');
        const mainP = m.sim.bar('PU.P');
        return [
          need(!m.fault, tr('系統無故障'), tr('系統故障')),
          need(mainP <= 3, tr('泵出口壓力已洩除歸零（{0} bar）', f0(mainP)), tr('泵未正常停止（泵出口仍有 {0} bar）', f0(mainP))),
          need(accP >= 48, tr('單向閥成功保壓：蓄壓器維持 {0} bar 高壓儲能', f0(accP)), tr('保壓失敗！蓄壓器壓力跌至 {0} bar：檢查泵出口是否有裝單向閥防止逆流', f0(accP))),
        ];
      },
    },
    {
      name: tr('停電緊急動作：操作方向閥推出，蓄壓器獨立推動重載缸'),
      act: { cmd: { V1: 1 } },
      run: 2.0,
      expect: (m) => {
        const c1 = m.cyl('CY');
        const accP = m.sim.bar('ACC.P');
        const accOil = m.sim.accOil('ACC');
        return [
          need(!m.fault, tr('緊急動作正常'), tr('系統超壓跳脫')),
          need(c1.to >= 98, tr('重載缸在停泵狀態下順利伸到底（位置 {0} mm）', f0(c1.to)), tr('重載缸未能完全伸出（目前 {0} mm），蓄壓器儲能不足', f0(c1.to))),
          need(accP >= 38, tr('蓄壓器釋放能量後仍保有充沛殘壓（{0} bar）', f0(accP)), tr('蓄壓器壓力異常偏低（{0} bar）', f0(accP))),
          need(accOil <= 0.54, tr('蓄壓器成功釋出油液提供作功（剩餘 {0} L）', f1(accOil)), tr('蓄壓器未正常釋放油液')),
        ];
      },
    },
    {
      name: tr('方向閥置中，開啟手動洩壓閥 100%：完全洩壓確保檢修安全'),
      act: { cmd: { V1: 0 }, set: { ACC: 100 } },
      run: 4.0,
      expect: (m) => {
        const accP = m.sim.bar('ACC.P');
        const accOil = m.sim.accOil('ACC');
        return [
          need(!m.fault, tr('洩壓程序正常'), tr('系統故障')),
          need(accP <= 1.0, tr('蓄壓器高壓已完全洩除至 0 bar，達到安全零能量狀態（LOTO）'), tr('蓄壓器仍殘存危險高壓（{0} bar）！請確認手動洩壓閥是否調至 100% 且 T 口已接回油箱', f0(accP))),
          need(accOil <= 0.02, tr('蓄壓器內部壓力油已全數排回油箱（剩餘 {0} L）', f1(accOil)), tr('蓄壓器內部仍有殘油未排盡（剩餘 {0} L）', f1(accOil))),
        ];
      },
    },
  ],
  solution: {
    hoses: [
      h('PU.P', 'CK.A'),
      h('CK.B', 'ACC.P'),
      h('ACC.P', 'G2.P'),
      h('ACC.P', 'V1.P'),
      h('V1.T', 'PU.T'),
      h('ACC.T', 'TK2.T'),
      h('V1.A', 'CY.A'),
      h('V1.B', 'CY.B'),
    ],
    settings: { RV: 50, ACC: 0 },
  },
  guide: [
    {
      text: tr('泵出口 P 接到單向閥進口 CK.A'),
      why: tr('單向閥能阻擋蓄壓器高壓油在停泵時倒灌回泵體洩漏。'),
      focus: ['PU.P', 'CK.A'],
      done: (c) => c.joined('PU.P', 'CK.A'),
    },
    {
      text: tr('單向閥出口 CK.B 接到蓄壓器主油口 ACC.P'),
      why: tr('經過單向閥後的壓力油充入蓄壓器壓縮氣囊儲存能量。'),
      focus: ['CK.B', 'ACC.P'],
      done: (c) => c.joined('CK.B', 'ACC.P'),
    },
    {
      text: tr('蓄壓器壓力錶 G2 接到蓄壓器 P 口'),
      why: tr('監控蓄壓器內部儲能壓力與保壓狀態。'),
      focus: ['G2.P', 'ACC.P'],
      done: (c) => c.joined('G2.P', 'ACC.P'),
    },
    {
      text: tr('蓄壓器洩壓口 ACC.T 接回油箱（TK2.T）'),
      why: tr('手動安全洩壓閥開啟時，蓄壓器內部存油必須能由此排回油箱。'),
      focus: ['ACC.T', 'TK2.T'],
      done: (c) => c.joined('ACC.T', 'TK2.T') || c.joined('ACC.T', 'TK.T') || c.joined('ACC.T', 'PU.T'),
    },
    {
      text: tr('蓄壓器 P 口接到方向閥進油口 V1.P'),
      why: tr('將蓄壓器與泵的壓力油引至方向閥供作動使用。'),
      focus: ['ACC.P', 'V1.P'],
      done: (c) => c.joined('ACC.P', 'V1.P') || c.joined('CK.B', 'V1.P'),
    },
    {
      text: tr('方向閥 T 口接回動力單元油箱（PU.T）'),
      why: tr('油壓缸作動時的回油由此流回主油箱。'),
      focus: ['V1.T', 'PU.T'],
      done: (c) => c.joined('V1.T', 'PU.T') || c.joined('V1.T', 'TK.T') || c.joined('V1.T', 'TK2.T'),
    },
    {
      text: tr('方向閥 A 口接到滑台缸無桿腔 CY.A'),
      why: tr('推動滑台缸伸出。'),
      focus: ['V1.A', 'CY.A'],
      done: (c) => c.joined('V1.A', 'CY.A'),
    },
    {
      text: tr('方向閥 B 口接到滑台缸有桿腔 CY.B'),
      why: tr('推動滑台缸縮回。'),
      focus: ['V1.B', 'CY.B'],
      done: (c) => c.joined('V1.B', 'CY.B'),
    },
    {
      text: tr('設定溢流閥 50 bar、手動洩壓閥 0% (全關)'),
      why: tr('系統最高工作壓力 50 bar；洩壓閥平時關閉以利蓄壓。'),
      done: (c) => c.setting('RV') >= 45 && c.setting('RV') <= 55 && c.setting('ACC') === 0,
    },
    {
      text: tr('啟動泵，依序測試充壓、停泵保壓、緊急動作與安全洩壓'),
      done: (c) => c.pumpOn || c.passed,
    },
    checkStep,
  ],
};

const F01: Exercise = {
  id: 'F-01',
  unit: 'F',
  title: tr('電磁閥與極限開關'),
  brief: tr('用按鈕、繼電器自保持與終點極限開關控制 4/2 單電磁閥，按一下自動伸出到底再復歸。'),
  story: tr(
    '自動化送料台不再需要作業員全程拉著手把。換裝「4/2 單電磁彈簧復歸方向閥」後，只要按一下常開啟動按鈕 PB1（24 VDC），控制電路透過繼電器 K1 的常開接點「自保持（Latching）」讓電磁線圈 Y1 持續通電，滑台便自動克服 800 N 導軌摩擦阻力前進。等活塞桿撞到設在 180 mm 的常閉極限開關 LS1，LS1 斷開切斷 K1，電磁閥靠彈簧復歸，滑台便自動縮回原點待機。'
  ),
  goals: [
    tr('接妥 4/2 單電磁閥的 P、T、A、B 四條油管'),
    tr('接通繼電器 K1 自保持接點：輕按一下 PB1 即可持續伸出'),
    tr('接通極限開關 LS1 常閉接點：到達 180 mm 自動切斷 K1 並彈簧復歸回原點'),
    tr('確認停止按鈕 PB2（常閉）可隨時中斷行程'),
  ],
  notes: [
    tr('單電磁閥（Y1 + 彈簧復歸）：線圈通電時 P→A、B→T（伸出）；一旦斷電，彈簧立刻把閥芯推回 P→B、A→T（縮回）。'),
    tr('繼電器自保持梯形圖：把 K1 常開接點並聯在 PB1 按鈕旁，輕按 PB1 使 K1 激磁後，就算手指放開也能維持迴路導通；若未接自保持，放開按鈕缸就退回（只能寸動）。'),
    tr('常閉極限開關 LS1：串聯在 K1 線圈迴路中。未到 180 mm 時保持閉合；一碰到滾輪便打開斷電，避免缸撞擊 200 mm 終點並長時間頂著 60 bar 溢流閥發熱（0.39 kW）。'),
    tr('手算驗算：4 L/min 推 32 mm 缸徑（8.04 cm²）速度約 83 mm/s，走 180 mm 約 2.2 秒；伸出壓約 840 N ÷ 8.04 cm² ≈ 10.4 bar；回程面積 4.90 cm²，速度約 136 mm/s，退回約 1.4 秒（壓力約 17.1 bar）。'),
  ],
  size: [940, 630],
  comps: [
    PU(395, 520),
    { ...RV(165, 480, 60), label: 'left' },
    { ...G1(165, 350), label: 'above' },
    TK(165, 566),
    DSOL(395, 345, 'single', { label: 'right' }),
    cyl(410, 145, { stroke: 200, bore: 32, rod: 20, label: 'above' }),
    LS(604, 114, 180, 0),
    RELAY(785, 390, 0),
  ],
  fixed: [...SUPPLY_T],
  loads: { CY: { force: 0, friction: 800 } },
  rig: { kind: 'slide', cyl: 'CY', variant: 'electro' },
  levers: {},
  knobs: ['K1', 'LS1'],
  steps: () => [
    {
      name: tr('啟動泵，按鈕未按時確認滑台停在原點'),
      act: { pump: true, pb1: false, pb2: false },
      run: 0.8,
      expect: (m) => [
        need(!m.fault, tr('系統無超壓'), tr('系統超壓跳脫：檢查溢流閥與油管')),
        need(
          m.cyl('CY').to < 2,
          tr('線圈未通電時，滑台停在 0 mm 原點待機'),
          tr('還沒按 PB1 啟動按鈕，滑台就自己伸出了：A、B 兩條油管接反了。彈簧復歸位置 P 通 B，B 要接到有活塞桿那一側')
        ),
      ],
    },
    {
      name: tr('輕按啟動按鈕 PB1（0.35 秒）'),
      act: { pb1: true },
      run: 0.35,
      expect: (m) => [
        need(
          m.cyl('CY').to > 10,
          tr('PB1 激磁 K1 與線圈 Y1，滑台開始伸出（目前 {0} mm）', f0(m.cyl('CY').to)),
          tr('按 PB1 後滑台沒有伸出：檢查 PU.P → V1.P、V1.T → PU.T、V1.A → CY.A、V1.B → CY.B 四條油管')
        ),
      ],
    },
    {
      name: tr('放開 PB1，驗證 K1 自保持繼續伸出'),
      act: { pb1: false },
      run: 1.0,
      expect: (m) => {
        const c = m.cyl('CY');
        const el = m.sim.electro();
        return [
          need(
            el.k1 && el.y1 && c.to > 60,
            tr('放開 PB1 後 K1 仍自保持導通，滑台持續伸出至 {0} mm（速度 {1} mm/s）', f0(c.to), f0(c.speed)),
            !el.latch
              ? tr('放開 PB1 後線圈 Y1 立刻斷電，滑台退回 {0} mm：請接通「K1 自保持接點」，否則只能按住寸動', f0(c.to))
              : tr('滑台未能持續伸出（目前 {0} mm）：檢查方向閥油管連接是否正確', f0(c.to))
          ),
        ];
      },
    },
    {
      name: tr('到達 LS1（180 mm）自動切斷並彈簧復歸'),
      run: 3.5,
      expect: (m) => {
        const c = m.cyl('CY');
        const el = m.sim.electro();
        return [
          need(
            c.max >= 178 && el.lsTripped,
            tr('滑台伸出觸發極限開關 LS1（峰值 {0} mm）', f0(c.max)),
            tr('滑台未能觸發 180 mm 極限開關 LS1（峰值 {0} mm）', f0(c.max))
          ),
          need(
            c.to <= 2 && !el.k1 && !el.y1,
            tr('LS1 切斷 K1/Y1，滑台自動彈簧復歸至原點（{0} mm），無溢流發熱', f0(c.to)),
            !el.limit
              ? tr('LS1 極限開關處於旁路狀態！滑台撞到底端 {0} mm 並持續頂在溢流閥發熱（{1} kW）：請改為「常閉自動退回」', f0(c.to), m.heat.toFixed(2))
              : tr('觸發 LS1 後滑台未順利退回原點（目前 {0} mm）：檢查 V1.T 回油管', f0(c.to))
          ),
        ];
      },
    },
  ],
  solution: {
    hoses: [...FEED, h('V1.A', 'CY.A'), h('V1.B', 'CY.B')],
    settings: { K1: 1, LS1: 1 },
  },
  guide: [
    { text: tr('泵的出口 P 接到單電磁閥的 P 口'), focus: ['PU.P', 'V1.P'], done: (c) => c.joined('PU.P', 'V1.P') },
    { text: tr('單電磁閥的 T 口接回油箱（PU.T）'), focus: ['V1.T', 'PU.T'], done: (c) => c.joined('V1.T', 'PU.T') || c.joined('V1.T', 'TK.T') },
    { text: tr('單電磁閥的 A 口接到油壓缸 A 口（無桿側）'), focus: ['V1.A', 'CY.A'], done: (c) => c.joined('V1.A', 'CY.A') },
    {
      text: tr('單電磁閥的 B 口接到油壓缸 B 口（有桿側）'),
      why: tr('線圈未通電時，彈簧讓 P 通 B、A 通 T，滑台停在縮回原點。'),
      focus: ['V1.B', 'CY.B'],
      done: (c) => c.joined('V1.B', 'CY.B'),
    },
    {
      text: tr('把「K1 自保持接點」切換為「接通（自保持）」'),
      why: tr('先保持關閉按一下 PB1 試試看（只能寸動）；接通後，並聯在 PB1 旁的 K1 接點會鎖住電流。'),
      done: (c) => c.setting('K1') >= 0.5,
    },
    {
      text: tr('把「LS1 極限開關」切換為「常閉自動退回」'),
      why: tr('串聯在線圈前的 LS1 常閉接點會在 180 mm 處打開切斷 K1，避免撞底溢流發熱。'),
      done: (c) => c.setting('LS1') >= 0.5,
    },
    { text: tr('啟動泵，點按 PB1 觀察自動伸出、觸發 LS1 與自動復歸'), done: (c) => c.pumpOn || c.passed },
    checkStep,
  ],
};

const F02: Exercise = {
  id: 'F-02',
  unit: 'F',
  title: tr('單一循環與連續往復'),
  brief: tr('前後兩顆極限開關（LS1／LS2）自動切換雙電磁閥，切換單次循環與連續往復模式。'),
  story: tr(
    '表面研磨機與自動送料滑台需要缸體來回往復動作，而且不能靠操作員一直按按鈕。工程師把單電磁閥升級成「4/2 雙電磁定位閥（Y1／Y2）」，在行程兩端加裝滾輪極限開關：原點 LS1（10 mm）觸發 Y1 伸出，終點 LS2（180 mm）觸發 Y2 縮回，再搭配 AUTO 切換「單次循環」或「連續往復」。'
  ),
  goals: [
    tr('接妥 4/2 雙電磁閥的 P、T、A、B 四條油管'),
    tr('接通原點極限開關 LS1（10 mm）與終點極限開關 LS2（180 mm）'),
    tr('先在「單次循環」體驗按一次 PB1 自動跑完一趟並停在原點'),
    tr('切換為「連續往復（AUTO）」，按 PB1 啟動連續來回運作，並可用 PB2 循環停止'),
  ],
  notes: [
    tr('雙電磁定位閥（Y1／Y2）：沒有復歸彈簧，具有機械記憶保持特性。Y1 只要短暫脈衝通電就能讓閥芯維持在 P→A 伸出位置，直到 LS2 觸發 Y2 才反向切換回 P→B。'),
    tr('兩端極限開關互鎖分工：原點 LS1（10 mm）搭配啟動訊號觸發 Y1 伸出；終點 LS2（180 mm）直接觸發 Y2 縮回，兩顆線圈絕不同時激磁。'),
    tr('單次 vs. 連續（Cycle Stop）：單次模式按一下 PB1 只執行一個來回就停在原點；連續模式由 K1 自保持，每回到 LS1 自動再發車；按下 PB2 停止會解除 K1，完成當前行程回原點後安全停機。'),
    tr('手算驗算：4 L/min 推 32 mm 缸徑伸出約 83 mm/s（走 180 mm 約 2.2 秒，壓力約 10.4 bar + 壓降）；有桿側縮回約 136 mm/s（走 170 mm 約 1.3 秒，壓力約 17.1 bar + 壓降），一趟完整循環約 3.5 秒。'),
  ],
  size: [1020, 630],
  comps: [
    PU(415, 520),
    { ...RV(165, 480, 60), label: 'left' },
    { ...G1(165, 350), label: 'above' },
    TK(165, 566),
    DSOL(415, 345, 'double', { label: 'right' }),
    cyl(410, 155, { stroke: 200, bore: 32, rod: 20, label: 'left' }),
    LS(516, 104, 10, 0, { id: 'LS1', name: tr('LS1 原點') }),
    LS(616, 104, 180, 0, { id: 'LS2', name: tr('LS2 終點') }),
    RELAY(868, 390, 0, { id: 'AUTO', name: tr('循環控制（AUTO）'), relayMode: 'recip' }),
  ],
  fixed: [...SUPPLY_T],
  loads: { CY: { force: 0, friction: 800 } },
  rig: { kind: 'slide', cyl: 'CY', variant: 'electro' },
  levers: {},
  knobs: ['LS1', 'LS2', 'AUTO'],
  steps: () => [
    {
      name: tr('啟動泵，確認未按 PB1 時滑台停在原點'),
      act: { pump: true, pb1: false, pb2: false },
      run: 0.6,
      expect: (m) => [
        need(!m.fault, tr('系統無超壓'), tr('系統超壓跳脫：檢查溢流閥與油管')),
        need(
          m.cyl('CY').to < 2,
          tr('滑台穩定停在 0 mm 原點待機'),
          tr('還沒按 PB1 啟動按鈕，滑台就自己伸出了：A、B 兩條油管接反了。Y2 位置 P 通 B，B 要接到有活塞桿那一側')
        ),
      ],
    },
    {
      name: tr('輕按啟動按鈕 PB1（0.35 秒），從 LS1 出發'),
      act: { pb1: true },
      run: 0.35,
      expect: (m) => {
        const c = m.cyl('CY');
        const el = m.sim.electro();
        return [
          need(
            c.to > 10,
            tr('LS1 確認原點並激磁 Y1，滑台開始伸出（目前 {0} mm）', f0(c.to)),
            !el.limit
              ? tr('LS1 原點開關（10 mm）未接通！無法確認在原點啟動伸出，請將 LS1 切換為「常開確認原點」')
              : tr('按 PB1 後滑台沒有伸出：檢查 PU.P → V1.P、V1.T → PU.T、V1.A → CY.A、V1.B → CY.B 四條油管')
          ),
        ];
      },
    },
    {
      name: tr('放開 PB1，完成第 1 趟自動往復循環'),
      act: { pb1: false },
      run: 3.6,
      expect: (m) => {
        const c = m.cyl('CY');
        const el = m.sim.electro();
        return [
          need(
            c.max >= 176 && el.lsTripped,
            tr('滑台伸出觸發終點 LS2（峰值 {0} mm），雙電磁閥切換至 Y2 縮回', f0(c.max)),
            !el.limit2
              ? tr('LS2 終點極限開關未接通！滑台撞到底端 {0} mm 並持續頂在 60 bar 溢流閥發熱（{1} kW）：請接通 LS2', f0(c.to), m.heat.toFixed(2))
              : tr('滑台未能觸發 180 mm 極限開關 LS2（峰值 {0} mm）', f0(c.max))
          ),
          need(
            el.cycles >= 1,
            tr('已順利返回原點 LS1，完成第 {0} 次往復循環', el.cycles),
            tr('未能完成第 1 次往復循環返回 LS1（目前 {0} mm）', f0(c.to))
          ),
        ];
      },
    },
    {
      name: tr('持續運轉：驗證連續往復模式自動完成第 2 趟循環'),
      run: 4.0,
      expect: (m) => {
        const el = m.sim.electro();
        return [
          need(
            el.latch && el.cycles >= 2,
            tr('連續往復正常：已完成 {0} 次自動循環（K1 自保持導通中）', el.cycles),
            !el.latch
              ? tr('目前停在「單次循環」模式，跑完 1 次後就停在原點：請把循環模式（AUTO）切換為「連續往復」')
              : tr('未能自動完成第 2 次往復循環（目前循環 {0} 次）', el.cycles)
          ),
        ];
      },
    },
    {
      name: tr('按停止鈕 PB2：驗證循環停止安全回到原點'),
      act: { pb2: true },
      run: 0.2,
      expect: (m) => [
        need(!m.sim.electro().k1, tr('PB2 已切斷 K1 自保持，準備於本趟回原點後停機'), tr('PB2 未能切斷 K1')),
      ],
    },
    {
      name: tr('放開 PB2，確認完成當前行程並停在 0 mm'),
      act: { pb2: false },
      run: 4.2,
      expect: (m) => {
        const c = m.cyl('CY');
        const el = m.sim.electro();
        return [
          need(
            c.to <= 2 && !el.k1 && !el.y1,
            tr('已安全停在原點（{0} mm），總計完成 {1} 次循環', f0(c.to), el.cycles),
            tr('按停止後未順利停回原點（目前 {0} mm）', f0(c.to))
          ),
        ];
      },
    },
  ],
  solution: {
    hoses: [...FEED, h('V1.A', 'CY.A'), h('V1.B', 'CY.B')],
    settings: { LS1: 1, LS2: 1, AUTO: 1 },
  },
  guide: [
    { text: tr('泵的出口 P 接到雙電磁閥的 P 口'), focus: ['PU.P', 'V1.P'], done: (c) => c.joined('PU.P', 'V1.P') },
    { text: tr('雙電磁閥的 T 口接回油箱（PU.T）'), focus: ['V1.T', 'PU.T'], done: (c) => c.joined('V1.T', 'PU.T') || c.joined('V1.T', 'TK.T') },
    { text: tr('雙電磁閥的 A 口接到油壓缸 A 口（無桿側）'), focus: ['V1.A', 'CY.A'], done: (c) => c.joined('V1.A', 'CY.A') },
    {
      text: tr('雙電磁閥的 B 口接到油壓缸 B 口（有桿側）'),
      why: tr('雙電磁定位閥沒有復歸彈簧，切換後會機械保持在最後受激磁的位置。'),
      focus: ['V1.B', 'CY.B'],
      done: (c) => c.joined('V1.B', 'CY.B'),
    },
    {
      text: tr('接通原點極限開關 LS1（10 mm）'),
      why: tr('LS1 確認滑台回到原點位置，才允許 Y1 激磁啟動下一趟伸出。'),
      done: (c) => c.setting('LS1') >= 0.5,
    },
    {
      text: tr('接通終點極限開關 LS2（180 mm）'),
      why: tr('滑台到達 180 mm 時由 LS2 觸發線圈 Y2，自動切換縮回避免撞底溢流。'),
      done: (c) => c.setting('LS2') >= 0.5,
    },
    {
      text: tr('把循環模式（AUTO）切到「連續往復」'),
      why: tr('也可先保持「單次循環」按 PB1 體會跑 1 趟就停；切到「連續往復」後按 PB1 會自動重複來回，按 PB2 則完成當趟停回原點。'),
      done: (c) => c.setting('AUTO') >= 0.5,
    },
    { text: tr('啟動泵，點按 PB1 觀察自動往復與循環計數'), done: (c) => c.pumpOn || c.passed },
    checkStep,
  ],
};

const F03: Exercise = {
  id: 'F-03',
  unit: 'F',
  title: tr('兩支缸的順序動作（A+ B+ B− A−）'),
  brief: tr('四顆極限開關（a0、a1、b0、b1）控制雙缸四步循環，理解並用記憶繼電器消除訊號重疊。'),
  story: tr(
    '自動化夾緊與加工站有兩支雙動缸：A 缸（行程 100 mm）負責夾緊工件，B 缸（行程 120 mm）負責沖壓／進給，標準循環為「A+ → B+ → B− → A−」。兩支缸都採用 4/2 雙電磁定位閥，並在前後端各裝極限開關（a0、a1、b0、b1）。如果直接把 a1 接給 Y3、b1 接給 Y4，當 B 缸到達終點 b1 時，A 缸仍伸出壓著 a1，導致 Y3 與 Y4 同時通電造成「訊號重疊鎖死」！加上記憶繼電器 K1 分組（Group 1: A+ B+、Group 2: B− A−），才能安全流暢地完成四步順序循環。'
  ),
  goals: [
    tr('接妥 V1（A 缸）與 V2（B 缸）雙電磁閥共 8 條油管'),
    tr('先觀察「直連（重疊衝突）」模式下，a1 與 b1 同時導通造成 Y3+Y4 鎖死'),
    tr('接通 b1（112 mm）、b0（8 mm）極限開關與 K1 記憶繼電器（消重疊）'),
    tr('輕按 PB1，完整自動執行 A+ → B+ → B− → A− 並安全停回原點'),
  ],
  notes: [
    tr('訊號重疊（Signal Overlap）：在 A+ B+ B− A− 循環裡，B+ 結束時（觸發 b1），A 缸還停在伸出位置（壓住 a1）。若直連，a1→Y3 與 b1→Y4 同時激磁，雙電磁閥受對抗磁力卡住不換向，B 缸撞底並頂在 60 bar 溢流閥白白發熱（0.39 kW）。'),
    tr('串級分組／記憶繼電器 K1：把循環拆成兩組——Group 1（K1=0）負責 A+、B+；一旦觸發 b1，K1 激磁自保持切入 Group 2（K1=1），立刻切斷 Group 1 的 a1 供電再執行 B−、A−，徹底消除訊號衝突。'),
    tr('四顆極限開關分工：a0·b0 確認雙缸都在原點才允許啟動 A+；a1 觸發 B+；b1 切換 K1 並觸發 B−；b0 觸發 A−；回到 a0 時解除 K1 並將循環次數加一。'),
    tr('手算驗算：兩缸缸徑 32 mm／桿徑 20 mm、泵 4 L/min、摩擦阻力 600 N。伸出約 83 mm/s（壓力約 8.0 bar＋壓降），A+ 走 100 mm 約 1.2 秒、B+ 走 120 mm 約 1.5 秒；縮回約 136 mm/s，B− 約 0.9 秒、A− 約 0.8 秒，完整一趟約 4.4 秒。'),
  ],
  size: [1240, 660],
  comps: [
    PU(590, 560),
    { ...RV(165, 490, 60), label: 'left' },
    { ...G1(165, 355), label: 'above' },
    TK(165, 580),
    DSOL(455, 365, 'double', { id: 'V1', name: tr('V1 (A 缸)'), label: 'left' }),
    DSOL(735, 365, 'double', { id: 'V2', name: tr('V2 (B 缸)'), label: 'right' }),
    cyl(445, 200, { id: 'CA', name: tr('A 缸（夾緊）'), bore: 32, rod: 20, stroke: 100, label: 'above' }),
    cyl(790, 200, { id: 'CB', name: tr('B 缸（加工）'), bore: 32, rod: 20, stroke: 120, label: 'above' }),
    LS(355, 100, 8, 1, { id: 'LS1', name: tr('a0 (A原點)') }),
    LS(525, 100, 92, 1, { id: 'LS2', name: tr('a1 (A伸出)') }),
    LS(705, 100, 8, 0, { id: 'LS3', name: tr('b0 (B原點)') }),
    LS(875, 100, 112, 0, { id: 'LS4', name: tr('b1 (B伸出)') }),
    RELAY(1105, 415, 0, { id: 'MEM', name: tr('記憶繼電器與步進圖'), relayMode: 'seq2' }),
  ],
  fixed: [...SUPPLY_T],
  loads: {
    CA: { force: 0, friction: 600 },
    CB: { force: 0, friction: 600 },
  },
  rig: { kind: 'clampDrill', cyl: 'CA', cyl2: 'CB', variant: 'electro' },
  levers: {},
  knobs: ['MEM', 'LS4', 'LS3'],
  steps: () => [
    {
      name: tr('啟動泵，確認未按 PB1 時 A/B 雙缸停在原點'),
      act: { pump: true, pb1: false, pb2: false },
      run: 0.6,
      expect: (m) => [
        need(!m.fault, tr('系統無超壓'), tr('系統超壓跳脫：檢查溢流閥與油管')),
        need(
          m.cyl('CA').to < 2,
          tr('A 缸穩定停在原點（a0）'),
          tr('還沒按 PB1，A 缸就自己伸出了：V1 的 A、B 兩條油管接反了。Y2 位置 P 通 B，B 要接有桿側')
        ),
        need(
          m.cyl('CB').to < 2,
          tr('B 缸穩定停在原點（b0）'),
          tr('還沒按 PB1，B 缸就自己伸出了：V2 的 A、B 兩條油管接反了。Y4 位置 P 通 B，B 要接有桿側')
        ),
      ],
    },
    {
      name: tr('步驟 1：按 PB1（0.35 秒）執行 A+ 夾緊'),
      act: { pb1: true },
      run: 0.35,
      expect: (m) => [
        need(
          m.cyl('CA').to > 10 && m.cyl('CB').to < 2,
          tr('a0·b0 就緒後 Y1 激磁，A 缸優先伸出（目前 {0} mm），B 缸等待於原點', f0(m.cyl('CA').to)),
          m.cyl('CA').to <= 10
            ? tr('按 PB1 後 A 缸沒有伸出：檢查 PU.P → V1.P、V1.T → PU.T、V1.A → CA.A、V1.B → CA.B')
            : tr('B 缸提早動作：檢查兩缸油管是否交叉接錯')
        ),
      ],
    },
    {
      name: tr('步驟 2：放開 PB1，等待 A+ 到位觸發 B+'),
      act: { pb1: false },
      run: 2.8,
      expect: (m) => {
        const ca = m.cyl('CA');
        const cb = m.cyl('CB');
        const el = m.sim.electro();
        return [
          need(
            ca.max >= 92 && cb.max >= 112,
            tr('A 缸先夾緊至 a1（{0} mm），再觸發 Y3 使 B 缸伸出至 b1（{1} mm）', f0(ca.max), f0(cb.max)),
            cb.max < 30
              ? tr('A 缸到位後 B 缸沒有伸出：檢查 V2 的 P、T、A、B 油管（特別是 V2.T 回油管是否接回油箱）')
              : tr('B 缸未能伸出至 b1（112 mm，目前峰值 {0} mm）', f0(cb.max))
          ),
          need(
            !el.signalConflict,
            tr('未發生 a1 / b1 訊號重疊衝突'),
            tr('發生訊號重疊衝突！a1（A 伸出）與 b1（B 伸出）同時導通，Y3 與 Y4 對抗導致 B 缸卡死在終點：請將「K1 記憶繼電器」切為「分組（消重疊）」')
          ),
        ];
      },
    },
    {
      name: tr('步驟 3 & 4：執行 B− 退刀與 A− 鬆開回原點'),
      run: 3.0,
      expect: (m) => {
        const ca = m.cyl('CA');
        const cb = m.cyl('CB');
        const el = m.sim.electro();
        return [
          need(
            el.limit4 && cb.to < 2,
            tr('b1 觸發 K1 換組執行 B−，B 缸已退回原點（{0} mm）', f0(cb.to)),
            !el.limit4
              ? tr('b1 極限開關未接通！B 缸撞底停在 {0} mm 並頂在溢流閥發熱（{1} kW）：請接通「b1 極限開關」', f0(cb.to), m.heat.toFixed(2))
              : el.signalConflict
                ? tr('因訊號重疊衝突，B 缸卡死在 {0} mm 無法執行 B−：請啟用「K1 記憶繼電器」', f0(cb.to))
                : tr('B 缸未能縮回原點（目前 {0} mm）', f0(cb.to))
          ),
          need(
            el.limit3 && ca.to < 2 && el.cycles >= 1,
            tr('b0 觸發 A−，A 缸鬆開回原點（{0} mm），完整完成 A+ B+ B− A− 循環（共 {1} 次）', f0(ca.to), el.cycles),
            !el.limit3
              ? tr('b0 極限開關未接通！B 缸已縮回原點，但 A 缸卡在 {0} mm 無法執行 A−：請接通「b0 極限開關」', f0(ca.to))
              : tr('A 缸未能順利完成 A− 回到原點（目前 {0} mm）', f0(ca.to))
          ),
        ];
      },
    },
  ],
  solution: {
    hoses: [
      h('PU.P', 'V1.P'),
      h('V1.T', 'PU.T'),
      h('V1.A', 'CA.A'),
      h('V1.B', 'CA.B'),
      h('PU.P', 'V2.P'),
      h('V2.T', 'PU.T'),
      h('V2.A', 'CB.A'),
      h('V2.B', 'CB.B'),
    ],
    settings: { MEM: 1, LS3: 1, LS4: 1 },
  },
  guide: [
    { text: tr('泵出口 P 接到 V1.P，並把 V1.T 接回油箱（PU.T）'), focus: ['PU.P', 'V1.P', 'V1.T', 'PU.T'], done: (c) => c.joined('PU.P', 'V1.P') && (c.joined('V1.T', 'PU.T') || c.joined('V1.T', 'TK.T')) },
    { text: tr('V1 的 A 口接 A 缸無桿側 CA.A，B 口接有桿側 CA.B'), focus: ['V1.A', 'CA.A', 'V1.B', 'CA.B'], done: (c) => c.joined('V1.A', 'CA.A') && c.joined('V1.B', 'CA.B') },
    { text: tr('泵出口 P 也接到 V2.P，並把 V2.T 接回油箱（PU.T）'), focus: ['PU.P', 'V2.P', 'V2.T', 'PU.T'], done: (c) => c.joined('PU.P', 'V2.P') && (c.joined('V2.T', 'PU.T') || c.joined('V2.T', 'TK.T')) },
    { text: tr('V2 的 A 口接 B 缸無桿側 CB.A，B 口接有桿側 CB.B'), focus: ['V2.A', 'CB.A', 'V2.B', 'CB.B'], done: (c) => c.joined('V2.A', 'CB.A') && c.joined('V2.B', 'CB.B') },
    {
      text: tr('接通「b1 極限開關（112 mm）」'),
      why: tr('B 缸伸出到底碰觸 b1，用來發出 B− 退刀訊號並切換記憶繼電器 K1。'),
      done: (c) => c.setting('LS4') >= 0.5,
    },
    {
      text: tr('接通「b0 極限開關（8 mm）」'),
      why: tr('確認 B 缸完全退回原點後，才允許 A 缸執行最後一步 A− 鬆開工件。'),
      done: (c) => c.setting('LS3') >= 0.5,
    },
    {
      text: tr('把「K1 記憶繼電器（消重疊）」切到「分組（消重疊）」'),
      why: tr('直連時 a1 與 b1 同時導通會鎖死 V2 閥；啟用 K1 記憶繼電器可切斷 Group 1 訊號再啟動 Group 2。'),
      done: (c) => c.setting('MEM') >= 0.5,
    },
    { text: tr('啟動泵，點按 PB1 觀察完整 A+ → B+ → B− → A− 四步動作'), done: (c) => c.pumpOn || c.passed },
    checkStep,
  ],
};

export const EXERCISES: Exercise[] = [A01, A02, B01, B02, B03, C01, C02, C03, C04, C05, D01, E01, E02, E03, E04, F01, F02, F03];
export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id);
