/** 2.5D 機台：把迴路算出來的位置、壓力畫成看得懂的設備。先畫後面的（x + y 小），再畫前面的。 */
import { Iso, darken, lighten } from '../iso/engine';
import { C, T, crate, fit, gauge, motorX, pipe, type Theme } from '../iso/parts';
import { tr } from '../i18n';
import type { RigKind } from '../exercises/types';

/** 機台要畫的東西 */
export interface RigState {
  kind: RigKind;
  variant?: string;
  /** 動畫用的時間（秒） */
  t: number;
  pump: boolean;
  /** 缸伸出的比例 0…1、位置 mm、速度 mm/s */
  frac: number;
  mm: number;
  mmps: number;
  /** 第二支缸（如雙缸工作站） */
  frac2?: number;
  mm2?: number;
  mmps2?: number;
  bar2A?: number;
  bar2B?: number;
  seqBar?: number;
  seqOpen?: boolean;
  accOil?: number;
  accBar?: number;
  /** 電氣油壓狀態（F-01/F-02/F-03 電磁閥與極限開關） */
  electro?: {
    k1: boolean;
    y1: boolean;
    y2?: boolean;
    y3?: boolean;
    y4?: boolean;
    lsActive: boolean;
    ls2Active?: boolean;
    ls3Active?: boolean;
    ls4Active?: boolean;
    latch: boolean;
    limit: boolean;
    limit2?: boolean;
    limit3?: boolean;
    limit4?: boolean;
    lsMm: number;
    ls2Mm?: number;
    ls3Mm?: number;
    ls4Mm?: number;
    recip?: boolean;
    seq2?: boolean;
    seqStep?: number;
    signalConflict?: boolean;
    cycles?: number;
  };
  /** 系統壓力、缸兩側壓力（bar） */
  bar: number;
  barA: number;
  barB: number;
  /** 溢流閥的流量（L/min） */
  relief: number;
  /** 負載（N） */
  load: number;
  fault: boolean;
  cav: boolean;
  /** 放大倍率：畫布比較高的地方可以把機台畫大一點 */
  zoom?: number;
}

export const RIG_THEME: Record<RigKind, Theme> = { unit: T.slate, lift: T.teal, slide: T.yellow, ram: T.dusk, clampDrill: T.yellow };
export const RIG_NAME: Record<RigKind, string> = {
  unit: tr('動力單元：馬達、泵、油箱、溢流閥與壓力錶'),
  lift: tr('升降台：油壓缸把重物頂起來'),
  slide: tr('滑台：油壓缸推著工作台前進後退'),
  ram: tr('壓床：油壓缸吊著滑塊往下壓'),
  clampDrill: tr('夾緊與鑽孔工作站：順序閥控制先夾緊、再鑽孔'),
};

/** 底板加上以畫面中心為準的放大 */
function stage(theme: Theme, w: number, d: number, h: number, zoom = 1): Iso {
  const f = fit(w, d, h);
  const g = new Iso(f.k * zoom, 320 + (f.ox - 320) * zoom, 214 + (f.oy - 214) * zoom);
  g.plate(w, d, theme.floor, theme.grid);
  return g;
}

const n0 = (v: number) => (Math.abs(v) < 0.5 ? '0' : v.toFixed(0));

/** 小型動力單元，畫在機台旁邊 */
function pack(g: Iso, x: number, y: number, s: RigState) {
  g.box(x, y, 0, 1.6, 1.1, 0.8, '#3E6C8A');
  g.box(x - 0.05, y - 0.05, 0.8, 1.7, 1.2, 0.1, C.dark);
  g.cyl('x', x + 0.2, y + 0.55, 1.25, 0.3, 0.8, s.pump ? C.green : C.steel, { n: 10, fin: true });
  g.cyl('x', x + 1.0, y + 0.55, 1.25, 0.22, 0.35, C.silver, { n: 8 });
}

