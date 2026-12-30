# ServiceTech 7 training center

The new Academy button opens training and field tools without replacing a residential work order. Active academy work, the latest worksheet, and one completion record per academy case use browser storage on this origin. The desktop and mobile builds share these records. No login, server database or remote language model is required. Download the worksheet as JSON before replacing it.

## Suggested first session

- In Pressure & temperature, use R-410A with 375 psig and a liquid temperature of 102°F. Interpolation on the bubble curve gives 111.68°F and 9.68°F subcooling. Suction uses the dew curve. Out-of-range entries do not produce a result. The main lab still represents an R-410A installation.
- In Parts explorer, select a system and filter the component list. Expand a card for its role, available terminals and related faults. Some components have no linked service calls.
- In Academy, try the heat pump reversing valve exercise. Choose a simulated matched system, compare readings and advance time. Record two different tests, isolate, choose the repair, restore power and verify operation. The cascade chamber may require several simulated minutes to pull down. The compound blank thermostat call requires resolving both faults.
- For the interactive recovery exercise open residential call 1042. Log the manifold and airflow evidence and submit the diagnosis and repair. Match the virtual recovery and evacuation equipment, check the simulated pressure and vacuum holds and calculate the target installed mass from the fictional nameplate and line correction. Restart and verify temperature split and running pressures. The fixture handles hazardous operations automatically. Weight and hold checks are exercise values, not service instructions.

## Engineering scope

The browser modules under lab/core were adapted from the supplied ServiceTech TypeScript simulator, field worksheet, catalog, calculators and pressure tables. The tables identify CoolProp 8.2.0 as their generator. They were not independently regenerated. The imported tests were adapted for Node. Additional checks cover all fourteen repair paths, isolation and resets. The main lab uses the linear circuit solver for the effective Y feed and contactor load. The academy offers separate instrument-based models. Its heat pump and chamber use generic operating assumptions rather than equipment-specific ratings or 3D cabinet models.

The simulator treats a disconnect as full virtual isolation including stored-energy checks. The network solver represents ideal voltage sources and resistances, not complete AC phasor or motor models. Pressure tables improve conversion accuracy without turning the training model into a refrigerant mass balance. Simulated charge and pressure tests do not establish safe real-world settings. Only qualified personnel should work on real equipment using applicable rules and manufacturer procedures. No credential is issued.

### Recovery and charging
From Academy, choose Recovery & charging for a separate practice session. Pick a simulated split system, then tap the two named fittings for each hose. Repeat the paired taps when asked to disconnect. The service log records each action. Practice survives closing the dialog until the page reloads. The residential low-charge call saves its own bench progress after diagnosis. Older unfinished bench sessions restart at recovery.

The condenser photo and schematic instruments represent a fictional R-410A trainer. Dial movement is illustrative. Hose evacuation and recovery-machine self-purge are separate closed operations. Equipment isolation, cylinder checks, gas handling and transfer are simulated, with scripted readings. Do not use this as an equipment procedure.
