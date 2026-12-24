import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { resolve, join, extname, sep } from 'node:path';

const root = resolve(import.meta.dirname, '../dist');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.webp': 'image/webp', '.vtt': 'text/vtt', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.woff': 'font/woff', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const port = Number(process.env.PORT ?? 4173);

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let path = resolve(root, '.' + decodeURIComponent(url.pathname));
    if (path !== root && !path.startsWith(root + sep)) throw new Error('Invalid path');
    if ((await stat(path)).isDirectory()) path = join(path, 'index.html');
    const content = await readFile(path);
    const contentType = types[extname(path)] || 'application/octet-stream';
    // WebKit probes the MP4 with a range request before starting inline playback.
    if (contentType === 'video/mp4') {
      res.setHeader('Accept-Ranges', 'bytes');
      const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
      if (range) {
        const start = Number(range[1]);
        const end = range[2] ? Math.min(Number(range[2]), content.length - 1) : content.length - 1;
        if (start > end) {
          res.writeHead(416, { 'Content-Range': `bytes */${content.length}` }).end();
          return;
        }
        res.writeHead(206, {
          'Content-Type': contentType,
          'Content-Range': `bytes ${start}-${end}/${content.length}`,
          'Content-Length': end - start + 1
        }).end(content.subarray(start, end + 1));
        return;
      }
    }
    res.writeHead(200, { 'Content-Type': contentType, 'Content-Length': content.length }).end(content);
  } catch {
    const local404 = req.url?.startsWith('/zh/') ? 'zh/404.html' : '404.html';
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(await readFile(join(root, local404)));
  }
});
server.listen(port, '127.0.0.1', () => console.log(`OverflowBar preview: http://localhost:${server.address().port}`));
