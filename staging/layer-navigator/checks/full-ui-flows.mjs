import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { launchBrowser, startAppServer, stopAppServer, appUrl, guardNetwork } from "./lib/harness.mjs";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.resolve(process.argv.find((arg) => arg.startsWith("--out="))?.slice(6) || path.join(os.tmpdir(), "rcs-full-ui-flows"));
fs.mkdirSync(out, { recursive: true });
const launched = await launchBrowser();
if (!launched.browser) { console.error(launched.reason); process.exitCode = 2; }
else {
  const browser = launched.browser;
  const report = { startedAt: new Date().toISOString(), apparatus: launched.playwright, results: [] };
  try {
    await startAppServer();
    const url = appUrl(appDir);
    for (const [name, viewport] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
      const context = await browser.newContext({ viewport, hasTouch: name === "mobile", isMobile: name === "mobile" });
      const foreign = [];
      const errors = [];
      await guardNetwork(context, url, foreign);
      await context.addInitScript(() => {
        window.__csp = [];
        document.addEventListener("securitypolicyviolation", (event) => window.__csp.push(event.violatedDirective));
      });
      const page = await context.newPage();
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(url);
      const go = async (id) => { await page.evaluate((value) => navigateTo(value, "layer-map"), id); };
      async function screenshot(id) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForTimeout(80);
        await page.screenshot({ path: path.join(out, name + "-" + id + ".png") });
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + " overflow in " + id);
      }
      const mapToggle = page.locator('.top-actions [data-action="map"]');
      const layerMap = page.locator('#layerMap');
      assert.equal(await mapToggle.getAttribute('aria-expanded'), 'false', 'Club content precedes the optional map');
      assert.equal(await page.locator('.club-identity strong').textContent(), 'RC Silesia');
      assert.equal(await page.locator('.club-navigation a').count(), 6);
      for (const link of await page.locator('.club-navigation a').all()) {
        assert(await link.isVisible());
        assert((await link.boundingBox()).height >= 44);
        const nodeId = await link.getAttribute('data-node-id');
        await link.click();
        assert.equal(new URL(page.url()).hash, '#' + nodeId);
        assert.equal(await link.getAttribute('aria-current'), 'page');
      }
      await go('home');
      await mapToggle.click();
      assert.equal(await mapToggle.getAttribute('aria-expanded'), 'true');
      const narrowContent = await page.locator('#main').boundingBox();
      await page.locator('[data-action="close-map"]').click();
      assert.equal(await mapToggle.getAttribute('aria-expanded'), 'false');
      await page.waitForFunction(() => getComputedStyle(document.querySelector('#layerMap')).visibility === 'hidden' || getComputedStyle(document.querySelector('#layerMap')).display === 'none');
      assert(!(await layerMap.isVisible()), 'Layer map must close on every viewport');
      assert(await mapToggle.evaluate((button) => button === document.activeElement), 'Closing map restores focus');
      if (name === 'desktop') assert((await page.locator('#main').boundingBox()).width > narrowContent.width + 200, 'Closed map must release its desktop column');
      await go('rotary-updates');
      assert(!(await layerMap.isVisible()), 'Render must preserve closed map');
      await mapToggle.click();
      assert(await layerMap.isVisible());
      await page.keyboard.press('Escape');
      assert.equal(await mapToggle.getAttribute('aria-expanded'), 'false');
      await mapToggle.click();
      await mapToggle.click();
      assert.equal(await mapToggle.getAttribute('aria-expanded'), 'false');
      if (name === 'desktop') {
        await page.setViewportSize({ width: 1100, height: 900 });
        await page.setViewportSize(viewport);
        assert(!(await layerMap.isVisible()), 'Resize must not reopen a closed map');
      } else {
        await mapToggle.click();
        await page.locator('.club-navigation [data-node-id="rye"]').click();
        assert.equal(await mapToggle.getAttribute('aria-expanded'), 'false', 'Mobile topic navigation closes map');
        await mapToggle.click();
        await page.locator('#layerMap [data-node-id="rotary-updates"].tree-title').click();
        assert.equal(await mapToggle.getAttribute('aria-expanded'), 'false', 'Mobile tree selection closes map');
      }
      await go('home');
      for (const id of await page.evaluate(() => Array.from(nodeIndex.keys()))) {
        await go(id);
        const oldLinks = await page.locator('#contentView a[href]').evaluateAll((links) => links.map((link) => link.href).filter((href) => /^https:\/\/rc-silesia\.github\.io\/WEBSITE\/(?:staging\/(?:index\.html)?|index\.html|mlodziez-(?:wymiana|rotaract)\.html|newsletter-preview\.html)?(?:#|$)/.test(href)));
        assert.deepEqual(oldLinks, [], `Old website navigation in ${id}`);
      }
      await go('about');
      const frequent = page.locator('#frequentSection');
      assert.equal(await frequent.evaluate((el) => el.tagName), 'DETAILS');
      assert(await frequent.evaluate((el) => Boolean(document.querySelector('#contentView').compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)), 'Adaptive shortcuts belong below club content');
      await frequent.locator('summary').click();
      assert(await frequent.evaluate((el) => el.open));
      assert(await frequent.locator('.frequent-link').first().isVisible());
      await frequent.locator('summary').click();
      await page.locator('#contentView a[data-node-id="events"]').first().click();
      assert.equal(await page.locator('#contentView h1').textContent(), 'Wydarzenia i spotkania');
      assert.equal(new URL(page.url()).origin, new URL(url).origin);
      await go('home');
      await page.locator("[data-carousel-stage] img").waitFor();
      const firstMedia = await page.locator('[data-carousel-stage] img').boundingBox();
      assert(firstMedia.y < viewport.height - 30, 'First club material should be visible without scrolling');
      const homeContact = page.locator('.home-actions .is-primary');
      assert.equal(await homeContact.getAttribute('href'), '#contact-meeting');
      await page.mouse.move(0, 0);
      assert.equal(await homeContact.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(247, 168, 27)');
      assert.equal(await homeContact.evaluate((el) => getComputedStyle(el).color), 'rgb(13, 43, 95)');
      await screenshot("home");
      if (name === 'mobile') {
        await page.setViewportSize({ width: 320, height: 800 });
        await screenshot('home-narrow');
        assert((await page.locator('[data-carousel-stage] img').boundingBox()).y < 770, 'Narrow mobile retains a hint of the first poster');
        await page.setViewportSize(viewport);
      }
      assert.equal(await page.locator("[data-carousel-count]").textContent(), "1 / 10");
      await page.getByRole("button", { name: "Następny slajd", exact: true }).click();
      assert.equal(await page.locator("[data-carousel-count]").textContent(), "2 / 10");
      await page.getByRole("button", { name: "Poprzedni slajd", exact: true }).click();
      if (name === "mobile") {
        const image = page.locator("[data-carousel-stage] img");
        await image.scrollIntoViewIfNeeded();
        const box = await image.boundingBox();
        assert(box && box.width > 100 && box.height > 100);
        const client = await context.newCDPSession(page);
        const x = box.x + box.width * 0.8, y = box.y + Math.min(box.height / 2, 200);
        await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
        await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x - 100, y }] });
        await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        await page.waitForFunction(() => document.querySelector("[data-carousel-count]").textContent === "2 / 10");
        await client.detach();
      }
      await go("about-meetings");
      const meeting = page.locator("#contentView").getByRole("link", { name: "Zapytaj o spotkanie", exact: true });
      assert.equal(await meeting.getAttribute("href"), "#contact-meeting", "Meeting inquiry must not launch a system mail handler");
      await meeting.click();
      assert.equal(await page.locator("#contentView h1").textContent(), "Zapytaj o spotkanie");
      for (const [method, host, subjectKey] of [["gmail", "mail.google.com", "su"], ["outlook", "outlook.live.com", "subject"]]) {
        const link = page.locator('[data-email-method="' + method + '"]');
        const destination = new URL(await link.getAttribute("href"));
        assert.equal(destination.protocol, "https:");
        assert.equal(destination.host, host);
        assert.equal(destination.searchParams.get("to"), "silesia@rotary.org.pl");
        assert.equal(destination.searchParams.get(subjectKey), "Spotkanie RC Silesia");
        assert.equal(await link.getAttribute("target"), "_blank");
      }
      assert.equal(await page.locator("[data-email-method=system]").getAttribute("href"), "mailto:silesia@rotary.org.pl?subject=Spotkanie%20RC%20Silesia");
      await page.evaluate(() => {
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
          writeText: async (value) => { window.__testEmailCopied = value; }
        } });
      });
      await page.locator("[data-copy-email]").click();
      assert.equal(await page.evaluate(() => window.__testEmailCopied), "silesia@rotary.org.pl");
      assert.match(await page.locator("[data-email-copy-status]").textContent(), /Skopiowano/);
      await screenshot("meeting-contact");
      await go("rotary-updates");
      assert.equal(await page.locator("#updates-tab-ri").getAttribute("aria-selected"), "true");
      const newsCount = await page.evaluate(() => window.RCS_RI_NEWS_DATA.entries.length);
      assert(newsCount > 0 && newsCount <= 12);
      assert.equal(await page.locator(".ri-news-item").count(), newsCount);
      for (const link of await page.locator(".ri-news-item a").all()) assert.equal(new URL(await link.getAttribute("href")).origin, "https://www.rotary.org");
      await screenshot("ri-news");
      await page.locator("#updates-tab-ri").press("ArrowRight");
      assert.equal(await page.locator("#updates-tab-forwarded").getAttribute("aria-selected"), "true");
      assert.equal(await page.locator(".rotary-update").count(), 12);
      await page.locator("#updates-search").fill("polio");
      assert.equal(await page.locator(".rotary-update").count(), 2);
      await page.locator("[data-updates-clear]").click();
      while (await page.locator("[data-updates-more]").isVisible()) await page.locator("[data-updates-more]").click();
      assert.equal(await page.locator(".rotary-update").count(), 68);
      await page.locator("#updates-topic").selectOption("peace");
      assert((await page.locator(".rotary-update").count()) > 0);
      await screenshot("updates");
      await go("rye");
      assert.equal(await page.locator('.club-navigation a[aria-current="page"]').textContent(), 'RYE');
      assert((await page.locator('.media-lead img').first().boundingBox()).y < viewport.height - 30);
      const images = page.locator("#contentView img");
      for (let i = 0; i < await images.count(); i++) {
        await images.nth(i).scrollIntoViewIfNeeded();
        assert(await images.nth(i).evaluate((img) => img.complete && img.naturalWidth > 0), "RYE image failed");
      }
      await screenshot("rye");
      await go("planting-registry");
      await page.locator("[data-load-map]").click();
      await page.locator(".leaflet-overlay-pane svg path").waitFor();
      const bounds = await page.locator(".leaflet-overlay-pane svg path").boundingBox();
      assert(bounds && bounds.width > 50 && bounds.height > 50, "Blank local basemap");
      await page.locator("[data-map-canvas]").scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, name + "-offline-map.png") });
      await page.locator("[data-hide-map]").click();
      assert(!(await page.locator('[data-map-canvas]').isVisible()), 'Planting map must hide');
      await page.locator('[data-load-map]').click();
      await page.locator('.leaflet-overlay-pane svg path').waitFor();
      await page.locator('[data-hide-map]').click();
      assert(!(await page.locator('[data-map-canvas]').isVisible()), 'Planting map must hide after reopening');
      await go("rotary-for-planet");
      assert.equal(await page.locator('#contentView').getAttribute('data-theme'), 'planet');
      assert.equal(await page.locator('.club-navigation a[aria-current="page"]').textContent(), 'PLANET');
      assert((await page.locator('.media-lead img').first().boundingBox()).y < viewport.height - 30, 'Planet photograph should precede documentation');
      await screenshot('planet');
      const video = page.locator("video");
      await video.scrollIntoViewIfNeeded();
      await video.evaluate((element) => element.load());
      await page.waitForFunction(() => document.querySelector("video").readyState >= 1);
      const metadata = await video.evaluate((element) => ({ width: element.videoWidth, height: element.videoHeight, duration: element.duration }));
      assert(metadata.width > 0 && metadata.height > 0 && metadata.duration > 0, "Local video metadata missing");
      await go("newsletter");
      const downloadPromise = page.waitForEvent("download");
      await page.locator('a[download][href*="newsletter.html"]').click();
      const download = await downloadPromise;
      const downloaded = await download.path();
      assert(downloaded && fs.statSync(downloaded).size > 1000, "Newsletter download failed");
      const standalone = await context.newPage();
      await standalone.goto(new URL("newsletter.html", url).href);
      assert.equal(await standalone.locator("body").evaluate((body) => getComputedStyle(body).backgroundColor), "rgb(244, 246, 249)");
      assert(await standalone.locator("img").evaluate((img) => img.complete && img.naturalWidth > 0));
      assert.deepEqual(await standalone.evaluate(() => window.__csp), []);
      await standalone.close();
      await go("documents-policies");
      for (const link of await page.locator("#contentView a[download]").all()) {
        const response = await context.request.get(new URL(await link.getAttribute("href"), url).href);
        assert.equal(response.status(), 200, "Missing document");
        assert((await response.body()).length > 1000);
      }
      await go("contact");
      await page.locator("#contact-name").fill("Synthetic QA");
      await page.locator("#contact-email").fill("qa@example.test");
      await page.locator("#contact-message").fill("Synthetic local-only test");
      await page.locator('input[name="privacy"]').check();
      await page.locator('button[type="submit"]').click();
      assert.match(await page.locator("[data-contact-status]").textContent(), /Nic nie zostało wysłane/);
      const stored = await page.evaluate(() => JSON.stringify([Object.values(localStorage), Object.values(sessionStorage)]));
      assert(!stored.includes("qa@example.test") && !stored.includes("Synthetic QA"), "Form content persisted");
      assert.deepEqual(errors, []);
      assert.deepEqual(foreign, []);
      assert.deepEqual(await page.evaluate(() => window.__csp), []);
      report.results.push({ viewport: name, status: "PASS", checks: ["club identity and six topic links", "club media visible in first viewport", "gold primary contact action", "collapsed adaptive shortcuts below content", "green Planet identity and early photographs", "layer map close/toggle/Escape and focus", "closed map survives render and resize", "all sections stay in new UI", "carousel arrows", ...(name === "mobile" ? ["touch swipe"] : []),
        "meeting inquiry stays on site", "webmail choices (links inspected, not opened)", "email copy (clipboard stub)",
        "cached RI headlines", "source tabs and keyboard navigation", "68 communications and filters", "RYE images", "nonblank offline map", "video metadata", "newsletter download", "documents", "local form privacy", "zero foreign requests", "zero CSP violations"], video: metadata });
      await context.close();
    }
    report.result = "PASS";
  } catch (error) {
    report.result = "FAIL";
    report.error = error.stack;
    process.exitCode = 1;
  } finally {
    await browser.close();
    await stopAppServer();
    report.finishedAt = new Date().toISOString();
    fs.writeFileSync(path.join(out, "flows.json"), JSON.stringify(report, null, 2) + "\n");
    console.log(JSON.stringify(report, null, 2));
  }
}
