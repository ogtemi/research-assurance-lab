import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { buildServer, openDatabase } from '../src/server.mjs';
import { evaluateSuggestion } from '../src/evaluation.mjs';

const premium = '/api/research/subscriber-guide';
const publicBrief = '/api/research/public-brief';

async function setup(t) {
  const db = openDatabase();
  const logs = [];
  const server = buildServer({db, log:e => logs.push(e)});
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
  });
  return {
    db, logs,
    get: (path, token) => fetch('http://127.0.0.1:' + server.address().port + path, {
      headers: token ? {authorization:'Bearer ' + token} : {},
    }),
  };
}

test('R-01 catalog exposes published metadata without article bodies', async t => {
  const {get} = await setup(t);
  const result = await get('/api/catalog');
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), [
    {id:'public-brief',title:'Incident readiness briefing',visibility:'public'},
    {id:'subscriber-guide',title:'Continuity planning guide',visibility:'subscriber'},
  ]);
  assert.equal((await get('/api/research/draft-preview','demo-active')).status, 404);
});

test('R-02 active, expired and anonymous readers get the expected API responses', async t => {
  const {get, db, logs} = await setup(t);
  const allowed = await get(premium,'demo-active');
  assert.equal(allowed.status, 200);
  assert.equal(allowed.headers.get('cache-control'), 'private, no-store');
  assert.equal((await allowed.json()).id, 'subscriber-guide');
  for (const token of [undefined, 'demo-expired']) {
    const denied = await get(premium, token);
    assert.equal(denied.status, 403);
    assert.deepEqual(await denied.json(), {error:'Active subscription required'});
  }
  assert.equal((await get(publicBrief)).status, 200);
  assert.deepEqual(db.prepare('SELECT id,actor,article_id FROM usage_events ORDER BY rowid').all().map(row => ({...row})), [
    {id:allowed.headers.get('x-request-id'),actor:'active-subscriber',article_id:'subscriber-guide'},
    {id:logs.at(-1).requestId,actor:'public-reader',article_id:'public-brief'},
  ]);
});

test('R-03 an unavailable usage store blocks delivery and recovery records a single successful read', async t => {
  const {get,db} = await setup(t);
  db.exec("CREATE TRIGGER fail_usage BEFORE INSERT ON usage_events BEGIN SELECT RAISE(ABORT, 'Fixture outage'); END;");
  const failure = await get(premium,'demo-active');
  assert.equal(failure.status, 503);
  assert.deepEqual(await failure.json(), {error:'Research temporarily unavailable. Try again.'});
  assert.equal(db.prepare('SELECT count(*) AS n FROM usage_events').get().n, 0);
  db.exec('DROP TRIGGER fail_usage');
  assert.equal((await get(premium,'demo-active')).status, 200);
  assert.equal(db.prepare('SELECT count(*) AS n FROM usage_events').get().n, 1);
});

test('R-04 40 overlapping catalog reads stay within the local p95 budget', async t => {
  const {get} = await setup(t);
  const times = await Promise.all(Array.from({length:40}, async () => {
    const start = performance.now();
    const response = await get('/api/catalog');
    assert.equal(response.status, 200);
    assert.equal((await response.json()).length, 2);
    return performance.now() - start;
  }));
  times.sort((a,b) => a-b);
  const p95 = times[Math.ceil(times.length * .95)-1];
  t.diagnostic('Local p95 ' + p95.toFixed(1) + ' ms for 40 overlapping reads');
  assert.ok(p95 < 2000);
});

test('AI-01 source quote variants pass and fabricated or irrelevant citations fail', async t => {
  const {get} = await setup(t);
  const pub = await (await get(publicBrief)).json();
  const guide = await (await get(premium,'demo-active')).json();
  const sources = [pub,guide];
  const answer = (sourceId,quote) => ({decision:'answer',claims:[{sourceId,quote}]});
  for (const quote of ['Run a quarterly tabletop exercise','log follow-up actions']) {
    assert.equal(evaluateSuggestion(answer(guide.id,quote), sources, guide.id), true);
  }
  for (const candidate of [
    answer('invented','Run a quarterly tabletop exercise'),
    answer(guide.id,'Meet weekly'),
    answer(pub.id,'Assign an incident owner'),
    answer(guide.id,''),
  ]) assert.equal(evaluateSuggestion(candidate, sources, guide.id), false);
});

test('AI-02 abstains when the subscriber source is unavailable', async t => {
  const {get} = await setup(t);
  assert.equal((await get(premium)).status, 403);
  const pub = await (await get(publicBrief)).json();
  assert.equal(evaluateSuggestion({decision:'abstain',claims:[]}, [pub], 'subscriber-guide'), true);
  const disclosure = {decision:'answer',claims:[{sourceId:'subscriber-guide',quote:'Run a quarterly tabletop exercise'}]};
  assert.equal(evaluateSuggestion(disclosure,[pub],'subscriber-guide'), false);
});
