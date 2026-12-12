#!/usr/bin/env node
// Brama bezpieczeństwa paczki Layer Navigatora (WO-RCS-NAVIGATOR-OPS-003, pakiet B7): SECURITY_GATE (SEC-*).
//
//   node checks/security.mjs [--app-dir=<katalog aplikacji>] [--out=<katalog wyników>] [--only=SEC-01,SEC-03]
//
// Wynik każdego wiersza: PASS / FAIL / NIEROZSTRZYGNIETE. Kod wyjścia jak w pozostałych bramach:
// 0 - wszystko PASS; 1 - co najmniej jeden FAIL; 2 - bez FAIL, ale coś NIEROZSTRZYGNIETE.
// Każdy wiersz jest uruchamiany także na zmienionych kopiach aplikacji (mutantach);
// mutant, którego kontrola nie wykryła, daje FAIL wiersza (R7).
// Brama nie zastępuje niezależnego odbioru (D-21): mierzy to, co da się zmierzyć w przeglądarce.
import os from "node:os";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { APP_FILES, DESKTOP, Inconclusive, MOBILE, appUrl, buildMutant, launchBrowser, removeDir, startAppServer, stopAppServer } from "./lib/harness.mjs";
import { SECURITY_CHECKS } from "./lib/security-checks.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const match = /^--([^=]+)(?:=(.*))?$/.exec(arg);
    return match ? [match[1], match[2] ?? true] : [arg, true];
  })
);
const appDir = path.resolve(args["app-dir"] || path.join(HERE, ".."));
const outDir = path.resolve(args.out || path.join(os.tmpdir(), "rcs-full-ui-security"));
const only = typeof args.only === "string" ? args.only.split(",") : null;
const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const firstLine = (error) => String(error?.message || error).split("\n")[0];

const report = {
  gate: "security",
  wo: "WO-RCS-NAVIGATOR-OPS-003",
  startedAt: new Date().toISOString(),
  subject: { appDir, files: {} },
  apparatus: { node: process.version, playwright: null, chromium: null, files: Object.fromEntries(
    ["security.mjs", "lib/harness.mjs", "lib/security-checks.mjs"].map((name) => [name, sha256(path.join(HERE, name))])) },
  rows: []
};

function finish(code, reason) {
  report.finishedAt = new Date().toISOString();
  report.exitCode = code;
  if (reason) report.reason = reason;
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "security.json"), `${JSON.stringify(report, null, 2)}\n`);
  if (reason) console.log(`\nNIEROZSTRZYGNIETE: ${reason}`);
  console.log(`\nwynik bramy: ${code === 0 ? "PASS" : code === 1 ? "FAIL" : "NIEROZSTRZYGNIETE"} (kod ${code}); szczegóły: ${path.join(outDir, "security.json")}`);
  process.exit(code);
}

for (const name of APP_FILES) {
  const file = path.join(appDir, name);
  if (!fs.existsSync(file)) finish(2, `brak pliku aplikacji: ${file}`);
  report.subject.files[name] = sha256(file);
}
function bindRuntime(dir, prefix = "") {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const name = prefix + entry.name;
    if (["checks", "tests", "node_modules"].includes(name)) continue;
    if (entry.isSymbolicLink()) finish(2, "symbolic link in package: " + name);
    if (entry.isDirectory()) bindRuntime(path.join(dir, entry.name), name + "/");
    else report.subject.files[name] = sha256(path.join(dir, entry.name));
  }
}
bindRuntime(appDir);

const launched = await launchBrowser();
if (!launched.browser) finish(2, launched.reason);
const browser = launched.browser;
report.apparatus.playwright = `${launched.playwright.version} (${launched.playwright.source})`;
report.apparatus.chromium = launched.playwright.chromium;

try {
  await startAppServer();
} catch (error) {
  await browser.close();
  finish(2, `lokalny serwer aplikacji nie wystartował: ${error.message}`);
}
const env = { browser, appDir, url: appUrl(appDir), DESKTOP, MOBILE };

