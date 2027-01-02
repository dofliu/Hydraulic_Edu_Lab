# F-01 Solenoid Valve & Limit Switch (Auto Return) — YouTube Shorts Upload Info

- **Video File**: `shorts/F-01-solenoid-limit-switch.mp4`
- **Specs**: 1080 × 1920 (9:16 Vertical), 30 fps, 30.0s, H.264 + AAC Stereo
- **Language**: English
- **Credits**: Prof. Jui-Hung Liu's Lab, Department of Intelligent Automation Engineering, National Chin-Yi University of Technology (NCUT)

## Suggested Title

Solenoid Valve + Latching Relay Explained in 30s! #Shorts

## Suggested Description

How does one quick tap of a START button send a hydraulic cylinder to full stroke and automatically back home?
It combines a 4/2 single-solenoid spring-return valve with a classic 24 VDC relay latching circuit!

Key Engineering Concepts:
- Single-Solenoid Spring Return (4/2 Valve): Energize coil Y1 to extend (P->A, B->T). Cut power and the spring immediately retracts the cylinder (P->B, A->T).
- Relay Self-Holding Latch (K1): Because START (PB1) is momentary, a parallel K1 NO contact holds coil power after you let go.
- End-of-Stroke Limit Switch (LS1, NC): Wired in series with the latch rung. When the slide reaches 195 mm, LS1 opens, K1 drops out, and the valve spring-returns automatically.
- Why LS1 Matters: Without LS1, the cylinder deadheads at the 200 mm stop while 4 L/min dumps over the 50 bar relief valve, wasting 0.33 kW as heat.
- STOP Pushbutton (PB2, NC): Breaks the latch mid-stroke for immediate, fail-safe retraction.

Produced by:
Prof. Jui-Hung Liu's Lab
Department of Intelligent Automation Engineering
National Chin-Yi University of Technology (NCUT)

#Hydraulics #ElectroHydraulics #SolenoidValve #LimitSwitch #IndustrialAutomation #ControlEngineering #ISO1219 #NCUT #Shorts

## Tags

#Hydraulics #ElectroHydraulics #SolenoidValve #LimitSwitch #IndustrialAutomation #ControlEngineering #ISO1219 #NCUT #Shorts

## 30-Second Storyboard

| Time | Section | On-Screen Highlight |
| --- | --- | --- |
| 0.0–4.5s | Hook | Still Holding a Valve Lever All Day? Solenoid + Latching Relay! — Replace manual levers with a 24 VDC START button, K1 seal-in relay, and end-of-stroke limit switch LS1. |
| 4.5–11.5s | Circuit Wiring | 4/2 Solenoid Valve + 24 VDC Ladder — Plumb PU.P -> V1.P, V1.T -> PU.T, V1.A/B -> CY.A/B; enable K1 latch and set LS1 at 195 mm. |
| 11.5–14.5s | Live Simulation (Part 1) | Tap and release START (PB1): K1 latches coil Y1 ON so the slide extends to 195 mm at 82 mm/s! |
| 14.5–20.5s | Live Simulation (Part 2) | Hits LS1 (NC) -> K1 drops out and the spring returns home! STOP (PB2) cuts power anytime. |
| 20.5–26.5s | Comparison | Control Wiring Comparison (200 mm Stroke) — K1 latching keeps Y1 energized after releasing START; NC limit switch LS1 drops K1 at end of stroke for automatic return! |
| 26.5–30.0s | Outro & Credits | Prof. Jui-Hung Liu's Lab · Department of Intelligent Automation Engineering · National Chin-Yi University of Technology (NCUT) |
