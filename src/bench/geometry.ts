/** 實習台上的幾何：每種元件的底板大小、油口位置，以及油管怎麼彎。 */
import { PORTS, split, type Comp, type Kind, type PortRef } from '../sim/types';

/** 油口在元件自己座標裡的位置與朝外的方向 */
type Local = [x: number, y: number, dx: number, dy: number];

const LOCAL: Record<Kind, Record<string, Local>> = {
  power: { P: [-30, -52, 0, -1], T: [30, -52, 0, -1] },
  tank: { T: [0, -18, 0, -1] },
  relief: { P: [0, -36, 0, -1], T: [0, 36, 0, 1] },
  gauge: { P: [0, 30, 0, 1] },
  dcv32: { A: [-16, -34, 0, -1], P: [-16, 34, 0, 1], T: [16, 34, 0, 1] },
  dcv42: { A: [-16, -34, 0, -1], B: [16, -34, 0, -1], P: [-16, 34, 0, 1], T: [16, 34, 0, 1] },
  dcv43: { A: [-16, -34, 0, -1], B: [16, -34, 0, -1], P: [-16, 34, 0, 1], T: [16, 34, 0, 1] },
  dcv42sol: { A: [-16, -34, 0, -1], B: [16, -34, 0, -1], P: [-16, 34, 0, 1], T: [16, 34, 0, 1] },
  relay: {},
  limit: {},
  cyl: { A: [-92, 30, 0, 1], B: [72, 30, 0, 1] },
  cyl1: { A: [-92, 30, 0, 1] },
  check: { A: [-30, 0, -1, 0], B: [30, 0, 1, 0] },
  throttle: { A: [-30, 0, -1, 0], B: [30, 0, 1, 0] },
  flowctl: { A: [-40, 0, -1, 0], B: [40, 0, 1, 0] },
  pcflow: { A: [-40, 0, -1, 0], B: [40, 0, 1, 0] },
  pocheck: { A: [-34, 0, -1, 0], B: [34, 0, 1, 0], X: [0, 30, 0, 1] },
  counterbalance: { A: [-44, 0, -1, 0], B: [44, 0, 1, 0], X: [0, 36, 0, 1] },
  sequence: { A: [-44, 0, -1, 0], B: [44, 0, 1, 0], T: [0, 36, 0, 1] },
  reducing: { A: [-44, 0, -1, 0], B: [44, 0, 1, 0], T: [0, 36, 0, 1] },
  accumulator: { P: [-20, 38, 0, 1], T: [20, 38, 0, 1] },
};

/** 底板：[左, 上, 寬, 高] */
export const PLATE: Record<Kind, [number, number, number, number]> = {
  power: [-66, -52, 132, 104],
  tank: [-24, -18, 48, 36],
  relief: [-36, -36, 72, 72],
  gauge: [-30, -30, 60, 60],
  dcv32: [-112, -34, 176, 68],
  dcv42: [-112, -34, 176, 68],
  dcv43: [-130, -34, 260, 68],
  dcv42sol: [-126, -34, 198, 68],
  relay: [-114, -80, 228, 160],
  limit: [-26, -24, 52, 48],
  cyl: [-118, -30, 216, 60],
  cyl1: [-118, -30, 216, 60],
  check: [-30, -22, 60, 44],
  throttle: [-30, -24, 60, 48],
  flowctl: [-40, -34, 80, 68],
  pcflow: [-40, -34, 80, 68],
  pocheck: [-34, -30, 68, 60],
  counterbalance: [-44, -36, 88, 72],
  sequence: [-44, -36, 88, 72],
  reducing: [-44, -36, 88, 72],
  accumulator: [-42, -44, 84, 88],
};

/** 缸在畫面上的行程長度 */
export const STROKE_PX = 96;

export interface PortGeo {
  ref: PortRef;
  x: number;
  y: number;
  dx: number;
  dy: number;
}

/** 元件座標 → 實習台座標：先翻面，再旋轉 */
export function place(c: Comp, x: number, y: number): [number, number] {
  const fy = c.flip ? -y : y;
  const a = ((c.rot ?? 0) * Math.PI) / 180;
  const cos = Math.round(Math.cos(a));
  const sin = Math.round(Math.sin(a));
  return [c.x + x * cos - fy * sin, c.y + x * sin + fy * cos];
}
const turn = (c: Comp, dx: number, dy: number): [number, number] => {
  const [x, y] = place({ ...c, x: 0, y: 0 }, dx, dy);
  return [x, y];
};

export function portGeo(c: Comp, port: string): PortGeo {
  const [lx, ly, ldx, ldy] = LOCAL[c.kind][port];
  const [x, y] = place(c, lx, ly);
  const [dx, dy] = turn(c, ldx, ldy);
  return { ref: `${c.id}.${port}`, x, y, dx, dy };
}

export function allPorts(comps: Comp[]): PortGeo[] {
  return comps.flatMap((c) => PORTS[c.kind].map((port) => portGeo(c, port)));
}

export function findPort(comps: Comp[], r: PortRef): PortGeo | null {
  const [id, port] = split(r);
  const c = comps.find((k) => k.id === id);
  return c && LOCAL[c.kind][port] ? portGeo(c, port) : null;
}

/** 元件（含旋轉）在實習台上佔的範圍 */
export function bounds(c: Comp): { x0: number; y0: number; x1: number; y1: number } {
  const [l, t, w, hgt] = PLATE[c.kind];
  const pts = [place(c, l, t), place(c, l + w, t), place(c, l, t + hgt), place(c, l + w, t + hgt)];
  return {
    x0: Math.min(...pts.map((p) => p[0])),
    y0: Math.min(...pts.map((p) => p[1])),
    x1: Math.max(...pts.map((p) => p[0])),
    y1: Math.max(...pts.map((p) => p[1])),
  };
}

/** 油管：從油口朝外伸出一段再彎向另一端，看起來像實習台上的軟管 */
export function hosePath(a: PortGeo, b: PortGeo): string {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const reach = Math.max(36, Math.min(130, dist * 0.45));
  return `M${a.x},${a.y} C${a.x + a.dx * reach},${a.y + a.dy * reach} ${b.x + b.dx * reach},${b.y + b.dy * reach} ${b.x},${b.y}`;
}

/** 油管上的一點（t 從 0 到 1），用來放「拆掉」按鈕 */
export function hosePoint(a: PortGeo, b: PortGeo, t: number): [number, number] {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const reach = Math.max(36, Math.min(130, dist * 0.45));
  const p = [
    [a.x, a.y],
    [a.x + a.dx * reach, a.y + a.dy * reach],
    [b.x + b.dx * reach, b.y + b.dy * reach],
    [b.x, b.y],
  ];
  const u = 1 - t;
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [0, 1].map((k) => p.reduce((sum, pt, i) => sum + pt[k] * w[i], 0)) as [number, number];
}

/** 壓力 → 顏色：沒壓力是灰藍，越高越紅 */
export function pressureColor(bar: number): string {
  const stops: [number, [number, number, number]][] = [
    [0, [120, 148, 172]],
    [3, [62, 132, 214]],
    [25, [38, 176, 160]],
    [60, [242, 178, 27]],
    [110, [229, 67, 45]],
    [200, [168, 28, 60]],
  ];
  const v = Math.max(0, bar);
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0]) {
      const [p0, c0] = stops[i - 1];
      const [p1, c1] = stops[i];
      const t = (v - p0) / (p1 - p0);
      return `rgb(${c0.map((c, k) => Math.round(c + (c1[k] - c) * t)).join(',')})`;
    }
  }
  return 'rgb(168,28,60)';
}
