/* ============================================================
    BILANZ — leichtgewichtiges, eigenes SVG-Chart-System (offline)
    Optimiert: Lazy Loading via IntersectionObserver, SVG-A11y
    ============================================================ */
const S = {
  ink:"#1c2640", red:"#c0392b", green:"#2e6e5e", gold:"#b9953f",
  muted:"#66778f", line:"#ddd5c4", softRed:"#e8c9c2", softGreen:"#cfe0da"
};

function ns(t){ return document.createElementNS("http://www.w3.org/2000/svg", t); }
function el(tag, attrs, parent){
  const n = ns(tag);
  for(const k in attrs) n.setAttribute(k, attrs[k]);
  if(parent) parent.appendChild(n);
  return n;
}

/* ---------- SVG Accessibility Helper ---------- */
function svgAccessible(svg, label, description){
  if(!svg) return;
  let name = String(label == null ? "" : label);
  if(/^box-/.test(name)){
    const box = svg.closest ? svg.closest(".chart-box, .wirk-map") : null;
    const card = box && box.closest(".card");
    const cap = box && box.previousElementSibling && box.previousElementSibling.classList.contains("chart-cap") ? box.previousElementSibling.textContent : "";
    const heading = card && card.querySelector("h3") ? card.querySelector("h3").textContent : "";
    name = String(cap || heading || label).replace("¶", "").replace(/\s+/g, " ").trim() || name;
  }
  svg.setAttribute("role","img");
  svg.setAttribute("aria-label", name);
  svg.setAttribute("focusable","false");
  const title = ns("title"); title.textContent = name; svg.appendChild(title);
  if(description){ const desc = ns("desc"); desc.textContent = description; svg.appendChild(desc); }
}

/* ---------- Gemeinsame Titel-Helfer für Kapitel und Diagramme ---------- */
function kapitelName(sec){
  if(!sec) return "";
  const heading = sec.querySelector(".phase-tag h2");
  if(!heading) return "";
  const copy = heading.cloneNode(true);
  copy.querySelectorAll(".xref").forEach(x => x.remove());
  return copy.textContent.replace(/\s+/g, " ").trim();
}
function diagrammName(host){
  if(!host) return "";
  const cap = host.previousElementSibling && host.previousElementSibling.classList.contains("chart-cap") ? host.previousElementSibling.textContent : "";
  const card = host.closest(".card");
  const heading = card && card.querySelector("h3");
  return String(cap || (heading && heading.textContent) || "Diagramm").replace("¶", "").replace(/\s+/g, " ").trim() || "Diagramm";
}

/* ---------- Debounce Utility ---------- */
function debounce(fn, ms){ let t; return function(...args){ clearTimeout(t); t = setTimeout(()=>fn.apply(this,args),ms); }; }
function formatStandDatum(raw){
  const s = String(raw || "").trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? (m[3] + "." + m[2] + "." + m[1]) : (s || "ohne Angabe");
}

