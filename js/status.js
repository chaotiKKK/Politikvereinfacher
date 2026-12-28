/* ============================================================
   LIVE-SCHULDENUHR (Hochrechnung aus Destatis Q3 2026)
   ============================================================ */
function initSchuldenuhr(){
  const big = document.getElementById("debtClock"); if(!big) return;
  const base = faktWert("III-11"), delta = faktWert("III-15");
  const anchor = Date.UTC(2026, 8, 30, 22, 0, 0); // 1.10.2026 00:00 CEST
  const DAY = 86400000;
  const ratePerDay = (delta != null) ? delta / 92 : null;
  const fmtEuro = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });
  function tick(){
    const now = Date.now();
    if(base != null && ratePerDay != null){
      const days = Math.max(0, (now - anchor) / DAY);
      big.textContent = fmtEuro.format(Math.round(base + days * ratePerDay)) + " €";
    } else {
      big.textContent = "Daten nicht geladen";
    }
  }
  tick();
  setInterval(tick, 100);
}
document.addEventListener("fakten:geladen", initSchuldenuhr);

/* ---------- Ansicht-Panel in der Navigation ---------- */
(function initDcToggle(){
  const btn = document.getElementById("btnDcToggle"), panel = document.getElementById("dcPanel");
  if(!btn || !panel) return;
  btn.addEventListener("click", function(){
    const open = panel.hidden;
    panel.hidden = !open;
    document.querySelectorAll('[aria-controls="dcPanel"]').forEach(control=>control.setAttribute("aria-expanded", open ? "true" : "false"));
    btn.classList.toggle("on", open);
  });
})();

/* ============================================================
   PRÜFSTATUS & DATENBASIS (aus data/fakten.json)
   ============================================================ */
function offenePunkteZeichnen(){
  const box = document.getElementById("offene-punkte"); if(!box) return;
  if(!FAKTEN.geladen){
    box.innerHTML = '<div class="chart-note fact-offen">' + (FAKTEN.fehler ? "Daten nicht geladen: data/fakten.json fehlt." : "Lade Daten …") + '</div>';
    return;
  }
  const alle = Object.keys(FAKTEN.byId).map(k => FAKTEN.byId[k]).filter(Boolean);
  const offenListe = alle.filter(f => f.status === "offen" || f.status === "unklar");
  const esc = s => String(s == null ? "" : s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const geprueft = alle.filter(f => f.status === "geprueft").length;
  const korrigiert = alle.filter(f => f.status === "korrigiert").length;
  let h = '<p style="margin:0 0 8px;"><strong>' + formatGermanInteger(alle.length) + ' Einträge</strong> · ' + formatGermanInteger(geprueft) + ' geprüft · ' + formatGermanInteger(korrigiert) + ' korrigiert · <strong>' + offenListe.length + ' offen</strong> · Quellen zuletzt geprüft: ' + esc(formatStandDatum(FAKTEN.stand)) + '</p>';
  const reihenfolge = ["I","II","III","IV","V","VI","VII-A","VII-B","VII-C","VIII","IX","X","XI","XII","XIII","XIV"];
  const namen = { "I":"I · Wer zahlt ein", "II":"II · Wohin das Geld fließt", "III":"III · Schulden & Bilanz", "IV":"IV · Außen & Energie", "V":"V · Organe & Ordnung", "VI":"VI · Sicherheit", "VII-A":"VII-A · Strom & KI", "VII-B":"VII-B · Kernkraft", "VII-C":"VII-C · Konzerne", "VIII":"VIII · Regierung", "IX":"IX · Wohnen", "X":"X · Personal", "XI":"XI · USA-Kriege", "XII":"XII · SU/RU-Kriege", "XIII":"XIII · Programme", "XIV":"XIV · Schuldenbremse & Sondervermögen" };
  const zeilen = {};
  alle.forEach(f => {
    const m = String(f.id).match(/^(XIV|XIII|XII|XI|X|IX|VIII|VII-[ABC]|VII|VI|V|IV|III|II|I)-/);
    const k = m ? m[1] : "?";
    if(!zeilen[k]) zeilen[k] = { n:0, p:0, k:0, o:0 };
    zeilen[k].n++;
    if(f.status === "geprueft") zeilen[k].p++;
    else if(f.status === "korrigiert") zeilen[k].k++;
    else zeilen[k].o++;
  });
  h += '<table><thead><tr><th>Kapitel</th><th>Einträge</th><th>geprüft</th><th>korrigiert</th><th>offen / unklar</th></tr></thead><tbody>';
  reihenfolge.forEach(k => { const z = zeilen[k]; if(!z) return; h += '<tr><td class="em">' + esc(namen[k] || k) + '</td><td>' + z.n + '</td><td>' + z.p + '</td><td>' + z.k + '</td><td>' + z.o + '</td></tr>'; });
  h += '<tr class="tot"><td>Gesamt</td><td>' + alle.length + '</td><td>' + geprueft + '</td><td>' + korrigiert + '</td><td>' + offenListe.length + '</td></tr></tbody></table>';
  if(offenListe.length){
    h += '<p style="margin:12px 0 6px;"><strong>Offene oder unklare Einträge</strong> — diese Werte werden nicht angezeigt bzw. sind noch zu prüfen:</p><table><thead><tr><th>ID</th><th>Beschreibung</th><th>Status</th><th>Notiz</th><th>Quelle</th></tr></thead><tbody>';
    offenListe.forEach(f => {
      h += '<tr><td class="em">' + esc(f.id) + '</td><td>' + esc(f.beschreibung) + '</td><td>' + (f.status === "offen" ? "offen" : "unklar") + '</td><td>' + esc(f.beleg || f.hinweis || "") + '</td><td>' + (f.link ? '<a href="' + esc(f.link) + '" target="_blank" rel="noopener">Quelle</a>' : esc(f.quelle || "eigene Rechnung")) + '</td></tr>';
    });
    h += '</tbody></table>';
  } else {
    h += '<div class="callout good" style="margin-top:12px;">Keine offenen Punkte: Alle Einträge in data/fakten.json sind gegen ihre Quelle geprüft oder korrigiert.</div>';
  }
  box.innerHTML = h;
}
document.addEventListener("fakten:geladen", offenePunkteZeichnen);

