/** 元件的油壓符號（依 ISO 1219 的畫法簡化）。座標以元件中心為原點，旋轉與翻面由實習台處理。 */
import React from 'react';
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
  /** 電氣油壓控制即時狀態 */
  electro?: {
    pb1: boolean;
    pb2: boolean;
    k1: boolean;
    y1: boolean;
    y2?: boolean;
    y3?: boolean;
    y4?: boolean;
    lsActive: boolean;
    ls2Active?: boolean;
    ls3Active?: boolean;
    ls4Active?: boolean;
    lsTripped: boolean;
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
      return (
        <g>
          <rect x={-110} y={-20} width={px - 4 + 110} height={40} fill={pressureColor(live.bar.A ?? 0)} fillOpacity={0.4} stroke="none" />
          {two && <rect x={px + 4} y={-20} width={90 - px - 4} height={40} fill={pressureColor(live.bar.B ?? 0)} fillOpacity={0.4} stroke="none" />}
          <rect x={px + 4} y={-5} width={190} height={10} fill="#D5DDE0" />
          <rect x={-110} y={-20} width={200} height={40} />
          <rect x={px - 4} y={-20} width={8} height={40} fill={INK} />
          <rect x={px + 194} y={-13} width={6} height={26} fill={INK} />
          <path d={two ? 'M-92,20 V30 M72,20 V30' : 'M-92,20 V30 M72,20 v7 m-4,0 h8'} />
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
    case 'dcv42sol': {
      const isV2 = c.id === 'V2';
      const y1On = isV2 ? Boolean(live.electro?.y3) : live.spool > 0.25 || Boolean(live.electro?.y1);
      const y2On = isV2 ? Boolean(live.electro?.y4) : (live.spool < -0.25 || Boolean(live.electro?.y2)) && c.coil === 'double';
      const conflict = isV2 && Boolean(live.electro?.signalConflict);
      const shift = ((live.spool + 1) / 2) * 64;
      const dbl = c.coil === 'double';
      const lbl1 = isV2 ? 'Y3' : 'Y1';
      const lbl2 = isV2 ? 'Y4' : 'Y2';
      return (
        <g>
          <path d="M-16,34 V24 M16,34 V24 M-16,-34 V-24 M16,-34 V-24" />
          <g transform={`translate(${shift},0)`}>
            <Box kind="par" at={-64} />
            <Box kind="cross" at={0} />
            <rect x={-96} y={-24} width={128} height={48} />
            <path d="M-32,-24 V24" />
            {/* Solenoid Y1 / Y3 (left) */}
            <rect x={-122} y={-10} width={26} height={20} fill={conflict ? '#E5432D' : y1On ? '#19C37D' : '#FFFFFF'} stroke={conflict ? '#8a2413' : y1On ? '#0c7550' : INK} />
            <path d="M-118,10 L-100,-10" stroke={conflict ? '#FFFFFF' : y1On ? '#0c4f35' : INK} strokeWidth={1.6} />
            <text x={-109} y={-14} textAnchor="middle" className="bn-sym-text" fontSize={10} fill={conflict ? '#b3301a' : y1On ? '#0c7550' : '#4a5560'}>
              {lbl1}
            </text>
            {/* Spring return or second solenoid Y2 / Y4 (right) */}
            {dbl ? (
              <g>
                <rect x={32} y={-10} width={26} height={20} fill={conflict ? '#E5432D' : y2On ? '#2E6FD9' : '#FFFFFF'} stroke={conflict ? '#8a2413' : y2On ? '#1b4f9c' : INK} />
                <path d="M36,10 L54,-10" stroke={conflict || y2On ? '#FFFFFF' : INK} strokeWidth={1.6} />
                <text x={45} y={-14} textAnchor="middle" className="bn-sym-text" fontSize={10} fill={conflict ? '#b3301a' : y2On ? '#1b4f9c' : '#4a5560'}>
                  {lbl2}
                </text>
              </g>
            ) : (
              <path d={`M32,0 ${SPRING}`} />
            )}
          </g>
        </g>
      );
    }
    case 'limit': {
      const hit =
        c.id === 'LS4'
          ? Boolean(live.electro?.ls4Active)
          : c.id === 'LS3'
            ? Boolean(live.electro?.ls3Active)
            : c.id === 'LS2'
              ? Boolean(live.electro?.ls2Active)
              : Boolean(live.electro?.lsActive);
      const en =
        c.id === 'LS4'
          ? Boolean(live.electro?.limit4)
          : c.id === 'LS3'
            ? Boolean(live.electro?.limit3)
            : c.id === 'LS2'
              ? Boolean(live.electro?.limit2)
              : live.electro?.seq2
                ? true
                : Boolean(live.electro?.limit);
      return (
        <g>
          {/* Mounting base & roller arm */}
          <rect x={-18} y={-18} width={36} height={26} rx={4} fill={hit ? '#d6f5e7' : '#FFFFFF'} stroke={hit ? '#0c7550' : INK} strokeWidth={1.8} />
          <circle cx={0} cy={-5} r={5} fill={hit ? '#19C37D' : en ? '#ffd34d' : '#c0c8ce'} stroke="none" />
          <path d={hit ? 'M0,8 L-6,17' : 'M0,8 L4,17'} stroke={hit ? '#0c7550' : INK} strokeWidth={2.2} />
          <circle cx={hit ? -6 : 4} cy={18} r={4.5} fill={hit ? '#19C37D' : '#FFFFFF'} stroke={hit ? '#0c7550' : INK} strokeWidth={1.8} />
          <text x={0} y={-2} textAnchor="middle" className="bn-sym-text" fontSize={1} fill="none">
            {' '}
          </text>
        </g>
      );
    }
    case 'relay': {
      const el = live.electro;
      const pb1 = Boolean(el?.pb1);
      const pb2 = Boolean(el?.pb2);
      const k1 = Boolean(el?.k1);
      const y1 = Boolean(el?.y1);
      const y2 = Boolean(el?.y2);
      const lsAct = Boolean(el?.lsActive);
      const ls2Act = Boolean(el?.ls2Active);
      const latch = Boolean(el?.latch);
      const lim = Boolean(el?.limit);
      const lim2 = Boolean(el?.limit2);
      const busCol = '#3b4a56';
      const hotCol = '#0c7550';
      const hotFill = '#19C37D';
      const blueCol = '#1b4f9c';
      const blueFill = '#2E6FD9';
      const cutCol = '#c9341b';
      const railL = -88;
      const railR = 88;

      if (c.relayMode === 'seq2') {
        const y3 = Boolean(el?.y3);
        const y4 = Boolean(el?.y4);
        const a0 = lsAct;
        const a1 = ls2Act;
        const b0 = Boolean(el?.ls3Active);
        const b1 = Boolean(el?.ls4Active);
        const b0En = Boolean(el?.limit3);
        const b1En = Boolean(el?.limit4);
        const conflict = Boolean(el?.signalConflict);
        const step = el?.seqStep ?? 0;
        const stepTxt = conflict ? 'CONFLICT!' : ['IDLE', 'A+', 'B+', 'B-', 'A-'][step] ?? 'IDLE';
        const row = (ry: number, lbl: string, active: boolean, coil: string, fill: string, stroke: string, sub?: string, bad?: boolean) => (
          <g>
            <path d={`M${railL},${ry} H-36 M-12,${ry} H46 M78,${ry} H${railR}`} stroke={bad ? cutCol : active ? stroke : busCol} strokeWidth={2} />
            {sub === 'OPEN' ? (
              <path d={`M-36,${ry} H-12`} stroke="#d9930d" strokeWidth={1.8} strokeDasharray="3 3" />
            ) : (
              <path d={active ? `M-36,${ry} H-12` : `M-36,${ry - 6} L-12,${ry}`} stroke={bad ? cutCol : active ? stroke : INK} strokeWidth={2} />
            )}
            <text x={-24} y={ry - 9} textAnchor="middle" className="bn-sym-text" fontSize={7.8} fill={bad ? cutCol : active ? stroke : '#4a5560'}>
              {sub ?? lbl}
            </text>
            <rect x={46} y={ry - 9} width={32} height={18} rx={3} fill={active ? fill : '#FFFFFF'} stroke={active ? stroke : INK} strokeWidth={1.8} />
            <text x={62} y={ry + 3.5} textAnchor="middle" className="bn-sym-text" fontSize={8.5} fill={active ? '#ffffff' : INK}>
              {coil}
            </text>
          </g>
        );
        return (
          <g fontFamily="var(--mono)">
            <path d={`M${railL},-66 V64 M${railR},-66 V64`} stroke={busCol} strokeWidth={2.4} />
            <text x={railL} y={-71} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill={cutCol}>
              +24V
            </text>
            <text x={railR} y={-71} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill={blueFill}>
              0V
            </text>
            <text x={0} y={-70} textAnchor="middle" className="bn-sym-text" fontSize={8.5} fill={conflict ? cutCol : latch ? hotCol : '#b87600'}>
              {latch ? 'K1 MEM ON' : 'DIRECT (OVERLAP)'}
            </text>
            {row(-50, 'PB1·a0·b0', y1, 'Y1', hotFill, hotCol, 'a0·b0')}
            {row(-26, 'a1', y3, 'Y3', conflict ? '#E5432D' : hotFill, conflict ? cutCol : hotCol, conflict ? 'a1 (LOCK)' : a1 && !k1 ? 'a1' : 'a1', conflict)}
            {row(-2, 'b1', y4, 'Y4', conflict ? '#E5432D' : blueFill, conflict ? cutCol : blueCol, !b1En ? 'OPEN' : conflict ? 'b1 (LOCK)' : 'b1', conflict)}
            {row(22, 'b0', y2, 'Y2', blueFill, blueCol, !b0En ? 'OPEN' : 'b0')}
            {/* K1 group indicator + step badge */}
            <circle cx={-62} cy={50} r={9} fill={k1 ? hotFill : '#FFFFFF'} stroke={k1 ? hotCol : INK} strokeWidth={1.7} />
            <text x={-62} y={53} textAnchor="middle" className="bn-sym-text" fontSize={7.5} fill={k1 ? '#ffffff' : INK}>
              K1
            </text>
            <text x={14} y={53} textAnchor="middle" className="bn-sym-text" fontSize={9} fill={conflict ? cutCol : '#22313b'}>
              {`STEP:${stepTxt} · C:${el?.cycles ?? 0}`}
            </text>
            <text x={0} y={73} textAnchor="middle" className="bn-sym-text" fontSize={8.2} fill="#4a5560">
              {`a0:${a0 ? 1 : 0} a1:${a1 ? 1 : 0} b0:${b0 ? 1 : 0} b1:${b1 ? 1 : 0}`}
            </text>
          </g>
        );
      }

      if (c.relayMode === 'recip') {
        const ls1Hot = lim && lsAct;
        const ls2Hot = lim2 && ls2Act;
        const reqExt = !pb2 && (pb1 || (latch && k1));
        return (
          <g fontFamily="var(--mono)">
            <path d={`M${railL},-66 V70 M${railR},-66 V70`} stroke={busCol} strokeWidth={2.4} />
            <text x={railL} y={-71} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill={cutCol}>
              +24V
            </text>
            <text x={railR} y={-71} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill={blueFill}>
              0V
            </text>

            {/* Rung 1: PB2(NC) -> [PB1 || (AUTO && K1)] -> (K1) */}
            <path d={`M${railL},-48 H-72`} stroke={!pb2 ? hotCol : busCol} strokeWidth={2} />
            <path d="M-72,-48 V-44 M-54,-48 V-44" stroke={!pb2 ? hotCol : busCol} strokeWidth={1.8} />
            <path d={pb2 ? 'M-72,-54 H-54' : 'M-72,-46 H-54'} stroke={pb2 ? cutCol : hotCol} strokeWidth={2.2} />
            <text x={-63} y={-58} textAnchor="middle" className="bn-sym-text" fontSize={8.5}>
              PB2
            </text>
            <path d="M-54,-48 H-36 M-18,-48 H54" stroke={reqExt && latch ? hotCol : busCol} strokeWidth={2} />
            <path d={pb1 ? 'M-36,-48 H-18' : 'M-36,-54 L-18,-48'} stroke={pb1 ? hotCol : busCol} strokeWidth={2.2} />
            <text x={-27} y={-58} textAnchor="middle" className="bn-sym-text" fontSize={8.5}>
              PB1
            </text>
            {/* Parallel AUTO-K1 Latch */}
            <path d="M-42,-48 V-22 H-32 M-18,-22 H16 V-48" stroke={latch && k1 ? hotCol : '#8c9aa4'} strokeWidth={1.6} strokeDasharray={latch ? undefined : '4 3'} />
            <path d="M-30,-27 V-17 M-20,-27 V-17" stroke={latch ? (k1 ? hotCol : INK) : '#9aa6b0'} strokeWidth={1.8} />
            {!latch && <path d="M-33,-17 L-17,-27" stroke={cutCol} strokeWidth={1.5} />}
            <text x={-2} y={-28} textAnchor="middle" className="bn-sym-text" fontSize={8} fill={latch ? (k1 ? hotCol : '#3b4a56') : cutCol}>
              {latch ? 'AUTO' : '1×'}
            </text>
            {/* K1 Coil */}
            <circle cx={66} cy={-48} r={11} fill={k1 ? hotFill : '#FFFFFF'} stroke={k1 ? hotCol : INK} strokeWidth={2} />
            <text x={66} y={-44.5} textAnchor="middle" className="bn-sym-text" fontSize={9} fill={k1 ? '#ffffff' : INK}>
              K1
            </text>
            <path d={`M77,-48 H${railR}`} stroke={k1 ? hotCol : busCol} strokeWidth={2} />

            {/* Rung 2: [PB1/K1] -> LS1(NO, 10mm) -> [Y1] */}
            <path d={`M${railL},14 H-54 M-38,14 H-6 M14,14 H50 M82,14 H${railR}`} stroke={y1 ? hotCol : busCol} strokeWidth={2} />
            <path d="M-54,8 V20 M-38,8 V20" stroke={reqExt ? hotCol : INK} strokeWidth={1.9} />
            {reqExt && <path d="M-54,14 H-38" stroke={hotCol} strokeWidth={2} />}
            <text x={-46} y={2} textAnchor="middle" className="bn-sym-text" fontSize={8.5}>
              K1
            </text>
            {lim ? (
              <g>
                <path d={ls1Hot ? 'M-6,14 H14' : 'M-6,6 L14,13'} stroke={ls1Hot ? hotCol : INK} strokeWidth={2.2} />
                <text x={4} y={2} textAnchor="middle" className="bn-sym-text" fontSize={8.5} fill={ls1Hot ? hotCol : INK}>
                  LS1
                </text>
              </g>
            ) : (
              <g>
                <path d="M-6,14 H14" stroke="#d9930d" strokeWidth={2} strokeDasharray="3 3" />
                <text x={4} y={2} textAnchor="middle" className="bn-sym-text" fontSize={8} fill="#b87600">
                  OPEN
                </text>
              </g>
            )}
            <rect x={50} y={3} width={32} height={22} rx={3} fill={y1 ? hotFill : '#FFFFFF'} stroke={y1 ? hotCol : INK} strokeWidth={2} />
            <path d="M54,25 L78,3" stroke={y1 ? '#0c4f35' : '#8c9aa4'} strokeWidth={1.4} />
            <text x={66} y={18} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill={y1 ? '#ffffff' : INK}>
              Y1
            </text>

            {/* Rung 3: LS2(NO, 180mm) -> [Y2] */}
            <path d={`M${railL},50 H-12 M12,50 H50 M82,50 H${railR}`} stroke={y2 ? blueCol : busCol} strokeWidth={2} />
            {lim2 ? (
              <g>
                <path d={ls2Hot ? 'M-12,50 H12' : 'M-12,42 L12,49'} stroke={ls2Hot ? blueCol : INK} strokeWidth={2.2} />
                <text x={0} y={39} textAnchor="middle" className="bn-sym-text" fontSize={8.5} fill={ls2Hot ? blueCol : INK}>
                  LS2
                </text>
              </g>
            ) : (
              <g>
                <path d="M-12,50 H12" stroke="#d9930d" strokeWidth={2} strokeDasharray="3 3" />
                <text x={0} y={39} textAnchor="middle" className="bn-sym-text" fontSize={8} fill="#b87600">
                  OPEN
                </text>
              </g>
            )}
            <rect x={50} y={39} width={32} height={22} rx={3} fill={y2 ? blueFill : '#FFFFFF'} stroke={y2 ? blueCol : INK} strokeWidth={2} />
            <path d="M54,61 L78,39" stroke={y2 ? '#ffffff' : '#8c9aa4'} strokeWidth={1.4} />
            <text x={66} y={54} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill={y2 ? '#ffffff' : INK}>
              Y2
            </text>
            <text x={0} y={76} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill="#3b4a56">
              {`CYC:${el?.cycles ?? 0}`}
            </text>
          </g>
        );
      }

      const lsOpen = lim && lsAct;
      return (
        <g fontFamily="var(--mono)">
          {/* Power rails */}
          <path d={`M${railL},-58 V62 M${railR},-58 V62`} stroke={busCol} strokeWidth={2.4} />
          <text x={railL} y={-64} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill="#c9341b">
            +24V
          </text>
          <text x={railR} y={-64} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill="#2e6fd9">
            0V
          </text>

          {/* Rung 1: PB2(NC) -> [PB1(NO) || K1(NO)] -> LS1(NC) -> (K1) */}
          <path d={`M${railL},-28 H-74`} stroke={!pb2 ? hotCol : busCol} strokeWidth={2} />
          {/* PB2 NC */}
          <path d="M-74,-28 V-24 M-56,-28 V-24" stroke={!pb2 ? hotCol : busCol} strokeWidth={1.8} />
          <path d={pb2 ? 'M-74,-34 H-56' : 'M-74,-26 H-56'} stroke={pb2 ? cutCol : hotCol} strokeWidth={2.2} />
          <text x={-65} y={-42} textAnchor="middle" className="bn-sym-text" fontSize={9.5}>
            PB2
          </text>

          <path d="M-56,-28 H-42" stroke={!pb2 ? hotCol : busCol} strokeWidth={2} />
          {/* PB1 NO branch */}
          <path d="M-42,-28 H-32 M-14,-28 H-2" stroke={pb1 && !pb2 ? hotCol : busCol} strokeWidth={2} />
          <path d={pb1 ? 'M-32,-28 H-14' : 'M-32,-35 L-14,-28'} stroke={pb1 ? hotCol : busCol} strokeWidth={2.2} />
          <text x={-23} y={-42} textAnchor="middle" className="bn-sym-text" fontSize={9.5}>
            PB1
          </text>

          {/* Parallel K1 Seal-In Latch branch */}
          <path d="M-42,-28 V8 H-30 M-16,8 H-2 V-28" stroke={latch && k1 ? hotCol : '#8c9aa4'} strokeWidth={1.7} strokeDasharray={latch ? undefined : '4 3'} />
          <path d="M-28,2 V14 M-18,2 V14" stroke={latch ? (k1 ? hotCol : INK) : '#9aa6b0'} strokeWidth={2} />
          {!latch && <path d="M-31,14 L-15,2" stroke={cutCol} strokeWidth={1.6} />}
          <text x={-23} y={28} textAnchor="middle" className="bn-sym-text" fontSize={9} fill={latch ? (k1 ? hotCol : '#3b4a56') : cutCol}>
            {latch ? 'K1' : 'OFF'}
          </text>

          {/* LS1 NC or BYPASS */}
          <path d="M-2,-28 H14 M36,-28 H54" stroke={!lsOpen && k1 ? hotCol : busCol} strokeWidth={2} />
          {lim ? (
            <g>
              <path d="M14,-28 V-24 M36,-28 V-24" stroke={!lsOpen && k1 ? hotCol : INK} strokeWidth={1.8} />
              <path d={lsOpen ? 'M14,-35 L36,-29' : 'M14,-25 H36'} stroke={lsOpen ? cutCol : k1 ? hotCol : INK} strokeWidth={2.2} />
              <text x={25} y={-42} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill={lsOpen ? cutCol : INK}>
                LS1
              </text>
            </g>
          ) : (
            <g>
              <path d="M14,-28 H36" stroke="#d9930d" strokeWidth={2.2} strokeDasharray="4 3" />
              <text x={25} y={-42} textAnchor="middle" className="bn-sym-text" fontSize={9} fill="#b87600">
                BYP
              </text>
            </g>
          )}

          {/* K1 Relay Coil */}
          <circle cx={66} cy={-28} r={12} fill={k1 ? hotFill : '#FFFFFF'} stroke={k1 ? hotCol : INK} strokeWidth={2} />
          <text x={66} y={-24.5} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill={k1 ? '#ffffff' : INK}>
            K1
          </text>
          <path d={`M78,-28 H${railR}`} stroke={k1 ? hotCol : busCol} strokeWidth={2} />

          {/* Rung 2: K1(NO) -> [Y1] Solenoid */}
          <path d={`M${railL},48 H-28 M-14,48 H50 M82,48 H${railR}`} stroke={y1 ? hotCol : busCol} strokeWidth={2} />
          <path d="M-28,42 V54 M-14,42 V54" stroke={y1 ? hotCol : INK} strokeWidth={2} />
          {y1 && <path d="M-28,48 H-14" stroke={hotCol} strokeWidth={2} />}
          <text x={-21} y={67} textAnchor="middle" className="bn-sym-text" fontSize={9} fill={y1 ? hotCol : '#3b4a56'}>
            K1
          </text>
          <rect x={50} y={37} width={32} height={22} rx={3} fill={y1 ? hotFill : '#FFFFFF'} stroke={y1 ? hotCol : INK} strokeWidth={2} />
          <path d="M54,59 L78,37" stroke={y1 ? '#0c4f35' : '#8c9aa4'} strokeWidth={1.4} />
          <text x={66} y={52} textAnchor="middle" className="bn-sym-text" fontSize={9.5} fill={y1 ? '#ffffff' : INK}>
            Y1
          </text>
        </g>
      );
    }
    default:
      return <g />;
  }
}
