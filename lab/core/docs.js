export const library = [
  {
    id: "coolprop-pt",
    title: "Refrigerant saturation tables",
    publisher: "CoolProp",
    url: "http://www.coolprop.org",
    notes: "PT charts in this app were generated with CoolProp 8.2.0. R-22, R-32, and R-134a are pure fluids. R-410A, R-404A, and R-407C use CoolProp pseudo-pure models. R-454B, R-449A, and R-508B use CoolProp predefined mixtures. These tables are not manufacturer charging charts.",
    facts: [
      fact(
        "Saturation data source",
        "CoolProp 8.2.0 Helmholtz-energy equations of state, gauge pressure from 101325 Pa atmosphere",
        "http://www.coolprop.org",
        "CoolProp",
        "8.2.0",
        "Fluid properties"
      ),
      fact(
        "CoolProp citation",
        "Bell, Wronski, Quoilin, and Lemort, Industrial & Engineering Chemistry Research, 2014, 53 (6), 2498-2508",
        "http://www.coolprop.org",
        "CoolProp reference paper",
        "2014",
        "Citation"
      )
    ]
  },
  {
    id: "enl133-search",
    title: "Model number ENL133-CNA",
    publisher: "ESPEC North America public catalog search",
    url: "https://espec.com/na/products/family/solar_panel_chamber/",
    notes: "The development specification names ESPEC ENL133-CNA. Public ESPEC North America pages reviewed for this library did not list that model. The training chamber is therefore a generic cascade simulation. Nearby published models are recorded below and are not treated as the same machine.",
    facts: [
      {
        claim: "ENL133-CNA appears in the public EN112 compact walk-in model table",
        value: "Not found. The published table lists ENL112-CNA, ENX133-15NW, and other EN112-family models.",
        sourceUrl: "https://espec.com/na/products/family/solar_panel_chamber/",
        document: "EN112 Compact Walk-in Chambers model table",
        revision: "Page retrieved for this library",
        page: "Model table",
        status: "not-found"
      }
    ]
  },
  {
    id: "enl112-cna",
    title: "ENL112-CNA",
    publisher: "ESPEC North America",
    url: "https://espec.com/na/products/model/enl112-cca",
    notes: "Published as a damp-heat chamber. It is not a \u221270\xB0C cascade chamber. Specifications are marked by ESPEC as for reference only.",
    facts: [
      fact("Temperature range", "20 to 150\xB0C (68 to 356\xB0F)", "https://espec.com/na/products/model/enl112-cca", "ENL112-CNA model page", "Specifications table", "Specifications"),
      fact("Humidity range", "30% to 90% RH", "https://espec.com/na/products/model/enl112-cca", "ENL112-CNA model page", "Specifications table", "Specifications"),
      fact("Interior volume", "112 cu ft (3171 L)", "https://espec.com/na/products/model/enl112-cca", "ENL112-CNA model page", "Specifications table", "Specifications"),
      fact("Power", "400/460 V 3 ph 50/60 Hz, 30 service amps. Page notes other voltages may be available.", "https://espec.com/na/products/model/enl112-cca", "ENL112-CNA model page", "Specifications table", "Specifications"),
      fact("Refrigeration system", "1/2 hp", "https://espec.com/na/products/model/enl112-cca", "ENL112-CNA model page", "Specifications table", "Specifications"),
      fact("Temperature fluctuation", "\xB10.5\xB0C at the control sensor", "https://espec.com/na/products/model/enl112-cca", "ENL112-CNA model page", "Specifications table", "Specifications")
    ]
  },
  {
    id: "enx133-15nw",
    title: "ENX133-15NW",
    publisher: "ESPEC North America",
    url: "https://espec.com/na/products/model/enx133-15cw",
    notes: "Closest published 133 cu ft ESPEC chamber that reaches \u221270\xB0C. The model page lists a 2 \xD7 15 hp semi-hermetic refrigeration system and does not, on that page, state cascade staging, refrigerant charge, wiring, or fault codes. Those items stay unverified for this model.",
    facts: [
      fact("Temperature range", "\u221270 to 150\xB0C (\u221294 to 302\xB0F)", "https://espec.com/na/products/model/enx133-15cw", "ENX133-15NW model page", "Specifications table", "Specifications"),
      fact("Humidity range", "10% to 95% RH", "https://espec.com/na/products/model/enx133-15cw", "ENX133-15NW model page", "Specifications table", "Specifications"),
      fact("Interior volume", "133 cu ft (3766 L)", "https://espec.com/na/products/model/enx133-15cw", "ENX133-15NW model page", "Specifications table", "Specifications"),
      fact("Power", "400/460 V 3 ph 50/60 Hz, 100 service amps. Page notes other voltages may be available.", "https://espec.com/na/products/model/enx133-15cw", "ENX133-15NW model page", "Specifications table", "Specifications"),
      fact("Refrigeration system", "2 \xD7 15 hp semi-hermetic", "https://espec.com/na/products/model/enx133-15cw", "ENX133-15NW model page", "Specifications table", "Specifications"),
      fact("Air flow", "2000 CFM", "https://espec.com/na/products/model/enx133-15cw", "ENX133-15NW model page", "Specifications table", "Specifications"),
      fact("Average change rate", "2\xB0C/min from \u221240 to 85\xB0C with 700 lb solar panels and fixtures; lower with 50 Hz power", "https://espec.com/na/products/model/enx133-15cw", "ENX133-15NW model page", "Specifications table", "Specifications"),
      fact("Temperature fluctuation / gradient", "\xB10.5\xB0C fluctuation; \xB12\xB0C gradient, empty, at the control sensor", "https://espec.com/na/products/model/enx133-15cw", "ENX133-15NW model page", "Specifications table", "Specifications"),
      {
        claim: "Cascade refrigerant pair and charge for ENX133-15NW",
        value: "Not stated on the model page reviewed. Not assumed.",
        sourceUrl: "https://espec.com/na/products/model/enx133-15cw",
        document: "ENX133-15NW model page",
        revision: "Specifications table",
        page: "Specifications",
        status: "unverified"
      }
    ]
  },
  {
    id: "platinous-psl",
    title: "Platinous J PSL-2J / PSL-4J",
    publisher: "ESPEC CORP.",
    url: "https://www.espec.co.jp/english/products/catalog/pj.pdf",
    notes: "Japanese Platinous J brochure. Cascade ultra-low temperature and humidity chambers. Not the same product as the North American walk-in models.",
    facts: [
      fact("Temperature and humidity range", "\u221270\xB0C to +100\xB0C, +150\xB0C/+180\xB0C optional; 20% rh to 98% rh", "https://www.espec.co.jp/english/products/catalog/pj.pdf", "Platinous J Series catalog", "Catalog page marked 18\u201319 in the extracted text", "PSL table"),
      fact("Refrigeration system", "Mechanical cascade refrigerator system", "https://www.espec.co.jp/english/products/catalog/pj.pdf", "Platinous J Series catalog", "PSL table", "PSL table"),
      fact("Refrigerant", "R-404A (R-449A on request) and R-508A", "https://www.espec.co.jp/english/products/catalog/pj.pdf", "Platinous J Series catalog", "PSL table", "PSL table"),
      fact("Pull-down time", "From +20\xB0C to \u221270\xB0C in 65 min, under the catalog performance conditions", "https://www.espec.co.jp/english/products/catalog/pj.pdf", "Platinous J Series catalog", "PSL table, note *1", "PSL table"),
      fact("Capacity", "PSL-2J 306 L; PSL-4J 800 L", "https://www.espec.co.jp/english/products/catalog/pj.pdf", "Platinous J Series catalog", "PSL table", "PSL table"),
      fact("Heater", "Nichrome strip wire heater", "https://www.espec.co.jp/english/products/catalog/pj.pdf", "Platinous J Series catalog", "PSL table", "PSL table"),
      fact("Allowable ambient", "0\xB0C to +40\xB0C, up to 75% rh", "https://www.espec.co.jp/english/products/catalog/pj.pdf", "Platinous J Series catalog", "PSL table", "PSL table")
    ]
  },
  {
    id: "platinous-h",
    title: "Platinous H-Series EPX / EPZ",
    publisher: "ESPEC North America",
    url: "https://espec.com/images/uploads/files/e_platinous-h.pdf",
    notes: "Brochure dated September 2024 in the retrieved file. Cascade behavior below is published for these Platinous models, not for ENL133-CNA.",
    facts: [
      fact("EPX/EPZ temperature range", "\u221270\xB0C to 180\xB0C (\u221294\xB0F to 356\xB0F)", "https://espec.com/images/uploads/files/e_platinous-h.pdf", "Platinous H-Series brochure", "September 2024", "EPZ and EPX models"),
      fact("Cascade compressor staging", "Energy savings by using only one compressor when testing above \u221210\xB0C, for cascade refrigeration models", "https://espec.com/images/uploads/files/e_platinous-h.pdf", "Platinous H-Series brochure", "September 2024", "P-300 controller"),
      fact("Controller", "P-300 programmer/controller; PID plus WRTC; alarm diagnostics and history", "https://espec.com/images/uploads/files/e_platinous-h.pdf", "Platinous H-Series brochure", "September 2024", "P-300 Controller"),
      fact("EPX-2H electrical supply", "208/230 V 3\xD8 60 Hz; breaker 40/40 A for EPZ/EPX-2 and EPX-3 class listings on that brochure", "https://espec.com/images/uploads/files/e_platinous-h.pdf", "Platinous H-Series brochure", "September 2024", "Site Requirements"),
      fact("Alarm behavior", "High/low limit alarm functions; audible alarm with on-screen help; alarm report of the last 1000 alarms", "https://espec.com/images/uploads/files/e_platinous-h.pdf", "Platinous H-Series brochure", "September 2024", "Additional Functions")
    ]
  },
  {
    id: "epx-spec",
    title: "Platinous EPX specification EFD 0504A",
    publisher: "ESPEC North America, Inc.",
    url: "https://www.atecorp.com/getmedia/30a4b720-f73e-49be-bb3e-fa451fb64a38/epx-chambers-specifications.pdf",
    notes: "ESPEC North America specification sheets ECSP12006 and ECSP12003, form EFD 0504A, retrieved from a distributor-hosted copy. Treat as manufacturer-issued content on a non-manufacturer host. Wiring details are referred to the manual and are not reproduced here.",
    facts: [
      fact("EPX temperature range", "\u221270 to 180\xB0C", "https://www.atecorp.com/getmedia/30a4b720-f73e-49be-bb3e-fa451fb64a38/epx-chambers-specifications.pdf", "Platinous Series Low Temperature and Humidity Chamber Specification ECSP12006", "Rev. 1.03, issue date 2/5/16", "Page 1 of 2"),
      fact("EPX-2H heaters and compressors", "Dry/wet heaters 3 kW / 2.5 kW; compressor 2 hp \xD7 2", "https://www.atecorp.com/getmedia/30a4b720-f73e-49be-bb3e-fa451fb64a38/epx-chambers-specifications.pdf", "ECSP12006", "Rev. 1.03", "Page 1 of 2, section 1.7"),
      fact("EPX power", "208/230 V 3 ph 60 Hz \xB15%; minimum service 40 A for EPX-2H and EPX-3H, 60 A for EPX-4H", "https://www.atecorp.com/getmedia/30a4b720-f73e-49be-bb3e-fa451fb64a38/epx-chambers-specifications.pdf", "ECSP12006", "Rev. 1.03", "Page 2 of 2, section 3.2"),
      fact("\u221270\xB0C refrigeration", "Cascade; R-404A and R-508B, or R-449A and R-508B; 2 compressors", "https://www.atecorp.com/getmedia/30a4b720-f73e-49be-bb3e-fa451fb64a38/epx-chambers-specifications.pdf", "Platinous Features Details Specification ECSP12003", "Rev. 1.03", "Page 2 of 4, section 3"),
      fact("Overheat protection", "Three levels: controller overheat/overcool settings, independent product temperature protector, and an FM approved limit controller", "https://www.atecorp.com/getmedia/30a4b720-f73e-49be-bb3e-fa451fb64a38/epx-chambers-specifications.pdf", "ECSP12003", "Rev. 1.03", "Page 2 of 4, section 4"),
      fact("Blower failure", "Failure of the blower motor causes system shutdown", "https://www.atecorp.com/getmedia/30a4b720-f73e-49be-bb3e-fa451fb64a38/epx-chambers-specifications.pdf", "ECSP12003", "Rev. 1.03", "Page 2 of 4, section 4"),
      fact("Controller modes", "P-300 modes STOP, CONSTANT, and PGM; PID control", "https://www.atecorp.com/getmedia/30a4b720-f73e-49be-bb3e-fa451fb64a38/epx-chambers-specifications.pdf", "ECSP12003", "Rev. 1.03", "Page 3 of 4, section 6")
    ]
  },
  {
    id: "fgas",
    title: "ESPEC cascade refrigerants and F-gas note",
    publisher: "ESPEC North America",
    url: "https://espec.com/na/chamber_faq/answer/f_gas",
    notes: "General ESPEC statement about cascade systems. It is not a charge quantity for a specific chamber.",
    facts: [
      fact("Cascade refrigerants", "Cascade refrigeration systems that use R-404A and R-508, with a low operating temperature of \u221270\xB0C", "https://espec.com/na/chamber_faq/answer/f_gas", "ESPEC switch-over to R-449A", "Resource Center article", "Article body"),
      fact("R-449A substitution", "ESPEC states it will replace R-404A with R-449A in single-stage and cascade systems, with negligible stated impact on cascade low-temperature performance", "https://espec.com/na/chamber_faq/answer/f_gas", "ESPEC switch-over to R-449A", "Resource Center article", "Article body")
    ]
  },
  {
    id: "platinum-protection",
    title: "Platinum series protection and P-300",
    publisher: "ESPEC North America",
    url: "https://espec.com/images/uploads/files/e_platinum.pdf",
    notes: "Large-volume Platinum brochure. Applies to that series as published, not automatically to every ESPEC chamber.",
    facts: [
      fact("Protection", "Three levels of overheat protection and two levels of overcool protection", "https://espec.com/images/uploads/files/e_platinum.pdf", "Large Volume Test Chambers Platinum Series", "Brochure", "Platinum features"),
      fact("Service gauges", "Analog refrigeration gauges are standard", "https://espec.com/images/uploads/files/e_platinum.pdf", "Large Volume Test Chambers Platinum Series", "Brochure", "Platinum features"),
      fact("P-300 alarms", "Alarm history and diagnostics, plus a back-trace feature; high/low limit alarm functions", "https://espec.com/images/uploads/files/e_platinum.pdf", "Large Volume Test Chambers Platinum Series", "Brochure", "P-300 specification")
    ]
  },
  {
    id: "p300-alarms",
    title: "SCP220 / P-300 alarm descriptions",
    publisher: "ESPEC North America ChamberConnectLibrary",
    url: "https://github.com/EspecNorthAmerica/ChamberConnectLibrary/blob/master/controllerinterface.md",
    notes: "Published by the EspecNorthAmerica GitHub organization for SCP220/P300 controllers. A code on one controller family is not assumed to mean the same thing on another model. Confirm against the chamber manual before using a code in the field. The training simulator does not invent a fault-code map for its generic chamber.",
    facts: [
      fact("Example published descriptions", "Upper deviation limit, absolute high/low temperature limits, refrigeration failure, high and low pressure limit switch, power phase failure", "https://github.com/EspecNorthAmerica/ChamberConnectLibrary/blob/master/controllerinterface.md", "controllerinterface.md get_alarm_status", "Repository file", "Alarm table"),
      fact("Alarm halt behavior", "ESPEC Web Controller manual describes an alarm state that halts operation until alarms are cleared", "https://espec.quickbase.com/up/bkw23eqr4/a/r5256/e13/v0", "ESPEC Web Controller User's Manual", "Retrieved manual text", "Alarm Mode")
    ]
  }
];
function fact(claim, value, sourceUrl, document, revision, page) {
  return { claim, value, sourceUrl, document, revision, page, status: "verified" };
}
export const publishedAlarmNotes = [
  { code: "1", text: "Upper Deviation Limit: Temperature", source: "ChamberConnectLibrary SCP220/P300 table" },
  { code: "2", text: "Absolute High Limit: Temperature", source: "ChamberConnectLibrary SCP220/P300 table" },
  { code: "3", text: "Absolute Low Limit: Temperature", source: "ChamberConnectLibrary SCP220/P300 table" },
  { code: "8", text: "Refrigeration Failure", source: "ChamberConnectLibrary SCP220/P300 table" },
  { code: "18", text: "Power Phase Failure", source: "ChamberConnectLibrary SCP220/P300 table" },
  { code: "41", text: "High Pressure Limit Switch", source: "ChamberConnectLibrary SCP220/P300 table" },
  { code: "43", text: "Low Pressure Limit Switch", source: "ChamberConnectLibrary SCP220/P300 table" }
];
