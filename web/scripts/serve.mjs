/** Serves dist/ the way a CDN would: gzip, long cache, SPA fallback and a strict CSP. `vite preview` does none of that. */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const cache = new Map();
const port = Number(process.env.PORT ?? 4173);

createServer((request, response) => {
  const path = normalize(new URL(request.url, 'http://localhost').pathname);
  const wanted = join('dist', path);
  const file = existsSync(wanted) && statSync(wanted).isFile() ? wanted : 'dist/index.html';
  const type = TYPES[extname(file)] ?? 'application/octet-stream';
  const compress = /text|svg/.test(type);
  if (!cache.has(file)) cache.set(file, compress ? gzipSync(readFileSync(file)) : readFileSync(file));
  response.writeHead(200, {
    'content-type': type,
    ...(compress && { 'content-encoding': 'gzip' }),
    'cache-control': file.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    'content-security-policy': process.env.CSP ?? "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'",
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer'
  });
  response.end(cache.get(file));
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
