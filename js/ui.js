// ============================================================
// SORTIERBARE TABELLEN (Spaltenkopf klicken, debounced)
// ============================================================
(function(){
  document.querySelectorAll("table.sortable").forEach(tb=>{
    const body = tb.querySelector("tbody");
    if(!body) return;
    const ths = tb.querySelectorAll("thead th");
    ths.forEach((th,i)=>{
      th.style.cursor = "pointer";
      th.title = "Klicken zum Sortieren";
      th.setAttribute("scope", "col");
      th.addEventListener("click", ()=>{
        const rows = Array.from(body.querySelectorAll("tr"));
        const asc = th.dataset.dir !== "asc";
        rows.sort((a,b)=>{
          const textA = a.cells[i] ? a.cells[i].textContent : "";
          const textB = b.cells[i] ? b.cells[i].textContent : "";
          const numberA = parseGermanNumber(textA), numberB = parseGermanNumber(textB);
          if(numberA!==null && numberB!==null) return asc ? numberA-numberB : numberB-numberA;
          return asc ? textA.localeCompare(textB,"de") : textB.localeCompare(textA,"de");
        });
        ths.forEach(h=>{ delete h.dataset.dir; h.removeAttribute("aria-sort"); h.textContent = h.textContent.replace(/ [▲▼]$/,""); });
        th.dataset.dir = asc ? "asc" : "desc";
        th.setAttribute("aria-sort", asc ? "ascending" : "descending");
        th.textContent += asc ? " ▲" : " ▼";
        rows.forEach(r=>body.appendChild(r));
      });
    });
  });
})();

