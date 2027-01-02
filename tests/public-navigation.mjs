import assert from "node:assert/strict";
import { permanent } from "../scripts/permanent.mjs";
import { withoutShadows } from "./permanent-wall.mjs";

// Keep diagnostics outside the renderer so even a stalled page can report them.
function observeNavigation(page) {
  const pending = new Map(), events = [];
  const start = Date.now();
  const note = message => {
    events.push(`+${Date.now() - start}ms ${message}`);
    if (events.length > 16) events.shift();
  };
  page.on("request", request => {
    pending.set(request, Date.now());
    if (request.isNavigationRequest()) note("navigate " + request.url());
  });
  page.on("requestfinished", request => pending.delete(request));
  page.on("requestfailed", request => {
    pending.delete(request);
    note(`${request.failure()?.errorText} ${request.url()}`);
  });
  page.on("response", response => {
    if (response.status() >= 400) note(`${response.status()} ${response.url()}`);
  });
  for (const event of ["domcontentloaded", "load", "crash"]) page.on(event, () => note(event));
  page.on("pageerror", error => note(error.message.slice(0, 300)));
  return () => ({
    url: page.url(),
    pending: [...pending].map(([r, since]) => `${Date.now() - since}ms ${r.resourceType()} ${r.url()}`),
    events,
  });
}

// Check geometry AND hit testing. A preview can cover the previous card
// without increasing the document's scrollWidth.
export async function checkPublicNavigation(browser, base, width) {
  const page = await browser.newPage({
    viewport: { width, height: 812 }, hasTouch: true, reducedMotion: "reduce",
  });
  page.setDefaultTimeout(10000);
  await withoutShadows(page); // The wall has its own check; this one is about the list.
  const diagnostics = observeNavigation(page);
  let stage = "open permanent gallery";
  let aborted = 0;
  try {
    for (const [slug] of permanent) {
      stage = "open the list before " + slug;
      await page.goto(base + "permanent.html");
      stage = "visit " + slug;
      const target = "works/" + slug + "/?from=permanent";
      const card = page.locator('.selection a[href="' + target + '"]');
      await page.evaluate(() => document.fonts.ready);
      await card.scrollIntoViewIfNeeded();
      assert(await card.evaluate(a => {
        const link = a.getBoundingClientRect();
        const image = a.querySelector(".preview").getBoundingClientRect();
        const title = a.querySelector("h2").getBoundingClientRect();
        return image.top >= link.top - 1 && image.bottom <= title.top + 1 &&
          a.contains(document.elementFromPoint(link.x + link.width / 2, link.y + link.height / 2));
      }), slug + ": preview and title must stay within their own link");
      await card.tap();
      await page.waitForURL(base + target);
      await page.locator('[data-ready="true"][data-example="' + slug + '"]').waitFor();
      stage = "return from " + slug;
      await page.locator("a.back").tap();
      await page.waitForURL(base + "permanent.html");
    }
    const slug = permanent[0][0];
    const url = base + "works/" + slug + "/";
    const moduleURL = url + "view.js";
    stage = "load with blocked module: " + slug;
    // Keep interception stable during navigation. Remove it only after load,
    // before the real retry. Never abort a second request.
    await page.route(moduleURL, async route => {
      if (aborted) return route.continue();
      aborted++;
      await route.abort();
    });
    await page.goto(url, { waitUntil: "load" });
    stage = "check failure notice: " + slug;
    const failure = page.locator("#work-error");
    await failure.waitFor();
    assert.equal(aborted, 1, "the injected module failure must actually run");
    assert.equal(await failure.locator("a").first().evaluate(a => a.href), base + "archive.html#works");
    stage = "retry " + slug;
    await page.unroute(moduleURL);
    await failure.locator("button").click();
    await page.locator(`[data-example="${slug}"][data-ready="true"]`).waitFor();
    assert(await failure.isHidden());
  } catch (error) {
    console.error("Public navigation failed", JSON.stringify({ width, stage, aborted, ...diagnostics() }));
    throw error;
  } finally {
    await page.close();
  }
}
