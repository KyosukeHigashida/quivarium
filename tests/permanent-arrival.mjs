import assert from "node:assert/strict";

// The entrance and the wall are joined by one ripple. Whichever page was opened
// first hosts the other, so both directions are checked from both starts.
export async function checkPermanentArrival(chromium, base) {
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"],
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
  const hall = base + "permanent.html", errors = [];
  const visit = async (url, options = {}, prepare) => {
    const page = await (await browser.newContext({ viewport: { width: 320, height: 560 }, ...options })).newPage();
    page.setDefaultTimeout(20000);
    page.on("pageerror", error => errors.push(error.message));
    page.on("response", response => { if (response.status() >= 400) errors.push(response.url()); });
    if (prepare) await page.addInitScript(prepare);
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

      // iOS can skip the wall when going back from a work. The visitor still lands on the wall.
      await frame().evaluate(() => { const [x, y] = permanentWall.screen(0), canvas = document.querySelector("#wall canvas");
        canvas.setPointerCapture = () => {};
        for (const type of ["pointerdown", "pointerup"]) canvas.dispatchEvent(new PointerEvent(type, { pointerId: 9, pointerType: "touch", clientX: x, clientY: y }));
        if (permanentWall.state.phase !== "walk") throw new Error("opened before the click");
        canvas.click(); });
      await page.waitForURL(base + "works/hanoi/?from=permanent");
      await page.evaluate(() => history.go(-2));
      await page.waitForURL(hall);
      await frame().evaluate(() => { permanentWall.freeze(); permanentWall.run(3); });
      assert.equal(await frame().evaluate(() => permanentWall.state.phase), "walk");
      assert.equal(await page.evaluate(() => water.at), "wall");

      await guest(page).locator("a.wordmark").click();
      await page.waitForURL(base);
      await settled(page, "entrance");
      assert.equal(await page.title(), title);
      assert(await page.locator("iframe[data-water]").isHidden());
      await link.waitFor();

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
      await guest(page).locator("#info").waitFor();
      await guest(page).getByRole("link", { name: "常設展" }).click();
      await page.waitForURL(hall);
      await settled(page, "wall");
      assert(await page.locator("iframe[data-water]").isHidden());
      await page.locator(".site-header").waitFor();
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
    })(), ...[base, hall].map(async url => {
      // iOS draws page content behind its bars, so the art reaches past the visible part.
      const page = await visit(url, { screen: { width: 320, height: 700 } }, () => {
        const supports = CSS.supports.bind(CSS);
        CSS.supports = (...rule) => rule[0] === "-webkit-touch-callout" || supports(...rule);
      });
      const held = () => page.waitForFunction(() => scrollY === 70);
      const covers = () => page.evaluate(() => [document.querySelector("iframe[data-water]"), document.querySelector(document.querySelector("#wall") ? "#wall canvas" : "canvas")]
        .map(art => { const box = art.getBoundingClientRect(); return [box.top, box.bottom]; }));
      const [here, there] = url === base ? ["entrance", "wall"] : ["wall", "entrance"];
      await settled(page, here);
      await page.locator("iframe[data-water]").waitFor({ state: "attached" });
      await held();
      assert.deepEqual(await covers(), [[-70, 700], [-70, 700]]);
      await page.evaluate(() => scrollTo(0, 0));
      await held();
      const logo = await page.locator(here === "wall" ? "a.wordmark" : "#brand").boundingBox();
      assert(logo.y >= 0 && logo.y < 60);
      await (here === "wall" ? page.locator("a.wordmark") : page.getByRole("link", { name: "常設展" })).click();
      await settled(page, there);
      const mark = await guest(page).locator(there === "wall" ? "a.wordmark" : "#brand").boundingBox();
      assert(mark.y >= 0 && mark.y < 60);
      await held();
    })]);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}

// The same page stays held at its offset in every engine, without needing WebGL.
export async function checkBleed(browser, base) {
  const page = await browser.newPage({ viewport: { width: 320, height: 560 } });
  try {
    page.setDefaultTimeout(20000);
    await page.addInitScript(() => {
      const supports = CSS.supports.bind(CSS);
      CSS.supports = (...rule) => rule[0] === "-webkit-touch-callout" || supports(...rule);
      for (const [side, size] of [["width", 320], ["height", 700]]) Object.defineProperty(screen, side, { get: () => size });
    });
    await page.goto(base);
    await page.waitForFunction(() => scrollY === 70, null, { timeout: 8000 }).catch(async () => assert.fail("not held: " + JSON.stringify(await page.evaluate(() =>
      ({ bleed, scrollY, innerHeight, screen: screen.height, page: document.documentElement.scrollHeight })))));
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForFunction(() => scrollY === 70);
    const art = await page.locator("canvas").first().evaluate(canvas => { const box = canvas.getBoundingClientRect(); return [box.top, box.bottom]; });
    assert.deepEqual(art, [-70, 700]);
  } finally { await page.close(); }
}
