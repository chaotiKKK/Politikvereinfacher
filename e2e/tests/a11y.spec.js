const { test, expect } = require("@playwright/test");

const viewports = [
  { name: "desktop", width: 1280, height: 900 },
  { name: "mobile", width: 390, height: 740 },
];

async function auditTargets(page, rootSelector) {
  return page.evaluate((rootSel) => {
    const root = (rootSel && document.querySelector(rootSel)) || document;
    const small = [];
    const noname = [];
    const seen = new Set();
    root.querySelectorAll("button, a[href], select, summary, [role=button]").forEach((el) => {
      if (el instanceof SVGElement) return;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width === 0 || r.height === 0 || cs.visibility === "hidden" || cs.display === "none") return;
      const name = (el.getAttribute("aria-label") || el.textContent || "").trim();
      if (!name) noname.push(el.tagName + "." + el.className);
      const inlineTextLink =
        el.tagName === "A" && cs.display === "inline" && el.closest("p, li, td, .sub, .foot, .lesehilfe, .callout");
      if (!inlineTextLink && (r.height < 23.5 || r.width < 23.5)) {
        const key = el.tagName + "." + el.className + "|" + Math.round(r.width) + "x" + Math.round(r.height);
        if (!seen.has(key)) {
          seen.add(key);
          small.push(key + " (" + name.slice(0, 30) + ")");
        }
      }
    });
    return { small, noname: Array.from(new Set(noname)) };
  }, rootSelector);
}

async function auditHeadings(page) {
  return page.evaluate(() => {
    const heads = Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).filter((h) => {
      const r = h.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    const jumps = [];
    let prev = 0;
    let prevTag = "";
    heads.forEach((h) => {
      const lvl = +h.tagName[1];
      if (prev && lvl > prev + 1) jumps.push(prevTag + " -> " + h.tagName + ": " + h.textContent.trim().slice(0, 30));
      prev = lvl;
      prevTag = h.tagName;
    });
    const imgsNoAlt = Array.from(document.querySelectorAll("img")).filter((i) => !i.hasAttribute("alt")).length;
    return { jumps, imgsNoAlt };
  });
}

const themes = ["papier", "dunkel", "kontrast", "sepia", "ozean", "tanne"];

async function auditContrast(page, theme) {
  return page.evaluate((themeName) => {
    function parseColor(str) {
      const m = String(str || "").match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const parts = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number);
      if (parts.length < 3) return null;
      return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
    }
    function blend(fg, bg) {
      const a = fg.a;
      return {
        r: fg.r * a + bg.r * (1 - a),
        g: fg.g * a + bg.g * (1 - a),
        b: fg.b * a + bg.b * (1 - a),
        a: 1,
      };
    }
    function luminance(c) {
      const ch = [c.r, c.g, c.b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    }
    function contrast(a, b) {
      const l1 = luminance(a), l2 = luminance(b);
      const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
      return (hi + 0.05) / (lo + 0.05);
    }
    function effectiveBackground(el) {
      const layers = [];
      let n = el;
      while (n && n.nodeType === 1) {
        const c = parseColor(getComputedStyle(n).backgroundColor);
        if (c && c.a > 0) layers.push(c);
        n = n.parentElement;
      }
      let base = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) base = blend(layers[i], base);
      return base;
    }
    function hiddenByAncestor(el) {
      let n = el;
      while (n && n.nodeType === 1) {
        const cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.99) return true;
        if (n.getAttribute("aria-hidden") === "true" || n.hasAttribute("hidden")) return true;
        n = n.parentElement;
      }
      return false;
    }
    const out = [];
    const seen = new Set();
    document.querySelectorAll("body *").forEach((el) => {
      if (el instanceof SVGElement || el instanceof MathMLElement) return;
      const tag = el.tagName;
      if (["SCRIPT", "STYLE", "NOSCRIPT", "OPTION", "INPUT", "TEXTAREA", "SELECT", "BR", "HR", "IMG", "CANVAS", "VIDEO", "AUDIO"].includes(tag)) return;
      const text = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").replace(/\s+/g, " ").trim();
      if (!text) return;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.right <= 0 || r.left < -100) return;
      if (el.disabled || el.closest("[disabled]")) return;
      if (hiddenByAncestor(el)) return;
      const cs = getComputedStyle(el);
      const fgRaw = parseColor(cs.color);
      if (!fgRaw) return;
      const bg = effectiveBackground(el);
      const fg = blend(fgRaw, bg);
      const size = parseFloat(cs.fontSize) || 16;
      const weight = parseInt(cs.fontWeight, 10) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      const required = large ? 3 : 4.5;
      const ratio = contrast(fg, bg);
      if (ratio + 0.05 < required) {
        const key = tag + "." + el.className + "|" + text.slice(0, 25);
        if (seen.has(key)) return;
        seen.add(key);
        out.push({
          theme: themeName,
          el: tag + (el.className ? "." + String(el.className).split(" ").join(".") : ""),
          text: text.slice(0, 40),
          ratio: Math.round(ratio * 100) / 100,
          required,
          size: Math.round(size * 10) / 10,
          weight,
          fg: cs.color,
          bg: "rgb(" + Math.round(bg.r) + ", " + Math.round(bg.g) + ", " + Math.round(bg.b) + ")",
        });
      }
    });
    return out;
  }, theme);
}

