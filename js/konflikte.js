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
 */
(function () {
  "use strict";

  const API = "https://globalnewsmap.org/api/v1/conflicts";
  const statusColor = { escalating: "#c0392b", active: "#e67e22", "de-escalating": "#f1c40f", frozen: "#7f8c8d" };
  const statusLabel = { escalating: "Eskalierend", active: "Aktiv", "de-escalating": "De-eskalierend", frozen: "Eingefroren" };

  let map = null;
  let markers = [];
  let allConflicts = [];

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

  function loadData() {
    const statusEl = document.getElementById("conflict-status");
    if (statusEl) statusEl.textContent = "Lade Konfliktdaten…";

    fetch(API, { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (d) {
        allConflicts = Array.isArray(d.data) ? d.data : [];
        renderMarkers(allConflicts);
        renderList(allConflicts);
        setupFilters();
        if (statusEl) statusEl.textContent = allConflicts.length + " Konflikte geladen (Stand: " + new Date().toLocaleDateString("de-DE") + ")";
      })
      .catch(function (err) {
        if (statusEl) statusEl.textContent = "Fehler beim Laden: " + (err.message || String(err));
      });
  }

  function renderMarkers(conflicts) {
    // Clear old markers
    markers.forEach(function (m) { map.removeLayer(m); });
    markers = [];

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
      markers.push(marker);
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
        const c = allConflicts.find(function (x) { return x.id === el.getAttribute("data-id"); });
        if (c && c.epicenter) {
          map.setView([c.epicenter.lat, c.epicenter.lon], 5);
        }
      });
    });
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // Filter controls
  function setupFilters() {
    const regionSel = document.getElementById("conflict-region");
    const statusSel = document.getElementById("conflict-status-filter");
    if (!regionSel || !statusSel) return;

    function applyFilters() {
      const region = regionSel.value;
      const status = statusSel.value;
      const filtered = allConflicts.filter(function (c) {
        if (region && c.region !== region) return false;
        if (status && c.status !== status) return false;
        return true;
      });
      renderMarkers(filtered);
      renderList(filtered);
    }

    regionSel.addEventListener("change", applyFilters);
    statusSel.addEventListener("change", applyFilters);

    // Populate region dropdown
    const regions = Array.from(new Set(allConflicts.map(function (c) { return c.region; }).filter(Boolean))).sort();
    regions.forEach(function (r) {
      const opt = document.createElement("option");
      opt.value = r;
      opt.textContent = r;
      regionSel.appendChild(opt);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    init();
  });
})();
