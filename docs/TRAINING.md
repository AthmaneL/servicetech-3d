# ServiceTech 8 training center

The new Academy button opens training and field tools without replacing a residential work order. Active academy work, the latest worksheet, and one completion record per academy case use browser storage on this origin. The desktop and mobile builds share these records. No login, server database or remote language model is required. Download the worksheet as JSON before replacing it.

## Suggested first session

- In Pressure & temperature, use R-410A with 375 psig and a liquid temperature of 102°F. Interpolation on the bubble curve gives 111.68°F and 9.68°F subcooling. Suction uses the dew curve. Out-of-range entries do not produce a result. The main lab still represents an R-410A installation.
- In Parts explorer, select a system and filter the component list. Expand a card for its role, available terminals and related faults. Some components have no linked service calls.
- In Academy, try the heat pump reversing valve exercise. Choose a simulated matched system, compare readings and advance time. Record two different tests, isolate, choose the repair, restore power and verify operation. The compound blank thermostat call requires resolving both faults.
- For the interactive recovery exercise open residential call 1042. Log the manifold and airflow evidence and submit the diagnosis and repair. Match the virtual recovery and evacuation equipment, check the simulated pressure and vacuum holds and calculate the target installed mass from the fictional nameplate and line correction. Restart and verify temperature split and running pressures. The fixture handles hazardous operations automatically. Weight and hold checks are exercise values, not service instructions.

## Engineering scope

The browser modules under lab/core were adapted from the supplied ServiceTech TypeScript simulator, field worksheet, catalog, calculators and pressure tables. The tables identify CoolProp 8.2.0 as their generator. They were not independently regenerated. The imported tests were adapted for Node. Additional checks cover all nineteen repair paths, isolation and resets. The main lab uses the linear circuit solver for the effective Y feed and contactor load. The academy offers separate instrument-based models. Its heat pump and chamber use generic operating assumptions rather than equipment-specific ratings or 3D cabinet models.

The residential trainer groups virtual isolation checks. Academy requires separate disconnect, lock, tag, simulated voltage and stored-energy checks. The network solver represents ideal voltage sources and resistances, not complete AC phasor or motor models. Pressure tables improve conversion accuracy without turning the training model into a refrigerant mass balance. Simulated charge and pressure tests do not establish safe real-world settings. Only qualified personnel should work on real equipment using applicable rules and manufacturer procedures. No credential is issued.

### Recovery and charging
From Academy, choose Recovery & charging for a separate practice session. Pick a simulated split system, then tap the two named fittings for each hose. Repeat the paired taps when asked to disconnect. The service log records each action. Practice survives closing the dialog until the page reloads. The residential low-charge call saves its own bench progress after diagnosis. Older unfinished bench sessions restart at recovery.

The condenser photo and schematic instruments represent a fictional R-410A trainer. Dial movement is illustrative. Hose evacuation and recovery-machine self-purge are separate closed operations. Equipment isolation, cylinder checks, gas handling and transfer are simulated, with scripted readings. Do not use this as an equipment procedure.

## Academy 8

Open `mobile.html#academy` for the self-contained Academy. The modular desktop entry is `index.html#academy`. Both use local browser storage for the active Academy session and latest verified report per case. Reports can be downloaded as JSON. Existing completion counts are preserved. Older cases without reports need another verified attempt to create a detailed report.

Choose **Furnace ignition** for the flame-signal exercise. Run advances one simulated second per second. Next event advances to a sequence transition or flame change and pauses. At the first brief flame, select the simulated series adapter (µA) to observe the weak signal. Compare gas inlet, outlet and draft readings using Manometer. The burner image is generic and the flame timing, pressure and current values belong only to this training fixture. The speaker control inside a case enables its synthesized equipment sounds separately from the residential scene.

Each case needs two distinct diagnostic readings. The isolation proof does not count toward this total. Gas-pressure cases require a manometer reading, and electrical cases require a meter or clamp reading. Open the training disconnect, apply lock and tag, log the prompted line measurement and check stored energy. Choose a cause and repair, then restore and verify. In a furnace case, advance to heating with the blower running. Cascade exercises are paused. Their results and unfinished sessions stay in local storage and are excluded from Academy progress.

The supplied e96191f source bundle contained text only. The static app adapts the updated catalog, simulator, sound synthesis, ladder, manifold, library and regression tests. New generated burner and cascade machinery images and existing project images replace missing assets. The views are illustrations. The diagrams show logic and operating states, not installation schematics. Reference metadata and model-specific claims in the supplied library have not been independently verified. No server identity, database or cross-device sync is used.

Regenerate mobile.html with `node portable.cjs` using esbuild 0.25.12. Test with `npm test` and `npm run test:e2e` with the site served on port 4173. The browser suite includes the 16 active Academy repair paths.

## Visual sequence of operation

Open `mobile.html#sequence` or choose Academy → Sequence of operation. A gas furnace starts automatically. Select the operating condition to replay a failed draft check, failed igniter, poor flame signal or high-limit event. Select Split AC or Heat pump for outdoor and indoor operation. The speaker enables synthesized equipment sound. Pause holds the current operating state. The running motors keep turning until the corresponding command ends. Step buttons, the slider and the event names move between transitions.

The standalone furnace timeline samples the Academy control model in one-second increments with an abbreviated heating demand. The high-limit illustration interrupts heat and leaves the blower on. The cooling and defrost replays use representative stages and timings. The cutaway is a functional illustration of activity, not a wiring layout, pressure chart or charging guide. Flame current and timing are fixture values. The normal portrait video is a silent summary.

In a residential simulator job, **Sequence** replays the active call and offers a normal comparison. Only the current heating replay offers a sequence log entry. In an Academy job, **Cutaway** follows the same live state as the instruments. **Close-up** switches back to the photo. Use **Run** or **Next event** to advance a furnace call.
