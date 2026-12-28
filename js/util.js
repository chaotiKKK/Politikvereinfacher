const komma = v => { const x = Math.round(v*100); return x%100===0 ? String(Math.round(v)) : (x%10===0 ? (v).toFixed(1).replace(".",",") : (v).toFixed(2).replace(".",",")); }

/* ============================================================
    PURE FUNKTIONEN — Bilanza-Kern (keine Seiteneffekte, testbar)
    ============================================================ */
const THEME_ORDER = ["papier","dunkel","kontrast","sepia","ozean","tanne"];
const TEXT_SIZE_ORDER = ["s","m","l","xl"];
const FONT_FAMILY_ORDER = ["sans","serif","lesen"];

const resolveThemeName = rawValue => THEME_ORDER.includes(rawValue) ? rawValue : "papier";
const resolveTextSize = rawValue => TEXT_SIZE_ORDER.includes(rawValue) ? rawValue : "m";
const resolveFontFamily = rawValue => FONT_FAMILY_ORDER.includes(rawValue) ? rawValue : "sans";
const resolveZoomPercent = rawValue => {
  const parsed = Number.parseInt(rawValue, 10);
  if (!Number.isFinite(parsed)) return 100;
  return Math.min(150, Math.max(80, parsed));
};
const formatGermanInteger = value => {
  if (!Number.isFinite(value)) return "–";
  return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};
const formatGermanDecimal = (value, decimals = 1) => {
  if (!Number.isFinite(value)) return "–";
  const fixedParts = value.toFixed(decimals).split(".");
  const groupedInteger = fixedParts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return fixedParts.length > 1 ? groupedInteger + "," + fixedParts[1] : groupedInteger;
};
const parseGermanNumber = text => {
  const cleaned = String(text).replace(/[≈~><+]/g, "").replace(/ca\./g, "").trim();
  const match = cleaned.match(/-?\d[\d.\s]*,?\d*/);
  if (!match) return null;
  const parsed = Number.parseFloat(match[0].replace(/\./g, "").replace(/\s/g, "").replace(",", "."));
  return Number.isNaN(parsed) ? null : parsed;
};
const calculateDataCenterScenario = (itMegawatt, pueRatio) => {
  const safeMegawatt = Number.isFinite(itMegawatt) ? Math.min(Math.max(itMegawatt, 0), 10000) : 0;
  const safeRatio = Number.isFinite(pueRatio) ? Math.min(Math.max(pueRatio, 1), 3) : 1;
  const totalMegawatt = safeMegawatt * safeRatio;
  return { itMegawatt: safeMegawatt, pueRatio: safeRatio, totalMegawatt, annualTerawattHours: totalMegawatt * 8760 / 1e6 };
};
const calculateDataCenterEmissions = (annualTerawattHours, gramsPerKilowattHour) => {
  if (!Number.isFinite(annualTerawattHours) || !Number.isFinite(gramsPerKilowattHour)) return 0;
  return Math.max(0, annualTerawattHours) * Math.max(0, gramsPerKilowattHour) * 1000;
};
const escapeCsvCell = cell => {  const text = String(cell);
  return /[;"\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
};
const rowsToCsv = rows => rows.map(cells => cells.map(escapeCsvCell).join(";")).join("\r\n");
const sanitizeSettingsImport = rawObject => {
  if (!rawObject || typeof rawObject !== "object" || Array.isArray(rawObject)) return null;
  return {
    theme: resolveThemeName(rawObject.theme),
    zoom: resolveZoomPercent(rawObject.zoom),
    size: resolveTextSize(rawObject.size),
    font: resolveFontFamily(rawObject.font)
  };
};
const sanitizeMerkliste = rawList => {
  if (!Array.isArray(rawList)) return [];
  const result = [];
  const seen = new Set();
  rawList.forEach(item => {
    if (!item || typeof item !== "object") return;
    const typ = item.typ === "kapitel" ? "kapitel" : (item.typ === "diagramm" ? "diagramm" : null);
    const id = typeof item.id === "string" ? item.id : "";
    if (!typ || !/^[a-z0-9-]{1,60}$/.test(id)) return;
    const key = typ + ":" + id;
    if (seen.has(key)) return;
    seen.add(key);
    result.push({ typ: typ, id: id });
  });
  return result.slice(0, 40);
};

