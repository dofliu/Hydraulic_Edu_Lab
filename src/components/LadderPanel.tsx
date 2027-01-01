/** 24 V DC 階梯圖即時動畫元件：給工作台與 Shorts 影片共用。 */
import React from 'react';
import { tr } from '../i18n';

export interface LadderProps {
  pb0: boolean;
  pb1: boolean;
  k1: boolean;
  y1: boolean;
  ls2Hit: boolean;
  latchWired: boolean;
  ls2Wired: boolean;
  coil?: string;
  compact?: boolean;
  dark?: boolean;
}

export const LadderDiagram: React.FC<LadderProps> = ({
  pb0,
  pb1,
  k1,
  y1,
  ls2Hit,
  latchWired,
  ls2Wired,
  coil = 'Y1',
  dark = false,
}) => {
  const rail = dark ? '#647989' : '#26323B';
  const wireOff = dark ? '#4F6575' : '#8A969E';
  const wireOn = '#19C37D';
  const tripCol = '#E5432D';
  const textCol = dark ? '#E8F2F7' : '#1F2A33';
  const mutedCol = dark ? '#90A7B7' : '#5B6870';
  const bg = dark ? '#0D1721' : '#FFFFFF';

  const afterPb0 = !pb0;
  const startBranchOn = afterPb0 && pb1;
  const latchBranchOn = afterPb0 && latchWired && k1;
  const afterOr = startBranchOn || latchBranchOn;
  const ls2Pass = !ls2Wired || !ls2Hit;
  const rung1On = afterOr && ls2Pass && k1;
  const rung2On = k1 && y1;

  return (
    <svg
      className="el-ladder"
      viewBox="0 0 460 156"
      role="img"
      aria-label={tr('24 V DC 階梯圖：{0} 自保持與 LS2 自動復歸', 'K1')}
      style={{ background: bg, borderRadius: 10 }}
    >
      {/* +24V / 0V Rails */}
      <line x1={26} y1={18} x2={26} y2={140} stroke={wireOn} strokeWidth={3} />
      <line x1={434} y1={18} x2={434} y2={140} stroke={rail} strokeWidth={3} />
      <text x={26} y={13} textAnchor="middle" fontSize={10} fontWeight={700} fill={wireOn} fontFamily="var(--mono)">
        +24V
      </text>
      <text x={434} y={13} textAnchor="middle" fontSize={10} fontWeight={700} fill={mutedCol} fontFamily="var(--mono)">
        0V
      </text>

      {/* Rung 1: PB0(NC) -> (PB1(NO) || K1(NO)) -> LS2(NC) -> (K1) */}
      <line x1={26} y1={46} x2={68} y2={46} stroke={wireOn} strokeWidth={2.4} />

      {/* PB0 NC */}
      <line x1={68} y1={35} x2={68} y2={57} stroke={pb0 ? tripCol : wireOn} strokeWidth={2.5} />
      <line x1={88} y1={35} x2={88} y2={57} stroke={pb0 ? tripCol : wireOn} strokeWidth={2.5} />
      <line x1={65} y1={58} x2={91} y2={34} stroke={pb0 ? tripCol : wireOn} strokeWidth={2.2} strokeDasharray={pb0 ? '3 2' : undefined} />
      <text x={78} y={29} textAnchor="middle" fontSize={10} fontWeight={700} fill={pb0 ? tripCol : textCol} fontFamily="var(--mono)">
        PB0
      </text>

      <line x1={88} y1={46} x2={132} y2={46} stroke={afterPb0 ? wireOn : wireOff} strokeWidth={2.4} />

      {/* Parallel branches: PB1 (top) and K1 latch (bottom) */}
      <line x1={132} y1={46} x2={156} y2={46} stroke={afterPb0 ? wireOn : wireOff} strokeWidth={2.4} />
      {/* PB1 NO */}
      <line x1={156} y1={35} x2={156} y2={57} stroke={startBranchOn ? wireOn : afterPb0 ? textCol : wireOff} strokeWidth={2.5} />
      <line x1={176} y1={35} x2={176} y2={57} stroke={startBranchOn ? wireOn : afterPb0 ? textCol : wireOff} strokeWidth={2.5} />
      {pb1 && <line x1={156} y1={46} x2={176} y2={46} stroke={wireOn} strokeWidth={2.6} />}
      <text x={166} y={29} textAnchor="middle" fontSize={10} fontWeight={700} fill={pb1 ? wireOn : textCol} fontFamily="var(--mono)">
        PB1
      </text>
      <line x1={176} y1={46} x2={206} y2={46} stroke={afterOr ? wireOn : wireOff} strokeWidth={2.4} />

      {/* K1 Self-holding branch */}
      <line x1={132} y1={46} x2={132} y2={88} stroke={latchWired && afterPb0 ? wireOn : wireOff} strokeWidth={2.2} strokeDasharray={latchWired ? undefined : '4 3'} />
      <line x1={132} y1={88} x2={156} y2={88} stroke={latchWired && afterPb0 ? wireOn : wireOff} strokeWidth={2.2} strokeDasharray={latchWired ? undefined : '4 3'} />
      {latchWired ? (
        <>
          <line x1={156} y1={77} x2={156} y2={99} stroke={latchBranchOn ? wireOn : textCol} strokeWidth={2.5} />
          <line x1={176} y1={77} x2={176} y2={99} stroke={latchBranchOn ? wireOn : textCol} strokeWidth={2.5} />
          {k1 && <line x1={156} y1={88} x2={176} y2={88} stroke={wireOn} strokeWidth={2.6} />}
          <text x={166} y={110} textAnchor="middle" fontSize={10} fontWeight={700} fill={latchBranchOn ? wireOn : textCol} fontFamily="var(--mono)">
            K1
          </text>
        </>
      ) : (
        <text x={166} y={92} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={tripCol} fontFamily="var(--mono)">
          OPEN
        </text>
      )}
      <line x1={176} y1={88} x2={206} y2={88} stroke={latchBranchOn ? wireOn : wireOff} strokeWidth={2.2} strokeDasharray={latchWired ? undefined : '4 3'} />
      <line x1={206} y1={46} x2={206} y2={88} stroke={latchBranchOn ? wireOn : wireOff} strokeWidth={2.2} strokeDasharray={latchWired ? undefined : '4 3'} />

      {/* Wire to LS2 */}
      <line x1={206} y1={46} x2={266} y2={46} stroke={afterOr ? wireOn : wireOff} strokeWidth={2.4} />

      {/* LS2 NC (or bypass dashed bridge) */}
      {ls2Wired ? (
        <>
          <line x1={266} y1={35} x2={266} y2={57} stroke={ls2Hit ? tripCol : afterOr ? wireOn : textCol} strokeWidth={2.5} />
          <line x1={286} y1={35} x2={286} y2={57} stroke={ls2Hit ? tripCol : afterOr ? wireOn : textCol} strokeWidth={2.5} />
          <line x1={263} y1={58} x2={289} y2={34} stroke={ls2Hit ? tripCol : afterOr ? wireOn : textCol} strokeWidth={2.2} strokeDasharray={ls2Hit ? '3 2' : undefined} />
          <text x={276} y={29} textAnchor="middle" fontSize={10} fontWeight={700} fill={ls2Hit ? tripCol : textCol} fontFamily="var(--mono)">
            LS2
          </text>
        </>
      ) : (
        <>
          <line x1={266} y1={46} x2={286} y2={46} stroke={tripCol} strokeWidth={2.2} strokeDasharray="4 3" />
          <text x={276} y={29} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={tripCol} fontFamily="var(--mono)">
            BYPASS
          </text>
        </>
      )}

      <line x1={286} y1={46} x2={348} y2={46} stroke={rung1On ? wireOn : wireOff} strokeWidth={2.4} />

      {/* K1 Coil */}
      <circle cx={366} cy={46} r={18} fill={k1 ? 'rgba(25,195,125,0.22)' : 'transparent'} stroke={k1 ? wireOn : textCol} strokeWidth={2.4} />
      <text x={366} y={50} textAnchor="middle" fontSize={11} fontWeight={800} fill={k1 ? wireOn : textCol} fontFamily="var(--mono)">
        K1
      </text>
      <line x1={384} y1={46} x2={434} y2={46} stroke={rung1On ? wireOn : wireOff} strokeWidth={2.4} />

      {/* Rung 2: K1(NO) -> (Y1) */}
      <line x1={26} y1={126} x2={156} y2={126} stroke={wireOn} strokeWidth={2.4} />
      <line x1={156} y1={115} x2={156} y2={137} stroke={rung2On ? wireOn : textCol} strokeWidth={2.5} />
      <line x1={176} y1={115} x2={176} y2={137} stroke={rung2On ? wireOn : textCol} strokeWidth={2.5} />
      {k1 && <line x1={156} y1={126} x2={176} y2={126} stroke={wireOn} strokeWidth={2.6} />}
      <text x={166} y={149} textAnchor="middle" fontSize={10} fontWeight={700} fill={k1 ? wireOn : textCol} fontFamily="var(--mono)">
        K1
      </text>
      <line x1={176} y1={126} x2={348} y2={126} stroke={rung2On ? wireOn : wireOff} strokeWidth={2.4} />

      {/* Y1 Solenoid Coil */}
      <rect x={346} y={110} width={40} height={32} rx={6} fill={y1 ? 'rgba(25,195,125,0.22)' : 'transparent'} stroke={y1 ? wireOn : textCol} strokeWidth={2.4} />
      <text x={366} y={130} textAnchor="middle" fontSize={11} fontWeight={800} fill={y1 ? wireOn : textCol} fontFamily="var(--mono)">
        {coil}
      </text>
      <line x1={386} y1={126} x2={434} y2={126} stroke={rung2On ? wireOn : wireOff} strokeWidth={2.4} />
    </svg>
  );
};
