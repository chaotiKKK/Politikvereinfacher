const { test, expect } = require("@playwright/test");

function conflictFixture() {
  return {
    data: [
      {
        id: "c1",
        name: "Testkonflikt Alpha",
        region: "Europa",
        status: "active",
        severity: 7,
        summary: "Ein Testkonflikt in Europa.",
        epicenter: { lat: 50, lon: 10 },
        started: { date: "2020-01-01" },
        parties: [{ name: "Partei A", country: "DE", role: "Angreifer" }],
        url: "https://example.com/alpha",
      },
      {
        id: "c2",
        name: "Testkonflikt Beta",
        region: "Asien",
        status: "escalating",
        severity: 9,
        summary: "Ein Testkonflikt in Asien.",
        epicenter: { lat: 30, lon: 100 },
        started: { date: "2021-02-02" },
        parties: [{ name: "Partei B", country: "CN", role: "Verteidiger" }],
        url: "https://example.com/beta",
      },
    ],
  };
}

async function mockConflictApi(page) {
  await page.route("https://globalnewsmap.org/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(conflictFixture()) })
  );
}

test("conflict page loads map and list", async ({ page }) => {
  await mockConflictApi(page);
  await page.goto("/konflikte-weltkarte.html");
  await expect(page).toHaveTitle(/Konflikt/);
  await expect(page.locator("#conflict-map")).toBeVisible();
  await expect(page.locator("#conflict-list .conflict-item")).toHaveCount(2);
  await expect(page.locator("#conflict-status")).toContainText("Konflikte geladen");
});

test("conflict search filters by name", async ({ page }) => {
  await mockConflictApi(page);
  await page.goto("/konflikte-weltkarte.html");
  await page.fill("#conflict-search", "Beta");
  await expect(page.locator("#conflict-list .conflict-item")).toHaveCount(1);
  await expect(page.locator("#conflict-list")).toContainText("Beta");
  await page.fill("#conflict-search", "");
  await expect(page.locator("#conflict-list .conflict-item")).toHaveCount(2);
});

test("conflict deep link opens conflict", async ({ page }) => {
  await mockConflictApi(page);
  await page.goto("/konflikte-weltkarte.html?konflikt=c2");
  // Wait for data load
  await page.waitForFunction(() => document.querySelectorAll("#conflict-list .conflict-item").length === 2);
  // Deep link should keep the konflikt param in the URL
  await expect(page).toHaveURL(/konflikt=c2/);
  // The deep-linked conflict should be highlighted in the list (within 1.5s window)
  await expect(page.locator(".conflict-item[data-id='c2']")).toHaveClass(/highlight/, { timeout: 2000 });
});

test("conflict filter by region via URL", async ({ page }) => {
  await mockConflictApi(page);
  await page.goto("/konflikte-weltkarte.html?region=Europa");
  await page.waitForFunction(() => document.querySelectorAll("#conflict-list .conflict-item").length === 1);
  await expect(page.locator("#conflict-list .conflict-item")).toHaveCount(1);
  await expect(page.locator("#conflict-list")).toContainText("Alpha");
});