function unit(s: RigState): Iso {
  const g = stage(RIG_THEME.unit, 9, 6, 5.6, s.zoom);
  g.shade(1.0, 1.2, 6.4, 3.6, 1.8);
  // 油箱與油面窗
  g.box(1.2, 1.4, 0, 6, 3.2, 1.7, '#3E6C8A');
  g.poly([[1.9, 4.61, 0.35], [2.5, 4.61, 0.35], [2.5, 4.61, 1.45], [1.9, 4.61, 1.45]], '#DCE8EE');
  g.poly([[1.9, 4.62, 0.35], [2.5, 4.62, 0.35], [2.5, 4.62, 1.15], [1.9, 4.62, 1.15]], '#E0A93B');
  g.box(1.0, 1.2, 1.7, 6.4, 3.6, 0.18, C.dark);
  // 馬達與泵
  const shaft = motorX(g, 1.5, 1.7, 0.5, s.pump ? C.teal : C.steel, 1.88);
  g.cyl('x', shaft[0] - 0.1, shaft[1], shaft[2], 0.46, 0.8, C.silver, { n: 12 });
  const px = shaft[0] + 0.3;
  // 壓力管 → 集流塊（壓力錶、溢流閥）
  const flowing = s.pump && !s.fault;
  g.box(5.75, 2.05, 1.88, 0.3, 0.3, 1.5, C.steel);
  pipe(g, [[px, shaft[1], shaft[2] + 0.4], [px, shaft[1], 3.75], [5.5, shaft[1], 3.75]], flowing, s.t, '#B4C4CD', 0.2, '#FFE6A8');
  g.box(5.4, 1.85, 3.38, 1.9, 0.7, 0.7, C.silver);
  g.cyl('z', 5.8, 2.2, 4.08, 0.09, 0.45, C.steel, { n: 6 });
  gauge(g, 5.8, 2.2, 5.05, 0.52, s.bar / 160);
  // 溢流閥與回油管
  g.box(6.75, 1.95, 4.08, 0.45, 0.5, 0.42, C.orange);
  g.cyl('z', 6.97, 2.2, 4.5, 0.1, 0.34, C.ink, { n: 6 });
  g.cyl('z', 6.97, 2.2, 4.84, 0.2, 0.12, C.yellow, { n: 8 });
  pipe(g, [[6.97, 2.56, 3.7], [6.97, 3.5, 3.7], [6.97, 3.5, 1.9]], s.relief > 0.05, s.t, '#8FA3AE', 0.2, '#FFE6A8');
  g.tag(5.8, 2.36, 5.05, -64, -44, `${n0(s.bar)} bar`, s.bar > 1, s.fault ? 'warn' : 'ok');
  g.tag(6.97, 3.5, 3.0, 70, -6, s.relief > 0.05 ? tr('溢流 {0} L/min', s.relief.toFixed(1)) : tr('溢流閥關著'), s.relief > 0.05, 'info');
  g.tag(2.6, 2.3, 3.3, -70, -30, s.fault ? tr('超壓跳脫') : s.pump ? tr('泵運轉中') : tr('泵停止'), s.pump, s.fault ? 'warn' : 'ok');
  return g;
}

function lift(s: RigState): Iso {
  const g = stage(RIG_THEME.lift, 7, 7, 7.2, s.zoom);
  const up = s.frac * 2.3;
  const big = s.variant === 'double';
  // 刻度尺在最後面
  g.box(1.3, 1.3, 0, 0.16, 0.16, 6.4, C.cream);
  for (let i = 0; i <= 4; i++) g.box(1.3, 1.46, 3.2 + i * 0.575, 0.16, 0.3, 0.05, C.ink);
  pack(g, 0.5, 4.6, s);
  g.shade(2, 2, 3, 3, 0.4, 0.14);
  g.box(2.2, 2.2, 0, 2.6, 2.6, 0.3, C.dark);
  g.cyl('z', 3.5, 3.5, 0.3, 0.58, 2.5, C.teal, { n: 14 });
  g.cyl('z', 3.5, 3.5, 2.8, 0.66, 0.16, C.ink, { n: 14 });
  g.cyl('z', 3.5, 3.5, 2.96, 0.24, 0.24 + up, s.cav ? C.red : '#D5DDE0', { n: 8 });
  const top = 3.2 + up;
  g.box(1.9, 1.9, top, 3.2, 3.2, 0.24, C.yellow);
  crate(g, 3.5, 3.5, top + 0.24, big ? 2.0 : 1.7, C.wood, big ? 1.7 : 1.3);
  g.tag(3.5, 4.4, top + 1.0, 78, -30, tr('負載 {0} N', n0(s.load)), true, 'info');
  g.tag(1.9, 5.1, top + 0.12, -84, 6, `${n0(s.mm)} mm`, Math.abs(s.mmps) > 2, s.cav ? 'warn' : 'ok');
  g.tag(3.5, 4.08, 1.3, 84, 34, tr('A 側 {0} bar', n0(s.barA)), s.barA > 1, 'ok');
  return g;
}

