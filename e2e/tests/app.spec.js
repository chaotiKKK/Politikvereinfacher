const { test, expect } = require("@playwright/test");

test("page loads with chapters and content", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  await expect(page).toHaveTitle(/Bilanz/);
  expect(await page.locator("section.phase").count()).toBeGreaterThanOrEqual(16);
  await expect(page.locator("#chapterDialog")).toBeAttached();
});

test("chapter dialog opens and closes", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.click("#btnChapterMenu");
  await expect(page.locator("#chapterDialog")).toBeVisible();
  await page.click("#chapterDialogClose");
  await expect(page.locator("#chapterDialog")).toBeHidden();
});

test("charts render svg", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html?selftest");
  await page.waitForTimeout(2500);
  expect(await page.locator(".chart-box svg").count()).toBeGreaterThan(30);
});

test("deep link scrolls to chapter", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html?kapitel=III");
  await expect(page).toHaveURL(/#sec-iii$/);
});

test("topic overview and glossary are present", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  if (process.env.E2E_DEBUG) {
    console.log(await page.evaluate(() => JSON.stringify({ url: location.href, title: document.title, toc: document.querySelectorAll(".toc-group").length, phases: document.querySelectorAll("section.phase").length })));
    console.log("locatorCount=" + await page.locator(".toc-group").count());
    console.log(await page.evaluate(() => JSON.stringify({ toc: document.querySelectorAll(".toc-group").length, grid: !!document.querySelector(".toc-grid"), sec: !!document.querySelector("#sec-inhalt"), frames: window.frames.length })));
  }
  expect(await page.locator(".toc-group").count()).toBeGreaterThanOrEqual(6);
  expect(await page.locator(".glossar details").count()).toBeGreaterThanOrEqual(4);
});

test("share dialog opens and shows a link", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.click("#btnShareApp");
  await expect(page.locator("#shareDialog")).toBeVisible();
  await expect(page.locator("#shareUrl")).toContainText("deutschland-bilanz-optimiert.html");
  await page.click("#shareDialogClose");
  await expect(page.locator("#shareDialog")).toBeHidden();
});

test("election states container exists", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  await expect(page.locator("#wmLaender")).toBeAttached();
});
