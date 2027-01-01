import assert from "node:assert/strict";

// From the entrance, the school gathers into the title and the wall takes over from the same picture.
export async function checkPermanentArrival(chromium, base) {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"],
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 700 } });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => { if (response.status() >= 400) errors.push(response.url()); });
    const link = page.getByRole("link", { name: "常設展" });
    const prepared = () => page.waitForFunction(() => performance.getEntriesByType("resource").some(r => r.name.endsWith("/arrive.js")));
    await page.goto(base);
    await prepared();
    await link.click();
    assert.equal(page.url(), base, "the school gathers before the page changes");
    await page.waitForURL(base + "permanent.html");
    await page.waitForFunction(() => globalThis.permanentWall);
    await page.evaluate(() => permanentWall.freeze());
    assert(await page.evaluate(() => permanentArrival.fish.length > 50));
    assert.equal(await page.evaluate(() => { permanentWall.run(4); return permanentWall.state.phase; }), "walk");
    assert.equal(await page.locator("#arrival").count(), 0);
    assert(await page.locator(".site-header").isVisible());

    await page.reload();
    await page.waitForFunction(() => globalThis.permanentWall);
    assert.equal(await page.evaluate(() => permanentWall.state.phase), "walk", "a reload starts at the wall");

    // Going back must leave a working entrance, and a second tap skips the scene.
    await page.goBack();
    await page.waitForURL(base);
    await page.goto(base);
    await prepared();
    assert(await link.isVisible());
    await link.click();
    await link.dispatchEvent("click");
    await page.waitForURL(base + "permanent.html");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(base);
    await prepared();
    await link.click();
    await page.waitForURL(base + "permanent.html");
    assert.equal(await page.evaluate(() => globalThis.permanentArrival), undefined);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
