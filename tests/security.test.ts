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

test('aliases locais só são aceitos em desenvolvimento, na mesma porta e protocolo', () => {
  const environment: Record<string, string | undefined> = process.env;
  const previousMode = environment.NODE_ENV;
  const previousSite = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    process.env.NEXT_PUBLIC_SITE_URL = 'https://mix.example';
    environment.NODE_ENV = 'development';
    const localRequest = (origin: string, url = 'http://localhost:3000/api/recommend') =>
      new Request(url, { headers: { origin } });
    for (const origin of ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://[::1]:3000'])
      assert.doesNotThrow(() => assertOrigin(localRequest(origin)));
    assert.doesNotThrow(() =>
      assertOrigin(localRequest('http://localhost:3000', 'http://127.0.0.1:3000/api/recommend')),
    );
    for (const origin of [
      'https://evil.example',
      'http://localhost.evil.example:3000',
      'http://127.0.0.1:3100',
      'https://127.0.0.1:3000',
      'http://user@127.0.0.1:3000',
      'http://127.0.0.1:3000/path',
      'null',
    ])
      assert.throws(() => assertOrigin(localRequest(origin)), /Origem não autorizada/);
    assert.throws(() =>
      assertOrigin(localRequest('http://127.0.0.1:3000', 'https://mix.example/api/recommend')),
    );
    environment.NODE_ENV = 'production';
    assert.throws(
      () => assertOrigin(localRequest('http://127.0.0.1:3000')),
      /Origem não autorizada/,
    );
    assert.doesNotThrow(() =>
      assertOrigin(localRequest('https://mix.example', 'https://preview.example/api/recommend')),
    );
    assert.throws(() =>
      assertOrigin(localRequest('https://evil.example', 'https://mix.example/api/recommend')),
    );
  } finally {
    if (previousMode === undefined) delete environment.NODE_ENV;
    else environment.NODE_ENV = previousMode;
    if (previousSite === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previousSite;
  }
});
test('rate limit é persistido e limita tentativas', async () => {
  const request = new Request('http://localhost');
  await rateLimit(request, 'test', 2);
  await rateLimit(request, 'test', 2);
  await assert.rejects(() => rateLimit(request, 'test', 2), /Muitas tentativas/);
});
