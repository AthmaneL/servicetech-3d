# ServiceTech · Field Simulator

The default app is now a hands-on HVAC electrical service bay: use a screwdriver to open the cabinet and isolate leads, configure a multimeter, place probes, test motor insulation with a megohmmeter, repair faults, and verify fan current. Three complete electrical exercises replace the earlier click-to-reveal interaction as the main experience.

See [the field simulator guide](docs/FIELD-SIMULATOR.md) for the workflow, instruments, testing and content boundaries. The earlier reference workshop remains available at `library.html`.

## Furnace troubleshooting

Choose **Open furnace simulator** in the service bay. The no-heat call starts with an open igniter. **New service call** cycles through draft proving and ignition control board faults. Learners observe startup and the fixture-specific flash code, inspect the photo-based cabinet, gather evidence with a virtual meter and startup handoff, and verify a full heating cycle after repair.

## Reference workshop (preserved)

An independent HVAC classroom pilot. Students inspect original representative equipment, take virtual instrument readings, collect evidence, and diagnose service calls. No accounts, analytics, or student names are collected by the app. Journal entries stay in browser storage; JSON export is available.

## What works

- Four representative equipment explorers: split AC, furnace, heat pump, and mini-split. Keyboard-accessible component inspection, cabinet separation, perspective rotation, and six-step operating sequences.
- Original conventional AC / heat-pump ladder schematics, and simplified furnace / ductless functional diagrams. These are teaching illustrations, not installation diagrams.
- Nine service calls: fan capacitor, restricted airflow, refrigerant loss evidence, flame proving, high-limit cycling, auxiliary heater, defrost sensor, room thermistor, and communication conductor.
- Simulated multimeter, capacitance, current, temperature, static pressure, and sensor readings with scenario references.
- Evidence-based scoring: a correct guess without the two required measurements does not complete the call. Completed attempts persist locally and export as JSON; service summaries can be printed.
- Superheat, subcooling, and cooling temperature-split calculators in Fahrenheit or Celsius. Saturation temperatures must be supplied from an appropriate refrigerant chart; no pressure-to-temperature inference is invented.
- Responsive layouts, keyboard controls, reduced-motion support, first-use training acknowledgment, and offline application assets after the first successful load.

## Run

Node 20+ and Python 3:

```sh
npm install
npm test
npm run serve
```

Open http://localhost:4173. No production build or runtime dependencies are required.

Browser regression testing (in another terminal while the server runs):

```sh
npx playwright install chromium
npm run test:e2e
```

For a system Chromium installation, set `CHROMIUM_PATH=/usr/bin/chromium` when running `npm run test:e2e`. The combined suites cover the three hands-on service jobs, probe dragging, physical instrument controls, and the preserved lab’s equipment, all nine calls, the evidence gate, duplicate prevention, persistence/export, calculators, offline reload, and mobile overflow. Screenshots are saved in `/tmp/servicetech-desktop.png` and `/tmp/servicetech-mobile.png`.

## Deploy

This is a static site compatible with GitHub Pages at `/servicetech-3d/`. All application paths are relative. The Pages workflow tests the engine and browser flows before deploying a staging directory containing only production assets. Repository Settings → Pages must use **GitHub Actions** as the source for that workflow to publish. An existing branch-based Pages configuration can continue serving `main` at the repository root without a build.

The service worker uses network-first reads with cached fallback. Increment its cache name when changing its asset list. Users with an already-open older version may need to close all app tabs and reopen for a newly installed worker to activate.

## Content boundary

ST model numbers, nominal ratings, thermistor curves, references, and readings are **original scenario fixtures**. They are not authenticated specifications for commercial units. Schematics omit installation-specific protection, wiring, and controls. Perspective cutaways are SVG illustrations, not CAD or photogrammetry models. Manufacturer links are pointers to official resources, not an integrated manual database. This release contains no AI diagnostic backend.

The app is suitable for supervised pilot evaluation, not a claim of certified curriculum, manufacturer approval, universal diagnostic accuracy, or App Store readiness. Physical equipment work needs qualified supervision and exact manufacturer instructions. See [release validation](docs/RELEASE.md) and [the path to classroom and iOS release](docs/ROADMAP.md).

## Layout

- `js/engine.js`: equipment, scenarios, scoring, and pure calculations
- `js/diagrams.js`: original interactive SVG cutaways and schematics
- `js/app.js`: interface, virtual readings, persistence, and export
- `css/style.css`: responsive workshop interface
- `tests/`: engine validation and Chromium workflow tests
- `sw.js`, `manifest.webmanifest`: offline app shell and install metadata

All trademarks belong to their owners. The app is independent of manufacturers.
