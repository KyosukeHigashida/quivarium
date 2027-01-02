import assert from "node:assert/strict";
import { permanent } from "../scripts/permanent.mjs";

// Stands in for a device without WebGL 2, where the page stays a plain list.
// Only this page is affected: works keep the graphics they need.
export const withoutShadows = page => page.addInitScript(() => {
  if (!location.pathname.endsWith("/permanent.html")) return;
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    return type === "webgl2" ? null : getContext.call(this, type, ...rest);
  };
});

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

    // A finger on the wall scrolls it one to one and the light comes along; a finger on the light carries the light.
    const drag = (from, by, release = true) => page.evaluate(([from, by, release]) => {
      const canvas = document.querySelector("#wall canvas");
      canvas.setPointerCapture = () => {};
      const send = (type, x, y) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 5, pointerType: "touch", clientX: x, clientY: y }));
      const lamp = permanentWall.state.lamp;
      const start = from === "light" ? [lamp[0] + 50, lamp[1] + 50] : from; // a near miss still takes the light
      send("pointerdown", ...start);
      for (const part of [.1, .55, 1]) { send("pointermove", start[0] + by[0] * part, start[1] + by[1] * part); permanentWall.run(.1); }
      const held = permanentWall.state;
      if (release) { permanentWall.run(.1); send("pointercancel", start[0] + by[0], start[1] + by[1]); }
      return { held, start: lamp };
    }, [from, by, release]);
    await page.evaluate(() => permanentWall.walkTo(0));
    const before = await run(3);
    const scrolled = (await drag([330, 250], [-150, 0])).held;
    assert(Math.abs((scrolled.view[0] - before.view[0]) * before.scale - 135) < 1, "the wall follows the finger");
    assert.equal((await run(2)).phase, "walk");
    const light = await drag("light", [-60, -90]);
    assert(Math.hypot(light.held.lamp[0] - light.start[0] + 60, light.held.lamp[1] - light.start[1] + 90) < 6, "the light stays under the finger");
    assert(Math.abs(light.held.view[0] - (await run(0)).view[0]) < .01, "carrying the light leaves the wall in place");
    await run(3);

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

    // Without JavaScript or WebGL 2 the list takes the wall's place.
    const plain = await browser.newPage({ javaScriptEnabled: false });
    const flat = await browser.newPage();
    await withoutShadows(flat);
    for (const list of [plain, flat]) {
      await list.goto(base + "permanent.html");
      assert.equal(await list.locator(".selection li:visible").count(), permanent.length);
      assert(await list.locator("#wall").isHidden());
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
