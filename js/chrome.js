/* ============================================================
   FOKUS-FALLEN, TIEFE LINKS UND SPRACHUMSCHALTUNG
   ============================================================ */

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
