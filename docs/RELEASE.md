# v0.2 classroom pilot validation

## Locally verified

- JavaScript syntax for interface, diagram, and worker modules.
- Scenario integrity: four equipment types, nine unique calls, valid choices, two traceable evidence readings per call, and descriptions for every inspectable component.
- Scoring: guessed diagnoses cannot complete a call; repeated readings do not inflate scores; wrong diagnoses remain incomplete.
- Calculation checks: Fahrenheit and Celsius differences, negative values, invalid and non-finite inputs.
- Headless Chromium: all equipment diagrams, all nine completed calls, evidence gate, repeat-submit protection, journal persistence/export, both calculators, temperature-scale reset, offline reload, and five mobile page layouts without horizontal overflow.
- Desktop and phone-viewport screenshot inspection; no runtime errors in the tested flow.

## Known limits

No manufacturer manuals or equipment CAD assets have been independently authenticated. All ST fixtures are representative. No physical equipment, actual refrigerant, electrical load, native iOS package, screen reader, or actual school deployment was tested. Browser emulation is not a substitute for device testing. Local progress can be removed by browser data clearing; exported journals are the available backup.

Production publication must be verified separately by checking the GitHub Pages workflow and public URL; local tests do not establish a successful remote deployment. GitHub may require repository Pages configuration changes before a new Actions workflow is allowed to deploy.

## Publication result

Publishing was attempted through the connected GitHub integration. GitHub returned HTTP 403 `Resource not accessible by integration` for Git tree creation (both with and without workflow files) and branch creation. No remote branch or deployed application was changed. Account-level repository permissions reported push access, but that did not establish write access for the integration. The prepared source is packaged in `servicetech-3d-release.zip`. The integration needs repository Contents write permission; committing workflow files may additionally require Workflows write permission.
