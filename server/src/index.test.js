import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const incidentSrc = await readFile(new URL('./models/Incident.js', import.meta.url), 'utf8');
const reliefSrc = await readFile(new URL('./models/ReliefRequest.js', import.meta.url), 'utf8');
const serverSrc = await readFile(new URL('./index.js', import.meta.url), 'utf8');
const compact = (source) => source.replace(/\s+/g, '');
test('incident schema constrains category, status and location to GeoJSON Point', () => {
  const source = compact(incidentSrc);
  assert.match(
    source,
    /enum:\['road_flooding','rising_water','landslide','road_obstruction','infrastructure_damage','other',?\]/,
  );
  assert.match(source, /enum:\['pending_review','verified','resolved','expired','rejected'\]/);
  assert.match(source, /type:\{type:String,enum:\['Point'\]/);
  assert.match(source, /2dsphere/);
});
test('relief schema defaults to moderation before public display', () => {
  const source = compact(reliefSrc);
  assert.match(source, /default:'pending_review'/);
  assert.match(source, /enum:\['pending_review','open','coordinating','fulfilled','rejected'\]/);
});
test('API sets body limits, Helmet, origin allowlist and disables X-Powered-By', () => {
  const source = compact(serverSrc);
  assert.match(source, /express\.json\(\{limit:'20kb'/);
  assert.match(source, /helmet\(/);
  assert.match(source, /ORIGIN_NOT_ALLOWED/);
  assert.match(source, /disable\('x-powered-by'\)/);
});