/* ---------- FAKTEN: Werte aus data/fakten.json ---------- */
const FAKTEN = { geladen:false, byId:{}, stand:null, fehler:null };
const OFFEN_TEXT = "Offen – kein belegter Wert";
const OFFEN_TITEL = "Status: offen. Für diese Zahl liegt keine belegte Quelle vor, deshalb wird kein Wert angezeigt.";
function fakt(id){ return FAKTEN.byId[id] || null; }
function faktWert(id){
  const f = fakt(id);
  return f && f.status !== "offen" && typeof f.wert === "number" && Number.isFinite(f.wert) ? f.wert : null;
}
function faktPct(id){
  const f = fakt(id);
  if(!f || f.status === "offen") return null;
  const m = String(f.anzeige || "").match(/(\d+,\d+)\s*%\s*BIP/);
  return m ? parseFloat(m[1].replace(",", ".")) : null;
}
function faktHinweis(el, text, titel){
  el.textContent = text;
  el.title = titel || "";
  el.classList.add("fact-offen");
  el.classList.remove("fact-up", "fact-down");
}
function applyFakten(data){
  FAKTEN.byId = {};
  const kapitel = (data && data.kapitel) || {};
  Object.keys(kapitel).forEach(k => (kapitel[k] || []).forEach(f => { if(f && f.id) FAKTEN.byId[f.id] = f; }));
  FAKTEN.geladen = true;
  FAKTEN.stand = data.stand_pruefung || null;
  document.querySelectorAll("[data-fakten]").forEach(el => {
    const id = el.getAttribute("data-fakten");
    const feld = el.getAttribute("data-feld") || "anzeige";
    const f = fakt(id);
    if(!f){ faktHinweis(el, "Daten fehlen", "Eintrag " + id + " fehlt in data/fakten.json"); return; }
    if(f.status === "offen" || (typeof f.wert !== "number" && f.anzeige == null)){
      faktHinweis(el, OFFEN_TEXT, OFFEN_TITEL + " (" + id + ")");
      return;
    }
    let txt;
    if(feld === "mrd"){ txt = typeof f.wert === "number" ? (f.wert / 1e9).toFixed(1).replace(".", ",") : null; }
    else if(feld === "bip"){ const p = faktPct(id); txt = p === null ? null : p.toFixed(2).replace(".", ","); }
    else if(feld === "pct"){ txt = f.wert.toFixed(1).replace(".", ","); }
    else if(feld === "pct2024"){ const m = String(f.anzeige || "").match(/2024:\s*(\d+,\d+)\s*%/); txt = m ? m[1] : null; }
    else { txt = feld === "anteil" ? (f.anzeige_anteil || null) : (f.anzeige != null ? String(f.anzeige) : null); }
    if(!txt){
      if(feld === "anteil" || feld === "mrd" || feld === "bip" || feld === "pct2024"){ faktHinweis(el, OFFEN_TEXT, "Kein Wert für " + feld + " belegt (" + id + ")"); return; }
      txt = new Intl.NumberFormat("de-DE", {maximumFractionDigits:2}).format(f.wert);
    }
    el.textContent = txt;
    el.classList.remove("fact-offen");
    el.title = "Quelle: " + (f.quelle || "—") + " · Stand: " + (f.stand || "—") + " · Status: " + (f.status || "—");
    el.setAttribute("data-status", f.status || "");
  });
  document.querySelectorAll("[data-delta-from][data-delta-to]").forEach(el => {
    const a = faktWert(el.getAttribute("data-delta-from"));
    const b = faktWert(el.getAttribute("data-delta-to"));
    el.classList.remove("up", "down");
    if(a === null || b === null){ faktHinweis(el, OFFEN_TEXT, OFFEN_TITEL); return; }
    const d = Math.round((b - a) * 100) / 100;
    const s = Math.abs(d).toFixed(1).replace(".", ",");
    el.textContent = (d > 0 ? "+" : d < 0 ? "−" : "±") + s;
    el.classList.add(d > 0 ? "down" : d < 0 ? "up" : "");
    el.title = "Δ = " + el.getAttribute("data-delta-to") + " − " + el.getAttribute("data-delta-from") + " (Soll-Werte aus data/fakten.json)";
  });
  document.dispatchEvent(new CustomEvent("fakten:geladen"));
}
function zeigeAppBanner(id, text, actionLabel, actionFn){
  let b = document.getElementById(id);
  if(!b){ b = document.createElement("div"); b.id = id; b.className = "app-banner print-hide"; b.setAttribute("role","status"); b.setAttribute("aria-live","polite"); b.setAttribute("aria-atomic","true"); document.body.appendChild(b); }
  b.textContent = "";
  const s = document.createElement("span"); s.textContent = text; b.appendChild(s);
  if(actionLabel){ const btn = document.createElement("button"); btn.type = "button"; btn.className = "btn"; btn.textContent = actionLabel; btn.addEventListener("click", actionFn); b.appendChild(btn); }
  b.hidden = false;
}
function versteckeAppBanner(id){ const b = document.getElementById(id); if(b) b.hidden = true; }
const REMOTE_FAKTEN_URL = "https://raw.githubusercontent.com/chaotiKKK/Politikvereinfacher/main/data/fakten.json";
function pruefeRemoteFakten(lokal){
  if(!navigator.onLine) return;
  fetch(REMOTE_FAKTEN_URL, {cache:"no-cache"})
    .then(r => { if(!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(remote => {
      if(!remote || !remote.kapitel) return;
      const neu = String(remote.stand_pruefung || "");
      if(neu && neu !== String(lokal && lokal.stand_pruefung || "")){
        applyFakten(remote);
        Object.keys(chartInitFns).forEach(id => {
          const b = document.getElementById(id);
          if(b && (b.querySelector("svg") || b.querySelector(".chart-note"))){ try{ chartInitFns[id](); }catch(e){} }
        });
      }
    }).catch(function(){});
}
function ladeFakten(){
  return fetch("data/fakten.json", {cache:"no-store"})
    .then(r => { if(!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(data => { versteckeAppBanner("offlineBanner"); applyFakten(data); pruefeRemoteFakten(data); return data; })
    .catch(err => {
      FAKTEN.fehler = err;
      document.querySelectorAll("[data-fakten], [data-delta-from]").forEach(el => {
        faktHinweis(el, "Daten nicht geladen", "data/fakten.json konnte nicht geladen werden (" + err.message + "). Die Seite muss über einen Server geöffnet werden, nicht direkt als Datei.");
      });
      zeigeAppBanner("offlineBanner", navigator.onLine ? "Daten konnten nicht geladen werden." : "Keine Internetverbindung. Lokale Daten sind nicht verfügbar.", "Erneut versuchen", function(){ location.reload(); });
    });
}
window.addEventListener("offline", function(){ zeigeAppBanner("offlineBanner", "Keine Internetverbindung. Lokale Daten bleiben nutzbar."); });
window.addEventListener("online", function(){ versteckeAppBanner("offlineBanner"); });
/* Diagramm, das nur aus fakten.json-Werten besteht. Fehlt ein Wert oder ist er offen: Hinweis statt Grafik. */
function registerFaktChart(boxId, ids, build){
  registerChart(boxId, () => {
    const box = document.getElementById(boxId); if(!box) return;
    const fehlend = ids.filter(id => { const f = fakt(id); return !f || f.status === "offen" || faktWert(id) === null; });
    if(fehlend.length){
      box.innerHTML = '<div class="chart-note fact-offen">' + (FAKTEN.geladen
        ? OFFEN_TEXT + " (offen oder fehlend: " + fehlend.join(", ") + ")"
        : "Daten nicht geladen – keine Grafik") + '</div>';
      return;
    }
    const w = {};
    ids.forEach(id => { w[id] = faktWert(id); });
    build(w);
  });
}

/* Wert aus fakten.json: ohne Schluessel = wert, mit Schluessel = werte[Schluessel]. */
function faktWertAus(id, key){
  const f = fakt(id);
  if(!f || f.status === "offen") return null;
  if(key == null) return typeof f.wert === "number" && Number.isFinite(f.wert) ? f.wert : null;
  return f.werte && typeof f.werte[key] === "number" && Number.isFinite(f.werte[key]) ? f.werte[key] : null;
}
/* Wert mit obere Spalte (wert2), falls vorhanden; sonst wert. */
function faktWertOben(id){
  const f = fakt(id);
  if(!f || f.status === "offen") return null;
  if(typeof f.wert2 === "number" && Number.isFinite(f.wert2)) return f.wert2;
  return f.wert;
}
/* Chart, das Werte aus fakten.json liest. Feste Werte ohne Eintrag tragen † und einen Hinweis unter dem Chart. */
function registerFaktChartMitFesten(boxId, reqs, feste, build){
  registerChart(boxId, () => {
    const box = document.getElementById(boxId); if(!box) return;
    if(!FAKTEN.geladen){ box.innerHTML = '<div class="chart-note fact-offen">Daten nicht geladen – keine Grafik</div>'; return; }
    const fehlend = reqs.filter(r => { const t = String(r).split(":"); return faktWertAus(t[0], t[1] != null ? t[1] : null) === null; });
    if(fehlend.length){
      box.innerHTML = '<div class="chart-note fact-offen">' + OFFEN_TEXT + " (offen oder fehlend: " + fehlend.join(", ") + ")</div>";
      return;
    }
    build(box);
    if(feste.length){
      box.insertAdjacentHTML("beforeend", '<div class="chart-note">Weitere Quellenwerte der Grafik: ' + feste.join(", ") + '</div>');
    }
  });
}

/* ---------- Lazy Loading Charts via IntersectionObserver ---------- */
const chartInitFns = {};
function registerChart(boxId, initFn){
  chartInitFns[boxId] = initFn;
}
function lazyInitCharts(){
  if(!("IntersectionObserver" in window)){
    Object.keys(chartInitFns).forEach(id=>{ const b=document.getElementById(id); if(b){ chartInitFns[id](); } });
    return;
  }
  const observer = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        const box = entry.target;
        const id = box.id;
        if(chartInitFns[id]){ chartInitFns[id](); observer.unobserve(box); }
      }
    });
  }, {threshold:0.1, once:true});
  Object.keys(chartInitFns).forEach(id=>{
    const box = document.getElementById(id);
    if(box) observer.observe(box);
  });
}

