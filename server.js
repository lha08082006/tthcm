const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3456;
const HOST = '127.0.0.1';
const DIR = __dirname;
const HTML_FILE = path.join(DIR, 'quiz-tthcm.html');
const DB_FILE = path.join(DIR, 'quiz-history.json');

function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initData = { practiceAnswers: {}, currentChapter: 'all', currentPage: 1, examHistory: [] };
      fs.writeFileSync(DB_FILE, JSON.stringify(initData, null, 2), 'utf8');
      return initData;
    }
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (err) {
    return { practiceAnswers: {}, currentChapter: 'all', currentPage: 1, examHistory: [] };
  }
}

function writeDB(data) {
  const safe = {
    practiceAnswers: data.practiceAnswers && typeof data.practiceAnswers === 'object' ? data.practiceAnswers : {},
    currentChapter: data.currentChapter !== undefined ? data.currentChapter : 'all',
    currentPage: typeof data.currentPage === 'number' ? data.currentPage : 1,
    examHistory: Array.isArray(data.examHistory) ? data.examHistory : [],
    updatedAt: new Date().toISOString()
  };
  const tmpFile = DB_FILE + '.tmp';
  fs.writeFileSync(tmpFile, JSON.stringify(safe, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
  return safe;
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/api/history' && req.method === 'GET') {
    const db = readDB();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(db));
    return;
  }

  if (req.url === '/api/history' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(body || '{}');
        const saved = writeDB(parsed);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true, updatedAt: saved.updatedAt }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: e.message }));
      }
    });
    return;
  }

  if (req.url === '/' || req.url.startsWith('/quiz-tthcm.html')) {
    try {
      const html = fs.readFileSync(HTML_FILE, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Không tìm thấy file quiz-tthcm.html');
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

readDB();
server.listen(PORT, HOST, () => {
  console.log(`Quiz TTHCM Server dang chay tai http://${HOST}:${PORT}`);
  console.log(`Database luu tai: ${DB_FILE}`);
});
