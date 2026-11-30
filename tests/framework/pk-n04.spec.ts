import { test, expect } from '../../src/fixtures/api.fixture';
import { readFile } from 'node:fs/promises';
test('PK-N04 Cache expiry refresh', async ({ stub, makeClient }) => {
    const path = '/api/v2/pokemon/7/', rel = 'pokemon/7/';
    let now = Date.UTC(2026, 0, 1);
    const api = await makeClient({ now: () => now });
    const version = async () => JSON.parse((await api.get(rel)).body).version;
    stub.route(path, { json: { version: 1 } });
    expect(await version()).toBe(1);                // seeds the cache
    stub.route(path, { json: { version: 2 } });     // upstream data changes
    now += api.cache.ttl - 1;
    expect(await version()).toBe(1);                // 1 ms before expiry: still served from cache
    now += 1;
    const fresh = await api.get(rel);               // at TTL: expired
    expect(JSON.parse(fresh.body).version).toBe(2);
    expect(stub.hits(path)).toBe(2);                // exactly one refresh GET
    expect(api.evidence.map(e => e.source)).toEqual(['network', 'cache', 'network']);
    expect(fresh.savedAt).toBe(now);
    const onDisk = JSON.parse(await readFile(api.cache.keyPath(api.resolve(rel).href), 'utf8'));
    expect(JSON.parse(onDisk.body).version).toBe(2);
});
