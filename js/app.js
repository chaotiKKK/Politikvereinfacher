/* ============================================================
   ÜBERBLICK, KAPITELNAVIGATION, DIAGRAMM-ZOOM & LESEFORTSCHRITT
   ============================================================ */
(function initChapterGuide(){
  const escHtml = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const INTRO = {
    "sec-wirkung": "Zeigt, welche Größen zusammenhängen: Ein Pfeil sagt, ob mehr von A auch mehr oder weniger von B bedeutet.",
    "sec-i": "Wer zahlt Steuern und Abgaben — und wie ungleich ist die Last verteilt?",
    "sec-ii": "Wofür der Bund Geld ausgibt: Haushalt, Soziales, Krisen und Demografie.",
    "sec-iii": "Wie hoch die Schulden sind, was die Zinsen kosten und wie Sondervermögen zurückgezahlt werden.",
    "sec-iv": "Was Deutschland nach außen zahlt und tut: Ukraine-Hilfe, NATO, EU und erneuerbare Energien.",
    "sec-v": "Zwei umstrittene Institutionen im Check: öffentlich-rechtlicher Rundfunk und Verfassungsgericht.",
    "sec-vi": "Innere Sicherheit und Zivilgesellschaft: BfV, Demokratieförderung, BKA und wer wen steuert.",
    "sec-vii": "Wie viel Strom Deutschland braucht, woher er kommt — und was ein KI-Rechenzentrum verbraucht.",
    "sec-viii": "Das Kabinett Merz im Detail: Ministerien, Parteien, Etats und Lebensläufe.",
    "sec-ix": "Wohnungsmangel, Bau-Genehmigungen und die Pipeline der geplanten Wohnungen.",
    "sec-x": "Wer im Bundestag und in der Regierung sitzt: Bildung, Herkunft, Beruf und Verflechtung.",
    "sec-xi": "US-Militäreinsätze ohne UN-Mandat seit 1945 — chronologische Liste.",
    "sec-xii": "Russische Militäreinsätze ohne UN-Mandat seit 1991 — das Gegenstück zu Kapitel XI.",
    "sec-xiii": "Was die sieben Fraktionen zu 18 Themen fordern — und wo sie sich treffen.",
    "sec-xiv": "Warum die Schuldenbremse 2025 geändert wurde, wohin das Sondervermögen fließt und was 2026 fehlt.",
    "sec-xv": "Live-Umfragen zur Bundestagswahl als Schnitt — ohne Prognose.",
    "sec-offen": "Alle Werte mit Quelle, Stand und Prüfstatus auf einen Blick."
  };
  // Reihenfolge der Kapitel aus dem DOM lesen (eine Quelle: die Abschnitte selbst).
  const chain = Array.from(document.querySelectorAll("section.phase[id]"))
    .map(section => section.id)
    .filter(id => id !== "sec-kurz" && id !== "sec-inhalt");
  const nameOf = id => kapitelName(document.getElementById(id));
  const numOf = id => {
    const sec = document.getElementById(id);
    const no = sec && sec.querySelector(".phase-tag .no");
    return no ? no.textContent.trim() : "≡";
  };
  Object.keys(INTRO).forEach(id=>{
    const sec = document.getElementById(id); if(!sec) return;
    const tag = sec.querySelector(".phase-tag"); if(!tag || sec.querySelector(".phase-intro")) return;
    const p = document.createElement("p"); p.className = "phase-intro"; p.textContent = INTRO[id];
    tag.insertAdjacentElement("afterend", p);
  });
  chain.forEach((id, i)=>{
    const sec = document.getElementById(id); if(!sec || sec.querySelector(".phase-nav")) return;
    const prev = i > 0 ? { id: chain[i-1], name: nameOf(chain[i-1]) } : { id: "sec-inhalt", name: "Inhalt" };
    const next = i < chain.length-1 ? { id: chain[i+1], name: nameOf(chain[i+1]) } : { id: "sec-inhalt", name: "Kapitelübersicht" };
    const nav = document.createElement("nav");
    nav.className = "phase-nav print-hide";
    nav.setAttribute("aria-label", "Kapitel-Navigation");
    nav.innerHTML =
      '<a class="prev" href="#' + prev.id + '"><span><span class="pn-cap">← Zurück</span><b>' + escHtml(prev.name) + '</b></span></a>' +
      '<a class="next" href="#' + next.id + '"><span><span class="pn-cap">Weiter →</span><b>' + escHtml(next.name) + '</b></span></a>';
    sec.appendChild(nav);
  });
  const dialog = document.getElementById("chapterDialog");
  const list = document.getElementById("chapterDialogList");
  const openBtn = document.getElementById("btnChapterMenu");
  if(dialog && list && openBtn){
    const entries = ["sec-kurz"].concat(chain);
    list.innerHTML = entries.map(id=>{
      const sec = document.getElementById(id); if(!sec) return "";
      const cap = sec.querySelector(".phase-tag .cap");
      const sub = INTRO[id] || (cap ? cap.textContent.trim() : "");
      return '<a href="#' + id + '"><b>' + escHtml(numOf(id)) + '</b><span class="nm">' + escHtml(nameOf(id)) + '</span><span class="sub">' + escHtml(sub) + '</span></a>';
    }).join("");
    list.addEventListener("click", event=>{ if(event.target.closest("a") && dialog.open) dialog.close(); });
    const syncOpen = ()=>{ openBtn.setAttribute("aria-expanded", dialog.open ? "true" : "false"); };
    openBtn.addEventListener("click", ()=>{ if(typeof dialog.showModal === "function") dialog.showModal(); syncOpen(); });
    const closeBtn = document.getElementById("chapterDialogClose");
    if(closeBtn) closeBtn.addEventListener("click", ()=>dialog.close());
    dialog.addEventListener("click", event=>{ if(event.target === dialog) dialog.close(); });
    dialog.addEventListener("close", syncOpen);
  }
})();

