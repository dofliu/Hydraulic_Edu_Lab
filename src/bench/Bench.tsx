/** 實習台：元件已經鎖在底板上，學生在油口之間接油管。 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { tr } from '../i18n';
import type { Sim } from '../sim/sim';
import { PORTS, split, type Comp, type ElectroConfig, type Hose, type Load, type PortRef } from '../sim/types';
import { PLATE, STROKE_PX, allPorts, bounds, hosePath, hosePoint, pressureColor, type PortGeo } from './geometry';
import { INK, Symbol, type Live } from './symbols';

interface Props {
  size: [number, number];
  comps: Comp[];
  loads: Record<string, Load>;
  /** 預先接好的油管，不能拆 */
  fixed: Hose[];
  hoses: Hose[];
  sim: Sim;
  /** 每次畫面更新加一，讓實習台跟著重畫 */
  frame: number;
  settingOf(id: string): number;
  /** 引導要學生注意的油口 */
  focus: PortRef[];
  /** 電氣油壓極限開關標記（若有） */
  electro?: ElectroConfig;
  onConnect(a: PortRef, b: PortRef): void;
  onRemove(index: number): void;
}

const PORT_COLOR: Record<string, string> = { P: '#E5432D', T: '#2E6FD9', A: '#D9930D', B: '#D9930D', X: '#7A8790' };

export const portName = (comps: Comp[], r: PortRef): string => {
  const [id, port] = split(r);
  return tr('{0}的 {1} 口', comps.find((c) => c.id === id)?.name ?? id, port);
};