async function measure(entry, target) {
  try {
    const result = await entry.check(target);
    return { status: result.ok ? "PASS" : "FAIL", fails: result.fails, facts: result.facts, data: result.data };
  } catch (error) {
    return {
      status: "NIEROZSTRZYGNIETE",
      fails: [error instanceof Inconclusive ? error.message : `błąd pomiaru: ${firstLine(error)}`],
      facts: [],
      data: error instanceof Inconclusive ? error.data || null : null
    };
  }
}

for (const entry of SECURITY_CHECKS) {
  const row = { id: entry.id, title: entry.title, basis: entry.basis, method: entry.method, machine: null, result: null, facts: [], fails: [], data: null, mutants: [] };
  report.rows.push(row);
  if (only && !only.includes(entry.id)) {
    row.result = "NIEURUCHOMIONY";
    continue;
  }
  const original = await measure(entry, env);
  row.machine = original.status;
  row.facts = original.facts;
  row.fails = original.fails;
  row.data = original.data || null;
  for (const mutant of entry.mutants) {
    if (original.status !== "PASS") {
      row.mutants.push({ name: mutant.name, status: "NIEMIARODAJNY", detail: "kontrola nie przeszła na oryginale" });
      continue;
    }
    const built = buildMutant(appDir, mutant.ops);
    if (!built.dir) {
      row.mutants.push({ name: mutant.name, status: "NIENALOZONY", detail: built.reason });
      continue;
    }
    const outcome = await measure(entry, { ...env, appDir: built.dir, url: appUrl(built.dir) });
    removeDir(built.dir);
    row.mutants.push({
      name: mutant.name,
      status: outcome.status === "FAIL" ? "ZABITY" : outcome.status === "PASS" ? "PRZEZYL" : "NIEROZSTRZYGNIETY",
      detail: outcome.status === "PASS" ? "kontrola przeszła na zmienionej kopii" : outcome.fails[0]
    });
  }
  if (original.status !== "PASS") row.result = original.status;
  else if (row.mutants.some((m) => m.status === "PRZEZYL")) {
    row.result = "FAIL";
    row.fails.push("mutant przeżył: kontrola nie umie wykryć wady, którą ma wykrywać (R7)");
  } else if (row.mutants.length === 0 || row.mutants.some((m) => m.status !== "ZABITY")) {
    row.result = "NIEROZSTRZYGNIETE";
    row.fails.push("zdolność kontroli nie została wykazana: brak mutanta albo mutant się nie nałożył");
  } else row.result = "PASS";
  const killed = row.mutants.filter((m) => m.status === "ZABITY").length;
  console.log(`${row.id} | ${row.result.padEnd(17)} | maszyna ${String(row.machine).padEnd(17)} | mutanty ${killed}/${row.mutants.length} | ${row.title}`);
  for (const fact of row.facts) console.log(`         · ${fact}`);
  for (const fail of row.fails) console.log(`         ! ${fail}`);
  for (const m of row.mutants.filter((x) => x.status !== "ZABITY" && x.status !== "NIEMIARODAJNY")) console.log(`         ! mutant „${m.name}”: ${m.status} - ${m.detail}`);
}
await browser.close();
await stopAppServer();

const count = (value) => report.rows.filter((row) => row.result === value).length;
const mutants = report.rows.flatMap((row) => row.mutants);
report.summary = {
  rows: report.rows.length,
  PASS: count("PASS"),
  FAIL: count("FAIL"),
  NIEROZSTRZYGNIETE: count("NIEROZSTRZYGNIETE"),
  NIEURUCHOMIONY: count("NIEURUCHOMIONY"),
  mutantsKilled: mutants.filter((m) => m.status === "ZABITY").length,
  mutantsTotal: mutants.length
};
const s = report.summary;
console.log(`\nwierszy ${s.rows}: PASS ${s.PASS}, FAIL ${s.FAIL}, NIEROZSTRZYGNIETE ${s.NIEROZSTRZYGNIETE}${s.NIEURUCHOMIONY ? `, NIEURUCHOMIONY ${s.NIEURUCHOMIONY}` : ""}; mutanty zabite ${s.mutantsKilled}/${s.mutantsTotal}`);
if (s.FAIL > 0) finish(1);
if (s.NIEROZSTRZYGNIETE > 0 || s.NIEURUCHOMIONY > 0) finish(2, s.NIEURUCHOMIONY ? "przebieg częściowy (--only)" : undefined);
finish(0);