function slide(s: RigState): Iso {
  const g = stage(RIG_THEME.slide, 10.4, 5, 4.2, s.zoom);
  const go = s.frac * 3.2;
  const drill = s.variant === 'drill';
  g.shade(0.6, 1.5, 9.2, 2.2, 0.9, 0.14);
  g.box(0.6, 1.6, 0, 9.2, 2, 0.7, '#55656E');
  // 導軌
  g.box(3.9, 1.85, 0.7, 5.6, 0.18, 0.1, C.silver);
  g.box(3.9, 3.17, 0.7, 5.6, 0.18, 0.1, C.silver);
  // 缸
  g.box(0.8, 2.1, 0.7, 0.4, 1.0, 1.1, C.dark);
  g.cyl('x', 1.0, 2.6, 1.3, 0.42, 2.9, C.teal, { n: 14 });
  g.cyl('x', 3.9, 2.6, 1.3, 0.48, 0.2, C.ink, { n: 14 });
  g.cyl('x', 4.1, 2.6, 1.3, 0.15, 0.25 + go, s.cav ? C.red : '#D5DDE0', { n: 8 });
  // 工作台與工件
  const tx = 4.35 + go;
  g.box(tx, 1.8, 0.8, 1.6, 1.6, 0.5, C.white);
  crate(g, tx + 0.85, 2.6, 1.3, 1.0, C.wood, 0.8);
  if (drill) {
    // 鑽頭固定在右邊，工件被推過去
    const spin = s.pump && Math.abs(s.mmps) > 1 && s.frac > 0.5;
    g.cyl('x', 8.75, 2.6, 1.7, 0.06, 0.55, C.silver, { n: 6 });
    g.cyl('x', 9.3, 2.6, 1.7, 0.22, 0.25, C.ink, { n: 8 });
    g.box(9.5, 2.1, 0.7, 0.5, 1.0, 1.6, C.orange);
    if (spin) g.dot(8.8, 2.6, 1.7, 0.16, '#FFFFFF', 0.5 + 0.3 * Math.sin(s.t * 40));
  } else {
    g.box(9.5, 2.0, 0.7, 0.25, 1.2, 0.9, C.red);
  }
  if (s.variant === 'accumulator') {
    // 蓄壓器鋼瓶 (Accumulator Pressure Vessel)
    const ax = 2.0;
    const ay = 0.6;
    g.box(ax - 0.4, ay - 0.4, 0, 0.8, 0.8, 0.7, '#3E6C8A'); // 基座
    g.cyl('z', ax, ay, 0.7, 0.34, 1.8, '#1B2631', { n: 12 }); // 鋼瓶主體
    // 充氮閥與頂蓋
    g.cyl('z', ax, ay, 2.5, 0.12, 0.25, C.silver, { n: 8 });
    // 油量視窗 / 液位柱
    const oilFrac = Math.max(0, Math.min(1, (s.accOil ?? 0) / 1.0));
    const oilH = oilFrac * 1.4;
    if (oilH > 0.04) {
      g.cyl('z', ax, ay, 0.75, 0.35, oilH, '#E0A93B', { n: 12 });
    }
    const accP = s.accBar ?? (s.barA > 10 ? s.barA : s.bar);
    g.tag(ax, ay, 2.8, -48, -46, `${n0(accP)} bar`, accP > 2, accP > 40 ? 'ok' : 'info');
    g.tag(ax, ay, 1.6, 56, 16, tr('存油 {0} L', (s.accOil ?? 0).toFixed(2)), (s.accOil ?? 0) > 0.05, 'info');
  }
  if (s.variant === 'electro' && s.electro) {
    if (s.electro.recip) {
      const ls1Frac = Math.max(0, Math.min(1, s.electro.lsMm / 200));
      const ls2Frac = Math.max(0, Math.min(1, (s.electro.ls2Mm ?? 180) / 200));
      const l1x = 4.35 + ls1Frac * 3.2 + 0.1;
      const l2x = 4.35 + ls2Frac * 3.2 + 1.65;
      const hit1 = s.electro.lsActive;
      const hit2 = Boolean(s.electro.ls2Active);
      // LS1 原點極限開關
      g.box(l1x - 0.14, 1.48, 0.7, 0.32, 0.28, 0.9, C.dark);
      g.box(l1x - 0.18, 1.44, 1.6, 0.4, 0.36, 0.2, hit1 ? C.green : s.electro.limit ? C.yellow : C.steel);
      if (hit1) g.dot(l1x + 0.02, 1.62, 1.92, 0.2, '#6DF0D8', 0.85);
      // LS2 終點極限開關
      g.box(l2x - 0.14, 1.48, 0.7, 0.32, 0.28, 0.9, C.dark);
      g.box(l2x - 0.18, 1.44, 1.6, 0.4, 0.36, 0.2, hit2 ? '#2E6FD9' : s.electro.limit2 ? C.yellow : C.steel);
      if (hit2) g.dot(l2x + 0.02, 1.62, 1.92, 0.2, '#86B7FF', 0.85);
      g.tag(l1x + 0.02, 1.55, 1.8, -42, -56, hit1 ? tr('LS1 觸發！') : s.electro.limit ? tr('LS1：{0} mm', n0(s.electro.lsMm)) : tr('LS1 斷開'), hit1, hit1 ? 'ok' : s.electro.limit ? 'info' : 'warn');
      g.tag(l2x + 0.02, 1.55, 1.8, 52, -52, hit2 ? tr('LS2 觸發！') : s.electro.limit2 ? tr('LS2：{0} mm', n0(s.electro.ls2Mm ?? 180)) : tr('LS2 斷開'), hit2, hit2 ? 'ok' : s.electro.limit2 ? 'info' : 'warn');
      g.tag(
        1.15,
        4.35,
        1.65,
        -48,
        -36,
        s.electro.y2
          ? tr('Y2 縮回 · 循環 {0}', s.electro.cycles ?? 0)
          : s.electro.y1
            ? tr('Y1 伸出 · 循環 {0}', s.electro.cycles ?? 0)
            : tr('循環 {0} · {1}', s.electro.cycles ?? 0, s.electro.latch ? tr('連續') : tr('單次')),
        Boolean(s.electro.y1 || s.electro.y2 || s.electro.k1),
        s.electro.y1 || s.electro.y2 ? 'ok' : 'info'
      );
    } else {
      // 行程終點極限開關 LS1（立於 180 mm 觸發處）
      const lsFrac = Math.max(0, Math.min(1, s.electro.lsMm / 200));
      const lx = 4.35 + lsFrac * 3.2 + 1.65;
      const hit = s.electro.lsActive;
      g.box(lx - 0.14, 1.48, 0.7, 0.34, 0.3, 1.0, C.dark);
      g.box(lx - 0.18, 1.44, 1.7, 0.42, 0.38, 0.2, hit ? C.green : s.electro.limit ? C.yellow : C.steel);
      if (hit) g.dot(lx + 0.03, 1.63, 2.02, 0.22, '#6DF0D8', 0.85);
      g.tag(lx + 0.03, 1.55, 1.9, 54, -56, hit ? tr('LS1 觸發！') : s.electro.limit ? tr('LS1：{0} mm', n0(s.electro.lsMm)) : tr('LS1 旁路中'), hit, hit ? 'ok' : s.electro.limit ? 'info' : 'warn');
      g.tag(1.15, 4.35, 1.65, -48, -36, s.electro.y1 ? tr('Y1 通電（K1 激磁）') : tr('Y1 斷電（復歸）'), s.electro.y1, s.electro.y1 ? 'ok' : 'info');
    }
  }
  pack(g, 0.4, 3.8, s);
  const moving = Math.abs(s.mmps) > 2;
  g.tag(tx + 0.85, 3.2, 1.9, 40, -52, moving ? `${n0(Math.abs(s.mmps))} mm/s` : `${n0(s.mm)} mm`, moving, s.cav ? 'warn' : 'ok');
  g.tag(2.4, 3.02, 1.3, -40, 44, tr('A 側 {0} bar', n0(s.barA)), s.barA > 1, 'ok');
  g.tag(3.6, 2.18, 1.6, 10, -58, tr('B 側 {0} bar', n0(s.barB)), s.barB > 1, 'ok');
  return g;
}

