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
