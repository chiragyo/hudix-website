// Local preview of dist/: node serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json' };
const port = Number(process.argv[2] || process.env.PORT || 4173);
const dist = path.resolve('dist');
createServer(async (req, res) => {
  let p = path.join(dist, path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (p.endsWith(path.sep) || p === dist) p = path.join(p, 'index.html');
  if (!p.startsWith(dist)) { res.writeHead(403).end(); return; }
  try { const b = await readFile(p); res.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'application/octet-stream' }).end(b); }
  catch { res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }).end(await readFile(path.join(dist, '404.html'))); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
