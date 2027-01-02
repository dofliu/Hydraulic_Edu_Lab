/** 24V DC 繼電器階梯圖控制面板：顯示電流導通、按鈕、自保持接點 K1、極限開關 LS2 與電磁線圈 Y1。 */
import React from 'react';
import { tr } from '../i18n';

export interface LadderProps {
  latchOn: boolean;
  /** 0: 未接（跳過）, 1: NC 常閉（正確）, 2: NO 常開（誤接） */
  lsMode: number;
  startPressed: boolean;
  stopPressed: boolean;
  lsHit: boolean;
  k1On: boolean;
  y1On: boolean;
  /** 點擊圖面上的接點可直接切換配線（唯讀展示時可省略） */
  onToggleLatch?: () => void;
  onCycleLs?: () => void;
  /** 可選的標題，預設為 24V DC 控制階梯圖 */
  compact?: boolean;
}

const HOT = '#19C37D';
const COIL = '#E5432D';
const OFF = '#2C3A45';
const WARN = '#D9930D';
const WIRE_OFF = '#94A3B8';

export const LadderPanel: React.FC<LadderProps> = ({
  latchOn,
  lsMode,
  startPressed,
  stopPressed,
  lsHit,
  k1On,
  y1On,
  onToggleLatch,
  onCycleLs,
  compact = false,
}) => {
  const afterStop = !stopPressed;
  const startClosed = startPressed;
  const latchClosed = latchOn && k1On;
  const afterBranch = afterStop && (startClosed || latchClosed);
  const lsClosed = lsMode === 0 ? true : lsMode === 1 ? !lsHit : lsHit;
  const lsLabel = lsMode === 0 ? tr('未接') : lsMode === 1 ? 'NC' : 'NO';
  const lsColor = lsMode === 0 ? WARN : lsMode === 2 ? COIL : lsHit ? HOT : OFF;
  const rail24 = '#E5432D';
  const rail0 = '#2E6FD9';

  return (
    <div className={`ladder-wrap${compact ? ' compact' : ''}`} role="region" aria-label={tr('24V DC 控制階梯圖')}>
      <div className="ladder-head">
        <span className="ladder-title">{tr('24V DC 控制階梯圖')}</span>
        <span className="ladder-badges">
          <em className={k1On ? 'on' : ''}>K1: {k1On ? 'ON' : 'OFF'}</em>
          <em className={y1On ? 'sol' : ''}>Y1: {y1On ? 'ON' : 'OFF'}</em>
          <em className={lsHit ? 'on' : ''}>LS2: {lsHit ? tr('觸發') : tr('待機')}</em>
        </span>
      </div>
      <svg className="ladder-svg" viewBox="0 0 700 206" role="img" aria-label={tr('繼電器自保持與極限開關階梯圖')}>
        <rect width="700" height="206" rx="10" fill="#F8FAF8" />

        {/* +24V and 0V power rails */}
        <line x1="44" y1="16" x2="44" y2="194" stroke={rail24} strokeWidth="4" strokeLinecap="round" />
        <line x1="656" y1="16" x2="656" y2="194" stroke={rail0} strokeWidth="4" strokeLinecap="round" />
        <text x="44" y="13" textAnchor="middle" fontSize="11" fontWeight="700" fill={rail24}>
          +24V
        </text>
        <text x="656" y="13" textAnchor="middle" fontSize="11" fontWeight="700" fill={rail0}>
          0V
        </text>

        {/* ---- Rung 1: STOP(NC) - [START(NO) || K1(NO)] - LS2 - (K1) ---- */}
        {/* Rail to STOP */}
        <line x1="44" y1="54" x2="108" y2="54" stroke={HOT} strokeWidth="3.2" />
        {/* STOP NC pushbutton */}
        <g transform="translate(132,54)">
          <line x1="-24" y1="0" x2="-10" y2="0" stroke={HOT} strokeWidth="3" />
          <line x1="10" y1="0" x2="24" y2="0" stroke={afterStop ? HOT : WIRE_OFF} strokeWidth="3" />
          <line x1="-10" y1="-12" x2="-10" y2="12" stroke={afterStop ? HOT : COIL} strokeWidth="2.8" />
          <line x1="10" y1="-12" x2="10" y2="12" stroke={afterStop ? HOT : COIL} strokeWidth="2.8" />
          <line x1="-12" y1={stopPressed ? '16' : '11'} x2="12" y2={stopPressed ? '-16' : '-11'} stroke={afterStop ? HOT : COIL} strokeWidth="2.6" />
          <text x="0" y="-21" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1F2A33">
            STOP (NC)
          </text>
        </g>

        {/* STOP to branch node */}
        <line x1="156" y1="54" x2="210" y2="54" stroke={afterStop ? HOT : WIRE_OFF} strokeWidth="3.2" />
        <circle cx="210" cy="54" r="3.5" fill={afterStop ? HOT : WIRE_OFF} />

        {/* START NO branch (top) */}
        <line x1="210" y1="54" x2="254" y2="54" stroke={afterStop ? HOT : WIRE_OFF} strokeWidth="3" />
        <g transform="translate(278,54)">
          <line x1="-24" y1="0" x2="-10" y2="0" stroke={afterStop ? HOT : WIRE_OFF} strokeWidth="3" />
          <line x1="10" y1="0" x2="24" y2="0" stroke={afterStop && startClosed ? HOT : WIRE_OFF} strokeWidth="3" />
          <line x1="-10" y1="-12" x2="-10" y2="12" stroke={startClosed ? HOT : OFF} strokeWidth="2.8" />
          <line x1="10" y1="-12" x2="10" y2="12" stroke={startClosed ? HOT : OFF} strokeWidth="2.8" />
          {startClosed && <line x1="-10" y1="0" x2="10" y2="0" stroke={HOT} strokeWidth="2.8" />}
          <text x="0" y="-21" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1F2A33">
            START (NO)
          </text>
        </g>
        <line x1="302" y1="54" x2="346" y2="54" stroke={afterStop && startClosed ? HOT : WIRE_OFF} strokeWidth="3" />
        <circle cx="346" cy="54" r="3.5" fill={afterBranch ? HOT : WIRE_OFF} />

        {/* Parallel K1 latching branch (bottom, clickable) */}
        <g
          className={onToggleLatch ? 'ladder-click' : undefined}
          role={onToggleLatch ? 'button' : undefined}
          tabIndex={onToggleLatch ? 0 : undefined}
          aria-label={tr('切換 K1 自保持接點')}
          onClick={onToggleLatch}
          onKeyDown={(e) => {
            if (onToggleLatch && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onToggleLatch();
            }
          }}
        >
          <rect x="200" y="74" width="156" height="44" rx="8" fill="transparent" />
          <line x1="210" y1="54" x2="210" y2="96" stroke={latchOn && afterStop ? HOT : WIRE_OFF} strokeWidth="2.6" strokeDasharray={latchOn ? undefined : '5 4'} />
          <line x1="346" y1="54" x2="346" y2="96" stroke={latchOn && latchClosed && afterStop ? HOT : WIRE_OFF} strokeWidth="2.6" strokeDasharray={latchOn ? undefined : '5 4'} />
          <line x1="210" y1="96" x2="254" y2="96" stroke={latchOn && afterStop ? HOT : WIRE_OFF} strokeWidth="2.6" strokeDasharray={latchOn ? undefined : '5 4'} />
          <line x1="302" y1="96" x2="346" y2="96" stroke={latchOn && latchClosed && afterStop ? HOT : WIRE_OFF} strokeWidth="2.6" strokeDasharray={latchOn ? undefined : '5 4'} />
          <g transform="translate(278,96)">
            <rect x="-26" y="-17" width="52" height="34" rx="6" fill={latchOn ? (latchClosed && afterStop ? '#E3FBF1' : '#FFFFFF') : '#FFF7E6'} stroke={latchOn ? (latchClosed && afterStop ? HOT : OFF) : WARN} strokeWidth="1.6" strokeDasharray={latchOn ? undefined : '4 3'} />
            <line x1="-9" y1="-10" x2="-9" y2="10" stroke={latchOn ? (latchClosed ? HOT : OFF) : WARN} strokeWidth="2.5" />
            <line x1="9" y1="-10" x2="9" y2="10" stroke={latchOn ? (latchClosed ? HOT : OFF) : WARN} strokeWidth="2.5" />
            {latchOn && latchClosed && <line x1="-9" y1="0" x2="9" y2="0" stroke={HOT} strokeWidth="2.5" />}
            <text x="0" y="30" textAnchor="middle" fontSize="11" fontWeight="700" fill={latchOn ? '#0C7550' : '#9A6200'}>
              {latchOn ? tr('K1 自保持') : tr('K1 未接')}
            </text>
          </g>
        </g>

        {/* Branch node to LS2 */}
        <line x1="346" y1="54" x2="420" y2="54" stroke={afterBranch ? HOT : WIRE_OFF} strokeWidth="3.2" />

        {/* LS2 contact (clickable to cycle 未接 -> NC -> NO) */}
        <g
          className={onCycleLs ? 'ladder-click' : undefined}
          role={onCycleLs ? 'button' : undefined}
          tabIndex={onCycleLs ? 0 : undefined}
          aria-label={tr('切換極限開關 LS2 接法')}
          onClick={onCycleLs}
          onKeyDown={(e) => {
            if (onCycleLs && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onCycleLs();
            }
          }}
        >
          <rect x="410" y="20" width="90" height="58" rx="8" fill="transparent" />
          <g transform="translate(454,54)">
            <rect x="-32" y="-17" width="64" height="34" rx="6" fill={lsMode === 0 ? '#FFF7E6' : lsMode === 2 ? '#FDECEC' : '#FFFFFF'} stroke={lsColor} strokeWidth="1.6" strokeDasharray={lsMode === 0 ? '4 3' : undefined} />
            {lsMode === 0 ? (
              <line x1="-22" y1="0" x2="22" y2="0" stroke={WARN} strokeWidth="2.6" strokeDasharray="5 4" />
            ) : (
              <>
                <line x1="-10" y1="-10" x2="-10" y2="10" stroke={lsClosed && afterBranch ? HOT : lsColor} strokeWidth="2.5" />
                <line x1="10" y1="-10" x2="10" y2="10" stroke={lsClosed && afterBranch ? HOT : lsColor} strokeWidth="2.5" />
                {lsMode === 1 && <line x1="-12" y1={lsHit ? '13' : '9'} x2="12" y2={lsHit ? '-13' : '-9'} stroke={lsHit ? COIL : afterBranch ? HOT : OFF} strokeWidth="2.4" />}
                {lsMode === 2 && lsHit && <line x1="-10" y1="0" x2="10" y2="0" stroke={HOT} strokeWidth="2.4" />}
              </>
            )}
            <text x="0" y="-23" textAnchor="middle" fontSize="12" fontWeight="700" fill={lsMode === 2 ? COIL : '#1F2A33'}>
              LS2 ({lsLabel})
            </text>
          </g>
        </g>

        {/* LS2 to Relay Coil K1 */}
        <line x1="486" y1="54" x2="554" y2="54" stroke={k1On ? HOT : WIRE_OFF} strokeWidth="3.2" />
        <g transform="translate(578,54)">
          <circle cx="0" cy="0" r="22" fill={k1On ? '#19C37D' : '#FFFFFF'} stroke={k1On ? '#0C7550' : OFF} strokeWidth="2.8" />
          <text x="0" y="5" textAnchor="middle" fontSize="13" fontWeight="700" fill={k1On ? '#083020' : '#1F2A33'}>
            K1
          </text>
        </g>
        <line x1="600" y1="54" x2="656" y2="54" stroke={k1On ? HOT : WIRE_OFF} strokeWidth="3.2" />

        {/* ---- Rung 2: K1(NO) - [Y1 Solenoid] ---- */}
        <line x1="44" y1="172" x2="254" y2="172" stroke={HOT} strokeWidth="3.2" />
        <g transform="translate(278,172)">
          <line x1="-24" y1="0" x2="-10" y2="0" stroke={HOT} strokeWidth="3" />
          <line x1="10" y1="0" x2="24" y2="0" stroke={y1On ? HOT : WIRE_OFF} strokeWidth="3" />
          <line x1="-10" y1="-11" x2="-10" y2="11" stroke={y1On ? HOT : OFF} strokeWidth="2.8" />
          <line x1="10" y1="-11" x2="10" y2="11" stroke={y1On ? HOT : OFF} strokeWidth="2.8" />
          {y1On && <line x1="-10" y1="0" x2="10" y2="0" stroke={HOT} strokeWidth="2.8" />}
          <text x="0" y="-17" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1F2A33">
            K1 (NO)
          </text>
        </g>
        <line x1="302" y1="172" x2="546" y2="172" stroke={y1On ? '#F59E0B' : WIRE_OFF} strokeWidth="3.2" />
        <g transform="translate(578,172)">
          <rect x="-32" y="-16" width="64" height="32" rx="4" fill={y1On ? '#FFD34D' : '#FFFFFF'} stroke={y1On ? COIL : OFF} strokeWidth="2.8" />
          <line x1="-24" y1="15" x2="24" y2="-15" stroke={y1On ? COIL : '#94A3B8'} strokeWidth="2" />
          <text x="0" y="5" textAnchor="middle" fontSize="13" fontWeight="700" fill={y1On ? '#7F1D1D' : '#1F2A33'}>
            Y1
          </text>
        </g>
        <line x1="610" y1="172" x2="656" y2="172" stroke={y1On ? '#F59E0B' : WIRE_OFF} strokeWidth="3.2" />
      </svg>
    </div>
  );
};
