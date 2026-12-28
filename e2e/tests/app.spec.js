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
