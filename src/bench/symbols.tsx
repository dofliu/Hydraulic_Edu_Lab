/** 元件的油壓符號（依 ISO 1219 的畫法簡化）。座標以元件中心為原點，旋轉與翻面由實習台處理。 */
import React from 'react';
import type { ElectroState } from '../sim/sim';
import type { Centre, Comp } from '../sim/types';
import { STROKE_PX, pressureColor } from './geometry';

export const INK = '#1F2A33';

/** 畫面需要的即時狀態 */
export interface Live {
  pump: boolean;
  /** 滑軸位置 -1…1；液控單向閥是開度 0…1 */
  spool: number;
  /** 缸伸出的比例 0…1 */
  frac: number;
  /** 各油口的壓力（bar） */
  bar: Record<string, number>;
  /** 通過的流量（L/min） */
  flow: number;
  /** 負載的力（N） */
  load: number;
  /** 缸行程（mm） */
  stroke?: number;
  /** 24 VDC 電氣控制狀態 */
  el?: ElectroState;
}

type BoxKind = 'par' | 'cross' | 'p2a' | 'a2t' | Centre;

const stub = (x: number, y: number) => {
  const inner = y > 0 ? y - 9 : y + 9;
  return `M${x},${y} V${inner} M${x - 5},${inner} H${x + 5}`;
};

function Box({ kind, at }: { kind: BoxKind; at: number }) {
  let plain = '';
  let arrows: string[] = [];
  switch (kind) {
    case 'par':
      arrows = ['M-16,24 V-19', 'M16,-24 V19'];
      break;
    case 'cross':
      arrows = ['M-16,24 L13,-19', 'M-16,-24 L13,19'];
      break;
    case 'p2a':
      arrows = ['M-16,24 V-19'];
      plain = stub(16, 24);
      break;
    case 'a2t':
      arrows = ['M-16,-24 L13,19'];
      plain = stub(-16, 24);
      break;
    case 'closed':
      plain = [stub(-16, 24), stub(16, 24), stub(-16, -24), stub(16, -24)].join(' ');
      break;
    case 'tandem':
      plain = `M-16,24 V8 H16 V24 ${stub(-16, -24)} ${stub(16, -24)}`;
      break;
    case 'open':
      plain = 'M-16,24 V-24 M16,24 V-24 M-16,0 H16';
      break;
    case 'float':
      plain = `M-16,-24 V0 H16 M16,-24 V24 ${stub(-16, 24)}`;
      break;
  }
  return (
    <g transform={`translate(${at},0)`}>
      <rect x={-32} y={-24} width={64} height={48} fill="#FFFFFF" />
      {plain && <path d={plain} />}
      {arrows.map((d) => (
        <path key={d} d={d} markerEnd="url(#bn-arrow)" />
      ))}
    </g>
  );
}

const SPRING = 'l3,-6 l5,12 l5,-12 l5,12 l3,-6';

