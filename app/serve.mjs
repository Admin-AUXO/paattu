import http from 'http';
import fs from 'fs';
const file = new URL('./Paattu.html', import.meta.url);
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(fs.readFileSync(file));
}).listen(5178, () => console.log('Paattu on http://localhost:5178'));
