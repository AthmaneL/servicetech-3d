export const equipment = [
  {
    id: "split-3t",
    kind: "split",
    name: "Generic 3-ton split-system air conditioner",
    category: "Residential split system",
    refrigerant: "R-410A",
    profileLabel: "Generic simulation inspired by a residential split system. Training refrigerant defaults to R-410A and can be set to R-22, R-454B, or R-32. Not a manufacturer replica.",
    unverified: [
      "No manufacturer charging chart is attached. Superheat and subcooling are interpreted with general engineering guidance only.",
      "Terminal names R, C, Y, G, L1, L2, C, HERM, and FAN are the common residential convention used by this simulator, not a verified wiring diagram for a specific model."
    ],
    panels: [
      { id: "elec-panel", label: "Condenser electrical panel" },
      { id: "tstat-face", label: "Thermostat faceplate" },
      { id: "ah-panel", label: "Air-handler blower door" }
    ],
    terminals: [
      { id: "L1", label: "L1", group: "Line" },
      { id: "L2", label: "L2", group: "Line" },
      { id: "T1", label: "T1", group: "Contactor" },
      { id: "T2", label: "T2", group: "Contactor" },
      { id: "R", label: "R", group: "Thermostat" },
      { id: "C", label: "C", group: "Thermostat" },
      { id: "Y", label: "Y", group: "Thermostat" },
      { id: "G", label: "G", group: "Thermostat" },
      { id: "A1", label: "A1", group: "Contactor" },
      { id: "A2", label: "A2", group: "Contactor" },
      { id: "CAP-C", label: "Cap C", group: "Capacitor" },
      { id: "HERM", label: "HERM", group: "Capacitor" },
      { id: "FAN", label: "FAN", group: "Capacitor" },
      { id: "COMP-C", label: "Comp C", group: "Compressor" },
      { id: "COMP-R", label: "Comp R", group: "Compressor" },
      { id: "COMP-S", label: "Comp S", group: "Compressor" }
    ],
    conductors: [
      { id: "comp-common", label: "Compressor common" },
      { id: "fan-lead", label: "Condenser fan lead" },
      { id: "both-legs", label: "Both line legs together" }
    ],
    components: [
      { id: "disconnect", name: "Disconnect", category: "electrical", summary: "Line-voltage disconnect for the outdoor unit.", terminals: ["L1", "L2"] },
      { id: "contactor", name: "Contactor", category: "electrical", summary: "Closes the compressor and fan circuit when the 24 V coil is energized.", terminals: ["L1", "L2", "T1", "T2", "A1", "A2"] },
      { id: "capacitor", name: "Dual run capacitor", category: "electrical", summary: "Generic 45/5 \xB5F dual run capacitor used by this simulation.", terminals: ["CAP-C", "HERM", "FAN"] },
      { id: "compressor", name: "Scroll compressor", category: "refrigeration", summary: "Single-stage compressor. Windings are checked only after safe isolation.", terminals: ["COMP-C", "COMP-R", "COMP-S"] },
      { id: "cond-fan", name: "Condenser fan", category: "mechanical", summary: "Rejects heat from the condenser coil.", terminals: ["FAN"] },
      { id: "cond-coil", name: "Condenser coil", category: "refrigeration", summary: "Outdoor heat exchanger.", terminals: [] },
      { id: "txv", name: "TXV", category: "refrigeration", summary: "Meters refrigerant to hold evaporator superheat.", terminals: [] },
      { id: "evaporator", name: "Evaporator coil", category: "refrigeration", summary: "Indoor coil. Airflow and charge both change its behavior.", terminals: [] },
      { id: "filter", name: "Air filter", category: "airflow", summary: "Return-air filter. Restriction lowers indoor airflow.", terminals: [] },
      { id: "blower", name: "Indoor blower", category: "mechanical", summary: "Moves indoor air across the evaporator.", terminals: ["G", "C"] },
      { id: "thermostat", name: "Thermostat", category: "controls", summary: "Calls for cooling on Y and indoor fan on G.", terminals: ["R", "C", "Y", "G"] },
      { id: "transformer", name: "Control transformer", category: "electrical", summary: "Steps line voltage down to the 24 V control circuit.", terminals: ["R", "C"] },
      { id: "suction-port", name: "Suction service port", category: "refrigeration", summary: "Low-side gauge connection.", terminals: [] },
      { id: "liquid-port", name: "Liquid service port", category: "refrigeration", summary: "High-side liquid gauge connection.", terminals: [] }
    ]
  },
  {
    id: "furnace-80",
    kind: "furnace",
    name: "Generic 80% AFUE gas furnace",
    category: "Residential gas furnace",
    refrigerant: null,
    profileLabel: "Generic simulation of an 80% induced-draft furnace. Sequence timing is plausible training timing, not a manufacturer specification.",
    unverified: [
      "Ignition timing, retry count, and lockout behavior are plausible training values, not a verified control-board specification.",
      "Gas pressures of 7.0 in. WC inlet and 3.5 in. WC outlet are typical natural-gas training values, not a manufacturer specification.",
      "Do not treat the terminal labels as a manufacturer wiring diagram."
    ],
    panels: [
      { id: "furnace-door", label: "Furnace burner door" },
      { id: "blower-door", label: "Blower door" },
      { id: "tstat-face", label: "Thermostat faceplate" }
    ],
    terminals: [
      { id: "L1", label: "L1", group: "Line" },
      { id: "L2", label: "Neutral", group: "Line" },
      { id: "R", label: "R", group: "Thermostat" },
      { id: "C", label: "C", group: "Thermostat" },
      { id: "W", label: "W", group: "Thermostat" },
      { id: "G", label: "G", group: "Thermostat" },
      { id: "Y", label: "Y", group: "Thermostat" },
      { id: "SEC", label: "XFMR sec", group: "Transformer" },
      { id: "FUSE-IN", label: "Fuse in", group: "Board" },
      { id: "FUSE-OUT", label: "Fuse out", group: "Board" },
      { id: "IND", label: "Inducer", group: "Board" },
      { id: "PS", label: "Pressure switch", group: "Safety" },
      { id: "IGN", label: "Igniter", group: "Board" },
      { id: "GV", label: "Gas valve", group: "Board" },
      { id: "FS", label: "Flame sensor", group: "Flame" },
      { id: "FS-GND", label: "Flame ground", group: "Flame" }
    ],
    conductors: [
      { id: "inducer-lead", label: "Inducer motor lead" },
      { id: "blower-lead", label: "Blower motor lead" }
    ],
    components: [
      { id: "transformer", name: "Control transformer", category: "electrical", summary: "Supplies the 24 V control circuit.", terminals: ["SEC", "C"] },
      { id: "fuse", name: "Control fuse", category: "electrical", summary: "Generic 3 A control fuse used by this simulation.", terminals: ["FUSE-IN", "FUSE-OUT"] },
      { id: "board", name: "Control board", category: "controls", summary: "Runs the heating sequence after safeties prove.", terminals: ["R", "W", "C"] },
      { id: "inducer", name: "Inducer motor", category: "mechanical", summary: "Establishes draft before ignition.", terminals: ["IND"] },
      { id: "pressure-switch", name: "Pressure switch", category: "controls", summary: "Proves inducer draft.", terminals: ["PS"] },
      { id: "igniter", name: "Hot-surface igniter", category: "heating", summary: "Ignites the burners after the trial delay.", terminals: ["IGN"] },
      { id: "burners", name: "Inshot burners", category: "heating", summary: "Four horizontal burners on a manifold, firing into the heat-exchanger openings.", terminals: [] },
      { id: "gas-valve", name: "Gas valve", category: "heating", summary: "Opens only after the ignition sequence allows it.", terminals: ["GV"] },
      { id: "flame-sensor", name: "Flame sensor", category: "heating", summary: "Proves flame. Contamination can drop the flame signal. FS and FS-GND are training labels for the series microamp test.", terminals: ["FS", "FS-GND"] },
      { id: "blower", name: "Indoor blower", category: "mechanical", summary: "Starts after the heat-on delay.", terminals: [] },
      { id: "thermostat", name: "Thermostat", category: "controls", summary: "A blank display means the control circuit is not powered.", terminals: ["R", "C", "W"] }
    ]
  },
  {
    id: "hp-3t",
    kind: "heatpump",
    name: "Generic 3-ton heat pump",
    category: "Residential heat pump",
    refrigerant: "R-410A",
    profileLabel: "Generic heat-pump simulation. Training refrigerant defaults to R-410A and can be set to R-22, R-454B, or R-32. Reversing-valve logic is the common O-energized-in-cooling convention and is labeled as such.",
    unverified: [
      "O/B reversing-valve convention varies by manufacturer. This simulator energizes O in cooling and labels that assumption.",
      "Defrost timing is a training model, not a verified board specification."
    ],
    panels: [
      { id: "elec-panel", label: "Outdoor electrical panel" },
      { id: "tstat-face", label: "Thermostat faceplate" }
    ],
    terminals: [
      { id: "L1", label: "L1", group: "Line" },
      { id: "L2", label: "L2", group: "Line" },
      { id: "R", label: "R", group: "Thermostat" },
      { id: "C", label: "C", group: "Thermostat" },
      { id: "Y", label: "Y", group: "Thermostat" },
      { id: "O", label: "O", group: "Thermostat" },
      { id: "W", label: "W", group: "Aux heat" },
      { id: "RV", label: "RV coil", group: "Reversing valve" },
      { id: "CAP-C", label: "Cap C", group: "Capacitor" },
      { id: "HERM", label: "HERM", group: "Capacitor" }
    ],
    conductors: [
      { id: "comp-common", label: "Compressor common" },
      { id: "fan-lead", label: "Outdoor fan lead" }
    ],
    components: [
      { id: "compressor", name: "Heat-pump compressor", category: "refrigeration", summary: "Runs in heating and cooling.", terminals: ["HERM"] },
      { id: "reversing-valve", name: "Reversing valve", category: "refrigeration", summary: "Directs refrigerant for heating or cooling. This profile energizes the valve in cooling.", terminals: ["RV", "O"] },
      { id: "defrost-sensor", name: "Defrost sensor", category: "controls", summary: "Outdoor coil sensor used by the training defrost logic.", terminals: [] },
      { id: "outdoor-fan", name: "Outdoor fan", category: "mechanical", summary: "Stops during the training defrost cycle.", terminals: [] },
      { id: "aux-heat", name: "Auxiliary heat", category: "heating", summary: "Electric heat that can run during defrost.", terminals: ["W"] },
      { id: "contactor", name: "Contactor", category: "electrical", summary: "Powers the compressor when Y is calling.", terminals: ["Y", "C"] },
      { id: "capacitor", name: "Run capacitor", category: "electrical", summary: "Compressor run capacitor.", terminals: ["CAP-C", "HERM"] },
      { id: "thermostat", name: "Heat-pump thermostat", category: "controls", summary: "Calls Y with O in cooling, and Y without O in heating.", terminals: ["R", "C", "Y", "O", "W"] }
    ]
  },
  {
    id: "cascade-chamber",
    kind: "cascade",
    name: "Generic cascade environmental chamber",
    category: "Environmental test chamber",
    refrigerant: "R-404A or R-449A / R-508B",
    profileLabel: "Generic cascade chamber for training. It is not an ESPEC ENL133-CNA, and that model number was not found in public ESPEC catalogs. Verified nearby ESPEC specifications are in the documentation library and are not copied onto this simulator as if they were its nameplate.",
    unverified: [
      "ENL133-CNA was not found on ESPEC North America product pages. Closest public matches are ENL112-CNA (20 to 150\xB0C damp heat, not a -70\xB0C chamber) and ENX133-15NW (-70 to 150\xB0C, 133 cu ft).",
      "High-stage R-404A or R-449A with low-stage R-508B is a published cascade pairing used as a training assumption for this generic chamber, not a verified charge for any specific serial number.",
      "No wiring diagram, terminal assignment, pressure limit, fault-code map, or replacement part number is claimed for this chamber.",
      "Pull-down rate, heater current, and stage pressures are simulation values."
    ],
    panels: [
      { id: "machinery", label: "Machinery compartment panel" },
      { id: "electrical", label: "Electrical enclosure" }
    ],
    terminals: [
      { id: "L1", label: "L1", group: "Supply" },
      { id: "L2", label: "L2", group: "Supply" },
      { id: "SSR-IN+", label: "SSR in +", group: "Heater control" },
      { id: "SSR-IN-", label: "SSR in \u2212", group: "Heater control" },
      { id: "HTR", label: "Heater", group: "Heater" },
      { id: "HS-RUN", label: "High stage", group: "Compressors" },
      { id: "LS-RUN", label: "Low stage", group: "Compressors" }
    ],
    conductors: [
      { id: "heater-lead", label: "Heater conductor" },
      { id: "hs-lead", label: "High-stage compressor lead" },
      { id: "ls-lead", label: "Low-stage compressor lead" }
    ],
    components: [
      { id: "controller", name: "Chamber controller", category: "controls", summary: "Training controller for setpoint and chamber temperature. This machinery photo shows the terminal block only. No manufacturer screen map is claimed.", terminals: [] },
      { id: "high-stage", name: "High-stage compressor", category: "refrigeration", summary: "Cools the cascade heat exchanger. Training high-stage refrigerant is selectable: R-404A or R-449A.", terminals: ["HS-RUN"] },
      { id: "low-stage", name: "Low-stage compressor", category: "refrigeration", summary: "Cools the chamber evaporator. Training refrigerant: R-508B. Starts only after the high stage has pulled the cascade down.", terminals: ["LS-RUN"] },
      { id: "cascade-hx", name: "Cascade heat exchanger", category: "refrigeration", summary: "Condenses the low stage against the high-stage evaporator.", terminals: [] },
      { id: "heater", name: "Air heater", category: "heating", summary: "Can fight cooling if it stays energized when heat output is off.", terminals: ["HTR"] },
      { id: "ssr", name: "Heater SSR", category: "electrical", summary: "Switches heater power from the controller output. A shorted output can pass current with the input off.", terminals: ["SSR-IN+", "SSR-IN-"] },
      { id: "evaporator", name: "Chamber evaporator", category: "refrigeration", summary: "Low-stage evaporator in the air stream.", terminals: [] }
    ]
  }
];
export const faults = [
  { id: "low_charge", equipmentId: "split-3t", componentId: "compressor", name: "Low refrigerant charge", repairId: "recover-charge", repairLabel: "Recover, repair the leak path used by this scenario, and restore the training charge", requiresPowerOff: false, rootCause: "Low refrigerant charge" },
  { id: "dirty_condenser", equipmentId: "split-3t", componentId: "cond-coil", name: "Dirty condenser coil", repairId: "clean-condenser", repairLabel: "Clean the condenser coil", requiresPowerOff: true, rootCause: "Dirty condenser coil" },
  { id: "restricted_filter", equipmentId: "split-3t", componentId: "filter", name: "Restricted air filter", repairId: "replace-filter", repairLabel: "Replace the restricted filter", requiresPowerOff: false, rootCause: "Restricted return-air filter" },
  { id: "failed_cap", equipmentId: "split-3t", componentId: "capacitor", name: "Failed compressor run capacitor", repairId: "replace-capacitor", repairLabel: "Replace the dual run capacitor after isolation and discharge", requiresPowerOff: true, rootCause: "Failed compressor section of the run capacitor" },
  { id: "locked_rotor", equipmentId: "split-3t", componentId: "compressor", name: "Locked compressor rotor", repairId: "replace-compressor", repairLabel: "Replace the compressor after isolation", requiresPowerOff: true, rootCause: "Locked compressor rotor" },
  { id: "contactor_coil_open", equipmentId: "split-3t", componentId: "contactor", name: "Open contactor coil", repairId: "replace-contactor", repairLabel: "Replace the contactor", requiresPowerOff: true, rootCause: "Open contactor coil" },
  { id: "open_y", equipmentId: "split-3t", componentId: "thermostat", name: "Open Y conductor", repairId: "repair-y", repairLabel: "Repair the open Y conductor", requiresPowerOff: true, rootCause: "Open thermostat Y conductor" },
  { id: "condenser_fan_fail", equipmentId: "split-3t", componentId: "cond-fan", name: "Failed condenser fan motor", repairId: "replace-cond-fan", repairLabel: "Replace the condenser fan motor", requiresPowerOff: true, rootCause: "Failed condenser fan motor" },
  { id: "txv_underfeed", equipmentId: "split-3t", componentId: "txv", name: "TXV underfeeding", repairId: "replace-txv", repairLabel: "Correct the TXV underfeed", requiresPowerOff: false, rootCause: "TXV underfeeding" },
  { id: "open_fuse", equipmentId: "furnace-80", componentId: "fuse", name: "Open control fuse", repairId: "replace-fuse", repairLabel: "Replace the control fuse with the same training rating", requiresPowerOff: true, rootCause: "Open control fuse" },
  { id: "shorted_tstat_cable", equipmentId: "furnace-80", componentId: "thermostat", name: "Shorted thermostat cable", repairId: "repair-cable", repairLabel: "Repair the damaged thermostat cable", requiresPowerOff: true, rootCause: "Damaged thermostat cable that opened the control fuse" },
  { id: "failed_transformer", equipmentId: "furnace-80", componentId: "transformer", name: "Failed control transformer", repairId: "replace-transformer", repairLabel: "Replace the control transformer", requiresPowerOff: true, rootCause: "Failed control transformer" },
  { id: "open_igniter", equipmentId: "furnace-80", componentId: "igniter", name: "Open igniter", repairId: "replace-igniter", repairLabel: "Replace the igniter", requiresPowerOff: true, rootCause: "Open hot-surface igniter" },
  { id: "pressure_switch_open", equipmentId: "furnace-80", componentId: "pressure-switch", name: "Pressure switch stuck open", repairId: "clear-draft", repairLabel: "Restore draft proving on the pressure switch", requiresPowerOff: true, rootCause: "Pressure switch not proving draft" },
  { id: "dirty_flame_sensor", equipmentId: "furnace-80", componentId: "flame-sensor", name: "Contaminated flame sensor", repairId: "clean-flame-sensor", repairLabel: "Clean the flame sensor", requiresPowerOff: true, rootCause: "Contaminated flame sensor" },
  { id: "failed_inducer", equipmentId: "furnace-80", componentId: "inducer", name: "Failed inducer motor", repairId: "replace-inducer", repairLabel: "Replace the inducer motor", requiresPowerOff: true, rootCause: "Failed inducer motor" },
  { id: "low_inlet_pressure", equipmentId: "furnace-80", componentId: "gas-valve", name: "Low gas inlet pressure", repairId: "restore-inlet", repairLabel: "Restore the training inlet pressure", requiresPowerOff: false, rootCause: "Low gas inlet pressure" },
  { id: "low_outlet_pressure", equipmentId: "furnace-80", componentId: "gas-valve", name: "Misadjusted gas outlet pressure", repairId: "adjust-outlet", repairLabel: "Set the training outlet pressure", requiresPowerOff: false, rootCause: "Misadjusted gas outlet pressure" },
  { id: "rv_stuck", equipmentId: "hp-3t", componentId: "reversing-valve", name: "Reversing valve stuck in heating", repairId: "replace-rv", repairLabel: "Correct the reversing valve so it shifts on a cooling call", requiresPowerOff: true, rootCause: "Reversing valve stuck in the heating position" },
  { id: "defrost_sensor", equipmentId: "hp-3t", componentId: "defrost-sensor", name: "Open defrost sensor", repairId: "replace-defrost-sensor", repairLabel: "Replace the defrost sensor", requiresPowerOff: true, rootCause: "Open defrost sensor" },
  { id: "hp_fan_fail", equipmentId: "hp-3t", componentId: "outdoor-fan", name: "Failed outdoor fan", repairId: "replace-hp-fan", repairLabel: "Replace the outdoor fan motor", requiresPowerOff: true, rootCause: "Failed outdoor fan motor" },
  { id: "hp_low_charge", equipmentId: "hp-3t", componentId: "compressor", name: "Low refrigerant charge", repairId: "hp-charge", repairLabel: "Restore the training charge after the leak path is corrected", requiresPowerOff: false, rootCause: "Low refrigerant charge" },
  { id: "stuck_defrost", equipmentId: "hp-3t", componentId: "defrost-sensor", name: "Defrost will not terminate", repairId: "clear-defrost", repairLabel: "Restore defrost termination", requiresPowerOff: true, rootCause: "Defrost cycle will not terminate" },
  { id: "ssr_shorted", equipmentId: "cascade-chamber", componentId: "ssr", name: "Heater SSR output shorted", repairId: "replace-ssr", repairLabel: "Replace the heater SSR after isolation", requiresPowerOff: true, rootCause: "Heater SSR output failed shorted" },
  { id: "low_stage_undercharge", equipmentId: "cascade-chamber", componentId: "low-stage", name: "Low-stage refrigerant shortage", repairId: "charge-low-stage", repairLabel: "Restore the low-stage training charge", requiresPowerOff: false, rootCause: "Low-stage refrigerant shortage" },
  { id: "high_stage_capacity", equipmentId: "cascade-chamber", componentId: "high-stage", name: "High-stage capacity loss", repairId: "restore-high-stage", repairLabel: "Restore high-stage capacity", requiresPowerOff: true, rootCause: "High-stage cooling capacity loss" },
  { id: "cascade_hx_fouled", equipmentId: "cascade-chamber", componentId: "cascade-hx", name: "Cascade heat-exchanger degradation", repairId: "clean-cascade-hx", repairLabel: "Restore cascade heat-exchanger performance", requiresPowerOff: true, rootCause: "Cascade heat exchanger not transferring heat" },
  { id: "heater_open", equipmentId: "cascade-chamber", componentId: "heater", name: "Open heater", repairId: "replace-heater", repairLabel: "Replace the open heater", requiresPowerOff: true, rootCause: "Open heater element" }
];
export const serviceCalls = [
  {
    id: "SC-000124",
    equipmentId: "split-3t",
    title: "AC runs, house does not cool",
    complaint: "AC runs continuously, but the house does not cool.",
    difficulty: "intermediate",
    faultIds: ["low_charge"],
    outdoorF: 95,
    indoorF: 82,
    setpointF: 72,
    mode: "cool",
    refrigerant: "R-410A",
    conditions: ["Outdoor temperature 95\xB0F", "Indoor temperature 82\xB0F", "Thermostat setpoint 72\xB0F", "Residential split-system air conditioner", "Training refrigerant R-410A"]
  },
  {
    id: "SC-000125",
    equipmentId: "split-3t",
    title: "Compressor hums, does not start",
    complaint: "The outdoor unit hums and the fan may run, but the compressor does not start.",
    difficulty: "intermediate",
    faultIds: ["failed_cap"],
    outdoorF: 92,
    indoorF: 80,
    setpointF: 74,
    mode: "cool",
    conditions: ["Outdoor temperature 92\xB0F", "Indoor temperature 80\xB0F"]
  },
  {
    id: "SC-000126",
    equipmentId: "split-3t",
    title: "Weak cooling, coil icing",
    complaint: "Airflow from the vents is weak and the house is slow to cool.",
    difficulty: "beginner",
    faultIds: ["restricted_filter"],
    outdoorF: 90,
    indoorF: 78,
    setpointF: 73,
    mode: "cool",
    conditions: ["Outdoor temperature 90\xB0F", "Indoor temperature 78\xB0F"]
  },
  {
    id: "SC-000127",
    equipmentId: "split-3t",
    title: "High head, poor cooling",
    complaint: "The condenser is running and the air is only slightly cool.",
    difficulty: "intermediate",
    faultIds: ["dirty_condenser"],
    outdoorF: 98,
    indoorF: 81,
    setpointF: 72,
    mode: "cool",
    conditions: ["Outdoor temperature 98\xB0F"]
  },
  {
    id: "SC-000129",
    equipmentId: "split-3t",
    title: "Compressor hums and stays locked",
    complaint: "The outdoor fan runs, the compressor hums, and the compressor does not start.",
    difficulty: "intermediate",
    faultIds: ["locked_rotor"],
    outdoorF: 93,
    indoorF: 81,
    setpointF: 73,
    mode: "cool",
    conditions: ["Outdoor temperature 93\xB0F", "Cooling call"]
  },
  {
    id: "SC-000130",
    equipmentId: "split-3t",
    title: "Compressor runs, condenser fan still",
    complaint: "The compressor starts, the condenser fan does not turn, and the house cools poorly.",
    difficulty: "intermediate",
    faultIds: ["condenser_fan_fail"],
    outdoorF: 96,
    indoorF: 82,
    setpointF: 72,
    mode: "cool",
    conditions: ["Outdoor temperature 96\xB0F", "Cooling call"]
  },
  {
    id: "SC-000128",
    equipmentId: "split-3t",
    title: "Outdoor unit will not start",
    complaint: "The thermostat is calling, the indoor fan runs, and the outdoor unit stays off.",
    difficulty: "beginner",
    faultIds: ["contactor_coil_open"],
    outdoorF: 94,
    indoorF: 79,
    setpointF: 72,
    mode: "cool",
    conditions: ["Outdoor temperature 94\xB0F"]
  },
  {
    id: "SC-000201",
    equipmentId: "furnace-80",
    title: "Blank thermostat",
    complaint: "The thermostat screen is blank and the system does not respond.",
    difficulty: "beginner",
    faultIds: ["shorted_tstat_cable", "open_fuse"],
    outdoorF: 38,
    indoorF: 64,
    setpointF: 70,
    mode: "heat",
    conditions: ["Indoor temperature 64\xB0F", "Heat setpoint 70\xB0F", "Thermostat display is blank"]
  },
  {
    id: "SC-000202",
    equipmentId: "furnace-80",
    title: "No heat, inducer silent",
    complaint: "The thermostat calls for heat and the furnace does not light.",
    difficulty: "intermediate",
    faultIds: ["failed_inducer"],
    outdoorF: 35,
    indoorF: 62,
    setpointF: 70,
    mode: "heat",
    conditions: ["Heat call is present at the thermostat"]
  },
  {
    id: "SC-000203",
    equipmentId: "furnace-80",
    title: "Ignition failure",
    complaint: "The inducer starts, then the furnace stops without heating.",
    difficulty: "intermediate",
    faultIds: ["open_igniter"],
    outdoorF: 40,
    indoorF: 63,
    setpointF: 69,
    mode: "heat",
    conditions: ["Inducer can be heard starting"]
  },
  {
    id: "SC-000204",
    equipmentId: "furnace-80",
    title: "Furnace lights, then drops out",
    complaint: "The inducer runs and the igniter glows, but the burners will not stay lit.",
    difficulty: "intermediate",
    faultIds: ["low_inlet_pressure"],
    outdoorF: 36,
    indoorF: 63,
    setpointF: 70,
    mode: "heat",
    conditions: ["Heat call is present", "Typical training inlet is 7.0 in. WC, not a manufacturer specification"]
  },
  {
    id: "SC-000206",
    equipmentId: "furnace-80",
    title: "Burners light, then drop out",
    complaint: "The furnace lights, the flame drops out, and the ignition sequence retries.",
    difficulty: "intermediate",
    faultIds: ["dirty_flame_sensor"],
    outdoorF: 37,
    indoorF: 62,
    setpointF: 70,
    mode: "heat",
    conditions: ["Heat call is present", "Flame signal on this training fault is weak"]
  },
  {
    id: "SC-000205",
    equipmentId: "furnace-80",
    title: "Weak flame, ignition retries",
    complaint: "The furnace tries to light, the flame is weak, and the burners drop out.",
    difficulty: "intermediate",
    faultIds: ["low_outlet_pressure"],
    outdoorF: 34,
    indoorF: 62,
    setpointF: 70,
    mode: "heat",
    conditions: ["Heat call is present", "Typical training outlet is 3.5 in. WC, not a manufacturer specification"]
  },
  {
    id: "SC-000301",
    equipmentId: "hp-3t",
    title: "Heat pump blows warm air in cooling",
    complaint: "The outdoor unit runs in cooling, but the supply air is warm.",
    difficulty: "advanced",
    faultIds: ["rv_stuck"],
    outdoorF: 93,
    indoorF: 80,
    setpointF: 73,
    mode: "cool",
    conditions: ["Cooling call", "This profile energizes O in cooling"]
  },
  {
    id: "SC-000302",
    equipmentId: "hp-3t",
    title: "Heat pump iced, no defrost",
    complaint: "In heating, the outdoor coil stays iced and capacity falls off.",
    difficulty: "advanced",
    faultIds: ["defrost_sensor"],
    outdoorF: 28,
    indoorF: 66,
    setpointF: 70,
    mode: "heat",
    conditions: ["Outdoor temperature 28\xB0F", "Heating call"]
  },
  {
    id: "SC-000303",
    equipmentId: "hp-3t",
    title: "Heat pump stays in defrost",
    complaint: "The system keeps switching out of heating and the house cools down.",
    difficulty: "advanced",
    faultIds: ["stuck_defrost"],
    outdoorF: 30,
    indoorF: 67,
    setpointF: 70,
    mode: "heat",
    conditions: ["Heating call"]
  },
  {
    id: "SC-000401",
    equipmentId: "cascade-chamber",
    title: "Chamber stops near \u221245\xB0C",
    complaint: "Chamber is set to \u221270\xB0C and stops cooling near \u221245\xB0C. Both compressors are running.",
    difficulty: "advanced",
    faultIds: ["ssr_shorted"],
    outdoorF: 74,
    indoorF: -45,
    setpointF: -70,
    mode: "chamber",
    highStageRefrigerant: "R-404A",
    conditions: ["Setpoint \u221270\xB0C", "Chamber near \u221245\xB0C", "Both compressors reported running", "Training refrigerants: high stage R-404A, low stage R-508B", "Generic chamber \u2014 not a verified ESPEC nameplate"]
  },
  {
    id: "SC-000402",
    equipmentId: "cascade-chamber",
    title: "Low stage never pulls down",
    complaint: "The high-stage compressor runs, the chamber cools only part way, and the low stage does not deliver.",
    difficulty: "advanced",
    faultIds: ["low_stage_undercharge"],
    outdoorF: 72,
    indoorF: 10,
    setpointF: -70,
    mode: "chamber",
    highStageRefrigerant: "R-449A",
    conditions: ["Setpoint \u221270\xB0C", "Generic cascade chamber", "Training refrigerants: high stage R-449A, low stage R-508B"]
  },
  {
    id: "SC-000403",
    equipmentId: "cascade-chamber",
    title: "Cascade temperature stays high",
    complaint: "Both compressors run, but the chamber cannot get through the last part of pull-down.",
    difficulty: "advanced",
    faultIds: ["cascade_hx_fouled"],
    outdoorF: 75,
    indoorF: 5,
    setpointF: -70,
    mode: "chamber",
    highStageRefrigerant: "R-404A",
    conditions: ["Setpoint \u221270\xB0C", "Training refrigerants: high stage R-404A, low stage R-508B"]
  }
];
export function getEquipment(id) {
  return equipment.find((item) => item.id === id);
}
export function getCall(id) {
  return serviceCalls.find((item) => item.id === id);
}
export function faultsFor(equipmentId) {
  return faults.filter((fault) => fault.equipmentId === equipmentId);
}
