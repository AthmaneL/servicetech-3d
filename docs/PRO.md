# ServiceTech Pro · residential field lab

[Run a service call](../pro.html?v=9.1) or [study a working furnace](../pro.html?v=9.1#heat). Synthesized equipment sound starts on first interaction. The speaker control shows its state and remembers mute. If the browser interrupts playback, tap Retry. The photo workspace runs without WebGL. Walk in 3D adds orbit, lateral movement and zoom in a utility room or outside at the condensing unit. Controls use touch or a mouse.

## Work a call

1. Open Job and ask the customer about the symptoms. Check the nameplate. Dispatch also offers healthy heating and cooling references that suspend a practice call. Use Next stage to pause the reference at a transition. Return with Back to my job.
2. Visit the thermostat, furnace and outdoor unit. Inspect the markers or use Service. Use Show cover and Inside view while running. To practice removal, show the cover and use virtual isolation before tapping the four bolts. Restore power & run keeps fully open views visible with guards and interlocks simulated. Partial covers are secured on restore. Use isolation for capacitance and resistance tests. During isolation or a 24 V fault the lab shows the room temperature and saved setpoint separately from the simulated control power status. The simulated instruments have access to test points through the inspection view.
3. Use Meter to fit the leads, set the dial and place probes. The A range opens a single-conductor clamp. Schematics links to test locations. Use the manifold sensor valves and line clamps for running readings. The separate R-410A calculator cannot submit evidence.
4. Log relevant observations. Readings may need airflow, a call for operation or 30 simulated seconds of continuous compressor operation. After each repair, take new measurements for remaining faults.
5. Open Job and choose Diagnose & repair. Explain your reasoning. The simulator checks recorded evidence and the selected cause. It saves your explanation without grading the writing.
6. Refrigerant circuit repairs open four guided stations. Tap pairs of fittings, move equipment, follow the recovery, hold and evacuation readings and enter charge by weight. The service pad includes a photo fallback. Transfer rates, pressures, recovery, isolation, decay and service times are illustrative. The virtual tools do not simulate collision physics, contamination or real fluid transport in hoses.
7. Restore power and verify performance after startup. Export the completed report for a copy outside this browser.

## Model and limits

Pro advances in one-second simulation steps with 1×, 3× or 10× playback. Healthy heating uses the existing furnace controller with draft proof, timed ignition, flame sensing and blower delays. The split AC uses a reduced-order model of airflow, coil approach temperatures, pressure equalization, frost, sensible load and building temperature. It uses the bundled CoolProp R-410A table for dew and bubble pressure. Equipment ratings, readings, thresholds, prices and the line correction belong to this fixture. The model is for training only. Follow manufacturer procedures and use qualified personnel for real equipment.

There are 12 cooling and 8 heating complaint selections. Random calls draw up to three faults, excluding simultaneous low charge, restriction and overcharge. The 359 allowed sets include singles, pairs and triples across both seasons. Some faults prevent others from appearing until after repair.

A timed assessment allows 15 minutes of visible browser time. Pausing the simulation does not stop the assessment clock. The built-in coach uses recorded evidence and fault-specific prompts. It is unavailable during assessments. With a compatible locally installed browser LanguageModel, the learner can opt in to on-device coaching. No external model API is required.

The active job and up to 40 recent reports are saved in this browser's local storage when available. Reference runs are temporary. Clearing site data deletes local progress. Scoring is for practice and carries no certification.

## Testing

Run `npm test` for the engine tests, including all 359 combinations. Serve the repository at port 4173 and run `node tests/pro.cjs` and `node tests/pro-rig.cjs` with Playwright installed. Use `node tests/pro-controls.cjs` for audio, panel and thermostat regression checks. The controls and Pro work order tests also support `WEBKIT=1`. All three scripts accept a complete Pro URL as the first argument.