export function Symbol({ c, live }: { c: Comp; live: Live }): React.ReactElement {
  switch (c.kind) {
    case 'power':
      return (
        <g>
          <path d="M-30,-52 V-17 M-30,17 V32 M-42,26 V36 H-18 V26 M30,-52 V32 M18,26 V36 H42 V26" />
          <path d="M-13,0 H-1" strokeWidth={4} />
          <circle cx={-30} cy={0} r={17} fill="#FFFFFF" />
          <path d="M-30,-17 l-7,11 h14 z" fill={INK} stroke="none" />
          <circle cx={12} cy={0} r={13} fill={live.pump ? '#19C37D' : '#FFFFFF'} />
          <text x={12} y={5} textAnchor="middle" className="bn-sym-text">
            M
          </text>
        </g>
      );
    case 'tank':
      return <path d="M0,-18 V8 M-14,2 V12 H14 V2" />;
    case 'relief': {
      const open = live.flow > 0.05;
      return (
        <g>
          <path d="M0,-36 V-15 M0,15 V36" />
          <rect x={-15} y={-15} width={30} height={30} fill="#FFFFFF" />
          <path d={`M${open ? 0 : -7},11 V-9`} markerEnd="url(#bn-arrow)" stroke={open ? '#E2694A' : INK} />
          <path d={`M15,0 ${SPRING}`} />
          <path d="M11,12 L33,-13" markerEnd="url(#bn-arrow)" />
          <path d="M0,-27 H-26 V0 H-15" strokeDasharray="4 3" />
        </g>
      );
    }
    case 'gauge': {
      const frac = Math.max(0, Math.min(1, (live.bar.P ?? 0) / 160));
      const a = ((-120 + frac * 240) * Math.PI) / 180;
      const ticks = [0, 40, 80, 120, 160].map((v) => {
        const t = ((-120 + (v / 160) * 240) * Math.PI) / 180;
        return `M${Math.sin(t) * 18},${-4 - Math.cos(t) * 18} L${Math.sin(t) * 22},${-4 - Math.cos(t) * 22}`;
      });
      return (
        <g>
          <path d="M0,18 V30" />
          <circle cx={0} cy={-4} r={22} fill="#FFFFFF" />
          <path d={ticks.join(' ')} strokeWidth={1.5} />
          <path d={`M0,-4 L${Math.sin(a) * 17},${-4 - Math.cos(a) * 17}`} stroke="#E5432D" strokeWidth={2.5} />
          <circle cx={0} cy={-4} r={2.5} fill={INK} stroke="none" />
        </g>
      );
    }
    case 'dcv43':
      return (
        <g>
          <path d="M-16,34 V24 M16,34 V24 M-16,-34 V-24 M16,-34 V-24" />
          <g transform={`translate(${live.spool * 64},0)`}>
            <Box kind="par" at={-64} />
            <Box kind={c.centre ?? 'closed'} at={0} />
            <Box kind="cross" at={64} />
            <rect x={-96} y={-24} width={192} height={48} />
            <path d="M-32,-24 V24 M32,-24 V24" />
            <path d="M-96,0 H-104 L-113,-17" />
            <circle cx={-113} cy={-17} r={4} fill={INK} />
            <path d="M96,-9 H108 V9 H96 M100,-9 v4 M104,-9 v4" />
          </g>
        </g>
      );
    case 'dcv42':
    case 'dcv32': {
      const three = c.kind === 'dcv32';
      return (
        <g>
          <path d={three ? 'M-16,34 V24 M16,34 V24 M-16,-34 V-24' : 'M-16,34 V24 M16,34 V24 M-16,-34 V-24 M16,-34 V-24'} />
          <g transform={`translate(${((live.spool + 1) / 2) * 64},0)`}>
            <Box kind={three ? 'p2a' : 'par'} at={-64} />
            <Box kind={three ? 'a2t' : 'cross'} at={0} />
            <rect x={-96} y={-24} width={128} height={48} />
            <path d="M-32,-24 V24" />
            <path d="M-96,0 H-102 L-109,-15" />
            <circle cx={-109} cy={-15} r={4} fill={INK} />
            <path d={`M32,0 ${SPRING}`} />
          </g>
        </g>
      );
    }
    case 'cyl':
    case 'cyl1': {
      const px = -100 + Math.max(0, Math.min(1, live.frac)) * STROKE_PX;
      const two = c.kind === 'cyl';
      const pull = live.load < 0;
      const lsFrac = live.el && live.el.ls1Mm > 0 && live.stroke ? Math.max(0, Math.min(1, live.el.ls1Mm / live.stroke)) : -1;
      const lsX = lsFrac >= 0 ? -100 + lsFrac * STROKE_PX + 196 : 0;
      const lsHit = Boolean(live.el?.ls1);
      return (
        <g>
          <rect x={-110} y={-20} width={px - 4 + 110} height={40} fill={pressureColor(live.bar.A ?? 0)} fillOpacity={0.4} stroke="none" />
          {two && <rect x={px + 4} y={-20} width={90 - px - 4} height={40} fill={pressureColor(live.bar.B ?? 0)} fillOpacity={0.4} stroke="none" />}
          <rect x={px + 4} y={-5} width={190} height={10} fill="#D5DDE0" />
          <rect x={-110} y={-20} width={200} height={40} />
          <rect x={px - 4} y={-20} width={8} height={40} fill={INK} />
          <rect x={px + 194} y={-13} width={6} height={26} fill={INK} />
          <path d={two ? 'M-92,20 V30 M72,20 V30' : 'M-92,20 V30 M72,20 v7 m-4,0 h8'} />
          {lsFrac >= 0 && (
            <g>
              <line x1={lsX} y1={-34} x2={lsX} y2={-16} stroke={lsHit ? '#19C37D' : '#E2694A'} strokeWidth={2} />
              <circle cx={lsX} cy={-16} r={5} fill={lsHit ? '#19C37D' : '#FFFFFF'} stroke={lsHit ? '#0C7550' : '#E2694A'} strokeWidth={2} />
              <text x={lsX} y={-39} textAnchor="middle" fontSize={10} fontWeight={700} fill={lsHit ? '#0C7550' : '#E2694A'} stroke="none">
                LS1
              </text>
            </g>
          )}
          {live.load !== 0 && (
            <path d={pull ? `M${px + 208},0 H${px + 232}` : `M${px + 236},0 H${px + 212}`} stroke="#E2694A" strokeWidth={3} markerEnd="url(#bn-force)" />
          )}
        </g>
      );
    }
    case 'check': {
      const open = live.flow > 0.05 ? 3 : 0;
      return (
        <g>
          <path d="M-30,0 H-10 M-10,0 L1,-9 M-10,0 L1,9 M9,0 H30" />
          <circle cx={2 + open} cy={0} r={5.5} fill="#FFFFFF" />
        </g>
      );
    }
    case 'throttle':
      return (
        <g>
          <path d="M-30,0 H30 M-10,-13 Q0,-4 10,-13 M-10,13 Q0,4 10,13" />
          <path d="M-13,15 L13,-17" markerEnd="url(#bn-arrow)" />
        </g>
      );
    case 'flowctl': {
      const open = live.flow < -0.05 ? -3 : 0;
      return (
        <g>
          <rect x={-31} y={-29} width={62} height={58} strokeDasharray="9 3 2 3" strokeWidth={1.2} />
          <path d="M-40,0 H-24 M24,0 H40 M-24,-14 V14 M24,-14 V14 M-24,-14 H24 M-8,-23 Q0,-16 8,-23 M-8,-5 Q0,-12 8,-5" />
          <path d="M-11,-3 L11,-26" markerEnd="url(#bn-arrow)" />
          <path d="M24,14 H10 M10,14 L-1,5 M10,14 L-1,23 M-9,14 H-24" />
          <circle cx={-2 + open} cy={14} r={5.5} fill="#FFFFFF" />
        </g>
      );
    }
    case 'pcflow': {
      const open = live.flow < -0.05 ? -3 : 0;
      return (
        <g>
          <rect x={-31} y={-29} width={62} height={58} strokeDasharray="9 3 2 3" strokeWidth={1.2} />
          <path d="M-40,0 H-24 M24,0 H40 M-24,-14 V14 M24,-14 V14 M-24,-14 H24 M-8,-23 Q0,-16 8,-23 M-8,-5 Q0,-12 8,-5" />
          <path d="M-11,-3 L11,-26" markerEnd="url(#bn-arrow)" />
          <path d="M0,-3 V-25" stroke={live.flow > 0.05 ? '#19C37D' : INK} strokeWidth={1.4} markerEnd="url(#bn-arrow)" />
          <path d="M-4,-14 H4" stroke={live.flow > 0.05 ? '#19C37D' : INK} strokeWidth={1.4} />
          <path d="M24,14 H10 M10,14 L-1,5 M10,14 L-1,23 M-9,14 H-24" />
          <circle cx={-2 + open} cy={14} r={5.5} fill="#FFFFFF" />
        </g>
      );
    }
    case 'pocheck': {
      const open = live.flow > 0.05 || live.spool > 0.02 ? 3 : 0;
      return (
        <g>
          <path d="M-34,0 H-10 M-10,0 L1,-9 M-10,0 L1,9 M9,0 H34" />
          <path d="M0,30 V9" strokeDasharray="4 3" stroke={live.spool > 0.02 ? '#E2694A' : INK} />
          <circle cx={2 + open} cy={0} r={5.5} fill="#FFFFFF" />
        </g>
      );
    }
    case 'counterbalance': {
      const openRelief = live.flow > 0.05;
      const openCheck = live.flow < -0.05 ? -3 : 0;
      const pilotOn = (live.bar.X ?? 0) > 2;
      return (
        <g>
          <rect x={-36} y={-30} width={72} height={60} strokeDasharray="9 3 2 3" strokeWidth={1.2} />
          {/* 外部導引 X 口 */}
          <path d="M0,36 V22 H-18 V-12 H-12" strokeDasharray="4 3" stroke={pilotOn ? '#19C37D' : INK} strokeWidth={1.4} />
          {/* 主配衡閥本體 */}
          <path d="M-44,0 H-22 M-22,-12 V14 M22,-12 V14 M22,0 H44" />
          <circle cx={-22} cy={0} r={2} fill={INK} />
          <circle cx={22} cy={0} r={2} fill={INK} />
          <path d="M-22,-12 H-12 M12,-12 H22" />
          <rect x={-12} y={-22} width={24} height={20} fill="#FFFFFF" />
          <path
            d={openRelief ? 'M-12,-12 H7' : 'M-12,-7 H3'}
            markerEnd="url(#bn-arrow)"
            stroke={openRelief ? '#19C37D' : INK}
            strokeWidth={openRelief ? 2.2 : 1.8}
          />
          {/* 可調彈簧 */}
          <path d="M12,-12 l2,-4 l3,8 l3,-8 l2,4" />
          <path d="M10,-4 L24,-20" markerEnd="url(#bn-arrow)" strokeWidth={1.4} />
          {/* 單向反向旁通閥 (B -> A 自由通過) */}
          <path d="M22,14 H10 M10,14 L-1,5 M10,14 L-1,23 M-9,14 H-22" />
          <circle cx={-2 + openCheck} cy={14} r={5} fill="#FFFFFF" />
        </g>
      );
    }
    case 'sequence': {
      const openRelief = live.flow > 0.05;
      const openCheck = live.flow < -0.05 ? -3 : 0;
      const pilotOn = (live.bar.A ?? 0) > 30;
      return (
        <g>
          <rect x={-36} y={-30} width={72} height={60} strokeDasharray="9 3 2 3" strokeWidth={1.2} />
          {/* 內部先導線：由一次側 A 引出至閥芯推動端 */}
          <path d="M-22,0 V-12 H-12" strokeDasharray="4 3" stroke={pilotOn ? '#19C37D' : INK} strokeWidth={1.4} />
          {/* 外洩口 T 引出線 */}
          <path d="M18,-12 V22 H0 V36" strokeDasharray="4 3" stroke={INK} strokeWidth={1.3} />
          {/* 主順序閥管路與閥座 */}
          <path d="M-44,0 H-22 M-22,-12 V14 M22,-12 V14 M22,0 H44" />
          <circle cx={-22} cy={0} r={2} fill={INK} />
          <circle cx={22} cy={0} r={2} fill={INK} />
          <path d="M-22,-12 H-12 M12,-12 H22" />
          <rect x={-12} y={-22} width={24} height={20} fill="#FFFFFF" />
          <path
            d={openRelief ? 'M-12,-12 H7' : 'M-12,-7 H3'}
            markerEnd="url(#bn-arrow)"
            stroke={openRelief ? '#19C37D' : INK}
            strokeWidth={openRelief ? 2.2 : 1.8}
          />
          {/* 可調彈簧 */}
          <path d="M12,-12 l2,-4 l3,8 l3,-8 l2,4" />
          <path d="M10,-4 L24,-20" markerEnd="url(#bn-arrow)" strokeWidth={1.4} />
          {/* 單向反向旁通閥 (B -> A 自由回流) */}
          <path d="M22,14 H10 M10,14 L-1,5 M10,14 L-1,23 M-9,14 H-22" />
          <circle cx={-2 + openCheck} cy={14} r={5} fill="#FFFFFF" />
        </g>
      );
    }
    case 'reducing': {
      const throttled = live.spool < 0.2 || (live.bar.B ?? 0) >= 23;
      const openCheck = live.flow < -0.05 ? -3 : 0;
      const pilotOn = (live.bar.B ?? 0) > 15;
      return (
        <g>
          <rect x={-36} y={-30} width={72} height={60} strokeDasharray="9 3 2 3" strokeWidth={1.2} />
          {/* 內部先導線：由二次側 B 口引出，反饋至閥芯推動端 */}
          <path d="M22,0 V-24 H-18 V-12 H-12" strokeDasharray="4 3" stroke={pilotOn ? '#19C37D' : INK} strokeWidth={1.4} />
          {/* 外洩口 T 引出線：彈簧腔直接接油箱 */}
          <path d="M18,-12 V22 H0 V36" strokeDasharray="4 3" stroke={INK} strokeWidth={1.3} />
          {/* 主減壓閥管路與閥座（常開型） */}
          <path d="M-44,0 H-22 M-22,-12 V14 M22,-12 V14 M22,0 H44" />
          <circle cx={-22} cy={0} r={2} fill={INK} />
          <circle cx={22} cy={0} r={2} fill={INK} />
          <path d="M-22,-12 H-12 M12,-12 H22" />
          <rect x={-12} y={-22} width={24} height={20} fill="#FFFFFF" />
          {/* 常開箭頭：平時直接貫通，達到調定壓力時閥芯關小節流 */}
          <path
            d={throttled ? 'M-12,-16 H3' : 'M-12,-12 H7'}
            markerEnd="url(#bn-arrow)"
            stroke={throttled ? '#D9930D' : '#19C37D'}
            strokeWidth={2.0}
          />
          {/* 可調彈簧 */}
          <path d="M12,-12 l2,-4 l3,8 l3,-8 l2,4" />
          <path d="M10,-4 L24,-20" markerEnd="url(#bn-arrow)" strokeWidth={1.4} />
          {/* 單向反向旁通閥 (B -> A 自由回流) */}
          <path d="M22,14 H10 M10,14 L-1,5 M10,14 L-1,23 M-9,14 H-22" />
          <circle cx={-2 + openCheck} cy={14} r={5} fill="#FFFFFF" />
        </g>
      );
    }
    case 'accumulator': {
      const u = Math.max(0, Math.min(1, live.spool));
      const pBar = live.bar.P ?? 0;
      const memY = 12 - u * 28;
      const bleeding = live.flow < -0.05 || (live.bar.T ?? 0) > 0.5;
      return (
        <g>
          {/* 安全模組底板外框 */}
          <rect x={-36} y={-38} width={72} height={76} strokeDasharray="9 3 2 3" strokeWidth={1.2} />
          {/* 蓄壓器主體鋼瓶 (ISO 1219 膠囊形) */}
          <path
            d="M-28,-14 C-28,-32 4,-32 4,-14 V4 C4,20 -28,20 -28,4 Z"
            fill="#FFFFFF"
            stroke={INK}
            strokeWidth={1.8}
          />
          {/* 存油區域（動態充液高度與壓力顏色） */}
          {u > 0.02 && (
            <path
              d={`M-27,${memY} Q-12,${memY + 5} 3,${memY} V4 C3,19 -27,19 -27,4 Z`}
              fill={pressureColor(pBar)}
              fillOpacity={0.5}
              stroke="none"
            />
          )}
          {/* 氣囊隔膜 (Bladder) */}
          <path
            d={`M-28,${memY} Q-12,${memY + 5} 4,${memY}`}
            fill="none"
            stroke={INK}
            strokeWidth={2}
          />
          {/* 頂部氮氣充氣閥與 N2 標籤 */}
          <path d="M-12,-30 V-35 M-16,-35 H-8" stroke={INK} strokeWidth={1.5} />
          <text x={-12} y={-17} textAnchor="middle" className="bn-sym-text" fontSize={9} fill="#7A8790" fontWeight={600}>
            N₂
          </text>
          {/* P 口主進出油管 */}
          <path d="M-20,38 V17" stroke={INK} strokeWidth={1.6} />
          <circle cx={-20} cy={24} r={2} fill={INK} />
          {/* 手動洩壓閥管路（通往 T 口） */}
          <path d="M-20,24 H20 V38" stroke={bleeding ? '#2E6FD9' : INK} strokeWidth={bleeding ? 2 : 1.5} />
          {/* 手動洩壓閥符號 (可調節流閥/截止閥) */}
          <path d="M15,20 Q20,24 25,20 M15,28 Q20,24 25,28" stroke={INK} strokeWidth={1.4} fill="none" />
          <path d="M12,29 L28,15" markerEnd="url(#bn-arrow)" stroke={INK} strokeWidth={1.4} />
          <path d="M20,18 V10 M15,10 H25" stroke={INK} strokeWidth={1.5} />
        </g>
      );
    }
    case 'sol42': {
      const y1 = Boolean(live.el?.y1) || live.spool > 0.1;
      return (
        <g>
          <path d="M-16,34 V24 M16,34 V24 M-16,-34 V-24 M16,-34 V-24" />
          <g transform={`translate(${((live.spool + 1) / 2) * 64},0)`}>
            <Box kind="par" at={-64} />
            <Box kind="cross" at={0} />
            <rect x={-96} y={-24} width={128} height={48} />
            <path d="M-32,-24 V24" />
            {/* ISO 1219 single solenoid coil (Y1) with diagonal slash */}
            <rect x={-124} y={-13} width={28} height={26} fill={y1 ? '#19C37D' : '#FFFFFF'} stroke={y1 ? '#0C7550' : INK} strokeWidth={2} />
            <path d="M-118,13 L-102,-13" stroke={y1 ? '#FFFFFF' : INK} strokeWidth={1.8} />
            <text x={-110} y={-17} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={y1 ? '#0C7550' : INK} stroke="none">
              Y1
            </text>
            {/* Spring return */}
            <path d={`M32,0 ${SPRING}`} />
          </g>
        </g>
      );
    }
    case 'relay': {
      const el = live.el ?? { pbStart: false, pbStop: false, k1: false, y1: false, ls0: true, ls1: false, latch: false, ls1Mm: 0 };
      const feedAfterStop = !el.pbStop;
      const branchOn = feedAfterStop && (el.pbStart || (el.latch && el.k1));
      const coilOn = el.k1;
      const cOff = '#6C7A82';
      const cOn = '#0FA968';
      const cWarn = '#E5432D';
      return (
        <g>
          {/* Power rails */}
          <line x1={-108} y1={-34} x2={-108} y2={42} stroke={cWarn} strokeWidth={2.5} />
          <line x1={108} y1={-34} x2={108} y2={42} stroke="#2E6FD9" strokeWidth={2.5} />
          <text x={-108} y={-38} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={cWarn} stroke="none">
            +24V
          </text>
          <text x={108} y={-38} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#2E6FD9" stroke="none">
            0V
          </text>

          {/* Left feed to PB2 (NC Stop) */}
          <line x1={-108} y1={-18} x2={-90} y2={-18} stroke={cOn} strokeWidth={2} />
          <line x1={-90} y1={-25} x2={-90} y2={-11} stroke={el.pbStop ? cWarn : cOn} strokeWidth={2} />
          <line x1={-76} y1={-25} x2={-76} y2={-11} stroke={el.pbStop ? cWarn : cOn} strokeWidth={2} />
          <line x1={-92} y1={el.pbStop ? -26 : -22} x2={-74} y2={-14} stroke={el.pbStop ? cWarn : cOn} strokeWidth={2} />
          <text x={-83} y={-29} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={el.pbStop ? cWarn : INK} stroke="none">
            PB2
          </text>

          {/* Wire PB2 -> parallel branch */}
          <line x1={-76} y1={-18} x2={-58} y2={-18} stroke={feedAfterStop ? cOn : cOff} strokeWidth={2} />
          {/* Upper branch: PB1 (NO Start) */}
          <line x1={-58} y1={-18} x2={-42} y2={-18} stroke={feedAfterStop ? cOn : cOff} strokeWidth={2} />
          <line x1={-42} y1={-25} x2={-42} y2={-11} stroke={el.pbStart ? cOn : cOff} strokeWidth={2} />
          <line x1={-24} y1={-25} x2={-24} y2={-11} stroke={el.pbStart ? cOn : cOff} strokeWidth={2} />
          {el.pbStart && <line x1={-42} y1={-18} x2={-24} y2={-18} stroke={cOn} strokeWidth={2.2} />}
          <line x1={-24} y1={-18} x2={-8} y2={-18} stroke={branchOn ? cOn : cOff} strokeWidth={2} />
          <text x={-33} y={-29} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={el.pbStart ? cOn : INK} stroke="none">
            PB1
          </text>

          {/* Lower branch: K1 seal-in latching contact */}
          <line x1={-58} y1={-18} x2={-58} y2={12} stroke={el.latch && feedAfterStop ? cOn : cOff} strokeWidth={1.6} strokeDasharray={el.latch ? undefined : '4 3'} />
          <line x1={-58} y1={12} x2={-42} y2={12} stroke={el.latch && feedAfterStop ? cOn : cOff} strokeWidth={1.6} strokeDasharray={el.latch ? undefined : '4 3'} />
          <line x1={-42} y1={5} x2={-42} y2={19} stroke={el.latch && coilOn ? cOn : cOff} strokeWidth={2} strokeDasharray={el.latch ? undefined : '3 2'} />
          <line x1={-24} y1={5} x2={-24} y2={19} stroke={el.latch && coilOn ? cOn : cOff} strokeWidth={2} strokeDasharray={el.latch ? undefined : '3 2'} />
          {el.latch && coilOn && <line x1={-42} y1={12} x2={-24} y2={12} stroke={cOn} strokeWidth={2.2} />}
          {!el.latch && (
            <>
              <line x1={-39} y1={7} x2={-27} y2={17} stroke={cWarn} strokeWidth={2} />
              <line x1={-27} y1={7} x2={-39} y2={17} stroke={cWarn} strokeWidth={2} />
            </>
          )}
          <line x1={-24} y1={12} x2={-8} y2={12} stroke={el.latch && branchOn ? cOn : cOff} strokeWidth={1.6} strokeDasharray={el.latch ? undefined : '4 3'} />
          <line x1={-8} y1={12} x2={-8} y2={-18} stroke={el.latch && branchOn ? cOn : cOff} strokeWidth={1.6} strokeDasharray={el.latch ? undefined : '4 3'} />
          <text x={-33} y={1} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={el.latch ? (coilOn ? cOn : INK) : cWarn} stroke="none">
            K1
          </text>

          {/* LS1 (NC Limit Switch) */}
          <line x1={-8} y1={-18} x2={16} y2={-18} stroke={branchOn ? cOn : cOff} strokeWidth={2} />
          <line x1={16} y1={-25} x2={16} y2={-11} stroke={el.ls1 ? cWarn : branchOn ? cOn : cOff} strokeWidth={2} />
          <line x1={32} y1={-25} x2={32} y2={-11} stroke={el.ls1 ? cWarn : branchOn ? cOn : cOff} strokeWidth={2} />
          <line x1={14} y1={el.ls1 ? -27 : -22} x2={34} y2={-14} stroke={el.ls1 ? cWarn : branchOn ? cOn : cOff} strokeWidth={2} />
          <text x={24} y={-29} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={el.ls1 ? cWarn : INK} stroke="none">
            LS1
          </text>

          {/* Coil K1 */}
          <line x1={32} y1={-18} x2={58} y2={-18} stroke={coilOn ? cOn : cOff} strokeWidth={2} />
          <circle cx={72} cy={-18} r={14} fill={coilOn ? '#19C37D' : '#FFFFFF'} stroke={coilOn ? '#0C7550' : INK} strokeWidth={2} />
          <text x={72} y={-14.5} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={coilOn ? '#FFFFFF' : INK} stroke="none">
            K1
          </text>
          <line x1={86} y1={-18} x2={108} y2={-18} stroke={coilOn ? cOn : cOff} strokeWidth={2} />

          {/* Lower output rung: K1 -> Solenoid Y1 */}
          <line x1={-108} y1={35} x2={-18} y2={35} stroke={cOn} strokeWidth={1.6} />
          <line x1={-18} y1={29} x2={-18} y2={41} stroke={coilOn ? cOn : cOff} strokeWidth={1.8} />
          <line x1={-2} y1={29} x2={-2} y2={41} stroke={coilOn ? cOn : cOff} strokeWidth={1.8} />
          {coilOn && <line x1={-18} y1={35} x2={-2} y2={35} stroke={cOn} strokeWidth={2} />}
          <text x={-10} y={25} textAnchor="middle" fontSize={8} fontWeight={700} fill={coilOn ? cOn : INK} stroke="none">
            K1
          </text>
          <line x1={-2} y1={35} x2={56} y2={35} stroke={el.y1 ? cOn : cOff} strokeWidth={1.8} />
          <rect x={56} y={26} width={32} height={18} rx={2} fill={el.y1 ? '#19C37D' : '#FFFFFF'} stroke={el.y1 ? '#0C7550' : INK} strokeWidth={1.8} />
          <path d="M62,44 L82,26" stroke={el.y1 ? '#FFFFFF' : INK} strokeWidth={1.5} />
          <text x={45} y={38} textAnchor="end" fontSize={8.5} fontWeight={700} fill={el.y1 ? '#0C7550' : INK} stroke="none">
            Y1
          </text>
          <line x1={88} y1={35} x2={108} y2={35} stroke={el.y1 ? cOn : cOff} strokeWidth={1.8} />
        </g>
      );
    }
    case 'limitsw': {
      const el = live.el;
      const enabled = (el?.ls1Mm ?? 0) > 0;
      const hit = Boolean(el?.ls1);
      const col = !enabled ? '#9AA6AE' : hit ? '#19C37D' : '#E2694A';
      return (
        <g>
          {/* Roller cam arm */}
          <line x1={-32} y1={6} x2={-10} y2={-10} stroke={col} strokeWidth={2} strokeDasharray={enabled ? undefined : '4 3'} />
          <circle cx={-32} cy={6} r={5.5} fill={hit ? '#19C37D' : '#FFFFFF'} stroke={col} strokeWidth={2} />
          {/* NC contact */}
          <line x1={-6} y1={8} x2={12} y2={8} stroke={col} strokeWidth={2} strokeDasharray={enabled ? undefined : '4 3'} />
          <line x1={12} y1={-1} x2={12} y2={16} stroke={col} strokeWidth={2} />
          <line x1={26} y1={-1} x2={26} y2={16} stroke={col} strokeWidth={2} />
          <line x1={10} y1={hit ? -3 : 4} x2={28} y2={hit ? 10 : 12} stroke={col} strokeWidth={2} />
          <line x1={26} y1={8} x2={38} y2={8} stroke={col} strokeWidth={2} strokeDasharray={enabled ? undefined : '4 3'} />
          <text x={19} y={-9} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={hit ? '#0C7550' : enabled ? INK : '#7A8790'} stroke="none">
            {!enabled ? 'OFF' : hit ? 'OPEN' : 'NC'}
          </text>
        </g>
      );
    }
    default:
      return <g />;
  }
}
