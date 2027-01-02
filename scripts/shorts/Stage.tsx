import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow/700.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import '../../src/styles/base.css';
import './stage.css';

import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bench } from '../../src/bench/Bench';
import { exerciseById } from '../../src/exercises';
import { circuitFor, settingOf } from '../../src/exercises/run';
import { BASE_H, BASE_W, drawFaces, drawTags } from '../../src/iso/paint';
import { RIG_THEME, drawRig, type RigState } from '../../src/rig/rigs';
import { Sim } from '../../src/sim/sim';
import { LAB_CREDIT, SHORT_SPECS, type ShortSpec } from './specs';

const FPS = 30;
const TOTAL_FRAMES = 900; // 30.0 seconds

const CHAPTERS = [
  { start: 0.0, end: 4.5 }, // 0: Hook
  { start: 4.5, end: 11.5 }, // 1: Circuit wiring
  { start: 11.5, end: 20.5 }, // 2: Live simulation
  { start: 20.5, end: 26.5 }, // 3: Comparison & takeaway
  { start: 26.5, end: 30.0 }, // 4: Outro & NCUT Lab credits
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/** Synchronously renders the 2.5D rig canvas on each deterministic frame */
const SyncRigCanvas: React.FC<{ state: RigState; height: number }> = ({ state, height }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const theme = RIG_THEME[state.kind];
  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const w = canvas.clientWidth || 930;
    const h = height;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const ratio = w / h;
    const vw = ratio >= BASE_W / BASE_H ? BASE_H * ratio : BASE_W;
    const vh = vw / ratio;
    const scale = w / vw;
    const g = drawRig(state);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = g.sky ?? theme.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.setTransform(scale, 0, 0, scale, (vw - BASE_W) * 0.5 * scale, (vh - BASE_H) * 0.5 * scale);
    drawFaces(ctx, g, 1);
    drawTags(ctx, g.tags, theme.leader, vw, vh, vw / w);
  }, [state, height, theme]);

  return (
    <div className="sh-rig-box" style={{ height }}>
      <canvas ref={ref} />
    </div>
  );
};

interface Snap {
  sim: Sim;
  badge: string;
}

function createDriver(spec: ShortSpec) {
  const ex = exerciseById(spec.id)!;
  const work = ex.solution;
  let sim = new Sim(circuitFor(ex, work));
  let appliedUpTo = -1;
  let lastT = -1;
  let badge = spec.cues[0]?.badge ?? 'Live Simulation';

  const reset = () => {
    sim = new Sim(circuitFor(ex, work));
    appliedUpTo = -1;
    lastT = -1;
    badge = spec.cues[0]?.badge ?? 'Live Simulation';
  };

  const applyUpTo = (simT: number) => {
    for (let i = appliedUpTo + 1; i < spec.cues.length; i++) {
      const cue = spec.cues[i];
      if (cue.at <= simT + 1e-6) {
        if (cue.set) for (const [k, v] of Object.entries(cue.set)) sim.set(k, v);
        if (cue.cmd) for (const [k, v] of Object.entries(cue.cmd)) sim.setCmd(k, v);
        if (cue.pb1 !== undefined) sim.setPB1(cue.pb1);
        if (cue.pb2 !== undefined) sim.setPB2(cue.pb2);
        if (cue.pump !== undefined) sim.setPump(cue.pump);
        if (cue.badge) badge = cue.badge;
        appliedUpTo = i;
      }
    }
  };

  return (videoSec: number): Snap => {
    let targetT = 0;
    if (videoSec < 4.5) {
      targetT = videoSec * 1.1;
    } else if (videoSec < 11.5) {
      reset();
      return { sim, badge };
    } else {
      targetT = Math.max(0, videoSec - 11.5);
    }

    if (targetT < lastT - 1e-6 || lastT < 0) {
      reset();
      lastT = 0;
      applyUpTo(0);
    }
    const dt = targetT - lastT;
    if (dt > 1e-6) {
      const steps = Math.max(1, Math.round(dt / (1 / FPS)));
      const sub = dt / steps;
      for (let k = 0; k < steps; k++) {
        lastT += sub;
        applyUpTo(lastT);
        sim.step(sub);
      }
    }
    return { sim, badge };
  };
}

declare global {
  interface Window {
    __renderFrame?: (frame: number) => Promise<void>;
    __ready?: boolean;
  }
}

