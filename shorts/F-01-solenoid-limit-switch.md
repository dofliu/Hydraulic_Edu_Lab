# F-01 Solenoid Valves & Limit Switches (Relay Latching) — YouTube Shorts Upload Info

- **Video File**: `shorts/F-01-solenoid-limit-switch.mp4`
- **Specs**: 1080 × 1920 (9:16 Vertical), 30 fps, 30.0s, H.264 + AAC Stereo
- **Language**: English
- **Credits**: Prof. Jui-Hung Liu's Lab, Department of Intelligent Automation Engineering, National Chin-Yi University of Technology (NCUT)

## Suggested Title

Automate Hydraulics in 30s: Solenoid Valve, Latching Relay & Limit Switch #Shorts

## Suggested Description

How do automated hydraulic machines run an entire stroke from a single pushbutton tap?
They replace the manual hand lever with a 4/2 single-solenoid valve (Y1) controlled by a 24V DC relay ladder circuit!

Key Engineering Concepts:
- Single-Solenoid 4/2 Spring-Return Valve (Y1): Energized pushes P→A to extend at ~83 mm/s (10.4 bar for 800 N load); de-energized springs back P→B to retract at ~136 mm/s.
- Relay Self-Holding (Latching K1): A normally-open K1 contact wired in parallel with momentary Start button PB1 keeps coil Y1 energized after you let go.
- Fail-Safe NC Contacts (PB0 & LS2): Wiring Stop button PB0 and Limit Switch LS2 as Normally-Closed contacts ensures any wire break or end-of-stroke trip immediately drops power and returns the cylinder.
- Without LS2 Interlock: The cylinder dead-heads at 200 mm, spiking pressure to the 50 bar relief valve and wasting 0.33 kW as heat.

Produced by:
Prof. Jui-Hung Liu's Lab
Department of Intelligent Automation Engineering
National Chin-Yi University of Technology (NCUT)

#Hydraulics #ElectroHydraulics #SolenoidValve #LimitSwitch #FluidPower #Automation #LadderLogic #ISO1219 #NCUT #Shorts

## Tags

#Hydraulics #ElectroHydraulics #SolenoidValve #LimitSwitch #FluidPower #Automation #LadderLogic #ISO1219 #NCUT #Shorts

## 30-Second Storyboard

| Time | Section | On-Screen Highlight |
| --- | --- | --- |
| 0.0–4.5s | Hook | Still Holding a Hand Lever? Automate It with 24V DC! — Replace manual levers with a single-solenoid 4/2 valve, a latching relay K1, and an end-of-stroke limit switch LS2. |
| 4.5–11.5s | Circuit Wiring | 4/2 Solenoid Valve Y1 + Limit Switch LS2 — Hydraulic hoses connect PU, RV, V1, and CY — while 24V DC ladder logic drives coil Y1 using K1 latch and LS2. |
| 11.5–16.0s | Live Simulation (Part 1) | Tap PB1 once! Relay K1 latches coil Y1 ON, driving the 800 N load at 83 mm/s until LS2 trips auto-return! |
| 16.0–20.5s | Live Simulation (Part 2) | If LS2 is bypassed, the cylinder stalls at 200 mm — dumping 0.33 kW as heat over the 50 bar relief valve! |
| 20.5–26.5s | Comparison | Control Wiring Modes Compared — Use a K1 seal-in contact to latch momentary PB1, and wire NC PB0 & LS2 in series for fail-safe auto-return! |
| 26.5–30.0s | Outro & Credits | Prof. Jui-Hung Liu's Lab · Department of Intelligent Automation Engineering · National Chin-Yi University of Technology (NCUT) |
