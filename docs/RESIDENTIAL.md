# ServiceTech residential lab

The installation is a representative three-ton, single-stage R-410A system with a TXV and a gas furnace. It is intended for supervised simulation. Use the in-app Field guide for the fixture targets. The images are generated reference illustrations. The removable covers, orbit view, cutaways and animations are procedural 3D models. Neither view defines a real product's wiring or service procedure.

## First session

1. Start at the outdoor unit. Use the orange points to inspect components. Toggle 3D to orbit the unit, separate assemblies with the layers icon, or change panel visibility. Use the photo view for keyboard-accessible component selection.
2. Inspect the indoor equipment. Record an airflow survey before interpreting the refrigerant circuit. The tools have labeled connections at their respective locations regardless of the current camera.
3. Attach both manifold sensors and the two line clamps in Gauges. Compare the readings against the Field guide. A single pressure reading cannot establish charge.
4. Open Field notes to keep a rationale. In practice the coach can test a proposed explanation against recorded evidence. Try “Could it be a restriction?” Compare the predicted and observed values.
5. Choose a diagnosis and matching repair. The virtual shop handles isolation, correction and reassembly. Restore power and repeat the performance checks under demand. Complete the call to save and export the report.

## What the simulation computes

- Control voltage follows power, season and thermostat demand. The intermittent Y fault alternates on successive thermostat demands. A 100 Ω series loss and 150 Ω equivalent AC load give 15.36 VAC at the contactor. The winding resistance reading models a separate DC test. The fixture assumes a 20 VAC pickup threshold.
- A fan fault represents the protection state following a failed start. Refrigeration readings require compressor operation. Sensor readings are steady-state samples, with no equalization, icing, changing room humidity, weather evolution or full compressor map.
- Cooling capacity uses a nominal sensible fraction and case-specific derating. Supply temperature uses sensible BTU/h divided by 1.08 times CFM. Static pressure is a pair of representative taps for each blower condition. This fixture assumes constant air density. Dry-bulb split alone cannot determine total capacity.
- Evaporating and condensing temperatures use scenario offsets from entering air. Pressure uses linear interpolation of the supplied R-410A tables, dew for suction and bubble for liquid. Dials round to whole psig. The data panel keeps hundredths. Compare subcooling upstream of the drier. Oil return, line length and dynamic refrigerant mass balance are outside this model. No charge quantities or actual equipment settings should be derived from it.
- Heating uses a compressed sequence of events. The high-limit scenario samples the end of the firing interval. The ignition workbench has a separate step-by-step startup exercise.
- Meter pairs are restricted to the displayed service points. In the main lab power isolation is automated. For individual disconnect, proving, lead isolation and discharge steps, open the electrical safety bay. Simulated interlocks do not authorize energized field work.

## Instructor key

Keep this section out of blind practice.

| Call | Diagnosis | Evidence to log |
| --- | --- | --- |
| 1042 | Low charge | Gauges and airflow survey |
| 1043 | Return filter restriction | Airflow survey and filter inspection |
| 1044 | Weak fan capacitor | Fan inspection during demand and isolated COM to FAN capacitance |
| 1045 | Outdoor coil obstruction | Coil inspection and gauges |
| 1046 | Open contactor winding | A1–A2 voltage during demand and isolated A1–A2 resistance |
| 1047 | Restricted liquid line | Gauges and drier temperatures |
| 1048 | Resistive control wiring | A1–A2 during low voltage and furnace Y–C during demand |
| 1049 | Open igniter | Sequence replay and isolated H1–H2 resistance |
| 1050 | Draft switch fails open | Sequence replay and inducer draft |
| 1051 | Return filter restriction during heating | Airflow survey and filter inspection |

All repairs require new readings. Cooling needs temperature split and a running manifold sample. Heating needs temperature rise and a successful ignition sequence. Restored control voltage alone cannot verify delivered heat or cooling.

## Coaching and assessment

The offline coach compares measured evidence with candidate fault simulations. It ranks available tests by expected reduction in uncertainty, with a preference for avoiding isolation. Topic responses and rationale coverage use vocabulary and number matching. The report compares one alternative fault against the same installation. Text matching cannot determine whether prose is technically correct. Where a browser has an already installed, available LanguageModel API, a completed report with reasoning also offers optional on-device generated feedback. This feature has no remote fallback. Generated text does not control the simulation, repairs or score.

A completed call earns 100 points less 12 per incorrect submitted fault or action, 8 per blocked live resistance or capacitance test, and 3 per coach reply. Scores bottom out at zero. Timed practice requires a written rationale and disables coaching. Expired calls receive zero. The clock includes time away. This is self-assessment with client-side answers and a local clock. It does not issue a credential or enforce proctoring.

Current work and the latest 100 finished attempts are kept in local browser storage. Switching browser, clearing site data, or moving to another origin can lose this record. Download reports for durable copies. No technician identifiers are required. Avoid personal information in notes.

## Deployment checks

Use a static HTTP server. Service workers require localhost or HTTPS. Wait for the first successful cache installation before going offline. Three.js requires WebGL 2. Software rendering and reduced motion skip continuous fan animation. Photo inspection and the diagnostic workflow remain available without 3D. The main app serves its own libraries and fonts. GitHub Pages deployment is manual.

Before using this as commercial training material, have an HVAC instructor review the values, scoring and terminology, test on intended physical devices and browsers, and validate accessibility with learners.

## Field instruments · version 6

Tap Start sound & motion to enable synthesized motor audio and moving rotors for the session. Audio starts on a gesture. Use Amps to select indoor or outdoor, then drag the jaws or tap an individual conductor. The reference running currents for the indoor PSC motor and inducer are 4.3 and 1.2 A. The failed blower sample represents an open thermal protector after a failed start. Cooling is sampled before a sustained no-airflow condition would stop the compressor. No steady-state heat balance is shown for zero flow.

Tap the two-pole contactor to access the illustrated virtual terminals. Drag or tap probes onto L1/L2, T1/T2 or A1/A2. The board has a simulated normally closed float in the transformer feed to R. Use X1–C and R–C to compare the upstream and downstream supply. G requests the blower, Y requests cooling, W requests heating and C is common. Heat blower timing is controlled by the furnace. This configuration is specific to the fixture.

- Call 1052 requires the drain inspection and X1–R voltage across the safety with supply on. No bypass is simulated.
- Call 1053 requires the blower inspection during cooling and the separate isolated B1–B2 capacitor reading. Test against 10 µF ±6%.

## Refrigeration cycle and capacitor bench

Schematics → Flow uses the same virtual service pressures and line temperatures as Gauges. The moving marks illustrate direction, not measured mass flow. Red represents hot discharge vapor, amber high-pressure liquid, turquoise the low-pressure mixture and blue suction vapor. The cycle stops when the compressor is off. Static pressures during equalization are not modeled.

Tap the silver outdoor capacitor, run virtual isolation and discharge, then place probes between C and FAN or C and HERM. The generated illustration retains the wiring for identification even when the simulation electrically disconnects it. On this fixture alone, C is red, FAN brown and HERM blue. Terminal markings and manufacturer diagrams determine actual connections.
