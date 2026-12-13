import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { appUrl, guardNetwork, launchBrowser, startAppServer, stopAppServer } from "./lib/harness.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const option = (name) => process.argv.find((arg) => arg.startsWith("--" + name + "="))?.slice(name.length + 3);
const appDir = path.resolve(option("app-dir") || path.join(here, ".."));
const out = path.resolve(option("out") || path.join(os.tmpdir(), "rcs-carousel-playback"));
const hash = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const report = { startedAt: new Date().toISOString(), subject: { interactiveSha256: hash(path.join(appDir, "interactive.js")) },
  verifierSha256: hash(fileURLToPath(import.meta.url)), rows: [] };
const launched = await launchBrowser();
if (!launched.browser) {
  report.result = "INCONCLUSIVE"; report.reason = launched.reason; process.exitCode = 2;
} else {
  const browser = launched.browser;
  report.apparatus = launched.playwright;
  try {
    await startAppServer();
    const url = appUrl(appDir);
    const cases = [
      ["two full loops, pointer/touch interaction and explicit pause", async (page, mobile) => {
        const play = page.locator("[data-carousel-play]");
        const total = await page.evaluate(() => window.RCS_INTERACTIVE.safeSlides().length);
        await play.click();
        if (mobile) await page.locator("[data-carousel-stage] img").tap();
        else { await page.mouse.move(0, 0); await page.locator(".club-carousel").hover(); }
        assert.equal(await play.getAttribute("aria-pressed"), "true", "Pointer/touch cancelled the show");
        for (let step = 1; step <= total * 2; step++) {
          await page.clock.fastForward(8001);
          assert.equal(await page.locator("[data-carousel-count]").textContent(), (step % total + 1) + " / " + total, "Loop stopped at step " + step);
          assert.equal(await play.getAttribute("aria-pressed"), "true");
        }
        await play.click();
        const paused = await page.locator("[data-carousel-count]").textContent();
        await page.clock.fastForward(24001);
        assert.equal(await page.locator("[data-carousel-count]").textContent(), paused);
        assert.equal(await play.getAttribute("aria-pressed"), "false");
      }],
      ["real video playback holds the slide and resumes on native ended", async (page) => {
        await showVideo(page);
        const play = page.locator("[data-carousel-play]");
        const count = await page.locator("[data-carousel-count]").textContent();
        await play.click();
        const video = page.locator("[data-carousel-stage] video");
        await video.click();
        await video.evaluate(async (element) => { element.muted = true; await element.play(); });
        assert.equal(await play.getAttribute("aria-pressed"), "true", "Video interaction cancelled autoplay intent");
        await page.clock.fastForward(24001);
        assert.equal(await page.locator("[data-carousel-count]").textContent(), count, "Slideshow interrupted video");
        assert(await video.evaluate((element) => !element.paused && !element.ended));
        await video.evaluate((element) => { element.currentTime = element.duration - 0.15; });
        await page.waitForFunction((previous) => document.querySelector("[data-carousel-count]").textContent !== previous, count);
        assert.equal(await play.getAttribute("aria-pressed"), "true", "Show did not resume after video");
        const resumed = await page.locator("[data-carousel-count]").textContent();
        await page.clock.fastForward(8001);
        assert.notEqual(await page.locator("[data-carousel-count]").textContent(), resumed);
      }],
      ["explicit pause remains stopped when video ends", async (page) => {
        await showVideo(page);
        const play = page.locator("[data-carousel-play]");
        await play.click();
        const video = page.locator("[data-carousel-stage] video");
        await video.evaluate(async (element) => { element.muted = true; await element.play(); });
        await play.click();
        const count = await page.locator("[data-carousel-count]").textContent();
        await video.evaluate((element) => new Promise((resolve) => {
          element.addEventListener("ended", () => resolve(true), { once: true });
          element.currentTime = element.duration - 0.15;
        }));
        await page.clock.fastForward(24001);
        assert.equal(await page.locator("[data-carousel-count]").textContent(), count);
        assert.equal(await play.getAttribute("aria-pressed"), "false");
      }],
      ["simulated visibility suspension, keyboard focus and navigation cleanup", async (page) => {
        const play = page.locator("[data-carousel-play]");
        await play.click();
        await page.evaluate(() => {
          Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
          document.dispatchEvent(new Event("visibilitychange"));
        });
        const count = await page.locator("[data-carousel-count]").textContent();
        await page.clock.fastForward(24001);
        assert.equal(await page.locator("[data-carousel-count]").textContent(), count);
        assert.equal(await play.getAttribute("aria-pressed"), "true");
        await page.evaluate(() => {
          Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
          document.dispatchEvent(new Event("visibilitychange"));
        });
        await page.clock.fastForward(8001);
        assert.notEqual(await page.locator("[data-carousel-count]").textContent(), count);
        await page.keyboard.press("Tab");
        assert.equal(await play.getAttribute("aria-pressed"), "false", "Keyboard focus must stop rotation");
        await play.click();
        await page.evaluate(() => navigateTo("events", "layer-map"));
        await page.clock.fastForward(24001);
        await page.evaluate(() => navigateTo("home", "layer-map"));
        assert.equal(await page.locator("[data-carousel-play]").getAttribute("aria-pressed"), "false");
        const returned = await page.locator("[data-carousel-count]").textContent();
        await page.clock.fastForward(24001);
        assert.equal(await page.locator("[data-carousel-count]").textContent(), returned);
      }]
    ];
    async function showVideo(page) {
      for (let step = 0; step < 20; step++) {
        if (await page.locator("[data-carousel-stage] video").count()) {
          await page.waitForFunction(() => document.querySelector("[data-carousel-stage] video").readyState >= 1);
          return;
        }
        await page.locator('[data-carousel-step="1"]').click();
      }
      throw new Error("Missing carousel video fixture");
    }
    for (const [name, viewport] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
      for (const [scenario, check] of cases) {
        const context = await browser.newContext({ viewport, hasTouch: name === "mobile", isMobile: name === "mobile" });
        const foreign = [];
        const errors = [];
        await guardNetwork(context, url, foreign);
        await context.addInitScript(() => {
          window.__csp = [];
          document.addEventListener("securitypolicyviolation", (event) => window.__csp.push(event.violatedDirective));
        });
        const page = await context.newPage();
        page.setDefaultTimeout(7000);
        page.on("pageerror", (error) => errors.push(error.message));
        const row = { viewport: name, scenario, result: "FAIL" };
        let deadline;
        try {
          await page.clock.install();
          await page.goto(url);
          await page.locator("[data-carousel-play]").waitFor();
          await Promise.race([check(page, name === "mobile"), new Promise((resolve, reject) => {
            deadline = setTimeout(() => reject(new Error("Scenario exceeded 30 seconds")), 30000);
          })]);
          assert.deepEqual(errors, []);
          assert.deepEqual(foreign, []);
          assert.deepEqual(await page.evaluate(() => window.__csp), []);
          row.result = "PASS";
        } catch (error) {
          row.error = error.message;
          row.state = await page.evaluate(() => {
            const video = document.querySelector("[data-carousel-stage] video");
            return { count: document.querySelector("[data-carousel-count]")?.textContent,
              playing: document.querySelector("[data-carousel-play]")?.getAttribute("aria-pressed"),
              video: video && { time: video.currentTime, duration: video.duration, paused: video.paused, ended: video.ended,
                seekable: Array.from({ length: video.seekable.length }, (_, i) => [video.seekable.start(i), video.seekable.end(i)]) } };
          }).catch(() => null);
        } finally {
          clearTimeout(deadline);
          report.rows.push(row);
          console.log(name + " | " + row.result + " | " + scenario + (row.error ? " | " + row.error : ""));
          await context.close();
        }
      }
    }
    report.result = report.rows.every((row) => row.result === "PASS") ? "PASS" : "FAIL";
    if (report.result !== "PASS") process.exitCode = 1;
  } finally { await browser.close(); await stopAppServer(); }
}
report.finishedAt = new Date().toISOString();
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "carousel.json"), JSON.stringify(report, null, 2) + "\n");
console.log("result: " + report.result + "; report: " + path.join(out, "carousel.json"));
