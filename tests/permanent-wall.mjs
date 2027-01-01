import assert from "node:assert/strict";
import { permanent } from "../scripts/permanent.mjs";

// Software WebGL must be asked for explicitly, so this check owns its browser.
export async function checkPermanentWall(chromium, base) {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"],
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 700 }, hasTouch: true });
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => { if (response.status() >= 400) errors.push(response.url()); });
    const run = seconds => page.evaluate(s => { permanentWall.run(s); return permanentWall.state; }, seconds);
    await page.goto(base + "permanent.html");
    await page.waitForFunction(() => globalThis.permanentWall);
    assert(await page.locator("html.wall").count(), "the wall starts where WebGL 2 is available");
    assert(await page.locator(".selection").isHidden());
    await page.evaluate(() => permanentWall.freeze());
    await run(5);

    for (const [i, [slug]] of permanent.entries()) {
      await page.evaluate(i => permanentWall.walkTo(i), i);
      assert.equal((await run(3)).near, slug);
      await page.touchscreen.tap(...await page.evaluate(i => permanentWall.screen(i), i));
      assert.equal((await run(.1)).phase, "enter", slug + ": tapping a shadow opens it");
      assert.equal(page.url(), base + `works/${slug}/?from=permanent`);
      const work = page.frameLocator("#stage iframe");
      await work.locator(`[data-example="${slug}"][data-ready="true"]`).waitFor();
      await page.waitForFunction(() => permanentWall.state.ready);
      await page.evaluate(() => permanentWall.freeze());
      assert.equal((await run(6)).phase, "inside");
      assert.match(await page.title(), / \| Quivarium$/);
      if (i % 2) await page.goBack();
      else await work.locator("a.back").click();
      await page.waitForURL(base + "permanent.html");
      await page.evaluate(() => permanentWall.freeze());
      assert.equal((await run(3)).phase, "walk", slug + ": going back returns to the wall");
      assert.equal(await page.title(), "常設展 | Quivarium");
      await page.waitForFunction(() => !document.querySelector("#stage iframe"));
    }

    // Any other link leaves the wall together with the page.
    await page.evaluate(() => permanentWall.walkTo(0));
    await run(3);
    await page.keyboard.press("Enter");
    await page.frameLocator("#stage iframe").locator('[data-ready="true"]').waitFor();
    await page.waitForFunction(() => permanentWall.state.ready);
    await page.evaluate(() => permanentWall.freeze());
    await run(6);
    await page.frameLocator("#stage iframe").locator("a.wordmark").click();
    await page.waitForURL(base);

    await page.goto(base + "permanent.html");
    await page.locator("#to-list").click();
    assert(await page.locator(".selection").isVisible() && await page.locator("#wall").isHidden());
    await page.locator("#to-wall").click();
    assert(await page.locator("#wall canvas").isVisible() && await page.locator(".selection").isHidden());

    const plain = await browser.newPage({ javaScriptEnabled: false });
    await plain.goto(base + "permanent.html");
    assert.equal(await plain.locator(".selection li:visible").count(), permanent.length);
    assert(await plain.locator("#to-list, #to-wall, #wall").filter({ visible: true }).count() === 0);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
