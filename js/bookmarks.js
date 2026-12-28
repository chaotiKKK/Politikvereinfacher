/* ============================================================
   MERKLISTE — Kapitel und Diagramme lokal merken
   ============================================================ */
(function initBookmarks(){
  const KEY = "bilanz.merkliste.v1";
  const dialog = document.getElementById("chapterDialog");
  const navList = document.getElementById("chapterDialogList");
  const MAX = 40;

  function laden(){
    try{ return sanitizeMerkliste(JSON.parse(localStorage.getItem(KEY) || "[]")); }
    catch(e){ return []; }
  }
  function speichern(){ try{ localStorage.setItem(KEY, JSON.stringify(liste)); }catch(e){} }

  function kapitelTitel(sec){ return kapitelName(sec) || sec.id; }
  function diagrammTitel(host){ return diagrammName(host); }
  function titelFuer(typ, id){
    const el = document.getElementById(id);
    if(!el) return "";
    return typ === "kapitel" ? kapitelTitel(el) : diagrammTitel(el);
  }
  function hat(typ, id){ return liste.some(e => e.typ === typ && e.id === id); }

  let liste = laden();
  let section = null;

  function zaehlerAktualisieren(){
    const count = document.getElementById("bmCount");
    if(count) count.textContent = liste.length ? liste.length + " gespeichert" : "";
  }

  function buttonsAktualisieren(){
    document.querySelectorAll("[data-bm-type]").forEach(btn => {
      const typ = btn.getAttribute("data-bm-type");
      const id = btn.getAttribute("data-bm-id");
      const aktiv = hat(typ, id);
      btn.setAttribute("aria-pressed", aktiv ? "true" : "false");
      btn.textContent = aktiv ? "★ Gemerkt" : "☆ Merken";
    });
  }

  function entfernen(typ, id){
    const i = liste.findIndex(e => e.typ === typ && e.id === id);
    if(i < 0) return;
    liste.splice(i, 1);
    speichern();
    rendern();
  }

  function umschalten(typ, id){
    if(!titelFuer(typ, id)) return;
    if(hat(typ, id)){ entfernen(typ, id); return; }
    liste.unshift({ typ: typ, id: id });
    if(liste.length > MAX) liste.length = MAX;
    speichern();
    rendern();
  }

  function erstelleButton(typ, id, titel){
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn bm-btn print-hide";
    btn.setAttribute("data-bm-type", typ);
    btn.setAttribute("data-bm-id", id);
    btn.setAttribute("aria-label", (typ === "kapitel" ? "Kapitel merken: " : "Diagramm merken: ") + titel);
    btn.addEventListener("click", function(){ umschalten(typ, id); });
    return btn;
  }

  function rendern(){
    buttonsAktualisieren();
    zaehlerAktualisieren();
    if(!section) return;
    const host = section.querySelector("#bmList");
    if(!host) return;
    host.textContent = "";
    const sichtbar = liste.filter(e => titelFuer(e.typ, e.id));
    if(!sichtbar.length){
      const p = document.createElement("p");
      p.className = "bm-empty";
      p.textContent = "Noch nichts gemerkt. Mit „☆ Merken“ an einem Kapitel oder Diagramm hinzufügen.";
      host.appendChild(p);
      return;
    }
    sichtbar.forEach(e => {
      const titel = titelFuer(e.typ, e.id);
      const row = document.createElement("div");
      row.className = "bm-item";
      const a = document.createElement("a");
      a.href = "#" + e.id;
      const kind = document.createElement("span");
      kind.className = "bm-kind";
      kind.textContent = e.typ === "kapitel" ? "Kapitel" : "Diagramm";
      const name = document.createElement("span");
      name.className = "bm-name";
      name.textContent = titel;
      a.appendChild(kind);
      a.appendChild(name);
      a.addEventListener("click", function(){ if(dialog && dialog.open) dialog.close(); });
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn bm-remove print-hide";
      rm.textContent = "Entfernen";
      rm.setAttribute("aria-label", "Aus Merkliste entfernen: " + titel);
      rm.addEventListener("click", function(){ entfernen(e.typ, e.id); });
      row.appendChild(a);
      row.appendChild(rm);
      host.appendChild(row);
    });
  }

  function sectionBauen(){
    if(!dialog || !navList || section) return;
    section = document.createElement("section");
    section.className = "bm-section";
    section.id = "bmSection";
    section.setAttribute("aria-labelledby", "bmTitle");
    const head = document.createElement("div");
    head.className = "bm-head";
    const title = document.createElement("h3");
    title.id = "bmTitle";
    title.textContent = "Meine Merkliste";
    const count = document.createElement("span");
    count.id = "bmCount";
    count.className = "xref";
    count.setAttribute("aria-live", "polite");
    head.appendChild(title);
    head.appendChild(count);
    const list = document.createElement("div");
    list.id = "bmList";
    list.className = "bm-list";
    section.appendChild(head);
    section.appendChild(list);
    dialog.insertBefore(section, navList);
  }

  sectionBauen();

  // Kapitel: Knopf am Kapitelende in die Navigation einfügen.
  document.querySelectorAll("section.phase[id]").forEach(sec => {
    const nav = sec.querySelector(".phase-nav");
    if(!nav) return;
    const btn = erstelleButton("kapitel", sec.id, kapitelTitel(sec));
    const share = nav.querySelector(".share-btn");
    const next = nav.querySelector(".next");
    if(share) nav.insertBefore(btn, share);
    else if(next) nav.insertBefore(btn, next);
    else nav.appendChild(btn);
  });

  // Diagramme: Knopf in die Zoom-Leiste jedes Diagramms einfügen.
  document.querySelectorAll(".chart-box, .wirk-map").forEach(host => {
    if(!host.id) return;
    const bar = host.nextElementSibling;
    if(!bar || !bar.classList.contains("chart-zoom-bar")) return;
    bar.appendChild(erstelleButton("diagramm", host.id, diagrammTitel(host)));
  });

  window.addEventListener("storage", function(event){
    if(event.key !== KEY) return;
    liste = laden();
    rendern();
  });

  rendern();
})();
