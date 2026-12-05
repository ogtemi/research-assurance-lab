import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const page = readFileSync(new URL('./index.html', import.meta.url));
const subscribers = new Set(['Bearer demo-active']);

export function openDatabase() {
  const db = new DatabaseSync(':memory:');
  db.exec(schema);
  return db;
}

export function buildServer({ db = openDatabase(), log = () => {} } = {}) {
  const articleById = db.prepare("SELECT id, title, visibility, body FROM articles WHERE id = ? AND status = 'published'");
  const catalog = db.prepare("SELECT id, title, visibility FROM articles WHERE status = 'published' ORDER BY id");
  const recordRead = db.prepare('INSERT INTO usage_events VALUES (?, ?, ?)');
  const server = createServer((req, res) => {
    const id = randomUUID();
    const start = performance.now();
    res.setHeader('x-request-id', id);
    res.setHeader('cache-control', 'private, no-store');
    res.on('finish', () => log({ requestId:id, status:res.statusCode, durationMs:Math.round(performance.now() - start) }));
    const json = (status, data) => {
      res.writeHead(status, { 'content-type':'application/json' });
      res.end(JSON.stringify(data));
    };
    if (req.method !== 'GET') return json(405, { error:'Method unsupported' });
    if (req.url === '/') {
      res.writeHead(200, { 'content-type':'text/html; charset=utf-8' });
      return res.end(page);
    }
    if (req.url === '/health') return json(200, { status:'ok' });
    if (req.url === '/api/catalog') return json(200, catalog.all());
    const match = /^\/api\/research\/([a-z0-9-]+)$/.exec(req.url ?? '');
    if (!match) return json(404, { error:'Research unavailable' });
    const article = articleById.get(match[1]);
    if (!article) return json(404, { error:'Research unavailable' });
    const active = subscribers.has(req.headers.authorization);
    if (article.visibility === 'subscriber' && !active) return json(403, { error:'Active subscription required' });
    try {
      recordRead.run(id, active ? 'active-subscriber' : 'public-reader', article.id);
      return json(200, article);
    } catch {
      return json(503, { error:'Research temporarily unavailable. Try again.' });
    }
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildServer({ log: event => console.log(JSON.stringify(event)) }).listen(3200, '127.0.0.1');
}
