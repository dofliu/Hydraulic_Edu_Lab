/**
 * English YouTube Shorts (30s vertical 1080×1920) storyboard & simulation cues.
 * Policy:
 *  - All Shorts video content and upload metadata MUST be in English.
 *  - End screen credits: Prof. Jui-Hung Liu's Lab, Department of Intelligent Automation Engineering,
 *    National Chin-Yi University of Technology (NCUT).
 *  - Never display or publish any GitHub URL (github.com / github.io).
 */

export interface SimCue {
  /** Simulation time in seconds (0..16) */
  at: number;
  pump?: boolean;
  cmd?: Record<string, number>;
  set?: Record<string, number>;
  /** Phase status badge shown on screen */
  badge?: string;
}

export interface CompareRow {
  label: string;
  valueText: string;
  /** Bar fill width 0..100 */
  pct: number;
  tone: 'bad' | 'good' | 'warn';
}

export interface ShortSpec {
  id: string;
  slug: string;
  unitLabel: string;
  title: string;
  /** 0.0–4.5s Hook */
  hookTitle: string;
  hookSub: string;
  /** 4.5–11.5s Circuit Wiring */
  wiringBadge: string;
  wiringCaption: string;
  highlightPorts: string[];
  /** 11.5–20.5s Live Simulation */
  simIntroCaption: string;
  simMidCaption: string;
  simMidAt: number;
  cues: SimCue[];
  /** 20.5–26.5s Comparison & Takeaway */
  compareTitle: string;
  compareRows: CompareRow[];
  takeaway: string;
  compareCaption?: string;
  /** 26.5–30.0s Outro & Next Episode Teaser */
  nextTeaser: string;
  /** YouTube Shorts Upload Metadata (English, no GitHub URL) */
  ytTitle: string;
  ytDescription: string;
  ytTags: string[];
}

export const LAB_CREDIT = {
  lab: "Prof. Jui-Hung Liu's Lab",
  dept: 'Department of Intelligent Automation Engineering',
  univ: 'National Chin-Yi University of Technology (NCUT)',
};

