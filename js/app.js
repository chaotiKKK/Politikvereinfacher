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

/* ---- Fokus-Falle in Dialogen ---- */
(function initDialogFocusTraps(){
  ["chapterDialog", "chartDialog", "shareDialog"].forEach(function(id){
    const d = document.getElementById(id); if(!d) return;
    d.addEventListener("keydown", function(e){
      if(e.key !== "Tab") return;
      const f = Array.from(d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(function(el){ return el.offsetParent !== null || el === document.activeElement; });
      if(!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
      else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
    });
  });
})();

/* ---- Tiefe Links: ?kapitel=III ---- */
(function initDeepLink(){
  let k = null;
  try{ k = new URLSearchParams(location.search).get("kapitel"); }catch(e){}
  if(!k) return;
  const raw = String(k).trim().toLowerCase();
  const map = { "überblick":"sec-kurz", "ueberblick":"sec-kurz", "inhalt":"sec-inhalt", "wirkung":"sec-wirkung", "offen":"sec-offen", "prüfstatus":"sec-offen", "pruefstatus":"sec-offen" };
  const id = map[raw] || (raw.indexOf("sec-") === 0 ? raw : "sec-" + raw);
  const sec = document.getElementById(id);
  if(!sec) return;
  setTimeout(function(){
    sec.scrollIntoView({behavior:"smooth", block:"start"});
    if(history.replaceState) history.replaceState(null, "", "#" + id);
  }, 400);
})();

/* ---- Sprache: UI-Chrome auf Englisch umschaltbar ---- */
(function initLanguage(){
  const btn = document.getElementById("btnLang");
  if(!btn) return;
  const KEY = "bilanzLang";
  const EN = {
    '.toc-links a[href="#sec-kurz"]':"Overview", '.toc-links a[href="#sec-inhalt"]':"Contents", '.toc-links a[href="#sec-wirkung"]':"Impact",
    '.toc-links a[href="#sec-i"]':"I Revenue", '.toc-links a[href="#sec-ii"]':"II Spending", '.toc-links a[href="#sec-iii"]':"III Debt",
    '.toc-links a[href="#sec-iv"]':"IV Foreign & Energy", '.toc-links a[href="#sec-v"]':"V Institutions", '.toc-links a[href="#sec-vi"]':"VI Security",
    '.toc-links a[href="#sec-vii"]':"VII Power", '.toc-links a[href="#sec-viii"]':"VIII Government", '.toc-links a[href="#sec-ix"]':"IX Housing",
    '.toc-links a[href="#sec-x"]':"X Personnel", '.toc-links a[href="#sec-xi"]':"XI US Wars", '.toc-links a[href="#sec-xii"]':"XII SU/RU Wars",
    '.toc-links a[href="#sec-xiii"]':"XIII Platforms", '.toc-links a[href="#sec-xiv"]':"XIV Debt Brake", '.toc-links a[href="#sec-xv"]':"XV Elections",
    '.toc-links a[href="#sec-offen"]':"Audit status"
  };
  const labels = [
    [".skip-link", "Skip to content"], ["#btnChapterMenu", "☰ Chapters"], ["#btnSearchJump", "Search"], ["#btnDcToggle", "View"],
    ["#chapterDialogTitle", "Chapters"], ["#chapterDialogClose", "Close"], ["#chartDialogTitle", "Chart"], ["#chartDialogClose", "Close"],
    [".chart-dialog-hint", "Tip: scroll sideways or pinch to zoom. Use Close or Esc to go back."], ["#btnSettingsExport", "Save (JSON)"]
  ];
  const orig = new Map();
  const remember = function(el){ if(!orig.has(el)) orig.set(el, el.textContent); };
  const apply = function(lang){
    /* Inhalte bleiben deutsch; das Sprachattribut bleibt "de". */
    Object.keys(EN).forEach(function(sel){ document.querySelectorAll(sel).forEach(function(el){ remember(el); el.textContent = lang === "en" ? EN[sel] : orig.get(el); }); });
    labels.forEach(function(pair){ const el = document.querySelector(pair[0]); if(!el) return; remember(el); el.textContent = lang === "en" ? pair[1] : orig.get(el); });
    const inp = document.getElementById("cardSearch");
    if(inp){
      if(!inp.dataset.dePh){ inp.dataset.dePh = inp.placeholder; inp.dataset.deAria = inp.getAttribute("aria-label") || ""; }
      inp.placeholder = lang === "en" ? "Search cards …" : inp.dataset.dePh;
      inp.setAttribute("aria-label", lang === "en" ? "Search cards" : inp.dataset.deAria);
    }
    btn.textContent = lang === "en" ? "DE" : "EN";
    btn.setAttribute("aria-label", lang === "en" ? "Switch language" : "Sprache wechseln");
    btn.setAttribute("aria-pressed", lang === "en" ? "true" : "false");
  };
  let lang = "de"; try{ lang = localStorage.getItem(KEY) === "en" ? "en" : "de"; }catch(e){}
  apply(lang);
  btn.addEventListener("click", function(){ lang = lang === "en" ? "de" : "en"; try{ localStorage.setItem(KEY, lang); }catch(e){} apply(lang); });
})();

/* ---- Opt-in Fehlerbericht über GitHub-Issues ---- */
(function initErrorReport(){
  const opt = document.getElementById("errOptIn"), btn = document.getElementById("btnErrReport");
  if(!opt || !btn) return;
  const KEY = "bilanzErrOptIn", EKEY = "bilanzErrors";
  let enabled = false; try{ enabled = localStorage.getItem(KEY) === "1"; }catch(e){}
  opt.checked = enabled;
  const load = function(){ try{ return JSON.parse(sessionStorage.getItem(EKEY) || "[]"); }catch(e){ return []; } };
  const save = function(list){ try{ sessionStorage.setItem(EKEY, JSON.stringify(list.slice(-20))); }catch(e){} };
  const addError = function(msg, src, line){
    if(!opt.checked) return;
    const list = load();
    list.push({ t: new Date().toISOString(), msg: String(msg == null ? "" : msg).slice(0, 300), src: String(src == null ? "" : src).slice(0, 200), line: line || 0 });
    save(list);
  };
  opt.addEventListener("change", function(){ try{ localStorage.setItem(KEY, opt.checked ? "1" : "0"); }catch(e){} });
  window.addEventListener("error", function(e){ addError(e.message, e.filename, e.lineno); });
  window.addEventListener("unhandledrejection", function(e){ addError("Promise: " + (e.reason && e.reason.message ? e.reason.message : e.reason), location.href, 0); });
  btn.addEventListener("click", function(){
    const list = load();
    const errs = list.length ? list : [{ t: new Date().toISOString(), msg: "Manueller Fehlerbericht", src: location.href, line: 0 }];
    const title = "Fehlerbericht: " + String(errs[errs.length - 1].msg).slice(0, 60);
    const body = ["**Fehlerbericht**", "", "Fehleranzahl: " + errs.length, "", "Fehler:"].concat(
      errs.map(function(e){ return "- " + e.t + " · " + e.msg + " (" + e.src + ":" + e.line + ")"; })
    ).concat(["", "Gerät: " + navigator.userAgent, "Sprache: " + navigator.language, "Version: 1.3.0"]).join("\n");
    const url = "https://github.com/chaotiKKK/Politikvereinfacher/issues/new?title=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body);
    if(window.BilanzAndroid){ location.href = url; }
    else { const w = window.open(url, "_blank", "noopener"); if(!w) location.href = url; }
  });
})();

/* ---- Teilen-Dialog: Kapitel, Diagramme, ganze App ---- */
(function initShareDialog(){
  const dialog = document.getElementById("shareDialog");
  const textEl = document.getElementById("shareText");
  const urlEl = document.getElementById("shareUrl");
  const closeBtn = document.getElementById("shareDialogClose");
  if(!dialog || !textEl || !urlEl) return;
  let currentUrl = "";
  function open(text, hash){
    textEl.value = text || "";
    currentUrl = location.origin + location.pathname + (hash || location.hash || "");
    urlEl.textContent = currentUrl;
    if(typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
  }
  window.openBilanzShare = open;
  if(closeBtn) closeBtn.addEventListener("click", ()=>dialog.close());
  dialog.addEventListener("click", function(e){ if(e.target === dialog) dialog.close(); });
  dialog.querySelectorAll("[data-share-net]").forEach(function(btn){
    btn.addEventListener("click", function(){
      const net = btn.getAttribute("data-share-net");
      const text = textEl.value || "";
      const full = text + (currentUrl ? ("\n" + currentUrl) : "");
      if(net === "copy"){
        const done = function(){ const old = btn.textContent; btn.textContent = "Kopiert"; setTimeout(function(){ btn.textContent = old; }, 1500); };
        if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(full).then(done).catch(function(){}); }
        else { try{ const ta = document.createElement("textarea"); ta.value = full; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); done(); }catch(e){} }
        return;
      }
      let u = "";
      if(net === "x") u = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text) + "&url=" + encodeURIComponent(currentUrl);
      else if(net === "facebook") u = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(currentUrl) + "&quote=" + encodeURIComponent(text);
      else if(net === "whatsapp") u = "https://wa.me/?text=" + encodeURIComponent(full);
      if(!u) return;
      if(window.BilanzAndroid){ location.href = u; }
      else { const w = window.open(u, "_blank", "noopener"); if(!w) location.href = u; }
    });
  });
  const appBtn = document.getElementById("btnShareApp");
  if(appBtn) appBtn.addEventListener("click", function(){ open("Die Bilanz der Republik: Bundesausgaben, Steuern, Schulden und Soziales – mit Quellen.", ""); });
  document.querySelectorAll("section.phase[id]").forEach(function(section){
    const nav = section.querySelector(".phase-nav"); if(!nav) return;
    const id = section.id;
    const cap = section.querySelector(".phase-tag .cap");
    const intro = section.querySelector(".phase-intro");
    const title = kapitelName(section) || "Kapitel";
    const extra = (intro ? intro.textContent : cap ? cap.textContent : "") || "";
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "btn share-btn print-hide"; btn.textContent = "Teilen";
    btn.setAttribute("aria-label", "Kapitel teilen: " + title);
    btn.addEventListener("click", function(){ open(title + (extra ? (" – " + extra) : ""), "#" + id); });
    const next = nav.querySelector(".next");
    if(next) nav.insertBefore(btn, next); else nav.appendChild(btn);
  });
  document.querySelectorAll(".chart-box, .wirk-map").forEach(function(host){
    const bar = host.nextElementSibling;
    if(!bar || !bar.classList.contains("chart-zoom-bar")) return;
    const title = diagrammName(host);
    const chapter = host.closest("section.phase[id]");
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "btn share-btn print-hide"; btn.textContent = "Teilen";
    btn.setAttribute("aria-label", "Diagramm teilen: " + title);
    btn.addEventListener("click", function(){ open(title, chapter ? ("#" + chapter.id) : ""); });
    bar.insertBefore(btn, bar.firstChild);
  });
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
