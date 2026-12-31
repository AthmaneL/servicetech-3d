import { furnaceVisual, hpState, splitState } from "./engine.js";
function node(id, label, live, open = false, stop = false) {
  return { id, label, live, open, stop };
}
export function ladderFor(session) {
  if (session.kind === "furnace") return furnaceLadder(session);
  if (session.kind === "split" || session.kind === "heatpump") return condenserLadder(session);
  return [];
}
function furnaceLadder(session) {
  const visual = furnaceVisual(session);
  const powered = session.disconnectClosed;
  const faults = session.faultIds.filter((id) => !session.cleared.includes(id));
  const fuseOpen = faults.includes("open_fuse") || faults.includes("shorted_tstat_cable");
  const transformerDead = !powered || faults.includes("failed_transformer");
  const control = powered && !transformerDead && !fuseOpen;
  const call = control && session.mode === "heat";
  const stopAt = !powered ? "DISC" : transformerDead ? "XFMR" : fuseOpen ? "FUSE" : !call ? "W" : visual.failedAt === "inducer-fail" ? "IND" : visual.failedAt === "draft-fail" ? "PS" : visual.failedAt === "igniter-fail" ? "IGN" : null;
  return [
    {
      id: "line",
      title: "Line and control power",
      nodes: [
        node("L1", "L1", powered),
        node("DISC", "Disconnect", powered, !powered, stopAt === "DISC"),
        node("XFMR", "Transformer", powered && !transformerDead, transformerDead, stopAt === "XFMR"),
        node("FUSE", "Fuse", control, fuseOpen, stopAt === "FUSE"),
        node("R", "R", control),
        node("C", "C", control)
      ]
    },
    {
      id: "call",
      title: "Heat call",
      nodes: [
        node("R", "R", control),
        node("W", "Thermostat W", call, !call, stopAt === "W"),
        node("BOARD", "Board", call)
      ]
    },
    {
      id: "draft",
      title: "Draft proving",
      nodes: [
        node("BOARD", "Board", call),
        node("IND", "Inducer", visual.inducer, call && !visual.inducer, stopAt === "IND"),
        node("PS", "Pressure switch", visual.pressureClosed, visual.inducer && !visual.pressureClosed, stopAt === "PS")
      ]
    },
    {
      id: "ignition",
      title: "Ignition",
      nodes: [
        node("PS", "Pressure switch", visual.pressureClosed),
        node("IGN", "Igniter", visual.igniter, visual.pressureClosed && session.furnaceStage === "igniter-fail", stopAt === "IGN"),
        node("GV", "Gas valve", visual.gas, false, false),
        node("FS", "Flame sensor", visual.flame, visual.gas && !visual.flame, visual.gas && !visual.flame)
      ]
    },
    {
      id: "heat",
      title: "Heat delivery",
      nodes: [
        node("FS", "Flame proved", visual.flame && ["heat-delay","run"].includes(visual.stage)),
        node("BLOWER", "Blower", visual.blower)
      ]
    }
  ];
}
function condenserLadder(session) {
  const powered = session.disconnectClosed;
  if (session.kind === "heatpump") {
    const state2 = hpState(session);
    const call2 = powered && session.mode !== "off";
    return [
      {
        id: "line",
        title: "Outdoor power",
        nodes: [
          node("L1", "L1", powered),
          node("DISC", "Disconnect", powered, !powered, !powered),
          node("L2", "L2", powered)
        ]
      },
      {
        id: "run",
        title: "Call and run",
        nodes: [
          node("Y", "Y call", call2, !call2, powered && !call2),
          node("CONT", "Contactor", state2.compressorRunning, call2 && !state2.compressorRunning),
          node("COMP", "Compressor", state2.compressorRunning),
          node("FAN", "Outdoor fan", state2.fanRunning, state2.compressorRunning && !state2.fanRunning),
          node("RV", "Reversing valve", state2.oVolts > 18)
        ]
      }
    ];
  }
  const state = splitState(session);
  const faults = session.faultIds.filter((id) => !session.cleared.includes(id));
  const yOpen = faults.includes("open_y");
  const coilOpen = faults.includes("contactor_coil_open");
  const call = powered && session.mode === "cool" && !yOpen;
  const stopAt = !powered ? "DISC" : yOpen ? "Y" : coilOpen ? "COIL" : null;
  return [
    {
      id: "line",
      title: "Line voltage",
      nodes: [
        node("L1", "L1", powered),
        node("DISC", "Disconnect", powered, !powered, stopAt === "DISC"),
        node("L2", "L2", powered)
      ]
    },
    {
      id: "control",
      title: "24 V call",
      nodes: [
        node("R", "R", powered),
        node("Y", "Thermostat Y", call, yOpen, stopAt === "Y"),
        node("COIL", "Contactor coil", state.contactorClosed, coilOpen, stopAt === "COIL"),
        node("C", "C", powered)
      ]
    },
    {
      id: "load",
      title: "Contactor load",
      nodes: [
        node("CONT", "Contacts", state.contactorClosed, !state.contactorClosed),
        node("COMP", "Compressor", state.compressorRunning || state.compressorLocked),
        node("FAN", "Condenser fan", state.fanRunning, state.contactorClosed && !state.fanRunning)
      ]
    }
  ];
}
