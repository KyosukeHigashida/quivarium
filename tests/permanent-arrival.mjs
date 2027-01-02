import assert from "node:assert/strict";

// The entrance and the wall are joined by one ripple. Whichever page was opened
// first hosts the other, so both directions are checked from both starts.
export async function checkPermanentArrival(chromium, base) {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"],
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  const hall = base + "permanent.html", errors = [];
  const visit = async (url, options = {}) => {
    const page = await (await browser.newContext({ viewport: { width: 320, height: 560 }, ...options })).newPage();
    page.setDefaultTimeout(20000);
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => { if (response.status() >= 400) errors.push(response.url()); });
    await page.goto(url);
    return page;
  };
  const settled = (page, at) => page.waitForFunction(at => globalThis.water?.at === at && !water.busy, at);
  const guest = page => page.frameLocator("iframe[data-water]");
  try {
    await Promise.all([(async () => {
      const page = await visit(base), title = await page.title();
      const link = page.getByRole("link", { name: "常設展" }), frame = () => page.frames().find(f => f.parentFrame() && f.url() === hall);
      await settled(page, "entrance");
      await link.click();
      assert.equal(page.url(), hall);
      await settled(page, "wall");
      assert.equal(await page.title(), "常設展 | Quivarium");

      // A work opened from here belongs to the same history.
      await frame().waitForFunction(() => permanentWall.state.phase === "walk");
      await frame().evaluate(() => { permanentWall.freeze(); permanentWall.walkTo(0); permanentWall.run(3); });
      await guest(page).locator("#wall canvas").press("Enter");
      assert.equal(page.url(), base + "works/hanoi/?from=permanent");
      await frame().waitForFunction(() => permanentWall.state.ready);
      await frame().evaluate(() => { permanentWall.freeze(); permanentWall.run(6); });
      await guest(page).frameLocator("#stage iframe").locator("a.back").click();
      await page.waitForURL(hall);
      await frame().evaluate(() => { permanentWall.freeze(); permanentWall.run(3); });
      assert.equal(await frame().evaluate(() => permanentWall.state.phase), "walk");

      await guest(page).locator("a.wordmark").click();
      await page.waitForURL(base);
      await settled(page, "entrance");
      assert.equal(await page.title(), title);
      assert.equal(await page.locator("iframe").count(), 0);
      assert(await link.isVisible());

      await page.goForward();
      await settled(page, "wall");
      await page.goBack();
      await settled(page, "entrance");
      assert.equal(page.url(), base);
    })(), (async () => {
      const page = await visit(hall);
      await settled(page, "wall");
      await page.locator("a.wordmark").click();
      assert.equal(page.url(), base);
      await settled(page, "entrance");
      assert(await guest(page).locator("#info").isVisible());
      await guest(page).getByRole("link", { name: "常設展" }).click();
      await page.waitForURL(hall);
      await settled(page, "wall");
      assert.equal(await page.locator("iframe").count(), 0);
      assert(await page.locator(".site-header").isVisible());
      await page.goForward();
      await settled(page, "entrance");
      await guest(page).getByRole("link", { name: "収蔵庫" }).click();
      await page.waitForURL(base + "archive.html");
    })(), (async () => {
      const page = await visit(base, { reducedMotion: "reduce" });
      await settled(page, "entrance");
      await page.getByRole("link", { name: "常設展" }).click();
      await page.waitForURL(hall);
      await settled(page, "wall");
      await page.locator("a.wordmark").click();
      await page.waitForURL(base);
      assert.equal(await page.locator("iframe").count(), 0);
    })()]);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
