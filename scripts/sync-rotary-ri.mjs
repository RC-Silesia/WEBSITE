import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { emptySnapshot, runtimeScript, synchronize, validateSnapshot } from "./lib/rotary-ri-feed.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../staging/layer-navigator");
const source = path.join(root, "assets/data/rotary-ri-news.json");
const runtime = path.join(root, "rotary-ri-news-data.js");
function atomic(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = file + ".tmp-" + process.pid;
  try { fs.writeFileSync(temporary, text, { flag: "wx" }); fs.renameSync(temporary, file); }
  finally { if (fs.existsSync(temporary)) fs.unlinkSync(temporary); }
}
try {
  const previous = fs.existsSync(source) ? validateSnapshot(JSON.parse(fs.readFileSync(source, "utf8"))) : emptySnapshot();
  const result = await synchronize(previous);
  atomic(source, JSON.stringify(result.snapshot, null, 2) + "\n");
  atomic(runtime, runtimeScript(result.snapshot));
  console.log(JSON.stringify({ status: result.snapshot.status, entries: result.snapshot.entries.length, fetchedAt: result.snapshot.fetchedAt,
    lastAttemptAt: result.snapshot.lastAttemptAt, errorCode: result.snapshot.errorCode, feedSha256: result.snapshot.feedSha256 }));
  if (!result.ok) process.exitCode = 1;
} catch (error) {
  console.error("RSS sync stopped without overwriting cache: " + error.message);
  process.exitCode = 1;
}