for (const vp of viewports) {
  test(`accessibility baseline on ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/deutschland-bilanz-optimiert.html");
    await page.waitForTimeout(800);

    const pageTargets = await auditTargets(page, null);
    expect(pageTargets.small, "interaktive Ziele unter 24 px").toEqual([]);
    expect(pageTargets.noname, "interaktive Ziele ohne Namen").toEqual([]);
    const headings = await auditHeadings(page);
    expect(headings.jumps, "Überschriften springen eine Ebene").toEqual([]);
    expect(headings.imgsNoAlt).toBe(0);

    // Kapitelmenü mit einem gemerkten Kapitel öffnen und prüfen.
    const bookmarkBtn = page.locator("#sec-i .phase-nav .bm-btn");
    await bookmarkBtn.scrollIntoViewIfNeeded();
    await bookmarkBtn.click();
    await page.click("#btnChapterMenu");
    await expect(page.locator("#chapterDialog")).toBeVisible();
    await expect(page.locator("#bmList .bm-remove")).toBeVisible();
    const menuTargets = await auditTargets(page, "#chapterDialog");
    expect(menuTargets.small, "Ziele im Kapitelmenü unter 24 px").toEqual([]);
    expect(menuTargets.noname, "Ziele im Kapitelmenü ohne Namen").toEqual([]);
    await page.click("#chapterDialogClose");

    // Diagramm-Dialog öffnen und prüfen.
    const host = page.locator("#box-abgabe");
    await host.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => !!document.querySelector("#box-abgabe svg"));
    await page.locator("#box-abgabe + .chart-zoom-bar .chart-zoom-btn").click();
    await expect(page.locator("#chartDialog")).toBeVisible();
    const chartTargets = await auditTargets(page, "#chartDialog");
    expect(chartTargets.small, "Ziele im Diagramm-Dialog unter 24 px").toEqual([]);
    expect(chartTargets.noname, "Ziele im Diagramm-Dialog ohne Namen").toEqual([]);
    await page.click("#chartDialogClose");
  });
}

test("color contrast meets WCAG AA in all six themes", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.waitForTimeout(800);
  const all = [];
  for (const theme of themes) {
    await page.evaluate((t) => applyTheme(t, false), theme);
    await page.waitForTimeout(150);
    const violations = await auditContrast(page, theme);
    all.push(...violations);
  }
  const report = all.map((v) => `${v.theme} ${v.el} "${v.text}" ${v.ratio}:1 (braucht ${v.required}:1, ${v.size}px/${v.weight}, ${v.fg} auf ${v.bg})`);
  expect(report, "zu niedriger Textkontrast (WCAG AA)").toEqual([]);
});

test("keyboard: skip link, search shortcut and focus ring work", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.waitForTimeout(500);
  await page.keyboard.press("Tab");
  await expect(page.locator(".skip-link")).toBeFocused();
  const focusStyle = await page.locator(".skip-link").evaluate((el) => {
    const cs = getComputedStyle(el);
    return { outlineStyle: cs.outlineStyle, outlineWidth: parseFloat(cs.outlineWidth) || 0 };
  });
  expect(focusStyle.outlineStyle).not.toBe("none");
  expect(focusStyle.outlineWidth).toBeGreaterThanOrEqual(2);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#sec-kurz$/);
  await page.locator("body").click({ position: { x: 5, y: 5 } });
  await page.keyboard.press("/");
  await expect(page.locator("#cardSearch")).toBeFocused();
});

test("keyboard: chapter and chart dialogs open, trap focus and close with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.waitForTimeout(500);

  await page.locator("#btnChapterMenu").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#chapterDialog")).toBeVisible();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    const inside = await page.evaluate(() => !!document.activeElement.closest("#chapterDialog"));
    expect(inside, "Fokus bleibt im Kapitelmenü").toBe(true);
  }
  await page.keyboard.press("Shift+Tab");
  const stillInside = await page.evaluate(() => !!document.activeElement.closest("#chapterDialog"));
  expect(stillInside, "Shift+Tab bleibt im Kapitelmenü").toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator("#chapterDialog")).toBeHidden();
  await expect(page.locator("#btnChapterMenu")).toBeFocused();

  const host = page.locator("#box-abgabe");
  await host.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => !!document.querySelector("#box-abgabe svg"));
  const zoomBtn = page.locator("#box-abgabe + .chart-zoom-bar .chart-zoom-btn");
  await zoomBtn.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#chartDialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#chartDialog")).toBeHidden();
  await expect(zoomBtn).toBeFocused();
});

test("screen readers announce election status, copy, saved image and update banner", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => {} } });
  });
  await page.route("https://api.dawum.de/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ Database: { Last_Update: new Date().toISOString() }, Parties: {}, Institutes: {}, Surveys: {} }) })
  );
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.waitForTimeout(500);

  // Wahlstatus ist eine Live-Region.
  const wmStatus = page.locator("#wmStatus");
  await expect(wmStatus).toHaveAttribute("role", "status");
  await expect(wmStatus).toHaveAttribute("aria-live", "polite");
  await expect(wmStatus).toHaveAttribute("aria-atomic", "true");

  // Kopiert: Knopf und Statusmeldung sind für Screenreader vorgesehen.
  await page.click("#btnShareApp");
  await expect(page.locator("#shareDialog")).toBeVisible();
  const copyBtn = page.locator('[data-share-net="copy"]');
  await copyBtn.click();
  await expect(page.locator("#shareStatus")).toHaveText("Text und Link kopiert.");
  await expect(page.locator("#shareStatus")).toHaveAttribute("role", "status");
  await expect(page.locator("#shareStatus")).toHaveAttribute("aria-live", "polite");
  await expect(copyBtn).toHaveAttribute("aria-live", "polite");
  await expect(copyBtn).toHaveText("Kopiert");
  await page.click("#shareDialogClose");

  // Bild gespeichert: Hinweis ist eine Live-Region und wird gefüllt.
  const host = page.locator("#box-abgabe");
  await host.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => !!document.querySelector("#box-abgabe svg"));
  await page.locator("#box-abgabe + .chart-zoom-bar .chart-zoom-btn").click();
  await expect(page.locator("#chartDialog")).toBeVisible();
  await expect(page.locator("#chartImageHint")).toHaveAttribute("role", "status");
  await expect(page.locator("#chartImageHint")).toHaveAttribute("aria-live", "polite");
  const downloadPromise = page.waitForEvent("download");
  await page.click("#btnChartImage");
  await downloadPromise;
  await expect(page.locator("#chartImageHint")).toContainText("Bild gespeichert");
  await page.click("#chartDialogClose");

  // Update-Banner: Live-Region mit Hinweis und Knopf.
  const result = await page.evaluate(() => {
    let sent = null;
    zeigeUpdateBanner({ postMessage: (m) => { sent = m; } });
    const bar = document.getElementById("sw-update-banner");
    const attrs = { role: bar.getAttribute("role"), live: bar.getAttribute("aria-live"), atomic: bar.getAttribute("aria-atomic") };
    const text = bar.textContent;
    bar.querySelector("button").click();
    return { attrs, text, sent };
  });
  expect(result.attrs).toEqual({ role: "status", live: "polite", atomic: "true" });
  expect(result.text).toContain("Neue Version verfügbar.");
  expect(result.sent).toEqual({ type: "SKIP_WAITING" });
});
