# F-03 Two-Cylinder Sequence (A+ B+ B- A-) — YouTube Shorts Upload Info

- **Video File**: `shorts/F-03-two-cylinder-sequence.mp4`
- **Specs**: 1080 × 1920 (9:16 Vertical), 30 fps, 30.0s, H.264 + AAC Stereo
- **Language**: English
- **Credits**: Prof. Jui-Hung Liu's Lab, Department of Intelligent Automation Engineering, National Chin-Yi University of Technology (NCUT)

## Suggested Title

Fix Hydraulic Signal Overlap in 30s! A+ B+ B- A- Two-Cylinder Sequence #Shorts

## Suggested Description

Why does a two-cylinder A+ B+ B- A- hydraulic machine jam right at the end of B+?
It is the classic Signal Overlap problem:
- When Cylinder B finishes extending and trips limit switch b1 (112 mm), Cylinder A is still clamped forward, holding a1 (92 mm) closed!
- If wired directly, a1 energizes Y3 (B+) at the exact same moment b1 energizes Y4 (B-).
- Opposing forces lock the double-solenoid valve while B deadheads over the 60 bar relief valve (0.39 kW wasted heat).

The Fix — Memory Relay K1 (Cascade Grouping):
- Group 1 (K1 OFF): Runs A+ then B+.
- At b1, K1 latches ON into Group 2, cutting power to Group 1 (a1) immediately before energizing B- and A-.
- Real simulation telemetry: 82 mm/s extend (10.2 bar), 135 mm/s retract (19.3 bar), clean 4.2 s cycle with zero conflict!

Produced by:
Prof. Jui-Hung Liu's Lab
Department of Intelligent Automation Engineering
National Chin-Yi University of Technology (NCUT)

#Hydraulics #ElectroHydraulics #FluidPower #IndustrialAutomation #SequenceControl #SignalOverlap #ISO1219 #NCUT #Shorts

## Tags

#Hydraulics #ElectroHydraulics #TwoCylinderSequence #SignalOverlap #MemoryRelay #CascadeControl #FluidPower #Automation #ISO1219 #NCUT #Shorts

## 30-Second Storyboard

| Time | Section | On-Screen Highlight |
| --- | --- | --- |
| 0.0–4.5s | Hook | Two Cylinders Jam Mid-Cycle? Fix Signal Overlap! — When B hits b1, A still holds a1 ON — learn how memory relay K1 fixes A+ B+ B- A-! |
| 4.5–11.5s | Circuit Wiring | Dual 4/2 Solenoid Valves + 4 Switches — Wire V1 to Clamp A (a0/a1) and V2 to Work B (b0/b1); add memory relay K1 to split Group 1 and Group 2. |
| 11.5–14.3s | Live Simulation (Part 1) | Tap PB1: Group 1 (K1 OFF) clamps A+ (100 mm) → a1 triggers B+ (120 mm) at 10.2 bar! |
| 14.3–20.5s | Live Simulation (Part 2) | At b1, K1 latches ON (Group 2), cutting a1 so B- and A- retract cleanly with zero conflict! |
| 20.5–26.5s | Comparison | Direct Wiring vs. K1 Memory Relay (A+ B+ B- A-) — Splitting A+ B+ (Group 1) and B- A- (Group 2) with memory relay K1 eliminates the classic a1/b1 signal conflict! |
| 26.5–30.0s | Outro & Credits | Prof. Jui-Hung Liu's Lab · Department of Intelligent Automation Engineering · National Chin-Yi University of Technology (NCUT) |