// ============================================================
// CSV-EXPORT je sortierbarer Tabelle (debounced)
// ============================================================
(function wireCsvButtons(){
  if (!navigator.clipboard && !document.execCommand) return;
  document.querySelectorAll("table.sortable").forEach(tableElement=>{
    const host = tableElement.parentElement;
    if (!host || host.querySelector(".csv-btn")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn csv-btn print-hide";
    button.textContent = "CSV kopieren";
    button.addEventListener("click", ()=>{
      const csv = rowsToCsv(extractTableRows(tableElement));
      const feedback = ok => {
        button.textContent = ok ? "✓ kopiert" : "kopieren blockiert";
        setTimeout(()=>{ button.textContent = "CSV kopieren"; }, 1400);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(csv).then(()=>feedback(true), ()=>feedback(false));
      else {
        try {
          const area = document.createElement("textarea");
          area.value = csv; document.body.appendChild(area); area.select();
          feedback(document.execCommand("copy")); area.remove();
        } catch { feedback(false); }
      }
    });
    host.insertBefore(button, host.firstChild);
  });
})();

// ============================================================
// SUCHE · SCROLL-SPY · PERMALINKS · TABELLENFILTER · PRESETS
// ============================================================
const cardMatchesQuery = (cardText, query) => {
  const tokens = String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const haystack = String(cardText).toLowerCase();
  return tokens.every(token => haystack.includes(token));
};
function applyCardSearch(query){
  const active = String(query || "").trim().length > 0;
  let visibleCount = 0, totalCount = 0;
  document.querySelectorAll(".card").forEach(card=>{
    totalCount++;
    const visible = cardMatchesQuery(card.textContent || "", query);
    card.style.display = visible ? "" : "none";
    if (visible) visibleCount++;
  });
  // Kapitel ohne sichtbare Karte ausblenden, damit nur Treffer stehen bleiben.
  document.querySelectorAll("section.phase").forEach(section=>{
    if (!active) { section.style.display = ""; return; }
    const cards = section.querySelectorAll(".card");
    if (!cards.length) { section.style.display = "none"; return; }
    const anyVisible = Array.from(cards).some(card=>card.style.display !== "none");
    section.style.display = anyVisible ? "" : "none";
  });
  const counter = document.getElementById("searchCount");
  if (counter) counter.textContent = active ? (visibleCount ? visibleCount + "/" + totalCount : "keine Treffer") : "";
  const jump = document.getElementById("btnSearchJump");
  if (jump) jump.classList.toggle("on", active);
  return { visibleCount, totalCount };
}
(function initCardSearch(){
  const input = document.getElementById("cardSearch");
  if (!input) return;
  input.addEventListener("input", ()=>applyCardSearch(input.value));
  input.addEventListener("keydown", event=>{ if (event.key === "Escape") { input.value = ""; applyCardSearch(""); } });
})();
(function initScrollSpy(){
  const topButton = document.getElementById("btnTop");
  if (topButton) {
    const onScroll = debounce(()=>topButton.classList.toggle("show", window.scrollY > 600), 100);
    window.addEventListener("scroll", onScroll, {passive:true});
    onScroll();
    topButton.addEventListener("click", ()=>window.scrollTo({top:0, behavior:"smooth"}));
  }
  const tocLinks = Array.from(document.querySelectorAll(".toc a[href^='#sec-']"));
  if (!("IntersectionObserver" in window) || !tocLinks.length) return;
  const linkById = {};
  tocLinks.forEach(link=>{ linkById[link.getAttribute("href").slice(1)] = link; });
  const spy = new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if (!entry.isIntersecting) return;
      tocLinks.forEach(link=>{ link.classList.remove("spy-on"); link.removeAttribute("aria-current"); });
      const active = linkById[entry.target.id];
      if (active) { active.classList.add("spy-on"); active.setAttribute("aria-current", "true"); }
    });
  }, {rootMargin:"-40% 0px -55% 0px"});
  document.querySelectorAll("section.phase[id]").forEach(section=>spy.observe(section));
})();
(function initPermalinks(){
  document.querySelectorAll(".card").forEach((card, index)=>{
    if (!card.id) card.id = "karte-" + (index+1);
    const heading = card.querySelector("h3");
    if (!heading || heading.querySelector(".permalink")) return;
    const link = document.createElement("a");
    link.href = "#" + card.id;
    link.className = "permalink print-hide";
    link.textContent = " ¶";
    link.setAttribute("aria-label", "Direktlink zu dieser Karte");
    heading.appendChild(link);
  });
})();
(function initWorldFilter(){
  const needle = "TWh (2024)";
  const table = Array.from(document.querySelectorAll("table.sortable")).find(candidate=>candidate.textContent.includes(needle));
  if (!table || !table.parentElement) return;
  const bar = document.createElement("div");
  bar.className = "table-filter print-hide";
  const label = document.createElement("label");
  label.textContent = "Länder filtern ";
  const input = document.createElement("input");
  input.type = "search";
  input.placeholder = "z. B. Kern oder 500";
  input.setAttribute("aria-label", "Staaten-Tabelle filtern");
  const counter = document.createElement("span");
  counter.className = "dc-val";
  counter.setAttribute("aria-live", "polite");
  label.appendChild(input);
  bar.appendChild(label);
  bar.appendChild(counter);
  table.parentElement.insertBefore(bar, table);
  const body = table.querySelector("tbody");
  if (!body) return;
  input.addEventListener("input", ()=>{
    let visibleCount = 0;
    body.querySelectorAll("tr").forEach(row=>{
      const visible = cardMatchesQuery(row.textContent || "", input.value);
      row.style.display = visible ? "" : "none";
      if (visible) visibleCount++;
    });
    counter.textContent = input.value.trim() ? visibleCount + " Treffer" : "";
  });
})();
(function initRzPresets(){
  const slider = document.getElementById("rzMW");
  const out = document.getElementById("rzOut");
  if (!slider || !out || !out.parentElement) return;
  const presets = [["100 MW",100],["300 MW",300],["1 GW",1000]];
  const bar = document.createElement("div");
  bar.className = "table-filter print-hide";
  const caption = document.createElement("span");
  caption.textContent = "Presets:";
  bar.appendChild(caption);
  presets.forEach(([labelText, megawatt])=>{
    const presetButton = document.createElement("button");
    presetButton.type = "button";
    presetButton.className = "btn";
    presetButton.textContent = labelText;
    presetButton.addEventListener("click", ()=>{
      slider.value = String(megawatt);
      slider.dispatchEvent(new Event("input"));
    });
    bar.appendChild(presetButton);
  });
  out.parentElement.insertBefore(bar, out);
})();

