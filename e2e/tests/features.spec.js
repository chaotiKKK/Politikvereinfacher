const fs = require("fs");
const { test, expect } = require("@playwright/test");

const PUBLIC_URL = "https://chaotikkk.github.io/Politikvereinfacher/deutschland-bilanz-optimiert.html";

function wmFixture() {
  const now = Date.now();
  const day = (n) => new Date(now - n * 86400000).toISOString().slice(0, 10);
  return {
    Database: {
      Last_Update: new Date(now - 2 * 86400000).toISOString(),
      Publisher: "dawum.de",
      License: { Shortcut: "ODC-ODbL" },
    },
    Parliaments: { "0": { Name: "Bundestag" } },
    Institutes: { "1": { Name: "Testinstitut" } },
    Parties: {
      "1": { Shortcut: "CDU/CSU", Name: "CDU/CSU" },
      "2": { Shortcut: "SPD", Name: "SPD" },
    },
    Surveys: {
      "1": { Parliament_ID: "0", Date: day(30), Institute_ID: "1", Results: { "1": 30, "2": 20 } },
      "2": { Parliament_ID: "0", Date: day(120), Institute_ID: "1", Results: { "1": 28, "2": 22 } },
      "3": { Parliament_ID: "0", Date: day(250), Institute_ID: "1", Results: { "1": 26, "2": 24 } },
      "4": { Parliament_ID: "0", Date: day(700), Institute_ID: "1", Results: { "1": 25, "2": 25 } },
      "5": { Parliament_ID: "1", Date: day(100), Institute_ID: "1", Results: { "1": 40, "2": 10 } },
    },
  };
}

test("bookmarks: chapter is saved, listed in chapter dialog and can be removed", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  const btn = page.locator("#sec-i .phase-nav .bm-btn");
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await expect(btn).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await page.click("#btnChapterMenu");
  await expect(page.locator("#bmList .bm-item")).toHaveCount(1);
  await expect(page.locator("#bmList a")).toHaveAttribute("href", "#sec-i");
  await page.locator("#bmList a").click();
  await expect(page.locator("#chapterDialog")).toBeHidden();
  await page.click("#btnChapterMenu");
  await page.locator("#bmList .bm-remove").click();
  await expect(page.locator("#bmList .bm-empty")).toBeVisible();
});

test("bookmarks: chart can be saved and opened from the list", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  const host = page.locator("#box-abgabe");
  await host.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => !!document.querySelector("#box-abgabe svg"));
  await page.locator("#box-abgabe + .chart-zoom-bar .bm-btn").click();
  await expect(page.locator("#box-abgabe + .chart-zoom-bar .bm-btn")).toHaveAttribute("aria-pressed", "true");
  await page.click("#btnChapterMenu");
  await expect(page.locator("#bmList .bm-item")).toHaveCount(1);
  await expect(page.locator("#bmList a")).toHaveAttribute("href", "#box-abgabe");
  await expect(page.locator("#bmList")).toContainText("Diagramm");
});

test("chart dialog exports a PNG image", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  const host = page.locator("#box-abgabe");
  await host.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => !!document.querySelector("#box-abgabe svg"));
  await page.locator("#box-abgabe + .chart-zoom-bar .chart-zoom-btn").click();
  await expect(page.locator("#chartDialog")).toBeVisible();
  const downloadPromise = page.waitForEvent("download");
  await page.click("#btnChartImage");
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^bilanz-.+\.png$/);
  const filePath = await download.path();
  expect(fs.statSync(filePath).size).toBeGreaterThan(1000);
  await expect(page.locator("#chartImageHint")).toContainText("Bild gespeichert");
});

async function mockWahlApi(page) {
  await page.route("https://api.dawum.de/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(wmFixture()) })
  );
}

test("election monitor renders a trend chart for the selected period", async ({ page }) => {
  await mockWahlApi(page);
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.locator("#wmParl").selectOption("0");
  await page.waitForFunction(() => !!document.querySelector("#wmTrendOut svg"));
  await expect(page.locator("#wmStatus")).not.toHaveClass(/wm-leer/);
  expect(await page.locator("#wmTrendOut circle").count()).toBeGreaterThanOrEqual(6);
  await page.locator("#wmTrend").selectOption("6");
  await expect.poll(() => page.locator("#wmTrendOut circle").count()).toBe(4);
  await page.locator("#wmTrend").selectOption("24");
  await expect.poll(() => page.locator("#wmTrendOut circle").count()).toBe(8);
});

test("election trend shows data when snapshot window has no surveys", async ({ page }) => {
  await mockWahlApi(page);
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.locator("#wmParl").selectOption("1");
  await page.waitForFunction(() => !!document.querySelector("#wmTrendOut svg"));
  await expect(page.locator("#wmStatus")).toHaveClass(/wm-leer/);
  expect(await page.locator("#wmTrendOut circle").count()).toBe(2);
});

