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
      await page.locator("[data-carousel-stage] img").waitFor();
      await screenshot("home");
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
      await go("rotary-updates");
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
      await go("rotary-for-planet");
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
      report.results.push({ viewport: name, status: "PASS", checks: ["carousel arrows", ...(name === "mobile" ? ["touch swipe"] : []),
        "68 communications and filters", "RYE images", "nonblank offline map", "video metadata", "newsletter download", "documents", "local form privacy", "zero foreign requests", "zero CSP violations"], video: metadata });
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