function ram(s: RigState): Iso {
  const g = stage(RIG_THEME.ram, 7, 6, 7.6, s.zoom);
  const ext = 0.3 + s.frac * 2.2;
  const frame = '#8E93B8';
  g.shade(1.2, 1.2, 4.8, 3.6, 0.8, 0.16);
  g.box(1.2, 1.2, 0, 4.8, 3.6, 0.6, C.dark);
  // C 形機架：後面的立柱
  g.box(1.4, 2.2, 0.6, 0.8, 1.6, 6.0, frame);
  g.box(2.9, 2.0, 0.6, 2.4, 2.0, 0.3, C.silver);
  crate(g, 4.1, 3.0, 0.9, 1.1, C.wood, 0.42);
  // 滑塊、活塞桿、缸
  const tip = 4.55 - ext;
  g.box(3.4, 2.3, tip - 0.7, 1.4, 1.4, 0.7, C.orange);
  g.cyl('z', 4.1, 3.0, tip, 0.2, ext, s.cav ? C.red : '#D5DDE0', { n: 8 });
  g.cyl('z', 4.1, 3.0, 4.55, 0.56, 1.65, C.teal, { n: 14 });
  g.box(1.4, 2.0, 6.2, 3.6, 2.0, 0.7, darken(frame, 0.08), lighten(frame, 0.2));
  pack(g, 0.4, 4.3, s);
  const moving = Math.abs(s.mmps) > 2;
  g.tag(4.8, 3.7, tip - 0.35, 76, 10, moving ? `${n0(Math.abs(s.mmps))} mm/s` : `${n0(s.mm)} mm`, moving, s.cav ? 'warn' : 'ok');
  g.tag(4.1, 3.56, 5.9, 80, -30, tr('A 側 {0} bar', n0(s.barA)), s.barA > 1, s.cav ? 'warn' : 'ok');
  g.tag(4.1, 3.56, 4.9, -96, 20, tr('B 側 {0} bar', n0(s.barB)), s.barB > 1, 'ok');
  return g;
}

