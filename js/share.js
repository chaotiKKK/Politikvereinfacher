/* ============================================================
   FEHLERBERICHT UND TEILEN-DIALOG
   ============================================================ */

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
    ).concat(["", "Gerät: " + navigator.userAgent, "Sprache: " + navigator.language, "Version: 1.4.0"]).join("\n");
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

  // Geräte-Teilen (Web Share API), wenn der Browser es unterstützt.
  const actions = dialog.querySelector(".share-actions");
  if(actions && typeof navigator.share === "function"){
    const nativeBtn = document.createElement("button");
    nativeBtn.type = "button";
    nativeBtn.className = "btn";
    nativeBtn.id = "btnShareNative";
    nativeBtn.textContent = "Über Gerät teilen";
    nativeBtn.addEventListener("click", function(){
      const data = { title: "Die Bilanz der Republik", text: textEl.value || "", url: currentUrl };
      try{ Promise.resolve(navigator.share(data)).catch(function(){}); }catch(e){}
    });
    actions.insertBefore(nativeBtn, actions.firstChild);
  }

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
