// ============================================================
// DUNKEL / KOMPAKT (Top-Navigation)
// ============================================================
const THEME_LABEL = {papier:"Papier",dunkel:"Dunkel",kontrast:"Kontrast",sepia:"Sepia",ozean:"Ozean",tanne:"Tanne"};
const SIZE_LABEL = {s:"S",m:"M",l:"L",xl:"XL"};
const FONT_LABEL = {sans:"Sans",serif:"Serif",lesen:"Lesen"};
const readStoredSetting = key => { try { return window.localStorage.getItem(key); } catch (storageError) { return null; } };
const writeStoredSetting = (key, value) => { try { window.localStorage.setItem(key, value); } catch (storageError) { /* Privater Modus: Einstellung gilt nur für diese Sitzung */ } };
function currentThemeName(){ return resolveThemeName(document.documentElement.getAttribute("data-theme") || readStoredSetting("bilanz.theme")); }
const THEME_META_COLOR = { papier:"#faf8f2", dunkel:"#171b28", kontrast:"#000000", sepia:"#f4ead8", ozean:"#0a1a33", tanne:"#0c2318" };
function applyTheme(themeName, persist){
  const validName = resolveThemeName(themeName);
  document.documentElement.setAttribute("data-theme", validName);
  if (persist !== false) writeStoredSetting("bilanz.theme", validName);
  const themeButton = document.getElementById("btnTheme");
  if (themeButton) themeButton.textContent = THEME_LABEL[validName];
  document.querySelectorAll("[data-theme-btn]").forEach(btn=>btn.classList.toggle("on", btn.getAttribute("data-theme-btn")===validName));
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute("content", THEME_META_COLOR[validName] || "#faf8f2");
  return validName;
}
function toggleTheme(){
  const nextIndex = (THEME_ORDER.indexOf(currentThemeName())+1)%THEME_ORDER.length;
  applyTheme(THEME_ORDER[nextIndex]);
}
function currentZoomPercent(){ return resolveZoomPercent(readStoredSetting("bilanz.zoom")); }
function applyZoom(percent){
  const validPercent = resolveZoomPercent(percent);
  const wrap = document.querySelector(".wrap");
  if (wrap) wrap.style.zoom = validPercent + "%";
  writeStoredSetting("bilanz.zoom", String(validPercent));
  const zoomValue = document.getElementById("zoomVal");
  if (zoomValue) zoomValue.textContent = validPercent + " %";
  return validPercent;
}
function stepZoom(direction){ return applyZoom(currentZoomPercent()+direction); }
function currentTextSize(){ return resolveTextSize(readStoredSetting("bilanz.size")); }
function applyTextSize(size){
  const validSize = resolveTextSize(size);
  document.documentElement.setAttribute("data-size", validSize);
  writeStoredSetting("bilanz.size", validSize);
  const sizeValue = document.getElementById("sizeVal");
  if (sizeValue) sizeValue.textContent = SIZE_LABEL[validSize];
  return validSize;
}
function stepTextSize(direction){
  const order = TEXT_SIZE_ORDER;
  const nextIndex = Math.min(order.length-1, Math.max(0, order.indexOf(currentTextSize())+direction));
  return applyTextSize(order[nextIndex]);
}
function applyFontFamily(font){
  const validFont = resolveFontFamily(font);
  document.documentElement.setAttribute("data-font", validFont);
  writeStoredSetting("bilanz.font", validFont);
  document.querySelectorAll("[data-font-btn]").forEach(btn=>btn.classList.toggle("on", btn.getAttribute("data-font-btn")===validFont));
  return validFont;
}
function currentFontFamily(){ return resolveFontFamily(document.documentElement.getAttribute("data-font") || readStoredSetting("bilanz.font")); }
const collectDisplaySettings = () => ({
  theme: currentThemeName(), zoom: currentZoomPercent(), size: currentTextSize(),
  font: currentFontFamily(), exportedAt: new Date().toISOString()
});
(function initSettingsTransfer(){
  const exportButton = document.getElementById("btnSettingsExport");
  const importInput = document.getElementById("settingsImport");
  if (exportButton) exportButton.addEventListener("click", ()=>{
    const blob = new Blob([JSON.stringify(collectDisplaySettings(), null, 2)], {type:"application/json"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "bilanz-einstellungen.json";
    document.body.appendChild(link);
    link.click();
    setTimeout(()=>{ URL.revokeObjectURL(link.href); link.remove(); }, 500);
  });
  if (importInput) importInput.addEventListener("change", ()=>{
    const file = importInput.files && importInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ()=>{
      try {
        const clean = sanitizeSettingsImport(JSON.parse(reader.result));
        if (!clean) return;
        applyTheme(clean.theme); applyZoom(clean.zoom); applyTextSize(clean.size); applyFontFamily(clean.font);
      } catch { /* ungültige Datei: still ignorieren */ }
    };
    reader.readAsText(file);
    importInput.value = "";
  });
})();
(function initDisplayControls(){
  document.querySelectorAll("[data-theme-btn]").forEach(btn=>btn.addEventListener("click", ()=>applyTheme(btn.getAttribute("data-theme-btn"))));
  document.querySelectorAll("[data-font-btn]").forEach(btn=>btn.addEventListener("click", ()=>applyFontFamily(btn.getAttribute("data-font-btn"))));
  const zoomOut = document.getElementById("btnZoomOut"), zoomIn = document.getElementById("btnZoomIn");
  if (zoomOut) zoomOut.addEventListener("click", ()=>stepZoom(-10));
  if (zoomIn) zoomIn.addEventListener("click", ()=>stepZoom(10));
  const sizeDown = document.getElementById("btnSizeDown"), sizeUp = document.getElementById("btnSizeUp");
  if (sizeDown) sizeDown.addEventListener("click", ()=>stepTextSize(-1));
  if (sizeUp) sizeUp.addEventListener("click", ()=>stepTextSize(1));
  const storedTheme = readStoredSetting("bilanz.theme");
  const darkQuery = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const autoTheme = ()=> (darkQuery && darkQuery.matches) ? "dunkel" : "papier";
  applyTheme(storedTheme || autoTheme(), !!storedTheme);
  // Ohne eigene Theme-Wahl folgt die Seite weiter der Systemeinstellung.
  if (darkQuery && darkQuery.addEventListener) {
    darkQuery.addEventListener("change", ()=>{ if(!readStoredSetting("bilanz.theme")) applyTheme(autoTheme(), false); });
  }
  applyZoom(readStoredSetting("bilanz.zoom"));
  applyTextSize(readStoredSetting("bilanz.size"));
  applyFontFamily(readStoredSetting("bilanz.font"));
})();
function toggleCompact(){
  const on = document.body.classList.toggle("compact");
  document.getElementById("btnCompact").classList.toggle("on", on);
  document.getElementById("btnCompact").textContent = on ? "Detail" : "Kompakt";
}