export const SHORT_SPECS: Record<string, ShortSpec> = {
  'C-03': {
    id: 'C-03',
    slug: 'C-03-bypass-throttle',
    unitLabel: 'Unit C · Speed Control',
    title: 'Bleed-Off Flow Control',
    hookTitle: 'Slow a Cylinder\nWithout Overheating?',
    hookSub: 'See how a bleed-off circuit saves pump power in 30 seconds!',
    wiringBadge: 'Parallel Throttle Branch to Tank',
    wiringCaption: 'Connect the directional valve straight to the cylinder, and branch a throttle valve off line P to tank.',
    highlightPorts: ['PU.P', 'TH.A', 'TH.B', 'TK2.T'],
    simIntroCaption: 'Light load: excess oil bleeds off at 17 bar — the 60 bar relief valve stays shut!',
    simMidCaption: 'Workpiece load hits → pressure rises to 32 bar and speed drops to 10 mm/s!',
    simMidAt: 16.2,
    cues: [
      { at: 0.0, pump: true, cmd: { V1: 1 }, set: { TH: 46 }, badge: 'Light Load Feed (0–110 mm)' },
      { at: 3.6, badge: 'Workpiece Contact! Load Rising' },
      { at: 7.4, cmd: { V1: -1 }, badge: 'Shift to Retract · Fast Return' },
    ],
    compareTitle: 'Meter-In vs. Bleed-Off (4 L/min Feed)',
    compareRows: [
      { label: 'Meter-In Pump Pressure', valueText: '60 bar (Relief Open)', pct: 92, tone: 'bad' },
      { label: 'Bleed-Off Pump Pressure', valueText: '17 bar (Relief Closed)', pct: 28, tone: 'good' },
      { label: 'Bleed-Off Loaded Speed', valueText: '31 → 10 mm/s (Load-Sensitive)', pct: 54, tone: 'warn' },
    ],
    takeaway: 'Saves power and cuts heat — but cylinder speed drops whenever load rises!',
    compareCaption: 'Need constant speed under heavy loads? Next up: the Flow Regulator!',
    nextTeaser: 'Next: C-04 Pressure-Compensated Flow Regulator',
    ytTitle: 'Slow Down a Hydraulic Cylinder Without Overheating! Bleed-Off Circuit in 30s #Hydraulics #Shorts',
    ytDescription: [
      'In a standard meter-in circuit, pump pressure stays pinned at 60 bar and excess oil turns into heat across the relief valve.',
      'With a Bleed-Off (Bypass) flow control circuit, the throttle valve is wired in parallel from the pressure line to tank:',
      '- Excess oil returns at load pressure (~17 bar), keeping the relief valve closed and reducing energy waste.',
      '- Trade-off: speed is load-sensitive! When the slide hits a heavier workpiece, pressure rises, more flow escapes through the bypass, and feed speed drops.',
      '',
      'Produced by:',
      "Prof. Jui-Hung Liu's Lab",
      'Department of Intelligent Automation Engineering',
      'National Chin-Yi University of Technology (NCUT)',
      '',
      '#Hydraulics #FluidPower #BleedOffCircuit #MechanicalEngineering #Automation #ISO1219 #NCUT #Shorts',
    ].join('\n'),
    ytTags: ['Hydraulics', 'FluidPower', 'BleedOff', 'FlowControl', 'MechanicalEngineering', 'Automation', 'ISO1219', 'NCUT', 'Shorts'],
  },
  'C-04': {
    id: 'C-04',
    slug: 'C-04-flow-regulator',
    unitLabel: 'Unit C · Speed Control',
    title: 'Pressure-Compensated Flow Regulator',
    hookTitle: 'Drill Slows Down Under Load?\nFix It With Pressure Compensation!',
    hookSub: 'Why standard throttles stall and how a flow regulator keeps feed rock-steady!',
    wiringBadge: 'Series Flow Regulator in Feed Line',
    wiringCaption: 'Connect directional valve port A to regulator port A, and regulator port B to cylinder port A.',
    highlightPorts: ['V1.A', 'PC.A', 'PC.B', 'CY.A'],
    simIntroCaption: 'Light approach (800 N): compensator locks orifice Δp at 4 bar → feed speed is 23 mm/s.',
    simMidCaption: 'Workpiece contact (2800 N): cutting load surges 3.5×, but feed speed remains rock-steady!',
    simMidAt: 15.8,
    cues: [
      { at: 0.0, pump: true, cmd: { V1: 1 }, set: { PC: 35 }, badge: 'Light Approach (800 N)' },
      { at: 4.3, badge: 'Workpiece Contact! Cutting (2800 N)' },
      { at: 7.0, cmd: { V1: -1 }, badge: 'Tool Retract · Free Return via Check Valve' },
    ],
    compareTitle: 'Standard Throttle vs. Flow Regulator Under Load Surge',
    compareRows: [
      { label: 'Standard Throttle (Δp drops under load)', valueText: '24 → 15 mm/s (-38% Drop)', pct: 62, tone: 'bad' },
      { label: 'Flow Regulator (Compensator locks Δp)', valueText: '23 → 23 mm/s (Rock-Steady)', pct: 100, tone: 'good' },
      { label: 'Rapid Tool Retract Speed', valueText: '96 mm/s (Reverse Check Bypass)', pct: 95, tone: 'good' },
    ],
    takeaway: 'Pressure compensator absorbs load spikes so drill feed stays perfectly constant!',
    compareCaption: 'Need double cylinder speed? Next up: the Regenerative Differential Circuit!',
    nextTeaser: 'Next: C-05 Differential Circuit (Regenerative Feed)',
    ytTitle: 'Drill Slows Down Under Heavy Load? Fix It in 30s! #Hydraulics #Shorts',
    ytDescription: [
      'Why do machine tool slides stall or slow down when the drill bit contacts a hard workpiece?',
      'With a standard throttle valve, higher load pressure reduces the pressure drop across the orifice (Q = K·√Δp).',
      '',
      'The solution: A Pressure-Compensated Flow Regulator!',
      '- Built-in pressure reducing compensator spool senses downstream load pressure via internal pilot channels.',
      '- Automatically maintains a fixed 4 bar differential across the metering orifice.',
      '- Feed speed stays rock-steady at 23 mm/s from light approach (800 N) through heavy cutting (2800 N).',
      '- Built-in reverse check valve allows free-flow high-speed tool retraction (96 mm/s).',
      '',
      'Produced by:',
      "Prof. Jui-Hung Liu's Lab",
      'Department of Intelligent Automation Engineering',
      'National Chin-Yi University of Technology (NCUT)',
      '',
      '#Hydraulics #FluidPower #FlowRegulator #MechanicalEngineering #Automation #ISO1219 #NCUT #Shorts',
    ].join('\n'),
    ytTags: ['Hydraulics', 'FluidPower', 'FlowRegulator', 'PressureCompensation', 'MechanicalEngineering', 'Automation', 'ISO1219', 'NCUT', 'Shorts'],
  },
  'C-05': {
    id: 'C-05',
    slug: 'C-05-differential-circuit',
    unitLabel: 'Unit C · Speed Control',
    title: 'Differential (Regenerative) Circuit',
    hookTitle: 'Want 2.5× Cylinder Speed\nWithout a Bigger Pump?',
    hookSub: 'Route the rod-end oil back into the cap end to double advance speed!',
    wiringBadge: 'Rod Port B Connected Directly to Pump Line P',
    wiringCaption: 'Directional valve A connects to cap A; rod B connects directly to pump line P for regenerative flow.',
    highlightPorts: ['V1.A', 'CY.A', 'PU.P', 'CY.B'],
    simIntroCaption: 'Rapid advance: rod return oil merges with pump flow → cylinder rockets forward at 211 mm/s!',
    simMidCaption: 'At 120 mm heavy load hits (2500 N): differential thrust is limited by rod area, so it stalls safely at 70 bar!',
    simMidAt: 15.5,
    cues: [
      { at: 0.0, pump: true, cmd: { V1: 1 }, badge: 'Differential Rapid Advance (211 mm/s)' },
      { at: 0.7, badge: 'Workpiece Contact! Stalls at 70 bar' },
      { at: 4.2, cmd: { V1: 0 }, badge: 'Release Lever · Rapid Retract (136 mm/s)' },
      { at: 5.5, cmd: { V1: 1 }, badge: 'Differential Rapid Advance Again' },
    ],
    compareTitle: 'Standard Circuit vs. Differential Regenerative Circuit',
    compareRows: [
      { label: 'Standard Extension Speed', valueText: '83 mm/s (Q / A_cap)', pct: 39, tone: 'warn' },
      { label: 'Differential Advance Speed', valueText: '211 mm/s (2.5× Boost!)', pct: 100, tone: 'good' },
      { label: 'Max Thrust at 70 bar', valueText: '5.6 kN (Standard) → 2.2 kN (Diff)', pct: 40, tone: 'bad' },
    ],
    takeaway: 'Trades thrust for speed: perfect for fast idle strokes before switching to high pressing force!',
    compareCaption: 'Need constant counter-pressure against gravity? Next up: Counterbalance Valves!',
    nextTeaser: 'Next: E-01 Counterbalance Valve for Overrunning Loads',
    ytTitle: 'How to Double Hydraulic Cylinder Speed Without a Bigger Pump! Differential Circuit in 30s #Hydraulics #Shorts',
    ytDescription: [
      'Why buy a massive, expensive hydraulic pump just to get faster cylinder travel?',
      'A Differential (Regenerative) Circuit doubles or triples extension speed using standard components!',
      '',
      'How it works:',
      '- The cylinder rod chamber (port B) connects directly to the pump pressure line (port P).',
      '- When the 3/2 directional valve opens, oil from the rod side cannot escape to tank; it merges into the cap side.',
      '- Total flow Q_total = Q_pump + Q_rod = v · A_cap, giving v = Q_pump / A_rod (~211 mm/s vs normal 83 mm/s).',
      '- The trade-off: Force = Pressure × A_rod! Net thrust drops from 5.6 kN to 2.2 kN at 70 bar.',
      '- Ideal for machine tool rapid approach before contacting heavy resistance!',
      '',
      'Produced by:',
      "Prof. Jui-Hung Liu's Lab",
      'Department of Intelligent Automation Engineering',
      'National Chin-Yi University of Technology (NCUT)',
      '',
      '#Hydraulics #FluidPower #DifferentialCircuit #RegenerativeCircuit #MechanicalEngineering #Automation #ISO1219 #NCUT #Shorts',
    ].join('\n'),
    ytTags: ['Hydraulics', 'FluidPower', 'DifferentialCircuit', 'RegenerativeCircuit', 'MechanicalEngineering', 'Automation', 'ISO1219', 'NCUT', 'Shorts'],
  },
  'E-01': {
    id: 'E-01',
    slug: 'E-01-counterbalance',
    unitLabel: 'Unit E · Pressure Control',
    title: 'Counterbalance Valve (Holding Overrunning Loads)',
    hookTitle: 'Heavy Load Crashing Down?\nCavitation & Runaway Danger!',
    hookSub: 'A 2,000 N downward load creates severe suction voids without backpressure.',
    wiringBadge: 'Counterbalance Valve Installed on Return Line (Rod Port B)',
    wiringCaption: 'Rod port B connects to CB inlet A; CB return B connects to valve B; pilot line X senses cap port A.',
    highlightPorts: ['CY.B', 'CB.A', 'CB.B', 'V1.B', 'CB.X', 'CY.A'],
    simIntroCaption: 'Controlled lowering: 3:1 pilot pressure unlocks the valve smoothly at 83 mm/s without cavitation!',
    simMidCaption: 'In neutral, 55 bar setting firmly locks the 2,000 N load with zero drift (<0.1 mm)!',
    simMidAt: 15.5,
    cues: [
      { at: 0.0, pump: true, cmd: { V1: 1 }, set: { CB: 55, RV: 70 }, badge: 'Pilot-Assisted Smooth Lowering (83 mm/s)' },
      { at: 1.5, cmd: { V1: 0 }, badge: 'Neutral Hold · 55 bar Locks 2,000 N Load' },
      { at: 4.2, cmd: { V1: -1 }, badge: 'Rapid Raise via Bypass Check Valve (133 mm/s)' },
      { at: 5.8, cmd: { V1: 0 }, badge: 'Top Dead Center · Locked' },
    ],
    compareTitle: 'Uncontrolled Fall vs. Counterbalance Valve',
    compareRows: [
      { label: 'Uncontrolled Fall (Direct Line)', valueText: '>150 mm/s Runaway & Cavitation Void', pct: 100, tone: 'bad' },
      { label: 'Counterbalance Lowering', valueText: '83 mm/s (Smooth, Positive Pressure)', pct: 55, tone: 'good' },
      { label: 'Neutral Drift Under 2,000 N', valueText: '<0.1 mm (Zero Leakage Valve Poppet)', pct: 100, tone: 'good' },
    ],
    takeaway: 'Creates safe backpressure against gravity; pilot line lowers pump power consumption by 65%!',
    compareCaption: 'Need automated multi-step actuator timing? Next up: Sequence Valves!',
    nextTeaser: 'Next: E-02 Sequence Valve (Clamp Before Drill)',
    ytTitle: 'Prevent Heavy Hydraulic Loads From Crashing Down! Counterbalance Valve in 30s #Shorts',
    ytDescription: [
      'What happens when a vertical hydraulic cylinder carries a heavy downward load (overrunning load)?',
      'Gravity pulls the ram down faster than the pump can deliver oil, creating severe vacuum voids (cavitation) and dangerous runaway drops!',
      '',
      'The solution: A Pilot-Operated Counterbalance Valve!',
      '- Placed on the cylinder return line (rod end) to establish a controlled backpressure.',
      '- Setting is tuned to ~1.3× the load-induced pressure (55 bar vs 38 bar load pressure).',
      '- A 3:1 external pilot ratio allows low pump pressure (~4 bar) at the cap end to open the valve smoothly during descent.',
      '- In neutral, the precision poppet seat seals 100% leak-free, preventing any drifting.',
      '- An integral reverse bypass check valve allows full pump flow for rapid, unrestricted raising (133 mm/s).',
      '',
      'Produced by:',
      "Prof. Jui-Hung Liu's Lab",
      'Department of Intelligent Automation Engineering',
      'National Chin-Yi University of Technology (NCUT)',
      '',
      '#Hydraulics #FluidPower #CounterbalanceValve #OverrunningLoad #MechanicalEngineering #Automation #ISO1219 #NCUT #Shorts',
    ].join('\n'),
    ytTags: ['Hydraulics', 'FluidPower', 'CounterbalanceValve', 'OverrunningLoad', 'MechanicalEngineering', 'Automation', 'ISO1219', 'NCUT', 'Shorts'],
  },
  'E-02': {
    id: 'E-02',
    slug: 'E-02-sequence-valve',
    unitLabel: 'Unit E · Pressure Control',
    title: 'Sequence Valve (Clamp First, Drill Next)',
    hookTitle: 'Drill Advances Before Clamping?\nFlying Workpiece Disaster!',
    hookSub: 'In automated machining, a drill must NEVER feed until the vise clamps tight.',
    wiringBadge: 'Sequence Valve Branches to Drill Cylinder',
    wiringCaption: 'Clamp cylinder C1 and sequence valve inlet SEQ.A connect to supply line A; SEQ.B feeds drill cylinder C2; SEQ.T drains to tank.',
    highlightPorts: ['V1.A', 'C1.A', 'SEQ.A', 'SEQ.B', 'C2.A', 'SEQ.T', 'TK2.T'],
    simIntroCaption: 'Clamp cylinder C1 extends first: at 50 mm workpiece contact, pressure spikes to 35 bar!',
    simMidCaption: 'Sequence valve cracks open at 35 bar → drill cylinder feeds forward with steady cutting thrust!',
    simMidAt: 15.0,
    cues: [
      { at: 0.0, pump: true, cmd: { V1: 1 }, set: { RV: 55, SEQ: 35 }, badge: 'Phase 1: Clamp C1 Advances (0–50 mm)' },
      { at: 0.65, badge: 'Workpiece Contact! Clamp Pressure Spikes >35 bar' },
      { at: 1.0, badge: 'Phase 2: Sequence Valve Opens → Drill C2 Feeds' },
      { at: 3.5, badge: 'Drilling Complete at 150 mm Stroke Depth' },
      { at: 5.5, cmd: { V1: -1 }, badge: 'Phase 3: Both Retract Home via Bypass Check' },
      { at: 7.5, cmd: { V1: 0 }, badge: 'Cycle Reset · Ready for Next Part' },
    ],
    compareTitle: 'Direct Parallel Cylinders vs. Sequence Valve',
    compareRows: [
      { label: 'Direct Parallel (No Sequence Valve)', valueText: 'Drill advances prematurely (Unclamped Hazard!)', pct: 100, tone: 'bad' },
      { label: 'Sequence Valve (Pressure Staged)', valueText: '35 bar Clamp Pressure Enforced Before Drilling', pct: 100, tone: 'good' },
      { label: 'Rapid Retraction Bypass', valueText: 'Full speed home via internal check valve', pct: 100, tone: 'good' },
    ],
    takeaway: 'Enforces flawless operational sequence by sensing circuit pressure; external drain prevents hydraulic lock!',
    compareCaption: 'Next up in Unit E: Pressure Reducing Valves (Dual Pressure System)!',
    nextTeaser: 'Next: E-03 Pressure Reducing Valve (Dual Pressures)',
    ytTitle: 'Prevent Workpiece Flyout! Hydraulic Sequence Valve Explained in 30s #Shorts',
    ytDescription: [
      'What happens if a hydraulic drilling machine starts drilling before the vise clamps the workpiece?',
      'The rotating tool will grab the loose metal and fling it across the shop floor!',
      '',
      'The solution: A Hydraulic Sequence Valve!',
      '- In an automated clamp-and-drill circuit, fluid powers clamp cylinder C1 first.',
      '- When C1 grips the workpiece, motion halts and circuit pressure spikes.',
      '- Once inlet pressure exceeds the 35 bar sequence setting, the spring-loaded spool shifts open.',
      '- Pressurized oil flows into drill feed cylinder C2 to advance the rotating tool.',
      '- An external drain line (port T) vents the spring cavity directly to tank, preventing hydraulic locking.',
      '- An integral reverse bypass check valve allows unrestricted return flow when both cylinders retract home.',
      '',
      'Produced by:',
      "Prof. Jui-Hung Liu's Lab",
      'Department of Intelligent Automation Engineering',
      'National Chin-Yi University of Technology (NCUT)',
      '',
      '#Hydraulics #FluidPower #SequenceValve #IndustrialAutomation #MechanicalEngineering #Manufacturing #ISO1219 #NCUT #Shorts',
    ].join('\n'),
    ytTags: ['Hydraulics', 'FluidPower', 'SequenceValve', 'IndustrialAutomation', 'MechanicalEngineering', 'Manufacturing', 'ISO1219', 'NCUT', 'Shorts'],
  },
  'E-03': {
    id: 'E-03',
    slug: 'E-03-pressure-reducing',
    unitLabel: 'Unit E · Pressure Control',
    title: 'Pressure Reducing Valve (Two Pressures, One Pump)',
    hookTitle: '60 bar Main Line Crushes Delicate Parts?\nPressure Reducing Valve!',
    hookSub: 'A 60 bar main pump will crush thin-walled aluminum parts without dedicated secondary regulation.',
    wiringBadge: 'Branch Clamping via Reducing Valve',
    wiringCaption: 'Primary port A receives 60 bar; secondary port B regulates to 25 bar; external drain port T prevents pressure lock.',
    highlightPorts: ['V1.A', 'PR.A', 'PR.B', 'C1.A', 'G2.P', 'PR.T', 'TK2.T', 'V1.B', 'C1.B'],
    simIntroCaption: 'Lever shifted to Clamp: Clamping cylinder extends and locks workpiece at a constant 25 bar!',
    simMidCaption: 'Main system reaches full 60 bar, while clamp branch stays rock-steady at 25 bar safe limit!',
    simMidAt: 15.0,
    cues: [
      { at: 0.0, pump: true, cmd: { V1: 1 }, set: { RV: 60, PR: 25 }, badge: 'Phase 1: Clamp Extends (0–50 mm)' },
      { at: 0.8, badge: 'Workpiece Contact! Secondary Regulated at 25 bar' },
      { at: 1.5, badge: 'Phase 2: Main System Hits 60 bar · Clamp Safe at 25 bar' },
      { at: 4.5, cmd: { V1: -1 }, badge: 'Phase 3: Fast Retraction via Bypass Check Valve' },
      { at: 6.8, cmd: { V1: 0 }, badge: 'Cycle Reset · Workpiece Safe & Undamaged' },
    ],
    compareTitle: 'Direct High-Pressure vs. Reducing Valve',
    compareRows: [
      { label: 'Direct 60 bar Supply (No Reducing Valve)', valueText: '60 bar Overpressure → Workpiece Crushed!', pct: 100, tone: 'bad' },
      { label: 'Reducing Valve Secondary Branch', valueText: '25 bar Regulated (Zero Deformation)', pct: 42, tone: 'good' },
      { label: 'Blocked Drain T Failure Mode', valueText: 'Spring Cavity Locks Up → Spikes to 60 bar', pct: 100, tone: 'warn' },
    ],
    takeaway: 'Provides dual working pressures from a single pump; external drain T ensures fail-safe secondary pressure regulation!',
    compareCaption: 'Need high peak flow and emergency holding power? Next up: Accumulators!',
    nextTeaser: 'Next: E-04 Hydraulic Accumulators (Peak Flow & Storage)',
    ytTitle: 'One Pump, Two Pressures! Pressure Reducing Valve Explained in 30s #Shorts',
    ytDescription: [
      'How do you power a 60 bar heavy machine while clamping delicate, thin-walled workpieces that crush at 35 bar?',
      "You don't need a second expensive pump—you use a Hydraulic Pressure Reducing Valve!",
      '',
      'Key Engineering Concepts:',
      '- Normally Open Design: The valve stays fully open during cylinder transit, offering minimal flow resistance.',
      '- Secondary Pilot Feedback: An internal pilot line senses downstream pressure at secondary port B.',
      '- Automatic Throttling: When downstream pressure reaches the 25 bar spring setting, the spool shifts to throttle the opening, capping clamp pressure safely.',
      '- External Drain Line (Port T): When the cylinder deadheads, pilot leakage must vent freely to tank. If port T is blocked, backpressure locks the spool wide open, spiking downstream pressure to 60 bar and crushing the part!',
      '- Reverse Bypass Check Valve: An integral check valve permits rapid, unrestricted reverse flow during cylinder retraction.',
      '',
      'Produced by:',
      "Prof. Jui-Hung Liu's Lab",
      'Department of Intelligent Automation Engineering',
      'National Chin-Yi University of Technology (NCUT)',
      '',
      '#Hydraulics #FluidPower #PressureReducingValve #MechanicalEngineering #IndustrialAutomation #Manufacturing #ISO1219 #NCUT #Shorts',
    ].join('\n'),
    ytTags: ['Hydraulics', 'FluidPower', 'PressureReducingValve', 'MechanicalEngineering', 'IndustrialAutomation', 'Manufacturing', 'ISO1219', 'NCUT', 'Shorts'],
  },
  'E-04': {
    id: 'E-04',
    slug: 'E-04-accumulator',
    unitLabel: 'Unit E · Pressure Control',
    title: 'Hydraulic Accumulators (Holding & Emergency Power)',
    hookTitle: 'Total Factory Power Cut Stalls Tooling Mid-Stroke?\nHydraulic Accumulator!',
    hookSub: 'A sudden power blackout leaves heavy hydraulic tooling jammed or dropping without an emergency accumulator reserve.',
    wiringBadge: 'Accumulator with Check & Bleed Valves',
    wiringCaption: 'Inlet P connects after check valve CK; manual bleed valve drains to tank T for safe maintenance depressurization.',
    highlightPorts: ['PU.P', 'CK.A', 'CK.B', 'ACC.P', 'G2.P', 'V1.P', 'ACC.T', 'TK2.T', 'V1.A', 'CY.A'],
    simIntroCaption: 'Main pump charges nitrogen bladder to 50 bar, storing 600 mL of pressurized hydraulic fluid.',
    simMidCaption: 'Sudden power cut! Check valve locks pressure, and accumulator expands to drive the 1500 N load to completion!',
    simMidAt: 16.0,
    cues: [
      { at: 0.0, pump: true, cmd: { V1: 0 }, set: { RV: 50, ACC: 0 }, badge: 'Phase 1: Charging Accumulator to 50 bar' },
      { at: 3.0, badge: 'Accumulator Charged! 600 mL Stored at 50 bar' },
      { at: 4.2, pump: false, badge: 'Blackout! Pump Stops · Check Valve Holds 50 bar' },
      { at: 5.2, cmd: { V1: 1 }, badge: 'Emergency Power! Driving 1500 N Load (0–100 mm)' },
      { at: 7.2, cmd: { V1: 0 }, set: { ACC: 100 }, badge: 'Safety Depressurization · Draining Stored Oil' },
      { at: 8.4, badge: 'Zero Energy State (0 bar) · Safe for Maintenance' },
    ],
    compareTitle: 'Pump Blackout vs. Accumulator Emergency Reserve',
    compareRows: [
      { label: 'No Accumulator (Pump Blackout)', valueText: '0 bar → Instant Stall & Tooling Jam!', pct: 0, tone: 'bad' },
      { label: 'Accumulator Emergency Reserve', valueText: '41.7 bar Maintained → Full 100 mm Stroke', pct: 83, tone: 'good' },
      { label: 'Manual Bleed Valve Depressurization', valueText: '0 bar → Safe Zero Energy State (LOTO)', pct: 5, tone: 'good' },
    ],
    takeaway: 'Stores fluid energy under compressed nitrogen; check valve locks holding pressure; bleed valve discharges stored energy for safe LOTO!',
    compareCaption: 'Ready for electro-hydraulic automation? Next up: Solenoid valves & limit switches!',
    nextTeaser: 'Next: F-01 Solenoid Directional Valves & Limit Switches',
    ytTitle: 'Blackout Hits Your Hydraulics? How Accumulators Save Tooling in 30s #Shorts',
    ytDescription: [
      'What happens when a sudden electrical blackout halts your main hydraulic pump mid-cycle?',
      'Without stored energy, heavy clamps drop and precision tooling jams. The solution: a Hydraulic Accumulator!',
      '',
      'Key Engineering Concepts:',
      "- Nitrogen Pre-charge (p0 = 20 bar): Pre-charged dry nitrogen gas acts as a compressible fluid spring inside the bladder.",
      "- Energy Storage (Boyle's Law): At 50 bar system relief, 600 mL of pressurized oil compresses the nitrogen chamber.",
      '- In-line Check Valve (CK): When the pump stops, internal pump clearances would drain the system. The check valve seals reverse flow, maintaining 50 bar in the accumulator circuit.',
      '- Emergency Actuation: Even with zero pump flow, expanding nitrogen drives the 1500 N tooling load through a complete 100 mm stroke.',
      '- Safety Bleed Valve (LOTO): Stored hydraulic energy is hazardous during maintenance! The manual bleed valve drains the accumulator to 0 bar, ensuring a certified Zero Energy State.',
      '',
      'Produced by:',
      "Prof. Jui-Hung Liu's Lab",
      'Department of Intelligent Automation Engineering',
      'National Chin-Yi University of Technology (NCUT)',
      '',
      '#Hydraulics #FluidPower #Accumulator #IndustrialAutomation #MechanicalEngineering #Manufacturing #ISO1219 #NCUT #Shorts',
    ].join('\n'),
    ytTags: ['Hydraulics', 'FluidPower', 'Accumulator', 'IndustrialAutomation', 'MechanicalEngineering', 'Manufacturing', 'ISO1219', 'NCUT', 'Shorts'],
  },
  'F-01': {
    id: 'F-01',
    slug: 'F-01-solenoid-limit-switch',
    unitLabel: 'Unit F · Electro-Hydraulics',
    title: 'Solenoid Valves & Limit Switches (Relay Latching)',
    hookTitle: 'One Tap Runs the\nFull Hydraulic Cycle?',
    hookSub: 'Replace manual levers with a 24V DC latching relay (K1), single-solenoid valve (Y1), and limit switch auto-return (LS2).',
    wiringBadge: '4/2 Single-Solenoid Valve + LS1 / LS2',
    wiringCaption: 'Connect V1.A to CY.A and V1.B to CY.B; sensors LS1 and LS2 detect home (0 mm) and full stroke (200 mm).',
    highlightPorts: ['V1.A', 'CY.A', 'V1.B', 'CY.B', 'PU.P', 'V1.P'],
    simIntroCaption: 'Pulse START (S1) once: relay K1 latches solenoid Y1 ON and drives the 1500 N slide out at 82 mm/s.',
    simMidCaption: 'LS2 opens at 200 mm to drop K1 & Y1 for smooth spring return (135 mm/s) — STOP (S0) aborts mid-stroke!',
    simMidAt: 15.0,
    cues: [
      { at: 0.0, pump: true, set: { RV: 50, K1: 1, LS2: 1 }, cmd: { S1: 0, S0: 0 }, badge: 'Standby at Home · LS1 Active' },
      { at: 0.6, cmd: { S1: 1 }, badge: 'Pulse START (S1) · K1 & Y1 ON' },
      { at: 0.9, cmd: { S1: 0 }, badge: 'S1 Released · K1 Latch Holding Y1' },
      { at: 2.9, badge: 'Near 200 mm · Approaching LS2' },
      { at: 3.3, badge: 'LS2 Tripped! Y1 OFF · Spring Return' },
      { at: 4.9, cmd: { S1: 1 }, badge: 'Cycle 2: START Pulsed Again' },
      { at: 5.2, cmd: { S1: 0 }, badge: 'Mid-Stroke Extending (82 mm/s)' },
      { at: 6.4, cmd: { S0: 1 }, badge: 'STOP (S0) Pressed! Abort & Return' },
      { at: 7.4, cmd: { S0: 0 }, badge: 'Safe at Home · LS1 Active' },
    ],
    compareTitle: 'Relay Wiring Configurations Compared',
    compareRows: [
      { label: 'No K1 Latch (Jog Only)', valueText: 'Stops & returns on S1 release', pct: 12, tone: 'warn' },
      { label: 'No LS2 NC (Stalls at 200 mm)', valueText: 'Y1 stuck ON · 0.33 kW relief heat', pct: 95, tone: 'bad' },
      { label: 'K1 Latch + LS2 Auto-Return', valueText: '82 mm/s out · 135 mm/s back home', pct: 86, tone: 'good' },
    ],
    takeaway: 'K1 NO latches a brief START pulse; LS2 NC cuts Y1 at 200 mm for automatic spring return; STOP (S0) breaks the latch anytime!',
    compareCaption: 'Next up: automatic continuous reciprocation using both LS1 and LS2 limit switches!',
    nextTeaser: 'Next: F-02 Single & Continuous Reciprocation Cycle',
    ytTitle: 'One Tap Automates a Hydraulic Cylinder? Solenoid Valve & Limit Switch #Shorts',
    ytDescription: [
      'How does a single button press drive a hydraulic cylinder all the way out and automatically bring it back home?',
      'Meet electro-hydraulics: combining a 4/2 single-solenoid spring-return valve (Y1) with a 24V DC relay latching circuit!',
      '',
      'Key Engineering Concepts:',
      '- Latching Relay (K1 NO): Wired in parallel with momentary START button S1. Release S1 and K1 holds solenoid Y1 energized.',
      '- End-Stroke Limit Switch (LS2 NC): Wired in series with coil K1. Reaching 200 mm mechanically opens LS2, dropping out Y1 for automatic spring return.',
      '- Manual / Emergency STOP (S0 NC): Breaks the latching rung immediately from mid-stroke so the cylinder retracts safely home.',
      '- Real Physics: 1500 N sliding friction needs ~18.7 bar on the cap end (82 mm/s out) and ~30.6 bar on the rod end (135 mm/s smooth return, zero cavitation).',
      '- Without LS2: The cylinder stalls at 200 mm while pump flow dumps over the 50 bar relief valve, wasting 0.33 kW as heat!',
      '',
      'Produced by:',
      "Prof. Jui-Hung Liu's Lab",
      'Department of Intelligent Automation Engineering',
      'National Chin-Yi University of Technology (NCUT)',
      '',
      '#Hydraulics #ElectroHydraulics #SolenoidValve #LimitSwitch #IndustrialAutomation #Mechatronics #ISO1219 #NCUT #Shorts',
    ].join('\n'),
    ytTags: ['Hydraulics', 'ElectroHydraulics', 'SolenoidValve', 'LimitSwitch', 'IndustrialAutomation', 'Mechatronics', 'ISO1219', 'NCUT', 'Shorts'],
  },
};

