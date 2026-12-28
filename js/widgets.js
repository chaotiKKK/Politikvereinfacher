// ============================================================
// KIPPHEBEL — animierte Waage im Header (requestAnimationFrame)
// ============================================================
(function(){
  const EXP=170, TAX=140;
  const norm = x => (x-100)/(270-100);
  const tilt = (norm(TAX)-norm(EXP)) * 34;
  const beam=document.getElementById("beamInner");
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let t=0, done=false;
  function step(){
    if(!reduce){
      t+=.03;
      const rock = Math.sin(t*1.1)*3.5 * Math.max(0, 1-t/2.2);
      const settle = tilt * Math.min(1, Math.max(0,(t-1.6)/0.9));
      const deg = rock + settle;
      beam.style.transform=`rotate(${deg}deg)`;
      if(t<6) requestAnimationFrame(step);
    } else {
      beam.style.transform=`rotate(${tilt}deg)`;
    }
    if(!done && t>3){ done=true; document.getElementById("verdict").textContent="Die Waage kippt Richtung Ausgaben — der Bund lebt über seine Verhältnisse."; }
  }
  if(reduce){ beam.style.transform=`rotate(${tilt}deg)`; done=true; }
  else requestAnimationFrame(step);
})();

// ============================================================
// AUSGABEN-SIMULATOR (debounced)
// ============================================================
(function(){
  const grow = document.getElementById("simGrow"), gv = document.getElementById("simGrowV"), out = document.getElementById("simOut");
  if(!grow || !out) return;
  const euro = x => x.toFixed(1).replace(".",",");
  function draw(){
    const g = +grow.value/100;
    gv.innerHTML = grow.value.replace(".",",")+"&thinsp;%";
    const a0 = faktWert("II-4"), t0 = faktWert("II-8");
    if(a0 === null || t0 === null){ out.innerHTML = '<div class="chart-note fact-offen">Daten nicht geladen – Rechnung nicht möglich.</div>'; return; }
    let A = a0, T = t0, cum = 0;
    const years = [];
    for(let y=2026; y<=2030; y++){
      A *= 1+g; T *= 1.03; const d = A-T; cum += d;
      years.push({y,A,T,d,cum});
    }
    let h = "<table><thead><tr><th>Jahr</th><th>Ausgaben (Mrd. €)</th><th>Steuern +3 % (Mrd. €)</th><th>Lücke (Mrd. €)</th><th>kumuliert (Mrd. €)</th></tr></thead><tbody>";
    years.forEach(r=>{
      h += "<tr><td>"+r.y+"</td><td>"+euro(r.A)+"</td><td>"+euro(r.T)+"</td><td class='em' style='color:var(--red)'>"+euro(r.d)+"</td><td>"+euro(r.cum)+"</td></tr>";
    });
    h += "</tbody></table>";
    out.innerHTML = h;
  }
  grow.addEventListener("input", debounce(draw, 50));
  document.addEventListener("fakten:geladen", draw);
  draw();
})();

// ============================================================
// RZ-SIMULATOR (debounced)
// ============================================================
(function(){
  const mw = document.getElementById("rzMW"), pue = document.getElementById("rzPUE"), out = document.getElementById("rzOut");
  if(!mw || !pue || !out) return;
  const mwv = document.getElementById("rzMWV"), puev = document.getElementById("rzPUEV");
  const mixSelect = document.getElementById("rzMix"), mixView = document.getElementById("rzMixV");
  const SCENARIO_TERRAWATT_HOURS = [["Biblis A + B",18.5],["Isar 2 · Emsland · GKN 2",34.7],["Neubau EPR-1600",12.1]];
  function draw(){
    const scenario = calculateDataCenterScenario(Number.parseFloat(mw.value), Number.parseFloat(pue.value));
    const rawGrams = mixSelect ? Number.parseFloat(mixSelect.value) : Number.NaN;
    const gramsPerKwh = Number.isFinite(rawGrams) ? rawGrams : 350;
    if(mwv) mwv.innerHTML = formatGermanInteger(scenario.itMegawatt)+"&thinsp;MW";
    if(puev) puev.textContent = formatGermanDecimal(scenario.pueRatio, 2);
    if(mixView) mixView.textContent = formatGermanInteger(gramsPerKwh)+" g";
    const totalDisplay = formatGermanDecimal(scenario.totalMegawatt, 1);
    const annualDisplay = formatGermanDecimal(scenario.annualTerawattHours, 2);
    const emissionTonnes = calculateDataCenterEmissions(scenario.annualTerawattHours, gramsPerKwh);
    let h = "<table><thead><tr><th>Szenario (TWh/Jahr)</th><th>Zentren à "+formatGermanInteger(scenario.itMegawatt)+"&thinsp;MW IT</th></tr></thead><tbody>";
    h += "<tr><td>Gesamtleistung / Jahresverbrauch</td><td class='em'>"+totalDisplay+"&thinsp;MW · "+annualDisplay+"&thinsp;TWh</td></tr>";
    h += "<tr><td>CO₂ pro Jahr ("+formatGermanInteger(gramsPerKwh)+"&thinsp;g/kWh)</td><td class='em'>≈ "+formatGermanInteger(emissionTonnes)+"&thinsp;t</td></tr>";
    SCENARIO_TERRAWATT_HOURS.forEach(entry=>{
      const centerCount = scenario.annualTerawattHours > 0 ? entry[1]/scenario.annualTerawattHours : 0;
      h += "<tr><td>"+entry[0]+" ("+formatGermanDecimal(entry[1], 1)+")</td><td class='em'>≈ "+formatGermanDecimal(centerCount, 1)+"</td></tr>";
    });
    h += "</tbody></table>";
    out.innerHTML = h;
  }
  mw.addEventListener("input", debounce(draw, 50));
  pue.addEventListener("input", debounce(draw, 50));
  if (mixSelect) mixSelect.addEventListener("change", debounce(draw, 50));
  draw();
})();
