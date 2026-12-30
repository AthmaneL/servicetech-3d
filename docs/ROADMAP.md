# Classroom and iOS release gates

## 1. Verified technical curriculum

Have an HVAC instructor or qualified subject-matter expert review every scenario, diagram, instrument reference, safety context, and explanation. Confirm that the progression and vocabulary suit the intended age group. Run observed classroom pilots; record where students misinterpret diagrams or get stuck.

For authentic commercial units, choose exact manufacturer models, voltage variants, refrigerants, and manual revisions. Obtain permission or appropriately licensed assets for service diagrams and 3D geometry. Maintain a source register linking every specification and fault condition to the relevant manual page. Do not relabel the current ST fixtures as real manufacturer equipment.

Expand scenarios only when each has a technically coherent set of conditions, a provable diagnosis, and a verification procedure. Add instructor exercises and an accessible text equivalent of any more complex 3D visualization.

## 2. Product hardening

Test on real iPhones, iPads, Chromebooks, and school networks, including VoiceOver and TalkBack, keyboard-only use, zoom, high contrast, interrupted connectivity, and unavailable browser storage. The current automated suite uses desktop Chromium and a mobile viewport; it does not establish native Safari support.

Audit accessibility against WCAG 2.2 AA with both automated tooling and assistive-technology users. Review text sizes, touch targets, contrast, diagrams, focus order, and long sessions. Provide local-data controls and a privacy policy appropriate to the actual hosting provider and deployment. Offline caching is best effort; browser storage is not a guaranteed backup.

If school accounts, cloud sync, or grading are introduced, design authentication, access control, retention, deletion, parent/school consent where applicable, and security testing before collecting student data. The pilot intentionally does not collect student identity.

## 3. App Store path

An installable web app is not an App Store submission. First establish a stable reviewed curriculum and test the web app in iOS Safari. Then choose a maintained native shell such as Capacitor or a native implementation based on offline, accessibility, and device needs.

A release needs an Apple Developer account, bundle identifier, signing and provisioning, native app icons and launch assets, an Xcode build on macOS, actual-device testing, TestFlight feedback, privacy disclosures, support and policy URLs, age rating, screenshots, and Apple review. Evaluate Apple's minimum-functionality requirements; simply wrapping a website may be insufficient. No Apple account, signing credentials, or store submission was created in this change.

## 4. Production operations

Keep a rollback path, dependency updates, regression tests, content review ownership, and a feedback process. Avoid claims of universal fault diagnosis. Record the exact software release and technical-content revision used by each class. Consider an external assessment before commercial school distribution.

## Refrigerant repair exercise · delivered in call 1042

The leak diagnosis now includes an assessed, simulated sequence covering recovery cylinder and machine connections, recovery verification, leak repair and leak testing, evacuation and vacuum decay checks, cylinder and scale setup, charging by fixture specification and a final operating check. The academy cases use separate, simplified repair actions.