export const Bench: React.FC<Props> = ({ size, comps, loads, fixed, hoses, sim, frame, settingOf, focus, electro, onConnect, onRemove }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [sel, setSel] = useState<PortRef | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [drag, setDrag] = useState(false);
  const [mouse, setMouse] = useState<[number, number] | null>(null);
  const phase = useRef<number[]>([]);
  const last = useRef(0);

  const ports = useMemo(() => allPorts(comps), [comps]);
  const geo = useMemo(() => new Map(ports.map((p) => [p.ref, p])), [ports]);
  const all = useMemo(() => [...fixed, ...hoses], [fixed, hoses]);

  // 題目或油管換了，選取就不算數
  useEffect(() => {
    setPick(null);
  }, [hoses.length]);
  useEffect(() => {
    setSel(null);
    setPick(null);
  }, [comps]);

  // 油管裡的流動：虛線照流量往前跑
  const flows = sim.hoseFlows();
  const now = performance.now();
  const dt = Math.min(0.1, (now - (last.current || now)) / 1000);
  last.current = now;
  all.forEach((_, i) => (phase.current[i] = ((phase.current[i] ?? 0) + (flows[i] ?? 0) * dt * 14) % 28));
  void frame;

  const toLocal = (e: { clientX: number; clientY: number }): [number, number] | null => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return [p.x, p.y];
  };

  const connect = (a: PortRef, b: PortRef) => {
    setSel(null);
    setDrag(false);
    setMouse(null);
    if (a === b || all.some((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a))) return;
    onConnect(a, b);
  };

  const press = (r: PortRef, e: React.PointerEvent) => {
    e.stopPropagation();
    setPick(null);
    if (sel && sel !== r) return connect(sel, r);
    if (sel === r) return setSel(null);
    setSel(r);
    setDrag(e.pointerType === 'mouse');
    setMouse(toLocal(e));
  };

  const portAt = (e: React.PointerEvent): PortRef | null => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-port]');
    return el?.getAttribute('data-port') ?? null;
  };

  const liveOf = (c: Comp): Live => ({
    pump: sim.pumpOn,
    spool: sim.spool(c.id),
    cmd: sim.cmd(c.id),
    frac: c.kind === 'cyl' || c.kind === 'cyl1' ? sim.mm(c.id) / Math.max(1, sim.strokeMm(c.id)) : 0,
    bar: Object.fromEntries(PORTS[c.kind].map((port) => [port, sim.bar(`${c.id}.${port}`)])),
    flow: sim.lpm(c.id),
    load: loads[c.id]?.force ?? 0,
  });

  const value = (c: Comp): string => {
    switch (c.kind) {
      case 'relief':
      case 'counterbalance':
      case 'sequence':
      case 'reducing':
        return tr('設定 {0} bar', settingOf(c.id));
      case 'flowctl':
      case 'pcflow':
      case 'throttle':
        return tr('開度 {0}%', settingOf(c.id));
      case 'gauge':
        return `${sim.bar(`${c.id}.P`).toFixed(1)} bar`;
      case 'power':
        return `${c.flow ?? 4} L/min`;
      case 'cyl':
      case 'cyl1':
        return `${sim.mm(c.id).toFixed(0)} / ${sim.strokeMm(c.id).toFixed(0)} mm`;
      default:
        return '';
    }
  };

  const selGeo = sel ? geo.get(sel) : undefined;
  const picked = pick !== null ? hoses[pick] : undefined;
  const pickA = picked && geo.get(picked.a);
  const pickB = picked && geo.get(picked.b);

  return (
    <svg
      ref={svgRef}
      className="bn"
      viewBox={`0 0 ${size[0]} ${size[1]}`}
      style={{ aspectRatio: `${size[0]} / ${size[1]}` }}
      role="group"
      aria-label={tr('油壓實習台')}
      onPointerDown={() => {
        setSel(null);
        setPick(null);
      }}
      onPointerMove={(e) => sel && e.pointerType === 'mouse' && setMouse(toLocal(e))}
      onPointerUp={(e) => {
        if (!drag || !sel) return;
        setDrag(false);
        const over = portAt(e);
        if (over && over !== sel) connect(sel, over);
      }}
      onPointerLeave={() => setMouse(null)}
    >
      <defs>
        <pattern id="bn-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="20" cy="20" r="2.2" fill="#18242C" />
        </pattern>
        <marker id="bn-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,1 L9,5 L0,9 z" fill="context-stroke" />
        </marker>
        <marker id="bn-force" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#E2694A" />
        </marker>
        {comps.map((c) => {
          const [x, y, w, hgt] = PLATE[c.kind];
          return (
            <clipPath key={c.id} id={`bn-clip-${c.id}`}>
              <rect x={x} y={y} width={w} height={hgt} rx={7} />
            </clipPath>
          );
        })}
      </defs>
      <rect width={size[0]} height={size[1]} fill="#22313B" />
      <rect width={size[0]} height={size[1]} fill="url(#bn-grid)" />

      {comps.map((c) => {
        const [x, y, w, hgt] = PLATE[c.kind];
        const moving = c.kind === 'cyl' || c.kind === 'cyl1';
        return (
          <g key={c.id} transform={`translate(${c.x},${c.y}) rotate(${c.rot ?? 0}) scale(1,${c.flip ? -1 : 1})`} data-comp={c.id}>
            <rect x={x} y={y} width={w} height={hgt} rx={7} fill="#F3F5F2" />
            <g className="bn-sym" stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" clipPath={moving ? undefined : `url(#bn-clip-${c.id})`}>
              <Symbol c={c} live={liveOf(c)} />
            </g>
          </g>
        );
      })}

      {all.map((hose, i) => {
        const a = geo.get(hose.a);
        const b = geo.get(hose.b);
        if (!a || !b) return null;
        const d = hosePath(a, b);
        const locked = i < fixed.length;
        const index = i - fixed.length;
        const flow = flows[i] ?? 0;
        return (
          <g key={`${hose.a}|${hose.b}`} className={`bn-hose${locked ? ' locked' : ''}${pick === index && !locked ? ' picked' : ''}`}>
            <path d={d} className="bn-hose-case" />
            <path d={d} className="bn-hose-oil" stroke={pressureColor(sim.bar(hose.a))} />
            {Math.abs(flow) > 0.03 && <path d={d} className="bn-hose-flow" strokeDashoffset={-phase.current[i]} />}
            {!locked && (
              <path
                d={d}
                className="bn-hose-hit"
                role="button"
                tabIndex={0}
                aria-label={tr('油管：{0} 到 {1}', portName(comps, hose.a), portName(comps, hose.b))}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setSel(null);
                  setPick(pick === index ? null : index);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setPick(pick === index ? null : index);
                  if (e.key === 'Delete' || e.key === 'Backspace') onRemove(index);
                }}
              />
            )}
          </g>
        );
      })}

      {selGeo && mouse && <path d={`M${selGeo.x},${selGeo.y} L${mouse[0]},${mouse[1]}`} className="bn-rubber" />}

      {ports.map((p: PortGeo) => {
        const letter = split(p.ref)[1];
        const wanted = focus.includes(p.ref);
        return (
          <g
            key={p.ref}
            className={`bn-port${sel === p.ref ? ' sel' : ''}${wanted ? ' wanted' : ''}${sel && sel !== p.ref ? ' target' : ''}`}
            data-port={p.ref}
            role="button"
            tabIndex={0}
            aria-label={portName(comps, p.ref)}
            aria-pressed={sel === p.ref}
            onPointerDown={(e) => press(p.ref, e)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return;
              e.preventDefault();
              if (sel && sel !== p.ref) connect(sel, p.ref);
              else setSel(sel === p.ref ? null : p.ref);
            }}
          >
            {wanted && <circle cx={p.x} cy={p.y} r={15} className="bn-port-ring" />}
            <circle cx={p.x} cy={p.y} r={17} fill="transparent" />
            <circle cx={p.x} cy={p.y} r={7.5} fill="#FFFFFF" stroke={PORT_COLOR[letter] ?? INK} strokeWidth={3.2} className="bn-port-dot" />
            <text x={p.x - p.dx * 5 + Math.abs(p.dy) * 11} y={p.y - p.dy * 5 - Math.abs(p.dx) * 11 + 3.5} className="bn-port-name">
              {letter}
            </text>
          </g>
        );
      })}

      {comps.map((c) => {
        const b = bounds(c);
        const text = value(c);
        // 名稱放在不會被油管蓋住的那一側
        const valve = c.kind === 'dcv43' || c.kind === 'dcv42' || c.kind === 'dcv32' || c.kind === 'sol42';
        const where = c.label ?? (c.kind === 'gauge' || c.kind === 'pocheck' ? 'above' : c.kind === 'relief' || c.kind === 'counterbalance' || c.kind === 'sequence' || valve ? 'right' : 'below');
        const side = where === 'left' || where === 'right';
        const x = where === 'left' ? b.x0 - 9 : where === 'right' ? b.x1 + 9 : (b.x0 + b.x1) / 2;
        const y = side ? (b.y0 + b.y1) / 2 - (text ? 3 : -5) : where === 'above' ? b.y0 - (text ? 25 : 9) : b.y1 + 17;
        const anchor = where === 'left' ? 'end' : where === 'right' ? 'start' : 'middle';
        return (
          <g key={c.id} className="bn-label" pointerEvents="none">
            <text x={x} y={y} textAnchor={anchor} className="bn-name">
              {c.name}
            </text>
            {text && (
              <text x={x} y={y + 16} textAnchor={anchor} className="bn-value">
                {text}
              </text>
            )}
          </g>
        );
      })}

      {electro &&
        (() => {
          const cy = comps.find((k) => k.id === electro.cyl);
          if (!cy) return null;
          const stroke = cy.stroke ?? 200;
          const lsFrac = Math.max(0, Math.min(1, electro.ls2At / Math.max(1, stroke)));
          const px = -100 + lsFrac * STROKE_PX;
          const lsId = electro.ls2Id ?? 'LS2';
          const hit = sim.lsHit(lsId);
          // 放在活塞桿頂端正上方，避免與缸體、油口及負載箭頭重疊
          const sx = cy.x + px + 197;
          const sy = cy.y - 24;
          return (
            <g className="bn-ls-marker" transform={`translate(${sx},${sy})`} pointerEvents="none">
              <line x1={0} y1={0} x2={0} y2={13} stroke={hit ? '#E5432D' : '#8EE6D5'} strokeWidth={2} strokeDasharray="3 2" />
              <circle cx={0} cy={0} r={5.5} fill={hit ? '#E5432D' : '#1E2D38'} stroke={hit ? '#FFD166' : '#8EE6D5'} strokeWidth={2} />
              <rect x={-21} y={-28} width={42} height={19} rx={5} fill={hit ? '#E5432D' : '#12202B'} stroke={hit ? '#FFD166' : '#8EE6D5'} strokeWidth={1.5} />
              <text x={0} y={-14.5} textAnchor="middle" fontSize={11} fontWeight={700} fontFamily="var(--mono)" fill="#FFFFFF">
                {lsId}
              </text>
            </g>
          );
        })()}

      {picked && pickA && pickB && (
        <g
          className="bn-cut"
          role="button"
          tabIndex={0}
          aria-label={tr('拆掉這條油管')}
          transform={`translate(${hosePoint(pickA, pickB, 0.5).join(',')})`}
          onPointerDown={(e) => {
            e.stopPropagation();
            onRemove(pick!);
            setPick(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              onRemove(pick!);
              setPick(null);
            }
          }}
        >
          <rect x={-36} y={-15} width={72} height={30} rx={15} />
          <text y={4.5} textAnchor="middle">
            {tr('拆掉')}
          </text>
        </g>
      )}
    </svg>
  );
};
