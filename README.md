# ServiceTech · Field Simulator

[Open ServiceTech Pro](pro.html?v=9.0) · [Watch furnace startup](pro.html?v=9.0#heat) · [Watch cooling](pro.html?v=9.0#cool) · [Choose a service call](pro.html?v=9.0#dispatch)

Pro pairs the manual instruments and movable 3D tools with a changing system, a customer interview and a work order. Start with the blower call or use Dispatch to select one to three concurrent faults. Read the [field lab notes](docs/PRO.md) for the model, controls and limitations.

## Classic lab

Open the [residential lab](index.html) on an HTTP server. Inspect a split AC and gas furnace in photographic views or interactive 3D, record readings, diagnose a fault, select a simulated repair and verify performance. Twelve practice calls and randomized 15-minute assessments share one installation model. The Field guide lists targets for the simulated fixture. Choose Service calls for the specialty workbenches.

See [residential training notes](docs/RESIDENTIAL.md) for the model, coach, scoring, verification requirements and limitations. To run the downloaded source package locally with Python 3.10 or later, run `python3 serve.py` and visit http://localhost:3000. Static hosting needs no Python runtime.

## Hands-on tools

Open the [manual multimeter](mobile.html#meter). Fit the black plug to COM and the red plug to V Ω µF. Turn the selector with a drag, arrow keys or a tap on the desired range. Drag the tips onto terminals, or tap a probe and then its terminal. A~ uses the clamp. Direct component shortcuts open with leads fitted. Quick pairs keeps the compact list of terminals.

Open the [3D service pad](mobile.html#tools3d). Drag the tank onto the scale, or use the placement button. Move tools by dragging, use Lift and Turn to adjust height and heading, and drag the floor to orbit. Show ports lets you tap a pair of fittings. Connected hoses follow their endpoints. Coupled tools move together. These are simulated transfers with guided steps, geometric hose curves and no collision or fluid solver. Photo mode remains available without WebGL 2.

## Training center

Watch the [interactive sequence of operation](mobile.html#sequence) or [22-second furnace cycle](lab/heating-cycle.mp4). On step 4 the inset magnifies the hot-surface igniter. Compare the normal cycle with **Igniter stays cold** or tap **Diagram** for the controls. Playback timing is accelerated. The Academy furnace uses the board timer.

Open the [outdoor unit](mobile.html#outdoor), [thermostat](mobile.html#thermostat), or [recovery and charging practice](mobile.html#recovery) directly. The wall disconnect spacing is a design choice for this simulated installation. The thermostat operates in the season of the current call. The simulated service pad uses prescribed connections and transfers.

Rebuild the portable page with `node portable.cjs` using esbuild 0.25.12. Regenerate the portrait clip with `node scripts/portrait.cjs` using Playwright Chromium and ffmpeg.

Use **Service calls** or open `mobile.html#residential` to search all 28 residential exercises by equipment, symptom or call number. Simulator jobs and Academy cases keep separate progress. In an Academy case, expand **Where should I test?** to select a suggested instrument and test points. Record each measurement yourself. The blind assessment stays separate.

Choose **Academy** for 16 additional instrument-based cases, a searchable 33-component explorer, nine refrigerant P–T tables, seven calculators and a manual worksheet. The academy and the residential work order keep separate progress. See [training center notes](docs/TRAINING.md).

## Control circuit and electrical bay

The [control circuit workbench](controls.html) connects a thermostat and furnace board. New call cycles through an open R wire, open fuse, resistive board feed and missing secondary supply. Record measurements, select a diagnosis, simulate repair and verify W–C under demand to download a service report.

The equivalent circuit assumes an intact common, negligible standby current, a 150 Ω relay load, a 20 VAC pickup threshold and a 100 Ω series fault. These are teaching assumptions, not manufacturer specifications. Control demand does not verify heat delivery.

The electrical bay at electrical.html is a hands-on HVAC service bay: use a screwdriver to open the cabinet and isolate leads, configure a multimeter, place probes, test motor insulation with a megohmmeter, repair faults, and verify fan current. Three complete electrical exercises replace the earlier click-to-reveal interaction.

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

For a system Chromium installation, set `CHROMIUM_PATH=/usr/bin/chromium` when running `npm run test:e2e`. The residential suite exercises twelve complete repairs, safety gating, reports, persistence, assessment expiry and both offline 3D views. The other suites cover the three hands-on service jobs, probe dragging, physical instrument controls, and the preserved lab’s equipment, all nine calls, the evidence gate, duplicate prevention, persistence/export, calculators, offline reload, and mobile overflow. Screenshots are saved in `/tmp/servicetech-desktop.png` and `/tmp/servicetech-mobile.png`.

## Deploy

This is a static site compatible with GitHub Pages at `/servicetech-3d/`. All application paths are relative. The Pages workflow tests the engine and browser flows before deploying a staging directory containing only production assets. Repository Settings → Pages must use **GitHub Actions** as the source for that workflow to publish. An existing branch-based Pages configuration can continue serving `main` at the repository root without a build.

The service worker uses network-first reads with cached fallback. Increment its cache name when changing its asset list. Users with an already-open older version may need to close all app tabs and reopen for a newly installed worker to activate.

## Content boundary

ST model numbers, nominal ratings, thermistor curves, references, and readings are **original scenario fixtures**. They are not authenticated specifications for commercial units. Schematics omit installation-specific protection, wiring, and controls. The 3D assemblies are procedural training models. The library cutaways are SVG illustrations. Manufacturer links are pointers to official resources, not an integrated manual database. This release contains no AI diagnostic backend.

The app is suitable for supervised pilot evaluation, not a claim of certified curriculum, manufacturer approval, universal diagnostic accuracy, or App Store readiness. Physical equipment work needs qualified supervision and exact manufacturer instructions. See [release validation](docs/RELEASE.md) and [the path to classroom and iOS release](docs/ROADMAP.md).

## Layout

- `lab/plant.js` provides residential fixture equations, tests and evidence rules.
- `lab/model.js` builds interactive Three.js equipment.
- `lab/main.js`, `lab/tools.js` and `lab/style.css` implement the residential UI.
- `lab/coach.js` handles local evidence review and optional browser language model feedback.
- `lab/vendor/` contains the libraries, fonts and their licenses.

- `js/engine.js`: equipment, scenarios, scoring, and pure calculations
- `js/diagrams.js`: original interactive SVG cutaways and schematics
- `js/app.js`: interface, virtual readings, persistence, and export
- `css/style.css`: responsive workshop interface
- `tests/`: engine validation and Chromium workflow tests
- `sw.js`, `manifest.webmanifest`: offline app shell and install metadata

All trademarks belong to their owners. The app is independent of manufacturers.

## Mobile launch

`mobile.html` bundles the full lab, instruments, 3D code, images and fonts into a single page. It starts with a separate active work order to avoid inheriting a powered-off or faulted session. It shares completed reports with the main lab on the same origin. The specialty workbench links still open their respective pages. After changing the lab, regenerate and commit the page using Node with esbuild 0.25.12 installed and `node portable.cjs`. The mobile launch does not require a service worker.
