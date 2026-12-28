const { test, expect } = require("@playwright/test");

test("offline cache contains all app assets and page reloads offline", async ({ page, context }) => {
  await page.goto("/deutschland-bilanz-optimiert.html");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const assets = await page.evaluate(() =>
    Array.from(document.querySelectorAll("script[src], link[rel=stylesheet][href]")).map((el) =>
      new URL(el.getAttribute("src") || el.getAttribute("href"), location.href).pathname
    )
  );
  expect(assets.length).toBeGreaterThan(10);
  await page.waitForFunction(
    async (list) => {
      const keys = await caches.keys();
      if (!keys.length) return false;
      const cache = await caches.open(keys[0]);
      const reqs = await cache.keys();
      return list.every((asset) => reqs.some((req) => new URL(req.url).pathname === asset));
    },
    assets,
    { timeout: 15000 }
  );
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page).toHaveTitle(/Bilanz/);
  expect(await page.locator("section.phase").count()).toBeGreaterThanOrEqual(16);
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).not.toBe("rgba(0, 0, 0, 0)");
});
