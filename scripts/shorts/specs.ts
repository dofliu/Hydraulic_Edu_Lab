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
};