(function initChartZoom(){
  const dialog = document.getElementById("chartDialog");
  const body = document.getElementById("chartDialogBody");
  const titleEl = document.getElementById("chartDialogTitle");
  const closeBtn = document.getElementById("chartDialogClose");
  const imgBtn = document.getElementById("btnChartImage");
  const imgHint = document.getElementById("chartImageHint");
  if(!dialog || !body || !titleEl) return;
  let activeSvg = null, placeholder = null, savedStyle = null, activeTitle = "";
  function chartTitle(host){ return diagrammName(host); }
  function openDialog(host){
    const svg = host.querySelector("svg"); if(!svg) return;
    const vb = svg.viewBox && svg.viewBox.baseVal ? svg.viewBox.baseVal : null;
    const vbW = vb && vb.width ? vb.width : 560;
    activeSvg = svg;
    savedStyle = svg.getAttribute("style");
    placeholder = document.createComment("chart-zoom");
    svg.replaceWith(placeholder);
    const avail = Math.max(280, Math.min(window.innerWidth - 72, 1280));
    const px = Math.round(Math.min(Math.max(vbW * 1.15, avail), vbW * 1.9));
    svg.style.width = px + "px";
    svg.style.maxWidth = "none";
    svg.style.height = "auto";
    svg.style.display = "block";
    body.innerHTML = "";
    body.appendChild(svg);
    titleEl.textContent = chartTitle(host);
    activeTitle = titleEl.textContent;
    if(imgHint) imgHint.textContent = "";
    if(typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
    if(closeBtn) closeBtn.focus();
  }
  function restore(){
    if(!activeSvg) return;
    if(savedStyle == null) activeSvg.removeAttribute("style"); else activeSvg.setAttribute("style", savedStyle);
    if(placeholder && placeholder.parentNode) placeholder.replaceWith(activeSvg);
    activeSvg = null; placeholder = null; savedStyle = null; activeTitle = "";
    body.innerHTML = "";
    if(imgHint) imgHint.textContent = "";
  }
  const hosts = document.querySelectorAll(".chart-box, .wirk-map");
  hosts.forEach(host=>{
    const bar = document.createElement("div");
    bar.className = "chart-zoom-bar print-hide";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn chart-zoom-btn";
    btn.textContent = "⤢ Größer anzeigen";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-label", "Diagramm größer anzeigen: " + chartTitle(host));
    btn.addEventListener("click", ()=>openDialog(host));
    bar.appendChild(btn);
    bar.hidden = !host.querySelector("svg");
    host.insertAdjacentElement("afterend", bar);
  });
  if("MutationObserver" in window){
    const sync = host=>{
      const bar = host.nextElementSibling;
      if(bar && bar.classList.contains("chart-zoom-bar")) bar.hidden = !host.querySelector("svg");
    };
    const mo = new MutationObserver(entries=>{
      entries.forEach(entry=>{
        let node = entry.target;
        if(node && node.nodeType !== 1) node = node.parentElement;
        const host = node && node.closest ? node.closest(".chart-box, .wirk-map") : null;
        if(host) sync(host);
      });
    });
    hosts.forEach(host=>{ if(host) mo.observe(host, {childList:true, subtree:true}); });
  }
  if(imgBtn && imgHint){
    imgBtn.addEventListener("click", function(){
      if(!activeSvg || typeof chartBildSpeichern !== "function") return;
      imgBtn.disabled = true;
      chartBildSpeichern(activeSvg, activeTitle || titleEl.textContent, imgHint).finally(function(){ imgBtn.disabled = false; });
    });
  }
  if(closeBtn) closeBtn.addEventListener("click", ()=>dialog.close());
  dialog.addEventListener("close", restore);
  dialog.addEventListener("click", event=>{ if(event.target === dialog) dialog.close(); });
})();

(function initTableRegions(){
  // Nur Tabellen, die wirklich seitlich scrollen, bekommen einen Tab-Stopp.
  const labelFor = wrap=>{
    const card = wrap.closest(".card");
    const heading = card && card.querySelector("h3");
    const label = heading ? heading.textContent.replace("¶", "").replace(/\s+/g, " ").trim() : "Tabelle";
    return label + " (Tabelle, bei Bedarf seitlich scrollbar)";
  };
  const mark = wrap=>{
    if(wrap.hasAttribute("tabindex")) return;
    wrap.setAttribute("tabindex", "0");
    wrap.setAttribute("role", "group");
    wrap.setAttribute("aria-label", labelFor(wrap));
  };
  const unmark = wrap=>{
    if(!wrap.hasAttribute("tabindex")) return;
    wrap.removeAttribute("tabindex");
    wrap.removeAttribute("role");
    wrap.removeAttribute("aria-label");
  };
  const scan = root=>{
    (root || document).querySelectorAll(".table-wrap").forEach(wrap=>{
      if(wrap.scrollWidth > wrap.clientWidth + 1) mark(wrap); else unmark(wrap);
    });
  };
  scan();
  const rescan = debounce(()=>scan(), 150);
  window.addEventListener("resize", rescan);
  window.addEventListener("scroll", rescan, {passive:true});
  if("ResizeObserver" in window){
    const ro = new ResizeObserver(rescan);
    document.querySelectorAll(".table-wrap").forEach(wrap=>ro.observe(wrap));
  }
  if("MutationObserver" in window){
    const targets = ["wirk-tabelle", "wmOut"].map(id=>document.getElementById(id)).filter(Boolean);
    const mo = new MutationObserver(()=>scan());
    targets.forEach(t=>mo.observe(t, {childList:true, subtree:true}));
  }
})();

(function initSearchJump(){
  const toggle = document.getElementById("btnDcToggle");
  const panel = document.getElementById("dcPanel");
  const input = document.getElementById("cardSearch");
  const jump = document.getElementById("btnSearchJump");
  if(!toggle || !panel || !input) return;
  const openPanel = ()=>{ if(panel.hidden) toggle.click(); };
  if(jump) jump.addEventListener("click", ()=>{ openPanel(); input.focus(); if(input.select) input.select(); });
  input.addEventListener("focus", openPanel);
  document.addEventListener("keydown", event=>{
    const el = event.target;
    const tag = (el && el.tagName ? el.tagName : "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select" || (el && el.isContentEditable);
    if(event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey){
      event.preventDefault();
      openPanel();
      input.focus();
    }
  });
})();

(function initReadProgress(){
  const bar = document.getElementById("readProgress");
  if(!bar) return;
  let ticking = false;
  const update = ()=>{
    ticking = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.width = (ratio * 100).toFixed(1) + "%";
  };
  const onScroll = ()=>{ if(!ticking){ ticking = true; window.requestAnimationFrame(update); } };
  window.addEventListener("scroll", onScroll, {passive:true});
  window.addEventListener("resize", onScroll);
  update();
})();

(function initHeroMeta(){
  const mins = document.getElementById("readMins");
  if(mins){
    const wrap = document.querySelector(".wrap");
    const words = wrap ? (wrap.textContent.match(/\S+/g) || []).length : 0;
    const minutes = Math.max(5, Math.round((words / 200) / 5) * 5);
    mins.textContent = String(minutes);
  }
  const stand = document.getElementById("dataStand");
  const setStand = ()=>{
    if(!stand) return;
    const raw = String(FAKTEN.stand || "");
    const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    stand.textContent = m ? (m[3] + "." + m[2] + "." + m[1]) : (raw || "ohne Angabe");
  };
  if(FAKTEN.geladen) setStand(); else document.addEventListener("fakten:geladen", setStand);
})();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    var hatteController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register("./sw.js").then(function (reg) {
      function showPrompt(worker) {
        if (document.getElementById("sw-update-banner")) return;
        var bar = document.createElement("div");
        bar.id = "sw-update-banner";
        bar.style.cssText = "position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:9999;background:#0d1117;color:#e6edf3;font:14px sans-serif;padding:10px 14px;border-radius:8px;box-shadow:0 4px 18px rgba(0,0,0,.4);display:flex;gap:10px;align-items:center;";
        var msg = document.createElement("span");
        msg.textContent = "Neue Version verfuegbar.";
        var btn = document.createElement("button");
        btn.textContent = "Neu laden";
        btn.style.cssText = "background:#238636;color:#fff;border:0;border-radius:6px;padding:6px 12px;cursor:pointer;font:inherit;";
        btn.addEventListener("click", function () {
          if (worker) worker.postMessage({ type: "SKIP_WAITING" });
        });
        bar.appendChild(msg);
        bar.appendChild(btn);
        document.body.appendChild(bar);
      }
      if (reg.waiting) showPrompt(reg.waiting);
      reg.addEventListener("updatefound", function () {
        var installing = reg.installing;
        if (!installing) return;
        installing.addEventListener("statechange", function () {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            showPrompt(installing);
          }
        });
      });
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (hatteController) window.location.reload();
      });
    }).catch(function () {});
  });
}
(function(){var s=document.getElementById('splash');if(!s)return;
var done=false;
var hide=function(){if(done)return;done=true;try{sessionStorage.setItem('bilanzSplashSeen','1');}catch(e){}
s.classList.add('hide');setTimeout(function(){if(s.parentNode)s.parentNode.removeChild(s);},400);
['click','touchstart','keydown','wheel','scroll'].forEach(function(ev){window.removeEventListener(ev,hide,true);});};
try{if(window.BilanzAndroid){hide();return;}if(sessionStorage.getItem('bilanzSplashSeen')==='1'){hide();return;}}catch(e){}
if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches){hide();return;}
['click','touchstart','keydown','wheel','scroll'].forEach(function(ev){window.addEventListener(ev,hide,{once:true,capture:true});});
setTimeout(hide,1000);})();
