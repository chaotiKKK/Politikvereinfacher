/* Weltkarte aktiver Konflikte — Daten von globalnewsmap.org
 *
 * Polling/Umfragedaten: Bereits durch dawum.de abgedeckt (Projekt nutzt
 * api.dawum.de im Wahlmonitor, Kapitel XV). wahlergebnisse.io ist eine
 * Neuverpackung derselben Daten und bietet keinen Mehrwert.
 *
 * Fatality-Trend-Charts: Die Global News Map API liefert keine
 * Todesopfer-Daten (Felder: name, region, status, severity, summary,
 * epicenter, started, parties, developments_count). Alternativquellen
 * (ACLED, UCDP) erfordern API-Schlüssel bzw. Zugangs-Token, die nicht
 * direkt aus dem Browser abrufbar sind (Custom-HTTP-Header nötig).
 * Daher keine Fatality-Charts in dieser Version.
 *
 * Features:
 *   Offline-Support: API-Antworten werden gecacht (localStorage),
 *                   bei Netzabfall werden gecachte Daten angezeigt.
 *   Suchfeld: Filtert Konflikte nach Name, Region, Partien, Zusammenfassung.
 *   Deep-Links: ?konflikt=<id>, ?region=X, ?status=Y, ?q=Suchtext
 *   Aktivitätsanzeige: Letztes Update und Daten-Freshness-Indikator.
 */

