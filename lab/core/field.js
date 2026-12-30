function classify(intake) {
  const text = `${intake.freeText} ${intake.category} ${intake.model} ${intake.complaint}`.toLowerCase();
  if (/chamber|espec|cascade|-70|environmental/.test(text)) return "chamber";
  if (/heat pump|heatpump|reversing|defrost/.test(text)) return "heatpump";
  if (/furnace|no heat|ignit|blank thermostat/.test(text)) return "furnace";
  if (/compressor/.test(text) && /not start|won't start|hum|contactor/.test(text)) return "compressor";
  if (/ac |a\/c|cool|condenser|split|goodman|carrier|trane/.test(text)) return "split";
  return "unknown";
}
function startFieldSession(intake) {
  const equipmentClass = classify(intake);
  const session = {
    phase: "identify",
    equipmentClass,
    facts: [`Complaint recorded: ${intake.complaint || intake.freeText}`],
    hypotheses: initialHypotheses(equipmentClass),
    completedTaskIds: [],
    currentTask: null,
    measurements: [],
    lastExplanation: "The investigation starts from the complaint. Manufacturer limits stay unverified until a document is attached.",
    repair: "",
    verification: "",
    cannotPerform: []
  };
  session.currentTask = nextTask(session, intake);
  return session;
}
function submitTask(session, intake, values, cannotPerform) {
  const task2 = session.currentTask;
  if (!task2) return session;
  const next = {
    ...session,
    completedTaskIds: [...session.completedTaskIds, task2.id],
    measurements: [...session.measurements],
    facts: [...session.facts],
    hypotheses: session.hypotheses.map((item) => ({ ...item })),
    cannotPerform: [...session.cannotPerform]
  };
  if (cannotPerform) {
    next.cannotPerform.push(task2.id);
    next.facts.push(`Technician could not perform: ${task2.title}`);
    next.lastExplanation = "That test was skipped. The next task uses a different measurement that can still separate the remaining causes.";
  } else {
    for (const field of task2.fields) {
      const value = values[field.id]?.trim();
      if (!value) continue;
      next.measurements.push({
        id: `${task2.id}-${field.id}-${Date.now()}`,
        at: (/* @__PURE__ */ new Date()).toISOString(),
        kind: field.label,
        value,
        unit: field.unit,
        location: task2.where,
        instrument: task2.instrument,
        operatingState: task2.operatingState,
        source: "manual"
      });
    }
    applyEvidence(next, task2, values);
  }
  if (next.hypotheses.some((item) => item.status === "confirmed")) {
    next.phase = "repair";
    next.currentTask = null;
    return next;
  }
  next.phase = "diagnose";
  next.currentTask = nextTask(next, intake);
  if (!next.currentTask) {
    next.phase = "repair";
    next.lastExplanation = "Available evidence is exhausted. Record the repair you can justify, then verify. Unconfirmed causes stay suspected or insufficient.";
  }
  return next;
}
function recordRepair(session, repair) {
  return {
    ...session,
    repair,
    phase: "verify",
    lastExplanation: "A repair is not complete until the original complaint is checked under operating conditions.",
    currentTask: verifyTask()
  };
}
function submitVerification(session, passed, note) {
  if (!passed) {
    return {
      ...session,
      phase: "diagnose",
      verification: note,
      facts: [...session.facts, `Verification failed: ${note}`],
      hypotheses: session.hypotheses.map(
        (item) => item.status === "confirmed" ? { ...item, status: "suspected", reason: "Verification failed, so the cause is reopened." } : item
      ),
      currentTask: nextTask({ ...session, completedTaskIds: session.completedTaskIds, phase: "diagnose" }, emptyIntake()),
      lastExplanation: "Verification failed. The investigation is open again."
    };
  }
  return {
    ...session,
    phase: "report",
    verification: note || "Verification passed.",
    currentTask: null,
    lastExplanation: "Verification passed. Generate the service report and save the equipment history."
  };
}
function initialHypotheses(kind) {
  const rows = {
    chamber: ["Unintended heater operation", "Low-stage capacity loss", "High-stage capacity loss", "Cascade heat-exchanger problem", "Air-side or load problem"],
    split: ["Airflow restriction", "Low refrigerant charge", "Metering restriction", "Condenser heat-rejection problem", "Compressor capacity loss"],
    compressor: ["No run command", "Supply or contactor problem", "Capacitor problem", "Winding or overload problem", "Mechanical lock"],
    furnace: ["No control power", "Inducer or draft proving", "Ignition failure", "Flame proving failure", "Safety circuit open"],
    heatpump: ["Reversing valve not shifting", "Defrost failure", "Outdoor fan failure", "Low charge", "Auxiliary heat issue"],
    unknown: ["Control or power problem", "Air, water, or load problem", "Refrigeration capacity problem"]
  };
  return rows[kind].map((label, index) => ({
    id: `${kind}-${index}`,
    label,
    status: "suspected",
    reason: "Not yet tested."
  }));
}
function nextTask(session, intake) {
  const done = new Set(session.completedTaskIds);
  const tasks = taskBank(session.equipmentClass, intake);
  return tasks.find((task2) => !done.has(task2.id) && !session.cannotPerform.includes(task2.id)) ?? null;
}
function taskBank(kind, intake) {
  if (kind === "chamber") {
    return [
      task("ch-state", "Record chamber command and temperatures", "Setpoint, chamber temperature, compressor status, and controller heat/cool output", "Controller display", "Controller", "Chamber operating", "Stay clear of moving fans and hot or cold surfaces.", "Both stages commanded if the chamber is calling for cooling. This is not yet proof of capacity.", "Compressor operation alone does not show that either stage is delivering capacity.", [
        { id: "setpoint", label: "Setpoint", unit: "\xB0C" },
        { id: "chamber", label: "Chamber temperature", unit: "\xB0C" },
        { id: "heat", label: "Heating output", unit: "%" },
        { id: "cool", label: "Cooling output", unit: "%" },
        { id: "compressors", label: "Compressors running", unit: "yes/no" }
      ]),
      task("ch-heater", "Measure heater current with heat output off", "Heater current while the controller reports 0% heat", "Heater conductor, one wire only", "Clamp meter", "Cooling, heat output 0%", "Qualified person, proper PPE, clamp one conductor. Do not open the heater circuit while energized.", "About 0 A if the heater is truly off. A non-zero current conflicts with a 0% heat command.", "A cooling complaint can come from a heater that stays on.", [
        { id: "amps", label: "Heater current", unit: "A" }
      ]),
      task("ch-ssr", "Check heater control input", "SSR or heater-control input voltage", "Heater control device, using the equipment wiring diagram", "Multimeter, DC or AC as the circuit requires", "Cooling, heat output 0%", "Use the verified diagram. If no diagram is available, stop and obtain one before probing control terminals.", "Input should match the controller command. Current with the input off points past the command.", "This separates a controller command problem from a shorted output or another heater path.", [
        { id: "input", label: "Control input", unit: "V" },
        { id: "amps", label: "Heater current", unit: "A" }
      ]),
      task("ch-stages", "Compare high-stage and low-stage operation", "High-stage refrigerant, cascade temperature or high-stage suction, and low-stage running status", "Nameplate, machinery compartment gauges, or controller refrigeration screen", "Gauges and temperature probe", "Pull-down", "Pressurized refrigerant. Do not open the circuit.", "The low stage should not be judged until the high stage has pulled the cascade down. High stage may be R-404A or R-449A; low stage in this training path is R-508B.", "A chamber that stops above its low setpoint may have a high-stage or cascade problem rather than a failed low-stage compressor.", [
        { id: "highRef", label: "High-stage refrigerant as read", unit: "" },
        { id: "cascade", label: "Cascade or high-stage suction temperature", unit: "\xB0C" },
        { id: "low", label: "Low stage running", unit: "yes/no" }
      ])
    ];
  }
  if (kind === "split") {
    return [
      task("sp-id", "Confirm equipment identity", "Model, refrigerant, and whether the indoor blower is moving air", "Nameplate and indoor unit", "Eyes, nameplate photo", "System as found", "Do not assume a model from a partial name.", "Record what the nameplate actually shows. Leave unknown fields blank.", "Charging checks need the refrigerant and the equipment configuration.", [
        { id: "model", label: "Model as read", unit: "" },
        { id: "refrigerant", label: "Refrigerant as read", unit: "" },
        { id: "blower", label: "Indoor blower moving air", unit: "yes/no" }
      ]),
      task("sp-air", "Check airflow before condemning the charge", "Filter, coil face, and return/supply temperatures", "Filter rack and supply register", "Thermometer", "Cooling", "Power down before reaching into a blower compartment.", "A restricted filter or coil can reduce capacity without a refrigerant fault.", "Measure first. Low suction pressure alone is not a low-charge diagnosis.", [
        { id: "filter", label: "Filter condition", unit: "clean/dirty" },
        { id: "return", label: "Return air", unit: "\xB0F" },
        { id: "supply", label: "Supply air", unit: "\xB0F" }
      ]),
      task("sp-ref", "Measure refrigeration pressures and line temperatures", "Suction pressure, liquid pressure, suction-line temperature, liquid-line temperature", "Outdoor service ports and lines", "Manifold and pipe clamps", "Cooling, stable", "Pressurized refrigerant. Wear eye protection.", "Calculate superheat and subcooling. Compare with a verified charging chart if one is available.", "The pattern of superheat and subcooling separates charge, restriction, and airflow problems better than pressure alone.", [
        { id: "suction", label: "Suction pressure", unit: "psig" },
        { id: "liquid", label: "Liquid pressure", unit: "psig" },
        { id: "slt", label: "Suction line", unit: "\xB0F" },
        { id: "llt", label: "Liquid line", unit: "\xB0F" }
      ]),
      task("sp-cond", "Check condenser heat rejection", "Condenser coil condition and fan operation", "Outdoor coil", "Eyes and clamp meter", "Cooling", "Keep hands clear of the fan.", "A dirty coil or failed fan raises head pressure and cuts capacity.", "This distinguishes a heat-rejection problem from a charge problem.", [
        { id: "coil", label: "Condenser coil", unit: "clean/dirty" },
        { id: "fan", label: "Fan running", unit: "yes/no" },
        { id: "head", label: "Liquid pressure", unit: "psig" }
      ])
    ];
  }
  if (kind === "compressor") {
    return [
      task("cp-config", "Identify the compressor electrical configuration", "Supply voltage, phase, and whether a capacitor, inverter, or VFD is used", "Nameplate and electrical compartment", "Nameplate and meter", "As found", "Hazardous voltage. Qualified person only.", "Single-phase capacitor tests do not apply to inverter or three-phase compressors.", "The next test depends on the configuration.", [
        { id: "volts", label: "Supply voltage", unit: "V" },
        { id: "phase", label: "Phase", unit: "1 or 3" },
        { id: "drive", label: "Capacitor, inverter, or neither", unit: "" }
      ]),
      task("cp-command", "Confirm the run command and contactor", "Voltage at the contactor coil and line voltage through the contacts", "Contactor", "Multimeter", "Calling", "Live voltage measurements.", "A pulled-in contactor should pass line voltage to the compressor.", "Separates a control problem from a compressor problem.", [
        { id: "coil", label: "Coil voltage", unit: "V" },
        { id: "load", label: "Voltage leaving contactor", unit: "V" }
      ]),
      task("cp-amps", "Measure compressor current", "Compressor current on one conductor", "Compressor lead", "Clamp meter", "Calling", "Clamp one conductor.", "No current with voltage present is different from high locked current.", "Current tells whether the compressor is trying to start.", [
        { id: "amps", label: "Compressor current", unit: "A" },
        { id: "starts", label: "Compressor started", unit: "yes/no" }
      ]),
      task("cp-cap", "Check the run capacitor only if one is used", "Capacitance after isolation and discharge", "Capacitor terminals", "Capacitance meter", "Power off, capacitor discharged", "Stored energy. Discharge and verify before touching terminals.", "Compare with the marked rating and tolerance. Do not invent a tolerance.", "A failed run capacitor can leave a single-phase compressor humming.", [
        { id: "uf", label: "Measured capacitance", unit: "\xB5F" },
        { id: "rated", label: "Marked rating", unit: "\xB5F" }
      ])
    ];
  }
  if (kind === "furnace") {
    return [
      task("fu-power", "Check thermostat power", "Voltage from R to C", "Thermostat terminals", "Multimeter", "As found", "Remove the faceplate carefully.", "About 24 VAC means the control circuit is powered. A blank thermostat with 0 V needs an upstream check.", "Start at the complaint.", [
        { id: "rc", label: "R to C", unit: "VAC" }
      ]),
      task("fu-xfmr", "Check transformer and control fuse", "Secondary voltage and fuse continuity after isolation", "Furnace control area", "Multimeter", "Power on for voltage; power off for resistance", "Verify absence of voltage before resistance tests.", "Secondary voltage with an open fuse points to the fuse or a short that opened it.", "Replacing a fuse without finding the short is not a completed repair.", [
        { id: "sec", label: "Transformer secondary", unit: "VAC" },
        { id: "fuse", label: "Fuse", unit: "good/open" }
      ]),
      task("fu-seq", "Watch the heating sequence", "Inducer, pressure switch, igniter, and flame", "Furnace with the door observed safely", "Eyes and meter", "Heat call", "Combustion equipment. Do not bypass safeties.", "The sequence should stop at the first step that does not prove.", "The last successful step narrows the fault.", [
        { id: "last", label: "Last successful step", unit: "" }
      ])
    ];
  }
  if (kind === "heatpump") {
    return [
      task("hp-mode", "Confirm the commanded mode", "Thermostat mode, O/B terminal voltage, and supply-air temperature", "Thermostat and supply register", "Meter and thermometer", "Calling", "Confirm the O/B convention from the equipment documents. Do not assume it.", "Supply air should match the commanded mode if the reversing valve shifted.", "Warm air on a cooling call can be a valve problem rather than a charge problem.", [
        { id: "mode", label: "Commanded mode", unit: "cool/heat" },
        { id: "o", label: "O or B to C", unit: "VAC" },
        { id: "supply", label: "Supply air", unit: "\xB0F" }
      ]),
      task("hp-defrost", "Check outdoor coil and defrost", "Coil ice, fan operation, and whether defrost starts and ends", "Outdoor unit", "Eyes", "Heating", "Fan and ice hazard.", "A heat pump that never defrosts, or never leaves defrost, loses heating capacity.", "Defrost faults can look like a weak heat pump.", [
        { id: "ice", label: "Coil iced", unit: "yes/no" },
        { id: "defrost", label: "Defrost behavior", unit: "" }
      ])
    ];
  }
  return [
    task("un-safe", "Make the equipment and complaint specific", "What is not working, and what the equipment is doing now", "Equipment", "Observation", "As found", "Identify electrical, refrigerant, and combustion hazards before testing.", "A specific operating state is required before ranking causes.", intake.freeText || "The first description was too general to choose a test.", [
      { id: "doing", label: "What the equipment is doing", unit: "" }
    ])
  ];
}
function applyEvidence(session, task2, values) {
  const num = (id) => Number(values[id]);
  if (task2.id === "ch-state") {
    session.facts.push(`Setpoint ${values.setpoint}\xB0C, chamber ${values.chamber}\xB0C, heat ${values.heat}%, cool ${values.cool}%.`);
    session.lastExplanation = "The command state is recorded. The next check looks for heat that should be off.";
  }
  if (task2.id === "ch-heater") {
    const amps = num("amps");
    if (amps > 0.5) {
      support(session, "Unintended heater operation", "Heater current is present. Confirm the control input before replacing a part.");
      session.lastExplanation = `${amps} A on the heater conflicts with a cooling call if heat output is off. Measure the heater control input next.`;
    } else {
      eliminate(session, "Unintended heater operation", "Heater current is essentially zero.");
      session.lastExplanation = "The heater is not drawing current. The next check looks at the refrigeration stages.";
      session.completedTaskIds.push("ch-ssr");
    }
  }
  if (task2.id === "ch-ssr") {
    const input = num("input");
    const amps = num("amps");
    if (input < 1 && amps > 0.5) {
      confirm(session, "Unintended heater operation", "Heater current is present with the control input off. Isolate and confirm the heater path before concluding which device failed.");
      session.lastExplanation = "The heater is energized without a control input. That is a confirmed unintended-heat condition. Verify the circuit configuration, then repair and recheck current.";
    } else {
      session.lastExplanation = "The control input and heater current need to be interpreted together with the wiring diagram. No manufacturer terminal assignment is assumed.";
    }
  }
  if (task2.id === "sp-air") {
    const split = num("return") - num("supply");
    if ((values.filter || "").toLowerCase().includes("dirty")) {
      support(session, "Airflow restriction", "The filter was reported dirty.");
      session.lastExplanation = `Filter reported dirty. Temperature split is ${Number.isFinite(split) ? split.toFixed(1) : "not calculated"}\xB0F. Correct airflow before a charging decision.`;
    } else {
      session.lastExplanation = "Airflow evidence is recorded. Refrigerant measurements are justified next if cooling is still poor.";
    }
  }
  if (task2.id === "sp-ref") {
    session.facts.push("Refrigerant pressures and line temperatures recorded. Superheat and subcooling should be calculated from these values.");
    session.lastExplanation = "Do not conclude low charge from suction pressure alone. Use superheat, subcooling, and the airflow result together. A manufacturer charging target is still unverified unless you attach one.";
  }
  if (task2.id === "cp-config") {
    session.facts.push(`Configuration: ${values.phase}-phase, drive ${values.drive}, supply ${values.volts} V.`);
    if ((values.drive || "").toLowerCase().includes("inverter") || values.phase === "3") {
      session.completedTaskIds.push("cp-cap");
      session.lastExplanation = "Capacitor tests were skipped because this configuration is not a single-phase capacitor-start compressor.";
    } else {
      session.lastExplanation = "Configuration recorded. Confirm the run command before condemning the compressor.";
    }
  }
  if (task2.id === "fu-power") {
    const rc = num("rc");
    session.lastExplanation = rc < 5 ? "R to C is near zero. Check the transformer and fuse next." : "Control voltage is present. Watch the heating sequence.";
    if (rc >= 18) session.completedTaskIds.push("fu-xfmr");
  }
  if (task2.id === "hp-mode") {
    session.lastExplanation = "Mode and supply air are recorded. If supply air does not match the command, the reversing valve and its signal are the next suspects. The O/B convention still needs the equipment documents.";
  }
}
function verifyTask() {
  return task("verify", "Verify the original complaint", "Before-and-after operation", "Equipment", "Same instruments used earlier", "Normal operation", "Do not bypass safeties to force a pass.", "The complaint should be resolved and safety devices should still operate.", "A replaced part is not a finished call.", [
    { id: "result", label: "Verification result", unit: "pass/fail" },
    { id: "note", label: "Final observation", unit: "" }
  ]);
}
function task(id, title, inspect, where, instrument, operatingState, safety, expected, why, fields) {
  return { id, title, inspect, where, instrument, operatingState, safety, expected, why, fields };
}
function support(session, label, reason) {
  session.hypotheses = session.hypotheses.map((item) => item.label === label ? { ...item, status: "supported", reason } : item);
}
function eliminate(session, label, reason) {
  session.hypotheses = session.hypotheses.map((item) => item.label === label ? { ...item, status: "eliminated", reason } : item);
}
function confirm(session, label, reason) {
  session.hypotheses = session.hypotheses.map((item) => item.label === label ? { ...item, status: "confirmed", reason } : item);
}
function emptyIntake() {
  return { freeText: "", manufacturer: "", model: "", serial: "", category: "", complaint: "", refrigerant: "", alarm: "" };
}
export {
  classify,
  recordRepair,
  startFieldSession,
  submitTask,
  submitVerification
};
