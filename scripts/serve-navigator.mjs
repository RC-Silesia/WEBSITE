import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../staging/layer-navigator");
const port = Number(process.argv.find((arg) => arg.startsWith("--port="))?.split("=")[1] || 0);
const denied = /^(?:checks|tests|node_modules)\//;
const allowed = new Set(JSON.parse(fs.readFileSync(path.join(root, "MANIFEST.json"), "utf8")).files.map((item) => item.path)
  .filter((name) => !denied.test(name) && !name.endsWith(".cjs")));
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml",
  ".mp4": "video/mp4", ".json": "application/json", ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".md": "text/plain; charset=utf-8" };
const server = http.createServer((request, response) => {
  const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow, noarchive",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
    "Content-Security-Policy": "frame-ancestors 'none'" };
  function reject(code) { response.writeHead(code, headers); response.end(); }
  if (!/^127\.0\.0\.1:\d+$/.test(request.headers.host || "")) return reject(403);
  if (!["GET", "HEAD"].includes(request.method)) return reject(405);
  let name;
  try { name = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname).slice(1) || "index.html"; }
  catch { return reject(400); }
  if (!allowed.has(name)) return reject(404);
  const file = path.resolve(root, name);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return reject(404);
  const size = fs.statSync(file).size;
  const range = request.headers.range && /^bytes=(\d+)-(\d*)$/.exec(request.headers.range);
  let start = 0, end = size - 1;
  if (range) { start = Number(range[1]); end = range[2] ? Math.min(Number(range[2]), end) : end; }
  if (start > end || start >= size) return reject(416);
  if (range) headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  response.writeHead(range ? 206 : 200, { ...headers, "Content-Type": types[path.extname(file)] || "application/octet-stream",
    "Content-Length": end - start + 1, "Accept-Ranges": "bytes" });
  if (request.method === "HEAD") response.end();
  else fs.createReadStream(file, { start, end }).pipe(response);
});
server.listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${server.address().port}/`));
