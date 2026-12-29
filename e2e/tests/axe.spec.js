const { test } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;

async function runAxe(page) {
  return new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
}

function logViolations(label, results) {
  if (results.violations.length === 0) {
    console.log(`[axe] ${label}: no violations`);
    return;
  }
  console.log(`[axe] ${label}: ${results.violations.length} violation(s)`);
  for (const v of results.violations) {
    console.log(`  - ${v.id} (${v.impact}): ${v.description} — ${v.nodes.length} node(s)`);
  }
}

test("axe accessibility scan on main page", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.waitForTimeout(2000);
  const results = await runAxe(page);
  logViolations("main page", results);
});

test("axe accessibility scan with charts rendered", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html?selftest");
  await page.waitForTimeout(3000);
  const results = await runAxe(page);
  logViolations("charts rendered", results);
});

test("axe accessibility scan in chapter dialog", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.click("#btnChapterMenu");
  await page.waitForTimeout(500);
  const results = await runAxe(page);
  logViolations("chapter dialog", results);
});

test("axe accessibility scan in share dialog", async ({ page }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.click("#btnShareApp");
  await page.waitForTimeout(500);
  const results = await runAxe(page);
  logViolations("share dialog", results);
});