const Stage: React.FC = () => {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id') || 'C-03';
  const spec = SHORT_SPECS[id];
  const ex = exerciseById(id);
  const [frame, setFrame] = useState(0);

  const driver = useMemo(() => (spec ? createDriver(spec) : null), [spec]);

  useLayoutEffect(() => {
    window.__renderFrame = (f: number) =>
      new Promise<void>((resolve) => {
        setFrame(f);
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });
    window.__ready = true;
  }, []);

  if (!spec || !ex || !driver) {
    return <div style={{ padding: 60, fontSize: 36 }}>Unknown short spec: {id}</div>;
  }

  const t = Math.min(29.99, frame / FPS);
  const chIdx = CHAPTERS.findIndex((c) => t >= c.start && t < c.end);
  const activeCh = chIdx >= 0 ? chIdx : CHAPTERS.length - 1;
  const chProg = clamp01((t - CHAPTERS[activeCh].start) / (CHAPTERS[activeCh].end - CHAPTERS[activeCh].start));
  const enter = easeOut(Math.min(1, (t - CHAPTERS[activeCh].start) / 0.45));

  const { sim, badge } = driver(t);
  const cy = ex.rig.cyl;
  const cy2 = ex.rig.cyl2;
  const rigState: RigState = {
    kind: ex.rig.kind,
    variant: ex.rig.variant,
    t,
    pump: sim.pumpOn,
    frac: cy ? sim.mm(cy) / Math.max(1, sim.strokeMm(cy)) : 0,
    mm: cy ? sim.mm(cy) : 0,
    mmps: cy ? sim.mmps(cy) : 0,
    frac2: cy2 ? sim.mm(cy2) / Math.max(1, sim.strokeMm(cy2)) : undefined,
    mm2: cy2 ? sim.mm(cy2) : undefined,
    mmps2: cy2 ? sim.mmps(cy2) : undefined,
    bar: sim.bar('PU.P'),
    barA: cy ? sim.bar(`${cy}.A`) : 0,
    barB: cy && sim.has(`${cy}.B`) ? sim.bar(`${cy}.B`) : 0,
    bar2A: cy2 ? sim.bar(`${cy2}.A`) : undefined,
    bar2B: cy2 && sim.has(`${cy2}.B`) ? sim.bar(`${cy2}.B`) : undefined,
    accOil: sim.has('ACC') ? sim.accOil('ACC') : undefined,
    accBar: sim.has('ACC') ? sim.accBar('ACC') : undefined,
    electro: sim.hasElectro() ? sim.electro() : undefined,
    relief: sim.lpm('RV'),
    load: cy ? Math.abs(ex.loads[cy]?.force ?? 0) : 0,
    fault: Boolean(sim.fault),
    cav: cy ? sim.cavitated(`${cy}.A`) || sim.cavitated(`${cy}.B`) : false,
    zoom: ex.rig.kind === 'clampDrill' ? 1.05 : ex.rig.kind === 'slide' ? 1.18 : 1.32,
  };

  const pBar = sim.bar('PU.P');
  const speed = cy ? Math.abs(sim.mmps(cy)) : 0;
  const heatKw = sim.heatKw();

  let caption = spec.hookSub;
  if (activeCh === 1) caption = spec.wiringCaption;
  else if (activeCh === 2) caption = t < spec.simMidAt ? spec.simIntroCaption : spec.simMidCaption;
  else if (activeCh === 3) caption = spec.compareCaption ?? spec.takeaway;
  else if (activeCh === 4) caption = 'Follow for more interactive hydraulic circuit breakdowns!';

  return (
    <div className="sh-canvas">
      <div className="sh-content">
        {/* 5-segment progress bar */}
        <div className="sh-progress">
          {CHAPTERS.map((c, i) => {
            const fill = i < activeCh ? 100 : i > activeCh ? 0 : chProg * 100;
            return (
              <div className="sh-prog-seg" key={c.start}>
                <div className="sh-prog-fill" style={{ width: `${fill}%` }} />
              </div>
            );
          })}
        </div>

        {/* Header */}
        <div className="sh-header">
          <div className="sh-brand">
            <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
              <rect width="32" height="32" rx="7" fill="#E2694A" />
              <path d="M7 20h11M18 14v12M18 20h7M7 11h18" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />
            </svg>
            <span>Hydraulic Edu Lab</span>
          </div>
          <div className="sh-id-pill">
            {spec.id} · {spec.unitLabel}
          </div>
        </div>

        <h1 className="sh-ep-title">{spec.title}</h1>

        {/* Main stage */}
        <div
          className="sh-stage"
          style={{
            opacity: 0.2 + 0.8 * enter,
            transform: `translateY(${(1 - enter) * 24}px)`,
          }}
        >
          {activeCh === 0 && (
            <div className="sh-hook-card">
              <h2 className="sh-hook-q">{spec.hookTitle}</h2>
              <div className="sh-card">
                <div className="sh-card-head">
                  <span className="sh-chip">⚡ Live Physics Preview</span>
                  <span className="sh-chip warn">{pBar.toFixed(0)} bar · {heatKw.toFixed(1)} kW Relief</span>
                </div>
                <SyncRigCanvas state={rigState} height={520} />
              </div>
            </div>
          )}

          {activeCh === 1 && (
            <div className="sh-card">
              <div className="sh-card-head">
                <span className="sh-chip hot">🔧 {spec.wiringBadge}</span>
                <span className="sh-chip">ISO 1219 Symbols</span>
              </div>
              <div className="sh-bench-wrap" style={{ height: 740 }}>
                <Bench
                  size={ex.size}
                  comps={ex.comps}
                  loads={ex.loads}
                  fixed={ex.fixed}
                  hoses={ex.solution.hoses}
                  sim={sim}
                  frame={frame}
                  settingOf={(cid) => settingOf(ex, ex.solution, cid)}
                  focus={spec.highlightPorts}
                  onConnect={() => {}}
                  onRemove={() => {}}
                />
              </div>
            </div>
          )}

          {activeCh === 2 && (
            <>
              <div className="sh-card" style={{ padding: '14px 16px' }}>
                <div className="sh-card-head" style={{ marginBottom: 8 }}>
                  <span className="sh-chip">Hydraulic Circuit (Pressure-Colored)</span>
                  <span className={`sh-chip ${t >= spec.simMidAt ? 'warn' : 'hot'}`}>{badge}</span>
                </div>
                <div className="sh-bench-wrap" style={{ height: 420 }}>
                  <Bench
                    size={ex.size}
                    comps={ex.comps}
                    loads={ex.loads}
                    fixed={ex.fixed}
                    hoses={ex.solution.hoses}
                    sim={sim}
                    frame={frame}
                    settingOf={(cid) => settingOf(ex, ex.solution, cid)}
                    focus={[]}
                    onConnect={() => {}}
                    onRemove={() => {}}
                  />
                </div>
              </div>

              <div className="sh-card" style={{ padding: '12px 16px' }}>
                <SyncRigCanvas state={rigState} height={350} />
              </div>

              <div className="sh-kpi-row">
                {ex.rig.variant === 'reducing' ? (
                  <>
                    <div className="sh-kpi amber">
                      <span className="sh-kpi-label">Main System</span>
                      <span className="sh-kpi-val">
                        {pBar.toFixed(1)}
                        <small>bar</small>
                      </span>
                    </div>
                    <div className="sh-kpi good">
                      <span className="sh-kpi-label">Clamp Branch</span>
                      <span className="sh-kpi-val">
                        {sim.bar(`${cy}.A`).toFixed(1)}
                        <small>bar</small>
                      </span>
                    </div>
                    <div className={`sh-kpi ${heatKw < 0.02 ? 'good' : 'hot'}`}>
                      <span className="sh-kpi-label">Relief Heat</span>
                      <span className="sh-kpi-val">
                        {heatKw.toFixed(2)}
                        <small>kW</small>
                      </span>
                    </div>
                  </>
                ) : ex.rig.variant === 'accumulator' ? (
                  <>
                    <div className={`sh-kpi ${sim.pumpOn ? 'good' : 'hot'}`}>
                      <span className="sh-kpi-label">{sim.pumpOn ? 'Pump Online' : 'Pump Blackout'}</span>
                      <span className="sh-kpi-val">
                        {pBar.toFixed(1)}
                        <small>bar</small>
                      </span>
                    </div>
                    <div className="sh-kpi good">
                      <span className="sh-kpi-label">Accumulator</span>
                      <span className="sh-kpi-val">
                        {(sim.has('ACC') ? sim.accBar('ACC') : 0).toFixed(1)}
                        <small>bar</small>
                      </span>
                    </div>
                    <div className="sh-kpi amber">
                      <span className="sh-kpi-label">Stored Oil</span>
                      <span className="sh-kpi-val">
                        {((sim.has('ACC') ? sim.accOil('ACC') : 0) * 1000).toFixed(0)}
                        <small>mL</small>
                      </span>
                    </div>
                  </>
                ) : ex.rig.variant === 'electro' && sim.hasElectro() ? (
                  (() => {
                    const el = sim.electro();
                    const posMm = cy ? sim.mm(cy) : 0;
                    if (el.seq2) {
                      const posBMm = cy2 ? sim.mm(cy2) : 0;
                      const stepLbl = el.signalConflict
                        ? 'LOCK!'
                        : ['IDLE', 'A+', 'B+', 'B-', 'A-'][el.seqStep ?? 0] ?? 'IDLE';
                      const coilSub = el.signalConflict
                        ? 'Y3+Y4'
                        : el.y1
                          ? 'Y1 ON'
                          : el.y3
                            ? 'Y3 ON'
                            : el.y4
                              ? 'Y4 ON'
                              : el.y2
                                ? 'Y2 ON'
                                : `CYC ${el.cycles}`;
                      return (
                        <>
                          <div className={`sh-kpi ${el.signalConflict ? 'hot' : el.seqStep ? 'good' : 'amber'}`}>
                            <span className="sh-kpi-label">{el.k1 ? 'Group 2 (K1 ON)' : 'Group 1 (K1 OFF)'}</span>
                            <span className="sh-kpi-val">
                              {stepLbl}
                              <small>{coilSub}</small>
                            </span>
                          </div>
                          <div className={`sh-kpi ${el.lsActive || el.ls2Active || el.ls3Active || el.ls4Active ? 'good' : 'amber'}`}>
                            <span className="sh-kpi-label">
                              {`a0:${el.lsActive ? 1 : 0} a1:${el.ls2Active ? 1 : 0} b0:${el.ls3Active ? 1 : 0} b1:${el.ls4Active ? 1 : 0}`}
                            </span>
                            <span className="sh-kpi-val">
                              {`${posMm.toFixed(0)}/${posBMm.toFixed(0)}`}
                              <small>mm</small>
                            </span>
                          </div>
                          <div className={`sh-kpi ${pBar < 38 ? 'good' : 'hot'}`}>
                            <span className="sh-kpi-label">System Pressure</span>
                            <span className="sh-kpi-val">
                              {pBar.toFixed(1)}
                              <small>bar</small>
                            </span>
                          </div>
                        </>
                      );
                    }
                    if (el.recip) {
                      return (
                        <>
                          <div className={`sh-kpi ${el.y2 ? 'amber' : el.y1 ? 'good' : 'good'}`}>
                            <span className="sh-kpi-label">Dual-Solenoid Valve</span>
                            <span className="sh-kpi-val">
                              {el.y2 ? 'Y2' : el.y1 ? 'Y1' : 'HOLD'}
                              <small>{el.y2 ? 'RETRACT' : el.y1 ? 'EXTEND' : el.k1 ? 'AUTO' : 'IDLE'}</small>
                            </span>
                          </div>
                          <div className={`sh-kpi ${el.lsActive || el.ls2Active ? 'good' : 'amber'}`}>
                            <span className="sh-kpi-label">
                              {el.ls2Active ? 'LS2 Hit (180 mm)' : el.lsActive ? 'LS1 Hit (10 mm)' : 'Cylinder Pos'}
                            </span>
                            <span className="sh-kpi-val">
                              {posMm.toFixed(0)}
                              <small>mm</small>
                            </span>
                          </div>
                          <div className={`sh-kpi ${el.cycles > 0 ? 'good' : 'amber'}`}>
                            <span className="sh-kpi-label">Auto Cycles</span>
                            <span className="sh-kpi-val">
                              {el.cycles}
                              <small>{el.latch ? 'CONT.' : 'SINGLE'}</small>
                            </span>
                          </div>
                        </>
                      );
                    }
                    return (
                      <>
                        <div className={`sh-kpi ${el.y1 ? 'good' : 'amber'}`}>
                          <span className="sh-kpi-label">Coil Y1 / Relay K1</span>
                          <span className="sh-kpi-val">
                            {el.y1 ? 'ON' : 'OFF'}
                            <small>{el.y1 ? 'LATCHED' : 'SPRING'}</small>
                          </span>
                        </div>
                        <div className={`sh-kpi ${el.lsActive ? 'good' : 'amber'}`}>
                          <span className="sh-kpi-label">{el.lsActive ? 'LS1 Tripped!' : 'Cylinder Pos'}</span>
                          <span className="sh-kpi-val">
                            {posMm.toFixed(0)}
                            <small>mm</small>
                          </span>
                        </div>
                        <div className={`sh-kpi ${pBar < 38 ? 'good' : 'hot'}`}>
                          <span className="sh-kpi-label">System Pressure</span>
                          <span className="sh-kpi-val">
                            {pBar.toFixed(1)}
                            <small>bar</small>
                          </span>
                        </div>
                      </>
                    );
                  })()
                ) : (
                  <>
                    <div className={`sh-kpi ${pBar < 38 ? 'good' : 'amber'}`}>
                      <span className="sh-kpi-label">System Pressure</span>
                      <span className="sh-kpi-val">
                        {pBar.toFixed(1)}
                        <small>bar</small>
                      </span>
                    </div>
                    <div className={`sh-kpi ${speed >= 24 ? 'good' : 'amber'}`}>
                      <span className="sh-kpi-label">
                        {ex.rig.kind === 'clampDrill'
                          ? cy2 && Math.abs(sim.mmps(cy2)) > 2
                            ? 'Drill Speed'
                            : 'Clamp Speed'
                          : ex.rig.kind === 'ram'
                            ? 'Ram Speed'
                            : ex.rig.kind === 'slide'
                              ? 'Slide Speed'
                              : 'Cylinder Speed'}
                      </span>
                      <span className="sh-kpi-val">
                        {(ex.rig.kind === 'clampDrill' && cy2 && Math.abs(sim.mmps(cy2)) > 2 ? Math.abs(sim.mmps(cy2)) : speed).toFixed(0)}
                        <small>mm/s</small>
                      </span>
                    </div>
                    <div className={`sh-kpi ${heatKw < 0.02 ? 'good' : 'hot'}`}>
                      <span className="sh-kpi-label">Relief Heat</span>
                      <span className="sh-kpi-val">
                        {heatKw.toFixed(2)}
                        <small>kW</small>
                      </span>
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          {activeCh === 3 && (
            <div className="sh-card sh-compare">
              <h2>{spec.compareTitle}</h2>
              {spec.compareRows.map((row, idx) => {
                const grow = easeOut(clamp01((t - CHAPTERS[3].start - idx * 0.45) / 1.1));
                return (
                  <div className="sh-bar-item" key={row.label}>
                    <div className="sh-bar-meta">
                      <span>{row.label}</span>
                      <span style={{ color: row.tone === 'good' ? '#6df0d8' : row.tone === 'bad' ? '#ff937a' : '#ffe082' }}>
                        {row.valueText}
                      </span>
                    </div>
                    <div className="sh-bar-track">
                      <div className={`sh-bar-fill ${row.tone}`} style={{ width: `${row.pct * grow}%` }} />
                    </div>
                  </div>
                );
              })}
              <div className="sh-takeaway">💡 {spec.takeaway}</div>
            </div>
          )}

          {activeCh === 4 && (
            <div className="sh-card sh-cta">
              <div className="sh-cta-icon">
                <svg viewBox="0 0 32 32" width="64" height="64" aria-hidden="true">
                  <path d="M7 20h11M18 14v12M18 20h7M7 11h18" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" fill="none" />
                </svg>
              </div>
              <h2>Hydraulic Edu Lab</h2>
              <div className="sh-credit-box">
                <div className="sh-credit-lab">{LAB_CREDIT.lab}</div>
                <div className="sh-credit-dept">{LAB_CREDIT.dept}</div>
                <div className="sh-credit-univ">{LAB_CREDIT.univ}</div>
              </div>
              <div className="sh-cta-next">▶ {spec.nextTeaser}</div>
            </div>
          )}
        </div>

        {/* Bottom safe-zone caption */}
        <div className="sh-caption-box">
          <p className="sh-caption-text">{caption}</p>
        </div>
      </div>

      <div className="sh-foot">Educational simulation · Simplified hydraulic model · {spec.id}</div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<Stage />);
void TOTAL_FRAMES;
