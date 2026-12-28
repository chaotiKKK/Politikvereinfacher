/* ============================================================
   XV · WAHLMONITOR LIVE (api.dawum.de, ODC-ODbL)
   ============================================================ */
const WM = { daten: null, wahlen: null, fehler: null, letzte: null };
const WM_FARBEN = { "CDU/CSU": "#2b2b2b", "CDU": "#2b2b2b", "CSU": "#2b2b2b", "SPD": "#c0392b", "Grüne": "#2e7d32", "FDP": "#d4a017", "Linke": "#8e44ad", "AfD": "#1f6fb2", "BSW": "#b35c1e", "SSW": "#3b6ea5", "Freie Wähler": "#e67e22", "BVB/FW": "#e67e22" };
const WM_NAMEN = { "CDU/CSU": "CDU/CSU", "CDU": "CDU", "CSU": "CSU" };
const WM_MAX_ALTER_TAGE = 7; // Datenbank älter als 7 Tage gilt als nicht mehr aktuell
function wmEsc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
const WM_TZ = "Europe/Berlin";
function wmDatumLang(d){ return isNaN(d.getTime()) ? "ohne Datum" : d.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: WM_TZ }); }
function wmUhrzeit(d){ return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: WM_TZ }) + " Uhr"; }
function wmStand(d){ return isNaN(d.getTime()) ? "ohne Datum" : wmDatumLang(d) + ", " + wmUhrzeit(d); }
function wmTag(iso){ const t = String(iso == null ? "" : iso); return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t.split("-").reverse().join(".") : t; }
// Nur echte Prozentwerte: Zahl zwischen 0 und 100, sonst keine Angabe
function wmZahl(v){
  if(v == null || v === "") return NaN;
  const n = parseFloat(String(v).replace(",", "."));
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : NaN;
}
// Gültige Parteiergebnisse einer Umfrage; fehlende oder unbrauchbare Felder fallen raus
function wmErgebnisse(results){
  if(!results || typeof results !== "object" || Array.isArray(results)) return [];
  return Object.keys(results).map(pid => ({ pid: pid, wert: wmZahl(results[pid]) })).filter(e => Number.isFinite(e.wert));
}
// Stand der Datenbank: fehlend, in der Zukunft oder älter als 7 Tage gilt als nicht aktuell
function wmStandLage(lastUpd, jetzt){
  const d = lastUpd ? new Date(lastUpd) : null;
  const datum = (d && !isNaN(d.getTime())) ? d : null;
  const alterTage = datum ? (jetzt.getTime() - datum.getTime()) / 86400000 : Infinity;
  return { datum: datum, alterTage: alterTage, zukunft: !!datum && alterTage < 0, veraltet: !datum || alterTage > WM_MAX_ALTER_TAGE || alterTage < 0 };
}
// Verlauf: je Partei alle gültigen Umfragen im Zeitraum, aufsteigend nach Datum
function wmVerlaufReihen(surveys, parliamentKey, vonMs, bisMs, pids){
  const reihen = {};
  (pids || []).forEach(pid => { reihen[String(pid)] = []; });
  if(!surveys || typeof surveys !== "object" || Array.isArray(surveys)) return reihen;
  Object.keys(surveys).forEach(k => {
    const s = surveys[k];
    if(!s || typeof s !== "object" || Array.isArray(s) || String(s.Parliament_ID) !== String(parliamentKey)) return;
    const t = new Date(String(s.Date) + "T00:00:00").getTime();
    if(isNaN(t) || t < vonMs || t > bisMs) return;
    wmErgebnisse(s.Results).forEach(e => {
      if(!reihen[e.pid]) return;
      reihen[e.pid].push({ t: t, datum: String(s.Date), wert: e.wert });
    });
  });
  Object.keys(reihen).forEach(pid => reihen[pid].sort((a, b) => a.t - b.t));
  return reihen;
}
function wmTrendParteien(surveys, parliamentKey, vonMs, bisMs, maxN){
  const summen = {}, anzahl = {};
  if(!surveys || typeof surveys !== "object" || Array.isArray(surveys)) return [];
  Object.keys(surveys).forEach(k => {
    const s = surveys[k];
    if(!s || typeof s !== "object" || Array.isArray(s) || String(s.Parliament_ID) !== String(parliamentKey)) return;
    const t = new Date(String(s.Date) + "T00:00:00").getTime();
    if(isNaN(t) || t < vonMs || t > bisMs) return;
    wmErgebnisse(s.Results).forEach(e => {
      summen[e.pid] = (summen[e.pid] || 0) + e.wert;
      anzahl[e.pid] = (anzahl[e.pid] || 0) + 1;
    });
  });
  return Object.keys(summen)
    .map(pid => ({ pid: pid, mittel: summen[pid] / anzahl[pid], anzahl: anzahl[pid] }))
    .sort((a, b) => b.mittel - a.mittel)
    .slice(0, maxN || 5);
}
function wmVerlaufZeichnen(host, surveys, parliamentKey, db, parties){
  if(!host) return;
  host.innerHTML = "";
  const trendSel = document.getElementById("wmTrend");
  const monate = +(trendSel ? trendSel.value : 12) || 12;
  const bis = db.getTime();
  const start = new Date(db.getTime());
  const zielTag = start.getDate();
  start.setDate(1);
  start.setMonth(start.getMonth() - monate);
  const letzterTag = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  start.setDate(Math.min(zielTag, letzterTag));
  const von = start.getTime();
  const top = wmTrendParteien(surveys, parliamentKey, von, bis, 5).map(p => ({
    pid: p.pid,
    wert: p.mittel,
    name: (parties[p.pid] && (parties[p.pid].Shortcut || parties[p.pid].Name)) || ("Partei " + p.pid)
  }));
  const pids = top.map(p => p.pid);
  const reihen = wmVerlaufReihen(surveys, parliamentKey, von, bis, pids);
  const maxPunkte = pids.reduce((m, pid) => Math.max(m, (reihen[pid] || []).length), 0);
  const h4 = document.createElement("h4");
  h4.textContent = "Verlauf der letzten " + monate + " Monate ";
  const xref = document.createElement("span");
  xref.className = "xref";
  xref.textContent = top.length ? top.map(p => p.name).join(" · ") : "keine Umfragen";
  h4.appendChild(xref);
  host.appendChild(h4);
  const hint = document.createElement("div");
  hint.className = "wm-hint";
  if(!maxPunkte || !top.length){
    hint.textContent = "Im gewählten Zeitraum liegen keine Umfragen für dieses Parlament vor.";
    host.appendChild(hint);
    return;
  }
  const W = 820, H = 300, padL = 44, padR = 14, padT = 26, padB = 34;
  const gx = W - padL - padR, gy = H - padT - padB;
  let maxWert = 0;
  pids.forEach(pid => (reihen[pid] || []).forEach(pt => { if(pt.wert > maxWert) maxWert = pt.wert; }));
  const hi = Math.max(10, Math.ceil((maxWert + 2) / 5) * 5);
  const X = t => padL + gx * (t - von) / Math.max(1, bis - von);
  const Y = v => padT + gy - (v / hi) * gy;
  const svg = el("svg", { viewBox: "0 0 " + W + " " + H }, host);
  svgAccessible(svg, "Umfrageverlauf der letzten " + monate + " Monate", top.map(p => p.name + " im Schnitt " + p.wert.toFixed(1).replace(".", ",") + " Prozent").join(", "));
  for(let s = 0; s <= 5; s++){
    const v = hi * s / 5, y = Y(v);
    el("line", { x1: padL, y1: y, x2: W - padR, y2: y, "class": "gridline" }, svg);
    el("text", { x: padL - 6, y: y + 3, "text-anchor": "end", "font-size": 10 }, svg).textContent = (v % 1 ? v.toFixed(1).replace(".", ",") : String(v));
  }
  for(let i = 0; i <= 4; i++){
    const t = von + (bis - von) * i / 4;
    const lab = new Date(t).toLocaleDateString("de-DE", { month: "short", year: "2-digit", timeZone: WM_TZ });
    el("text", { x: X(t), y: H - 10, "text-anchor": i === 0 ? "start" : (i === 4 ? "end" : "middle"), "font-size": 10 }, svg).textContent = lab;
  }
  const palette = ["#7a5aa6", "#2b6ea5", "#c0392b", "#2e6e5e", "#b9953f"];
  top.forEach((p, idx) => {
    const pts = reihen[p.pid] || [];
    const col = WM_FARBEN[p.name] || palette[idx % palette.length];
    const lx = padL + idx * (gx / top.length);
    el("rect", { x: lx, y: 2, width: 9, height: 9, rx: 2, fill: col }, svg);
    el("text", { x: lx + 13, y: 10, "font-size": 10, fill: S.ink }, svg).textContent = p.name;
    if(!pts.length) return;
    if(pts.length > 1){
      const dstr = pts.map((pt, i) => (i ? "L" : "M") + X(pt.t).toFixed(1) + "," + Y(pt.wert).toFixed(1)).join(" ");
      el("path", { d: dstr, fill: "none", stroke: col, "stroke-width": 2 }, svg);
    }
    pts.forEach(pt => {
      const c = el("circle", { cx: X(pt.t).toFixed(1), cy: Y(pt.wert).toFixed(1), r: pts.length > 1 ? 2.4 : 3.2, fill: col }, svg);
      const ttl = ns("title");
      ttl.textContent = p.name + " · " + wmTag(pt.datum) + " · " + pt.wert.toFixed(1).replace(".", ",") + " %";
      c.appendChild(ttl);
    });
  });
  hint.textContent = "Jeder Punkt ist eine Umfrage. Linien verbinden Umfragen derselben Partei; eine Partei erscheint nur in Umfragen, die sie nennen. Gezeigt werden die Top-Parteien nach dem Schnitt oben.";
  host.appendChild(hint);
}
/* Bundesländer-Übersicht: je Land die letzte gültige Umfrage als kleiner Donut. */
function wmLaenderZeichnen(){
  const host = document.getElementById("wmLaender");
  if(!host || !WM.daten) return;
  const d = WM.daten;
  const parties = (d.Parties && typeof d.Parties === "object" && !Array.isArray(d.Parties)) ? d.Parties : {};
  const inst = (d.Institutes && typeof d.Institutes === "object" && !Array.isArray(d.Institutes)) ? d.Institutes : {};
  const surveys = (d.Surveys && typeof d.Surveys === "object" && !Array.isArray(d.Surveys)) ? d.Surveys : {};
  const lastUpd = (d.Database && typeof d.Database === "object" && d.Database.Last_Update) || null;
  const lage = wmStandLage(lastUpd, new Date());
  const list = (WM.wahlen && WM.wahlen.parlamente || []).filter(p => String(p.schluessel) !== "0");
  if(!list.length){ host.innerHTML = '<div class="wm-hint">Keine Bundesländer-Konfiguration geladen.</div>'; return; }
  const PALETTE = ["#c0392b","#2e6e5e","#b9953f","#1c2640","#7a5aa6","#2b6ea5"];
  const fmt = v => v.toFixed(1).replace(".", ",");
  let html = "";
  list.forEach(p => {
    const key = String(p.schluessel);
    let latest = null;
    Object.keys(surveys).forEach(k => {
      const s = surveys[k];
      if(!s || typeof s !== "object" || Array.isArray(s) || String(s.Parliament_ID) !== key) return;
      const dt = new Date(String(s.Date) + "T00:00:00");
      if(isNaN(dt.getTime()) || !wmErgebnisse(s.Results).length) return;
      if(!latest || dt > latest._dt){ latest = s; latest._dt = dt; }
    });
    const name = wmEsc(p.name || ("Land " + key));
    const when = p.naechste_wahl ? ("Wahl " + p.naechste_wahl) : "Wahl offen";
    if(!latest || lage.veraltet){
      html += '<div class="laender-card"><div class="laender-head"><span class="laender-name">' + name + '</span><span class="laender-when">' + wmEsc(when) + '</span></div><div class="laender-date">Keine aktuellen Live-Daten</div></div>';
      return;
    }
    const res = wmErgebnisse(latest.Results).map(e => ({
      pid: e.pid,
      name: (parties[e.pid] && (parties[e.pid].Shortcut || parties[e.pid].Name)) || ("Partei " + e.pid),
      v: e.wert
    })).sort((a, b) => b.v - a.v);
    if(!res.length){ html += '<div class="laender-card"><div class="laender-head"><span class="laender-name">' + name + '</span><span class="laender-when">' + wmEsc(when) + '</span></div><div class="laender-date">Keine gültigen Werte</div></div>'; return; }
    const top = res.slice(0, 5);
    const sum = top.reduce((s, x) => s + x.v, 0) || 1;
    const cx = 60, cy = 60, R = 44, r0 = 28;
    let a0 = -Math.PI / 2, paths = "";
    top.forEach((x, i) => {
      const color = WM_FARBEN[x.name] || PALETTE[i % PALETTE.length];
      const a1 = a0 + (x.v / sum) * Math.PI * 2;
      const large = (a1 - a0) > Math.PI ? 1 : 0;
      const x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0);
      const x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
      const ix0 = cx + r0 * Math.cos(a1), iy0 = cy + r0 * Math.sin(a1);
      const ix1 = cx + r0 * Math.cos(a0), iy1 = cy + r0 * Math.sin(a0);
      const dstr = 'M' + x0.toFixed(2) + ',' + y0.toFixed(2) + ' A' + R + ',' + R + ' 0 ' + large + ' 1 ' + x1.toFixed(2) + ',' + y1.toFixed(2) + ' L' + ix0.toFixed(2) + ',' + iy0.toFixed(2) + ' A' + r0 + ',' + r0 + ' 0 ' + large + ' 0 ' + ix1.toFixed(2) + ',' + iy1.toFixed(2) + ' Z';
      paths += '<path d="' + dstr + '" fill="' + color + '"><title>' + wmEsc(x.name) + ' ' + fmt(x.v) + ' %</title></path>';
      a0 = a1;
    });
    const legend = top.slice(0, 3).map((x, i) => '<li><i style="background:' + (WM_FARBEN[x.name] || PALETTE[i % PALETTE.length]) + '"></i>' + wmEsc(x.name) + ' ' + fmt(x.v) + ' %</li>').join("");
    const instName = (inst[latest.Institute_ID] && inst[latest.Institute_ID].Name) || "";
    const aria = name + ": " + top.slice(0, 3).map(x => x.name + " " + fmt(x.v) + " Prozent").join(", ");
    html += '<div class="laender-card"><div class="laender-head"><span class="laender-name">' + name + '</span><span class="laender-when">' + wmEsc(when) + '</span></div>' +
      '<svg viewBox="0 0 120 120" role="img" aria-label="' + wmEsc(aria) + '">' + paths +
      '<text x="60" y="58" text-anchor="middle" font-size="15" font-weight="700" font-family="var(--mono)" fill="var(--ink)">' + fmt(res[0].v) + '%</text>' +
      '<text x="60" y="71" text-anchor="middle" font-size="7" font-family="var(--mono)" fill="var(--muted)">' + wmEsc(res[0].name) + '</text></svg>' +
      '<ul class="laender-legend">' + legend + '</ul>' +
      '<span class="laender-date">Letzte Umfrage: ' + wmEsc(wmTag(latest.Date)) + (instName ? " · " + wmEsc(instName) : "") + '</span>' +
      '<button class="laender-open" type="button" data-parl="' + key + '">Im Wahlmonitor ansehen →</button></div>';
  });
  host.innerHTML = html;
  host.querySelectorAll(".laender-open").forEach(btn => btn.addEventListener("click", () => {
    const sel = document.getElementById("wmParl");
    if(sel){ sel.value = btn.getAttribute("data-parl"); wmZeichnen(); }
  }));
}
function wmInit(){
  const sel = document.getElementById("wmParl"); if(!sel) return;
  fetch("data/wahlen.json", { cache: "no-store" })
    .then(r => { if(!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(d => {
      WM.wahlen = d;
      sel.textContent = "";
      (d.parlamente || []).forEach(p => {
        const o = document.createElement("option"); o.value = p.schluessel; o.textContent = p.name + (p.naechste_wahl ? " (Wahl " + p.naechste_wahl + ")" : ""); sel.appendChild(o);
      });
      if(!sel.value && sel.options.length) sel.selectedIndex = 0;
      wmLaden();
    })
    .catch(err => { WM.fehler = err; wmStatus("Keine Live-Daten", "leer", "Die Wahl-Konfiguration (data/wahlen.json) wurde nicht geladen. (" + (err.message || String(err)) + ")"); });
  sel.addEventListener("change", wmZeichnen);
  const win = document.getElementById("wmWin"); if(win) win.addEventListener("change", wmZeichnen);
  const trend = document.getElementById("wmTrend"); if(trend) trend.addEventListener("change", wmZeichnen);
  const rl = document.getElementById("wmReload"); if(rl) rl.addEventListener("click", wmLaden);
}
function wmStatus(t, art, zusatz){
  const s = document.getElementById("wmStatus"); if(!s) return;
  s.textContent = t;
  s.className = "wm-status" + (art === "leer" ? " wm-leer" : "");
  if(art === "leer" && zusatz){ const z = document.createElement("span"); z.className = "wm-zu"; z.textContent = zusatz; s.appendChild(z); }
}
function wmLaden(){
  const btn = document.getElementById("wmReload"); if(btn) btn.disabled = true;
  wmStatus("Lade Live-Daten von api.dawum.de …");
  fetch("https://api.dawum.de/", { cache: "no-store" })
    .then(r => { if(!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(d => { if(!d || typeof d !== "object" || Array.isArray(d)) throw new Error("Antwort enthält keine Datenbank"); WM.daten = d; WM.fehler = null; if(btn) btn.disabled = false; wmZeichnen(); wmLaenderZeichnen(); })
    .catch(err => {
      WM.fehler = err; WM.daten = null; if(btn) btn.disabled = false;
      wmStatus("Keine Live-Daten", "leer", "Der Abruf bei api.dawum.de ist fehlgeschlagen. Ohne Live-Daten werden keine Zahlen angezeigt. (" + (err.message || String(err)) + ")");
      const out = document.getElementById("wmOut"); if(out) out.textContent = "";
      const trendOut = document.getElementById("wmTrendOut"); if(trendOut) trendOut.innerHTML = "";
      const src = document.getElementById("wmSrc"); if(src) src.textContent = "";
    });
}
function wmZeichnen(){
  const sel = document.getElementById("wmParl"), win = document.getElementById("wmWin"), out = document.getElementById("wmOut"), src = document.getElementById("wmSrc"), trendOut = document.getElementById("wmTrendOut");
  if(trendOut) trendOut.innerHTML = "";
  if(!sel || !out || !WM.daten) return;
  const d = WM.daten;
  const days = +(win ? win.value : 30);
  const lastUpd = (d.Database && typeof d.Database === "object" && d.Database.Last_Update) || null;
  const lage = wmStandLage(lastUpd, new Date());
  const lastUpdD = lage.datum;
  const db = lastUpdD || new Date();
  const cutoff = new Date(db.getTime() - days * 86400000);
  const parties = (d.Parties && typeof d.Parties === "object" && !Array.isArray(d.Parties)) ? d.Parties : {};
  const inst = (d.Institutes && typeof d.Institutes === "object" && !Array.isArray(d.Institutes)) ? d.Institutes : {};
  const surveys = (d.Surveys && typeof d.Surveys === "object" && !Array.isArray(d.Surveys)) ? d.Surveys : {};
  const imFenster = [];
  Object.keys(surveys).forEach(k => {
    const s = surveys[k];
    if(!s || typeof s !== "object" || Array.isArray(s) || String(s.Parliament_ID) !== String(sel.value)) return;
    const dt = new Date(String(s.Date) + "T00:00:00");
    if(isNaN(dt.getTime()) || dt < cutoff || dt > db) return; // kein gültiges Datum, vor dem Fenster oder nach dem Stand der Datenbank
    if(!wmErgebnisse(s.Results).length) return; // Umfrage ohne gültige Zahlen zählt nicht mit
    imFenster.push(s);
  });
  imFenster.sort((a, b) => String(b.Date).localeCompare(String(a.Date)));
  if(src){
    const lic = (d.Database && d.Database.License) || {};
    src.textContent = "Quelle: " + ((d.Database && d.Database.Publisher) || "dawum.de") + " · Lizenz " + (lic.Shortcut || "ODC-ODbL") + " · Stand der Datenbank: " + (lastUpdD ? wmStand(lastUpdD) : "ohne Angabe") + " · Abruf: " + wmStand(new Date());
  }
  out.textContent = "";
  if(lage.veraltet){
    wmStatus("Keine Live-Daten", "leer",
      !lastUpdD ? "Die Datenbank von dawum.de hat kein gültiges Stand-Datum. Ob die Daten aktuell sind, ist nicht prüfbar. Deshalb werden keine Zahlen angezeigt."
      : lage.zukunft ? "Das Stand-Datum der Datenbank von dawum.de liegt in der Zukunft (" + wmStand(lastUpdD) + "). Ob die Daten aktuell sind, ist nicht prüfbar. Deshalb werden keine Zahlen angezeigt."
      : "Die Datenbank von dawum.de ist zuletzt am " + wmStand(lastUpdD) + " aktualisiert worden. Das ist länger als " + WM_MAX_ALTER_TAGE + " Tage her. Deshalb werden keine Zahlen angezeigt.");
    return;
  }
  if(!Object.keys(surveys).length){
    wmStatus("Keine Live-Daten", "leer", "Die Datenbank von dawum.de enthält keine Umfragen. Deshalb werden keine Zahlen angezeigt.");
    return;
  }
  wmVerlaufZeichnen(trendOut, surveys, sel.value, db, parties);
  if(!imFenster.length){
    wmStatus("Keine Live-Daten", "leer", "In den letzten " + days + " Tagen liegt für dieses Parlament keine Umfrage mit gültigen Zahlen vor. Die Datenbank ist aktuell (Stand: " + wmStand(db) + ").");
    return;
  }
  // Schnitt: jede Umfrage zählt gleich
  const summen = {}, anzahl = {};
  imFenster.forEach(s => {
    wmErgebnisse(s.Results).forEach(e => {
      summen[e.pid] = (summen[e.pid] || 0) + e.wert; anzahl[e.pid] = (anzahl[e.pid] || 0) + 1;
    });
  });
  const ids = Object.keys(summen);
  const schnitt = ids.map(pid => ({
    pid: pid,
    name: (parties[pid] && (parties[pid].Shortcut || parties[pid].Name)) || ("Partei " + pid),
    anzahl: anzahl[pid],
    wert: summen[pid] / anzahl[pid] // nur Umfragen, die die Partei nennen
  }));
  schnitt.sort((a, b) => b.wert - a.wert);
  wmStatus("Stand: " + wmStand(db) + " · " + imFenster.length + " Umfrage(n) in den letzten " + days + " Tagen");
  const maxW = Math.max.apply(null, schnitt.map(p => p.wert).concat([1]));
  let h = '<h4 style="margin:12px 0 2px;">Schnitt der letzten ' + days + ' Tage</h4><div class="wm-bars">';
  schnitt.filter(p => p.wert >= 0.05).forEach(p => {
    const col = WM_FARBEN[p.name] || "#7a7a7a";
    h += '<div class="wm-bar"><span>' + wmEsc(p.name) + '</span><span class="tr"><i style="width:' + (p.wert / maxW * 100).toFixed(1) + '%; background:' + col + '"></i></span><span class="v">' + p.wert.toFixed(1).replace(".", ",") + ' %</span></div>';
  });
  h += '</div>';
  h += '<div class="wm-hint">Jede Umfrage zählt gleich. Eine Partei zählt nur in den Umfragen, die sie nennen. Fehlt eine Partei in einer Umfrage, wird sie dort nicht mit 0 % gewertet.</div>';
  h += '<h4 style="margin:14px 0 2px;">Verwendete Umfragen <span class="xref">' + imFenster.length + '</span></h4><div class="table-wrap"><table><thead><tr><th>Datum</th><th>Institut</th><th>Parteien (nur genannte)</th></tr></thead><tbody>';
  imFenster.forEach(s => {
    const r = wmErgebnisse(s.Results).map(e => ((parties[e.pid] && (parties[e.pid].Shortcut || parties[e.pid].Name)) || e.pid) + ' ' + String(e.wert).replace(".", ",")).join(' · ');
    const instName = (inst[s.Institute_ID] && inst[s.Institute_ID].Name) || (s.Institute_ID ? s.Institute_ID : "ohne Angabe");
    h += '<tr><td>' + wmEsc(wmTag(s.Date)) + '</td><td>' + wmEsc(instName) + '</td><td>' + wmEsc(r) + '</td></tr>';
  });
  h += '</tbody></table></div>';
  out.innerHTML = h;
}

