// Serves web/ to this computer and to phones on the same Wi-Fi. Read-only.
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const roots = { "/three/": path.join(here, "node_modules/three/"), "/": path.join(here, "web/") };
const port = Number(process.env.PORT || 5178);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".hdr": "application/octet-stream", ".bin": "application/octet-stream", ".css": "text/css" };
const squeeze = new Set([".html", ".js", ".json", ".bin", ".hdr"]);
const cache = new Map();

http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") return res.writeHead(405).end();
  let p;
  try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { return res.writeHead(400).end(); }
  if (p.endsWith("/")) p += "index.html";
  const prefix = p.startsWith("/three/") ? "/three/" : "/";
  const root = roots[prefix];
  const file = path.normalize(path.join(root, p.slice(prefix.length)));
  if (!file.startsWith(root)) return res.writeHead(403).end();
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return res.writeHead(404).end("not found");
    const ext = path.extname(file);
    const tag = `"${st.size}-${Math.round(st.mtimeMs)}"`;
    const head = { "content-type": types[ext] || "application/octet-stream", etag: tag, "cache-control": "no-cache" };
    if (req.headers["if-none-match"] === tag) return res.writeHead(304, head).end();
    if (!squeeze.has(ext) || !/gzip/.test(req.headers["accept-encoding"] || "")) {
      res.writeHead(200, { ...head, "content-length": st.size });
      return req.method === "HEAD" ? res.end() : fs.createReadStream(file).pipe(res);
    }
    const send = (buf) => { res.writeHead(200, { ...head, "content-encoding": "gzip", "content-length": buf.length, "x-size": st.size }); res.end(req.method === "HEAD" ? undefined : buf); };
    const hit = cache.get(file);
    if (hit?.tag === tag) return send(hit.buf);
    fs.readFile(file, (e, raw) => e ? res.writeHead(500).end() : zlib.gzip(raw, { level: 5 }, (e2, buf) => { if (e2) return res.writeHead(500).end(); cache.set(file, { tag, buf }); send(buf); }));
  });
}).listen(port, "0.0.0.0", () => {
  console.log(`this computer: http://localhost:${port}`);
  for (const [name, list] of Object.entries(os.networkInterfaces())) for (const a of list) if (a.family === "IPv4" && !a.internal) console.log(`phone (${name}): http://${a.address}:${port}`);
});