test("share dialog uses the device share sheet when available", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data) => { window.__shared = data; },
    });
  });
  await page.goto("/deutschland-bilanz-optimiert.html");
  const btn = page.locator("#sec-i .phase-nav .share-btn");
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await expect(page.locator("#shareDialog")).toBeVisible();
  await page.click("#btnShareNative");
  await page.waitForFunction(() => !!window.__shared);
  const shared = await page.evaluate(() => window.__shared);
  expect(shared.text).toContain("Wer zahlt ein");
  expect(shared.url).toBe(PUBLIC_URL + "#sec-i");
  expect(shared.title).toContain("Bilanz");
  await expect(page.locator("#shareStatus")).toHaveText("Über das Gerät geteilt.");
  await expect(page.locator("#shareStatus")).toHaveAttribute("data-art", "ok");
});

test("share dialog uses the fixed public URL instead of the local address", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  await openShareDialog(page);
  await expect(page.locator("#shareUrl")).toHaveText(PUBLIC_URL + "#sec-i");
  await page.click("#shareDialogClose");
  await page.click("#btnShareApp");
  await expect(page.locator("#shareUrl")).toHaveText(PUBLIC_URL);
  const shown = await page.locator("#shareUrl").textContent();
  expect(shown).not.toContain("127.0.0.1");
  expect(shown).not.toContain("localhost");
  expect(shown).not.toContain("appassets.androidplatform.net");
});

test("page has canonical URL and metadata for link previews", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  const meta = await page.evaluate(() => {
    const get = (sel) => { const el = document.querySelector(sel); return el ? el.getAttribute("content") || el.getAttribute("href") : null; };
    return {
      canonical: get('link[rel="canonical"]'),
      ogType: get('meta[property="og:type"]'),
      ogTitle: get('meta[property="og:title"]'),
      ogDescription: get('meta[property="og:description"]'),
      ogUrl: get('meta[property="og:url"]'),
      ogImage: get('meta[property="og:image"]'),
      twitterCard: get('meta[name="twitter:card"]'),
      twitterTitle: get('meta[name="twitter:title"]'),
      twitterDescription: get('meta[name="twitter:description"]'),
      twitterImage: get('meta[name="twitter:image"]'),
    };
  });
  expect(meta.canonical).toBe(PUBLIC_URL);
  expect(meta.ogUrl).toBe(PUBLIC_URL);
  expect(meta.ogType).toBe("website");
  expect(meta.ogTitle).toContain("Bilanz der Republik");
  expect(meta.ogDescription).toContain("Haushaltsbuch");
  expect(meta.ogImage).toBe("https://chaotikkk.github.io/Politikvereinfacher/icons/icon-512.png");
  expect(meta.twitterCard).toBe("summary");
  expect(meta.twitterTitle).toBe(meta.ogTitle);
  expect(meta.twitterDescription).toBe(meta.ogDescription);
  expect(meta.twitterImage).toBe(meta.ogImage);
});

async function openShareDialog(page) {
  const btn = page.locator("#sec-i .phase-nav .share-btn");
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await expect(page.locator("#shareDialog")).toBeVisible();
}

async function mockDeviceShare(page, behavior) {
  await page.addInitScript((mode) => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async () => {
        if (mode === "abort") {
          const err = new Error("abgebrochen");
          err.name = "AbortError";
          throw err;
        }
        if (mode === "error") throw new Error("Teilen fehlgeschlagen");
      },
    });
  }, behavior);
}

test("device share shows a visible message when the user cancels", async ({ page }) => {
  await mockDeviceShare(page, "abort");
  await page.goto("/deutschland-bilanz-optimiert.html");
  await openShareDialog(page);
  await page.click("#btnShareNative");
  await expect(page.locator("#shareStatus")).toHaveText("Teilen abgebrochen.");
  await expect(page.locator("#shareStatus")).toHaveAttribute("data-art", "hinweis");
});

test("device share shows a visible error when sharing fails", async ({ page }) => {
  await mockDeviceShare(page, "error");
  await page.goto("/deutschland-bilanz-optimiert.html");
  await openShareDialog(page);
  await page.click("#btnShareNative");
  await expect(page.locator("#shareStatus")).toHaveText("Teilen nicht möglich. Bitte Text und Link kopieren.");
  await expect(page.locator("#shareStatus")).toHaveAttribute("data-art", "fehler");
});

test("copy button confirms success with visible text", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (text) => { window.__copied = text; } },
    });
  });
  await page.goto("/deutschland-bilanz-optimiert.html");
  await openShareDialog(page);
  const copyBtn = page.locator('[data-share-net="copy"]');
  await copyBtn.click();
  await expect(page.locator("#shareStatus")).toHaveText("Text und Link kopiert.");
  await expect(page.locator("#shareStatus")).toHaveAttribute("data-art", "ok");
  await expect(copyBtn).toHaveText("Kopiert");
  const copied = await page.evaluate(() => window.__copied);
  expect(copied).toContain(PUBLIC_URL + "#sec-i");
  expect(copied).not.toContain("127.0.0.1");
});

test("copy button shows a visible error when copying fails", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => { throw new Error("kein Zugriff"); } },
    });
  });
  await page.goto("/deutschland-bilanz-optimiert.html");
  await openShareDialog(page);
  const copyBtn = page.locator('[data-share-net="copy"]');
  await copyBtn.click();
  await expect(page.locator("#shareStatus")).toHaveText("Kopieren nicht möglich. Bitte Text und Link von Hand markieren und kopieren.");
  await expect(page.locator("#shareStatus")).toHaveAttribute("data-art", "fehler");
  await expect(copyBtn).toHaveText("Text + Link kopieren");
});