(function () {
  "use strict";

  const API = "https://globalnewsmap.org/api/v1/conflicts";
  const cacheKey = "konflikte_cache_v1";
  const statusColor = { escalating: "#c0392b", active: "#e67e22", "de-escalating": "#f1c40f", frozen: "#7f8c8d" };
  const statusLabel = { escalating: "Eskalierend", active: "Aktiv", "de-escalating": "De-eskalierend", frozen: "Eingefroren" };

  let map = null;
  let markers = [];
  let markerById = {};
  let allConflicts = [];
  let lastUpdated = null;

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function isoDate(datestring) {
    if (!datestring) return "";
    try { return new Date(datestring).toLocaleDateString("de-DE"); } catch(e) { return datestring; }
  }

  function init() {
    const container = document.getElementById("conflict-map");
    if (!container) return;

    map = L.map(container, { worldCopyJump: true }).setView([20, 10], 2);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    loadData();
  }

  function nowStr() { return new Date().toLocaleDateString("de-DE") + " " + new Date().toLocaleTimeString("de-DE"); }

  function loadData() {
    const statusEl = document.getElementById("conflict-status");
    const activityEl = document.getElementById("conflict-activity");
    const activityDot = document.getElementById("conflict-activity-dot");
    const activityText = document.getElementById("conflict-activity-text");

    if (statusEl) statusEl.textContent = "Lade Konfliktdaten…";
    if (activityEl) {
      activityDot.style.background = "#555";
      activityText.textContent = "Lade Daten…";
      activityEl.style.display = "flex";
    }

    fetch(API, { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (d) {
        allConflicts = Array.isArray(d.data) ? d.data : [];
        lastUpdated = new Date();
        const deepLinkId = getDeepLinkId();
        renderData();
        setupFilters();
        if (deepLinkId) applyDeepLinkId(deepLinkId);
        saveCache();
        if (statusEl) {
          statusEl.textContent = allConflicts.length + " Konflikte geladen (Stand: " + nowStr() + ")";
        }
        if (activityEl) {
          activityDot.style.background = "#4caf50";
          activityText.textContent = "Daten geladen am " + nowStr();
        }
      })
      .catch(function (err) {
        if (statusEl) statusEl.textContent = "Fehler beim Laden: " + (err.message || String(err));
        // Fall back to cached data if available
        const cached = loadCache();
        if (cached && cached.data && cached.data.length > 0) {
          allConflicts = cached.data;
          lastUpdated = new Date(cached.ts);
          const deepLinkId2 = getDeepLinkId();
          renderData();
          setupFilters();
          if (deepLinkId2) applyDeepLinkId(deepLinkId2);
          if (statusEl) statusEl.textContent = allConflicts.length + " Konflikte (Offline – gecachte Daten vom " + isoDate(cached.ts) + ")";
          if (activityEl) {
            activityDot.style.background = "#ff9800";
            activityText.textContent = "Offline – gecachte Daten";
          }
        } else {
          if (activityEl) {
            activityDot.style.background = "#f44336";
            activityText.textContent = "Keine Daten verfügbar";
            activityEl.style.display = "flex";
          }
        }
      });
  }

  function saveCache() {
    try {
      localStorage.setItem(cacheKey, JSON.stringify({ data: allConflicts, ts: lastUpdated ? lastUpdated.getTime() : 0 }));
    } catch (e) { /* localStorage full or private mode */ }
  }

  function renderData() {
    renderMarkers(allConflicts);
    renderList(allConflicts);
    updateActivity();
    updateSearchCount(allConflicts.length);
  }

  function updateActivity() {
    const activityEl = document.getElementById("conflict-activity");
    const activityText = document.getElementById("conflict-activity-text");
    if (!activityEl || !lastUpdated) { if (activityEl) activityEl.style.display = "none"; return; }
    activityEl.style.display = "flex";
    document.getElementById("conflict-activity-dot").style.background = "#4caf50";
    activityText.textContent = "Daten geladen am " + isoDate(lastUpdated);
  }

  function renderMarkers(conflicts) {
    markers.forEach(function (m) { map.removeLayer(m); });
    markers = [];
    markerById = {};

    conflicts.forEach(function (c) {
      if (!c.epicenter || typeof c.epicenter.lat !== "number" || typeof c.epicenter.lon !== "number") return;

      const color = statusColor[c.status] || "#999";
      const icon = L.divIcon({
        className: "conflict-marker",
        html: '<div style="width:14px;height:14px;border-radius:50%;background:' + color + ';border:2px solid #fff;box-shadow:0 0 4px rgba(0,0,0,.4);"></div>',
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });

      const marker = L.marker([c.epicenter.lat, c.epicenter.lon], { icon: icon }).addTo(map);
      markerById[c.id] = marker;
      markers.push(marker);

      const parties = (c.parties || []).map(function (p) {
        return "<li><strong>" + esc(p.name) + "</strong> (" + esc(p.country) + ") — " + esc(p.role) + "</li>";
      }).join("");

      const popupHtml =
        '<div class="conflict-popup">' +
        '<h3>' + esc(c.name) + '</h3>' +
        '<p class="cp-status"><span style="color:' + color + ';font-weight:700;">' + (statusLabel[c.status] || c.status) + '</span> · Schweregrad ' + (c.severity || "?") + '/10</p>' +
        '<p class="cp-summary">' + esc(c.summary || "") + '</p>' +
        '<p class="cp-meta">Region: ' + esc(c.region || "") + ' · Seit: ' + esc((c.started && c.started.date) || "unbekannt") + '</p>' +
        (parties ? '<ul class="cp-parties">' + parties + '</ul>' : '') +
        '<a href="' + esc(c.url) + '" target="_blank" rel="noopener">Details →</a>' +
        '</div>';

      marker.bindPopup(popupHtml, { maxWidth: 320 });
    });
  }

  function renderList(conflicts) {
    const listEl = document.getElementById("conflict-list");
    if (!listEl) return;

    const sorted = conflicts.slice().sort(function (a, b) { return (b.severity || 0) - (a.severity || 0); });

    listEl.innerHTML = sorted.map(function (c) {
      const color = statusColor[c.status] || "#999";
      return '<div class="conflict-item" data-id="' + esc(c.id) + '">' +
        '<span class="ci-dot" style="background:' + color + ';"></span>' +
        '<span class="ci-name">' + esc(c.name) + '</span>' +
        '<span class="ci-region">' + esc(c.region || "") + '</span>' +
        '<span class="ci-sev">' + (c.severity || "?") + '</span>' +
        '</div>';
    }).join("");

    listEl.querySelectorAll(".conflict-item").forEach(function (el) {
      el.addEventListener("click", function () {
        const id = el.getAttribute("data-id");
        const c = allConflicts.find(function (x) { return x.id === id; });
        if (c && c.epicenter) {
          map.setView([c.epicenter.lat, c.epicenter.lon], 5);
          const marker = markerById[id];
          if (marker) marker.openPopup();
          // Update URL for deep-link sharing
          if (history.replaceState) {
            const params = new URLSearchParams(location.search);
            params.set("konflikt", id);
            history.replaceState(null, "", window.location.pathname + "?" + params.toString());
          }
        }
      });
    });
  }

  function runFilters(region, status, query) {
    const filtered = allConflicts.filter(function (c) {
      if (region && c.region !== region) return false;
      if (status && c.status !== status) return false;
      if (query && !tokenMatch(c, query)) return false;
      return true;
    });

    renderMarkers(filtered);
    renderList(filtered);
    updateSearchCount(filtered.length);
    updateUrlParams(region, status, query);
  }

  function tokenMatch(conflict, query) {
    const tokens = String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
    const text = [
      String(conflict.name || ""),
      String(conflict.region || ""),
      ...(conflict.parties || []).map(function (p) { return String(p.name || "") + " " + String(p.country || ""); }),
      String(conflict.summary || "")
    ].join(" ").toLowerCase();
    return tokens.every(function (t) { return text.includes(t); });
  }

  function updateSearchCount(visibleCount) {
    const total = allConflicts.length;
    const countEl = document.getElementById("conflict-count");
    if (!countEl) return;
    if (!document.getElementById("conflict-search").value || visibleCount === total) {
      countEl.textContent = "";
    } else {
      countEl.textContent = visibleCount + " von " + total + " Treffer";
    }
  }

  // ---- Deep-Link handling ----

  function readUrlParam(name) {
    try { return new URLSearchParams(location.search).get(name); } catch(e) { return null; }
  }

  function getDeepLinkId() {
    // Try ?konflikt= or hash #konflikt-<id>
    const param = readUrlParam("konflikt");
    if (param) return param;
    const hash = location.hash.slice(1);
    if (hash && markerById[hash]) return hash;
    return null;
  }

  function applyDeepLinkId(id) {
    const c = allConflicts.find(function (x) { return x.id === id; });
    if (!c) return;
    if (c.epicenter) {
      map.setView([c.epicenter.lat, c.epicenter.lon], 5);
    }
    // Open popup
    const marker = markerById[id];
    if (marker) marker.openPopup();
    // Highlight list item
    const item = document.querySelector(".conflict-item[data-id='" + id + "']");
    if (item) { item.scrollIntoView({ behavior: "smooth", block: "center" }); item.classList.add("highlight"); setTimeout(() => item.classList.remove("highlight"), 1500); }
  }

  function updateUrlParams(region, status, query) {
    const params = new URLSearchParams(location.search);
    if (region) params.set("region", region); else params.delete("region");
    if (status) params.set("status", status); else params.delete("status");
    if (query && String(query).trim()) params.set("q", query); else params.delete("q");
    if (history.replaceState) {
      const newPath = window.location.pathname + (params.toString() ? "?" + params.toString() : "");
      history.replaceState(null, "", newPath);
    }
  }

  // ---- Filter setup ----

  function setupFilters() {
    const regionSel = document.getElementById("conflict-region");
    const statusSel = document.getElementById("conflict-status-filter");
    const searchInp = document.getElementById("conflict-search");
    if (!regionSel || !statusSel) return;

    function applyFilters() {
      const region = regionSel.value;
      const status = statusSel.value;
      const query = searchInp ? searchInp.value : "";
      runFilters(region, status, query);
    }

    regionSel.addEventListener("change", applyFilters);
    statusSel.addEventListener("change", applyFilters);
    if (searchInp) searchInp.addEventListener("input", applyFilters);

    // Populate region dropdown
    const regions = Array.from(new Set(allConflicts.map(function (c) { return c.region; }).filter(Boolean))).sort();
    regions.forEach(function (r) {
      const opt = document.createElement("option");
      opt.value = r;
      opt.textContent = r;
      regionSel.appendChild(opt);
    });

    // Initial fill with any existing URL params
    const initRegion = readUrlParam("region");
    const initStatus = readUrlParam("status");
    const initQuery = readUrlParam("q");
    if (initRegion) regionSel.value = initRegion;
    if (initStatus) statusSel.value = initStatus;
    if (searchInp && initQuery) searchInp.value = initQuery;
    runFilters(regionSel.value, statusSel.value, searchInp ? searchInp.value : "");
  }

  document.addEventListener("DOMContentLoaded", function () {
    init();
  });
})();
