const fs = require("fs");
const { test, expect } = require("@playwright/test");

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
  expect(shared.url).toMatch(/#sec-i$/);
  expect(shared.title).toContain("Bilanz");
});
