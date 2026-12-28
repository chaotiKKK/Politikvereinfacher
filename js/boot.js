// ============================================================
// LAZY LOADING INITIALIZATION
// ============================================================
function initLazyCharts(){
  lazyInitCharts();
  // Initialize parts that need special handling
  natoChart("mrd");
  initParteienProgramme();
  wirkungLaden();
  wmInit();
  offenePunkteZeichnen();
}

// Zahlen zuerst laden, danach Diagramme starten (sie lesen ihre Werte aus FAKTEN)
ladeFakten().then(initLazyCharts);

const extractTableRows = tableElement => Array.from(tableElement.querySelectorAll("tr")).map(row =>
  Array.from(row.querySelectorAll("th,td")).map(cell => cell.textContent.trim().replace(/\s+/g, " "))
);

/* ============================================================
    SELFTEST (?selftest) — Box-IDs + SVG-Render-Check
    ============================================================ */
(function(){
  if(!new URLSearchParams(location.search).has("selftest")) return;
  function startSelftest(){
    Object.keys(chartInitFns).forEach(k => { try{ chartInitFns[k](); }catch(e){} });
    runSelftest();
  }
  function runSelftest(){
  const ids = [
    "box-abgabe","box-budget","box-kuerzung","box-debt","box-zinslast",
    "box-bmz","box-nato-ausgaben","box-eu-netto","box-bfv","box-demokratie","box-organigram",
    "box-energie-aequivalent","box-energy-compare","box-strom-arten","box-strommix","box-ueberproduktion",
    "box-dunkelflaute","box-dunkelflaute-reserve","box-kabinett-mandat","box-partei-etat",
    "box-ww-kern-betrieb","box-ww-kern-bau","box-ww-kern-plan",
    "box-demografie","box-kipppunkt-mini","box-steuerlast-bpb","box-bka-aufklaerung",
    "box-bka-herkunft","box-bka-einbuergerung",
    "box-wohnen-fehl","box-wohnen-pipeline","box-flaechen-vergleich",
    "box-personal-formation","box-personal-doktor","box-personal-migration","box-bt-migration",
    "box-bt-bildung","box-bt-doktor","box-bt-beruf","box-bt-frauen",
    "box-personal-erfahrung","box-personal-verflechtung","box-us-interventions",
    "box-su-interventions","box-interventions-vergleich","box-pp-topics","box-kern-rechenzentren","box-world-generation",
    "box-lastverteilung","box-fiskalbilanz"
  ];
  const missing = ids.filter(id=>!document.getElementById(id));
  const empty = ids.filter(id=>{ if(id === "box-organigram") return false; const b=document.getElementById(id); return b && !b.querySelector("svg"); });
  const lines = [];
  lines.push("selftest: "+ids.length+" Charts erwartet");
  lines.push(missing.length ? "FAIL missing box: "+missing.join(", ") : "Box-IDs: OK");
  lines.push(empty.length ? "FAIL ohne SVG: "+empty.join(", ") : "SVG-Render: OK");
  const cc = [];
  const q = s => document.querySelectorAll(s).length;
  const chk = (name, ok) => cc.push((ok?"ok ":"FAIL ")+name);
  chk("pp-matrix 18 Themen", q("#pp-matrix-wrap tbody tr")===18);
  chk("pp-pairs 7x7 + 1 Gold", q("#pp-pairs-wrap tbody tr")===7 && q("#pp-pairs-wrap td[style*='gold']")===1);
  const st = document.getElementById("pp-strongest");
  chk("pp-strongest gesetzt", !!st && st.textContent.indexOf("↔")>-1);
  chk("kern-rechenzentren 3 Balken", q("#box-kern-rechenzentren svg rect")===4);
  chk("world-generation 15 Balken", q("#box-world-generation svg rect")===16);
  chk("rz-simulator rendert", !!document.getElementById("rzOut") && q("#rzOut table")===1);
  chk("5 sortierbare Tabellen", q("table.sortable")===5);
  chk("skip-link vorhanden", !!document.querySelector(".skip-link"));
  chk("5 CSV-Buttons", q(".csv-btn")===5);
  chk("30 SVG mit role=img", q('svg[role="img"]')>=30);
  chk("organigramm baum", q("#box-organigram .org-node")>=9);
  chk("strom-arten 10 balken", q("#box-strom-arten svg rect")===11);
  chk("schuldenuhr vorhanden", !!document.getElementById("debtClock"));
  chk("sucheingabe vorhanden", !!document.getElementById("cardSearch"));
  chk("nach-oben-button vorhanden", !!document.getElementById("btnTop"));
  chk("permalinks gesetzt", q(".permalink")>10);
  chk("settings-transfer vorhanden", !!document.getElementById("btnSettingsExport") && !!document.getElementById("settingsImport"));
  chk("csp-meta vorhanden", !!document.querySelector('meta[http-equiv="Content-Security-Policy"]'));
  lines.push("Content: "+(cc.some(c=>c.indexOf("FAIL")===0) ? cc.filter(c=>c.indexOf("FAIL")===0).join("; ") : "OK ("+cc.length+" Checks)"));
  const unitFailures = [];
  let unitCount = 0;
  const checkUnit = (name, actual, expected) => {
    unitCount++;
    const same = (expected !== null && typeof expected === "object")
      ? JSON.stringify(actual) === JSON.stringify(expected)
      : actual === expected;
    if (!same) unitFailures.push(name + " (ist: " + JSON.stringify(actual) + ", soll: " + JSON.stringify(expected) + ")");
  };
  checkUnit("theme gültig", resolveThemeName("ozean"), "ozean");
  checkUnit("theme injection", resolveThemeName("<script>"), "papier");
  checkUnit("theme null", resolveThemeName(null), "papier");
  checkUnit("theme leer", resolveThemeName(""), "papier");
  checkUnit("zoom gültig", resolveZoomPercent("125"), 125);
  checkUnit("zoom obergrenze", resolveZoomPercent("999"), 150);
  checkUnit("zoom untergrenze", resolveZoomPercent("10"), 80);
  checkUnit("zoom müll", resolveZoomPercent("abc"), 100);
  checkUnit("zoom null", resolveZoomPercent(null), 100);
  checkUnit("size gültig", resolveTextSize("xl"), "xl");
  checkUnit("size ungültig", resolveTextSize("xxl"), "m");
  checkUnit("font gültig", resolveFontFamily("lesen"), "lesen");
  checkUnit("font ungültig", resolveFontFamily("comic-sans"), "sans");
  checkUnit("int tausender", formatGermanInteger(10162), "10.162");
  checkUnit("int klein", formatGermanInteger(907), "907");
  checkUnit("int NaN", formatGermanInteger(Number.NaN), "–");
  checkUnit("dezimal", formatGermanDecimal(260, 1), "260,0");
  checkUnit("dezimal rundung", formatGermanDecimal(2.2775, 1), "2,3");
  checkUnit("dezimal tausender", formatGermanDecimal(1234.56, 1), "1.234,6");
  checkUnit("dezimal infinit", formatGermanDecimal(Infinity, 1), "–");
  checkUnit("parse tausender", parseGermanNumber("10.162"), 10162);
  checkUnit("parse ca", parseGermanNumber("≈ 18"), 18);
  checkUnit("parse komma", parseGermanNumber("34,7"), 34.7);
  checkUnit("parse negativ", parseGermanNumber("-590 €/Kopf"), -590);
  checkUnit("parse text", parseGermanNumber("keine Zahl"), null);
  checkUnit("rz jahresenergie", calculateDataCenterScenario(100, 1.2).annualTerawattHours.toFixed(4), "1.0512");
  checkUnit("rz leistung", calculateDataCenterScenario(100, 1.2).totalMegawatt.toFixed(2), "120.00");
  checkUnit("rz null", calculateDataCenterScenario(0, 1.15), {itMegawatt:0,pueRatio:1.15,totalMegawatt:0,annualTerawattHours:0});
  checkUnit("rz NaN", calculateDataCenterScenario(Number.NaN, 1.15).totalMegawatt, 0);
  checkUnit("rz pue-klemme", calculateDataCenterScenario(100, 0).pueRatio, 1);
  checkUnit("csv einfach", rowsToCsv([["a","b"],["1","2"]]), "a;b\r\n1;2");
  checkUnit("csv semikolon", rowsToCsv([["x;y"]]), '"x;y"');
  checkUnit("csv quote", rowsToCsv([['sag "hi"']]), '"sag ""hi"""');
  checkUnit("csv umbruch", rowsToCsv([["a\nb"]]), '"a\nb"');
  checkUnit("csv leer", rowsToCsv([[]]), "");
  checkUnit("suche treffer", cardMatchesQuery("Biblis A + B Kernkraft", "biblis"), true);
  checkUnit("suche alle-tokens", cardMatchesQuery("Biblis", "biblis kern"), false);
  checkUnit("suche leer", cardMatchesQuery("beliebig", "   "), true);
  checkUnit("suche case", cardMatchesQuery("KERNKRAFT", "kernkraft"), true);
  checkUnit("co2 mix", calculateDataCenterEmissions(1, 350), 350000);
  checkUnit("co2 kern", calculateDataCenterEmissions(2, 12), 24000);
  checkUnit("co2 NaN", calculateDataCenterEmissions(Number.NaN, 350), 0);
  checkUnit("co2 negativ", calculateDataCenterEmissions(1, -5), 0);
  checkUnit("settings gültig", sanitizeSettingsImport({theme:"ozean",zoom:"125",size:"xl",font:"lesen"}), {theme:"ozean",zoom:125,size:"xl",font:"lesen"});
  checkUnit("settings feindlich", sanitizeSettingsImport({theme:"<img onerror=x>",zoom:"9999",size:"xxl",font:"x",extra:1}), {theme:"papier",zoom:150,size:"m",font:"sans"});
  checkUnit("settings null", sanitizeSettingsImport(null), null);
  checkUnit("settings array", sanitizeSettingsImport([]), null);
  checkUnit("wm zahl komma", wmZahl("27,9"), 27.9);
  checkUnit("wm zahl null", wmZahl(0), 0);
  checkUnit("wm zahl leer", Number.isNaN(wmZahl("")), true);
  checkUnit("wm zahl text", Number.isNaN(wmZahl("k.A.")), true);
  checkUnit("wm zahl negativ", Number.isNaN(wmZahl(-5)), true);
  checkUnit("wm zahl über 100", Number.isNaN(wmZahl(101)), true);
  checkUnit("wm ergebnisse fehlt", wmErgebnisse(undefined), []);
  checkUnit("wm ergebnisse array", wmErgebnisse([1, 2]), []);
  checkUnit("wm ergebnisse filter", wmErgebnisse({ "1": 30, "2": "", "3": "k.A.", "4": "12,5", "5": -1, "6": "200" }), [{ pid: "1", wert: 30 }, { pid: "4", wert: 12.5 }]);
  checkUnit("wm stand zukunft", wmStandLage("2026-12-27T10:00:00+01:00", new Date("2026-12-26T10:00:00+01:00")).veraltet, true);
  checkUnit("wm stand zukunft flag", wmStandLage("2026-12-27T10:00:00+01:00", new Date("2026-12-26T10:00:00+01:00")).zukunft, true);
  checkUnit("wm stand alt", wmStandLage("2026-12-01T10:00:00+01:00", new Date("2026-12-26T10:00:00+01:00")).veraltet, true);
  checkUnit("wm stand frisch", wmStandLage("2026-12-22T14:23:23+01:00", new Date("2026-12-26T10:00:00+01:00")).veraltet, false);
  checkUnit("wm stand fehlt", wmStandLage(null, new Date("2026-12-26T10:00:00+01:00")).veraltet, true);
  checkUnit("wm stand müll", wmStandLage("kein datum", new Date("2026-12-26T10:00:00+01:00")).veraltet, true);
  checkUnit("wm stand ungültig text", wmStand(new Date("kein datum")), "ohne Datum");
  checkUnit("wm tag null", wmTag(null), "");
  checkUnit("merkliste gültig", sanitizeMerkliste([{typ:"kapitel",id:"sec-i"},{typ:"diagramm",id:"box-abgabe"},{typ:"kapitel",id:"sec-i"}]), [{typ:"kapitel",id:"sec-i"},{typ:"diagramm",id:"box-abgabe"}]);
  checkUnit("merkliste feindlich", sanitizeMerkliste([{typ:"x",id:"sec-i"},{typ:"kapitel",id:"<b>"},"foo",null,{typ:"kapitel",id:"sec-ii"}]), [{typ:"kapitel",id:"sec-ii"}]);
  checkUnit("merkliste kein array", sanitizeMerkliste({typ:"kapitel",id:"sec-i"}), []);
  const wmTest = {
    a: { Parliament_ID: "0", Date: "2026-12-20", Results: { "1": 20, "2": "12,5" } },
    b: { Parliament_ID: "0", Date: "2026-12-01", Results: { "1": 22 } },
    c: { Parliament_ID: "1", Date: "2026-12-21", Results: { "1": 30 } },
    d: { Parliament_ID: "0", Date: "2026-11-20", Results: { "1": 18 } }
  };
  const wmReihen = wmVerlaufReihen(wmTest, "0", new Date("2026-11-25T00:00:00").getTime(), new Date("2026-12-26T00:00:00").getTime(), ["1", "2", "9"]);
  checkUnit("wm verlauf filter", wmReihen["1"].map(p => p.datum + ":" + p.wert), ["2026-12-01:22", "2026-12-20:20"]);
  checkUnit("wm verlauf partei", wmReihen["2"].map(p => p.wert), [12.5]);
  checkUnit("wm verlauf leer", wmReihen["9"], []);
  const wmTop = wmTrendParteien(wmTest, "0", new Date("2026-11-25T00:00:00").getTime(), new Date("2026-12-26T00:00:00").getTime(), 5);
  checkUnit("wm verlauf top", wmTop.map(p => p.pid + ":" + p.mittel), ["1:21", "2:12.5"]);
  checkUnit("wm verlauf top leer", wmTrendParteien({}, "0", 0, 1, 5), []);
  lines.push("Unit: " + (unitFailures.length ? "FAIL " + unitFailures.join("; ") : "OK (" + unitCount + " Tests)"));
  lines.push("Bereit in " + Math.round(window.performance.now()) + " ms (Parsen + Render bis Selftest)");
  const pre = document.createElement("pre");
  pre.style.cssText = "position:fixed;left:14px;bottom:14px;z-index:99;background:#0d1117;color:#7ee787;font:12px monospace;padding:12px 18px;border-radius:6px;max-width:74vw;white-space:pre-wrap;box-shadow:0 4px 18px rgba(0,0,0,.4);";
  pre.textContent = lines.join("\n  ");
  document.body.appendChild(pre);
  }
  if(FAKTEN.geladen) setTimeout(startSelftest, 100); else document.addEventListener("fakten:geladen", function(){ setTimeout(startSelftest, 100); }, {once:true});
})();

