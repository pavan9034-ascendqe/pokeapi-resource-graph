import { test, expect } from '../../src/fixtures/api.fixture';
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
const corrupt = { 'truncated JSON': '{"savedAt": 1, "status": 200, "body": ', 'JSON that is not a cache entry': '["not", "an", "entry"]' };
for (const [kind, content] of Object.entries(corrupt)) {
    test(`PK-N05 Corrupt cache recovery: ${kind}`, async ({ stub, makeClient, cacheDir }) => {
        const path = '/api/v2/pokemon/1/', rel = 'pokemon/1/';
        stub.route(path, { json: { id: 1, name: 'bulbasaur' } });
        const api = await makeClient();
        const file = api.cache.keyPath(api.resolve(rel).href);
        await mkdir(cacheDir, { recursive: true });
        await writeFile(file, content);
        const r = await api.get(rel);
        expect(r.status).toBe(200);
        expect(JSON.parse(r.body).name).toBe('bulbasaur');
        expect(stub.hits(path)).toBe(1);
        expect(api.evidence[0].source).toBe('network');
        // Corrupt entry replaced with a valid one...
        expect(JSON.parse(await readFile(file, 'utf8')).body).toBe(r.body);
        // ...so the refetch happens only once.
        await api.get(rel);
        expect(stub.hits(path)).toBe(1);
        expect(api.evidence[1].source).toBe('cache');
    });
}
test('PK-N05 Corrupt cache recovery: permission errors stay explicit', async ({ stub, makeClient }) => {
    test.skip(process.getuid?.() === 0, 'root ignores file permissions');
    const path = '/api/v2/pokemon/1/', rel = 'pokemon/1/';
    stub.route(path, { json: { id: 1, name: 'bulbasaur' } });
    const api = await makeClient();
    await api.get(rel);
    const file = api.cache.keyPath(api.resolve(rel).href);
    await chmod(file, 0o000);
    try {
        await expect(api.get(rel)).rejects.toMatchObject({ code: 'EACCES' });
        expect(stub.hits(path)).toBe(1);  // not silently refetched
    }
    finally {
        await chmod(file, 0o600);
    }
});
