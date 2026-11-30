import { test, expect } from '../../src/fixtures/api.fixture';
import { access } from 'node:fs/promises';
test('PK-N06 Concurrent request coalescing', async ({ stub, makeClient }) => {
    const ok = '/api/v2/pokemon/1/', bad = '/api/v2/pokemon/2/';
    stub.route(ok, { json: { id: 1, name: 'bulbasaur' }, delayMs: 300 });
    stub.route(bad, { status: 500, json: { detail: 'upstream failure' }, delayMs: 300 });
    const api = await makeClient();

    const responses = await Promise.all([1, 2, 3].map(() => api.get('pokemon/1/')));
    expect(stub.hits(ok)).toBe(1);
    expect(responses.map(r => r.status)).toEqual([200, 200, 200]);
    expect(new Set(responses.map(r => r.body)).size).toBe(1);
    expect(api.evidence.map(e => e.source).sort()).toEqual(['network', 'shared', 'shared']);

    const failures = await Promise.all([1, 2, 3].map(() => api.get('pokemon/2/')));
    expect(stub.hits(bad)).toBe(1);
    expect(failures.map(r => r.status)).toEqual([500, 500, 500]);
    // The failed call is neither kept in flight nor written to the cache.
    await api.get('pokemon/2/');
    expect(stub.hits(bad)).toBe(2);
    await expect(access(api.cache.keyPath(api.resolve('pokemon/2/').href))).rejects.toMatchObject({ code: 'ENOENT' });
});
