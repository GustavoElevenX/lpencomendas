import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { closeDb } from '../src/server/database';
import { assertOrigin, bodyJson, rateLimit } from '../src/server/security';
import { publicCatalog, publicSettings } from '../src/server/public-data';
import { seedCatalog, seedSettings } from '../src/server/seed-data';
const directory = mkdtempSync(join(tmpdir(), 'mix-security-'));
process.env.LOCAL_DB_PATH = join(directory, 'test.sqlite');
delete process.env.DATABASE_URL;
after(async () => {
  await closeDb();
  rmSync(directory, { recursive: true, force: true });
});
test('projeções públicas não contêm valores comerciais ou contatos não aprovados', () => {
  const c = publicCatalog(seedCatalog());
  const settings = seedSettings();
  settings.stores = settings.stores.map((store) => ({ ...store, approved: false }));
  const s = publicSettings(settings);
  const text = JSON.stringify({ c, s });
  assert(!/priceCents|basisPoints|feeCents|17203|94848/.test(text));
  assert.equal(s.stores.length, 0);
  assert.equal(c.packages.length, 4);
});
test('proteção de origem impede POST sem origem ou cross-site', () => {
  assert.throws(() => assertOrigin(new Request('http://localhost/api/orders')));
  assert.throws(() =>
    assertOrigin(
      new Request('http://localhost/api/orders', { headers: { origin: 'https://evil.example' } }),
    ),
  );
  assert.doesNotThrow(() =>
    assertOrigin(
      new Request('http://localhost/api/orders', { headers: { origin: 'http://localhost' } }),
    ),
  );
});
test('payloads excedentes são bloqueados durante leitura, mesmo sem content-length', async () => {
  const request = new Request('http://localhost', {
    method: 'POST',
    body: JSON.stringify({ text: 'a'.repeat(1000) }),
  });
  await assert.rejects(() => bodyJson(request, 100), /grande/);
  const valid = new Request('http://localhost', { method: 'POST', body: '{"ok":true}' });
  assert.deepEqual(await bodyJson(valid), { ok: true });
});
test('rate limit é persistido e limita tentativas', async () => {
  const request = new Request('http://localhost');
  await rateLimit(request, 'test', 2);
  await rateLimit(request, 'test', 2);
  await assert.rejects(() => rateLimit(request, 'test', 2), /Muitas tentativas/);
});
