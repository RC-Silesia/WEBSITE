import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
export function loadApp() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const storage = { getItem: () => null, setItem() {}, removeItem() {} };
  const context = vm.createContext({ window: { addEventListener() {} }, document: { addEventListener() {} },
    localStorage: storage, sessionStorage: storage, console, URL, Intl });
  for (const file of ["security.js", "rotary-ri-news-data.js", "release.js", "materials.js", "club-content.js", "feature-data.js",
    "planting-data.js", "poland-outline.js", "planting-map.js", "navigation.js", "experience.js", "interactive.js",
    "organization.js", "rotary-updates-data.js", "rotary-updates.js", "editorial-data.js", "editorial.js", "app.js"]) {
    new vm.Script(fs.readFileSync(path.join(root, file), "utf8"), { filename: file }).runInContext(context);
  }
  const run = (code) => vm.runInContext(code, context);
  return { run, safeHttpsUrl: (value) => run("safeHttpsUrl(" + JSON.stringify(value) + ")"),
    safeColor: (value) => run("window.RCS_SECURITY.color(" + JSON.stringify(value) + ")") };
}