function clampDrill(s: RigState): Iso {
  const g = stage(RIG_THEME.clampDrill, 10.6, 6.4, 4.8, s.zoom);
  const clampExt = (s.frac ?? 0) * 1.1;
  const drillExt = (s.frac2 ?? 0) * 1.6;
  const moving1 = Math.abs(s.mmps) > 2;
  const moving2 = Math.abs(s.mmps2 ?? 0) > 2;
  const clamped = s.mm > 48;
  const seqOpen = s.barA >= 34;

  // 底座與機台台面
  g.shade(0.6, 1.2, 9.4, 4.4, 0.8, 0.15);
  g.box(0.6, 1.2, 0, 9.4, 4.4, 0.7, '#55656E');

  // 工作台與固定夾座 (Anvil / Vise stop)
  g.box(4.8, 2.2, 0.7, 3.2, 2.4, 0.3, C.silver);
  g.box(5.2, 4.0, 1.0, 2.2, 0.5, 0.8, C.dark);

  // 工件 (Workpiece)
  const isReducing = s.variant === 'reducing';
  const crushed = isReducing && s.barA > 35;
  g.box(5.4, 2.9, 1.0, 1.8, 1.0, 0.7, crushed ? '#D9433B' : C.wood);

  // 1. 夾緊缸 C1（Y 軸推動夾爪往 +Y 前進）
  g.box(5.2, 0.4, 0.7, 2.2, 0.6, 0.9, C.dark);
  g.cyl('y', 6.3, 1.0, 1.3, 0.34, 1.1, C.teal, { n: 12 });
  g.cyl('y', 6.3, 2.1, 1.3, 0.14, 0.15 + clampExt, '#D5DDE0', { n: 8 });
  // 夾爪 (Clamp Pad)
  g.box(5.4, 2.25 + clampExt, 1.0, 1.8, 0.4, 0.7, C.orange);

  // 2. 鑽孔進給缸 C2（X 軸推動主軸機頭往 +X 前進鑽入工件）
  g.box(0.8, 2.4, 0.7, 3.4, 1.6, 0.2, C.silver);
  g.cyl('x', 0.8, 3.2, 1.35, 0.36, 1.5, C.teal, { n: 12 });
  g.cyl('x', 2.3, 3.2, 1.35, 0.15, 0.2 + drillExt, '#D5DDE0', { n: 8 });

  // 鑽孔滑台機頭 (Drill Carriage & Motor)
  const tx = 2.5 + drillExt;
  g.box(tx, 2.5, 0.9, 1.3, 1.4, 0.9, C.white);
  g.cyl('x', tx + 0.2, 3.2, 1.55, 0.26, 0.8, C.ink, { n: 8 });
  // 鑽夾頭與鑽頭 (Chuck & Drill bit)
  g.cyl('x', tx + 1.0, 3.2, 1.55, 0.12, 0.3, C.dark, { n: 8 });
  g.cyl('x', tx + 1.3, 3.2, 1.55, 0.06, 0.7, C.silver, { n: 6 });
  const drilling = s.pump && moving2 && (s.frac2 ?? 0) > 0.4;
  if (drilling) {
    g.dot(tx + 2.0, 3.2, 1.55, 0.18, '#FFFFFF', 0.6 + 0.3 * Math.sin(s.t * 50));
  }

  // 小型動力單元
  pack(g, 0.4, 4.8, s);

  // 標籤放置（分開座標，無遮擋）
  if (s.electro?.seq2) {
    const el = s.electro;
    const a0 = Boolean(el.lsActive);
    const a1 = Boolean(el.ls2Active);
    const b0 = Boolean(el.ls3Active);
    const b1 = Boolean(el.ls4Active);
    const conflict = Boolean(el.signalConflict);
    // A 缸極限開關座 (a0, a1)
    g.box(7.1, 1.15, 0.7, 0.28, 0.26, 0.85, C.dark);
    g.box(7.06, 1.11, 1.55, 0.36, 0.34, 0.18, a0 ? C.green : C.yellow);
    if (a0) g.dot(7.24, 1.28, 1.85, 0.18, '#6DF0D8', 0.85);
    g.box(7.1, 2.25, 0.7, 0.28, 0.26, 0.85, C.dark);
    g.box(7.06, 2.21, 1.55, 0.36, 0.34, 0.18, a1 ? C.green : C.yellow);
    if (a1) g.dot(7.24, 2.38, 1.85, 0.18, '#6DF0D8', 0.85);
    // B 缸極限開關座 (b0, b1)
    g.box(2.35, 2.15, 0.7, 0.28, 0.26, 0.85, C.dark);
    g.box(2.31, 2.11, 1.55, 0.36, 0.34, 0.18, b0 ? '#2E6FD9' : el.limit3 ? C.yellow : C.steel);
    if (b0) g.dot(2.49, 2.28, 1.85, 0.18, '#86B7FF', 0.85);
    g.box(3.95, 2.15, 0.7, 0.28, 0.26, 0.85, C.dark);
    g.box(3.91, 2.11, 1.55, 0.36, 0.34, 0.18, conflict ? C.red : b1 ? '#2E6FD9' : el.limit4 ? C.yellow : C.steel);
    if (b1 || conflict) g.dot(4.09, 2.28, 1.85, 0.18, conflict ? '#FF8066' : '#86B7FF', 0.85);

    const stepTag = conflict
      ? tr('衝突！Y3+Y4 同時通電')
      : [tr('待機 (a0·b0)'), tr('A+ 夾緊中'), tr('B+ 加工中'), tr('B− 退刀中'), tr('A− 鬆開中')][el.seqStep ?? 0] ?? tr('待機');
    const aTag = a1 ? tr('A: {0} mm ({1})', n0(s.mm), 'a1') : a0 ? tr('A: {0} mm ({1})', n0(s.mm), 'a0') : `A: ${n0(s.mm)} mm`;
    const bTag = b1 ? tr('B: {0} mm ({1})', n0(s.mm2 ?? 0), 'b1') : b0 ? tr('B: {0} mm ({1})', n0(s.mm2 ?? 0), 'b0') : `B: ${n0(s.mm2 ?? 0)} mm`;
    g.tag(6.3, 2.25 + clampExt, 1.9, 54, -46, aTag, a1 || moving1, a1 ? 'ok' : 'info');
    g.tag(tx + 0.65, 2.5, 2.1, -54, -50, bTag, b1 || moving2, conflict ? 'warn' : b1 ? 'ok' : 'info');
    g.tag(1.5, 4.9, 1.65, -28, 42, stepTag, Boolean(el.seqStep || conflict), conflict ? 'warn' : el.seqStep ? 'ok' : 'info');
  } else if (isReducing) {
    g.tag(
      6.3,
      2.25 + clampExt,
      1.9,
      45,
      -40,
      clamped
        ? crushed
          ? tr('工件夾碎！{0} bar', n0(s.barA))
          : tr('減壓夾緊 {0} bar（安全）', n0(s.barA))
        : moving1
          ? `${n0(Math.abs(s.mmps))} mm/s`
          : `${n0(s.mm)} mm`,
      clamped || moving1,
      crushed ? 'warn' : clamped ? 'ok' : 'info'
    );
    g.tag(
      tx + 0.65,
      2.5,
      2.1,
      -40,
      -45,
      tr('主系統：{0} bar', n0(s.bar)),
      true,
      'info'
    );
    g.tag(
      1.8,
      1.6,
      1.4,
      -20,
      45,
      s.barA <= 28 ? tr('減壓閥：穩壓 25 bar') : tr('減壓閥：失控過壓'),
      true,
      s.barA <= 28 ? 'ok' : 'warn'
    );
  } else {
    g.tag(
      6.3,
      2.25 + clampExt,
      1.9,
      45,
      -40,
      clamped ? tr('已夾緊 {0} bar', n0(s.barA)) : moving1 ? `${n0(Math.abs(s.mmps))} mm/s` : `${n0(s.mm)} mm`,
      clamped || moving1,
      clamped ? 'ok' : 'info'
    );
    g.tag(
      tx + 0.65,
      2.5,
      2.1,
      -40,
      -45,
      moving2 ? `${n0(Math.abs(s.mmps2 ?? 0))} mm/s` : `${n0(s.mm2 ?? 0)} mm`,
      moving2,
      (s.mm2 ?? 0) > 130 ? 'ok' : 'info'
    );
    g.tag(
      1.8,
      1.6,
      1.4,
      -20,
      45,
      seqOpen ? tr('順序閥：導通') : tr('順序閥：35 bar 關閉'),
      true,
      seqOpen ? 'ok' : 'info'
    );
  }

  return g;
}

export function drawRig(s: RigState): Iso {
  switch (s.kind) {
    case 'unit':
      return unit(s);
    case 'lift':
      return lift(s);
    case 'slide':
      return slide(s);
    case 'clampDrill':
      return clampDrill(s);
    default:
      return ram(s);
  }
}
