/* ============================================================
   XIV · SVIK-Diagramm
   ============================================================ */
registerFaktChart("box-svik", ["XIV-1", "XIV-5", "XIV-6", "XIV-7"], w => {
  const mrd = v => +(v / 1e9).toFixed(1);
  const rows = [
    { label: "SVIK gesamt", v1: mrd(w["XIV-1"]) },
    { label: "2025 abgeflossen", v1: mrd(w["XIV-5"]) },
    { label: "Bund offen", v1: mrd(w["XIV-6"]) },
    { label: "Länder offen", v1: mrd(w["XIV-7"]) }
  ];
  barChart("box-svik", rows, { max: 550, fmt: v => (+v).toFixed(1).replace(".", ",") + " Mrd. €" });
});

/* ============================================================
   WIRKUNGSKARTE (data/wirkung.json)
   ============================================================ */
const WIRKUNG = { daten: null, fehler: null, aktiv: null };
function wirkungEsc(s){ return String(s == null ? "" : s).replace(/[&<>\"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
function wirkungArt(n){
  if(n.typ === "quelle") return ((n.fakten || []).length ? "gemessen" : "ohne Beleg");
  return n.typ === "rechnung" ? "Rechnung" : "Annahme";
}
function wirkungDatumLang(iso){
  const t = String(iso == null ? "" : iso).trim();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  const d = new Date(t + "T00:00:00Z");
  return isNaN(d.getTime()) ? t : d.toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Berlin" });
}
function wirkungFaktText(fid){
  const f = fakt(fid);
  return fid + ": " + (f ? (f.status === "offen" ? OFFEN_TEXT : (f.anzeige || "kein Wert")) + " (" + (f.quelle || "Quelle fehlt") + ", " + (f.stand ? wirkungDatumLang(f.stand) : "ohne Stand") + (f.status === "unklar" ? ", in Prüfung" : "") + ")" : "nicht in data/fakten.json");
}
function wirkungAnsicht(art){
  const karte = document.getElementById("wirk-karte-ansicht"), tab = document.getElementById("wirk-tabelle");
  if(!karte || !tab) return;
  const zeigeTabelle = art === "tabelle";
  karte.hidden = zeigeTabelle; tab.hidden = !zeigeTabelle;
  const bk = document.getElementById("wirkAnsichtKarte"), bt = document.getElementById("wirkAnsichtTabelle");
  if(bk){ bk.classList.toggle("on", !zeigeTabelle); bk.setAttribute("aria-pressed", String(!zeigeTabelle)); }
  if(bt){ bt.classList.toggle("on", zeigeTabelle); bt.setAttribute("aria-pressed", String(zeigeTabelle)); }
}
(function wirkungTabs(){
  const bk = document.getElementById("wirkAnsichtKarte"), bt = document.getElementById("wirkAnsichtTabelle");
  if(bk) bk.addEventListener("click", () => wirkungAnsicht("karte"));
  if(bt) bt.addEventListener("click", () => wirkungAnsicht("tabelle"));
})();
function wirkungLaden(){
  const box = document.getElementById("wirk-map");
  if(!box) return Promise.resolve();
  return fetch("data/wirkung.json", { cache: "no-store" })
    .then(r => { if(!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(d => { WIRKUNG.daten = d; wirkungZeichnen(); wirkungTabelleZeichnen(); })
    .catch(err => {
      WIRKUNG.fehler = err;
      box.innerHTML = '<div class="chart-note fact-offen">Wirkungskarte nicht geladen: data/wirkung.json fehlt (' + wirkungEsc(err.message || err) + ').</div>';
      wirkungTabelleZeichnen();
    });
}
function wirkungTabelleZeichnen(){
  const box = document.getElementById("wirk-tabelle");
  if(!box) return;
  const daten = WIRKUNG.daten;
  if(!daten){
    const err = WIRKUNG.fehler;
    box.innerHTML = '<div class="chart-note fact-offen">Wirkungstabelle nicht geladen: data/wirkung.json fehlt' + (err ? ' (' + wirkungEsc(err.message || err) + ')' : '') + '.</div>';
    return;
  }
  const knoten = daten.knoten || [], kanten = daten.kanten || [];
  const name = {}; knoten.forEach(n => { name[n.id] = n.name; });
  let h = '<div class="sub">Tabelle 1 zeigt alle ' + kanten.length + ' Wirkungen: von welchem Wert auf welchen, mit Richtung und Begründung. Tabelle 2 zeigt die ' + knoten.length + ' Werte mit Gruppe, Art, Grund und Fakten. Daten: data/wirkung.json, Stand ' + wirkungEsc(wirkungDatumLang(daten.stand) || "ohne Angabe") + '.</div>';
  h += '<h4>Wirkungen <span class="xref">' + kanten.length + ' Zeilen</span></h4><div class="table-wrap"><table><thead><tr><th>Wirkt von</th><th>wirkt auf</th><th>Richtung</th><th>Begründung</th></tr></thead><tbody>';
  kanten.forEach(k => {
    const istNeg = String(k.vorzeichen).trim() !== "+";
    h += '<tr><td class="em">' + wirkungEsc(name[k.von] || k.von) + '</td><td class="em">' + wirkungEsc(name[k.nach] || k.nach) + '</td><td class="' + (istNeg ? "neg" : "pos") + '">' + (istNeg ? "−" : "+") + '</td><td>' + wirkungEsc(k.grund || "—") + '</td></tr>';
  });
  h += '</tbody></table></div>';
  h += '<h4>Werte <span class="xref">' + knoten.length + ' Zeilen</span></h4><div class="table-wrap"><table><thead><tr><th>Gruppe</th><th>Wert</th><th>Art</th><th>Grund</th><th>Fakten</th></tr></thead><tbody>';
  knoten.forEach(n => {
    const fids = n.fakten || [];
    const ftext = fids.length ? fids.map(wirkungFaktText).join(" · ") : "kein Eintrag in data/fakten.json";
    h += '<tr><td>' + wirkungEsc(n.gruppe || "—") + '</td><td class="em">' + wirkungEsc(n.name) + '</td><td>' + wirkungArt(n) + '</td><td>' + wirkungEsc(n.grund || "—") + '</td><td' + (fids.length ? '' : ' class="fact-offen"') + '>' + wirkungEsc(ftext) + '</td></tr>';
  });
  h += '</tbody></table></div>';
  box.innerHTML = h;
}
function wirkungZeichnen(){
  const box = document.getElementById("wirk-map");
  const daten = WIRKUNG.daten;
  if(!box || !daten) return;
  const knoten = daten.knoten || [], kanten = daten.kanten || [];
  const gruppen = [];
  knoten.forEach(n => { if(gruppen.indexOf(n.gruppe) < 0) gruppen.push(n.gruppe); });
  const colW = 172, nodeW = 150, nodeH = 56, gapY = 68, top = 34, left = 12;
  const spalten = gruppen.map(g => knoten.filter(n => n.gruppe === g));
  const maxZeilen = Math.max.apply(null, spalten.map(s => s.length).concat([1]));
  const W = left * 2 + gruppen.length * colW, H = top + maxZeilen * gapY + 8;
  box.textContent = "";
  const svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Wirkungskarte: " + knoten.length + " Werte und " + kanten.length + " Wirkungen" }, box);
  const defs = el("defs", {}, svg);
  [["arrPos", S ? S.green : "#2e7d32"], ["arrNeg", S ? S.red : "#c62828"]].forEach(([id, col]) => {
    const m = el("marker", { id: id, viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse" }, defs);
    el("path", { d: "M0,0 L10,5 L0,10 z", fill: col }, m);
  });
  const pos = {};
  spalten.forEach((nodes, ci) => {
    const x = left + ci * colW + (colW - nodeW) / 2;
    el("text", { x: left + ci * colW + colW / 2, y: 14, "text-anchor": "middle", "class": "wirk-axis-lab" }, svg).textContent = gruppen[ci];
    nodes.forEach((n, ri) => {
      pos[n.id] = { x: x, y: top + ri * gapY, cx: x + nodeW / 2, cy: top + ri * gapY + nodeH / 2 };
    });
  });
  const gKanten = el("g", {}, svg);
  const kantenEls = [];
  kanten.forEach(k => {
    const a = pos[k.von], b = pos[k.nach];
    if(!a || !b) return;
    const x1 = a.x + nodeW, y1 = a.cy, x2 = b.x, y2 = b.cy;
    const rechts = x2 >= x1;
    const sx = rechts ? a.x + nodeW : a.x, sy = y1, tx = rechts ? b.x : b.x + nodeW, ty = y2;
    const dx = Math.max(24, Math.abs(tx - sx) * 0.45);
    const d = "M" + sx + "," + sy + " C" + (sx + (rechts ? dx : -dx)) + "," + sy + " " + (tx + (rechts ? -dx : dx)) + "," + ty + " " + tx + "," + ty;
    const istNeg = String(k.vorzeichen).trim() !== "+";
    const p = el("path", { d: d, "class": "wirk-edge " + (istNeg ? "neg" : "pos"), "marker-end": "url(#" + (istNeg ? "arrNeg" : "arrPos") + ")" }, gKanten);
    el("text", { x: (sx + tx) / 2, y: (sy + ty) / 2 - 3, "class": "wirk-edge-lab", fill: istNeg ? (S ? S.red : "#c62828") : (S ? S.green : "#2e7d32") }, svg).textContent = istNeg ? "−" : "+";
    kantenEls.push({ el: p, von: k.von, nach: k.nach });
  });
  const gKnoten = el("g", {}, svg);
  knoten.forEach(n => {
    const p = pos[n.id]; if(!p) return;
    const g = el("g", { "class": "wirk-node typ-" + n.typ, tabindex: 0, role: "button", "data-id": n.id }, gKnoten);
    el("rect", { x: p.x, y: p.y, width: nodeW, height: nodeH, rx: 6 }, g);
    const maxZ = 20;
    const worte = String(n.name).split(/\s+/);
    const zeilen = [];
    let cur = "";
    for(const w of worte){
      if(zeilen.length >= 2) break;
      if(zeilen.length === 1 && cur && (cur.length + 1 + w.length) > maxZ) break;
      if(!zeilen.length && cur && (cur.length + 1 + w.length) > maxZ){
        zeilen.push(cur); cur = w;
      } else {
        cur = cur ? cur + " " + w : w;
      }
    }
    if(cur) zeilen.push(cur);
    if(zeilen.length === 1 && zeilen[0].length > maxZ) zeilen[0] = zeilen[0].slice(0, maxZ - 1) + "…";
    if(zeilen.length === 2){
      if(zeilen[0].length > maxZ) zeilen[0] = zeilen[0].slice(0, maxZ - 1) + "…";
      if(zeilen[1].length > maxZ) zeilen[1] = zeilen[1].slice(0, maxZ - 1) + "…";
    }
    zeilen.slice(0, 2).forEach((z, i) => {
      el("text", { x: p.x + 8, y: p.y + 15 + i * 14 }, g).textContent = z;
    });
    el("text", { x: p.x + 8, y: p.y + 43, "class": "sub" }, g).textContent = wirkungArt(n);
    const tt = ns("title"); tt.textContent = n.name + " · " + wirkungArt(n); g.appendChild(tt);
    const zeige = () => wirkungInfo(n.id);
    g.addEventListener("click", zeige);
    g.addEventListener("keydown", e => { if(e.key === "Enter" || e.key === " "){ e.preventDefault(); zeige(); } });
  });
  WIRKUNG.kantenEls = kantenEls;
  wirkungInfo(knoten[0] ? knoten[0].id : null);
}
function wirkungInfo(id){
  const info = document.getElementById("wirk-info"), daten = WIRKUNG.daten;
  if(!info || !daten || !id) return;
  WIRKUNG.aktiv = id;
  const knoten = (daten.knoten || []).filter(n => n.id === id)[0];
  if(!knoten) return;
  const name = {}; (daten.knoten || []).forEach(n => { name[n.id] = n.name; });
  document.querySelectorAll(".wirk-node").forEach(g => g.classList.toggle("sel", g.getAttribute("data-id") === id));
  (WIRKUNG.kantenEls || []).forEach(k => k.el.classList.toggle("hl", k.von === id || k.nach === id));
  info.textContent = "";
  const h = document.createElement("strong"); h.textContent = knoten.name; info.appendChild(h);
  info.appendChild(document.createTextNode(" · " + wirkungArt(knoten) + " · " + knoten.gruppe + ". " + (knoten.grund || "")));
  const fids = knoten.fakten || [];
  if(fids.length){
    const ul = document.createElement("ul"); ul.className = "flat";
    fids.forEach(fid => {
      const li = document.createElement("li");
      li.textContent = wirkungFaktText(fid);
      ul.appendChild(li);
    });
    info.appendChild(ul);
  } else {
    const p = document.createElement("div"); p.className = "fact-offen"; p.textContent = "Zu diesem Knoten steht noch kein Eintrag in data/fakten.json."; info.appendChild(p);
  }
  const ein = (daten.kanten || []).filter(k => k.nach === id), aus = (daten.kanten || []).filter(k => k.von === id);
  const mk = (titel, liste, key) => {
    if(!liste.length) return;
    const p = document.createElement("div"); p.style.marginTop = "6px";
    const b = document.createElement("strong"); b.textContent = titel; p.appendChild(b);
    const ul = document.createElement("ul"); ul.className = "flat";
    liste.forEach(k => { const istNeg = String(k.vorzeichen).trim() !== "+"; const li = document.createElement("li"); li.textContent = (istNeg ? "− " : "+ ") + (name[k[key]] || k[key]) + " — " + k.grund; ul.appendChild(li); });
    p.appendChild(ul); info.appendChild(p);
  };
  mk("Wirkt auf diesen Wert:", ein, "von");
  mk("Dieser Wert wirkt auf:", aus, "nach");
}

