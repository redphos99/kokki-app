// 国旗と国の形クイズを家の Wi-Fi で配信するサーバー（外部ライブラリなし）。
// ビルド済みの dist/ をそのまま配るだけで、データは何も保存しない（記録は各端末のブラウザに残る）。
// 席図表アプリ（../学校の席図表/server.js）と同じ作り。

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 3941;
const DIST_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
};

function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('見つかりません');
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('使えない操作です');
  }
  let rel;
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    rel = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  } catch {
    return notFound(res);
  }
  // NUL 文字が入ったパスは fs.readFile が例外を投げてサーバーごと止まるので、先に断る
  if (rel.includes('\0')) return notFound(res);
  const file = path.resolve(DIST_DIR, rel);
  if (!file.startsWith(DIST_DIR + path.sep)) return notFound(res);

  fs.readFile(file, (err, buf) => {
    if (err) return notFound(res);
    const ext = path.extname(file);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      // ファイル名にハッシュが付く assets/ と音源は長くキャッシュ、それ以外（index.html など）は毎回確認する
      'Cache-Control': rel.startsWith('assets/') || ext === '.mp3' ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
    res.end(req.method === 'HEAD' ? undefined : buf);
  });
});

if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  console.error('dist/ がありません。先に npm run build を実行してください（start.bat なら自動で行います）。');
  process.exit(1);
}

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`ポート ${PORT} は使用中です。すでに起動していないか確認してください。`);
  else console.error(e);
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('国旗と国の形クイズのサーバーを起動しました');
  console.log(`  このPCから      : http://localhost:${PORT}`);
  console.log('  家族の端末から（Wi-Fi のアドレスを使ってください）:');
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    for (const a of addrs ?? []) {
      if (a.family === 'IPv4' && !a.internal) console.log(`    http://${a.address}:${PORT}  [${name}]`);
    }
  }
  console.log('止めるときは、このウィンドウを閉じるか Ctrl+C を押してください');
});
