# ServiceTech Pro · residential field lab

[Run a service call](../pro.html?v=9.3) or [study a working furnace](../pro.html?v=9.3#heat). Synthesized equipment sound starts on first interaction. The speaker control shows its state and remembers mute. If the browser interrupts playback, tap Retry. The photo workspace runs without WebGL. Walk in 3D adds orbit, lateral movement and zoom in a utility room or outside at the condensing unit. Controls use touch or a mouse.

## Work a call

1. Open Job and ask the customer about the symptoms. Check the nameplate. Dispatch also offers healthy heating and cooling references that suspend a practice call. Use Next stage to pause the reference at a transition. Return with Back to my job.
2. Visit the thermostat, furnace and outdoor unit. Inspect the markers or use Service. Use Show cover and Inside view while running. To practice removal, show the cover and use virtual isolation before tapping the four bolts. Restore power & run keeps fully open views visible with guards and interlocks simulated. Partial covers are secured on restore. Use isolation for capacitance and resistance tests. During isolation or a 24 V fault the lab shows the room temperature and saved setpoint separately from the simulated control power status. The simulated instruments have access to test points through the inspection view.
3. Use Meter to fit the leads, set the dial and place probes. The A range opens a single-conductor clamp. Schematics links to test locations. Use the manifold sensor valves and line clamps for running readings. The separate R-410A calculator cannot submit evidence.
4. Open Job and choose Diagnose & repair. Select a possible cause to see its supporting tests. Tap a test to open its instrument or inspection. Capture intermittent voltage drops while they occur and wait for an actual failure before logging an ignition fault. Check airflow and allow 30 simulated seconds of continuous compressor operation for running refrigerant measurements. Explain your reasoning. The lab saves your draft and checks the evidence without grading the writing.
5. Isolate the virtual equipment and start the repair. Inspect the assembly, choose the part or corrective action, then confirm the result. You can resume an unfinished procedure from the work order.
6. Refrigerant repairs use a service pad with 3D and photo views. Connect pairs of fittings and watch recovery and pressure rebound. For a leak or restriction, complete the repair and pressure test. The overcharge exercise skips this station and models full recovery and recharge. Check evacuation and isolated decay, then prime, tare and weigh in the specified charge. Transfer rates, pressures, recovery, isolation, decay and service times are illustrative. The virtual tools do not simulate collision physics, contamination or real fluid transport in hoses.
7. Restore power and review the performance checks after startup. If a problem remains, collect fresh measurements before the next repair. Verify the system and export the completed report to keep a copy outside this browser.

## Trace a control fault

[Open the dead-controls call](../pro.html?v=9.3#fuse). Accepting a new dispatch replaces the active job. In Furnace, tap the control board or open Service → Control fuse. Use the simulated meter to trace X1 → float → F1 → 3 A fuse → F2 → R. Measure each side to C and across the fuse. If the float interrupts the supply, the fuse has no incoming voltage.

Use virtual isolation before lifting the fuse to check its blades on Ω. Select Inspect cable, disconnect the board and thermostat ends in the simulator and compare wire pairs. A close-up shows the conductors at the cabinet entry. The fixture automatically reconnects the components when you leave the meter. After repair you can repeat the same tests.

Off / Run changes the thermostat request. It leaves electrical power available and respects the setpoint, fan setting and blower delays. Use the power icon for virtual isolation. Choose Keep testing this system after verification to operate the same equipment. The stored report retains the original readings and score.

## Model and limits

Pro advances in one-second simulation steps with 1×, 3× or 10× playback. Healthy heating uses the existing furnace controller with draft proof, timed ignition, flame sensing and blower delays. The split AC uses a reduced-order model of airflow, coil approach temperatures, pressure equalization, frost, sensible load and building temperature. It uses the bundled CoolProp R-410A table for dew and bubble pressure. Equipment ratings, readings, thresholds, prices and the line correction belong to this fixture. The model is for training only. Follow manufacturer procedures and use qualified personnel for real equipment.

There are 12 cooling and 8 heating complaint selections. Random calls draw up to three faults, excluding simultaneous low charge, restriction and overcharge. The 359 allowed sets include singles, pairs and triples across both seasons. Some faults prevent others from appearing until after repair.

A timed assessment allows 15 minutes of visible browser time. Pausing the simulation does not stop the assessment clock. The built-in coach uses recorded evidence and fault-specific prompts. It is unavailable during assessments. With a compatible locally installed browser LanguageModel, the learner can opt in to on-device coaching. No external model API is required.

The active job and up to 40 recent reports are saved in this browser's local storage when available. Reference runs are temporary. Clearing site data deletes local progress. Scoring is for practice and carries no certification.

## Testing

Run `npm test` for the engine tests, including all 359 combinations. Serve the repository at port 4173 with Playwright installed. Run `node tests/pro-calls.cjs` to exercise all 20 complaint selections on a controlled simulation clock. Run `node tests/pro.cjs` for the work order and reload test, `node tests/pro-rig.cjs` for the timed 3D service pad and `node tests/pro-controls.cjs` for audio, panels and thermostat. The controls and work order tests also support `WEBKIT=1`. Run `node tests/pro-fuse.cjs` for the fuse, isolated harness, repair and post-job retest in Chromium or WebKit. All five scripts accept a complete Pro URL as the first argument.
