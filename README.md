# ServiceTech 3D

Professional HVAC Interactive Training & Diagnostics

ServiceTech 3D is an independent educational platform for residential HVAC technicians\. It is designed around system sequence, real field measurements, safety awareness, and evidence\-based troubleshooting\.

## Core Systems

- Gas furnace
- Split\-system air conditioner
- Heat pump
- Mini\-split and multi\-zone mini\-split

## Product Vision

ServiceTech 3D will combine:

- Interactive equipment diagrams
- 3D component exploration
- Sequence\-of\-operation training
- Electrical path visualization
- Refrigerant flow visualization
- Technician measurement inputs
- Symptom\-driven troubleshooting
- AI\-assisted explanations
- Printable diagnostic reports
- Mobile\-first design
- Offline support

## Main Navigation

1. Home
2. Systems
3. Diagnostic Lab
4. Learn
5. Manufacturer Resources
6. Safety
7. About

## System Modules

### Gas Furnace

- Door interlock
- Transformer and low\-voltage fuse
- Thermostat heat call
- Inducer motor
- Pressure switch
- Igniter
- Gas valve
- Flame sensor
- High\-limit switch
- Rollout switches
- Blower motor
- Control board
- Condensate safeties

### Split\-System AC

- Thermostat cooling call
- Indoor blower
- Contactor
- Capacitor
- Compressor
- Condenser fan
- Evaporator airflow
- TXV or fixed\-orifice operation
- Superheat
- Subcooling
- Temperature split
- Static pressure
- Condensate drainage
- Freeze protection

### Heat Pump

- Heating and cooling modes
- Reversing valve
- O/B control
- Defrost board
- Outdoor coil sensor
- Auxiliary heat
- Emergency heat
- Compressor and fan operation
- Refrigerant flow direction
- Mode\-specific pressure interpretation

### Mini\-Split

- Single\-zone and multi\-zone systems
- Indoor\-to\-outdoor communication
- Terminal identification
- Thermistor testing
- Indoor fan operation
- EEV operation
- Refrigerant distribution
- One\-zone\-working and one\-zone\-failing logic
- Error\-code workflow
- Defrost behavior
- Drain and condensate faults

## Diagnostic Workflow

Every guided diagnostic should follow this order:

1. Identify the equipment
2. Select the operating mode
3. Select the symptom
4. Confirm safety conditions
5. Identify the last successful sequence step
6. Enter technician measurements
7. Compare the reading with the expected range
8. Rank likely causes
9. Recommend the next safest test
10. Explain what each possible result confirms
11. Generate a service summary

## AI Response Format

The AI assistant should answer in this structure:

1. What the readings indicate
2. Most likely causes
3. Next safest test
4. Expected reading
5. What the result would confirm
6. What not to replace yet
7. Safety warning

The AI must not guess blindly or recommend replacing a part without supporting evidence\.

## Website Structure

```text
servicetech-3d/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   └── app.js
├── pages/
│   ├── furnace.html
│   ├── split-ac.html
│   ├── heat-pump.html
│   ├── mini-split.html
│   ├── diagnostic.html
│   ├── learn.html
│   ├── resources.html
│   └── safety.html
├── data/
│   ├── furnace.json
│   ├── split-ac.json
│   ├── heat-pump.json
│   ├── mini-split.json
│   └── brands.json
├── images/
├── icons/
└── models/
```

## Development Phases

### Phase 1 — Foundation

- Premium homepage
- Mobile navigation
- Liability waiver
- Electronic acknowledgment
- Equipment selection
- Professional disclaimer
- Basic guided diagnostic form
- GitHub Pages deployment

### Phase 2 — Core Training

- Furnace module
- Split AC module
- Heat pump module
- Mini\-split module
- Sequence\-of\-operation pages
- Clickable component diagrams
- Measurement reference tables

### Phase 3 — Diagnostic Engine

- Symptom trees
- Technician inputs
- Rule\-based conclusions
- Evidence ranking
- Service report generation
- Saved local sessions

### Phase 4 — Advanced Visuals

- Three\.js 3D equipment
- Rotatable models
- Clickable components
- Animated electrical paths
- Animated refrigerant flow
- Pressure and temperature visualization

### Phase 5 — AI and Accounts

- Secure AI backend
- Photo and wiring\-diagram analysis
- Manufacturer\-specific document references
- Technician accounts
- Cloud\-saved diagnostic sessions
- Subscription or enterprise options

## Safety and Liability

The website must display a safety acknowledgment before use\.

ServiceTech 3D is an educational guide only\. It does not replace:

- Manufacturer instructions
- Licensing requirements
- Applicable codes
- Employer procedures
- Lockout/tagout
- Personal protective equipment
- Professional judgment

A licensed attorney should review the waiver and terms before a public commercial launch\.

## Trademark Disclaimer

This website is an independent educational resource\. All trademarks, product names, and company names are the property of their respective owners\. This site is not affiliated with or endorsed by any equipment manufacturer\.

## Brand Usage Rules

- Use manufacturer names only for factual identification\.
- Do not imply official endorsement\.
- Do not copy entire service manuals\.
- Do not reproduce protected diagrams without permission\.
- Build original diagrams, illustrations, animations, and 3D models\.
- Link to official public technical resources when appropriate\.

## Initial Design Direction

- Dark premium interface
- Mobile\-first layout
- Clear safety hierarchy
- Large technician\-friendly controls
- Minimal typing where possible
- Strong visual distinction between:
  - Power\-off tests
  - Live\-voltage tests
  - Refrigerant tests
  - Combustion tests
  - Qualified\-person\-only procedures

## Repository

Suggested repository name:

```text
servicetech-3d
```

Expected GitHub Pages URL:

```text
https://YOUR-USERNAME.github.io/servicetech-3d/
```
