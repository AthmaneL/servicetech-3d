# Field Simulator v0.3

The new default experience is an interactive electrical service bay. The earlier four-system reference workshop remains available at `library.html`.

## The student does the work

1. Read the customer complaint and the qualified technician's handoff.
2. Pull and lock the virtual disconnect.
3. Select a screwdriver, remove four cover screws, and lift the cover.
4. Select a multimeter function and input jack. Drag both probes onto named terminals, select a lead then click a terminal, or use the large-button terminal picker.
5. Prove meter response at an independent 120 VAC source. Record line-to-line and both line-to-ground zero readings, then re-prove meter response.
6. Address retained capacitor charge using the virtual controlled-discharge tool and record zero VDC before disconnecting capacitor or motor connections.
7. Disconnect the relevant component with the screwdriver and make an isolated measurement.
8. Explain the diagnosis, choose a matching replacement, restore the leads and cover, and tighten all screws.
9. Remove the lock, restore power, and use the clamp meter through the single-conductor window to verify fan operation and current.
10. Close the call and export or print the service report.

## Three complete fault exercises

- **Stalled fan:** a 5 µF ±6% motor-run capacitor measures 1.10 µF. Replace with the fixture's specified 5 µF / 440 VAC part.
- **Silent outdoor unit:** a recorded command reaches the coil, but isolated coil resistance is OL. Replace with the specified 24 VAC coil / 2-pole contactor.
- **Trip after a storm:** winding resistance is finite, but an isolated 500 VDC winding-to-ground insulation test reads 0.38 MΩ against the fixture's >100 MΩ training baseline. Replace the specified fan motor.

The motor insulation tester has 250 / 500 / 1000 V settings. Only the fixture-specified 500 V is permitted for this exercise. A test requires a continuous 1.2-second hold and an automatic discharge interval. Moving probes, changing the equipment, recording a result during discharge, and applying test voltage to connected electronics or a capacitor are blocked.

## Guidance and questions

Guided mode shows the next action derived from equipment state. Challenge mode hides that guidance. The local field mentor explains the current setup and recognizes questions about instruments, readings, isolation, capacitors, coils, and insulation. It is explicitly a deterministic teaching aid, not a hosted AI or a general technical-answering service.

Six knowledge checks cover stored energy, winding versus insulation resistance, capacitor tolerance, meter proving, clamp placement, and input-jack selection.

## Implementation

- `js/bay-engine.js`: deterministic equipment state, instrument results, interlocks, diagnosis, completion and contextual explanations.
- `js/bay-art.js`: original editable vector cabinet, electrical components, test terminals, and schematic.
- `js/bay.js`: pointer and keyboard interactions, physical instrument controls, mentor, persistence and export.
- `css/bay.css`: full service-bay interface, mobile controls and reduced-motion behavior.
- `tests/bay.test.js`: state and measurement tests.
- `tests/bay-browser.cjs`: all three jobs from access through repair verification, actual pointer dragging, mobile connection picker, report export, saved-state recovery and offline reload.

## Boundaries

All equipment, instruments and readings are virtual. The cabinet is a detailed original SVG cutaway, not a manufacturer CAD model or a free-orbit WebGL model. Rotation is not offered; zoom is available. The original ladder diagram omits installation-specific protection and exact PSC winding topology.

The simulator intentionally blocks energizing an open service compartment. Pre-existing live source and command readings are imported as clearly identified qualified-technician handoff evidence. The student must make the isolated component measurements themselves.

Fixture ratings and the motor insulation baseline are scenario data, not universal service limits. The abbreviated virtual procedure is not a complete electrical-safety method. No physical equipment interaction or certification is implied.

Progress and the active equipment state are saved locally where browser storage is available. Reports can be exported as JSON. No accounts, cloud student records, generative AI backend, or hardware interfaces are included. Actual device, instructor, accessibility and curriculum reviews remain required before broad classroom distribution.
