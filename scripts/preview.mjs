import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
const base = fileURLToPath(new URL('../dist/',import.meta.url));
const config = JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url)));
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.ico':'image/x-icon','.glb':'model/gltf-binary',
  '.xml':'application/xml','.txt':'text/plain'};
const port = Number(process.env.PORT || 8769);
createServer(async (req, res) => {
  for (const {key,value} of config.headers[0].headers) res.setHeader(key, value);
  const path = new URL(req.url, 'http://localhost').pathname;
  let file = path === '/' ? 'index.html' : path.slice(1);
  if (!extname(file)) file += '.html';
  try {
    if (!/^[\w./-]+$/.test(file) || file.includes('..') || !mime[extname(file)]) throw Error();
    const bytes = await readFile(join(base,file));
    res.writeHead(200, {'Content-Type':mime[extname(file)]});
    res.end(bytes);
  } catch {
    res.writeHead(404, {'Content-Type':mime['.html']});
    res.end(await readFile(join(base,'404.html')));
  }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:'+port));
